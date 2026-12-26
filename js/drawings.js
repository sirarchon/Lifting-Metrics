// A drawing for every lift in LIFTS. Each one is a function from t (0 the start, 1 the far
// end of the rep) to shapes, built from the parts in figure.js. Most are seen from the left,
// facing right. The working muscles have the kind 'work'.
import {
  P, mix, between, shift, reach, n, BONE, elbowOf, kneeOf, chain, dot, box, slab, line, muscle,
  foot, leg, arm, trunk, over, stance, farLeg, bodyOf, triceps, biceps, deltoid, forearm, quads, hamstrings, calves, glutes,
  chest, upperBack, lowerBack, abs, torso, lats, pecs, both, bothSides, face, standingLegs, seatedLegs, barbell, barEnd, dumbbell, longDumbbell,
} from './figure.js';

const DOWN_FIRST = [1.5, 0.25, 0.9, 0.5]; // seconds: there, held, back, held
const UP_FIRST = [0.9, 0.3, 1.5, 0.4];

// ---------- shared equipment ----------

const legsOf = (x1, x2, top) => box(x1, top, 9, 236 - top) + box(x2, top, 9, 236 - top) + box(x1 - 12, 232, 33, 5, 2) + box(x2 - 12, 232, 33, 5, 2);
const flatBench = (x = 60, w = 134, top = 186) => [['gear', legsOf(x + 14, x + w - 22, top + 12)], ['pad', box(x, top, w, 13, 5)]];
const inclineBench = () => [
  ['gear', chain([P(112, 172), 4], [P(112, 232), 4]) + box(172, 198, 9, 38) + box(96, 232, 33, 5, 2) + box(160, 232, 33, 5, 2)],
  ['pad', chain([P(148, 188), 6.5], [P(72, 135), 6.5]) + box(142, 187, 50, 13, 5)],
];
// A cable machine on the right: a post, and a pulley the cable leaves from.
const cableFrom = (pulley, hand, post = 250) => [
  ['frame', box(post, 10, 14, 226)],
  ['gear', dot(pulley, 7) + box(Math.min(pulley.x, post), pulley.y - 3, Math.abs(post - pulley.x) + 8, 6, 2)],
  ['cable', line(pulley, hand)],
];

// ---------- lying down ----------

const LYING = { hip: P(166, 172), shoulder: P(110, 171), head: P(83, 172), ankle: P(212, 228) };
const lyingBody = ({ hip, shoulder, head, ankle }, ribs) => {
  const knee = kneeOf(hip, ankle, -1);
  return [
    ['far', chain([shift(hip, 6, -3), 12], [shift(knee, 9, -3), 8.5], [shift(ankle, 9, -2), 5]) + foot(shift(ankle, 9, -2))],
    ['body', trunk(hip, shoulder, head) + ribs + leg(hip, knee, ankle)],
  ];
};
const FLAT_RIBS = chain([P(112, 169), 12], [P(126, 169), 14], [P(150, 171), 12]);

const lyingPress = ({ inclined = false, bar = false, tucked = false }) => (t) => {
  const pose = inclined ? { hip: P(160, 175), shoulder: P(114, 143), head: P(92, 127), ankle: P(212, 228) } : LYING;
  // The elbow swings out towards us as well, so from here the upper arm looks shorter on the way.
  const swing = mix(4, inclined ? 126 : tucked ? 108 : 117, t) * Math.PI / 180;
  const top = inclined ? P(114, 140) : P(112, 167);
  const elbow = P(top.x + BONE.upper * (tucked ? 0.95 : 0.7) * Math.sin(swing), top.y - BONE.upper * Math.cos(swing));
  const hand = shift(elbow, mix(1, tucked ? -4 : 0, t), -BONE.fore);
  const pec = inclined
    ? chain([P(113, 135), 6.5], [P(127, 143), 8.5], [P(143, 157), 6])
    : chain([P(107, 165.5), 6.5], [P(124, 163.5), 8.5], [P(146, 165.5), 6]);
  const ribs = inclined ? chain([P(116, 142), 12], [P(127, 150), 14], [P(147, 165), 12]) : FLAT_RIBS;
  const post = inclined ? box(84, 66, 10, 166, 2) + box(90, 88, 10, 6, 2) : box(88, 92, 10, 96, 2) + box(94, 112, 10, 6, 2);
  return [
    ...(bar ? [['frame', post]] : []),
    ...(inclined ? inclineBench() : flatBench()),
    ...(bar ? barbell(hand) : []),
    ...lyingBody(pose, ribs),
    ...(tucked ? [] : [['work', pec]]),
    ...over(arm(top, elbow, hand)),
    tucked ? ['work', muscle(top, 8.5, elbow, 6, 0.12, 0.9, 0.66, 1)] : triceps(top, elbow),
    ...(bar ? barEnd(hand) : dumbbell(hand)),
  ];
};

function skullCrushers(t) {
  const top = P(112, 167);
  const elbow = reach(top, -9, BONE.upper);
  const hand = reach(elbow, mix(-3, -112, t), BONE.fore);
  return [
    ...flatBench(),
    ...barbell(hand, 19),
    ...lyingBody(LYING, FLAT_RIBS),
    ...over(arm(top, elbow, hand)),
    ['work', muscle(top, 8.5, elbow, 6, 0.12, 0.9, 0.66, 1)],
    ...barEnd(hand),
  ];
}

function pushUps(t) {
  const ankle = P(240, 219);
  const tilt = mix(-70.5, -85, t); // the whole body turns around the toes
  const { knee, hip, shoulder, head } = stance({ ankle, shin: tilt, thigh: tilt, lean: tilt, nod: tilt + 8 });
  const hand = P(97, 230);
  const elbow = elbowOf(shoulder, hand, -1);
  const reaching = arm(shoulder, elbow, hand) + chain([hand, 5], [shift(hand, -10, 2), 4]);
  return [
    ['body', trunk(hip, shoulder, head) + chain([hip, 13], [knee, 8.5], [ankle, 5]) + chain([ankle, 5], [P(245, 233), 4])],
    ['work', muscle(hip, 12, shoulder, 14, 0.55, 0.95, 0.5, -1)],
    ...over(reaching),
    ['work', muscle(shoulder, 8.5, elbow, 6, 0.2, 0.85, 0.55, -1)],
  ];
}

function hipThrusts(onBench) {
  return (t) => {
    const shoulder = onBench ? P(98, 170) : P(88, 222);
    const lean = onBench ? mix(127, 92, t) : mix(92, 63, t);
    const hip = reach(shoulder, lean, BONE.back);
    const ankle = onBench ? P(204, 228) : P(188, 228);
    const knee = kneeOf(hip, ankle, -1);
    const head = onBench ? shift(shoulder, -25, mix(-12, -4, t)) : shift(shoulder, -27, 2);
    const bar = shift(hip, 0, -17);
    const hand = onBench ? shift(bar, -5, 0) : P(142, 233);
    const elbow = elbowOf(shoulder, hand, onBench ? 1 : -1);
    return [
      ...(onBench ? flatBench(44, 60, 182) : []),
      ...(onBench ? barbell(bar) : []),
      ['far', leg(shift(hip, 8, -3), shift(knee, 9, -3), shift(ankle, 9, -3))],
      ['body', trunk(hip, shoulder, head) + leg(hip, knee, ankle)],
      ['work', chain([reach(hip, lean + 90, 4.5), 8.5], [reach(hip, lean + 40, 4.5), 8.5])],
      hamstrings(hip, knee),
      ...over(arm(shoulder, elbow, hand)),
      ...(onBench ? barEnd(bar) : []),
    ];
  };
}

