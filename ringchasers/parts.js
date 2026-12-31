/* RING CHASERS: THE PARTS every screen is built from. One place for how the game looks, so a screen only says what goes where.
   Raised means tap, sunk means read. Orange is the one big thing to do. Cream is anything else you can do, a club colored key is a place to go, red is for good. Gold is chosen, or yours. Gray is not now, and says why.
   What a part looks like is in style.css, under THE PARTS. Everything here hands back a piece of page as a string, or a picture that is painted once and never again */
(function () {
const INK = '#14161f', kept = {}, mk = (w, h) => PPL.cv(w, h), rgb = h => PPL.rgb(h), mix = (a, b, t) => PPL.hex(PPL.mix(rgb(a), rgb(b), t));
/* how bright a color looks, 0 to 1, to know what can be read on it */
const bright = h => { const [r, g, b] = rgb(h).map(v => (v /= 255) <= .04045 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4)); return .2126 * r + .7152 * g + .0722 * b; };

/* ---------- THE EIGHT CATEGORIES: a color and a picture. The colors are in drills.js (CATS), and nowhere else. The pictures are the owner's (art.js).
   A color never comes without its picture or its name, and the name is cream or ink, never colored ---------- */
const CK = Object.keys(BOOK.CATS), COL = Object.fromEntries(CK.map(c => [c, BOOK.CATS[c].col])), nameOf = c => BOOK.CATS[c].n, shot = (n, z, cls, name) => `<i class="${cls} ${ART.icon(n, z)}" style="--z:${z}px"${name ? ` role="img" aria-label="${name}"` : ' aria-hidden="true"'}></i>`;
/* mark: the picture beside its own name. chip: the picture alone, and it says its name. way: who a team is, by its own badge (a key of BOOK.SYS) */
const mark = (c, z) => shot(c, z || 18, 'ci'), chip = (c, z) => shot(c, z || 18, 'ct', nameOf(c)), way = (m, z) => shot('w_' + m, z || 18, 'ct', BOOK.SYS[m].n);
const plusses = n => { const one = '<svg viewBox="0 0 5 5" shape-rendering="crispEdges" aria-hidden="true"><path d="M2 0h1v2h2v1h-2v2h-1v-2h-2v-1h2z"/></svg>'; return n ? `<i class="ps">${one.repeat(n)}</i>` : ''; };
/* z: how large its picture is, on a larger pill. m: a team's way to play, and the badge is that */
const pill = (c, word, more, m, z) => `<span class="pl" style="--c:${COL[c]}">${m ? shot('w_' + m, z || 21, 'ci') : mark(c, z || 19)}${word || nameOf(c)}${more || ''}</span>`, wayPill = (m, more, z) => pill(BOOK.SYS[m].cat, BOOK.SYS[m].n, more, m, z);
/* the same, hollow: something a team is not yet */
const pillYet = m => `<span class="pl yet">${shot('w_' + m, 21, 'ci')}${BOOK.SYS[m].n}</span>`;
const stripes = n => `<i class="stp" role="img" aria-label="${n} of 3">${[1, 2, 3].map(i => `<i class="${i <= n ? 'on' : ''}"></i>`).join('')}</i>`;
/* who a team is. W: SIM.who. bare: no stripes */
const idp = (W, bare, z) => W.cat ? pill(W.cat, W.n, bare ? '' : stripes(W.step), W.m, z) : `<span class="pl none">${W.n}</span>`;

/* ---------- THE SHAPE OF A TEAM. sh: SIM.shape, eight categories in the same order everywhere, so you come to know it by sight ---------- */
const HOW = [.09, .3, .52, .76, 1], tall = q => q.v != null ? q.v : HOW[Math.round(q.step * 4 / q.of)], said = sh => sh.map(q => `${q.n} ${q.word.toLowerCase()}`).join(', ');
const strip = (sh, z) => `<span class="shp" role="img" aria-label="Team strengths. ${said(sh)}">${sh.map(q => `<i style="--c:${COL[q.c]}"><i class="tr"><i class="lv" style="--v:${tall(q)}"></i></i>${mark(q.c, z || 17)}</i>`).join('')}</span>`;
/* one line, eight marks. add: what today puts on each, in arrows */
const line8 = (sh, add) => sh.map(q => { const a = (add || {})[q.c] || 0; return `<i class="${a ? 'up' : ''}" style="--c:${COL[q.c]}"><i class="g">${mark(q.c, 18)}</i><i class="m"><u>${plusses(a)}</u><s><i style="width:${tall(q) * 100}%"></i></s></i></i>`; }).join('');
/* the same eight with their names and a word, for a sheet */
const rows8 = (sh, add) => `<div class="shr">${sh.map(q => { const a = (add || {})[q.c] || 0; return `<div style="--c:${COL[q.c]}">${chip(q.c, 21)}<span>${q.n}</span><i class="tr"><i style="width:${tall(q) * (add ? 86 : 100)}%"></i>${a ? `<i class="ad" style="width:${a * 4}%"></i>` : ''}</i><small>${q.word}</small></div>`; }).join('')}</div>`;
/* two teams, color against color. The better one of the two is bright */
const duel = (a, b, na, nb) => `<div class="duel"><div class="hd"><b>${na}</b><b>${nb}</b></div>${a.map((q, i) => { const z = b[i]; return `<div style="--c:${COL[q.c]}" class="${q.step === z.step ? 'eq' : q.step > z.step ? 'dus' : 'dth'}"><i class="tr"><i style="width:${tall(q) * 100}%"></i></i><span>${chip(q.c, 18)}${q.n}</span><i class="tr"><i style="width:${tall(z) * 100}%"></i></i></div>`; }).join('')}</div>`;

/* ---------- THE OVERALL: a number sewn on in a club's colors, always with its name under it, or beside the club it belongs to ---------- */
const ovp = (n, s, c, t, word) => { let q = c || 'var(--club)', e = t || (c ? '#ffffff' : 'var(--trim)'); if (c && bright(c) > .26) q = mix(c, INK, bright(c) > .55 ? .55 : .35); return `<b class="ovp" style="--s:${s || 24}px;--c:${q};--t:${e}">${n}${word === 0 ? '' : `<small>${word || 'OVR'}</small>`}</b>`; };

/* ---------- ICONS. The names are in tools/art.py. z: how large, 18 points to one ---------- */
/* A PAINTER'S PALETTE: a board with a hole for the thumb, five paints and a brush. For the keys that open the club maker. w: how wide on the page */
let pal_ = ''; const palette = w => { if (!pal_) { const W = 26, H = 22, c = PPL.cv(W, H), g = c.getContext('2d'), P = (x, y, q, w, h) => { g.fillStyle = q; g.fillRect(x, y, w || 1, h || 1); }, dark = '#2a1720';
  const on = (x, y) => { const a = (x - 11) / 11.4, b = (y - 12.5) / 9.2; return a * a + b * b < 1 && Math.hypot(x - 15.5, (y - 16) * 1.1) > 2.3 && Math.hypot(x - 21.5, y - 21) > 4.6; };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (on(x, y)) P(x, y, !on(x, y - 1) || !on(x - 1, y) || !on(x + 1, y) || !on(x, y + 1) ? dark : !on(x, y - 2) ? '#ffe2a8' : !on(x, y + 2) ? '#b26a30' : '#eab05e');
  for (const [x, y, q, l] of [[2, 11, '#d8303c', '#ff9a94'], [5, 6, '#f7a51e', '#fff0a0'], [10, 5, '#2fa84f', '#a8f4a8'], [6, 16, '#8a45c8', '#dcb0ff'], [9, 11, '#2b74d8', '#a4d2ff']]) { P(x, y, q, 4, 2); P(x + 1, y - 1, q, 2, 4); P(x + 1, y, l); }
  /* the brush lies across it: a red handle, a silver band, a tip with paint on it */
  for (const k of [0, 1]) for (let i = 0; i < 12; i++) { const x = 23 - i, y = i; if (!k) { P(x - 1, y, dark, 4, 2); P(x, y + 2, dark, 2, 1); } else P(x, y + 1, i < 7 ? i % 7 < 2 ? '#ff7a3a' : '#e8420e' : i < 9 ? '#f2f5fa' : '#2b74d8', 2, 1); }
  pal_ = c.toDataURL(); } return `<i class="pal" aria-hidden="true" style="width:${w}px;background-image:url(${pal_})"></i>`; };
const url = c => c.toDataURL(), ic = (n, z) => shot(n, Math.round(18 * (z || 1.5)), 'ic'), fic = (n, z) => `<i class="ic ${ART.front(n, z)}" style="--z:${z}px" aria-hidden="true"></i>`;

/* ---------- DRILLS: the few chalk words in drills.js, drawn a pixel at a time. tile: ink on the drill's own color, for a row or a slot. Without it a floor from above, hardwood for what is run and the chalkboard for what is said. ghost: the faint chalk of one you do not know ---------- */
const court = (id, w, h, how) => { const tile = how === 'tile'; if (tile) how = ''; const d = BOOK.D[id], c = mk(w, h), g = c.getContext('2d'), board = !tile && (d.fam === 'film' || how), fam = COL[BOOK.D[id].cat], R = (x, y, a, b, f) => { g.fillStyle = f; g.fillRect(Math.round(x), Math.round(y), Math.round(a), Math.round(b)); };
  const u = (h - 4) / 28, ux = Math.min(u * 1.5, (w - 6) / 28), X = v => w / 2 + (v - 14) * ux, Y = v => 2 + v * u, line = board ? (how ? mix(fam, '#ffffff', .2) : '#dfe9e2') : tile ? mix(fam, INK, .34) : '#fff6e2', pen = board ? (how ? mix(fam, '#ffffff', .72) : '#ffffff') : '#2a1710', px = Math.max(1, Math.round(u * .8));
  if (board) { R(0, 0, w, h, how ? mix(fam, INK, .74) : '#24463c'); if (!how) for (let i = 0; i < 9; i++) R((i * 37) % w, (i * 23) % h, 10, 1, 'rgba(255,255,255,.06)'); }
  else if (tile) R(0, 0, w, h, fam);
  else { for (let y = 0, r = 0; y < h; y += 5, r++) { for (let x = -((r * 13) % 22), k = 0; x < w; x += 22, k++) { R(x, y, 22, 5, ['#e2aa63', '#dca25a', '#e8b46f'][(r * 2 + k * 5) % 3]); R(x, y, 1, 5, '#c98d48'); } R(0, y, w, 1, '#cf944e'); } }
  const dot = (x, y, r, f) => { g.fillStyle = f; for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (i * i + j * j <= r * r + r * .6) g.fillRect(Math.round(x) + i, Math.round(y) + j, 1, 1); }, ring = (x, y, r, f) => { const n = Math.ceil(r * 9); g.fillStyle = f; for (let i = 0; i < n; i++) g.fillRect(Math.round(x + Math.cos(i / n * 6.2832) * r), Math.round(y + Math.sin(i / n * 6.2832) * r), 1, 1); };
  const seg = (x0, y0, x1, y1, f, dash, t) => { const n = Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))), q = t || px; for (let i = 0; i <= n; i++) if (!dash || i % 5 < 3) R(x0 + (x1 - x0) * i / n - (q >> 1), y0 + (y1 - y0) * i / n - (q >> 1), q, q, f); }, tip = (x0, y0, x1, y1, f) => { const a = Math.atan2(y1 - y0, x1 - x0), l = Math.max(4, u * 3.4); for (const s of [2.5, -2.5]) seg(x1, y1, x1 + Math.cos(a + s) * l, y1 + Math.sin(a + s) * l, f); };
  const art = d.art.split(' '); if (art.includes('H')) { const lx = X(8), lw = X(20) - X(8), ly = Y(16) + 1; if (!board && !tile) R(lx, 0, lw, ly, fam); R(lx, 0, 1, ly, line); R(lx + lw, 0, 1, ly, line); R(lx, ly, lw + 1, 1, line); ring(X(14), ly, lw * .32, line); R(X(10), 1, X(18) - X(10), 1, '#ffffff'); }
  else if (!board && !tile) { R(0, 0, w, 3, fam); R(0, 3, w, 1, line); R(0, h - 3, w, 3, fam); R(0, h - 4, w, 1, line); }
  if (art.includes('u')) { const n = 200; for (let i = 0; i <= n; i++) { const a = Math.PI * i / n; R(X(14) + Math.cos(a) * ux * 13, Y(6) + Math.sin(a) * u * 15, 1, 1, line); } }
  const late = []; for (const q of art) { const k = q[0], a = q.slice(1).split(/[,>]/).map(Number), x = X(a[0]), y = Y(a[1]), r = Math.max(3, Math.round(u * 2.1));
    if (k === 'a' || k === 'p') { const e = [x, y, X(a[2]), Y(a[3])]; seg(...e, pen, k === 'p'); tip(...e, pen); }
    if (k === 'z') { const x1 = X(a[2]), y1 = Y(a[3]), L = Math.hypot(x1 - x, y1 - y), nx = -(y1 - y) / L, ny = (x1 - x) / L; let p = [x, y]; for (let i = 1; i <= 6; i++) { const s = i === 6 ? 0 : (i % 2 ? 2.5 : -2.5) * u, t = [x + (x1 - x) * i / 6 + nx * s, y + (y1 - y) * i / 6 + ny * s]; seg(...p, ...t, pen); p = t; } tip(x, y, x1, y1, pen); }
    if (k === 'l') seg(x, y, X(a[2]), Y(a[3]), pen); if (k === 's') { seg(X(a[0] - 3), y, X(a[0] + 3), y, pen); seg(x, y, x, Y(a[1] + 4), pen); }
    if (k === 'r' || k === 'k' || k === 't') { const W = a[2] * u, H = a[3] * u; if (k === 't') { R(x - 1, y - 1, W + 2, H + 2, INK); R(x + 1, y + 1, W - 2, H - 2, how ? mix(fam, INK, .5) : '#6d8fa8'); } else for (const z of [[x, y, W, px], [x, y + H, W + px, px], [x, y, px, H], [x + W, y, px, H]]) R(...z, pen); }
    if (k === 'e') { for (const s of [-1, 1]) for (let i = 0; i <= 40; i++) { const t = i / 40; R(X(a[0] - 6 + 12 * t), y + s * Math.sin(t * Math.PI) * u * 3.4, px, px, pen); } dot(x, y, Math.round(u * 1.5), pen); }
    if (k === 'w') { seg(X(a[0] - 11), y, X(a[0] + 11), y, pen); for (const s of [-8, 8]) R(X(a[0] + s) - 1, Y(a[1] - 5), 3, 10 * u, pen); } if (k === '~') for (let i = 0; i < 18 * u; i++) R(x + i, y + Math.sin(i / u) * u, px, px, pen); if (k === '@') { ring(x, y, u * 5, pen); ring(x, y, u * 5 - 1, pen); seg(x, y - u * 3, x, y, pen); seg(x, y, x + u * 2, y, pen); }
    late.push([k, x, y, r]); }
  for (const [k, x, y, r] of late) { if (k === 'o') { if (how) { ring(x, y, r, pen); } else { dot(x, y, r + 1, INK); dot(x, y, r, '#ffffff'); dot(x, y, r - 1, fam); } } if (k === 'x') { const q = r * .8; if (!how) for (const s of [-1, 1]) seg(x - q, y - q * s, x + q, y + q * s, board ? '#24463c' : tile ? fam : '#e2aa63', 0, px + (tile ? 1 : 3)); for (const s of [-1, 1]) seg(x - q, y - q * s, x + q, y + q * s, how ? pen : board ? '#ff9c86' : tile ? INK : '#c0201f', 0, px + (tile ? 0 : 1)); } if (k === 'b') { const e = Math.max(2, r - 1); if (how) ring(x, y, e, pen); else { dot(x, y, e + 1, INK); dot(x, y, e, '#f07a25'); R(x - e, y, e * 2 + 1, 1, INK); R(x, y - e, 1, e * 2 + 1, INK); } } if (k === 'c') { for (let i = 0; i < r * 2; i++) R(x - i / 2, y - r + i, i + 1, 1, how ? pen : i === r ? '#ffffff' : '#ff6a1f'); if (!how) R(x - r, y + r, r * 2 + 1, 1, INK); } if (k === 'h') { dot(x - r * .5, y, Math.round(r * .6), '#e2342c'); dot(x + r * .5, y, Math.round(r * .6), '#e2342c'); } }
  if (art.includes('H')) { const q = how ? pen : board ? '#ffffff' : INK; R(X(14) - 1, 2, 3, Y(5.4) - u * 1.9 - 1, q); ring(X(14), Y(5.4), u * 1.7, q); ring(X(14), Y(5.4), u * 1.7 - 1, how ? q : '#ff8a3a'); }
  return c; };
