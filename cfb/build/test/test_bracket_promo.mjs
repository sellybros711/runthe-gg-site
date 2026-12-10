/*
 * test_bracket_promo.mjs : the CFP Bracket Challenge pop-up (assets/rtg-promo.js).
 *
 *   node cfb/build/test/test_bracket_promo.mjs
 *   SHOTS=<dir> node cfb/build/test/test_bracket_promo.mjs     and a screenshot per game
 *
 * The owner's call (2026-12-09): a pop-up on College Football, Perfect Season, Run The Pitch,
 * the Arcade and Shut The Door, once per IP address across all of them. The server keeps the
 * "once" (`supabase/198_promo_once.sql`); here it is a stub that answers what each case needs.
 * Held: every page carries the tag, the pop-up draws when the server says yes and never when it
 * says no, a browser asks once, nothing is asked after the lock or on the bracket page itself,
 * somebody already playing is never interrupted, and it links to the bracket with the game.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const CHROME = process.env.PS_CHROME || '/opt/pw-browsers/chromium';
const PW = process.env.PS_PLAYWRIGHT || '/opt/node22/lib/node_modules/playwright/index.js';
const SHOTS = process.env.SHOTS || '';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css',
  '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.ico': 'image/x-icon', '.woff2': 'font/woff2' };
const LOCK = Date.parse('2026-12-19T00:00:00Z');

let fails = 0, passes = 0;
const ok = (label, cond, extra) => {
  if (cond) passes++; else fails++;
  console.log('  ' + (cond ? 'ok  ' : 'FAIL') + '  ' + label + (extra ? '   ' + extra : ''));
};

const PAGES = {
  'cfb/index.html': 'cfb', 'cfb/fantasy/index.html': 'cfb_fantasy', 'football/index.html': 'football',
  'football/fantasy/index.html': 'nfl_fantasy', 'soccer/index.html': 'soccer', 'arcade/index.html': 'arcade',
  'shut-the-door/index.html': 'shutdoor',
};
for (const d of fs.readdirSync(path.join(ROOT, 'arcade'))) {
  const f = `arcade/${d}/index.html`;
  if (fs.existsSync(path.join(ROOT, f)) && fs.readFileSync(path.join(ROOT, f), 'utf8').includes('rtg-privacy.js')) PAGES[f] = 'arcade_' + d;
}

console.log('\nTHE TAG IS ON EVERY GAME');
for (const [f, g] of Object.entries(PAGES)) {
  const s = fs.readFileSync(path.join(ROOT, f), 'utf8');
  const priv = s.indexOf('/assets/rtg-privacy.js'), tag = s.indexOf(`/assets/rtg-promo.js?v=2" data-game="${g}"`);
  ok(`${f} (${g})`, priv > 0 && tag > priv);
}
const sql = fs.readFileSync(path.join(ROOT, 'supabase/198_promo_once.sql'), 'utf8');
const js = fs.readFileSync(path.join(ROOT, 'assets/rtg-promo.js'), 'utf8');
ok('the page and the server end it at the same time',
  sql.includes("('cfb-bracket-2026', '2026-12-19T00:00:00Z')") && js.includes("Date.parse('2026-12-19T00:00:00Z')"));
const bracket = JSON.parse(fs.readFileSync(path.join(ROOT, 'cfb/data/bracket/bracket_2026.json'), 'utf8'));
ok('and that is when brackets lock', Date.parse(bracket.locks_at) === LOCK);

let pw;
try { pw = (await import(PW)).default; } catch (e) {
  console.log('\nPlaywright is not available here, so the browser checks cannot run.');
  console.log(fails ? `\n${fails} FAILED, ${passes} ok` : `\nall ${passes} ok`);
  process.exit(fails ? 1 : 0);
}
const browser = await pw.chromium.launch({ executablePath: CHROME });

/* One context is one browser: its localStorage carries from load to load. */
async function visit(ctx, rel, w = {}) {
  const pg = await ctx.newPage();
  await pg.setViewportSize({ width: 390, height: 844 });
  const boom = [];
  pg.on('pageerror', (e) => boom.push(String(e).slice(0, 160)));
  const asks = [];
  await pg.addInitScript((now) => { window.__RTG_PROMO_TEST = true; if (now) window.__RTG_PROMO_NOW = () => now; }, w.now || (LOCK - 2 * 86400000));
  await pg.route('**/*', async (r) => {
    const u = new URL(r.request().url());
    if (u.pathname === '/rest/v1/rpc/promo_claim') {
      asks.push(JSON.parse(r.request().postData() || '{}'));
      return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(w.answer !== false) });
    }
    if (u.hostname !== 'local.test') return r.abort();
    let p = decodeURIComponent(u.pathname);
    if (p.endsWith('/')) p += 'index.html';
    const f = path.join(ROOT, p);
    if (!fs.existsSync(f)) return r.abort();
    await r.fulfill({ status: 200, contentType: TYPES[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) });
  });
  await pg.goto('http://local.test/' + rel.replace(/index\.html$/, ''), { waitUntil: 'load' });
  if (w.tap) await pg.mouse.click(5, 400);
  await pg.waitForTimeout(w.wait || 2600);
  const shown = await pg.evaluate(() => !!document.getElementById('rtg-promo'));
  return { pg, boom, asks, shown };
}

