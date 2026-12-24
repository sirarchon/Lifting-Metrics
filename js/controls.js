// The weight, reps and seconds controls, shared by logging a set and fixing an old one.
import { stepper } from './stepper.js';
import { stepWeight } from './rules.js';
import { UNITS } from './words.js';

// What a logged set measured, even if its exercise was changed later.
export const kindOf = (set) => (set.seconds != null ? 'seconds' : set.weight != null ? 'weight' : 'reps');

export const isReady = (kind, values) =>
  (kind === 'weight' ? values.weight > 0 && values.reps > 0 : kind === 'reps' ? values.reps != null : values.seconds > 0);

// Changes `values` in place and calls onchange after each change.
export function controls({ kind, equipment, gear, values, onchange }) {
  const count = (from) => (value, direction) => Math.max(from, (value ?? 0) + direction);
  const pounds = (value, direction) => {
    if (value) return stepWeight(value, direction, equipment, gear);
    if (direction < 0) return value;
    return equipment === 'dumbbell' ? Math.min(...gear.dumbbells) : equipment === 'barbell' ? 45 : gear.machineStep;
  };
  const control = (key, label, step) => stepper({
    kind: key, label, unit: UNITS[key], value: values[key], step,
    onchange: (value) => { values[key] = value; onchange(); },
  });
  if (kind === 'seconds') return [control('seconds', 'Seconds', count(1))];
  return [kind === 'weight' && control('weight', 'Weight', pounds), control('reps', 'Reps', count(kind === 'reps' ? 0 : 1))];
}
