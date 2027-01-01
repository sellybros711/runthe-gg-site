/* Run The Pub: THE MAKING OF A DRINK, watched (the owner: "I want it to be a very fun process to watch"). What the session after hours (session.js) and Awards Night (awardsnight.js)
 * stand on: the tools and what hands do with them, points that hop off somebody and fly into a glass, the way a scene is put up, and the card that says what you found.
 *
 * NOTHING OF IT IS SEEN WHILE THE PUB IS SERVING. It loads late. Drawing only: the rules never read a thing here, and nothing here waits on them.
 *   createMaking(lent)      one of them, for the page. `lent` is what labpage.js is lent
 *   .ui(dt, ui)             once a frame, before the room is drawn: moves everything, and puts a scene's camera and people on `ui.movie`
 *   .session(o, then)       the session just run (`S.lw`), watched up close. session.js says what `o` is
 *   .fx(f)                  something the rules said ('unlock', 'classic'). True when it is taken care of
 *   .closing(then)          after close, before the night's card: Awards Night when there is one. True when it plays, and `then` runs at its end
 * What was shown is remembered on the device (`seenBy`), so no refresh plays an Awards Night or a card again.
 *
 * EVERYTHING MOVES BY `dt`, never by a clock of its own, so it stands still while the page does and a film of it can be stepped. */
import * as THREE from './three.min.js?v=1';
import { W, Zof, Prop, PLAIN, WOOD, painted, glowing, glow, canvasTex } from './room.js?v=152';
import { U } from './figure.js?v=32';
import { wearOpts } from './render.js?v=208';
import { late } from './late.js?v=19';
const { STATS, clamp, ease, easeOut, back, mix, swell, split, flight, REST, stackOf, wayOf, fit } = await late('./tally.js?v=1');
const { STAT } = await late('./labpage.js?v=37');

const R9 = await late('./lab.js?v=36'), { fillOf } = R9;   // the rules' own sums: how full a glass is, the best so far, and a drink's recipe

const PI = Math.PI, TAU = PI * 2;
const INK = 0x2a1c18, CREAM = 0xf6efdc, STEEL = 0xb4c2d2, DARK = 0x66748a, GOLD = 0xf2bd45, BRASS = 0xe0a83a;
const wave = (t, hz) => Math.sin(t * hz * TAU);

/* ================================================================ THE TOOLS, in the figure's 2 cm. Each one mesh, all of one material */
const TOOLS = {
  /* a two piece tin: steel, a brass waist, a cap */
  tin: (B) => B.lathe([[3.1, -7.4, DARK], [3.5, -7.2], [4.5, 1.6], [4.7, 1.7, GOLD], [4.7, 3, GOLD], [4.4, 3.1], [4.1, 5.4], [2.7, 7.7], [2.3, 7.8, DARK], [2.3, 8.3, DARK], [2.5, 8.4], [2.4, 10.6], [1.5, 11.3], [0, 11.5]], 14, STEEL),
  /* a bar spoon stood on its tip: a bowl, a twisted stem, a red bead on top */
  spoon: (B) => { B.push(0, 1.1, 0, 0, 0, 0, 1, 1.5, 0.45).ball(0, 0, 0, 1.25, STEEL, 9, 6).pop(); for (let k = 0; k < 7; k++) B.rod([Math.sin(k) * 0.12, 2.4 + k * 1.75, 0], [Math.sin(k + 1) * 0.12, 4.2 + k * 1.75, 0], 0.5, k % 2 ? 0xf2f6fa : DARK, 5); B.ball(0, 15.3, 0, 1.2, 0xd8352e, 8, 5); },
  /* a muddler: turned maple with a dark foot */
  muddler: (B) => B.lathe([[1.7, 0, INK], [2, 0.4, INK], [1.9, 3.2, 0x6a3a1c], [1.45, 5], [1.25, 10], [1.6, 12], [2.3, 14.6], [2.1, 16.6], [1.1, 17.6], [0, 17.8]], 11, 0xd99a58),
  /* a coin of orange peel, and the match held to it */
  peel: (B) => { B.push(0, 0, 0, 0.5, 0, 0.3).lathe([[0, 0.1, CREAM], [2.6, 0.3, CREAM], [3.2, 0.9, 0xffa02e], [2.7, 1.1, 0xff8a1c], [0, 1.2, 0xff8a1c]], 12, 0xff8a1c).pop(); B.rod([-1.2, -3.4, 0], [-4.8, 1.6, 0.6], 0.34, 0xe8c890, 5); B.ball(-4.8, 1.7, 0.6, 0.55, 0xc0302a, 6, 4); },
  /* a cloth, a pad and a pencil, for whoever is not on the drink itself */
  cloth: (B) => { B.push(0, 0, 0, 0.3, 0, 0, 1, 0.55, 1).ball(0, 0, 0, 3, 0xf4efe4, 9, 6).pop(); B.push(1.8, -1.9, 0.5, 0, 0, 0.5, 0.9, 1.4, 0.5).ball(0, 0, 0, 1.7, 0xe4ddd0, 7, 5).pop(); B.push(-1.6, -1.7, 0.2, 0, 0, -0.4, 0.8, 1.5, 0.5).ball(0, 0, 0, 1.6, 0xd8e6f0, 7, 5).pop(); },
  pad: (B) => { B.bx(-3.3, 3.3, -4.2, 4.2, -0.5, 0.2, 0x8a2f26, { r: 0.3 }); B.bx(-2.9, 2.9, -3.9, 3.7, 0.2, 0.5, CREAM, { r: 0.1 }); B.bx(-3.3, 3.3, 3.6, 4.5, -0.6, 0.7, GOLD, { r: 0.2 }); for (let i = 0; i < 4; i++) B.bx(-2.2, 2.2 - i % 2 * 1.4, 2 - i * 1.5, 2.3 - i * 1.5, 0.5, 0.56, 0x6a7a8a, { r: 0 }); },
  pencil: (B) => { B.rod([0, 0, 0], [0, 1.1, 0], 0.18, INK, 5); B.rod([0, 1, 0], [0, 7.5, 0], 0.5, 0xf0b429, 6); B.rod([0, 7.5, 0], [0, 8.6, 0], 0.55, 0xe07a7a, 6); },
  /* what goes in first: a bottle with a cream label and a spout. Its mouth is at the origin, so it pours from there */
  bottle: (B) => B.lathe([[0, -17.5, 0x6a2c12], [3, -17.5], [3.3, -17], [3.3, -13.6], [3.4, -13.5, CREAM], [3.4, -9.2, CREAM], [3.3, -9.1], [3.2, -7.6], [1.5, -5], [1.3, -2.4], [1.7, -2.3, GOLD], [1.6, -1.3, GOLD], [0.6, -1.2, STEEL], [0.5, 0, STEEL], [0, 0, STEEL]], 12, 0xb4531e),
};
/* a short heavy glass, stood on its foot. The drink shows through the side, so the side is the drink's own color under a pale rim */
const GLASS_H = 8.6;
const drinkGlass = (B, ink) => { const c = new THREE.Color(ink), lo = c.clone().multiplyScalar(0.72).getHex(), hi = c.clone().lerp(new THREE.Color(0xffffff), 0.28).getHex();
  B.lathe([[3.1, 0, 0xcfe0ea], [3.4, 0.3, 0xe6f1f6], [3.5, 1.3, 0xbcd2de], [3.7, 3.6, lo], [3.9, 6.4, ink], [3.95, 6.7, hi], [4, GLASS_H, 0xf4fafc], [3.6, GLASS_H, 0xffffff], [3.5, 6.6, 0xcfdde4], [0, 6.5, hi]], 14, ink); B.bx(-1.9, 0.5, 5.4, 7.6, -1.6, 0.8, 0xf2fafd, { r: 0.3 }); };
const TILE = 1.75;   // everything in hand is drawn this much too big, as the glasses in the room are: it is read from across the street

/* ================================================================ THE WORK. Each is given the skeleton once the everyday pose is set, how far into
   it they are (`k`, 0 to 1), the seconds, and `H`, which puts a tool in the picture. `L` is the hand nearer the camera. It may give a face */
