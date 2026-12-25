/* The court's man, off the court: the rooms, the front page and the Locker.
 *
 *   node hoops/check-roomman.mjs             the claims below
 *   node hoops/check-roomman.mjs --update    record the drawings, after the owner
 *                                            has seen what changed
 *
 * check-sprite holds the old rig in baller.js and check-courtman the men on the
 * floor. This holds roomman.js, which every other screen draws:
 *   1. every pose and every idle, on every build and from 6'0" to 7'8", is on his
 *      picture whole, hard edged, with the dark line round him, in few colours
 *   2. his feet are on the row the old man's were, and hand() is where his hand is
 *   3. NOTHING IN THE LOCKER IS LOST: every piece in the catalogue changes him,
 *      every colour it is given is drawn, and no two in a slot are the same picture
 *   4. a real man is nobody: no face, no hair, nothing he bought, in a suit or not
 *   5. the paint worker's man is the page's, pixel for pixel
 *   6. the seam: baller.js hands him to every way there is of asking for a man, and
 *      without roomman.js it is still the old rig
 *   7. the drawings are the ones the owner has seen
 */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
const HERE = path.dirname(fileURLToPath(import.meta.url)), require = createRequire(import.meta.url);
const B = require('./baller.js'), M = require('./courtman.js'), R = require('./roomman.js'), CAT = require('./catalog.js'), I = require('./idles.js');
let passed = 0; const failures = [];
const ok = (c, m) => { if (c) passed++; else { failures.push(m); console.log('  FAIL: ' + m); } };
const section = (t) => console.log('\n' + t + '\n' + '-'.repeat(t.length));
const px = (g) => new Uint32Array(g.d.buffer, g.d.byteOffset, g.w * g.h);
const hash = (g) => { let h = 2166136261 >>> 0; for (const v of px(g)) for (const s of [0, 8, 16]) h = Math.imul(h ^ ((v >>> s) & 255), 16777619) >>> 0; return h.toString(16); };
const INK = M.pack([18, 12, 26]), UNI = { c1: '#1d428a', c2: '#ffc72c', num: 23 };
const LOOK = { skin: 4, hair: 'fade', hc: 0, beard: 'stubble', build: 'standard' };
const IDLES = CAT.ITEMS.filter((i) => i.slot === 'idle').map((i) => [i.id, I.def(i.id)]).filter((q) => q[1]);
const NAMED = ['stand', 'suit', 'cap', 'up', 'trophy', 'ball', 'shake0', 'shake1', 'shake2', 'wave0', 'wave1', 'wave2'].concat([...Array(8).keys()].map((i) => 'bounce' + i), ['walk0', 'walk1', 'walk2', 'walk3', 'cheer0', 'cheer1', 'cheer2', 'cheer3', 'sad0', 'sad1', 'sad2']);

section('1. every pose and every idle is on his picture, whole');
{
  let n = 0, soft = 0, open = 0, many = 0, thin = 0; const cut = [], still = [];
  const look = (g, what) => { n++; const d = px(g), at = (x, y) => x < 0 || y < 0 || x >= g.w || y >= g.h ? 0 : d[y * g.w + x], cols = new Set(); let c = 0, edge = 0;
    for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) { const v = at(x, y); if (!v) continue; c++; cols.add(v); if (v >>> 24 !== 255) soft++; if (!x || !y || x === g.w - 1 || y === g.h - 1) edge++; else if ((!at(x - 1, y) || !at(x + 1, y) || !at(x, y - 1) || !at(x, y + 1)) && v !== INK) open++; }
    if (edge) cut.push(`${what} (${edge})`); if (cols.size > 96) many++; if (c < 900) thin++; };
  for (const [build, ht, wt] of [['lean', 72, 160], ['standard', 79, 215], ['strong', 84, 280], ['strong', 92, 330]]) {
    const L = Object.assign({}, LOOK, { build, ht, wt });
    for (const pose of NAMED) for (const dress of ['', 'suit']) look(R.shot(L, Object.assign({ pose, dress, res: 2 }, UNI)), `${pose} ${dress} ${ht}`);
    for (const [id, d] of IDLES) d.f.forEach((fr, i) => look(R.shot(L, Object.assign({ fr, hold: d.hold, res: 2 }, UNI)), `${id}:${i} ${ht}`));
  }
  for (const [id, d] of IDLES) { const s = new Set(d.f.map((fr) => hash(R.shot(LOOK, Object.assign({ fr, hold: d.hold, res: 2 }, UNI))))); if (s.size < Math.min(2, d.f.length)) still.push(id); }
  ok(IDLES.length >= 30 && n > 1000, `${NAMED.length} poses in a kit and a suit and ${IDLES.length} idles, four men (${n} pictures)`);
  ok(!cut.length, `nobody is cut off by the edge of his picture (${cut.slice(0, 6).join(', ') || 'none'}${cut.length > 6 ? ', and ' + (cut.length - 6) + ' more' : ''})`);
  ok(!soft && !open, `every pixel is a whole one and the dark line runs all the way round him (${soft} soft, ${open} open)`);
  ok(!many && !thin, `few colours, and nobody comes out empty (${many} over 96, ${thin} empty)`);
  ok(!still.length, `every idle moves him (${still.join(', ') || 'all'})`);
  const seen = new Set(NAMED.map((pose) => hash(R.shot(LOOK, Object.assign({ pose, res: 3 }, UNI))))); ok(seen.size === NAMED.length, `no two poses are one drawing (${seen.size} of ${NAMED.length})`);
  const b = [0, 0.18, 0.37, 0.55].map((q) => hash(R.shot(LOOK, Object.assign({ breath: q, res: 3 }, UNI)))); ok(new Set(b).size >= 3 && hash(R.shot(LOOK, Object.assign({ blink: 1, res: 3 }, UNI))) !== b[0], 'he breathes a step at a time, and he blinks');
}

