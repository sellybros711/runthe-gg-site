/* Run The Pub: the street outside.
 *
 * The owner, 2026-12-09: "I also want the bar to be sitting on an actual street with people walking and cars driving
 * by and other establishments around you that you can pan and see around your bar. It doesn't need to be very
 * expansive ... And the world around the bar can change with the seasons." Then: "let's make sure the focus is on the
 * bar and the scenery doesn't take up too much", and, of the first build: "the scenery needs to have the exact same
 * design treatment as the bar".
 *
 * So it is a thin ring of scenery, made the way the room is made: walls painted with the pub's own bricks in big
 * pixels (`canvasTex`, `paintWall`), everything else in the pixel-board material the furniture uses (`pixelSurface`),
 * lit by warm lamps that leave pools of light, cars in the same lacquer as the bar top. A sidewalk and a road along
 * the front, two shops next door, flats behind, green across the road and past the east wall, and dark blocks further
 * off so the world never ends in a void. Nothing here is part of the game's rules: no state, no command, nothing the
 * sim reads. The season follows the night number and only changes how it is dressed.
 */
import * as THREE from '/assets/vendor/three-0.180.0/three.module.min.js';
import { W, Zof, K, Batch, canvasTex, glowTex, paintWall, glowing } from './room.js?v=47';
import { pixelSurface } from './look.js?v=6';

export const SEASONS = ['spring', 'summer', 'autumn', 'winter'];
/* a season lasts as long as one of the game's own seasons (`config.js` `season.nights`); a new pub opens in spring */
export const seasonOf = (cfg, night) => SEASONS[Math.floor((Math.max(1, night || 1) - 1) / cfg.season.nights) % 4];

/* THE WEATHER is `weatherOf` in sim.js ('clear', 'rain' or 'snow', from the night and the pub's seed). Like the season
   it only changes how the night is dressed here: rain streaks and a wet street, or snow falling. */
const DRESS = {
  spring: { leaf: [0xe9a9c6, 0xd98bb0, 0xf3c3d8], grass: 0x3f7a45, walk: 0x8a847c, road: 0x2a2b31, roof: 0x34343a, bits: 0xf3c3d8 },
  summer: { leaf: [0x3c8a48, 0x2f7239, 0x4d9a55], grass: 0x3a7d42, walk: 0x8a847c, road: 0x2a2b31, roof: 0x34343a, bits: 0 },
  autumn: { leaf: [0xd17f2a, 0xb4521f, 0xe0a13a], grass: 0x756a35, walk: 0x8a847c, road: 0x2a2b31, roof: 0x34343a, bits: 0xc9772a },
  winter: { leaf: [0xe6ecf3, 0xd3dce7, 0xf4f7fb], grass: 0xd5dde6, walk: 0xc3cbd4, road: 0x3a3d45, roof: 0xdde4ec, bits: 0 },
};
/* THE STREET'S LIGHT IS PAINTED, NOT WORKED OUT. The first lit street used the room's own shading with four more lamps,
   and it halved the frame rate: the ground fills the screen, and every pixel of it was paying for every light in the pub.
   So street surfaces are unlit pixel boards (`pixelSurface` on a basic material) with the night worked into the colour:
   a cool even fill, tops a little brighter than sides, and a warm pool under each lamp that fades with distance. It looks
   the same and costs a few multiplies. `POOLS` is where the lamps stand, in the world's own metres. */
const POOLS = [];
const WARM = 'vec3(1.0, 0.7, 0.4)';
/* THE HOUR OUTSIDE. The street's fill light and how hard the lamps' pools show are two numbers every street surface
   shares, so the same street can stand at night (the game) or at golden hour (the street view, `render.js`). */
export const STREET_LIGHT = { fill: { value: new THREE.Vector3(0.13, 0.16, 0.27) }, pool: { value: 0.5 }, sun: { value: new THREE.Vector3() }, windows: { value: 1 }, faces: [] };
/* an hour is [the fill, how hard the pools show, the painted fronts' tint]. 'night' is play after dark and 'dusk' is the
   home's golden hour: leave both as they are. 'golden' and 'blue' are the evening a night of play opens in,
   and 'grey' is golden hour with the sun behind the clouds. */
export const STREET_HOURS = { night: [[0.13, 0.16, 0.27], 0.5, [1, 1, 1]], dusk: [[0.86, 0.66, 0.6], 0.16, [2.3, 1.7, 1.42]],
  golden: [[0.76, 0.46, 0.5], 0.03, [2.1, 1.6, 1.45]], grey: [[0.4, 0.44, 0.54], 0.06, [1.5, 1.6, 1.85]], blue: [[0.26, 0.33, 0.62], 0.34, [1.15, 1.35, 1.9]] };
