import { h, go, replace } from '../dom.js';
import { DAY_NAMES, setText, weekdayText, monthText } from '../words.js';
import { sessionsOf, monthDays, stepMonth } from '../rules.js';
import { state, today, changeSet, removeSet, putBack } from '../store.js';
import { controls, isReady, kindOf } from '../controls.js';

let removed = null; // the last sets removed here, so they can be put back
let month = null; // the month on show, such as '2026-12'

// Looks past removed exercises too, because old sets keep their name.
const exerciseOf = (set) => state.exercises.find((e) => e.id === set.exercise) ?? { name: set.exercise, equipment: 'dumbbell' };
const link = (...parts) => ['history', ...parts.map(encodeURIComponent)].join('/');
const setCount = (n) => `${n} ${n === 1 ? 'set' : 'sets'}`;

export function historyScreen(render, session, setId) {
  const set = setId && state.sets.find((s) => s.id === setId);
  if (set) return fixSet(set);
  if (setId) return replace(link(session));
  if (session) return oneWorkout(render, session);
  return allWorkouts(render);
}

const undo = (render) => h('button', {
  class: 'text', onclick: () => { putBack(...removed); removed = null; render(); },
}, 'Undo remove');

function allWorkouts(render) {
  const sessions = sessionsOf(state.sets);
  const workouts = sessions.filter((s) => s.day !== 'any');
  const dates = new Set(workouts.map((s) => s.date));
  // Dead hangs show inside that day's workout, or on their own if there was none.
  const shown = sessions.filter((s) => s.day !== 'any' || !dates.has(s.date));
  const monthOf = (date) => date.slice(0, 7);
  const latest = monthOf(today());
  const earliest = [monthOf(shown[0]?.date ?? today()), latest].sort()[0];
  if (!month || month < earliest || month > latest) month = latest;
  const list = shown.filter((s) => monthOf(s.date) === month);
  const gone = removed && !sessions.some((s) => s.id === removed[0].session);

  const turn = (by, name) => h('button', {
    class: `arrow ${by < 0 ? 'before' : 'after'}`, 'aria-label': name, disabled: by < 0 ? month <= earliest : month >= latest,
    onclick: () => { month = stepMonth(month, by); render(); },
  });

  return h('main', { class: 'screen history' },
    h('div', { class: 'top' }, h('span', null, 'History'),
      h('span', null, `${workouts.length} ${workouts.length === 1 ? 'workout' : 'workouts'}`)),
    h('div', { class: 'month' }, h('h1', { 'aria-live': 'polite' }, monthText(month, today())),
      h('span', { class: 'arrows' }, turn(-1, 'Month before'), turn(1, 'Month after'))),
    h('div', { class: 'scroll' },
      calendar(month, list),
      gone && undo(render),
      list.length
        ? h('ul', null, [...list].reverse().map((s) => h('li', null, h('button', { class: 'row past', onclick: () => go(link(s.id)) },
            h('span', { class: 'name' }, DAY_NAMES[s.day], h('small', null, weekdayText(s.date))),
            h('span', { class: 'value' }, setCount(s.sets.length))))))
        : h('p', { class: 'hint' }, shown.length ? 'No workouts this month.' : 'Workouts show up here once you log a set.')));
}

// Days with a workout are filled in and open it. Days with only dead hangs are paler.
function calendar(month, sessions) {
  const now = today();
  const day = (date) => {
    if (!date) return h('span');
    const number = Number(date.slice(8));
    const session = sessions.findLast((s) => s.date === date);
    const mark = date === now ? ' today' : '';
    if (!session) return h('span', { class: `day${mark}` }, number);
    return h('button', {
      class: `day ${session.day === 'any' ? 'light' : 'lifted'}${mark}`, 'aria-label': `${weekdayText(date)}, ${DAY_NAMES[session.day]}`,
      onclick: () => go(link(session.id)),
    }, number);
  };
  return h('div', { class: 'calendar' },
    [...'SMTWTFS'].map((letter) => h('span', { class: 'weekday', 'aria-hidden': 'true' }, letter)),
    monthDays(month).map(day));
}

function oneWorkout(render, id) {
  const sessions = sessionsOf(state.sets);
  const workout = sessions.find((s) => s.id === id);
  if (!workout) return replace('history');
  const daily = workout.day === 'any' ? null : sessions.find((s) => s.day === 'any' && s.date === workout.date);

  const lifts = (session) => {
    const order = [...session.sets].sort((a, b) => a.at - b.at);
    return [...new Set(order.map((s) => s.exercise))].map((exercise) => {
      const sets = session.sets.filter((s) => s.exercise === exercise);
      return h('li', { class: 'lift' }, h('span', { class: 'name' }, exerciseOf(sets[0]).name),
        h('div', { class: 'cells', style: '--across: 3' }, sets.map((s) => h('button', {
          class: 'cell', 'aria-label': `Set ${s.set}, ${setText(s)}. Fix`, onclick: () => go(link(id, s.id)),
        }, setText(s)))));
    });
  };

  // Takes everything on this screen, so the day is empty on the calendar again.
  const remove = h('button', {
    class: 'text end', onclick: () => {
      if (remove.dataset.sure) {
        removed = [...workout.sets, ...(daily?.sets ?? [])];
        removeSet(...removed.map((s) => s.id));
        return go('history');
      }
      remove.dataset.sure = 'yes';
      remove.textContent = 'Tap again to remove';
    },
  }, workout.day === 'any' ? 'Remove all' : 'Remove workout');

  return h('main', { class: 'screen history' },
    h('div', { class: 'top' }, h('button', { class: 'back', onclick: () => go('history') }, 'History'), h('span', null, weekdayText(workout.date))),
    h('h1', null, DAY_NAMES[workout.day]),
    h('div', { class: 'scroll' },
      h('p', { class: 'hint' }, 'Tap a set to fix it.'),
      removed && [id, daily?.id].includes(removed[0].session) && undo(render),
      h('ul', null, lifts(workout)),
      daily && [h('h2', null, DAY_NAMES.any), h('ul', null, lifts(daily))],
      remove));
}

function fixSet(set) {
  const kind = kindOf(set);
  const exercise = exerciseOf(set);
  const values = { weight: set.weight, reps: set.reps, seconds: set.seconds };
  // Back to the workout this was opened from, which is not the set's own for dead hangs.
  const back = () => go(location.hash.slice(1).split('/').slice(0, 2).join('/'));
  const main = h('button', { class: 'main', onclick: () => { if (isReady(kind, values)) { changeSet(set.id, values); back(); } } }, 'Save');

  return h('main', { class: 'screen exercise' },
    h('div', { class: 'top' }, h('button', { class: 'back', onclick: back }, weekdayText(set.date)), h('span', null, `Fix set ${set.set}`)),
    h('div', { class: 'work' },
      h('h1', null, exercise.name),
      h('div', { class: 'numbers' },
        controls({
          kind, equipment: exercise.equipment, gear: state.gyms[set.gym], values,
          onchange: () => { main.disabled = !isReady(kind, values); },
        }),
        h('button', { class: 'text remove', onclick: () => { removeSet(set.id); removed = [set]; back(); } }, 'Remove set'))),
    main);
}
