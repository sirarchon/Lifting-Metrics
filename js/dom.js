// h('button', { class: 'x', onclick: fn }, 'Text', child) builds an element.
// Text always goes in as text, never as HTML.
const SVG = 'http://www.w3.org/2000/svg';

function build(el, props, children) {
  for (const [key, value] of Object.entries(props ?? {})) {
    if (value == null || value === false) continue;
    if (key.startsWith('on')) el.addEventListener(key.slice(2), value);
    else if (key === 'value') el.value = value;
    else el.setAttribute(key, value === true ? '' : value);
  }
  el.append(...children.flat(Infinity).filter((c) => c != null && c !== false));
  return el;
}
export const h = (tag, props, ...children) => build(document.createElement(tag), props, children);
export const s = (tag, props, ...children) => build(document.createElementNS(SVG, tag), props, children);

// Text with the phone's own picker laid over it. options: [[value, name], ...]
export function pick(label, options, value, onpick, shown) {
  const select = h('select', { 'aria-label': label, onchange: () => onpick(select.value) },
    options.map(([id, name]) => h('option', { value: id }, name)));
  select.value = value;
  return h('div', { class: 'pick' }, select, shown);
}

export const go = (hash) => (location.hash = hash);
export const replace = (hash) => location.replace(`#${hash}`);
