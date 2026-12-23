/* Run The Pub: the painted sheet. Every small picture on the furniture: a dartboard, a worn table top, the buttons on
 * a booth, a speaker's cloth, the poster. All painted in code in big pixels, on ONE sheet, so a painted face costs no
 * draw call: a shape in a shared mesh just looks at its own corner of the sheet (`Prop.bx` and `Prop.pic` in `props.js`).
 *
 * `art(name, w, h, paint)` adds a picture, w by h pixels. A pixel is about a centimetre and a half in the room. Shades
 * of grey are for things whose colour comes from the shape (a table top at each level), and everything else is in its
 * own colours. Nothing here says a price or a score: a number a player reads is the game's. The sheet itself is painted
 * once, the first time a room is built. */
import * as THREE from '/assets/vendor/three-0.180.0/three.module.min.js';

/* the top half is painted here. The bottom half is white until the pieces in `pieces2.js` arrive with their own pictures (`lower`) */
const WIDE = 512, HIGH = 512, MINE = 256, cells = [];
/* each picture's corners on the sheet, [left, bottom, right, top] from 0 to 1 */
export const ART = {};
const art = (name, w, h, paint) => cells.push({ name, w, h, paint });

/* letters three wide and five tall, a digit a row */
const F = { A: '25755', B: '75657', C: '34443', D: '65556', E: '74647', F: '74644', G: '34553', H: '55755', I: '72227', J: '11152', K: '55655', L: '44447', M: '57755', N: '65555', O: '25552', P: '75744', Q: '25563', R: '75765', S: '34216', T: '72222', U: '55557', V: '55552', W: '55775', X: '55255', Y: '55222', Z: '71247', '&': '25257', '!': '22202', '.': '00002', "'": '22000', '-': '00700', '+': '02720', 0: '75557', 1: '26227', 2: '61247', 3: '61216', 4: '55711', 5: '74616', 6: '34757', 7: '71122', 8: '75757', 9: '75716' };
export function brush(g, w, h, seed) {
  let s = seed * 7919 + 13; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const b = {
    w, h, rnd,
    /* what touches the picture's edge runs two pixels past it, so a far off face does not pick up its neighbour */
    r: (x, y, a, c, col) => { x = Math.round(x); y = Math.round(y); a = x + Math.round(a); c = y + Math.round(c); if (x <= 0) x = -2; if (y <= 0) y = -2; if (a >= w) a = w + 2; if (c >= h) c = h + 2; g.fillStyle = col; g.fillRect(x, y, a - x, c - y); },
    all: (col) => b.r(0, 0, w, h, col),
    disc: (x, y, r, col, sy = 1) => { for (let j = -Math.ceil(r * sy); j <= r * sy; j++) { const k = Math.sqrt(Math.max(0, r * r - j * j / sy / sy)); if (k > 0) b.r(x - k, y + j, k * 2, 1, col); } },
    line: (x0, y0, x1, y1, col, t = 1) => { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) | 0; for (let i = 0; i <= n; i++) b.r(x0 + (x1 - x0) * i / (n || 1), y0 + (y1 - y0) * i / (n || 1), t, t, col); },
    box: (x, y, a, c, col, t = 1) => { b.r(x, y, a, t, col); b.r(x, y + c - t, a, t, col); b.r(x, y, t, c, col); b.r(x + a - t, y, t, c, col); },
    circle: (x, y, r, col, t = 1) => { const n = r * 7 | 0; for (let i = 0; i < n; i++) { const a = i / n * 6.2832; b.r(x + Math.cos(a) * r - t / 2, y + Math.sin(a) * r - t / 2, t, t, col); } },
    text: (t, x, y, col, k = 1) => { for (const c of t.toUpperCase()) { const f = F[c]; if (f) for (let j = 0; j < 5; j++) for (let i = 0; i < 3; i++) if (+f[j] >> 2 - i & 1) b.r(x + i * k, y + j * k, k, k, col); x += (c === ' ' ? 3 : 4) * k; } },
    mid: (t, y, col, k = 1, cx = w / 2) => { let n = -k; for (const c of t) n += (c === ' ' ? 3 : 4) * k; b.text(t, Math.round(cx - n / 2), y, col, k); },
    spots: (n, cols, a = 1, c = 1) => { for (let i = 0; i < n; i++) b.r(rnd() * w, rnd() * h, 1 + rnd() * a, 1 + rnd() * c, cols[i % cols.length]); },
    /* boards running across, each its own tone, with streaks along the grain and a dark joint */
    boards: (n, lo, hi, joint = '#8a8a8a') => { const bh = h / n; for (let i = 0; i < n; i++) { const t = lo + (hi - lo) * rnd() | 0; b.r(0, i * bh, w, bh, 'rgb(' + t + ',' + t + ',' + t + ')'); for (let k = 0; k < w / 5; k++) b.r(rnd() * w, i * bh + rnd() * bh, 3 + rnd() * 9, 1, rnd() < 0.5 ? 'rgba(0,0,0,.1)' : 'rgba(255,255,255,.14)'); if (i) b.r(0, i * bh, w, 1, joint); } },
    wet: (x, y, r) => { b.circle(x, y, r, 'rgba(60,40,30,.42)'); b.circle(x + 0.7, y + 0.5, r - 1, 'rgba(255,255,255,.16)'); },
  };
  return b;
}

