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

## Batch 3: daily use

| Issue | Root cause | What changed | Tests |
|---|---|---|---|
| B6 Demo mixed with real data | The first visit saved demo data as the user's own | A first visit is empty. The demo is the same site at `?demo`, under another key in the tab's temporary storage. Old demo records are taken out by their ids during the version 3 upgrade, after a safety copy | `data.test.mjs`, `browser/daily.test.mjs` |
| B9 Weekdays lost on restore | Archiving wrote an empty weekday list over that day's schedule | The weekdays are remembered as `resumeDays`. Quests archived before this fix can't know theirs, so they come back as every day and the app says so | `game.test.mjs`, `browser/daily.test.mjs` |
| B10 Silent habit limit | Only the first few habits a day earn XP, and nothing said so | Today shows how many rewards are earned and left | same files |
| B11 Boss health | Health was fixed when the week was first opened, before quests were planned | It follows the plan until the end of the first day with a hit | `game.test.mjs` |
| B12 Forgotten spending | The budget result was final at midnight | Today asks about the day before. The day closes when the user says so, or after 7 days | same files |
| B13 Escaping | Some restored values went into the page as HTML | They are escaped, and ids are checked on import | `browser/daily.test.mjs` |
| B16 Logo type | The preview server had no SVG type | Added | `browser/daily.test.mjs` |

Closing a day is final, so it has no Undo. Days that were already decided before this change keep their result.

## Batch 4: offline, installing and backups

| Issue | Root cause | What changed | Tests |
|---|---|---|---|
| B5 No offline use | Every file came from the network on each visit | `site/sw.js` saves one whole version. `manifest.webmanifest`, icons and `offline.html` make it installable. `js/pwa.js` handles updates, the install button and the offline notice | `offline.test.mjs`, `browser/offline.test.mjs` |
| Backup reliability | A backup was called done without knowing that a file existed | It counts only when the browser proves the file exists or the user confirms seeing it. Profile shows the last date, the file name and where it is. Today reminds after 7 days without any backup, then monthly. "Later" waits a week. The warning gets stronger after 30 days with none, or 60 days since the last | `offline.test.mjs`, `browser/backup.test.mjs` |

How updates stay safe:

- `tools/stamp.mjs` writes a fingerprint of every site file into `sw.js`. A test fails if that list is out of date. `npm start` refreshes it.
- A new version is downloaded and checked in full before anything is saved. If one file doesn't match, the working version stays.
- It waits for "Update now", or for every SWARTHH tab to close. Other open tabs get a "Reload" notice, so nothing being typed is lost.
- User data is never part of the offline files. An update can't touch it.

A host that rewrites files, for example by adding scripts to pages, would make every update fail its check. `.gitattributes` stops Git from changing line endings for the same reason.

Recurring test errors in this batch, and their causes:

1. **404 for `/favicon.ico`** (about half of the runs of one test). `offline.html` had no icon link, so the browser guessed an address when the server came back. A real defect, now fixed.
2. **"Update now" seemed to do nothing** (once, under heavy load). Switching versions could take longer than 5 seconds with no sign of life. The page now says "Updating SWARTHH…" at once and reloads by itself after 10 seconds if the browser never answers.
3. **"Page did not load"** (twice, five browsers at once). This was the test setup and not the site: one page loads in about 0.2 seconds and is ready for offline use in about 0.3. Two browsers now run at a time and slow steps get more time.

After these fixes the whole browser suite passed 4 times out of 4 (32 tests each).

## Final work: remaining audit items

| Issue | What changed | Tests |
|---|---|---|
| B14 Thin workout plans | Plans with too few suitable exercises are filled up to a full-body session. Of 1,056 combinations without injuries, none has fewer than 3 exercises. With injuries a plan can still be shorter, because unsafe exercises are never added back | `correctness.test.mjs` |
| B15 No recovery advice | Train, Today and MIND advise rest after a full-body day, after three days in a row, or after more days than planned. It is advice, and training stays possible | `mind.test.mjs` |
| B17 UK dates and kg only | Settings offer kg and cm or lb and in, and which part of a date comes first. Storage always stays in kg and cm | `mind.test.mjs`, `browser/experience.test.mjs` |

Everything added after Batch 4 is listed in [CHANGELOG.md](../CHANGELOG.md).
