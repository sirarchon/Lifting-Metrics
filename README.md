# Lifting

A personal workout tracker for the iPhone home screen. It knows the day in a push, pull, legs, rest cycle, fills in every set, times your rest, and says when to add weight. It also counts calories and protein.

Plain web files. No build step and nothing to install except Node, which runs the local server and the tests.

| Command | What it does |
| --- | --- |
| `npm start` | Runs the app at http://localhost:5173 |
| `npm test` | Tests the rules, wording, food sums and estimates, backup and offline list |
| `npm run stamp` | Updates `sw.js`. **Run it before publishing any change**, or phones keep the old version. The tests fail if it was forgotten |

## Put it on the phone

1. Push this folder to a GitHub repository. Free GitHub Pages needs it to be public. No workouts or keys are in the code.
2. In the repository: Settings, Pages, Deploy from a branch, `main`, `/ (root)`.
3. Open the address in Safari on the iPhone, then Share, Add to Home Screen.
4. Always open it from the home screen. Safari and the home screen app keep separate data.

Workouts and food live only on the phone, so export a backup from Settings now and then. Today shows a reminder after two weeks without one.

## How the rules read the design doc

The rules are in `js/rules.js` and starting values in `js/defaults.js`. Where the doc left room:

- **One more rep** means one more on each set, up to the top of the range.
- **Strict** needs every planned set done, so stopping after two good sets does not raise the weight.
- **A day with no exercises at the current gym is left out.** At home that skips legs until a leg exercise is added there.
- **Lighter start** covers each exercise's first time back, not only the first day. The session after that returns to usual weights. Light dumbbells (20 lb and under) stay the same, because 10% off rounds back to the same weight.
- **Dead hangs** aim for one second longer than last time. They never count as a workout.
- **A weight goal** means that weight for the bottom of the rep range. Its date and the chart use weight and reps together, so adding reps counts as progress. "Ready to try it" means the last session was that strong at another weight.
- **Picking another day** lasts for that day only. The cycle then carries on from the workout you did.
- **Rest** counts down after each set, 1:30 unless changed in Settings. It has no sound, and the screen stays on while an exercise is open.
- **History** has a calendar of the days you lifted. Tap a day, then a set, to fix or remove it, or remove the whole workout. Later plans use what is left.
- **New versions** load by themselves when the app is opened with a connection. During a workout they wait until it ends.
- **After a workout** Today shows that it is done and tomorrow's lifts. Another workout, on any day, can still be started.
- **A workout left open** ends by itself the next day and keeps its sets. There is no way to finish early on purpose.

## Food

The Food tab adds up calories and protein for each day, against the daily targets in Settings. Food can be added again with one tap or entered as numbers, with no key and no connection.

Estimates from words or a photo need internet and a Claude API key, entered in Settings on the phone. They are guesses, so each one is shown to check before it is saved. The words or photo go to `api.anthropic.com`, and the app does not keep the photo. The key is kept on that phone, is sent only to `api.anthropic.com`, and is left out of backups. Use a separate key with a low spending limit, so it is easy to replace if the phone is lost.
