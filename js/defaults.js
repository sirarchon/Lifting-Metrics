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

export const idFor = (name) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'exercise';

// ---------- every lift offered when making a plan ----------

const MACHINE = { equipment: 'machine', gyms: ['full'] };
const BARBELL = { equipment: 'barbell' };
const BODY = { equipment: 'body', gyms: ['home', 'full'] };
const TIMED = { ...BODY, rule: 'timed' };
const LOOSE = { rule: 'loose' };
const MORE_REPS = { low: 10, high: 15 };
const FEWER_REPS = { low: 5, high: 8 };

const onDay = (day, muscles) => Object.fromEntries(Object.entries(muscles).map(([muscle, lifts]) =>
  [muscle, lifts.map(([name, ...more]) => newExercise(Object.assign({ id: idFor(name), name, day }, ...more)))]));

// By day, then muscle, with the big lifts of each muscle first. No extras means dumbbells.
export const LIFTS = {
  push: onDay('push', {
    Chest: [
      ['Bench press', BARBELL],
      ['Incline bench press', BARBELL],
      ['Flat dumbbell press'],
      ['Incline dumbbell press'],
      ['Chest press', MACHINE],
      ['Dips', BODY],
      ['Push-ups', BODY, MORE_REPS],
      ['Lying flies'],
      ['Cable flies', MACHINE],
      ['Machine flies', MACHINE],
    ],
    Shoulders: [
      ['Overhead press', BARBELL],
      ['Shoulder press'],
      ['Arnold press'],
      ['Machine shoulder press', MACHINE],
      ['Lateral raises'],
      ['Cable lateral raises', MACHINE],
      ['Front raises'],
    ],
    Triceps: [
      ['Close-grip bench press', BARBELL],
      ['Skull crushers', BARBELL, LOOSE],
      ['Overhead tricep extension', LOOSE],
      ['Tricep pushdowns', MACHINE, LOOSE],
      ['Tricep kickbacks', LOOSE],
      ['Bench dips', BODY],
    ],
  }),
  pull: onDay('pull', {
    Back: [
      ['Deadlifts', BARBELL, FEWER_REPS],
      ['Pull-ups', BODY],
      ['Chin-ups', BODY],
      ['Lat pulldowns', MACHINE],
      ['Barbell rows', BARBELL],
      ['One-arm rows'],
      ['Chest-supported rows'],
      ['Seated cable rows', MACHINE],
      ['Shrugs'],
      ['Rear delt flies'],
      ['Face pulls', MACHINE, MORE_REPS],
    ],
    Biceps: [
      ['Barbell curls', BARBELL, LOOSE],
      ['Bicep curls', LOOSE],
      ['Hammer curls', LOOSE],
      ['Incline curls', LOOSE],
      ['Preacher curls', BARBELL, LOOSE],
      ['Concentration curls', LOOSE],
      ['Cable curls', MACHINE, LOOSE],
      ['Reverse curls'],
    ],
  }),
  legs: onDay('legs', {
    Quads: [
      ['Back squats', BARBELL],
      ['Front squats', BARBELL],
      ['Goblet squats'],
      ['Leg press', MACHINE],
      ['Hack squats', MACHINE],
      ['Bulgarian split squats'],
      ['Lunges'],
      ['Step-ups'],
      ['Leg extensions', MACHINE, MORE_REPS],
    ],
    'Hamstrings and glutes': [
      ['Romanian deadlifts'],
      ['Barbell Romanian deadlifts', BARBELL],
      ['Hip thrusts', BARBELL],
      ['Leg curls', MACHINE],
      ['Glute bridges', BODY, MORE_REPS],
    ],
    Calves: [
      ['Calf raises', MACHINE, MORE_REPS],
      ['Seated calf raises', MACHINE, MORE_REPS],
      ['Dumbbell calf raises', MORE_REPS],
    ],
  }),
  any: onDay('any', {
    Abs: [
      ['Planks', TIMED],
      ['Side planks', TIMED],
      ['Hanging knee raises', BODY],
      ['Leg raises', BODY],
      ['Crunches', BODY, MORE_REPS],
      ['Cable crunches', MACHINE, MORE_REPS],
    ],
    Grip: [
      ['Dead hangs', TIMED],
    ],
  }),
};

// The lifts of one day a gym has the equipment for: { Chest: [...], ... }
// A full gym has all that a home does, and machines too.
export const liftsAt = (gym, day) => Object.fromEntries(Object.entries(LIFTS[day])
  .map(([muscle, lifts]) => [muscle, lifts.filter((e) => gym !== 'home' || e.gyms.includes('home'))]));

// ---------- the ready-made plan ----------

const every = Object.values(LIFTS).flatMap(Object.values).flat();
export const EXERCISES = [
  'incline-dumbbell-press', 'lying-flies', 'front-raises', 'lateral-raises', 'shoulder-press', 'overhead-tricep-extension',
  'bicep-curls', 'hammer-curls', 'reverse-curls', 'one-arm-rows',
  'leg-press',
  'dead-hangs',
].map((id) => every.find((e) => e.id === id));
