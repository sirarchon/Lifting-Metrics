import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeBackup, readBackup, backupDue } from '../js/backup.js';
import { GYMS, EXERCISES } from '../js/defaults.js';

const state = {
  gym: 'full',
  gyms: { ...GYMS, home: { ...GYMS.home, dumbbells: [5, 12.5, 80] } },
  exercises: EXERCISES,
  sets: [
    { id: 'a', at: 1, date: '2026-12-01', session: 'w', exercise: 'lying-flies', day: 'push', gym: 'home', set: 1, of: 3, weight: 12.5, reps: 8, seconds: null, light: false, usual: false },
    { id: 'b', at: 2, date: '2026-12-01', session: 'any-2026-12-01', exercise: 'dead-hangs', day: 'any', gym: 'home', set: 1, of: 3, weight: null, reps: null, seconds: 30, light: false, usual: false },
  ],
  active: { id: 'w', day: 'push', date: '2026-12-01', startedAt: 1, usual: false },
  restSeconds: 120,
  foods: [{ id: 'f', at: 3, date: '2026-12-01', name: 'Diet cola', calories: 0, protein: 0 }],
  targets: { calories: 2600, protein: null },
  jumps: { 'lying-flies': { session: 'w', jump: 2 } },
  draft: null,
  lastBackup: null,
  apiKey: 'sk-ant-secret',
};

test('a backup restores everything', () => {
  const back = readBackup(makeBackup(state, new Date('2026-12-02T00:00:00Z')));
  for (const key of ['gym', 'gyms', 'exercises', 'sets', 'active', 'jumps', 'restSeconds', 'foods', 'targets']) assert.deepEqual(back[key], state[key], key);
});

test('a backup from before the rest timer and food still works', () => {
  const { restSeconds, foods, targets, ...old } = JSON.parse(makeBackup(state, new Date()));
  assert.equal(readBackup(JSON.stringify(old)).sets.length, 2);
});

test('a reminder after two weeks without a backup', () => {
  const sets = [{ date: '2026-12-01' }, { date: '2026-12-10' }];
  const due = (lastBackup, today, list = sets) => backupDue({ logged: list, lastBackup, today });
  assert.equal(due(null, '2026-12-14'), false);
  assert.equal(due(null, '2026-12-15'), true);
  assert.equal(due('2026-12-05', '2026-12-18'), false);
  assert.equal(due('2026-12-05', '2026-12-19'), true);
  assert.equal(due('2026-12-11', '2027-01-30'), false); // nothing new to save
  assert.equal(due(null, '2026-12-15', []), false);
});

test('the API key never goes in the file', () => {
  assert.ok(!makeBackup(state, new Date()).includes('sk-ant'));
});

test('anything else is refused', () => {
  const change = (fn) => {
    const data = JSON.parse(makeBackup(state, new Date()));
    fn(data);
    return readBackup(JSON.stringify(data));
  };
  assert.equal(readBackup('not json'), null);
  assert.equal(readBackup('null'), null);
  assert.equal(readBackup('{"sets":[]}'), null);
  assert.equal(change((d) => (d.version = 2)), null);
  assert.equal(change((d) => (d.sets[0].weight = '50')), null);
  assert.equal(change((d) => (d.sets[0].date = 'yesterday')), null);
  assert.equal(change((d) => (d.exercises[0].rule = 'other')), null);
  assert.equal(change((d) => (d.gyms.home.dumbbells = [])), null);
  assert.equal(change((d) => (d.foods[0].calories = '90')), null);
  assert.equal(change((d) => (d.foods = {})), null);
  assert.equal(change((d) => (d.targets.calories = 'lots')), null);
  assert.equal(change((d) => delete d.gyms.full), null);
});
