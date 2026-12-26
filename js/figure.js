// The parts every lift drawing is made of. A drawing is a list of [kind, path] shapes, back
// to front, for one moment of the lift. Bones keep their length, so joints bend like real ones.

export const P = (x, y) => ({ x, y });
export const mix = (a, b, t) => a + (b - a) * t;
export const between = (a, b, t) => P(mix(a.x, b.x, t), mix(a.y, b.y, t));
export const shift = (p, x, y) => P(p.x + x, p.y + y);
// From a point, in degrees: 0 is up, 90 is right, 180 is down.
export const reach = (p, deg, length) => P(p.x + Math.sin(deg * Math.PI / 180) * length, p.y - Math.cos(deg * Math.PI / 180) * length);
export const n = (v) => Math.round(v * 10) / 10;
export const BONE = { shin: 48, thigh: 48, back: 56, upper: 34, fore: 31 };

// The joint between two bones. `way` 1 or -1 picks the side it bends to.
export function joint(a, b, first, second, way) {
  const far = Math.hypot(b.x - a.x, b.y - a.y) || 0.01;
  const d = Math.min(far, first + second - 0.01);
  const along = (first ** 2 - second ** 2 + d ** 2) / (2 * d);
  const out = Math.sqrt(Math.max(0, first ** 2 - along ** 2)) * way;
  const [ux, uy] = [(b.x - a.x) / far, (b.y - a.y) / far];
  return P(a.x + ux * along - uy * out, a.y + uy * along + ux * out);
}
export const elbowOf = (shoulder, hand, way) => joint(shoulder, hand, BONE.upper, BONE.fore, way);
export const kneeOf = (hip, ankle, way) => joint(hip, ankle, BONE.thigh, BONE.shin, way);

// ---------- shapes ----------

// A rounded limb, thicker at one end.
function limb(a, ra, b, rb) {
  const angle = Math.atan2(b.y - a.y, b.x - a.x);
  const k = Math.acos(Math.max(-1, Math.min(1, (ra - rb) / (Math.hypot(b.x - a.x, b.y - a.y) || 1))));
  const at = (c, r, th) => `${n(c.x + Math.cos(th) * r)} ${n(c.y + Math.sin(th) * r)}`;
  return `M${at(a, ra, angle + k)}A${n(ra)} ${n(ra)} 0 ${k < Math.PI / 2 ? 1 : 0} 1 ${at(a, ra, angle - k)}` +
    `L${at(b, rb, angle - k)}A${n(rb)} ${n(rb)} 0 ${k > Math.PI / 2 ? 1 : 0} 1 ${at(b, rb, angle + k)}Z`;
}
// Points with a thickness at each: chain([point, radius], ...)
export const chain = (...points) => points.slice(1).map(([p, r], i) => limb(points[i][0], points[i][1], p, r)).join('');
export const dot = (c, r) => `M${n(c.x - r)} ${n(c.y)}a${n(r)} ${n(r)} 0 1 1 ${n(2 * r)} 0a${n(r)} ${n(r)} 0 1 1 ${n(-2 * r)} 0Z`;
export const box = (x, y, w, h, r = 0) => `M${n(x + r)} ${n(y)}h${w - 2 * r}q${r} 0 ${r} ${r}v${h - 2 * r}q0 ${r} ${-r} ${r}h${-(w - 2 * r)}q${-r} 0 ${-r} ${-r}v${-(h - 2 * r)}q0 ${-r} ${r} ${-r}Z`;
// A turned rectangle, `long` along the direction and `thick` across it.
export function slab(c, deg, long, thick) {
  const [a, b] = [reach(c, deg, long / 2), reach(c, deg, -long / 2)];
  const corners = [reach(a, deg + 90, thick / 2), reach(b, deg + 90, thick / 2), reach(b, deg - 90, thick / 2), reach(a, deg - 90, thick / 2)];
  return `M${corners.map((p) => `${n(p.x)} ${n(p.y)}`).join('L')}Z`;
}
export const line = (...points) => `M${points.map((p) => `${n(p.x)} ${n(p.y)}`).join('L')}`;

// A muscle lying along one side of a limb, flush with its edge. `size` is its share of the thickness.
export function muscle(a, ra, b, rb, from, to, size, way) {
  const d = Math.hypot(b.x - a.x, b.y - a.y) || 1;
  const [px, py] = [-(b.y - a.y) / d * way, (b.x - a.x) / d * way];
  const spot = (t) => { const r = mix(ra, rb, t); return [shift(between(a, b, t), px * r * (1 - size), py * r * (1 - size)), r * size]; };
  return chain(spot(from), spot((from + to) / 2), spot(to));
}

