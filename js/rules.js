// The workout rules: which day it is, when weight goes up, time off, goals.
// Nothing here touches the screen, storage or the clock. Everything comes in as
// arguments, so tests/rules.test.js can check it alone.
//
// A logged set looks like:
//   { id, at, date: '2026-12-23', session, exercise, day, gym,
//     set: 1, of: 3, weight, reps, seconds, light, usual }

export const CYCLE = ['push', 'pull', 'legs', 'rest'];
export const DAYS_OFF = 7; // a gap this long suggests a lighter start
export const LIGHTER_BY = 0.1;
export const SESSIONS_FOR_DATE = 4;

// ---------- dates ----------

export const dayNumber = (date) => {
  const [y, m, d] = date.split('-').map(Number);
  return Date.UTC(y, m - 1, d) / 86400000;
};
export const fromDayNumber = (n) => new Date(n * 86400000).toISOString().slice(0, 10);
// '2026-12' as dates, with nulls in front so each week starts on Sunday.
export function monthDays(month) {
  const first = dayNumber(`${month}-01`);
  const length = dayNumber(`${stepMonth(month, 1)}-01`) - first;
  return [...Array((first + 4) % 7).fill(null), ...Array.from({ length }, (_, i) => fromDayNumber(first + i))];
}
export function stepMonth(month, by) {
  const [y, m] = month.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1 + by, 1)).toISOString().slice(0, 7);
}
export const daysBetween = (from, to) => dayNumber(to) - dayNumber(from);

// ---------- sessions ----------

// 'weight' (weight and reps), 'reps' (body weight) or 'seconds' (timed)
export function measure(exercise) {
  if (exercise.rule === 'timed') return 'seconds';
  return exercise.equipment === 'body' ? 'reps' : 'weight';
}

export function sessionsOf(sets) {
  const bySession = new Map();
  for (const set of sets) {
    if (!bySession.has(set.session)) {
      bySession.set(set.session, { id: set.session, date: set.date, day: set.day, at: set.at, sets: [] });
    }
    const session = bySession.get(set.session);
    session.sets.push(set);
    if (set.at < session.at) session.at = set.at;
  }
  const list = [...bySession.values()];
  for (const session of list) session.sets.sort((a, b) => a.set - b.set);
  return list.sort((a, b) => a.date.localeCompare(b.date) || a.at - b.at);
}

export function exerciseSessions(sets, exercise) {
  const kind = measure(exercise);
  return sessionsOf(sets.filter((s) => s.exercise === exercise.id && s[kind] != null));
}

// Dead hangs and other every-day exercises are not workouts.
export const workoutsOf = (sets) => sessionsOf(sets.filter((s) => s.day !== 'any'));

// ---------- which day comes up ----------

// `available` holds the days that have at least one exercise at the current gym.
// A day with none is left out of the cycle.
// `picked` is a day chosen by hand. It wins if this gym has exercises for it.
// Returns { day, start }: the day to show, and the workout Start begins.
export function nextDay({ sets, today, available, picked = null }) {
  const has = (day) => available.includes(day);
  if (has(picked)) return { day: picked, start: picked };
  if (!CYCLE.some(has)) return { day: null, start: null };

  const follow = (day) => {
    let i = CYCLE.indexOf(day);
    do i = (i + 1) % CYCLE.length;
    while (CYCLE[i] !== 'rest' && !has(CYCLE[i]));
    return CYCLE[i];
  };

  const last = workoutsOf(sets).at(-1);
  let day = last ? follow(last.day) : follow('rest');
  if (day === 'rest') {
    const start = follow('rest');
    // Rest lasts one day. After that the next workout is up.
    if (daysBetween(last.date, today) <= 1) return { day, start };
    day = start;
  }
  return { day, start: day };
}

// ---------- exercise order ----------

// Moves an exercise one place up (-1) or down (1) among the others on its day.
export function moveExercise(exercises, id, direction) {
  const list = [...exercises];
  const from = list.findIndex((e) => e.id === id);
  let to = from + direction;
  while (list[to] && (list[to].removed || list[to].day !== list[from].day)) to += direction;
  if (from < 0 || !list[to]) return exercises;
  [list[from], list[to]] = [list[to], list[from]];
  return list;
}