const HAPPY = { eyes: 3, mouth: 1, lift: 1 }, WORKING = { eyes: 0, mouth: 1, lift: 0.4 }, WIDE = { eyes: 0, mouth: 2, lift: 1 };
const nod = (R, k, x, y = 0, z = 0) => { R.neck.rotation.x += (x - R.neck.rotation.x) * k; R.head.rotation.x += (x * 0.4 - R.head.rotation.x) * k; R.head.rotation.y += (y - R.head.rotation.y) * k; R.head.rotation.z += z * k; };
const LOOP = 7;
const WORK = {
  /* shaker beside the shoulder and never over a face, the other hand on a hip. Then it goes up in the air, over, and is caught */
  shake(R, k, t, H) {
    const c = (t % LOOP) / LOOP, on = ease(c / 0.06) * ease((0.7 - c) / 0.06), s = wave(t, 4.2) * on, toss = c > 0.78 && c < 0.92 ? (c - 0.78) / 0.14 : -1, dip = toss >= 0 ? Math.sin(toss * PI) : 0;
    R.hips.position.x += wave(t, 1.05) * 0.018 * k; R.spine.rotation.z += (0.07 + s * 0.02) * k; R.spine.rotation.y += -0.16 * k; R.chest.scale.y += s * 0.006 * k;
    R.reach(R.Rt, R.hips, 12.5, 6, 4, k);
    R.reach(R.L, R.chest, mix(-20, -17, dip) + s * 0.8, 18.5 + s * 4 - dip * 5, 9 - s * 2 + dip * 3, k);
    nod(R, k, toss >= 0 ? -0.34 * Math.sin(Math.min(1, toss * 1.15) * PI) : -0.05 + s * 0.025, -0.24, 0.05);
    if (toss < 0) H.hold('tin', R.L, k, 0, 1.2, 0.4, -0.5 + s * 0.1, 0, 0.34); else H.free('tin', R.L, k, 17 * 4 * toss * (1 - toss), toss * TAU, 0.34);
    H.frost = on * k; return c > 0.92 || toss > 0.6 ? HAPPY : toss >= 0 ? WIDE : { eyes: Math.abs(s) > 0.2 && on > 0.9 && c > 0.42 ? 3 : 0, mouth: 1, lift: 0.6 };
  },
  /* round and round with the long spoon, eyes on the glass. Then a taste off the end of it */
  stir(R, k, t, H) {
    const c = (t % LOOP) / LOOP, taste = ease((c - 0.68) / 0.09) * ease((0.95 - c) / 0.07), a = t * 1.35 * TAU, r = 2 * (1 - taste), g = [3, 0, 18];
    R.spine.rotation.x += 0.03 * k * (1 - taste); R.spine.rotation.z += wave(t, 0.675) * 0.018 * k;
    R.reach(R.Rt, R.chest, g[0] + 2.4, g[1] + 3, g[2] - 1, k); H.stand('glass', R.chest, k, ...g);
    const top = [mix(g[0] - 3 + Math.cos(a) * r * 1.6, -5, taste), mix(23.5, 27.5, taste), mix(g[2] - 1 + Math.sin(a) * r * 1.6, 17.4, taste)];
    R.reach(R.L, R.chest, top[0] - 1.6, top[1] - 5 * (1 - taste) - 3, top[2] - 1, k);
    H.between('spoon', R.chest, k, [mix(g[0] - Math.cos(a) * r * 0.9, 0.4, taste), mix(g[1] + 2.4, 30.6, taste), mix(g[2] - Math.sin(a) * r * 0.9, 15.4, taste)], top);
    nod(R, k, mix(0.02, -0.1, taste) + (c > 0.82 ? wave(t, 1.6) * 0.08 * taste : 0), mix(-0.1, -0.12, taste), 0.04); H.swirl = 1 - taste;
    return taste > 0.6 ? HAPPY : { eyes: 0, mouth: 1, lift: 0.3 };
  },
  /* down on it, and a half turn, five times. Then a good sniff of what comes up */
  muddle(R, k, t, H) {
    const c = (t % LOOP) / LOOP, sniff = ease((c - 0.7) / 0.08) * ease((0.96 - c) / 0.07), q = (t * 1.45) % 1, down = q < 0.22 ? easeOut(q / 0.22) : 1 - ease((q - 0.34) / 0.66), p = down * (1 - sniff), g = [3, -0.6, 18];
    R.spine.rotation.x += (0.03 + p * 0.09) * k * (1 - sniff); R.hips.position.y -= p * 0.012 * k;
    const lift = sniff * 12; R.reach(R.Rt, R.chest, g[0] + 2.8, g[1] + 3 + lift, g[2] - 1, k); H.stand('glass', R.chest, k, g[0], g[1] + lift, g[2] - lift * 0.05);
    const x = mix(g[0] - 0.6, -13, sniff), y = mix(23.5 - p * 7.5, 17, sniff), z = mix(g[2], 15, sniff);
    R.reach(R.L, R.chest, x, y - 2.4, z, k); H.hold('muddler', R.L, k, 0, mix(-11.6, -3, sniff), 0.4, 0.06, p * 1.2, mix(0.03, 0.5, sniff));
    nod(R, k, mix(-0.04 + p * 0.12, 0.1, sniff), 0, 0); if (q > 0.1 && q < 0.2 && sniff < 0.1) H.leaf = k; H.crush = p;
    return sniff > 0.5 ? { eyes: 2, mouth: 1, lift: 1 } : { eyes: p > 0.6 ? 3 : 0, mouth: 1, lift: 0.3 };
  },
  /* a peel over the glass, a match to it, a pinch, and up it goes */
  flame(R, k, t, H) {
    const q = (t % 2.6) / 2.6, pinch = q > 0.5 && q < 0.8 ? Math.sin((q - 0.5) / 0.3 * PI) : 0, g = [-1, -1.5, 18];
    R.spine.rotation.x += 0.05 * k; R.spine.rotation.z += -0.03 * k; R.reach(R.Rt, R.chest, g[0] + 2.6, g[1] + 3, g[2] - 1, k); H.stand('glass', R.chest, k, ...g);
    R.reach(R.L, R.chest, -10 + pinch * 1.4, 17.5 - pinch * 1.4, 17, k); H.hold('peel', R.L, k, 1.6, 1.6 - pinch * 0.6, 1.4, 0, 0, 0.1);
    H.burn(k, R.L, 0.95, pinch); nod(R, k, 0.02 - pinch * 0.14, -0.2, 0); if (q > 0.52 && q < 0.62) H.spark = k;
    return pinch > 0.3 ? WIDE : { eyes: 0, mouth: q > 0.8 ? 1 : 0, lift: 0.5 };
  },
  /* a long pour: the bottle goes up, as far as the chin, the stream stays in the glass, and it is cut with a flick */
  build(R, k, t, H) {
    const c = (t % 4.6) / 4.6, up = ease((c - 0.14) / 0.3) * ease((0.86 - c) / 0.1), pour = clamp((c - 0.1) / 0.04) * clamp((0.74 - c) / 0.02), g = [3.4, -3.5, 18.5], y = mix(13, 19, up);
    R.spine.rotation.z += -0.05 * up * k; R.reach(R.Rt, R.chest, g[0] + 2.6, g[1] + 3, g[2] - 1, k); H.stand('glass', R.chest, k, ...g);
    const m = [g[0] + mix(-0.6, -0.2, up), y - 2, g[2]]; R.reach(R.L, R.chest, m[0] - 13.5, y + 2.4, 13.5, k); H.pour('bottle', R.chest, k, m, 1.1 + 0.75 * Math.max(pour, up)); H.stream(k * pour, R.chest, m, [m[0] + 0.2, g[1] + 6.6 * TILE, g[2]]);
    nod(R, k, 0.06 - up * 0.16, -0.1, -0.03); return up > 0.8 ? HAPPY : WORKING;
  },
};
/* and two jobs beside the drink: a glass dried and held to the light, and somebody who writes it all down */
WORK.polish = (R, k, t, H) => {
  const c = (t % 6) / 6, look = ease((c - 0.66) / 0.1) * ease((0.96 - c) / 0.08), a = t * 1.7 * TAU, g = [mix(3, 16, look), mix(1, 11, look), mix(17, 13, look)];
  R.spine.rotation.z += wave(t, 0.42) * 0.02 * k; R.reach(R.Rt, R.chest, g[0] + 2.6, g[1] + 2, g[2] - 1, k); H.stand('glass', R.chest, k, ...g); const s = 1 - look; R.reach(R.L, R.chest, mix(-12, g[0] - 3 + Math.cos(a) * 2.2, s), mix(7, g[1] + 8 + Math.sin(a) * 2, s), mix(13, g[2] + 3, s), k); H.hold('cloth', R.L, k, 0.6, 0.4, 1.4, 0.4, a * 0.12 * s, 0);
  nod(R, k, mix(0.05, -0.02, look), mix(0, 0.3, look), 0.05 * look); return look > 0.6 ? { eyes: c > 0.84 ? 3 : 0, mouth: 1, lift: 0.8 } : WORKING;
};
WORK.note = (R, k, t, H) => {
  const c = (t % 5.2) / 5.2, up = ease((c - 0.6) / 0.08) * ease((0.98 - c) / 0.08), w = 1 - up, a = t * 5.5;
  R.reach(R.Rt, R.chest, 5, 8, 15.5, k); H.hold('pad', R.Rt, k, -2.4, 1.6, 1.2, -0.75, 0, 0.08); R.reach(R.L, R.chest, mix(-9, -1.5 + Math.sin(a) * 0.9 + ((t * 0.9) % 1) * 2.4, w), mix(20, 12.5, w), mix(14, 18, w), k); H.hold('pencil', R.L, k, 0.6, -1.6 + up * 1.2, 1.2, -0.5, 0, mix(-0.5, 0.45, w));
  nod(R, k, mix(-0.08, 0.17, w), up * 0.12, 0.05 * up); return up > 0.5 ? { eyes: 0, mouth: 0, lift: 0.9 } : { eyes: 0, mouth: 1, lift: 0.2 };
};
/* EUREKA: a hop with a finger up, and it lands with a bounce. Over whatever they had in hand */
function eureka(R, k, t, low) {
  const h = t < 0.1 ? 0 : Math.max(0, Math.sin((t - 0.1) / 0.36 * PI)) * (t < 0.46 ? 0.2 : 0) + (t > 0.5 && t < 0.74 ? Math.sin((t - 0.5) / 0.24 * PI) * 0.055 : 0), sq = t < 0.1 ? ease(t / 0.1) : t < 0.46 ? 0 : swell(t - 0.44, 0.2, 0.05, 0.14);
  R.root.position.y += h * k * (low ? 0.35 : 1); R.hips.position.y -= sq * 0.05 * k; for (const S of [R.L, R.Rt]) { S.knee.rotation.x += (sq * 0.5 + h * 2) * k; S.thigh.rotation.x -= (sq * 0.28 + h) * k; }
  R.spine.rotation.x += (-0.06 - R.spine.rotation.x) * k; R.reach(R.L, R.chest, low ? -20 : -17, (low ? 24 : 42) + wave(t, 2.2) * 1.2, low ? 9 : 4, k);   /* `low`: there is a face behind them */ R.reach(R.Rt, R.chest, 17, 15 + wave(t, 2.2) * 1.5, 9, k);
  nod(R, k, -0.2, -0.12, 0.06 * wave(t, 1.1)); return { eyes: t > 0.5 ? 3 : 0, mouth: 2, lift: 1, holdL: 0, holdR: 2 };
}

