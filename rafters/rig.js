/* RUN THE RAFTERS: THE PLAYER.
   One posed body of balls and tubes, drawn into pixels with one light, five shades and an outline. Who he is comes in with the call:

     kit  { p, no, c, t, n, s, suit, look }      position, the game's number for him (worn only when his real one is not known), shirt, trim, number, shorts (kits.js), dressed for the draft
     look { num, h, w, tone, hair, hairColor, beard, gear }      what is known of a real man. null: not known, so the neutral part is drawn

   His face is the same simple face for everyone: two eyes and a mouth, and never a feature of a real person's.
   A pose is where his hips, feet and hands are. In between two poses is a pose too: 'gather~rise~2' is halfway from one to the other. */
(function () {
const { cv, rgb, hex, mix, lum, ramp, rnd } = PPL, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), TAU = Math.PI * 2;

/* ---------- WHAT HE LOOKS LIKE ---------- */
const NEUTRAL = '#c98d62', TONE = ['#f3cba8', '#dda67a', '#b57a50', '#875638', '#5b3a2a'];
const HAIRC = { black: '#29211f', brown: '#5d3b25', blond: '#d8ad5c', red: '#a8482a', grey: '#a7a5a3' };
const BUILD = { PG: [0, .92], SG: [2, .96], SF: [4, 1], PF: [6, 1.12], C: [9, 1.16] };        // not known: how much taller, how much broader, by position
/* inches and pounds to the size of him: K stretches every bone, W is how thick he is. The head hardly changes, which is what makes tall read as tall */
function size(kit) {
  const l = kit.look, b = BUILD[kit.p] || BUILD.SF; let K = 1 + b[0] / 52, W = b[1];
  if (l && l.h != null) { K = clamp(1 + (l.h - 74) * .0185, .78, 1.34); W = clamp(.93 + (l.h - 74) * .024, .84, 1.2); }
  if (l && l.w != null) { const h = l.h != null ? l.h : 74 + b[0]; W *= clamp(Math.pow(l.w / (190 * Math.pow(h / 74, 2.4)), .6), .8, 1.3); }
  return { K, W, F: (1 + K) / 2 };
}
/* the people we make up may look like anyone */
const HAIRS = ['bald', 'buzz', 'short', 'short', 'fade', 'fade', 'flat', 'afro', 'bigafro', 'curly', 'long', 'braids', 'locs', 'mohawk', 'bun', 'receding'], BEARDS = ['none', 'none', 'none', 'stubble', 'mustache', 'goatee', 'full', 'big'], GEAR = ['headband', 'goggles', 'sleeve', 'mask', 'sweatbands', 'kneepads', 'highsocks', 'glasses'];
function madeUp(seed, p) { const r = rnd(seed + 77), q = l => l[Math.floor(r() * l.length)], b = { PG: 74, SG: 77, SF: 79, PF: 81, C: 83 }[p] || 78, h = Math.round(b + (r() - .5) * 5); return { num: null, h, w: Math.round(190 * Math.pow(h / 74, 2.4) * (.9 + r() * .25)), tone: Math.floor(r() * 5), hair: q(HAIRS), hairColor: q(['black', 'black', 'black', 'brown', 'brown', 'blond', 'red']), beard: q(BEARDS), gear: r() < .35 ? [q(['headband', 'sleeve', 'sweatbands', 'kneepads', 'highsocks'])] : [] }; }
/* a man in the game to his look. looks.js brings look(id, season); a man with nothing known gets null, which is the neutral figure */
const known = new Map();
function lookOf(m, season) {
  const k = m.i + '/' + season; if (known.has(k)) return known.get(k); let l = null; const id = String(m.i);
  if (id[0] !== 'n') l = typeof window.look === 'function' ? window.look(m.i, season) || null : PPL.sample ? PPL.sample(m, season) : null;
  else { let h = 0; for (const c of id) h = h * 31 + c.charCodeAt(0) | 0; l = madeUp(Math.abs(h) % 99991, m.p); }
  known.set(k, l); return l;
}
/* the number he wears: his real one, or the game's own when his is not known. A few men really wore 00 */
const wears = (no, l) => l && l.num != null ? l.num00 ? '00' : String(l.num) : no == null ? '' : String(no);

/* ---------- POSES ----------
   h: hips [right, forward, up]. lean: shoulders forward of them. fl fr hl hr: each foot and hand, [right, forward, up] from the floor under him,
   up as it is for a man with hips at 23 and shoulders at 41. tw: shoulders turned (right one forward). side: shoulders tipped to the right.
   a: where a ball he holds sits, the same way. nod: head down. out: elbows out */
const P = (h, lean, fl, fr, hl, hr, o) => ({ h, lean, fl, fr, hl, hr, ...o }), both = (hl, hr, u) => [(hl[0] + hr[0]) / 2, (hl[1] + hr[1]) / 2 + 2, hr[2] + (u || 1)], B = q => (q.a = both(q.hl, q.hr), q), T = (q, u) => (q.a = [q.hr[0] - 1, q.hr[1] + 1, q.hr[2] + (u || 4)], q);
const POSE = {
  stand: P([0, 0, 23], .3, [-4.4, 0, 0], [4.4, 0, 0], [-10, 1, 22], [10, 1, 22]),
  idle: P([0, 0, 22.4], .5, [-4.8, -.5, 0], [4.8, .8, 0], [-10, 1.5, 21.5], [10, 1.5, 21.5]), idleB: P([0, 0, 21.8], .9, [-4.8, -.5, 0], [4.8, .8, 0], [-10.4, 1.8, 21.2], [10.4, 1.8, 21.2]),
  hips: P([.6, 0, 23], 0, [-5, 0, 0], [5, .6, 0], [-6.5, 1, 25], [7.5, 1, 25], { out: 5 }), hold: P([0, 0, 23], 0, [-5, 0, 0], [4.5, 1.5, 0], [-6.5, 1, 25], [10, 3.5, 25], { out: 5, a: [11, 3.5, 27] }),
  ready: P([0, 0, 19.6], 3, [-6, -1.5, 0], [6, 2, 0], [-7, 9, 29], [7, 9, 29], { out: 2 }), readyB: P([0, 0, 18.9], 3.4, [-6, -1.5, 0], [6, 2, 0], [-7.4, 9.3, 28.4], [7.4, 9.3, 28.4], { out: 2 }),
  /* with the ball in two hands */
  chest: B(P([0, 0, 19.5], 2.4, [-5.4, -1, 0], [5.4, 2.4, 0], [-4, 7, 31], [4, 7, 31])), rip: B(P([0, 0, 19], 1.5, [-7, 0, 0], [7, 0, 0], [-4, 6, 36], [4, 6, 36], { out: 6 })), jab: B(P([1, 1, 17.5], 4, [-5, -3, 0], [7, 7, 0], [1, 8, 25], [7, 8, 25], { tw: -.3 })),
  wind: B(P([0, -1.4, 19], .8, [-5, -2.4, 0], [5, 2, 0], [-4, 5, 32], [4, 5, 32], { out: 5 })), pass: P([0, 2, 20.4], 5, [-4.5, -4.5, 0], [4.5, 6, 0], [-3, 16.5, 36], [3, 16.5, 36]), passB: P([0, 1.6, 20.8], 4.4, [-4.5, -4, 1], [4.5, 5.6, 0], [-6.5, 14, 31], [6.5, 14, 31]),
  catch: P([0, 0, 19.4], 2.4, [-5.6, -1.6, 0], [5.6, 2.4, 0], [-4.4, 12, 35], [4.4, 12, 35]),
  /* the jump shot: down, up, off the fingers, hold it, land soft */
  gather: B(P([0, -.6, 15.8], 4, [-5.4, -1.2, 0], [5.4, 2, 0], [-3.5, 8.6, 26], [4, 8.6, 26])), rise: P([0, 0, 24.6], .2, [-4.4, 0, .6], [4.4, 1, .6], [-2, 5, 51], [4, 4, 53], { a: [2, 5.4, 57] }), release: P([0, 0, 25.5], .6, [-4.4, -1.4, 1.4], [4.4, -.6, .8], [-6, 5.6, 48], [4, 9.4, 59]), follow: P([0, 0, 24.4], .8, [-4.6, -.6, .4], [4.6, .8, 0], [-9, 4, 35], [4, 10.6, 55]),
  land: P([0, -.6, 16.4], 4, [-6.4, -.6, 0], [6.4, 1.6, 0], [-10.5, 4, 28], [9, 7, 33]),
  /* to the rim */
  plant: B(P([0, 1, 17.4], 4.6, [-4, -9, 3.5], [4, 7, 0], [-1, 9, 26], [7, 9, 26], { tw: .25 })), layupA: T(P([0, 0, 24], 1.6, [-4, -7, 5], [4, 6, 10], [-6, 8, 40], [4.5, 7.5, 48], {})), layup: T(P([0, 0, 25], 2, [-4, -6, 5], [4, 5, 11], [-9, 4, 35], [4, 9, 60], { tw: .3 })), layupB: P([0, 0, 25], 2.4, [-4, -4.5, 3], [4, 3, 6], [-9.5, 4, 32], [4, 10.5, 57]),
  load: B(P([0, 0, 13.6], 6, [-5.4, -4.4, 1], [5.4, 3.4, 0], [-3.5, 8, 21], [4, 8, 21])), cock: T(P([0, 0, 25.4], -1.4, [-5, -7, 8], [5, 1.5, 10], [-9, 6, 41], [5.5, -4.5, 57], { tw: -.35 })), dunk: T(P([0, 0, 25], 3.4, [-5, -5, 7], [5, 3, 11], [-10, 3, 37], [3, 11.5, 60], { tw: .35 }), 2), hang: P([0, -2, 24], 2.4, [-5, 2, 7], [5, 5, 9], [-2.4, 10, 60], [4, 10, 60]), hangB: P([0, 1, 24], 1.4, [-5, 5, 9], [5, 7, 12], [-2.4, 10, 60], [4, 10, 60]),
  /* the other end */
  crouch: P([0, -.6, 14.4], 5, [-6, -1.4, 0], [6, 1.6, 0], [-9.5, -3, 20], [9.5, -3, 20]), block: P([0, 0, 26], 1, [-4.5, -4.4, 5], [4.5, -2, 3], [-10, 3, 44], [5, 6.6, 63]), swat: P([0, 0, 25.6], 3.4, [-4.5, -5.4, 5], [4.5, -3.4, 4], [-11, 2, 38], [1, 14, 50], { tw: .4 }), jumpup: P([0, 0, 26], 0, [-5, -2, 3], [5, -1, 2], [-5, 5, 60], [5, 5, 60]), grab: B(P([0, 0, 24.6], .8, [-5.4, -2, 3], [5.4, 0, 2], [-3.6, 6, 47], [3.6, 6, 47], { out: 5 })),
  reach: P([0, 2, 16], 8, [-7, -6, 0], [6.6, 8, 0], [-10, 1, 27], [5, 18.5, 23], { tw: .45 }), box: P([0, -1, 15.6], 3, [-10.5, 1, 0], [10.5, 1, 0], [-17.5, 0, 31], [17.5, 0, 31], { out: 4 }), contest: P([0, 1, 22], 2.4, [-5, -4, 0], [5, 4, 0], [-11, 4, 33], [4, 9, 60]), screen: P([0, 0, 20.4], .4, [-8.4, 0, 0], [8.4, 0, 0], [-3.6, 5.4, 27], [3.6, 5.4, 25], { out: 5 }),
  defA: P([0, 0, 15.6], 5, [-9.6, 0, 0], [9.2, 1, 0], [-16, 6, 27], [15.5, 6, 30], { out: 3 }), defB: P([0, 0, 16.4], 5, [-8, 0, 0], [7.4, 1, 0], [-15, 7, 30], [16, 5, 27], { out: 3 }), defC: P([0, 0, 15], 5.4, [-9.6, 0, 0], [9.2, 1, 0], [-16.4, 6.4, 28.4], [16, 6.4, 28.6], { out: 3 }), slap: P([0, 1, 12], 10, [-10, 0, 0], [10, 0, 0], [-9, 9.5, 6], [9, 9.5, 6]),
  /* how he feels about it */
  cheerA: P([0, 0, 20], .5, [-5.6, 0, 0], [5.6, 0, 0], [-12, 3, 48], [12, 3, 48]), cheerB: P([0, 0, 25.5], -1, [-5, -2, 3], [5, 0, 4], [-8.4, 2, 60], [8.4, 2, 60]),
  pumpA: P([0, 0, 20], 2.4, [-6, -1.6, 0], [6, 2.4, 0], [-9.4, 5, 29], [8, 8, 47], { tw: .2 }), pump: P([0, 0, 21.6], 1, [-6, -1.4, 0], [6, 2.4, 0], [-9, 5, 30], [7.4, 6, 40], { out: 3 }), flex: P([0, 0, 21], 2, [-7.4, 0, 0], [7.4, 0, 0], [-9, 5.6, 33], [9, 5.6, 33], { out: 7 }),
  clapA: P([0, 0, 22.6], 1, [-4.8, 0, 0], [4.8, 0, 0], [-6.4, 8, 36], [6.4, 8, 36]), clapB: P([0, 0, 22.6], 1.2, [-4.8, 0, 0], [4.8, 0, 0], [-1.5, 9.4, 36], [1.5, 9.4, 36]), point: P([0, 0, 23], 0, [-5, 0, 0], [5, 0, 0], [-6.5, 1, 25], [13, 8, 45]),
  sad: P([0, -1.4, 18.6], 8.4, [-5.4, 0, 0], [5.4, 0, 0], [-5.6, 5, 15.4], [5.6, 5, 15.4], { nod: 3 }), sadB: P([0, -1.4, 18], 8.6, [-5.4, 0, 0], [5.4, 0, 0], [-5.6, 5, 15], [5.6, 5, 15], { nod: 3.4 }), woe: P([0, 0, 22.4], .6, [-5, 0, 0], [5, 0, 0], [-6.4, 1, 51], [6.4, 1, 51], { nod: 2, out: 6 }), hurt: P([0, 0, 13], 5, [-5, 3, 0], [6, 7, 0], [-6, 6, 10], [7, 9, 6], { nod: 3 })
};
/* THE GAITS. A planted foot goes back exactly as fast as he goes forward: STRIDE is how far one turn of the cycle carries him,
   so a cycle turned by distance never slides. R: how far a foot reaches. d: the share of the cycle it is down */
const GAIT = { walk: { n: 8, R: 6.6, d: .58, lift: 3.4, h: 22.6, bob: .5, lean: 1, arm: .75, hand: 22, tw: .1 }, run: { n: 8, R: 10.5, d: .36, lift: 9, h: 20.4, bob: 1.5, lean: 4, arm: .85, hand: 28.5, tw: .24 }, sprint: { n: 8, R: 13.5, d: .29, lift: 12.5, h: 19.4, bob: 1.9, lean: 6.4, arm: .8, hand: 30, tw: .32 } }, STRIDE = {};
const foot = (g, p) => { p = ((p % 1) + 1) % 1; if (p < g.d) { const t = p / g.d; return [g.R * (1 - 2 * t), t > .82 ? (t - .82) * 9 : 0]; } const t = (p - g.d) / (1 - g.d), e = t * t * (3 - 2 * t); return [-g.R + 2 * g.R * e - Math.sin(t * Math.PI) * g.R * .12, Math.pow(Math.sin(Math.PI * Math.pow(t, .72)), .9) * g.lift + (t < .12 ? 1.6 * (1 - t / .12) : 0)]; };
for (const k in GAIT) { const g = GAIT[k]; STRIDE[k] = 2 * g.R / g.d; for (let i = 0; i < g.n; i++) {
  const p = i / g.n, l = foot(g, p), r = foot(g, p + .5), h = g.h - Math.cos((p - g.d / 2) * 2 * TAU) * g.bob, s = l[0] / g.R, w = k === 'walk' ? 4.4 : 3.4, A = g.R * g.arm, q = P([0, 0, h], g.lean, [-w, l[0], l[1]], [w, r[0], r[1]], [-9 - (k === 'walk' ? 1 : 0) + Math.max(0, -s) * 2.4, 2.4 - s * A, g.hand - s * 3.4], [9 + (k === 'walk' ? 1 : 0) - Math.max(0, s) * 2.4, 2.4 + s * A, g.hand + s * 3.4], { tw: s * g.tw });
  POSE[k + i] = q; const D = { walk: 'amble', run: 'dash', sprint: 'bolt' }[k], hu = dribHand(p); POSE[D + i] = { ...q, tw: q.tw * .5, hr: [10.5, 7.5 + g.lean * .4, hu], b: 1 }; if (k !== 'walk') POSE['carry' + (k === 'run' ? '' : 'S') + i] = B({ ...q, tw: q.tw * .4, hl: [-3.6, 8, 30], hr: [4, 8, 30] }); } }
/* the dribbling hand: it meets the ball coming up (.8), rides it over the top (0), and pushes it away (.2) */
function dribHand(p) { p = ((p % 1) + 1) % 1; const t = p > .5 ? p - 1 : p; return Math.abs(t) < .22 ? 18.5 + 7 * Math.pow(Math.cos(t / .22 * Math.PI / 2), .8) : 18.5 + 1.6 * (Math.abs(t) - .22) / .28; }
const dribBall = (p, u) => { const a = p > .5 ? 1 - p : p; if (a < .2) return u - 4; const q = (.5 - a) / .3; return 4.4 + 10 * (1.4 * q - .4 * q * q); };
for (let i = 0; i < 8; i++) { const p = i / 8, u = dribHand(p); POSE['dr' + i] = P([0, 0, 18.6 + (u - 18.5) * .12], 3.6, [-6, -3, 0], [6, 4, 0], [-11, 6, 27], [10.5, 8, u], { b: 1, tw: .08, a: [10.5, 9.4, dribBall(p, u)] }); }
Object.assign(POSE, { drib0: { ...POSE.dr0, a: [10.5, 9, 22] }, drib1: { ...POSE.dr2, a: [10.5, 9, 6] } });
/* the defender's shuffle: one foot pushes off, the other lands, and they never cross */
for (let i = 0; i < 6; i++) { const p = i / 6, D = 22, a = p < .5 ? [4.5 + 11 * p * 2, Math.sin(p * TAU) * 2.6] : [15.5 - 11 * (p - .5) * 2, 0], b = p < .5 ? [-4.5 - 11 * p * 2, 0] : [-15.5 + 11 * (p - .5) * 2, Math.sin((p - .5) * TAU) * 2.2]; STRIDE.slide = D; POSE['slide' + i] = P([0, 0, 15.6 + Math.abs(Math.cos(p * TAU)) * 1], 5, [b[0], 0, b[1]], [a[0], .8, a[1]], [-16, 6, 28 + Math.sin(p * TAU)], [15.6, 6, 28.6 - Math.sin(p * TAU)], { out: 3 }); }
/* in between: a~b~k is k quarters of the way */
const lerp = (a, b, t) => a + (b - a) * t, l3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)], mids = {};
function mid(a, b, k) { const A = mids[a] || (mids[a] = {}), l = A[b] || (A[b] = []); if (l[k]) return l[k]; const n = `${a}~${b}~${k}`, x = POSE[a], y = POSE[b], t = k / 4; POSE[n] = { h: l3(x.h, y.h, t), lean: lerp(x.lean, y.lean, t), fl: l3(x.fl, y.fl, t), fr: l3(x.fr, y.fr, t), hl: l3(x.hl, y.hl, t), hr: l3(x.hr, y.hr, t), tw: lerp(x.tw || 0, y.tw || 0, t), nod: lerp(x.nod || 0, y.nod || 0, t), out: lerp(x.out || 1.2, y.out || 1.2, t), a: x.a && y.a ? l3(x.a, y.a, t) : null }; return l[k] = n; }
const pose = n => { let s = POSE[n]; if (!s) { const q = n.split('~'); if (q.length === 3) { mid(q[0], q[1], +q[2]); s = POSE[n]; } } return s || POSE.idle; };

