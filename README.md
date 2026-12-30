# SWARTHH

**Be selfish enough to build yourself.** An offline-first web app for self-discipline: daily quests, training plans, spending, goals and calm moments, with two small machine learning models that train in the browser.

**[Open the app](https://mr-harshraval07.github.io/SWARTHH/)** or [try the demo](https://mr-harshraval07.github.io/SWARTHH/?demo) with invented data. No account needed.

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
