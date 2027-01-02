/* Run The Course: the installed app, in Chromium (check-browser.mjs runs this as its last section, on a server of its own).
 *   the worker is registered under /course/ only, and only once a day is being played
 *   with the network cut the game opens and a day plays. Nothing under /api/ is ever answered from a cache
 *   a day cut off half way, over a relaunch, is filed once when the network is back
 *   a new version is what the next launch runs. An open day keeps its own, and takes the new one at the home screen
 *   the new version is kept with a card open on the course, whole, and opens with no network
 *   the off switch removes the worker and its caches */
import fs from 'node:fs';
import { serve } from './serve.mjs';

const file = p => fs.readFileSync(new URL('../' + p, import.meta.url), 'utf8');
/* the shared sign in, as it behaves: its library is on another site, so a page opened with no network has nobody signed in */
const AUTH = `(function () { var id = navigator.onLine && localStorage.getItem('test_uid'), st = { ready: true, resolved: true, signedIn: !!id, userId: id, name: id ? 'Tester' : null };
  if (navigator.onLine) window.supabase = {}; window.RTG_AUTH = { state: function () { return st; }, token: function () { return id ? 'token-' + id : null; }, onChange: function (f) { f(st); }, boot: function () {} }; })();`;

export async function checkInstalled({ browser, ok: say, notes }) {
  const ok = (c, what) => say(c, 'installed: ' + what);
  const s = await serve(0), root = 'http://localhost:' + s.port, base = root + '/course/', errors = [];
  s.over.set('/arcade/auth.js', AUTH); s.over.set('/arcade/auth-ui.js', '');
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  await context.route(/cdn\.jsdelivr\.net/, r => r.abort());
  let page = null;
  const until = (f, arg, ms = 60000) => page.waitForFunction(f, arg, { timeout: ms }).then(() => true, () => false);
  /* the same for a question the browser answers later (waitForFunction takes a promise for a yes) */
  const come = async (f, arg, ms = 60000) => { for (const t = Date.now(); Date.now() - t < ms; await new Promise(f => setTimeout(f, 300))) if (await page.evaluate(f, arg)) return true; return false; };
  /* a launch: the last page is gone, and the new one has its own session */
  const launch = async () => {
    if (page) await page.close();
    page = await context.newPage(); page.on('pageerror', e => errors.push(e.message));
    await page.goto(base, { waitUntil: 'commit' }).catch(e => errors.push(String(e.message)));
    return until(() => window.__course && window.__course.state() && !document.getElementById('home').hidden && !document.getElementById('loader'), null, 40000);
  };
  const play = async () => { await page.click('#homePlay'); return until(() => { const t = window.__course.state().tick; return document.getElementById('home').hidden && t > (window.__t0 = window.__t0 || t); }); };
  /* the home screen is left, whatever the course then shows (a day picked up again can open on a card, and its clock stands still) */
  const enter = async () => { await page.click('#homePlay'); return until(() => document.getElementById('home').hidden, null, 10000); };
  const dayTo = async phase => { await page.evaluate(() => { window.__course.auto(true); window.__course.scale(16); }); return until(p => window.__course.state().phase === p || window.__course.summary().ended, phase, 180000); };
  const saved = () => until(() => window.__course.summary().ended && !/^(Saving\.?|)$/.test(document.getElementById('resSave').textContent.trim()), null, 180000);
  const kept = () => come(async () => { for (const k of await caches.keys()) if (k.startsWith('rtc-app-') && await (await caches.open(k)).match('/course/')) return true; return false; }, null, 180000);
  const inCache = () => page.evaluate(async () => { const o = []; for (const k of await caches.keys()) for (const q of await (await caches.open(k)).keys()) o.push(k + ' ' + q.url.replace(location.origin, '')); return o; });
  const text = id => page.evaluate(i => document.getElementById(i).textContent, id);
  const posts = () => s.log.filter(l => l === 'POST shift').length;

  /* the first visit: no worker on the home screen, one under /course/ in play, and a whole version kept */
  ok(await launch(), 'the first launch did not reach the home screen');
  await page.evaluate(() => localStorage.setItem('test_uid', 'inst')); await launch();
  await page.waitForTimeout(6500);
  const regs = () => page.evaluate(async () => (await navigator.serviceWorker.getRegistrations()).map(r => new URL(r.scope).pathname));
  ok((await regs()).length === 0, 'a worker was registered before a day was being played');
  ok(await play(), 'the first day did not start'); await come(async () => (await navigator.serviceWorker.getRegistrations()).length > 0);
  ok((await regs()).join() === '/course/', 'the worker is not under /course/ alone: ' + await regs());
  ok(await kept(), 'the page was not kept'); const c0 = await inCache();
  ok(!c0.some(l => /\/api\/|sw\.js/.test(l)) && ['main.js.min.js?v=', 'share.js.min.js?v=', 'grown.js.min.js?v=', 'vendor/three-core-', 'nunito', 'models/', 'art/people/', 'art/world/'].every(n => c0.some(l => l.includes(n))), 'what is kept is not right: ' + c0.join(', '));

  /* the network goes half way through a day: it is finished, and kept */
  await dayTo('open'); await context.setOffline(true);
  ok(await page.evaluate(() => fetch('/api/course/state').then(() => false, () => true)), '/api/ was answered with no network');
  await dayTo('after'); await saved();
  ok(/send when you are back online/.test(await text('resSave')) && posts() === 0, 'a day finished offline should say it will be sent: "' + await text('resSave') + '"');

  /* opened again with no network: it says so, the course is there, and half a day is played */
  ok(await launch(), 'it did not open with no network');
  ok(await until(() => document.getElementById('hAcct').textContent === 'Offline', null, 5000), 'the home screen does not say it is offline'); await page.click('#homeSign'); await page.waitForTimeout(500);
  const you = await page.evaluate(() => ({ on: document.getElementById('youPage').classList.contains('on'), acct: document.getElementById('acct').textContent, off: document.getElementById('signIn').disabled }));
  ok(you.on && you.off && /You are offline.*goes to your account/.test(you.acct), 'You does not say what offline means: ' + JSON.stringify(you)); await page.click('#closeYou'); await page.waitForTimeout(400);
  ok(await play() && await page.evaluate(() => window.__course.state().no === 2 && window.__course.store.pending() === 1), 'day 2 did not start offline, with day 1 waiting');
  await dayTo('open'); await page.waitForTimeout(600); const at = await page.evaluate(() => window.__course.state().tick);
  /* and again, half way through it */
  ok(await launch() && await page.evaluate(t => window.__course.state().no === 2 && window.__course.state().tick >= t - 60, at), 'a day in progress was not there after an offline launch');
  await play(); await dayTo('after'); await saved(); ok(await page.evaluate(() => window.__course.store.pending()) === 2 && posts() === 0, 'two days should be waiting');

  /* the network is back: both are filed, once each, and never again. A cached answer under /api/ would not be used */
  await page.evaluate(async () => { for (const k of await caches.keys()) await (await caches.open(k)).put('/api/course/state', new Response('{"trap":1}')); });
  await context.setOffline(false); ok(await launch(), 'it did not open with the network back');
  ok(await until(() => window.__course.store.where() === 'account' && !window.__course.store.pending()), 'the days were not filed: ' + await page.evaluate(() => window.__course.store.where()));
  ok(posts() === 2 && s.db.shifts.map(q => q.no).join() === '1,2', 'two days should be filed once each: ' + posts() + ' sent');
  ok(!(await page.evaluate(() => fetch('/api/course/state').then(r => r.text()))).includes('trap'), '/api/ was answered from the cache');
  await launch(); await page.waitForTimeout(1000); ok(posts() === 2, 'a filed day was sent again');
  /* a connection that drops and comes back in an open game sends the waiting day at once */
  await play(); await context.setOffline(true); await dayTo('after'); await saved(); await context.setOffline(false);
  ok(await until(() => !window.__course.store.pending(), null, 20000) && posts() === 3, 'the waiting day was not sent when the network came back');

  /* A NEW VERSION, while a day is open: nothing moves until the home screen */
  await launch(); await play(); await page.evaluate(() => { window.__same = 1; });
  await until(() => performance.getEntriesByType('resource').some(r => /installed\.js/.test(r.name) && r.responseEnd)); await page.waitForTimeout(500);
  const v = /main\.js\.min\.js\?v=(\d+)/.exec(file('index.html'))[1], html = file('index.html').replace('main.js.min.js?v=' + v, 'main.js.min.js?v=99' + v);
  s.over.set('/course/', html); s.over.set('/course/main.js.min.js', file('main.js.min.js') + '\nwindow.__v2 = 1;');
  await page.evaluate(() => { const n = Date.now; Date.now = () => n() + 3600000; document.dispatchEvent(new Event('visibilitychange')); }); await page.waitForTimeout(2500);
  ok(await page.evaluate(() => window.__same === 1 && !window.__v2 && document.getElementById('home').hidden), 'an open day had its code changed');
  /* You, Home screen (a card that came up on the course in the meantime is put away first) */
  await page.evaluate(() => { for (const v of document.querySelectorAll('.veil.on')) v.classList.remove('on'); document.getElementById('homeBtn').click(); });
  ok(await until(() => window.__v2 === 1 && !document.getElementById('home').hidden, null, 30000), 'the home screen did not take the new version');
  /* a card is open from the first moment: the clock stands still, and the new version is kept all the same */
  ok(await enter(), 'the home screen was not left'); await page.evaluate(() => document.querySelector('#tabs [data-tab=you]').click());
  ok(await come(async w => (await (await caches.open('rtc-app-1')).match('/course/').then(r => r.text())).includes(w), 'main.js.min.js?v=99' + v, 120000), 'the new version was not kept');
  ok(await page.evaluate(() => !!document.querySelector('.veil.on')), 'no card was open while the new version was kept');
  await page.waitForTimeout(500); ok((await inCache()).filter(l => /\/course\/main\.js\.min\.js/.test(l)).length === 1, 'the old main.js is still kept');
  const lost = await page.evaluate(async () => { const c = await caches.open('rtc-app-1'), t = await (await c.match('/course/')).text(), o = []; for (const m of t.matchAll(/(?:src|href)="([^":]+\.js(?:\?[^"]*)?)"|"three":"([^"]+)"/g)) if (!await c.match(m[1] || m[2], { ignoreVary: true })) o.push(m[1] || m[2]); return o; });
  ok(!lost.length, 'the page is kept without its scripts: ' + lost.join(', '));
  await context.setOffline(true); ok(await launch() && await page.evaluate(() => window.__v2 === 1), 'the new version did not open with no network'); await context.setOffline(false);
  /* and with nobody watching: the next launch runs what the server has */
  s.over.set('/course/', html.replace('main.js.min.js?v=99', 'main.js.min.js?v=98')); s.over.set('/course/main.js.min.js', file('main.js.min.js') + '\nwindow.__v3 = 1;');
  await launch(); ok(await page.evaluate(() => window.__v3 === 1), 'the next launch did not run the new version');

  /* a new worker takes over, and the off switch */
  s.over.set('/course/sw.js', file('sw.js').replace(/VERSION = \d+/, 'VERSION = 7')); await launch(); await enter();
  ok(await come(async () => (await caches.keys()).join() === 'rtc-app-7', null, 60000), 'a new worker did not take over: ' + (await inCache()).length);
  s.over.set('/course/sw.js', file('sw.js').replace(/VERSION = \d+/, 'VERSION = 0')); await launch(); await enter();
  const gone = async () => !(await navigator.serviceWorker.getRegistrations()).length && !(await caches.keys()).length;
  ok(await come(gone), 'the off switch did not remove the worker: ' + await regs() + ' ' + await inCache()); await page.waitForTimeout(9000);
  ok(await page.evaluate(gone) && await page.evaluate(() => window.__course.state().tick > 0), 'the worker or its caches came back after the off switch');
  ok(!errors.length, 'page errors: ' + errors.slice(0, 4).join(' | '));
  notes.push('installed: ' + c0.length + ' files kept, opened and played offline, three days filed once each, a new version and the off switch taken');
  await context.close(); await s.close();
}