// ---------- weights the equipment allows ----------

// gear: { dumbbells: [5, 10, ...], plate: 2.5, barbellMax: 225 | null, machineStep: 10 }
export function stepWeight(weight, direction, equipment, gear) {
  if (equipment === 'dumbbell') {
    const list = [...gear.dumbbells].sort((a, b) => a - b);
    const next = direction > 0 ? list.find((w) => w > weight) : list.findLast((w) => w < weight);
    return next ?? weight;
  }
  const step = equipment === 'barbell' ? gear.plate * 2 : gear.machineStep;
  const next = weight + direction * step;
  if (next <= 0) return weight;
  if (direction > 0 && equipment === 'barbell' && gear.barbellMax && next > gear.barbellMax) return weight;
  return next;
}

export function jumpWeight(weight, jumps, equipment, gear) {
  for (let i = 0; i < jumps; i++) weight = stepWeight(weight, 1, equipment, gear);
  return weight;
}

// About 10% lighter, rounded to a weight that exists. A tie goes to the lighter one.
export function lighterWeight(weight, equipment, gear) {
  const target = weight * (1 - LIGHTER_BY);
  if (equipment === 'dumbbell') {
    return [...gear.dumbbells, weight]
      .filter((w) => w <= weight)
      .sort((a, b) => Math.abs(a - target) - Math.abs(b - target) || a - b)[0];
  }
  const step = equipment === 'barbell' ? gear.plate * 2 : gear.machineStep;
  const lighter = weight - Math.round((weight - target) / step) * step;
  return lighter > 0 ? lighter : weight;
}

// A weight from the other gym that this gym does not have drops to the nearest one below.
function fitWeight(weight, equipment, gear) {
  if (equipment === 'dumbbell' && !gear.dumbbells.includes(weight)) {
    return gear.dumbbells.filter((w) => w < weight).sort((a, b) => b - a)[0] ?? Math.min(...gear.dumbbells);
  }
  if (equipment === 'barbell' && gear.barbellMax) return Math.min(weight, gear.barbellMax);
  return weight;
}

// ---------- when weight goes up ----------

const topWeight = (session) => Math.max(...session.sets.map((s) => s.weight));
const longest = (session) => Math.max(...session.sets.map((s) => s.seconds));

export function metRule(exercise, session, previous) {
  if (!session) return false;
  if (exercise.rule === 'timed') return Boolean(previous) && longest(session) > longest(previous);
  if (exercise.rule === 'loose') {
    const top = measure(exercise) === 'weight' ? topWeight(session) : null;
    return session.sets.some((s) => (top === null || s.weight === top) && s.reps >= exercise.high);
  }
  // Strict: every planned set was done, and every one reached the top of the range.
  const planned = Math.max(...session.sets.map((s) => s.of));
  return session.sets.length >= planned && session.sets.every((s) => s.reps >= exercise.high);
}

// ---------- time off ----------

// True when a week or more passed without any workout since this exercise was last
// done. Looking per exercise means the whole first cycle back starts lighter, not
// just the first day. Going back to usual weights once settles it for that cycle.
export function isBackFromBreak({ sets, exercise, today, session }) {
  const last = sessionsOf(sets.filter((s) => s.exercise === exercise.id && s.session !== session)).at(-1);
  if (!last || exercise.day === 'any') return false;

  const since = workoutsOf(sets).filter((w) => w.id !== session && w.date >= last.date);
  const dates = [last.date, ...since.map((w) => w.date), today];
  let back = null;
  for (let i = 1; i < dates.length; i++) {
    if (daysBetween(dates[i - 1], dates[i]) >= DAYS_OFF) back = dates[i];
  }
  if (!back) return false;
  return !since.some((w) => w.date >= back && w.id !== last.id && w.sets.some((s) => s.usual));
}

// ---------- the plan for an exercise ----------

