/* Run The Pub: the second painted sheet, for the pieces in `pieces2.js`. Made the way `art.js` is: small pictures in big
 * pixels, painted in code, all on ONE sheet, so a painted face costs nothing to draw. It has a sheet of its own so that it can
 * come with the pieces, after the pub is up: nobody who has none of them loads it. Its pictures join the bench's list
 * (`ART`), with names of their own, so `Prop` finds them the same way. Every name, title and picture here is made up. */
import { ART, brush } from './art.js?v=14';

const WIDE = 512, HIGH = 256, cells = [];
const art = (name, w, h, paint) => cells.push({ name, w, h, paint });
const grey = (t) => 'rgb(' + (t | 0) + ',' + (t | 0) + ',' + (t | 0) + ')', SOFT = ['rgba(0,0,0,.1)', 'rgba(255,255,255,.12)'];

/* ---------------------------------------------------------------- the piano */
/* the front board: a frame, a fretwork scroll either side and an inlaid lyre. Grey, so the wood's colour comes through */
art('zfret', 84, 26, (b) => {
  b.all('#cfcfcf'); b.spots(90, SOFT, 9); b.box(2, 2, 80, 22, '#6e6e6e'); b.box(3, 3, 78, 20, '#f4f4f4');
  for (const [x, k] of [[5, 1], [57, -1]]) { b.r(x, 6, 22, 14, '#8c8c8c'); for (let i = 0; i < 4; i++) { const u = x + 3 + i * 5; b.circle(u + 1, 13, 2.6, '#e8e8e8'); b.r(u, 7, 2, 3, '#e8e8e8'); b.r(u, 17, 2, 3, '#e8e8e8'); } b.box(x, 6, 22, 14, '#565656'); }
  b.r(31, 6, 22, 14, '#dedede'); b.box(31, 6, 22, 14, '#767676');
});
art('zname', 42, 7, (b) => { b.all('#1a1210'); b.mid('RAY AND CO', 1, '#ffd670'); });
art('zkeys', 105, 8, (b) => { b.all('#fbf6e8'); for (let i = 0; i <= 35; i++) b.r(i * 3, 0, 1, 8, '#a89c88'); b.r(0, 7, 105, 1, '#ffffff'); });
art('zmusic', 34, 22, (b) => {
  b.all('#fbf4dc'); b.r(16, 0, 1, 22, '#cbbf9c'); b.r(17, 0, 1, 22, '#fffdf4');
  for (const x of [2, 19]) { b.r(x + 3, 2, 7, 1, '#6a5a48'); for (let j = 0; j < 3; j++) { const y = 5 + j * 6; for (let k = 0; k < 2; k++) b.r(x, y + k * 2, 13, 1, '#b8ac90'); for (let i = 0; i < 4; i++) { const q = y + (i * 5 + j * 3 + x) % 3; b.r(x + 1 + i * 3, q, 2, 1, '#241a14'); b.r(x + 2 + i * 3, q - 2, 1, 2, '#241a14'); } } }
});
/* ---------------------------------------------------------------- the fireplace */
const brick = (b, cols, bw, bh, joint) => { b.all(joint); for (let j = 0; j * bh < b.h; j++) for (let i = -1; i * bw < b.w; i++) { const x = i * bw + (j % 2) * bw / 2; b.r(x + 1, j * bh + 1, bw - 1, bh - 1, cols[b.rnd() * cols.length | 0]); b.r(x + 1, j * bh + 1, bw - 1, 1, 'rgba(255,255,255,.16)'); b.r(x + 1, j * bh + bh - 1, bw - 1, 1, 'rgba(0,0,0,.2)'); } };
art('zbrick', 48, 40, (b) => { brick(b, ['#a4472f', '#8e3a28', '#b4563a', '#7a3224', '#9c4430'], 8, 4, '#c8ab8a'); b.spots(60, SOFT, 2); });
art('zstone', 48, 40, (b) => {
  b.all('#4e473f'); const C = ['#a59a8a', '#8f8678', '#b8ac98', '#7f776c', '#9c8f7c', '#8a8f8c'];
  for (let j = 0; j < 5; j++) { let x = -(b.rnd() * 6) | 0; while (x < 48) { const w = 7 + b.rnd() * 7 | 0, c = C[b.rnd() * 6 | 0]; b.r(x + 1, j * 8 + 1, w - 1, 7, c); b.r(x + 2, j * 8, w - 3, 1, c); b.r(x + 2, j * 8 + 1, w - 4, 1, 'rgba(255,255,255,.3)'); b.r(x + 1, j * 8 + 7, w - 1, 1, 'rgba(0,0,0,.25)'); x += w; } }
  b.spots(90, SOFT, 2);
});
art('zmarble', 48, 40, (b) => { b.all('#efe9de'); b.spots(40, ['rgba(190,182,176,.25)', 'rgba(255,255,255,.4)'], 9, 2); for (let i = 0; i < 5; i++) { let x = i * 11 - 6, y = 0; for (let k = 0; k < 14; k++) { const u = x + b.rnd() * 4, v = y + 3; b.line(x, y, u, v, i % 2 ? 'rgba(150,146,150,.28)' : 'rgba(130,122,128,.36)'); x = u; y = v; } } });
art('ztile', 40, 40, (b) => {
  b.all('#e4dcc4'); for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const x = i * 10, y = j * 10, q = (i + j) % 2; b.r(x + 1, y + 1, 9, 9, q ? '#1d6a6c' : '#f0e8d0'); const c = q ? '#8fd0c4' : '#23707a'; b.r(x + 5, y + 2, 1, 7, c); b.r(x + 2, y + 5, 7, 1, c); b.r(x + 4, y + 4, 3, 3, q ? '#ffd070' : '#c8502e'); for (const [u, v] of [[2, 2], [8, 2], [2, 8], [8, 8]]) b.r(x + u, y + v, 1, 1, c); b.r(x + 1, y + 1, 9, 1, 'rgba(255,255,255,.35)'); }
});
art('zsoot', 32, 28, (b) => { brick(b, ['#3a2620', '#2e1e1a', '#46302a', '#241816'], 8, 4, '#140e0c'); b.disc(16, 26, 11, 'rgba(255,120,40,.35)', 0.9); b.disc(16, 28, 7, 'rgba(255,190,90,.45)'); });
art('zember', 28, 14, (b) => { b.all('#2a120c'); for (let i = 0; i < 130; i++) b.r(b.rnd() * 28, b.rnd() * 14, 2, 1, ['#ff5a1a', '#ff9a2a', '#ffd860', '#8a2410', '#4a1a10', '#ff7a1a'][i % 6]); });
/* the picture over the mantel: the hills behind the town, a lane, and the pub at the end of it with its lamp lit */
art('zhills', 56, 32, (b) => {
  b.all('#f2b56a'); b.r(0, 0, 56, 6, '#7a86b0'); b.r(0, 6, 56, 4, '#c79aa4'); b.disc(41, 13, 3, '#fff0b0');
  for (let x = 0; x < 56; x++) { const h1 = 15 + Math.sin(x * 0.13) * 3, h2 = 20 + Math.sin(x * 0.1 + 2) * 3; b.r(x, h1, 1, 32, '#6f7d62'); b.r(x, h2, 1, 32, '#4c6a3c'); } b.r(0, 27, 56, 5, '#3a5530');
  for (let k = 0; k < 10; k++) b.r(26 - k * 0.9 + 2, 21 + k * 1.1, 2 + k, 1, '#d8b888');
  b.r(27, 16, 8, 6, '#e8dcc0'); b.r(26, 14, 10, 2, '#7a3a2a'); b.r(28, 13, 6, 1, '#7a3a2a'); b.r(32, 11, 2, 3, '#7a3a2a'); b.r(29, 18, 2, 2, '#ffd24a'); b.r(32, 18, 2, 4, '#4a2a1a');
  for (const [x, y] of [[8, 17], [13, 19], [47, 19], [51, 17]]) { b.disc(x, y, 3, '#2c4a2a', 1.2); b.r(x, y + 3, 1, 3, '#3a2416'); }
});
/* ---------------------------------------------------------------- the barrel */
art('zhead', 44, 44, (b) => {
  b.boards(6, 176, 236, '#6a6a6a'); b.circle(22, 22, 20, 'rgba(0,0,0,.28)', 2); b.circle(22, 22, 17, 'rgba(48,26,14,.6)'); b.mid('NO', 9, 'rgba(48,26,14,.8)', 1); b.mid('7', 16, 'rgba(48,26,14,.85)', 3); b.mid('CASK', 33, 'rgba(48,26,14,.8)'); b.wet(11, 28, 4); b.wet(33, 14, 3);
});
art('znuts', 14, 14, (b) => { b.all('#8a5a28'); for (let i = 0; i < 70; i++) b.r(b.rnd() * 13, b.rnd() * 13, 2, 1, ['#d8a458', '#e8bc74', '#b87c3c', '#c89048'][i % 4]); });
/* ---------------------------------------------------------------- the sofa and its table */
art('zrug', 72, 64, (b) => {
  b.all('#5a1c22'); b.box(1, 1, 70, 62, '#d8b878'); b.box(3, 3, 66, 58, '#1f3a40', 4); b.box(8, 8, 56, 48, '#d8b878');
  for (let i = 0; i < 11; i++) for (const y of [4, 59]) { b.r(5 + i * 6, y, 2, 1, '#e8c890'); b.r(4 + i * 6 + 2, y, 1, 1, '#c8502e'); } for (let i = 0; i < 9; i++) for (const x of [4, 67]) b.r(x, 7 + i * 6, 1, 2, '#e8c890');
  for (const [x, y] of [[20, 20], [52, 20], [20, 44], [52, 44]]) { b.disc(x, y, 5, '#24484e'); b.disc(x, y, 3, '#d8973a'); b.r(x - 1, y - 1, 2, 2, '#5a1c22'); }
  for (let k = 0; k < 13; k++) for (const s of [-1, 1]) b.r(36 - (13 - k) * 1.2, 32 + s * k, (13 - k) * 2.4, 1, k > 9 ? '#d8b878' : k % 4 < 2 ? '#1f3a40' : '#8a2c30'); b.disc(36, 32, 4, '#d8973a'); b.disc(36, 32, 2, '#f0e0b8'); b.spots(260, ['rgba(0,0,0,.14)', 'rgba(255,255,255,.07)'], 3);
});
art('zplaid', 24, 24, (b) => { b.all('#a82c2c'); for (const x of [2, 14]) { b.r(x, 0, 5, 24, 'rgba(20,40,50,.55)'); b.r(0, x, 24, 5, 'rgba(20,40,50,.55)'); b.r(x + 8, 0, 1, 24, '#f0d080'); b.r(0, x + 8, 24, 1, '#f0d080'); } });
art('zchess', 16, 16, (b) => { b.all('#6a3f22'); for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) b.r(i * 2, j * 2, 2, 2, (i + j) % 2 ? '#f0dcb0' : '#5a3018'); });
art('zpaper', 20, 26, (b) => { b.all('#efe8d4'); b.mid('LOCAL', 1, '#2a221c'); b.r(1, 7, 18, 1, '#2a221c'); b.r(2, 9, 9, 7, '#8a8478'); b.r(4, 11, 4, 4, '#4a443c'); for (let i = 0; i < 8; i++) b.r(i < 4 ? 12 : 2, i < 4 ? 9 + i * 2 : 14 + (i - 1) * 1.6, i < 4 ? 6 : 16, 1, '#a89f8c'); });
/* ---------------------------------------------------------------- shuffleboard */
/* half the lane, from its middle to its end. The bands are the board's own: one, two, three, and the hanger */
art('zlane', 96, 24, (b) => {
  b.boards(6, 214, 244, '#b8b8b8'); const ink = 'rgba(40,22,14,.8)'; b.r(34, 0, 1, 24, 'rgba(160,40,30,.9)'); b.r(60, 0, 1, 24, ink); b.r(77, 0, 1, 24, ink);
  b.text('1', 45, 7, ink, 2); b.text('2', 66, 7, ink, 2); b.text('3', 84, 7, ink, 2); for (const [x, y] of [[8, 12], [16, 7], [16, 17]]) for (let k = 0; k < 4; k++) b.r(x + k, y - k / 2, 1, k + 1, 'rgba(160,40,30,.7)'); b.spots(60, ['rgba(255,250,220,.8)'], 1);
});
/* ---------------------------------------------------------------- pinball: four tables that never were, one painter */
export const PINS = {
  moth: { name: 'MOTH MANOR', bg: '#1c1440', sky: '#34246a', a: '#ffb84a', b: '#b06aff', c: '#6affc8', hi: '#fff0b8' },
  kraken: { name: 'KRAKEN COVE', bg: '#06303c', sky: '#0c5a64', a: '#ff7a3a', b: '#38d6c0', c: '#ffe06a', hi: '#e8fff4' },
  noodle: { name: 'NEON NOODLE', bg: '#3a0a3c', sky: '#6a1458', a: '#ff4f9a', b: '#38c8ff', c: '#ffe45a', hi: '#fff4e0' },
  goat: { name: 'MOON GOAT', bg: '#0c1a4a', sky: '#1c3480', a: '#ffd24a', b: '#ff6a5a', c: '#8ad0ff', hi: '#ffffff' },
};
const hero = {
  moth: (b, T, x, y, k) => { b.disc(x, y - 1 * k, 9 * k, T.hi); b.disc(x + 3 * k, y - 3 * k, 7.6 * k, T.sky); for (const s of [-1, 1]) { b.disc(x + s * 5 * k, y - 1 * k, 4.4 * k, T.b, 0.85); b.disc(x + s * 4 * k, y + 4 * k, 3 * k, T.a, 0.9); b.disc(x + s * 5.6 * k, y - 1.4 * k, 1.7 * k, T.hi); b.disc(x + s * 5.6 * k, y - 1.4 * k, 0.8 * k, T.bg); b.line(x, y - 4 * k, x + s * 3 * k, y - 8 * k, T.hi); } b.r(x - 1 * k, y - 4 * k, 2 * k, 10 * k, '#5a3a2a'); b.r(x - 1 * k, y - 4 * k, 2 * k, 2 * k, T.hi); },
  kraken: (b, T, x, y, k) => { for (let i = 0; i < 5; i++) { const s = i - 2; let u = x + s * 2 * k, v = y + 3 * k; for (let j = 0; j < 9; j++) { const a = s * 0.5 + Math.sin(j * 0.7 + i) * 0.9; b.r(u, v, (2.4 - j * 0.18) * k, (2.4 - j * 0.18) * k, j % 3 ? T.a : T.c); u += (s * 0.8 + Math.sin(a) * 0.7) * k; v += (j < 5 ? 0.9 : -0.9) * k; } } b.disc(x, y - 1 * k, 5.5 * k, T.a, 1.2); b.disc(x - 1.6 * k, y - 3 * k, 2 * k, 'rgba(255,255,255,.35)'); for (const s of [-1, 1]) { b.disc(x + s * 2.4 * k, y + 0.5 * k, 1.7 * k, T.hi); b.disc(x + s * 2.2 * k, y + 0.8 * k, 0.8 * k, '#101418'); } },
  noodle: (b, T, x, y, k) => { for (let i = 0; i < 7; i++) { const u = x - 6 * k + i * 2 * k; for (let j = 0; j < 7; j++) b.r(u + Math.sin(j * 0.9 + i) * k, y - 6 * k + j * k, 1.2 * k, 1.2 * k, i % 2 ? T.c : T.hi); } b.disc(x, y + 1 * k, 9 * k, T.a, 0.001); for (let j = 0; j < 7; j++) { const w = Math.sqrt(1 - j * j / 60) * 9 * k; b.r(x - w, y + (1 + j) * k, w * 2, k + 1, j === 1 || j === 2 ? T.b : T.a); } b.line(x + 3 * k, y - 3 * k, x + 9 * k, y - 10 * k, '#e8b070', Math.max(1, k * 0.8)); b.line(x + 1 * k, y - 3 * k, x + 6 * k, y - 11 * k, '#e8b070', Math.max(1, k * 0.8)); b.disc(x - 4 * k, y - 1 * k, 2.2 * k, T.hi); b.disc(x - 4 * k, y - 1 * k, 1.1 * k, T.a); },
  goat: (b, T, x, y, k) => { b.disc(x, y + 8 * k, 9 * k, T.a, 0.75); b.disc(x - 3 * k, y + 6 * k, 1.6 * k, '#d8a02a'); b.disc(x + 4 * k, y + 8 * k, 2 * k, '#d8a02a'); b.r(x - 4 * k, y - 3 * k, 7 * k, 4 * k, T.hi); for (const u of [-4, -2, 1, 2.2]) b.r(x + u * k, y + 1 * k, 1.1 * k, 3 * k, T.hi); b.r(x + 2 * k, y - 7 * k, 3.6 * k, 4.6 * k, T.hi); b.r(x + 5 * k, y - 5 * k, 1.6 * k, 1.8 * k, '#f0b8a8'); b.r(x + 4 * k, y - 6 * k, k, k, '#101418'); b.r(x + 4.4 * k, y - 3 * k, k, 2 * k, T.hi); for (const u of [2, 4]) { b.r(x + u * k, y - 9 * k, k, 2 * k, T.b); b.r(x + (u - 0.8) * k, y - 10 * k, k, k, T.b); } b.circle(x + 3.6 * k, y - 5.4 * k, 4.6 * k, 'rgba(180,230,255,.8)'); b.r(x - 5.4 * k, y - 4 * k, 1.6 * k, k, T.hi); },
};
for (const id in PINS) {
  const T = PINS[id], H = hero[id];
  art('zglass_' + id, 50, 38, (b) => {
    b.all(T.sky); for (let i = 0; i < 18; i += 2) for (let k = 0; k < 4; k++) { const a = (i + k * 0.25) / 18 * 6.283; b.line(25, 22, 25 + Math.cos(a) * 40, 22 + Math.sin(a) * 40, T.bg); }
    b.spots(22, [T.hi, T.c], 1); H(b, T, 25, 21, 1.25); b.r(0, 0, 50, 9, T.bg); b.mid(T.name, 2, T.a, 1); b.r(0, 8, 50, 1, T.c); b.r(0, 32, 50, 6, T.bg); b.r(0, 32, 50, 1, T.c); for (let i = 0; i < 4; i++) { b.r(3 + i * 12, 34, 9, 3, '#200a08'); for (let j = 0; j < 4; j++) b.r(4 + i * 12 + j * 2, 34, 1, 3, '#ff7a2a'); }
  });
  /* the field, its drain at the bottom: rollover lanes, ramps, arrows, targets, and the picture in the middle */
  art('zfield_' + id, 34, 62, (b) => {
    b.all(T.bg); b.r(2, 2, 27, 58, T.sky); b.spots(40, [T.bg, T.b], 1); H(b, T, 15, 32, 0.8); for (let i = 0; i < 4; i++) { b.r(6 + i * 5, 4, 1, 6, T.hi); b.r(8 + i * 5, 6, 2, 2, T.c); }
    b.circle(15, 17, 11, T.a); b.circle(15, 17, 12, T.bg); for (const [x, y] of [[9, 15], [20, 15], [15, 22]]) { b.disc(x, y, 3.6, T.b); b.circle(x, y, 3.6, T.hi); }
    for (let j = 0; j < 4; j++) { b.r(3, 24 + j * 4, 2, 3, j % 2 ? T.a : T.c); b.r(26, 24 + j * 4, 2, 3, j % 2 ? T.c : T.a); } for (const x of [8, 15, 22]) for (let k = 0; k < 3; k++) b.r(x - k, 42 + k, k * 2 + 1, 1, x === 15 ? T.a : T.c);
    b.line(3, 44, 3, 54, T.hi); b.line(27, 44, 27, 54, T.hi); b.line(3, 54, 9, 58, T.hi); b.line(27, 54, 21, 58, T.hi); b.r(12, 50, 6, 1, T.a); b.r(30, 2, 3, 58, '#20222a'); b.r(30, 2, 1, 58, '#9aa4b0'); b.box(0, 0, 34, 62, '#e8d8b0');
  });
  art('zside_' + id, 50, 26, (b) => { b.all(T.bg); for (let i = 0; i < 3; i++) b.line(0, 25 - i * 3, 50, 10 - i * 3, [T.a, T.c, T.b][i], 2); b.spots(14, [T.hi, T.b], 1); H(b, T, 33, 13, 0.72); });
}
art('zcoin', 18, 16, (b) => { b.all('#24242a'); b.box(0, 0, 18, 16, '#8a929a'); for (const x of [3, 10]) { b.r(x, 3, 5, 7, '#3c3c46'); b.r(x + 1, 4, 3, 3, '#ff5a3a'); b.r(x + 2, 4, 1, 2, '#ffe0a0'); } b.r(4, 12, 10, 2, '#101014'); });
/* ---------------------------------------------------------------- the cue rack */
art('zslate', 29, 44, (b) => {
  b.all('#1f2a2c'); b.spots(40, ['#28363a', '#182022'], 5, 2); b.mid('POOL', 2, '#ffd670'); b.r(2, 8, 25, 1, '#e8e4d8'); b.r(12, 10, 1, 31, '#e8e4d8'); b.text('US', 3, 10, '#f08a8a'); b.text('YOU', 15, 10, '#8fd8ff');
  const tally = (x, y, n) => { for (let i = 0; i < n; i++) b.r(x + i * 2, y, 1, 4, '#e8e4d8'); if (n > 3) b.line(x - 1, y + 3, x + 7, y, '#e8e4d8'); }; tally(3, 18, 4); tally(3, 25, 2); tally(16, 18, 3); tally(16, 25, 4); tally(16, 32, 1); b.line(4, 38, 10, 38, '#8fe0a0'); b.spots(12, ['rgba(255,255,255,.18)'], 5);
});
/* ---------------------------------------------------------------- the bookshelf: spines in grey, and four games nobody else has */
art('zspine', 8, 24, (b) => { b.all('#e4e4e4'); b.r(0, 0, 1, 24, '#ffffff'); b.r(7, 0, 1, 24, '#9a9a9a'); for (const y of [3, 5, 18, 20]) b.r(0, y, 8, 1, '#ffe8a8'); b.r(2, 8, 4, 8, '#8a8a8a'); });
const game = (name, w, bg, ink, icon) => art('zbox_' + name, w, 10, (b) => { b.all(bg); b.box(0, 0, w, 10, 'rgba(255,255,255,.35)'); b.text(name, 12, 3, ink); icon(b); });
game('TEN TOADS', 50, '#2f7a4a', '#fff2b0', (b) => { b.disc(6, 6, 3, '#a8e06a', 0.8); b.r(3, 2, 2, 2, '#a8e06a'); b.r(7, 2, 2, 2, '#a8e06a'); b.r(4, 3, 1, 1, '#10200c'); b.r(8, 3, 1, 1, '#10200c'); });
game('OWL HOUR', 50, '#4a2f7a', '#ffd670', (b) => { b.disc(6, 5, 3.6, '#c89a62'); b.r(3, 3, 2, 2, '#fff8e0'); b.r(7, 3, 2, 2, '#fff8e0'); b.r(4, 4, 1, 1, '#000'); b.r(7, 4, 1, 1, '#000'); b.r(5, 6, 1, 1, '#ff9a2a'); });
game('BIG BOAT', 50, '#c0432a', '#fff4dc', (b) => { b.r(2, 6, 8, 2, '#f8e8c0'); b.r(5, 2, 1, 4, '#f8e8c0'); b.r(6, 2, 3, 3, '#8ad0ff'); });
game('SOUP WAR', 50, '#d8962a', '#3a1a10', (b) => { b.r(2, 5, 8, 3, '#f4f0e0'); b.r(4, 2, 1, 2, '#ffffff'); b.r(7, 2, 1, 2, '#ffffff'); });
art('zlid', 30, 22, (b) => { b.all('#2f7a4a'); b.box(0, 0, 30, 22, '#ffe08a'); b.mid('TEN', 2, '#fff2b0'); b.mid('TOADS', 15, '#fff2b0'); b.disc(15, 11, 3.4, '#a8e06a', 0.8); b.r(12, 7, 2, 2, '#a8e06a'); b.r(16, 7, 2, 2, '#a8e06a'); b.r(13, 8, 1, 1, '#10200c'); b.r(17, 8, 1, 1, '#10200c'); });
art('zplay', 34, 8, (b) => { b.all('#22302a'); b.box(0, 0, 34, 8, '#c99a4a'); b.mid('PLAY ONE', 2, '#fff2c8'); });
/* ---------------------------------------------------------------- the basket, the heater, the glass */
art('zweave', 16, 12, (b) => { b.all('#7a7a7a'); for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const x = i * 4, y = j * 3; if ((i + j) % 2) { b.r(x, y, 4, 2, '#f0f0f0'); b.r(x, y, 4, 1, '#ffffff'); } else { b.r(x + 1, y, 2, 3, '#c8c8c8'); b.r(x + 1, y, 1, 3, '#dedede'); } } });
art('zmesh', 16, 16, (b) => { b.all('#ff7a1a'); for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) b.r(i * 2 + (j % 2), j * 2, 1, 1, j < 3 ? '#ffb84a' : '#ffe08a'); for (let i = 0; i < 4; i++) b.r(i * 4, 0, 1, 16, '#8a2a0a'); });
/* glass, close to: streaks, a seed or two, brighter to one side */
art('zpane', 24, 24, (b) => { for (let x = 0; x < 24; x++) b.r(x, 0, 1, 24, grey(196 + Math.sin(x * 0.5) * 22 + b.rnd() * 26)); b.spots(26, ['rgba(255,255,255,.35)', 'rgba(0,0,0,.1)'], 2, 7); b.r(5, 6, 2, 2, '#ffffff'); b.r(17, 15, 2, 2, '#ffffff'); });

