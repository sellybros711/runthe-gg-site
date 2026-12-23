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
import { W, Zof, K, Prop, PLAIN, canvasTex, glowTex, paintWall, glowing } from './room.js?v=72';
import { pixelSurface } from './look.js?v=6';
import { sheet } from './art.js?v=21';
import { STONE } from './props.js?v=28';
import { bench, litter, hydrant, letterBox, bicycle, lampPost, lanternPanes, awning, swan, leaves, car as carModel, crate } from './outdoors.js?v=15';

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

/* A FRONT, painted the way the pub's walls are: its bricks, washed with the building's own colour, then its windows and its
   name. The awning, the sign's frame, the door's and the sills stand out from it as shapes (`shopfront`). A window is a
   sash in a pale frame under a stone lintel, with curtains, a lamp or a plant in it. A shop's window shows its shop. */
const face = (o) => canvasTex(512, 384, (g, w, h) => {
  const box = (x, y, a, b, c) => { g.fillStyle = c; g.fillRect(x, y, a, b); };
  const r = rnd(o.seed);
  const pane = (x, y, a, b, on) => {
    box(x - 6, y - 12, a + 12, 10, '#5d5650'); box(x - 5, y - 4, a + 10, b + 8, '#b8ab98'); box(x, y, a, b, on ? o.lit : '#1c2029');
    if (on) { const c = ['#8a3a30', '#3a6a6c', '#6a5a30', '#5a4470'][r() * 4 | 0], cw = a * (0.16 + r() * 0.14); box(x, y, cw, b, c); box(x + a - cw, y, cw, b, c); if (r() < 0.5) { box(x + a * 0.4, y + b * 0.62, 12, b * 0.38, '#3a2416'); box(x + a * 0.4 - 6, y + b * 0.45, 24, b * 0.2, '#7a4a2a'); } else { box(x + a * 0.42, y + b * 0.76, 14, b * 0.24, '#7a3a22'); box(x + a * 0.36, y + b * 0.52, 26, b * 0.26, '#2f5a34'); } }
    else { box(x, y, a, b * 0.3, '#2a3040'); box(x + a * 0.55, y + 4, 6, b * 0.5, '#343c50'); }
    box(x + a / 2 - 2, y, 4, b, '#a89c8a'); box(x, y + b / 2 - 2, a, 5, '#a89c8a'); box(x - 8, y + b + 4, a + 16, 8, '#6a625a'); box(x - 8, y + b + 12, a + 16, 3, '#2a1c18');
  };
  paintWall(g, w, h, 'brick', o.seed); g.globalCompositeOperation = 'multiply'; box(0, 0, w, h, o.wash); box(0, 0, w, h, DUSK); g.globalCompositeOperation = 'source-over';
  if (o.shop) {
    const top = shopTop(o), y = top + 96, b = h - top - 118;
    if (o.floors > 1) for (let k = 0; k < 4; k++) pane(46 + k * 114, 30, 72, 84, r() < 0.5);
    box(0, top + 40, w, h - top - 40, o.paint); box(16, top + 44, w - 32, 6, 'rgba(255,255,255,.14)');
    box(70, top - 8, 372, 44, '#17120f'); g.font = '900 30px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#ffe6a8'; g.fillText(o.name, w / 2, top + 15);
    box(40, y, 296, b, o.lit); g.save(); g.beginPath(); g.rect(40, y, 296, b); g.clip(); g.translate(40, y); o.show(box, g, 296, b, r); g.restore();
    /* the riser under the glass and the door with its own light */
    for (let k = 0; k < 4; k++) { box(44 + k * 74, h - 20, 66, 16, 'rgba(0,0,0,.28)'); box(48 + k * 74, h - 17, 58, 10, 'rgba(255,255,255,.1)'); }
    box(382, top + 86, 92, h - top - 86, '#3a2416'); box(390, top + 94, 76, h - top - 100, '#5a3420'); box(396, top + 100, 64, 74, o.lit); box(402, top + 190, 52, h - top - 206, '#442818'); box(406, top + 194, 44, h - top - 214, '#6a4028');
    box(410, top + 122, 36, 18, '#f4ead0'); box(415, top + 129, 26, 4, '#b03a2a'); box(454, top + 178, 6, 14, '#ffd070');
  } else for (let row = 0; row < o.floors; row++) for (let k = 0; k < 5; k++) pane(36 + k * 94, 34 + row * (h - 40) / o.floors, 56, (h - 40) / o.floors - 44, r() < 0.32);
});
const shopTop = (o) => o.floors > 1 ? 150 : 56;
/* what is in their windows. The slice house: pies on stands, a menu, lamps, the cook in a white hat. The book shop: shelves
   to the ceiling, a table of new ones, a reader's chair and the cat */