const pictureOf = (id, w, h, how) => { const k = [id, w, h, how].join(); return kept[k] || (kept[k] = url(court(id, w, h, how))); };
const tile = (id, z) => `<i class="dt" style="--z:${z}px;--c:${COL[BOOK.D[id].cat]};background-image:url(${pictureOf(id, Math.min(z, 48), Math.min(z, 48), 'tile')})"></i>`, scene = (id, w, h, how) => `<i class="dbig" style="background-image:url(${pictureOf(id, w, h, how || '')})"></i>`;
/* a locker. Something is in it and it is shut */
const door = cat => { const k = 'door' + cat; if (kept[k]) return kept[k]; const paint = () => { const c = mk(17, 16), g = c.getContext('2d'), f = COL[cat], P = (x, y, a, b, k) => { g.fillStyle = k; g.fillRect(x, y, a, b); }; P(0, 0, 17, 16, mix(f, INK, .5)); P(0, 0, 17, 1, mix(f, INK, .22)); for (const y of [2, 4]) P(5, y, 7, 1, mix(f, INK, .76)); P(6, 7, 5, 1, '#c9d0d4'); P(6, 8, 1, 2, '#c9d0d4'); P(10, 8, 1, 2, '#c9d0d4'); P(5, 9, 7, 5, INK); P(6, 9, 5, 4, '#ffc83a'); P(8, 10, 1, 2, INK); return c; }; return kept[k] = url(paint()); };