function legRaises(t) {
  const [shoulder, hip, head] = [P(92, 222), P(148, 224), P(65, 221)];
  const up = mix(84, 6, t);
  const knee = reach(hip, up, BONE.thigh);
  const ankle = reach(knee, up - 2, BONE.shin);
  const hand = P(150, 233);
  return [
    ['far', leg(shift(hip, 5, -2), shift(knee, 7, 3), shift(ankle, 7, 3), up - 90)],
    ['body', trunk(hip, shoulder, head) + leg(hip, knee, ankle, up - 60)],
    ['work', muscle(shoulder, 13, hip, 13, 0.34, 0.95, 0.52, -1)],
    ...over(arm(shift(shoulder, 0, 3), P(122, 231), hand)),
  ];
}

function lyingLegCurls(t) {
  const [shoulder, hip, head] = [P(88, 157), P(144, 157), P(61, 153)];
  const knee = P(192, 160);
  const bend = mix(93, -14, t);
  const ankle = reach(knee, bend, BONE.shin);
  const roller = reach(ankle, bend - 90, 12);
  return [
    ['gear', legsOf(76, 158, 182) + chain([P(192, 178), 3.5], [reach(knee, bend + 40, 26), 3.5], [roller, 3.5]) + dot(P(192, 178), 6)],
    ['pad', box(60, 171, 128, 13, 5)],
    ['far', chain([knee, 8.5], [shift(ankle, 5, -3), 5])],
    ['body', trunk(hip, shoulder, head) + leg(hip, knee, ankle, bend + 90)],
    ['work', muscle(hip, 13, knee, 8.5, 0.2, 0.9, 0.6, -1)],
    ...over(arm(shift(shoulder, 0, 2), P(74, 190), P(82, 214))),
    ['gear', dot(roller, 7)],
  ];
}

// ---------- flies, from the front or above ----------

// Arms sweeping together in front of the chest: 0 wide open, 1 hands together.
const sweep = (mid, y, way, t) => {
  const [u, f] = [mix(6, 82, t) * Math.PI / 180, mix(14, 134, t) * Math.PI / 180];
  const shoulder = P(mid + way * 30, y + 1);
  const elbow = shift(shoulder, way * BONE.upper * Math.cos(u), 5 + 9 * Math.sin(u));
  return { way, shoulder, elbow, hand: shift(elbow, way * BONE.fore * Math.cos(f), -3 + 8 * Math.sin(f)) };
};
const twoArms = (arms) => arms.flatMap(({ shoulder, elbow, hand }) => over(arm(shoulder, elbow, hand)));

function lyingFlies(t) {
  const [mid, y] = [150, 92];
  const arms = both((way) => sweep(mid, y, way, 1 - t));
  return [
    ['pad', box(128, 36, 44, 132, 7)],
    ...both((way) => ['body', chain([P(mid + way * 11, y + 60), 11], [P(mid + way * 24, y + 98), 9.5], [P(mid + way * 25, y + 116), 6.5]) + chain([P(mid + way * 25, y + 118), 6], [P(mid + way * 27, y + 130), 5])]),
    ...both((way) => ['body', torso(mid, y, way)]),
    face(mid, y),
    ...both((way) => ['work', pecs(mid, y, way)]),
    ...twoArms(arms),
    ...arms.flatMap(({ hand }) => longDumbbell(hand, 0)),
  ];
}

function cableFlies(t) {
  const [mid, y] = [150, 74];
  const arms = both((way) => sweep(mid, y, way, t));
  return [
    ['frame', box(6, 12, 12, 224) + box(282, 12, 12, 224)],
    ['gear', dot(P(22, 34), 7) + dot(P(278, 34), 7)],
    ['cable', line(P(22, 34), arms[1].hand) + line(P(278, 34), arms[0].hand)],
    ...standingLegs(mid, y),
    ...both((way) => ['body', torso(mid, y, way)]),
    face(mid, y),
    ...both((way) => ['work', pecs(mid, y, way)]),
    ...twoArms(arms),
    ...arms.flatMap(({ hand }) => barEnd(hand)),
  ];
}

const seatFront = (mid) => [['gear', box(mid - 6, 192, 12, 44) + box(mid - 24, 231, 48, 6, 3)], ['pad', box(mid - 28, 180, 56, 13, 5)]];

function machineFlies(t) {
  const [mid, y] = [150, 114];
  const arms = both((way) => sweep(mid, y, way, t));
  return [
    ['frame', box(139, 16, 22, 220)],
    ['gear', box(112, 36, 76, 8, 3)],
    ['pad', box(128, 78, 44, 100, 7)],
    ...seatFront(mid),
    ...arms.map(({ way, hand }) => ['bar', line(P(mid + way * 34, 41), P(hand.x, hand.y - 36), shift(hand, 0, 16))]),
    ...seatedLegs(mid, y),
    ...both((way) => ['body', torso(mid, y, way)]),
    face(mid, y),
    ...both((way) => ['work', pecs(mid, y, way)]),
    ...twoArms(arms),
  ];
}

// ---------- pressing up or away ----------

// Sitting upright against a pad, with a lever to push.
const SEATED = { hip: P(112, 178), shoulder: P(106, 122), head: P(109, 95), knee: P(160, 178), ankle: P(162, 226) };
const seatedSide = (extra = []) => [
  ['frame', box(68, 24, 11, 212) + box(56, 231, 60, 6, 2)],
  ...extra,
  ['gear', box(104, 200, 11, 36) + box(90, 231, 40, 6, 2)],
  ['pad', box(86, 190, 62, 12, 5) + chain([P(93, 180), 6], [P(86, 104), 6])],
  farLeg(SEATED),
  bodyOf(SEATED),
];
function chestPress(t) {
  const { hip, shoulder } = SEATED;
  const hand = P(mix(130, 168, t), mix(137, 127, t));
  const elbow = elbowOf(shoulder, hand, 1);
  return [
    ...seatedSide([['gear', box(68, 30, 66, 8, 3) + dot(P(130, 34), 7)], ['bar', line(P(130, 34), hand)]]),
    chest(hip, shoulder),
    ...over(arm(shoulder, elbow, hand)),
    triceps(shoulder, elbow),
    ...barEnd(hand),
  ];
}
function machineShoulderPress(t) {
  const { shoulder } = SEATED;
  const hand = P(mix(130, 118, t), mix(112, 61, t));
  const elbow = elbowOf(shoulder, hand, 1);
  return [
    ...seatedSide([['bar', line(P(74, mix(92, 78, t)), P(98, mix(84, 48, t)), hand)], ['gear', dot(P(74, mix(92, 78, t)), 7)]]),
    ...over(arm(shoulder, elbow, hand)),
    deltoid(shoulder, elbow),
    ...barEnd(hand),
  ];
}

