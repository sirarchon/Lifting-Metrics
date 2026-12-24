// Drives the real screens through the "done when" list from the design doc.
// From the browser console, on a browser with nothing worth keeping:
//   (await import('/tests/walkthrough.js')).run()
import { state, load, finishWorkout } from '../js/store.js';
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

const choose = async (label, value) => {
  const select = document.querySelector(`select[aria-label="${label}"]`);
  select.value = value;
  select.dispatchEvent(new Event('change'));
  await wait(100);
};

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
  check('finished lifts are ticked off', document.querySelectorAll('.check').length === 6 && text('.progressed') === '18 of 18 sets');
  await tap('Finish');
  check('Finish sums up the workout', text('h1') === 'Push' && text('.top span') === 'Finished' && text('.tiles').startsWith('18sets6lifts'), text('.tiles'));
  await tap('Done');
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
  await tapRow('Exercises');
  await tapRow('Bicep curls');
  await tap('More options');
  await tap('Full gym');
  await tap('Save');
  check('saving an exercise returns to the list', text('h1') === 'Exercises');
  await goTo('today');
  await choose('Gym', 'full');
  check('switching gyms keeps shared history',
    text('h1') === 'Pull' && text('.top span:last-child') === 'Full gym' && Boolean(atHome) && curls() === atHome, `${atHome} at both`);

  await choose('Gym', 'home');
  check('the gym switches from Today', state.gym === 'home' && text('.top span:last-child') === 'Home');

  await choose('Workout', 'push');
  check('another day can be picked', text('h1') === 'Push');
  await tap('Start');
  await tap('Today');
  check('looking around keeps the pick', text('h1') === 'Push' && !state.active);
  await tap('Start');
  check('last time is shown', /^Last \d+ × \d+, /.test(text('.last')), text('.last'));
  check('no rest before the first set', !document.querySelector('.rest'));
  await tap('Done');
  check('a set starts the rest', /^1:(30|29)$/.test(text('.rest b')), text('.rest b'));
  await goTo('today');
  check('a started workout can only be continued', text('.main') === 'Continue' && !document.body.textContent.includes('Finish'));
  check('the day is fixed once a set is logged', !document.querySelector('select[aria-label="Workout"]'));
  await tap('Continue');
  check('the rest carries on', /^1:2\d$/.test(text('.rest b')), text('.rest b'));
  state.restUntil = Date.now() - 1000;
  await wait(400);
  check('then says Go', text('.rest b') === 'Go');
  await press(document.querySelector('.rest'));
  check('and a tap hides it', !document.querySelector('.rest') && state.restUntil === null);
  await goTo('today');
  await finishWorkout();
  await goTo('setup');
  await goTo('today');
  check('the cycle carries on from the picked day', text('h1') === 'Pull' && state.picked === null);

  await goTo('today');
  await tap('Start');
  await tap('Done');
  const loggedSet = JSON.stringify(state.sets.at(-1));
  await tapNth('.set', 0);
  await tap('Remove set');
  check('a set can be removed', JSON.stringify(state.sets.at(-1)) !== loggedSet);
  await tap('Undo remove');
  Object.assign(state, { sets: [] });
  await load();
  check('and put back', state.sets.some((s) => JSON.stringify(s) === loggedSet) && !buttons().some((b) => b.textContent === 'Undo remove'));
  await tap('Today');
  await finishWorkout();
  await goTo('setup');
  await goTo('today');

  const days = (n) => new Date(Date.now() - n * 86400000).toISOString().slice(0, 10);
  const nagged = async (date) => { state.lastBackup = date; await goTo('setup'); await goTo('today'); return buttons().some((b) => b.textContent === 'Back up'); };
  check('an old backup brings a reminder', (await nagged(days(20))) && !(await nagged(days(3))));

  await goTo('today');
  await press(document.querySelector('.main'));
  await tap('Add note');
  const note = document.querySelector('.recall input');
  note.value = 'Seat at 4';
  note.blur();
  await wait(100);
  Object.assign(state, { exercises: [] });
  await load();
  check('a note is saved', text('.note') === 'Seat at 4' && state.exercises.some((e) => e.note === 'Seat at 4'));
  await goTo('today');

  await goTo('history');
  const workout = [...document.querySelectorAll('.past')].at(-1); // a full one, not today's single set
  const lifted = document.querySelectorAll('.lifted').length;
  const inMonth = document.querySelectorAll('.past').length;
  check('the calendar marks the days lifted', lifted > 0 && lifted <= inMonth, `${lifted} days, ${inMonth} workouts`);
  await press(workout);
  await tapNth('.lift .cell', 0);
  const total = state.sets.length;
  const fixed = decodeURIComponent(location.hash.split('/')[2]);
  const old = state.sets.find((s) => s.id === fixed).reps;
  await tapNth('.step.plus', 1);
  await tap('Save');
  Object.assign(state, { sets: [] });
  await load();
  check('an old set can be fixed', state.sets.find((s) => s.id === fixed).reps === old + 1 && location.hash.split('/').length === 2);
  await tapNth('.lift .cell', 0);
  await tap('Remove set');
  check('or removed', state.sets.length === total - 1);
  await tap('Undo remove');
  check('and put back again', state.sets.length === total && state.sets.some((s) => s.id === fixed));
  await tap('History');

  await goTo('progress');
  await choose('Lift', 'shoulder-press');
  check('the title switches lifts', text('h1') === 'Shoulder press');
  check('a flat history still draws', !document.querySelector('.plot').innerHTML.includes('NaN'));
  await goTo('setup');
  await tapRow('Full gym equipment');
  check('either gym can be edited', text('h1') === 'Full gym equipment');

  await goTo('setup/exercises');
  await tap('Reorder');
  await press(document.querySelector('[aria-label="Move Lying flies up"]'));
  await tap('Done');
  Object.assign(state, { exercises: [] });
  await load();
  check('a new order is saved', state.exercises[0].id === 'lying-flies' && state.exercises[1].id === 'incline-dumbbell-press');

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
