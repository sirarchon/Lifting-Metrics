// Turning saved data into a backup file and checking one before it replaces anything.
// No screens or storage here, so tests/backup.test.js can check it alone.

import { GYMS } from './defaults.js';
import { daysBetween } from './rules.js';

const APP = 'lifting-metrics';
const DAYS = ['push', 'pull', 'legs', 'any'];
const RULES = ['strict', 'loose', 'timed'];
const EQUIPMENT = ['dumbbell', 'barbell', 'machine', 'body'];

// The Claude API key is left out on purpose: backup files get emailed and synced.
export function makeBackup(state, now) {
  const { gym, gyms, exercises, sets, active, jumps, restSeconds, foods, targets } = state;
  return JSON.stringify({ app: APP, version: 1, savedAt: now.toISOString(), gym, gyms, exercises, sets, active, jumps, restSeconds, foods, targets });
}

export const REMIND_AFTER = 14; // days

// True when anything logged has gone two weeks without a backup.
export function backupDue({ logged, lastBackup, today }) {
  const unsaved = logged.map((entry) => entry.date).filter((date) => !lastBackup || date >= lastBackup).sort();
  return unsaved.length > 0 && daysBetween(lastBackup ?? unsaved[0], today) >= REMIND_AFTER;
}

const isNumber = (v) => typeof v === 'number' && Number.isFinite(v) && v >= 0;
const isCount = (v) => Number.isInteger(v) && v >= 1;
const isText = (v) => typeof v === 'string' && v.length > 0;
const isDate = (v) => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v);
const maybe = (check) => (v) => v === null || v === undefined || check(v);

const goodGym = (g) =>
  g && isText(g.name) && Array.isArray(g.dumbbells) && g.dumbbells.length > 0 &&
  g.dumbbells.every((w) => isNumber(w) && w > 0) &&
  isNumber(g.plate) && g.plate > 0 && isNumber(g.machineStep) && g.machineStep > 0 && maybe(isNumber)(g.barbellMax);

const goodExercise = (e) =>
  e && isText(e.id) && isText(e.name) && DAYS.includes(e.day) && RULES.includes(e.rule) &&
  EQUIPMENT.includes(e.equipment) && Array.isArray(e.gyms) && e.gyms.every((g) => g in GYMS) &&
  isCount(e.sets) && isCount(e.low) && isCount(e.high) && e.low <= e.high && maybe(isNumber)(e.goal) &&
  maybe((v) => typeof v === 'string')(e.note);

const goodSet = (s) =>
  s && isText(s.id) && isNumber(s.at) && isDate(s.date) && isText(s.session) && isText(s.exercise) &&
  DAYS.includes(s.day) && s.gym in GYMS && isCount(s.set) && isCount(s.of) &&
  [s.weight, s.reps, s.seconds].every(maybe(isNumber));

const goodFood = (f) =>
  f && isText(f.id) && isNumber(f.at) && isDate(f.date) && isText(f.name) && isNumber(f.calories) && isNumber(f.protein);

const goodTargets = (t) => typeof t === 'object' && [t.calories, t.protein].every(maybe(isNumber));

const goodActive = (a) =>
  isText(a.id) && DAYS.includes(a.day) && isDate(a.date) && isNumber(a.startedAt);

// Returns the data to restore, or null if the file is not a usable backup.
export function readBackup(text) {
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    return null;
  }
  if (!data || data.app !== APP || data.version !== 1) return null;
  const { gym, gyms, exercises, sets, active = null, jumps = {}, restSeconds, foods, targets, savedAt } = data;
  const good =
    gym in GYMS && gyms && Object.keys(GYMS).every((id) => goodGym(gyms[id])) &&
    Array.isArray(exercises) && exercises.every(goodExercise) &&
    Array.isArray(sets) && sets.every(goodSet) &&
    maybe(goodActive)(active) && typeof jumps === 'object' && maybe(isNumber)(restSeconds) &&
    maybe((list) => Array.isArray(list) && list.every(goodFood))(foods) && maybe(goodTargets)(targets);
  return good ? { gym, gyms, exercises, sets, active, jumps: jumps ?? {}, restSeconds, foods, targets, savedAt } : null;
}
