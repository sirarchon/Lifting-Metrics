import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import {
  nextDay, metRule, planExercise, fillSet, stepWeight, lighterWeight, isBackFromBreak,
  goalEstimate, gainOf, progressPoints, moveExercise, workoutSummary, monthDays, stepMonth, nextSetNumber, fromDayNumber, dayNumber,
} from '../js/rules.js';

const gear = {
  dumbbells: Array.from({ length: 16 }, (_, i) => (i + 1) * 5),
  plate: 2.5,
  barbellMax: 225,
  machineStep: 10,
};
const press = { id: 'press', day: 'push', rule: 'strict', equipment: 'dumbbell', sets: 3, low: 6, high: 10 };
const curl = { ...press, id: 'curl', day: 'pull', rule: 'loose' };
const hang = { ...press, id: 'hang', day: 'any', rule: 'timed', equipment: 'body' };
const pullup = { ...press, id: 'pullup', day: 'pull', equipment: 'body' };

let clock = 0;
// done(press, '2026-12-01', [[50, 10], [50, 10], [50, 10]])
const done = (exercise, date, sets, extra = {}) =>
  sets.map(([weight, reps], i) => ({
    id: `s${++clock}`, at: clock, date, session: `${exercise.day}-${date}`, exercise: exercise.id,
    day: exercise.day, gym: 'home', set: i + 1, of: exercise.sets, weight, reps, seconds: null, ...extra,
  }));
const hung = (date, holds) =>
  done(hang, date, holds.map(() => [null, null])).map((s, i) => ({ ...s, seconds: holds[i] }));
const plan = (exercise, sets, today, extra = {}) =>
  planExercise({ exercise, sets, gear, gym: 'home', today, ...extra });
const show = (p) => p.sets.map((s) => (s.seconds ?? (s.weight === null ? s.reps : `${s.weight}x${s.reps}`)));

describe('which day comes up', () => {
  const all = ['push', 'pull', 'legs'];
  const did = (day, date) => done({ ...press, day }, date, [[50, 8]]);
  const day = (sets, today, available = all) => nextDay({ sets, today, available });

  test('a picked day wins, unless this gym has nothing for it', () => {
    const sets = did('push', '2026-12-01');
    const pick = (picked, available = all) => nextDay({ sets, today: '2026-12-02', available, picked });
    assert.deepEqual(pick('legs'), { day: 'legs', start: 'legs' });
    assert.equal(pick('legs', ['push', 'pull']).day, 'pull');
    assert.equal(pick(null).day, 'pull');
  });
  test('starts with push', () => assert.equal(day([], '2026-12-01').day, 'push'));
  test('goes push, pull, legs, rest, push', () => {
    assert.equal(day(did('push', '2026-12-01'), '2026-12-02').day, 'pull');
    assert.equal(day(did('pull', '2026-12-02'), '2026-12-03').day, 'legs');
    assert.equal(day(did('legs', '2026-12-03'), '2026-12-04').day, 'rest');
    assert.equal(day(did('legs', '2026-12-03'), '2026-12-05').day, 'push');
  });
  test('a missed day shifts the cycle and skips nothing', () => {
    assert.equal(day(did('push', '2026-12-01'), '2026-12-05').day, 'pull');
    assert.equal(day(did('pull', '2026-12-01'), '2026-12-20').day, 'legs');
  });
  test('a rest day still offers the next workout', () => {
    assert.deepEqual(day(did('legs', '2026-12-03'), '2026-12-04'), { day: 'rest', start: 'push' });
  });
  test('a day with no exercises is left out', () => {
    const noLegs = ['push', 'pull'];
    assert.deepEqual(day(did('pull', '2026-12-02'), '2026-12-03', noLegs), { day: 'rest', start: 'push' });
    assert.equal(day(did('pull', '2026-12-02'), '2026-12-04', noLegs).day, 'push');
    assert.equal(day(did('push', '2026-12-02'), '2026-12-03', ['legs']).day, 'legs');
  });
  test('nothing set up', () => assert.equal(day([], '2026-12-01', []).day, null));
  test('dead hangs do not move the cycle', () => {
    const sets = [...did('push', '2026-12-01'), ...hung('2026-12-02', [30])];
    assert.equal(day(sets, '2026-12-03').day, 'pull');
  });
});