section('2. he stands where the old man stood');
{
  const rowOf = (rows, k) => { let lo = -1, hi = 1e9; rows.forEach((r, y) => { if (r.some(Boolean)) { lo = Math.max(lo, y + 1); hi = Math.min(hi, y); } }); return [hi / k, lo / k]; };
  const off = []; for (const ht of [72, 79, 86]) { const L = Object.assign({}, LOOK, { ht }), a = rowOf(B.paint(L, Object.assign({ res: 2 }, UNI)), 2), b = rowOf(R.rows(L, Object.assign({ res: 2 }, UNI)), 2); if (Math.abs(a[1] - b[1]) > 0.5 || Math.abs(a[0] - b[0]) > 2) off.push(`${ht}: ${a} and ${b}`); }
  ok(!off.length, `crown and sole are within two cells and half a cell of the old rig's, short, middling and tall (${off.join(' | ') || 'all'})`);
  const far = []; for (const pose of ['wave0', 'cheer1', 'shake1', 'bounce0', 'bounce2']) for (const s of [1, -1]) { const h = R.hand(pose, s, LOOK), g = px(R.shot(LOOK, Object.assign({ pose, res: 4 }, UNI))); let near = 99; for (let y = 0; y < 256; y++) for (let x = 0; x < 176; x++) if (g[y * 176 + x]) near = Math.min(near, Math.hypot(x / 4 - h[0], y / 4 - h[1])); if (near > 0.6) far.push(pose + s); }
  ok(!far.length, `hand() is on him, either hand (${far.join(', ') || 'all'})`);
  /* two men meet: one is turned to our left, and their hands are out to each other */
  const reach = ['shake0', 'shake1', 'shake2'].map((q) => [R.hand(q, 1, LOOK, -35)[0] - 23, R.hand(q, -1, LOOK, 35)[0] - 21]);
  ok(reach.every(([a, b]) => a > 10 && b < -10 && Math.abs(a + b) < 0.01), `a handshake is out to the other man, from both sides (${reach.map((q) => q.map((v) => v.toFixed(0)).join(' and ')).join(', ')} cells)`);
  const turned = ['stand', 'cheer1', 'suit'].filter((pose) => { const g = R.shot(LOOK, Object.assign({ pose, res: 3 }, UNI, { num: '' })), q = R.shot(LOOK, Object.assign({ pose, yaw: -35, res: 3 }, UNI, { num: '' })), a = px(g), b = px(q); let both = 0, one = 0; for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) { const u = !!a[y * g.w + x], v = !!b[y * g.w + g.w - 1 - x]; if (u && v) both++; else if (u || v) one++; } return one > both * 0.06; });
  ok(!turned.length, `turned to our left he stands where his picture turned over did (${turned.join(', ') || 'all'})`);
  const h = [...Array(8).keys()].map((i) => R.held('bounce' + i, B.normal(LOOK), 1)); ok(h[0].y < h[2].y - 4 && h.every((q) => q.y < q.fy && q.fy < q.gy + 0.01 && q.x > 24 && q.x < 42), `the dribble goes down from his hand to the floor, on his picture (${h.map((q) => q.y.toFixed(0)).join(' ')} to ${h[0].fy.toFixed(0)})`);
}

