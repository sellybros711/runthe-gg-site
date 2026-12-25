#!/usr/bin/env node
/* Run The Pub: records the How to play clips (`CLIPS` in main.js) from real play of the game as it stands.
 *
 *   node bar/howto/record.mjs               every clip
 *   node bar/howto/record.mjs pour usual    only these
 *   node bar/howto/record.mjs --look DIR    also keep every frame, whole and uncropped, in DIR
 *
 * It needs Playwright with Chromium, as the browser check does, and ffmpeg with libx264 on the path. Then bump the
 * clips' `?v=` in main.js (`CLIP_V`) and look at every one.
 *
 * HOW. The game is deterministic, so the moment a clip wants is found first with no page at all: the auto-player plays the
 * same pub here, over a run of seeds, and the dry night that has it earliest is the one filmed, in the evening light (`find`). Then the page opens at phone size on that pub, plays to
 * that tick and holds. From there the clock is stepped a twelfth of a second at a time and a picture is taken of each, so a
 * slow machine records the same clip as a fast one. What is tapped is tapped on the screen, and nothing is drawn on top. The
 * last few pictures fade into the first few, so the loop has no jump. */
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { serve } from '../test/serve.mjs';
import { CONFIG } from '../config.js';
import { startNight, step, makeCtx, upgradeBar, usualUp, weatherOf, minutesIn } from '../sim.js';
import { makeBot } from '../bot.js';
const require = createRequire(import.meta.url);
let chromium = null;
for (const p of ['playwright', '/opt/node22/lib/node_modules/playwright', '/root/node-tools/node_modules/playwright']) { try { ({ chromium } = require(p)); break; } catch (_) {} }
if (!chromium) { console.error('playwright is not installed'); process.exit(2); }

const args = process.argv.slice(2), li = args.indexOf('--look'), LOOK = li >= 0 ? path.resolve(args.splice(li, 2)[1]) : null;
const OUT = path.dirname(fileURLToPath(import.meta.url)), TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'pub-clips-'));
const FPS = 12, W = 264, H = 352, FADE = 4, VIEW = { width: 390, height: 844 };
const server = await serve(0), browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader'] });

/* THE PUBS. A pub a few nights in, with a table or two, and one further on with regulars, mixers and a cocktail crowd. */
const table = (uid, id, gx, gy) => ({ uid, id, gx, gy, rot: 0 });
const COASTERS = ['lager', 'amber', 'dark', 'shot', 'rumcoke', 'vodsoda'].map(d => 'd:' + d);   // won already, so no card for one drops over the clip
const EARLY = { v: 3, seed: 5, night: 4, cash: 400, rep: 4.2, built: {}, hires: {}, feats: [], promo: {}, coasters: COASTERS, layout: { nextUid: 20, stool5: 1, stool6: 1, items: [{ uid: 1, id: 'plant', gx: 7, gy: 11, rot: 0 }, { uid: 2, id: 'uncle', wall: 'b', at: 7.5 }, table(10, 'table4', 5, 7), table(11, 'table2', 5, 4)] } };
const LOCAL = { v: 3, seed: 5, night: 8, cash: 900, rep: 4.4, built: { tap3: 1, jukebox: 1, tv: 1, mixers: 1 }, hires: {}, feats: [], promo: {}, coasters: COASTERS, chap: { n: 2, nights: 2, cheers: 3, season: 0 }, regs: { earl: 9, dot: 5, bigal: 5, marisol: 5, sully: 5, hank: 5 },
  layout: { nextUid: 20, stool5: 1, stool6: 1, lv: { stools: 3, taps: 3, lamps: 3, shelf: 2 }, items: [{ uid: 1, id: 'plant', gx: 7, gy: 11, rot: 0 }, { uid: 2, id: 'uncle', wall: 'b', at: 7.5 }, table(10, 'table4', 5, 7), table(11, 'table2', 5, 4)] } };

