/* Run The Pub: the entertainment, seen and heard. Who performs, where they sit, what their hands do, the light on them, how the room takes
 * it, and the music. The sim knows who is on tonight (`S.show`) and no more, and never reads any of this.
 *
 * It is its own file because most nights have no act: `render.js` asks for it when there is one. `staff.js` takes the looks.
 *
 * THE EVENING is a function of the pub's clock (`minutesIn`), so a page that comes back finds them where they should be: in at the door,
 * to their place, the sets in `CONFIG.acts.sets`, a bow after each, and out after the last. */
import * as THREE from './three.min.js?v=1';
import { Prop, WOOD, PLAIN, W, Zof, K, painted } from './room.js?v=102';
import { placeOf } from './map.js?v=51';
import { route, minutesIn } from './sim.js?v=105';

const PI = Math.PI, Q = PI / 2, U = 0.02, IN = 5, PACE = 1.05, BOW = 8;
const ease = (k) => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };

/* WHO THEY ARE: a look to draw them from and what they always wear. All of them made up */
export const LOOKS = {
  gloria: [61301, { shirt: 0x6a1f5a, pants: 0x2a1c2a, outfit: 31, body: 'heavy', hair: 2, hairColor: 0xd8d2ca, skin: 0xe6b48c, face: 'clean', glasses: 'glassesRound' }],
  otto: [40213, { shirt: 0xf0ece0, pants: 0x2a2a30, outfit: 16, trim: 0x7a2430, body: 'slim', hair: 24, hairColor: 0x8a8884, skin: 0xf2c9a1, face: 'stache', glasses: 'glassesRound' }],
  mabel: [73355, { shirt: 0xe0a030, pants: 0x3a2a3a, outfit: 18, body: 'medium', hair: 28, hairColor: 0x1c1512, skin: 0x7a4b2e, face: 'clean', glasses: false }],
  linus: [20977, { shirt: 0x26407a, pants: 0x1c1c24, outfit: 8, body: 'slim', hair: 20, hairColor: 0x15120f, skin: 0xe6b48c, face: 'clean', glasses: false }],
  teddy: [51829, { shirt: 0xb8542a, pants: 0x35527f, outfit: 5, body: 'broad', hair: 13, capColor: 0x6a4a2c, hairColor: 0x6a3a1c, skin: 0xf0c4a8, face: 'beard', glasses: false }],
  josie: [88117, { shirt: 0x2f6f6a, pants: 0x35527f, outfit: 23, body: 'slim', hair: 17, hairColor: 0xa8432a, skin: 0xf6d7b8, face: 'clean', glasses: false }],
  wes: [15731, { shirt: 0x2a2422, pants: 0x2c3a52, outfit: 4, trim: 0xe8e4d8, body: 'medium', hair: 14, hairColor: 0x1c1512, skin: 0x8f5b3a, face: 'beard', glasses: false }],
  nan: [66403, { shirt: 0x8a9a5a, pants: 0x5a4632, outfit: 7, body: 'medium', hair: 15, hairColor: 0xc9c4ba, skin: 0xe6b48c, face: 'clean', glasses: 'glasses' }],
  halfpast: [27481, { shirt: 0x7a35c8, pants: 0x23202c, outfit: 2, trim: 0x2ad0c8, body: 'slim', hair: 4, hairColor: 0xe8c860, skin: 0x8f5b3a, face: 'clean', glasses: false, shoe: 0, shoeColor: 0xe8e4dc }],
  nora: [36277, { shirt: 0x1f8a5a, pants: 0x2c3a52, outfit: 13, trim: 0xf2ede2, body: 'medium', hair: 22, hairColor: 0xc05a26, skin: 0xf0c4a8, face: 'clean', glasses: 'glassesRound', shoe: 0, shoeColor: 0xe8e4dc }],
  /* a band is known by its singer, and the rest of it is BAND. Raincoats and rubber boots, every one of them */
  wetcoats: [44909, { shirt: 0xd23c2a, pants: 0x2a3040, outfit: 24, body: 'medium', hair: 17, hairColor: 0x2a1410, skin: 0xa86f48, face: 'clean', glasses: false }],
};
const BAND = {
  drums: [58211, { shirt: 0xe88a2c, pants: 0x3a3030, outfit: 24, body: 'broad', hair: 26, capColor: 0x2a3a4a, hairColor: 0x6a3a1c, skin: 0xf0c4a8, face: 'beard', glasses: false }],
  bass: [19463, { shirt: 0x24508a, pants: 0x3a3a44, outfit: 24, body: 'slim', hair: 23, capColor: 0x1c3a66, hairColor: 0x2b1d14, skin: 0xe6b48c, face: 'stache', glasses: false }],
  lead: [70841, { shirt: 0x3f8a4a, pants: 0x35527f, outfit: 24, body: 'medium', hair: 16, hairColor: 0x15120f, skin: 0x7a4b2e, face: 'clean', glasses: false }],
};

/* ---------------------------------------------------------------- the tunes: a chord a bar, and a line over it in eighths. A digit is a step of the
   scale, a dot is a rest. The hands are posed from the same lines, so what you hear is what they play */
const NOTE = (n) => 440 * Math.pow(2, (n - 69) / 12), SCALE = [0, 2, 4, 5, 7, 9, 11, 12, 14, 16];
const TUNES = {
  piano: { bpm: 112, swing: 0.16, key: 60, chords: [[0, 4, 7], [0, 4, 9], [5, 9, 12], [5, 8, 12], [0, 4, 7], [9, 13, 16], [2, 5, 9], [7, 11, 14]],
    lines: ['4.45.7.5', '4.2.42.0', '5.57.9.7', '5.35.3.2', '4.45.7.9', '8.87.5.4', '3.35.4.3', '1.24.6.7'], bass: [0, 0, 5, 5, 0, 9, 2, 7] },
  guitar: { bpm: 92, swing: 0, key: 55, chords: [[0, 4, 7, 12], [9, 12, 16, 21], [5, 9, 12, 17], [7, 11, 14, 19], [0, 4, 7, 12], [9, 12, 16, 21], [5, 9, 12, 17], [7, 11, 14, 19]],
    lines: ['4...2...', '5.4.2...', '3...5...', '4.....2.', '7...4...', '5.4.2.1.', '0...3...', '1.......'], bass: [0, 9, 5, 7, 0, 9, 5, 7] },
};
/* THE DJ: sixteen bars in A minor over a kick on every beat. Every eighth bar the beat stops for a tick and a tock, which is his name, and
   the room comes down on the one after it. The stab and the bass are in sixteenths: an x is played. At 128 sixteen bars are thirty seconds, which is
   a set, so he and the band both end on a first beat */
TUNES.dj = { bpm: 128, swing: 0, key: 57, chords: [[0, 3, 7, 10], [-4, 0, 3, 7], [3, 7, 10, 14], [-2, 2, 5, 10]].concat([[0, 3, 7, 10], [-4, 0, 3, 7], [3, 7, 10, 14], [-2, 2, 5, 10]], [[0, 3, 7, 12], [-4, 0, 5, 8], [3, 7, 12, 15], [-2, 2, 7, 10]], [[0, 3, 7, 12], [-4, 0, 5, 8], [3, 7, 12, 15], [-2, 2, 5, 8]]),
  root: [0, -4, 3, -2], stab: 'x..x..x...x..x..', bass: '..x...x...x..xx.', bell: [12, 7, 15, 10, 12, 19, 15, 7] };
const stopped = (bar) => (bar & 7) === 7;
/* THE WET COATS: sixteen bars of pub rock in D, eight of verse and eight of chorus. `lines` is what the singer sings, on an oh and an ah: no words */
TUNES.band = { bpm: 128, swing: 0, key: 50, chords: [0, 0, 5, 5, 0, 0, 7, 7, 5, 7, 0, 9, 5, 7, 0, 0].map(k => [k, k + 7, k + 12]), bass: [0, 0, 5, 5, 0, 0, 7, 7, 5, 7, 0, 9, 5, 7, 0, 0],
  lines: ['4.4.5.4.', '2...0...', '3.3.4.3.', '1.......', '4.4.5.7.', '5.4.2...', '4.4.3.2.', '1.......', '7...7.5.', '8...7...', '9.8.7.5.', '5...4...', '7...7.5.', '8...9...', '7.......', '........'] };
/* THE COMIC keeps no beat. The step is a syllable, five a second. She tells one, stops for a breath, says the end of it, and the room goes:
   [seconds of telling, seconds of laughing, how big a laugh]. Each set opens on another one */
TUNES.comic = { bpm: 150, swing: 0, chords: [0] };
const JOKES = [[6.2, 2.8, 0.55], [4.4, 2.4, 0.4], [7.6, 3.8, 1], [5.2, 2.6, 0.6], [6.6, 3.4, 0.85]], ROUND = JOKES.reduce((n, j) => n + j[0] + j[1], 0);
function joke(s, set) {
  s = Math.max(0, s) + set * 100; let k = Math.floor(s / ROUND) * JOKES.length, i = set % JOKES.length; s %= ROUND;
  for (let q = 0; q < JOKES.length; q++, i = (i + 1) % JOKES.length) { const [tell, laugh, big] = JOKES[i]; if (s < tell + laugh) return { n: k + q, tell, laugh, big, in: s, at: s - tell, hush: s > tell - 1.7 && s < tell - 1.1 }; s -= tell + laugh; }
}
const STRUM = 'D.DU.UDU';   // down, down up, up down up
/* where in the tune a moment is: the bar, the eighth, and how far into it */
function at(T, s) { const e = Math.max(0, s) * T.bpm / 30, i = Math.floor(e); return { i, f: e - i, bar: (i >> 3) % T.chords.length, n: i & 7 }; }
/* a weak player leaves notes out, a strong one never does */
const missed = (talent, i) => talent < 9 && ((i * 7919 + 13) % 97) / 97 > 0.55 + talent * 0.05;

