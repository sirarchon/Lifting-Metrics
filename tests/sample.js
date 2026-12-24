// Made-up history for trying the screens. Used by hand from the browser console:
//   const { fill } = await import('/tests/sample.js'); await fill({ endDaysAgo: 1 })
// It replaces whatever is saved in that browser.
import { restore, today } from '../js/store.js';
import { GYMS, EXERCISES } from '../js/defaults.js';
import { dayNumber, fromDayNumber, planExercise } from '../js/rules.js';

export async function fill({ workouts = 14, endDaysAgo = 1, lastDay = 'push', perfect = false, goals = { 'incline-dumbbell-press': 70, 'dead-hangs': 90 } } = {}) {
  const exercises = structuredClone(EXERCISES).map((e) => ({ ...e, goal: goals[e.id] ?? null }));
  const start = { 'incline-dumbbell-press': 45, 'shoulder-press': 35, 'one-arm-rows': 50 };
  const sets = [];
  // Home cycle is push, pull, rest, counted back from the last workout.
  const order = ['push', 'pull'];
  const days = [];
  let date = dayNumber(today()) - endDaysAgo;
  let i = order.indexOf(lastDay);
  while (days.length < workouts) {
    days.unshift({ day: order[i], date: fromDayNumber(date) });
    date -= order[i] === 'push' ? 2 : 1;
    i = 1 - i;
  }
  let at = Date.now() - 90 * 86400000;
  for (const { day, date: d } of days) {
    for (const e of exercises.filter((x) => (x.day === day || x.day === 'any') && x.gyms.includes('home'))) {
      const session = e.day === 'any' ? `any-${d}` : `w-${d}`;
      const plan = planExercise({ exercise: e, sets, gear: GYMS.home, gym: 'home', today: d, session });
      plan.sets.forEach((p, n) => sets.push({
        id: `sample-${sets.length}`, at: (at += 60000), date: d, session, exercise: e.id, day: e.day, gym: 'home', set: n + 1, of: 3,
        weight: plan.kind === 'weight' ? p.weight ?? start[e.id] ?? 20 : null,
        reps: plan.kind === 'seconds' ? null : p.weight === null ? 7 : Math.max(6, p.reps - (!perfect && n === 2 && sets.length % 5 === 0 ? 1 : 0)),
        seconds: plan.kind === 'seconds' ? (p.seconds ?? 30) : null, light: false, usual: false,
      }));
    }
  }
  await restore({ gym: 'home', gyms: structuredClone(GYMS), exercises, sets, active: null, jumps: {} });
  location.hash = '';
  location.hash = 'today';
  return `${sets.length} sets, last workout ${days.at(-1).day} on ${days.at(-1).date}`;
}

