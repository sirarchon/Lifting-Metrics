// Loads a new version by itself. sw.js fetches it in the background, and the app
// restarts into it once nothing would be interrupted.
import { state, saved } from './store.js';

const SAFE = ['', 'today', 'progress']; // screens with nothing half done on them
const APART = 60000; // never restart twice in a row

let ready = false;

export function startUpdates() {
  const worker = navigator.serviceWorker;
  // The first install also takes over the page, but there is no older version to replace.
  let replacing = Boolean(worker.controller);
  worker.addEventListener('controllerchange', () => {
    ready = replacing;
    replacing = true;
    restartIfReady();
  });

  const check = async () => {
    try {
      const registration = await worker.register('sw.js', { updateViaCache: 'none' });
      await registration.update();
    } catch {
      // No connection. The saved copy keeps working, and the next opening tries again.
    }
  };
  check();
  // A home screen app is often woken up instead of started again.
  document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && check());
}

const safe = () => !state.active && SAFE.includes(location.hash.slice(1)) && document.visibilityState === 'visible';

// Called after every screen change, so a new version waits for the workout to end.
export async function restartIfReady() {
  if (!ready || !safe()) return;
  await saved();
  if (!ready || !safe()) return;
  if (Date.now() - Number(sessionStorage.getItem('restarted') ?? 0) < APART) return;
  ready = false;
  sessionStorage.setItem('restarted', Date.now());
  location.reload();
}
