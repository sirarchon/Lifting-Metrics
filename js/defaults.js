// What a new phone starts with. All of it can be changed in Settings.

const dumbbells = (to) => Array.from({ length: to / 5 }, (_, i) => (i + 1) * 5);

export const GYMS = {
  home: { name: 'Home', dumbbells: dumbbells(80), plate: 2.5, barbellMax: 225, machineStep: 10 },
  full: { name: 'Full gym', dumbbells: dumbbells(120), plate: 2.5, barbellMax: null, machineStep: 10 },
};

export const newExercise = (fields) => ({
  rule: 'strict', equipment: 'dumbbell', gyms: ['home'], sets: 3, low: 6, high: 10,
  goal: null, removed: false, ...fields,
});

const list = (day, exercises) =>
  exercises.map(([id, name, more]) => newExercise({ id, name, day, ...more }));

export const EXERCISES = [
  ...list('push', [
    ['incline-dumbbell-press', 'Incline dumbbell press'],
    ['lying-flies', 'Lying flies'],
    ['front-raises', 'Front raises'],
    ['lateral-raises', 'Lateral raises'],
    ['shoulder-press', 'Shoulder press'],
    ['overhead-tricep-extension', 'Overhead tricep extension', { rule: 'loose' }],
  ]),
  ...list('pull', [
    ['bicep-curls', 'Bicep curls', { rule: 'loose' }],
    ['hammer-curls', 'Hammer curls', { rule: 'loose' }],
    ['reverse-curls', 'Reverse curls'],
    ['one-arm-rows', 'One-arm rows'],
  ]),
  ...list('legs', [
    ['leg-press', 'Leg press', { equipment: 'machine', gyms: ['full'] }],
  ]),
  ...list('any', [
    ['dead-hangs', 'Dead hangs', { rule: 'timed', equipment: 'body', gyms: ['home', 'full'] }],
  ]),
];