/* ---------------------------------------------------------------- what they bring: a guitar, a stool, and the light on them */
function guitar(B) {
  /* along x: the neck to +x, the top of it to +z. An old flat top, sunburst */
  const side = [[-0.24, 0], [-0.22, 0.12], [-0.14, 0.165], [-0.05, 0.14], [0.0, 0.112], [0.05, 0.125], [0.12, 0.135], [0.175, 0.09], [0.185, 0]], body = side.concat(side.slice(1, -1).reverse().map(([x, y]) => [x, -y]));
  B.as(WOOD).sawn(body, -0.045, 0.042, 0xd98a3a, { side: 0x5a2a14, back: true }); B.as(PLAIN).sawn(body.map(([x, y]) => [x * 0.86 - 0.004, y * 0.84]), 0.042, 0.0435, 0xf0b45a);
  B.disc(0.06, 0, 0, 0, 0x1a0e0a, null, 4); B.push(0.055, 0, 0.0445, Q).disc(0, 0, 0, 0.044, 0x20120c, null, 14).pop(); B.push(0.055, 0, 0.044, Q).hoop(0, 0, 0, 0.05, 0.004, 0xf4e8c8, 16, 4).pop();
  B.patch(0.0, 0.1, -0.1, -0.045, 0.0455, 0x3a1a14); B.bx(-0.13, -0.105, -0.05, 0.05, 0.042, 0.054, 0x2a1812, { r: 0.003 });
  B.as(WOOD).bx(0.12, 0.56, -0.02, 0.02, 0.03, 0.05, 0x3a2014, { r: 0.004 }); B.bx(0.16, 0.56, -0.018, 0.018, 0.008, 0.034, 0x8a5230, { r: 0.008 }); B.sawn([[0.55, -0.024], [0.68, -0.034], [0.69, 0], [0.68, 0.034], [0.55, 0.024]], 0.004, 0.026, 0x5a2a14, { back: true });
  B.as(PLAIN); for (const x of [0.2, 0.25, 0.3, 0.36, 0.42, 0.49]) B.patch(x, x + 0.004, -0.019, 0.019, 0.0505, 0xe8d8a8); for (let i = 0; i < 6; i++) { const y = -0.013 + i * 0.0052; B.patch(-0.118, 0.56, y - 0.0009, y + 0.0009, 0.0535, 0xf4f0e4); }
  for (const k of [-1, 1]) for (const x of [0.585, 0.62, 0.655]) B.bx(x - 0.008, x + 0.008, k * 0.04 - 0.008, k * 0.04 + 0.008, 0.008, 0.022, 0xe8d8a8, { r: 0.003 });
}
/* THE DJ'S DESK, his feet at the middle and the desk before him: two decks, a mixer, a crate of records, and his clock on the front */
function desk(B) {
  const CY = 0x2ad0c8, PK = 0xe84a9a, DK = 0x1a1820; B.push(0, 0, 0.42);
  B.as(PLAIN).bx(-0.52, 0.52, 0.02, 0.8, -0.17, 0.19, DK, { r: 0.012 }); B.bx(-0.56, 0.56, 0.8, 0.84, -0.21, 0.22, 0x2c2834, { r: 0.012 });
  B.mould(0, 0.41, [[0.5, 0.37, 0.191], [0.5, 0.37, 0.2], [0.48, 0.35, 0.2]], CY);
  /* half past twelve */
  B.push(0, 0.41, 0.2, Q).disc(0, 0, 0, 0.235, PK, null, 24).disc(0, 0.003, 0, 0.205, 0xf6eeda, null, 24).pop(); for (let i = 0; i < 12; i++) B.push(0, 0.41, 0.206, 0, 0, i * PI / 6).patch(-0.008, 0.008, 0.16, i % 3 ? 0.182 : 0.192, 0, DK).pop();
  B.patch(-0.012, 0.012, 0.245, 0.41, 0.208, DK); B.push(0, 0.41, 0.209, 0, 0, -PI / 12).patch(-0.015, 0.015, 0, 0.115, 0, DK).pop(); B.push(0, 0.41, 0.21, Q).disc(0, 0, 0, 0.022, PK, null, 10).pop();
  for (const k of [-1, 1]) [0.1, 0.2, 0.3, 0.17, 0.08].forEach((h, i) => { const x = k * (0.275 + i * 0.043); for (let j = 0; j < h / 0.05; j++) B.patch(x - 0.016, x + 0.016, 0.14 + j * 0.05, 0.175 + j * 0.05, 0.203, j > 3 ? PK : CY); });
  /* the decks: a plinth, a platter, a black record with its label, and an arm */
  for (const k of [-1, 1]) { B.push(k * 0.34, 0.84, 0); B.bx(-0.185, 0.185, 0, 0.05, -0.17, 0.17, 0xb8bcc4, { r: 0.012 }); B.lathe([[0.146, 0.05], [0.146, 0.062], [0.14, 0.066]], 20, 0x3a3a42); B.disc(-0.012, 0.067, 0, 0.138, 0x0e0c10, null, 20); B.ring(-0.012, 0.0685, 0, 0.09, 0.096, 0x34303a, 20); B.disc(-0.012, 0.07, 0, 0.05, k < 0 ? PK : CY, null, 14); B.ball(-0.012, 0.072, 0, 0.008, 0xf0ece0, 5, 2);
    B.tube([[0.158, 0.09, -0.12], [0.15, 0.092, 0.02], [0.1, 0.08, 0.075]], 0.007, 0xf0ece0, 4); B.ball(0.158, 0.075, -0.125, 0.024, 0x2a2a30, 7, 3); B.pop(); }
  /* the mixer: three faders, two rows of knobs and a row of lights */
  B.push(0, 0.84, 0); B.bx(-0.13, 0.13, 0, 0.075, -0.175, 0.175, 0x24222c, { r: 0.012 }); for (const x of [-0.08, -0.027, 0.027, 0.08]) { for (const z of [-0.12, -0.07]) B.push(x, 0.075, z).lathe([[0.016, 0], [0.013, 0.022], [0, 0.024]], 7, z < -0.1 ? PK : 0xe8e4da).pop(); B.lay(x - 0.004, x + 0.004, -0.02, 0.09, 0.0765, 0x0a0a0c); B.bx(x - 0.014, x + 0.014, 0.075, 0.092, x > 0 ? 0.02 : 0.05, (x > 0 ? 0.02 : 0.05) + 0.018, 0xf0ece0, { r: 0.003 }); B.lay(x - 0.012, x + 0.012, 0.12, 0.14, 0.0765, x < 0 ? 0x5af08a : x < 0.05 ? 0xffd24a : 0xff5a4a); } B.pop();
  B.pop();
  /* a crate of records on the boards by his feet */
  B.as(WOOD).push(0.7, 0, 0.18, 0, 0.3); for (const y of [0.03, 0.12, 0.21]) for (const [a, b, c, d] of [[-0.17, 0.17, 0.15, 0.17], [-0.17, 0.17, -0.17, -0.15], [-0.17, -0.15, -0.17, 0.17], [0.15, 0.17, -0.17, 0.17]]) B.bx(a, b, y, y + 0.065, c, d, 0xb07a42, { r: 0.004 });
  B.as(PLAIN); [PK, 0xf0e2c0, 0x2a5a9a, 0xe0a030, 0x2a2a30, CY, 0xc8452e, 0xf0e2c0, 0x4f8a5a].forEach((c, i) => B.push(0, 0, -0.125 + i * 0.03, -0.12 + i * 0.02).bx(-0.14, 0.14, 0.02, 0.29 + (i * 7 % 3) * 0.008, -0.006, 0.006, c, { r: 0 }).pop()); B.pop();
}
/* his headphones, on the head: a band over the top and a cup each side */
function phones(B) { const c = 0x2ad0c8, p = []; for (let i = 0; i <= 10; i++) { const a = PI * i / 10; p.push([Math.cos(a) * 0.262, 0.23 + Math.sin(a) * 0.29, 0]); } B.as(PLAIN).tube(p, 0.022, 0x24222c, 6); for (const k of [-1, 1]) { B.push(k * 0.235, 0.215, 0, 0, 0, -k * Q).lathe([[0.085, 0], [0.095, 0.02], [0.09, 0.055], [0.06, 0.07], [0, 0.072]], 12, c).pop(); } }
/* a microphone in the hand: the grille is up, and the hand goes round it below */
function mic(B) { B.as(PLAIN).lathe([[0.014, -0.13], [0.022, -0.12], [0.026, 0.02], [0.034, 0.04]], 8, 0x1c1a1e); B.lathe([[0.036, 0.04], [0.038, 0.05], [0.036, 0.058]], 9, 0xd8b04a); B.ball(0, 0.09, 0, 0.046, 0xb4bac2, 9, 5); }
/* Nora's stool, with her glass of water on it */
function barStool(B) { stool(B); B.push(0.05, 0.5, 0.04); B.as(PLAIN).lathe([[0.036, 0], [0.044, 0.1], [0.04, 0.1], [0.036, 0.075]], 10, 0xcfe4ee); B.disc(0, 0.076, 0, 0.037, 0x9ccbe0, null, 10); B.pop(); }
/* THE DRUMS, round whoever sits at the middle: the hats to +x, the floor tom to -x */
function kit(B) {
  const RED = 0xc8362a, HO = 0xd8dce0, SK = 0xf4efe2, BZ = 0xe0a83a, drum = (x, y, z, r, h, tx = 0, tz = 0) => { B.push(x, y, z, tx, 0, tz); B.lathe([[r, 0], [r, h]], 14, RED); for (const q of [0.006, h - 0.006]) B.hoop(0, q, 0, r + 0.004, 0.008, HO, 14, 4); B.disc(0, h + 0.001, 0, r - 0.004, SK, null, 14); B.pop(); }, leg = (x, y, z, r) => { B.rod([x, 0.12, z], [x, y, z], 0.009, HO, 5); for (let k = 0; k < 3; k++) { const a = k * 2.094 + x * 9; B.rod([x, 0.16, z], [x + Math.cos(a) * r, 0, z + Math.sin(a) * r], 0.008, HO, 4); } };
  const cym = (x, y, z, r, tx, tz) => { leg(x, y, z, 0.13); B.push(x, y, z, tx, 0, tz).lathe([[r, 0], [r * 0.3, 0.018], [r * 0.24, 0.034], [0, 0.04]], 16, BZ).lathe([[0, -0.004], [r, -0.003]], 16, 0xb8842a).pop(); };
  B.as(PLAIN);
  /* the big one on its side, with a raindrop painted on it */
  B.push(0.06, 0.27, 0.4, Q); B.lathe([[0.25, 0], [0.25, 0.3]], 18, RED); for (const q of [0.012, 0.288]) B.hoop(0, q, 0, 0.255, 0.014, 0xf0ece0, 18, 5); B.disc(0, 0.302, 0, 0.243, SK, null, 18); B.pop();
  B.push(0.06, 0.25, 0.706); { const n = 14, P = (i) => { const a = i / n * PI * 2, w = Math.sin(a) * 0.1, h = -Math.cos(a); return [w * (h > 0 ? 1 - h * h * 0.75 : 1), h > 0 ? h * 0.15 : h * 0.1, 0]; }; for (let i = 0; i < n; i++) B.tri([0, 0, 0], P(i), P(i + 1), 0x24508a); } B.patch(-0.045, -0.025, -0.05, 0.01, 0.002, 0x9ccbe0); B.pop();
  for (const k of [-1, 1]) B.rod([0.06 + k * 0.22, 0.16, 0.62], [0.06 + k * 0.32, 0, 0.7], 0.009, HO, 4);
  drum(-0.17, 0.44, 0.3, 0.135, 0.1, 0.1); leg(-0.17, 0.42, 0.3, 0.14); drum(0.06, 0.6, 0.46, 0.11, 0.12, -0.32); B.rod([0.06, 0.5, 0.52], [0.06, 0.62, 0.5], 0.012, HO, 5); drum(-0.45, 0.24, 0.16, 0.15, 0.27); for (let k = 0; k < 3; k++) { const a = k * 2.1; B.rod([-0.45 + Math.cos(a) * 0.155, 0.36, 0.16 + Math.sin(a) * 0.155], [-0.45 + Math.cos(a) * 0.165, 0, 0.16 + Math.sin(a) * 0.165], 0.008, HO, 4); }
  cym(0.36, 0.64, 0.28, 0.135, 0, 0); B.push(0.36, 0.665, 0.28).lathe([[0, 0.03], [0.03, 0.02], [0.135, 0]].reverse(), 16, 0xeab84a).pop(); cym(0.42, 0.98, 0.56, 0.17, -0.25, 0.12); cym(-0.4, 0.86, 0.52, 0.185, -0.22, -0.1);
  /* his seat */
  B.rod([0, 0.1, -0.02], [0, 0.44, -0.02], 0.02, HO, 6); for (let k = 0; k < 3; k++) { const a = k * 2.094 + 0.5; B.rod([0, 0.18, -0.02], [Math.cos(a) * 0.19, 0, Math.sin(a) * 0.19 - 0.02], 0.011, HO, 5); } B.push(0, 0, -0.02).lathe([[0.13, 0.43], [0.165, 0.44], [0.17, 0.475], [0.15, 0.5], [0, 0.505]], 14, 0x24222c).pop();
}
const stick = (B) => B.as(PLAIN).push(0, 0, 0, Q).lathe([[0, -0.08], [0.011, -0.075], [0.011, 0.2], [0.006, 0.275], [0.011, 0.285], [0.009, 0.3], [0, 0.302]], 6, 0xe8c088).pop();
/* an electric one, drawn as the guitar on the stool is: the neck to +x. `n` is how long it is, and a bass is the long one */
function electric(col, plate, n) { return (B) => {
  const body = [[-0.2, 0.0], [-0.21, 0.09], [-0.15, 0.14], [-0.06, 0.12], [0.02, 0.115], [0.12, 0.165], [0.17, 0.14], [0.12, 0.08], [0.1, 0.03], [0.12, -0.05], [0.15, -0.12], [0.09, -0.135], [0.0, -0.105], [-0.08, -0.125], [-0.16, -0.13], [-0.21, -0.07]];
  B.as(PLAIN).sawn(body, -0.02, 0.028, col, { side: 0x2a1a14, back: true }); B.sawn([[-0.1, -0.09], [-0.09, 0.05], [0.02, 0.07], [0.09, 0.06], [0.07, -0.02], [0.05, -0.09]], 0.028, 0.031, plate);
  for (const x of [-0.06, 0.02]) B.bx(x - 0.016, x + 0.016, -0.04, 0.04, 0.03, 0.04, 0x16141a, { r: 0.003 }); B.bx(-0.15, -0.115, -0.045, 0.045, 0.028, 0.044, 0xd8dce0, { r: 0.003 }); for (const [x, y] of [[-0.02, -0.075], [-0.07, -0.1]]) B.push(x, y, 0.03, Q).lathe([[0.013, 0], [0.011, 0.014], [0, 0.015]], 7, 0xf0ece0).pop();
  B.as(WOOD).bx(0.06, n, -0.021, 0.021, 0.026, 0.044, 0xd8a868, { r: 0.005, t: {} }); B.as(PLAIN).patch(0.08, n, -0.019, 0.019, 0.0445, 0x3a2014); B.sawn([[n - 0.01, -0.022], [n + 0.1, -0.05], [n + 0.13, -0.02], [n + 0.12, 0.03], [n - 0.01, 0.022]], 0.012, 0.036, col, { back: true });
  for (let i = 0; i < 9; i++) { const x = 0.12 + (n - 0.12) * (1 - Math.pow(0.86, i)) * 1.3; if (x < n) B.patch(x, x + 0.004, -0.019, 0.019, 0.0455, 0xe8d8a8); } const S = n > 0.62 ? 4 : 6; for (let i = 0; i < S; i++) { const y = -0.013 + i * 0.026 / (S - 1); B.patch(-0.13, n, y - 0.001, y + 0.001, 0.047, 0xf4f0e4); }
  for (let i = 0; i < 4; i++) B.bx(n + 0.012 + i * 0.026, n + 0.026 + i * 0.026, 0.03, 0.055, 0.016, 0.03, 0xe8e4da, { r: 0.002 });
  /* the strap: over the shoulder on the neck side, down the back and round to the tail. Worked out on the body it hangs on (`slung`), and brought to where the wood is */
  const o = new THREE.Object3D(); slung(o, n > 0.62); o.updateMatrix(); const M = o.matrix.clone().invert(), at3 = ([x, y, z]) => { const q = new THREE.Vector3(x * U, y * U, z * U).applyMatrix4(M); return [q.x, q.y, q.z]; };
  B.tube([[0.16, 0.13, 0.0], ...[[7, 19, 10.5], [7, 25, 6.5], [6, 26.5, 0], [3, 21, -8.5], [-5, 13, -10.5], [-13, 6, -4], [-14.5, 4, 5]].map(at3), [-0.2, 0.02, 0]], 0.013, 0xf0ece0, 4);
}; }
const bassG = electric(0xf0c040, 0x2a1a14, 0.74), leadG = electric(0x2ab0b8, 0xf4ecd8, 0.56);
function stool(B) {
  B.as(WOOD); for (let k = 0; k < 4; k++) { const a = Q / 2 + k * Q, u = Math.cos(a), v = Math.sin(a); B.rod([u * 0.19, 0, v * 0.19], [u * 0.12, 0.47, v * 0.12], 0.016, 0x7a4a2a, 6); }
  B.hoop(0, 0.16, 0, 0.165, 0.011, 0xb8925a, 14, 4); B.lathe([[0.1, 0.45], [0.185, 0.46], [0.19, 0.485], [0.17, 0.5], [0, 0.5]], 16, 0x9a5f36);
}
/* the light: a warm pool on the boards and the beam it comes down. Added over the picture, so it costs no lamp */
function beam(top, r) {
  const P = [], C = [], n = 28, v = (x, y, z, k) => { P.push(x, y, z); C.push(k, k, k); };
  for (let i = 0; i < n; i++) { const a = i / n * PI * 2, b = (i + 1) / n * PI * 2, p = (t, q) => [Math.cos(t) * q, Math.sin(t) * q];
    const [ax, az] = p(a, r * 0.6), [bx, bz] = p(b, r * 0.6), [cx, cz] = p(a, r), [dx, dz] = p(b, r);
    v(0, 0, 0, 0.15); v(bx, 0, bz, 0.13); v(ax, 0, az, 0.13); v(ax, 0, az, 0.13); v(bx, 0, bz, 0.13); v(cx, 0, cz, 0); v(bx, 0, bz, 0.13); v(dx, 0, dz, 0); v(cx, 0, cz, 0);
    const [ex, ez] = p(a, r * 0.8), [fx, fz] = p(b, r * 0.8); v(...(top || [0, 0, 0]), 0.075); v(ex, 0, ez, 0); v(fx, 0, fz, 0); }
  const g = new THREE.BufferGeometry(); if (!top) { const keep = (a) => a.filter((_, i) => i % (12 * 3) < 9 * 3); P.splice(0, P.length, ...keep(P)); C.splice(0, C.length, ...keep(C)); } g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, side: THREE.DoubleSide })); m.renderOrder = 3; return m;
}

