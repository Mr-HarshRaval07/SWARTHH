# SWARTHH

**Be selfish enough to build yourself.** An offline-first web app for self-discipline: daily quests, training plans, spending, goals and calm moments, with two small machine learning models that train in the browser.

![Today and Money on a desktop](docs/images/desktop.png)
![Phone screens](docs/images/phone.png)

*Screenshots show the built-in demo with invented data.*

## What it does

- **Quests:** habits, timers, counters, XP, levels, streaks and a weekly boss
- **Training:** a few questions lead to a plan for the gym, home or both. Every day can be edited, and exercises that load a painful area are left out
- **Money:** expenses, monthly bills, budget, a month forecast and unusual-spending alerts
- **MIND:** at most three suggestions a day, each with its reason
- **RESET:** five calm games with a shared 30-minute daily limit, guided exercises and private writing
- **Private by design:** no account, no server, no tracking. Data stays in the browser

## How it is built

- Plain JavaScript modules, HTML and CSS. No framework and no packages
- Logistic regression (chance of finishing a habit) and linear regression (month spending), written from scratch and trained in a Web Worker. A model is used only if it beats a simple average on later data
- Service worker for offline use and safe updates, versioned data with upgrades, safety copies and backups
- Rule tests with Node's test runner, and browser tests that drive a real Edge or Chrome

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
| `tools/` | Local server, offline file list, speed test and drawing scripts |

After changing anything in `site/`, run `npm run stamp` to refresh the offline file list. `npm start` does it for you.

## Limits

- All data is in one browser's `localStorage`, usually capped near 5 MB. There is no sign-in or cloud sync, so regular backups matter
- Reminders appear only while the page is open. Exported calendar files work without it
- The exercise tags for painful areas are deliberately cautious, but no physiotherapist has reviewed them. This is not medical advice
- It has not been tested on a real iPhone or in Safari

## Documentation

- [Architecture and design decisions](docs/ARCHITECTURE.md)
- [Machine learning models](docs/ML_DOCUMENTATION.md)
- [Offline use, installing and backups](docs/OFFLINE_GUIDE.md)
- [Changelog](CHANGELOG.md)
