import { readReceipt } from '../domain/receiptText.js';
import { editable } from '../domain/budgetEngine.js';
import { ReceiptError, hashOf, shrink } from '../storage/receipts.js';
import { newId } from '../storage/schema.js';
import { $, dateText, esc } from './common.js';

const pickers = () => `${matchMedia('(pointer: coarse)').matches ? '<label class="btn file">Take a photo<input type="file" accept="image/jpeg,image/png,image/webp" capture="environment" data-receipt-file></label>' : ''}<label class="btn file">Choose a picture<input type="file" accept="image/jpeg,image/png,image/webp" data-receipt-file></label>`;
export const receiptPart = (old) => `<details id="receipt" ${old?.receipt || old?.details ? 'open' : ''}><summary>Receipt</summary><div class="stack">
  <div data-receipt-view></div><div class="row wrap start">${pickers()}</div>
  <p class="small" data-receipt-note role="status"></p>
  <details id="receipt-text"><summary>Fill this in from the receipt's text</summary><div class="stack tight"><p class="muted small">SWARTHH doesn't read pictures by itself. On most phones you can: open the photo, hold a finger on the text, copy it, and paste it here. It is read on this device and then forgotten.</p>
    <label class="field"><span>Text from the receipt</span><textarea rows="4" maxlength="5000" data-receipt-text></textarea></label><div><button type="button" class="btn" data-receipt-read>Read this text</button></div></div></details>
  <label class="field"><span>Details, such as items, tax or how you paid</span><textarea name="details" rows="3" maxlength="500">${esc(old?.details ?? '')}</textarea></label>
  <p class="muted small">Pictures are made smaller, lose hidden details such as the place, and stay in this browser. They are part of your backup file.</p></div></details>`;

/** Runs the receipt part of the expense form. `check` returns a warning to show once, and `keep` stores a new picture before the expense is saved. */
export function receiptBox(form, { receipts, state, old, today, locale, show, monthFirst, onText }) {
  let picture = old?.receipt ? { id: old.receipt } : null, url = null, warned = '', turns = 0, busy = false;
  const view = $('[data-receipt-view]', form), note = $('[data-receipt-note]', form), say = (text, bad = false) => { note.textContent = text; note.className = bad ? 'small over' : 'small'; };
  const describe = (e) => `${e.note || e.category}, ${show(e.amount)} on ${dateText(e.day, { day: 'numeric', month: 'long' })}`;
  function draw(blob) {
    if (url) URL.revokeObjectURL(url);
    url = blob ? URL.createObjectURL(blob) : null;
    view.innerHTML = picture ? `<div class="stack tight">${url ? `<details id="receipt-big"><summary><img class="receipt" src="${url}" alt="Receipt picture"><span class="link">Bigger or smaller</span></summary></details>` : '<p class="muted small">This picture isn\'t on this device. A backup file made where you added it has it.</p>'}<div><button type="button" class="btn danger" data-receipt-remove>Remove picture</button></div></div>` : '';
  }
  form.closest('dialog').addEventListener('close', () => { if (url) URL.revokeObjectURL(url); url = null; }, { once: true });
  if (picture) receipts.get(picture.id).then((r) => { if (form.isConnected && picture?.id === old.receipt && !picture.blob) draw(r?.blob); });
  async function choose(file) {
    const turn = ++turns;
    busy = true;
    say('Preparing the picture…');
    try {
      const [blob, hash] = [await shrink(file), await hashOf(file)], twin = await receipts.twin(hash);
      if (turn !== turns || !form.isConnected) return;
      const owner = twin && state().expenses.find((e) => e.receipt === twin.id && e.id !== old?.id);
      picture = { id: newId(), blob, hash, twin: owner ? `This picture is already attached to ${describe(owner)}.` : '' }; draw(blob);
      say(picture.twin || 'Picture ready. It is kept only when you tap Save.', !!picture.twin);
    } catch (error) { if (turn === turns) say(error instanceof ReceiptError ? error.message : "That picture couldn't be used.", true); } finally { if (turn === turns) busy = false; }
  }
  function read() {
    const text = $('[data-receipt-text]', form).value;
    if (!text.trim()) return say('Paste the text of the receipt first.', true);
    const r = readReceipt(text, { today, locale, monthFirst }), f = form.elements, found = [], missing = [];
    if (r.total) { f.amount.value = editable(r.total); f.amount.dispatchEvent(new Event('input', { bubbles: true })); found.push(`total ${show(r.total)}`); } else missing.push(r.unclear ? 'the total could mean two amounts' : 'no clear total');
    if (r.shop) { f.note.value = r.shop; onText(); found.push('shop'); }
    if (r.day) { f.day.value = r.day; found.push(`date ${dateText(r.day, { day: 'numeric', month: 'long', year: 'numeric' })}`); } else missing.push(r.future ? 'the date is in the future' : 'no date');
    const more = [...r.items.map((x) => `${x.name} ${editable(x.amount)}`), r.tax && `Tax ${editable(r.tax)}`, r.paid && `Paid by ${r.paid}`].filter(Boolean).join('\n');
    if (more) { f.details.value = more.slice(0, 500); found.push('details'); }
    say(`${found.length ? `Filled in: ${found.join(', ')}. ` : 'Nothing could be read. '}${missing.length ? `Please add it yourself: ${missing.join(', ')}. ` : ''}${r.unsureDate ? 'Day and month could be swapped. ' : ''}Check everything against the receipt before you save.`, !found.length);
    used = true;
  }
  let used = false;
  form.addEventListener('change', (e) => { if ('receiptFile' in e.target.dataset && e.target.files[0]) { choose(e.target.files[0]); e.target.value = ''; } });
  form.addEventListener('click', (e) => {
    if (e.target.closest('[data-receipt-read]')) read();
    if (e.target.closest('[data-receipt-remove]')) { picture = null; turns++; busy = false; draw(null); say(old?.receipt ? 'It will be removed when you tap Save.' : 'Picture removed.'); }
  });
  return {
    get id() { return picture?.id ?? null; },
    /** Says once what looks like a second entry for one receipt. Saving again means it is on purpose. */
    check({ amount, day }) {
      if (busy) return 'The picture is still being prepared. One moment.';
      if (!picture?.blob && !used) return null;
      const same = state().expenses.find((e) => e.id !== old?.id && e.day === day && e.amount === amount), text = picture?.twin || (same && `This looks like ${describe(same)}, which is already saved.`);
      if (!text || warned === text) return null;
      warned = text;
      return `${text} Tap Save again if this is a different purchase.`;
    },
    keep: () => (picture?.blob ? receipts.add(picture) : null),
  };
}
