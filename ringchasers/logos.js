/* RING CHASERS: THE LOGO KIT. A club's logo is an emblem, bare, with an extra behind it or none and a ribbon with its letters or its name under it or none, all in its two colors. Never a shape round it (the owner's call).
   The pieces are the owner's art, cut by tools/logos.py (logo-map.js says how large each is). Each is a file of its own, so a page loads only the ones a logo on it needs, and the whole kit comes with the club maker.
   A piece is held as numbers and not as a canvas, one a pixel: which of the club's shades goes there. So a color is never guessed from a picture, and nothing pink is ever left.
   The top half is rules and runs in node (tools/logos.mjs). The bottom half paints.

     cl.em, cl.ex, cl.tx            the emblem (EMBLEM in club-maker.js), the extra (EXTRA, or none), and the ribbon: abbr, name or none
     LOGO.shades(m, s)              the club's colors as they are in a logo, and what a word on the ribbon is in
     LOGO.draw(cl, px, o)           the logo in a square of px pixels of the screen, on a canvas. o.small: the emblem alone, for where it is tiny. o.line: how thick the light line round it is, 0 for none. It paints itself later if a piece is still on its way
     LOGO.need(clubs, all)          a promise: every piece these clubs need is here
     LOGO.at(cl, u, v)              the color at a spot of it, 0 to 1 each way, or null: for a floor or a wall that is painted a pixel at a time */
