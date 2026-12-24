/* Run The Course: what the installed app keeps (installed.js) and answers with (sw.js), on a stand-in for the browser with its waits cut
 * short. The rule under test: a page is never kept, or opened, without its scripts. check-installed.mjs plays the real thing in Chromium. */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const file = p => fs.readFileSync(new URL('../' + p, import.meta.url), 'utf8'), AT = 'https://a.test', real = globalThis.setTimeout, tick = ms => new Promise(f => real(f, ms));
const key = q => { const u = new URL(q.url || q, AT + '/course/'); return u.pathname + u.search; };
class Shelf {
  constructor(o = {}) { this.m = new Map(Object.entries(o)); }
  async match(q) { const t = this.m.get(key(q)); return t === undefined ? undefined : new Response(t); }
  async put(q, r) { this.m.set(key(q), await r.text()); }
  async delete(q) { return this.m.delete(key(q)); }
  async keys() { return [...this.m.keys()].map(k => ({ url: AT + k })); }
}
const PLAYED = 'main.js?v=' + 2;   // (put together, so that scripts/rebump.mjs does not take it for a version to move)
const LIB = h => 'vendor/three-core-' + h + '.js', page = (v, h) => `<link rel="modulepreload" href="${LIB(h)}"><script type="module" src="main.js?v=${v}"></script>`;
/* what a phone holds from version 1, whole */
const OLD = () => ({ '/course/': page(1, 'AAAAAAA1'), '/course/main.js?v=1': 'one', ['/course/' + LIB('AAAAAAA1')]: 'lib one', '/course/models/a.glb': 'model one' });
const NEW = () => ({ '/course/': page(2, 'BBBBBBB2'), '/course/main.js?v=2': "import './part.js?v=2'", '/course/part.js?v=2': 'part', ['/course/' + LIB('BBBBBBB2')]: 'lib two', '/course/models/a.glb': 'model two' });

/* version 2 is being played. `net` answers for the server (a text, or a status), and may change it as it is asked */
let runs = 0;
async function phone(shelf, net, done) {
  const none = () => {}, el = { hidden: true, textContent: '', getAttribute: () => PLAYED, classList: { contains: () => false } }, asked = [];
  const worker = { postMessage: (m, [port]) => port.postMessage('rtc-app-1') }, reg = { active: worker };
  const over = {
    location: new URL(AT + '/course/'), addEventListener: none, sessionStorage: { getItem: () => null, setItem: none, removeItem: none },
    document: { hidden: false, getElementById: () => el, querySelector: () => el, addEventListener: none }, MutationObserver: class { observe() {} },
    navigator: { onLine: true, serviceWorker: { register: async () => reg, ready: Promise.resolve(reg), addEventListener: none } }, window: { supabase: {} }, caches: { open: async () => shelf },
    PerformanceObserver: class { constructor(f) { this.f = f; } observe() { this.f({ getEntries: () => [PLAYED, LIB('BBBBBBB2'), 'models/a.glb'].map(p => ({ name: AT + '/course/' + p })) }); } },
    fetch: async p => { p = key(p); asked.push(p); const b = net(p, asked), r = new Response(typeof b === 'string' ? b : '', { status: typeof b === 'string' ? 200 : b || 404 }); Object.defineProperty(r, 'type', { value: 'basic' }); r.clone = () => new Response(typeof b === 'string' ? b : ''); return r; },
    MessageChannel: class { constructor() { this.port1 = {}; this.port2 = { postMessage: d => real(() => this.port1.onmessage({ data: d }), 0) }; } },   // (Node's own keeps the test from ending)
    setTimeout: (f, ms) => { const t = real(f, ms >= 120000 ? 1e6 : ms / 200); t.unref(); return t; },
  };
  const was = new Map(Object.keys(over).map(k => [k, Object.getOwnPropertyDescriptor(globalThis, k)])), first = globalThis.setInterval; let poll = 0;
  for (const k in over) Object.defineProperty(globalThis, k, { value: over[k], configurable: true, writable: true });
  globalThis.setInterval = f => (poll = first(f, 5));
  try {
    const m = await import('../installed.js?run=' + ++runs);
    m.start({ playing: () => true, homeUp: () => false, say: none, paint: none, auth: () => null, store: { pending: () => 0 } });
    for (let i = 0; i < 300 && !done(asked); i++) await tick(10);
  } finally { clearInterval(poll); await tick(60); globalThis.setInterval = first; for (const [k, d] of was) if (d) Object.defineProperty(globalThis, k, d); else delete globalThis[k]; }
  return asked;
}
const whole = (shelf, o) => { for (const [k, t] of Object.entries(o)) assert.equal(shelf.m.get(k), t, k); };

test('a new version is kept whole, and the old one goes', async () => {
  const c = new Shelf(OLD()), now = NEW(); await phone(c, p => now[p], () => c.m.get('/course/') === now['/course/']);
  whole(c, now); assert.deepEqual([...c.m.keys()].sort(), Object.keys(now).sort());
});
test('a page is not kept while a script of it is missing, and is once it comes', async () => {
  for (const gone of ['/course/' + LIB('BBBBBBB2'), '/course/part.js?v=2']) {
    const c = new Shelf(OLD()), now = NEW(); let tries = 0;
    await phone(c, p => { if (p === gone && ++tries < 3) { whole(c, OLD()); return 404; } return now[p]; }, () => c.m.get('/course/') === now['/course/']);
    assert.equal(tries, 3); whole(c, now);
  }
});
test('a server error is asked again', async () => {
  const c = new Shelf(OLD()), now = NEW(); let n = 0; await phone(c, p => p === '/course/models/a.glb' && !n++ ? 503 : now[p], () => c.m.get('/course/') === now['/course/']);
  whole(c, now);
});
test('a deploy that lands half way leaves the version before it whole', async () => {
  const c = new Shelf(OLD()), now = NEW(); let pages = 0;
  await phone(c, p => p === '/course/' && ++pages > 1 ? page(3, 'CCCCCCC3') : now[p], () => pages >= 3);
  assert.ok(pages >= 3); whole(c, OLD());
});
test('every script a script names is there to be kept', () => {
  const re = /(?:\bfrom\s*|\bimport\s*\(?\s*)['"]\.\/([\w/.-]+\.js(?:\?v=\w+)?)['"]/g; assert.ok(file('installed.js').includes(String(re)), 'this is not the rule installed.js has');
  let n = 0; for (const f of fs.readdirSync(new URL('../', import.meta.url)).filter(f => f.endsWith('.js'))) for (const m of file(f).matchAll(re)) { n++; assert.ok(fs.existsSync(new URL('../' + m[1].split('?')[0], import.meta.url)), f + ' names ' + m[1]); }
  assert.ok(n > 20);
});
test('the kept page runs with its own library when the server has only the next one', async () => {
  const c = new Shelf(OLD()), on = {}, sent = [];
  vm.runInNewContext(file('sw.js'), { URL, Promise, setTimeout, caches: { open: async () => c, keys: async () => ['rtc-app-1'] }, fetch: async q => { sent.push(key(q)); return new Response('', { status: 404 }); }, self: { location: new URL(AT + '/course/sw.js'), addEventListener: (k, f) => { on[k] = f; } } });
  let r = null; on.fetch({ request: { url: AT + '/course/' + LIB('AAAAAAA1'), method: 'GET', mode: 'cors', cache: 'default' }, respondWith: p => { r = p; } });
  assert.equal(await (await r).text(), 'lib one'); assert.equal(sent.length, 0);
});
