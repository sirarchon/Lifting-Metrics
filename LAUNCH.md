# Launch list

Everything to do before launch in late 2027. Written January 2, 2027.

The dates assume a launch in early November 2027. That leaves time to fix problems before January, when many people start lifting. Move them if the date moves, but keep the order, because later parts depend on earlier ones.

- **Must** means no launch without it. Everything else can slip.
- **(you)** means it needs a person: a decision, a payment, a signature or an account. The rest is work on the app.

## 1. Decide (January)

These change what gets built, so they come first.

- [ ] **Must (you)** Web app, App Store app, or both. The App Store adds all of part 8
- [ ] **Must (you)** Free, paid, or free with a paid part
- [ ] **Must (you)** Who it is for, in one sentence. Today it suits someone on push, pull, legs who uses pounds
- [ ] **Must (you)** What you will be able to see: totals only, workouts without names, or each person's workouts by name
- [ ] **Must (you)** Whether food goes in the database too, or stays on the phone
- [ ] **Must (you)** Whether an account is required, or the app still works without one
- [ ] **Must (you)** Countries at launch. Each one can add privacy rules
- [ ] **Must (you)** A name. "Lifting" is too common to find in a search or protect
- [ ] **Must (you)** Check the name against trademarks, app stores and domains before getting attached to it
- [ ] **(you)** A monthly budget for hosting, the database, email and a lawyer
- [ ] **(you)** Whether the code stays public. There is no license file now, so nobody else has permission to reuse it
- [ ] **(you)** What success looks like three months after launch, as one number

## 2. Move to a permanent address (February)

Do this before inviting anyone. Workouts are tied to the web address, so people who join at the old address and then get moved start with an empty app.

- [ ] **Must (you)** Buy the domain
- [ ] **Must** Move off GitHub Pages. Its rules do not allow running a business on it or sending passwords through it
- [ ] **Must** Show a "we have moved" screen at the old address that saves a backup and explains how to import it
- [ ] **Must** Move your own phone first and check that every workout arrived
- [ ] **Must** Run `npm test` automatically on every change, and block publishing when it fails
- [ ] **Must** Run `tests/walkthrough.js` automatically too. Today it is started by hand from the browser console
- [ ] **Must** Set up a test copy of the app at its own address, so changes are tried before people get them
- [ ] Publish only the app's own files, not `tests/` and `scripts/`
- [ ] Write down how to go back to the last good version, and try it once

## 3. Database and accounts (March to May)

Sets are saved on the phone first, as now, then sent when there is a connection. Logging must never wait for the internet.

### Set up

- [ ] **Must (you)** Create the database account and turn on two-step sign-in
- [ ] **Must** Make two databases: one for testing, one for real people
- [ ] **Must** Create the tables: people, exercises, sets, settings, and food if it is included
- [ ] **Must** Key every row by person as well as id. Ids such as `bench-press` and `any-2027-01-02` are the same on every phone
- [ ] **Must** Add a rule to every table that people can only read and change their own rows
- [ ] **Must** Write a test that signs in as one person and fails to read another's workouts
- [ ] **Must** Keep table changes as files in this repository, so both databases can be rebuilt
- [ ] **Must** Keep the database's master key out of the app and out of this repository

### Accounts

- [ ] **Must** Sign in by emailed code or link, so there are no passwords to lose
- [ ] **Must** Check that sign-in works inside the home screen app. iPhones keep it apart from Safari, and email links open in Safari. A typed code avoids this
- [ ] **Must** Sign out, and decide what happens to the workouts left on that phone
- [ ] **Must** Delete account, inside the app, removing everything in the database
- [ ] **Must** Set up an email sender on your domain, so codes do not land in spam
- [ ] Sign in with Apple and Google

### Sending workouts

