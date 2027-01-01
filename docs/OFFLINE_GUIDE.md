# Offline guide

Open SWARTHH once with internet. After that, the whole app is saved in the browser and opens without a connection.

| Works offline | Needs internet |
|---|---|
| Today, MIND, weekly review and goals | The first visit |
| Quests, to-dos, timers, XP, bosses and streaks | Getting a new version |
| Workouts and health pages | Links to exercise sources |
| Expenses, bills, budget and forecasts | |
| Training both models | |
| Starting questions, training plan and its editor | |
| All ten RESET games with their 30-minute daily limit, exercises and writing | |
| Timers, meditation and every sound | |
| The Daily Code lessons and My Life | |
| Receipt pictures and reading pasted text | |
| Backups, restore, CSV and calendar files | |

A phone call to 112 or 14416 needs a phone signal, not internet.

## What the app tells you

- The sidebar shows **Online** or **Offline, changes saved on this device**. Phones show a notice only when offline.
- Nothing waits to be sent, because there is no server. Going back online can't create duplicates.

## Installing

- **Chrome or Edge:** Profile shows an install button when the browser offers it.
- **iPhone:** Safari, Share, "Add to Home Screen". This was written from Apple's documented steps and has not been tried on an iPhone.

Installing needs a secure address: `https`, or `localhost` on your own PC.

## Keeping data safe

Browser storage is **not** guaranteed to be permanent. Clearing site data deletes it, and Safari may remove data from sites that aren't used for a while. Save a backup file regularly. Today reminds you.

Data and backup files are not encrypted. Anyone who can use the device or open the file can read them.

## For developers

After changing anything in `site/`, run `node tools/stamp.mjs`. It records a fingerprint of every file, and a test fails when it is out of date. New versions are downloaded and checked in full before they replace the old one.
