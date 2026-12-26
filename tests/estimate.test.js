import { test } from 'node:test';
import assert from 'node:assert/strict';
import { estimate, estimateRequest, readEstimate } from '../js/estimate.js';

const answer = (foods, stop_reason = 'end_turn') => ({
  stop_reason, content: [{ type: 'thinking', thinking: '' }, { type: 'text', text: JSON.stringify({ foods }) }],
});
const eggs = { name: '2 eggs', calories: 140, protein: 12 };

test('reads each food', () => {
  assert.deepEqual(readEstimate(200, answer([eggs, { name: ' banana ', calories: 104.6, protein: 1.2 }])),
    [eggs, { name: 'banana', calories: 105, protein: 1 }]);
});

test('every failure has a short message for the screen', () => {
  const message = (status, body) => {
    try { readEstimate(status, body); } catch (error) { assert.ok(error.forScreen); return error.message; }
  };
  const again = 'No estimate this time. Try again';
  assert.equal(message(401, {}), 'Check the key in Settings');
  assert.equal(message(400, { error: { message: 'Your credit balance is too low' } }), 'No API credit left');
  assert.equal(message(529, null), 'Busy. Try again');
  assert.equal(message(404, null), 'That did not work');
  assert.equal(message(200, { stop_reason: 'refusal', content: [] }), again);
  assert.equal(message(200, answer([eggs], 'schema_enforcement_failed')), again);
  assert.equal(message(200, { stop_reason: 'end_turn', content: [{ type: 'text', text: '{"foo' }] }), again);
  assert.equal(message(200, { stop_reason: 'end_turn', content: [] }), again);
  // One bad food would make the total wrong, so none are used.
  assert.equal(message(200, answer([eggs, { name: 'toast', calories: -1, protein: 3 }])), again);
  assert.equal(message(200, answer([])), 'No food found. Try again');
});

test('no connection', async () => {
  await assert.rejects(estimate({ text: 'eggs' }, 'k', async () => { throw new TypeError('Failed to fetch'); }), { message: 'No connection' });
});

test('the key is a header, never part of the address or body', async () => {
  let sent;
  await estimate({ text: 'eggs' }, 'the-key', async (url, options) => {
    sent = { url, options };
    return { status: 200, json: async () => answer([eggs]) };
  });
  assert.equal(sent.url, 'https://api.anthropic.com/v1/messages');
  assert.equal(sent.options.headers['x-api-key'], 'the-key');
  assert.ok(!sent.options.body.includes('the-key'));
});

test('sends words, a photo, or both', () => {
  const content = (meal) => JSON.parse(estimateRequest(meal, 'k').body).messages[0].content;
  assert.deepEqual(content({ text: ' 2 eggs ' }).map((c) => c.type), ['text']);
  assert.ok(content({ text: ' 2 eggs ' })[0].text.endsWith('I ate: 2 eggs'));
  const both = content({ text: 'cooked in butter', photo: 'abc' });
  assert.equal(both[0].source.data, 'abc');
  assert.ok(both[1].text.endsWith('About it: cooked in butter'));
  assert.ok(content({ photo: 'abc' })[1].text.endsWith('This is a photo of what I ate.'));
});
