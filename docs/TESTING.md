# Testing

```
npm test                # rules, about a second
npm run test:browser    # real Edge or Chrome, about 3 minutes
```

119 rule tests and 84 browser tests, last run in full on 30 December 2026 on Windows 11 with Edge: all passed. No packages are needed. The browser is driven through its own debugging connection, in a temporary profile that is separate from yours.

| Area | Where |
|---|---|
| XP, bosses, streaks, budget, bills, plans | `game`, `correctness`, `plan` |
| Data format, upgrades from every version, bad files, safety copies, Undo | `data`, `safety`, `browser/data-safety`, `browser/backup` |
| Both models: maths, no leaks from later days, private fields left out | `ml`, `mind` |
| Timers, sessions, meditation, sounds | `life`, `browser/timer`, `browser/meditate` |
| Receipts | `receipts`, `browser/receipts` |
| Lessons | `code`, `browser/code` |
| Contrast in twelve looks | `look`, `browser/looks` |
| Keyboard focus, names, messages in dialogs | `browser/access` |
| Offline with the server really switched off, updates, a subfolder address | `offline`, `browser/offline` |
| Every screen at 320, 390 and 1280 pixels, day and night, without sideways scrolling or console errors | `browser/experience` |

## Speed

`node tools/bench.mjs` measures real taps with invented histories.

| History | Slowest tap | Opening Money |
|---|---|---|
| 6 months | 33 ms | 35 ms |
| 1 year | 32 ms | 32 ms |
| 3 years (946 KB) | 44 ms | 42 ms |
| 3 years, processor slowed 4 times | 330 ms | 315 ms |

Ten habits and three expenses a day, measured on 30 December 2026. The slowed run is a rough stand-in for a weak phone, and there a tap is noticeable. The whole site is 111 files, 616 KB, or about 236 KB when compressed. It was 449 KB before this version.

## Not tested

- Real phones, iOS and Safari, Firefox
- Screen readers. Names, roles and focus are checked, but nobody has listened to the result
- Real notifications on a locked phone, and keeping the screen awake
- Models on real people's data. All scores come from invented data
- Whether the training plans or lessons help anyone

If many test files run at once, tests can fail by running out of time. Three files at a time is safe on the PC they were written on.
