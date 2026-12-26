/* Materials for the people: skin with a wrapped (subsurface-like) falloff, cloth with sheen,
   wet eyes. The glTF carries the maps; these replace the plain materials it loads with. */
import * as THREE from 'three';
import { figure, foldsTexture, faceTexture, FACE_RECT, BUMP_GLSL } from './gfx.js?v=5';

const SKIN_CHUNK = THREE.ShaderChunk.lights_physical_pars_fragment.replace(
  'reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );',
  `#ifdef SKIN_WRAP
    float dNLw = dot( geometryNormal, directLight.direction );
    vec3 wrapW = vec3( 0.48, 0.24, 0.16 );
    vec3 wrapped = saturate( ( vec3( dNLw ) + wrapW ) / ( 1.0 + wrapW ) );
    reflectedLight.directDiffuse += wrapped * directLight.color * BRDF_Lambert( material.diffuseColor );
  #else
    reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
  #endif`);

export function skin(src, opts = {}) {
  const m = new THREE.MeshPhysicalMaterial({
    map: src.map, normalMap: src.normalMap, normalScale: new THREE.Vector2(0.55, 0.55),
    roughness: opts.roughness ?? 0.48, metalness: 0,
    sheen: 0.35, sheenRoughness: 0.55, sheenColor: new THREE.Color(0.95, 0.62, 0.52),
    specularIntensity: 0.55, color: opts.tint ?? 0xffffff,
  });
  m.name = 'skin';
  m.defines = { SKIN_WRAP: '' };
  // a look per player: tone mixes the model's skin map toward a darker one; facial hair darkens the
  // beard area (a mask in the same UV layout) with a stubble grain. Both read through the map's own
  // UV transform (vMapUv). Off until look() sets them.
  // and the headgear's contact shading (headgear.js wornShade): the skin darkens just under the rim
  // where the shell rests on it, and under a brim; the rim comes as a texture over phi, read in the
  // gear's own frame (uGearM, set each frame)
  const u = { uDark: { value: null }, uTone: { value: 0 }, uBeard: { value: null }, uBeardAmt: { value: 0 }, uHairCol: { value: new THREE.Color(0x1a120c) },
    uGearOn: { value: 0 }, uGearM: { value: new THREE.Matrix4() }, uGearRim: { value: null },
    // the face's features, drawn over the map's own face (gfx.js faceTexture); src has no map on the first person's arm
    uFace: { value: src.map ? faceTexture() : null } };
  m.userData.u = u;
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>
        uniform mat4 uGearM; varying vec3 vGearP;`)
      .replace('#include <skinning_vertex>', `#include <skinning_vertex>
        vGearP = (uGearM * modelMatrix * vec4(transformed, 1.0)).xyz;`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <lights_physical_pars_fragment>', SKIN_CHUNK)
      .replace('#include <common>', `#include <common>
        uniform sampler2D uDark, uBeard, uGearRim, uFace; uniform float uTone, uBeardAmt, uGearOn; uniform vec3 uHairCol; varying vec3 vGearP;
        float gfxGloss = 0.0;`)
      .replace('#include <map_fragment>', `#include <map_fragment>
        #ifdef USE_MAP
          if (uTone > 0.001) diffuseColor.rgb = mix(diffuseColor.rgb, texture2D(uDark, vMapUv).rgb * diffuse, uTone);
          if (uBeardAmt > 0.001) {
            float grain = fract(sin(dot(floor(vMapUv * 900.0), vec2(12.9898, 78.233))) * 43758.5453);
            float b = texture2D(uBeard, vMapUv).r * uBeardAmt * (0.55 + 0.45 * grain);
            diffuseColor.rgb = mix(diffuseColor.rgb, uHairCol, clamp(b, 0.0, 0.85));
          }
          {
            // the face's features over the map's own face (read everywhere, counted only inside its part of the map)
            vec2 fuv = (vMapUv - vec2(${FACE_RECT[0]}, ${FACE_RECT[1]})) / vec2(${FACE_RECT[2]}, ${FACE_RECT[3]});
            vec3 fc = texture2D(uFace, fuv).rgb;
            vec2 fe = smoothstep(vec2(0.0), vec2(0.05), fuv) * (1.0 - smoothstep(vec2(0.95), vec2(1.0), fuv));
            float fk = fe.x * fe.y;
            diffuseColor.rgb *= mix(1.0, fc.r * 2.0, fk);
            diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.2, 0.66, 0.64), fc.g * fk * 0.85);
            diffuseColor.rgb = mix(diffuseColor.rgb, uHairCol * 1.3, clamp((0.5 - fc.b) * 2.0, 0.0, 1.0) * fk * 0.9);
            gfxGloss = clamp((fc.b - 0.5) * 2.0, 0.0, 1.0) * fk;
          }
        #endif
        if (uGearOn > 0.5) {
          float gr = length(vGearP);
          float gth = acos(clamp(vGearP.y / max(gr, 1e-4), -1.0, 1.0)), gph = atan(vGearP.x, vGearP.z);
          vec4 rim = texture2D(uGearRim, vec2(gph / 6.2831853 + 0.5, 0.5));
          float below = (gth - rim.r * 3.14159265) * gr;          // metres down the head from the rim
          float near = gr < 0.2 ? 1.0 : 0.0;
          // the hair under it: a short cropped fade below the rim at the back and sides (rim.b), the
          // hair colour with a grain, gone 3 cm down. The hair cards' own ragged edge showed there
          float hg = fract(sin(dot(floor(vGearP * 1400.0), vec3(12.9898, 78.233, 37.719))) * 43758.5453);
          float fade = rim.b * (below > 0.0 ? 1.0 - smoothstep(0.005, 0.03, below) : 0.0);
          diffuseColor.rgb = mix(diffuseColor.rgb, uHairCol * (0.85 + 0.3 * hg), clamp(fade * (0.6 + 0.4 * hg), 0.0, 0.92) * near);
          // (inside the shell the head is in its shade, and the shade runs 2 cm out from under the rim: the
          // head sits in the helmet, round 4)
          float ao = below < 0.0 ? 0.36 : 1.0 - 0.6 * exp(-below / 0.02);
          ao *= 1.0 - 0.3 * rim.g * exp(-max(below, 0.0) / 0.035);   // the brim's shade on the brow and eyes
          diffuseColor.rgb *= mix(1.0, ao, near);
        }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n        roughnessFactor = clamp(roughnessFactor - gfxGloss * 0.22, 0.2, 1.0);');
  };
  m.customProgramCacheKey = () => 'skin';
  // the rim, the cheap occlusion, and light through an ear or a nostril from behind, reddened (gfx.js)
  return figure(m, { rim: 0.9, thin: 0.4, tint: [1.0, 0.42, 0.3] });
}

