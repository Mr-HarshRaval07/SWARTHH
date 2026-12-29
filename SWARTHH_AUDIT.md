# SWARTHH: product audit and roadmap

29 December 2026. Planning only: no app code or saved data was changed.

**Short version.** The core is solid: rules, XP, budget maths and backups work, and all 31 tests pass. Three things must be fixed before you rely on it every day: Undo can erase newer work, the Today screen gets slower as history grows until it freezes, and unsafe exercises stay in a workout after you report an injury. It also doesn't work offline, and nothing in it says SWARTHH yet. The biggest product gap is that the app records a lot but tells you very little about what to do next. SWARTHH MIND should fill that gap, using your own data and running free on your device.

**How to read the evidence**

- **Tested**: I ran the real code or used the real screen and saw it happen.
- **Read**: I found it in the code but did not trigger it.
- Not tested at all: a real iPhone, Safari, and screen readers.

---

## A. What exists today

Status: **1** works, **2** works but needs improvement, **3** partial, **4** broken or buggy, **5** missing.

| Feature | Status | What I found |
|---|---|---|
| Today screen | 4 | Everything displays and works with short history. It freezes as history grows (B2). |
| Quests: habit, reading, meditation, workout, counters | 2 | Good. Restoring a quest on the day it was created and archived loses its weekdays (B9). |
| Reading and meditation timer | 1 | Uses start times, so locking the phone or reloading doesn't lose minutes. |
| Streaks and weekly shield | 1 | Rest days are safe. One automatic shield a week. |
| XP and levels | 2 | Fair daily cap of 150. The habit limit of 3 a day is never explained (B10). |
| Ranks E to S | 2 | Rank S comes at 30,360 XP, about 304 days at 100 XP a day. Only level numbers follow. |
| Weekly boss | 2 | Works, but its health can be set very low by accident (B11). |
| Stats: Strength, Mind, Calm, Wealth | 2 | Correct, but nothing uses them. |
| Surprise quest | 2 | 12 fixed ideas, not matched to your goals, and no swap button. |
| Celebrations and animations | 1 | Rank up, level up, boss hit, floating XP. |
| Expenses: add, edit, delete | 4 | "12,50" is saved as 1,250 (B4). Everything else works. |
| Monthly budget and safe daily amount | 1 | Sets bills aside first, then shares the rest over the days left. |
| Overspending warning | 2 | Exists on Today and Money. It doesn't speak up when you add the expense that causes it. |
| Month-end estimate | 2 | Exists, and is tested against a simple average. Only visible on Money. |
| Monthly bills | 4 | A renamed bill is counted twice, and a skipped month makes it vanish (B7). |
| Unusual expense check | 2 | Works. Slow with years of data. |
| Category suggestions | 1 | Learns from corrections. Starts after 30 expenses with notes. |
| Budget XP | 2 | Decided at the first opening of the next day, before forgotten expenses are added (B12). |
| Exercise library | 2 | 24 exercises from 5 named sources (ACE, NASM, Cleveland Clinic, NHS, MedlinePlus). Only 1 calf and 1 arm exercise. |
| Workout builder | 4 | Matches goal, level, equipment and injuries, but doesn't update a workout already started (B3). |
| Workout logging and history | 2 | Shows your last numbers. No records, charts, progression or recovery advice. |
| Nutrition habits | 1 | Gentle check-ins. No calories, which is right. |
| Easy-to-miss prediction | 4 | The idea works. Its speed causes B2. |
| Reminders | 3 | Only while the site is open, plus a calendar file for real alarms. |
| Backup and restore, CSV export | 2 | Works. Nothing reminds you to back up. |
| Undo | 4 | Can erase newer changes (B1). |
| Profile | 3 | Height and weight are saved but not used. Age only shows an under-18 note. |
| Light and dark themes | 1 | Text contrast passed on every pair I measured (lowest 5.48 to 1; the usual minimum is 4.5). |
| Phone layout | 2 | No sideways scrolling, and buttons are 44 px. The yellow focus ring is too faint on white (1.67 to 1; the usual minimum is 3). |
| Works offline | 5 | No service worker or install file. An open page keeps working, but reloading needs the server. |
| Google or phone login, cloud sync | 5 | Only a placeholder. Firebase is not connected. |
| Achievements, goals, weekly review | 5 | None exist. |
| Tests | 2 | 31 pass, covering 99% of lines in the rules, storage and data files. The screens have no automated tests. |