/* ---------- DRAWING HIM ---------- */
const FW = 72, FH = 104, FX_ = 36, FY = 92, EL = .42, SE = Math.sin(EL), CE = Math.cos(EL), LX = -.42, LY = .74, LZ = .53;
const M = { skin: 0, shirt: 1, short: 2, shoe: 3, sock: 4, trim: 5, num: 6, head: 7, hair: 8, beard: 9, thin: 10, band: 11, sleeve: 12, pad: 13, mask: 14, ink: 15, lens: 16, lip: 17, frame: 18, braid: 19 }, NONE = 255;
const DIG = { 0: '0110100110011001100110010110', 1: '0010011000100010001000100111', 2: '0110100100010010010010001111', 3: '1110000100010110000100011110', 4: '0001001101011001111100010001', 5: '1111100010001110000100011110', 6: '0110100010001110100110010110', 7: '1111000100010010001001000100', 8: '0110100110010110100110010110', 9: '0110100110010111000100010110' }, NAR = { 0: '111101101101101101111', 1: '010110010010010010111', 2: '111001001111100100111', 3: '111001001111001001111', 4: '101101101111001001001', 5: '111100100111001001111', 6: '111100100111101101111', 7: '111001001010010010010', 8: '111101101111101101111', 9: '111101101111001001111' };   // a shirt number, four wide and seven high; three wide when he is turned
const lin = v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }, Lm = c => .2126 * lin(c[0]) + .7152 * lin(c[1]) + .0722 * lin(c[2]), contrast = (a, b) => { const x = Lm(a), y = Lm(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
const buf = {}, PG = 256; let page = null, shx = 0, shy = 0, shh = 0, strip = null, used = 0; const pages = [], bank = new Map(), own = new WeakMap(); let made = 0;
/* everything about a kit that does not change with his pose, worked out once */
function dress(kit) {
  let d = own.get(kit); if (d) return d; const l = kit.look || null, key = [kit.p, kit.no, kit.c, kit.t, kit.n, kit.s, kit.suit ? 1 : 0, l ? JSON.stringify(l) : ''].join('|'); d = bank.get(key); if (d) { own.set(kit, d); return d; }
  const J = rgb(kit.c), T = rgb(kit.t), skin = rgb(l && l.tone != null ? TONE[clamp(l.tone, 0, 4)] : NEUTRAL), hair = rgb(HAIRC[l && l.hairColor] || HAIRC.black), white = [252, 250, 244], ink = [30, 24, 44], best = (on, list) => list.find(c => contrast(c, on) > 3) || list.slice().sort((a, b) => contrast(b, on) - contrast(a, on))[0];
  const num = wears(kit.no, l), S = size(kit), R = []; const cloth = best(skin, [T, white, ink].filter(c => contrast(c, J) > 1.25 || c === white));
  R[M.skin] = R[M.head] = ramp(skin, 1); R[M.shirt] = ramp(J); R[M.short] = ramp(kit.suit ? mix(J, [0, 0, 0], .12) : kit.s ? rgb(kit.s) : J); R[M.shoe] = ramp(kit.suit ? [44, 40, 44] : [244, 241, 234]); R[M.sock] = ramp([250, 247, 240]); R[M.trim] = ramp(T); R[M.num] = Array(5).fill(kit.n ? rgb(kit.n) : best(J, [T, white, ink])); R[M.hair] = ramp(hair, 0, 1); if (lum(hair) < .2) R[M.hair] = R[M.hair].map((c, i) => mix(c, [96, 84, 104], i * .07)); R[M.beard] = R[M.hair]; R[M.thin] = R[M.skin].map((c, i) => mix(c, R[M.hair][Math.min(i, 2)], .5)); R[M.braid] = R[M.skin].map((c, i) => mix(c, R[M.hair][i], .35));
  R[M.band] = ramp(contrast(white, J) > 1.3 || contrast(T, skin) < 1.6 ? white : T); R[M.sleeve] = ramp(cloth); R[M.pad] = ramp([54, 48, 66]); R[M.mask] = R[M.skin].map((c, i) => mix(c, [226, 238, 246], .5 + i * .06)); R[M.ink] = Array(5).fill([36, 24, 30]); R[M.lens] = Array(5).fill([178, 220, 236]); R[M.frame] = Array(5).fill([28, 24, 36]); R[M.lip] = Array(5).fill(mix(R[M.skin][0], [80, 24, 30], .4));
  const G = new Set(kit.suit ? (l && l.gear || []).filter(g => g === 'glasses') : l && l.gear || []);
  d = { key, S, R, num, l: l || {}, G, ink: mix(mix(J, [20, 16, 34], .82), [20, 16, 34], .3), faces: Array.from({ length: 8 }, () => new Map()), anch: Array.from({ length: 8 }, () => new Map()) }; bank.set(key, d); own.set(kit, d); return d;
}
const newPage = () => { const c = cv(PG, PG); page = { c, g: c.getContext('2d') }; pages.push(page); shx = shy = shh = 0; };
/* kit, the pose, which way he faces (as the sheets: 0 away, 2 right, 4 to you, 6 left), and how many times finer than the game */
function man(kit, ps, face, z, alone) {
  z = z || 1; const D0 = dress(kit), store = D0.faces[face], id = z === 1 && !alone ? ps : ps + '@' + z, had = store.get(id); if (had) return had; made++;
  const S = pose(ps), { K, W: wide, F } = D0.S, l = D0.l, gear = D0.G, W = FW * z, H = FH * z, n = W * H, U = buf[z] || (buf[z] = { z: new Float32Array(n), m: new Uint8Array(n), n: new Float32Array(n) }), zb = U.z.fill(-1e9), mt = U.m.fill(NONE), nn = U.n; let bx0 = W, bx1 = 0, by0 = H, by1 = 0;
  const an = face * Math.PI / 4, ca = Math.cos(an), sa = Math.sin(an), suit = kit.suit, big = wide > 1 ? 1.08 : 1, uu = v => v * K;
  /* right, forward, up to the ground's x and y, and up. face 0 looks away: forward is up the screen */
  const pt = (r, f, u) => [r * ca + f * sa, r * sa - f * ca, u];
  let cut = null;                                                                                         // hair is a ball with the face cut out of it
  const blob = (X, Y, D, R, m) => { const x0 = Math.max(0, Math.floor(X - R)), x1 = Math.min(W - 1, Math.floor(X + R)), y1 = Math.min(H - 1, Math.floor(Y + R)), q = 1 / R; if (x0 < bx0) bx0 = x0; if (x1 > bx1) bx1 = x1; if (y1 > by1) by1 = y1; if (Y - R < by0) by0 = Math.max(0, Math.floor(Y - R)); for (let y = Math.max(0, Math.floor(Y - R)); y <= y1; y++) { const dy = (y + .5 - Y) * q, e = 1 - dy * dy; if (e <= 0) continue; for (let x = x0, i = y * W + x0; x <= x1; x++, i++) { const dx = (x + .5 - X) * q, d = e - dx * dx; if (d < 0) continue; const dz = Math.sqrt(d), dep = D + dz * R; if (dep <= zb[i]) continue; if (cut && !cut(x, y, dep)) continue; zb[i] = dep; mt[i] = m; nn[i] = dx * LX - dy * LY + dz * LZ; } } };
  const ball = (q, r, m) => blob((FX_ + q[0]) * z, (FY + q[1] * SE - q[2] * CE) * z, (q[1] * CE + q[2] * SE) * z, r * z, m);
  const tube = (a, b, r0, r1, m) => { const X = (FX_ + a[0]) * z, Y = (FY + a[1] * SE - a[2] * CE) * z, D = (a[1] * CE + a[2] * SE) * z, X1 = (FX_ + b[0]) * z, Y1 = (FY + b[1] * SE - b[2] * CE) * z, D1 = (b[1] * CE + b[2] * SE) * z, c = Math.ceil(Math.hypot(X1 - X, Y1 - Y, D1 - D) / 1.25) + 1; for (let i = 0; i <= c; i++) { const t = i / c; blob(X + (X1 - X) * t, Y + (Y1 - Y) * t, D + (D1 - D) * t, (r0 + (r1 - r0) * t) * z, m); } };
  const on = (a, b, t) => l3(a, b, t);
  /* the joint between two ends, bent toward a side */
  const bend = (a, b, L, x, y, u) => { const d = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), h = Math.sqrt(Math.max(0, L * L - d * d / 4)); return [(a[0] + b[0]) / 2 + x * h, (a[1] + b[1]) / 2 + y * h, (a[2] + b[2]) / 2 + u * h]; };
  const hu = uu(S.h[2]), hr = S.h[0], hf = S.h[1], hip = pt(hr, hf, hu), sw = 7.6 * wide, sh = hu + 17.5 * K, ln = S.lean * F, tw = S.tw || 0, top = hf + ln, tr = S.side || 0;
  for (let k = 0; k < 2; k++) { const s = k ? 1 : -1, f = k ? S.fr : S.fl, a = pt(hr + s * 3.4 * wide, hf, hu - 1), fr = f[0] * F * big, ff = f[1] * F, b = pt(fr, ff, uu(f[2]) + 3.2), kn = bend(a, b, 9.9 * K, sa * .98 + ca * s * .25, -ca * .98 + sa * s * .25, .1);
    if (suit) { tube(a, kn, 4.1 * wide, 3.6, M.short); tube(kn, b, 3.6, 3.2, M.short); } else {
      tube(a, kn, 3.7 * wide, 3 * Math.sqrt(wide), M.skin); tube(kn, b, 2.9 * Math.sqrt(wide), 2.2, M.skin); tube(b, on(b, kn, gear.has('highsocks') ? .8 : .34), 2.5, gear.has('highsocks') ? 3.4 * Math.sqrt(wide) : 2.55, M.sock); if (gear.has('highsocks')) { ball(on(b, kn, .66), 3.6 * Math.sqrt(wide), M.trim); ball(on(b, kn, .82), 3.6 * Math.sqrt(wide), M.sock); }
      if (gear.has('kneepads')) tube(on(kn, b, -.14 + .06), on(kn, b, .2), 3.6 * Math.sqrt(wide), 3.3 * Math.sqrt(wide), M.pad);
      const q2 = on(a, kn, .72), q3 = on(a, kn, .8); tube(a, q2, 4.6 * wide, 4.7 * wide, M.short); tube(q2, q3, 4.8 * wide, 4.7 * wide, M.trim); }
    const ft = uu(f[2]), Z = Math.sqrt(F); tube(pt(fr, ff - 1.2 * Z, ft + 2.4), pt(fr, ff + 3.6 * Z, ft + 2), 2.7 * Z, 2.4 * Z, M.shoe); }
  /* the body: a flat barrel, hips to shoulders, that turns as it climbs */
  for (let i = 0, N = Math.round(14 * K * z); i <= N; i++) { const t = i / N, w = (5.2 * Math.sqrt(wide) + (sw - 5.2 * Math.sqrt(wide)) * Math.pow(t, .8)) * (wide > 1 ? 1.04 : 1), u = hu - 1 + (sh - hu + 1) * t, f = hf + ln * t, r = 4.3 * wide - (t > .9 ? (t - .9) * 14 : 0), a = tw * t, c = Math.cos(a), s = Math.sin(a); for (let k = -3; k <= 3; k++) { const e = k / 3 * (w - r * .55); ball(pt(hr + tr * t + e * c, f + e * s, u), r, t < .1 ? M.short : M.shirt); } }
  const tc = Math.cos(tw), ts = Math.sin(tw);
  for (let k = 0; k < 2; k++) { const s = k ? 1 : -1, h = k ? S.hr : S.hl, a = pt(hr + tr + s * (sw + .3) * tc, top + s * (sw + .3) * ts, sh - 1.5), b = pt(h[0] * F * big, h[1] * F, uu(h[2])), o = S.out || 1.2, dx = ca * s * o * .5 - sa * .5, dy = sa * s * o * .5 + ca * .5, du = h[2] > 44 ? -.1 : -.6, d = Math.hypot(dx, dy, du), el = bend(a, b, 9.6 * K, dx / d, dy / d, du / d), g = Math.sqrt(wide), sl = k && gear.has('sleeve') ? M.sleeve : M.skin;
    if (suit) { tube(a, el, 3 * g, 2.7, M.shirt); tube(el, b, 2.7, 2.4, M.shirt); ball(b, 2.3, M.skin); } else { ball(a, 3.2 * wide, M.shirt); tube(a, el, 2.7 * wide, 2.2 * g, M.skin); if (sl !== M.skin) tube(on(a, el, .45), el, 2.65 * g, 2.45 * g, sl); tube(el, b, 2.2 * g + (sl === M.skin ? 0 : .2), 1.9 * g + (sl === M.skin ? 0 : .2), sl); if (gear.has('sweatbands')) tube(on(el, b, .66), on(el, b, .86), 2.75 * g, 2.75 * g, M.band); ball(b, 2.4, M.skin); } }
  /* THE HEAD, and what grows on it. Near the same size on everyone */
  const hz = 1 + (K - 1) * .16, R = 6.5 * hz, nod = S.nod || 0, HR = hr + tr, HFw = top + 1 + nod, HU = sh + 8.4 * hz - nod, hd = pt(HR, HFw, HU), at = (r, f, u) => pt(HR + r * hz, HFw + f * hz, HU + u * hz);
  tube(pt(HR, top, sh - 1), pt(HR, top + .4, sh + 2), 3 * Math.sqrt(wide), 2.7 * Math.sqrt(wide), M.skin); ball(hd, R, M.head); ball([hd[0], hd[1], hd[2] + 1.2], R - .3, M.head); for (const s of [-1, 1]) ball(at(s * 6.2, 0, -.6), 1.6, M.head);
  /* where a pixel is on his head: right, forward, up from its middle */
  let lr = 0, lf = 0, lu = 0; const where = (x, y, dep) => { const sx = (x + .5) / z - FX_, sy = (y + .5) / z - FY, D = dep / z, up = -sy * CE + D * SE, gy = sy * SE + D * CE, a = sx - hd[0], b = gy - hd[1]; lr = (a * ca + b * sa) / hz; lf = (a * sa - b * ca) / hz; lu = (up - hd[2]) / hz; };
  const hair = l.hair, shell = (r, f, u, rad, keep) => { cut = (x, y, d) => { where(x, y, d); return keep(); }; ball(at(r, f, u), rad * hz, M.hair); cut = null; }, puff = (r, f, u, rad) => ball(at(r, f, u), rad * hz, M.hair), hang = (r, f, u, r2, f2, u2, a, b) => tube(at(r, f, u), at(r2, f2, u2), a, b, M.hair), brow = () => lu > (lf > 0 ? .8 + lf * .56 : .8 + lf * .8);
  if (hair === 'short' || hair === 'braids' || hair === 'bun') shell(0, -.3, 1.4, hair === 'short' ? 7 : 6.6, brow);
  if (hair === 'fade') shell(0, -.2, 2, 7.1, () => lu > 3 + (lf > 0 ? lf * .12 : 0));
  if (hair === 'flat') { shell(0, -.3, 1.4, 6.8, brow); for (let u = 4.4; u <= 8.8; u += 1.1) for (let a = 0; a < 16; a++) { const q = a / 16 * TAU, w = 4.9 + (u - 4.4) * .06; puff(Math.sin(q) * w, Math.cos(q) * w * .9 - .6, u, 2); } for (let a = -4; a <= 4; a += 1.6) for (let b = -3.6; b <= 3.6; b += 1.6) puff(a, b - .6, 8.8, 2); }
  if (hair === 'afro') shell(0, -1.2, 3, 8.9, () => lf < 1 || lu > 4.3); if (hair === 'bigafro') shell(0, -1.8, 4.6, 11.4, () => lf < 1 || lu > 4.4);
  if (hair === 'curly') { shell(0, -.4, 1.6, 7, brow); for (let k = 0; k < 26; k++) { const q = k * 2.4, v = 1 - k / 26 * 1.05, w = Math.sqrt(Math.max(0, 1 - v * v)), r = Math.sin(q) * w * 6.6, f = Math.cos(q) * w * 6.6 - .5, u = v * 6.4 + 1.6; if (u > (f > 0 ? f * .56 + 2 : f * .5 + 1.6)) puff(r, f, u, 2); } }
  if (hair === 'long') { shell(0, -.4, 1.4, 7.2, brow); for (let r = -5.4; r <= 5.4; r += 1.8) hang(r, -3.4 - (5.4 - Math.abs(r)) * .4, 0, r * 1.05, -5 - (5.4 - Math.abs(r)) * .2, -10.5 + Math.abs(r) * .3, 2.5, 1.7); for (const s of [-1, 1]) hang(s * 6, .4, 2, s * 6.6, -1.4, -7, 1.7, 1.5); }
  if (hair === 'braids') for (const r of [-3.6, -1.2, 1.2, 3.6]) hang(r, -5.4, -1.5, r * 1.15, -6.4, -8.4 + Math.abs(r) * .4, 1.35, .95);
  if (hair === 'locs') { shell(0, -.4, 1.8, 7.3, brow); for (let k = 0; k < 13; k++) { const q = Math.PI * (.36 + k / 12 * 1.28), s = Math.sin(q), c = Math.cos(q), n = -5.4 - (k % 3) * 1.5; hang(s * 6.2, c * 6.2, 2.6, s * 7.4, c * 7.4 - .6, n, 1.5, 1.15); } }
  if (hair === 'mohawk') for (let k = 0; k <= 10; k++) { const q = .2 + k / 10 * 2.2, f = Math.cos(q + .5) * 6.2, u = Math.sin(q + .5) * 6.4 + .9; puff(0, f, u, 1.5); puff(0, f * 1.2, 1 + (u - 1) * 1.22, 1.4); puff(0, f * 1.36, 1 + (u - 1) * 1.4, 1.2); }
  if (hair === 'bun') { puff(0, -5.6, 7.4, 3); }
  if (l.beard === 'full' || l.beard === 'big') { cut = (x, y, d) => { where(x, y, d); return lu < -.6 - lf * .14 && lf > -1.2 && !(Math.abs(lr) < 1.5 && lu > -3 && lu < -1.7); }; ball(at(0, .4, -1), 6.7 * hz, M.beard); cut = null; } if (l.beard === 'big') { ball(at(0, 4, -5.4), 3.5 * hz, M.beard); ball(at(0, 3.8, -8), 2.6 * hz, M.beard); }
  /* paint on what lies flat: cloth, hairlines, a band. Each pixel is asked where on him it is */
  const c0 = pt(hr, top - ln * .3, 0), known = hair && hair !== 'bald', bd = l.beard;
  for (let y = by0; y <= by1; y++) for (let x = bx0; x <= bx1; x++) { const i = y * W + x, m = mt[i]; if (m === NONE) continue;
    if (m === M.head || m === M.hair) { where(x, y, zb[i]); const onHead = m === M.head;
      if (onHead && known) { if (hair === 'receding') { const a = Math.abs(lr); if (lf > .4 ? a > 4.4 && lu > .9 && lu < 4.6 && lf < 3.4 : lu > .8 + lf * .8 && !(lu > 6.2 - Math.max(0, -lf) * .5 && lf > -4.4)) mt[i] = M.hair; } else if (hair === 'buzz' || hair === 'mohawk' || hair === 'fade') { if (lu > (lf > 0 ? .9 + lf * .56 : .9 + lf * .8)) mt[i] = hair === 'mohawk' ? Math.abs(lr) < 1.5 ? M.hair : M.thin : hair === 'fade' && lu < 1.2 ? M.thin : hair === 'buzz' ? M.thin : M.hair; } else if (lu > (lf > 0 ? .8 + lf * .56 : .8 + lf * .8)) mt[i] = M.hair; }
      if (hair === 'braids' && m === M.hair && lf > -5.6 && Math.abs(((lr + 20) % 2.4) - 1.2) < .42) mt[i] = M.braid;
      if (onHead && bd && bd !== 'none' && mt[i] === M.head && lf > 0) { const a = Math.abs(lr), jaw = lu < -1.3 - lf * .06 && !(a < 1.4 && lu > -3 && lu < -2); if (bd === 'stubble' ? jaw : 0) mt[i] = M.thin; if ((bd === 'mustache' || bd === 'goatee') && a < 2.7 && lu < -.7 && lu > -2.1) mt[i] = M.beard; if (bd === 'goatee' && (a < 2.3 && lu < -3.1 || a > 1.6 && a < 2.7 && lu < -1.4 && lu > -4)) mt[i] = M.beard; }
      if (gear.has('mask') && onHead && lf > 1.4 && lu < 3 && lu > -2.4) mt[i] = M.mask; if (gear.has('headband') && lu > 1.9 && lu < 4.1 && Math.hypot(lr, lf) < 8.6) mt[i] = M.band; else if (gear.has('goggles') && lu > .1 && lu < 1.7 && lf < 5 && Math.hypot(lr, lf) < 8) mt[i] = M.frame; continue; }
    if (m !== M.shirt && m !== M.short) continue; const sx = (x + .5) / z - FX_, sy = (y + .5) / z - FY, D = zb[i] / z, up = -sy * CE + D * SE, gy = sy * SE + D * CE, r = (sx - hip[0]) * ca + (gy - hip[1]) * sa, f = (sx - c0[0]) * sa - (gy - c0[1]) * ca;
    if (m === M.short) { if (!suit && Math.abs(r) > 6.9 * wide && Math.abs(f - hf) < 2) mt[i] = M.trim; continue; }
    if (suit) { if (f > 0 && up > hu + 8 * K && Math.abs(r - tr) < (up - hu - 8 * K) * .34) mt[i] = Math.abs(r - tr) < .9 ? M.trim : M.sock; continue; }
    if (Math.abs(r) > sw + 1 && up < sh - 2 || up > sh + .8 && Math.abs(r - tr) < 4) mt[i] = M.trim; }
  const dot = (X, Y, w, h, m, ok) => { X = Math.round(X); Y = Math.round(Y); for (let j = 0; j < h; j++) for (let e = 0; e < w; e++) { const a = X + e, b = Y + j; if (a < 0 || b < 0 || a >= W || b >= H) continue; const i = b * W + a; if (ok(mt[i], i)) mt[i] = m; } };
  /* the number: whole pixels, never bent, on the side of him we can see. Turned half away it goes narrow. An arm in front still covers it */
  if (!suit && D0.num !== '') { const a = an + tw * .8, look = -Math.cos(a), back = look < 0; if (Math.abs(look) > .42) { const t = D0.num, nw = Math.abs(look) < .84 || (t.length > 1 && wide * F < .86), w = nw ? 3 : 4, fnt = nw ? NAR : DIG, tot = t.length * (w + 1) - 1, s = back ? -1 : 1, u = sh - 7.6 * K, e = pt(hr + tr * .8, hf + ln * .72 + s * 3.6 * wide, u), X = Math.round((FX_ + e[0]) - tot / 2) * z, Y = Math.round(FY + e[1] * SE - e[2] * CE - 3) * z; for (let q = 0; q < t.length; q++) { const G = fnt[t[q]]; for (let j = 0; j < 7; j++) for (let e = 0; e < w; e++) if (G[j * w + e] === '1') dot(X + (q * (w + 1) + e) * z, Y + j * z, z, z, M.num, m => m === M.shirt || m === M.trim); } } }
  /* the face everyone has */
  const skinny = m => m === M.head || m === M.mask || m === M.thin, SX = (r, f, u) => { const q = at(r, f, u); return [(FX_ + q[0]) * z, (FY + q[1] * SE - q[2] * CE) * z, (q[1] - hd[1]) * CE]; };
  if (face > 1 && face < 7) { const spec = gear.has('glasses') || gear.has('goggles'), gog = gear.has('goggles'), eyes = face === 2 || face === 6 ? [[face === 2 ? 1 : -1, 0]] : [[-1, 0], [1, 0]];
    for (const [s] of eyes) { const side = face === 2 || face === 6, q = side ? SX(s * 3.4, 4.4, .6) : SX(s * 2.5, 5.7, .6); if (!side && q[2] < 1.2) continue; const X = Math.round(q[0] / z - .5) * z, Y = Math.round(q[1] / z - 1) * z, any = m => m !== M.shirt && m !== M.skin && m !== NONE && m !== M.hair && m !== M.sleeve;
      if (gog) { dot(X - z, Y - z, 3 * z, 4 * z, M.frame, any); dot(X - z + (s < 0 ? 0 : z), Y, 2 * z, 2 * z, M.lens, any); dot(X, Y + z, z, z, M.ink, any); }
      else if (spec) { dot(X - z, Y - z, 3 * z, z, M.frame, any); dot(X - z, Y, 3 * z, 2 * z, M.lens, any); dot(X, Y, z, 2 * z, M.ink, any); dot(X - z, Y + 2 * z, 3 * z, z, M.frame, any); } else dot(X, Y, z, 2 * z, M.ink, skinny); }
    if (spec && face === 4) { const q = SX(0, 6.4, .6); dot(Math.round(q[0] / z - .5) * z, Math.round(q[1] / z - 1) * z, z, z, M.frame, m => m !== M.shirt); }
    if (bd !== 'full' && bd !== 'big' && !(face === 2 || face === 6)) { const q = SX(0, 5.6, -2.9); dot(Math.round(q[0] / z - 1) * z, Math.round(q[1] / z) * z, 2 * z, z, M.lip, skinny); } }
  bx0 = Math.max(0, bx0 - 1); by0 = Math.max(0, by0 - 1); bx1 = Math.min(W - 1, bx1 + 1); by1 = Math.min(H - 1, by1 + 1); const w = bx1 - bx0 + 1, h = by1 - by0 + 1, small = z === 1 && !alone;
  /* at the game's size he goes on a page with a few hundred others, cut close; larger ones get a picture of their own */
  let c, im; if (small) { if (!page || shx + w > PG && shy + shh + h > PG || shy + h > PG) newPage(); if (shx + w > PG) { shx = 0; shy += shh; shh = 0; if (shy + h > PG) newPage(); } im = strip || (strip = page.g.createImageData(FW, FH)); im.data.fill(0); c = { c: page.c, x: shx, y: shy, w, h, ox: FX_ - bx0, oy: FY - by0, ball: null }; shx += w; shh = Math.max(shh, h); } else { c = cv(W, H); im = c.getContext('2d').createImageData(W, H); }
  const o = im.data, ink = D0.ink, C = D0.R, X0 = small ? bx0 : 0, Y0 = small ? by0 : 0;
  for (let y = by0; y <= by1; y++) for (let x = bx0; x <= bx1; x++) { const i = y * W + x, j = ((y - Y0) * W + x - X0) * 4, m = mt[i]; if (m === NONE) { if ((x && mt[i - 1] !== NONE) || (x < W - 1 && mt[i + 1] !== NONE) || (y && mt[i - W] !== NONE) || (y < H - 1 && mt[i + W] !== NONE)) { o[j] = ink[0]; o[j + 1] = ink[1]; o[j + 2] = ink[2]; o[j + 3] = 255; } continue; }
    const q = nn[i]; let s = q > .86 ? 4 : q > .6 ? 3 : q > .22 ? 2 : q > -.12 ? 1 : 0; if (m === M.hair && (x + y * 2) % 5 === 0 && s > 0 && (hair === 'curly' || hair === 'afro' || hair === 'bigafro' || hair === 'locs')) s--;
    /* a limb in front of the body gets a dark edge, so an arm reads against a shirt */
    if (s > 0) { const e = zb[i]; if ((x && zb[i - 1] - e > 2.6 * z) || (x < W - 1 && zb[i + 1] - e > 2.6 * z) || (y && zb[i - W] - e > 3 * z)) s = Math.max(0, s - 2); }
    const k = C[m][s]; o[j] = k[0]; o[j + 1] = k[1]; o[j + 2] = k[2]; o[j + 3] = 255; }
  if (small) page.g.putImageData(im, c.x, c.y, 0, 0, w, h); else { c.getContext('2d').putImageData(im, 0, 0); if (alone) c.pix = im; }
  /* where the ball he holds sits, from his feet, on the screen; and whether it is behind him */
  if (S.a) { const q = pt(S.a[0] * F * big, S.a[1] * F, uu(S.a[2])); c.ball = [q[0], q[1] * SE - q[2] * CE, q[1] < -1]; }
  c.z = z; store.set(id, c); return c;
}
/* a place on him, by the pose he is in: [x, y on the floor, up, behind him]. what: 'a' the ball in his hands, 'd' where a dribble comes down */
function hand(kit, ps, face, what) { const d = dress(kit), st = d.anch[face], id = what === 'a' ? ps : ps + what, had = st.get(id); if (had) return had; const S = pose(ps), { K, W, F } = d.S, b = W > 1 ? 1.08 : 1, q = what === 'd' ? [S.hr[0], S.hr[1] + 1.4, S.hr[2] - 3.6] : S.a || [(S.hl[0] + S.hr[0]) / 2, (S.hl[1] + S.hr[1]) / 2 + 2, S.hr[2] + 1], an = face * Math.PI / 4, c = Math.cos(an), s = Math.sin(an), r = q[0] * F * b, f = q[1] * F, gy = r * s - f * c, o = [r * c + f * s, gy, q[2] * K, gy < -1]; st.set(id, o); return o; }

/* ---------- THE BALL: eight turns of a spin, two seams ---------- */
const balls = {};
function ball(z, turn) { z = z || 1; turn = (((turn || 0) % 8) + 8) % 8; const k = z * 8 + turn; if (balls[k]) return balls[k]; const R = 4.2 * z, n = Math.ceil(R * 2 + 2), c = cv(n, n), g = c.getContext('2d'), im = g.createImageData(n, n), r = ramp([238, 118, 40]), a = turn / 8 * TAU, ca = Math.cos(a), sa = Math.sin(a);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const dx = (x + .5 - n / 2) / R, dy = (y + .5 - n / 2) / R, d = dx * dx + dy * dy, j = (y * n + x) * 4; if (d > 1.32) continue; let q; if (d > 1) q = [58, 26, 20]; else { const dz = Math.sqrt(1 - d), l = dx * LX - dy * LY + dz * LZ; q = r[l > .86 ? 4 : l > .55 ? 3 : l > .15 ? 2 : l > -.2 ? 1 : 0]; const u = dy * ca - dz * sa, w = dy * sa + dz * ca, t = .13 / Math.min(1.6, z); if (Math.abs(u) < t * 1.2 || Math.abs(dx) < t && w > -.2 || Math.abs(Math.abs(dx) - .62 + u * u * .4) < .1) q = mix(q, [70, 24, 14], .72); } im.data[j] = q[0]; im.data[j + 1] = q[1]; im.data[j + 2] = q[2]; im.data[j + 3] = 255; }
  g.putImageData(im, 0, 0); return balls[k] = c; }