const seatedFrontPress = (pose) => (t) => {
  const [mid, y] = [150, 116];
  const arms = both((way) => {
    const { elbow, hand } = pose(t);
    return { way, shoulder: P(mid + way * 30, y), elbow: P(mid + way * elbow.x, y + elbow.y), hand: P(mid + way * hand.x, y + hand.y) };
  });
  return [
    ...seatFront(mid),
    ...seatedLegs(mid, y),
    ...both((way) => ['body', torso(mid, y, way)]),
    face(mid, y),
    ...twoArms(arms),
    ...arms.map(({ shoulder, elbow }) => deltoid(shoulder, elbow)),
    ...arms.flatMap(({ hand }) => longDumbbell(hand)),
  ];
};
const pressPose = (t) => {
  const hand = P(mix(55, 27, t), mix(-21, -63, t));
  return { hand, elbow: elbowOf(P(30, 0), hand, 1) };
};
// Starts with the palms at the face, then opens out and goes up.
const arnoldPose = (t) => {
  if (t > 0.45) return pressPose((t - 0.45) / 0.55);
  const [open, u] = [pressPose(0), t / 0.45];
  return { elbow: between(P(25, 17), open.elbow, u), hand: between(P(15, -13), open.hand, u) };
};

function overheadPress(t) {
  const pose = stance({ shin: 1, thigh: -1, lean: 1, nod: 4 });
  const { shoulder } = pose;
  // The bar goes up past the face, then back over the head.
  const late = Math.max(0, (t - 0.55) / 0.45);
  const hand = P(mix(shoulder.x + 24, shoulder.x + 3, late * late * (3 - 2 * late)), mix(shoulder.y + 1, shoulder.y - 63, t));
  const elbow = elbowOf(shoulder, hand, 1);
  return [...barbell(hand, 25), farLeg(pose), bodyOf(pose), ...over(arm(shoulder, elbow, hand)), deltoid(shoulder, elbow), ...barEnd(hand)];
}

function dips(t) {
  const hand = P(150, 122);
  const lean = mix(4, 24, t);
  const shoulder = P(mix(152, 166, t), mix(59, 92, t));
  const hip = reach(shoulder, lean + 180, BONE.back);
  const head = reach(shoulder, lean * 0.7, 27);
  const knee = reach(hip, 172, BONE.thigh);
  const ankle = reach(knee, 246, BONE.shin);
  const elbow = elbowOf(shoulder, hand, 1);
  const rail = box(86, 124, 140, 8, 3);
  return [
    ['frame', box(96, 122, 9, 114) + box(206, 122, 9, 114) + box(84, 232, 33, 5, 2) + box(194, 232, 33, 5, 2)],
    ['far', chain([shift(hip, 6, -2), 12], [shift(knee, 8, -2), 8.5], [shift(ankle, 8, -3), 5])],
    ['body', trunk(hip, shoulder, head) + chain([hip, 13], [knee, 8.5], [ankle, 5], [reach(ankle, 215, 16), 4])],
    chest(hip, shoulder),
    ['gap', rail], ['gear', rail],
    ...over(arm(shoulder, elbow, hand)),
    triceps(shoulder, elbow),
  ];
}

function benchDips(t) {
  const shoulder = P(104, mix(121, 151, t));
  const hip = reach(shoulder, 167, BONE.back);
  const ankle = P(196, 226);
  const knee = kneeOf(hip, ankle, -1);
  const hand = P(98, 183);
  const elbow = elbowOf(shoulder, hand, 1);
  const heel = (a) => chain([shift(a, 2, 4), 5.5], [shift(a, 10, -14), 4]);
  return [
    ...flatBench(36, 72),
    ['far', chain([shift(hip, 6, -3), 12], [shift(knee, 8, -4), 8.5], [shift(ankle, 8, -2), 5]) + heel(shift(ankle, 8, -2))],
    ['body', trunk(hip, shoulder, reach(shoulder, 4, 27)) + leg(hip, knee, ankle, null) + heel(ankle)],
    ...over(arm(shoulder, elbow, hand)),
    ['work', muscle(shoulder, 8.5, elbow, 6, 0.12, 0.9, 0.66, 1)],
  ];
}

// ---------- shoulders and arms, standing ----------

function lateralRaises(t) {
  const [mid, y] = [150, 74];
  const arms = both((way) => raisedArm(mid, y, way, t));
  return [
    ...standingLegs(mid, y),
    ...both((way) => ['body', torso(mid, y, way)]),
    face(mid, y),
    ...twoArms(arms),
    ...arms.map(({ shoulder, way }) => ['body', dot(shift(shoulder, -way * 7, 1), 9)]),
    ...arms.map(({ shoulder, elbow }) => deltoid(shoulder, elbow)),
    ...arms.flatMap(({ hand }) => dumbbell(hand, 10)),
  ];
}
const raisedArm = (mid, y, way, t) => {
  const deg = mix(172, 91, t);
  const shoulder = P(mid + way * 30, y);
  const elbow = reach(shoulder, way * deg, BONE.upper);
  return { way, shoulder, elbow, hand: reach(elbow, way * (deg - mix(4, 7, t)), BONE.fore) };
};

function cableLateralRaises(t) {
  const [mid, y] = [150, 74];
  const working = raisedArm(mid, y, 1, t);
  const resting = { shoulder: P(mid - 30, y), elbow: P(mid - 53, y + 28), hand: P(mid - 27, y + 50) };
  return [
    ['frame', box(38, 12, 14, 224)],
    ['gear', dot(P(58, 224), 7)],
    ...standingLegs(mid, y),
    ...both((way) => ['body', torso(mid, y, way)]),
    face(mid, y),
    ...twoArms([resting, working]),
    ['body', dot(shift(working.shoulder, -7, 1), 9)],
    deltoid(working.shoulder, working.elbow),
    ['cable', line(P(58, 224), working.hand)],
    ...barEnd(working.hand),
  ];
}

function frontRaises(t) {
  const pose = stance();
  const { shoulder } = pose;
  const deg = mix(168, 88, t);
  const elbow = reach(shoulder, deg, BONE.upper);
  const hand = reach(elbow, deg - 4, BONE.fore);
  return [farLeg(pose), bodyOf(pose), ...over(arm(shoulder, elbow, hand)), deltoid(shoulder, elbow), ...dumbbell(hand, 11)];
}

function overheadExtension(t) {
  const pose = stance({ shin: 1, thigh: -1, lean: 1, nod: 8 });
  const { shoulder } = pose;
  const elbow = reach(shoulder, mix(12, 6, t), BONE.upper);
  const deg = mix(-146, 2, t);
  const hand = reach(elbow, deg, BONE.fore);
  return [
    farLeg(pose), bodyOf(pose),
    ...over(arm(shoulder, elbow, hand)),
    ['work', muscle(shoulder, 8.5, elbow, 6, 0.12, 0.9, 0.66, 1)],
    ...longDumbbell(shift(hand, 0, 6), 0),
  ];
}