**Duplicates and dependencies.** There are no third-party packages, so there is nothing to remove. "Workout days a week" is set in Profile and again in the workout quest, and the two never talk to each other.

---

## B. Problems, most serious first

### Critical: fix before anything else

**B1. Undo erases anything you did after the action.** Tested.
Undo puts back a full copy of the old state. I deleted an expense, ticked a habit, then pressed Undo: the expense came back and the tick was gone. *Impact: real data disappears silently.* **Fix:** make Undo reverse only its own change.

**B2. The Today screen slows down, then freezes.** Tested.
The easy-to-miss model retrains on your full history each time you tick a habit.

| History | Delay per tap, on this computer |
|---|---|
| 6 months, 8 habits | 0.36 seconds |
| 1 year, 10 habits | 2.7 seconds |
| 3 years, 10 habits | 19 seconds |

A phone will probably be slower. *Impact: the longer someone is loyal, the worse it gets.* **Fix:** train once a day, use only the last 120 days, and remove the repeated scans.

**B3. A started workout ignores a new injury.** Tested.
I started a workout, then added knee and lower back injuries. The screen said unsafe exercises were hidden, yet chair squat, dumbbell row and front plank were still listed. *Impact: the app contradicts its own safety message.* **Fix:** re-check the workout whenever the profile changes, and offer replacements.

### High

**B4. A decimal comma makes amounts 100 times bigger.** Tested. "12,50" becomes 1,250.00, although euros are supported. **Fix:** treat a comma followed by one or two final digits as a decimal, and show the amount before saving.

**B5. Data lives in one browser, with no backup reminder.** Read. Safari can delete a site's stored data after seven days of browser use without a visit; home-screen apps keep their own count ([WebKit](https://webkit.org/?p=10218)). **Fix:** make it installable, show the last backup date, and remind monthly.

**B6. It is easy to put real data into the demo.** Read. The site opens with demo data and lets you add to it. "Start fresh" then clears both. **Fix:** open empty with a "See a demo" button, and keep demo data separate.

**B7. Monthly bills are matched by name.** Tested. Renaming "Rent" to "Rent Dec" reserves rent twice. Missing a month drops the bill. Two unnamed bills in one category become one. **Fix:** store bills as their own records.

**B8. Protection for newer data can switch itself off.** Tested. If saved data comes from a newer version, the app correctly refuses to overwrite it, but any Undo turns saving back on and replaces it. One copy is kept, but no button recovers it, and later damage replaces that copy. **Fix:** stay read-only until the user chooses, and add a recovery button.

### Medium

| # | Problem | Evidence | Fix |
|---|---|---|---|
| B9 | A quest created, archived and restored on the same day becomes "every day" | Tested | Remember its days |
| B10 | The 4th habit of the day earns no XP and nothing says so | Tested | Say "3 of 3 habit rewards earned" |
| B11 | Ticking one habit before adding the rest locks the boss at 50 HP instead of 378 | Tested | Lock at the end of the first day |
| B12 | A forgotten expense added next morning can't change yesterday's "budget kept" | Tested | Ask "Anything to add for yesterday?" first |
| B13 | A tampered backup can insert HTML of up to 20 characters into a workout | Tested | Escape it. Low risk, because scripts from outside are blocked |
| B14 | With no equipment, some 4 to 6 day plans have only 2 exercises | Tested: 136 of 1,728 combinations had fewer than 3 | Add sourced bodyweight exercises, or use full body days |
| B15 | Up to 6 training days a week with no recovery logic | Read | Add rest guidance |
| B16 | The logo file is sent with the wrong type by the preview server | Read | One line in `tools/serve.mjs` |
| B17 | Dates are always in UK format, and weights always in kg | Read | Add settings |

### Security summary

There are no accounts, servers, tracking or secret keys, so the attack surface is small. User text is escaped apart from B13. Two limits to know: anyone using your unlocked browser can read the data, and backup files are not encrypted.

---

## C. Personal profile

**Rule: ask only when the answer changes something on screen.** Four quick questions first. The rest appear when they become useful, such as asking about equipment when Train is first opened.

**First run, under a minute:** what to call you, main focus (body, mind, money or habits), realistic time per day, and coaching style.

