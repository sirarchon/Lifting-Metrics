import { test } from 'node:test';
import assert from 'node:assert/strict';
import { findSnacks, readSnacks, snackRequest } from '../js/snacks.js';

const answer = (snacks, stop_reason = 'end_turn') => ({
  stop_reason, content: [{ type: 'thinking', thinking: '' }, { type: 'text', text: JSON.stringify({ snacks }) }],
});
const eggs = { name: 'Boiled eggs', uses: 'eggs', protein: 12 };

test('reads the ideas, four at most', () => {
  assert.deepEqual(readSnacks(200, answer([eggs])), [eggs]);
  assert.equal(readSnacks(200, answer(Array(6).fill(eggs))).length, 4);
});

test('every failure has a short message for the screen', () => {
  const message = (status, body) => {
    try { readSnacks(status, body); } catch (error) { assert.ok(error.forScreen); return error.message; }
  };
  assert.equal(message(401, {}), 'Check the key in Setup');
  assert.equal(message(400, { error: { message: 'Your credit balance is too low' } }), 'No API credit left');
  assert.equal(message(529, null), 'Busy. Try again');
  assert.equal(message(404, null), 'That did not work');
  assert.equal(message(200, { stop_reason: 'refusal', content: [] }), 'No ideas this time. Try again');
  assert.equal(message(200, answer([eggs], 'schema_enforcement_failed')), 'No ideas this time. Try again');
  assert.equal(message(200, { stop_reason: 'end_turn', content: [{ type: 'text', text: '{"sna' }] }), 'No ideas this time. Try again');
  assert.equal(message(200, answer([])), 'No food found. Try another photo');
});

test('no connection', async () => {
  await assert.rejects(findSnacks('x', 'k', async () => { throw new TypeError('Failed to fetch'); }), { message: 'No connection' });
});

test('the key is a header, never part of the address or body', async () => {
  let sent;
  await findSnacks('photo', 'the-key', async (url, options) => {
    sent = { url, options };
    return { status: 200, json: async () => answer([eggs]) };
  });
  assert.equal(sent.url, 'https://api.anthropic.com/v1/messages');
  assert.equal(sent.options.headers['x-api-key'], 'the-key');
  assert.ok(!sent.options.body.includes('the-key'));
  assert.equal(JSON.parse(snackRequest('photo', 'k').body).messages[0].content[0].source.data, 'photo');
});
