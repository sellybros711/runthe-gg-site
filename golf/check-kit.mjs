/* THE KIT: the shared design system every redesigned golf screen is built from (.tk-* and tk*() in index.html).
 *
 *   (nohup python3 -m http.server 8099 &)
 *   node golf/check-kit.mjs
 *   BASE=http://localhost:8100 node golf/check-kit.mjs     also compares the four live screens, box for box and pixel for
 *                                                          pixel, with another copy of the site served there (main, say)
 *
 * It reads the hidden gallery (?tkkit=1), which draws every part in every season, and holds:
 *   GATE     without ?tkkit=1 the gallery is a tester's only, and nothing opens it
 *   SEASONS  each pass theme lands on its season, and no theme (or one with no row yet) is summer, never a blank
 *   DRAWS    every part and the sample screen, every season, at 390x844, 375x667, 1440x900 and 1920x1080: no error, nothing
 *            on top of anything else, no words cut off, nothing wider than the window
 *   FITS     the sample screen is one screen there, at 360x640, sideways, at 2560x1080, and with the ad banner up
 *   TAPS     everything that taps is at least 44 x 44 to a finger
 *   READS    the words on every button, chip, tile and tab are 4.5:1 or better on the pixels really behind them
 *   SHEET    opens on a tap, holds the focus, closes by its button, the backdrop and Escape, gives the focus back, stays
 *            through a redraw of its own screen, goes with the screen, and holds still for reduced motion
 *   APART    the home, the Pro Tour hub, Play 18 and the Putt Putt hub are the same with the kit's CSS on and off
 *   ICONS    every icon p18I(), p18dI() and pphI() ask for is in the one set
 */
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';

const HOST = process.env.HOST || 'http://localhost:8099';
const SRC = fs.readFileSync(path.join(path.dirname(new URL(import.meta.url).pathname), 'index.html'), 'utf8');
let bad = 0;
const ok = (n, p, x) => { if (!p) bad++;
  console.log((p ? '  ok   ' : ' FAIL  ') + n + (x !== undefined && !p ? '   ' + JSON.stringify(x).slice(0, 600) : '')); };
const head = (t) => console.log('\n' + t + '\n' + '-'.repeat(t.length));

const b = await chromium.launch();
const errs = [];
const open = async (w, h, q, host, opt) => {
  const c = await b.newContext({ viewport: { width: w, height: h }, ...(opt || {}) });
  await c.addInitScript(() => { localStorage.setItem('bag_tour_done', 'true');
    for (let i = 1; i < 6; i++) localStorage.setItem(i === 1 ? 'bag_s1_launch_seen' : 'bag_s' + i + '_launch_seen', '1'); });
  // the page, its fonts and its libraries only: ads, analytics and accounts log errors of their own
  await c.route((u) => !['localhost', 'fonts.googleapis.com', 'fonts.gstatic.com', 'cdn.jsdelivr.net'].includes(u.hostname) && /^http/.test(u.protocol), (r) => r.abort());
  const p = await c.newPage();
  p.on('pageerror', (e) => errs.push(String(e)));
  // a request that did not go through is the network, not the page
  p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|Failed to fetch|ERR_|net::/.test(m.text())) errs.push(m.text()); });
  await p.goto((host || HOST) + '/golf/' + (q || ''), { waitUntil: 'load' });
  await p.waitForFunction(() => typeof render === 'function' && window.RTT_PUTT && !document.getElementById('rttboot'), null, { timeout: 20000 }).catch(() => {});
  await p.evaluate(() => document.fonts && document.fonts.ready); await p.waitForTimeout(1200);
  return p; };
const show = async (p, season, page) => { await p.evaluate(([s, g]) => { S.tkSeason = s; S.tkPage = g; S.overlay = null; S.screen = 'tkkit'; render(); }, [season, page]); await p.waitForTimeout(150); };

