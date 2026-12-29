/**
 * Makes SWARTHH work offline. Each version is saved whole in its own cache, so files from two versions never mix.
 * A new version waits until the user taps "Update now" or closes every SWARTHH tab. This file never sees or stores user data.
 */
// Written by tools/stamp.mjs. Don't edit between these lines.
// <stamp>
const VERSION = '3ef7421e70e2';
const FILES = {
 "art/books.svg": "b470eb1a0fba1de6b1faf042fa4519b5044a03641343c80a92b7612f9c677ffd",
 "art/branch.svg": "d9335196cf492d31b520828dc269bbc061f2fcb8051c986356d160e869bb61d4",
 "art/bubbles.svg": "03584cec886a6ae39035cf443fb250ce9c55d6e3ecf1f1f57dfd00fde5f4e7ad",
 "art/firefly.svg": "bd0826516f31d86e09afae1ccc0fdccd4bf171d27133dd22bbaf087ee30fc52b",
 "art/rain.svg": "d6177205321b2ecdbe90c42f83d2b38d7ff86a91aebf2653f51d615fafcafd81",
 "art/reset.svg": "05ce62c2bc01fcb70acd7ad900ea2f6deafde4420262f7307de18e78d1445817",
 "art/sorting.svg": "f4d711e72b3ced2238901e0d3f42ea2d4058a0f26ac2f20019229cf2d57ac9a0",
 "art/tree.svg": "d2c0e164d2e73f77b41424ff6cc6a155f80cfc9221299e7041b304efeab70c69",
 "art/waves.svg": "0f45a8e94da96006ca8cbe672525693ecb606dfaa7ff12eeb28aebd6d93eba1b",
 "art/window.svg": "e52ba51bb5b35588d9d2cbdd13fcfe6c2a53a6848a1a61d5365b0593b1ab2080",
 "art/zen.svg": "20c32fb2a4e7b0f30d7a7c511fd3b1f04e6b4450146f45ba3e7be8a7b8d9323e",
 "icon-180.png": "f2c5d00d8c24ed3d781692c7975dfc5610839aaab8f5c0971ee271784f3c597e",
 "icons/icon-192.png": "dfb8ad684166f9b4fc32ac861036b339091620f728fe9aea51569d28e06a9beb",
 "icons/icon-512.png": "75fecf57e7b00b13e56aa5c877f82fe622f9b45b51a1a6b8e3546376f43ed466",
 "icons/maskable-512.png": "9fa073fa9e4bc5f24d45885fb236c757db9616180be3b8491fd4035d217caaf4",
 "icons/wordmark.svg": "550a98a982823797a41b72ec1a6e170e17d3778d382d17c04d47cd0e39bdddfe",
 "index.html": "99b673f6d0fc9d3754afb696340b3c0fe6c9c8bc80aa1e3636065c5ecc6388c8",
 "js/app.js": "0ee9c7ed809ee06812cae1dece8cdd0d57d54112df48696d27a70d8e32b06332",
 "js/audio/ambient.js": "74900762614eb8a9f6dd03f25e749163c652f84936b07c00ea743509e5dff3e9",
 "js/auth/providers.js": "2e05a798e702a6d6c4a22cc312e169d4ed0d6995ed63f60a33ad846de6111029",
 "js/data/demo.js": "c428b95471757d53100838a58c7c297525bd3694b6031a9b3095a624f13ce4db",
 "js/data/exercises.js": "7a4298d9fea8a11152a92da583d04dd55fa3bd09d866e8a312dd0103ca618d86",
 "js/data/lessons.js": "0faff2326eac6b64edda64603252cb855b7551b70e9408b01e8664e504db2d43",
 "js/domain/backup.js": "d4f6b8cbeb8d8c55f09349139cb3afef297efddc07af9691aac3b283f045dcda",
 "js/domain/bills.js": "dd9ecafe4f84970534bd00eabe2f1e25a707e71ce1cd2fb18df6d570ddab4600",
 "js/domain/bossEngine.js": "822889b227e4e5645aa487d1d3bf09be01eed283b773017b4780803bdfc075a0",
 "js/domain/budgetEngine.js": "257db5acba8df3b28386ad2bd19eea76bf1d236c6c88f98bcd080aad4e1dacbf",
 "js/domain/clock.js": "fa0f981eb158b1ab3991b345fb7997596cf3e808d7e4d46dedebb1f76536cae6",
 "js/domain/dailyCode.js": "69dc2bd4f264d715697843eb6a2ae33e1fc38af7b3a3d0e4daccc4d988742b58",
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
 "js/domain/quests.js": "707111c1c5819eae8eab4145cc9479bd6bebb1d83b0285d2e1f146a1e5fcd990",
 "js/domain/receiptText.js": "bdff9a72978ed4f92aaae46542f12b7afddd84d6c1cfacf539e7f34afbba3e6c",
 "js/domain/reminders.js": "fa4b0989d16b579256f411bdbbef2f98a54adc6bb66514e41b4c46410831ac41",
 "js/domain/session.js": "024a3534e274cdd562fe1428f2d4288774ec481ea91bfb278866429cf8bb7754",
 "js/domain/streakEngine.js": "97d56dbca6c0ab83f26adee56ec7a6387dc6df025f57067d6348c8a1e1298dbb",
 "js/domain/timer.js": "32318edeee6db78803d63245c72794808158117c155dd217ddca57bc6a2adf60",
 "js/domain/undo.js": "93fe219c33c55db25449cce45a2a78a72c990730a46a6910e52a39a565139f5c",
 "js/domain/units.js": "815a5bdbaf4a1c3c0ad7e6967af8d0bb81e7a70eec1d162e4cf8f43f4d9162b8",
 "js/domain/workoutFilter.js": "cf87d6eec257c28fddfd587e1a80edc80bab93a420d075c7b60bb7835658ccd1",
 "js/domain/xpEngine.js": "b944ba7cce8c00cb2f7e4aea91950b81780734915c4969b51726e4243a560b25",
 "js/mind/body.js": "1b799f17408b8403460345610666cbcff3ae8b694058a2f7f1ed6682a69b1c38",
 "js/mind/goalAdvice.js": "96a31e5d07efb1b5f0cff4bd6fedf4a02feefb205ae0eb762fb97681e8be39f0",
 "js/mind/habits.js": "7e7e0727ee5617e000ca75dadab4e46804b8c09a74c794024cf04e6ea5dc53a6",
 "js/mind/life.js": "716a54d51951103723e6d0c49223bdce1e1bb5c7c3bb01c4876906994d266359",
 "js/mind/money.js": "39aaa2e185cbc44d1a23b7a2e0f9bd5e5d2beeb1b1264ae21f863be64b79f5ef",
 "js/mind/orchestrator.js": "c39df25d95d7591b0b44a64adedc72db156302acf013f450ea961a33f1a56df8",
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
 "js/reset/content.js": "5301937ad4c377299484b9468a1ad234c0b07404a666f645276b52d908c02c2c",
 "js/reset/games/bubbles.js": "e0a5e4029fba1302551f49aea40e8dc6e7458794294d52cf6d5c9df804d5b6ae",
 "js/reset/games/firefly.js": "a4607d4928fd2e3cafb183c3dc3904441f92f752a95de74b2476a12f9c19ee63",
 "js/reset/games/rain.js": "15994f4ee760c7d9204978d9512fe4ebaba2de37406202b5e688a5d1f2e2a58f",
 "js/reset/games/sorting.js": "fafc50288c29c2da34c9085668b88bbaec70eb616752c9f9224ff83aaf9f2912",
 "js/reset/games/tree.js": "198700c5e68de3336e2593276fde21cde3159ddaba72791c9821a44a407feedf",
 "js/reset/games/waves.js": "87a4b33b68459368c9fc7c258a1e25961d186bc648b87dcae55a6fe3fe361bce",
 "js/reset/games/zen.js": "6eb038d690b3426ae79574f12d199171a15e5c52008dc54062bb2a7c5768451d",
 "js/reset/limit.js": "5b896b86cd5194631eb7f0e3ad7e051d19bb9db91d67c9eca4878929cd2d95a8",
 "js/storage/adapters.js": "f23e169d479e77ddde63eb5fb64004da9c2f63cda7e86dee81c73b0f99d898c1",
 "js/storage/migrations.js": "193950ba79492dd9cbb4bc5426b7595b337101973222815152becd5fbac0d1cb",
 "js/storage/receipts.js": "36b5a3a32168ad49d14c3f14bac7a328f99b3866f93fed105212b10ade6aaf3e",
 "js/storage/schema.js": "cbcb2b2aaec3e3b3f69ef77fdbe0df712a903c3339f24386021fca1f6d744010",
 "js/storage/store.js": "46b51000844ca64bff53e5adec3af39a327a8fe9880f0daa0cb9b6e70329cefa",
 "js/ui/code.js": "dc68ae6eba16f62ce6ee59237c608bbb57211e1bf9ce608c277f5c5f3a76374f",
 "js/ui/common.js": "d93dfb336908b60290189d1f5799c2270a4676732772272c4fe4e33cb3d48a3c",
 "js/ui/effects.js": "b06e94a71655512bdd2a16c935d69c96f2deb50a90860d82e25bc88550635bdd",
 "js/ui/files.js": "e7d9e38f61f479a29b23919862667c3168bdc1357f836c6727d8147bb24e0e8f",
 "js/ui/goals.js": "cfd309291c1bba152561f42c4fd21458953234a9e78c9ba6e7fcd0481c788c2d",
 "js/ui/health.js": "cb982e8e9dbfce14b98c38e7b5fa456e562fd5ee2e624d16744745f3eb8058ec",
 "js/ui/intro.js": "1fbaee1f82a147fb29f74f87f50e8455d686ff96cb270955e9719a75d98a1318",
 "js/ui/life.js": "2122188a7c5c387e22d589765aac4dadb51e6b31865c90e14c7ec947974adec2",
 "js/ui/logo.js": "e948cc41aea956e78f1ed79fec5956c802cff9ca3f88da6ab39ef4afdc6fcd40",
 "js/ui/meditate.js": "aca7f8f4e582b35af2c44cf41aba1684c314f392a9cd5953d7d5143b4bd338e8",
 "js/ui/mind.js": "5df52a88abf93230f814982c5362e6d6fb954d880286fdadb7dfce3d6559aba2",
 "js/ui/models.js": "336586d41bf949d590ea41da03b03673f9674085bcaa8d9e3b5b26cc76c7b1d2",
 "js/ui/money.js": "33c415814a3ef94d9e19fc9ee65135d1d0c4f8f4e37756a847788237f5f53b0c",
 "js/ui/planSheet.js": "5be29e43f6a071bf62c2db28c5b6284a3b8a8534211846f5dfd74db8a32c609a",
 "js/ui/profile.js": "14c4276d9fb9e3b7289dc6d488113ce271e22e21a1f3cb67fad29fa72dd2c736",
 "js/ui/quests.js": "e370b40040ed528044930e476a2ae3c9e602e8dc1a124b8d43541f1f9048d8d4",
 "js/ui/receiptBox.js": "0c2b76b5c50f275abadb84c7af7fac52a8312ebadfdcf401e4350942485cab8a",
 "js/ui/recovery.js": "40fb94e03a33b51e07fd829114161a75569ebe639862a1fc26f79f4fecb8618a",
 "js/ui/reset.js": "8b09a334baad30cc4ddb8d7b186790cd59c1c2eb06bfa13da07b032fca7c3220",
 "js/ui/sheets.js": "adbf8c9922bf2f4a3e1155defaa8b5051bdaf9607451c995a9584037bdf4db57",
 "js/ui/timer.js": "fe5a2ec3422281fa1cf72ed1eff4ed41bcf845013347ee6637cffd3fb7c4c199",
 "js/ui/today.js": "c7678a7cd8b3800e99712a5e72703cd5e7ca986d285f81c7a8b198aceb4a43b8",
 "js/ui/train.js": "95e93d6c41e7b313cb42a7d92f619fb3b93b466f0a7d06670091d19fc733de2d",
 "js/ui/welcome.js": "873bcc3b707871aa75149555a36920027b977a1a10342f836d6fa657063752ea",
 "js/ui/workout.js": "b486b4891df659d02d5a667933427cb71f7e712384ea879235fac71aceb5e23c",
 "logo.svg": "eb22d465778b2f39f4f8b48ba851641b03e2b548027a50ce27876d14b932e8f2",
 "manifest.webmanifest": "c235edc7e7df33e8c764cc6ae209f83c854b2a2fc41d84689c22f4d74724213a",
 "offline.html": "b94dffeaaee5e2a2d606886c4d5c126b22d0e640aea902a2c83db62025034238",
 "style.css": "ec0cf96048f2102edf0da79b6e3d4496ffb85c050a31989022b4fa9d73fe014f"
};
// </stamp>
const scope = self.registration.scope, PATH = new URL(scope).pathname;
/** The folder is part of the name, so two copies on one address never delete each other's files. */
const PREFIX = `swarthh-${PATH}-`, CACHE = PREFIX + VERSION, OLD = /^swarthh-[0-9a-f]+$/;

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
  for (const name of await caches.keys()) if ((name.startsWith(PREFIX) || OLD.test(name)) && name !== CACHE) await caches.delete(name);
  await self.clients.claim();
})()));
/** Tapping "your timer ended" brings SWARTHH to the front. */
self.addEventListener('notificationclick', (event) => { event.notification.close(); event.waitUntil(self.clients.matchAll({ type: 'window' }).then((all) => (all[0] ? all[0].focus() : self.clients.openWindow(scope)))); });
self.addEventListener('message', (event) => { if (event.data === 'update') self.skipWaiting(); });

async function saved(path) { return (await caches.open(CACHE)).match(new URL(path, scope)); }
self.addEventListener('fetch', (event) => {
  const { request } = event, url = new URL(request.url), here = new URL(scope);
  if (request.method !== 'GET' || url.origin !== here.origin || !url.pathname.startsWith(here.pathname)) return;
  const path = decodeURI(url.pathname.slice(here.pathname.length)) || 'index.html';
  if (Object.hasOwn(FILES, path)) event.respondWith(saved(path).then((hit) => hit ?? fetch(request)));
  else if (request.mode === 'navigate') event.respondWith(fetch(request).catch(async () => {
    const page = await saved('offline.html');
    // Its links must work from any address below this folder.
    return page ? new Response((await page.text()).replaceAll('href="', `href="${PATH}`), { headers: { 'content-type': 'text/html; charset=utf-8' } }) : Response.error();
  }));
});
