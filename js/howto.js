// What each lift works and how to do it, next to its drawing. By the same ids as LIFTS.
import { DRAWINGS } from './drawings.js';
import { idFor } from './defaults.js';

// id: [the muscles, then three short tips]
const TIPS = {
  // Push
  'bench-press': ['Chest and triceps', 'Bring the bar down to mid chest.', 'Keep your elbows partly tucked, not straight out.', 'Feet flat, shoulder blades squeezed together.'],
  'incline-bench-press': ['Upper chest and triceps', 'Bring the bar down to your upper chest.', 'Keep your forearms straight up and down.', 'Keep your back on the pad.'],
  'flat-dumbbell-press': ['Chest and triceps', 'Lower the dumbbells beside your chest.', 'Keep your wrists over your elbows.', 'Press both up together.'],
  'incline-dumbbell-press': ['Upper chest and triceps', 'Lower the dumbbells beside your upper chest.', 'Keep your wrists over your elbows.', 'Keep your back on the pad.'],
  'chest-press': ['Chest and triceps', 'Set the seat so the handles are at mid chest.', 'Keep your back on the pad as you push.', 'Let the handles come back slowly.'],
  'dips': ['Lower chest and triceps', 'Lean forward a little.', 'Go down until your upper arms are about level.', 'Keep your shoulders away from your ears.'],
  'push-ups': ['Chest and triceps', 'Keep a straight line from head to heels.', 'Bring your chest close to the floor.', 'Point your elbows back at an angle, not straight out.'],
  'lying-flies': ['Chest, seen from above', 'Keep a small bend in your elbows.', 'Open wide until you feel a stretch, no further.', 'Bring your arms together like a hug.'],
  'cable-flies': ['Chest', 'Take a small step forward from the cables.', 'Keep a small bend in your elbows.', 'Bring your hands together in front of your chest.'],
  'machine-flies': ['Chest', 'Set the seat so the handles are at chest height.', 'Keep your back on the pad.', 'Squeeze for a moment when your hands meet.'],
  'overhead-press': ['Shoulders', 'Start with the bar at your collarbone.', 'Move your head back a little to let the bar past.', "Squeeze your glutes so your back doesn't arch."],
  'shoulder-press': ['Shoulders', 'Start with the dumbbells at about ear height.', 'Press up until your arms are nearly straight.', "Don't let your lower back arch."],
  'arnold-press': ['Shoulders', 'Start with your palms facing you.', 'Turn your palms forward as you press up.', 'Turn them back on the way down.'],
  'machine-shoulder-press': ['Shoulders', 'Set the seat so the handles are at shoulder height.', 'Keep your back on the pad.', "Lower slowly, and don't let the weights rest."],
  'lateral-raises': ['Side of the shoulders', 'Lift out to the sides, up to shoulder height.', 'Keep a small bend in your elbows.', "Go light, and don't swing."],
  'cable-lateral-raises': ['Side of the shoulders', 'Stand sideways to a low cable.', 'Use the arm that is farther from the machine.', 'Lift to shoulder height, then lower slowly.'],
  'front-raises': ['Front of the shoulders', 'Lift straight in front, up to shoulder height.', "Don't lean back to help.", 'Lower slowly.'],
  'close-grip-bench-press': ['Triceps', 'Hold the bar about as wide as your shoulders.', 'Keep your elbows close to your sides.', 'Bring the bar down to your lower chest.'],
  'skull-crushers': ['Triceps', 'Bend only at your elbows. Upper arms stay still.', 'Lower the bar slowly, to just above your forehead.', 'Start light until it feels steady.'],
  'overhead-tricep-extension': ['Triceps', 'Hold one dumbbell with both hands.', 'Lower it behind your head, elbows pointing up.', "Keep your ribs down so your back doesn't arch."],
  'tricep-pushdowns': ['Triceps', 'Keep your elbows by your sides.', 'Push down until your arms are straight.', 'Let the bar come up to about chest height.'],
  'tricep-kickbacks': ['Triceps', 'Lean forward with a flat back.', 'Hold your upper arms still, level with your body.', 'Straighten your arms behind you.'],
  'bench-dips': ['Triceps', 'Keep your back close to the bench.', 'Lower until your elbows are at about a right angle.', 'Bend your knees to make it easier.'],
  // Pull
  'deadlifts': ['Glutes, hamstrings and lower back', 'Start with the bar over the middle of your feet.', 'Keep your back flat the whole way.', 'Push the floor away, and keep the bar close.'],
  'pull-ups': ['Lats, seen from behind', 'Palms facing away, a little wider than your shoulders.', 'Pull your elbows down toward your ribs.', 'Lower until your arms are straight.'],
  'chin-ups': ['Lats and biceps', 'Palms facing you, about shoulder width.', 'Pull until your chin is over the bar.', "Lower slowly, and don't swing."],
  'lat-pulldowns': ['Lats, seen from behind', 'Hold the bar a little wider than your shoulders.', 'Pull your elbows down toward your ribs.', 'Stop at your upper chest, then let it up slowly.'],
  'barbell-rows': ['Upper back and biceps', 'Lean forward with a flat back.', 'Pull the bar to your belly button.', "Keep your body still. Don't jerk the bar up."],
  'one-arm-rows': ['Upper back and lats', 'Put one hand and one knee on the bench.', 'Pull the dumbbell toward your hip.', "Keep your back flat, and don't twist."],
  'chest-supported-rows': ['Upper back', 'Keep your chest on the pad.', 'Pull your elbows back past your sides.', 'Squeeze your shoulder blades together.'],
  'seated-cable-rows': ['Upper back and biceps', 'Sit tall with your knees a little bent.', 'Pull the handle to your belly.', "Don't rock back and forth."],
  'shrugs': ['Traps, seen from behind', 'Lift your shoulders straight up toward your ears.', "Hold for a second. Don't roll them.", 'Keep your arms straight.'],
  'rear-delt-flies': ['Back of the shoulders', 'Lean forward until your back is nearly level.', 'Lift out to the sides with a small elbow bend.', "Go light, and don't swing."],
  'face-pulls': ['Back of the shoulders and upper back', 'Set the cable at about face height.', 'Pull toward your face, elbows high and wide.', 'Squeeze your shoulder blades together.'],
  'barbell-curls': ['Biceps', 'Keep your elbows by your sides.', "Don't lean back to lift the bar.", 'Lower all the way, slowly.'],
  'bicep-curls': ['Biceps', 'Palms facing up.', 'Keep your elbows by your sides.', 'Lower all the way, slowly.'],
  'hammer-curls': ['Biceps and forearms', 'Palms facing each other, thumbs up.', 'Keep your elbows by your sides.', "Don't swing the weight."],
  'incline-curls': ['Biceps', 'Lean back and let your arms hang straight down.', 'Keep your upper arms still.', 'Go lighter than for standing curls.'],
  'preacher-curls': ['Biceps', 'Keep the backs of your arms on the pad.', 'Lower slowly until your arms are nearly straight.', "Don't bounce at the bottom."],
  'concentration-curls': ['Biceps', 'Rest your elbow against your inner thigh.', 'Curl toward your shoulder.', 'Do both arms for one set.'],
  'cable-curls': ['Biceps', 'Stand a step back from a low cable.', 'Keep your elbows by your sides.', 'Let the cable pull your arms straight slowly.'],
  'reverse-curls': ['Forearms', 'Palms facing down.', 'Keep your wrists straight.', 'Go lighter than for normal curls.'],
  // Legs
  'back-squats': ['Quads and glutes', 'Rest the bar on your upper back, not your neck.', 'Sit down and back, with your chest up.', 'Keep your heels on the floor.'],
  'front-squats': ['Quads and glutes', 'Rest the bar on the front of your shoulders.', 'Keep your elbows high.', 'Stay as upright as you can.'],
  'goblet-squats': ['Quads and glutes', 'Hold one dumbbell by its top end, close to your chest.', 'Sit down between your knees with your chest up.', 'Keep your heels on the floor.'],
  'leg-press': ['Quads and glutes', 'Feet about shoulder width on the plate.', 'Lower until your hips are about to lift, no further.', 'Push up without locking your knees hard.'],
  'hack-squats': ['Quads and glutes', 'Keep your back and hips on the pad.', 'Lower until your thighs are about level.', 'Push through your whole foot.'],
  'bulgarian-split-squats': ['Quads and glutes', 'Rest your back foot on a bench.', 'Lower straight down until your back knee is near the floor.', 'Do both legs for one set.'],
  'lunges': ['Quads and glutes', 'Take a long step.', 'Lower until your back knee is near the floor.', 'Do both legs for one set.'],
  'step-ups': ['Quads and glutes', 'Put your whole foot on the box.', "Push through that foot. Don't jump off the back one.", 'Step down slowly. Do both legs for one set.'],
  'leg-extensions': ['Quads', 'Line up your knees with the hinge of the machine.', 'Straighten your legs and hold for a moment.', 'Lower slowly.'],
  'romanian-deadlifts': ['Hamstrings and glutes', 'Push your hips back with a small knee bend.', 'Keep your back flat and the weights close to your legs.', 'Stop when you feel your hamstrings stretch.'],
  'barbell-romanian-deadlifts': ['Hamstrings and glutes', 'Push your hips back with a small knee bend.', 'Keep your back flat and the bar close to your legs.', 'Stop when you feel your hamstrings stretch.'],
  'hip-thrusts': ['Glutes and hamstrings', 'Rest your upper back on the bench, and pad the bar.', 'Lift until your body is level from shoulders to knees.', 'Keep your chin tucked.'],
  'leg-curls': ['Hamstrings', 'Set the pad just above your heels.', 'Keep your hips down on the bench.', 'Lower slowly.'],
  'glute-bridges': ['Glutes and hamstrings', 'Lie down with your feet flat, close to your hips.', 'Push through your heels to lift your hips.', 'Squeeze for a second at the top.'],
  'calf-raises': ['Calves', 'Stand with the balls of your feet on the edge.', 'Let your heels drop, then rise as high as you can.', 'Hold for a second at the top.'],
  'seated-calf-raises': ['Calves', 'Set the pad just above your knees.', 'Let your heels drop, then rise as high as you can.', "Go slowly, and don't bounce."],
  'dumbbell-calf-raises': ['Calves', 'Stand with the balls of your feet on a step.', 'Let your heels drop, then rise as high as you can.', 'Hold on to something if you need balance.'],
  'leg-raises': ['Abs', 'Press your lower back into the floor.', 'Lift your legs until they point up.', "Lower slowly, and don't let your back lift."],
  'hanging-knee-raises': ['Abs', 'Hang with straight arms.', 'Bring your knees up past your hips.', "Lower slowly, and don't swing."],
  // Every day
  'dead-hangs': ['Grip and forearms, seen from behind', 'Hang with straight arms.', 'Keep your shoulders a little active, not limp.', 'Breathe, and hold as long as you can.'],
};

// Goes by the name, so a lift that was renamed to something else does not show the wrong one.
export function howTo(name) {
  const id = idFor(name);
  if (!Object.hasOwn(TIPS, id)) return null;
  const [works, ...tips] = TIPS[id];
  return { works, tips, drawing: DRAWINGS[id] };
}
