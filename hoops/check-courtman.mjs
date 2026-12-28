/* The retro men and the camera behind them (courtman.js, court3p.js).
 *
 *   node hoops/check-courtman.mjs            the claims
 *   node hoops/check-courtman.mjs --update   re-record the sprite hashes, after
 *                                            the owner has said yes to a redraw
 *
 * The court's own sprite set (the owner's call, 2026-12-24). check-sprite holds
 * the rig in baller.js, which every room, the Locker and the shop still use;
 * nothing here reads or moves its hashes. This holds what makes the court's men
 * retro (hard pixels, a small palette, a dark line all round), that every pose
 * draws from every side, what a player chose still shows, and that the camera
 * keeps you and the basket in the picture from anywhere on the floor. */
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url)), require = createRequire(import.meta.url);
const M = require('./courtman.js'), W3 = require('./court3p.js'), B = require('./baller.js'), P = require('./possession.js');
let passed = 0; const failures = [];
const ok = (c, m) => { if (c) passed++; else { failures.push(m); console.log('  FAIL: ' + m); } };
const section = (t) => console.log('\n' + t + '\n' + '-'.repeat(t.length));
const hash = (a) => { let h = 2166136261 >>> 0; const eat = (v) => { h = Math.imul(h ^ (v & 255), 16777619) >>> 0; h = Math.imul(h ^ ((v >>> 8) & 255), 16777619) >>> 0; h = Math.imul(h ^ ((v >>> 16) & 255), 16777619) >>> 0; }; a.d.forEach(eat); [a.w, a.h, a.ax, a.ay].forEach(eat); return h.toString(16); };
const INK = M.pack([18, 12, 26]);
/* the picture's shape on the two screens every claim about the camera is made on
   (possession-ui.js, layout): how wide it is, how tall you are in it, the row you
   stand on, and the row under the bar. The grid moved with the owner's call on
   detail (2026-12-24), so the cell is asked for and the rest worked out from it. */
const shape = (css, h, dpr, desk) => { const cell = W3.cellOf(desk, dpr), top = 54 * dpr, bot = h * dpr - (desk ? 112 : 196) * dpr, k = (desk ? 3 : 7 / 3) * dpr / cell; return { css, h, dpr, cell, w: Math.ceil(css * dpr / cell), man: (bot - top) / dpr * (desk ? 0.4 : 0.345) * dpr / cell, feet: (bot - 8 * dpr) / cell, top: Math.ceil(top / cell) + 2, k }; };
const PHONE = shape(390, 844, 3, false), DESK = shape(1440, 900, 1, true);
const LOOK = { skin: 5, hair: 'twists', hc: 0, build: 'standard', shoes: 'red', sleeve: 'white', band: 'white' };
const me = M.kit(LOOK, { c1: '#006bb6', c2: '#ffffff', num: 23 }), real = M.kit(B.lookFor('x'), { c1: '#98002e', c2: '#f9a01b', num: 0, faceless: true });
const NAMES = Object.keys(M.POSES);

