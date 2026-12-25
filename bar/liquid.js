/* Run The Pub: what is in the glass. The stream, the surface, the foam and the bubbles of the pour up close (pov.js), a kind at a time.
 *
 * Drawing only. It is told how full the glass is and gives nothing back. THE LEVEL IS THE SIM'S: every wave here goes up as much as it goes down, and at the
 * glass, where the rings are, no wave is taller than WALL. (WHY.md) */
import * as THREE from './three.min.js?v=1';

export const WALL = 0.009;   // the most the surface stands off its level at the glass. A ring on a pint is drawn 0.06 tall, on a wine glass or a shot 0.03 (THIN_RINGS in pov.js)
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/* how each kind behaves. `head` the most foam a pour makes, `keep` how much of it stays, `tau` seconds to get there, `beads` strings of bubbles, `thick` 0 (water) to 1 (syrup) */
const BEER = { head: 0.12, keep: 0.6, tau: 4, beads: 6, thick: 0.05, clear: 0.9, foam: 0xfff4e0 };
const HOW = {
  lager: BEER, pils: { ...BEER, beads: 8 }, light: { ...BEER, head: 0.09, keep: 0.45, beads: 8, clear: 0.84 }, gusgold: BEER,
  amber: { ...BEER, foam: 0xf8e4c4 }, ipa: { ...BEER, keep: 0.7, foam: 0xfcecd0 }, wheat: { ...BEER, head: 0.15, keep: 0.75, beads: 4, clear: 0.97 },
  dark: { ...BEER, foam: 0xe6cba0, beads: 4, clear: 0.97 }, stout: { ...BEER, head: 0.13, keep: 0.85, tau: 7, beads: 0, clear: 1, foam: 0xe4c99c, cascade: 1 },
  cider: { ...BEER, head: 0.05, keep: 0.12, tau: 1.2, beads: 9, clear: 0.82 }, sour: { ...BEER, head: 0.08, keep: 0.4, foam: 0xffdccf },
};
const FIZZY = { cola: 1, soda: 1, tonic: 1, gingerale: 0.9, gingerbeer: 0.9, bubbly: 0.8 };
const THICK = { syrup: 1, triplesec: 0.6, campari: 0.6, aperol: 0.55, coffee: 0.7, sweetverm: 0.4, dryverm: 0.25, bitters: 0.4 };
export function howOf(id, D) {
  if (D.kind === 'beer') return HOW[id] || BEER;
  if (D.kind === 'wine') return D.fizz ? { head: 0.05, keep: 0, tau: 0.7, beads: 3, fine: 1, thick: 0.05, foam: 0xfffbf0, ring: 1 } : { head: 0, keep: 0, tau: 1, beads: 0, thick: 0.25, legs: 0.6, foam: 0xffffff };
  if (D.kind === 'mixed' || D.kind === 'cocktail') return { head: 0.03, keep: id === 'espresso' ? 0.9 : D.how === 'shake' ? 0.5 : 0, tau: 1.1, beads: 0, thick: 0.15, legs: D.how === 'stir' ? 0.6 : 0, foam: id === 'espresso' ? 0xc89058 : 0xffffff, shaken: D.how === 'shake', mix: id !== 'espresso' };
  return { head: 0, keep: 0, tau: 1, beads: 0, thick: 0.4, legs: 1, foam: 0xffffff };   // spirits, neat or on a cube
}

/* a weight on a spring, for whatever sways: exact however long the frame was */
export class Spring {
  constructor(freq, damp) { this.w = freq; this.z = damp; this.x = 0; this.v = 0; }
  step(dt, to = 0) { const w = this.w, z = this.z * w, d = Math.sqrt(w * w - z * z), e = Math.exp(-z * dt), c = Math.cos(d * dt), n = Math.sin(d * dt) / d, x = this.x - to, v = this.v;
    this.x = to + e * (x * c + (v + z * x) * n); this.v = e * (v * c - (z * v + w * w * x) * n); return this.x; }
  clear() { this.x = this.v = 0; }
}

const after = (s, at, add) => { if (!s.includes(at)) throw new Error('no ' + at); return s.replace(at, at + '\n' + add); };
/* THE SHAPE OF THE SURFACE, for whoever draws it: the disc on top and the drink's side against the glass. `q` is where, 1 at the glass. The tilt, the bob and
   the ring round the hole each come to nothing over the whole of it */
const SHAPE = `
uniform float uT, uLvl, uRad, uChurn, uDip, uBob, uHead, uFizz, uLite, uRing, uBody; uniform vec2 uSlosh, uHit; uniform vec3 uFoamC;
float h2(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1.0, 0.0)), f.x), mix(h2(i + vec2(0.0, 1.0)), h2(i + vec2(1.0, 1.0)), f.x), f.y); }
float rise(vec2 q) {
  float d2 = dot(q, q), d = length(q - uHit), in1 = 1.0 - min(1.0, d2);
  return dot(q, uSlosh) + uBob * (1.0 - 2.0 * d2) + sin(d * 17.0 - uT * 21.0) * exp(-d * 2.0) * (uHead > 0.01 ? 0.004 : 0.009) * uChurn * (0.3 + 0.7 * in1)
    + uDip * in1 * (0.42 * exp(-(d - 0.36) * (d - 0.36) * 40.0) - exp(-d * d * 26.0));
}
/* bubbles packed together, all sizes: x how far into one, y how far from the wall between two, z which */
vec3 cells(vec2 p) { vec2 i = floor(p), f = p - i; float a = 9.0, b = 9.0, n = 0.0; for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++) { vec2 g = vec2(float(x), float(y)), k = i + g; float s = h2(k + 31.0), d = length(g + 0.15 + 0.7 * vec2(h2(k), h2(k + 17.0)) - f) - 0.42 * s * s; if (d < a) { b = a; a = d; n = s; } else if (d < b) b = d; } return vec3(a, b - a, n); }
/* foam: fine all over, with bigger bubbles where \`big\` says. Each is round: lit on its top left, in its own shade underneath, dark where three meet */
float froth(vec2 p, float big) {
  if (uLite > 0.5) return 0.95 + 0.1 * vn(p * 90.0) - 0.05 * big;
  vec3 a = cells(p * 100.0), b = cells(p * 44.0 + 7.0); float fine = 0.97 + 0.07 * smoothstep(0.35, -0.15, a.x) - 0.1 * smoothstep(0.2, 0.0, a.y) * a.z;
  float open = smoothstep(0.05, 0.0, b.x - 0.32) * step(0.62 - 0.5 * big, b.z), bub = 0.86 + 0.2 * smoothstep(0.02, 0.3, b.x) + 0.16 * smoothstep(0.12, 0.0, abs(b.x + 0.12));
  return mix(fine, bub, open * smoothstep(0.1, 0.5, big));
}
`;

