#!/usr/bin/env node
/* Takes real screenshots of a game for a social post. Same rules as record.mjs: the page is served
   from this checkout, as a guest, nothing leaves the machine, so a screenshot shows the code in this
   repo and nothing from anyone's account.

   node scripts/marketing/shoot.mjs <shot> --out marketing/clips/name        writes name-<tag>.png per snap
   node scripts/marketing/shoot.mjs <shot> --date 2026-12-04T18:00:00Z       pretend it is that moment

   A SHOT is a module in scripts/marketing/shots/ (the same files record.mjs plays). A shot that wants
   stills exports `async function snaps(page, t, snap)`: snap('tag') saves a PNG of the screen now.
   `t` is the same as in record.mjs (t.tap, t.hold, t.until). Phone shaped: 1080x1920, or --wide for
   a 1200x675 desktop frame. Needs Playwright (the sandbox's global copy works with node_modules linked). */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const args = process.argv.slice(2);
const opt = (f, d) => { const i = args.indexOf(f); return i < 0 ? d : args[i + 1]; };
const name = args.find((a) => !a.startsWith('--') && !['--out', '--date'].includes(args[args.indexOf(a) - 1]));
if (!name) { console.error('usage: node scripts/marketing/shoot.mjs <shot> [--out prefix] [--date ISO] [--wide]'); process.exit(2); }
const shot = await import(pathToFileURL(path.join(ROOT, 'scripts/marketing/shots', `${name}.mjs`)).href);
if (!shot.snaps) { console.error(`shot "${name}" has no snaps()`); process.exit(2); }
const outPrefix = path.resolve(ROOT, opt('--out', `marketing/clips/${new Date().toISOString().slice(0, 10)}-${name}`));
const CHROME = process.env.PS_CHROME || '/opt/pw-browsers/chromium-1243/chrome-linux64/chrome';
const WIDE = args.includes('--wide');
const VIEW = WIDE ? { width: 1200, height: 675 } : { width: 432, height: 768 }, DPR = WIDE ? 1 : 2.5;
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2', '.woff': 'font/woff',
  '.jpg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif', '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.ico': 'image/x-icon', '.txt': 'text/plain' };
const pw = await import('playwright');
const browser = await pw.chromium.launch({ ...(fs.existsSync(CHROME) ? { executablePath: CHROME } : {}) });
const context = await browser.newContext({ viewport: VIEW, deviceScaleFactor: DPR, isMobile: !WIDE, hasTouch: !WIDE, reducedMotion: args.includes('--still') ? 'reduce' : 'no-preference' });
const page = await context.newPage();
const date = opt('--date');
if (date) await page.clock.install({ time: new Date(date) });
await page.route('**/*', async (r) => {
  const u = new URL(r.request().url());
  if (u.hostname !== 'local.test') return r.abort();
  let rel = decodeURIComponent(u.pathname);
  if (rel.endsWith('/')) rel += 'index.html';
  const f = path.join(ROOT, rel);
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) return r.fulfill({ status: 404, body: '' });
  await r.fulfill({ status: 200, contentType: TYPES[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) });
});
const t = {
  hold: (ms) => page.waitForTimeout(ms),
  async until(fn, ms = 15000, arg) { await page.waitForFunction(fn, arg, { timeout: ms }); },
  async tap(target, { before = 150, after = 350 } = {}) {
    const loc = typeof target === 'string' ? page.locator(target).first() : target;
    await loc.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
    await page.waitForTimeout(250); const b = await loc.boundingBox();
    if (!b) throw new Error(`nothing on screen to tap: ${target}`);
    await page.waitForTimeout(before); await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2); await page.waitForTimeout(after);
  },
};
fs.mkdirSync(path.dirname(outPrefix), { recursive: true });
const snap = async (tag) => { const f = `${outPrefix}-${tag}.png`; await page.screenshot({ path: f }); console.log('wrote', path.relative(ROOT, f)); };
page.on('pageerror', (e) => console.log('page error:', String(e).slice(0, 160)));
await page.goto(`http://local.test${shot.page}`, { waitUntil: 'domcontentloaded' });
if (shot.setup) await shot.setup(page, t);
try { await shot.snaps(page, t, snap); } catch (e) { console.error('the shot failed:', e.message); await snap('failed'); process.exitCode = 1; }
await browser.close();
