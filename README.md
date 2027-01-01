# SWARTHH

**Be selfish enough to build yourself.** One private web app for habits, workouts, money, goals and calm moments. It installs like an app and works without internet after the first visit.

**[Try the demo](https://mr-harshraval07.github.io/SWARTHH/?demo)** with invented data, or **[open the app](https://mr-harshraval07.github.io/SWARTHH/)** and start your own. No account needed.

<img src="docs/images/demo.gif" width="300" alt="Moving tour on a phone screen: Today, the large timer, to-dos, Quests, Challenges, Train, Money, the Daily Code, popping bubble wrap, writing down tomorrow's tasks before bed, then a blue theme">

## Why it exists

Habits, workouts and spending usually live in separate apps, and many want an account and a connection. SWARTHH keeps them together on the user's own device, so one day's plan can take all of them into account.

The interesting parts of the code:

- **Offline first.** A service worker stores the whole app. A new version replaces the old one only when every file has arrived intact
- **Machine learning from scratch.** Two small models train in the browser, and are used only when they beat a simple baseline
- **Data that survives change.** Versioned upgrades with safety copies, backup and restore, and undo
- **No packages.** Plain JavaScript modules, checked by 200+ rule and browser tests

![Today and the Daily Code on a desktop](docs/images/desktop.png)
![Phone screens](docs/images/phone.png)
![Four of the six themes](docs/images/themes.png)

*All pictures show the built-in demo with invented data.*

## What it does

- **Quests:** habits, timers, counters, XP, levels, streaks and a weekly boss. Breaks and easy days for when life gets in the way
- **Timers:** running, study, reading and more, workouts with rest timers, and meditation. They survive reloads
- **Training:** a few questions lead to a plan for the gym, home or both. Every day can be edited, and exercises that load a painful area are left out
- **Money:** expenses, monthly bills, budget, receipt pictures, a month forecast and unusual-spending alerts
- **MIND:** at most three suggestions a day, each with its reason
- **The Daily Code:** 39 short lessons on everyday conduct, one small idea at a time. **My Life:** a private page for what matters to you
- **To do today:** one-off tasks, without points or pressure
- **Challenges:** a few days of one small thing, alone or with a friend invited by a link
- **RESET:** ten calm games with soft sound effects and a shared 30-minute daily limit, guided exercises and private writing
- **Look and sound:** six themes for day and night, and nine ambient sounds calculated on the device
- **Private by design:** no account, no server, no tracking. Data stays in the browser

## How it is built

- Plain JavaScript modules, HTML and CSS. No framework and no packages
- Logistic regression (chance of finishing a habit) and linear regression (month spending), written from scratch and trained in a Web Worker. A model is used only if it beats a simple average on later data
- Service worker for offline use and safe updates, versioned data with upgrades, safety copies and backups
- Rule tests with Node's test runner, and browser tests that drive a real Edge or Chrome. See [testing](docs/TESTING.md)

## Model results

**These scores come from invented demo data, not real users.** They show that the code works, not how well it predicts real people.

| | Habit model | Spending model |
|---|---|---|
| Predicts | Chance that a habit gets done | What will still be spent this month |
| Method | Logistic regression, gradient descent | Linear regression, normal equations |
| Checked on | Later days than it learned from | Later months than it learned from |
| Baseline | How often it was done before | Average day so far × days left |
| Error, model against baseline | Log loss **0.199** against 0.212 | Average error **₹521** against ₹1,567 |

The habit model wins only narrowly: 92.2% accuracy against 91.8%. Run `npm run evaluate` to get the same numbers. [How the models work](docs/ML_DOCUMENTATION.md).

## Run it

```
npm start               # http://localhost:4173
npm test                # rules
npm run test:browser    # real browser, uses the Edge or Chrome already installed
npm run test:all
npm run evaluate        # model scores on the demo data
```

Needs Node 22 or newer. Open `http://localhost:4173/?demo` for a demo with invented data. It never touches your own.

## Project structure

| Folder | Contents |
|---|---|
| `site/` | The whole app: pages, styles, scripts, icons and the service worker |
| `site/js/domain/` | Rules for quests, XP, streaks, budget, bills, goals and training plans |
| `site/js/ml/` | The two models, their scores and the background worker |
| `site/js/storage/` | Data format, upgrades, safety copies and the store |
| `site/js/ui/` | One file for each screen |
| `tests/` | Rule tests, and browser tests in `tests/browser/` |
| `docs/` | Design, privacy, testing and usage guides |
| `tools/` | Local server, offline file list, speed test and drawing scripts |

After changing anything in `site/`, run `npm run stamp` to refresh the offline file list. `npm start` does it for you.

## Limits

- All data stays in one browser: `localStorage`, usually capped near 5 MB, and IndexedDB for receipt pictures. It is not encrypted. There is no sign-in or cloud sync, so regular backups matter
- Reminders and timer alerts appear only while the page is open. Exported calendar files work without it
- The exercise tags for painful areas are deliberately cautious, but no physiotherapist has reviewed them. This is not medical advice
- It has not been tested on a real iPhone, in Safari or Firefox, or with a screen reader

## Documentation

- [Features and limits](docs/FEATURES.md)
- [Data and privacy](docs/DATA_AND_PRIVACY.md)
- [Architecture and design decisions](docs/ARCHITECTURE.md)
- [Machine learning models](docs/ML_DOCUMENTATION.md)
- [Offline use, installing and backups](docs/OFFLINE_GUIDE.md)
- [Themes and sound](docs/LOOK_AND_SOUND.md)
- [Testing and speed](docs/TESTING.md)
- [Requirements audit](docs/REQUIREMENTS_AUDIT.md)
- [Publishing on GitHub Pages](docs/GITHUB_PAGES.md)
- [Changelog](CHANGELOG.md)

Built with an AI coding assistant (Claude). Idea, requirements and decisions by Harsh Raval.