function pushdowns(t) {
  const pose = stance({ ankle: P(124, 228), lean: 9 });
  const { shoulder } = pose;
  const elbow = reach(shoulder, 178, BONE.upper);
  const hand = reach(elbow, mix(56, 170, t), BONE.fore);
  return [
    ...cableFrom(P(196, 26), hand),
    farLeg(pose), bodyOf(pose),
    ...over(arm(shoulder, elbow, hand)),
    ['work', muscle(shoulder, 8.5, elbow, 6, 0.12, 0.9, 0.66, 1)],
    ...barEnd(hand),
  ];
}

function kickbacks(t) {
  const pose = stance({ ankle: P(130, 228), shin: 9, thigh: -24, lean: 66, nod: 58 });
  const { shoulder } = pose;
  const elbow = reach(shoulder, 256, BONE.upper);
  const deg = mix(180, 262, t);
  const hand = reach(elbow, deg, BONE.fore);
  return [
    farLeg(pose), bodyOf(pose),
    ...over(arm(shoulder, elbow, hand)),
    ['work', muscle(shoulder, 8.5, elbow, 6, 0.12, 0.9, 0.66, 1)],
    ...longDumbbell(hand, deg + 90),
  ];
}

// ---------- curls ----------

const biceps1 = (shoulder, elbow) => [biceps(shoulder, elbow)];
const holdsBar = (r) => (hand) => ({ back: barbell(hand, r), front: barEnd(hand) });
const holdsDumbbell = (hand) => ({ front: dumbbell(hand) });
const holdsUpright = (hand, deg) => ({ front: longDumbbell(hand, deg + 90) }); // thumbs up

const curl = ({ held, work = biceps1, pose = stance, from = 170, to = 36, upper = 178, behind = () => [] }) => (t) => {
  const body = pose();
  const { shoulder } = body;
  const elbow = reach(shoulder, upper, BONE.upper);
  const deg = mix(from, to, t);
  const hand = reach(elbow, deg, BONE.fore);
  const { back = [], front = [] } = held(hand, deg);
  return [...behind(hand), ...back, farLeg(body), bodyOf(body), ...over(arm(shoulder, elbow, hand)), ...work(shoulder, elbow, hand), ...front];
};
const seated = (hip, lean, knee, ankle, nod = lean) => () => {
  const shoulder = reach(hip, lean, BONE.back);
  return { hip, shoulder, head: reach(shoulder, nod, 27), knee, ankle };
};
const inclineCurls = curl({
  held: holdsDumbbell, from: 176, to: 44,
  pose: seated(P(122, 178), -34, P(168, 176), P(171, 226), -26),
  behind: () => [['gear', legsOf(104, 144, 200)], ['pad', box(98, 190, 62, 12, 5) + chain([P(98, 184), 6], [P(58, 125), 6])]],
});
const preacherCurls = curl({
  held: holdsBar(19), upper: 134, from: 132, to: 22,
  pose: seated(P(100, 178), 8, P(146, 184), P(146, 228)),
  behind: () => [['gear', box(94, 200, 11, 36) + box(80, 231, 40, 6, 2) + chain([P(152, 176), 4], [P(152, 232), 4]) + box(136, 231, 34, 6, 2)],
    ['pad', box(74, 190, 52, 12, 5) + chain([P(120, 152), 6], [P(158, 190), 6])]],
});
const concentrationCurls = curl({
  held: holdsDumbbell, from: 174, to: 48, upper: 176,
  pose: seated(P(104, 174), 42, P(150, 184), P(152, 228), 34),
  behind: () => flatBench(52, 84),
});

// ---------- hinges: deadlifts and rows ----------

// Hips back and forward, with straight arms and the weight close to the legs.
const hinge = ({ low, bar, first }) => (t) => {
  const down = first === 'up' ? 1 - t : t;
  const pose = stance({ shin: mix(1, low.shin, down), thigh: mix(-1, low.thigh, down), lean: mix(0, low.lean, down), nod: mix(3, low.lean * 0.8, down) });
  const { shoulder, hip, knee } = pose;
  const x = mix(shoulder.x + 6, low.x, down);
  const hand = P(x, shoulder.y + Math.sqrt(64 ** 2 - (x - shoulder.x) ** 2));
  const elbow = elbowOf(shoulder, hand, 1);
  return [
    ...(bar ? barbell(hand) : []),
    farLeg(pose), bodyOf(pose),
    hamstrings(hip, knee), glutes(hip, mix(0, low.lean, down)),
    ...(first === 'up' ? [lowerBack(hip, shoulder)] : []),
    ...over(arm(shoulder, elbow, hand)),
    ...(bar ? barEnd(hand) : dumbbell(hand)),
  ];
};

function barbellRows(t) {
  const pose = stance({ ankle: P(128, 228), shin: 8, thigh: -26, lean: 60, nod: 52 });
  const { shoulder, hip } = pose;
  const hand = P(mix(shoulder.x - 3, 146, t), mix(shoulder.y + 64, 143, t));
  const elbow = elbowOf(shoulder, hand, 1);
  return [...barbell(hand, 27), farLeg(pose), bodyOf(pose), upperBack(hip, shoulder), ...over(arm(shoulder, elbow, hand)), biceps(shoulder, elbow), ...barEnd(hand)];
}

function oneArmRows(t) {
  const [hip, shoulder] = [P(112, 142), P(167, 131)];
  const ankle = P(104, 228);
  const hand = P(mix(168, 143, t), mix(194, 151, t));
  const elbow = elbowOf(shoulder, hand, 1);
  return [
    ...flatBench(76, 138, 189),
    ['far', chain([shift(hip, 6, 0), 12], [P(124, 180), 8.5], [P(84, 183), 5]) + arm(shift(shoulder, 5, 2), P(178, 158), P(180, 185))],
    ['body', trunk(hip, shoulder, reach(shoulder, 76, 27)) + leg(hip, kneeOf(hip, ankle, -1), ankle)],
    upperBack(hip, shoulder),
    ...over(arm(shoulder, elbow, hand)),
    ...longDumbbell(hand),
  ];
}

function chestSupportedRows(t) {
  const hip = P(102, 158);
  const shoulder = reach(hip, 48, BONE.back);
  const ankle = P(52, 226);
  const knee = kneeOf(hip, ankle, -1);
  const hand = P(mix(146, 122, t), mix(shoulder.y + 63, shoulder.y + 34, t));
  const elbow = elbowOf(shoulder, hand, 1);
  const pad = (p) => reach(p, 138, 20);
  return [
    ['gear', chain([pad(between(hip, shoulder, 0.6)), 4.5], [P(150, 232), 4.5]) + box(112, 231, 72, 6, 2)],
    ['pad', chain([pad(reach(hip, 48, 4)), 6.5], [pad(reach(shoulder, 48, 4)), 6.5])],
    ['far', leg(shift(hip, 8, -2), shift(knee, 9, -3), shift(ankle, 9, -3))],
    ['body', trunk(hip, shoulder, reach(shoulder, 44, 27)) + leg(hip, knee, ankle)],
    upperBack(hip, shoulder),
    ...over(arm(shoulder, elbow, hand)),
    ...longDumbbell(hand),
  ];
}