/* the drink's side: what the light does in it, the foam on it, the colour going in, a stout falling down its own glass, and above the level what clings there */
const SIDE_1 = `
uniform float uFloor, uClear, uInkK, uSink, uCas, uDark, uFilm, uLegs; uniform vec3 uInk; varying vec3 vL; float gFoam = 0.0, gUp = 0.0, gLine = 0.0, gThin = 0.0;
`;
const SIDE_2 = `
{
  float ang = atan(vL.x, vL.z), foamy = smoothstep(0.004, 0.016, uHead); float thickly = foamy * uBody; vec2 dir = normalize(vL.xz + 1e-5), uv = vec2(ang * uRad, vL.y - uLvl);
  float top = uLvl + rise(dir) + foamy * 0.006 * (vn(vec2(ang * 13.0, 3.0)) - 0.5), ab = vL.y - top, px = max(fwidth(vL.y), 0.0004), low = clamp((top - vL.y) / max(0.05, top - uFloor), 0.0, 1.0);
  vec3 c = diffuseColor.rgb; float al = uClear;
  gUp = 1.0 - low;
  /* a colour on its way in: it falls in curls and spreads, and what is heavy lies on the bottom a while */
  if (uInkK > 0.004) { float w = vn(vec2(ang * 1.7 + 3.0, vL.y * 5.0 + uT * 0.5)), k = smoothstep(0.42, 0.78, 0.6 * vn(vec2(ang * 3.0 + w * 2.4, vL.y * 6.0 + uT * 1.1)) + 0.4 * vn(vec2(ang * 7.0 - w * 3.0, vL.y * 13.0 + uT * 1.7))); c = mix(c, uInk, uInkK * k * 0.8); }
  c = mix(c, uInk, uSink * smoothstep(0.75, 1.0, low + 0.08 * vn(vec2(ang * 4.0, uT * 0.3))));
  /* THE CASCADE: the glass is brown with bubbles going down it, and clears from the bottom */
  if (uCas > 0.0) {
    float edge = smoothstep(-0.14, 0.1, gUp - uDark + 0.12 * (vn(vec2(ang * 5.0, uT * 0.7)) - 0.5)), wave = vn(vec2(ang * 3.0, vL.y * 8.0 + uT * 1.5)), fall = vn(vec2(ang * 26.0, vL.y * 7.0 + uT * 2.6)), grain = h2(floor(vec2(ang * 60.0, vL.y * 150.0 + uT * 40.0)));
    c = mix(c, uFoamC * vec3(0.62, 0.47, 0.34), uCas * edge * clamp(0.18 + 0.75 * wave * wave + 0.5 * (fall - 0.4) + 0.12 * (grain - 0.5) + 0.35 * gUp * gUp, 0.0, 0.9));
  }
  /* THE HEAD, seen through the glass: no line where it meets the beer. It is thrown about while you pour, and thins from below */
  float lump = vn(vec2(ang * 4.0, uT * 0.25)) * 0.6 + vn(vec2(ang * 11.0 + 5.0, uT * 0.4)) * 0.4 - 0.5, under = uLvl - uHead * (1.0 + 0.5 * lump) - 0.03 * uChurn * vn(vec2(ang * 9.0, uT * 5.0)), soft = 0.006 + 0.1 * uHead + 0.045 * uChurn;
  gFoam = thickly * smoothstep(-soft, soft * 0.45, vL.y - under);
  if (gFoam > 0.01 || uFilm > 0.0) {
    float up = clamp((vL.y - under) / max(0.01, uHead), 0.0, 1.0), f = froth(uv, clamp(0.25 + 0.9 * smoothstep(0.55, 1.0, up) - 0.35 * uChurn, 0.0, 1.0));
    gThin = 1.0 - smoothstep(0.0, 0.75, up);
    vec3 fc = uFoamC * f * (0.88 + 0.12 * up); fc = mix(fc, fc * (0.45 + 0.75 * c / max(0.05, max(c.r, max(c.g, c.b)))), 0.55 * gThin);
    c = mix(c, fc, gFoam); al = mix(al, 1.0, gFoam);
  }
  /* the drink climbs the glass a little where they meet, and the light catches it there */
  gLine = (1.0 - foamy) * smoothstep(0.02, 0.004, -ab);
  /* ABOVE THE LEVEL: legs run down behind a spirit, a little lace stays behind foam */
  float film = 0.0;
  if (ab > 0.0 && uFilm > 0.0) {
    float lane = ang * uRad * 30.0 + 0.5 * vn(vec2(ang * 5.0, 1.0)), id = floor(lane), drop = uFilm * (0.35 + 0.65 * h2(vec2(id, 5.0))), at = drop * fract(h2(vec2(id, 9.0)) + uT * (0.05 + 0.05 * h2(vec2(id, 2.0)))), across = abs(fract(lane) - 0.5);
    float leg = smoothstep(0.32, 0.05, across) * step(ab, drop - at * 0.6) * (0.35 + 0.65 * smoothstep(0.022, 0.0, abs(ab - max(0.0, drop - at))));
    float wet = smoothstep(uFilm * 1.05, uFilm * 0.7, ab);
    film = uLegs > 0.0 ? uLegs * wet * (0.10 + 0.5 * leg) : foamy * wet * 0.75 * smoothstep(0.5, 0.72, vn(vec2(ang * 12.0, vL.y * 60.0)) * 0.6 + 0.4 * vn(vec2(ang * 30.0, vL.y * 110.0)));
    if (uLegs == 0.0) { c = uFoamC; gFoam = 1.0; }
  }
  float in1 = 1.0 - smoothstep(0.0, 2.0 * px, ab);
  diffuseColor = vec4(c, mix(film, al, in1)); gLine *= in1;
  if (diffuseColor.a < 0.01) discard;
}
`;
const SIDE_3 = `
{
  float e = abs(dot(normalize(normal), normalize(vViewPosition))); vec3 c = diffuseColor.rgb; float hi = max(c.r, max(c.g, c.b)), sat = (hi - min(c.r, min(c.g, c.b))) / max(hi, 0.02), side = dot(normal, normalize((viewMatrix * vec4(1.0, 0.0, 0.25, 0.0)).xyz));
  /* the lamps behind come through it: bright in the middle, a band near each edge where the glass bends them, dark at the very edge */
  float bend = smoothstep(0.0, 0.3, e) * (0.5 + 0.5 * smoothstep(0.35, 0.95, e)) + 0.5 * exp(-pow((e - 0.36) * 9.0, 2.0)), lift = 0.7 + 0.45 * exp(-pow((gUp - 0.3) * 1.9, 2.0));
  vec3 deep = pow(c, vec3(0.95, 1.5, 2.1) * (1.75 - 0.75 * smoothstep(0.2, 0.95, e) * lift)), thru = (deep * 0.72 + 0.12 * c * sat) * bend * lift * uClear * uClear + pow(c, vec3(1.0, 1.15, 1.5)) * (1.0 - uClear) * (0.26 + 0.9 * exp(-pow((e - 0.3) * 6.0, 2.0)));
  thru += vec3(1.0, 0.62, 0.3) * c * 0.35 * smoothstep(0.55, 0.95, side) + vec3(1.0, 0.3, 0.55) * (0.15 + c) * 0.12 * smoothstep(0.55, 0.95, -side);
  totalEmissiveRadiance += mix(thru, c * (0.16 + 0.12 * gThin), gFoam) + gLine * (0.12 + 0.6 * c);
  diffuseColor.a = mix(max(diffuseColor.a, (0.35 + 0.4 * uClear) * smoothstep(0.45, 0.05, e) * step(0.3, diffuseColor.a)), 1.0, gLine * 0.75);
  diffuseColor.rgb *= mix(0.34 * uClear * uClear, 1.0, gFoam);
}
`;
/* the top of it */
const TOP_1 = 'uniform float uClear; varying vec2 vQ; float gFm = 0.0, gRim = 0.0;\n';
const TOP_2 = `
{
  float r = length(vQ), d = length(vQ - uHit), foamy = smoothstep(0.004, 0.016, uHead); vec2 p = vQ * uRad; vec3 c = diffuseColor.rgb;
  gRim = smoothstep(0.86, 0.97, r);
  /* foam all over, or the last of a fizz drawing back to the glass */
  float raft = uRing * smoothstep(0.86, 0.95, r + 0.05 * vn(p * 40.0)) + uFizz * smoothstep(1.02 - uFizz * 0.9, 1.1 - uFizz * 0.8, r * 0.75 + 0.45 * vn(p * 22.0 + 4.0));
  float hole = 1.0 - (1.0 - uBody) * 1.3 * smoothstep(0.35, -0.05, cells(p * 75.0 + 3.0).x); gFm = max(foamy * clamp(hole, 0.0, 1.0), clamp(raft, 0.0, 1.0) * smoothstep(0.32, 0.12, cells(p * 85.0).x - 0.1));
  float turn = uChurn * 0.8 * exp(-d * 3.0), f = froth(mat2(cos(turn), -sin(turn), sin(turn), cos(turn)) * p, clamp(0.3 + 0.8 * vn(p * 14.0) - 0.4 * uChurn + 0.4 * gRim, 0.0, 1.0));
  vec3 fc = uFoamC * f * (0.9 + 0.14 * vn(p * 9.0 + 3.0)) * (1.0 - 0.1 * gRim); fc = mix(fc, c * 1.1, 0.75 * uChurn * exp(-d * d * 55.0) * (0.55 + 0.45 * sin(d * 30.0 - uT * 21.0 + 5.0 * vn(p * 50.0))));
  diffuseColor.rgb = mix(c * (0.55 + 0.25 * r), fc, gFm); diffuseColor.a = max(mix(0.5 + 0.48 * uClear, 1.0, gFm), gRim * 0.9);
}
`;
const TOP_3 = 'totalEmissiveRadiance += mix(diffuseColor.rgb * (0.1 + 0.5 * gRim), diffuseColor.rgb * 0.1, gFm);\n';