/* ================================================================ IN THE ROOM. render.js `stage` gives it the room's own group and its way to draw a person */
const rayTex = () => canvasTex(128, 128, (g, w) => { g.clearRect(0, 0, w, w); g.translate(64, 64); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, q = i % 2 ? 0.1 : 0.15, r = i % 2 ? 52 : 63, G = g.createRadialGradient(0, 0, 6, 0, 0, r); G.addColorStop(0, 'rgba(255,255,255,.95)'); G.addColorStop(0.45, 'rgba(255,255,255,.4)'); G.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = G; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, r, a - q, a + q); g.fill(); } }), softRays = () => { const t = rayTex(); t.magFilter = 1006;   /* three's LinearFilter, which three.min.js does not name */ t.needsUpdate = true; return t; };
function createWork(world, put, say) {
  const mat = painted({ roughness: 0.38, metalness: 0.12 }), lit = glowing(), T = {}, root = new THREE.Group(); root.name = 'cast:making'; world.add(root); let fresh = true;
  const lay = (name, o) => { o.matrixAutoUpdate = false; o.frustumCulled = false; o.visible = false; root.add(o); return (T[name] = o); };
  const add = (name, make, m = mat) => { const B = new Prop(400); B.as(PLAIN); make(B); const o = B.mesh(m); if (T[name]) { root.remove(T[name]); T[name].geometry.dispose(); } for (const n of [1, 2]) if (T[name + n]) T[name + n].geometry = o.geometry; return lay(name, o); };
  for (const n in TOOLS) add(n, TOOLS[n]); add('glass', (B) => drinkGlass(B, 0xd8862e));
  add('fire', (B) => { B.lathe([[0, -0.6, 0xffb02e], [1.2, 0.5, 0xff7a10], [1.4, 1.5, 0xff8f18], [0.95, 3.4, 0xffa61e], [0, 6, 0xffb83a]], 8, 0xffb02e); }, lit); add('jet', (B) => B.lathe([[0.5, 0], [0.42, -1]], 6, 0xffffff), lit);
  /* beer crates, for whoever stands behind: sixteen of them, one draw call */
  const IDENT = new THREE.Matrix4(); const crates = new THREE.InstancedMesh(add('crate', (B) => { B.as(WOOD); for (const y of [0, 5.6, 11.2]) { for (const z of [-11, 11]) B.bx(-14, 14, y, y + 4.6, z - 0.7, z + 0.7, y === 5.6 ? 0xb9773c : 0xa5652f, { r: 0.2 }); for (const x of [-14, 14]) B.bx(x - 0.7, x + 0.7, y, y + 4.6, -11, 11, 0x96582a, { r: 0.2 }); } B.bx(-14, 14, 14.4, 16.2, -11.6, 11.6, 0xb9773c, { r: 0.2 }); }).geometry, mat, 16); root.remove(T.crate); delete T.crate; crates.visible = false; crates.frustumCulled = false; crates.count = 0; root.add(crates);
  /* specks: frost off the tin, leaf out of the glass, sparks off the peel. One draw call for all */
  const N = 40, bits = new THREE.InstancedMesh(add('bit', (B) => B.ball(0, 0, 0, 0.5, 0xffffff, 5, 3), lit).geometry, lit, N); root.remove(T.bit); delete T.bit; bits.setColorAt(0, new THREE.Color(1, 1, 1)); bits.frustumCulled = false; bits.visible = false; root.add(bits); const B = Array.from({ length: N }, () => ({ t: 9, n: 1, p: new THREE.Vector3(), v: new THREE.Vector3(), c: new THREE.Color(), s: 1, g: 0 })); let bi = 0;
  const flare = glow(0xff9a3a, 0.9, 0), halo = glow(0xffc86a, 3.2, 0), rays = new THREE.Sprite(new THREE.SpriteMaterial({ map: softRays(), color: 0xffd27a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })); rays.visible = halo.visible = flare.visible = false; root.add(flare, halo, rays);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), a = new THREE.Vector3(), b = new THREE.Vector3(), d = new THREE.Vector3(), s = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), yawM = new THREE.Matrix4();
  const at = (n, x, y, z, o) => o.localToWorld(n.set(x * U, y * U, z * U));
  let seed = 1, now = 0, ink = 0; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const speck = (from, vx, vy, vz, col, n, z, g) => { const o = B[bi = (bi + 1) % N]; o.p.copy(from); o.v.set(vx, vy, vz); o.c.setHex(col); o.t = 0; o.n = n; o.s = z; o.g = g; };
  /* A SET OF TOOLS for one pair of hands. Three of them: the same shapes, each in its own place. `n` is which */
  const kitOf = (n) => {
    const own = (name) => T[n ? name + n : name] || lay(name + n, new THREE.Mesh(T[name].geometry, T[name].material)), hand = new THREE.Vector3(), rim = new THREE.Vector3(), mouth = new THREE.Vector3(); let R = null, pop = 0;
    const show = (name, k, p) => { const o = own(name), z = U * TILE * ease(k * 1.6); o.visible = z > 0.0005; o.matrix.compose(p, q, s.set(z, z, z)); o.matrixWorldNeedsUpdate = true; }, facing = () => q.setFromRotationMatrix(yawM.makeRotationY(R.root.rotation.y));
    const kit = {
      frost: 0, leaf: 0, spark: 0,
      /* in a hand, turned its own way, a little off the palm */
      hold(name, S, k, x, y, z, rx, ry, rz) { R.root.updateMatrixWorld(true); S.hand.getWorldPosition(a); facing(); q.multiply(new THREE.Quaternion().setFromEuler(e.set(rx, ry, rz, 'ZXY'))); b.set(x, y, z).multiplyScalar(U * TILE).applyQuaternion(q); show(name, k, a.add(b)); if (name === 'tin') hand.copy(a); },
      /* let go of: up over the hand, turning */
      free(name, S, k, up, turn, rz) { R.root.updateMatrixWorld(true); S.hand.getWorldPosition(a); a.y += up * U; facing(); q.multiply(new THREE.Quaternion().setFromEuler(e.set(-0.5 + turn, 0, rz, 'ZXY'))); show(name, k, a); },
      stand(name, node, k, x, y, z) { R.root.updateMatrixWorld(true); at(a, x, y, z, node); facing(); rim.copy(a); rim.y += GLASS_H * U * TILE; show(name, k, a); },
      between(name, node, k, from, to) { R.root.updateMatrixWorld(true); at(a, ...from, node); at(b, ...to, node); q.setFromUnitVectors(Y, d.subVectors(b, a).normalize()); show(name, k, a); },
      /* its mouth at a spot, tipped over sideways */
      pour(name, node, k, p, tip) { R.root.updateMatrixWorld(true); at(a, ...p, node); mouth.copy(a); facing(); q.multiply(new THREE.Quaternion().setFromEuler(e.set(0.12, 0, -tip, 'ZXY'))); show(name, k, a); },
      stream(k, node, from, to) { const o = own('jet'); o.visible = k > 0.02; if (!o.visible) return; at(b, ...to, node); const h = Math.max(0.01, mouth.y - b.y), w = U * 2.8 * k * (1 + 0.12 * Math.sin(now * 40)); q.identity(); o.matrix.compose(mouth, q, s.set(w, h, w)); o.matrixWorldNeedsUpdate = true; },
      burn(k, S, small, big) { S.hand.getWorldPosition(a); facing(); b.set(-7.4, 4.6, 2).multiplyScalar(U).applyQuaternion(q); a.add(b); const o = own('fire'), f = 1 + 0.16 * Math.sin(now * 31) + 0.1 * Math.sin(now * 47), w = U * k * (small + big * 0.4) * f; q.setFromEuler(e.set(0, 0, 0.12 * Math.sin(now * 23))); o.visible = w > 0.001; o.matrix.compose(a, q, s.set(w, w * (1.2 + big * 0.2), w)); o.matrixWorldNeedsUpdate = true; hand.copy(a); flare.visible = true; flare.position.copy(a); flare.scale.setScalar(0.5 + big * 1.5); flare.material.opacity = k * (0.16 + big * 0.26); },
      /* somebody at one of the jobs: the pose, the tools, and what comes off them */
      work(kind, rig, k, t, dt) {
        R = rig; kit.frost = kit.leaf = kit.spark = 0; const f = { holdL: 1, holdR: kind === 'shake' ? 0 : 1, ...WORK[kind](rig, k, t, kit) }; pop += dt; if (say.calm()) return f;
        if (kit.frost > 0.5 && pop > 0.09) { pop = 0; speck(hand, (rnd() - 0.5) * 0.7, 0.3 + rnd() * 0.5, (rnd() - 0.2) * 0.7, rnd() > 0.5 ? 0xffffff : 0xbfe4ff, 0.45, 1.5, 2.4); }
        if (kit.leaf && pop > 0.25) { pop = 0; for (let i = 0; i < 5; i++) speck(rim, (rnd() - 0.5) * 0.7, 0.75 + rnd() * 0.5, (rnd() - 0.5) * 0.7, [0x5fce4a, 0x8fe06a, 0xffe07a][i % 3], 0.55, 2.1, 3.4); }
        if (kit.spark && pop > 0.05) { pop = 0; for (let i = 0; i < 2; i++) speck(hand, (rnd() - 0.5) * 1.2, rnd() * 1.1, (rnd() - 0.5) * 1.2, rnd() > 0.5 ? 0xffd24a : 0xff8a2a, 0.4, 1.5, 1.8); }
        return f;
      },
    }; return kit;
  };
  const kits = [0, 1, 2].map(kitOf); let shine = null;   // `shine`: whose light is on, and for how long
  for (const n of ['cloth', 'pad', 'pencil', 'glass', 'bottle', 'jet', 'tin', 'spoon', 'muddler', 'peel']) for (const i of [1, 2]) lay(n + i, new THREE.Mesh(T[n].geometry, T[n].material));
  return {
    heads: new Map(), root, kits, eureka,
    /* a new drink is in the glass */
    ink(c) { if (c === ink) return; ink = c; add('glass', (B2) => drinkGlass(B2, c)); add('jet', (B2) => B2.lathe([[0.5, 0], [0.42, -1]], 6, new THREE.Color(c).multiplyScalar(0.85).getHex()), lit); },
    /* once a frame, before anybody is drawn. True once, when there is something new for the card to be told of */
    begin(dt, time) {
      now = time; for (const n in T) T[n].visible = false; flare.visible = false;
      let n = 0; for (const o of B) { o.t += dt; if (o.t >= o.n) continue; o.v.y -= o.g * dt; o.p.addScaledVector(o.v, dt); const z = U * o.s * Math.sin(Math.min(1, (1 - o.t / o.n) * 1.6) * PI / 2); m.compose(o.p, q.identity(), s.set(z, z, z)); bits.setMatrixAt(n, m); bits.setColorAt(n++, o.c); }
      bits.count = n; bits.visible = n > 0; if (n) { bits.instanceMatrix.needsUpdate = true; bits.instanceColor.needsUpdate = true; }
      if (shine && (shine.t += dt) > 1.5) shine = null; const H = shine ? swell(shine.t, 1.5, 0.16, 0.5) : 0, h = shine && this.heads.get(shine.who);
      halo.visible = rays.visible = !!h && H > 0.01; if (h) { halo.position.set(h.x - 0.5, h.y - 0.1, h.z); halo.material.opacity = 0.42 * H; halo.scale.setScalar(2.4 + 1.1 * H); rays.position.set(h.x - 0.6, h.y - 0.05, h.z - 0.2); const z = say.calm() ? 3.1 : 3.1 * back(Math.min(1, shine.t / 0.3), 1.8); rays.scale.set(z, z, 1); rays.material.rotation = say.calm() ? 0 : time * 0.5; rays.material.opacity = 0.62 * H; }
      const f = fresh; fresh = false; return f;
    },
    light(who) { shine = { who, t: 0 }; },
    /* what stands on the counter in a box ([x0, x1, y0, y1, height]) is folded away into the bar, and the function given back unfolds it: it is one mesh with everything around it, so there is nothing to hide */
    fold([x0, x1, y0, y1, h]) {
      const was = [], a0 = W(x0), a1 = W(x1), b0 = Zof(y1), b1 = Zof(y0); root.parent.traverse(o => { const g = o.isMesh && !o.isInstancedMesh && o.visible && !o.matrixWorld.equals(IDENT) && o.position.lengthSq() < 1e-9 && o.geometry, p = g && g.attributes.position; if (!p || p.isInterleavedBufferAttribute) return; if (!g.boundingBox) g.computeBoundingBox(); const q = g.boundingBox; if (q.max.x < a0 || q.min.x > a1 || q.max.z < b0 || q.min.z > b1 || q.max.y < h || q.min.y > h + 1) return; const A = p.array, old = []; for (let i = 0; i < A.length; i += 3) if (A[i + 1] > h && A[i + 1] < h + 0.6 && A[i] > a0 && A[i] < a1 && A[i + 2] > b0 && A[i + 2] < b1) { old.push(i + 1, A[i + 1]); A[i + 1] = 0.6; } if (old.length) { p.needsUpdate = true; was.push([p, old]); } });
      return () => { for (const [p, old] of was) { for (let i = 0; i < old.length; i += 2) p.array[old[i]] = old[i + 1]; p.needsUpdate = true; } };
    },
    /* crates under whoever stands behind: [x, y, lift] of each */
    stack(list) { let n = 0; for (const [x, y, l] of list) for (let i = 0; i < Math.round(l / 0.33) && n < 16; i++) { m.compose(a.set(W(x), i * 0.33, Zof(y)), q.setFromEuler(e.set(0, PI / 2 + ((n * 7) % 5 - 2) * 0.05, 0)), s.set(U * 1.02, U * 1.02, U * 1.02)); crates.setMatrixAt(n++, m); } crates.count = n; crates.visible = n > 0; crates.instanceMatrix.needsUpdate = true; },
    spray(p, n, cols, up = 2.2, wide = 1.6) { for (let i = 0; i < n; i++) speck(p, (rnd() - 0.5) * wide, up * (0.5 + rnd() * 0.6), (rnd() - 0.5) * wide, cols[i % cols.length], 1.1 + rnd() * 0.6, 2.6, 2.2); },
  };
}