/* ---------------------------------------------------------------- how a body plays. Each is given the skeleton (people.js `rig`) once its everyday
   pose is set. It may give back a face: eyes 0 open 1 heavy 2 shut 3 happy, mouth 0 to 5, lift */
const keysN = new THREE.Object3D(), axe = new THREE.Object3D(), here = new THREE.Object3D(), tips = [[0, 0, 0], [0, 0, 0]],   // `here` is the boards where somebody stands, facing as they face. `tips` is where the two sticks land, on it
  HAPPY = { eyes: 3, mouth: 1, lift: 0.7 }, LOST = { eyes: 2, mouth: 0, lift: 0.4 }, CALM = { eyes: 0, mouth: 1, lift: 0.3 }, OH = { eyes: 0, mouth: 2, lift: 0.8 }, HOWL = { eyes: 2, mouth: 2, lift: 1 };
const mix = (a, b, k) => a + (b - a) * k, wave = (x) => Math.abs(Math.cos(x * PI));   // 1 on the beat, 0 between two
/* knees that give, feet that stay */
function give(R, a) { R.hips.position.y -= 25 * U * (1 - Math.cos(a)); for (const S of [R.L, R.Rt]) { S.thigh.rotation.x = -a; S.knee.rotation.x = 2 * a; S.ankle.rotation.x = -a; } }
/* the microphone, from held low (0) to the mouth (1), with a hand round it */
function atMouth(R, k) {
  if (axe.parent !== R.chest) R.chest.add(axe); axe.scale.setScalar(1); axe.position.set(mix(9, 2.6, k) * U, mix(12, 27.6, k) * U, mix(14, 18.5, k) * U); axe.rotation.set(mix(0.5, -0.8, k), 0, mix(-0.3, 0.3, k)); R.reach(R.Rt, axe, 0, -0.06 / U, 0.012 / U, 1);
}
/* an electric one, standing: across the body on its strap */
function slung(o, long) { o.scale.setScalar(1); o.position.set(-4.5 * U, (long ? 3 : 5) * U, 11.5 * U); o.rotation.set(-0.12, 0.12, long ? 0.5 : 0.34); }
function sling(R, long) { if (axe.parent !== R.chest) R.chest.add(axe); slung(axe, long); R.root.updateMatrixWorld(true); }
/* where on the drums each hand goes on an eighth, on `here`. The hats every time, the snare on two and four, a cymbal to open eight bars and round the toms to close them */
const HAT = [0.31, 0.69, 0.22], SNARE = [-0.16, 0.56, 0.3], CRASH = [0.38, 1.02, 0.46], TOM = [0.07, 0.73, 0.4], FLOOR = [-0.42, 0.53, 0.2];
const rightAt = (i) => { const b = (i >> 3) % 16, n = i & 7; return !(b & 7) && !n ? CRASH : (b & 7) === 7 && n > 3 ? (n < 6 ? TOM : SNARE) : HAT; }, leftAt = (i) => { const b = (i >> 3) % 16, n = i & 7; return (b & 7) === 7 && n > 5 ? FLOOR : SNARE; };
const POSE = {
  /* AT THE KEYS. The left hand strides, bass then chord, and the right plays the line: over the note it plays, down as it sounds */
  piano(R, t, o) {
    const T = TUNES.piano, q = at(T, o.beat), low = T.bass[q.bar], up = (f) => Math.max(0, Math.sin(Math.min(1, f) * PI)) * 0.05, line = T.lines[q.bar], sway = Math.sin(o.beat * T.bpm / 60 * Q);
    R.spine.rotation.x = 0.2 + Math.abs(sway) * 0.03; R.spine.rotation.z = sway * 0.05; R.chest.rotation.y = 0;
    let n = q.n; while (n > 0 && line[n] === '.') n--; const d = line[n] === '.' ? 4 : +line[n], next = line.slice(q.n + 1).split('').find(c => c !== '.'), to = next == null ? d : d + (+next - d) * ease((q.f - 0.5) * 2) * (line[q.n + 1] !== '.' ? 1 : 0);
    const hit = line[q.n] !== '.' ? 1 - ease(q.f * 3) : 0, bass = (q.n >> 1) % 2 === 0, half = ((q.n & 1) + q.f) / 2, slide = ease((half - 0.6) / 0.4), lx = bass ? -0.46 + low * 0.012 + slide * 0.2 : -0.26 + low * 0.012 - slide * 0.2;
    keysN.updateMatrixWorld(true);
    R.reach(R.Rt, keysN, lx / U, (0.795 + up(half < 0.5 ? 0 : (half - 0.5) * 2) - (half < 0.25 ? 0.012 : 0)) / U, 0.035 / U, 1);
    R.reach(R.L, keysN, (0.08 + to * 0.045) / U, (0.81 + (hit ? -0.022 * hit : 0) + up((q.f - 0.6) / 0.4) * 0.5) / U, 0.035 / U, 1);
    /* eyes on the keys, then a look round at the room every few bars */
    const c = (o.beat * 0.055) % 1, back = c > 0.8 ? Math.sin((c - 0.8) / 0.2 * PI) : 0; R.head.rotation.x = 0.24 - back * 0.26 + Math.abs(sway) * 0.05; R.head.rotation.y = -(to - 4) * 0.05 + back * 1.15; R.head.rotation.z = sway * 0.07;
    return back > 0.3 ? HAPPY : o.talent > 6 && c > 0.35 && c < 0.55 ? LOST : CALM;
  },
  /* ONE GUITAR on a stool: the far hand walks the neck, a chord a bar, and the near one strums */
  guitar(R, t, o) {
    const T = TUNES.guitar, q = at(T, o.beat), sway = Math.sin(o.beat * T.bpm / 60 * Q), FRET = [0.3, 0.42, 0.36, 0.25][q.bar % 4], WAS = [0.3, 0.42, 0.36, 0.25][(q.bar + 7) % 4], fx = q.n === 0 ? WAS + (FRET - WAS) * ease(q.f * 1.6) : FRET;
    hold(R, 1); R.spine.rotation.x = 0.1; R.spine.rotation.z = sway * 0.045;
    /* one foot up on the rung, the other keeps time */
    R.L.thigh.rotation.x = -1.3; R.L.knee.rotation.x = 1.0; R.Rt.ankle.rotation.x = 0.1 - Math.max(0, sway) * 0.35;
    const s = STRUM[q.n], down = s === 'D' ? 1 : s === 'U' ? -1 : 0, y = down ? down * 0.085 * Math.cos(Math.min(1, q.f * 1.4) * PI) : (STRUM[(q.n + 1) % 8] === 'U' ? -0.085 : 0.085);
    R.reach(R.L, axe, 0.02 / U, y / U, 0.075 / U, 1); R.reach(R.Rt, axe, fx / U, -0.03 / U, 0.05 / U, 1);
    const c = (o.beat * 0.06) % 1; R.head.rotation.x = -0.2 + Math.abs(sway) * 0.05 - (c > 0.6 ? 0.12 : 0); R.head.rotation.y = c < 0.3 ? 0.5 : Math.sin(o.beat * 0.4) * 0.35; R.head.rotation.z = sway * 0.08;
    return c < 0.3 ? CALM : c > 0.6 && o.talent > 5 ? LOST : HAPPY;
  },
  /* AT THE DECKS: a hand on a record and a hand on the faders, knees going. One arm goes up when the beat comes back, and in the bar it stops he listens to
     one side of his headphones and counts it in */
  dj(R, t, o) {
    const T = TUNES.dj, q = at(T, o.beat), b = o.beat * T.bpm / 60, p = wave(b), out = stopped(q.bar), up = q.bar > 7 && q.bar < 12, look = Math.sin(o.beat * 0.45);
    phonesOn(R); give(R, 0.12 + (out ? 0 : p * 0.2)); R.spine.rotation.x = 0.16 + p * 0.05; R.spine.rotation.z = Math.sin(b * Q) * 0.05; R.neck.rotation.x = out ? 0 : p * 0.14; R.head.rotation.y = up || out ? 0.15 : look * 0.5; R.head.rotation.x = up ? -0.3 : look > -0.3 ? -0.2 : 0.08;
    if (out) { R.reach(R.Rt, R.head, 14, 10, 3, 1); R.reach(R.L, R.chest, -11, 35 + (q.n >> 2) * 2, 7, 1); }
    else { const k = (b * 0.5) % 1, scr = q.bar % 4 === 3 ? Math.sin(b * PI * 4) : Math.sin(b * PI) * 0.3; R.reach(R.Rt, here, (k < 0.5 ? 0.08 : 0.3) / U, 0.96 / U, 0.36 / U, 1); if (up) R.reach(R.L, R.chest, -12, 33 + p * 5, 6, 1); else R.reach(R.L, here, (-0.32 + scr * 0.05) / U, 0.94 / U, (0.36 + scr * 0.05) / U, 1); }
    return up ? { eyes: 3, mouth: 2, lift: 1, hold: 2 } : out ? { eyes: 0, mouth: 1, lift: 0.9, hold: 2 } : look > 0.2 ? HAPPY : CALM;
  },
  /* THE COMIC: talks with her free hand, leans in for the breath before the end of it, throws the arm out on the end, and lets them laugh */
  comic(R, t, o) {
    const j = joke(o.beat, o.set), talk = j.at < 0, punch = j.at > -1.1 && j.at < 0.5, e = talk ? 1 : 1 - ease(j.at / 0.4) + ease((j.at - j.laugh + 0.5) / 0.5);
    R.spine.rotation.x = j.hush ? 0.2 : punch ? -0.08 : 0.05; atMouth(R, Math.min(1, Math.max(0, e)));
    if (o.moving) return talk ? OH : HAPPY;
    if (punch) R.reach(R.L, R.chest, -20, 19, 13, 1); else if (j.hush) R.reach(R.L, R.chest, -4, 21, 15, 1);
    else if (talk) R.reach(R.L, R.chest, -9 - Math.sin(t * 2.3) * 5, 13 + Math.sin(t * 3.1) * 5, 15, 1);
    else { R.reach(R.L, R.chest, -13, 1, 3, ease(j.at * 2 - 1)); R.neck.rotation.x = -Math.abs(Math.sin(j.at * 9)) * 0.08; }   // a hand on her hip, and pleased with that one
    R.head.rotation.y = j.hush ? 0 : Math.sin(o.beat * 0.7) * 0.6; R.head.rotation.x = j.hush ? 0.05 : -0.16;
    return talk ? (j.hush ? { eyes: 0, mouth: 0, lift: 1 } : Math.sin(t * 13) > -0.2 ? OH : CALM) : HAPPY;
  },
  /* THE BAND. The drums: both hands come from the same bar you hear */
  drums(R, t, o) {
    const T = TUNES.band, q = at(T, o.beat), i = q.i, f = q.f, p = wave(o.beat * T.bpm / 60);
    const go = (S, k, spot, c) => { const a = spot(i), b = spot(i + 1), e = ease(f * 1.4), h = Math.sin(c * PI) * 0.17; const x = mix(a[0], b[0], e), y = mix(a[1], b[1], e) + h, z = mix(a[2], b[2], e); tips[k] = [x, y, z]; R.reach(S, here, x * 0.86 / U, (y + 0.05 + h * 0.25) / U, Math.max(0.17, z - 0.17) / U, 1); };
    R.spine.rotation.x = 0.14 + p * 0.03; R.spine.rotation.z = Math.sin(o.beat * T.bpm / 60 * Q) * 0.05; for (const S of [R.L, R.Rt]) S.hip.rotation.y = S.s * 0.45; R.L.ankle.rotation.x = 0.1 + p * 0.25;
    const fill = (q.bar & 7) === 7 && q.n > 3; go(R.Rt, 1, rightAt, f); go(R.L, 0, leftAt, fill ? (f + 0.5) % 1 : (((q.n + 2) & 3) + f) / 4);
    R.neck.rotation.x = p * 0.14; R.head.rotation.x = -0.22; R.head.rotation.y = fill ? -0.4 : Math.sin(o.beat * 0.5) * 0.4; return fill || q.bar % 8 === 0 ? { eyes: 3, mouth: 2, lift: 1, hold: 1 } : { eyes: q.bar % 4 === 2 ? 2 : 0, mouth: 1, lift: 0.5, hold: 1 };
  },
  bass(R, t, o) { return pick(R, o, true); },
  lead(R, t, o) { return pick(R, o, false); },
  /* the singer: nobody sings words, but it is an oh, and she means it */
  sing(R, t, o) {
    const T = TUNES.band, q = at(T, o.beat), b = o.beat * T.bpm / 60, p = wave(b), line = T.lines[q.bar]; let n = q.n; while (n > 0 && line[n] === '.') n--; const on = line[n] !== '.' && q.n - n < 3, big = q.bar > 7, rest = q.bar === 15;
    give(R, 0.05 + p * (big ? 0.16 : 0.09)); R.spine.rotation.z = Math.sin(b * Q) * 0.09; R.spine.rotation.x = big && on ? -0.1 : 0.03; atMouth(R, rest ? 0 : 1);
    if (rest) R.reach(R.L, R.chest, -9, 34 + p * 3, 7, 1); else if (big) R.reach(R.L, R.chest, -18, 24 + p * 3, 9, 1); else R.reach(R.L, R.chest, -11 - Math.sin(b * Q) * 3, 12 + p * 3, 13, 1);
    R.head.rotation.y = Math.sin(o.beat * 0.6) * 0.35; R.head.rotation.x = -0.08 - (big && on ? 0.14 : 0); return on ? (big ? HOWL : OH) : HAPPY;
  },
  /* between sets: a pianist turns round on the stool, hands in their lap. A guitarist sees to a string */
  rest(R, t, o) {
    if (o.kind === 'dj') { phonesOn(R); const p = wave(t * 0.9); R.neck.rotation.x = p * 0.1; R.reach(R.L, here, -0.2 / U, 0.9 / U, 0.28 / U, 1); R.reach(R.Rt, here, 0.24 / U, 0.92 / U, 0.34 / U, 1); R.head.rotation.x = 0.16; return CALM; }
    if (o.kind === 'comic' || o.kind === 'sing') { atMouth(R, 0); R.head.rotation.y = Math.sin(t * 0.5) * 0.5; return CALM; }
    if (o.kind === 'bass' || o.kind === 'lead') { sling(R, o.kind === 'bass'); R.reach(R.Rt, axe, (0.66 + (o.kind === 'bass' ? 0.12 : 0)) / U, (0.05 + Math.sin(t * 2.2) * 0.012) / U, 0.02 / U, 1); R.reach(R.L, axe, 0, 0.03 / U, 0.08 / U, 1); R.head.rotation.y = 0.45; R.head.rotation.x = 0.06; return CALM; }
    if (o.kind === 'drums') { for (const [S, k] of [[R.L, 0], [R.Rt, 1]]) { S.hip.rotation.y = S.s * 0.45; tips[k] = [S.s * 0.1, 0.66, 0.44]; R.reach(S, here, S.s * 0.17 / U, 0.62 / U, 0.2 / U, 1); } R.head.rotation.y = Math.sin(t * 0.45) * 0.5; return { ...CALM, hold: 1 }; }
    if (o.kind === 'piano') { R.spine.rotation.x = 0.05; for (const S of [R.L, R.Rt]) { S.up.rotation.x = -0.42; S.el.rotation.x = -0.95; S.el.rotation.y = -S.s * 0.5; } R.head.rotation.y = 0.35 + Math.sin(t * 0.5) * 0.45; R.head.rotation.x = -0.18; return CALM; }
    hold(R, 1); R.L.thigh.rotation.x = -1.3; R.L.knee.rotation.x = 1; const k = Math.sin(t * 2.2); R.reach(R.Rt, axe, 0.62 / U, (0.05 + k * 0.012) / U, 0.03 / U, 1); R.reach(R.L, axe, 0.03 / U, (Math.sin(t * 1.1) > 0.6 ? -0.05 : 0.03) / U, 0.08 / U, 1); R.head.rotation.y = 0.5; R.head.rotation.x = -0.06; return CALM;
  },
  /* up, a hand to the heart, and down. Then a wave */
  bow(R, t, o) {
    if (o.kind === 'drums') { const u = ease(o.k / 0.12) * ease((1 - o.k) / 0.12), q = Math.sin(t * 9) * 0.05; for (const [S, k] of [[R.L, 0], [R.Rt, 1]]) { S.hip.rotation.y = S.s * 0.45; const x = S.s * (0.2 + 0.1 * u), y = 0.62 + 0.75 * u, z = 0.2; R.reach(S, here, x / U, y / U, z / U, 1); tips[k] = [x - S.s * (0.2 * u + q), y + 0.3 * u, z + 0.25 * (1 - u)]; } return { ...HAPPY, hold: 1 }; }
    if (o.kind === 'bass' || o.kind === 'lead') { const e = Math.sin(ease(o.k / 0.55) * PI) * (o.k < 0.55 ? 1 : 0), u = ease((o.k - 0.55) / 0.08) * ease((1 - o.k) / 0.08); sling(R, o.kind === 'bass'); R.spine.rotation.x = e * 0.6; R.reach(R.Rt, axe, 0.34 / U, -0.03 / U, 0.05 / U, 1); if (u > 0) R.reach(R.L, R.chest, -12 + Math.sin(t * 8) * 3, 33, 7, u); return HAPPY; }
    if (o.kind === 'dj') { phonesOn(R); const u = ease(o.k / 0.1) * ease((1 - o.k) / 0.1), q = Math.sin(t * 7) * 3; R.reach(R.L, R.chest, -12 + q, 34, 6, u); R.reach(R.Rt, R.chest, 12 + q, 34, 6, u); return { ...HAPPY, hold: 2 }; }
    const k = o.k, hasMic = o.kind === 'comic' || o.kind === 'sing', e = Math.sin(ease(k / 0.55) * PI) * (k < 0.55 ? 1 : 0); if (o.kind === 'guitar') hold(R, 0);
    if (hasMic) atMouth(R, 0);
    R.spine.rotation.x = e * 0.8; R.head.rotation.x = e * 0.35 - (k > 0.55 ? 0.25 : 0); R.head.rotation.y = k > 0.55 ? Math.sin(k * 14) * 0.4 : 0;
    if (k < 0.55) R.reach(R.L, R.chest, 1, 13, 9, ease(k / 0.12)); else { const w = ease((k - 0.55) / 0.08) * ease((1 - k) / 0.08), q = Math.sin(t * 8); R.L.up.rotation.x = -2.5 * w; R.L.up.rotation.z = -(0.3 + q * 0.18) * w; R.L.el.rotation.x = -0.35 * w; R.L.el.rotation.z = -q * 0.25 * w; }
    return HAPPY;
  },
  /* the guitar goes on their back to walk */
  walk(R, t, o) {
    if (o.kind === 'guitar' || o.kind === 'bass' || o.kind === 'lead') hold(R, -1); else if (o.kind === 'dj') phonesOn(R);
    else if (o.kind === 'comic' || o.kind === 'sing') { if (axe.parent !== R.Rt.el) R.Rt.el.add(axe); axe.scale.setScalar(1); axe.position.set(0, -12.5 * U, 1.5 * U); axe.rotation.set(1.5, 0, 0); return { ...CALM, hold: 1 }; }
    else if (o.kind === 'drums') return { ...CALM, hold: 1 };
    return CALM;
  },
  /* THE ROOM: heads turned to whoever plays, a sway in time, then their hands. A weak act gets a few polite claps, and nobody ever boos */
  room(R, t, o) {
    if (o.laugh > 0.2) return null;   // people.js has them laughing already
    R.head.rotation.y = o.to; R.head.rotation.x = -0.02; if (o.seated) R.spine.rotation.y += o.to * 0.22;
    if (o.clap > 0) { const f = o.keen ? 26 : 15, open = Math.abs(Math.sin(t * f * 0.5)) * (o.keen ? 5 : 3), y = o.keen ? 21 : 16, e = Math.min(1, o.clap); R.reach(R.L, R.chest, -0.6 - open, y, 13, e); R.reach(R.Rt, R.chest, 0.6 + open, y, 13, e); R.L.palm.rotation.y = 1.3; R.Rt.palm.rotation.y = -1.3; return o.keen ? { eyes: 3, mouth: 2, lift: 1, hold: 2 } : { eyes: 0, mouth: 1, lift: 0.4, hold: 2 }; }
    /* the DJ and the band: heads go on the beat, and a few get an arm up or clap along */
    if (o.nod) { const p = wave(o.beat / Q); R.neck.rotation.x += p * 0.14 * o.mind;
      if (o.up === 1) { R.reach(R.L, R.chest, -10, 29 + p * 5, 9, 1); return { eyes: 3, mouth: 2, lift: 1, hold: 2 }; }
      if (o.up === 2) { const open = Math.abs(Math.cos(o.beat)) * 5; R.reach(R.L, R.chest, -0.6 - open, 23, 13, 1); R.reach(R.Rt, R.chest, 0.6 + open, 23, 13, 1); R.L.palm.rotation.y = 1.3; R.Rt.palm.rotation.y = -1.3; return { eyes: 3, mouth: 1, lift: 0.8, hold: 2 }; } }
    const s = Math.sin(o.beat); R.spine.rotation.z += s * 0.07 * o.mind; R.head.rotation.z += s * 0.12 * o.mind; if (o.seated) R.Rt.ankle.rotation.x += Math.max(0, s) * 0.3; return { eyes: o.mind > 0.8 && o.dreamy ? 2 : 0, mouth: 1, lift: 0.5 };
  },
};
/* bass and lead stand and play: the near hand picks, the far one goes where the chord is */
function pick(R, o, long) {
  const T = TUNES.band, q = at(T, o.beat), b = o.beat * T.bpm / 60, p = wave(b), big = q.bar > 7, FR = { 0: 0.62, 5: 0.86, 7: 0.74, 9: 0.5 }, far = long ? 0.72 : 0.54, fx = far * mix(FR[T.bass[(q.bar + 15) % 16]], FR[T.bass[q.bar]], q.n ? 1 : ease(q.f * 1.6));
  give(R, 0.08 + p * (big ? 0.18 : 0.09)); R.spine.rotation.z = Math.sin(b * Q + (long ? PI : 0)) * 0.08; R.spine.rotation.x = long ? -0.06 : 0.06 + (big ? 0.08 : 0); sling(R, long);
  const y = long ? 0.02 * Math.cos(q.f * PI * 2) : 0.075 * Math.cos((q.n & 1 ? 1 + q.f : q.f) * PI); R.reach(R.L, axe, 0, y / U, 0.075 / U, 1); R.reach(R.Rt, axe, fx / U, -0.03 / U, 0.05 / U, 1);
  R.neck.rotation.x = p * 0.16; const c = (o.beat * 0.07 + (long ? 0.5 : 0)) % 1; R.head.rotation.y = c < 0.35 ? 0.5 : Math.sin(o.beat * 0.4) * 0.3; R.head.rotation.x = c < 0.35 ? -0.08 : -0.24; return big ? HAPPY : c > 0.7 ? LOST : CALM;
}
function phonesOn(R) { if (axe.parent !== R.head) R.head.add(axe); axe.scale.setScalar(1); axe.position.set(0, 0, 0); axe.rotation.set(0, 0, 0); }
/* the guitar against the body: 1 to play it, 0 held standing up, -1 on the back */
function hold(R, how) {
  if (axe.parent !== R.chest) R.chest.add(axe);
  axe.scale.setScalar(1); if (how < 0) { axe.position.set(1 * U, 12 * U, -11 * U); axe.rotation.set(0, PI, 1.0); } else { axe.position.set(-4 * U, (how ? 6 : 8) * U, 12 * U); axe.rotation.set(-0.16, 0.1, how ? 0.36 : 0.5); }
  R.root.updateMatrixWorld(true); if (how === 0) R.reach(R.Rt, axe, 0.3 / U, -0.03 / U, 0.05 / U, 1);
}

