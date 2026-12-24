// The rest countdown on the exercise screen, and keeping the phone awake during it.
import { h } from './dom.js';
import { clock } from './words.js';
import { state, skipRest } from './store.js';

const FORGET = 10 * 60000; // a rest this long over is not worth showing

// Counts from a saved end time, so locking the phone or closing the app does not stop it.
export function restTimer() {
  if (!state.restUntil || Date.now() > state.restUntil + FORGET) return null;
  const time = h('b');
  const label = h('span');
  const bar = h('i');
  const button = h('button', { class: 'rest', onclick: () => { skipRest(); button.remove(); } }, time, label, h('span', { class: 'bar' }, bar));
  const show = () => {
    const left = (state.restUntil - Date.now()) / 1000;
    bar.style.transform = `scaleX(${Math.min(1, Math.max(0, left / (state.restSeconds || left)))})`;
    const text = left > 0 ? clock(Math.ceil(left)) : 'Go';
    if (time.textContent === text) return;
    time.textContent = text;
    label.textContent = left > 0 ? 'Skip rest' : 'Rest is over';
    button.setAttribute('aria-label', left > 0 ? `Rest ${text}. Skip` : 'Rest is over. Hide');
  };
  show();
  const timer = setInterval(() => (button.isConnected ? show() : clearInterval(timer)), 200);
  return button;
}

// The screen stays on while an exercise is open. It gives up ten minutes after the
// last set, so a phone left on the bench still locks. Phones that cannot do this
// carry on as normal.
let lock = null;
let wanted = false;
let asking = false;
let giveUp;

export function keepAwake(on) {
  wanted = on;
  clearTimeout(giveUp);
  if (on) {
    giveUp = setTimeout(() => keepAwake(false), FORGET);
    ask();
  } else {
    lock?.release().catch(() => {});
    lock = null;
  }
}

async function ask() {
  if (asking || !navigator.wakeLock || document.visibilityState !== 'visible' || (lock && !lock.released)) return;
  asking = true;
  try {
    const got = await navigator.wakeLock.request('screen');
    if (wanted) lock = got;
    else got.release().catch(() => {});
  } catch {
    // Low battery mode can refuse. The timer still works.
  }
  asking = false;
}
// The phone lets go of the lock whenever the app is hidden.
document.addEventListener('visibilitychange', () => wanted && ask());