// what is wrong with the layout on screen now
const LAYOUT = () => {
  const root = document.querySelector('.tk-sheet') || document.querySelector('.tk-screen'), vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  const R = (e) => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; }, nm = (e) => (e.className + ' ' + (e.innerText || e.getAttribute('aria-label') || '')).replace(/\s+/g, ' ').slice(0, 50);
  const parts = [...root.querySelectorAll('.tk-go,.tk-btn,.tk-chip,.tk-tile,.tk-x,.tk-purse,.tk-seg,.tk-bar,.tk-stats,.tk-lb,.tk-hero,.tk-h1,.tk-h2,.tk-kick,.tk-name,.tk-p,.tk-tn,.tk-word,.pxfigsm')].filter(vis);
  const over = []; for (let i = 0; i < parts.length; i++) for (let j = i + 1; j < parts.length; j++) { const p = parts[i], q = parts[j]; if (p.contains(q) || q.contains(p)) continue;
    const a = R(p), c = R(q); if (Math.min(a[2], c[2]) - Math.max(a[0], c[0]) > 1 && Math.min(a[3], c[3]) - Math.max(a[1], c[1]) > 1) over.push([nm(p), nm(q)]); }
  const cut = [...root.querySelectorAll('.tk-got b,.tk-got small,.tk-seg button,.tk-tt b,.tk-tt small,.tk-chip,.tk-btn span,.tk-stats b,.tk-stats small,.tk-tn,.tk-word')].filter(vis).filter((e) => e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline' || R(e)[2] > innerWidth + 1 || R(e)[0] < -1).map(nm);
  const box = root.classList.contains('tk-sheet') ? root.querySelector('.tk-shbox') : root;
  return { over, cut, wide: box.scrollWidth - box.clientWidth, n: parts.length }; };
const TAPS = () => { const root = document.querySelector('.tk-sheet') || document.querySelector('.tk-screen'), out = [];
  for (const e of root.querySelectorAll('button')) { e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect(); if (!r.width) continue; const x = r.left + r.width / 2, y = r.top + r.height / 2;
    const hit = (dx, dy) => { const t = document.elementFromPoint(x + dx, y + dy); return t && (t === e || e.contains(t)); };
    if (!(hit(0, 0) && hit(-21.5, 0) && hit(21.5, 0) && hit(0, -21.5) && hit(0, 21.5))) out.push((e.className + ' ' + (e.innerText || e.getAttribute('aria-label'))).replace(/\s+/g, ' ') + ' ' + Math.round(r.width) + 'x' + Math.round(r.height)); }
  root.scrollTop = 0; return out; };
// the worst contrast of any words on a part that is pressed or read at a glance, on the pixels behind them
const reads = async (p) => {
  const leaves = await p.evaluate(() => { const root = document.querySelector('.tk-sheet') || document.querySelector('.tk-screen'), out = []; let skip = 0;
    for (const host of root.querySelectorAll('.tk-go,.tk-btn,.tk-chip,.tk-tile,.tk-seg button,.tk-purse')) { const w = document.createTreeWalker(host, 4); let t;
      while ((t = w.nextNode())) { if (!t.textContent.trim()) continue; const e = t.parentElement, g = document.createRange(); g.selectNodeContents(t); const q = g.getBoundingClientRect(), k = e.getBoundingClientRect(), y0 = Math.max(q.top, k.top), r = { left: q.left, width: q.width, top: y0, bottom: Math.min(q.bottom, k.bottom) }; r.height = r.bottom - r.top; if (!r.width || r.bottom > innerHeight || r.top < 0) { skip++; continue; }
        let op = 1; for (let n = e; n && n !== root; n = n.parentElement) op *= +getComputedStyle(n).opacity; const c = getComputedStyle(e).color.match(/[\d.]+/g).map(Number);
        out.push({ t: host.className + ': ' + t.textContent.trim(), c: [c[0], c[1], c[2], (c[3] === undefined ? 1 : c[3]) * op], r: [r.left, r.top, r.width, r.height] }); } }
    for (const e of root.querySelectorAll('.tk-go *,.tk-btn *,.tk-chip *,.tk-tile *,.tk-seg button,.tk-purse *')) { if (e.closest('svg') && e.tagName !== 'svg') continue; e.style.setProperty('color', 'transparent', 'important'); e.style.setProperty('text-shadow', 'none', 'important'); if (e.tagName === 'svg') e.style.visibility = 'hidden'; }
    return { out, skip }; });
  const png = (await p.screenshot({ animations: 'disabled' })).toString('base64');
  return p.evaluate(async ([L, src]) => { const im = new Image(); im.src = 'data:image/png;base64,' + src; await im.decode(); const cv = document.createElement('canvas'); cv.width = im.width; cv.height = im.height; const x = cv.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0);
    const lum = (c) => { const f = (v) => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }; return .2126 * f(c[0]) + .7152 * f(c[1]) + .0722 * f(c[2]); };
    return { n: L.out.length, skip: L.skip, low: L.out.map((l) => { const [a, t, w, h] = l.r.map(Math.round), d = x.getImageData(a, t, Math.max(1, w), Math.max(1, h)).data; let min = 99;
      for (let i = 0; i < d.length; i += 4) { const bg = [d[i], d[i + 1], d[i + 2]], fg = bg.map((v, k) => v * (1 - l.c[3]) + l.c[k] * l.c[3]), A = lum(bg), B = lum(fg), r = (Math.max(A, B) + .05) / (Math.min(A, B) + .05); if (r < min) min = r; }
      return [l.t, +min.toFixed(2)]; }).filter((l) => l[1] < 4.5) }; }, [leaves, png]); };
