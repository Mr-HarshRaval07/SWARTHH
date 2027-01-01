# Changelog

## 1.4.1, 1 January 2027

**Better**
- A shared link shows a picture, a title and a short description in apps that support it
- Challenges is in the side menu on computers
- "Talk to Harsh" in Good to know opens that card directly
- "Done for today" lines up with the rest of a challenge

## 1.4.0, 1 January 2027

**New**
- Challenges: 3, 7, 14 or 30 days of moving, reading, talking to someone, tidying, looking after yourself, or your own idea. The ready-made ones bring a small idea for each day. Any days count, and a missed one costs nothing
- Invite a friend to a challenge with a link, by sharing, copying or WhatsApp. The message can be changed, and the link never holds anyone's progress
- "Talk to Harsh" in Profile: say hello, report a problem or suggest an idea by email. It opens your own email app, and SWARTHH sends nothing by itself
- Profile shows which version of SWARTHH this is

**Data**
- Format 8 adds challenges. Older data is upgraded on opening, with a safety copy first

## 1.3.1, 1 January 2027

**Fixed**
- Clear my mind: words about suicide or self-harm are never turned into a to-do, and the help numbers stay on every page that follows
- Clear my mind says "written down" only when it was really saved. Otherwise the words stay in the box
- The weekly boss gets weaker with every day of a break, so being ill can't make it impossible to beat
- After a form closed, keyboard and screen-reader users could lose their place
- "Take a break" is also offered on easy days and free days
- Breaks that overlap become one, and earlier breaks can be changed or deleted on Quests

## 1.3.0, 1 January 2027

**New**
- Breaks for illness, exams or travel: quests rest and streaks stay safe. A break can be planned, left open, or started up to 14 days ago. No reason is asked
- Easy day: "I'm low today" makes the day's goals smaller, and they still count. Water and protein goals stay whole
- "Clear my mind" in the evening and on RESET: each line becomes a to-do for after you sleep, followed by slow breathing or rain
- Streaks can be hidden in Profile

**Better**
- Kinder words: "Still open" instead of "Overdue", and "Ready to start again. Your best is 17." instead of "0 in a row"
- "Make my day better" can offer a smaller day when you are tired
- Three more answers in Good to know

**Data**
- Format 7 adds breaks, easy days and one setting. Older data is upgraded on opening, with a safety copy first

## 1.2.0, 1 January 2027

**New**
- To do today: one-off tasks without XP, streaks or penalties. Unfinished ones wait until you move or remove them
- Three games: Let It Go, Calm Chimes and Bubble Wrap. Ten in total, still sharing 30 minutes a day
- Soft sound effects in every game, calculated on the device. Off until you say yes, and the answer is remembered
- "Make my day better": say how you feel and get one small thing to do. The feeling is not stored
- "Good to know": short answers on Quests, Train, Money, Goals, Health, RESET, Meditate and Profile, with sources where a fact comes from research
- Reminders card on Quests: a message while the app is open, an optional notification, or one calendar reminder a day

**Better**
- Start opens a large countdown, and a bar on every screen shows what is running
- Undo appears after a tick. "Ask before ticking" can be switched on in Profile
- Today starts with the next step, quests and to-dos
- The Daily Code opens with one small idea and four doors instead of a long list

**Fixed**
- The timer started further down the page, so Start seemed to do nothing
- Meditation said 1 to 30 minutes. It is 1 to 180

**Data**
- Format 6 adds to-dos and two settings. Older data is upgraded on opening, with a safety copy first

## 1.1.0, 30 December 2026

**New**
- Six themes, each for day and night
- My Life, a private page for ambitions, memories, places, hobbies and reasons
- Receipt pictures for expenses, and filling the form from pasted receipt text
- One timer for running, study, reading and more, with rounds and breaks. Workout clock, rest timer and timed holds
- Meditation from 1 to 180 minutes, with a breathing circle
- Nine ambient sounds, calculated on the device
- RESET: Rain Window, Slow Waves, mindful movement, sound, and skipping the mood question
- The Daily Code: 39 short lessons in ten collections
- MIND can suggest a lesson a day, if switched on, and a first goal
- Live on GitHub Pages, published by a manual workflow

**Better**
- Today shows quests before insights. Long lists of expenses and workouts fold away
- Keyboard focus stays where it was after changes, returns after forms, and goes to the title of a new screen
- Messages show inside open forms and games

**Fixed**
- A session title with HTML in it was shown as HTML
- "Start fresh" made no safety copy for someone who only had notes, lessons or favourites
- A problem with receipt storage could block every backup
- A session that ended yesterday was counted for today if saved later
- Deleting health details left the painful area in an open workout
- A second open tab could delete a picture that Undo still needed
- "Not today" was forgotten for one suggestion
- The volume slider had no visible track
- Two surprise quests didn't fit the safety rules about spending and drinking
- The number of matching lessons, read by screen readers, went blank if the screen redrew after a search

**Data**
- Format version 5. Older data is upgraded on opening, after a safety copy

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
- Undo reverses only the action it belongs to, and never erases newer entries
- Data from a newer version, or damaged data, locks the app instead of being overwritten
- The Today screen stays fast with years of history
- Reporting a painful area also updates a workout that has already started
- Amounts such as "12,50" are read correctly, or the form asks
- Monthly bills survive renaming and skipped months
- Demo data is kept apart from real data
- Restoring a quest keeps its weekdays
- A forgotten expense can be added before the day's budget result is final
- A forecast far below zero was shown as 0. It now falls back to the simple average
- MIND never suggested a planned workout to someone with 30 minutes a day
- Opening a RESET game right after closing another could leave it blank
- "This is killing me" was treated as a sign of danger

**Data**
- Format version 4. Older data is upgraded on opening, after a safety copy
