# Portfolio notes

**Be open about how it was made.** SWARTHH was built with an AI coding assistant (Claude). Harsh Raval set the idea, requirements, priorities and limits, tried the app and made the decisions. The assistant wrote most of the code, tests and documents. The commits say so. In an interview, claim only what you can explain, and read the files named below first.

## Resume entry (LaTeX)

```latex
\project[https://github.com/Mr-HarshRaval07/SWARTHH]{Swarthh -- Offline-First Self-Discipline Web App}\\
\textit{\small JavaScript, HTML, CSS, Progressive Web App (PWA), Service Workers, IndexedDB, Web Workers, Machine Learning}
\begin{itemize}
    \item Built an installable, offline-first web app that combines habit, workout, budget and goal tracking, using a service worker and on-device storage.
    \item Implemented logistic and linear regression from scratch in JavaScript, trained in a background Web Worker, to forecast habit completion and monthly spending.
    \item Designed a gamified progress system with XP, levels, streaks and weekly challenges, using an append-only ledger to keep XP totals consistent.
    \item Protected user data with versioned migrations, backup and restore, and per-action undo, verified by 200+ automated unit and browser tests.
\end{itemize}
```

Four bullets are enough. If space is short, drop the third. Don't add model accuracy: the scores come from invented data. The app is live at <https://mr-harshraval07.github.io/SWARTHH/>, so "deployed" is true. Don't write "used by" unless that becomes true.

## Short description

SWARTHH is an offline-first web app for self-discipline. It brings quests, training plans, spending, goals, timers and calm breaks together, and suggests at most three next steps a day with the reason for each. Two small machine learning models train in the browser. There is no account and no server, and the data stays on the device.

## Talking points

| Topic | What to explain | Read |
|---|---|---|
| Offline updates | Every file has a fingerprint. A new version replaces the old one only when all files arrived correctly | `site/sw.js` |
| Data safety | Versioned format, upgrades with a copy first, a lock when newer data is found | `storage/store.js`, `migrations.js` |
| Undo | It reverses one action's records, and refuses when newer work depends on them | `domain/undo.js` |
| Honest models | Split by time, compared with a simple average, and not used when they don't win | `ml/`, `docs/ML_DOCUMENTATION.md` |
| Privacy | Only a few fields reach the models, and a test checks that | `ml/trainer.js` |
| Timers | Store the start time instead of counting, so sleep and reloads don't matter | `domain/clock.js` |
| Testing | Real browser driven without packages, including a switched-off server | `tests/browser/` |

## Trade-offs worth discussing

- **No framework:** a small download and no build step, but whole screens are redrawn, so keyboard focus had to be handled by hand.
- **`localStorage`:** simple and safe to save as a whole, but limited to about 5 MB. Pictures needed IndexedDB.
- **No server:** free and private, but no sync.
- **No automatic receipt reading:** it would have cost about 30 MB of files or a paid service. Pasted text is the compromise.
- **Rules before models:** health and money safety are fixed rules that no model can override.
