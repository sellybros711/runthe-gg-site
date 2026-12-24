/* Turns a raw phone recording from record.mjs into a finished 4:5 post clip: the gameplay cropped to the action,
   the brand footer under it, and a short end card that says what the game is and where to play it.

   node scripts/marketing/brand/clip.mjs --in raw.mp4 --out marketing/clips/x.mp4 \
     --crop 108,300,864,1000 --from 0.4 --to 7.9 \
     --game "PUTT PUTT TOUR" --line "Free mini golf.|No download." --url "RUNTHE.GG/GOLF"

   A | in --line starts a new line. --crop x,y,w,h is in the recording's own pixels (1080x1920) and must be 864 wide by 1000 tall, or any box of
   that shape: it is scaled to 1080x1250. The end card holds for --card seconds (default 2). Needs Playwright and ffmpeg. */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const args = process.argv.slice(2);
const opt = (f, d) => { const i = args.indexOf(f); return i < 0 ? d : args[i + 1]; };
const IN = path.resolve(opt('--in')), OUT = path.resolve(ROOT, opt('--out'));
const [cx, cy, cw, ch] = opt('--crop', '108,300,864,1000').split(',').map(Number);
// --from and --to take a comma list for jump cuts: --from 2,26 --to 8.5,34 plays 2-8.5 then 26-34.
const FROMS = String(opt('--from', 0)).split(',').map(Number), TOS = String(opt('--to', 0)).split(',').map(Number), CARD = +opt('--card', 2);
const TO = TOS[0];
const GAME = opt('--game', ''), LINE = opt('--line', ''), URL = opt('--url', 'RUNTHE.GG');
if (!fs.existsSync(IN) || !TO) { console.error('usage: see the header of clip.mjs'); process.exit(2); }
if (Math.abs(cw / ch - 1080 / 1250) > 0.01) { console.error(`--crop must have the shape 1080:1250 (864x1000), got ${cw}x${ch}`); process.exit(2); }

const A = (f) => 'file://' + path.join(ROOT, f);
const CSS = `@font-face{font-family:Anton;src:url('${A('shut-the-door/brand/fonts/Anton-Regular.ttf')}')}
*{margin:0;padding:0;box-sizing:border-box}html,body{width:1080px;overflow:hidden;background:transparent}
body{font-family:'Archivo',system-ui,sans-serif;color:#f1f5fb}
.foot{position:absolute;left:0;right:0;bottom:0;height:100px;display:flex;align-items:center;justify-content:space-between;padding:0 56px;background:#080d20;border-top:4px solid #6EE84E}
.foot img{height:40px;image-rendering:pixelated}.foot .u{font-weight:900;font-size:30px;letter-spacing:.2em;color:#66D3DE}
.stripes{display:flex;gap:10px}.stripes i{display:block;width:56px;height:9px;border-radius:5px}
.stripes i:nth-child(1){background:#f85858}.stripes i:nth-child(2){background:#6EE84E}.stripes i:nth-child(3){background:#66D3DE}`;
const FONTS = `<link href="https://fonts.googleapis.com/css2?family=Archivo:wght@500;700;800;900&display=swap" rel="stylesheet">`;
const foot = `<div class="foot"><div class="stripes"><i></i><i></i><i></i></div><img src="${A('assets/wm-horizontal.png')}"><div class="u">RUNTHE.GG</div></div>`;
const card = `<div style="position:absolute;inset:0;background:radial-gradient(900px 600px at 85% -5%,rgba(102,211,222,.16),transparent 60%),linear-gradient(180deg,#0d1128,#0a1426);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:34px;padding:0 70px 100px;text-align:center">
  <img src="${A('assets/runthegames-icon_512.png')}" style="width:170px;border-radius:36px">
  <div style="font-family:Anton;font-size:112px;line-height:1;color:#6EE84E;letter-spacing:.03em">${GAME}</div>
  <div style="font-weight:800;font-size:50px;line-height:1.25">${LINE.split("|").join("<br>")}</div>
  <div style="font-family:Anton;font-size:72px;color:#66D3DE;letter-spacing:.06em;margin-top:10px">${URL}</div></div>${foot}`;

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'clip-'));
const pw = await import('playwright');
const browser = await pw.chromium.launch();
const page = await browser.newPage({ viewport: { width: 1080, height: 1350 } });
for (const [name, body, omit] of [['frame', foot, true], ['card', card, false]]) {
  fs.writeFileSync(path.join(tmp, name + '.html'), `<!doctype html><meta charset=utf-8>${FONTS}<style>${CSS}</style>${body}`);
  await page.goto('file://' + path.join(tmp, name + '.html'), { waitUntil: 'networkidle' }); await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(tmp, name + '.png'), omitBackground: omit });
}
await browser.close();

const dur = FROMS.reduce((a, f, i) => a + (TOS[i] - f), 0);
const segs = FROMS.map((f, i) => `[0:v]trim=start=${f}:end=${TOS[i]},setpts=PTS-STARTPTS,fps=30[s${i}]`);
const fc = [
  `[0:v]split=${FROMS.length}${FROMS.map((_, i) => `[i${i}]`).join('')}`,
  ...segs.map((x, i) => x.replace('[0:v]', `[i${i}]`)),
  `${FROMS.map((_, i) => `[s${i}]`).join('')}concat=n=${FROMS.length}:v=1:a=0,crop=${cw}:${ch}:${cx}:${cy},scale=1080:1250,pad=1080:1350:0:0:color=#080d20,fps=30[g]`,
  `[g][1:v]overlay=0:0,format=yuv420p,setsar=1[play]`,
  `[2:v]loop=-1:1,trim=duration=${CARD},fps=30,format=yuv420p,setsar=1[end]`,
  `[play][end]concat=n=2:v=1:a=0[v]`,
].join(';');
fs.mkdirSync(path.dirname(OUT), { recursive: true });
execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', IN, '-loop', '1', '-t', String(dur), '-i', path.join(tmp, 'frame.png'), '-i', path.join(tmp, 'card.png'),
  '-f', 'lavfi', '-t', String(dur + CARD), '-i', 'anullsrc=r=44100:cl=stereo',
  '-filter_complex', fc, '-map', '[v]', '-map', '3:a', '-c:v', 'libx264', '-profile:v', 'high', '-crf', '20', '-r', '30',
  '-c:a', 'aac', '-b:a', '64k', '-shortest', '-movflags', '+faststart', OUT], { stdio: 'inherit' });
fs.rmSync(tmp, { recursive: true, force: true });
console.log(`${path.relative(ROOT, OUT)}: ${(dur + CARD).toFixed(1)}s, 1080x1350`);
