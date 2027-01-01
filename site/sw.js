/**
 * Makes SWARTHH work offline. Each version is saved whole in its own cache, so files from two versions never mix.
 * A new version waits until the user taps "Update now" or closes every SWARTHH tab. This file never sees or stores user data.
 */
// Written by tools/stamp.mjs. Don't edit between these lines.
// <stamp>
const VERSION = 'd0d3c7712d67';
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
 "js/app.js": "3568a98dda18eb565704323c4acd3ac8b64af05ad3b72121f2bf7b50c3d827ce",
 "js/audio/ambient.js": "74900762614eb8a9f6dd03f25e749163c652f84936b07c00ea743509e5dff3e9",
 "js/audio/effects.js": "67c544308f24fb2936b6d38130f530a9ac4b307c47ce8762c6f53f25baf13403",
 "js/auth/providers.js": "2e05a798e702a6d6c4a22cc312e169d4ed0d6995ed63f60a33ad846de6111029",
 "js/data/challenges.js": "6c2e73201c8d5b648fc306f589aa5dc10c9d0f2cd14ae32d6ce89a8ccedd6021",
 "js/data/demo.js": "bdd6bf0f8af4ba276b70a1cd131a01c694af5f72bae208683458098a40ef7624",
 "js/data/exercises.js": "7a4298d9fea8a11152a92da583d04dd55fa3bd09d866e8a312dd0103ca618d86",
 "js/data/knowledge.js": "5e416e44deb684d94ba0f9d792be3b1c99c92ad44e8734335ef7ff3c5acd9ef5",
 "js/data/lessons.js": "0faff2326eac6b64edda64603252cb855b7551b70e9408b01e8664e504db2d43",
 "js/domain/backup.js": "d4f6b8cbeb8d8c55f09349139cb3afef297efddc07af9691aac3b283f045dcda",
 "js/domain/bills.js": "dd9ecafe4f84970534bd00eabe2f1e25a707e71ce1cd2fb18df6d570ddab4600",
 "js/domain/bossEngine.js": "b2bbacb2597390e36f3105ccb974877b3fd7655e5a50a35225c4bfbcad8e41a2",
 "js/domain/budgetEngine.js": "257db5acba8df3b28386ad2bd19eea76bf1d236c6c88f98bcd080aad4e1dacbf",
 "js/domain/challenges.js": "f8d2cc79b0b6d9688316b3dde21a854db9ecfb2780661cc00847a8534f1e44f2",
 "js/domain/clock.js": "fa0f981eb158b1ab3991b345fb7997596cf3e808d7e4d46dedebb1f76536cae6",
 "js/domain/dailyCode.js": "69dc2bd4f264d715697843eb6a2ae33e1fc38af7b3a3d0e4daccc4d988742b58",
 "js/domain/dates.js": "1b670ce8e5948cd78d017ddbd063002d75a975afb85d8e5ee6ee8ba0bfed89a5",
 "js/domain/encourage.js": "ab3446a2c33cc57f0aa128bd02446eddcc459f6b64f1e8282e28aec73cf04b5c",
 "js/domain/exporters.js": "78b8c763c0aed9c2f33304523c74c4d2d75f433bca61a3910a88aae82640db9b",
 "js/domain/financeEngine.js": "95ceed172c988ce4ce3be3b68154bd0438e511840575f84015878d74ae931fff",
 "js/domain/game.js": "0fb2274461d18b40731b50e85a2d98518f107e48b66edc8d88796367237071bd",
 "js/domain/goals.js": "91f7855f4ba589437e558f9b01a9ad79e71c7d0302b223d0c589c11f72eb899c",
 "js/domain/healthEngine.js": "59653a4e43b49b8ba700f2348540a6461182e4eca0fd243a1d35a04f32416e4f",
 "js/domain/life.js": "499d4d7df1cc6c265b769056e71905bf8af6bb075867eb465149bcaca5a8b1d2",
 "js/domain/mlModels.js": "4eed385387fb6db085ce7c83b4c0c1bcb5ba56335b883bf6ae4395d0e307404e",
 "js/domain/plan.js": "ef9a16bcd41192c1cb7f13884cb586972fb636ce1b42a17063ce023fe224952f",
 "js/domain/quests.js": "abc6f3a6d044f44a6494526139e6b75156553a8b89d468c750f4125db05a11e6",
 "js/domain/receiptText.js": "bdff9a72978ed4f92aaae46542f12b7afddd84d6c1cfacf539e7f34afbba3e6c",
 "js/domain/reminders.js": "55979621c5a72903e87aed4d2e49ecbf894a8793b893db4dfd6b1d5330b3f3e5",
 "js/domain/rest.js": "408b3cbb3dd1bf65aa2e0b99740f83537d1996493347721019df3b2093e8fcc1",
 "js/domain/session.js": "024a3534e274cdd562fe1428f2d4288774ec481ea91bfb278866429cf8bb7754",
 "js/domain/streakEngine.js": "e57cb35ea5ca354db81eb2b04f56b152c539f1bb36880c6c1476f8cb7f07217d",
 "js/domain/timer.js": "bf2537db6462b98c9bb878e690414411edd07d0344bd18c21c80ab58500ead22",
 "js/domain/todos.js": "7c5f0454a02cb3b1cfb3b51a199ad48d04654d2b5e19c03f8a5177829fd5dc11",
 "js/domain/undo.js": "ddbf240c4891c8e6203c682d0440b932cdf78f9eddfcb8150d37f8c2d886e005",
 "js/domain/units.js": "815a5bdbaf4a1c3c0ad7e6967af8d0bb81e7a70eec1d162e4cf8f43f4d9162b8",
 "js/domain/workoutFilter.js": "cf87d6eec257c28fddfd587e1a80edc80bab93a420d075c7b60bb7835658ccd1",
 "js/domain/xpEngine.js": "6613f907fe444d171fc725e12495cf29ee37b7efee92c53fb4115074c62521f4",
 "js/mind/body.js": "75259f5e48d4a7e4ab379b2f77787935d74cc50b5ca5e344ddfefd5b8e4e3d46",
 "js/mind/goalAdvice.js": "96a31e5d07efb1b5f0cff4bd6fedf4a02feefb205ae0eb762fb97681e8be39f0",
 "js/mind/habits.js": "011fc325acf38128ecd3a579971ab38ab98e22801c6901e3ea5eb1cd8e453180",
 "js/mind/life.js": "716a54d51951103723e6d0c49223bdce1e1bb5c7c3bb01c4876906994d266359",
 "js/mind/money.js": "39aaa2e185cbc44d1a23b7a2e0f9bd5e5d2beeb1b1264ae21f863be64b79f5ef",
 "js/mind/orchestrator.js": "08e6b3a6e63bb99836e7ad6b7f6ef6cf43853a72fe4459da8c4eeb5c53719b50",
 "js/mind/review.js": "5a8246807aa954b75930b5a9791cd04568dc5a147a0e8658496586adf4e0a05c",
 "js/ml/budgetModel.js": "fdfaa189ba384f9a0e96fee9501680fa32a0d193e6d77abdd86e784d94f09551",
 "js/ml/habitModel.js": "5a28a526b52f9f31c69cb0cf71b96f3d39313110e4271171dd1b893e39721235",
 "js/ml/linear.js": "3f2e8d086b83bca82bb875ef32cba0c2398205b39785c769805ead35f7272bdd",
 "js/ml/logistic.js": "c06474597a419850ed24e8368c32b69b64513db2e5b40123c83901a13ba1e394",
 "js/ml/metrics.js": "4dfa611aad9c85cff579c31bae564c6045b77fedc7be6f11e6da320f18ee3f5b",
 "js/ml/preprocess.js": "41052b9c07130ca691201bdbb937098636a097d73b943e2912e9e22783d1efad",
 "js/ml/service.js": "dbdc71a6d13452a321a8578fb280ed39012b66bf7c6c962657217b0086e4a909",
 "js/ml/trainer.js": "749da9959cd80e230754bf2572631a0520ab92db1382d34d716a06ba2de699e9",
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
 "js/storage/migrations.js": "6c1d78127b4c828a18715abd3148624aa19f7e110c0ab7659d37d47068b135d4",
 "js/storage/receipts.js": "36b5a3a32168ad49d14c3f14bac7a328f99b3866f93fed105212b10ade6aaf3e",
 "js/storage/schema.js": "215e6f0071c15bf453c19e9ff37f5817fb48e3c56672d4ee8c2eeb819875bd3c",
 "js/storage/store.js": "011125a104954c532bcd8c87e9dc933f34b9181f9462b65adb844bd30b5b7a60",
 "js/ui/better.js": "53815939b329ffb3b468063942acc2a7c11c4b29d2f9045116ad229623eca795",
 "js/ui/challenges.js": "f1ad504f93a58e4f04bb67ca5d2374526a3cf27a7d182fdb17aa224f135f7d77",
 "js/ui/clock.js": "ad3a15f9224f8d41289330fda05ddc895feb4c6589ae5f000c630ee1029e9408",
 "js/ui/code.js": "faf0965aa495e761302cc34422a61d91b54299448a22e26e38330f1ce02b5da9",
 "js/ui/common.js": "cd1c91323e9e760451654daf76cf2e52914262469c71b984078355798131fc99",
 "js/ui/contact.js": "10b1118e91ae3b61b17faf1263777417288386666e20364dfaee6d46b959743c",
 "js/ui/effects.js": "b06e94a71655512bdd2a16c935d69c96f2deb50a90860d82e25bc88550635bdd",
 "js/ui/evening.js": "94124e6b48cf42cda3b2c004201ddcb6db66948acfda23e661caa198d39639ee",
 "js/ui/files.js": "e7d9e38f61f479a29b23919862667c3168bdc1357f836c6727d8147bb24e0e8f",
 "js/ui/goals.js": "a2c9a295de82a306c5c836ebb682ac3376edb4e9b5944383859c772f831c6c2f",
 "js/ui/health.js": "a8d0ce58ccf2d38782b03f92420fc80a3f613ed47eb7e3073cb1efaf70db7872",
 "js/ui/intro.js": "1fbaee1f82a147fb29f74f87f50e8455d686ff96cb270955e9719a75d98a1318",
 "js/ui/learn.js": "eb1f327a0821d6e1726e198d3d33ad4127c9060e8bb0e4013169fd6f629fad73",
 "js/ui/life.js": "2122188a7c5c387e22d589765aac4dadb51e6b31865c90e14c7ec947974adec2",
 "js/ui/logo.js": "e948cc41aea956e78f1ed79fec5956c802cff9ca3f88da6ab39ef4afdc6fcd40",
 "js/ui/meditate.js": "be265b8ed0fc0f6b5018cef6707e609d6a255cf06f6da448fcd1428b3b4a531b",
 "js/ui/mind.js": "78d07fd0a4b2c0b83388bfbb508a0f9610ea9bbd1391d4ea35766060eed6000d",
 "js/ui/models.js": "336586d41bf949d590ea41da03b03673f9674085bcaa8d9e3b5b26cc76c7b1d2",
 "js/ui/money.js": "74f0f9e1d77fb173e06ef4defc81ce3e83361afc560d7473a2ad781856ee0f18",
 "js/ui/planSheet.js": "5be29e43f6a071bf62c2db28c5b6284a3b8a8534211846f5dfd74db8a32c609a",
 "js/ui/profile.js": "b6e07347eb96016dbe695f3f2723953c66d8f16abe323539591b69f416095151",
 "js/ui/quests.js": "8ba5e6608daad12488be1070a770b5f6f7ed289a3bfccdadd4715a10e3f30e6a",
 "js/ui/receiptBox.js": "0c2b76b5c50f275abadb84c7af7fac52a8312ebadfdcf401e4350942485cab8a",
 "js/ui/recovery.js": "40fb94e03a33b51e07fd829114161a75569ebe639862a1fc26f79f4fecb8618a",
 "js/ui/reset.js": "3b2fd4c8e59bed8f9bb0a493209b84a630e19bb455e8334e8a230ac515910445",
 "js/ui/rest.js": "ba273cbda7d0fffc52aad5c7a55ca6e896920d02f18004115af6541bcf8618ce",
 "js/ui/sheets.js": "adbf8c9922bf2f4a3e1155defaa8b5051bdaf9607451c995a9584037bdf4db57",
 "js/ui/timer.js": "fe5a2ec3422281fa1cf72ed1eff4ed41bcf845013347ee6637cffd3fb7c4c199",
 "js/ui/today.js": "6e07eddd60febafbb5f4410ff403379fa16094df4d615a1c1f17b5b93a0f7e72",
 "js/ui/todo.js": "6243e0f8108328ad1a301d3dd76541685e11f073e385c782e54e4d25d7be4dd2",
 "js/ui/train.js": "4a5b1313f74e83aededbb56a21767ef00fb5152ac375e98b1c02a8dd3fb569b2",
 "js/ui/welcome.js": "873bcc3b707871aa75149555a36920027b977a1a10342f836d6fa657063752ea",
 "js/ui/workout.js": "b486b4891df659d02d5a667933427cb71f7e712384ea879235fac71aceb5e23c",
 "logo.svg": "eb22d465778b2f39f4f8b48ba851641b03e2b548027a50ce27876d14b932e8f2",
 "manifest.webmanifest": "c235edc7e7df33e8c764cc6ae209f83c854b2a2fc41d84689c22f4d74724213a",
 "offline.html": "b94dffeaaee5e2a2d606886c4d5c126b22d0e640aea902a2c83db62025034238",
 "style.css": "55dba9f2a29a1909fb456b75413bc237c0e3bdc49ed58ba62fc68c668b8057bd"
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
