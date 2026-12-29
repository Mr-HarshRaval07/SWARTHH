// Draws every logo file from one set of shapes: node tools/brand.mjs. Needs Edge or Chrome to turn SVG into PNG.
import { mkdir, writeFile } from 'node:fs/promises';
import { launch } from '../tests/browser/driver.mjs';
import { EMBLEM, WORDMARK } from '../site/js/ui/logo.js';

const INDIGO = '#1b1730', AMBER = '#ffd36e', at = (name) => new URL(`../site/${name}`, import.meta.url);
const paint = (svg, you, next) => svg.replaceAll('class="you"', `fill="${you}"`).replaceAll('class="next"', `fill="${next}"`);
/** The two H's centred in a square. `share` is how much of its width they fill. */
function icon(size, share, corner = 0) {
  const scale = (size * share) / 136, x = (size - 136 * scale) / 2, y = (size - 100 * scale) / 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}"><title>SWARTHH</title><rect width="${size}" height="${size}" rx="${size * corner}" fill="${INDIGO}"/><g transform="translate(${x} ${y}) scale(${scale})">${paint(EMBLEM, '#f2a52c', AMBER)}</g></svg>`;
}
await mkdir(at('icons'), { recursive: true });
await writeFile(at('logo.svg'), icon(100, 0.76, 0.22));
await writeFile(at('icons/wordmark.svg'), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${WORDMARK.box}"><title>SWARTHH</title>${paint(WORDMARK.shapes, '#1b1730', '#b86a00')}</svg>`);
const browser = await launch(), user = await browser.user(), page = await user.open(null);
// Maskable icons get more room, because phones cut them into circles and other shapes. iOS rounds the corners itself.
for (const [name, size, share, corner] of [['icon-180.png', 180, 0.7, 0], ['icons/icon-192.png', 192, 0.72, 0.22], ['icons/icon-512.png', 512, 0.72, 0.22], ['icons/maskable-512.png', 512, 0.58, 0]]) {
  await page.call('Emulation.setDeviceMetricsOverride', { width: size, height: size, deviceScaleFactor: 1, mobile: false });
  await page.call('Emulation.setDefaultBackgroundColorOverride', { color: { r: 0, g: 0, b: 0, a: 0 } });
  await page.run((svg) => { document.body.style.margin = 0; document.body.innerHTML = svg; document.querySelector('svg').style.display = 'block'; }, icon(size, share, corner));
  await writeFile(at(name), await page.shot());
}
await browser.close();
