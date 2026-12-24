import { h, go } from '../dom.js';
import { clock, DAY_NAMES, EQUIPMENT_NAMES, UNITS, dateText } from '../words.js';
import { measure } from '../rules.js';
import { newExercise } from '../defaults.js';
import { readBackup } from '../backup.js';
import { backUp } from '../export.js';
import { state, save, restore, exerciseById, moveInDay, setRest, today } from '../store.js';

const DAYS = ['push', 'pull', 'legs', 'any'];

export function setupScreen(render, page, id) {
  if (page === 'exercise') return exerciseForm(id);
  if (page === 'exercises') return exercisesScreen();
  if (page === 'order') return orderScreen(render);
  if (page === 'weights') return weightsForm(id);
  if (page === 'key') return keyForm();
  return overview(render);
}

// ---------- the main list ----------

let backupStatus = '';
let waiting = null; // a backup that was read and needs a yes before it replaces anything

const row = (name, value, onclick) =>
  h('li', null, h('button', { class: 'row', onclick }, h('span', { class: 'name' }, name), h('span', { class: 'value' }, value)));

function overview(render) {
  const file = h('input', {
    type: 'file', accept: '.json,application/json', hidden: true,
    onchange: async () => {
      const text = await file.files[0]?.text();
      if (text == null) return;
      waiting = readBackup(text);
      backupStatus = waiting ? '' : 'That file is not a backup';
      render();
    },
  });

  const backup = waiting
    ? h('div', { class: 'ask' },
        h('p', null, `Replace everything here with ${waiting.sets.length} sets${waiting.savedAt ? ` from ${dateText(waiting.savedAt.slice(0, 10), today())}` : ''}?`),
        h('button', {
          class: 'text', onclick: async () => {
            const data = waiting;
            waiting = null;
            backupStatus = (await restore(data)) ? 'Restored' : 'Not restored';
            render();
          },
        }, 'Replace'),
        h('button', { class: 'text', onclick: () => { waiting = null; render(); } }, 'Cancel'))
    : [
        row('Export backup', state.lastBackup ? dateText(state.lastBackup, today()) : 'Never', async () => {
          if (await backUp()) backupStatus = '';
          render();
        }),
        row('Import backup', backupStatus, () => file.click()),
      ];

  return h('main', { class: 'screen setup' },
    h('div', { class: 'top' }, h('span', null, 'Setup')),
    h('div', { class: 'scroll' },
      h('ul', { class: 'list' },
        row('Exercises', String(state.exercises.filter((e) => !e.removed).length), () => go('setup/exercises')),
        Object.entries(state.gyms).map(([gym, { name }]) => row(`${name} equipment`, '', () => go(`setup/weights/${gym}`))),
        h('li', null, counter('Rest timer', () => state.restSeconds, setRest, () => 0, () => 600, 15, (v) => (v ? clock(v) : 'Off')))),
      h('ul', { class: 'list apart' }, waiting ? h('li', null, backup) : backup),
      h('ul', { class: 'list apart' },
        row('Fridge snacks', '', () => go('fridge')),
        row('Claude API key', state.apiKey ? 'Saved' : 'Not set', () => go('setup/key'))),
      file));
}

// ---------- the exercises ----------

const byDay = (atLeast, item) => DAYS.map((day) => {
  const list = state.exercises.filter((e) => e.day === day && !e.removed);
  return list.length >= atLeast && [h('h2', null, DAY_NAMES[day]), h('ul', { class: 'list' }, list.map(item))];
});

function exercisesScreen() {
  const where = (e) => (e.gyms.length > 1 ? 'Both' : state.gyms[e.gyms[0]].name);
  return h('main', { class: 'screen exercises' },
    h('div', { class: 'top' },
      h('button', { class: 'back', onclick: () => go('setup') }, 'Setup'),
      h('button', { class: 'text', onclick: () => go('setup/order') }, 'Reorder')),
    h('h1', null, 'Exercises'),
    h('div', { class: 'scroll' }, byDay(1, (e) => row(e.name, where(e), () => go(`setup/exercise/${e.id}`)))),
    h('button', { class: 'main', onclick: () => go('setup/exercise/new') }, 'Add exercise'));
}

// ---------- exercise order ----------

function orderScreen(render) {
  const arrow = (e, direction, able) => h('button', {
    class: `arrow ${direction < 0 ? 'raise' : 'lower'}`, disabled: !able, 'data-move': `${e.id}/${direction}`,
    'aria-label': `Move ${e.name} ${direction < 0 ? 'up' : 'down'}`,
    onclick: () => {
      moveInDay(e.id, direction);
      render();
      // Keep the keyboard and screen reader on the exercise that moved.
      const now = [...document.querySelectorAll('.arrow')].filter((b) => b.dataset.move.startsWith(`${e.id}/`) && !b.disabled);
      (now.find((b) => b.dataset.move === `${e.id}/${direction}`) ?? now[0])?.focus({ preventScroll: true });
    },
  });

  return h('main', { class: 'screen order' },
    h('div', { class: 'top' }, h('button', { class: 'back', onclick: () => go('setup/exercises') }, 'Exercises')),
    h('h1', null, 'Exercise order'),
    h('div', { class: 'scroll' }, byDay(2, (e, i, list) => h('li', { class: 'row' }, h('span', { class: 'name' }, e.name),
      h('span', { class: 'arrows' }, arrow(e, -1, i > 0), arrow(e, 1, i < list.length - 1))))),
    h('button', { class: 'main', onclick: () => go('setup/exercises') }, 'Done'));
}

