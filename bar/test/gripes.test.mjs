/* Run The Pub: guests say it out loud when a price is steep. Words only: it reads the night and never touches it (`book.js`). */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { CONFIG } from '../config.js';
import { newBar, startNight, step, makeCtx, priceOf, markRange, famOf, replay } from '../sim.js';
import { makeBot } from '../bot.js';
import { createGripes, tookIt, GRIPES } from '../book.js';

const T = CONFIG.prices.talk, D = CONFIG.drinks, byName = Object.fromEntries(Object.keys(D).map(d => [D[d].name, d])), an = (w) => (/^[aeiou]/i.test(w) ? 'an ' : 'a ') + w;
const box = new Map(); globalThis.localStorage = { getItem: (k) => (box.has(k) ? box.get(k) : null), setItem: (k, v) => { box.set(k, String(v)); } };
/* every price as dear (1) or as cheap (-1) as the menu lets it be, or as listed (0) */
const marks = (way) => { const m = {}; if (way) for (const d in D) if (famOf(CONFIG, d)) m[d] = markRange(CONFIG, d)[way > 0 ? 1 : 0]; return m; };
const pub = (seed, way, night = 9) => { const b = { ...newBar(CONFIG, seed), night, rep: 4.2, built: { kitchen: 1, tap3: 1 }, chap: { n: 2, nights: 0, cheers: 0, season: 0 } }; b.layout.board.marks = marks(way); return b; };
const ears = (get, heard, clear = () => true) => createGripes({ get S() { return get(); }, CONFIG, key: () => '.t', idOf: (n) => byName[n], an, clear, say: (p, t) => heard.push({ p, t, id: p.id, tick: get().tick, state: p.state }) });
/* one night of the auto-player with somebody listening, or nobody */
function night(bar, listen = true) {
  box.clear(); const ctx = makeCtx(bar, CONFIG), S = startNight(bar, CONFIG), bot = makeBot(), heard = [], g = ears(() => S, heard);
  while (S.phase !== 'closed') { bot(S, ctx); step(S, ctx); if (listen) g.listen(true); }
  return { S, ctx, heard, g, bar };
}

test('a steep menu gets a few grumbles a night, spread out, one a guest and no line twice', () => {
  let all = 0, nights = 0;
  for (let seed = 1; seed <= 12; seed++) {
    const { heard, g } = night(pub(seed, 1)), said = g.said(); nights++; all += heard.length;
    assert.ok(said.every(o => o.mood === 1)); assert.ok(heard.length <= T.perNight, 'seed ' + seed + ': ' + heard.length);
    for (let i = 1; i < heard.length; i++) assert.ok(heard[i].tick - heard[i - 1].tick >= T.gapS * CONFIG.tickHz, 'two grumbles too close');
    assert.equal(new Set(heard.map(h => h.id)).size, heard.length); assert.equal(new Set(said.map(o => o.l)).size, said.length);
    for (const h of heard) assert.ok(!h.p.cast && ['drink', 'rest', 'settle', 'carry', 'back', 'play'].includes(h.state));
    for (const o of said) assert.equal(o.n, D[o.d].price + markRange(CONFIG, o.d)[1]);
  }
  assert.ok(all >= nights && all <= nights * T.perNight, all + ' grumbles in ' + nights + ' nights');
});

test('listed prices are never spoken of, and low ones get a kind word at most once a night', () => {
  let kind = 0;
  for (let seed = 1; seed <= 12; seed++) {
    const fair = night(pub(seed, 0)); assert.equal(fair.heard.length, 0); assert.equal(fair.g.worst(), '');
    const low = night(pub(seed, -1, 8 + seed)); assert.ok(low.heard.length <= ((8 + seed) % T.kindEvery ? 0 : T.kindNight)); assert.ok(low.g.said().every(o => o.mood === -1 && GRIPES.kind.includes(o.l))); assert.equal(low.g.worst(), ''); kind += low.heard.length;
  }
  assert.ok(kind > 0 && kind < 12, kind + ' kind words in 12 cheap nights');
  assert.ok(kind >= 2, 'nobody notices a kind price');
});

