/* Run The Pub: the people.
 *
 * Every person in the room (you, your staff, the patrons, the morning's visitor) is one posed rig whose
 * parts are drawn as instanced meshes: nine draw calls for the whole crowd, whatever they wear (`figure.js`).
 *
 * THE RIG: hips, a torso, a neck and head, upper and lower arms with hands, thighs, shins and shoes, a hairstyle and
 * a face. (WHY.md) */
import { U, HH, TH, FAMILIES, HATS, SOFT, TOPS, family, peopleMaterial, shapeAt, paintAt, faceCell, sleeveOf, warm } from './figure.js?v=16';

/* the people are drawn in code, so they are ready at once (snap.js asks before it draws a portrait) */
export const peopleReady = () => true;
/* MORE THINGS A BODY CAN DO, taught by cast.js when it arrives (`opts.pose`). `$` strikes one and eases in and out of it */
export const POSES = {};

const CREAM = 0xf2ede2, TAU = Math.PI * 2;
/* how many of a part a full room needs, for each person */
const PER = ['palA', 'palB', 'palC', 'palD', 'ins', 'feat', 'mood'], MANY = { limb: 8, hand: 2, shoe: 2, torso: 2, glasses: 2 };

/* ---------------------------------------------------------------- the wardrobe a crowd is dealt from */
const SKIN = [0xf2c9a1, 0xd9a47a, 0xa86f48, 0x7a4b2e, 0xf6d7b8, 0xe6b48c, 0xc48a5e, 0x8f5b3a, 0x5f3a26, 0xf0c4a8];
const HAIRC = [0x2b1d14, 0x5a3a22, 0xb88c48, 0x15120f, 0x8a4a2a, 0x87868a, 0x3d2a1c, 0xa8622e, 0xc8a062, 0x6e4a2e, 0xa8432a, 0xb4aea4, 0x2b1d14, 0x4a2e1c, 0x1c1512, 0x7a4a26, 0xb08a4a];
const DARKHAIR = [0x15120f, 0x241812, 0x1c1512, 0x3d2a1c, 0x87868a, 0x2b1d14, 0x4a2e1c];   // most of what grows over a deep skin
/* EYE COLOUR: browns are the most common, as they are, and every one is bright enough to read at a pixel's size */
const IRIS = [0x6b4423, 0x2f86d6, 0x3fa05a, 0x4a2c16, 0xb9862f, 0x6b4423, 0x7f9bb0, 0x5fb7e6, 0x4a2c16, 0x7a8f3a, 0x8a5a2a, 0x2f86d6];
/* a colour goes with the cloth: a suit is sober, a raincoat is yellow, a tee is anything */
const TEE = [0x3d6fb5, 0xc4483f, 0xd9992e, 0x6a55b0, 0x2f8f82, 0xc9678f, 0x5b8a3f, 0xe9e4d8, 0x30475e, 0xb5652e, 0x7a2f3c, 0x8fb0bd, 0x3a3d44, 0xd8c08a, 0x4f7f6a, 0xe08a6a];
const DARK = [0x2c3a55, 0x3a3f47, 0x5a2b38, 0x2f4a40, 0x6a5238, 0x46506a, 0x7a6a56, 0x4a3450], CHECKS = [0xb03a30, 0x2f6b4a, 0x35619a, 0xc98a2a, 0x7a4a8a, 0xa8552e, 0x4a7f8a], KNITS = [0x24365a, 0x8a3a2e, 0xd8c7a0, 0x3f6b4a, 0xb8862f, 0x6a4a6a, 0x9aa7ae, 0x2f7a78];
const LEATHER = [0x2a2422, 0x5a3622, 0x3a2a20, 0x7a4a2a], JEAN = [0x4a74ad, 0x35527f, 0x7a9cc0, 0x2c3a52], SLICKER = [0xf0b820, 0xe8a818, 0x2f5f8a, 0x4f7a3f, 0xd8502e, 0x2a3a4a], PUFFS = [0xc8452e, 0x2f6fa0, 0xe0a030, 0x2f3a4a, 0x4f8a5a, 0x8a4a8a, 0xd8d2c4], WOOL = [0x6a5a48, 0x2f3a4e, 0x8a7a66, 0x4a3a3a, 0x9a5a3a, 0x3f4f46];
const DRESS = [0xb03a4a, 0x2f7a78, 0x2c3a6a, 0xd08a2e, 0x6a3a6a, 0x3f7a4a, 0xc9678f, 0x26262a], LINEN = [0xe9e2d0, 0xa8c4d0, 0xd8b8a0, 0xb8c8a0, 0xf0ece0, 0x8aa0b8];
const CLOTH = { 1: LINEN.concat(CHECKS), 2: KNITS.concat(TEE), 4: LEATHER, 5: CHECKS, 7: KNITS, 8: DARK, 9: DRESS, 13: DARK, 21: KNITS, 23: JEAN, 24: SLICKER, 25: PUFFS, 26: WOOL, 28: LINEN.concat(CHECKS), 29: LINEN, 30: DARK.concat(PUFFS), 31: DRESS };
const PANTS = [0x2c3a55, 0x3a3a3a, 0x5b4a36, 0x1f2a44, 0x6a6a72, 0x8a7350, 0x4a5240, 0x5a3a34], DENIM = [0x3f68a8, 0x2f4f7f, 0x5a7fb5, 0x28344a], SHOEC = [0x2a2a2c, 0x3a2a1c, 0xe8e4dc, 0x5a1a1a, 0xc23b3b, 0x2f5fa8, 0x4f8a6a, 0xd8a030];
const TIES = [0xb23a3a, 0x2a4a8a, 0x1f6b3a, 0xc98a2a, 0x6a3a7a], WARM = [0xc0392b, 0xe0a030, 0x2f7a78, 0x6a4a8a, 0x3f6b4a, 0xe07a4a], HATC = [0x7a2f2c, 0x2f4a6a, 0x3f5f46, 0xc98a2a, 0x4a4a50, 0x8a5a3a, 0x5a4a6a, 0xd8cdb8];
const FRAMES = [0x1c1a1e, 0x5a3218, 0x1c1a1e, 0x8a2a2a, 0xb8923a];
/* the outfits, by number (`TOPS` in figure.js lists them). (WHY.md) */
const PATTERN = { plain: 0, collar: 1, check: 5, stripes: 3, hoodie: 2, jacket: 4, sweater: 7, dress: 9, polo: 10, vneck: 11, tank: 12, blazer: 13, argyle: 14, fairisle: 15, vest: 16, gingham: 17, cardigan: 18, raglan: 19, garden: 20,
  jersey: 6, suit: 8, roll: 21, dungarees: 22, denimjacket: 23, raincoat: 24, puffer: 25, longcoat: 26, henley: 27, gilet: 28, linen: 29, varsity: 30, wrap: 31 };