describe('strict rule', () => {
  test('10, 10, 10 at 50 goes to 55 for 6', () => {
    const p = plan(press, done(press, '2026-12-01', [[50, 10], [50, 10], [50, 10]]), '2026-12-05');
    assert.equal(p.up, true);
    assert.deepEqual(show(p), ['55x6', '55x6', '55x6']);
  });
  test('10, 10, 8 stays at 50 and aims for one more rep', () => {
    const p = plan(press, done(press, '2026-12-01', [[50, 10], [50, 10], [50, 8]]), '2026-12-05');
    assert.equal(p.up, false);
    assert.deepEqual(show(p), ['50x10', '50x10', '50x9']);
  });
  test('an unfinished exercise does not count', () => {
    const sets = done(press, '2026-12-01', [[50, 10], [50, 10]]);
    assert.equal(plan(press, sets, '2026-12-05').up, false);
  });
  test('keep the weight, or take a bigger jump', () => {
    const sets = done(press, '2026-12-01', [[50, 10], [50, 10], [50, 10]]);
    assert.deepEqual(plan(press, sets, '2026-12-05').choices.map((c) => c.weight), [50, 55, 60]);
    assert.deepEqual(show(plan(press, sets, '2026-12-05', { jump: 0 })), ['50x10', '50x10', '50x10']);
    assert.deepEqual(show(plan(press, sets, '2026-12-05', { jump: 2 })), ['60x6', '60x6', '60x6']);
  });
  test('at the heaviest dumbbell the weight stays', () => {
    const p = plan(press, done(press, '2026-12-01', [[80, 10], [80, 10], [80, 10]]), '2026-12-05');
    assert.equal(p.up, false);
    assert.deepEqual(show(p), ['80x10', '80x10', '80x10']);
  });
});

describe('loose rule', () => {
  test('10 on the top set is enough', () => {
    const p = plan(curl, done(curl, '2026-12-01', [[30, 10], [30, 8], [30, 7]]), '2026-12-05');
    assert.deepEqual(show(p), ['35x6', '35x6', '35x6']);
  });
  test('10 on a lighter set is not', () => {
    const p = plan(curl, done(curl, '2026-12-01', [[25, 10], [30, 9], [30, 7]]), '2026-12-05');
    assert.equal(p.up, false);
    assert.deepEqual(show(p), ['25x10', '30x10', '30x8']);
  });
});

describe('timed rule', () => {
  test('a longer hold than last time meets it', () => {
    const [first, second] = [hung('2026-12-01', [30]), hung('2026-12-02', [34])];
    const session = (sets) => ({ sets });
    assert.equal(metRule(hang, session(second), session(first)), true);
    assert.equal(metRule(hang, session(first), session(second)), false);
    assert.equal(metRule(hang, session(first), session(first)), false);
    assert.equal(metRule(hang, session(first), undefined), false);
  });
  test('the target is always longer than last time', () => {
    assert.deepEqual(show(plan({ ...hang, sets: 1 }, hung('2026-12-01', [30]), '2026-12-02')), [31]);
    const better = [...hung('2026-12-01', [30]), ...hung('2026-12-02', [34])];
    assert.deepEqual(show(plan({ ...hang, sets: 1 }, better, '2026-12-03')), [35]);
    assert.equal(plan(hang, better, '2026-12-03').up, true);
    assert.equal(plan(hang, hung('2026-12-01', [30]), '2026-12-02').up, false);
  });
});

describe('body weight', () => {
  test('aims for one more rep, with no weight and no ceiling', () => {
    const p = plan(pullup, done(pullup, '2026-12-01', [[null, 10], [null, 10], [null, 10]]), '2026-12-05');
    assert.deepEqual(show(p), [11, 11, 11]);
  });
});

