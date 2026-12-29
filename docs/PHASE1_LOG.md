# SWARTHH phase 1: implementation log

Branch `phase-1-trust`. The state before any change is commit `dc03471`, tagged `phase1-baseline` (31 tests passing).
"Before" results were measured on that commit. The one browser profile found held untouched demo data and was only read.

## Batch 1: data safety

| Issue | Root cause | What changed | Tests |
|---|---|---|---|
| B1 Undo | Undo put back a whole saved state | `domain/undo.js` remembers only the records an action changed and reverses those. It refuses, with a reason, if a record changed again or newer entries depend on it. Profile lists the last 10 changes | `safety.test.mjs`, `browser/data-safety.test.mjs` |
| B8 Newer data | Undo called `replace()`, which turned protection off. A newer tab could also be overwritten | The store locks. Only `recover()` unlocks it, after an explicit choice and a safety copy. Disk is checked before each write | same files |
| Damaged data | The app started empty and saved over it | Same lock and recovery screen; the original stays in place | same files |
| Restore, start fresh | Protected only by an 8 second Undo | A safety copy is kept first. If there is no room for one, nothing happens | same files |

The old test expecting damaged data to move to `kept-unreadable` was changed, because it now stays in place. Existing `kept-unreadable` copies are listed under Safety copies.

## Batch 2: core correctness

| Issue | Root cause | What changed | Tests |
|---|---|---|---|
| B2 Speed | Each tick retrained on the whole history, with repeated scans inside | Training is split from predicting, uses 120 days, runs once a day and is cached under `kept-trained`. Day lookups are remembered. The Money forecast also uses 120 days, and the unusual-expense check gives the same flags with far less work. No background worker: it isn't needed at these speeds | `correctness.test.mjs`, `browser/correctness.test.mjs`, `tools/bench.mjs` |
| B3 Injuries | A workout's plan was fixed when it started | `recheckWorkout()` runs inside `advance()`, so every route is covered. Swaps are listed on the Train screen. Logged sets and finished workouts are untouched | same files |
| B4 Amounts | All commas were deleted | `readAmount()` reads the last sign as the decimal sign when that is certain and asks when it isn't. The form shows the amount before saving | same files |
| B7 Bills | Bills were matched by category and name, from last month only | Data version 3 adds bill records with ids. Payments carry the bill's id. Version 2 marks are converted, after a safety copy | same files |

A bill marked in version 2 and unpaid for more than three months is imported as stopped, so long-forgotten bills don't all return at once.
If someone had already renamed a bill in version 2, both names are imported. Nothing proves they are the same, and stopping one takes two taps.