/* ================================================================ THE CLASSICS, drawn big. A row a drink: its glass, the color low and high, and what is in it */
const CLASSIC = {
  vodsoda: ['tall', '#cfe6ea', '#f3fbfb', 'ice3 fizz lime straw'], sour: ['rocks', '#d98a2c', '#f6c95e', 'ice1 foam cherry orange'], mule: ['copper', '#e4c47e', '#f7e6b4', 'crush mint lime'], whiskeyginger: ['tall', '#b8702a', '#f0c26a', 'ice3 fizz lemon'],
  gintonic: ['tall', '#bfe0d4', '#eefaf2', 'ice3 fizz lime sprig'], oldfash: ['rocks', '#a34d14', '#e39a3c', 'ice1 peel cherry'], rumcoke: ['tall', '#28110a', '#6a3216', 'ice3 fizz lime straw'], daiquiri: ['coupe', '#cfd977', '#f3f3c2', 'frost wheel'],
  martini: ['vee', '#d3dcc6', '#f7f8ea', 'olive frost'], mojito: ['tall', '#b9d58a', '#eef7d4', 'crush mint mint2 lime straw fizz'], manhattan: ['coupe', '#6f1a10', '#c0491f', 'cherrypick'], margarita: ['coupe', '#c2d264', '#eef2ae', 'salt wheel'],
  negroni: ['rocks', '#a3160f', '#ea4a26', 'ice1 orange'], cosmo: ['vee', '#d0305c', '#f98aa4', 'peel2'], espresso: ['vee', '#1c0d07', '#4a2512', 'crema beans'],
};
const ALIAS = { vodkasoda: 'vodsoda', whiskeysour: 'sour', sour2: 'sour', wsour: 'sour', moscowmule: 'mule', ginger: 'whiskeyginger', whiskyginger: 'whiskeyginger', gt: 'gintonic', gandt: 'gintonic', oldfashioned: 'oldfash', rumcola: 'rumcoke', cosmopolitan: 'cosmo', espressomartini: 'espresso', espmartini: 'espresso' };
/* each glass: the way round its inside (what is filled), its outline, where the drink's top is [left, right, y], and what it stands on */
const VESSEL = {
  tall: { in: 'M41 40h38l-3.600 66a6 6 0 0 1-6 5.600H50.600a6 6 0 0 1-6-5.600z', out: 'M37.500 18h45l-4.800 89a8 8 0 0 1-8 7.500H50.300a8 8 0 0 1-8-7.500z', top: [39, 81, 40], bot: 112 },
  rocks: { in: 'M31 62h58l-3.600 42a7 7 0 0 1-7 6.400H41.600a7 7 0 0 1-7-6.400z', out: 'M27 42h66l-5.500 64a9 9 0 0 1-9 8.500H41.500a9 9 0 0 1-9-8.500z', top: [29, 91, 62], bot: 110 },
  vee: { in: 'M30 40h60L63 70q-3 3-6 0z', out: 'M19 29h82L63.500 72q-3.500 4-7 0z', top: [28, 92, 40], bot: 72, stem: 74 },
  coupe: { in: 'M26 38h68c-1 17-14 28-34 28S27 55 26 38z', out: 'M22 29h76c1 24-15 41-38 41S21 53 22 29z', top: [25, 95, 38], bot: 66, stem: 70 },
  copper: { in: 'M30 40h52v8H30z', out: 'M27 34h58l-3 70a9 9 0 0 1-9 8.500H39a9 9 0 0 1-9-8.500z', top: [29, 83, 41], bot: 110 },
};
let artN = 0;
export function classicArt(id, ink) {
  id = ALIAS[id] || id; const D = CLASSIC[id] || (ink ? ['rocks', ink, ink, 'ice1'] : null); if (!D) return null;
  const [g, lo, hi, bits] = D, V = VESSEL[g], n = 'mwA' + (artN++), has = (w) => bits.split(' ').includes(w), [x0, x1, ty] = V.top, mid = (x0 + x1) / 2, cu = g === 'copper'; let inside = '', over = '', behind = '';
  const cube = (x, y, s, a) => '<g transform="translate(' + x + ' ' + y + ') rotate(' + a + ')"><rect x="' + -s / 2 + '" y="' + -s / 2 + '" width="' + s + '" height="' + s + '" rx="' + s * 0.17 + '" fill="#fff" opacity=".42"/><path d="M' + (-s * 0.36) + ' ' + (s * 0.2) + 'V' + (-s * 0.34) + 'H' + (s * 0.24) + '" fill="none" stroke="#fff" stroke-width="2.200" stroke-linecap="round" opacity=".85"/></g>';
  const leaf = (x, y, a, s = 1) => '<g transform="translate(' + x + ' ' + y + ') rotate(' + a + ') scale(' + s + ')"><path d="M0 0C-9-5-9-16 0-23 9-16 9-5 0 0z" fill="#45b552" stroke="#1d6a30" stroke-width="1.500"/><path d="M0-1V-18M0-7l-4-4M0-7l4-4M0-12l-3-3M0-12l3-3" stroke="#1d6a30" stroke-width="1.100" fill="none"/></g>';
  const slice = (x, y, r, rind, flesh, a = 0) => { let s = ''; for (let i = 0; i < 8; i++) { const b = i / 8 * TAU + 0.2, c = b + TAU / 8 - 0.13; s += '<path d="M' + (Math.cos((b + c) / 2) * 1.6).toFixed(1) + ' ' + (Math.sin((b + c) / 2) * 1.6).toFixed(1) + 'L' + (Math.cos(b) * r * 0.76).toFixed(1) + ' ' + (Math.sin(b) * r * 0.76).toFixed(1) + 'A' + r * 0.76 + ' ' + r * 0.76 + ' 0 0 1 ' + (Math.cos(c) * r * 0.76).toFixed(1) + ' ' + (Math.sin(c) * r * 0.76).toFixed(1) + 'z" fill="' + flesh + '"/>'; } return '<g transform="translate(' + x + ' ' + y + ') rotate(' + a + ')"><circle r="' + r + '" fill="' + rind + '"/><circle r="' + r * 0.86 + '" fill="#fff8dc"/>' + s + '</g>'; };
  const cherry = (x, y) => '<path d="M' + x + ' ' + (y - 5) + 'q2-12 12-15" fill="none" stroke="#6a3a1c" stroke-width="1.800" stroke-linecap="round"/><circle cx="' + x + '" cy="' + y + '" r="6.400" fill="#c3142c"/><path d="M' + (x - 3.4) + ' ' + (y - 1) + 'a3.600 3.600 0 0 1 3-3" fill="none" stroke="#ff9aa6" stroke-width="1.800" stroke-linecap="round"/>';
  if (has('ice3')) inside += cube(52, 55, 19, -12) + cube(68, 70, 19, 16) + cube(53, 88, 18, 8); if (has('ice1')) inside += cube(57, 80, 33, -9);
  if (has('crush')) for (let i = 0; i < 16; i++) inside += cube(x0 + 6 + (i * 37 % (x1 - x0 - 12)), (cu ? 36 : 46) + (i * 23 % (cu ? 10 : 58)), 8.5, i * 37 % 90);
  if (has('fizz')) for (let i = 0; i < 15; i++) inside += '<circle cx="' + (x0 + 6 + i * 31 % (x1 - x0 - 12)) + '" cy="' + (ty + 7 + i * 47 % (V.bot - ty - 12)) + '" r="' + (1 + i % 3 * 0.5) + '" fill="#fff" opacity=".8"/>';
  if (has('mint2')) inside += leaf(50, 82, -60, 0.75) + leaf(70, 98, 80, 0.7) + leaf(66, 62, 30, 0.7);
  if (has('foam')) inside += '<path d="M' + x0 + ' ' + ty + 'h' + (x1 - x0) + 'v8q-7 6-15 2t-16 2-15-2-16-1z" fill="#fff6e2"/>'; if (has('crema')) inside += '<path d="M20 38h80l-8 11q-32 7-64 0z" fill="#d9a566"/>';
  if (has('straw')) behind += '<path d="M' + (mid + 6) + ' 98L' + (mid + 19) + ' 4" stroke="#fff3df" stroke-width="5" stroke-linecap="round"/><path d="M' + (mid + 6) + ' 98L' + (mid + 19) + ' 4" stroke="#e8463c" stroke-width="5" stroke-dasharray="5 6"/>';
  if (has('lime')) over += slice(x1 - 1, cu ? 31 : 19, 11.5, '#5fa82e', '#c4e87a', 20); if (has('lemon')) over += slice(x1 - 1, 19, 11.5, '#e8b91c', '#ffe97a', 20); if (has('wheel')) over += slice(x1 - 2, 29, 11.5, '#5fa82e', '#c4e87a', 10); if (has('orange')) over += slice(x1 - 4, 42, 13, '#f07d14', '#ffb74a', 10);
  if (has('mint')) over += leaf(cu ? 44 : 50, cu ? 38 : 26, -34, 1.05) + leaf(cu ? 50 : 56, cu ? 40 : 28, 4, 1.15) + leaf(cu ? 56 : 62, cu ? 38 : 26, 38, 0.95); if (has('sprig')) over += '<path d="M46 40Q44 20 38 6" fill="none" stroke="#3c7a46" stroke-width="2.200" stroke-linecap="round"/>' + [10, 16, 22, 28].map(y => '<path d="M' + (39.5 + (y - 10) * 0.22) + ' ' + y + 'l-7-5M' + (39.5 + (y - 10) * 0.22) + ' ' + y + 'l7-6" stroke="#4e9a58" stroke-width="2.600" stroke-linecap="round"/>').join('');
  if (has('peel')) over += '<path d="M40 60c-2-14 10-22 18-13s-4 17-9 9 6-20 19-20" fill="none" stroke="#f58a1c" stroke-width="5" stroke-linecap="round"/><path d="M40 60c-2-14 10-22 18-13s-4 17-9 9 6-20 19-20" fill="none" stroke="#ffd89a" stroke-width="1.500" stroke-linecap="round"/>'; if (has('peel2')) over += '<path d="M84 34c12-4 16-16 8-18s-9 10-1 11 14-5 13-13" fill="none" stroke="#f58a1c" stroke-width="4" stroke-linecap="round"/>';
  if (has('cherry')) over += cherry(has('peel') ? 74 : 44, has('foam') ? 60 : 56); if (has('cherrypick')) over += '<path d="M34 24l46 24" stroke="#d9b25a" stroke-width="2.200" stroke-linecap="round"/>' + cherry(60, 38);
  if (has('olive')) over += '<path d="M36 20l40 36" stroke="#d9c08a" stroke-width="2.200" stroke-linecap="round"/><ellipse cx="59" cy="41" rx="7.500" ry="6.400" transform="rotate(42 59 41)" fill="#8f9e3c"/><circle cx="64" cy="45" r="2.600" fill="#d8402a"/><path d="M54 38q2-3 5-3" stroke="#cfdc8a" stroke-width="1.800" fill="none" stroke-linecap="round"/>';
  if (has('beans')) over += [[54, 0], [64, 40], [59, -50]].map(([x, a], i) => '<g transform="translate(' + x + ' ' + (41 + (i === 2 ? 3.5 : 0)) + ') rotate(' + a + ')"><ellipse rx="4.600" ry="3" fill="#3a1c0c"/><path d="M-3.600 0q3.600-1.600 7.200 0" stroke="#8a5428" stroke-width="1" fill="none"/></g>').join('');
  const stem = V.stem ? '<path d="M60 ' + V.stem + 'V110M40 113q20-7 40 0z" fill="#e9f4f8" stroke="#eef7fa" stroke-width="3.200" stroke-linejoin="round" stroke-linecap="round" fill-opacity=".5"/>' : '';
  const body = '<clipPath id="' + n + 'c"><path d="' + V.in + '"/></clipPath><g clip-path="url(#' + n + 'c)"><path d="' + V.in + '" fill="url(#' + n + 'l)"/>' + inside + '</g><ellipse cx="' + mid + '" cy="' + ty + '" rx="' + (x1 - x0) / 2 * 0.95 + '" ry="' + (V.stem ? 3.2 : 3.6) + '" fill="' + (has('foam') ? '#fffaf0' : has('crema') ? '#e9bd84' : hi) + '"/>';
  const outline = cu ? '<path d="M84 50h9a8 8 0 0 1 8 8v16a8 8 0 0 1-8 8H82" fill="none" stroke="#e8975a" stroke-width="6"/><path d="M30 46h52l-2.500 58a7 7 0 0 1-7 6.500h-33a7 7 0 0 1-7-6.500z" fill="url(#' + n + 'k)"/><path d="M36 54l2 48M43 52l1 54" stroke="#ffd9ae" stroke-width="3" stroke-linecap="round" opacity=".6"/>' + [0, 1, 2, 3, 4, 5, 6, 7].map(i => '<circle cx="' + (52 + i % 4 * 8) + '" cy="' + (62 + (i >> 2) * 18 + i % 2 * 9) + '" r="3" fill="#a8501f" opacity=".35"/>').join('') + '<path d="' + V.out + '" fill="none" stroke="#ffc48e" stroke-width="2.600"/>'
    : '<path d="' + V.out + '" fill="#dff3fb" fill-opacity=".13" stroke="#f3fafc" stroke-width="2.800" stroke-linejoin="round"/><path d="' + (V.stem ? 'M' + (x0 + 9) + ' ' + (ty + 5) + 'l9 11' : 'M' + (x0 + 7) + ' ' + (ty + 8) + 'l1.500 ' + (V.bot - ty - 24)) + '" stroke="#fff" stroke-width="3.600" stroke-linecap="round" opacity=".6"/>';
  return '<svg viewBox="0 0 120 120" aria-hidden="true"><defs><linearGradient id="' + n + 'l" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="' + lo + '"/><stop offset="1" stop-color="' + hi + '"/></linearGradient><linearGradient id="' + n + 'k" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#d8783c"/><stop offset=".35" stop-color="#f2a468"/><stop offset="1" stop-color="#9c481a"/></linearGradient></defs><ellipse cx="60" cy="115" rx="' + (V.stem ? 25 : 30) + '" ry="3.500" fill="#000" opacity=".3"/>'
    + behind + stem + body + outline + (has('salt') ? '<path d="M22 29h76" stroke="#fff" stroke-width="5.500" stroke-linecap="round" stroke-dasharray=".1 5.200"/><path d="M24 31h72" stroke="#dfe9ee" stroke-width="3" stroke-linecap="round" stroke-dasharray=".1 4"/>' : '') + (has('frost') ? '<path d="M' + (x1 - 16) + ' ' + (ty + 6) + 'l-6 9" stroke="#fff" stroke-width="2.200" stroke-linecap="round" opacity=".5"/>' : '') + over + '</svg>';
}

