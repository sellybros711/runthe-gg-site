/* Run The Pub: the cast (cast.js). Everybody is there, whole, and nobody is anybody else. The poses reach the rig, loop, and ease in.
 *
 *   node --test bar/test/cast.test.mjs */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { CONFIG } from '../config.js';

const src = (f) => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8'), at = (f, n) => '../' + src(f).match(new RegExp(n.replace(/\./g, '\\.') + '\\?v=\\d+'))[0];
/* room.js paints a texture as it loads. Nothing here looks at one, so a canvas that takes any call will do */
const nothing = () => pen, pen = new Proxy({}, { get: (o, k) => (k in o ? o[k] : /ImageData$/.test(String(k)) ? (a, b, c, d) => ({ data: new Uint8ClampedArray((c || a || 1) * (d || b || 1) * 4) }) : /Gradient$/.test(String(k)) ? () => ({ addColorStop() {} }) : nothing), set: () => true });
globalThis.document = { createElement: () => ({ width: 1, height: 1, getContext: () => pen }) };
/* by the names the page asks for them, so there is one of each */
const C = await import(at('snap.js', 'cast.js')), { createPeople, POSES } = await import(at('cast.js', 'people.js')), THREE = await import(at('cast.js', 'three.min.js'));
const WHO = ['bullseye', 'agnes', 'coby', 'bram', 'pipwren', 'eddie', 'goldie', 'pillow', 'bea', 'quentin', 'joan', 'lucien', 'tessmilo', 'alfreg', 'roxy', 'wendy', 'dev', 'inky', 'tilt', 'gus', 'viv', 'len', 'mabel', 'newface', 'jordan', 'ellie'];
const DO = ['throw', 'cue', 'carry', 'plate', 'nap', 'read', 'cheer', 'groan', 'sing', 'point', 'pinball', 'sweep', 'wipe', 'stack'];
const stage = () => { const g = new THREE.Group(), folk = createPeople(THREE, g, { W: x => x, Zof: y => y, MAXF: 8, near: 1 }), cast = C.createCast(g); return { g, folk, cast, put: (...a) => folk.put(...a, 0.05) }; };

test('every member of the cast is there with a whole look, a prop, a picture and a name', () => {
  assert.deepEqual([...C.CAST_IDS].sort(), [...WHO].sort());
  for (const id of WHO) {
    const c = C.castOf(id); assert.equal(c.id, id); assert.ok(c.name.length > 2, id);
    for (const p of c.people) { assert.ok(p.look > 0, id); for (const k of ['skin', 'hair', 'hairColor', 'outfit', 'shirt', 'pants']) assert.equal(typeof p.wear[k], 'number', id + ' has no ' + k); assert.ok(['slim', 'medium', 'broad', 'heavy'].includes(p.wear.body) && p.wear.known, id); assert.ok(!(p.wear.outfit >= 14 && p.wear.outfit <= 20) && p.wear.outfit < 32, id + ' wears a top that is not a guest\'s'); }
    assert.equal(c.look, c.people[0].look); assert.equal(c.wear, c.people[0].wear);
    c.props.forEach((_, k) => { const b = c.build(k); assert.ok(b.n > 60 && b.n < 9000, id + ': ' + b.n + ' points'); assert.ok(b.P.subarray(0, b.n * 3).every(Number.isFinite), id); });
    assert.match(c.icon, /^<svg viewBox="0 0 24 24".*<\/svg>$/); assert.ok(!/undefined|NaN/.test(c.icon), id);
  }
  for (const id of ['', 'nobody', 'constructor', 'toString', undefined, null]) assert.equal(C.castOf(id), null);
  assert.deepEqual(['pipwren', 'tessmilo', 'alfreg'].map(id => C.castOf(id).people.length), [2, 2, 2]); assert.equal(C.castOf('bea').people.length, 5);
});

test('no two of them look alike, or like a regular', () => {
  const all = WHO.flatMap(id => C.castOf(id).people.map((p, i) => [id + i, p])), pair = (w) => w.hair + ':' + w.hairColor + ':' + w.outfit + ':' + w.shirt;
  assert.equal(new Set(all.map(([, p]) => p.look)).size, all.length); assert.equal(new Set(all.map(([, p]) => pair(p.wear))).size, all.length); assert.equal(new Set(all.map(([, p]) => p.wear.shirt)).size, all.length, 'two of them in one colour of top');
  const theirs = Object.values(CONFIG.regulars.list).map(r => r.wear.shirt); for (const [id, p] of all) assert.ok(!theirs.includes(p.wear.shirt), id + ' is dressed as a regular');
  assert.equal(new Set(WHO.map(id => C.castOf(id).icon)).size, WHO.length);
});