function seatedRows(t) {
  const hip = P(98, 186);
  const lean = mix(14, -5, t);
  const shoulder = reach(hip, lean, BONE.back);
  const hand = P(mix(170, 122, t), mix(157, 163, t));
  const elbow = elbowOf(shoulder, hand, 1);
  const [knee, ankle] = [P(144, 173), P(187, 192)];
  return [
    ...cableFrom(P(236, 152), hand),
    ['gear', slab(P(204, 188), 14, 46, 6) + chain([P(198, 208), 3.5], [P(198, 234), 3.5])],
    ...flatBench(58, 92, 201),
    ['far', leg(shift(hip, 6, -3), shift(knee, 8, -4), shift(ankle, 6, -4), 14)],
    ['body', trunk(hip, shoulder, reach(shoulder, lean * 0.6 + 2, 27)) + leg(hip, knee, ankle, 14)],
    upperBack(hip, shoulder),
    ...over(arm(shoulder, elbow, hand)),
    biceps(shoulder, elbow),
    ...barEnd(hand),
  ];
}

// ---------- shoulders and back, standing ----------

function shrugs(t) {
  const [mid, waist] = [150, 76];
  const y = waist - mix(0, 10, t);
  const arms = both((way) => ({ shoulder: P(mid + way * 30, y), elbow: P(mid + way * 36, y + 33), hand: P(mid + way * 38, y + 64) }));
  const trap = (way) => {
    const x = (v) => n(mid + way * v);
    return `M${x(5)} ${n(y - 20)}Q${x(13)} ${n(y - 9)} ${x(31)} ${n(y - 8)}L${x(23)} ${n(y + 3)}Q${x(11)} ${n(y + 2)} ${x(5)} ${n(y + 14)}Z`;
  };
  return [
    ...standingLegs(mid, waist),
    ...both((way) => ['body', torso(mid, y, way, waist)]),
    face(mid, y, waist),
    ...both((way) => ['work', trap(way)]),
    ...twoArms(arms),
    ...arms.flatMap(({ hand }) => dumbbell(hand, 11)),
  ];
}

// Bent over, seen from the front, so the arms can be seen opening.
function rearDeltFlies(t) {
  const [mid, y] = [150, 122];
  const arms = both((way) => {
    const deg = mix(176, 86, t);
    const shoulder = P(mid + way * 31, y);
    const elbow = reach(shoulder, way * deg, BONE.upper);
    return { shoulder, elbow, hand: reach(elbow, way * (deg - 8), BONE.fore) };
  });
  return [
    ...both((way) => ['body', chain([P(mid + way * 12, y + 14), 12], [P(mid + way * 17, y + 60), 8.5], [P(mid + way * 16, 228), 5]) + chain([P(mid + way * 16, 230), 5.5], [P(mid + way * 22, 232), 5])]),
    ['body', chain([P(mid - 17, y - 9), 17], [P(mid + 17, y - 9), 17]) + chain([P(mid - 30, y), 9.5], [P(mid + 30, y), 9.5])],
    ...twoArms(arms),
    ...both((way) => ['work', chain([P(mid + way * 14, y - 14), 7.5], [P(mid + way * 32, y - 1), 7])]),
    ...over(dot(P(mid, y + 11), 14)),
    ...arms.flatMap(({ hand }) => dumbbell(hand, 10)),
  ];
}

function facePulls(t) {
  const pose = stance({ ankle: P(112, 228), lean: mix(1, -4, t) });
  const { shoulder, hip } = pose;
  const hand = shift(shoulder, mix(62, 21, t), mix(-8, -24, t));
  const elbow = shift(shoulder, mix(32, -9, t), mix(-2, -9, t));
  return [
    ...cableFrom(P(234, 58), hand),
    farLeg(pose), bodyOf(pose),
    upperBack(hip, shoulder),
    ...over(arm(shoulder, elbow, hand)),
    deltoid(shoulder, elbow),
    ...barEnd(hand),
  ];
}

// ---------- hanging from a bar ----------

const HIGH = 4; // the bar is above the usual picture
const rack = () => [['frame', box(40, HIGH - 4, 10, 240 - HIGH) + box(250, HIGH - 4, 10, 240 - HIGH)], ['bar', line(P(44, HIGH), P(256, HIGH))]];

// From behind, because that is where the muscle is.
const fromBehind = (y, work) => {
  const mid = 150;
  const arms = both((way) => {
    const [shoulder, hand] = [P(mid + way * 31, y), P(mid + way * 60, HIGH + 3)];
    return { shoulder, hand, elbow: elbowOf(shoulder, hand, way) };
  });
  return [
    ...rack(),
    ...both((way) => ['body', chain([P(mid + way * 11, y + 61), 11.5], [P(mid + way * 13, y + 106), 8.5], [P(mid + way * 10, y + 150), 5], [P(mid + way * 11, y + 164), 4])]),
    ...both((way) => ['body', torso(mid, y, way)]),
    face(mid, y),
    ...work(arms, mid, y),
  ];
};
const pullUps = (t) => fromBehind(mix(64, 24, t), (arms, mid, y) => [...both((way) => ['work', lats(mid, y, way)]), ...arms.map((a) => ['body', arm(a.shoulder, a.elbow, a.hand)])]);
const deadHangs = (t) => fromBehind(mix(64.5, 62.5, t), (arms) => [
  ...arms.map((a) => ['body', arm(a.shoulder, a.elbow, a.hand)]),
  ...arms.map((a) => ['work', chain([between(a.elbow, a.hand, 0.05), 5], [between(a.elbow, a.hand, 0.4), 5.5], [between(a.elbow, a.hand, 0.8), 4])]),
]);

const sideRack = () => [['frame', box(222, HIGH - 5, 10, 241 - HIGH) + box(150, HIGH - 5, 76, 9, 2) + box(204, 232, 46, 5, 2)]];
function chinUps(t) {
  const hand = P(152, HIGH);
  const shoulder = P(mix(147, 134, t), mix(68, 24, t));
  const hip = reach(shoulder, mix(181, 170, t), BONE.back);
  const knee = reach(hip, mix(176, 168, t), BONE.thigh);
  const ankle = reach(knee, 206, BONE.shin);
  const elbow = elbowOf(shoulder, hand, 1);
  return [
    ...sideRack(),
    ['far', leg(shift(hip, 7, -3), shift(knee, 9, -3), shift(ankle, 9, -3), 140)],
    ['body', trunk(hip, shoulder, reach(shoulder, mix(-2, -8, t), 27)) + leg(hip, knee, ankle, 140)],
    upperBack(hip, shoulder),
    ...over(arm(shoulder, elbow, hand)),
    biceps(shoulder, elbow),
    ...barEnd(hand),
  ];
}
function hangingKneeRaises(t) {
  const hand = P(152, HIGH);
  const shoulder = P(149, 68);
  const hip = reach(shoulder, mix(182, 172, t), BONE.back);
  const knee = reach(hip, mix(176, 72, t), BONE.thigh);
  const ankle = reach(knee, mix(186, 178, t), BONE.shin);
  const elbow = elbowOf(shoulder, hand, 1);
  return [
    ...sideRack(),
    ['far', leg(shift(hip, 7, -3), shift(knee, 7, -5), shift(ankle, 8, -5), 115)],
    ['body', trunk(hip, shoulder, reach(shoulder, 4, 27)) + leg(hip, knee, ankle, 115)],
    abs(hip, shoulder),
    ...over(arm(shoulder, elbow, hand)),
    ...barEnd(hand),
  ];
}

