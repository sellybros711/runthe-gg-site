/* Run The Pub: WHAT HANGS FOR THE AWARDS. A clipping, a brass plaque, the blue ribbon on it, and THE NEVER-OUT, the lantern a nationally recognized drink brings home. Drawing only. (WHY.md) */
import * as THREE from './three.min.js?v=1';
import { K, W, Zof, Prop, WOOD, PLAIN, painted, polished, glowing, glow, spill, keepAt } from './room.js?v=136';
import { late } from './late.js?v=3';
const { hangs } = await late('./lab.js?v=20');

const BR = 0xd9a23c, GD = 0xffd070, DK = 0x8a5f1e, IRON = 0x3a3430, TAU = Math.PI * 2;
/* the lantern hangs between the fifth and the sixth of the regulars' keepsakes, whatever length the bar is */
const OUT = 0.8, TOP = 3.12;

/* THE CLIPPING AND THE PLAQUE, one mesh each, in the two places the keepsakes leave free at the kitchen end (`keepAt`). No name on them: a phone could not read it (WHY.md) */
const FLAT = [(B) => {
  B.as(PLAIN).mould(0, 0, [[0.47, 0.41, 0], [0.47, 0.41, 0.05], [0.45, 0.39, 0.07], [0.415, 0.355, 0.055], [0.4, 0.34, 0.03]], 0xc8963a); B.patch(-0.4, 0.4, -0.34, 0.34, 0.03, 0x1c3a30);
  /* the page, cut out by hand and not quite straight: a name across the top, a headline you could read from the street, a picture of the drink, and small print */
  B.push(0, 0, 0, 0, 0, 0.035).sawn([[-0.35, -0.3], [-0.1, -0.285], [0.12, -0.3], [0.345, -0.29], [0.352, 0.05], [0.342, 0.295], [0.05, 0.302], [-0.34, 0.292], [-0.352, 0]], 0.032, 0.036, 0xf8eed2);
  for (const [a, b, c, d, col] of [[-0.31, 0.31, 0.14, 0.255, 0x1a1512], [-0.31, 0.16, 0.04, 0.105, 0x1a1512], [-0.31, 0.0, -0.255, 0.0, 0xc8442e], [0.05, 0.31, -0.05, -0.015, 0x7a6a56], [0.05, 0.31, -0.12, -0.085, 0x7a6a56], [0.05, 0.31, -0.19, -0.155, 0x7a6a56], [0.05, 0.22, -0.26, -0.225, 0x7a6a56]]) B.patch(a, b, c, d, 0.038, col);
  B.tri([-0.155, -0.14, 0.04], [-0.06, -0.03, 0.04], [-0.25, -0.03, 0.04], 0xffe08a); B.patch(-0.165, -0.145, -0.22, -0.13, 0.04, 0xfff4d8); B.patch(-0.21, -0.1, -0.235, -0.215, 0.04, 0xfff4d8); B.pop();
}, (B) => {
  /* an arched plate on a walnut board, four studs, and cut into it a cup and two lines. Painted brass: polished, a flat face up here only mirrors the dark */
  const arch = (w, h, r, z0, z1, c, side) => B.sawn([[-w, -h], [w, -h], [w, h - r], [w * 0.8, h - r * 0.42], [w * 0.45, h - r * 0.1], [0, h], [-w * 0.45, h - r * 0.1], [-w * 0.8, h - r * 0.42], [-w, h - r]], z0, z1, c, { side });
  B.as(PLAIN); arch(0.46, 0.4, 0.17, 0, 0.05, 0x4a2814, 0x6e4424); arch(0.4, 0.34, 0.15, 0.05, 0.075, 0xffe49a, 0xb07a24); arch(0.355, 0.295, 0.13, 0.075, 0.077, 0xe2a634);
  for (const s of [-1, 1]) for (const h of [-0.245, 0.09]) B.ball(s * 0.31, h, 0.08, 0.026, 0xfff0c0, 6, 3);
  const Z = 0.08, C = 0x4a2a08; B.tri([-0.19, 0.2, Z], [0, -0.04, Z], [0.19, 0.2, Z], C); B.patch(-0.022, 0.022, -0.1, 0.0, Z, C); B.patch(-0.1, 0.1, -0.13, -0.095, Z, C); B.patch(-0.22, 0.22, -0.2, -0.165, Z, C); B.patch(-0.14, 0.14, -0.26, -0.23, Z, C);
}, (B) => {
  /* THE RIBBON, on the plaque's bottom corner, clear of the cup: two tails with a notch cut in each, a pleated rosette over them, and a cream button */
  const ring = (r, z0, z1, c, side) => B.sawn(Array.from({ length: 16 }, (_, k) => [Math.cos(k / 16 * TAU) * r, Math.sin(k / 16 * TAU) * r]), z0, z1, c, { side });
  B.as(PLAIN).push(0.37, -0.24, 0.08);
  for (const s of [-1, 1]) B.push(0, 0, 0, 0, 0, s * 0.27).sawn([[-0.066, 0], [-0.066, -0.42], [0, -0.355], [0.066, -0.42], [0.066, 0]], 0, 0.018 + s * 0.006, s > 0 ? 0x2a74ee : 0x1f56cc, { side: 0x24457a }).pop();
  ring(0.185, 0, 0.045, 0x24457a, 0x1c3560); for (let k = 0; k < 16; k++) { const p = (i) => [Math.cos(i / 16 * TAU) * 0.172, Math.sin(i / 16 * TAU) * 0.172, 0.047]; B.tri([0, 0, 0.06], p(k), p(k + 1), k % 2 ? 0x2a74ee : 0x5aa2ff); }
  ring(0.098, 0.05, 0.068, 0x24457a); ring(0.08, 0.06, 0.074, 0xf6ecd2); ring(0.034, 0.07, 0.08, GD); B.pop();
}];
const HIGH = 3;
/* down onto its hook from above, with a small bounce */
const drop = (t) => { const f = Math.min(1, t / 0.4); return 1.2 * (1 - f * f) + (t < 1.4 && f === 1 ? Math.abs(Math.sin((t - 0.4) * 10)) * 0.08 * Math.exp(-(t - 0.4) * 5) : 0); };

