// Drives the real screens through the "done when" list from the design doc.
// From the browser console, on a browser with nothing worth keeping:
//   (await import('/tests/walkthrough.js')).run()
import { state, load, finishWorkout, addFood, setTargets } from '../js/store.js';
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

const checks = () => {
  const results = {};
  const check = (name, ok, detail = '') => (results[name] = ok ? `ok ${detail}`.trim() : `FAILED ${detail}`);
  return { results, check };
};

export async function run() {
  const { results, check } = checks();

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
  check('finished lifts are tucked away', text('.count') === '18 of 18' && text('.fold') === '6 lifts done' && !document.querySelector('.check'));
  await tap('6 lifts done');
  check('and unfold with a tap', document.querySelectorAll('.check').length === 6);
  await tap('Finish');
  check('Finish sums up the workout', text('h1') === 'Push' && text('.top span') === 'Finished' && text('.tiles').startsWith('18sets6lifts'), text('.tiles'));
  await tap('Done');
  check('then the day is done and Pull is tomorrow', text('h1') === 'Push done' && text('.tomorrow') === 'TomorrowPull' && !document.querySelector('.main'));
  check("tomorrow's lifts are only to look at", document.querySelectorAll('div.row').length === 4 && !buttons().some((b) => b.textContent.startsWith('Bicep curls')));
  await tap('Start another workout');
  await choose('Workout', 'push');
  check('another workout can be any day', text('h1') === 'Push' && text('.main') === 'Start');
  await choose('Workout', 'pull');
  await tap('Start');
  check('Pull can still start early', state.active?.day === 'pull' && text('.main') === 'Done');
  await tap('Today');
  check('and backing out changes nothing', text('h1') === 'Push done' && !state.active);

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
  check('the cycle carries on from the picked day', text('.tomorrow') === 'TomorrowPull' && state.picked === null);

  await goTo('today');
  await tap('Start another workout');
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
  await tap('Start another workout');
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
  const day = state.sets.find((s) => s.id === fixed).date;
  const ofDay = () => state.sets.filter((s) => s.date === day).length;
  const [dayBefore, allBefore, marked] = [ofDay(), state.sets.length, Number(day.slice(8))];
  const filled = () => [...document.querySelectorAll('.lifted, .light')].some((d) => Number(d.textContent) === marked);
  await tap('Remove workout');
  check('removing a workout asks first', state.sets.length === allBefore && Boolean(buttons().find((b) => b.textContent === 'Tap again to remove')));
  await tap('Tap again to remove');
  Object.assign(state, { sets: [] });
  await load();
  check('then empties only that day', location.hash === '#history' && ofDay() === 0 && state.sets.length === allBefore - dayBefore && !filled(), `${dayBefore} sets`);
  await tap('Undo remove');
  Object.assign(state, { sets: [] });
  await load();
  check('and the workout can be put back', ofDay() === dayBefore && state.sets.length === allBefore && filled());

  await goTo('progress');
  await choose('Lift', 'shoulder-press');
  check('the title switches lifts', text('h1') === 'Shoulder press');
  await choose('Lift', 'dead-hangs');
  const [aimed, dated] = [text('.aim'), text('.shown')];
  const drawing = document.querySelector('.plot svg');
  const touch = (type, x) => drawing.dispatchEvent(new PointerEvent(type, { clientX: x, bubbles: true }));
  touch('pointerdown', 0);
  const held = text('.plot .label');
  touch('pointerleave', 0);
  check('holding the chart shows that set on the line, and the corner stays put', /^[A-Z][a-z]{2} \d+(, \d+)?$/.test(dated) && /^\d+ sec +[A-Z]/.test(held) && text('.shown') === dated && text('.plot .label') === '', `${dated}, ${held}`);
  check('Progress shows the goal and how far it has come', aimed === 'Goal 90 sec' && / sec since /.test(text('.gain')), text('.gain'));
  await press(document.querySelector('[aria-label="Lift after"]'));
  const [wrapped, hasBar] = [text('h1'), Boolean(document.querySelector('.bar'))];
  await press(document.querySelector('[aria-label="Lift before"]'));
  check('arrows flip through the lifts', wrapped === state.exercises.find((e) => !e.removed).name && text('h1') === 'Dead hangs', wrapped);
  await choose('Lift', 'shoulder-press');
  check('no goal means no bar', !document.querySelector('.bar') && hasBar === Boolean(state.exercises[0].goal));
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

  await setTargets({ calories: 2600, protein: 180 });
  await addFood('2026-12-01', { name: 'Eggs', calories: 140, protein: 12 });
  await addFood('2026-12-02', { name: 'Toast', calories: 80, protein: 3 });
  await goTo('setup');
  const file = makeBackup(state, new Date());
  const kept = JSON.stringify([state.gym, state.gyms, state.exercises, state.sets]);
  const keptFoods = JSON.stringify([state.targets, [...state.foods].sort((a, b) => a.id.localeCompare(b.id))]);
  await fill({ workouts: 1 });
  Object.assign(state, { foods: [], targets: { calories: null, protein: null } });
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
  Object.assign(state, { sets: [], exercises: [], foods: [], targets: {}, gym: 'home' });
  await load();
  const byId = (list) => [...list].sort((a, b) => a.id.localeCompare(b.id));
  const [gym, gyms, exercises, sets] = JSON.parse(kept);
  check('a backup restores everything',
    JSON.stringify([gym, gyms, exercises, byId(sets)]) === JSON.stringify([state.gym, state.gyms, state.exercises, byId(state.sets)]) &&
    keptFoods === JSON.stringify([state.targets, byId(state.foods)]), `${sets.length} sets, ${state.foods.length} foods`);
  return results;
}

