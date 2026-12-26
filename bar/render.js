/* Run The Pub: the renderer. three.js lives behind this file, room.js and pov.js.
 *
 * The room and the decor are built from the layout (room.js) and rebuilt
 * only when it changes, which is after hours. (WHY.md) */
import * as THREE from './three.min.js?v=1';
import { W, Zof, K, LOOK, Prop, thinShadow, WOOD, PLAIN, CLOTH, painted, polished, glow, canvasTex, buildRoom, buildDecor, buildPiece, buildMemory, keepAt, seatHeight, drinkSpot, tapTower, glowTex, spill, fuse, placed, isLate, newModels, loadNew, lateHeld } from './room.js?v=117';
import { createPeople, seasonWear } from './people.js?v=58';
import { createBottleSet, stockOf, poursOf } from './bottles.js?v=30';
import { studio, chrome, pintGeometry, shine, goLite, isLite } from './look.js?v=36';
import { buildMap, layHouse, cellsOf, placeOf, seatsOf } from './map.js?v=60';
import { ingTarget, traySize, weatherOf, heartsOf, coastersFor } from './sim.js?v=118';
import { COASTER_COL, coasterKind } from './coasters.js?v=1';
import { buildFront, frontKey, frontGrade, frontHoles } from './front.js?v=83';
import { minuteOf, lightAt } from './dusk.js?v=66';
import { late } from './late.js?v=3';
import { createGround } from './relief.js?v=1';
import { RIM } from './figure.js?v=16';
import { createHalos } from './halo.js?v=1';
import { patchSun, createSunlight } from './sunlight.js?v=80';
import { buildStreet, seasonOf, setStreetHour, STREET_LIGHT } from './street.js?v=101';

patchSun();   // before the first material is made

const TAU = Math.PI * 2;
export const C = {
  skin: [0xf2c9a1, 0xd9a47a, 0xa86f48, 0x7a4b2e, 0xf6d7b8], hair: [0x2b1d14, 0x5a3a22, 0xc9a25a, 0x111111, 0x8a4a2a, 0x9a9a9a],
  shirts: [0x3d7fd9, 0xd94f4f, 0xe0a030, 0x6b4fd0, 0x2fa89a, 0xe07ab0, 0x4f8a3a, 0xeeeeee, 0x30475e, 0xb5652e],
  pants: [0x2c3a55, 0x3a3a3a, 0x5b4a36, 0x1f2a44, 0x6a6a72],
};

/* a patron's shirt for the night: team colours for the fans, white for the bride, pink for her party */
const shirtOf = (p) => p.kind === 'fans' ? ((p.look >>> 4) & 1 ? 0x1f4a8a : 0xc0262b) : p.bride ? 0xffffff : p.kind === 'bach' ? 0xff7ab0 : p.kind === 'date' ? ((p.look >>> 4) & 1 ? 0x6a1f3d : 0x1c2a44) : undefined;
/* and what it is: a team jersey on most of the fans, a dress on the bride. Everyone else is dealt one by people.js. */
const outfitOf = (p) => p.kind === 'fans' ? ((p.look >>> 6) % 3 ? 6 : 0) : p.bride ? 9 : undefined;

/* YOU, dressed from your wardrobe (layout.me): the options people.js draws you with */
const HAIR_I = { short: 0, long: 1, bun: 2, cap: 3, buzzed: 4, curly: 5, bald: 4 };
export function wearOpts(cfg, me) {
  const W = cfg.wardrobe, m = me || {}, hex = (part) => { const w = W[part][m[part]]; return w && w.color ? parseInt(w.color.slice(1), 16) : undefined; };
  const num = (c) => (c ? parseInt(c.slice(1), 16) : undefined), HAT_I = { cap: 3, beanie: 11 };
  const sh = W.shirt[m.shirt], ap = W.apron[m.apron], hr = W.hair[m.hair], gl = W.glasses[m.glasses], bt = W.bottom[m.bottom] || W.bottom.trousers, so = W.shoes[m.shoes] || W.shoes.trainers, fc = W.face[m.face];
  return { body: m.body, skin: hex('skin'), hairColor: hex('hairColor'), hair: hr && hr.i != null ? hr.i : hr && hr.hat ? HAT_I[hr.hat] : HAIR_I[m.hair] != null ? HAIR_I[m.hair] : 0, bald: m.hair === 'bald', face: m.face || 'clean',
    capColor: hr && hr.color ? parseInt(hr.color.slice(1), 16) : undefined, shirt: hex('shirt') != null ? hex('shirt') : 0xf3efe6, pattern: (sh && sh.pattern) || 'plain',
    ...(sh && sh.trim ? { trim: num(sh.trim) } : {}), apron: !ap || m.apron !== 'none', apronColor: ap && ap.color, sleeves: 1,
    iris: hex('eyes') != null ? hex('eyes') : 0x6b4423, glasses: (gl && (gl.frame || gl.i != null && 'shades')) || false, ...(gl && gl.i != null ? { specs: gl.i, frame: num(gl.color), lens: num(gl.lens) } : {}), ...(fc && fc.i != null ? { beard: fc.i } : {}), ...(sh && sh.tie ? { tie: num(sh.tie) } : {}), bottom: bt.cut, pants: parseInt(bt.color.slice(1), 16), shoe: so.kind, shoeColor: parseInt(so.color.slice(1), 16) };
}