section('1. every pose draws from every side, hard edged, in a small palette, with a line round it');
{
  let n = 0, soft = 0, many = 0, open = 0, thin = 0; const same = [];
  for (const k of [me, real]) for (const p of NAMES) { const seen = new Set(); for (let d = 0; d < 8; d++) for (const h of [24, 60, 90]) {
    const a = M.paint(k, p, d, h); n++;
    const cols = new Set(); let count = 0;
    for (let i = 0; i < a.d.length; i++) { const v = a.d[i]; if (!v) continue; count++; cols.add(v); if (v >>> 24 !== 255) soft++;
      /* a pixel on the edge of him is the line */
      const x = i % a.w, y = (i / a.w) | 0, out = (q, r) => q < 0 || r < 0 || q >= a.w || r >= a.h || !a.d[r * a.w + q];
      if ((out(x - 1, y) || out(x + 1, y) || out(x, y - 1) || out(x, y + 1)) && v !== INK) open++; }
    if (cols.size > M.MAX_COLORS) many++; if (count < h * h * 0.08) thin++; if (h === 60) seen.add(hash(a)); }
    if (seen.size !== 8) same.push(p); }
  ok(NAMES.length >= 120 && n === NAMES.length * 48, `${NAMES.length} poses, eight sides, three sizes, two men (${n} sprites)`);
  ok(soft === 0, `no pixel is half there (${soft})`);
  ok(many === 0, `no man is more than ${M.MAX_COLORS} colours (${many} over)`);
  ok(open === 0, `the dark line runs all the way round him (${open} pixels of edge without it)`);
  ok(thin === 0, `and nobody comes out empty (${thin})`);
  ok(M.MAX_COLORS <= 64, `and the palette is still a small one (${M.MAX_COLORS} at most)`);
  /* A TON MORE DETAIL (the owner, 2026-12-24): how big he is painted on a phone, and how many colours are on him there */
  const near = M.paint(me, 'dribble0', 1, W3.stepH(PHONE.man)), used = new Set(near.d); used.delete(0);
  ok(PHONE.man >= 140 && PHONE.man <= 175 && DESK.man >= 140 && DESK.man <= 175 && PHONE.cell >= 2, `you are about 150 pixels of the picture tall, on a phone and on a desk (${PHONE.man.toFixed(0)} and ${DESK.man.toFixed(0)}, a pixel ${PHONE.cell} of a phone's own)`);
  ok(used.size >= 24, `and there are colours enough on you to shade a face, a kit and a shoe (${used.size})`);
  ok(same.length === 0, `every side of a pose is its own drawing (${same.join(', ') || 'all'})`);
}