const LONG = new Set([2, 4, 5, 7, 8, 13, 14, 15, 16, 17, 18, 19, 21, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34]), SHORT = new Set([3, 6, 9, 10, 12, 20]), FOR_HER = new Set([9, 12, 31]);
const MIX = [0, 0, 1, 1, 2, 2, 3, 4, 4, 5, 5, 7, 7, 8, 9, 9, 10, 10, 11, 11, 12, 13, 13, 21, 21, 22, 23, 23, 27, 27, 28, 28, 29, 29, 30, 31, 31, 0, 11, 1], EVERYDAY = [0, 1, 2, 4, 5, 7, 10, 11, 21, 23, 27, 28, 29], WORK = [0, 1, 10, 11, 27, 29];
const KNIT = new Set([2, 7, 14, 15, 18, 21, 30, 33]), COLLARED = new Set([1, 5, 17, 29, 32, 28]), THICK = new Set([2, 4, 8, 13, 23, 24, 25, 26, 30, 34, 28, 22]);
/* the thirteen looks a crowd has always had, each with a few of its own kind */
const LIKE = [[0, 20, 0, 24], [1, 17, 1, 30], [2, 19, 29], [3, 13, 25, 23], [4, 16, 4, 18], [5, 14, 5], [6, 21, 6], [7, 22, 7], [8, 15, 8, 31], [9, 20, 9], [10, 10, 28], [11, 26], [12]];
const TIED = new Set([2, 4, 8, 15, 18, 19, 22, 16, 5, 10]);
/* a build: how wide the frame is, and how heavy (the shader's weight, 0 lean to 1 heavy) */
const BUILDS = { slim: [0.9, -0.3], medium: [1, 0.05], broad: [1.1, 0.3], heavy: [1.1, 1] };
const WEIGHTS = [-0.25, -0.1, 0, 0, 0.1, 0.2, 0.35, 0.5, 0.7, 0.9, 1, 0.05];
/* THE REGULARS, known across the room. (WHY.md) */
const KNOWN = {
  0x8a2b22: { hair: 20, top: 32, beard: 0, skin: 3, brow: 4 },                                                        // Earl: white beard, red flannel, braces
  0xb59ad6: { top: 33, frame: 0xd0a040, skin: 3, ear: 7, earC: 0xf4ead8, lips: 0xc05a6a, bottom: 3, tie: 0x8a6ac0, band: 0x8a6ac0 },     // Dot: a white bun, gold rims, pearls
  0x3a5a8a: { hair: 25, top: 28, under: 0xd0661e, hat: 0x23405e, beard: 3, roll: 1, brow: 2 },                          // Big Al: a trucker's cap, an orange gilet, a great beard
  0xe0604a: { hair: 27, top: 4, band: 0xe8304a, ear: 6, earC: 0xe0b040, lips: 0xc03a48, under: CREAM, eyes: 0 },          // Marisol: long waves and a red flower
  0x24476a: { hair: 26, top: 22, hat: 0xd8cdb8, under: 0xe8ae1c, legs: 0xe8ae1c, beard: 3, boots: 0x2a3a34, brow: 4 },    // Sully: yellow oilskins and a red beard
  0x4f7a3a: { beard: 6, whisk: 0xe8e4da, brow: 4, skin: 3, eyes: 1 },                                                  // Hank: bald, with a great white moustache
  0x2f8a8a: { specs: 5, frame: 0xd03a34, lips: 0xb8323e, under: 0xe0a83a, ear: 7, earC: 0xe0b040 },                      // Ruth: red glasses under a black bob
  0x6a3a6a: { hair: 28, top: 34, beard: 8, specs: 8, frame: 0xd0a040, lens: 0xb8506a },                               // Otis: a great grey afro, rose glasses, gold
};
/* AND THEY DRESS FOR THE SEASON (the owner, 2026-12-29). (WHY.md) */
const SEASONAL = {
  0x8a2b22: { summer: [0xc75a4c, 0x9a8460, { roll: 1 }], autumn: [0x9a2f25, 0x4a4036, { top: 28, under: 0x6a4a2c }], winter: [0x5e5044, 0x3a3a44, { top: 26, tie: 0xb8302a }] },
  0xb59ad6: { summer: [0xe2d0f2, 0xb9a4cc, { top: 1 }], autumn: [0x7c5a9e, 0x5a4438, { top: 21 }], winter: [0x8468a8, 0x4a3c58, { top: 26, tie: 0xf0e6d8 }] },
  0x3a5a8a: { summer: [0xd8701e, 0x6a86ae, { top: 0, bottom: 2 }], autumn: [0xcc621c, 0x3a3f47, { top: 5 }], winter: [0x2f3f5c, 0x2c3340, { top: 26, tie: 0xe0701e, roll: 0 }] },
  0xe0604a: { summer: [0xe8664e, 0x2f4f7f, { top: 9 }], autumn: [0x8f5836, 0x2c3a52, { under: 0xe0604a }], winter: [0xc4503e, 0x2c3a52, { top: 26, tie: 0xf2e2c4 }] },
  0x24476a: { summer: [0x24476a, 0xe8ae1c, { top: 3, under: 0xf2ede2 }], autumn: [0xe8ae1c, 0x2f3a44, { top: 24, tie: 0x24476a }], winter: [0x25395a, 0x3a3a3a, { top: 26, tie: 0xe8ae1c }] },
  0x4f7a3a: { summer: [0xb4cc98, 0xc4ae84, { top: 29, roll: 1 }], autumn: [0x4a6636, 0x5b4a36, { top: 7 }], winter: [0x3a5a34, 0x4a3e30, { top: 26, tie: 0xe0cfa4 }] },
  0x2f8a8a: { summer: [0x3fa8a4, 0x4a3a2a, { top: 31, under: 0xe0a83a }], autumn: [0xc48f2a, 0x24595c, { top: 21 }], winter: [0x256468, 0x3a2e24, { top: 26, tie: 0xe0a83a }] },
  0x6a3a6a: { summer: [0xb88cc4, 0xd6cab6, { top: 29, roll: 1 }], autumn: [0x3a2a30, 0x4a3450, { top: 4, under: 0x8e4a92 }], winter: [0x5e3264, 0x2a2430, { top: 26, tie: 0xe0b040 }] },
};
/* what a regular wears in a season: `wear` as CONFIG.regulars has it, changed. (WHY.md) */
const dressed = new Map();
export function seasonWear(wear, season) {
  const d = SEASONAL[wear.shirt] && SEASONAL[wear.shirt][season]; if (!d) return wear;
  const key = wear.shirt + season; if (!dressed.has(key)) dressed.set(key, { ...wear, shirt: d[0], pants: d[1], sleeves: 0, known: { ...KNOWN[wear.shirt], ...d[2] } });
  return dressed.get(key);
}
/* WHO WALKS INTO THE STORY. `CONFIG.story` gives each a shirt and trousers and no more, and they are found by those. */
const CALLERS = {
  0x8a2b22: { outfit: 5, hair: 0, hairColor: 0xc2c0ba, skin: 0xf2c9a1, face: 'beard', glasses: false, body: 'broad' },   // Earl, as he is on his stool
  0x7a2a22: { outfit: 29, hair: 20, skin: 0xf2c9a1, face: 'stache', glasses: false, body: 'broad' },                             // Uncle Ray. The opening gives his hair, young or old
  0x2f5a3a: { outfit: 1, hair: 3, capColor: 0x2f5a3a, hairColor: 0x5a3a22, skin: 0xe6b48c, face: 'stache', glasses: false, body: 'heavy' },   // Gus, the beer guy
  0x1c1c1c: { outfit: 13, bottom: 3, hair: 2, hairColor: 0x3a3438, skin: 0xe6b48c, face: 'clean', glasses: 'glasses', trim: 0xd8d2c4, body: 'medium' },   // Mrs. Petrakis
  0xe8e8e8: { outfit: 1, hair: 9, hairColor: 0x3d2a1c, skin: 0xc48a5e, face: 'clean', glasses: 'glassesRound', body: 'slim' },   // Inspector Hale
  0xe07a2a: { outfit: 30, trim: CREAM, hair: 6, hairColor: 0x241812, skin: 0xf0c4a8, face: 'clean', glasses: false, body: 'medium' },   // Cousin Tommy
  0x5a1a6a: { outfit: 34, hair: 20, hairColor: 0x15120f, skin: 0xe6b48c, face: 'clean', glasses: false, body: 'slim' },          // Vince
  0x2c4a6e: { outfit: 13, trim: CREAM, hair: 7, hairColor: 0x8a4a2a, skin: 0xf0c4a8, face: 'clean', glasses: 'glassesRound', body: 'medium' },   // June, the hiring agent
};
/* a colour, darker or lighter */
const shade = (hex, k) => { const r = Math.min(255, ((hex >> 16) & 255) * k) | 0, g = Math.min(255, ((hex >> 8) & 255) * k) | 0, b = Math.min(255, (hex & 255) * k) | 0; return (r << 16) | (g << 8) | b; };
const blend = (a, b, k) => { let o = 0; for (const s of [16, 8, 0]) o |= Math.round(((a >> s) & 255) * (1 - k) + ((b >> s) & 255) * k) << s; return o; };
const lum = (hex) => (((hex >> 16) & 255) * 0.3 + ((hex >> 8) & 255) * 0.59 + (hex & 255) * 0.11) / 255;

