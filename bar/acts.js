/* Run The Pub: the entertainment, seen and heard. Who performs, where they sit, what their hands do, the light on them, how the room takes
 * it, and the music. The sim knows who is on tonight (`S.show`) and no more, and never reads any of this.
 *
 * It is its own file because most nights have no act: `render.js` asks for it when the doors open on one. `staff.js` takes the looks.
 *
 * THE EVENING is a function of the pub's clock (`minutesIn`), so a page that comes back finds them where they should be: in at the door,
 * to their place, the sets in `CONFIG.acts.sets`, a bow after each, and out after the last. */
import * as THREE from '/assets/vendor/three-0.180.0/three.module.min.js';
import { Prop, WOOD, PLAIN, W, Zof, K, painted } from './room.js?v=72';
import { placeOf } from './map.js?v=32';
import { route, minutesIn } from './sim.js?v=74';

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
  pim: [32909, { shirt: 0xc8303a, pants: 0x2a2430, outfit: 34, body: 'slim', hair: 6, hairColor: 0xe8e4da, skin: 0xf0c4a8, face: 'stache', glasses: 'glassesRound' }],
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
const STRUM = 'D.DU.UDU';   // down, down up, up down up
/* where in the tune a moment is: the bar, the eighth, and how far into it */
function at(T, s) { const e = Math.max(0, s) * T.bpm / 30, i = Math.floor(e); return { i, f: e - i, bar: (i >> 3) % T.chords.length, n: i & 7 }; }
/* a weak player leaves notes out, a strong one never does */
const missed = (talent, i) => talent < 9 && ((i * 7919 + 13) % 97) / 97 > 0.55 + talent * 0.05;

/* ---------------------------------------------------------------- what they bring: a guitar, a stool, a card, and the light on them */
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
/* the question card: a blue back with a big mark on it, and lines on his side */
function card(B) { B.as(PLAIN).bx(-0.085, 0.085, 0, 0.23, -0.004, 0.004, 0xf6eeda, { r: 0 }); B.patch(-0.075, 0.075, 0.01, 0.22, 0.0045, 0x24508f); B.push(0, 0.13, 0.005).tube([[-0.03, 0.03, 0], [-0.015, 0.058, 0], [0.018, 0.056, 0], [0.028, 0.028, 0], [0, 0.0, 0], [0, -0.022, 0]], 0.009, 0xf6eeda, 5).ball(0, -0.052, 0, 0.011, 0xf6eeda, 6, 3).pop(); for (const y of [0.18, 0.145, 0.11, 0.075, 0.04]) B.patch(-0.06, 0.06, y, y + 0.008, -0.0045, 0x5a4a44); }
function stool(B) {
  B.as(WOOD); for (let k = 0; k < 4; k++) { const a = Q / 2 + k * Q, u = Math.cos(a), v = Math.sin(a); B.rod([u * 0.19, 0, v * 0.19], [u * 0.12, 0.47, v * 0.12], 0.016, 0x7a4a2a, 6); }
  B.hoop(0, 0.16, 0, 0.165, 0.011, 0xb8925a, 14, 4); B.lathe([[0.1, 0.45], [0.185, 0.46], [0.19, 0.485], [0.17, 0.5], [0, 0.5]], 16, 0x9a5f36);
}
/* the light: a warm pool on the boards and the beam it comes down. Added over the picture, so it costs no lamp */
function beam(top, r) {
  const P = [], C = [], n = 28, warm = [1, 0.74, 0.4], v = (x, y, z, k) => { P.push(x, y, z); C.push(warm[0] * k, warm[1] * k, warm[2] * k); };
  for (let i = 0; i < n; i++) { const a = i / n * PI * 2, b = (i + 1) / n * PI * 2, p = (t, q) => [Math.cos(t) * q, Math.sin(t) * q];
    const [ax, az] = p(a, r * 0.6), [bx, bz] = p(b, r * 0.6), [cx, cz] = p(a, r), [dx, dz] = p(b, r);
    v(0, 0, 0, 0.15); v(bx, 0, bz, 0.13); v(ax, 0, az, 0.13); v(ax, 0, az, 0.13); v(bx, 0, bz, 0.13); v(cx, 0, cz, 0); v(bx, 0, bz, 0.13); v(dx, 0, dz, 0); v(cx, 0, cz, 0);
    const [ex, ez] = p(a, r * 0.8), [fx, fz] = p(b, r * 0.8); v(...(top || [0, 0, 0]), 0.075); v(ex, 0, ez, 0); v(fx, 0, fz, 0); }
  const g = new THREE.BufferGeometry(); if (!top) { const keep = (a) => a.filter((_, i) => i % (12 * 3) < 9 * 3); P.splice(0, P.length, ...keep(P)); C.splice(0, C.length, ...keep(C)); } g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, side: THREE.DoubleSide })); m.renderOrder = 3; return m;
}