section('2. what he is wearing shows, and a real man is nobody');
{
  /* how much of him is a part of what he wears, by its row of the palette */
  const count = (k, part, d = 0, p = 'stand') => { const s = new Set(k.pal.slice(k.R[part] + 1, k.R[part] + 7)); return M.paint(k, p, d, 90).d.reduce((n, v) => n + (s.has(v) ? 1 : 0), 0); };
  const of = (l, o) => M.kit(Object.assign({}, LOOK, l), Object.assign({ c1: '#006bb6', c2: '#ffd166', num: 23 }, o));
  const diff = (a, b, d = 0, p = 'stand') => { const x = M.paint(a, p, d, 90), y = M.paint(b, p, d, 90); if (x.w !== y.w || x.h !== y.h) return 999; let n = 0; for (let i = 0; i < x.d.length; i++) if (x.d[i] !== y.d[i]) n++; return n; };
  const base = (hex) => M.pack([1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)));
  ok([['red', '#d13a32'], ['gold', '#e8b33c']].every(([n, h]) => { const k = of({ shoes: n }); return count(k, 'shoe') > 60 && k.pal[k.R.shoe + 3] === base(h); }), 'his shoes are the colour he picked, from behind');
  ok(count(of({ band: 'red' }), 'band') > 25 && diff(of({ band: 'red' }), of({ band: 'none' })) > 20, 'a headband shows from behind');
  ok(diff(of({ sleeve: 'black' }), of({ sleeve: 'none' })) > 60, 'an arm sleeve shows from behind');
  ok(diff(of({}, { cwear: { cshoes: { k: 'hitop', c: ['#7a2ee0'] } } }), of({})) > 60 && diff(of({}, { cwear: { tights: { k: 'full', c: ['#111111'] } } }), of({})) > 60, 'and the shoes and tights he owns');
  const skins = new Set(B.SKINS.map((_, i) => hash(M.paint(of({ skin: i }), 'stand', 4, 60)))); ok(skins.size === B.SKINS.length, `every skin tone is its own (${skins.size} of ${B.SKINS.length})`);
  const hair = new Set(B.HAIRS.map((q) => hash(M.paint(of({ hair: q[0], band: 'none' }), 'stand', 0, 90)))); ok(hair.size >= 9, `hair reads from behind (${hair.size} of ${B.HAIRS.length} apart)`);
  /* the number: every digit, on any club's shirt */
  const nums = new Set([...Array(100).keys()].map((q) => hash(M.paint(of({}, { num: q || 1 }), 'dribble0', 0, 90)))); ok(nums.size === 99, `the number on his back is his (${nums.size} of 99 apart)`);
  const L = (h) => { const n = parseInt(h.slice(1), 16); return (((n >> 16) & 255) * 0.3 + ((n >> 8) & 255) * 0.59 + (n & 255) * 0.11) / 255; }, lum = (v) => ((v & 255) * 0.3 + ((v >>> 8) & 255) * 0.59 + ((v >>> 16) & 255) * 0.11) / 255;
  const poor = [['#c8102e', '#000000'], ['#000000', '#ffffff'], ['#5a2d81', '#63727a'], ['#fdb927', '#552583'], ['#ffffff', '#c4ced4'], ['#002b5c', '#00471b'], ['#007a33', '#ba9653']].filter(([a, b]) => { const k = M.kit(LOOK, { c1: a, c2: b, num: 88 }), v = k.pal[k.R.num]; return Math.abs(lum(v) - L(a)) < 0.3; });
  ok(poor.length === 0, `and it stands off the shirt, whatever the club's colours (${poor.join(' ') || 'all'})`);
  const a = M.kit(B.lookFor('one'), { c1: '#98002e', c2: '#f9a01b', num: 0, faceless: true }), b = M.kit(Object.assign(B.lookFor('one'), { skin: 0, hair: 'afro', beard: 'full', band: 'white', sleeve: 'black', shoes: 'gold' }), { c1: '#98002e', c2: '#f9a01b', num: 0, faceless: true, cwear: { band: { k: 'band', c: ['#ffffff'] } } });
  const f1 = diff(a, M.kit(Object.assign(B.lookFor('one'), { skin: 0, hair: 'afro', beard: 'full', band: 'white', sleeve: 'black', shoes: 'gold', build: B.lookFor('one').build }), { c1: '#98002e', c2: '#f9a01b', num: 0, faceless: true, cwear: { band: { k: 'band', c: ['#ffffff'] } } }), 4);
  ok(f1 === 0 && b.faceless && b.hair === 'bald' && b.beard === 'none' && b.num === '', `a real man has the one skin, no hair, no face, no number and nothing from the shop (${f1} pixels apart)`);
  const src = fs.readFileSync(path.join(HERE, 'baller.js'), 'utf8').match(/var FACELESS = '(#[0-9a-f]{6})'/), mine = fs.readFileSync(path.join(HERE, 'courtman.js'), 'utf8').match(/var FACELESS = '(#[0-9a-f]{6})'/);
  ok(src && mine && src[1] === mine[1], `the same one skin baller.js gives him (${src && src[1]}, ${mine && mine[1]})`);
  const face = M.paint(of({}), 'stand', 4, 90), backs = M.paint(of({}), 'stand', 0, 90); ok(hash(face) !== hash(backs) && diff(of({ beard: 'full' }), of({ beard: 'none' }), 4) > 10, 'you have a face from the front, beard and all');
}