const PIZZA = (box, g, w, h, r) => {
  box(0, h * 0.7, w, h * 0.3, '#8a2a20'); box(0, h * 0.7, w, 6, '#f4ead0'); for (let x = 0; x < w; x += 24) box(x, h * 0.76, 12, 12, '#f4ead0');
  box(18, 14, 92, 46, '#22302a'); for (let k = 0; k < 4; k++) { box(26, 22 + k * 9, 36 + (k * 17) % 24, 4, '#f4ead0'); box(92, 22 + k * 9, 10, 4, '#ffd070'); }
  for (const x of [140, 200, 260]) { box(x, 0, 3, 26, '#2a1c14'); box(x - 13, 26, 29, 10, '#b3261e'); box(x - 6, 36, 15, 6, '#fff6d8'); }
  /* the cook, in blue so he shows on a lit wall: a tall hat, a red scarf, a disc of dough turning on one hand */
  box(200, h * 0.38, 42, h * 0.32, '#4a6a8a'); box(208, h * 0.46, 26, h * 0.26, '#e8e0d0'); box(210, h * 0.35, 22, 7, '#b3261e'); box(190, h * 0.4, 10, 26, '#4a6a8a'); box(190, h * 0.4 + 26, 10, 12, '#c88a62'); box(242, h * 0.32, 10, 24, '#4a6a8a'); box(243, h * 0.24, 9, 14, '#c88a62'); box(232, h * 0.2, 34, 6, '#d8a860'); box(238, h * 0.2 - 4, 22, 4, '#e8c080');
  box(208, h * 0.2, 26, 28, '#c88a62'); box(206, h * 0.17, 30, 8, '#5a3420'); box(204, h * 0.13, 34, 9, '#9fb0c0'); box(200, h * 0.04, 42, 20, '#c2d0dc'); box(213, h * 0.26, 4, 5, '#2a1c14'); box(225, h * 0.26, 4, 5, '#2a1c14'); box(212, h * 0.31, 18, 4, '#5a3420');
  for (const [x, y] of [[62, h * 0.62], [140, h * 0.64], [272, h * 0.62]]) { g.fillStyle = '#c98a3a'; g.beginPath(); g.ellipse(x, y, 32, 12, 0, 0, 7); g.fill(); g.fillStyle = '#e8b040'; g.beginPath(); g.ellipse(x, y - 1, 26, 9, 0, 0, 7); g.fill(); for (let k = 0; k < 5; k++) box(x - 18 + k * 8, y - 4 + (k % 2) * 5, 6, 4, '#b8301e'); box(x - 3, y + 11, 6, h * 0.7 - y - 10, '#9aa0a8'); }
};
const BOOKS = (box, g, w, h, r) => {
  const C = ['#8a2f2a', '#2f5d62', '#c9a24a', '#4a3a6a', '#3f6b3a', '#d8cdb0', '#a85a2a', '#24406a'];
  box(0, 0, w, h, '#6a4426'); for (let k = 0; k < 4; k++) { const y = 6 + k * h * 0.2; box(6, y, w - 12, h * 0.17, '#e8c078'); for (let x = 10; x < w - 16;) { const a = 5 + r() * 7 | 0, b = h * (0.1 + r() * 0.06); box(x, y + h * 0.17 - b, a, b, C[r() * 8 | 0]); x += a + (r() < 0.12 ? 14 : 1); } box(6, y + h * 0.17, w - 12, 4, '#4a2c16'); }
  box(0, h * 0.82, w, h * 0.18, '#3a2416'); for (let i = 0; i < 7; i++) for (let k = 0; k < 1 + (i * 5) % 4; k++) box(20 + i * 30, h * 0.82 - 7 - k * 7, 24, 6, C[(i * 3 + k) % 8]);
  box(236, h * 0.5, 46, h * 0.36, '#7a2f38'); box(230, h * 0.66, 58, h * 0.18, '#93404a'); box(246, h * 0.6, 22, 12, '#1c1512'); box(262, h * 0.54, 11, 11, '#1c1512'); box(262, h * 0.51, 4, 5, '#1c1512'); box(269, h * 0.51, 4, 5, '#1c1512');
  for (const x of [80, 170]) { box(x, 0, 3, 18, '#2a1c14'); box(x - 10, 18, 23, 18, '#fff6d8'); }
};

