/**
 * Makes SWARTHH work offline. Each version is saved whole in its own cache, so files from two versions never mix.
 * A new version waits until the user taps "Update now" or closes every SWARTHH tab. This file never sees or stores user data.
 */
// Written by tools/stamp.mjs. Don't edit between these lines.
// <stamp>
const VERSION = '5ffd3b616f6e';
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
 "js/app.js": "5d7fb9a686f8d5415dbf68a253639fbe45c866bdafd38782d6d9c2b1b3e62a13",
 "js/auth/providers.js": "bb5fe67e693bfd55bb82e5f6149461544e50467068e98f0ff8a68bd4d720b1f0",
 "js/data/demo.js": "c428b95471757d53100838a58c7c297525bd3694b6031a9b3095a624f13ce4db",
 "js/data/exercises.js": "7a4298d9fea8a11152a92da583d04dd55fa3bd09d866e8a312dd0103ca618d86",
 "js/domain/backup.js": "d4f6b8cbeb8d8c55f09349139cb3afef297efddc07af9691aac3b283f045dcda",
 "js/domain/bills.js": "dd9ecafe4f84970534bd00eabe2f1e25a707e71ce1cd2fb18df6d570ddab4600",
 "js/domain/bossEngine.js": "822889b227e4e5645aa487d1d3bf09be01eed283b773017b4780803bdfc075a0",
 "js/domain/budgetEngine.js": "257db5acba8df3b28386ad2bd19eea76bf1d236c6c88f98bcd080aad4e1dacbf",
 "js/domain/clock.js": "fa0f981eb158b1ab3991b345fb7997596cf3e808d7e4d46dedebb1f76536cae6",
 "js/domain/dates.js": "1b670ce8e5948cd78d017ddbd063002d75a975afb85d8e5ee6ee8ba0bfed89a5",
 "js/domain/encourage.js": "2f86a84dc0af33f6d0247b682fe15463c32609eb6674dcc982df585c4ba544bc",
 "js/domain/exporters.js": "78b8c763c0aed9c2f33304523c74c4d2d75f433bca61a3910a88aae82640db9b",
 "js/domain/financeEngine.js": "95ceed172c988ce4ce3be3b68154bd0438e511840575f84015878d74ae931fff",
 "js/domain/game.js": "0fb2274461d18b40731b50e85a2d98518f107e48b66edc8d88796367237071bd",
 "js/domain/goals.js": "91f7855f4ba589437e558f9b01a9ad79e71c7d0302b223d0c589c11f72eb899c",
 "js/domain/healthEngine.js": "59653a4e43b49b8ba700f2348540a6461182e4eca0fd243a1d35a04f32416e4f",
 "js/domain/life.js": "499d4d7df1cc6c265b769056e71905bf8af6bb075867eb465149bcaca5a8b1d2",
 "js/domain/mlModels.js": "4eed385387fb6db085ce7c83b4c0c1bcb5ba56335b883bf6ae4395d0e307404e",
 "js/domain/plan.js": "ef9a16bcd41192c1cb7f13884cb586972fb636ce1b42a17063ce023fe224952f",
 "js/domain/quests.js": "04728feae271b8bb8ff2a34927da22caed29d4cb11c41a23e15083bee94f3736",
 "js/domain/reminders.js": "fa4b0989d16b579256f411bdbbef2f98a54adc6bb66514e41b4c46410831ac41",
 "js/domain/session.js": "1d57d1197d4c84032cda6ff388b182a1b7c7ad5d3c9769817e9b240cc3cdf2ff",
 "js/domain/streakEngine.js": "97d56dbca6c0ab83f26adee56ec7a6387dc6df025f57067d6348c8a1e1298dbb",
 "js/domain/timer.js": "ee2a18fb5f17c5bcd54dc6c6c3b48e1e3ec83d4bf30b54b1ea16a1b3857cf20e",
 "js/domain/undo.js": "9fe2395f87932a3817a1604f0f18d7ebd816476fa16ce320131947ec3cc135b7",
 "js/domain/units.js": "49616135fd4f339d5bd0393018db00002af2e8734b9a86e4cecd33bdc3558f81",
 "js/domain/workoutFilter.js": "cf87d6eec257c28fddfd587e1a80edc80bab93a420d075c7b60bb7835658ccd1",
 "js/domain/xpEngine.js": "b944ba7cce8c00cb2f7e4aea91950b81780734915c4969b51726e4243a560b25",
 "js/mind/body.js": "1b799f17408b8403460345610666cbcff3ae8b694058a2f7f1ed6682a69b1c38",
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
 "js/reset/limit.js": "5b896b86cd5194631eb7f0e3ad7e051d19bb9db91d67c9eca4878929cd2d95a8",
 "js/storage/adapters.js": "7f4d01e63c57b70e8261bbbc22a0bd41040c02e6a4621fb04ccd16158a5d7f45",
 "js/storage/migrations.js": "193950ba79492dd9cbb4bc5426b7595b337101973222815152becd5fbac0d1cb",
 "js/storage/schema.js": "f5242df7e735da4e9891d786e17c567cc5e1eef733ac5b71aad7b7a841152c45",
 "js/storage/store.js": "46b51000844ca64bff53e5adec3af39a327a8fe9880f0daa0cb9b6e70329cefa",
 "js/ui/common.js": "c8227fdb423bf0ab9b8fa3c4a19f8903378037e0facd42ca6e3975b202cb6090",
 "js/ui/effects.js": "b06e94a71655512bdd2a16c935d69c96f2deb50a90860d82e25bc88550635bdd",
 "js/ui/files.js": "e7d9e38f61f479a29b23919862667c3168bdc1357f836c6727d8147bb24e0e8f",
 "js/ui/goals.js": "1be26761814e525a33afc77800dca889d00d89775a3f99c609c9b042541dd76f",
 "js/ui/health.js": "cb982e8e9dbfce14b98c38e7b5fa456e562fd5ee2e624d16744745f3eb8058ec",
 "js/ui/intro.js": "fedcd689d5f5803a4552feb3bfe97cf178fd8a0381ae14464d080eb4c71d9faf",
 "js/ui/life.js": "2122188a7c5c387e22d589765aac4dadb51e6b31865c90e14c7ec947974adec2",
 "js/ui/logo.js": "e948cc41aea956e78f1ed79fec5956c802cff9ca3f88da6ab39ef4afdc6fcd40",
 "js/ui/mind.js": "b3fb0a8369187acb7610a3def0bc90b409600461be16ffc61d5b529499a0f145",
 "js/ui/models.js": "336586d41bf949d590ea41da03b03673f9674085bcaa8d9e3b5b26cc76c7b1d2",
 "js/ui/money.js": "79d40c74c610518e966e84734c5f6060c47a533114073edbaaa2412e2896aef7",
 "js/ui/planSheet.js": "5be29e43f6a071bf62c2db28c5b6284a3b8a8534211846f5dfd74db8a32c609a",
 "js/ui/profile.js": "8fad68d3e07932cfb73c1cce474e2dba84ad3b10c8c27d99e2b4a4df71ad259a",
 "js/ui/quests.js": "8b21007e898d2493ddb48d52ece0740d0693bb6e0fc26529e657dca131f081d8",
 "js/ui/recovery.js": "40fb94e03a33b51e07fd829114161a75569ebe639862a1fc26f79f4fecb8618a",
 "js/ui/reset.js": "706449eb0e75798e419ed7d18ef688187dc8f040afc313e8993e871ce1f89dda",
 "js/ui/sheets.js": "46907ef76e82f92332fd26eedf3f96771bb6a2934ee9fdef64483cc7b0bc1f9d",
 "js/ui/today.js": "2b25c0f23ca0247851511655490c5ca0642289f181d39afefb6b659b431f7cfe",
 "js/ui/train.js": "709967847f3c9e9a888a7bd0b10b43e8adf86be88cc554725864575c05168d43",
 "js/ui/welcome.js": "873bcc3b707871aa75149555a36920027b977a1a10342f836d6fa657063752ea",
 "logo.svg": "eb22d465778b2f39f4f8b48ba851641b03e2b548027a50ce27876d14b932e8f2",
 "manifest.webmanifest": "c235edc7e7df33e8c764cc6ae209f83c854b2a2fc41d84689c22f4d74724213a",
 "offline.html": "9addeeabe575019f62bc1e4ddb5d6de003ef1cc264567493c866c0ef91655a5e",
 "style.css": "7d90909cd45729913fae4c703d58b1a20856bc76c47ba4d3e371d9f6816d335c"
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
