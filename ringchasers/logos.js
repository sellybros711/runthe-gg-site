/* RING CHASERS: THE LOGO KIT. A club's logo is an emblem, a frame round it or none, an extra with it or none, and a word on the ribbon if it has one, all in its two colors.
   The pieces are the owner's art, cut by tools/logos.py (logo-map.js says how large each is). Each is a file of its own, so a page loads only the ones a logo on it needs, and the whole kit comes with the club maker.
   A piece is held as numbers and not as a canvas, one a pixel: which of the club's shades goes there. So a color is never guessed from a picture, and nothing pink is ever left.
   The top half is rules and runs in node (tools/logos.mjs). The bottom half paints.

     cl.em, cl.fr, cl.ex, cl.tx     the emblem (EMBLEM in club-maker.js), the frame (FRAME, or none), the extra (EXTRA, or none), and what is on the ribbon: abbr, name or none
     LOGO.shades(m, s)              the club's colors as they are in a logo, and what a frame is filled with
     LOGO.draw(cl, px, o)           the logo in a square of px pixels of the screen, on a canvas. o.small: without the extra, for where it is tiny. It paints itself later if a piece is still on its way
     LOGO.need(clubs, all)          a promise: every piece these clubs need is here
     LOGO.at(cl, u, v)              the color at a spot of it, 0 to 1 each way, or null: for a floor or a wall that is painted a pixel at a time */