/* ================================================================ THE SOUNDS, on sound.js's own bench (`band`), so the mute switch has them all */
export function createNoises(sound) {
  /* all of them go through one tap of their own (`bus`), so a skip shuts off what is still to come of a drumroll or a held breath. A hiss of their own too: the one in sound.js goes round the tap */
  let bus = null, hiss = null;
  const on = (fn) => sound.band((ac, out, tone) => {
    if (!bus) { bus = ac.createGain(); bus.connect(out); } const to = bus; if (!hiss) { hiss = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    fn(ac.currentTime + 0.01, (f, t, n, type, v) => tone(f, t, n, type, v, to), (t, n, f, v, type) => { const s = ac.createBufferSource(), q = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = hiss; s.loop = true; q.type = type || 'highpass'; q.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + n); s.connect(q).connect(g).connect(to); s.start(t, Math.random() * 1.5); s.stop(t + n + 0.05); });
  });
  const roll = (hits, len, vol) => on((t, tone, burst) => { for (let i = 0; i < hits; i++) { const k = i / hits, v = vol * (0.25 + 0.75 * k * k); burst(t + k * len, 0.05, 1500 + (i % 3) * 260, v, 'bandpass'); if (i % 2) burst(t + k * len, 0.07, 210, v * 1.3, 'lowpass'); } });
  return {
    quiet() { if (!bus) return; const b = bus; bus = null; b.gain.setTargetAtTime(0, b.context.currentTime, 0.015); setTimeout(() => b.disconnect(), 200); },
    /* ice in a tin: a rattle on the way out and a duller one on the way back */
    shake: (n = 6) => on((t, tone, burst) => { for (let i = 0; i < n; i++) { const a = t + i * 0.119; burst(a, 0.045, i % 2 ? 3300 : 4700, 0.075, 'bandpass'); burst(a + 0.018, 0.03, 7200, 0.03); tone(i % 2 ? 1480 : 1760, a, 0.04, 'triangle', 0.008); } }),
    catch: () => on((t, tone, burst) => { burst(t, 0.06, 900, 0.13, 'bandpass'); tone(1175, t, 0.12, 'triangle', 0.03); burst(t + 0.02, 0.09, 5200, 0.05); }),
    stir: () => on((t, tone) => { for (let i = 0; i < 5; i++) { const f = 2300 + (i * 3 % 5) * 130; tone(f, t + i * 0.2, 0.13, 'sine', 0.022); tone(f * 2.7, t + i * 0.2, 0.05, 'sine', 0.007); } }),
    muddle: () => on((t, tone, burst) => { for (let i = 0; i < 3; i++) { const a = t + i * 0.69; tone(150 - i * 8, a, 0.09, 'sine', 0.09); burst(a, 0.08, 480, 0.12, 'lowpass'); burst(a + 0.05, 0.12, 2300, 0.03, 'bandpass'); } }),
    flame: () => on((t, tone, burst) => { burst(t, 0.05, 3800, 0.06, 'bandpass'); burst(t + 0.05, 0.42, 620, 0.17, 'bandpass'); burst(t + 0.09, 0.5, 210, 0.16, 'lowpass'); for (let i = 0; i < 6; i++) burst(t + 0.18 + i * i * 0.018, 0.015, 4200, 0.04); }),
    pour: () => on((t, tone, burst) => { for (let i = 0; i < 9; i++) { burst(t + i * 0.13, 0.17, 900 + i * 110, 0.028, 'bandpass'); tone(420 + i * 34 + (i % 2) * 60, t + i * 0.13, 0.06, 'sine', 0.012); } }),
    /* a point lands: each stat has a note, a chord between them, and points close together climb */
    point: (i, run) => on((t, tone, burst) => { const f = [523.3, 659.3, 784, 987.8][i] * Math.pow(2, [0, 2, 4, 7, 9, 12][Math.min(5, run)] / 12); tone(f, t, 0.24, 'sine', 0.075); tone(f * 2.01, t, 0.12, 'triangle', 0.022); burst(t, 0.02, 2600, 0.04, 'bandpass'); }),
    hop: () => on((t, tone) => { tone(620, t, 0.07, 'sine', 0.03); tone(930, t + 0.05, 0.09, 'sine', 0.03); }),
    /* a breath in, and the light goes on */
    inspired: () => on((t, tone, burst) => { burst(t, 0.3, 2600, 0.035, 'bandpass'); [523.3, 659.3, 784, 1046.5, 1318.5].forEach((f, i) => { tone(f, t + 0.1 + i * 0.062, 0.6, 'triangle', 0.075); tone(f * 2, t + 0.1 + i * 0.062, 0.35, 'sine', 0.022); }); for (const f of [523.3, 784, 1318.5, 2093]) tone(f, t + 0.45, 1.1, 'sine', 0.03); for (let i = 0; i < 6; i++) tone(2637 + i * 350, t + 0.5 + i * 0.05, 0.16, 'sine', 0.012); }),
    sip: (n) => on((t, tone, burst) => { burst(t, 0.16, 1900 + n * 160, 0.05, 'bandpass'); tone(2350 + n * 120, t + 0.3, 0.14, 'sine', 0.03); }),
    /* a held breath: a heart, twice and twice again, a little quicker each time, and then nothing */
    breath: (len) => on((t, tone, burst) => { burst(t, 0.5, 520, 0.05, 'lowpass'); for (let a = 0.15, g = 0.72; a < len - 0.3; a += g, g *= 0.86) { tone(62, t + a, 0.13, 'sine', 0.26); tone(54, t + a + 0.17, 0.12, 'sine', 0.17); } }),
    /* and it is gone: two notes down, and somebody laughs */
    lost: (n = 0) => on((t, tone, burst) => { tone(392, t, 0.2, 'triangle', 0.085); tone(294, t + 0.2, 0.42, 'triangle', 0.085); for (let i = 0; i < 5; i++) { const f = (n % 2 ? 250 : 330) * (1 - i * 0.055); tone(f, t + 0.62 + i * 0.13, 0.085, 'triangle', 0.05); burst(t + 0.62 + i * 0.13, 0.07, f * 4, 0.03, 'bandpass'); } }),
    /* closer to the best one yet: a glass rubbed on its rim, higher the nearer it gets */
    near: (k) => on((t, tone) => { const f = 880 + 620 * k; tone(f, t, 0.5, 'sine', 0.018 + 0.026 * k); tone(f * 1.5, t + 0.04, 0.4, 'sine', 0.01); }),
    /* past it: a bell, and the room says so */
    best: () => on((t, tone, burst) => { [1046.5, 1318.5, 1568].forEach((f, i) => { tone(f, t + i * 0.07, 0.7, 'triangle', 0.07); tone(f * 2, t + i * 0.07, 0.3, 'sine', 0.02); }); for (let i = 0; i < 14; i++) burst(t + 0.14 + i * 0.055, 0.03, 1300 + (i * 317 % 900), 0.045, 'bandpass'); }),
    found: () => on((t, tone) => { [587.3, 740, 880, 1174.7].forEach((f, i) => { tone(f, t + i * 0.1, 0.8, 'triangle', 0.1); tone(f * 1.5, t + i * 0.1, 0.4, 'sine', 0.025); }); }),
    drumroll: (len) => { roll(Math.round(len * 21), len, 0.17); },
    /* the cymbal, the drum under it and a short fanfare in the major */
    win: () => on((t, tone, burst) => { burst(t, 1.5, 5200, 0.17); burst(t, 0.22, 140, 0.4, 'lowpass'); tone(65, t, 0.4, 'sine', 0.24); [[0, 392], [0.14, 392], [0.28, 392], [0.42, 523.3], [0.75, 659.3], [1.0, 784], [1.25, 1046.5]].forEach(([a, f], i) => { for (const [m2, v] of [[1, 0.09], [0.75, 0.05], [2, 0.022]]) tone(f * m2, t + a, i === 6 ? 1.6 : 0.3, 'triangle', v); }); burst(t + 0.2, 2.6, 1500, 0.1, 'bandpass'); }),
    /* somebody else's night: a cymbal, a wink on two low notes, and they clap all the same */
    lose: () => on((t, tone, burst) => { burst(t, 1.1, 5200, 0.12); burst(t, 0.2, 140, 0.3, 'lowpass'); [[0.5, 392], [0.78, 370], [1.06, 349.2], [1.34, 329.6]].forEach(([a, f], i) => { tone(f, t + a, i === 3 ? 0.9 : 0.26, 'triangle', 0.09); tone(f / 2, t + a, i === 3 ? 0.9 : 0.26, 'triangle', 0.06); }); for (let i = 0; i < 26; i++) burst(t + 0.3 + i * 0.075, 0.03, 1300 + (i * 317 % 900), 0.05, 'bandpass'); }),
    knock: (p) => on((t, tone, burst) => { tone(196 * Math.pow(2, (5 - p) * 2 / 12), t, 0.3, 'triangle', 0.13); burst(t, 0.09, 320, 0.2, 'lowpass'); burst(t, 0.3, 4200, 0.04); }),
  };
}

/* ================================================================ ON THE GLASS OF THE SCREEN: the rack, the points, the words, the cards */
const CSS = `
#mw,#mwScene{font-family:Figtree,system-ui,sans-serif}
#mw{position:fixed;inset:0;z-index:7;pointer-events:none;overflow:hidden}body.home #mw,body.home #mwScene,body.home #mwCard{visibility:hidden}body.mwOn>*:not(#view):not(#mw):not(#mwScene):not(#mwDip):not(#mwCard){visibility:hidden}
.mwRack{position:absolute;display:flex;gap:2px;padding:4px 7px 4px;border-radius:9px;transform-origin:50% 0;visibility:hidden;--w:21px;--h:23px}
.mwCell{position:relative;display:flex;flex-direction:column;align-items:center;gap:1px;min-width:29px;transform-origin:50% 100%}
.mwGl{position:relative;width:var(--w);height:var(--h);overflow:hidden;border-radius:2px 2px 6px 6px;background:rgba(10,6,4,.5);box-shadow:inset 0 0 0 1.5px rgba(255,248,232,.72),inset 0 3px 0 rgba(255,255,255,.1);clip-path:polygon(0 0,100% 0,90% 100%,10% 100%)}
.mwGl s{position:absolute;left:-30%;right:-30%;top:0;height:140%;background:linear-gradient(180deg,rgba(255,255,255,.62) 0 1.5px,rgba(255,255,255,.12) 1.5px 5px,transparent 12px),var(--c);transform:translateY(80%)}
.mwGl u{position:absolute;left:0;right:0;height:0;border-top:2px dashed #fff3df;display:none;z-index:1;filter:drop-shadow(0 1px 0 rgba(30,12,4,.8))}.mwCell.past .mwGl u{border-top:2px solid #ffd35a}
.mwFlag{position:absolute;left:50%;bottom:calc(100% + 5px);display:none;white-space:nowrap;padding:2px 8px 3px;border-radius:10px;background:var(--c);color:#2a1408;font:900 15px/18px Figtree,system-ui,sans-serif;box-shadow:0 0 0 2px #2a1408;transform-origin:50% 100%}.mwFlag.gold{background:#ffd35a}
.mwGl::after{content:"";position:absolute;left:18%;top:14%;width:2px;height:58%;border-radius:2px;background:rgba(255,255,255,.55)}
.mwCell span{display:flex;align-items:center;gap:1px;font:850 12px/14px Figtree,system-ui,sans-serif;color:#fff3df;font-variant-numeric:tabular-nums}.mwCell svg{width:12px;height:12px;color:var(--c);stroke-width:2.500}.mwLb{display:flex;flex-direction:column;align-items:center}.mwLb em{font:800 15px/17px Figtree,system-ui,sans-serif;color:#fff3df}
.mwPt{position:absolute;left:-15px;top:-15px;width:30px;height:30px;border-radius:50%;display:none;align-items:center;justify-content:center;color:#2a1408;background:radial-gradient(circle at 34% 28%,#fff 0 9%,rgba(255,255,255,.5) 16%,transparent 40%),var(--c);box-shadow:0 0 0 2px rgba(34,16,8,.85),0 0 15px 1px var(--c);will-change:transform}
.mwPt svg{width:21px;height:21px}.mwPt.big{width:34px;height:34px;left:-17px;top:-17px}.mwPt b{position:absolute;right:-8px;top:-7px;font:900 12px/16px Figtree,system-ui,sans-serif;color:#fff;background:#2a1408;border-radius:8px;padding:0 4px}
.mwDot{position:absolute;left:-3px;top:-3px;width:6px;height:6px;border-radius:50%;background:var(--c);display:none}
.mwSay{position:absolute;left:0;top:0;display:none;white-space:nowrap;font:900 27px/1 Fraunces,Georgia,serif;color:#ffe08a;-webkit-text-stroke:5px #3a1a08;paint-order:stroke fill;filter:drop-shadow(0 3px 5px rgba(0,0,0,.55))}.mwSay i{display:inline-block;font-style:normal;transform-origin:50% 100%}
#mwScene{position:fixed;inset:0;z-index:32;display:none}#mwScene.on{display:block}#mwTap{position:absolute;inset:0;width:100%;height:100%;border:0;padding:0;background:none;cursor:pointer;-webkit-tap-highlight-color:transparent}
#mwTap span{position:absolute;right:calc(14px + env(safe-area-inset-right,0px));top:calc(14px + var(--st,0px));min-width:44px;min-height:44px;padding:0 16px;border-radius:22px;display:flex;align-items:center;font:800 14px Figtree,system-ui,sans-serif;color:#fff3df}
#mwStage{position:absolute;inset:0;pointer-events:none}#mwDip{position:fixed;inset:0;z-index:33;pointer-events:none;opacity:0;display:none;background:radial-gradient(ellipse at 50% 45%,#2a160c,#120906 75%)}
#mwScene.ses #mwStage{z-index:1}#mwScene.ses #mwTap span{display:none}
.mwRack.big{--w:40px;--h:46px;gap:8px;padding:10px 16px 8px;border-radius:13px;left:50%;bottom:calc(26px + var(--sb,0px))}.mwRack.big .mwCell{min-width:56px;gap:3px}.mwRack.big .mwGl{border-radius:3px 3px 10px 10px}.mwRack.big span{font-size:19px;line-height:21px;gap:3px}.mwRack.big svg{width:18px;height:18px}
.mwTitle{position:absolute;left:0;right:0;text-align:center;font:900 25px/1.15 Fraunces,Georgia,serif;color:#fff3df;text-shadow:0 2px 0 #3a1a08,0 3px 14px rgba(0,0,0,.7);padding:0 20px}
.mwTag{position:absolute;left:0;top:0;display:none;align-items:center;gap:5px;white-space:nowrap;padding:6px 12px 6px 8px;border-radius:14px;background:#fff6e4;color:#33190c;font:850 15px/18px Figtree,system-ui,sans-serif;box-shadow:0 0 0 2px #33190c,0 5px 12px rgba(0,0,0,.45);transform-origin:50% 100%}.mwTag svg{width:19px;height:19px;border-radius:50%;background:var(--c);padding:2px}.mwTag.dn{transform-origin:50% 0}.mwTag.dn::after{bottom:auto!important;top:-6px;box-shadow:-2px -2px 0 #33190c!important}.mwTag::after{content:"";position:absolute;left:var(--tip,50%);bottom:-6px;width:10px;height:10px;margin-left:-5px;transform:rotate(45deg);background:#fff6e4;box-shadow:2px 2px 0 #33190c}
#mwCard{position:fixed;inset:0;z-index:34;display:none;align-items:center;justify-content:center;border:0;background:radial-gradient(ellipse at 50% 45%,rgba(40,20,8,.72),rgba(8,4,2,.86));cursor:pointer;padding:16px;font-family:Figtree,system-ui,sans-serif}
#mwCard .in{position:relative;width:min(340px,100%);max-height:calc(100% - 8px);overflow:hidden auto;border-radius:20px;padding:16px 18px 16px;text-align:center;color:#fff3df;display:flex;flex-direction:column;align-items:center}
#mwCard .art{position:relative;width:190px;height:178px;display:flex;align-items:center;justify-content:center;gap:0;margin:-4px 0 2px}#mwCard .art>i{position:absolute;inset:-30px;border-radius:50%;background:repeating-conic-gradient(rgba(255,214,120,.3) 0 9deg,transparent 9deg 22.500deg);-webkit-mask:radial-gradient(circle,#000 18%,transparent 66%);mask:radial-gradient(circle,#000 18%,transparent 66%)}
#mwCard .art>svg,#mwCard .art>u{position:relative;width:168px;height:168px;filter:drop-shadow(0 8px 8px rgba(0,0,0,.45))}#mwCard .art.two>svg,#mwCard .art.two>u{width:112px;height:112px;margin:0 -4px}#mwCard .art.many>svg,#mwCard .art.many>u{width:82px;height:82px;margin:0 -7px}#mwCard .art u svg{width:100%;height:100%}
#mwCard small{font:850 12px/16px Figtree,system-ui,sans-serif;letter-spacing:.08em;text-transform:uppercase;color:#ffcf86}#mwCard h2{margin:2px 0 4px;font:900 27px/1.1 Fraunces,Georgia,serif;color:#fff3df;text-wrap:balance}#mwCard p{margin:0 0 10px;font-weight:650;font-size:15px;line-height:1.4;color:#f1dcbd;text-wrap:pretty}
#mwCard .news{width:100%;box-sizing:border-box;border-radius:13px;background:rgba(20,10,5,.42);box-shadow:inset 0 0 0 1px rgba(255,214,140,.22);padding:10px 8px 11px;margin-bottom:12px}#mwCard .news b{display:block;font:800 16px/1.3 Figtree,system-ui,sans-serif;text-wrap:balance}#mwCard .news div{display:flex;justify-content:center;flex-wrap:wrap;gap:8px;margin-bottom:7px}#mwCard .news i{color:#5a2c10;width:48px;height:48px;border-radius:12px;background:#fff1d6;display:flex;align-items:center;justify-content:center;box-shadow:inset 0 -3px 0 rgba(120,70,20,.22),0 2px 5px rgba(0,0,0,.35)}#mwCard .news.alone i{width:74px;height:74px;border-radius:17px}#mwCard .news i svg{width:76%;height:76%}
#mwCard .ok{min-width:150px;min-height:48px;border:0;border-radius:24px;font:850 17px Figtree,system-ui,sans-serif;color:#3a1c08;background:linear-gradient(180deg,#ffd27a,#f0a53a);box-shadow:inset 0 1px 0 rgba(255,255,255,.6),0 4px 0 #9a5a18,0 8px 16px rgba(0,0,0,.4);cursor:pointer}
@media (orientation:landscape) and (max-height:520px){.mwRack.big{--w:30px;--h:32px;padding:7px 12px 5px;bottom:calc(10px + var(--sb,0px))}.mwTitle{font-size:21px}
 #mwScene .mwTitle{text-align:left}#mwCard .in{width:min(560px,100%);display:grid;grid-template-columns:auto 1fr;column-gap:16px;padding:14px 18px;justify-items:center}#mwCard .art{grid-row:1/span 6;align-self:center}#mwCard .in.plain{display:flex}#mwCard .news{margin-bottom:9px}#mwCard h2{font-size:23px}}
@media (min-width:900px) and (min-height:521px){.mwSay{font-size:38px}.mwTitle{font-size:38px}.mwTag{font-size:18px;line-height:22px}
 .mwRack.big{--w:52px;--h:60px}.mwRack.big .mwCell{min-width:76px}.mwRack.big span{font-size:23px;line-height:26px}.mwLb em{font-size:18px;line-height:22px}#mwTap span{font-size:16px}#mwCard .in{width:400px;padding:22px 26px}#mwCard h2{font-size:32px}#mwCard p{font-size:16px}#mwCard small{font-size:15px;line-height:20px}#mwCard .news b{font-size:17px}}`;
