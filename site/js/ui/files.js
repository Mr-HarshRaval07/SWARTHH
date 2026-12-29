import { isApple } from '../pwa.js';

/** Saves text as a file. 'saved' means the finished file was seen, 'unknown' that the browser doesn't say, 'cancelled' that the user stopped it. */
export async function saveFile(name, text, type) {
  const blob = new Blob([text], { type });
  if (globalThis.showSaveFilePicker) {
    try {
      const extension = name.slice(name.lastIndexOf('.'));
      const handle = await showSaveFilePicker({ suggestedName: name, types: [{ accept: { [type]: [extension] } }] });
      const writer = await handle.createWritable();
      await writer.write(blob); await writer.close();
      // Only the file itself proves the backup exists.
      return (await handle.getFile()).size === blob.size ? 'saved' : 'unknown';
    } catch (error) { if (error.name === 'AbortError') return 'cancelled'; }
  }
  // On iPhone and iPad, installed web apps can't reliably download, but the share sheet has "Save to Files".
  if (isApple && type !== 'text/calendar') {
    const files = [new File([blob], name, { type })];
    if (navigator.canShare?.({ files })) { try { await navigator.share({ files }); return 'unknown'; } catch (error) { if (error.name === 'AbortError') return 'cancelled'; } }
  }
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: name });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 60_000);
  return 'unknown';
}
/** Where a saved file ends up on this device. */
export const savePlace = () => (globalThis.showSaveFilePicker ? 'in the folder you choose when saving' : isApple ? 'in the Files app, after you choose "Save to Files" or in Downloads' : "in this device's Downloads folder");