// ---------- form pieces ----------

const form = (title, fields, onsave, ready = () => true, [back, backName] = ['setup', 'Setup']) => {
  const main = h('button', { class: 'main', onclick: () => { if (ready()) { onsave(); go(back); } } }, 'Save');
  const check = () => (main.disabled = !ready());
  check();
  return h('main', { class: 'screen form', oninput: check, onclick: check },
    h('div', { class: 'top' }, h('button', { class: 'back', onclick: () => go(back) }, backName)),
    h('h1', null, title),
    h('div', { class: 'scroll' }, fields),
    main);
};
const field = (label, control) => h('div', { class: 'field' }, h('span', { class: 'label' }, label), control);

function choice(label, options, isOn, pick) {
  const buttons = options.map(([value, name]) =>
    h('button', { onclick: () => { pick(value); mark(); } }, name));
  const mark = () => options.forEach(([value], i) => {
    buttons[i].className = isOn(value) ? 'on' : '';
    buttons[i].setAttribute('aria-pressed', String(isOn(value)));
  });
  mark();
  return field(label, h('div', { class: 'choice', role: 'group', 'aria-label': label }, buttons));
}

function counter(label, read, change, min, max, step = 1, show = String) {
  const number = h('output', null, show(read()));
  const move = (by) => {
    change(Math.min(max(), Math.max(min(), read() + by * step)));
    number.textContent = show(read());
  };
  return h('div', { class: 'field across' }, h('span', { class: 'label' }, label),
    h('div', { class: 'counter' },
      h('button', { class: 'step minus', 'aria-label': `Fewer: ${label}`, onclick: () => move(-1) }), number,
      h('button', { class: 'step plus', 'aria-label': `More: ${label}`, onclick: () => move(1) })));
}

// Reads a positive number, or null when the box is empty or makes no sense.
const toNumber = (text) => {
  const n = Number(text.trim().replace(',', '.'));
  return text.trim() && Number.isFinite(n) && n > 0 ? n : null;
};
const numberField = (label, unit, value, oninput) =>
  h('label', { class: 'field across' }, h('span', { class: 'label' }, label),
    h('span', { class: 'amount' },
      h('input', { type: 'text', inputmode: 'decimal', value: value ?? '', placeholder: 'None', autocomplete: 'off', oninput: (e) => oninput(e.target.value) }),
      h('span', { class: 'unit' }, unit)));

// ---------- one exercise ----------

