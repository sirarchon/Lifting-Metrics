import { h, go, replace } from '../dom.js';
import { setText, setsText, UNITS } from '../words.js';
import { measure, stepWeight } from '../rules.js';
import {
  state, gear, exerciseById, exercisesFor, loggedFor, lastTime, currentSet, isDone, logSet, changeSet, removeSet, putBack, sessionFor,
  saveDraft, pickJump, startWorkout, upNext,
} from '../store.js';
import { stepper } from '../stepper.js';
import { restTimer } from '../rest.js';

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

  const ready = () => (kind === 'weight' ? values.weight > 0 && values.reps > 0 : kind === 'reps' ? values.reps != null : values.seconds > 0);
  const press = () => {
    if (Date.now() - lastTap < 500 || !ready()) return;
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
  const changed = (key) => (value) => {
    values[key] = value;
    main.disabled = !ready();
    if (!fixing) saveDraft(exercise, current.n, values);
  };
  const count = (from) => (value, direction) => Math.max(from, (value ?? 0) + direction);
  const pounds = (value, direction) => {
    if (value) return stepWeight(value, direction, exercise.equipment, gear());
    if (direction < 0) return value;
    return exercise.equipment === 'dumbbell' ? Math.min(...gear().dumbbells) : exercise.equipment === 'barbell' ? 45 : gear().machineStep;
  };
  const control = (key, label, step) =>
    stepper({ kind: key, label, unit: UNITS[key], value: values[key], step, onchange: changed(key) });

  const fix = (set) => {
    editing = editing === set.id ? null : set.id;
    render();
  };
  const choices = current && !logged.length && !removed && current.plan.up ? current.plan.choices : [];
  const picked = state.jumps[id]?.session === state.active?.id ? state.jumps[id]?.jump ?? 1 : 1;

  if (values) main.disabled = !ready();
  return h('main', { class: 'screen exercise' },
    h('div', { class: 'top' },
      h('button', { class: 'back', onclick: () => { editing = removed = null; go('today'); } }, 'Today'),
      h('span', { 'aria-live': 'polite' },
        fixing ? `Fix set ${fixing.set}` : current ? `Set ${current.n} of ${exercise.sets}` : 'Done')),
    h('h1', null, exercise.name),
    h('div', { class: 'recall' }, h('p', { class: 'last' }, last && `Last ${setsText(last.sets)}`), restTimer()),
    h('div', { class: 'sets', hidden: choices.length > 0 }, logged.map((set) =>
      h('button', {
        class: `set${set.id === editing ? ' on' : ''}`, 'aria-label': `Set ${set.set}, ${setText(set)}. Fix`,
        onclick: () => fix(set),
      }, setText(set)))),
    values
      ? h('div', { class: 'numbers' },
          choices.length > 0 && h('div', { class: 'choices', role: 'group', 'aria-label': 'Weight today' },
            choices.map((c) => h('button', {
              class: c.jump === picked ? 'on' : '', 'aria-pressed': String(c.jump === picked),
              onclick: () => { pickJump(exercise, c.jump); render(); },
            }, c.jump === 0 ? `Keep ${c.weight}` : String(c.weight)))),
          kind === 'weight' && control('weight', 'Weight', pounds),
          kind === 'seconds' ? control('seconds', 'Seconds', count(1)) : control('reps', 'Reps', count(kind === 'reps' ? 0 : 1)))
      : h('div', { class: 'numbers' }),
    fixing && h('button', { class: 'text remove', onclick: () => { removeSet(fixing.id); removed = fixing; editing = null; render(); } }, 'Remove set'),
    removed && !fixing && h('button', { class: 'text remove', onclick: () => { putBack(removed); removed = null; render(); } }, 'Undo remove'),
    values ? main : h('button', { class: 'main', onclick: nextExercise }, 'Next'));
}
