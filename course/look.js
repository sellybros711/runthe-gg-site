/* Run The Course: THE LOOK PASS (the owner, 2026-12-24: "I'd like to use them", of the graphics words in a racing game's video).
 *
 * Eleven light and surface effects, each with its own switch. The six the owner picked are on for everybody (SHIPPED, below), but for a device that draws
 * in software, which gets none unless the address asks (softDraw, lookAsked). Nothing here is a player setting.
 *   ?look=ground,mist   some of them        ?look=all   the lot
 *   __course.fx.set('ground', true)   __course.fx.all(true)   __course.fx.on   and, on a real phone,
 *   await __course.fx.cost()          what each one adds to a frame, in milliseconds (README, "The look pass")
 *
 * HOW A SWITCH COSTS NOTHING WHILE IT IS OFF. Each is a #define (FX_GROUND and so on) round its lines in the shaders the game already
 * draws with. Off, those lines are not in the shader at all, so the picture is the same to the last bit (check-browser holds it).
 * No effect is a pass of its own. Mist is one more draw call, and only while there is mist. So is a person's shadow.
 *
 * HOW IT STAYS PIXEL ART. Every pattern is worked out on the ground's own grid (THE CLUB'S GROUND, land.js), so an edge is a step of
 * whole art pixels that does not move with the camera. Every strength is one of two or three steps, never a ramp, and where one
 * step meets the next the line is broken by a 4 by 4 dither. */
export const NAMES = ['ground', 'contact', 'shadows', 'walls', 'rim', 'water', 'mist', 'glow', 'backlight', 'grade', 'haze'];
export const SHIPPED = ['ground', 'contact', 'shadows', 'water', 'backlight', 'grade'];

/* the dither, and a point's own cell: s is the cell's size on the turned grid. h1 is a number for a cell */
const GRID = `
  float fxBay(vec2 p) { vec2 q = floor(mod(p, 2.0)), h = floor(mod(p * 0.5, 2.0)); return (mod(q.x * 2.0 + q.y * 3.0, 4.0) * 4.0 + mod(h.x * 2.0 + h.y * 3.0, 4.0) + 0.5) / 16.0 - 0.5; }
  vec2 fxTurn(vec2 w) { return vec2(w.x - w.y, w.x + w.y) * 0.70710678; }
  vec2 fxSnap(vec2 w, vec2 s) { vec2 h = (floor(fxTurn(w) / s) + 0.5) * s; return vec2(h.x + h.y, h.y - h.x) * 0.70710678; }
  float fxH(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
`;
/* THE GRADE: the dark end and the light end of the picture each lean to a colour. At fxGrade.w 0 (the middle of the day) it is not run at all. */
const GRADE = `
  #ifdef FX_GRADE
  uniform vec4 fxGrade; uniform vec3 fxGradeLo;
  vec3 fxTone(vec3 c) { if (fxGrade.w <= 0.0) return c; float l = dot(c, vec3(0.3, 0.59, 0.11)); vec3 k = mix(fxGradeLo, fxGrade.xyz, clamp((l - 0.1) / 0.5, 0.0, 1.0)); return mix(c, c * k, fxGrade.w); }
  #endif
`;
/* THE LAND: ground detail and contact shading, from one small map of the property (mask, below): how near something stands (r), how near
   the water is (g), where feet wear it (b) and which way it slopes (a) */