const dim = (c, k) => (Math.round(((c >> 16) & 255) * k) << 16) | (Math.round(((c >> 8) & 255) * k) << 8) | Math.round((c & 255) * k);
export function buildStreet(map, season, east, weather) {
  const D0 = DRESS[season] || DRESS.summer, snow = season === 'winter', rain = weather === 'rain';
  STREET_LIGHT.faces.length = 0;
  /* a wet street is darker: the paving and the road drink the light */
  const D = rain ? { ...D0, walk: dim(D0.walk, 0.7), road: dim(D0.road, 0.72), grass: dim(D0.grass, 0.85) } : D0;
  const group = new THREE.Group();
  /* the same two materials the room's own pieces are made of */
  /* one batch a kind of surface, each drawn in its own grain */
  /* `Pl` is everything that is made and not laid (posts, benches, boxes, signs). It reads the painted sheet, and what each
     thing is made of comes with its colour, as in the room (`props.js`). The cars' paint does too, for the taxi's sign. */
  const art = sheet(canvasTex), paint = night({ vertexColors: true, map: art }, 30, 'paintwork');
  const Rd = new Prop(300), Wk = new Prop(200), Gr = new Prop(600), Rf = new Prop(200), Sn = new Prop(300), Pl = new Prop(5000), win = new Prop(600), winId = []; Pl.as(PLAIN);
  /* a flat patch on the ground, in the room's metres: a line, a leaf, a cover */
  const flat = (p, x0, x1, y0, y1, h, col) => p.go().lay(W(x0), W(x1), Zof(y1), Zof(y0), h, col);
  /* a lit pane, four corners. `id` is when it comes on, 0 to 1 */
  const pane = (q, col, id) => { win.quad(...q, col); for (let i = 0; i < 6; i++) winId.push(id); };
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
  for (let x = X0 - 6; x < X1 + 8; x += 3) flat(Pl, x, x + 1.4, -5.9, -5.75, -0.085, LINE);
  for (let k = 0; k < 5; k++) flat(Pl, door - 1.9 + k * 0.85, door - 1.45 + k * 0.85, -8.7, -3.0, -0.085, snow ? 0xc9d1da : 0xe4e2da);   // the crossing to your door
  Rd.box(X0 - 30, -0.3, -0.22, 52, -0.3, -0.06, 0x26262b);                     // the lots next door and behind
  Rd.box(-0.3, east + 0.05, 14.35, 52, -0.3, -0.06, 0x26262b);

  /* the road is used: darker where the wheels run, covers, drains at the kerb, a stop line each side of the crossing */
  for (const y of [-4.15, -5.35, -6.6, -7.8]) flat(Rd, X0 - 30, X1 + 26, y - 0.22, y + 0.22, -0.097, dim(ROAD, 0.86));
  for (const x of [door - 2.3, door + 2.75]) flat(Pl, x, x + 0.22, x < door ? -5.6 : -8.6, x < door ? -3.1 : -6.0, -0.085, snow ? 0xc9d1da : 0xe4e2da);
  for (const [x, y] of [[-3.5, -5.0], [east - 1, -7.1], [2, -6.9], [-11, -4.6]]) { Pl.go(x, y, 0, -0.1).disc(0, 0.006, 0, 0.34, 0x3a3c42, null, 8).ring(0, 0.01, 0, 0.25, 0.29, 0x55585f, 8); for (const k of [-0.1, 0, 0.1]) Pl.lay(-0.18, 0.18, k - 0.015, k + 0.015, 0.011, 0x55585f); }
  for (const x of [-9, 0.8, east - 2]) { Pl.go(x, -2.95, 0, -0.1).lay(-0.4, 0.4, -0.16, 0.16, 0.006, 0x17181b); for (let k = -3; k <= 3; k++) Pl.lay(k * 0.11 - 0.02, k * 0.11 + 0.02, -0.14, 0.14, 0.01, 0x4a4d54); }
  for (let x = X0; x < X1; x += 1.6) { Pl.go(x, -2.76, 0, -0.005).lay(-0.012, 0.012, -0.075, 0.075, 0.001, dim(KERB, 0.62)); }
  Pl.go();

  /* ---- the neighbours: a roof and a body here; the faces you can see are painted brick, lit from inside ---- */
  /* THE SHOP'S FRONT, standing out from its painting: pilasters, a cornice, the sign in its frame under two lamps, an awning,
     the window's bars, the door's frame and step. `at` turns a spot in the painting into one on the wall */
  const shopfront = (x, y, hw, h, o) => {
    const u = (px) => -hw + px / 512 * hw * 2, v = (py) => h * (1 - py / 384), top = shopTop(o), t = o.trim, F = (px0, px1, py0, py1, d, col, e) => Pl.bx(u(px0), u(px1), v(py1), v(py0), 0, d, col, { r: 0, off: 'back', ...e });
    Pl.go(x, y).as(PLAIN); Pl.push(0, 0, 0.025);
    F(0, 512, 4, 14, 0.2, t); F(0, 512, 14, 20, 0.12, dim(t, 0.75)); for (const [a, b] of [[0, 18], [342, 372], [488, 512]]) { F(a, b, top + 42, 384, 0.1, o.trim); F(a - 2, b + 2, 366, 384, 0.13, dim(t, 0.7)); }
    const m = [(u(70) + u(442)) / 2, (v(top - 8) + v(top + 36)) / 2, (u(442) - u(70)) / 2, (v(top - 8) - v(top + 36)) / 2]; Pl.mould(m[0], m[1], [[m[2] + 0.07, m[3] + 0.06, 0], [m[2] + 0.07, m[3] + 0.06, 0.09], [m[2] + 0.03, m[3] + 0.02, 0.1], [m[2], m[3], 0.0]], 0xc99a4a);
    for (const k of [150, 362]) { Pl.push(u(k), v(top - 10), 0.02); swan(Pl, 0.42); Pl.pop(); Pl.as(PLAIN); const X = W(x) + u(k), Y = v(top - 10) + 0.035, Z = Zof(y) + 0.465, q = 0.07; pane([[X - q, Y, Z + q], [X + q, Y, Z + q], [X + q, Y + 0.02, Z - q], [X - q, Y + 0.02, Z - q]], 0xfff0c4, 0.1); }
    awning(Pl, u(8), u(504), v(top + 40), 0.95, 0.42, o.awn, 0xf0e8d8);
    /* the window: a sill you could sit on, two bars, a rail across the top lights */
    F(30, 346, 362, 370, 0.16, t, { r: 0.015 }); for (const k of [40, 138, 236, 332]) F(k - 3, k + 3, top + 94, 362, 0.05, t, { r: 0 }); F(36, 340, top + 90, top + 97, 0.06, t, { r: 0 }); F(36, 340, top + 128, top + 132, 0.045, t, { r: 0 });
    F(374, 382, top + 80, 384, 0.09, t, { r: 0 }); F(474, 482, top + 80, 384, 0.09, t, { r: 0 }); F(374, 482, top + 74, top + 86, 0.11, t); Pl.bx(u(376), u(480), 0, 0.07, 0, 0.32, 0x8a847c, { r: 0.015, off: 'back' }); Pl.ball(u(458), v(top + 206), 0.05, 0.035, 0xe8c24a, 6, 3);
    if (o.floors > 1) for (let k = 0; k < 4; k++) F(38 + k * 114, 126 + k * 114, 118, 125, 0.12, 0xa89c8a);
    Pl.rod([u(507), 0, 0.12], [u(507), v(24), 0.12], 0.04, 0x33363c, 5);
    Pl.pop(); Pl.go();
  };
  /* ON THE ROOFS, which is most of what you see of a neighbour: a parapet with its coping, a chimney, a cooler, vents, a
     hatch with a light under it, a tank on legs on the tall ones */
  const roofKit = (x0, x1, y0, y1, h, seed) => {
    const r = rnd(seed * 13), a = (x1 - x0) / 2 / K, b = (y1 - y0) / 2 / K, C = snow ? SNOW : 0x8b8478, D2 = 0x5e5852; Pl.go((x0 + x1) / 2, (y0 + y1) / 2, 0, h).as(PLAIN);
    for (const [p, q, s, t] of [[-a - 0.12, a + 0.12, b, b + 0.14], [a - 0.02, a + 0.12, -b, b], [-a - 0.12, -a + 0.02, -b, b], [-a, a, -b - 0.14, -b]]) { Pl.bx(p, q, 0, 0.26, s, t, D2, { r: 0, off: 'back' }); Pl.bx(p - 0.03, q + 0.03, 0.26, 0.32, s - 0.03, t + 0.03, C, { r: 0 }); }
    const put = (fx, fz) => Pl.push(a * fx, 0, b * fz, 0, 0, 0);
    put(-0.55, -0.45); Pl.bx(-0.42, 0.42, 0, 1.0, -0.28, 0.28, 0x7a4034, { r: 0, off: 'back' }); Pl.bx(-0.48, 0.48, 1.0, 1.1, -0.34, 0.34, C, { r: 0, off: 'back' }); for (const k of [-0.22, 0.12]) Pl.push(k, 1.1, 0).lathe([[0.11, 0], [0.09, 0.3], [0, 0.27, 0x17120f]], 6, 0xa6562f).pop(); Pl.pop();
    put(0.42, 0.1 + r() * 0.3); Pl.bx(-0.55, 0.55, 0.08, 0.72, -0.4, 0.4, 0x9aa0a6, { r: 0, off: 'back', top: snow ? SNOW : 0xaab0b6 }); if (!snow) Pl.disc(0, 0.724, 0, 0.3, 0x3a3e44, null, 9).ring(0, 0.728, 0, 0.27, 0.33, 0xc4cad0, 9); for (let k = 0; k < 4; k++) Pl.patch(-0.45, 0.45, 0.2 + k * 0.12, 0.24 + k * 0.12, 0.404, 0x5a6066); Pl.pop();
    put(-0.2 + r() * 0.3, 0.5); Pl.bx(-0.5, 0.5, 0, 0.2, -0.38, 0.38, D2, { r: 0, off: 'back' }); Pl.bx(-0.03, 0.03, 0.2, 0.25, -0.38, 0.38, C, { r: 0 }); { const m = Pl.m.elements, X = m[12], Z = m[14], Y = m[13] + 0.21; pane([[X - 0.45, Y, Z + 0.33], [X + 0.45, Y, Z + 0.33], [X + 0.45, Y, Z - 0.33], [X - 0.45, Y, Z - 0.33]], 0xf2c878, 0.3 + r() * 0.4); } Pl.pop();
    { put(0.75, -0.5); Pl.lathe([[0.075, 0], [0.07, 0.4], [0.15, 0.42], [0, 0.56]], 6, 0x7c8288).pop(); }
    Pl.go();
  };
  const faces = (x0, x1, y0, y1, h, o) => {
    Pl.box(x0, x1, y0 + 0.05, y1, 0, h - 0.02, o.body);
    built(x0 - 0.12, x1 + 0.12, y0 - 0.12, y1 + 0.12, h, h + 0.22, 0x3a3a40, snow ? SNOW : D.roof);
    if (o.shop) shopfront((x0 + x1) / 2, y0, (x1 - x0) / 2 / K, h, o); roofKit(x0, x1, y0, y1, h + 0.22, o.seed);
    const mat = faceMat(face(o), o.shop ? [25, 0, 114, 384] : [17, 14, 94, 344 / o.floors], o.shop ? (o.floors > 1 ? 140 : 0) : 999); STREET_LIGHT.faces.push(mat);
    const f = new THREE.Mesh(new THREE.PlaneGeometry((x1 - x0) / K, h), mat); f.position.set(W((x0 + x1) / 2), h / 2, Zof(y0) + 0.02); group.add(f);
    /* the side that faces the camera: plain brick in the same wash */
    const so = { ...o, shop: false, floors: 0, seed: o.seed + 3 };
    const sideMat = faceMat(face(so), [0, 0, 512, 384], 999); STREET_LIGHT.faces.push(sideMat);
    const side = new THREE.Mesh(new THREE.PlaneGeometry((y1 - y0) / K, h), sideMat);
    side.rotation.y = Math.PI / 2; side.position.set(W(x1) + 0.02, h / 2, Zof((y0 + y1) / 2)); group.add(side);
  };
  faces(-7.0, -0.45, -0.2, 7, 3.9, { shop: 1, floors: 1, name: 'SLICE HOUSE', show: PIZZA, wash: '#d9a79a', paint: '#4a2420', trim: 0x7a2c24, awn: 0xb8302a, lit: '#f6c56a', body: 0x5a3026, seed: 31 });
  faces(-13.6, -7.2, -0.2, 7.5, 5.4, { shop: 1, floors: 2, name: 'PAGE TURNER BOOKS', show: BOOKS, wash: '#cfc4ae', paint: '#1f3a3c', trim: 0x2f5d62, awn: 0x35686c, lit: '#f2d79a', body: 0x6b6152, seed: 47 });
  const mid = Math.round(east * 0.55);
  faces(-0.3, mid, 14.5, 19, 4.6, { floors: 2, wash: '#b9a9a2', lit: '#f1c06a', body: 0x4a3f3a, seed: 11 });
  faces(mid + 0.2, east, 14.5, 18.5, 3.8, { floors: 1, wash: '#c9b9a8', lit: '#f1c06a', body: 0x51463f, seed: 29 });
  /* further off: dark blocks with a few lit windows, so the sky line is a town and not a void */
  { const r = rnd(73); let nw = 0; const id = () => { const h = Math.sin(nw++ * 12.9898 + 4.1) * 43758.5453; return h - Math.floor(h); };
    const block = (x0, x1, y0, y1, h) => {
      built(x0, x1, y0, y1, 0, h, 0x5d5661, snow ? 0xb9c2cd : 0x46424a);
      Pl.go((x0 + x1) / 2, (y0 + y1) / 2, 0, h).bx(-1.6, -0.4, 0, 0.8, -0.6, 0.6, 0x4e4852, { r: 0, off: 'back', top: snow ? 0xb9c2cd : 0x3e3a42 }).bx(1.1, 1.9, 0, 0.5, 0.4, 1.1, 0x6a6470, { r: 0, off: 'back' }).go();
      for (let fl = 0; fl < Math.floor(h / 1.5); fl++) {
        for (let x = x0 + 0.6; x < x1 - 0.8; x += 1.5) { const on = r() < 0.3, X = W(x), Y = 0.6 + fl * 1.5, Z = Zof(y0) + 0.03; if (on) pane([[X, Y, Z], [X + 0.875, Y, Z], [X + 0.875, Y + 0.8, Z], [X, Y + 0.8, Z]], 0xe9b866, id()); }
        for (let y = y0 + 0.6; y < y1 - 0.8; y += 1.5) { const on = r() < 0.3, X = W(x1) + 0.03, Y = 0.6 + fl * 1.5, Z = Zof(y); if (on) pane([[X, Y, Z], [X, Y, Z - 0.875], [X, Y + 0.8, Z - 0.875], [X, Y + 0.8, Z]], 0xe9b866, id()); }
      }
    };
    for (let x = X0 - 22; x < east; x += 7.5) block(x, x + 6.6, 22 + r() * 2, 31, 5 + r() * 4);          // behind the flats
    for (let y = -0.2; y < 30; y += 8) block(X0 - 10 - r() * 2, X0 - 1.2, y, y + 7, 4.5 + r() * 4);      // past the shops
    for (let x = X0 - 22; x < X0 - 2; x += 7.5) block(x, x + 6.6, 9 + r() * 2, 20, 5 + r() * 3);
  }
  /* ---- street furniture: lamp posts, a parked cab, a bench, a bin ---- */
  const lamps = [[-10.5, -2.35], [-3.2, -2.35], [-7, -9.3], [3.5, -9.3], [east + 3, -9.3]];   // none in front of the room: nothing tall stands between you and the bar
  for (const [x, y] of lamps) { Pl.go(x, y); lampPost(Pl); for (const q of lanternPanes()) pane(q.map(([a, b, c]) => [a + W(x), b, c + Zof(y)]), 0xffe2a4, 0); }
  const put = (x, y, t, f, ...a) => { Pl.go(x, y, t); f(...a); Pl.go().as(PLAIN); };
  put(-4.75, -0.72, 0, bench, Pl, Pl, 1.9); put(-8.2, -2.3, 0, litter, Pl); put(1.2, -2.42, 0, hydrant, Pl); put(Math.min(east - 0.7, door + 6.2), -2.4, 0, letterBox, Pl); put(-11.9, -0.38, 0, bicycle, Pl);
  put(-6.3, -9.3, 0, bench, Pl, Pl, 1.6); put(east + 4.6, 1.3, -0.5, bench, Pl, Pl, 1.6); put(east + 3.2, 0.9, 0, litter, Pl, 0x3a4a5a);
  /* outside the slice house a board and empties by the wall, outside the book shop a cart of old ones, a tub by each door */
  Pl.go(-3.2, -1.0); for (const t of [0, Math.PI]) Pl.push(0, 0, 0, 0, t).push(0, 0.8, 0.02, -0.24).bx(-0.26, 0.26, -0.8, 0.02, -0.02, 0.012, 0x7a4a2a, { r: 0.01, tc: 0xffffff, t: { front: 'slice' } }).pop().pop();
  Pl.go(-6.6, -0.55); crate(Pl, 0x2f6fb0); Pl.push(0.06, 0.28, 0, 0, 0.12); crate(Pl, 0xb8383a, true); Pl.pop();
  Pl.go(-9.4, -0.62).bx(-0.62, 0.62, 0.42, 0.72, -0.3, 0.3, 0x3a6a5c, { r: 0.015, off: 'back top' }).push(0, 0.62, 0, 0.32).mat(-0.58, 0.58, -0.26, 0.26, 0.08, 'books').pop(); for (const x of [-0.46, 0.46]) Pl.push(x, 0.2, 0.24, Math.PI / 2).hoop(0, 0, 0, 0.18, 0.02, 0x2a2420, 8, 3).pop().rod([x, 0.2, 0.24], [x, 0.45, 0.2], 0.02, 0x2a2420, 4);
  for (const x of [-1.95, -8.55]) { Pl.go(x, -0.62).lathe([[0.15, 0], [0.22, 0.34], [0.24, 0.35], [0.24, 0.4], [0.2, 0.4]], 7, x > -5 ? 0xa6562f : 0x3d6f78); Pl.push(0, 0.36, 0); if (snow) Pl.lathe([[0.2, 0], [0.14, 0.12], [0, 0.17]], 8, SNOW); else leaves(Pl, 0.24, 0.42, 14, 3); Pl.pop(); }
  /* the green: a path in, a low hedge along the paving, beds of flowers. All of it below the knee, so nothing hides the pub */
  const LF = snow ? [0xd5dde6, 0xe6ecf3, 0xf4f7fb] : [dim(D.leaf[0], 0.62), D.leaf[1], D.leaf[2]], hedge = (x, y, t, L) => { Pl.go(x, y, t).as(STONE).bx(-L / 2, L / 2, 0, 0.44, -0.2, 0.2, snow ? 0xc9d3de : season === 'autumn' ? 0x6e6a30 : 0x2f6636, { r: 0.07, top: snow ? SNOW : season === 'autumn' ? 0x8a7a34 : 0x3f8044 }); Pl.go().as(PLAIN); };
  for (const y of [5.6, 9.4, 13.2]) hedge(east + 2.85, y, Math.PI / 2, 3.4); for (const x of [-9, -1.5, 5, 11.5]) hedge(x, -11.35, 0, 3.8);
  Wk.box(east + 2.4, X1 + 26, 2.6, 3.5, -0.3, -0.034, dim(WALK, 0.92)); Wk.box(1.5, 2.6, -46, -11, -0.3, -0.034, dim(WALK, 0.92));
  { const r = rnd(61); for (const [x, y] of [[east + 4.3, 4.6], [east + 4.6, 7.6], [east + 4.2, 11.4], [-4.8, -12.1], [7.6, -12.2], [-11.5, -12.3], [14.2, -12]]) { Pl.go(x, y); Pl.lathe([[0.62, 0], [0, 0.07]], 9, snow ? SNOW : 0x4a3424); for (let i = 0; i < 3; i++) { const a = i * 2.1 + r(), q = 0.26; Pl.push(Math.cos(a) * q, 0.05, Math.sin(a) * q); if (snow) Pl.lathe([[0.2, 0], [0.12, 0.12], [0, 0.15]], 7, SNOW); else { leaves(Pl, 0.25 + r() * 0.06, 0.2 + r() * 0.12, 5, i); for (let k = 0; k < 3; k++) Pl.disc(Math.cos(k * 1.9 + a) * 0.14, 0.27 + (k % 2) * 0.05, Math.sin(k * 1.9 + a) * 0.14, 0.07, season === 'autumn' ? [0xe08a2a, 0xc8452a, 0xe8b83a][(i + k) % 3] : [0xe8546a, 0xf4cf4c, 0xf4ecf0, 0xb88ae0][(i + k) % 4], null, 4); } Pl.pop(); } } Pl.go(); }
  /* an iron grate round each street tree's foot */
  for (const x of [-12.2, -5.0]) { Pl.go(x, -2.1, 0, -0.03).lay(-0.5, 0.5, -0.42, 0.42, 0.006, 0x26282d); for (const q of [0.3]) Pl.ring(0, 0.01, 0, q, q + 0.05, 0x55585f, 8); Pl.go(); }

  /* ---- what the season leaves on the ground ---- */
  if (D.bits) { const r = rnd(season.length * 97); for (let i = 0; i < 110; i++) { const x = X0 + r() * (X1 - X0), y = r() < 0.7 ? -2.6 + r() * 2.3 : -11 + r() * 2; flat(Pl, x, x + 0.12, y, y + 0.09, -0.015 + (i % 3) * 0.002, i % 3 ? D.bits : dim(D.bits, 0.82)); } }
  if (snow) { const r = rnd(41); for (let i = 0; i < 30; i++) { const x = X0 + r() * (X1 - X0), y = -2.75 - r() * 0.5, s = 0.3 + r() * 0.5; Sn.box(x, x + s * 1.6, y, y + s, -0.3, 0.06 + r() * 0.1, SNOW); } }
  for (const [bt, kind, size] of [[Rd, 'asphalt', 10], [Wk, 'paving', 10], [Gr, 'grass', 10], [Rf, 'roof', 8], [Sn, 'snow', 10], [Pl, 'plain', 14]]) if (bt.n) group.add(bt.mesh(night({ vertexColors: true, map: bt === Pl ? art : null }, size, kind)));
  {
    const wm = win.mesh(new THREE.MeshBasicMaterial({ vertexColors: true })), id = new Float32Array(winId);
    wm.geometry.setAttribute('aWin', new THREE.BufferAttribute(id, 1));
    wm.material.onBeforeCompile = (sh) => {
      sh.uniforms.uWindows = STREET_LIGHT.windows;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aWin;\nvarying float vWin;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWin = aWin;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uWindows;\nvarying float vWin;')
        .replace('#include <color_fragment>', `#include <color_fragment>\nif (uWindows < 1.0) diffuseColor.rgb = ${windowsOn('vWin')};`);
    };
    wm.material.customProgramCacheKey = () => 'win'; group.add(wm);
  }

  /* ---- cars, in the bar top's lacquer: a cab at the kerb and two passing ---- */
  const lights = glowing();   // the room's own lit surface, so the two share one shader
  /* the car itself is `car` in outdoors.js, built round the room's own origin (4, 7), so the mesh's position is the car's */
  const car = (color, o) => { const C = new Prop(900), L = new Prop(60); C.go(4, 7); L.go(4, 7); carModel(C, L, color, { snow, ...o }); const m = C.mesh(paint); m.add(L.mesh(lights)); group.add(m); return m; };
  const cab = car(0xe9b520, { taxi: true }); cab.position.set(W(Math.min(door + 3.4, east - 0.4)), 0, Zof(-3.75));
  const span = X1 - X0 + 22;
  const cars = [{ m: car(0x2f6fd0), lane: -4.9, v: 5.2, at: 3 }, { m: car(0xb8383a, { far: true }), lane: -7.4, v: -4.4, at: 17 }];

  /* ---- trees: instanced trunks and blobs of leaves in the pixel material, dressed for the season ---- */
  const spots = [[-12.2, -2.1, 1], [-5.0, -2.1, 1], [east + 6, 3, 1.1], [east + 7, 9.5, 1.3], [east + 5.6, 15, 1.2]];
  { const r = rnd(7); for (let x = X0 - 6; x < X1 + 6; x += 2.6 + r() * 1.6) spots.push([x, -12.2 - r() * 3.6, 1.2 + r() * 0.6]); }
  /* a trunk that spreads at the foot and forks under the leaves */
  const tk = new Prop(60); tk.lathe([[0.2, 0], [0.11, 0.14], [0.1, 1.0]], 5, 0xffffff); /* the boughs: two hidden in the leaves, and in winter the whole bare head of them, each with the snow it carries. [where it leaves the trunk, its tip] */
  const BOUGH = snow ? [[0.7, 0.78, 1.14, 0.28], [0.62, -0.76, 1.08, 0.34], [0.8, -0.32, 1.34, -0.62], [0.86, 0.52, 1.44, -0.44], [0.94, -0.52, 1.52, 0.14], [0.94, 0.16, 1.68, 0.18], [0.74, 0.12, 1.18, 0.74]] : [[0.72, 0.4, 1.18, 0.12], [0.72, -0.36, 1.18, -0.14]];
  for (const [h, x, y, z] of BOUGH) tk.tube(snow ? [[0, h, 0], [x * 0.62, h + (y - h) * 0.42, z * 0.62], [x, y, z]] : [[0, h, 0], [x, y, z]], snow ? [0.06, 0.042, 0.014] : [0.07, 0.04], 0xffffff, 3);
  const trunks = new THREE.InstancedMesh(tk.mesh(null).geometry, night({ color: 0x5a3d28 }, 14, 'plain'), spots.length);
  /* THE CROWN is one shape: a few clumps, each lumpy, with what is buried inside another one left out. A clump is a little
     darker underneath and each has its own shade, and the tree's own colour goes over it */
  const blobs = snow ? [] : [[-0.05, 2.25, 0, 0.92], [0.58, 2.0, 0.22, 0.62], [-0.5, 1.88, 0.3, 0.52]];
  const crown = new Prop(300); { const ico = new THREE.IcosahedronGeometry(1, 1).attributes.position, P = [0, 1, 2].map(() => []), lump = (x, y, z) => 1 + 0.13 * Math.sin(x * 5.1 + z * 3.3) * Math.cos(y * 4.7 + x * 2.1);
    blobs.forEach(([bx, by, bz, br], k) => { for (let i = 0; i < ico.count; i += 3) { for (let c = 0; c < 3; c++) { const x = ico.getX(i + c), y = ico.getY(i + c), z = ico.getZ(i + c), l = lump(x + k, y, z); P[c] = [bx + x * br * l, by + y * br * l * 0.94, bz + z * br * l, x, y, z]; }
      const m = [0, 1, 2].map(j => (P[0][j] + P[1][j] + P[2][j]) / 3); if (blobs.some(([a, b, c, d], n) => n !== k && Math.hypot(m[0] - a, m[1] - b, m[2] - c) < d * 0.78)) continue;
      for (const v of P) { const s = Math.round((0.72 + 0.28 * Math.max(0, Math.min(1, v[4] * 0.7 + 0.55)) - (k % 2) * 0.05) * 255); crown.point(v, [v[3], v[4], v[5]], s << 16 | s << 8 | s); } } }); }
  /* the trunk is drawn 1.6 times as tall as it is made, so the snow on a bough is put there too */
  if (snow) for (const [h, x, y, z] of BOUGH) { crown.push(x * 0.92, y * 1.6 + 0.01, z * 0.92).lathe([[0.2, -0.02], [0.17, 0.09], [0, 0.15]], 6, 0xffffff).pop(); crown.push(x * 0.58, (h + (y - h) * 0.4) * 1.6 + 0.04, z * 0.58).lathe([[0.15, -0.02], [0.12, 0.07], [0, 0.11]], 5, 0xe8eef6).pop(); }
  const leaf = new THREE.InstancedMesh(crown.mesh(null).geometry, night({ vertexColors: true }, 9, 'leaf'), spots.length);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3(), col = new THREE.Color(), up = new THREE.Vector3(0, 1, 0);
  spots.forEach(([x, y, s], i) => {
    m4.compose(v.set(W(x), 0, Zof(y)), snow ? q.setFromAxisAngle(up, i * 2.1) : q.identity(), sc.set(s, 1.6 * s, s)); trunks.setMatrixAt(i, m4);
    m4.compose(v.set(W(x), 0, Zof(y)), q.setFromAxisAngle(up, i * 2.1), sc.set(s, s, s)); leaf.setMatrixAt(i, m4); leaf.setColorAt(i, col.set(D.leaf[i % D.leaf.length]));
  });
  group.add(trunks, leaf);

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