/* where a line's open bottles stand: [x, base height, spacing]. The wine fridge has two shelves. */
export const wellOfLine = (w, cn) => ({ shot: [cn.x0 + 0.2, 0.98, 0.15], rail: [cn.x0 + 0.22, 0.95, 0.15], shaker: [0.45, 0.95, 0.15], rocks: [0.38, 1.6, 0.16], wine: [0.69, 0.06, 0.17] })[w];
/* the `i`th of `of` open bottles standing there, down to its level */
export function openBottle(b, w, at, of, i) {
  const per = poursOf(b.style), n = w === 'wine' ? Math.ceil(of / 2) : of, k = w === 'wine' ? Math.floor(i / 2) : i;
  return { ...b, level: 1 - (b.used % per) / per, x: W(at[0]), y: w === 'wine' && i % 2 ? 0.52 : at[1], z: Zof(b.at + (k - (n - 1) / 2) * at[2]), yaw: 0 };
}
/* AN UPGRADE'S OWN MODEL: a tap, a jukebox, a wine fridge. (WHY.md) */
export function drawUpgrade(id, map, cfg, lvOf, chromeMat) {
  const g = new THREE.Group(), b = new Prop(400), m = new Prop(400), cn = map.counter, S = map.stations, EAST = Math.PI / 2;
  let at, anim = null;
  if (id === 'tap3') {
    const s = S.tap2;
    g.add(tapTower(cn.x0, s.y, new THREE.Color(cfg.drinks[s.drink].color), chromeMat, lvOf('taps')));
    { const c = lvOf('taps') >= 2 ? 0x8a9298 : 0x666c70; m.go(cn.x0 + 0.18, s.y, EAST).bx(-0.17, 0.17, 1.09, 1.118, -0.15, 0.15, c, { r: 0.012 }); b.go(cn.x0 + 0.18, s.y, EAST).mat(-0.15, 0.15, -0.13, 0.02, 1.121, 'grate'); }
    at = [cn.x0 + 0.2, s.y];
  } else if (id === 'jukebox') {
    const x = map.pads.jukebox.x, y = 13.65;
    /* THE JUKEBOX: a round shouldered cabinet with a tube of light bent over it (the tube is what changes colour), a
       record on the deck under the dome, the song cards, a row of keys and the coin slot */
    b.go(x, y); m.go(x, y);
    const arc = (r, n, y0 = 1.25) => { const p = []; for (let i = 0; i <= n; i++) { const a = Math.PI * i / n; p.push([Math.cos(a) * r, y0 + Math.sin(a) * r]); } return p; };
    b.sawn([[-0.5, 0], ...arc(0.5, 16).reverse(), [0.5, 0]], -0.35, 0.28, 0x6a3018, { side: 0x7a3a22 });
    b.as(PLAIN).sawn([...arc(0.29, 14, 1.26)], 0.28, 0.284, 0x1a0c14, { side: 0x1a0c14 });
    b.push(0, 1.33, 0.29, EAST).disc(0, 0, 0, 0.17, 0x0c0c10, null, 18).ring(0, 0.002, 0, 0.09, 0.096, 0x3a3a44, 16).ring(0, 0.002, 0, 0.13, 0.136, 0x3a3a44, 18).disc(0, 0.003, 0, 0.055, 0xffc83d, null, 12).disc(0, 0.005, 0, 0.01, 0x101010, null, 6).pop();
    m.tube([[0.2, 1.3, 0.3], [0.15, 1.42, 0.31], [0.05, 1.38, 0.305]], 0.009, 0xd8dee2, 5);
    b.push(0, 1.1, 0.33, -0.35).bx(-0.31, 0.31, -0.1, 0.1, -0.05, 0, 0x2a1410, { r: 0.008, tc: 0xffffff, t: { front: 'songs' } }).pop();
    const tubes = [];
    for (const [r, w, z] of [[0.44, 0.032, 0.3], [0.355, 0.02, 0.3]]) { const p = [new THREE.Vector3(-r, 0.16, z), new THREE.Vector3(-r, 0.7, z), ...arc(r, 10).reverse().map(([a, q]) => new THREE.Vector3(a, q, z)), new THREE.Vector3(r, 0.7, z), new THREE.Vector3(r, 0.16, z)]; tubes.push([new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p), 40, w, 7), placed(0, 0, 0)]); }
    const strip = new THREE.Mesh(fuse(tubes), new THREE.MeshBasicMaterial({ color: 0xff5ab0 })); for (const [q] of tubes) q.dispose();
    strip.position.set(W(x), 0, Zof(y)); g.add(strip);
    const L = new THREE.PointLight(0xff5ab0, 2.5, 4, 1.5); L.position.set(W(x), 1.2, Zof(y - 0.9)); g.add(L);
    const gl = glow(0xff5ab0, 1.6, 0.5); gl.position.set(W(x), 1.0, Zof(y - 0.45)); g.add(gl);
    anim = (t) => { const c = strip.material.color; c.setHSL((t * 0.12) % 1, 0.9, 0.6); L.color.copy(c); gl.material.color.copy(c); };
    /* its levels: a kick plate, pipes, a grille, a plinth, brass, speakers, a brighter glow, a topper, and gold */
    { const jl = lvOf('jukebox'), jt = jl >= 10 ? 0xffc83d : jl >= 6 ? 0xc99a4a : 0xc7ccd1;
      /* keys and the coin slot, over a plain door until the grille comes */
      for (let k = 0; k < 8; k++) b.bx(-0.27 + k * 0.068, -0.215 + k * 0.068, 0.905, 0.945, 0.28, 0.315, k === 7 ? 0xc0392b : 0xf4ead0, { r: 0.008 });
      b.pic(-0.1, 0.06, 0.785, 0.875, 0.2835, 'coinslot'); m.mould(0, 0.45, [[0.3, 0.3, 0.28], [0.3, 0.3, 0.3], [0.28, 0.28, 0.305], [0.265, 0.265, 0.285]], jt);
      b.pic(-0.27, 0.27, 0.18, 0.72, 0.2845, jl >= 4 ? 'jukegrille' : 'panel', jl >= 4 ? 0xffffff : 0x9a5230);
      if (jl >= 2) { m.bx(-0.5, 0.5, 0.015, 0.13, 0.27, 0.305, jt, { r: 0.012 }); for (const k of [-0.4, 0, 0.4]) m.ball(k, 0.07, 0.305, 0.014, jt, 6, 3); }
      if (jl >= 3) for (const k of [-1, 1]) { m.rod([k * 0.505, 0.13, 0.26], [k * 0.505, 1.25, 0.26], 0.026, jt, 8); m.rod([k * 0.505, 0.13, 0.2], [k * 0.505, 1.25, 0.2], 0.018, jt, 6); for (const h of [0.14, 0.7, 1.25]) m.bx(k * 0.505 - 0.036, k * 0.505 + 0.036, h - 0.02, h + 0.02, 0.17, 0.295, jt, { r: 0.01, under: true }); }
      if (jl >= 5) { b.as(WOOD).bx(-0.58, 0.58, 0, 0.07, -0.35, 0.38, 0x2a1810, { r: 0.018 }); b.bx(-0.55, 0.55, 0.06, 0.1, -0.35, 0.34, 0x4a2816, { r: 0.012 }); }
      if (jl >= 7) for (const k of [-1, 1]) { b.as(WOOD).bx(k * 0.8 - 0.2, k * 0.8 + 0.2, 0.03, 0.95, -0.28, 0.27, 0x3a2014, { r: 0.022, top: 0x5a3420 }); b.pic(k * 0.8 - 0.165, k * 0.8 + 0.165, 0.08, 0.48, 0.2715, 'grille'); b.pic(k * 0.8 - 0.12, k * 0.8 + 0.12, 0.54, 0.86, 0.2715, 'grille'); for (const [h, r] of [[0.28, 0.15], [0.7, 0.1]]) { m.push(k * 0.8, h, 0.272, EAST).hoop(0, 0, 0, r, 0.011, jt, 14, 4).pop(); b.push(k * 0.8, h, 0.274, EAST).as(PLAIN).lathe([[r * 0.45, 0], [r * 0.3, 0.02], [0, 0.03]], 9, 0x2c2c30).pop(); } }
      if (jl >= 8) { L.intensity = 4; gl.scale.setScalar(2.1); }
      if (jl >= 9) { m.push(0, 1.74, 0.0).lathe([[0.16, 0], [0.15, 0.03], [0.05, 0.05], [0.035, 0.08]], 12, jt).pop(); const s = []; for (let i = 0; i < 10; i++) { const r = i % 2 ? 0.055 : 0.13, a = i / 10 * Math.PI * 2 + Math.PI / 2; s.push([Math.cos(a) * r, 1.94 + Math.sin(a) * r]); } m.sawn(s, -0.022, 0.022, jt, { back: true }); }
      b.as(WOOD); }
    at = [x, y];
  } else if (id === 'mixers') {
    /* a speed rail of bottles, and a soda gun in its cup with the hose looped under the bar */
    const s = S.mix0;
    b.go(cn.x0 + 0.22, s.y, EAST, 1.1); m.go(cn.x0 + 0.22, s.y, EAST, 1.1);
    b.lay(-0.37, 0.37, -0.16, 0.16, 0.003, 0x141416);
    for (const z of [-0.16, 0.16]) m.bx(-0.39, 0.39, 0, 0.05, z - 0.012, z + 0.012, 0xaab2b8, { r: 0.005 }); for (const x of [-0.38, 0.38]) m.bx(x - 0.012, x + 0.012, 0, 0.05, -0.16, 0.16, 0xaab2b8, { r: 0.005 });
    m.push(0.33, 0, -0.225); m.lathe([[0.05, 0], [0.055, 0.015], [0.04, 0.03], [0.046, 0.12], [0.05, 0.125]], 10, 0xc7ccd1); m.push(0, 0.1, 0, 0.25, 0, 0).bx(-0.036, 0.036, 0, 0.17, -0.026, 0.026, 0xc7ccd1, { r: 0.012 }).pop(); m.pop();
    b.as(PLAIN).push(0.33, 0.1, -0.225).push(0, 0, 0, 0.25); b.bx(-0.03, 0.03, 0.06, 0.165, 0.02, 0.031, 0x16181a, { r: 0 }); [0xd84a3a, 0x3a7ad8, 0xf0c83a, 0xf4f0e8, 0x3f9a5a, 0x7a3a1a].forEach((c, i) => b.patch(-0.02 + (i % 2) * 0.022, -0.004 + (i % 2) * 0.022, 0.075 + (i >> 1) * 0.028, 0.093 + (i >> 1) * 0.028, 0.032, c)); b.pop();
    b.tube([[0, 0.15, 0.03], [0, 0.22, 0], [0.03, 0.19, -0.07], [0.1, 0.03, -0.09], [0.1, -0.3, -0.09]], 0.014, 0x141416, 5).pop();
    b.go(); m.go(); at = [cn.x0 + 0.2, s.y];
  } else if (id === 'kitchen') {
    /* the pass: a lit window in the back wall over the north end of the lane, heat lamps, the bell */
    const y = 14.1, x0 = 0.3, x1 = 2.0;
    b.go(1.15, 14.18); m.go(1.15, 14.18); const HW = (x1 - x0) / 2 / 0.8, f = 0.125;
    b.mould(0, 1.71, [[HW + f, 0.71, 0], [HW + f, 0.71, 0.13], [HW + f - 0.03, 0.68, 0.16], [HW + 0.02, 0.61, 0.15], [HW, 0.59, 0.0]], 0x5a3420);
    b.bx(-HW - f - 0.03, HW + f + 0.03, 1.0, 1.12, 0, 0.23, 0x9aa2a8, { r: 0.016 });
    /* what you can see of the kitchen: a shelf of plates, pans on their hooks, a pot on the stove */
    b.as(PLAIN).push(0, 0, 0.075); b.lay(-HW, HW, 0, 0.02, 1.66, 0x6a4630); b.bx(-HW, HW, 1.62, 1.66, -0.06, 0.0, 0x7a5236, { r: 0 }); for (const [x, n] of [[-0.82, 5], [-0.52, 3], [0.8, 4]]) for (let i = 0; i < n; i++) b.push(x, 1.665 + i * 0.022, -0.03).lathe([[0.05, 0], [0.105, 0.016], [0.1, 0.02]], 9, i % 2 ? 0xf4f0e8 : 0xd8d4cc, { sz: 0.3 }).pop();
    for (const [x, r] of [[-0.12, 0.085], [0.14, 0.11], [0.42, 0.075]]) { b.push(x, 1.98 - r, -0.02, EAST).lathe([[r, -0.01], [r * 1.05, 0.012], [r * 0.9, 0.014], [0, 0.006]], 10, 0x4a4442).pop(); b.rod([x, 1.98, -0.015], [x, 2.14, -0.015], 0.009, 0x3a3432, 4); }
    b.push(0.2, 1.12, -0.02).lathe([[0.15, 0], [0.16, 0.02], [0.16, 0.2], [0.17, 0.21], [0.12, 0.24], [0.02, 0.25], [0.02, 0.28], [0, 0.285]], 12, 0x7a7f86, { sz: 0.35 }).pop(); b.push(-0.4, 1.12, -0.02).bx(-0.16, 0.16, 0, 0.07, -0.02, 0.02, 0xc08a58, { r: 0.01 }).bx(-0.12, 0.12, 0.07, 0.13, -0.02, 0.02, 0xe0b070, { r: 0.025 }).pop();
    b.pop().as(WOOD);
    const win = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, 1.18), new THREE.MeshBasicMaterial({ color: 0xffb066 }));
    win.position.set(W((x0 + x1) / 2), 1.71, Zof(y + 0.06)); g.add(win);
    /* heat lamps: a red enamel bell on a cord with a hot bulb in it, and the bell you ring */
    const heat = (x) => { b.go(x, y - 0.13).as(PLAIN).lathe([[0.105, 2.06], [0.11, 2.075], [0.085, 2.12], [0.035, 2.17], [0.03, 2.2]], 12, 0xb8262a); b.rod([0, 2.2, 0], [0, 2.32, 0], 0.008, 0x141414, 4).ball(0, 2.06, 0, 0.04, 0xffb060, 7, 4).go(); b.as(WOOD); };
    for (const x of [0.75, 1.55]) { heat(x); const hl = glow(0xff5a2a, 0.7, 0.6); hl.position.set(W(x), 2.0, Zof(y - 0.15)); g.add(hl); }
    m.go(1.86, y - 0.12).lathe([[0.075, 1.12], [0.075, 1.135], [0.07, 1.14], [0.066, 1.165], [0.045, 1.195], [0.012, 1.205], [0.012, 1.225], [0, 1.23]], 12, 0xe0b050).go(1.15, 14.18);
    b.go(1.15, 14.18);
    /* its levels: a steel sill, a ticket rail, tickets, a third heat lamp, brass, a hood, plates, trim on the hood, gold */
    { const kl = lvOf('pass'), kt = kl >= 10 ? 0xffc83d : kl >= 6 ? 0xc99a4a : 0xc7ccd1;
      if (kl >= 2) m.bx(-HW - 0.16, HW + 0.16, 1.1, 1.13, 0.06, 0.26, kt, { r: 0.01 });
      if (kl >= 3) { m.bx(-HW, HW, 2.2, 2.245, 0.12, 0.145, kt, { r: 0.008, under: true }); for (const k of [-HW + 0.03, HW - 0.03]) m.ball(k, 2.222, 0.15, 0.018, kt, 6, 3); }
      if (kl >= 4) for (let k = 0; k < 5; k++) b.push(-0.72 + k * 0.36, 2.21, 0.147, 0.05, 0, (k % 3 - 1) * 0.05).pic(-0.062, 0.062, -0.2 + (k % 2) * 0.03, 0, 0, 'ticket').pop();
      if (kl >= 5) { heat(1.15); b.go(1.15, 14.18); const hl = glow(0xff5a2a, 0.7, 0.6); hl.position.set(W(1.15), 2.0, Zof(y - 0.15)); g.add(hl); }
      if (kl >= 7) { b.as(PLAIN); b.push(0, 2.42, 0); const q = HW + 0.2, n = 12, w = q * 2 / n; for (let i = 0; i < n; i++) { const a = -q + i * w, c = i % 2 ? 0xf4ead6 : 0xa82a2a; b.quad([a, 0.24, 0.02], [a, 0.02, 0.44], [a + w, 0.02, 0.44], [a + w, 0.24, 0.02], c); b.tri([a, 0.02, 0.44], [a + w / 2, -0.06, 0.44], [a + w, 0.02, 0.44], c); }   // a striped awning with a scalloped hem
        for (const s of [-1, 1]) { const A = [s * q, 0.24, 0.02], B1 = [s * q, 0.02, 0.44], C = [s * q, 0.02, 0.02]; if (s > 0) b.tri(A, B1, C, 0x8a1f1f); else b.tri(A, C, B1, 0x8a1f1f); } b.pop().as(WOOD); }
      if (kl >= 8) { m.go(0.5, y - 0.17); for (let k = 0; k < 4; k++) b.go(0.5, y - 0.17).as(PLAIN).lathe([[0.06, 1.13 + k * 0.022], [0.125, 1.145 + k * 0.022], [0.12, 1.15 + k * 0.022]], 12, 0xf4f0ea); b.disc(0, 1.217, 0, 0.115, 0xffffff, 'dish', 12); b.as(WOOD).go(1.15, 14.18); m.go(1.15, 14.18); }
      if (kl >= 9) { m.rod([-HW - 0.21, 2.44, 0.45], [HW + 0.21, 2.44, 0.45], 0.016, kt, 6); for (const k of [-1, 1]) { m.ball(k * (HW + 0.21), 2.44, 0.45, 0.028, kt, 7, 4); m.rod([k * (HW + 0.19), 2.44, 0.44], [k * (HW + 0.19), 2.3, 0.02], 0.01, kt, 4); } } }
    b.go(); m.go();
    const L = new THREE.PointLight(0xff9a4a, 3, 4, 1.5); L.position.set(W(1.15), 1.7, Zof(13.4)); g.add(L);
    anim = (t) => { win.material.color.setHSL(0.07, 1, 0.62 + Math.sin(t * 9) * 0.02); };
    at = [1.15, 13.9];
  } else if (id === 'shelf') {
    /* THE TOP SHELF: a lit glass shelf on the back wall behind the lane, good bottles, a rocks glass and a bucket of big cubes */
    const s = S.rocks0, y0 = s.y - 0.55, y1 = s.y + 0.55;
    b.go(0.38, s.y, EAST); m.go(0.38, s.y, EAST); b.bx(-0.7, 0.7, 1.555, 1.6, -0.14, 0.1, 0x3a2014, { r: 0.012, under: true });
    m.bx(-0.705, 0.705, 1.572, 1.586, 0.098, 0.106, 0xc99a4a, { r: 0 }); m.rod([-0.7, 1.68, 0.1], [0.7, 1.68, 0.1], 0.007, 0xc99a4a, 5); for (const x of [-0.69, 0, 0.69]) { m.rod([x, 1.6, 0.1], [x, 1.69, 0.1], 0.007, 0xc99a4a, 5); m.ball(x, 1.695, 0.1, 0.013, 0xc99a4a, 6, 3); }
    for (const x of [-0.5, 0.5]) m.tube([[x, 1.56, 0.06], [x, 1.5, 0.0], [x, 1.4, -0.12]], 0.012, 0xc99a4a, 5);
    const L = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.02, y1 - y0), new THREE.MeshBasicMaterial({ color: 0xffd08a })); L.position.set(W(0.42), 1.54, Zof(s.y)); g.add(L);
    /* on the bar: a little tray with rocks glasses upside down on a cloth, and the bucket of big cubes with its tongs */
    b.go(cn.x0 + 0.22, s.y, EAST, 1.1); m.go(cn.x0 + 0.22, s.y, EAST, 1.1);
    m.bx(-0.22, 0.2, 0, 0.014, -0.15, 0.15, 0x9aa2a8, { r: 0.005 }); b.as(CLOTH).lay(-0.2, 0.18, -0.13, 0.13, 0.0155, 0xe8e0d0); b.as(PLAIN); for (const [x, z] of [[-0.12, -0.06], [0.0, -0.06], [0.12, -0.06], [-0.12, 0.06], [0.0, 0.06]]) b.push(x, 0.016, z).lathe([[0.046, 0], [0.042, 0.085], [0.036, 0.095], [0, 0.088]], 8, 0xc4dce4).pop();
    m.push(0.38, 0, 0).lathe([[0.075, 0], [0.095, 0.02], [0.115, 0.17], [0.122, 0.178], [0.11, 0.17]], 12, 0xc7ccd1).hoop(0, 0.1, 0, 0.107, 0.006, 0xc99a4a, 12, 3).rod([0.02, 0.12, 0.02], [0.11, 0.27, 0.05], 0.008, 0xd8dee2, 4).pop();
    b.push(0.38, 0.13, 0); for (const [x, z, t] of [[-0.04, 0.02, 0.3], [0.04, -0.03, 0.9], [0.01, 0.05, 1.3]]) b.push(x, 0, z, 0.1, t, 0.1).bx(-0.038, 0.038, 0, 0.075, -0.038, 0.038, 0xe4f2fa, { r: 0.01, top: 0xffffff }).pop(); b.pop().as(WOOD); b.go(); m.go();
    const gl2 = glow(0xffc070, 0.9, 0.35); gl2.position.set(W(0.5), 1.75, Zof(s.y)); g.add(gl2);
    at = [cn.x0 + 0.1, s.y];
  } else if (id === 'wine') {
    /* THE WINE FRIDGE: a glass-front cold case under the bar, racked bottles, stemware hung upside down above */
    const s = S.wine0, y0 = s.y - 0.5, y1 = s.y + 0.5;
    /* the case is hollow, so the bottles standing in it are the ones you have in stock */
    b.go(0.63, s.y, EAST); m.go(0.63, s.y, EAST); const X = 0.625, D = 0.152, I = 0x1c1c20, P = 0x3a4650; b.as(PLAIN);
    b.bx(-X, X, 0, 0.055, 0, D, I, { r: 0.008, top: P }); b.bx(-X, X, 0.95, 1.0, -0.53, D, I, { r: 0.014, under: true }); for (const k of [-1, 1]) b.bx(k > 0 ? X - 0.05 : -X, k > 0 ? X : -X + 0.05, 0.04, 0.96, 0, D, I, { r: 0.008 }); b.patch(-X, X, 0.05, 0.95, 0.008, P);
    m.mould(0, 0.5, [[X - 0.02, 0.47, D], [X - 0.02, 0.47, D + 0.025], [X - 0.045, 0.445, D + 0.03], [X - 0.06, 0.43, D + 0.008]], 0xaab2b8); m.rod([X - 0.1, 0.3, D + 0.06], [X - 0.1, 0.7, D + 0.06], 0.013, 0xc99a4a, 6); for (const h of [0.33, 0.67]) m.rod([X - 0.1, h, D], [X - 0.1, h, D + 0.06], 0.009, 0xc99a4a, 5);
    for (let k = 0, h = 0.5; k < 4; k++) m.rod([-X + 0.05, h, 0.02 + k * 0.035], [X - 0.05, h, 0.02 + k * 0.035], 0.007, 0xc7ccd1, 4);
    b.patch(-0.09, 0.09, 0.955, 0.99, D + 0.001, 0x0a1a24); b.patch(-0.06, -0.02, 0.963, 0.982, D + 0.002, 0x8ae0ff); b.patch(0.0, 0.04, 0.963, 0.982, D + 0.002, 0x8ae0ff);
    const front = new THREE.Mesh(new THREE.PlaneGeometry(y1 - y0 - 0.1, 0.85), new THREE.MeshBasicMaterial({ color: 0x9ad0ff, transparent: true, opacity: 0.22 }));
    front.rotation.y = Math.PI / 2; front.position.set(W(0.758), 0.5, Zof(s.y)); g.add(front);
    const cold = new THREE.PointLight(0x9ad0ff, 1.6, 2.2, 1.6); cold.position.set(W(0.9), 0.5, Zof(s.y)); g.add(cold);
    /* the furthest first, so they are laid down in the order the corner camera would sort them */
    { const cone = new THREE.LatheGeometry([[0.05, 0.2], [0.012, 0.19], [0.007, 0.18], [0.007, 0.1], [0.03, 0.085], [0.058, 0.04], [0.054, 0], [0.046, -0.03]].map(q => new THREE.Vector2(...q)), 10); g.add(new THREE.Mesh(fuse([4, 3, 2, 1, 0].map(i => [cone, placed(W(1.3), 2.12, Zof(y0 + 0.1 + i * 0.2))])), new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.35, roughness: 0.05 }))); cone.dispose(); }
    /* the glass rack over the lane: slotted rails on two hangers */
    b.as(WOOD).go(1.3, s.y, EAST); m.go(1.3, s.y, EAST); for (const z of [-0.22, 0.22]) b.bx(-0.64, 0.64, 2.32, 2.37, z - 0.025, z + 0.025, 0x5a3420, { r: 0.01, under: true }); for (let i = 0; i <= 5; i++) b.bx(-0.64 + i * 0.25, -0.61 + i * 0.25, 2.29, 2.325, -0.24, 0.24, 0x4a2816, { r: 0, under: true }); for (const x of [-0.5, 0.5]) for (const z of [-0.22, 0.22]) m.rod([x, 2.37, z], [x, 3.38, z], 0.008, 0xc99a4a, 4);
    b.go(); m.go();
    at = [0.5, s.y];
  } else if (id === 'cocktails') {
    /* THE COCKTAIL STATION: a mat of tins and mixing glasses on the bar, bitters, a jar of limes */
    const s = S.ck0;
    b.go(cn.x0 + 0.26, s.y, EAST, 1.1).as(PLAIN); m.go(cn.x0 + 0.26, s.y, EAST, 1.1);
    b.bx(-0.36, 0.36, 0, 0.012, -0.2, 0.2, 0x1a1a1c, { r: 0.004 }); b.mat(-0.35, 0.35, -0.19, 0.19, 0.0135, 'barmat');
    m.push(-0.22, 0.014, -0.06).lathe([[0.055, 0], [0.062, 0.01], [0.078, 0.2], [0.082, 0.205], [0.076, 0.21], [0.07, 0.25], [0.04, 0.29], [0.042, 0.295], [0.04, 0.34], [0.02, 0.355], [0, 0.357]], 14, 0xc7ccd1).pop();   // the shaker
    b.push(-0.05, 0.014, -0.06).lathe([[0.056, 0], [0.062, 0.01], [0.066, 0.16], [0.056, 0.15], [0.052, 0.05], [0, 0.045]], 10, 0xb8d4dc).hoop(0, 0.11, 0, 0.066, 0.004, 0xffffff, 10, 3).pop(); m.rod([-0.05, 0.06, -0.06], [0.02, 0.31, -0.1], 0.006, 0xd8dee2, 4); m.ball(0.022, 0.315, -0.102, 0.012, 0xd8dee2, 6, 3);
    m.push(-0.13, 0.014, 0.1).lathe([[0.034, 0], [0.012, 0.055], [0.012, 0.06], [0.027, 0.105]], 9, 0xc99a4a).pop();   // the jigger
    [[0x5a1f14, 0xf4ecd8], [0x3a2216, 0xf0c83a], [0xb0302a, 0xf4ecd8]].forEach(([c, d], i) => b.push(0.08 + i * 0.07, 0.014, -0.1).lathe([[0.024, 0], [0.024, 0.075, d], [0.024, 0.09, c], [0.009, 0.11], [0.009, 0.135], [0.013, 0.14, 0x1a1412], [0.011, 0.165, 0x1a1412], [0, 0.17, 0x1a1412]], 8, c).pop());
    b.push(0.24, 0.014, 0.05).lathe([[0.05, 0], [0.09, 0.04], [0.095, 0.055], [0.085, 0.05]], 11, 0xe8e0d0); for (const [x, z, c] of [[-0.03, 0.02, 0x7ac040], [0.035, 0.015, 0x8fd14f], [0, -0.035, 0xf0c83a], [0.005, 0.01, 0x7ac040]]) b.ball(x, 0.07 + (c === 0x7ac040 ? 0.012 : 0), z, 0.032, c, 7, 4); b.pop();
    for (const [x, z] of [[0.05, 0.1], [0.1, 0.13]]) b.push(x, 0.018, z, 0.12).disc(0, 0, 0, 0.034, 0xffffff, 'citrus', 8).pop();
    b.as(WOOD).go(); m.go();
    const gl3 = glow(0xff9ad0, 0.8, 0.35); gl3.position.set(W(cn.x0 + 0.2), 1.4, Zof(s.y)); g.add(gl3);
    at = [cn.x0 + 0.2, s.y];
  } else if (id === 'boards') {
    /* CHARCUTERIE: a board on the pass ledge, cheese and meat on it */
    const y = 14.0, x = 0.7;
    b.go(x, y - 0.12, 0.12, 1.13); b.bx(-0.26, 0.2, 0, 0.026, -0.11, 0.11, 0x9a6a3a, { r: 0.01, t: { top: 'seatwood' } }); b.bx(0.19, 0.3, 0.002, 0.022, -0.028, 0.028, 0x9a6a3a, { r: 0.008 });
    b.as(PLAIN); b.push(-0.17, 0.026, -0.03, 0, 0.5).sawn([[-0.07, 0], [0.07, 0], [0.07, 0.055], [-0.07, 0.035]], -0.04, 0.03, 0xf4c850, { side: 0xe8b43a }).pop(); b.push(-0.15, 0.026, 0.065).lathe([[0.045, 0], [0.045, 0.03], [0.038, 0.036], [0, 0.036]], 9, 0xf6efe0).pop();
    for (let i = 0; i < 6; i++) b.push(-0.035 + i * 0.026, 0.03 + i * 0.004, -0.055 + (i % 2) * 0.012, 0.25, 0, 0.3).lathe([[0.034, 0], [0.034, 0.007, 0x8a2a24], [0.028, 0.008, 0xc85a4c], [0, 0.008, 0xd87a68]], 8, 0x8a2a24).pop();
    for (let i = 0; i < 9; i++) b.ball(0.11 + (i % 3) * 0.026, 0.04 + (i > 5 ? 0.02 : 0), 0.0 + (i / 3 | 0) * 0.024, 0.016, i % 4 ? 0x5a2a5a : 0x7a3f78, 5, 3); for (let i = 0; i < 4; i++) b.push(-0.03 + i * 0.03, 0.03, 0.06, 0.5, 0.2, 0).bx(-0.03, 0.03, 0, 0.05, -0.004, 0.004, i % 2 ? 0xe8c48a : 0xd8b070, { r: 0 }).pop();
    b.as(WOOD).go();
    at = [x, y - 0.1];
  } else if (id === 'glassware') {
    /* EXTRA GLASSWARE: racks of clean glasses stacked on the back counter by the washer, upside down */
    const y = S.wash.y;
    b.go(0.35, y, EAST, 0.95).as(PLAIN); m.go(0.35, y, EAST, 0.95);
    for (const h of [0, 0.19]) { b.bx(-0.38, 0.38, h, h + 0.03, -0.26, 0.26, 0x2f5f8a, { r: 0.01 }); for (const x of [-0.37, 0.37]) b.bx(x - 0.012, x + 0.012, h + 0.03, h + 0.11, -0.26, 0.26, 0x3a6f9c, { r: 0 }); for (const z of [-0.25, 0.25]) b.bx(-0.38, 0.38, h + 0.075, h + 0.11, z - 0.012, z + 0.012, 0x3a6f9c, { r: 0 });
      for (let i = 0; i < 5; i++) for (let k = 0; k < 3; k++) if (h || k === 2 || !i || i === 4) b.push(-0.29 + i * 0.145, h + 0.03, -0.165 + k * 0.165).lathe([[0.056, 0], [0.05, 0.13], [0.046, 0.145], [0, 0.14, 0xe8f6fa]], 7, (i + k) % 2 ? 0xb4d0da : 0xc8e0e8).pop(); }
    b.as(WOOD).go(); m.go();
    at = [0.35, y];
  } else if (id === 'tray4' || id === 'tray5' || id === 'tray6') {
    /* A BIGGER TRAY: each one bought is another on the stack on the back counter by the shots, a size up */
    const n = id === 'tray4' ? 0 : id === 'tray5' ? 1 : 2, y = S.shot.y + 0.5;
    { const r = 0.2 + n * 0.03, c = [0x2a2a2e, 0x7a4a22, 0x9a9ea4][n], h = n * 0.035; b.go(0.36, y, 0, 0.95 + h).as(PLAIN).lathe([[r - 0.03, 0], [r, 0.026], [r + 0.004, 0.032], [r - 0.012, 0.03], [r - 0.03, 0.008]], 20, c); b.disc(0, 0.009, 0, r - 0.03, [0x3a3a40, 0x94602e, 0xc8ced4][n], null, 20); b.ring(0, 0.0105, 0, r - 0.06, r - 0.05, [0xc99a4a, 0xe8c070, 0x7a1f1f][n], 20); b.as(WOOD).go(); }
    at = [0.36, y];
  } else if (id === 'tv') {
    const x = map.pads.tv.x, y = 14.05;
    /* THE TV, on an arm off the wall: a thin bezel, a chin with its badge and its standby light, vents and a lead */
    b.go(x, 14.18); m.go(x, 14.18); const vl = lvOf('tv'), vt = vl >= 10 ? 0xffc83d : 0xc99a4a, TW = 1.19;
    b.as(PLAIN).bx(-TW + 0.05, TW - 0.05, 1.97, 2.93, 0.04, 0.12, 0x101012, { r: 0.01 }); b.mould(0, 2.45, [[TW, 0.57, 0.1], [TW, 0.57, 0.15], [TW - 0.02, 0.55, 0.165], [TW - 0.06, 0.505, 0.165], [TW - 0.075, 0.49, 0.15]], 0x1c1c20);
    b.patch(-0.09, 0.09, 1.905, 1.93, 0.166, 0x9aa0a6); b.patch(TW - 0.16, TW - 0.13, 1.91, 1.925, 0.166, 0xff5a4a); b.tube([[0.8, 1.9, 0.05], [0.84, 1.8, 0.02], [0.9, 1.7, 0.03]], 0.009, 0x141416, 3); b.bx(0.85, 0.95, 1.6, 1.7, 0, 0.02, 0xe8e0d0, { r: 0.006 });
    /* its levels: a trim bar, a sound bar, a wooden surround, pennants, a brass top, a shelf with a trophy, more
       trophies, banners, and gold */
    if (vl >= 2) m.mould(0, 2.45, [[TW + 0.03, 0.6, 0.09], [TW + 0.03, 0.6, 0.155], [TW + 0.012, 0.582, 0.172], [TW - 0.02, 0.55, 0.168]], vl >= 10 ? vt : 0xb8c0c8);   // a bright metal trim all round it
    if (vl >= 3) { b.bx(-0.95, 0.95, 1.725, 1.855, 0.06, 0.2, 0x1c1c1e, { r: 0.03, under: true }); for (const k of [-0.62, 0.62]) b.pic(k - 0.28, k + 0.28, 1.755, 1.825, 0.2015, 'grille'); b.patch(-0.06, 0.06, 1.78, 1.8, 0.2015, 0x5ab0ff); }
    if (vl >= 4) b.as(WOOD).mould(0, 2.37, [[TW + 0.16, 0.72, 0], [TW + 0.16, 0.72, 0.09], [TW + 0.12, 0.68, 0.13], [TW + 0.04, 0.6, 0.12], [TW + 0.0, 0.56, 0.05]], 0x6a3f26);
    if (vl >= 5) { b.as(CLOTH); for (let k = -3; k <= 3; k++) { const u = k * 0.35, h = 3.33 + Math.abs(k) * 0.012, c = [0xd94f4f, 0xf4f0e0, 0x2f5fa8][(k + 3) % 3]; b.tri([u - 0.15, h, 0.05], [u, h - 0.25, 0.1], [u + 0.15, h, 0.05], c); b.patch(u - 0.155, u + 0.155, h - 0.035, h + 0.005, 0.056, 0xfff4dc); } b.as(PLAIN).tube([[-1.22, 3.38, 0.04], [0, 3.335, 0.05], [1.22, 3.38, 0.04]], 0.008, 0xf4ecd8, 3); }
    if (vl >= 6) { m.mould(0, 2.37, [[TW + 0.125, 0.685, 0.128], [TW + 0.125, 0.685, 0.142], [TW + 0.085, 0.645, 0.142], [TW + 0.085, 0.645, 0.125]], vt); for (const a of [-1, 1]) for (const b of [-1, 1]) m.ball(a * (TW + 0.105), 2.37 + b * 0.665, 0.14, 0.035, vt, 7, 4); }   // a brass bead let into the surround, a boss at each corner
    const cup = (u, k) => m.push(u, 1.66, 0.3).lathe([[0.07 * k, 0], [0.07 * k, 0.03 * k], [0.03 * k, 0.045 * k], [0.02 * k, 0.09 * k], [0.05 * k, 0.12 * k], [0.082 * k, 0.17 * k], [0.09 * k, 0.24 * k], [0.08 * k, 0.24 * k], [0.05 * k, 0.16 * k], [0, 0.14 * k]], 12, vt) && [-1, 1].forEach(s => m.tube([[s * 0.085 * k, 0.22 * k, 0], [s * 0.13 * k, 0.21 * k, 0], [s * 0.125 * k, 0.15 * k, 0], [s * 0.065 * k, 0.13 * k, 0]], 0.009 * k, vt, 4)) || m.pop();
    if (vl >= 7) { b.as(WOOD).bx(-0.88, 0.88, 1.605, 1.66, 0, 0.42, 0x5a3420, { r: 0.014, under: true }); for (const k of [-0.7, 0.7]) b.push(k, 1.61, 0, 0, -EAST).sawn([[0, 0], [0.32, 0], [0.3, -0.05], [0.1, -0.12], [0, -0.24]], -0.025, 0.025, 0x4a2816, { back: true }).pop(); cup(0, 1); }
    if (vl >= 8) for (const k of [-1, 1]) cup(k * 0.52, 0.72);
    if (vl >= 9) for (const k of [-1, 1]) { const u = k * 1.62, c = k < 0 ? 0xa82a2a : 0x2f5fa8; b.as(CLOTH).sawn([[u - 0.17, 3.0], [u + 0.17, 3.0], [u + 0.17, 1.95], [u, 1.82], [u - 0.17, 1.95]], 0.03, 0.045, c, { side: 0xf0d8a0 }); b.patch(u - 0.17, u + 0.17, 2.86, 2.9, 0.046, 0xf0d8a0); b.patch(u - 0.17, u + 0.17, 2.06, 2.09, 0.046, 0xf0d8a0); const s = []; for (let i = 0; i < 10; i++) { const r = i % 2 ? 0.05 : 0.115, a = i / 10 * Math.PI * 2 + Math.PI / 2; s.push([u + Math.cos(a) * r, 2.5 + Math.sin(a) * r]); } b.sawn(s, 0.045, 0.047, 0xf0d8a0); m.rod([u - 0.21, 3.0, 0.04], [u + 0.21, 3.0, 0.04], 0.014, vt, 6); for (const e of [-0.21, 0.21]) m.ball(u + e, 3.0, 0.04, 0.024, vt, 6, 4); }
    b.as(WOOD).go(); m.go();
    /* THE GAME ON IT, in the wall TV's big pixels: the crowd, a striped field with its yard lines and posts, two teams in line
       that break and run, the ball, a LIVE flag. (WHY.md) */
    const TX = 112, TY = 50, tvCan = document.createElement('canvas'); tvCan.width = TX; tvCan.height = TY;
    const tg = tvCan.getContext('2d'), tvTex = new THREE.CanvasTexture(tvCan); tvTex.colorSpace = THREE.SRGBColorSpace; tvTex.magFilter = THREE.NearestFilter;
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(2.24, 0.99), new THREE.MeshBasicMaterial({ map: tvTex }));
    screen.position.set(W(x), 2.45, Zof(14.18) + 0.151); g.add(screen);
    const wash = spill(0x5aa8ff, 4.2, 2.6, 0.3, 'n'); wash.position.set(W(x), 2.35, Zof(14.12)); g.add(wash);
    const L = new THREE.PointLight(0x7ab8ff, 2.5, 6, 1.4); L.position.set(W(x), 2.2, Zof(y - 1.2)); g.add(L);
    const px = (a, b, c, d, col) => { tg.fillStyle = col; tg.fillRect(Math.round(a), Math.round(b), c, d); };
    let last = -1;
    anim = (t) => {
      const f = Math.floor(t * 9); if (f === last) return; last = f;
      const pan = f % 14, run = (t % 7) / 7, go = Math.max(0, run - 0.25) / 0.75;   // each play: they line up, then go
      for (let i = 0; i < 9; i++) px(i * 14 - pan % 14, 9, 14, TY, i % 2 ? '#2f7d3a' : '#38903f');
      px(0, 0, TX, 9, '#20243a'); for (let i = 0; i < 56; i++) { const h = Math.sin(i * 12.9) * 43758.5, r = h - Math.floor(h); px(i * 2, 1 + (i % 3) * 2 + (r > 0.7 && f % 4 < 2 ? -1 : 0), 1, 2, ['#d8a878', '#8a5a3a', '#e8505a', '#4a8ae0', '#f4e8d0'][i % 5]); } px(0, 8, TX, 2, '#e8e4d8');
      for (let i = -1; i < 6; i++) { const X = i * 24 + 12 - pan * 24 / 14; px(X, 10, 1, TY, '#d8f0d8'); for (let k = 0; k < 4; k++) px(X + 11, 14 + k * 11, 2, 1, '#a8d8a8'); }
      px(100, 4, 1, 14, '#ffd84a'); px(97, 4, 7, 1, '#ffd84a'); px(97, 0, 1, 5, '#ffd84a'); px(103, 0, 1, 5, '#ffd84a');
      for (let k = 0; k < 2; k++) for (let i = 0; i < 6; i++) { const s = k ? 1 : -1, w = Math.sin(t * 5 + i * 2.1 + k), X = 52 + s * (5 - go * (8 + (i * 7) % 11)) + go * 18 + w * go * 3, Y = 14 + i * 5.6 + Math.cos(t * 3 + i * 1.7) * go * 3; px(X, Y + 4, 3, 1, '#1d4f26'); px(X, Y, 3, 3, k ? '#e04a3a' : '#f4f0e4'); px(X + (k ? 0 : 1), Y - 1, 2, 1, k ? '#ffd070' : '#2f5fa8'); px(X + (f + i) % 2, Y + 3, 1, 1, '#2a2420'); }
      px(44 + go * 44, 28 - Math.sin(go * Math.PI) * 18, 2, 1, '#8a4a22'); px(45 + go * 44, 27 - Math.sin(go * Math.PI) * 18, 1, 1, '#f4e8d0');
      px(3, 12, 21, 7, '#16202c'); px(5, 14, 3, 3, f % 8 < 5 ? '#ff4a3a' : '#5a2420'); for (const [a, b, c, d] of [[10, 14, 1, 3], [10, 16, 2, 1], [13, 14, 1, 3], [15, 14, 1, 2], [17, 14, 1, 2], [16, 16, 1, 1], [19, 14, 1, 3], [20, 14, 2, 1], [20, 16, 2, 1]]) px(a, b, c, d, '#ffffff');
      tvTex.needsUpdate = true; L.intensity = 2.2 + Math.sin(t * 13) * 0.4;
    };
    at = [x, y - 0.5];
  }
  return { g, b, m, at, anim };
}