section('3. nothing in the Locker is lost');
{
  const WEAR = CAT.ITEMS.filter((i) => !(CAT.NOWEAR || { idle: 1 })[i.slot]), court = (it) => it.ctx === 'court';
  const START = { top: { k: 'tee', c: ['#f1f0ea', '#d8d6cc'] }, bottom: { k: 'jeans', c: ['#3d5a86'] } };
  const of = (it, c, res) => { const o = Object.assign({ res: res || 3 }, UNI), w = it && { [it.slot]: { k: it.k, c: c || it.c } }; if (it && court(it)) o.cwear = w; else if (it) { o.ctx = 'street'; o.wear = Object.assign({}, START, w); } return px(R.shot(LOOK, o)); };
  const base = { court: px(R.shot(LOOK, Object.assign({ res: 3 }, UNI))), street: px(R.shot(LOOK, Object.assign({ res: 3, ctx: 'street', wear: START }, UNI))) };
  const moved = (a, b) => { let n = 0; for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) n++; return n; };
  const pics = {}, dull = [], lost = [], bases = new Set(['st_tee_white', 'st_jeans', 'st_sneaker_white']); let cols = 0;
  for (const it of WEAR) {
    pics[it.id] = of(it);
    const n = moved(base[court(it) ? 'court' : 'street'], pics[it.id]); if (n < (it.slot === 'guard' ? 5 : 20) && !(it.free && START[it.slot]) && !bases.has(it.id)) dull.push(`${it.id} (${n})`);
    it.c.forEach((c, i) => { cols++; const q = it.c.slice(); q[i] = c.toLowerCase() === '#ff00ff' ? '#00ff00' : '#ff00ff'; if (!moved(pics[it.id], of(it, q))) lost.push(`${it.id} colour ${i + 1}`); });
  }
  ok(WEAR.length > 200, `every piece a man can wear, ${WEAR.length} of them`);
  ok(!dull.length, `every one of them shows on him (${dull.join(', ') || 'all'})`);
  ok(!lost.length, `and every colour it is given is drawn, ${cols} of them (${lost.slice(0, 8).join(', ') || 'all'}${lost.length > 8 ? ' and ' + (lost.length - 8) + ' more' : ''})`);
  const same = []; for (let i = 0; i < WEAR.length; i++) for (let j = i + 1; j < WEAR.length; j++) if (WEAR[i].slot === WEAR[j].slot && WEAR[i].ctx === WEAR[j].ctx && moved(pics[WEAR[i].id], pics[WEAR[j].id]) < 5) same.push(WEAR[i].id + ' ~ ' + WEAR[j].id);
  ok(!same.length, `no two in a slot are the same picture (${same.join(', ') || 'none'})`);
  /* the whole of a slot's shapes are shapes: the same colours, another outline */
  const flat = []; const by = {}; for (const it of WEAR) (by[it.slot + '|' + (court(it) ? 1 : 0)] = by[it.slot + '|' + (court(it) ? 1 : 0)] || new Map()).set(it.k, it);
  for (const k in by) { const L = [...by[k].values()], c = ['#c8352e', '#f1f0ea', '#16181f']; for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) if (moved(of(L[i], c), of(L[j], c)) < 8) flat.push(L[i].slot + ':' + L[i].k + ' ~ ' + L[j].k); }
  ok(!flat.length, `and in one colour the shapes of a slot are still told apart (${flat.join(', ') || 'all'})`);
  /* all of it at once, on the biggest and the smallest */
  const all = {}, gear = {}; for (const it of WEAR) (court(it) ? gear : all)[it.slot] = { k: it.k, c: it.c };
  let edge = 0; for (const [ht, wt] of [[92, 330], [72, 160]]) for (const pose of ['stand', 'walk1', 'cheer1']) for (const o of [{ ctx: 'street', wear: all }, { cwear: gear }]) { const g = R.shot(Object.assign({}, LOOK, { ht, wt }), Object.assign({ pose, res: 2 }, UNI, o)), d = px(g); for (let y = 0; y < g.h; y++) if (d[y * g.w] || d[y * g.w + g.w - 1]) edge++; for (let x = 0; x < g.w; x++) if (d[x] || d[(g.h - 1) * g.w + x]) edge++; }
  ok(!edge, `everything he owns at once stays on his picture (${edge} pixels on its edge)`);
}

section('4. a real man is nobody');
{
  const A = { skin: 1, hair: 'afro', hc: 6, beard: 'full', band: 'red', sleeve: 'white', shoes: 'gold' }, C = { skin: 7, hair: 'long', hc: 2, beard: 'none', shoes: 'red' }, bad = [];
  for (const pose of ['stand', 'suit', 'cap', 'cheer1', 'ball']) for (const x of [{}, { ctx: 'street', wear: { hat: { k: 'cap', c: ['#ff0000'] } } }, { cwear: { goggles: { k: 'specs', c: ['#ff0000'] } } }]) {
    const f = (l) => hash(R.shot(l, Object.assign({ pose, faceless: 1, res: 3 }, UNI, x)));
    if (f(A) !== f(C) || f(A) !== hash(R.shot(A, Object.assign({ pose, faceless: 1, res: 3 }, UNI)))) bad.push(pose + JSON.stringify(x));
  }
  ok(!bad.length, `any two looks are one man with no face, and nothing in a wardrobe goes on him (${bad.join(', ') || 'all'})`);
  const you = new Set(B.HAIRS.map((h) => hash(R.shot(Object.assign({}, LOOK, { hair: h[0] }), Object.assign({ res: 3 }, UNI))))); ok(you.size === B.HAIRS.length, `and an invented one has the hair he picked (${you.size} of ${B.HAIRS.length})`);
}

