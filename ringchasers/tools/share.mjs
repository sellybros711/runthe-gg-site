/* THE SHARE PICTURE: assets/share.png, 1200 by 630. Our own town, out of the game's own drawing (home.js and world.js), made wide: the arena in the middle,
   two streets, and houses out to both edges, under a clear sky with the logo in it. Nothing here ships: it only makes the picture.
   node tools/share.mjs http://localhost:8941/ringchasers/ [out.png]   then: python3 tools/icons.py share out.png */
import { createRequire } from 'module'; import { readFileSync, writeFileSync } from 'fs'; import { dirname, join } from 'path'; import { fileURLToPath } from 'url';
const { chromium } = createRequire(import.meta.url)('playwright'), D = join(dirname(fileURLToPath(import.meta.url)), '..'), url = process.argv[2], out = process.argv[3] || join(D, 'assets/share.png');
const Z = 1;   /* how much larger than on the home screen the town is drawn */
const swap = (t, l) => { for (const [a, b] of l) { if (t.split(a).length !== 2) throw Error('share.mjs: not once in the source any more: ' + a); t = t.replace(a, () => b); } return t; };
const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1200, height: 630 } }); p.on('pageerror', e => console.log(String(e.stack).slice(0, 600)));
await p.goto(url + 'style.css'); await p.setContent('<body></body>');
await p.evaluate(() => { window.INLINE = {}; });
for (const f of ['assets/props.js', 'people.js', 'rig.js', 'world.js', 'kits.js', 'drills.js', 'club-maker.js', 'home.js']) {
  let t = readFileSync(join(D, f), 'utf8');
  if (f === 'world.js') t = swap(t, [['S = 23.26', `S = ${23.26 * Z}`], ['SW = 520, SH = 520, sc = 13', 'SW = 1500, SH = 1500, sc = 22'], ["else if (m.startsWith('car')) blk", "else if (m.startsWith('car') && m.endsWith('f')) blk.push(box(x - 1.4, y - .8, .2, 2.8, 1.6, .9, 0)); else if (m.startsWith('car')) blk"]]);
  if (f === 'home.js') t = swap(t, [['window.HOME = { live,', 'window.HOME = { town, brick, panes, glass, FOLK, MEN, live,']]);
  await p.addScriptTag({ content: t });
}
const logo = 'data:image/png;base64,' + readFileSync(join(D, 'assets/logo.png')).toString('base64');
const inl = {}; for (const s of await p.evaluate(() => [...SHEETS.flatMap(s => [s + '.png', s + '_p.png']), 'props.png'])) inl['assets/' + s] = 'data:image/png;base64,' + readFileSync(join(D, 'assets', s)).toString('base64');
await p.evaluate(o => { window.INLINE = o; return PPL.load(); }, inl);
const png = await p.evaluate(async ({ Z, logo }) => {
  const W = 1200, H = 630, OX = 585, OY = 556, K = 21, { box, can, ball, gable, hash, GLOW, Q } = R3, { rgb: c, mix } = PPL, { brick, panes, word, wordW } = HOME, cv = PPL.cv;
  /* the site's trees and cars at this size, and the cars turned the other way for the long street */
  { const s = PPL.props.c, names = Object.keys(PROPS), big = cv(Math.max(1300, Math.ceil(s.width * Z)), Math.ceil(s.height * Z) + 110), g = big.getContext('2d'), P = {}; let fx = 0;
    /* three to one with hard edges, then the mean: the pixels stay the same size as each other */
    const t = cv(s.width * 5, s.height * 5), a = t.getContext('2d'); a.imageSmoothingEnabled = false; a.drawImage(s, 0, 0, t.width, t.height); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(t, 0, 0, s.width * Z, s.height * Z);
    for (const n of names) P[n] = PROPS[n].map(v => Math.round(v * Z)); const y0 = Math.ceil(s.height * Z) + 2; for (const n of names.filter(n => /^car/.test(n))) { const q = P[n]; g.save(); g.translate(fx + q[2], y0); g.scale(-1, 1); g.drawImage(big, q[0], q[1], q[2], q[3], 0, 0, q[2], q[3]); g.restore(); P[n + 'f'] = [fx, y0, q[2], q[3], q[2] - q[4], q[5]]; fx += q[2] + 2; }
    for (const n of names.filter(n => /^tree/.test(n))) { const q = P[n], w = Math.round(q[2] * .56), h = Math.round(q[3] * .56); g.drawImage(t, PROPS[n][0] * 5, PROPS[n][1] * 5, PROPS[n][2] * 5, PROPS[n][3] * 5, fx, y0, w, h); P[n.replace('tree', 'far')] = [fx, y0, w, h, q[4] * .56, q[5] * .56]; fx += w + 2; }
    Object.assign(PROPS, P); PPL.props = { c: big, d: g.getImageData(0, 0, big.width, big.height).data, w: big.width }; }
  const club = { name: 'Herons', c: '#0f7f86', t: '#ffd35a', mark: 'heron' }, T = HOME.town(club, { arena: 2, gym: 1, scout: 0 }, 0), A = T.A, base = T.L[0], white = c('#f3ead8');
  const move = (q, dx, dy) => { const o = { ...q, a: [q.a[0] + dx, q.a[1] + dy, q.a[2]], b: [q.b[0] + dx, q.b[1] + dy, q.b[2]] }; if (q.k === 2) o.c = [q.c[0] + dx, q.c[1] + dy, q.c[2]]; if (q.k === 3) o.c = [q.c[0] + dx, q.c[1] + dy]; return o; };
  const isOffice = q => q.a[0] > .5 && q.b[0] < 5 && q.a[1] > 7.5 && q.b[1] < 12, isTown = q => q.a[0] >= A.x - .3 && q.b[0] < 7.2 && q.a[1] > A.y - .3 && q.b[1] < 1.6;
  const L = [], add = (...a) => L.push(...a), OFX = -10.6, OFY = 1.4;
  /* THE GROUND, as far as the back row of houses. The long street is the game's. The second one runs down from the right, and past it is more town */
  const X0 = 8.4, X1 = 12.1, X2 = -21.6, X3 = -17.9, asph = (h) => h > .85 ? c('#4a4c5e') : h < .08 ? c('#5a5c6e') : c('#515366'), pave = (h, j) => j ? c('#a79f93') : h > .9 ? c('#bfb6a6') : c('#c8c0b1');
  const land = (u, v, f, P) => { const x = P[0], y = P[1], h = hash(Math.floor(x * 5), Math.floor(y * 5)), m = (a, b) => ((a % b) + b) % b;
    if (x > X0 && x < X1 && (y < 2.3 || y > 6)) { if (x < X0 + .12 || x > X1 - .12) return c('#c9c2b4'); if (Math.abs(x - (X0 + X1) / 2) < .06 && m(y, 1.6) < .9) return c('#e8d9a0'); if (y > -7.6 && y < -5.4 && m(y, .55) < .32) return c('#e4dfd2'); return asph(h); }
    if (x > X2 && x < X3 && y > 6) { if (x < X2 + .12 || x > X3 - .12) return c('#c9c2b4'); if (Math.abs(x - (X2 + X3) / 2) < .06 && m(y, 1.6) < .9) return c('#e8d9a0'); return asph(h); }
    if (y >= 6.8 && (x > X2 - .8 && x <= X2 || x >= X3 && x < X3 + .8)) return pave(h, m(y, 1) < .05 || x > X2 - .06 && x <= X2 || x >= X3 && x < X3 + .06);
    if (y < 1.5 && (x > X0 - .8 && x <= X0 || x >= X1 && x < X1 + .8)) return pave(h, m(y, 1) < .05 || x > X0 - .06 && x <= X0 || x >= X1 && x < X1 + .06);
    /* the street court, behind the gym */
    if (x > 1.5 && x < 7.1 && y > -13.6 && y < -8) { const cx = 4.3, r = Math.hypot(x - cx, y + 13.2), k = Math.abs(x - cx) < .9 && y < -10.8; if (x < 1.62 || x > 6.98 || y > -8.12 || y < -13.48 || Math.abs(r - 3.3) < .06 || k && (Math.abs(Math.abs(x - cx) - .86) < .05 || y > -10.88)) return c('#fff2dc'); return k ? c('#c65b3a') : h > .9 ? c('#3f8f86') : c('#469a90'); }
    if (x > .7 && x < 7.6 && y > -14.2 && y < -4.4) return pave(h, m(x, 1) < .05 || m(y, 1) < .05);
    /* a path through the park on the near side */
    if (y > 6.8 && x < 4 && x > X3) { const p = 9 + Math.sin(x * .55) * .7; if (Math.abs(y - p) < .42) return h > .85 ? c('#cdae86') : c('#d9bd94'); }
    if (y > 1.5 && y < 6.8 || x > -12 && x < 6.6 && y > -2.6 && y <= 1.5) return base.m(u, v, f, P);
    const w = hash(Math.floor(x * 2.4 + y), Math.floor(y * 2.4)); return h > .93 ? c('#8dbf62') : w > .72 ? c('#6fa851') : h < .06 ? c('#5b9446') : c('#649e4b'); };
  add(R3.hull([[0, 0, 1, 0], [0, 0, -1, 1], [-Q, -Q, 0, K * Q], [1, 0, 0, 60], [-1, 0, 0, 60], [0, 1, 0, 60], [0, -1, 0, 60]], [-60, -60, -1, 60, 60, 0], land, { flat: 1 }));
  for (const q of T.L.slice(1)) if (isOffice(q)) add(move(q, OFX, OFY)); else if (isTown(q)) add(q);
  /* the court's hoop */
  add(can(4.3, -13.9, 0, .08, 2.7, c('#2d3148')), box(3.65, -13.8, 2, 1.3, .08, .9, (u, v) => u < .1 || u > 1.2 || v < .1 || v > .8 || u > .4 && u < .9 && v > .15 && v < .5 && (u < .48 || u > .82 || v < .22 || v > .43) ? c('#d8503a') : white), box(4, -13.72, 2.05, .6, .5, .07, c('#ff7a2b')));
  /* HOUSES. A flat roof with a tank, or a gable. shop: a striped awning over glass on the street side */
  const col = [['#a8705a', '#855546'], ['#c9a87e', '#a98960'], ['#6f7fa6', '#586689'], ['#b8806a', '#93604e'], ['#8b7aa0', '#6d5f82'], ['#d9c39a', '#b89f74'], ['#7f9a8c', '#637d70']], awn = ['#d8503a', '#0f7f86', '#ffb43a', '#4e6b8f'];
  const lots = [], house = (x, y, w, d, h, k, o) => { o = o || {}; lots.push([x, y, w, d]); const [a, z] = col[k % col.length], wall = brick(c(a), c(z), .5), aw = c(awn[k % 4]);
    add(box(x, y, 0, w, d, h, panes(wall, { w: 1.05, h: 1.15, lit: .4, base: o.shop ? 1.55 : .5, ground: o.shop ? 1.45 : 0, shop: (u, v, f, Lw) => v < .25 ? c('#8b8579') : v > 1.3 ? white : u % 1.3 > .18 ? HOME.glass(u, v, .55) : white })));
    if (o.shop) { add(box(x + .2, y + d, 1.2, w - .4, .55, .12, (u, v, f, P) => Math.floor((P[0] - x) / .3) & 1 ? white : aw)); add(box(x + w, y + .2, 1.2, .55, d - .4, .12, (u, v, f, P) => Math.floor((P[1] - y) / .3) & 1 ? white : aw)); }
    if (o.roof) add(gable(x - .15, y - .15, h, w + .3, d + .3, o.roof, (u, v, f, P) => { const e = ((P[0] + P[1]) % .5 + .5) % .5 < .07; return e ? mix(c(o.tile || '#8d4a3a'), [255, 255, 255], .14) : c(o.tile || '#8d4a3a'); }, o.along)); 
    else { add(box(x - .1, y - .1, h, w + .2, .18, .28, white), box(x - .1, y, h, .18, d, .28, white), box(x + w * .3, y + d * .3, h, 1, 1, .7, c('#8a8fa3'))); if (o.tank) add(can(x + w * .72, y + d * .35, h, .1, .5, c('#5b4a48')), can(x + w * .72, y + d * .35, h + .4, .5, 1, c('#a5673f')), ball(x + w * .72, y + d * .35, h + 1.4, .5, c('#8d5533'))); } };
  /* where they stand. x and y as in home.js: x runs down to the right, y down to the left */
  house(-24.4, -2.4, 3.8, 3.6, 3, 5, { shop: 1 }); house(-19.6, -3.2, 4, 4.4, 3.8, 0, { shop: 1 }); house(-15.4, -7.4, 3.6, 4, 3.6, 2);
  house(-26.8, 7.6, 4.2, 4, 3, 3, { shop: 1 }); house(-27, 12.4, 4.4, 4.2, 2.6, 6, { roof: 1.2 }); house(-26.8, 17.4, 4.2, 4, 3, 1, { shop: 1 });
  house(-16.8, 11.4, 3.8, 3.8, 2.6, 1, { roof: 1.2, tile: '#4e6b8f' }); house(-16.8, 16.2, 3.8, 3.6, 2.4, 4);
  house(-3.4, -17.4, 3.8, 3.4, 3.4, 4, { tank: 1 }); house(1, -20.6, 5.4, 4.4, 4.2, 3, { shop: 1 }); house(2.4, -26.2, 4.8, 4.2, 3.6, 2);
  house(13, -31.4, 4.4, 4.6, 3.4, 1, { shop: 1 }); house(13, -26.2, 4.6, 4.8, 4.2, 2, { shop: 1, tank: 1 }); house(13, -20.6, 4.4, 4.4, 3.2, 5, { shop: 1 }); house(13, -15.4, 4.6, 4.6, 4, 0, { shop: 1 });
  house(13, -9.8, 4.2, 4.2, 2.6, 6, { roof: 1.3, tile: '#8d4a3a' }); house(19.4, -21, 4.4, 4.6, 3.6, 4, { tank: 1 }); house(19.6, -14.6, 4.2, 4.4, 3, 3);
  const P = [], au = [1.55, .74, .28], ro = [1.42, .52, .3], tree = (n, x, y, t) => P.push(['tree-' + n, x, y, t]);
  for (const q of T.P) if (q[1] > -8.2 && q[1] < 6.4 && q[2] > -2.6 && q[2] < 2.2 && !q[0].startsWith('tree')) P.push(q);
  for (let i = 0; i < 48; i++) { const e = -39 + i * 1.68 + hash(i, 3) * .8, s = -K + .5 + hash(i, 5) * 1; const fx = (s + e) / 2, fy = (s - e) / 2; if (!lots.some(q => fx > q[0] - 1.6 && fx < q[0] + q[2] + 1.6 && fy > q[1] - 1.6 && fy < q[1] + q[3] + 1.6)) P.push(['far-' + ['b2', 'b5', 'p3', 'b5', 'p2'][Math.floor(hash(i, 9) * 5)], fx, fy, [au, null, null, ro][Math.floor(hash(i, 7) * 4)]]); }
  tree('b5', -12.8, -1.6, au); tree('p2', 7.6, -17, null); tree('b5', .3, -14, ro); tree('b5', -9.8, 16.6, au); tree('p2', -23.2, 20.4); P.push(['shrub-8', -4.4, 11.2], ['shrub-5', -3.2, 10.8], ['shrub-8', -2, 10.6], ['shrub-3', -7.6, 14]); tree('b5', 18.4, -9.6, au); tree('p2', 18.6, -6); tree('b5', -23.6, 16.2, au); tree('p3', 17.2, -26.8);
  P.push(['blossom', -14, 7.6], ['blossom', -5.8, 7.8], ['shrub-8', -12, 12.4], ['shrub-5', -6.2, 11.6], ['shrub-8', 13.6, -5.2], ['blossom', -12.8, 13.4], ['blossom', 1.6, -15.2], ['shrub-8', -9.9, 7.4], ['shrub-5', -8.8, 7.3], ['shrub-3', -6.4, 7.4], ['shrub-8', -16.4, 9.9], ['shrub-5', 13.4, -5], ['planter', -5.8, 10.6], ['planter', 7.2, -4.9], ['bench', -5, 7.6], ['bench', 1.1, -9.6], ['bench', -14.4, 1.2]);
  for (const x of [-20.6, -16.5, -12.4, -7.9, -1.9, 6]) P.push(['postlamp', x, 1.7]); for (const x of [-16, -11.6, -4.6]) P.push(['postlamp', x, 6.5]); for (const y of [-25, -20, -15, -4.2]) P.push(['postlamp', 7.9, y]); for (const y of [-21.4, -10.4, -4.6]) P.push(['postlamp', 12.6, y]); for (const y of [10.2, 15.6]) P.push(['postlamp', -17.5, y]);
  P.push(['car-1f', -17.2, 5.1], ['car-4f', -13, 3.2], ['car-0f', -8.6, 5.1], ['car-7f', -4.4, 3.2], ['car-2f', 3, 5.1], ['car-3', 9.3, -22.4], ['car-6', 11.1, -18.2], ['car-5', 9.3, -11.6], ['car-2', 11.1, -4.4], ['car-7', -20.6, 11.4], ['car-3', -18.9, 16]);
  P.sort((a, b) => a[1] + a[2] - b[1] - b[2]);
  const B = R3.bake(L, P, [], 'morning', W, H, OX, OY), S = cv(W, H), g = S.getContext('2d'); g.drawImage(B.c, 0, 0);
  /* WHO IS ABOUT */
  const F = HOME.FOLK * Z, list = [], who = (k, x, y, fr, f, o) => list.push([x + y, () => R3.stand(g, B, PPL.folk(PPL.someone(k, o), fr, f), 28, 58, x, y, { k: F, noshade: fr === 9 })]), fan = { shirt: club.c, topC: club.t, top: 'stripe', hat: club.t };
  [[3, -20, 1.9, 2, 3], [9, -17.2, 1.8, 5, 7], [14, -14.6, 2, 1, 3], [61, -10.6, 1.9, 3, 3, fan], [62, -9.9, 1.6, 6, 3, fan], [63, -6.6, .6, 21, 4, fan], [64, -5.9, .9, 8, 0, fan], [65, -4.4, .5, 22, 5, fan], [66, -3.6, 1, 2, 7, fan], [22, -2.8, 1.8, 5, 7, { shorts: true, shirt: '#ff8f5a' }], [31, -.1, 3.4, 2, 1], [33, -.4, 4.6, 6, 5], [35, 2.6, 1.9, 1, 3], [36, 4.6, .5, 8, 4], [37, -13, 6.4, 3, 7], [38, -8.2, 6.4, 6, 3], [39, -7.4, 9, 2, 3], [40, -12.9, 9.4, 5, 7], [41, 8, -8.8, 2, 5], [42, 7.8, -13.4, 6, 1], [43, 12.5, -11.6, 3, 5], [44, 10.6, -6.6, 1, 3], [45, 12.5, -15.4, 4, 1], [67, -7.6, -.3, 3, 2, fan], [68, 1, .9, 5, 7, fan], [46, -5, 7.6, 9, 4]].forEach(a => who(...a));
  [[50, 3.4, -11.6, 21, 1], [57, 5.2, -10.6, 2, 7], [64, 4.6, -9.2, 5, 1], [71, 2.6, -9.6, 3, 3]].forEach(([k, x, y, fr, f], i) => who(k, x, y, fr, f, { shorts: true, h: i < 3 ? .8 : 1 }));
  list.push([4.6, () => { const [x, y] = R3.at(B, 3.4, -11.6, 2.5); R3.chip(g, PPL.ball(1), x + 5, y - 6, F); }]); list.sort((a, b) => a[0] - b[0]).forEach(l => l[1]());
  /* the club's flags on the roof, as home.js flies them */
  const px = (x, y, w, h, f) => { g.fillStyle = f; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  for (let i = 0; i < 3; i++) { const [x, y] = R3.at(B, A.x + 1.4 + i * (A.w - 2.8) / 2, A.y + A.d / 2, A.h + A.r - .05); px(x, y - 32, 2, 33, '#2d3148'); for (let k = 0; k < 24; k++) { const s = Math.sin(-k * .34 + i * 1.7), d = Math.round(s * k * .11); px(x + 2 + k, y - 32 + d, 1, 14, k > 17 ? '#fff6e2' : s > .3 ? PPL.hex(mix(c(club.t), [255, 255, 255], .3)) : club.t); } }
  /* THE SKY: clear, paler toward the ground, in steps like the rest of the picture. Hills and far roofs close it off */
  const sky = cv(W, H), s = sky.getContext('2d'), im = s.createImageData(W, H), top = c('#2468b4'), low = c('#bfe6f0'), BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], HZ = 345;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const n = 22, a = Math.min(1, y / HZ) ** 1.25 * n, q = Math.min(1, Math.floor(a + BAY[(y >> 1 & 3) * 4 + (x >> 1 & 3)] / 16) / n), m = mix(top, low, q), i = (y * W + x) * 4; im.data[i] = m[0]; im.data[i + 1] = m[1]; im.data[i + 2] = m[2]; im.data[i + 3] = 255; } s.putImageData(im, 0, 0);
  const dot = (x, y, w, h, f) => { s.fillStyle = f; s.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  const far = (seed, y, lo, hi, w0, f, lit) => { for (let x = -10, i = 0; x < W; i++) { const w = w0 + hash(i, seed) * w0, h = lo + hash(i, seed + 1) * (hi - lo); dot(x, y - h, w, h + 90, f); if (hash(i, seed + 2) > .6) dot(x + w * .4, y - h - 9, 3, 9, f); for (let b = 6; b < h - 4; b += 9) for (let a = 5; a < w - 5; a += 8) if (hash(a + i * 9, b + seed) > .45) dot(x + a, y - h + b, 3, 4, lit); x += w + (hash(i, seed + 3) > .7 ? 8 : 0); } };
  far(11, 340, 40, 84, 26, '#a3cbdc', '#b9dbe6'); far(23, 350, 34, 66, 34, '#86b2c9', '#9cc3d5');
  s.drawImage(S, 0, 0); const im2 = new Image(); im2.src = logo; await im2.decode(); s.drawImage(im2, Math.round((W - im2.width) / 2), 14); return sky.toDataURL();
}, { Z, logo });
writeFileSync(out, Buffer.from(png.split(',')[1], 'base64')); console.log(out); await b.close();