function latPulldowns(t) {
  const [mid, waist] = [150, 119];
  const y = waist - mix(6, 0, t); // the shoulders come up with the bar
  const bar = mix(52, 119, t);
  const arms = both((way) => {
    const [shoulder, hand] = [P(mid + way * 31, y), P(mid + way * 61, bar + 4)];
    return arm(shoulder, elbowOf(shoulder, hand, way), hand);
  });
  return [
    ['frame', box(139, 16, 22, 220)],
    ['gear', box(118, 12, 64, 8, 3)],
    ['cable', line(P(mid, 20), P(mid, bar - 11)) + line(P(mid - 9, bar), P(mid, bar - 11), P(mid + 9, bar))],
    ['far', both((way) => chain([P(mid + way * 27, 200), 8.5], [P(mid + way * 26, 229), 5]) + chain([P(mid + way * 26, 229), 5.5], [P(mid + way * 31, 231), 5])).join('')],
    ['bar', line(P(mid - 80, bar + 13), P(mid - 46, bar), P(mid + 46, bar), P(mid + 80, bar + 13))],
    ['gear', box(144, 196, 12, 40) + box(126, 231, 48, 6, 3)],
    ['pad', box(118, 185, 64, 13, 5)],
    ...both((way) => ['body', torso(mid, y, way, waist)]),
    face(mid, y, waist),
    ...both((way) => ['work', lats(mid, y, way, waist)]),
    ...arms.map((d) => ['body', d]),
  ];
}

// ---------- squats and other leg lifts ----------

const armsDown = (shoulder) => {
  const elbow = reach(shoulder, 179, BONE.upper);
  const hand = reach(elbow, 176, BONE.fore);
  return [...over(arm(shoulder, elbow, hand)), ...longDumbbell(hand)];
};

function gobletSquats(t) {
  const pose = stance({ shin: mix(2, 35, t), thigh: mix(-3, -94, t), lean: mix(3, 24, t), nod: mix(5, 17, t) });
  const { shoulder, hip, knee } = pose;
  const bell = shift(shoulder, mix(29, 31, t), mix(19, 14, t));
  const hand = shift(bell, -5, -8);
  const heads = box(bell.x - 12, bell.y - 20, 24, 13, 4) + box(bell.x - 12, bell.y + 9, 24, 13, 4);
  return [
    farLeg(pose), bodyOf(pose), quads(hip, knee), glutes(hip, mix(3, 24, t)),
    ['gear', box(bell.x - 4, bell.y - 12, 8, 26)], ['gap', heads], ['gear', heads],
    ...over(arm(shoulder, elbowOf(shoulder, hand, 1), hand)),
  ];
}

const barSquat = (front) => (t) => {
  const lean = mix(3, front ? 24 : 40, t);
  const pose = stance({ ankle: P(138, 228), shin: mix(2, front ? 36 : 31, t), thigh: mix(-3, -92, t), lean, nod: lean * 0.45 + 3 });
  const { shoulder, hip, knee } = pose;
  const bar = front ? reach(shoulder, lean + 76, 17) : reach(shoulder, lean - 62, 14);
  const elbow = front ? shift(shoulder, 32, mix(4, 7, t)) : shift(shoulder, mix(-3, -13, t), 31);
  return [
    ...barbell(bar), farLeg(pose), bodyOf(pose), quads(hip, knee), glutes(hip, lean),
    ...over(arm(shoulder, elbow, bar)), ...barEnd(bar),
  ];
};

function legPress(t) {
  const hip = P(122, 196);
  const shoulder = reach(hip, -52, BONE.back);
  const ankle = reach(hip, 48, mix(93, 52, t));
  const knee = kneeOf(hip, ankle, -1);
  const plate = reach(ankle, 48, 12);
  return [
    ['frame', chain([P(140, 232), 4.5], [P(262, 122), 4.5]) + chain([P(258, 126), 4.5], [P(258, 234), 4.5]) + box(60, 230, 206, 7, 2)],
    ...barbell(reach(plate, 48, 25), 24),
    ['gear', slab(reach(plate, 48, 12), 48, 26, 8) + slab(plate, -42, 66, 8) + chain([P(96, 210), 4], [P(96, 232), 4])],
    ['pad', chain([P(142, 214), 6], [P(114, 218), 6], [P(62, 176), 6])],
    ['far', leg(shift(hip, 6, -4), shift(knee, 7, -5), shift(ankle, 5, -5), -42)],
    ['body', trunk(hip, shoulder, reach(shoulder, -34, 27)) + leg(hip, knee, ankle, -42)],
    quads(hip, knee),
    ['work', chain([reach(hip, 170, 4.5), 8.5], [reach(hip, 120, 4.5), 8.5])],
    ...over(arm(shoulder, P(92, 192), P(122, 207))),
  ];
}

function hackSquats(t) {
  const rail = -27; // the back slides along a leaning track
  const hip = reach(P(140, 138), rail + 180, mix(0, 46, t));
  const shoulder = reach(hip, rail, BONE.back);
  const ankle = P(182, 220);
  const knee = kneeOf(hip, ankle, -1);
  const back = (p) => reach(p, rail - 90, 19);
  const hand = reach(shoulder, 62, 20);
  return [
    ['frame', chain([reach(back(P(140, 138)), rail, 96), 4.5], [reach(back(P(140, 138)), rail + 180, 104), 4.5]) + box(60, 231, 170, 6, 2)],
    ...barbell(reach(back(shoulder), rail - 90, 14), 20),
    ['pad', chain([back(reach(hip, rail + 180, 8)), 6], [back(reach(shoulder, rail, 14)), 6]) + chain([back(shoulder), 5], [reach(shoulder, rail, 17), 5], [reach(reach(shoulder, rail, 17), rail + 90, 10), 5])],
    ['gear', slab(P(194, 232), 90, 60, 8)],
    ['far', leg(shift(hip, 8, -3), shift(knee, 8, -3), shift(ankle, 9, -2))],
    ['body', trunk(hip, shoulder, reach(shoulder, rail + 14, 27)) + leg(hip, knee, ankle)],
    quads(hip, knee), glutes(hip, rail),
    ...over(arm(shoulder, elbowOf(shoulder, hand, 1), hand)),
  ];
}

// One foot forward and one back. The back leg is the pale one.
const split = ({ front, rear, top, low, lean, behind = [], toe = 130 }) => (t) => {
  const hip = between(top, low, t);
  const tilt = mix(2, lean, t);
  const shoulder = reach(hip, tilt, BONE.back);
  const knee = kneeOf(hip, front, -1);
  const back = shift(hip, 2, -1);
  return [
    ...behind,
    ['far', leg(back, kneeOf(back, rear, -1), rear, toe)],
    ['body', trunk(hip, shoulder, reach(shoulder, tilt * 0.7 + 3, 27)) + leg(hip, knee, front)],
    quads(hip, knee), glutes(hip, tilt),
    ...armsDown(shoulder),
  ];
};
const lunges = split({ front: P(188, 228), rear: P(94, 217), top: P(142, 146), low: P(140, 181), lean: 6 });
const splitSquats = split({ front: P(176, 228), rear: P(82, 178), top: P(160, 137), low: P(134, 180), lean: 16, toe: 205, behind: flatBench(44, 62, 188) });