/* ---------------------------------------------------------------- wood you eat and drink off */
const worn = (b, name) => { b.boards(5, 168, 226, '#6e6e6e'); for (const [x, y, r] of [[13, 14, 4], [17, 17, 4], [36, 30, 4], [30, 9, 3], [10, 37, 4], [38, 40, 3]]) b.wet(x, y, r); for (let i = 0; i < 9; i++) { const x = b.rnd() * 44, y = b.rnd() * 44; b.line(x, y, x + 4 + b.rnd() * 6, y + b.rnd() * 5, 'rgba(255,255,255,.3)'); } b.r(33, 17, 6, 2, 'rgba(40,20,10,.35)'); if (name) b.text(name, 6, 26, 'rgba(50,28,16,.55)'); b.r(0, 43, 5, 5, 'rgba(30,15,8,.35)'); };
art('topworn', 48, 48, (b) => worn(b, 'RAY')); art('barworn', 48, 48, (b) => worn(b));
art('topclean', 48, 48, (b) => { b.boards(6, 214, 248, '#9c9c9c'); b.box(2, 2, 44, 44, 'rgba(0,0,0,.14)'); });
art('roundworn', 48, 48, (b) => { b.boards(5, 168, 226, '#6e6e6e'); for (const [x, y, r] of [[14, 20, 4], [17, 25, 4], [33, 28, 4], [28, 12, 3], [24, 38, 3]]) b.wet(x, y, r); b.circle(24, 24, 22, 'rgba(0,0,0,.25)', 2); b.line(9, 14, 20, 11, 'rgba(255,255,255,.3)'); b.line(30, 34, 38, 30, 'rgba(255,255,255,.3)'); });
art('roundclean', 48, 48, (b) => { b.boards(6, 214, 248, '#a4a4a4'); b.circle(24, 24, 21, 'rgba(0,0,0,.2)', 2); });
art('deck', 60, 48, (b) => { b.boards(8, 176, 236, '#5c5c5c'); for (let i = 0; i < 8; i++) for (const x of [2, 29, 31, 56]) b.r(x, i * 6 + 3, 1, 1, '#4a4a4a'); b.r(29 + 1, 0, 1, 48, 'rgba(0,0,0,.4)'); b.line(8, 40, 20, 34, 'rgba(255,255,255,.3)'); b.line(40, 10, 52, 13, 'rgba(255,255,255,.3)'); b.line(27, 20, 33, 26, '#f0f0f0', 1); b.line(33, 20, 27, 26, '#f0f0f0', 1); });
art('seatwood', 16, 16, (b) => { b.boards(3, 205, 245, '#a0a0a0'); b.disc(5, 8, 3, 'rgba(0,0,0,.09)', 1.4); b.disc(11, 8, 3, 'rgba(0,0,0,.09)', 1.4); });
/* a joiner's panel: a frame, a groove, a raised middle lit from above */
art('panel', 26, 30, (b) => { b.all('#d2d2d2'); b.spots(40, ['rgba(0,0,0,.08)', 'rgba(255,255,255,.12)'], 7); b.box(3, 3, 20, 24, '#6a6a6a'); b.box(4, 4, 18, 22, '#8c8c8c'); b.r(5, 5, 16, 20, '#e6e6e6'); b.r(5, 5, 16, 1, '#ffffff'); b.r(5, 24, 16, 1, '#8a8a8a'); b.r(20, 6, 1, 19, '#a0a0a0'); b.r(8, 8, 10, 14, '#f4f4f4'); b.r(8, 21, 10, 1, '#c0c0c0'); });
/* old matchboard with boot marks along the bottom, and the same kept clean */
art('match', 40, 32, (b) => { for (let i = 0; i < 5; i++) { const t = 172 + b.rnd() * 60 | 0; b.r(i * 8, 0, 8, 32, 'rgb(' + t + ',' + t + ',' + t + ')'); b.r(i * 8, 0, 1, 32, '#7a7a7a'); b.r(i * 8 + 1, 0, 1, 32, 'rgba(255,255,255,.25)'); for (let k = 0; k < 2; k++) b.r(i * 8 + 2 + b.rnd() * 5, b.rnd() * 26, 1, 3 + b.rnd() * 9, 'rgba(0,0,0,.1)'); } for (let i = 0; i < 9; i++) b.r(b.rnd() * 38, 24 + b.rnd() * 7, 2 + b.rnd() * 5, 1, 'rgba(20,12,8,.3)'); b.r(0, 29, 40, 3, 'rgba(30,18,10,.2)'); b.r(12, 6, 1, 1, '#404040'); b.r(29, 22, 1, 1, '#404040'); });
art('matchclean', 40, 32, (b) => { for (let i = 0; i < 5; i++) { const t = 214 + b.rnd() * 26 | 0; b.r(i * 8, 0, 8, 32, 'rgb(' + t + ',' + t + ',' + t + ')'); b.r(i * 8, 0, 1, 32, '#777777'); b.r(i * 8 + 1, 0, 1, 32, 'rgba(255,255,255,.4)'); } });
art('door', 24, 30, (b) => { b.all('#dcdcdc'); b.box(0, 0, 24, 30, '#707070'); b.box(3, 3, 18, 24, '#8a8a8a'); b.r(4, 4, 16, 22, '#ececec'); b.r(4, 4, 16, 1, '#ffffff'); b.r(4, 25, 16, 1, '#999999'); b.r(20, 12, 2, 5, '#f7c65a'); b.r(20, 16, 2, 1, '#8a5a1a'); });
art('drawer', 24, 12, (b) => { b.all('#dcdcdc'); b.box(0, 0, 24, 12, '#707070'); b.r(2, 2, 20, 1, '#ffffff'); b.r(2, 9, 20, 1, '#a0a0a0'); b.r(9, 5, 6, 2, '#f7c65a'); b.r(9, 7, 6, 1, '#7a4a14'); });
/* ---------------------------------------------------------------- stitched things */
art('tuft', 48, 28, (b) => { b.all('#dedede'); for (let j = 0; j < 4; j++) for (let i = -1; i < 7; i++) { const x = i * 8 + (j % 2) * 4 + 4, y = j * 8 + 2; b.line(x, y, x + 4, y + 8, '#9a9a9a'); b.line(x, y, x - 4, y + 8, '#9a9a9a'); b.r(x - 1, y + 2, 3, 2, '#f6f6f6'); b.r(x, y + 4, 2, 1, '#ffffff'); } for (let j = 0; j < 4; j++) for (let i = 0; i < 7; i++) { const x = i * 8 + (j % 2) * 4 + 4, y = j * 8 + 2; b.r(x - 1, y - 1, 2, 2, '#5c5c5c'); b.r(x - 1, y - 1, 1, 1, '#ffffff'); } b.box(0, 0, 48, 28, '#b0b0b0'); });
art('cushion', 48, 20, (b) => { b.all('#e2e2e2'); for (let i = 0; i <= 6; i++) { b.r(i * 8, 0, 1, 20, '#9c9c9c'); b.r(i * 8 + 1, 2, 2, 15, '#f8f8f8'); } b.box(0, 0, 48, 20, '#a8a8a8'); b.disc(13, 11, 5, 'rgba(255,255,255,.3)', 0.7); b.disc(35, 11, 5, 'rgba(255,255,255,.3)', 0.7); b.line(29, 14, 34, 16, '#7a7a7a'); });
/* a stool's round seat from above: a stitched ring, seams to the button, and a shine where it is sat on. Worn has a patch */
const seat = (b, worn) => { b.all('#d4d4d4'); b.disc(16, 16, 15, '#e4e4e4'); for (const [x, y] of [[1, 0], [0, 1], [0.72, 0.72], [-0.72, 0.72]]) for (const s of [-1, 1]) b.line(15.5 + x * 3 * s, 15.5 + y * 3 * s, 15.5 + x * 11 * s, 15.5 + y * 11 * s, '#b4b4b4'); b.circle(16, 16, 12.4, '#a8a8a8'); for (let i = 0; i < 20; i++) { const a = i / 20 * 6.283; b.r(16 + Math.cos(a) * 13.4 - 0.5, 16 + Math.sin(a) * 13.4 - 0.5, 1, 1, '#ffffff'); } b.disc(12, 11, 3, 'rgba(255,255,255,.5)'); if (worn) { b.disc(20, 19, 4, 'rgba(255,235,205,.45)'); b.line(18, 21, 24, 17, '#5a4a3a'); b.r(9, 19, 6, 3, '#b8b0a4'); b.box(9, 19, 6, 3, '#6a6258'); } else b.disc(16, 16, 1.6, '#6a6a6a'); };
art('seat', 32, 32, (b) => seat(b)); art('seatworn', 32, 32, (b) => seat(b, true));
art('leopard', 32, 32, (b) => { b.all('#c99a4f'); for (let i = 0; i < 26; i++) { const x = b.rnd() * 30, y = b.rnd() * 30; b.r(x, y, 4, 3, '#3a2412'); b.r(x + 1, y + 1, 2, 1, '#8a5a2a'); } b.circle(16, 16, 12, '#7a5426'); });
/* a woven runner a metre long: it repeats end to end */
art('runner', 32, 24, (b) => { b.all('#ececec'); b.r(0, 0, 32, 2, '#7c7c7c'); b.r(0, 22, 32, 2, '#7c7c7c'); b.r(0, 3, 32, 1, '#ffe08a'); b.r(0, 20, 32, 1, '#ffe08a'); for (let i = 0; i < 4; i++) { const x = i * 8 + 4; for (let k = 0; k < 4; k++) { b.r(x - k, 8 + k, k * 2 + 1, 1, '#c8c8c8'); b.r(x - k, 15 - k, k * 2 + 1, 1, '#c8c8c8'); } b.r(x - 1, 11, 3, 2, '#ffe08a'); } b.spots(60, ['rgba(0,0,0,.08)', 'rgba(255,255,255,.12)'], 2); });
art('rug', 56, 48, (b) => { b.all('#7a2028'); b.box(1, 1, 54, 46, '#f0d8a0'); b.box(3, 3, 50, 42, '#24344e', 3); b.box(7, 7, 42, 34, '#f0d8a0'); for (let i = 0; i < 6; i++) { b.r(9 + i * 7, 9, 3, 2, '#d8973a'); b.r(9 + i * 7, 37, 3, 2, '#d8973a'); } for (let k = 0; k < 9; k++) { b.r(28 - k * 1.8, 15 + k, k * 3.6 + 1, 1, '#24344e'); b.r(28 - k * 1.8, 33 - k, k * 3.6 + 1, 1, '#24344e'); } for (let k = 0; k < 5; k++) { b.r(28 - k * 1.6, 19 + k, k * 3.2 + 1, 1, '#f0d8a0'); b.r(28 - k * 1.6, 29 - k, k * 3.2 + 1, 1, '#f0d8a0'); } b.r(26, 23, 5, 3, '#c0392b'); b.spots(120, ['rgba(0,0,0,.12)', 'rgba(255,255,255,.07)'], 2); });
art('fringe', 32, 4, (b) => { b.all('#5a4632'); for (let i = 0; i < 32; i += 2) b.r(i, 0, 1, 4, '#f0e0bc'); b.r(0, 0, 32, 1, '#c8b48c'); });
art('doormat', 40, 24, (b) => { b.all('#6a5236'); b.spots(260, ['#7c6242', '#5a4429', '#8a6e4a'], 2); b.box(1, 1, 38, 22, '#2c2018', 2); b.mid('WELCOME', 9, '#20160e'); });
art('welcome', 40, 24, (b) => { b.all('#7a2228'); b.spots(160, ['#8a2a30', '#6a1c22'], 2); b.box(1, 1, 38, 22, '#f0c860'); b.box(3, 3, 34, 18, '#4a1216'); b.mid('WELCOME', 9, '#ffe6a0'); b.r(16, 17, 8, 1, '#f0c860'); });
/* the sheet's own white edge is the first thing on it, and rubber mats, towels and coasters */
art('barmat', 48, 16, (b) => { b.all('#16181a'); for (let j = 0; j < 4; j++) for (let i = 0; i < 15; i++) b.r(3 + i * 3, 3 + j * 3, 1, 1, '#4a4e52'); b.box(0, 0, 48, 16, '#2c3034'); b.r(9, 1, 30, 14, '#8a2222'); b.r(9, 1, 30, 1, '#c0483a'); b.mid('PUB', 3, '#ffe2a0', 2); });
art('towel', 14, 18, (b) => { b.all('#f0ece0'); b.r(2, 0, 2, 18, '#c0392b'); b.r(10, 0, 2, 18, '#c0392b'); b.r(5, 0, 1, 18, '#d8a8a0'); b.r(8, 0, 1, 18, '#d8a8a0'); b.r(0, 17, 14, 1, '#c8c0b0'); b.r(6, 2, 1, 13, 'rgba(0,0,0,.12)'); });
art('coaster', 12, 12, (b) => { b.all('#efe2c0'); b.disc(6, 6, 6, '#efe2c0'); b.circle(6, 6, 5, '#b03a2a'); b.r(4, 4, 3, 5, '#e8a83a'); b.r(4, 3, 3, 1, '#ffffff'); b.r(7, 5, 1, 3, '#e8a83a'); });
art('coaster2', 12, 12, (b) => { b.all('#1f4a3a'); b.circle(6, 6, 5, '#e8d8a0'); b.r(3, 5, 7, 3, '#e8d8a0'); b.r(4, 6, 5, 1, '#1f4a3a'); });
/* ---------------------------------------------------------------- behind the bar */
art('ice', 40, 40, (b) => { b.all('#86a4b4'); for (let i = 0; i < 90; i++) { const x = b.rnd() * 38, y = b.rnd() * 38, s = 3 + b.rnd() * 3 | 0; b.r(x, y, s, s, ['#e6f3fa', '#c6dde8', '#f8fdff', '#a8c4d2'][i % 4]); b.r(x, y, s, 1, '#ffffff'); b.r(x, y + s, s, 1, '#7492a2'); } b.r(28, 8, 9, 3, '#cfd6da'); b.r(26, 8, 2, 3, '#5a6266'); });
art('basin', 40, 40, (b) => { b.all('#c8ced2'); b.r(3, 3, 34, 34, '#5e666c'); b.r(4, 5, 32, 31, '#868f96'); b.r(5, 8, 30, 27, '#9aa3a9'); b.r(6, 28, 28, 7, '#aab3b9'); b.disc(20, 20, 4, '#4a5156'); b.disc(20, 20, 2.6, '#1e2326'); b.r(9, 12, 8, 1, '#d2dade'); b.r(24, 27, 6, 1, '#d2dade'); b.box(3, 3, 34, 34, '#e4eaee'); });
art('grate', 40, 14, (b) => { b.all('#5a6268'); for (let i = 0; i < 13; i++) { b.r(1 + i * 3, 2, 2, 10, '#14181a'); b.r(3 + i * 3, 2, 1, 10, '#aab2b8'); } b.box(0, 0, 40, 14, '#c8d0d6'); b.disc(12, 7, 2, 'rgba(240,190,90,.5)'); });
art('till', 30, 26, (b) => { b.all('#2e2a28'); const c = ['#f4ead0', '#f4ead0', '#f4ead0', '#e8a83a', '#c0392b']; for (let j = 0; j < 4; j++) for (let i = 0; i < 6; i++) { b.r(2 + i * 4.6, 3 + j * 5.6, 3, 4, i < 4 ? c[0] : i === 4 ? c[3] : c[4]); b.r(2 + i * 4.6, 6 + j * 5.6, 3, 1, 'rgba(0,0,0,.35)'); } });
art('tillsign', 28, 8, (b) => { b.all('#0c1a12'); b.box(0, 0, 28, 8, '#c99a4a'); b.mid('TILL', 2, '#7dffb0'); });
art('phone', 12, 12, (b) => { b.all('#1c1c1e'); b.disc(6, 6, 5, '#efe6d0'); b.disc(6, 6, 2, '#1c1c1e'); for (let i = 0; i < 8; i++) b.r(6 + Math.cos(i * 0.7 - 1) * 3.6 - 0.5, 6 + Math.sin(i * 0.7 - 1) * 3.6 - 0.5, 1, 1, '#1c1c1e'); });
art('washer', 34, 40, (b) => { b.all('#e2e2e2'); b.box(0, 0, 34, 40, '#8a8a8a'); b.r(1, 13, 32, 1, '#6a6a6a'); b.r(1, 14, 32, 1, '#ffffff'); b.r(3, 3, 13, 3, '#7a7a7a'); for (let i = 0; i < 4; i++) b.r(4 + i * 3, 9, 2, 2, '#9a9a9a'); for (let i = 0; i < 5; i++) b.r(3, 34 + i, 28, 1, i % 2 ? '#7a7a7a' : '#cfcfcf'); b.r(6, 18, 1, 13, '#f8f8f8'); });
const glasses = (b, bg, body, edge, rack) => { b.all(bg); for (let i = 0; i < 6; i++) { b.r(2 + i * 4, 5, 3, 7, body); b.r(2 + i * 4, 5, 1, 7, edge); } b.r(0, 12, 26, 1, rack); b.line(3, 2, 7, 6, '#cfe8f0'); b.spots(12, ['#cfe8f0'], 1); };
art('washglass', 26, 14, (b) => glasses(b, '#0e1e26', '#5d8496', '#a8ccd8', '#8aa0aa')); art('washlit', 26, 14, (b) => glasses(b, '#0a5a86', '#4fb4dc', '#c8f4ff', '#083a58'));
art('label', 10, 8, (b) => { b.all('#f4ecd4'); b.r(1, 1, 8, 1, '#b03a2a'); b.r(2, 3, 6, 1, '#6a5a48'); b.r(2, 5, 4, 1, '#6a5a48'); });
art('citrus', 12, 12, (b) => { b.all('#5a9a2a'); b.disc(6, 6, 5, '#e6f4a8'); for (let i = 0; i < 6; i++) b.line(6, 6, 6 + Math.cos(i * 1.05) * 4, 6 + Math.sin(i * 1.05) * 4, '#8fd14f'); });
art('ticket', 8, 14, (b) => { b.all('#f8f2e0'); for (let i = 0; i < 4; i++) b.r(1, 2 + i * 3, 3 + (i * 2) % 4, 1, i ? '#6a6058' : '#c0392b'); });
art('dish', 14, 14, (b) => { b.all('#f4f0e8'); b.circle(7, 7, 5, '#c9c4ba'); b.circle(7, 7, 6.4, '#3f6f9c'); b.disc(5, 4, 1, '#ffffff'); });
/* ---------------------------------------------------------------- hung on the wall */
art('uncle', 34, 40, (b) => { b.all('#d8bc8e'); b.r(0, 0, 34, 20, '#c6a678'); for (let i = 0; i < 6; i++) { b.r(2 + i * 6, 5, 2, 7, '#8a6a46'); b.r(2 + i * 6 + 0.5, 3, 1, 2, '#8a6a46'); } b.r(0, 12, 34, 1, '#7a5a38'); b.r(0, 33, 34, 7, '#7a5636'); b.r(0, 33, 34, 1, '#a07a50'); b.r(8, 24, 18, 10, '#f0e2c4'); b.r(6, 25, 3, 9, '#f0e2c4'); b.r(25, 25, 3, 9, '#f0e2c4'); b.r(12, 25, 10, 9, '#5a3e28'); b.r(16, 23, 2, 4, '#3a2618'); b.disc(17, 16, 6, '#b88c62', 1.15); b.r(11, 9, 12, 3, '#5a4030'); b.r(10, 11, 2, 5, '#5a4030'); b.r(22, 11, 2, 5, '#5a4030'); b.r(14, 15, 2, 1, '#2a1a10'); b.r(18, 15, 2, 1, '#2a1a10'); b.r(13, 18, 8, 2, '#4a3222'); b.r(15, 20, 4, 1, '#fff4dc'); b.r(24, 28, 4, 6, '#d8963a'); b.r(24, 27, 4, 1, '#fffaf0'); b.r(28, 29, 1, 3, '#fffaf0'); b.line(24, 2, 32, 12, 'rgba(255,255,255,.4)', 2); });
art('poster', 44, 60, (b) => { b.all('#1e2a52'); for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283; if (i % 2) for (let k = 0; k < 6; k++) b.line(22, 26, 22 + Math.cos(a + k * 0.055) * 44, 26 + Math.sin(a + k * 0.055) * 44, '#2c3c70'); } b.disc(22, 27, 12, '#ff8a3a'); b.disc(22, 27, 9, '#ffc83d'); b.r(20, 20, 4, 14, '#7a2a1a'); b.disc(20, 33, 5, '#c0392b'); b.disc(24, 30, 3.5, '#c0392b'); b.disc(21, 33, 1.6, '#2a1210'); b.line(23, 28, 31, 14, '#3a2014', 2); b.r(30, 11, 4, 4, '#3a2014'); b.mid('LIVE', 4, '#fff0c8', 2); b.r(3, 43, 38, 1, '#ff5a7a'); b.mid('THE LATE', 46, '#ffe08a'); b.mid('SHIFT', 53, '#ffffff'); b.r(0, 0, 44, 1, '#6a78a8'); b.r(0, 20, 44, 1, 'rgba(255,255,255,.16)'); b.r(0, 40, 44, 1, 'rgba(0,0,0,.25)'); b.r(22, 0, 1, 60, 'rgba(255,255,255,.1)'); });
art('clock', 36, 36, (b) => { b.all('#f8f0d8'); b.disc(18, 18, 18, '#f8f0d8'); b.circle(18, 18, 16.6, '#b03a2a', 2); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283, k = i % 3 ? 1 : 2; b.r(18 + Math.cos(a) * 13.4 - k / 2, 18 + Math.sin(a) * 13.4 - k / 2, k, k, '#2a1a12'); } b.r(14, 19, 7, 8, '#e8a02a'); b.r(14, 17, 7, 3, '#ffffff'); b.r(21, 20, 2, 5, '#e8a02a'); b.r(15, 20, 1, 6, '#ffd070'); b.mid('ALE', 9, '#7a1f1f'); });
art('specials', 52, 50, (b) => { b.all('#22302a'); b.spots(70, ['#2a3a34', '#1c2824', '#31433c'], 9, 2); b.mid("TODAY'S", 3, '#ffd070'); b.mid('SPECIALS', 10, '#f6f2e4'); b.line(8, 17, 44, 17, '#f08a8a'); b.text('HOT WINGS', 9, 21, '#f6f2e4'); b.text('PIE', 9, 28, '#f6f2e4'); b.text('CHIPS', 9, 35, '#f6f2e4'); for (const y of [21, 28, 35]) { b.r(4, y + 1, 2, 2, '#8fd8ff'); } b.r(38, 28, 8, 10, '#f0b84a'); b.r(38, 26, 8, 3, '#ffffff'); b.box(46, 30, 3, 6, '#f6f2e4'); b.line(10, 44, 42, 44, '#8fe0a0'); b.r(24, 43, 4, 3, '#8fe0a0'); });
art('dart', 48, 48, (b) => { b.all('#14110f'); const N = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5]; for (let y = 0; y < 48; y++) for (let x = 0; x < 48; x++) { const u = x - 23.5, w = y - 23.5, r = Math.hypot(u, w); if (r > 23.5) continue; const s = Math.floor(((Math.atan2(u, -w) / 6.2832 + 1.025) % 1) * 20), e = s % 2; b.r(x, y, 1, 1, r < 1.6 ? '#d8302a' : r < 3.4 ? '#1f8a3a' : r > 19 ? '#14110f' : r > 17 || r > 10 && r < 12 ? (e ? '#1f8a3a' : '#d8302a') : e ? '#f2e2b8' : '#1c1714'); } for (let i = 0; i < 20; i += 1) { const a = i / 20 * 6.283; b.r(23.5 + Math.sin(a) * 21 - 1, 23.5 - Math.cos(a) * 21 - 1, N[i] > 9 ? 3 : 2, 2, '#e8e0d0'); } });
const slate = (b, who, off) => { b.all('#20282a'); b.r(6, 6, 1, 40, '#e8e4d8'); b.text(who, 1, 1, '#ffd070'); for (let j = 0; j < 6; j++) { const k = 1 + (j * 3 + off) % 4; for (let i = 0; i < k; i++) { b.r(1 + i, 9 + j * 6, 1, 3, '#e8e4d8'); b.r(8 + (i * 2) % 5, 10 + j * 6, 1, 3, '#e8e4d8'); } } };
art('scoreslate', 14, 48, (b) => slate(b, 'US', 0)); art('scoreslate2', 14, 48, (b) => slate(b, 'YOU', 2));
art('jersey', 46, 54, (b) => { b.all('#e8e0cc'); b.box(1, 1, 44, 52, '#c8bc9c'); const c = '#1f4a8a', d = '#173868', l = '#2f62ac'; b.r(12, 10, 22, 34, c); b.line(12, 10, 4, 22, c, 8); b.line(27, 10, 35, 22, c, 7); b.r(11, 24, 2, 20, d); b.r(33, 14, 1, 30, d); b.r(14, 14, 2, 28, l); b.r(3, 25, 9, 2, '#ffc83d'); b.r(34, 25, 9, 2, '#ffc83d'); b.r(12, 41, 22, 2, '#ffc83d'); b.disc(23, 10, 4, '#e8e0cc'); b.circle(23, 10, 4.6, '#ffc83d'); b.r(17, 5, 12, 5, '#e8e0cc'); b.mid('MOOSE', 17, '#ffffff'); b.text('7', 18, 24, '#ffffff', 3); b.line(36, 3, 44, 14, 'rgba(255,255,255,.6)', 2); });
art('match2', 60, 36, (b) => { for (let i = 0; i < 6; i++) b.r(i * 10, 0, 10, 36, i % 2 ? '#2f7d3a' : '#38903f'); b.box(2, 3, 56, 30, '#e8f4e8'); b.r(29, 3, 1, 30, '#e8f4e8'); b.circle(29.5, 18, 5, '#e8f4e8'); b.box(2, 11, 7, 14, '#e8f4e8'); b.box(51, 11, 7, 14, '#e8f4e8'); for (const [x, y] of [[14, 9], [18, 22], [25, 14], [24, 27], [34, 18]]) { b.r(x, y, 2, 3, '#fff4e0'); b.r(x, y + 3, 2, 1, '#1a3a1c'); } for (const [x, y] of [[33, 8], [38, 25], [42, 14], [46, 20], [28, 20]]) { b.r(x, y, 2, 3, '#e0483a'); b.r(x, y + 3, 2, 1, '#1a3a1c'); } b.r(31, 17, 1, 1, '#ffffff'); b.r(3, 4, 13, 4, '#16202c'); b.text('LIVE', 4, 4, '#ff6a5a'); });
art('bassplate', 20, 6, (b) => { b.all('#d8b24a'); b.box(0, 0, 20, 6, '#8a6418'); b.r(3, 2, 14, 1, '#6a4a10'); b.r(5, 4, 10, 1, '#6a4a10'); });
art('beerwood', 24, 30, (b) => { b.all('#1a1412'); b.box(0, 0, 24, 30, '#0c0a08'); b.spots(24, ['#241c18', '#120e0c'], 5); });
/* ---------------------------------------------------------------- things that stand about */
art('arcside', 32, 60, (b) => { b.all('#1f1f4a'); for (let i = 0; i < 9; i++) b.line(0, 60 - i * 3, 32, 34 - i * 3, i < 3 ? '#ff3d8b' : i < 6 ? '#ffb03d' : '#3dd6ff', 2); b.disc(17, 19, 7, '#ffe08a'); b.disc(17, 19, 5, '#ff8a3d'); b.r(13, 17, 2, 3, '#1f1f4a'); b.r(19, 17, 2, 3, '#1f1f4a'); b.r(14, 23, 7, 1, '#1f1f4a'); b.spots(16, ['#8a8ad8', '#ffffff'], 1); });
art('arcscreen', 34, 30, (b) => { b.all('#070b22'); b.spots(18, ['#38407a', '#7a88d0'], 1); for (let j = 0; j < 3; j++) for (let i = 0; i < 6; i++) { const x = 4 + i * 5, y = 7 + j * 5, c = ['#ff4fa0', '#ffc83d', '#5affc0'][j]; b.r(x, y, 3, 2, c); b.r(x - 0.4, y + 2, 1, 1, c); b.r(x + 2.4, y + 2, 1, 1, c); b.r(x + 1, y, 1, 1, '#070b22'); } b.r(15, 26, 5, 2, '#7dffb0'); b.r(17, 24, 1, 2, '#7dffb0'); b.r(17, 19, 1, 3, '#ffffff'); b.r(8, 22, 4, 2, '#3dd6ff'); b.r(24, 22, 4, 2, '#3dd6ff'); b.text('1UP', 2, 1, '#ff6a5a'); b.text('HI', 25, 1, '#ffe08a'); for (let y = 0; y < 30; y += 3) b.r(0, y, 34, 1, 'rgba(0,0,0,.18)'); });
art('marquee', 40, 10, (b) => { b.all('#ff3d8b'); b.r(0, 0, 40, 2, '#ff8ab8'); b.r(0, 8, 40, 2, '#b01a5a'); b.mid('STAR BAR', 2, '#fff6c0'); });
art('coindoor', 20, 24, (b) => { b.all('#26262e'); b.box(0, 0, 20, 24, '#5a5a66'); for (const x of [3, 11]) { b.r(x, 4, 6, 9, '#3a3a44'); b.r(x + 1, 5, 4, 4, '#ff5a3a'); b.r(x + 2, 6, 1, 2, '#ffe0a0'); b.r(x + 2, 10, 1, 2, '#0a0a0c'); } b.r(4, 16, 12, 5, '#14141a'); b.box(4, 16, 12, 5, '#6a6a76'); });
art('stripes', 40, 28, (b) => { for (let i = 0; i < 8; i++) b.r(i * 5, 0, 5, 28, i % 2 ? '#f8f0dc' : '#c8262b'); b.disc(20, 14, 9, '#c8262b'); b.circle(20, 14, 8, '#ffd24a'); b.mid('POP', 9, '#fff4dc'); b.mid('CORN', 15, '#ffd24a'); b.r(0, 0, 40, 1, '#ffd24a'); b.r(0, 27, 40, 1, '#ffd24a'); });
art('popcorn', 36, 32, (b) => { b.all('#5a2c14'); b.r(0, 0, 36, 14, '#ffca78'); b.r(0, 0, 36, 4, '#fff0c0'); b.r(12, 3, 12, 6, '#aab2b8'); b.r(12, 3, 12, 1, '#ffffff'); b.r(17, 0, 2, 3, '#8a9298'); b.spots(12, ['#fff8e0', '#ffe48a'], 1); for (let i = 0; i < 230; i++) { const x = b.rnd() * 36, y = 13 + Math.abs(x - 18) * 0.18 + b.rnd() * 18; b.r(x, y, 2, 2, ['#fffbe8', '#ffe9a0', '#f6d070', '#fff4c8', '#e0b050'][i % 5]); } });
art('poplid', 40, 8, (b) => { b.all('#c8262b'); b.mid('POPCORN', 1, '#ffe08a'); b.r(0, 7, 40, 1, '#ffd24a'); });
art('felt', 72, 42, (b) => { b.all('#ececec'); b.spots(500, ['#e0e0e0', '#f8f8f8', '#d6d6d6'], 1); b.r(18, 0, 1, 42, '#ffffff'); b.r(17, 20, 2, 2, '#ffffff'); b.r(53, 20, 2, 2, '#4a4a4a'); b.box(0, 0, 72, 42, '#b8b8b8', 2); b.line(30, 12, 38, 9, '#ffffff'); b.r(44, 30, 3, 2, 'rgba(140,190,255,.55)'); });
art('grille', 24, 24, (b) => { b.all('#1a1a1c'); for (let y = 0; y < 24; y += 2) for (let x = (y / 2) % 2; x < 24; x += 2) b.r(x, y, 1, 1, '#4c4c52'); b.disc(12, 12, 9, 'rgba(0,0,0,.35)'); b.disc(12, 12, 3, 'rgba(255,255,255,.1)'); b.box(0, 0, 24, 24, '#0c0c0e'); });
art('amptop', 30, 9, (b) => { b.all('#b8863a'); b.r(0, 0, 30, 1, '#e8c070'); for (let i = 0; i < 5; i++) { b.disc(5 + i * 4, 4, 1.5, '#1a1412'); b.r(5 + i * 4, 3, 1, 1, '#ffffff'); } b.r(25, 3, 3, 3, '#ff4a3a'); });
art('songs', 48, 26, (b) => { b.all('#fff2c8'); b.r(0, 0, 48, 6, '#c0392b'); b.mid('PICK A SONG', 1, '#fff6dc'); for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) { const x = 2 + i * 15.5, y = 8 + j * 6; b.r(x, y, 14, 5, '#fffdf4'); b.r(x, y + 2, 14, 1, '#ff7a6a'); b.r(x + 1, y + 0.6, 8 + (i + j) % 4, 1, '#3a4a7a'); b.r(x + 2, y + 3.6, 7 + (i * j) % 4, 1, '#3a4a7a'); } });
art('jukegrille', 40, 28, (b) => { b.all('#5a1a14'); for (let x = 0; x < 40; x += 4) { b.r(x, 0, 1, 28, '#e8b050'); b.r(x + 1, 0, 1, 28, '#8a3020'); } b.disc(20, 14, 9, '#e8b050'); b.disc(20, 14, 7.6, '#7a1f1f'); b.r(21, 8, 2, 9, '#ffe08a'); b.r(23, 8, 3, 3, '#ffe08a'); b.disc(19.5, 17, 2.6, '#ffe08a'); });
art('coinslot', 16, 10, (b) => { b.all('#d8dde2'); b.box(0, 0, 16, 10, '#6a7278'); b.r(3, 2, 1, 5, '#101214'); b.r(7, 3, 2, 2, '#c0392b'); b.r(10, 3, 2, 2, '#3a7ad8'); b.r(13, 3, 1, 2, '#3fae5a'); b.r(7, 7, 6, 1, '#6a7278'); });
art('ashstone', 40, 20, (b) => { b.all('#5a5450'); for (let j = 0; j < 2; j++) for (let i = -1; i < 4; i++) { const x = i * 12 + j * 6, t = 150 + b.rnd() * 60 | 0; b.r(x + 1, j * 10 + 1, 10, 8, 'rgb(' + t + ',' + (t - 6) + ',' + (t - 14) + ')'); b.r(x + 1, j * 10 + 1, 10, 1, '#e0d8cc'); b.r(x + 1, j * 10 + 8, 10, 1, '#7a726a'); } b.spots(30, ['rgba(0,0,0,.18)', 'rgba(255,255,255,.2)'], 2); });
art('embers', 28, 28, (b) => { b.all('#2a1410'); for (let i = 0; i < 90; i++) { const a = b.rnd() * 6.28, r = Math.sqrt(b.rnd()) * 13; b.r(14 + Math.cos(a) * r, 14 + Math.sin(a) * r, 2, 2, r < 7 ? ['#ffd860', '#ff9a2a', '#ff5a1a'][i % 3] : ['#a02a10', '#5a1c10', '#ff5a1a', '#6a5a54'][i % 4]); } });
art('sidewalk', 32, 44, (b) => { b.all('#22302a'); b.spots(40, ['#2a3a34', '#1c2824'], 7, 2); b.mid('COME', 3, '#fff6e0', 1); b.mid('ON IN', 10, '#ffd070', 1); b.r(11, 21, 9, 13, '#f0a83a'); b.r(11, 18, 9, 4, '#ffffff'); b.r(12, 17, 3, 1, '#ffffff'); b.box(20, 23, 4, 8, '#f6f2e4'); b.r(13, 23, 1, 9, '#ffe09a'); b.r(5, 38, 22, 1, '#f08a8a'); b.r(23, 36, 4, 1, '#f08a8a'); b.r(24, 40, 3, 1, '#f08a8a'); b.r(8, 41, 14, 1, '#8fd8ff'); });
art('slice', 24, 34, (b) => { b.all('#22302a'); b.box(0, 0, 24, 34, '#7a4a2a'); b.mid('HOT', 3, '#ffd070'); for (let k = 0; k < 13; k++) b.r(12 - (13 - k) * 0.55, 11 + k, (13 - k) * 1.1, 1, k < 2 ? '#c98a3a' : '#f4c040'); b.r(9, 14, 2, 2, '#c8302a'); b.r(13, 15, 2, 2, '#c8302a'); b.r(11, 19, 2, 2, '#c8302a'); b.mid('SLICE', 26, '#f6f2e4'); });
art('books', 40, 18, (b) => { b.all('#4a2c16'); const C = ['#a8322a', '#2f6d72', '#d9b24a', '#5a4680', '#4a8046', '#e8dcc0', '#c06a30', '#2c5080']; for (let j = 0; j < 2; j++) for (let x = 1; x < 38;) { const a = 2 + (b.rnd() * 3 | 0); b.r(x, 1 + j * 9, a, 7, C[b.rnd() * 8 | 0]); b.r(x, 3 + j * 9, a, 1, 'rgba(255,240,200,.5)'); x += a; b.r(x - 1, 1 + j * 9, 1, 7, 'rgba(0,0,0,.3)'); } });
art('taxi', 24, 8, (b) => { b.all('#fff2c0'); b.mid('TAXI', 2, '#17181c'); b.box(0, 0, 24, 8, '#e9b520'); });
art('bark', 12, 12, (b) => { b.all('#c89a62'); b.circle(6, 6, 3, '#9a6a38'); b.circle(6, 6, 5, '#7a4e28', 2); b.r(5, 5, 2, 2, '#9a6a38'); });