function exerciseForm(id) {
  const existing = exerciseById(id);
  const e = existing ? structuredClone(existing) : newExercise({ name: '', day: 'push', gyms: [state.gym] });
  let goalText = e.goal ?? '';
  let more = false;
  const fields = h('div');

  const name = () => h('label', { class: 'field' }, h('span', { class: 'label' }, 'Name'),
    h('input', { class: 'line', type: 'text', value: e.name, autocomplete: 'off', oninput: (ev) => (e.name = ev.target.value) }));
  const equipment = () => e.rule !== 'timed' && choice('Equipment', Object.entries(EQUIPMENT_NAMES), (v) => e.equipment === v, (v) => {
    if ((v === 'body') !== (e.equipment === 'body')) goalText = '';
    e.equipment = v;
    show();
  });
  const gym = () => choice('Gym', Object.entries(state.gyms).map(([g, { name }]) => [g, name]), (v) => e.gyms.includes(v), (v) => {
    const gyms = e.gyms.includes(v) ? e.gyms.filter((g) => g !== v) : [...e.gyms, v];
    if (gyms.length) e.gyms = gyms;
  });
  const counted = () => choice('Count', [['reps', 'Reps'], ['time', 'Seconds']], (v) => (e.rule === 'timed') === (v === 'time'), (v) => {
    if ((v === 'time') === (e.rule === 'timed')) return;
    goalText = '';
    if (v === 'time') Object.assign(e, { rule: 'timed', equipment: 'body' });
    else {
      const before = existing && existing.rule !== 'timed' ? existing : { rule: 'strict', equipment: 'dumbbell' };
      Object.assign(e, { rule: before.rule, equipment: before.equipment });
    }
    show();
  });

  // Weight never goes up for timed or body weight exercises, so there is nothing to choose.
  const rise = h('div');
  const showRise = () => rise.replaceChildren(...(measure(e) === 'weight'
    ? [choice('Add weight when', [['strict', `Every set hits ${e.high}`], ['loose', `Best set hits ${e.high}`]], (v) => e.rule === v, (v) => (e.rule = v))]
    : []));

  const remove = existing && h('button', {
    class: 'text end', onclick: () => {
      if (remove.dataset.sure) {
        existing.removed = true;
        save(['exercises']);
        return go('setup/exercises');
      }
      remove.dataset.sure = 'yes';
      remove.textContent = 'Tap again to remove';
    },
  }, 'Remove exercise');

  // A new exercise asks for its name and equipment first. Later they rarely change.
  const show = () => {
    const reps = e.rule !== 'timed';
    showRise();
    fields.replaceChildren(...[
      !existing && [name(), equipment()],
      choice('Day', DAYS.map((d) => [d, DAY_NAMES[d]]), (v) => e.day === v, (v) => (e.day = v)),
      counter('Sets', () => e.sets, (v) => (e.sets = v), () => 1, () => 10),
      reps && counter('Lowest reps', () => e.low, (v) => (e.low = v), () => 1, () => e.high),
      reps && counter('Highest reps', () => e.high, (v) => { e.high = v; showRise(); }, () => e.low, () => 30),
      rise,
      more
        ? [existing && [name(), equipment()], gym(), counted(), numberField('Goal', UNITS[measure(e)], goalText, (text) => (goalText = text)), remove]
        : h('button', { class: 'text end', onclick: () => { more = true; show(); } }, 'More options'),
    ].flat(Infinity).filter(Boolean));
  };
  show();

  return form(existing ? existing.name : 'Add exercise', fields, () => {
    e.name = e.name.trim();
    e.goal = toNumber(String(goalText));
    saveExercise(e, existing);
  }, () => e.name.trim() !== '', ['setup/exercises', 'Exercises']);
}

function saveExercise(e, existing) {
  const same = state.exercises.find((other) => other !== existing && other.name.toLowerCase() === e.name.toLowerCase());
  if (existing) Object.assign(existing, e);
  else if (same) {
    // The same name is the same exercise, so its history carries on.
    const gyms = same.removed ? e.gyms : [...new Set([...same.gyms, ...e.gyms])];
    Object.assign(same, e, { id: same.id, gyms, removed: false });
  } else {
    const base = e.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'exercise';
    let id = base;
    for (let n = 2; id === 'new' || state.exercises.some((other) => other.id === id); n++) id = `${base}-${n}`;
    state.exercises.push({ ...e, id });
  }
  state.draft = null;
  save(['exercises', 'draft']);
}

// ---------- weights at one gym ----------

function weightsForm(id) {
  const gym = state.gyms[id] ?? state.gyms[state.gym];
  const text = {
    dumbbells: gym.dumbbells.join(', '), plate: gym.plate, barbellMax: gym.barbellMax ?? '', machineStep: gym.machineStep,
  };
  const dumbbells = () => {
    const parts = text.dumbbells.split(/[\s,]+/).filter(Boolean).map(toNumber);
    return parts.length && parts.every(Boolean) ? [...new Set(parts)].sort((a, b) => a - b) : null;
  };
  const number = (key, label) => numberField(label, 'lb', text[key], (value) => (text[key] = value));

  return form(`${gym.name} equipment`, [
    h('label', { class: 'field' }, h('span', { class: 'label' }, 'Dumbbells'),
      h('textarea', { class: 'line', rows: 4, inputmode: 'text', autocomplete: 'off', value: text.dumbbells, oninput: (e) => (text.dumbbells = e.target.value) })),
    number('plate', 'Smallest plate'),
    number('barbellMax', 'Most on a barbell'),
    number('machineStep', 'Machine step'),
  ], () => {
    Object.assign(gym, {
      dumbbells: dumbbells(), plate: toNumber(String(text.plate)),
      barbellMax: toNumber(String(text.barbellMax)), machineStep: toNumber(String(text.machineStep)),
    });
    save(['gyms']);
  }, () => Boolean(dumbbells() && toNumber(String(text.plate)) && toNumber(String(text.machineStep)) &&
    (String(text.barbellMax).trim() === '' || toNumber(String(text.barbellMax)))));
}

// ---------- the key for the fridge photo ----------

function keyForm() {
  let key = '';
  return form('Claude API key', [
    h('label', { class: 'field' }, h('span', { class: 'label' }, 'Stays on this phone'),
      h('input', { class: 'line', type: 'password', autocomplete: 'off', placeholder: state.apiKey ? 'Saved' : '', oninput: (e) => (key = e.target.value.trim()) })),
    state.apiKey && h('button', { class: 'text end', onclick: () => { state.apiKey = null; save(['apiKey']); go('setup'); } }, 'Remove key'),
  ], () => {
    state.apiKey = key;
    save(['apiKey']);
  }, () => key !== '');
}