// The Food tab on its own, with a stand-in for Claude's answers:
//   (await import('/tests/walkthrough.js')).runFood()
export async function runFood() {
  const { results, check } = checks();
  const type = async (selector, n, value) => {
    const box = document.querySelectorAll(selector)[n];
    box.value = value;
    box.dispatchEvent(new Event('input', { bubbles: true }));
    await wait(50);
  };
  const number = (n, value) => type('.amount input', n, value);
  const reload = async () => { Object.assign(state, { foods: [], targets: {} }); await load(); };
  const sum = () => [text('.calories'), text('.protein')].join(' | ');

  Object.assign(state, { apiKey: null });
  await goTo('food');
  await goTo('today');
  check('Today leaves food out until it is used', !document.querySelector('.eat'));
  await goTo('food');
  check('food starts empty', sum() === '0 cal | 0 g protein' && text('.main') === 'Add food', sum());
  await tap('Set daily targets');
  await number(0, '2,600');
  await number(1, '180');
  await tap('Save');
  await goTo('food');
  await tap('Add food');
  await type('.line', 0, 'Protein bar');
  check('without a key it offers numbers', text('.main') === 'Enter numbers');
  await tap('Enter numbers');
  check('the typed name carries over, and calories are needed', document.querySelector('.line').value === 'Protein bar' && document.querySelector('.main').disabled);
  await number(0, '210');
  await number(1, '20');
  const save = document.querySelector('.main');
  save.click();
  await press(save);
  await reload();
  await goTo('setup');
  await goTo('food');
  check('a double tap adds one food, and it is kept', state.foods.length === 1 && sum() === '210 of 2,600 cal | 20 g of 180 g protein', sum());

  await goTo('today');
  check('Today shows the food so far', text('.eat') === '210 of 2,600 cal20 g protein', text('.eat'));
  await press(document.querySelector('.eat'));
  await tap('Add food');
  taps = 0;
  await press(document.querySelector('.food'));
  check('adding it again takes one tap', state.foods.length === 2 && taps === 1 && location.hash === '#food');
  await tapNth('.food', 1);
  await number(0, '400');
  await tap('Save');
  await reload();
  check('a food can be fixed', state.foods.map((f) => f.calories).sort().join() === '210,400');
  await tapNth('.food', 0);
  await tap('Remove');
  check('or removed', state.foods.length === 1 && text('.calories').startsWith('400 '));
  await tap('Undo remove');
  await reload();
  check('and put back once more', state.foods.length === 2 && sum().startsWith('610 of'));

  await press(document.querySelector('[aria-label="Day before"]'));
  check('an earlier day is separate', text('h1') === 'Yesterday' && text('.calories').startsWith('0 '));
  await tap('Add food');
  await press(document.querySelector('.food'));
  check('food can be added to it', text('h1') === 'Yesterday' && text('.food .name').startsWith('Protein bar') && state.foods.length === 3);
  await press(document.querySelector('[aria-label="Day after"]'));
  check('and today is unchanged', text('h1') === 'Today' && sum().startsWith('610 of') && document.querySelector('[aria-label="Day after"]').disabled);

  const realFetch = window.fetch;
  const asked = [];
  let reply = [{ name: '2 eggs', calories: 140, protein: 12 }, { name: 'toast', calories: 80, protein: 3 }, { name: 'banana', calories: 105, protein: 1 }];
  let slow = 0;
  window.fetch = async (url, options) => {
    asked.push(JSON.parse(options.body).messages[0].content);
    await wait(slow);
    if (!reply) throw new TypeError('Failed to fetch');
    return new Response(JSON.stringify({ stop_reason: 'end_turn', content: [{ type: 'text', text: JSON.stringify({ foods: reply }) }] }));
  };
  try {
    state.apiKey = 'test';
    await tap('Add food');
    check('with a key it estimates', text('.main') === 'Estimate' && document.querySelector('.main').disabled);
    await type('.line', 0, '2 eggs, toast and a banana');
    const answer = reply;
    reply = null;
    await tap('Estimate');
    check('a failed estimate says why and keeps the words', text('.wrong') === 'No connection' && document.querySelector('.line').value.startsWith('2 eggs'));
    reply = answer;
    await tap('Estimate');
    check('an estimate is shown before it is saved', text('h1') === 'Look right?' && text('.total') === 'Total325 cal16 g protein' && state.foods.length === 3, text('.total'));
    await tapNth('.food', 1);
    await number(0, '160');
    await tap('Save');
    await tapNth('.food', 2);
    await tap('Remove');
    check('each food in it can be changed or removed', text('.total') === 'Total300 cal15 g protein', text('.total'));
    await tap('Save');
    await reload();
    check('it saves as one meal', state.foods.some((f) => f.name === '2 eggs and toast' && f.calories === 300 && f.protein === 15) && location.hash === '#food');

    state.apiKey = 'test'; // reloading brought back the saved one
    await tap('Add food');
    slow = 700;
    await type('.line', 0, 'soup');
    document.querySelector('.main').click();
    await goTo('today');
    await wait(900);
    check('a late answer does not pull you back', location.hash === '#today');
    await goTo('food');
    await tap('Add food');
    check('but it waits for you', text('h1') === 'Look right?');
    slow = 0;
    await tap('Add food');

    const canvas = Object.assign(document.createElement('canvas'), { width: 2000, height: 1000 });
    canvas.getContext('2d').fillRect(0, 0, 2000, 1000);
    const photo = await new Promise((done) => canvas.toBlob(done, 'image/jpeg'));
    const transfer = new DataTransfer();
    transfer.items.add(new File([photo], 'plate.jpg', { type: 'image/jpeg' }));
    const camera = document.querySelector('input[type=file]');
    camera.files = transfer.files;
    camera.dispatchEvent(new Event('change'));
    await wait(800);
    const sent = await createImageBitmap(new Blob([Uint8Array.from(atob(asked.at(-1)[0].source.data), (c) => c.charCodeAt(0))]));
    check('a photo is made smaller and estimated', text('h1') === 'Look right?' && sent.width === 1280 && sent.height === 640, `${sent.width}x${sent.height}`);
  } finally {
    window.fetch = realFetch;
    state.apiKey = null;
  }
  return results;
}
