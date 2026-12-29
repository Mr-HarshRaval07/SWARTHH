/**
 * Makes SWARTHH work offline. Each version is saved whole in its own cache, so files from two versions never mix.
 * A new version waits until the user taps "Update now" or closes every SWARTHH tab. This file never sees or stores user data.
 */
// Written by tools/stamp.mjs. Don't edit between these lines.
// <stamp>
const VERSION = '8ba3b6a34180';
const FILES = {
 "icon-180.png": "2c9ad7ff3cf6a1627916a22fda375594699cf525415a509f63a814269dc33ca8",
 "icons/icon-192.png": "d2f84f5bf5ead5ab3b5a5c135919b1f6ddd91a4a54968ccc8cf9c6f2ef943b9e",
 "icons/icon-512.png": "a75eaf677f33858636ba0845ab58f757818edfe1161620fb2730437c79a27202",
 "icons/maskable-512.png": "aa8f4327b4cfee394f3df4e10a6b789c8c06f2e47f62ccd90170facdc81e7079",
 "icons/wordmark.svg": "7903f649eb3dc74d1c1df119babfa9d112f5b13190c8132fd53d84e70b420929",
 "index.html": "bfdf1712f77bc1852c36d07d03493df41563921cb02f2b35081a7c380e3d6ff9",
 "js/app.js": "dc9bf97a29602101dd22d0b82f06e6d529c82dce38a4ffc8c08d5ef2f31a0823",
 "js/data/demo.js": "b85d30ad9a3dabc3e52259a8e24a3cc51be599596cc4654da70ef2cef4995ce5",
 "js/data/exercises.js": "ba3b856490095452374fb7277be3f2e8120c67991429ca96f36ea456a99429ac",
 "js/domain/backup.js": "d4f6b8cbeb8d8c55f09349139cb3afef297efddc07af9691aac3b283f045dcda",
 "js/domain/bills.js": "dd9ecafe4f84970534bd00eabe2f1e25a707e71ce1cd2fb18df6d570ddab4600",
 "js/domain/bossEngine.js": "822889b227e4e5645aa487d1d3bf09be01eed283b773017b4780803bdfc075a0",
 "js/domain/budgetEngine.js": "257db5acba8df3b28386ad2bd19eea76bf1d236c6c88f98bcd080aad4e1dacbf",
 "js/domain/dates.js": "1b670ce8e5948cd78d017ddbd063002d75a975afb85d8e5ee6ee8ba0bfed89a5",
 "js/domain/exporters.js": "e2551637310df6a57df0e6d056a892db1f9c1283a76589870fefaf06c84e6c45",
 "js/domain/game.js": "0fb2274461d18b40731b50e85a2d98518f107e48b66edc8d88796367237071bd",
 "js/domain/mlModels.js": "059c5af94623fbc94552a7e1f1329912ae76ad2b77595db19d7a24f53c5032ae",
 "js/domain/quests.js": "6670c874c48370e1e90cba3414aed19f3964d6aa035816352e2076bfb44937b4",
 "js/domain/reminders.js": "fa4b0989d16b579256f411bdbbef2f98a54adc6bb66514e41b4c46410831ac41",
 "js/domain/streakEngine.js": "97d56dbca6c0ab83f26adee56ec7a6387dc6df025f57067d6348c8a1e1298dbb",
 "js/domain/timer.js": "93c86d1e36000cccd4672debe31a1dcd4b540e8f61c906e36e6fcaaf00576e64",
 "js/domain/undo.js": "cde967b2ad8ef1de6ffe9aa6034d5009cc2c3aebadd8552158f007f372f3364a",
 "js/domain/workoutFilter.js": "c6c3e835994e754576007eee2cc9008c39e0884fad978c02c2bb8d24fdcfa4e3",
 "js/domain/xpEngine.js": "b944ba7cce8c00cb2f7e4aea91950b81780734915c4969b51726e4243a560b25",
 "js/pwa.js": "56f8e1f47f6b536ab4b447832c6fe51f97cbd08a5e3fee5037088f910d04b786",
 "js/storage/adapters.js": "7f4d01e63c57b70e8261bbbc22a0bd41040c02e6a4621fb04ccd16158a5d7f45",
 "js/storage/migrations.js": "fd5ac4719076d396774f6d93f1b750e76029574eca1718c186b153ab10a3a904",
 "js/storage/schema.js": "00c48450f1d74072ae4df2115b42e179cdffa3edd9ffaedad4be8d18f8295d95",
 "js/storage/store.js": "b8e268aa481f555e1a17b7b3f2781fc41869e3c0c404a44026be361a04846cc8",
 "js/ui/common.js": "e5a1dffc3ab9c4098e68642a642056103faf68998332a32c58808806eb9a151d",
 "js/ui/effects.js": "b06e94a71655512bdd2a16c935d69c96f2deb50a90860d82e25bc88550635bdd",
 "js/ui/files.js": "e7d9e38f61f479a29b23919862667c3168bdc1357f836c6727d8147bb24e0e8f",
 "js/ui/logo.js": "61eba328de00268a26f19568c550f65c9053bb5fa6acd319d1e8bc0c99b6d062",
 "js/ui/money.js": "306a926eef83d413a7f9809c522d6103b08a38ad8de8b4a47fa2010d55797f10",
 "js/ui/profile.js": "7f1da601ecd00bb5cde4af63a381c49069e1edaf926e35d57e4cdbd466e6adc9",
 "js/ui/quests.js": "8b21007e898d2493ddb48d52ece0740d0693bb6e0fc26529e657dca131f081d8",
 "js/ui/recovery.js": "40fb94e03a33b51e07fd829114161a75569ebe639862a1fc26f79f4fecb8618a",
 "js/ui/sheets.js": "73705472249f859f3a7f0ae807db21f17a6a9faa793410442599760eed411e30",
 "js/ui/today.js": "f29968626b8ca2e1ed1e0957687825011a374032d2be7290b79db011456beac0",
 "js/ui/train.js": "c782283a1794b7d4b30e25ab8c91b451da75d38c362384a4024a5ade4b4436b3",
 "logo.svg": "f4e9f0d0ef6f59948f64c5ef900183c036ac32413da7d4ef00efb8a0f1a926a5",
 "manifest.webmanifest": "aef8dc6de8751ebe4ac9d0e107576ffb883ba005096efc3aaf2a996f72c71720",
 "offline.html": "599d740025e40cd82d8ad5bbdab7b86ab627b146d2c069fe6d3858f4871a5d57",
 "style.css": "7a31dd4c34cfb0ef36e5db7bf612a47ff6e9be5666c44bedbd28c25a51ba99fc"
};
// </stamp>
const PREFIX = 'swarthh-', CACHE = PREFIX + VERSION, scope = self.registration.scope;