export function createPeople(THREE, scene, opt) {
  const { W, Zof, MAXF } = opt;
  let near = opt.near ? 1 : 0;   // the fine grids or the coarse ones (figure.js)
  if (!opt.near) warm(THREE);

  /* ---------------------------------------------------------------- the instanced parts, one mesh a family */
  const counts = new Map(), meshes = new Map();
  /* a family is made the first time someone wears any of it */
  const mesh = (name) => {
    const key = name + near; let x = meshes.get(key); if (x) return x;
    const q = family(THREE, name, near), n = MAXF * (MANY[name] || 1), geo = new THREE.BufferGeometry(), inst = (k, w) => geo.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(n * w), w).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('position', new THREE.BufferAttribute(q.id, 3)); geo.setIndex(new THREE.BufferAttribute(q.idx, 1));   // a point knows its number: the sheet says where it goes
    for (const k of ['palA', 'palB', 'palC', 'palD']) inst(k, 3); inst('ins', 4); if (q.F.face) { inst('feat', 4); inst('mood', 4); }
    x = new THREE.InstancedMesh(geo, peopleMaterial(THREE, q), n); x.count = 0; x.frustumCulled = false; x.name = 'people:' + name; x.userData.q = q; x.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    scene.add(x); meshes.set(key, x); counts.set(x, 0); return x;
  };
  /* THE SHADOW is thrown by one plain shape stood in for a head, a body and four limbs, never by the parts: nobody can tell
     on the floor. (WHY.md) */
  const cast = new THREE.InstancedMesh(new THREE.LatheGeometry([[0, -1], [0.92, -0.72], [0.92, 0.72], [0, 1]].map(([r, y]) => new THREE.Vector2(r, y)), 7), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }), MAXF * 10);
  cast.castShadow = true; cast.count = 0; cast.frustumCulled = false; scene.add(cast); counts.set(cast, 0);
  { let n = 0; cast.onBeforeRender = () => { n = cast.count; cast.count = 0; }; cast.onAfterRender = () => { cast.count = n; }; }
  const stand = (r, h, y) => new THREE.Matrix4().makeScale(r, h, r).setPosition(0, y, 0), CAST_HEAD = stand(0.27, 0.27, 0.24), CAST_BODY = stand(0.19, 0.3, 0.24), CAST_LIMB = stand(0.066, 0.15, -0.13), cm = new THREE.Matrix4();
  const shadow = (node, m) => { const i = counts.get(cast); if (i >= cast.instanceMatrix.count) return; cast.setMatrixAt(i, cm.multiplyMatrices(node.matrixWorld, m)); counts.set(cast, i + 1); };
  /* the bubbles that pop over a drunk head */
  const bubbles = new THREE.InstancedMesh(new THREE.SphereGeometry(0.06, 8, 6), new THREE.MeshBasicMaterial({ color: 0xfff1c8, transparent: true, opacity: 0.85, depthWrite: false }), MAXF * 4);
  bubbles.count = 0; bubbles.frustumCulled = false; scene.add(bubbles); counts.set(bubbles, 0);
  const bubN = new THREE.Object3D();
  /* a colour as the card wants it, worked out once */
  const lin = new Map(), col = new THREE.Color(), linear = (hex) => { let c = lin.get(hex); if (!c) { col.setHex(hex); c = [col.r, col.g, col.b]; if (lin.size > 4000) lin.clear(); lin.set(hex, c); } return c; };
  let fatNow = 0;   // the weight of the person being drawn
  /* draw one part at a joint: its shape, its painting, and the person's colours */
  let dry = null;   // `ahead`: what somebody is made of is said and not drawn
  function emit(name, node, shape, paint, a, b, c, d, more) {
    const m = mesh(name); if (dry) { dry(m.userData.q, shape, paint); return; }
    const i = counts.get(m); if (i >= m.instanceMatrix.count) return;
    m.userData.q.need(shape, paint); m.setMatrixAt(i, node.matrixWorld);
    const g = m.geometry.attributes, set = (at, hex) => { if (hex != null) { const q = linear(hex), o = i * 3, r = at.array; r[o] = q[0]; r[o + 1] = q[1]; r[o + 2] = q[2]; } };
    set(g.palA, a); set(g.palB, b); set(g.palC, c); set(g.palD, d);
    g.ins.setXYZW(i, fatNow, shape, paint, more ? more.red : 0); if (more) { g.feat.setXYZW(i, more.eyes, more.mouth, more.brow, more.skin); g.mood.setXYZW(i, more.lift, more.tilt, more.gx, more.gy); }
    counts.set(m, i + 1);
  }

  /* ---------------------------------------------------------------- the skeleton, reused for everyone */
  const O = () => new THREE.Object3D();
  const root = O(), hips = O(), pelvisN = O(), spine = O(), chest = O(), neck = O(), head = O();
  const side = (s) => ({ sh: O(), up: O(), el: O(), palm: O(), hand: O(), hip: O(), thigh: O(), knee: O(), shin: O(), ankle: O(), shoe: O(), s });
  const L = side(-1), Rt = side(1);
  root.add(hips); hips.add(pelvisN, spine); spine.add(chest); chest.add(neck); neck.add(head);
  for (const S of [L, Rt]) {
    chest.add(S.sh); S.sh.add(S.up); S.up.add(S.el); S.el.add(S.palm, S.hand);
    hips.add(S.hip); S.hip.add(S.thigh); S.thigh.add(S.knee); S.knee.add(S.shin); S.shin.add(S.ankle); S.ankle.add(S.shoe);
  }
  const HIP_Y = 0.64, THIGH = 13 * U, SHIN = 12 * U, UPPER = 10 * U, FORE = 9 * U;
  spine.position.y = U; neck.position.y = (TH + 1) * U;
  for (const S of [L, Rt]) {
    S.sh.position.set(S.s * 10 * U, 20.2 * U, 0); S.el.position.y = -UPPER; S.hand.position.y = -FORE - 3 * U;
    S.hip.position.set(S.s * 4.5 * U, -0.02, 0); S.knee.position.y = -THIGH; S.ankle.position.y = -SHIN;
  }
  const rest = () => {
    hips.position.set(0, HIP_Y, 0); hips.rotation.set(0, 0, 0); spine.rotation.set(0, 0, 0); chest.rotation.set(0, 0, 0); chest.scale.set(1, 1, 1);
    neck.rotation.set(0, 0, 0); head.rotation.set(0, 0, 0);
    for (const S of [L, Rt]) { S.sh.rotation.set(0, 0, S.s * 0.08); S.up.rotation.set(0, 0, 0); S.el.rotation.set(0, 0, 0); S.palm.rotation.set(0, 0, 0); S.hip.rotation.set(0, 0, 0); S.thigh.rotation.set(0, 0, 0); S.knee.rotation.set(0, 0, 0); S.ankle.rotation.set(0, 0, 0); }
  };

  /* ---------------------------------------------------------------- per person: where they are shown, and their stride */
  const mem = new Map();
  let frame = 0; const face = {};
  const ease = (k) => k * k * (3 - 2 * k), rig = { root, hips, spine, chest, neck, head, L, Rt, reach };
  const handW = new THREE.Vector3(), handLW = new THREE.Vector3(), headW = new THREE.Vector3();
  /* A HAND TO A SPOT. (WHY.md) */
  const rv = new THREE.Vector3(), r1 = new THREE.Vector3(), r2 = new THREE.Vector3(), r3 = new THREE.Vector3(), mE = new THREE.Matrix4(), mF = new THREE.Matrix4(), qa = new THREE.Quaternion();
  function reach(S, from, x, y, z, k) {
    if (k <= 0) return;
    S.sh.rotation.z *= 1 - k; root.updateMatrixWorld(true);
    S.sh.worldToLocal(from.localToWorld(rv.set(x * U, y * U, z * U)));
    const a = UPPER, b = FORE + 3 * U, d = Math.max(a * 0.5, Math.min((a + b) * 0.995, rv.length())), bend = Math.PI - Math.acos(Math.max(-1, Math.min(1, (a * a + b * b - d * d) / (2 * a * b))));
    /* the arm as it is, a line to the hand and the elbow's side of it, turned onto the line it should be on */
    const basis = (m, along, side) => { r1.copy(along).normalize(); r2.copy(side).addScaledVector(r1, -side.dot(r1)).normalize(); r3.crossVectors(r1, r2); m.makeBasis(r1, r2, r3); };
    const to = rv.clone(); basis(mE, handLW.set(0, -a - b * Math.cos(bend), b * Math.sin(bend)), headW.set(0, -1, 0)); basis(mF, to, headW.set(S.s * 0.55, -1, -0.15));
    qa.setFromRotationMatrix(mF.multiply(mE.transpose())); S.up.quaternion.slerp(qa, k); S.el.rotation.set(S.el.rotation.x * (1 - k) - bend * k, S.el.rotation.y * (1 - k), S.el.rotation.z * (1 - k));
  }

  /* mode: 'stand' | 'walk' | 'sit' | 'head-down' | 'pour' | 'carry' | 'cheer'. opts: lift, shirt, pants,
     apron, tray (how many in hand), sip (seated with a drink: lift it now and then), talk, wave (a hand up to order), size (a kid is smaller) */
  function put(key, x, y, yaw, mode, t, sway, look, opts, dt) {
    if (opts.pants != null && opts.outfit == null && opts.pattern == null && !opts.size && CALLERS[opts.shirt]) opts = { ...opts, ...CALLERS[opts.shirt] };
    let s = mem.get(key);
    if (!s) { s = { x, y, yaw, phi: 0, speed: 0, moving: 0 }; mem.set(key, s); }
    const k = Math.min(1, dt * 14), ox = s.x, oy = s.y;
    s.x += (x - s.x) * k; s.y += (y - s.y) * k;
    let dy = yaw - s.yaw; while (dy > Math.PI) dy -= TAU; while (dy < -Math.PI) dy += TAU; s.yaw += dy * Math.min(1, dt * 10);
    s.used = frame;
    /* THE STRIDE: by distance walked, so the feet keep to the floor; walking blends in and out */
    const moved = Math.sqrt((s.x - ox) * (s.x - ox) + (s.y - oy) * (s.y - oy));
    s.speed += (moved / Math.max(dt, 0.001) - s.speed) * Math.min(1, dt * 8);
    const seated = mode === 'sit' || mode === 'head-down' || mode === 'cheer';
    const wantMove = !seated && (mode === 'walk' || s.speed > 0.35) ? 1 : 0;
    s.moving += (wantMove - s.moving) * Math.min(1, dt * 8);
    s.phi += moved / 0.62 * Math.PI;
    const w = s.moving, phi = s.phi;

    /* WHO THEY ARE: build, height, hair, clothes, from their look. (WHY.md) */
    const h2 = Math.imul(look ^ (look >>> 15), 0x2c1b3c6d) >>> 0, h3 = Math.imul(h2 ^ (h2 >>> 12), 0x297a2d39) >>> 0;
    const bit = (sh, n) => ((look >>> sh) & 0xffff) % n, more = (sh, n) => ((h2 >>> sh) & 0xffff) % n, also = (sh, n) => ((h3 >>> sh) & 0xffff) % n;
    const K = opts.known || opts.outfit != null && opts.shirt != null && opts.hairColor != null && KNOWN[opts.shirt] || null;
    const B = BUILDS[opts.body], build = B ? B[0] : 0.92 + bit(13, 5) * 0.045, tall = 0.95 + bit(17, 5) * 0.025;
    /* WEIGHT: lean to heavy, apart from how wide the frame is */
    const fat = B ? B[1] : WEIGHTS[bit(23, WEIGHTS.length)];
    const kin = LIKE[opts.outfit === 9 && opts.hair == null ? [1, 2, 7, 8][also(6, 4)] : also(6, 13)], born = kin[more(3, kin.length)];
    let hairStyle = K && K.hair != null ? K.hair : opts.hair != null ? opts.hair : born;
    const whiskers = opts.face != null ? opts.face : SOFT.has(opts.hair != null ? opts.hair : born) ? 'clean' : ['beard', 'stache', 'clean', 'clean', 'clean', 'beard', 'clean'][bit(15, 7)];
    /* a softer look: lashes, a finer brow, a narrower frame, and the only ones a dress or a skirt is dealt to */
    const femme = !!(K && K.her) || SOFT.has(hairStyle) && whiskers === 'clean', cut = femme ? 1 : 0;
    /* a hat for the weather goes on over the hair they have */
    if (opts.hat != null) hairStyle = femme ? 31 : opts.hat;
    const bald = opts.bald || hairStyle === 12, hat = HATS.has(hairStyle);
    const skin = opts.skin != null ? opts.skin : SKIN[also(3, SKIN.length)], deep = lum(skin) < 0.5, hairC = opts.hairColor != null ? opts.hairColor : deep && more(1, 8) ? DARKHAIR[more(2, DARKHAIR.length)] : HAIRC[more(1, HAIRC.length)], grey = lum(hairC) > 0.45 && Math.abs(((hairC >> 16) & 255) - (hairC & 255)) < 40;
    let outfit = K && K.top != null ? K.top : opts.outfit != null ? opts.outfit : opts.pattern != null ? (PATTERN[opts.pattern] || 0) : opts.apron ? WORK[bit(5, WORK.length)] : MIX[bit(5, MIX.length)];
    if (FOR_HER.has(outfit) && !femme && opts.outfit == null && opts.pattern == null) outfit = EVERYDAY[bit(7, EVERYDAY.length)];
    const cloth = CLOTH[outfit] || TEE, shirt = opts.shirt != null ? opts.shirt : cloth[more(9, cloth.length)], pants = opts.pants != null ? opts.pants : PANTS[bit(3, PANTS.length)];
    const shortSleeves = SHORT.has(outfit) ? true : LONG.has(outfit) ? false : opts.sleeves != null ? !opts.sleeves : bit(27, 3) !== 0;
    /* 0 trousers, 1 jeans with a turn-up, 2 shorts, 3 a skirt */
    const bottom = outfit === 9 || outfit === 31 ? 3 : outfit === 22 ? 0 : K && K.bottom != null ? K.bottom : opts.bottom != null ? opts.bottom : (opts.pants != null || outfit === 8 || outfit === 13) ? 0 : femme ? [0, 1, 2, 3, 3, 1][bit(9, 6)] : [0, 0, 1, 1, 2, 0][bit(9, 6)];
    /* the face: brows, whiskers, glasses, what the skin wears, what hangs from an ear */
    const eyeShape = K && K.eyes != null ? K.eyes : also(2, 4), brow = K && K.brow != null ? K.brow : femme ? (also(5, 3) ? 1 : 0) : [0, 2, 3, 0, grey ? 4 : 0][also(5, 5)];
    const beard = K && K.beard != null ? K.beard : opts.beard != null ? opts.beard : whiskers === 'beard' ? (opts.face != null ? 0 : [0, 1, 1, 2, 3, 7, 0][also(7, 7)]) : whiskers === 'stache' ? (opts.face != null ? 4 : [4, 4, 5, 6, 8][also(7, 5)]) : -1;
    const asked = opts.glasses, specs = K && K.specs != null ? K.specs : opts.specs != null ? opts.specs : asked != null ? (asked ? { glassesRound: 1, shades: 2 }[asked] || 0 : -1) : bit(11, 6) === 0 ? [0, 1, 0, 2, 5, 1, 4, 3][also(9, 8)] : -1;
    const paintedLips = K ? K.lips : femme && opts.face == null && also(11, 3) === 0 ? [0xb8404a, 0xc05a6a, 0x9a3a4a][also(13, 3)] : null;
    const skinTile = K && K.skin != null ? K.skin : opts.face != null ? 1 : grey && also(12, 3) ? (femme || beard >= 0 ? 3 : 7) : paintedLips ? 6 : bit(3, 7) === 0 ? 2 : !femme && beard < 0 && also(14, 3) === 0 ? 4 : also(15, 9) === 0 ? 5 : 1;
    const ear = K ? (K.ear != null ? K.ear : -1) : opts.face == null && femme && TIED.has(hairStyle) && also(16, 3) ? 6 + also(4, 2) : -1;

    rest();
    root.position.set(W(s.x), opts.lift || 0, Zof(s.y)); root.rotation.set(0, s.yaw, 0); root.scale.set(build, tall, Math.min(build, 1.05));
    if (opts.size) root.scale.multiplyScalar(opts.size);   // a kid, in the opening
    head.scale.set(1 / build, 1 / tall, 1 / Math.min(build, 1.05));   // the build and height are the body's: every head is the same size
    fatNow = fat; for (const S of [L, Rt]) S.sh.position.x = S.s * (cut ? 8.7 : 9.8) * U;
    const sn = Math.sin(phi), cs = Math.cos(phi);

    /* LEGS */
    if (seated) {
      hips.position.y = 0.86; hips.position.z = -0.04;
      for (const S of [L, Rt]) { S.thigh.rotation.x = -1.42; S.knee.rotation.x = 1.32 + S.s * 0.06; S.ankle.rotation.x = 0.1; S.hip.rotation.y = S.s * 0.08; }
    } else {
      /* standing: a little weight shift; walking: thighs swing, knees bend on the swing, a heel lifts */
      /* the weight goes to one leg and rests there a while: that hip rises, the other knee gives, the feet stay put */
      const lean = Math.max(-1, Math.min(1, Math.sin(t * 0.42 + look) * 2.4)), shift = lean * 0.03 * (1 - w);
      hips.position.x = shift; hips.rotation.z = shift * 1.6; spine.rotation.z = -shift * 2.2;
      for (const S of [L, Rt]) {
        const ph = S.s < 0 ? phi : phi + Math.PI, a = Math.sin(ph), fwd = Math.cos(ph);
        const give = Math.max(0, -S.s * lean) * (1 - w);
        S.hip.rotation.z = -shift * 3.1 + S.s * 0.035 * (1 - w); S.thigh.rotation.x = -a * 0.48 * w - give * 0.12;
        S.knee.rotation.x = (0.08 + 0.75 * Math.max(0, fwd) * Math.max(0, fwd)) * w + 0.03 * (1 - w) + give * 0.2;
        S.ankle.rotation.x = (-a * 0.25 - Math.max(0, fwd) * 0.2) * w;
      }
      hips.position.y = HIP_Y - (0.035 - Math.abs(cs) * 0.045) * w;
      hips.rotation.y = sn * 0.12 * w;
      spine.rotation.y = -sn * 0.18 * w; spine.rotation.x = 0.06 * w;
    }
    /* breathing, and the head looking about now and then */
    const breath = Math.sin(t * 1.8 + look); chest.scale.set(1 + breath * 0.004, 1 + breath * 0.011, 1 + breath * 0.012);
    head.rotation.y = (Math.sin(t * 0.37 + look * 0.01) * 0.35 + Math.sin(t * 0.91 + look) * 0.1) * (1 - w * 0.7);
    head.rotation.x = Math.sin(t * 0.53 + look) * 0.06 - 0.04;

    /* ARMS: swing with the walk, or hang relaxed, unless the hands are busy */
    for (const S of [L, Rt]) {
      const ph = S.s < 0 ? phi + Math.PI : phi;
      S.up.rotation.x = -Math.sin(ph) * 0.42 * w + 0.03; S.el.rotation.x = -0.18 - Math.max(0, -Math.sin(ph)) * 0.35 * w;
      S.sh.rotation.z = S.s * (0.1 + Math.max(0, fat) * 0.1 + 0.02 * Math.sin(t * 1.8 + look));   // a bigger body holds its arms a little wider
    }
    /* DRUNK, and it shows (the owner, 2026-12-04: "I also want the characters to get visibly drunk"). (WHY.md) */
    const drunk = Math.max(0, Math.min(1, opts.drunk || 0));
    let hic = 0;
    if (drunk >= 0.4) {
      const c = (t * (0.32 + drunk * 0.22) + (look % 53) / 53) % 1;
      if (c < 0.07) hic = Math.sin(c / 0.07 * Math.PI);
      hips.position.y += hic * 0.035; chest.scale.y += hic * 0.06; neck.rotation.x -= hic * 0.22;
      spine.rotation.x += Math.sin(t * 0.8 + look) * 0.1 * drunk;
      for (const S of [L, Rt]) S.sh.rotation.z += S.s * 0.1 * drunk;
    }
    let sipping = false, sipE = 0, toastE = 0, tip = 0;   // how far the glass is to the mouth, or held up to you, and how far it is tipped
    if (seated) {
      /* elbows on the bar */
      for (const S of [L, Rt]) { S.up.rotation.x = -0.55; S.up.rotation.z = -S.s * 0.15; S.el.rotation.x = -1.05; S.el.rotation.y = -S.s * 0.25; }
      spine.rotation.x = 0.12;
    }
    /* down in a sofa: the seat takes them in, they lean back, knees up, a hand along the arm of it */
    if (opts.sunk && seated) { hips.position.y -= 0.03; spine.rotation.x = -0.2; neck.rotation.x += 0.14; for (const S of [L, Rt]) { S.thigh.rotation.x = -1.5; S.knee.rotation.x = 1.42; S.up.rotation.x = -0.3; S.el.rotation.x = -0.75; S.sh.rotation.z += S.s * 0.16; } }
    if (mode === 'pour') { Rt.up.rotation.x = -1.25; Rt.el.rotation.x = -0.5; L.up.rotation.x = -0.5; L.el.rotation.x = -1.1; }
    else if (mode === 'carry' || (opts.tray || 0) > 0) {
      /* a tray (or a glass) held out on the right forearm; two hands for a full tray */
      Rt.up.rotation.x = -0.35; Rt.el.rotation.x = -1.25; Rt.up.rotation.z = 0.12;
      if ((opts.tray || 0) > 1) { L.up.rotation.x = -0.35; L.el.rotation.x = -1.25; L.up.rotation.z = -0.12; }
    }
    if (mode === 'cheer') { Rt.up.rotation.x = -2.8; Rt.up.rotation.z = 0.2; Rt.el.rotation.x = -0.25; spine.rotation.x = -0.05; }
    if (mode === 'head-down') { spine.rotation.x = 0.75; neck.rotation.x = 0.35; for (const S of [L, Rt]) { S.up.rotation.x = -1.55; S.el.rotation.x = -0.9; S.el.rotation.y = -S.s * 0.6; } }
    if (opts.sip && mode === 'sit') {
      /* a sip every so often: up to the mouth, tipped, held a moment, and back down */
      const c = (t * 0.22 + (look & 1023) / 1023) % 1;
      if (c < 0.2) { const k = c / 0.2; sipE = ease(Math.min(1, Math.min(k, 1 - k) / 0.34)); tip = ease(Math.max(0, Math.min(1, Math.min(k - 0.26, 0.74 - k) / 0.12))); head.rotation.x = head.rotation.x * (1 - sipE) - tip * 0.2; head.rotation.y *= 1 - sipE; sipping = sipE > 0.3; }
    }
    if (opts.wave) {
      /* ready to order: a hand up, waving you over */
      const k = Math.sin(t * 5 + look);
      Rt.up.rotation.x = -2.5; Rt.up.rotation.z = 0.35 + k * 0.18; Rt.el.rotation.x = -0.35; Rt.el.rotation.z = k * 0.25; head.rotation.y = 0;
    }
    /* GUESTS SETTLE IN (the owner, 2026-12-13: a cozy game; "guests settle in" from the cozy plan). (WHY.md) */
    if (opts.peer && !seated) head.rotation.y = Math.sin(t * 2.3 + look) * 0.75;
    if (opts.settle > 0 && seated) {
      /* down onto the seat with a bounce, and a shuffle to get comfortable */
      const e = opts.settle, b = Math.sin(e * Math.PI * 2.5) * (1 - e);
      hips.position.y += (1 - e) * 0.1 + b * 0.05; hips.position.x += b * 0.045; spine.rotation.z += b * 0.1; spine.rotation.x += (1 - e) * 0.12;
    }
    if (seated && mode === 'sit' && !opts.wave) {
      if (opts.tap) { const k = Math.max(0, Math.sin(t * 9 + look)); Rt.el.rotation.x += k * 0.16; head.rotation.y = head.rotation.y * 0.4 + (opts.gaze || 0) * 0.6; }
      if (opts.lean > 0) { spine.rotation.x += opts.lean * 0.2; neck.rotation.x -= opts.lean * 0.12; head.rotation.y = (opts.gaze || 0); L.up.rotation.x -= opts.lean * 0.15; }
      if (opts.chat != null && !opts.tap && !(opts.lean > 0)) {
        /* turned to whoever sits beside them, and now and then they both laugh */
        head.rotation.y = opts.chat * 0.8 + Math.sin(t * 0.6 + look) * 0.12; spine.rotation.y += opts.chat * 0.18;
        if (opts.laugh > 0) { const j = Math.sin(t * 17) * opts.laugh; neck.rotation.x -= opts.laugh * 0.28; chest.scale.y += j * 0.035; hips.position.y += Math.abs(j) * 0.012; for (const S of [L, Rt]) S.sh.rotation.z += S.s * Math.abs(j) * 0.06; }
      }
      if (opts.toast > 0) {
        /* the glass comes up to you: thanks */
        const e = Math.sin(Math.min(1, opts.toast) * Math.PI);
        toastE = ease(Math.min(1, e * 1.3)); head.rotation.y = (opts.gaze || 0) * e + head.rotation.y * (1 - e); sipping = e > 0.25;
      }
    }
    /* hands held out to the fire on a cold night */
    if (opts.warm > 0 && mode === 'sit') { const e = opts.warm; spine.rotation.y += opts.fire * 0.35 * e; head.rotation.y += (opts.fire * 0.7 - head.rotation.y) * e; for (const S of [L, Rt]) { S.up.rotation.x += (-1.05 - S.up.rotation.x) * e; S.el.rotation.x += (-0.42 + Math.sin(t * 5 + S.s) * 0.05 - S.el.rotation.x) * e; } }
    if (opts.bye > 0 && !seated) {
      /* a wave on the way out, with a look back at you */
      const e = Math.sin(Math.min(1, opts.bye) * Math.PI), k = Math.sin(t * 7 + look);
      L.up.rotation.x = L.up.rotation.x * (1 - e) - 2.4 * e; L.up.rotation.z = -(0.3 + k * 0.2) * e; L.el.rotation.x = L.el.rotation.x * (1 - e) - 0.4 * e; L.el.rotation.z = -k * 0.25 * e;
      head.rotation.y = head.rotation.y * (1 - e) + (opts.gaze || 0) * e;
    }
    if (opts.talk) { head.rotation.y = 0; head.rotation.x = Math.sin(t * 6) * 0.04; L.el.rotation.x = -0.6 - Math.max(0, Math.sin(t * 2.3)) * 0.5; }

    /* DRUNK: the body sways and the head wobbles a beat behind */
    if (sway) { spine.rotation.z = Math.sin(t * 2.1 + look) * sway; head.rotation.z = Math.sin(t * 1.7 + look) * sway * 1.6; if (!seated) hips.position.x += Math.sin(t * 1.3 + look) * sway * 0.4; }
    /* THE FACE: a blink now and then, and a look for what they are doing. Eyes: 0 open, 1 heavy, 2 shut, 3 happy. */
    const bt = (t * 0.27 + (look % 89) / 89) % 1;
    let eyes = bt < 0.03 ? 2 : 0, mouth = also(18, 3) || paintedLips != null ? 0 : 4, lift = 0, tilt = 0;
    if (mode === 'cheer') { eyes = 3; mouth = 1; lift = 1; }
    else if (mode === 'head-down') { eyes = 2; mouth = 3; lift = -0.6; }
    else if (opts.wave) { mouth = 1; lift = 0.8; }
    else if (opts.talk) { mouth = Math.sin(t * 7) > 0 ? 2 : 0; lift = Math.sin(t * 1.7) > 0.4 ? 0.7 : 0; }
    else if (opts.toast > 0.15 && opts.toast < 0.85) { eyes = 3; mouth = 1; lift = 1; }
    else if (opts.laugh > 0.2) { eyes = 3; mouth = 2; lift = 1; }
    else if (opts.bye > 0.2 && opts.bye < 0.9) { mouth = 1; lift = 1; }
    else if (opts.lean > 0.3) { mouth = opts.lean > 0.7 ? 3 : mouth; tilt = -0.26 * opts.lean; lift = 0.2; }   // worried: they would like somebody to come
    else if (sipping) { mouth = 5; if (tip > 0.6) eyes = 2; }
    if (drunk > 0.15 && mode !== 'head-down') {
      if (eyes === 0 && drunk >= 0.45) eyes = 1;   // heavy lids
      mouth = hic > 0.3 ? 2 : sipping ? 5 : drunk >= 0.45 ? 1 : mouth;
      if (drunk >= 0.8) { const k = Math.sin(t * 1.3 + look); lift = k > 0 ? 1 : 0; tilt = k * 0.16; }   // one thing is always very interesting, or very sad
      head.rotation.z += Math.sin(t * 1.1 + look) * 0.22 * drunk;
    }
    /* THE EYES GO FIRST: they look at a thing a moment before the head comes round, and hold. A drunk's wander. */
    let gx, gy; { const T = t * 0.55 + (look % 61) / 61, n = Math.floor(T), h = Math.sin(n * 12.9898 + (look % 97)) * 43758.5453, r = h - Math.floor(h); gx = (r - 0.5) * 1.1; gy = r > 0.8 ? -0.35 : r < 0.12 ? 0.3 : 0; }
    if (opts.gaze != null && (opts.lean > 0.3 || opts.toast > 0 || opts.bye > 0)) { gx = 0; gy = 0; } else if (opts.chat != null && seated) gx = opts.chat * 0.5; else if (opts.wave || opts.talk) { gx = 0; gy = 0; }
    if (drunk >= 0.45) { gx = Math.sin(t * 0.9 + look) * 0.7; gy = Math.sin(t * 0.6 + look * 2) * 0.35; }
    if (sipping) gy = -0.5;
    if (sipE > 0) { spine.rotation.x += sipE * 0.03; reach(Rt, head, 0.6, -0.4 - tip * 0.4, 15.6 + tip * 0.6, sipE); }
    if (toastE > 0) reach(Rt, chest, 5, 27.5, 16, toastE);
    /* what the hands are doing: 0 at rest, 1 round a glass, 2 open. A tray lies on an open palm. */
    let trays = opts.tray || 0, holdR = sipping || toastE > 0.25 || trays === 1 || mode === 'pour' ? 1 : opts.wave ? 2 : trays > 1 ? 2 : 0, holdL = opts.bye > 0.2 && !seated ? 2 : trays > 1 ? 2 : mode === 'pour' ? 1 : 0;
    if (trays > 1) for (const S of [L, Rt]) S.palm.rotation.y = S.s * 1.35;
    /* somebody who plays, or who listens (acts.js): it has the last word on the pose, and may give a face */
    { const act = opts.act || (opts.pose || s.pose) && POSES.$, f = act && act(rig, t, opts, s); if (f) { if (f.lift != null) { if (eyes !== 2) eyes = f.eyes; mouth = f.mouth; lift = f.lift; } if (f.hold) holdR = holdL = f.hold; if (f.holdR != null) holdR = f.holdR; if (f.holdL) holdL = f.holdL; } }
    root.updateMatrixWorld(true);

    /* DRAW: every part into its family's mesh, in this person's colours */
    const light = lum(shirt) > 0.62, legs = outfit === 22 ? (K && K.legs) || opts.trim || JEAN[more(5, JEAN.length)] : bottom === 1 && opts.pants == null ? DENIM[bit(2, DENIM.length)] : pants, one = outfit === 9 || outfit === 31;
    /* what is under a jacket, the second stripe, the lining: the top's second colour, and its third */
    const inner = [CREAM, 0x2f3238, 0xb9b4aa, 0xd0a848, 0x8a3a34, 0x5a7a8a], under = K && K.under != null ? K.under : opts.trim != null ? opts.trim : outfit === 3 ? (light ? shade(shirt, 0.55) : CREAM) : outfit === 4 || outfit === 13 || outfit === 23 ? inner[more(7, 6)] : outfit === 7 ? CREAM : outfit === 6 ? (light ? shade(shirt, 0.5) : 0xf2c94c) : outfit === 22 ? legs : outfit === 28 ? PUFFS[more(7, PUFFS.length)] : outfit === 30 ? shade(shirt, 0.5) : outfit === 31 ? shade(shirt, 0.6) : shade(shirt, light ? 0.8 : 1.25);
    const third = K && K.tie != null ? K.tie : opts.tie != null ? opts.tie : outfit === 8 ? TIES[more(7, TIES.length)] : outfit === 26 ? WARM[more(7, WARM.length)] : outfit === 24 ? shade(shirt, 0.6) : WARM[more(11, WARM.length)];
    const thick = THICK.has(outfit) || bottom === 3;
    emit('torso', chest, shapeAt.torso(outfit, cut, seated), outfit, shirt, under, skin, third);
    if (opts.apron) emit('torso', chest, shapeAt.apron(cut, opts.body != null || more(13, 2), thick), paintAt.apron, typeof opts.apronColor === 'string' ? parseInt(opts.apronColor.slice(1), 16) : opts.apronColor != null ? opts.apronColor : 0x26262a);
    emit('hips', pelvisN, (bottom === 3 ? (one ? (seated ? 4 : 3) : seated ? 2 : 1) : 0) * 2 + cut, bottom, one ? shirt : legs);
    /* the head and the whole face are one part. It goes red with the drink. */
    face.red = drunk > 0.15 ? drunk : 0; face.eyes = faceCell.eyes(eyeShape, femme, eyes); face.mouth = faceCell.mouth(mouth, paintedLips != null); face.brow = faceCell.brow(brow); face.skin = faceCell.skin(skinTile);
    face.lift = lift * 0.85; face.tilt = tilt; face.gx = gx; face.gy = gy;
    const fatWas = fatNow; fatNow = Math.max(0, fat);
    emit('head', head, (femme ? (also(6, 2) ? 1 : 0) : also(6, 3)) + 3 * (femme ? [0, 3, 3, 2][also(8, 4)] : also(8, 4)), 0, face.red ? blend(skin, 0xd0604a, drunk * 0.22) : skin, opts.iris != null ? opts.iris : IRIS[deep && more(4, 9) ? [0, 3, 4, 9, 10][bit(19, 5)] : bit(19, IRIS.length)], K && K.whisk || hairC, paintedLips != null ? paintedLips : skin, face);
    fatNow = fatWas;
    shadow(head, CAST_HEAD); shadow(chest, CAST_BODY);
    if (drunk >= 0.45) {
      head.getWorldPosition(headW);
      const n = drunk >= 0.8 ? 4 : 2, above = headW.y + (HH + 1) * U * root.scale.y * (opts.size || 1);
      for (let i = 0; i < n; i++) {
        const c = (t * 0.45 + i / n + (look % 31) / 31) % 1, a = c * 5 + i * 2.1 + look, m = counts.get(bubbles); if (m >= bubbles.instanceMatrix.count) break;
        bubN.position.set(headW.x + Math.sin(a) * 0.14, above + 0.05 + c * 0.55, headW.z + Math.cos(a) * 0.14);
        bubN.scale.setScalar((0.5 + (i % 2) * 0.35) * Math.sin(Math.min(1, c * 4) * Math.PI / 2) * (c > 0.85 ? (1 - c) / 0.15 : 1));
        bubN.rotation.set(a, a * 0.7, 0); bubN.updateMatrix(); bubbles.setMatrixAt(m, bubN.matrix); counts.set(bubbles, m + 1);
      }
    }
    const band = K && K.band != null ? K.band : K && K.tie != null ? K.tie : WARM[also(3, WARM.length)];
    if (hat) emit('hair', head, hairStyle, hairStyle, K && K.hat != null ? K.hat : opts.capColor != null ? opts.capColor : HATC[also(10, HATC.length)], opts.bald ? skin : hairC, skin, hairStyle === 11 || hairStyle === 31 ? CREAM : band);
    else if (!bald) emit('hair', head, hairStyle, hairStyle, hairC, hairC, skin, band);
    if (beard >= 0) emit('beard', head, beard, 0, K && K.whisk || (grey ? hairC : shade(hairC, 1.08)));
    if (specs >= 0) emit('glasses', head, specs, 0, K && K.frame || opts.frame || (specs === 3 || (specs === 1 && opts.glasses == null) ? 0xc89a40 : opts.glasses != null ? 0x1c1a1e : FRAMES[also(14, FRAMES.length)]), K && K.lens || opts.lens || (specs === 3 ? 0x4a4030 : 0x26242c));
    if (ear >= 0) emit('glasses', head, ear, 0, K && K.earC || (also(2, 2) ? 0xe0b040 : 0xe8e4dc));
    /* the sleeves: the top's own cloth, but a waistcoat shows its shirt and a raglan its trim. A shirt's are rolled at work. */
    const arm = outfit === 16 ? CREAM : outfit === 19 ? under : shirt, bare = outfit === 12 || outfit === 9, sl = outfit === 16 || outfit === 19 || outfit === 22 || outfit === 28 ? 0 : sleeveOf(outfit), roll = !shortSleeves && (K && K.roll || outfit === 31 || (COLLARED.has(outfit) || outfit === 27 || outfit === 0) && (opts.apron || (opts.body == null && !K && also(9, 3) === 0)));
    const cuff = outfit === 8 || outfit === 34 ? 0xf6f2ea : KNIT.has(outfit) ? (outfit === 30 ? under : shirt) : outfit === 3 ? under : shade(arm, lum(arm) > 0.62 ? 0.86 : 1.2), puff = outfit === 25, loose = outfit === 24 || outfit === 26 || outfit === 2;
    const A = shapeAt.limb, P = paintAt.limb, upper = bare ? [A('armBare'), P('bare')] : shortSleeves ? [A('armShort'), P('short' + sl)] : [A(puff ? 'armPuff' : loose ? 'armLoose' : 'arm'), P('arm' + sl)], fore = shortSleeves || bare ? [A('foreBare'), P('bare')] : roll ? [A('foreRoll'), P('roll' + sl)] : [A(puff ? 'forePuff' : loose ? 'foreLoose' : 'fore'), P('fore' + sl)];
    const boots = K && K.boots != null ? K.boots : bottom < 2 && outfit === 24 && opts.shoe == null ? SLICKER[also(5, 6)] : null, shoeKind = boots != null ? 1 : opts.shoe != null ? opts.shoe : outfit === 8 || outfit === 34 ? 2 : [0, 0, 1, 3, 2, 0][bit(4, 6)], shoeC = boots != null ? boots : opts.shoeColor != null ? opts.shoeColor : shoeKind === 2 ? [0x1a1a1a, 0x3a2418, 0x6a3a22][also(12, 3)] : shoeKind === 1 ? [0x5a3a22, 0x2a2422, 0x8a5a30][also(12, 3)] : SHOEC[bit(25, SHOEC.length)];
    const thigh = bottom === 3 ? [A('thighBare'), P('thighBare')] : bottom === 2 ? [A('thighShort'), P('thighShort')] : [A('thigh'), P(bottom === 1 || outfit === 22 ? 'thighJean' : 'thigh')], shin = bottom >= 2 ? [A('shinBare'), P('shinBare')] : boots != null ? [A('shinBoot'), P('shinBoot')] : bottom === 1 ? [A('shinCuff'), P('shinCuff')] : [A('shin'), P('shin')];
    const sock = boots != null ? boots : [CREAM, 0x2a2a2e, WARM[also(7, WARM.length)]][also(2, 3)];
    for (const S of [L, Rt]) {
      emit('limb', S.up, upper[0], upper[1], bare ? skin : arm, skin, shortSleeves ? (outfit === 3 ? under : shade(shirt, light ? 0.9 : 1.12)) : cuff);
      emit('limb', S.el, fore[0], fore[1], bare ? skin : arm, skin, cuff);
      emit('hand', S.palm, (S === Rt ? holdR : holdL) * 2 + (S === Rt ? 1 : 0), 0, skin);
      emit('limb', S.thigh, thigh[0], thigh[1], bottom === 3 ? skin : legs, skin); emit('limb', S.knee, shin[0], shin[1], bottom === 3 ? skin : legs, skin, sock);
      emit('shoe', S.ankle, shoeKind, shoeKind, shoeC, shoeC === 0xe8e4dc ? 0xd8c8b0 : CREAM);
      for (const n of [S.up, S.el, S.thigh, S.knee]) shadow(n, CAST_LIMB);
    }
    Rt.hand.getWorldPosition(handW); L.hand.getWorldPosition(handLW); head.getWorldPosition(headW);
    return { hand: handW, handL: handLW, head: headW, sipping, tip: tip * 0.62 };
  }

  function begin() { frame++; for (const m of counts.keys()) counts.set(m, 0); }
  /* only the part of each list that is in use goes to the card */
  function end() {
    for (const [m, n] of counts) {
      const send = (at) => { at.clearUpdateRanges(); at.addUpdateRange(0, n * at.itemSize); at.needsUpdate = true; };
      m.count = n; m.visible = n > 0; if (!n) continue;
      send(m.instanceMatrix); const g = m.geometry.attributes; for (const k of PER) if (g[k]) send(g[k]);
    }
    for (const [k, s] of mem) if (s.used !== frame) mem.delete(k);
  }
  function stats() {
    let calls = 0, tris = 0; for (const [m, n] of counts) if (n) { calls++; const g = m.geometry; tris += (g.index ? g.index.count : g.attributes.position.count) / 3 * n; }
    return { calls, tris };
  }
  /* the close look or the room. The renderer says before it draws a frame (the home, the Look panel and the opening are close) */
  const look = (on) => { near = on ? 1 : 0; };
  /* before anyone is seen (pov.js): a mesh for every family of parts, and the shapes and paintings one person will take, each given to `say` */
  const all = () => FAMILIES.map(mesh);
  function ahead(mode, look, opts, say) { const a = counts.get(cast), b = counts.get(bubbles); dry = say; try { put('ahead', 0, 0, 0, mode, 0, 0, look, opts, 1); } finally { dry = null; mem.delete('ahead'); counts.set(cast, a); counts.set(bubbles, b); } }
  return { put, begin, end, stats, near: look, all, ahead };
}