/* ---------- KEYS. label, the small words under it, an icon. attr: what the page listens for ---------- */
const go = (label, sub, icn, attr, off) => `<button class="k go${label.length > 17 ? ' l' : ''}" ${attr || 'data-go'} ${off ? 'disabled' : ''}>${icn ? ic(icn, 1.8) : ''}<span>${label}${sub ? `<small>${sub}</small>` : ''}</span></button>`;
/* say something else on the orange key without making a new one */
const regoing = (e, label, sub) => { if (!e) return; const s = e.querySelector('span'); e.classList.toggle('l', label.length > 17); if (s) s.innerHTML = label + (sub ? `<small>${sub}</small>` : ''); else e.textContent = label; };
/* one of a few: one strip, one thumb. l: [value, words] */
const seg = (l, at, attr) => `<div class="seg" role="group">${l.map(([v, t]) => `<button ${attr}="${v}" aria-pressed="${v === at}">${t}</button>`).join('')}</div>`;
/* a number runs up to where it is going */
const count = (el, to, say, ms) => { if (!el) return; const from = +el.dataset.at || 0; el.dataset.at = to; if (MOTION.calm || from === to) { el.textContent = say(to); return; } const t0 = performance.now(), f = () => { const u = Math.min(1, (performance.now() - t0) / ((ms || 700) / UI.base)); if (+el.dataset.at !== to) return; el.textContent = say(Math.round(from + (to - from) * (1 - Math.pow(1 - u, 3)))); if (u < 1 && el.isConnected) requestAnimationFrame(f); }; f(); };