function stepUps(t) {
  const box1 = P(176, 188);
  const hip = P(mix(130, 170, t), mix(134, 94, t));
  const lean = mix(16, 3, Math.max(0, t * 1.4 - 0.4));
  const shoulder = reach(hip, lean, BONE.back);
  const knee = kneeOf(hip, box1, -1);
  const rear = P(mix(124, 156, t), mix(226, 182, t));
  return [
    ['gear', box(146, 196, 66, 40, 3)],
    ['far', leg(hip, kneeOf(hip, rear, -1), rear, mix(95, 120, t))],
    ['body', trunk(hip, shoulder, reach(shoulder, lean * 0.7 + 3, 27)) + leg(hip, knee, box1)],
    quads(hip, knee), glutes(hip, lean),
    ...armsDown(shoulder),
  ];
}

function legExtensions(t) {
  const hip = P(104, 172);
  const shoulder = reach(hip, -12, BONE.back);
  const knee = P(152, 172);
  const deg = mix(188, 98, t);
  const ankle = reach(knee, deg, BONE.shin);
  const roller = reach(ankle, deg - 90, 12);
  return [
    ['frame', box(72, 60, 11, 176)],
    ['gear', legsOf(90, 132, 196) + chain([knee, 3.5], [roller, 3.5])],
    ['pad', box(82, 185, 66, 12, 5) + chain([P(84, 178), 6], [P(70, 108), 6])],
    ['far', chain([shift(hip, 6, -3), 12], [shift(knee, 7, -4), 8.5])],
    ['body', trunk(hip, shoulder, reach(shoulder, -4, 27)) + leg(hip, knee, ankle, deg - 90)],
    ['work', muscle(hip, 13, knee, 8.5, 0.3, 0.92, 0.66, -1)],
    ...over(arm(shoulder, P(98, 152), P(116, 180))),
    ['gear', dot(roller, 7)],
  ];
}

// ---------- calves ----------

// The ball of the foot stays put while the heel drops and rises.
const tiptoe = (ball, t) => {
  const ankle = reach(ball, mix(-98, -40, t), 19);
  const step = (dx, dy) => chain([shift(ankle, dx, dy), 5.5], [shift(ball, dx, dy), 5.5], [shift(ball, dx + 9, dy + 1), 4]) + chain([shift(ankle, dx, dy), 5.5], [shift(ankle, dx - 5, dy + 4), 5]);
  return { ankle, near: step(0, 0), far: step(9, -3) };
};
const calfRaises = (machine) => (t) => {
  const { ankle, near, far } = tiptoe(P(160, 213), t);
  const pose = stance({ ankle, shin: 1, thigh: -1, lean: 1 });
  const { shoulder, hip, knee, head } = pose;
  const hand = shift(shoulder, 24, 2);
  const pad = shift(shoulder, 0, -13);
  return [
    ...(machine ? [['frame', box(52, 40, 11, 196) + box(40, 231, 130, 6, 2)], ['bar', line(P(58, 62), pad)], ['gear', dot(P(58, 62), 7)]] : []),
    ['gear', box(150, 219, 44, 17, 3)],
    ['far', leg(shift(hip, 9, -3), shift(knee, 9, -3), shift(ankle, 9, -3), null) + far],
    ['body', trunk(hip, shoulder, head) + leg(hip, knee, ankle, null) + near],
    calves(knee, ankle),
    ...(machine
      ? [...over(arm(shoulder, elbowOf(shoulder, hand, 1), hand)), ['gap', chain([shift(pad, -8, 0), 5.5], [shift(pad, 10, 1), 5.5])], ['pad', chain([shift(pad, -8, 0), 5.5], [shift(pad, 10, 1), 5.5])]]
      : armsDown(shoulder)),
  ];
};

function seatedCalfRaises(t) {
  const { ankle, near, far } = tiptoe(P(164, 213), t);
  const hip = P(98, 176);
  const knee = kneeOf(hip, ankle, -1);
  const shoulder = reach(hip, 2, BONE.back);
  const pad = shift(knee, -8, -16);
  const hand = shift(pad, 4, -7);
  return [
    ['frame', box(214, 120, 11, 116) + box(150, 231, 90, 6, 2)],
    ['bar', line(P(219, 150), shift(pad, 4, 0))],
    ...barbell(P(190, mix(pad.y, 150, 0.6)), 17),
    ['gear', box(90, 200, 11, 36) + box(76, 231, 40, 6, 2) + box(154, 219, 40, 17, 3)],
    ['pad', box(70, 188, 58, 12, 5)],
    ['far', leg(shift(hip, 7, -3), shift(knee, 8, -3), shift(ankle, 9, -3), null) + far],
    ['body', trunk(hip, shoulder, reach(shoulder, 4, 27)) + leg(hip, knee, ankle, null) + near],
    calves(knee, ankle),
    ['gap', box(pad.x - 14, pad.y - 5, 30, 10, 4)], ['pad', box(pad.x - 14, pad.y - 5, 30, 10, 4)],
    ...over(arm(shoulder, elbowOf(shoulder, hand, 1), hand)),
  ];
}

// ---------- the list ----------

// time: seconds out, held, back and held. full: the part of the picture shown when it is big.
// small and still: a closer crop, and the moment to show, for lists.
const lift = (draw, more = {}) => ({ draw, time: UP_FIRST, full: '30 4 240 240', small: '34 10 230 230', still: 0.6, floor: true, ...more });
const LOW = { time: DOWN_FIRST, full: '30 60 240 184', small: '46 72 172 172', still: 0.3 };
const INCLINE = { time: DOWN_FIRST, full: '30 40 240 204', small: '40 44 196 196', still: 0.3 };
const STANDING = { full: '44 26 218 218', small: '58 26 170 170' };
const SQUAT = { time: DOWN_FIRST, full: '32 26 218 218', small: '46 56 184 184', still: 0.85 };
const FRONT = { full: '38 18 224 224', small: '40 20 220 220', still: 0.75 };
const HANG = { full: '14 -28 272 272', small: '40 -26 220 220', still: 0.75 };
const CALF = { full: '26 -6 246 246', small: '66 102 138 138', still: 1, time: [0.8, 0.4, 1.2, 0.3] };

