import { test } from 'node:test';
import assert from 'node:assert/strict';
import { totalOf, eatenBefore, toAmount } from '../js/food.js';

const food = (at, name, calories = 100, protein = 10) => ({ id: String(at), at, date: '2026-12-01', name, calories, protein });

test('adds up a day', () => {
  assert.deepEqual(totalOf([food(1, 'Eggs', 140, 12), food(2, 'Toast', 160, 6)]), { calories: 300, protein: 18 });
  assert.deepEqual(totalOf([]), { calories: 0, protein: 0 });
});

test('foods eaten before: most often first, then latest, with the latest numbers', () => {
  const foods = [food(3, 'shake', 170, 31), food(1, 'Shake', 160, 30), food(2, 'Yogurt'), food(4, 'Banana')];
  assert.deepEqual(eatenBefore(foods).map((f) => f.name), ['shake', 'Banana', 'Yogurt']);
  assert.equal(eatenBefore(foods)[0].calories, 170);
  assert.deepEqual(eatenBefore(foods, ' YOG').map((f) => f.name), ['Yogurt']);
  assert.equal(eatenBefore(foods, '', 2).length, 2);
  assert.deepEqual(eatenBefore(foods, 'soup'), []);
});

test('reads typed amounts', () => {
  assert.deepEqual(['210', ' 0 ', '2,600', '12.6', '3,5'].map(toAmount), [210, 0, 2600, 13, 4]);
  assert.deepEqual(['', ' ', 'lots', '-5'].map(toAmount), [null, null, null, null]);
});
