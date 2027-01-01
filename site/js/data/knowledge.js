/**
 * Short, plain answers for every part of SWARTHH. Numbers name where they come from, and each source was checked in January 2027.
 * General information only. Nothing here is medical or financial advice.
 */
const SOURCES = {
  slack: ['UCLA Anderson Review: Emergency reserves', 'https://anderson-review.ucla.edu/emergency-reserves/'], list: ['Scullin and others, 2018: Bedtime writing', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC5758411'],
  move: ['World Health Organization: Physical activity', 'https://www.who.int/news-room/fact-sheets/detail/physical-activity'], food: ['World Health Organization: Healthy diet', 'https://www.who.int/news-room/fact-sheets/detail/healthy-diet'],
  sleep: ['CDC: About sleep', 'https://www.cdc.gov/sleep/about/'], calm: ['NCCIH: Meditation and mindfulness', 'https://www.nccih.nih.gov/health/meditation-and-mindfulness-effectiveness-and-safety'],
  habit: ['British Psychological Society: How to form a habit', 'https://bps.org.uk/research-digest/how-form-habit'], progress: ['American Psychological Association: Monitoring progress', 'https://www.apa.org/news/press/releases/2015/10/progress-goals'],
  plan: ['Gollwitzer and Sheeran, 2006', 'https://kops.uni-konstanz.de/entities/publication/2e749bfb-8533-437c-8203-7e788c910c5f'], upi: ['NPCI: UPI safety', 'https://npci.org.in/what-we-do/upi/upi-safety-shield'], cyber: ['National Cyber Crime Reporting Portal', 'https://cybercrime.gov.in'],
};
const T = (ask, say, source) => ({ ask, say, source: SOURCES[source] ?? null });
export const KNOWLEDGE = {
  quests: ['Habits and quests', [
    T('How long does a habit take?', 'Longer than the famous 21 days. In one study people needed about 66 days on average, and it ranged from 18 to an estimated 254. Simple habits came faster than hard ones.', 'habit'),
    T('Does one missed day ruin it?', 'No. In the same study a single missed day made no real difference. What counts is starting again soon, and the streak shield here covers one missed quest a week.', 'habit'),
    T('What if I am ill, travelling or in exams?', 'Take a break on this page. Your quests rest and no streak ends. In studies, people whose goals had a few planned days of slack were more likely to keep going after a miss.', 'slack'),
    T('What is an easy day?', 'On a low day, tap “I\'m low today” on Today. Reading and meditation shrink to about a quarter and counts to half, and they still count. Water and protein goals stay the same, because your body needs them on hard days too.'),
    T('What makes a habit easier to start?', 'Decide when and where: “After I brush my teeth, I read two pages.” Across 94 tests, plans like this helped people reach their goals clearly more often than a good intention alone.', 'plan'),
    T('How many quests are enough?', 'Begin with one to three. A quest should be small enough to do on a bad day. Once it feels automatic, make it bigger or add another.'),
    T('Quest, goal or to-do?', 'A quest repeats, like reading every evening. A goal has an end and stages, like passing an exam. A to-do is for one day only, like cleaning your room. It is on Today and has no streaks or points.'),
  ]],
  train: ['Training', [
    T('How much movement is recommended?', 'For adults, 150 to 300 minutes of moderate activity a week, such as brisk walking, or 75 to 150 minutes of hard activity. Add exercises for all the large muscles on two or more days. Anything is better than nothing.', 'move'),
    T('How hard should it feel?', 'In moderate activity you can talk but not sing. In strength training, stop a set when one or two clean repetitions are still left. Good form comes before more weight.'),
    T('When do I add weight or repetitions?', 'When you reach the top of the repetition range in every set with good form, on two workouts in a row. Then add the smallest step you can.'),
    T('Why warm up?', 'Five easy minutes prepare your joints and muscles. March on the spot, circle your arms, and do the first exercise slowly with little or no weight.'),
    T('Sore or injured?', 'A dull ache a day or two after something new is common and passes. Sharp pain, swelling or pain in a joint means stop. If it stays, see a doctor or physiotherapist.'),
  ]],
  money: ['Money', [
    T('What does “safe to spend” mean?', 'SWARTHH takes your monthly budget, sets aside your bills, subtracts what you already spent, and shares the rest over the days that are left.'),
    T('How do I choose a budget?', 'Write down everything for two or three weeks first, without changing anything. Then set a budget a little below what you really spend. One you can keep is better than a strict one you drop.'),
    T('How can I spend less without feeling it?', 'Wait one day before buying anything you didn\'t plan. Look through your subscriptions once a month. Carry water and a snack when you go out.'),
    T('What about emergencies?', 'Put a small fixed amount aside right after money arrives, not at the end of the month. One month of basic costs is a good first target.'),
    T('How do I spot a payment scam?', 'In India, a UPI PIN is only for sending money. You never need it to receive any. Nobody honest asks for your PIN or a one-time code.', 'upi'),
    T('I lost money to a fraud. What now?', 'In India, call 1930 as soon as you can and report it at cybercrime.gov.in. Then tell your bank. In another country, call your bank first.', 'cyber'),
  ]],
  goals: ['Goals', [
    T('Why split a goal into stages?', 'A large goal doesn\'t tell you what to do this evening. A stage does. Name each one so that you can say clearly whether it is done.'),
    T('Does keeping track really help?', 'Yes. A review of 138 studies found that people who checked their progress more often reached their goals more often, and writing it down helped further.', 'progress'),
    T('I keep putting it off. What can I do?', 'Make the start tiny: open the book, write one line, work for five minutes. You may stop after that. Often you won\'t want to.'),
    T('What if I\'m behind?', 'Change the plan, not your opinion of yourself. Move the date, drop a stage, or make the next one smaller.'),
  ]],
  health: ['Health and sleep', [
    T('How much sleep do I need?', 'Most adults need at least 7 hours a night. Teenagers need more.', 'sleep'),
    T('What helps me sleep?', 'Go to bed and get up at the same time, weekends too. Keep the room dark, quiet and cool, and devices out of reach. Avoid large meals, caffeine and alcohol before bed.', 'sleep'),
    T('Does writing things down before bed help?', 'It may. In a small sleep-lab study of 57 young adults, those who spent five minutes writing a to-do list fell asleep about nine minutes sooner than those who wrote about finished tasks. Being exact helped more. You can try it with “Clear my mind” on the Reset page.', 'list'),
    T('What is a healthy diet, in numbers?', 'For adults: at least 400 g of fruit and vegetables a day, less than 5 g of salt (about a teaspoon), and less than a tenth of your energy from added and other free sugars.', 'food'),
    T('I sit all day. What helps?', 'Stand up once in a while, take calls walking, and use the stairs. Short walks count towards the weekly minutes too.', 'move'),
    T('When should I see a doctor?', 'When something worries you, gets worse, or lasts longer than you expected. An app can\'t examine you.'),
  ]],
  reset: ['Stress and low days', [
    T('Why does slow breathing help?', 'Breathing out slowly gives your body a signal that there is no hurry. Two minutes are enough to try it. If it makes you dizzy, breathe normally.'),
    T('Why would a game help?', 'A simple, gentle task gives a busy mind somewhere to rest for a moment. It doesn\'t solve a problem, but it can make the next step easier. That is also why all games share 30 minutes a day.'),
    T('What can I do about thoughts that go round and round?', 'Write them down, then sort them: can I do something about this today? If yes, choose one small step. If no, let it wait until a time you choose.'),
    T('When is it more than a bad day?', 'If you feel low or anxious most days for two weeks or more, or you can\'t manage everyday things, talk to a doctor or counsellor. In India, Tele-MANAS on 14416 is free, day and night.'),
  ]],
  meditate: ['Meditation', [
    T('What does meditation do?', 'Studies suggest it can ease stress, anxiety and low mood for some people, and may help with sleep. Results differ, and it doesn\'t replace treatment.', 'calm'),
    T('My thoughts won\'t stop. Am I doing it wrong?', 'No. Noticing that you drifted away and coming back is the exercise. Coming back twenty times is twenty repetitions.'),
    T('How long should I sit?', 'Three to five minutes on most days is a good beginning. Regular and short is easier to keep than long and rare.'),
    T('Can it feel bad?', 'For some people, yes. In a review of studies about 8 in 100 had an unpleasant effect. If that happens, open your eyes, move around and stop. Nobody has to meditate.', 'calm'),
  ]],
  app: ['How SWARTHH works', [
    T('What earns XP?', 'Workouts earn 40, reading 1 a minute (up to 30), meditation 2 a minute (up to 20), and habits and challenges 10 each for the first three a day. The surprise quest earns 20 and a day within budget 10.'),
    T('What is the boss?', 'The week as a monster. Every XP you earn deals one damage. If its health reaches zero by Sunday you get 100 XP. If not, nothing bad happens.'),
    T('What does “Trained on your data” mean?', 'Two small models learn from your own habits and spending, on your device. They are shown only when they beat a simple average on your past data. Otherwise you see the average.'),
    T('Where is my data?', 'Only in this browser on this device. Nobody else can see it, and nobody can bring it back for you. Save a backup file from Profile now and then.'),
    T('How do reminders work?', 'While SWARTHH is open it tells you when a quest is due. Once it is closed, a website can\'t, so add your quests to your phone\'s calendar. The button is on the Quests page.'),
  ]],
};
