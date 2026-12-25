// How numbers, days and dates read on screen.
import { dayNumber } from './rules.js';

export const DAY_NAMES = { push: 'Push', pull: 'Pull', legs: 'Legs', rest: 'Rest', any: 'Every day' };
export const EQUIPMENT_NAMES = { dumbbell: 'Dumbbells', barbell: 'Barbell', machine: 'Machine', body: 'Body weight' };
export const UNITS = { weight: 'lb', reps: 'reps', seconds: 'sec' };

export function setText(set) {
  if (set.seconds != null) return `${set.seconds} sec`;
  return set.weight != null ? `${set.weight} × ${set.reps}` : `${set.reps} reps`;
}

// A whole exercise on one line: "50 × 8, 8, 7", or "50 × 8, 45 × 9" when the weight changed.
export function setsText(sets) {
  if (sets[0].seconds != null) return `${sets.map((s) => s.seconds).join(', ')} sec`;
  if (sets[0].weight == null) return `${sets.map((s) => s.reps).join(', ')} reps`;
  return sets.map((s, i) => (s.weight === sets[i - 1]?.weight ? s.reps : `${s.weight} × ${s.reps}`)).join(', ');
}

export const amountText = (n) => n.toLocaleString('en-US');
export const clock = (seconds) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

const written = (date, options) => new Date(dayNumber(date) * 86400000).toLocaleDateString('en-US', { timeZone: 'UTC', ...options });
export const weekdayText = (date) => written(date, { weekday: 'short', month: 'short', day: 'numeric' });
export const monthText = (month, today) =>
  written(`${month}-01`, { month: 'long', ...(month.slice(0, 4) === today.slice(0, 4) ? {} : { year: 'numeric' }) });

export function dateText(date, today) {
  const d = new Date(dayNumber(date) * 86400000);
  const sameYear = date.slice(0, 4) === today.slice(0, 4);
  return d.toLocaleDateString('en-US', {
    month: 'short', day: 'numeric', timeZone: 'UTC', ...(sameYear ? {} : { year: 'numeric' }),
  });
}