(function (root) {
if (!root.LOGO_MAP && typeof require !== 'undefined') require('./logo-map.js');
const K = root.KITS || (typeof require !== 'undefined' ? require('./kits.js') : null), rgb = h => { const n = parseInt(h.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; }, hex = c => '#' + c.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join(''), mix = (a, b, t) => { const p = rgb(a), q = rgb(b); return hex(p.map((v, i) => v + (q[i] - v) * t)); };
const INK = '#12131c', PAPER = '#fffaf0';

/* ---------- THE COLORS. A shirt has to carry a white number and a panel has to be dark. A logo has neither to do, so gold is gold here and not brown. A word for each color in COLORS (club-maker.js) ---------- */
const TINT = { red: '#dc2f38', maroon: '#8f2347', rose: '#e8487f', plum: '#b13aa0', purple: '#7547c4', indigo: '#4c40b4', navy: '#24457e', royal: '#2867dc', sky: '#58b7f0', teal: '#119ba2', green: '#1d9e59', forest: '#22694a', lime: '#8bd130', neon: '#39f51c', olive: '#8d9a2b', gold: '#ffc02c', orange: '#f77b1b', rust: '#ba4a1f', brown: '#835330', black: '#3a3d4b', silver: '#b3becb', white: '#fbf7ee' };
const EXTRA = { none: 'Nothing', ball: 'Ball', hoop: 'Hoop', wings: 'Wings', laurels: 'Laurels', stars: 'Stars', xbolts: 'Crossed bolts', vbolts: 'Bolts', speed: 'Speed lines' }, RIBBON = { none: 'None', abbr: 'Letters', name: 'Name' };
const has = (o, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k), wordy = cl => cl.tx === 'abbr' || cl.tx === 'name';
/* a color as light, itself and shaded, the way the art has it */
const ramp = c => { const l = K.lab(c)[0]; return [mix(c, '#ffffff', l > 88 ? .7 : l < 34 ? .3 : .36), c, mix(c, l > 88 ? '#8d93a8' : '#0b0a1c', l > 88 ? .3 : .34)]; };
const made = {};
function shades(m, s) {
  const key = m + '.' + s; if (made[key]) return made[key]; const M = TINT[m] || TINT.teal; let T = TINT[s] || TINT.gold;
  /* two colors too near each other are one color: the second goes lighter, or darker, until they are two */
  if (K.far(M, T) < 26) for (let k = .08, q; k < .8; k += .08) if ((q = [mix(T, '#ffffff', k), mix(T, INK, k)].find(c => K.far(M, c) >= 26))) { T = q; break; }
  return made[key] = { main: M, two: T, word: [PAPER, INK].sort((a, b) => K.contrast(b, M) - K.contrast(a, M))[0] };
}
/* one of the three the game comes with, or your own */
const HOUSE = { heron: { m: 'teal', s: 'gold', em: 'heron', ex: 'none', tx: 'none' }, fox: { m: 'orange', s: 'white', em: 'fox', ex: 'none', tx: 'none' }, owl: { m: 'purple', s: 'gold', em: 'owl', ex: 'none', tx: 'none' } };
/* A CLUB FROM AN OLDER SAVE has an emblem from the days they were drawn in code. Most have a namesake here and keep their key. The rest go to the one nearest to them. The shape it stood on (sh, fr) is let go, but a badge with a ribbon keeps the ribbon */
const OLD = { whale: 'shark', fish: 'shark', anvil: 'hammer', key: 'gear', ax: 'lumber', moon: 'owl', rain: 'bolt', comet: 'rocket', stripes: 'peak' }, before = o => o.fr !== undefined || o.sh !== undefined || o.ex === 'ribbon';
/* what a club says its logo is, made sound. It takes nothing on trust, because a save can say anything */
const parts = o => { const em = has(OLD, o.em) ? OLD[o.em] : typeof o.em === 'string' && has(root.LOGO_MAP, 'e_' + o.em) ? o.em : 'peak', tied = o.fr === 'banner' || o.ex === 'ribbon', tx = has(RIBBON, o.tx) ? o.tx : tied ? 'abbr' : 'none'; return { em, ex: has(EXTRA, o.ex) ? o.ex : 'none', tx: before(o) && !tied ? 'none' : tx }; };
/* does it have a logo at all? The real clubs of the league do not */
const mine = cl => !!(cl && (cl.em || has(HOUSE, cl.mark))), of = cl => cl.em ? !before(cl) && has(EXTRA, cl.ex) && has(RIBBON, cl.tx) ? cl : { ...cl, ...parts(cl) } : { ...cl, ...(HOUSE[cl.mark] || HOUSE.heron) };

/* ---------- WHERE EVERYTHING STANDS. The emblem is 300 across, its middle at 0, 0 ---------- */
/* an extra: how large, how far off the middle of the emblem (x and y in parts of it), and 1 for what is in front of it. Then y where there is a ribbon: it hangs out under the middle of that. A ball right behind an emblem is only a disc round it, and the owner wants no shapes: so the ball lies at its foot */
const WITH = { ball: [.46, .36, .36, 1, .74], hoop: [.72, 0, .7, 0, .78], wings: [1.5, 0, .02], laurels: [1.4, 0, .08], stars: [.8, 0, -.6], xbolts: [1.36, 0, .02], vbolts: [1.4, 0, -.06], speed: [1, -.5, .04] }, TIED = [1.05, 0, .56];
/* the layers of a logo from the back to the front, each { k: the piece, x, y, w, t }, and the box they fill */
function plan(cl0, small) {
  const cl = of(cl0), M = root.LOGO_MAP, E = M['e_' + cl.em], L = [], put = (k, p, cx, cy, z) => L.push({ k, x: cx - p.w * z / 2, y: cy - p.t * z / 2, w: p.w * z, t: p.t * z, p }), e = 300 / Math.max(E.w, E.t) * (E.w > E.t * 1.3 ? 1.08 : 1), W = E.w * e, H = E.t * e, X = !small && WITH[cl.ex], R = !small && wordy(cl);
  const lay = () => { const p = M['x_' + cl.ex]; put('x_' + cl.ex, p, (R && X[4] ? 0 : X[1]) * W, (R && X[4] || X[2]) * H, 300 * X[0] / (cl.ex === 'hoop' ? p.w : Math.max(p.w, p.t))); }, front = X && X[3] && !R;
  if (X && !front) lay(); put('e_' + cl.em, E, 0, 0, e); if (front) lay(); if (R) { const p = M.x_ribbon; put('x_ribbon', p, 0, TIED[2] * H, 300 * TIED[0] / p.w); }
  const x0 = Math.min(...L.map(l => l.x)), y0 = Math.min(...L.map(l => l.y)), x1 = Math.max(...L.map(l => l.x + l.w)), y1 = Math.max(...L.map(l => l.y + l.t)); return { L, box: [x0, y0, x1 - x0, y1 - y0] };
}
/* the pieces a club's logo is made of */
const pieces = cl0 => { const cl = of(cl0); return ['e_' + cl.em, cl.ex !== 'none' && 'x_' + cl.ex, wordy(cl) && 'x_ribbon'].filter(Boolean); };

const LOGO = root.LOGO = { OLD, RIBBON, parts, mine, TINT, EXTRA, HOUSE, INK, PAPER, WITH, shades, ramp, plan, pieces, of, wordy, has };
if (typeof module !== 'undefined') module.exports = LOGO;
if (!root.document) return;

/* ---------- LOADING ---------- */
const doc = root.document, held = {}, got = {}, wait = [], src = k => { const f = `assets/logos/${k}.webp`; return root.INLINE && INLINE[f] || `${f}?h=${LOGO_MAP[k].h}`; };
const fetch1 = k => new Promise((ok, no) => { const im = new Image(); im.onload = () => { const c = doc.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0); const d = g.getImageData(0, 0, im.width, im.height).data, o = new Uint8Array(im.width * im.height); for (let i = 0; i < o.length; i++) o[i] = Math.round(d[i * 4] / 20); held[k] = o; c.width = c.height = 0; ok(); }; im.onerror = no; im.src = src(k); });
const load = k => got[k] || (got[k] = fetch1(k).catch(() => new Promise(r => setTimeout(r, 900)).then(() => fetch1(k))).then(() => { for (const w of wait.slice()) if (w.ks.every(q => held[q])) { wait.splice(wait.indexOf(w), 1); w.f(); } }, () => { got[k] = null; }));
/* every piece there is, one at a time: fifty four pictures opened at once held the page */
let round = 0; const gather = () => { if (round) return; round = 1; const l = Object.keys(LOGO_MAP).filter(k => !got[k]), go = () => { const k = l.shift(); if (!k) return; load(k).then(() => setTimeout(go, 16)); }; go(); };
const ready = cl => pieces(cl).every(k => held[k]), need = (l, all) => Promise.all([...new Set([].concat(l || []).filter(Boolean).flatMap(pieces).concat(all ? Object.keys(LOGO_MAP) : []))].map(load));

/* ---------- PAINTING ---------- */
/* the eleven numbers of tools/logos.py, for a layer: ink, white, pale, gray, three of the main color, three of the second, the band */
const inks = sh => [INK, '#ffffff', '#dfe3ea', '#aab0bf', ...ramp(sh.main), ...ramp(sh.two), sh.main].map(rgb);
/* a word on a band that hangs in a curve: the game's own pixel letters, each as high as the band is under its middle */
function words(cl, l, z, s) {
  const B = l.p.band, G = root.HOME && HOME.glyphs; if (!B || !G || cl.tx === 'none') return null; const k = l.w / l.p.w, bw = (B[2] - B[0]) * .9, bh = Math.min(...l.p.rows.slice(3, -3).map(r => r[1] - r[0])), cols = t => G(t).length, name = (cl.name || '').toUpperCase(), abbr = (cl.abbr || (cl.name || '').slice(0, 3)).toUpperCase(), size = t => Math.min(bw / cols(t), bh * .66 / 5);
  /* the whole name when it asks for it and can still be read, else the letters */
  const t = cl.tx === 'name' && size(name) * k * z >= 1.15 ? name : abbr, px = size(t); if (px * k * z < .8) return null; const c = G(t), mid = []; for (let i = 0; i < c.length;) { let j = i; while (j < c.length && c[j].some(Boolean)) j++; for (let q = i; q < j; q++) mid[q] = (i + j) / 2; mid[j] = j + .5; i = j + 1; } return { g: c, mid, px, B, rows: l.p.rows, col: rgb(s.word) };
}
/* it all as numbers: a square of px by px, straight alpha. line: how thick the light line round it is, in pixels */
const run = g => { let r = g.next(); while (!r.done) r = g.next(); return r.value; }, paint = (...a) => run(paintIn(...a));
/* the loops are plain functions and the one that stops between them (yield) only calls them: a loop inside it would run several times slower */
function* paintIn(cl0, px, o) {
  const cl = of(cl0), s = shades(cl.m, cl.s), P = plan(cl, o.small), line = o.line == null ? Math.max(1, px * .016) : o.line, room = px - 2 * line, z = Math.min(room / P.box[2], room / P.box[3]), ox = (px - P.box[2] * z) / 2 - P.box[0] * z, oy = (px - P.box[3] * z) / 2 - P.box[1] * z, R = new Float32Array(px * px * 4);
  for (const l of P.L) {
    const D = held[l.k], C = inks(s), W = l.p.w, H = l.p.t, k = l.w / W * z, X = l.x * z + ox, Y = l.y * z + oy, x0 = Math.max(0, Math.floor(X)), y0 = Math.max(0, Math.floor(Y)), x1 = Math.min(px, Math.ceil(X + W * k)), y1 = Math.min(px, Math.ceil(Y + H * k)), word = words(cl, l, z, s);
    const at = word && ((u, v) => { const c = word.g, w = c.length * word.px, q = (u - (word.B[0] + word.B[2] - w) / 2) / word.px, i = Math.floor(q); if (i < 0 || i >= c.length) return false; const f = ((word.B[0] + word.B[2] - w) / 2 + word.mid[i] * word.px - word.B[0]) / (word.B[2] - word.B[0]) * (word.rows.length - 1), a = Math.max(0, Math.min(word.rows.length - 2, Math.floor(f))), m = j => (word.rows[Math.min(word.rows.length - 3, Math.max(2, j))][0] + word.rows[Math.min(word.rows.length - 3, Math.max(2, j))][1]) / 2, mid = m(a) + (m(a + 1) - m(a)) * (f - a), j = Math.floor((v - mid) / word.px + 2.5); return j >= 0 && j < 5 && c[i][j]; });
    /* what each column covers of the piece, once: from which of its pixels, to which, and how much of the first and the last */
    const span = (n0, n1, at0, size) => { const F = new Int32Array(n1 - n0), T = new Int32Array(n1 - n0), a = new Float64Array(n1 - n0), b = new Float64Array(n1 - n0); for (let i = n0; i < n1; i++) { const q = i - n0; a[q] = Math.max(0, (i - at0) / k); b[q] = Math.min(size, (i + 1 - at0) / k); F[q] = Math.floor(a[q]); T[q] = Math.ceil(b[q]); } return { F, T, a, b }; }, U = span(x0, x1, X, W), V = span(y0, y1, Y, H), col = new Float64Array(39); C.forEach((c, i) => { col[i * 3 + 3] = c[0]; col[i * 3 + 4] = c[1]; col[i * 3 + 5] = c[2]; }); if (word) { col[36] = word.col[0]; col[37] = word.col[1]; col[38] = word.col[2]; }
    const rows = (from, to) => { for (let y = from; y < to; y++) { const j = y - y0, vf = V.F[j], vt = V.T[j], va = V.a[j], vb = V.b[j]; for (let x = x0; x < x1; x++) {
      const i = x - x0, uf = U.F[i], ut = U.T[i], ua = U.a[i], ub = U.b[i]; let r = 0, g = 0, b = 0, a = 0; for (let v = vf; v < vt; v++) { const wy = (vb < v + 1 ? vb : v + 1) - (va > v ? va : v); if (wy <= 0) continue; for (let u = uf, o_ = v * W + uf; u < ut; u++, o_++) { let q = D[o_]; if (!q) continue; const m = wy * ((ub < u + 1 ? ub : u + 1) - (ua > u ? ua : u)); if (m <= 0) continue; if (word && q === 11 && at(u + .5, v + .5)) q = 12; q *= 3; r += col[q] * m; g += col[q + 1] * m; b += col[q + 2] * m; a += m; } }
      if (!a) continue; const n = Math.min(1, a * k * k), p = (y * px + x) * 4, h = 1 - n; R[p] = R[p] * h + r / a * n; R[p + 1] = R[p + 1] * h + g / a * n; R[p + 2] = R[p + 2] * h + b / a * n; R[p + 3] = R[p + 3] * h + n;
    } } }; for (let y = y0; y < y1; y += 6) { rows(y, Math.min(y1, y + 6)); yield; }
  }
  /* THE LIGHT LINE ROUND IT ALL: the dark outline is lost on a dark wall, and this is what a badge on a dark jacket has. On a white page it is not seen at all.
     It goes out from the edge of the logo, and only from there. It used to be looked for round every pixel there is, 290 places each, and that was most of a second on every tap */
  if (line > 0) { const n = Math.ceil(line), c = rgb(o.edge || PAPER), A = new Float32Array(px * px), off = []; for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) { const w = Math.min(1, line + .5 - Math.hypot(i, j)); if (w > 0) off.push(i, j, w); }
    const al = (x, y) => x < 0 || y < 0 || x >= px || y >= px ? 0 : R[(y * px + x) * 4 + 3];
    const out = (from, to) => { for (let y = from; y < to; y++) for (let x = 0; x < px; x++) { const a = R[(y * px + x) * 4 + 3]; if (!a || a > .999 && al(x - 1, y) > .999 && al(x + 1, y) > .999 && al(x, y - 1) > .999 && al(x, y + 1) > .999) continue; for (let i = 0; i < off.length; i += 3) { const X = x + off[i], Y = y + off[i + 1]; if (X < 0 || Y < 0 || X >= px || Y >= px) continue; const q = a * off[i + 2], p = Y * px + X; if (q > A[p]) A[p] = q; } } }; for (let y = 0; y < px; y += 6) { out(y, Math.min(px, y + 6)); yield; }
    for (let i = 0; i < A.length; i++) { const p = i * 4, a = A[i] * (1 - R[p + 3]); if (a <= 0) continue; for (let q = 0; q < 3; q++) R[p + q] += c[q] * a; R[p + 3] += a; } }
  return R;
}
const shelf = root.PPL.shelf(9e5), id = (cl0, px, o) => { const cl = of(cl0); return [cl.m, cl.s, cl.em, o.small ? '' : cl.ex, !o.small && wordy(cl) ? cl.tx + cl.name + cl.abbr : '', px, o.line, o.edge].join(); };
const lay = (c, px, R) => { const g = c.getContext('2d'), im = g.createImageData(px, px), D = im.data; for (let i = 0; i < R.length; i += 4) { const a = R[i + 3]; if (!a) continue; D[i] = R[i] / a; D[i + 1] = R[i + 1] / a; D[i + 2] = R[i + 2] / a; D[i + 3] = a * 255; } g.putImageData(im, 0, 0); };
function* ontoIn(c, cl, px, o) { const R = yield* paintIn(cl, px, o); yield; if (c.width !== px || c.height !== px) { c.width = px; c.height = px; } lay(c, px, R); }
const onto = (c, cl, px, o) => run(ontoIn(c, cl, px, o));
/* until its pieces are here */
function* here(cl) { if (!ready(cl)) need(cl); while (!ready(cl)) yield 1; }
/* THE SAME TWO WAYS, FOR A PAGE THAT IS BEING TAPPED: straight onto a canvas that is on the page and stays there. Nothing is kept, and no canvas is made. on: now, as small as you ask (it is drawn large). onIn: in slices */
const px_ = v => Math.max(4, Math.round(v)), on = (c, cl, px, o) => { if (!ready(cl)) { need(cl); return false; } onto(c, cl, px_(px), o || {}); return true; };
function* onIn(c, cl, px, o) { yield* here(cl); yield* ontoIn(c, cl, px_(px), o || {}); }
/* what draw gives, made in slices and kept for it */
function* drawIn(cl, px, o) { o = o || {}; px = px_(px); yield* here(cl); const key = id(cl, px, o); if (!shelf.get(key)) { const c = PPL.cv(px, px); yield* ontoIn(c, cl, px, o); shelf.set(key, c); } }
function draw(cl, px, o) {
  o = o || {}; px = Math.max(4, Math.round(px)); const key = id(cl, px, o), had = shelf.get(key); if (had && had.width) return had; const c = PPL.cv(px, px);
  if (ready(cl)) onto(c, cl, px, o); else { c.late = []; const cl1 = { ...of(cl) }; wait.push({ ks: pieces(cl1), f: () => { onto(c, cl1, px, o); for (const k of c.late) if (k.width) { const g = k.getContext('2d'); g.clearRect(0, 0, k.width, k.height); g.drawImage(c, 0, 0, k.width, k.height); } c.late = null; } }); need(cl1); }
  return shelf.set(key, c);
}
/* ---------- FOR A FLOOR OR A WALL ---------- */
const flats = {}; const flat = (cl, n, o) => { const k = id(cl, n, o); if (flats[k]) return flats[k]; if (!ready(cl)) return null; const l = Object.keys(flats); if (l.length > 5) delete flats[l[0]]; return flats[k] = paint(cl, n, o); };
const at = (cl, u, v, n, o) => { n = n || 64; if (!(u >= 0 && u < 1 && v >= 0 && v < 1)) return null; const R = flat(cl, n, o || {}); if (!R) return null; const p = (Math.floor(v * n) * n + Math.floor(u * n)) * 4, a = R[p + 3]; return a < .04 ? null : [R[p] / a, R[p + 1] / a, R[p + 2] / a, a]; };
/* THE MIDDLE OF THE COURT: the logo laid down on it, as wide as w in the court's own pixels and squeezed by k, at n of the screen's pixels to one, with the boards showing through a little. sc: how much wide things grow a pixel nearer */
function* floorIn(cl, w, k, sc, n) { const N = Math.round(w * n), key = ['floor', id(cl, N, {}), k.toFixed(3), sc, n].join(), had = shelf.get(key); if (had && had.width) return had; if (!ready(cl)) { need(cl); return null; } const H = Math.round(N * k), W = Math.ceil(N * (1 + sc * H / n / 2) / 2) * 2, c = PPL.cv(W, H), g = c.getContext('2d'), s = PPL.cv(N, N); yield* ontoIn(s, cl, N, {}); yield; g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.globalAlpha = .93; for (let y = 0; y < H; y++) { const z = N * (1 + sc * (y - H / 2) / n); g.drawImage(s, 0, y / H * N, N, N / H, (W - z) / 2, y, z, 1); } s.width = s.height = 0; return shelf.set(key, c); }
const floor = (...a) => run(floorIn(...a));
/* A SHIRT, laid flat, with the logo on the chest and the number moved down under it. u: a uniform out of kits.js. px: how wide */
const pixels = q => { const c = PPL.cv(q.width, q.height), g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(q, 0, 0); const d = g.getImageData(0, 0, c.width, c.height); c.width = c.height = 0; return d; };
/* the shirt with its number moved down. The last one is kept as numbers: while you try logos it is the same shirt */
let last = {}; const plainShirt = (u, no, px) => {
  const k = [u.c, u.n, u.t, u.st.id, no, px].join(); if (last.k === k) return last.E; const z = px / 26, a = COURT.heldUp(u, no, z), e = COURT.heldUp(u, '', z), W = a.width, H = a.height, A = pixels(a).data, E = pixels(e), D = E.data, B = D.slice(), dy = Math.round(H * .2);
  for (let y = 0; y + dy < H; y++) for (let x = 0; x < W; x++) { const p = (y * W + x) * 4, q = p + dy * W * 4; if (A[p] !== B[p] || A[p + 1] !== B[p + 1] || A[p + 2] !== B[p + 2]) { D[q] = A[p]; D[q + 1] = A[p + 1]; D[q + 2] = A[p + 2]; } } last = { k, E }; return E;
};
const shirt = (cl, u, no, px) => {
  const key = ['shirt', id(cl, px, { small: 1 }), u.c, u.t, u.st.id, no, ready(cl)].join(), had = shelf.get(key); if (had && had.width) return had; const E = plainShirt(u, no, px), W = E.width, H = E.height, c = PPL.cv(W, H), g = c.getContext('2d'), l = Math.round(px * .34); g.putImageData(E, 0, 0);
  const sew = q => g.drawImage(q, Math.round((W - l) / 2), Math.round(H * .15)), q = draw(cl, l, { small: 1 }); if (!q.late) sew(q); else { c.late = []; need(cl).then(() => { if (q.late || !c.width) return; sew(q); for (const k of c.late) if (k.width) k.getContext('2d').drawImage(c, 0, 0); c.late = null; }); } return shelf.set(key, c);
};
Object.assign(LOGO, { plainShirt, floor, floorIn, shirt, on, onIn, drawIn, here, gather, need, ready, load, draw, at });
})(typeof window !== 'undefined' ? window : globalThis);
