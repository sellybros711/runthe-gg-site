#!/usr/bin/env node
/* The arcade's game pages open dark (the owner's arcade floor, 2026-12-10).
 *
 *   node scripts/check-arcade-theme.mjs
 *
 * - a first visit is dark, whatever the system setting is;
 * - a light value left in the suite's shared key by the old boot (it was seeded from the system
 *   setting, never chosen) does not make the arcade light;
 * - the toggle still works, and a player who picks light keeps light on the next page;
 * - the shared key is not rewritten by the boot (other games read it).
 */
import { serve, launch, page, GAMES, reporter } from './lib/arcade-harness.mjs';

const R = reporter();
const { srv, base } = await serve();
const browser = await launch();
const theme = (p) => p.evaluate(() => document.documentElement.getAttribute('data-theme'));
const PAGES = GAMES.concat(['archive', 'join']);

R.section('Every page opens dark on a light system with the old seeded key');
for (const g of PAGES) {
  const { ctx, p } = await page(browser, base, { tier: 'guest', vp: { width: 390, height: 844 }, mobile: true });
  await p.emulateMedia({ colorScheme: 'light' });
  await ctx.addInitScript(() => { if (!sessionStorage.getItem('t')) { sessionStorage.setItem('t', '1'); localStorage.setItem('runthegrid_theme', 'light'); } });
  await p.goto(base + '/arcade/' + g + '/', { waitUntil: 'domcontentloaded' });
  const t = await theme(p), shared = await p.evaluate(() => localStorage.getItem('runthegrid_theme'));
  R.ok(t === 'dark', g + ' opens dark', t);
  R.ok(shared === 'light', g + ' leaves the shared key alone', shared);
  await ctx.close();
}

R.section('The toggle is a choice, and it is kept');
{
  const { ctx, p } = await page(browser, base, { tier: 'guest', vp: { width: 390, height: 844 }, mobile: true });
  await p.goto(base + '/arcade/almamater/', { waitUntil: 'load' }); await p.waitForTimeout(1200);
  await p.evaluate(() => document.getElementById('themeBtn').click()); await p.waitForTimeout(200);
  R.ok((await theme(p)) === 'light', 'the toggle turns the lights on');
  R.ok((await p.evaluate(() => localStorage.getItem('arcade_theme'))) === 'light', 'the choice is saved');
  await p.goto(base + '/arcade/career/', { waitUntil: 'domcontentloaded' });
  R.ok((await theme(p)) === 'light', 'the next game opens light');
  await p.waitForLoadState('load'); await p.waitForTimeout(1200);
  await p.evaluate(() => document.getElementById('themeBtn').click()); await p.waitForTimeout(200);
  await p.goto(base + '/arcade/guess/', { waitUntil: 'domcontentloaded' });
  R.ok((await theme(p)) === 'dark', 'and back to dark is kept too');
  await ctx.close();
}

await browser.close(); srv.close();
if (R.fails()) { console.log('\n' + R.fails() + ' failed'); process.exit(1); }
console.log('\nthe arcade opens dark');