/* ---------------------------------------------------------------- who stands where on the boards. `at` is from the middle of the stage, x to the right and z to the
   front of it, `yaw` how far they turn to the room, `way` the spots they pass on their way up */
const CAST = {
  dj: [{ part: 'dj', at: [-0.2, -0.36], yaw: 0.42, tool: phones, way: [[-0.72, 0.3]] }],
  comic: [{ part: 'comic', at: [0.5, 0.22], yaw: 0.72, tool: mic }],
  band: [{ part: 'drums', who: 'drums', at: [-0.24, -0.6], yaw: 0.5, sit: 0.5, way: [[0.46, 0.3], [0.32, -0.66]] }, { part: 'bass', who: 'bass', at: [-0.8, 0.24], yaw: 0.85, tool: bassG }, { part: 'lead', who: 'lead', at: [0.82, 0.0], yaw: 0.5, tool: leadG }, { part: 'sing', at: [0.16, 0.76], yaw: 0.7, tool: mic }],
};
/* what stands there all night, and the light: how wide, and what colour it is in a set */
const SET = { guitar: stool, dj: desk, comic: barStool, band: kit }, STAND = { comic: [0.6, -0.12], band: [-0.24, -0.6], dj: [-0.2, -0.36] }, WARM = [1, 0.74, 0.4];
const GLOW = { dj: [[0.25, 1, 0.95], [1, 0.3, 0.75], [0.5, 0.4, 1], [1, 0.7, 0.3]], comic: [[1, 0.92, 0.74]], band: [[1, 0.6, 0.3], [1, 0.42, 0.3]] };