const LAND = GRID + `
  #ifdef FX_SHADOWS
  uniform mat4 fxShadeM; uniform float fxShadePx;
  #endif
  #if defined(FX_GROUND) || defined(FX_CONTACT)
  uniform sampler2D fxMask; uniform vec4 fxBox; uniform float fxPx;
  vec4 fxAt(vec2 w) { vec2 p = vec2((w.x - fxBox.x) / fxBox.z, (-w.y - fxBox.y) / fxBox.w); return p.x < 0.0 || p.y < 0.0 || p.x > 1.0 || p.y > 1.0 ? vec4(0.0, 0.0, 0.0, 0.5) : texture2D(fxMask, p); }
  /* a tuft of grass, 3 cells by 3: dark at the foot and light at the tips. One to a tile of 13 by 9 cells, or none */
  float fxTuft(vec2 f, float few) { vec2 T = vec2(13.0, 9.0), t = floor(f / T), q = f - t * T; if (fxH(t + 3.0) > few) return 1.0;
    q -= floor(vec2(fxH(t + 11.0) * 9.0, fxH(t + 23.0) * 5.0)); if (q.x < 0.0 || q.y < 0.0 || q.x > 2.0 || q.y > 2.0) return 1.0;
    return q.y > 1.5 ? (q.x == 1.0 ? 0.66 : 0.8) : q.y > 0.5 ? (q.x == 1.0 ? 0.88 : 1.18) : q.x == 1.0 ? 1.28 : 1.0; }
  /* raked sand: a crest and the shade under it, the lines bending together */
  float fxRake(vec2 c, float every, float bend) { float r = mod(c.y + floor(sin(c.x * 0.13) * bend + sin(c.x * 0.041 + c.y * 0.02) * bend * 1.6 + 0.5), every); return r < 1.0 ? 0.8 : r < 2.0 ? 1.1 : 1.0; }
  /* k: the turf's kind (land.js, KIND), 1 for the grass of the open ground and 9 for the beach */
  vec3 fxLand(float k, vec2 w, vec3 col) {
    vec2 h = fxTurn(w), c = floor(h / vec2(0.172, 0.14)), f = floor(h / vec2(0.086, 0.14)); bool close = fxPx < 0.09;
    vec4 m = fxAt(close ? fxSnap(w, vec2(0.086, 0.14)) : w); float b = close ? fxBay(f) : 0.0;
    #ifdef FX_GROUND
    if (k != 8.0) {
      bool grass = (k > 0.5 && k < 3.5) || (k < 0.5 && col.g > col.r * 1.15);
      float slope = (m.a - 0.5) * 2.0 + b * 0.09; col *= slope > 0.42 ? 1.12 : slope > 0.17 ? 1.055 : slope < -0.42 ? 0.84 : slope < -0.17 ? 0.92 : 1.0;   /* the hills: the side toward the light, and the side away */
      if (close) {
        if (k == 1.0) { float a = textureLod(grain, c * vec2(0.172, 0.14) * 0.05, 0.0).r + b * 0.05, d = textureLod(grain, c * vec2(0.172, 0.14) * 0.0137 + 0.37, 0.0).r + b * 0.05;
          col *= a > 0.585 ? 1.06 : a < 0.42 ? 0.89 : 1.0; if (d > 0.57) col *= vec3(1.13, 1.03, 0.82); col *= fxTuft(f, 0.42); }
        if (k == 2.0) { vec2 q = vec2(dot(w, vec2(0.35, -0.94)), dot(w, vec2(0.94, 0.35))), g = vec2(floor(q.x / 0.13), 0.0); g.y = floor(q.y / 1.7 + fxH(g.xx) * 5.0); float n = fxH(g + 2.0);   /* the grain of the cut: short lines along the stripe */
          col *= n < 0.16 ? 0.945 : n > 0.86 ? 1.05 : 1.0; float e = mod(q.x / 2.0, 1.0); if (e < 0.045) col *= 0.9;
          vec2 s = floor(f / vec2(31.0, 23.0)), z = f - s * vec2(31.0, 23.0) - floor(vec2(fxH(s + 5.0), fxH(s + 9.0)) * vec2(27.0, 20.0)); if (fxH(s + 1.0) < 0.3 && z.x >= 0.0 && z.x < 4.0 && z.y >= 0.0 && z.y < 1.0) col *= vec3(0.86, 0.72, 0.62); }   /* and here and there a divot */
        if (k == 4.0) col *= fxRake(c, 5.0, 1.5);
        if (k == 9.0) { float wet = m.g + b * 0.07, a = textureLod(grain, c * vec2(0.172, 0.14) * 0.045, 0.0).r; col *= wet < 0.3 && a > 0.47 ? mix(1.0, fxRake(c, 7.0, 2.4), 0.75) : 1.0; if (fxH(f) < 0.012) col *= 0.8; }
        if (k == 5.0 || k == 6.0) { float n = textureLod(grain, c * vec2(0.172, 0.14) * 0.045, 0.0).r + b * 0.05; col *= n > 0.6 ? 1.035 : n < 0.41 ? 0.94 : 1.0; }
        if (k == 7.0 && fxH(f) < 0.05) col *= 0.88;
        /* where feet and wheels go the grass thins, a cell at a time */
        if (grass && k < 2.5 && m.b > 0.1) { float t = m.b + (textureLod(grain, f * vec2(0.086, 0.14) * 0.11, 0.0).r - 0.5) * 1.5 + b * 0.12; if (t > 0.42) col = mix(col, vec3(0.4, 0.36, 0.15), t > 0.6 ? 0.6 : 0.34); }
      }
      if (k == 9.0) { float wet = m.g + b * 0.07; col *= wet > 0.82 ? vec3(1.0) : wet > 0.58 ? vec3(0.7, 0.71, 0.74) : wet > 0.3 ? vec3(0.84, 0.83, 0.82) : vec3(1.0); }
      else if (grass) { float wet = m.g + b * 0.1; col *= wet > 0.5 ? vec3(0.72, 0.82, 0.8) : wet > 0.2 ? vec3(0.86, 0.92, 0.9) : vec3(1.0); }
    }
    #endif
    #ifdef FX_CONTACT
    if (k != 8.0 && m.g < 0.8) { float a = m.r + b * 0.12; col *= a > 0.5 ? vec3(0.54, 0.59, 0.68) : a > 0.27 ? vec3(0.7, 0.75, 0.81) : a > 0.11 ? vec3(0.85, 0.88, 0.91) : vec3(1.0); }   /* (in the water, the red is the shallows) */
    #endif
    return col;
  }
  #endif
`;
/* THE EDGE OF A SHADOW: looked up once a cell, not once a pixel, and each cell looks a little to one side, so the edge is a
   few steps and a dither. One lookup, as before. */