/* A BUBBLE is a flat dot turned to you: a bright rim, clear in the middle, a spark at the top and the light of the drink at the bottom.
   Its matrix carries where it is, how big, how plain to see, and how far the glass is in front of it: it is drawn over the drink, and still behind a ring */
function bubbleMat(U) {
  return new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: U,
    vertexShader: `varying vec2 vU; varying float vA, vS; void main() { vU = position.xy; vA = instanceMatrix[0][1]; vec4 m = modelViewMatrix * vec4(instanceMatrix[3].xyz, 1.0); float r = instanceMatrix[0][0], one = -m.z * 0.0011; vS = clamp(r / one - 1.0, 0.0, 1.0); vA *= min(1.0, r / one + 0.15); m.xy += position.xy * max(r, one); vec3 to = normalize(-m.xyz); vec4 at = projectionMatrix * vec4(m.xyz + to * instanceMatrix[0][2] / max(0.3, dot(to, modelViewMatrix[2].xyz)), 1.0); gl_Position = projectionMatrix * m; gl_Position.z = at.z / at.w * gl_Position.w; }`,
    fragmentShader: `varying vec2 vU; varying float vA, vS; uniform vec3 uBub; void main() { float d = length(vU); if (d > 1.0) discard; float rim = smoothstep(0.45, 0.85, d) * smoothstep(1.0, 0.88, d), spark = smoothstep(0.4, 0.12, length(vU - vec2(-0.3, 0.38))), belly = smoothstep(0.95, 0.4, length(vU - vec2(0.12, -0.5))) * 0.35;
      float a = mix(smoothstep(1.0, 0.5, d) * 0.85, 0.1 + rim * 0.75 + spark + belly, vS); gl_FragColor = vec4(mix(uBub, vec3(1.0), 0.35 + 0.65 * spark), min(1.0, a) * vA);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` });
}

/* A GLASS IN THE ROOM. All of them are one mesh, and a glass is as tall as its drink is full. With this paint it stands whole, the drink goes down in it, a beer has
   its head and leaves its lace, and nothing is drawn that was not. A beer says so in its colour (2 is added to its red). The paint goes on when its shader is made
   and no glass is out, or in ten seconds if one always is */
export function* roomGlass(w, mesh, cols, cfg, scene, camera, wait) {
  const was = mesh.material, m = was.clone(); m.customProgramCacheKey = () => 'liqroom';
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = after(after(sh.vertexShader, '#include <common>', 'varying vec3 vG;'), '#include <begin_vertex>', '#ifdef USE_INSTANCING\nfloat gF = length(instanceMatrix[1].xyz) / length(instanceMatrix[0].xyz);\n#else\nfloat gF = 1.0;\n#endif\nvG = vec3(position.y / 0.16, gF, step(dot(normal.xz, position.xz), -0.0001) + step(0.7, normal.y) * step(position.y, 0.1)); transformed.y /= max(gF, 0.02);');
    sh.fragmentShader = after(after(after(sh.fragmentShader, '#include <common>', 'varying vec3 vG; float gA = 0.0;'), '#include <color_fragment>', `
      { float k = floor(vColor.r * 0.5 + 0.01), lv = mix(0.02, 0.94, vG.y), y = vG.x, a = 1.0 - step(lv, y); vec3 c = diffuseColor.rgb - vec3(2.0 * k, 0.0, 0.0), foam = k > 1.5 ? vec3(0.72, 0.5, 0.27) : vec3(1.0, 0.88, 0.7);
        if (k > 0.5) c = mix(c, foam, max(smoothstep(0.06, 0.02, lv - 0.13 - 0.08 * vG.y + 0.04 - y), step(0.5, vG.z)));
        else if (vG.z > 0.5) c = c * 1.15 + 0.03;
        float lace = step(0.5, k) * step(0.35, fract(y * 5.0 + 0.2)) * step(y, 0.92) * (0.5 + 0.5 * sin(vG.x * 90.0)); vec3 g = mix(vec3(0.62, 0.68, 0.7), foam, lace);
        diffuseColor.rgb = mix(g, c, a); diffuseColor.a = mix(0.24 + 0.4 * lace, diffuseColor.a, a); gA = a; }`), '#include <emissivemap_fragment>', 'totalEmissiveRadiance += diffuseColor.rgb * diffuseColor.rgb * 0.22 * gA;');
  };
  const wear = (f) => { mesh.material = m; try { f(); } finally { mesh.material = was; } };
  wear(() => w.build(mesh, camera, scene)); yield; yield* w.made(); wear(() => w.draw(scene, camera, [mesh])); yield;
  for (const t = performance.now(); wait() && performance.now() - t < 1e4;) yield 'wait';
  if (was.envMap !== m.envMap) return;   // the shine came off meanwhile: a phone short of breath keeps the plain one
  for (const id in cfg.drinks) if (cfg.drinks[id].kind === 'beer') cols[id].r += id === 'stout' || id === 'dark' ? 4 : 2;
  if (cols.green) cols.green.r += 2;
  mesh.material = m;
}

