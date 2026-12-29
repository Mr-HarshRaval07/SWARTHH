import { advance } from '../domain/game.js';
import { DataError, migrate } from './migrations.js';
import { emptyState, sanitize } from './schema.js';

/** Holds the current state. Every change goes through update(), which re-runs the game rules and saves. */
export function createStore({ adapter, today, firstState = emptyState }) {
  let state = null, readOnly = false;
  const listeners = new Set();
  const tell = (event) => { for (const f of listeners) f(event); };
  const read = (raw) => advance(sanitize(migrate(raw, today()), today()), today());
  async function save() {
    if (readOnly) return;
    try { await adapter.save(state); } catch { tell({ error: 'Not saved. Your browser is blocking storage, or it is full.' }); }
  }
  const store = {
    get state() { return state; },
    get readOnly() { return readOnly; },
    subscribe(f) { listeners.add(f); return () => listeners.delete(f); },
    async open() {
      let problem = null;
      try {
        const raw = await adapter.load();
        state = raw ? read(raw) : advance(firstState(today()), today());
      } catch (error) {
        problem = error instanceof DataError ? error.message : "Your saved data couldn't be read, so a copy was set aside.";
        // Never write over data this version can't understand.
        readOnly = error instanceof DataError;
        try { await adapter.keepCopy(); } catch { /* storage is unavailable */ }
        state = advance(emptyState(today()), today());
      }
      adapter.subscribe(async () => { try { state = read(await adapter.load()); tell({}); } catch { /* keep what is on screen */ } });
      await save();
      return problem;
    },
    update(change) { state = advance(change(state), today()); tell({}); return save(); },
    /** Undo and restore: puts back a whole state exactly. */
    replace(next) { readOnly = false; state = advance(next, today()); tell({ replaced: true }); return save(); },
    exportJson: () => JSON.stringify(state, null, 2),
    /** Throws DataError, and changes nothing, when the text isn't a usable backup. */
    parseBackup(text) {
      let raw;
      try { raw = JSON.parse(text); } catch { throw new DataError("That file isn't a Riseward backup."); }
      return read(raw);
    },
    async deleteAll(currency) { readOnly = false; await adapter.clear(); return store.replace(emptyState(today(), currency)); },
  };
  return store;
}
