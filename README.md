# Riseward

A self-discipline website: quests, workouts and a budget that earn XP. Plain HTML, CSS and JavaScript, with no dependencies.

```
npm start    # http://localhost:4173
npm test     # Node 22 or newer
```

The first visit loads demo data. "Start fresh" clears it.

## Files

```
site/index.html, style.css
site/js/app.js              wiring: events, clock, sound, downloads
site/js/ui/                 one module per screen, plus forms
site/js/domain/             pure rules, no DOM and no storage
  dates quests timer reminders game
  xpEngine bossEngine streakEngine budgetEngine
  workoutFilter mlModels exporters (.ics, CSV)
site/js/storage/            schema, migrations, adapters, store
site/js/data/               exercise catalog, demo data
tests/                      node --test
tools/serve.mjs             local preview only
```

## Trade-offs

**No Bootstrap or Tailwind files.** Colours come from the Tailwind palette, and patterns such as striped progress bars and slide-up sheets are familiar from Bootstrap, but both are written in `style.css`. Loading either library would add a dependency, and running both together makes their base styles clash.

**The storage key is still `kept`,** the site's first name, so existing data and backups keep working.

**XP is an append-only ledger, reconciled with facts.** After each change, `advance()` works out what today is worth and appends only the difference. Running it again adds nothing, and unticking a quest appends a negative entry. Stats, levels and boss damage are all sums of the ledger, so they can't drift apart.

**History closes at midnight.** Ticking a past day repairs a streak but pays no XP. The one exception is a timer that ran out before midnight while the page was closed.

**Budget XP is decided once.** After a day ends, its allowance, spending and verdict are saved in `budgetDays` and never recalculated. Editing or deleting an old expense changes reports, not XP. A day only counts if an expense was logged on that day or it was marked no-spend.

**Monthly bills are set aside.** Paid and expected bills come off the budget first, so rent doesn't ruin one day. A bill is expected if last month had it marked as repeating and this month doesn't have it yet. Bills are never logged automatically.

**Boss HP is 70% of capped planned XP**, with a minimum of 50. Uncapped XP could never be earned. HP follows quest changes until the first hit, then locks. Budget and surprise XP count as damage but not as planned XP. The 100 XP bonus deals no damage and is on top of the 150 daily maximum.

**One shield a week, shared by all quests, used automatically.** It covers the first miss of the week. If several quests were missed that day, the longest streak is saved.

**Predictions must win a backtest.** Each model trains on earlier data and is scored on later data against a simple baseline. If it doesn't win, the baseline is shown and labelled. Unusual expenses have no right answers to score, so that gate checks whether the median predicts amounts better than the mean.

**Injury tags are our own judgement.** The linked sources teach technique; they don't say which joints an exercise loads. The tags in `exercises.js` are deliberately cautious and should be reviewed by a physiotherapist before a public launch.

**Reminders only work while the page is open.** The `.ics` file is the reliable option. A downloaded event doesn't change when the quest does.

**Limits.** All data is in one `localStorage` entry, usually capped near 5 MB. Safari may erase site data after about a week without visits, so backups matter until cloud sync exists. Changing the device clock can fake days.

## Adding Firebase later

1. Fill in `FirestoreAdapter` with the same five methods as `LocalStorageAdapter`. The rest of the app doesn't change.
2. Don't store the state as one document: Firestore limits a document to 1 MiB. Use `users/{uid}` for profile and settings, with subcollections for `quests`, `expenses`, `workoutLogs`, `ledger` and `budgetDays`.
3. Allow access only where `request.auth.uid == uid`, and test the rules in the emulator.
4. Resolving conflicts between devices:
   - Expenses, quests and workouts: add `updatedAt` and keep the newest. Record deletions as markers, or deleted items will come back.
   - `budgetDays`: the first verdict saved wins, using a create-only rule.
   - Ledger: IDs are `source:day:number`, so two offline devices can create the same ID with different values. Merge the facts first, then run `advance()`. For past days, merge entries by ID in a transaction.
5. On first login, offer to upload local data, and never merge demo data (`state.demo`).
6. The Content Security Policy in `index.html` blocks outside servers, so add Firebase's.
7. Write a privacy page first. This is health and spending data.
