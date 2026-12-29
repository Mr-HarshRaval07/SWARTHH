/**
 * Two H's that share one post. The first (class "you") has a level bar: who you are today.
 * The second (class "next") has a bar that steps up: who you are becoming. All shapes, no fonts. 136 wide, 100 high.
 */
export const EMBLEM = '<path class="you" d="M0 0h22v40h34V0h22v100H56V60H22v40H0z"/><path class="next" d="M78 47h18V33h18V0h22v100h-22V53H96v14H78z"/>';
const LETTERS = '<path class="you" d="M66 29C62 10 48 0 33 0 14 0 1 11 1 28c0 18 13 25 30 30 11 3 15 6 15 12 0 7-6 11-14 11-9 0-14-5-16-14L-3 72c3 18 16 28 35 28 21 0 36-12 36-31 0-18-12-26-30-31-11-3-15-5-15-10 0-6 5-9 11-9 7 0 11 4 13 11z"/>'
  + '<path class="you" d="M74 0h23l13 63L124 0h20l14 63L171 0h23l-25 100h-22l-13-57-13 57H99z"/>'
  + '<path class="you" fill-rule="evenodd" d="M221 0h24l35 100h-24l-6-19h-34l-6 19h-24zM222 62h22l-11-36z"/>'
  + '<path class="you" fill-rule="evenodd" d="M291 0h40c23 0 37 12 37 32 0 14-7 24-19 29l22 39h-25l-19-35h-14v35h-22zM313 19v27h16c11 0 17-5 17-14 0-8-6-13-17-13z"/>'
  + '<path class="you" d="M375 0h80v20h-29v80h-22V20h-29z"/>';
/** In the name both H's stand alone, because it must be readable at a small size. The second keeps its rising bar. */
export const WORDMARK = { box: '-4 -1 648 102', shapes: `${LETTERS}<path class="you" d="M468 0h22v40h34V0h22v100h-22V60h-34v40h-22z"/><path class="next" d="M560 0h22v50h17V38h17V0h22v100h-22V58h-17v12h-17v30h-22z"/>` };
export const emblem = `<svg class="emblem" viewBox="0 0 136 100" aria-hidden="true">${EMBLEM}</svg>`;
export const wordmark = `<svg class="wordmark" viewBox="${WORDMARK.box}" role="img" aria-label="SWARTHH">${WORDMARK.shapes}</svg>`;
