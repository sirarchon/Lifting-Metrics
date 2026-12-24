// The one part that uses AI: a fridge photo in, three or four snack ideas out.
// It runs from the phone with a key kept only on the phone. The key is sent to
// api.anthropic.com and nowhere else. No screens here, so it can be tested alone.

const MODEL = 'claude-opus-5-6';

const SCHEMA = {
  type: 'object',
  properties: {
    snacks: {
      type: 'array',
      description: 'Three or four ideas, highest protein first. Empty if there is no food in the photo.',
      items: {
        type: 'object',
        properties: {
          name: { type: 'string', description: 'Two to five plain words, such as "Greek yogurt and berries"' },
          uses: { type: 'string', description: 'The foods it uses, up to about eight words' },
          protein: { type: 'integer', description: 'Rough grams of protein in one serving' },
        },
        required: ['name', 'uses', 'protein'],
        additionalProperties: false,
      },
    },
  },
  required: ['snacks'],
  additionalProperties: false,
};

const PROMPT =
  'This is a photo of what is in my fridge. Suggest three or four snacks I can make in a few minutes ' +
  'from food you can actually see, plus basics like salt or oil. I lift weights, so favor protein. ' +
  'Give a rough protein guess for one normal serving of each.';

export function snackRequest(imageBase64, apiKey) {
  return {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2026-10-21',
      // If the safety check wrongly declines a photo, another Claude model answers instead.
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
          { type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: imageBase64 } },
          { type: 'text', text: PROMPT },
        ],
      }],
    }),
  };
}

const fail = (message) => Object.assign(new Error(message), { forScreen: true });

export function readSnacks(status, body) {
  if (status === 401 || status === 403) throw fail('Check the key in Setup');
  if (status === 400 && /credit balance/i.test(body?.error?.message ?? '')) throw fail('No API credit left');
  if (status === 429 || status >= 500) throw fail('Busy. Try again');
  if (status !== 200) throw fail('That did not work');
  if (body?.stop_reason !== 'end_turn') throw fail('No ideas this time. Try again');

  let snacks;
  try {
    snacks = JSON.parse(body.content.filter((b) => b.type === 'text').map((b) => b.text).join('')).snacks;
  } catch {
    throw fail('No ideas this time. Try again');
  }
  const good = Array.isArray(snacks)
    ? snacks.filter((s) => typeof s?.name === 'string' && s.name && Number.isFinite(s.protein) && s.protein >= 0)
    : [];
  if (!good.length) throw fail('No food found. Try another photo');
  return good.slice(0, 4).map((s) => ({ name: s.name, uses: String(s.uses ?? ''), protein: Math.round(s.protein) }));
}

export async function findSnacks(imageBase64, apiKey, fetcher = fetch) {
  let response, body;
  try {
    response = await fetcher('https://api.anthropic.com/v1/messages', {
      ...snackRequest(imageBase64, apiKey), signal: AbortSignal.timeout(90000),
    });
    body = await response.json().catch(() => null);
  } catch (error) {
    throw fail(error.name === 'TimeoutError' ? 'That took too long. Try again' : 'No connection');
  }
  return readSnacks(response.status, body);
}
