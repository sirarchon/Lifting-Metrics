// How a lift is done: its moving drawing, the muscles and three tips.
import { h, go, replace } from '../dom.js';
import { movingFigure } from '../figure.js';
import { howTo } from '../howto.js';
import { exerciseById } from '../store.js';

export function lesson(name) {
  const { works, tips, drawing } = howTo(name);
  return [
    movingFigure(drawing, `${name}, moving`),
    h('p', { class: 'works' }, `Works ${works[0].toLowerCase()}${works.slice(1)}`),
    h('ul', { class: 'tips' }, tips.map((tip) => h('li', null, tip))),
  ];
}

// Opened from a lift while training, and leads back to it.
export function howScreen(render, id) {
  const exercise = exerciseById(id);
  if (!exercise || !howTo(exercise.name)) return replace('today');
  return h('main', { class: 'screen how' },
    h('div', { class: 'top' }, h('button', { class: 'back', onclick: () => go(`exercise/${id}`) }, 'Back')),
    h('h1', null, exercise.name),
    h('div', { class: 'scroll' }, lesson(exercise.name)));
}
