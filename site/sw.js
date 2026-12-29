/**
 * Makes SWARTHH work offline. Each version is saved whole in its own cache, so files from two versions never mix.
 * A new version waits until the user taps "Update now" or closes every SWARTHH tab. This file never sees or stores user data.
 */
// Written by tools/stamp.mjs. Don't edit between these lines.
// <stamp>
const VERSION = 'e15211d03de1';
const FILES = {
 "art/books.svg": "b470eb1a0fba1de6b1faf042fa4519b5044a03641343c80a92b7612f9c677ffd",
 "art/branch.svg": "d9335196cf492d31b520828dc269bbc061f2fcb8051c986356d160e869bb61d4",
 "art/bubbles.svg": "03584cec886a6ae39035cf443fb250ce9c55d6e3ecf1f1f57dfd00fde5f4e7ad",
 "art/firefly.svg": "bd0826516f31d86e09afae1ccc0fdccd4bf171d27133dd22bbaf087ee30fc52b",
 "art/reset.svg": "05ce62c2bc01fcb70acd7ad900ea2f6deafde4420262f7307de18e78d1445817",
 "art/sorting.svg": "f4d711e72b3ced2238901e0d3f42ea2d4058a0f26ac2f20019229cf2d57ac9a0",
 "art/tree.svg": "b53750edf49ee6adb2cd3f183eb6ed19a797a3bf9877bc99bdba19062f9ca534",
 "art/window.svg": "e52ba51bb5b35588d9d2cbdd13fcfe6c2a53a6848a1a61d5365b0593b1ab2080",
 "art/zen.svg": "c2625ae0a88ff1f46516eef7b22f44ea360038880ec5ae54dc5de5aca3b65340",
 "icon-180.png": "f2c5d00d8c24ed3d781692c7975dfc5610839aaab8f5c0971ee271784f3c597e",
 "icons/icon-192.png": "dfb8ad684166f9b4fc32ac861036b339091620f728fe9aea51569d28e06a9beb",
 "icons/icon-512.png": "75fecf57e7b00b13e56aa5c877f82fe622f9b45b51a1a6b8e3546376f43ed466",
 "icons/maskable-512.png": "9fa073fa9e4bc5f24d45885fb236c757db9616180be3b8491fd4035d217caaf4",
 "icons/wordmark.svg": "550a98a982823797a41b72ec1a6e170e17d3778d382d17c04d47cd0e39bdddfe",
 "index.html": "02d9592a617108ec5e985fd18890c9dcf0c617b857aaef414acd7a1a3e3209c0",
 "js/app.js": "dc61ab88ba136dd032f4d82c20373ce7ec28cae9413ffbd416bbef78cd1915f8",
 "js/auth/providers.js": "bb5fe67e693bfd55bb82e5f6149461544e50467068e98f0ff8a68bd4d720b1f0",
 "js/data/demo.js": "318d1ee513c6e5889fd7791ec2a2bce7424c5874957b6bea691898f433315292",
 "js/data/exercises.js": "7a4298d9fea8a11152a92da583d04dd55fa3bd09d866e8a312dd0103ca618d86",
 "js/domain/backup.js": "d4f6b8cbeb8d8c55f09349139cb3afef297efddc07af9691aac3b283f045dcda",
 "js/domain/bills.js": "dd9ecafe4f84970534bd00eabe2f1e25a707e71ce1cd2fb18df6d570ddab4600",
 "js/domain/bossEngine.js": "822889b227e4e5645aa487d1d3bf09be01eed283b773017b4780803bdfc075a0",
 "js/domain/budgetEngine.js": "257db5acba8df3b28386ad2bd19eea76bf1d236c6c88f98bcd080aad4e1dacbf",
 "js/domain/dates.js": "1b670ce8e5948cd78d017ddbd063002d75a975afb85d8e5ee6ee8ba0bfed89a5",
 "js/domain/exporters.js": "78b8c763c0aed9c2f33304523c74c4d2d75f433bca61a3910a88aae82640db9b",
 "js/domain/financeEngine.js": "95ceed172c988ce4ce3be3b68154bd0438e511840575f84015878d74ae931fff",
 "js/domain/game.js": "0fb2274461d18b40731b50e85a2d98518f107e48b66edc8d88796367237071bd",
 "js/domain/goals.js": "91f7855f4ba589437e558f9b01a9ad79e71c7d0302b223d0c589c11f72eb899c",
 "js/domain/healthEngine.js": "59653a4e43b49b8ba700f2348540a6461182e4eca0fd243a1d35a04f32416e4f",
 "js/domain/mlModels.js": "4eed385387fb6db085ce7c83b4c0c1bcb5ba56335b883bf6ae4395d0e307404e",
 "js/domain/quests.js": "04728feae271b8bb8ff2a34927da22caed29d4cb11c41a23e15083bee94f3736",
 "js/domain/reminders.js": "fa4b0989d16b579256f411bdbbef2f98a54adc6bb66514e41b4c46410831ac41",
 "js/domain/streakEngine.js": "97d56dbca6c0ab83f26adee56ec7a6387dc6df025f57067d6348c8a1e1298dbb",
 "js/domain/timer.js": "93c86d1e36000cccd4672debe31a1dcd4b540e8f61c906e36e6fcaaf00576e64",
 "js/domain/undo.js": "c309e2207d720bcfd462a69ab9cfe53cfc97872af1b036efd34cea643a70881e",
 "js/domain/units.js": "49616135fd4f339d5bd0393018db00002af2e8734b9a86e4cecd33bdc3558f81",
 "js/domain/workoutFilter.js": "cf87d6eec257c28fddfd587e1a80edc80bab93a420d075c7b60bb7835658ccd1",
 "js/domain/xpEngine.js": "b944ba7cce8c00cb2f7e4aea91950b81780734915c4969b51726e4243a560b25",
 "js/mind/body.js": "794083fa4c3842ecf436d1382a74f2b965c056c846681f721e630867fd750f75",
 "js/mind/goalAdvice.js": "96a31e5d07efb1b5f0cff4bd6fedf4a02feefb205ae0eb762fb97681e8be39f0",
 "js/mind/habits.js": "7e7e0727ee5617e000ca75dadab4e46804b8c09a74c794024cf04e6ea5dc53a6",
 "js/mind/money.js": "39aaa2e185cbc44d1a23b7a2e0f9bd5e5d2beeb1b1264ae21f863be64b79f5ef",
 "js/mind/orchestrator.js": "d57645a35aae4744f4a343272b8db4b20330ef886366aa2cb5152518b468891a",
 "js/mind/review.js": "9e27df823a6aefff031478bb9289f55f3c283a76416e65fb3fd1571ab8e17edb",
 "js/ml/budgetModel.js": "fdfaa189ba384f9a0e96fee9501680fa32a0d193e6d77abdd86e784d94f09551",
 "js/ml/habitModel.js": "edbedef5793c0549981b0613aeef105b239cc4ab6470bd04ef2552db70783909",
 "js/ml/linear.js": "3f2e8d086b83bca82bb875ef32cba0c2398205b39785c769805ead35f7272bdd",
 "js/ml/logistic.js": "c06474597a419850ed24e8368c32b69b64513db2e5b40123c83901a13ba1e394",
 "js/ml/metrics.js": "4dfa611aad9c85cff579c31bae564c6045b77fedc7be6f11e6da320f18ee3f5b",
 "js/ml/preprocess.js": "41052b9c07130ca691201bdbb937098636a097d73b943e2912e9e22783d1efad",
 "js/ml/service.js": "dbdc71a6d13452a321a8578fb280ed39012b66bf7c6c962657217b0086e4a909",
 "js/ml/trainer.js": "8db3d7a8c1a5657a62f130f0a8206ce09ba1ea9166bd91a8c629ff66c45ab70f",
 "js/ml/worker.js": "00eb7b4781b8dd1cc9de3f24fe67b7783d1f441f7aa7fde000c9f3dfa503c3ed",
 "js/pwa.js": "56f8e1f47f6b536ab4b447832c6fe51f97cbd08a5e3fee5037088f910d04b786",
 "js/reset/canvas.js": "0c6d1f7d9a90449a4af9e27ec460404a614ea33b4a08b100dc4b59899da8949d",
 "js/reset/content.js": "e8f7c89da17114b3accc4779bf8798a5907be2f84189b56b94a4f6eca64b0156",
 "js/reset/games/bubbles.js": "e0a5e4029fba1302551f49aea40e8dc6e7458794294d52cf6d5c9df804d5b6ae",
 "js/reset/games/firefly.js": "a4607d4928fd2e3cafb183c3dc3904441f92f752a95de74b2476a12f9c19ee63",
 "js/reset/games/sorting.js": "25deb4bb94902f7d241f14738a47130b1717fb9e4b1a0947b41867e73efcabdc",
 "js/reset/games/tree.js": "198700c5e68de3336e2593276fde21cde3159ddaba72791c9821a44a407feedf",
 "js/reset/games/zen.js": "6eb038d690b3426ae79574f12d199171a15e5c52008dc54062bb2a7c5768451d",
 "js/storage/adapters.js": "7f4d01e63c57b70e8261bbbc22a0bd41040c02e6a4621fb04ccd16158a5d7f45",
 "js/storage/migrations.js": "b4e5a78ee2646a3a3a635d1706c02866de33dde1bcc53645a03ba72b4ed92629",
 "js/storage/schema.js": "a62907085f6a01f0a0ab6113c5016f6a47474997abfa754efd7cfbfed7141f51",
 "js/storage/store.js": "46b51000844ca64bff53e5adec3af39a327a8fe9880f0daa0cb9b6e70329cefa",
 "js/ui/common.js": "a53a482f1cf8551a8671c1d694c2f2f557b0f8c2465e9ccf335c38fac63ea71c",
 "js/ui/effects.js": "b06e94a71655512bdd2a16c935d69c96f2deb50a90860d82e25bc88550635bdd",
 "js/ui/files.js": "e7d9e38f61f479a29b23919862667c3168bdc1357f836c6727d8147bb24e0e8f",
 "js/ui/goals.js": "1be26761814e525a33afc77800dca889d00d89775a3f99c609c9b042541dd76f",
 "js/ui/health.js": "cb982e8e9dbfce14b98c38e7b5fa456e562fd5ee2e624d16744745f3eb8058ec",
 "js/ui/logo.js": "e948cc41aea956e78f1ed79fec5956c802cff9ca3f88da6ab39ef4afdc6fcd40",
 "js/ui/mind.js": "b3fb0a8369187acb7610a3def0bc90b409600461be16ffc61d5b529499a0f145",
 "js/ui/models.js": "336586d41bf949d590ea41da03b03673f9674085bcaa8d9e3b5b26cc76c7b1d2",
 "js/ui/money.js": "79d40c74c610518e966e84734c5f6060c47a533114073edbaaa2412e2896aef7",
 "js/ui/profile.js": "5bb1b35ac396fb0ef2152c4b145442ce2e4cea92e3b624b9e5c85dc951208cec",
 "js/ui/quests.js": "8b21007e898d2493ddb48d52ece0740d0693bb6e0fc26529e657dca131f081d8",
 "js/ui/recovery.js": "40fb94e03a33b51e07fd829114161a75569ebe639862a1fc26f79f4fecb8618a",
 "js/ui/reset.js": "2000ce8bb4cc2c5ee19ca77bcef9ca0e85c2543958da0888691516c61895ea39",
 "js/ui/sheets.js": "5f16623ca82276d2e47a32d2b0f4009452d2781fc31dbffb861e2d37a7f478f6",
 "js/ui/today.js": "a2f6b6b0ac9bda1652e9e36527f9e8e4411065fc04d3a6b2e20792ed0179750f",
 "js/ui/train.js": "fd9798c25f704fc9462a76a9e32d31fad675a48ab7068ea3bd7791ce54fc2aba",
 "js/ui/welcome.js": "434cb50a0ea14d6b9e65ba056b236cf97d2f4963153bb16974184a692828f68e",
 "logo.svg": "eb22d465778b2f39f4f8b48ba851641b03e2b548027a50ce27876d14b932e8f2",
 "manifest.webmanifest": "c235edc7e7df33e8c764cc6ae209f83c854b2a2fc41d84689c22f4d74724213a",
 "offline.html": "9addeeabe575019f62bc1e4ddb5d6de003ef1cc264567493c866c0ef91655a5e",
 "style.css": "a63438fd74794c6011cc863eaab8aead7431c9c37ed33327a71579599ca21149"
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
