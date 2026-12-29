# Changelog

## 1.0.0, 29 December 2026

**New**
- SWARTHH name, logo, icons and welcome screen
- Day and night modes with a switch on every screen, for phones and desktops
- MIND: at most three suggestions a day, each with a reason, a time and four answers
- Two models that train on the device, with a developer page for their scores
- Goals with small stages and coaching, weekly review, optional evening notes
- Health page: BMI guide for adults, recovery advice, deleting health details
- RESET: five games, five exercises, private writing, My Reset Kit, help numbers
- Starting questions, one at a time, that end in a training plan and a few small quests
- Hybrid training: gym and home days take turns, and one tap says where you are today
- A plan from goal, experience, time, equipment and painful areas. Every day can be edited, with your own exercises. BMI can only make the start gentler
- All RESET games share 30 minutes a day. Exercises, writing and help stay open
- Today's wins, a kind line each day, personal bests and 12 milestones
- Units (kg or lb) and date order
- Offline use, installing, safe updates, confirmed backups, monthly bills, Undo

**Fixed**
- All findings B1 to B17 of the audit. `docs/PHASE1_LOG.md` has B1 to B16
- A forecast far below zero was shown as 0. It now falls back to the simple average
- MIND never suggested a planned workout to someone with 30 minutes a day
- Opening a RESET game right after closing another could leave it blank
- "This is killing me" was treated as a sign of danger

**Data**
- Format version 4. Older data is upgraded on opening, after a safety copy
