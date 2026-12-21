/* RUN THE FLOOR'S SERVICE WORKER (Career as an app, batch 6).

   It makes the installed game open like an app and open with no signal. Its
   scope is hoops/ and nothing else: it is served from hoops/ and registered
   with scope './', and every request outside hoops/ (the rest of the site,
   the board, fonts, ads, any other origin) passes straight through, untouched
   and uncached.

   Three kinds of request inside hoops/:
     the page            NETWORK FIRST. A deploy reaches the player on the
                         next load. The cached copy is only the offline
                         fallback.
     a versioned file    CACHE FIRST, keyed by the WHOLE URL, ?v= included.
     (anything with ?v=) A bump is a new URL, so it is fetched fresh, and the
                         old version is dropped from the cache when the new one
                         lands. A stale versioned script can never be served
                         for a new ?v=, because it is not the same key.
     anything else       NETWORK FIRST, the cache only when offline.

   It never shows anything, never prompts to install and never opens a guide.
   CACHE names the store; bump it only to throw everything away on purpose. */
const CACHE = 'rtf-app-v1';
const SCOPE = new URL('./', self.location).pathname; /* "/hoops/" */
const SHELL = './';

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    try { await c.add(new Request(SHELL, { cache: 'reload' })); } catch (_) { /* offline at install: the first online load fills it */ }
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k.indexOf('rtf-app-') === 0 && k !== CACHE).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

function inScope(url) {
  return url.origin === self.location.origin && url.pathname.indexOf(SCOPE) === 0;
}
/* the page itself: hoops/, hoops/index.html, with any query */
function isPage(req, url) {
  return req.mode === 'navigate' || url.pathname === SCOPE || url.pathname === SCOPE + 'index.html';
}
async function networkFirst(req, key) {
  const c = await caches.open(CACHE);
  try {
    const res = await fetch(req);
    if (res && res.ok && res.type === 'basic') c.put(key || req, res.clone());
    return res;
  } catch (err) {
    const hit = await c.match(key || req);
    if (hit) return hit;
    throw err;
  }
}
async function versioned(req, url) {
  const c = await caches.open(CACHE);
  const hit = await c.match(req);
  if (hit) return hit;
  const res = await fetch(req);
  if (res && res.ok && res.type === 'basic') {
    await c.put(req, res.clone());
    /* keep one version of a file: drop the same path at any other ?v= */
    const all = await c.keys();
    await Promise.all(all.filter((r) => { const u = new URL(r.url); return u.pathname === url.pathname && r.url !== req.url; }).map((r) => c.delete(r)));
  }
  return res;
}

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  let url;
  try { url = new URL(req.url); } catch (_) { return; }
  if (!inScope(url)) return; /* not ours: the browser handles it as if we were not here */
  if (url.pathname === SCOPE + 'sw.js') return;
  if (isPage(req, url)) { e.respondWith(networkFirst(req, SHELL)); return; }
  if (url.searchParams.has('v')) { e.respondWith(versioned(req, url)); return; }
  e.respondWith(networkFirst(req));
});