const SHADOW = `
  #if defined(FX_SHADOWS) && defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
    vec4 fxSC[NUM_DIR_LIGHT_SHADOWS]; { vec2 at = fxSnap(vWorld, vec2(0.086, 0.07)), f = floor(fxTurn(vWorld) / vec2(0.086, 0.07)); float j = fxBay(f), i = fxBay(f.yx + 1.0);
      if (fxShadePx > 0.09) { at = vWorld; j = i = 0.0; } fxSC[0] = vDirectionalShadowCoord[0] + fxShadeM * vec4(at.x - vWorld.x + j * 0.05, 0.0, at.y - vWorld.y + i * 0.05, 0.0); }
    #define vDirectionalShadowCoord fxSC
  #endif
#include <lights_fragment_begin>
  #ifdef FX_SHADOWS
    #undef vDirectionalShadowCoord
  #endif`;

/* THE PAINTED PICTURES: which way each pixel of a wall or a roof faces, from the picture's own depth. fxSunV is the sun,
   fxNoonV the midday sun they were painted in: a face that the sun has come round to is a step warmer than it was painted, one it has left a step cooler. */
const SPRITE_HEAD = GRADE + `
  #if defined(FX_WALLS) || defined(FX_RIM)
  float fxDp(vec2 o) { vec4 z = texture2D(zmap, vUv + o / sheet); return (floor(z.r * 255. + .5) * 256. + floor(z.g * 255. + .5)) / 65535. * 48. - 24.; }
  float fxLess(float a, float b) { return abs(a) < abs(b) ? a : b; }
  #endif
  uniform vec3 fxSunV, fxNoonV, fxWarm; uniform vec4 fxRimAt; uniform float fxLow, fxBehind, fxPx, fxPanes;
`;
const SPRITE = `
  #if defined(FX_WALLS) || defined(FX_RIM) || defined(FX_BACKLIGHT) || defined(FX_GLOW)
  { bool pane = t.r > .88 && t.g > t.r * .7 && t.b < t.r * .67 && t.b > t.r * .3 && dusk > 0.; vec3 o = gl_FragColor.rgb; bool close = tap <= 0.;
    #ifdef FX_WALLS
    if (fxLow > 0. && close && !pane) { float dx = fxLess(fxDp(vec2(4., 0.)) - dp, dp - fxDp(vec2(-4., 0.))), dy = fxLess(fxDp(vec2(0., -4.)) - dp, dp - fxDp(vec2(0., 4.)));
      /* to the nearest of eight ways round, and flat, sloped or up: a wall is one face, whatever the boards on it do */
      vec3 n = normalize(vec3(-dx / .172, -dy / .172, 1.)) * mat3(viewMatrix); float az = floor(atan(n.z, n.x) / .7853982 + .5) * .7853982, el = n.y < .32 ? 0. : n.y < .94 ? .75 : 1.571; n = vec3(cos(az) * cos(el), sin(el), sin(az) * cos(el)); float d = (max(0., dot(n, fxSunV)) - max(0., dot(n, fxNoonV))) * fxLow;
      o *= d > .34 ? vec3(1.42, 1.2, .94) : d > .12 ? vec3(1.2, 1.09, .95) : d < -.4 ? vec3(.7, .75, .89) : d < -.14 ? vec3(.85, .88, .97) : vec3(1.); }
    #endif
    #ifdef FX_BACKLIGHT
    if (fxBehind > 0. && close && t.g > t.r && t.g > t.b) { float a = texture2D(map, vUv + fxRimAt.xy * 3. / sheet).a, b = texture2D(map, vUv + fxRimAt.xy * 7. / sheet).a; o *= a < .5 ? mix(vec3(1.), vec3(1.7, 1.5, .8), fxBehind) : b < .5 ? mix(vec3(1.), vec3(1.32, 1.24, .88), fxBehind) : vec3(1.); }
    #endif
    #ifdef FX_RIM
    if (fxRimAt.z > 0. && close && !pane) { vec2 q = vUv + fxRimAt.xy / sheet; if (texture2D(map, q).a < .5 || dp - fxDp(fxRimAt.xy) > .5) o = mix(o, fxWarm * (.55 + .45 * max(o.r, o.g)), fxRimAt.z); }
    #endif
    #ifdef FX_GLOW
    if (dusk > 0. && close && !pane && fxPanes > .5) { float s = 0.; for (int i = 0; i < 4; i++) { vec2 e = i == 0 ? vec2(3., 1.) : i == 1 ? vec2(-3., -1.) : i == 2 ? vec2(-1., 3.) : vec2(1., -3.); vec4 q = texture2D(map, vUv + e / sheet);   /* (a tree has no windows, so its sheet does not look) */
        if (q.a > .5 && q.r > .88 && q.g > q.r * .7 && q.b < q.r * .67 && q.b > q.r * .3) s += .4; } s = min(1., s) * dusk; o += o * vec3(1.1, .62, .2) * s + vec3(.16, .08, .02) * s; }
    #endif
    gl_FragColor.rgb = o; }
  #endif
  #ifdef FX_GRADE
  gl_FragColor.rgb = fxTone(gl_FragColor.rgb);
  #endif
`;
/* a person: one pixel of light down the side the sun is on */
const PERSON_HEAD = GRADE + `
  uniform vec4 fxRimAt; uniform vec3 fxWarm;
`;
const PERSON = `
  #ifdef FX_RIM
  if (fxRimAt.z > 0.) { vec2 q = p + vec2(fxRimAt.x, -fxRimAt.y); float a = q.x < 0. || q.x > 55. || q.y > 71. || q.y < 0. ? 0. : texture2D(map, vec2((floor(vF.x + .5) * 56. + q.x + .5) / 2240., 1. - ((floor(vF.y + .5) + 1.) * 72. - q.y - .5) / 576.)).a;
    if (a < .5) gl_FragColor.rgb = mix(gl_FragColor.rgb, fxWarm * (.6 + .4 * max(gl_FragColor.r, gl_FragColor.g)), fxRimAt.z); }
  #endif
  #ifdef FX_GRADE
  gl_FragColor.rgb = fxTone(gl_FragColor.rgb);
  #endif
`;
/* THE WATER: a net of light on the bed where it is shallow, moved on six times a second, and warm sparks when the sun is low.
   In the water the map's r is how shallow it is. */
