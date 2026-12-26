// What a new phone shows first, and how to get onto the home screen.
import { h, s, go } from '../dom.js';
import { choice } from '../form.js';
import { backUp, backupFile } from '../export.js';
import { state, today, restore, choosePlan } from '../store.js';
import { LIFTS } from '../defaults.js';
import { planScreen, firstStep } from './plan.js';

// iPhones keep Safari and the home screen app apart, and Safari can clear what a site
// saved after a week without a visit. Only iPhones and iPads say whether they are `standalone`.
export const inSafari = () => navigator.standalone === false;

let staying = false; // chose to carry on in Safari
let gym = null;
let wrong = false; // the file picked was not a backup

// These come from the address while a plan is being made: #plan/home/push, or
// #plan/home/push/dips to look at one lift.
export function welcomeScreen(render, at, day, id) {
  if (inSafari() && !staying) return installScreen(render);
  if (at in state.gyms && day in LIFTS) return planScreen(render, at, day, id);
  const file = backupFile(async (data) => {
    wrong = !data;
    if (data) await restore(data);
    render();
  });

  return h('main', { class: 'screen welcome' },
    h('h1', null, 'Welcome'),
    h('div', { class: 'scroll' },
      h('p', null, 'This picks your workout each day, remembers every set, and says when to add weight.'),
      choice('Where do you lift?', Object.entries(state.gyms).map(([id, { name }]) => [id, name]), (id) => id === (gym ?? state.gym), (id) => (gym = id)),
      h('ul', { class: 'list apart' },
        h('li', null, h('button', { class: 'row', onclick: () => { choosePlan(gym ?? state.gym); go('today'); render(); } },
          h('span', { class: 'name' }, 'Use the ready-made plan', h('small', null, 'Push, pull and legs days')))),
        h('li', null, h('button', { class: 'row', onclick: () => file.click() },
          h('span', { class: 'name' }, 'Import a backup', h('small', null, wrong ? 'That file is not a backup' : 'From Safari or another phone'))))),
      file),
    h('button', { class: 'main', onclick: () => go(firstStep(gym ?? state.gym)) }, 'Make my own plan'));
}

const share = () => s('svg', { class: 'share', viewBox: '0 0 24 28', 'aria-hidden': 'true' },
  s('path', { d: 'M8 10H4v15h16V10h-4M12 18V3M7 7.500l5-5 5 5' }));
const steps = (...items) => h('ol', { class: 'steps' }, items.map((item) => h('li', null, h('div', null, item))));

function installScreen(render) {
  return h('main', { class: 'screen welcome' },
    h('h1', null, 'First, add this to your home screen'),
    h('div', { class: 'scroll' },
      h('p', null, 'It opens like an app and keeps your workouts there. Safari can lose them.'),
      steps(
        ['Tap Share ', share(), h('small', null, 'No Share button? Tap the three dots first.')],
        ['Tap Add to Home Screen', h('small', null, 'You may need to scroll down.')],
        'Open Lifting from your home screen'),
      h('button', { class: 'text', onclick: () => { staying = true; render(); } }, 'Stay in Safari for now')));
}

// For a plan and workouts already in Safari.
export function moveScreen(render) {
  const saved = state.lastBackup === today();
  return h('main', { class: 'screen welcome' },
    h('div', { class: 'top' }, h('button', { class: 'back', onclick: () => go('today') }, 'Today')),
    h('h1', null, 'Move to your home screen'),
    h('div', { class: 'scroll' },
      h('p', null, 'Safari can lose your plan and workouts. The home screen app keeps them.'),
      steps(
        [h('button', { class: 'text', onclick: async () => { if (await backUp()) render(); } }, saved ? 'Save it again' : 'Save a backup'),
          h('small', null, saved ? 'Saved today.' : 'Pick Save to Files.')],
        ['Tap Share ', share(), ', then Add to Home Screen'],
        ['Open Lifting there and tap Import a backup', h('small', null, 'Pick the file you saved.')])));
}