| Field | Why, and what it improves | Required? | Update | Sensitive |
|---|---|---|---|---|
| Name or nickname | Greeting and reviews | Optional | Rarely | Low |
| Age range (not date of birth) | Under-18 safety text and consent rules | Only for workouts and accounts | Yearly | Medium |
| Gender | **Leave out.** No current feature would use it | – | – | High |
| Height | **Stop asking for now.** Nothing uses it | Optional | Once | Medium |
| Weight | Your trend, only if you want one | Optional, off by default | Weekly at most | High |
| Target weight | Goal progress. Must refuse unsafe targets and never award XP | Optional, later | Monthly | High |
| Fitness goal | Sets, reps and rest | For Train | Every 2–3 months | Low |
| Experience | Exercise difficulty | For Train | Every 3 months | Low |
| Gym or home, equipment | Which exercises you see | For Train | When it changes | Low |
| Workout days | Weekly plan. Replaces the duplicate setting | For Train | Monthly | Low |
| Injuries or pain | Hides exercises that load that area | Asked, can skip | Checked before workouts | **High** |
| Workout length | Shorter or longer plans | Optional | Monthly | Low |
| Wake and sleep time | Morning and evening cards at the right time | Optional | When it changes | Medium |
| Work or study hours | Avoids suggesting quests when you're busy | Optional | Each term | Medium |
| Activity level | **Skip.** Your logs show this better | – | – | – |
| Best workout time | Learned from your logs, then you confirm | Optional | Automatic | Low |
| Free time per day | Stops overloaded plans | First run | Monthly | Low |
| Reading, learning, career, money goals | Become Goals with coaching (see D) | Optional | Per goal | Medium |
| Habits to build | Suggested starter quests | Optional | Monthly | Low |
| Habits to reduce | Gentle tracking without punishment | Optional | Monthly | **High**, can be personal |
| Currency, units, language | Correct display. Start with English, then Hindi and Gujarati if you want them | Automatic | Rarely | Low |
| Notifications | Which cards appear, and when | Optional | Any time | Low |
| Coaching style: gentle, direct, or numbers only | Wording of every tip | First run | Any time | Low |
| Challenge level | Size of suggested targets | Optional | Monthly | Low |

Each field should show "Why we ask" and a delete button.

---

## D. SWARTHH MIND

### Which approach

| | A. On-device only | B. On-device plus online AI | C. Hybrid: rules, on-device learning, optional AI |
|---|---|---|---|
| Cost | Free | Paid per use, plus a backend | Free by default |
| Privacy | Data never leaves | Some data leaves | Data leaves only if you press the button |
| Offline | Yes | Partly | Yes, except AI review |
| Reliability | High | Depends on the provider | High |
| Complexity | Low | High | Medium, can be built in steps |
| Accuracy | Exact on your numbers, limited on open questions | Better wording, can invent things | Exact numbers, optional better wording |
| Upkeep | Easy | Provider and price changes | Easy until AI is added |

**Recommendation: C, built as A first.** The online part comes last and stays off until switched on.

### How it works

1. **Facts** – calculate numbers from saved data, such as "missed reading on 3 of the last 4 Fridays".
2. **Rules and small models** – turn facts into possible suggestions.
3. **Ranking** – safety first, then deadlines, then usefulness. Show **at most three cards a day**.
4. **Reason** – every card has "Why am I seeing this?" with the real numbers and an honest label: rule, average, or trained on your data.
5. **Your answer** – Do it, Not today, or This is wrong. A wrong answer quiets that kind of tip.

If there isn't enough data, it says so and doesn't guess.

### What it should say

| When | Answers | Example |
|---|---|---|
| Morning | Top 3, what first, train or rest, enough time? | "You planned 95 minutes but have 60. Do Workout and Reading. Move Meditation to tonight?" |
| Training | Progress, next weight, muscle balance, rest | "You hit 12 reps on all 3 sets twice. Try 1–2 kg more, if it felt comfortable." |
| Habits | Missed habits, best time, smaller step | "You finish 80% of morning reading and 35% at night. Move it to 7:30?" |
| Money | Estimate, safe amount, where to save | See the spending guard below |
| Goals | Starting, halfway and finishing tips | See goal coach below |
| Evening | What was done, what to change | "4 of 5 done. What got in the way of the last one?" |
| Weekly | Compared with before, patterns, 1–2 changes | One page every Sunday |

**Fitness limits.** Suggest rest or smaller steps, never diagnose, and never call an exercise safe for an injury. Pain always means stop. Progression and recovery rules need checking against named sources before they are built.

### Your request: monthly spending guard

I read your message as: add expenses through the month, always see the estimated total, and get warned with ideas and motivation when it goes too high. The budget, the estimate and one warning already exist. To add:

