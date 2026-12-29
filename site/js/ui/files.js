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
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: name });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 60_000);
  return 'unknown';
}