/* ---------------------------------------------------------------- tonight's show. `world` is the room's own group, `put` stands a figure in it */
export function createShow(cfg, world) {
  const A = cfg.acts, mat = painted({ roughness: 0.6 }), mk = (f) => { const B = new Prop(700); f(B); const m = B.mesh(mat); m.visible = false; m.matrixAutoUpdate = false; m.frustumCulled = false; world.add(m); return m; };
  let night = null, plan = null, light = null, lit = 0, set = -1, set0 = 0, clapAt = -99, now = { what: 'gone' }, heard = -1, clapped = -1, full = 0;
  /* each thing is made once, the first time it is wanted. `up` is what is out this frame */
  const made = new Map(), up = [], piece = (name, f) => { let m = made.get(name); if (!m) made.set(name, m = mk(f)); m.visible = true; m.matrixWorldNeedsUpdate = true; up.push(m); return m; }, hold3 = new THREE.Vector3(), tip3 = new THREE.Vector3(), upY = new THREE.Vector3(0, 1, 0), one = new THREE.Vector3(1, 1, 1), look4 = new THREE.Matrix4(), spin = new THREE.Quaternion();
  /* where they go, worked out once a night, and again if the room changes */
  function lay(S, ctx) {
    const EV = S.event && cfg.events[S.event], host = EV && EV.host, id = S.show ? S.show.id : host ? 'ellie' : null; if (!id) return null;
    const map = ctx.map, kind = host ? 'host' : A.who[id].kind, it = !host && S.layout.items.find(o => o.id === A.kinds[kind].place); if (!host && !it) return null;
    const c = it && placeOf(map, cfg.items[it.id], it), wide = c && c.cw >= c.cd, stage = !host && kind !== 'piano', cast = []; let spot, side, turn = 0;
    if (host) { spot = side = [4.4, 12.4]; } else if (kind === 'piano') { turn = wide ? 0 : Q; const off = (x, z) => [c.cx + (x * Math.cos(turn) + z * Math.sin(turn)) * K, c.cy - (z * Math.cos(turn) - x * Math.sin(turn)) * K]; spot = off(0.06, 0.31); side = off(0.42, 0.85); keysN.position.set(W(c.cx), 0, Zof(c.cy)); keysN.rotation.y = turn; } else { spot = [c.cx, c.cy + 0.02]; side = [c.cx - 0.1, c.cy - 0.42]; }
    const front = stage ? [c.cx, c.y0 - 0.35] : side, road = [map.door, ...route(map, map.door[0], map.door[1], front[0], front[1])], on = ([x, z]) => [c.cx + x * K, c.cy - z * K];
    for (const M of CAST[kind] || [{ part: kind }]) {
      const own = M.at ? on(M.at) : spot, last = M.at ? own : side, path = road.concat(stage ? (M.way || []).map(on).concat([last]) : []), legs = []; let len = 0, step = 0;
      for (let i = 1; i < path.length; i++) { const d = Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]); if (d > 0.01) { legs.push([path[i - 1], path[i], d]); len += d; } if (i < road.length) step = len; }
      cast.push({ ...M, spot: own, side: last, legs, len, road: step, lag: cast.length * 0.85, face: M.yaw, look: M.who ? BAND[M.who] : LOOKS[id] });
    }
    const far = Math.max(...cast.map(M => M.len + M.lag));
    return { id, kind, host, stage, spot: CAST[kind] && cast.length > 1 ? [c.cx, c.cy] : cast[0].spot, turn, c, cast, len: cast[0].len, pace: Math.max(PACE, far / 34), deck: stage ? 0.356 : 0, sets: host ? [] : A.sets, talent: S.show ? S.show.talent : 5, end: (host ? 330 : A.sets[A.sets.length - 1][1]) + BOW + 1 };
  }
  const along = (M, d) => { for (const [a, b, l] of M.legs) { if (d <= l) return [a[0] + (b[0] - a[0]) * d / l, a[1] + (b[1] - a[1]) * d / l, Math.atan2(b[0] - a[0], a[1] - b[1])]; d -= l; } const b = M.side; return [b[0], b[1], 0]; };
  /* what one of them is doing at a minute of the night. A band comes in one behind the other */
  function when(P, M, m) {
    if (M.legs.length === 0) return { what: 'gone' };
    const come = (m - IN) * P.pace - M.lag, left = (m - P.end) * P.pace - M.lag; if (come < 0) return { what: 'gone' };
    if (come < M.len) return { what: 'walk', d: come, dir: 1 }; if (left >= 0) return left < M.len ? { what: 'walk', d: M.len - left, dir: -1 } : { what: 'gone' };
    for (let i = 0; i < P.sets.length; i++) { const [a, b] = P.sets[i]; if (m >= a && m < b) return { what: 'play', i }; if (m >= b && m < b + BOW) return { what: 'bow', i, k: (m - b) / BOW }; }
    return { what: 'rest' };
  }
  const on = () => now.what === 'play';
  /* the comic walks the boards: another spot for every joke, and there in the first second of it. The two are side by side as the room sees them, so she never shows it her back */
  function stroll(P, M, j) { const A0 = [0.5, 0.22], B0 = [0, 0.72], [a, b] = j.n & 1 ? [A0, B0] : [B0, A0], k = j.at < 0 ? Math.min(1, j.in / 1.3) : 1, x = mix(a[0], b[0], k), z = mix(a[1], b[1], k); return { x: P.c.cx + x * K, y: P.c.cy - z * K, going: k < 1, yaw: Math.atan2(b[0] - a[0], b[1] - a[1]) }; }
  function drawOne(P, M, st, t, put, key, member) {
    const [look, wear] = M.look || [], part = M.part, o = { ...wear, act: POSE.walk, kind: part, talent: P.talent, beat: t - set0, set: Math.max(0, set) }; let x, y, yaw, mode = 'stand', tool = M.tool;
    if (st.what === 'walk') { [x, y, yaw] = along(M, st.d); if (st.dir < 0) yaw += PI; mode = 'walk'; o.lift = P.deck * ease((st.d - M.road - 0.05) / 0.3); }   // up the step at the front
    else if (P.host) { [x, y] = M.spot; yaw = Q / 2; }
    else if (st.what === 'bow') { [x, y] = M.side; yaw = M.yaw != null ? M.yaw : P.turn; o.lift = P.deck; o.act = POSE.bow; o.k = st.k; if (M.sit) { mode = 'sit'; o.lift = P.deck + M.sit - 0.82; } }
    else { const go = st.what === 'play'; [x, y] = M.spot; o.act = go ? POSE[part] : POSE.rest;
      if (part === 'piano') { mode = 'sit'; yaw = P.turn + (go ? PI : 0); o.lift = -0.29; } else if (part === 'guitar') { mode = 'sit'; yaw = 0.6; o.lift = P.deck + 0.5 - 0.82; }
      else { yaw = M.yaw; o.lift = P.deck; if (M.sit) { mode = 'sit'; o.lift += M.sit - 0.82; } if (part === 'comic' && go) { const s = stroll(P, M, joke(t - set0, o.set)); x = s.x; y = s.y; if (s.going) { mode = 'walk'; yaw = s.yaw; o.moving = true; } } } }
    /* ELLIE HOSTS TRIVIA. She is one of the cast (cast.js), clipboard and microphone and all. Now and then she points somebody out */
    if (P.host) { if (member) member('ellie', 0, key, x, y, yaw, mode, t, 0, { pose: mode === 'stand' && (t / 21) % 1 > 0.8 ? 'point' : undefined }); return; }
    if (P.stage) { here.position.set(W(x), P.deck, Zof(y)); here.rotation.y = yaw; here.updateMatrixWorld(true); }
    const fr = put(key, x, y, yaw, mode, t, 0, look, o); if (part === 'guitar') tool = guitar;
    if (tool) { axe.updateWorldMatrix(true, false); piece(part + 'Tool', tool).matrix.copy(axe.matrixWorld); }
    /* the sticks: from the hand to where each lands. Walking, both hang from one hand */
    if (part === 'drums') for (const k of [0, 1]) { const w = st.what === 'walk'; hold3.copy(k || w ? fr.hand : fr.handL); if (w) { hold3.x += k * 0.02; tip3.copy(hold3); tip3.y -= 0.3; tip3.x += 0.04 * k; tip3.z += 0.06; } else here.localToWorld(tip3.set(...tips[k])); piece('stick' + k, stick).matrix.compose(hold3, spin.setFromRotationMatrix(look4.lookAt(tip3, hold3, upY)), one); }
  }
  return {
    /* `put` is render.js putFigure. `ready`: before the doors open their things are out already, unless the pub is seen from the street */
    draw(S, ctx, t, dt, put, ready, member) {
      const key = S.no + ':' + (S.show ? S.show.id : '') + (S.event || '') + JSON.stringify(S.layout.items.length) + ctx.map.w, open = S.phase === 'service' || S.phase === 'last' || S.phase === 'closing';
      if (key !== night) { night = key; plan = lay(S, ctx); set = -1; clapAt = -99; if (light) { world.remove(light); light.geometry.dispose(); light = null; } }
      const P = plan, m = P && open ? minutesIn(S, cfg) : -1; for (const q of up) q.visible = false; up.length = 0; full = S.patrons.length;
      now = P && open ? when(P, P.cast[P.cast.length - 1], m) : { what: 'gone' }; const first = P && open ? when(P, P.cast[0], m) : now;
      if (now.what === 'play' && set !== now.i) { set = now.i; set0 = t; heard = -1; } if (now.what === 'bow' && clapped !== night + now.i) { clapped = night + now.i; clapAt = t; }
      if (P && !P.host && !light) { const s = P.kind === 'piano' || P.kind === 'guitar' || P.kind === 'comic'; light = beam(P.stage ? [0, 2.2, -0.84] : null, P.stage ? 0.92 : 1.05); light.position.set(W(s && P.kind !== 'comic' ? P.spot[0] : P.c.cx), P.deck + 0.012, Zof(s && P.kind !== 'comic' ? P.spot[1] : P.c.cy)); world.add(light); }
      lit += ((on() || now.what === 'bow' ? 0.8 : now.what === 'rest' ? 0.35 : 0) - lit) * Math.min(1, dt * 2.5);
      if (light) { light.visible = lit > 0.02; let c = WARM, k = lit; const G = on() && GLOW[P.kind]; if (G) { const b = (t - set0) * TUNES[P.kind].bpm / 60, i = Math.floor(b / 4); c = G[i % G.length]; if (P.kind === 'dj') k *= 0.8 + 0.55 * Math.pow(1 - b % 1, 2); else if (P.kind === 'band') k *= 1 + 0.2 * Math.pow(1 - b % 1, 2); } light.material.color.setRGB(c[0] * k, c[1] * k, c[2] * k); }
      if (!P) return; if (SET[P.kind] && (open || ready && S.phase === 'open')) { const q = STAND[P.kind], turn = P.kind === 'comic' ? 0 : P.cast[0].yaw || 0, x = q ? W(P.c.cx) + q[0] : W(P.spot[0]), z = q ? Zof(P.c.cy) + q[1] : Zof(P.spot[1]); piece(P.kind + 'Set', SET[P.kind]).matrix.makeRotationY(turn).setPosition(x, P.deck, z); }
      if (!open) return; P.cast.forEach((M, i) => { const st = i === P.cast.length - 1 ? now : when(P, M, m); if (st.what !== 'gone') drawOne(P, M, st, t, put, 'act' + (i || ''), member); });
      if (first.what !== 'gone' && now.what === 'gone') now = first;
    },
    /* what a guest near enough does about it, or null. `gaze` turns a spot into a turn of the head */
    react(p, x, y, seated, t, gaze) {
      const P = plan; if (!P || P.host || !P.c) return null; const clap = t - clapAt, playing = on(); if (!playing && !(clap >= 0 && clap < 3.4)) return null;
      const near = Math.hypot(x - P.spot[0], y - P.spot[1]), T = TUNES[P.kind], loud = P.kind === 'dj' || P.kind === 'band'; if (near > (loud || P.kind === 'comic' ? 9 : 7.5)) return null;
      const care = ((p.id * 7919 + 31) % 100) / 100, some = 0.3 + P.talent * 0.06 - near * 0.02; if (care > some) return null;
      const late = care * 0.5, to = gaze(P.spot), was = { act: POSE.room, to, seated, sip: false, beat: (t - set0) * T.bpm / 60 * Q, mind: 0.4 + P.talent * 0.06, dreamy: P.talent > 6 && p.id % 3 === 0, keen: P.talent > 4, clap: playing ? 0 : Math.max(0, Math.min((clap - late) * 5, ((P.talent > 4 ? 3.4 : 2) - clap) * 5)) };
      if (!playing) return was;
      /* THE LAUGH goes back through the room in a wave, from the front tables: the laugh guests share with a neighbour (people.js). A small joke takes some, a big one takes them all */
      if (P.kind === 'comic') { const j = joke(t - set0, set), k = (j.at - near * 0.13 - care * 0.3) / (j.laugh * 0.75), in_ = k > 0 && k < 1 && care < j.big * (0.5 + P.talent * 0.06); return { ...was, mind: 0, dreamy: false, chat: to / 1.1, toast: 0, laugh: in_ ? Math.min(1, Math.sin(k * PI) * 1.6) : 0 }; }
      if (loud) { const bar = at(T, t - set0).bar, q = p.id % 5; was.nod = 1; was.dreamy = false; was.up = !was.keen ? 0 : P.kind === 'dj' ? (bar > 7 && bar < 12 && q < 3 || q === 0 && bar < 4 ? 1 : 0) : bar > 7 && q < 2 ? 2 : bar > 11 && q === 2 ? 1 : 0; }
      return was;
    },
    /* the music, a little ahead of the drawing, on the sound card's own clock. `band` is sound.js's bench */
    hear(sound, t) {
      const P = plan; if (!P || P.host) return; const T = TUNES[P.kind];
      if (clapped !== null && clapAt === t) sound.band((ac, out, tone, burst) => { const strong = P.talent > 4, n = strong ? 70 : 16; for (let i = 0; i < n; i++) burst(ac.currentTime + 0.1 + Math.pow((i * 0.618) % 1, 1.3) * (strong ? 3 : 1.7), 0.035, 900 + (i * 137) % 1100, (strong ? 0.075 : 0.05) * (0.5 + (i * 0.37) % 0.5), 'bandpass'); });
      if (!on()) return; const s = t - set0, last = at(T, s + 0.16).i;
      if (last - heard > 8) heard = last - 1;
      while (heard < last) { heard++; const i = heard, q = at(T, (i + 0.01) * 30 / T.bpm), wait = i * 30 / T.bpm + (i & 1 ? T.swing * 30 / T.bpm : 0) - s; if (wait < -0.05) continue; sound.band((ac, out, tone, burst) => (PLAY[P.kind] || note)({ ...P, set, full }, T, q, i, ac.currentTime + Math.max(0, wait), out, tone, burst, ac)); }
    },
    playing: on, who: () => (plan ? plan.id : null), doing: () => now.what, spot: () => (plan ? plan.spot : null),
  };
}
function note(P, T, q, i, t, out, tone) {
  const c = T.chords[q.bar], d = T.lines[q.bar][q.n], skip = missed(P.talent, i);
  if (P.kind === 'piano') {
    const key = (n, len, v) => { const f = NOTE(n); tone(f, t, len, 'triangle', v, out); tone(f * 2, t, len * 0.5, 'sine', v * 0.35, out); tone(f * 4.02, t, 0.07, 'sine', v * 0.12, out); };
    if (q.n % 4 === 0) key(T.key - 24 + T.bass[q.bar] + (q.n ? -5 : 0), 0.42, 0.11); else if (q.n % 2 === 0) for (const n of c) key(T.key - 12 + n, 0.22, 0.034);
    if (d !== '.' && !skip) { key(T.key + 12 + SCALE[+d], 0.5, 0.085); if (P.talent > 7 && q.n % 4 === 0) key(T.key + SCALE[+d], 0.4, 0.035); }
  } else {
    const pluck = (n, when, len, v) => { const f = NOTE(n); tone(f, when, len, 'triangle', v, out); tone(f * 2, when, len * 0.45, 'triangle', v * 0.4, out); tone(f * 3, when, 0.1, 'sawtooth', v * 0.07, out); };
    if (q.n % 4 === 0) pluck(T.key - 12 + T.bass[q.bar] % 12, t, 0.9, 0.09); const s = STRUM[q.n];
    if (s !== '.') (s === 'D' ? c : c.slice().reverse().slice(0, 3)).forEach((n, k) => pluck(T.key + n % 24, t + k * 0.013, 0.55, s === 'D' ? 0.036 : 0.024));
    if (d !== '.' && !skip) pluck(T.key + 12 + SCALE[+d], t, 0.8, 0.06);
  }
}
/* ---------------------------------------------------------------- the louder ones need a few more sounds than the bench has. Each is one or two of the browser's
   own oscillators, through a filter, with a shape to it */