/* `hour` is a name, or a mix of names and their shares ({ golden: 0.6, night: 0.4 }, adding up to 1) */
export function setStreetHour(hour, k = 1) {
  const f = STREET_LIGHT.fill.value, H = typeof hour === 'string' ? STREET_HOURS[hour] || STREET_HOURS.night : blend(hour);
  f.set(f.x + (H[0][0] - f.x) * k, f.y + (H[0][1] - f.y) * k, f.z + (H[0][2] - f.z) * k);
  STREET_LIGHT.pool.value += (H[1] - STREET_LIGHT.pool.value) * k;
  for (const m of STREET_LIGHT.faces) { m.color.r += (H[2][0] - m.color.r) * k; m.color.g += (H[2][1] - m.color.g) * k; m.color.b += (H[2][2] - m.color.b) * k; }
}
const mixed = [[0, 0, 0], 0, [0, 0, 0]];
function blend(parts) {
  mixed[0].fill(0); mixed[1] = 0; mixed[2].fill(0);
  for (const n in parts) { const H = STREET_HOURS[n], w = parts[n]; mixed[1] += H[1] * w; for (let i = 0; i < 3; i++) { mixed[0][i] += H[0][i] * w; mixed[2][i] += H[2][i] * w; } }
  return mixed;
}
/* THE NEIGHBOURS PUT THEIR LIGHTS ON one window at a time as it gets dark. `windows` is how far along that is, and at 1
   (the home, and any night after dark) every window is as it was painted. Each window has its own number, `id`, and
   comes on when `windows` passes it. Before that it is dark glass with a little of the sky in it. */
const windowsOn = (id) => `mix(vec3(0.1, 0.11, 0.17), diffuseColor.rgb, smoothstep(${id} * 0.8, ${id} * 0.8 + 0.2, uWindows))`;
/* a painted front: what is lit on it is known by its colour (warm and bright), and which window it is by where it is:
   `cols` is the first window's corner and the step to the next, in the painting's pixels. Below `shop` it is one shop,
   its window, its door and its name, and a shop puts everything on at once and early. */
const faceMat = (map, cols, shop) => {
  const m = new THREE.MeshBasicMaterial({ map }), grid = new THREE.Vector4(...cols), from = { value: shop };
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uWindows = STREET_LIGHT.windows; sh.uniforms.uGrid = { value: grid }; sh.uniforms.uShop = from;
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uWindows;\nuniform vec4 uGrid;\nuniform float uShop;')
      .replace('#include <map_fragment>', `#include <map_fragment>
        if (uWindows < 1.0 && sampledDiffuseColor.r - sampledDiffuseColor.b > 0.5 && sampledDiffuseColor.g > 0.35) {
          vec2 at = vec2(vMapUv.x, 1.0 - vMapUv.y) * vec2(512.0, 384.0), win = floor((at - uGrid.xy) / uGrid.zw);
          float id = at.y > uShop ? 0.2 : fract(sin(dot(win, vec2(12.9898, 78.233)) + uGrid.x) * 43758.5453);
          diffuseColor.rgb = ${windowsOn('id')};
        }`);
  };
  m.customProgramCacheKey = () => 'face'; return m;
};
/* EVERY SURFACE HAS ITS OWN GRAIN (the owner, 2026-12-14: "The surrounding scene has the same texture as the wood
   flooring. This looks weird. The scenery needs its own textures"). The room's pixel boards are for wood. Out here the
   same big pixels are laid differently for each thing: asphalt is a fine grit with the odd pale fleck, paving is square
   slabs with dark joints, grass is blotches with tufts, a roof is courses of shingles, snow is soft drifts with a
   sparkle, paintwork is nearly clean, leaves are clumps. `pxc` is the pixel on the face, `pxh` its own random number. */