export function cloth(src, opts = {}) {
  const m = new THREE.MeshPhysicalMaterial({
    map: src.map, normalMap: src.normalMap, normalScale: new THREE.Vector2(1, 1),
    roughness: opts.roughness ?? 0.88, metalness: 0,
    sheen: opts.sheen ?? 1.0, sheenRoughness: 0.8, sheenColor: new THREE.Color(opts.sheenColor ?? 0x2a2a2a),
    color: opts.color ?? (src.color ? src.color.clone() : 0xffffff), side: THREE.DoubleSide,
  });
  m.name = src.name;
  return figure(m, { rim: 0.8, thin: 0.35 });
}

export function eyes(src) {
  // the MakeHuman eye carries a cornea layer that is clear in the texture's alpha: keep it see
  // through, with a hard clearcoat for the catch light that makes an eye read as wet
  return new THREE.MeshPhysicalMaterial({ map: src.map, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.03,
    transparent: true, alphaTest: 0.02, depthWrite: true, name: 'eyes' });
}

export function hair(src, color) {
  const m = new THREE.MeshStandardMaterial({
    map: src.map, alphaTest: 0.4, transparent: false, roughness: 0.6, color: color ?? 0xffffff,
    side: THREE.DoubleSide, alphaToCoverage: true,
  });
  m.name = src.name;
  // under headgear (headgear.js wornShade turns uGearOn on) the cards are not drawn: the skin draws
  // his hair below the rim instead, where the rim texture's blue says it may show
  const u = { uGearOn: { value: 0 }, uGearM: { value: new THREE.Matrix4() }, uGearRim: { value: null } };
  m.userData.u = u;
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>
        uniform mat4 uGearM; varying vec3 vGearP;`)
      .replace('#include <skinning_vertex>', `#include <skinning_vertex>
        vGearP = (uGearM * modelMatrix * vec4(transformed, 1.0)).xyz;`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
        uniform sampler2D uGearRim; uniform float uGearOn; varying vec3 vGearP;`)
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
        // under headgear none of the cards: the skin draws his hair as a short cropped fade below the
        // rim (materials skin). The cards' alpha cut a ragged edge across the nape
        if (uGearOn > 0.5) discard;`);
  };
  m.customProgramCacheKey = () => 'hair';
  return figure(m, { rim: 0.7 });
}

/* The club's name on the chest: the nickname in Barlow Condensed Black Italic (SIL OFL, fonts/),
   drawn on a canvas 4 to 1 and laid on the jersey as a decal (people.js sets the box, uniform() reads
   it in the bind pose, facing forward only). The font is fetched once: a canvas drawn before it lands
   is drawn again when it does. Without the font the words still draw, in the system's fallback. */
export const WORD_ASPECT = 4;
const WORD_W = 1024, WORD_H = WORD_W / WORD_ASPECT;
const KIT_FONT = 'ShutKitWords';
const words = new Map();
let fontLoaded = false;
function drawWords(e) {
  const cv = e.canvas, g = cv.getContext('2d');
  const fam = (fontLoaded ? `"${KIT_FONT}", ` : '') + '"Arial Narrow", Arial, sans-serif';
  g.clearRect(0, 0, WORD_W, WORD_H);
  g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  // the largest size that fits the width (a margin each side) and the cap height (most of the height)
  const pad = WORD_W * 0.03;
  g.font = `900 italic 200px ${fam}`;
  const m0 = g.measureText(e.text);
  const cap0 = m0.actualBoundingBoxAscent || 140;
  const size = 200 * Math.min((WORD_W - 2 * pad) / m0.width, (WORD_H * 0.8) / cap0);
  g.font = `900 italic ${size.toFixed(2)}px ${fam}`;
  if ('letterSpacing' in g) g.letterSpacing = `${(size * 0.03).toFixed(2)}px`;
  const m = g.measureText(e.text);
  const cap = m.actualBoundingBoxAscent || size * 0.7;
  g.fillStyle = '#ffffff';
  g.fillText(e.text, WORD_W / 2, WORD_H / 2 + cap / 2);
  e.tex.needsUpdate = true;
}
/** The words' texture for a text (drawn once per text, cached). */
export function wordsTexture(text) {
  if (words.has(text)) return words.get(text).tex;
  const canvas = document.createElement('canvas');
  canvas.width = WORD_W; canvas.height = WORD_H;
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.NoColorSpace; tex.anisotropy = 8; tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
  const e = { text, canvas, tex };
  words.set(text, e);
  drawWords(e);
  return tex;
}
if (typeof FontFace !== 'undefined' && typeof document !== 'undefined' && document.fonts) {
  const url = new URL('../fonts/barlowcondensed-900italic.woff2', import.meta.url).href;
  new FontFace(KIT_FONT, `url(${url}) format('woff2')`, { weight: '900', style: 'italic' }).load()
    .then((f) => { document.fonts.add(f); fontLoaded = true; for (const e of words.values()) drawWords(e); })
    .catch(() => { /* no font: the fallback stays */ });
}

/* The number on the jersey's front, for a club that wears one there (uniforms.js FRONT): the same
   heavy block figures as the back number, drawn 2 to 1 and laid on the jersey as a decal like the
   words. The canvas holds no colour, only which part is which: red the figure, green its outline
   (none when the club's has none), alpha the coverage, so the shader colours it from the kit. A new
   texture for each hitter: dress() frees it with his kit. */
export const FRONT_ASPECT = 2;
export function frontNumberTexture(text, outline) {
  const W = 256 * FRONT_ASPECT, H = 256, cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  const g = cv.getContext('2d');
  g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.lineJoin = 'round';
  // the largest size whose figures fill the height (an outline's width inside it) and fit the width
  const line = outline ? H * 0.07 : 0;
  g.font = '900 200px Arial Black, Arial, sans-serif';
  const m0 = g.measureText(text), cap0 = m0.actualBoundingBoxAscent || 145;
  const size = 200 * Math.min((W * 0.96 - line) / m0.width, (H * 0.96 - line) / cap0);
  g.font = `900 ${size.toFixed(2)}px Arial Black, Arial, sans-serif`;
  const cap = g.measureText(text).actualBoundingBoxAscent || size * 0.72;
  const y = H / 2 + cap / 2;
  if (outline) { g.lineWidth = line; g.strokeStyle = '#00ff00'; g.strokeText(text, W / 2, y); }
  g.fillStyle = '#ff0000'; g.fillText(text, W / 2, y);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.NoColorSpace; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  return t;
}

/* The uniform: the glTF's map is a trim mask in the body's UV layout (pipeline/uniform.py), not a
   colour. R is the jersey's piping, G the pants' side stripe, B the sock's white slot or the glove's
   back. The colours are the club's, set per team at run time (colors below, all THREE.Color), and a
   generic number is drawn into its own small canvas in the same UV layout (numberTexture). A fine
   fabric weave (tiled, its own texture) breaks up the flat colour. */
export function uniform(src, colors, opts = {}) {
  const mask = src.map;
  if (mask) { mask.colorSpace = THREE.NoColorSpace; mask.needsUpdate = true; }
  const m = new THREE.MeshPhysicalMaterial({
    roughness: opts.roughness ?? 0.82, metalness: 0, side: THREE.DoubleSide,
    sheen: 0.8, sheenRoughness: 0.75, sheenColor: new THREE.Color(0x303030),
    normalMap: opts.weaveNormal ?? null, normalScale: new THREE.Vector2(0.35, 0.35),
  });
  m.name = src.name;
  // gltfpack stores UVs quantized with a texture transform on the map: the mask is read through it
  if (mask) mask.updateMatrix();
  const u = {
    uMaskT: { value: mask ? mask.matrix.clone() : new THREE.Matrix3() },
    uMask: { value: mask }, uBase: { value: colors.base }, uTrim: { value: colors.trim ?? colors.base },
    uStripe: { value: colors.stripe ?? colors.base }, uSlot: { value: colors.slot ?? colors.base },
    uNumber: { value: opts.number ?? null }, uNumberColor: { value: colors.number ?? colors.trim ?? colors.base },
    uHasNumber: { value: opts.number ? 1 : 0 }, uWeave: { value: opts.weave ?? null }, uHasWeave: { value: opts.weave ? 1 : 0 },
    // the club's name on the chest: a decal in the bind pose, box = [x, y, w, h] in the mesh's own units
    uWords: { value: opts.words ? wordsTexture(opts.words.text) : null }, uHasWords: { value: opts.words ? 1 : 0 },
    uWordBox: { value: opts.words ? new THREE.Vector4(...opts.words.box) : new THREE.Vector4() },
    uWordCol: { value: opts.words ? new THREE.Color(opts.words.color) : new THREE.Color(0) },
    // the front number: a decal like the words, box = [x, y, w, h], its figure and outline colours
    uFront: { value: opts.front ? opts.front.tex : null }, uHasFront: { value: opts.front ? 1 : 0 },
    uFrontBox: { value: opts.front ? new THREE.Vector4(...opts.front.box) : new THREE.Vector4() },
    uFrontCol: { value: new THREE.Color(opts.front ? opts.front.color : 0) },
    uFrontLine: { value: new THREE.Color(opts.front && opts.front.outline ? opts.front.outline : 0) },
    // the cloth's folds (gfx.js foldsTexture: RG the slope, B the crease), tiled over the body's own uv
    // the knit's own relief (people.js hangs the normal map on the weave), and the jersey's buttons:
    // [x, the top one's y, the gap down to the next, radius] in the mesh's own units, five of them
    uWeaveN: { value: (opts.weave && opts.weave.userData.normal) || null }, uHasWeaveN: { value: opts.weave && opts.weave.userData.normal ? 1 : 0 },
    uBtn: { value: opts.buttons ? new THREE.Vector4(...opts.buttons) : new THREE.Vector4() },
    uFolds: { value: foldsTexture() }, uFoldK: { value: new THREE.Vector2(opts.foldRep ?? 3, opts.fold ?? 0.5) },
  };
  if (opts.front) m.userData.frontTex = opts.front.tex;
  m.userData.u = u;
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vUvU;\nuniform mat3 uMaskT;\nvarying vec3 vWordP, vWordN;\n#ifdef USE_COLLAR\nattribute float aCollar; varying float vCollar;\n#endif')
      .replace('#include <uv_vertex>', '#include <uv_vertex>\nvUvU = (uMaskT * vec3(uv, 1.0)).xy;\nvWordP = position; vWordN = normal;\n#ifdef USE_COLLAR\nvCollar = aCollar;\n#endif');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec2 vUvU;
        varying vec3 vWordP, vWordN;
        #ifdef USE_COLLAR
        varying float vCollar;
        #endif
        uniform sampler2D uMask, uNumber, uWeave, uWords, uFront;
        uniform vec3 uBase, uTrim, uStripe, uSlot, uNumberColor, uWordCol, uFrontCol, uFrontLine;
        uniform vec4 uWordBox, uFrontBox;
        uniform float uHasNumber, uHasWeave, uHasWords, uHasFront;
        uniform sampler2D uFolds, uWeaveN; uniform vec2 uFoldK; uniform float uHasWeaveN; uniform vec4 uBtn;
        vec3 gfxFold; float gfxWv;
        ${BUMP_GLSL}`)
      .replace('#include <map_fragment>', `
        // (the mask is small and soft: its edges are drawn where it crosses half, a pixel wide, so the
        // piping and the stripe are lines, not a smear)
        vec3 mk = texture2D(uMask, vUvU).rgb;
        vec3 mw = max(fwidth(mk) * 0.75, vec3(0.04));
        mk = smoothstep(0.5 - mw, 0.5 + mw, mk);
        if (uBtn.w > 0.0) {
          // down the jersey's front the mask's piping is a few soft pixels (it ran like wet paint): there
          // the two lines of the placket are drawn instead, straight, a button's width either side of the
          // buttons, from the hem to the point of the collar's V
          float pf = smoothstep(0.2, 0.6, normalize(vWordN).z), px_ = (vWordP.x - uBtn.x) / uBtn.w;
          float zone = pf * (1.0 - smoothstep(7.0, 9.0, abs(px_))) * (1.0 - smoothstep(uBtn.y + 2.5 * uBtn.z, uBtn.y + 2.9 * uBtn.z, vWordP.y));
          float pw = max(fwidth(px_), 0.05);
          float pipe = 1.0 - smoothstep(0.55 - pw, 0.55 + pw, abs(abs(px_) - 3.1));
          mk.r = mix(mk.r, pipe, zone);
        }
        #ifdef USE_COLLAR
        {
          // the collar's trim: a band along the jersey's own open edge at the neck (people.js collarOf),
          // a pixel sharp, in place of the mask's soft pixels anywhere near it
          float cpx = max(fwidth(vCollar), 1e-4);
          float band = 1.0 - smoothstep(0.02 - cpx, 0.02 + cpx, vCollar);
          mk.r = mix(mk.r, band, 1.0 - smoothstep(0.11, 0.15, vCollar));
        }
        #endif
        vec3 col = uBase;
        col = mix(col, uStripe, mk.g);
        col = mix(col, uSlot, mk.b);
        col = mix(col, uTrim, mk.r);
        if (uHasNumber > 0.5) col = mix(col, uNumberColor, texture2D(uNumber, vUvU).a);
        if (uHasWords > 0.5) {
          vec2 wt = (vWordP.xy - uWordBox.xy) / uWordBox.zw;
          vec2 inside = step(vec2(0.0), wt) * step(wt, vec2(1.0));
          float facing = smoothstep(0.2, 0.6, normalize(vWordN).z);   // the front, turned up to about 70 degrees
          col = mix(col, uWordCol, texture2D(uWords, wt).a * inside.x * inside.y * facing);
        }
        if (uHasFront > 0.5) {
          vec2 ft = (vWordP.xy - uFrontBox.xy) / uFrontBox.zw;
          vec2 fin = step(vec2(0.0), ft) * step(ft, vec2(1.0));
          vec4 fn = texture2D(uFront, ft);
          float facingF = smoothstep(0.2, 0.6, normalize(vWordN).z);
          col = mix(col, mix(uFrontLine, uFrontCol, fn.r / max(1e-3, fn.r + fn.g)), fn.a * fin.x * fin.y * facingF);
        }
        if (uBtn.w > 0.0) {
          // the placket: five buttons down the front, each a disc lit in its middle with a dark edge and
          // a shade beside it, and the placket's own edge as a thin line beside them
          float fb = smoothstep(0.2, 0.6, normalize(vWordN).z);
          float bx = vWordP.x - uBtn.x, bk = clamp(floor((uBtn.y - vWordP.y) / uBtn.z + 0.5), 0.0, 4.0);
          float bd = length(vec2(bx, vWordP.y - (uBtn.y - bk * uBtn.z))) / uBtn.w;
          float disc = 1.0 - smoothstep(0.8, 1.0, bd);
          col *= 1.0 - 0.3 * (1.0 - smoothstep(1.0, 1.7, bd)) * (1.0 - disc) * fb;
          col = mix(col, mix(uBase * 0.62, uBase * 1.04, smoothstep(0.95, 0.35, bd)), disc * fb);
          col *= 1.0 - 0.45 * disc * fb * (1.0 - smoothstep(0.1, 0.22, abs(bd - 0.32)));   // (its holes' ring)
          float inRun = step(uBtn.y - 4.8 * uBtn.z, vWordP.y) * step(vWordP.y, uBtn.y + 1.6 * uBtn.z);
          col *= 1.0 - 0.2 * (1.0 - smoothstep(0.0, 0.3, abs(bx / uBtn.w - 2.1))) * fb * inRun;
        }
        gfxWv = uHasWeave > 0.5 ? texture2D(uWeave, vUvU * 48.0).r : 0.5;
        col *= 0.88 + 0.24 * gfxWv;
        // the folds: a crease is darker (it sees less sky), and the normal leans down its sides below
        gfxFold = texture2D(uFolds, vUvU * uFoldK.x).rgb;
        col *= 0.9 + 0.11 * smoothstep(0.25, 0.75, gfxFold.b);
        diffuseColor.rgb *= col;`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        normal = gfxBump(normal, -vViewPosition, vUvU * uFoldK.x, (gfxFold.xy * 2.0 - 1.0) * uFoldK.y);
        if (uHasWeaveN > 0.5) normal = gfxBump(normal, -vViewPosition, vUvU * 48.0, (texture2D(uWeaveN, vUvU * 48.0).xy * 2.0 - 1.0) * 0.55);`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = clamp(roughnessFactor + (gfxWv - 0.5) * 0.2 - (gfxFold.b - 0.5) * 0.08, 0.3, 1.0);`);
  };
  if (opts.collar) m.defines = { ...(m.defines || {}), USE_COLLAR: '' };
  m.customProgramCacheKey = () => 'uniform';
  // cloth lets a little of the sun through from behind
  return figure(m, { rim: 1, thin: opts.thin ?? 0.45 });
}