export function createRenderer(canvas, { cfg, upgrades }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  const sharp = Math.min(2, window.devicePixelRatio || 1);
  renderer.setPixelRatio(sharp);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x120c0b);
  const camera = new THREE.PerspectiveCamera(12, 1, 1, 500);
  const env = studio(renderer), ROOM_SHINE = 0.6;
  const halos = createHalos(scene, glowTex);
  let lit = false;   // something new was built: give what shines in it the studio
  /* THE POUR UP CLOSE is its own file. (WHY.md) */
  let pov = null, povComing = null; const told = new Map(), tell = (what, ...a) => { if (pov) return pov[what](...a); const k = what + (what === 'setStation' && a[1] != null ? ' top' : ''); told.delete(k); told.set(k, [what, a]); };
  /* what the next view needs is made ready a little at a time (ready.js): the pour, what is hidden in the room, and the look with no shine */
  let prep = null, prepComing = null, bareWant = false, hiddenKey = 0;
  const loadPrep = () => (prepComing = prepComing || late('./ready.js?v=6').then((M) => { prep = M.createReady(renderer); }));
  const loadPov = () => pov ? Promise.resolve(true) : (povComing = povComing || Promise.all([late('./pov.js?v=142'), late('./liquid.js?v=1'), loadPrep()]).then(([M, L]) => { const p = M.createPov(cfg, renderer, C, L.createLiquid); prep.add('room', L.roomGlass(prep, P_.glass, DRINK_COL, cfg, scene, camera, () => P_.glass.count && !shown)); if (isLite()) goLite(p.scene); pov = p; for (const [k, a] of told.values()) pov[k](...a); told.clear(); return true; }));

  /* THE ENTERTAINMENT is its own file too (acts.js): asked for by the first night with an act on */
  let show = null, showComing = null;
  /* the light round what needs you, and what a tap lands on (touch.js). play.js brings it */
  let touch = null;
  const loadShow = () => showComing = showComing || late('./acts.js?v=47').then((M) => { show = M.createShow(cfg, world); });

  /* THE WORLD: everything in the room lives in one group at the world's scale (room.js, K). (WHY.md) */
  const world = new THREE.Group(); world.scale.setScalar(K); scene.add(world);
  const WX = (x) => x - 4, WZ = (y) => 7 - y;   // a spot on the floor, outside the group
  /* the fill light is the weather's: warm on a clear night, cooler and lower when it rains so the lamps do the work, a
     pale cold light when it snows */
  const hemi = new THREE.HemisphereLight(0x8a6a58, 0x20140f, 0.55); scene.add(hemi);
  /* [the fill's colour and strength, the big warm light's colour and share, the dark beyond the street] */
  const SKY = { clear: [0x8a6a58, 0.55, 0xffc48a, 1, 0x120c0b], rain: [0x58607a, 0.5, 0xd8b49c, 0.7, 0x0b0d14], snow: [0x9aa6c8, 0.72, 0xe9d8cc, 0.9, 0x141924], dusk: [0xb9a8dc, 1.0, 0xffc48a, 1, 0x2a2230] }, skyTo = new THREE.Color(0x8a6a58), keyTo = new THREE.Color(0xffc48a), bgTo = new THREE.Color(0x120c0b), evening = new THREE.Color();
  let keyShare = 1;
  let weather = 'clear';
  /* GOLDEN HOUR, for the street view (front.js). (WHY.md) */
  const sun = new THREE.DirectionalLight(0xffb478, 0); sun.position.set(-20, 10, 24); scene.add(sun);
  /* and the sky's own cool light on what the sun does not reach, so the shaded side is blue brick and not a black wall */
  const skyFill = new THREE.DirectionalLight(0xb4acd8, 0); skyFill.position.set(22, 13, 5); scene.add(skyFill);
  const skyU = { uTime: { value: 0 }, uSun: { value: new THREE.Vector3(-0.62, 0.07, -0.78).normalize() }, uWet: { value: 0 } };
  const sky = new THREE.Mesh(new THREE.BoxGeometry(480, 480, 480), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false, toneMapped: false, uniforms: skyU,
    vertexShader: 'varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec3 vDir; uniform float uTime; uniform vec3 uSun; uniform float uWet;
      float h21(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h21(i), h21(i + vec2(1.0, 0.0)), f.x), mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), f.x), f.y); }
      float fbm(vec2 p) { float a = 0.5, s = 0.0; for (int i = 0; i < 4; i++) { s += a * vn(p); p *= 2.03; a *= 0.5; } return s; }
      vec3 band(float e) {
        vec3 c0 = vec3(1.0, 0.72, 0.42), c1 = vec3(0.98, 0.56, 0.5), c2 = vec3(0.72, 0.46, 0.72), c3 = vec3(0.36, 0.33, 0.66), c4 = vec3(0.13, 0.16, 0.38);
        if (e < 0.1) return mix(c0, c1, e / 0.1); if (e < 0.25) return mix(c1, c2, (e - 0.1) / 0.15); if (e < 0.5) return mix(c2, c3, (e - 0.25) / 0.25); return mix(c3, c4, min(1.0, (e - 0.5) / 0.4));
      }
      void main() {
        vec3 d = normalize(vDir);
        /* big pixels: the sky is cut into squares by angle, and every square is one colour */
        float PX = 0.0042; vec2 ang = vec2(atan(d.x, -d.z), asin(clamp(d.y, -1.0, 1.0))); vec2 cell = floor(ang / PX); vec2 a = (cell + 0.5) * PX;
        float e = max(0.0, a.y) / 1.2;
        /* nine flat bands with a checker of dither where two meet */
        float steps = 14.0, q = e * steps, f = fract(q), dth = mod(cell.x + cell.y, 2.0) * 0.4 + 0.3;
        vec3 col = band((floor(q) + step(dth, f)) / steps);
        vec3 pd = vec3(sin(a.x) * cos(a.y), sin(a.y), -cos(a.x) * cos(a.y));
        float sd = max(0.0, dot(pd, uSun));
        col += vec3(1.0, 0.48, 0.26) * (floor(pow(sd, 6.0) * 6.0) / 6.0) * 0.55 + vec3(1.0, 0.9, 0.62) * step(0.9992, sd);
        /* clouds: long and flat, lit peach underneath and mauve on top, drifting */
        vec2 cp = vec2(a.x * 1.7 + uTime * 0.006, a.y * 8.0);
        float n = fbm(cp + vec2(0.0, 3.0)) * smoothstep(0.03, 0.12, a.y) * smoothstep(0.62, 0.3, a.y);
        float thr = mix(0.43, 0.34, uWet);
        if (n > thr) { float lit = fbm(cp + vec2(0.0, 2.72)) - n; vec3 cc = mix(vec3(0.62, 0.42, 0.62), vec3(1.0, 0.76, 0.6), step(0.0, lit + 0.035 + sd * 0.1)); cc = mix(cc, vec3(1.0, 0.9, 0.78), step(0.06, lit) * 0.6); col = mix(col, mix(cc, vec3(0.42, 0.4, 0.5), uWet * 0.7), n > thr + 0.02 ? 1.0 : 0.6); }
        else if (a.y > 0.5) { float st = h21(cell); col += vec3(1.0, 0.96, 0.86) * step(0.9972, st) * (0.55 + 0.45 * sin(uTime * 2.0 + st * 90.0)) * smoothstep(0.5, 0.9, a.y); }
        /* below the horizon: the haze the town stands in */
        if (d.y < 0.0) col = mix(band(0.0), vec3(0.4, 0.3, 0.36), min(1.0, -d.y * 6.0));
        gl_FragColor = vec4(mix(col, vec3(0.5, 0.48, 0.56), uWet * 0.35), 1.0);
      }` }));
  sky.frustumCulled = false; sky.renderOrder = -100; sky.visible = false; scene.add(sky);
  let dusk = 0;
  const key = new THREE.SpotLight(0xffc48a, 90, 30, 0.95, 0.65, 1.1);
  key.castShadow = true; key.shadow.mapSize.set(sharp > 1 ? 2048 : 1024, sharp > 1 ? 2048 : 1024); key.shadow.bias = -0.0004; key.shadow.radius = 4;
  scene.add(key, key.target);
  /* THE HOUR IN PLAY (`dusk.js`, `CONFIG.light`): golden hour as a night opens, dusk, the blue hour, night. (WHY.md) */
  const sunlight = createSunlight(scene), HOME_SUN = sun.color.clone(), HOME_FILL = skyFill.color.clone(), calm = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const NIGHT = lightAt(cfg, Infinity); let hour = NIGHT, ownLamps = [], still = [], hangs = [], airNow = 0;

  /* ---------------------------------------------------------------- the room, rebuilt from the layout */
  let map = null, room = null, decor = null, roomKey = '', decorKey = '', seats = [];
  const shellKey = (L) => JSON.stringify([L.barExt, L.wide, L.wide2, L.patio, L.styles, L.name, L.stool5, L.stool6]) + JSON.stringify(L.menu || {}) + (L.house ? JSON.stringify(L.house) + Object.values(L.house).map(lookOf) : '') + (L.board && L.board.star);
  const itemsKey = (L) => JSON.stringify(L.items) + map.w + map.patio + ((L.lv || {}).tables || 1) + (moment && moment.id === 'tables' ? 'm' : '');
  function dispose(g) {
    if (!g) return; world.remove(g);
    g.traverse(o => { if (o.geometry) o.geometry.dispose(); for (const m of o.material ? [].concat(o.material) : []) { const own = m.map && m.map.userData.temp; if (own) m.map.dispose(); if (!m.map || own || m.map.userData.sheet) m.dispose(); } });
  }
  const known = new Set(), ground = createGround();
  let rising = null, footing = false, first = true;
  /* THE UPGRADE MOMENT (the owner, 2026-12-09: "Let's build the upgrade moment fully"). (WHY.md) */
  const ROOM_PIECES = new Set(['stools', 'bartop', 'taps', 'shelf', 'washer', 'door', 'lamps', 'open']);
  const HUNG = { lamps: 2.75, open: 2.86 };
  /* the tables are in the decor and these three are bought upgrades, so each is lifted out of where it is drawn */
  const BOUGHT = { jukebox: 'jukebox', tv: 'tv', pass: 'kitchen' };
  const seatsOnly = (L, seat) => ({ ...L, items: L.items.filter(i => ((cfg.items[i.id] || {}).cat === 'seat') === seat) });
  const strip = (g) => { world.remove(g); g.traverse(o => { if (o.geometry) o.geometry.dispose(); }); };   // for a copy in materials the room goes on using
  let moment = null, shell = '';
  const pivot = (g, at, h) => { const piv = new THREE.Group(); piv.position.set(W(at[0]), h, Zof(at[1])); g.position.set(-W(at[0]), -h, -Zof(at[1])); piv.add(g); world.add(piv); return piv; };
  function leveled(id, lv, at, L) {
    if (moment) endMoment();
    if (!map || !at) return;
    moment = { id, at, t0: clock, stage: 0, old: null, neu: null };
    if (ROOM_PIECES.has(id)) {
      const h = HUNG[id] || 0, was = buildRoom(map, L, cfg, { only: id, lv: { [id]: lv - 1 } }).group;
      /* a long piece (the row of stools, the bar top) gets its dust and its stars along its whole length */
      was.updateMatrixWorld(true); const bx = new THREE.Box3().setFromObject(was);
      if (isFinite(bx.min.x)) { const sx = bx.max.x - bx.min.x, sz = bx.max.z - bx.min.z, cx = (bx.min.x + bx.max.x) / 2 * K + 4, cy = 7 - (bx.min.z + bx.max.z) / 2 * K; moment.run = sx > sz ? [cx, cy, sx * K * 0.36, 0] : [cx, cy, 0, sz * K * 0.36]; }
      moment.old = pivot(was, at, h);
      moment.neu = pivot(buildRoom(map, L, cfg, { only: id }).group, at, h); moment.neu.visible = false;
      lit = true;
    } else if (id === 'tables') {
      const all = seatsOnly(L, true), mids = all.items.filter(i => placeOf(map, cfg.items[i.id], i)).map(i => { const c = placeOf(map, cfg.items[i.id], i); return [c.cx, c.cy, at[2]]; });
      if (mids.length) moment.spots = [mids[0], mids[mids.length >> 1], mids[mids.length - 1]];
      moment.old = pivot(buildDecor(map, { ...all, lv: { ...L.lv, tables: lv - 1 } }, cfg, -1), at, 0);
      moment.neu = pivot(buildDecor(map, all, cfg, -1), at, 0); moment.neu.visible = false; lit = true;
    } else if (BOUGHT[id] && room) {
      const now = room.lvOf, d = drawUpgrade(BOUGHT[id], map, cfg, (k) => k === id ? lv - 1 : now(k), chromeMat);
      if (d.b.n) d.g.add(d.b.mesh(flat)); if (d.m.n) d.g.add(d.m.mesh(shiny));
      d.g.children.filter(c => c.isLight).forEach(c => d.g.remove(c));   // the piece's own light stays in the room all through: one more would build every shader again
      moment.old = pivot(d.g, at, 0); moment.oldAnim = d.anim; moment.up = ups[BOUGHT[id]]; if (moment.up.rise >= 0) { moment.up.rise = -1; moment.up.piv.scale.set(1, 1, 1); }
    }
  }
  /* an upgrade's own group is what drops in, so it only has to be put back */
  const showUp = (u, on) => { for (const g of u.piv.children) for (const c of g.children) if (!c.isLight) c.visible = on; };
  function endMoment() { const m = moment; if (m.up) { if (m.old) strip(m.old); showUp(m.up, true); m.up.piv.position.y = 0; m.up.piv.scale.set(1, 1, 1); settledKey = '-'; } else { dispose(m.old); dispose(m.neu); } moment = null; }
  const spot = (m, k) => m.spots ? m.spots[Math.round(Math.max(-1, Math.min(1, k))) + 1] : m.run ? [m.run[0] + m.run[2] * k, m.run[1] + m.run[3] * k, m.at[2]] : m.at;
  function playMoment() {
    const m = moment, t = clock - m.t0, u = t - 0.5;
    if (m.up) showUp(m.up, u >= 0); if (m.old && m.oldAnim) m.oldAnim(clock);
    if (m.old) { const a = Math.min(1, t / 0.5); m.old.position.x = W(m.at[0]) + Math.sin(t * 70) * 0.04 * a; m.old.position.z = Zof(m.at[1]) + Math.cos(t * 55) * 0.03 * a; m.old.rotation.z = Math.sin(t * 46) * (m.spots ? 0.002 : 0.012) * a; }
    if (m.stage === 0 && u >= 0) { m.stage = 1; for (const k of [-1, 0, 1]) dust(spot(m, k)[0], spot(m, k)[1], 1.5, 6); if (m.up) { if (m.old) strip(m.old); m.neu = m.up.piv; } else dispose(m.old); m.old = null; if (m.neu) m.neu.visible = true; }
    if (m.neu && u >= 0) {
      /* a fall, then two bounces that die away, with a squash as it lands */
      const v = u - 0.26, base = HUNG[m.id] || 0;
      m.neu.position.y = base + (v < 0 ? 1.9 * (1 - Math.pow(u / 0.26, 2)) : Math.abs(Math.sin(v * 9)) * 0.22 * Math.exp(-v * 5));
      m.neu.scale.y = v < 0 ? 1.04 : 1 - Math.sin(Math.min(1, v / 0.5) * Math.PI * 3) * 0.09 * Math.exp(-v * 5);
    }
    if (m.stage === 1 && u >= 0.26) { m.stage = 2; sparkle(m); }
    if (t >= 1.7) m.done = true;
  }
  function sync(L, time, settle) {
    if (moment && moment.done) endMoment();
    const sh = shellKey(L), sk = sh + JSON.stringify(L.lv || {}) + (moment && ROOM_PIECES.has(moment.id) ? moment.id : '') + (!L.wide && L.items.some(o => o.spot === 'corner') ? 'corner' : '');   // the jukebox moves along for it
    if (sk !== roomKey) {
      const first = !roomKey, same = sh === shell; roomKey = sk; shell = sh;
      map = layHouse(buildMap(L), cfg, L);
      dispose(room && room.group);
      room = buildRoom(map, L, cfg, { ground: ground.tex, skip: moment && ROOM_PIECES.has(moment.id) ? moment.id : undefined }); footing = true; world.add(room.group); lit = true;
      key.position.set(WX(map.w * 0.5 + 0.2), 8.5, WZ(6.5)); key.target.position.set(WX(Math.min(6.5, map.w * 0.4)), 0, WZ(8));
      key.distance = 14 + map.w * 1.4;
      sunlight.setRoom(map, frontHoles(map));
      /* the pub's own lamps, with how bright each was built: they read stronger as it gets dark */
      hangs = room.lampAt.map(([x, y]) => [WX(x), 2.52 * K, WZ(y), x < 10 ? 1 : 0.8]);
      ownLamps = []; room.group.traverse(o => { if (o.isPointLight && !room.pendants.includes(o) && o !== room.neonLight) ownLamps.push([o, 'intensity', o.intensity]); else if (o.isSprite && o.userData.piece === 'lamps') ownLamps.push([o.material, 'opacity', o.material.opacity]); });
      placeUpgrades();
      if (!first && !settle && !same) dust(map.w / 2, 7, 3);
      resize();
      tell('setStation', 'lager', LOOK.bartop[L.styles.bartop] || LOOK.bartop.walnut);
      povDrink = null; povKey = '';
    }
    const wants = !newModels() && L.items.some(it => isLate(cfg.items[it.id])); if (wants && !newModels(true) && !lateHeld()) loadNew();   // the frame after they arrive, the key has changed
    const ik = itemsKey(L) + !!newModels();
    if (ik !== decorKey) {
      decorKey = ik;
      /* the newest piece rises in on its own, then joins the bake */
      let fresh = null;
      for (const it of L.items) if (!known.has(it.uid) && cfg.items[it.id] && !(isLate(cfg.items[it.id]) && !newModels())) { if (roomKey && !settle && decor) fresh = it; known.add(it.uid); }
      dispose(decor); decor = buildDecor(map, moment && moment.id === 'tables' ? seatsOnly(L, false) : L, cfg, fresh ? fresh.uid : -1); world.add(decor); lit = true;
      if (rising) { dispose(rising.g); rising = null; }
      if (fresh) {
        const piv = new THREE.Group(), g = buildPiece(map, fresh, cfg);
        const at = !fresh.wall ? (() => { const c = placeOf(map, cfg.items[fresh.id], fresh) || { cx: 5, cy: 7 }; return [c.cx, c.cy]; })() : fresh.wall === 'b' ? [fresh.at, 14] : [map.w, fresh.at];
        piv.position.set(W(at[0]), 0, Zof(at[1])); g.position.set(-W(at[0]), 0, -Zof(at[1])); piv.add(g); world.add(piv);
        rising = { g: piv, t0: time, at, uid: fresh.uid, L };
        dust(at[0], at[1], 1.2);
      }
      seats = seatsOf(map, L, cfg.items);
      still = shadeOf(L); footing = true;
    }
    if (lit) { lit = false; hiddenKey++; shine(scene, env, ROOM_SHINE); halos.gather(); }
  }

  /* WHAT THE REGULARS LEFT and the coaster board (`buildMemory` in room.js): one mesh, built again only when there is
     something new on the wall. A keepsake that has just come drops onto its nail on its own first. */
  const HANG_WAIT = 2.4;   // after the card up top that says what it is (main.js `toast`) has gone
  let memory = null, memKey = '', memFrom = null, hung = null;
  const lookKey = () => roomKey + decorKey + settledKey;   // changes when anything the light is drawn round does
  function memSync(S, time, settle) {
    const keeps = Object.keys(cfg.regulars.list).filter(id => heartsOf(cfg, S.regs[id]) >= cfg.regulars.keepAt), k = roomKey.length + '|' + map.counter.y0 + '|' + keeps.join() + '|' + S.coasters.length + '|' + S.seed;
    if (k === memKey) return;
    memKey = k;
    const list = coastersFor(cfg, S.coasters, S.flags).map(c => S.coasters.includes(c.id) ? [parseInt(COASTER_COL[coasterKind(cfg, c)].slice(1), 16), c.kind === 'drink' ? new THREE.Color(cfg.drinks[c.of].color).getHex() : 0xfff3df] : null);
    if (hung) { dispose(hung.g); hung = null; }
    const fresh = memFrom && memFrom.seed === S.seed && !settle ? keeps.find(id => !memFrom.keeps.includes(id)) : null;
    memFrom = { seed: S.seed, keeps };
    dispose(memory);
    memory = buildMemory(map, cfg, { keeps: keeps.filter(id => id !== fresh), coasters: list }); world.add(memory);
    if (fresh) { const g = buildMemory(map, cfg, { keeps: [fresh], coasters: [] }, fresh); g.visible = false; world.add(g); hung = { g, t: -HANG_WAIT }; }
  }
  /* what stands still on the floor and how much shade it makes: [x, y, how wide, how tall, how dark], in metres */
  function shadeOf(L) {
    const out = [];
    for (const st of map.seats) if (st.kind === 'stool') out.push([st.x, st.y, 0.2, 0.6, 0.9]);
    const TALL = { table2: 0.62, table4: 0.62, hightop: 0.88, booth: 0.8, picnic: 0.6, plant: 1.1, arcade: 1.3, pool: 0.7, popcorn: 1.1 };
    for (const it of L.items) {
      const def = cfg.items[it.id]; if (!def || it.gx == null || isLate(def)) continue;
      const c = cellsOf(def, it), w = Math.min(c.cw, c.cd) * K / 2; out.push([c.cx, c.cy, Math.max(0.34, w * 0.9), TALL[it.id] || 0.5, 1]);
    }
    return out;
  }
  /* the lights for this minute of this night. The weather still reads: rain lets no sun in and dulls the sky, snow pales it. */
  function lightRoom(H, time) {
    const Wx = cfg.light.weather[weather] || cfg.light.weather.clear, sunK = H.sun * Wx.sun;
    sun.color.setRGB(H.sunC[0], H.sunC[1], H.sunC[2], THREE.SRGBColorSpace); sun.intensity = 11 * sunK;
    skyFill.color.setRGB(H.skyC[0], H.skyC[1], H.skyC[2], THREE.SRGBColorSpace); skyFill.intensity = 2.2 * H.sky * Wx.sky;
    /* a little of it reaches every south face whatever the panes do, so the shaded side of a guest still has a warm edge */
    sunlight.sun(sunK, H.low, 0.09, H.sunC, calm ? 0 : time, sharp * 2);
    setStreetHour({ golden: H.golden * (1 - Wx.grey), grey: H.golden * Wx.grey, blue: H.blue, night: H.night });
    STREET_LIGHT.sun.value.set(H.sunC[0], H.sunC[1] * H.sunC[1], H.sunC[2] * H.sunC[2]).multiplyScalar(1.7 * sunK);
    STREET_LIGHT.windows.value = Math.min(1, H.windows + (weather === 'clear' ? 0 : 0.3 * H.golden));
  }

  /* ---------------------------------------------------------------- the upgrades */
  const flat = painted({ roughness: 0.78, metalness: 0.05 }), shiny = polished();
  const chromeMat = chrome();
  const ups = {};
  for (const id of upgrades) ups[id] = { piv: new THREE.Group(), rise: -1, anim: null, built: false };
  for (const id in ups) { ups[id].piv.visible = false; world.add(ups[id].piv); }
  function placeUpgrades() {
    settledKey = '-';   // built again, so gathered again
    for (const id in ups) {
      const u = ups[id];
      while (u.piv.children.length) { const c = u.piv.children[0]; u.piv.remove(c); c.traverse(o => { if (o.geometry) o.geometry.dispose(); }); }
      const made = drawUpgrade(id, map, cfg, room.lvOf, chromeMat), { g, b, m, at } = made;
      if (made.anim) u.anim = made.anim;
      if (id === 'mixers') testCorner(b, m);
      u.solid = [];
      if (b.n) { const mm = b.mesh(flat); mm.castShadow = true; g.add(mm); u.solid.push(mm); }
      if (m.n) { const mm = m.mesh(shiny); mm.castShadow = true; g.add(mm); u.solid.push(mm); }
      u.piv.position.set(W(at[0]), 0, Zof(at[1])); g.position.set(-W(at[0]), 0, -Zof(at[1])); u.piv.add(g); u.at = at;
    }
  }
  /* ONCE IT HAS RISEN, an upgrade's boxes join one mesh with everyone else's: two draw calls for all of them (the painted
     and the metal), and not two each. (WHY.md) */
  /* THE TEST CORNER, on the back counter once there are mixers: a tin tray, two jars, the notebook and its pencil. What is being made stands in the first jar,
     drawn with the room's own glasses (`ui.jar`) */
  const JAR = [0.42, 7.02];
  function testCorner(b, m) {
    b.go(0.36, 7.22, Math.PI / 2, 0.95).as(PLAIN); m.go(0.36, 7.22, Math.PI / 2, 0.95);
    b.push(0, 0, 0, 0, 0, 0, 1.4); m.push(0, 0, 0, 0, 0, 0, 1.4);   // bigger than life, to read on a phone
    m.bx(-0.3, 0.3, 0, 0.012, -0.15, 0.15, 0xaab2b8, { r: 0.005 }); for (const z of [-0.15, 0.15]) m.rod([-0.3, 0.02, z], [0.3, 0.02, z], 0.01, 0xd8dee2, 5); for (const x of [-0.3, 0.3]) m.rod([x, 0.02, -0.15], [x, 0.02, 0.15], 0.01, 0xd8dee2, 5);
    for (const [x, z, c] of [[0.2, -0.05, 0xd8c08a], [0.12, 0.07, 0x9a5a3a]]) b.push(x, 0.012, z).lathe([[0.04, 0], [0.048, 0.01], [0.048, 0.1, c], [0.036, 0.12, c], [0.04, 0.125, 0x8a5a30], [0.04, 0.15, 0x8a5a30], [0, 0.152, 0x8a5a30]], 9, c).pop();
    b.push(-0.05, 0.012, 0.03, 0, 0.3).bx(-0.07, 0.07, 0, 0.022, -0.1, 0.1, 0x7a2430, { r: 0.004 }); b.lay(-0.06, 0.06, -0.09, 0.09, 0.0235, 0xf4ecd8); for (let i = 0; i < 4; i++) b.lay(-0.045, 0.045 - i * 0.012, -0.065 + i * 0.035, -0.058 + i * 0.035, 0.0245, 0x5a6a80);
    b.rod([-0.05, 0.034, 0.08], [0.075, 0.034, -0.03], 0.008, 0xe0a030, 5).pop(); b.pop(); m.pop(); b.as(WOOD).go(); m.go();
  }
  const settled = new THREE.Group(); world.add(settled);
  let settledKey = '';
  /* THE FLOOR'S SHADE AND WEAR (relief.js): what stands on it, and the ways people walk */
  function groundWork() {
    footing = false; const solid = [...room.solid, ...decor.children.filter(m => m.castShadow), ...settled.children], [dx] = map.doorIn, cn = map.counter, x = map.stoolX + 0.75, W = [[dx, -0.2, dx, 1.6], [dx, 1.6, x, 2.6], [x, 2.6, x, cn.y1], [x, 2.6, x, cn.y1 - 2], [1.45, cn.y0 - 0.6, 1.45, 13], [1.45, cn.y0, 1.45, 11], [x, cn.y0 - 0.6, 1.45, cn.y0 - 0.6]];
    for (const s of seats) if (s.kind !== 'stool') W.push([dx, 1.6, s.x, s.y], [x, 7, s.x, s.y]); else W.push([x, s.y, s.x, s.y]);
    ground.set(map.w, K, solid.map(m => m.geometry), W, first); first = false;
  }
  const atRest = (u) => u.piv.visible && u.rise < 0 && !(moment && !moment.done && moment.up === u);
  function settleUpgrades() {
    let key = ''; for (const id in ups) if (atRest(ups[id])) key += id + ',';
    if (key === settledKey) return; settledKey = key; footing = true;
    while (settled.children.length) { const c = settled.children[0]; settled.remove(c); c.geometry.dispose(); }
    const parts = [[flat, []], [shiny, []]];
    for (const id in ups) { const u = ups[id], on = atRest(u); for (const m of u.solid || []) { m.visible = !on; if (on) parts.find(p => p[0] === m.material)[1].push(m.geometry); } }
    for (const [mat, list] of parts) {
      if (!list.length) continue;
      const g = new THREE.BufferGeometry();
      for (const k of ['position', 'normal', 'color', 'uv']) {
        const out = new Float32Array(list.reduce((n, q) => n + q.attributes[k].array.length, 0)); let at = 0;
        for (const q of list) { out.set(q.attributes[k].array, at); at += q.attributes[k].array.length; }
        g.setAttribute(k, new THREE.BufferAttribute(out, k === 'uv' ? 2 : 3));
      }
      const m = new THREE.Mesh(g, mat); m.castShadow = true; settled.add(m); thinShadow(m);
    }
  }

  /* ---------------------------------------------------------------- pads (after hours) */
  const pads = {};
  for (const id of upgrades) {
    const u = cfg.economy.upgrades[id];
    const tex = canvasTex(256, 256, (g, w, h) => {
      g.strokeStyle = 'rgba(255,214,120,.95)'; g.lineWidth = 10; g.setLineDash([22, 14]);
      g.beginPath(); g.roundRect(10, 10, w - 20, h - 20, 36); g.stroke();
      g.fillStyle = 'rgba(30,18,10,.55)'; g.fill();
      g.fillStyle = '#ffe2a0'; g.font = '800 40px system-ui, sans-serif'; g.textAlign = 'center';
      g.fillText(u.name.toUpperCase(), w / 2, 112);
      g.font = '900 56px system-ui, sans-serif'; g.fillText('$' + u.cost, w / 2, 182);
    });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.4), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }));
    m.rotation.x = -Math.PI / 2; m.visible = false; world.add(m);
    pads[id] = m;
  }

  /* ---------------------------------------------------------------- the placing ghost and the grid */
  let ghost = null, ghostKey = '';
  const gridMat = new THREE.LineBasicMaterial({ color: 0xffd27a, transparent: true, opacity: 0.22 });
  let gridLines = null, gridKey = '';
  function showGrid(on) {
    const k = on ? JSON.stringify(map.grid) : '';
    if (k === gridKey) return; gridKey = k;
    if (gridLines) { world.remove(gridLines); gridLines.geometry.dispose(); gridLines = null; }
    if (!on) return;
    const pts = [];
    for (const g of map.grid) {
      for (let x = g.gx0; x <= g.gx1; x++) pts.push(W(x), 0.02, Zof(g.gy0), W(x), 0.02, Zof(g.gy1));
      for (let y = g.gy0; y <= g.gy1; y++) pts.push(W(g.gx0), 0.02, Zof(y), W(g.gx1), 0.02, Zof(y));
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    gridLines = new THREE.LineSegments(geo, gridMat); world.add(gridLines);
  }
  /* the spots along the back wall and by the door, drawn on the floor while a big piece is being picked */
  let spotLines = null, spotKey = '';
  function showSpots(on, L) {
    const k = on ? map.w + L.items.filter(o => o.spot).map(o => o.spot).join() : ''; if (k === spotKey) return; spotKey = k;
    if (spotLines) { world.remove(spotLines); spotLines.geometry.dispose(); spotLines = null; }
    if (!on) return;
    const p = [], h = 0.03; for (const s of map.spots) { if (L.items.some(o => o.spot === s.id)) continue; const w = s.id === 'door' ? 0.42 : 0.94, y0 = s.id === 'door' ? s.y - 0.4 : 12.2, y1 = s.id === 'door' ? s.y + 0.4 : 13.95, q = [[s.x - w, y0], [s.x + w, y0], [s.x + w, y1], [s.x - w, y1]]; const T = (a, b, c) => p.push(W(a[0]), h, Zof(a[1]), W(b[0]), h, Zof(b[1]), W(c[0]), h, Zof(c[1])); q.forEach((a, i) => { const b = q[(i + 1) % 4], n = 5, dx = (b[0] - a[0]) / n, dy = (b[1] - a[1]) / n, l = Math.hypot(dx, dy), ox = -dy / l * 0.05, oy = dx / l * 0.05; for (let j = 0; j < n; j++) { const c = [a[0] + dx * (j + 0.15), a[1] + dy * (j + 0.15)], d = [a[0] + dx * (j + 0.85), a[1] + dy * (j + 0.85)], e = [d[0] + ox, d[1] + oy], f = [c[0] + ox, c[1] + oy]; T(c, d, e); T(c, e, f); } }); }
    if (!p.length) return;
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); spotLines = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0xffd27a, transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide })); world.add(spotLines);
  }
  function setGhost(it, ok) {
    const k = it ? JSON.stringify(it) + ok : '';
    if (k === ghostKey) return; ghostKey = k;
    if (ghost) { dispose(ghost); ghost = null; }
    if (!it) return;
    ghost = buildPiece(map, it, cfg, ok ? 0x5fd38a : 0xff5a5a); world.add(ghost);
  }

  /* ---------------------------------------------------------------- dust */
  const dustTex = canvasTex(64, 64, (g) => { const r = g.createRadialGradient(32, 30, 2, 32, 32, 31); r.addColorStop(0, 'rgba(255,240,220,.95)'); r.addColorStop(1, 'rgba(255,240,220,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
  const puffs = [];
  for (let i = 0; i < 36; i++) { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: dustTex, color: 0xd8c4a8, transparent: true, depthWrite: false, opacity: 0 })); m.visible = false; world.add(m); puffs.push({ m, t0: -1 }); }
  let clock = 0;
  /* the brawl: a cartoon cloud of dust with stars spinning round it */
  const brawl = new THREE.Group(); brawl.visible = false; world.add(brawl);
  const starTex = canvasTex(64, 64, (g) => { g.fillStyle = '#ffe25a'; g.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 12 : 28, a = i / 10 * Math.PI * 2 - Math.PI / 2; g.lineTo(32 + Math.cos(a) * r, 32 + Math.sin(a) * r); } g.closePath(); g.fill(); g.strokeStyle = '#8a5a00'; g.lineWidth = 3; g.stroke(); });
  for (let i = 0; i < 6; i++) brawl.add(new THREE.Sprite(new THREE.SpriteMaterial({ map: dustTex, color: 0xfff4e0, transparent: true, opacity: 1, depthWrite: false, toneMapped: false })));
  for (let i = 0; i < 3; i++) { const st = new THREE.Sprite(new THREE.SpriteMaterial({ map: starTex, transparent: true, depthWrite: false })); st.scale.set(0.5, 0.5, 1); brawl.add(st); }
  /* the sparkle on a new piece: gold stars thrown up and out from it, turning as they fade */
  const sparks = [];
  for (let i = 0; i < 8; i++) { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: starTex, transparent: true, depthWrite: false, depthTest: false, toneMapped: false, opacity: 0 })); m.visible = false; world.add(m); sparks.push({ m, t0: -1 }); }
  function sparkle(m) {
    sparks.forEach((p, i) => { const a = i / sparks.length * TAU + 0.3, at = spot(m, i / (sparks.length - 1) * 2 - 1); p.t0 = clock + (i % 3) * 0.05; p.x = W(at[0]); p.z = Zof(at[1]); p.y = Math.max(0.9, at[2] - 0.5); p.vx = Math.cos(a) * (0.8 + (i % 4) * 0.25); p.vz = Math.sin(a) * (0.8 + (i % 4) * 0.25); p.vy = 1.3 + (i % 3) * 0.5; });
  }
  function dust(x, y, r, n = 12) {
    let k = 0;
    for (const p of puffs) {
      if (p.t0 >= 0) continue;
      const a = k / n * TAU; k++;
      p.t0 = clock; p.x = W(x) + Math.cos(a) * r * 0.3; p.z = Zof(y) + Math.sin(a) * r * 0.3; p.vx = Math.cos(a) * r * 1.2; p.vz = Math.sin(a) * r * 1.2; p.m.visible = true;
      if (k >= n) break;
    }
  }

  /* ---------------------------------------------------------------- people, instanced */
  const MAXF = 64;
  const part = (geo, mat, n) => { const m = new THREE.InstancedMesh(geo, mat, n); m.castShadow = true; m.count = 0; m.frustumCulled = false; world.add(m); return m; };
  const P_ = {
    /* a nonic pint, the mark's shape, the drink's colour under a clear coat */
    glass: part(pintGeometry(14).scale(0.14, 0.16, 0.14), new THREE.MeshPhysicalMaterial({ roughness: 0.15, clearcoat: 1, clearcoatRoughness: 0.04, transparent: true, opacity: 0.92 }), MAXF + 160),
    tray: part(new THREE.CylinderGeometry(0.22, 0.22, 0.02, 28), new THREE.MeshStandardMaterial({ color: 0x3a3a3c, metalness: 0.95, roughness: 0.2 }), 14),
    stick: part(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ roughness: 0.75 }), 220),
    /* cash left where a guest sat: a fan of notes and a few coins (drawn bigger than life, to read on a phone) */
    bill: part(new THREE.BoxGeometry(0.36, 0.014, 0.18), new THREE.MeshStandardMaterial({ roughness: 0.85, emissive: 0x0f5a26, emissiveIntensity: 0.9 }), 96),
    coin: part(new THREE.CylinderGeometry(0.055, 0.055, 0.02, 12), new THREE.MeshStandardMaterial({ color: 0xffc533, metalness: 0.6, roughness: 0.35, emissive: 0x8a5a00, emissiveIntensity: 0.9 }), 64),
  };
  for (const k of ['glass', 'bill', 'stick']) P_[k].setColorAt(0, new THREE.Color(1, 1, 1));   // coloured one by one from the start: colours that come later are a new shader in the middle of a night
  /* THE PEOPLE: one rig, posed per person, drawn instanced (people.js) */
  const people = createPeople(THREE, world, { W, Zof, C, MAXF });
  const col = new THREE.Color(), DRINK_COL = {}; for (const k in cfg.drinks) DRINK_COL[k] = new THREE.Color(cfg.drinks[k].color);
  /* an Original's colour, and what makes one 'h1' another drink than the last pub's */
  const inkOf = (d) => { if (d && d.isColor) return d; const D = cfg.drinks[d]; return D && D.own ? D.ink = D.ink || new THREE.Color(D.color) : DRINK_COL[d] || DRINK_COL.lager; };
  const lookOf = (d) => { const D = cfg.drinks[d]; return D && D.own ? D.color + D.glass + D.how + D.trim : ''; };
  const EMPTY = 'empties'; DRINK_COL[EMPTY] = new THREE.Color(0xd9cdb8);
  let troupe = null;   // the cast, and every way to stand past the everyday ones (living.js, lent by the page before a night can be seen)
  let ng = 0, nt = 0, nb = 0, nc = 0, meYaw = Math.PI / 2;
  const BILLS = [new THREE.Color(0x2fa552), new THREE.Color(0x23893f), new THREE.Color(0x3fbf66)], bq = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), ONE = new THREE.Vector3(1, 1, 1);
  /* a pile of cash on a bar or a table: more notes for more money, each turned a little, and three coins beside them */
  function putCash(x, y, z, amt, seed) {
    const n = Math.max(1, Math.min(5, Math.ceil(amt / 12)));
    for (let k = 0; k < n && nb < P_.bill.instanceMatrix.count; k++) {
      const a = ((seed * 37 + k * 71) % 100) / 100 * 1.6 - 0.8;
      gp.set(x + Math.sin(k * 2.1) * 0.04, y + 0.009 + k * 0.015, z + Math.cos(k * 1.7) * 0.04); bq.setFromAxisAngle(UP, a);
      gm.compose(gp, bq, ONE); P_.bill.setMatrixAt(nb, gm); P_.bill.setColorAt(nb, BILLS[(seed + k) % 3]); nb++;
    }
    for (let k = 0; k < 3 && nc < P_.coin.instanceMatrix.count; k++) {
      gp.set(x + 0.27 + (k === 2 ? -0.07 : 0), y + 0.01 + (k === 1 ? 0.02 : 0), z + (k === 2 ? 0.12 : 0) - 0.04); bq.identity();
      gm.compose(gp, bq, ONE); P_.coin.setMatrixAt(nc, gm); nc++;
    }
  }
  /* BETWEEN TICKS (the owner, 2026-12-13: "smooth out all animations"). (WHY.md) */
  /* DRESSED FOR THE WEATHER (config `weather`): on a wet night most guests come in a jacket, a hoodie or a sweater, in
     long sleeves and trousers, and when it snows some keep a beanie on. (WHY.md) */
  const COATS = { rain: [24, 24, 4, 24, 2, 23, 30], snow: [25, 26, 25, 7, 26, 21, 25] };   // the numbers are `TOPS` in figure.js
  const dressFor = (p) => {
    const Wc = cfg.weather; if (!Wc || weather === 'clear' || p.who || p.bride || p.kind === 'fans' || p.kind === 'bach') return null;
    const r = ((p.look >>> 3) % 97) / 97, o = {};
    if (r < Wc.coats[weather]) { if (p.kind !== 'date') o.outfit = COATS[weather][(p.look >>> 5) % 7]; o.bottom = (p.look >>> 9) & 1; o.sleeves = true; }
    if (weather === 'snow' && ((p.look >>> 7) % 89) / 89 < Wc.hats) o.hat = (p.look >>> 11) % 3 ? 11 : 26;
    return o;
  };
  /* a regular dresses for the season: it is the night's number, so tonight they look the same however often it is opened */
  const regWear = (who) => seasonWear(cfg.regulars.list[who].wear, seasonOf(cfg, tonight)); let tonight = 1;
  /* whoever walks by outside is out in it: a coat and trousers in the rain, and all winter, when the ground is white on a clear night too */
  const passer = (look) => { const w = street.season === 'winter' ? 'snow' : weather; return w === 'clear' ? {} : { outfit: COATS[w][(look >>> 5) % 7], bottom: (look >>> 9) & 1, sleeves: true }; };
  const gest = new Map(), tableToast = new Map();   // each guest's small gestures: when they sat, were served, got up to go
  const glides = new Map(), gOut = [0, 0];
  let gTick = -1, gAlpha = 1;
  function glide(key, x, y) {
    let g = glides.get(key);
    if (!g) { g = { px: x, py: y, cx: x, cy: y, tick: gTick }; glides.set(key, g); }
    if (g.tick !== gTick) {
      const far = Math.abs(x - g.cx) + Math.abs(y - g.cy) > 1.2 || gTick - g.tick > 3 || gTick < g.tick;
      g.px = far ? x : g.cx; g.py = far ? y : g.cy; g.cx = x; g.cy = y; g.tick = gTick;
    } else if (x !== g.cx || y !== g.cy) { g.px += x - g.cx; g.py += y - g.cy; g.cx = x; g.cy = y; }   // a seat's own offset moved it, not a tick
    g.seen = frameNo;
    gOut[0] = g.px + (g.cx - g.px) * gAlpha; gOut[1] = g.py + (g.cy - g.py) * gAlpha;
    return gOut;
  }
  function where(key, x, y, out) {
    const g = glides.get(key);
    if (g && g.seen >= frameNo - 1 && Math.abs(x - g.cx) + Math.abs(y - g.cy) < 0.3) { out.x = g.px + (g.cx - g.px) * gAlpha; out.y = g.py + (g.cy - g.py) * gAlpha; }
    else { out.x = x; out.y = y; }
    return out;
  }
  function putFigure(key, x, y, yaw, mode, t, sway, look, opts) {
    if (opts.glide) { const g = glide(key, x, y); x = g[0]; y = g[1]; }
    const r = people.put(key, x, y, yaw, mode, t, sway, look, { ...opts, tray: opts.carry ? opts.carry.length : 0 }, frameDt);
    if (key === 'me') meYaw = yaw;
    if (y > -0.15) sunlight.stand(x, y, 0.2, mode === 'sit' || mode === 'head-down' ? 0 : 1.25, opts.lift ? 0.6 : 1);
    /* what is in hand: one glass, or a tray of them on the right hand */
    if (opts.carry && opts.carry.length) {
      const h = r.hand;
      if (opts.carry.length === 1 && !opts.trayAlways) putGlass(h.x, h.y + 0.02, h.z, opts.carry[0], opts.fill, 0, 0, opts.big || 1);
      else {
        if (nt < 14) { const m = new THREE.Matrix4().makeTranslation(h.x, h.y + 0.04, h.z); P_.tray.setMatrixAt(nt++, m); }
        /* up to three in a row; a bigger tray carries a second row behind */
        const n = opts.carry.length, cols = n > 3 ? Math.ceil(n / 2) : n;
        opts.carry.forEach((d, k) => { const row = k < cols ? 0 : 1, inRow = row ? n - cols : cols, c = row ? k - cols : k; putGlass(h.x + (c - (inRow - 1) / 2) * 0.12, h.y + 0.13, h.z + (n > 3 ? (row ? -0.065 : 0.065) : 0), d, 1); });
      }
    }
    return r;
  }
  /* STICKS: a box a time, any size and colour, in one call that is only made when there is one: a plate, a napkin left behind, a mat on a kept stool */
  let ns = 0; const sA = new THREE.Vector3(), sB = new THREE.Vector3(), sQ = new THREE.Quaternion(), sP = new THREE.Vector3(), sS = new THREE.Vector3(), sM = new THREE.Matrix4(), sC = new THREE.Color(), Z1 = new THREE.Vector3(0, 0, 1);
  function putBox(x, y, z, w, h, d, col, q) { if (ns >= P_.stick.instanceMatrix.count) return; P_.stick.setMatrixAt(ns, sM.compose(sP.set(x, y, z), q || sQ.identity(), sS.set(w, h, d))); P_.stick.setColorAt(ns++, sC.setHex(col)); }
  const stacked = (P) => P.dirty && P.dirty.length > 1 && !P.tray.length;   // an armful of empties
  function putPlate(x, y, z, d) { putBox(x, y, z, 0.25, 0.016, 0.2, 0xf2ede2); const c = parseInt((cfg.drinks[d].color || '#c0502a').slice(1), 16); for (let k = 0; k < 4; k++) { sQ.setFromAxisAngle(UP, k * 1.3); putBox(x + ((k % 2) - 0.5) * 0.09, y + 0.03 + (k > 2 ? 0.02 : 0), z + ((k >> 1) - 0.5) * 0.07, 0.075, 0.035, 0.05, c, sQ); } }
  const gm = new THREE.Matrix4(), gs = new THREE.Vector3(), tipQ = new THREE.Quaternion(), tipE = new THREE.Euler(), gp = new THREE.Vector3();
  /* a seat somebody left: a screwed up napkin, crumbs and a ring or two, so it reads across the room */
  function mucky(x, y, z, i) { const a = i * 1.7; sQ.setFromAxisAngle(UP, a); putBox(x - 0.13, y + 0.02, z + 0.1, 0.15, 0.035, 0.11, 0xf4efe4, sQ); sQ.setFromAxisAngle(UP, a + 0.7); putBox(x - 0.1, y + 0.045, z + 0.09, 0.08, 0.03, 0.07, 0xffffff, sQ); for (let k = 0; k < 4; k++) putBox(x + Math.sin(a + k * 2.1) * 0.17, y + 0.008, z + Math.cos(a + k * 1.6) * 0.15, 0.03, 0.012, 0.024, k % 2 ? 0xd8a860 : 0xb8783a); }
  const GREEN = DRINK_COL.green = new THREE.Color(0x4fc23a); let green = false;
  const pull = (seat, s) => seat.mid ? [seat.mid[0] + (s[0] - seat.mid[0]) * K, seat.mid[1] + (s[1] - seat.mid[1]) * K, s[2]] : s;
  function putGlass(x, y, z, d, fill, tip = 0, yaw = 0, big = 1) {
    if (ng >= P_.glass.instanceMatrix.count) return;
    gp.set(x, y - 0.08, z); gs.set(big, big * Math.max(0.15, Math.min(1, fill == null ? 1 : fill)), big);
    tipE.set(-tip, yaw, 0, 'YXZ'); gm.compose(gp, tipQ.setFromEuler(tipE), gs); P_.glass.setMatrixAt(ng, gm); P_.glass.setColorAt(ng, green && cfg.drinks[d] && cfg.drinks[d].kind === 'beer' ? GREEN : inkOf(d)); ng++;
  }

  /* ---------------------------------------------------------------- framing */
  const target = new THREE.Vector3();
  /* THE CORNER VIEW (the owner, 2026-12-09: "Can I see how this game would look if it were at a 45 degree angle? (WHY.md) */
  const ISO_PITCH = 45 * Math.PI / 180, ISO_FOV = 12, MIN_PX = 44;   // MIN_PX: a metre of floor is never drawn smaller than this
  let yaw = Math.PI / 4, yawTo = Math.PI / 4;
  let D = 90, follow = false, roomMinX = -0.3, roomMaxX = 8.3;
  let side = false;   // a landscape screen: the page lays the HUD out for it; the camera is the same one
  /* the screen's own axes in the world: R runs to the right, U up the screen, C toward the camera */
  const axR = new THREE.Vector3(), axU = new THREE.Vector3(), axC = new THREE.Vector3();
  const setAxes = () => {
    const cp = Math.cos(ISO_PITCH), sp = Math.sin(ISO_PITCH), cy = Math.cos(yaw), sy = Math.sin(yaw);
    axC.set(cp * sy, sp, cp * cy); axR.set(cy, 0, -sy); axU.set(-sp * sy, cp, -sp * cy);
  };
  setAxes();
  /* what the room covers on the screen, in metres along R and U, and how much of that the screen shows */
  const SEE_STREET = 3.5;   // how far past the room a drag can look, in metres on the screen: a little of the street, never a tour
  const box = { r0: 0, r1: 1, u0: 0, u1: 1 }, half = { r: 8, u: 6 }, at = { r: 0, u: 0 }, panBy = { r: 0, u: 0 };
  const sv = new THREE.Vector3();
  const measure = () => {
    box.r0 = box.u0 = 1e9; box.r1 = box.u1 = -1e9;
    for (const x of [roomMinX, roomMaxX]) for (const y of [-0.5, 14.3]) for (const h of [0, 2.9 * K]) {
      sv.set(WX(x), h, WZ(y)); const r = sv.dot(axR), u = sv.dot(axU);
      box.r0 = Math.min(box.r0, r); box.r1 = Math.max(box.r1, r); box.u0 = Math.min(box.u0, u); box.u1 = Math.max(box.u1, u);
    }
  };
  /* the HUD's edges, in pixels: the room is fitted into what they leave and centred there */
  const inset = { l: 0, r: 0, t: 0, b: 0 };
  let offOn = false, front = false;   // Decorate asks to see the east wall: the camera steps round to the south-west corner
  const offset = (on) => {
    if (on) { const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight; camera.setViewOffset(w, h, (inset.r - inset.l) / 2, (inset.b - inset.t) / 2, w, h); offOn = true; }
    else if (offOn) { camera.clearViewOffset(); offOn = false; }
  };
  let sizedW = 0, sizedH = 0, pxPerM = 40;
  function resize() {
    const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight;
    sizedW = canvas.clientWidth; sizedH = canvas.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const tv = Math.tan(ISO_FOV * Math.PI / 360), th = tv * camera.aspect;
    if (!map) return;
    roomMinX = -0.3; roomMaxX = (map.patio ? map.patioBox.x1 + 0.6 : map.w + 0.3);
    side = camera.aspect >= 1.15;
    measure();
    const fw = Math.max(0.4, 1 - (inset.l + inset.r) / w), fh = Math.max(0.4, 1 - (inset.t + inset.b) / h);
    const fit = Math.max((box.r1 - box.r0) / 2 / (th * fw), (box.u1 - box.u0) / 2 / (tv * fh)) * 1.03;
    D = Math.min(fit, h / (2 * tv * MIN_PX));
    pxPerM = h / (2 * tv * D);
    half.r = D * th * fw; half.u = D * tv * fh;
    snap = true;
    tell('resize', camera.aspect);
    camera.updateProjectionMatrix();
  }
  /* A DRAG LOOKS AROUND A ROOM BIGGER THAN THE SCREEN, to its edges and no further. (WHY.md) */
  let lastPx = 0, lastPy = 0;
  /* where the camera aims along one screen axis. (WHY.md) */
  const span = [0, 0, 0];
  const aimAx = (p, lo, hi, h) => {
    const base = hi - lo <= h * 2 ? (lo + hi) / 2 : Math.max(lo + h, Math.min(hi - h, p));
    span[0] = base; span[1] = Math.min(base, lo - SEE_STREET + h); span[2] = Math.max(base, hi + SEE_STREET - h);
    return span;
  };
  const within = (v) => Math.max(span[1], Math.min(span[2], v));
  let snap = true;
  function frameCam(dt, px, py) {
    if (Math.abs(yawTo - yaw) > 1e-3) { yaw += (yawTo - yaw) * Math.min(1, dt * 6); setAxes(); measure(); } else if (yaw !== yawTo) { yaw = yawTo; setAxes(); measure(); }
    if (Math.abs(px - lastPx) + Math.abs(py - lastPy) > 1e-4) { const k = Math.max(0, 1 - dt * 1.6); panBy.r *= k; panBy.u *= k; }
    lastPx = px; lastPy = py;
    sv.set(WX(px), 0.9 * K, WZ(py));
    aimAx(sv.dot(axR), box.r0, box.r1, half.r); const wr = within(span[0] + panBy.r); follow = span[2] - span[1] > 0.05;
    aimAx(sv.dot(axU), box.u0, box.u1, half.u); const wu = within(span[0] + panBy.u); follow = follow || span[2] - span[1] > 0.05;
    const k = snap ? 1 : Math.min(1, dt * 5); snap = false;
    at.r += (wr - at.r) * k; at.u += (wu - at.u) * k;
    target.set(0, 0, 0).addScaledVector(axR, at.r).addScaledVector(axU, at.u);
    camera.position.copy(target).addScaledVector(axC, D);
    camera.lookAt(target);
  }

  const v = new THREE.Vector3(), ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), ndc = new THREE.Vector2();
  function project(x, y, h, out) {
    v.set(WX(x), h * K, WZ(y)).project(camera);
    out.x = (v.x + 1) / 2 * canvas.clientWidth; out.y = (1 - v.y) / 2 * canvas.clientHeight; out.on = v.z < 1 && v.x > -1.05 && v.x < 1.05;
    return out;
  }
  function unproject(sx, sy) {
    ndc.set(sx / canvas.clientWidth * 2 - 1, -(sy / canvas.clientHeight) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hit = ray.ray.intersectPlane(plane, v);
    return hit ? { x: hit.x + 4, y: 7 - hit.z } : null;
  }

  /* WHAT IS GOING ON, for the pieces that show it (`pieces2.js`): the weather, how full it is, whether the pub is open, when the dog
     last heard somebody it knows, and which table has a board game out. Worked out from the night. Nothing in the sim reads it. */
  const doing = { wx: 'clear', full: 0, open: false, greet: null, game: null }, here = new Set(); let fireAt = null, gameT = 0;
  function goingOn(S, ctx, time) {
    const D = doing, at = decor.userData.more.at; D.wx = weather; D.open = S.phase === 'service' || S.phase === 'last'; D.full = Math.min(1, S.patrons.length / Math.max(6, ctx.seats.length));
    fireAt = at.get('fireplace') || null;
    for (const p of S.patrons) if (p.who && !here.has(p.id)) { here.add(p.id); D.greet = time; }
    if (!S.patrons.length && here.size) here.clear();
    if (time - gameT > 2 || time < gameT) {
      gameT = time; let best = null;
      if (at.has('books')) for (const q of S.patrons) { const st = q.seat >= 0 && ctx.seats[q.seat]; if (!st || !/^(table4|table2|booth)$/.test(st.kind) || q.state !== 'drink' && q.state !== 'rest') continue; if (S.patrons.some(o => o !== q && o.seat >= 0 && ctx.seats[o.seat].table === st.table && (o.state === 'drink' || o.state === 'rest')) && (!best || st.table < best.table)) best = st; }
      D.game = best ? [W(best.mid[0]) + 0.02, 0.806, Zof(best.mid[1]) - 0.24] : null;
    }
    return D;
  }
  const gzOf = (x, y, yaw, to) => { let a = Math.atan2(to[0] - x, y - to[1]) - yaw; while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return Math.max(-1.1, Math.min(1.1, a)); };

  /* ---------------------------------------------------------------- a frame */
  const VIEW_S = 0.42;   // from the room to the pour, or back: the camera goes in as the picture goes dark, and the other view comes up out of it
  const STAGE_SWAY = { fresh: 0, chatty: 0.03, loud: 0.09, sloppy: 0.19, done: 0.12 };
  /* how drunk a stage looks, 0 to 1 (people.js draws it: a flushed face, heavy lids, hiccups, bubbles over the head) */
  const STAGE_DRUNK = { fresh: 0, chatty: 0.2, loud: 0.5, sloppy: 0.85, done: 1 };
  let lastT = 0, frameDt = 0.016, frameNo = 0;
  const mvPos = new THREE.Vector3(), mvLook = new THREE.Vector3();
  let shown = false, there = 9, waitAt = -1, soon = [], soonKey = '', hiddenDone = 0;   // is the pour what was last drawn, frames since the view you are going to was, since when you have been at a station that is not ready
  let povGreen = false, povBlend = 0, povDrink = null, povKey = '', away = false, povHold = 0, lastPourTick = -1, povEndFill = null, povAt = 'tap0';
  const stageOf = (b) => b >= cfg.buzz.done ? 'done' : b >= cfg.buzz.sloppy ? 'sloppy' : b >= cfg.buzz.loud ? 'loud' : b >= cfg.buzz.chatty ? 'chatty' : 'fresh';
  function facing(face) { return { e: Math.PI / 2, w: -Math.PI / 2, n: Math.PI, s: 0 }[face] || 0; }

  /* ---------------------------------------------------------------- THE STOCK (bottles.js)
     The open bottle of everything you pour stands where it is poured and goes down as you pour it; the full
     spares stand on the back bar, near their station. Rebuilt only when the stock or a level changes. */
  const bottleSet = createBottleSet(env, true); world.add(bottleSet.group);
  let stockKey = '', stocked = [];
  function stockBottles(S) {
    if (!map) return;
    const st = stockOf(cfg, map, S.built || {}, S.layout, S.used);
    const key = JSON.stringify(Object.values(st).map(b => [b.key, b.where, b.at, b.used])) + map.counter.y0;
    if (key === stockKey) return; stockKey = key;
    const cn = map.counter, list = [], groups = {}, spares = [];
    for (const b of Object.values(st)) (groups[b.where || ''] = groups[b.where || ''] || []).push(b);
    for (const w in groups) {
      const g = groups[w], at = wellOfLine(w, cn);
      g.forEach((b, i) => {
        const wine = b.style === 'wine' || b.style === 'sparkling';
        if (at) {
          list.push(openBottle(b, w, at, g.length, i));
        }
        for (let s = 0; s < (wine ? 2 : 1) + (at ? 0 : 1); s++) spares.push({ ...b, level: 1, anchor: at ? b.at : 8 });
      });
    }
    /* the back bar's two shelves, a slot every 16 cm; each spare takes the free slot nearest its station */
    const slots = [];
    for (const h of [1.45, 2.0]) for (let y = cn.y0 + 0.3; y < 12.7; y += 0.16) slots.push({ h, y, free: true });
    spares.sort((a, b) => a.anchor - b.anchor || (a.key < b.key ? -1 : 1));
    for (const b of spares) {
      let best = null;
      for (const sl of slots) if (sl.free && (!best || Math.abs(sl.y - b.anchor) + (sl.h > 1.5 ? 0.5 : 0) < Math.abs(best.y - b.anchor) + (best.h > 1.5 ? 0.5 : 0))) best = sl;
      if (!best) break;
      best.free = false;
      list.push({ ...b, x: W(0.18), y: best.h, z: Zof(best.y), yaw: 0 });
    }
    bottleSet.set(list); stocked = list; lit = true;
    tell('setShelf', Object.values(st).map(b => ({ ...b, level: 1 - (b.used % poursOf(b.style)) / poursOf(b.style) })));
  }

  /* BOUGHT GLASSES (the owner, 2026-12-03: "buy more glasses to raise your capacity"): every set you buy stands on
     the open shelf over the washer, upside down, a row per kind. One shelf plank, one instanced draw for the glass. */
  const glassShelf = new THREE.Group(); world.add(glassShelf);
  const shelfGlass = new THREE.MeshPhysicalMaterial({ color: 0xe8f4f8, roughness: 0.08, metalness: 0, transparent: true, opacity: 0.55, envMap: env, envMapIntensity: 1.2 });
  let glassKey = '';
  function boughtGlasses(S) {
    if (!map) return;
    const buy = S.glassBuy || {}, key = JSON.stringify(buy) + map.stations.wash.y;
    if (key === glassKey) return; glassKey = key;
    while (glassShelf.children.length) { const c = glassShelf.children.pop(); if (c.geometry) c.geometry.dispose(); }
    const kinds = Object.keys(cfg.glasses.racks).filter(g => buy[g] > 0);
    if (!kinds.length) return;
    const y0 = map.stations.wash.y, rows = kinds.map(g => buy[g] * cfg.glasses.buy.n), n = rows.reduce((a, b) => a + b, 0);
    /* four kinds to a shelf, a second shelf above for the rest; a kind stacks up in layers of 16 */
    const wood = new THREE.MeshStandardMaterial({ color: 0x5a3a22, roughness: 0.7 }), 
      /* the plank, a lip along its front so nothing walks off, and a bracket near each end */
      pg = fuse([[new THREE.BoxGeometry(0.34, 0.035, 1.4), placed(0, 0, 0)], [new THREE.BoxGeometry(0.018, 0.05, 1.4), placed(0.175, 0.012, 0)], ...[-0.52, 0.52].flatMap(z => [[new THREE.BoxGeometry(0.035, 0.2, 0.035), placed(-0.15, -0.11, z)], [new THREE.BoxGeometry(0.3, 0.03, 0.03), placed(-0.02, -0.075, z, 0, 0, 0.55)]])]);
    for (let t = 0; t <= Math.floor((kinds.length - 1) / 4); t++) { const pl = new THREE.Mesh(pg, wood); pl.position.set(W(0.2), 2.3 + t * 0.45, Zof(y0)); glassShelf.add(pl); }
    const inst = new THREE.InstancedMesh(new THREE.LatheGeometry([[0.031, -0.05], [0.029, 0.02], [0.024, 0.04], [0.0, 0.043]].map(q => new THREE.Vector2(...q)), 8), shelfGlass, n);   // tumblers, upside down on their rims
    const m = new THREE.Matrix4(); let k = 0;
    rows.forEach((cnt, r) => { for (let i = 0; i < cnt; i++) { const col = i % 16, lay = Math.floor(i / 16); m.makeTranslation(W(0.09 + (r % 4) * 0.075), 2.37 + Math.min(lay, 3) * 0.1 + Math.floor(r / 4) * 0.45, Zof(y0 - 0.6 + col * 0.08)); inst.setMatrixAt(k++, m); } });
    inst.instanceMatrix.needsUpdate = true; glassShelf.add(inst);
  }

  /* has it a lamp in it, and how many lamps the room has: that number is in every shader */
  const lampIn = (u) => { if (u.lamp == null) { u.lamp = false; u.piv.traverse(o => { if (o.isLight) u.lamp = true; }); } return u.lamp; };
  const lampsNow = () => { let n = 0; scene.traverseVisible(o => { if (o.isLight) n++; }); return n; };
  let street = null, streetKey = '';
  /* THE FRONT OF THE BUILDING (front.js): built the first time the street view asks for it, shown only then */
  let facade = null, frontOpt = null;
  function draw(S, ctx, time, ui) {
    frameDt = Math.min(0.1, time - lastT || 0.016); lastT = time; clock = time; frameNo++; tonight = S.no;
    gTick = S.tick + S.no * 1e6; gAlpha = ui && ui.alpha != null ? Math.max(0, Math.min(1, ui.alpha)) : 1;
    if (!(frameNo % 300)) for (const [k, g] of glides) if (g.seen < frameNo - 120) glides.delete(k);
    if (!(frameNo % 300)) for (const [k, g] of gest) if (g.seen < frameNo - 120) gest.delete(k);
    /* a phone that is turned can fire its resize before the page has its new shape, or not at all, and the picture
       was then drawn for the old shape and stretched to the new one. So the canvas is measured every frame. */
    if (canvas.clientWidth !== sizedW || canvas.clientHeight !== sizedH) resize();
    sync(S.layout, time, ui && ui.settle);
    if (hung && hung.t > 1.2) memKey = '';   // it hangs still now: it joins the others in their one mesh
    memSync(S, time, ui && ui.settle);
    /* its time stands still while the night does, so a keepsake is never hung behind the pause card */
    if (hung && !(ui && ui.held)) hung.t += Math.min(0.1, frameDt);
    if (hung && hung.t >= 0) { hung.g.visible = true; const t = Math.min(1, calm ? 1 : hung.t / 0.9), v = t - 0.45; hung.g.position.y = v < 0 ? 1.1 * (1 - Math.pow(t / 0.45, 2)) : Math.abs(Math.sin(v * 11)) * 0.12 * Math.exp(-v * 6); }
    stockBottles(S); boughtGlasses(S);
    /* THE STREET OUTSIDE: built for this room's width and this season, and built again when either changes */
    weather = weatherOf(cfg, S.no, S.seed);
    /* the street view stands at golden hour: the sun comes up to strength, the street warms, the sky shows */
    { const fr = !!(ui && ui.movie && ui.movie.front), cutNow = !!(ui && ui.movie && ui.movie.cut), kd = cutNow || !ui || !ui.movie ? 1 : Math.min(1, frameDt * 3);
      dusk += ((fr ? 1 : 0) - dusk) * kd; if (Math.abs((fr ? 1 : 0) - dusk) < 0.002) dusk = fr ? 1 : 0;
      sun.intensity = 2.6 * dusk * (weather === 'clear' ? 1 : 0.45); skyFill.intensity = 2.5 * dusk; sky.visible = dusk > 0.01;
      if (sky.visible) { sky.position.copy(camera.position); skyU.uTime.value = time; skyU.uWet.value = weather === 'clear' ? 0 : 1; }
      if (ui && ui.movie) { hour = NIGHT; sun.color.copy(HOME_SUN); skyFill.color.copy(HOME_FILL); STREET_LIGHT.sun.value.set(0, 0, 0); STREET_LIGHT.windows.value = 1; sunlight.off(); setStreetHour(fr ? 'dusk' : 'night', kd); }
      else { hour = lightAt(cfg, minuteOf(S, cfg)); lightRoom(hour, time); }
      sunlight.show(!ui || !ui.movie);
      if (room && room.nameG) { const g = room.nameG, o = room.openG; if (!g.userData.home) { g.userData.home = g.position.clone(); o.userData.home = o.position.clone(); }
        /* from the street the name hangs out over the corner on its bracket */
        /* and OPEN hangs behind the glass of the window to the right of the door, sized to its pane */
        const sp = fr && facade && facade.openSpot, sz = room.openSize;
        if (fr) { g.position.set(W(map.w + 0.02), 4.72, Zof(-1.12)); g.scale.setScalar(0.56); } else { g.position.copy(g.userData.home); g.scale.setScalar(1); }
        /* its lit tubes are drawn after the pane, so the glass does not wash the neon out */
        if (room.openSign) for (const m of room.openSign.children) m.renderOrder = sp ? 8 : 0;
        if (sp && sz) { o.position.set(W(sp.x), sp.h, Zof(0.07)); o.scale.setScalar(Math.min(1, sp.w / sz[0], sp.tall / sz[1])); }
        else if (fr) { o.position.copy(o.userData.home); o.position.z = Zof(-0.3); o.scale.setScalar(1); }
        else { o.position.copy(o.userData.home); o.scale.setScalar(1); } } }
    { const sky = (dusk > 0.5 ? SKY.dusk : SKY[weather]) || SKY.clear, k = Math.min(1, frameDt * 1.5); skyTo.setHex(sky[0]); keyTo.setHex(sky[2]); bgTo.setHex(sky[4]);
      /* the evening's own light over the weather's: all of it at 6 PM on a clear night, none of it by dark */
      const H = hour, e = dusk > 0.5 ? 0 : (1 - H.night) * (1 - ((cfg.light.weather[weather] || {}).pull || 0));
      if (e > 0) { evening.setRGB(H.fillC[0], H.fillC[1], H.fillC[2], THREE.SRGBColorSpace); skyTo.lerp(evening, e); evening.setRGB(H.keyC[0], H.keyC[1], H.keyC[2], THREE.SRGBColorSpace); keyTo.lerp(evening, e); }
      const fillK = sky[1] + (H.fill - sky[1]) * e, keyK = sky[3] + (sky[3] * H.key - sky[3]) * e;
      hemi.color.lerp(skyTo, k); hemi.intensity += (fillK - hemi.intensity) * k;
      key.color.lerp(keyTo, k); const was = keyShare; keyShare += (keyK - keyShare) * k; key.intensity *= keyShare / was; if (scene.background && scene.background.isColor) scene.background.lerp(bgTo, k); }
    { const sn = seasonOf(cfg, S.no), sk = sn + '|' + roomMaxX + '|' + weather;
      if (sk !== streetKey && map) { streetKey = sk; if (street) { world.remove(street.group); street.dispose(); } street = buildStreet(map, sn, roomMaxX, weather); world.add(street.group); lit = true; }
      if (street) { street.update(time); street.lampsAt(hour.lamps); } }
    const P = S.player;
    ng = 0; nt = 0; nb = 0; nc = 0; ns = 0; people.near(!!(ui && ui.movie && !ui.movie.front)); people.begin(); if (troupe) troupe.begin(); const body = troupe ? troupe.posed : putFigure; sunlight.begin();   // the Look panel and the opening stand close to people
    if (ui && ui.jar && S.built.mixers) putGlass(W(JAR[0]), 1.05, Zof(JAR[1]), ui.jar.ink, ui.jar.fill, 0, 0, 1.6);
    /* THE OPENING (main.js): a scene of the bar's past and present with its own cast, in place of the night */
    const mv = ui && ui.movie;
    { const want = !!(mv && mv.front) && !!map;
      if (want) {
        /* the front is this pub's: how far it has come, its door and lamps, and the kind of place it is */
        const lvl = (id) => Math.max(1, (S.layout && S.layout.lv && S.layout.lv[id]) | 0), snowy = !!(street && street.season === 'winter');
        const fo = { snow: snowy, grade: frontGrade(cfg, S.layout, S.built, S.chapter), door: lvl('door'), lamps: lvl('lamps'), vibe: S.vibe || 'dive' };
        const fk = frontKey(map, S.layout, snowy, fo); frontOpt = fo;
        if (!facade || facade.key !== fk) { if (facade) { world.remove(facade.group); facade.dispose(); } facade = buildFront(map, S.layout, fo); world.add(facade.group); lit = true; }
      }
      if (facade) { facade.group.visible = want; if (want) facade.update(time, mv.lit === false ? 0.15 : 1); } }
    if (mv) for (const c of mv.cast) putFigure(c.key, c.x, c.y, c.yaw, c.mode, time, 0, c.look, { shirt: c.shirt, pants: c.pants, hairColor: c.hair, hair: c.hairStyle, skin: c.skin, bald: c.bald, body: c.body, face: c.face, size: c.size, lift: c.lift, talk: c.talk, apron: c.apron, carry: c.carry, ...(c.wear || {}) });
    if (!mv) {
    /* BUSSING: a seat a guest left keeps their empties, two glasses on the bar or the table, until cleared */
    /* GLASSWARE: a guest's finished glasses wait by their seat until somebody picks them up */
    if (S.mess) for (let i = 0; i < S.mess.length; i++) {
      const n = S.mess[i] ? Math.max(2, (S.glassAt && S.glassAt[i].length) || 0) : (S.glassAt && S.glassAt[i] ? S.glassAt[i].length : 0);
      if (!n) continue;
      const st = ctx.seats[i]; if (!st) continue;
      let gx, gy, h;
      if (st.kind === 'stool') { gx = ctx.map.counter.x1 - 0.22; gy = st.y; h = 1.1; }
      else if (st.kind === 'sofa') { gx = 0; h = 0.4; }
      else { const o = 0.36, f = st.face; gx = st.x + (f === 'e' ? o : f === 'w' ? -o : 0); gy = st.y + (f === 'n' ? o : f === 's' ? -o : 0); h = st.stand ? 1.1 : 0.8; }
      if (st.kind === 'sofa') { [gx, gy] = drinkSpot(st); }
      if (st.mid) { gx = st.mid[0] + (gx - st.mid[0]) * K; gy = st.mid[1] + (gy - st.mid[1]) * K; }
      if (S.mess[i] && S.rules) mucky(W(gx), h, Zof(gy), i);
      for (let k = 0; k < Math.min(4, n); k++) putGlass(W(gx + (k % 2) * 0.08), h + 0.08, Zof(gy - 0.09 + Math.floor(k / 2) * 0.19 - (k % 2) * 0.0), EMPTY, k ? 0.06 : 0.12);
    }
    /* the bartender */
    /* THE FIGHT: a cartoon dust cloud where the two of them are, until it is over */
    const fq = S.fight ? S.patrons.find(o => o.id === S.fight.id) : null;
    brawl.visible = !!fq;
    if (fq) {
      brawl.position.set(W((fq.x + P.x) / 2), 1.3, Zof((fq.y + P.y) / 2));
      brawl.children.forEach((c, i) => {
        if (i < 6) { const a = time * 5 + i * 1.05; c.position.set(Math.cos(a) * 0.6, Math.sin(a * 1.3) * 0.35, Math.sin(a) * 0.4); const k = 2.3 + Math.sin(time * 9 + i) * 0.35; c.scale.set(k, k, 1); }
        else { const a = -time * 4 + i * 2.1; c.position.set(Math.cos(a) * 0.8, 0.55 + Math.sin(time * 7 + i) * 0.15, Math.sin(a) * 0.4); c.material.rotation = time * 3 + i; }
      });
    }
    const pmode = P.stun > 0 ? 'head-down' : P.walking ? 'walk' : P.at ? 'pour' : P.tray.length ? 'carry' : 'stand';
    let pyaw = Math.PI / 2;
    if (P.walking && P.path.length) { const [tx, ty] = P.path[0]; pyaw = Math.abs(tx - P.x) + Math.abs(ty - P.y) > 0.02 ? Math.atan2(tx - P.x, P.y - ty) : meYaw; }
    if (S.phase === 'after' && !P.walking) pyaw = 0;
    const carry = P.pouring ? [ctx.map.stations[P.at].drink] : P.tray.map(c => c.d);
    body('me', P.x, P.y, pyaw, pmode, time, 0, 4242, { ...wearOpts(cfg, S.layout && S.layout.me), pose: stacked(P) && !P.at && !(P.stun > 0) ? 'stack' : undefined, glide: true, carry, fill: P.pouring ? P.fill : 1, trayAlways: !P.pouring });
    /* the server, in a red polo */
    for (const V of (S.phase !== 'after' && S.phase !== 'closed' ? S.staff || [] : [])) {
      let vy = Math.PI / 2;
      if (V.path.length) { const [tx, ty] = V.path[0]; vy = Math.atan2(tx - V.x, V.y - ty); }
      /* the server in a red polo, the bartender in a blue one */
      const bt = V.role === 'bartender' || V.role === 'bartender2', sec = V.role === 'security', bb = V.role === 'barback';
      const w = troupe && troupe.staff(V, S, ctx, frameDt);   // a hire clearing up, a moment behind the rules
      body(V.role, w ? w.x : V.x, w ? w.y : V.y, w ? w.yaw : sec && !V.path.length ? 0 : vy, w ? w.mode : V.walking ? 'walk' : V.pour ? 'pour' : V.tray.length ? 'carry' : 'stand', time, 0, V.look != null ? V.look : (bt ? 9142 : sec ? 9055 : bb ? 9117 : 9026) + (/2$/.test(V.role) ? 170 : 0), { glide: !w, pose: w && w.pose || (stacked(V) && !V.pour ? 'stack' : undefined), shirt: bt ? 0x24508f : sec ? 0x111111 : bb ? 0x3f6b3a : 0xb8262b, pants: 0x1c1c1c, apron: !sec, outfit: sec && V.look == null ? 4 : undefined, carry: V.tray.map(c => c.d), trayAlways: !bt });
    }
    /* the patrons */
    const seatList = ctx.seats;
    for (const p of S.patrons) {
      if (p.cast && !troupe) continue;   // never drawn as somebody else first
      const stage = stageOf(p.buzz);
      let seat = p.seat >= 0 ? seatList[p.seat] : null;
      /* away from their seat: on the way somewhere, asking at the bar, or at something to do with a drink in hand */
      const at = p.place >= 0 ? ctx.places && ctx.places[p.place] : p.spot >= 0 ? ctx.fun && ctx.fun[p.spot] : null, afoot = p.state === 'up' || p.state === 'carry' || p.state === 'back', couch = p.state === 'play' && at && at.seat != null ? seatList[at.seat] : null;
      if (couch) seat = couch;
      const seated = seat && p.state !== 'in' && !afoot && (couch || !at);
      let mode = 'stand', yaw = 0, x = p.x, y = p.y, lift = 0;
      if (seated) {
        yaw = facing(seat.face);
        if (seat.stand) mode = 'stand';
        else { mode = stage === 'done' ? 'head-down' : stage === 'loud' && Math.sin(time * 3 + p.id) > 0.6 ? 'cheer' : 'sit'; lift = seatHeight(seat.kind) - 0.82; }
        if (seat.kind === 'stool') x = p.x + 0.05;
        else if (seat.mid) { x = seat.mid[0] + (x - seat.mid[0]) * K; y = seat.mid[1] + (y - seat.mid[1]) * K; }   // the table shrank toward its middle, and its chairs with it
      } else if (p.path.length) { const [tx, ty] = p.path[0]; yaw = Math.atan2(tx - p.x, p.y - ty); mode = 'walk'; }
      else if (at) yaw = Math.atan2(at.at[0] - p.x, p.y - at.at[1]);
      if (seated && p.state === 'nap') mode = 'head-down';
      /* a beer mat on a stool somebody is coming back to */
      { const own = !seated && p.seat >= 0 && p.drinks && seatList[p.seat]; if (own && own.kind === 'stool') { putBox(W(own.x + 0.05), seatHeight('stool') + 0.035, Zof(own.y), 0.24, 0.02, 0.24, 0xf0e2c4); putBox(W(own.x + 0.05), seatHeight('stool') + 0.047, Zof(own.y), 0.15, 0.012, 0.15, 0xc8452e); } }
      const drinking = seated && (p.state === 'drink' && !p.plateOf || couch), held = afoot && p.path.length ? (p.state === 'back' ? (p.glass ? [EMPTY] : null) : p.round && p.round.every(o => o.cup) ? p.round.map(o => o.d) : p.state === 'carry' ? [p.plateOf || p.lastDrink || 'lager'] : null) : null;
      /* THE SMALL GESTURES (people.js "guests settle in"): what this guest is doing now against a moment ago */
      let g = gest.get(p.id);
      if (!g) { g = { state: p.state, seated: !!seated, satAt: seated ? -9 : 0, toastAt: -9, outAt: -9, sat: !!seated }; gest.set(p.id, g); }
      if (seated && !g.seated) g.satAt = time;
      if (seated) g.sat = true;
      if (p.state !== g.state) {
        if (p.state === 'drink' && g.state === 'want') { g.toastAt = time; g.hold = true; }
        if (p.state === 'out' && g.sat && p.lastDrink && stage !== 'done') g.outAt = time;
        g.state = p.state;
      }
      /* a drink that lands behind the pour view: the thanks waits until the room is back */
      if (g.hold) { if (povBlend > 0.2 && time - g.toastAt < 3) g.toastAt = time; else { g.hold = false; if (seat && seat.table) tableToast.set(seat.table, g.toastAt); } }
      g.seated = !!seated; g.seen = frameNo;
      const gz = (tx, ty) => gzOf(x, y, yaw, [tx, ty]);
      const G = { peer: p.state === 'in' };
      if (seated && seat.kind === 'sofa') G.sunk = true;
      /* a cold night by the fire: whoever sits near it and has a hand free holds them out to it (looks only: the weather changes no number) */
      if (seated && weather === 'snow' && fireAt && p.state !== 'want' && Math.hypot(x - fireAt[0], y - fireAt[1]) < 3.4) { const c = (time * 0.05 + p.id * 0.31) % 1; if (c < 0.45) { G.warm = Math.min(1, Math.min(c, 0.45 - c) / 0.05); G.fire = gzOf(x, y, yaw, fireAt); } }
      if (seated && mode === 'sit') {
        G.settle = time - g.satAt < 0.7 ? (time - g.satAt) / 0.7 : 0;
        G.gaze = gz(P.x, P.y);
        if (p.state === 'want') { const r = p.patMax ? p.pat / p.patMax : 1; G.tap = r < 0.75; G.lean = Math.max(0, Math.min(1, (0.5 - r) / 0.3)); }
        /* a glass raised as the drink lands, and the whole table joins a round */
        const tAt = Math.max(g.toastAt, drinking && seat.table && tableToast.has(seat.table) ? tableToast.get(seat.table) + 0.12 : -9);
        if (!g.hold && time >= tAt && time - tAt < 1.1) G.toast = (time - tAt) / 1.1;
        /* whoever sits beside them: the next stool, or anyone at their table. They turn to each other and laugh together. */
        if (p.state === 'drink' || p.state === 'rest') {
          let nb = null, key = 0;
          for (const q of S.patrons) {
            if (q === p || q.seat < 0 || q.state === 'in' || q.state === 'out') continue;
            const qs = seatList[q.seat]; if (!qs) continue;
            if (seat.table ? qs.table === seat.table : (!qs.table && qs.kind === seat.kind && Math.abs(qs.y - seat.y) + Math.abs(qs.x - seat.x) < 1.25)) { if (!nb || Math.abs(q.id - p.id) < Math.abs(nb.id - p.id)) { nb = q; key = seat.table ? seat.table * 7.1 : Math.min(p.seat, q.seat) * 3.3; } }
          }
          if (nb) { G.chat = gz(nb.x, nb.y) / 1.1; const c = (time * 0.09 + key * 0.137) % 1; if (c < 0.1) G.laugh = Math.sin(c / 0.1 * Math.PI); }
        }
      } else if (!seated && time - g.outAt < 1.6) { G.bye = (time - g.outAt) / 1.6; G.gaze = gz(P.x, P.y); }
      if (show && seated && (mode === 'sit' || seat.stand) && (p.state !== 'want' || p.taken) && !(G.toast > 0) && STAGE_DRUNK[stage] < 1) Object.assign(G, show.react(p, x, y, !seat.stand, time, (q) => gz(q[0], q[1])));
      const act = troupe && troupe.doing(p, { at, mode, seated, couch, afoot, held, band: !!S.show, tv: ctx.built.tv }, time), sip = drinking && seat.kind === 'stool' && !(act && act.pose); if (act && act.mode) mode = act.mode;
      const fr = (troupe ? troupe.guest.bind(null, p) : putFigure)('p' + p.id, x, y, yaw, mode, time + p.id, STAGE_SWAY[stage] + (mode === 'walk' && stage === 'sloppy' ? 0.1 : 0), p.look, { glide: true, carry: act && act.carry === null ? undefined : held || undefined, fill: 1, big: 1.6,   /* a glass on the move is drawn bigger than life, to read on a phone */ pose: act ? act.pose : undefined, act: act ? act.act : undefined, lift, drunk: STAGE_DRUNK[stage], wave: p.state === 'want' && !p.taken && Math.sin(time * 0.9 + p.id) > -0.3, sip, shirt: shirtOf(p), outfit: outfitOf(p), hair: p.kind === 'fans' && (p.look & 3) === 0 ? 3 : undefined, ...G, ...dressFor(p), ...(p.who ? regWear(p.who) : null) });
      if (act && act.glass && p.lastDrink && !(p.cast && troupe.holds(p.cast))) putGlass(fr.handL.x, fr.handL.y + 0.02, fr.handL.z, p.lastDrink, Math.max(0.35, Math.min(1, p.t / 14)), 0, 0, 1.6);
      /* the drink: on the bar in front of them, or in hand on its way up for a sip */
      /* a plate in front of whoever is eating */
      if (seated && p.plateOf && p.state === 'drink') { const [dx, dy, dh] = pull(seat, drinkSpot(seat)); putPlate(W(dx), dh - 0.06, Zof(dy), p.plateOf); }
      if (drinking) { const fill = Math.max(0.2, Math.min(1, p.t / 12)); if (fr.sipping) putGlass(fr.hand.x, fr.hand.y + 0.02, fr.hand.z, p.lastDrink || 'lager', fill, fr.tip, yaw); else { const [dx, dy, dh] = pull(seat, drinkSpot(seat)); putGlass(W(dx), dh, Zof(dy), p.lastDrink || 'lager', fill); } }
    }
    }
    /* the line at the door: one figure holds each party's place. They look about for a seat. */
    for (const e of S.line || []) {
      let yaw = Math.PI * 0.3 + Math.sin(time * 0.4 + e.id * 1.7) * 0.5, mode = 'stand';   // glancing about, faces to the room's open side
      if (e.path.length) { const [tx, ty] = e.path[0]; yaw = Math.atan2(tx - e.x, e.y - ty); mode = 'walk'; }
      if (!e.cast) putFigure('q' + e.id, e.x, e.y, yaw, mode, time + e.id, 0, e.look, { glide: true, shirt: shirtOf(e), outfit: outfitOf(e), ...(e.who ? regWear(e.who) : null) });
      else if (troupe) troupe.member(e.cast, 0, 'q' + e.id, e.x, e.y, yaw, mode, time + e.id, 0, { glide: true });
    }
    /* CASH ON THE TABLE: what a guest left when they went, on the bar by their stool or in the middle of their table */
    if (S.cashN) for (let i = 0; i < S.cash.length; i++) {
      if (!S.cash[i]) continue;
      const st = ctx.seats[i]; if (!st) continue;
      if (st.kind === 'stool') putCash(W(ctx.map.counter.x1 - 0.55), 1.1, Zof(st.y + 0.02), S.cash[i], i);
      else { const m = st.mid || [st.x, st.y]; putCash(W(m[0]), st.stand ? 1.1 : st.kind === 'picnic' ? 0.76 : st.kind === 'sofa' ? 0.4 : 0.8, Zof(m[1] - (st.kind === 'sofa' ? 0.42 : 0)), S.cash[i], i); }
    }
    /* whoever plays tonight. Asked for as soon as you are in the pub, so their things are on the stage before the doors open */
    { const inside = !(ui && ui.movie), on = S.show || S.booking || S.event && cfg.events[S.event].host; if (show) show.draw(S, ctx, time, frameDt, putFigure, inside, troupe && troupe.member); else if (on && (inside || S.phase !== 'open')) loadShow(); }
    /* the morning's visitor, walking in to see you */
    const vz = ui && ui.visitor;
    if (vz) putFigure('visitor', vz.x, vz.y, vz.yaw, vz.mode, time, 0, vz.look, { shirt: vz.shirt, pants: vz.pants, ...vz.wear, talk: vz.mode === 'stand' });
    /* people passing on the sidewalk: the same rig, walking the way they are headed */
    if (street && povBlend < 0.5 && !(mv && !mv.front)) for (const w of street.walkers) putFigure('sw' + w.look, w.at, w.y, w.v > 0 ? Math.PI / 2 : -Math.PI / 2, 'walk', time + w.look, 0, w.look * 9173, passer(w.look * 9173));
    if (troupe) troupe.end(); people.end();
    for (const q of still) sunlight.stand(q[0], q[1], q[2], q[3], q[4]);
    if (decor && decor.userData.more) { const D = decor.userData.more; if (povBlend < 0.5) D.tick(time, hour, goingOn(S, ctx, time)); for (const q of D.shades) sunlight.stand(q[0], q[1], q[2], q[3], q[4]); }
    { const cn = map.counter; sunlight.run(cn.x1, cn.x1 + 0.55, cn.y0, cn.y1, 'w', 0.2); sunlight.run(cn.x0 - 0.5, cn.x0, cn.y0, cn.y1, 'e', 0.15);
      sunlight.run(-0.15, map.w + 0.15, 13.4, 14.15, 'n', 0.42); }
    if (street) {
      for (const [x, y, sz] of street.trees) sunlight.street(x, y, 0.75 * sz, 0.75 * sz, 2.2 * sz, 0.62 * sz);
      for (const [x, y] of street.autos()) sunlight.street(x, y, 2.0, 1.05);
      if (povBlend < 0.5) for (const w of street.walkers) sunlight.street(w.at, w.y, 0.3, 0.3, 1.25, 0.2);
    }
    sunlight.end();
    for (const m of Object.values(P_)) { m.count = m === P_.glass ? ng : m === P_.bill ? nb : m === P_.coin ? nc : m === P_.stick ? ns : nt; if (m === P_.stick) m.visible = ns > 0; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }

    /* the room's moving light */
    const open = mv ? !!mv.lit : S.phase === 'service' || S.phase === 'last';
    const o = open ? 0.95 + Math.sin(time * 40) * 0.03 : 0;
    { const tubes = room.openSign.children, m0 = tubes[0].material; m0.opacity += (o - m0.opacity) * Math.min(1, frameDt * 6); for (const t of tubes) t.material.opacity = m0.opacity; room.openGlow.material.opacity = m0.opacity * 0.26;
      /* light that adds nothing is not drawn: the sign while the pub is shut, and the headlights between two cars */
      room.openSign.visible = room.openGlow.visible = m0.opacity > 0.002; }
    room.neon.material.opacity = 0.92 + (Math.sin(time * 31) > 0.97 ? -0.4 : 0);
    if (room.rainbow) room.neonLight.color.setHSL((time * 0.1) % 1, 0.9, 0.6);
    room.neonGlow.material.color.copy(room.neonLight.color); room.neonGlow.material.opacity = 0.1 + 0.25 * hour.lamps * room.neon.material.opacity;
    for (const w of room.wins) { const ph = (time * 0.13 + w.y * 0.17) % 1; w.sweep.material.opacity = ph < 0.12 ? Math.sin(ph / 0.12 * Math.PI) * 0.7 : 0; w.sweep.visible = w.sweep.material.opacity > 0; w.sweep.position.z = Zof(w.y) + (ph / 0.12 - 0.5) * 2; }
    room.pendants.forEach((L, i) => { L.intensity = (room.lampGain + Math.sin(time * 1.3 + i) * 0.25) * hour.lamps; });
    for (const [o, what, full] of ownLamps) o[what] = full * hour.lamps;
    if (decor) decor.children.forEach(c => { if (c.userData.flicker) c.material.opacity = 0.55 + Math.sin(time * 17) * 0.1 + Math.sin(time * 7) * 0.08; if (c.userData.spin) c.material.color.setHSL((time * 0.3) % 1, 0.6, 0.8); });
    let rush = false;
    /* upgrades: shown when built; a new one rises with a little overshoot and a ring of dust */
    for (const id in ups) {
      const u = ups[id], built = !!S.built[id];
      /* a thing with a lamp of its own is got ready while its card is up, and comes in when the room is ready for the light (ready.js `brighter`) */
      if (!u.piv.visible && prep && !(ui && ui.settle) && (built || (ui && ui.spot === id)) && lampIn(u) && lampsNow() !== u.readyAt && !(u.want > 0 && time - u.want > 6)) {
        if (built && !(u.want > 0)) u.want = time;
        if (u.asked !== lampsNow()) { u.asked = lampsNow(); prep.add('up', prep.brighter(scene, camera, (f) => { u.piv.visible = true; try { f(); } finally { u.piv.visible = false; } }, () => { u.readyAt = u.asked; }), 'up' + id); }
        if (built) { prep.first('up' + id); rush = true; continue; }
      }
      if (built && !u.piv.visible) {
        u.want = 0; hiddenKey++;
        u.piv.visible = true;
        if (ui && ui.settle) u.piv.scale.set(1, 1, 1); else { u.rise = time; dust(u.at[0], u.at[1], 1.4); }
      }
      if (!built) { u.piv.visible = false; continue; }
      if (u.rise >= 0) { const t = (time - u.rise) / 0.8, e = t >= 1 ? 1 : 1 - Math.pow(1 - t, 3) + Math.sin(t * Math.PI) * 0.12; u.piv.scale.set(1, Math.max(0.01, e), 1); if (t >= 1) u.rise = -1; }
      if (u.anim) u.anim(time);
    }
    settleUpgrades(); if (footing) { groundWork(); halos.gather(); } ground.step(frameDt);
    if (rising) {
      const t = (time - rising.t0) / 0.8, e = t >= 1 ? 1 : 1 - Math.pow(1 - t, 3) + Math.sin(t * Math.PI) * 0.12;
      rising.g.scale.set(1, Math.max(0.01, e), 1);
      if (t >= 1.05) { dispose(rising.g); dispose(decor); decor = buildDecor(map, S.layout, cfg, -1); world.add(decor); rising = null; footing = true; shine(decor, env, ROOM_SHINE); }
    }
    for (const id in pads) { const pd = map.pads[id]; pads[id].position.set(W(pd.x), 0.02, Zof(pd.y)); /* no pad lies on the floor to be found: the one picked in the shop shows where it will be built */
      pads[id].visible = S.phase === 'after' && !S.built[id] && !!ui && ui.spot === id; if (pads[id].visible) pads[id].material.opacity = 0.75 + Math.sin(time * 3) * 0.2; }
    showGrid(!!(ui && ui.decorating && ui.grid)); showSpots(!!(ui && ui.decorating && ui.spots), S.layout);
    setGhost(ui && ui.ghost ? ui.ghost.it : null, ui && ui.ghost ? ui.ghost.ok : false);
    if (moment && !moment.done) playMoment();
    if (touch) { if (mv || S.phase === 'after' || S.phase === 'closed' || povBlend >= 0.5) touch.hide(); else { touch.set(ui.things || [], lookKey() + (ui.thingsKey || '')); touch.idle(); touch.draw(ui.glow, ui.taps || {}, time, frameDt, calm); } }
    for (const p of sparks) {
      if (p.t0 < 0) continue;
      const t = (time - p.t0) / 0.9;
      if (t >= 1) { p.t0 = -1; p.m.visible = false; continue; }
      if (t < 0) continue;
      p.m.visible = true; p.m.position.set(p.x + p.vx * t, p.y + p.vy * t - 1.6 * t * t, p.z + p.vz * t);
      const k = Math.sin(Math.min(1, t * 4) * Math.PI / 2) * (1 - t * t) * 0.62; p.m.scale.set(k, k, 1); p.m.material.opacity = 1 - t * t; p.m.material.rotation = t * 3 + p.vx;
    }
    for (const p of puffs) {
      if (p.t0 < 0) continue;
      const t = (time - p.t0) / 0.9;
      if (t >= 1) { p.t0 = -1; p.m.visible = false; continue; }
      p.m.position.set(p.x + p.vx * t, 0.15 + t * 0.5, p.z + p.vz * t);
      const s = 0.4 + t * 0.9; p.m.scale.set(s, s, 1); p.m.material.opacity = (1 - t) * 0.8;
    }

    /* who sits across the bar in the close-up: the ones waiting on this drink first, then anyone else waiting */
    function povGuests(S, d) {
      const w = S.patrons.filter(p => p.seat >= 0 && p.state === 'want' && p.taken).sort((a, b) => (b.want === d) - (a.want === d) || a.pat - b.pat || a.id - b.id);
      return povFolk(w.slice(0, 3));
    }
    function povFolk(list) {
      return list.map(p => ({ id: p.id, look: p.look, shirt: shirtOf(p), wear: p.who ? regWear(p.who) : null, sway: STAGE_SWAY[stageOf(p.buzz)] || 0 }));
    }
    /* THE POUR, up close. (WHY.md) */
    /* the home, the Look panel and the opening have their own camera: a glass left under the tap waits, and is there again in the first frame back in */
    const cameIn = away && !mv; away = !!mv; if (mv) povBlend = povHold = 0;
    /* `ui.mix` is an Original being made: the same close look, with the draft in the glass. (WHY.md) */
    const mix = ui && ui.mix, stood = mix ? mix.d : P.at && ctx.map.stations[P.at].drink, atPour = !mv && !!stood && stood !== 'water' && !(mix && mix.going);
    if (atPour) povAt = mix ? 'ck0' : P.at;
    green = !!S.green;
    if (atPour && (stood + (mix ? mix.key : '') !== povKey || green !== povGreen)) { povKey = stood + (mix ? mix.key : ''); povDrink = stood; povGreen = green; tell('setStation', povDrink, null, green); }
    if (P.lastPour && P.lastPour.tick !== lastPourTick) { lastPourTick = P.lastPour.tick; if (povBlend > 0.3) { povHold = time + 0.75; povEndFill = P.lastPour.f; } }
    if (atPour && !pov) loadPov();
    /* THE POUR IS READY BEFORE THE CAMERA GOES (ready.js). At a station that is not, you stand there, the room and its buttons stay, and the work is hurried */
    if (pov && hiddenKey !== hiddenDone && !prep.busy('room')) { hiddenDone = hiddenKey; prep.add('room', prep.hidden(scene, camera)); }   // the room's own first: you go in before you pour
    if (pov) { if (soonKey !== S.no + '|' + S.tick) { soonKey = S.no + '|' + S.tick; soon = mv ? [] : povFolk(S.patrons.filter(p => p.seat >= 0 && p.state === 'want')); } pov.plan(prep, pourable(S), soon); }
    const up = !!pov && atPour && (povBlend > 0 || pov.ready(prep, povGuests(S, povDrink)) || (waitAt >= 0 && (prep.still() > 6000 || (pov.set() && time - waitAt > 2))));   // six seconds with nothing done is not coming: go in as it is. And only a face still to be made is not worth more than two: they are there a moment after
    if (cameIn && up) povBlend = 1;
    waitAt = atPour && !up ? (waitAt < 0 ? time : waitAt) : -1;
    const wantPov = !!pov && (up || time < povHold);
    povBlend = Math.max(0, Math.min(1, povBlend + (wantPov ? 1 : -1) * frameDt / VIEW_S));
    if (prep) {
      const most = Math.max(1, Math.round(frameDt * 30));   // a page that draws ten times a second has the same work to get through in fewer goes
      if (bareWant && !prep.busy('lite')) { bareWant = false; prep.add('lite', prep.lite(() => pov ? [[scene, camera], [pov.scene, pov.camera]] : [[scene, camera]])); }
      if (waitAt >= 0 || rush) prep.run(Math.max(8, frameDt * 500), Math.min(8, 3 * most)); else if (povBlend === 0 || povBlend === 1) prep.run(frameDt * 100, most);
    }
    { const g = glide('me', P.x, P.y); frameCam(frameDt, g[0], g[1]); }
    offset(!(mv && mv.cam) && povBlend < 0.5);
    /* a shot can ask for a wider lens (the home screen's portrait of you); back to the room's lens after */
    /* the room is drawn through the long lens; the opening's shots and the swoop into a pour use a normal one */
    const swoop = !calm && povBlend > 0 && povBlend < 0.5 ? Math.min(1, povBlend * 2) : 0;
    const wantFov = mv && mv.cam ? mv.cam.fov || 38 : ISO_FOV + (38 - ISO_FOV) * swoop * swoop;
    if (camera.fov !== wantFov) { camera.fov = wantFov; camera.updateProjectionMatrix(); }
    if (mv && mv.cam) {
      /* the opening's camera: placed by the scene in the room's metres [x, y, height], easing from shot to shot */
      const [a, l] = [mv.cam.at, mv.cam.look], k = mv.cut ? 1 : Math.min(1, frameDt * 1.6);
      /* people are K of their old size, so the camera stands K of its old distance from what it looks at: the same picture */
      const lk = new THREE.Vector3(WX(l[0]), l[2] * K, WZ(l[1])), ps = new THREE.Vector3((a[0] - l[0]) * K, (a[2] - l[2]) * K, (l[1] - a[1]) * K).add(lk);
      mvPos.lerp(ps, mvPos.lengthSq() ? k : 1); mvLook.lerp(lk, mvLook.lengthSq() ? k : 1);
      camera.position.copy(mvPos); camera.lookAt(mvLook);
    }
    if (povBlend >= 0.5) {
      const pd = cfg.drinks[povDrink] || cfg.drinks.lager;
      /* after a pour: the full glass shows for a moment, then slides onto the tray */
      const showing = time < povHold - 0.45 && !P.pouring, trayNow = P.tray.map(c => c.d);
      const ps = showing && P.lastPour ? P.lastPour.parts || [] : P.parts || [];
      /* a recipe: the ingredient being poured, or the one picked on the panel, and the level its line sits at */
      const ing = pd.recipe ? (P.pouring ? P.ing : ui && ui.ing) || null : null;
      const target = ing && !showing ? ingTarget(cfg, pd, P.parts || [], ing, P.pouring ? P.lvl0 : P.fill) : null;
      if (mix) pov.update({ fill: mix.fill, pouring: false, t: time, endFill: null, parts: mix.parts, ing: null, target: null, rate: 0, tray: [], traySize: 0, round: false, guests: [], still: true, trim: mix.trim });
      else pov.update({ trim: pd.own && (showing || !P.pouring && (P.parts || []).length >= pd.recipe.length) ? pd.trim : null, fill: P.fill, pouring: P.pouring, t: time, endFill: showing ? povEndFill : null, parts: ps, ing: showing ? null : ing, target,
        rate: pd.recipe ? (ing ? cfg.ingredients[ing].rate : 0) : 1 / pd.fillS, tray: showing ? trayNow.slice(0, -1) : trayNow, traySize: traySize(cfg, S.built), round: !ui || ui.round, guests: povGuests(S, povDrink) });
      tell('setHour', hour.golden * (weather === 'clear' ? 1 : 0.4), hour.blue);
      renderer.render(pov.scene, pov.camera); shown = true;
    } else {
      shown = false;
      if (povBlend > 0 && !calm) {
        /* the swoop: the camera drops toward the station */
        const st = ctx.map.stations[povAt], k = povBlend * 2, e = k * k;
        const to = new THREE.Vector3(WX(st.x + 0.4), 2.2 * K, WZ(st.y - 1.2));
        camera.position.lerp(to, e); camera.lookAt(target.clone().lerp(new THREE.Vector3(WX(st.x + 0.9), 1.1 * K, WZ(st.y)), e));
      }
      airNow += ((ui && ui.movie ? 0 : hour.night * (S.show ? 1 : 0.65)) - airNow) * Math.min(1, frameDt * 1.2); camera.updateMatrixWorld();
      halos.draw(camera, calm ? 0 : time, airNow, hangs);
      /* people stand small in the room: their warm edge is wide there and thin up close */
      const edge = RIM[0]; if (!mv || mv.front) RIM[0] = 0.3 + 0.4 * hour.night;
      sunlight.deep(true); renderer.render(scene, camera); sunlight.deep(false); RIM[0] = edge;
    }
    there = shown === wantPov ? there + 1 : 0;
  }
  /* every drink this pub pours tonight, and all its food: whatever may stand on the tray */
  let pourKey = '', pourList = [];
  function pourable(S) {
    const k = map ? Object.values(map.stations).map(s => s.drink && (!s.needs || S.built[s.needs]) ? s.drink : '').join() : '', look = k + k.split(',').map(lookOf).join(''); if (look === pourKey) return pourList;
    pourKey = look; return pourList = [...new Set(k.split(',').concat(Object.keys(cfg.drinks).filter(d => cfg.drinks[d].kind === 'food')))].filter(d => cfg.drinks[d]);
  }
  return {
    draw, resize, project, unproject, where, dust, leveled,
    /* the dog's basket, if there is one, and a scratch behind its ears */
    dog: () => { const m = decor && decor.userData.more; return m && m.at.get('dog') || null; }, pat() { doing.greet = lastT; },
    info: () => ({ calls: renderer.info.render.calls, tris: renderer.info.render.triangles, programs: renderer.info.programs.length }),
    /* for the checks: how many things each part of the picture asks the card to draw */
    census: () => { const out = {}; const walk = (o, tag) => { if (!o.visible) return; const t = o === (room && room.group) ? 'room' : o === decor ? 'decor' : o === (street && street.group) ? 'street' : o === (facade && facade.group) ? 'front' : /^cast:/.test(o.name) ? o.name : tag; if (o.isMesh || o.isPoints || o.isLine || o.isSprite) out[t] = (out[t] || 0) + (Array.isArray(o.material) ? o.material.length : 1); for (const c of o.children) walk(c, t); }; walk(scene, 'other'); return out; },
    pov: () => povBlend,
    /* the pour is what is on the screen: the room's buttons go with the frame that draws it, never before. `dip` is the dark between the two views, `waiting` says
       you are at a station whose close-up is still being made ready */
    povShown: () => shown, dip: () => there < 2, waiting: () => waitAt >= 0, prep: () => (prep ? { ...prep.stats(), ready: !!pov && pov.set() } : null),
    season: () => (street ? street.season : null),
    weather: () => weather,
    /* where OPEN hangs now, in the room's own metres (for the checks) */
    openAt: () => (room && room.openG && map ? { x: room.openG.position.x * K + 4, h: room.openG.position.y, scale: room.openG.scale.x, door: map.doorIn[0] } : null),
    /* the hour in play, for the checks: how much of it is golden, blue and night, and what the lights are at.
       `panes` is how hard the sun comes in through the shopfront */
    light: () => ({ golden: hour.golden, blue: hour.blue, night: hour.night, lamps: hour.lamps, sun: sun.intensity, sky: skyFill.intensity, fill: hemi.intensity, key: keyShare, windows: STREET_LIGHT.windows.value, panes: sunlight.strength(), programs: renderer.info.programs.length, shades: sunlight.count() }),
    /* is the building's front up (the street view), and how far golden hour is on (0 while you play) */
    frontOn: () => !!(facade && facade.group.visible), dusk: () => dusk, frontOpt: () => frontOpt,
    /* the share of the screen the pour panel leaves free, [x0, y0, x1, y1] from 0 to 1 */
    ink: (c) => new THREE.Color(c), jarAt: JAR, povFrame: (f) => tell('frame', f), loadPov, povIn: () => !!pov, lend: (L) => { troupe = L.createTroupe(world, putFigure); }, ppm: () => pxPerM, lit: () => !!touch && touch.lit() && !shown, lendTouch: (T) => (touch = T.createGlow(world, { R: axR, U: axU, C: axC, K, ppm: () => pxPerM, bottles: () => stocked, parts: () => [room.group, decor, settled, ...Object.values(ups).filter(u => u.piv.visible).map(u => u.piv)] })), cast: () => (troupe ? troupe.calls() : 0), show: () => show, loadShow: () => (show ? Promise.resolve() : loadShow()),
    /* A PHONE THAT CANNOT KEEP UP: no reflections, no clear coat, and fewer pixels. For good, this visit. */
    lite() { sunlight.lite(); halos.lite(); bareWant = true; loadPrep(); renderer.setPixelRatio(Math.min(1.25, sharp)); resize(); },
    /* a drag moves the look by what the finger moved, across and up the screen, from where the camera is */
    pan(dxPixels, dyPixels) {
      sv.set(WX(lastPx), 0.9 * K, WZ(lastPy));
      const pr = sv.dot(axR), pu = sv.dot(axU);
      aimAx(pr, box.r0, box.r1, half.r); panBy.r = within(within(span[0] + panBy.r) - dxPixels / pxPerM) - span[0];
      aimAx(pu, box.u0, box.u1, half.u); panBy.u = within(within(span[0] + panBy.u) + (dyPixels || 0) / pxPerM) - span[0];
    },
    recenter() { panBy.r *= 0.9; panBy.u *= 0.9; },
    /* look at a spot in the room (trouble starting, a guest waiting off the edge): it holds until you walk */
    look(x, y) {
      sv.set(WX(lastPx), 0.9 * K, WZ(lastPy)); const pr = sv.dot(axR), pu = sv.dot(axU);
      sv.set(WX(x), 0.9 * K, WZ(y)); const tr = sv.dot(axR), tu = sv.dot(axU);
      aimAx(pr, box.r0, box.r1, half.r); panBy.r = within(tr) - span[0];
      aimAx(pu, box.u0, box.u1, half.u); panBy.u = within(tu) - span[0];
    },
    following: () => follow,
    side: () => side,
    front(on) { if (front !== !!on) { front = !!on; yawTo = front ? -Math.PI / 4 : Math.PI / 4; } },
    inset(l, r, t, b) { if (l === inset.l && r === inset.r && t === inset.t && b === inset.b) return; inset.l = l; inset.r = r; inset.t = t; inset.b = b; resize(); },
    map: () => map,
  };
}