- [ ] **Must** Allow the database's address in `index.html`. The security line there blocks every outside connection today
- [ ] **Must** Keep a list on the phone of changes not sent yet, and send it when the connection returns
- [ ] **Must** Make the phone's own storage upgradable in `js/store.js`. Raising its version today would fail on phones that already have data
- [ ] **Must** Add a "last changed" time to each set. Fixing a set in History does not record when
- [ ] **Must** Mark removed sets as removed instead of erasing them, or they come back from the database
- [ ] **Must** When two phones change the same set, the latest change wins
- [ ] **Must** On first sign-in, send the workouts already on the phone
- [ ] **Must** On a new phone, bring everything down after sign-in
- [ ] **Must** Make importing a backup work with an account, without doubling sets
- [ ] **Must** Keep the workout in progress on the phone only
- [ ] **Must** Show when workouts were last saved online, and when they could not be
- [ ] **Must** Refuse impossible values in the database too, not only in the app
- [ ] Save when each workout started and ended. The start time is thrown away at the end today
- [ ] Test with airplane mode, a dropped connection mid-send, a full phone, and a wrong clock

### Keep it safe

- [ ] **Must (you)** Move to the paid database plan before anyone else signs up. The free plan has no backups and pauses after a quiet week
- [ ] **Must** Restore a backup into the test database once, to prove that it works
- [ ] **Must** Limit how often one person or address can ask for codes or send data
- [ ] Get an alert when the database is down, nearly full, or costs more than expected

## 4. See the workouts people log (June)

- [ ] **Must** Add a workouts view that groups sets by person and session: date, day, lifts, sets, total weight
- [ ] **Must** Make a private page for you: recent workouts, filters by date and lift, and one workout in full
- [ ] **Must** Lock that page to your account, with two-step sign-in
- [ ] **Must** Show only what the privacy policy says you look at. Hide names and emails unless they are needed
- [ ] Keep a record of each time a person's workouts are opened
- [ ] Count sign-ups, people who logged a first workout, and people still lifting after four weeks
- [ ] List the most used lifts, and the lifts people add themselves. Common ones belong in `LIFTS`
- [ ] Find where people stop during setup
- [ ] Let yourself export the numbers to a spreadsheet

## 5. Make the app fit more people (May to August)

Each of these is a limit in the app today.

- [ ] **Must** Kilograms, including kilogram plates and dumbbells. Everything is in pounds
- [ ] **Must** Add a workout that was forgotten. Only today's can be logged, and History only fixes or removes
- [ ] **Must** Check every screen on Android. The install steps are only for iPhone
- [ ] **Must** Check tablets and computers, which get the phone layout in a narrow column
- [ ] **Must** Use the whole app with VoiceOver and TalkBack, and fix what cannot be reached
- [ ] **Must** Check large text sizes and color contrast in light and dark
- [ ] **Must** Check speed with three years of workouts
- [ ] **Must** Check daylight saving, travel across time zones, and workouts past midnight
- [ ] Other splits: full body, upper and lower, or your own. The cycle is fixed at push, pull, legs, rest
- [ ] More than two gyms, or renaming them
- [ ] A sound or buzz when rest ends. It is silent today
- [ ] Help picking the first weight for a new lift
- [ ] Warm-up sets that do not count toward progress
- [ ] Look up foods instead of typing numbers
- [ ] Bring in workouts from other apps
- [ ] Export to a spreadsheet, as well as the backup file
- [ ] Have someone qualified check the tips and drawings in `js/howto.js` and `js/drawings.js`

## 6. Privacy, legal and safety (April to August)

Start early. A lawyer's answers can change what gets built.