/* where each picture sits: the same packing as the first sheet, and the same white edge for what is not painted */
{
  let x = 6, y = 2, row = 0;
  for (const c of cells.slice().sort((a, b) => b.h - a.h || b.w - a.w)) {
    if (x + c.w + 4 > WIDE) { x = 6; y += row + 4; row = 0; }
    c.x = x; c.y = y; x += c.w + 4; row = Math.max(row, c.h);
    if (y + c.h + 2 > HIGH) throw new Error('art2.js: the sheet is full at ' + c.name);
    ART[c.name] = [c.x / WIDE, 1 - (c.y + c.h) / HIGH, (c.x + c.w) / WIDE, 1 - c.y / HIGH];
  }
}
let made = null;
export function sheet2(tex) {
  if (made) return made;
  made = tex(WIDE * 2, HIGH * 2, (g) => {
    g.scale(2, 2); g.fillStyle = '#ffffff'; g.fillRect(0, 0, WIDE, HIGH);
    cells.forEach((c, i) => { g.save(); g.translate(c.x, c.y); g.beginPath(); g.rect(-2, -2, c.w + 4, c.h + 4); g.clip(); c.paint(brush(g, c.w, c.h, i + 1)); g.restore(); });
  });
  made.userData.sheet = true;
  return made;
}
