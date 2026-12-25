#!/usr/bin/env node
/* THE CHANGE FROM THE ROOM TO THE POUR, on a phone slowed four times. Run by check-browser.mjs, or alone: node bar/test/view-switch.mjs
 *
 * The owner, 2026-12-24: "When I go to pour the screen freezes like this sometimes before jumping to the pour screen". The room's buttons had gone and the pour's
 * shaders were still to be made. What is held here is the order things happen in, which is the same on a slow runner as on a quick one:
 *
 *   while the close-up is not there (its file held back) you stand at the taps with every button of the room on screen, and the Taps button is down and breathes
 *   the room's buttons go in the frame that draws the pour and never in one before it, and come back in the frame that draws the room
 *   the pour is not drawn before it has been made ready, and no shader is made while the view changes: the first pour, the first at every station, and the first
 *   after the shine has come off
 *
 * It is asked three times. Once as the pub is played, where a station is a thing in the room (touch.js): its button is the sign over it, or the arrow to it at the edge, and
 * the Taps are walked to by their key. And once with the menu's Station buttons on, where the buttons are the old bar's. The same things must hold for both.
 * The third is the shine going while the close-up is still on its way.
 *
 * One bound is on time: the most the page itself works in a frame of a FIRST pour, against a repeat on the same machine. Four times it, and never under 400 ms.
 * Measured at 4x: 645 ms before, 40 to 70 now, and a repeat is 15 to 45. */
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const STATIONS = ['shot', 'mix0', 'ck0', 'rocks0', 'wine0', 'tap0'];
const PUB = { v: 3, seed: 5, night: 9, cash: 900, rep: 4.2, built: { tap3: 1, mixers: 1, wine: 1, shelf: 1, cocktails: 1 }, hires: {}, feats: [], promo: {}, chap: { n: 2, nights: 1, cheers: 2, season: 0 }, layout: { nextUid: 20, items: [] } };

