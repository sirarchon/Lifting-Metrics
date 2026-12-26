// Everything the app remembers. It lives in `state` while the app is open and in
// IndexedDB on the phone. Each change is saved as it happens, in one transaction,
// so closing the app mid-workout loses nothing.

import { GYMS, EXERCISES } from './defaults.js';
import { dayNumber, fromDayNumber, workoutsOf, exerciseSessions, planExercise, fillSet, nextSetNumber, nextDay, moveExercise } from './rules.js';

export const state = {
  gym: 'home',
  gyms: structuredClone(GYMS),
  exercises: structuredClone(EXERCISES),
  sets: [],
  foods: [], // everything eaten: { id, at, date, name, calories, protein }
  targets: { calories: null, protein: null }, // for one day, null for no target
  active: null, // the workout in progress: { id, day, date, startedAt, usual }
  jumps: {}, // exercise id -> { session, jump }: the weight picked when it goes up
  draft: null, // a set being adjusted but not logged: { key, values }
  picked: null, // a day chosen by hand instead of the next one: { day, date }
  restSeconds: 90, // rest between sets, 0 for no timer
  restUntil: null, // when the current rest ends
  lastBackup: null,
};
const KEYS = Object.keys(state).filter((key) => !['sets', 'foods'].includes(key));

// ---------- database ----------

let db;
let onError = () => {};
export const onSaveError = (fn) => (onError = fn);

const finished = (tx) =>
  new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onabort = tx.onerror = () => reject(tx.error);
  });
const result = (request) =>
  new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });

function open() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('lifting-metrics', 1);
    request.onupgradeneeded = () => {
      request.result.createObjectStore('sets', { keyPath: 'id' });
      request.result.createObjectStore('values');
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

// Each day's food is saved under its own key, so adding one never rewrites the rest.
const FOOD = 'food/';
const allFood = () => IDBKeyRange.bound(FOOD, `${FOOD}~`);
const putFoodDay = (store, date) => {
  const foods = state.foods.filter((f) => f.date === date);
  return foods.length ? store.put(foods, FOOD + date) : store.delete(FOOD + date);
};

export async function load() {
  db = await open();
  const tx = db.transaction(['sets', 'values']);
  const values = tx.objectStore('values');
  const [sets, foods, oldKey, ...saved] = await Promise.all([
    result(tx.objectStore('sets').getAll()),
    result(values.getAll(allFood())),
    result(values.getKey('apiKey')),
    ...KEYS.map((key) => result(values.get(key))),
  ]);
  state.sets = sets;
  state.foods = foods.flat();
  fresh = !sets.length && !foods.length && saved[KEYS.indexOf('exercises')] === undefined;
  KEYS.forEach((key, i) => {
    if (saved[i] !== undefined) state[key] = saved[i];
  });
  // Food estimates are gone, so a Claude key saved for them should not stay on the phone.
  if (oldKey) write((_, store) => store.delete('apiKey'));
  navigator.storage?.persist?.().catch(() => {});
  closeOldWorkout();
}

let fresh = false; // nothing logged and no plan picked yet
export const isNew = () => fresh;

// The ready-made plan works at either gym, except for machines a home does not have.
export function choosePlan(own, gym) {
  fresh = false;
  state.gym = gym;
  state.exercises = own ? [] : structuredClone(EXERCISES).map((e) => ({ ...e, gyms: e.gyms.includes('home') ? Object.keys(GYMS) : e.gyms }));
  return save(['gym', 'exercises']);
}

let saving = Promise.resolve();
export const saved = () => saving; // done once the latest change is on the phone
const write = (fill) => (saving = commit(fill));

async function commit(fill) {
  try {
    // iOS can drop the connection while the app is in the background.
    let tx;
    try {
      tx = db.transaction(['sets', 'values'], 'readwrite');
    } catch {
      db = await open();
      tx = db.transaction(['sets', 'values'], 'readwrite');
    }
    fill(tx.objectStore('sets'), tx.objectStore('values'));
    await finished(tx);
    onError(null);
    return true;
  } catch (error) {
    console.error(error);
    onError(error);
    return false;
  }
}

export function save(keys, { put = [], remove = [] } = {}) {
  const values = keys.map((key) => structuredClone(state[key]));
  return write((sets, store) => {
    keys.forEach((key, i) => store.put(values[i], key));
    put.forEach((set) => sets.put(set));
    remove.forEach((id) => sets.delete(id));
  });
}

export function restore(data) {
  for (const key of ['gym', 'gyms', 'exercises', 'sets', 'active', 'jumps']) state[key] = data[key];
  // Older backups do not have these, so what is here stays.
  for (const key of ['restSeconds', 'foods', 'targets']) state[key] = data[key] ?? state[key];
  state.lastBackup = data.savedAt?.slice(0, 10) ?? state.lastBackup; // that file is the backup
  state.draft = state.picked = state.restUntil = null;
  fresh = false;
  closeOldWorkout();
  return write((sets, store) => {
    sets.clear();
    state.sets.forEach((set) => sets.put(set));
    KEYS.forEach((key) => store.put(state[key], key));
    store.delete(allFood());
    new Set(state.foods.map((f) => f.date)).forEach((date) => putFoodDay(store, date));
  });
}

// ---------- today ----------

export function today() {
  const d = new Date();
  const two = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
}

// A workout left open ends by itself once the day is over. Its sets are kept.
// The two-hour grace covers a workout that runs past midnight.
export function closeOldWorkout() {
  if (!state.active || state.active.date === today()) return false;
  const lastAt = Math.max(state.active.startedAt, ...setsIn(state.active.id).map((s) => s.at));
  if (Date.now() - lastAt < 2 * 3600 * 1000) return false;
  clearWorkout();
  return true;
}

// ---------- reading ----------

export const gear = () => state.gyms[state.gym];
export const exerciseById = (id) => state.exercises.find((e) => e.id === id && !e.removed);
export const setsIn = (session) => state.sets.filter((s) => s.session === session);
export const exercisesFor = (day) =>
  state.exercises.filter((e) => !e.removed && e.day === day && e.gyms.includes(state.gym));

const availableDays = () => ['push', 'pull', 'legs'].filter((day) => exercisesFor(day).length);
const suggested = () => nextDay({ sets: state.sets, today: today(), available: availableDays() });

export function upNext() {
  const picked = state.picked?.date === today() ? state.picked.day : null;
  return nextDay({ sets: state.sets, today: today(), available: availableDays(), picked });
}
// Rest is only offered when it is what comes next, as the way back from another pick.
export const dayChoices = () => [...availableDays(), ...(suggested().day === 'rest' ? ['rest'] : [])];
export const nextTomorrow = () =>
  nextDay({ sets: state.sets, today: fromDayNumber(dayNumber(today()) + 1), available: availableDays() }).day;
// The last workout, if it was today. Null while another one is under way.
export function doneToday() {
  const last = workoutsOf(state.sets).at(-1);
  return !state.active && last?.date === today() ? last.id : null;
}

// Every-day exercises group by date, because they are not part of a workout.
export const sessionFor = (exercise) => (exercise.day === 'any' ? `any-${today()}` : state.active?.id ?? null);

export function loggedFor(exercise) {
  const session = sessionFor(exercise);
  return state.sets
    .filter((s) => s.exercise === exercise.id && s.session === session)
    .sort((a, b) => a.set - b.set);
}

export const lastTime = (exercise) =>
  exerciseSessions(state.sets, exercise).findLast((s) => s.id !== sessionFor(exercise)) ?? null;

export function planFor(exercise, { usual = state.active?.usual ?? false } = {}) {
  const session = sessionFor(exercise);
  const picked = state.jumps[exercise.id];
  return planExercise({
    exercise, session, usual, sets: state.sets, gear: gear(), gym: state.gym, today: state.active?.date ?? today(),
    jump: picked && picked.session === session ? picked.jump : 1,
  });
}

export const isDone = (exercise) => nextSetNumber(loggedFor(exercise), exercise.sets) === null;

const draftKey = (exercise, n) => `${sessionFor(exercise)}/${exercise.id}/${n}`;

export function currentSet(exercise) {
  const logged = loggedFor(exercise);
  const n = nextSetNumber(logged, exercise.sets);
  if (n === null) return null;
  const plan = planFor(exercise);
  const key = draftKey(exercise, n);
  const values = state.draft?.key === key ? { ...state.draft.values } : fillSet(plan, logged, n);
  return { n, plan, values };
}

// ---------- changing ----------

const newId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

export function startWorkout(day) {
  if (state.active) return;
  state.active = { id: newId(), day, date: today(), startedAt: Date.now(), usual: false };
  save(['active']);
}

function clearWorkout() {
  state.active = state.draft = state.picked = state.restUntil = null;
  return save(['active', 'draft', 'picked', 'restUntil']);
}
export const finishWorkout = clearWorkout;

// Only offered before the first set, so there is never anything logged to lose.
export function pickDay(day) {
  state.picked = day === suggested().day ? null : { day, date: today() };
  state.active = state.draft = null;
  return save(['picked', 'active', 'draft']);
}

export function switchGym(gym) {
  if (state.gym === gym) return;
  state.gym = gym;
  state.draft = null;
  if (state.active && !setsIn(state.active.id).length) state.active = null;
  save(['gym', 'draft', 'active']);
}

export function moveInDay(id, direction) {
  state.exercises = moveExercise(state.exercises, id, direction);
  return save(['exercises']);
}

export function setNote(id, note) {
  exerciseById(id).note = note;
  return save(['exercises']);
}

export function setRest(seconds) {
  state.restSeconds = seconds;
  return save(['restSeconds']);
}

export function skipRest() {
  state.restUntil = null;
  return save(['restUntil']);
}

export function setUsual(day, usual) {
  startWorkout(day);
  state.active.usual = usual;
  state.draft = null;
  save(['active', 'draft']);
}

export function pickJump(exercise, jump) {
  state.jumps[exercise.id] = { session: sessionFor(exercise), jump };
  state.draft = null;
  save(['jumps', 'draft']);
}

export function saveDraft(exercise, n, values) {
  state.draft = { key: draftKey(exercise, n), values: { ...values } };
  save(['draft']);
}

export function logSet(exercise, n, values, plan) {
  const usualWeight = plan.light && plan.kind === 'weight'
    ? planFor(exercise, { usual: true }).sets[n - 1]?.weight
    : null;
  const set = {
    id: newId(),
    at: Date.now(),
    date: exercise.day === 'any' ? today() : state.active.date,
    session: sessionFor(exercise),
    exercise: exercise.id,
    day: exercise.day === 'any' ? 'any' : state.active.day,
    gym: state.gym,
    set: n,
    of: exercise.sets,
    weight: values.weight,
    reps: values.reps,
    seconds: values.seconds,
    light: usualWeight != null && values.weight < usualWeight,
    usual: exercise.day !== 'any' && state.active.usual,
  };
  state.sets.push(set);
  state.draft = null;
  state.restUntil = state.restSeconds ? set.at + state.restSeconds * 1000 : null;
  return save(['draft', 'restUntil'], { put: [set] });
}

export function changeSet(id, values) {
  const set = state.sets.find((s) => s.id === id);
  Object.assign(set, values);
  return save([], { put: [set] });
}

export function removeSet(...ids) {
  state.sets = state.sets.filter((s) => !ids.includes(s.id));
  return save([], { remove: ids });
}

export function putBack(...sets) {
  state.sets.push(...sets);
  state.draft = null;
  return save(['draft'], { put: sets });
}

// Opening an exercise starts a workout. If nothing was logged, picked or adjusted,
// going back to Today forgets it, so looking around never counts.
export function dropUntouchedWorkout() {
  const { active, jumps, draft } = state;
  if (!active || active.usual || setsIn(active.id).length || draft?.key.startsWith(active.id)) return;
  if (Object.values(jumps).some((j) => j.session === active.id)) return;
  state.active = null;
  save(['active']);
}

// ---------- food ----------

const saveFood = (date) => write((sets, store) => putFoodDay(store, date));

export function addFood(date, { name, calories, protein }) {
  state.foods.push({ id: newId(), at: Date.now(), date, name, calories, protein });
  return saveFood(date);
}

export function changeFood(id, values) {
  const food = state.foods.find((f) => f.id === id);
  Object.assign(food, values);
  return saveFood(food.date);
}

export function removeFood(id) {
  const { date } = state.foods.find((f) => f.id === id);
  state.foods = state.foods.filter((f) => f.id !== id);
  return saveFood(date);
}

export function putFoodBack(food) {
  state.foods.push(food);
  return saveFood(food.date);
}

export function setTargets(targets) {
  state.targets = targets;
  return save(['targets']);
}