const WATER_HEAD = GRID + `
  #ifdef FX_WATER
  uniform sampler2D fxMask; uniform vec4 fxBox; uniform float fxPx, fxT, fxLow; uniform vec3 fxWarm;
  #endif
`;
const WATER = `
  #ifdef FX_WATER
  { vec2 at = fxPx < .09 ? fxSnap(vWater, vec2(.086, .14)) : vWater, f = floor(fxTurn(vWater) / vec2(.086, .14)); float sh = texture2D(fxMask, vec2((at.x - fxBox.x) / fxBox.z, (-at.y - fxBox.y) / fxBox.w)).r;
    vec2 p = fxTurn(at) * vec2(1.5, 1.9); float v = abs(sin(p.x + sin(p.y * 1.3 + fxT) * 1.2) + sin(p.y * 1.1 + sin(p.x * .9 - fxT * .8) * 1.3)), net = fxPx < .09 ? (v < .13 ? 1. : v < .3 ? .45 : 0.) : 0.; net *= step(.2, sh + fxBay(f) * .14) * (sh > .42 ? 1. : .55);
    outgoingLight = mix(outgoingLight, vec3(.5, .86, .9) * wLight, net * .5); diffuseColor.a = mix(diffuseColor.a, .62, net * .75);
    if (glint > .5 && fxLow > 0. && fract(gn * 91.) < .32) { outgoingLight = mix(outgoingLight, fxWarm * vec3(1.1, .85, .6), fxLow); diffuseColor.a = .9; }
    float g3 = fxH(gc + 40.0), g4 = fract(fxT * .21 + g3 * 53.); if (fxLow > 0. && g3 < .012 && g4 < .4) { outgoingLight = mix(outgoingLight, fxWarm * vec3(1., .75, .5), fxLow); diffuseColor.a = max(diffuseColor.a, .8 * fxLow); } }
  #endif
`;
/* THE POST PASS (render.js, postMat): a warm pixel, not an inked one, on the sunny side of what is still a coded shape (a cart, a mower) */
const POST_HEAD = GRADE + `
  uniform vec4 fxRimAt; uniform vec3 fxWarm;
`;
const POST_RIM = `
  #ifdef FX_RIM
  if (!land && fxRimAt.z > 0. && texture2D(d, u + vec2(fxRimAt.x, -fxRimAt.y) * px).r - z > .00017) c = mix(tx.rgb / (tx.rgb + .6), fxWarm, fxRimAt.z);
  #endif
`;
const POST = `
  #ifdef FX_GRADE
  c = fxTone(c);
  #endif
`;
/* THE LAMPS' LIGHT IN THE AIR falls off in five rings, broken by the dither */
const BIT = `
  #ifdef FX_GLOW
  { vec2 g = floor(gl_FragCoord.xy / fxDot), q = floor(mod(g, 2.)), h2 = floor(mod(g * .5, 2.)); k = floor(k * 6. + (mod(q.x * 2. + q.y * 3., 4.) * 4. + mod(h2.x * 2. + h2.y * 3., 4.)) / 40.) / 6.; }
  #endif
`;
export const GLSL = { LAND, SHADOW, SPRITE_HEAD, SPRITE, PERSON_HEAD, PERSON, WATER_HEAD, WATER, POST_HEAD, POST_RIM, POST, BIT, GRADE };

