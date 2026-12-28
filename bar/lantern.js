/* Run The Pub: THE NEVER-OUT, the brass lantern a nationally recognized drink brings home. Drawing only. A pub without one never loads it. (WHY.md) */
import * as THREE from './three.min.js?v=1';
import { K, W, Zof, Prop, WOOD, polished, glowing, glow, spill } from './room.js?v=122';

const BR = 0xd9a23c, GD = 0xffd070, DK = 0x8a5f1e, IRON = 0x3a3430, TAU = Math.PI * 2;
/* how far along the back bar it hangs, from the near end to the far one: between two of the regulars' keepsakes */
const ALONG = 0.36, OUT = 0.8, TOP = 3.12;

export function createLantern(world) {
  let g = null, where = null, key = '', heat = null, lights = [], on = -1, from = 0;
  function build(map, n) {
    if (g) { world.remove(g); g.traverse(o => { if (o.geometry && !o.isSprite) o.geometry.dispose(); if (o.material) o.material.dispose(); }); }
    g = new THREE.Group(); const c = map.counter, y = c.y0 + (c.y1 - c.y0) * ALONG, M = new Prop(2600), G = new Prop(700);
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
      if (!n) { if (g) g.visible = false; key = ''; return false; }
      if (k !== key) { build(map, n); key = k; built = true; }
      if (say && fresh && !from) from = time; if (!fresh) from = 0;
      /* THE NIGHT IT IS WON it drops onto its hook unlit, then the flame takes */
      const t = from && !calm ? time - from : 9, fall = Math.min(1, t / 0.4), u = Math.max(0, Math.min(1, (t - 1.1) / 1.6)), lit = u * u * (3 - 2 * u) * (1 + (t > 1.1 ? 0.5 * Math.exp(-Math.pow((t - 2.5) / 0.5, 2)) : 0));
      g.position.y = n > 1 ? 0 : 1.2 * (1 - fall * fall) + (t < 1.4 && fall === 1 ? Math.abs(Math.sin((t - 0.4) * 10)) * 0.08 * Math.exp(-(t - 0.4) * 5) : 0);
      const breath = calm ? 1 : 1 + 0.035 * Math.sin(time * 2.1) + 0.025 * Math.sin(time * 5.3 + 1); if (on !== lit) { heat.color.setScalar(0.12 + 0.88 * Math.min(1.1, lit)); on = lit; } for (const o of lights) o.material.opacity = o.userData.was * lit * breath;
      return built;
    },
    hung: () => !!g && g.visible && key !== '', lit: () => on, at: () => where,
  };
}