// Returns { kind, sets: [{ weight, reps, seconds }], up, light, choices }
//   up      the rule was met, so the weight goes up (timed: the last hold was longer)
//   choices [{ jump, weight }] to pick from when `up`: keep, one step, two steps
//   sets    null values mean this is the first time and there is nothing to fill in
export function planExercise({ exercise, sets, gear, gym, today, session = null, jump = 1, usual = false }) {
  const kind = measure(exercise);
  const past = exerciseSessions(sets, exercise).filter((s) => s.id !== session);
  // A light session is a stopgap, so the next plan is built on the last normal one.
  const normal = past.filter((s) => !s.sets.some((set) => set.light));
  const last = normal.at(-1);
  const count = exercise.sets;
  const plan = { kind, up: false, light: false, choices: [], sets: [] };

  if (!last) {
    const reps = kind === 'seconds' ? null : exercise.low;
    plan.sets = Array.from({ length: count }, () => ({ weight: null, reps, seconds: null }));
    return plan;
  }

  const from = Array.from({ length: count }, (_, i) => last.sets[i] ?? last.sets.at(-1));
  const met = metRule(exercise, last, normal.at(-2));

  if (kind === 'seconds') {
    // The target is always a longer hold than last time. `up` says the last one was.
    plan.up = met;
    plan.sets = from.map((s) => ({ weight: null, reps: null, seconds: s.seconds + 1 }));
    return plan;
  }

  const back = !usual && isBackFromBreak({ sets, exercise, today, session });

  if (kind === 'reps') {
    plan.sets = from.map((s) => ({ weight: null, reps: s.reps + (back ? 0 : 1), seconds: null }));
    plan.light = back;
    return plan;
  }

  const weights = from.map((s) => (s.gym === gym ? s.weight : fitWeight(s.weight, exercise.equipment, gear)));

  if (back) {
    plan.light = true;
    plan.sets = from.map((s, i) => ({
      weight: lighterWeight(weights[i], exercise.equipment, gear),
      reps: Math.min(s.reps, exercise.high),
      seconds: null,
    }));
    return plan;
  }

  const top = Math.max(...weights);
  const one = jumpWeight(top, 1, exercise.equipment, gear);
  // Moving to a gym that cannot match the weight is not a reason to go up from there.
  const fits = weights.every((w, i) => w === from[i].weight);
  plan.up = met && fits && one > top;

  if (plan.up) {
    const two = jumpWeight(top, 2, exercise.equipment, gear);
    plan.choices = [{ jump: 0, weight: top }, { jump: 1, weight: one }];
    if (two > one) plan.choices.push({ jump: 2, weight: two });
  }

  const jumps = plan.up ? jump : 0;
  plan.sets = from.map((s, i) => ({
    weight: jumpWeight(weights[i], jumps, exercise.equipment, gear),
    reps: jumps ? exercise.low : Math.max(Math.min(s.reps + 1, exercise.high), Math.min(s.reps, exercise.high)),
    seconds: null,
  }));
  return plan;
}

// What to show for set number `n`, given the sets already logged this session.
// A changed weight carries on to the next set. The first time through, everything does.
export function fillSet(plan, logged, n) {
  const planned = plan.sets[n - 1] ?? plan.sets.at(-1);
  const before = logged.filter((s) => s.set < n).sort((a, b) => a.set - b.set).at(-1);
  if (!before) return { ...planned };
  const plannedBefore = plan.sets[before.set - 1] ?? planned;

  if (plan.kind === 'seconds') return { ...planned, seconds: planned.seconds ?? before.seconds };
  if (plan.kind === 'reps') return { ...planned };
  if (planned.weight === null) return { ...planned, weight: before.weight, reps: before.reps };
  const changed = plannedBefore.weight === planned.weight && before.weight !== planned.weight;
  return { ...planned, weight: changed ? before.weight : planned.weight };
}

export const nextSetNumber = (logged, count) => {
  for (let n = 1; n <= count; n++) if (!logged.some((s) => s.set === n)) return n;
  return null;
};