/* WHAT IS ON, from the address and the device. With nothing asked a player gets SHIPPED (the owner's pick, 2026-12-24): the six that cost
   little and always help. A device that draws in software, with no graphics chip behind the canvas, gets none of them: every one is paid for
   per dot there, and the day itself slows down (a test machine is such a device; so is a very old phone). ?look=none turns everything off;
   ?look=all, or a list, is exactly what is named, whatever the device */
export function lookAsked(search, soft) {
  const asked = (/[?&]look=([\w,]+)/.exec(search || '') || [])[1] || '', words = asked.split(','), on = {};
  for (const n of NAMES) on[n] = asked ? (asked !== 'none' && (words.includes(n) || words.includes('all'))) : !soft && SHIPPED.includes(n);
  return on;
}
/* the name a device gives its own drawing, read for the one question above */
export const softDraw = name => /swiftshader|llvmpipe|softpipe|software/i.test(name || '');

export function createLook(THREE, search, soft) {
  const on = {}, mats = [], u = {
    fxMask: { value: null }, fxBox: { value: new THREE.Vector4(0, 0, 1, 1) }, fxPx: { value: 0.043 }, fxShadePx: { value: 0.043 }, fxShadeM: { value: new THREE.Matrix4() }, fxT: { value: 0 }, fxDot: { value: 1 },
    fxSunV: { value: new THREE.Vector3(0, 0, 1) }, fxNoonV: { value: new THREE.Vector3(0, 0, 1) }, fxWarm: { value: new THREE.Vector3(1, 0.86, 0.6) }, fxLow: { value: 0 }, fxBehind: { value: 0 }, fxRimAt: { value: new THREE.Vector4(0, 0, 0, 0) },
    fxGrade: { value: new THREE.Vector4(1, 1, 1, 0) }, fxGradeLo: { value: new THREE.Vector3(1, 1, 1) } };
  Object.assign(on, lookAsked(search, soft));
  const dress = m => { const d = {}; for (const n of NAMES) if (on[n]) d['FX_' + n.toUpperCase()] = 1; m.defines = d; m.needsUpdate = true; };
  let stale = true;
  const L = {
    on, u, NAMES, soft: !!soft,
    /* a material whose shader has effects in it. Its uniforms are the shared ones */
    wear(m, uniforms) { mats.push(m); if (uniforms) Object.assign(uniforms, u); dress(m); return m; },
    set(name, v) { if (!(name in on)) return on; if (on[name] !== !!v) { on[name] = !!v; for (const m of mats) dress(m); } return on; },
    all(v) { for (const n of NAMES) on[n] = !!v; for (const m of mats) dress(m); return on; },
    get any() { return NAMES.some(n => on[n]); },
    /* ---- the map of the property, drawn again when what stands on it changes ---- */
    stale() { stale = true; },
    get due() { return stale && (on.ground || on.contact || on.water); },
    mask(box, H, paint) {
      stale = false; const W = 1024, D = Math.round(W * box.D / box.W), k = W / box.W, cv = document.createElement('canvas'); cv.width = W; cv.height = D;
      const g = cv.getContext('2d', { willReadFrequently: true }); g.fillStyle = '#000'; g.fillRect(0, 0, W, D); g.setTransform(k, 0, 0, k, -box.X0 * k, -box.Y0 * k); g.globalCompositeOperation = 'lighten'; g.lineCap = g.lineJoin = 'round';
      const out = new Uint8Array(W * D * 4), tmp = new Float32Array(W * D), src = new Float32Array(W * D);
      const blur = (c, r) => { for (let i = 0; i < src.length; i++) src[i] = out[i * 4 + c];
        for (let pass = 0; pass < 2; pass++) { const n = 2 * r + 1;
          for (let y = 0; y < D; y++) { let s = 0; const o = y * W; for (let x = -r; x <= r; x++) s += src[o + Math.max(0, x)]; for (let x = 0; x < W; x++) { tmp[o + x] = s / n; s += src[o + Math.min(W - 1, x + r + 1)] - src[o + Math.max(0, x - r)]; } }
          for (let x = 0; x < W; x++) { let s = 0; for (let y = -r; y <= r; y++) s += tmp[Math.max(0, y) * W + x]; for (let y = 0; y < D; y++) { src[y * W + x] = s / n; s += tmp[Math.min(D - 1, y + r + 1) * W + x] - tmp[Math.max(0, y - r) * W + x]; } } }
        for (let i = 0; i < src.length; i++) out[i * 4 + c] = src[i]; };
      paint(g); const px = g.getImageData(0, 0, W, D).data;
      for (let i = 0; i < px.length; i += 4) { out[i] = px[i]; out[i + 1] = px[i + 1]; out[i + 2] = px[i + 2]; }
      /* which way it slopes, against a light from the upper left of the screen: the north west and the west */
      const S = 4, sw = Math.ceil(W / S) + 1, sd = Math.ceil(D / S) + 1, sl = new Float32Array(sw * sd);
      for (let j = 0; j < sd; j++) for (let i = 0; i < sw; i++) { const x = box.X0 + i * S / k, y = box.Y0 + j * S / k; sl[j * sw + i] = Math.max(-1, Math.min(1, ((H(x + 1.2, y) - H(x - 1.2, y)) * 0.92 + (H(x, y + 1.2) - H(x, y - 1.2)) * -0.39) / 2.4 * 5.5)); }
      for (let y = 0; y < D; y++) for (let x = 0; x < W; x++) { const a = x / S, b = y / S, i = a | 0, j = b | 0, p = a - i, q = b - j, o = j * sw + i; out[(y * W + x) * 4 + 3] = 127.5 + 127.5 * ((sl[o] * (1 - p) + sl[o + 1] * p) * (1 - q) + (sl[o + sw] * (1 - p) + sl[o + sw + 1] * p) * q); }
      blur(0, 1); blur(1, 2); blur(2, 2);
      for (let x = 0; x < W; x++) out[x * 4] = out[((D - 1) * W + x) * 4] = 0; for (let y = 0; y < D; y++) out[y * W * 4] = out[(y * W + W - 1) * 4] = 0;
      if (u.fxMask.value) u.fxMask.value.dispose();
      const t = new THREE.DataTexture(out, W, D, THREE.RGBAFormat); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; u.fxMask.value = t; u.fxBox.value.set(box.X0, box.Y0, box.W, box.D);
    } };
  return L;
}

