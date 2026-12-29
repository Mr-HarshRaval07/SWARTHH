# SWARTHH

**Be selfish enough to build yourself.** An offline-first web app for self-discipline: daily quests, training plans, spending, goals and calm moments, with two small machine learning models that train in the browser.

![Today and Money on a desktop](docs/images/desktop.png)
![Phone screens](docs/images/phone.png)
![Four of the six themes](docs/images/themes.png)

*Screenshots show the built-in demo with invented data.*

## What it does

- **Quests:** habits, timers, counters, XP, levels, streaks and a weekly boss
- **Timers:** running, study, reading and more, workouts with rest timers, and meditation. They survive reloads
- **Training:** a few questions lead to a plan for the gym, home or both. Every day can be edited, and exercises that load a painful area are left out
- **Money:** expenses, monthly bills, budget, receipt pictures, a month forecast and unusual-spending alerts
- **MIND:** at most three suggestions a day, each with its reason
- **The Daily Code:** 39 short lessons on everyday conduct. **My Life:** a private page for what matters to you
- **RESET:** seven calm games with a shared 30-minute daily limit, guided exercises and private writing
- **Look and sound:** six themes for day and night, and nine ambient sounds calculated on the device
- **Private by design:** no account, no server, no tracking. Data stays in the browser

## How it is built

- Plain JavaScript modules, HTML and CSS. No framework and no packages
- Logistic regression (chance of finishing a habit) and linear regression (month spending), written from scratch and trained in a Web Worker. A model is used only if it beats a simple average on later data
- Service worker for offline use and safe updates, versioned data with upgrades, safety copies and backups
- Rule tests with Node's test runner, and browser tests that drive a real Edge or Chrome. See [testing](docs/TESTING.md)

## Run it

```
npm start               # http://localhost:4173
npm test                # rules
npm run test:browser    # real browser, uses the Edge or Chrome already installed
npm run test:all
```

Needs Node 22 or newer. Open `http://localhost:4173/?demo` for a demo with invented data. It never touches your own.

More: [features and limits](docs/FEATURES.md), [data and privacy](docs/DATA_AND_PRIVACY.md), [requirements audit](docs/REQUIREMENTS_AUDIT.md), [architecture](docs/ARCHITECTURE.md), [themes and sound](docs/LOOK_AND_SOUND.md), [GitHub Pages](docs/GITHUB_PAGES.md), [models](docs/ML_DOCUMENTATION.md), [offline use](docs/OFFLINE_GUIDE.md), [costs and sign-in](docs/ZERO_COST.md), [changes](CHANGELOG.md), [repair log](docs/PHASE1_LOG.md).

Built with an AI coding assistant (Claude). Idea, requirements and decisions by Harsh Raval.

## Trade-offs

**No Bootstrap or Tailwind files.** Everything is in `style.css`. Loading either library would add a dependency, and running both together makes their base styles clash.

**The storage key is still `kept`,** the site's first name, so existing data and backups keep working.

**XP is an append-only ledger, reconciled with facts.** After each change, `advance()` works out what today is worth and appends only the difference. Running it again adds nothing, and unticking a quest appends a negative entry. Stats, levels and boss damage are all sums of the ledger, so they can't drift apart.

**History closes at midnight.** Ticking a past day repairs a streak but pays no XP. The one exception is a timer that ran out before midnight while the page was closed.

**Budget XP is decided once.** Today asks about forgotten spending first. A day closes when the user says so, or after 7 days. Then its result is saved in `budgetDays` and never recalculated. A day only counts if an expense was logged or it was marked no-spend.

**Monthly bills are set aside.** Paid and expected bills come off the budget first, so rent doesn't ruin one day. Bills are their own records, and are never logged automatically.

**Boss HP is 70% of capped planned XP**, with a minimum of 50. Uncapped XP could never be earned. HP follows quest changes until the end of the first day with a hit, then locks. Budget and surprise XP count as damage but not as planned XP. The 100 XP bonus deals no damage and is on top of the 150 daily maximum.

**One shield a week, shared by all quests, used automatically.** It covers the first miss of the week. If several quests were missed that day, the longest streak is saved.

**Predictions must win a check on later data.** Otherwise a simple average is shown and labelled. See [models](docs/ML_DOCUMENTATION.md).

**Injury tags are our own judgement.** The linked sources teach technique; they don't say which joints an exercise loads. The tags in `exercises.js` are deliberately cautious and should be reviewed by a physiotherapist before a public launch.

**Reminders only work while the page is open.** The `.ics` file is the reliable option. A downloaded event doesn't change when the quest does.

**Limits.** All data except receipt pictures is in one `localStorage` entry, usually capped near 5 MB. Safari may erase site data after about a week without visits, so backups matter until cloud sync exists. Changing the device clock can fake days.

## Adding Firebase later

1. Fill in `FirestoreAdapter` with the same five methods as `LocalStorageAdapter`. The rest of the app doesn't change.
2. Don't store the state as one document: Firestore limits a document to 1 MiB. Use `users/{uid}` for profile and settings, with subcollections for `quests`, `expenses`, `workoutLogs`, `ledger` and `budgetDays`.
3. Allow access only where `request.auth.uid == uid`, and test the rules in the emulator.
4. Resolving conflicts between devices:
   - Expenses, quests and workouts: add `updatedAt` and keep the newest. Record deletions as markers, or deleted items will come back.
   - `budgetDays`: the first verdict saved wins, using a create-only rule.
   - Ledger: IDs are `source:day:number`, so two offline devices can create the same ID with different values. Merge the facts first, then run `advance()`. For past days, merge entries by ID in a transaction.
5. On first login, offer to upload local data, and never merge demo data (`state.demo`).
6. The Content Security Policy in `index.html` blocks outside servers, so add Firebase's.
7. Write a privacy page first. This is health and spending data.
