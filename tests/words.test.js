import { test } from 'node:test';
import assert from 'node:assert/strict';
import { setsText, clock } from '../js/words.js';

const lift = (...sets) => setsText(sets.map(([weight, reps]) => ({ weight, reps, seconds: null })));

test('last time reads on one line', () => {
  assert.equal(lift([50, 8], [50, 8], [50, 7]), '50 × 8, 8, 7');
  assert.equal(lift([50, 8], [45, 9], [45, 8]), '50 × 8, 45 × 9, 8');
  assert.equal(lift([null, 10], [null, 9]), '10, 9 reps');
  assert.equal(setsText([{ seconds: 43 }, { seconds: 40 }]), '43, 40 sec');
});

test('the rest clock', () => {
  assert.equal(clock(90), '1:30');
  assert.equal(clock(5), '0:05');
  assert.equal(clock(600), '10:00');
});