/* THE MIST: one sheet lying over the low ground at dawn, in flat steps, with the trees and the people standing up out of it (each pixel of a
   picture has its own depth, so a sheet that is only drawn where it is nearer does this by itself). It is there from first light and gone
   by the middle of the morning. `haze` is the same sheet on the Map: three flat bands over the far edge. */
export function createMist(THREE, look, grain) {
  const NX = 14, NY = 22, pos = new Float32Array(NX * NY * 3), den = new Float32Array(NX * NY), idx = [];
  for (let j = 0; j < NY - 1; j++) for (let i = 0; i < NX - 1; i++) { const a = j * NX + i; idx.push(a, a + 1, a + NX + 1, a, a + NX + 1, a + NX); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('den', new THREE.BufferAttribute(den, 1)); geo.setIndex(idx);
  const amount = { value: 0 }, light = { value: new THREE.Vector3(1, 1, 1) }, far = { value: 0 }, res = { value: new THREE.Vector2(1, 1) };
  const mat = new THREE.ShaderMaterial({ uniforms: { grain: { value: grain }, amount, light, far, res, fxT: look.u.fxT }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: 'attribute float den; varying vec2 vW; varying float vD; void main(){ vW = position.xz; vD = den; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }',
    fragmentShader: 'uniform sampler2D grain; uniform float amount, fxT, far; uniform vec3 light; uniform vec2 res; varying vec2 vW; varying float vD;' + GRID + `
      void main(){ float d; vec2 f = floor(fxTurn(vW) / vec2(.086, .14));
        if (far > 0.) { vec2 p = floor(gl_FragCoord.xy / res.y); d = p.y * res.y / res.x + fxBay(p) * .06; float a = d > .93 ? .4 : d > .84 ? .27 : d > .74 ? .14 : 0.; if (a <= 0.) discard; gl_FragColor = vec4(vec3(.8, .88, .92) * light, a); return; }
        vec2 w = fxSnap(vW, vec2(.086, .14)); float n = texture2D(grain, vec2(w.x * .011 + fxT * .004, w.y * .017 - fxT * .0016)).r * .68 + texture2D(grain, vec2(w.x * .037 - fxT * .006, w.y * .05)).r * .32;
        d = (n - .5) * 3.4 + vD * .62 + amount - 1. + fxBay(f) * .1; float a = d > .72 ? .42 : d > .46 ? .29 : d > .2 ? .15 : 0.; if (a <= 0.) discard; gl_FragColor = vec4(vec3(.93, .95, .97) * light, a); }` });
  const mesh = new THREE.Mesh(geo, mat); mesh.frustumCulled = false; mesh.visible = false; mesh.renderOrder = 3; mesh.userData.flat = true; mesh.layers.set(1);
  let at = '';
  return { mesh,
    /* v: { hour, over, x, y (what the camera looks at), w, h (half the view, in world units on the ground), U, R (up and right on the ground), light, dpr, H, thick(x, y), depth } */
    step(v) {
      const a = v.over ? 0.6 : Math.max(0, Math.min(1, (8.6 - v.hour) / 1.5)); mesh.visible = (v.over ? look.on.haze : look.on.mist) && a > 0; if (!mesh.visible) { return; }
      amount.value = a; far.value = v.over ? 1 : 0; light.value.copy(v.light); res.value.set(v.tall, v.dot);
      const G = Math.max(1, 2 * v.w / (NX - 3)), J = Math.max(1, 2 * v.h / (NY - 3)), ru = Math.round((v.x * v.R.x + v.y * v.R.y) / G) * G, uu = Math.round((v.x * v.U.x + v.y * v.U.y) / J) * J, key = [ru, uu, G, v.over].join();
      if (key === at) return; at = key;
      for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const r = ru + (i - (NX - 1) / 2) * G, q = uu + (j - (NY - 1) / 2) * J, x = r * v.R.x + q * v.U.x, y = r * v.R.y + q * v.U.y, k = j * NX + i; pos[k * 3] = x; pos[k * 3 + 1] = v.over ? 60 : v.H(x, y) + 0.62; pos[k * 3 + 2] = -y; den[k] = v.over ? 1 : v.thick(x, y); }
      geo.attributes.position.needsUpdate = geo.attributes.den.needsUpdate = true;
    } };
}

