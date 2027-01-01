/**
 * Makes SWARTHH work offline. Each version is saved whole in its own cache, so files from two versions never mix.
 * A new version waits until the user taps "Update now" or closes every SWARTHH tab. This file never sees or stores user data.
 */
// Written by tools/stamp.mjs. Don't edit between these lines.
// <stamp>
const VERSION = 'a7521bd5cfe1';
const FILES = {
 "art/books.svg": "b470eb1a0fba1de6b1faf042fa4519b5044a03641343c80a92b7612f9c677ffd",
 "art/branch.svg": "d9335196cf492d31b520828dc269bbc061f2fcb8051c986356d160e869bb61d4",
 "art/bubbles.svg": "03584cec886a6ae39035cf443fb250ce9c55d6e3ecf1f1f57dfd00fde5f4e7ad",
 "art/chimes.svg": "852e5afc2c60285a51c9c704dd28d56982ac5b90168f6455a6402f5a5a87eb88",
 "art/firefly.svg": "bd0826516f31d86e09afae1ccc0fdccd4bf171d27133dd22bbaf087ee30fc52b",
 "art/letgo.svg": "b1505e14a00df32628d8de87c965a37230ea1f53281365d0c3c70ab5fb509396",
 "art/rain.svg": "d6177205321b2ecdbe90c42f83d2b38d7ff86a91aebf2653f51d615fafcafd81",
 "art/reset.svg": "05ce62c2bc01fcb70acd7ad900ea2f6deafde4420262f7307de18e78d1445817",
 "art/sorting.svg": "f4d711e72b3ced2238901e0d3f42ea2d4058a0f26ac2f20019229cf2d57ac9a0",
 "art/tree.svg": "d2c0e164d2e73f77b41424ff6cc6a155f80cfc9221299e7041b304efeab70c69",
 "art/waves.svg": "0f45a8e94da96006ca8cbe672525693ecb606dfaa7ff12eeb28aebd6d93eba1b",
 "art/window.svg": "e52ba51bb5b35588d9d2cbdd13fcfe6c2a53a6848a1a61d5365b0593b1ab2080",
 "art/wrap.svg": "afcdfa01d9627db86da701b192762eec9c221c02ad46577be331125edbf65692",
 "art/zen.svg": "20c32fb2a4e7b0f30d7a7c511fd3b1f04e6b4450146f45ba3e7be8a7b8d9323e",
 "icon-180.png": "f2c5d00d8c24ed3d781692c7975dfc5610839aaab8f5c0971ee271784f3c597e",
 "icons/icon-192.png": "dfb8ad684166f9b4fc32ac861036b339091620f728fe9aea51569d28e06a9beb",
 "icons/icon-512.png": "75fecf57e7b00b13e56aa5c877f82fe622f9b45b51a1a6b8e3546376f43ed466",
 "icons/maskable-512.png": "9fa073fa9e4bc5f24d45885fb236c757db9616180be3b8491fd4035d217caaf4",
 "icons/wordmark.svg": "550a98a982823797a41b72ec1a6e170e17d3778d382d17c04d47cd0e39bdddfe",
 "index.html": "2126a7d51613232f585a900a611a94fd8db4b5d8e2c621df584c52decb63ed0f",
 "js/app.js": "92ea9a22b36c36eb2b032c662ad96b17469cec511de147e33594ac7ffa1787ba",
 "js/audio/ambient.js": "74900762614eb8a9f6dd03f25e749163c652f84936b07c00ea743509e5dff3e9",
 "js/audio/effects.js": "67c544308f24fb2936b6d38130f530a9ac4b307c47ce8762c6f53f25baf13403",
 "js/auth/providers.js": "2e05a798e702a6d6c4a22cc312e169d4ed0d6995ed63f60a33ad846de6111029",
 "js/data/demo.js": "626c1150487abcc17449e19bc2eb231175348a716670dffbfc3a3602ed03f452",
 "js/data/exercises.js": "7a4298d9fea8a11152a92da583d04dd55fa3bd09d866e8a312dd0103ca618d86",
 "js/data/knowledge.js": "463347dd39c7ebc1955387f1218f205a518c66bec5d4dd47f83175c229044040",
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
 "js/domain/todos.js": "78dfe186b0018ca42371d54244be608d474ab4f1f5d512383cfb090cb7b1ea09",
 "js/domain/undo.js": "692fe6a5ce606ddd82d8c76fbf84615b9ac0790de927ca026ce46a02b0e1e3ba",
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
 "js/reset/content.js": "6463da0917060ecf8ad3131fb9ffd3cfa26571e92ca7db5fd25da1c573628443",
 "js/reset/games/bubbles.js": "a7ebc39af3c3980bb1d836246e4836ed767c576029d5e098c810298e60de24f5",
 "js/reset/games/chimes.js": "bbed36eb4140757d0fdbd35416ff70ceaf2ada2470640cc50cde832c3b03fc3a",
 "js/reset/games/firefly.js": "0200ea7a87e1a1468fb2af40fa0f7517af23a5c3046c296fe4711a298a1b39da",
 "js/reset/games/letgo.js": "f5c80675780318c7fb5c127cbfed6425f32dcdb5d38a8508ffa3b108737f8f50",
 "js/reset/games/rain.js": "8c029ad33db3ac3b5fe830ba0d2dfacc0f269138baa0724d9caebd23fde9ae18",
 "js/reset/games/sorting.js": "bc74cb48ea31e158f86d1a773912ed573f61c4a8227af5bd75715b0279c4a417",
 "js/reset/games/tree.js": "40ce82cce640102bc8b65e3ac235b523b8837ade5d3bae3cf1f134b35aa18385",
 "js/reset/games/waves.js": "21edc52ccd8317ce9f53f35768539e9ab5ef509c905dc53538ca3a709aac4446",
 "js/reset/games/wrap.js": "62da0bc42f4296b28785b3dfd86759ef0c5acea5c4ae303af172935314581216",
 "js/reset/games/zen.js": "6512401537587b66ccaa8648354c67379999fc250940ea6dbccb2a061359c22a",
 "js/reset/limit.js": "5b896b86cd5194631eb7f0e3ad7e051d19bb9db91d67c9eca4878929cd2d95a8",
 "js/storage/adapters.js": "f23e169d479e77ddde63eb5fb64004da9c2f63cda7e86dee81c73b0f99d898c1",
 "js/storage/migrations.js": "1cc3ab85e7a240020b65ee67dbdc44a9b55c07e92e38ffd6a68d80577fdc9a89",
 "js/storage/receipts.js": "36b5a3a32168ad49d14c3f14bac7a328f99b3866f93fed105212b10ade6aaf3e",
 "js/storage/schema.js": "6469736a8188f1d45edffab2e4e1111b926981314a8b354362293ad9111bba3a",
 "js/storage/store.js": "46b51000844ca64bff53e5adec3af39a327a8fe9880f0daa0cb9b6e70329cefa",
 "js/ui/better.js": "07ca98b62a34cb9efd5b75cf2963c5ef24a805432f0827f507ec1bb27ae9889f",
 "js/ui/clock.js": "9761e048f2ab9b5c79476a0ed74dd6f4977bf26d655cbd3d87d608428abf045f",
 "js/ui/code.js": "faf0965aa495e761302cc34422a61d91b54299448a22e26e38330f1ce02b5da9",
 "js/ui/common.js": "cd1c91323e9e760451654daf76cf2e52914262469c71b984078355798131fc99",
 "js/ui/effects.js": "b06e94a71655512bdd2a16c935d69c96f2deb50a90860d82e25bc88550635bdd",
 "js/ui/files.js": "e7d9e38f61f479a29b23919862667c3168bdc1357f836c6727d8147bb24e0e8f",
 "js/ui/goals.js": "a2c9a295de82a306c5c836ebb682ac3376edb4e9b5944383859c772f831c6c2f",
 "js/ui/health.js": "a8d0ce58ccf2d38782b03f92420fc80a3f613ed47eb7e3073cb1efaf70db7872",
 "js/ui/intro.js": "1fbaee1f82a147fb29f74f87f50e8455d686ff96cb270955e9719a75d98a1318",
 "js/ui/learn.js": "c1aa05b3a5589fff60388c96c89403112bf9f75ba09b8f3476dba348c3d5dfe6",
 "js/ui/life.js": "2122188a7c5c387e22d589765aac4dadb51e6b31865c90e14c7ec947974adec2",
 "js/ui/logo.js": "e948cc41aea956e78f1ed79fec5956c802cff9ca3f88da6ab39ef4afdc6fcd40",
 "js/ui/meditate.js": "be265b8ed0fc0f6b5018cef6707e609d6a255cf06f6da448fcd1428b3b4a531b",
 "js/ui/mind.js": "5542af03f002e786a8507b500fae1b015d61e5a906bccf6825f21e72e5619ab8",
 "js/ui/models.js": "336586d41bf949d590ea41da03b03673f9674085bcaa8d9e3b5b26cc76c7b1d2",
 "js/ui/money.js": "74f0f9e1d77fb173e06ef4defc81ce3e83361afc560d7473a2ad781856ee0f18",
 "js/ui/planSheet.js": "5be29e43f6a071bf62c2db28c5b6284a3b8a8534211846f5dfd74db8a32c609a",
 "js/ui/profile.js": "a6fded0a039d04e52df1bdf797f7e070a84f04bd4215a0472d247ab9da9833c0",
 "js/ui/quests.js": "ac463c263c10eccf8e68ceea863413899b15b7dbdf1dd757e3dc30d092d1c17f",
 "js/ui/receiptBox.js": "0c2b76b5c50f275abadb84c7af7fac52a8312ebadfdcf401e4350942485cab8a",
 "js/ui/recovery.js": "40fb94e03a33b51e07fd829114161a75569ebe639862a1fc26f79f4fecb8618a",
 "js/ui/reset.js": "53c1afa762aacc96c6a4e47f1d7e491f3b6c28a0b8ea105213334109c6a77361",
 "js/ui/sheets.js": "adbf8c9922bf2f4a3e1155defaa8b5051bdaf9607451c995a9584037bdf4db57",
 "js/ui/timer.js": "fe5a2ec3422281fa1cf72ed1eff4ed41bcf845013347ee6637cffd3fb7c4c199",
 "js/ui/today.js": "163a64b31920d9d5540c82af2d97485d29753f7d267cddc6e583d73cbd83e408",
 "js/ui/todo.js": "1115838d9f02e53faf37c926f512bf82538a650294ef7803f312a0454c5cf64f",
 "js/ui/train.js": "4a5b1313f74e83aededbb56a21767ef00fb5152ac375e98b1c02a8dd3fb569b2",
 "js/ui/welcome.js": "873bcc3b707871aa75149555a36920027b977a1a10342f836d6fa657063752ea",
 "js/ui/workout.js": "b486b4891df659d02d5a667933427cb71f7e712384ea879235fac71aceb5e23c",
 "logo.svg": "eb22d465778b2f39f4f8b48ba851641b03e2b548027a50ce27876d14b932e8f2",
 "manifest.webmanifest": "c235edc7e7df33e8c764cc6ae209f83c854b2a2fc41d84689c22f4d74724213a",
 "offline.html": "b94dffeaaee5e2a2d606886c4d5c126b22d0e640aea902a2c83db62025034238",
 "style.css": "51b4e22c63c1fe7af2977c7b7081c2a20575bbceb72f0c43e46b0156db12171e"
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
