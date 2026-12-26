// The pieces that forms are made of, shared by Settings, Food and Welcome.
import { h, go } from './dom.js';

// `back` is where the arrow leads. Saving goes there too unless `next` says otherwise.
export function form(title, fields, onsave, ready = () => true, [back, backName] = ['setup', 'Settings'], next = back) {
  let done = false; // a double tap saves once
  const main = h('button', {
    class: 'main', onclick: () => {
      if (done || !ready()) return;
      done = true;
      onsave();
      go(next);
    },
  }, 'Save');
  const check = () => (main.disabled = !ready());
  check();
  return h('main', { class: 'screen form', oninput: check, onclick: check },
    h('div', { class: 'top' }, h('button', { class: 'back', onclick: () => go(back) }, backName)),
    h('h1', null, title),
    h('div', { class: 'scroll' }, fields),
    main);
}
export const field = (label, control) => h('div', { class: 'field' }, h('span', { class: 'label' }, label), control);

export const textField = (label, value, oninput) =>
  h('label', { class: 'field' }, h('span', { class: 'label' }, label),
    h('input', { class: 'line', type: 'text', value, autocomplete: 'off', oninput: (e) => oninput(e.target.value) }));

export const numberField = (label, unit, value, oninput, placeholder = 'None') =>
  h('label', { class: 'field across' }, h('span', { class: 'label' }, label),
    h('span', { class: 'amount' },
      h('input', { type: 'text', inputmode: 'decimal', value: value ?? '', placeholder, autocomplete: 'off', oninput: (e) => oninput(e.target.value) }),
      h('span', { class: 'unit' }, unit)));

// Words side by side, with the ones picked underlined. options: [[value, name], ...]
export function choice(label, options, isOn, pick) {
  const buttons = options.map(([value, name]) =>
    h('button', { onclick: () => { pick(value); mark(); } }, name));
  const mark = () => options.forEach(([value], i) => {
    buttons[i].className = isOn(value) ? 'on' : '';
    buttons[i].setAttribute('aria-pressed', String(isOn(value)));
  });
  mark();
  return field(label, h('div', { class: 'choice', role: 'group', 'aria-label': label }, buttons));
}
