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
