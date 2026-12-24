// Drives the real screens through the "done when" list from the design doc.
// From the browser console, on a browser with nothing worth keeping:
//   (await import('/tests/walkthrough.js')).run()
import { state, load } from '../js/store.js';
import { makeBackup } from '../js/backup.js';
import { fill } from './sample.js';

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let taps = 0;
const buttons = () => [...document.querySelectorAll('button')];
async function press(el) {
  if (!el) throw new Error('nothing to tap');
  taps++;
  el.click();
  await wait(560);
}
const tap = (text) => press(buttons().find((b) => b.textContent === text));
const tapRow = (text) => press(buttons().find((b) => b.querySelector('.name')?.textContent === text));
const tapNth = (selector, n) => press(document.querySelectorAll(selector)[n]);
const text = (selector) => document.querySelector(selector)?.textContent;
const shown = () => [...document.querySelectorAll('.number')].map((i) => Number(i.value));
const goTo = async (hash) => { location.hash = hash; await wait(300); };

export async function run() {
  const results = {};
  const check = (name, ok, detail = '') => (results[name] = ok ? `ok ${detail}`.trim() : `FAILED ${detail}`);

  await fill({ endDaysAgo: 2, lastDay: 'pull', workouts: 9 });
  await wait(400);

  await tap('Start');
  let before = state.sets.length;
  taps = 0;
  await tap('Done');
  check('one tap logs a planned set', state.sets.length === before + 1 && taps === 1, `${taps} tap`);

  before = state.sets.length;
  taps = 0;
  const [w, r] = shown();
  await tapNth('.step.minus', 0);
  await tapNth('.step.minus', 1);
  await tapNth('.step.minus', 1);
  await tap('Done');
  const last = state.sets.at(-1);
  check('a changed set takes five taps or fewer', state.sets.length === before + 1 && last.weight < w && last.reps === r - 2 && taps <= 5, `${taps} taps, ${w}x${r} to ${last.weight}x${last.reps}`);

  before = state.sets.length;
  const done = buttons().find((b) => b.textContent === 'Done');
  done.click();
  buttons().find((b) => ['Done', 'Next'].includes(b.textContent))?.click();
  await wait(700);
  check('a double tap logs one set', state.sets.length === before + 1);

  await tapNth('.step.plus', 1);
  const draft = shown();
  Object.assign(state, { sets: [], active: null, draft: null });
  await load();
  await goTo('today');
  check('closing mid-workout loses nothing', text('.main') === 'Continue' && state.sets.length === before + 1);
  await tap('Continue');
  check('even a half-adjusted set', JSON.stringify(shown()) === JSON.stringify(draft), draft.join('x'));

  for (let i = 0; i < 40 && text('.main') === 'Done'; i++) await tap('Done');
  check('the last set leads to Finish', text('.main') === 'Finish' && text('h1') === 'Push');
  await tap('Finish');
  check('then Pull is next', text('h1') === 'Pull' && text('.top span') === 'Next');

  await fill({ endDaysAgo: 5, lastDay: 'push', workouts: 9 });
  await wait(300);
  check('skipped days bring up the right workout', text('h1') === 'Pull');

  await fill({ endDaysAgo: 9, lastDay: 'pull', workouts: 8 });
  await wait(300);
  const weights = () => [...document.querySelectorAll('.row .value')].map((v) => parseInt(v.textContent, 10));
  const light = weights();
  taps = 0;
  await tap('Use usual weights');
  const usual = weights();
  check('a week off is lighter, one tap undoes it', light[0] < usual[0] && taps === 1, `${light[0]} and ${usual[0]}`);

  await fill({ endDaysAgo: 2, lastDay: 'push', workouts: 9 });
  const curls = () => buttons().find((b) => b.querySelector('.name')?.textContent === 'Bicep curls')?.querySelector('.value').textContent;
  await goTo('today');
  const atHome = curls();
  await goTo('setup');
  await tapRow('Bicep curls');
  await tap('Full gym');
  await tap('Save');
  await tap('Full gym');
  await goTo('today');
  check('switching gyms keeps shared history',
    text('h1') === 'Pull' && text('.top span:last-child') === 'Full gym' && Boolean(atHome) && curls() === atHome, `${atHome} at both`);

  await goTo('setup');
  const file = makeBackup(state, new Date());
  const kept = JSON.stringify([state.gym, state.gyms, state.exercises, state.sets]);
  await fill({ workouts: 1 });
  await goTo('setup');
  const put = async (content) => {
    const transfer = new DataTransfer();
    transfer.items.add(new File([content], 'b.json', { type: 'application/json' }));
    const target = document.querySelector('input[type=file]');
    target.files = transfer.files;
    target.dispatchEvent(new Event('change'));
    await wait(400);
  };
  await put('nonsense');
  check('a bad file changes nothing', document.body.textContent.includes('That file is not a backup') && state.sets.length < 40);
  await put(file);
  await tap('Replace');
  Object.assign(state, { sets: [], exercises: [], gym: 'home' });
  await load();
  const byId = (list) => [...list].sort((a, b) => a.id.localeCompare(b.id));
  const [gym, gyms, exercises, sets] = JSON.parse(kept);
  check('a backup restores everything',
    JSON.stringify([gym, gyms, exercises, byId(sets)]) === JSON.stringify([state.gym, state.gyms, state.exercises, byId(state.sets)]), `${sets.length} sets`);
  return results;
}
