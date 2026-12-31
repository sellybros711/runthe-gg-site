/* RunTheTour service worker.
   Goal: kill the stale-cache problem (no more manual ?v= after every deploy) WITHOUT ever trapping a
   player on a bad version. Strategy:
     - Navigations / HTML  -> NETWORK-FIRST: always try the network so a new deploy lands immediately;
                              fall back to the cached copy only when offline.
     - Same-origin static  -> CACHE-FIRST with background refresh (icons, avatars, manifest).
     - Cross-origin        -> PASS-THROUGH (fonts, Supabase, AdSense, GA, flagcdn keep their own
                              caching/CORS; the SW never intercepts them).
   skipWaiting + clients.claim mean a newly-deployed SW takes over on the next load. Bump CACHE to
   force-invalidate everything on a breaking change. */
const CACHE = 'runtour-v8';   // v8: the new mark, so a cached icon is not served the old shield (CS430: network-first HTML)
// How long a returning player waits for a fresh download before we hand them the cached page. The whole
// game is one file, so on a mid-tier phone the gzipped body alone takes ~2s - at the old 2500ms the
// network still won and nobody ever got the fast path. 1200ms means a decent connection is still served
// fresh (desktop lands in ~200ms) while a slow one opens instantly and picks the new build up next load.
const HTML_WAIT_MS = 1200;
// The Pro Tour playtest only (?playtest=1, golf/play): always the page from the network, the kept one only when offline. A tester
// was handed round one's page, whole and working, on a link to round three, because the page took longer than HTML_WAIT_MS.
const PLAY_TEST = /[?&]playtest=1(&|$|#)/;

let replaced = false;   // this worker took over from an older one (not a first visit)
self.addEventListener('install', () => { replaced = !!self.registration.active; self.skipWaiting(); });

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)));
    await self.clients.claim();
    // A tab open on the playtest may have been handed the old page by the old worker: this one loads it again, once. Nobody else's
    // tab is touched.
    if (replaced) (await self.clients.matchAll({ type: 'window' })).forEach(c => { if (PLAY_TEST.test(c.url)) c.navigate(c.url).catch(() => {}); });
  })());
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  let url;
  try { url = new URL(req.url); } catch (_) { return; }
  if (url.origin !== self.location.origin) return;   // never touch cross-origin

  if (/\/play\/build\.json$/.test(url.pathname)) return;   // the playtest's version file is never kept
  // the playtest's own files: asked for every time, and the kept copy only when offline
  if (/\/golf\/play\//.test(url.pathname)) { e.respondWith((async () => { const c = await caches.open(CACHE); try { const r = await fetch(req.url, { cache: 'no-cache' }); if (r && r.ok) c.put(req, r.clone()); return r; } catch (_) { return (await c.match(req)) || Response.error(); } })()); return; }

  const isHTML = req.mode === 'navigate' || (req.headers.get('accept') || '').includes('text/html');

  if (isHTML && PLAY_TEST.test(url.search)) { e.respondWith(fetch(req).catch(async () => (await caches.match('./index.html')) || Response.error())); return; }
  if (isHTML) {
    // CS430: network-first WITH a fast cache fallback. A healthy network still wins (fresh deploys land
    // immediately), but if the network is slow/flaky we serve the cached copy after a short timeout so the
    // game opens fast instead of waiting on the full ~2MB download. The background fetch keeps updating the
    // cache for next time. Single cache entry ('./index.html') so any navigation URL (?h2h=, ?ref=…) hits it.
    e.respondWith((async () => {
      const cache = await caches.open(CACHE);
      const cached = await cache.match('./index.html');
      // fetch() resolves on RESPONSE HEADERS, not the body. The page is one ~3.8MB file (~1MB gzipped),
      // so on a slow connection the headers land in ~150ms, the race below picks "network" every time,
      // and the browser then sits for seconds streaming the body while a perfectly good cached copy is
      // right there - i.e. the fallback below could only ever fire if the SERVER was slow to answer, not
      // if the download was slow, which is the case that actually hurts. So read the body here: netP now
      // genuinely means "the whole page has arrived", and the timeout means what it says.
      const netP = fetch(req).then(async res => {
        if (!res || !res.ok) return res || null;
        const buf = await res.arrayBuffer();
        // Only carry content-type across: the original headers describe the COMPRESSED transfer
        // (content-encoding/content-length), and buf is already decoded.
        const h = new Headers();
        const ct = res.headers.get('content-type'); if (ct) h.set('content-type', ct);
        const init = { status: res.status, statusText: res.statusText, headers: h };
        cache.put('./index.html', new Response(buf, init));
        return new Response(buf, init);
      }).catch(() => null);
      if (!cached) return (await netP) || Response.error();   // first-ever load: nothing cached → must wait for network
      const winner = await Promise.race([ netP, new Promise(r => setTimeout(() => r('__slow'), HTML_WAIT_MS)) ]);
      if (winner && winner !== '__slow') return winner;       // whole page arrived in time → fresh
      return cached;                                          // slow download → cached now; netP still refreshes the cache
    })());
    return;
  }

  // the sounds of a ball (golfsound.js): the version is in the address, so one kept is right for good and is never asked for again.
  // The copy is taken before the page starts reading the answer. After, there is nothing left to copy.
  if (/\/sounds\/[^/]+\.mp3$/.test(url.pathname)) {
    e.respondWith((async () => {
      const cached = await caches.match(req); if (cached) return cached;
      const res = await fetch(req).catch(() => null); if (!res) return Response.error();
      if (res.status === 200) { const copy = res.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(req, copy)).catch(() => {})); }
      return res;
    })());
    return;
  }

  // same-origin static assets: serve cached fast, refresh in the background.
  e.respondWith((async () => {
    const cached = await caches.match(req);
    const net = fetch(req).then(res => {
      if (res && res.ok) { caches.open(CACHE).then(c => c.put(req, res.clone())); }
      return res;
    }).catch(() => null);
    return cached || (await net) || Response.error();
  })());
});