- **After every expense:** "₹6,200 spent. About ₹9,400 expected by month end. Budget ₹9,000."
- **Reminders** at 50%, 75% and 90% of the budget, each once a month, and early if you are ahead of pace.
- **Clear warning** when the estimate or the real total goes over, with the amount.
- **Ways to save** from your own data: "Eating out is ₹900 above your usual. Two home meals a week would save about ₹600."
- **Category limits**, such as Food ₹3,000.
- **Rotating motivation** in your coaching style. Short original lines avoid wrongly credited quotes: "Spend on the life you want, not the mood you're in." · "Small leaks sink big plans." · "You didn't fail the month. You found the number to fix."
- **No shame and no XP loss.** Never push someone to skip food, medicine or bills.

These reminders appear while SWARTHH is open. Alerts when it is closed would need a server and push notifications (phase 5).

### Your request: goal coach

A goal has a finish line, such as "read 12 books" or "save ₹20,000 by June", and links to quests, workouts or savings.

| Stage | What the coach does |
|---|---|
| Starting | Checks if the plan fits your free time, splits it into weekly steps, asks what usually stops you |
| First 2 weeks | Watches for a slow start and offers a smaller step |
| Halfway | Compares real pace with needed pace: "At this pace you finish on 14 July, 2 weeks late. 10 more minutes a day fixes it." |
| Stuck | After about 10 quiet days: shrink it, move the date, pause it, or drop it without guilt |
| Near the end | Shows exactly what is left and plans the final days |
| Finished | What worked, and what's next |

**Real machine learning here** means a finish-date range from your own pace, and later a chance of finishing on time. As with the current models, it is shown as "trained" only when it beats a simple average on your past data. The first version will mostly be rules, because one person starts with very little data.

**Online AI review (optional, later).** A "Review my goal" button could give a written review.

- It needs a small backend. **The API key must never be in the website's code**, where anyone could copy it.
- It shows exactly what will be sent and sends a short summary only: no name, raw expenses or injuries unless chosen.
- It costs money per use, so it needs login, a daily limit per person and a spending cap. I haven't priced it, because that depends on the provider chosen.
- If it is offline or fails, the on-device coach still works.

---

## E. New features, ranked

Work: S small, M medium, L large.

| # | Feature | Daily use | Value | Work | Privacy | Priority |
|---|---|---|---|---|---|---|
| 1 | Morning top 3 with reasons | High | High | M | On device | **Essential** |
| 2 | Monthly spending guard | High | High | M | On device | **Essential** |
| 3 | Works offline, installs on phone | High | High | S | None | **Essential** |
| 4 | Goals with starting, halfway and finishing coach | High | High | L | On device | **Essential** |
| 5 | Minimum day: a tiny version of each quest for bad days | High | High | S | None | **Essential** |
| 6 | Next weight and reps suggestion | High | High | M | On device | **Essential** |
| 7 | Evening check-in, about 30 seconds | High | High | S | Personal notes | **Essential** |
| 8 | Weekly review | Weekly | High | M | On device | **Essential** |
| 9 | Backup reminder and last-backup date | Low | High | S | File on device | **Essential** |
| 10 | Realistic-time check | High | Medium | S | Free time | **Essential** |
| 11 | "Why did I miss it?" one-tap reasons | Medium | High | S | Personal | High |
| 12 | Personal records and strength charts | Medium | High | M | On device | High |
| 13 | Muscle balance and rest view | Medium | High | M | On device | High |
| 14 | Savings goals | Medium | High | M | Money data | High |
| 15 | Focus session linked to a goal | High | Medium | S | None | High |
| 16 | Category limits | Medium | Medium | S | Money data | High |
| 17 | Achievements for consistency and comebacks | Medium | Medium | M | None | High |
| 18 | Exam or busy mode that lowers targets | Low | High | S | Dates | High |
| 19 | Promise to self: one sentence, shown when it matters | Medium | Medium | S | Personal | Optional |
| 20 | Subscription and bill calendar | Low | Medium | M | Money data | Optional |
| 21 | Reading list with takeaways | Medium | Medium | M | Low | Optional |
| 22 | Wait 24 hours list for impulse buys | Low | Medium | S | Money data | Optional |
| 23 | Sleep and energy check, 1 to 5 | High | Medium | S | Health data | Optional |
| 24 | Sync with Google login | High | High | L | Cloud | High, after phase 2 |
| 25 | Online AI goal review | Low | Medium | L | Leaves device | Optional |

