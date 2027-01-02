/* What the start is made of: the pub's own cut of the 3D library (`three.min.js`), and the two halves of the page (`main.js`, `play.js`). */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const DIR = new URL('../', import.meta.url), files = fs.readdirSync(DIR).filter(f => f.endsWith('.js') && f !== 'three.min.js'), src = (f) => fs.readFileSync(new URL(f, DIR), 'utf8');

test('every part of three.js the pub names is in its cut (run bar/test/cut-three.mjs if not)', async () => {
  const T = await import('../three.min.js'), missing = [];
  let n = 0; for (const f of files) for (const m of src(f).matchAll(/\bTHREE\.([A-Za-z0-9_]+)/g)) { n++; if (T[m[1]] === undefined) missing.push(f + ': ' + m[1]); }
  assert.ok(n > 400, 'found too few names: ' + n); assert.deepEqual([...new Set(missing)], []);
});

test('one copy of three.js, asked for by one name: two would not know each other\'s meshes', () => {
  const asked = new Set(); let n = 0;
  for (const f of files) for (const m of src(f).matchAll(/from '([^']*three[^']*)'/g)) { n++; asked.add(m[1]); }
  assert.ok(n > 10); assert.equal(asked.size, 1, [...asked].join(' and ')); assert.match([...asked][0], /^\.\/three\.min\.js\?v=\d+$/);
  assert.ok(!/three-0\./.test(src('index.html')));
});

/* main.js holds the night's half as `play` and calls it by name: a name play.js does not hand back is a dead button on one path and nothing on the rest */
test('everything main.js asks of play.js is handed back by it', () => {
  const asked = new Set([...src('main.js').matchAll(/\bplay\.([a-zA-Z]+)/g)].map(m => m[1]).filter(k => k !== 'js')), out = src('play.js'), back = out.slice(out.lastIndexOf('\nreturn {'));
  assert.ok(asked.size > 15); for (const k of asked) assert.ok(new RegExp('\\b' + k + '\\b\\s*[,:(]|\\b' + k + '\\b\\s*\\n?\\}').test(back), 'play.' + k + ' is not handed back');
  const lent = new Set([...out.matchAll(/\bhub\.([a-zA-Z_]+)/g)].map(m => m[1])), m = src('main.js'), hub = m.slice(m.indexOf('const hub = {'), m.indexOf('const backToIt'));
  assert.ok(lent.size > 5); for (const k of lent) assert.ok(new RegExp('\\b' + k + '\\b').test(hub), 'hub.' + k + ' is not lent');
});

/* a browser may remember for good that an address failed, so what comes late comes through late.js, and so does whatever only a late file needs */
test('a late file is asked for through late.js, by one version, and never by an import line', () => {
  const late = new Set(), vs = new Map(); for (const f of files) { for (const m of src(f).matchAll(/\blate\('\.\/([a-z0-9]+\.js)\?v=(\d+)'\)/g)) late.add(m[1]); for (const m of src(f).matchAll(/'\.\/([a-z0-9.]+\.js)\?v=(\d+)'/g)) { if (!vs.has(m[1])) vs.set(m[1], new Set()); vs.get(m[1]).add(m[2]); } }
  for (const f of ['play.js', 'pieces2.js', 'art2.js', 'pov.js', 'liquid.js', 'ready.js', 'snap.js', 'staff.js', 'acts.js', 'book.js', 'piece.js', 'gift.js', 'wardrobe.js', 'living.js', 'cast.js', 'guide.js', 'touch.js', 'rail.js', 'menu.js', 'lab.js', 'labpage.js', 'lantern.js', 'recipes.js', 'maker.js', 'lore.js']) assert.ok(late.has(f), f + ' does not come through late.js');
  for (const [f, v] of vs) assert.equal(v.size, 1, f + ' is asked for at ' + [...v].join(' and '));
  /* what the page has from the start: main.js and all it imports */
  const start = new Set(), walk = (f) => { if (start.has(f)) return; start.add(f); if (f !== 'three.min.js') for (const m of src(f).matchAll(/^import [^;]*? from '\.\/([a-z0-9.]+\.js)\?/gm)) walk(m[1]); }; walk('main.js');
  for (const f of late) assert.ok(!start.has(f), f + ' comes late and is in the start too');
  for (const f of files) { if (f !== 'late.js') assert.ok(!/\bimport\(/.test(src(f).replace(/\/\*[\s\S]*?\*\//g, '')), f + ' has an import() that is never tried again'); if (start.has(f)) continue; for (const m of src(f).matchAll(/^import [^;]*? from '\.\/([a-z0-9.]+\.js)\?/gm)) assert.ok(start.has(m[1]), f + ' imports ' + m[1] + ', which is late: use late()'); }
});

test('a late file that fails is tried again by another address, and is one module for everyone who asks', async () => {
  const { late } = await import('../late.js'), was = console.warn, wait = globalThis.setTimeout; let said = 0; console.warn = () => { said++; }; const waits = []; globalThis.setTimeout = (f, ms) => { waits.push(ms); return wait(f, 0); };
  try { const file = new URL('./tmp-late.mjs', import.meta.url); fs.rmSync(file, { force: true });
    const a = late('./test/tmp-late.mjs?v=1'), b = late('./test/tmp-late.mjs?v=1'); assert.equal(a, b); await new Promise(ok => wait(ok, 60)); assert.ok(said > 0, 'the first try did not fail');
    fs.writeFileSync(file, 'export const by = import.meta.url;\n'); const m = await a; fs.rmSync(file, { force: true }); assert.match(m.by, /&try=\d+$/); assert.ok(waits[0] <= 300 && waits[1] >= 1000, 'a blip is not tried again at once, or a network that is down is hammered: ' + waits.slice(0, 3)); assert.equal(await late('./test/tmp-late.mjs?v=1'), m); } finally { console.warn = was; globalThis.setTimeout = wait; }
});