test('the three looks the owner fixed', () => {
  const [coby, ellie, jordan] = ['coby', 'ellie', 'jordan'].map(id => C.castOf(id).wear), rgb = (h) => [h >> 16, (h >> 8) & 255, h & 255];
  assert.equal(coby.hair, 33); { const [r, g, b] = rgb(coby.hairColor); assert.ok(r > g && g > b && r < 160, 'brown'); }
  { const [r, g, b] = rgb(ellie.hairColor); assert.ok(r > 220 && g > 180 && b < 140 && ellie.known.her, 'a blonde girl'); }
  assert.ok(jordan.hair === 34 && jordan.known.beard === 0 && jordan.known.specs === 0, 'short hair, beard and glasses');
});

test('every pose is known to the rig, moves the body, loops without a jump, and a drunk can do it', () => {
  assert.deepEqual([...C.POSE_NAMES].sort(), [...DO].sort()); for (const n of DO) assert.equal(typeof POSES[n], 'function', n); assert.equal(typeof POSES.$, 'function');
  for (const pose of DO) for (const drunk of [0, 0.9]) {
    const { folk, cast, put } = stage(), hand = (t, o) => { folk.begin(); cast.begin(); const r = cast.posed(put, 'a', 0, 0, 0, pose === 'nap' || pose === 'read' ? 'sit' : 'stand', t, 0, 5000, o), h = [...r.hand.toArray(), ...r.handL.toArray()]; folk.end(); cast.end(); return h; }, far = (a, b) => Math.max(...a.map((v, i) => Math.abs(v - b[i])));
    const plain = hand(0, { drunk }); let was = plain, top = 0; for (let t = 1 / 60; t < 12; t += 1 / 60) { const h = hand(t, { pose, drunk }); assert.ok(h.every(Number.isFinite), pose); top = Math.max(top, far(h, was)); was = h; }
    assert.ok(top < 0.16, pose + ' jumps ' + top.toFixed(3) + ' m in a frame'); assert.ok(far(was, plain) > 0.03, pose + ' does nothing');
    /* and out of it again, gently, to where they were */
    let slip = 0; for (let t = 12; t < 13; t += 1 / 60) { const h = hand(t, { drunk }); slip = Math.max(slip, far(h, was)); was = h; } assert.ok(slip < 0.16, pose + ' lets go with a jump of ' + slip.toFixed(3)); assert.equal(cast.calls(), 0, pose + ' leaves something behind');
  }
});

test('a pose nobody knows is the everyday one, and the old poses are as they were', () => {
  const run = (mode, o) => { const { folk, put } = stage(); folk.begin(); const r = put('a', 0, 0, 0, mode, 2, 0, 5000, o); return r.hand.toArray().map(v => +v.toFixed(5)); };
  assert.deepEqual(run('stand', { pose: 'juggle' }), run('stand', {}));
  for (const m of ['cheer', 'carry', 'sit', 'pour', 'head-down']) assert.notDeepEqual(run(m, {}), run('stand', {}), m);
});

test('a person costs what a person costs, and one or two calls for what they carry', () => {
  for (const id of WHO) {
    const { folk, cast, put } = stage(), c = C.castOf(id); folk.begin(); cast.begin();
    c.people.forEach((_, i) => assert.ok(cast.put(put, id, i, 'k' + i, i * 0.6, 0, 0, 'stand', 1, 0, {}), id)); folk.end(); cast.end();
    assert.ok(folk.stats().calls <= 10, id + ': ' + folk.stats().calls); assert.ok(cast.calls() <= Math.max(2, id === 'bea' ? 5 : 0), id + ' carries ' + cast.calls() + ' calls');
    cast.begin(); assert.equal(cast.calls(), 0);
  }
  const { cast, put, folk } = stage(); folk.begin(); cast.begin(); assert.equal(cast.put(put, 'nobody', 0, 'k', 0, 0, 0, 'stand', 0, 0, {}), null); assert.equal(cast.put(put, 'coby', 3, 'k', 0, 0, 0, 'stand', 0, 0, {}), null);
});

test('nothing the first screen asks for asks for the cast', () => { for (const f of ['main.js', 'people.js', 'figure.js', 'render.js', 'room.js', 'index.html']) assert.ok(!/from '\.\/cast\.js/.test(src(f)), f); assert.match(src('snap.js'), /late\('\.\/cast\.js/); });

test('a shape made ahead of time goes to the card the moment somebody wears it, and once', async () => {
  const { family } = await import(at('cast.js', 'figure.js')), q = family(THREE, 'hair', 0), v = () => [q.sheet.version, q.paint.t.version];
  q.fill(32, false); const was = v(); q.need(32, 32); assert.ok(v()[0] > was[0] && v()[1] > was[1], 'they would be drawn with nothing on their head'); const now = v(); q.need(32, 32); assert.deepEqual(v(), now);
});