**Ideas most apps lack together:** 5, 10, 11 and 18. They all treat a bad day as information, not failure.

### Game system review

**Keep:** the daily cap, no punishment for missed days, rest days, the shield, and no XP for extra workouts. These already prevent overtraining for points.

**Change:**

- Count the week's *planned* workouts. A planned rest day should help the boss fight too.
- Reward *tracking* money and staying within plan. Never reward spending as little as possible.
- Never give XP for weight, calories or body measurements.
- After Rank S, add yearly **chapters** with a new theme and a keepsake. Don't reset progress.
- Give stats a purpose: each one unlocks a title, and MIND uses the lowest to suggest a surprise quest.
- Allow one surprise quest swap a day, and choose from more ideas.
- XP is honour based. That's fine for a personal app, but makes public leaderboards a bad idea.

---

## F. Competitors

I read search extracts of these pages, not every full review. Several are blogs from rival products, so treat them as signs, not proof.

| App | What people like | What they complain about | Lesson for SWARTHH |
|---|---|---|---|
| Habitica | Playful, social | Too complex, stress from losing health, tiring over time ([G2](https://g2.com/products/habitica-habitica/reviews), [Habi](https://habi.app/insights/habitica-alternatives/)), no offline support ([AlternativeTo](https://alternativeto.net/software/habitica/about)) | Never punish. Keep one simple game loop |
| Finch | Warm, gentle, a reason to return ([Slate](https://slate.com/technology/2026/09/finch-app-self-care-wellness-review.html)) | Upsells, crashes, too many prompts ([Trustpilot](https://www.trustpilot.com/review/finchcare.com), [FitCraft](https://getfitcraft.com/compare/finch-app-review)) | Kind wording, few prompts |
| Fabulous | Guided routines | Billing, cancelling, clutter ([HabitBox](https://habitbox.app/blog/fabulous-app-review), [Kimola](https://kimola.com/reports/unlock-insights-fabulous-app-user-feedback-report-google-play-154052)) | Be honest about money and leaving |
| Hevy | Fast logging, charts, records ([App Store](https://apps.apple.com/za/app/id1458862350), [Product Hunt](https://www.producthunt.com/products/hevy/reviews)) | Free plan limits | Match its logging speed, add progression |
| TickTick | Habits, calendar and focus timer together | Habit use often fades after about three weeks ([Asian Efficiency](https://www.asianefficiency.com/task-management/todoist-vs-ticktick/)), calendar sync ([ClickUp](https://clickup.com/blog/ticktick-vs-todoist/)) | Weeks 2 to 4 need special care |
| Todoist | Clean, quick typing | No habits or focus timer ([Todoist](https://www.todoist.com/inspiration/todoist-vs-ticktick)) | Keep adding things fast |
| Money Manager | Charts, accounts ([App Store](https://apps.apple.com/us/app/id564730202)) | Learning curve, paid sync, ads ([Grand Screen](https://grand-screen.com/apps/money-manager-expense-budget/)) | Simple entry, clear next step |

**Why people stop.** Industry figures quoted in one review say 69% of fitness apps are abandoned within 90 days ([scoping review](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC11694054/)). A study of 193 people found reasons including the effort of tracking, discomfort at seeing shortcomings, and curiosity being satisfied ([UW study](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC5428074/)). I found no direct study on broken streaks.

**What makes SWARTHH different:** body, mind and money in one place, giving **one honest plan for today** that fits your real time, explains itself, and works free, private and offline. Rivals mostly cover one area or charge for the advice.

---

## G. Brand and design

**The name.** It fits the idea well: in Hindi, *swarth* means self-interest, and SWARTHH turns that into healthy self-investment. Two honest cautions:

- In English, "swarthy" describes dark skin, so some people may misread it. Always show the tagline beside the name at first.
- In Hindi, *swarthi* is an insult. The story "selfish enough to grow, never at others' cost" must be visible, not hidden.

A quick search found no app or company with this name. That isn't a trademark check, so do one before paying for branding.

**Taglines.** Keep **"Be selfish enough to build yourself."** Alternatives: "Put yourself on the list." · "Your time. Your body. Your future." · "Selfish, in the right way."

**The two H's.** See the three sketches in [docs/swarthh-logo-concepts.svg](docs/swarthh-logo-concepts.svg).

- **A. Shared pillar (recommended).** Two H's stand on one post. The first has a level bar: *you*, your initial, solid. The second has a bar that steps up in amber: *who you're becoming*. It is compact enough for an app icon.
- **B. Solid and open.** The most readable, but the thin outline weakens at small sizes.
- **C. Hexagon.** Closest to today's badge, but may be confused with the rank badges.

These are sketches. The final letters should be drawn as shapes, not typed in a font.

**Visual identity.** Keep the deep indigo, amber and one colour per life area. To feel more premium: keep amber for the main action and earned rewards only, calm the smaller celebrations, and save the big animation for rank ups and finished goals.

**Mobile.** Keep five tabs. MIND should live at the top of Today, not in a sixth tab. Goals belong in Quests. Today should show the next action first, with level and boss below it. The focus ring needs a darker colour on light screens.

**Renaming safely.** The name Riseward appears in titles, messages and file names. The hidden storage name `kept` must stay as it is, or existing data would seem to vanish.

---

## H. Architecture

Keep the current design: plain HTML, CSS and JavaScript, no framework, no rewrite.

```
site/js/
  data/       exercises, messages (new)
  domain/     existing rules + goals.js, bills.js, training.js (new)
  mind/       facts.js → suggestions.js → rank.js, trained in a background worker (new)
  storage/    schema version 3, adapters, one-time safety copy before upgrading
  ui/         existing screens + mind cards, goals, review, onboarding
  sw.js, manifest.webmanifest  (in site/)  offline and install
```

**New saved data:** goals, bills, category limits, evening check-ins, tip feedback, last-backup date, and extra profile fields. All are added by an upgrade step that keeps every existing record, with tests using old backups.

**Cloud, when ready**

- **Split the data.** Today everything is one block. My heavy-use test gave 594 KB after a year and 1.8 MB after three. A Firestore document is limited to 1 MiB, so store records by month and not as one document.
- **Merging matters.** Two phones must combine changes, not overwrite each other. Undo (B1) must be fixed first.
- **Free limits:** 1 GiB stored, 50,000 reads and 20,000 writes a day ([Google](https://docs.cloud.google.com/firestore/quotas)).
- **Start with Google login only.** Phone login needs billing switched on: the first 10 messages a day are free, then about $0.07 each in India ([Google](https://cloud.google.com/identity-platform/pricing)).
- **Rules:** each person can read and write only their own folder. Test this with a second account.

**Privacy**

- The app stays fully usable without an account.
- Full export already exists. Add account deletion that also removes cloud data.
- Write a plain privacy policy before accounts open.
- India's data law treats under-18s as children who need verifiable parental consent, with main duties expected around May 2027 ([Hogan Lovells](https://www.hoganlovells.com/en/publications/indias-digital-personal-data-protection-act-2023-brought-into-force-)). The app accepts ages from 13, so **make cloud accounts 18+ at first**. This isn't legal advice.

---

## I. Roadmap

**Phase 1: trust.** Fix B1 to B13 and B16. Rename to SWARTHH with the new logo. Make it work offline and install. Add backup reminders and automated screen tests. *Done when: nothing can be lost by Undo, three years of data stays quick, and old backups still open.*

**Phase 2: useful every day.** Monthly spending guard, MIND morning top 3, minimum day, realistic-time check, evening check-in, and four-question onboarding. *Done when: each morning it gives a plan you agree with on most days.*

**Phase 3: goals and progress.** Goal coach, next weight and records, muscle balance (B14, B15), savings goals, weekly review, busy mode, achievements, units (B17).

**Phase 4: smarter and synced.** Finish-date predictions, better timing suggestions, put online, Google login, sync, privacy policy.

**Phase 5: later, if people ask.** Online AI review, push notifications, more languages, phone login, more exercises.

Use it yourself for two weeks after phase 2, before building phase 3. What you ignore is as useful as what you like.

---

## J. Honest verdict

**What's missing?** Direction. It records and rewards well, but rarely says what to do next. It also lacks goals with a finish line.

**What makes it useful daily?** Opening it in the morning and knowing your three things and your safe spending within ten seconds.

**What should MIND actually do?** Choose, explain and adjust. Not chat.

**What makes it stand out?** Not XP, which many apps have. It's one realistic plan across body, mind and money that is kind on bad days, private and free.

**What should we build next?** Phase 1, then the monthly spending guard and morning top 3.

**What should we avoid?** Public leaderboards, punishments, calorie counting, a chatbot, weight rewards, dozens of notifications, paid AI for basics, and a framework rewrite.

**Would I give it to other people today?** No. Fix B1 to B3 first. After phase 1, yes, to a few friends.