async function open(view = VIEW) {
  const context = await browser.newContext({ viewport: view, deviceScaleFactor: 1.5, hasTouch: true, isMobile: true });
  const page = await context.newPage();
  page.on('pageerror', e => console.log('  page error: ' + e.message));
  await page.route(/cdn\.jsdelivr\.net|supabase\.co/, r => r.abort());
  await page.clock.install();
  await page.goto('http://localhost:' + server.port + '/bar/?play&noopening&shine', { waitUntil: 'load', timeout: 120000 });
  await page.waitForFunction(() => window.__bar && document.body.classList.contains('ready'), null, { timeout: 120000 });
  /* what the goal line knows, asked of the page's own copy of the sim */
  await page.evaluate(async (src) => { const m = await import('/bar/' + src); window.__goal = () => m.goalOf(window.__bar.state(), window.__bar.ctx()); }, fs.readFileSync(path.join(OUT, '../main.js'), 'utf8').match(/sim\.js\?v=\d+/)[0]);
  return page;
}
/* The dry night, over the seeds, where `test(S, ctx)` holds soonest. For a moment that is ours to act on (`arrive`) it has to hold
   with the auto-player gone a little before it, as the page will have it, and still a second later. */
const HANDS_OFF = 4;
function holds(b, test, t) {
  const ctx = makeCtx(b, CONFIG), S = startNight(b, CONFIG), bot = makeBot();
  while (S.tick < t + 10) { if (S.tick < t - HANDS_OFF) bot(S, ctx); step(S, ctx); if (S.tick >= t && !test(S, ctx)) return false; }
  return true;
}
function find(bar, test, arrive) {
  let best = null, cap = 6000;
  for (let seed = 1; seed <= 200; seed++) {
    const b = upgradeBar({ ...structuredClone(bar), seed }, CONFIG), ctx = makeCtx(b, CONFIG), S = startNight(b, CONFIG), bot = makeBot();
    if (weatherOf(CONFIG, S.no, S.seed) !== 'clear') continue;
    while (S.phase !== 'closed' && S.tick < cap) { bot(S, ctx); step(S, ctx); if (S.phase === 'service' && !S.trouble && !S.fight && test(S, ctx) && (!arrive || holds(b, test, S.tick))) { best = { bar: { ...bar, seed }, tick: S.tick }; cap = S.tick; break; } }
  }
  if (!best) throw new Error('no night has the moment it wants');
  return best;
}
/* the page, on that pub, held at that moment. `keep` leaves the auto-player at the bar. For a moment that
   is ours to act on (`arrive`) it steps back a little before, so it has started nothing. */
async function openAt(bar, test, keep, view, arrive) {
  const at = find(bar, test, arrive), page = await open(view);
  await page.evaluate(([b, t, keep, arrive, off]) => {
    const B = window.__bar; B.load(b); B.auto(true); B.scale(16);
    const look = () => { const k = B.state().tick; if (k >= t) { B.scale(0); if (!keep) B.auto(false); window.__hit = true; } else { if (k > t - 40) B.scale(1); if (arrive && k >= t - off) B.auto(false); requestAnimationFrame(look); } };
    requestAnimationFrame(look);
  }, [at.bar, at.tick, keep, arrive, HANDS_OFF]);
  await page.waitForFunction(() => window.__hit, null, { timeout: 600000, polling: 30 });
  return page;
}
/* a tap on the screen, where the thing is */
async function tap(page, sel) {
  const at = await page.evaluate(q => { const e = [...document.querySelectorAll(q)].find(x => x.getClientRects().length && getComputedStyle(x).visibility !== 'hidden'); if (!e) return null; const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }, sel);
  if (!at) throw new Error('nothing to tap at ' + sel);
  await page.touchscreen.tap(at[0], at[1]);
}
/* The browser runs its own animations (a word floating up, a coin, a card sliding in) off the real clock, and a picture takes
   longer than a twelfth of a second to take. So each is held and moved on by hand with the rest. */