// ---------- progress and goals ----------

// How strong a set was. Weight and reps count together: the answer is the weight that
// would be as hard for the bottom of the rep range, so 50 x 10 beats 50 x 6 and a goal
// weight sits on the same scale.
export function strength(exercise, set) {
  const kind = measure(exercise);
  if (kind !== 'weight') return set[kind];
  return (set.weight * (1 + set.reps / 30)) / (1 + exercise.low / 30);
}

const strongest = (exercise, session) =>
  session.sets.reduce((a, b) => (strength(exercise, b) > strength(exercise, a) ? b : a));

// What to show when a workout ends. A best needs an earlier session to beat.
export function workoutSummary({ sets, exercises, session }) {
  const mine = sets.filter((s) => s.session === session);
  if (!mine.length) return null;
  const times = mine.map((s) => s.at);
  const lifts = [...new Set(mine.map((s) => s.exercise))];
  const bests = lifts.flatMap((id) => {
    const exercise = exercises.find((e) => e.id === id);
    const all = exercise ? exerciseSessions(sets, exercise) : [];
    const at = all.findIndex((s) => s.id === session);
    if (at < 1) return [];
    const set = strongest(exercise, all[at]);
    const before = Math.max(...all.slice(0, at).map((s) => strength(exercise, strongest(exercise, s))));
    return strength(exercise, set) > before + 1e-9 ? [{ exercise, set }] : [];
  });
  return {
    day: mine[0].day, date: mine[0].date, sets: mine.length, lifts, bests,
    minutes: Math.max(1, Math.round((Math.max(...times) - Math.min(...times)) / 60000)),
  };
}

// One point per session, from its strongest set.
export function progressPoints(sets, exercise) {
  return exerciseSessions(sets, exercise).map((s) => {
    const best = strongest(exercise, s);
    return { date: s.date, value: strength(exercise, best), best };
  });
}

// How far a lift has come since the first time: in weight, or in reps when the weight is the same.
export function gainOf(points, exercise) {
  if (points.length < 2) return null;
  const [first, last] = [points[0], points.at(-1)];
  const kind = measure(exercise);
  const more = (key) => Number((last.best[key] - first.best[key]).toFixed(2));
  if (more(kind) > 0) return { by: more(kind), kind, since: first.date };
  if (kind === 'weight' && more('weight') === 0 && more('reps') > 0) return { by: more('reps'), kind: 'reps', since: first.date };
  return null;
}

// Returns { reached: date } | { ready: true } | { date } | null.
// Reached means the goal weight was really lifted for the bottom of the rep range.
// Ready means the last session was strong enough for it at some other weight.
export function goalEstimate({ sets, exercise, today }) {
  if (!exercise.goal) return null;
  const kind = measure(exercise);
  const did = (set) => set[kind] >= exercise.goal && (kind !== 'weight' || set.reps >= exercise.low);
  const sessions = exerciseSessions(sets, exercise);
  const hit = sessions.find((s) => s.sets.some(did));
  if (hit) return { reached: hit.date };

  const normal = sessions.filter((s) => !s.sets.some((set) => set.light)).slice(-12);
  const points = progressPoints(normal.flatMap((s) => s.sets), exercise)
    .map((p) => ({ x: dayNumber(p.date), y: p.value }));
  if (points.length && points.at(-1).y >= exercise.goal) return { ready: true };
  if (points.length < SESSIONS_FOR_DATE) return null;

  const mean = (key) => points.reduce((sum, p) => sum + p[key], 0) / points.length;
  const mx = mean('x');
  const my = mean('y');
  const spread = points.reduce((sum, p) => sum + (p.x - mx) ** 2, 0);
  if (!spread) return null;
  const slope = points.reduce((sum, p) => sum + (p.x - mx) * (p.y - my), 0) / spread;
  if (slope <= 1e-9) return null;

  const now = dayNumber(today);
  const when = Math.max(Math.ceil(mx + (exercise.goal - my) / slope), now + 1);
  return when - now > 365 * 3 ? null : { date: fromDayNumber(when) };
}
