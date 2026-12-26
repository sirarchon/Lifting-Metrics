import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { GYMS, LIFTS, EXERCISES, liftsAt, idFor } from '../js/defaults.js';
import { makeBackup, readBackup } from '../js/backup.js';

const every = Object.values(LIFTS).flatMap(Object.values).flat();

describe('lifts to pick from', () => {
  test('no lift is listed twice', () => {
    assert.equal(new Set(every.map((e) => e.id)).size, every.length);
    assert.equal(new Set(every.map((e) => e.name.toLowerCase())).size, every.length);
  });

  test('a backup with all of them can be restored', () => {
    const state = { gym: 'home', gyms: GYMS, exercises: every, sets: [], active: null, jumps: {}, restSeconds: 90, foods: [], targets: {} };
    assert.deepEqual(readBackup(makeBackup(state, new Date())).exercises, every);
  });

  test('home has lifts for every day, and no machines', () => {
    for (const day of Object.keys(LIFTS)) {
      const home = Object.values(liftsAt('home', day)).flat();
      assert.ok(home.length > 0, day);
      assert.ok(home.every((e) => e.day === day && e.equipment !== 'machine'), day);
    }
  });

  test('a full gym has everything', () => {
    assert.deepEqual(Object.keys(LIFTS).flatMap((day) => Object.values(liftsAt('full', day)).flat()), every);
  });

  test('the ready-made plan comes from the same list', () => {
    assert.equal(EXERCISES.length, 12);
    assert.ok(EXERCISES.every((e) => e.id === idFor(e.name) && (e.day === 'any' || every.includes(e))));
  });
});
