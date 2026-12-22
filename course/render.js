/* Run The Course: the renderer. Three.js lives behind this one file.
 *
 * It only READS the sim's state. Nothing here decides anything, so the art
 * can be replaced (grey box now, models later) without touching the game.
 *
 *   const R = createRenderer(canvas, map, cfg)
 *   R.rebuild(S, ctx)        the static world (on a new shift, a pad built, a plot cleared)
 *   R.snapshot(S)            remember where things were, before the sim steps
 *   R.draw(S, ctx, alpha, t, goal)   one frame, blended alpha of the way to the new tick
 *   R.pick(sx, sy, out)      a screen point on the ground, in world units
 *   R.project(x, y, out)     a world point on the screen, in CSS pixels
 *   R.info()                 draw calls and triangles of the last frame
 *
 * THE BUDGET: under 150 draw calls and 100,000 triangles. The built world is
 * ONE mesh with vertex colours; the land (land.js) adds the ground, the turf,
 * the greens, the water and the trees, a mesh each; everything that repeats
 * (golfers, balls, rings, shadows, tufts) is an instanced mesh. No allocation
 * in draw().
 *
 * THE ART. The game starts on shapes made in code, so it is playable at once.
 * The model packs (course/models, Kenney's CC0 kits) load behind it, and when
 * they land the trees, cars, buildings, flags and people are swapped for real
 * models. If a pack fails to load, the shapes stay: the game never waits on art.
 *
 * World x is east and y is north; three's X is x and Z is minus y. */
import * as THREE from '/assets/vendor/three-0.180.0/three.module.min.js';
import { createLand, tiled } from './land.js?v=10';

/* THE ART LOADS AFTER THE GAME HAS STARTED, NOT BESIDE IT. The model loader and the packs are
   1.6 MB between them. Fetched at boot they shared the line with the game's own files and pushed
   the time to playable from about 2.2 s to about 2.8 s on a 4G link. So nothing below is imported
   up front: draw() starts the load once the first ticks have run. */
const ADDONS = '/assets/vendor/three-0.180.0/addons/';
let GLTFLoader = null, mergeGeometries = null, cloneRig = null;

const C = {
  rough: 0x5aa644, rough2: 0x62ae4b, rough3: 0x529c3e, semi: 0x6fba4e, fairA: 0x93d95d, fairB: 0x80ca4e, collar: 0xa2e26b, tee: 0x4c9538,
  greenGood: 0xb8ea74, greenBad: 0x93a05a, puttGreen: 0xaee66f, wild: 0x4c7838, wild2: 0x426c31, tuft: 0x3b6630, raw: 0x9a9a5c, raw2: 0xa8a468,
  road: 0x5f646b, kerb: 0xcfd3d6, gravel: 0xc9bd9c, gravel2: 0xb5a988, path: 0xe4d8ba, pathEdge: 0xbfb08c, sand: 0xf0e0aa, sandEdge: 0xd9c78c,
  white: 0xf7f5ee, cream: 0xfff1d0, roof: 0x3b4a5a, wood: 0x9a6b3f, deck: 0xb98a5a, barn: 0xb3442f, brick: 0xa5553f, trunk: 0x7a5a3a,
  leaf: 0x3f8f45, leaf2: 0x4fa352, pine: 0x2f7a4a, pine2: 0x3a8a55, hedge: 0x3b8040, hedge2: 0x479249, blossom: 0xffb3c8, blossom2: 0xff8fb0,
  soil: 0x6b4a32, shade: 0x5f9a44, water: 0x3f9fe0, water2: 0x6fbdf0, rock: 0x9aa3a8, glass: 0x9fd3ee, glow: 0xfff2b0, gold: 0xe9b93a,
  accent: 0xff7a1a, accentDark: 0xc85a0c, ok: 0x35c26b, warn: 0xf2c230, bad: 0xe5483b, rope: 0xcaa24a,
  skin: 0xf0c9a0, ball: 0xffffff, cart: 0xf4f1e6, mower: 0xd8402c, dark: 0x2c3540
};
const OFF = [[-0.85, 0.75], [0.85, 0.75], [-0.85, -0.8], [0.85, -0.8]];   // a group stands two by two, a shoulder apart

function shadeHex(hex, f) { const c = new THREE.Color(hex).multiplyScalar(f); return c.getHex(); }
class Batch {
  constructor() { this.p = []; this.c = []; this.col = new THREE.Color(); }
  tri(ax, ay, az, bx, by, bz, cx, cy, cz, color) {
    this.p.push(ax, ay, az, bx, by, bz, cx, cy, cz);
    const k = this.col.set(color);
    for (let i = 0; i < 3; i++) this.c.push(k.r, k.g, k.b);
  }
  quad(ax, ay, az, bx, by, bz, cx, cy, cz, dx, dy, dz, color) {
    this.tri(ax, ay, az, bx, by, bz, cx, cy, cz, color); this.tri(ax, ay, az, cx, cy, cz, dx, dy, dz, color);
  }
  /* flat rectangle on the ground, world coords */
  rect(x, y, w, d, h, color) {
    const x0 = x - w / 2, x1 = x + w / 2, z0 = -(y - d / 2), z1 = -(y + d / 2);
    this.quad(x0, h, z0, x1, h, z0, x1, h, z1, x0, h, z1, color);
  }
  box(x, y, w, d, y0, h, side, top) {
    const x0 = x - w / 2, x1 = x + w / 2, z0 = -(y - d / 2), z1 = -(y + d / 2), t = y0 + h;
    this.quad(x0, t, z0, x1, t, z0, x1, t, z1, x0, t, z1, top === undefined ? side : top);
    this.quad(x0, y0, z0, x1, y0, z0, x1, t, z0, x0, t, z0, side);
    this.quad(x0, y0, z1, x1, y0, z1, x1, t, z1, x0, t, z1, side);
    this.quad(x0, y0, z0, x0, y0, z1, x0, t, z1, x0, t, z0, side);
    this.quad(x1, y0, z0, x1, y0, z1, x1, t, z1, x1, t, z0, side);
  }
  disc(x, y, r, h, color, n = 18) {
    for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI * 2, b = (i + 1) / n * Math.PI * 2;
      this.tri(x, h, -y, x + Math.cos(a) * r, h, -y - Math.sin(a) * r, x + Math.cos(b) * r, h, -y - Math.sin(b) * r, color);
    }
  }
  cyl(x, y, r0, r1, y0, h, color, n = 8) {
    for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI * 2, b = (i + 1) / n * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b);
      this.quad(x + ca * r0, y0, -y - sa * r0, x + cb * r0, y0, -y - sb * r0, x + cb * r1, y0 + h, -y - sb * r1, x + ca * r1, y0 + h, -y - sa * r1, color);
    }
    if (r1 > 0) this.disc(x, y, r1, y0 + h, color, n);
  }
  /* a pitched roof: the ridge runs east to west */
  gable(x, y, w, d, y0, h, color) {
    const x0 = x - w / 2, x1 = x + w / 2, z0 = -(y - d / 2), z1 = -(y + d / 2), zm = -y, t = y0 + h;
    for (const ze of [z0, z1]) this.shingles((f) => [x0, y0 + (t - y0) * f, ze + (zm - ze) * f], (f) => [x1, y0 + (t - y0) * f, ze + (zm - ze) * f], color);
    this.tri(x0, y0, z0, x0, y0, z1, x0, t, zm, color); this.tri(x1, y0, z0, x1, y0, z1, x1, t, zm, color);
  }
  /* ROOFS ARE SHINGLED: a roof plane, eave to ridge, laid in rows that each sit a little proud of the one above,
     alternating a touch lighter and darker. a(f) and b(f) are the two ends of the row f of the way up. */
  shingles(a, b, color, rows = 6) {
    const lo = shadeHex(color, 0.9), hi = color, edge = shadeHex(color, 0.7);
    for (let k = 0; k < rows; k++) {
      const f0 = k / rows, f1 = (k + 1) / rows, A0 = a(f0), B0 = b(f0), A1 = a(f1), B1 = b(f1), c = k % 2 ? lo : hi;
      this.quad(A0[0], A0[1], A0[2], B0[0], B0[1], B0[2], B1[0], B1[1], B1[2], A1[0], A1[1], A1[2], c);
      /* the row's butt edge: a sliver standing down from its lower edge */
      this.quad(A0[0], A0[1] - 0.07, A0[2], B0[0], B0[1] - 0.07, B0[2], B0[0], B0[1], B0[2], A0[0], A0[1], A0[2], edge);
    }
  }
  /* a roof whose ridge runs north to south, so its gable end faces the camera; `end` colours the two gable triangles */
  gableY(x, y, w, d, y0, h, color, end) {
    const x0 = x - w / 2, x1 = x + w / 2, z0 = -(y - d / 2), z1 = -(y + d / 2), t = y0 + h;
    for (const xe of [x0, x1]) this.shingles((f) => [xe + (x - xe) * f, y0 + (t - y0) * f, z0], (f) => [xe + (x - xe) * f, y0 + (t - y0) * f, z1], color);
    this.tri(x0, y0, z0, x1, y0, z0, x, t, z0, end === undefined ? color : end); this.tri(x0, y0, z1, x1, y0, z1, x, t, z1, end === undefined ? color : end);
  }
  /* a striped strip of turf along a line, with round ends */
  strip(pts, half, h, colA, colB, lanes = 4) {
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i], dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l;
      for (let k = 0; k < lanes; k++) {
        const o0 = -half + 2 * half * k / lanes, o1 = -half + 2 * half * (k + 1) / lanes;
        this.quad(a.x + nx * o0, h, -(a.y + ny * o0), b.x + nx * o0, h, -(b.y + ny * o0), b.x + nx * o1, h, -(b.y + ny * o1), a.x + nx * o1, h, -(a.y + ny * o1), k % 2 ? colB : colA);
      }
    }
    for (const p of pts) this.disc(p.x, p.y, half, h - 0.004, colA, 16);
  }
  mesh(material) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.computeVertexNormals();
    return new THREE.Mesh(g, material);
  }
}

function flatPlane(E) { const g = new THREE.PlaneGeometry(E.W, E.D).rotateX(-Math.PI / 2); g.translate(E.X0 + E.W / 2, 0, -(E.Y0 + E.D / 2)); return g; }
function instanced(geo, mat, n, scene) {
  const m = new THREE.InstancedMesh(geo, mat, n);
  m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  m.setColorAt(0, new THREE.Color(0xffffff));
  m.instanceColor.setUsage(THREE.DynamicDrawUsage);
  m.frustumCulled = false; m.count = 0;
  scene.add(m);
  return m;
}

export function createRenderer(canvas, map, cfg) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
  renderer.setClearColor(C.rough);
  const scene = new THREE.Scene();
  /* SHADOWS WITHOUT THE SHAPE (2026-12-22). A painted building's coded shape, and the plain blocks that stand in for the painted
     trees and props, are wanted by the sun and not by the eye. Drawn unseen in the picture they were half a grown course's
     triangles. They live under `shade`, on a layer of their own (3), first in the scene. The gate right after it opens that
     layer to the camera once the picture's list has gone past them, and the shadow pass, which runs next, finds them there. */
  const shade = new THREE.Group(), shadeGate = new THREE.LOD(); shadeGate.update = c => { if (!shadeGate.closed) c.layers.enable(3); }; scene.add(shade, shadeGate);
  /* A real camera with depth: 43 degrees above the ground, looking north, a narrow lens. Walls and faces show, not only roofs. */
  /* THE CAMERA (the owner, 2026-12-09: "definitely 45 degree angle", "true orthogonal works"): a true orthographic
     view from the south east, turned YAW off north. Nothing shrinks with distance and every line stays parallel.
     UPX/UPY is "up the screen" on the ground in the sim's x,y, and RTX/RTY is "right". Anything that lies flat and
     must read (a label, a pad's picture) is turned by spin() to face this view; the page turns the stick by TURN. */
  const YAW = Math.PI / 4, ELEV = 0.66, CAM_D = 600, PAD_TAG = 3.7;   // PAD_TAG: a pad is a diamond on the screen, and its tag sits past the near corner
  const SY = Math.sin(YAW), CY = Math.cos(YAW), UPX = -SY, UPY = CY, RTX = CY, RTY = SY;
  /* turn a flat offset (dx along the old screen right, dz along the old screen down, both in world x,z) to the view */
  const spinX = (dx, dz) => dx * CY + dz * SY, spinZ = (dx, dz) => -dx * SY + dz * CY;
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 2, 3000);
  const camOff = new THREE.Vector3(Math.cos(ELEV) * SY, Math.sin(ELEV), Math.cos(ELEV) * CY);
  const target = new THREE.Vector3(map.start.x, 0, -map.start.y);
  /* THE SUN FOLLOWS THE CLOCK. It rises in the east, climbs to the south at midday and sets in the west;
     its height, colour and strength and the sky's fill light come from the hour, and everything casts a
     real shadow that swings and stretches through the day. After hours the light goes to dusk and then night. */
  const sun = new THREE.DirectionalLight(0xfff1d6, 1.9), amb = new THREE.HemisphereLight(0xdff3ff, 0x6f8f55, 1.25);
  sun.shadow.intensity = 0.76;   // a shadow on the grass was nearly black, and where a pale path crossed it the far piece looked like a dark square of its own
  sun.castShadow = true; sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.05;
  scene.add(sun, sun.target, amb);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.92;
  /* THE PIXEL PICTURE (the owner, 2026-12-14: "Can we update to the new pixel graphics"). The whole course is drawn small,
     into a target of art pixels (resize), then put on the screen enlarged with hard edges. On the way up each
     pixel is given an inked edge where something nearer stands in front of something further (from the depth the first pass
     kept), and its light is banded into steps that keep the surface's own colour. So every building at every level, on
     both lands, is in the look at once: nothing is redrawn by hand. The first pass keeps light it has not yet tone mapped,
     so it needs a half float target; a phone that cannot draw to one keeps the smooth picture. `?look=classic` asks for
     the smooth picture too. */
  const PIXEL = !(typeof location !== 'undefined' && /[?&]look=classic\b/.test(location.search)) && (renderer.capabilities.isWebGL2 !== false) && (renderer.extensions.has('EXT_color_buffer_float') || renderer.extensions.has('EXT_color_buffer_half_float'));
  let pxTarget = null, pxUnit = 0;
  const postScene = new THREE.Scene(), postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const postMat = new THREE.ShaderMaterial({ uniforms: { t: { value: null }, d: { value: null }, px: { value: new THREE.Vector2(1, 1) }, res: { value: new THREE.Vector2(1, 1) } }, depthFunc: THREE.AlwaysDepth, depthWrite: true,   // it hands the picture's depth on, so the words drawn after it are still hidden by what stands in front of them
    vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: `uniform sampler2D t, d; uniform vec2 px, res; varying vec2 u;
      float bayer(vec2 p){ int x = int(mod(p.x, 4.)), y = int(mod(p.y, 4.)), i = x + y * 4;
        float m = i==0?0.:i==1?8.:i==2?2.:i==3?10.:i==4?12.:i==5?4.:i==6?14.:i==7?6.:i==8?3.:i==9?11.:i==10?1.:i==11?9.:i==12?15.:i==13?7.:i==14?13.:5.; return m / 16. - .47; }
      void main(){ float z = texture2D(d, u).r, e = 0.;
        for (int i = 0; i < 4; i++) { vec2 o = i == 0 ? vec2(px.x, 0.) : i == 1 ? vec2(-px.x, 0.) : i == 2 ? vec2(0., px.y) : vec2(0., -px.y); e = max(e, texture2D(d, u + o).r - z); }
        vec4 tx = texture2D(t, u); bool land = tx.a < .78;   // the ground marks itself (land.js, MARK)
        gl_FragColor = vec4(tx.rgb, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        vec3 c = gl_FragColor.rgb; float l = max(dot(c, vec3(.3, .59, .11)), .001), q = floor((l + bayer(u * res) / 170.) * 13. + .5) / 13.; if (!land) c *= q / l;
        float g2 = dot(c, vec3(.3, .59, .11)); c = mix(vec3(g2), c, land ? .96 : .84) * .93 + .055;
        if (e > 0.00017 && !land) c *= vec3(.42, .44, .52);
        gl_FragColor = vec4(c, 1.); gl_FragDepth = z; }` });
  postScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), postMat));
  if (!PIXEL) cam.layers.enableAll();
  let pxCalls = 0, pxTris = 0;   // the frame's draw calls and triangles, all three passes added up (each pass is counted the way one pass always was)   // two passes a frame: the draw calls and triangles the page reports are both passes together
  /* keys by hour: [hour, sun colour, sun strength, sky colour, ground bounce, fill strength] */
  /* Every hour is light enough to read a price and to tell a green from a path (2026-12-22: the day used to open in near darkness and
     close in pink). The mood is in the colour, the length of the shadows and a little less light, never in the dark. */
  const SKY = [
    [5.5, 0xffd6a8, 3.7, 0xb8c8ea, 0x6a8a5c, 1.0], [6.5, 0xffdcb0, 3.8, 0xbccdee, 0x66895a, 0.95], [7.5, 0xffe6c2, 3.9, 0xc4d8f4, 0x628a50, 0.86], [9.5, 0xfff0d2, 3.7, 0xc4dcf8, 0x5f8f48, 0.8],
    [13, 0xfffaf0, 3.7, 0xc8e0fa, 0x62924a, 0.72], [16.5, 0xffeccc, 3.8, 0xc6daf4, 0x5f8f48, 0.8], [18, 0xffdfb4, 3.9, 0xc4d2ee, 0x618750, 0.9],
    [19, 0xffd2a4, 3.6, 0xbccaec, 0x607e58, 1.0], [20.2, 0xccd8ff, 2.0, 0xaec0f0, 0x587c66, 1.2], [22, 0xccd8ff, 2.0, 0xaec0f0, 0x587c66, 1.2]];
  const cA = new THREE.Color(), cB = new THREE.Color(), SUNV = new THREE.Vector3();
  let even = false, hourAt = null;   // the share card's picture is taken at this hour (capture), whatever the game's clock says
  function hourOf(S) {
    if (hourAt !== null) return hourAt;
    if (even) return 12.5;   // the Map and the modes that edit the course are lit like the middle of the day, whatever the hour
    const sh = cfg.shift, r = sh.tick, dawn = (S.dawnS || sh.dawnS) * r, open = sh.openS * r;
    if (S.phase === 'after') return Math.min(20.4, sh.clockClose + (S.tick - S.afterT) / (60 * r));      // dusk falls over the first minute and a half after hours, to a bright moonlit evening you can still work in
    return S.tick < dawn ? sh.clockOpen - 1 + S.tick / dawn : sh.clockOpen + Math.min(1, (S.tick - dawn) / open) * (sh.clockClose - sh.clockOpen);
  }
  function daylight(S) {
    const h = hourOf(S);
    let i = 0; while (i < SKY.length - 2 && h > SKY[i + 1][0]) i++;
    const a = SKY[i], b = SKY[i + 1], t = Math.min(1, Math.max(0, (h - a[0]) / (b[0] - a[0])));
    sun.color.copy(cA.set(a[1])).lerp(cB.set(b[1]), t); sun.intensity = a[2] + (b[2] - a[2]) * t;
    amb.color.copy(cA.set(a[3])).lerp(cB.set(b[3]), t); amb.groundColor.copy(cA.set(a[4])).lerp(cB.set(b[4]), t); amb.intensity = a[5] + (b[5] - a[5]) * t;
    /* the arc: east at six, south and high at one, west at eight; after that the moon, high in the south east */
    const night = h > 20, f = night ? 0.3 : Math.min(1, Math.max(0, (h - 5.5) / 14.5)), az = Math.PI * f, el = night ? 0.9 : 0.42 + Math.sin(Math.PI * f) * 0.48;   // never lower than this: a sun on the horizon left the grass black and laid one shadow over everything
    SUNV.set(Math.cos(az) * Math.cos(el), Math.sin(el), 0.35 + Math.sin(az) * Math.cos(el) * 0.8).normalize();
    const reach = Math.max(26, zoom * 2.4), sc = sun.shadow.camera, far = Math.max(160, reach * 1.5);
    sun.position.copy(target).addScaledVector(SUNV, far); sun.target.position.copy(target); sun.target.updateMatrixWorld();
    /* the shadow map covers what the camera sees, and no more */
    if (sc.right !== reach) { sc.left = -reach; sc.right = reach; sc.top = reach; sc.bottom = -reach; sc.near = 10; sc.far = far * 2 + 80; sc.updateProjectionMatrix(); }
    return h;
  }
  let shadowSize = 0, flagged = -1;
  function shadowFlags() {
    const want = dpr >= 1.5 ? 2048 : 1024;
    if (want !== shadowSize) { shadowSize = want; sun.shadow.mapSize.set(want, want); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } }
    /* new meshes arrive only on a rebuild or when the art lands: look again then, and once a second in case */
    if (flagged > 0) { flagged--; return; }
    flagged = 60;
    scene.traverse(o => { if (!o.isMesh) return; const lit = o.material && !o.material.isMeshBasicMaterial; o.castShadow = (lit || o.material === shadeOnly) && !o.userData.flat; o.receiveShadow = lit; });   // the ground and what lies on it only receive
  }

  const worldMat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  /* THE LAND (land.js): rolling ground under a painted surface, and natural trees and rocks. hAt(x, y) is the
     ground's height; everything that stands or moves on the course stands on it. */
  const land = createLand(THREE, map, { pixel: PIXEL }), hAt = land.H;
  land.ground.userData.flat = true;
  /* until the land's detail arrives (after the game is playable), the property is one flat green: the ground's own
     shader and its big texture are not built in the way of the first frame */
  const flatGround = new THREE.Mesh(flatPlane(land.bounds), new THREE.MeshLambertMaterial({ color: 0x5c9f48 })); flatGround.userData.flat = true; scene.add(flatGround);
  const natMat = new THREE.MeshLambertMaterial({ vertexColors: true });
  let fine = null, natural = null, greenMesh = null, waterMesh = null, turf = null, pendingDetail = null, landReady = false;
  const seen = new Set(), anims = [], standing = new Set(), padBorn = {}; let builtOnce = false, padsSeen = false;
  /* BITS (the feel pass, 2026-12-22). Everything small that moves and is not a person: dust, sparkles, confetti, clippings,
     smoke, sprinkler drops, birds, butterflies, ducks. All of it is ONE instanced draw call, drawn sharp after the pixel
     picture on the picture's own grid, against its depth, so a puff in front of a painted building is in front of it. (They
     were sprites, a draw call each, under the painted buildings, so an upgrade showed no dust at all.) A fixed pool and
     fixed arrays: nothing is made while it runs. A player who asked for less motion gets none of it. The picture only. */
  const CALM = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const BITS = 340, BITW = 19, CRIT = 100, bitD = new Float32Array(BITS * BITW), bitPos = new Float32Array((BITS + CRIT) * 3), bitA = new Float32Array((BITS + CRIT) * 4), bitC = new Float32Array((BITS + CRIT) * 3);
  const CELL = { puff: 0, star: 1, bit: 2, birdUp: 3, birdDn: 4, flyOpen: 5, flyShut: 6, duckR: 7, duckL: 8, drop: 9, ring: 10, blade: 11, glow: 12, shade: 13, flag: 14 };
  /* the sheet: one row of 16 by 16 cells, painted here a pixel at a time. White takes the bit's own colour. */
  const bitTex = (() => { const c = document.createElement('canvas'); c.width = 512; c.height = 16; const g = c.getContext('2d');
    const INK = { W: '#ffffff', w: '#e2e2e2', g: '#bcbcbc', k: '#3a3f47', o: '#f0932b', n: '#7a5a3a', N: '#a67c52', G: '#2f7d4f', y: '#ffe680' };
    const art = (cell, rows) => { const h = rows.length, w = rows[0].length, x0 = cell * 16 + ((16 - w) >> 1), y0 = (16 - h) >> 1; rows.forEach((r, y) => { for (let x = 0; x < w; x++) if (INK[r[x]]) { g.fillStyle = INK[r[x]]; g.fillRect(x0 + x, y0 + y, 1, 1); } }); };
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {   // a puff: three lobes, lit from the upper left
      const d = Math.min(Math.hypot(x - 6.5, y - 8.5) / 5.6, Math.hypot(x - 10, y - 9) / 5, Math.hypot(x - 8, y - 5.5) / 4.8); if (d > 1) continue;
      g.fillStyle = x + y > 19 ? '#c9c9c9' : x + y > 14 ? '#e9e9e9' : '#ffffff'; g.fillRect(x, y, 1, 1); }
    art(CELL.star, ['....W....', '....W....', '....W....', '...WWW...', 'WWWWWWWWW', '...WWW...', '....W....', '....W....', '....W....']);
    art(CELL.bit, ['WWWW', 'WWWW', 'WWWw', 'WWww']);
    art(CELL.birdUp, ['.W...........W.', '.WW.........WW.', '..WWW.....WWW..', '...wWWW.WWWw...', '.....wWkWw.....', '.......W.......', '.......o.......']);
    art(CELL.birdDn, ['.......k.......', '.....WWWWW.....', '..WWWWwWwWWWW..', '.WWWw..W..wWWW.', 'WWw....W....wWW', 'w.............w']);
    art(CELL.flyOpen, ['WW...WW', 'WwW.WwW', '.WWkWW.', '..WkW..', '.WwkwW.', '.WW.WW.']);
    art(CELL.flyShut, ['..WW..', '.WwW..', '.WWk..', '..Wk..', '..wk..', '..W...']);
    art(CELL.duckR, ['.........GGG..', '........GGGGG.', '........GGkGoo', '.........GGG..', 'n........WWW..', 'nnNNNNNNNNNN..', '.nNwwwwNNNNN..', '..nNNwwNNNN...', '...nnnnnnn....']);
    art(CELL.duckL, ['..GGG.........', '.GGGGG........', 'ooGkGG........', '..GGG.........', '..WWW........n', '..NNNNNNNNNNnn', '..NNNNNwwwwNn.', '...NNNNwwNNn..', '....nnnnnnn...']);
    art(CELL.drop, ['.W', 'WW', 'Ww']);
    art(CELL.ring, ['....WWWWWWWW....', '..WW........WW..', 'WW............WW', 'W..............W', 'WW............WW', '..WW........WW..', '....WWWWWWWW....']);
    art(CELL.blade, ['..W', '.WW', 'WW.', 'W..']);
    art(CELL.glow, ['.WW.', 'WWWW', 'WWWW', '.WW.']);
    /* the pin's flag in three frames: a pennant with a roll in the cloth */
    art(CELL.flag, ['gWWW...........', 'gWWWWWw........', 'gWWWWwwWWW.....', 'gWWWWwWWWWWWw..', 'gWWWWwWWWWwwWWW', 'gWWWwwWWWww....', 'gWWWwWWw.......', 'gWWww..........', 'gw.............']);
    art(CELL.flag + 1, ['gWW............', 'gWWWWW.........', 'gWWwwWWWW......', 'gWWwWWWWWwW....', 'gWwwWWWWwwWWWW.', 'gWwWWWWWwWWWW..', 'gWWWWWwwW......', 'gWWWw..........', 'gW.............']);
    art(CELL.flag + 2, ['gWWWWw.........', 'gWWWwwWWW......', 'gWWWwWWWWWw....', 'gWWwwWWWWwWWWW.', 'gWWwWWWWWwWWWWW', 'gWwwWWWWwwW....', 'gWWWWWWw.......', 'gWWWW..........', 'gW.............']);
    art(CELL.shade, ['..WWWWW..', 'WWWWWWWWW', '..WWWWW..']);
    const t = new THREE.CanvasTexture(c); t.minFilter = t.magFilter = THREE.NearestFilter; t.generateMipmaps = false; t.flipY = false; t.colorSpace = THREE.NoColorSpace; return t; })();
  const bitRes = new THREE.Vector2(390, 844), bitSc = { value: 1 }, bits = (() => {
    const geo = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1).translate(0.5, 0.5, 0); geo.index = q.index; geo.setAttribute('position', q.attributes.position); geo.instanceCount = 0;
    for (const [n, a, k] of [['iPos', bitPos, 3], ['iA', bitA, 4], ['iC', bitC, 3]]) { const at = new THREE.InstancedBufferAttribute(a, k); at.setUsage(THREE.DynamicDrawUsage); geo.setAttribute(n, at); }
    const mat = new THREE.ShaderMaterial({ uniforms: { map: { value: bitTex }, res: { value: bitRes }, sc: bitSc }, transparent: true, depthWrite: false,
      vertexShader: `attribute vec3 iPos, iC; attribute vec4 iA; uniform vec2 res; uniform float sc; varying vec2 vUv; varying vec4 vC;
        void main(){ vec4 c = projectionMatrix * viewMatrix * vec4(iPos, 1.); vec2 at = floor((c.xy * .5 + .5) * res + .5); float h = max(1., floor(8. * iA.y * sc + .5));
          gl_Position = vec4((at + (position.xy * 2. - 1.) * h) / res * 2. - 1., c.z - iA.w * .00067, 1.); vUv = vec2((iA.x + position.x) / 32., 1. - position.y); vC = vec4(iC, iA.z); }`,
      fragmentShader: `uniform sampler2D map; varying vec2 vUv; varying vec4 vC; void main(){ vec4 t = texture2D(map, vUv); if (t.a < .5) discard; gl_FragColor = vec4(t.rgb * vC.rgb, vC.a); }` });
    const m = new THREE.Mesh(geo, mat); m.frustumCulled = false; m.renderOrder = 7; m.userData.flat = true; m.layers.set(1); scene.add(m); return m; })();
  let bitAt = 0, nBit = 0;
  /* one bit: cell, place (sim x, y and a height above the sea), speed, fall, how fast it slows, size from and to (1 is 16 art
     pixels), life, strength, how far it is pulled toward the eye, colour, a wait before it starts, and 1 if it shines */
  function spawn(cell, x, y, h, vx, vy, vh, fall, drag, s0, s1, life, al, bias, hex, wait, shine) {
    if (CALM) return;
    const o = (bitAt++ % BITS) * BITW, d = bitD; d[o] = x; d[o + 1] = y; d[o + 2] = h; d[o + 3] = vx; d[o + 4] = vy; d[o + 5] = vh; d[o + 6] = fall; d[o + 7] = drag; d[o + 8] = s0; d[o + 9] = s1; d[o + 10] = life; d[o + 11] = -(wait || 0);
    d[o + 12] = al; d[o + 13] = bias; d[o + 14] = (hex >> 16 & 255) / 255; d[o + 15] = (hex >> 8 & 255) / 255; d[o + 16] = (hex & 255) / 255; d[o + 17] = shine ? 1 : 0; d[o + 18] = cell;
  }
  function lay(cell, x, y, h, s, al, bias, r, g, b, shine) {
    if (nBit >= BITS + CRIT) return;
    const i = nBit++; bitPos[i * 3] = x; bitPos[i * 3 + 1] = h; bitPos[i * 3 + 2] = -y; bitA[i * 4] = cell; bitA[i * 4 + 1] = s; bitA[i * 4 + 2] = al; bitA[i * 4 + 3] = bias;
    const lo = cell === 0 ? 0.62 : 0.3;   /* what glows a little in the half light: dust and smoke more than feathers */
    bitC[i * 3] = shine ? r : r * Math.min(1, lo + (1 - lo) * wsLight.x); bitC[i * 3 + 1] = shine ? g : g * Math.min(1, lo + (1 - lo) * wsLight.y); bitC[i * 3 + 2] = shine ? b : b * Math.min(1, lo + (1 - lo) * wsLight.z);
  }
  function bitStep(dt) {
    const d = bitD;
    for (let k = 0; k < BITS; k++) { const o = k * BITW; if (d[o + 10] <= 0) continue;
      const a = d[o + 11] += dt; if (a < 0) continue; const t = a / d[o + 10]; if (t >= 1) { d[o + 10] = 0; continue; }
      const f = Math.max(0, 1 - d[o + 7] * dt); d[o + 3] *= f; d[o + 4] *= f; d[o + 5] = d[o + 5] * f - d[o + 6] * dt; d[o] += d[o + 3] * dt; d[o + 1] += d[o + 4] * dt; d[o + 2] += d[o + 5] * dt;
      lay(d[o + 18], d[o], d[o + 1], d[o + 2], d[o + 8] + (d[o + 9] - d[o + 8]) * t, d[o + 12] * Math.min(1, t * 10) * (1 - t * t), d[o + 13], d[o + 14], d[o + 15], d[o + 16], d[o + 17] > 0); }
  }
  /* CONSTRUCTION DUST (the owner, 2026-11-30: "more of like construction clouds", not confetti): soft sandy puffs that
     billow out and up from where something is built or cleared, then thin away. */
  function dust(x, y, r) {
    const h = hAt(x, y), n = Math.min(26, 12 + Math.round(r * 2));
    for (let k = 0; k < n; k++) { const a = k / n * 6.283 + Math.random() * 0.5, d = r * (0.55 + 0.4 * Math.random()), sp = 1.2 + r * (0.25 + 0.35 * Math.random());
      spawn(CELL.puff, x + Math.cos(a) * d, y + Math.sin(a) * d, h + 0.2 + Math.random() * 0.5, Math.cos(a) * sp, Math.sin(a) * sp, 0.8 + Math.random() * 1.2, 0, 1.8, 0.7 + Math.random() * 0.6, 2 + Math.random() * 1.4, 0.8 + Math.random() * 0.6, 0.78, 3, k % 3 ? 0xf4ecd8 : 0xe3d7bb, Math.random() * 0.06); }
  }
  /* SPARKLES (the owner, 2026-12-09: "the old piece bursts into sparkles"): small gold stars that fly out and up from
     a thing being built, and again as it lands. */
  function sparkle(x, y, r, up) {
    const h = hAt(x, y) + (up || 0), n = Math.min(22, 10 + Math.round(r));
    for (let k = 0; k < n; k++) { const a = k / n * 6.283 + Math.random() * 0.5, sp = 1.4 + r * (0.5 + Math.random() * 0.6);
      spawn(CELL.star, x + Math.cos(a) * r * 0.4, y + Math.sin(a) * r * 0.4, h + 0.5 + Math.random() * 0.8, Math.cos(a) * sp, Math.sin(a) * sp, 3 + Math.random() * 3.4, 5.5, 0.7, 1.2 + Math.random() * 0.9, 0.4, 0.75 + Math.random() * 0.5, 1, 30, k % 3 === 0 ? 0xffffff : k % 3 === 1 ? 0xffd84a : 0xffae3c, Math.random() * 0.08, 1); }
  }
  /* CONFETTI: for a thing worth a cheer (a place opens, an ace, a goal met) */
  const PARTY = [0xff7a1a, 0xffd84a, 0x7ed957, 0x4aa8ff, 0xff6fa3, 0xffffff];
  function party(x, y, n, up) {
    const h = hAt(x, y) + (up === undefined ? 1.5 : up);
    for (let k = 0; k < n; k++) { const a = Math.random() * 6.283, sp = 1.5 + Math.random() * 3.6; spawn(CELL.bit, x, y, h, Math.cos(a) * sp, Math.sin(a) * sp, 6 + Math.random() * 5, 9, 1.1, 1.4 + Math.random() * 0.7, 1, 1.3 + Math.random() * 0.7, 1, 30, PARTY[k % 6], Math.random() * 0.1, 1); }
  }
  /* A WORK RING PAYS OFF: a quick ring of stars off the ground */
  function twinkle(x, y, r, n) { const h = hAt(x, y); for (let k = 0; k < n; k++) { const a = k / n * 6.283; spawn(CELL.star, x + Math.cos(a) * r, y + Math.sin(a) * r, h + 0.15, Math.cos(a) * 0.7, Math.sin(a) * 0.7, 1.6 + Math.random(), 1.5, 0.6, 1.35, 0.4, 0.55 + Math.random() * 0.3, 1, 10, k % 2 ? 0xffffff : 0xffe680, k / n * 0.12, 1); } }
  const GRASS = [0x9be56f, 0x6cc24a, 0x4f9e3a, 0xc4f08a];
  function clip(x, y, n, vx, vy) { const h = hAt(x, y); for (let k = 0; k < n; k++) { const a = Math.random() * 6.283, sp = 0.6 + Math.random() * 1.6; spawn(Math.random() < 0.6 ? CELL.blade : CELL.bit, x + Math.cos(a) * 0.5, y + Math.sin(a) * 0.5, h + 0.35, vx + Math.cos(a) * sp, vy + Math.sin(a) * sp, 2.2 + Math.random() * 2.2, 8, 0.5, 1.5 + Math.random() * 0.8, 1.1, 0.5 + Math.random() * 0.3, 1, 4, GRASS[(Math.random() * 4) | 0]); } }
  /* what the renderer sees happen that the page wants to hear or feel (main.js onSeen): a club on a ball, a putt that drops, a
     hammer on a scaffold, a building landing */
  let tell = () => {};
  const SEE = { x: 0, y: 0 };
  function inView(x, y, pad) { const dx = x - target.x, dy = y + target.z; return Math.abs(dx * RTX + dy * RTY) < cam.right + pad && Math.abs((dx * UPX + dy * UPY) * Math.sin(ELEV)) < cam.top + pad; }
  /* a shot seen: grass at the strike, a white streak behind the ball, a puff where it comes down. SHOT holds the last stage
     told for each golfer, so each is told once and a day picked up half way replays none. */
  const SHOT = new Int16Array(256).fill(-1);
  function shotSeen(key, j, tt, HIT, q, ax, ay, bx, by, sl) {
    const at = j * 4 + (tt < HIT ? 0 : q < 1 ? 1 : 2), was = SHOT[key]; SHOT[key] = at;
    if (at % 4 === 1 && inView(ax, ay, 14)) { const h = Math.sin(q * Math.PI) * Math.min(7, sl * 0.3) + 0.14, x = ax + (bx - ax) * q, y = ay + (by - ay) * q; spawn(CELL.bit, x, y, hAt(x, y) + h, 0, 0, 0, 0, 0, 0.7, 0.25, 0.3, 0.75, 2, 0xffffff); }
    if (at === was || was !== at - 1) return;
    if (at % 4 === 1 && inView(ax, ay, 1)) { clip(ax, ay, 5, (bx - ax) / sl * 1.6, (by - ay) / sl * 1.6); tell('hit', ax, ay, sl); }
    if (at % 4 === 2 && inView(bx, by, 1)) for (let k = 0; k < 4; k++) spawn(CELL.puff, bx, by, hAt(bx, by) + 0.1, (Math.random() - 0.5) * 1.6, (Math.random() - 0.5) * 1.6, 0.7, 0, 2, 0.2, 0.5, 0.45, 0.7, 2, 0xe6efc8);
  }
  function puttSeen(key, turn, x, y) { const at = turn >= 1 ? -8 : turn > 0 ? -9 : -7, was = SHOT[key]; SHOT[key] = at; if (at === -8 && was === -9 && inView(x, y, 0)) { twinkle(x, y, 0.4, 5); tell('plop', x, y, 0); } }

  /* THE COURSE IS ALIVE. Smoke from the clubhouse chimney, birds going over, butterflies by day and fireflies after dark,
     ducks on the pond, sprinklers at dawn, clippings off the mower, dust behind the cart. None of it is the sim's: it
     reads the state and never writes it. Only what the camera can see is made. */
  const DUE = { site: 0, smoke: 0, clip: 0, dust: 0, spray: 0, bird: 6 }, FLOCK = { t: -1, n: 0, x: 0, y: 0, dir: 1, up: 0 }, MOWN = {}; let plotWas = 0, cutT = 0;
  function alive(S, time, dt, px, py, mx, my, moving) {
    if (CALM || !landReady) return;
    const p = S.player, h = hourOf(S), day = h >= 6 && h < 18.4, wind = 0.55;
    /* smoke */
    const ch = map.clubhouse;
    if ((DUE.smoke -= dt) <= 0) { DUE.smoke = 0.42; const cx = ch.x - 4.4, cy = ch.y + 1.6; if (inView(cx, cy, 5)) spawn(CELL.puff, cx, cy, hAt(ch.x, ch.y) + ch.h + 3.9 + ((L0 && L0['clubhouse:lv'] || 1) >= 8 ? 2.4 : 0), RTX * wind, RTY * wind, 1.1 + Math.random() * 0.3, 0, 0.12, 0.45, 1.75, 3.6, 0.6, 6, 0xf6f3ec); }
    /* the mower: clippings while a green, the putting green or a plot is being cut */
    let cut = false;
    for (const ord of S.open) { if (S.mow[ord] > (MOWN[ord] || 0)) cut = true; MOWN[ord] = S.mow[ord]; }
    if (S.pgMow > (MOWN.pg || 0)) cut = true; MOWN.pg = S.pgMow;
    const left = S.plot ? S.plot.left : 0; if (left < plotWas && p.mode === 'mower') { clip(mx, my, 14, 0, 0); tell('snip', mx, my, 0); } plotWas = left;
    if (cut) cutT = 0.25; cutT -= dt;
    if (cutT > 0 && p.mode === 'mower' && (DUE.clip -= dt) <= 0) { DUE.clip = 0.05; clip(mx, my, 3, 0, 0); }
    if (moving && (DUE.dust -= dt) <= 0) { const ride = p.mode !== 'walk'; DUE.dust = ride ? 0.09 : 0.24; spawn(CELL.puff, px - p.vx * 0.09, py - p.vy * 0.09, hAt(px, py) + 0.12, -p.vx * 0.06, -p.vy * 0.06, 0.5, 0, 1.5, ride ? 0.45 : 0.25, ride ? 1.2 : 0.55, ride ? 0.6 : 0.4, ride ? 0.5 : 0.4, 0, 0xe9e0c6); }
    /* sprinklers turn on the fairways before the gates open */
    if (S.phase === 'dawn' && (DUE.spray -= dt) <= 0) { DUE.spray = 0.03; let k = 0;
      for (const ord of S.open) { const ho = ctxOf.route.holes[ord], x = ho.tee.x + (ho.green.x - ho.tee.x) * 0.62, y = ho.tee.y + (ho.green.y - ho.tee.y) * 0.62; if (k > 1 || !inView(x, y, 4)) continue; k++;
        for (let q = 0; q < 3; q++) { const a = time * 1.5 + ord + q * 2.0944, sp = 3 + Math.random() * 2.2; spawn(CELL.drop, x, y, hAt(x, y) + 0.5, Math.cos(a) * sp, Math.sin(a) * sp, 4 + Math.random(), 7.5, 0.1, 1, 0.8, 1.15, 0.9, 4, 0xe4f6ff, 0, 1); } } }
    /* birds: a few go over, now and then, with their shadows on the grass */
    if (day && FLOCK.t < 0 && (DUE.bird -= dt) <= 0) { FLOCK.t = 0; FLOCK.n = 3 + ((Math.random() * 3) | 0); FLOCK.dir = Math.random() < 0.5 ? 1 : -1; FLOCK.x = target.x; FLOCK.y = -target.z; FLOCK.up = (Math.random() - 0.3) * cam.top * 0.8; FLOCK.reach = cam.right + 6; DUE.bird = 14 + Math.random() * 14; }
    if (FLOCK.t >= 0) { FLOCK.t += dt; const along = -FLOCK.reach + FLOCK.t * 5.2; if (along > FLOCK.reach + 6) FLOCK.t = -1;
      else for (let k = 0; k < FLOCK.n; k++) { const row = (k + 1) >> 1, side = k & 1 ? 1 : -1, a = (along - row * 1.5) * FLOCK.dir, u = FLOCK.up + side * row * 1.15 + along * 0.16 + Math.sin(time * 0.9 + k) * 0.25, x = FLOCK.x + RTX * a + UPX * u, y = FLOCK.y + RTY * a + UPY * u, g = hAt(x, y);
        lay(CELL.shade, x, y, g + 0.1, 1.4, 0.2, 0, 0, 0.1, 0.05, true); lay(Math.sin(time * 9 + k * 1.3) > (k % 2 ? 0.1 : -0.2) ? CELL.birdUp : CELL.birdDn, x, y, g + 8.5, 1, 1, 0, 1, 1, 1, false); } }
    /* butterflies, and fireflies once the light goes: a home here and there on the land, never stored */
    if (zoom < 18) { const G = 7.5, gx = Math.round(target.x / G), gy = Math.round(-target.z / G);
      for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) { const q = hash((gx + i) * 57 + (gy + j) * 131 + 9), n = day ? (q < 0.3 ? 1 : 0) : q < 0.75 ? 2 : 0;
        for (let k = 0; k < n; k++) { const w = q * 40 + k * 9, x = (gx + i) * G + Math.sin(time * 0.43 + w) * 2.4 + Math.sin(time * 1.9 + w) * 0.35, y = (gy + j) * G + Math.cos(time * 0.37 + w * 1.7) * 2.4, g = hAt(x, y) + 1 + Math.sin(time * 1.3 + w) * 0.4;
          if (day) { const c = (w * 7 | 0) % 3; lay(Math.sin(time * 15 + w) > 0 ? CELL.flyOpen : CELL.flyShut, x, y, g, 1, 1, 0, 1, c === 0 ? 0.85 : c === 1 ? 0.55 : 1, c === 0 ? 0.3 : c === 1 ? 0.25 : 1, false); }
          else { const f = Math.max(0, Math.sin(time * 1.6 + w * 3)); if (f > 0.05) { lay(CELL.glow, x, y, g, 2, f * 0.22, 2, 0.95, 1, 0.45, true); lay(CELL.glow, x, y, g, 0.5, f, 2, 1, 1, 0.6, true); } } } } }
    /* two ducks go round the pond */
    const po = map.pond === undefined ? { x: 22.5, y: 49.5, r: 5.5 } : map.pond;
    if (po && inView(po.x, po.y, po.r)) for (let k = 0; k < 2; k++) { const a = time * (k ? -0.13 : 0.16) + k * 2.4, r = po.r * (k ? 0.36 : 0.52), x = po.x + Math.cos(a) * r, y = po.y + Math.sin(a) * r, vx = -Math.sin(a) * (k ? -1 : 1), vy = Math.cos(a) * (k ? -1 : 1), g = hAt(po.x, po.y) + 0.2, w = (time * 0.7 + k * 0.5) % 1;
      lay(CELL.ring, x, y, g, 1 + w * 1.2, 0.4 * (1 - w), 1, 0.8, 0.95, 1, false); lay(vx * RTX + vy * RTY > 0 ? CELL.duckR : CELL.duckL, x, y, g + 0.2, 1, 1, 3, 1, 1, 1, false); }
  }
  let ctxOf = null;
  /* THE PINS FLY THEIR FLAGS, three frames of cloth on the breeze (still, for a player who asked for less motion) */
  const PINS = [];
  /* the clubhouse's flag, from level 7, in the club's colour: its pole is in the picture, its cloth flies here */
  function clubFlag(time) { const lv = L0 && L0['clubhouse:lv'] || 1, ch = map.clubhouse; if (lv < 7 || !wsDone('clubhouse' + (lv <= 5 ? 'a' : 'b')) || wsOver.value || !inView(ch.x, ch.y + 9, 8)) return;
    const h = hAt(ch.x, ch.y) + 4.6 + (lv >= 8 ? 2.4 : 0) + 5.9 + 2.5, o = 0.66; lay(CELL.flag + (CALM ? 0 : Math.floor(time * 5) % 3), ch.x - 0.6 + RTX * o, ch.y + 0.2 + RTY * o, h - 0.55, 2, 1, 1, (club >> 16 & 255) / 255, (club >> 8 & 255) / 255, (club & 255) / 255, false); }
  function pins(time) { clubFlag(time); for (let i = 0; i < PINS.length; i += 3) { const x = PINS[i], y = PINS[i + 1], c = PINS[i + 2]; if (wsOver.value) { lay(CELL.flag, x, y, hAt(x, y), 0.9 / bitSc.value, 1, 30, (c >> 16 & 255) / 255, (c >> 8 & 255) / 255, (c & 255) / 255, true); continue; }
    if (!inView(x, y, 3)) continue; const o = 0.32; lay(CELL.flag + (CALM ? 0 : Math.floor(time * 5 + x) % 3), x + RTX * o, y + RTY * o, hAt(x, y) + 2.68, 1, 1, 1, (c >> 16 & 255) / 255, (c >> 8 & 255) / 255, (c & 255) / 255, false); } }
  /* once a frame: move the pool, set the living things down, and hand the one draw call its count */
  function bitsDraw(S, ctx, time, dt, snap, px, py, mx, my, moving) {
    nBit = 0; ctxOf = ctx;
    pins(time); if (!snap) { bitStep(dt); alive(S, time, dt, px, py, mx, my, moving); }
    if (pxTarget) bitRes.set(pxTarget.width, pxTarget.height); else bitRes.set(viewW, viewH); bitSc.value = pxTarget ? pplScale.value : 1;
    const g = bits.geometry; g.instanceCount = nBit; bits.visible = nBit > 0;
    if (nBit) for (const n of ['iPos', 'iA', 'iC']) { const at = g.attributes[n]; at.clearUpdateRanges(); at.addUpdateRange(0, nBit * at.itemSize); at.needsUpdate = true; }
  }
  const greenAt = {}, greenMat = PIXEL ? land.clubTurf(new THREE.MeshLambertMaterial({ vertexColors: true })) : null; let greenF = null;
  /* THE MOWING MARK (the owner, 2026-11-30: "take the exact shape of the green"): an orange edge round each green, in
     its own shape, and an orange fill in the same shape that grows from the cup as you cut. Drawn over the turf. */
  const mowEdgeMat = new THREE.MeshBasicMaterial({ color: C.accent, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -8, toneMapped: false, side: THREE.DoubleSide });
  const mowFillMat = new THREE.MeshBasicMaterial({ color: C.accent, transparent: true, opacity: 0.5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -7, polygonOffsetUnits: -7, toneMapped: false, side: THREE.DoubleSide });
  const goalEdgeMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -8, toneMapped: false, side: THREE.DoubleSide });
  const mowAt = {};
  const waterMat = new THREE.MeshPhongMaterial({ color: 0x2a7fc0, specular: 0xffffff, shininess: 120, transparent: true, opacity: 0.42, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5 });
  /* the water ripples: its surface tilts in small moving waves, so the sun's glints drift across it */
  const waterTime = { value: 0 }, waterLight = { value: new THREE.Vector3(1, 1, 1) };
  waterMat.onBeforeCompile = sh => {
    sh.uniforms.uTime = waterTime;
    sh.vertexShader = 'varying vec2 vWater;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vWater = (modelMatrix * vec4(transformed, 1.0)).xz;');
    sh.fragmentShader = 'uniform float uTime;\nvarying vec2 vWater;\n' + sh.fragmentShader.replace('#include <normal_fragment_begin>',
      '#include <normal_fragment_begin>\n  vec2 wq = vWater * 1.7;\n  normal = normalize(normal + vec3(sin(wq.x + uTime * 1.3) * 0.12 + sin(wq.y * 1.6 - uTime) * 0.08, 0.0, cos(wq.y + uTime * 1.1) * 0.12 + sin(wq.x * 1.3 + uTime * 0.7) * 0.06));');
    /* the pixel picture's water: no gloss, only short glints of a paler blue on the screen's own grid, each coming and going */
    if (PIXEL) sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', `vec2 gh = vec2(vWater.x - vWater.y, vWater.x + vWater.y) * 0.70710678, gc = floor(gh / vec2(0.344, 0.14)); float gn = fract(sin(dot(gc, vec2(127.1, 311.7))) * 43758.5453), gt = fract(uTime * 0.16 + gn * 37.0);
      float glint = step(gn, opacity > 0.5 ? 0.04 : 0.065) * step(gt, 0.6); outgoingLight = mix(vec3(0.04, 0.3, 0.52) * wLight, vec3(0.3, 0.62, 0.85) * wLight, glint); diffuseColor.a = mix(opacity > 0.5 ? 0.5 : 0.3, 0.75, glint);
      #include <opaque_fragment>`).replace('void main() {', 'uniform vec3 wLight;\nvoid main() {');
    if (PIXEL) sh.uniforms.wLight = waterLight;
  };
  /* THE SEA (a property with a shore, land.coast): one sheet of the same rippling glass, just under the beach, out to
     the horizon. It has no depth offset: a pond's surface is pulled toward the eye to sit on its bed, and a sheet this
     wide pulled the same way would lie over the land at a low angle. Made once: the shore never moves. */
  if (land.coast) {
    const seaMat = new THREE.MeshPhongMaterial({ color: 0x2a7fc0, specular: 0xffffff, shininess: 120, transparent: true, opacity: 0.55, depthWrite: false });
    seaMat.onBeforeCompile = waterMat.onBeforeCompile;
    /* only where the sea is: from the shore line out. Low ground inland is below the sheet's height and must stay dry. */
    const E = land.bounds, FS = 900, FX = E.X0 + E.W + FS, FY = E.Y0 + E.D + FS, h = -0.2, cs = land.coast, pos = [], nor = [];
    const quad = (ax, ay, bx, by, cx, cy, dx, dy) => { pos.push(ax, h, -ay, bx, h, -by, cx, h, -cy, ax, h, -ay, cx, h, -cy, dx, h, -dy); for (let i = 0; i < 6; i++) nor.push(0, 1, 0); };
    /* the shore runs east along the north to the corner (its most north-easterly point), then south down the east */
    let k = 0; for (let i = 1; i < cs.length; i++) if (cs[i].x + cs[i].y > cs[k].x + cs[k].y) k = i;
    quad(cs[0].x - FS, cs[0].y, cs[0].x, cs[0].y, cs[0].x, FY, cs[0].x - FS, FY);
    for (let i = 1; i < cs.length; i++) { const a = cs[i - 1], c = cs[i]; if (i <= k) quad(a.x, a.y, c.x, c.y, c.x, FY, a.x, FY); else quad(a.x, a.y, c.x, c.y, FX, c.y, FX, a.y); }
    quad(cs[k].x, cs[k].y, FX, cs[k].y, FX, FY, cs[k].x, FY);
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    seaMat.side = THREE.DoubleSide;
    const sea = new THREE.Mesh(geo, seaMat); sea.frustumCulled = false; sea.renderOrder = 1; sea.userData.flat = true; scene.add(sea);
  }
  let mapK = 0, world = null, labels = null, zoom = 14, viewW = 1, viewH = 1, dpr = 1;

  const k = cfg.shot.yardsPerUnit;

  /* ---- instanced things ---- */
  const flat = g => { g.rotateX(-Math.PI / 2); return g; };
  const lam = o => new THREE.MeshLambertMaterial(o);
  const greens = instanced(flat(new THREE.CircleGeometry(1, 28)), lam({}), 18, scene);
  const rings = instanced(flat(new THREE.RingGeometry(0.84, 1, 36)), new THREE.MeshBasicMaterial({ polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 }), 48, scene);
  const fills = instanced(flat(new THREE.CircleGeometry(1, 28)), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 }), 128, scene);
  const shadows = instanced(flat(new THREE.CircleGeometry(1, 16)), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.16, depthWrite: false, polygonOffset: PIXEL, polygonOffsetFactor: -2.5, polygonOffsetUnits: -2 }), 120, scene);
  /* A RING, A PAD AND ITS NAME SHOW THROUGH WHAT STANDS IN FRONT OF THEM: each is drawn a second time, fainter, only where a picture
     hides it (the depth test turned round), after the pictures and before the people. The two share their shapes and colours. */
  const through = (o) => Object.assign(o, { transparent: false, blending: THREE.CustomBlending, depthFunc: THREE.GreaterDepth, depthWrite: false, toneMapped: false });   // not `transparent`, so it takes its turn by renderOrder among the solid things
  const ghostOf = (m, n, op) => { const g = new THREE.InstancedMesh(m.geometry, through(new THREE.MeshBasicMaterial({ opacity: op })), n); g.instanceMatrix = m.instanceMatrix; g.instanceColor = m.instanceColor; g.frustumCulled = false; g.count = 0; g.renderOrder = -2; g.userData.flat = true; g.layers.set(1); g.visible = false; scene.add(g); return g; };
  const ringsX = ghostOf(rings, 48, 0.8), fillsX = ghostOf(fills, 128, 0.42);
  function ghostFlat(m, op) { const g = new THREE.BufferGeometry(); g.setAttribute('position', m.geometry.attributes.position); g.setAttribute('uv', m.geometry.attributes.uv); g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(m.geometry.attributes.position.count * 4).fill(1), 4)); const x = new THREE.Mesh(g, through(new THREE.MeshBasicMaterial({ map: m.material.map, vertexColors: true, opacity: op, side: THREE.DoubleSide }))); x.frustumCulled = false; x.renderOrder = -2; x.userData.flat = true; x.layers.set(1); m.add(x); m.userData.ghost = g.attributes.color; return x; }
  /* how strongly: only close by, so far pads do not hang about on the roofs */
  const ghostNear = d => d < 8 ? 1 : d > 14 ? 0 : (14 - d) / 6;
  const bodies = instanced(new THREE.CapsuleGeometry(0.34, 0.5, 3, 8), lam({}), 96, scene);
  const heads = instanced(new THREE.SphereGeometry(0.4, 10, 8), lam({}), 96, scene);
  /* THE PEOPLE. One figure for everyone on the property (you, the golfers, the staff): a rounded body, a big
     head under a cap, two arms and two legs that swing as they walk, and a club in the hands on a shot. Each
     part is one instanced mesh, so a full tee sheet is seven draw calls, and every figure casts a shadow. */
  const FIG = 120, FS = 1.05;        // FS: a person stands about a third of the clubhouse wall (the owner, 2026-11-30: people were too big)
  /* THE PARTS OF A PERSON, one instanced mesh each. A set is made twice: for the course (FIG people) and for one
     portrait (people.portrait), so a profile picture is the same person drawn by the same code. */
    const hsh = (s, k) => { let x = Math.imul((s | 0) * 2654435761 + k * 40503 | 0, 2246822519); x ^= x >>> 15; x = Math.imul(x, 3266489917); x ^= x >>> 13; return (x >>> 0) / 4294967296; };
  /* CLOTH AND HAIR have a grain (the owner, 2026-12-04: "more organicness and texture"): a knit for what is worn and
     strands for hair, drawn once on a small canvas and tinted by each person's own colors. Nothing here is random. */
  const grain = (hair) => {
    const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
    g.fillStyle = '#fff'; g.fillRect(0, 0, 64, 64);
    if (hair) { for (let x = 0; x < 64; x++) { const v = hsh(x, 91), w = hsh(x >> 2, 92); g.fillStyle = 'rgba(0,0,0,' + (0.05 + v * 0.16 + (w < 0.25 ? 0.14 : 0)).toFixed(3) + ')'; g.fillRect(x, 0, 1, 64); }
      for (let k = 0; k < 40; k++) { g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(Math.floor(hsh(k, 93) * 64), Math.floor(hsh(k, 94) * 64), 1, 6 + Math.floor(hsh(k, 95) * 14)); } }
    else { for (let y = 0; y < 64; y += 4) { g.fillStyle = 'rgba(0,0,0,0.10)'; g.fillRect(0, y, 64, 1); g.fillStyle = 'rgba(255,255,255,0.5)'; g.fillRect(0, y + 1, 64, 1); }
      for (let x = 0; x < 64; x += 4) { g.fillStyle = 'rgba(0,0,0,0.07)'; g.fillRect(x, 0, 1, 64); }
      for (let k = 0; k < 220; k++) { g.fillStyle = 'rgba(0,0,0,' + (hsh(k, 96) * 0.07).toFixed(3) + ')'; g.fillRect(Math.floor(hsh(k, 97) * 64), Math.floor(hsh(k, 98) * 64), 2, 2); } }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(hair ? 3 : 7, hair ? 1 : 7); t.anisotropy = 4; return t;
  };
  const KNIT = grain(false), STRAND = grain(true);
  const lathe = (pts, seg) => new THREE.LatheGeometry(pts.map(q => new THREE.Vector2(q[0], q[1])), seg);
  /* a head is not a ball: the jaw narrows to a chin */
  const headGeo = (ws, hs) => { const g = new THREE.SphereGeometry(0.4, ws, hs), q = g.attributes.position;
    for (let k = 0; k < q.count; k++) { const y = q.getY(k); if (y < 0) { const t = -y / 0.4, t2 = t * t; q.setXYZ(k, q.getX(k) * (1 - 0.2 * t2), y * 1.05, q.getZ(k) * (1 - 0.1 * t2)); } }
    return g; };
  /* a tuft of hair is a lump, not a ball */
  const tuftGeo = (ws, hs) => { const g = new THREE.SphereGeometry(0.16, ws, hs), q = g.attributes.position;
    for (let k = 0; k < q.count; k++) { const x = q.getX(k), y = q.getY(k), z = q.getZ(k), m = 1 + 0.16 * Math.sin(x * 31 + 1) * Math.sin(y * 27 + 2) + 0.1 * Math.sin(z * 37); q.setXYZ(k, x * m, y * m, z * m); }
    g.computeVertexNormals(); return g; };
  function figSet(cap, sc, detail) {
    const mk = (geo, n, opt) => instanced(geo, lam(opt || {}), n, sc);
    /* hair is two shells that fit the head: a cap over the top, and a wrap round the back and sides that leaves the face open */
    const wrap = new THREE.SphereGeometry(0.43, detail ? 18 : 10, detail ? 8 : 4, Math.PI / 2 + 0.92, Math.PI * 2 - 1.84, Math.PI * 0.24, Math.PI * 0.47);
    const arm = new THREE.BoxGeometry(0.024, 0.03, 0.43); arm.translate(0, 0, -0.215); arm.rotateY(-0.33);
    const smile = new THREE.TorusGeometry(0.09, 0.022, 5, 10, Math.PI); smile.rotateZ(Math.PI);
    const lash = new THREE.BoxGeometry(0.075, 0.022, 0.02); lash.rotateZ(0.6);
    const seg = detail ? 18 : 9;
    /* a body with hips, a chest and shoulders; limbs that taper to the wrist and the ankle */
    const body = lathe([[0, -0.54], [0.22, -0.53], [0.31, -0.44], [0.335, -0.25], [0.33, -0.05], [0.355, 0.12], [0.37, 0.24], [0.34, 0.33], [0.24, 0.4], [0.12, 0.44], [0, 0.45]], seg);
    const armG = lathe([[0, -0.315], [0.08, -0.3], [0.092, -0.2], [0.108, 0], [0.125, 0.2], [0.115, 0.29], [0, 0.315]], detail ? 12 : 6);
    const legG = lathe([[0, -0.36], [0.115, -0.34], [0.122, -0.2], [0.14, 0], [0.16, 0.2], [0.15, 0.33], [0, 0.36]], detail ? 12 : 6);
    const set = { n: 0, clubs: 0, cap, detail: !!detail,
      torso: mk(body, cap, { map: KNIT }), head: mk(headGeo(detail ? 24 : 11, detail ? 16 : 8), cap),
      dome: mk(new THREE.SphereGeometry(0.42, detail ? 18 : 11, detail ? 6 : 4, 0, Math.PI * 2, 0, Math.PI / 2), cap, { map: KNIT }), brim: mk(new THREE.CylinderGeometry(0.3, 0.3, 0.05, detail ? 14 : 8, 1, false, -Math.PI / 2, Math.PI), cap, { map: KNIT }),
      leg: mk(legG, cap * 2), arm: mk(armG, cap * 2), club: mk(new THREE.CylinderGeometry(0.035, 0.035, 1.15, 6), cap),
      /* what makes one person not another: the hair (a cap, a wrap, tufts that give it body, and what hangs behind),
         a beard, ears, a nose, eyes, a hat's crown and wide brim, a stripe or a collar */
      hair: mk(new THREE.SphereGeometry(0.435, detail ? 18 : 10, detail ? 5 : 3, 0, Math.PI * 2, 0, Math.PI * 0.31), cap, { map: STRAND }), wrap: mk(wrap, cap, { side: THREE.DoubleSide, map: STRAND }),
      tuft: mk(detail ? tuftGeo(12, 9) : tuftGeo(6, 4), cap * TUFTS, { map: STRAND }), blob: mk(new THREE.SphereGeometry(0.3, detail ? 14 : 7, detail ? 10 : 5), cap * 2, { map: STRAND }),
      ear: mk(new THREE.SphereGeometry(0.085, detail ? 10 : 6, detail ? 8 : 5), cap * 2), nose: mk(new THREE.SphereGeometry(0.062, detail ? 10 : 7, detail ? 8 : 5), cap), eye: mk(new THREE.SphereGeometry(0.052, detail ? 10 : 6, detail ? 8 : 5), cap * 2),
      lens: mk(new THREE.CircleGeometry(0.105, detail ? 20 : 8), cap * 2), specs: mk(new THREE.BoxGeometry(0.66, 0.13, 0.05), cap),
      crown: mk(new THREE.CylinderGeometry(0.33, 0.45, 0.32, detail ? 16 : 9), cap, { map: KNIT }), wide: mk(new THREE.CylinderGeometry(0.62, 0.62, 0.04, detail ? 18 : 11), cap, { map: KNIT }),
      stripe: mk(new THREE.CylinderGeometry(0.375, 0.375, 0.13, detail ? 18 : 10, 1, true), cap, { side: THREE.DoubleSide }),
      /* sleeves and the legs of shorts (four to a person), hands, shoes */
      cuff: mk(lathe([[0, 0.17], [0.09, 0.16], [0.145, 0.1], [0.158, -0.02], [0.166, -0.15]], detail ? 14 : 8), cap * 4, { map: KNIT, side: THREE.DoubleSide }), hand: mk(new THREE.SphereGeometry(0.125, detail ? 10 : 6, detail ? 8 : 5), cap * 2), shoe: mk(new THREE.SphereGeometry(0.15, detail ? 12 : 7, detail ? 8 : 5), cap * 2),
      /* what a golfer carries and wears: a skirt, a band round the head, a towel at the hip */
      skirt: mk(new THREE.CylinderGeometry(0.3, 0.47, 0.42, detail ? 18 : 10, 1, true), cap, { side: THREE.DoubleSide, map: KNIT }),
      band: mk(new THREE.CylinderGeometry(0.447, 0.452, 0.085, detail ? 20 : 12, 1, true), cap, { side: THREE.DoubleSide, map: KNIT }), towel: mk(new THREE.BoxGeometry(0.16, 0.34, 0.035), cap, { map: KNIT }) };
    /* the close-up only: the whites of the eyes, lids, brows, a mouth, cheeks, freckles, a watch, and glasses with rims
       and arms over the ears */
    if (detail) Object.assign(set, { white: mk(new THREE.SphereGeometry(0.088, 14, 10), cap * 2), brow: mk(new THREE.BoxGeometry(0.15, 0.036, 0.04), cap * 2), mouth: mk(smile, cap, { side: THREE.DoubleSide }),
      cheek: mk(new THREE.SphereGeometry(0.07, 10, 8), cap * 2), rim: mk(new THREE.TorusGeometry(0.105, 0.017, 6, 24), cap * 2), temple: mk(arm, cap * 2, { side: THREE.DoubleSide }),
      pupil: mk(new THREE.SphereGeometry(0.028, 8, 6), cap * 2), glint: mk(new THREE.SphereGeometry(0.014, 6, 5), cap * 2, { emissive: 0xffffff }), lash: mk(lash, cap * 2, { side: THREE.DoubleSide }),
      maw: mk(new THREE.CircleGeometry(0.1, 14, Math.PI, Math.PI), cap), teeth: mk(new THREE.BoxGeometry(0.13, 0.034, 0.012), cap), stud: mk(new THREE.SphereGeometry(0.03, 6, 5), cap * 2),
      lid: mk(new THREE.SphereGeometry(0.094, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2), cap * 2), dot: mk(new THREE.SphereGeometry(0.012, 5, 4), cap * 6), watch: mk(new THREE.CylinderGeometry(0.108, 0.108, 0.055, 12), cap) });
    return set;
  }
  const TUFTS = 7;
  const SETKEYS = ['torso', 'head', 'dome', 'brim', 'leg', 'arm', 'club', 'hair', 'wrap', 'tuft', 'blob', 'ear', 'nose', 'eye', 'lens', 'specs', 'crown', 'wide', 'stripe', 'white', 'brow', 'mouth', 'cheek', 'rim', 'temple', 'cuff', 'hand', 'shoe', 'pupil', 'glint', 'lash', 'maw', 'teeth', 'stud',
    'skirt', 'band', 'towel', 'lid', 'dot', 'watch'];
  const PER = { leg: 2, arm: 2, blob: 2, ear: 2, eye: 2, lens: 2, white: 2, brow: 2, cheek: 2, rim: 2, temple: 2, tuft: TUFTS, cuff: 4, hand: 2, shoe: 2, pupil: 2, glint: 2, lash: 2, stud: 2, lid: 2, dot: 6 };
  const W = figSet(FIG, scene);
  let F = W, level = false;          // the set being drawn into, and whether the ground is level under it (a portrait)
  const hue = h => new THREE.Color(h);
  const SKINS = [0xf6d7b8, 0xf2c9a0, 0xd9a273, 0xb9805a, 0x8f5a3c, 0x6b4430].map(hue), PANTS = [0x2f3b52, 0xcbb994, 0x4a5568, 0xf2efe6, 0x5b4636, 0x22262b].map(hue);
  const CAPS = [0xffffff, 0xe5483b, 0x2f6fd0, 0xf2c230, 0x2c3540, 0x35c26b].map(hue), cClub = hue(0xd9dee2);
  const HAIRS = [0x1f1a17, 0x3b2a1e, 0x6b4a2f, 0x9a6b3f, 0xd9b36a, 0xa8452a, 0x9a9a98, 0xe8e6e0].map(hue), HAIRN = { black: 0, dark: 1, brown: 2, light: 3, blonde: 4, red: 5, grey: 6, white: 7 };
  const TOPS = [0x3d7fd9, 0xd94f4f, 0xe0a030, 0x8a5fd0, 0x2fa89a, 0xe07ab0, 0xf4f1e6, 0x2f3b52, 0x7fbf5a, 0xff8f5a].map(hue);
  const cHero = hue(0xff7a1a), cHeroCap = hue(0xfffaf0), cStaff = hue(0x2f8a5a), cStaffCap = hue(0x1f5c3c), cShade = hue(0x1d2329), cWhite2 = hue(0xffffff), cMouth = hue(0x6b2f2a), cBlush = hue(0xff8f8f), cGold = hue(0xf2c230), cTeeth = hue(0xfffdf5), cTrim = hue(0xfdfbf4);
  /* WHO SOMEBODY IS, from a number (the owner, 2026-12-03: "not just ... changing shirt colors"). Skin, hair and its
     color, a beard, glasses, a hat, how tall and how broad, a shirt and what is on it, pants. The same number is the
     same person everywhere: on the course, in a portrait, on a card. A regular's is hand picked (config cast `face`). */
  const pickW = (r, list) => { let t = 0; for (const e of list) t += e[1]; let v = r * t; for (const e of list) { v -= e[1]; if (v < 0) return e[0]; } return list[0][0]; };
  const FACES = {}; for (const c of (cfg.regulars && cfg.regulars.cast) || []) if (c.face) FACES[c.look] = c.face;
  for (const k in cfg.townsfolk || {}) FACES[cfg.townsfolk[k].look] = cfg.townsfolk[k].face;
  const EYES = [0x5a3a22, 0x5a3a22, 0x6b4a2a, 0x2f251d, 0x3f7fbf, 0x4f8f5a, 0x8a6a3a].map(hue), SHOES = [0xfdfbf4, 0xfdfbf4, 0x2c2f36, 0x6b4a2f, 0xe8e2d0].map(hue);
  const LOOKS = new Map();
  /* the colors worked out from the ones picked: hair a little lighter and darker (so it has body), a nose and cheeks off the skin */
  function shades(a) {
    a.hairL = a.hairC.clone().multiplyScalar(1.22); a.hairD = a.hairC.clone().multiplyScalar(0.84);
    a.skinD = a.skin.clone().multiplyScalar(0.9); a.skinF = a.skin.clone().multiplyScalar(0.74); a.lidC = a.skin.clone().multiplyScalar(0.95); a.cheek = a.skin.clone().lerp(cBlush, a.blush ? 0.42 : 0.16);
    return a;
  }
  function lookA(seed, over) {
    const key = seed + (over ? '|' + over.k : '');
    let a = LOOKS.get(key);
    if (a) return a;
    const r = k => hsh(seed, k), fem = r(1) < 0.42, old = r(2) < 0.22;
    a = { skin: SKINS[Math.floor(r(3) * SKINS.length)], h: 0.93 + r(4) * 0.15, w: 0.9 + r(5) * 0.26,
      hair: fem ? pickW(r(6), [['long', 4], ['pony', 4], ['bun', 2], ['short', 2], ['afro', 1]]) : pickW(r(6), [['short', 6], ['bald', 1.4], ['balding', old ? 3 : 0.8], ['flat', 2], ['afro', 1], ['long', 1]]),
      hairC: HAIRS[old ? 6 + Math.floor(r(7) * 2) : Math.floor(r(7) * 6)],
      beard: fem ? 'none' : pickW(r(8), [['none', 6], ['full', 2], ['tache', 2], ['goatee', 1]]),
      specs: pickW(r(9), [['none', 7], ['glasses', 2], ['shades', 2]]),
      hat: pickW(r(10), [['cap', 4], ['none', 3], ['visor', 2], ['bucket', 1.2], ['flatcap', 0.8], ['cowboy', 0.3]]), hatC: CAPS[Math.floor(r(11) * CAPS.length)],
      shirt: TOPS[Math.floor(r(12) * TOPS.length)], top: pickW(r(13), [['plain', 4], ['stripe', 3], ['collar', 3], ['vest', 1.5]]), topC: r(14) < 0.5 ? cTrim : TOPS[Math.floor(r(15) * TOPS.length)],
      pants: PANTS[Math.floor(r(16) * PANTS.length)], brow: (r(17) - 0.5) * 0.5, mouth: pickW(r(18), [['smile', 5], ['grin', 3], ['flat', 2], ['smirk', 2]]), blush: fem || r(19) < 0.3,
      fem, eyeC: EYES[Math.floor(r(20) * EYES.length)], shorts: r(21) < 0.42, shoe: SHOES[Math.floor(r(22) * SHOES.length)], glove: r(23) < 0.6, stud: fem && r(24) < 0.5, belly: 0.82 + r(25) * 0.24,
      seed, nose: Math.floor(r(26) * 4), freckles: r(27) < 0.2, lidA: 0.2 + r(28) * 0.16 + (old ? 0.08 : 0), watch: r(29) < 0.4, towel: r(30) < 0.22, band: r(31) < 0.3, skirtR: r(32) };
    const f = FACES[seed];
    if (f) { if (f.hair) a.hair = f.hair; if (f.hairC) a.hairC = HAIRS[HAIRN[f.hairC]]; if (f.beard) a.beard = f.beard; if (f.specs) a.specs = f.specs; if (f.hat) a.hat = f.hat; if (f.skin != null) a.skin = SKINS[f.skin];
      if (f.h) a.h = f.h; if (f.w) a.w = f.w; if (f.top) a.top = f.top; if (f.shirt != null) a.shirt = TOPS[f.shirt]; if (f.hatC != null) a.hatC = CAPS[f.hatC]; }
    if (f) { if (f.mouth) a.mouth = f.mouth; if (f.brow != null) a.brow = f.brow; if (f.fem != null) { a.fem = f.fem; a.stud = f.fem && a.stud; } if (f.shorts != null) a.shorts = f.shorts; }
    a.skirt = a.fem && a.skirtR < 0.4; if (a.hair === 'bald' || a.hair === 'balding') a.band = false;
    if (f) for (const k of ['band', 'glove', 'towel', 'watch', 'skirt', 'freckles']) if (f[k] != null) a[k] = f[k];
    if (a.skirt) a.shorts = true;
    if (over) a = Object.assign({}, a, over.v, { bare: true });   // the staff, and anyone dressed by the game, carry no club
    shades(a);
    LOOKS.set(key, a);
    return a;
  }
  /* the staff uniform over whoever wears it, and the player's own clothes (S.wardrobe) over the player */
  const UNIFORM = { k: 'staff', v: { shirt: cStaff, top: 'collar', topC: cTrim, hat: 'cap', hatC: cStaffCap, pants: PANTS[0], shorts: false, skirt: false, glove: false, towel: false, band: false, shoe: SHOES[2] } };
  /* people with nothing in their hands who are not staff (the crowd), the caddies in a white bib with the club's colour across it, and the caddie master in his jacket */
  const EMPTY = { k: 'idle', v: {} }, CADDIES = new Map();
  function caddieWear(master) { const k = 'caddie' + (master ? 'm' : club); let u = CADDIES.get(k); if (!u) CADDIES.set(k, u = { k, v: Object.assign({}, UNIFORM.v, master ? { shirt: hue(0x24405a), topC: cTrim, hatC: hue(0x2f8a5a) } : { shirt: cTrim, top: 'stripe', topC: hue(club), hatC: hue(0x2f8a5a), pants: PANTS[5] }) }); return u; }
  const BOOTS = [0xfdfbf4, 0xb98a5a, 0x7a4a26, 0x2c2f36, 0xe9b93a].map(hue);   // sneakers, tan, brown leather, black, gold
  let gearKey = '', gearNow = null;
  function gearOf(S) {
    /* BOOTS ARE ON YOUR FEET (the owner, 2026-12-11: "Upgrading boots causes a flower pot to be built?"). They were a pair
       of boxes set down by the clubhouse, a level at a time. Now the upgrade is the pair you wear: better leather every two levels. */
    const boots = Math.min(BOOTS.length - 1, ((S.levels && S.levels.boots | 0) || 1) - 1 >> 1);
    const w = S.wardrobe && S.wardrobe.wear, key = (w ? JSON.stringify(w) : '') + boots;
    if (gearNow && key === gearKey) return gearNow;
    const pick = (slot, fb) => { const it = w && cfg.wardrobe.items.find(i => i.slot === slot && i.id === w[slot]); return it && it.color != null ? hue(it.color) : fb; };
    const vest = w && w.vest !== 'none' ? pick('vest', null) : null, hat = w ? w.hat : 'cap';
    gearKey = key;
    gearNow = { skin: pick('skin', SKINS[1]), h: 1, w: 1, hair: 'short', hairC: HAIRS[2], beard: 'none', specs: w && w.glasses === 'shades' ? 'shades' : w && w.glasses === 'aviators' ? 'aviators' : 'none',
      hat: hat === 'nohat' ? 'none' : hat, hatC: pick('hatColor', cHeroCap), shirt: pick('shirt', cHero), top: vest ? 'vest' : 'plain', topC: vest || cTrim, pants: pick('pants', PANTS[0]), brow: 0, mouth: 'grin', blush: false, fem: false, eyeC: EYES[0], shorts: false, shoe: BOOTS[boots], glove: true, stud: false, belly: 0.86, seed: 250, nose: 0, freckles: false, lidA: 0.22, watch: true, towel: false, band: false, skirt: false };
    gearNow.bare = true;
    shades(gearNow);
    return gearNow;
  }
  const mA = new THREE.Matrix4(), mB = new THREE.Matrix4(), mC = new THREE.Matrix4();
  let fh = 1, fw = 1;                 // the height and breadth of the figure being drawn
  /* one part: at the figure's base, turned to its heading, hung from a pivot, swung, then offset and scaled */
  function partAt(mesh, i, bx, by, bz, yaw, px, py, pz, rx, rz, ox, oy, oz, sx, sy, sz, color) {
    if (!mesh) return;
    mA.makeRotationY(yaw); mA.setPosition(bx, by, bz);
    mB.makeScale(FS * fw, FS * fh, FS * fw); mA.multiply(mB);
    mB.makeTranslation(px, py, pz); mA.multiply(mB);
    if (rz) { mB.makeRotationZ(rz); mA.multiply(mB); }
    if (rx) { mB.makeRotationX(rx); mA.multiply(mB); }
    mB.makeTranslation(ox, oy, oz); mA.multiply(mB);
    mC.makeScale(sx, sy, sz); mA.multiply(mC);
    mesh.setMatrixAt(i, mA); mesh.setColorAt(i, color);
  }
  const NIL = 0.0001;
  /* a part of the head: hung from the neck (set by figure), tilted, offset, scaled */
  let qx = 0, qy = 0, qz = 0, qw = 0, qh = 0, qd = 0;
  function hp(mesh, j, rx, rz, ox, oy, oz, sx, sy, sz, color) { partAt(mesh, j, qx, qy, qz, qw, 0, qh, qd, rx, rz, ox, oy, oz, sx, sy, sz, color); }
  function gone(mesh, j) { partAt(mesh, j, qx, qy, qz, qw, 0, qh, qd, 0, 0, 0, 0, 0, NIL, NIL, NIL, cShade); }
  /* the nose somebody has (wide, tall and deep), where freckles sit on one cheek, and the mood of the face being drawn (a portrait sets it) */
  const NOSES = [[1, 0.9, 1], [1.35, 0.85, 1], [0.9, 1.3, 1.15], [1.3, 1.15, 1.25]], FRECK = [[0.095, 0.085, 0.385], [0.17, 0.07, 0.36], [0.135, 0.035, 0.372]];
  let mood = 0;
  /* where a head of hair has its tufts: x, y and z from the middle of the head, then its size each way */
  const TUFT = {
    short: [[-0.18, 0.27, 0.27, 0.9, 0.5, 0.8], [0, 0.3, 0.3, 1.05, 0.5, 0.8], [0.18, 0.27, 0.27, 0.9, 0.5, 0.8], [0.13, 0.38, 0.08, 1.2, 0.42, 1.2], [-0.14, 0.37, -0.06, 1.2, 0.42, 1.2], [0, 0.33, -0.22, 1.3, 0.55, 1], [0.02, 0.39, 0.16, 1.2, 0.4, 0.9]],
    flat: [[-0.2, 0.4, 0.2, 0.95, 0.5, 0.9], [0, 0.42, 0.23, 1, 0.5, 0.9], [0.2, 0.4, 0.2, 0.95, 0.5, 0.9], [-0.14, 0.45, -0.02, 1.25, 0.42, 1.3], [0.14, 0.45, -0.02, 1.25, 0.42, 1.3], [0, 0.42, -0.24, 1.4, 0.5, 1]],
    long: [[-0.2, 0.28, 0.27, 1.1, 0.7, 0.8], [0.06, 0.33, 0.3, 1.2, 0.6, 0.8], [0.24, 0.24, 0.24, 0.8, 0.8, 0.8], [-0.38, -0.16, 0.06, 0.62, 1.9, 0.9], [0.38, -0.16, 0.06, 0.62, 1.9, 0.9], [0.1, 0.42, -0.02, 1.3, 0.55, 1.3], [-0.14, 0.4, -0.12, 1.2, 0.55, 1.2]],
    pony: [[-0.14, 0.31, 0.28, 1.1, 0.6, 0.8], [0.12, 0.32, 0.28, 1.1, 0.6, 0.8], [0, 0.43, 0.02, 1.4, 0.5, 1.4], [0, 0.26, -0.4, 0.6, 0.6, 0.6], [0, 0.4, -0.2, 1.2, 0.6, 1]],
    bun: [[-0.16, 0.31, 0.27, 1, 0.55, 0.8], [0.12, 0.33, 0.28, 1.1, 0.55, 0.8], [0, 0.43, 0.02, 1.4, 0.5, 1.4], [-0.39, 0.02, 0.1, 0.4, 1.0, 0.6], [0.39, 0.02, 0.1, 0.4, 1.0, 0.6]],
    afro: [[0, 0.44, 0.02, 2.2, 1.6, 2.2], [-0.3, 0.3, 0.1, 1.7, 1.7, 1.6], [0.3, 0.3, 0.1, 1.7, 1.7, 1.6], [-0.4, 0.02, -0.08, 1.3, 1.6, 1.5], [0.4, 0.02, -0.08, 1.3, 1.6, 1.5], [0, 0.16, -0.34, 2.2, 2.1, 1.5], [0, 0.44, 0.24, 1.6, 1.0, 1.1]] };
  /* an arm: bare from the sleeve down, a short sleeve in the shirt's color at the shoulder, a hand (the left one gloved, on a golfer) */
  function limb(i, k, A, x, by, z, yaw, px, py, pz, rx, rz, off) {
    partAt(F.arm, i * 2 + k, x, by, z, yaw, px, py, pz, rx, rz, 0, off, 0, 1, 1, 1, A.skin);
    partAt(F.cuff, i * 4 + k, x, by, z, yaw, px, py, pz, rx, rz, 0, off + 0.2, 0, 1, 0.9, 1, A.shirt);
    partAt(F.hand, i * 2 + k, x, by, z, yaw, px, py, pz, rx, rz, 0, off - 0.3, 0, 1, 1, 1, k === 0 && A.glove ? cTrim : A.skin);
    if (k === 1) { const wt = A.watch ? 1 : NIL; partAt(F.watch, i, x, by, z, yaw, px, py, pz, rx, rz, 0, off - 0.17, 0, wt, wt, wt, cShade); }
  }
  /* anim: 0 standing, 1 walking, 2 a full swing (t 0..1), 3 riding, 4 a putt (t 0..1). yaw is the heading (0 faces south, the camera). A is who they are (lookA). */
  /* THE PEOPLE ARE RUN THE TOUR'S GOLFER (the owner, 2026-12-14), drawn from picture sheets baked by tools/bake-people.mjs.
     A sheet is one head of hair under one kind of hat: 26 frames across, 8 facings down. Its pixels of skin, hair, shirt,
     trousers and the rest are not colours but codes (slot and shade), and each person has a row of the palette that turns the
     codes into their own colours. So your wardrobe still dresses you, and no two guests need look alike.
     Every sheet in use is one instanced mesh: a flat picture set down on whole art pixels, facing the eye. A sheet is
     fetched the first time someone needs it; until it lands that person is drawn the old way, so nobody is ever missing.
     Only in the pixel picture: the smooth one keeps its modelled figures. */
  const PEOPLE_V = 2, PPL_W = 165, PPL_H = 512, PPL = { sheets: new Map(), rows: new Map(), n: 0, go: false };   // go: the game is being played, so the sheets may be fetched (never in the way of the start: check-browser holds what it takes to start playing under 2 MB)
  const pplPal = new THREE.DataTexture(new Uint8Array(PPL_W * PPL_H * 4), PPL_W, PPL_H, THREE.RGBAFormat); pplPal.minFilter = pplPal.magFilter = THREE.NearestFilter;
  const pplLight = new THREE.Vector3(1, 1, 1), pplRes = new THREE.Vector2(1, 1), pplC = new THREE.Color(), pplQuad = new THREE.PlaneGeometry(1, 1).translate(0.5, 0.5, 0);
  const HAIR_SHEET = { short: 'short', long: 'long', pony: 'ponytail', bun: 'topknot', afro: 'afro', bald: 'buzz', balding: 'buzz', flat: 'buzz' }, HEADS = ['none', 'cap', 'visor', 'bucket', 'flatcap', 'cowboy'];
  /* the sheet a person is drawn from. A top knot under a closed hat is the short hair's sheet. */
  function pplId(A) { const head = HEADS.includes(A.hat) ? A.hat : 'none', hair = HAIR_SHEET[A.hair] || 'short'; return (hair === 'topknot' && head !== 'none' && head !== 'visor' ? 'short' : hair) + '_' + head; }
  /* THE WORLD'S PICTURES (the owner, 2026-12-22: the country club the golf home is drawn as "would be a great fit for that
     game"). The trees and the buildings are painted ahead of time by the Putt Putt renderer, at this camera
     (course/tools/bake-world.mjs), and set down here as pictures. Each has a second picture of its own depth, so a
     person walks behind a trunk and in front of the wall it stands against, pixel by pixel. They are drawn sharp, after
     the pixel picture, against its depth. Until a sheet has landed (and for ever, if it never does) the shapes made
     in code stand there as they always did; once it has, they only cast the shadow. */
  const WORLD_V = 4, WS = { idx: null, by: null, asked: false, sheets: new Map(), want: [], groups: new Map() }, wsPZ = new THREE.Vector2(), wsArt = { value: 0.043 }, wsTap = { value: 0 }, wsOver = { value: 0 };
  const wsTint = [new THREE.Vector3(1, 1, 1), new THREE.Vector3(1, 1, 1), new THREE.Vector3(1, 1, 1)], WS_REF = [0xa5 / 255, 0x8d / 255, 0xc9 / 255];   // the club colour, the roof, the walls: over the greys they were painted in (world-models.js TINT)
  const pplScale = { value: 1 };   // a person is drawn a pixel to an art pixel at the walking zoom, and smaller as the camera pulls back
  const wsLight = new THREE.Vector3(1, 1, 1), WS_NOON = [1.181, 1.155, 1.083];   // the day's light on a picture, as a share of noon's (the pictures are painted in noon light, and shown as painted then)
  const shadeOnly = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: THREE.DoubleSide });   // a shape that only casts its shadow
  /* the buildings that have pictures, and which of their pieces the picture takes in (the rest stay shapes: paving, mostly) */
  const WS_BUILT = { shop: () => true, clubhouse: k => k !== 'clubhouse:L9', shed: k => k !== 'shed:T1' && k !== 'shed:L3' && k !== 'shed:L9', starter: k => k !== 'starter:L3' && k !== 'starter:L2',
    cart_barn: k => k.startsWith('cart_barn:built'), snack_shack: k => k === 'snack_shack:built', bar: k => k === 'bar:built', halfway: k => k === 'halfway:built', fleet: k => k === 'fleet:built',
    irrigation: k => k === 'irrigation:built', pavilion: k => k === 'pavilion:built', grandstands: k => k === 'grandstands:built', tv_tower: k => k === 'tv_tower:built', hospitality: k => k === 'hospitality:built', lounge: () => true };
  const WS_LATE = { bar: 'bar', halfway: 'halfway', fleet: 'fleet', irrigation: 'pump', pavilion: 'pavilion', grandstands: 'stands', tv_tower: 'tvtower', hospitality: 'marquee' };   // a late build's picture
  /* THE SMALL THINGS (a lamp, a bench, a hedge, a parked car) are pictures too, all on the one sheet `props`. pic() draws a
     thing's own shapes and sets its pictures down with them: list is [[model, x, y, how high above the ground], ...].
     A batch that carries `pics` is the world's (build), and the shapes drawn there go to the group 'props', like a
     painted building's. In any other batch (a piece rising out of the ground) there is only the shape. */
  function pic(B, list, fn) { const P = B.pics; if (!P || dryRun) { fn(); return; }
    if (!wsDone('props')) { const a = B.p.length, keep = buckets, kit = ART; if (PIXEL) ART = null; else if (ART) buckets = P.art; fn(); buckets = keep; ART = kit; if (B.p.length > a) P.GR.push({ g: 'props', a, b: B.p.length }); }   // (the picture is up: the shape is never made. While it is on its way, plain shapes: the kit's hedges and cars are ten times the triangles)
    for (const [m, x, y, up] of list) WS.want.push({ g: 'props', m, x, y, h: hAt(x, y) + (up || 0) }); }
  /* the pieces made of nothing but such pictures: with the sheet up, a new one stands there at once as its picture */
  const WS_PROPS = /^(walk:(post|lamp|bench|lights):|parking:(T1$|L[235689]$)|first_tee:L[3-6]$|caddies:L|driving_range:(signs$|mat:|T2$)|ropes:gate$|cart_barn:cart:|putting_green:T[12]$|gardens:T1$|bar:lamps$|deco:(lamp|bench):)/;
  const wsDone = id => { const sh = WS.sheets.get(id); return !!(sh && sh.ready && sh.fade >= 1); };
  /* THE PLAIN BLOCKS that cast a painted thing's shadow: [x, y, w, d, how high it starts, how tall], from its foot. A tree is a
     crown and a trunk. A depth of nothing is one upright sheet. What is not here (a stone, a signpost's arm) casts none. */
  const SHADE = { postlamp: [[0, 0, 0.13, 0.13, 0, 2.4], [0, 0, 0.42, 0.42, 2.4, 0.55]], bench: [[0, -0.05, 1.7, 0.5, 0.36, 0.1], [0, 0.3, 1.7, 0, 0.5, 0.5]], bin: [[0, 0, 0.5, 0.5, 0, 0.75]], bollard: [[0, 0, 0.24, 0.24, 0, 0.8]], hedge: [[0, 0, 1.4, 0.7, 0, 0.85]],
    'fence-x': [[0, 0, 3, 0, 0.44, 0.44]], 'fence-y': [[0, 0, 0, 3, 0.44, 0.44]], finger: [[0, 0, 0.2, 0.2, 0, 2.9]], yards: [[0, 0, 1.6, 0, 1.1, 0.95], [-0.55, 0, 0.1, 0, 0, 1.1], [0.55, 0, 0.1, 0, 0, 1.1]], bays: [[0, 0, 3.2, 17, 2.6, 0.2]], 'arr-sign': [[0, 0, 3.1, 0.5, 0, 1.9]], 'arr-gate': [[0, 0, 3.6, 0.8, 2.6, 0.7], [-1.6, 0, 0.3, 0.3, 0, 2.6], [1.6, 0, 0.3, 0.3, 0, 2.6]],
    'pier-w': [[0, 0, 0.9, 0.9, 0, 2.4], [-1.6, 0, 2.3, 0.4, 0, 0.9]], 'pier-e': [[0, 0, 0.9, 0.9, 0, 2.4], [1.6, 0, 2.3, 0.4, 0, 0.9]], caddies: [[0, 0, 3.0, 2.6, 0, 3.1], [0, -1.6, 3, 1.2, 2.1, 0.3]], fangate: [[-2.6, 0, 0.5, 0.5, 0, 4.4], [2.6, 0, 0.5, 0.5, 0, 4.4], [0, 0, 5.7, 0.5, 3.6, 0.9]],
    'tee-wall': [[0, -1.38, 2.76, 0.3, 0, 0.5]], 'tee-plinth': [[0, 0, 0.9, 0.6, 0, 1]], 'tee-stand': [[0.85, 0, 2.6, 4.2, 0, 1]], 'tee-board': [[0, 0, 2.4, 0.15, 1, 1.9]], car: [[0, 0, 1.5, 2.9, 0.15, 0.6], [0, -0.1, 1.3, 1.6, 0.75, 0.5]], cart: [[0, 0, 1.2, 2.1, 0.2, 0.55], [0, 0.3, 1.4, 1.45, 2.45, 0.12]], planter: [[0, 0, 1.6, 1.6, 0, 0.9]] };
  const BALL = new THREE.IcosahedronGeometry(1, 0).attributes.position.array;
  function shadeOf(list) { const p = [];
    const q4 = (a, b, c, d) => p.push(...a, ...b, ...c, ...a, ...c, ...d), ball = (x, y, h, r, rh) => { for (let i = 0; i < BALL.length; i += 3) p.push(x + BALL[i] * r, h + BALL[i + 1] * rh, -y + BALL[i + 2] * r); };
    for (const w of list) { const x = w.x, y = w.y, h = w.h;
      if (w.kind) { const [, H, cr] = treeOf(w.kind, w.k, w.i), n = 6; q4([x - 0.3, h, -y], [x + 0.3, h, -y], [x + 0.3, h + H * 0.4, -y], [x - 0.3, h + H * 0.4, -y]);
        if (w.kind === 'b') ball(x, y, h + H - cr * 1.02, cr * 0.95, cr); else for (let i = 0; i < n; i++) { const a = i / n * 6.2832, b = (i + 1) / n * 6.2832, y0 = h + H * 0.14; p.push(x + Math.cos(a) * cr, y0, -y + Math.sin(a) * cr, x + Math.cos(b) * cr, y0, -y + Math.sin(b) * cr, x, h + H, -y); } continue; }
      if (!w.m) continue; if (w.m.startsWith('shrub')) { const r = [0.36, 0.5, 0.64, 0.8, 1.0][+w.m.slice(6) >> 1]; for (let i = 0; i < 4; i++) { const a = i * 1.5708, b = a + 1.5708; p.push(x + Math.cos(a) * r, h + r * 0.3, -y + Math.sin(a) * r, x + Math.cos(b) * r, h + r * 0.3, -y + Math.sin(b) * r, x, h + r * 1.3, -y); } continue; }
      if (w.m === 'blossom') { ball(x, y, h + 1.7, 1.05, 0.95); continue; }
      for (const [dx, dy, bw, bd, b0, bh] of SHADE[w.m] || SHADE[w.m.replace(/-\d+$/, '')] || []) { const x0 = x + dx - bw / 2, x1 = x + dx + bw / 2, z0 = -(y + dy - bd / 2), z1 = -(y + dy + bd / 2), lo = h + b0, hi = lo + bh;
        q4([x0, lo, z0], [x1, lo, bw ? z0 : z1], [x1, hi, bw ? z0 : z1], [x0, hi, z0]); if (!bw || !bd) continue;
        q4([x0, lo, z1], [x1, lo, z1], [x1, hi, z1], [x0, hi, z1]); q4([x0, lo, z0], [x0, lo, z1], [x0, hi, z1], [x0, hi, z0]); q4([x1, lo, z0], [x1, lo, z1], [x1, hi, z1], [x1, hi, z0]); q4([x0, hi, z0], [x1, hi, z0], [x1, hi, z1], [x0, hi, z1]); } }
    const m = tiled(THREE, p, null, new Float32Array(p.length), shadeOnly); m.traverse(o => o.layers.set(3)); m.visible = false; shade.add(m); return m; }
  /* is this building's picture up? (then a new piece of it does not rise as a shape) */
  /* THE PICTURES COME IN TOGETHER, AND SOFTLY. Until every picture this course needs has landed (or a few seconds have gone by) the old
     shapes stand; then the pictures dissolve in over them, a pixel at a time, and the shapes go. Asked for from the home screen
     (preload), they are up before the first look and nothing changes at all. A picture needed later comes in by itself. */
  const FADE_S = 0.45; let wsOpen = false, wsWait = 0;
  function wsFade(dt, early) {
    if (!WS.idx) return; let again = false;
    if (!wsOpen) { wsWait += dt; let all = true; for (const sh of WS.sheets.values()) if (!sh.ready) all = false; if (!all && wsWait < 6) return; wsOpen = true; if (early) for (const sh of WS.sheets.values()) if (sh.ready) sh.fade = 1; again = true; }
    for (const sh of WS.sheets.values()) if (sh.ready) { if (sh.fade < 1) { sh.fade = Math.min(1, sh.fade + Math.max(0.02, dt / FADE_S)); if (sh.fade >= 1) again = true; else sh.mesh.visible = sh.mesh.geometry.instanceCount > 0; } sh.mesh.material.uniforms.fade.value = sh.fade; }
    if (again) wsFill(); }
  function wsUp(g) { if (!WS.idx) return false; let n = 0; for (const w of WS.want) if (w.g === g) { n++; const id = w.m && WS.by[w.m], sh = id && WS.sheets.get(id); if (!sh || !sh.ready) return false; } return n > 0; }
  const wsHex = (v, hex, ref) => v.set((hex >> 16 & 255) / 255 / ref, (hex >> 8 & 255) / 255 / ref, (hex & 255) / 255 / ref);
  function wsStart() { if (WS.asked || !pxTarget) return; WS.asked = true;
    fetch('art/world/world.json?v=' + WORLD_V).then(r => (r.ok ? r.json() : null)).then(j => { if (!j || !j.sheets) return; WS.by = {}; for (const id in j.sheets) for (const m in j.sheets[id].models) WS.by[m] = id; wsArt.value = j.art; WS.idx = j; for (const id of ['props', 'shop']) if (j.sheets[id]) wsSheet(id); wsFill(); }).catch(() => {}); }
  function wsSheet(id) { let sh = WS.sheets.get(id); if (sh) return sh;
    const meta = WS.idx.sheets[id]; sh = { id, meta, mesh: null, ready: false, cap: 0, fade: 0 }; WS.sheets.set(id, sh);
    const ims = [new Image(), new Image()]; let left = 2;
    const done = () => { if (--left) return;
      const tex = ims.map(im => { const t = new THREE.Texture(im); t.minFilter = t.magFilter = THREE.NearestFilter; t.generateMipmaps = false; t.flipY = false; t.premultiplyAlpha = false; t.colorSpace = THREE.NoColorSpace; t.needsUpdate = true; return t; });
      const geo = new THREE.InstancedBufferGeometry(); geo.index = pplQuad.index; geo.setAttribute('position', pplQuad.attributes.position); geo.instanceCount = 0;
      const mat = new THREE.ShaderMaterial({ uniforms: { map: { value: tex[0] }, zmap: { value: tex[1] }, light: { value: wsLight }, res: { value: pplRes }, sheet: { value: new THREE.Vector2(meta.w, meta.h) }, art: wsArt, uT: waterTime, pz: { value: wsPZ }, tint: { value: wsTint }, fade: { value: 0 }, tap: wsTap, over: wsOver },
        vertexShader: `attribute vec3 iPos, iSq; attribute vec4 iRect; attribute vec2 iAnc; uniform vec2 res, sheet; uniform float art, uT, over; varying vec2 vUv; varying float vZ;
          void main(){ vec4 v = viewMatrix * vec4(iPos, 1.); vZ = v.z; vec4 c = projectionMatrix * v; vec2 at = floor((c.xy * .5 + .5) * res + .5) / res * 2. - 1.;
            vec2 q = vec2(position.x * iRect.z, (1. - position.y) * iRect.w), off = vec2(q.x - iAnc.x, iAnc.y - q.y) * iSq.xy; off.x += off.y * max(0., iSq.z) * (sin(uT * 1.25 + iPos.x * .31 + iPos.z * .23) + .5 * sin(uT * 2.3 + iPos.x * .7)) * (.6 + .4 * sin(uT * .21 + iPos.x * .04)); off *= art; if (over > .5) off *= iSq.z < 0. ? 0. : iSq.z > 0. ? 1. : 1.7;   /* the Map: the small props go, and the buildings are drawn larger than life, as on any map of a park */
            gl_Position = vec4(at + vec2(off.x * projectionMatrix[0][0], off.y * projectionMatrix[1][1]), 0., 1.); vUv = (iRect.xy + q) / sheet; }`,
        fragmentShader: `uniform sampler2D map, zmap; uniform vec3 light; uniform vec3 tint[3]; uniform vec2 pz, sheet; uniform float fade, tap; varying vec2 vUv; varying float vZ;
          vec3 dye(vec3 c, float b){ float k = floor(b * 255. / 80. + .5); return k > .5 ? c * (k < 1.5 ? tint[0] : k < 2.5 ? tint[1] : tint[2]) : c; }
          float bay(vec2 p){ vec2 q = floor(mod(p, 2.)), h = floor(mod(p * .5, 2.)); return (mod(q.x * 2. + q.y * 3., 4.) * 4. + mod(h.x * 2. + h.y * 3., 4.) + .5) / 16.; }
          void main(){ vec4 t = texture2D(map, vUv); if (t.a < .5) discard; if (fade < 1. && bay(gl_FragCoord.xy * .5) > fade) discard; vec4 zt = texture2D(zmap, vUv);
            float dp = (floor(zt.r * 255. + .5) * 256. + floor(zt.g * 255. + .5)) / 65535. * 48. - 24.;
            gl_FragDepth = clamp((pz.x * (vZ + dp) + pz.y) * .5 + .5, 0., 1.);
            vec3 c = dye(t.rgb, zt.b);
            /* pulled back, a pixel on the screen covers several of the picture's: it takes the mean of four of them, so signs and boards stay readable and nothing sparkles */
            if (tap > 0.) { float n = 1.; for (int i = 0; i < 4; i++) { vec2 p = vUv + vec2(i < 2 ? -tap : tap, i == 0 || i == 2 ? -tap : tap) / sheet; vec4 q = texture2D(map, p); if (q.a > .5) { c += dye(q.rgb, texture2D(zmap, p).b); n += 1.; } } c /= n; }
            gl_FragColor = vec4(c * light, 1.); }` });
      sh.mesh = new THREE.Mesh(geo, mat); sh.mesh.frustumCulled = false; sh.mesh.visible = false; sh.mesh.userData.flat = true; sh.mesh.layers.set(1); sh.mesh.renderOrder = -3; scene.add(sh.mesh); sh.ready = true; wsFill(); };
    ims[0].onload = ims[1].onload = done; ims[0].src = 'art/world/' + id + '.png?v=' + WORLD_V; ims[1].src = 'art/world/' + id + '.z.png?v=' + WORLD_V; return sh; }
  /* THE PAINTED TREES' SIZES, small to large: [its picture, how tall, how far its crown reaches] (world-models.js). The land's
     clearances (treeFits) and the trees' shadows go by these, so they are known before a picture has landed. */
  const TREES = { b: [['tree-b5', 5.4, 2.3], ['tree-b2', 6.4, 2.7], ['tree-b0', 7.4, 3.0], ['tree-b4', 7.8, 3.2], ['tree-b1', 8.6, 3.4], ['tree-b3', 9.6, 3.7]], p: [['tree-p3', 5.6, 1.9], ['tree-p2', 7.0, 2.3], ['tree-p0', 8.6, 2.7], ['tree-p1', 10.4, 3.1]] };
  const treeOf = (kind, k, i) => { const l = TREES[kind]; return l[Math.max(0, Math.min(l.length - 1, Math.round((k - 0.8) / 0.7 * l.length + (i % 3 - 1) * 0.6 - 0.5)))]; };
  /* which painted tree stands for the tree the land asked for: by its size, with its number breaking ties */
  function wsTree(w) { const t = treeOf(w.kind, w.k, w.i); return WS.by[t[0]] ? t[0] : null; }
  /* lay this build's pictures out on their sheets, and let each group's shapes go dark once all of its pictures are up */
  function wsFill() { if (!WS.idx) return; const per = new Map(), ok = new Map(), hid = new Set();   // hid: a building still inside its scaffold
    for (const w of WS.want) { if (!w.m) w.m = wsTree(w); if ((w.old || w.hide) && WS.by[w.m]) wsSheet(WS.by[w.m]); if (w.hide) { hid.add(w.g); continue; } const m = w.old || w.m, id = m && WS.by[m], sh = id ? wsSheet(id) : null, up = !!(sh && sh.ready);
      if (w.g) ok.set(w.g, (ok.has(w.g) ? ok.get(w.g) : true) && up && sh.fade >= 1); if (!up) continue; let l = per.get(sh); if (!l) per.set(sh, l = []); l.push(w); }
    for (const sh of WS.sheets.values()) { if (!sh.ready) continue; const l = per.get(sh) || [], geo = sh.mesh.geometry;
      if (l.length > sh.cap) { sh.cap = Math.max(16, l.length + (l.length >> 2)); geo.setAttribute('iPos', new THREE.InstancedBufferAttribute(new Float32Array(sh.cap * 3), 3)); geo.setAttribute('iRect', new THREE.InstancedBufferAttribute(new Float32Array(sh.cap * 4), 4)); geo.setAttribute('iAnc', new THREE.InstancedBufferAttribute(new Float32Array(sh.cap * 2), 2)); geo.setAttribute('iSq', new THREE.InstancedBufferAttribute(new Float32Array(sh.cap * 3), 3)); }
      if (sh.cap) { const P = geo.attributes.iPos, R = geo.attributes.iRect, A = geo.attributes.iAnc;
        l.forEach((w, n) => { const q = sh.meta.models[w.old || w.m]; w.sh = sh; w.n = n; geo.attributes.iSq.setXYZ(n, 1, 1, w.g === 'props' && !/^(caddies|bays|fangate|tee-stand)/.test(w.m) || /^stone/.test(w.m) ? -1 : CALM ? 0 : w.kind ? 0.011 : w.g === 'tree' ? 0.012 : 0); geo.attributes.iSq.needsUpdate = true; P.setXYZ(n, w.x, w.h, -w.y); R.setXYZW(n, q.x, q.y, q.w, q.h); A.setXY(n, q.ax, q.ay); }); P.needsUpdate = R.needsUpdate = A.needsUpdate = true; }
      geo.instanceCount = l.length; sh.mesh.visible = l.length > 0 && sh.fade > 0; }
    yardFree = -1;
    for (const [g, o] of WS.groups) { const dark = ok.get(g) === true;
      /* the shape gives way to its picture: it moves under `shade`, or, where plain blocks stand in for it, is put away */
      for (const m of o.meshes) { m.visible = !hid.has(g) && !(dark && o.proxy); (dark ? shade : scene).add(m); m.traverse(q => { if (q.isMesh) { if (!q.userData.lit) q.userData.lit = q.material; q.material = dark ? shadeOnly : q.userData.lit; q.layers.set(dark ? 3 : 0); } }); }
      if (o.proxy) o.proxy.visible = dark; }
    coverList(); }
  /* THE CARTS IN THE YARD: rows of five, the third in front. The first ones out are the last in line. */
  const YARD = 15, yardAt = (p, i) => [p.x + 8.7 + (i % 5) * 1.9, p.y + 4.6 + [0, 2.8, -2.8][Math.floor(i / 5)]], fleetAt = l => cfg.golfers.fleet + cfg.economy.upgrades.cart_barn.carts * (l - 1);
  let yardFree = -1;
  function yardShow(free) { if (free === yardFree) return; yardFree = free;
    for (const w of WS.want) { if (w.yard === undefined || !w.sh || !w.sh.mesh) continue; const at = w.sh.mesh.geometry.attributes.iPos; if (at) { at.setXYZ(w.n, w.x, w.yard < free ? w.h : -900, -w.y); at.needsUpdate = true; } } }
  /* a picture squashed or stretched from its foot, as it lands */
  function wsSquash(w, sx, sy) { const at = w.sh && w.sh.mesh && w.sh.mesh.geometry.attributes.iSq; if (at) { at.setXY(w.n, sx, sy); at.needsUpdate = true; } }
  /* WHO IS BEHIND A BUILDING STILL SHOWS (2026-12-22). The way from the counter to the first tee goes behind the clubhouse, and
     there the player was simply gone. Anyone whose place on the screen a painted building or tree covers is drawn as a flat shape
     through it: you in the club's bright colour with a pale edge, anyone else faint. Only where something really is in front of
     them (the depth test, turned round), and before the people themselves, so nobody's shape lies on somebody standing in the
     open. It is one draw call: every shape is cut from your own sheet. */
  const COVER = [];   // what can hide a person, as it stands: [left, right, foot, top] on the screen, and its foot
  function coverList() { COVER.length = 0; if (!WS.idx) return; const A = wsArt.value;
    for (const w of WS.want) { if (!w.m || w.hide || w.wild || !WS.by[w.m] || !(w.kind || w.g !== 'props' && w.g !== 'tree' || /^(caddies|bays|tee-stand|blossom)/.test(w.m))) continue;
      const q = WS.idx.sheets[WS.by[w.m]].models[w.m], u = SCU(w.x, w.y), v = SCV(w.x, w.y, w.h); COVER.push(u - q.ax * A, u + (q.w - q.ax) * A, v - (q.h - q.ay) * A, v + q.ay * A, w.x, w.y); } }
  function hiddenAt(x, y) { const u = SCU(x, y), v = SCV(x, y, hAt(x, y) + 0.8);
    for (let i = 0; i < COVER.length; i += 6) if (u > COVER[i] && u < COVER[i + 1] && v > COVER[i + 2] && v < COVER[i + 3] && (COVER[i + 4] - x) * -UPX + (COVER[i + 5] - y) * -UPY > -1) return true; return false; }
  const SIL = 48, silP = new THREE.InstancedBufferAttribute(new Float32Array(SIL * 3), 3), silF = new THREE.InstancedBufferAttribute(new Float32Array(SIL * 3), 3), silB = new THREE.InstancedBufferAttribute(new Float32Array(SIL * 3), 3); let nSil = 0;
  const silMat = new THREE.ShaderMaterial({ uniforms: { map: { value: null }, res: { value: pplRes }, sc: pplScale, ink: { value: new THREE.Vector3(1, 0.5, 0.1) } }, blending: THREE.CustomBlending, depthFunc: THREE.GreaterDepth, depthWrite: false,
    vertexShader: `attribute vec3 iPos, iFr, iBod; uniform vec2 res; uniform float sc; varying vec2 vP; varying vec4 vF;
      void main(){ vec4 c = projectionMatrix * viewMatrix * vec4(iPos, 1.); vec2 at = floor((c.xy * .5 + .5) * res + .5); vP = vec2(position.x * 56., position.y * (72. + iBod.y));
        gl_Position = vec4((at + (vP - vec2(28., iBod.x > .5 ? 25. : 14.)) * sc) / res * 2. - 1., c.z - 0.0008, 1.); vF = vec4(iFr, iBod.y); }`,
    fragmentShader: `uniform sampler2D map; uniform vec3 ink; varying vec2 vP; varying vec4 vF;
      float on(vec2 p){ if (p.x < 0. || p.x > 55. || p.y < 0.) return 0.; if (p.y >= 22.) p.y = max(22., p.y - floor(vF.w + .5)); if (p.y > 71.) return 0.; return step(.5, texture2D(map, vec2((floor(vF.x + .5) * 56. + p.x + .5) / 1456., 1. - ((floor(vF.y + .5) + 1.) * 72. - p.y - .5) / 576.)).a); }
      void main(){ vec2 p = floor(vP); float me = on(p), by = max(max(on(p + vec2(1., 0.)), on(p - vec2(1., 0.))), max(on(p + vec2(0., 1.)), on(p - vec2(0., 1.))));
        if (vF.z > .5) { if (me < .5 && by < .5) discard; gl_FragColor = me > .5 ? vec4(ink * (mod(p.y, 2.) < .5 ? 1. : .9), .86) : vec4(1., .97, .9, 1.); }
        else { if (me < .5) discard; gl_FragColor = vec4(1., .97, .9, .5); } }` });
  const sils = (() => { const g = new THREE.InstancedBufferGeometry(); g.index = pplQuad.index; g.setAttribute('position', pplQuad.attributes.position); for (const [n, a] of [['iPos', silP], ['iFr', silF], ['iBod', silB]]) { a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); } g.instanceCount = 0;
    const m = new THREE.Mesh(g, silMat); m.frustumCulled = false; m.visible = false; m.renderOrder = -1; m.userData.flat = true; m.layers.set(1); scene.add(m); return m; })();
  function pplSheet(id) { let sh = PPL.sheets.get(id); if (sh) return sh;
    sh = { id, mesh: null, n: 0, pos: null, fr: null, bod: null }; PPL.sheets.set(id, sh);
    const im = new Image(); im.onload = () => { const tex = new THREE.Texture(im); tex.minFilter = tex.magFilter = THREE.NearestFilter; tex.generateMipmaps = false; tex.colorSpace = THREE.NoColorSpace; tex.needsUpdate = true;
      const geo = new THREE.InstancedBufferGeometry(); geo.index = pplQuad.index; geo.setAttribute('position', pplQuad.attributes.position);
      sh.pos = new THREE.InstancedBufferAttribute(new Float32Array(96 * 3), 3); sh.fr = new THREE.InstancedBufferAttribute(new Float32Array(96 * 3), 3); sh.bod = new THREE.InstancedBufferAttribute(new Float32Array(96 * 3), 3);
      for (const a of [sh.pos, sh.fr, sh.bod]) a.setUsage(THREE.DynamicDrawUsage); geo.setAttribute('iPos', sh.pos); geo.setAttribute('iFr', sh.fr); geo.setAttribute('iBod', sh.bod); geo.instanceCount = 0;
      const mat = new THREE.ShaderMaterial({ uniforms: { map: { value: tex }, pal: { value: pplPal }, light: { value: wsLight }, res: { value: pplRes }, sc: pplScale },
        /* iBod: sitting or not, how many art pixels taller than the sheet (in the shin), how many wider to a side (below the neck).
           Whole rows and columns are repeated or left out, so a tall, a short or a broad person is still drawn in whole pixels. */
        vertexShader: `attribute vec3 iPos, iFr, iBod; uniform vec2 res; uniform float sc; varying vec2 vP; varying vec4 vF; varying float vW;
          void main(){ vec4 c = projectionMatrix * viewMatrix * vec4(iPos, 1.); vec2 at = floor((c.xy * .5 + .5) * res + .5);
            vP = vec2(position.x * 56., position.y * (72. + iBod.y));
            gl_Position = vec4((at + (vP - vec2(28., iBod.x > .5 ? 25. : 14.)) * sc) / res * 2. - 1., c.z - 0.0008, 1.);
            vF = vec4(iFr, iBod.y); vW = iBod.z; }`,
        fragmentShader: `uniform sampler2D map, pal; uniform vec3 light; varying vec2 vP; varying vec4 vF; varying float vW;
          vec4 own(float i){ return texture2D(pal, vec2((i + .5) / ${PPL_W}., (floor(vF.z + .5) + .5) / ${PPL_H}.)); }
          void main(){ vec2 p = floor(vP); if (p.y >= 22.) p.y = max(22., p.y - floor(vF.w + .5));
            if (vW != 0. && p.y > 15. && p.y < 41.) { float x = p.x - 28., k = vW > 0. ? 4. : 3., w = floor(vW + .5); if (x >= k) p.x -= w; else if (x < -k) p.x += w; }
            vec4 t = texture2D(map, vec2((floor(vF.x + .5) * 56. + p.x + .5) / 1456., 1. - ((floor(vF.y + .5) + 1.) * 72. - p.y - .5) / 576.)); if (t.a < .5) discard;
            vec3 c = t.rgb, b = floor(t.rgb * 255. + .5); float bank = b.b > 239. ? 250. : 220., m = (bank - b.b) / 5.;
            if (m >= 0. && m < 2.5 && m == floor(m) && mod(b.r, 16.) == 8. && mod(b.g, 40.) == 20.) {
              c = own((floor(b.r / 16.) + (bank < 230. ? 16. : 0.)) * 5. + (b.g - 20.) / 40.).rgb;
              if (m > .5) { vec4 g = own(159. + m); if (g.a > .5) c = g.rgb; } }
            gl_FragColor = vec4(c * light, 1.); }` });
      sh.tex = tex; sh.mesh = new THREE.Mesh(geo, mat); sh.mesh.frustumCulled = false; sh.mesh.userData.flat = true; sh.mesh.layers.set(1); scene.add(sh.mesh); };   // drawn sharp, after the pixel picture, like the world's pictures: a person keeps their size on the land when the camera pulls back   // flat: it casts no shadow of its own (a soft one is laid under each person)
    im.src = 'art/people/' + id + '.png?v=' + PEOPLE_V; return sh; }
  /* a person's own colours: five shades, dark to light, for each of the sheet's slots (tools/bake-people.mjs lists them), then the
     frame and the lens of their glasses (clear for nobody's). The shades drift cool in the dark and warm in the light, and
     skin toward red, as the golfer's own renderer steps them. */
  const pMix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t], pRgb = c => { c.getRGB(pplC, THREE.SRGBColorSpace); return [pplC.r * 255, pplC.g * 255, pplC.b * 255]; }, pLum = c => (Math.max(...c) + Math.min(...c)) / 510;
  function pRamp(c, skin, soft) { const l = pLum(c), sp = l < 0.3 && soft ? 0.55 : 1, k0 = [0, 0, 0], k1 = [255, 255, 255], cool = skin ? [90, 35, 56] : [42, 42, 104], warm = [255, 244, 214];
    return [pMix(pMix(c, k0, (skin ? 0.28 : 0.34) * sp), cool, 0.2), pMix(pMix(c, k0, (skin ? 0.12 : 0.15) * sp), cool, 0.1), c, pMix(pMix(c, k1, (skin ? 0.11 : 0.16) * sp), warm, 0.1), pMix(pMix(c, k1, (skin ? 0.24 : 0.34) * sp), warm, 0.2)]; }
  function pplCols(A) { const out = new Uint8Array(PPL_W * 4), skin = pRgb(A.skin), hair = pRgb(A.hairC), shirt = pRgb(A.shirt), topC = pRgb(A.topC), pants = pRgb(A.pants), hat = pRgb(A.hatC), torso = A.top === 'vest' ? topC : shirt;
    const sk = pRamp(skin, true, true), hr = pRamp(hair, false, true), bare = sk.map((c, i) => sk[Math.min(4, i + 1)]), cloth = c => pRamp(c, false, true), be = A.beard, full = be === 'full';   // bare: a bald head is baked a shade down, as cropped hair
    const band = A.hat === 'cap' || A.hat === 'visor' ? (pLum(hat) > 0.6 ? [27, 43, 74] : [241, 237, 226]) : pLum(hat) < 0.25 ? pMix(hat, [255, 255, 255], 0.35) : pMix(hat, [30, 24, 40], A.hat === 'flatcap' ? 0.22 : 0.5);
    const dye = c => pMix(skin, c, 0.42), S = { 0: sk, 1: hr, 2: cloth(torso), 3: cloth(pants), 4: cloth(hat), 5: cloth(pRgb(A.shoe)), 6: full ? hr : sk, 7: cloth(shirt), 8: cloth(A.top === 'stripe' ? topC : torso), 9: cloth(A.top === 'collar' ? topC : A.top === 'vest' ? shirt : torso),
      10: A.shorts ? sk : cloth(pants), 11: A.hair === 'bald' ? bare : hr, 12: A.hair === 'bald' || A.hair === 'balding' ? bare : hr, 13: cloth(band), 14: A.glove ? cloth([250, 249, 244]) : sk, 15: [[42, 28, 22], [255, 255, 255], pLum(skin) < 0.5 ? [98, 62, 38] : pRgb(A.eyeC), A.fem ? dye([190, 40, 60]) : dye([130, 45, 40]), [98, 40, 40]],
      16: be && be !== 'none' ? hr : sk, 17: full || be === 'goatee' ? hr : sk, 18: sk.map(c => pMix(c, [255, 120, 120], A.blush ? 0.4 : 0.12)), 19: cloth([255, 253, 245]) };
    const set = (i, c, a) => { for (let q = 0; q < 3; q++) out[i * 4 + q] = Math.max(0, Math.min(255, Math.round(c[q]))); out[i * 4 + 3] = a; };
    for (const sl in S) S[sl].forEach((c, st) => set(sl * 5 + st, c, 255));
    const fr = A.specs === 'shades' ? [26, 29, 35] : A.specs === 'aviators' || (A.seed | 0) % 3 === 1 ? [214, 164, 60] : (A.seed | 0) % 3 === 2 ? [104, 58, 34] : [34, 36, 44];
    set(160, fr, A.specs && A.specs !== 'none' ? 255 : 0); set(161, A.specs === 'aviators' ? [92, 60, 34] : [38, 43, 54], A.specs === 'shades' || A.specs === 'aviators' ? 255 : 0); return out; }
  function pplRow(A) { let r = PPL.rows.get(A); if (r !== undefined) return r; if (PPL.n >= PPL_H) { PPL.rows.clear(); PPL.n = 0; }
    r = PPL.n++; PPL.rows.set(A, r); pplPal.image.data.set(pplCols(A), r * PPL_W * 4); pplPal.needsUpdate = true; return r; }
  /* how much taller and broader than the sheet somebody is, in art pixels */
  const pplTall = A => Math.max(-3, Math.min(3, Math.round((A.h - 1) * 36))), pplWide = A => (A.w >= 1.07 ? 1 : A.w < 0.95 ? -1 : 0);
  /* set a person down as a picture. False if their sheet has not landed yet (figure then draws them the old way). */
  function pplPut(x, y, lift, yaw, anim, t, time, A, seed) {
    if (wsOver.value && seed !== 250) return true;   // the Map is of the land: a person there is two pixels
    if (!PPL.go) return false;
    const sh = pplSheet(pplId(A)); if (!sh.mesh || sh.n >= 96) return false;
    /* the way they face on the screen, as one of eight: a swing and a putt are drawn side on to the line, which is a quarter turn from the way the figure faces its ball */
    let hx = Math.sin(yaw), hy = -Math.cos(yaw); if (anim === 2 || anim === 4) { const q = hx; hx = -hy; hy = q; }
    const row = ((Math.round(Math.atan2(hx * RTX + hy * RTY, hx * UPX + hy * UPY) / (Math.PI / 4)) % 8) + 8) % 8, bare = A.bare && anim !== 2 && anim !== 4;
    const col = anim === 3 ? 25 : anim === 1 ? (bare ? 16 : 0) + ((Math.floor(time * 11 + seed * 1.7) % 8) + 8) % 8 : anim === 2 ? (t < 0.3 ? 9 : t < 0.62 ? 10 : t < 0.8 ? 11 : 12) : anim === 4 ? (t <= 0 ? 13 : t < 0.4 ? 14 : t < 0.7 ? 15 : 13) : bare ? 24 : 8;
    const i = sh.n++, sit = anim === 3; sh.pos.setXYZ(i, x, lift + (sit ? 0.42 : 0) + (level ? 0 : hAt(x, y)), -y); sh.fr.setXYZ(i, col, row, pplRow(A)); sh.bod.setXYZ(i, sit ? 1 : 0, sit ? 0 : pplTall(A), anim === 2 || anim === 4 ? 0 : pplWide(A));
    if (seed < 300 && nSil < SIL && COVER.length && hiddenAt(x, y)) { const me = seed === 250, j = me ? 0 : Math.max(1, nSil); if (me) silMat.uniforms.map.value = sh.tex;   // slot 0 is kept for you
      silP.copyAt(j, sh.pos, i); silF.setXYZ(j, col, row, me ? 1 : 0); silB.copyAt(j, sh.bod, i); nSil = Math.max(nSil, j + 1); }
    if (!sit) shadow(x, y, 0.5); return true; }
  function figure(x, y, lift, yaw, anim, t, time, A, seed) {
    if (pxTarget && !level && pplPut(x, y, lift, yaw, anim, t, time, A, seed)) return;   // not a portrait: those are drawn by their own small renderer, from the model
    if (F.n >= F.cap) return;
    const i = F.n++, z = -y, ph = time * 11 + seed * 1.7;
    fh = A.h; fw = A.w;
    const walk = anim === 1 ? Math.sin(ph) : 0, breathe = anim === 1 ? Math.abs(Math.sin(ph)) * 0.07 : Math.sin(time * 2.2 + seed) * 0.018;
    const by = lift + breathe + (level ? 0 : hAt(x, y)), sit = anim === 3;
    /* legs */
    for (let k = 0; k < 2; k++) {
      const sg = k ? 1 : -1, lx = sg * 0.17, ly = sit ? 0.62 : 0.72, lr = sit ? -1.35 : sg * walk * 0.75;
      partAt(F.leg, i * 2 + k, x, by, z, yaw, lx, ly, 0, lr, 0, 0, -0.33, 0, 1, 1, 1, A.shorts ? A.skin : A.pants);
      { const sh = A.shorts && !A.skirt ? 1 : NIL; partAt(F.cuff, i * 4 + 2 + k, x, by, z, yaw, lx, ly, 0, lr, 0, 0, -0.14, 0, sh * 1.2, sh * 1.35, sh * 1.2, A.pants); }
      partAt(F.shoe, i * 2 + k, x, by, z, yaw, lx, ly, 0, lr, 0, 0, -0.67, 0.07, 1.12, 0.62, 1.6, A.shoe);
    }
    /* body: a vest goes over the shirt (the shirt shows on the arms); a stripe or a collar goes round it */
    const lean = anim === 2 || anim === 4 ? 0.22 : anim === 1 ? 0.08 : 0, ty = sit ? 0.62 : 0.72, vest = A.top === 'vest';
    partAt(F.torso, i, x, by, z, yaw, 0, ty, 0, lean, 0, 0, 0.44, 0, 1, 1, A.belly, vest ? A.topC : A.shirt);
    if (A.skirt && !sit) partAt(F.skirt, i, x, by, z, yaw, 0, ty, 0, lean, 0, 0, -0.06, 0, 1, 1, A.belly + 0.04, A.pants); else partAt(F.skirt, i, x, by, z, yaw, 0, ty, 0, 0, 0, 0, 0, 0, NIL, NIL, NIL, A.pants);
    if (A.towel) partAt(F.towel, i, x, by, z, yaw, 0, ty, 0, lean, 0, 0.24, -0.04, 0.3 * A.belly, 1, 1, 1, cTrim); else partAt(F.towel, i, x, by, z, yaw, 0, ty, 0, 0, 0, 0, 0, 0, NIL, NIL, NIL, cTrim);
    if (A.top === 'stripe') partAt(F.stripe, i, x, by, z, yaw, 0, ty, 0, lean, 0, 0, 0.5, 0, 1.02, 1, A.belly + 0.02, A.topC);
    else if (A.top === 'collar') partAt(F.stripe, i, x, by, z, yaw, 0, ty, 0, lean, 0, 0, 0.83, 0, 0.8, 0.75, 0.74, A.topC);
    else partAt(F.stripe, i, x, by, z, yaw, 0, ty, 0, 0, 0, 0, 0, 0, NIL, NIL, NIL, A.topC);
    const hy = sit ? 1.6 : 1.7, hz = lean * 0.75;
    qx = x; qy = by; qz = z; qw = yaw; qh = hy; qd = hz;
    hp(F.head, i, 0, 0, 0, 0.12, 0, 1, 1, 1, A.skin);
    for (let k = 0; k < 2; k++) hp(F.ear, i * 2 + k, 0, 0, (k ? 1 : -1) * 0.415, 0.11, -0.02, 0.5, 1, 0.8, A.skin);
    /* the hat, a size over the hair. A cap or a visor has a peak; a bucket hat, a flat cap and a cowboy hat have a crown and a wide brim */
    const hat = A.hat, dome = hat === 'cap' ? 1.07 : NIL, peak = hat === 'cap' || hat === 'visor' || hat === 'flatcap' ? 1 : NIL;
    hp(F.dome, i, -0.1, 0, 0, 0.27, 0, dome, dome === NIL ? NIL : 0.86, dome, A.hatC);
    hp(F.brim, i, -0.1, 0, 0, hat === 'cap' ? 0.29 : 0.27, hat === 'cap' ? 0.24 : 0.26, peak, peak, peak * (hat === 'flatcap' ? 0.9 : 1.25), A.hatC);
    if (hat === 'visor') hp(F.crown, i, -0.1, 0, 0, 0.29, 0, 1.06, 0.3, 1.06, A.hatC);
    else if (hat === 'bucket') hp(F.crown, i, -0.1, 0, 0, 0.44, 0, 1.06, 1, 1.06, A.hatC);
    else if (hat === 'cowboy') hp(F.crown, i, -0.1, 0, 0, 0.52, 0, 1.0, 1.25, 0.9, A.hatC);
    else if (hat === 'flatcap') hp(F.crown, i, -0.18, 0, 0, 0.4, 0.04, 1.1, 0.42, 1.2, A.hatC);
    else gone(F.crown, i);
    if (hat === 'bucket') hp(F.wide, i, -0.1, 0, 0, 0.29, 0, 1.02, 1, 1.02, A.hatC);
    else if (hat === 'cowboy') hp(F.wide, i, -0.1, 0, 0, 0.32, 0, 1.4, 1, 1.12, A.hatC);
    else gone(F.wide, i);
    if (A.band && hat === 'none') hp(F.band, i, -0.1, 0, 0, 0.34, 0, 1, 1, 1, A.hatC); else gone(F.band, i);
    /* HAIR. The cap sits on the crown and the wrap goes round the back and sides, both a hair's breadth off the scalp, so
       it fits the head with or without a hat (a hat hides the cap and leaves the wrap showing under its rim). Tufts in a
       lighter and a darker shade give it body: a fringe, a crown, curls. Then what hangs behind. */
    const hair = A.hair, bare = hat === 'none', open = bare || hat === 'visor', some = hair !== 'bald';
    if (some && open && hair !== 'balding') hp(F.hair, i, -0.14, 0, 0, hair === 'flat' ? 0.16 : 0.12, 0, 1, hair === 'flat' ? 1.25 : 1, 1, A.hairC); else gone(F.hair, i);
    if (some) { const d = hair === 'long' || hair === 'afro' ? 1 : hair === 'balding' ? 0.62 : hair === 'pony' || hair === 'bun' ? 0.86 : 0.74, f = open ? 1 : 0.975; hp(F.wrap, i, 0, 0, 0, 0.12, 0, f, d, f, A.hairC); } else gone(F.wrap, i);
    const T = some && hair !== 'balding' ? TUFT[hair] || TUFT.short : null;
    for (let k = 0; k < TUFTS; k++) {
      const u = T && T[k];
      /* a tuft above the hat line goes when there is a hat on (a visor is open on top, so only the fringe goes) */
      if (!u || (!bare && (hat === 'visor' ? u[2] > 0.15 && u[1] > 0.1 : u[1] > 0.1))) gone(F.tuft, i * TUFTS + k);
      else { const j1 = hsh(A.seed, 50 + k) - 0.5, j2 = hsh(A.seed, 60 + k) - 0.5, j3 = 1 + (hsh(A.seed, 70 + k) - 0.5) * 0.3;   /* no two heads of hair lie the same */
        hp(F.tuft, i * TUFTS + k, 0, 0, u[0] + j1 * 0.05, u[1] + 0.12 + j2 * 0.03, u[2], u[3] * j3, u[4] * j3, u[5] * j3, k % 3 === 0 ? A.hairL : k % 3 === 1 ? A.hairC : A.hairD); }
    }
    if (hair === 'long') hp(F.blob, i * 2, 0, 0, 0, -0.12, -0.2, 1.3, 1.45, 0.72, A.hairD);
    else if (hair === 'pony') hp(F.blob, i * 2, 0, -0.5, 0, -0.06, -0.5, 0.42, 1.0, 0.42, A.hairD);
    else if (hair === 'bun') hp(F.blob, i * 2, 0, 0, 0, bare ? 0.5 : 0.08, bare ? -0.2 : -0.46, 0.55, 0.5, 0.55, A.hairD);
    else gone(F.blob, i * 2);
    /* a beard, a moustache or a goatee */
    if (A.beard === 'full') hp(F.blob, i * 2 + 1, 0, 0, 0, -0.1, 0.17, 1.12, 0.78, 0.86, A.hairC);
    else if (A.beard === 'tache') hp(F.blob, i * 2 + 1, 0, 0, 0, 0.012, 0.37, 0.56, 0.14, 0.2, A.hairC);
    else if (A.beard === 'goatee') hp(F.blob, i * 2 + 1, 0, 0, 0, -0.17, 0.3, 0.4, 0.42, 0.36, A.hairC);
    else gone(F.blob, i * 2 + 1);
    /* THE FACE. From across the course: two eyes and a nose. Close up: whites and pupils, brows with a tilt of their
       own, a mouth, cheeks. */
    const D = F.detail, shade = A.specs === 'shades', eyes = shade ? NIL : 1, glad = mood > 0, sad = mood < 0;
    { const n = NOSES[A.nose] || NOSES[0]; hp(F.nose, i, 0, 0, 0, 0.075, 0.4, n[0], n[1], n[2], A.skinD); }
    for (let k = 0; k < 2; k++) {
      const sg = k ? 1 : -1;
      if (D) { hp(F.white, i * 2 + k, 0, 0, sg * 0.15, 0.17, 0.335, eyes, eyes * 1.12, eyes * 0.5, cWhite2); hp(F.eye, i * 2 + k, 0, 0, sg * 0.142, 0.165, 0.366, eyes * 1.1, eyes * 1.2, eyes * 0.5, A.eyeC);
        hp(F.pupil, i * 2 + k, 0, 0, sg * 0.14, 0.165, 0.386, eyes, eyes, eyes * 0.5, cShade); hp(F.glint, i * 2 + k, 0, 0, sg * 0.14 + 0.022, 0.19, 0.396, eyes, eyes, eyes * 0.5, cWhite2);
        /* a lid over each eye: heavier on a tired face and a sad one, lifted on a glad one */
        const cover = sad ? A.lidA + 0.22 : glad ? A.lidA - 0.1 : A.lidA; hp(F.lid, i * 2 + k, 0, 0, sg * 0.15, 0.17 + (0.5 - cover) * 0.2, 0.338, eyes * 1.04, eyes * 1.16, eyes * 0.56, A.lidC);
        const ls = A.fem && !shade ? 1 : NIL; hp(F.lash, i * 2 + k, 0, 0, sg * 0.238, 0.235, 0.325, sg * ls, ls, ls, cShade);
        const st = A.stud ? 1 : NIL; hp(F.stud, i * 2 + k, 0, 0, sg * 0.44, 0.02, 0, st, st, st, cGold);
        for (let d = 0; d < 3; d++) { const fr = A.freckles ? 1 : NIL, q = FRECK[d]; hp(F.dot, i * 6 + k * 3 + d, 0, 0, sg * q[0], q[1], q[2], fr, fr, fr * 0.5, A.skinF); } }
      else hp(F.eye, i * 2 + k, 0, 0, sg * 0.15, 0.17, 0.365, eyes, eyes, eyes, cShade);
      /* a brow turns where it sits: its own tilt, the outer end down when sad, the whole brow up when glad */
      partAt(F.brow, i * 2 + k, qx, qy, qz, qw, sg * 0.15, qh + (glad ? 0.305 : 0.288), qd + 0.345, 0, sad ? -sg * 0.38 : sg * A.brow, 0, 0, 0, 1, 1, 1, A.hairD);
      hp(F.cheek, i * 2 + k, 0, 0, sg * 0.245, 0.02, 0.285, 1, 0.75, 0.4, A.cheek);
    }
    const bearded = A.beard === 'full', grin = !bearded && !sad && (glad || A.mouth === 'grin');
    if (grin) { hp(F.maw, i, 0.35, 0, 0, 0.125, 0.357, 1, 1, 1, cMouth); hp(F.teeth, i, 0.35, 0, 0, 0.108, 0.363, 1, 1, 1, cTeeth); } else { gone(F.maw, i); gone(F.teeth, i); }
    if (bearded || grin) gone(F.mouth, i);
    else if (sad) hp(F.mouth, i, 0, 0, 0, -0.1, 0.36, 0.75, -0.55, 1, cMouth);   /* the smile, turned over */
    else { const m = A.mouth; hp(F.mouth, i, 0, m === 'smirk' ? 0.22 : 0, m === 'smirk' ? 0.03 : 0, m === 'flat' ? -0.07 : -0.02, 0.365, m === 'flat' ? 0.7 : 0.75, m === 'flat' ? 0.12 : 0.55, 1, cMouth); }
    /* GLASSES, worn: a rim round each eye, a bridge over the nose and an arm back over each ear. Shades have dark
       lenses in the rims. From across the course they are two lenses and a bridge. */
    for (let k = 0; k < 2; k++) {
      const sg = k ? 1 : -1;
      if (A.specs === 'none') { gone(F.rim, i * 2 + k); gone(F.temple, i * 2 + k); gone(F.lens, i * 2 + k); continue; }
      hp(F.rim, i * 2 + k, 0, 0, sg * 0.15, 0.17, 0.412, 1, 1, 1, cShade);
      hp(F.temple, i * 2 + k, 0, 0, sg * 0.262, 0.18, 0.41, sg, 1, 1, cShade);
      if (shade) hp(F.lens, i * 2 + k, 0, 0, sg * 0.15, 0.17, 0.412, 1, 1, 1, cShade); else gone(F.lens, i * 2 + k);
    }
    if (A.specs === 'none') gone(F.specs, i);
    else if (D || shade) hp(F.specs, i, 0, 0, 0, 0.18, 0.41, 0.13, 0.22, 0.6, cShade);
    else hp(F.specs, i, 0, 0, 0, 0.23, 0.385, 0.92, 0.26, 1, cShade);
    /* arms: swinging at the sides, or both hands on the club */
    const sy0 = sit ? 1.22 : 1.32;
    if (anim === 2 || anim === 4) {
      /* the club swings in the plane across the body: down at address, up behind, through the ball, up in front */
      let a;
      if (anim === 4) a = Math.sin(Math.min(1, t) * Math.PI * 2) * -0.42 * (t < 1 ? 1 : 0);
      else a = t < 0.12 ? 0 : t < 0.5 ? -2.35 * ((t - 0.12) / 0.38) : t < 0.62 ? -2.35 + 2.35 * ((t - 0.5) / 0.12) : 2.3 * Math.min(1, (t - 0.62) / 0.2);
      for (let k = 0; k < 2; k++) { const sg = k ? 1 : -1; limb(i, k, A, x, by, z, yaw, sg * 0.3, sy0, 0.2 + hz, -0.55, a - sg * 0.38, -0.3); }
      if (F.clubs < F.cap) partAt(F.club, F.clubs++, x, by, z, yaw, 0, sy0 - 0.05, 0.36 + hz, -0.6, a, 0, -0.98, 0, 1, anim === 4 ? 0.8 : 1, 1, cClub);
    } else {
      for (let k = 0; k < 2; k++) { const sg = k ? 1 : -1; limb(i, k, A, x, by, z, yaw, sg * 0.47, sy0, 0, sit ? -1.1 : -sg * walk * 0.65, sg * 0.1, -0.27); }
    }
    fh = 1; fw = 1;
  }
  /* A SET IS DRAWN: every part's count follows the number of people in it */
  function figDone(set) {
    for (const k of SETKEYS) { const m = set[k]; if (!m) continue; m.count = k === 'club' ? set.clubs : set.n * (PER[k] || 1); m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
  }
  /* A PORTRAIT: the same person, drawn by the same code into a set of one, lit like the course and photographed from
     the chest up by a small renderer of its own. Kept by who they are, so each is taken once.
     IN THE PIXEL PICTURE A PORTRAIT IS THE PERSON ON THE COURSE: each sheet has a portrait of its own (<sheet>_p.png, under
     2 KB), the same golfer in the same codes drawn twice as fine, and it is coloured from the same palette. The model's
     portrait is only shown until that file lands. Then every picture of it on the page is swapped. */
  const SHOTS = new Map(), PORT = new Map(), PORT_K = 2, PORT_W = 112, PORT_H = 120;
  function portFile(id) { let f = PORT.get(id); if (f) return f; f = { d: null, wait: [] }; PORT.set(id, f);
    const im = new Image(); im.onload = () => { const cv = document.createElement('canvas'); cv.width = PORT_W * 4; cv.height = PORT_H; const g = cv.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0); f.d = g.getImageData(0, 0, cv.width, cv.height).data;
      for (const w of f.wait) { const url = portPaint(f, w.A, w.size, w.full, w.feel); if (!url) continue; SHOTS.set(w.key, url); if (w.old) for (const el of document.images) if (el.src === w.old) el.src = url; } f.wait = []; };
    im.src = 'art/people/' + id + '_p.png?v=' + PEOPLE_V; return f; }
  /* paint one: the head and shoulders, or the whole of them standing. Taller, shorter and broader as on the course (pplTall, pplWide). */
  function portPaint(f, A, size, full, feel) { const pal = pplCols(A), k = PORT_K, up = pplTall(A) * k, wd = pplWide(A) * k, w = (full ? 36 : 33) * k, h = (full ? 60 : 33) * k, x0 = (full ? 10 : 11.5) * k, y0 = full ? -3 * k : -up;
    const cv = document.createElement('canvas'), n = Math.max(2, Math.ceil((size || 192) * 1.5 / w)); cv.width = w; cv.height = h; const g = cv.getContext('2d'), im = g.createImageData(w, h), o = im.data, at = (feel > 0 ? 1 : feel < 0 ? 2 : A.mouth === 'grin' ? 1 : A.mouth === 'flat' ? 3 : 0) * PORT_W;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let py = PORT_H - 1 - (y + y0), px = x + x0; if (py >= 12 * k) py = Math.max(12 * k, py - up);
      if (wd && py >= 6 * k && py < 31 * k) { const q = px - 28 * k, m = wd > 0 ? 4 * k : 3 * k; if (q >= m) px -= wd; else if (q < -m) px += wd; }
      if (py < 0 || py >= PORT_H || px < 0 || px >= PORT_W) continue;
      const i = ((PORT_H - 1 - py) * PORT_W * 4 + at + px) * 4, j = (y * w + x) * 4; if (f.d[i + 3] < 128) continue;
      let a = f.d[i], b = f.d[i + 1], c = f.d[i + 2]; const bank = c > 239 ? 250 : 220, m = (bank - c) / 5;
      if ((m === 0 || m === 1 || m === 2) && a % 16 === 8 && b % 40 === 20) { let q = (((a >> 4) + (bank < 230 ? 16 : 0)) * 5 + (b - 20) / 40) * 4; if (m && pal[(159 + m) * 4 + 3]) q = (159 + m) * 4; a = pal[q]; b = pal[q + 1]; c = pal[q + 2]; }
      o[j] = a; o[j + 1] = b; o[j + 2] = c; o[j + 3] = 255; }
    g.putImageData(im, 0, 0); const big = document.createElement('canvas'); big.width = w * n; big.height = h * n; const G2 = big.getContext('2d'); G2.imageSmoothingEnabled = false; G2.drawImage(cv, 0, 0, w * n, h * n); return big.toDataURL('image/png'); }
  let shot = null;
  function portrait(seed, uniform, size, full, feel, who) {
    const A = who || (uniform ? lookA(seed, UNIFORM) : lookA(seed)), key = (who ? 'you' + gearKey : seed) + (uniform ? 'u' : '') + (full ? 'f' : '') + (feel > 0 ? '+' : feel < 0 ? '-' : '') + ':' + (size || 192);
    if (SHOTS.has(key)) return SHOTS.get(key);
    const pf = pxTarget ? portFile(pplId(A)) : null;
    if (pf && pf.d) { const got = portPaint(pf, A, size, full, feel); SHOTS.set(key, got); return got; }
    let url = '';
    try {
      if (!shot) {
        const sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(26, 1, 0.1, 50), cv = document.createElement('canvas');
        const r = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, preserveDrawingBuffer: true });
        sc.add(new THREE.HemisphereLight(0xdff3ff, 0x6f8f55, 1.25)); const sun2 = new THREE.DirectionalLight(0xfff1d6, 1.9); sun2.position.set(2.5, 4, 5); sc.add(sun2); { const rim = new THREE.DirectionalLight(0xcfe6ff, 0.7); rim.position.set(-4, 2.5, -3); sc.add(rim); }
        shot = { sc, cam, cv, r, set: figSet(1, sc, true) };
      }
      const n = size || 192; shot.r.setPixelRatio(1); shot.r.setSize(n, n, false);
      if (full) { shot.cam.position.set(1.5, 1.8, 7.0); shot.cam.lookAt(0, 1.18, 0); } else { shot.cam.position.set(0.85, 2.1, 4.1); shot.cam.lookAt(0, 1.82, 0); }
      mood = feel > 0 ? 1 : feel < 0 ? -1 : 0;
      F = shot.set; level = true; F.n = 0; F.clubs = 0;
      figure(0, 0, 0, 0.35, 0, 0, 0, A, 0);
      figDone(F); F = W; level = false; mood = 0;
      shot.r.render(shot.sc, shot.cam);
      url = shot.cv.toDataURL('image/png');
    } catch (e) { F = W; level = false; mood = 0; url = ''; }
    SHOTS.set(key, url); if (pf) pf.wait.push({ key, A, size, full, feel, old: url });
    return url;
  }
  /* The order of play for a group on a hole: tee shots in turn, then the ball furthest from the pin; putts longest first.
     Kept per hole (keyed by the shots array), so it is worked out once, not every frame. */
  const ORDERS = new WeakMap();
  function orderOf(g, h) {
    let o = ORDERS.get(g.shots);
    if (o) return o;
    const pinX = h.green.x * k, pinY = h.green.y * k, size = g.size, next = [], px = [], py = [];
    o = { seq: [], slot: new Int16Array(size * 16).fill(-1), putt: [], rest: new Float32Array(size * 2), steps: [], hits: null, walked: null };
    for (let m = 0; m < size; m++) { const sh = g.shots[m]; if (sh.length) { o.slot[m * 16] = o.seq.length; o.seq.push(m); px[m] = sh[0].x; py[m] = sh[0].y; next[m] = 1; } else next[m] = 0; }
    for (;;) {
      let best = -1, far = -1;
      for (let m = 0; m < size; m++) { if (next[m] >= g.shots[m].length || next[m] >= 16) continue; const d = Math.hypot(px[m] - pinX, py[m] - pinY); if (d > far) { far = d; best = m; } }
      if (best < 0) break;
      const j = next[best]; o.slot[best * 16 + j] = o.seq.length; o.seq.push(best); px[best] = g.shots[best][j].x; py[best] = g.shots[best][j].y; next[best]++;
    }
    /* NOBODY WALKS WHILE SOMEONE STILL HAS TO SWING (the owner, 2026-11-30). The shots go in waves: everyone
       tees off, then the group walks to its balls together; after that a wave ends when the next to play is
       someone who already hit in it. Each step is a shot ({ m, j }) or a walk ({ m: -1, who: [m...] }).
       hits[s * size + m] is how many shots golfer m has taken before step s; walked is how many balls they
       have walked to. */
    const st = o.steps, hit = [];
    const walk = () => { if (hit.length) { st.push({ m: -1, who: hit.slice() }); hit.length = 0; } };
    for (let i = 0; i < o.seq.length; i++) { const m = o.seq[i]; if (hit.includes(m)) walk(); st.push({ m, j: -1 }); hit.push(m); }
    walk();
    o.hits = new Int8Array((st.length + 1) * size); o.walked = new Int8Array((st.length + 1) * size);
    for (let s2 = 0; s2 < st.length; s2++) {
      for (let m = 0; m < size; m++) { o.hits[(s2 + 1) * size + m] = o.hits[s2 * size + m]; o.walked[(s2 + 1) * size + m] = o.walked[s2 * size + m]; }
      const e = st[s2];
      if (e.m >= 0) { e.j = o.hits[s2 * size + e.m]; o.hits[(s2 + 1) * size + e.m]++; }
      else for (const m of e.who) o.walked[(s2 + 1) * size + m] = o.hits[s2 * size + m];
    }
    /* where each ball rests on the green: its last landing, kept on the putting surface and off the cup */
    const R = map.draw.greenR - 0.4, dist2 = [];
    for (let m = 0; m < size; m++) {
      const sh = g.shots[m], last = sh.length ? sh[sh.length - 1] : { x: h.tee.x * k, y: h.tee.y * k };
      let bx = last.x / k - h.green.x, by = last.y / k - h.green.y, d = Math.hypot(bx, by);
      if (d < 0.9) { const a = m * 2.1 + 0.4; bx = Math.cos(a) * 0.9; by = Math.sin(a) * 0.9; d = 0.9; }
      if (d > R) { bx *= R / d; by *= R / d; d = R; }
      o.rest[m * 2] = h.green.x + bx; o.rest[m * 2 + 1] = h.green.y + by; dist2.push([d, m]);
    }
    dist2.sort((a, b) => b[0] - a[0]); o.putt = dist2.map(v => v[1]);
    ORDERS.set(g.shots, o);
    return o;
  }
  /* each figure remembers where it was, to face the way it is going */
  const fFace = new Float32Array(260), fLastX = new Float32Array(260), fLastY = new Float32Array(260);
  function facing(key, x, y, fx, fy, side) {
    if (fx === fx) { const a = Math.atan2(fx - x, -(fy - y)); return fFace[key] = a + (side ? Math.PI / 2 : 0); }   // toward a target; side-on for a shot
    const dx = x - fLastX[key], dy = y - fLastY[key];
    if (dx * dx + dy * dy > 0.0004) { const want = Math.atan2(dx, -dy); let d = want - fFace[key]; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; fFace[key] += d * 0.35; }
    fLastX[key] = x; fLastY[key] = y;
    return fFace[key];
  }
  const balls = instanced(new THREE.SphereGeometry(0.14, 6, 5), new THREE.MeshBasicMaterial({}), 96, scene);
  const tufts = instanced(new THREE.ConeGeometry(0.7, 1.3, 5), lam({ color: C.tuft }), 160, scene);
  rings.renderOrder = 2; fills.renderOrder = 1; shadows.renderOrder = 3; shadows.visible = false;   // real shadows now

  function part(geo, color, x, y, z, parent) { const m = new THREE.Mesh(geo, lam({ color })); m.position.set(x, y, z); parent.add(m); return m; }
  const player = new THREE.Group();
  const pBody = part(new THREE.CapsuleGeometry(0.42, 0.6, 3, 10), C.accent, 0, 0.75, 0, player);
  part(new THREE.SphereGeometry(0.52, 12, 10), C.skin, 0, 1.75, 0, player);
  part(new THREE.CylinderGeometry(0.56, 0.56, 0.16, 12), C.white, 0, 2.08, 0, player);
  part(new THREE.BoxGeometry(0.5, 0.06, 0.4), C.white, 0, 2.02, 0.5, player);
  scene.add(player);
  /* A CART FITS THE PEOPLE IN IT. In the pixel picture a person is the baked golfer, taller than the old modelled figure, and their
     hat came up through the roof. So there the roof is higher and sits back over the seat, where it does not hide a face, and the
     riders sit lower, in the cart and not on it. RIDE is how high a cart's seat lifts them. */
  const ROOF = PIXEL ? 2.6 : 2.0, ROOF_D = PIXEL ? 1.5 : 2.0, ROOF_Z = PIXEL ? -0.35 : -0.1, RIDE = PIXEL ? 0.12 : 0.42;
  const cart = new THREE.Group();
  part(new THREE.BoxGeometry(1.5, 0.5, 2.4), C.cart, 0, 0.6, 0, cart);
  part(new THREE.BoxGeometry(1.5, 0.1, ROOF_D), C.accent, 0, ROOF, ROOF_Z, cart);
  part(new THREE.BoxGeometry(1.3, 0.5, 0.3), C.dark, 0, 1.0, -0.8, cart);
  for (const [x, z] of [[-0.75, 0.8], [0.75, 0.8], [-0.75, -0.8], [0.75, -0.8]]) { part(new THREE.BoxGeometry(0.08, ROOF - 0.8, 0.08), C.dark, x * 0.9, 0.8 + (ROOF - 0.8) / 2, PIXEL ? (z > 0 ? 0.34 : -1.04) : z, cart); part(new THREE.CylinderGeometry(0.3, 0.3, 0.22, 10).rotateZ(Math.PI / 2), C.dark, x, 0.3, z, cart); }
  scene.add(cart);
  /* YOUR CART'S UPGRADES, one a level: a bag on the back, a roof stripe, headlights, a cooler, a flag, side stripes,
     wheel caps, a windscreen, a gold roof. Each pops on the moment it is bought. */
  const cartParts = [];
  const cp = (lv, geo, color, x, y, z, extra) => { const m = part(geo, color, x, y, z, cart); if (extra) extra(m); m.visible = false; cartParts.push({ m, lv, t0: -1 }); };
  cp(2, new THREE.CylinderGeometry(0.22, 0.22, 1.1, 10), 0x2f6fd0, -0.35, 1.15, -1.25);
  cp(3, new THREE.BoxGeometry(1.52, 0.04, 0.4), C.white, 0, ROOF + 0.08, ROOF_Z);
  cp(4, new THREE.BoxGeometry(1.2, 0.18, 0.06), 0xfff4c0, 0, 0.75, 1.22, m => { m.material.emissive = new THREE.Color(0x665500); });
  cp(5, new THREE.BoxGeometry(0.55, 0.4, 0.45), 0x2f6fd0, 0.4, 1.05, -1.15);
  cp(6, new THREE.CylinderGeometry(0.025, 0.025, 1.6, 4), C.white, 0.72, ROOF + 0.7, -1.0);
  cp(6, new THREE.BoxGeometry(0.03, 0.3, 0.45), C.accent, 0.72, ROOF + 1.35, -0.8);
  cp(7, new THREE.BoxGeometry(1.54, 0.08, 2.0), C.accent, 0, 0.62, 0);
  for (const [x, z] of [[-0.88, 0.8], [0.88, 0.8], [-0.88, -0.8], [0.88, -0.8]]) cp(8, new THREE.CylinderGeometry(0.18, 0.18, 0.04, 10).rotateZ(Math.PI / 2), 0xe9eef2, x, 0.3, z);
  cp(9, new THREE.BoxGeometry(1.3, 0.75, 0.04), 0xbfe6f7, 0, 1.55, 0.95, m => { m.material.transparent = true; m.material.opacity = 0.45; });
  cp(10, new THREE.BoxGeometry(1.56, 0.06, ROOF_D + 0.06), C.gold, 0, ROOF + 0.11, ROOF_Z);
  let cartLv = 1, cartSeen = false;
  const mower = new THREE.Group();
  part(new THREE.BoxGeometry(1.3, 0.5, 1.9), C.mower, 0, 0.55, 0, mower);
  part(new THREE.BoxGeometry(1.9, 0.2, 0.9), C.dark, 0, 0.25, 0.9, mower);
  part(new THREE.BoxGeometry(0.7, 0.6, 0.2), C.dark, 0, 1.0, -0.6, mower);
  for (const [x, z] of [[-0.7, 0.5], [0.7, 0.5], [-0.7, -0.7], [0.7, -0.7]]) part(new THREE.CylinderGeometry(0.3, 0.3, 0.22, 10).rotateZ(Math.PI / 2), C.dark, x, 0.3, z, mower);
  scene.add(mower);
  /* where a place's building will stand, and the open frame that climbs there while it is built (once a plain brown box) */
  function siteOf(id) { const m = map, p = m.pads[id]; return id === 'cart_barn' ? { x: p.x + 1, y: p.y + 5.5 } : id === 'putting_green' ? m.puttingGreen : id === 'snack_shack' ? m.snackShack : id === 'driving_range' ? m.rangeRing : m.late && m.late[id] || p; }
  const scaffold = (() => { const b = new Batch(), wood = 0xd9a55a, dark = 0xa06c3c;
    b.box(0, 0, 6, 5, 0, 0.06, 0xb7a27c, 0x8d7a58); b.box(0, 0.3, 4.6, 3.6, 0.06, 0.8, 0xc99a5c, 0xb0824a);
    for (const y of [-2.5, 2.5]) for (const x of [-3, -1, 1, 3]) b.box(x, y, 0.22, 0.22, 0, 1.05, wood, dark); for (const x of [-3, 3]) b.box(x, 0, 0.22, 0.22, 0, 1.05, wood, dark);
    for (const h of [0.3, 0.64, 0.98]) { for (const y of [-2.5, 2.5]) b.box(0, y, 6.3, 0.34, h, 0.05, dark, wood); for (const x of [-3, 3]) b.box(x, 0, 0.34, 5.3, h, 0.05, dark, wood); }
    const m = b.mesh(worldMat); m.frustumCulled = false; m.visible = false; scene.add(m); return m; })(); let siteUp = null, siteT = 0;
  const routeLines = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0xff00ff })); routeLines.visible = false; routeLines.frustumCulled = false; scene.add(routeLines);

  /* ---- labels: every sign and pad on one canvas, one mesh ---- */
  function buildLabels(S, ctx) {
    const CW = 256, CH = 64, cols = 4, cv = document.createElement('canvas'); cv.width = CW * cols; cv.height = CH * Math.max(10, Math.ceil((stationsOf(S, ctx, [], true).length + (S.holes || map.holes).length + 5) / cols));
    const g = cv.getContext('2d'), pos = [], uv = [];
    let n = 0;
    const fades = [];
    function add(text, x, y, w, stand, dark, fade) {
      if (fade) fades.push(x, y, pos.length / 3);          // a pad's label fades out away from the player (draw)
      const cx = (n % cols) * CW, cy = Math.floor(n / cols) * CH; n++;
      /* a label is a tag in the brand's Pin Flag style: a hard outline in deep green, a solid drop below it,
         and a flat face. Pads read cream, the counter and tees deep green, a hole for sale flag orange. */
      const face = dark ? '#173d25' : stand ? '#ff6a13' : '#fff8e6', ink = dark || stand ? '#fff8e6' : '#173d25';
      let size = 32; const fnt = () => size + 'px ' + (fontsOn ? '"Lilita One", ' : '800 ') + 'system-ui, sans-serif'; g.font = fnt();
      while (g.measureText(text).width > CW - 44 && size > 14) { size -= 2; g.font = fnt(); }
      const tw = Math.min(CW - 12, g.measureText(text).width + 34), lx = cx + (CW - tw) / 2, ly = cy + 6, lh = CH - 18, r = 13;
      g.fillStyle = '#0d2415'; g.beginPath(); g.roundRect(lx, ly + 6, tw, lh, r); g.fill();
      g.fillStyle = '#173d25'; g.beginPath(); g.roundRect(lx, ly, tw, lh, r); g.fill();
      g.fillStyle = face; g.beginPath(); g.roundRect(lx + 4, ly + 4, tw - 8, lh - 8, r - 4); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.22)'; g.beginPath(); g.roundRect(lx + 9, ly + 7, tw - 18, 4, 2); g.fill();
      g.textAlign = 'center'; g.textBaseline = 'middle';
      if (stand && !dark) { g.fillStyle = '#b84800'; g.fillText(text, cx + CW / 2, ly + lh / 2 + 3); }
      g.fillStyle = ink; g.fillText(text, cx + CW / 2, ly + lh / 2 + 1);
      const u0 = cx / cv.width, u1 = (cx + CW) / cv.width, v1 = 1 - cy / cv.height, v0 = 1 - (cy + CH) / cv.height, h = w / 4;
      const z = -y, gh = hAt(x, y);
      /* every tag is turned to the camera (spin): a flat one reads level across the screen, a standing one faces it */
      const q = (dx, e, dz) => pos.push(x + spinX(dx, dz), e, z + spinZ(dx, dz));
      if (stand) { const b = 1.6 + gh, t = b + h * 0.94, zt = -h * 0.34; q(-w / 2, b, 0); q(w / 2, b, 0); q(w / 2, t, zt); q(-w / 2, b, 0); q(w / 2, t, zt); q(-w / 2, t, zt); }
      else { const e = 0.07 + gh; q(-w / 2, e, h / 2); q(w / 2, e, h / 2); q(w / 2, e, -h / 2); q(-w / 2, e, h / 2); q(w / 2, e, -h / 2); q(-w / 2, e, -h / 2); }
      uv.push(u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1);
    }
    const money = v => '$' + v.toLocaleString('en-US'), pads = cfg.economy.pads;
    /* a tag sits below its ring ON THE SCREEN, which on the ground is toward the camera */
    const below = (at, d, f) => f(at.x - UPX * d, at.y - UPY * d);
    below(map.counter, 3.3, (x, y) => add('Check in', x, y, 5, false, true));
    below(map.teeRing, 3.3, (x, y) => add('Tee ' + ctx.route.first, x, y, 4, false, true));
    if (ctx.route.starts.length > 1) { const o = ctx.route.plan[ctx.route.starts[1]], at = o === 10 && map.teeRing10 ? map.teeRing10 : map.teeRing2; below(at, 3.3, (x, y) => add('Tee ' + o, x, y, 4, false, true)); }
    /* every pad says what it is, its next level and its price (the sim words it) */
    for (const st of stationsOf(S, ctx, [], true)) if (st.pad && st.label) add(st.label.replace(/^Build /, '').replace(/ · .*$/, '').replace(/:.*$/, ''), st.x - UPX * PAD_TAG + RTX * (TAG_SLIDE[st.id] || 0), st.y - UPY * PAD_TAG + RTY * (TAG_SLIDE[st.id] || 0), 5, false, false, true);
    for (const h of S.holes || map.holes) {
      /* a hole with a place of its own has its pad's label; the rest show their price at the tee */
      if (S.open.includes(h.ord) || cfg.economy.places['hole_' + h.ord] || h.ord > 9) continue;
      const pad = pads['hole_' + h.ord], later = cfg.later.unlocks['hole_' + h.ord];
      const price = pad ? pad.cost : later ? later[0] : 0;
      add('Hole ' + h.ord + ' · ' + money(price), h.line[0].x + 2.5, h.line[0].y - 1.5, 6, true, false);
    }
    /* the course's chapter, on a sign at the gate */
    const named = signName !== null ? signName : S.brand && S.brand.name;   // the share card's capture may put a cleaner sign up (capture)
    const tn = cfg.economy.tiers[S.tierDay].name, chapter = tn === 'Muni' ? 'Municipal course' : /Club|Stop/.test(tn) ? tn : tn + ' course';   /* "Country Club", not "Country Club course" */
    gateSign = named || chapter;
    add(named || chapter, GATE_SIGN.x, GATE_SIGN.y, 8, true, S.tierDay !== 'muni');
    let rank = 0; for (let t = cfg.economy.tiers[S.tierDay]; t && t.after && rank < 20; t = cfg.economy.tiers[t.after]) rank++;   /* the chapter's place in the order: muni 0, public 1, semi 2 */
    if (rank < 2) add('Back nine · Semi-Private', map.backNine.sign.x, map.backNine.sign.y, 9, true, true);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 4).fill(1), 4));
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex, transparent: true, side: THREE.DoubleSide, vertexColors: true, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -8 }));   // in front of the painted paths (the turf is pulled forward too: a walk once ran over the Pro Shop's label)
    mesh.layers.set(1);   // words and prices are drawn sharp, over the pixel picture (draw's second pass)
    mesh.userData.fades = fades;
    return mesh;
  }

  /* THE PADS, as markings on the ground: a dashed rounded square with what is there, a small picture of what
     you can do (build, level up, hire) and the cheapest price. Bright when you can afford it, faint when not. */
  let padMesh = null;
  function buildPads(S, ctx) {
    const CELL = 160, cols = 6, cv = document.createElement('canvas'); cv.width = CELL * cols; cv.height = CELL * Math.max(4, Math.ceil(stationsOf(S, ctx, [], true).filter(st => st.pad).length / cols));   // a grown course has more pads than 24: the rest were blank white squares
    const g = cv.getContext('2d'), pos = [], uv = [], index = {};
    let n = 0;
    const money = v => '$' + v.toLocaleString('en-US');
    for (const st of stationsOf(S, ctx, [], true)) {
      if (!st.pad) continue;
      const cx = (n % cols) * CELL, cy = Math.floor(n / cols) * CELL, m = 10;
      g.save(); g.translate(cx, cy);
      /* A PAD: a plate set in the grass with a soft inner glow and a clean bright rim, the picture in a disc, the price on a pill */
      const pg2 = g.createRadialGradient(CELL / 2, CELL / 2, 10, CELL / 2, CELL / 2, CELL * 0.62); pg2.addColorStop(0, 'rgba(40,52,60,0.35)'); pg2.addColorStop(1, 'rgba(20,30,36,0.62)');
      g.fillStyle = pg2; g.beginPath(); g.roundRect(m, m, CELL - m * 2, CELL - m * 2, 34); g.fill();
      g.strokeStyle = '#fff8e6'; g.lineWidth = 6; g.beginPath(); g.roundRect(m + 3, m + 3, CELL - m * 2 - 6, CELL - m * 2 - 6, 31); g.stroke();
      g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 3; g.beginPath(); g.roundRect(m + 12, m + 12, CELL - m * 2 - 24, CELL - m * 2 - 24, 24); g.stroke();
      /* the plate lies square on the ground, so it is a diamond on the screen. Its picture and price are turned inside it to read level. */
      g.translate(CELL / 2, CELL / 2); g.rotate(-YAW); g.scale(0.84, 0.84); g.translate(-CELL / 2, -CELL / 2 - 6);
      g.fillStyle = 'rgba(255,255,255,0.18)'; g.beginPath(); g.arc(CELL / 2, 62, 34, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#ffffff'; g.strokeStyle = '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
      /* the picture: a hammer to build, a padlock when locked, an arrow up to level, a tick when nothing is left */
      const ix = CELL / 2, iy = 62, done = !isFinite(st.cost);
      g.lineWidth = 9;
      if (st.st === 'locked') { g.beginPath(); g.roundRect(ix - 20, iy - 6, 40, 30, 6); g.fill(); g.beginPath(); g.arc(ix, iy - 8, 13, Math.PI, 0); g.stroke(); }
      else if (st.st === 'open') { g.save(); g.translate(ix, iy); g.rotate(-0.7); g.fillRect(-5, -8, 10, 40); g.beginPath(); g.roundRect(-24, -26, 48, 20, 5); g.fill(); g.restore(); }
      else if (st.st === 'clearing' || st.st === 'building') { g.beginPath(); g.arc(ix, iy + 2, 22, 0, Math.PI * 2); g.stroke(); g.beginPath(); g.moveTo(ix, iy - 10); g.lineTo(ix, iy + 2); g.lineTo(ix + 10, iy + 8); g.stroke(); }
      else if (done) { g.beginPath(); g.moveTo(ix - 22, iy + 2); g.lineTo(ix - 6, iy + 18); g.lineTo(ix + 24, iy - 16); g.stroke(); }
      else { g.beginPath(); g.moveTo(ix, iy - 26); g.lineTo(ix + 26, iy + 2); g.lineTo(ix + 11, iy + 2); g.lineTo(ix + 11, iy + 26); g.lineTo(ix - 11, iy + 26); g.lineTo(ix - 11, iy + 2); g.lineTo(ix - 26, iy + 2); g.closePath(); g.fill(); }
      const price = st.st === 'locked' ? 'Locked' : st.st === 'clearing' ? 'Mow it' : st.st === 'building' ? 'Soon' : done ? 'Max' : money(st.cost);
      g.font = '900 26px ' + (fontsOn ? 'Nunito, ' : '') + 'system-ui, sans-serif'; const pw2 = Math.min(CELL - 24, g.measureText(price).width + 30), gold = isFinite(st.cost) && st.st !== 'locked';
      g.fillStyle = '#173d25'; g.beginPath(); g.roundRect(ix - pw2 / 2, 99, pw2, 40, 12); g.fill();
      g.fillStyle = gold ? '#ffc21a' : '#fff8e6'; g.beginPath(); g.roundRect(ix - pw2 / 2 + 3, 102, pw2 - 6, 34, 9); g.fill();
      g.fillStyle = gold ? '#3a2600' : '#173d25'; g.fillText(price, ix, 120);
      g.restore();
      const u0 = cx / cv.width, u1 = (cx + CELL) / cv.width, v1 = 1 - cy / cv.height, v0 = 1 - (cy + CELL) / cv.height, h = PAD_SIZE / 2, z = -st.y;
      index[st.id] = pos.length / 3;
      const e = 0.075 + hAt(st.x, st.y);
      pos.push(st.x - h, e, z + h, st.x + h, e, z + h, st.x + h, e, z - h, st.x - h, e, z + h, st.x + h, e, z - h, st.x - h, e, z - h);
      uv.push(u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1);
      n++;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 4).fill(1), 4));
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex, transparent: true, vertexColors: true, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -7, polygonOffsetUnits: -7 }));   // a pad is on top of a path that crosses it, never under it
    mesh.layers.set(1);   // words and prices are drawn sharp, over the pixel picture (draw's second pass)
    mesh.userData.index = index; mesh.frustumCulled = false; mesh.renderOrder = 2;
    /* THE FILL (the owner, 2026-12-09: "pads that fill as you can afford them"): a second quad on each pad, inside its
       rim, that grows from the near corner as your cash nears the price (draw), its area the share you have. Gold on the way, green when you can buy. */
    const fgeo = new THREE.BufferGeometry();
    fgeo.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(pos), 3));
    fgeo.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 4), 4));
    const fill = new THREE.Mesh(fgeo, new THREE.MeshBasicMaterial({ transparent: true, vertexColors: true, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -8 }));
    fill.frustumCulled = false; fill.renderOrder = 3; mesh.add(fill); mesh.userData.fill = fill;
    return mesh;
  }

  /* ---- the static world, as one mesh ---- */
  /* a steady pseudo-random number for decoration (never the sim's generator) */
  const hash = n => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
  const FLOWERS = [0xff6b8a, 0xffd23f, 0xf7f5ee, 0xb86bff, 0xff9a3c];
  const TEES = [0xf7f5ee, 0x3d7fd9, 0xe5483b, 0xf2c230];
  const FLAGS = [0xff7a1a, 0xff7a1a, 0xe5483b, 0xf2c230];
  const CARS = [0xd94f4f, 0x3d7fd9, 0xf7f5ee, 0x2c3540, 0xe0a030, 0x2fa89a, 0x8a5fd0, 0xb9c2c9];
  function flowers(B, x, y, r, seed) {
    B.disc(x, y, r, 0.05, C.soil, 12);
    const n = Math.round(r * (ART ? 4 : 7));
    for (let i = 0; i < n; i++) {
      const a = hash(seed + i) * 6.283, d = Math.sqrt(hash(seed + i + 50)) * r * 0.85;
      if (place(BLOOMS[(seed + i) % 3], x + Math.cos(a) * d, y + Math.sin(a) * d, 2.6, a, 0.1)) continue;
      B.cyl(x + Math.cos(a) * d, y + Math.sin(a) * d, 0.2, 0.05, 0.05, 0.3, FLOWERS[(seed + i) % FLOWERS.length], 5);
    }
  }
  function hedge(B, x, y, w, d) { const n = Math.max(1, Math.ceil(w / 1.4 - 0.05)), at = []; for (let i = 0; i < n; i++) at.push(['hedge', n > 1 ? x - w / 2 + 0.7 + i * (w - 1.4) / (n - 1) : x, y]); pic(B, at, () => hedgeShape(B, x, y, w, d)); }
  function hedgeShape(B, x, y, w, d) {
    if (ART && ART.models.plant_bushLarge) { const n = Math.max(1, Math.round(Math.max(w, d) / 1.1)); for (let i = 0; i < n; i++) place(i % 2 ? 'plant_bushLarge' : 'plant_bushDetailed', w >= d ? x - w / 2 + (i + 0.5) * w / n : x, w >= d ? y : y - d / 2 + (i + 0.5) * d / n, 2.4, i * 1.3, 0.1); return; }
    B.box(x, y, w, d, 0, 0.8, C.hedge, C.hedge2);
  }
  function bench(B, x, y) { pic(B, [['bench', x, y]], () => benchShape(B, x, y)); }
  function benchShape(B, x, y) { B.box(x, y, 1.6, 0.5, 0.35, 0.1, C.wood); B.box(x, y + 0.25, 1.6, 0.1, 0.45, 0.5, C.wood); B.box(x - 0.65, y, 0.1, 0.4, 0, 0.35, C.dark); B.box(x + 0.65, y, 0.1, 0.4, 0, 0.35, C.dark); }
  /* THE WALKS' KIT. A beam is a box between any two points (a rail, a signpost's arm), since a box is square to the map. */
  function beam(B, x0, y0, x1, y1, yb, h, w, color, top) {
    const l = Math.hypot(x1 - x0, y1 - y0) || 1, nx = -(y1 - y0) / l * w / 2, ny = (x1 - x0) / l * w / 2, t = yb + h;
    B.quad(x0 - nx, t, -(y0 - ny), x1 - nx, t, -(y1 - ny), x1 + nx, t, -(y1 + ny), x0 + nx, t, -(y0 + ny), top === undefined ? color : top);
    B.quad(x0 - nx, yb, -(y0 - ny), x1 - nx, yb, -(y1 - ny), x1 - nx, t, -(y1 - ny), x0 - nx, t, -(y0 - ny), color);
    B.quad(x0 + nx, yb, -(y0 + ny), x1 + nx, yb, -(y1 + ny), x1 + nx, t, -(y1 + ny), x0 + nx, t, -(y0 + ny), color);
    B.quad(x1 - nx, yb, -(y1 - ny), x1 + nx, yb, -(y1 + ny), x1 + nx, t, -(y1 + ny), x1 - nx, t, -(y1 - ny), color);
  }
  /* a park bench with slats, arms and a back, facing the camera */
  function parkBench(B, x, y) { pic(B, [['bench', x, y]], () => parkBenchShape(B, x, y)); }
  function parkBenchShape(B, x, y) {
    for (const k of [-0.16, 0, 0.16]) B.box(x, y + k, 1.7, 0.13, 0.42, 0.06, 0xb07a45, 0xc48a50);
    for (const k of [0.62, 0.84]) B.box(x, y + 0.3, 1.7, 0.06, k, 0.16, 0xb07a45, 0xc48a50);
    for (const sx of [-0.78, 0.78]) { B.box(x + sx, y + 0.3, 0.09, 0.09, 0, 1.02, C.dark); B.box(x + sx, y - 0.22, 0.09, 0.09, 0, 0.62, C.dark); B.box(x + sx, y + 0.04, 0.09, 0.6, 0.62, 0.06, C.dark); }
  }
  /* a lantern on a post: a collar, a glass box and a cap */
  function lantern(B, x, y) { pic(B, [['postlamp', x, y]], () => lanternShape(B, x, y)); }
  function lanternShape(B, x, y) {
    B.cyl(x, y, 0.16, 0.12, 0, 0.3, C.dark, 6); B.cyl(x, y, 0.065, 0.055, 0.3, 2.1, C.dark, 5);
    B.box(x, y, 0.4, 0.4, 2.4, 0.06, C.dark); B.box(x, y, 0.3, 0.3, 2.46, 0.36, C.glow); B.cyl(x, y, 0.3, 0.04, 2.82, 0.2, C.dark, 4);
  }
  /* a fingerpost where walks meet: one arm along each walk, the club's colour on its point */
  function fingerpost(B, x, y, dirs) { const at = [['finger', x, y]]; for (let i = 0; i < dirs.length && i < 3; i++) at.push(['arm-' + (Math.round(Math.atan2(dirs[i][1], dirs[i][0]) / (Math.PI / 8)) + 16) % 16, x, y, 2.3 - i * 0.42]); pic(B, at, () => fingerpostShape(B, x, y, dirs)); }
  function fingerpostShape(B, x, y, dirs) {
    B.cyl(x, y, 0.3, 0.22, 0, 0.26, 0x9c8b6a, 6); B.cyl(x, y, 0.11, 0.095, 0.26, 2.5, 0xf7f5ee, 6); B.cyl(x, y, 0.18, 0.02, 2.76, 0.26, club, 6);
    for (let i = 0; i < dirs.length && i < 3; i++) {
      const [ux, uy] = dirs[i], yb = 2.3 - i * 0.42, x1 = x + ux * 1.15, y1 = y + uy * 1.15, px = -uy * 0.06, py = ux * 0.06;
      beam(B, x + ux * 0.08, y + uy * 0.08, x1, y1, yb, 0.34, 0.12, 0xf7f5ee);
      for (const sg of [-1, 1]) B.tri(x1 + px * sg, yb, -(y1 + py * sg), x1 + px * sg, yb + 0.34, -(y1 + py * sg), x1 + ux * 0.34 + px * sg, yb + 0.17, -(y1 + uy * 0.34 + py * sg), club);
    }
  }
  /* a low light beside a walk */
  function bollard(B, x, y) { pic(B, [['bollard', x, y]], () => bollardShape(B, x, y)); }
  function bollardShape(B, x, y) { B.cyl(x, y, 0.13, 0.11, 0, 0.46, 0xb07a45, 5); B.cyl(x, y, 0.15, 0.15, 0.46, 0.24, C.glow, 5); B.cyl(x, y, 0.2, 0.03, 0.7, 0.12, C.dark, 5); }
  /* a tee marker: a ball on a peg, in the tee's colour */
  function teeBall(B, x, y, c) { B.cyl(x, y, 0.07, 0.07, 0.05, 0.14, C.dark, 5); B.cyl(x, y, 0.13, 0.25, 0.19, 0.13, c, 8); B.cyl(x, y, 0.25, 0.25, 0.32, 0.1, c, 8); B.cyl(x, y, 0.25, 0.11, 0.42, 0.13, c, 8); }
  /* a fan in the crowd: a shirt and a head, standing at height y0 */
  const FANS = [C.bad, C.water, C.white, C.gold, C.accent, C.ok, C.cream, 0x7a4fd0];
  /* THE PEOPLE WHO ONLY STAND OR SIT THERE: the caddies by their shack, and the crowd on a tournament day. In the pixel picture they
     are people like everyone else (draw), not shapes in the world. Laid out again at every rebuild. */
  const IDLE = [], GATE_SIGN = { x: map.gate.x - 6.5, y: map.gate.y + 1.5 };
  function fan(B, x, y, y0, i, sit, yaw) { if (PIXEL) { if (!dryRun) IDLE.push({ x, y, lift: sit ? y0 - 0.42 : y0, sit: !!sit, yaw: yaw || 0, look: 7000 + (i * 37) % 71, over: EMPTY, i }); return; }
     B.box(x, y, 0.42, 0.32, y0, 0.62, FANS[Math.floor(hash(i + 300) * FANS.length) % FANS.length]); B.cyl(x, y, 0.17, 0.17, y0 + 0.62, 0.3, C.skin, 5); }
  function lamp(B, x, y) { pic(B, [['postlamp', x, y]], () => lampShape(B, x, y)); }
  function lampShape(B, x, y) { B.cyl(x, y, 0.09, 0.07, 0, 2.6, C.dark, 5); B.cyl(x, y, 0.28, 0.2, 2.6, 0.3, C.glow, 6); }
  /* THE GOLF KIT: the real things a level adds (config economy.looks; the owner, 2026-12-13: "significant visual upgrades
     that genuinely resemble enhanced golf course elements"). Each is a few boxes and cylinders, drawn to be read from
     the south at 45 degrees. */
  /* a board on two posts, facing the camera: a face, and a band of colour along its top */
  function signBoard(B, x, y, w, y0, h, face, band) {
    for (const sx of [-1, 1]) B.cyl(x + sx * (w / 2 - 0.12), y + 0.08, 0.06, 0.06, 0, y0 + h, C.wood, 4);
    B.box(x, y, w, 0.1, y0, h, face, face); if (band) B.box(x, y - 0.01, w + 0.1, 0.14, y0 + h, 0.18, band, band);
  }
  /* the pink blossom tree: small, so it can stand by a car or a drive and hide neither */
  function blossom(B, x, y) { pic(B, [['blossom', x, y]], () => { B.cyl(x, y, 0.16, 0.14, 0, 1.2, C.trunk, 5); B.cyl(x, y, 0.9, 1.1, 1.0, 0.7, C.blossom, 7); B.cyl(x, y, 1.1, 0.3, 1.7, 0.8, C.blossom2, 7); }); }
  /* a caddie: dark trousers, the white bib with the club's colour on it, a green cap */
  function caddie(B, x, y, jacket) {
    if (PIXEL) return;   // in the pixel picture they are people (IDLE)
    for (const sx of [-0.1, 0.1]) B.box(x + sx, y, 0.15, 0.17, 0, 0.5, C.dark);
    B.box(x, y, 0.44, 0.3, 0.5, 0.62, jacket || C.white); if (!jacket) B.box(x, y - 0.16, 0.3, 0.02, 0.7, 0.24, club);
    B.cyl(x, y, 0.16, 0.16, 1.12, 0.28, C.skin, 6); B.cyl(x, y, 0.19, 0.17, 1.36, 0.1, 0x2f8a5a, 6);
  }
  /* a bush or a stone in the world is a picture, in the trees' own group; one in a rising piece keeps its shape */
  const nPic = (names, sizes, i, r) => { let k = 0; for (let j = 1; j < sizes.length; j++) if (Math.abs(sizes[j] - r) < Math.abs(sizes[k] - r)) k = j; return names === 'shrub-' ? names + (k * 2 + (i % 2 ? 1 : 0)) : names + k; };
  function nbush(O, x, y, i, r) { if (!O.pics || dryRun) { land.bush(O, x, y, i, r); return; } land.bush(O.pics, x, y, i, r); WS.want.push({ g: 'tree', m: nPic('shrub-', [0.36, 0.5, 0.64, 0.8, 1.0], i, r), x, y, h: hAt(x, y) }); }
  function nrock(O, x, y, i, r, fine) { if (!O.pics || dryRun) { land.rock(O, x, y, i, r, fine); return; } land.rock(O.pics, x, y, i, r, fine); WS.want.push({ g: 'tree', m: nPic('stone-', [0.36, 0.5, 0.68], i, r), x, y, h: hAt(x, y) }); }
  function stonePier(B, x, y, w, h) { B.box(x, y, w, w, 0, h, 0xb9b2a4, 0xb9b2a4); B.box(x, y, w + 0.2, w + 0.2, h, 0.14, 0xfffdf6, 0xfffdf6); }
  /* white posts with a rope between them, seen from both sides */
  /* how far a point is from the nearest hole's line of play */
  function offLine(HS, x, y) { let m = 1e9; for (const h of HS) for (let i = 1; i < h.line.length; i++) { const p0 = h.line[i - 1], p1 = h.line[i], vx = p1.x - p0.x, vy = p1.y - p0.y, t = Math.max(0, Math.min(1, ((x - p0.x) * vx + (y - p0.y) * vy) / (vx * vx + vy * vy || 1))); m = Math.min(m, Math.hypot(x - p0.x - vx * t, y - p0.y - vy * t)); } return m; }
  /* a point a distance s along a line of points, with the way it runs there */
  function alongLine(ln, s) {
    for (let k = 1; k < ln.length; k++) { const dx = ln[k].x - ln[k - 1].x, dy = ln[k].y - ln[k - 1].y, l = Math.hypot(dx, dy) || 1; if (s <= l || k === ln.length - 1) return { x: ln[k - 1].x + dx / l * s, y: ln[k - 1].y + dy / l * s, fx: dx / l, fy: dy / l }; s -= l; }
    return { x: ln[0].x, y: ln[0].y, fx: 1, fy: 0 };
  }
  /* WHAT MUST STAY IN SIGHT, AND CLEAR (2026-12-22). The painted trees are three times the size of the shapes the old clearances
     were made for: one grew through a roof, one stood on the parking lot, and others hid pads. Every place a building can ever
     stand, at its biggest, is a box here; every pad, ring and place people stand is a spot. They are the same whatever has been
     built yet, so a tree never jumps when something opens. treeFits says whether a tree may stand somewhere: off the boxes by
     the reach of its crown, off the walks, the paving and the golf, and never where its picture would cover a box or a spot
     that is behind it on the screen. `home` finds it the nearest place that does fit. */
  const SCU = (x, y) => x * RTX + y * RTY, SCV = (x, y, h) => (x * UPX + y * UPY) * Math.sin(ELEV) + h * Math.cos(ELEV);
  const ROOM = (() => { const m = map, c = m.clubhouse, L = m.late || {}, P = m.pads, box = [], spot = [];
    const add = (x, y, w, d, h) => box.push({ x0: x - w / 2, x1: x + w / 2, y0: y - d / 2, y1: y + d / 2, h });
    add(c.x - 1.4, c.y, 16.2, 9.6, 10); add(c.x, c.y, 3, 3, 15); add(c.x - 3, c.y - 5.6, 7, 3, 1); add(c.x + 7.2, c.y - 2.3, 3.4, 4.8, 3.6);   // the clubhouse with its porch, its tower, its terrace, the shop's extension
    add(m.shed.x - 1.8, m.shed.y, 9.4, 5.4, 7); add(m.shed.x - 8.4, m.shed.y + 2, 3.8, 2.2, 1.2); add(m.teeRing.x - 3.6, m.teeRing.y + 2.2, 4, 5, 5.6);
    if (P.cart_barn) { const p = P.cart_barn; add(p.x + 1, p.y + 5.5, 11.2, 6.2, 6.4); add(p.x + 12, p.y + 4.6, 10.6, 8.4, 2.7); }
    if (m.snackShack) add(m.snackShack.x, m.snackShack.y - 0.8, 6.2, 6.2, 5);
    const SZ = { bar: [7.2, 6, 5], halfway: [6.2, 6.2, 5], fleet: [8.2, 6.2, 6.2], irrigation: [6, 3.6, 3.6], pavilion: [9.8, 6.8, 5], grandstands: [10.4, 6, 6], ropes: [7.2, 1.2, 5.6], hospitality: [10.8, 6.8, 5.4], tv_tower: [3.2, 3.2, 6.6] };
    for (const id in L) if (SZ[id]) add(L[id].x, L[id].y, ...SZ[id]); if (L.tv_tower) add(L.tv_tower.x, L.tv_tower.y - 4.5, 5.6, 0.6, 4.9);
    if (L.fleet) add(L.fleet.x, L.fleet.y - 5.5, 7.4, 4.2, 1.4); if (L.short_game) add(L.short_game.x + 1, L.short_game.y, 13, 9, 0.6); if (L.pavilion) add(L.pavilion.x, L.pavilion.y - 5.5, 10, 3, 1);
    add(c.x - 17.6, c.y - 11, 5, 6.4, 6); add(c.x + 17.2, c.y - 13.4, 6, 4.6, 4);   // the lounge, the caddie shack
    if (m.range) add(m.range.x + m.range.w / 2 - 1.2, m.range.y, 4, m.range.d + 1, 3);
    { const [a, c] = m.holes[0].line; if (Math.abs(c.x - a.x) < Math.abs(c.y - a.y)) add(a.x + 7, a.y + 3.4, 3.2, 4.8, 2.6); }   // the stand by the first tee
    add(m.entrance.x + 3.6, m.road.y + 5, 3.6, 1, 2.6); add(m.gate.x, m.gate.y + 0.2, 4.2, 1, 4);
    add(m.parking.x, m.parking.y, m.parking.w + 6, m.parking.d + 3, 1.3);   // the lot at its biggest, with cars in it
    const flat = [[m.parking.x, m.parking.y, m.parking.w + 10, m.parking.d + 6], [4, -10, 36, 13], [m.entrance.x, (m.road.y + m.parking.y) / 2, 10, m.parking.y - m.road.y], [0, m.road.y, 9999, m.road.w + 9]].map(([x, y, w, d]) => ({ x0: x - w / 2, x1: x + w / 2, y0: y - d / 2, y1: y + d / 2 }));
    if (m.range) flat.push({ x0: m.range.x - m.range.w / 2, x1: m.range.x + m.range.w / 2, y0: m.range.y - m.range.d / 2, y1: m.range.y + m.range.d / 2 });
    const at = (q, rr) => { if (q) spot.push(q.x, q.y, rr); };
    for (const set of [m.places, m.pads]) for (const k in set || {}) { at(set[k], 2.9); spot.push(set[k].x - UPX * PAD_TAG, set[k].y - UPY * PAD_TAG, 1.6); }
    for (const q of [m.counter, m.teeRing, m.teeRing2, m.teeRing10, m.keys && m.keys.ring, m.snack && m.snack.ring, m.rangeRing]) at(q, 2);
    for (const q of [m.queue, m.keys && m.keys.spot, m.snack && m.snack.spot, m.mowerPark, m.mowerHome, m.cartPark, m.backNine && m.backNine.sign]) at(q, 1.2);
    at(m.puttingGreen, m.puttingGreen.r + 1);
    /* a box as it shows on the screen: the outline of its eight corners */
    for (const b of box) { const pts = []; for (const x of [b.x0, b.x1]) for (const y of [b.y0, b.y1]) for (const h of [0, b.h]) pts.push([SCU(x, y), SCV(x, y, h)]);
      pts.sort((p, q) => p[0] - q[0] || p[1] - q[1]); const half = l => { const o = []; for (const p of l) { while (o.length > 1 && (o[o.length - 1][0] - o[o.length - 2][0]) * (p[1] - o[o.length - 2][1]) - (o[o.length - 1][1] - o[o.length - 2][1]) * (p[0] - o[o.length - 2][0]) <= 0) o.pop(); o.push(p); } o.pop(); return o; };
      b.out = half(pts).concat(half(pts.slice().reverse())); }
    return { box, spot, flat }; })();
  const offBox = (b, x, y) => Math.hypot(Math.max(b.x0 - x, 0, x - b.x1), Math.max(b.y0 - y, 0, y - b.y1));
  /* does a round thing on the screen (its middle and its two reaches) touch an outline? */
  function overOut(out, u, v, ru, rv) { let inside = true, near = 1e9; for (let i = 0; i < out.length; i++) { const a = out[i], b = out[(i + 1) % out.length], ax = (a[0] - u) / ru, ay = (a[1] - v) / rv, bx = (b[0] - u) / ru - ax, by = (b[1] - v) / rv - ay; if (ax * by - ay * bx < 0) inside = false;
      const t = Math.max(0, Math.min(1, -(ax * bx + ay * by) / (bx * bx + by * by || 1))); near = Math.min(near, Math.hypot(ax + bx * t, ay + by * t)); } return inside || near < 1; }
  /* a tall thing at (x, y), its middle at height hm, reaching ru across and rv up: does it stand in front of a box or a spot? */
  function covers(x, y, hm, ru, rv, spare) { const u = SCU(x, y), v = SCV(x, y, hm);
    for (const b of ROOM.box) { if (x <= b.x1 && y >= b.y0) continue; if (overOut(b.out, u, v, ru, rv)) return true; }   // the camera looks from the south east: a thing north and west of a box is behind it
    const S0 = ROOM.spot; for (let i = 0; i < S0.length; i += 3) { const dx = x - S0[i], dy = y - S0[i + 1]; if (-(dx * UPX + dy * UPY) < -spare) continue; if (Math.hypot((SCU(S0[i], S0[i + 1]) - u) / (ru + S0[i + 2]), (SCV(S0[i], S0[i + 1], 0.6) - v) / (rv + S0[i + 2] * 0.6)) < 1) return true; }
    return false; }
  const onLegs = (NE, x, y, m) => { for (const [p0, p1] of NE) { const vx = p1.x - p0.x, vy = p1.y - p0.y, t = Math.max(0, Math.min(1, ((x - p0.x) * vx + (y - p0.y) * vy) / (vx * vx + vy * vy || 1))); if (Math.hypot(x - p0.x - vx * t, y - p0.y - vy * t) < m) return true; } return false; };
  function treeFits(x, y, H, cr, HS, NE) {
    for (const b of ROOM.box) if (offBox(b, x, y) < cr + 0.4) return false;
    for (const f of ROOM.flat) if (offBox(f, x, y) < cr * 0.75) return false;
    for (let i = 0; i < ROOM.spot.length; i += 3) if (Math.hypot(x - ROOM.spot[i], y - ROOM.spot[i + 1]) < ROOM.spot[i + 2] + cr * 0.8) return false;
    if (onLegs(NE, x, y, 0.7 + cr * 0.6)) return false;
    if (offLine(HS, x, y) < map.draw.fairwayHalf + 1.2 + cr * 0.6) return false;
    for (const h of HS) { const t0 = h.line[0], g0 = h.line[h.line.length - 1]; if (Math.hypot(x - t0.x, y - t0.y) < 5 + cr * 0.5 || Math.hypot(x - g0.x, y - g0.y) < map.draw.greenR + 1.5 + cr * 0.6) return false; for (const z of h.hazards || []) if (z.type !== 'trees' && Math.hypot(x - z.x, y - z.y) < (z.r || 2) + 0.6 + cr * 0.4) return false; }
    if (map.pond !== null) { const po = map.pond || { x: 22.5, y: 49.5, r: 5.5 }; if (Math.hypot(x - po.x, y - po.y) < po.r + 1.2 + cr * 0.4) return false; }
    if (map.lighthouse && Math.hypot(x - map.lighthouse.x, y - map.lighthouse.y) < 4 + cr) return false;
    for (const o of map.obstacles || []) if (Math.hypot(x - o.x, y - o.y) < 2 + cr * 0.6) return false;
    if (land.coast && land.shoreD(x, y) < 15) return false;
    for (const k in SEATS) for (const q of SEATS[k]) if (Math.hypot(x - q.x, y - q.y) < 1.2 + cr) return false;
    return !covers(x, y, H * 0.56, cr * 1.05 + 0.25, H * 0.5 * Math.cos(ELEV) + cr * 0.2 + 0.25, 0); }
  /* a home for a tree near (x, y): there if it fits, there as a small one, then the nearest place that will have it, or none.
     Kept from build to build, since nothing it goes by changes but the holes' own lines. */
  const SEATS = {};   // where the tables stand, all of them, however many are out yet (tables)
  const HOMES = new Map(); let homesOf = '';
  function home(kind, k, i, x, y, reach, HS, NE) { const key = kind + k.toFixed(3) + ':' + i + ':' + x.toFixed(2) + ',' + y.toFixed(2); let a = HOMES.get(key); if (a !== undefined) return a; a = null;
    const big = treeOf(kind, k, i), sm = TREES[kind][0];
    const tryAt = (px, py) => { if (treeFits(px, py, big[1], big[2], HS, NE)) a = { x: px, y: py, k }; else if (treeFits(px, py, sm[1], sm[2], HS, NE)) a = { x: px, y: py, k: 0.6 }; return a; };
    if (!tryAt(x, y)) for (let q = 1.6; q <= reach && !a; q += 1.6) for (let n = 0; n < 12 && !a; n++) tryAt(x + Math.cos(n * 0.5236 + i) * q, y + Math.sin(n * 0.5236 + i) * q);
    HOMES.set(key, a); return a; }
  /* places for `n` tables under parasols near a building, close in, in nobody's way: off the pads, the rings, the walks and the golf, and hiding none of them */
  function tables(cx, cy, n, HS, NE) { const all = [], out = [];
    for (let i = -6; i <= 6; i++) for (let j = -6; j <= 6; j++) { const x = cx + i * 2.3, y = cy + j * 2.4; all.push([Math.hypot(x - cx, y - cy) + (j > 0 ? 1.5 : 0), x, y]); }
    all.sort((p, q) => p[0] - q[0] || p[1] - q[1]);
    for (const [, x, y] of all) { if (out.length >= n) break; let bad = onLegs(NE, x, y, 1.9) || offLine(HS, x, y) < map.draw.fairwayHalf + 2 || covers(x, y, 1.6, 1.3, 1.5, 0.5);
      for (const b of ROOM.box) if (offBox(b, x, y) < 1.4) bad = true; for (const f of ROOM.flat) if (offBox(f, x, y) < 1.3) bad = true; for (let i = 0; i < ROOM.spot.length; i += 3) if (Math.hypot(x - ROOM.spot[i], y - ROOM.spot[i + 1]) < ROOM.spot[i + 2] + 1.3) bad = true;
      for (const h of HS) for (const q of [h.line[0], h.line[h.line.length - 1]]) if (Math.hypot(x - q.x, y - q.y) < 4.6) bad = true; if (land.coast && land.shoreD(x, y) < 5) bad = true;
      if (!bad) out.push({ x, y }); }
    return out; }
  /* THE PROP KIT: the small things the player places as decor (config decor) (the owner, 2026-11-30: "any time you upgrade
     something, even if it's small, there needs to be a clear visual element added to the course"). */
  const BAGS2 = [0x2f6fd0, 0xe5483b, 0x2c3540, 0xf2c230, 0x35c26b, 0x8a5fd0];
  let club = C.accent;   // the club colour (config brand), set at every rebuild from the course's own
  function prop(B, O, kind, x, y, i) {
    const c = BAGS2[i % BAGS2.length];
    switch (kind) {
      case 'lamp': lamp(B, x, y); break;
      case 'bench': bench(B, x, y); break;
      case 'bed': flowers(B, x, y, 0.85, i * 13 + 5); break;
      case 'shrub': nbush(O, x, y, i + 300, 0.75); break;
      case 'statue': B.box(x, y, 0.8, 0.8, 0, 0.7, 0xd9d2c3, 0xe9e3d6); B.cyl(x, y, 0.22, 0.3, 0.7, 0.9, 0xc9c2b3, 8); B.cyl(x, y, 0.28, 0.2, 1.6, 0.4, 0xc9c2b3, 8); break;
    }
  }
  /* NATURAL OBSTACLES, as they stand until they are paid away */
  function obstacle(B, O, o) {
    const x = o.x, y = o.y, h0 = hAt(x, y), z = -y, k = hash(o.id.length * 7 + o.x);
    if (o.kind === 'boulder') { land.rock(O, x, y, 900 + Math.round(o.x), 1.25, true); land.rock(O, x + 1.1, y - 0.6, 901 + Math.round(o.y), 0.75, true); land.rock(O, x - 0.9, y + 0.5, 902, 0.55, true); O.lump(x - 0.2, h0 + 0.95, z, 0.7, 0.18, 0.6, 0x5f8a3a, 903, 0, 0.25, 0.8); }
    else if (o.kind === 'tree') {
      O.lump(x, h0 + 0.42, z, 2.1, 0.42, 0.42, 0x6e5139, 910, 1, 0.08, 0.55);              // the trunk, lying down
      O.lump(x - 2.1, h0 + 0.75, z, 0.55, 0.85, 0.85, 0x5b4632, 911, 1, 0.3, 0.5);          // its root plate, earth and all
      O.lump(x + 2.4, h0 + 0.7, z + 0.3, 1.1, 0.7, 1.0, 0x8a8a3a, 912, 0, 0.25, 0.55);       // the dead crown
      for (let i = 0; i < 3; i++) B.box(x - 0.8 + i * 0.9, y + 0.35 - (i % 2) * 0.7, 0.12, 0.9, 0.5, 0.12, 0x5b4632);   // snapped branches
    }
    else if (o.kind === 'stump') {
      B.cyl(x, y, 0.62, 0.5, 0, 0.75, 0x6e5139, 9); B.cyl(x, y, 0.5, 0.5, 0.75, 0.02, 0xc9a676, 9); B.cyl(x, y, 0.3, 0.3, 0.77, 0.01, 0xb08a5a, 9);
      for (let i = 0; i < 4; i++) { const a = i * 1.57 + k; B.box(x + Math.cos(a) * 0.65, y + Math.sin(a) * 0.65, 0.5, 0.2, 0, 0.18, 0x5b4632); }
      land.bush(O, x + 0.9, y - 0.4, 920, 0.35);
    }
    else { for (let i = 0; i < 6; i++) { const a = i * 1.05 + k * 3, r = 0.5 + hash(i + o.x) * 0.9; O.lump(x + Math.cos(a) * r, h0 + 0.45, z - Math.sin(a) * r, 0.75, 0.55, 0.75, i % 2 ? 0x4d6a2e : 0x6a6a34, 930 + i, 0, 0.3, 0.45); }
      for (let i = 0; i < 5; i++) B.cyl(x + (hash(i + 3) - 0.5) * 2, y + (hash(i + 7) - 0.5) * 2, 0.04, 0.01, 0, 1.3, 0x5b4632, 3); }
  }
  function fence(B, x0, y0, x1, y1) { const l = Math.hypot(x1 - x0, y1 - y0), n = Math.max(1, Math.round(l / 3)), m = Math.ceil(l / 3 - 0.05), way = Math.abs(x1 - x0) > Math.abs(y1 - y0) ? 'fence-x' : 'fence-y', at = [];   // every fence runs square to the map
    for (let i = 0; i <= n; i++) at.push(['fence-p', x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n]);
    for (let i = 0; i < m; i++) { const s = m > 1 ? (1.5 + i * (l - 3) / (m - 1)) / l : 0.5; at.push([way, x0 + (x1 - x0) * s, y0 + (y1 - y0) * s]); }
    pic(B, at, () => fenceShape(B, x0, y0, x1, y1)); }
  function fenceShape(B, x0, y0, x1, y1) {
    const l = Math.hypot(x1 - x0, y1 - y0), n = Math.max(1, Math.round(l / 3));
    for (let i = 0; i <= n; i++) B.cyl(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, 0.11, 0.11, 0, 1.0, C.white, 4);
    const nx = -(y1 - y0) / l * 0.05, ny = (x1 - x0) / l * 0.05;
    for (const h of [0.45, 0.8]) B.quad(x0 - nx, h, -(y0 - ny), x1 - nx, h, -(y1 - ny), x1 + nx, h + 0.12, -(y1 + ny), x0 + nx, h + 0.12, -(y0 + ny), C.white);
  }
  function windows(B, x, y, w, zf, y0, n) { for (let i = 0; i < n; i++) B.quad(x - w / 2 + (i + 0.3) * w / n, y0, zf, x - w / 2 + (i + 0.7) * w / n, y0, zf, x - w / 2 + (i + 0.7) * w / n, y0 + 1, zf, x - w / 2 + (i + 0.3) * w / n, y0 + 1, zf, C.glass); }
  /* EVERY SMALL BUILDING is one family with the clubhouse: a stone base, boarded walls, a trim board under the eaves,
     a roof whose gable end faces the camera, a door and a window on the front. (The kit models are no longer used
     for buildings: they were another style, and from this camera they were mostly grey roof.) */
  function house(B, x, y, w, d, h, wall, roof, rh) {
    const H = h + 0.5, zf = y - d / 2, TRIM = 0xfffdf6, STONE = 0xb9b2a4;
    B.box(x, y, w + 0.4, d + 0.4, 0, 0.4, STONE, STONE);
    B.box(x, y, w, d, 0.4, H - 0.4, wall, wall);
    B.box(x, y, w + 0.24, d + 0.24, H, 0.18, TRIM, TRIM);
    B.gableY(x, y, w + 1.1, d + 1.2, H + 0.16, (rh || 1.2) + w * 0.12, roof, wall);
    B.box(x, y, 0.3, d + 1.3, H + 0.2 + (rh || 1.2) + w * 0.12, 0.12, TRIM, TRIM);
    /* the front: a door, and a window where there is room */
    const dw = Math.min(1.1, w * 0.32);
    B.box(x - w * 0.2, zf - 0.03, dw + 0.24, 0.06, 0.4, 2.0, TRIM, TRIM); B.box(x - w * 0.2, zf - 0.06, dw, 0.06, 0.4, 1.85, C.wood, C.wood);
    if (w >= 3) { B.box(x + w * 0.22, zf - 0.03, 1.2, 0.06, 1.15, 1.25, TRIM, TRIM); B.box(x + w * 0.22, zf - 0.06, 0.96, 0.06, 1.27, 1.01, 0x9fd8f2, 0x9fd8f2); B.box(x + w * 0.22, zf - 0.09, 0.96, 0.04, 1.74, 0.07, TRIM, TRIM);
      B.box(x + w * 0.22, zf - 0.14, 1.4, 0.22, 1.08, 0.1, TRIM, TRIM); }   // a sill under the window
    /* corner boards up each corner, and a step at the door */
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) B.box(x + sx * (w / 2 - 0.05), y + sz * (d / 2 - 0.05), 0.2, 0.2, 0.4, H - 0.4, TRIM, TRIM);
    B.box(x - w * 0.2, zf - 0.35, dw + 0.5, 0.6, 0, 0.42, STONE, 0xcfc8ba);
    return false;
  }
  function car(B, x, y, i) { pic(B, [['car-' + i % 8, x, y]], () => carShape(B, x, y, i)); }
  function carShape(B, x, y, i) { if (place(AUTOS[i % AUTOS.length], x, y, 1.15, i % 2 ? Math.PI : 0)) return; const c = CARS[i % CARS.length]; B.box(x, y, 1.5, 2.8, 0.25, 0.6, c); B.box(x, y - 0.15, 1.3, 1.5, 0.85, 0.5, C.glass, c); }

  /* THE SEASIDE (the Links, 2026-12-07): a lighthouse on the point, a footbridge over the inlet, marram grass on the
     dunes and rocks at the water's edge. Drawn into the world like any other fixed thing. */
  function seaside(B, O, AO, S, F) {
    const hA = (x, y) => land.H(x, y), b0 = map.bounds;
    if (map.lighthouse) { const { x, y } = map.lighthouse, h0 = hA(x, y), W0 = 0xf4f1e8, RED = 0xc8402f;
      B.cyl(x, y, 3.1, 2.7, h0 - 0.4, 1.3, 0x8d8f93, 12);                                 // the stone base
      for (let k = 0; k < 5; k++) B.cyl(x, y, 2.0 - k * 0.2, 1.8 - k * 0.2, h0 + 0.9 + k * 2.3, 2.3, k % 2 ? RED : W0, 12);   // the tower, banded
      B.cyl(x, y, 1.7, 1.7, h0 + 12.4, 0.3, 0x2c3137, 12);                                // the gallery
      B.cyl(x, y, 0.85, 0.85, h0 + 12.7, 1.5, 0xffe9a0, 10);                              // the lamp
      B.cyl(x, y, 1.25, 0.1, h0 + 14.2, 1.3, RED, 10);                                    // the cap
      B.box(x, y - 2.0, 0.9, 0.2, h0 + 0.9, 1.7, 0x5a3a22);                               // the door
      AO.push(x, y - 0.6, 4.2, 0.4); }
    if (map.bridge) { const a = map.bridge.a, c = map.bridge.b, n = 9, vx = c.x - a.x, vy = c.y - a.y, l = Math.hypot(vx, vy) || 1, nx = -vy / l, ny = vx / l, top = 0.55;
      for (let i = 0; i <= n; i++) { const t = i / n, px = a.x + vx * t, py = a.y + vy * t, arch = Math.sin(t * Math.PI) * 0.35;
        B.box(px, py, l / n * 0.92, 2.6, top + arch - 0.12, 0.12, 0xb07a45, 0xc48a50);                                  // the planks
        if (i % 3 === 0) for (const sd of [-1.25, 1.25]) B.box(px + nx * sd, py + ny * sd, 0.16, 0.16, -1.2, top + arch + 2.0, 0x6b4a2e); }   // posts down to the bed
      for (const sd of [-1.25, 1.25]) for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, px = a.x + vx * t + nx * sd, py = a.y + vy * t + ny * sd; B.box(px, py, l / n, 0.1, top + Math.sin(t * Math.PI) * 0.35 + 0.7, 0.1, 0x6b4a2e); } }
    /* marram grass: pale tufts on the dunes, thick where the dune is high */
    for (let i = 0; i < 2600; i++) {
      const gx = b0.x0 + hash(i * 3 + 5011) * (b0.x1 + 12 - b0.x0), gy = map.road.y + 6 + hash(i * 3 + 5012) * (b0.y1 + 12 - map.road.y - 6), sd = land.shoreD(gx, gy);
      if (sd < 3.5 || sd > 17 || hash(i + 5013) > 0.35 + land.H(gx, gy) * 0.5) continue;
      const h0 = hA(gx, gy), col = [0xb9b56a, 0xa3a85c, 0xcdc47a][i % 3];
      for (let k = 0; k < 4; k++) { const a = hash(i * 7 + k) * 6.28, r = 0.1 + hash(i + k * 5) * 0.22, hh = 0.45 + hash(i * 3 + k) * 0.5, bx = gx + Math.cos(a) * r, by = gy + Math.sin(a) * r;
        F.tri(bx - 0.05, h0, -by, bx + 0.05, h0, -by, bx + Math.cos(a) * 0.28, h0 + hh, -(by + Math.sin(a) * 0.28), col); }
    }
    /* rocks where the water meets the sand, in a few clusters */
    for (let i = 0; i < 260; i++) {
      const gx = b0.x0 + hash(i * 3 + 6011) * (b0.x1 + 12 - b0.x0), gy = map.road.y + 6 + hash(i * 3 + 6012) * (b0.y1 + 12 - map.road.y - 6), sd = land.shoreD(gx, gy);
      if (sd < -2.5 || sd > 1.5 || land.noise(gx / 18, gy / 18, 61) < 0.56) continue;
      land.rock(O, gx, gy, i + 600, 0.35 + hash(i + 6013) * 0.7, true);
    }
  }
  /* THE GROUND'S DETAIL. Painted on the land (land.P), the soft things: the overgrown plots and the shade under every
     tree, bush and building. Built as turf (land.Turf), the crisp things: cart paths that bend, each open hole's
     semi rough, a fairway that swells and narrows with mowing stripes, the tee box, collar, sand with a lip, ponds
     shallow at the edge and deep in the middle, and the putting green. */
  /* the colours of the pixel picture's land, the country club's own (the patterns on them are KIND and CLUB in land.js). */
  const GROUND = PIXEL ? {
    rough: 0x5fa048, pathEdge: 0xb09a72, path: 0xf0e0b6, cartEdge: 0x7a786f, cart: 0x9a9890, plazaEdge: 0xb09a72, plaza: 0xf0e2bd, semi: 0x62a748, cut: 0x6fb44f, fair: 0x7fc255, teeEdge: 0x4f9140, teeSide: 0x2f6a30, teeA: 0x92d470, teeB: 0x7cc05c,
    fringe: 0x5fa64a, lipGrass: 0x3f7f34, lip: 0xb09660, sand: 0xf8e8b6, reeds: 0x4b8a3c, bank: 0x9a8a6e, bankLow: 0x6f624c, deep: 0x2f7fb6, shallow: 0x4a9ccb, putt: 0x98e668 } : null;
  const TC = {}, tc = hex => TC[hex] || (TC[hex] = new THREE.Color(hex));
  function groundDetail(S, HOLES, legs, WATER, BUNK, AO, L) {
    const P = land.P, d = map.draw, fh = d.fairwayHalf;
    P.begin();
    for (const h of HOLES) {
      if (S.open.includes(h.ord)) continue;
      const line = land.spline(h.line, 0.7, h.ord * 13);
      /* overgrown: a soft edged band of long grass, darker in the middle */
      const wild = (t, i) => (1 + 0.2 * Math.sin(i * 0.31 + h.ord) + 0.1 * Math.sin(i * 0.9 + h.ord * 3));
      for (const [w, a] of [[fh + 3.2, 0.25], [fh + 2.4, 0.35], [fh + 1.6, 0.5]]) { P.g.globalAlpha = a; P.fillPts(P.band(line, (t, i) => w * wild(t, i)), '#4d7a3a'); }
      P.g.globalAlpha = 0.6; P.fillPts(P.band(line, (t, i) => (fh + 0.3) * (1 + 0.28 * Math.sin(i * 0.47 + h.ord * 2))), '#476f37'); P.g.globalAlpha = 1;
    }
    for (let i = 0; i < AO.length; i += 4) P.shade(AO[i], AO[i + 1], AO[i + 2], AO[i + 3]);
    const ch = map.clubhouse; P.shadeRect(ch.x, ch.y, ch.w + 1.5, ch.d + 1.5, 0.4);
    P.end();

    const U = new land.Turf();
    /* a path stops where it meets paving (the plaza, the parking lot) */
    const pk = map.parking, paved = (x, y) => Math.abs(x - 4) < 18.2 && Math.abs(y + 10) < 6.6 || Math.abs(x - pk.x) < pk.w / 2 + 3 && Math.abs(y - pk.y) < pk.d / 2 + 2;
    if (!PIXEL) for (let i = 0; i < legs.length; i++) {
      const all = land.spline(legs[i], 1.0, 300 + i);
      let run = [];
      const flush = () => { if (run.length > 2) { U.band(run, () => 0.68, 0.03, () => tc(0xb3a37c), true); U.band(run, () => 0.5, 0.04, () => tc(0xe6dab8), true); } run = []; };   // a path is narrow: three points across
      for (const q of all) { if (paved(q.x, q.y)) flush(); else run.push(q); }
      flush();
    }
    if (PIXEL) { clubGround(U, S, HOLES, legs, WATER, BUNK, L, paved); return U.tiles(land.turfMat); }
    for (const h of HOLES) {
      if (!S.open.includes(h.ord)) continue;
      const line = land.spline(h.line, 1.0, h.ord * 7), tee = h.line[0], gr = h.line[h.line.length - 1];
      U.band(line, (t, i) => (fh + 1.7) * (1 + 0.12 * Math.sin(i * 0.21 + h.ord)) * (t < 0.08 ? 0.6 + t * 5 : 1), 0.05, () => tc(0x6cb04c));
      /* the fairway starts clear of the tee, swells and narrows along the hole, and is mown in stripes */
      let k0 = 0; while (k0 < line.length - 4 && Math.hypot(line[k0].x - tee.x, line[k0].y - tee.y) < d.teeR * 2 + 2.6) k0++;
      const sub = line.slice(k0);
      if (sub.length > 3) {
        U.band(sub, (t, i) => (fh + 0.25) * (1 + 0.16 * Math.sin(i * 0.19 + h.ord * 3) + 0.08 * Math.sin(i * 0.53 + h.ord)) * Math.min(1, 0.5 + t * 4), 0.06, () => tc(0x74b84f));
        U.band(sub, (t, i) => fh * (1 + 0.16 * Math.sin(i * 0.19 + h.ord * 3) + 0.08 * Math.sin(i * 0.53 + h.ord)) * Math.min(1, 0.5 + t * 4), 0.07, i => tc(Math.floor(i / 3) % 2 ? 0x8ed35a : 0x80c64f));
      }
      /* the tee box: a raised, striped rectangle turned down the hole */
      const ang = Math.atan2(line[2].y - tee.y, line[2].x - tee.x);
      U.rect(tee.x, tee.y, d.teeR * 3.0, d.teeR * 2.3, ang, 0.08, tc(0x4c9139)); U.rect(tee.x, tee.y, d.teeR * 2.7, d.teeR * 2.0, ang, 0.09, tc(0x66b24b));
      U.rect(tee.x, tee.y, d.teeR * 2.7, d.teeR * 0.55, ang, 0.1, tc(0x77c058));
      /* the collar (the green itself is its own mesh, coloured by its condition) */
      U.fan(land.blobPts(gr.x, gr.y, d.greenR + 0.85, h.ord * 5 + 1, 0.14, 28), gr.x, gr.y, 0.075, tc(0x93d35e), tc(0x86c955));
    }
    /* sand: a grass lip, the sand lighter in the middle, darker under the far edge */
    for (let i = 0; i < BUNK.length; i += 4) {
      const x = BUNK[i], y = BUNK[i + 1], r = BUNK[i + 2], sd = 2000 + BUNK[i + 3] * 3 + i;
      U.fan(land.blobPts(x, y, r + 0.35, sd, 0.3, 30), x, y, 0.085, tc(0x5a9a43), tc(0x4e8a3a));
      U.fan(land.blobPts(x, y, r + 0.1, sd, 0.3, 30), x, y, 0.09, tc(0xb89f68));
      U.fan(land.blobPts(x, y, r - 0.05, sd, 0.3, 30), x + r * 0.15, y - r * 0.2, 0.095, tc(0xf4e6b6), tc(0xdcc68c));
    }
    /* water: a reedy bank, a muddy shore, then shallow at the edge and deep in the middle (a glassy surface goes over it) */
    for (let w = 0; w < WATER.length; w++) {
      const z = WATER[w], sd = 4000 + w;
      U.fan(land.blobPts(z.x, z.y, z.r + 1.0, sd, 0.18, 32), z.x, z.y, 0.06, tc(0x557d3e));
      U.fan(land.blobPts(z.x, z.y, z.r + 0.4, sd, 0.18, 32), z.x, z.y, 0.07, tc(0xa4996a));
      U.fan(land.blobPts(z.x, z.y, z.r, sd, 0.18, 32), z.x, z.y, 0.08, tc(0x1d6496), tc(0x63b5c3));
    }
    if (L['putting_green:st'] === 'done') { const pg = map.puttingGreen; U.fan(land.blobPts(pg.x, pg.y, pg.r + 0.8, 77, 0.12, 30), pg.x, pg.y, 0.06, tc(0x8fcf5c)); U.fan(land.blobPts(pg.x, pg.y, pg.r, 77, 0.12, 30), pg.x, pg.y, 0.07, tc(0xb4e874), tc(0xa2dc66)); }
    return U.tiles(land.turfMat);
  }
  /* THE CLUB'S GROUND, the crisp things (the pixel picture's; the classic picture's are above, unchanged). The same shapes
     in the same places, laid in order from the lowest up: paving, the cart paths, each hole's cuts, sand, water. */
  function clubGround(U, S, HOLES, legs, WATER, BUNK, L, paved) {
    const d = map.draw, fh = d.fairwayHalf, G = GROUND;
    /* the land runs on past the property's edge in the same rough (on a shore, only to the south and the west) */
    { const E = land.bounds, F = 900, x0 = E.X0, x1 = x0 + E.W, y0 = E.Y0, y1 = y0 + E.D, c = tc(G.rough); U.as('rough').beyond(x0 - F, x1 + F, y0 - F, y0, 0.01, c); U.beyond(x0 - F, x0, y0, y1, 0.01, c); if (!land.coast) { U.beyond(x0 - F, x1 + F, y1, y1 + F, 0.01, c); U.beyond(x1, x1 + F, y0, y1, 0.01, c); } }
    { const px = 4, py = -10, pw = 34, pd = 11.5; U.as('plain').rect(px, py, pw + 1.2, pd + 1.2, 0, 0.036, tc(G.plazaEdge)); U.as('slab').rect(px, py, pw, pd, 0, 0.045, tc(G.plaza)); }
    /* every path's edge goes down before any path's paving, so where two meet the edge does not cross */
    const runs = [];
    for (let i = 0; i < legs.length; i++) { let run = []; for (const q of land.spline(legs[i], 1.0, 300 + i)) { if (paved(q.x, q.y)) { if (run.length > 2) runs.push(run); run = []; } else run.push(q); } if (run.length > 2) runs.push(run); }
    /* a hole's cart path does not stop in the grass: each end runs on to the nearest walk */
    const spur = (q, h) => { let best = null, bd = 22; for (const r of runs) for (const p of r) { const l = Math.hypot(p.x - q.x, p.y - q.y); if (l >= bd) continue; let ok = true; for (let i = 1; i < 6 && ok; i++) { const x = q.x + (p.x - q.x) * i / 6, y = q.y + (p.y - q.y) * i / 6; for (const o of HOLES) if (S.open.includes(o.ord) && offLine([o], x, y) < fh + (o === h ? 0.4 : 1)) { ok = false; break; } if (ok) for (let k = 0; k < BUNK.length; k += 4) if (Math.hypot(BUNK[k] - x, BUNK[k + 1] - y) < BUNK[k + 2] + 1.2) ok = false; for (const z of WATER) if (Math.hypot(z.x - x, z.y - y) < z.r + 1.5) ok = false; if (ok) for (const b of ROOM.box) if (offBox(b, x, y) < 1.3) ok = false; } if (ok) { bd = l; best = p; } } return best; };
    U.as('plain'); for (const r of runs) U.band(r, () => 0.7, 0.052, () => tc(G.pathEdge), true);
    U.as('brick'); for (const r of runs) U.band(r, () => 0.52, 0.056, () => tc(G.path), true);
    for (const h of HOLES) {
      if (!S.open.includes(h.ord)) continue;
      const line = land.spline(h.line, 1.0, h.ord * 7), tee = h.line[0], gr = h.line[h.line.length - 1];
      if (S.carts) { const CL = cartLine(h), pts = [], n = Math.max(2, Math.round(CL.len / 2)); for (let q = 0; q <= n; q++) pts.push(CL.at(CL.len * q / n, {}));
        const a = spur(pts[0], h), z = spur(pts[pts.length - 1], h), all = [pts]; if (a) all.push([a, pts[0]]); if (z) all.push([pts[pts.length - 1], z]);
        for (const q of all) U.as('plain').band(q, () => 1.0, 0.04, () => tc(G.cartEdge), true); for (const q of all) U.as('cart').band(q, () => 0.8, 0.044, () => tc(G.cart), true); }
      const wave = i => 1 + 0.16 * Math.sin(i * 0.19 + h.ord * 3) + 0.08 * Math.sin(i * 0.53 + h.ord);
      U.as('rough').band(line, (t, i) => (fh + 1.7) * (1 + 0.12 * Math.sin(i * 0.21 + h.ord)) * (t < 0.08 ? 0.6 + t * 5 : 1), 0.03, () => tc(G.semi));
      let k0 = 0; while (k0 < line.length - 4 && Math.hypot(line[k0].x - tee.x, line[k0].y - tee.y) < d.teeR * 2 + 2.6) k0++;
      const sub = line.slice(k0);
      if (sub.length > 3) { U.as('plain').band(sub, (t, i) => (fh + 0.25) * wave(i) * Math.min(1, 0.5 + t * 4), 0.058, () => tc(G.cut)); U.as('fair').band(sub, (t, i) => fh * wave(i) * Math.min(1, 0.5 + t * 4), 0.06, () => tc(G.fair)); }
      /* the tee: six mown stripes across the line of play, in a darker border */
      const ang = Math.atan2(line[2].y - tee.y, line[2].x - tee.x), lv = L['hole_' + h.ord + ':lv'] || 1, tw = d.teeR * (lv >= 2 ? 3.0 : 2.7), td = d.teeR * (lv >= 2 ? 2.3 : 2.0);
      if (lv >= 2) U.as('plain').rect(tee.x + 0.13, tee.y - 0.13, tw + 0.4, td + 0.4, ang, 0.062, tc(G.teeSide));   // the raised box: its near bank
      U.as('plain').rect(tee.x, tee.y, tw + 0.4, td + 0.4, ang, 0.064, tc(G.teeEdge));
      for (let k = 0; k < 6; k++) { const u = (k + 0.5) / 6 * tw - tw / 2; U.rect(tee.x + Math.cos(ang) * u, tee.y + Math.sin(ang) * u, tw / 6, td, ang, 0.066, tc(k % 2 ? G.teeA : G.teeB)); }
      { const f0 = alongLine(h.line, 0); for (const [at, f] of [[5, 6], [8, -3.3]]) if (lv >= at) { const x = tee.x + f0.fx * f, y = tee.y + f0.fy * f; U.as('plain').fan(land.blobPts(x, y, 1.35, 9, 0, 16), x, y, 0.064, tc(G.teeEdge)); U.as('green').fan(land.blobPts(x, y, 1.15, 9, 0, 16), x, y, 0.066, tc(G.teeA)); } }   // the forward and the back tee
      U.as('rough').fan(land.blobPts(gr.x, gr.y, d.greenR + 0.85, h.ord * 5 + 1, 0.14, 28), gr.x, gr.y, 0.062, tc(G.fringe));
    }
    /* sand: a grass lip, the shaded wall under its far side, then the sand, set a little toward the camera (it looks north west) */
    for (let i = 0; i < BUNK.length; i += 4) {
      const x = BUNK[i], y = BUNK[i + 1], r = BUNK[i + 2], sd = 2000 + BUNK[i + 3] * 3 + i, o = 0.11;
      U.as('plain').fan(land.blobPts(x, y, r + 0.35, sd, 0.3, 30), x, y, 0.066, tc(G.lipGrass));
      U.fan(land.blobPts(x, y, r + 0.1, sd, 0.3, 30), x, y, 0.068, tc(G.lip));
      U.as('sand').fan(land.blobPts(x + o, y - o, r - 0.06, sd, 0.3, 30), x + o, y - o, 0.07, tc(G.sand));
    }
    /* water: a reedy bank, an earth wall that shows on the far side, then the bed (a surface with glints goes over it) */
    for (let w = 0; w < WATER.length; w++) {
      const z = WATER[w], sd = 4000 + w;
      U.as('rough').fan(land.blobPts(z.x, z.y, z.r + 0.95, sd, 0.18, 32), z.x, z.y, 0.062, tc(G.reeds));
      U.as('plain').fan(land.blobPts(z.x - 0.08, z.y + 0.08, z.r + 0.42, sd, 0.18, 32), z.x - 0.08, z.y + 0.08, 0.064, tc(G.bank));
      U.fan(land.blobPts(z.x - 0.08, z.y + 0.08, z.r + 0.12, sd, 0.18, 32), z.x - 0.08, z.y + 0.08, 0.066, tc(G.bankLow));
      U.as('water').fan(land.blobPts(z.x, z.y, z.r, sd, 0.18, 32), z.x, z.y, 0.068, tc(G.deep), tc(G.shallow));
    }
    /* (heights: the plaza is under a forecourt's circle, 0.05; a path is over a flower bed's soil, 0.05; the mown cuts are over a path; all are under the rings, 0.09) */
    if (L['putting_green:st'] === 'done') { const pg = map.puttingGreen; U.as('rough').fan(land.blobPts(pg.x, pg.y, pg.r + 0.8, 77, 0.12, 30), pg.x, pg.y, 0.062, tc(G.fringe)); U.as('green').fan(land.blobPts(pg.x, pg.y, pg.r, 77, 0.12, 30), pg.x, pg.y, 0.064, tc(G.putt)); }
  }
  /* the signs and pads, drawn again on their own (the brand's fonts can arrive after the first build) */
  let signName = null, gateSign = '', capturedSign = null;   // the gate sign's text, as last drawn and as last captured (capture)
  let fontsOn = false;   // the brand's fonts, once the page says they have loaded (relabel(S, ctx, true))
  function relabel(S, ctx, fonts) {
    if (fonts) fontsOn = true;
    if (labels) { scene.remove(labels); labels.geometry.dispose(); labels.material.map.dispose(); labels.material.dispose(); }
    labels = buildLabels(S, ctx); labels.frustumCulled = false; labels.renderOrder = 4; scene.add(labels); if (PIXEL) ghostFlat(labels, 0.9);
    if (padMesh) { scene.remove(padMesh); padMesh.geometry.dispose(); padMesh.material.map.dispose(); padMesh.material.dispose(); padMesh.userData.fill.geometry.dispose(); padMesh.userData.fill.material.dispose(); }
    padMesh = buildPads(S, ctx); scene.add(padMesh); if (PIXEL) ghostFlat(padMesh, 0.72);
  }
  /* A GHOST OF THE NEXT UPGRADE (the owner, 2026-12-09). After the world is built, the same code runs once more as a
     DRY pass: every upgrade one level on, every pad you could build built, nothing drawn. A piece the real world does
     not have yet is caught instead of built: that is exactly what the next purchase adds, and where. Each place's
     pieces become one faint white shape that shows when you are near. The dry pass writes to sinks that swallow
     everything, skips the land, the trees and the models, and stops before any mesh is made, so it costs a fraction
     of a rebuild and never needs a second list of what each level adds. */
  const SINK = new Proxy(function () {}, { get: (t, k) => (k === 'length' ? 0 : k === Symbol.toPrimitive ? () => 0 : SINK), apply: () => SINK, set: () => true });
  let dryRun = false, catching = 0;
  /* NO PREVIEWS OF WHAT IS NOT BUILT (the owner, 2026-12-13: "I don't like the hollowed out objects that aren't built it's too
     messy"). The see-through shapes of the next upgrade and their pegged out footprints are gone. A place shows what
     stands there, its pad says the price, and its card names what the next level adds. (`build` still takes `dry`, the
     pass that drew them. Nothing calls it.) */
  function rebuild(S, ctx) { build(S, ctx, null); }
  function build(S, ctx, dry) {
    const HOLES = S.holes || map.holes;
    club = cfg.brand.club[S.brand ? S.brand.club : 'orange'] || C.accent;
    const L = looksOf(S, cfg, {});
    if (!dry) L0 = L;
    if (dry) {
      /* the looks one purchase on: each upgrade a level up, each place you could build now built at its first level */
      const every = cfg.economy.tierEvery, can = {};
      for (const st of stationsOf(S, ctx, [], true)) if (st.pad && st.st === 'open' && cfg.economy.places[st.place] && cfg.economy.places[st.place].build) can[cfg.economy.places[st.place].build] = true;
      for (const id in cfg.economy.upgrades) {
        const u = cfg.economy.upgrades[id], lv = L[id + ':lv'];
        if (lv > 0) { if (lv < (u.max || cfg.economy.upgradeMax)) { L[id + ':lv'] = lv + 1; L[id] = Math.floor(lv / every); } }
        else if (u.needs && can[u.needs]) { L[u.needs + ':st'] = 'done'; L[id + ':lv'] = 1; L[id] = 0; }
      }
    } else {
      lastS = S; lastCtx = ctx; buckets = {}; flagged = 0;
      if (artGroup) { scene.remove(artGroup); for (const m of artGroup.children) m.geometry.dispose(); artGroup = null; }
      for (let i = 0; i < PLAYER_SLOT; i++) if (chars[i]) { scene.remove(chars[i].root); chars[i].mixer.stopAllAction(); chars[i] = null; }
      if (world) { scene.remove(world); world.traverse(o => { if (o.geometry) o.geometry.dispose(); }); }
      for (const m of [natural, greenMesh, waterMesh, turf, fine]) if (m) { scene.remove(m); m.traverse(o => { if (o.geometry) o.geometry.dispose(); }); }
      natural = greenMesh = waterMesh = turf = fine = null; pendingDetail = null;
    }
    const B = dry ? SINK : new Batch(), F = dry ? SINK : new Batch(), b = map.bounds, d = map.draw;   // F: the fine things of the rough (blades, daisies), which cast no shadow and are left out of the Map
    const T = id => (L[id] === undefined ? 0 : L[id]);
    /* THE LAND: a level shelf under every tee, green, pad and pond, then the ground follows the hills */
    /* the pond is the land's own (map.pond): a property by the sea has none */
    const POND = map.pond === undefined ? { x: 22.5, y: 49.5, r: 5.5 } : map.pond, shelves = POND ? [{ x: POND.x, y: POND.y, r: POND.r + 1.5 }] : [], SEA = !!land.coast;
    for (const h of HOLES) { const t0 = h.line[0], g0 = h.line[h.line.length - 1]; shelves.push({ x: t0.x, y: t0.y, r: 3 }, { x: g0.x, y: g0.y, r: d.greenR + 2 }); for (const z of h.hazards || []) if (z.type === 'water') shelves.push({ x: z.x, y: z.y, r: z.r + 1 }); }
    for (const id in map.places) shelves.push({ x: map.places[id].x, y: map.places[id].y, r: 3 });
    for (const id in map.late || {}) shelves.push({ x: map.late[id].x, y: map.late[id].y, r: 5 });   // a late build sits level
    for (const o of map.obstacles || []) shelves.push({ x: o.x, y: o.y - 1.4, r: 3.2 });
    if (!dry) { land.setShelves(shelves); land.lift(); }
    const O = dry ? SINK : new land.Organic(), AO = [], WATER = POND ? [POND] : [], BUNK = [];
    const OT = dry || wsDone('land') && wsDone('props') ? SINK : new land.Organic();   // the trees' own shapes: their pictures stand in for them once they land (wsFill)
    /* A PAINTED BUILDING'S NEW LEVEL IS AN EVENT (the feel pass, 2026-12-22): its old picture stands on inside a scaffold until
       the new one lands. What stood here before this build is remembered to tell which those are. */
    const wsWas = new Map(), wsHad = new Set(); if (!dry) PINS.length = 0;
    if (!dry) { for (const k of seen) wsHad.add(k.slice(0, k.indexOf(':'))); for (const w of WS.want) if (w.g !== 'tree' && w.g !== 'props') { wsHad.add(w.g); if (!w.hide && WS.by && w.m && WS.by[w.m]) wsWas.set(w.g, w.old || w.m); } }
    if (!dry) { IDLE.length = 0; WS.want = []; for (const o of WS.groups.values()) for (const m of o.proxy ? o.meshes.concat(o.proxy) : o.meshes) { m.removeFromParent(); m.traverse(q => { if (q.geometry) q.geometry.dispose(); }); } WS.groups.clear(); }
    /* PIECES. Anything an upgrade, a build or a new morning adds is a piece with a name. One seen before is drawn into the
       world; one new since the last rebuild gets a little mesh of its own and rises out of the ground (draw). */
    if (!dry) cartLv = L['my_cart:lv'] || 1;
    const fresh = []; let riseCalls = 0;
    /* A PAINTED BUILDING'S OWN SHAPES. Whatever is drawn between gOpen and gClose, and every piece painted() names, belongs
       to a building that has a picture (WS). Those triangles are kept apart from the world, so that once the picture is
       up they can stop being drawn and only cast its shadow. A piece of such a building does not rise: its picture changes,
       inside the scaffold. */
    const GR = []; let gAt = null;
    const gOpen = id => { gAt = { g: id, a: B.p.length }; }, gClose = () => { if (gAt) { gAt.b = B.p.length; GR.push(gAt); gAt = null; } };
    const painted = key => { const g = key.slice(0, key.indexOf(':')); return WS_BUILT[g] && WS_BUILT[g](key) ? g : WS_PROPS.test(key) ? 'props' : null; };
    if (!dry) { B.pics = { GR, art: {} }; O.pics = OT; }
    const piece = (key, fn) => {
      if (dry) {
        if (seen.has(key)) return;
        const nb = new Batch(), no = new land.Organic(), keep = buckets; buckets = {};
        catching++; fn(nb, no); catching--; dry.push({ key, nb, no, art: buckets }); buckets = keep;
        return;
      }
      const isNew = builtOnce && !seen.has(key); seen.add(key);
      /* THE DRAW BUDGET: each piece that rises is a few draw calls of its own. Pieces rise until they have used RISE_CALLS of them; any more
         in that rebuild go straight into the world. A bot's spending spree once put a phone at 159 calls (2026-12-11). */
      const pg = painted(key);
      if (pg && (!isNew || riseCalls >= RISE_CALLS || wsUp(pg))) { const a = B.p.length; fn(B, O); if (!gAt && pg !== 'props') GR.push({ g: pg, a, b: B.p.length });
        if (isNew && riseCalls < RISE_CALLS) { const nb = new Batch(), no = new land.Organic(), keep = buckets; buckets = {}; fn(nb, no); fresh.push({ nb, no, art: buckets, pic: true, pg }); riseCalls++; buckets = keep; }   // its scaffold still goes up round the picture, and the price still counts down over it (main.js peekAt waits on fresh)
        return; }   // (a prop's own shapes are put aside by pic)
      if (!isNew || riseCalls >= RISE_CALLS) { fn(B, O); return; }
      const nb = new Batch(), no = new land.Organic(), keep = buckets; buckets = {};
      fn(nb, no); fresh.push({ nb, no, art: buckets }); riseCalls += 1 + (nb.p.length ? 1 : 0) + (no.p.length ? 1 : 0) + Object.keys(buckets).length; buckets = keep;
    };
    const NE = (netOf(ctx) || {}).edges || [], lines = HOLES.map(h => h.line.map(q => q.x + ',' + q.y).join(';') + (h.hazards || []).map(z => z.x + ',' + z.y).join(';')).join('|'); if (!dry && lines !== homesOf) { homesOf = lines; HOMES.clear(); const LT = map.late || {}; for (const k in SEATS) delete SEATS[k]; if (map.snackShack) SEATS.snack = tables(map.snackShack.x + 3, map.snackShack.y, 10, HOLES, NE); if (LT.halfway) SEATS.halfway = tables(LT.halfway.x + 5, LT.halfway.y, 8, HOLES, NE); }
    /* a tree the player's own design put there stands exactly there: it is in play */
    const stay = (x, y, i) => { if (!dry) plant(O, x, y, i, 0.85 + hash(i) * 0.3, false, -1); };
    const plant = (o, x, y, i, k, far, reach) => { const kind = i % 3 === 0 ? 'p' : 'b', a = reach < 0 ? { x, y, k } : home(kind, k, i, x, y, reach, HOLES, NE); if (!a) return false;
      if (o === O) { land.tree(OT, a.x, a.y, i, a.k / (0.85 + hash(i) * 0.55), far || PIXEL); WS.want.push({ g: 'tree', kind, k: a.k, i, x: a.x, y: a.y, h: hAt(a.x, a.y) }); } else land.tree(o, a.x, a.y, i, a.k / (0.85 + hash(i) * 0.55)); AO.push(a.x + 0.5, a.y - 0.4, 2.2 + a.k, 0.32); return true; };
    const ntree = (x, y, i, sc, far) => { if (!dry) plant(O, x, y, i, (0.85 + hash(i) * 0.55) * (sc || 1), far, 12); };   // (no trees on the beach or in the water: treeFits)
    /* a tree a piece plants: a picture like any other once it stands in the world, its own shape while the piece is rising */
    const ptree = (o, x, y, i, sc) => { if (!dry) plant(o, x, y, i, (0.85 + hash(i) * 0.55) * (sc || 1), false, 5); };
    /* the ground beyond the property, flat, under the land's edge */
    if (!PIXEL || SEA) { const E = land.bounds, F = 140, c0 = 0x5c9f48, x0 = E.X0, x1 = E.X0 + E.W, y0 = E.Y0, y1 = E.Y0 + E.D;   // a frame round the land, not under it
      if (!PIXEL) { B.rect((x0 + x1) / 2, y0 - F / 2, E.W + F * 2, F, 0, c0); B.rect(x0 - F / 2, (y0 + y1) / 2, F, E.D, 0, c0); }
      if (!SEA) { B.rect((x0 + x1) / 2, y1 + F / 2, E.W + F * 2, F, 0, c0); B.rect(x1 + F / 2, (y0 + y1) / 2, F, E.D, 0, c0); }
      /* BY THE SEA: the north and the east are open water. The deep is a floor well under the surface; the surface is
         the same glass as a pond, one sheet over the sea bed the land paints (land.js), out to the horizon. */
      else { const deep = 0x2f79ad, FS = 900; B.rect((x0 + x1) / 2 + FS / 2, y1 + FS / 2, E.W + FS * 3, FS, -1.7, deep); B.rect(x1 + FS / 2, (y0 + y1) / 2, FS, E.D, -1.7, deep); B.rect(x0 - FS, y1 + FS / 2, FS * 2, FS, -1.7, deep); } }
    if (SEA) seaside(B, O, AO, S, F);
    /* the rough is alive: clumps of longer grass, a few daisies and stones, kept off the holes, the paths' middle and the buildings */
    const nearHole = (x, y) => { for (const h of HOLES) for (let i = 1; i < h.line.length; i++) { const p0 = h.line[i - 1], p1 = h.line[i], vx = p1.x - p0.x, vy = p1.y - p0.y, t = Math.max(0, Math.min(1, ((x - p0.x) * vx + (y - p0.y) * vy) / (vx * vx + vy * vy))); if (Math.hypot(x - p0.x - vx * t, y - p0.y - vy * t) < d.fairwayHalf + 3.6) return true; } return false; };
    const blocked = (x, y) => Math.abs(x - map.clubhouse.x) < 9 && Math.abs(y - map.clubhouse.y) < 7 || Math.abs(x - 4) < 19 && Math.abs(y + 10) < 7.5 || Math.abs(x - map.entrance.x) < 3 && y < map.parking.y || Math.abs(x - map.parking.x) < 10 && Math.abs(y - map.parking.y) < 6.5 || nearHole(x, y);
    /* and off every pad, the putting green and the walks, so nothing grows through a path or a price */
    const pgA = map.puttingGreen;
    const onWalk = (x, y) => { for (const [p0, p1] of NE) { const vx = p1.x - p0.x, vy = p1.y - p0.y, l2 = vx * vx + vy * vy || 1, t = Math.max(0, Math.min(1, ((x - p0.x) * vx + (y - p0.y) * vy) / l2)); if (Math.hypot(x - p0.x - vx * t, y - p0.y - vy * t) < 1.5) return true; } return false; };
    const onSpot = (x, y) => { if (Math.hypot(x - pgA.x, y - pgA.y) < pgA.r + 1.6) return true; for (const set of [map.places, map.pads]) for (const k in set || {}) if (Math.hypot(x - set[k].x, y - set[k].y) < 3.4) return true; return false; };
    for (let i = 0; i < 1500; i++) {
      const gx = b.x0 + hash(i * 3 + 11) * (b.x1 - b.x0), gy = map.road.y + 4 + hash(i * 3 + 12) * (b.y1 - map.road.y - 4);
      if (blocked(gx, gy) || onSpot(gx, gy) || onWalk(gx, gy)) continue;
      if (SEA && land.shoreD(gx, gy) < 7) continue;   // the beach is bare sand
      { let late = false; for (const k in map.late || {}) if (Math.hypot(gx - map.late[k].x, gy - map.late[k].y) < 7) late = true; if (late) continue; }
      const kind = i < 420 ? i % 9 : 3;   // the first 420 as before; the rest are long grass, and one in eight of those a few wild flowers
      if (i >= 420 && i % 8 === 0) { for (let k = 0; k < 3; k++) { const fx = gx + (hash(i + k * 7) - 0.5) * 1.2, fy = gy + (hash(i + k * 9) - 0.5) * 0.9, hh = 0.26 + hash(i + k) * 0.14;
        F.tri(fx - 0.03, 0, -fy, fx + 0.03, 0, -fy, fx, hh, -fy, 0x4f9a3c); F.disc(fx, fy, 0.13, hh, [0xffffff, 0xffe066, 0xf2a0c8][(i + k) % 3], 5); } continue; }
      /* LONG GRASS: a clump of blades standing out of the rough, darker at the root, so open ground has something on it */
      if (kind === 3 && i >= 420) { const n = 5 + (i % 3), sc = 0.8 + hash(i * 5 + 3) * 0.8;
        for (let k = 0; k < n; k++) { const ox = (hash(i * 7 + k) - 0.5) * 0.8 * sc, oy = (hash(i * 11 + k) - 0.5) * 0.5 * sc, hh = (0.4 + hash(i * 13 + k) * 0.55) * sc, w = 0.09 * sc, lean = (hash(i * 17 + k) - 0.5) * 0.5 * hh;
          F.tri(gx + ox - w, 0, -(gy + oy), gx + ox + w, 0, -(gy + oy), gx + ox + lean, hh, -(gy + oy), [0x4f9a3c, 0x3f8433, 0x62ad48][k % 3]); }   // one blade is one triangle, facing the camera
        continue; }
      if (kind === 0) { nrock(O, gx, gy, i, 0.35 + hash(i) * 0.4); continue; }
      if (kind === 2) { nbush(O, gx, gy, i, 0.55 + hash(i + 1) * 0.4); AO.push(gx, gy, 1.3, 0.2); continue; }
      if (kind === 1) { for (let k = 0; k < 4; k++) { const fx = gx + (hash(i + k * 7) - 0.5) * 1.4, fy = gy + (hash(i + k * 9) - 0.5) * 1.4; F.cyl(fx, fy, 0.03, 0.03, 0, 0.3, C.leaf, 4); F.cyl(fx, fy, 0.14, 0.14, 0.3, 0.05, k % 2 ? 0xffffff : 0xffe066, 6); } continue; }
    }
    /* THE PLAZA: a paved forecourt in front of the clubhouse. The counter, the queue, the cart and the barn's door all
       sit on it, so everything you work at reads as one place. Stone paving with a darker edge and laid joints. */
    {
      const px = 4, py = -10, pw = 34, pd = 11.5;
      if (!PIXEL) {   // (the pixel picture's paving is laid with the paths: clubGround)
      B.rect(px, py, pw + 1.2, pd + 1.2, 0.045, 0xb9ab88);
      B.rect(px, py, pw, pd, 0.05, 0xe9dcbc);
      for (let i = 1; i < 12; i++) B.rect(px - pw / 2 + i * pw / 12, py, 0.08, pd, 0.052, 0xd8c9a6);
      for (let j = 1; j < 4; j++) B.rect(px, py - pd / 2 + j * pd / 4, pw, 0.08, 0.052, 0xd8c9a6); }
      for (const sx of [-1, 1]) pic(B, [['planter', px + sx * (pw / 2 - 1), py - pd / 2 + 0.9]], () => { B.cyl(px + sx * (pw / 2 - 1), py - pd / 2 + 0.9, 0.8, 0.9, 0, 0.7, 0x9c8b6a, 10); B.cyl(px + sx * (pw / 2 - 1), py - pd / 2 + 0.9, 0.7, 0.7, 0.7, 0.05, C.soil, 10); flowers(B, px + sx * (pw / 2 - 1), py - pd / 2 + 0.9, 0.5, 70 + sx); });
      for (const sx of [-1, 1]) lamp(B, px + sx * 9, py - pd / 2 + 0.6);
    }
    /* the road along the south edge, its centre line, and the property's fence */
    const rd = map.road;
    const rx0 = b.x0 - 800, rx1 = SEA ? map.coast[map.coast.length - 1][0] - 5 : b.x1 + 800;   // out of sight both ways, but never over the sea
    B.rect((rx0 + rx1) / 2, rd.y, rx1 - rx0, rd.w, 0.03, C.road);
    B.rect((rx0 + rx1) / 2, rd.y + rd.w / 2 + 0.3, rx1 - rx0, 0.6, 0.032, C.kerb);
    for (let x = b.x0 - 60; x < Math.min(rx1, b.x1 + 60); x += 5) B.rect(x, rd.y, 2.2, 0.25, 0.034, C.white);
    fence(B, b.x0, rd.y + 4, map.entrance.x - 3, rd.y + 4); fence(B, map.entrance.x + 3, rd.y + 4, b.x1, rd.y + 4);

    /* the way in: a drive from the road straight up to the parking lot */
    const pk = map.parking, pt = T('parking');
    B.strip([{ x: map.entrance.x, y: map.road.y }, { x: map.entrance.x, y: pk.y - pk.d / 2 + 0.5 }], 1.6, 0.03, pt ? C.road : C.gravel, pt ? C.road : C.gravel, 1);
    const pw = pk.w + pt * 2, pd = pk.d + pt;
    B.rect(pk.x, pk.y, pw + 0.6, pd + 0.6, 0.032, pt ? C.kerb : C.gravel2);
    B.rect(pk.x, pk.y, pw, pd, 0.036, pt ? C.road : C.gravel);
    const bays = Math.floor(pw / 2.2);
    if (pt) for (let i = 0; i <= bays; i++) for (const sy of [-1, 1]) B.rect(pk.x - pw / 2 + 0.6 + i * 2.2, pk.y + sy * (pd / 2 - 1.7), 0.14, 3, 0.04, C.white);
    const booked = S.groups.length;
    const plv = L['parking:lv'] || 1;   // a better lot fills up: one more car is parked every level
    for (let i = 0; i < Math.min(booked + 1 + plv, bays * 2 - 1, 10); i++) car(B, pk.x - pw / 2 + 1.7 + (i >> 1) * 2.2, pk.y + (i % 2 ? 1 : -1) * (pd / 2 - 1.7), i + S.no);
    if (pt >= 2) piece('parking:T2', (B) => { for (let i = 0; i < 4; i++) B.rect(map.gate.x - 1.2 + i * 0.8, pk.y + pd / 2 - 0.9, 0.45, 1.5, 0.042, C.white); });   // the bigger lot: a crossing up to the gate
    if (pt >= 1) piece('parking:T1', (B) => hedge(B, pk.x, pk.y - pd / 2 - 1, pw, 0.8));
    if (pt >= 3) piece('parking:T3', (B) => { flowers(B, pk.x - pw / 2 - 1.6, pk.y + pd / 2 + 1, 1.2, 7); flowers(B, pk.x + pw / 2 + 1.6, pk.y + pd / 2 + 1, 1.2, 9); for (let i = 0; i < 4; i++) flowers(B, pk.x - pw / 2 + 2 + i * (pw - 4) / 3, pk.y - pd / 2 - 2.2, 0.8, 11 + i); });

    /* paths, each with a darker edge under it */
    /* THE CART PATHS are the walks' own network (map.paths, sim.js pathNet): the way groups really go, round the holes */
    const onGreen = q => HOLES.some(h => { const g = h.line[h.line.length - 1]; return Math.hypot(q.x - g.x, q.y - g.y) < 0.1; });
    const trim = (q, o) => { const dx = o.x - q.x, dy = o.y - q.y, l = Math.hypot(dx, dy) || 1, k = Math.min(0.45, (d.greenR + 1.6) / l); return { x: q.x + dx * k, y: q.y + dy * k }; };
    const net = netOf(ctx), legs = net ? net.edges.map(([a, c]) => [onGreen(a) ? trim(a, c) : a, onGreen(c) ? trim(c, a) : c]) : [];   // a path stops at a green's edge
    legs.push([map.waypoints.toTee[0], map.pads.cart_barn, map.snackShack], [map.waypoints.toTee[1], { x: map.puttingGreen.x - 5, y: map.puttingGreen.y - 1 }], [map.shopExit, { x: map.mowerPark.x + 2, y: map.mowerPark.y - 1 }]);
    /* (the paths are painted on the land, below, as curves) */
    /* a pond, for the look of it */
    if (POND) for (let i = 0; i < 7; i++) { const a = i * 0.9 + 0.3, rx = POND.x + Math.cos(a) * (POND.r + 1.1), ry = POND.y + Math.sin(a) * (POND.r + 1.1); if (i % 3) nrock(O, rx, ry, i + 30, 0.4 + hash(i) * 0.35, true); else for (let k = 0; k < 5; k++) B.cyl(rx + (hash(i + k) - 0.5) * 1.2, ry + (hash(i + k * 3) - 0.5) * 1.2, 0.05, 0.02, 0, 1.1 + hash(k + i) * 0.6, 0x6f8a3a, 3); }

    /* holes: turf for the open ones, overgrowth and rope for the rest */
    for (const h of HOLES) {
      const open = S.open.includes(h.ord), tee = h.line[0], gr = h.line[h.line.length - 1], ht = T('hole_' + h.ord);
      if (open) {
        /* the turf, the water and the sand are painted on the land (below); the trees here are real */
        for (const z of h.hazards || []) if (z.type === 'water') WATER.push(z); else if (z.type === 'bunker') BUNK.push(z.x, z.y, z.r, h.ord);
        { let ti = 0; for (const z of h.hazards || []) if (z.type === 'trees') { stay(z.x - 0.5, z.y, 700 + h.ord * 20 + ti++); stay(z.x + 0.7, z.y + 0.6, 700 + h.ord * 20 + ti++); } }
        /* the tee markers, the pin and the hole's sign: a hole that opens overnight rises out of the ground in the morning */
        if (!dry) PINS.push(gr.x, gr.y, FLAGS[Math.max(0, Math.min(3, ht | 0))]);
        piece('open:' + h.ord, (B) => {
          for (const sx of [-1, 1]) teeBall(B, tee.x + sx * 0.9, tee.y + 0.5, TEES[ht]);
          B.disc(gr.x, gr.y, 0.2, 0.07, C.dark, 8); B.cyl(gr.x, gr.y, 0.05, 0.05, 0, 2.9, C.white, 5);   // the cup and the pin: its flag flies (pins)
          for (const sx of [-0.5, 0.5]) B.cyl(tee.x - 2 + sx, tee.y + 0.2, 0.07, 0.07, 0, 1.5, 0x8a5a33, 5); B.box(tee.x - 2, tee.y + 0.2, 1.25, 0.1, 0.72, 0.62, 0xf2ead2); B.box(tee.x - 2, tee.y + 0.2, 1.35, 0.14, 1.34, 0.2, TEES[ht] === 0xf7f5ee ? club : TEES[ht]);   // the hole's board: cream, under a band of colour
        });
        /* with a cart barn, a cart path runs beside the hole: the guests' carts keep to it (cartLine) */
        if (S.carts && !PIXEL) piece('cartpath:' + h.ord, (B) => { const CL = cartLine(h), pts = [], n = Math.max(2, Math.round(CL.len / 2)); for (let q = 0; q <= n; q++) pts.push(CL.at(CL.len * q / n, {})); B.strip(pts, 1.0, 0.03, C.pathEdge, C.pathEdge, 1); B.strip(pts, 0.78, 0.036, C.path, C.path, 1); });   // in short lengths, so it lies on the hills
        /* THE HOLE'S LADDER (config economy.looks.hole): the course itself gets better. A raised tee box, trees that frame
           the green, a forward tee, fescue in the rough, a back tee, a stone tee sign. The sand comes with every third level. */
        const hlv = L['hole_' + h.ord + ':lv'] || 1, hstep = (lv, fn) => { if (hlv >= lv) piece('hole_' + h.ord + ':L' + lv, fn); };
        let hlen = 0; for (let k = 1; k < h.line.length; k++) hlen += Math.hypot(h.line[k].x - h.line[k - 1].x, h.line[k].y - h.line[k - 1].y);
        const f0 = alongLine(h.line, 0), lx0 = -f0.fy, ly0 = f0.fx;   // the way the hole leaves the tee, and its left
        if (!PIXEL) hstep(2, (B) => { B.box(tee.x, tee.y, 3.0, 3.0, 0, 0.1, C.wild, C.tee); for (let k = 0; k < 3; k++) B.rect(tee.x - 1.0 + k * 1.0, tee.y, 0.5, 2.8, 0.106, C.fairB); });
        hstep(3, (B, O) => { const e = alongLine(h.line, hlen); [[d.greenR + 5, -3.4], [d.greenR + 6.5, 0.4], [d.greenR + 5, 4]].forEach(([f, sd], k) => { const x = gr.x + e.fx * f - e.fy * sd, y = gr.y + e.fy * f + e.fx * sd;
          if (onSpot(x, y) || onWalk(x, y) || offLine(HOLES, x, y) < d.fairwayHalf + 4.5 || (SEA && land.shoreD(x, y) < 15)) return; ptree(O, x, y, h.ord * 13 + k + 2000, 1.05); }); });
        hstep(5, (B) => { const x = tee.x + f0.fx * 6, y = tee.y + f0.fy * 6; if (!PIXEL) B.disc(x, y, 1.3, 0.06, C.tee, 12); for (const sg of [-0.8, 0.8]) B.cyl(x + lx0 * sg, y + ly0 * sg, 0.13, 0.13, 0.06, 0.2, C.bad, 6); });
        hstep(6, (B0) => { const B = B0 === SINK || !B0.pics ? B0 : F; for (let i = 0; i < 16; i++) { const p = alongLine(h.line, hlen * (0.12 + i * 0.05)), sg = i % 2 ? 1 : -1, o = d.fairwayHalf + 2.6 + hash(h.ord * 31 + i) * 1.8, x = p.x - p.fy * sg * o, y = p.y + p.fx * sg * o;
          if (onSpot(x, y) || onWalk(x, y)) continue;
          for (let k = 0; k < 3; k++) B.cyl(x + (hash(i * 7 + k) - 0.5) * 0.7, y + (hash(i * 7 + k + 3) - 0.5) * 0.7, 0.17, 0.01, 0, 0.7 + hash(i + k) * 0.45, k % 2 ? 0xd9c46a : 0xc2ad55, 3); } });
        hstep(8, (B) => { const x = tee.x - f0.fx * 3.3, y = tee.y - f0.fy * 3.3; if (!PIXEL) B.disc(x, y, 1.25, 0.06, C.tee, 12); for (const sg of [-0.8, 0.8]) B.cyl(x + lx0 * sg, y + ly0 * sg, 0.13, 0.13, 0.06, 0.2, C.gold, 6); });
        hstep(9, (B) => { const x = tee.x - 2, y = tee.y + 0.2; B.box(x, y + 0.04, 1.9, 0.62, 0, 0.55, 0xb9b2a4, 0xfffdf6); B.box(x, y - 0.02, 1.45, 0.18, 1.54, 0.08, C.gold, C.gold); });
        if (ht >= 1) { const m = h.line[h.line.length - 2], gx = gr.x - m.x, gy = gr.y - m.y, gl = Math.hypot(gx, gy), px = -gy / gl, py = gx / gl;
          for (const sgn of [-1, 1]) { const bx = gr.x + px * sgn * (d.greenR + 1.9) - gx / gl * 1.2, by = gr.y + py * sgn * (d.greenR + 1.9) - gy / gl * 1.2; BUNK.push(bx, by, 1.25, h.ord * 3 + sgn); if (ht < 2) break; } }
        if (ht >= 2) { for (let i = 1; i < h.line.length; i++) { const a = h.line[i - 1], c = h.line[i], f = 0.55, sgn = i % 2 ? 1 : -1, sl = Math.hypot(c.x - a.x, c.y - a.y);
            const bx = a.x + (c.x - a.x) * f - (c.y - a.y) / sl * sgn * (d.fairwayHalf + 1.6), by = a.y + (c.y - a.y) * f + (c.x - a.x) / sl * sgn * (d.fairwayHalf + 1.6);
            BUNK.push(bx, by, 1.55, h.ord * 7 + i, bx + 1.2, by + 0.6, 1.05, h.ord * 7 + i + 50); }
        }
        if (ht >= 3) piece('hole_' + h.ord + ':rocks', (B, O) => { for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283 + h.ord; nrock(O, gr.x + Math.cos(a) * (d.greenR + 3.4), gr.y + Math.sin(a) * (d.greenR + 3.4), h.ord * 9 + i, 0.35 + hash(i + h.ord) * 0.25); } });
      } else {
        for (let i = 1; i < h.line.length; i++) {
          const a = h.line[i - 1], c = h.line[i], l = Math.hypot(c.x - a.x, c.y - a.y), nx = -(c.y - a.y) / l, ny = (c.x - a.x) / l, n = Math.round(l / 5);
          for (let j = 0; j <= n; j++) for (const sgn of [-1, 1]) B.cyl(a.x + (c.x - a.x) * j / n + nx * sgn * (d.fairwayHalf + 1.6), a.y + (c.y - a.y) * j / n + ny * sgn * (d.fairwayHalf + 1.6), 0.12, 0.12, 0, 1.0, C.rope, 5);
          for (const sgn of [-1, 1]) { const o = d.fairwayHalf + 1.6; B.quad(a.x + nx * sgn * o, 0.8, -(a.y + ny * sgn * o), c.x + nx * sgn * o, 0.8, -(c.y + ny * sgn * o), c.x + nx * sgn * o, 0.88, -(c.y + ny * sgn * o), a.x + nx * sgn * o, 0.88, -(a.y + ny * sgn * o), C.rope); }
        }
        B.cyl(tee.x + 2.5, tee.y - 1.5, 0.12, 0.12, 0, 1.7, C.wood, 5);
      }
    }

    /* THE CLUBHOUSE, built for this camera (it looks north, so the south front is the face of the building):
       a stone base, cream boards, a deep green roof with a pale ridge and wide eaves, tall framed windows with
       shutters, a brick chimney. It grows with its level: a side porch, then a clock tower with a flag, then gold trim. */
    const ch = map.clubhouse, ct = T('clubhouse'), zf = -(ch.y - ch.d / 2), W = ch.w, D = ch.d, clv = L['clubhouse:lv'] || 1, H = ch.h + 0.6 + (clv >= 8 ? 2.4 : 0);   // level 8 is a second storey: everything above the walls rides up with it
    const BR = cfg.brand, BW = BR.wall[S.brand ? S.brand.wall : 'cream'] || BR.wall.cream, BRF = BR.roof[S.brand ? S.brand.roof : 'green'] || BR.roof.green;
    const WALL = ct >= 3 ? BW[1] : BW[0], TRIM = 0xfffdf6, ROOF = BRF[0], ROOF2 = BRF[1], STONE = 0xb9b2a4, SHUT = BRF[0], GLASSC = 0x9fd8f2;
    if (!dry) { wsHex(wsTint[0], club, WS_REF[0]); wsHex(wsTint[1], ROOF, WS_REF[1]); wsHex(wsTint[2], BW[0], WS_REF[2]); WS.want.push({ g: 'clubhouse', m: 'clubhouse-' + Math.min(10, clv), x: ch.x, y: ch.y, h: hAt(ch.x, ch.y) }); }
    gOpen('clubhouse');
    B.box(ch.x, ch.y, W + 0.5, D + 0.5, 0, 0.5, STONE, STONE);                                   // the base
    B.box(ch.x, ch.y, W, D, 0.5, H - 0.5, WALL, WALL);                                           // the walls
    for (let i = 1; i < 5; i++) B.box(ch.x, ch.y - D / 2 - 0.01, W, 0.03, 0.5 + i * (H - 0.5) / 5, 0.04, 0xe2d9c4);   // board lines on the front
    B.box(ch.x, ch.y, W + 0.3, D + 0.3, H, 0.22, TRIM, TRIM);                                    // the eave board
    /* the roof's ridge runs north to south: the cream gable end, with a round window, faces the camera */
    B.gableY(ch.x, ch.y, W + 1.4, D + 1.6, H + 0.2, 3.0, ROOF, WALL);
    B.box(ch.x, ch.y, 0.4, D + 1.7, H + 3.12, 0.16, ROOF2, ROOF2);                               // the ridge
    for (const sx of [-1, 1]) B.quad(ch.x + sx * (W / 2 + 0.7), H + 0.2, zf + 0.82, ch.x + sx * (W / 2 + 0.7), H + 0.42, zf + 0.82, ch.x, H + 3.42, zf + 0.82, ch.x, H + 3.2, zf + 0.82, TRIM);   // the barge boards
    B.cyl(ch.x, ch.y - D / 2 - 0.82, 0.62, 0.62, H + 1.25, 0.02, TRIM, 16); B.cyl(ch.x, ch.y - D / 2 - 0.84, 0.46, 0.46, H + 1.25, 0.02, GLASSC, 16);   // (drawn flat: a marker; the tower carries the clock)
    B.box(ch.x - 4.4, ch.y + 1.6, 1.0, 1.0, H + 0.6, 2.2, C.brick, 0x8d4636); B.box(ch.x - 4.4, ch.y + 1.6, 1.2, 1.2, H + 2.8, 0.2, STONE, STONE);   // the chimney
    /* three tall windows on the front, left of the shop counter: frame, glass, a cross bar, shutters */
    for (let i = 0; i < 3; i++) {
      const wx = ch.x - 4.6 + i * 2.1, wz = ch.y - D / 2 - 0.04;
      B.box(wx, wz, 1.3, 0.08, 1.3, 2.0, TRIM, TRIM); B.box(wx, wz - 0.03, 1.06, 0.06, 1.42, 1.76, GLASSC, GLASSC);
      B.box(wx, wz - 0.06, 1.06, 0.04, 2.26, 0.08, TRIM, TRIM); B.box(wx, wz - 0.06, 0.08, 0.04, 1.42, 1.76, TRIM, TRIM);
      for (const sx of [-1, 1]) B.box(wx + sx * 0.86, wz - 0.02, 0.36, 0.06, 1.3, 2.0, SHUT, SHUT);
      B.box(wx, wz - 0.3, 1.5, 0.5, 0.95, 0.3, C.wood, C.soil); for (let k = 0; k < 4; k++) B.cyl(wx - 0.5 + k * 0.33, wz - 0.3, 0.14, 0.1, 1.25, 0.22, FLOWERS[(i + k) % 5], 6);   // a window box
    }
    gClose();
    hedge(B, ch.x - 3.4, ch.y - D / 2 - 1.15, 5.6, 0.7);
    if (ct >= 1) piece('clubhouse:T1', (B) => {                                                  // a porch on the west side
      const px0 = ch.x - W / 2 - 1.5;
      B.box(px0, ch.y, 2.6, D - 1.4, 0, 0.42, C.deck, C.wood);
      for (const sy of [-1, 0, 1]) B.cyl(px0 - 1.05, ch.y + sy * (D / 2 - 1.1), 0.14, 0.14, 0.42, 2.7, TRIM, 8);
      B.box(px0, ch.y, 3.0, D - 1.0, 3.12, 0.2, ROOF2, ROOF);
      bench(B, px0 + 0.2, ch.y + 1.2); bench(B, px0 + 0.2, ch.y - 1.2);
    });
    if (ct >= 2) piece('clubhouse:T2', (B) => {                                                  // a clock tower and the club flag
      const tx = ch.x - 0.6, ty = ch.y + 0.2;
      B.box(tx, ty, 2.0, 2.0, H + 1.6, 2.6, WALL, WALL); B.box(tx, ty, 2.3, 2.3, H + 4.2, 0.18, TRIM, TRIM);
      B.cyl(tx, ty, 1.5, 0.05, H + 4.38, 1.5, ROOF, 4);
      B.cyl(tx, ty - 1.02, 0.55, 0.55, H + 2.6, 0.01, TRIM, 14);
      B.cyl(tx, ty, 0.06, 0.06, H + 5.8, 2.2, TRIM, 5); B.tri(tx, H + 8.0, -ty, tx + 1.5, H + 7.6, -ty, tx, H + 7.2, -ty, club);
    });
    if (ct >= 3) piece('clubhouse:T3', (B) => { B.box(ch.x, ch.y, W + 0.36, D + 0.36, H - 0.12, 0.12, C.gold, C.gold); for (const sx of [-1, 1]) flowers(B, ch.x + sx * 5.2, ch.y - D / 2 - 2.6, 0.9, 30 + sx); });

    /* the pro shop: the counter on the clubhouse's south wall */
    const st = T('shop'), cx0 = map.counter.x, cy0 = ch.y - ch.d / 2 - 0.6;
    if (!dry) WS.want.push({ g: 'shop', m: 'shop-' + Math.min(10, L['shop:lv'] || 1), x: cx0, y: ch.y - ch.d / 2, h: hAt(ch.x, ch.y) });
    gOpen('shop');
    B.box(cx0, cy0, 4.2 + st * 0.5, 1.1, 0, 1.2, C.wood, C.sand);
    for (let i = 0; i < 6 + st; i++) B.box(cx0 - 2.2 - st * 0.25 + i * 0.8 + 0.4, cy0 - 0.45, 0.8, 1.9, 2.6, 0.2, i % 2 || st === 0 ? club : C.white);
    gClose();
    /* a wider awning on posts, then a striped canopy over the shop window, then gold round the sign (the levels between: the ladders) */
    const ex = ch.x + ch.w / 2, xe = ex + 0.8, yc = ch.y - ch.d / 2 + 1.7;   // the shop's extension stands against the clubhouse's east wall
    if (st >= 1) piece('shop:T1', (B) => { for (const sx of [-1, 1]) B.cyl(cx0 + sx * 2.7, cy0 - 1.3, 0.07, 0.07, 0, 2.6, 0xfffdf6, 5); B.box(cx0, cy0 - 1.38, 5.6, 0.06, 2.42, 0.2, club, club); });
    if (st >= 2) piece('shop:T2', (B) => { for (let i = 0; i < 5; i++) B.box(ex + 2.0, yc - 1.3 + i * 0.65, 0.9, 0.65, 2.5, 0.1, i % 2 ? C.white : club); });
    if (st >= 3) piece('shop:T3', (B) => { B.box(cx0, cy0 + 0.44, 3.5, 0.06, 3.15, 0.1, C.gold, C.gold); B.box(cx0, cy0 + 0.44, 3.5, 0.06, 4.05, 0.1, C.gold, C.gold); for (const sx of [-1, 1]) B.box(cx0 + sx * 1.7, cy0 + 0.44, 0.1, 0.06, 3.15, 1.0, C.gold, C.gold); B.box(xe + 0.1, yc - 0.1, 2.04, 3.84, 2.84, 0.07, C.gold, C.gold); });

    /* the starter's box by tee 1 */
    const sb = T('starter'), sx0 = map.teeRing.x - 3.6, sy0 = map.teeRing.y + 2.6;
    const slv = L['starter:lv'] || 1, hw = slv >= 8 ? 2.7 : 1.8, hfy = sy0 - hw / 2, SROOF = sb >= 3 ? C.gold : ROOF;   // the hut is a house from level 8
    if (!dry && sb >= 1) WS.want.push({ g: 'starter', m: 'starter-' + Math.min(10, slv), x: sx0, y: sy0, h: hAt(sx0, sy0) });
    if (sb === 0) B.box(sx0, sy0, 0.9, 0.7, 0, 1.1, C.wood, C.sand);
    else piece('starter:T1' + (sb >= 3 ? 'g' : '') + (slv >= 8 ? 'b' : ''), (B) => { house(B, sx0, sy0, hw, hw, 2.0, WALL, SROOF, 0.9); windows(B, sx0 + hw * 0.12, 0, 1.2, -hfy + 0.02, 0.9, 1); });
    if (sb >= 2) piece('starter:T2' + (slv >= 8 ? 'b' : ''), (B) => { const yg = sy0 - (hw + 1.2) / 2 - 0.02, h0 = 2.78; B.box(sx0, yg, 0.74, 0.04, h0, 0.74, C.dark, C.dark); B.box(sx0, yg - 0.03, 0.6, 0.03, h0 + 0.07, 0.6, C.white, C.white); B.box(sx0, yg - 0.05, 0.05, 0.02, h0 + 0.36, 0.26, C.dark, C.dark); B.box(sx0 + 0.1, yg - 0.05, 0.22, 0.02, h0 + 0.34, 0.05, C.dark, C.dark); });   // the clock, on the gable
    if (sb >= 3) piece('starter:T3', (B) => flowers(B, sx0, sy0 - 1.7, 0.8, 21));

    /* the mower shed */
    const sh = map.shed, sd = T('shed');
    AO.push(sh.x + 0.4, sh.y - 0.4, 5, 0.3);
    {
      const sdl = L['shed:lv'] || 1, shH = sh.h + (sdl >= 8 ? 0.9 : 0), fy = sh.y - sh.d / 2, lx2 = sh.x - sh.w / 2 - 1.6, TR = 0xfffdf6;   // level 8 raises the roof for a loft
      if (!dry) WS.want.push({ g: 'shed', m: 'shed-' + Math.min(10, sdl), x: sh.x, y: sh.y, h: hAt(sh.x, sh.y) });
      gOpen('shed');
      house(B, sh.x, sh.y, sh.w, sh.d, shH, sd >= 2 ? C.barn : C.wood, C.roof, 1.2);
      B.quad(sh.x - 1.1, 0, -fy + 0.02, sh.x + 1.1, 0, -fy + 0.02, sh.x + 1.1, 2.2, -fy + 0.02, sh.x - 1.1, 2.2, -fy + 0.02, C.dark);
      gClose();
      /* a wash bay, then red boards with white corner boards, then a workshop beside it and a cupola (the levels between: the ladders) */
      if (sd >= 1) piece('shed:T1', (B) => { const x = sh.x - sh.w / 2 - 1.2, y = fy - 1.5; B.rect(x, y, 2.4, 3.0, 0.05, 0xa9adb1); B.rect(x, y, 0.5, 0.5, 0.056, C.dark); B.disc(x + 0.5, y - 0.7, 0.5, 0.058, C.water2, 9); B.box(x - 1.2, y, 0.16, 3.0, 0, 0.5, 0xb8bcc0, 0xb8bcc0); });
      if (sd >= 2) piece('shed:T2' + (sdl >= 8 ? 'b' : ''), (B) => { for (const sx of [-1, 1]) for (const sy of [-1, 1]) B.box(sh.x + sx * sh.w / 2, sh.y + sy * sh.d / 2, 0.16, 0.16, 0.4, shH + 0.1, TR, TR); B.box(sh.x, fy - 0.03, sh.w, 0.05, 2.3, 0.12, TR, TR); });
      if (sd >= 3) piece('shed:T3', (B) => { house(B, lx2 - 0.1, sh.y, 3.0, 3.6, 2.0, C.barn, C.roof, 0.9);
        const top = shH + 0.5 + 1.2 + sh.w * 0.12; B.box(sh.x, sh.y, 0.9, 0.9, top + 0.1, 0.6, TR, TR); B.cyl(sh.x, sh.y, 0.8, 0.05, top + 0.7, 0.5, C.roof, 4); B.cyl(sh.x, sh.y, 0.03, 0.03, top + 1.2, 0.6, C.gold, 4); });
    }

    /* the cart barn, once built, and its carts */
    if (L['cart_barn:st'] === 'done') {
      const p = map.pads.cart_barn, t = T('cart_barn'), w = 7 + t, lv = L['cart_barn:lv'] || 1;
      AO.push(p.x + 1.5, p.y + 5, 6.5, 0.3);
      if (!dry) WS.want.push({ g: 'cart_barn', m: 'cartbarn-' + Math.min(3, t), x: p.x + 1, y: p.y + 5.5, h: hAt(p.x + 1, p.y + 5.5) });
      piece('cart_barn:built:' + t, (B) => {
        if (!house(B, p.x + 1, p.y + 5.5, w, 5, 3, WALL, ROOF, 1.3, 'building-e', 1.64))
          B.quad(p.x - 0.8, 0, -(p.y + 3) + 0.02, p.x + 2.8, 0, -(p.y + 3) + 0.02, p.x + 2.8, 2.3, -(p.y + 3) + 0.02, p.x - 0.8, 2.3, -(p.y + 3) + 0.02, C.dark);
      });
      /* THE YARD IS THE FLEET (2026-12-22): a cart for each one you own, up to YARD of them (the rest are in the barn). One that is
         out with a group is gone from the yard until it comes back (yardShow, every frame). */
      for (let i = 0; i < Math.min(YARD, fleetAt(lv)); i++) piece('cart_barn:cart:' + i, (B) => { const [qx, qy] = yardAt(p, i), n = WS.want.length; pic(B, [[i % 3 === 2 ? 'cart-1' : 'cart-0', qx, qy]], () => { B.box(qx, qy, 1.3, 2.1, 0.3, 0.45, C.cart); B.box(qx, qy - 0.1, 1.3, 1.7, 1.75, 0.1, i % 3 === 2 ? 0x2f8a5a : club); for (const a of [-0.55, 0.55]) for (const c of [-0.7, 0.7]) B.cyl(qx + a, qy + c, 0.06, 0.06, 0.75, 1.0, C.dark, 4); }); if (WS.want.length > n) { WS.want[n].yard = i; yardFree = -1; } });
    }

    /* the putting green: one more practice flag every level */
    const pg = map.puttingGreen;
    if (L['putting_green:st'] === 'done') {
      const t = T('putting_green'), lv = L['putting_green:lv'] || 1;
      for (let i = 0; i < 2 + lv; i++) piece('putting_green:flag:' + i, (B) => { const a = i * 2.4, r = pg.r * (0.35 + hash(i + 3) * 0.45), hx = pg.x + Math.cos(a) * r, hy = pg.y + Math.sin(a) * r; B.disc(hx, hy, 0.18, 0.064, C.dark, 8); B.cyl(hx, hy, 0.035, 0.035, 0, 1.1, C.white, 4); B.tri(hx, 1.1, -hy, hx + 0.5, 0.95, -hy, hx, 0.8, -hy, FLAGS[i % 4]); });
      if (t >= 1) piece('putting_green:T1', (B) => { bench(B, pg.x - pg.r - 1.6, pg.y); bench(B, pg.x + pg.r + 1.6, pg.y + 1); });
      if (t >= 2) piece('putting_green:T2', (B) => { for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283 + 0.4; hedge(B, pg.x + Math.cos(a) * (pg.r + 2.4), pg.y + Math.sin(a) * (pg.r + 2.4), 1.4, 0.7); } });
      if (t >= 3) piece('putting_green:T3', (B) => { flowers(B, pg.x - 3, pg.y + pg.r + 2.6, 1, 41); flowers(B, pg.x + 3, pg.y + pg.r + 2.6, 1, 43); });
    } else B.cyl(pg.x, pg.y, 0.1, 0.1, 0, 1.2, C.wood, 5);

    /* the snack shack, at the turn: one more table with a parasol every level, two rows */
    const ss = map.snackShack;
    if (L['snack_shack:st'] === 'done') {
      const lv = L['snack_shack:lv'] || 1;
      AO.push(ss.x + 0.5, ss.y - 0.4, 5, 0.3);
      if (!dry) WS.want.push({ g: 'snack_shack', m: 'snack', x: ss.x, y: ss.y, h: hAt(ss.x, ss.y) });
      piece('snack_shack:built', (B) => {
        if (!house(B, ss.x, ss.y, 5, 4, 2.6, C.cream, C.bad, 1.2, 'building-c', 0.88)) {
          for (let i = 0; i < 6; i++) B.box(ss.x - 2.5 + i * 0.84 + 0.42, ss.y - 2.6, 0.84, 1.4, 2.2, 0.15, i % 2 ? C.white : C.bad);
          B.box(ss.x, ss.y - 2.1, 3.4, 0.6, 0, 1.1, C.wood, C.sand);
        }
      });
      SEATS.snack.slice(0, lv).forEach((q, i) => piece('snack_shack:table:' + i, (B) => { const tx = q.x, ty = q.y; if (place(i % 2 ? 'detail-parasol-b' : 'detail-parasol-a', tx, ty, 5, 0)) return; B.cyl(tx, ty, 0.7, 0.7, 0.75, 0.1, C.white, 10); B.cyl(tx, ty, 0.08, 0.08, 0, 2.3, C.dark, 5); B.cyl(tx, ty, 1.3, 0.1, 2.0, 0.6, i % 2 ? club : C.water, 8); }));
    } else { B.rect(ss.x, ss.y, 5, 4, 0.04, C.gravel); B.cyl(ss.x, ss.y, 0.1, 0.1, 0, 1.2, C.wood, 5); }

    /* THE LATE BUILDS (config economy.late): a building beside each pad once it is built, and something more every level */
    const LATE = map.late || {};
    const tday = S.event === 'tourney';   // a tournament day: fans in the stands, on the ropes and in the field
    for (const id in LATE) {
      const at = LATE[id], st = L[id + ':st'], lv = L[id + ':lv'] || 1;
      if (st === 'building') { piece(id + ':plot', (B) => { B.rect(at.x, at.y, 6, 5, 0.04, C.gravel); B.cyl(at.x - 2.6, at.y, 0.1, 0.1, 0, 1.2, C.wood, 5); B.cyl(at.x + 2.6, at.y, 0.1, 0.1, 0, 1.2, C.wood, 5); }); continue; }
      if (st !== 'done') continue;
      AO.push(at.x + 0.4, at.y - 0.4, 4.5, 0.3);
      if (!dry && WS_LATE[id]) WS.want.push({ g: id, m: WS_LATE[id], x: at.x, y: at.y, h: hAt(at.x, at.y) });
      if (id === 'bar') {
        piece('bar:built', (B) => { house(B, at.x, at.y, 6, 4, 2.6, C.brick, C.roof, 1.1); B.box(at.x, at.y - 2.3, 4.6, 0.5, 2.3, 0.3, C.gold, C.gold); });
        for (let i = 0; i < Math.min(lv, 8); i++) piece('bar:table:' + i, (B) => { const side = i % 2 ? 1 : -1, tx = at.x + side * (5 + Math.floor(i / 4) * 2.4), ty = at.y + 1.2 - (Math.floor(i / 2) % 2) * 2.6; B.cyl(tx, ty, 0.6, 0.6, 0.75, 0.1, C.deck, 10); B.cyl(tx, ty, 0.08, 0.08, 0, 0.75, C.dark, 5); bench(B, tx, ty - 1); });
        if (lv >= 4) piece('bar:lamps', (B) => { lamp(B, at.x - 3.6, at.y - 2.8); lamp(B, at.x + 3.6, at.y - 2.8); });
      } else if (id === 'short_game') {
        piece('short_game:built', (B) => { B.disc(at.x, at.y, 3.6, 0.05, C.puttGreen, 20); B.disc(at.x + 4.6, at.y - 0.6, 1.5, 0.04, C.sand, 14); B.cyl(at.x + 0.6, at.y + 0.4, 0.04, 0.04, 0, 1.6, C.white, 4); B.box(at.x + 0.9, at.y + 0.4, 0.6, 0.05, 1.3, 0.35, C.accent, C.accent); });
        for (let i = 0; i < Math.min(lv - 1, 6); i++) piece('short_game:extra:' + i, (B) => { const a = Math.PI / 2 + i / 5 * Math.PI, x = at.x + Math.cos(a) * 5.4, y = at.y + Math.sin(a) * 4.2;   /* the west half: the pad is to the east */ if (i % 2) B.disc(x, y, 1.1, 0.04, C.sand, 12); else flowers(B, x, y, 0.8, 70 + i); });
      } else if (id === 'irrigation') {
        piece('irrigation:built', (B) => { house(B, at.x, at.y, 2.6, 2.4, 1.8, C.white, C.water, 0.7); B.cyl(at.x + 2.2, at.y, 0.7, 0.7, 0, 2.4, C.rock, 10); });
        for (let i = 0; i < Math.min(lv, 9); i++) piece('irrigation:head:' + i, (B) => { const x = at.x - 3 + (i % 3) * 3, y = at.y + 2.6 + Math.floor(i / 3) * 1.6; B.cyl(x, y, 0.12, 0.1, 0, 0.35, C.dark, 5); B.disc(x, y, 0.5, 0.36, C.water2, 8); });
      } else if (id === 'halfway') {
        piece('halfway:built', (B) => { house(B, at.x, at.y, 5, 4, 2.4, C.cream, C.barn, 1.1); });
        SEATS.halfway.slice(0, lv).forEach((q, i) => piece('halfway:table:' + i, (B) => { const tx = q.x, ty = q.y; if (place(i % 2 ? 'detail-parasol-b' : 'detail-parasol-a', tx, ty, 5, 0)) return; B.cyl(tx, ty, 0.7, 0.7, 0.75, 0.1, C.white, 10); B.cyl(tx, ty, 0.08, 0.08, 0, 2.3, C.dark, 5); B.cyl(tx, ty, 1.3, 0.1, 2.0, 0.6, i % 2 ? C.bad : C.water, 8); }));
      } else if (id === 'fleet') {
        piece('fleet:built', (B) => { house(B, at.x, at.y, 7, 5, 3.2, C.barn, C.roof, 1.4); });
        for (let i = 0; i < Math.min(lv, 6); i++) piece('fleet:mower:' + i, (B) => { const mx = at.x - 3 + (i % 3) * 3, my = at.y - 4.4 - Math.floor(i / 3) * 2.2; B.box(mx, my, 1.1, 1.6, 0.25, 0.5, C.mower); B.box(mx, my + 0.3, 0.8, 0.5, 0.75, 0.5, C.dark); });
      } else if (id === 'pavilion') {
        piece('pavilion:built', (B) => {
          B.box(at.x, at.y, 9, 6, 0, 0.3, C.deck, C.deck);
          for (const sx of [-1, 1]) for (const sy of [-1, 0, 1]) B.box(at.x + sx * 4.2, at.y + sy * 2.6, 0.3, 0.3, 0.3, 2.8, C.white, C.white);
          B.gable(at.x, at.y, 9.6, 6.6, 3.1, 1.6, C.white);
        });
        for (let i = 0; i < Math.min(lv, 10); i++) piece('pavilion:deco:' + i, (B) => { const x = at.x - 4.5 + (i % 5) * 2.25, y = at.y - 4.6 - Math.floor(i / 5) * 1.8; if (i % 2) lamp(B, x, y); else flowers(B, x, y, 0.8, 90 + i); });
      } else if (id === 'grandstands') {
        /* THE TOURNAMENT GROUNDS (config championship.needs). Five rows of seats facing the 18th green, south of them */
        piece('grandstands:built', (B) => {
          for (let i = 0; i < 5; i++) B.box(at.x, at.y - 1.8 + i * 0.9, 10, 0.9, 0, 0.5 + i * 0.55, C.rock, C.white);
          B.box(at.x, at.y + 2.75, 10, 0.2, 0, 4.3, C.roof, C.roof);
          for (const sx of [-1, 1]) { B.box(at.x + sx * 5.06, at.y, 0.12, 4.6, 0, 1.3, C.dark); B.cyl(at.x + sx * 4.8, at.y + 2.75, 0.06, 0.05, 4.3, 1.7, C.white, 4); B.box(at.x + sx * 4.8 + 0.5, at.y + 2.75, 0.9, 0.05, 5.4, 0.5, club, club); }
        });
        if (tday) for (let i = 0; i < 5; i++) for (let j = 0; j < 13; j++) if (hash(i * 31 + j + 7) < 0.86) fan(B, at.x - 4.5 + j * 0.75, at.y - 1.8 + i * 0.9, 0.5 + i * 0.55, i * 13 + j, true, 0);
      } else if (id === 'tv_tower') {
        piece('tv_tower:built', (B) => {
          for (const sx of [-1, 1]) for (const sy of [-1, 1]) B.cyl(at.x + sx * 1.1, at.y + sy * 1.1, 0.09, 0.09, 0, 5, C.rock, 4);
          for (const h of [1.6, 3.3]) { B.box(at.x, at.y - 1.1, 2.3, 0.08, h, 0.1, C.rock); B.box(at.x + 1.1, at.y, 0.08, 2.3, h, 0.1, C.rock); }
          B.box(at.x, at.y, 2.8, 2.8, 5, 0.2, C.deck, C.deck);
          B.box(at.x, at.y - 1.36, 2.8, 0.08, 5.2, 0.7, C.white); B.box(at.x + 1.36, at.y, 0.08, 2.8, 5.2, 0.7, C.white);
          B.cyl(at.x - 0.3, at.y + 0.3, 0.07, 0.07, 5.2, 0.8, C.dark, 4); B.box(at.x - 0.3, at.y + 0.3, 0.5, 1.0, 6.0, 0.45, C.dark);
          /* the leaderboard, south of the tower and facing the camera */
          const bx = at.x, by = at.y - 4.5;
          for (const sx of [-1, 1]) B.cyl(bx + sx * 2.2, by, 0.1, 0.1, 0, 1.4, C.dark, 4);
          B.box(bx, by, 5.4, 0.3, 1.4, 3.4, C.dark, C.dark);
          B.box(bx, by - 0.17, 5.0, 0.04, 4.15, 0.5, club, club);
          for (let i = 0; i < 5; i++) { B.box(bx - 0.6, by - 0.17, 3.4, 0.04, 1.6 + i * 0.5, 0.36, C.white, C.white); B.box(bx + 1.9, by - 0.17, 0.9, 0.04, 1.6 + i * 0.5, 0.36, i > 2 ? C.bad : C.white, C.white); }
        });
      } else if (id === 'ropes') {
        /* the fan gate; the ropes themselves run down the last hole (below) */
        piece('ropes:built', (B) => B.rect(at.x, at.y, 4.2, 7, 0.045, C.path));
        piece('ropes:gate', (B) => pic(B, [['fangate', at.x, at.y]], () => {
          for (const sx of [-1, 1]) { B.box(at.x + sx * 2.6, at.y, 0.5, 0.5, 0, 3.6, C.white, C.white); B.cyl(at.x + sx * 2.6, at.y, 0.05, 0.04, 4.5, 1.2, C.white, 4); B.box(at.x + sx * 2.6 + 0.45, at.y, 0.8, 0.05, 5.2, 0.45, club, club); }
          B.box(at.x, at.y, 5.7, 0.5, 3.6, 0.9, club, club); B.box(at.x, at.y - 0.27, 4.4, 0.04, 3.8, 0.5, C.white, C.white);
        }));
      } else if (id === 'hospitality') {
        /* a marquee, and a mown field for more cars by the drive */
        const lx = at.x - 27, ly = at.y + 2;
        piece('hospitality:built', (B) => {
          B.box(at.x, at.y, 10, 6, 0, 0.2, C.deck, C.deck);
          for (const sx of [-1, 0, 1]) for (const sy of [-1, 1]) B.box(at.x + sx * 4.7, at.y + sy * 2.8, 0.25, 0.25, 0.2, 2.6, C.white, C.white);
          B.box(at.x, at.y + 2.9, 10, 0.12, 0.2, 2.6, C.white, C.white);
          B.box(at.x, at.y, 10.6, 6.6, 2.8, 0.15, C.white, C.white); B.box(at.x, at.y - 3.3, 10.6, 0.08, 2.4, 0.4, club, club);
          for (const sx of [-1, 1]) { B.cyl(at.x + sx * 2.6, at.y, 3.2, 0.12, 2.95, 2.1, C.white, 10); B.cyl(at.x + sx * 2.6, at.y, 0.05, 0.04, 5.0, 1.0, C.white, 4); B.box(at.x + sx * 2.6 + 0.4, at.y, 0.7, 0.05, 5.55, 0.4, club, club); }
          for (let i = 0; i < 3; i++) { const tx = at.x - 3 + i * 3, ty = at.y - 0.8; B.cyl(tx, ty, 0.07, 0.07, 0.2, 0.7, C.dark, 4); B.cyl(tx, ty, 0.65, 0.65, 0.9, 0.08, C.white, 10); }
          B.rect(lx, ly, 13, 8, 0.04, C.fairB); B.rect(lx + 9.6, ly, 6.2, 2.2, 0.04, C.gravel);
          for (let i = 0; i < 5; i++) B.rect(lx - 6 + i * 3, ly, 0.12, 7.2, 0.045, C.white);
          for (const sx of [-0.55, 0.55]) B.cyl(lx + 7 + sx, ly - 2.4, 0.06, 0.06, 0, 1.3, C.wood, 4);
          B.box(lx + 7, ly - 2.4, 1.5, 0.1, 0.75, 0.6, club, club);
        });
        if (tday) { for (let i = 0; i < 8; i++) if (i !== 5) car(B, lx - 4.5 + (i % 4) * 3, ly + (i < 4 ? 1.9 : -1.9), i + 3); for (let i = 0; i < 7; i++) fan(B, at.x - 4 + i * 1.3 + hash(i + 40) * 0.5, at.y - 0.6 - hash(i + 41) * 1.6, 0.2, i + 60); }
      }
    }
    /* THE ROPES run down both sides of the last hole open and round the back of its green. A post that would stand on a
       pad or a build is left out. On a tournament day the fans line them. */
    if (L['ropes:st'] === 'done') {
      let last = null; for (const h of HOLES) if (S.open.includes(h.ord) && (!last || h.ord > last.ord)) last = h;
      if (last) {
        const ln = last.line, g = ln[ln.length - 1], off = 4.2, posts = [];
        let len = 0; for (let k = 1; k < ln.length; k++) len += Math.hypot(ln[k].x - ln[k - 1].x, ln[k].y - ln[k - 1].y);
        const run = Math.min(len * 0.6, 42);
        const back = (s) => { let k = ln.length - 1; for (; k > 0; k--) { const dx = ln[k].x - ln[k - 1].x, dy = ln[k].y - ln[k - 1].y, l = Math.hypot(dx, dy) || 1; if (s <= l || k === 1) return { x: ln[k].x - dx / l * s, y: ln[k].y - dy / l * s, fx: dx / l, fy: dy / l }; s -= l; } return { x: g.x, y: g.y, fx: 1, fy: 0 }; };
        const clear = (x, y) => { for (const pid in map.places) if (Math.hypot(map.places[pid].x - x, map.places[pid].y - y) < 3.4) return false; for (const k in LATE) if (Math.hypot(LATE[k].x - x, LATE[k].y - y) < 6) return false; for (let i = 0; i < BUNK.length; i += 4) if (Math.hypot(BUNK[i] - x, BUNK[i + 1] - y) < BUNK[i + 2] * 1.3 + 0.7) return false; for (const z of WATER) if (Math.hypot(z.x - x, z.y - y) < z.r + 1) return false; return true; };
        const add = (x, y, ox, oy) => posts.push({ x: x + ox * off, y: y + oy * off, ox, oy, ok: clear(x + ox * off, y + oy * off) });
        for (let s = run; s >= 0; s -= 2.4) { const p = back(s); add(p.x, p.y, -p.fy, p.fx); }
        const e = back(0);
        for (let k = 1; k < 6; k++) { const a = k / 6 * Math.PI, c = Math.cos(a), sn = Math.sin(a); add(g.x, g.y, -e.fy * c + e.fx * sn, e.fx * c + e.fy * sn); }
        for (let s = 0; s <= run; s += 2.4) { const p = back(s); add(p.x, p.y, p.fy, -p.fx); }
        piece('ropes:line:' + last.ord, (B) => {
          for (let i = 0; i < posts.length; i++) {
            const p = posts[i], q = posts[i + 1];
            if (!p.ok) continue;
            B.cyl(p.x, p.y, 0.07, 0.07, 0, 0.9, C.white, 4);
            if (q && q.ok) { B.quad(p.x, 0.82, -p.y, q.x, 0.82, -q.y, q.x, 0.7, -q.y, p.x, 0.7, -p.y, C.rope); B.quad(q.x, 0.82, -q.y, p.x, 0.82, -p.y, p.x, 0.7, -p.y, q.x, 0.7, -q.y, C.rope); }
          }
        });
        if (tday) for (let i = 0; i + 1 < posts.length; i++) { const p = posts[i], q = posts[i + 1]; if (!p.ok || !q.ok) continue;
          if (hash(i + 21) < 0.8) fan(B, p.x + p.ox * 0.8, p.y + p.oy * 0.8, 0, i + 100, false, Math.atan2(-p.ox, p.oy));
          if (hash(i + 71) < 0.6) fan(B, (p.x + q.x) / 2 + (p.ox + q.ox) * 0.75, (p.y + q.y) / 2 + (p.oy + q.oy) * 0.75, 0, i + 200, false, Math.atan2(-p.ox - q.ox, p.oy + q.oy)); }
      }
    }

    /* the driving range: one more hitting mat every level */
    const rg = map.range;
    if (L['driving_range:st'] === 'done') {
      const t = T('driving_range'), lv = L['driving_range:lv'] || 1, mats = 4 + lv, slots = 14;
      piece('driving_range:built', (B) => {
        B.rect(rg.x, rg.y, rg.w, rg.d, 0.04, C.fairB);
        for (let i = 0; i < 6; i++) B.rect(rg.x - rg.w / 2 + 3 + i * 5.2, rg.y, 2.6, rg.d, 0.045, i % 2 ? C.fairA : C.fairB);
        for (let i = 0; i < 60; i++) B.disc(rg.x - rg.w / 2 + 2 + hash(i + 5) * (rg.w - 8), rg.y - rg.d / 2 + 1 + hash(i + 55) * (rg.d - 2), 0.13, 0.06, C.ball, 5);
      });
      piece('driving_range:signs', (B) => {
        for (let i = 1; i <= 3; i++) { const sx = rg.x + rg.w / 2 - 4 - i * 8, sy = rg.y + rg.d / 2 - 1; pic(B, [['yards-' + (i - 1), sx, sy]], () => { B.cyl(sx, sy, 0.08, 0.08, 0, 1.6, C.wood, 5); B.box(sx, sy, 1.6, 0.12, 1.2, 0.8, [C.bad, C.white, C.water][i - 1]); }); }
        fence(B, rg.x - rg.w / 2, rg.y - rg.d / 2, rg.x - rg.w / 2, rg.y + rg.d / 2);
      });
      for (let i = 0; i < mats; i++) piece('driving_range:mat:' + i, (B) => { const my = rg.y - rg.d / 2 + 1.2 + i * (rg.d - 2.4) / (slots - 1); B.rect(rg.x + rg.w / 2 - 1.5, my, 1.6, 1.0, 0.05, C.tee); pic(B, [['basket', rg.x + rg.w / 2 - 0.3, my]], () => B.cyl(rg.x + rg.w / 2 - 0.3, my, 0.25, 0.3, 0, 0.4, C.accentDark, 6)); });
      if (t >= 2) piece('driving_range:T2', (B) => pic(B, [['bays', rg.x + rg.w / 2 - 1.2, rg.y]], () => B.box(rg.x + rg.w / 2 - 1.2, rg.y, 3, rg.d - 1, 2.6, 0.2, C.roof)));
    } else { B.rect(rg.x, rg.y, rg.w, rg.d, 0.035, C.wild); for (let i = 0; i < 26; i++) B.disc(rg.x - rg.w / 2 + hash(i + 8) * rg.w, rg.y - rg.d / 2 + hash(i + 88) * rg.d, 1.2 + hash(i) * 1.6, 0.04, C.wild2, 7); }

    /* the gardens: two or three more flower beds every level, then hedges, a fountain and a windmill */
    const gt = T('gardens'), gd = map.gardens, glv = L['gardens:lv'] || 1;
    const SPOTS = [[7.5, -3], [-7.5, 5], [12.5, 11], [-9, -13.5], [6, 10], [13, -3], [-9, 12], [20, -9], [2, 23], [14, 18], [-16, -4], [30, 4], [-3, 14], [18, 12], [-20, 9], [8, 26],
      [36, 20], [44, 12], [54, 44], [62, 34], [6, 37], [14, 38], [-24, -14], [5, -28], [28, -8], [32, 16]];
    const gp0 = map.places.gardens; SPOTS.sort((u, v) => Math.hypot(u[0] - gp0.x, u[1] - gp0.y) - Math.hypot(v[0] - gp0.x, v[1] - gp0.y));   // the next beds open nearest the gardens' pad
    const beds = Math.min(SPOTS.length, 1 + Math.round(glv * 2.5));
    for (let i = 0; i < beds; i++) piece('gardens:bed:' + i, (B) => flowers(B, SPOTS[i][0], SPOTS[i][1], 0.9 + hash(i + 60) * 0.5, i * 17));
    if (gt >= 1) piece('gardens:T1', (B) => { hedge(B, ch.x - 3.4, ch.y - ch.d / 2 - 0.5, 4.6, 0.7); hedge(B, ch.x, ch.y + ch.d / 2 + 0.6, ch.w - 1, 0.7); });
    if (gt >= 2) piece('gardens:T2', (B) => { B.cyl(gd.x, gd.y, 2.0, 2.0, 0, 0.4, C.rock, 14); B.disc(gd.x, gd.y, 1.7, 0.42, C.water, 14); B.cyl(gd.x, gd.y, 0.3, 0.2, 0.4, 1.2, C.rock, 8); B.cyl(gd.x, gd.y, 0.7, 0.5, 1.5, 0.15, C.water2, 10); bench(B, gd.x - 3.4, gd.y + 0.5); bench(B, gd.x + 3.4, gd.y + 0.5); });
    if (gt >= 3) piece('gardens:T3', (B) => { /* a rose arch over the walk from the clubhouse to the first tee (a windmill stood here once: that is another kind of golf) */
      { const ax0 = map.paths.nodes.c1.x + 0.2, ay0 = ch.y + 4.6; for (const sx of [-1.15, 1.15]) { B.cyl(ax0 + sx, ay0, 0.08, 0.08, 0, 2.4, 0xfffdf6, 5); B.cyl(ax0 + sx, ay0, 0.3, 0.2, 0, 1.6, C.hedge, 6); for (let k = 0; k < 3; k++) B.cyl(ax0 + sx, ay0 - 0.2, 0.13, 0.05, 0.5 + k * 0.5, 0.14, k % 2 ? C.blossom : C.blossom2, 5); }
        B.box(ax0, ay0, 2.6, 0.5, 2.4, 0.3, C.hedge, C.hedge2); for (let k = 0; k < 5; k++) B.cyl(ax0 - 1 + k * 0.5, ay0 - 0.26, 0.13, 0.05, 2.5, 0.14, k % 2 ? C.blossom : C.blossom2, 5); } for (let i = 0; i < 10; i++) blossom(B, map.entrance.x + (i % 2 ? 2.8 : -2.8), map.road.y + 11 + (map.parking.y - map.parking.d / 2 - 2 - map.road.y - 11) * (Math.floor(i / 2) / 4)); });   // from clear of the sign at the road

    /* DECOR THE PLAYER PLACED (config decor): each piece rises in where it was put */
    (S.deco || []).forEach((d, i) => piece('deco:' + d.join(':'), (B, O) => {
      const [k, x, y] = d;
      if (k === 'fountain') { B.cyl(x, y, 1.9, 1.9, 0, 0.4, C.rock, 14); B.disc(x, y, 1.6, 0.42, C.water, 14); B.cyl(x, y, 0.3, 0.2, 0.4, 1.2, C.rock, 8); B.cyl(x, y, 0.7, 0.5, 1.5, 0.15, C.water2, 10); }
      else prop(B, O, k === 'flowers' ? 'bed' : k === 'hedge' ? 'shrub' : k, x, y, i);
    }));

    /* THE LADDERS (config economy.looks): what each level of a place adds, by name. The levels where a building changes
       its look (every tierEvery) are drawn with the building above; these are the levels between. Nothing here is a
       planter or a barrel: each piece is the thing its name says, where a real club would put it. */
    const step = (id, lv, fn) => { if ((L[id + ':lv'] || 1) >= lv) piece(id + ':L' + lv, fn); };
    {
      /* THE CLUBHOUSE grows as a building: a stone terrace, dormers, a balcony, a bay window, a second storey, a forecourt */
      const cz = ch.y - D / 2, PAVE = 0xddd3bd;
      step('clubhouse', 2, (B) => { const x = ch.x - 3.1, y = cz - 1.5; B.box(x, y, 6.6, 2.6, 0, 0.16, STONE, PAVE); B.box(x - 3.2, y, 0.25, 2.6, 0.16, 0.5, STONE, TRIM); B.box(x - 2.1, y - 1.2, 2.3, 0.25, 0.16, 0.5, STONE, TRIM); B.box(x + 2.2, y - 1.2, 2.2, 0.25, 0.16, 0.5, STONE, TRIM); });
      step('clubhouse', 3, (B) => { for (const yy of [-1.9, 1.7]) {
        B.box(ch.x + 3.7, ch.y + yy, 2.0, 1.3, H + 1.0, 1.5, WALL, WALL); B.box(ch.x + 4.7, ch.y + yy, 0.04, 1.0, H + 1.3, 1.05, TRIM, TRIM); B.box(ch.x + 4.73, ch.y + yy, 0.04, 0.78, H + 1.42, 0.8, GLASSC, GLASSC);
        B.box(ch.x + 3.6, ch.y + yy, 2.5, 1.7, H + 2.5, 0.14, ROOF2, ROOF); } });
      step('clubhouse', 5, (B) => { const by = cz - 1.36;
        for (const sx of [-1, 1]) B.box(ch.x + sx * 1.6, cz - 1.1, 0.14, 0.7, H - 0.25, 0.55, TRIM, TRIM);
        B.box(ch.x, by, 3.8, 1.1, H + 0.3, 0.14, C.deck, C.wood);
        B.box(ch.x, cz - 0.87, 1.36, 0.05, H + 0.44, 1.95, TRIM, TRIM); B.box(ch.x, cz - 0.91, 1.06, 0.05, H + 0.5, 1.75, GLASSC, GLASSC); B.box(ch.x, cz - 0.94, 0.07, 0.04, H + 0.5, 1.75, TRIM, TRIM);
        for (let i = 0; i <= 8; i++) B.box(ch.x - 1.86 + i * 0.465, by - 0.52, 0.06, 0.06, H + 0.44, 0.72, TRIM, TRIM);
        B.box(ch.x, by - 0.52, 3.8, 0.07, H + 1.16, 0.08, TRIM, TRIM); for (const sx of [-1, 1]) B.box(ch.x + sx * 1.87, by, 0.07, 1.1, H + 1.16, 0.08, TRIM, TRIM); });
      step('clubhouse', 6, (B) => { const y = ch.y + 2.3; B.box(ex + 0.45, y, 1.0, 3.1, 0, 0.5, STONE, STONE); B.box(ex + 0.45, y, 0.9, 3.0, 0.5, 2.7, WALL, WALL);
        B.box(ex + 0.91, y, 0.04, 2.5, 1.1, 1.8, TRIM, TRIM); B.box(ex + 0.94, y, 0.04, 2.3, 1.2, 1.6, GLASSC, GLASSC); for (const sy of [-0.4, 0.4]) B.box(ex + 0.97, y + sy, 0.03, 0.07, 1.2, 1.6, TRIM, TRIM);
        B.box(ex + 0.45, y - 1.52, 0.6, 0.04, 1.2, 1.6, GLASSC, GLASSC); B.box(ex + 0.5, y, 1.25, 3.35, 3.2, 0.16, ROOF2, ROOF); });
      step('clubhouse', 8, (B) => { const y0 = H - 2.4 + 0.75;   // the upper floor's windows, and a band where the old eaves were
        B.box(ch.x, ch.y, W + 0.14, D + 0.14, H - 2.4, 0.14, TRIM, TRIM);
        for (const wx of [-4.6, -2.5, -0.4, 1.7, 3.8]) { B.box(ch.x + wx, cz - 0.04, 1.2, 0.08, y0, 1.35, TRIM, TRIM); B.box(ch.x + wx, cz - 0.07, 0.96, 0.06, y0 + 0.1, 1.15, GLASSC, GLASSC); B.box(ch.x + wx, cz - 0.1, 0.07, 0.04, y0 + 0.1, 1.15, TRIM, TRIM); for (const sx of [-1, 1]) B.box(ch.x + wx + sx * 0.78, cz - 0.02, 0.3, 0.06, y0, 1.35, SHUT, SHUT); }
        for (const wy of [-2.4, 0, 2.4]) { B.box(ex + 0.04, ch.y + wy, 0.08, 1.2, y0, 1.35, TRIM, TRIM); B.box(ex + 0.07, ch.y + wy, 0.06, 0.96, y0 + 0.1, 1.15, GLASSC, GLASSC); } });
      step('clubhouse', 9, (B) => { const x = ch.x - 3, y = cz - 7; B.disc(x, y, 4.6, 0.056, 0xa99f8c, 28); B.disc(x, y, 4.3, 0.06, 0xf3ead2, 28); B.disc(x, y, 2.5, 0.064, 0xa99f8c, 22); B.disc(x, y, 2.2, 0.068, 0xf3ead2, 22); B.disc(x, y, 0.95, 0.072, club, 16); B.disc(x, y, 0.62, 0.076, C.cream, 14); });

      /* THE PRO SHOP becomes a shop: a sign, a glass counter, an extension with a shopfront, a stone base, wall lanterns */
      step('shop', 2, (B) => { B.box(cx0, cy0 + 0.5, 3.2, 0.08, 3.25, 0.8, club, club); B.box(cx0, cy0 + 0.45, 2.8, 0.04, 3.38, 0.54, C.cream, C.cream); B.box(cx0, cy0 + 0.42, 1.9, 0.03, 3.58, 0.14, C.dark, C.dark); });
      step('shop', 3, (B) => { B.box(cx0, cy0 - 0.57, 3.4, 0.03, 0.28, 0.72, GLASSC, GLASSC); for (let k = 0; k < 4; k++) B.box(cx0 - 1.7 + k * 1.13, cy0 - 0.585, 0.06, 0.03, 0.28, 0.72, TRIM, TRIM); B.box(cx0, cy0, 4.3 + st * 0.5, 1.16, 1.2, 0.05, 0xd9b36a, 0xd9b36a); });
      step('shop', 5, (B) => { B.box(xe, yc, 1.7, 3.5, 0, 0.4, STONE, STONE); B.box(xe, yc, 1.6, 3.4, 0.4, 2.5, WALL, WALL); B.box(xe + 0.1, yc - 0.1, 2.0, 3.8, 2.9, 0.16, ROOF2, ROOF);
        B.box(xe, cz - 0.03, 0.9, 0.05, 0.4, 1.9, TRIM, TRIM); B.box(xe, cz - 0.06, 0.7, 0.05, 0.4, 1.75, C.wood, C.wood); });
      step('shop', 6, (B) => { B.box(xe, cz - 0.09, 0.7, 0.04, 0.5, 1.6, GLASSC, GLASSC); B.box(ex + 1.62, yc, 0.04, 2.6, 1.0, 1.5, TRIM, TRIM); B.box(ex + 1.65, yc, 0.04, 2.4, 1.1, 1.3, GLASSC, GLASSC);
        for (const sy of [-0.6, 0.6]) B.box(ex + 1.68, yc + sy, 0.03, 0.07, 1.1, 1.3, TRIM, TRIM); [BAGS2[0], C.white, BAGS2[1]].forEach((c, k) => B.box(ex + 1.675, yc - 0.9 + k * 0.9, 0.02, 0.4, 1.25, 0.7, c, c)); });
      step('shop', 8, (B) => { B.box(cx0, cy0, 4.4 + st * 0.5, 1.26, 0, 0.36, STONE, STONE); B.box(xe, yc, 1.84, 3.64, 0, 0.62, STONE, STONE); });
      step('shop', 9, (B) => { for (const [x, y, h] of [[cx0 - 2.7, cy0 + 0.46, 3.0], [cx0 + 2.7, cy0 + 0.46, 3.0], [xe - 0.62, cz - 0.1, 2.3], [xe + 0.62, cz - 0.1, 2.3]]) { B.box(x, y, 0.2, 0.16, h, 0.34, C.glow, C.glow); B.box(x, y, 0.26, 0.22, h + 0.34, 0.07, C.dark, C.dark); B.box(x, y, 0.08, 0.2, h - 0.08, 0.08, C.dark, C.dark); } });

      /* THE STARTER'S BOX becomes a starter's house: a canopy over the desk, a stone plinth, a hatch, a veranda, a bigger house, a cupola */
      const tr = map.teeRing;
      if (sb === 0) step('starter', 2, (B) => { for (const sx of [-0.62, 0.62]) B.cyl(sx0 + sx, sy0 + 0.3, 0.05, 0.05, 0, 2.0, C.wood, 4); B.box(sx0, sy0 + 0.1, 1.7, 1.3, 2.0, 0.12, C.accentDark, C.accentDark); });
      step('starter', 3, (B) => { B.box(sx0, sy0 - 0.5, hw + 1.6, hw + 2.2, 0, 0.12, STONE, PAVE); });   // a stone plinth under the desk, and under the hut that replaces it
      if (sb >= 1) step('starter', 5, (B) => { const x = sx0 + hw * 0.12; B.box(x, hfy - 0.2, 1.3, 0.4, 0.82, 0.08, C.wood, C.wood); for (const sx of [-1, 1]) B.box(x + sx * 0.72, hfy - 0.04, 0.22, 0.05, 0.9, 1.0, 0x2f8a5a, 0x2f8a5a); });
      if (sb >= 1) step('starter', 6, (B) => { for (const sx of [-1, 1]) B.cyl(sx0 + sx * (hw / 2 + 0.1), hfy - 1.15, 0.06, 0.06, 0, 2.15, 0xfffdf6, 5); B.box(sx0, hfy - 0.62, hw + 0.5, 1.25, 2.15, 0.1, SROOF, SROOF); });
      step('starter', 8, (B) => { B.box(sx0 + hw * 0.3, sy0 + 0.4, 0.42, 0.42, 2.4, 1.7, C.brick, 0x8d4636); B.box(sx0 + hw * 0.3, sy0 + 0.4, 0.54, 0.54, 4.1, 0.12, STONE, STONE); });
      step('starter', 9, (B) => { const top = 2.5 + 0.16 + 0.9 + hw * 0.12; B.box(sx0, sy0 - 0.3, 0.6, 0.6, top - 0.15, 0.5, 0xfffdf6, 0xfffdf6); B.cyl(sx0, sy0 - 0.3, 0.56, 0.04, top + 0.35, 0.45, SROOF, 4); B.cyl(sx0, sy0 - 0.3, 0.03, 0.03, top + 0.8, 0.5, C.gold, 4); B.box(sx0 + 0.12, sy0 - 0.3, 0.36, 0.03, top + 1.1, 0.1, C.gold, C.gold); });

      /* THE MOWER SHED becomes a maintenance yard: barn doors, a concrete apron, a lean-to, a fuel store, a loft, sand and soil bays */
      const fy = sh.y - sh.d / 2, e2 = sh.x + sh.w / 2, slv2 = L['shed:lv'] || 1, shH = sh.h + (slv2 >= 8 ? 0.9 : 0), DOOR = 0x2f5c3c;
      step('shed', 2, (B) => { for (const sx of [-1, 1]) { B.box(sh.x + sx * 1.72, fy - 0.05, 1.14, 0.06, 0.06, 2.2, DOOR, DOOR); B.box(sh.x + sx * 1.72, fy - 0.085, 1.14, 0.02, 1.1, 0.1, 0xfffdf6, 0xfffdf6); B.box(sh.x + sx * 1.72, fy - 0.085, 0.1, 0.02, 0.06, 2.2, 0xfffdf6, 0xfffdf6); } B.box(sh.x, fy - 0.07, 4.7, 0.07, 2.28, 0.1, C.dark, C.dark); });
      step('shed', 3, (B) => { B.rect(sh.x, fy - 1.6, sh.w + 1.2, 3.2, 0.042, 0x9a9ea2); B.rect(sh.x, fy - 1.6, sh.w + 0.8, 2.8, 0.046, 0xb8bcc0); });
      step('shed', 5, (B) => { const lx = sh.x - sh.w / 2 - 1.6; for (const sy of [-1, 1]) B.cyl(lx - 1.4, sh.y + sy * 1.8, 0.1, 0.1, 0, 2.3, 0xfffdf6, 5); B.box(lx, sh.y, 3.2, 4.0, 2.3, 0.14, C.roof, C.roof); });
      step('shed', 6, (B) => { const x = e2 + 0.55, y = sh.y - 0.7; B.box(x, y, 1.1, 1.7, 0, 0.3, 0xb8bcc0, 0xb8bcc0); B.box(x, y, 1.0, 1.6, 0.3, 1.5, C.bad, 0xc23a2e); B.box(x + 0.51, y, 0.02, 0.7, 0.4, 1.3, 0xc23a2e, 0xc23a2e); B.box(x, y - 0.81, 0.5, 0.02, 1.1, 0.34, C.white, C.white); B.box(x + 0.05, y, 1.25, 1.8, 1.8, 0.1, C.roof, C.roof); });
      step('shed', 8, (B) => { const y0 = sh.h + 0.55; B.box(sh.x, fy - 0.03, 1.2, 0.05, y0, 0.95, 0xfffdf6, 0xfffdf6); B.box(sh.x, fy - 0.06, 1.0, 0.05, y0 + 0.05, 0.85, DOOR, DOOR); B.box(sh.x, fy - 0.55, 0.12, 1.0, y0 + 1.25, 0.12, C.dark, C.dark); });
      step('shed', 9, (B) => { const x = sh.x - 8.4, y = sh.y + 1.9, CON = 0xb8bcc0; B.box(x, y + 0.9, 3.6, 0.2, 0, 1.1, CON, CON); for (const sx of [-1.7, 0, 1.7]) B.box(x + sx, y, 0.2, 1.8, 0, 1.1, CON, CON);
        B.cyl(x - 0.85, y + 0.1, 0.72, 0.1, 0, 0.75, C.sand, 7); B.cyl(x + 0.85, y + 0.1, 0.72, 0.1, 0, 0.7, C.soil, 7); });

      /* THE PARKING LOT becomes an arrival: a sign on the road, a rail fence, lamps, tree islands, a covered gate, stone pillars */
      const en = map.entrance, gt0 = map.gate;
      step('parking', 2, (B) => { const x = en.x + 3.6, y = map.road.y + 5; pic(B, [['arr-sign', x, y]], () => { B.box(x, y, 3.3, 0.8, 0, 0.5, 0xb9b2a4, 0xb9b2a4); B.box(x, y, 2.9, 0.3, 0.5, 1.3, club, club); B.box(x, y - 0.16, 2.5, 0.03, 0.68, 0.9, C.cream, C.cream); B.box(x, y - 0.18, 1.7, 0.03, 1.0, 0.16, C.dark, C.dark); B.box(x, y, 3.1, 0.4, 1.8, 0.12, C.white, C.white); }); });
      step('parking', 3, (B) => { const x0 = pk.x - pw / 2 - 0.6, x1 = pk.x + pw / 2 + 0.6, y0 = pk.y - pd / 2 - 0.3, y1 = pk.y + pd / 2 + 0.6; fence(B, x0, y0, x0, y1); fence(B, x0, y1, gt0.x - 2.2, y1); fence(B, gt0.x + 2.2, y1, x1, y1); });
      step('parking', 5, (B) => { for (const sx of [-1, 1]) for (const sy of [-1, 1]) lamp(B, pk.x + sx * (pw / 2 - 0.4), pk.y + sy * (pd / 2 - 0.4)); });
      step('parking', 6, (B, O) => { for (const sx of [-1, 1]) { const x = pk.x + sx * (pw / 2 + 1.7), y = pk.y; B.box(x, y, 1.5, 3.4, 0, 0.18, C.kerb, C.soil); blossom(B, x, y + 0.9); blossom(B, x, y - 1.0); } });
      step('parking', 8, (B) => pic(B, [['arr-gate', gt0.x, gt0.y + 0.2]], () => { B.gable(gt0.x, gt0.y + 0.2, 3.6, 0.8, 2.6, 0.9, C.roof); for (const sx of [-1.6, 1.6]) B.cyl(gt0.x + sx, gt0.y + 0.2, 0.15, 0.15, 0, 2.6, C.wood, 5); B.box(gt0.x, gt0.y + 0.2, 3.0, 0.1, 2.25, 0.3, club, club); }));
      step('parking', 9, (B) => { const y = map.road.y + 3.4; for (const sx of [-1, 1]) { const x = en.x + sx * 2.5; pic(B, [[sx < 0 ? 'pier-w' : 'pier-e', x, y]], () => { stonePier(B, x, y, 0.9, 2.0); B.cyl(x, y, 0.2, 0.26, 2.14, 0.34, C.glow, 6); B.box(x + sx * 1.6, y, 2.3, 0.4, 0, 0.9, 0xb9b2a4, 0xfffdf6); }); } });

      /* THE MEMBERS' LOUNGE: its own building on the west lawn, then a deck, an awning, a roof lantern, a gold crest */
      const lx = ch.x - 17.6, ly = ch.y - 10;
      if (!dry && (L['lounge:lv'] || 1) >= 2) WS.want.push({ g: 'lounge', m: 'lounge-' + Math.min(6, L['lounge:lv']), x: lx, y: ly, h: hAt(lx, ly) });
      step('lounge', 2, (B) => { house(B, lx, ly, 4.2, 3.4, 2.8, WALL, ROOF, 1.0); B.rect(lx + 2.9, ly - 0.6, 1.8, 1.2, 0.045, C.path); AO.push(lx + 0.4, ly - 0.4, 4, 0.3); });
      step('lounge', 3, (B) => { B.box(lx, ly - 2.7, 4.6, 1.8, 0, 0.25, C.deck, C.deck); for (const sx of [-2.2, 2.2]) B.box(lx + sx, ly - 2.7, 0.1, 1.8, 0.25, 0.6, TRIM, TRIM); });
      step('lounge', 4, (B) => { for (let i = 0; i < 6; i++) B.box(lx - 1.75 + i * 0.7, ly - 2.55, 0.7, 1.6, 2.5, 0.12, i % 2 ? C.white : club); for (const sx of [-2.0, 2.0]) B.cyl(lx + sx, ly - 3.3, 0.07, 0.07, 0.25, 2.25, TRIM, 5); });
      step('lounge', 5, (B) => { const h = 5.05; B.box(lx, ly, 1.0, 1.0, h - 0.5, 0.75, GLASSC, GLASSC); for (const sx of [-0.5, 0.5]) for (const sy of [-0.5, 0.5]) B.box(lx + sx, ly + sy, 0.1, 0.1, h - 0.5, 0.75, TRIM, TRIM); B.cyl(lx, ly, 0.95, 0.05, h + 0.25, 0.6, ROOF, 4); B.cyl(lx, ly, 0.05, 0.05, h + 0.85, 0.4, C.gold, 4); });
      step('lounge', 6, (B) => { B.box(lx, ly, 4.44, 3.64, 3.18, 0.1, C.gold, C.gold); B.box(lx, ly - 2.33, 0.6, 0.05, 3.75, 0.6, C.gold, C.gold); });

      /* THE CADDIE PROGRAMME: a shack on the plaza that grows, and more caddies waiting by it. The shack is one picture, by its
         level (its later levels only add their shapes to it); the caddies are drawn outside it, so they always show. */
      const kx = ch.x + 16.5, ky = ch.y - 13;
      if (PIXEL && !dry) [[2, -2.0, -1.5], [3, -0.9, -2.6], [4, 0.3, -2.8], [5, 1.4, -2.5], [5, 2.6, -2.2], [6, -2.2, -2.9]].forEach(([lv, dx, dy], i) => { if ((L['caddies:lv'] || 1) >= lv) IDLE.push({ x: kx + dx, y: ky + dy, lift: 0, sit: false, yaw: 0, look: 640 + i * 7, over: caddieWear(lv === 6), i, roam: true }); });
      step('caddies', 2, (B) => { pic(B, [['caddies-' + Math.min(6, L['caddies:lv']), kx, ky]], () => { house(B, kx, ky, 2.6, 2.2, 2.0, WALL, ROOF, 0.8); }); caddie(B, kx - 2.0, ky - 1.5); });
      step('caddies', 3, (B) => { pic(B, [], () => { for (const sx of [-1.3, 1.3]) B.cyl(kx + sx, ky - 2.1, 0.06, 0.06, 0, 2.1, 0xfffdf6, 5); B.box(kx, ky - 1.6, 3.0, 1.2, 2.1, 0.1, ROOF, ROOF); }); caddie(B, kx - 0.9, ky - 2.6); });
      step('caddies', 4, (B) => { pic(B, [], () => { B.box(kx + 2.3, ky + 0.2, 2.0, 1.9, 0, 1.8, WALL, WALL); B.box(kx + 2.3, ky + 0.1, 2.3, 2.2, 1.8, 0.12, ROOF, ROOF); B.box(kx + 2.3, ky - 0.77, 1.5, 0.04, 0.1, 1.45, C.dark, C.dark); }); caddie(B, kx + 0.3, ky - 2.8); });
      step('caddies', 5, (B) => { caddie(B, kx + 1.4, ky - 2.5); caddie(B, kx + 2.6, ky - 2.2); });
      step('caddies', 6, (B) => { caddie(B, kx - 2.2, ky - 2.9, 0x24405a); pic(B, [], () => { B.box(kx, ky - 1.72, 1.9, 0.06, 2.6, 0.4, club, club); B.box(kx, ky - 1.76, 1.3, 0.03, 2.72, 0.14, C.white, C.white); }); });

      /* THE CHAMPIONSHIP TEES, beside tee 1: a back tee, a stone surround, a plinth, a stand, a board */
      const h1 = HOLES[0];
      if (h1 && S.open.includes(h1.ord)) {
        const t0 = h1.line[0], a = alongLine(h1.line, 0), rx = a.fy, ry = -a.fx, at1 = (r, f) => ({ x: t0.x + rx * r + a.fx * f, y: t0.y + ry * r + a.fy * f });
        const ax = Math.abs(rx) >= Math.abs(ry) ? [Math.sign(rx) || 1, 0] : [0, Math.sign(ry) || 1], fa = Math.abs(a.fx) >= Math.abs(a.fy) ? [Math.sign(a.fx) || 1, 0] : [0, Math.sign(a.fy) || 1];
        const tn = (B, m, p, fn) => { if (ax[0] === 1 && fa[1] === 1) pic(B, [[m, p.x, p.y]], fn); else fn(); };   // the pictures are painted for a first hole that plays north; one that does not keeps its shapes
        step('first_tee', 2, (B) => { const p = at1(2.9, -1.4), q = at1(2.9, -0.7); B.box(p.x, p.y, 2.5, 2.5, 0, 0.14, C.wild, C.fairA);
          for (const sg of [-0.8, 0.8]) B.cyl(q.x + rx * sg, q.y + ry * sg, 0.14, 0.14, 0.14, 0.2, C.gold, 6); });
        step('first_tee', 3, (B) => { const p = at1(2.9, -1.4); tn(B, 'tee-wall', p, () => { B.box(p.x - fa[0] * 1.38, p.y - fa[1] * 1.38, fa[0] ? 0.26 : 2.76, fa[0] ? 2.76 : 0.26, 0, 0.5, 0xb9b2a4, 0xfffdf6); B.box(p.x + ax[0] * 1.38, p.y + ax[1] * 1.38, ax[0] ? 0.26 : 2.76, ax[0] ? 2.76 : 0.26, 0, 0.5, 0xb9b2a4, 0xfffdf6); }); });
        step('first_tee', 4, (B) => { const p = at1(5.0, -1.4); tn(B, 'tee-plinth', p, () => { B.box(p.x, p.y, 0.9, 0.55, 0, 0.95, 0xb9b2a4, 0xfffdf6); B.box(p.x, p.y - 0.29, 0.62, 0.03, 0.4, 0.4, C.gold, C.gold); }); });
        step('first_tee', 5, (B) => { const p = at1(5.6, 3.4); tn(B, 'tee-stand', p, () => { for (let i = 0; i < 3; i++) B.box(p.x + ax[0] * i * 0.85, p.y + ax[1] * i * 0.85, ax[0] ? 0.85 : 4.2, ax[0] ? 4.2 : 0.85, 0, 0.45 + i * 0.45, C.rock, C.white);
          B.box(p.x + ax[0] * 2.15, p.y + ax[1] * 2.15, ax[0] ? 0.08 : 4.2, ax[0] ? 4.2 : 0.08, 1.75, 0.08, C.white, C.white); for (const sg of [-2, 0, 2]) B.box(p.x + ax[0] * 2.15 + (ax[0] ? 0 : sg), p.y + ax[1] * 2.15 + (ax[0] ? sg : 0), 0.08, 0.08, 1.35, 0.45, C.white, C.white); }); });
        step('first_tee', 6, (B) => { const p = at1(5.6, -1.0); tn(B, 'tee-board', p, () => { signBoard(B, p.x, p.y, 2.4, 1.2, 1.6, C.dark, club); for (let i = 0; i < 3; i++) { B.box(p.x - 0.25, p.y - 0.07, 1.6, 0.03, 1.35 + i * 0.45, 0.32, C.white, C.white); B.box(p.x + 0.9, p.y - 0.07, 0.4, 0.03, 1.35 + i * 0.45, 0.32, i ? C.white : C.bad, C.white); } }); });
      }
    }

    /* NATURAL OBSTACLES: drawn until cleared; one cleared since the last rebuild sinks away (draw) */
    const gone = [];
    for (const o of map.obstacles || []) {
      if (S.cleared && S.cleared.includes(o.id)) { if (builtOnce && standing.has(o.id)) gone.push(o); standing.delete(o.id); continue; }
      standing.add(o.id); obstacle(B, O, o); AO.push(o.x + 0.3, o.y - 0.3, 2.6, 0.25);
    }
    for (const o of gone) { const nb = new Batch(), no = new land.Organic(); obstacle(nb, no, o); fresh.push({ nb, no, art: {}, out: true }); }
    { const q = GATE_SIGN; for (const sg of [-1, 1]) { const x = q.x + RTX * sg * 1.55, y = q.y + RTY * sg * 1.55; B.box(x, y, 0.2, 0.2, 0, 3.3, C.wood, C.wood); B.box(x, y, 0.32, 0.32, 0, 0.3, 0x9c8b6a, 0x9c8b6a); } }   // the board itself is drawn with the words (buildLabels)
    B.cyl(map.backNine.sign.x, map.backNine.sign.y, 0.15, 0.15, 0, 1.7, C.wood, 5);
    for (let i = 0; i < map.trees.length; i++) ntree(map.trees[i][0], map.trees[i][1], i);
    /* woods round the edge of the property, two deep and uneven */
    for (let i = 0; i < 64; i++) { const f = i / 64; ntree(b.x0 + 2 + f * (b.x1 - b.x0 - 4) + hash(i) * 3, b.y1 - 2 - hash(i + 9) * 4, i + 40, 1.15, true); if (i % 3 === 0) ntree(b.x0 + 4 + f * (b.x1 - b.x0 - 4) + hash(i + 2) * 3, b.y1 - 7 - hash(i + 4) * 3, i + 400, 0.95, true); }
    for (let i = 0; i < 30; i++) { const f = i / 30, y = map.road.y + 8 + f * (b.y1 - map.road.y - 10); ntree(b.x0 + 1 + hash(i + 3) * 4, y, i + 120, 1.1, true); ntree(b.x1 - 1 - hash(i + 5) * 4, y, i + 160, 1.1, true); }
    /* THE COUNTRY BEYOND: woods out past the property's edge, so the Map's land has something on it right to the edge of the screen.
       Pictures only, seen from far off: they cast no shadow and have no shape of their own. */
    if (!dry) for (let c = 0; c < 90; c++) { const cx = b.x0 - 90 + hash(c * 3 + 7001) * (b.x1 - b.x0 + 180), south = SEA || c % 2, cy = south ? map.road.y - 16 - hash(c * 3 + 7002) * 150 : b.y1 + 14 + hash(c * 3 + 7002) * 170; if (SEA && cx > b.x1 - 6) continue;
      const n = 2 + Math.floor(hash(c + 7100) * 6); for (let k = 0; k < n; k++) { const x = cx + (hash(c * 11 + k + 7200) - 0.5) * 17, y = cy + (hash(c * 11 + k + 7300) - 0.5) * 11; if (y > map.road.y - 9 && y < b.y1 + 9) continue; WS.want.push({ g: 'tree', kind: (c + k) % 4 ? 'b' : 'p', k: 0.8 + hash(c * 7 + k) * 0.7, i: c * 7 + k, x, y, h: 0, wild: true }); } }
    /* COPSES: small stands of trees and bushes out in the rough, clear of every hole's line of play and the late builds' ground */
    const nearLate = (x, y) => { for (const k in map.late || {}) if (Math.hypot(x - map.late[k].x, y - map.late[k].y) < 9) return true; return false; };
    const clear = (x, y, m) => { for (const h of HOLES) for (let i = 1; i < h.line.length; i++) { const p0 = h.line[i - 1], p1 = h.line[i], vx = p1.x - p0.x, vy = p1.y - p0.y, t = Math.max(0, Math.min(1, ((x - p0.x) * vx + (y - p0.y) * vy) / (vx * vx + vy * vy))); if (Math.hypot(x - p0.x - vx * t, y - p0.y - vy * t) < m) return false; } return true; };
    for (let c = 0; c < 44; c++) {
      const cx = b.x0 + 10 + hash(c * 5 + 900) * (b.x1 - b.x0 - 20), cy = map.road.y + 14 + hash(c * 5 + 901) * (b.y1 - map.road.y - 24);
      if (!clear(cx, cy, d.fairwayHalf + 9) || cx > -36 && cx < 46 && cy > -52 && cy < 26 || (POND && Math.hypot(cx - POND.x, cy - POND.y) < 12) || (SEA && land.shoreD(cx, cy) < 16)) continue;
      const n = 3 + Math.floor(hash(c + 77) * 4);
      for (let k = 0; k < n; k++) { const tx = cx + (hash(c * 9 + k) - 0.5) * 9, ty = cy + (hash(c * 9 + k + 40) - 0.5) * 7; if (clear(tx, ty, d.fairwayHalf + 5) && !nearLate(tx, ty)) ntree(tx, ty, c * 11 + k + 1000, 0.85 + hash(k + c) * 0.4); }
      for (let k = 0; k < 3; k++) { const tx = cx + (hash(c * 4 + k + 5) - 0.5) * 12, ty = cy + (hash(c * 4 + k + 9) - 0.5) * 9; if (clear(tx, ty, d.fairwayHalf + 4)) { nbush(O, tx, ty, c + k, 0.7 + hash(c + k) * 0.5); AO.push(tx, ty, 1.5, 0.22); } }
    }

    /* everything built stands on the land: each point rises with the ground under it (the buildings sit on flat ground) */
    for (let i = 0; i < B.p.length; i += 3) B.p[i + 1] += hAt(B.p[i], -B.p[i + 2]);
    if (!dry) for (let i = 0; i < F.p.length; i += 3) F.p[i + 1] += hAt(F.p[i], -F.p[i + 2]);
    const lifted = B.p.length;
    /* THE WALKS ARE DRESSED (the look, 2026-12-05): a fingerpost where walks meet, a bench and a bin on a long walk, a
       run of post and rail fence, lanterns on the walks round the clubhouse. Only the walks in use get them: one that
       leads to a closed hole stays bare, and its props rise with the hole. Everything stands beside the path as drawn
       (the same curve the paint follows), off the fairways, the greens, the tees, the pads, the paving and the trees
       (so this comes after everything else is placed). */
    if (net) {
      const JN = map.paths.nodes, isJ = new Set(Object.values(JN)), isOpen = new Set(), E = net.edges;
      for (const ord of S.open) { const rh = ctx.route.holes[ord]; if (rh) { isOpen.add(rh.green); isOpen.add(rh.wait); } }
      const live = E.map(([a, c]) => (isJ.has(a) || isOpen.has(a)) && (isJ.has(c) || isOpen.has(c)));
      for (let again = true; again;) {                      // a junction left with one walk leads nowhere yet
        again = false; const deg = new Map();
        for (let i = 0; i < E.length; i++) if (live[i]) for (const q of E[i]) deg.set(q, (deg.get(q) || 0) + 1);
        for (let i = 0; i < E.length; i++) if (live[i]) for (const q of E[i]) if (isJ.has(q) && q !== JN.gate && deg.get(q) < 2) { live[i] = false; again = true; }
      }
      const curves = legs.map((l, i) => land.spline(l, 1.0, 300 + i));
      const pkA = map.parking, paved = (x, y) => Math.abs(x - 4) < 19 && Math.abs(y + 10) < 7.4 || Math.abs(x - pkA.x) < pkA.w / 2 + 3.5 && Math.abs(y - pkA.y) < pkA.d / 2 + 2.5 || Math.abs(x - map.clubhouse.x) < 9 && Math.abs(y - map.clubhouse.y) < 7;
      const offPath = (x, y, r) => { for (const c of curves) for (const q of c) if (Math.abs(q.x - x) < r && Math.abs(q.y - y) < r && Math.hypot(q.x - x, q.y - y) < r) return false; return true; };
      const offGolf = (x, y) => { for (const h of HOLES) { if (!S.open.includes(h.ord)) continue; const t0 = h.line[0], g0 = h.line[h.line.length - 1]; if (Math.hypot(x - t0.x, y - t0.y) < 4.6 || Math.hypot(x - g0.x, y - g0.y) < d.greenR + 2.2) return false;
        for (let i = 1; i < h.line.length; i++) { const p0 = h.line[i - 1], p1 = h.line[i], vx = p1.x - p0.x, vy = p1.y - p0.y, t = Math.max(0, Math.min(1, ((x - p0.x) * vx + (y - p0.y) * vy) / (vx * vx + vy * vy))); if (Math.hypot(x - p0.x - vx * t, y - p0.y - vy * t) < d.fairwayHalf + 1.4) return false; }
        for (const z of h.hazards || []) if (Math.hypot(x - z.x, y - z.y) < (z.r || 2) + 1.2) return false; } return true; };
      const offLate = (x, y) => { for (const k in map.late || {}) if (Math.hypot(x - map.late[k].x, y - map.late[k].y) < 6.5) return false; for (const o of map.obstacles || []) if (Math.hypot(x - o.x, y - o.y) < 3) return false; if (SEA && land.shoreD(x, y) < 6) return false; for (const k in SEATS) for (const q of SEATS[k]) if (Math.hypot(x - q.x, y - q.y) < 2) return false; return !POND || Math.hypot(x - POND.x, y - POND.y) > POND.r + 1.5; };
      const nTrees = AO.length, offTree = (x, y) => { for (let i = 0; i < nTrees; i += 4) if (AO[i + 2] >= 2 && Math.hypot(x - AO[i] + 0.5, y - AO[i + 1] - 0.4) < 1.9) return false; return true; };   // every tree planted above has a shadow in AO
      const free = (x, y, r) => !paved(x, y) && !onSpot(x, y) && offGolf(x, y) && offLate(x, y) && offPath(x, y, r) && offTree(x, y);
      const taken = [], room = (x, y, r) => { for (let i = 0; i < taken.length; i += 2) if (Math.hypot(x - taken[i], y - taken[i + 1]) < r) return false; return true; };
      const beside = (c, k, off) => { const a = c[Math.max(0, k - 1)], e = c[Math.min(c.length - 1, k + 1)], l = Math.hypot(e.x - a.x, e.y - a.y) || 1; return { x: c[k].x - (e.y - a.y) / l * off, y: c[k].y + (e.x - a.x) / l * off }; };
      const home = q => q === JN.gate || q === JN.shop || q === JN.c1 || q === JN.j1 || q === JN.j2 || q === JN.h;
      const key = (a, c) => Math.round(a.x) + ',' + Math.round(a.y) + ':' + Math.round(c.x) + ',' + Math.round(c.y);
      /* fingerposts first: they choose their corner, the rest keeps clear of them */
      const arms = new Map();
      for (let i = 0; i < E.length; i++) if (live[i]) for (let e = 0; e < 2; e++) { const q = E[i][e], o = E[i][1 - e], c = curves[i], n = c.length, far = e ? c[Math.max(0, n - 4)] : c[Math.min(n - 1, 3)], l = Math.hypot(far.x - q.x, far.y - q.y) || 1; if (!arms.has(q)) arms.set(q, []); arms.get(q).push([(far.x - q.x) / l, (far.y - q.y) / l, o]); }
      for (const [q, list] of arms) {
        if (!isJ.has(q) || list.length < 3 && q !== JN.gate) continue;
        const ang = list.map(v => Math.atan2(v[1], v[0])).sort((a, c) => a - c), gaps = [];
        for (let i = 0; i < ang.length; i++) { const a0 = ang[i], a1 = i + 1 < ang.length ? ang[i + 1] : ang[0] + 6.2832; gaps.push([a1 - a0, (a0 + a1) / 2]); }
        gaps.sort((a, c) => c[0] - a[0]);
        let put = false;
        for (const [, mid] of gaps) for (const r of [2.0, 2.6, 3.2]) { if (put) break; const x = q.x + Math.cos(mid) * r, y = q.y + Math.sin(mid) * r; if (!free(x, y, 1.3)) continue;
          put = true;
          taken.push(x, y); AO.push(x, y, 0.8, 0.22);
          piece('walk:post:' + key(q, q), (B) => { fingerpost(B, x, y, list); for (let k = 0; k < 3; k++) { const a = k * 2.1 + q.x; B.cyl(x + Math.cos(a) * 0.5, y + Math.sin(a) * 0.5, 0.15, 0.04, 0.02, 0.24, FLOWERS[(k + Math.round(q.x)) % 5], 5); } }); }
      }
      for (let i = 0; i < E.length; i++) {
        if (!live[i]) continue;
        const c = curves[i], n = c.length, [ea, ec] = E[i], kk = key(ea, ec);
        /* lanterns, on the walks you start the day on */
        if (home(ea) && home(ec)) for (let k = 3, j = 0; k < n - 2; k += 6, j++) { const q = beside(c, k, j % 2 ? 1.45 : -1.45); if (!free(q.x, q.y, 1.0) || !room(q.x, q.y, 2)) continue; taken.push(q.x, q.y); AO.push(q.x, q.y, 0.7, 0.2); piece('walk:lamp:' + kk + ':' + j, (B) => lantern(B, q.x, q.y)); }
        if (n < 12) continue;
        /* a bench half way, on whichever side has room, and a bin by every other one */
        let side = 0;
        for (const sg of (i % 2 ? [1, -1] : [-1, 1])) { const q = beside(c, n >> 1, sg * 1.9); if (!free(q.x, q.y, 1.3) || !free(q.x - 0.8, q.y, 1.0) || !free(q.x + 0.8, q.y, 1.0) || !room(q.x, q.y, 3)) continue;
          side = sg; taken.push(q.x, q.y); AO.push(q.x, q.y + 0.1, 1.3, 0.25);
          piece('walk:bench:' + kk, (B) => { parkBench(B, q.x, q.y); if (i % 2 === 0 && free(q.x + 1.45, q.y, 0.9)) pic(B, [['bin', q.x + 1.45, q.y]], () => { B.cyl(q.x + 1.45, q.y, 0.24, 0.28, 0, 0.72, 0x2f5c3c, 8); B.cyl(q.x + 1.45, q.y, 0.3, 0.3, 0.72, 0.05, C.dark, 8); }); });
          break; }
        /* a run of post and rail on a long walk, on the other side */
        if (n >= 18) { const sg = side ? -side : 1, k0 = Math.round(n * 0.14), k1 = Math.round(n * 0.4), pts = [];
          for (let k = k0; k <= k1; k += 2) { const q = beside(c, k, sg * 1.55); if (free(q.x, q.y, 1.1) && room(q.x, q.y, 1.6)) pts.push(q); else if (pts.length > 1) break; else pts.length = 0; }
          if (pts.length > 2) piece('walk:rail:' + kk, (B) => { for (let k = 0; k < pts.length; k++) { B.cyl(pts[k].x, pts[k].y, 0.1, 0.09, 0, 0.92, 0x8a5a33, 5); if (k) for (const yb of [0.36, 0.68]) beam(B, pts[k - 1].x, pts[k - 1].y, pts[k].x, pts[k].y, yb, 0.11, 0.07, 0xb07a45, 0xc48a50); } }); for (const q of pts) taken.push(q.x, q.y); }
        /* and low lights down the rest of it, one side then the other */
        { const at = []; for (let k = 4, j = 0; k < n - 3; k += 8, j++) { const q = beside(c, k, (j + i) % 2 ? 1.25 : -1.25); if (free(q.x, q.y, 0.95) && room(q.x, q.y, 2.2)) { at.push(q); taken.push(q.x, q.y); } }
          if (at.length) piece('walk:lights:' + kk, (B) => { for (const q of at) bollard(B, q.x, q.y); }); }
      }
    }
    if (dry) return;
    for (let i = lifted; i < B.p.length; i += 3) B.p[i + 1] += hAt(B.p[i], -B.p[i + 2]);   // and what dresses the walks stands on the land too
    /* the painted buildings' shapes come out of the world into meshes of their own */
    if (GR.length) { const own = new Map(), np = [], nc = []; GR.sort((q, r) => q.a - r.a || r.b - q.b); let at = 0;
      for (const r of GR) { if (r.a < at) continue; for (let i = at; i < r.a; i++) { np.push(B.p[i]); nc.push(B.c[i]); } let o = own.get(r.g); if (!o) own.set(r.g, o = { p: [], c: [] }); for (let i = r.a; i < r.b; i++) { o.p.push(B.p[i]); o.c.push(B.c[i]); } at = r.b; }
      for (let i = at; i < B.p.length; i++) { np.push(B.p[i]); nc.push(B.c[i]); } B.p = np; B.c = nc;
      for (const [g, o] of own) if (o.p.length) { const m = tiled(THREE, o.p, null, o.c, worldMat); scene.add(m); WS.groups.set(g, { meshes: [m] }); } }
    if (ART) for (const key in B.pics.art) { const l = B.pics.art[key], geo = mergeGeometries(l, false), pa = geo.attributes.position.array; for (let i = 0; i < pa.length; i += 3) pa[i + 1] += hAt(pa[i], -pa[i + 2]); for (const g of l) g.dispose();
      const m = new THREE.Mesh(geo, ART.mats[key]); m.frustumCulled = false; scene.add(m); if (!WS.groups.has('props')) WS.groups.set('props', { meshes: [] }); WS.groups.get('props').meshes.push(m); }   // the kit's own hedges and cars, under their pictures
    { const o = WS.groups.get('props') || { meshes: [] }; o.proxy = shadeOf(WS.want.filter(w => w.g === 'props' && w.yard === undefined)); WS.groups.set('props', o); }
    world = tiled(THREE, B.p, null, B.c, worldMat); scene.add(world); fine = tiled(THREE, F.p, null, F.c, worldMat); fine.traverse(o => { o.userData.flat = true; }); scene.add(fine);   // in tiles: what the camera cannot see is skipped
    /* the new pieces: each its own group, pivoting at the middle of its foot, ready to rise */
    for (const a of anims) { scene.remove(a.g); a.g.traverse(o => { if (o.geometry) o.geometry.dispose(); }); if (a.sc) { scene.remove(a.sc); a.sc.geometry.dispose(); } }
    anims.length = 0; folded = false;
    const swapped = new Set();
    if (builtOnce && WS.idx) for (const w of WS.want) {
      if (w.g === 'tree' || w.g === 'props' || !WS.by[w.m] || swapped.size > 3) continue;
      const was = wsWas.get(w.g), o = WS.groups.get(w.g); if (!o || (was ? was === w.m : wsHad.has(w.g))) continue;
      if (was) w.old = was; else w.hide = true;
      const box = new THREE.Box3(); for (const m of o.meshes) box.expandByObject(m); if (box.isEmpty()) { w.old = null; w.hide = false; continue; }
      const cx = (box.min.x + box.max.x) / 2, cz = (box.min.z + box.max.z) / 2, g = new THREE.Group(); scene.add(g);
      anims.push({ g, sc: scaffoldFor(box, 7.5), w, beats: 0, by: box.min.y, top: box.max.y - box.min.y, t0: -1, delay: swapped.size * 0.3, x: cx, y: -cz, r: Math.max(1.6, Math.hypot(box.max.x - box.min.x, box.max.z - box.min.z) * 0.5), done: false, out: false }); swapped.add(w.g);
    }
    fresh.forEach((f, n) => {
      if (f.pic && swapped.has(f.pg)) return;   // the whole building has one scaffold of its own
      for (let i = 0; i < f.nb.p.length; i += 3) f.nb.p[i + 1] += hAt(f.nb.p[i], -f.nb.p[i + 2]);
      const meshes = [];
      if (f.nb.p.length) meshes.push(f.nb.mesh(worldMat));
      if (f.no.p.length) meshes.push(f.no.mesh(natMat));
      if (ART) for (const key in f.art) { const geo = mergeGeometries(f.art[key], false), pa = geo.attributes.position.array; for (let i = 0; i < pa.length; i += 3) pa[i + 1] += hAt(pa[i], -pa[i + 2]); meshes.push(new THREE.Mesh(geo, ART.mats[key])); for (const g2 of f.art[key]) g2.dispose(); }
      if (!meshes.length) return;
      const box = new THREE.Box3();
      for (const m of meshes) { m.geometry.computeBoundingBox(); box.union(m.geometry.boundingBox); }
      const cx = (box.min.x + box.max.x) / 2, cz = (box.min.z + box.max.z) / 2, by = box.min.y, g = new THREE.Group();
      for (const m of meshes) { if (f.pic) { m.geometry.dispose(); continue; } m.geometry.translate(-cx, -by, -cz); m.frustumCulled = false; g.add(m); }   // a painted piece already stands there: only its size is wanted, for the scaffold
      g.position.set(cx, by, cz); g.scale.setScalar(f.out ? 1 : 0.001); scene.add(g);
      /* THE SCAFFOLD a new piece is built inside (the owner, 2026-12-09): four posts and two rounds of rails, its size */
      const sc = f.out ? null : scaffoldFor(box, 6);
      anims.push({ g, sc, by, top: box.max.y - by, t0: -1, delay: f.out ? 0.25 : n * 0.12, x: cx, y: -cz, r: Math.max(1.2, Math.hypot(box.max.x - box.min.x, box.max.z - box.min.z) * 0.6), done: false, out: !!f.out });
    });
    builtOnce = true;
    /* THE LAND'S DETAIL (trees, turf, greens, water) is built on a frame after the game is playable the first time,
       and at once on every rebuild after that: the game never waits on it. */
    const detail = () => {
      natural = O.tiles(natMat); scene.add(natural);
      { const o = { meshes: [], proxy: shadeOf(WS.want.filter(w => w.g === 'tree' && !w.wild)) }; if (OT !== SINK) { const tm = OT.tiles(natMat); scene.add(tm); o.meshes.push(tm); } WS.groups.set('tree', o); wsFill(); }
      turf = groundDetail(S, HOLES, legs, WATER, BUNK, AO, L); turf.traverse(o => { o.userData.flat = true; }); scene.add(turf);
      /* THE GREENS: each its own natural shape, built in rings that follow the ground; its colour is set every frame from
         its condition (greenF keeps each point's shade: lighter in the middle) */
      {
        const GT = new land.Turf().as('green'), fIn = PIXEL ? new THREE.Color(1, 1, 1) : new THREE.Color(1.07, 1.07, 1.07), fOut = PIXEL ? fIn : new THREE.Color(0.93, 0.93, 0.93);   // the pixel picture's green is a checker of two close greens instead (land.js)
        for (const k in greenAt) delete greenAt[k];
        for (const h of HOLES) {
          if (!S.open.includes(h.ord)) continue;
          const gr = h.line[h.line.length - 1], start = GT.p.length / 3;
          GT.fan(land.blobPts(gr.x, gr.y, d.greenR, h.ord * 5 + 1, 0.14, 28), gr.x, gr.y, PIXEL ? 0.064 : 0.11, fIn, fOut);
          greenAt[h.ord] = [start, GT.p.length / 3 - start];
        }
        greenF = new Float32Array(GT.c.length / 3); for (let i = 0; i < greenF.length; i++) greenF[i] = GT.c[i * 3];
        greenMesh = GT.mesh(PIXEL ? greenMat : new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })); greenMesh.frustumCulled = false; greenMesh.userData.flat = true; scene.add(greenMesh);
        for (const k in mowAt) { for (const m of mowAt[k]) { scene.remove(m); m.geometry.dispose(); } delete mowAt[k]; }
        for (const h of HOLES) {
          if (!S.open.includes(h.ord)) continue;
          const gr = h.line[h.line.length - 1], seed = h.ord * 5 + 1, gy = hAt(gr.x, gr.y);
          /* the edge: a band between two copies of the green's own outline, in the green's local space */
          const band = (r0, r1) => { const a = land.blobPts(0, 0, r0, seed, 0.14, 40), b = land.blobPts(0, 0, r1, seed, 0.14, 40), pos = [];
            for (let i = 0; i < a.length; i++) { const j = (i + 1) % a.length; pos.push(a[i].x, 0.14, -a[i].y, b[i].x, 0.14, -b[i].y, b[j].x, 0.14, -b[j].y, a[i].x, 0.14, -a[i].y, b[j].x, 0.14, -b[j].y, a[j].x, 0.14, -a[j].y); }
            const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); return g; };
          const fan = r => { const a = land.blobPts(0, 0, r, seed, 0.14, 40), pos = []; for (let i = 0; i < a.length; i++) { const j = (i + 1) % a.length; pos.push(0, 0.13, 0, a[i].x, 0.13, -a[i].y, a[j].x, 0.13, -a[j].y); }
            const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); return g; };
          const edge = new THREE.Mesh(band(d.greenR + 0.15, d.greenR + 0.5), mowEdgeMat), fillM = new THREE.Mesh(fan(d.greenR + 0.1), mowFillMat), pulse = new THREE.Mesh(band(d.greenR + 0.55, d.greenR + 0.8), goalEdgeMat);
          for (const m of [edge, fillM, pulse]) { m.position.set(gr.x, gy, -gr.y); m.visible = false; m.frustumCulled = false; m.renderOrder = 3; scene.add(m); }
          mowAt[h.ord] = [edge, fillM, pulse];
        }
      }
      /* THE WATER: a glassy surface over the painted depths, catching the sun */
      {
        const WT = new land.Turf(), one = new THREE.Color(1, 1, 1);
        for (let w = 0; w < WATER.length; w++) { const z = WATER[w]; WT.fan(land.blobPts(z.x, z.y, z.r, 4000 + w, 0.18, 32), z.x, z.y, 0.12, one); }
        waterMesh = WT.mesh(waterMat); const nr = waterMesh.geometry.attributes.normal.array; for (let i = 0; i < nr.length; i += 3) { nr[i] = 0; nr[i + 1] = 1; nr[i + 2] = 0; }
        waterMesh.geometry.deleteAttribute('color'); waterMesh.frustumCulled = false; waterMesh.renderOrder = 1; waterMesh.userData.flat = true; scene.add(waterMesh);
      }
    };
    if (landReady) detail(); else pendingDetail = detail;
    if (ART) {
      artGroup = new THREE.Group();
      for (const key in buckets) { const tiles = new Map();   // in tiles, like the world: what the camera cannot see is skipped
        for (const g of buckets[key]) { const q = g.attributes.position.array, t = Math.floor(q[0] / 60) + ',' + Math.floor(q[2] / 60); if (!tiles.has(t)) tiles.set(t, []); tiles.get(t).push(g); }
        for (const list of tiles.values()) { const geo = mergeGeometries(list, false), pa = geo.attributes.position.array; for (let i = 0; i < pa.length; i += 3) pa[i + 1] += hAt(pa[i], -pa[i + 2]); geo.computeBoundingSphere(); artGroup.add(new THREE.Mesh(geo, ART.mats[key])); for (const g of list) g.dispose(); } }
      scene.add(artGroup);
    }
    buckets = null;
    relabel(S, ctx);
    /* overgrowth tufts on every locked plot; a cleared patch loses its tufts */
    let n = 0;
    for (const h of HOLES) {
      if (S.open.includes(h.ord)) continue;
      for (let i = 1; i < h.line.length; i++) {
        const a = h.line[i - 1], c = h.line[i], l = Math.hypot(c.x - a.x, c.y - a.y), cnt = Math.round(l / 3.2);
        for (let j = 0; j <= cnt && n < 160; j++) {
          const jx = ((n * 37) % 11 - 5) / 5 * d.fairwayHalf * 0.8, px = a.x + (c.x - a.x) * j / cnt, py = a.y + (c.y - a.y) * j / cnt + jx;
          tuftAt[n * 3] = px; tuftAt[n * 3 + 1] = py; tuftAt[n * 3 + 2] = h.ord; n++;
        }
      }
    }
    tuftN = n;
    /* the debug route graph */
    const lp = [];
    for (const ord of ctx.route.open) { const h = ctx.route.holes[ord]; for (let i = 1; i < h.line.length; i++) lp.push(h.line[i - 1].x, 0.3, -h.line[i - 1].y, h.line[i].x, 0.3, -h.line[i].y); }
    for (let i = 0; i < ctx.route.plan.length; i++) { const a = ctx.route.holes[ctx.route.plan[i]], c = ctx.route.holes[ctx.route.plan[(i + 1) % ctx.route.plan.length]]; lp.push(a.green.x, 0.3, -a.green.y, c.wait.x, 0.3, -c.wait.y); }
    lp.push(map.gate.x, 0.3, -map.gate.y, map.queue.x, 0.3, -map.queue.y, map.queue.x, 0.3, -map.queue.y, map.waypoints.toTee[0].x, 0.3, -map.waypoints.toTee[0].y,
      map.waypoints.toTee[0].x, 0.3, -map.waypoints.toTee[0].y, map.waypoints.toTee[1].x, 0.3, -map.waypoints.toTee[1].y);
    routeLines.geometry.dispose(); routeLines.geometry = new THREE.BufferGeometry(); routeLines.geometry.setAttribute('position', new THREE.Float32BufferAttribute(lp, 3));
  }
  const tuftAt = new Float32Array(160 * 3); let tuftN = 0;

  /* the scaffold round a new piece or a building: posts a few steps apart and two rounds of rails, its size */
  function scaffoldFor(box, most) {
    const cx = (box.min.x + box.max.x) / 2, cz = (box.min.z + box.max.z) / 2, w = Math.max(1, box.max.x - box.min.x) + 0.5, dd = Math.max(1, box.max.z - box.min.z) + 0.5, hh = Math.min(most, Math.max(1.4, box.max.y - box.min.y + 0.4)), sb = new Batch(), wood = 0xd9a55a, dark = 0xa06c3c, big = w > 5 || dd > 5, pw = big ? 0.24 : 0.16;
    const nx = Math.max(1, Math.round(w / 4)), ny = Math.max(1, Math.round(dd / 4));
    for (const sy of [-1, 1]) for (let i = 0; i <= nx; i++) sb.box(-w / 2 + w * i / nx, sy * dd / 2, pw, pw, 0, hh, wood, dark);
    for (const sx of [-1, 1]) for (let i = 1; i < ny; i++) sb.box(sx * w / 2, -dd / 2 + dd * i / ny, pw, pw, 0, hh, wood, dark);
    for (const yb of [hh * 0.45, hh - 0.14]) { for (const sy of [-1, 1]) sb.box(0, sy * dd / 2, w + 0.3, big ? 0.34 : 0.1, yb, 0.12, dark, wood); for (const sx of [-1, 1]) sb.box(sx * w / 2, 0, big ? 0.34 : 0.1, dd + 0.3, yb, 0.12, dark, wood); }
    const sc = sb.mesh(worldMat); sc.frustumCulled = false; sc.position.set(cx, box.min.y, cz); sc.scale.set(1, 0.001, 1); sc.visible = false; scene.add(sc); return sc;
  }

  /* ---- where things were a tick ago, for blending ---- */
  const prev = new Float32Array(2 + 2 + 2 + 64 * 2); let prevN = 0;
  function snapshot(S) {
    prev[0] = S.player.x; prev[1] = S.player.y; prev[2] = S.cart.x; prev[3] = S.cart.y; prev[4] = S.mower.x; prev[5] = S.mower.y;
    prevN = Math.min(64, S.groups.length);
    for (let i = 0; i < prevN; i++) { prev[6 + i * 2] = S.groups[i].x; prev[7 + i * 2] = S.groups[i].y; }
  }

  /* ONCE EVERY NEW PIECE HAS LANDED they are folded into one mesh a material, so what was built this rebuild costs a
     draw call or two and not a handful each until the next rebuild. Tried once a rebuild. */
  const RISE_CALLS = 12;
  let folded = false;
  function fold() {
    folded = true;
    if (!mergeGeometries) return;
    const by = new Map();
    for (const a of anims) if (!a.out) for (const m of a.g.children) { const geo = m.geometry.clone(); geo.translate(a.g.position.x, a.g.position.y, a.g.position.z); if (!by.has(m.material)) by.set(m.material, []); by.get(m.material).push(geo); }
    const g = new THREE.Group(); let good = true;
    for (const [mat, list] of by) { const geo = good ? (list.length > 1 ? mergeGeometries(list, false) : list[0]) : null; if (!geo) good = false; else { const m = new THREE.Mesh(geo, mat); m.frustumCulled = false; g.add(m); } if (!geo || list.length > 1) for (const x of list) x.dispose(); }
    if (!good) { g.traverse(o => { if (o.geometry) o.geometry.dispose(); }); return; }
    for (const a of anims) { scene.remove(a.g); a.g.traverse(o => { if (o.geometry) o.geometry.dispose(); }); if (a.sc) { scene.remove(a.sc); a.sc.geometry.dispose(); } }
    anims.length = 0; scene.add(g);
    anims.push({ g, sc: null, by: 0, top: 0, t0: 0, delay: 0, x: 0, y: 0, r: 1, done: true, out: false });
  }

  const M = new THREE.Matrix4(), col = new THREE.Color(), cGood = new THREE.Color(PIXEL ? 0x98e668 : C.greenGood), cBad = new THREE.Color(C.greenBad),
    cAccent = new THREE.Color(C.accent), cOk = new THREE.Color(C.ok), cWarn = new THREE.Color(C.warn), cBadc = new THREE.Color(C.bad),
    cSkin = new THREE.Color(C.skin), cWhite = new THREE.Color(0xffffff), cGrey = new THREE.Color(0xb9c2c9), cPad = new THREE.Color(0xf6eed8), cPadEdge = new THREE.Color(0xd8cba6), V = new THREE.Vector3();
  const BUILD_S = 1.5;   // how long a new piece takes to be built: scaffold up, drop in, land
  /* a tag that something tall would hide slides along the screen (right is +): the Clubhouse's sat half behind its flower bed */
  const TAG_SLIDE = {};
  const PAD_SIZE = 4.2, PAD_NEAR = 15, PAD_FAR = 24, LABEL_NEAR = 13, LABEL_FAR = 20;
  const ST = [];

  /* ---- the art: Kenney's CC0 model packs, loaded behind the game ---- */
  let ART = null, lastS = null, lastCtx = null, artGroup = null, buckets = null;
  const BLOOMS = ['flower_redA', 'flower_yellowA', 'flower_purpleA'], AUTOS = ['sedan', 'suv', 'hatchback-sports', 'van', 'truck'];
  const GOLFERS = ['character-male-a', 'character-female-b', 'character-male-f', 'character-female-c'], STAFF = 'character-male-e';
  const VISORS = [0xff7a1a, 0xf7f5ee, 0x3d7fd9, 0xe5483b, 0xf2c230, 0x2fa89a], BAGS = [0x3d7fd9, 0xe5483b, 0x2c3540, 0x2fa89a, 0x8a5fd0, 0xe0a030];
  const CLUBHOUSE = ['building-type-h', 'building-type-a', 'building-type-d', 'building-type-b'];
  const PM = new THREE.Matrix4(), PQ = new THREE.Quaternion(), PP = new THREE.Vector3(), PS = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
  function toFloat(g) {
    for (const k of Object.keys(g.attributes)) {
      const a = g.attributes[k];
      if (a.array instanceof Float32Array && !a.isInterleavedBufferAttribute) continue;
      const out = new Float32Array(a.count * a.itemSize);
      for (let i = 0; i < a.count; i++) for (let c = 0; c < a.itemSize; c++) out[i * a.itemSize + c] = a.getComponent(i, c);
      g.setAttribute(k, new THREE.BufferAttribute(out, a.itemSize));
    }
    return g;
  }
  /* A pack's static models, each flattened to plain geometry in one of a few buckets: one for
     flat colours (baked into the vertices), one for each colour texture. So a whole kit is one draw call. */
  function bakePack(gltf, art, regreen) {
    gltf.scene.updateMatrixWorld(true);
    for (const top of gltf.scene.children) {
      const parts = [], inv = new THREE.Matrix4().copy(top.matrixWorld).invert();
      top.traverse(o => {
        if (!o.isMesh || o.isSkinnedMesh) return;
        const g = toFloat(o.geometry.clone()), m = o.material;
        g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld));
        if (!g.attributes.normal) g.computeVertexNormals();
        let key = 'flat';
        if (m.map && g.attributes.uv) {
          key = 'tex:' + m.map.source.uuid;
          m.map.updateMatrix(); g.attributes.uv.applyMatrix3(m.map.matrix);
          if (!art.mats[key]) { const t = m.map.clone(); t.repeat.set(1, 1); t.offset.set(0, 0); t.rotation = 0; t.matrixAutoUpdate = true; t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; t.needsUpdate = true;
            art.mats[key] = new THREE.MeshLambertMaterial({ map: t }); }
          for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal' && k !== 'uv') g.deleteAttribute(k);
        } else {
          const n = g.attributes.position.count, col = new Float32Array(n * 3), c = (m.color || new THREE.Color(1, 1, 1)).clone();
          /* the nature kit's leaves are a cool teal; pull them to this course's greens, keeping light and dark */
          if (regreen && c.g > c.r && c.b > c.r) c.setRGB(c.g * 0.28, c.g * 0.60, c.g * 0.20);
          for (let i = 0; i < n; i++) { col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
          g.setAttribute('color', new THREE.BufferAttribute(col, 3));
          for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal' && k !== 'color') g.deleteAttribute(k);
        }
        parts.push({ key, geo: g.index ? g.toNonIndexed() : g });
      });
      if (parts.length) art.models[top.name] = parts;
    }
  }
  async function loadArt() {
    try {
      const [a, b, c] = await Promise.all([import(ADDONS + 'loaders/GLTFLoader.js'), import(ADDONS + 'utils/BufferGeometryUtils.js'), import(ADDONS + 'utils/SkeletonUtils.js')]);
      GLTFLoader = a.GLTFLoader; mergeGeometries = b.mergeGeometries; cloneRig = c.clone;
    } catch (e) { return false; }
    const loader = new GLTFLoader(), art = { models: {}, mats: { flat: new THREE.MeshLambertMaterial({ vertexColors: true }) }, people: {}, clips: {} };
    const get = n => new Promise((ok, no) => loader.load('models/' + n + '.glb', ok, undefined, no));
    return Promise.all(['nature', 'golf', 'cars', 'town'].map(get)).then(([nature, golf, cars, town]) => {
      const people = { scene: { children: [] }, animations: [] };       // the people are drawn in code now (figure)
      bakePack(nature, art, true);
      for (const g of [golf, cars, town]) bakePack(g, art, false);
      /* the people share one skeleton, so the first one's clips play on all of them. The loader made
         each bone name unique with a _N suffix; take it off so the clips find their bones. */
      for (const top of people.scene.children) {
        top.traverse(o => { o.name = o.name.replace(/_\d+$/, ''); if (o.isMesh) { const m = o.material; o.material = new THREE.MeshLambertMaterial({ map: m.map }); if (m.map) { m.map.magFilter = THREE.NearestFilter; m.map.minFilter = THREE.NearestFilter; m.map.generateMipmaps = false; m.map.needsUpdate = true; } o.frustumCulled = false; } });
        art.people[top.name] = top;
      }
      for (const c of people.animations) art.clips[c.name] = c;
      ART = art;
      if (lastS) rebuild(lastS, lastCtx);
      return true;
    }).catch(() => false);
  }
  /* put a model in the world: into its bucket, to be merged when the rebuild ends */
  function place(name, x, y, scale, rot, lift) {
    const parts = ART && ART.models[name];
    if (!parts) return false;
    if (dryRun && !catching) return true;   // a dry pass keeps only the pieces it is catching
    PM.compose(PP.set(x, lift || 0, -y), PQ.setFromAxisAngle(UP, rot || 0), PS.set(scale, scale, scale));
    for (const part of parts) (buckets[part.key] || (buckets[part.key] = [])).push(part.geo.clone().applyMatrix4(PM));
    return true;
  }

  /* the people: a small pool of rigged characters, each with its own mixer */
  const chars = [], CHAR_MAX = 49, PLAYER_SLOT = 48;
  /* What a pose is: 0 idle, 1 walk, 2 a full swing, 3 sitting (in the cart, on the mower), 4 a putt.
     Idle, walk and sit are the kit's clips. The swing and the putt are not in any free kit, so they
     are posed here by hand on the kit's seven bones: address, the top, impact, the finish. */
  const ANIM = ['idle', 'walk', null, 'sit', null];
  const LEFT = new THREE.Vector3(1, 0, 0), RIGHT = new THREE.Vector3(-1, 0, 0), AV = new THREE.Vector3(), EU = new THREE.Euler();
  /* [when, how far the chest has turned, how far it bends, where the lead arm points, where the trail arm points] */
  const SWING = [
    [0.00, 0, 0.36, -0.32, -0.72, 0.62, 0.32, -0.72, 0.62],
    [0.18, 0, 0.36, -0.32, -0.72, 0.62, 0.32, -0.72, 0.62],
    [0.50, -0.95, 0.30, -0.75, 0.55, 0.45, -0.55, 0.75, 0.05],
    [0.62, 0.12, 0.36, -0.26, -0.74, 0.62, 0.34, -0.72, 0.60],
    [0.82, 1.15, 0.10, 0.55, 0.75, 0.05, 0.75, 0.55, 0.45],
    [1.00, 1.15, 0.10, 0.55, 0.75, 0.05, 0.75, 0.55, 0.45]];
  const IMPACT = 0.62;
  const smooth = x => x * x * (3 - 2 * x);
  function swingPose(c, t) {
    let i = 0;
    while (i < SWING.length - 2 && t > SWING[i + 1][0]) i++;
    const a = SWING[i], b = SWING[i + 1], f = smooth(Math.min(1, Math.max(0, (t - a[0]) / (b[0] - a[0])))), m = k => a[k] + (b[k] - a[k]) * f;
    const yaw = m(1), bend = m(2), bn = c.bones;
    bn.torso.quaternion.setFromEuler(EU.set(bend, yaw, 0, 'YXZ'));
    bn.head.quaternion.setFromEuler(EU.set(-bend * 0.5, -yaw * 0.7, 0, 'YXZ'));
    bn['arm-left'].quaternion.setFromUnitVectors(LEFT, AV.set(m(3), m(4), m(5)).normalize());
    bn['arm-right'].quaternion.setFromUnitVectors(RIGHT, AV.set(m(6), m(7), m(8)).normalize());
    bn['leg-left'].quaternion.identity(); bn['leg-right'].quaternion.identity(); bn.root.position.set(0, 0, 0);
  }
  /* a putt: the same address, and a small rock of the shoulders back and through */
  function puttPose(c, t) {
    const yaw = t <= 0 ? 0 : t < 0.5 ? -0.22 * smooth(t / 0.5) : -0.22 + 0.5 * smooth(Math.min(1, (t - 0.5) / 0.3)), bn = c.bones;
    bn.torso.quaternion.setFromEuler(EU.set(0.4, yaw, 0, 'YXZ'));
    bn.head.quaternion.setFromEuler(EU.set(-0.1, -yaw * 0.8, 0, 'YXZ'));
    bn['arm-left'].quaternion.setFromUnitVectors(LEFT, AV.set(-0.32, -0.8, 0.5).normalize());
    bn['arm-right'].quaternion.setFromUnitVectors(RIGHT, AV.set(0.32, -0.8, 0.5).normalize());
    bn['leg-left'].quaternion.identity(); bn['leg-right'].quaternion.identity(); bn.root.position.set(0, 0, 0);
  }
  function charAt(slot, model) {
    let c = chars[slot];
    if (c && c.model === model) return c;
    if (c) { scene.remove(c.root); c.mixer.stopAllAction(); }
    const src = ART.people[model];
    if (!src) return null;
    const root = cloneRig(src), mixer = new THREE.AnimationMixer(root), actions = ANIM.map(n => (n && ART.clips[n] ? mixer.clipAction(ART.clips[n]) : null)), bones = {};
    root.traverse(o => { if (o.isBone) bones[o.name] = o; });
    root.scale.setScalar(3.8); root.visible = false; scene.add(root);
    c = chars[slot] = { root, mixer, actions, bones, model, cur: -1, x: 0, y: 0, face: 0, seen: false, club: null, bag: null };
    /* what makes a golfer a golfer: a visor, a club in the hands when playing, a bag on the back when walking */
    if (slot < PLAYER_SLOT && bones.head && bones.torso && bones['arm-left']) {
      const visor = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.025, 0.17), lam({ color: VISORS[slot % VISORS.length] })); visor.position.set(0, 0.268, 0.22); bones.head.add(visor);
      const band = new THREE.Mesh(new THREE.BoxGeometry(0.31, 0.05, 0.02), lam({ color: VISORS[slot % VISORS.length] })); band.position.set(0, 0.285, 0.145); bones.head.add(band);
      /* the club: a pale shaft and a steel head, thick enough to read from the camera's height */
      const club = new THREE.Group(), shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.36, 6), lam({ color: C.white })), head = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.1), lam({ color: C.rock }));
      shaft.rotation.z = Math.PI / 2; shaft.position.x = 0.18; head.position.set(0.36, 0, 0.04);
      club.add(shaft, head); club.position.set(0.1, 0, 0); club.visible = false; bones['arm-left'].add(club); c.club = club;
      const bag = new THREE.Group(), tube = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.27, 0.1), lam({ color: BAGS[slot % BAGS.length] }));
      const heads = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.07, 0.08), lam({ color: C.rock })); heads.position.set(0, 0.17, 0);
      bag.add(tube, heads); bag.position.set(-0.03, 0.06, -0.13); bag.rotation.set(0.25, 0, 0.35); bones.torso.add(bag); c.bag = bag;
    }
    return c;
  }
  function pose(c, x, y, lift, anim, fx, fy, dt, t) {
    const dx = fx === fx ? fx - x : x - c.x, dy = fx === fx ? fy - y : y - c.y;
    if (dx * dx + dy * dy > 0.0004) { let want = Math.atan2(dx, -dy), d = want - c.face; while (d > Math.PI) d -= 6.283185; while (d < -Math.PI) d += 6.283185; c.face += d * (c.seen ? 0.3 : 1); }
    c.x = x; c.y = y;
    c.root.position.set(x, lift, -y); c.root.rotation.y = Math.PI - c.face; c.root.visible = true; c.seen = true;
    const byHand = anim === 2 || anim === 4;
    if (anim !== c.cur) {
      const next = c.actions[anim] || null, was = c.cur >= 0 ? c.actions[c.cur] : null;
      if (was && was !== next) was.fadeOut(byHand ? 0 : 0.15);
      if (byHand) c.mixer.stopAllAction();
      else if (next) next.reset().fadeIn(c.cur === 2 || c.cur === 4 ? 0 : 0.15).play();
      c.cur = anim;
    }
    if (c.club) c.club.visible = byHand;
    if (c.bag) c.bag.visible = !byHand;
    if (anim === 2) swingPose(c, t || 0); else if (anim === 4) puttPose(c, t || 0); else c.mixer.update(dt);
  }
  let face = 0, lastTime = 0, frameDt = 0;
  let nRing = 0, nFill = 0, nShadow = 0, nBody = 0, nBall = 0, nGCart = 0;
  /* THE GUESTS' CARTS (the owner, 2026-12-14: "Once you build a cart barn, your guests should be riding in carts, up to 2 people
     per cart per group. Up to 2 carts per group. The carts drive along the cart path between and along all holes and the
     players ride them and get out to swing and then get back in"). The rules already hand a group its keys (g.cart), speed its
     round and charge the rental; this is the picture of it. Every cart on the course is one instanced mesh: one draw call. */
  const gcarts = (() => { const b = new Batch();
    for (const sx of [-0.7, 0.7]) for (const sy of [-0.72, 0.72]) b.box(sx, sy, 0.2, 0.52, 0, 0.5, C.dark, C.dark);                     // wheels
    b.box(0, 0, 1.36, 2.25, 0.26, 0.42, C.cart, C.cart); b.box(0, 0.98, 1.2, 0.3, 0.68, 0.22, C.cart, C.cart);                             // the body and its nose
    b.box(0, -0.08, 1.2, 0.5, 0.68, 0.14, 0xe8dcc0, 0xe8dcc0); b.box(0, -0.38, 1.2, 0.14, 0.68, 0.56, 0xe8dcc0, 0xe8dcc0);                 // the bench and its back
    for (const sx of [-0.6, 0.6]) for (const sy of PIXEL ? [-0.95, 0.34] : [-0.62, 0.78]) b.box(sx, sy, 0.07, 0.07, 0.68, ROOF - 0.78, C.dark, C.dark);                   // the roof's posts
    b.box(0, PIXEL ? -0.3 : 0.06, 1.46, PIXEL ? 1.45 : 1.75, ROOF - 0.1, 0.1, C.accent, C.accentDark);                                                                         // the roof
    b.box(0, -0.92, 1.2, 0.4, 0.68, 0.3, C.dark, C.dark); b.cyl(-0.3, -0.95, 0.16, 0.18, 0.7, 0.85, 0x2f6fd0, 6); b.cyl(0.3, -0.95, 0.16, 0.18, 0.7, 0.85, C.bad, 6);   // the bag well, two bags in it
    return instanced(b.mesh(worldMat).geometry, worldMat, 48, scene); })();
  /* a cart at (x, y) heading (dx, dy): the model's nose is to the north */
  function gcart(x, y, dx, dy) { if (nGCart >= 48) return; M.makeRotationY(Math.atan2(-dx, dy)); M.setPosition(x, hAt(x, y), -y); gcarts.setMatrixAt(nGCart++, M); }
  /* THE CART PATH BESIDE A HOLE: the hole's own line, moved off to the side with fewer hazards, from the tee to beside the green.
     `at` gives the point and the heading a distance along it; `proj` gives the distance along it nearest a point. Kept per line. */
  const CLINES = new Map();
  function cartLine(h) { let c = CLINES.get(h.line); if (c) return c; if (CLINES.size > 80) CLINES.clear();
    const ln = h.line, off = map.draw.fairwayHalf + 4.4, a0 = ln[0], b0 = ln[ln.length - 1]; let left = 0;
    for (const z of h.hazards || []) left += (b0.x - a0.x) * (z.y - a0.y) - (b0.y - a0.y) * (z.x - a0.x) > 0 ? 1 : -1;
    /* and never through the pond, a building or another hole, if the other side is clear of them */
    const po = map.pond === undefined ? { x: 22.5, y: 49.5, r: 5.5 } : map.pond, bad = side => { let n = 0; for (let i = 1; i < ln.length; i++) { const p0 = ln[i - 1], p1 = ln[i], l = Math.hypot(p1.x - p0.x, p1.y - p0.y) || 1; for (let q = 0; q <= 8; q++) { const x = p0.x + (p1.x - p0.x) * q / 8 - (p1.y - p0.y) / l * side * off, y = p0.y + (p1.y - p0.y) * q / 8 + (p1.x - p0.x) / l * side * off;
      if (po && Math.hypot(x - po.x, y - po.y) < po.r + 1.6) n += 2; for (const b of ROOM.box) if (offBox(b, x, y) < 1.2) n++; if (offLine((lastS && lastS.holes || map.holes).filter(o => o.ord !== h.ord), x, y) < map.draw.fairwayHalf + 0.6) n++; } } return n; };
    let sg = left > 0 ? -1 : 1; if (bad(sg) > bad(-sg)) sg = -sg; const pts = [], L = [0];
    for (let i = 0; i < ln.length; i++) { const p0 = ln[Math.max(0, i - 1)], p1 = ln[Math.min(ln.length - 1, i + 1)], l = Math.hypot(p1.x - p0.x, p1.y - p0.y) || 1; pts.push({ x: ln[i].x - (p1.y - p0.y) / l * sg * off, y: ln[i].y + (p1.x - p0.x) / l * sg * off }); }
    for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y));
    c = { pts, len: L[L.length - 1],
      at(s, out) { s = Math.max(0, Math.min(this.len, s)); let i = 1; while (i < L.length - 1 && L[i] < s) i++; const p0 = pts[i - 1], p1 = pts[i], l = (L[i] - L[i - 1]) || 1, t = (s - L[i - 1]) / l; out.x = p0.x + (p1.x - p0.x) * t; out.y = p0.y + (p1.y - p0.y) * t; out.dx = (p1.x - p0.x) / l; out.dy = (p1.y - p0.y) / l; return out; },
      proj(x, y) { let best = 0, bd = 1e9; for (let i = 1; i < pts.length; i++) { const p0 = pts[i - 1], vx = pts[i].x - p0.x, vy = pts[i].y - p0.y, l2 = vx * vx + vy * vy || 1, t = Math.max(0, Math.min(1, ((x - p0.x) * vx + (y - p0.y) * vy) / l2)), d = Math.hypot(x - p0.x - vx * t, y - p0.y - vy * t); if (d < bd) { bd = d; best = L[i - 1] + t * Math.sqrt(l2); } } return best; } };
    CLINES.set(h.line, c); return c; }
  const CT = [{ x: 0, y: 0, dx: 0, dy: 1, mv: false }, { x: 0, y: 0, dx: 0, dy: 1, mv: false }], GHEAD = new Map();
  function put(mesh, i, x, y, h, sx, sy, sz, color) { M.makeScale(sx, sy, sz); M.setPosition(x, h + hAt(x, y), -y); mesh.setMatrixAt(i, M); if (color) mesh.setColorAt(i, color); }
  function ring(x, y, r, color, h) { if (nRing < 48) put(rings, nRing++, x, y, h || 0.09, r, 1, r, color); }
  function fill(x, y, r, color) { if (nFill < 128 && r > 0.01) put(fills, nFill++, x, y, 0.08, r, 1, r, color); }
  function shadow(x, y, r) { if (nShadow < 120) put(shadows, nShadow++, x, y, 0.05, r, 1, r, null); }
  /* A figure faces along its own +z, so a heading atan2(dx, -dy) (dy north) is its yaw. Walking, it turns to where it
     is going; given a point (fx, fy) it faces that point: the ball on a shot or a putt, the pin while it waits. */
  function golfer(key, x, y, h, look, squash, anim, fx, fy, t) {
    figure(x, y, 0, facing(key, x, y, fx, fy, false), anim, t || 0, lastTime, lookA(look), key);
  }
  function ball(x, y, h) { if (nBall < 96) put(balls, nBall++, x, y, 0.14 + h, 1, 1, 1, cWhite); }
  const lerp = (a, b, t) => a + (b - a) * t;
  /* THE MAP'S BADGES KEEP OFF EACH OTHER. The page asks where each place is (project, with a height) and puts its badge there; round the
     clubhouse that was one heap. While the Map is up each place asked for is kept here, set above what it names, and pushed clear
     of the rest and of the buttons, and a thin line runs from the badge back to the place. */
  const LEADS = 64, leads = (() => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(LEADS * 18 * 3), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(LEADS * 18 * 3), 3));
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, depthTest: false, depthWrite: false, toneMapped: false, transparent: true, side: THREE.DoubleSide })); m.frustumCulled = false; m.visible = false; m.renderOrder = 9; m.userData.flat = true; m.layers.set(1); scene.add(m); return m; })();
  function spread() {
    const L = [...SPREAD.values()].slice(0, LEADS), W = viewW, H = viewH, GAP = 34; if (!L.length) { leads.visible = false; return; }
    for (const q of L) { V.set(q.x, hAt(q.x, q.y), -q.y).project(cam); q.px = (V.x + 1) / 2 * W; q.py = (1 - V.y) / 2 * H; q.on = q.px > 0 && q.px < W && q.py > 90 && q.py < H - 70; q.sx = q.px; q.sy = q.py - 20; }
    V.set(map.clubhouse.x, hAt(map.clubhouse.x, map.clubhouse.y) + 4, -map.clubhouse.y).project(cam); const hubX = (V.x + 1) / 2 * W, hubY = (1 - V.y) / 2 * H;   // the clubhouse itself is left in sight, with the badges round it
    for (let t = 0; t < 140; t++) { const pull = t < 100 ? 0.05 : 0;
      for (let i = 0; i < L.length; i++) { const a = L[i]; if (!a.on) continue; for (let j = i + 1; j < L.length; j++) { const b = L[j]; if (!b.on) continue; let dx = b.sx - a.sx, dy = b.sy - a.sy, d = Math.hypot(dx, dy); if (d >= GAP) continue; if (d < 0.5) { dx = Math.cos(i * 2.4 + j); dy = Math.sin(i * 2.4 + j); d = 1; } const m = (GAP - d) / d * 0.52; a.sx -= dx * m; a.sy -= dy * m; b.sx += dx * m; b.sy += dy * m; } }
      for (const q of L) { if (!q.on) continue; const hx = q.sx - hubX, hy = q.sy - hubY, hd = Math.hypot(hx, hy) || 1; if (hd < 44) { q.sx += hx / hd * (44 - hd) * 0.5; q.sy += hy / hd * (44 - hd) * 0.5; } q.sx += (q.px - q.sx) * pull; q.sy += (q.py - 20 - q.sy) * pull; q.sy = Math.max(136, Math.min(H - 122, q.sy)); q.sx = Math.max(24, Math.min(q.sy < 400 ? W - 92 : W - 24, q.sx)); } }
    const P = leads.geometry.attributes.position, K = leads.geometry.attributes.color, e = cam.matrixWorld.elements, u = (cam.right - cam.left) / W; let n = 0;
    const strip = (q, w, c, end) => { const g = hAt(q.x, q.y), dx = (q.sx - q.px) * u, dy = -(q.sy - q.py) * u, l = Math.hypot(dx, dy) || 1, nx = -dy / l * w * u / 2, ny = dx / l * w * u / 2, at = (a, b) => { P.setXYZ(n, q.x + e[0] * a + e[4] * b, g + e[1] * a + e[5] * b, -q.y + e[2] * a + e[6] * b); K.setXYZ(n++, c.r, c.g, c.b); };
      if (end) { const o = w * u / 2; at(-o, 0); at(0, o); at(o, 0); at(-o, 0); at(o, 0); at(0, -o); } else { at(nx, ny); at(-nx, -ny); at(dx - nx, dy - ny); at(nx, ny); at(dx - nx, dy - ny); at(dx + nx, dy + ny); } };
    for (const q of L) if (q.on) { strip(q, 4, cLead); strip(q, 9, cLead, true); strip(q, 1.8, cLead2); } leads.geometry.setDrawRange(0, n); P.needsUpdate = K.needsUpdate = true; leads.visible = n > 0; }
  const cLead = new THREE.Color(0x173d25), cLead2 = new THREE.Color(0xfff8e6);
  /* THE HOLE BEING EDITED (design and shape modes): the rest of the course steps back under a shade, a bright edge runs round the
     hole, and a dashed line shows the way it plays, over the line it had when the editing began. */
  const mark = new THREE.Group(); mark.visible = false; scene.add(mark); let markKey = '', markFor = null, markWas = null;
  function markHole(S, edit, time) {
    if (!edit || !edit.ord) { mark.visible = false; if (!edit) markFor = null; return; }
    const h = (S.holes || map.holes)[edit.ord - 1]; if (!h) { mark.visible = false; return; }
    if (markFor !== edit) { markFor = edit; markWas = h.line.map(q => ({ x: q.x, y: q.y })); markKey = ''; }
    const key = edit.ord + ':' + h.line.map(q => q.x + ',' + q.y).join(';');
    if (key !== markKey) { markKey = key; for (const m of mark.children.slice()) { mark.remove(m); m.geometry.dispose(); }
      const flatM = (tris, color, op, order) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(tris, 3)); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: op, depthTest: false, depthWrite: false, toneMapped: false, side: THREE.DoubleSide })); m.frustumCulled = false; m.renderOrder = order; m.userData.flat = true; m.layers.set(1); mark.add(m); return m; };
      const line = land.spline(h.line, 0.8, h.ord * 7), n = line.length, R0 = map.draw.fairwayHalf + 3.6, side = (o) => { const L = [], Rr = [], cap0 = [], cap1 = [];
        for (let i = 0; i < n; i++) { const a = line[Math.max(0, i - 1)], c = line[Math.min(n - 1, i + 1)], l = Math.hypot(c.x - a.x, c.y - a.y) || 1, nx = -(c.y - a.y) / l, ny = (c.x - a.x) / l; L.push([line[i].x + nx * o, line[i].y + ny * o]); Rr.push([line[i].x - nx * o, line[i].y - ny * o]); }
        const arc = (q, p, out) => { const a0 = Math.atan2(p[1] - q.y, p[0] - q.x); for (let k = 1; k < 12; k++) { const a = a0 - k / 12 * Math.PI; out.push([q.x + Math.cos(a) * o, q.y + Math.sin(a) * o]); } }; arc(line[n - 1], L[n - 1], cap1); arc(line[0], Rr[0], cap0); return L.concat(cap1, Rr.reverse(), cap0); };
      const inn = side(R0), out = side(R0 + 0.42), at = (p) => [p[0], hAt(p[0], p[1]) + 0.1, -p[1]], T = [], far = []; const m = inn.length;
      for (let i = 0; i < m; i++) { const j = (i + 1) % m; T.push(...at(inn[i]), ...at(out[i]), ...at(out[j]), ...at(inn[i]), ...at(out[j]), ...at(inn[j])); }
      const sh = new THREE.Shape([[-900, -900], [900, -900], [900, 900], [-900, 900]].map(p => new THREE.Vector2(p[0], p[1]))); sh.holes.push(new THREE.Path(out.map(p => new THREE.Vector2(p[0], p[1])))); const sg = new THREE.ShapeGeometry(sh), sp = sg.attributes.position, si = sg.index;
      for (let i = 0; i < si.count; i++) { const k = si.getX(i); far.push(...at([sp.getX(k), sp.getY(k)])); } sg.dispose();
      const dash = (ln, w, on, gap) => { const o = []; let run = 0; for (let i = 1; i < ln.length; i++) { const a = ln[i - 1], c = ln[i], l = Math.hypot(c.x - a.x, c.y - a.y) || 1e-6, nx = -(c.y - a.y) / l * w / 2, ny = (c.x - a.x) / l * w / 2; if (run % (on + gap) < on) o.push(...at([a.x + nx, a.y + ny]), ...at([a.x - nx, a.y - ny]), ...at([c.x - nx, c.y - ny]), ...at([a.x + nx, a.y + ny]), ...at([c.x - nx, c.y - ny]), ...at([c.x + nx, c.y + ny])); run += l; } return o; };
      const fine2 = ln => { const o = []; for (let i = 1; i < ln.length; i++) { const a = ln[i - 1], c = ln[i], k = Math.max(1, Math.round(Math.hypot(c.x - a.x, c.y - a.y) / 0.4)); for (let q = 0; q < k; q++) o.push({ x: a.x + (c.x - a.x) * q / k, y: a.y + (c.y - a.y) * q / k }); } o.push(ln[ln.length - 1]); return o; };
      flatM(far, 0x0b2415, 0.4, 8); flatM(T, 0xffb03a, 1, 9);
      if (markWas.some((q, i) => !h.line[i] || Math.hypot(q.x - h.line[i].x, q.y - h.line[i].y) > 0.2) || markWas.length !== h.line.length) flatM(dash(fine2(land.spline(markWas, 0.8, h.ord * 7)), 0.4, 0.5, 1.1), 0xffffff, 0.75, 9);
      const way = fine2(line); flatM(dash(way, 0.95, 1.7, 1.0), 0x173d25, 0.9, 9); flatM(dash(way, 0.55, 1.7, 1.0), 0xfff8e6, 1, 10); }
    mark.visible = true; }
  /* THE MAP leaves out what cannot be read at its size: the blades of grass, the flower beds, the small print */
  const SPREAD = new Map();
  function seeAll(over) { if (!over && SPREAD.size) SPREAD.clear(); for (const m of [fine, artGroup, natural, labels, padMesh, tufts]) if (m) m.visible = !over; if (fine && !over) fine.visible = !pxTarget || wsOpen || !!lastS && lastS.tick > 400;   /* the blades wait for the pictures: until those land the old shapes are up, and that is the most there ever is to draw */ cart.visible = mower.visible = !over; if (!over) { leads.visible = false; mark.visible = false; } }

  function draw(S, ctx, alpha, time, goal, opts) {
    const mapOn = !!(opts && opts.overview), edit = opts && opts.edit || null; even = mapOn || !!edit; wsOver.value = mapOn && pxTarget ? 1 : 0; seeAll(mapOn);
    const p = S.player, sh = cfg.shift, snapNow = !!(opts && opts.snap), bitDt = Math.min(0.1, Math.max(0, time - lastTime));
    if (S.tick >= 3 && !PPL.go) { PPL.go = true; if (pxTarget) setTimeout(() => { for (const h of ['short', 'long', 'ponytail', 'topknot', 'afro', 'buzz']) for (const q of HEADS) if (h !== 'topknot' || q === 'none' || q === 'visor') portFile(h + '_' + q); }, 4000); }   /* the portraits, 54 KB in all, once play is well under way: a menu then opens on the right faces */ if (S.tick >= 3 || mapOn && S.tick >= 1) wsStart(); wsFade(snapNow ? 0 : bitDt, S.tick < 8);
    if (artStart && S.tick >= 3) artStart();          // the game is running: now fetch the art
    waterTime.value = time;
    /* NEW THINGS ARE BUILT (the owner, 2026-12-09: "a real swap when something levels up"): sparkles where it will
       stand, a scaffold goes up, the piece drops in and lands with a squash and a ring of dust, the scaffold comes down. */
    if (!folded && anims.length > 1 && anims.every(a => a.done)) fold();
    for (const a of anims) {
      if (a.done) continue;
      if (a.t0 < 0) a.t0 = time + a.delay;
      if (a.out) {
        const t = (time - a.t0) / 0.75;
        if (t < 0) continue;
        /* a cleared obstacle: a little lift, then it sinks and shrinks away with a twist, leaving its dust */
        if (t >= 1) { a.g.visible = false; a.done = true; continue; }
        const inb = 2.70158 * t * t * t - 1.70158 * t * t, k = Math.max(0.001, 1 - inb);
        a.g.scale.set(Math.max(0.001, 1 - t * t), k, Math.max(0.001, 1 - t * t)); a.g.rotation.y = t * t * 1.6;
        if (!a.puffed && t > 0.1) { a.puffed = true; dust(a.x, a.y, a.r * 0.9); tell('poof', a.x, a.y, a.r); }
        continue;
      }
      const t = (time - a.t0) / BUILD_S;
      if (t < 0) continue;
      if (t >= 1) { if (a.w) wsSquash(a.w, 1, 1); a.g.scale.set(1, 1, 1); a.g.position.y = a.by; if (a.sc) a.sc.visible = false; a.done = true; continue; }
      if (!a.puffed) { a.puffed = true; sparkle(a.x, a.y, a.r * 0.7, 0); dust(a.x, a.y, a.r * 0.6); a.beats = 0; tell('start', a.x, a.y, a.r); }
      const UP = 0.26, DOWN = 0.7;
      if (a.sc && a.beats < 3 && t > 0.22 + a.beats * 0.15) { a.beats++; tell('hammer', a.x, a.y, a.beats); if (a.w) for (let k = 0; k < 5; k++) { const q = Math.random() * 6.283; spawn(CELL.puff, a.x + Math.cos(q) * a.r * 0.7, a.y + Math.sin(q) * a.r * 0.7, a.by + Math.random() * a.top * 0.7, Math.cos(q), Math.sin(q), 1, 0, 1.5, 0.7, 1.8, 0.6, 0.8, 14, 0xf4ecd8); } }
      if (a.sc) {
        a.sc.visible = true;
        if (t < UP) { const u = t / UP - 1; a.sc.scale.set(1, Math.max(0.001, 1 + 2.70158 * u * u * u + 1.70158 * u * u), 1); }
        else if (t < DOWN) a.sc.scale.set(1, 1, 1);
        else { const v = (t - DOWN) / (1 - DOWN); a.sc.scale.set(1 + v * 0.15, Math.max(0.001, 1 - v * v), 1 + v * 0.15); }
      }
      if (a.w) {
        /* a painted building: the old picture shivers under the hammers, then the new one drops onto its foot and settles */
        if (t < DOWN) { const j = CALM || t < 0.22 ? 0 : Math.sin(t * 62) * 0.012; if (a.w.old) wsSquash(a.w, 1 - j, 1 + j); continue; }
        if (!a.landed) { a.landed = true; a.w.old = null; a.w.hide = false; wsFill(); dust(a.x, a.y, a.r); sparkle(a.x, a.y, a.r * 0.8, a.top * 0.6); tell('land', a.x, a.y, a.r); }
        const v = (t - DOWN) / (1 - DOWN), e = CALM ? 0 : Math.exp(-v * 4.5) * Math.cos(v * 11) * 0.17; wsSquash(a.w, 1 + e * 0.55, 1 - e); continue;
      }
      if (t < UP) { a.g.scale.setScalar(0.001); continue; }
      if (t < DOWN) { const u = (t - UP) / (DOWN - UP); a.g.scale.set(1, 1, 1); a.g.position.y = a.by + (1 - u * u) * (a.top + 4); continue; }
      /* landed: a squash that springs back */
      if (!a.landed) { a.landed = true; dust(a.x, a.y, a.r * 0.9); sparkle(a.x, a.y, a.r * 0.8, a.top * 0.5); tell('land', a.x, a.y, a.r); }
      const v = (t - DOWN) / (1 - DOWN), sq = Math.sin(v * Math.PI * 2.5) * (1 - v) * 0.16;
      a.g.position.y = a.by; a.g.scale.set(1 + sq * 0.6, Math.max(0.001, 1 - sq), 1 + sq * 0.6);
    }
    if (pendingDetail && S.tick >= 2) { const f = pendingDetail; pendingDetail = null; landReady = true; if (flatGround.parent) { scene.remove(flatGround); scene.add(land.ground); } f(); flagged = 0; }
    nRing = nFill = nShadow = nBody = nBall = nGCart = nSil = 0; silF.setX(0, 0); silP.setXYZ(0, 0, -900, 0); W.n = 0; W.clubs = 0; for (const sh of PPL.sheets.values()) sh.n = 0;
    frameDt = Math.min(0.1, Math.max(0, time - lastTime)); lastTime = time;
    for (let i = 0; i < chars.length; i++) if (chars[i]) chars[i].root.visible = false;
    if (S.carts) yardShow(Math.max(0, S.fx.fleet - S.cartsOut));
    /* the player and the two machines */
    const px = lerp(prev[0], p.x, alpha), py = lerp(prev[1], p.y, alpha);
    const cx = lerp(prev[2], S.cart.x, alpha), cy = lerp(prev[3], S.cart.y, alpha), mx = lerp(prev[4], S.mower.x, alpha), my = lerp(prev[5], S.mower.y, alpha);
    const moving = p.vx * p.vx + p.vy * p.vy > 0.05;
    if (moving) face = Math.atan2(p.vx, -p.vy);                   // the picture's heading only; the sim never sees it
    const bob = moving && p.mode === 'walk' ? Math.abs(Math.sin(time * 11)) * 0.14 : 0;
    player.visible = false;
    figure(px, py, p.mode === 'walk' ? 0 : p.mode === 'cart' ? RIDE : 0.42, face, p.mode !== 'walk' ? 3 : moving ? 1 : 0, 0, time, gearOf(S), 250);
    cart.position.set(cx, hAt(cx, cy), -cy); mower.position.set(mx, hAt(mx, my), -my);
    for (const c of cartParts) {
      const want = cartLv >= c.lv;
      if (want && !c.m.visible) { c.m.visible = true; c.t0 = builtOnce && cartSeen ? time : -2; }
      if (!want) c.m.visible = false;
      if (c.m.visible) { const t = c.t0 < -1 ? 1 : Math.min(1, (time - c.t0) / 0.5), u = t - 1, k = 1 + 2.70158 * u * u * u + 1.70158 * u * u; c.m.scale.setScalar(Math.max(0.001, k)); }
    }
    cartSeen = true;
    if (p.mode === 'cart') { cart.rotation.y = face; cart.rotation.z = Math.sin(time * 9) * 0.02 * (moving ? 1 : 0); }
    if (p.mode === 'mower') { mower.rotation.y = face; mower.position.y += moving ? Math.abs(Math.sin(time * 30)) * 0.04 : 0; }
    shadow(px, py, 0.6); shadow(cx, cy, 1.4); shadow(mx, my, 1.2);

    /* greens: colour is condition; a green being mown shows its ring fill */
    let ng = 0;
    for (const ord of S.open) {
      const gr = ctx.route.holes[ord].green, c = S.greens[ord] / 100;
      col.copy(cBad).lerp(cGood, c);
      /* the green is its own natural shape (rebuild); its colour is its condition, lighter in the middle */
      const gi = greenAt[ord];
      if (gi && greenMesh) { const a = greenMesh.geometry.attributes.color.array; for (let v = gi[0]; v < gi[0] + gi[1]; v++) { const f = greenF[v]; a[v * 3] = col.r * f; a[v * 3 + 1] = col.g * f; a[v * 3 + 2] = col.b * f; } ng++; }
      const mw = mowAt[ord];
      if (mw) {
        const on = S.greens[ord] < 100 && (S.phase === 'dawn' || p.mode === 'mower'), k = Math.min(1, S.mow[ord] / S.fx.mow);
        mw[0].visible = on; mw[1].visible = on && k > 0.01; mw[1].scale.set(Math.max(0.01, k), 1, Math.max(0.01, k));
        /* the goal line's pulse, when it points at this green, is the green's shape too */
        const aim = !!(goal && goal.key === 'mow:' + ord);
        mw[2].visible = aim; if (aim) { const q = time * 1.3 % 1; mw[2].scale.set(1 + q * 0.35, 1, 1 + q * 0.35); goalEdgeMat.opacity = 1 - q; }
      }
    }
    greens.count = 0;
    if (greenMesh && ng) greenMesh.geometry.attributes.color.needsUpdate = true;

    /* stand-to-work rings and pads */
    const wide = !!(opts && (opts.overview || opts.focus));
    stationsOf(S, ctx, ST);
    for (let i = 0; i < ST.length; i++) {
      const s = ST[i], active = s.can;
      const pulse = active ? 1 + Math.sin(time * 5) * 0.05 : 1;
      if (s.pad) {
        /* A PAD is a marking on the ground (buildPads): orange and bright when something there is affordable, white
           and faint when not, and it fades with distance so the far course stays calm. */
        const k = padMesh ? padMesh.userData.index[s.id] : undefined;
        if (k !== undefined) {
          const dx = s.x - px, dy = s.y - py, d = Math.sqrt(dx * dx + dy * dy), a = padMesh.geometry.attributes.color.array;
          const near = wide ? 1 : d < PAD_NEAR ? 1 : d > PAD_FAR ? 0 : 1 - (d - PAD_NEAR) / (PAD_FAR - PAD_NEAR);
          /* a pad that is new since the last rebuild fades in */
          if (padBorn[s.id] === undefined) padBorn[s.id] = builtOnce && padsSeen ? time : -9;
          const born = Math.min(1, (time - padBorn[s.id]) / 0.6);
          const al = (active ? Math.max(near, 0.6) * (0.92 + Math.sin(time * 4) * 0.08) : near * 0.75) * born;
          for (let v = k; v < k + 6; v++) { a[v * 4] = active ? 0.62 : 1; a[v * 4 + 1] = 1; a[v * 4 + 2] = active ? 0.5 : 1; a[v * 4 + 3] = al; }
          if (padMesh.userData.ghost) { const q = padMesh.userData.ghost, ga = al * (wide ? 0.6 : ghostNear(d)) * (active ? 1 : isFinite(s.cost) ? 0.8 : 0.5); for (let v = k; v < k + 6; v++) q.setXYZW(v, a[v * 4], 1, a[v * 4 + 2], ga); q.needsUpdate = true; }
          /* the fill: how near your cash is to the cheapest thing here */
          const F = padMesh.userData.fill, fp = F.geometry.attributes.position.array, fc = F.geometry.attributes.color.array;
          const f = isFinite(s.cost) && s.cost > 0 && s.st !== 'locked' && s.st !== 'clearing' && s.st !== 'building' ? Math.min(1, S.cash / s.cost) : 0;
          const hh = PAD_SIZE / 2 * 0.8, L = 2 * hh * Math.sqrt(f), xl = s.x + hh - L, z0 = -s.y + hh, z1 = z0 - L, fa = f > 0 ? al * (active ? 0.5 + Math.sin(time * 4) * 0.08 : 0.5) : 0;
          fp[k * 3] = xl; fp[k * 3 + 2] = z0; fp[k * 3 + 3] = s.x + hh; fp[k * 3 + 5] = z0; fp[k * 3 + 6] = s.x + hh; fp[k * 3 + 8] = z1;
          fp[k * 3 + 9] = xl; fp[k * 3 + 11] = z0; fp[k * 3 + 12] = s.x + hh; fp[k * 3 + 14] = z1; fp[k * 3 + 15] = xl; fp[k * 3 + 17] = z1;
          for (let v = k; v < k + 6; v++) { fc[v * 4] = active ? 0.36 : 1; fc[v * 4 + 1] = active ? 0.86 : 0.76; fc[v * 4 + 2] = active ? 0.34 : 0.1; fc[v * 4 + 3] = fa; }
        }
      } else if (!mapOn) ring(s.x, s.y, s.r * pulse, active ? cAccent : cGrey);
      if (S.work.id === s.id) fill(s.x, s.y, s.r * Math.min(1, S.work.t / s.secs), cAccent);
    }
    /* pad labels: full near the player, gone far away; all of them on the map */
    if (labels) {
      const f = labels.userData.fades, colr = labels.geometry.attributes.color, a = colr.array;
      for (let k = 0; k < f.length; k += 3) {
        const dx = f[k] - px, dy = f[k + 1] - py, d = Math.sqrt(dx * dx + dy * dy);
        const al = wide ? 1 : d < LABEL_NEAR ? 1 : d > LABEL_FAR ? 0 : 1 - (d - LABEL_NEAR) / (LABEL_FAR - LABEL_NEAR);
        for (let v = f[k + 2]; v < f[k + 2] + 6; v++) { a[v * 4 + 3] = al; if (labels.userData.ghost) labels.userData.ghost.setW(v, al * (wide ? 1 : ghostNear(d))); }
      }
      colr.needsUpdate = true; if (labels.userData.ghost) labels.userData.ghost.needsUpdate = true;
    }
    if (padMesh) { padMesh.geometry.attributes.color.needsUpdate = true; padMesh.userData.fill.geometry.attributes.position.needsUpdate = true; padMesh.userData.fill.geometry.attributes.color.needsUpdate = true; padsSeen = true; }
    if (mapOn) { const q = time * 0.9 % 1; ring(px, py, 3.4 + q * 5, cAccent, 0.14); ring(px, py, 3.6, cWhite, 0.14); fill(px, py, 3.2, cAccent); fill(px, py, 3.1, cAccent); }   // you are here
    if (goal && goal.key !== 'park' && goal.key !== 'done' && !goal.key.startsWith('mow:')) { const r = 1.1 + (time * 1.3 % 1) * 1.2; ring(goal.x, goal.y, r, cWhite, 0.13); }
    /* THE HIRING AGENT (main.js): a visitor with your candidates, walking to you from the gate. The page moves them;
       they are only drawn here, facing where they are going. */
    if (opts && opts.agent) { const a = opts.agent; golfer(258, a.x, a.y, a.walk ? Math.abs(Math.sin(time * 10)) * 0.12 : 0, 4242, 1, a.walk ? 1 : 0, a.fx, a.fy); shadow(a.x, a.y, 0.55); }
    if (opts && opts.pin) {
      const r = 1.3 + (time * 1.6 % 1) * 1.6; ring(opts.pin.x, opts.pin.y, r, cWarn, 0.14); ring(opts.pin.x, opts.pin.y, 2.9, cWarn, 0.14);
      /* FIND SHOWS THE WAY (the owner, 2026-12-10: "easy to find and locate"): a trail of dots on the ground from you
         to the pad, marching toward it. Straight, because you walk straight; at most 56 dots however far it is. */
      const dx = opts.pin.x - px, dy = opts.pin.y - py, d = Math.sqrt(dx * dx + dy * dy);
      if (d > 5) { const gap = Math.max(1.7, (d - 4.4) / 56), n = Math.floor((d - 4.4) / gap), off = (time * 1.4 % 1) * gap;
        for (let i = 0; i < n; i++) { const at = 1.6 + off + i * gap; fill(px + dx / d * at, py + dy / d * at, 0.36, cAccent); } }
    }

    /* a place going up: its scaffold climbs where it will stand, with dust and hammers, until the day it opens (S.pads) */
    let site = null; for (const id in S.pads) { const b = S.pads[id], e = cfg.economy.pads[id]; if (b.st === 'building' && e && e.kind !== 'hole' && e.buildS && b.t > 0) { site = id; break; } }
    if (site) {
      const f = Math.max(0, 1 - S.pads[site].t / cfg.economy.pads[site].buildS), at = siteOf(site), sx = at.x, sy = at.y;
      if (siteUp !== site) { siteUp = site; siteT = time; } const pop = CALM ? 1 : Math.min(1, (time - siteT) / 0.45), u = pop - 1;
      scaffold.visible = true; scaffold.scale.set(1, (0.5 + f * 2.5) * (1 + 2.7 * u * u * u + 1.7 * u * u), 1); scaffold.position.set(sx, hAt(sx, sy), -sy);
      if (!snapNow && (DUE.site -= bitDt) <= 0) { DUE.site = 0.55 + Math.random() * 0.35; if (inView(sx, sy, 3)) { for (let q = 0; q < 7; q++) { const a = Math.random() * 6.283; spawn(CELL.puff, sx + Math.cos(a) * 3, sy + Math.sin(a) * 2.6, hAt(sx, sy) + Math.random() * scaffold.scale.y, Math.cos(a), Math.sin(a), 0.9, 0, 1.5, 0.7, 1.7, 0.8, 0.8, 8, 0xf1e8d2); } tell('hammer', sx, sy, 1 + (Math.random() * 3 | 0)); } }
    } else { scaffold.visible = false; siteUp = null; }

    /* overgrowth */
    let nt = 0;
    for (let i = 0; i < tuftN; i++) {
      const x = tuftAt[i * 3], y = tuftAt[i * 3 + 1];
      let gone = false;
      if (S.plot && S.plot.ord === tuftAt[i * 3 + 2]) { if (S.plot.left === 0) gone = true; else for (const q of S.plot.pts) if (q.done && Math.abs(q.x - x) < 3.2 && Math.abs(q.y - y) < 3.6) { gone = true; break; } }
      if (!gone) { const sway = 1 + Math.sin(time * 1.7 + i) * 0.06; put(tufts, nt++, x, y, 0.6, 1, sway, 1, null); }
    }
    tufts.count = nt;

    /* THE HIRES ARE AT WORK (the owner, 2026-12-11: a hire "just stand there motionless and don't actually do anything").
       Each one walks to where the sim says their job is (crewWork) and is seen doing it. With nothing to do they
       potter about their post. The greenskeeper strides from green to green, at dawn and all day. The picture only:
       where they stand is never the sim's. */
    {
      let k = 0;
      crewOf(S, ctx, CW);
      const rangeUp = L0 && L0['driving_range:st'] === 'done';
      for (const role in cfg.economy.staff) {
        k++;
        if (!S.staff[role]) { if (CREW[role]) CREW[role].on = false; continue; }
        const at = role === 'clerk' ? map.counter : role === 'starter' ? map.teeRing : role === 'attendant' ? map.keys.ring : role === 'cook' ? map.snack.ring : role === 'range_hand' ? map.rangeRing : role === 'driver' ? map.places.bev_cart : role === 'marshal' ? map.places.marshal : role === 'pro' ? (rangeUp ? map.rangeRing : map.gardens) : map.mowerPark;
        const hx = at.x + (role === 'clerk' ? 0.9 : role === 'pro' ? -1.6 : 1.1), hy = at.y + (role === 'clerk' ? 1.5 : role === 'pro' ? 1.4 : 0.6);
        let c = CREW[role];
        if (!c || !c.on) c = CREW[role] = { on: true, x: hx, y: hy, ix: hx, iy: hy, wait: 0, n: 0 };
        const w = CW[role], far = role === 'greenskeeper' || role === 'driver' || role === 'marshal', busy = !!(w && w.at);
        let tx, ty;
        if (busy) { tx = w.x + (far ? 1.6 : 1.1); ty = w.y + (far ? -1.2 : 0.6); c.wait = 0; }
        else {
          /* nothing to do: a few steps round the post every little while (the clerk stays behind the counter) */
          c.wait -= frameDt;
          if (c.wait <= 0) { c.n++; c.wait = 2.5 + hash(k * 13 + c.n) * 5; const r = role === 'clerk' ? 0.5 : far ? 2.6 : 1.5; c.ix = hx + (hash(k * 29 + c.n) - 0.5) * 2 * r; c.iy = hy + (hash(k * 31 + c.n) - 0.5) * r; }
          tx = c.ix; ty = c.iy;
        }
        const dx = tx - c.x, dy = ty - c.y, d = Math.hypot(dx, dy), sp = (far ? 10 : 3) * frameDt, moving = d > 0.12;
        if (moving) { const m = sp < d ? sp / d : 1; c.x += dx * m; c.y += dy * m; }
        const there = busy && !moving;
        /* at work: tending a green is a slow sweep of the rake; the Teaching Pro shows a swing; the rest lean in and bob */
        let anim = moving ? 1 : 0, t = 0, lift = 0;
        if (there && role === 'greenskeeper') { anim = 4; t = (time * 0.9) % 1.3; }
        else if (there) lift = Math.abs(Math.sin(time * 7 + k)) * 0.05;
        else if (!moving && role === 'pro' && rangeUp && (S.phase === 'open' || S.phase === 'closing')) { const u = (time * 0.45 + 0.3) % 3; if (u < 1) { anim = 2; t = u; } }
        figure(c.x, c.y, lift, facing(230 + k, c.x, c.y, there ? w.x : NaN, there ? w.y : NaN, anim === 4 || anim === 2), anim, t, time, lookA(S.crew && S.crew[role] ? S.crew[role].look : 900 + k, UNIFORM), 230 + k);   // whoever holds the job, in the staff uniform
      }
    }
    /* golfers, their patience, their shots */
    for (let i = 0; i < S.groups.length && i < 64; i++) {
      const g = S.groups[i];
      if (g.st === 'sched' || g.st === 'gone') continue;
      const gx = i < prevN ? lerp(prev[6 + i * 2], g.x, alpha) : g.x, gy = i < prevN ? lerp(prev[7 + i * 2], g.y, alpha) : g.y;
      const walking = g.st === 'toQueue' || g.st === 'toTee' || g.st === 'toNext' || g.st === 'leave' || g.st === 'off' || g.st === 'toKeys' || g.st === 'toSnack';
      if (g.st === 'play' && g.shots) {
        /* THE ORDER OF PLAY. Everyone tees off in turn; after that whoever is furthest from the hole plays next; on the
           green the longest putt goes first. Each shot has its own slot of the hole's time, and only one person swings
           at once, and nobody walks while someone in the group still has to swing (orderOf's waves). A golfer whose turn it
           is not stands by their ball, facing the pin. (The sim decided every shot; this only orders them for the eye.) */
        const f = Math.min(1, (S.tick + alpha - g.t0) / (g.t1 - g.t0)), h = ctx.route.holes[g.ord], F = 0.76, o = orderOf(g, h);
        const N = o.steps.length, u = f < F ? f / F * N : N, kk = Math.min(N, Math.floor(u)), tt = u - kk, e = kk < N ? o.steps[kk] : null, sz = g.size;
        /* A GROUP WITH KEYS RIDES. Two to a cart, two carts at most. A cart waits on the path level with its riders' balls. When
           its riders move on, they walk to it, ride it down the path, and walk out to their balls; on the green it waits beside it. */
        let carts = null;
        if (g.cart) { const CL = cartLine(h), nC = sz > 2 ? 2 : 1, kq = Math.min(kk, N - 1) * sz; carts = CT;
          const SX = (m, q) => { const sh = g.shots[m]; return q === 0 ? h.tee.x + (m - (sz - 1) / 2) * 1.3 : q >= sh.length ? o.rest[m * 2] : sh[q - 1].x / k; }, SY = (m, q) => { const sh = g.shots[m]; return q === 0 ? h.tee.y - (m % 2) * 0.5 : q >= sh.length ? o.rest[m * 2 + 1] : sh[q - 1].y / k; };
          for (let c = 0; c < nC; c++) { let s0 = 0, s1 = 0, n2 = 0, mv = false;
            for (let m = c * 2; m < Math.min(sz, c * 2 + 2); m++) { const wq = f >= F ? 99 : o.walked[kq + m], hq = f >= F ? 99 : o.hits[kq + m]; s0 += CL.proj(SX(m, wq), SY(m, wq)); s1 += CL.proj(SX(m, hq), SY(m, hq)); n2++; if (f < F && e && e.m < 0 && e.who.includes(m)) mv = true; }
            s0 = s0 / n2 - c * 2.9; s1 = s1 / n2 - c * 2.9; const t = CT[c]; CL.at(mv ? s0 + (s1 - s0) * Math.min(1, Math.max(0, (tt - 0.18) / 0.64)) : s0, t); t.mv = mv; gcart(t.x, t.y, t.dx, t.dy); } }
        for (let m = 0; m < sz; m++) {
          const shots = g.shots[m], n = shots.length, shirt = g.look + m, teeX = h.tee.x + (m - (sz - 1) / 2) * 1.3, teeY = h.tee.y - (m % 2) * 0.5;
          if (f >= F) {
            /* putting: from where the ball came to rest, the longest first */
            const pi = o.putt.indexOf(m), pf = (f - F) / (1 - F), turn = Math.floor(pf * sz) === pi ? (pf * sz) % 1 : pf * sz > pi ? 1 : 0;
            const bx0 = o.rest[m * 2], by0 = o.rest[m * 2 + 1], dx = h.green.x - bx0, dy = h.green.y - by0, dl = Math.hypot(dx, dy) || 1, tx = dx / dl, ty = dy / dl;
            golfer(i * 4 + m, bx0 - ty * 0.62, by0 + tx * 0.62, 0, shirt, 1, turn > 0 && turn < 1 ? 4 : 0, turn > 0 && turn < 1 ? bx0 : h.green.x, turn > 0 && turn < 1 ? by0 : h.green.y, turn);
            const roll = turn < 0.5 ? 0 : (turn - 0.5) / 0.5;
            if (!snapNow) puttSeen(i * 4 + m, turn, h.green.x, h.green.y);
            ball(lerp(bx0, h.green.x, roll), lerp(by0, h.green.y, roll), 0);
            continue;
          }
          /* a ball's spot: on the tee before the first shot; the last one where it rests on the green */
          const spotX = q => q === 0 ? teeX : q >= n ? o.rest[m * 2] : shots[q - 1].x / k, spotY = q => q === 0 ? teeY : q >= n ? o.rest[m * 2 + 1] : shots[q - 1].y / k;
          /* stand beside a ball, facing the pin, a club's length off */
          const besideX = (x, y) => { const dx = h.green.x - x, dy = h.green.y - y, dl = Math.hypot(dx, dy) || 1; return x - dy / dl * 0.62; };
          const besideY = (x, y) => { const dx = h.green.x - x, dy = h.green.y - y, dl = Math.hypot(dx, dy) || 1; return y + dx / dl * 0.62; };
          const hits = o.hits[kk * sz + m], walked = o.walked[kk * sz + m];
          if (e && e.m === m) {
            const j = e.j, ax = spotX(j), ay = spotY(j), bx = spotX(j + 1), by = spotY(j + 1);
            /* a shot: stand beside the ball facing it, the target to the left; swing; the ball leaves at impact */
            const sl = Math.hypot(bx - ax, by - ay) || 1, tx = (bx - ax) / sl, ty = (by - ay) / sl, sx = ax - ty * 0.62, sy = ay + tx * 0.62, HIT = 0.42;
            golfer(i * 4 + m, sx, sy, 0, shirt, 1, 2, ax, ay, Math.min(1, tt / (HIT / IMPACT)));
            const q = tt < HIT ? 0 : Math.min(1, (tt - HIT) / (0.92 - HIT));
            ball(lerp(ax, bx, q), lerp(ay, by, q), Math.sin(q * Math.PI) * Math.min(7, sl * 0.3));
            if (!snapNow) shotSeen(i * 4 + m, j, tt, HIT, q, ax, ay, bx, by, sl);
            continue;
          }
          if (e && e.m < 0 && e.who.includes(m)) {
            /* the group walks on together, each to their own ball */
            const x0 = spotX(walked), y0 = spotY(walked), x1 = spotX(hits), y1 = spotY(hits);
            if (carts) { const c = carts[m >> 1], sd = m & 1 ? 0.36 : -0.36, seatX = c.x + c.dy * sd, seatY = c.y - c.dx * sd;
              if (tt < 0.18) golfer(i * 4 + m, lerp(besideX(x0, y0), seatX, tt / 0.18), lerp(besideY(x0, y0), seatY, tt / 0.18), 0, shirt, 1, 1, NaN, NaN);
              else if (tt < 0.82) figure(seatX, seatY, RIDE, Math.atan2(c.dx, -c.dy), 3, 0, lastTime, lookA(shirt), i * 4 + m);
              else golfer(i * 4 + m, lerp(seatX, besideX(x1, y1), (tt - 0.82) / 0.18), lerp(seatY, besideY(x1, y1), (tt - 0.82) / 0.18), 0, shirt, 1, 1, NaN, NaN);
              ball(x1, y1, 0); continue; }
            golfer(i * 4 + m, lerp(besideX(x0, y0), besideX(x1, y1), tt), lerp(besideY(x0, y0), besideY(x1, y1), tt), 0, shirt, 1, 1, NaN, NaN);
            ball(x1, y1, 0);
            continue;
          }
          /* waiting: beside the ball they walked to (or on the tee), facing the pin; their own ball where it lies */
          const wx = spotX(walked), wy = spotY(walked);
          golfer(i * 4 + m, besideX(wx, wy), besideY(wx, wy), 0, shirt, 1, 0, h.green.x, h.green.y);
          if (hits > 0 || f > 0) ball(spotX(hits), spotY(hits), 0);
        }
        continue;
      }
      /* a second group waiting on the same tee stands behind the first, not on top of it; a group in the queue stands in a line */
      let wx = gx, wy = gy;
      if (g.st === 'teeWait') { const k = S.teeQ[g.ord] ? S.teeQ[g.ord].indexOf(g.id) : 0; if (k > 0) { wx += map.teeWait.dx * 1.25 * k; wy += map.teeWait.dy * 1.25 * k; } }
      const line = g.st === 'queue' || g.st === 'toQueue', sp = 1.05;
      /* with keys, the group drives between holes, and back to the shop when the round is done: the carts in line astern, two riders in each. Waiting on a tee, the carts stand by. */
      if (g.cart && (g.st === 'toTee' || g.st === 'toNext' || g.st === 'toSnack' || g.st === 'leave')) {
        let hd = GHEAD.get(g.id); if (!hd) { if (GHEAD.size > 160) GHEAD.clear(); GHEAD.set(g.id, hd = { dx: 0, dy: 1 }); }
        const mx = i < prevN ? g.x - prev[6 + i * 2] : 0, my = i < prevN ? g.y - prev[7 + i * 2] : 0, ml = Math.hypot(mx, my);
        if (ml > 0.002) { hd.dx += (mx / ml - hd.dx) * 0.3; hd.dy += (my / ml - hd.dy) * 0.3; const hl = Math.hypot(hd.dx, hd.dy) || 1; hd.dx /= hl; hd.dy /= hl; }
        for (let c = 0; c < (g.size > 2 ? 2 : 1); c++) { const cx = wx - hd.dx * 2.9 * c, cy = wy - hd.dy * 2.9 * c; gcart(cx, cy, hd.dx, hd.dy);
          for (let m = c * 2; m < Math.min(g.size, c * 2 + 2); m++) { const sd = m & 1 ? 0.36 : -0.36; figure(cx + hd.dy * sd, cy - hd.dx * sd, RIDE, Math.atan2(hd.dx, -hd.dy), 3, 0, lastTime, lookA(g.look + m), i * 4 + m); } }
      } else {
        if (g.cart && g.st === 'teeWait') for (let c = 0; c < (g.size > 2 ? 2 : 1); c++) gcart(wx - map.teeWait.dy * 2.6 - map.teeWait.dx * 2.9 * c, wy + map.teeWait.dx * 2.6 - map.teeWait.dy * 2.9 * c, -map.teeWait.dx, -map.teeWait.dy);
        for (let m = 0; m < g.size; m++) golfer(i * 4 + m, wx + (line ? 0 : OFF[m][0] * sp), wy + (line ? -0.85 * m : OFF[m][1] * sp), walking ? Math.abs(Math.sin(time * 10 + m * 1.7)) * 0.12 : 0, g.look + m, 1, walking ? 1 : 0, NaN, NaN);
      }
      /* the patience ring: it empties, and turns from green to red */
      let left = -1;
      if (g.st === 'queue') left = 1 - g.wc / S.fx.patCounter;
      else if (g.st === 'teeWait') left = g.hi === 0 ? 1 - g.wt / S.fx.patTee : 1 - g.wo / S.fx.patCourse;
      else if (g.st === 'keys') left = 1 - g.wk / cfg.economy.keysWaitS;
      else if (g.st === 'snack') left = 1 - g.ws / cfg.economy.snackWaitS;
      if (left >= 0) {
        col.copy(left > 0.5 ? cOk : left > 0.25 ? cWarn : cBadc);
        ring(wx, wy - (line ? 1.4 : 0), 1.9, col, 0.11); fill(wx, wy - (line ? 1.4 : 0), 1.85 * Math.max(0, left), col);
      }
    }
    /* those who only stand or sit there, last, so they never take a place from the others. A caddie looks about: down the path, at the shack, at a mate */
    for (const w of IDLE) { if (pxTarget && (!PPL.go || !pplSheet(pplId(lookA(w.look, w.over))).mesh)) continue;   /* (the crowd waits for its pictures: drawn the old way it is the heaviest thing on a grown course) */ const turn = w.roam ? Math.floor(time / (3.1 + w.i * 0.37) + w.i * 0.6) : 0, yaw = w.yaw + (w.roam ? [0.1, 0.8, -0.5, 0.4][(turn + w.i) % 4] : 0);
      figure(w.x, w.y, w.lift, yaw, w.sit ? 3 : 0, 0, time, lookA(w.look, w.over), 300 + w.i); }
    for (const m of [rings, fills, shadows, bodies, heads, balls, greens, tufts]) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
    figDone(W);
    if (pxTarget) { ringsX.count = nRing; fillsX.count = nFill; ringsX.visible = nRing > 0 && COVER.length > 0; fillsX.visible = nFill > 0 && COVER.length > 0; sils.geometry.instanceCount = nSil; sils.visible = nSil > 0 && !!silMat.uniforms.map.value; if (sils.visible) { silP.needsUpdate = silF.needsUpdate = silB.needsUpdate = true; silMat.uniforms.ink.value.set((club >> 16 & 255) / 255, (club >> 8 & 255) / 255, (club & 255) / 255); } }
    rings.count = nRing; fills.count = nFill; shadows.count = nShadow; bodies.count = nBody; heads.count = nBody; balls.count = nBall; gcarts.count = nGCart; gcarts.instanceMatrix.needsUpdate = true;


    /* the camera: soft follow, a little wider when driving */
    const over = opts && opts.overview, foc = opts && opts.focus;
    /* the Map looks down more steeply on a tall screen, so the land fills it and the badges have room */
    const asp0 = viewW / viewH, tilt = asp0 < 1 ? 1.05 : 0.85; { const to = over ? 1 : 0; mapK += (to - mapK) * (opts && opts.snap ? 1 : 0.14); if (Math.abs(to - mapK) < 0.004) mapK = to; const el = ELEV + (tilt - ELEV) * mapK; camOff.set(Math.cos(el) * SY, Math.sin(el), Math.cos(el) * CY); }
    const fitW = (map.bounds.x1 - map.bounds.x0) / 2 * 1.02, fitH = (map.bounds.y1 - map.bounds.y0) / 2 * 1.02;
    /* the land is turned on the screen: its width across is both sides' share, and its height is the ground seen at ELEV */
    const acr = fitW * CY + fitH * SY, tall = (fitW * SY + fitH * CY) * Math.sin(tilt) + 6;
    const fit = asp0 < 1 ? Math.max(acr / 0.88, tall * asp0 / 0.88) : Math.max(tall / 1.05, acr / (1.05 * asp0));
    const want = foc ? foc.zoom : over ? fit : p.mode === 'walk' ? 9.5 : 13;
    const snap = !!(opts && opts.snap);
    zoom += (want - zoom) * (snap ? 1 : over || foc || zoom > 30 ? 0.14 : 0.05);
    const lead = opts && opts.snap ? 1 : 0.1;
    const tx = foc ? foc.x : over ? (map.bounds.x0 + map.bounds.x1) / 2 : clampv(px + p.vx * 0.5 + UPX * 3, map.bounds.x0 + 8, map.bounds.x1 - 8), ty = foc ? foc.y : over ? (map.bounds.y0 + map.bounds.y1) / 2 : clampv(py + p.vy * 0.5 + UPY * 3, map.bounds.y0 + 8, map.bounds.y1 - 8);
    target.x += (tx - target.x) * (snap ? 1 : over || foc ? 0.14 : lead); target.z += (-ty - target.z) * (snap ? 1 : over || foc ? 0.14 : lead);
    target.y += (hAt(target.x, -target.z) - target.y) * (snap ? 1 : 0.1);
    const asp = viewW / viewH, halfH = asp < 1 ? zoom * 0.88 / asp : zoom * 1.05;
    cam.left = -halfH * asp; cam.right = halfH * asp; cam.top = halfH; cam.bottom = -halfH; cam.position.copy(target).addScaledVector(camOff, CAM_D); cam.lookAt(target); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    /* the camera moves a whole art pixel at a time, so the ground does not swim as it follows the player */
    if (pxTarget) { pxUnit = 2 * halfH / pxTarget.height; const me = cam.matrixWorld.elements, P = cam.position, a = P.x * me[0] + P.y * me[1] + P.z * me[2], b = P.x * me[4] + P.y * me[5] + P.z * me[6], da = Math.round(a / pxUnit) * pxUnit - a, db = Math.round(b / pxUnit) * pxUnit - b;
      P.x += me[0] * da + me[4] * db; P.y += me[1] * da + me[5] * db; P.z += me[2] * da + me[6] * db; cam.updateMatrixWorld(); }
    daylight(S); shadowFlags();
    /* the people are pictures, so the day's light is laid on them by hand: about what a pale surface facing the sun would take */
    if (pxTarget) { wsPZ.set(cam.projectionMatrix.elements[10], cam.projectionMatrix.elements[14]); pplScale.value = Math.min(1, wsArt.value * 1.04 / pxUnit); wsTap.value = pxUnit > wsArt.value * 1.25 ? Math.min(3, pxUnit / wsArt.value * 0.25) : 0; land.pull.value = pxUnit / Math.tan(ELEV) * 2 / (cam.far - cam.near); pplRes.set(pxTarget.width, pxTarget.height); { const k = sun.intensity * (0.25 + 0.55 * SUNV.y); pplLight.set((sun.color.r * k + amb.color.r * amb.intensity) / Math.PI, (sun.color.g * k + amb.color.g * amb.intensity) / Math.PI, (sun.color.b * k + amb.color.b * amb.intensity) / Math.PI); }
      waterLight.value.copy(pplLight);
      wsLight.set(Math.min(1.12, Math.pow(pplLight.x / WS_NOON[0], 0.4545)), Math.min(1.12, Math.pow(pplLight.y / WS_NOON[1], 0.4545)), Math.min(1.12, Math.pow(pplLight.z / WS_NOON[2], 0.4545)));
      for (const sh of PPL.sheets.values()) if (sh.mesh) { sh.mesh.geometry.instanceCount = sh.n; sh.mesh.visible = sh.n > 0; sh.pos.needsUpdate = sh.fr.needsUpdate = sh.bod.needsUpdate = true; } }
    bitsDraw(S, ctx, time, bitDt, snapNow, px, py, mx, my, moving);
    routeLines.visible = !!(opts && opts.route); if (mapOn) spread(); markHole(S, edit, time);
    if (pxTarget) { const RI = renderer.info.render; shadeGate.closed = false; cam.layers.set(0); renderer.setRenderTarget(pxTarget); renderer.render(scene, cam); pxCalls = RI.calls; pxTris = RI.triangles; renderer.setRenderTarget(null); renderer.render(postScene, postCam); pxCalls += RI.calls; pxTris += RI.triangles;
      /* the words and prices (layer 1), sharp, on top: no shadows to redraw, and nothing cleared */
      cam.layers.set(1); renderer.autoClear = false; renderer.shadowMap.autoUpdate = false; renderer.render(scene, cam); pxCalls += RI.calls; pxTris += RI.triangles; renderer.shadowMap.autoUpdate = true; renderer.autoClear = true; cam.layers.set(0); }
    else renderer.render(scene, cam);
  }
  const clampv = (v, a, b) => (v < a ? a : v > b ? b : v);

  /* stations() lives in the sim; the renderer is handed it so this file imports nothing from the game */
  let stationsOf = () => [], looksOf = () => ({}), netOf = () => null, crewOf = (S, ctx, out) => out;
  const CW = {}, CREW = {};   // where each hire's work is (the sim's), and where their figure is now (the picture's)
  let L0 = null;              // the looks at the last rebuild
  function resize(w, h, ratio) { viewW = w; viewH = h; dpr = ratio; renderer.setPixelRatio(ratio); renderer.setSize(w, h, false);
    if (PIXEL) { const PXS = w > 900 ? 2 : 1, tw = Math.max(8, Math.round(w / PXS)), th = Math.max(8, Math.round(h / PXS));   // an art pixel is one screen point on a phone (two or three of its own dots) and two on a desk: the size at which a person, drawn 43 pixels tall as Run The Tour draws them, stands a little larger than life beside a door
      if (!pxTarget || pxTarget.width !== tw || pxTarget.height !== th) { if (pxTarget) { pxTarget.depthTexture.dispose(); pxTarget.dispose(); }
        pxTarget = new THREE.WebGLRenderTarget(tw, th, { type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthTexture: new THREE.DepthTexture(tw, th) });
        postMat.uniforms.t.value = pxTarget.texture; postMat.uniforms.d.value = pxTarget.depthTexture; postMat.uniforms.px.value.set(1 / tw, 1 / th); postMat.uniforms.res.value.set(tw, th); } } }
  const ray = new THREE.Vector3(), dir = new THREE.Vector3();
  function pick(sx, sy, out) {
    ray.set(sx / viewW * 2 - 1, -(sy / viewH) * 2 + 1, -1).unproject(cam);   // orthographic: the ray starts at the pixel, and every ray runs the same way
    dir.copy(camOff).negate();
    let t = -ray.y / dir.y;
    out.x = ray.x + dir.x * t; out.y = -(ray.z + dir.z * t);
    for (let k = 0; k < 3; k++) { t = (hAt(out.x, out.y) - ray.y) / dir.y; out.x = ray.x + dir.x * t; out.y = -(ray.z + dir.z * t); }   // onto the hills
    return out;
  }
  function project(x, y, out, lift) {
    if (wsOver.value && lift !== undefined) { const k = x + ',' + y; let q = SPREAD.get(k); if (!q) SPREAD.set(k, q = { x, y, on: false }); if (q.on) { out.x = q.sx; out.y = q.sy; return out; } }   // on the Map: where its badge has room (spread)
    V.set(x, (lift === undefined ? 1.5 : lift) + hAt(x, y), -y).project(cam); out.x = (V.x + 1) / 2 * viewW; out.y = (1 - V.y) / 2 * viewH; return out; }
  let artStart = null;
  const artReady = new Promise(ok => { artStart = () => { artStart = null; loadArt().then(ok, () => ok(false)); }; });
  /* the course as it is drawn now, for the share card: drawn again and handed over in the same moment */
  function capture(S, ctx, sign) {
    /* early afternoon light, framed on the clubhouse and the first holes; the next frame is the game's own again.
       `sign` puts other words on the gate sign for the picture only ('' for the chapter's own name): a course name
       with a blocked word in it must not reach a shared picture (share.js signFor) */
    const z0 = zoom, t0 = target.clone(), swap = sign !== undefined;
    hourAt = 13.5;
    if (swap) { signName = sign; relabel(S, ctx); }
    try { draw(S, ctx, 1, 0, null, { snap: true, focus: { x: map.clubhouse.x + 10, y: map.clubhouse.y + 16, zoom: 30 } }); capturedSign = gateSign; }
    finally { hourAt = null; zoom = z0; target.copy(t0); if (swap) { signName = null; relabel(S, ctx); } }
    return canvas;
  }
  /* THE PICTURES BEFORE THE FIRST LOOK: the home screen asks for them as it shows (main.js). It shows once the first tick has run and
     the loading screen is up, so none of this is in the way of the start; asked any sooner, it waits for that (draw asks again at tick 3). */
  function preload() { if (!pxTarget || !lastS || lastS.tick < 1) return false; wsStart(); PPL.go = true;
    pplSheet(pplId(gearOf(lastS))); let k = 0; for (const role in cfg.economy.staff) { k++; if (lastS.staff[role]) pplSheet(pplId(lookA(lastS.crew && lastS.crew[role] ? lastS.crew[role].look : 900 + k, UNIFORM))); }
    for (let i = 0; i < lastS.groups.length && i < 3; i++) for (let m = 0; m < lastS.groups[i].size; m++) pplSheet(pplId(lookA(lastS.groups[i].look + m)));
    return true; }
  return { rebuild, relabel, capture, snapshot, draw, resize, pick, project, artReady, preload,
    fresh() { const a = anims.find(v => !v.done && v.t0 < 0); return a ? { x: a.x, y: a.y, r: a.r, top: a.top } : null; },
    /* the new pieces wait this long before they are built: the page shows the money going in first */
    hold(sec) { let n = 0; for (const a of anims) if (!a.done && !a.out && a.t0 < 0) { a.delay += sec; n++; } return n ? sec + BUILD_S : 0; },
    site(id) { return map.pads[id] && cfg.economy.pads[id].kind !== 'hole' ? Object.assign({ r: 4, top: 4 }, siteOf(id)) : null; },   // where a place going up will stand
    sparkle(x, y, r) { sparkle(x, y, r || 1.2, 0); },
    dust(x, y, r) { dust(x, y, r || 1.4); },
    party(x, y, n, up) { party(x, y, n || 24, up); },
    twinkle(x, y, r, n) { twinkle(x, y, r || 1.6, n || 12); },
    onSeen(fn) { tell = fn; },   // what the picture shows that the page wants to hear: 'hit', 'plop', 'snip', 'start', 'hammer', 'land', 'poof'
    setHelpers(st, lk, nt, cw) { stationsOf = st; looksOf = lk; if (nt) netOf = nt; if (cw) crewOf = cw; },
    signs: () => ({ gate: gateSign, captured: capturedSign }),
    /* a profile picture of somebody, by their number: a data URL, or '' where it cannot be drawn */
    portrait(seed, uniform, size, full, feel) { return portrait(seed | 0, !!uniform, size, !!full, feel | 0); },
    /* and of you, in what you are wearing now */
    selfie(S, size, full) { const A = gearOf(S); return portrait(0, false, size, !!full, 0, A); },
    turn: Math.round(YAW / (Math.PI / 8)),   // the stick's sixteen headings, turned to the screen (main.js)
    info() { const t = m => { let n = 0; if (m) m.traverse(o => { if (o.geometry) n += o.geometry.attributes.position.count / 3; }); return Math.round(n); }; return { pixel: !!pxTarget, bits: nBit, building: anims.filter(a => !a.done).length, gcarts: gcarts.count, calls: pxTarget ? pxCalls : renderer.info.render.calls, triangles: pxTarget ? pxTris : renderer.info.render.triangles, dpr, parts: { world: t(world), natural: t(natural), turf: t(turf), ground: land.ground.geometry.index.count / 3 } }; },
    lost(fn) { canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); fn(); }); } };
}
