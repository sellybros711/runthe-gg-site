/* RUN THE RAFTERS: WHAT THEY WEAR. Every club has three uniforms, and two clubs on one floor can never look alike.
   Plain colors and one cut of our own. Nothing here is a logo, a wordmark or a copy of a shirt. No page in here: tools/kits.mjs runs it in node.

     a uniform   { c, t, n, s, st }    body, trim, number, shorts, and the cut (below). rig.js reads these off a man's kit
     KITS.of(club, year)               { home, away, alt, main }     home is white or the club's light one, away its dark one, alt its second color. main paints its floor
     KITS.tonight(host, guest, year)   { home, away, how }           what the two of them wear on the host's floor. The one way a game is dressed
     KITS.crowd(club, year)            the one color a playoff crowd comes in
     KITS.house(code, city, year)     a host as the arena wants it: { city, name, c, t }, for a night that is not at your place
   Benches, coaches and the board read tonight() too, so everything on a floor agrees: tonight(host, guest, year).home.c is the host's shirt.

   A club is its code in data.js, or a club object with a name (yours, or an invented one). One you made yourself brings its own colors in kit (club-maker.js). */
(function (root) {
const rgb = h => { const n = parseInt(h.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; }, hex = c => '#' + c.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join(''), mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const lin = v => { v /= 255; return v <= .04045 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }, light = c => { const [r, g, b] = rgb(c).map(lin); return .2126 * r + .7152 * g + .0722 * b; }, contrast = (a, b) => { const x = light(a), y = light(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
const labs = {}, lab = h => { if (labs[h]) return labs[h]; const [r, g, b] = rgb(h).map(lin), f = t => t > .008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116, x = f((.4124 * r + .3576 * g + .1805 * b) / .95047), y = f(.2126 * r + .7152 * g + .0722 * b), z = f((.0193 * r + .1192 * g + .9505 * b) / 1.08883); return labs[h] = [116 * y - 16, 500 * (x - y), 200 * (y - z)]; };
/* how far apart two colors are to the eye (CIE Lab, delta E), and how far in lightness alone */
const far = (a, b) => { const p = lab(a), q = lab(b); return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); }, gap = (a, b) => Math.abs(lab(a)[0] - lab(b)[0]);

/* HOW FAR IS FAR ENOUGH. The only place it is said. The lightness gap is what holds for a man who does not see red from green */
const RULE = { pair: 45, light: 30, floor: 30, number: 4.5 };

const WHITE = '#fdfbf5', INK = '#1b1a26', ink = (on, ...l) => l.find(c => c && contrast(c, on) >= RULE.number) || (contrast(WHITE, on) > contrast(INK, on) ? WHITE : INK);
const uni = (c, t, ...n) => ({ c, t, n: ink(c, ...n), s: c });

/* THE CUT: what is sewn on, and how the times wore it. The set is ours and a club's pick from it is a seeded one, the same every time: no
   shirt here is a copy of a shirt.
     st  { id, d, o, a, len, loose, strap, sock, shoe }     d: one of CUTS. o: the number's outline. a: the color on his shoes.
         len: how far down the thigh the shorts go (past 1 is past the knee). loose: how much cloth, in the shirt and in the shorts.
         strap: how far across the shoulder the shirt goes, of his whole half width. hole: how far up him the arm hole starts. tail: where the shirt ends: .1 tucked in, under 0 hanging over the shorts
   A cut: neck and arm piping (how thick), v (a V neck) or w (a wishbone: round, with a tab under it), side and leg (what runs down the shirt and down the shorts), hem, waist, and yoke, pins, belt */
const CUTS = {
  plain: { neck: 1, arm: 1, hem: 1 }, stripe: { neck: 1, arm: 1, side: 'stripe', leg: 'stripe', waist: 1 }, double: { neck: 1, arm: 1, side: 'double', leg: 'double' }, panel: { neck: 1, side: 'panel', leg: 'panel' }, split: { w: 1, neck: 1, arm: 1, side: 'split', leg: 'split', waist: 1 },
  yoke: { yoke: 1, hem: 2, waist: 1 }, pins: { neck: 1, arm: 1, pins: 1, hem: 1, waist: 1 }, vee: { v: 1, neck: 2, arm: 2, hem: 2 }, belt: { neck: 1, arm: 1, belt: 1, leg: 'stripe', hem: 1 }, notch: { v: 1, neck: 1, arm: 1, side: 'panel', leg: 'notch', hem: 1 }, bold: { w: 1, neck: 2, arm: 2, leg: 'panel', hem: 1, waist: 1 }, vline: { v: 1, neck: 1, side: 'stripe', leg: 'notch', waist: 1 }
};
const ERAS = [
  { to: 1980, len: .5, loose: -.15, strap: .72, hole: .78, tail: .1, sock: 'tube', shoe: 'high', d: ['plain', 'stripe', 'double', 'belt', 'vee', 'bold'] },
  { to: 1991, len: .6, loose: 0, strap: .74, hole: .78, tail: .1, sock: 'crew', shoe: 'high', d: ['stripe', 'double', 'panel', 'yoke', 'vee', 'bold', 'belt', 'plain'] },
  { to: 1995, len: .82, loose: .4, strap: .78, hole: .78, tail: .1, sock: 'crew', shoe: 'high', d: ['panel', 'pins', 'yoke', 'double', 'split', 'vee', 'vline'] },
  { to: 2009, len: 1.2, loose: 1, strap: .84, hole: .7, tail: -.09, sock: 'crew', shoe: 'high', d: ['panel', 'pins', 'yoke', 'split', 'notch', 'vline', 'double', 'bold'] },
  { to: 2015, len: 1.12, loose: .95, strap: .82, hole: .72, tail: -.06, sock: 'low', shoe: 'mid', d: ['panel', 'split', 'notch', 'vline', 'bold', 'pins', 'plain'] },
  { to: 9999, len: .88, loose: .1, strap: .76, hole: .78, tail: .1, sock: 'crew', shoe: 'low', d: ['plain', 'panel', 'notch', 'split', 'vee', 'belt', 'vline', 'stripe'] }];
const eraAt = y => ERAS.findIndex(e => y < e.to), seed = s => { let h = 2166136261; for (const x of String(s)) h = Math.imul(h ^ x.charCodeAt(0), 16777619) >>> 0; h ^= h >>> 13; h = Math.imul(h, 1540483477) >>> 0; return (h ^ h >>> 15) >>> 0; };
/* the line round a number: the trim, or if the number is in the trim already, the club's other color, or the next thing that shows against it: on a light shirt a pale shade of the number itself */
const edge = (u, other) => { const deep = hex(mix(rgb(u.c), [8, 6, 20], .62)), pale = hex(mix(rgb(u.c), rgb(u.n), .36)); return [u.t, other || u.t, ...(lab(u.c)[0] > 70 ? [pale] : [WHITE, deep]), INK].find(o => far(o, u.n) >= 32 && far(o, u.c) >= 12) || INK; };
const cut = (u, e, d, other) => { const E = ERAS[e]; return { ...u, st: { id: d + e, d, o: edge(u, other), a: far(u.t, WHITE) > 30 ? u.t : far(u.n, WHITE) > 30 ? u.n : u.c, len: E.len, loose: E.loose, strap: E.strap, hole: E.hole, tail: E.tail, sock: E.sock, shoe: E.shoe } }; };
/* where a number may lie on a shirt: its middle and its height, chest and back. t runs from the hips (0) to the shoulders (1), tall is in court pixels, wide is the share of the chest it may fill */
const NUM = { chest: { t: .52, tall: 7.8 }, back: { t: .54, tall: 8.6 }, wide: .66, from: .27, to: .81 };
/* how far down from the shoulders to the waist a neck may ever go, on any cut */
const NECK = .2;
/* WHAT COLOR IS THE SHIRT HERE: 0 body, 1 trim, 2 his own skin, 3 shorts, 4 a pinstripe, 5 the inside of a wide arm hole, cloth in the shade. x: across him, -1 to 1 at his sides. t: up him. lx: across in court pixels.
   rig.js paints with this and tools/kits.mjs holds it to the rule that a number always lies on the plain shirt */
function cloth(st, x, t, lx, back) {
  const c = st.c || CUTS[st.d] || CUTS.plain, a = Math.abs(x), w = Math.abs(lx); if (t < (st.tail == null ? .1 : st.tail)) return c.waist && t > .045 ? 1 : 3;
  if (st.tail < 0 && t < st.tail + .045) return 1;                                                     // a shirt that hangs has its hem sewn on every cut: on a dark kit it is all that parts it from the shorts
  /* THE NECK sits just under the collarbone on every cut. What tells a V from a round one is the shape of its trim, never how deep it goes: tools/number.mjs holds the depth (NECK) */
  const nw = 3.5; if (w < nw + 1.1) { const u = Math.min(1, w / nw), dip = back ? .01 : c.v ? .03 * (1 - u) : .035 * (1 - u * u), e = (st.neck || 1.075) - dip - (w > nw ? (nw - w) * .02 : 0); if (t > e && w < nw) return 2; if (c.neck && t > e - .034 * c.neck - .016 - (back ? 0 : c.v ? .085 * (1 - u) : c.w && w < 1.3 ? .06 : 0)) return 1; }
  /* THE ARM HOLES end at the armpit. A wide one hangs lower, and what shows in it there is more shirt */
  const lo = st.hole || .78; if (t > lo) { const e = 1 - Math.min(1, (t - lo) / .1) * (1 - st.strap); if (a > e) return t < .8 ? 5 : 2; if (c.arm && a > e - .062 * c.arm) return 1; }
  if (c.yoke && t > .835 + a * .02) return 1; if (c.belt && t > .15 && t < .225) return 1;
  if (c.side && a > .8) { if (c.side === 'panel') return a > .835 ? 1 : 0; if (c.side === 'stripe') return a > .84 && a < .945 ? 1 : 0; if (c.side === 'double') return a > .815 && a < .865 || a > .925 && a < .975 ? 1 : 0; return a > .9 || a < .85 ? 1 : 0; }
  if (c.pins && !(a < NUM.wide + .04 && t > NUM.from && t < NUM.to) && ((w + 1.3) % 2.6) < .62) return 4; return 0;
}
/* and the shorts: t down the leg to the hem (1), out: round to his outside (1) or his inside (-1), fwd: round to the front (1) or the back (-1) */
function leg(st, t, out, fwd) { const c = st.c || CUTS[st.d] || CUTS.plain, f = Math.abs(fwd); if (c.hem && t > 1 - .062 * c.hem - .03) return 1; if (!c.leg || out < 0) return 0; if (c.leg === 'panel') return f < .74 ? 1 : 0; if (c.leg === 'stripe') return f < .5 ? 1 : 0; if (c.leg === 'double') return f < .2 || f > .46 && f < .74 ? 1 : 0; if (c.leg === 'split') return f < .3 || f > .62 && f < .8 ? 1 : 0; return f < (t - .42) * 1.45 ? 1 : 0; }

/* YOUR THREE: away, its trim, alternate, its trim */
const OWN = { Herons: ['#0f7f86', '#ffd35a', '#8f3a24', '#ffd35a'], Foxes: ['#b8441f', '#ffe2a8', '#3b2630', '#f0a04a'], Owls: ['#5b3f92', '#ffc21a', '#1a5a48', '#ffc21a'] };
/* THE LEAGUE. From this year on: away, its trim, alternate, its trim, then what is not the usual: m, a main color that is not the away shirt, and h, a home shirt that is not white.
   A club that moved or took a new name has its own code, so its own line. The colors are the family a club is known for in those years, near enough and not a claim about any one night */
const W = WHITE, CLUB = {
  ATL: [[1974, '#c02a32', W, '#24262e', '#d8404c'], [1982, '#c02a32', '#f4c430', '#24262e', '#f4c430'], [2007, '#1c2c54', '#d04048', '#c02a32', W], [2015, '#c8283a', '#24262e', '#24262e', '#d8404c'], [2020, '#c8283a', '#f4b52e', '#24262e', '#f4b52e']],
  BUF: [[1974, '#3572ae', W, '#24262e', '#7fb2dc']],
  BOS: [[1974, '#177245', W, '#22282a', '#3fa06c']],
  CHI: [[1974, '#bf2233', '#24262e', '#24262e', '#d8404c']],
  CLE: [[1974, '#7a2140', '#f0b13a', '#24262e', '#f0b13a'], [1983, '#e0661f', W, '#22438f', '#f08a3c'], [1987, '#22438f', '#f0803a', '#e0661f', W], [1994, '#24262e', '#f0803a', '#2372a8', '#f0803a'], [2003, '#7a2140', '#f0b13a', '#1a2a4e', '#f0b13a'], [2017, '#7a2140', '#f0b13a', '#24262e', '#f0b13a']],
  DET: [[1974, '#2150a8', '#d8404c', '#bf2a3c', W], [1996, '#0f7480', '#e8a53a', '#7a2434', '#e8a53a'], [2001, '#2150a8', '#d8404c', '#bf2a3c', W]],
  GSW: [[1974, '#2150a8', '#f7c331', '#1a2a4e', '#f7c331'], [1997, '#1a2a4e', '#e07030', '#e0661f', '#1a2a4e'], [2010, '#2150a8', '#f7c331', '#363b46', '#f7c331']],
  HOU: [[1974, '#c02630', '#f7c331', '#24262e', '#f7c331'], [1995, '#1a2a4e', '#c8d0da', '#bf2a3c', '#c8d0da'], [2003, '#c02630', W, '#24262e', '#d8404c']],
  KCO: [[1974, '#2455b0', '#e04a50', '#bf2a3c', W]],
  KCK: [[1975, '#2455b0', '#e04a50', '#bf2a3c', W]],
  SAC: [[1985, '#2a66b0', '#e04a50', '#bf2a3c', W], [1994, '#24262e', '#8a6cc4', '#56388c', W, 'm#56388c'], [2002, '#56388c', '#c8d0da', '#24262e', '#8a6cc4']],
  NOJ: [[1974, '#56308c', '#f0b13a', '#1c7048', '#f0b13a']],
  UTA: [[1979, '#56308c', '#f0b13a', '#1c7048', '#f0b13a'], [1996, '#40307c', '#5fb8c8', '#24262e', '#5fb8c8'], [2004, '#1a2a4e', '#7fb2dc', '#3572ae', '#1a2a4e'], [2010, '#1a2a4e', '#f0b13a', '#1f5c40', '#f0b13a'], [2022, '#24262e', '#f4e04a', '#56308c', W]],
  LAL: [[1974, '#56308c', '#fdb927', '#24262e', '#fdb927', 'h#fdc02f']],
  MIL: [[1974, '#1c6b40', '#e04a50', '#bf2a3c', W], [1993, '#50388a', '#c8d0da', '#1c6b40', '#c8d0da'], [2006, '#1c5a3c', '#e04a50', '#b0283a', W], [2015, '#1a4a32', '#ecdcb0', '#24262e', '#ecdcb0']],
  NYK: [[1974, '#1f5cae', '#f0803a', '#e0661f', '#1f5cae'], [1979, '#1c2f62', '#d8606c', '#7a2434', W], [1983, '#1f5cae', '#f0803a', '#e0661f', '#1f5cae']],
  PHI: [[1974, '#c0283a', W, '#2450a0', W], [1997, '#24262e', '#c9a04a', '#c0283a', '#c9a04a'], [2009, '#c0283a', W, '#2450a0', W], [2015, '#2450a0', '#e04a50', '#c0283a', W]],
  PHO: [[1974, '#50308a', '#f0803a', '#e0661f', '#50308a'], [1992, '#50308a', '#f0803a', '#24262e', '#f0803a'], [2000, '#50308a', '#f0803a', '#e0661f', '#50308a'], [2013, '#50308a', '#f0803a', '#24262e', '#f0803a']],
  POR: [[1974, '#c02832', '#24262e', '#24262e', '#d8404c'], [1991, '#24262e', '#d8404c', '#c02832', W, 'm#c02832']],
  SEA: [[1974, '#1c7044', '#f7c331', '#24262e', '#f7c331'], [1995, '#1c4c3e', '#c86a4a', '#9a2c30', W], [2001, '#1c5a3c', '#f0b13a', '#24262e', '#f0b13a']],
  WSB: [[1974, '#c02a3a', W, '#26468f', W], [1987, '#26468f', '#e04a50', '#c02a3a', W]],
  WAS: [[1997, '#26508a', '#c9a04a', '#24262e', '#c9a04a'], [2011, '#c02a3a', W, '#1c2c54', '#e04a50']],
  DEN: [[1976, '#22408c', '#f7c331', '#1a2a4e', '#f7c331'], [1982, '#22408c', '#f7c331', '#3c7c4c', W], [1993, '#1c2c54', '#c9a04a', '#7a2434', '#c9a04a'], [2003, '#2f74ac', '#f7c331', '#1c2c54', '#f7c331'], [2015, '#1a2a4e', '#f7c331', '#7a2434', '#f7c331']],
  SAS: [[1976, '#24262e', '#c8d0da', '#6a737c', W]],
  IND: [[1976, '#22408c', '#f7c331', '#1a2a4e', '#f7c331'], [2005, '#1a2a4e', '#f7c331', '#2a5cb0', '#f7c331']],
  NYN: [[1976, '#22439c', '#e04a50', '#bf2a3c', W]],
  NJN: [[1977, '#22439c', '#e04a50', '#bf2a3c', W], [1997, '#1a2a4e', '#d8404c', '#b02438', W]],
  BRK: [[2012, '#24262e', W, '#646a74', W]],
  SDC: [[1978, '#3572ae', '#f0803a', '#e0661f', W]],
  LAC: [[1984, '#c02838', W, '#224c9c', W], [2015, '#c02838', W, '#24262e', W], [2024, '#1a2a4e', '#d8404c', '#c02838', W]],
  DAL: [[1980, '#1f55a8', '#4aa868', '#1c7048', W], [2001, '#1a3058', '#a8bccc', '#1f5cae', '#c8d0da'], [2010, '#1f5cae', '#c8d0da', '#1a2a4e', '#a8bccc']],
  CHH: [[1988, '#0f7c86', '#b8a0dc', '#4a3088', '#5fc0c8']],
  MIA: [[1988, '#24262e', '#d8404c', '#b02438', '#f0a040', 'm#b02438']],
  MIN: [[1989, '#1f5cae', '#5fb870', '#1f7a48', W], [1996, '#2c5480', '#8fc0a0', '#1f7a48', W], [2008, '#1f3a66', '#5fa870', '#1f7a48', W], [2017, '#1a2a4e', '#8fd03a', '#2a66b0', W]],
  ORL: [[1989, '#24262e', '#5a90d8', '#1f62b8', W, 'm#1f62b8'], [1998, '#1f5cae', '#c8d0da', '#24262e', '#5a90d8']],
  TOR: [[1995, '#56308c', '#d8404c', '#24262e', '#8a6cc4'], [2006, '#bc2438', '#c8d0da', '#24262e', '#d8404c']],
  VAN: [[1995, '#107c84', '#c86a4a', '#24262e', '#5fc0c8']],
  MEM: [[2001, '#24262e', '#5fc0c8', '#107c84', W, 'm#107c84'], [2004, '#1c2f54', '#8fb8dc', '#3f6f9c', W]],
  NOH: [[2002, '#0f7c90', '#f0b13a', '#4a3088', '#f0b13a'], [2008, '#1a6f98', '#f0b13a', '#1c2c54', '#f0b13a']],
  NOK: [[2005, '#0f7c90', '#f0b13a', '#4a3088', '#f0b13a']],
  CHA: [[2004, '#e0661f', '#22438f', '#22438f', '#f0803a'], [2010, '#1f3058', '#f0803a', '#e0661f', '#1f3058']],
  CHO: [[2014, '#38287c', '#30b0bc', '#0f7c8c', W]],
  OKC: [[2008, '#1f6cb4', '#f0803a', '#1a2a4e', '#f0803a']],
  NOP: [[2013, '#1a2a4e', '#c9a04a', '#b0283a', '#c9a04a']]
};
/* a club nobody has heard of gets a pair by its name, always the same one */
const SPARE = [['#1c7048', '#f0b13a', '#24262e'], ['#22438f', '#f0803a', '#7a2434'], ['#7a2140', '#c8d0da', '#1a2a4e'], ['#0f7480', '#f0803a', '#40307c'], ['#50388a', '#f7c331', '#24262e'], ['#bf2a3c', '#ecdcb0', '#1a2a4e']];
/* worn when neither of a visitor's own will do. The two are so far from each other that no one floor is near both */
const SAFE = [uni('#2b2d38', '#e9e4d6'), uni('#8f2436', '#f3e2c4')];

const made = {}, safes = {}, eraOf = (k, y) => { const l = CLUB[k]; let e = l[0]; for (const q of l) if (y >= q[0]) e = q; return e; };
function of(club, year) {
  const k = typeof club === 'string' ? club : club.name, kit = club.kit, e = !kit && CLUB[k] ? eraOf(k, year) : null, E = eraAt(year == null || isNaN(year) ? 1984 : +year), id = (e ? k + e[0] : k + (kit || [club.c || '', club.t || '']).join('')) + '~' + E; if (made[id]) return made[id];
  let q = e ? e.slice(1) : kit || OWN[k]; if (!q) { let h = 7; for (const x of String(k)) h = h * 31 + x.charCodeAt(0) >>> 0; const p = SPARE[h % SPARE.length]; q = [club.c || p[0], club.t || p[1], p[2], club.t || p[1]]; }
  const x = f => { const v = q.slice(4).find(s => s[0] === f); return v && v.slice(1); }, main = x('m') || q[0], h = x('h') || WHITE;
  /* home and away are one cut in two colors, as they are sewn. The alternate is another */
  const D = ERAS[E].d, i = seed(k + (e ? e[0] : 0) + ERAS[E].to) % D.length, j = (i + 1 + seed(k + 'alt' + E) % (D.length - 1)) % D.length;
  return made[id] = { home: cut(uni(h, contrast(main, h) > 2 ? main : q[2], main, q[0]), E, D[i], q[1]), away: cut(uni(q[0], q[1], q[1], WHITE), E, D[i]), alt: cut(uni(q[2], q[3], q[3], WHITE), E, D[j]), main, from: e ? e[0] : 0 };
}
/* THE FLOOR they stand on: the boards, the lane, which is the host's main color with the wood showing through, and the circle in the middle, which is that color plain (court.js paints them the same way).
   A black or navy club paints its lane a shade up, so a man in dark never sinks into it. No host: a floor of plain boards */
const WOOD = ['#e0a562', '#a9652f'], BOARDS = hex(mix(rgb(WOOD[0]), rgb(WOOD[1]), .1)), paint = main => { let c = main; for (let k = .04; lab(c)[0] < 33 && k < 1; k += .04) c = hex(mix(rgb(main), [255, 255, 255], k)); return c; }, lane = main => hex(mix(mix(rgb(paint(main)), [255, 255, 255], .06), rgb(BOARDS), .22)), floor = (host, year) => host ? [BOARDS, lane(of(host, year).main), paint(of(host, year).main)] : [BOARDS];
const safe = year => { const E = eraAt(+year || 1984); return safes[E] || (safes[E] = SAFE.map((u, i) => cut(u, E, ['plain', 'vee'][i]))); };
const clear = (u, F) => F.every(f => far(u.c, f) >= RULE.floor), apart = (a, b) => far(a.c, b.c) >= RULE.pair && gap(a.c, b.c) >= RULE.light;
/* THE PICKER. Home wears home. The visitor wears the first of these that is far from the home shirt, the boards and the paint: away, alternate, the two safe ones. neutral: nobody's floor */
function tonight(host, guest, year, neutral) {
  const home = of(host, year).home, g = of(guest, year), F = floor(neutral ? null : host, year), Z = safe(year), L = [['away', g.away], ['alt', g.alt], ['safe', Z[0]], ['safe', Z[1]]], [how, away] = L.find(([, u]) => apart(u, home) && clear(u, F)) || L[2]; return { home, away, how, floor: F };
}
/* a crowd all in black is a hole in the picture: then it is the club's other color, or white */
const crowd = (club, year) => { const k = of(club, year); return [k.main, k.away.c, k.alt.c].find(c => lab(c)[0] >= 30) || k.home.c; };
/* THE OFFICIALS. Black and white stripes until STRIPES, then a plain shirt with a dark yoke: ours, and nobody's badge on it. mean: what a shirt comes to from the seats. A plain one is the first of
   the greys that is far enough from both clubs tonight (CREW_FAR, and tools/kits.mjs asks again). Three of them have worked a game since 1988, and for one season before it. Until then there were two */
const STRIPES = 1995, CREW_FAR = 20, CREW = { stripe: { c: '#f3f1e8', t: '#1e1d27', mean: '#8c8b8e' }, plain: [['#a4a9b4', '#2b2d38'], ['#7f8694', '#1e2029'], ['#c3c7cf', '#2b2d38']] }, TROUSERS = '#26252f';
const crewSize = year => year >= 1988 || year === 1978 ? 3 : 2, crew = (year, a, b) => { if (year < STRIPES) return { ref: 'stripe', c: CREW.stripe.c, t: CREW.stripe.t, s: TROUSERS, mean: CREW.stripe.mean, size: crewSize(year) }; const near = q => Math.min(far(q[0], a.c), far(q[0], b.c)), q = CREW.plain.find(q => near(q) >= CREW_FAR) || CREW.plain.slice().sort((x, y) => near(y) - near(x))[0]; return { ref: 'plain', c: q[0], t: q[1], s: TROUSERS, mean: q[0], size: crewSize(year) }; };
/* THE HEAD COACH'S WARDROBE, wherever he is drawn as a figure: on the sideline and when he talks to you. n: which of the suits of his day. The seventies are brown and green and wide in the tie, then it is dark
   suits with a tie in the club's color, and from 2020 the club's own warm up. In the gym he wears the club's polo, like his staff */
const SUITS = [[1984, ['#6b4a33', '#51603f', '#7a5a38', '#3f4a5c']], [2020, ['#2f3548', '#4a4450', '#3a4a52', '#544a44']]], coat = (year, u, n) => { const l = SUITS.find(q => year < q[0]), bright = contrast(u.c, WHITE) < 2 ? u.t : u.c; return l ? { c: l[1][(n || 0) % l[1].length], t: contrast(u.t, WHITE) < 1.15 ? u.c : u.t } : { c: hex(mix(rgb(bright), [20, 18, 32], .35)), t: contrast(u.t, WHITE) < 1.15 ? u.c : u.t }; };
/* somebody else's building: its lane, its seats and its boards. Only the town is written on it */
const house = (code, city, year) => { const k = of(code, year); return { city, name: city, c: paint(k.main), t: [k.away.t, k.away.n, WHITE].find(t => contrast(t, paint(k.main)) > 1.8) || WHITE }; };
const api = { crew, crewSize, coat, CREW, CREW_FAR, STRIPES, of, tonight, crowd, house, floor, paint, far, gap, contrast, lab, apart, clear, RULE, NECK, WOOD, CLUB, OWN, SAFE, CUTS, ERAS, NUM, cloth, leg, cut, uni, main: (club, year) => of(club, year).main };
root.KITS = api; if (typeof module !== 'undefined') module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
