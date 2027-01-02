/* The share card.
 *
 *   (nohup python3 -m http.server 8080 &) ; node hoops/build/og.mjs
 *
 * Renders hoops/og-source.html to hoops/og.png at 1200x630, the size every platform
 * crops a share preview from. Run from the repo root with a static server on :8080.
 *
 * WHY THIS EXISTS AT ALL. The link block is what a player's friends actually see, and
 * this game had none of it: no og:image, no og:title, no card. A share of the daily,
 * which is the whole loop of that mode, arrived in a chat as a bare grey URL while the
 * football and college games arrived as a picture of themselves.
 *
 * THE FONTS ARE THE GAME'S OWN FILES (hoops/fonts/), named by og-source.html's own
 * @font-face rules and served by the same static server. They used to come from Google
 * Fonts through curl, because the page's <link> arrived empty through this sandbox's
 * proxy. The site serves its own fonts now, so the card needs no network at all.
 *
 * THE STAGE ON THE RIGHT IS THE FRONT PAGE'S OWN (Career leads, 2026-12-21). The build
 * opens /hoops/ at 1440x900, waits for the hero cast to be drawn, and takes the
 * #ch-stage element as a picture, at one CSS pixel a pixel so every cell stays whole.
 * The hero's cast is drawn fresh on each load, so a rebuild may show other kits.
 *
 * AND IT REFUSES TO WRITE IF A DISPLAY FACE IS MISSING. A share card set in a fallback
 * is worse than yesterday's card, and this repo's own note about measuring type in a
 * headless browser is the reason the check reads the loaded FontFace set rather than
 * document.fonts.check(), which answers true for a family that merely resolves.
 */
import { createRequire } from 'node:module';

/* Playwright is installed globally in this sandbox and not in the repo, which is how
   every other browser-driving check here reaches it. See hoops/check-draft.mjs. */
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');

const browser = await chromium.launch({
  executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome',
  args: ['--no-sandbox'],
});
/* the front page's hero stage, as a picture */
const front = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
await front.goto('http://127.0.0.1:8080/hoops/', { waitUntil: 'domcontentloaded', timeout: 45000 });
await front.waitForSelector('#b-career:not([disabled])', { state: 'attached', timeout: 60000 });
await front.waitForFunction(() => document.querySelectorAll('#ch-cast canvas').length > 0, null, { timeout: 30000 });
await front.waitForTimeout(2500);
const stagePng = await front.locator('#ch-stage').screenshot({ type: 'png' });
await front.close();

const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
await page.goto('http://127.0.0.1:8080/hoops/og-source.html',
  { waitUntil: 'domcontentloaded', timeout: 45000 });
await page.evaluate((src) => { document.getElementById('stage').src = src; }, 'data:image/png;base64,' + stagePng.toString('base64'));
await page.evaluate(() => document.fonts.ready);
await page.waitForTimeout(400);

const fonts = await page.evaluate(() => {
  const loaded = new Set();
  document.fonts.forEach((f) => { if (f.status === 'loaded') loaded.add(f.family.replace(/["']/g, '')); });
  return { pixel: loaded.has('Press Start 2P'), archivo: loaded.has('Archivo') };
});
console.log('faces loaded:', JSON.stringify(fonts));
if (!fonts.pixel || !fonts.archivo) {
  console.log('REFUSING TO WRITE: a display face is missing and the card would be set in a fallback.');
  await browser.close();
  process.exit(1);
}

/* THE BALL IS AN IMAGE NOW, hoops/logo.png, and a screenshot taken before it decodes is a
   card with a hole where the logo goes. So it waits for it, and refuses if it never came. */
const ballOk = await page.evaluate(async () => {
  for (const img of document.querySelectorAll('img.ball, img#stage')) {
    if (!img.complete) await new Promise((r) => { img.onload = img.onerror = r; });
    if (!(img.naturalWidth > 0)) return false;
  }
  return document.querySelectorAll('img.ball, img#stage').length === 2;
});
if (!ballOk) {
  console.log('REFUSING TO WRITE: hoops/logo.png or the hero stage did not load, so the card would have a hole in it.');
  await browser.close();
  process.exit(1);
}

/* THE HEADLINE HAS TO FIT, AND A HEADLESS BROWSER IS THE PLACE THAT CAN SAY SO. It is
   asserted AFTER the face check above and never instead of it: measured in a fallback,
   the headline is a different width from the one that ships. */
const fit = await page.evaluate(() => {
  const h1 = document.querySelector('h1');
  const wrap = document.querySelector('.wrap');
  const ball = document.querySelector('.stage').getBoundingClientRect();
  const r = h1.getBoundingClientRect();
  return { right: r.right, ballLeft: ball.left, bottom: r.bottom,
    wrapWidth: wrap.getBoundingClientRect().width };
});
const words = await page.evaluate(() => { const w = document.querySelector('.wrap').getBoundingClientRect(), st = document.querySelector('.stage').getBoundingClientRect(); return { right: Math.max(...[...document.querySelectorAll('.wrap > *, .feat')].map((e) => { const r = document.createRange(); r.selectNodeContents(e); return r.getBoundingClientRect().right; })), top: w.top, stage: st.left }; });
if (words.right > words.stage - 8) { console.log(`REFUSING TO WRITE: the words run into the stage (${JSON.stringify(words)})`); await browser.close(); process.exit(1); }
if (fit.right > 1200 || fit.bottom > 630) {
  console.log(`REFUSING TO WRITE: the headline runs off the card (${JSON.stringify(fit)})`);
  await browser.close();
  process.exit(1);
}

await page.screenshot({ path: 'hoops/og.png', type: 'png' });
console.log('wrote hoops/og.png');
await browser.close();