const animate = (page, ms) => page.evaluate(ms => {
  const M = window.__anims = window.__anims || new Map();
  for (const a of document.getAnimations()) {
    const t = M.has(a) ? M.get(a) + ms : ms ? ms / 2 : +a.currentTime || 0;
    M.set(a, t); if (t >= a.effect.getComputedTiming().endTime) a.finish(); else { a.pause(); a.currentTime = t; }
  }
}, ms);
/* the pictures: `during(i)` runs before each. `lead` is how long the camera settles first, with the night held. */
async function record(page, name, secs, clip, during, lead = 0) {
  const dir = path.join(TMP, name), n = Math.round(secs * FPS) + FADE; fs.mkdirSync(dir, { recursive: true });
  const now = await page.evaluate(() => Date.now());
  await page.clock.pauseAt(now + 1000).catch(async () => page.clock.pauseAt(await page.evaluate(() => Date.now()) + 4000));
  if (lead) await page.clock.runFor(lead);
  await animate(page, 0); await page.evaluate(() => window.__bar.scale(1));
  for (let i = 0; i < n; i++) {
    if (during) await during(i, n);
    await page.clock.runFor(Math.round((i + 1) * 1000 / FPS) - Math.round(i * 1000 / FPS));
    await animate(page, 1000 / FPS);
    const f = 'f' + String(i).padStart(3, '0') + '.png';
    await page.screenshot({ path: path.join(dir, f), clip });
    if (LOOK) { fs.mkdirSync(path.join(LOOK, name), { recursive: true }); await page.screenshot({ path: path.join(LOOK, name, f) }); }
  }
  await page.clock.resume();
  /* out goes picture FADE to the last, and the last FADE of them turn into the first FADE: the end meets the start */
  const src = ['-framerate', String(FPS), '-i', path.join(dir, 'f%03d.png')], size = 'scale=' + W + ':' + H + ':flags=lanczos,format=yuv420p,setsar=1';
  const graph = '[0:v]' + size + ',split[a][b];[a]trim=start_frame=' + FADE + ',setpts=PTS-STARTPTS[body];[b]trim=end_frame=' + FADE + ',setpts=PTS-STARTPTS[head];[body][head]xfade=transition=fade:duration=' + FADE / FPS + ':offset=' + (n - 2 * FADE) / FPS + '[v]';
  execFileSync('ffmpeg', ['-v', 'error', '-y', ...src, '-filter_complex', graph, '-map', '[v]', '-c:v', 'libx264', '-preset', 'veryslow', '-profile:v', 'high', '-pix_fmt', 'yuv420p', '-crf', '28.8', '-movflags', '+faststart', path.join(OUT, name + '.mp4')]);
  return (at) => execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', path.join(dir, 'f' + String(Math.min(n - 1, Math.round(at * FPS))).padStart(3, '0') + '.png'), '-vf', 'scale=' + W + ':' + H + ':flags=lanczos', '-pix_fmt', 'yuvj420p', '-q:v', '5', path.join(OUT, name + '.jpg')]);
}

/* no rush is called out in the 6 seconds before now or the 12 after: its banner would hang over the picture */
const noBanner = (S) => { const m = minutesIn(S, CONFIG), a = m / S.t; return CONFIG.arrive.rushes.every(r => r.from < m - 6 * a || r.from > m + 12 * a); };
const strangers = (S) => !S.patrons.some(p => p.who);   // a regular's hello can run off the edge of the picture
const seated = (S) => S.patrons.filter(p => p.seat >= 0 && p.state !== 'in').length;
/* the pour, the shop and a card fill the screen, so those are filmed on a shorter phone: all that matters is in the picture */
const SHORT = { width: 390, height: 700 }, LOW = { x: 0, y: 180, width: 390, height: 520 };
const SMALL = { width: 390, height: 634 }, WHOLE = { x: 0, y: 114, width: 390, height: 520 };   // a smaller one: everything under the signs, to the bottom edge
const FLOOR = { x: 0, y: 180, width: 390, height: 520 };   // the whole width of the room, down to the tray

