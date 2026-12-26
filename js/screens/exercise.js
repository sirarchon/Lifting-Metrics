import { h, go, replace } from '../dom.js';
import { setText, setsText } from '../words.js';
import { measure } from '../rules.js';
import {
  state, gear, exerciseById, exercisesFor, loggedFor, lastTime, currentSet, isDone, logSet, changeSet, removeSet, putBack,
  sessionFor, saveDraft, pickJump, setNote, startWorkout, upNext,
} from '../store.js';
import { controls, isReady } from '../controls.js';
import { restTimer } from '../rest.js';
import { howTo } from '../howto.js';

let editing = null; // id of a finished set being fixed
let removed = null; // the last set removed, until the next one is logged
let lastTap = 0; // stops a double tap on Done from logging two sets

export function exerciseScreen(render, id) {
  const exercise = exerciseById(id);
  if (!exercise) return replace('today');
  if (exercise.day !== 'any' && !state.active) {
    const { start } = upNext();
    if (start !== exercise.day) return replace('today');
    startWorkout(start);
  }

  const kind = measure(exercise);
  const logged = loggedFor(exercise);
  const last = lastTime(exercise);
  const fixing = logged.find((s) => s.id === editing);
  if (!fixing) editing = null;
  if (removed && (removed.exercise !== id || removed.session !== sessionFor(exercise))) removed = null;
  const current = fixing ? null : currentSet(exercise);
  const values = fixing
    ? { weight: fixing.weight, reps: fixing.reps, seconds: fixing.seconds }
    : current?.values;

  const nextExercise = () => {
    const day = exercise.day === 'any' ? null : state.active?.day;
    const next = day && exercisesFor(day).find((e) => !isDone(e));
    if (next) replace(`exercise/${next.id}`);
    else replace('today');
  };

  const press = () => {
    if (Date.now() - lastTap < 500 || !isReady(kind, values)) return;
    lastTap = Date.now();
    if (fixing) {
      changeSet(fixing.id, values);
      editing = null;
      return render();
    }
    removed = null;
    logSet(exercise, current.n, values, current.plan);
    if (isDone(exercise)) nextExercise();
    else render({ moved: true });
  };

  const main = h('button', { class: 'main', onclick: press }, fixing ? 'Save' : 'Done');
  const onchange = () => {
    main.disabled = !isReady(kind, values);
    if (!fixing) saveDraft(exercise, current.n, values);
  };
  if (values) main.disabled = !isReady(kind, values);

  // Nothing to fill in yet, so say what to enter. Done stays off until then.
  const first = !last && !logged.length && {
    weight: `Pick a weight you can lift ${exercise.low === 1 ? 'once' : `${exercise.low} times`}`,
    seconds: 'Enter how long you held it',
  }[kind];

  const choices = current && !logged.length && !removed && current.plan.up ? current.plan.choices : [];
  const picked = state.jumps[id]?.session === state.active?.id ? state.jumps[id]?.jump ?? 1 : 1;

  return h('main', { class: 'screen exercise' },
    h('div', { class: 'top' },
      h('button', { class: 'back', onclick: () => { editing = removed = null; go('today'); } }, 'Today'),
      h('span', { 'aria-live': 'polite' },
        fixing ? `Fix set ${fixing.set}` : current ? `Set ${current.n} of ${exercise.sets}` : 'Done')),
    h('div', { class: 'work' },
      h('h1', null, exercise.name),
      recall(exercise, last),
      setCells(exercise, logged, current?.n, (set) => { editing = editing === set.id ? null : set.id; render(); }),
      restTimer(),
      h('div', { class: 'numbers' },
        choices.length > 0 && h('div', { class: 'choices', role: 'group', 'aria-label': 'Weight today' },
          choices.map((c) => h('button', {
            class: c.jump === picked ? 'on' : '', 'aria-pressed': String(c.jump === picked),
            onclick: () => { pickJump(exercise, c.jump); render(); },
          }, c.jump === 0 ? `Keep ${c.weight}` : String(c.weight)))),
        first && h('p', { class: 'first' }, first),
        values && controls({ kind, equipment: exercise.equipment, gear: gear(), values, onchange }),
        fixing && h('button', { class: 'text remove', onclick: () => { removeSet(fixing.id); removed = fixing; editing = null; render(); } }, 'Remove set'),
        removed && !fixing && h('button', { class: 'text remove', onclick: () => { putBack(removed); removed = null; render(); } }, 'Undo remove'))),
    values ? main : h('button', { class: 'main', onclick: nextExercise }, 'Next'));
}

// One box per set. A logged one can be tapped to fix it.
function setCells(exercise, logged, now, fix) {
  const count = Math.max(exercise.sets, ...logged.map((s) => s.set));
  const many = count > 3;
  const cell = (n) => {
    const set = logged.find((s) => s.set === n);
    if (!set) return h('span', { class: `cell${n === now ? ' current' : ' later'}`, 'aria-current': n === now ? 'step' : null }, many ? n : `Set ${n}`);
    return h('button', {
      class: `cell set${set.id === editing ? ' on' : ''}`, 'aria-label': `Set ${n}, ${setText(set)}. Fix`, onclick: () => fix(set),
    }, many && set.weight != null ? [h('span', null, set.weight), h('span', null, `× ${set.reps}`)] : setText(set));
  };
  return h('div', { class: `cells${many ? ' many' : ''}`, style: `--across: ${count <= 5 ? count : Math.ceil(count / 2)}` },
    Array.from({ length: count }, (_, i) => cell(i + 1)));
}

// What was done last time, how to do the lift, and a note such as "Seat at 4". Tap the note to change it.
function recall(exercise, last) {
  const place = h('div', { class: 'recall' });
  const show = () => {
    const button = h('button', { class: exercise.note ? 'note' : 'note add', 'aria-label': exercise.note ? `Note: ${exercise.note}. Change` : null, onclick: edit }, exercise.note || 'Add note');
    const how = howTo(exercise.name) && h('button', { class: 'text', onclick: () => go(`how/${exercise.id}`) }, 'How to');
    place.replaceChildren(h('p', { class: 'last' }, last && `Last ${setsText(last.sets)}`), h('div', { class: 'links' }, how, button));
  };
  const edit = () => {
    const input = h('input', {
      class: 'line', type: 'text', maxlength: 60, value: exercise.note ?? '', 'aria-label': 'Note', placeholder: 'Seat at 4', autocomplete: 'off', enterkeyhint: 'done',
      onkeydown: (e) => e.key === 'Enter' && input.blur(),
      onblur: () => {
        const note = input.value.trim();
        if (note !== (exercise.note ?? '')) setNote(exercise.id, note);
        show();
      },
    });
    place.replaceChildren(input);
    input.focus();
  };
  show();
  return place;
}
