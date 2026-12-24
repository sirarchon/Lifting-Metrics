import { h, s, pick } from '../dom.js';
import { UNITS, dateText } from '../words.js';
import { measure, progressPoints, goalEstimate, dayNumber } from '../rules.js';
import { state, today, exerciseById } from '../store.js';

let chosen = null;

export function progressScreen(render) {
  const lifts = state.exercises.filter((e) => !e.removed);
  const recent = [...state.sets].sort((a, b) => b.at - a.at).find((set) => exerciseById(set.exercise));
  const lift = exerciseById(chosen) ?? exerciseById(recent?.exercise) ?? lifts[0];
  if (!lift) return h('main', { class: 'screen progress' }, h('h1', null, 'Nothing yet'));

  const kind = measure(lift);
  const unit = UNITS[kind];
  const points = progressPoints(state.sets, lift);
  const last = points.at(-1);
  const number = h('span', { class: 'big' });
  const beside = h('span', { class: 'unit' });
  const when = h('span');
  const read = ({ best, date }) => {
    number.textContent = best[kind];
    beside.textContent = kind === 'weight' ? `lb × ${best.reps}` : unit;
    when.textContent = dateText(date, today());
  };
  if (last) read(last);

  const estimate = goalEstimate({ sets: state.sets, exercise: lift, today: today() });
  const goalDate = estimate?.reached
    ? `Reached ${dateText(estimate.reached, today())}`
    : estimate?.ready ? 'Ready to try it'
    : estimate ? `Around ${dateText(estimate.date, today())}` : 'No date yet';

  const title = h('h1', null, lift.name);

  return h('main', { class: 'screen progress' },
    h('div', { class: 'top' }, h('span', null, 'Progress'), when),
    lifts.length > 1
      ? pick('Lift', lifts.map((e) => [e.id, e.name]), lift.id, (id) => { chosen = id; render(); }, title)
      : title,
    last
      ? h('p', { class: 'now' }, number, beside)
      : h('p', { class: 'now none' }, 'Nothing logged'),
    last && kind === 'weight' && h('p', { class: 'scale' }, `Chart: estimated best for ${lift.low} ${lift.low === 1 ? 'rep' : 'reps'}`),
    h('div', { class: 'plot' }, last && chart(points, lift.goal, unit, read)),
    lift.goal && h('p', { class: 'goal' }, h('span', null, `Goal ${lift.goal} ${unit}`), h('span', null, goalDate)));
}

// Round steps, so the lines behind the chart sit on numbers people use.
function ticks(low, high) {
  const rough = (high - low) / 2 || 1;
  const size = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 5, 10].map((m) => m * size).find((v) => v >= rough);
  const list = [];
  for (let v = Math.floor(low / step) * step; v < high + step; v += step) list.push(Number(v.toFixed(6)));
  // The same weight every time still needs a line above and below it.
  return list.length > 1 ? list : [list[0] - step, list[0], list[0] + step];
}

function chart(points, goal, unit, read) {
  const W = 375, H = 260;
  const box = { left: 24, right: W - 52, top: 14, bottom: H - 30 };
  const values = points.map((p) => p.value);
  if (goal) values.push(goal);
  const marks = ticks(Math.min(...values), Math.max(...values));
  const [low, high] = [marks[0], marks.at(-1)];
  const [first, end] = [dayNumber(points[0].date), dayNumber(points.at(-1).date)];
  const x = (date) => (end === first ? box.right : box.left + ((dayNumber(date) - first) / (end - first)) * (box.right - box.left));
  const y = (value) => box.bottom - ((value - low) / (high - low)) * (box.bottom - box.top);
  const at = points.map((p) => ({ ...p, x: x(p.date), y: y(p.value) }));
  const last = at.at(-1);

  const hair = s('line', { class: 'hair', y1: box.top, y2: box.bottom, x1: last.x, x2: last.x, visibility: 'hidden' });
  const dot = s('circle', { class: 'dot', r: 6, cx: last.x, cy: last.y });
  const show = (point, held) => {
    for (const [key, value] of [['x1', point.x], ['x2', point.x], ['visibility', held ? 'visible' : 'hidden']]) hair.setAttribute(key, value);
    dot.setAttribute('cx', point.x);
    dot.setAttribute('cy', point.y);
    read(point);
  };
  let index = at.length - 1;
  const follow = (event) => {
    const area = svg.getBoundingClientRect();
    const px = ((event.clientX - area.left) / area.width) * W;
    index = at.reduce((best, p, i) => (Math.abs(p.x - px) < Math.abs(at[best].x - px) ? i : best), 0);
    show(at[index], true);
  };
  const rest = () => { index = at.length - 1; show(last, false); };

  const svg = s('svg', {
    viewBox: `0 0 ${W} ${H}`, tabindex: 0, role: 'img',
    'aria-label': points.map((p) => `${p.date}: ${Math.round(p.value)} ${unit}`).join(', '),
    onpointerdown: follow, onpointermove: follow, onpointerleave: rest, onpointercancel: rest, onblur: rest,
    onkeydown: (e) => {
      const by = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
      if (!by) return;
      e.preventDefault();
      index = Math.max(0, Math.min(at.length - 1, index + by));
      show(at[index], true);
    },
  },
    marks.map((v) => [
      s('line', { class: 'grid', x1: box.left, x2: box.right, y1: y(v), y2: y(v) }),
      goal && Math.abs(y(v) - y(goal)) < 14 ? null : s('text', { x: box.right + 12, y: y(v) + 5 }, v),
    ]).flat().filter(Boolean),
    goal ? s('line', { class: 'target', x1: box.left, x2: box.right, y1: y(goal), y2: y(goal) }) : null,
    goal ? s('text', { class: 'strong', x: box.right + 12, y: y(goal) + 5 }, 'Goal') : null,
    points.length > 1 ? s('text', { x: box.left, y: H - 6 }, dateText(points[0].date, today())) : null,
    s('text', { x: last.x, y: H - 6, 'text-anchor': 'end' }, dateText(last.date, today())),
    hair,
    s('polyline', { class: 'trend', points: at.map((p) => `${p.x},${p.y}`).join(' ') }),
    dot);
  return svg;
}