test('WORDS ONLY: a night that is listened to is the same night, to the checksum and the log, and it replays', () => {
  for (const way of [1, 0, -1]) for (let seed = 1; seed <= 3; seed++) {
    const a = night(pub(seed, way), true), b = night(pub(seed, way), false);
    assert.equal(a.S.result.checksum, b.S.result.checksum); assert.deepEqual(a.S.log, b.S.log); assert.equal(JSON.stringify(a.S), JSON.stringify(b.S));
    const bot = makeBot(); while (!a.S.done && a.S.tick < 40000) { bot(a.S, a.ctx); step(a.S, a.ctx); a.g.listen(true); } assert.equal(replay(a.bar, a.S.log, CONFIG).result.checksum, a.S.result.checksum);
  }
});

test('steep is where the menu says it is, and it is about what they paid', () => {
  const menu = fs.readFileSync(new URL('../menu.js', import.meta.url), 'utf8');
  assert.equal(+/\[(-?[\d.]+), '\{p\} is steep\.'/.exec(menu)[1], T.steep); assert.equal(+/\[(-?[\d.]+), '\{p\} is about right\.'/.exec(menu)[1], T.kind);
  const S = startNight(pub(4, 0), CONFIG), p = { kind: 'regular' }, M = S.layout.board.marks; S.phase = 'service'; S.t = 20;
  assert.equal(tookIt(S, CONFIG, p, 'lager'), 0); M.lager = 1; assert.equal(tookIt(S, CONFIG, p, 'lager'), 0); M.lager = 2; assert.equal(tookIt(S, CONFIG, p, 'lager'), 1);
  /* a dollar on a lager is a lot, and nothing on a champagne */
  M.champagne = 1; assert.equal(tookIt(S, CONFIG, { kind: 'wine' }, 'champagne'), 0);
  /* happy hour takes it back under the listed price, so nobody has a thing to say */
  S.promo.happy = 1; assert.ok(priceOf(S, CONFIG, 'lager') <= D.lager.price); assert.equal(tookIt(S, CONFIG, p, 'lager'), 0); S.promo.happy = 0;
  /* the dearer green beer is the night's doing, not yours: listed is still listed */
  delete M.lager; S.green = true; assert.ok(priceOf(S, CONFIG, 'lager') > D.lager.price); assert.equal(tookIt(S, CONFIG, p, 'lager'), 0); S.green = false;
  M.lager = -1; assert.equal(tookIt(S, CONFIG, p, 'lager'), -1);
  /* what this page does not know, water, and a night on the old rules: nothing said and nothing broken */
  M.lager = 3; assert.equal(tookIt(S, CONFIG, p, 'zzz'), 0); assert.equal(tookIt(S, CONFIG, p, 'water'), 0); assert.equal(tookIt({ ...S, rules: 2, layout: {} }, CONFIG, p, 'lager'), 0);
});

/* a guest handed a drink on a bench, with the night's clock in hand */
function bench(over = {}) {
  box.clear(); const S = startNight(pub(5, 1), CONFIG), heard = []; S.phase = 'service'; S.patrons = []; S.fx = []; S.fxN = 0;
  const see = { ok: true }, g = ears(() => S, heard, () => see.ok); g.listen(true);
  let id = 0; const serve = (d, more = {}) => { do id++; while ((id * 7 + S.no * 5 + 1) % T.oneIn); const p = { id, kind: 'regular', state: 'drink', buzz: 10, drinks: 1, x: 1, y: 1, ...more }; S.patrons.push(p); S.fx.push({ n: ++S.fxN, tick: S.tick, k: 'serve', text: D[d].name, id: p.id }); return p; };
  const run = (s, up = true) => { for (let i = 0; i < s * CONFIG.tickHz; i++) { S.tick++; g.listen(up); } };
  return { S, g, heard, see, serve, run, ...over };
}

test('a sip first, then it is said, and it waits for the room to be in view', () => {
  const b = bench(); b.serve('lager'); b.run(T.waitS - 0.2); assert.equal(b.heard.length, 0); b.run(0.4); assert.equal(b.heard.length, 1);
  const c = bench(); c.serve('lager'); c.run(6, false); assert.equal(c.heard.length, 0, 'said behind the pour'); c.see.ok = false; c.run(1); assert.equal(c.heard.length, 0, 'said off the screen'); c.see.ok = true; c.run(0.2); assert.equal(c.heard.length, 1);
  const e = bench(), p = e.serve('lager'); e.run(1); p.state = 'out'; e.run(5); assert.equal(e.heard.length, 0, 'said on the way out'); assert.equal(e.g.said().length, 0);
  /* never while they or anybody else are saying something */
  const f = bench(), q = f.serve('lager'); f.run(T.waitS - 0.2); f.S.fx.push({ n: ++f.S.fxN, tick: f.S.tick, k: 'say', id: q.id + 900, text: 'x' }); f.run(1); assert.equal(f.heard.length, 0); f.run(T.waitS); assert.equal(f.heard.length, 1);
});

test('the cast and the very drunk leave it, and a regular says it their own way', () => {
  for (const more of [{ cast: 'agnes' }, { buzz: CONFIG.buzz.sloppy + 1 }]) { const b = bench(); b.serve('lager', more); b.run(6); assert.equal(b.heard.length, 0); }
  assert.deepEqual(Object.keys(GRIPES.who).sort(), Object.keys(CONFIG.regulars.list).sort());
  for (const who in GRIPES.who) { const b = bench(); b.serve('lager', { who }); b.run(4); assert.ok(GRIPES.who[who].map(l => l.replace('{p}', '$8')).includes(b.heard[0].t), b.heard[0].t); }
});

test('a night picked up again remembers what was said, and a new one starts clean', () => {
  const b = bench(); for (let i = 0; i < T.perNight; i++) { b.serve('lager'); b.run(T.gapS + 5); } assert.equal(b.heard.length, T.perNight);
  const more = [], S2 = { ...b.S, fx: b.S.fx.slice() }, g2 = ears(() => S2, more); g2.listen(true); assert.equal(g2.said().length, T.perNight); assert.match(g2.worst(), /Lager at \$8\./);
  /* the same night begun again, and the next one */
  const g3 = ears(() => ({ ...b.S, tick: 0 }), more); assert.equal(g3.worst(), ''); const g4 = ears(() => ({ ...b.S, no: b.S.no + 1 }), more); assert.equal(g4.worst(), '');
  box.set('rtb-gripes.t', '{broken'); assert.equal(ears(() => S2, more).worst(), ''); box.set('rtb-gripes.t', JSON.stringify({ no: S2.no, said: [null, { d: 'zzz', mood: 1, n: 9, tick: 1 }] })); assert.equal(ears(() => S2, more).worst(), '');
});

test('the night card names the one grumbled about most, and the dearest for its kind when level', () => {
  const b = bench(); b.serve('amber'); b.run(T.gapS + 5); b.serve('lager'); b.run(T.gapS + 5); assert.match(b.g.worst(), /about Lager at \$8\. Steep prices lose orders\. See the Menu tab\.$/);
  b.serve('amber'); b.run(5); assert.match(b.g.worst(), /about Amber at \$9\./);
});

test('every line is short, with no dash, and reads right for anything on the menu', () => {
  const { any, drink, food, who, kind } = GRIPES, sour = any.concat(drink, food), all = sour.concat(kind, Object.values(who).flat());
  assert.ok(sour.length >= 12 && kind.length >= 6); assert.equal(new Set(all).size, all.length);
  for (const l of all) { assert.ok(l.length <= 40, l); assert.ok(![8211, 8212].some(c => l.includes(String.fromCharCode(c))), l); assert.ok((l.match(/\{/g) || []).length <= 2 && !/\{(?![pNa]\})/.test(l), l); }
  for (let seed = 1; seed <= 6; seed++) for (const h of night(pub(seed, 1)).heard) { assert.ok(!/[{}]|undefined|NaN/.test(h.t), h.t); assert.ok(h.t.length <= 46, h.t); }
});
