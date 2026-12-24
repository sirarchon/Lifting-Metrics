// A big number with minus and plus. Hold a button to keep going. Tapping the number
// itself opens the number pad, for a first weight or a big change.
import { h } from './dom.js';

export function stepper({ kind, label, unit, value, step, onchange }) {
  const input = h('input', {
    class: 'number', type: 'text', inputmode: kind === 'weight' ? 'decimal' : 'numeric',
    'aria-label': label, placeholder: '0', autocomplete: 'off', enterkeyhint: 'done',
    onfocus: () => input.select(),
    oninput: () => {
      const text = input.value.replace(',', '.').replace(/[^\d.]/g, '');
      const typed = text === '' ? null : Number(text);
      value = typed === null || Number.isNaN(typed) ? null : kind === 'weight' ? typed : Math.round(typed);
      fit();
      onchange(value);
    },
    onkeydown: (e) => e.key === 'Enter' && input.blur(),
    onblur: () => show(),
  });
  const fit = () => (input.dataset.length = Math.min(input.value.length, 6));
  const show = () => {
    input.value = value ?? '';
    fit();
  };
  const move = (direction) => {
    const next = step(value, direction);
    if (next === value) return;
    value = next;
    show();
    onchange(value);
  };

  const button = (direction, sign, name) => {
    let timer;
    let held = false;
    const stop = () => clearTimeout(timer);
    const repeat = () => {
      held = true;
      move(direction);
      timer = setTimeout(repeat, 110);
    };
    return h('button', {
      class: `step ${sign}`, type: 'button', 'aria-label': `${name} ${label.toLowerCase()}`,
      onpointerdown: () => { held = false; stop(); timer = setTimeout(repeat, 450); },
      onpointerup: stop, onpointerleave: stop, onpointercancel: stop,
      oncontextmenu: (e) => e.preventDefault(),
      onclick: () => { stop(); if (!held) move(direction); held = false; },
    });
  };

  show();
  return h('div', { class: 'stepper' },
    button(-1, 'minus', 'Less'),
    h('div', { class: 'reading' }, input, h('span', { class: 'unit' }, unit)),
    button(1, 'plus', 'More'));
}
