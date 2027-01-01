/* RUN THE RAFTERS: EVERYONE.
   1. Invented people (coach, staff, writers, fans, you) are the site's golf tycoon pixel people: its picture sheets, coloured here the way
      course/render.js colours them (pplCols, pRamp). A sheet's pixels are codes, slot and shade, and a person is a palette.
   2. The players are in rig.js: a posed figure whose look comes in with the call. */
(function () {
const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
/* A PHONE GIVES A PAGE ONLY SO MUCH ROOM FOR PICTURES, and one past that every new picture is blank. So nothing is kept without a limit:
   shelf(n): pictures by name, n pixels of them at most. The one nobody has asked for longest goes first.
   wipe(el): what was on a page that has gone, given back at once. A phone is slow to do it by itself.
   tools/memory.mjs plays with a phone's screen and counts */
const shelves = [], shelf = max => { const m = new Map(); let px = 0; const s = { get(k) { const c = m.get(k); if (c) { m.delete(k); m.set(k, c); } return c; }, set(k, c) { px += c.width * c.height; m.set(k, c); for (const [q, o] of m) { if (px <= max || q === k) break; m.delete(q); px -= o.width * o.height; } return c; }, clear() { m.clear(); px = 0; }, size: () => px }; shelves.push(s); return s; };
const wipe = el => { for (const c of el.querySelectorAll('canvas')) c.width = c.height = 0; };
/* and if a phone has run out all the same: a picture that will not take a color says so, and everything kept is let go and drawn again */
const full = () => { const c = cv(8, 8), g = c.getContext('2d'); if (!g) return true; g.fillStyle = '#fff'; g.fillRect(0, 0, 8, 8); const bad = !g.getImageData(4, 4, 1, 1).data[3]; c.width = c.height = 0; return bad; }, letGo = [() => shelves.forEach(s => s.clear())], room = () => { if (!full()) return true; letGo.forEach(f => f()); return false; };
let ids = 0; const idOf = new WeakMap(), nameOf = o => { let i = idOf.get(o); if (!i) idOf.set(o, i = ++ids); return i; };
/* THE ONE WAY A PIECE OF A PICTURE IS DRAWN. What is asked for is first cut down to what the picture holds: browsers do not agree on what lies past the edge */
function blit(g, im, sx, sy, w, h, x, y, dw, dh) {
  if (!im || !(w > 0 && h > 0) || !isFinite(sx + sy + x + y)) return; if (dw == null) dw = w; if (dh == null) dh = h; const a = Math.max(0, sx), b = Math.max(0, sy), c = Math.min(im.width, sx + w), d = Math.min(im.height, sy + h); if (c <= a || d <= b) return;
  const kx = dw / w, ky = dh / h; g.drawImage(im, a, b, c - a, d - b, x + (a - sx) * kx, y + (b - sy) * ky, (c - a) * kx, (d - b) * ky);
}
const rgb = h => { const n = parseInt(h.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; };
const hex = c => '#' + c.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t], lum = c => (Math.max(...c) + Math.min(...c)) / 510;
function ramp(c, skin, soft) { const sp = lum(c) < .3 && soft ? .55 : 1, k0 = [0, 0, 0], k1 = [255, 255, 255], cool = skin ? [90, 35, 56] : [42, 42, 104], warm = [255, 244, 214];
  return [mix(mix(c, k0, (skin ? .28 : .34) * sp), cool, .2), mix(mix(c, k0, (skin ? .12 : .15) * sp), cool, .1), c, mix(mix(c, k1, (skin ? .11 : .16) * sp), warm, .1), mix(mix(c, k1, (skin ? .24 : .34) * sp), warm, .2)]; }

/* ---------- 1. the site's people ---------- */
const SKINS = ['#f6d7b8', '#f2c9a0', '#d9a273', '#b9805a', '#8f5a3c', '#6b4430'], HAIRS = ['#1f1a17', '#3b2a1e', '#6b4a2f', '#9a6b3f', '#d9b36a', '#a8452a', '#9a9a98', '#e8e6e0'];
const TOPS = ['#3d7fd9', '#d94f4f', '#e0a030', '#8a5fd0', '#2fa89a', '#e07ab0', '#f4f1e6', '#2f3b52', '#7fbf5a', '#ff8f5a'], PANTS = ['#2f3b52', '#cbb994', '#4a5568', '#e8e2d4', '#5b4636', '#22262b'];
const sheets = {}, ports = {};
function palette(A) {
  const skin = rgb(A.skin), hair = rgb(A.hair), shirt = rgb(A.shirt), topC = rgb(A.topC || '#fdfbf4'), pants = rgb(A.pants), hat = rgb(A.hat || '#ffffff'), cl = c => ramp(c, 0, 1), sk = ramp(skin, 1, 1), hr = ramp(hair, 0, 1), be = A.beard, full = be === 'full', bald = A.bald;
  const bare = sk.map((c, i) => sk[Math.min(4, i + 1)]), band = lum(hat) > .6 ? [27, 43, 74] : [241, 237, 226], dye = c => mix(skin, c, .42), out = new Uint8Array(165 * 4);
  const S = { 0: sk, 1: hr, 2: cl(A.top === 'vest' ? topC : shirt), 3: cl(pants), 4: cl(hat), 5: cl(rgb(A.shoe || '#2c2f36')), 6: full ? hr : sk, 7: cl(shirt), 8: cl(A.top === 'stripe' ? topC : A.top === 'vest' ? topC : shirt), 9: cl(A.top === 'collar' ? topC : shirt), 10: A.shorts ? sk : cl(pants), 11: bald ? bare : hr, 12: bald || A.balding ? bare : hr, 13: cl(band), 14: sk,
    15: [[42, 28, 22], [255, 255, 255], lum(skin) < .5 ? [98, 62, 38] : [90, 58, 34], A.fem ? dye([190, 40, 60]) : dye([130, 45, 40]), [98, 40, 40]], 16: be && be !== 'none' ? hr : sk, 17: full || be === 'goatee' ? hr : sk, 18: sk.map(c => mix(c, [255, 120, 120], A.fem ? .4 : .12)), 19: cl([255, 253, 245]), 20: Array(5).fill(mix([255, 255, 255], sk[3], Math.max(0, Math.min(.7, (.62 - lum(skin)) * 2)))), 21: cl(A.top === 'stripe' ? topC : shirt) };
  const set = (i, c, a) => { for (let q = 0; q < 3; q++) out[i * 4 + q] = Math.max(0, Math.min(255, Math.round(c[q]))); out[i * 4 + 3] = a; };
  for (const s in S) S[s].forEach((c, k) => set(s * 5 + k, c, 255));
  set(160, A.specs === 'gold' ? [214, 164, 60] : [34, 36, 44], A.specs ? 255 : 0); set(161, [38, 43, 54], A.specs === 'shades' ? 255 : 0); return out;
}
/* THE CLOTH ON EVERYONE ELSE, to go with the players: which slots of a sheet are cloth, trousers, hair and shoes, and what the painter adds to the sheet's own five shades.
   A light edge up and to the left and a dark one down and to the right, folds that go with the body, a belt, a pocket, a seam down the leg, a pale sole, a grain in the hair,
   and the same dark line round him that a player has */
const CLOTH = { 2: 1, 7: 1, 8: 1, 9: 1, 21: 1, 3: 2, 10: 2, 1: 3, 11: 3, 12: 3, 16: 0, 5: 4, 0: 5, 14: 5 };
function paint(src, sx, sy, w, h, W, A) {
  const pal = A.pal || (A.pal = palette(A)), c = cv(w, h), g = c.getContext('2d'), im = g.createImageData(w, h), o = im.data, sl = new Uint8Array(w * h).fill(255), big = w > 60, kind = i => sl[i] === 255 ? 0 : CLOTH[sl[i]] || 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = ((y + sy) * W + x + sx) * 4, p = y * w + x, j = p * 4; if (src[i + 3] < 128) continue; let a = src[i], b = src[i + 1], q = src[i + 2]; const bank = q > 239 ? 250 : 220, m = (bank - q) / 5; sl[p] = 254;
    if ((m === 0 || m === 1 || m === 2) && a % 16 === 8 && b % 40 === 20) { const s = (a >> 4) + (bank < 230 ? 16 : 0); sl[p] = s; let k = (s * 5 + (b - 20) / 40) * 4; if (m && pal[(159 + m) * 4 + 3]) { k = (159 + m) * 4; sl[p] = 254; } a = pal[k]; b = pal[k + 1]; q = pal[k + 2]; }
    o[j] = a; o[j + 1] = b; o[j + 2] = q; o[j + 3] = 255; }
  const s = big ? 2 : 1, tone = (p, f) => { const j = p * 4; for (let e = 0; e < 3; e++) o[j + e] = f < 1 ? o[j + e] * f + (e === 2 ? (1 - f) * 34 : 0) : Math.min(255, o[j + e] + (255 - o[j + e]) * (f - 1)); }, lined = A.shorts ? 0 : 1;
  for (let y = 0; y < h; y++) { let x0 = w, x1 = 0; for (let x = 0; x < w; x++) if (kind(y * w + x) === 1) { if (x < x0) x0 = x; x1 = x; }
    for (let x = 0; x < w; x++) { const p = y * w + x, k = kind(p); if (!k) continue; const near = (dx, dy) => { const X = x + dx, Y = y + dy; return X < 0 || Y < 0 || X >= w || Y >= h ? 0 : kind((Y * w + X)); }, L = near(-s, 0), R = near(s, 0), U = near(0, -s), D = near(0, s);
      if (k !== 5) { if (R !== k && L === k) tone(p, .84); else if (L !== k && R === k || U !== k && k !== 4 && D === k && L === k) tone(p, 1.1); }
      if (k === 1) { const v = Math.floor((y * 1.3 + Math.abs(x - (x0 + x1) / 2) * .9) / s), e = Math.floor((x - x0) / s); if (v % 9 === 0 && e > 1 && x1 - x > s && Math.abs(x - (x0 + x1) / 2) > 2 * s) tone(p, .8); if (D === 2) tone(p, .74); if (big && A.top !== 'stripe' && Math.abs(x - x0 - (x1 - x0) * .68) < 4 && ((y >> 1) === 26 || (y >> 1) === 29 && Math.abs(x - x0 - (x1 - x0) * .68) >= 2)) tone(p, .8); }
      if (k === 2) { if (U === 1) { for (let e = 0; e < 3; e++) o[p * 4 + e] = o[p * 4 + e] * .45 + 12; } else if (lined && R === 2 && L === 2 && (x + (y >> 2)) % (7 * s) === 0) tone(p, .9); if (D === 4 || D === 5) tone(p, .82); }
      if (k === 3 && !A.bald && (x * 2 + y) % (5 * s) < s) tone(p, .87); if (k === 4 && !near(0, s)) { tone(p, 1.45); }
      if (k === 5 && U === 1) tone(p, .84); } }
  /* the line round him */
  const on = (x, y) => x >= 0 && y >= 0 && x < w && y < h && sl[y * w + x] !== 255; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const p = y * w + x; if (sl[p] !== 255 || !(on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1))) continue; o[p * 4] = 30; o[p * 4 + 1] = 23; o[p * 4 + 2] = 42; o[p * 4 + 3] = 255; }
  g.putImageData(im, 0, 0); c.pix = im; return c;
}
/* THE SAME PICTURE, k TIMES FINER, with its stairs cut to the grain the players are drawn in (each corner takes the color of the two sides that meet there). Made once, kept with him */
const fines = shelf(4e6), folks = shelf(5e6);
function finer(c, k) { const id = nameOf(c) + '/' + k, had = fines.get(id); if (had) return had; const w = c.width, h = c.height, a = new Uint32Array(c.pix.data.buffer), r = cv(w * k, h * k), g = r.getContext('2d'), im = g.createImageData(w * k, h * k), o = new Uint32Array(im.data.buffer), at = (x, y) => x < 0 || y < 0 || x >= w || y >= h ? 0 : a[y * w + x];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const e = at(x, y), U = at(x, y - 1), D = at(x, y + 1), L = at(x - 1, y), R = at(x + 1, y), q = U !== D && L !== R; for (let j = 0; j < k; j++) for (let i = 0; i < k; i++) { let v = e; if (q) { const l = i === 0, rr = i === k - 1, u = j === 0, d = j === k - 1; if (u && l && U === L) v = L; else if (u && rr && U === R) v = R; else if (d && l && D === L) v = L; else if (d && rr && D === R) v = R; } o[(y * k + j) * w * k + x * k + i] = v; } }
  g.putImageData(im, 0, 0); return fines.set(id, r); }
