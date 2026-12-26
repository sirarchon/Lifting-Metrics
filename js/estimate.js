// The one part that uses AI: typed words or a photo in, foods with calories and protein out.
// It runs from the phone with a key kept only on the phone. The key is sent to
// api.anthropic.com and nowhere else. No screens here, so it can be tested alone.

const MODEL = 'claude-opus-5-6';

const SCHEMA = {
  type: 'object',
  properties: {
    foods: {
      type: 'array',
      description: 'Each food or drink on its own. Empty if there is nothing to eat or drink.',
      items: {
        type: 'object',
        properties: {
          name: { type: 'string', description: 'The amount if known and a few plain words, lower case except for proper names, such as "2 eggs" or "Greek yogurt"' },
          calories: { type: 'integer', description: 'Calories for the whole amount' },
          protein: { type: 'integer', description: 'Grams of protein for the whole amount' },
        },
        required: ['name', 'calories', 'protein'],
        additionalProperties: false,
      },
    },
  },
  required: ['foods'],
  additionalProperties: false,
};

const RULES =
  'Estimate the calories and protein of each food for my food log. Use the amounts I give, and a normal ' +
  'serving where I give none. Count cooking oil, butter, dressing and sauce where they are mentioned or likely.';

export function estimateRequest({ text = '', photo = null }, apiKey) {
  const words = text.trim();
  const ate = photo
    ? `This is a photo of what I ate.${words ? ` About it: ${words}` : ''}`
    : `I ate: ${words}`;
  return {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2026-10-21',
      // If the safety check wrongly declines a request, another Claude model answers instead.
      'anthropic-beta': 'server-side-fallback-2026-07-01',
      // Required for calls made straight from a browser.
      'anthropic-dangerous-direct-browser-access': 'true',
    },
    body: JSON.stringify({
      model: MODEL,
      max_tokens: 8000,
      fallbacks: 'default',
      output_config: { effort: 'low', format: { type: 'json_schema', schema: SCHEMA } },
      messages: [{
        role: 'user',
        content: [
          photo && { type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: photo } },
          { type: 'text', text: `${RULES}\n\n${ate}` },
        ].filter(Boolean),
      }],
    }),
  };
}

const fail = (message) => Object.assign(new Error(message), { forScreen: true });
const isAmount = (v) => Number.isFinite(v) && v >= 0;

export function readEstimate(status, body) {
  if (status === 401 || status === 403) throw fail('Check the key in Settings');
  if (status === 400 && /credit balance/i.test(body?.error?.message ?? '')) throw fail('No API credit left');
  if (status === 429 || status >= 500) throw fail('Busy. Try again');
  if (status !== 200) throw fail('That did not work');
  if (body?.stop_reason !== 'end_turn') throw fail('No estimate this time. Try again');

  let foods;
  try {
    foods = JSON.parse(body.content.findLast((b) => b.type === 'text').text).foods;
  } catch {
    throw fail('No estimate this time. Try again');
  }
  if (!Array.isArray(foods) || !foods.every((f) => typeof f?.name === 'string' && f.name.trim() && isAmount(f.calories) && isAmount(f.protein))) {
    throw fail('No estimate this time. Try again');
  }
  if (!foods.length) throw fail('No food found. Try again');
  return foods.map((f) => ({ name: f.name.trim(), calories: Math.round(f.calories), protein: Math.round(f.protein) }));
}

export async function estimate(meal, apiKey, fetcher = fetch) {
  let response, body;
  try {
    response = await fetcher('https://api.anthropic.com/v1/messages', {
      ...estimateRequest(meal, apiKey), signal: AbortSignal.timeout(90000),
    });
    body = await response.json().catch(() => null);
  } catch (error) {
    throw fail(error.name === 'TimeoutError' ? 'That took too long. Try again' : 'No connection');
  }
  return readEstimate(response.status, body);
}
