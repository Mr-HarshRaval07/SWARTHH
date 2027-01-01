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
| `site/js/domain/` | Rules for quests, XP, bosses, streaks, budget, bills, forecast, goals, health, timers, to-dos, receipt text, lessons, backups and undo | Pure functions. No page, no storage, no clock |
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
- **The storage key is still `kept`,** the first name of the site, so older data keeps opening. The data format is version 7. Versions 1 to 6 are upgraded on opening.
- **One clock for every timer** (`domain/clock.js`). It stores a start time and the time before the last pause. Workouts, rests, sessions, meditation and quest timers all use it, so a reload or a sleeping tab can't change the time.
- **Screens add their own actions.** Newer screens export `xxxActions(kit)`, and `app.js` merges them. That keeps each feature in its own file.
- **Focus survives a redraw.** Every control has a name that stays the same (`keyOf` in `ui/common.js`), and a new screen starts at its title.
- **The demo is separate.** It runs at `?demo` with its own key in the tab's temporary storage.

## Trade-offs

**No Bootstrap or Tailwind files.** Everything is in `style.css`. Loading either library would add a dependency, and running both together makes their base styles clash.

**XP is an append-only ledger, reconciled with facts.** After each change, `advance()` works out what today is worth and appends only the difference. Running it again adds nothing, and unticking a quest appends a negative entry. Stats, levels and boss damage are all sums of the ledger, so they can't drift apart.

**History closes at midnight.** Ticking a past day repairs a streak but pays no XP. The one exception is a timer that ran out before midnight while the page was closed.

**Budget XP is decided once.** Today asks about forgotten spending first. A day closes when the user says so, or after 7 days. Then its result is saved in `budgetDays` and never recalculated. A day only counts if an expense was logged or it was marked no-spend.

**Monthly bills are set aside.** Paid and expected bills come off the budget first, so rent doesn't ruin one day. Bills are their own records, and are never logged automatically.

**Boss HP is 70% of capped planned XP**, with a minimum of 50. Uncapped XP could never be earned. HP follows quest changes until the end of the first day with a hit, then locks. Budget and surprise XP count as damage but not as planned XP. The 100 XP bonus deals no damage and is on top of the 150 daily maximum.

**One shield a week, shared by all quests, used automatically.** It covers the first miss of the week. If several quests were missed that day, the longest streak is saved. Days on a break can't be missed, so they use no shield. Each finished day of a break also takes that day's share off the weekly boss.

**Breaks and easy days are read, never written into quests.** `isOpen` and `targetOn` in `quests.js` answer whether a quest is waiting and how big its goal is on a day. Every other part asks them, so a quest keeps its own goal and schedule.

**Challenges are not quests.** They have no weekdays, streaks or boss plan, because their point is that a missed day changes nothing. A tick counts as one habit when XP is worked out, so the limit of three a day still holds. An invitation is a link that `readInvite` checks as strictly as stored data.

**Predictions must win a check on later data.** Otherwise a simple average is shown and labelled. See [the models](ML_DOCUMENTATION.md).

**Injury tags are our own judgement.** The linked sources teach technique; they don't say which joints an exercise loads. The tags in `exercises.js` are deliberately cautious, and no physiotherapist has reviewed them.

**Reminders only work while the page is open.** The `.ics` file is the reliable option. A downloaded event doesn't change when the quest does.

**Limits.** All data except receipt pictures is in one `localStorage` entry, usually capped near 5 MB. Safari may erase site data after about a week without visits, so backups matter. Changing the device clock can fake days.

**Functions, not classes.** The engines are folders of small functions, because they need no shared life cycle.

**No language model and no outside API.** Suggestions come from rules plus the two small models.

**`localStorage` for records, IndexedDB only for receipt pictures.** Pictures are too big for `localStorage`. Three years of heavy use is about 1 MB. The store has an adapter, so this can change without touching the screens.

**No sign-in.** `site/js/auth/providers.js` lists the options with their true status, and refuses every one that isn't connected. `tools/otp-simulator.mjs` stands in for SMS codes in tests. It sends nothing and is not part of the site.