/* ---------- PICTURES OF THE CLUB ---------- */
/* its logo (logos.js), w points wide on the page, at the screen's own pixels. Where it is tiny it leaves its extra at home */
const crest = (cl, w) => LOGO.draw(cl, Math.round((w || 32) * ART.dpr()), { small: (w || 32) < 50 });
/* a floor from above: boards, a painted lane, lines. In two pixel squares */
/* HALF A COURT seen from behind the basket: the rim at the bottom, half court at the top. True lines (50 by 47 feet) in the width there is, squeezed from top to bottom to fit. top: where half court is. In two pixel squares */
function half(w, h, cl, top) { const k = ['half', w, h, cl.mark, top].join(); if (kept[k]) return kept[k]; const c = mk(w, h), g = c.getContext('2d'), B0 = floor(w, h, { mark: 'boards', c: '#000000' }, -9), im = B0.getContext('2d').getImageData(0, 0, w, h), J = rgb(cl.c), fx = w / 51, base = h - 4, fy = (base - top) / 47, L = Math.abs, cx = w / 2, LINE = [255, 246, 222];
  /* how far a point is from a round line, in squares: the round is squeezed, so it is asked along its own slope */
  const ring = (X, Y, x0, y0, r) => { const a = X - x0, b = Y - y0, d = Math.hypot(a, b) || 1; return L(d - r) / Math.hypot(a / d / fx, b / d / fy); };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const X = (x + .5 - cx) / fx, Y = (base - y - .5) / fy, i = (y * w + x) * 4, on = (d, lo, hi, at) => d < .8 && at >= lo && at <= hi; let ln = false;
    if (Y < 0 || Y > 47) { im.data[i] *= .62; im.data[i + 1] *= .62; im.data[i + 2] *= .62; } else if (L(X) < 8 && Y < 19) [0, 1, 2].forEach(q => im.data[i + q] = J[q] * .8 + im.data[i + q] * .2);
    ln = L(Y * fy) < .9 || L((Y - 47) * fy) < .9 || on(L(L(X) - 8) * fx, 0, 19, Y) || on(L(Y - 19) * fy, 0, 8, L(X)) || (Y > 19 && ring(X, Y, 0, 19, 6) < .75) || (Y < 47 && ring(X, Y, 0, 47, 6) < .75) || on(L(L(X) - 22) * fx, 0, 14.2, Y) || (Y > 14 && ring(X, Y, 0, 5.25, 23.75) < .75) || (Y > 5.25 && ring(X, Y, 0, 5.25, 4) < .6);
    if (ln) for (let q = 0; q < 3; q++) im.data[i + q] = LINE[q]; }
  g.putImageData(im, 0, 0); /* the basket: the glass behind the rim, and the net in it */
  const R = Math.max(5, Math.round(fx * 1.3)), y0 = Math.round(base - 5.25 * fy), b = Math.round(base - 4 * fy) + 2, m = Math.round(cx); g.fillStyle = INK; g.fillRect(m - R * 3 - 1, b - 1, R * 6 + 2, 5); g.fillStyle = '#ffffff'; g.fillRect(m - R * 3, b, R * 6, 3); g.lineWidth = 2; g.strokeStyle = 'rgba(255,255,255,.75)'; g.beginPath(); g.ellipse(m, y0 - R + 2, R * .55, R * .5, 0, 0, 7); g.stroke(); g.strokeStyle = INK; g.lineWidth = 4; g.beginPath(); g.ellipse(m, y0 - R + 2, R, R * .9, 0, 0, 7); g.stroke(); g.strokeStyle = '#f26a1b'; g.lineWidth = 2; g.stroke(); return kept[k] = c; }
