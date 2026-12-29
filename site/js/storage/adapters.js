/**
 * @typedef {object} StorageAdapter
 * Stores one plain JSON object. All methods are async so a cloud adapter can replace the local one.
 * @property {() => Promise<object|null>} load
 * @property {(data: object) => Promise<void>} save
 * @property {() => Promise<void>} clear
 * @property {(listener: () => void) => () => void} subscribe  Another tab or device changed the data.
 */

export class LocalStorageAdapter {
  // The key keeps the site's first name, so nobody's saved data is lost.
  constructor(storage = globalThis.localStorage, key = 'kept') { this.storage = storage; this.key = key; }
  async load() {
    const text = this.storage.getItem(this.key);
    if (text === null) return null;
    try { return JSON.parse(text); } catch (error) { await this.keepCopy(); throw error; }
  }
  async save(data) { this.storage.setItem(this.key, JSON.stringify(data)); }
  async clear() { this.storage.removeItem(this.key); this.storage.removeItem(`${this.key}-unreadable`); }
  /** Sets unreadable data aside so the next save can't destroy it. */
  async keepCopy() { const text = this.storage.getItem(this.key); if (text !== null) this.storage.setItem(`${this.key}-unreadable`, text); }
  subscribe(listener) {
    const onChange = (e) => { if (e.key === this.key && e.newValue !== null) listener(); };
    globalThis.addEventListener('storage', onChange);
    return () => globalThis.removeEventListener('storage', onChange);
  }
}

/** Placeholder with the same shape as the local adapter. See README.md for how it should be wired. */
export class FirestoreAdapter {
  constructor(config = null) { this.config = config; }
  #notReady() { throw new Error('Cloud sync is not set up yet.'); }
  async load() { this.#notReady(); }
  async save() { this.#notReady(); }
  async clear() { this.#notReady(); }
  async keepCopy() { this.#notReady(); }
  subscribe() { return () => {}; }
}
