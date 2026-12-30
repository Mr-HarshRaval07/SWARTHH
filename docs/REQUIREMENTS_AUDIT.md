# Requirements audit

Checked on 30 December 2026 on branch `feature/complete-swarthh`. "Verified" means an automated test or a measurement covers it on Windows with Edge. It doesn't mean real phones or real users.

| Requirement | Status | Evidence or limit |
|---|---|---|
| Plain HTML, CSS and JavaScript, no packages, key `kept` unchanged | Implemented and verified | `data`, `browser/backup` open files from every older version |
| Data format 5 with upgrades, checks and safety copies | Implemented and verified | `life`, `safety`, `browser/data-safety` |
| Six themes, day and night, readable contrast, less motion | Implemented and verified | `look`, `browser/looks` |
| My Life, optional and deletable | Implemented and verified | `life`, `browser/looks` |
| MIND: at most three explained suggestions, feedback, no punishment | Implemented and verified | `mind`, `browser/experience` |
| Two models with time-based checks, baselines and fallbacks | Implemented and verified | `ml`. Scores are from invented data only |
| Health: adult-only BMI, conservative advice, deletable | Implemented and verified | `mind`, `browser/access`. Not reviewed by a professional |
| Receipt pictures, limits, duplicates, backup | Implemented and verified | `receipts`, `browser/receipts` |
| Taking the photo with a phone camera | Implemented but not fully verified | No real phone was used |
| Automatic reading of pictures (OCR) | Dropped for cost, privacy and reliability | [Reasons](DATA_AND_PRIVACY.md#receipts). Pasted text is read instead |
| Shared timers, workout clock, rests and holds | Implemented and verified | `life`, `browser/timer` |
| Distance by GPS | Deferred | Distances are typed |
| Meditation | Implemented and verified | `browser/meditate` |
| Screen stays on while meditating | Implemented but not fully verified | Needs a real phone |
| Nine sounds without downloads | Implemented and verified | `browser/meditate`. Not heard on an iPhone |
| RESET: seven games, 30 minutes a day in total, exercises, writing | Implemented and verified | `browser/experience` |
| The Daily Code | Implemented and verified | `code`, `browser/code` |
| Everything works offline after one visit | Implemented and verified | `browser/offline`, with the server switched off |
| Notifications when a timer ends | Implemented but not fully verified | Works while SWARTHH is open. Real system messages were not checked |
| Keyboard, names, focus, no sideways scrolling | Implemented and verified | `browser/access`, `browser/experience` |
| Screen reader use | Partially implemented | Built for it, but not tried with one |
| Speed with three years of data | Implemented and verified | [TESTING.md](TESTING.md#speed) |
| Zero cost, no outside services | Implemented and verified | No packages, services or accounts. The Content Security Policy blocks outside servers |
| Google, email or phone sign-in | Deferred | No server. Phone codes cost money and stay marked unavailable |
| GitHub Pages | Implemented and verified | Live. Every screen opened with the network cut after one visit, in Edge. See [GITHUB_PAGES.md](GITHUB_PAGES.md) |

## The 17 findings of the first audit

All were checked again. The [changelog](../CHANGELOG.md) describes them, and regression tests cover them. Four were checked in these ways:

- **Thin workout plans:** 9,216 planned days over every goal, experience, place and equipment choice all have at least 3 exercises.
- **Painful areas:** 73,728 planned days with one painful area contain no exercise tagged for it, and none is empty.
- **Recovery:** "health: rest after full-body days" in `mind`.
- **Units and dates:** "units and date order" in `browser/experience`.

## The final independent audit

Two reviewers read the whole change without the author's notes. They reported 21 defects (two of them the same). Each was checked against the code, fixed, and the code paths with real risk got a regression test. The [changelog](../CHANGELOG.md) lists the ones a user could notice.

| Found | Fix | Test |
|---|---|---|
| "Start fresh" could skip the safety copy | Everything a user can write or choose now counts as data | `safety` |
| A receipt storage failure blocked all backups | Backups without pictures are possible, and a lost connection is reopened | `receipts`. The reopening is not tested |
| A session that ended yesterday was saved for today, without XP | It keeps its end and is paid for that day | `life`, `browser/meditate` |
| "Not today" was forgotten for the goal suggestion | Its id fits the format | `code` |
| A second tab could delete a picture that Undo needed | Unused pictures wait a week | `receipts` |
| Item counts and phone numbers read as a total | Stricter rules | `receipts` |
| A removed picture could come back in the form | Separate counters | Not tested |
| Undo of a goal cut the link to its sessions | Refused with a reason | `safety` |
| `#code/%` broke the page | No decoding | `browser/code` |
| A finished meditation kept stopping sound | Stops once | Not tested |
| HTML in a session title was shown as HTML | Escaped for every form | `browser/access` |
| Focus was lost after settings, forms and navigation | One general solution | `browser/access` |
| Starting questions had no names for screen readers | Named dialog and groups | `browser/access` |
| Deleting health details left the painful area | Also cleared from an open workout | `browser/access` |
| Messages were hidden behind dialogs and games | They move inside | `browser/access` |
| A wrong jar gave no feedback without motion | A sentence says so | `browser/access` |
| Two surprise quests against the safety rules | Reworded | Read by hand |
| Offline page link failed for deeper addresses | Address of the app is filled in | `browser/offline` |
| Two copies on one address could delete each other's offline files | The folder is part of the name | Not tested |
| Other projects on the same GitHub address can read the data | Can't be fixed in code. [Explained](GITHUB_PAGES.md) | |
