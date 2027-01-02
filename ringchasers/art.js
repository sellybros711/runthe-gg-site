/* RING CHASERS: THE PICTURES THAT ARE NOT DRAWN IN CODE. The owner's icons, trophies and rings, out of the sheets that tools/art.py packs (art-map.js says where each one sits).
   Every picture is cut for the exact size it is shown at, in the screen's own pixels, by taking the mean of what falls in each one. So nothing is stretched or blurred by the browser.
   Magenta in the art is a club's color. A sheet is held as numbers, not as a canvas, so it takes nothing from a phone's canvas room.
   The icons are there before the first page. Trophies and rings come right after it, and the ring box only when somebody opens one: a picture asked for sooner fills itself in when its sheet lands (later) */
(function () {
const M = window.ART_MAP, held = {}, got = {}, wait = {}, dpr = () => window.devicePixelRatio || 1, rgb = h => PPL.rgb(h);
const fetch1 = name => new Promise((ok, no) => { const s = M[name], im = new Image(); im.onload = () => { const c = PPL.cv(im.width, im.height), g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0); held[name] = { w: im.width, d: g.getImageData(0, 0, im.width, im.height).data }; c.width = c.height = 0; ok(); }; im.onerror = no; im.src = (window.INLINE && INLINE[s.src.split('?')[0]]) || s.src; });
/* a sheet, once. A net that drops is asked a second time */
const load = name => got[name] || (got[name] = fetch1(name).catch(() => new Promise(r => setTimeout(r, 900)).then(() => fetch1(name))).then(() => { for (const f of (wait[name] || []).splice(0)) f(); }, () => { got[name] = null; }));
const ready = name => !!held[name], when = (name, f) => { if (held[name]) return f(); (wait[name] = wait[name] || []).push(f); load(name); };
/* a canvas that is painted now, or as soon as its sheet is here. c.late: copies of it that a page made in the meantime (fill and put in ui.js) */
const later = (names, c, paint) => { const l = [].concat(names).filter(n => !held[n]); if (!l.length) { paint(c); return c; } c.late = []; let n = l.length; for (const q of l) when(q, () => { if (--n) return; paint(c); for (const k of c.late) if (k.width) { k.getContext('2d').clearRect(0, 0, k.width, k.height); k.getContext('2d').drawImage(c, 0, 0); } c.late = null; }); return c; };

/* THE CLUB'S COLOR. A pixel of the art is so much magenta over something with none in it. The magenta comes out whole and the same amount of the club goes in, so nothing pink is left on a diamond, in a shadow or on the edge */
const PINK = 190, paintIn = (r, g, b, c) => { const e = Math.min(r, b) - g; if (e < 12) return null; const q = Math.min(1, e / PINK), red = Math.max(0, r - g - e * 1.6);   /* magenta has more red in it than blue */ return [g + red + c[0] * q, g + c[1] * q, g + c[2] * q]; };
/* a picture out of a sheet into a box w by h, as large as it goes, in the middle or on the floor. Hands back what it covered */
function put(g, sheet, name, x, y, w, h, o) {
  const S = held[sheet], q = M[sheet].at[name]; o = o || {}; if (!S || !q || w < 1 || h < 1) return null; const [sx, sy, sw, sh] = q, k = Math.min(w / sw, h / sh), W = Math.max(1, Math.round(sw * k)), H = Math.max(1, Math.round(sh * k)), X = Math.round(x + (w - W) / 2), Y = Math.round(o.floor ? y + h - H : y + (h - H) / 2), im = g.createImageData(W, H), D = im.data, src = S.d, c = o.club ? rgb(o.club) : null, fx = sw / W, fy = sh / H;
  for (let j = 0; j < H; j++) { const y0 = j * fy, y1 = y0 + fy; for (let i = 0; i < W; i++) { const x0 = i * fx, x1 = x0 + fx; let r = 0, gr = 0, b = 0, a = 0, n = 0; for (let v = Math.floor(y0); v < y1 - 1e-6; v++) { const wy = Math.min(y1, v + 1) - Math.max(y0, v); for (let u = Math.floor(x0); u < x1 - 1e-6; u++) { const m = wy * (Math.min(x1, u + 1) - Math.max(x0, u)), p = ((sy + Math.min(v, sh - 1)) * S.w + sx + Math.min(u, sw - 1)) * 4, z = src[p + 3] * m; n += m; if (!z) continue; let R = src[p], G = src[p + 1], B = src[p + 2]; if (c) { const t = paintIn(R, G, B, c); if (t) [R, G, B] = t; } r += R * z; gr += G * z; b += B * z; a += z; } }
      const p = (j * W + i) * 4; if (a) { D[p] = r / a; D[p + 1] = gr / a; D[p + 2] = b / a; D[p + 3] = a / n; } } }
  if (o.over) { const t = PPL.cv(W, H); t.getContext('2d').putImageData(im, 0, 0); g.drawImage(t, X, Y); t.width = t.height = 0; } else g.putImageData(im, X, Y); return [X, Y, W, H];
}

/* ---------- ICONS: a square z points wide as a class on the page, made once. Those with something of the club in them are made again for each club ---------- */
const OWN = { club: 1, roster: 1, fan: 1, hall: 1, t1: 1, t2: 1, t3: 1, honor: 1 }, OWNF = { a_deck: 1, a_front: 1, a_floor: 1, a_section: 1, swap: 1 }, made = {}; let sheet = null;
const lum = h => { const [r, g, b] = rgb(h).map(v => (v / 255) ** 2.2); return .2126 * r + .7152 * g + .0722 * b; }, lift = h => lum(h) < .035 ? PPL.hex(PPL.mix(rgb(h), [255, 255, 255], .2)) : h;   // a black shirt on a dark bar is a dark gray one
const own = () => lift(document.documentElement.style.getPropertyValue('--club').trim() || '#0f7f86');
function cut(n, px, club) {
  const c = PPL.cv(px, px), g = c.getContext('2d'), club_ = OWN[n] ? club || own() : null; if (n !== 'film') { put(g, 'icons', n, 0, 0, px, px, { club: club_ }); return c; }
  /* the film's frame is as dark as the bar it stands on, so a thin light line runs round it */
  const e = Math.max(1, Math.round(px / 22)), a = PPL.cv(px, px); put(a.getContext('2d'), 'icons', n, e, e, px - e * 2, px - e * 2); for (let i = -e; i <= e; i++) for (const j of [-e, e]) { g.drawImage(a, i, j); g.drawImage(a, j, i); } g.globalCompositeOperation = 'source-in'; g.fillStyle = '#e9dfc8'; g.fillRect(0, 0, px, px); g.globalCompositeOperation = 'source-over'; g.drawImage(a, 0, 0); a.width = a.height = 0; return c;
}
/* THE FRONT OFFICE AND THE ARENA'S PIECES, on a sheet of their own that only a page with one of them fetches: scout, hurt, rest, minutes, deal, cap, lottery, swap, board (the podium), and a_ and a piece of the arena or a_ticket.
   A class right away, and the picture is in it as soon as the sheet is. K.fic (parts.js) makes the tag */
function front(n, z) {
  const px = Math.max(8, Math.round(z * dpr())), club = OWNF[n] ? own() : '', k = `af-${n}-${px}${club.replace('#', '-')}`; if (made[k]) { if (!held.front) load('front'); return k; } made[k] = k;
  when('front', () => { const c = PPL.cv(px, px); put(c.getContext('2d'), 'front', n, 0, 0, px, px, { club: club || null }); rule(k, c); }); return k;
}
const rule = (k, c) => { if (!sheet) { const s = document.createElement('style'); document.head.append(s); sheet = s.sheet; } sheet.insertRule(`.${k}{background-image:url(${c.toDataURL()})}`, sheet.cssRules.length); c.width = c.height = 0; };
function icon(n, z) {
  const px = Math.max(8, Math.round(z * dpr())), club = OWN[n] ? own() : '', key = [n, px, club].join(); if (made[key]) return made[key]; if (!held.icons) return '';
  const c = cut(n, px, club), k = `a-${n}-${px}${club.replace('#', '-')}`; rule(k, c); return made[key] = k;
}
window.ART = { load, ready, when, later, put, icon, front, cut, dpr, lum, OWN };
})();