export const DRAWINGS = {
  'bench-press': lift(lyingPress({ bar: true }), LOW),
  'incline-bench-press': lift(lyingPress({ inclined: true, bar: true }), INCLINE),
  'flat-dumbbell-press': lift(lyingPress({}), LOW),
  'incline-dumbbell-press': lift(lyingPress({ inclined: true }), INCLINE),
  'chest-press': lift(chestPress, { full: '36 16 228 228', small: '52 24 180 180' }),
  'dips': lift(dips, { time: DOWN_FIRST, full: '34 10 234 234', small: '56 26 196 196', still: 0.8 }),
  'push-ups': lift(pushUps, { time: DOWN_FIRST, full: '40 100 230 144', small: '42 58 208 208', still: 0.45 }),
  'lying-flies': lift(lyingFlies, { time: DOWN_FIRST, full: '30 26 240 204', small: '36 22 228 228', still: 0.8, floor: false }),
  'cable-flies': lift(cableFlies, { full: '0 8 300 236', small: '44 22 212 212', still: 0.35 }),
  'machine-flies': lift(machineFlies, { full: '34 10 232 232', small: '40 14 220 220', still: 0.35 }),
  'overhead-press': lift(overheadPress, { full: '14 -18 262 262', small: '44 -14 200 200', still: 0.75 }),
  'shoulder-press': lift(seatedFrontPress(pressPose), { full: '34 14 232 230', small: '62 20 176 176', still: 0.4 }),
  'arnold-press': lift(seatedFrontPress(arnoldPose), { full: '34 14 232 230', small: '62 20 176 176', still: 0.1 }),
  'machine-shoulder-press': lift(machineShoulderPress, { full: '36 16 228 228', small: '46 24 190 190' }),
  'lateral-raises': lift(lateralRaises, FRONT),
  'cable-lateral-raises': lift(cableLateralRaises, { ...FRONT, full: '28 10 234 234', small: '32 14 228 228' }),
  'front-raises': lift(frontRaises, STANDING),
  'close-grip-bench-press': lift(lyingPress({ bar: true, tucked: true }), { ...LOW, still: 0.45 }),
  'skull-crushers': lift(skullCrushers, { ...LOW, still: 0.8 }),
  'overhead-tricep-extension': lift(overheadExtension, { full: '14 -18 262 262', small: '50 -12 190 190', still: 0.15 }),
  'tricep-pushdowns': lift(pushdowns, { full: '32 8 236 236', small: '66 6 196 196', still: 0.7 }),
  'tricep-kickbacks': lift(kickbacks, { full: '32 60 236 184', small: '50 66 176 176', still: 0.7 }),
  'bench-dips': lift(benchDips, { time: DOWN_FIRST, full: '22 62 230 182', small: '30 62 184 184', still: 0.7 }),

  'deadlifts': lift(hinge({ low: { shin: 14, thigh: -70, lean: 66, x: 152 }, bar: true, first: 'up' }), { full: '40 26 218 218', small: '56 62 180 180', still: 0.25, time: [1.1, 0.4, 1.3, 0.5] }),
  'pull-ups': lift(pullUps, HANG),
  'chin-ups': lift(chinUps, { ...HANG, small: '46 -24 200 200' }),
  'lat-pulldowns': lift(latPulldowns, { small: '54 36 192 192' }),
  'barbell-rows': lift(barbellRows, { full: '40 60 220 184', small: '60 62 176 176' }),
  'one-arm-rows': lift(oneArmRows, { full: '40 66 220 178', small: '60 66 176 176' }),
  'chest-supported-rows': lift(chestSupportedRows, { full: '16 58 220 186', small: '30 58 184 184' }),
  'seated-cable-rows': lift(seatedRows, { full: '40 78 226 166', small: '54 70 176 176' }),
  'shrugs': lift(shrugs, { ...FRONT, small: '68 12 164 164' }),
  'rear-delt-flies': lift(rearDeltFlies, { full: '38 74 224 168', small: '40 62 220 220', still: 0.8 }),
  'face-pulls': lift(facePulls, { full: '32 8 236 236', small: '56 14 208 208' }),
  'barbell-curls': lift(curl({ held: holdsBar(22) }), STANDING),
  'bicep-curls': lift(curl({ held: holdsDumbbell }), STANDING),
  'hammer-curls': lift(curl({ held: holdsUpright, work: (s, e, h) => [biceps(s, e), forearm(e, h)] }), STANDING),
  'incline-curls': lift(inclineCurls, { full: '34 66 220 178', small: '44 70 172 172' }),
  'preacher-curls': lift(preacherCurls, { full: '44 70 200 174', small: '54 70 170 170' }),
  'concentration-curls': lift(concentrationCurls, { full: '34 76 220 168', small: '54 74 170 170' }),
  'cable-curls': lift(curl({ held: (hand) => ({ front: barEnd(hand) }), pose: () => stance({ ankle: P(120, 228) }), behind: (hand) => cableFrom(P(226, 222), hand) }), { full: '32 8 236 236', small: '56 24 208 208' }),
  'reverse-curls': lift(curl({ held: holdsDumbbell, to: 44, work: (s, e, h) => [forearm(e, h)] }), STANDING),

  'back-squats': lift(barSquat(false), SQUAT),
  'front-squats': lift(barSquat(true), SQUAT),
  'goblet-squats': lift(gobletSquats, { ...SQUAT, small: '58 64 178 178' }),
  'leg-press': lift(legPress, { time: DOWN_FIRST, full: '36 72 232 172', small: '40 62 180 180', still: 0.6 }),
  'hack-squats': lift(hackSquats, { time: DOWN_FIRST, full: '34 26 218 218', small: '46 48 192 192', still: 0.7 }),
  'bulgarian-split-squats': lift(splitSquats, { ...SQUAT, still: 0.8 }),
  'lunges': lift(lunges, SQUAT),
  'step-ups': lift(stepUps, { time: [1.1, 0.3, 1.3, 0.4], full: '14 -16 260 260', small: '48 26 216 216', still: 0.15 }),
  'leg-extensions': lift(legExtensions, { full: '46 58 184 186', small: '52 62 178 178', still: 0.8 }),
  'romanian-deadlifts': lift(hinge({ low: { shin: 5, thigh: -26, lean: 72, x: 164 } }), { ...SQUAT, small: '56 62 180 180', still: 0.7 }),
  'barbell-romanian-deadlifts': lift(hinge({ low: { shin: 5, thigh: -26, lean: 72, x: 164 }, bar: true }), { ...SQUAT, small: '56 62 180 180', still: 0.7 }),
  'hip-thrusts': lift(hipThrusts(true), { full: '36 96 214 148', small: '60 84 160 160', still: 0.9 }),
  'leg-curls': lift(lyingLegCurls, { full: '36 90 220 154', small: '42 60 206 206', still: 0.6 }),
  'glute-bridges': lift(hipThrusts(false), { full: '40 120 190 124', small: '46 84 160 160', still: 0.95 }),
  'calf-raises': lift(calfRaises(true), CALF),
  'seated-calf-raises': lift(seatedCalfRaises, { ...CALF, full: '42 60 200 184', small: '56 64 178 178' }),
  'dumbbell-calf-raises': lift(calfRaises(false), CALF),
  'leg-raises': lift(legRaises, { full: '40 100 230 144', small: '46 82 166 166', still: 0.75 }),
  'hanging-knee-raises': lift(hangingKneeRaises, { ...HANG, small: '46 -10 200 200', still: 0.9 }),

  'dead-hangs': lift(deadHangs, { ...HANG, still: 0, time: [2, 0.2, 2, 0.2] }),
};