export async function viewSwitch(o) { await oneWay(o, false); await oneWay(o, true); await oneWay(o, true, true); }
/* `early` is the third time: the shine goes while the close-up's file is still on its way (a slow phone, a slow line). `earlyLite` below */
async function oneWay({ browser, base, ok, notes }, rail, early) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }), page = await context.newPage(), name = early ? 'to the pour, the shine gone early' : rail ? 'to the pour, with the station buttons' : 'to the pour';
  await page.addInitScript((rail) => { localStorage.setItem('rtb-stations', rail ? '1' : '0'); /* the Ice, the Sign or the Taps of the room: the old bar's button, or the sign over the thing, or the arrow to it */ window.__btn = (id) => rail ? document.querySelector('.tile[aria-label="' + { ice: 'Ice', sign: 'Sign', taps: 'Taps' }[id] + '"]') : [...document.querySelectorAll('.wl, .wayto.on')].find(e => e.dataset.id === id && e.getClientRects().length); }, rail);
  page.on('pageerror', e => ok(false, name + ': ' + e.message));
  await page.route(/cdn\.jsdelivr\.net|supabase\.co/, r => r.abort());
  /* every frame is written down after the page has had its turn: what was drawn, what is on the screen, how many shaders there are, how long the page worked */
  await page.addInitScript((rail) => {
    const rec = window.__sw = [], raf = window.requestAnimationFrame.bind(window), seen = (id) => { const e = document.getElementById(id); return !!e && getComputedStyle(e).display !== 'none' && getComputedStyle(e).visibility !== 'hidden' && e.getBoundingClientRect().height > 0; };
    window.requestAnimationFrame = (f) => raf((t) => {
      const b = window.__bar, was = b && b.pov(), a = performance.now(); f(t); const w = performance.now() - a; if (!b || !b.state() || b.home()) return; if (f.name !== 'frame') return;
      const S = b.state(), p = b.prep(); rec.push({ w, plain: !!window.__plain && window.__plain(), pov: b.pov(), was, shown: b.povShown(), cls: document.body.classList.contains('pov'), rail: rail ? seen('rail') : [...document.querySelectorAll('.wl, .wayto')].some(e => e.getClientRects().length > 0), lit: b.lit(), goal: seen('goal'), panel: !!document.querySelector('#pour.on'), at: S.player.at, phase: S.phase, ready: !!p && p.ready, made: b.info().programs });
    });
  }, rail);
  /* a phone makes its shaders off to one side and says when one is done. This browser cannot, so it is made to say so, a third of a second after each was asked for
     (the rest of the browser check goes the other way, with nobody saying, and so does `early`). With `__drip` they are done one after another, that many ms apart */
  await page.addInitScript((early) => {
    const P = WebGL2RenderingContext.prototype, DONE = 0x91B1, at = new WeakMap(), ext = P.getExtension, par = P.getProgramParameter, link = P.linkProgram; window.__asked = 0;
    P.getExtension = function (n) { return n === 'KHR_parallel_shader_compile' ? early ? null : { COMPLETION_STATUS_KHR: DONE } : ext.call(this, n); };
    let last = 0; P.linkProgram = function (p) { at.set(p, last = Math.max(performance.now() + 330, window.__drip ? last + window.__drip : 0)); return link.call(this, p); };
    P.getProgramParameter = function (p, k) { if (k !== DONE) return par.call(this, p, k); window.__asked++; return performance.now() > at.get(p); };
  }, early);
  const until = (f, a, ms = 90000) => page.waitForFunction(f, a, { timeout: ms, polling: 100 }).then(() => true, () => false);
  const open = async () => {
    await page.waitForFunction(() => window.__bar && document.body.classList.contains('ready') && !document.getElementById('loading') && !window.__bar.home(), null, { timeout: 90000 }); await page.evaluate(() => window.__bar.scale(4));
    await until(() => !!window.__btn('ice')); await page.evaluate(() => window.__btn('ice').click()); await until(() => window.__bar.state().iced);
    await until(() => !!window.__btn('sign')); await page.evaluate(() => window.__btn('sign').click()); const on = await until(() => window.__bar.state().phase === 'service'); /* a sign is only there over what wants you, so something does all the while: a clean rack, right by the taps, and you beside it */
    await page.evaluate(() => { const S = window.__bar.state(); S.washer = { t: 0, ready: true, in: ['pint'] }; S.player.path = []; S.player.x = 1.2; S.player.y = 9.4; window.__bar.scale(1); }); await until(() => window.__btn('wash') || !window.__bar.things().length || document.querySelector('.tile')); return on;
  };
  const start = () => page.evaluate(() => { window.__sw.length = 0; }), take = () => page.evaluate(() => window.__sw.slice());
  /* what must be so of any stretch of frames in service */
  const inOrder = (L, what) => {
    const F = L.filter(f => f.phase === 'service'), early = F.filter(f => !f.shown && (f.cls || f.panel || !f.rail || !f.goal)), stale = F.filter(f => f.shown && (!f.cls || f.rail || f.goal)), raw = F.find(f => (f.shown || f.pov > 0) && !f.ready);   // from the first frame the camera moves
    ok(F.length > 3 && F.some(f => f.shown), name + ': ' + what + ': the pour never came (' + F.length + ' frames)');
    ok(!early.length, name + ': ' + what + ': the room\'s buttons were gone in ' + early.length + ' frames with no pour on the screen (' + JSON.stringify(early[0]) + ')');
    const dark = F.filter(f => f.at && !f.shown && !f.lit), bright = F.filter(f => f.shown && f.lit); ok(!dark.slice(2).length && !bright.length, name + ': ' + what + ': the station was not lit until the pour, or the room was lit under it (' + dark.length + ' and ' + bright.length + ')');
    ok(!stale.length, name + ': ' + what + ': the pour was drawn under the room\'s buttons (' + JSON.stringify(stale[0]) + ')');
    ok(!raw, name + ': ' + what + ': the camera went to the pour, or drew it, before it was ready');
    /* nothing is made ready while the camera moves, so any shader made then was one the pour was short of */
    const move = F.map((f, i) => [f, F[i - 1]]).filter(([f, p]) => p && ((f.pov > 0 && f.pov < 1) || (f.shown !== p.shown))), late = move.filter(([f, p]) => f.made > p.made);
    ok(!late.length, name + ': ' + what + ': ' + late.reduce((n, [f, p]) => n + f.made - p.made, 0) + ' shaders were made while the view changed');
    return Math.max(...F.map((f, i) => [f, F[i - 1]]).filter(([f, p]) => p && f.shown && !p.shown).map(([f]) => f.w));
  };

  const rest = (ms) => until(() => { const p = window.__bar.prep(); return !!p && p.ready && !p.left.length; }, null, ms), go = async (line, what) => {
    await start(); await page.evaluate((l) => { window.__bar.state().player.at = l; }, line); const up = await until(() => window.__bar.pov() >= 1); ok(up, name + ': the pour at ' + line + ' never came'); const w = inOrder(await take(), what);
    await page.evaluate(() => { window.__bar.state().player.at = null; }); await until(() => window.__bar.pov() === 0); return w;
  };
  /* THE SHINE GOES EARLY. A phone that cannot keep up drops it by itself, whenever that is: here it is told to, and the close-up's file
     comes a moment later, while the room's plain shaders are being made. The page is asked to keep its shine until then (?shine), so a slow runner cannot do it first and hide this.
     Every first pour after that must be ready like any other, and the change itself must not hold a frame */
  async function earlyLite() {
    await until(() => !window.__bar.home()); await page.evaluate((b) => window.__bar.load(b), PUB); ok(await open(), name + ': the night never opened without the close-up');
    const left = (l, no) => until(([l, no]) => { const p = window.__bar.prep(); return !!p && p.left.includes(l) === !no; }, [l, no]);
    ok(await until(() => !!window.__bar.prep()), name + ': ready.js never came'); await start();
    await page.evaluate(async () => { window.__plain = (await import(performance.getEntriesByType('resource').map(r => r.name).find(n => /\/bar\/look\.js/.test(n)))).isLite; window.__bar.goLite(); }); ok(await left('lite'), name + ': the shine was not asked to go');
    held = false; let_go(); ok(await left('pour'), name + ': the close-up never came');
    /* then somebody is at the shots, so the close-up is made ready first, still shining, and the shine goes after */
    await page.evaluate(() => { window.__bar.state().player.at = 'shot'; }); ok(await until(() => window.__bar.pov() >= 1, null, 240000), name + ': the pour never came'); const mid = inOrder(await take(), 'the first pour'); await page.evaluate(() => { window.__bar.state().player.at = null; });
    ok(await rest(240000), name + ': the pour was never made ready (' + JSON.stringify(await page.evaluate(() => window.__bar.prep())) + ')');
    const all = await take(), at = all.findIndex(f => f.plain), turn = Math.max(...all.slice(at, at + 3).map(f => f.w)); ok(at > 0 && all.slice(0, at).some(f => f.shown), name + ': the shine did not go after the first pour had come');
    const first = [mid]; for (const l of STATIONS) first.push(await go(l, 'the first at ' + l)); const again = []; for (const l of STATIONS) again.push(await go(l, l + ' again'));
    const most = Math.max(...first), usual = Math.max(...again), limit = Math.max(400, usual * 4); notes.push(name + ': the page worked ' + Math.round(most) + ' ms in the slowest first pour frame at 4x, ' + Math.round(usual) + ' ms in the slowest repeat, ' + Math.round(turn) + ' ms as the shine went');
    ok(most <= limit, name + ': the first pour of a kind held a frame for ' + Math.round(most) + ' ms, over ' + Math.round(limit)); ok(turn <= limit, name + ': the shine going held a frame for ' + Math.round(turn) + ' ms, over ' + Math.round(limit));
    await context.close();
  }
  /* a tap on the taps while the close-up has not come, on a slow phone */
  let held = true, let_go = null; const gone = new Promise(ok => { let_go = ok; }), hold = async (r) => { if (early) await gone; return held ? r.abort() : r.continue(); }; await page.route(/\/bar\/pov\.js/, hold);
  await page.goto(base + '?noopening' + (early ? '&shine' : ''), { waitUntil: 'load' });
  await page.waitForFunction(() => window.__bar && document.body.classList.contains('ready') && !document.getElementById('loading'), null, { timeout: 90000 }); await page.evaluate(() => window.__bar.play());
  const cdp = await context.newCDPSession(page); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  if (early) return earlyLite();
  ok(await open(), name + ': the night never opened without the close-up'); await start();
  await page.evaluate((rail) => { if (rail) window.__btn('taps').click(); else dispatchEvent(new KeyboardEvent('keydown', { code: 'Digit1', key: '1', bubbles: true })); }, rail); ok(await until(() => window.__bar.state().player.at === 'tap0'), name + ': you never got to the taps');
  const calm = await until(() => { const t = window.__btn('taps'); return !!t && t.classList.contains('press') && t.classList.contains('wait') && t.getAttribute('aria-busy') === 'true'; }, null, 20000); await page.waitForTimeout(800);
  const wait = await take(); ok(calm, name + ': the Taps button does not wait calmly for a close-up that is not here'); ok(wait.length > 1 && wait.every(f => !f.shown && !f.cls && f.rail && f.goal), name + ': the room\'s buttons went while the close-up was not here');
  /* it comes, with somebody at the taps, and once its shaders are made slowly, one after another. That is not a phone where nothing is coming: they wait it out */
  await page.evaluate((ms) => { window.__drip = ms; }, rail ? 0 : 900); held = false; ok(await until(() => window.__bar.pov() >= 1, null, 240000), name + ': the close-up came and the pour did not'); await page.evaluate(() => { window.__drip = 0; }); await page.unroute(/\/bar\/pov\.js/, hold);
  ok(await page.evaluate(() => !document.querySelector('.tile.press, .tile.wait, .wl.press, .wl.wait')), name + ': the Taps button is still down'); inOrder(await take(), 'the first pour');
  await start(); await page.evaluate(() => document.getElementById('stepBack').click()); await until(() => window.__bar.pov() === 0);
  { const L = await take(), bad = L.filter(f => f.shown === f.rail || f.shown !== f.cls); ok(L.length > 1 && !bad.length, name + ': on the way back the room and its buttons did not come together (' + JSON.stringify(bad[0]) + ')'); }

  /* the first at every station of a bigger pub, once what can be made ready is, then one again. Then with the shine gone */
  await page.evaluate((b) => window.__bar.load(b), PUB); ok(await open(), name + ': the bigger pub never opened');
  ok(await rest(), name + ': the pour was never made ready (' + JSON.stringify(await page.evaluate(() => window.__bar.prep())) + ')');
  const first = []; for (const l of STATIONS) first.push(await go(l, 'the first at ' + l)); const again = []; for (const l of STATIONS) again.push(await go(l, l + ' again'));
  const most = Math.max(...first), usual = Math.max(...again), limit = Math.max(400, usual * 4); notes.push(name + ': the page worked ' + Math.round(most) + ' ms in the slowest first pour frame at 4x, ' + Math.round(usual) + ' ms in the slowest repeat');
  ok(most <= limit, name + ': the first pour of a kind held a frame for ' + Math.round(most) + ' ms, over ' + Math.round(limit));
  await page.evaluate(() => window.__bar.goLite()); await page.waitForTimeout(500); ok(await rest(), name + ': the shine never came off'); await go('tap0', 'the first with no shine'); await go('ck0', 'a cocktail with no shine');
  ok(await page.evaluate(() => window.__asked) > 20, name + ': nobody asked whether a shader was done');
  await context.close();
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const require = createRequire(import.meta.url); let chromium = null; for (const p of ['playwright', '/opt/node22/lib/node_modules/playwright', '/root/node-tools/node_modules/playwright']) { try { ({ chromium } = require(p)); break; } catch (e) {} }
  const { serve } = await import('./serve.mjs'), s = await serve(0), browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), bad = [], notes = [];
  await viewSwitch({ browser, base: 'http://localhost:' + s.port + '/bar/', ok: (c, w) => { if (!c) bad.push(w); return c; }, notes }).catch(e => bad.push(String(e.stack || e)));
  for (const n of notes) console.log(n); for (const b of bad) console.error('  ' + b); console.log(bad.length ? 'view switch: ' + bad.length + ' wrong' : 'view switch ok'); await browser.close(); process.exit(bad.length ? 1 : 0);
}