/* the living bar's side of it (living.js): the right pose for what they are doing, and the same people in the rules as in the drawings */
const L = await import(at('play.js', 'living.js'));
test('everybody the rules know has a look for each of them and a line about them, with no number in it', () => {
  for (const [id, c] of Object.entries(CONFIG.cast.list)) { const a = C.castOf(id); assert.ok(a, id + ' has no look'); assert.ok(a.people.length >= c.names.length, id + ' has too few of them'); }
  for (const id of WHO) { const s = C.castOf(id).about; assert.ok(s && s.length <= 60 && !/\d/.test(s) && /\.$/.test(s), id + ': ' + s); }
});

test('what a guest is doing is the pose they are in', () => {
  const p = (o) => ({ id: 3, state: 'play', path: [], kind: 'regular', ...o }), c = (id, o) => ({ at: { id }, mode: 'stand', ...o }), P = (a, b, t = 100) => (L.doing(a, b, t) || {}).pose;
  assert.equal(P(p(), c('dart')), 'throw'); assert.equal(P(p(), c('pool')), 'cue'); assert.equal(P(p(), c('pinball')), 'pinball'); assert.equal(P(p({ cast: 'viv' }), c('jukebox')), 'sing'); assert.ok(L.doing(p(), c('fireplace'), 1).act);
  assert.equal(P(p({ state: 'carry', path: [[1, 1]] }), { afoot: true, held: ['lager'] }), 'carry'); assert.equal(P(p({ state: 'carry', path: [[1, 1]], plateOf: 'fries' }), { afoot: true, held: ['fries'] }), 'plate');
  const sat = { seated: true, mode: 'sit' }; assert.deepEqual(L.doing(p({ state: 'nap' }), { seated: true, mode: 'head-down' }, 1), { pose: 'nap', mode: 'sit' }); assert.equal(P(p({ state: 'rest', cast: 'agnes' }), sat), 'read'); assert.equal(L.doing(p({ state: 'want' }), sat, 1), null);
  /* a game on the screen: all the fans at once, one way or the other */
  const seen = new Set(); for (let t = 0; t < 400; t++) { const a = P(p({ id: 1, kind: 'fans', state: 'drink' }), { ...sat, tv: 1 }, t), b = P(p({ id: 9, kind: 'fans', state: 'rest' }), { ...sat, tv: 1 }, t); assert.equal(a, b); seen.add(a); } assert.ok(seen.has('cheer') && seen.has('groan') && seen.has(undefined));
  for (const n of ['throw', 'cue', 'pinball', 'point', 'sing', 'carry', 'plate', 'nap', 'read', 'cheer', 'groan', 'wipe', 'stack']) assert.ok(C.POSE_NAMES.includes(n));
});

test('a hire clearing a table wipes it, then catches up with where the rules have them', () => {
  const T = L.createTroupe(new THREE.Group(), () => ({})), ctx = { seats: [{ table: 5, kind: 'chair', serve: [4, 4], mid: [5, 5] }] }, S = { no: 1, mess: [1] }, V = { role: 'barback', x: 4, y: 3.5, plan: [{ do: 'bus', seat: 0 }] };
  assert.equal(T.staff(V, S, ctx, 0.05), null); V.y = 4; T.staff(V, S, ctx, 0.05); S.mess[0] = 0; V.plan = []; let wiped = 0, back = 0;
  for (let i = 0; i < 200 && !back; i++) { if (i < 40) V.x -= 0.1; const w = T.staff(V, S, ctx, 0.05); if (w && w.pose === 'wipe') wiped++; if (!w) back = i; }
  assert.ok(wiped >= 25 && wiped <= 35, 'wiped for ' + wiped + ' ticks'); assert.ok(back > 0 && back < 140, 'never caught up');
});

test('a stranger is not drawn until the cast is here, and a new pub does not own one of the late pieces', () => {
  assert.match(src('render.js'), /if \(p\.cast && !troupe\) continue;/); assert.ok(!CONFIG.items.dart.styles);
});

test('four at the pool table are four cues and one draw call', () => {
  const { g, folk, cast, put } = stage(); folk.begin(); cast.begin(); for (let i = 0; i < 4; i++) cast.posed(put, 'p' + i, i, 0, 0, 'stand', 1, 0, 100 + i, { pose: 'cue' }); cast.end(); folk.end();
  folk.begin(); cast.begin(); for (let i = 0; i < 4; i++) cast.posed(put, 'p' + i, i, 0, 0, 'stand', 2, 0, 100 + i, { pose: 'cue' }); cast.end(); folk.end();
  const m = []; g.traverse(o => { if (o.name === 'cast:tool:cue' && o.visible) m.push(o); }); assert.equal(m.length, 1); assert.equal(m[0].count, 4); assert.equal(cast.calls(), 1); cast.begin(); assert.equal(cast.calls(), 0);
});