const div = (cls, on, html = '') => { const e = document.createElement('div'); e.className = cls; e.innerHTML = html; if (on) on.appendChild(e); return e; };
const css = (el, k, v) => { if (el['_' + k] !== v) { el['_' + k] = v; el.style[k] = v; } };

/* THE RACK: four little glasses that fill, each with its picture, its number and its plain word (the same one the maker and the critics use). Used small under the plaques and big at the tasting */
function createRack(on, cls) {
  const el = div('mwRack wood ' + cls, on); el.setAttribute('aria-hidden', 'true');
  const C = STATS.map(k => { const c = div('mwCell', el, '<div class="mwGl"><s></s><u></u></div><div class="mwLb"><span>' + STAT[k][2] + '<b>0</b></span><em>' + STAT[k][0] + '</em></div>'); c.style.setProperty('--c', STAT[k][1]); return { el: c, gl: c.firstChild, s: c.querySelector('s'), n: c.querySelector('b'), u: c.querySelector('u'), line: -1, lv: 0, v: 0, tilt: 0, tv: 0, hit: 9, num: null }; });
  let k = 0, dy = 0, dyTo = 0;
  return { el, get open() { return k; }, down(px) { dyTo = px; },
    /* the middle of a glass's mouth, on the screen */
    mouth(i) { const r = C[i].gl.getBoundingClientRect(); return r.width ? [r.left + r.width / 2, r.top + 3] : [innerWidth - 40, 80]; },
    hit(i, v) { const c = C[i]; c.hit = 0; c.v += 0.9 + Math.min(1.4, v * 0.12); c.tv += (i % 2 ? 1 : -1) * (150 + Math.min(150, v * 16)); },
    /* THE LINE TO BEAT, a scratch round each glass at the best one so far. `near` 0 to 1 lights it. Under 0: it has been passed, and it is gold */
    line(i, x, near) { const c = C[i]; if (x !== c.line) { c.line = x; css(c.u, 'display', x > 0 ? 'block' : 'none'); css(c.u, 'top', ((1 - 0.924 * fillOf(x)) * 100).toFixed(2) + '%'); } c.el.classList.toggle('past', near < 0); css(c.u, 'opacity', (near < 0 ? 1 : 0.5 + near * 0.5).toFixed(2)); css(c.gl, 'boxShadow', near > 0.02 ? 'inset 0 0 0 1.5px rgba(255,248,232,.72),0 0 ' + (4 + near * 16).toFixed(1) + 'px ' + (near * 3).toFixed(1) + 'px ' + STAT[STATS[i]][1] : ''); },
    /* a word that hangs over a glass: what it got, or that it is the best yet */
    flag(i, text, gold) { const c = C[i]; if (!c.f) c.f = div('mwFlag', c.el); c.f.textContent = text; c.f.classList.toggle('gold', !!gold); c.ft = 0; css(c.f, 'display', text ? 'block' : 'none'); },
    snap(vals) { C.forEach((c, i) => { c.lv = fillOf(vals[i]); c.v = 0; }); },
    step(dt, want, vals, calm) {
      const was = k; k = clamp(k + (want ? dt / 0.42 : -dt / 0.3)); dy += (dyTo - dy) * Math.min(1, dt * 9); if (!k) { if (was) css(el, 'visibility', 'hidden'); return; } css(el, 'visibility', 'visible');
      const big = /big/.test(cls), e = want ? back(k, 1.2) : ease(k); css(el, 'opacity', String(Math.min(1, k * 2.4).toFixed(3))); css(el, 'transform', (big ? 'translateX(-50%) translateY(' + ((1 - e) * 40).toFixed(2) + 'px)' : 'translateY(' + ((1 - e) * -14 + dy).toFixed(2) + 'px)') + (calm ? '' : ' scale(' + mix(0.9, 1, e).toFixed(4) + ',' + mix(0.55, 1, e).toFixed(4) + ')'));
      C.forEach((c, i) => {
        const to = Math.max(vals[i] > 0 ? 0.07 : 0, fillOf(vals[i])); for (let h = dt; h > 0; h -= 0.012) { const q = Math.min(h, 0.012); c.v += ((to - c.lv) * 130 - c.v * 13) * q; c.lv += c.v * q; c.tv += (-c.tilt * 190 - c.tv * 6.5) * q; c.tilt += c.tv * q; } if (calm) { c.lv = to; c.tilt = 0; }
        if (c.f && c.ft != null) { c.ft += dt; css(c.f, 'transform', 'translateX(-50%) scale(' + (calm ? 1 : Math.max(0.01, back(Math.min(1, c.ft / 0.3), 2.2))).toFixed(3) + ')'); } c.hit += dt; css(c.s, 'transform', 'translateY(' + (71.4 - clamp(c.lv, 0, 1.03) * 66).toFixed(2) + '%) rotate(' + clamp(c.tilt, -16, 16).toFixed(2) + 'deg)');
        const h = c.hit < 0.42 && !calm ? c.hit / 0.42 : 1, b = h < 1 ? Math.sin(h * PI * 2.2) * (1 - h) : 0; css(c.el, 'transform', 'scale(' + (1 + b * 0.14).toFixed(4) + ',' + (1 - b * 0.12).toFixed(4) + ')'); css(c.n, 'color', c.hit < 0.5 ? STAT[STATS[i]][1] : '');
        const n = Math.round(vals[i]); if (n !== c.num) { c.num = n; c.n.textContent = n; }
      });
    } };
}