/* THE SUN FOR THE LONG AND THE SHORT SHADOWS: low at both ends of the day and high in the middle, and it moves on in small steps, so an edge
   stands still and then shifts by a pixel or two instead of creeping. f is how far through the daylight it is, 0 to 1. */
export function sunAt(f, out) { const q = Math.round(f * 140) / 140, az = Math.PI * q, s = Math.sin(az), el = 0.37 + s * 0.7, e = Math.cos(az), n = 0.3 + s * 0.6, l = Math.hypot(e, n); return out.set(e / l * Math.cos(el), Math.sin(el), n / l * Math.cos(el)); }

/* THE GRADE BY THE HOUR: [hour, what the light end leans to, what the dark end leans to, how much]. Nothing at all from half past nine to half past four. */
const HOURS = [[6, [1.06, 1.01, 0.94], [0.92, 0.99, 1.1], 1], [7.5, [1.05, 1.01, 0.95], [0.94, 0.99, 1.06], 0.7], [9.5, [1, 1, 1], [1, 1, 1], 0], [16.5, [1, 1, 1], [1, 1, 1], 0], [18.5, [1.07, 1, 0.91], [0.95, 0.94, 1.1], 1], [20, [1.1, 1.01, 0.93], [0.93, 0.95, 1.13], 0.5]];
export function gradeAt(h, hi, lo) { let i = 0; while (i < HOURS.length - 2 && h > HOURS[i + 1][0]) i++; const a = HOURS[i], b = HOURS[i + 1], t = Math.max(0, Math.min(1, (h - a[0]) / (b[0] - a[0]))), m = k => (p, q) => p + (q - p) * k, f = m(t); hi.set(f(a[1][0], b[1][0]), f(a[1][1], b[1][1]), f(a[1][2], b[1][2]), f(a[3], b[3])); lo.set(f(a[2][0], b[2][0]), f(a[2][1], b[2][1]), f(a[2][2], b[2][2])); }