console.log('\nEACH GAME DRAWS IT, ONCE');
for (const [f, g] of Object.entries(PAGES)) {
  if (f.startsWith('arcade/') && f !== 'arcade/index.html' && f !== 'arcade/crossword/index.html') continue;
  const ctx = await browser.newContext();
  const h = await visit(ctx, f, { wait: g === 'shutdoor' ? 6000 : 2600 });
  const href = h.shown && await h.pg.getAttribute('#rtg-promo .rtgp-g', 'href');
  ok(`${g}: drawn when the server says yes, linking to the bracket from ${g}`,
    h.shown && href === '/cfb/bracket/?from=' + g && h.asks.length === 1 && h.asks[0].p_key === 'cfb-bracket-2026', href);
  if (SHOTS && h.shown) await h.pg.screenshot({ path: path.join(SHOTS, `promo-${g}.png`) });
  ok(`  no page error`, !h.boom.some((b) => /promo/i.test(b)), h.boom.join(' | '));
  await h.pg.close();
  const again = await visit(ctx, f, { wait: 2200 });
  ok('  the same browser never asks again', !again.shown && again.asks.length === 0);
  await again.pg.close();
  await ctx.close();
}

console.log('\nTHE RULES');
{
  const ctx = await browser.newContext();
  const pg = await ctx.newPage();
  const asks = [];
  await pg.route('**/*', async (r) => {
    const u = new URL(r.request().url());
    if (u.pathname === '/rest/v1/rpc/promo_claim') { asks.push(1); return r.fulfill({ status: 200, contentType: 'application/json', body: 'true' }); }
    if (u.hostname !== 'local.test') return r.abort();
    let p = decodeURIComponent(u.pathname); if (p.endsWith('/')) p += 'index.html';
    const f = path.join(ROOT, p); if (!fs.existsSync(f)) return r.abort();
    await r.fulfill({ status: 200, contentType: TYPES[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) });
  });
  await pg.goto('http://local.test/arcade/', { waitUntil: 'load' });
  await pg.waitForTimeout(2600);
  ok('another game\'s automated test never asks the server or draws it',
    asks.length === 0 && await pg.evaluate(() => !document.getElementById('rtg-promo')));
  await ctx.close();
}
{
  const ctx = await browser.newContext();
  const h = await visit(ctx, 'cfb/index.html', { answer: false });
  ok('the server says no (this IP has seen it): nothing drawn', !h.shown && h.asks.length === 1);
  const h2 = await visit(ctx, 'arcade/index.html');
  ok('  and another game in the same browser does not ask again', !h2.shown && h2.asks.length === 0);
  await ctx.close();
}
{
  const ctx = await browser.newContext();
  const h = await visit(ctx, 'soccer/index.html', { now: LOCK + 60000 });
  ok('after the lock nothing is asked or drawn', !h.shown && h.asks.length === 0);
  await ctx.close();
}
{
  const ctx = await browser.newContext();
  const h = await visit(ctx, 'cfb/index.html', { tap: true });
  ok('somebody already tapping is not interrupted', !h.shown && h.asks.length === 0);
  const h2 = await visit(ctx, 'cfb/index.html');
  ok('  and is asked on a later visit instead', h2.shown && h2.asks.length === 1);
  await h2.pg.click('#rtg-promo .rtgp-l');
  ok('  Not now closes it', await h2.pg.evaluate(() => !document.getElementById('rtg-promo')));
  await ctx.close();
}
{
  const ctx = await browser.newContext();
  const pg = await ctx.newPage();
  await pg.addInitScript(() => localStorage.setItem('cfb_bracket_2026', JSON.stringify({ submitted: 1 })));
  await pg.close();
  const h = await visit(ctx, 'cfb/index.html');
  const entered = await h.pg.evaluate(() => { localStorage.setItem('cfb_bracket_2026', '{"submitted":1}'); return true; });
  await h.pg.close();
  const h2 = await visit(ctx, 'football/index.html');
  ok('a browser that has entered the bracket is never asked', entered && !h2.shown && h2.asks.length === 0);
  await ctx.close();
}
{
  const ctx = await browser.newContext();
  const h = await visit(ctx, 'cfb/index.html');
  ok('the pop-up says when brackets lock, in Eastern time',
    /Brackets lock Fri 7pm ET\./.test(await h.pg.textContent('#rtg-promo')));
  await h.pg.keyboard.press('Escape');
  ok('  Escape closes it', await h.pg.evaluate(() => !document.getElementById('rtg-promo')));
  await ctx.close();
}

await browser.close();
console.log(fails ? `\n${fails} FAILED, ${passes} ok` : `\nall ${passes} ok`);
process.exit(fails ? 1 : 0);
