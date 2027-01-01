import { advance } from '../domain/game.js';
import { changesBetween, reverse } from '../domain/undo.js';
import { DataError, migrate } from './migrations.js';
import { VERSION, emptyState, hasData, sanitize } from './schema.js';

const HISTORY = 10;
/**
 * Holds the current state. Every change goes through update() or act(), which re-run the game rules and save.
 *
 * When the saved data can't be used as it is, the store is locked: { reason: 'newer' | 'unreadable' | 'space', message }.
 * A locked store refuses every change. Only recover(), which the user has to choose, unlocks it.
 */
export function createStore({ adapter, today, firstState = emptyState, finish = (before, after) => after }) {
  let state = null, locked = null, history = [], writing = Promise.resolve();
  const listeners = new Set();
  const tell = (event) => { for (const f of listeners) f(event); };
  const read = (raw) => advance(sanitize(migrate(raw, today()), today()), today());
  function lock(error) {
    const reason = error.reason ?? 'unreadable';
    locked = { reason, message: error instanceof DataError ? error.message : "Your saved data couldn't be read." };
  }
  async function save() {
    if (locked) return;
    try { await adapter.save(state); } catch { tell({ error: 'Not saved. Your browser is blocking storage, or it is full. Save a backup file now.' }); }
  }
  /** Another tab may have saved since. Build on that, and never on top of data this version can't read. */
  function catchUp() {
    const text = adapter.changed?.() ?? null;
    if (text === null) return;
    try { state = read(JSON.parse(text)); } catch (error) { lock(error); }
  }
  function refuse() { tell({ locked: true }); return Promise.resolve(false); }
  /** A copy of what is on disk, made before anything replaces it. */
  function keep(reason, originalSaved) {
    try { adapter.addCopy(reason); } catch { if (!originalSaved) throw new DataError('There is no room for a safety copy, so nothing was changed. Save your data as a file first, then try again.', 'space'); }
  }
  function swap(next) { state = advance(next, today()); history = []; tell({ replaced: true }); return save(); }

  const store = {
    get state() { return state; },
    get locked() { return locked; },
    get history() { return history; },
    /** Settles when the last act() has been written, or has failed and said so. */
    saved: () => writing,
    subscribe(f) { listeners.add(f); return () => listeners.delete(f); },
    async open() {
      try {
        const raw = await adapter.load();
        state = raw ? read(raw) : advance(firstState(today()), today());
        if (raw && raw.version !== VERSION) keep('before-upgrade');
      } catch (error) { lock(error); state = advance(emptyState(today()), today()); }
      adapter.subscribe(() => { const was = locked; catchUp(); tell({ locked: !!locked && !was, replaced: true }); });
      await save();
      return locked;
    },
    update(change) {
      if (!locked) catchUp();
      if (locked) return refuse();
      state = advance(finish(state, change(state)), today()); tell({}); return save();
    },
    /** Like update(), but remembered so that this one action can be reversed later. Returns its entry, or null if refused. */
    act(change, label) {
      if (!locked) catchUp();
      if (locked) { refuse(); return null; }
      const before = state, facts = finish(state, change(state)), entry = { label, changes: changesBetween(before, facts) };
      if (entry.changes.length) history = [entry, ...history].slice(0, HISTORY);
      state = advance(facts, today()); tell({}); writing = save();
      return entry;
    },
    /** Reverses one action. Returns a sentence explaining why when it can't, and then changes nothing. */
    undo(entry) {
      if (!locked) catchUp();
      if (locked) { refuse(); return locked.message; }
      if (!history.includes(entry)) return "That can't be undone any more.";
      const { state: next, problem } = reverse(state, entry.changes);
      if (problem) return problem;
      history = history.filter((h) => h !== entry);
      state = advance(next, today()); tell({ undone: true }); save();
      return null;
    },
    /** Swaps in a whole state, keeping a safety copy of the old one. Throws, changing nothing, when no copy can be made. */
    replace(next, reason) {
      if (locked) return refuse();
      if (reason && hasData(state)) keep(reason);
      return swap(next);
    },
    /** The only way out of a locked store. The original is copied first and stays in the browser. */
    recover(next, { originalSaved = false } = {}) {
      if (!locked) return refuse();
      keep(`before-recovery-${locked.reason}`, originalSaved);
      locked = null;
      return swap(next ?? emptyState(today()));
    },
    /** The file knows its own date, so restoring it also restores when the last backup was made. */
    exportJson: () => JSON.stringify({ ...state, backup: { last: today(), snoozed: null } }, null, 2),
    /** Exactly what is stored, even when this version can't read it. */
    original: () => adapter.original(),
    copies: () => adapter.copies(),
    copyText: (id) => adapter.copyText(id),
    removeCopy: (id) => adapter.removeCopy(id),
    /** Throws DataError, and changes nothing, when the text isn't a usable backup. */
    parseBackup(text) {
      let raw;
      try { raw = JSON.parse(text); } catch { throw new DataError("That file isn't a SWARTHH backup."); }
      const next = read(raw);
      if (next.demo && !state.demo) throw new DataError("That file holds demo data, so it wasn't restored.");
      return next;
    },
  };
  return store;
}
