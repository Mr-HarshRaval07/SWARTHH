/**
 * @typedef {object} StorageAdapter
 * Stores one plain JSON object. load and save are async so a cloud adapter can replace the local one.
 * @property {() => Promise<object|null>} load
 * @property {(data: object) => Promise<void>} save
 * @property {(listener: () => void) => () => void} subscribe  Another tab or device changed the data.
 * @property {() => string|null} changed  What is stored, if someone else changed it since this adapter last looked.
 * @property {() => string|null} original  What is stored, exactly as it is.
 * @property {(reason: string) => void} addCopy  Sets a copy of the stored data aside. Throws if there is no room.
 * @property {() => {id: string, reason: string, at: string|null, size: number}[]} copies
 * @property {(id: string) => string|null} copyText
 * @property {(id: string) => void} removeCopy
 */

export class LocalStorageAdapter {
  #seen = null;
  // The key keeps the site's first name, so nobody's saved data is lost.
  constructor(storage = globalThis.localStorage, key = 'kept') { this.storage = storage; this.key = key; }
  async load() {
    this.#seen = this.original();
    return this.#seen === null ? null : JSON.parse(this.#seen);
  }
  async save(data) { const text = JSON.stringify(data); this.storage.setItem(this.key, text); this.#seen = text; }
  original() { return this.storage.getItem(this.key); }
  changed() {
    const text = this.original();
    if (text === null || text === this.#seen) return null;
    this.#seen = text;
    return text;
  }
  /** Copies are never removed automatically. The same data is only kept once. */
  addCopy(reason) {
    const text = this.original();
    if (text === null || this.copies().some((c) => this.copyText(c.id) === text)) return;
    this.storage.setItem(`${this.key}-copy:${new Date().toISOString()}:${reason}`, text);
  }
  copies() {
    const start = `${this.key}-copy:`, keys = Array.from({ length: this.storage.length }, (_, i) => this.storage.key(i));
    const found = keys.filter((k) => k.startsWith(start)).map((id) => ({ id, at: id.slice(start.length, start.length + 24), reason: id.slice(start.length + 25), size: this.storage.getItem(id).length }));
    // Earlier versions set unreadable data aside under this name.
    const old = `${this.key}-unreadable`;
    if (keys.includes(old)) found.push({ id: old, at: null, reason: 'unreadable', size: this.storage.getItem(old).length });
    return found.sort((a, b) => ((a.at ?? '') < (b.at ?? '') ? 1 : -1));
  }
  copyText(id) { return this.storage.getItem(id); }
  removeCopy(id) { if (this.copies().some((c) => c.id === id)) this.storage.removeItem(id); }
  subscribe(listener) {
    const onChange = (e) => { if (e.storageArea === this.storage && e.key === this.key && e.newValue !== null) listener(); };
    globalThis.addEventListener('storage', onChange);
    return () => globalThis.removeEventListener('storage', onChange);
  }
}

/** Placeholder with the same shape as the local adapter. It refuses to load or save until it is connected. */
export class FirestoreAdapter {
  constructor(config = null) { this.config = config; }
  #notReady() { throw new Error('Cloud sync is not set up yet.'); }
  async load() { this.#notReady(); }
  async save() { this.#notReady(); }
  addCopy() { this.#notReady(); }
  changed() { return null; }
  original() { return null; }
  copies() { return []; }
  copyText() { return null; }
  removeCopy() {}
  subscribe() { return () => {}; }
}
