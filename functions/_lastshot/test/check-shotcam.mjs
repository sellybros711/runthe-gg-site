#!/usr/bin/env node
/* THE 3D SHOT CAM in Chromium (shotcam.js, Phase 2 of the run view), on a
 * phone (390x844). Headless Chromium draws WebGL with SwiftShader, a software
 * renderer, which the gate turns away like any weak device; so the 3D runs
 * here are let through with window.__shotCamOpts = { software: true }.
 *
 *   1. the gate as a player's headless browser meets it: a software renderer
 *      keeps the board, and three.js is never fetched
 *   2. the 3D on a stepped clock (60 frames a second of page time, however
 *      slow the software draws): three.js waits for the clipboard, then the
 *      3D canvas appears at the gather (LEAD game seconds before the release,
 *      since 2026-12-10; it was at the release) and only in the shot span,
 *      the ball and the rim stay in the picture, the clock over the glass is
 *      the page's and the light round it comes on at 0.0, the crowd stands
 *      for a make, the read chip stays clear of the caption, the angle is the
 *      seed's (a slash camera at the rim, over the shoulder for a jumper),
 *      the draw calls stay in their budget, the run's ear asks for its
 *      sounds, and tap to result is the board's own time to the frame (the
 *      seed 1 win, the seed 5 loss and a made three)
 *   2b. the replay: a button after a made winner, never by itself, from an
 *      angle the live run did not use, gone with the court
 *   3. no WebGL at all: the board, the same timing, no errors
 *   4. reduced motion: the board, never the 3D
 *   5. the watchdog on the real clock: SwiftShader is slow, so whatever rate
 *      it gets, a rate under 40 drops the run to the board and it still ends
 *      on its card. No frame rate is asserted (CI is not a phone).
 * And no console errors anywhere.
 *   node functions/_lastshot/test/check-shotcam.mjs   (SHOTS=dir for screenshots) */
import { createRequire } from 'node:module';
import fs from 'node:fs';
const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require('playwright')); }
catch (_) { for (const p of ['/opt/node22/lib/node_modules/playwright', '/root/node-tools/node_modules/playwright']) { try { ({ chromium } = require(p)); break; } catch (e) {} } }
if (!chromium) { console.error('playwright is not installed'); process.exit(2); }
const EXE = process.env.CHROMIUM || ['/opt/pw-browsers/chromium'].find(f => fs.existsSync(f)) || undefined;
import { startDev } from '../build/dev-server.mjs';

const PORT = 8797, base = 'http://localhost:' + PORT;
const SHOTS = process.env.SHOTS || null;
const { server } = await startDev(PORT);
const browser = await chromium.launch(Object.assign({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }, EXE ? { executablePath: EXE } : {}));
let fails = 0;
const ok = (c, m) => { console.log((c ? ' ok   ' : ' FAIL ') + m); if (!c) fails++; };
const THREE = /three\.module\.min\.js/;