const hex = (buffer) => [...new Uint8Array(buffer)].map((b) => b.toString(16).padStart(2, '0')).join('');
/** One file from the network, only if it is exactly the one this version was made with. */
async function download(path) {
  const response = await fetch(new URL(path, scope), { cache: 'no-store' });
  if (!response.ok) throw new Error(`${path}: ${response.status}`);
  const body = await response.arrayBuffer();
  if (hex(await crypto.subtle.digest('SHA-256', body)) !== FILES[path]) throw new Error(`${path} belongs to another version`);
  // A fresh response, because browsers refuse to open pages from redirected ones.
  return [path, new Response(body, { headers: { 'content-type': response.headers.get('content-type') ?? '' } })];
}
self.addEventListener('install', (event) => event.waitUntil((async () => {
  // Everything is downloaded and checked before anything is saved. If one file fails, the old version simply stays.
  const files = await Promise.all(Object.keys(FILES).map(download)), known = await caches.has(CACHE);
  try { const cache = await caches.open(CACHE); await Promise.all(files.map(([path, response]) => cache.put(new URL(path, scope), response))); }
  catch (error) { if (!known) await caches.delete(CACHE); throw error; }
})()));
self.addEventListener('activate', (event) => event.waitUntil((async () => {
  for (const name of await caches.keys()) if (name.startsWith(PREFIX) && name !== CACHE) await caches.delete(name);
  await self.clients.claim();
})()));
self.addEventListener('message', (event) => { if (event.data === 'update') self.skipWaiting(); });

async function saved(path) { return (await caches.open(CACHE)).match(new URL(path, scope)); }
self.addEventListener('fetch', (event) => {
  const { request } = event, url = new URL(request.url), here = new URL(scope);
  if (request.method !== 'GET' || url.origin !== here.origin || !url.pathname.startsWith(here.pathname)) return;
  const path = decodeURI(url.pathname.slice(here.pathname.length)) || 'index.html';
  if (Object.hasOwn(FILES, path)) event.respondWith(saved(path).then((hit) => hit ?? fetch(request)));
  else if (request.mode === 'navigate') event.respondWith(fetch(request).catch(async () => (await saved('offline.html')) ?? Response.error()));
});