section('3. the camera has you and the whole basket in it from anywhere on the floor');
for (const [name, { w, man, feet, top, k }] of [['390x844', PHONE], ['1440x900', DESK]]) {
  let n = 0, rim = 0, you = 0, under = 0, big = 0, behind = 0; const bad = [];
  for (let x = -24; x <= 24; x += 2) for (let y = 3; y <= 46; y += 1.5) {
    if (Math.hypot(x, y - 5.25) < 1.5) continue;
    n++; const c = W3.behind(x, y, { w, man, feet }), g = [[-3, 12.7], [3, 12.7], [-3, 9], [3, 9]].map(([a, z]) => W3.project(c, a, 4, z)), m = W3.project(c, x, y, 0), r = W3.project(c, 0, 5.25, 10), head = m.y - 6.6 * m.s;
    if (g.every((q) => q.d > 3 && q.x >= 0 && q.x <= w && q.y >= top - 14 * k)) rim++; else bad.push(x + ',' + y);
    if (m.x > 6 * k && m.x < w - 6 * k && m.y <= feet + 12 * k && m.d > 9) you++; if (r.y < head) under++; if (6.6 * m.s > man * 0.7) big++;
    if (Math.hypot(x, y - 5.25) < 5 || [7, 0, 1].includes(W3.side8(c, x, y, Math.atan2(-x, y - 5.25)))) behind++;
  }
  ok(n > 600 && rim === n, `${name}: the whole glass, from every spot (${rim} of ${n}${bad.length ? ', not ' + bad.slice(0, 6).join(' ') : ''})`);
  ok(you === n && big === n, `${name}: and you, and never small (${you} and ${big} of ${n})`);
  ok(under === n, `${name}: the rim is over your head on the screen (${under} of ${n})`);
  ok(behind === n, `${name}: facing it, we see your back, but for right under it (${behind} of ${n})`);
}
/* A SHOT THAT HOLDS EVERYBODY ASKED FOR (live.frame, 2026-12-24): four
   teammates out to both corners, with the man on the ball and the glass. Every
   spacing the possession starts in, and two hundred made up ones. */
for (const [name, v] of [['390x844', PHONE], ['1440x900', DESK]]) {
  let h = 7; const rnd = () => { h = (Math.imul(h, 1664525) + 1013904223) >>> 0; return h / 4294967296; }, sets = Object.values(P.KINDS).map((k) => [k.set.you, ...k.set.mates].map(([x, y]) => ({ x, y })));
  sets.push([[0, 28], [-23, 3], [23, 3], [-22, 20], [22, 20]].map(([x, y]) => ({ x, y })), [[-20, 24], [23, 3], [-23, 4], [18, 30], [0, 8]].map(([x, y]) => ({ x, y })));
  for (let i = 0; i < 200; i++) sets.push([0, 1, 2, 3, 4].map((k) => ({ x: (rnd() - 0.5) * 46, y: k ? 3 + rnd() * 34 : 14 + rnd() * 26 })));
  let held = 0, small = 1e9; const bad = [];
  for (const s of sets) { const c = W3.wide(s, v), in2 = s.every((m) => { const p = W3.project(c, m.x, m.y, 0), H = 6.6 * p.s * c.big; small = Math.min(small, H); return p.d > 5 && p.x - 0.2 * H >= 0 && p.x + 0.2 * H <= v.w && p.y <= v.feet + 1 && p.y - H >= v.top - 1; }), g = [[-3, 12.7], [3, 12.7], [-3, 9], [3, 9]].every(([x, z]) => { const p = W3.project(c, x, 4, z); return p.x >= 0 && p.x <= v.w && p.y >= v.top - 1 && p.y <= v.feet; }); if (c.ok && in2 && g) held++; else bad.push(JSON.stringify(s.map((m) => [m.x | 0, m.y | 0]))); }
  ok(sets.length > 200 && held === sets.length, `${name}: asked for five men, it holds all five and the glass, clear of the bar and the controls (${held} of ${sets.length}, the smallest man ${small.toFixed(0)} cells${bad.length ? ', not ' + bad[0] : ''})`);
}
ok(P.RIM.x === W3.RIM.x && P.RIM.y === W3.RIM.y, `the rim is where the possession has it (${W3.RIM.x}, ${W3.RIM.y})`);