/* ---------------------------------------------------------------- how a body plays. Each is given the skeleton (people.js `rig`) once its everyday
   pose is set. It may give back a face: eyes 0 open 1 heavy 2 shut 3 happy, mouth 0 to 5, lift */
const keysN = new THREE.Object3D(), axe = new THREE.Object3D(), HAPPY = { eyes: 3, mouth: 1, lift: 0.7 }, LOST = { eyes: 2, mouth: 0, lift: 0.4 }, CALM = { eyes: 0, mouth: 1, lift: 0.3 };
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
  /* between sets: a pianist turns round on the stool, hands in their lap. A guitarist sees to a string */
  rest(R, t, o) {
    if (o.kind === 'piano') { R.spine.rotation.x = 0.05; for (const S of [R.L, R.Rt]) { S.up.rotation.x = -0.42; S.el.rotation.x = -0.95; S.el.rotation.y = -S.s * 0.5; } R.head.rotation.y = 0.35 + Math.sin(t * 0.5) * 0.45; R.head.rotation.x = -0.18; return CALM; }
    hold(R, 1); R.L.thigh.rotation.x = -1.3; R.L.knee.rotation.x = 1; const k = Math.sin(t * 2.2); R.reach(R.Rt, axe, 0.62 / U, (0.05 + k * 0.012) / U, 0.03 / U, 1); R.reach(R.L, axe, 0.03 / U, (Math.sin(t * 1.1) > 0.6 ? -0.05 : 0.03) / U, 0.08 / U, 1); R.head.rotation.y = 0.5; R.head.rotation.x = -0.06; return CALM;
  },
  /* up, a hand to the heart, and down. Then a wave */
  bow(R, t, o) {
    const k = o.k, e = Math.sin(ease(k / 0.55) * PI) * (k < 0.55 ? 1 : 0); if (o.kind === 'guitar') hold(R, 0);
    R.spine.rotation.x = e * 0.8; R.head.rotation.x = e * 0.35 - (k > 0.55 ? 0.25 : 0); R.head.rotation.y = k > 0.55 ? Math.sin(k * 14) * 0.4 : 0;
    if (k < 0.55) R.reach(R.L, R.chest, 1, 13, 9, ease(k / 0.12)); else { const w = ease((k - 0.55) / 0.08) * ease((1 - k) / 0.08), q = Math.sin(t * 8); R.L.up.rotation.x = -2.5 * w; R.L.up.rotation.z = -(0.3 + q * 0.18) * w; R.L.el.rotation.x = -0.35 * w; R.L.el.rotation.z = -q * 0.25 * w; }
    return HAPPY;
  },
  /* the guitar goes on their back to walk */
  walk(R, t, o) { if (o.kind === 'guitar') hold(R, -1); return CALM; },
  /* THE QUIZMASTER: reads his card, then puts the question to the room */
  host(R, t) {
    const c = (t * 0.085) % 1, ask = ease(Math.min(c - 0.42, 0.95 - c) / 0.05); R.reach(R.Rt, R.chest, 5.5, 15 + ask * 2, 13, 1);
    if (ask > 0) { R.reach(R.L, R.chest, -9 - Math.sin(t * 2.1) * 2.5, 17 + Math.sin(t * 2.9) * 2.5, 13, ask); R.head.rotation.y = Math.sin(t * 0.8) * 0.55; R.head.rotation.x = -0.2; } else { R.head.rotation.x = 0.1; R.head.rotation.y = 0.18; }
    R.root.updateMatrixWorld(true); axe.scale.setScalar(1.4); axe.position.set(5.5 * U, (16 + ask * 2) * U, 14.5 * U); axe.rotation.set(-0.35, 0, 0.06); if (axe.parent !== R.chest) R.chest.add(axe); axe.updateMatrixWorld(true);
    return ask > 0.5 ? { eyes: 0, mouth: Math.sin(t * 7) > 0 ? 2 : 1, lift: 0.7 } : { eyes: 0, mouth: 0, lift: 0.2 };
  },
  /* THE ROOM: heads turned to whoever plays, a sway in time, then their hands. A weak act gets a few polite claps, and nobody ever boos */
  room(R, t, o) {
    R.head.rotation.y = o.to; R.head.rotation.x = -0.02; if (o.seated) R.spine.rotation.y += o.to * 0.22;
    if (o.clap > 0) { const f = o.keen ? 26 : 15, open = Math.abs(Math.sin(t * f * 0.5)) * (o.keen ? 5 : 3), y = o.keen ? 21 : 16, e = Math.min(1, o.clap); R.reach(R.L, R.chest, -0.6 - open, y, 13, e); R.reach(R.Rt, R.chest, 0.6 + open, y, 13, e); R.L.palm.rotation.y = 1.3; R.Rt.palm.rotation.y = -1.3; return o.keen ? { eyes: 3, mouth: 2, lift: 1, hold: 2 } : { eyes: 0, mouth: 1, lift: 0.4, hold: 2 }; }
    const s = Math.sin(o.beat); R.spine.rotation.z += s * 0.07 * o.mind; R.head.rotation.z += s * 0.12 * o.mind; if (o.seated) R.Rt.ankle.rotation.x += Math.max(0, s) * 0.3; return { eyes: o.mind > 0.8 && o.dreamy ? 2 : 0, mouth: 1, lift: 0.5 };
  },
};
/* the guitar against the body: 1 to play it, 0 held standing up, -1 on the back */
function hold(R, how) {
  if (axe.parent !== R.chest) R.chest.add(axe);
  axe.scale.setScalar(1); if (how < 0) { axe.position.set(1 * U, 12 * U, -11 * U); axe.rotation.set(0, PI, 1.0); } else { axe.position.set(-4 * U, (how ? 6 : 8) * U, 12 * U); axe.rotation.set(-0.16, 0.1, how ? 0.36 : 0.5); }
  R.root.updateMatrixWorld(true); if (how === 0) R.reach(R.Rt, axe, 0.3 / U, -0.03 / U, 0.05 / U, 1);
}