/* A page on the phone. how: { opts, noGl, reduce, clock } */
async function open(how = {}) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, reducedMotion: how.reduce ? 'reduce' : 'no-preference' });
  const page = await ctx.newPage();
  const errs = [], three = [];
  page.on('console', m => { if (m.type() === 'error' && !/ERR_FAILED|ERR_BLOCKED|net::/.test(m.text())) errs.push(m.text()); });
  page.on('pageerror', e => errs.push(String(e)));
  page.on('request', r => { if (THREE.test(r.url())) three.push(r.url()); });
  await page.route(/cdn\.jsdelivr\.net|fonts\.googleapis\.com|fonts\.gstatic\.com|googlesyndication\.com|doubleclick\.net|adtrafficquality\.google|fundingchoicesmessages\.google\.com|googletagmanager\.com|google-analytics\.com/, r => r.abort());
  if (how.opts) await page.addInitScript(o => { window.__shotCamOpts = o; }, how.opts);
  if (how.noGl) await page.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (kind, ...a) { return /webgl/.test(kind) ? null : get.call(this, kind, ...a); };
  });
  // every frame the court draws: is the 3D canvas showing, and is the ball up or playing out
  await page.addInitScript(() => {
    window.__seen = [];
    const tick = () => {
      const c = document.querySelector('canvas.shot3d'), s = window.__shotCam, ls = window.__lastShot;
      if (c && s && ls && ls.phase && ls.phase !== 'preview') window.__seen.push({ vis: !c.hidden, span: s.span, lead: s.lead, on: s.on, sk: s.sk, af: s.after, phase: ls.phase, angle: s.angle, calls: s.stats ? s.stats.calls : 0, tris: s.stats ? s.stats.tris : 0,
        p: s.on && s.probe ? { rx: s.probe.rim.x, ry: s.probe.rim.y, bx: s.probe.ball.x, by: s.probe.ball.y, w: s.probe.w, h: s.probe.h, clock: s.probe.clock, lamp: s.probe.lamp, up: s.probe.up, page: document.getElementById('clock').textContent } : null });
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
  if (how.clock) await page.clock.install();
  await page.goto(base + '/last-shot');
  if (how.clock) { const t = await page.evaluate(() => Date.now()); await page.clock.pauseAt(t + 200); await page.clock.runFor(300); }
  else await page.waitForFunction(() => window.__lastShot && window.__lastShot.view);
  return { ctx, page, errs, three };
}
const status = page => page.evaluate(() => window.__shotCam);
/* Run a seed on a stepped clock to its card: 16 ms of page time a step. */
async function stepped(page, seed, each) {
  await page.evaluate(() => { window.__seen.length = 0; });
  await page.evaluate(s => window.__lastShot.run(s), seed);
  for (let ms = 0; ms < 25000; ms += 16) {
    await page.clock.runFor(16);
    if (each) await each(page);
    if (await page.evaluate(() => !!document.querySelector('#sheet.on'))) break;
  }
  return page.evaluate(() => ({ timing: window.__lastShot.timing, seen: window.__seen.slice(), r: (r => ({ how: r.how, outcome: r.outcome, made: r.shot && r.shot.made }))(window.__lastShot.result) }));
}
/* Wait out the loader on a stepped clock. */
async function settle(page) {
  for (let i = 0; i < 120; i++) { await page.clock.runFor(250); const s = await status(page); if (!['idle', 'loading'].includes(s.state)) return s; }
  return status(page);
}

/* ---------- 1. the gate as headless Chromium meets it ---------- */
console.log('\nthe gate, a software renderer');
{
  const { ctx, page, errs, three } = await open();
  await page.click('#hPlay');
  await page.waitForTimeout(2500);
  const s = await status(page);
  ok(s.state === 'off' && s.why === 'software', 'SwiftShader is a weak device: the board keeps the run (' + s.state + ', ' + s.why + ')');
  await page.evaluate(() => window.__lastShot.run(5));
  await page.waitForSelector('#sheet.on', { timeout: 30000 });
  const seen = await page.evaluate(() => window.__seen);
  ok(seen.length > 20 && seen.every(f => !f.vis), 'the 3D canvas never shows');
  ok(three.length === 0, 'three.js is never fetched');
  ok(errs.length === 0, 'no console errors' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await ctx.close();
}

/* ---------- 2. the 3D, on a stepped clock ---------- */
console.log('\nthe 3D shot cam (software let through, stepped clock)');
const BASE = {};
{
  // the board's own times first: the same page with the 3D off
  const { ctx, page } = await open({ opts: { off: true }, clock: true });
  await page.click('#hPlay');
  await settle(page);
  for (const seed of [1, 5]) BASE[seed] = (await stepped(page, seed)).timing;
  await ctx.close();
}
{
  const { ctx, page, errs, three } = await open({ opts: { software: true }, clock: true });
  await page.clock.runFor(3000);
  ok(three.length === 0 && (await status(page)).state === 'idle', 'nothing loads on the home screen');
  await page.click('#hPlay');
  const s0 = await settle(page);
  ok(s0.state === 'ready' && three.length === 1, 'on the clipboard three.js comes in and the scene warms (' + s0.state + ', ' + three.length + ' fetch)');
  ok(three.every(u => new URL(u).pathname === '/shut-the-door/3d/vendor/three-0.170.0/three.module.min.js'), 'three.js is Shut The Door\'s vendored copy, by URL');
  /* the draw calls a frame may take (two passes: the mirror under the floor,
     then the scene): 10 figures of 15 pieces twice, the hoop twice, the arena */
  const CALLS = 480;
  const inPic = (x, y, p) => x >= 0 && x <= p.w && y >= 0 && y <= p.h;
  for (const [seed, kind, starter] of [[1, 'win'], [5, 'miss'], [1, 'three', 'floppy']]) {
    if (starter) { await page.click('#bBack'); await page.evaluate(id => window.__lastShot.loadStarter(id), starter); await page.clock.runFor(200); }
    let chip = null, pop = null, shot = 0;
    const out = await stepped(page, seed, async pg => {
      const q = await pg.evaluate(() => { const s = window.__shotCam, st = document.getElementById('stage').getBoundingClientRect(), p = document.getElementById('pop');
        const r = p.getBoundingClientRect(), on = getComputedStyle(p).opacity > 0.5;
        return { on: s.on, sk: s.sk, chip: s.chip, pop: on ? { x: r.left - st.left, y: r.top - st.top, w: r.width, h: r.height } : null }; });
      if (q.on && q.sk != null && q.sk > 0.3 && !chip && q.chip) { chip = q.chip; pop = q.pop; if (SHOTS && !shot++) await pg.screenshot({ path: SHOTS + '/shotcam-' + kind + '.png' }); }
    });
    const seen = out.seen, vis = seen.filter(f => f.vis);
    const st = await status(page);
    const ear = await page.evaluate(() => window.__runEar);
    ok(kind === 'miss' ? !out.r.made : out.r.made && out.r.outcome === 'win', 'seed ' + seed + (starter ? ' of ' + starter : '') + ' is the ' + kind + ' (' + JSON.stringify(out.r) + ')');
    ok(vis.length > 30, 'the 3D canvas shows in the shot span (' + vis.length + ' frames)');
    ok(vis.every(f => f.span), 'and only there: never before the gather');
    const firstVis = seen.findIndex(f => f.vis), firstUp = seen.findIndex(f => f.span), release = seen.findIndex(f => f.vis && f.sk != null);
    ok(firstVis >= 0 && firstVis - firstUp <= 2 && seen[firstVis].lead && seen[firstVis].sk == null, 'the cut comes at the gather, before the ball is up (frame ' + firstVis + ', the span opens at ' + firstUp + ')');
    ok(release > firstVis + 5 && seen.slice(firstVis, release).every(f => f.vis && f.lead), 'and the 3D shows the gather and the rise to the release (' + (release - firstVis) + ' frames)');
    ok(st.dropped === 0 && st.fps >= 40, 'held its frame rate on page time (' + st.fps + ')');
    // the picture: the rim and the ball, the clock, the lamp, the crowd
    const air = vis.filter(f => f.p && f.sk != null && f.af == null), rimIn = air.filter(f => inPic(f.p.rx, f.p.ry, f.p)), ballIn = air.filter(f => inPic(f.p.bx, f.p.by, f.p));
    ok(air.length > 20 && rimIn.length === air.length, 'the rim is in the picture for the whole flight (' + rimIn.length + ' of ' + air.length + ' frames)');
    ok(ballIn.length === air.length, 'and so is the ball (' + ballIn.length + ' of ' + air.length + ')');
    const clocks = vis.filter(f => f.p && f.p.clock != null), same = clocks.filter(f => f.p.clock.replace('!', '') === f.p.page);
    ok(clocks.length > 30 && same.length === clocks.length, 'the clock over the glass is the page\'s clock (' + same.length + ' of ' + clocks.length + ' frames)');
    const lastP = vis[vis.length - 1].p;
    ok(lastP.page === '0.0' && lastP.lamp && vis.filter(f => f.p && f.p.lamp).every(f => f.p.page === '0.0'), 'the light round the glass comes on at 0.0 and not before');
    ok(kind === 'miss' ? vis.every(f => !f.p || f.p.up === 0) : lastP.up === 1, kind === 'miss' ? 'the crowd stays in its seats for a miss' : 'the crowd is on its feet for the winner');
    const want = kind === 'three' ? 'shoulder' : 'slash';
    ok(st.angles && st.angles.live.a === want && seen[release].angle === want, 'the opening angle is the shot\'s: ' + want + (st.angles ? ' (then ' + (st.angles.live.b || 'it stays') + ', the replay from ' + st.angles.replay + ')' : ''));
    ok(st.angles && st.angles.replay !== st.angles.live.a && st.angles.replay !== st.angles.live.b, 'the replay\'s angle is one the live run did not use');
    const calls = Math.max(...vis.map(f => f.calls)), tris = Math.max(...vis.map(f => f.tris));
    ok(calls > 0 && calls <= CALLS, 'a frame is at most ' + calls + ' draw calls (budget ' + CALLS + '), ' + tris + ' triangles');
    ok(!!chip, 'the read chip is up in flight' + (chip ? ': ' + JSON.stringify(chip) : ''));
    if (chip && pop) ok(chip.y + chip.h <= pop.y || chip.y >= pop.y + pop.h || chip.x + chip.w <= pop.x || chip.x >= pop.x + pop.w, 'the chip and the caption do not touch');
    // the run's ear (run-view.js): what the frames asked sound.js for
    ok(ear.pass >= 1 && ear.grab >= 1 && ear.squeak >= 1, 'the ear heard the pass, the catch and sneakers (' + JSON.stringify(ear) + ')');
    ok(ear.buzzer === 1 && (kind === 'miss' ? ear.rim === 1 && ear.groan === 1 && !ear.swish : ear.swish === 1 && ear.crowd >= 1 && !ear.rim), 'and the page asked for the ' + (kind === 'miss' ? 'iron, the groan' : 'net, the roar') + ' and the horn once');
    if (!starter) {
      ok(Math.abs(out.timing - BASE[seed]) < 50, 'tap to result is the board\'s: ' + Math.round(out.timing) + ' ms against ' + Math.round(BASE[seed]) + ' ms');
      /* the starter's own length on these seeds, on page time: 9.2 and 8.3 s
         until 2026-11-26, 8.7 and 7.8 since the Pin-down rolls O5 and the read
         takes the ball to him (a slow beat at the read included) */
      ok(kind === 'win' ? Math.abs(out.timing - 8700) < 300 : Math.abs(out.timing - 7800) < 300, 'and the retry is as fast as before (' + (kind === 'win' ? '8.7' : '7.8') + ' s)');
    }
    ok(await page.isVisible('#sheet.on') && await page.isVisible('#court'), 'the card comes up on the court');

    /* ---------- 2b. the replay ---------- */
    await page.clock.runFor(500);
    if (kind === 'miss') { ok(await page.isHidden('.replay3d'), 'no replay button after a miss'); continue; }
    const btn = await page.locator('.replay3d').boundingBox();
    ok(!!btn && btn.width >= 44 && btn.height >= 44, 'after the winner a Replay button is on the stage, at least 44 by 44 (' + (btn ? Math.round(btn.width) + ' by ' + Math.round(btn.height) : 'none') + ')');
    await page.clock.runFor(3000);
    const idle = await status(page);
    /* (replays counts the page's whole life: the seed 1 win played one) */
    const played = kind === 'three' ? 1 : 0;
    ok(idle.replays === played && idle.replay === 'offered', 'it never plays by itself (' + idle.replay + ', ' + (idle.replays - played) + ' played)');
    if (kind === 'three') continue;
    await page.click('.replay3d');
    await page.clock.runFor(600);
    const playing = await status(page);
    ok(playing.replay === 'playing' && playing.replays === 1 && await page.isHidden('.replay3d'), 'a tap plays it (' + playing.replay + ')');
    ok((await page.textContent('.shotcam')) === 'REPLAY' && await page.isVisible('.shotcam'), 'under a REPLAY tag');
    ok(playing.angle === idle.angles.replay, 'from the replay\'s angle: ' + playing.angle);
    for (let i = 0; i < 80 && (await status(page)).replay === 'playing'; i++) await page.clock.runFor(250);
    const done = await status(page);
    ok(done.replay === 'offered' && done.replays === 1 && await page.isVisible('.replay3d') && await page.isHidden('.shotcam'), 'it ends by itself and offers again (' + done.replay + ')');
  }
  // back to the clipboard: the 3D goes with the court
  await page.click('#bBack');
  ok(await page.isHidden('canvas.shot3d') && await page.isHidden('.shotcam') && await page.isHidden('.replay3d'), 'back on the clipboard the 3D canvas, its tag and the replay button are gone');
  ok(errs.length === 0, 'no console errors' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await ctx.close();
}

/* ---------- 3. no WebGL ---------- */
console.log('\nno WebGL');
{
  const { ctx, page, errs, three } = await open({ opts: { software: true }, noGl: true, clock: true });
  await page.click('#hPlay');
  const s = await settle(page);
  ok(s.state === 'off' && s.why === 'no-webgl2', 'the gate says no WebGL2 (' + s.why + ')');
  const out = await stepped(page, 1);
  ok(out.seen.length > 30 && out.seen.every(f => !f.vis), 'the board draws the whole run');
  ok(Math.abs(out.timing - BASE[1]) < 50, 'with the same timing (' + Math.round(out.timing) + ' ms)');
  ok(three.length === 0, 'three.js is never fetched');
  ok(errs.length === 0, 'no console errors' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await ctx.close();
}

/* ---------- 4. reduced motion ---------- */
console.log('\nreduced motion');
{
  const { ctx, page, errs, three } = await open({ opts: { software: true }, reduce: true, clock: true });
  await page.click('#hPlay');
  const s = await settle(page);
  ok(s.state === 'off' && s.why === 'reduced-motion', 'reduced motion keeps the board (' + s.why + ')');
  const out = await stepped(page, 1);
  ok(out.seen.length > 30 && out.seen.every(f => !f.vis), 'never the 3D');
  ok(three.length === 0, 'three.js is never fetched');
  ok(errs.length === 0, 'no console errors' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await ctx.close();
}

/* ---------- 5. the watchdog, real time ---------- */
console.log('\nthe watchdog (real clock)');
{
  const { ctx, page, errs } = await open({ opts: { software: true } });
  await page.click('#hPlay');
  await page.waitForFunction(() => !['idle', 'loading'].includes(window.__shotCam.state), null, { timeout: 60000 });
  await page.evaluate(() => { window.__seen.length = 0; window.__lastShot.run(1); });
  await page.waitForSelector('#sheet.on', { timeout: 60000 });
  const s = await status(page), seen = await page.evaluate(() => window.__seen);
  ok(s.shown === 1, 'the cut happened');
  if (s.fps != null && s.fps < 40) {
    const lastVis = seen.map(f => f.vis).lastIndexOf(true);
    ok(s.dropped === 1 && /^slow/.test(s.why), 'measured ' + s.fps + ' fps over the first half second: dropped to the board (' + s.why + ')');
    ok(lastVis >= 0 && seen.slice(lastVis + 1).some(f => f.span), 'the board took the rest of the shot span');
  } else ok(s.dropped === 0, 'measured ' + s.fps + ' fps: the 3D kept the run');
  ok(await page.isVisible('#sheet.on'), 'the run still ends on its card');
  ok(errs.length === 0, 'no console errors' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await ctx.close();
}

await browser.close();
server.close();
console.log(fails ? '\n' + fails + ' FAILED' : '\nall passed');
process.exit(fails ? 1 : 0);
