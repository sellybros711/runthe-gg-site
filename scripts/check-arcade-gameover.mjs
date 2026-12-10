#!/usr/bin/env node
/* The GAME OVER screen (arcade/gameover.js), on a real end of a game.
 *
 *   node scripts/check-arcade-gameover.mjs
 *
 * - every game page loads gameover.js;
 * - a lost Alma Mater run opens its result sheet as a GAME OVER card: the banner, the game's
 *   neon border, the score in the pixel font, and NEW HI-SCORE in place of the game's own line
 *   on a first run (it is a personal best);
 * - the sheet's own numbers and buttons are all still there;
 * - the Crossword's out-of-plays notice, which uses the same sheet, gets no banner.
 */
import fs from 'node:fs';
import path from 'node:path';
import { serve, launch, page, GAMES, ROOT, reporter } from './lib/arcade-harness.mjs';

const R = reporter();
const sleep = (ms) => new Promise(r => setTimeout(r, ms));

R.section('Every game loads it');
for (const g of GAMES) {
  const html = fs.readFileSync(path.join(ROOT, 'arcade', g, 'index.html'), 'utf8');
  R.ok(/<script src="\/arcade\/gameover\.js\?v=\d+"><\/script>/.test(html), g + ' has gameover.js');
}

const { srv, base } = await serve();
const browser = await launch();

R.section('A lost Alma Mater run');
{
  const { ctx, p } = await page(browser, base, { tier: 'guest', vp: { width: 390, height: 844 }, mobile: true });
  await p.goto(base + '/arcade/almamater/', { waitUntil: 'load' }); await sleep(1500);
  for (let i = 0; i < 24; i++) {
    if (await p.evaluate(() => !document.getElementById('scrim').classList.contains('hidden'))) break;
    await p.click('#choices .choice >> nth=0', { timeout: 400 }).catch(async () => {
      await p.click('#bailBtn', { timeout: 1500 }).catch(() => {}); await sleep(400);
      await p.click('#choices .choice >> nth=0', { timeout: 1500 }).catch(() => {});
    });
    await sleep(600); await p.mouse.click(5, 300); await sleep(900);
  }
  await sleep(1200);
  const s = await p.evaluate(() => {
    const sh = document.querySelector('#scrim .sheet'), b = sh && sh.querySelector('.rtg-go-b');
    const n = document.getElementById('mRun'), sub = document.getElementById('mSub');
    return {
      open: !document.getElementById('scrim').classList.contains('hidden'),
      skinned: !!(sh && sh.classList.contains('rtg-go')),
      banner: b ? b.firstChild.textContent : null, hi: b ? b.lastChild.textContent : null,
      border: sh ? getComputedStyle(sh).borderTopColor : '',
      font: n ? getComputedStyle(n).fontFamily : '', score: n ? n.textContent : '',
      subShown: sub ? sub.offsetHeight > 0 : null, subText: sub ? sub.textContent : '',
      buttons: ['mShare'].map(id => !!document.getElementById(id)),
    };
  });
  R.ok(s.open && s.skinned, 'the result sheet is a GAME OVER card', JSON.stringify(s));
  R.ok(/^game over$/i.test(s.banner || ''), 'it says GAME OVER', s.banner);
  R.ok(/rgb\(124, 255, 107\)/.test(s.border), 'in Alma Mater\'s neon', s.border);
  R.ok(/Press Start 2P/.test(s.font) && /^\d+$/.test(s.score), 'the score is in the pixel font', s.font + ' ' + s.score);
  R.ok(/hi-score/i.test(s.hi || '') && !s.subShown, 'a first run is a NEW HI-SCORE, said once', JSON.stringify([s.hi, s.subText, s.subShown]));
  R.ok(s.buttons.every(Boolean), 'the sheet keeps its buttons');
  R.ok(p.errs.length === 0, 'no page errors', p.errs.join(' | ').slice(0, 200));
  await ctx.close();
}

R.section('The Crossword out-of-plays notice is not a result');
{
  const { ctx, p } = await page(browser, base, { tier: 'guest', vp: { width: 390, height: 844 }, mobile: true });
  await p.goto(base + '/arcade/crossword/', { waitUntil: 'load' }); await sleep(1200);
  await p.evaluate(() => { document.getElementById('mTitle').textContent = 'No plays left'; document.getElementById('scrim').classList.remove('hidden'); });
  await sleep(400);
  const b = await p.evaluate(() => !!document.querySelector('#scrim .rtg-go-b') || document.querySelector('#scrim .modal').classList.contains('rtg-go'));
  R.ok(!b, 'no banner and no skin on it');
  await ctx.close();
}

await browser.close(); srv.close();
if (R.fails()) { console.log('\n' + R.fails() + ' failed'); process.exit(1); }
console.log('\nthe GAME OVER screen holds');