describe('equipment', () => {
  test('steps', () => {
    assert.equal(stepWeight(50, 1, 'dumbbell', { ...gear, dumbbells: [50, 52.5, 60] }), 52.5);
    assert.equal(stepWeight(80, 1, 'dumbbell', gear), 80);
    assert.equal(stepWeight(5, -1, 'dumbbell', gear), 5);
    assert.equal(stepWeight(135, 1, 'barbell', gear), 140);
    assert.equal(stepWeight(225, 1, 'barbell', gear), 225);
    assert.equal(stepWeight(200, 1, 'machine', gear), 210);
  });
});

describe('time off', () => {
  const usual = [[50, 8], [50, 8], [50, 8]];

  test('about 10% lighter, rounded to a weight that exists', () => {
    assert.equal(lighterWeight(50, 'dumbbell', gear), 45);
    assert.equal(lighterWeight(75, 'dumbbell', gear), 65);
    assert.equal(lighterWeight(15, 'dumbbell', gear), 15);
    assert.equal(lighterWeight(200, 'barbell', gear), 180);
    assert.equal(lighterWeight(300, 'machine', gear), 270);
  });
  test('seven days is a break, six is not', () => {
    const sets = done(press, '2026-12-01', usual);
    assert.deepEqual(show(plan(press, sets, '2026-12-08')), ['45x8', '45x8', '45x8']);
    assert.deepEqual(show(plan(press, sets, '2026-12-07')), ['50x9', '50x9', '50x9']);
  });
  test('one tap goes back to usual weights', () => {
    const sets = done(press, '2026-12-01', usual);
    assert.deepEqual(show(plan(press, sets, '2026-12-20', { usual: true })), ['50x9', '50x9', '50x9']);
  });
  test('a break beats a weight increase', () => {
    const sets = done(press, '2026-12-01', [[50, 10], [50, 10], [50, 10]]);
    assert.deepEqual(show(plan(press, sets, '2026-12-20')), ['45x10', '45x10', '45x10']);
  });
  test('the whole first cycle back is lighter', () => {
    const sets = [
      ...done(press, '2026-12-01', usual), ...done(curl, '2026-12-02', usual),
      ...done(press, '2026-12-15', [[45, 8], [45, 8], [45, 8]], { light: true }),
    ];
    assert.equal(plan(curl, sets, '2026-12-16').light, true);
  });
  test('choosing usual weights settles it for the cycle', () => {
    const sets = [
      ...done(press, '2026-12-01', usual), ...done(curl, '2026-12-02', usual),
      ...done(press, '2026-12-15', usual, { usual: true }),
    ];
    assert.equal(plan(curl, sets, '2026-12-16').light, false);
  });
  test('after the light session the usual weight returns', () => {
    const sets = [
      ...done(press, '2026-12-01', usual),
      ...done(press, '2026-12-15', [[45, 8], [45, 8], [45, 8]], { light: true }),
    ];
    assert.deepEqual(show(plan(press, sets, '2026-12-18')), ['50x9', '50x9', '50x9']);
  });
  test('training other days is not time off', () => {
    const sets = [
      ...done(press, '2026-12-01', usual), ...done(curl, '2026-12-05', usual), ...done(curl, '2026-12-09', usual),
    ];
    assert.equal(isBackFromBreak({ sets, exercise: press, today: '2026-12-12', session: null }), false);
  });
  test('dead hangs do not count as a workout', () => {
    const sets = [...done(press, '2026-12-01', usual), ...hung('2026-12-05', [30])];
    assert.equal(plan(press, sets, '2026-12-08').light, true);
  });
  test('stays light through the workout in progress', () => {
    const sets = [
      ...done(press, '2026-12-01', usual),
      ...done(press, '2026-12-15', [[45, 8]], { light: true, session: 'now' }),
    ];
    assert.equal(plan(press, sets, '2026-12-15', { session: 'now' }).light, true);
  });
});

