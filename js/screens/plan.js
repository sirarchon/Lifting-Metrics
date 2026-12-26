// Picking the lifts for a first plan, one day at a time. Nothing is saved until the last step.
import { h, go, replace } from '../dom.js';
import { DAY_NAMES, EQUIPMENT_NAMES } from '../words.js';
import { LIFTS, liftsAt } from '../defaults.js';
import { choosePlan } from '../store.js';

const DAYS = Object.keys(LIFTS);
export const firstStep = (gym) => `plan/${gym}/${DAYS[0]}`;
const HINTS = {
  [DAYS[0]]: 'Pick the lifts you do. You can add others later in Settings.',
  any: 'Short extras for any day. They are not part of a workout.',
};

const picked = new Set(); // ids, kept while going back and forth
let begun = false;

export function planScreen(render, gym, day) {
  const step = DAYS.indexOf(day);
  // Reloading the page forgets the picks, so start over instead of missing a day.
  if (step > 0 && !begun) return replace(firstStep(gym));
  begun = true;

  const next = DAYS[step + 1];
  // Going back to change the gym can leave picks that it has no equipment for.
  const plan = () => DAYS.flatMap((d) => Object.values(liftsAt(gym, d)).flat()).filter((e) => picked.has(e.id));

  const opened = Date.now(); // stops a double tap from skipping a day
  const main = h('button', {
    class: 'main', onclick: () => {
      if (Date.now() - opened < 500) return;
      if (next) return go(`plan/${gym}/${next}`);
      const lifts = plan();
      choosePlan(gym, lifts);
      go(lifts.length ? 'today' : 'setup/exercises');
      render();
    },
  });
  const showMain = () => (main.textContent = next ? `Next: ${DAY_NAMES[next]}` : plan().length ? 'Start lifting' : 'Add my own lifts');
  showMain();

  const lift = (e) => {
    const button = h('button', {
      class: 'row', 'aria-pressed': String(picked.has(e.id)), onclick: () => {
        if (!picked.delete(e.id)) picked.add(e.id);
        button.setAttribute('aria-pressed', String(picked.has(e.id)));
        showMain();
      },
    }, h('span', { class: 'name' }, e.name, h('small', null, e.rule === 'timed' ? 'Timed' : EQUIPMENT_NAMES[e.equipment])), h('span', { class: 'box' }));
    return h('li', null, button);
  };

  return h('main', { class: 'screen plan' },
    h('div', { class: 'top' },
      h('button', { class: 'back', onclick: () => go(step ? `plan/${gym}/${DAYS[step - 1]}` : 'welcome') }, step ? DAY_NAMES[DAYS[step - 1]] : 'Welcome'),
      h('span', null, `${step + 1} of ${DAYS.length}`)),
    h('h1', null, DAY_NAMES[day]),
    h('div', { class: 'scroll' },
      HINTS[day] && h('p', { class: 'hint' }, HINTS[day]),
      Object.entries(liftsAt(gym, day)).map(([muscle, lifts]) => lifts.length > 0 &&
        [h('h2', null, muscle), h('ul', { class: 'list' }, lifts.map(lift))])),
    main);
}