(function (root) {
if (!root.LOGO_MAP && typeof require !== 'undefined') require('./logo-map.js');
const K = root.KITS || (typeof require !== 'undefined' ? require('./kits.js') : null), rgb = h => { const n = parseInt(h.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; }, hex = c => '#' + c.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join(''), mix = (a, b, t) => { const p = rgb(a), q = rgb(b); return hex(p.map((v, i) => v + (q[i] - v) * t)); };
const INK = '#12131c', PAPER = '#fffaf0', COAL = '#23242f', STEEL = '#97a3b6';

/* ---------- THE COLORS. A shirt has to carry a white number and a panel has to be dark. A logo has neither to do, so gold is gold here and not brown. A word for each color in COLORS (club-maker.js) ---------- */
const TINT = { red: '#dc2f38', maroon: '#8f2347', rose: '#e8487f', plum: '#b13aa0', purple: '#7547c4', indigo: '#4c40b4', navy: '#24457e', royal: '#2867dc', sky: '#58b7f0', teal: '#119ba2', green: '#1d9e59', forest: '#22694a', lime: '#8bd130', olive: '#8d9a2b', gold: '#ffc02c', orange: '#f77b1b', rust: '#ba4a1f', brown: '#835330', black: '#3a3d4b', silver: '#b3becb', white: '#fbf7ee' };
const FRAME = { none: 'No frame', shield: 'Shield', round: 'Round', hex: 'Hexagon', diamond: 'Diamond', point: 'Pointed', arch: 'Arch', burst: 'Sunburst', hoops: 'Basketball', banner: 'Ribbon badge' };
const EXTRA = { none: 'Nothing', ball: 'Ball', spin: 'Turned ball', balls: 'Two balls', hoop: 'Hoop', wings: 'Wings', laurels: 'Laurels', stars: 'Stars', xbolts: 'Crossed bolts', vbolts: 'Bolts', speed: 'Speed lines', ribbon: 'Ribbon' };
const has = (o, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k), wordy = cl => cl.fr === 'banner' || cl.ex === 'ribbon';
/* a color as light, itself and shaded, the way the art has it */
const ramp = c => { const l = K.lab(c)[0]; return [mix(c, '#ffffff', l > 88 ? .7 : l < 34 ? .3 : .36), c, mix(c, l > 88 ? '#8d93a8' : '#0b0a1c', l > 88 ? .3 : .34)]; };
/* WHAT A FRAME IS FILLED WITH, so the emblem in it never sinks into it. In this order, and the first that the main color stands clear of, with a rim and a second color that can be told from it:
     dark    a deep shade of the darker of the two. Of a yellow or an orange that is mud, so those get coal
     second  the second color, when the main one is too dark for that
     paper   white
   CLEAR: how far the main color has to be from it, to the eye (delta E) and in lightness alone. Most of an emblem is the main color, so that one counts.
   The rim lies between two dark lines, so it is the first of the two that is neither the fill nor nearly ink, or else white, or steel on white */
const CLEAR = { far: 34, gap: 22 }, clear = (a, b) => K.far(a, b) >= CLEAR.far && K.gap(a, b) >= CLEAR.gap;
const made = {};
function shades(m, s) {
  const key = m + '.' + s; if (made[key]) return made[key]; const M = TINT[m] || TINT.teal; let T = TINT[s] || TINT.gold;
  /* two colors too near each other are one color: the second goes lighter, or darker, until they are two */
  if (K.far(M, T) < 26) for (let k = .08, q; k < .8; k += .08) if ((q = [mix(T, '#ffffff', k), mix(T, INK, k)].find(c => K.far(M, c) >= 26))) { T = q; break; }
  const low = K.lab(M)[0] <= K.lab(T)[0] ? M : T, [, a, b] = K.lab(low), mud = b > 25 && b > Math.abs(a) * .8 && a > -25 || K.lab(low)[0] > 72, deep = mud ? COAL : mix(low, '#0a0a1a', K.lab(low)[0] > 60 ? .8 : .72), word = [PAPER, INK].sort((a, b) => K.contrast(b, M) - K.contrast(a, M))[0],
    rimOn = f => [T, M, PAPER, STEEL].find(c => K.far(c, f) >= 26 && K.far(c, INK) >= 30),
    /* the second color as it is on an emblem in a frame: where it is the fill, or near it, it goes lighter or darker until it is not */
    inOn = f => { if (K.far(T, f) >= 30) return T; for (let k = .06, q; k < .95; k += .06) if ((q = [mix(T, '#ffffff', k), mix(T, INK, k)].find(c => K.far(c, f) >= 30 && K.far(c, M) >= 26))) return q; return null; };
  const fill = [deep, T, PAPER].find(f => clear(M, f) && rimOn(f) && inOn(f)) || PAPER, how = fill === deep ? 'dark' : fill === T ? 'second' : 'paper', rim = rimOn(fill) || STEEL, inside = inOn(fill) || T;
  return made[key] = { main: M, two: T, inside, fill, how, rim, word };
}
/* one of the three the game comes with, or your own */
const HOUSE = { heron: { m: 'teal', s: 'gold', em: 'heron', fr: 'round', ex: 'none', tx: 'none' }, fox: { m: 'orange', s: 'white', em: 'fox', fr: 'shield', ex: 'none', tx: 'none' }, owl: { m: 'purple', s: 'gold', em: 'owl', fr: 'hex', ex: 'none', tx: 'none' } };
/* A CLUB FROM AN OLDER SAVE has an emblem and a shield (sh) from the days they were drawn in code. Most of the old emblems have a namesake here and keep their key. The rest go to the one nearest to them, by what they are or what the club is called */
const OLD = { whale: 'shark', fish: 'shark', anvil: 'hammer', key: 'gear', ax: 'lumber', moon: 'owl', rain: 'bolt', comet: 'rocket', stripes: 'peak' }, SHIELD = { shield: 'shield', oval: 'round', block: 'hex', arch: 'arch', leaf: 'diamond' };
/* what a club says its logo is, made sound. It takes nothing on trust, because a save can say anything */
const LETTERS = { abbr: 'Letters', name: 'Name', none: 'Blank' }, parts = o => { const em = has(OLD, o.em) ? OLD[o.em] : typeof o.em === 'string' && has(root.LOGO_MAP, 'e_' + o.em) ? o.em : 'peak', fr = has(FRAME, o.fr) ? o.fr : has(SHIELD, o.sh) ? SHIELD[o.sh] : 'shield', ex = has(EXTRA, o.ex) && !(o.ex === 'ribbon' && fr === 'banner') ? o.ex : 'none'; return { em, fr, ex, tx: has(LETTERS, o.tx) ? o.tx : 'abbr' }; };
/* does it have a logo at all? The real clubs of the league do not */
const mine = cl => !!(cl && (cl.em || has(HOUSE, cl.mark))), of = cl => cl.em ? has(FRAME, cl.fr) ? cl : { ...cl, ...parts(cl) } : { ...cl, ...(HOUSE[cl.mark] || HOUSE.heron) };

/* ---------- WHERE EVERYTHING STANDS. In the art's own pixels, the middle of the logo at 0, 0. A frame is about 300 across ---------- */
/* the emblem in a frame: how much of the room in it, across and down, and how far off its middle */
const SEAT = { round: [.96, .92, 0, 0], shield: [1.04, .9, 0, -.05], point: [1.02, .82, 0, -.06], hex: [.92, 1.02, 0, 0], diamond: [.92, .92, 0, 0], arch: [.94, 1, 0, -.04], burst: [.86, .86, 0, 0], hoops: [.86, .9, 0, 0], banner: [1, 1.1, 0, -.04] };
/* an extra: [how large beside a frame, x, y, before it (1) or behind], and the same with no frame. x and y are parts of the frame, or of the emblem, from its middle */
const WITH = {
  ball: [[.42, 0, .5, 1], [1.12, 0, 0, 0]], spin: [[.42, 0, .5, 1], [1.12, 0, 0, 0]], balls: [[.52, 0, .48, 1], [.62, 0, .52, 0]], hoop: [[.52, 0, .58, 1], [.8, 0, .56, 0]], wings: [[1.5, 0, -.08, 0], [1.42, 0, .02, 0]], laurels: [[1.42, 0, .1, 0], [1.4, 0, .08, 0]],
  stars: [[.8, 0, -.48, 1], [.8, 0, -.6, 0]], xbolts: [[1.42, 0, 0, 0], [1.3, 0, .02, 0]], vbolts: [[1.4, 0, -.1, 0], [1.34, 0, -.04, 0]], speed: [[1.12, -.54, .04, 0], [1, -.5, .04, 0]], ribbon: [[1.16, 0, .42, 1], [1.05, 0, .52, 1]]
};
/* the layers of a logo from the back to the front, each { k: the piece, x, y, w, t, as }, and the box they fill. as: who colors it */
function plan(cl0, small) {
  const cl = of(cl0), M = root.LOGO_MAP, F = cl.fr !== 'none' && M['f_' + cl.fr], E = M['e_' + cl.em], L = [], X = !small && cl.ex !== 'none' && WITH[cl.ex], put = (k, p, cx, cy, z, as) => { const l = { k, x: cx - p.w * z / 2, y: cy - p.t * z / 2, w: p.w * z, t: p.t * z, as, p }; L.push(l); return l; };
  let size = [300, 300]; const one = (() => { if (!F) { const z = 300 / Math.max(E.w, E.t, 1) * (E.w > E.t * 1.3 ? 1.08 : 1); size = [E.w * z, E.t * z]; return () => put('e_' + cl.em, E, 0, 0, z, 'emblem'); }
    const S = SEAT[cl.fr], [a, b, c, d] = F.in, w = c - a, t = d - b, z = Math.min(w * S[0] / E.w, t * S[1] / E.t); size = [F.w, F.t]; return () => { put('f_' + cl.fr, F, 0, 0, 1, 'frame'); put('e_' + cl.em, E, (a + c) / 2 - F.w / 2 + S[2] * w, (b + d) / 2 - F.t / 2 + S[3] * t, z, 'inside'); }; })();
  if (X) { const q = X[F ? 0 : 1], p = M['x_' + cl.ex], z = 300 * q[0] / (cl.ex === 'hoop' || cl.ex === 'ball' || cl.ex === 'spin' ? p.w : Math.max(p.w, p.t)), /* what hangs under a frame hangs lower on the badge with a ribbon, or it lies on the words */ low = cl.fr === 'banner' && /ball|spin|hoop/.test(cl.ex) ? .14 : 0, lay = () => put('x_' + cl.ex, p, q[1] * size[0], (q[2] + low) * size[1], z, !F && /ball|spin/.test(cl.ex) ? 'frame' : 'extra'); if (q[3]) { one(); lay(); } else { lay(); one(); } } else one();
  const x0 = Math.min(...L.map(l => l.x)), y0 = Math.min(...L.map(l => l.y)), x1 = Math.max(...L.map(l => l.x + l.w)), y1 = Math.max(...L.map(l => l.y + l.t)); return { L, box: [x0, y0, x1 - x0, y1 - y0] };
}
/* the pieces a club's logo is made of */
const pieces = cl0 => { const cl = of(cl0); return ['e_' + cl.em, cl.fr !== 'none' && 'f_' + cl.fr, cl.ex !== 'none' && 'x_' + cl.ex].filter(Boolean); };

const LOGO = root.LOGO = { OLD, SHIELD, LETTERS, parts, mine, TINT, FRAME, EXTRA, HOUSE, CLEAR, INK, PAPER, WITH, SEAT, shades, ramp, clear, plan, pieces, of, wordy, has };
if (typeof module !== 'undefined') module.exports = LOGO;
if (!root.document) return;

/* ---------- LOADING ---------- */
const doc = root.document, held = {}, got = {}, wait = [], src = k => { const f = `assets/logos/${k}.webp`; return root.INLINE && INLINE[f] || `${f}?h=${LOGO_MAP[k].h}`; };
const fetch1 = k => new Promise((ok, no) => { const im = new Image(); im.onload = () => { const c = doc.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0); const d = g.getImageData(0, 0, im.width, im.height).data, o = new Uint8Array(im.width * im.height); for (let i = 0; i < o.length; i++) o[i] = Math.round(d[i * 4] / 20); held[k] = o; c.width = c.height = 0; ok(); }; im.onerror = no; im.src = src(k); });
const load = k => got[k] || (got[k] = fetch1(k).catch(() => new Promise(r => setTimeout(r, 900)).then(() => fetch1(k))).then(() => { for (const w of wait.slice()) if (w.ks.every(q => held[q])) { wait.splice(wait.indexOf(w), 1); w.f(); } }, () => { got[k] = null; }));
const ready = cl => pieces(cl).every(k => held[k]), need = (l, all) => Promise.all([...new Set([].concat(l || []).filter(Boolean).flatMap(pieces).concat(all ? Object.keys(LOGO_MAP) : []))].map(load));

/* ---------- PAINTING ---------- */
/* the eleven numbers of tools/logos.py, for a layer: ink, white, pale, gray, three of the main color, three of the second, the band */
const inks = (sh, as) => { const M = ramp(sh.main), T = ramp(sh.two), l = [INK, '#ffffff', '#dfe3ea', '#aab0bf']; return (as === 'frame' ? [...l, ...ramp(sh.fill), ...ramp(sh.rim), sh.main] : [...l, ...M, ...as === 'inside' ? ramp(sh.inside) : T, sh.main]).map(rgb); };
/* a word on a band that hangs in a curve: the game's own pixel letters, each as high as the band is under its middle */
function words(cl, l, z, s) {
  const B = l.p.band, G = root.HOME && HOME.glyphs; if (!B || !G || cl.tx === 'none') return null; const k = l.w / l.p.w, bw = (B[2] - B[0]) * .9, bh = Math.min(...l.p.rows.slice(3, -3).map(r => r[1] - r[0])), cols = t => G(t).length, name = (cl.name || '').toUpperCase(), abbr = (cl.abbr || (cl.name || '').slice(0, 3)).toUpperCase(), size = t => Math.min(bw / cols(t), bh * .66 / 5);
  /* the whole name when it asks for it and can still be read, else the letters */
  const t = cl.tx === 'name' && size(name) * k * z >= 1.15 ? name : abbr, px = size(t); if (px * k * z < .8) return null; const c = G(t), mid = []; for (let i = 0; i < c.length;) { let j = i; while (j < c.length && c[j].some(Boolean)) j++; for (let q = i; q < j; q++) mid[q] = (i + j) / 2; mid[j] = j + .5; i = j + 1; } return { g: c, mid, px, B, rows: l.p.rows, col: rgb(s.word) };
}
/* it all as numbers: a square of px by px, straight alpha. line: how thick the light line round it is, in pixels */
function paint(cl0, px, o) {
  const cl = of(cl0), s = shades(cl.m, cl.s), P = plan(cl, o.small), line = o.line == null ? Math.max(px < 40 ? 0 : 1, px * .016) : o.line, room = px - 2 * line, z = Math.min(room / P.box[2], room / P.box[3]), ox = (px - P.box[2] * z) / 2 - P.box[0] * z, oy = (px - P.box[3] * z) / 2 - P.box[1] * z, R = new Float32Array(px * px * 4);
  for (const l of P.L) {
    const D = held[l.k], C = inks(s, l.as), W = l.p.w, H = l.p.t, k = l.w / W * z, X = l.x * z + ox, Y = l.y * z + oy, x0 = Math.max(0, Math.floor(X)), y0 = Math.max(0, Math.floor(Y)), x1 = Math.min(px, Math.ceil(X + W * k)), y1 = Math.min(px, Math.ceil(Y + H * k)), word = words(cl, l, z, s);
    const at = word && ((u, v) => { const c = word.g, w = c.length * word.px, q = (u - (word.B[0] + word.B[2] - w) / 2) / word.px, i = Math.floor(q); if (i < 0 || i >= c.length) return false; const f = ((word.B[0] + word.B[2] - w) / 2 + word.mid[i] * word.px - word.B[0]) / (word.B[2] - word.B[0]) * (word.rows.length - 1), a = Math.max(0, Math.min(word.rows.length - 2, Math.floor(f))), m = j => (word.rows[Math.min(word.rows.length - 3, Math.max(2, j))][0] + word.rows[Math.min(word.rows.length - 3, Math.max(2, j))][1]) / 2, mid = m(a) + (m(a + 1) - m(a)) * (f - a), j = Math.floor((v - mid) / word.px + 2.5); return j >= 0 && j < 5 && c[i][j]; });
    for (let y = y0; y < y1; y++) { const v0 = Math.max(0, (y - Y) / k), v1 = Math.min(H, (y + 1 - Y) / k); for (let x = x0; x < x1; x++) {
      const u0 = Math.max(0, (x - X) / k), u1 = Math.min(W, (x + 1 - X) / k); let r = 0, g = 0, b = 0, a = 0; for (let v = Math.floor(v0); v < v1; v++) { const wy = Math.min(v1, v + 1) - Math.max(v0, v); if (wy <= 0) continue; for (let u = Math.floor(u0); u < u1; u++) { const q = D[v * W + u]; if (!q) continue; const m = wy * (Math.min(u1, u + 1) - Math.max(u0, u)); if (m <= 0) continue; const c = at && q === 11 && at(u + .5, v + .5) ? word.col : C[q - 1]; r += c[0] * m; g += c[1] * m; b += c[2] * m; a += m; } }
      if (!a) continue; const n = Math.min(1, a * k * k), p = (y * px + x) * 4, h = 1 - n; R[p] = R[p] * h + r / a * n; R[p + 1] = R[p + 1] * h + g / a * n; R[p + 2] = R[p + 2] * h + b / a * n; R[p + 3] = R[p + 3] * h + n;
    } }
  }
  /* THE LIGHT LINE ROUND IT ALL: the dark outline is lost on a dark wall, and this is what a badge on a dark jacket has. On a white page it is not seen at all */
  if (line > 0) { const n = Math.ceil(line), c = rgb(o.edge || PAPER), A = new Float32Array(px * px), off = []; for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) { const w = Math.min(1, line + .5 - Math.hypot(i, j)); if (w > 0) off.push([i, j, w]); }
    for (let y = 0; y < px; y++) for (let x = 0; x < px; x++) { let m = 0; for (const [i, j, w] of off) { const X = x + i, Y = y + j; if (X < 0 || Y < 0 || X >= px || Y >= px) continue; const q = R[(Y * px + X) * 4 + 3] * w; if (q > m) { m = q; if (m >= 1) break; } } A[y * px + x] = m; }
    for (let i = 0; i < A.length; i++) { const p = i * 4, a = A[i] * (1 - R[p + 3]); if (a <= 0) continue; for (let q = 0; q < 3; q++) R[p + q] += c[q] * a; R[p + 3] += a; } }
  return R;
}
const shelf = root.PPL.shelf(9e5), id = (cl0, px, o) => { const cl = of(cl0); return [cl.m, cl.s, cl.em, cl.fr, o.small ? '' : cl.ex, LOGO.wordy(cl) ? cl.tx + cl.name + cl.abbr : '', px, o.line, o.edge].join(); };
const onto = (c, cl, px, o) => { const R = paint(cl, px, o), g = c.getContext('2d'), im = g.createImageData(px, px), D = im.data; for (let i = 0; i < R.length; i += 4) { const a = R[i + 3]; if (!a) continue; D[i] = R[i] / a; D[i + 1] = R[i + 1] / a; D[i + 2] = R[i + 2] / a; D[i + 3] = a * 255; } g.putImageData(im, 0, 0); };
function draw(cl, px, o) {
  o = o || {}; px = Math.max(4, Math.round(px)); const key = id(cl, px, o), had = shelf.get(key); if (had && had.width) return had; const c = PPL.cv(px, px);
  if (ready(cl)) onto(c, cl, px, o); else { c.late = []; const cl1 = { ...of(cl) }; wait.push({ ks: pieces(cl1), f: () => { onto(c, cl1, px, o); for (const k of c.late) if (k.width) { const g = k.getContext('2d'); g.clearRect(0, 0, k.width, k.height); g.drawImage(c, 0, 0, k.width, k.height); } c.late = null; } }); need(cl1); }
  return shelf.set(key, c);
}
/* ---------- FOR A FLOOR OR A WALL ---------- */
const flats = {}; const flat = (cl, n, o) => { const k = id(cl, n, o); if (flats[k]) return flats[k]; if (!ready(cl)) return null; const l = Object.keys(flats); if (l.length > 5) delete flats[l[0]]; return flats[k] = paint(cl, n, o); };
const at = (cl, u, v, n, o) => { n = n || 64; if (!(u >= 0 && u < 1 && v >= 0 && v < 1)) return null; const R = flat(cl, n, o || {}); if (!R) return null; const p = (Math.floor(v * n) * n + Math.floor(u * n)) * 4, a = R[p + 3]; return a < .04 ? null : [R[p] / a, R[p + 1] / a, R[p + 2] / a, a]; };
/* THE MIDDLE OF THE COURT: the logo laid down on it, as wide as w in the court's own pixels and squeezed by k, at n of the screen's pixels to one, with the boards showing through a little. sc: how much wide things grow a pixel nearer */
const floor = (cl, w, k, sc, n) => { const N = Math.round(w * n), key = ['floor', id(cl, N, {}), k.toFixed(3), sc, n].join(), had = shelf.get(key); if (had && had.width) return had; if (!ready(cl)) { need(cl); return null; } const H = Math.round(N * k), W = Math.ceil(N * (1 + sc * H / n / 2) / 2) * 2, c = PPL.cv(W, H), g = c.getContext('2d'), s = PPL.cv(N, N); onto(s, cl, N, { line: 0 }); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.globalAlpha = .93; for (let y = 0; y < H; y++) { const z = N * (1 + sc * (y - H / 2) / n); g.drawImage(s, 0, y / H * N, N, N / H, (W - z) / 2, y, z, 1); } s.width = s.height = 0; return shelf.set(key, c); };
/* A SHIRT, laid flat, with the logo on the chest and the number moved down under it. u: a uniform out of kits.js. px: how wide */
const pixels = q => { const c = PPL.cv(q.width, q.height), g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(q, 0, 0); const d = g.getImageData(0, 0, c.width, c.height); c.width = c.height = 0; return d; };
const shirt = (cl, u, no, px) => {
  const key = ['shirt', id(cl, px, { small: 1 }), u.c, u.t, u.st.id, no, ready(cl)].join(), had = shelf.get(key); if (had && had.width) return had; const z = px / 26, a = COURT.heldUp(u, no, z), e = COURT.heldUp(u, '', z), W = a.width, H = a.height, c = PPL.cv(W, H), g = c.getContext('2d'), A = pixels(a).data, E = pixels(e), D = E.data, B = D.slice(), dy = Math.round(H * .2), l = Math.round(px * .34);
  for (let y = 0; y + dy < H; y++) for (let x = 0; x < W; x++) { const p = (y * W + x) * 4, q = p + dy * W * 4; if (A[p] !== B[p] || A[p + 1] !== B[p + 1] || A[p + 2] !== B[p + 2]) { D[q] = A[p]; D[q + 1] = A[p + 1]; D[q + 2] = A[p + 2]; } } g.putImageData(E, 0, 0);
  const on = q => g.drawImage(q, Math.round((W - l) / 2), Math.round(H * .15)), q = draw(cl, l, { small: 1 }); if (!q.late) on(q); else { c.late = []; need(cl).then(() => { if (q.late || !c.width) return; on(q); for (const k of c.late) if (k.width) k.getContext('2d').drawImage(c, 0, 0); c.late = null; }); } return shelf.set(key, c);
};
Object.assign(LOGO, { floor, shirt, need, ready, load, draw, at });
})(typeof window !== 'undefined' ? window : globalThis);
