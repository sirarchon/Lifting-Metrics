import { h } from './dom.js';
import { load, onSaveError, closeOldWorkout, today, isNew } from './store.js';
import { todayScreen } from './screens/today.js';
import { exerciseScreen } from './screens/exercise.js';
import { progressScreen } from './screens/progress.js';
import { keepAwake } from './rest.js';
import { foodScreen } from './screens/food.js';
import { historyScreen } from './screens/history.js';
import { finishedScreen } from './screens/finished.js';
import { howScreen } from './screens/how.js';
import { setupScreen } from './screens/setup.js';
import { welcomeScreen, moveScreen } from './screens/welcome.js';
import { startUpdates, restartIfReady } from './update.js';

const SCREENS = { today: todayScreen, exercise: exerciseScreen, how: howScreen, progress: progressScreen, history: historyScreen, finished: finishedScreen, food: foodScreen, setup: setupScreen, move: moveScreen };
const TABS = [['today', 'Today'], ['food', 'Food'], ['progress', 'Progress'], ['history', 'History'], ['setup', 'Settings']];
const FULL = ['exercise', 'how', 'finished', 'move']; // screens without tabs
const app = document.getElementById('app');
const notice = h('div', { class: 'notice', role: 'alert', hidden: true });
let shownDate = today();
let shownHash = null;

function render({ moved = false } = {}) {
  const [name, ...rest] = location.hash.slice(1).split('/');
  const screen = isNew() ? welcomeScreen : SCREENS[name] ?? todayScreen;
  const scrolled = app.querySelector('.scroll')?.scrollTop ?? 0;
  const same = shownHash === location.hash;
  const el = screen(render, ...rest.map(decodeURIComponent));
  if (!el) return; // the screen sent us somewhere else
  if (moved || !same) el.classList.add('enter');
  app.replaceChildren(...[notice, el, !isNew() && !FULL.includes(name) && h('nav', null, TABS.map(([id, label]) =>
    h('a', { href: `#${id}`, 'aria-current': (SCREENS[name] ? name : 'today') === id ? 'page' : null }, label)))].filter(Boolean));
  if (same) app.querySelector('.scroll')?.scrollTo(0, scrolled);
  keepAwake(name === 'exercise' || name === 'how');
  shownHash = location.hash;
  shownDate = today();
  restartIfReady();
}

onSaveError((error) => {
  notice.hidden = !error;
  notice.textContent = error ? 'Not saved. Export a backup in Settings.' : '';
});

window.addEventListener('hashchange', () => render());
document.addEventListener('visibilitychange', () => {
  // Reopened on a later day: show the right workout.
  if (document.visibilityState === 'visible' && (closeOldWorkout() || shownDate !== today())) render();
});

try {
  await load();
  render();
} catch (error) {
  console.error(error);
  app.replaceChildren(h('p', { class: 'broken' }, 'Saved workouts could not be opened. Close the app and open it again.'));
}

const local = ['localhost', '127.0.0.1'].includes(location.hostname);
if ('serviceWorker' in navigator && (!local || location.search.includes('offline'))) {
  startUpdates();
}