function floor(w, h, cl, lane) { const k = ['floor', w, h, cl.mark, lane].join(); if (kept[k]) return kept[k]; const c = mk(w, h), g = c.getContext('2d'), im = g.createImageData(w, h), A = rgb('#e3a55c'), B = rgb('#b06f36'), J = rgb(cl.c), hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5; return s - Math.floor(s); }, m = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), cx = w / 2, L = Math.abs, k0 = lane || 40;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const col = Math.floor(x / 9), seg = Math.floor(y / 46 + hash(col, 3) * 5), q = hash(seg, col); let k = m(A, B, x % 9 === 0 ? .5 : (y / 46 + hash(col, 3) * 5) % 1 < .025 ? .6 : q * .34 + (hash(x, y >> 3) > .9 ? .08 : 0));
    { const dx = L(x - cx), r = Math.hypot(x - cx, y - 6), kh = h * .3; if (dx < k0 && y < kh) k = m(J, k, .2); if ((dx > k0 - 2 && dx < k0 && y < kh) || (L(y - kh) < 1 && dx < k0) || (L(Math.hypot(x - cx, y - kh) - k0 * .72) < 1 && y > kh) || (L(r - h * .55) < 1.2)) k = [255, 246, 222]; }
    const v = 1 - Math.pow(L(x - cx) / cx, 3) * .28; im.data.set([k[0] * v, k[1] * v, k[2] * v, 255], (y * w + x) * 4); } g.putImageData(im, 0, 0); return kept[k] = c; }