const FIT = () => { const q = (s) => { const e = document.querySelector('.tk-screen ' + s); const r = e && e.getBoundingClientRect(); return r && r.height ? r : null; }, el = document.querySelector('.tk-screen'), go = q('.tk-go'), fig = q('.pxfigsm'), nav = document.getElementById('rttnav');
  let foot = innerHeight - (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--sticky-ad-h')) || 0);
  if (nav && getComputedStyle(nav).display !== 'none' && !nav.classList.contains('navhide')) foot = Math.min(foot, ...[nav, ...nav.querySelectorAll('.nf-disc')].map((e) => e.getBoundingClientRect().top));
  return { ok: !!go && go.bottom <= foot + .5 && !!fig && fig.height >= innerHeight * .2 && el.scrollHeight <= el.clientHeight + 1, go: go && Math.round(go.bottom), foot: Math.round(foot), fig: fig && Math.round(fig.height), scroll: el.scrollHeight - el.clientHeight }; };

try {
  head('the gate and the seasons');
  let p = await open(390, 844);
  ok('the page opens on the home', await p.evaluate(() => S.screen === 'title'));
  ok('without ?tkkit=1 a player who asks for the gallery gets the home', await p.evaluate(async () => { S.screen = 'tkkit'; render(); await new Promise((r) => setTimeout(r, 60)); return S.screen === 'title' && !document.querySelector('.tk-screen'); }));
  const map = await p.evaluate(() => { const was = passThemeNow, out = {}; for (const t of ['frost', 'holiday', 'harvest', 'halloween', null, 'somethingnew']) { passThemeNow = () => t; out[t] = tkSeason(); } passThemeNow = was; return out; });
  ok('each theme has its season, and no theme or a new one is summer', JSON.stringify(map) === JSON.stringify({ frost: 'winter', holiday: 'winter', harvest: 'harvest', halloween: 'halloween', null: 'summer', somethingnew: 'summer' }), map);
  await p.context().close();
  p = await open(390, 844, '?ptheme=none'); ok('?ptheme=none writes summer on <body>', (await p.evaluate(() => { render(); return document.body.dataset.season; })) === 'summer'); await p.context().close();
  p = await open(390, 844, '?ptheme=frost&dress=christmas'); ok('?ptheme=frost&dress=christmas writes winter and christmas', (await p.evaluate(() => { render(); return document.body.dataset.season + ' ' + document.body.dataset.dress; })) === 'winter christmas'); await p.context().close();

  let seasons = [];
  const TALL = 'body #rttnav{display:none!important}.tk{--tk-figh:200px!important}';
  for (const [w, h] of [[390, 844], [375, 667], [1440, 900], [1920, 1080]]) {
    head(`${w}x${h}: every part, every season`);
    p = await open(w, h, '?tkkit=1'); seasons = await p.evaluate(() => Object.keys(TK_SEASONS));
    for (const s of seasons) {
      await show(p, s, 'parts');
      const L = await p.evaluate(LAYOUT), T = await p.evaluate(TAPS), d = await p.evaluate(() => [document.body.dataset.season, !!document.querySelector('.tk-land'), !!document.querySelector('.tk-buy.xmasbuy')]);
      ok(`${s}: ${L.n} parts drawn, none over another, no words cut`, L.n > 40 && !L.over.length && !L.cut.length && L.wide <= 0 && d[0] === s && d[1], { ...L, d });
      ok(`${s}: every tap is 44 or more`, !T.length, T);
      ok(`${s}: the pass button is ${s === 'winter' ? 'Christmas red' : 'gold'}`, d[2] === (s === 'winter'));
      await show(p, s, 'screen'); const F = await p.evaluate(FIT), L2 = await p.evaluate(LAYOUT);
      ok(`${s}: the sample screen is one screen`, F.ok && !L2.over.length && !L2.cut.length, { F, ...L2 });
    }
    // the words, on a window tall enough to hold the whole gallery
    for (const s of seasons) { await show(p, s, 'screen'); const A = await reads(p);
      await show(p, s, 'parts'); const t = await p.addStyleTag({ content: TALL }); await p.setViewportSize({ width: w, height: 2600 }); await p.waitForTimeout(150); const B = await reads(p); await t.evaluate((e) => e.remove()); await p.setViewportSize({ width: w, height: h });
      ok(`${s}: ${A.n + B.n} words on buttons, chips, tiles and tabs at 4.5:1`, B.n > 30 && !A.skip && !B.skip && !A.low.length && !B.low.length, [A.n, A.skip, B.n, B.skip, ...A.low, ...B.low]); }
    await p.context().close();
  }

  head('one screen in the tight places');
  for (const [w, h, ad] of [[360, 640], [844, 390], [2560, 1080], [390, 844, 1], [375, 667, 1], [360, 640, 1], [1440, 900, 1]]) {
    p = await open(w, h, '?tkkit=1'); await show(p, 'summer', 'screen');
    if (ad) { await p.evaluate(() => { document.body.classList.add('rtg-sticky-on'); document.documentElement.style.setProperty('--sticky-ad-h', '50px'); }); await p.waitForTimeout(100); }
    const F = await p.evaluate(FIT), L = await p.evaluate(LAYOUT), T = await p.evaluate(TAPS);
    ok(`${w}x${h}${ad ? ' with the ad banner' : ''}: golfer, panel and gold button, no scroll`, F.ok && !L.over.length && !L.cut.length && !T.length, { F, ...L, T }); await p.context().close(); }

  head('the sheet');
  for (const [w, h] of [[390, 844], [1440, 900]]) {
    p = await open(w, h, '?tkkit=1'); await show(p, 'winter', 'screen');
    const up = () => p.evaluate(() => !!document.querySelector('body > .tk-sheet')), foc = () => p.evaluate(() => (document.activeElement.className || '') + ''), tap = async () => { await p.click('.tk-screen .tk-go'); await p.waitForTimeout(350); };
    ok(`${w}x${h}: no sheet until a tap`, !(await up())); await tap();
    const G = await p.evaluate(() => { const r = document.querySelector('.tk-shbox').getBoundingClientRect(); return { up: true, l: r.left, r: innerWidth - r.right, t: r.top, b: innerHeight - r.bottom, h: r.height, inert: document.getElementById('app').inert, modal: document.querySelector('.tk-sheet').getAttribute('aria-modal') }; });
    ok(`${w}x${h}: ${w < 900 ? 'a bottom sheet as tall as its words' : 'a centred card'}, the page under it out of reach`, G.inert && G.modal === 'true' && (w < 900 ? G.b === 0 && G.l === 0 && G.h < h * .55 : Math.abs(G.l - G.r) < 2 && Math.abs(G.t - G.b) < 2), G);
    const L = await p.evaluate(LAYOUT), T = await p.evaluate(TAPS); ok(`${w}x${h}: its parts are clear and 44 to a finger`, !L.over.length && !L.cut.length && !T.length, { ...L, T });
    let out = false; for (let i = 0; i < 9; i++) { await p.keyboard.press(i < 5 ? 'Tab' : 'Shift+Tab'); if (!(await p.evaluate(() => !!document.activeElement.closest('.tk-sheet')))) out = true; }
    ok(`${w}x${h}: Tab stays inside`, !out);
    await p.keyboard.press('Escape'); ok(`${w}x${h}: Escape closes it, the screen stays, the focus is back`, !(await up()) && /tk-go/.test(await foc()) && await p.evaluate(() => S.screen === 'tkkit' && !document.getElementById('app').inert), await foc());
    await tap(); await p.click('.tk-sheet .tk-x'); ok(`${w}x${h}: the close button closes it, the focus is back`, !(await up()) && /tk-go/.test(await foc()), await foc());
    await tap(); await p.mouse.click(8, 8); ok(`${w}x${h}: the backdrop closes it, the focus is back`, !(await up()) && /tk-go/.test(await foc()), await foc());
    await tap(); await p.evaluate(() => render()); const kept = await up(); await p.keyboard.press('Escape');
    ok(`${w}x${h}: a redraw of its own screen leaves it up, and the focus still finds the new button`, kept && !(await up()) && /tk-go/.test(await foc()), { kept, f: await foc() });
    await tap(); const R = await reads(p); ok(`${w}x${h}: its words read`, R.n > 3 && !R.low.length, R.low);
    await p.evaluate(() => { S.screen = 'title'; render(); }); ok(`${w}x${h}: leaving the screen takes it off and frees the page`, !(await up()) && await p.evaluate(() => !document.getElementById('app').inert));
    await show(p, 'harvest', 'screen'); await p.click('.tk-stage'); await p.waitForTimeout(350);
    const Z = await p.evaluate(() => { const r = document.querySelector('.tk-shbox').getBoundingClientRect(); return { r: innerWidth - r.right, l: r.left, b: innerHeight - r.bottom, w: r.width }; }), L3 = await p.evaluate(LAYOUT);
    ok(`${w}x${h}: at:'side' is ${w < 900 ? 'the same bottom sheet' : 'a panel on the right'}`, !L3.over.length && (w < 900 ? Z.l === 0 && Z.b === 0 : Z.r > 0 && Z.l > w / 2), { Z, ...L3 });
    await p.evaluate(() => tkSheet({ title: 'Long', body: '<p class="tk-p">Words. </p>'.repeat(90), action: { label: 'Done' } })); await p.waitForTimeout(350);
    ok(`${w}x${h}: a long one scrolls inside, its button on screen`, await p.evaluate(() => { const q = (s) => document.querySelector(s), g = q('.tk-sheet .tk-go').getBoundingClientRect(), t = q('.tk-sheet .tk-x').getBoundingClientRect(), s = q('.tk-shb'); return document.querySelectorAll('.tk-sheet').length === 1 && g.bottom <= innerHeight && t.top >= 0 && s.scrollHeight > s.clientHeight; }));
    await p.context().close(); }
  p = await open(390, 844, '?tkkit=1', null, { reducedMotion: 'reduce' }); await show(p, 'summer', 'screen'); await p.click('.tk-screen .tk-go');
  ok('reduced motion: it is simply there', await p.evaluate(() => getComputedStyle(document.querySelector('.tk-shbox')).animationName === 'none')); await p.context().close();

  head('the live screens do not feel the kit');
  const STAGE = (s) => { S.overlay = null; if (s === 'dailyprev') startDailyChallenge(); else { S.screen = s; render(); } };
  const BOXES = () => [...document.querySelectorAll('body *')].filter((e) => !/^(SCRIPT|STYLE|LINK)$/.test(e.tagName) && !(e.closest('svg') && e.tagName !== 'svg')).map((e) => { const r = e.getBoundingClientRect(), c = getComputedStyle(e); return [e.tagName, e.getAttribute('class') || '', r.left, r.top, r.width, r.height, c.color, c.backgroundColor, c.fontSize, c.fontFamily].join('|').replace(/ (vnew)\b/g, ''); });
  // the same instant and no motion in every picture, so only the kit can make a difference
  const NOW = new Date(), STILL = '*,*::before,*::after{animation:none!important;transition:none!important}';
  for (const [w, h] of [[390, 844], [1440, 900]]) {
    p = await open(w, h); const q = process.env.BASE ? await open(w, h, '', process.env.BASE) : null;
    // the course picture a page draws before its 3D module lands is a stand-in it then keeps: start both without one
    for (const pg of [p, q]) if (pg) { await pg.evaluate(() => { _dArt = {}; localStorage.removeItem(DART_LS); }); await pg.clock.setFixedTime(NOW); await pg.addStyleTag({ content: STILL }); }
    for (const s of ['title', 'protour', 'dailyprev', 'putthub']) {
      const get = async (pg) => { await pg.evaluate(STAGE, s); await pg.waitForTimeout(1500); return pg.evaluate(BOXES); };
      const on = await get(p); const off = await p.evaluate(`(()=>{const c=document.getElementById('tk-css').sheet;c.disabled=true;const d={...document.body.dataset};for(const k in d) delete document.body.dataset[k];const r=(${BOXES})();c.disabled=false;return r;})()`);
      const diff = (a, c) => a.length !== c.length ? [a.length, c.length] : a.map((v, i) => v === c[i] ? null : [v, c[i]]).filter(Boolean);
      const D = diff(on, off); ok(`${w}x${h} ${s}: ${on.length} elements the same with the kit's CSS on and off, no kit part on it`, on.length > 60 && !D.length && !(await p.$('.tk')), D.slice(0, 3));
      if (q) { const was = await get(q), E = diff(on, was); ok(`${w}x${h} ${s}: every box as in BASE`, !E.length, E.slice(0, 3));
        const A = []; for (const pg of [p, q]) A.push((await pg.screenshot({ animations: 'disabled' })).toString('base64'));
        const n = await p.evaluate(async (A) => { const D = []; for (const a of A) { const i = new Image(); i.src = 'data:image/png;base64,' + a; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const x = c.getContext('2d'); x.drawImage(i, 0, 0); D.push(x.getImageData(0, 0, c.width, c.height).data); }
          let n = 0; for (let i = 0; i < D[0].length; i += 4) if (Math.abs(D[0][i] - D[1][i]) + Math.abs(D[0][i + 1] - D[1][i + 1]) + Math.abs(D[0][i + 2] - D[1][i + 2]) > 6) n++; return n; }, A);
        ok(`${w}x${h} ${s}: every pixel as in BASE (${n} apart)`, n < 300, { pixels: n })   /* the same page twice is up to 90 apart, in the edges of its type */; } }
    await p.context().close(); if (q) await q.context().close(); }

  head('icons and page errors');
  p = await open(390, 844); const have = await p.evaluate(() => [Object.keys(TK_I), P18I === TK_I && PPH_I === TK_I && P18D_I === TK_I]);
  const asked = [...new Set([...SRC.matchAll(/\b(?:p18I|p18dI|pphI|tkI)\(([^()]*)\)/g)].flatMap((m) => [...m[1].split(',')[0].matchAll(/'([a-z]+)'/g)].map((x) => x[1])))];
  ok(`the ${asked.length} icons asked for by name are in the one set, and the old names are the same set`, have[1] && asked.length > 10 && asked.every((k) => have[0].includes(k)), asked.filter((k) => !have[0].includes(k)));
  await p.context().close();
  ok('no page or console error anywhere', !errs.length, [...new Set(errs)].slice(0, 4));
} finally { await b.close(); }
console.log(bad ? `\n${bad} FAILED` : '\nall passed');
process.exit(bad ? 1 : 0);
