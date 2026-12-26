/* Run The Course: the game as an installed app. Fetched after the game is playable; nothing waits for it, and if it fails the game plays on.
 * README.md, "Installed on a phone", has the design and the off switch. */
const QUIET_MS = 5000, GAP_MS = 250, LOOK_MS = 600000, KEEP_MAX = 240, RETRY_MS = 30000, RETRIES = 6, FETCH_MS = 120000;
const $ = id => document.getElementById(id), sleep = ms => new Promise(f => setTimeout(f, ms));
const PAGE = new URL('./', location.href).pathname, MAIN = document.querySelector('script[type=module][src]').getAttribute('src');
let G = null, sw = null, waiting = '', cut = false, lookT = 0, busy = false, quiet = 0, tries = 0;
const asked = new Set(), have = new Set();

export function start(game) {
  G = game; lookT = Date.now();
  cut = !navigator.onLine && !window.supabase;   // opened with no network, so the shared sign in never arrived: only a new load brings it
  for (const ev of ['online', 'offline']) addEventListener(ev, turned);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) look(); });
  const seen = new MutationObserver(() => { words(); putOn(); });
  for (const id of ['acct', 'hAcct', 'resSave']) if ($(id)) seen.observe($(id), { childList: true });
  seen.observe($('home'), { attributes: true, attributeFilter: ['hidden', 'class'] });
  addEventListener('click', noSign, true);
  words();
  if (!('serviceWorker' in navigator)) return;
  const t = setInterval(() => { if (!G.playing()) return; clearInterval(t); if (!navigator.onLine) G.say('You are offline. Your days are kept on this device.'); enlist().catch(() => {}); }, 1000);
}