export function createLantern(world) {
  let g = null, where = null, key = '', heat = null, lights = [], on = -1, from = 0, flat = [], flatKey = '';
  const bin = (o) => { if (o) { world.remove(o); o.traverse(q => { if (q.geometry && !q.isSprite) q.geometry.dispose(); if (q.material) q.material.dispose(); }); } };
  const put = (map, i) => { const b = new Prop(300), y = keepAt(map, (i && 1) - 2); b.go(-0.2, y, Math.PI / 2, HIGH); FLAT[i](b); const m = b.mesh(painted(i === 1 ? { roughness: 0.34, metalness: 0.3 } : { roughness: 0.66, metalness: 0.05 })); m.receiveShadow = true; m.userData.at = [-0.2, y, HIGH]; world.add(m); return m; };
  function build(map, n) {
    bin(g); g = new THREE.Group(); const y = keepAt(map, 4.5), M = new Prop(2600), G = new Prop(700);
    for (const b of [M, G]) b.go(-0.2, y, Math.PI / 2).as(WOOD);
    /* the bracket: a plate on the wall, an arm with a scroll under it, and the hook */
    M.bx(-0.075, 0.075, TOP - 0.42, TOP + 0.12, 0, 0.035, IRON, { r: 0.012, under: true }); for (const h of [-0.34, 0.05]) M.ball(0, TOP + h, 0.04, 0.02, BR, 6, 4);
    M.tube([[0, TOP, 0.02], [0, TOP + 0.03, OUT * 0.5], [0, TOP, OUT], [0, TOP - 0.07, OUT + 0.02], [0, TOP - 0.09, OUT - 0.03]], 0.024, IRON, 6);
    M.tube([[0, TOP - 0.36, 0.03], [0, TOP - 0.3, 0.2], [0, TOP - 0.12, 0.42], [0, TOP - 0.02, 0.5]], 0.017, IRON, 5);
    /* the lantern, twice as big as life so a phone sees it: a stepped foot, a gallery, six posts, a crown with its chimney, a ring */
    for (const b of [M, G]) b.push(0, TOP - 1.1, OUT, 0, 0, 0, 1.22);
    M.lathe([[0, -0.03, DK], [0.1, -0.03, DK], [0.225, 0.0, DK], [0.24, 0.02], [0.24, 0.055], [0.205, 0.075, GD], [0.205, 0.1], [0, 0.1, DK]], 12, BR);
    for (let k = 0; k < 6; k++) { const a = k / 6 * TAU, x = Math.cos(a) * 0.185, z = Math.sin(a) * 0.185; M.rod([x, 0.09, z], [x, 0.54, z], 0.013, BR, 5); M.ball(x, 0.095, z, 0.022, GD, 6, 4); }
    M.hoop(0, 0.31, 0, 0.19, 0.009, BR, 14, 4);
    M.lathe([[0.17, 0.52, DK], [0.255, 0.53, DK], [0.26, 0.555, GD], [0.2, 0.61], [0.125, 0.665], [0.095, 0.675, GD], [0.095, 0.72], [0.125, 0.735, GD], [0.055, 0.785], [0, 0.8]], 12, BR);
    M.push(0, 0.83, 0, 0, Math.PI / 2).tube(Array.from({ length: 11 }, (_, k) => [Math.sin(k / 10 * TAU) * 0.055, -Math.cos(k / 10 * TAU) * 0.055, 0]), 0.011, GD, 5).pop();
    /* the glass with the light in it, and the flame in the middle: both are lit whatever the hour */
    G.lathe([[0.15, 0.1, 0xffb347], [0.165, 0.2, 0xffc765], [0.165, 0.36, 0xffbd55], [0.14, 0.52, 0xd98228]], 12, 0xffc060);
    G.lathe([[0, 0.12], [0.045, 0.17], [0.062, 0.24], [0.03, 0.36], [0, 0.45]], 8, 0xfffbe0);
    for (const b of [M, G]) b.pop();
    /* a brass plate for each drink that made it, one under the other on two chains */
    for (let k = 0; k < Math.min(n, 7); k++) { const h = TOP - 1.2 - k * 0.115; for (const s of [-1, 1]) M.rod([s * 0.13, h - 0.01, OUT], [s * 0.13, h + 0.05, OUT], 0.006, BR, 4); M.bx(-0.19, 0.19, h - 0.085, h - 0.01, OUT - 0.012, OUT + 0.012, GD, { r: 0.008, under: true }); for (const [a, b] of [[-0.13, 0.13], [-0.08, 0.08]]) M.bx(a, b, h - (a < -0.1 ? 0.043 : 0.066), h - (a < -0.1 ? 0.033 : 0.058), OUT + 0.01, OUT + 0.0145, DK, { r: 0 }); }
    const body = M.mesh(polished()); heat = glowing(); body.castShadow = false; g.add(body, G.mesh(heat));
    /* what it throws: a hot heart, a wide glow, and a pool on the wall. They join the room's own glows, one call for all of them */
    const X = W(-0.2) + OUT, Z = Zof(y), at = (o, x, h, was) => { o.position.set(x, h, Z); o.userData.was = was; g.add(o); return o; };
    lights = [at(glow(0xffd890, 0.8, 0.55), X, TOP - 0.74, 0.55), at(glow(0xffa040, 2.7, 0.75), X, TOP - 0.72, 0.75), at(spill(0xff9a3c, 3.6, 2.7, 0.55, 'w'), W(-0.2) + 0.03, TOP - 0.6, 0.55)];
    world.add(g); on = -1; where = [-0.2 + OUT * K, y, TOP - 0.7];
  }
  return {
    /* asked every frame. `say` is the page's: 0 while a win tonight has not been shown yet, and a time to light from once it has. Answers true when something was built */
    sync(S, map, time, say, calm) {
      const wins = S.lab ? S.lab.d.filter(d => d.f === 4) : [], fresh = wins.filter(d => d.fa === S.no).length, n = say || !fresh ? wins.length : wins.length - fresh, k = n + '|' + map.counter.y0; let built = false;
      if (S.lab && S.lab.d.some(d => d.fa === S.no)) { if (say && !from) from = time; } else from = 0;
      /* the flat ones: up for good, or tonight once the page has told of it. The ribbon is pinned to the plaque, so without one there is none */
      const up = S.lab ? hangs(S.lab, S.no) : [-1, -1, -1]; if (flatKey !== map.counter.y0) { flat.forEach(bin); flat = []; flatKey = map.counter.y0; }
      up.forEach((u, i) => { const o = (u > 0 || u === 0 && say) && (i < 2 || flat[1] && flat[1].visible); if (o && !flat[i]) { flat[i] = put(map, i); built = true; } if (flat[i]) { flat[i].visible = !!o; flat[i].position.y = u || calm ? 0 : drop(time - from); } });
      if (!n) { if (g) g.visible = false; key = ''; return built; }
      if (k !== key) { build(map, n); key = k; built = true; }
      /* THE NIGHT IT IS WON it drops onto its hook unlit, then the flame takes */
      const t = from && fresh && !calm ? time - from : 9, u = Math.max(0, Math.min(1, (t - 1.1) / 1.6)), lit = u * u * (3 - 2 * u) * (1 + (t > 1.1 ? 0.5 * Math.exp(-Math.pow((t - 2.5) / 0.5, 2)) : 0));
      g.position.y = n > 1 ? 0 : drop(t);
      const breath = calm ? 1 : 1 + 0.035 * Math.sin(time * 2.1) + 0.025 * Math.sin(time * 5.3 + 1); if (on !== lit) { heat.color.setScalar(0.12 + 0.88 * Math.min(1.1, lit)); on = lit; } for (const o of lights) o.material.opacity = o.userData.was * lit * breath;
      return built;
    },
    hung: () => !!g && g.visible && key !== '', lit: () => on, at: () => where,
    /* where the clipping (0), the plaque (1) or its ribbon (2) hangs, or null while it does not */
    flat: (i) => (flat[i] && flat[i].visible ? flat[i].userData.at : null),
  };
}