/* hold the button down as a thumb does, from picture `from` on, and let go in the green */
function thumb(page, from) {
  let down = false, done = false;
  return async (i) => {
    const f = await page.evaluate(() => { const P = window.__bar.state().player, r = document.getElementById('hold').getBoundingClientRect(); return { ready: !!P.at && window.__bar.pov() > 0.95, fill: P.fill, good: window.__bar.ctx().cfg.pour.good, at: [r.x + r.width / 2, r.y + r.height / 2] }; });
    if (!down && !done && f.ready && i >= from) { await page.mouse.move(...f.at); await page.mouse.down(); down = true; }
    else if (down && f.fill >= f.good + 0.01) { await page.mouse.up(); down = false; done = true; }
  };
}
/* you behind the bar with nothing in hand and nothing on, and a guest across it from you */
const free = (S) => { const P = S.player; return !P.at && !P.task && !P.walking && !P.tray.length && !P.dirty.length && !P.after && P.x < 2.2; };
const across = (S, p, m = 2.5) => p.seat >= 0 && (p.place >= 0 || p.x < 4) && p.state === 'want' && Math.abs(p.y - S.player.y) < m;
/* a guest's bubble, the one of its kind nearest to you, and a thing in the room by its name (`thingsOf` in touch.js) */
async function tapNear(page, sel) {
  const at = await page.evaluate(q => { const B = window.__bar, P = B.state().player, me = B.project(P.x, P.y, 1), E = [...document.querySelectorAll(q)].filter(e => e.getClientRects().length).map(e => { const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }); return E.sort((a, b) => Math.hypot(a[0] - me.x, a[1] - me.y) - Math.hypot(b[0] - me.x, b[1] - me.y))[0]; }, sel);
  if (!at) throw new Error('nothing to tap at ' + sel);
  await page.touchscreen.tap(at[0], at[1]);
}
async function tapThing(page, id) {
  const t = await page.evaluate(id => window.__bar.things().find(t => t.id === id), id);
  if (!t || t.x < 0 || t.y < 0 || t.x > VIEW.width || t.y > page.viewportSize().height) throw new Error('nothing on the screen called ' + id);
  await page.touchscreen.tap(t.x, t.y);
}

