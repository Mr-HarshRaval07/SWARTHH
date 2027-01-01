# Data and privacy

SWARTHH has no server, no account, no analytics and no adverts. Your entries never leave the browser unless you save a file.

## Where data is

| What | Where |
|---|---|
| Quests, to-dos, money, plans, goals, notes, My Life, breaks, easy days, challenges, settings | `localStorage`, key `kept`, as one versioned record (format 8) |
| Safety copies | `localStorage`, beside the data. Kept until you delete them in Profile |
| Learned model numbers | `localStorage`, key `kept-models` |
| Receipt pictures | IndexedDB, `swarthh-receipts` |
| Breaks and easy days | Only the dates, in the same record. SWARTHH doesn't ask for or store a reason |
| The app's own files | The service worker cache. It holds only files of the site, never your entries |

**None of this is encrypted or locked with a password.** Anyone who can open this browser, or a backup file, can read it. Browsers may also clear site data, so save backups.

## Rules in the code

- Every value from storage or a file is checked against a list of allowed fields before use. Text is escaped before it is shown.
- Data from a newer version, or data that can't be read, is left untouched and the app stops writing until you decide.
- Every upgrade, restore and fresh start makes a safety copy first.
- The learning models see only habit days, quest schedules, workout days, and expense amounts, dates and bill marks. They never see weight, BMI, injuries, moods, My Life or notes. Tests check this.
- One small helper, the category guess, learns from expense notes. It also runs on the device.
- Notifications say only that a timer reached its next step, or that something you planned is due. They never name it.
- Moods and RESET writing are not stored unless you tap Keep. Words in Let It Go and the feeling in "Make my day better" are never stored.
- MIND may say that My Life holds a plan. It never shows the text.
- "Delete my health details" removes age, height, weight and painful areas, also from an open workout. Older backups and safety copies still hold them.

## Invitations and messages

- SWARTHH never sends anything itself. You see the whole message first, can change it, and send it in an app you choose. That app and its rules then apply.
- An invitation link holds only the kind of challenge, the number of days and, for your own challenge, its name. That part comes after "#", so browsers don't send it to the web server. Whoever gets the link can read it.
- "Report a problem" adds the SWARTHH version and the kind of device, such as "Android, browser". You can delete that line.

## Receipts

- A picture is drawn again as a smaller JPEG, at most 1,280 pixels on the long side (a little more for long bills). This removes hidden details such as the place. The original file is not kept.
- Limits: 15 MB for the chosen file, 2 MB for the stored picture, 60 MB for all.
- A removed picture stays in the browser for about a week, so Undo works in every open tab. Then it is deleted, unless a safety copy still mentions it.
- Backups include the pictures. If they can't be read, SWARTHH offers a backup without them and says so.

**Why there is no automatic reading (OCR).** Tesseract.js, the usual free choice, has a core package of about 30 MB unpacked. It would make every visitor download many megabytes and need a looser security policy. The text detector built into some browsers isn't stable or widely available. Paid services are ruled out by the zero-cost rule and would receive private receipts. Instead, phones can copy text from a photo, and SWARTHH reads the pasted text on the device. Everything it finds is a suggestion to check.
