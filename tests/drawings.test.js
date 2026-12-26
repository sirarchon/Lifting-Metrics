import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { LIFTS, EXERCISES } from '../js/defaults.js';
import { DRAWINGS } from '../js/drawings.js';
import { moment } from '../js/figure.js';
import { howTo } from '../js/howto.js';

const every = [...new Map([...Object.values(LIFTS).flatMap(Object.values).flat(), ...EXERCISES].map((e) => [e.id, e])).values()];

describe('how to do each lift', () => {
  test('every lift offered has a drawing, its muscles and three tips', () => {
    for (const { name } of every) {
      const how = howTo(name);
      assert.ok(how?.drawing && how.works, name);
      assert.equal(how.tips.length, 3, name);
      assert.ok(how.tips.every((tip) => tip.length <= 60 && tip.endsWith('.')), name);
    }
    assert.deepEqual(Object.keys(DRAWINGS).sort(), every.map((e) => e.id).sort());
  });

  test('a lift of your own has none, even with an odd name', () => {
    for (const name of ['Floor press', 'constructor', '', '100']) assert.equal(howTo(name), null, name);
  });

  test('capitals do not matter', () => assert.equal(howTo('BENCH PRESS').works, 'Chest and triceps'));
});

describe('drawings', () => {
  test('each moves, shows a working muscle, and keeps the same shapes all the way', () => {
    for (const [id, { draw }] of Object.entries(DRAWINGS)) {
      const kinds = draw(0).map(([kind]) => kind).join();
      assert.ok(kinds.includes('work'), id);
      assert.notDeepEqual(draw(0), draw(1), id);
      for (let i = 0; i <= 20; i++) {
        const shapes = draw(i / 20);
        assert.equal(shapes.map(([kind]) => kind).join(), kinds, `${id} at ${i / 20}`);
        assert.ok(shapes.every(([, d]) => d && !/NaN|undefined|Infinity/.test(d)), `${id} at ${i / 20}`);
      }
    }
  });

  test('a rep goes out, holds, comes back and rests', () => {
    const time = [1, 0.5, 2, 0.5];
    assert.deepEqual([0, 1.2, 3.7, 4].map((s) => moment(time, s)), [0, 1, 0, 0]);
    assert.ok(Math.abs(moment(time, 0.5) - 0.5) < 1e-9 && Math.abs(moment(time, 2.5) - 0.5) < 1e-9);
  });
});