section('3b. the words on the boards are whole, and your back is clear when the play starts');
{
  const G = JSON.parse(JSON.stringify(W3.GLYPH)), INKW = M.pack([250, 244, 224]);
  for (const [name, { css: w, h, dpr, cell, man, feet }] of [['390x844', PHONE], ['1440x900', DESK]]) for (const word of ['RUN THE FLOOR', 'SOME OTHER GAME']) {
    const S = W3.make(null, { c1: '#c8102e', c2: '#ffffff', mine: '#c8102e', theirs: '#1d5fbf', boards: word }); S.tex().step(1e9); S.size(w, h, dpr, cell);
    let n = 0, letters = 0, bad = 0, steep = 0, spots = 0, whole = 0;
    for (let x = -22; x <= 22; x += 4) for (let y = 7; y <= 44; y += 4) for (const lean of [0, 0.3, -0.3]) {
      const c = W3.behind(x, y, { w: S.w, man, feet, yaw: W3.yawAt(x, y) + lean }); S.begin(c, { t: 0 }); const b = S.buf(), sg = S.signs(); n += sg.length;
      if (Math.abs(x) <= 10 && y >= 19 && !lean) { spots++; const all = word.replace(/ /g, '').length, mid = Math.abs(x) <= 3, best = Math.max(0, ...sg.map((q) => q.letters.filter(([ch, gx]) => gx >= 0 && gx + G[ch][0].length * q.u <= S.w).length)); if (best >= (mid ? all : all / 2)) whole++; }
      for (const q of sg) { const l = q.letters; if (l.length > 1 && Math.abs(l[l.length - 1][2] - l[0][2]) > Math.abs(l[l.length - 1][1] - l[0][1]) * 0.75) steep++;
        for (const [ch, gx, gy] of l) { letters++; const g = G[ch]; let off = 0; for (let r = 0; r < 5; r++) for (let k = 0; k < g[r].length; k++) for (let a = 0; a < q.u; a++) for (let e = 0; e < q.u; e++) { const px = gx + k * q.u + e, py = gy + r * q.u + a; if (px < 0 || py < 0 || px >= S.w || py >= S.h) continue; if ((b[py * S.w + px] === INKW) !== (g[r].charAt(k) === '1')) off++; } if (off) bad++; } }
    }
    ok(n > 100 && letters > 1000 && bad === 0, `${name}: every letter of ${word} is its own drawing, pixel for pixel, wherever the camera stands (${bad} mangled of ${letters})`);
    ok(steep === 0, `${name}: and a word never comes down a wall like a stair (${steep} of ${n})`);
    ok(word.length > 13 || whole === spots && spots > 10, `${name}: from the middle of the floor a word is whole, and off to a side no less than half of one is in the picture (${whole} of ${spots})`);
  }
  /* THE CLOCK OVER THE GLASS (QA, 2026-12-24): from the far end of a phone's
     floor "4.6" did not fit its box and the box went black. It says the whole
     seconds then, never nothing, and the tenths whenever they fit. */
  for (const [name, { css: w, h, dpr, cell, man, feet }] of [['390x844', PHONE], ['1440x900', DESK]]) {
    const S = W3.make(null, { c1: '#c8102e', c2: '#ffffff', mine: '#c8102e', theirs: '#1d5fbf' }); S.tex().step(1e9); S.size(w, h, dpr, cell);
    let n = 0, dark = 0, tenth = 0, whole = 0;
    for (let x = -22; x <= 22; x += 4) for (let y = 7; y <= 46; y += 3) for (const dist of [W3.DIST, 24, 34]) {
      S.begin(W3.behind(x, y, { w: S.w, man, feet, dist }), { t: 0 }); S.hoop({ clock: '4.6' }); S.flush(); n++;
      if (S.clockSays === '4.6') tenth++; else if (S.clockSays === '4') whole++; else dark++;
    }
    ok(n > 400 && !dark && tenth > whole, `${name}: the clock over the glass always says something (${tenth} to the tenth, ${whole} in whole seconds, ${dark} black)`);
  }
  /* A LINE ACROSS THE FLOOR IS ALWAYS THERE (2026-12-24): from down the floor one
     row of the picture steps over more of it than a line is wide, and the
     baseline came and went as you moved. */
  for (const [name, { css: w, h, dpr, cell, man, feet }] of [['390x844', PHONE], ['1440x900', DESK]]) {
    const S = W3.make(null, { c1: '#00471B', c2: '#ffffff' }); S.tex().step(1e9); S.size(w, h, dpr, cell);
    let n = 0, lost = 0;
    for (let y = 12; y < 46; y += 0.5) { S.begin(W3.behind(0, y, { w: S.w, man, feet, yaw: 0 }), { t: 0 }); const b = S.buf(), red = (X, Y, r) => { const q = S.at(X, Y, 0); let v = 0; for (let j = -r; j <= r; j++) { const x = Math.round(q.x), z = Math.round(q.y) + j; if (x >= 0 && x < S.w && z >= 0 && z < S.h) v = Math.max(v, (b[z * S.w + x] >>> 16) & 255); } return v; };
      for (const [X, Y] of [[-3, 0.13], [-6, 0.13], [6, 0.13], [-5, 19], [5, 19]]) { const q = S.at(X, Y, 0); if (q.d < 4 || q.x < 2 || q.x > S.w - 2 || q.y > S.h - 2) continue; n++; if (red(X, Y, 1) - Math.min(red(X, Y + 1.2, 0), red(X, Y - 1.2, 0)) < 25) lost++; } }
    ok(n > 250 && lost <= n * 0.05, `${name}: the baseline and the free throw line are there from all the way down the floor (lost at ${lost} of ${n} spots)`);
  }
  /* THE SET UP: every kind of possession, every position, forty deals: a man
     between the camera and you, or the man on you square behind you, is the
     pile the owner's first frame opened on. */
  for (const [name, { w, man, feet }] of [['390x844', PHONE], ['1440x900', DESK]]) {
    let n = 0, you = 0, him = 0, worst = 0, plain = 0, wh = 0, far = 0;
    for (const kind of Object.keys(P.KINDS)) for (const pos of ['PG', 'SF', 'C']) for (let d = 0; d < 14; d++) {
      const st = P.start({ kind, seed: 'set' + d, you: { rt: {}, pos }, mates: [1, 2, 3, 4].map((k) => ({ n: 'm' + k, ovr: 75 })), opp: 75, look: ['drop', 'switch', 'chase', 'double'][d % 4] });
      const bot = P.bots.decent(1); for (let t = 0; t < d * 6 && !st.end; t++) { const q = bot(st); P.step(st, { stick: q.stick || [0, 0] }); } if (st.end) continue;
      const m = st.off[0], o = st.off.slice(1).concat(st.def), v = { w, man, feet }, l = W3.lean(m, o, v, 0), c = W3.behind(m.x, m.y, { ...v, yaw: W3.yawAt(m.x, m.y) + l }), q = W3.hidden(c, m, o), p = W3.hidden(W3.behind(m.x, m.y, v), m, o);
      n++; far = Math.max(far, Math.abs(l)); if (q.you <= 0.34) you++; if (q.him <= 0.62) him++; if (p.him > 0.62 || p.you > 0.34) plain++; worst = Math.max(worst, q.you); wh = Math.max(wh, q.him);
    }
    ok(n > 100 && you === n, `${name}: your back is clear, at least two thirds of it (${you} of ${n}, the worst ${(worst * 100).toFixed(0)}% hidden)`);
    ok(him >= n * 0.95, `${name}: and the man on you shows beside you (${him} of ${n}, the worst ${(wh * 100).toFixed(0)}% behind you)`);
    ok(plain > n * 0.2 && far <= 0.45, `${name}: it is the camera that does it: straight behind, ${plain} of ${n} are a pile (${(far * 57.3).toFixed(0)} degrees round at most)`);
  }
}