- [ ] **Must (you)** Talk to a lawyer about the items in this part. Workouts and food can count as health data
- [ ] **Must (you)** Ask which laws apply, including the FTC Health Breach Notification Rule, Washington's My Health My Data Act, and GDPR if Europe is included
- [ ] **Must (you)** Privacy policy: what is collected, why, who sees it, how long it is kept
- [ ] **Must (you)** Terms of use, including that this is not medical advice
- [ ] **Must** Ask for consent at sign-up, in plain words, before any workout leaves the phone
- [ ] **Must (you)** Minimum age, and how it is asked
- [ ] **Must** Let people download everything held about them
- [ ] **Must (you)** Written plan for a data leak: who does what, who is told, and how fast
- [ ] **Must (you)** Sign the data agreement with each company that holds people's data
- [ ] **Must** Careful wording around calories, with no praise for eating very little
- [ ] **Must** Security review of sign-in, the table rules and your private page
- [ ] **(you)** Decide whether to form a company and whether to get insurance
- [ ] **(you)** Register the trademark

## 7. Test with real people (August to October)

- [ ] **Must (you)** Five people you know, for two weeks. Watch each of them set it up without helping
- [ ] **Must** Fix what confused more than one of them
- [ ] **Must (you)** 25 to 50 people you do not know, for six weeks, on both iPhone and Android
- [ ] **Must** A way to send feedback from inside the app
- [ ] **Must** Error reports that leave out workouts and food
- [ ] **Must** Compare what is on several phones with the database. Any missing set stops the launch
- [ ] **Must** Test with far more people than expected on the first day, using made-up accounts
- [ ] **(you)** Ask what they would miss most, and what they would pay
- [ ] **(you)** Collect quotes, with permission to use them

## 8. App Store (July to October, only if chosen)

- [ ] **Must (you)** Apple developer account. It can take time for a company
- [ ] **Must (you)** A Mac, or a service that builds iPhone apps without one
- [ ] **Must** Wrap the web app as an iPhone app, with its own storage that iOS does not clear
- [ ] **Must** Add reasons to be an app, such as a rest timer on the lock screen. Apple rejects apps that only show a website
- [ ] **Must** Move people from the home screen app without losing workouts
- [ ] **Must** Check the rules on account deletion and sign-in choices against Apple's current text
- [ ] **Must (you)** Fill in the privacy answers, and match them to the privacy policy
- [ ] **Must (you)** Screenshots, description, keywords, age rating and support address
- [ ] **Must (you)** A test account with sample workouts for the reviewer
- [ ] **Must** If it is paid, Apple's in-app purchase, restore purchase, and cancel
- [ ] **Must (you)** Send it in at least four weeks before launch, in case it is rejected
- [ ] The same for Google Play, which may require a test period first

## 9. Get ready to launch (October)

- [ ] Update the icon and colors if the new name calls for it
- [ ] **Must** A home page that says what it is, shows it, and has one button
- [ ] **Must (you)** Support email, and who answers it
- [ ] **Must** Help page: install, move phones, fix a set, delete an account
- [ ] **Must** A page or message for when something is down
- [ ] **Must** No new features in the last two weeks. Fixes only
- [ ] **Must** Go through this whole list on a brand new iPhone and a brand new Android phone
- [ ] **Must (you)** Decide go or no-go, one week ahead, against the list below
- [ ] **(you)** A short video of logging a workout
- [ ] **(you)** A waiting list, and a launch email to it
- [ ] **(you)** Posts ready for the places lifters already talk. Read each one's rules on promotion
- [ ] **(you)** Ask the testers to post on the day

**Go only if** no set was lost in the last four weeks of testing, a backup has been restored, nobody can read another person's data, deleting an account works, and the privacy policy matches what the app does.

## 10. Launch (early November)

- [ ] **Must** Open to a small group first, then everyone a few days later
- [ ] **Must (you)** Launch on a Tuesday or Wednesday, with nothing else planned that week
- [ ] **Must** Watch sign-ups, errors, failed sends and cost every day for two weeks
- [ ] **(you)** Answer every message within a day
- [ ] **(you)** Send the email and posts

## 11. After (November to January)

- [ ] Fix the three most common complaints before adding anything
- [ ] Be ready for January, usually the busiest month for fitness apps
- [ ] Compare the numbers with what part 1 called success
- [ ] Choose what comes next from what people do in the app, not only what they ask for
