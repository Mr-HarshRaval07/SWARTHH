/**
 * Receipt pictures live in this browser's IndexedDB, apart from the main data, because they are too big for it.
 * An expense only holds the id of its picture. Nothing here is ever sent anywhere, and the service worker never sees it.
 */
export const LIMITS = { file: 15_000_000, side: 1280, picture: 2_000_000, all: 60_000_000 };
export const TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const WEEK = 7 * 86_400_000;
export class ReceiptError extends Error {}
const wait = (request) => new Promise((ok, no) => { request.onsuccess = () => ok(request.result); request.onerror = () => no(request.error); });

function database(name) {
  let opened = null;
  const open = () => (opened ??= new Promise((ok, no) => {
    const r = indexedDB.open(name, 1);
    r.onupgradeneeded = () => r.result.createObjectStore('receipts', { keyPath: 'id' });
    r.onsuccess = () => { r.result.onversionchange = () => { r.result.close(); opened = null; }; r.result.onclose = () => { opened = null; }; ok(r.result); };
    r.onerror = () => { opened = null; no(r.error); };
  }));
  /** Browsers may drop a connection, for example after the phone slept. Then it is opened once more. */
  const begin = async (mode) => { try { return (await open()).transaction('receipts', mode); } catch (error) { if (error?.name !== 'InvalidStateError') throw error; opened = null; return (await open()).transaction('receipts', mode); } };
  const use = async (mode, run) => { const tx = await begin(mode), result = await wait(run(tx.objectStore('receipts'))); if (mode === 'readwrite') await new Promise((ok, no) => { if (tx.error) return no(tx.error); tx.oncomplete = ok; tx.onabort = () => no(tx.error); }); return result; };
  // Plain bytes, the simplest thing every browser can store.
  const unpacked = (r) => r && { id: r.id, hash: r.hash, added: r.added, loose: r.loose, blob: new Blob([r.bytes], { type: 'image/jpeg' }) };
  return { get: async (id) => unpacked(await use('readonly', (s) => s.get(id))), all: async () => (await use('readonly', (s) => s.getAll())).map(unpacked), put: async ({ blob, ...r }) => { const bytes = await blob.arrayBuffer(); return use('readwrite', (s) => s.put({ ...r, bytes })); }, remove: (id) => use('readwrite', (s) => s.delete(id)) };
}
/** For the demo: pictures are gone when the tab closes. */
function memory() { const m = new Map(); return { get: async (id) => m.get(id), all: async () => [...m.values()], put: async (r) => { m.set(r.id, r); }, remove: async (id) => { m.delete(id); } }; }

export const hashOf = async (blob) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', await blob.arrayBuffer()))].map((b) => b.toString(16).padStart(2, '0')).join('');
const isJpeg = async (blob) => { const b = new Uint8Array(await blob.slice(0, 3).arrayBuffer()); return b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff; };

/** Makes a smaller JPEG by drawing the picture again. That also leaves out hidden details such as where it was taken. */
export async function shrink(file) {
  if (!TYPES.includes(file.type)) throw new ReceiptError(/hei[cf]/i.test(file.type + file.name) ? "This browser can't open HEIC photos. Take the photo here, or save it as JPEG first." : 'Choose a JPEG, PNG or WebP picture.');
  if (file.size > LIMITS.file) throw new ReceiptError('That picture is over 15 MB. Choose a smaller one.');
  let picture;
  try { picture = await createImageBitmap(file); } catch { throw new ReceiptError("That picture couldn't be opened. It may be damaged."); }
  const scale = Math.min(1, LIMITS.side / Math.max(picture.width, picture.height) * (Math.max(picture.width, picture.height) > 2.5 * Math.min(picture.width, picture.height) ? 1.6 : 1)), canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(picture.width * scale)); canvas.height = Math.max(1, Math.round(picture.height * scale));
  const pen = canvas.getContext('2d'); pen.fillStyle = '#fff'; pen.fillRect(0, 0, canvas.width, canvas.height); pen.drawImage(picture, 0, 0, canvas.width, canvas.height); picture.close();
  for (const quality of [0.8, 0.6, 0.4]) { const blob = await new Promise((r) => { canvas.toBlob(r, 'image/jpeg', quality); }); if (blob && blob.size <= LIMITS.picture) { canvas.width = 0; return blob; } }
  throw new ReceiptError("That picture couldn't be made small enough.");
}

export function createReceipts({ demo = false, name = 'swarthh-receipts', onChange = () => {}, box = demo || !globalThis.indexedDB ? memory() : database(name) } = {}) {
  let info = { count: 0, bytes: 0 };
  const count = async () => { const all = await box.all(); info = { count: all.length, bytes: all.reduce((t, r) => t + r.blob.size, 0) }; onChange(); };
  const quiet = (run) => run().catch(() => {});
  return {
    get info() { return info; },
    refresh: () => quiet(count),
    get: (id) => box.get(id).catch(() => null),
    /** Another picture made from the same file, if there is one. */
    twin: async (hash) => (await box.all().catch(() => [])).find((r) => r.hash === hash) ?? null,
    async add({ id, blob, hash }) {
      if (info.bytes + blob.size > LIMITS.all) throw new ReceiptError('Receipt pictures already use 60 MB, which is the limit. Delete some first, or save this expense without a picture.');
      try { await box.put({ id, blob, hash, added: Date.now() }); } catch { throw new ReceiptError("The picture couldn't be stored. This browser may be full or in private mode. Remove the picture to save the expense without it."); }
      await quiet(count);
    },
    /** Deletes pictures that nothing has mentioned for a week. Until then another open tab may still save or undo something that needs them. */
    async tidy(texts, now = Date.now()) {
      await quiet(async () => { for (const r of await box.all()) {
        const wanted = texts.some((t) => t.includes(r.id));
        if (wanted ? r.loose : !r.loose) await box.put({ ...r, loose: wanted ? undefined : now }); else if (!wanted && now - r.loose > WEEK) await box.remove(r.id);
      } await count(); });
    },
    /** Pictures as text for a backup file. */
    async pack(ids) {
      const out = [];
      if (!ids.size) return out;
      for (const r of await box.all()) if (ids.has(r.id)) out.push({ id: r.id, hash: r.hash, data: await new Promise((ok, no) => { const f = new FileReader(); f.onload = () => ok(f.result.slice(f.result.indexOf(',') + 1)); f.onerror = () => no(f.error); f.readAsDataURL(r.blob); }) });
      return out;
    },
    /** Checks each picture of a backup file and stores the good ones that are needed. Pictures already here are kept as they are. */
    async unpack(list, ids) {
      let added = 0, failed = 0;
      for (const r of Array.isArray(list) ? list.slice(0, 2000) : []) {
        if (!ids.has(r?.id) || typeof r.data !== 'string' || r.data.length > LIMITS.picture * 1.4) continue;
        try {
          if (await box.get(r.id)) continue;
          const bytes = Uint8Array.from(atob(r.data), (c) => c.charCodeAt(0)), blob = new Blob([bytes], { type: 'image/jpeg' });
          if (!await isJpeg(blob) || info.bytes + blob.size > LIMITS.all) { failed++; continue; }
          (await createImageBitmap(blob)).close();
          await box.put({ id: r.id, blob, hash: /^[0-9a-f]{64}$/.test(r.hash) ? r.hash : '', added: Date.now() }); info.bytes += blob.size; added++;
        } catch { failed++; }
      }
      await quiet(count);
      return { added, failed };
    },
  };
}