describe('two gyms', () => {
  test('history is shared', () => {
    const sets = done(press, '2026-12-01', [[50, 8], [50, 8], [50, 8]]);
    assert.deepEqual(show(plan(press, sets, '2026-12-05', { gym: 'full' })), ['50x9', '50x9', '50x9']);
  });
  test('a weight this gym lacks drops to the nearest below', () => {
    const sets = done(press, '2026-12-01', [[100, 10], [100, 10], [100, 10]], { gym: 'full' });
    assert.deepEqual(show(plan(press, sets, '2026-12-05')), ['80x10', '80x10', '80x10']);
  });
});

describe('filling in a set', () => {
  const first = plan(press, [], '2026-12-01');
  const later = plan(press, done(press, '2026-12-01', [[50, 8], [50, 8], [50, 8]]), '2026-12-05');

  test('the first time asks only for a weight', () => {
    assert.deepEqual(fillSet(first, [], 1), { weight: null, reps: 6, seconds: null });
    assert.deepEqual(fillSet(first, [{ set: 1, weight: 40, reps: 8 }], 2), { weight: 40, reps: 8, seconds: null });
  });
  test('a changed weight carries on', () => {
    assert.equal(fillSet(later, [{ set: 1, weight: 45, reps: 9 }], 2).weight, 45);
    assert.equal(fillSet(later, [{ set: 1, weight: 50, reps: 9 }], 2).weight, 50);
  });
  test('the next set is the first one missing', () => {
    assert.equal(nextSetNumber([], 3), 1);
    assert.equal(nextSetNumber([{ set: 1 }, { set: 3 }], 3), 2);
    assert.equal(nextSetNumber([{ set: 1 }, { set: 2 }, { set: 3 }], 3), null);
  });
});

describe('goals', () => {
  const weekly = (rows, start = '2026-10-01') =>
    rows.flatMap((sets, i) => done(press, fromDayNumber(dayNumber(start) + i * 7), sets));
  const goal = { ...press, goal: 70 };
  const steady = [[[50, 6]], [[50, 8]], [[50, 10]], [[55, 6]]];

  test('no date before four sessions', () => {
    assert.equal(goalEstimate({ sets: weekly(steady.slice(0, 3)), exercise: goal, today: '2026-10-20' }), null);
    assert.ok(goalEstimate({ sets: weekly(steady), exercise: goal, today: '2026-10-23' }).date > '2026-10-23');
  });
  test('more reps at the same weight counts as progress', () => {
    const sets = weekly([[[50, 6]], [[50, 7]], [[50, 8]], [[50, 9]]]);
    assert.ok(goalEstimate({ sets, exercise: goal, today: '2026-10-23' }).date);
  });
  test('no date when the trend is flat or falling', () => {
    assert.equal(goalEstimate({ sets: weekly([[[50, 8]], [[50, 8]], [[50, 8]], [[50, 8]]]), exercise: goal, today: '2026-10-23' }), null);
    assert.equal(goalEstimate({ sets: weekly([[[50, 9]], [[50, 8]], [[50, 7]], [[50, 6]]]), exercise: goal, today: '2026-10-23' }), null);
  });
  test('a straight line lands on the right day', () => {
    const sets = [30, 32, 34, 36].flatMap((s, i) => hung(fromDayNumber(dayNumber('2026-10-01') + i), [s]));
    assert.deepEqual(goalEstimate({ sets, exercise: { ...hang, goal: 60 }, today: '2026-10-05' }), { date: '2026-10-16' });
  });
  test('reached', () => {
    const sets = weekly([[[50, 6]], [[70, 6]]]);
    assert.deepEqual(goalEstimate({ sets, exercise: goal, today: '2026-10-23' }), { reached: '2026-10-08' });
  });
  test('reached needs the bottom of the rep range', () => {
    const one = weekly([[[50, 6]], [[70, 1]]]);
    assert.equal(goalEstimate({ sets: one, exercise: goal, today: '2026-10-23' }), null);
    const later = weekly([[[70, 5]], [[70, 6]]]);
    assert.deepEqual(goalEstimate({ sets: later, exercise: goal, today: '2026-10-23' }), { reached: '2026-10-08' });
  });
  test('strong enough at a lighter weight means ready to try', () => {
    assert.deepEqual(goalEstimate({ sets: weekly([[[65, 10]]]), exercise: goal, today: '2026-10-23' }), { ready: true });
    assert.equal(goalEstimate({ sets: weekly([[[65, 6]]]), exercise: goal, today: '2026-10-23' }), null);
  });
  test('chart points use the strongest set', () => {
    const point = (...sets) => progressPoints(weekly([sets]), press)[0];
    assert.equal(point([50, 6], [55, 6], [45, 9]).value, 55);
    assert.equal(point([55, 6], [50, 10]).best.weight, 50);
    assert.ok(point([50, 10]).value > point([50, 6]).value);
  });
});

