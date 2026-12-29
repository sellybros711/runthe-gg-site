/* RUN THE RAFTERS: EVERYONE.
   1. Invented people (coach, staff, writers, fans, you) are the site's golf tycoon pixel people: its picture sheets, coloured here the way
      course/render.js colours them (pplCols, pRamp). A sheet's pixels are codes, slot and shade, and a person is a palette.
   2. The players are in rig.js: a posed figure whose look comes in with the call. */
(function () {
const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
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
function paint(src, sx, sy, w, h, W, A) {
  const pal = A.pal || (A.pal = palette(A)), c = cv(w, h), g = c.getContext('2d'), im = g.createImageData(w, h), o = im.data;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = ((y + sy) * W + x + sx) * 4, j = (y * w + x) * 4; if (src[i + 3] < 128) continue; let a = src[i], b = src[i + 1], q = src[i + 2]; const bank = q > 239 ? 250 : 220, m = (bank - q) / 5;
    if ((m === 0 || m === 1 || m === 2) && a % 16 === 8 && b % 40 === 20) { let k = (((a >> 4) + (bank < 230 ? 16 : 0)) * 5 + (b - 20) / 40) * 4; if (m && pal[(159 + m) * 4 + 3]) k = (159 + m) * 4; a = pal[k]; b = pal[k + 1]; q = pal[k + 2]; }
    o[j] = a; o[j + 1] = b; o[j + 2] = q; o[j + 3] = 255; }
  g.putImageData(im, 0, 0); c.pix = im; return c;
}
/* frame: 0 to 7 walk, 8 stand, 9 sit, 10 arm out, 12 holding, 13 to 20 holding and walking, 21 to 23 waving. face: 0 away, 2 right, 4 to you, 6 left */
function folk(A, frame, face) { frame = frame >= 0 && frame < 24 ? Math.floor(frame) : 8; face = ((Math.round(face) || 0) % 8 + 8) % 8; const m = A.fr || (A.fr = {}), k = frame * 8 + face; if (m[k]) return m[k]; const s = sheets[A.sheet]; return s ? m[k] = paint(s.d, frame * 56, face * 72, 56, 72, s.w, A) : cv(56, 72); }
/* mood: 0 smile, 1 grin, 2 sad, 3 straight */
function portrait(A, mood) { const k = 'p' + mood, m = A.fr || (A.fr = {}); if (m[k]) return m[k]; const s = ports[A.sheet]; return m[k] = paint(s.d, mood * 112 + 20, 16, 72, 74, s.w, A); }
function rnd(seed) { let a = seed * 2654435761 >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const LOOKS = {};
function someone(seed, over) {
  const key = seed + (over ? JSON.stringify(over) : ''); if (LOOKS[key]) return LOOKS[key]; const r = rnd(seed + 11), p = l => l[Math.floor(r() * l.length)], fem = r() < .45, old = r() < .2;
  const sheet = fem ? p(['long_none', 'long_none', 'ponytail_none', 'ponytail_none', 'topknot_none', 'afro_none', 'long_cap', 'ponytail_visor', 'long_bucket', 'short_none']) : p(['short_none', 'short_none', 'short_cap', 'short_cap', 'buzz_none', 'buzz_cap', 'afro_none', 'afro_cap', 'short_flatcap', 'short_bucket']);
  const bald = !fem && sheet === 'buzz_none' && r() < .6;
  return LOOKS[key] = { seed, fem, sheet, bald, skin: p(SKINS), hair: HAIRS[old ? 6 + Math.floor(r() * 2) : Math.floor(r() * 6)], beard: fem ? 'none' : p(['none', 'none', 'none', 'full', 'tache', 'goatee']), specs: r() < .2 ? p(['dark', 'gold']) : null, hat: p(['#e5483b', '#2f6fd0', '#f2c230', '#2c3540', '#f4f1e6']), shirt: p(TOPS), top: p(['plain', 'plain', 'stripe', 'collar', 'vest']), topC: p(['#fdfbf4', ...TOPS]), pants: p(PANTS), shorts: r() < .25, shoe: p(['#fdfbf4', '#2c2f36', '#6b4a2f']), ...over };
}
function load() {
  const get = (src) => new Promise((ok, no) => { const im = new Image(); im.onload = () => { const c = cv(im.width, im.height), g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0); ok({ w: im.width, h: im.height, d: g.getImageData(0, 0, im.width, im.height).data, c }); }; im.onerror = no; im.src = (window.INLINE && INLINE[src]) || src; });
  return Promise.all([...SHEETS.map(s => get('assets/' + s + '.png').then(d => sheets[s] = d)), ...SHEETS.map(s => get('assets/' + s + '_p.png').then(d => ports[s] = d)), get('assets/props.png').then(d => PPL.props = d)]);
}

const FONT = { 0: '111101101101111', 1: '010110010010111', 2: '111001111100111', 3: '111001111001111', 4: '101101111001001', 5: '111100111001111', 6: '111100111101111', 7: '111001001010010', 8: '111101111101111', 9: '111101111001111' };
const url = c => c.url || (c.url = c.toDataURL());
window.PPL = { cv, blit, rgb, hex, mix, lum, ramp, load, folk, portrait, someone, url, rnd, FONT, props: null };
})();