// ---------- the body from the side ----------

// `toe` is the direction the toes point: 90 for a foot flat on the floor, facing right.
export function foot(ankle, toe = 90) {
  const spot = (down, along) => reach(reach(ankle, toe + 90, down), toe, along);
  return chain([spot(3, -5), 5], [spot(2, 6), 6], [spot(4.5, 20), 3.5]);
}
export const leg = (hip, knee, ankle, toe = 90) => chain([hip, 13], [knee, 8.5]) +
  chain([knee, 8.5], [reach(between(knee, ankle, 0.3), toe, -2), 8.5], [ankle, 5]) + (toe === null ? '' : foot(ankle, toe));
export const arm = (shoulder, elbow, hand) => chain([shoulder, 8.5], [elbow, 6]) + chain([elbow, 6], [hand, 4.5]) + dot(hand, 5.5);
export const trunk = (hip, shoulder, head) => chain([hip, 13], [between(hip, shoulder, 0.4), 11.5], [between(hip, shoulder, 0.8), 15], [shoulder, 11]) +
  chain([shoulder, 7], [head, 7]) + dot(head, 14);

// Something in front of the body, with a gap around it so it stands out.
export const over = (path) => [['gap', path], ['body', path]];

// Standing on one spot. Each angle is how far that part leans forward.
export function stance({ ankle = P(142, 228), shin = 2, thigh = -2, lean = 2, nod = lean * 0.7 + 3 } = {}) {
  const knee = reach(ankle, shin, BONE.shin);
  const hip = reach(knee, thigh, BONE.thigh);
  const shoulder = reach(hip, lean, BONE.back);
  return { ankle, knee, hip, shoulder, head: reach(shoulder, nod, 27) };
}
export const farLeg = ({ hip, knee, ankle }, toe = 90) => ['far', leg(shift(hip, 9, -3), shift(knee, 9, -3), shift(ankle, 9, -3), toe)];
export const bodyOf = ({ hip, knee, ankle, shoulder, head }) => ['body', trunk(hip, shoulder, head) + leg(hip, knee, ankle)];

// Muscles by name, for a body facing right. `lean` is how far the back leans.
export const triceps = (shoulder, elbow) => ['work', muscle(shoulder, 8.5, elbow, 6, 0.2, 0.85, 0.55, 1)];
export const biceps = (shoulder, elbow) => ['work', muscle(shoulder, 8.5, elbow, 6, 0.25, 0.9, 0.6, -1)];
export const deltoid = (shoulder, elbow) => ['work', chain([shoulder, 8.5], [between(shoulder, elbow, 0.5), 6.5])];
export const forearm = (elbow, hand, way = -1) => ['work', muscle(elbow, 6, hand, 4.5, 0.08, 0.7, 0.62, way)];
export const quads = (hip, knee) => ['work', muscle(hip, 13, knee, 8.5, 0.36, 0.88, 0.62, -1)];
export const hamstrings = (hip, knee) => ['work', muscle(hip, 13, knee, 8.5, 0.38, 0.9, 0.55, 1)];
export const calves = (knee, ankle) => ['work', muscle(knee, 9.5, ankle, 6, 0.08, 0.62, 0.62, 1)];
export const glutes = (hip, lean) => ['work', chain([reach(hip, lean - 78, 4.5), 8.5], [reach(hip, lean - 125, 4.5), 8.5])];
export const chest = (hip, shoulder) => ['work', muscle(hip, 13, shoulder, 14, 0.58, 0.95, 0.5, 1)];
export const upperBack = (hip, shoulder) => ['work', muscle(hip, 13, shoulder, 14, 0.5, 0.95, 0.5, -1)];
export const lowerBack = (hip, shoulder) => ['work', muscle(hip, 13, shoulder, 14, 0.24, 0.62, 0.4, -1)];
export const abs = (hip, shoulder) => ['work', muscle(hip, 13, shoulder, 14, 0.14, 0.62, 0.5, 1)];

// ---------- the body from the front or behind ----------