/* what a pub in the middle of a drink looks like, in plain words. The rules' own shapes are read HERE and nowhere else in the drawing */
export const READ = {
  /* Awards Night, or null. The rules say { id, nm, c, rivals: [{ name, c }], won, pay, beat? }, or { none: 1 } with nothing to enter: no scene then */
  award: (S, cfg, tint) => {
    const A = S.result && S.result.awards; if (!A || A.none || !A.rivals) return null; const d = (S.lab && S.lab.d || []).find(q => q.id === A.id) || {}, c = cfg && cfg.drinks[A.id];
    let ink = c && c.color; if (!ink && d.b && tint) try { ink = tint(R9.recipeOf(d)); } catch (_) {} return { won: READ.won(S), pay: A.pay, beat: A.beat, entries: [{ name: S.layout && S.layout.name || 'The Corner Tap', drink: A.nm, score: A.c, mine: 1, glass: d.g || (c && c.glass), ink: /^#[0-9a-f]{6}$/i.test(ink || '') ? parseInt(ink.slice(1), 16) : undefined }, ...A.rivals.map(r => ({ name: r.name, score: r.c }))] };
  },
  /* the session just run, or null: nothing to watch */
  session: (S) => { const w = S.lw, L = S.lab; if (!w || !w.beats || w.auto || !L) return null; const p = [L.p, L.q].find(o => o && o.id === w.id); return { lw: w, way: wayOf(p), best: R9.bestSoFar(L) }; },
  /* how many trophies stand in the pub */
  won: (S) => (S.lab && S.lab.tr || []).length,
};
/* the five ways, as an ingredient's picture is drawn, and what a card calls them */
const WAY_PIC = (d) => '<svg viewBox="0 0 24 24" aria-hidden="true">' + d + '</svg>';
const WAYS_ART = {
  build: ['Building', WAY_PIC('<path d="M6 7h12l-1.500 14h-9z" fill="#dcebf2"/><path d="M6.900 14h10.200l-.7 6.200H7.600z" fill="#e39a3c"/><path d="M12 1.500l2.600 4.200a2.700 2.700 0 1 1-5.200 0z" fill="#e8862e"/>')],
  shake: ['Shaking', WAY_PIC('<path d="M9.500 2h5v3h-5z" fill="#8a949e"/><path d="M8 5h8l1.500 4.500h-11z" fill="#c3ccd4"/><path d="M6.500 10h11L16 22H8z" fill="#a9b4be"/><path d="M8.300 11.500h2l.6 9H9.300z" fill="#eef4f8"/><path d="M3 8v6M21 8v6" stroke="#e8862e" stroke-width="1.800" stroke-linecap="round"/>')],
  stir: ['Stirring', WAY_PIC('<path d="M5 9h12l-1.200 12.500H6.200z" fill="#dcebf2"/><path d="M5.500 13h11l-.8 7.600H6.300z" fill="#c9622c"/><path d="M19.500 2L10 18" stroke="#8a949e" stroke-width="2" stroke-linecap="round"/><path d="M7.500 15.500c2 1.600 5 1.600 7 0" fill="none" stroke="#ffd9a0" stroke-width="1.500" stroke-linecap="round"/>')],
  muddle: ['Muddling', WAY_PIC('<path d="M5 9h14l-1.400 12.500H6.400z" fill="#dcebf2"/><path d="M6 16c2-2 10-2 12 0l-.6 4.700H6.600z" fill="#6fb54a"/><path d="M13.500 1.500L10.500 17" stroke="#8a5230" stroke-width="3.600" stroke-linecap="round"/><path d="M6.500 6.500c2 0 3 1 3 2.500-2 0-3-1-3-2.500z" fill="#4a9a3a"/>')],
  flame: ['Flaming', WAY_PIC('<path d="M12 1.500c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 2-4 2.500-7 1.500 1 2 2 2 3.500C12 8 12.500 5 12 1.500z" fill="#f07d14"/><path d="M12 11c.6 2 3 3 3 5.200a3 3 0 0 1-6 0C9 14.500 11.500 13.500 12 11z" fill="#ffe08a"/>')],
};

/* `more.part(kind, id)` gives [name, picture] of what is not a bottle: a flavor, a glass, a garnish */
export function createMaking(lent, more = {}) {
  const { renderer, sound, over } = lent, noise = createNoises(sound), calm = () => !!lent.calm(), S = () => lent.S, read = { ...READ, ...(lent.read || {}) };
  document.head.appendChild(document.createElement('style')).textContent = CSS;
  const root = div('', document.body); root.id = 'mw'; root.dataset.play = ''; root.setAttribute('aria-hidden', 'true');
  const say = div('mwSay', root, [...'Inspired!'].map(c => '<i>' + c + '</i>').join('')), pt = {};
  const sc = div('', document.body, '<div id="mwStage"></div><button id="mwTap" aria-label="Skip"><span>Tap to skip</span></button>'); sc.id = 'mwScene'; const stage = sc.firstChild; const dip = div('', document.body); dip.id = 'mwDip';
  let pov = false, room = null, look = null, veil = [];   // `veil`: every face there is on the screen this frame, while a scene is up

  /* ---------------------------------------------------------------- points in the air */
  const pts = [], dots = Array.from({ length: 28 }, () => ({ el: div('mwDot', root), t: 9, n: 1 })); let di = 0, run = 0, runT = 9;
  const dot = (x, y, vx, vy, c, n, s, g = 520) => { const d = dots[di = (di + 1) % dots.length]; Object.assign(d, { x, y, vx, vy, t: 0, n, s, g }); d.el.style.setProperty('--c', c); d.el.style.display = 'block'; };
  function launch(o) {
    let p = pts.find(q => q.done); if (!p) { p = { el: div('mwPt', root) }; pts.push(p); } const k = STATS[o.i];
    if (p.i !== o.i || p.v !== o.v) p.el.innerHTML = STAT[k][2] + (o.v > 1 && !o.plain ? '<b>+' + o.v + '</b>' : ''); p.el.style.setProperty('--c', STAT[k][1]); p.el.classList.toggle('big', o.v > 3); Object.assign(p, { t: -(o.wait || 0), len: 1.12, hop: 46, lean: 0, done: false, trail: 0, follow: null, landed: null, mute: false, plain: false, ...o }); p.tally.fly(p.i, p.v);
  }
  /* NOTHING FLIES OVER A FACE: a point on its way goes behind whoever is in between, and comes out on the other side */
  const behind = (x, y, r = 15) => veil.some(f => Math.hypot(f[0] - x, f[1] - y) < f[2] + r);
  function stepPoints(dt) {
    runT += dt;
    for (const p of pts) {
      if (p.done) continue; p.t += dt; if (p.t < 0) { css(p.el, 'display', 'none'); continue; } const R = bigRack, quiet = calm(); if (!R) { p.done = true; p.to = null; css(p.el, 'display', 'none'); continue; }
      if (!p.sung) { p.sung = true; if (!p.mute) noise.hop(); }
      const k = clamp(p.t / p.len); if (p.follow) { const h = p.follow(); if (h && k < REST) { p.x0 = h[0]; p.y0 = h[1]; } } if (k >= REST * 0.8 || !p.to) p.to = R.mouth(p.i);
      const [x, y, s] = quiet ? (k < 0.5 ? [p.x0 + p.lean * 0.95, p.y0 - (p.lean ? 62 : 30), 1] : [p.to[0], p.to[1], 0.7]) : flight(k, p.x0, p.y0, p.to[0], p.to[1], p.hop, p.lean).map((v, i) => (i ? v : clamp(v, 20, innerWidth - 26))); p.at = k < REST + 0.1 ? [x, y] : null; const gone = behind(x, y, 26 * s); css(p.el, 'display', 'flex'); css(p.el, 'visibility', gone ? 'hidden' : 'visible'); css(p.el, 'opacity', quiet ? String(Math.min(1, Math.min(k % 0.5, 0.5 - k % 0.5) * 8).toFixed(2)) : k > 0.97 ? String(((1 - k) / 0.03).toFixed(2)) : '1');
      css(p.el, 'transform', 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px) scale(' + Math.max(0.01, s).toFixed(3) + ')');
      if (!quiet && k > 0.58 && !gone) { p.trail += dt; if (p.trail > 0.028) { p.trail = 0; dot(x, y, 0, 0, STAT[STATS[p.i]][1], 0.3, 1.5 * s, 60); } }
      if (k >= 1) { p.done = true; p.sung = false; p.to = null; css(p.el, 'display', 'none'); p.tally.land(p.i, p.v); R.hit(p.i, p.v); run = runT < 0.5 ? run + 1 : 0; runT = 0; noise.point(p.i, run); if (!quiet) for (let i = 0; i < 5; i++) dot(x, y + 2, (i - 2) * 34, -95 - (i * 53 % 60), STAT[STATS[p.i]][1], 0.42, 0.9); if (p.landed) p.landed(); }
    }
    for (const d of dots) { if (d.t >= d.n) continue; d.t += dt; if (d.t >= d.n) { d.el.style.display = 'none'; continue; } d.vy += d.g * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.el.style.transform = 'translate(' + d.x.toFixed(1) + 'px,' + d.y.toFixed(1) + 'px) scale(' + (d.s * (1 - d.t / d.n)).toFixed(3) + ')'; }
  }
  /* where somebody's head is on the screen now, kept inside it: a point from a hire who is out of the picture comes in from that side */
  const aim = (x, y, h) => { renderer.project(x, y, h, pt); return [clamp(pt.x, 24, innerWidth - 24), clamp(pt.y, 110, innerHeight - 90)]; };
  /* a scene brings its own people: where a head is comes from its pose */
  const seen = (who, rig) => { let h = room.heads.get(who); if (!h) room.heads.set(who, h = new THREE.Vector3()); rig.root.updateMatrixWorld(true); rig.head.getWorldPosition(h); };
  const headOf = (who, f, up = 0) => { const h = room && room.heads.get(who); return h && Math.abs(h.x) < 90 ? aim(h.x * 0.8 + 4, 7 - h.z * 0.8, h.y + 0.42 + up) : aim(f.x || 4, f.y || 7, 1.9); };
  /* somebody's face on the screen: its middle and how far it reaches, hair and chin. */
  const faceOf = (who) => { const h = room && room.heads.get(who); if (!h || Math.abs(h.x) > 90) return null; const at = (y) => { renderer.project(h.x * 0.8 + 4, 7 - h.z * 0.8, y, pt); return [pt.x, pt.y]; }, [x, y] = at(h.y + 0.24), b = at(h.y - 0.16); return [x, y, Math.hypot(b[0] - x, b[1] - y)]; };
  /* ---------------------------------------------------------------- INSPIRED: the word over everybody's heads, a light behind whoever it was, and all of it flies */
  let burst = null;
  function inspire(who, i, v, many, tally, from, hold) {
    const vs = split(v, clamp(many || 4, 1, 6)); room.light(who); noise.inspired(); burst = { t: 0, who, up: false, hold }; say.style.setProperty('--c', STAT[STATS[i]][1]); const at = from(); burst.up = !at[2]; const low = burst.up && at[1] < 190;   // no room over their head for both: the word has been and gone before the points come up
   
    vs.forEach((v, n) => { const u = vs.length > 1 ? n / (vs.length - 1) - 0.5 : 0; launch({ i, v, tally, x0: at[0], y0: at[1], hop: at[2] ? 14 : at[1] < 90 ? 6 : 48 + (1 - Math.abs(u) * 2) * 30, lean: clamp(at[0], 98, innerWidth - 106) - at[0] + u * 150, wait: (low ? 1.75 : 0.32) + n * 0.1, len: 1.3, mute: n > 0 }); });
  }
  const letters = [...say.children];
  function stepBurst(dt) {
    if (!burst) return; const b = burst, n = 1.6; if (b.t >= n || !veil.length) { burst = null; css(say, 'display', 'none'); return; }
    /* the camera is still on its way back from close up: the word waits until there is room for it over their heads */
    css(say, 'display', 'block'); const f = faceOf(b.who), top = Math.min(...veil.map(f => f[1] - f[2])), w = say.offsetWidth || 130, h = say.offsetHeight || 30, tall = innerWidth < innerHeight, least = tall ? 60 : 4, y = tall && b.up && top - h - 84 > least ? top - h - 84 : top - h - 14; if ((y >= least || b.t > 0 || (b.w = (b.w || 0) + dt) > 0.8) && !(b.hold && b.hold())) b.t += dt;
    const q = calm(), out = ease((b.t - n + 0.3) / 0.3); css(say, 'opacity', b.t ? String((1 - out).toFixed(3)) : '0'); css(say, 'transform', 'translate(' + clamp((f ? f[0] : innerWidth / 2) - w / 2, 12, innerWidth - w - 12).toFixed(1) + 'px,' + (Math.max(least, y) - out * 4).toFixed(1) + 'px)');
    letters.forEach((c, i) => { const u = b.t - 0.1 - i * 0.035, k = q ? 1 : u <= 0 ? 0 : back(Math.min(1, u / 0.26), 2.6), wv = q || u < 0.3 ? 0 : Math.sin((u - 0.3) * 9 - i * 0.2) * 2.2; css(c, 'transform', 'translateY(' + (wv - (1 - Math.min(1, k)) * 14).toFixed(2) + 'px) scale(' + Math.max(0.001, k).toFixed(3) + ')'); });
  }

  /* ---------------------------------------------------------------- the room. render.js `stage`: `R.world` is its own group. `begin` is once a frame, before anybody is drawn */
  let R0 = null;
  renderer.stage((R) => { R0 = R; room = createWork(R.world, R.put, { calm }); return { begin(s, ctx, time, dt, ui) { dt = ui && ui.held && !ui.movie ? 0 : Math.min(dt, 0.1); return !!(+room.begin(dt, time) + +!!(look && look.begin && look.begin(s, dt, time, ui))); } }; });

  /* ---------------------------------------------------------------- A SCENE: a dip to the dark, its camera and people, a dip back. One tap ends it */
  let scene = null, dipK = 0, bigRack = null, lateNight = null, busyCard = false; const loadNight = () => (lateNight = lateNight || late('./awardsnight.js?v=1').then((M) => (night = M.createNight(api))).catch((e) => { lateNight = null; throw e; })); let night = null, lateSes = null, ses = null; const loadSession = () => (lateSes = lateSes || late('./session.js?v=1').then((M) => (ses = M.createSession(api))).catch((e) => { lateSes = null; throw e; }));
  /* `s` is { len, start(), step(dt, t) -> ui.movie, stop() }. A `len` of 0 stays until `scene.over` is set */
  function play(s, then) { scene = { s, next: then, t: 0, k: 0, st: 'in', over: false }; sc.classList.add('on'); sc.classList.toggle('ses', !!s.own); css(dip, 'display', 'block'); }
  function stepScene(dt, ui, fast = 1) {
    if (scene) {
      const Q = scene;
      if (Q.st === 'in') { dipK = clamp(dipK + dt / 0.26); if (dipK >= 1) { if (++Q.k === 1) { document.body.classList.add('mwOn'); Q.s.start(); } if (Q.k > 4 && !(Q.s.wait && Q.s.wait())) { Q.st = 'on'; } } if (Q.k) ui.movie = Q.s.step(0, 0); }
      else if (Q.st === 'on') { dipK = clamp(dipK - dt / 0.4); Q.t += dt * fast; ui.movie = Q.s.step(dt * fast, Q.t); if (Q.over || Q.s.len && Q.t >= Q.s.len) Q.st = 'out'; }
      else { dipK = clamp(dipK + dt / 0.22); Q.t += dt; ui.movie = Q.s.step(dt, Q.t); if (dipK >= 1) { Q.s.stop(); bigRack = null; burst = null; css(say, 'display', 'none'); stage.replaceChildren(); sc.classList.remove('on'); document.body.classList.remove('mwOn'); scene = null; const f = Q.next; if (f) f(); } }
    } else if (dipK > 0) dipK = clamp(dipK - dt / 0.34);
    css(dip, 'opacity', String(ease(dipK).toFixed(3))); if (!dipK && !scene) css(dip, 'display', 'none');
  }
  sc.addEventListener('click', (e) => { e.stopPropagation(); if (!scene || scene.st === 'out') return; if (scene.s.tap && scene.s.tap(scene.t)) return; scene.over = true; if (scene.st === 'in') scene.st = 'on'; });

  /* who works here, as they are to look at: you first. The same clothes render.js gives the staff */
  const COOK = { shirt: 0xf1ece0, pants: 0x34343e, apron: true };
  const crew = () => { const s = S(), out = [{ who: 'me', look: 4242, wear: wearOpts(lent.CONFIG, s.layout && s.layout.me) }]; for (const V of s.staff || []) { const bt = /^bartender/.test(V.role), sec = V.role === 'security', bb = V.role === 'barback'; out.push({ who: V.role, look: V.look != null ? V.look : (bt ? 9142 : sec ? 9055 : bb ? 9117 : 9026) + (/2$/.test(V.role) ? 170 : 0), wear: { shirt: bt ? 0x24508f : sec ? 0x111111 : bb ? 0x3f6b3a : 0xb8262b, pants: 0x1c1c1c, apron: !sec } }); } if (s.hires && s.hires.cook) { const c = s.crew && s.crew.cook; out.push({ who: 'cook', look: c && c.look != null ? c.look : 9196, wear: COOK }); } return out; };

  /* ---------------------------------------------------------------- THE CARD */
  const waiting = []; let card = null, waitT = 0, cardBack = null; const cardEl = document.createElement('div'); cardEl.id = 'mwCard'; cardEl.setAttribute('role', 'dialog'); cardEl.setAttribute('aria-modal', 'true'); document.body.appendChild(cardEl);
  const partOf = (e) => (e.of === 'techniques' ? WAYS_ART[e.id] : e.kind !== 'classic' && more.part && more.part(e.of, e.id)) || null;
  const cfg = () => lent.CONFIG, nameUp = (e) => e.name || (partOf(e) || [])[0] || (e.kind === 'classic' ? ((cfg().drinks[e.id] || {}).name || e.id) : ((cfg().ingredients[e.id] || {}).name || e.id)), artOf = (e) => { if (e.art) return e.art; const o = partOf(e); if (o) return o[1]; try { return e.kind === 'classic' ? lent.drinkArt(cfg(), e.id) : lent.ingArt(cfg(), e.id); } catch (_) { return ''; } };
  function openCard(list, done) {
    const k = stackOf(list.map(e => ({ ...e, name: nameUp(e) }))), cl = k.classics, art = cl.map(c => { const big = classicArt(c.id, c.color); return big || '<u>' + artOf(c) + '</u>'; }), news = k.news.map(e => '<i>' + artOf(e) + '</i>').join('');
    cardEl.innerHTML = '<div class="in wood' + (cl.length ? '' : ' plain') + '">' + (cl.length ? '<div class="art' + (cl.length > 2 ? ' many' : cl.length > 1 ? ' two' : '') + '"><i></i>' + art.slice(0, 3).join('') + '</div><small>' + (cl.length > 1 ? cl.length + ' classics found' : 'A classic, found') + '</small><h2></h2>' + (cl.length === 1 && cl[0].line ? '<p></p>' : '') : '') + (cl.length ? '' : '<small style="margin-bottom:8px">Something new</small>') + (k.news.length ? '<div class="news' + (cl.length ? '' : ' alone') + '"><div>' + news + '</div><b></b></div>' : '') + '<button class="ok">Nice</button></div>';
    const h = cardEl.querySelector('h2'), p = cardEl.querySelector('p'), b = cardEl.querySelector('.news b'); if (h) h.textContent = k.head; if (p) p.textContent = cl[0].line; if (b) b.textContent = k.sub; cardEl.setAttribute('aria-label', [k.head, k.sub].filter(Boolean).join('. '));
    up(done); noise.found();
  }
  /* the same card with other words on it: { small, head, line, art, ok } */
  function note(o, done) {
    cardEl.innerHTML = '<div class="in wood">' + '<div class="art"><i></i>' + o.art + '</div><small></small><h2></h2><p></p><button class="ok"></button></div>'; cardEl.querySelector('small').textContent = o.small; cardEl.querySelector('h2').textContent = o.head; cardEl.querySelector('p').textContent = o.line; cardEl.querySelector('.ok').textContent = o.ok || 'Nice'; cardEl.setAttribute('aria-label', o.head + '. ' + o.line); up(done);
  }
  const up = (done) => { card = { t: 0, out: -1, in: cardEl.firstChild, rays: cardEl.querySelector('.art>i'), art: [...cardEl.querySelectorAll('.art>svg,.art>u')], news: [...cardEl.querySelectorAll('.news i')], done }; css(cardEl, 'display', 'flex'); stepCard(0); cardBack = document.activeElement; cardEl.querySelector('.ok').focus({ preventScroll: true }); };
  const shut = () => { if (card && card.out < 0) { card.out = 0; sound.tick && sound.tick(); } };
  cardEl.addEventListener('click', (e) => { e.stopPropagation(); shut(); }); cardEl.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); shut(); } });
  function stepCard(dt) {
    if (!card) return; const c = card, q = calm(); c.t += dt; if (c.out >= 0) c.out += dt; const o = c.out >= 0 ? ease(1 - c.out / 0.2) : ease(c.t / 0.2), k = q ? 1 : c.out >= 0 ? mix(0.94, 1, o) : mix(0.8, 1, back(Math.min(1, c.t / 0.38), 1.6)); css(cardEl, 'opacity', String(o.toFixed(3))); css(c.in, 'transform', 'translateY(' + ((1 - Math.min(1, k)) * 90).toFixed(1) + 'px) scale(' + k.toFixed(4) + ')');
    if (c.rays) css(c.rays, 'transform', 'rotate(' + (q ? 0 : c.t * 14).toFixed(2) + 'deg) scale(' + ease(c.t / 0.7).toFixed(3) + ')'); c.art.forEach((a, i) => { const u = c.t - 0.12 - i * 0.12, j = q ? 1 : back(clamp(u / 0.42), 2.2); css(a, 'transform', 'translateY(' + ((1 - Math.min(1, j)) * -34 + (q ? 0 : Math.sin(c.t * 1.9 + i) * 2.4)).toFixed(2) + 'px) scale(' + Math.max(0.01, j).toFixed(3) + ') rotate(' + (q ? 0 : Math.sin(c.t * 1.3 + i * 2) * 1.8).toFixed(2) + 'deg)'); });
    c.news.forEach((a, i) => css(a, 'transform', 'scale(' + (q ? 1 : Math.max(0.01, back(clamp((c.t - 0.34 - i * 0.09) / 0.3), 2.4))).toFixed(3) + ')')); if (c.out > 0.2) { css(cardEl, 'display', 'none'); cardEl.replaceChildren(); card = null; if (cardBack && cardBack.isConnected && cardBack.focus) cardBack.focus({ preventScroll: true }); if (c.done) c.done(); }
  }

  /* ---------------------------------------------------------------- each frame, and what the rules said */
  let gave = '', last = null, mark = null, back_ = false, opened = ''; const serving = (s) => s.phase === 'service' || s.phase === 'last' || s.phase === 'closing', lwKey = (s, w) => s.seed + ':' + s.no + ':' + w.id + ':' + w.n;
  /* what this device has shown already, so a refresh does not play it again: 'aw' for Awards Night, 'op' for what the critics opened. Each is the last night it was for */
  const seenBy = (k, v) => { try { const o = JSON.parse(localStorage.getItem('rtbar.seen') || '{}'); if (v) { o[k] = v; localStorage.setItem('rtbar.seen', JSON.stringify(o)); } return o[k]; } catch (_) { return ''; } };
  const sessionOf = (o) => { const w = read.session(S()); return { ...w, ...(w && more.drink ? more.drink(w.lw.id) : null), ...(o || {}) }; };
  const api = {
    /* the classics' lines by id, { negroni: { lore } }: handed over by whoever loads them */
    lore: more.lore || {},
    noise, createRack: (cls) => (bigRack = createRack(stage, cls)), points: () => pts.filter(p => !p.done).length, inspire, dot, play, crew, stage, headOf, aim, launch, lent, read, renderer, calm, css, div, root, get room() { return room; }, get stage3() { return R0; }, faceOf, fit, get scene() { return scene; }, STAT, over, spray: (...a) => room && room.spray(...a),
    busy: () => !!(scene || card || waiting.length), card: () => card, seen,
    fx(f) {
      if (f.k === 'unlock' || f.k === 'classic') { waiting.push({ kind: f.k, ...(f.k === 'unlock' ? { id: f.id || f.text, of: f.kind } : { id: f.id || f.text }), name: f.name, line: f.line || (api.lore[f.id] || {}).lore, color: f.color, art: f.art }); waitT = 0; return true; }
      return false;
    },
    ui(dt, ui) {
      dt = Math.min(dt, 0.25); if (ui.held && !scene && !card) dt = 0; pov = renderer.povShown(); const s = S(), fast = scene && scene.s.rate ? scene.s.rate() : 1;
      veil = scene && scene.s.who && scene.st !== 'in' ? scene.s.who().map(faceOf).filter(Boolean) : []; stepPoints(dt * fast); stepBurst(dt * fast); stepScene(dt, ui, fast); waitT += dt;
      const free = !card && !scene && !pov && !gap && !ui.movie && !serving(s); if (s !== last) { last = s; mark = s.lw && s.lw.beats ? { k: lwKey(s, s.lw), n: s.lw.beats.length } : null; back_ = !!(mark && s.lw.ask); waitT = 0; }
      /* what the critics opened, for a page that came back before it was told */
      { const o = s.phase === 'after' && s.result && s.result.lab && s.result.lab.open, k = s.seed + ':' + s.no; if (o && o.length && opened !== k) { opened = k; if (seenBy('op') !== k) for (const e of o) waiting.push({ kind: 'unlock', of: e.kind, id: e.id }); } }
      if (waiting.length && free && waitT > 0.12 && !document.querySelector('#results.on,#restCard.on,#chapCard.on,#scrim.on')) { const L = waiting.splice(0).filter(e => !told.has(keyOf(e))); for (const e of L) told.add(keyOf(e)); if (s.phase === 'after') seenBy('op', s.seed + ':' + s.no); if (L.length) openCard(L); }
      /* A SESSION THE PAGE WAS SHUT ON, with the crew's question still open: back to where they stand and wait for you */
      else if (back_ && free && !waiting.length && waitT > 0.7 && (!lent.clear || lent.clear())) { back_ = false; if (s.lw && s.lw.ask) api.session(null, () => { if (lent.openShop) lent.openShop(); }); }
      stepCard(dt); root.style.zIndex = scene ? '33' : ''; if (night) night.stand(read.won(s), s); else if (read.won(s) > 0 && (nightT -= dt) <= 0) { nightT = 20; loadNight().catch(() => {}); } return ui;
    },
    get rack() { return bigRack; }, loadSession,
    /* do points stand here, about to fly? Words wait for them */
    crowded: (l, t, r, b) => pts.some(p => !p.done && p.t > 0 && p.at && p.at[0] > l - 20 && p.at[0] < r + 26 && p.at[1] > t - 18 && p.at[1] < b + 18),
    /* every point still in the air is down, as if it had landed */
    ground() { for (const p of pts) if (!p.done) { p.done = true; p.sung = false; p.to = null; css(p.el, 'display', 'none'); } },
    /* THE SESSION, watched. `o`: { lw, way, best, ask?, advise? }, or 'q' or nothing for the one the rules have just run. See session.js. `then` always runs, once */
    session(o, then) { const mine = !(o && o.lw), w = mine ? sessionOf(o) : o; if (!w || !w.lw || scene) return false; const s = S(), k = lwKey(s, w.lw), done = () => { if (mine) mark = { k, n: w.lw.beats.length }; if (then) then(); };
      if (mine) { w.at = o && o.at != null ? o.at : mark && mark.k === k && (w.lw.ask || mark.n < w.lw.beats.length) ? mark.n : 0; back_ = false; } loadSession().then(() => ses.play(w, done), done); return true; },
    /* shown somewhere else already, as `result.lab.open` has them: [{ kind, id }]. No card for these */
    told(list) { for (const e of list || []) told.add(keyOf(e.kind === 'classic' ? e : { of: e.of || e.kind, id: e.id })); }, faces: () => (scene && scene.s.who ? scene.s.who() : []).map(k => [k, faceOf(k)]), tags: () => [...stage.querySelectorAll('.mwTag,.anTag,.mwTitle,.mwAsk'), say].filter(e => e.style.display && e.style.display !== 'none' && +(e.style.opacity || 1) > 0.05).map(e => { const b = e.getBoundingClientRect(); return [b.left, b.top, b.right, b.bottom]; }), dots: () => pts.filter(p => !p.done && p.t >= 0 && p.el.style.display !== 'none' && p.el.style.visibility !== 'hidden').map(p => { const b = p.el.getBoundingClientRect(); return [b.left, b.top, b.right, b.bottom]; }),
    note, cards(list, done) { api.told(list); openCard(list, done); }, awards: (a, then) => loadNight().then(() => night.play(a, then), () => { if (then) then(); }), loadNight, seenBy, look(o) { look = o; },
    /* after close, before the night's card. True when something plays */
    closing(then) {
      const s = S(), k = s.seed + ':' + s.no, a = gave !== k && seenBy('aw') !== k && read.award(s, lent.CONFIG, lent.tint); gave = k; if (!a) return false;
      gap = true; api.awards(a, () => { gap = false; seenBy('aw', k); then(); }); return true;
    },
  };
  let nightT = 0, gap = false; const told = new Set(), keyOf = (e) => s0() + (e.kind === 'classic' ? 'classic' : e.of) + ':' + e.id, s0 = () => S().seed + ' ';
  if (typeof location !== 'undefined' && /[?&]making\b/.test(location.search)) { window.__making = api; api.heard = []; for (const k in noise) { const f = noise[k]; noise[k] = (...a) => { api.heard.push(k); return f(...a); }; } }
  return api;
}
