// How numbers, days and dates read on screen.
import { dayNumber } from './rules.js';

export const DAY_NAMES = { push: 'Push', pull: 'Pull', legs: 'Legs', rest: 'Rest', any: 'Every day' };
export const RULE_NAMES = { strict: 'Every set', loose: 'Top set', timed: 'Timed' };
export const EQUIPMENT_NAMES = { dumbbell: 'Dumbbells', barbell: 'Barbell', machine: 'Machine', body: 'Body weight' };
export const UNITS = { weight: 'lb', reps: 'reps', seconds: 'sec' };

export function setText(set) {
  if (set.seconds != null) return `${set.seconds} sec`;
  return set.weight != null ? `${set.weight} × ${set.reps}` : `${set.reps} reps`;
}

export function dateText(date, today) {
  const d = new Date(dayNumber(date) * 86400000);
  const sameYear = date.slice(0, 4) === today.slice(0, 4);
  return d.toLocaleDateString('en-US', {
    month: 'short', day: 'numeric', timeZone: 'UTC', ...(sameYear ? {} : { year: 'numeric' }),
  });
}