/* No frame may draw more than a few new pictures: a man whose next one is not ready wears his last one for a sixtieth of a second more */
let since = 0; const sprite = (kit, ps, face) => { const d = dress(kit), had = d.faces[face].get(ps); if (had) return d.last = had; const t = performance.now(); if (t - since > 11) { since = t; used = 0; } if (d.last && used >= 3) return d.last; used++; return d.last = man(kit, ps, face, 1); }, solo = (kit, ps, face) => man(kit, ps, face, 1, true);           // solo: a picture of his own, for a scene that hides him behind things
/* set one down on a stage at his feet. A stage says how fine its own pixels are (x.fine), and he lands on one of those */
function put(x, kit, ps, face, fx, fy, o) { const c = sprite(kit, ps, face), n = x.fine || 1, up = (o && o.up) || 0, b = c.ball && !(o && o.noball), X = Math.round(fx * n) / n, Y = Math.round((fy - up) * n) / n, bs = b && ball(1, o && o.turn); if (b && c.ball[2]) x.drawImage(bs, X + Math.round((c.ball[0] - 5) * n) / n, Y + Math.round((c.ball[1] - 5) * n) / n); feet[0] = X; feet[1] = Y; PPL.blit(x, c.c, c.x, c.y, c.w, c.h, X - c.ox, Y - c.oy); if (b && !c.ball[2]) x.drawImage(bs, X + Math.round((c.ball[0] - 5) * n) / n, Y + Math.round((c.ball[1] - 5) * n) / n); return b ? [fx + c.ball[0], fy - up + c.ball[1]] : null; }
const feet = [0, 0];
/* a player for a card: finer, trimmed, with his ball */
const cards = new Map();
function card(kit, ps, face, z) { const k = [dress(kit).key, ps, face, z].join('/'); if (cards.has(k)) return cards.get(k); const m = man(kit, ps, face, z), c = cv(46 * z, 84 * z), x = c.getContext('2d'), own = m.c ? () => PPL.blit(x, m.c, m.x, m.y, m.w, m.h, 23 - m.ox, 78 - m.oy) : () => x.drawImage(m, (23 - FX_) * z, (78 - FY) * z), b = m.ball && ball(z), by = () => x.drawImage(b, (23 + m.ball[0]) * z - b.width / 2, (78 + m.ball[1]) * z - b.height / 2); if (b && m.ball[2]) by(); own(); if (b && !m.ball[2]) by(); cards.set(k, c); return c; }
Object.assign(PPL, { man, sprite, foot: feet, solo, pages: () => pages.length, ball, put, card, hand, dress, size, mid, madeUp, lookOf, wears, POSE, STRIDE, FX: FX_, FY, HAIRSTYLES: ['bald', 'buzz', 'short', 'fade', 'flat', 'afro', 'bigafro', 'curly', 'long', 'braids', 'locs', 'mohawk', 'bun', 'receding'], BEARDSTYLES: ['none', 'stubble', 'mustache', 'goatee', 'full', 'big'], GEAR, count: () => made });
})();