/* WHAT IT COSTS, on the phone in your hand. The frame that is up is drawn again and again, and the graphics chip is made to finish each
   time (a pixel is read back), off and on by turns so a phone that is warming up cannot favour one. The answer is in milliseconds.
   The page's own frame rate cannot show this: a phone waits for its screen. */
export async function costOf(look, gl, draw, names, rounds = 40, each = 3) {
  const was = Object.assign({}, look.on), px = new Uint8Array(4), one = () => { const t = performance.now(); for (let i = 0; i < each; i++) { draw(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); } return (performance.now() - t) / each; };
  const mid = (l, k) => { const s = l.slice().sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.floor(s.length * k))]; }, put = list => { for (const n of look.NAMES) look.set(n, list.includes(n)); }, out = {}, f = v => Math.round(v * 100) / 100;
  for (const name of names || look.NAMES.concat('all')) {
    const list = name === 'all' ? look.NAMES : name.split('+'), off = [], on = [], more = [];
    put(list); one(); put([]); one();
    for (let i = 0; i < rounds; i++) { put(i % 2 ? list : []); draw(); const a = one(); put(i % 2 ? [] : list); draw(); const b = one(); off.push(i % 2 ? b : a); on.push(i % 2 ? a : b); more.push(on[i] - off[i]); if (i % 4 === 3) await new Promise(r => setTimeout(r, 0)); }
    out[name] = { off: f(mid(off, 0.5)), on: f(mid(on, 0.5)), off95: f(mid(off, 0.95)), on95: f(mid(on, 0.95)), adds: f(mid(more, 0.5)), share: Math.round(mid(more, 0.5) / mid(off, 0.5) * 1000) / 10 + '%' };
  }
  put(look.NAMES.filter(n => was[n])); return out;
}