/* one note through a filter that shuts as it dies away */
function reed(ac, out, t, len, f, type, v, cut, f2) {
  const o = ac.createOscillator(), l = ac.createBiquadFilter(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + Math.min(len, 0.09));
  l.type = 'lowpass'; l.frequency.setValueAtTime(cut, t); l.frequency.exponentialRampToValueAtTime(Math.max(90, cut * 0.35), t + len);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t + len); o.connect(l).connect(g).connect(out); o.start(t); o.stop(t + len + 0.03);
}
const thump = (ac, out, t, v) => reed(ac, out, t, 0.24, 150, 'sine', v, 900, 46);
const knock = (ac, out, t, v, burst) => { reed(ac, out, t, 0.06, 420, 'triangle', v, 1800, 160); burst(t, 0.012, 2400, v * 0.35, 'bandpass'); };
/* a mouth: a buzz through two hollows, so it is a vowel and never a word. `to` is where the pitch goes */
function mouth(ac, out, t, len, f, to, v, [a, b], shake) {
  const o = ac.createOscillator(), g = ac.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f, t); o.frequency.linearRampToValueAtTime(to, t + len);
  if (shake) { const w = ac.createOscillator(), d = ac.createGain(); w.frequency.value = 5.4; d.gain.setValueAtTime(0, t); d.gain.linearRampToValueAtTime(f * 0.012, t + Math.min(len, 0.4)); w.connect(d).connect(o.frequency); w.start(t); w.stop(t + len + 0.05); }
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + Math.min(0.045, len * 0.3)); g.gain.setValueAtTime(v, t + len * 0.7); g.gain.linearRampToValueAtTime(0.0001, t + len);
  for (const [hz, q, k] of [[a, 5, 1], [b, 8, 0.6], [2700, 9, 0.18]]) { const h = ac.createBiquadFilter(), n = ac.createGain(); h.type = 'bandpass'; h.frequency.value = hz; h.Q.value = q; n.gain.value = k; o.connect(h).connect(n).connect(g); }
  g.connect(out); o.start(t); o.stop(t + len + 0.03); return g;
}
const VOWEL = [[720, 1120], [540, 1750], [420, 1950], [580, 880], [460, 1050]];
/* A ROOM LAUGHING: a few people, each with a pitch, a pace and a laugh as long as they feel like. It starts at the front and spreads */
function laughter(ac, out, t, long, big, n, burst) {
  for (let i = 0; i < n; i++) {
    const h = (k) => ((i * 7919 + k * 104729 + Math.round(big * 97)) % 101) / 101, f = h(1) < 0.5 ? 125 + h(2) * 70 : 215 + h(2) * 120, rate = 4.4 + h(3) * 1.8, from = t + h(4) * 0.5 + (i / n) * 0.35, m = Math.max(2, Math.round(rate * long * (0.35 + 0.45 * h(5)))), v = (0.13 + 0.13 * big) * (0.5 + 0.5 * h(6)) / Math.sqrt(n / 5);
    for (let k = 0; k < m; k++) { const at0 = from + k / rate, fade = 1 - 0.75 * k / m, p = f * (1.22 - 0.3 * k / m); mouth(ac, out, at0, 0.62 / rate, p * 1.08, p * 0.88, v * fade, i % 3 ? VOWEL[0] : VOWEL[1]); burst(at0, 0.05, 1500 + h(7) * 900, v * fade * 0.2, 'bandpass'); }
  }
}
const PLAY = {
  /* A phone's speaker has nothing under about 200 hertz, so a kick has a knock in it and a bass has its octave: both are heard on one.
     Four on the floor, an open hat between, a clap on two and four, a bass that skips, a stab and a bell */
  dj(P, T, q, i, t, out, tone, burst, ac) {
    const half = 15 / T.bpm, root = T.root[q.bar % 4], c = T.chords[q.bar], full = q.bar > 7, hush = missed(P.talent, i);
    if (stopped(q.bar)) { if (q.n === 0 || q.n === 4) { tone(q.n ? 740 : 988, t, 0.09, 'square', 0.05, out); tone(q.n ? 1480 : 1976, t, 0.05, 'sine', 0.06, out); } if (q.n > 3) burst(t, 30 / T.bpm, 1200 + q.n * 700, 0.02 + (q.n - 3) * 0.012, 'bandpass'); return; }
    if (!(q.n & 1)) { thump(ac, out, t, 0.24); knock(ac, out, t, 0.16, burst); } if (q.n % 4 === 2) for (const d of [0, 0.011, 0.024]) burst(t + d, d ? 0.11 : 0.02, 1500, 0.17, 'bandpass');
    if (q.n & 1) burst(t, 0.09, 8200, 0.075); burst(t + half, 0.025, 9500, 0.028);
    for (const k of [0, 1]) { const n = q.n * 2 + k, w = t + k * half;
      if (T.bass[n] === 'x') { const f = NOTE(T.key - 24 + root + (n === 13 ? 12 : 0)); reed(ac, out, w, half * 1.5, f, 'sawtooth', 0.09, 900); reed(ac, out, w, half * 1.3, f * 2, 'square', 0.05, 1500); }
      if (T.stab[n] === 'x') for (const s of c.slice(1)) reed(ac, out, w, 0.17, NOTE(T.key + s), 'sawtooth', 0.055, 1100 + (q.bar % 8) * 300); }
    if (q.bar > 3 && !hush) tone(NOTE(T.key + (full ? 24 : 12) + T.bell[(q.n + (q.bar % 4) * 3) % 8]), t, 0.34, 'triangle', full ? 0.05 : 0.06, out);
  },
  /* drums, a bass in eighths, a crunch of guitar and a voice with no words in it */
  band(P, T, q, i, t, out, tone, burst, ac) {
    const half = 15 / T.bpm, long = 30 / T.bpm, big = q.bar > 7, last = (q.bar & 7) === 7, fill = last && q.n > 3, c = T.chords[q.bar], hush = missed(P.talent, i), snare = (w, v) => { burst(w, 0.13, 1900, v, 'bandpass'); burst(w, 0.09, 5200, v * 0.5); reed(ac, out, w, 0.1, 230, 'triangle', v * 0.8, 900, 150); };
    if ('x..xx..'[q.n] === 'x') { thump(ac, out, t, 0.22); knock(ac, out, t, 0.12, burst); } if (fill) { for (const k of [0, 1]) { const n = (q.n - 4) * 2 + k; if (n < 4 || n > 5) snare(t + k * half, 0.09 + n * 0.01); else reed(ac, out, t + k * half, 0.2, 200 - n * 12, 'sine', 0.22, 700, 95); } } else if (q.n % 4 === 2) snare(t, 0.15);
    if (!fill) burst(t, big ? 0.07 : 0.035, 7600, q.n & 1 ? 0.035 : 0.055); if (!(q.bar & 7) && !q.n) burst(t, 1.1, 5200, 0.1);
    const b = T.key - 12 + T.bass[q.bar]; reed(ac, out, t, long * 0.92, NOTE(b + (q.n === 7 ? (last ? 0 : 2) : big && q.n === 3 ? 12 : 0)), 'sawtooth', 0.12, 850); reed(ac, out, t, long * 0.8, NOTE(b + 12), 'triangle', 0.05, 1200);
    /* verse: short and tight. Chorus: let it ring */
    if (!(last && q.n > 3)) for (const [k, n] of c.entries()) { if (big ? q.n % 4 === 0 || q.n === 3 || q.n === 6 : true) for (const d of [0.996, 1.004]) reed(ac, out, t + k * 0.004, big ? long * 2 : long * (q.n % 4 === 0 ? 0.8 : 0.4), NOTE(T.key + n) * d, d < 1 ? 'sawtooth' : 'square', big ? 0.026 : 0.022, big ? 2800 : 1700); }
    const d = T.lines[q.bar][q.n]; if (d !== '.' && !hush) { let n = 1; while (q.n + n < 8 && T.lines[q.bar][q.n + n] === '.' && n < 4) n++; const f = NOTE(T.key + 12 + SCALE[+d]); mouth(ac, out, t, long * n * 0.94, f * 0.97, f, big ? 0.18 : 0.15, big ? VOWEL[0] : VOWEL[3], n > 2); }
    if (big && q.n % 4 === 0) tone(NOTE(T.key + 24 + (q.bar & 1 ? 7 : 4)), t, long * 3, 'triangle', 0.01, out);
  },
  /* THE COMIC: a murmur through a small speaker, up in the middle of a line and down at the end, then the room */
  comic(P, T, q, i, t, out, tone, burst, ac) {
    const j = joke((i + 0.5) * 0.2, P.set), h = ((i * 7919 + 17) % 101) / 101;
    if (j.at >= 0) { if (j.at < 0.2) laughter(ac, out, t, j.laugh, j.big * (0.4 + P.talent * 0.06), Math.round(Math.min(9, 2 + P.full * 0.18) * (0.5 + j.big / 2)), burst); return; }
    if (j.hush || h < 0.13 || (j.in % 2.3) > 1.95) return;
    const end = j.at > -1.1, f = 205 * (end ? 1.28 + j.at * -0.12 : 0.96 + 0.16 * Math.sin((j.in % 2.3) / 2.3 * PI) + h * 0.08); mouth(ac, out, t + h * 0.03, 0.12 + h * 0.06, f, f * (end ? 0.9 : 0.97), end ? 0.3 : 0.22, VOWEL[(i * 3 + (i >> 2)) % 5]);
  },
};
