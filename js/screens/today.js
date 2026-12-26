import { h, go, pick } from '../dom.js';
import { DAY_NAMES, setText, dateText, amountText } from '../words.js';
import { workoutSummary } from '../rules.js';
import { totalOf } from '../food.js';
import { backupDue } from '../backup.js';
import { backUp } from '../export.js';
import { goingUp, tile } from './finished.js';
import {
  state, today, upNext, exercisesFor, loggedFor, planFor, isDone, setsIn, startWorkout, finishWorkout,
  setUsual, doneToday, nextTomorrow, dropUntouchedWorkout, dayChoices, pickDay, switchGym,
} from '../store.js';

let unfolded = false; // whether the finished lifts are showing

export function todayScreen(render) {
  dropUntouchedWorkout();
  const { active } = state;
  if (!active) unfolded = false;
  const finished = doneToday();
  const next = active ? { day: active.day, start: active.day } : upNext();
  const exercises = next.day && next.day !== 'rest' ? exercisesFor(next.day) : [];
  const everyDay = exercisesFor('any');
  const started = active && setsIn(active.id).length > 0;
  const left = exercises.filter((e) => !active || !isDone(e));
  const done = exercises.filter((e) => !left.includes(e));

  const open = (exercise) => {
    if (exercise.day !== 'any') startWorkout(next.start);
    go(`exercise/${exercise.id}`);
  };
  const begin = () => {
    const first = exercisesFor(next.start).find((e) => !active || !isDone(e));
    if (first) open(first);
  };
  const finish = async () => {
    const { id } = active;
    await finishWorkout();
    go(`finished/${id}`);
  };

  const row = (exercise) => {
    const logged = loggedFor(exercise);
    const plan = planFor(exercise);
    const done = isDone(exercise);
    const first = plan.sets[0];
    const known = first.seconds != null || first.weight != null || plan.kind === 'reps';
    const status = done ? h('i', { class: 'check', role: 'img', 'aria-label': 'Done' }) : logged.length ? `${logged.length} of ${exercise.sets}` : known ? setText(first) : '';
    return h('li', null, h('button', { class: `row${done ? ' done' : ''}`, onclick: () => open(exercise) },
      h('span', { class: 'name' }, exercise.name),
      h('span', { class: 'value' },
        plan.up && !logged.length && h('i', { class: 'up', role: 'img', 'aria-label': 'Goes up' }), status)));
  };

  const planned = exercises.reduce((sum, e) => sum + e.sets, 0);
  const logged = exercises.reduce((sum, e) => sum + Math.min(e.sets, loggedFor(e).length), 0);
  const bar = (share) => h('span', { class: 'bar' }, h('i', { style: `transform: scaleX(${share})` }));
  const { foods, targets } = state;
  const eaten = totalOf(foods.filter((f) => f.date === today()));

  const backup = !started && backupDue({ logged: [...state.sets, ...foods], lastBackup: state.lastBackup, today: today() }) &&
    h('div', { class: 'prompt' },
      h('span', null, state.lastBackup ? `Last backup ${dateText(state.lastBackup, today())}` : 'No backup yet'),
      h('button', { class: 'text', onclick: async () => { if (await backUp()) render(); } }, 'Back up'));
  // Out of the way while lifting, and for anyone who does not count.
  const food = !started && (foods.length > 0 || targets.calories || targets.protein) &&
    h('button', { class: 'eat', onclick: () => go('food') },
      h('span', null, `${amountText(eaten.calories)} ${targets.calories ? `of ${amountText(targets.calories)} ` : ''}cal`),
      h('small', null, `${amountText(eaten.protein)} g protein`));
  const top = h('div', { class: 'top' }, h('span', null, 'Today'),
    pick('Gym', Object.entries(state.gyms).map(([id, { name }]) => [id, name]), state.gym, (gym) => { switchGym(gym); render(); },
      h('span', null, state.gyms[state.gym].name)));
  const daily = everyDay.length > 0 && h('ul', { class: 'list apart' }, everyDay.map(row));

  if (finished) {
    const summary = workoutSummary({ sets: state.sets, exercises: state.exercises, session: finished });
    const up = goingUp(summary.lifts, finished).length;
    const tomorrow = nextTomorrow();
    return h('main', { class: 'screen today' }, top,
      h('div', { class: 'head' }, h('h1', { class: 'day' }, `${DAY_NAMES[summary.day]} done`), bar(1)),
      h('div', { class: 'scroll' },
        backup,
        h('div', { class: 'tiles' }, tile(summary.sets, 'set', 'sets'), tile(summary.lifts.length, 'lift', 'lifts'), up > 0 && tile(up, 'going up')),
        tomorrow && h('ul', { class: 'list' }, h('li', { class: 'row tomorrow' },
          h('span', { class: 'name' }, 'Tomorrow'), h('span', { class: 'value' }, DAY_NAMES[tomorrow]))),
        daily),
      food,
      next.start && h('button', { class: 'main soft', onclick: begin }, `Start ${DAY_NAMES[next.start]} now`));
  }

  const light = exercises.some((e) => planFor(e, { usual: false }).light);
  const usual = Boolean(active?.usual);

  // The day can change until the first set is logged.
  const days = started ? [] : dayChoices();
  const title = h('h1', { class: 'day' }, next.day ? DAY_NAMES[next.day] : 'Nothing yet');

  let action = null;
  if (!next.day) action = h('button', { class: 'main', onclick: () => go('setup') }, 'Add exercises');
  else if (started && !left.length) action = h('button', { class: 'main', onclick: finish }, 'Finish');
  else if (next.day === 'rest') action = h('button', { class: 'main', onclick: begin }, `Start ${DAY_NAMES[next.start]}`);
  else action = h('button', { class: 'main', onclick: begin }, started ? 'Continue' : 'Start');

  return h('main', { class: 'screen today' }, top,
    h('div', { class: 'head' },
      days.length > 1
        ? pick('Workout', days.map((day) => [day, DAY_NAMES[day]]), next.day, (day) => { pickDay(day); render(); }, title)
        : title,
      planned > 0 && [
        h('span', { class: 'count' }, started ? `${logged} of ${planned}` : `${planned} sets`),
        bar(started ? logged / planned : 0)]),
    h('div', { class: 'scroll' },
      backup,
      light && !started && h('div', { class: 'prompt' },
        h('span', null, usual ? 'Usual weights' : 'Lighter start'),
        h('button', { class: 'text', onclick: () => { setUsual(next.day, !usual); render(); } },
          usual ? 'Go lighter' : 'Use usual weights')),
      left.length > 0 && h('ul', { class: 'list' }, left.map(row)),
      daily,
      done.length > 0 && h('div', { class: 'apart' },
        h('button', { class: 'row fold', 'aria-expanded': String(unfolded), onclick: () => { unfolded = !unfolded; render(); } },
          h('span', { class: 'name' }, `${done.length} ${done.length === 1 ? 'lift' : 'lifts'} done`)),
        unfolded && h('ul', { class: 'list' }, done.map(row)))),
    food,
    action);
}