/* ---------------------------------------------------------------- tonight's show. `world` is the room's own group, `put` stands a figure in it */
export function createShow(cfg, world) {
  const A = cfg.acts, mat = painted({ roughness: 0.6 }), mk = (f) => { const B = new Prop(700); f(B); const m = B.mesh(mat); m.visible = false; m.matrixAutoUpdate = false; m.frustumCulled = false; world.add(m); return m; };
  let night = null, plan = null, prop = null, seat = null, light = null, lit = 0, set = -1, set0 = 0, clapAt = -99, now = { what: 'gone' }, heard = -1, clapped = -1;
  const made = new Map(), piece = (name, f) => { let m = made.get(name); if (!m) made.set(name, m = mk(f)); return m; };
  /* where they go, worked out once a night, and again if the room changes */
  function lay(S, ctx) {
    const EV = S.event && cfg.events[S.event], host = EV && EV.host, id = S.show ? S.show.id : host ? 'pim' : null; if (!id) return null;
    const map = ctx.map, kind = host ? 'host' : A.who[id].kind, it = !host && S.layout.items.find(o => o.id === A.kinds[kind].place); if (!host && !it) return null;
    const c = it && placeOf(map, cfg.items[it.id], it), wide = c && c.cw >= c.cd; let spot, side, turn = 0;
    if (host) { spot = side = [3.55, 12.72]; } else if (kind === 'piano') { turn = wide ? 0 : Q; const off = (x, z) => [c.cx + (x * Math.cos(turn) + z * Math.sin(turn)) * K, c.cy - (z * Math.cos(turn) - x * Math.sin(turn)) * K]; spot = off(0.06, 0.31); side = off(0.42, 0.85); keysN.position.set(W(c.cx), 0, Zof(c.cy)); keysN.rotation.y = turn; } else { spot = [c.cx, c.cy + 0.02]; side = [c.cx - 0.1, c.cy - 0.42]; }
    const front = kind === 'guitar' ? [c.cx, c.y0 - 0.35] : side, path = [map.door, ...route(map, map.door[0], map.door[1], front[0], front[1])], legs = []; let len = 0; if (kind === 'guitar') path.push(side);
    for (let i = 1; i < path.length; i++) { const d = Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]); if (d > 0.01) { legs.push([path[i - 1], path[i], d]); len += d; } }
    return { id, kind, host, spot, side, turn, c, legs, len, pace: Math.max(PACE, len / 34), deck: kind === 'guitar' ? 0.356 : 0, sets: host ? [] : A.sets, talent: S.show ? S.show.talent : 5, end: (host ? 330 : A.sets[A.sets.length - 1][1]) + BOW + 1 };
  }
  const along = (P, d) => { for (const [a, b, l] of P.legs) { if (d <= l) return [a[0] + (b[0] - a[0]) * d / l, a[1] + (b[1] - a[1]) * d / l, Math.atan2(b[0] - a[0], a[1] - b[1])]; d -= l; } const b = P.side; return [b[0], b[1], 0]; };
  /* what they are doing at a minute of the night */
  function when(P, m) {
    if (m < IN || P.legs.length === 0) return { what: 'gone' };
    const come = (m - IN) * P.pace, go = P.len - (m - P.end) * P.pace;
    if (come < P.len) return { what: 'walk', d: come, dir: 1 }; if (m >= P.end) return go > 0 ? { what: 'walk', d: go, dir: -1 } : { what: 'gone' };
    for (let i = 0; i < P.sets.length; i++) { const [a, b] = P.sets[i]; if (m >= a && m < b) return { what: 'play', i }; if (m >= b && m < b + BOW) return { what: 'bow', i, k: (m - b) / BOW }; }
    return { what: 'rest' };
  }
  const on = () => now.what === 'play';
  return {
    /* `put` is render.js putFigure */
    draw(S, ctx, t, dt, put) {
      const key = S.no + ':' + (S.show ? S.show.id : '') + (S.event || '') + JSON.stringify(S.layout.items.length) + ctx.map.w, open = S.phase === 'service' || S.phase === 'last' || S.phase === 'closing';
      if (key !== night) { night = key; plan = lay(S, ctx); set = -1; clapAt = -99; if (light) { world.remove(light); light.geometry.dispose(); light = null; } }
      const P = plan; now = P && open ? when(P, minutesIn(S, cfg)) : { what: 'gone' }; if (prop) prop.visible = false; if (seat) seat.visible = false;
      if (now.what === 'play' && set !== now.i) { set = now.i; set0 = t; heard = -1; } if (now.what === 'bow' && clapped !== night + now.i) { clapped = night + now.i; clapAt = t; }
      if (P && !P.host && !light) { light = beam(P.kind === 'guitar' ? [0, 2.2, -0.84] : null, P.kind === 'guitar' ? 0.92 : 1.05); light.position.set(W(P.spot[0]), P.deck + 0.012, Zof(P.spot[1])); world.add(light); }
      lit += ((on() || now.what === 'bow' ? 0.8 : now.what === 'rest' ? 0.35 : 0) - lit) * Math.min(1, dt * 2.5); if (light) { light.visible = lit > 0.02; light.material.color.setScalar(lit); }
      if (!P) return; if (P.kind === 'guitar' && open) { seat = piece('stool', stool); seat.visible = true; seat.matrix.makeTranslation(W(P.spot[0]), P.deck, Zof(P.spot[1])); seat.matrixWorldNeedsUpdate = true; }
      if (now.what === 'gone') return;
      const [look, wear] = LOOKS[P.id], o = { ...wear, act: POSE.walk, kind: P.kind, talent: P.talent, beat: t - set0 }; let x, y, yaw, mode = 'stand';
      if (now.what === 'walk') { [x, y, yaw] = along(P, now.d); if (now.dir < 0) yaw += PI; mode = 'walk'; const up = P.kind === 'guitar' ? ease((now.d - P.len + 0.75) / 0.4) : 0; o.lift = P.deck * up; }
      else if (P.host) { [x, y] = P.spot; yaw = Q / 2; o.act = POSE.host; }
      else if (now.what === 'bow') { [x, y] = P.side; yaw = P.turn; o.lift = P.deck; o.act = POSE.bow; o.k = now.k; }
      else { [x, y] = P.spot; mode = 'sit'; yaw = P.kind === 'guitar' ? 0.6 : P.turn + (on() ? PI : 0); o.lift = P.kind === 'piano' ? -0.29 : P.deck + 0.5 - 0.82; o.act = on() ? POSE[P.kind] : POSE.rest; }
      if (P.host && now.what === 'walk') o.act = null;
      put('act', x, y, yaw, mode, t, 0, look, o);
      if (P.kind === 'guitar' || (P.host && now.what !== 'walk')) { prop = P.host ? piece('card', card) : piece('guitar', guitar); axe.updateWorldMatrix(true, false); prop.matrix.copy(axe.matrixWorld); prop.matrixWorldNeedsUpdate = true; prop.visible = true; }
    },
    /* what a guest near enough does about it, or null. `gaze` turns a spot into a turn of the head */
    react(p, x, y, seated, t, gaze) {
      const P = plan; if (!P || P.host || !P.c) return null; const clap = t - clapAt, playing = on(); if (!playing && !(clap >= 0 && clap < 3.4)) return null;
      const near = Math.hypot(x - P.spot[0], y - P.spot[1]); if (near > 7.5) return null;
      const care = ((p.id * 7919 + 31) % 100) / 100, some = 0.3 + P.talent * 0.06 - near * 0.02; if (care > some) return null;
      const late = care * 0.5; return { act: POSE.room, to: gaze(P.spot), seated, sip: false, beat: (t - set0) * TUNES[P.kind].bpm / 60 * Q, mind: 0.4 + P.talent * 0.06, dreamy: P.talent > 6 && p.id % 3 === 0, keen: P.talent > 4, clap: playing ? 0 : Math.max(0, Math.min((clap - late) * 5, ((P.talent > 4 ? 3.4 : 2) - clap) * 5)) };
    },
    /* the music, a little ahead of the drawing, on the sound card's own clock. `band` is sound.js's bench */
    hear(sound, t) {
      const P = plan; if (!P || P.host) return; const T = TUNES[P.kind];
      if (clapped !== null && clapAt === t) sound.band((ac, out, tone, burst) => { const strong = P.talent > 4, n = strong ? 70 : 16; for (let i = 0; i < n; i++) burst(ac.currentTime + 0.1 + Math.pow((i * 0.618) % 1, 1.3) * (strong ? 3 : 1.7), 0.035, 900 + (i * 137) % 1100, (strong ? 0.075 : 0.05) * (0.5 + (i * 0.37) % 0.5), 'bandpass'); });
      if (!on()) return; const s = t - set0, last = at(T, s + 0.16).i;
      if (last - heard > 8) heard = last - 1;
      while (heard < last) { heard++; const i = heard, q = at(T, (i + 0.01) * 30 / T.bpm), wait = i * 30 / T.bpm + (i & 1 ? T.swing * 30 / T.bpm : 0) - s; if (wait < -0.05) continue; sound.band((ac, out, tone) => note(P, T, q, i, ac.currentTime + Math.max(0, wait), out, tone)); }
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
