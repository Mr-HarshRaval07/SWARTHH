// Lists every file the app needs with its fingerprint inside site/sw.js. Run it after any change to the site: npm run stamp.
import { createHash } from 'node:crypto';
import { readFile, readdir, writeFile } from 'node:fs/promises';
import { join, relative, sep } from 'node:path';
import { pathToFileURL } from 'node:url';
import { SITE } from './serve.mjs';

/** Files the app itself never opens, so no device has to keep them: the picture chat apps show for a shared link. */
const ONLINE_ONLY = ['sw.js', 'preview.jpg'];
const sha = (data) => createHash('sha256').update(data).digest('hex');
/** What site/sw.js should contain right now. */
export async function stamped(site = SITE) {
  const entries = await readdir(site, { recursive: true, withFileTypes: true });
  const paths = entries.filter((e) => e.isFile() && !e.name.startsWith('.')).map((e) => relative(site, join(e.parentPath, e.name)).split(sep).join('/')).filter((p) => !ONLINE_ONLY.includes(p)).sort();
  const files = Object.fromEntries(await Promise.all(paths.map(async (p) => [p, sha(await readFile(join(site, p)))])));
  const block = `// <stamp>\nconst VERSION = '${sha(JSON.stringify(files)).slice(0, 12)}';\nconst FILES = ${JSON.stringify(files, null, 1)};\n// </stamp>`;
  return (await readFile(join(site, 'sw.js'), 'utf8')).replace(/\/\/ <stamp>[\s\S]*\/\/ <\/stamp>/, () => block);
}
export async function stamp(site = SITE) {
  const file = join(site, 'sw.js'), next = await stamped(site);
  if (next === await readFile(file, 'utf8')) return false;
  await writeFile(file, next);
  return true;
}
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) console.log(await stamp() ? 'Service worker updated.' : 'Service worker is already up to date.');
