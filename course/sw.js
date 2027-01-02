/* Run The Course: the service worker. It lets the installed game open with no network. README.md, "Installed on a phone", says how it
 * works, how to change it and how to turn it off.
 *
 * THE OFF SWITCH: set VERSION to 0 and deploy. The worker then deletes its caches and removes itself. NEVER delete this file instead: a
 * phone that asks for it and finds nothing keeps the worker it has.
 *
 * It only ever answers from the cache. What is IN the cache is put there by the page (installed.js), a whole version at a time.
 *   a file with its version in its address   (or a hash in its name: vendor/) the cache by its exact address, else the network. A new version is another address
 *   the page, and a file with no version     the network first. The cache when there is none, when it is slow, or when the server is down
 *   /api/, any other site, not a GET, or a request marked no-store: never touched. */
const VERSION = 1;   // a new number throws every cache away. 0 is off
const OURS = 'rtc-app-', CACHE = OURS + VERSION;
const SCOPE = new URL('./', self.location).pathname, SLOW_MS = 4000, ANY = { ignoreVary: true };

self.addEventListener('install', () => { self.skipWaiting(); });   // safe in an open game: every script in it is asked for by exact version
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith(OURS) && (!VERSION || k !== CACHE)) await caches.delete(k);
  if (VERSION) await self.clients.claim(); else await self.registration.unregister();
})()));

/* the page asks whether it may keep files, and where. A worker that is off says no, and goes (a page that registers it again while it is
   leaving would otherwise hold on to it) */
self.addEventListener('message', e => { if (e.data !== 'cache?' || !e.ports[0]) return; e.ports[0].postMessage(VERSION ? CACHE : ''); if (!VERSION) e.waitUntil(self.registration.unregister()); });

const fixed = u => u.searchParams.has('v') || (u.pathname.startsWith(SCOPE + 'vendor/') && /-[A-Z0-9]{8}\.js$/.test(u.pathname)) || /\/assets\/vendor\/[^/]*\d+\.\d+\.\d+\//.test(u.pathname);
async function kept(q) { return (await (await caches.open(CACHE)).match(q, ANY)) || fetch(q); }
async function fresh(q, key) {
  const hit = await (await caches.open(CACHE)).match(key, ANY);
  if (!hit) return fetch(q);
  const net = fetch(q).then(async r => { if (r.status >= 500) return hit; if (r.ok) await r.clone().arrayBuffer(); return r; }).catch(() => hit);   // all of it, not only its first byte
  return Promise.race([net, new Promise(f => setTimeout(() => f(hit), SLOW_MS))]);
}
if (VERSION) self.addEventListener('fetch', e => {
  const q = e.request, u = new URL(q.url);
  if (q.method !== 'GET' || u.origin !== self.location.origin || u.pathname.startsWith('/api/') || q.cache === 'no-store') return;
  if (q.mode === 'navigate') { if (u.pathname === SCOPE || u.pathname === SCOPE + 'index.html') e.respondWith(fresh(q, SCOPE)); return; }
  e.respondWith(fixed(u) ? kept(q) : fresh(q, q));
});
