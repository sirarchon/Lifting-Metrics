// Picking the lifts for a first plan, one day at a time. Nothing is saved until the last step.
import { h, go, replace } from '../dom.js';
import { DAY_NAMES, EQUIPMENT_NAMES } from '../words.js';
import { LIFTS, liftsAt } from '../defaults.js';
import { stillFigure } from '../figure.js';
import { howTo } from '../howto.js';
import { choosePlan } from '../store.js';
import { lesson } from './how.js';

const DAYS = Object.keys(LIFTS);
export const firstStep = (gym) => `plan/${gym}/${DAYS[0]}`;

const picked = new Set(); // ids, kept while going back and forth
let begun = false;
let left = null; // where the list was when a picture was tapped: { day, top }

// With an `id` this shows that one lift, and without one the whole day.
export function planScreen(render, gym, day, id) {
  const step = DAYS.indexOf(day);
  // Reloading the page forgets the picks, so start over instead of missing a day.
  if ((step > 0 || id) && !begun) return replace(firstStep(gym));
  begun = true;
  const lift = id && Object.values(LIFTS[day]).flat().find((e) => e.id === id);
  return lift ? oneLift(lift, gym, day) : wholeDay(render, gym, day, step);
}

const toggle = (id) => { if (!picked.delete(id)) picked.add(id); };

function wholeDay(render, gym, day, step) {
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

  const row = (e) => {
    const button = h('button', {
      class: 'row', 'aria-pressed': String(picked.has(e.id)), onclick: () => {
        toggle(e.id);
        button.setAttribute('aria-pressed', String(picked.has(e.id)));
        showMain();
      },
    }, h('span', { class: 'name' }, e.name, h('small', null, EQUIPMENT_NAMES[e.equipment])), h('span', { class: 'box' }));
    const picture = h('button', {
      class: 'picture', 'aria-label': `See ${e.name}`, onclick: () => {
        left = { day, top: scroll.scrollTop };
        go(`plan/${gym}/${day}/${e.id}`);
      },
    }, stillFigure(howTo(e.name).drawing));
    return h('li', null, picture, button);
  };

  const scroll = h('div', { class: 'scroll' },
    step === 0 && h('p', { class: 'hint' }, 'Tick the lifts you do. Tap a picture to see how. You can add others later in Settings.'),
    Object.entries(liftsAt(gym, day)).map(([muscle, lifts]) => lifts.length > 0 &&
      [h('h2', null, muscle), h('ul', { class: 'list' }, lifts.map(row))]));
  // Back from a picture, the list is where it was. It has no height until it is on the screen.
  const top = left?.day === day ? left.top : 0;
  left = null;
  if (top) queueMicrotask(() => (scroll.scrollTop = top));

  return h('main', { class: 'screen plan' },
    h('div', { class: 'top' },
      h('button', { class: 'back', onclick: () => go(step ? `plan/${gym}/${DAYS[step - 1]}` : 'welcome') }, step ? DAY_NAMES[DAYS[step - 1]] : 'Welcome'),
      h('span', null, `${step + 1} of ${DAYS.length}`)),
    h('h1', null, DAY_NAMES[day]),
    scroll,
    main);
}

function oneLift(lift, gym, day) {
  const main = h('button', { onclick: () => { toggle(lift.id); showMain(); } });
  const showMain = () => {
    const on = picked.has(lift.id);
    main.className = on ? 'main added' : 'main';
    main.setAttribute('aria-pressed', String(on));
    main.textContent = on ? 'Added' : `Add to ${DAY_NAMES[day]}`;
  };
  showMain();
  return h('main', { class: 'screen how' },
    h('div', { class: 'top' },
      h('button', { class: 'back', onclick: () => go(`plan/${gym}/${day}`) }, DAY_NAMES[day]),
      h('span', null, EQUIPMENT_NAMES[lift.equipment])),
    h('h1', null, lift.name),
    h('div', { class: 'scroll' }, lesson(lift.name)),
    main);
}
