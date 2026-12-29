# Architecture

SWARTHH is a static website: plain HTML, CSS and JavaScript modules, with no framework, no build step, no server and no packages. All data stays in the visitor's browser.

```
tap ─► app.js (actions) ─► store.update() ─► advance() ─► localStorage
                                │
                                └─► render() ─► screens (ui/) read state and engines
engines (domain/) ─► mind/orchestrator.js ─► at most three suggestions
state ─► ml/trainer.js (privacy filter) ─► Web Worker ─► saved parameters ─► engines
```

| Folder | What it does | Rules |
|---|---|---|
| `site/js/app.js` | Connects taps, clock, screens and storage | The only file that knows all the others |
| `site/js/ui/` | One file per screen, plus forms | Returns HTML text. Everything a user typed is escaped |
| `site/js/domain/` | Rules for quests, XP, bosses, streaks, budget, bills, forecast, goals, health, timers, receipt text, lessons, backups and undo | Pure functions. No page, no storage, no clock |
| `site/js/mind/` | One advice file per part of life, plus the orchestrator and weekly review | Only reads. Never changes a record |
| `site/js/ml/` | Both models, scores, training and the background worker | Never receives health details, notes, moods or names |
| `site/js/reset/` | Games, exercises, prompts and danger words | Writes nothing by itself, except today's total playing time |
| `site/js/audio/` | Calculates and plays the ambient sounds | Off until tapped |
| `site/js/data/` | Exercises, lessons and the demo | Only facts and text. Lessons load when first needed |
| `site/js/storage/` | Data shape, checks, upgrades, safety copies, receipt pictures and the store | Every upgrade first makes a safety copy |
| `site/js/auth/` | The list of sign-in options and their true status | Nothing depends on it |
| `site/sw.js`, `site/js/pwa.js` | Offline files, updates and installing | Never touch user data |

## Main decisions

- **State is never edited in place.** Each change makes a new state, so screens can reuse earlier results when nothing relevant changed. This is what keeps three years of history fast.
- **XP is a list of entries that only grows.** `advance()` works out what a day is worth and adds the difference, so running it twice adds nothing.
- **Order of authority in MIND:** fixed health rules, then the user's own answers, then scores. A model can move a suggestion up or down. It can't override a health rule.
- **The training plan is rules, not a model** (`domain/plan.js`). It uses goal, experience, time, place and equipment. BMI and age can only make the start gentler. Once a day is edited, the week stays as the user made it, but painful areas are still checked before every workout.
- **Games share one daily total** (`reset/limit.js`). Only today's milliseconds are kept, not which game was played.
- **The storage key is still `kept`,** the first name of the site, so older data keeps opening. The data format is version 5. Versions 1 to 4 are upgraded on opening.
- **One clock for every timer** (`domain/clock.js`). It stores a start time and the time before the last pause. Workouts, rests, sessions, meditation and quest timers all use it, so a reload or a sleeping tab can't change the time.
- **Screens add their own actions.** Newer screens export `xxxActions(kit)`, and `app.js` merges them. That keeps each feature in its own file.
- **Focus survives a redraw.** Every control has a name that stays the same (`keyOf` in `ui/common.js`), and a new screen starts at its title.
- **The demo is separate.** It runs at `?demo` with its own key in the tab's temporary storage.

## Where this differs from the brief

- The engines are folders of small functions, not classes or services. They need no shared life cycle.
- The brief's "AI" layer is a set of rules plus two small models. There is no language model and no outside API.
- Data is in `localStorage`, and only receipt pictures are in IndexedDB, because they are too big. Three years of heavy use is about 1 MB, and the usual limit is about 5 MB. The store has an adapter, so this can change without touching the screens.
- There is no real sign-in. See [ZERO_COST.md](ZERO_COST.md).
