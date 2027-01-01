# Themes and sound

## Themes

Six themes (Basic, Honey & Cream, Ocean Blue, Rose & Terracotta, Sage Garden, Lavender), each for day and night, make twelve looks.

- Colours are CSS variables at the top of `site/style.css`. A theme only changes variables, so screens need no theme code.
- `data-palette` and `data-theme` on the page choose the look. "Same as device" follows the system.
- `tests/look.test.mjs` calculates the contrast of text in all twelve looks (WCAG AA). `tests/browser/looks.test.mjs` measures it again on the real screens.
- Movement is switched off for people who ask their device for less motion.

**Add a theme:** copy one palette block in `style.css`, add its name to `PALETTES` in `storage/schema.js` and its preview to `SWATCH` in `ui/common.js`, then run the tests.

## Sound

- The nine sounds (rain, wind, forest, flowing water, ocean waves, fireplace, night, soft tones, slow breathing) are **calculated on the device** in `site/js/audio/ambient.js`.
- There are no recordings, so there are no downloads, no licences and nothing to credit.
- Sound is always off until you tap Play, and never starts after a reload.
- A test renders all nine and checks that they are audible, never distort, and repeat without a click.
- Game sound effects (pops, sand, chimes, water and others) are calculated in `site/js/audio/effects.js`. They are off until you answer yes once, and can be changed in the game or in Profile.
- The pictures in `site/art/` are drawn by `tools/art.mjs` and are also our own.
