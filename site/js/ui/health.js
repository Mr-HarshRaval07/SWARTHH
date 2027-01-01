import { RECOVERY_TEXT, bmi, recovery } from '../domain/healthEngine.js';
import { goodToKnow } from './learn.js';
import { button } from './common.js';

const RANGE = {
  below: ['Below the usual adult range', 'This can have many reasons. It is worth a calm talk with a doctor or dietitian, especially if your weight changed without you trying.'],
  usual: ['Within the usual adult range', 'BMI says nothing about fitness, muscle or how you feel, so keep looking after those too.'],
  above: ['Above the usual adult range', 'BMI counts muscle and fat the same way, so it can mislead. A doctor can tell you what it means for you.'],
  'well-above': ['Well above the usual adult range', 'A doctor can check what this means for you and suggest a pace that is safe. There is no need for quick or strict changes.'],
};
function bmiCard(profile) {
  const b = bmi(profile);
  const body = { missing: `<p>Add your height and weight to see it. Both are optional and stay on this device.</p>${button('Add my details', 'profile', { cls: 'accent' })}`,
    'no-age': `<p class="total num">${b.value}</p><p>SWARTHH doesn't know your age, so it can't say what this number means. Adult ranges are wrong for children and teenagers.</p>${button('Add my age', 'profile')}`,
    young: `<p class="total num">${b.value}</p><p>Adult ranges don't apply below 20. For young people a doctor compares BMI with others of the same age, so ask one if you are curious or worried.</p>` }[b.status]
    ?? `<p class="total num">${b.value}</p><p><span class="badge ${b.range === 'usual' ? 'model' : ''}">${RANGE[b.range][0]}</span></p><p>${RANGE[b.range][1]}</p>
      <div class="scale" role="img" aria-label="Your BMI is ${b.value}. The usual adult range is 18.5 to 24.9."><i style="left:${Math.min(98, Math.max(2, ((b.value - 14) / 22) * 100))}%"></i></div><p class="muted small">The usual adult range is 18.5 to 24.9. For people of South Asian background, doctors often use a lower upper limit, around 23.</p>`;
  return `<section class="card stack" id="bmi"><h2>BMI guide</h2>${body}<p class="muted small">BMI is a quick screening number: weight in kilograms divided by height in metres, twice. It is not a diagnosis.</p></section>`;
}
export function healthScreen({ state, today }) {
  const r = recovery(state, today), p = state.profile, stored = p && (p.age !== null || p.height !== null || p.weight !== null || p.injuries.length);
  return `<h1 class="full">Health</h1>${bmiCard(p)}
  <div class="stack column"><section class="card stack"><h2>Recovery</h2><p>${r.status === 'done' ? 'You trained today. Food, water and sleep do the rest.' : r.status === 'rest' ? `<strong>A rest day is a good idea.</strong> ${RECOVERY_TEXT[r.reason](r)}` : r.last ? `You've had ${r.since === 1 ? 'a day' : `${r.since} days`} since your last workout. Train if you feel well.` : 'No workouts logged yet.'}</p><p class="muted small">Pain means stop, not push through. If it stays, see a doctor or physiotherapist.</p><div><a class="btn" href="#train">Open training</a></div></section>
    <section class="card stack"><h2>Eating well, in general</h2><ul><li>Vegetables or fruit with most meals.</li><li>Some protein each time, such as dal, eggs, curd, fish or beans.</li><li>Whole grains more often than refined ones.</li><li>Water through the day, and more in the heat.</li></ul><p class="muted small">General information only. SWARTHH doesn't suggest supplements, medicines or target weights.</p><div>${button('Nutrition habits', 'nutrition')}</div></section></div>
  <section class="card stack full"><h2>Your health details</h2><p>Age, height, weight and painful areas are optional. They are used only for this page and to leave out exercises. The learning models never see them, and they stay on this device.</p><div class="row wrap start">${button('Edit', 'profile')}${stored ? button('Delete my health details', 'dropHealth', { cls: 'danger' }) : ''}</div></section>
  ${goodToKnow('health')}`;
}