export function createLiquid({ scene, glassG, lite, calm }) {
  const f = (v) => ({ value: v }), V2 = () => f(new THREE.Vector2()), Col = (c) => f(new THREE.Color(c));
  const U = { uT: f(0), uLvl: f(0.04), uRad: f(0.2), uChurn: f(0), uDip: f(0), uBob: f(0), uHead: f(0), uFizz: f(0), uLite: f(lite ? 1 : 0), uRing: f(0), uBody: f(1), uSlosh: V2(), uHit: V2(), uFoamC: Col(0xfff4e0),
    uFloor: f(0.03), uClear: f(0.9), uInkK: f(0), uSink: f(0), uCas: f(0), uDark: f(0), uFilm: f(0), uLegs: f(0), uInk: Col(0xffffff), uBub: Col(0xfff8e0) };
  const ZERO = f(0), patch = (m, key, fn) => { m.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, U); fn(sh); }; m.customProgramCacheKey = () => key; return m; };

  /* ---------------------------------------------------------------- the drink, its top, its ice */
  const mat = patch(new THREE.MeshPhysicalMaterial({ color: 0xf2c14e, roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.05, transparent: true }), 'liqside', (sh) => {
    sh.vertexShader = after(after(sh.vertexShader, '#include <common>', 'varying vec3 vL;'), '#include <begin_vertex>', 'vL = position;');
    sh.fragmentShader = after(after(after(sh.fragmentShader, '#include <common>', SHAPE + SIDE_1), '#include <color_fragment>', SIDE_2), '#include <emissivemap_fragment>', SIDE_3);
  });
  const topMat = patch(new THREE.MeshPhysicalMaterial({ color: 0xf6d27a, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.08, transparent: true }), 'liqtop', (sh) => {
    sh.vertexShader = after(after(after(sh.vertexShader, '#include <common>', SHAPE + 'varying vec2 vQ;'), '#include <beginnormal_vertex>', `{ vec2 q = position.xz; float e = 0.05, a = rise(q); objectNormal = normalize(vec3((a - rise(q + vec2(e, 0.0))) / e, uHead > 0.01 ? 2.6 : 1.5, (a - rise(q + vec2(0.0, e))) / e)); }`),
      '#include <begin_vertex>', 'vQ = position.xz; { float r2 = dot(vQ, vQ), foamy = smoothstep(0.004, 0.016, uHead); transformed.y += rise(vQ) + foamy * (0.006 * r2 * (vn(vec2(atan(vQ.x, vQ.y) * 13.0, 3.0)) - 0.5) + 0.02 * uHead / 0.1 * (1.0 - r2) + 0.006 * (vn(vQ * 5.0) - 0.5) * (1.0 - r2)); }');
    sh.fragmentShader = after(after(after(sh.fragmentShader, '#include <common>', SHAPE + TOP_1), '#include <color_fragment>', TOP_2), '#include <emissivemap_fragment>', TOP_3);
  });
  const disc = (() => { const R = 12, A = 48, p = [0, 0, 0], ix = [];
    for (let r = 1; r <= R; r++) for (let a = 0; a < A; a++) { const t = a / A * Math.PI * 2; p.push(Math.sin(t) * r / R, 0, Math.cos(t) * r / R); }
    for (let a = 0; a < A; a++) ix.push(0, 1 + a, 1 + (a + 1) % A);
    for (let r = 1; r < R; r++) for (let a = 0; a < A; a++) { const s = 1 + (r - 1) * A, i = s + a, j = s + (a + 1) % A; ix.push(i, i + A, j + A, i, j + A, j); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(p.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setIndex(ix); return g; })();
  const surface = new THREE.Mesh(disc, topMat); surface.renderOrder = 2; surface.frustumCulled = false; glassG.add(surface);
  /* clear ice: its edges catch the light and its middle is cracked and white. In the drink it takes the drink's colour (it is drawn first, and the drink over it) */
  const iceMat = patch(new THREE.MeshPhysicalMaterial({ color: 0xe8f4ff, roughness: 0.12, transparent: true, opacity: 0.6, clearcoat: 1 }), 'liqice', (sh) => {
    sh.vertexShader = after(after(sh.vertexShader, '#include <common>', 'varying vec3 vI;'), '#include <begin_vertex>', 'vI = position;');
    sh.fragmentShader = after(after(after(sh.fragmentShader, '#include <common>', SHAPE + 'varying vec3 vI;'), '#include <color_fragment>', `vec3 iq = abs(vI) * 2.0; float iMid = max(min(iq.x, iq.y), max(min(iq.y, iq.z), min(iq.x, iq.z))), iE = smoothstep(0.72, 0.97, iMid), iC = smoothstep(0.55, 0.9, vn(vI.xy * 7.0 + 3.0) * 0.5 + vn(vI.zy * 9.0) * 0.5) * (1.0 - iMid * iMid);
      diffuseColor.a = 0.26 + 0.5 * iE + 0.45 * iC;`), '#include <emissivemap_fragment>', 'totalEmissiveRadiance += diffuse * (0.03 + 0.28 * iE + 0.1 * iC);');
  });
  const cubeGeo = (() => { /* a cube with its corners taken off */ const g = new THREE.BoxGeometry(1, 1, 1, 4, 4, 4), p = g.attributes.position, v = new THREE.Vector3(), c = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); c.copy(v).clampScalar(-0.36, 0.36); v.sub(c); if (v.lengthSq() > 0) v.setLength(0.14); v.add(c); p.setXYZ(i, v.x, v.y, v.z); } g.computeVertexNormals(); return g; })();

  /* ---------------------------------------------------------------- the stream: one tube, laid along its fall in the shader. It thins as it speeds up, and beads where it ends */
  const F = { uA: f(new THREE.Vector3()), uD: V2(), uFall: V2(), uTm: f(0.1), uR0: f(0.024), uSpan: V2(), uSlow: f(0) };
  const streamMat = new THREE.MeshPhysicalMaterial({ color: 0xf2c14e, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.15, transparent: true, opacity: 0.9 });
  streamMat.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, F, { uT: U.uT });
    sh.vertexShader = after(after(after(sh.vertexShader, '#include <common>', `varying float vS; uniform vec3 uA; uniform vec2 uD, uFall, uSpan; uniform float uTm, uR0, uSlow, uT;
      vec3 along(float s) { float t = s * uTm, w = s * s * (1.0 - 0.7 * uSlow); return uA + vec3(uD.x * s + 0.010 * w * sin(uT * 23.0 - s * 6.0), -uFall.x * t - 0.5 * uFall.y * t * t, uD.y * s + 0.008 * w * cos(uT * 19.0 - s * 7.0)); }`),
      '#include <beginnormal_vertex>', `float sS = mix(uSpan.x, uSpan.y, 0.5 - position.y); vec3 sP = along(sS), sT = normalize(along(sS + 0.02) - sP), sX = normalize(cross(sT, vec3(0.0, 0.0, 1.0))), sZ = cross(sT, sX);
      float sF = uFall.x + uFall.y * uTm * sS, sR = uR0 * pow(uFall.x / sF, 0.5), sB = 0.5 - 0.5 * smoothstep(0.0, 0.45, min(uSpan.x > 0.0 ? sS - uSpan.x : 1.0, uSpan.y < 1.0 ? uSpan.y - sS : 1.0));
      sR *= 1.0 + (0.05 + sB) * sin(sS * 34.0 - uT * 42.0) * (1.0 - 0.6 * uSlow) + 0.35 * smoothstep(0.93, 1.0, sS);
      sR *= (uSpan.x > 0.0 ? sqrt(clamp((sS - uSpan.x) * 14.0, 0.0, 1.0)) : 1.0) * (uSpan.y < 1.0 ? sqrt(clamp((uSpan.y - sS) * 14.0, 0.0, 1.0)) : 1.0);
      objectNormal = normalize(sX * position.x + sZ * position.z); vS = sS;`), '#include <begin_vertex>', 'transformed = sP + objectNormal * sR;');
    sh.fragmentShader = after(after(sh.fragmentShader, '#include <common>', 'varying float vS;'), '#include <emissivemap_fragment>', '{ float e = abs(dot(normal, normalize(vViewPosition))); totalEmissiveRadiance += diffuseColor.rgb * (0.12 + 0.4 * diffuseColor.rgb) * (0.4 + 0.8 * e * e); diffuseColor.a = mix(1.0, diffuseColor.a, e) * smoothstep(0.0, 0.03, 1.0 - vS); }');
  }; streamMat.customProgramCacheKey = () => 'liqstream';
  const stream = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 10, 36, true), streamMat); stream.frustumCulled = false; stream.renderOrder = 1.5; stream.visible = false; scene.add(stream);

  /* splashes, the last drips, and what runs down the outside */
  const DROPS = 44, dropMat = new THREE.MeshStandardMaterial({ color: 0xf2c14e, roughness: 0.1, transparent: true, opacity: 0.9 });
  const drops = new THREE.InstancedMesh(new THREE.SphereGeometry(0.011, 8, 6), dropMat, DROPS); drops.frustumCulled = false; drops.renderOrder = 1.6; drops.count = 0; scene.add(drops);
  const dp = Array.from({ length: DROPS }, () => ({ life: 0 })), m4 = new THREE.Matrix4(), v3 = new THREE.Vector3(), q4 = new THREE.Quaternion(), s3 = new THREE.Vector3(), eu = new THREE.Euler(), UP = new THREE.Vector3(0, 1, 0);
  let seed = 1; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const spawn = (o) => { const d = dp.find(o => o.life <= 0); if (d) Object.assign(d, { life: 0.6, s: 1, wall: 0, drip: 0 }, o); };

  /* ---------------------------------------------------------------- the bubbles: one call, whoever is in them. A bubble starts from nothing and ends by bursting, so none is ever seen to jump */
  const MAX = lite ? 46 : 130, bubbles = new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 2), bubbleMat(U), MAX); bubbles.frustumCulled = false; bubbles.renderOrder = 4; bubbles.count = 0; glassG.add(bubbles);
  const bb = Array.from({ length: MAX }, () => ({ on: 0 })), blow = (o) => { const b = bb.find(q => !q.on); if (b) Object.assign(b, { on: 1, k: 'rise', x: 0, y: 0, z: 0, r: 0.005, age: 0, vx: 0, vy: 0, vz: 0, v: 0.4, grow: 0, ph: rnd() * 6.28, end: 0, wait: 0, ice: -1 }, o); return !!b; };

  /* ---------------------------------------------------------------- what moves */
  const sx = new Spring(13, 0.1), sz = new Spring(12, 0.1), bob = new Spring(17, 0.13), dip = new Spring(20, 0.45), CALM = calm ? 0.3 : 1;
  let how = BEER, rAt = () => 0.2, floor = 0.04, sites = [], acc = { bead: 0, plume: 0, splash: 0, cas: 0, kick: 0 }, head = 0, peak = 0, fizz = 0, gas = 0, was = false, landed = false, front = 0, tail = 1, falling = false, drips = 0, dripT = 0, film = 0, ink = 0, sink = 0, dark = 0, thickNow = 0, cubes = null, empty = true, lastR = 0.024;
  const lip = new THREE.Vector3(), cols = { a: new THREE.Color(), b: new THREE.Color(), hsl: {} };

  /* a new glass on the bar */
  function set(id, D, radiusAt, floorAt) {
    how = howOf(id, D); rAt = radiusAt; floor = floorAt; U.uFoamC.value.set(how.foam); U.uFloor.value = floor; U.uCas.value = how.cascade || 0; U.uLegs.value = how.legs || 0; U.uRing.value = 0; U.uBody.value = how.mix && !how.shaken ? 0.62 : 1;
    const lens = (c) => { for (const s of [sx, sz, bob]) s.z = c; }; lens(0.16 + how.thick * 0.3);
    /* bubbles come off the same few scratches in the glass every time */
    seed = 7 + id.length * 31 + id.charCodeAt(0); sites = []; const bowl = rAt(floor + 0.01) < 0.06;
    for (let i = 0; i < how.beads; i++) { const a = -1.3 + 2.6 * (i + 0.5 * rnd()) / how.beads, wall = i % 3 === 1 && !bowl, y = wall ? floor + 0.06 + rnd() * 0.25 : floor + 0.012 + (bowl ? 0.02 : 0), r = wall ? 0.9 : bowl ? 0.5 : 0.35 + rnd() * 0.5; sites.push({ x: Math.sin(a) * r, z: Math.cos(a) * r, y, every: (how.fine ? 0.05 : 0.13) * (0.8 + rnd() * 0.7), t: rnd() * 0.2 }); }
    reset(); for (const d of dp) d.life = 0; falling = false; drips = 0; was = false;
  }
  function reset() { for (const b of bb) b.on = 0; for (const s of [sx, sz, bob, dip]) s.clear(); head = peak = fizz = gas = film = ink = sink = dark = 0; U.uChurn.value = 0; empty = true; landed = false; }

  /* `o`: dt, f how full, h the level in the glass, over the bench: at (the glass's foot), from and flow (the stream), r its width, gun; what runs (`ing`, `streamCol`), the mix (`parts`), `near` when the level is by its line */
  function update(o) {
    const { dt, f: full, h, from, at, flow } = o, R = rAt(h) * 0.94, top = at.y + Math.max(floor, h); U.uT.value += dt; if (U.uT.value > 900 && !flow) U.uT.value = 0;
    if (full <= 0.001 && !flow) { if (!empty) reset(); } else empty = false;
    const wet = full > 0.01, thick = o.ing ? THICK[o.ing] || (FIZZY[o.ing] ? 0 : 0.2) : how.thick;
    if (flow) thickNow = thick;

    /* THE STREAM falls: its front runs down to the drink, and when you let go its tail does */
    const G = 26 - 14 * thickNow, v0 = o.arc ? 1.1 : 2.4, drop = Math.max(0.02, from.y - top + Math.max(0, U.uDip.value) * 0.8), T = (Math.sqrt(v0 * v0 + 2 * G * drop) - v0) / G;
    if (flow && !was) { front = 0; tail = 0; falling = true; landed = false; }
    if (flow) { front = Math.min(1, front + dt / T); tail = 0; lastR = o.r; } else if (falling) { front = Math.min(1, front + dt / T); tail += dt / T; if (tail >= 1) falling = false; }
    if (was && !flow) { drips = o.arc ? 1 : thickNow > 0.5 ? 2 : 4; dripT = o.arc ? T * 0.4 : 0.07; lip.copy(from); }   // a bottle is already on its way up: one drop, from where its lip was
    const hits = falling && front >= 1, gone = was && !flow; was = flow; stream.visible = falling && front > 0.02 && tail < front;
    if (falling) { F.uA.value.copy(from); F.uD.value.set(o.to.x - from.x, o.to.z - from.z); F.uFall.value.set(v0, G); F.uTm.value = T; F.uR0.value = lastR * (thickNow > 0.5 ? 0.8 : 1); F.uSpan.value.set(tail, front); F.uSlow.value = thickNow; }
    const hx = clamp((o.to.x - at.x) / R, -0.6, 0.6), hz = clamp((o.to.z - at.z) / R, -0.6, 0.6); U.uHit.value.set(hx, hz);

    /* how hard it lands: a long fall into an empty glass is a hard one */
    const hard = hits ? clamp(0.35 + drop * 0.75, 0.35, 1.1) * (1 - thickNow * 0.55) * (o.gun ? 1.15 : 1) : 0, quiet = CALM * (o.near ? 0.5 : 1);
    U.uChurn.value += (hard * quiet - U.uChurn.value) * Math.min(1, dt * (hard ? 9 : 2.6 + thickNow * 3));
    if (hits && !landed) { landed = true; bob.v -= 0.16 * hard * CALM; sx.v += (o.arc ? -0.12 : 0.03) * CALM; }
    if (gone) { bob.v += 0.2 * quiet; sx.v += (rnd() - 0.5) * 0.1 * quiet; }
    if (hard && (acc.kick -= dt) < 0) { acc.kick = 0.09 + rnd() * 0.12; sx.v += ((rnd() - 0.5) * 0.16 - (o.arc ? 0.02 : 0)) * quiet * hard; sz.v += (rnd() - 0.5) * 0.12 * quiet * hard; bob.v += (rnd() - 0.6) * 0.06 * quiet * hard; }
    dip.step(dt, hard * 0.055 * (0.5 + 0.5 * CALM)); U.uDip.value = clamp(dip.x, -0.02, 0.07) * Math.min(1, h / 0.12);
    sx.step(dt); sz.step(dt); bob.step(dt);
    /* at the glass the three together stay under WALL, however hard it was poured */
    const lean = Math.hypot(sx.x, sz.x), k = Math.min(1, WALL / Math.max(1e-6, lean + Math.abs(bob.x))) * Math.min(1, h / 0.08); U.uSlosh.value.set(sx.x * k, sz.x * k); U.uBob.value = bob.x * k;
    U.uLvl.value = Math.max(floor + 0.004, h); U.uRad.value = R; surface.visible = wet; surface.position.set(0, U.uLvl.value, 0); surface.scale.set(R, 1, R);

    /* what is fizzy in it, by how much went in */
    if (o.parts) { let a = 0, g = 0; for (const [i, n] of o.parts) { a += n; g += n * (FIZZY[i] || 0); } if (flow && o.ing) { const n = Math.max(0.02, full - a); a += n; g += n * (FIZZY[o.ing] || 0); } gas = a > 0 ? Math.min(1, 1.3 * g / a) : 0; }
    const bub = o.parts ? gas : how.beads || how.cascade ? 1 : 0, live = o.ing ? FIZZY[o.ing] || 0 : bub;

    /* THE HEAD: beaten up as it lands, then it lets go of its beer and thins to what the drink keeps */
    const most = o.parts ? Math.max(how.head * gas, how.shaken ? 0.022 * Math.min(1, full * 2) : 0) : how.head;
    if (hits && flow) { const to = Math.min(most, full * most * 2.2) * (0.72 + 0.5 * hard) * (o.parts ? Math.max(live, how.shaken ? 0.7 : 0) : 1); head += (to - head) * Math.min(1, dt * (to > head ? 5 : 1.5)); peak = head; }
    else head += (peak * how.keep - head) * Math.min(1, dt / how.tau);
    U.uHead.value = wet ? Math.min(head, (h - floor) * 0.45) : 0;
    fizz += ((hits && flow ? live : bub * 0.22) - fizz) * Math.min(1, dt * (hits && flow ? 6 : 0.45)); U.uFizz.value = o.parts || how.ring ? clamp(fizz * 1.1 - 0.1, 0, 0.9) : 0; U.uRing.value = (how.ring || (o.parts && gas > 0.2) ? 1 : 0) * Math.min(1, full * 6);
    dark += ((flow ? 0.12 : 1.1) - dark) * Math.min(1, dt * (flow ? 2 : 0.32)); U.uDark.value = dark;
    /* a colour going in, and the heavy ones on the bottom */
    if (o.parts) { if (flow && hits) { U.uInk.value.set(o.streamCol); ink += (0.95 - ink) * Math.min(1, dt * 7); if (thickNow > 0.35) sink += (thickNow - sink) * Math.min(1, dt * 3); } else { ink *= Math.exp(-dt / 0.8); sink *= Math.exp(-dt / 2.2); } } U.uInkK.value = ink; U.uSink.value = sink * 0.7;
    film += ((wet && !flow ? 1 : 0) - film) * Math.min(1, dt * 1.6); U.uFilm.value = how.legs ? film * 0.085 : how.head > 0.06 ? film * 0.022 : 0;

    /* SPLASHES, more and higher the harder it lands, and kept in the glass */
    const rim = at.y + (o.rim || 1);
    if (hits && flow) { acc.splash += dt * 46 * hard * hard * (1 - U.uHead.value * 3.5); while (acc.splash > 1) { acc.splash--; const a = rnd() * 6.28, s = 0.12 + rnd() * 0.42 * hard; spawn({ life: 0.7, x: o.to.x + Math.sin(a) * 0.02, y: top + 0.012, z: o.to.z + Math.cos(a) * 0.02, vx: Math.sin(a) * s, vz: Math.cos(a) * s, vy: (0.35 + rnd() * 0.75) * (0.5 + 0.6 * hard), s: 0.35 + rnd() * rnd() * 0.75 }); } }
    /* the last drops off the lip */
    if (drips && !flow && (dripT -= dt) < 0) { drips--; dripT = 0.12 + 0.22 * (4 - drips) * rnd() + thickNow * 0.2; if (o.at0) { const fall = Math.max(0.05, (Math.sqrt(0.09 + 18 * Math.max(0.02, lip.y - top)) - 0.3) / 9); spawn({ life: 2, x: lip.x, y: lip.y, z: lip.z, vx: (o.to.x - lip.x) / fall, vy: -0.3, vz: 0, s: 0.95 - (4 - drips) * 0.1, drip: 1 }); } }
    if (o.spilt > 0 && rnd() < dt * 30) { const a = -1.2 + rnd() * 2.4, r = rAt(o.rim) + 0.012; spawn({ life: 1.6, x: at.x + Math.sin(a) * r, y: rim, z: at.z + Math.cos(a) * r, vx: 0, vy: -0.05, vz: 0, s: 1.1, wall: 1 }); }
    let n = 0;
    for (const d of dp) {
      if (d.life <= 0) continue; d.life -= dt; let sx1 = 1, sy1 = 1;
      if (d.wall) { d.vy = Math.max(-0.55, d.vy - 1.1 * dt); d.y += d.vy * dt; sx1 = 0.8; sy1 = 1.5 - d.vy; if (d.y < at.y + 0.01) d.life = 0; }
      else {
        d.vy -= (d.drip ? 9 : 5) * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt; const lx = d.x - at.x, lz = d.z - at.z, q = Math.hypot(lx, lz), W = rAt(clamp(d.y - at.y, 0, o.rim)) * 0.9; if (q > W && d.y < rim) { d.x = at.x + lx * W / q; d.z = at.z + lz * W / q; d.vx *= -0.15; d.vz *= -0.15; d.vy = Math.min(d.vy, 0.05); }
        if (d.y < top && d.vy < 0) { d.life = 0; if (d.drip) bob.v -= 0.05 * CALM; } const sp = Math.hypot(d.vx, d.vy, d.vz); sy1 = 1 + Math.min(1.2, sp * 0.45); sx1 = 1 / Math.sqrt(sy1);
      }
      if (d.life <= 0) continue; const s = d.s * Math.min(1, d.life * 7); if (d.wall) q4.identity(); else q4.setFromUnitVectors(UP, v3.set(d.vx, d.vy, d.vz).normalize());
      drops.setMatrixAt(n++, m4.compose(v3.set(d.x, d.y, d.z), q4, s3.set(s * sx1, s * sy1, s * sx1)));
    }
    drops.count = n; drops.instanceMatrix.needsUpdate = true;

    if (cubes) float(dt, h, hard);
    bubble(dt, h, wet, hard, bub, o);
  }

  /* ICE stands on the bottom until there is enough to lift it, then it rides just under the top, turning a little */
  function float(dt, h, hard) {
    const L = cubes.userData.cubes, up = clamp(h + 0.035 - cubes.userData.top, 0, 0.3);
    L.forEach((c, i) => {
      const wetK = clamp((h - (c.y0 + up - c.s / 2)) / c.s, 0, 1), to = c.y0 + up * (0.35 + 0.65 * i / Math.max(1, L.length - 1) || 1);
      if (hard && rnd() < dt * 9) { c.sp.v += (rnd() - 0.5) * 0.35 * hard * wetK * CALM; c.rv += (rnd() - 0.5) * 1.6 * hard * wetK * CALM; }
      c.sp.step(dt, to); c.rv *= Math.exp(-dt * 1.5); c.ry += c.rv * dt; const w = c.sp.x - to;
      c.x1 = c.x; c.y1 = c.sp.x; c.z1 = c.z; cubes.setMatrixAt(i, m4.compose(v3.set(c.x + Math.sin(c.ry) * 0.006, c.sp.x, c.z), q4.setFromEuler(eu.set(c.rx + w * 3, c.ry, c.rz + U.uSlosh.value.x * 6 * wetK)), s3.setScalar(c.s)));
    }); cubes.instanceMatrix.needsUpdate = true;
  }
  function makeIce(spots, size, top) {
    const m = new THREE.InstancedMesh(cubeGeo, iceMat, spots.length); m.frustumCulled = false; m.renderOrder = 1; m.userData.top = top;
    m.userData.cubes = spots.map(([x, y, z, rx, ry, rz]) => { const sp = new Spring(9, 0.16); sp.x = y; return { x, y0: y, z, rx, ry, rz, rv: 0, s: size, sp, x1: x, y1: y, z1: z }; }); m.userData.cubes.forEach((c, i) => m.setMatrixAt(i, m4.compose(v3.set(c.x, c.y0, c.z), q4.setFromEuler(eu.set(c.rx, c.ry, c.rz)), s3.setScalar(size)))); return m;
  }

  function bubble(dt, h, wet, hard, bub, o) {
    const roof = h - (U.uHead.value > 0.01 ? U.uHead.value * 0.8 : 0.002), deep = roof - floor, few = lite ? 0.4 : 1;
    if (wet && deep > 0.02) {
      /* STRINGS, from the same few points, one bead after another */
      for (const s of sites) if ((s.t -= dt) < 0) { s.t = s.every / few * (0.92 + rnd() * 0.16) * (o.flow ? 0.8 : 1); if (s.y < roof - 0.03) { const w = rAt(s.y) * 0.9; blow({ x: s.x * w, y: s.y, z: s.z * w, r: how.fine ? 0.0025 : 0.0036, grow: how.fine ? 0.0032 : 0.0056, v: how.fine ? 0.62 : 0.42, k: 'bead', ph: s.x * 9 }); } }
      /* AIR DRAGGED UNDER by the stream: down, round, and up again. In a drink with no gas it is all there is */
      if (hard) { acc.plume += dt * 60 * hard * few * (bub ? 0.7 : 0.8) * (1 - 0.5 * thickNow); while (acc.plume > 1) { acc.plume--; const a = rnd() * 6.28, s = rnd() * 0.22; blow({ k: 'air', x: U.uHit.value.x * U.uRad.value + Math.sin(a) * 0.02, z: U.uHit.value.y * U.uRad.value + Math.cos(a) * 0.02, y: roof - 0.01, vx: Math.sin(a) * s, vz: Math.cos(a) * s, vy: -(0.5 + rnd() * 0.9) * hard * Math.min(1, deep / 0.25), r: 0.003 + rnd() * rnd() * 0.009, v: 0.45 + rnd() * 0.4, life: 0.35 + rnd() * 0.5 }); } }
      /* A MIXER: big ones that sit on the glass and the ice, swell, and let go when they like. Hard at it at first, then calm */
      if (o.parts && bub > 0.05) { acc.bead += dt * few * bub * (8 + 60 * fizz); while (acc.bead > 1) { acc.bead--; const c = cubes && rnd() < 0.35 ? (rnd() * cubes.count) | 0 : -1, a = (rnd() - 0.5) * 3.4, y = floor + 0.02 + rnd() * (deep - 0.03);
        if (c >= 0) { const q = cubes.userData.cubes[c]; blow({ k: 'cling', ice: c, x: (rnd() - 0.5) * q.s * 1.2, y: (rnd() - 0.3) * q.s, z: q.s * 0.62, r: 0.001, grow: 0.004 + rnd() * 0.005, wait: 0.3 + rnd() * 2.6 / (0.3 + fizz * 2), v: 0.55 }); }
        else { const w = rAt(y) * 0.925; blow({ k: rnd() < 0.25 + fizz * 0.4 ? 'bead' : 'cling', x: Math.sin(a) * w, y, z: Math.cos(a) * w, r: 0.001, grow: 0.0035 + rnd() * 0.0065, wait: 0.4 + rnd() * 3.4 / (0.3 + fizz * 2), v: 0.5 + rnd() * 0.2 }); } } }
      /* A STOUT: small ones going DOWN the glass, while it clears from the bottom */
      if (how.cascade && dark < 1) { acc.cas += dt * 90 * few * (1.1 - dark); while (acc.cas > 1) { acc.cas--; const a = (rnd() - 0.5) * 2.9, y = floor + deep * clamp(dark + rnd() * (1.05 - dark), 0, 0.98), w = rAt(y) * 0.935; blow({ k: 'fall', x: Math.sin(a), z: Math.cos(a), y, w, r: 0.0022 + rnd() * 0.0018, vy: -(0.16 + rnd() * 0.2), life: 0.7 + rnd() * 0.8 }); } }
    }
    let n = 0; const M = bubbles.instanceMatrix.array, murk = 0.8 + (how.cascade ? 20 : 2.4) * U.uClear.value ** 3;
    for (const b of bb) {
      if (!b.on) continue; b.age += dt; let x, y, z, r = b.r, a = Math.min(1, b.age * 9);
      if (b.end) { b.end -= dt; if (b.end <= 0) { b.on = 0; continue; } a = b.end / 0.07; r = (b.r1 || b.r) * (1.25 - 0.25 * a); x = b.x1; y = b.y1; z = b.z1; }
      else {
        if (b.k === 'cling') { r = b.r + b.grow * Math.min(1, b.age / 1.6); if (b.age > b.wait) { if (b.ice >= 0) { b.x = b.x1; b.y = b.y1; b.z = b.z1; } b.k = 'bead'; b.r = r; b.grow *= 0.3; b.ice = -1; b.free = b.age; b.y0 = b.y; } }
        if (b.k === 'bead') { const up = b.age - (b.free || 0), k = Math.min(1, up / 1.4); r = b.r + b.grow * k; b.y += b.v * (0.25 + 1.0 * k) * (0.7 + r * 45) * dt; b.x += Math.sin(b.ph + b.y * 22) * 0.016 * k * dt * 3; b.z += Math.cos(b.ph * 1.7 + b.y * 17) * 0.012 * k * dt * 3; }
        else if (b.k === 'air') { b.vy += (b.v - b.vy) * Math.min(1, dt * 5); b.vx *= Math.exp(-dt * 2.5); b.vz *= Math.exp(-dt * 2.5); b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; if (bub && b.age > b.life) { b.k = 'bead'; b.grow = 0; b.free = b.age - 0.8; b.ph = b.x * 40; } }
        else if (b.k === 'fall') { b.y += b.vy * dt; b.w = rAt(b.y) * 0.935; a = Math.min(1, b.age * 5) * clamp((b.life - b.age) * 4, 0, 1); if (b.age > b.life) { b.on = 0; continue; } }
        const q = b.k === 'fall' ? 1 : 0, c = b.ice >= 0 && cubes ? cubes.userData.cubes[b.ice] : null; x = q ? b.x * b.w : b.x + (c ? c.x1 : 0); y = b.y + (c ? c.y1 : 0); z = q ? b.z * b.w : b.z + (c ? c.z1 : 0);
        if (y < floor + 0.008) { y = floor + 0.008; b.y = c ? b.y : y; b.vy = Math.max(0, b.vy); }
        const w = rAt(y) * 0.93, d = Math.hypot(x, z); if (d > w) { x *= w / d; z *= w / d; if (!c && !q) { b.x = x; b.z = z; } }
        b.x1 = x; b.y1 = y; b.z1 = z; b.r1 = r;
        if (y > roof - r * 0.6 && b.k !== 'fall') { if (b.age < 0.05 && !b.vy) { b.on = 0; continue; } b.y1 = y = Math.min(y, h - 0.001); b.end = 0.07; }
      }
      /* the deeper in the drink it is, the less of it comes through */
      const w = rAt(y) * 0.94, back = Math.sqrt(Math.max(0, w * w - x * x)) - z; a *= Math.exp(-back * murk);
      const i = n++ * 16; M.fill(0, i, i + 16); M[i] = r; M[i + 1] = a; M[i + 2] = back + 0.01 + Math.min(0.03, 1.6 * r * Math.abs(x) / Math.sqrt(Math.max(1e-4, w * w - x * x))); M[i + 5] = r; M[i + 10] = r; M[i + 12] = x; M[i + 13] = y; M[i + 14] = z; M[i + 15] = 1;
    }
    bubbles.count = n; bubbles.visible = n > 0 && !o.solid; bubbles.instanceMatrix.needsUpdate = true;
  }

  /* A SMALL ONE, standing on the tray: the same drink with its beads, its light and its head painted on. They all share one shader */
  function small(id, D, y0, y1) {
    const h = howOf(id, D), c = new THREE.Color(D.color), head = D.kind === 'beer' ? h.head * h.keep * 0.27 : id === 'espresso' ? 0.008 : 0, gas = D.kind === 'beer' ? (h.beads ? 1 : 0) : D.fizz ? 1 : (D.recipe || []).some(x => FIZZY[x[0]]) ? 0.8 : 0, M = { uM: f(new THREE.Vector4(y0, y1, head, gas)), uMf: Col(h.foam) };
    const m = new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.12, clearcoat: 1, transparent: true, opacity: clearOf(c, h) }); m.customProgramCacheKey = () => 'liqsmall';
    m.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, M, { uT: U.uT, uLite: U.uLite, uHead: ZERO });
      sh.vertexShader = after(after(sh.vertexShader, '#include <common>', 'varying vec3 vL;'), '#include <begin_vertex>', 'vL = position;');
      sh.fragmentShader = after(after(after(sh.fragmentShader, '#include <common>', SHAPE + 'varying vec3 vL; uniform vec4 uM; uniform vec3 uMf; float gF = 0.0;'), '#include <color_fragment>', `{ float a = atan(vL.x, vL.z), lane = a * 7.0, id = floor(lane), y = (vL.y - uM.x) * 42.0 - uT * (3.0 + 2.0 * h2(vec2(id, 1.0)));
        float on = step(0.5, h2(vec2(id, 4.0))) * step(0.68, h2(vec2(id, floor(y)))) * step(vL.y, uM.y - 0.002), dot1 = smoothstep(0.0026, 0.0014, length(vec2((fract(lane) - 0.5) * length(vL.xz) / 7.0, (fract(y) - 0.5) / 42.0)));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0, 0.98, 0.9), 0.75 * uM.w * on * dot1 * step(0.03, length(vL.xz)));
        gF = uM.z > 0.0 ? smoothstep(-0.006, 0.002, vL.y - uM.y + uM.z * (0.95 + 0.25 * vn(vec2(a * 3.0, 2.0)) + 0.1 * vn(vec2(a * 17.0, 5.0)))) : 0.0; diffuseColor = mix(diffuseColor, vec4(uMf * (0.92 + 0.1 * vn(vec2(a * 30.0, vL.y * 300.0))), 1.0), gF); }`),
        '#include <emissivemap_fragment>', '{ float e = abs(dot(normal, normalize(vViewPosition))); vec3 c = diffuseColor.rgb; totalEmissiveRadiance += mix(pow(c, vec3(1.0, 1.35, 1.9) * (1.6 - 0.7 * e)) * 0.55 * smoothstep(0.0, 0.4, e), c * 0.16, gF); diffuseColor.rgb *= mix(0.45, 1.0, gF); }'); };
    m.userData.head = head; m.userData.foam = h.foam; return m;
  }
  const clearOf = (c, h) => h.clear || clamp(0.96 - (0.3 * c.r + 0.55 * c.g + 0.15 * c.b) * (0.9 - 0.62 * c.getHSL(cols.hsl).s), 0.24, 0.95);

  /* the drink's colour. A pale one is clearer than a dark one, unless its kind says */
  function paint(col) {
    mat.color.copy(col); topMat.color.copy(col); 
    if (how.mix) U.uFoamC.value.copy(cols.a.set(0xffffff)).multiply(cols.b.setRGB(Math.pow(col.r, 0.16), Math.pow(col.g, 0.16), Math.pow(col.b, 0.16)));
    U.uClear.value = clearOf(col, how); U.uBub.value.copy(col).lerp(cols.a.set(0xffffff), 0.55);
  }
  function runs(col) { streamMat.color.set(col); dropMat.color.set(col); const c = streamMat.color; streamMat.opacity = clamp(1.05 - 0.45 * (0.3 * c.r + 0.55 * c.g + 0.15 * c.b), 0.6, 0.95); }

  return { mat, topMat, iceMat, streamMat, dropMat, surface, stream, bubbles, drops, bb, set, update, small, makeIce, ice: (c) => { cubes = c; }, paint, runs, U, foam: () => U.uHead.value, still: () => U.uSlosh.value.length() + Math.abs(U.uBob.value) };
}