/* one of them on a stage, his picture's corner at x, y. The stage says how fine it is, as it does for a player */
function person(g, A, fr, f, x, y) { const c = folk(A, fr, f), k = Math.min(4, g.fine || 1); g.drawImage(k > 1 && c.pix ? finer(c, k) : c, x, y, 56, 72); }
/* frame: 0 to 7 walk, 8 stand, 9 sit, 10 arm out, 12 holding, 13 to 20 holding and walking, 21 to 23 waving. face: 0 away, 2 right, 4 to you, 6 left */
function folk(A, frame, face) { frame = frame >= 0 && frame < 24 ? Math.floor(frame) : 8; face = ((Math.round(face) || 0) % 8 + 8) % 8; const k = nameOf(A) + '/' + (frame * 8 + face), had = folks.get(k); if (had) return had; const s = sheets[A.sheet]; return s ? folks.set(k, paint(s.d, frame * 56, face * 72, 56, 72, s.w, A)) : cv(56, 72); }
/* mood: 0 smile, 1 grin, 2 sad, 3 straight */
function portrait(A, mood) { const k = nameOf(A) + '/p' + mood, had = folks.get(k); if (had) return had; const s = ports[A.sheet]; return folks.set(k, paint(s.d, mood * 112 + 20, 16, 72, 74, s.w, A)); }
function rnd(seed) { let a = seed * 2654435761 >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const LOOKS = {};
function someone(seed, over) {
  const key = seed + (over ? JSON.stringify(over) : ''); if (LOOKS[key]) return LOOKS[key]; const r = rnd(seed + 11), p = l => l[Math.floor(r() * l.length)], fem = r() < .45, old = r() < .2;
  const sheet = fem ? p(['long_none', 'long_none', 'ponytail_none', 'ponytail_none', 'topknot_none', 'afro_none', 'long_cap', 'ponytail_visor', 'long_bucket', 'short_none']) : p(['short_none', 'short_none', 'short_cap', 'short_cap', 'buzz_none', 'buzz_cap', 'afro_none', 'afro_cap', 'short_flatcap', 'short_bucket']);
  const bald = !fem && sheet === 'buzz_none' && r() < .6;
  return LOOKS[key] = { seed, fem, sheet, bald, skin: p(SKINS), hair: HAIRS[old ? 6 + Math.floor(r() * 2) : Math.floor(r() * 6)], beard: fem ? 'none' : p(['none', 'none', 'none', 'full', 'tache', 'goatee']), specs: r() < .2 ? p(['dark', 'gold']) : null, hat: p(['#e5483b', '#2f6fd0', '#f2c230', '#2c3540', '#f4f1e6']), shirt: p(TOPS), top: p(['plain', 'plain', 'stripe', 'collar', 'vest']), topC: p(['#fdfbf4', ...TOPS]), pants: p(PANTS), shorts: r() < .25, shoe: p(['#fdfbf4', '#2c2f36', '#6b4a2f']), ...over };
}
function load() {
  const get = (src) => new Promise((ok, no) => { const im = new Image(); im.onload = () => { const c = cv(im.width, im.height), g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0); const d = g.getImageData(0, 0, im.width, im.height).data; /* only the props are drawn from as a picture */ if (!/props/.test(src)) c.width = c.height = 0; ok({ w: im.width, h: im.height, d, c }); }; im.onerror = no; im.src = (window.INLINE && INLINE[src]) || src; });
  let props = null; /* PPL.props says that everything is here, so it is set last */
  return Promise.all([...SHEETS.map(s => get('assets/' + s + '.png').then(d => sheets[s] = d)), ...SHEETS.map(s => get('assets/' + s + '_p.png').then(d => ports[s] = d)), get('assets/props.png').then(d => props = d), window.ART && ART.load('icons')]).then(() => { PPL.props = props; });
}