/* ---- the worker, and what it keeps ---- */
async function enlist() {
  sw = await navigator.serviceWorker.register('sw.js', { scope: './', updateViaCache: 'none' });
  navigator.serviceWorker.addEventListener('controllerchange', () => { have.clear(); later(); });   // a new worker may have thrown the cache away
  const note = l => { for (const r of l) { const u = new URL(r.name); if (r.name.startsWith(location.origin + '/') && !u.pathname.startsWith('/api/') && u.pathname !== PAGE && u.pathname !== PAGE + 'sw.js') asked.add(u.pathname + u.search); } later(); };
  try { new PerformanceObserver(l => note(l.getEntries())).observe({ type: 'resource', buffered: true }); } catch (e) { note(performance.getEntriesByType('resource')); }
  await navigator.serviceWorker.ready; later();
}
/* once the page has asked for nothing new for a while */
function later(ms = QUIET_MS) { clearTimeout(quiet); quiet = setTimeout(() => keep().then(() => { tries = 0; }, () => { have.clear(); if (tries < RETRIES) later(RETRY_MS * 2 ** tries++); }), ms); }   // what went wrong may pass: asked again, further and further apart
/* a file whose address is another when its bytes are: ?v=, a hash in its name (vendor/), or a folder named for a release. sw.js has the same rule */
const fixed = p => /[?&]v=|\/assets\/vendor\//.test(p) || (p.startsWith(PAGE + 'vendor/') && /-[A-Z0-9]{8}\.js$/.test(p));
const script = p => /\.js(\?|$)/.test(p) && !p.startsWith('/cdn-cgi/');
const get = (p, cache) => { const a = new AbortController(); setTimeout(() => a.abort(), FETCH_MS); return fetch(p, { cache, signal: a.signal }); };   // one that hangs would hold up everything after it
/* the cache's name. '' is a worker that is off, null is no answer */
const where = () => new Promise(ok => { const w = sw && sw.active; if (!w) return ok(null); const c = new MessageChannel(); c.port1.onmessage = e => ok(e.data); w.postMessage('cache?', [c.port2]); setTimeout(() => ok(null), 3000); });
/* the page on the server now, and the scripts it names (its whole text never matches: Cloudflare adds to every copy) */
async function served() { const r = await get(PAGE, 'no-store'); if (!r.ok || r.redirected) throw new Error('no page'); const text = await r.text(); return { text, names: (text.match(/[\w/.-]+\.js\?v=\w+|[\w/.-]*vendor\/[\w.-]+-[A-Z0-9]{8}\.js/g) || []) }; }
/* the scripts a script names, for now or for later */
const NAMED = /(?:\bfrom\s*|\bimport\s*\(?\s*)['"]\.\/([\w/.-]+\.js(?:\?v=\w+)?)['"]/g;
/* the page is kept last, once every file is here and the server still has the same version: offline is always one whole version.
   Until then the page kept before is the one that opens, so nothing it uses is taken away or written over first */
async function keep() {
  if (busy) return later();
  busy = true;
  try {
    if (have.has(PAGE) && [...asked].every(p => have.has(p))) return;
    const name = await where(); if (name === '' || !navigator.onLine) return; if (!name) throw new Error('no answer');
    const now = await served(); if (!now.names.includes(MAIN)) { newer(now); return; }
    const c = await caches.open(name), any = { ignoreVary: true }, old = await c.match(PAGE, any), same = !!old && (await old.text()).includes(MAIN);
    const put = [], swap = [];
    const todo = [...asked, ...now.names.map(n => new URL(n, location.href)).map(u => u.pathname + u.search)];
    for (const p of todo) {   // (it grows: a script names the scripts it may ask for later)
      if (have.has(p)) continue;
      const v = fixed(p), had = await c.match(p, any); let r = v && had;
      if (!r) {
        while (document.hidden) await sleep(1000);
        await sleep(GAP_MS); r = await get(p, 'no-cache');
        if (r.status !== 200 || r.type !== 'basic' || r.redirected) { if (r.status >= 500 || script(p)) throw new Error('no ' + p); have.add(p); continue; }
        if (had) { const copy = r.clone(); await r.arrayBuffer(); swap.push([p, copy]); } else { await c.put(p, r.clone()); put.push(p); }
      } else if (same) { have.add(p); continue; }
      if (p.startsWith(PAGE) && /\.js\?/.test(p)) for (const m of (await r.text()).matchAll(NAMED)) todo.push(PAGE + m[1]);
      have.add(p);
    }
    const then = put.length || swap.length || !same ? await served() : now;
    if (then.names.join() !== now.names.join()) { for (const p of put) await c.delete(p); have.clear(); later(); return; }   // new files may have come under old addresses
    for (const p of todo) if (script(p) && !await c.match(p, any)) throw new Error('lost ' + p);   // never a page without its scripts
    for (const [p, r] of swap) await c.put(p, r);
    await c.put(PAGE, new Response(then.text, { headers: { 'Content-Type': 'text/html; charset=utf-8' } })); have.add(PAGE);
    /* out go the older versions of the same files, then the oldest of what is left over the limit */
    const all = await c.keys(), mine = new Map(todo.map(p => [p.split('?')[0], p])); let n = all.length;
    for (const q of all) { const u = new URL(q.url), p = u.pathname + u.search, now1 = mine.get(u.pathname); if (now1 ? now1 !== p : p !== PAGE && (n > KEEP_MAX || p.startsWith(PAGE + 'vendor/'))) { await c.delete(q); n--; } }
  } finally { busy = false; }
}

/* ---- a new version ---- */
async function look() {
  if (waiting || !navigator.onLine || Date.now() - lookT < LOOK_MS) return;
  lookT = Date.now(); try { newer(await served()); } catch (e) { /* asked again next time */ }
}
function newer(now) { const m = now.names.find(n => /^main\.js/.test(n)); if (m && m !== MAIN) { waiting = m; putOn(); } }
/* only over a home screen with nothing open on it, and once a version, so it can never load again and again */
function putOn() {
  const why = waiting || (cut && navigator.onLine ? 'sign in' : ''); if (!why || !G.homeUp() || $('home').classList.contains('wait') || document.querySelector('.veil.on,#rtgauthScrim:not([hidden])')) return;
  if (G.auth() && G.store.pending()) return;   // a day may be on its way to the account: next launch, then
  try { if (sessionStorage.getItem('rtc_put') === why) return; sessionStorage.setItem('rtc_put', why); sessionStorage.removeItem('rtc_home'); } catch (e) { return; }
  location.reload();
}

/* ---- offline ---- */
const off = () => !navigator.onLine || cut;
function owned() { try { return !!JSON.parse(localStorage.getItem('rtc_course_v1')).uid; } catch (e) { return false; } }
function set(el, t) { if (el && el.textContent !== t) el.textContent = t; }
function words() {
  $('signIn').disabled = off(); if (!off()) return;
  set($('hAcct'), 'Offline'); set($('signIn'), 'Sign in needs internet');
  set($('acct'), navigator.onLine ? 'You are back online. Go to the home screen to sign in.' : 'You are offline. Your course is saved on this device.' + (owned() && G.store.pending() ? ' It goes to your account when you are back.' : ''));
  const s = $('resSave'); if (s && owned() && /Sign in to keep/.test(s.textContent)) s.textContent = 'Saved on this device. It will send when you are back online.';
}
/* offline, the name on the home screen opens You, which says why there is no sign in */
function noSign(e) { if (off() && e.target.closest && e.target.closest('#homeSign')) { e.stopPropagation(); const y = document.querySelector('#home [data-tab=you]'); if (y) y.click(); } }
function turned() {
  G.paint(); words(); putOn();
  if (navigator.onLine && !cut && G.auth() && G.store.pending()) G.resync(true);
  if (navigator.onLine && sw) later();
}