// Half a torso. `y` is the height of the shoulder joints, `waist` where they rest.
export function torso(mid, y, way, waist = y) {
  const x = (v) => n(mid + way * v);
  const d = (v) => n((v > 30 ? waist : y) + v);
  return `M${x(-1)} ${d(-17)}L${x(7)} ${d(-15)}Q${x(14)} ${d(-9)} ${x(32)} ${d(-8)}Q${x(39)} ${d(-4)} ${x(36)} ${d(8)}` +
    `Q${x(33)} ${d(26)} ${x(20)} ${d(37)}Q${x(18)} ${d(44)} ${x(21)} ${d(53)}Q${x(23)} ${d(67)} ${x(12)} ${d(68)}L${x(-1)} ${d(68)}Z`;
}
export const lats = (mid, y, way, waist = y) => {
  const x = (v) => n(mid + way * v);
  return `M${x(33)} ${n(y + 11)}Q${x(18)} ${n(y + 8)} ${x(4)} ${n(y + 20)}L${x(4)} ${n(waist + 43)}Q${x(13)} ${n(waist + 41)} ${x(19.5)} ${n(waist + 35)}Q${x(30)} ${n(y + 28)} ${x(33)} ${n(y + 11)}Z`;
};
export const pecs = (mid, y, way) => {
  const x = (v) => n(mid + way * v);
  return `M${x(2.5)} ${n(y + 1)}Q${x(18)} ${n(y - 5)} ${x(30)} ${n(y + 4)}Q${x(31)} ${n(y + 21)} ${x(15)} ${n(y + 23)}Q${x(6)} ${n(y + 23)} ${x(2.5)} ${n(y + 18)}Z`;
};
export const both = (draw) => [draw(1), draw(-1)];
export const bothSides = (draw) => [...draw(1), ...draw(-1)];
export const face = (mid, y, head = y) => ['body', chain([P(mid, y - 6), 8], [P(mid, head - 29), 8]) + dot(P(mid, head - 31), 14)];
export const standingLegs = (mid, y) => both((way) => ['body', chain([P(mid + way * 11, y + 62), 11.5], [P(mid + way * 14, y + 108), 8.5], [P(mid + way * 14, y + 154), 5]) +
  chain([P(mid + way * 14, y + 156), 5.5], [P(mid + way * 20, y + 158), 5])]);
export const seatedLegs = (mid, y) => both((way) => ['body', chain([P(mid + way * 11, y + 60), 11], [P(mid + way * 25, y + 72), 10], [P(mid + way * 25, 228), 5]) +
  chain([P(mid + way * 25, 230), 5.5], [P(mid + way * 31, 232), 5])]);

// ---------- weights ----------

// A barbell is seen from its end, so it shows as one big plate behind the arm.
export const barbell = (hand, r = 29) => [['plate', dot(hand, r)], ['ring', dot(hand, r * 0.38)]];
export const barEnd = (hand) => [['gap', dot(hand, 5)], ['gear', dot(hand, 4)]];
// A dumbbell from its end, in front of the hand, or from its side.
export const dumbbell = (hand, r = 12) => [['gap', dot(hand, r + 1.5)], ['plate', dot(hand, r)], ['gear', dot(hand, 4)]];
export const longDumbbell = (hand, deg = 90) => {
  const heads = slab(reach(hand, deg, 13), deg, 9, 20) + slab(reach(hand, deg, -13), deg, 9, 20);
  return [['gap', heads], ['gear', heads + slab(hand, deg, 20, 5)]];
};

// ---------- on the screen ----------

const NS = 'http://www.w3.org/2000/svg';
const smooth = (v) => (1 - Math.cos(Math.PI * v)) / 2;

// Where a lift is after some seconds: 0 at the start, 1 at the far end.
export function moment([out, hold, back, rest], seconds) {
  const s = seconds % (out + hold + back + rest);
  if (s < out) return smooth(s / out);
  if (s < out + hold) return 1;
  if (s < out + hold + back) return 1 - smooth((s - out - hold) / back);
  return 0;
}

function mount(lift, t, view) {
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', view);
  const add = (kind, d) => {
    const path = document.createElementNS(NS, 'path');
    path.setAttribute('class', `fig-${kind}`);
    path.setAttribute('d', d);
    return svg.appendChild(path);
  };
  if (lift.floor) add('floor', 'M-40 238H340');
  const paths = lift.draw(t).map(([kind, d]) => add(kind, d));
  return { svg, to: (now) => lift.draw(now).forEach(([, d], i) => paths[i].setAttribute('d', d)) };
}

export function stillFigure(lift) {
  const { svg } = mount(lift, lift.still, lift.small);
  svg.setAttribute('class', 'figure');
  svg.setAttribute('aria-hidden', 'true');
  return svg;
}

// Moves for as long as it is on the screen, unless the phone asks for less motion.
export function movingFigure(lift, label) {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const { svg, to } = mount(lift, calm ? lift.still : 0, lift.full);
  svg.setAttribute('class', 'figure stage');
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', label);
  let start = null;
  const frame = (now) => {
    if (!svg.isConnected) return;
    start ??= now;
    to(moment(lift.time, (now - start) / 1000));
    requestAnimationFrame(frame);
  };
  if (!calm) requestAnimationFrame(frame);
  return svg;
}