/* a banner. Only a title hangs one. The cloth is in big pixels, and the logo on it is as sharp as the screen. shown: how wide it is on the page */
function banner(cl, w, h, small, shown) { const n = Math.max(1, Math.min(6, Math.round((shown || w) * ART.dpr() / (w + 4)))), key = ['ban', cl.mark, w, h, n, LOGO.ready(cl)].join(); if (kept[key]) return kept[key]; const c = mk((w + 4) * n, h * n), g = c.getContext('2d'), R = PPL.ramp(rgb(cl.c), 0, 1), T = PPL.ramp(rgb('#ffc83a'), 0, 1), cut = Math.round(w * .13), bay = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]; g.scale(n, n);
  for (let x = 0; x < w; x++) { const tail = Math.round((1 - Math.abs(x / w - .5) * 2) * cut), end = h - 1 - tail; for (let y = 3; y < end; y++) { const f = small ? Math.sin(x * .5) * .7 : Math.sin(x * .17 + y * .012) * (.4 + y / h * .8) + Math.sin(x * .06 + 2) * .5; let q = Math.max(0, Math.min(4, Math.round(2 + f + (small ? 0 : (bay[(y & 3) * 4 + (x & 3)] / 16 - .5) * .8)))); const e = x === 0 || x === w - 1 || y >= end - 1, b = small ? 2 : 3, t = x >= b && x < b * 2 - 1 || x < w - b && x > w - b * 2 || y > end - b * 2 && y < end - b + 1; g.fillStyle = e ? mix(cl.d, INK, .45) : PPL.hex(t ? T[Math.max(1, q)] : R[q]); g.fillRect(x + 2, y, 1, 1); } }
  g.fillStyle = '#6d4a14'; g.fillRect(0, 0, w + 4, 5); g.fillStyle = '#ffc83a'; g.fillRect(0, 0, w + 4, 3); g.fillStyle = '#fff0a6'; g.fillRect(0, 0, w + 4, 1); g.setTransform(1, 0, 0, 1, 0, 0); const z = Math.round(w * n * (small ? .84 : .74)); g.drawImage(LOGO.draw(cl, z), Math.round((c.width - z) / 2), Math.round((small ? 7 : h * .06) * n)); return kept[key] = c; }
