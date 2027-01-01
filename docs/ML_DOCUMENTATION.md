# The two models

Both are written from scratch in `site/js/ml/` and train in a background worker on the device. Nothing is sent anywhere.

**Never used for learning:** weight, height, BMI, age, injuries, moods, names, and anything the user wrote. `trainingData()` removes them, and a test checks it. Days on a break are left out of learning unless the quest was done anyway. The worker gets only the dates of a break, because SWARTHH never asks for a reason.

## Model 1: will this habit get done? (logistic regression)

It estimates the chance that an open habit is done in the morning, afternoon or evening. The chance for the whole day is 1 minus the chance of missing every part that is left.

- **Seven inputs:** afternoon, evening, weekend, how often it was kept in the last 7 times, how often it is usually done in this part of the day, the usual rate on this weekday, and the current run (up to 14).
- **Formula:** chance = 1 / (1 + e^-(weights · inputs + bias)).
- **Training:** batch gradient descent on log loss, with a small penalty on large weights (L2 = 0.01).
- **Needs:** 21 days with recorded times, 60 rows, and enough of both outcomes.
- **Rival:** how often that habit was done in that part of the day before. The model must beat its log loss by at least 1%.

Days when SWARTHH was not opened and nothing was recorded are left out. Nobody knows what happened on them, so they are not misses. Times are recorded only since data version 4, so learning starts there. Older history still feeds the simple average.

## Model 2: how much more will be spent this month? (linear regression)

- **Six inputs:** spent so far, days left, weekend days left, average day so far × days left, last 7 days' average × days left, and what is usually spent after this day of the month.
- **Training:** solved directly with the normal equations and Gaussian elimination, with a small L2 penalty of 0.05.
- **Needs:** 5 finished months. A month joined halfway or barely recorded doesn't count.
- **Rival:** average day so far × days left. The model must beat its average error (MAE) by at least 3%, and its RMSE too.
- **Bills** are known amounts, so they are left out of learning and added exactly.
- **One-off purchases,** such as a phone, are cut to a normal size for learning, but stay in the scoring.
- A forecast far below zero, or above 1.5 times the most ever spent in a month, is never shown. The simple average is used.

## Fair checking

- Data is split by time. A model is only scored on days or months after the ones it learned from.
- The budget model is checked month by month: each month is predicted by a model that saw only earlier months.
- If a model doesn't beat its rival, the rival is used and the badge says "Simple average". Below the minimum, the badge says "Not enough data yet".
- A test changes future days and confirms that no earlier row changes.

## Results on demo data

These come from **invented demo data**, measured on 30 December 2026. The patterns were put into that data on purpose: weaker weekends, and more spending in the first ten days of a month. **They show that the code works. They say nothing about real people.** The demo moves with the date, so other days give different numbers: a day earlier, log loss was 0.171 against 0.205 and MAE ₹435 against ₹1,601.

`npm run evaluate` prints these scores again. Add another day to try it, such as `npm run evaluate 2026-12-29`.

| Habit model (698 training rows, 245 validation rows) | Model | Rival |
|---|---|---|
| Log loss (lower is better) | 0.199 | 0.212 |
| Accuracy | 92.2% | 91.8% |
| Precision | 82.7% | 78.3% |
| Recall | 93.1% | 100.0% |

| Budget model (6 checked months, 165 validation rows) | Model | Rival |
|---|---|---|
| Average error (MAE) | ₹521 | ₹1,567 |
| RMSE | ₹856 | ₹2,102 |

The rival has better recall for habits. There are no results from real users yet.

## When training happens

On opening, if a new day has started and 15 records were added, or after 7 days. A tap never starts it. The demo took about 0.1 seconds. Parameters are saved under `kept-models`, and only a new `MODEL_VERSION` or changed data replaces them.

Scores and learned weights are under Profile, "Developer: model evaluation". That page shows totals only.

Two small helpers are not counted as models here: a word-based guess for expense categories, and a check for unusually large expenses.
