# SWARTHH: level-up self-discipline website

This is the first plan, kept as a record. The site has moved on since: [README.md](README.md) and [CHANGELOG.md](CHANGELOG.md) describe what exists now.

## 1. Idea

A website that turns self-discipline into a game. Workouts, reading, meditation, habits and careful spending all earn XP. XP raises your level, rank and stats.

- Made for phones first. It can be added to the iPhone or Android home screen and opened like an app.
- No app store, Mac or developer fee is needed.
- It does not block other apps, because websites can't do that.

## 2. Current status

**Built, on this PC only**
- All five screens, with demo data
- XP, ranks, stats, quests, weekly boss and streak shield
- Injury-filtered workouts with 24 exercises from 5 sources
- Expenses, monthly bills, burn-rate warning, CSV and JSON export
- Reminders while open, and calendar files for phone alarms
- Nutrition habits
- Four predictions, each tested against a simple average

**Not built yet**
- Google and phone login, and online saving
- Putting the site online

README.md has the technical notes. Where it differs from this plan, README.md is right.

## 3. Version 1 features

### Login
- Google login first, phone number login later.
- No email and password option.

### Your details
Asked once after the first login, and editable later:
- Age, height and weight
- Goal: build muscle, lose fat, get stronger or stay active
- Experience: beginner, intermediate or advanced
- Injuries or pain areas
- Place: gym or home
- Equipment available
- Workout days per week

### Workouts
- Only shows plans that match your details.
- Each exercise has steps, sets, reps, common mistakes and a link to its source.
- Rest timer between sets, and a log of sets, reps and weight.
- Exercises that strain a listed injury are left out, with advice to see a doctor.

### Daily quests
- **Reading and meditation:** run on a timer.
- **Workout:** completed by logging sets.
- **Other habits:** completed with a tap.
- Each quest can repeat on chosen weekdays.

### Expenses
- Amount, category, note and date
- Categories: Food, Transport, Bills, Shopping, Health, Study, Fun, Other
- Monthly budget, and a safe amount to spend each day
- Monthly totals and spending by category

### Screens
| Screen | Shows |
|---|---|
| Today | Level, today's quests, boss health and spending today |
| Train | Today's workout, exercise guides and history |
| Quests | All habits, streaks and the last 7 days |
| Money | Budget, expenses and predictions |
| Profile | Rank, stats, your details, settings and backup |

## 4. Game rules

These numbers are starting values and can be tuned after testing.

### XP
| Action | XP |
|---|---|
| Finish a workout | 40 |
| Reading | 1 per minute, up to 30 a day |
| Meditation | 2 per minute, up to 20 a day |
| Other habit | 10 each, first 3 a day |
| Stay within the daily budget | 10 |
| Surprise quest | 20 |

The most you can earn in a normal day is 150 XP. The caps stop people overdoing one thing or adding easy habits just for points.

### Levels
XP needed to go from level L to the next level: `100 + 10 x (L - 1)`

### Ranks
| Rank | Starts at level | Total XP | Days at 100 XP a day |
|---|---|---|---|
| E | 1 | 0 | 0 |
| D | 10 | 1,260 | about 13 |
| C | 20 | 3,610 | about 36 |
| B | 35 | 9,010 | about 90 |
| A | 50 | 16,660 | about 167 |
| S | 70 | 30,360 | about 304 |

### Stats
| Stat | Grows from |
|---|---|
| Strength | Workouts |
| Mind | Reading |
| Calm | Meditation |
| Wealth | Staying within budget |

A stat rises by 1 for every 10 XP earned in its area. Other habits add XP but don't raise a stat.

### Weekly boss
- A new boss appears every Monday.
- Its health is 70% of the XP from your planned quests that week.
- Every XP you earn does 1 damage.
- Beating it gives 100 bonus XP. Losing has no penalty.

### Streaks
- A streak counts scheduled days completed in a row.
- One streak shield a week protects a missed day.
- Rest days never break a streak.

### Surprise quest
One optional challenge a day, such as a 10-minute walk or a no-spend evening.

