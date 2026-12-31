/* THE SHARE PICTURE: assets/share.png, 1200 by 630, what a phone shows when somebody texts the link. A small billboard: the name of the game, where to play it,
   and under them our own town from across the street, as a skyline. The town is built out of the game's own shapes, bricks, panes, trees and people (world.js, home.js,
   people.js) and seen straight on by a camera of its own, low down. The cars from the side are drawn here. Nothing here ships: it only makes the picture.
   Everything that has to be read stays inside the middle square, because some phones cut the picture down to that.
   One command makes it, from ringchasers/, with the repo root served on that port:   node tools/share.mjs http://localhost:8972/ringchasers/
   A second word is another place for it: it is then left there in full color, and assets/share.png is not touched. */
import { createRequire } from 'module'; import { readFileSync, writeFileSync, mkdtempSync, rmSync } from 'fs'; import { dirname, join } from 'path'; import { fileURLToPath } from 'url'; import { tmpdir } from 'os'; import { execFileSync } from 'child_process';
const { chromium } = createRequire(import.meta.url)('playwright'), D = join(dirname(fileURLToPath(import.meta.url)), '..'), url = process.argv[2], out = process.argv[3];
const swap = (t, a, b) => { if (t.split(a).length !== 2) throw Error('share.mjs: not once in the source any more: ' + a); return t.replace(a, () => b); };
const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1200, height: 630 } }); p.on('pageerror', e => console.log(String(e.stack).slice(0, 600)));
await p.goto(url + 'style.css'); await p.setContent('<body></body>');
await p.evaluate(() => { window.INLINE = {}; });
for (const f of ['assets/props.js', 'people.js', 'rig.js', 'world.js', 'kits.js', 'drills.js', 'club-maker.js', 'home.js']) {
  let t = readFileSync(join(D, f), 'utf8'); if (f === 'home.js') t = swap(t, 'window.HOME = { live,', 'window.HOME = { brick, panes, glass, FOLK, live,'); await p.addScriptTag({ content: t });
}
const b64 = (f, m) => `data:${m};base64,` + readFileSync(join(D, f)).toString('base64');
const inl = {}; for (const s of await p.evaluate(() => [...SHEETS.flatMap(s => [s + '.png', s + '_p.png']), 'props.png'])) inl['assets/' + s] = b64('assets/' + s, 'image/png');
await p.evaluate(o => { window.INLINE = o; return PPL.load(); }, inl);
const png = await p.evaluate(async ({ logo, font }) => {
  const W = 1200, H = 630, S = 24, OX = 600, OY = 596, { box, can, ball, gable, vault, hash, HOURS } = R3, { rgb: c, mix, cv } = PPL, { brick, panes, glass, glyphs } = HOME;
  /* THE CAMERA: straight on, and only a little above the heads of the people. x runs to the right, y toward you, z up. y 0 is where the buildings stop and the pavement starts */
  const E = .2, SE = Math.sin(E), CE = Math.cos(E), CAM = { r: [1, 0, 0], u: [0, -SE, CE], f: [0, CE, SE] }, at = (x, y, z) => [OX + x * S, OY + (y * SE - (z || 0) * CE) * S];
  const J = c('#0f7f86'), JD = mix(J, [0, 0, 20], .35), JL = mix(J, [255, 255, 255], .28), T = c('#ffd35a'), white = c('#f3ead8'), dark = c('#2d3148'), stone = c('#8b8579');
  const L = [], P = [], add = (...a) => L.push(...a), mod = (a, n) => ((a % n) + n) % n;
  /* letters on a wall whose pixels are whole pixels of the picture, n of them wide */
  const txt = (t, n, bold) => { const g = glyphs(t), px = n / S, pz = n / S / CE; return { w: g.length * px, h: 5 * pz, on: (u, v) => { const x = Math.floor(u / px + 1e-6), y = Math.floor(-v / pz + 1e-6); return y >= 0 && y < 5 && x >= 0 && x < g.length && !!g[x][y]; } }; };

  /* THE GROUND */
  const road = [1.9, 5.7], land = (u, v, f, q) => { const x = q[0], y = q[1], h = hash(Math.floor(x * 6), Math.floor(y * 3)), pave = j => j ? c('#a79f93') : h > .9 ? c('#bfb6a6') : c('#c8c0b1');
    if (y > road[0] && y < road[1]) { if (y < road[0] + .2 || y > road[1] - .2) return c('#dcd4c4'); if (Math.abs(y - 3.8) < .11 && mod(x, 2.2) < 1.2) return c('#e8d9a0'); return h > .85 ? c('#4a4c5e') : h < .08 ? c('#5a5c6e') : c('#515366'); }
    if (y >= road[1]) { if (y < 7.2) return pave(mod(x, 1) < .05); }
    else if (Math.abs(x) < 9.2 && y > -.1) { const e = mod(x, .8) < .05 || mod(y, .8) < .1; return e ? c('#b99a80') : Math.floor(x / .8) + Math.floor(y / .8) & 1 ? c('#d9b896') : c('#d2ae8a'); }
    else if (y > -.1) return pave(mod(x, 1) < .05);
    else if (x > 9.7 && x < 15.7 && y > -7.2) { const X = Math.abs(x - 12.7), Y = y + 6.7, r = Math.hypot(X, Y), k = X < 1 && Y < 2.9; if (X > 2.88 || y > -.35 || y < -6.95 || Math.abs(r - 4.6) < .1 && Y > 0 || k && (X > .92 || Y > 2.65)) return c('#fff2dc'); return k ? c('#c65b3a') : h > .9 ? c('#3f8f86') : c('#469a90'); }
    const w = hash(Math.floor(x * 2.4 + y), Math.floor(y * 2.4)); return h > .93 ? c('#8dbf62') : w > .72 ? c('#6fa851') : h < .06 ? c('#5b9446') : c('#649e4b'); };
  add(box(-40, -12, -1, 80, 34, 1, land, { flat: 1 }));

  /* THE ARENA, its round end to the street */
  const br = brick(c('#b5573d'), c('#8e3f30')), AW = 6.1, AH = 4, AR = 2.75;
  for (const s of [-1, 1]) { const x = s < 0 ? -8.9 : 5.9; add(box(x, -6, 0, 3, 5.6, 2.7, (u, v, f, q) => { if (v < .35) return stone; if (v > 2.45) return white; if (v > 2.3) return J; const k = mod(u - .3, 1.2); if (f === 1 && k > .2 && k < 1 && v > .8 && v < 1.9) return k < .28 || k > .92 || v < .88 || v > 1.82 ? white : glass(k, v, .4); return br(u, v, f, q); }),
    vault(x, -6.2, 2.7, 3, 6, 1.5, (u, v, f, q) => mod(q[0] - x, 1) < .1 ? JL : J)); }
  add(box(-AW, -5, 0, AW * 2, 5, AH, (u, v, f, q) => { if (f === 2) return c('#7d7f92'); if (v < .3) return stone; if (v > AH - .24) return white; if (v > AH - .4) return J; const a = Math.abs(u - AW); if (f === 1) { if (a < 2.6 && v < 1.62) return glass(a, v, .58); if (a < 2.75 && v < 1.75) return white; if (a > 3.5 && a < 4.5 && v > .8 && v < 3.2) return a < 3.6 || a > 4.4 || v < .9 || v > 3.1 ? white : glass(a - 3.5, v, .46); } return br(u, v, f, q); }));
  const gn = txt('GAME NIGHT', 4), BW = gn.w + .84, BH = 1.55;
  add(vault(-AW - .15, -5, AH, AW * 2 + .3, 5.05, AR, (u, v, f, q) => { if (f === 1 && q[1] > 0) { const x = q[0] / (AW + .15), z = q[2] - AH, r = Math.hypot(x, z / AR); if (r > .955) return J; if (r > .87) return white; if (z < .14) return white; if (r > .84) return JD; return Math.abs(mod(q[0] + .1, 1) - .05) < .05 ? white : glass(q[0] + 9, z, .5); } return mod(q[1], 1.5) < .14 ? JL : J; }, 1));
  /* the board: bulbs round it, GAME NIGHT in lights */
  add(box(-BW / 2, 0, AH + .16, BW, .3, BH, (u, v, f) => { if (f !== 1) return dark; const px = 1 / S; if (u < 5 * px || u > BW - 5 * px || v < 5 * px || v > BH - 5 * px) { const k = Math.floor((u + v) * S / 5) & 1; return k ? c('#fff0b8') : c('#c97a2c'); } if (u < 7 * px || u > BW - 7 * px || v < 7 * px || v > BH - 7 * px) return dark; if (gn.on(u - .42, v - gn.h - .37)) return u < 3.5 ? c('#ffe28a') : c('#ffffff'); return mix(JD, [0, 0, 20], .3); }, { lit: 1 }));
  /* towers, canopy, and the name over the doors */
  for (const s of [-1, 1]) add(box(s * 5.55 - .7, -.9, 0, 1.4, 1.2, 5, (u, v, f, q) => f === 2 ? J : v > 4.78 ? white : v > 4.05 ? glass(u, v, .35) : v > 3.9 ? white : v < .35 ? stone : br(u, v, f, q)));
  add(box(-4.2, 0, 1.75, 8.4, 1.1, .16, white)); for (const x of [-4, -1.4, 1.4, 4]) add(can(x, .95, 0, .09, 1.8, dark));
  const hw = txt('HERONS', 7), SW_ = hw.w + .8, SH_ = hw.h + .62;
  add(box(-SW_ / 2, .9, 1.9, SW_, .2, SH_, (u, v, f) => { if (f !== 1) return dark; const px = 1 / S; if (u < 4 * px || u > SW_ - 4 * px || v < 4 * px || v > SH_ - 4 * px) return Math.floor((u + v) * S / 4) & 1 ? c('#ffe28a') : c('#d9903a'); return hw.on(u - .4, v - hw.h - .31) ? c('#fff3cf') : JD; }, { lit: 1 }));
  for (const x of [-7.4, 7.4]) add(can(x, -3, 4, .09, 2.5, dark), box(x - .7, -2.9, 6.3, 1.4, .16, .7, (u, v) => mod(u, .35) < .06 || mod(v, .35) < .05 ? c('#b9b3a4') : c('#fff6d8'), { lit: 1 }));

  /* THE GYM */
  { const x = -15.9, w = 5.8, h = 2.9, gb = brick(c('#e4d3b0'), c('#cbb78f'), .6), gw = txt('GYM', 6);
    add(box(x, -4.8, 0, w, 4.4, h, (u, v, f, q) => { if (v < .3) return J; if (f === 1) { const a = Math.abs(u - 1.5); if (a < .62 && v < 1.55) return a > .52 || v > 1.45 ? white : a < .04 ? dark : v > .7 && a > .14 && a < .42 && v < 1.3 ? c('#a9d2e2') : c('#5a4a58'); if (u > 2.9 && u < w - .4 && v > .8 && v < h - .65) return u < 3 || u > w - .5 || v < .9 || v > h - .75 ? white : glass(u - 3, v - .9, .45); } return gb(u, v, f, q); }),
      gable(x - .25, -5.1, h, w + .5, 5, 1.6, (u, v, f, q) => mod(q[0] - x, .55) < .08 ? mix(c('#4e6b8f'), [255, 255, 255], .18) : hash(q[0] * 6, q[1] * 6) > .9 ? c('#466182') : c('#4e6b8f')),
      box(x + w - 1.5, -1.9, h, .8, .7, 2.2, (u, v, f, q) => f === 2 ? dark : v > 2 ? white : gb(u, v, f, q)), box(x + .35, -.3, h - .75, gw.w + .55, .2, gw.h + .5, (u, v, f) => { if (f !== 1) return dark; if (u < .1 || u > gw.w + .45 || v < .1 || v > gw.h + .4) return white; return gw.on(u - .275, v - gw.h - .25) ? c('#fff3cf') : J; }, { lit: 1 })); }

  /* HOUSES. A flat roof with a white edge. shop: glass and a striped awning on the street */
  const col = [['#a8705a', '#855546'], ['#c9a87e', '#a98960'], ['#6f7fa6', '#586689'], ['#b8806a', '#93604e'], ['#8b7aa0', '#6d5f82'], ['#d9c39a', '#b89f74'], ['#7f9a8c', '#637d70'], ['#b5573d', '#8e3f30']];
  const house = (x, y, w, h, k, o) => { o = o || {}; const [a, z] = col[k], aw = o.shop && c(o.shop), d = 4;
    add(box(x, y - d, 0, w, d, h, panes(brick(c(a), c(z), .5), { w: 1.15, h: 1.3, lit: .4, base: o.shop ? 1.9 : .5, ground: o.shop ? 1.8 : 0, shop: (u, v) => { if (v < .28) return stone; if (v > 1.66) return white; const m = Math.abs(u - w * .5); if (m < .46) return m > .38 || v > 1.42 ? white : v > .65 && v < 1.3 && m < .28 ? c('#a9d2e2') : aw; return mod(u, 1.5) < .1 ? white : glass(u, v, .75); } })));
    if (o.shop) add(R3.hull([[0, .55, .83, .83 * 1.98 + .55 * (y + .05)], [0, -1, 0, -y], [0, 0, -1, -1.38], [1, 0, 0, x + w - .15], [-1, 0, 0, -x - .15], [0, 1, 0, y + .9]], [x + .15, y, 1.38, x + w - .15, y + .9, 2.05], (u, v, f, q) => Math.floor((q[0] - x) / .4) & 1 ? white : aw));
    if (o.roof) add(gable(x - .18, y - d - .2, h, w + .36, d + .4, 1.5, (u, v, f, q) => mod(q[0] - x, .5) < .07 ? mix(c(o.roof), [255, 255, 255], .14) : c(o.roof)), box(x + w * .7, y - 1.8, h, .6, .6, 1.7, (u, v, f, q) => v > 1.5 ? white : brick(c('#a8705a'), c('#855546'), .4)(u, v, f, q)));
    else { add(box(x - .12, y - d, h, w + .24, d + .12, .34, (u, v, f) => f === 2 ? c('#85879a') : v < .1 ? mix(white, [0, 0, 0], .16) : white)); if (o.unit) add(box(x + w * .16, y - 2.4, h, 1.2, 1, .95, (u, v, f) => f === 1 && mod(v, .3) < .1 ? c('#6d7186') : c('#8a8fa3'))); if (o.tank) { const X = x + w * .7, Y = y - 1.6; add(can(X - .45, Y, h, .06, 1.1, dark), can(X + .45, Y, h, .06, 1.1, dark), can(X, Y, h + .95, .68, 1.15, (u, v, f, q) => mod(q[2], .42) < .07 ? c('#7d4a2c') : c('#a5673f')), can(X, Y, h + 2.1, .76, .1, c('#8d5533')), can(X, Y, h + 2.2, .45, .16, c('#8d5533'))); } } };
  /* the near row */
  house(-20.9, -.4, 4.3, 4.3, 5, { shop: '#d8503a', unit: 1 }); house(-25.4, -.4, 4.2, 5.7, 7, { shop: '#0f7f86', tank: 1 }); house(20.9, -.4, 4.3, 5.7, 3, { shop: '#ffb43a', tank: 1 });
  /* the office */
  { const x = 16.4, w = 4.1, ob = brick(c('#7d5a78'), c('#634561'), .45), ow = txt('OFFICE', 3); house(x, -.4, w, 4.2, 4, { unit: 1 }); const q0 = L.find(q => q.a[0] === x && q.b[2] === 4.2); q0.m = panes(ob, { w: 1, h: 1.2, base: 1.8, lit: .6, ground: 1.75, shop: (u, v) => { const a = Math.abs(u - w / 2); if (a < .45 && v < 1.35) return a > .36 || v > 1.25 ? white : v > .6 && a < .26 ? c('#a9d2e2') : c('#3e2f45'); if (a > .75 && v > .4 && v < 1.35 && a < w / 2 - .25) return a < .83 || a > w / 2 - .33 || v < .48 || v > 1.27 ? white : glass(a, v, .5); return c('#d8cbb4'); } });
    add(box(x + w / 2 - ow.w / 2 - .22, -.38, 1.52, ow.w + .44, .2, ow.h + .36, (u, v, f) => f !== 1 ? dark : ow.on(u - .22, v - ow.h - .18) ? c('#fff3cf') : JD, { lit: 1 })); }
  house(25.5, -.4, 4, 3.4, 6, { shop: '#4e6b8f' }); house(-29.7, -.4, 4, 3.6, 2, { shop: '#ffb43a' });
  /* the row behind it */
  house(-23.2, -6.5, 4.6, 7.4, 2, { unit: 1 }); house(-18.2, -6.8, 4, 6.4, 0, {}); house(-13.8, -7.4, 4.4, 6.5, 4, { tank: 1 }); house(9.5, -8, 4, 5, 1, { unit: 1 }); house(13.8, -8.2, 3.6, 6.6, 2, { tank: 1 }); house(17.8, -6.6, 3.9, 7, 0, { unit: 1 }); house(22.4, -7, 4.6, 7.8, 4, {});

  /* the street court's hoop */
  add(can(12.7, -7, 0, .1, 2.5, dark), box(11.65, -6.8, 2.25, 2.1, .1, 1.35, (u, v) => { const px = 1 / S, a = Math.abs(u - 1.05); if (u < 2 * px || u > 2.1 - 2 * px || v < 2 * px || v > 1.35 - 2 * px) return c('#d8503a'); return a < .42 && v > .28 && v < .95 && (a > .34 || v < .36 || v > .87) ? c('#d8503a') : white; }), box(12.28, -6.7, 2.3, .84, .7, .1, c('#ff7a2b')));

  /* PICTURES THAT STAND IN THE TOWN. Each is a canvas, and the pixel of it that touches the ground */
  const box2 = (src, sx, sy, sw, sh, k) => { const w = Math.max(1, Math.round(sw * k)), h = Math.max(1, Math.round(sh * k)), d = src.getContext('2d').getImageData(sx, sy, sw, sh).data, o = cv(w, h), g = o.getContext('2d'), im = g.createImageData(w, h);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { let r = 0, e = 0, q = 0, n = 0, N = 0; for (let y = j / k; y < (j + 1) / k; y += .25) for (let x = i / k; x < (i + 1) / k; x += .25) { const a = (Math.min(sh - 1, Math.floor(y)) * sw + Math.min(sw - 1, Math.floor(x))) * 4; N++; if (d[a + 3] < 128) continue; r += d[a]; e += d[a + 1]; q += d[a + 2]; n++; } if (n < N * .42) continue; const z = (j * w + i) * 4; im.data[z] = r / n; im.data[z + 1] = e / n; im.data[z + 2] = q / n; im.data[z + 3] = 255; } g.putImageData(im, 0, 0); return o; };
  const made = {}, stand = (n, x, y, k, tint) => { k = k || 1; const q = PROPS[n], s = made[n + k] || (made[n + k] = box2(PPL.props.c, q[0], q[1], q[2], q[3], k)); P.push({ n, s, ax: Math.round(q[4] * k), ay: Math.round(q[5] * k), x, y, tint, k }); };
  const FK = HOME.FOLK * 1.22, who = (k, x, y, fr, f, o) => { const a = PPL.someone(k, o), s = PPL.folk(a, fr, f); P.push({ n: 'man', s: box2(s, 0, 0, s.width, s.height, FK), ax: Math.round(28 * FK), ay: Math.round(58 * FK), x, y }); };
  /* a car from the side, its nose to the right. The height of its roof at every step along it, then glass, doors, lights and wheels */
  const car = (x, y, color, kind, left) => { const w = 78, h = 36, s = cv(w, h), g = s.getContext('2d'), C = c(color), top = i => { const cab = kind === 'pickup' ? [30, 34, 50, 60] : kind === 'wagon' ? [5, 9, 46, 58] : [14, 25, 46, 59]; const [a, b, d, e] = cab, body = i > e ? 19 - Math.max(0, i - 70) * .5 : 19 - Math.max(0, 4 - i) * .6; if (i < a || i > e) return body; const t = i < b ? (i - a) / (b - a) : i > d ? (e - i) / (e - d) : 1; return Math.max(body, 19 + 12 * t); }, at_ = kind === 'pickup' ? [34, 52] : kind === 'wagon' ? [10, 51] : [23, 51], wheel = [16, 61];
    const px = (i, j, q) => { g.fillStyle = PPL.hex(q); g.fillRect(left ? w - 1 - i : i, h - 1 - j, 1, 1); }, inside = (i, j) => i >= 1 && i < w - 1 && j >= 5 && j <= top(i) && !wheel.some(a => Math.hypot(i - a, j - 7) < 8.2);
    for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) { const r = Math.min(...wheel.map(a => Math.hypot(i - a, j - 7))); if (r < 7.3) { px(i, j, r > 4.2 ? c('#23253a') : r > 3.2 ? c('#6d7186') : r < 1.2 ? c('#6d7186') : c('#c9ccd6')); continue; } if (!inside(i, j)) { if (r < 9 && j > 3 && j < 17) px(i, j, c('#1a1b2c')); continue; }
      const edge = !inside(i, j + 1) || !inside(i - 1, j) || !inside(i + 1, j) || j === 5; let q = j > 16 ? mix(C, [255, 255, 255], .16) : j > 9 ? C : mix(C, [10, 10, 50], .22); if (j === 17) q = mix(C, [255, 255, 255], .42); if (j < 8) q = mix(C, [30, 30, 60], .55);
      const roof = top(i), pil = [at_[0], kind === 'pickup' ? -9 : Math.round((at_[0] + at_[1]) / 2 + 1), at_[1]]; if (j > 19 && j < roof - 2 && !pil.some(a => Math.abs(i - a) < 1)) q = (i + j) % 17 > 12 ? c('#cfe9f2') : c('#6da7c6'); if (j <= 16 && j > 8 && pil.some(a => i === a)) q = mix(C, [0, 0, 40], .35); if (j === 14 && pil.some(a => i > a - 7 && i < a - 3) && i > 20) q = white;
      if (i > w - 6 && j > 11 && j < 16) q = c('#fff3b8'); if (i < 5 && j > 11 && j < 16) q = c('#e0483a'); if (edge) q = mix(q, [16, 14, 40], .62); px(i, j, q); }
    P.push({ n: 'car', s, ax: w / 2, ay: h - 2, x, y }); };
  const au = [1.55, .74, .28], ro = [1.42, .52, .3];
  for (const [n, x, y, k, t] of [['b5', -9.7, -5.8, 1.05, au], ['p3', -16.1, -5.4, 1], ['b5', -21, -5.6, 1, ro], ['b5', 9.2, -4.6, .9, ro], ['b2', 15.8, -7.4, .84, au], ['p3', 20.8, -5.6, 1], ['b5', 9.7, -7.5, .9], ['p3', 15.3, -7.6, .8]]) stand('tree-' + n, x, y, k, t);
  for (let i = 0; i < 40; i++) { const x = -26 + i * 1.35 + hash(i, 3) * .6; stand('tree-' + ['b5', 'p3', 'b5', 'b2'][Math.floor(hash(i, 9) * 4)], x, -11.4 + hash(i, 5), .56, [au, null, ro, au, null][Math.floor(hash(i, 7) * 5)]); }
  for (const x of [-22, -16.3, -9.9, -5, 5, 9.7, 15.9, 21]) stand('postlamp', x, 1.5, 1);
  for (const [x, y] of [[-13.1, .9], [16.4, .7], [-24.4, 6.9]]) stand('blossom', x, y, 1); for (const x of [-3.1, 3.1, -7.2, 7.2]) stand('planter', x, 1, .8);
  for (const [n, x, y] of [['shrub-8', -10.6, .1], ['shrub-5', -11.6, .1], ['shrub-5', -17, -.2], ['shrub-8', 8.9, -.4], ['shrub-5', 16.2, -.6], ['bin', -8.6, 1.4], ['bin', 20.4, 1.2]]) stand(n, x, y, 1);
  /* the near edge: a strip of green with flowers in it, low, so nothing stands in front of the town */
  for (let i = 0; i < 19; i++) { const x = -25.4 + i * 2.8 + hash(i, 21) * 1.5, r = hash(i, 23); stand(r > .72 ? 'planter' : r > .4 ? 'shrub-8' : 'shrub-5', x, 8.1 + hash(i, 22) * .5, r > .72 ? .9 : 1, r < .55 && r > .4 ? au : null); }
  const bench = x => add(box(x, .55, .42, 1.9, .5, .12, c('#c58a4e')), box(x, .5, .62, 1.9, .1, .5, (u, v) => mod(v, .25) < .06 ? c('#8a5a2b') : c('#c58a4e')), box(x + .12, .5, 0, .1, .5, 1.1, dark), box(x + 1.68, .5, 0, .1, .5, 1.1, dark)); bench(-19.6); bench(13.4);
  car(-19.4, 4.9, '#4f8fe0', 'sedan'); car(-10.4, 3, '#ffb43a', 'pickup', 1); car(-3.4, 5, '#e0554d', 'sedan'); car(8.2, 4.9, '#efe6d2', 'wagon'); car(14.6, 3, '#2fa89a', 'wagon', 1); car(22.4, 4.9, '#8a5fd0', 'sedan');
  const fan = { shirt: '#0f7f86', topC: '#ffd35a', top: 'stripe', hat: '#ffd35a' }, hoop = { shorts: true };
  [[61, -4.3, 1.5, 2, 2, fan], [62, -5.8, 1.3, 5, 2, fan], [64, -2, 1.3, 8, 0, fan], [65, -1.1, 1.5, 22, 4, fan], [66, .2, 1.2, 8, 0], [67, 1.2, 1.5, 21, 4, fan], [68, 2.2, 1.3, 3, 6, fan], [69, 4.2, 1.5, 6, 6], [70, 6.3, 1.3, 1, 6, fan], [3, -8, 1.2, 2, 2], [9, -12.2, 1.4, 5, 2], [14, -14.6, 1.1, 3, 6], [17, -18.4, 1.3, 2, 2], [22, -21.4, 1.2, 6, 6], [31, -24, 1.4, 1, 2], [33, 10.6, 1.3, 5, 6], [36, 17.6, 1.2, 2, 2], [38, 19.4, 1.4, 6, 6], [41, 22.6, 1.2, 3, 2], [44, 24.6, 1.3, 1, 6], [46, -20.6, 6.6, 2, 2], [47, -12.6, 6.5, 5, 2], [49, 16.8, 6.6, 6, 2]].forEach(a => who(...a));
  [[50, 11.4, -4.4, 21, 1, { shirt: '#ff8f5a' }], [57, 13.8, -4.9, 2, 6, { shirt: '#f4f1e6' }], [64, 14.6, -2.6, 5, 6, { shirt: '#3d7fd9' }], [71, 11.2, -1.8, 3, 1, { shirt: '#e0a030' }]].forEach(([k, x, y, fr, f, o]) => who(k, x, y, fr, f, { ...hoop, ...o }));

  /* THE PICTURE OF IT: as bake() in world.js does it, through this camera. The sun is over your right shoulder */
  const N = W * H, z = new Float32Array(N).fill(-1e9), al = new Float32Array(N * 3), nr = new Float32Array(N * 3), pr = new Uint8Array(N), id = new Uint16Array(N), M = HOURS.morning, unit = a => { const l = Math.hypot(...a); return a.map(v => v / l); }, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const sun = unit([.5, .72, .62]), ids = new Map(L.map((q, i) => [q, i + 1])), glow = new Uint8Array(N);
  R3.raster(L, CAM, W, H, OX, OY, S, z, (i, q, o, O) => { const Q = [0, 1, 2].map(k => O[k] + CAM.f[k] * o.t), f = Math.abs(o.n[2]) > .6 && q.k !== 4 || o.n[2] > .9 ? 2 : Math.abs(o.n[0]) > Math.abs(o.n[1]) ? 0 : 1, a = typeof q.m === 'function' ? q.m(f === 0 ? q.b[1] - Q[1] : Q[0] - q.a[0], f === 2 ? Q[1] - q.a[1] : Q[2] - q.a[2], f, Q, q) : q.m; for (let k = 0; k < 3; k++) { al[i * 3 + k] = a[k]; nr[i * 3 + k] = o.n[k]; } id[i] = ids.get(q); glow[i] = q.lit && f === 1 ? 1 : 0; });
  P.forEach((q, n) => { const w = q.s.width, h = q.s.height, d = q.s.getContext('2d').getImageData(0, 0, w, h).data, [X, Y] = at(q.x, q.y).map(Math.round); for (let j = 0; j < h; j++) for (let e = 0; e < w; e++) { const a = X + e - q.ax, b = Y + j - q.ay, s = (j * w + e) * 4; if (a < 0 || b < 0 || a >= W || b >= H || d[s + 3] < 128) continue; const i = b * W + a, up = (q.ay - j) / S, t = q.y * CE + (up > 0 ? up * SE / CE : -up * CE / SE) + .12; if (t < z[i]) continue; z[i] = t; pr[i] = 1; glow[i] = 0; id[i] = 1000 + n; const C = [d[s], d[s + 1], d[s + 2]]; if (q.tint && C[1] > C[0] && C[1] > C[2]) { const g = C[1]; for (let k = 0; k < 3; k++) C[k] = g * q.tint[k]; } for (let k = 0; k < 3; k++) al[i * 3 + k] = C[k]; } });
  const sr = unit([-sun[1], sun[0], 0]), su = [sun[1] * sr[2] - sun[2] * sr[1], sun[2] * sr[0] - sun[0] * sr[2], sun[0] * sr[1] - sun[1] * sr[0]], SCAM = { r: sr, u: su, f: sun }, SW = 1700, SH = 1100, sc = 24, sz = new Float32Array(SW * SH).fill(-1e9), blk = L.filter(q => !q.flat);
  for (const q of P) { const k = q.k || 1, r = q.n === 'man' ? .22 : 0; if (/^tree-b/.test(q.n)) blk.push(can(q.x, q.y, 0, .25, 2 * k, 0), ball(q.x, q.y, 3.6 * k, 1.9 * k, 0)); else if (/^tree-p/.test(q.n)) blk.push(can(q.x, q.y, .4, 1.4 * k, 1.6 * k, 0), can(q.x, q.y, 2 * k, .8 * k, 2 * k, 0)); else if (q.n === 'car') blk.push(box(q.x - 1.5, q.y - 1.2, .15, 3, 1.3, .8, 0)); else if (r) blk.push(can(q.x, q.y, 0, r, 1, 0)); else if (q.n === 'postlamp') blk.push(can(q.x, q.y, 0, .08, 2.4, 0)); else if (q.n === 'blossom') blk.push(ball(q.x, q.y, 1.5, .8, 0)); else blk.push(ball(q.x, q.y, .4, .6, 0)); }
  R3.raster(blk, SCAM, SW, SH, SW / 2, SH / 2, sc, sz);
  const town = cv(W, H), tg = town.getContext('2d'), im = tg.createImageData(W, H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x, t = z[i]; if (t < -1e8) continue; const u = (x + .5 - OX) / S, v = (OY - y - .5) / S, Q = [0, 1, 2].map(k => CAM.r[k] * u + CAM.u[k] * v + CAM.f[k] * t), n = [nr[i * 3], nr[i * 3 + 1], nr[i * 3 + 2]], p_ = pr[i];
    let d = p_ ? .62 : Math.max(0, dot(n, sun)), lit = 1; if (d > 0) { const a = Math.floor(SW / 2 + dot(Q, sr) * sc), b = Math.floor(SH / 2 - dot(Q, su) * sc); if (a >= 0 && b >= 0 && a < SW && b < SH && sz[b * SW + a] > dot(Q, sun) + (p_ ? 3.4 : .16)) lit = p_ ? .8 : 0; }
    const am = p_ ? .92 : .7 + .3 * Math.max(0, n[2]); let k = [0, 1, 2].map(q => M.sky[q] * am + M.c[q] * d * lit), e = 1; if (glow[i]) k = [1.1, 1.06, 1];
    if (x && y && x < W - 1 && y < H - 1) { const far = Math.max(t - z[i - 1], t - z[i + 1], t - z[i - W]), near = Math.max(z[i - 1] - t, z[i + 1] - t, z[i - W] - t); if (!p_) { if (far > .55) e = .66; else if (near > .8) e = .82; else if (n[2] > .9 && id[i + W] === id[i] && nr[(i + W) * 3 + 2] < .5) e = 1.16; } else if (far > .8 && q_(i)) e = .7; }
    /* the row behind stands back in the haze */
    const hz = Q[1] < -6.3 && Math.abs(Q[0]) > 9 ? Math.min(.26, (-6.3 - Q[1]) * .05 + .12) : 0, hc = [150, 190, 214]; for (let q = 0; q < 3; q++) { const a = Math.max(0, Math.min(255, al[i * 3 + q] * k[q] * e)); im.data[i * 4 + q] = a + (hc[q] - a) * hz; } im.data[i * 4 + 3] = 255; }
  function q_(i) { return id[i] !== id[i - 1] || id[i] !== id[i + 1] || id[i] !== id[i - W]; }
  tg.putImageData(im, 0, 0);
  const px = (g, x, y, w, h, f) => { g.fillStyle = f; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  /* the net, the ball, and the club's flags */
  { const [X, Y] = at(12.7, -6, 2.3); for (let j = 0; j < 12; j++) { const n = Math.round(8 - j * .35); for (let i = -n; i <= n; i++) if (Math.abs(i) === n || mod(i + j, 5) === 0 || mod(i - j, 5) === 0) px(tg, X + i, Y + 2 + j, 1, 1, '#ffffff'); } tg.drawImage(box2(PPL.ball(1), 0, 0, PPL.ball(1).width, PPL.ball(1).height, .62), Math.round(X - 22), Math.round(Y - 8)); }
  for (const [i, x, zz] of [[0, -5.55, 5], [1, 5.55, 5]]) { const [X, Y] = at(x, -.3, zz); px(tg, X - 1, Y - 28, 2, 29, '#2d3148'); for (let k = 0; k < 24; k++) { const s = Math.sin(-k * .34 + i * 1.7), d = Math.round(s * k * .1); px(tg, X + 1 + k, Y - 28 + d, 1, 14, k > 17 ? '#fff6e2' : s > .3 ? '#ffe08b' : '#ffd35a'); } }

  /* THE SKY: clear, paler toward the ground, in steps like the rest of the picture. The far towers stand taller toward both sides and leave the middle to the words */
  const sky = cv(W, H), s = sky.getContext('2d'), si = s.createImageData(W, H), hi = c('#2468b4'), lo = c('#bfe6f0'), BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], HZ = 520;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const n = 22, a = Math.min(1, y / HZ) ** 1.45 * n, q = Math.min(1, Math.floor(a + BAY[(y >> 1 & 3) * 4 + (x >> 1 & 3)] / 16) / n), m = mix(hi, lo, q), i = (y * W + x) * 4; for (let k = 0; k < 3; k++) si.data[i + k] = m[k]; si.data[i + 3] = 255; } s.putImageData(si, 0, 0);
  const far = (seed, base, lo, up, w0, f, lit, edge) => { for (let x = -10, i = 0; x < W - 16; i++) { const w = w0 + hash(i, seed) * w0, side = Math.max(0, (Math.abs(x + w / 2 - 600) - 250) / 350), h = lo + hash(i, seed + 1) * lo * .6 + side * up * (.55 + hash(i, seed + 4) * .45), y = base - h, r = hash(i, seed + 2); px(s, x, y, w, h + 90, f); px(s, x + w - 4, y, 4, h + 90, edge); if (r > .55) px(s, x + w * .25, y - 8, w * .5, 9, f); if (r > .7) px(s, x + w * .5 - 1, y - 26, 3, 20, f); for (let b = 7; b < h; b += 10) for (let a = 5; a < w - 9; a += 8) if (hash(a + i * 9, b + seed) > .4) px(s, x + a, y + b, 4, 5, lit); x += w + (hash(i, seed + 3) > .7 ? 8 : 0); } };
  far(11, 540, 90, 300, 30, '#93c1da', '#abd1e4', '#86b6d1'); far(23, 550, 70, 190, 38, '#76a6c4', '#93bfd6', '#6a99b8');
  s.drawImage(town, 0, 0);

  /* THE WORDS: the logo's own letters, set over two lines so that a phone's square holds them, and where to play */
  const lg = new Image(); lg.src = logo; await lg.decode(); const lc = cv(lg.width, lg.height); lc.getContext('2d').drawImage(lg, 0, 0);
  const put = (sx, sy, sw, sh, x, y, k) => s.drawImage(k === 1 ? lc : box2(lc, sx, sy, sw, sh, k), k === 1 ? sx : 0, k === 1 ? sy : 0, k === 1 ? sw : Math.round(sw * k), k === 1 ? sh : Math.round(sh * k), Math.round(x), Math.round(y), k === 1 ? sw : Math.round(sw * k), k === 1 ? sh : Math.round(sh * k));
  put(0, 0, 215, 216, 361, 7, .72); put(238, 18, 311, 138, 532, 12, 1); put(559, 18, 545, 138, 328, 147, 1);
  put(404, 163, 540, 30, 330, 290, 1); put(310, 163, 32, 30, 290, 290, 1); put(1003, 163, 32, 30, 878, 290, 1);
  const ff = new FontFace('G', `url(${font})`); await ff.load(); document.fonts.add(ff);
  /* hard edges, a dark edge all round and a lip under it, like the logo */
  const line = (t, width, cx, top, tones, lip) => { const m = cv(1, 1).getContext('2d'); m.font = '100px G'; const size = 100 * width / m.measureText(t).width, o = cv(Math.ceil(width) + 40, Math.ceil(size * 1.4)), g = o.getContext('2d'); g.font = `${size}px G`; g.textBaseline = 'alphabetic'; g.lineWidth = size * .035; g.strokeStyle = '#fff'; g.fillStyle = '#fff'; const by = Math.round(size); g.strokeText(t, 20, by); g.fillText(t, 20, by); const d = g.getImageData(0, 0, o.width, o.height), w = o.width, h = o.height, on = (x, y) => x >= 0 && y >= 0 && x < w && y < h && d.data[(y * w + x) * 4 + 3] > 120; let y0 = h, y1 = 0; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (on(x, y)) { y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    const X = Math.round(cx - w / 2), r = 4; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (on(x, y)) { s.fillStyle = '#10213f'; s.fillRect(X + x - r, top + y - y0 - r + 1, r * 2 + 1, r * 2 - 1); s.fillRect(X + x - r + 1, top + y - y0 - r, r * 2 - 1, r * 2 + 1 + lip); }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (on(x, y)) { for (let k = 1; k <= lip; k++) if (!on(x, y + k)) px(s, X + x, top + y - y0 + k, 1, 1, tones[3]); } for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (on(x, y)) { const q = (y - y0) / (y1 - y0); px(s, X + x, top + y - y0, 1, 1, !on(x, y - 1) || !on(x, y - 2) ? tones[0] : q < .5 ? tones[1] : tones[2]); } return y1 - y0 + 1; };
  line('PLAY NOW AT', 250, 600, 329, ['#ffffff', '#fff6e2', '#f3e6c8', '#a98c5c'], 2);
  line('RUNTHE.GG/RINGCHASERS', 596, 600, 363, ['#fffbe0', '#ffe066', '#ffc933', '#a8620c'], 3);
  return sky.toDataURL();
}, { logo: b64('assets/logo.png', 'image/png'), font: b64('fonts/graduate.ttf', 'font/ttf') });
await b.close(); const raw = Buffer.from(png.split(',')[1], 'base64');
if (out) { writeFileSync(out, raw); console.log(out); }
else { const t = mkdtempSync(join(tmpdir(), 'share-')), f = join(t, 'share.png'); writeFileSync(f, raw); try { console.log(String(execFileSync('python3', [join(D, 'tools/icons.py'), 'share', f])).trim()); } finally { rmSync(t, { recursive: true }); } }
