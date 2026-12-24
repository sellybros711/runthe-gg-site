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