/* rays from one point, for a moment worth stopping for */
function rays(w, h, a, b, cx, cy) { const c = mk(w, h), g = c.getContext('2d'); g.fillStyle = a; g.fillRect(0, 0, w, h); g.fillStyle = b; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const t = Math.atan2(y - h * cy, x - w * cx) / Math.PI * 9 + 40; if (t % 1 < .5) g.fillRect(x, y, 1, 1); } return c; }

/* WHOSE ROOM IS THIS. Every panel, tab and rail is mixed from the player's own club. Orange, gold and cream never change, so a key means the same thing in every town */
function wear(cl) { const r = document.documentElement.style, mat = mix(cl.d, INK, .5), set = (k, v) => r.setProperty('--' + k, v); set('club', cl.c); set('clubD', cl.d); set('trim', cl.t); set('mat', mat); set('mat2', mix(cl.d, INK, .28)); set('deep', mix(cl.d, INK, .74)); set('line', mix(cl.c, mat, .45)); set('mute', mix(cl.c, '#ffffff', .76)); }

window.PARTS = { palette, INK, COL, CK, mix, nameOf, mark, chip, way, wayPill, pill, pillYet, plusses, stripes, idp, strip, line8, rows8, duel, ovp, ic, fic, tile, scene, door, go, regoing, seg, count, crest, floor, half, banner, rays, wear };
})();