/** A plain coloured cloth (the undershirt, the belt). */
export function plain(name, color, opts = {}) {
  const m = new THREE.MeshPhysicalMaterial({ color, roughness: opts.roughness ?? 0.8, metalness: 0, side: THREE.DoubleSide,
    sheen: opts.sheen ?? 0.6, sheenRoughness: 0.7, sheenColor: new THREE.Color(0x202020), clearcoat: opts.clearcoat ?? 0, clearcoatRoughness: 0.4 });
  m.name = name;
  return figure(m, { rim: opts.clearcoat ? 1.2 : 0.85 });
}

/** The number on the back: his real one where looks.js has it (else the hash's), drawn on the jersey's
    number patch (its UVs are flat, 0.3 m square, seen from behind). Club colour, outlined in the
    jersey's base colour the way a sewn number is. */
export function numberMaterial(text, color, outline, src) {
  const S = 512, cv = document.createElement('canvas');
  cv.width = cv.height = S;
  const g = cv.getContext('2d');
  const px = S / 0.3;                                   // pixels per metre on the jersey
  g.font = `900 ${Math.round(0.2 * px)}px Arial Black, Arial, sans-serif`;
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.lineJoin = 'round'; g.lineWidth = 0.012 * px;
  g.strokeStyle = '#' + outline.getHexString(); g.strokeText(text, S / 2, S / 2);
  g.fillStyle = '#' + color.getHexString(); g.fillText(text, S / 2, S / 2);
  // sewn on: a row of stitches just inside the figure's edge, and the twill's faint diagonal
  g.save();
  g.lineWidth = 0.0035 * px; g.setLineDash([0.006 * px, 0.004 * px]); g.strokeStyle = 'rgba(0,0,0,0.3)';
  g.strokeText(text, S / 2, S / 2);
  g.globalCompositeOperation = 'source-atop'; g.setLineDash([]); g.lineWidth = 1; g.strokeStyle = 'rgba(0,0,0,0.07)';
  for (let i = -S; i < S; i += 5) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + S, S); g.stroke(); }
  g.restore();
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.anisotropy = 8;
  if (src && src.map) { t.offset.copy(src.map.offset); t.repeat.copy(src.map.repeat); t.rotation = src.map.rotation; t.center.copy(src.map.center); }
  const m = new THREE.MeshPhysicalMaterial({ map: t, alphaTest: 0.5, transparent: false, roughness: 0.7, side: THREE.DoubleSide,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  m.name = 'number';
  return figure(m, { rim: 0.6 });
}
