#!/usr/bin/env node
/* Records a shot frame by frame on the page's own clock, for games too heavy to film live on a machine with no GPU
   (Shut The Door's 3D mound drew about 5 frames a second under record.mjs). The page's clock is installed and held
   (Playwright's clock: Date, performance.now, timers and requestAnimationFrame), and the camera moves it on 1/30 s at a
   time and takes a picture after each step. So the clip is a smooth 30 fps however slowly the machine draws, and
   anything timed in the page (a meter, a tween) runs exactly as it would on a phone.

   node scripts/marketing/record-stepped.mjs shut-the-door --out /path/to/raw.mp4 [--max 60]

   The same shots as record.mjs (scripts/marketing/shots/<name>.mjs: page, setup, play). In this recorder t.hold(ms)
   and t.until(fn) move the page's clock while they wait, and every step is a frame; setup runs before the camera
   rolls, on the same clock. --max is the most seconds of page time the clip may run (default the shot's seconds).
   Output: 1080x1920 H.264 at 30 fps with a silent track, like record.mjs. Needs Playwright and ffmpeg. */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const args = process.argv.slice(2);
const opt = (f, d) => { const i = args.indexOf(f); return i < 0 ? d : args[i + 1]; };
const name = args.find((a, i) => !a.startsWith('--') && !['--out', '--max'].includes(args[i - 1]));
if (!name) { console.error('usage: node scripts/marketing/record-stepped.mjs <shot> --out raw.mp4 [--max seconds]'); process.exit(2); }
const shot = await import(pathToFileURL(path.join(ROOT, 'scripts/marketing/shots', `${name}.mjs`)).href);
const out = path.resolve(ROOT, opt('--out', `marketing/clips/${new Date().toISOString().slice(0, 10)}-${name}.mp4`));
const MAX = +(opt('--max', shot.seconds || 60));
const FPS = 30, STEP = 1000 / FPS, VIEW = { width: 432, height: 768 }, DPR = 2.5;
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2', '.woff': 'font/woff',
  '.jpg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif', '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.ico': 'image/x-icon',
  '.txt': 'text/plain', '.glb': 'model/gltf-binary', '.gltf': 'model/gltf+json', '.bin': 'application/octet-stream', '.ktx2': 'image/ktx2' };

// the finger, as in record.mjs: a ring where a tap lands, drawn by the page so it is in every frame
const FINGER = `(() => { const ring = (x, y) => { const d = document.createElement('div');
  d.style.cssText = 'position:fixed;left:' + (x - 22) + 'px;top:' + (y - 22) + 'px;width:44px;height:44px;border-radius:50%;background:rgba(255,255,255,.35);border:2px solid rgba(255,255,255,.9);box-shadow:0 0 0 2px rgba(0,0,0,.25);pointer-events:none;z-index:2147483647;transition:transform .45s ease-out,opacity .45s ease-out;transform:scale(.6);opacity:1';
  (document.body || document.documentElement).appendChild(d); requestAnimationFrame(() => requestAnimationFrame(() => { d.style.transform = 'scale(1.3)'; d.style.opacity = '0'; })); setTimeout(() => d.remove(), 600); };
  window.addEventListener('pointerdown', (e) => ring(e.clientX, e.clientY), true); })();`;

const pw = await import('playwright');
const browser = await pw.chromium.launch();
const context = await browser.newContext({ viewport: VIEW, deviceScaleFactor: DPR, isMobile: true, hasTouch: true });
await context.addInitScript(FINGER);
const page = await context.newPage();
await page.clock.install();
await page.route('**/*', async (r) => {
  const u = new URL(r.request().url());
  if (u.hostname !== 'local.test') return r.abort();
  let rel = decodeURIComponent(u.pathname); if (rel.endsWith('/')) rel += 'index.html';
  const f = path.join(ROOT, rel);
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) return r.fulfill({ status: 404, body: '' });
  await r.fulfill({ status: 200, contentType: TYPES[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) });
});

const dir = fs.mkdtempSync(path.join(os.tmpdir(), `step-${name}-`));
let rolling = false, frames = 0, pageMs = 0;
const step = async () => {
  await page.clock.runFor(STEP); pageMs += STEP;
  if (rolling) {
    await page.screenshot({ path: path.join(dir, `f${String(frames++).padStart(5, '0')}.jpg`), type: 'jpeg', quality: 92 });
    if (frames % 150 === 0) console.log(`${frames / FPS}s filmed`);
    if (frames >= MAX * FPS) throw new Error('MAX');
  }
};
const t = {
  async hold(ms) { for (let i = 0; i < Math.round(ms / STEP); i++) await step(); },
  async until(fn, ms = 15000, arg) { for (let i = 0; i < ms / STEP; i++) { if (await page.evaluate(fn, arg)) return; await step(); } throw new Error(`timed out after ${ms} ms of page time`); },
  async tap(target, { before = 250, after = 450 } = {}) {
    const loc = typeof target === 'string' ? page.locator(target).first() : target;
    await loc.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
    await t.hold(350); const box = await loc.boundingBox();
    if (!box) throw new Error(`nothing on screen to tap: ${target}`);
    await t.hold(before); await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2); await t.hold(after);
  },
};

await page.goto(`http://local.test${shot.page}`, { waitUntil: 'domcontentloaded' });
// from here the page's time moves only when the camera moves it
await page.clock.pauseAt((await page.evaluate(() => Date.now())) + 50);
await t.hold(500);
if (shot.setup) await shot.setup(page, t);
rolling = true;
let failed;
try { await shot.play(page, t); await t.hold(400); } catch (e) { if (e.message !== 'MAX') failed = e; else console.log(`stopped at ${MAX}s`); }
await browser.close();
if (failed) { console.error(`the shot failed: ${failed.message}`); process.exit(1); }
fs.mkdirSync(path.dirname(out), { recursive: true });
const ff = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', path.join(dir, 'f%05d.jpg'),
  '-f', 'lavfi', '-i', 'anullsrc=r=44100:cl=stereo', '-vf', 'scale=1080:1920,format=yuv420p',
  '-c:v', 'libx264', '-profile:v', 'high', '-crf', '20', '-r', String(FPS), '-c:a', 'aac', '-b:a', '64k', '-shortest', '-movflags', '+faststart', out], { stdio: 'inherit' });
fs.rmSync(dir, { recursive: true, force: true });
if (ff.status !== 0) { console.error('ffmpeg failed'); process.exit(1); }
console.log(`${path.relative(ROOT, out)}: ${(frames / FPS).toFixed(1)}s at ${FPS} fps`);