## 5. Machine learning

| Prediction | Method | Learns from | Starts working |
|---|---|---|---|
| Expense category | Naive Bayes text classifier | Your notes and chosen categories | About 30 expenses |
| Month-end spending | Regression | Daily spending and day of month | 3 to 4 weeks |
| Unusual expense | Outlier detection using the median | Past amounts in the same category | About 30 expenses |
| Habit you may miss today | Logistic regression | Weekday, streak and recent completions | 3 to 4 weeks |

The start times are estimates.

- Models run in the browser, so there is no AI fee.
- Before there is enough data, simple averages are used and labelled as such.
- Each prediction is tested against a simple average on past data. If it isn't better, the average is shown.
- You can correct any suggested category, and the model learns from it.

## 6. Workout sources

| Source | Planned use | Checked |
|---|---|---|
| [Mayo Clinic](https://www.mayoclinic.org/healthy-lifestyle/fitness/in-depth/weight-training/art-20045842?p=1) | Safe weight training technique | Found in search |
| [NHS](https://www.nhs.uk/live-well/exercise/physical-activity-guidelines-for-adults-aged-19-to-64/) | Activity guidelines for adults | Found in search |
| [CDC](https://cdc.gov/physical-activity-basics/guidelines/adults.html) | Weekly activity targets | Found in search |
| [NSCA](https://www.nsca.com/uploadedFiles/NSCA/Resources/PDF/Publications/basics_of_strength_and_conditioning_manual.pdf) | Strength training basics | Found in search |
| ACE | Exercise steps | Not yet |
| ACSM | Training guidelines | Not yet |
| NASM | Exercise steps | Not yet |

- Instructions are written in original words, never copied, and link to the source.
- Every source page is read before its exercise is added.
- CDC guidance for adults is at least 150 minutes of moderate activity and 2 days of muscle strengthening a week.
- The site gives general fitness information, not medical advice.

## 7. Technology

| Part | Choice |
|---|---|
| Website | HTML, CSS and JavaScript, with no framework |
| Works offline | Service worker and web app manifest |
| Login | Firebase Authentication |
| Online database | Cloud Firestore |
| Machine learning | JavaScript, running in the browser |
| Hosting | Firebase Hosting |
| Tests | Node.js built-in test runner |

### How it fits together
```
Phone browser or home screen app
        |
Screens: Today, Train, Quests, Money, Profile
        |
Game rules + workout picker + ML models (all in the browser)
        |
Copy saved on the phone (works offline)
        |
Firebase: login and online database
```

### Data saved for each user
| Data | Fields |
|---|---|
| Profile | Age, height, weight, goal, experience, injuries, place, equipment, days |
| Quests | Name, type, weekdays, target, completed days |
| Workout logs | Date, exercise, sets, reps, weight |
| Expenses | Amount, category, note, date |
| Game | XP history, shields, boss results |
| Settings | Currency, monthly budget |

### Privacy and safety
- Each person can read and change only their own data, enforced by database rules.
- Health and spending data is never sold or used for ads.
- Users can download or delete all their data.
- A privacy page is needed before the public launch.

## 8. Costs

| Item | Cost |
|---|---|
| Building and testing on this PC | Free |
| Google login, database and hosting | Planned on Firebase's free plan. Check its limits before launch |
| Phone login | [First 10 SMS a day not billed](https://cloud.google.com/identity-platform/pricing), then about $0.07 each in India. Needs a [billing account](https://firebase.google.com/pricing) |
| Custom domain | Optional, paid yearly |

Prices can change, so check the linked pages before launch.

## 9. Build order

1. Quests, XP, ranks and the weekly boss, added to the current draft
2. Your details and workouts
3. Machine learning predictions
4. Google login and online saving (you create a free Firebase project)
5. Test on a real iPhone
6. Put it online
7. Phone login (you add a billing account)

## 10. Not in version 1

- Friends and leaderboards
- Diet plans
- Reminders and notifications
- App blocking
- App Store and Google Play versions