const HASH = (v, a, b, c) => `fract(sin(dot(${v}, vec2(${a}, ${b}))) * ${c})`;
const GRAIN = {
  asphalt: `diffuseColor.rgb *= 0.9 + 0.045 * floor(pxh * 4.0) + step(0.988, pxh) * 0.16;`,
  paving: `vec2 slab = floor(pxc / 10.0), inSlab = mod(pxc, 10.0); float slabH = ${HASH('slab', '41.3', '289.1', '9137.3')};
        diffuseColor.rgb *= (0.86 + 0.06 * floor(slabH * 3.0) + 0.025 * floor(pxh * 3.0)) * (pxa.y > 0.5 && (inSlab.x < 1.0 || inSlab.y < 1.0) ? 0.7 : 1.0);`,
  grass: `vec2 tuft = floor(pxc / 4.0); float tuftH = ${HASH('tuft', '7.13', '157.7', '4391.7')};
        diffuseColor.rgb *= 0.8 + 0.1 * floor(tuftH * 3.0) + step(0.84, pxh) * 0.14 - step(pxh, 0.1) * 0.1;`,
  roof: `float course = floor(pxc.y / 4.0); vec2 tile = vec2(floor((pxc.x + mod(course, 2.0) * 4.0) / 8.0), course); float tileH = ${HASH('tile', '23.7', '91.1', '7771.3')};
        float seam = mod(pxc.x + mod(course, 2.0) * 4.0, 8.0) < 1.0 ? 0.86 : 1.0;
        diffuseColor.rgb *= pxa.y > 0.5 ? (0.84 + 0.07 * floor(tileH * 3.0)) * (mod(pxc.y, 4.0) < 1.0 ? 0.74 : 1.0) * seam : 0.92 + 0.04 * floor(pxh * 3.0);`,
  snow: `vec2 drift = floor(pxc / 6.0); float driftH = ${HASH('drift', '13.9', '57.3', '6113.7')};
        diffuseColor.rgb *= 0.93 + 0.03 * floor(driftH * 3.0) + step(0.975, pxh) * 0.07;`,
  paintwork: `diffuseColor.rgb *= 0.97 + 0.02 * floor(pxh * 2.0);`,
  leaf: `vec2 clump = floor(pxc / 2.0); float clumpH = ${HASH('clump', '5.3', '77.7', '3391.1')};
        diffuseColor.rgb *= 0.78 + 0.13 * floor(clumpH * 3.0) + step(0.9, pxh) * 0.1;`,
  plain: `diffuseColor.rgb *= 0.92 + 0.035 * floor(pxh * 3.0);`,
};
const BOARDS = 'diffuseColor.rgb *= 0.82 + 0.06 * floor((0.7 * pxr + 0.3 * pxh) * 6.0);';
const night = (o, size, kind) => {
  const m = pixelSurface(new THREE.MeshBasicMaterial(o), size), px = m.onBeforeCompile, key = m.customProgramCacheKey() + (kind || 'boards');
  m.onBeforeCompile = (sh) => {
    px(sh);
    if (kind && GRAIN[kind] && sh.fragmentShader.includes(BOARDS)) sh.fragmentShader = sh.fragmentShader.replace(BOARDS, GRAIN[kind]);
    sh.uniforms.pools = { value: POOLS }; sh.uniforms.uFill = STREET_LIGHT.fill; sh.uniforms.uPool = STREET_LIGHT.pool; sh.uniforms.uLow = STREET_LIGHT.sun;
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 pools[5];\nuniform vec3 uFill;\nuniform float uPool;\nuniform vec3 uLow;')
      .replace('#include <opaque_fragment>', `float pool = 0.0;
        for (int i = 0; i < 5; i++) { float d = distance(vPxW.xz, pools[i].xy) / pools[i].z; pool += max(0.0, 1.0 - d) * max(0.0, 1.0 - d); }
        outgoingLight *= uFill * (0.8 + 0.35 * abs(vPxN.y)) + uLow * max(0.0, dot(vPxN, vec3(-0.42, 0.32, 0.85))) + ${WARM} * min(1.0, pool) * uPool;
        #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => key + 'night';
  return m;
};
/* the same night, as a tint, for what is painted on a canvas */
const DUSK = '#6a7396';
const rnd = (seed) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

/* A FRONT, painted the way the pub's walls are: its bricks, washed with the building's own colour, then windows, an
   awning, a name board and a door on top. `glow` paints only what is lit, for the emissive map. */
const face = (o) => canvasTex(512, 384, (g, w, h) => {
  const glow = false;
  const lit = (x, y, ww, hh, on) => { g.fillStyle = glow ? (on ? '#ffffff' : '#000000') : on ? o.lit : '#1c2029'; g.fillRect(x, y, ww, hh); if (!glow) { g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(x + ww / 2 - 2, y, 4, hh); g.fillRect(x, y + hh / 2 - 2, ww, 4); g.fillStyle = '#2a1c14'; g.fillRect(x - 4, y + hh, ww + 8, 6); } };
  if (glow) { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); }
  else { paintWall(g, w, h, 'brick', o.seed); g.globalCompositeOperation = 'multiply'; g.fillStyle = o.wash; g.fillRect(0, 0, w, h); g.fillStyle = DUSK; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'source-over'; }
  const r = rnd(o.seed);
  if (o.shop) {
    const top = o.floors > 1 ? 150 : 56;
    if (o.floors > 1) for (let k = 0; k < 4; k++) lit(46 + k * 114, 30, 72, 84, r() < 0.5);
    if (!glow) { g.fillStyle = '#17120f'; g.fillRect(70, top - 8, 372, 44); g.fillStyle = o.awn; g.fillRect(16, top + 40, w - 32, 40); g.fillStyle = 'rgba(255,255,255,.7)'; for (let x = 16; x < w - 60; x += 56) g.fillRect(x, top + 40, 28, 40); }
    g.font = '900 30px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = glow ? '#b9b9b9' : '#ffe6a8'; g.fillText(o.name, w / 2, top + 15);
    lit(40, top + 96, 296, h - top - 118, true);
    if (!glow) { g.fillStyle = '#3a2416'; g.fillRect(382, top + 86, 92, h - top - 86); }
    g.fillStyle = glow ? '#ffffff' : o.lit; g.fillRect(396, top + 100, 64, 66);
  } else for (let row = 0; row < o.floors; row++) for (let k = 0; k < 5; k++) lit(36 + k * 94, 34 + row * (h - 40) / o.floors, 56, (h - 40) / o.floors - 44, r() < 0.32);
});

const dim = (c, k) => (Math.round(((c >> 16) & 255) * k) << 16) | (Math.round(((c >> 8) & 255) * k) << 8) | Math.round((c & 255) * k);
export function buildStreet(map, season, east, weather) {
  const D0 = DRESS[season] || DRESS.summer, snow = season === 'winter', rain = weather === 'rain';
  STREET_LIGHT.faces.length = 0;
  /* a wet street is darker: the paving and the road drink the light */
  const D = rain ? { ...D0, walk: dim(D0.walk, 0.7), road: dim(D0.road, 0.72), grass: dim(D0.grass, 0.85) } : D0;
  const group = new THREE.Group();
  /* the same two materials the room's own pieces are made of */
  /* one batch a kind of surface, each drawn in its own grain; `B` is the wood and the plain things (a bench, a post) */
  const paint = night({ vertexColors: true }, 30, 'paintwork');
  const B = new Batch(), Rd = new Batch(), Wk = new Batch(), Gr = new Batch(), Rf = new Batch(), Sn = new Batch(), Pl = new Batch();
  /* a building: plain sides, and a thin lid in the roof's grain (or the snow's) */
  const built = (x0, x1, y0, y1, h0, h1, body, top) => { Pl.box(x0, x1, y0, y1, h0, h1 - 0.012, body); (snow ? Sn : Rf).box(x0, x1, y0, y1, h1 - 0.012, h1, top); };
  const X0 = -15, X1 = east + 9, door = map.door[0];
  const WALK = D.walk, ROAD = D.road, LINE = snow ? 0xaab2bc : 0xd8c26a, KERB = snow ? 0xdfe6ee : 0xa39d94, SNOW = 0xeef2f7;

  /* ---- the ground: it runs on well past what a drag can reach, so the world never ends in a void ---- */
  Rd.box(X0 - 30, X1 + 26, -46, 52, -0.3, -0.1, ROAD);
  Wk.box(X0 - 30, X1 + 26, -2.7, -0.22, -0.3, -0.03, WALK);                    // your sidewalk
  Pl.box(X0 - 30, X1 + 26, -2.82, -2.7, -0.3, -0.01, KERB);
  Wk.box(east + 0.05, east + 2.4, -0.22, 52, -0.3, -0.03, WALK);               // round the corner
  (snow ? Sn : Gr).box(east + 2.4, X1 + 26, -0.22, 52, -0.3, -0.04, D.grass);                 // green past the east wall: quiet, so the eye stays on the pub
  Wk.box(X0 - 30, X1 + 26, -11, -8.9, -0.3, -0.03, WALK);                      // the far sidewalk
  Pl.box(X0 - 30, X1 + 26, -8.9, -8.78, -0.3, -0.01, KERB);
  (snow ? Sn : Gr).box(X0 - 30, X1 + 26, -46, -11, -0.3, -0.04, D.grass);                     // the park across the road
  for (let x = X0 - 6; x < X1 + 8; x += 3) Pl.box(x, x + 1.4, -5.9, -5.75, -0.3, -0.08, LINE);
  for (let k = 0; k < 5; k++) Pl.box(door - 1.9 + k * 0.85, door - 1.45 + k * 0.85, -8.7, -3.0, -0.3, -0.08, snow ? 0xc9d1da : 0xe4e2da);   // the crossing to your door
  Rd.box(X0 - 30, -0.3, -0.22, 52, -0.3, -0.06, 0x26262b);                     // the lots next door and behind
  Rd.box(-0.3, east + 0.05, 14.35, 52, -0.3, -0.06, 0x26262b);

  /* ---- the neighbours: a roof and a body here; the faces you can see are painted brick, lit from inside ---- */
  const faces = (x0, x1, y0, y1, h, o) => {
    Pl.box(x0, x1, y0 + 0.05, y1, 0, h - 0.02, o.body);
    built(x0 - 0.12, x1 + 0.12, y0 - 0.12, y1 + 0.12, h, h + 0.22, 0x3a3a40, snow ? SNOW : D.roof);
    const mat = faceMat(face(o), o.shop ? [25, 0, 114, 384] : [17, 14, 94, 344 / o.floors], o.shop ? (o.floors > 1 ? 140 : 0) : 999); STREET_LIGHT.faces.push(mat);
    const f = new THREE.Mesh(new THREE.PlaneGeometry((x1 - x0) / K, h), mat); f.position.set(W((x0 + x1) / 2), h / 2, Zof(y0) + 0.02); group.add(f);
    /* the side that faces the camera: plain brick in the same wash */
    const so = { ...o, shop: false, floors: 0, seed: o.seed + 3 };
    const sideMat = faceMat(face(so), [0, 0, 512, 384], 999); STREET_LIGHT.faces.push(sideMat);
    const side = new THREE.Mesh(new THREE.PlaneGeometry((y1 - y0) / K, h), sideMat);
    side.rotation.y = Math.PI / 2; side.position.set(W(x1) + 0.02, h / 2, Zof((y0 + y1) / 2)); group.add(side);
  };
  faces(-7.0, -0.45, -0.2, 7, 3.9, { shop: 1, floors: 1, name: 'SLICE HOUSE', wash: '#d9a79a', awn: '#b3261e', lit: '#f6c56a', body: 0x5a3026, seed: 31 });
  faces(-13.6, -7.2, -0.2, 7.5, 5.4, { shop: 1, floors: 2, name: 'PAGE TURNER BOOKS', wash: '#cfc4ae', awn: '#2f5d62', lit: '#f2d79a', body: 0x6b6152, seed: 47 });
  const mid = Math.round(east * 0.55);
  faces(-0.3, mid, 14.5, 19, 4.6, { floors: 2, wash: '#b9a9a2', lit: '#f1c06a', body: 0x4a3f3a, seed: 11 });
  faces(mid + 0.2, east, 14.5, 18.5, 3.8, { floors: 1, wash: '#c9b9a8', lit: '#f1c06a', body: 0x51463f, seed: 29 });
  /* further off: dark blocks with a few lit windows, so the sky line is a town and not a void */
  const win = new Batch();
  { const r = rnd(73);
    const block = (x0, x1, y0, y1, h) => {
      built(x0, x1, y0, y1, 0, h, 0x5d5661, snow ? 0xb9c2cd : 0x46424a);
      for (let fl = 0; fl < Math.floor(h / 1.5); fl++) {
        for (let x = x0 + 0.6; x < x1 - 0.8; x += 1.5) if (r() < 0.3) win.box(x, x + 0.7, y0 - 0.03, y0, 0.6 + fl * 1.5, 1.4 + fl * 1.5, 0xe9b866);
        for (let y = y0 + 0.6; y < y1 - 0.8; y += 1.5) if (r() < 0.3) win.box(x1, x1 + 0.03, y, y + 0.7, 0.6 + fl * 1.5, 1.4 + fl * 1.5, 0xe9b866);
      }
    };
    for (let x = X0 - 22; x < east; x += 7.5) block(x, x + 6.6, 22 + r() * 2, 31, 5 + r() * 4);          // behind the flats
    for (let y = -0.2; y < 30; y += 8) block(X0 - 10 - r() * 2, X0 - 1.2, y, y + 7, 4.5 + r() * 4);      // past the shops
    for (let x = X0 - 22; x < X0 - 2; x += 7.5) block(x, x + 6.6, 9 + r() * 2, 20, 5 + r() * 3);
  }
  if (win.p.length) {
    const wm = win.mesh(new THREE.MeshBasicMaterial({ vertexColors: true })), n = win.p.length / 3, id = new Float32Array(n);
    for (let i = 0; i < n; i++) { const h = Math.sin(Math.floor(i / 30) * 12.9898 + 4.1) * 43758.5453; id[i] = h - Math.floor(h); }   // a window is one box, 30 corners
    wm.geometry.setAttribute('aWin', new THREE.BufferAttribute(id, 1));
    wm.material.onBeforeCompile = (sh) => {
      sh.uniforms.uWindows = STREET_LIGHT.windows;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aWin;\nvarying float vWin;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWin = aWin;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uWindows;\nvarying float vWin;')
        .replace('#include <color_fragment>', `#include <color_fragment>\nif (uWindows < 1.0) diffuseColor.rgb = ${windowsOn('vWin')};`);
    };
    wm.material.customProgramCacheKey = () => 'win'; group.add(wm);
  }

  /* ---- street furniture: lamp posts, a parked cab, a bench, a bin ---- */
  const lamps = [[-10.5, -2.35], [-3.2, -2.35], [-7, -9.3], [3.5, -9.3], [east + 3, -9.3]];   // none in front of the room: nothing tall stands between you and the bar
  for (const [x, y] of lamps) { Pl.cyl(x, y, 0.06, 0, 3.3, 0x15161a, 6); Pl.box(x - 0.22, x + 0.22, y - 0.1, y + 0.1, 3.3, 3.42, 0x15161a); }
  B.box(-5.6, -3.9, -1.0, -0.6, 0.38, 0.46, 0x7a4f2c); B.box(-5.6, -3.9, -0.66, -0.6, 0.46, 0.85, 0x7a4f2c);   // a bench outside the pizza place
  for (const x of [-5.5, -4.0]) Pl.box(x, x + 0.08, -1.0, -0.6, 0, 0.38, 0x1c1c1c);
  Pl.cyl(-8.2, -2.2, 0.24, 0, 0.8, 0x2f5a44, 8);

  /* ---- what the season leaves on the ground ---- */
  if (D.bits) { const r = rnd(season.length * 97); for (let i = 0; i < 110; i++) { const x = X0 + r() * (X1 - X0), y = r() < 0.7 ? -2.6 + r() * 2.3 : -11 + r() * 2; Pl.box(x, x + 0.12, y, y + 0.09, -0.3, -0.015, D.bits); } }
  if (snow) { const r = rnd(41); for (let i = 0; i < 30; i++) { const x = X0 + r() * (X1 - X0), y = -2.75 - r() * 0.5, s = 0.3 + r() * 0.5; Sn.box(x, x + s * 1.6, y, y + s, -0.3, 0.06 + r() * 0.1, SNOW); } }
  for (const [bt, kind, size] of [[B, null, 14], [Rd, 'asphalt', 10], [Wk, 'paving', 10], [Gr, 'grass', 10], [Rf, 'roof', 8], [Sn, 'snow', 10], [Pl, 'plain', 14]]) if (bt.p.length) group.add(bt.mesh(night({ vertexColors: true }, size, kind)));

  /* ---- cars, in the bar top's lacquer: a cab at the kerb and two passing ---- */
  const lights = glowing();   // the room's own lit surface, so the two share one shader (a car has no place on the sheet, and no place is its white edge)
  /* A CAR, with enough in it to be looked at from the street: a body with a bonnet and a boot a step lower than the
     waist, a cabin on pillars with glass all round, round wheels with hubs under arches, bumpers, a grille, door lines,
     mirrors and handles. A cab adds its checker band and roof light. Built around the room's own origin (4, 7), so the
     mesh's position is the car's. It drives toward +x. */
  const wheel = (C, x, y0, y1, r, col, hub) => {
    const n = 10, X = W(C.px(x)), Z0 = Zof(C.py(y0)), Z1 = Zof(C.py(y1));
    for (let i = 0; i < n; i++) {
      const a0 = i / n * Math.PI * 2, a1 = (i + 1) / n * Math.PI * 2, p = (a, z) => [X + Math.cos(a) * r, r + Math.sin(a) * r, z];
      C.quad(p(a0, Z0), p(a1, Z0), p(a1, Z1), p(a0, Z1), col);
      for (const z of [Z0, Z1]) { C.tri([X, r, z], p(a0, z), p(a1, z), col); C.tri([X, r, z], p(a1, z), p(a0, z), col); const q = (a) => [X + Math.cos(a) * r * 0.5, r + Math.sin(a) * r * 0.5, z + (z === Z0 ? 0.004 : -0.004) * Math.sign(Z0 - Z1)]; C.tri([X, r, q(0)[2]], q(a0), q(a1), hub); C.tri([X, r, q(0)[2]], q(a1), q(a0), hub); }
    }
  };
  const shadeOf = (c, k) => dim(c, k);
  const car = (color, roofLamp) => {
    const C = new Batch(), L = new Batch(), G = C, dark = shadeOf(color, 0.72), GL = 0x1c2a3c;   // the glass is in the body's batch: one draw call a car, and one for its lights
    const y0 = 6.18, y1 = 7.82;
    C.box(2.0, 6.0, y0, y1, 0.3, 0.62, dark);                                   // the sill, a shade darker
    C.box(2.0, 6.0, y0, y1, 0.62, 0.9, color);                                  // the waist
    C.box(2.05, 3.0, y0 + 0.04, y1 - 0.04, 0.9, 0.96, color);                   // the boot lid
    C.box(4.95, 5.95, y0 + 0.04, y1 - 0.04, 0.9, 0.95, color);                  // the bonnet
    /* the cabin: a roof on four pillars, glass between them */
    C.box(3.05, 4.9, y0 + 0.1, y1 - 0.1, 1.4, 1.47, snow ? SNOW : color);
    for (const [px, py] of [[3.05, y0 + 0.1], [3.05, y1 - 0.18], [4.82, y0 + 0.1], [4.82, y1 - 0.18], [3.92, y0 + 0.1], [3.92, y1 - 0.18]]) C.box(px, px + 0.08, py, py + 0.08, 0.9, 1.4, color);
    G.box(3.13, 3.92, y0 + 0.11, y0 + 0.14, 0.94, 1.38, GL); G.box(4.0, 4.82, y0 + 0.11, y0 + 0.14, 0.94, 1.38, GL);
    G.box(3.13, 3.92, y1 - 0.14, y1 - 0.11, 0.94, 1.38, GL); G.box(4.0, 4.82, y1 - 0.14, y1 - 0.11, 0.94, 1.38, GL);
    G.box(4.86, 4.89, y0 + 0.18, y1 - 0.18, 0.94, 1.38, GL); G.box(3.06, 3.09, y0 + 0.18, y1 - 0.18, 0.94, 1.38, GL);
    /* arches and wheels */
    for (const wx of [2.8, 5.2]) { for (const [a, b] of [[y0 - 0.02, y0 + 0.26], [y1 - 0.26, y1 + 0.02]]) wheel(C, wx, a, b, 0.33, 0x0d0d10, 0xb9bcc2); C.box(wx - 0.42, wx + 0.42, y0 - 0.012, y0, 0.56, 0.7, dark); C.box(wx - 0.42, wx + 0.42, y1, y1 + 0.012, 0.56, 0.7, dark); }
    /* bumpers, grille, number plates, door lines, handles, mirrors */
    C.box(1.9, 2.0, y0 + 0.02, y1 - 0.02, 0.3, 0.48, 0xb9bcc2); C.box(6.0, 6.1, y0 + 0.02, y1 - 0.02, 0.3, 0.48, 0xb9bcc2);
    C.box(6.0, 6.03, y0 + 0.5, y1 - 0.5, 0.52, 0.8, 0x15171c); for (let k = 0; k < 4; k++) C.box(6.03, 6.04, y0 + 0.52, y1 - 0.52, 0.55 + k * 0.065, 0.575 + k * 0.065, 0xb9bcc2);
    C.box(1.985, 2.0, 6.78, 7.22, 0.5, 0.62, 0xf2f2e8); C.box(6.03, 6.045, 6.78, 7.22, 0.34, 0.44, 0xf2f2e8);
    for (const dy of [y0 - 0.006, y1 + 0.001]) { for (const lx of [3.08, 3.95, 4.86]) C.box(lx, lx + 0.02, dy, dy + 0.005, 0.36, 0.9, dark); for (const hx of [3.3, 4.2]) C.box(hx, hx + 0.14, dy - 0.01, dy + 0.012, 0.78, 0.81, 0xcfd2d8); }
    C.box(4.78, 4.9, y0 - 0.12, y0, 0.92, 1.0, dark); C.box(4.78, 4.9, y1, y1 + 0.12, 0.92, 1.0, dark);
    if (roofLamp) { for (const dy of [y0 - 0.008, y1 + 0.002]) for (let k = 0; k < 16; k++) C.box(2.1 + k * 0.24, 2.22 + k * 0.24, dy, dy + 0.006, k % 2 ? 0.66 : 0.72, k % 2 ? 0.72 : 0.78, 0x15171c); L.box(3.75, 4.25, 6.88, 7.12, 1.47, 1.6, 0xfff2c0); }
    L.box(6.03, 6.05, y0 + 0.1, y0 + 0.42, 0.56, 0.74, 0xfff2c0); L.box(6.03, 6.05, y1 - 0.42, y1 - 0.1, 0.56, 0.74, 0xfff2c0);
    L.box(1.98, 2.0, y0 + 0.1, y0 + 0.4, 0.58, 0.74, 0xff3a3a); L.box(1.98, 2.0, y1 - 0.4, y1 - 0.1, 0.58, 0.74, 0xff3a3a);
    const m = C.mesh(paint); m.add(L.mesh(lights)); group.add(m); return m;
  };
  const cab = car(0xe9b520, true); cab.position.set(W(Math.min(door + 3.4, east - 0.4)), 0, Zof(-3.75));
  const span = X1 - X0 + 22;
  const cars = [{ m: car(0x2f6fd0), lane: -4.9, v: 5.2, at: 3 }, { m: car(0xb8383a), lane: -7.4, v: -4.4, at: 17 }];

  /* ---- trees: instanced trunks and blobs of leaves in the pixel material, dressed for the season ---- */
  const spots = [[-12.2, -2.1, 1], [-5.0, -2.1, 1], [east + 6, 3, 1.1], [east + 7, 9.5, 1.3], [east + 5.6, 15, 1.2]];
  { const r = rnd(7); for (let x = X0 - 6; x < X1 + 6; x += 2.6 + r() * 1.6) spots.push([x, -12.2 - r() * 3.6, 1.2 + r() * 0.6]); }
  const trunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.09, 0.14, 1, 6), night({ color: 0x5a3d28 }, 14, 'plain'), spots.length);
  const blobs = snow ? [[0, 1.95, 0, 0.42], [0.32, 1.7, 0.1, 0.26], [-0.28, 1.62, -0.1, 0.22]] : [[0, 2.15, 0, 0.9], [0.52, 1.85, 0.2, 0.62], [-0.48, 1.8, -0.2, 0.58], [0.1, 2.7, -0.1, 0.52]];
  const leaves = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), night({}, 9, 'leaf'), spots.length * blobs.length);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3(), col = new THREE.Color();
  spots.forEach(([x, y, s], i) => {
    m4.compose(v.set(W(x), 0.8 * s, Zof(y)), q, sc.set(s, 1.6 * s, s)); trunks.setMatrixAt(i, m4);
    blobs.forEach(([dx, dy, dz, rr], k) => {
      m4.compose(v.set(W(x) + dx * s, dy * s, Zof(y) + dz * s), q, sc.setScalar(rr * s)); leaves.setMatrixAt(i * blobs.length + k, m4);
      leaves.setColorAt(i * blobs.length + k, col.set(D.leaf[(i + k) % D.leaf.length]));
    });
  });
  group.add(trunks, leaves);

  /* ---- the lamps: a glow on every head, and a warm pool painted on the pavement under five of them (`POOLS`) ---- */
  const lp = []; for (const [x, y] of lamps) lp.push(W(x), 3.3, Zof(y));
  const heads = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(lp, 3)),
    new THREE.PointsMaterial({ map: glowTex, color: 0xffd9a0, size: 3.4, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false }));
  group.add(heads); const real = [];
  /* two real lamps, as the street has had since it was built: they light the people walking by, who are not painted */
  for (const [x, y] of [[-6.5, -1.6], [door + 2.5, -1.5]]) { const L = new THREE.PointLight(0xffcf90, 60, 13, 1.3); L.position.set(W(x), 3.1, Zof(y)); group.add(L); real.push(L); }
  POOLS.length = 0;
  for (const [x, y, r] of [[-10.5, -2.2, 6.5], [-3.6, -1.8, 6.5], [door + 2.5, -1.7, 6], [1, -9.2, 6.5], [east + 3, -9.2, 6]]) POOLS.push(new THREE.Vector3(x - 4, 7 - y, r));
  /* RAIN: short streaks falling over the street and the green, never inside the pub's own walls */
  let drops = null;
  if (rain) {
    const r = rnd(9), n = 520, a = new Float32Array(n * 6);
    for (let i = 0; i < n; i++) {
      let x = 0, y = 0;
      do { x = X0 + r() * (X1 - X0); y = -17 + r() * 40; } while (x > -1.2 && x < east + 1.2 && y > -0.4 && y < 16);
      const h = r() * 8, o = i * 6;
      a[o] = W(x); a[o + 1] = h; a[o + 2] = Zof(y); a[o + 3] = W(x) + 0.05; a[o + 4] = h + 0.42; a[o + 5] = Zof(y);
    }
    drops = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(a, 3)), new THREE.LineBasicMaterial({ color: 0xc4d2ee, transparent: true, opacity: 0.6, depthWrite: false }));
    drops.frustumCulled = false; group.add(drops);
  }
  let flakes = null;
  if (weather === 'snow') {
    const r = rnd(5), n = 420, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { a[i * 3] = W(X0 + r() * (X1 - X0)); a[i * 3 + 1] = r() * 9; a[i * 3 + 2] = Zof(-17 + r() * 40); }
    flakes = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(a, 3)), new THREE.PointsMaterial({ color: 0xffffff, size: 0.13, transparent: true, opacity: 0.85, depthWrite: false }));
    group.add(flakes);
  }

  /* ---- people on the sidewalks: the renderer draws them with the same rig as everyone else ---- */
  const walkers = [
    { x: -9, y: -1.25, v: 1.15, look: 11 }, { x: 2, y: -1.8, v: -1.0, look: 23 },
    { x: east - 2, y: -1.5, v: 1.25, look: 37 }, { x: -3, y: -9.9, v: -1.1, look: 53 },
  ];
  const wspan = X1 - X0;
  let lastT = 0;
  function update(time) {
    for (const c of cars) { const x = X0 - 11 + (((time * c.v + c.at) % span) + span) % span; c.m.position.set(W(x), 0, Zof(c.lane)); c.m.rotation.y = c.v < 0 ? Math.PI : 0; }
    for (const w of walkers) w.at = X0 + (((w.x - X0 + time * w.v) % wspan) + wspan) % wspan;
    if (drops) { const a = drops.geometry.attributes.position, d = Math.min(0.1, Math.max(0, time - lastT)) * 11; for (let i = 0; i < a.count; i += 2) { let y = a.getY(i) - d * (1 + (i % 6) * 0.04); if (y < 0) y += 8; a.setY(i, y); a.setY(i + 1, y + 0.42); } a.needsUpdate = true; }
    lastT = time;
    if (flakes) { const a = flakes.geometry.attributes.position; for (let i = 0; i < a.count; i++) { let y = a.getY(i) - 0.02 - (i % 5) * 0.004; if (y < 0) y += 9; a.setY(i, y); } a.needsUpdate = true; }
  }
  update(0);
  /* a new season or a bigger pub builds the street again: what this one made is let go */
  const dispose = () => group.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) { for (const k of ['map', 'emissiveMap']) if (o.material[k] && o.material[k] !== glowTex && !o.material[k].userData.sheet) o.material[k].dispose(); o.material.dispose(); } });
  /* the street lamps come up as it gets dark: 1 is full on */
  const lampsAt = (k) => { heads.material.opacity = 0.8 * k; for (const L of real) L.intensity = 60 * k; };
  /* what stands out here and would throw a shadow, for `sunlight.js`: the trees, and the cars where they are now */
  const trees = spots.map(([x, y, s]) => [x, y, s]), autos = () => [[cab.position.x, cab.position.z], ...cars.map(c => [c.m.position.x, c.m.position.z])].map(([x, z]) => [x * K + 4, 7 - z * K]);
  return { group, update, lampsAt, trees, autos, walkers, season, weather: weather || 'clear', dispose };
}
