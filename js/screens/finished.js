import { h, go, replace } from '../dom.js';
import { DAY_NAMES, setText, dateText } from '../words.js';
import { workoutSummary } from '../rules.js';
import { state, today, planFor, exerciseById } from '../store.js';

// Lifts that get more weight next time. A lighter workout says nothing new about that.
export const goingUp = (lifts, session) => lifts
  .filter((id) => exerciseById(id) && !state.sets.some((s) => s.session === session && s.exercise === id && s.light))
  .map((id) => ({ exercise: exerciseById(id), plan: planFor(exerciseById(id)) }))
  .filter(({ plan }) => plan.up);

export const tile = (value, one, many = one) => h('div', null, h('b', null, value), h('span', null, value === 1 ? one : many));

export function finishedScreen(render, session) {
  const done = workoutSummary({ sets: state.sets, exercises: state.exercises, session });
  if (!done) return replace('today');

  const up = goingUp(done.lifts, session);
  const row = (name, ...value) => h('li', { class: 'row' }, h('span', { class: 'name' }, name), h('span', { class: 'value' }, value));

  return h('main', { class: 'screen finished' },
    h('div', { class: 'top' }, h('span', null, 'Finished'), h('span', null, dateText(done.date, today()))),
    h('h1', { class: 'day' }, DAY_NAMES[done.day]),
    h('div', { class: 'scroll' },
      h('div', { class: 'tiles' }, tile(done.sets, 'set', 'sets'), tile(done.lifts.length, 'lift', 'lifts'), tile(done.minutes, 'minute', 'minutes')),
      up.length > 0 && [h('h2', null, 'Going up next time'), h('ul', null, up.map(({ exercise, plan }) =>
        row(exercise.name, h('i', { class: 'up' }), `${plan.choices[0].weight} to ${plan.choices[1].weight}`)))],
      done.bests.length > 0 && [h('h2', null, 'New best'), h('ul', null, done.bests.map(({ exercise, set }) =>
        row(exercise.name, setText(set))))]),
    h('button', { class: 'main', onclick: () => go('today') }, 'Done'));
}