section('4. a turn is a turn, and nobody flickers between two sizes');
{
  const c = { x: 0, y: 40, yaw: 0 };
  ok([0, 1, 2, 3, 4, 5, 6, 7].every((k) => W3.side8(c, 0, 20, k * Math.PI / 4) === k), 'the eight sides, his back first, then round by his right');
  let flips = 0, was = 0, last = 0; for (let i = 0; i < 400; i++) { const h = W3.stepH(61 + Math.sin(i) * 0.9, was); if (was && h !== was && h === last) flips++; last = was; was = h; }
  ok(flips === 0, `a man at the edge of a size keeps the one he has (${flips} flickers)`);
}

section('4b. the frames between, and the one you play');
{
  /* the owner, 2026-12-24: smoother motion. A stride is twelve frames, and there
     is a frame between any two things he does. */
  const at = (n) => hash(M.paint(me, n, 1, 90));
  for (const [c, n, t] of [['run', 6, ''], ['jog', 6, ''], ['drun', 6, 'u'], ['drun', 6, 'd'], ['slide', 4, ''], ['dribble', 4, '']]) { const s = new Set(); for (let i = 0; i < n; i++) for (const h of ['', '.5']) s.add(at(c + i + h + t)); ok(s.size === n * 2, `${c}${t} is ${n * 2} drawings round (${s.size})`); }
  const NOW = ['stand', 'ready', 'run2', 'drun1d', 'dribble2', 'shot0', 'shot1', 'shot2', 'shot3', 'shot4', 'dunk1', 'dunk2', 'dunk3', 'dunk4', 'lay0', 'lay1', 'lay2', 'pass0', 'pass1', 'block0', 'block1', 'block2', 'reach', 'cheer1', 'sad0', 'back0'];
  let n = 0; const bad = []; for (const a of NOW) for (const b of NOW) if (a !== b) { n++; const m = at(a + '>' + b); if (m === at(a) || m === at(b)) bad.push(a + '>' + b); }
  ok(n > 600 && !bad.length, `between any two poses is a drawing of its own (${n}, not ${bad.slice(0, 4).join(' ') || 'one the same'})`);
  /* the moves that used to wear another move's pose (round two, 2026-12-26): each is
     its own drawing, both ways round, and none of them is one that was there before */
  { const NEW = ['spin0', 'spin1', 'spin2', 'euro0', 'euro1', 'hit0', 'hit1', 'hit2', 'oop0', 'oop1', 'call0', 'call2', 'crun0u', 'pstep', 'pfake'], set = new Set(NEW.map(at)), old = new Set(NAMES.filter((q) => !/^(spin|euro|hit|oop|call|crun|pstep|pfake)/.test(q)).map(at)), hold = (q) => M.POSES[q].ball;
    ok(set.size === NEW.length && ![...set].some((q) => old.has(q)) && NEW.every((q) => at(q) !== at(q + '-')), `the spin, the long step, the contact, the lob and the call for a screen are drawings of their own, both ways round (${set.size} of ${NEW.length})`);
    ok(['spin0', 'spin1', 'spin2', 'hit0', 'hit1', 'hit2', 'call0', 'call3'].every((q) => hold(q) === 1) && ['euro0', 'euro1', 'oop1', 'pstep', 'pfake'].every((q) => hold(q) === 2) && !hold('oop0'), 'and each has the ball where the possession draws it');
    /* what a man coming off a screen wants is in how he carries it (the owner, 2026-12-28, "Work it out"): from behind, where the camera is, the two are a head apart */
    const up = (q, d) => M.paint(me, q, d, 150).ay, gap = [0, 1, 7].map((d) => [0, 1, 2, 3].map((k) => [up('tall' + k, d), up('dribble' + k, d), up('low' + k, d)])).flat();
    ok(gap.every(([t, p, l]) => t > p + 8 && p > l + 5) && ['tall0', 'low0', 'tall2', 'low2'].every((q) => hold(q) === 1), `he carries it tall for a jumper and low for the rim, and neither is his plain dribble (${gap[0].map((v) => v.toFixed(0)).join(', ')} pixels up)`);
    ok(M.between({}, 'call0', 0) === 'call0' && (() => { const m = {}; M.between(m, 'call0', 0); return M.between(m, 'call1', 0.01) === 'call1'; })(), 'calling for it, the dribble goes on'); }
  const mem = {}, seq = [[0, 'jog1'], [0.02, 'jog1.5'], [0.04, 'shot0'], [0.06, 'shot0'], [0.3, 'shot0'], [0.31, 'shot1'], [0.5, 'shot1']].map(([t, p]) => M.between(mem, p, t));
  ok(seq.join() === 'jog1,jog1.5,jog1.5>shot0,jog1.5>shot0,shot0,shot0>shot1,shot1', `a change passes through it once, and a stride does not (${seq.join(' ')})`);
  ok(M.plain('jog1.5>shot0') === 'shot0' && M.plain('drun3.5m-') === 'drun3m-' && M.next('run5.5') === 'run0' && M.next('drun3u-') === 'drun3.5u-' && M.next('shot1') === null, 'and it knows the pose it stands in for, and the step after it');
  const hero = M.kit(LOOK, { c1: '#006bb6', c2: '#ffffff', num: 23, hero: true }), a = M.paint(hero, 'dribble0', 0, 150), b = M.paint(me, 'dribble0', 0, 150), gold = hero.pal[hero.halo];
  let open = 0, halo = 0; for (let i = 0; i < a.d.length; i++) { const v = a.d[i], x = i % a.w, y = (i / a.w) | 0, out = (q, r) => q < 0 || r < 0 || q >= a.w || r >= a.h || !a.d[r * a.w + q]; if (v === gold) halo++; if (v && (out(x - 1, y) || out(x + 1, y) || out(x, y - 1) || out(x, y + 1)) && v !== gold) open++; }
  ok(halo > 200 && open === 0 && !b.d.includes(gold), `the man you play has a pale line outside his dark one, all the way round, and nobody else does (${halo} pixels, ${open} open)`);
  /* the painter can run where there is no page and nobody to dress: the worker (court3p.js) */
  const vm = require('node:vm'), box = { importScripts() {}, console, Math, Uint32Array, Float32Array, Uint8Array, JSON, parseInt, String, Object }; box.self = box; vm.runInNewContext(fs.readFileSync(path.join(HERE, 'courtman.js'), 'utf8'), box);
  const w = box.RTF_COURTMAN && box.RTF_COURTMAN.paint(JSON.parse(JSON.stringify(me)), 'run1.5', 1, 90); ok(w && hash({ d: Array.from(w.d), w: w.w, h: w.h, ax: w.ax, ay: w.ay }) === at('run1.5'), 'a worker paints the same man, pixel for pixel, from a kit it was sent');
}

section('5. the drawings are the ones the owner has seen');
{
  const file = path.join(HERE, 'build', 'courtman-hashes.json'), now = {};
  for (const [n, k] of [['me', me], ['real', real]]) for (const p of NAMES) for (const d of [0, 1, 3, 4, 6]) now[`${n}|${p}|${d}`] = hash(M.paint(k, p, d, 87));
  if (process.argv.includes('--update')) { fs.writeFileSync(file, JSON.stringify(now, null, 0).replace(/,/g, ',\n') + '\n'); console.log('  recorded ' + Object.keys(now).length); }
  const was = JSON.parse(fs.readFileSync(file, 'utf8')), off = Object.keys(now).filter((k) => was[k] !== now[k]).concat(Object.keys(was).filter((k) => !now[k]));
  ok(Object.keys(was).length >= 1200 && off.length === 0, `${Object.keys(now).length} sprites are the ones recorded (${off.slice(0, 5).join(', ') || 'none moved'})`);
}
console.log(`\n${passed} passed${failures.length ? ', ' + failures.length + ' FAILED' : ''}`);
for (const f of failures) console.log('  FAIL: ' + f);
process.exit(failures.length ? 1 : 0);