section('5. the paint worker\'s man is the page\'s');
{
  const box = { importScripts() {}, console }; box.self = box; vm.createContext(box);
  for (const f of ['baller.js', 'courtman.js', 'roomman.js']) vm.runInContext(fs.readFileSync(path.join(HERE, f), 'utf8'), box, { filename: f });
  const W = box.RTF_BALLER; ok(W && W.styled(), 'a worker that loads the three of them draws the new man');
  let off = 0, n = 0; for (const o of [{ pose: 'stand' }, { pose: 'bounce3' }, { pose: 'suit' }, { pose: 'trophy' }, { ctx: 'street', wear: { outer: { k: 'puffer', c: ['#c8352e'] } } }]) for (const res of [2, 4]) { const q = Object.assign({ res }, UNI, o), a = W._shot(LOOK, q); n++; if (hash({ w: a.w, h: a.h, d: Uint8ClampedArray.from(a.d) }) !== hash(R.shot(LOOK, q))) off++; }
  ok(n === 10 && !off, `pixel for pixel (${off} of ${n} off)`);
  const rows = W.paint(LOOK, Object.assign({ res: 2 }, UNI)), g = R.shot(LOOK, Object.assign({ res: 2 }, UNI)), d = px(g); let diff = 0; rows.forEach((r, y) => r.forEach((c, x) => { const v = d[y * g.w + x], c2 = v ? '#' + [v & 255, (v >>> 8) & 255, (v >>> 16) & 255].map((q) => (q < 16 ? '0' : '') + q.toString(16)).join('') : null; if (c !== c2) diff++; })); ok(!diff && rows.length === 128, `and paint() hands over the same man as rows of colours (${diff} off)`);
  ok(JSON.stringify(W.handAt('wave0', 1, LOOK)) === JSON.stringify(R.hand('wave0', 1, LOOK)), 'handAt() is the new man\'s hand');
}

section('6. the old rig is where it was');
{
  ok(!B.styled() && B.paint({}, {}).length === 64, 'baller.js on its own draws the old man (check-sprite holds him)');
  const page = fs.readFileSync(path.join(HERE, 'index.html'), 'utf8'), at = (f) => page.indexOf('src="' + f + '?v='); ok(at('courtman.js') > 0 && at('roomman.js') > at('courtman.js') && at('career-ui.js') > at('roomman.js') && at('scenes.js') > at('roomman.js'), 'the page loads him after the court\'s man and before anything that draws one');
}

section('7. the drawings are the ones the owner has seen');
{
  const file = path.join(HERE, 'build', 'roomman-hashes.json'), now = {}, put = (k, l, o) => { now[k] = hash(R.shot(l, Object.assign({ res: 3 }, UNI, o))); };
  for (const p of NAMED) for (const y of [35, -35]) { put(`pose|${p}|${y}`, LOOK, { pose: p, yaw: y }); put(`suit|${p}|${y}`, LOOK, { pose: p, yaw: y, dress: 'suit' }); }
  for (const p of ['stand', 'suit']) put('real|' + p, LOOK, { pose: p, faceless: 1 });
  for (const h of B.HAIRS) put('hair|' + h[0], Object.assign({}, LOOK, { hair: h[0] }), {});
  for (const [id, d] of IDLES) d.f.forEach((fr, i) => put(`${id}|${i}`, LOOK, { fr, hold: d.hold }));
  for (const it of CAT.ITEMS) if (!(CAT.NOWEAR || { idle: 1 })[it.slot]) put('wear|' + it.id, LOOK, it.ctx === 'court' ? { cwear: { [it.slot]: { k: it.k, c: it.c } } } : { ctx: 'street', wear: { [it.slot]: { k: it.k, c: it.c } } });
  if (process.argv.includes('--update')) { fs.writeFileSync(file, JSON.stringify(now, null, 0).replace(/,/g, ',\n') + '\n'); console.log('  recorded ' + Object.keys(now).length); }
  const was = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : {}, off = Object.keys(now).filter((k) => was[k] !== now[k]).concat(Object.keys(was).filter((k) => !now[k]));
  ok(Object.keys(was).length >= 500 && !off.length, `${Object.keys(now).length} drawings are the ones recorded (${off.slice(0, 5).join(', ') || 'none moved'})`);
}
console.log(`\n${passed} passed${failures.length ? ', ' + failures.length + ' FAILED' : ''}`);
for (const f of failures) console.log('  FAIL: ' + f);
process.exit(failures.length ? 1 : 0);