describe('how far a lift has come', () => {
  const gain = (first, last, exercise = press) => gainOf(progressPoints(
    [...done(exercise, '2026-12-01', [first]), ...done(exercise, '2026-12-08', [last])], exercise), exercise);

  test('counts weight, then reps at the same weight', () => {
    assert.deepEqual(gain([45, 8], [50, 6]), { by: 5, kind: 'weight', since: '2026-12-01' });
    assert.deepEqual(gain([50, 6], [50, 9]), { by: 3, kind: 'reps', since: '2026-12-01' });
  });

  test('says nothing without a gain, or after one workout', () => {
    assert.equal(gain([50, 8], [50, 8]), null);
    assert.equal(gain([50, 8], [45, 12]), null);
    assert.equal(gainOf(progressPoints(done(press, '2026-12-01', [[50, 8]]), press), press), null);
  });
});

describe('finishing', () => {
  const sum = (sets, session) => workoutSummary({ sets, exercises: [press], session });
  const week = [...done(press, '2026-12-01', [[50, 8], [50, 8]]), ...done(press, '2026-12-08', [[50, 9], [45, 10]])];

  test('counts the workout', () => {
    const { sets, lifts, day, date, minutes } = sum(week, 'push-2026-12-08');
    assert.deepEqual({ sets, lifts, day, date, minutes }, { sets: 2, lifts: ['press'], day: 'push', date: '2026-12-08', minutes: 1 });
  });
  test('a best has to beat an earlier session', () => {
    assert.equal(sum(week, 'push-2026-12-08').bests[0].set.reps, 9);
    assert.deepEqual(sum(week, 'push-2026-12-01').bests, []);
    const same = [...done(press, '2026-12-01', [[50, 8]]), ...done(press, '2026-12-08', [[50, 8]])];
    assert.deepEqual(sum(same, 'push-2026-12-08').bests, []);
  });
  test('nothing logged', () => assert.equal(sum(week, 'other'), null));
});

describe('calendar', () => {
  test('weeks start on Sunday', () => {
    const days = monthDays('2026-12'); // December 1 2026 is a Tuesday
    assert.deepEqual(days.slice(0, 3), [null, null, '2026-12-01']);
    assert.equal(days.length, 33);
    assert.equal(monthDays('2028-02').at(-1), '2028-02-29');
  });
  test('months step over the new year', () => {
    assert.equal(stepMonth('2026-12', 1), '2027-01');
    assert.equal(stepMonth('2026-01', -1), '2025-12');
  });
});

describe('exercise order', () => {
  const list = [
    { id: 'a', day: 'push' }, { id: 'x', day: 'pull' }, { id: 'gone', day: 'push', removed: true },
    { id: 'b', day: 'push' }, { id: 'c', day: 'push' },
  ];
  const push = (l) => l.filter((e) => e.day === 'push' && !e.removed).map((e) => e.id).join('');
  test('moves past the next one on the same day', () => {
    assert.equal(push(moveExercise(list, 'a', 1)), 'bac');
    assert.equal(push(moveExercise(list, 'c', -1)), 'acb');
    assert.equal(moveExercise(list, 'a', 1)[1].id, 'x');
  });
  test('stops at the ends', () => {
    assert.equal(push(moveExercise(list, 'a', -1)), 'abc');
    assert.equal(push(moveExercise(list, 'c', 1)), 'abc');
    assert.equal(push(list), 'abc');
  });
});