const JOBS = {
  /* a hand up across the bar: a tap, and the hand turns into what they want */
  async order() {
    const page = await openAt(EARLY, (S) => free(S) && strangers(S) && seated(S) >= 3 && S.patrons.some(p => across(S, p) && !p.taken && p.place >= 0 && !S.patrons.some(q => q !== p && q.place >= 0 && Math.abs(q.y - p.y) < 2)) && S.patrons.filter(p => p.state === 'want').length === 1, false, SHORT, true);
    (await record(page, 'order', 3, FLOOR, async (i) => { if (i === FADE + 5) await tapNear(page, '.bub.wave'); }, 1200))(0.7);
    return page;
  },
  /* the taps are lit: a tap on the guest, over to the tap, a thumb on the button, up between the green rings */
  async pour() {
    const page = await openAt(EARLY, (S) => free(S) && strangers(S) && seated(S) >= 3 && S.patrons.some(p => across(S, p) && p.taken && !p.round && CONFIG.menu.family[CONFIG.drinks[p.want].line] === 'beer'), false, SHORT, true);
    const pour = thumb(page, FADE + 6);
    (await record(page, 'pour', 6, LOW, async (i) => { if (i === FADE + 5) await tapNear(page, '.bub:not(.wave):not(.tbl):not(.mess):not(.ride)'); await pour(i); }, 1200))(3.2);
    return page;
  },
  /* a round on the tray, handed over the bar, and carried back to the table */
  async serve() {
    const page = await openAt(EARLY, (S) => noBanner(S) && S.player.tray.length >= 2 && !S.player.at && S.player.task && S.player.task.k === 'p' && S.player.walking && strangers(S) && S.patrons.some(p => p.id === S.player.task.id && p.round && p.round.length <= S.player.tray.length && Math.abs(p.y - S.player.y) > 2.5), true, SHORT);
    (await record(page, 'serve', 4.5, FLOOR, null, 1200))(1);
    return page;
  },
  /* cash on a table and the empties under it, all of it lit: a tap, and both are picked up in one walk */
  async bus() {
    let gone = 0, at = 0;   // nobody has given up on the line lately: the words for it would hang over the picture
    const paid = (S, ctx) => ctx.seats.findIndex((s, i) => s.table && S.cash[i] && Math.hypot(s.x - S.player.x, s.y - S.player.y) < 4.2 && s.y < 7 && ctx.seats.some((q, j) => q.table === s.table && S.mess[j]));
    const page = await openAt(EARLY, (S, ctx) => {
      if (S.turned !== gone) { gone = S.turned; at = S.turned ? S.tick : 0; }
      const P = S.player; return (!at || S.tick < at || S.tick - at > 50) && S.line.every(l => l.t > 8) && !P.at && !P.task && !P.walking && !P.tray.length && (P.x > 3 || P.y < 5.5) && strangers(S) && paid(S, ctx) >= 0;
    }, false, SHORT, true);
    const id = await page.evaluate(() => { const S = window.__bar.state(), Q = window.__bar.ctx().seats; return 't' + Q.find((s, i) => s.table && S.cash[i] && s.y < 7).table; });
    (await record(page, 'bus', 4.5, FLOOR, async (i) => { if (i === FADE + 5) await tapThing(page, id); }, 1200))(0.6);
    return page;
  },
  /* one too many: a tap calls the cab, and they walk out to it */
  async safe() {
    const page = await openAt(EARLY, (S) => !S.player.at && !S.player.task && !S.player.tray.length && seated(S) >= 2 && S.patrons.some(p => p.state === 'ride' && Math.abs(p.x - S.player.x) < 4 && Math.abs(p.y - S.player.y) < 4), false, SHORT, true);
    (await record(page, 'safe', 4, FLOOR, async (i) => { if (i === FADE + 3) await tap(page, '.bub.ride'); }, 1200))(1);
    return page;
  },
  /* a regular on their own stool, wanting the usual: one tap, pour it, and it is walked over */
  async usual() {
    const page = await openAt(LOCAL, (S, ctx) => !S.player.tray.length && !S.player.at && !S.player.task && !S.player.walking && seated(S) >= 4 && S.patrons.some(p => usualUp(p) && Math.abs(p.y - S.player.y) < 3 && !ctx.seats[p.seat].table && CONFIG.menu.family[CONFIG.drinks[p.want].line] === 'beer'), false, SMALL, true);
    const pour = thumb(page, FADE + 6);
    (await record(page, 'usual', 6, WHOLE, async (i) => { if (i === FADE + 4) await tap(page, '.bub.usual'); await pour(i); }, 1200))(0.3);
    return page;
  },
  /* a drink with two things in it: the lit rail tapped, each ingredient tapped, the button held to its line, then Serve */
  async mix() {
    const page = await openAt(LOCAL, (S) => free(S) && S.patrons.some(p => p.state === 'want' && p.taken && !p.round && across(S, p, 4) && CONFIG.drinks[p.want].recipe), false, SHORT, true);
    let picked = '', wait = 0, down = false;
    (await record(page, 'mix', 8.5, LOW, async (i) => {
      if (i === FADE + 5) await tapThing(page, 'rail');
      if (!await page.evaluate(() => !!window.__bar.state().player.at && window.__bar.pov() > 0.95) || wait-- > 0) return;
      const g = await page.evaluate(() => { const g = window.__goal(), P = window.__bar.state().player, r = document.getElementById('hold').getBoundingClientRect(); return { act: g.act, ing: g.ing, target: g.target, fill: P.fill, on: P.pouring, at: [r.x + r.width / 2, r.y + r.height / 2] }; });
      if (down) { if (g.on && g.fill >= g.target - 0.01) { await page.mouse.up(); down = false; wait = 4; } return; }
      if (g.on || (g.act === 'pour' && !g.ing)) return;
      if (g.act === 'pour' && g.ing !== picked) { picked = g.ing; await tap(page, '[data-ing="' + g.ing + '"]'); wait = 4; }
      else if (g.act === 'pour') { await page.mouse.move(...g.at); await page.mouse.down(); down = true; wait = 1; }
      else if (g.act === 'mix' && picked !== 'served') { picked = 'served'; await tap(page, '#mixBtn'); }
    }, 1200))(5);
    return page;
  },
  /* after close: the shop, a row, its spot in the room, it is built, and the menu a tab along */
  async shop() {
    const page = await closeUp({ ...EARLY, seed: 3, cash: 900 }, SMALL);
    await tap(page, '#decoTabs [data-top="menu"]'); await page.waitForSelector('.mnu', { timeout: 60000 }); await page.waitForTimeout(1500); await tap(page, '#decoTabs [data-top="menu"]'); await page.waitForTimeout(1500);   // the menu is painted once, and its file is here
    (await record(page, 'shop', 8.5, WHOLE, async (i) => {
      if (i === FADE + 3) { await tap(page, '#decoTabs [data-top="build"]'); await pictures(page, '#decoList'); }
      if (i === FADE + 24) { await tap(page, '#decoList [data-up="jukebox"]'); await pictures(page, '#padIc'); }
      if (i === FADE + 46) await tap(page, '#buyBtn');
      if (i === FADE + 78) await tap(page, '#decoTabs [data-top="menu"]');
    }))(1.4);
    return page;
  },
  /* the next level of a piece, and the piece changing in the room */
  async level() {
    const page = await closeUp({ ...EARLY, seed: 3, cash: 3000, layout: { ...EARLY.layout, lv: { stools: 5 } } });
    /* on a busy machine the sheet is still sliding up and the tap on its tab misses, so it is tried again */
    for (let i = 0; i < 20 && !(await page.$('#decoList [data-lv="stools"]')); i++) { await tap(page, '#decoTabs [data-top="levels"]'); await page.waitForTimeout(1000); }
    await tap(page, '#decoList [data-lv="stools"]'); await page.waitForTimeout(3000);
    (await record(page, 'level', 4, LOW, async (i) => { if (i === FADE + 8) await tap(page, '#buyBtn'); }))(1.6);
    return page;
  },
};
/* the pictures in a list fill one a frame, and the clock is stopped: let it run until they are in */
async function pictures(page, sel) {
  for (let k = 0; k < 400; k++) {
    if (await page.evaluate(q => [...document.querySelectorAll(q + ' img[data-snap]')].filter(im => { const b = im.getBoundingClientRect(); return b.width && b.bottom > 0 && b.top < innerHeight; }).every(im => im.classList.contains('on')), sel)) return;
    await page.clock.runFor(17);
  }
}
/* play the night out, lock up, answer whoever comes by, and wait until they have left */
async function closeUp(bar, view = SHORT) {
  const page = await open(view);
  await page.evaluate(b => { window.__bar.load(b); window.__bar.auto(true); window.__bar.scale(40); }, bar);
  await page.waitForFunction(() => window.__bar.state().phase === 'closed', null, { timeout: 600000 });
  await page.evaluate(() => { window.__bar.auto(false); window.__bar.scale(1); });
  await page.waitForTimeout(600); await page.evaluate(() => document.getElementById('lockBtn').click());
  await page.waitForFunction(() => document.getElementById('story').classList.contains('on'), null, { timeout: 90000 });
  await page.evaluate(() => document.querySelector('#storyBtns [data-pick="0"]').click());
  await page.waitForFunction(() => window.__bar.visit() === 'gone' && getComputedStyle(document.getElementById('decoTabs')).display !== 'none', null, { timeout: 90000 });
  await page.waitForTimeout(2500);
  return page;
}
const names = args.length ? args : Object.keys(JOBS); let failed = 0;
for (const k of names) {
  try { if (!JOBS[k]) throw new Error('there is no clip called that'); const page = await JOBS[k](); await page.context().close(); console.log(k + ': ' + Math.round(fs.statSync(path.join(OUT, k + '.mp4')).size / 1024) + ' KB, poster ' + Math.round(fs.statSync(path.join(OUT, k + '.jpg')).size / 1024) + ' KB'); }
  catch (e) { failed++; console.error(k + ': FAILED, ' + e.message.split('\n')[0]); }
}
await browser.close(); await server.close(); fs.rmSync(TMP, { recursive: true, force: true });
process.exit(failed ? 1 : 0);
