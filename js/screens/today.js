import { h, go, pick } from '../dom.js';
import { DAY_NAMES, setText, dateText } from '../words.js';
import { backupDue } from '../backup.js';
import { backUp } from '../export.js';
import {
  state, today, upNext, exercisesFor, loggedFor, planFor, isDone, setsIn, startWorkout, finishWorkout,
  setUsual, workedOutToday, dropUntouchedWorkout, dayChoices, pickDay, switchGym,
} from '../store.js';

export function todayScreen(render) {
  dropUntouchedWorkout();
  const { active } = state;
  const next = active ? { day: active.day, start: active.day } : upNext();
  const exercises = next.day && next.day !== 'rest' ? exercisesFor(next.day) : [];
  const everyDay = exercisesFor('any');
  const started = active && setsIn(active.id).length > 0;
  const left = exercises.filter((e) => !active || !isDone(e));

  const open = (exercise) => {
    if (exercise.day !== 'any') startWorkout(next.start);
    go(`exercise/${exercise.id}`);
  };
  const begin = () => {
    const first = exercisesFor(next.start).find((e) => !active || !isDone(e));
    if (first) open(first);
  };
  const finish = async () => {
    await finishWorkout();
    render();
  };

  const row = (exercise) => {
    const logged = loggedFor(exercise);
    const plan = planFor(exercise);
    const done = isDone(exercise);
    const first = plan.sets[0];
    const known = first.seconds != null || first.weight != null || plan.kind === 'reps';
    const status = done ? 'Done' : logged.length ? `${logged.length} of ${exercise.sets}` : known ? setText(first) : '';
    return h('li', null, h('button', { class: `row${done ? ' done' : ''}`, onclick: () => open(exercise) },
      h('span', { class: 'name' }, exercise.name),
      h('span', { class: 'value' },
        plan.up && !logged.length && h('i', { class: 'up', role: 'img', 'aria-label': 'Goes up' }), status)));
  };

  const light = exercises.some((e) => planFor(e, { usual: false }).light);
  const usual = Boolean(active?.usual);

  // The day can change until the first set is logged.
  const days = started ? [] : dayChoices();
  const title = h('h1', { class: 'day' }, next.day ? DAY_NAMES[next.day] : 'Nothing yet');
  const gyms = Object.entries(state.gyms).map(([id, { name }]) => [id, name]);

  const remind = !started && backupDue({ sets: state.sets, lastBackup: state.lastBackup, today: today() });

  let action = null;
  if (!next.day) action = h('button', { class: 'main', onclick: () => go('setup') }, 'Add exercises');
  else if (started && !left.length) action = h('button', { class: 'main', onclick: finish }, 'Finish');
  else if (next.day === 'rest') action = h('button', { class: 'main', onclick: begin }, `Start ${DAY_NAMES[next.start]}`);
  else action = h('button', { class: 'main', onclick: begin }, started ? 'Continue' : 'Start');

  return h('main', { class: 'screen today' },
    h('div', { class: 'top' },
      h('span', null, !active && workedOutToday() ? 'Next' : 'Today'),
      pick('Gym', gyms, state.gym, (gym) => { switchGym(gym); render(); }, h('span', null, state.gyms[state.gym].name))),
    days.length > 1
      ? pick('Workout', days.map((day) => [day, DAY_NAMES[day]]), next.day, (day) => { pickDay(day); render(); }, title)
      : title,
    h('div', { class: 'scroll' },
      remind && h('div', { class: 'prompt' },
        h('span', null, state.lastBackup ? `Last backup ${dateText(state.lastBackup, today())}` : 'No backup yet'),
        h('button', { class: 'text', onclick: async () => { if (await backUp()) render(); } }, 'Back up')),
      light && !started && h('div', { class: 'prompt' },
        h('span', null, usual ? 'Usual weights' : 'Lighter start'),
        h('button', { class: 'text', onclick: () => { setUsual(next.day, !usual); render(); } },
          usual ? 'Go lighter' : 'Use usual weights')),
      exercises.length > 0 && h('ul', { class: 'list' }, exercises.map(row)),
      everyDay.length > 0 && h('ul', { class: 'list apart' }, everyDay.map(row)),
      started && left.length > 0 && h('button', { class: 'text end', onclick: finish }, 'Finish early')),
    action);
}