/* where each picture sits: tallest first in rows. The left edge of the sheet is white, for everything that is not painted. */
{
  let x = 6, y = 2, row = 0;
  for (const c of cells.slice().sort((a, b) => b.h - a.h || b.w - a.w)) {
    if (x + c.w + 4 > WIDE) { x = 6; y += row + 4; row = 0; }
    c.x = x; c.y = y; x += c.w + 4; row = Math.max(row, c.h);
    if (y + c.h + 2 > MINE) throw new Error('art.js: the sheet is full at ' + c.name);
    ART[c.name] = [c.x / WIDE, 1 - (c.y + c.h) / HIGH, (c.x + c.w) / WIDE, 1 - c.y / HIGH];
  }
}
let made = null;
/* the sheet. `tex` is `canvasTex`, so it is shrunk to the room's big pixels and short palette like every painted surface */
export function sheet(tex) {
  if (made) return made;
  made = tex(WIDE * 2, HIGH * 2, (g) => {
    g.scale(2, 2); g.fillStyle = '#ffffff'; g.fillRect(0, 0, WIDE, HIGH);
    cells.forEach((c, i) => {
      g.save(); g.translate(c.x, c.y); g.beginPath(); g.rect(-2, -2, c.w + 4, c.h + 4); g.clip(); c.paint(brush(g, c.w, c.h, i + 1)); g.restore();
    });
  });
  made.userData.sheet = true;
  return made;
}
/* pictures that came later, painted on a canvas half as tall as the sheet, go in the bottom half. Everything already standing
   looks at the top, so nothing is built again. */
export function lower(tex, half) { const t = sheet(tex); t.image.getContext('2d').drawImage(half, 0, MINE); t.needsUpdate = true; }