const FONT = { 0: '111101101101111', 1: '010110010010111', 2: '111001111100111', 3: '111001111001111', 4: '101101111001001', 5: '111100111001111', 6: '111100111101111', 7: '111001001010010', 8: '111101111101111', 9: '111101111001111' };
const url = c => c.url || (c.url = c.toDataURL());
/* A PICTURE THAT TAKES A WHILE, made a little every frame so a thumb is never kept waiting. Stop often, every few rows: a browser that has not made the code fast yet takes fifteen times as long over a row, and a slice can only end where it stops. it: a generator that stops often (yield), or for the rest of the frame (yield 1). Gives back what stops it for good */
const line_ = []; let due = false; const book = () => { if (!due && line_.length) { due = true; requestAnimationFrame(slice); } };
const slice = () => { due = false; let j; do j = line_.shift(); while (j && j.off); if (!j) return; const t = performance.now(); let r; try { do r = j.it.next(); while (!r.done && !r.value && performance.now() - t < 7); } finally { if (r && !r.done && !j.off) line_.push(j); book(); } if (r.done && !j.off && j.done) j.done(r.value); };
/* one line for the whole game, and one job a frame: two of them in the same frame held it twice as long */
const slowly = (it, done) => { const j = { it, done }; line_.push(j); book(); return () => { j.off = 1; }; };
window.PPL = { slowly, cv, shelf, shelves, wipe, letGo, room, blit, rgb, hex, mix, lum, ramp, load, folk, person, portrait, someone, url, rnd, FONT, props: null };
})();
