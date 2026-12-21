/* THE 3D SHOT CAM, THE SCENE. First built 2026-11-22; rebuilt 2026-12-10
 * (the owner: "make the run look and feel like a modern, premium sports
 * game"). Loaded by shotcam.js only once the device has passed its gate,
 * with three.js handed in (it is never part of the module bundle: Shut The
 * Door's vendored copy, by URL).
 *
 * WHAT IS IN IT
 *   the arena      two tiers of stands on all four sides with a crowd of
 *                  four thousand (one instanced mesh: they sway, stand on a
 *                  make and bounce on a winner), an LED ribbon between the
 *                  tiers, the baseline boards, the scorer's table, a centre
 *                  hung scoreboard, light banks with a glow and two shafts
 *                  of haze, camera flashes in the stands on a winner
 *   the floor      the owner's maple with the board's own paint (courtArt in
 *                  court2d.js: the lane, the centre logo, the baseline
 *                  wordmark), glossy: the players, the ball and the hoop are
 *                  drawn again mirrored under it
 *   the hoop       stanchion, glass, rim, a net that stretches on a make and
 *                  sways on a miss, a game clock over the glass (the page's
 *                  own clock text) and the red light round the glass at 0.0
 *   the players    figures3d.js (the one module a real model replaces), on
 *                  soft contact shadows (one instanced mesh: a pool under
 *                  each man and a darker one under each planted foot)
 *   the telestrator  the coach's routes on the floor, lit as run, the passes
 *                  where the ball went, the screen bars, the open space ring
 *                  on the shooter (planRun in court2d.js, the board's own read)
 *   the read chip  HAND UP · 40%, the shot caption's word and its make chance
 *   confetti       on a made winner
 *
 * THE CAMERA. It opens where the board's camera was (straight down, the same
 * feet in the frame), so the cut from the board is one move: it cranes down
 * behind the shooter while he gathers and rises. Then by shot type, picked
 * by the run's seed so the same run always looks the same:
 *   a jumper      over the shoulder, up the ball's arc; then it stays (a push
 *                 in on the rim), or cuts to the baseline corner looking up
 *                 at the net, or to the camera above the glass
 *   at the rim    a slash camera off the wing; then it stays or cuts to the
 *                 baseline corner
 *   a made winner pulls back wide and drifts round the celebration
 * A replay (shotcam.js, a button, never by itself) plays the shot again from
 * an angle the live run did not use.
 *
 * NOTHING IS DECIDED HERE. Every body stands where the sim's frame has him,
 * faces its way and strides its gait; the ball is the sim's own path and
 * height on the shot (its arc over the line from the hands to the rim, lifted
 * by the line itself), then plays out the way the board plays it out
 * (court2d.js ballAfter: in or off, the seed picks the side). Make or miss is
 * the result's.
 *
 * SPEED. One draw call per body piece (15 a figure, one shared material), no
 * shadow maps, the crowd, the shadows, the confetti and the flashes one draw
 * call each, one mirrored pass of the moving things only. Every texture is
 * built once a page, while the coach draws (warm), a piece at a time, and
 * every shader is compiled then too, so the first cut does not hitch. */
import { COURT } from './court-geo.js?b=26b670ee81';
import { courtLines } from './view.js?b=26b670ee81';
import { ballAfter, courtArt } from './court2d.js?b=26b670ee81';
import { figureKit, AWAY_NUMBERS, RELEASE, PARTS } from './figures3d.js?b=26b670ee81';

const RIM = COURT.RIM, RIM_H = 10, SHIFT = 0.22, HERO_SHIFT = 0.45;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = u => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
const TAU = Math.PI * 2;
const openCol = d => d >= 6 ? '61,220,132' : d >= 4 ? '255,210,63' : d >= 2 ? '255,140,60' : '255,84,72';
function rnd(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const hash = n => { let t = (n + 0x6D2B79F5) >>> 0; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return (t ^ (t >>> 14)) >>> 0; };
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

/* The floor's patch, in feet: the whole court (the far half mirrored) and its apron. */
const FX0 = -7, FY0 = -8, FS = 64, FL = 110, PPF = 24;
/* The telestrator's patch: the near half only. */
const TS = 64;
/* The stands: where each side's front row starts, and the two tiers' rows. */
const SIDE_X = 34, END_Z0 = -11, END_Z1 = COURT.H * 2 + 11, MID_Z = COURT.H;
const LOW = { rows: 14, d0: 1.5, dd: 2.7, y0: 2.2, dy: 1.45 }, HIGH = { rows: 12, d0: 39.4, dd: 2.5, y0: 28.4, dy: 1.9 };
const TIER = [[0, 0], [0, 2.2], [38, 22.5], [38, 28], [69, 51.5], [69, 0]];
/* The opening crane, in wall seconds: a beat on the board's own framing, then down. */
const OPEN_HOLD = 0.1, OPEN = 0.85;
/* The angles a shot can be seen from. */
export const ANGLES = ['shoulder', 'slash', 'net', 'above'];
/* Which ones this run uses: the opening angle, and the one it cuts to in
   flight (null: it stays and pushes in). Pure, from the seed and the shot. */
export function anglesOf(seed, nearRim) {
  const h = hash(seed >>> 0);
  if (nearRim) return { a: 'slash', b: h % 2 ? 'above' : null, cutAt: 0.42, flip: !!(h & 4) };
  return { a: 'shoulder', b: [null, 'net', 'above'][h % 3], cutAt: 0.5, flip: !!(h & 4) };
}
/* The replay's angle: one the live run did not use. */
export function replayAngle(seed, nearRim) {
  const L = anglesOf(seed, nearRim);
  if (nearRim) return L.b ? 'slash2' : 'above';
  return L.b === 'net' ? 'above' : 'net';
}

/* Build in steps, so warm() can give the page back between them. */
export function createScene(THREE, canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', alpha: false, stencil: false });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.12;
  renderer.autoClear = false; renderer.info.autoReset = false;
  const BG = '#05070d';
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(BG);
  scene.fog = new THREE.Fog(BG, 110, 330);
  const camera = new THREE.PerspectiveCamera(45, 1, 0.5, 500);
  camera.position.set(0, 10, 40); camera.lookAt(0, 6, RIM.y);
  // sim feet to three: X = x - 25 (the rim at 0), Z = y (from the baseline), Y up
  const W3 = (x, y, h = 0, v = new THREE.Vector3()) => v.set(x - RIM.x, h, y);
  const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  /* world: what the floor mirrors (the players, the ball, the hoop). fixed: everything else. */
  const world = new THREE.Group(), fixed = new THREE.Group();
  scene.add(world, fixed);
  const std = (color, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.55 }, o));
  const basic = (o = {}) => new THREE.MeshBasicMaterial(o);
  const tex = (cv, o = {}) => { const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; Object.assign(t, o); return t; };
  const parts = {};
  const steps = [];
  const FONT = 'Outfit, system-ui, sans-serif';

  /* ---------- the floor ---------- */
  steps.push(() => {
    const fc = mk(FS * PPF, FL * PPF), g = fc.getContext('2d');
    g.setTransform(PPF, 0, 0, PPF, -FX0 * PPF, -FY0 * PPF);
    g.fillStyle = '#12233a'; g.fillRect(FX0, FY0, FS, FL);
    // maple boards running to the basket, 3 inches wide, staggered joints
    const r = rnd(7), tone = [222, 180, 126];
    g.save(); g.beginPath(); g.rect(0, 0, COURT.W, COURT.H * 2); g.clip();
    for (let x = 0; x < COURT.W; x += 0.25) {
      let y = -r() * 6;
      while (y < COURT.H * 2) {
        const len = 2 + r() * 5, v = (r() - 0.5) * 22, warm = (r() - 0.5) * 10;
        g.fillStyle = 'rgb(' + [tone[0] + v + warm, tone[1] + v, tone[2] + v - warm].map(q => clamp(Math.round(q), 0, 255)) + ')';
        g.fillRect(x, y, 0.25, len);
        g.fillStyle = 'rgba(' + (r() < 0.5 ? '90,55,25' : '255,240,210') + ',' + (0.05 + r() * 0.07) + ')'; g.fillRect(x + r() * 0.25, y, 0.03, len);
        g.fillStyle = 'rgba(70,40,15,.3)'; g.fillRect(x, y + len - 0.04, 0.25, 0.04);
        y += len;
      }
      g.fillStyle = 'rgba(70,40,15,.18)'; g.fillRect(x, 0, 0.03, COURT.H * 2);
    }
    g.restore();
    courtArt(g);
    g.strokeStyle = '#fbfbf7'; g.lineWidth = 2 / 12; g.lineJoin = 'round';
    // both halves' lines, the far one mirrored at half court (the board does the same)
    for (const m of [false, true]) for (const L of courtLines()) { g.beginPath(); L.forEach((q, i) => { const y = m ? COURT.H * 2 - q.y : q.y; if (i) g.lineTo(q.x, y); else g.moveTo(q.x, y); }); g.stroke(); }
    const ft = tex(fc, { anisotropy: aniso });
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(FS, FL), new THREE.MeshStandardMaterial({ map: ft, color: '#d6c8b6', roughness: 0.42, metalness: 0, transparent: true, opacity: 0.86 }));
    floor.rotation.x = -Math.PI / 2; floor.position.set(FX0 + FS / 2 - RIM.x, 0, FY0 + FL / 2);
    const under = new THREE.Mesh(new THREE.PlaneGeometry(700, 700), basic({ color: '#080a10' }));
    under.rotation.x = -Math.PI / 2; under.position.set(0, -0.05, MID_Z);
    fixed.add(floor, under);
    parts.floor = floor; parts.under = under;
  });

  /* ---------- the arena: the stands ---------- */
  /* a side's tiers, a strip of the profile run along local X, rising toward local -Z */
  function tierGeo(len) {
    const pos = [], uv = [], idx = [];
    let v = 0, dist = 0;
    for (let i = 0; i < TIER.length - 1; i++) {
      const a = TIER[i], b = TIER[i + 1], run = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const rows = i === 1 ? LOW.rows : i === 3 ? HIGH.rows : 0;   // only the two slopes carry seats
      const v0 = rows ? 0 : 0.02, v1 = rows ? rows : 0.02;
      pos.push(-len / 2, a[1], -a[0], len / 2, a[1], -a[0], len / 2, b[1], -b[0], -len / 2, b[1], -b[0]);
      uv.push(0, v0, len / 9, v0, len / 9, v1, 0, v1);
      idx.push(v, v + 1, v + 2, v, v + 2, v + 3); v += 4; dist += run;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
    return g;
  }
  /* the four sides: [x, z, turn, half the length of its front row] */
  const SIDES = [
    { x: 0, z: END_Z0, turn: 0, half: SIDE_X, thin: 1 },                      // behind the near basket
    { x: -SIDE_X, z: MID_Z, turn: Math.PI / 2, half: (END_Z1 - END_Z0) / 2, thin: 1 },
    { x: SIDE_X, z: MID_Z, turn: -Math.PI / 2, half: (END_Z1 - END_Z0) / 2, thin: 1 },
    { x: 0, z: END_Z1, turn: Math.PI, half: SIDE_X, thin: 0.5 }               // the far end: half as full
  ];
  steps.push(() => {
    const sc = mk(64, 64), g = sc.getContext('2d');
    g.fillStyle = '#0c111b'; g.fillRect(0, 0, 64, 64);
    g.fillStyle = '#18202f'; g.fillRect(0, 6, 64, 26);          // the seat backs of a row
    g.fillStyle = '#0a0d14'; g.fillRect(29, 0, 6, 64);          // an aisle
    const st = tex(sc, { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping });
    const sm = basic({ map: st, side: THREE.DoubleSide });
    for (const S of SIDES) {
      const m = new THREE.Mesh(tierGeo((S.half + 70) * 2), sm);
      m.position.set(S.x, 0, S.z); m.rotation.y = S.turn; m.matrixAutoUpdate = false; m.updateMatrix();
      fixed.add(m);
    }
    parts.standMat = sm;
  });

  /* ---------- the arena: the crowd ---------- */
  const CROWD = { n: 0, at: null, mesh: null, u: null };
  steps.push(() => {
    // one fan: a body and a head (the shader tells them apart by aPart)
    // (18 triangles a fan: there are thousands of them, and a phone pays for each one;
    // an open topped body is never seen from below, and a head is a rough ball from the floor)
    const bodyG = new THREE.CylinderGeometry(0.66, 0.5, 1.5, 5, 1, true).toNonIndexed(); bodyG.scale(1, 1, 0.62); bodyG.translate(0, 0.75, 0);
    const headG = new THREE.SphereGeometry(0.36, 4, 2).toNonIndexed(); headG.translate(0, 1.9, 0);
    const nb = bodyG.attributes.position.count, nh = headG.attributes.position.count;
    const pos = new Float32Array((nb + nh) * 3), part = new Float32Array(nb + nh);
    pos.set(bodyG.attributes.position.array, 0); pos.set(headG.attributes.position.array, nb * 3); part.fill(1, nb);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('aPart', new THREE.BufferAttribute(part, 1));
    bodyG.dispose(); headG.dispose();
    // where they sit: every row of both tiers on all four sides, inside the mitred corners
    const r = rnd(11), seats = [];
    for (const S of SIDES) for (const T of [LOW, HIGH]) for (let row = 0; row < T.rows; row++) {
      const d = T.d0 + row * T.dd, y = T.y0 + row * T.dy, half = S.half + d - 1;
      for (let x = -half; x <= half; x += 2.2) {
        // full by the near basket, thinner the further up the floor (nobody sees a face from there)
        const z = S.turn === 0 ? END_Z0 : S.turn === Math.PI ? END_Z1 : MID_Z + (S.x < 0 ? -x : x);
        if (r() > 0.88 * S.thin * clamp(1.25 - (z - 30) / 90, 0.4, 1)) continue;
        seats.push(S, x + (r() - 0.5) * 0.5, y, d, T === HIGH ? 0.62 : 1 - row * 0.02);
      }
    }
    // the courtside row behind the scorer's table and both benches
    for (let z = 6; z <= 88; z += 2.5) for (const sx of [-1, 1]) seats.push(SIDES[sx < 0 ? 1 : 2], (z - MID_Z) * (sx < 0 ? -1 : 1), 0.4, -1.6, 1.05);
    const n = seats.length / 5;
    const mesh = new THREE.InstancedMesh(geo, basic(), n);
    const seed = new Float32Array(n), at = new Float32Array(n * 3);
    const M = new THREE.Matrix4(), Ry = new THREE.Matrix4(), V = new THREE.Vector3(), SCL = new THREE.Vector3(), C = new THREE.Color(), GREY = new THREE.Color('#6a7080');
    /* a home crowd: mostly navy and gold, some white, the odd visitor in red */
    const pal = ['#1f4e79', '#1f4e79', '#1f4e79', '#2f6aa0', '#2f6aa0', '#ffd23f', '#ffd23f', '#f1efe6', '#3a4150', '#3a4150', '#8a909c', '#d9473a', '#20242c', '#20242c'];
    for (let k = 0; k < n; k++) {
      const S = seats[k * 5], x = seats[k * 5 + 1], y = seats[k * 5 + 2], d = seats[k * 5 + 3], lit = seats[k * 5 + 4];
      Ry.makeRotationY(S.turn);
      V.set(x, y, -d).applyMatrix4(Ry); V.x += S.x; V.z += S.z;
      M.makeRotationY(S.turn + (r() - 0.5) * 0.3); { const tall = 0.86 + r() * 0.26; M.scale(SCL.set(0.92 + r() * 0.2, tall, 1)); } M.setPosition(V);
      mesh.setMatrixAt(k, M);
      C.set(pal[Math.floor(r() * pal.length)]).lerp(GREY, 0.35).multiplyScalar((0.12 + r() * 0.13) * lit);
      mesh.setColorAt(k, C);
      seed[k] = r(); at[k * 3] = V.x; at[k * 3 + 1] = V.y + 2.4; at[k * 3 + 2] = V.z;
    }
    geo.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seed, 1));
    const u = { uT: { value: 0 }, uUp: { value: 0 }, uJump: { value: 0 } };
    mesh.material.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, u);
      sh.vertexShader = 'attribute float aPart;\nattribute float aSeed;\nuniform float uT;\nuniform float uUp;\nuniform float uJump;\n' + sh.vertexShader
        /* they sway in their seats; on a make they stand (the keen ones first), on a winner they bounce */
        .replace('#include <begin_vertex>', '#include <begin_vertex>\n  float ph = aSeed * 6.2831853;\n  float up = clamp(uUp * 1.5 - aSeed * 0.5, 0.0, 1.0);\n  transformed.y = transformed.y * (1.0 + up * 0.5) + up * 0.2 + uJump * up * abs(sin(uT * 7.0 + ph)) * 0.7 + sin(uT * 1.3 + ph) * 0.05;\n  transformed.x += sin(uT * 0.9 + ph * 3.0) * 0.06;')
        /* the head in a skin tone, as lit as his shirt is */
        .replace('#include <color_vertex>', '#include <color_vertex>\n  float lum = max(vColor.r, max(vColor.g, vColor.b));\n  vColor.rgb = mix(vColor.rgb, mix(vec3(0.42, 0.27, 0.19), vec3(0.95, 0.72, 0.56), fract(aSeed * 7.0)) * (0.2 + lum), aPart);');
    };
    mesh.material.customProgramCacheKey = () => 'ls-crowd';
    mesh.frustumCulled = false; mesh.matrixAutoUpdate = false;
    fixed.add(mesh);
    CROWD.n = n; CROWD.at = at; CROWD.mesh = mesh; CROWD.u = u;
  });

  /* ---------- the arena: boards, the table, the scoreboard, the lights ---------- */
  steps.push(() => {
    const dark = std('#0c0d10');
    // the LED words: our own, nobody's marks
    const led = (words, w, bgA, bgB, fg, px) => {
      const c = mk(w, 64), g = c.getContext('2d'), grd = g.createLinearGradient(0, 0, 0, 64);
      grd.addColorStop(0, bgA); grd.addColorStop(1, bgB); g.fillStyle = grd; g.fillRect(0, 0, w, 64);
      g.fillStyle = fg; g.font = '900 ' + px + 'px ' + FONT; g.textBaseline = 'middle';
      let x = 24, i = 0;
      while (x < w - 40) { const t = words[i++ % words.length]; if (x + g.measureText(t).width > w - 10) break; g.fillText(t, x, 34); x += g.measureText(t).width + 70; }
      return tex(c, { wrapS: THREE.RepeatWrapping, anisotropy: aniso });
    };
    const bt = led(['RUN THE GAMES', 'DRAW IT UP', 'LAST SHOT'], 2048, '#1f4e79', '#0d2340', '#ffd23f', 40);
    const board = new THREE.Mesh(new THREE.BoxGeometry(60, 2.6, 0.4), [dark, dark, dark, dark, basic({ map: bt }), dark]);
    board.position.set(0, 1.3, -8.6); fixed.add(board);
    // the ribbon between the tiers, all the way round, drifting
    const rt = led(['LAST SHOT', 'DRAW IT UP', 'RUN THE GAMES', 'WIN IT'], 1024, '#0d2340', '#12305a', '#ffd23f', 38);
    const wt = led(['GAME WINNER'], 512, '#ffd23f', '#ffb21f', '#111', 44);
    const rm = basic({ map: rt, side: THREE.DoubleSide });
    for (const S of SIDES) {
      const len = (S.half + 38) * 2, g = new THREE.PlaneGeometry(len, 3.6);
      g.attributes.uv.array.forEach((v, i, a) => { if (i % 2 === 0) a[i] = v * len / 70; });
      const m = new THREE.Mesh(g, rm);
      m.rotation.y = S.turn; m.position.set(S.x - Math.sin(S.turn) * 37.9, 25.3, S.z - Math.cos(S.turn) * 37.9); m.matrixAutoUpdate = false; m.updateMatrix();
      fixed.add(m);
    }
    parts.ribbon = rm; parts.ribbonTex = rt; parts.winTex = wt;
    // the scorer's table on the left sideline, the benches either side of it
    const table = new THREE.Mesh(new THREE.BoxGeometry(1.8, 2.5, 26), [basic({ map: bt }), dark, dark, dark, dark, dark]);
    table.position.set(-30.6, 1.25, MID_Z); fixed.add(table);
    const chairs = std('#1f4e79', { roughness: 0.8 });
    for (const z of [18, 76]) { const b = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.5, 22), chairs); b.position.set(-30.4, 0.75, z); fixed.add(b); }
    for (const z of [18, MID_Z, 76]) { const b = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.5, 22), chairs); b.position.set(30.4, 0.75, z); fixed.add(b); }
    // the scoreboard hung over centre court
    const jc = mk(256, 128), jg = jc.getContext('2d');
    jg.fillStyle = '#0d2340'; jg.fillRect(0, 0, 256, 128); jg.strokeStyle = '#ffd23f'; jg.lineWidth = 6; jg.strokeRect(5, 5, 246, 118);
    jg.fillStyle = '#ffd23f'; jg.font = '900 44px ' + FONT; jg.textAlign = 'center'; jg.textBaseline = 'middle'; jg.fillText('LAST SHOT', 128, 52);
    jg.fillStyle = '#f4efe4'; jg.font = '800 22px ' + FONT; jg.fillText('DRAW IT UP. WIN IT.', 128, 94);
    const jm = basic({ map: tex(jc) });
    const jumbo = new THREE.Mesh(new THREE.BoxGeometry(20, 10, 20), [jm, jm, dark, dark, jm, jm]);
    jumbo.position.set(0, 60, MID_Z); fixed.add(jumbo);
    // the light banks, and the trusses that carry them
    const lm = basic({ color: '#fff6e0' }), lg = new THREE.BoxGeometry(5, 0.4, 1.4), truss = basic({ color: '#10131a' });
    const glow = [];
    for (let i = 0; i < 9; i++) for (const sx of [-1, 1]) { const l = new THREE.Mesh(lg, lm); l.position.set(sx * 17, 74, -10 + i * 14); fixed.add(l); glow.push(sx * 17, 73.6, -10 + i * 14); }
    for (const sx of [-1, 1]) { const t = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.6, 150), truss); t.position.set(sx * 17, 75.2, 46); fixed.add(t); }
    const gc = mk(64, 64), gg = gc.getContext('2d'), rg = gg.createRadialGradient(32, 32, 0, 32, 32, 32);
    rg.addColorStop(0, 'rgba(255,246,224,1)'); rg.addColorStop(0.25, 'rgba(255,240,205,.45)'); rg.addColorStop(1, 'rgba(255,235,190,0)');
    gg.fillStyle = rg; gg.fillRect(0, 0, 64, 64);
    const gt = tex(gc);
    const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.Float32BufferAttribute(glow, 3));
    const halo = new THREE.Points(pg, new THREE.PointsMaterial({ map: gt, size: 13, sizeAttenuation: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, opacity: 0.85 }));
    halo.frustumCulled = false; fixed.add(halo);
    // camera flashes in the stands, on a winner
    const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(FLASHES * 3), 3)); fg.setDrawRange(0, 0);
    parts.flash = new THREE.Points(fg, new THREE.PointsMaterial({ map: gt, size: 7, sizeAttenuation: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
    parts.flash.frustumCulled = false; fixed.add(parts.flash);
    // two shafts of haze down onto the near paint
    const hz = basic({ color: '#ffe9c4', transparent: true, opacity: 0.045, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
    for (const sx of [-1, 1]) {
      const c = new THREE.Mesh(new THREE.CylinderGeometry(2, 17, 70, 20, 1, true), hz);
      c.position.set(sx * 9, 35, 12); c.rotation.z = sx * 0.11; c.renderOrder = 5; fixed.add(c);
    }
    parts.haze = hz;
    // the light: a warm key from above, a cool fill, a rim from behind the basket, a kicker at the rim
    scene.add(new THREE.HemisphereLight('#aebfe2', '#3a2a1a', 0.62));
    const spot = new THREE.SpotLight('#fff3dc', 4.3, 0, 0.7, 0.7, 0);
    spot.position.set(0, 72, 26); spot.target.position.set(0, 0, 15); scene.add(spot, spot.target);
    const fill = new THREE.DirectionalLight('#c8d6ff', 0.55); fill.position.set(-30, 40, 60); scene.add(fill);
    const back = new THREE.DirectionalLight('#9fc0ff', 0.9); back.position.set(18, 30, -40); scene.add(back);
    const kick = new THREE.PointLight('#ffd9a0', 30, 60, 1.5); kick.position.set(0, 24, 4); scene.add(kick);
    parts.kick = kick; parts.spot = spot;
  });
  const FLASHES = 36;

  /* ---------- the hoop and the net ---------- */
  steps.push(() => {
    const hoop = new THREE.Group(); world.add(hoop);
    const pad = std('#1f4e79', { roughness: 0.7 }), steel = std('#2b2e35', { metalness: 0.6, roughness: 0.4 }), white = std('#f4f4f2', { roughness: 0.4 });
    const add = (g, m, x, y, z) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); hoop.add(o); return o; };
    // the stanchion: a padded base behind the baseline, an arm up and out to the glass
    add(new THREE.BoxGeometry(4.2, 3.4, 5), pad, 0, 1.7, -6.5);
    add(new THREE.BoxGeometry(1.3, 6, 1.6), pad, 0, 6.2, -6.3);
    const arm = add(new THREE.BoxGeometry(0.9, 0.9, 11.2), steel, 0, 10.6, -1.5); arm.rotation.x = -0.26;
    add(new THREE.BoxGeometry(0.5, 0.5, 2.2), steel, 0, 12.4, COURT.BOARD - 1.1);
    const glass = add(new THREE.BoxGeometry(6, 3.5, 0.1), new THREE.MeshStandardMaterial({ color: '#dfe9f2', roughness: 0.05, transparent: true, opacity: 0.2, depthWrite: false }), 0, 11.25, COURT.BOARD);
    glass.renderOrder = 1;
    const bar = (w, h, x, y, m = white) => add(new THREE.BoxGeometry(w, h, 0.14), m, x, y, COURT.BOARD + 0.02);
    bar(2, 0.1, 0, 10.15); bar(2, 0.1, 0, 11.6); bar(0.1, 1.5, -0.95, 10.9); bar(0.1, 1.5, 0.95, 10.9);
    // the light round the glass: dark till the clock says 0.0
    const lamp = basic({ color: '#e9ecef' });
    bar(6.1, 0.17, 0, 9.56, lamp); bar(6.1, 0.17, 0, 12.94, lamp); bar(0.17, 3.5, -2.96, 11.25, lamp); bar(0.17, 3.5, 2.96, 11.25, lamp);
    parts.lamp = lamp;
    add(new THREE.BoxGeometry(6.2, 0.35, 0.3), pad, 0, 9.36, COURT.BOARD + 0.05);
    // the game clock over the glass: the page's own clock text
    const cc = mk(128, 64);
    parts.clockCv = cc; parts.clockTex = tex(cc); parts.clockText = null;
    const dark = std('#0c0d10');
    add(new THREE.BoxGeometry(2.6, 1.35, 0.5), [dark, dark, dark, dark, basic({ map: parts.clockTex }), dark], 0, 13.85, COURT.BOARD - 0.1);
    const orange = std('#ff5a1a', { metalness: 0.5, roughness: 0.35 });
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.055, 8, 32), orange);
    rim.rotation.x = Math.PI / 2; rim.position.set(0, RIM_H, RIM.y); hoop.add(rim);
    add(new THREE.BoxGeometry(0.5, 0.2, RIM.y - COURT.BOARD - 0.6), orange, 0, RIM_H, (COURT.BOARD + RIM.y - 0.75) / 2 + 0.05);
    // the net: a tapered sleeve with a diamond mesh, alpha tested
    const nc = mk(256, 128), g = nc.getContext('2d');
    g.strokeStyle = '#fff'; g.lineWidth = 3.4;
    for (let i = -8; i < 24; i++) { g.beginPath(); g.moveTo(i * 16, 0); g.lineTo(i * 16 + 128, 128); g.moveTo(i * 16, 0); g.lineTo(i * 16 - 128, 128); g.stroke(); }
    g.fillStyle = '#fff'; g.fillRect(0, 0, 256, 6);
    const ntex = new THREE.CanvasTexture(nc);
    const netGeo = new THREE.CylinderGeometry(0.74, 0.42, 1.55, 24, 6, true);
    const net = new THREE.Mesh(netGeo, new THREE.MeshStandardMaterial({ map: ntex, alphaMap: ntex, transparent: true, alphaTest: 0.35, side: THREE.DoubleSide, roughness: 0.8, emissive: '#666', emissiveMap: ntex }));
    net.position.set(0, RIM_H - 0.78, RIM.y); world.add(net);
    parts.hoop = hoop; parts.rim = rim; parts.net = net; parts.netBase = netGeo.attributes.position.array.slice();
    // a burst of light at the rim on a make
    const sc = mk(64, 64), sg = sc.getContext('2d'), rg = sg.createRadialGradient(32, 32, 0, 32, 32, 32);
    rg.addColorStop(0, 'rgba(255,240,200,1)'); rg.addColorStop(0.3, 'rgba(255,214,90,.5)'); rg.addColorStop(1, 'rgba(255,200,60,0)');
    sg.fillStyle = rg; sg.fillRect(0, 0, 64, 64);
    parts.burst = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex(sc), transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, fog: false, opacity: 0 }));
    parts.burst.position.set(0, RIM_H - 0.4, RIM.y); parts.burst.visible = false; fixed.add(parts.burst);
  });

  /* ---------- the ball, the contact shadows ---------- */
  const NSH = 31;   // a pool and two feet a man, and the ball
  steps.push(() => {
    const bc = mk(256, 128), g = bc.getContext('2d'), r = rnd(5);
    const grd = g.createLinearGradient(0, 0, 0, 128); grd.addColorStop(0, '#f08a34'); grd.addColorStop(1, '#d9631a');
    g.fillStyle = grd; g.fillRect(0, 0, 256, 128);
    for (let i = 0; i < 2200; i++) { g.fillStyle = 'rgba(' + (r() < 0.5 ? '0,0,0' : '255,200,150') + ',.08)'; g.fillRect(r() * 256, r() * 128, 2, 2); }
    // the seams: the equator, a meridian, and the two curved ribs
    g.strokeStyle = '#231005'; g.lineWidth = 3.2; g.beginPath(); g.moveTo(0, 64); g.lineTo(256, 64); for (const x of [0, 128, 256]) { g.moveTo(x, 0); g.lineTo(x, 128); } g.stroke();
    for (const x0 of [64, 192]) { g.beginPath(); for (let y = 0; y <= 128; y += 4) { const x = x0 + Math.sin(y / 128 * Math.PI) * 26 * (x0 < 128 ? 1 : -1); if (y) g.lineTo(x, y); else g.moveTo(x, y); } g.stroke(); }
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.4, 24, 16), new THREE.MeshStandardMaterial({ map: tex(bc), roughness: 0.58 }));
    world.add(ball); parts.ball = ball;
    const sc = mk(64, 64), sg = sc.getContext('2d'), rg = sg.createRadialGradient(32, 32, 0, 32, 32, 32);
    rg.addColorStop(0, 'rgba(0,0,0,.6)'); rg.addColorStop(0.55, 'rgba(0,0,0,.26)'); rg.addColorStop(1, 'rgba(0,0,0,0)');
    sg.fillStyle = rg; sg.fillRect(0, 0, 64, 64);
    const sgeo = new THREE.PlaneGeometry(1, 1); sgeo.rotateX(-Math.PI / 2);
    const sh = new THREE.InstancedMesh(sgeo, basic({ map: new THREE.CanvasTexture(sc), transparent: true, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -3 }), NSH);
    sh.renderOrder = 3; sh.frustumCulled = false; fixed.add(sh);
    parts.shadows = sh;
  });

  /* ---------- the players ---------- */
  const kit = figureKit(THREE);
  const O = [], X = [];
  const track = Array.from({ length: 10 }, () => ({ x: 0, z: 0, t: null, v: 0 }));
  steps.push(() => { for (let i = 0; i < 5; i++) { const f = kit.build('home', i + 1, i); world.add(f); O.push(f); } });
  steps.push(() => { for (let j = 0; j < 5; j++) { const f = kit.build('away', AWAY_NUMBERS[j], j + 5); world.add(f); X.push(f); } kit.seal(); });

  /* ---------- the telestrator, the chip, the confetti ---------- */
  const TP = 16, TN = TS * TP;
  const tc = mk(TN, TN);
  let ttex = null, tele = null;
  const HUD = { scene: new THREE.Scene(), cam: new THREE.OrthographicCamera(0, 1, 0, -1, -1, 1), chip: null, cv: null, tex: null, key: '' };
  const CN = 640;
  let conf = null, confSeed = null;
  steps.push(() => {
    ttex = tex(tc, { anisotropy: aniso });
    tele = new THREE.Mesh(new THREE.PlaneGeometry(TS, TS), basic({ map: ttex, transparent: true, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2 }));
    tele.rotation.x = -Math.PI / 2; tele.position.set(FX0 + TS / 2 - RIM.x, 0.04, FY0 + TS / 2); tele.renderOrder = 2;
    fixed.add(tele);
    // the shot's line in the air, from the hands to the ball: a glowing ribbon of points
    const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(64 * 3), 3)); lg.setDrawRange(0, 0);
    parts.trail = new THREE.Line(lg, new THREE.LineBasicMaterial({ color: '#ffd65a', transparent: true, opacity: 0.85, toneMapped: false, depthWrite: false }));
    parts.trail.renderOrder = 4; parts.trail.frustumCulled = false; fixed.add(parts.trail);
    HUD.cv = mk(512, 96);
    HUD.tex = tex(HUD.cv);
    HUD.chip = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), basic({ map: HUD.tex, transparent: true, depthTest: false, toneMapped: false }));
    HUD.chip.visible = false; HUD.scene.add(HUD.chip);
    conf = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.26, 0.15), basic({ side: THREE.DoubleSide, toneMapped: false }), CN);
    const r = rnd(5), cols = ['#ffd23f', '#1f4e79', '#ffffff', '#ffd23f', '#2f6aa0'], C = new THREE.Color();
    for (let i = 0; i < CN; i++) conf.setColorAt(i, C.set(cols[Math.floor(r() * cols.length)]));
    conf.frustumCulled = false; conf.visible = false; fixed.add(conf);
    confSeed = Array.from({ length: CN }, (_, i) => { const q = rnd(100 + i); return [q() * 50 - 25, q() * 36 - 2, q() * 34 + 14, q() * 6, q() * 6, 2 + q() * 3]; });
  });

  /* ---------- this run ---------- */
  let P = null;          // planRun's read of the run (court2d.js)
  let shot = null;       // { i, t0, feet, path, peak, dur, near, live, replay }
  const cam = { pos: new THREE.Vector3(), look: new THREE.Vector3(), up: new THREE.Vector3(0, 1, 0), fov: 45, shift: 0, set: false, mode: '', angle: '' };
  const open = { on: false, pos: new THREE.Vector3(), look: new THREE.Vector3(), fov: 45 };
  const T = { cut: 0, end: 0, rim: 0, wall: 0 };   // wall seconds: since the cut, since the ball came down (end runs slow at first, rim does not), in all
  const RIM_BEAT = 0.5, SLOW = 0.45, BEATER_BEAT = 0.85, BEATER_SLOW = 0.3;

  /* The coach's marker on the floor, once a run: what the board shows at the
     release, in the same colours, drawn fine so the players stay the picture. */
  function telestrate() {
    const g = tc.getContext('2d');
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, TN, TN);
    if (!P) { if (ttex) ttex.needsUpdate = true; return; }
    g.setTransform(TP, 0, 0, TP, -FX0 * TP, -FY0 * TP);
    g.lineCap = 'round'; g.lineJoin = 'round';
    const fi = shot ? shot.fi : P.F.length - 1;
    for (const r of P.routes) {
      const k = r.k[Math.min(fi, r.k.length - 1)];
      g.setLineDash([0.6, 0.5]); g.strokeStyle = 'rgba(255,255,255,.3)'; g.lineWidth = 0.16; g.stroke(r.path); g.setLineDash([]);
      if (k <= 0) continue;
      g.strokeStyle = 'rgba(80,210,255,.14)'; g.lineWidth = 0.5; g.stroke(r.path);
      g.strokeStyle = 'rgba(150,225,255,.7)'; g.lineWidth = 0.18; g.stroke(r.path);
      const { x, y } = r.end, c = Math.cos(r.ang), s = Math.sin(r.ang);
      g.fillStyle = g.strokeStyle = 'rgba(150,225,255,.8)'; g.lineWidth = 0.26; g.beginPath();
      if (r.kind === 'screen') { g.moveTo(x + s * 1.1, y - c * 1.1); g.lineTo(x - s * 1.1, y + c * 1.1); g.stroke(); }
      else { g.moveTo(x + c * 0.25, y + s * 0.25); g.lineTo(x - c * 0.8 + s * 0.5, y - s * 0.8 - c * 0.5); g.lineTo(x - c * 0.8 - s * 0.5, y - s * 0.8 + c * 0.5); g.closePath(); g.fill(); }
    }
    for (const p of P.passes) {
      if (p.at == null || !p.a) continue;
      g.setLineDash([0.9, 0.6]);
      g.strokeStyle = p.lost ? 'rgba(255,84,72,.9)' : 'rgba(255,214,90,.85)'; g.lineWidth = 0.2;
      g.beginPath(); g.moveTo(p.a.x, p.a.y); g.lineTo(p.b.x, p.b.y); g.stroke(); g.setLineDash([]);
    }
    // the shooter's space at the release: a ring as wide as his space to the closest defender
    const S = P.shot;
    if (S && S.from) {
      const d = clamp(S.open, 1.6, 12), c = openCol(d);
      g.fillStyle = 'rgba(' + c + ',.16)'; g.beginPath(); g.arc(S.from.x, S.from.y, d, 0, TAU); g.fill();
      g.strokeStyle = 'rgba(' + c + ',.95)'; g.lineWidth = 0.18; g.setLineDash([0.5, 0.35]); g.stroke(); g.setLineDash([]);
      // and the shot's line on the floor, from his feet to the rim
      g.beginPath(); g.moveTo(S.from.x, S.from.y); g.lineTo(RIM.x, RIM.y);
      g.strokeStyle = 'rgba(255,170,30,.22)'; g.lineWidth = 0.6; g.stroke();
      g.strokeStyle = 'rgba(255,214,90,.85)'; g.lineWidth = 0.18; g.stroke();
    }
    ttex.needsUpdate = true;
  }

  /* The chip, drawn once a text: rounded, bold, the space colour. */
  function chipTex(text, bg) {
    const key = text + bg;
    if (HUD.key === key) return;
    HUD.key = key;
    const g = HUD.cv.getContext('2d'), px = 44;
    g.clearRect(0, 0, 512, 96);
    g.font = '800 ' + px + 'px ' + FONT;
    const w = Math.min(500, g.measureText(text).width + px * 1.3), h = px * 1.8;
    g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.roundRect(256 - w / 2 + 2, 48 - h / 2 + 4, w, h, h * 0.28); g.fill();
    g.fillStyle = bg; g.beginPath(); g.roundRect(256 - w / 2, 48 - h / 2, w, h, h * 0.28); g.fill();
    g.fillStyle = '#111'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 256, 50);
    HUD.tex.needsUpdate = true; HUD.w = w; HUD.h = h;
  }

  /* The clock over the glass: redrawn only when its text changes. */
  function clockTex(text, zero) {
    const key = (text || '') + (zero ? '!' : '');
    if (parts.clockText === key) return;
    parts.clockText = key;
    const g = parts.clockCv.getContext('2d');
    g.fillStyle = '#07080b'; g.fillRect(0, 0, 128, 64);
    g.fillStyle = zero ? '#ff3b26' : '#ffc233'; g.font = '900 46px ' + FONT; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(text || '', 64, 35);
    parts.clockTex.needsUpdate = true;
  }

  /* ---------- the ball ---------- */
  const B2 = { x: 0, y: 0, z: 0 }, BV = new THREE.Vector3(), AW = { t: 0, made: false, seed: 0 };
  /* World height of the sim's ball on the shot: its arc (fr.b[2], which runs
     from the release height to nothing at the rim) rides on the line from
     the hands (1 ft over the release height) up to the rim. */
  const shotY = (z, k) => z + 1 + (RIM_H - 1) * k;
  /* Where the ball is: the sim's, then playing out (in, or off the rim).
     after: { t, made, seed }, t in wall seconds here so it falls at its own speed. */
  function ballPos(fr, after, out) {
    if (!after) {
      if (fr.sk != null) return W3(fr.b[0], fr.b[1], shotY(fr.b[2] || 0, fr.sk), out);
      let y = Math.max(0.4, (fr.b[2] || 0) + 0.4);
      // in the shooter's hands the ball goes up with them, to where the sim lets it go
      if (shot && shot.path.length && fr.h && fr.h === shot.who) y = lerp(y, shot.path[0].p.y, smooth(1 - (fr.t - shot.t0) / 0.3));
      return W3(fr.b[0], fr.b[1], y, out);
    }
    ballAfter(fr, after, B2);
    const t = after.t;
    let y;
    if (after.made) {
      // through the net, then off the floor
      if (t < 0.22) y = RIM_H - 0.3 - (t / 0.22) * 2.2;
      else { const u = t - 0.22, v0 = -10, y0 = RIM_H - 2.5, tf = (v0 + Math.sqrt(v0 * v0 + 64 * (y0 - 0.4))) / 32; y = u < tf ? y0 + v0 * u - 16 * u * u : 0.4 + B2.z * 0.7; }
    } else {
      // off the iron: a hop up off the rim, then down and bouncing
      const v0 = 9, tf = (v0 + Math.sqrt(v0 * v0 + 64 * (RIM_H + 0.4 - 0.4))) / 32;
      y = t < tf ? RIM_H + 0.4 + v0 * t - 16 * t * t : 0.4 + B2.z * 0.6;
      if (t < 0.12) { B2.x = RIM.x + (B2.x - RIM.x) * 0.3; B2.y = RIM.y + (B2.y - RIM.y) * 0.3; }
    }
    return W3(B2.x, B2.y, Math.max(0.4, y), out);
  }

  /* ---------- the camera ---------- */
  const RV = new THREE.Vector3(0, RIM_H, RIM.y), tmp = new THREE.Vector3(), V1 = new THREE.Vector3(), V2 = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), DOWN_UP = new THREE.Vector3(0, 0, -1);
  const fitCam = new THREE.PerspectiveCamera();
  const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
  /* Is every point in the frame (NDC margins mx, the top ty, the bottom by)? */
  function inFrame(pts, mx, ty, by) {
    fitCam.updateMatrixWorld();
    for (const p of pts) {
      tmp.copy(p).applyMatrix4(fitCam.matrixWorldInverse);
      if (tmp.z > -0.6) return false;
      tmp.applyMatrix4(fitCam.projectionMatrix);
      if (Math.abs(tmp.x) > mx || tmp.y > ty || tmp.y < -by) return false;
    }
    return true;
  }
  /* Pull back along dir from look until every point is in the frame, at this fov and aspect. */
  function fit(look, dir, fov, aspect, pts, mx, ty, by, lo, hi, shift) {
    fitCam.fov = fov; fitCam.aspect = aspect; fitCam.near = 0.5; fitCam.far = 500; lens(fitCam, shift); fitCam.updateProjectionMatrix();
    const ok = d => { fitCam.position.copy(look).addScaledVector(dir, d); fitCam.up.copy(UP); fitCam.lookAt(look); return inFrame(pts, mx, ty, by); };
    if (ok(lo)) return lo;
    let a = lo, b = hi;
    for (let n = 0; n < 14; n++) { const m = (a + b) / 2; if (ok(m)) b = m; else a = m; }
    return b;
  }
  /* A camera that does not move: widen its lens until every point is in. */
  function fitFov(pos, look, aspect, pts, mx, ty, by, lo, hi) {
    fitCam.aspect = aspect; fitCam.near = 0.5; fitCam.far = 500; fitCam.clearViewOffset();
    fitCam.position.copy(pos); fitCam.up.copy(UP); fitCam.lookAt(look);
    const ok = f => { fitCam.fov = f; fitCam.updateProjectionMatrix(); return inFrame(pts, mx, ty, by); };
    if (ok(lo)) return lo;
    let a = lo, b = hi;
    for (let n = 0; n < 10; n++) { const m = (a + b) / 2; if (ok(m)) b = m; else a = m; }
    return b;
  }

  /* A lens shift: the look point sits shift (NDC) under the middle of the
     frame, so what is above it (the rim) rides high, clear of the banner. */
  function lens(c, shift) {
    if (!shift) { c.clearViewOffset(); return; }
    c.setViewOffset(1000 * c.aspect, 1000, 0, shift * 500, 1000 * c.aspect, 1000);
  }

  /* What the camera wants this frame: { pos, look, fov, shift, mode, angle, rate }.
     k: 0 to 1 of the ball's flight (1 after). mode is 'shot' or 'wide'. */
  /* How clear the lens has the shooter from a camera at look + dir * dist:
     the smallest angle (degrees) between him and any other man nearer the
     lens. Small: somebody stands in the way. */
  function clearOf(fr, look, dir, dist) {
    const S = shot.feet, cx = look.x + dir.x * dist, cy = look.y + dir.y * dist, cz = look.z + dir.z * dist;
    const tx = S.x - cx, ty = 4.5 - cy, tz = S.z - cz, tl = Math.hypot(tx, ty, tz);
    let m = 180;
    for (let n = 0; n < 10; n++) {
      if (n === shot.i) continue;
      const a = n < 5 ? fr.o : fr.x, j = (n % 5) * 2;
      const px = a[j] - RIM.x - cx, py = 4.5 - cy, pz = a[j + 1] - cz, pl = Math.hypot(px, py, pz);
      if (pl > tl - 1) continue;
      m = Math.min(m, Math.acos(clamp((px * tx + py * ty + pz * tz) / (pl * tl), -1, 1)) * 180 / Math.PI);
    }
    return m;
  }
  /* Of two sides (1 and -1) for a camera, the one that sees the shooter
     clear (QA 2026-12-10: a defender between the lens and him made a WIDE
     OPEN shot look contested, and hid a miss's shooter): the first unless
     somebody is in its way and the other is clearer. Picked once a run. */
  function clearSide(fr, mk) {
    const a = clearOf(fr, ...mk(1)), b = clearOf(fr, ...mk(-1));
    return { side: a < 9 && b > a ? -1 : 1, clear: Math.max(a, b) };
  }

  function want(fr, aw, aspect, celebrate, replay) {
    const portrait = aspect < 0.9;
    const S = shot.feet;                              // where he went up, in three
    const d = V1.set(S.x, 0, S.z - RIM.y); if (d.lengthSq() < 1) d.set(0, 0, 1); d.normalize();   // rim to shooter
    const side = V2.set(-d.z, 0, d.x); if (side.x * S.x > 0) side.negate();   // the shoulder toward the middle
    const L = shot.live, flip = L.flip ? -1 : 1;
    if (Math.abs(S.x) < 6) side.multiplyScalar(flip);
    const head = v3(S.x, 6.4, S.z), feet = v3(S.x, 0.2, S.z);
    const k = aw ? 1 : fr.sk || 0;
    const bp = ballPos(fr, aw, BV);
    const ball = [bp.clone().setY(bp.y + 0.5), bp.clone().setY(bp.y - 0.5)];
    const hoop = [RV.clone().setX(-1), RV.clone().setX(1), v3(0, RIM_H - 1.6, RIM.y)];
    if (celebrate && !shot.near) {
      /* THE HERO: a jumper won it, so the camera goes to him, low, from the
         middle of the floor and a step toward the rim (his man is between
         him and the basket, so never from straight in front), drifting round */
      const turn = 0.3 + Math.min(0.45, T.end * 0.07);
      const look = v3(S.x, 4.9, S.z);
      /* and from the side away from the closest man, so he is never between
         the lens and the hero (QA 2026-12-10: the three's hero shot was his
         defender's back) */
      let bx = 0, bz = 0, bd = 1e9;
      for (let j = 0; j < 5; j++) { const x = fr.x[2 * j] - RIM.x - S.x, z = fr.x[2 * j + 1] - S.z, q = x * x + z * z; if (q < bd) { bd = q; bx = x; bz = z; } }
      const hs = side.clone();
      if (shot.hs == null) {
        // picked once (at the drift's widest), so the drift never swings across him
        const a1 = d.clone().multiplyScalar(-0.75).add(hs).normalize(), a2 = d.clone().multiplyScalar(-0.75).sub(hs).normalize();
        shot.hs = bd < 400 && a2.x * bx + a2.z * bz < a1.x * bx + a1.z * bz ? -1 : 1;
      }
      hs.multiplyScalar(shot.hs);
      const dir = d.clone().multiplyScalar(-turn).addScaledVector(hs, 1).setY(-0.14).normalize();
      const fov = portrait ? 52 : 40;
      /* he rides in the top half of the picture: the card comes up over the bottom */
      const dist = fit(look, dir, fov, aspect, [head.clone().setY(9.4), feet, head.clone().addScaledVector(side, 3.2), head.clone().addScaledVector(side, -3.2)], 0.8, 0.9, 0.05, 8, 60, HERO_SHIFT);
      return { pos: look.clone().addScaledVector(dir, dist), look, fov, shift: HERO_SHIFT, mode: 'wide', angle: 'hero', rate: 1.6 };
    }
    if (celebrate) {
      // THE CELEBRATION: back and up, the hoop, the shooter and the floor round him, drifting
      const look = v3(S.x * 0.45, 2, lerp(S.z, RIM.y, 0.4) + 3);
      const turn = 0.35 + Math.min(0.5, T.end * 0.07) * (L.flip ? -1 : 1);
      const dir = d.clone().multiplyScalar(0.8).addScaledVector(side, turn).setY(0.5).normalize();
      const fov = portrait ? 56 : 44;
      const pts = [v3(0, 13, COURT.BOARD), head, feet, v3(S.x - 4, 0, S.z + 4), v3(S.x + 4, 0, S.z + 4)];
      const dist = fit(look, dir, fov, aspect, pts, 0.86, 0.8, 0.86, 12, 150, 0.15);
      return { pos: look.clone().addScaledVector(dir, dist), look, fov, shift: 0.15, mode: 'wide', angle: 'wide', rate: 1.6 };
    }
    const angle = replay || (L.b && (aw || k >= L.cutAt) ? L.b : L.a);
    if (angle === 'net') {
      /* THE BASELINE CORNER: on the far side of the basket from the
         shooter, at the rim's height, the net with him beyond it */
      const sx = S.x > 0.5 ? -1 : S.x < -0.5 ? 1 : flip;
      const look = RV.clone().lerp(head, shot.near ? 0.12 : 0.22); look.y = lerp(8.2, 8.8, k);
      /* a touch over the rim's height, so the men in the lane sit low in the
         picture and the shooter shows over them (it was under the rim,
         looking up into their backs) */
      const dir = v3(sx * 0.92, 0.1, -0.34).normalize();
      const fov = portrait ? 58 : 46;
      const pts = [...hoop, ...ball, v3(0, 13.2, COURT.BOARD)];
      if (!aw || aw.t < 0.6) pts.push(head.clone().setY(7.4));
      if (shot.peak && !aw) pts.push(shot.peak);
      let dist = fit(look, dir, fov, aspect, pts, 0.86, 0.86, 0.84, 8, 40, 0.1);
      if (dir.y < 0) dist = Math.min(dist, (look.y - 3) / -dir.y);   // never down in the floor
      return { pos: look.clone().addScaledVector(dir, dist), look, fov, shift: 0.1, mode: 'shot', angle, rate: 2.2 };
    }
    if (angle === 'above') {
      /* ABOVE THE GLASS: looking down through the rim at the ball coming up to it */
      const far = Math.hypot(S.x, S.z - RIM.y);
      const pos = v3((S.x > 0 ? -1 : 1) * 1.4, 20, RIM.y - 0.5);
      const look = v3(S.x * 0.3, 2, RIM.y + clamp(far * 0.4, 2.6, 11));
      const pts = [...hoop, ...ball, head, feet];
      const fov = fitFov(pos, look, aspect, pts, 0.88, 0.86, 0.9, portrait ? 48 : 36, 88);
      return { pos, look, fov, shift: 0, mode: 'shot', angle, rate: 2.2 };
    }
    if (angle === 'slash' || angle === 'slash2') {
      /* THE SLASH CAMERA, for a finish at the rim: off the wing on his open
         side, head high, the rim in the top third */
      const s0 = S.x > 0.5 ? -1 : S.x < -0.5 ? 1 : flip;
      if (shot.slash == null) {
        // neither side clear (two men on him): the camera goes up and looks over them
        const c = clearSide(fr, q => [v3(S.x * 0.5, 5.6, RIM.y + 0.6), v3(s0 * q * 0.7, 0.5, 1).normalize(), 24]);
        shot.slash = c.side; shot.slashUp = c.clear < 9 ? 0.32 : 0;
      }
      const sx = s0 * shot.slash * (angle === 'slash2' ? -1 : 1);
      const e = smooth(k * 0.9 + (aw ? aw.t * 0.8 : 0));
      const look = v3(S.x * 0.5, lerp(5.6, 6.6, e), RIM.y + 0.6);
      const dir = v3(sx * 0.7, lerp(0.5, 0.56, e) + shot.slashUp, 1).normalize();
      const fov = portrait ? lerp(52, 46, e) : lerp(46, 40, e);
      const pts = [...hoop, ...ball, v3(0, 13, COURT.BOARD), head.clone().setY(8.6)];
      if (!aw || aw.t < 0.5) pts.push(feet, head.clone().addScaledVector(side, 1.4), head.clone().addScaledVector(side, -1.4));
      const dist = fit(look, dir, fov, aspect, pts, 0.84, 0.82, 0.86, 9, 120, 0.2);
      return { pos: look.clone().addScaledVector(dir, dist), look, fov, shift: 0.2, mode: 'shot', angle, rate: aw ? 2.2 : 3 };
    }
    // OVER THE SHOULDER at the release, then up the ball's path to the rim
    const e = smooth(k * 0.9 + (aw ? aw.t * 0.8 : 0));
    /* aimed under the rim, so the hoop rides in the top third */
    const look = head.clone().lerp(RV, lerp(0.55, 0.8, e)); look.y = lerp(5.6, 6.6, e);
    const sw = portrait ? 0.32 : 0.42;
    if (shot.shoulder == null) { const l0 = head.clone().lerp(RV, 0.55).setY(5.6); shot.shoulder = clearSide(fr, q => [l0, d.clone().addScaledVector(side, sw * q).setY(0.06).normalize(), 16]).side; }
    const dir = d.clone().addScaledVector(side, sw * shot.shoulder).setY(lerp(0.06, 0.12, e)).normalize();
    const fov = portrait ? lerp(54, 46, e) : lerp(50, 42, e);
    /* (the ball, not the top of its arc: the camera rides up with it and comes back down to the rim) */
    const pts = [...hoop, ...ball];
    if (!aw || aw.t < 0.5) {
      // his shoulders and his hands, both sides, not just a line up his middle
      for (const sx of [-1.3, 1.3]) pts.push(head.clone().addScaledVector(side, sx), head.clone().addScaledVector(side, sx * 0.6).setY(9));
      if (e < 0.4) pts.push(feet);
    }
    const dist = fit(look, dir, fov, aspect, pts, 0.84, 0.86, 0.86, 6, 120, SHIFT);
    return { pos: look.clone().addScaledVector(dir, dist), look, fov, shift: SHIFT, mode: 'shot', angle: 'shoulder', rate: aw ? 2.4 : 3.4 };
  }

  /* ---------- drawing ---------- */
  let size = '', W = 1, H = 1;
  function resize(w, h, dpr) {
    const key = w + 'x' + h + 'x' + dpr;
    if (key === size) return;
    size = key; W = w; H = h;
    renderer.setPixelRatio(dpr); renderer.setSize(w, h, false);
    camera.aspect = w / Math.max(1, h); camera.updateProjectionMatrix();
    HUD.cam.left = 0; HUD.cam.right = w; HUD.cam.top = 0; HUD.cam.bottom = -h; HUD.cam.updateProjectionMatrix();
  }

  const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), ONE = new THREE.Vector3(1, 1, 1), PV = new THREE.Vector3(), SC = new THREE.Vector3(), QI = new THREE.Quaternion();
  const face = deg => Math.atan2(Math.cos(deg * Math.PI / 180), Math.sin(deg * Math.PI / 180));
  let nsh = 0;
  const shadow = (x, z, w, d = w, rot = 0) => { if (nsh >= NSH) return; M4.compose(PV.set(x, 0.03, z), Q.setFromAxisAngle(UP, rot), SC.set(w, 1, d)); parts.shadows.setMatrixAt(nsh++, M4); };

  /* A body on the floor: where the frame has him, the pose, his shadows. */
  function place(f, n, x, y, deg, p, dt) {
    const tr = track[n], px = x - RIM.x;
    // how fast he is going, off the frames (game seconds), so a man who has stopped stands
    if (tr.t != null && p.gt != null && Math.abs(tr.t - p.gt) > 1e-4) tr.v = Math.hypot(px - tr.x, y - tr.z) / Math.abs(tr.t - p.gt);
    else if (tr.t == null) tr.v = 0;
    tr.x = px; tr.z = y; tr.t = p.gt;
    f.position.set(px, 0, y);
    f.rotation.y = face(deg);
    p.speed = tr.v; p.t = T.wall; p.dt = dt; p.i = n;
    kit.pose(f, p);
    const U = f.userData, c = Math.cos(f.rotation.y), s = Math.sin(f.rotation.y), lift = U.lift;
    shadow(px + lift * 0.1, y + lift * 0.16, 3.7 + lift * 0.5);
    for (let k = 0; k < 2; k++) {
      const lx = U.feet[k * 3], lz = U.feet[k * 3 + 1], up = U.feet[k * 3 + 2], q = clamp(1 - up / 0.9, 0, 1);
      if (q > 0.02) shadow(px + lx * c + lz * s, y - lx * s + lz * c, 1.05 * q, 1.7 * q, f.rotation.y);
    }
  }

  /* One frame of the span. fr and opts as the board gets them; dt wall seconds.
     opts adds (shotcam.js): from (the board's framing, for the opening), clock
     and zero (the page's clock), replay (an angle, on a replay). */
  function draw(fr, opts, dt, snap) {
    if (snap) { HUD.at = null; T.beat = false; T.cut = 0; T.end = 0; T.rim = 0; for (const tr of track) tr.t = null; open.on = false; cam.set = false; }
    T.wall += dt; T.cut += dt;
    const after = opts.after || null, winner = !!(P && P.winner);
    /* a beat of slow motion at the rim: the ball takes its first half second
       there at SLOW of real speed (only the picture: the page's clock is its own) */
    /* a buzzer beater (the horn went with the ball in the air) gets the longer,
       slower beat: an early make is a play, this is the moment */
    if (after && T.rim === 0) T.beat = !!(after.made && P && P.winner && opts.zero);
    if (after) { T.rim += dt; T.end += dt * (T.beat ? (T.rim < BEATER_BEAT ? BEATER_SLOW : 1) : T.rim < RIM_BEAT ? SLOW : 1); }
    const made = after ? after.made : false;
    /* the ball plays out on the wall clock (the page fast forwards its own, the dead time) */
    const aw = after ? (AW.t = Math.min(T.end, 6), AW.made = made, AW.seed = after.seed, AW) : null;
    const lost = !!(after && !made && P && P.res && P.res.outcome === 'lose');
    const cheerO = made && winner && T.end > 0.3 ? 1 : lost && T.end > 0.55 ? -1 : 0;
    const cheerX = made && winner && T.end > 0.5 ? -1 : lost && T.end > 0.7 ? 1 : 0;
    nsh = 0;
    for (let i = 0; i < 5; i++) {
      const isShooter = shot && i === shot.i;
      let jump = null;
      const react = isShooter && cheerO !== 0 && T.end > 0.9;   // his follow through first, then he reacts
      if (isShooter && !react) {
        if (after) jump = RELEASE + shot.dur + T.end;
        else if (fr.sk != null) jump = RELEASE + fr.sk * shot.dur;
        else if (fr.t - shot.t0 < 0.5) jump = RELEASE - (fr.t - shot.t0);
      }
      place(O[i], i, fr.o[2 * i], fr.o[2 * i + 1], fr.f ? fr.f[i] : 270,
        { code: fr.k ? fr.k[i] : 0, gait: fr.g ? fr.g[i] : 0, jump, finish: isShooter && shot.near, cheer: isShooter && !react ? 0 : cheerO, snap, gt: fr.t }, dt);
    }
    for (let j = 0; j < 5; j++) {
      const code = fr.k ? fr.k[5 + j] : 0;
      /* how high his hand can get: a man on the shooter goes all the way up;
         one 8 ft off him is a late, low reach, so a WIDE OPEN shot never looks
         contested from behind the shooter (QA 2026-12-10) */
      const off = shot ? Math.hypot(fr.x[2 * j] - RIM.x - shot.feet.x, fr.x[2 * j + 1] - shot.feet.z) : 0;
      place(X[j], 5 + j, fr.x[2 * j], fr.x[2 * j + 1], fr.f ? fr.f[5 + j] : 90,
        { code, def: true, gait: fr.g ? fr.g[5 + j] : 0, close: code === 4 ? clamp((fr.sk != null ? fr.sk : 1) * 3 + 0.35, 0, 1) : null, reach: clamp((8.5 - off) / 4.5, 0, 1), cheer: cheerX, snap, gt: fr.t }, dt);
    }
    const bp = ballPos(fr, aw, parts.ball.position);
    // backspin in the air, a roll on the floor
    parts.ball.rotation.x -= dt * (fr.sk != null && !after ? 11 : 5); parts.ball.rotation.z += dt * 1.5;
    parts.ball.visible = true;
    { const bs = 1.2 + bp.y * 0.07; shadow(bp.x + bp.y * 0.05, bp.z + bp.y * 0.08, bs * clamp(1.5 - bp.y * 0.06, 0.5, 1.5)); }
    parts.shadows.count = nsh; parts.shadows.instanceMatrix.needsUpdate = true;
    // the shot's line in the air: the ball's own path so far, from the hands
    if (shot && shot.path) {
      const arr = parts.trail.geometry.attributes.position.array;
      const k = after ? 1 : fr.sk == null ? -1 : fr.sk;
      let n = 0;
      for (const q of shot.path) { if (q.k > k + 1e-6 || n >= 63) break; arr[n * 3] = q.p.x; arr[n * 3 + 1] = q.p.y; arr[n * 3 + 2] = q.p.z; n++; }
      if (!after && k >= 0 && n < 63) { arr[n * 3] = bp.x; arr[n * 3 + 1] = bp.y; arr[n * 3 + 2] = bp.z; n++; }
      parts.trail.geometry.setDrawRange(0, n); parts.trail.geometry.attributes.position.needsUpdate = true;
      parts.trail.material.opacity = after ? Math.max(0, 0.85 - T.end * 1.2) : 0.85;
    }
    // the rim: a rattle on a miss
    const te = after ? T.end : -1;
    const shake = after && !made && te < 0.35 ? Math.sin(te * 70) * 0.06 * (1 - te / 0.35) : 0;
    parts.rim.position.x = shake; parts.rim.rotation.y = shake * 0.5;
    // the net: stretched down by a make and snapping back, swinging off a miss
    {
      const p = parts.net.geometry.attributes.position, base = parts.netBase;
      const pull = made && te >= 0 && te < 1.6 ? Math.sin(clamp(te / 0.3, 0, 1) * Math.PI) * 0.55 * Math.exp(-te * 1.3) + Math.sin(te * 18) * 0.07 * Math.exp(-te * 3) : 0;
      const swing = !made && te >= 0 && te < 1.4 ? Math.sin(te * 14) * 0.13 * Math.exp(-te * 2.5) : 0;
      for (let i = 0; i < p.count; i++) {
        const y0 = base[i * 3 + 1], k = (0.775 - y0) / 1.55;
        p.array[i * 3 + 1] = y0 - pull * k * 1.3;
        p.array[i * 3] = base[i * 3] * (1 - pull * k * 0.35) + swing * k + shake * (1 - k);
        p.array[i * 3 + 2] = base[i * 3 + 2] * (1 - pull * k * 0.35) + swing * k * 0.4;
      }
      p.needsUpdate = true;
    }
    /* THE ROOM. A make pops the light at the rim and brings the crowd up; a
       winner keeps them up and bouncing, with flashes in the stands; a miss
       that loses it takes the light down a touch. */
    const pop = made ? Math.max(0, 1 - te / 0.5) : 0;
    parts.kick.intensity = 30 + 130 * pop;
    parts.burst.visible = pop > 0.01; parts.burst.material.opacity = pop * 0.9; { const s = 3 + (1 - pop) * 9; parts.burst.scale.set(s, s, 1); }
    const up = made ? (winner ? smooth(te / 0.5) : smooth(te / 0.35) * Math.max(0, 1 - Math.max(0, te - 0.9) / 0.8) * 0.55) : 0;
    CROWD.u.uT.value = T.wall; CROWD.u.uUp.value = up; CROWD.u.uJump.value = winner ? up : 0;
    CROWD.mesh.material.color.setScalar(1 + up * (winner ? 1.1 : 0.6) + pop * 0.7);
    renderer.toneMappingExposure = 1.12 - (lost ? smooth(te / 0.8) * 0.2 : 0);
    parts.ribbon.map = made && winner && te > 0.2 ? parts.winTex : parts.ribbonTex;
    parts.ribbonTex.offset.x = T.wall * 0.012; parts.winTex.offset.x = T.wall * 0.05;
    {
      const g = parts.flash.geometry, arr = g.attributes.position.array;
      let n = 0;
      if (made && winner && te > 0.15 && CROWD.n) {
        const tick = Math.floor(T.wall * 16);
        for (let k = 0; k < FLASHES; k++) { const h = hash(tick * 131 + k * 7919); if ((h & 7) > 2) continue; const c = (h >>> 3) % CROWD.n; arr[n * 3] = CROWD.at[c * 3]; arr[n * 3 + 1] = CROWD.at[c * 3 + 1]; arr[n * 3 + 2] = CROWD.at[c * 3 + 2]; n++; }
        g.attributes.position.needsUpdate = true;
      }
      g.setDrawRange(0, n);
    }
    // the clock over the glass, and the light round it at 0.0
    const zero = !!opts.zero;
    clockTex(opts.clock != null ? String(opts.clock) : Math.max(0, fr.t).toFixed(1), zero);
    parts.lamp.color.set(zero ? '#ff2a14' : '#e9ecef');
    // confetti on a made winner
    const conT = made && winner ? te - 0.25 : -1;
    conf.visible = conT > 0;
    if (conf.visible) {
      const sx = shot ? shot.feet.x * 0.5 : 0;
      for (let i = 0; i < CN; i++) {
        const s = confSeed[i], y = s[2] - conT * s[5] * 1.9;
        PV.set(sx + s[0] + Math.sin(conT * 1.5 + s[3]) * 1.5, Math.max(0.06, y), s[1] + Math.cos(conT + s[4]));
        if (y > 0.06) E.set(conT * s[5] + s[3], conT * 2 + s[4], s[3]); else E.set(Math.PI / 2, 0, s[3]);
        Q.setFromEuler(E); M4.compose(PV, Q, ONE); conf.setMatrixAt(i, M4);
      }
      conf.instanceMatrix.needsUpdate = true;
    }
    // the coach's marker steps back once the ball is up, so the players are the picture
    tele.material.opacity = made && winner ? lerp(0.6, 0.3, smooth(te / 1.2)) : lerp(1, 0.6, smooth((T.cut - OPEN_HOLD) / OPEN));

    /* THE CAMERA: the opening crane from the board's framing, then what the angle wants. */
    const celebrate = made && winner && te > 0.95 && !opts.replay;
    const w = want(fr, aw, camera.aspect, celebrate, opts.replay || null);
    if (snap && opts.from && !opts.replay) {
      // straight down on the same feet the board had in its frame
      // (never from above the lights: a wide framing gets a wider lens instead)
      const f = opts.from, fov = clamp(Math.atan(f.span / 2 / 46) * 360 / Math.PI, 40, 80);
      open.on = true; open.fov = fov;
      open.look.set(f.cx - RIM.x, 0, f.cy);
      open.pos.set(f.cx - RIM.x, f.span / 2 / Math.tan(fov * Math.PI / 360), f.cy);
    }
    const cutNow = cam.set && !snap && w.angle !== cam.angle;   // a new angle is a cut, never a swing through the players
    if (!cam.set || snap || cutNow) { cam.pos.copy(w.pos); cam.look.copy(w.look); cam.fov = w.fov; cam.shift = w.shift; cam.set = true; }
    else { const k = 1 - Math.exp(-Math.min(0.1, dt) * w.rate); cam.pos.lerp(w.pos, k); cam.look.lerp(w.look, k); cam.fov = lerp(cam.fov, w.fov, k); cam.shift = lerp(cam.shift, w.shift, k); }
    cam.mode = w.mode; cam.angle = w.angle;
    const oc = open.on ? smooth((T.cut - OPEN_HOLD) / OPEN) : 1;
    if (oc < 1) {
      const e = oc * oc * (3 - 2 * oc);
      camera.position.lerpVectors(open.pos, cam.pos, e); PV.lerpVectors(open.look, cam.look, Math.min(1, e * 1.25));
      camera.up.lerpVectors(DOWN_UP, UP, Math.min(1, e * 1.6)).normalize();
      camera.fov = lerp(open.fov, cam.fov, e); lens(camera, cam.shift * e);
      camera.lookAt(PV);
    } else {
      open.on = false;
      camera.position.copy(cam.pos); camera.up.copy(UP); camera.lookAt(cam.look); camera.fov = cam.fov; lens(camera, cam.shift);
    }
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    /* a man right under the lens, only his head poking up at the bottom of the
       picture, is a blur in the way: he steps out of it (never the shooter) */
    const hero = shot ? O[shot.i].position.distanceTo(camera.position) : 0;
    for (let n = 0; n < 10; n++) {
      const f = n < 5 ? O[n] : X[n - 5];
      if (shot && n === shot.i) { f.visible = true; continue; }
      PV.set(f.position.x, 6.6, f.position.z).project(camera);
      const dist = f.position.distanceTo(camera.position);
      f.visible = !(dist < 5 || (PV.z < 1 && PV.y < (dist < hero - 4 ? -0.45 : -0.8)));
    }
    // the read chip, by the shooter, kept in the band between the banner and the caption
    if (P && P.shot && P.shot.read && shot && (fr.sk != null || after)) {
      const a = !after ? clamp((fr.sk || 0) / 0.08, 0, 1) : clamp(1 - (te - (winner && made ? 0.1 : 0.9)) / 0.25, 0, 1);
      chipTex(P.shot.read, 'rgb(' + openCol(clamp(P.shot.open, 1.6, 12)) + ')');
      const cw = Math.min(W * 0.6, W >= 700 ? 190 : 160), ch = cw * HUD.h / HUD.w;
      /* never on the shooter (QA 2026-12-10: it sat on his feet): under his
         feet if the band has room, else beside him, else over his head */
      const sp = v => { PV.copy(v).project(camera); return PV.z > 1 ? null : { x: (PV.x + 1) / 2 * W, y: (1 - PV.y) / 2 * H }; };
      const lift = O[shot.i] ? O[shot.i].userData.lift || 0 : 0;
      const top = sp(V1.set(shot.feet.x, 9.6 + lift, shot.feet.z)), bot = sp(V2.set(shot.feet.x, lift, shot.feet.z));
      const lo = H * 0.17, hi = H * 0.76, gap = 6;
      let x = W / 2, y = hi - ch / 2;
      if (top && bot) {
        x = (top.x + bot.x) / 2;
        const half = Math.max(14, Math.abs(bot.y - top.y) * 0.16);
        // where it goes is picked once a run, so it does not hop as he rises
        // (under his feet first: the ball goes up over his head)
        const r0 = x + half + gap + cw, l0 = x - half - gap - cw;
        if (HUD.at == null) HUD.at = bot.y + gap + ch <= hi ? 'under' : r0 <= W - 8 || l0 >= 8 ? 'beside' : 'over';
        if (HUD.at === 'over') y = top.y - gap - ch / 2;
        else if (HUD.at === 'under') y = bot.y + gap + ch / 2;
        else {
          // beside him, on the side with more room, at his waist
          y = clamp((top.y + bot.y) / 2, lo + ch / 2, hi - ch / 2);
          const r = x + half + gap + cw / 2, l = x - half - gap - cw / 2;
          x = r + cw / 2 <= W - 8 ? r : l - cw / 2 >= 8 ? l : (W - x > x ? r : l);
        }
      }
      // from above the glass or under the net the players are a knot at the rim: the chip docks top left, as a graphic
      if (cam.angle === 'above' || cam.angle === 'net') { x = 10 + cw / 2; y = lo + ch / 2; }
      x = clamp(x, 8 + cw / 2, W - 8 - cw / 2); y = clamp(y, lo + ch / 2, hi - ch / 2);
      HUD.chip.visible = a > 0.01; HUD.chip.material.opacity = a;
      HUD.chip.scale.set(cw * 512 / HUD.w, ch * 96 / HUD.h, 1); HUD.chip.position.set(x, -y, 0);
      HUD.box = HUD.chip.visible ? { x: x - cw / 2, y: y - ch / 2, w: cw, h: ch } : null;
    } else { HUD.chip.visible = false; HUD.box = null; }
    render();
  }

  /* Two passes: the moving things mirrored under the floor, then the floor
     (glossy, a little see through) and everything over it, then the chip. */
  function render() {
    renderer.info.reset();
    renderer.setClearColor(BG, 1); renderer.clear();
    fixed.visible = false;
    world.scale.y = -1;
    renderer.render(scene, camera);
    renderer.clearDepth();
    world.scale.y = 1; fixed.visible = true;
    renderer.render(scene, camera);
    if (HUD.chip.visible) { renderer.clearDepth(); renderer.render(HUD.scene, HUD.cam); }
  }

  /* A new run: planRun's read of it (court2d.js), or null. */
  function setRun(plan, force) {
    P = plan; shot = null; cam.set = false; open.on = false;
    if (P && P.shot && P.shot.from && P.F) {
      const F = P.F, f0 = F.findIndex(f => f.sk != null);
      if (f0 >= 0) {
        const fr = F[f0], i = P.shot.i;
        const sx = i >= 0 ? fr.o[2 * i] : P.shot.from.x, sy = i >= 0 ? fr.o[2 * i + 1] : P.shot.from.y;
        // the ball's path as the sim flew it, frame by frame, and its peak
        const path = []; let peak = null;
        for (let f = f0; f < F.length && F[f].sk != null; f++) {
          const p = W3(F[f].b[0], F[f].b[1], shotY(F[f].b[2] || 0, F[f].sk));
          path.push({ k: F[f].sk, p });
          if (!peak || p.y > peak.y) peak = p.clone();
        }
        // seconds of flight: the frames say it (sk runs 0 to 1 over the shot)
        const last = F.findLastIndex ? F.findLastIndex(f => f.sk != null) : f0;
        const kEnd = F[last].sk || 1, dur = kEnd > 0.05 ? (F[f0].t - F[last].t) / kEnd : 1;
        const feet = W3(sx, sy), near = Math.hypot(feet.x, feet.z - RIM.y) < 9;
        const seed = (P.res && P.res.seed) >>> 0;
        shot = { i, who: P.shot.who, fi: f0, t0: fr.t, feet, path, peak, dur: clamp(dur, 0.3, 2), near, live: Object.assign(anglesOf(seed, near), force || null), replay: replayAngle(seed, near) };
      }
    }
    telestrate();
  }

  /* Build what is left, compile every shader, and draw once (that last part
     uploads the textures and compiles what compileAsync leaves). */
  async function warm(w, h, dpr, idle) {
    while (steps.length) { steps.shift()(); if (idle) await idle(); }
    resize(w, h, dpr);
    HUD.chip.visible = true; conf.visible = true; parts.burst.visible = true; parts.flash.geometry.setDrawRange(0, 1); chipTex('OPEN LOOK · 50%', 'rgb(255,210,63)'); clockTex('22.0', false);
    // compileAsync only where the driver compiles in parallel (it warns otherwise)
    if (renderer.compileAsync && renderer.extensions.has('KHR_parallel_shader_compile')) { await renderer.compileAsync(scene, camera); await renderer.compileAsync(HUD.scene, HUD.cam); }
    else { renderer.compile(scene, camera); if (idle) await idle(); renderer.compile(HUD.scene, HUD.cam); }
    if (idle) await idle();
    telestrate();
    render();
    HUD.chip.visible = false; conf.visible = false; parts.burst.visible = false; parts.flash.geometry.setDrawRange(0, 0);
  }

  return {
    warm, setRun, draw, resize, render,
    get ready() { return steps.length === 0; },
    chipBox: () => HUD.box || null,
    /* the page's clock changed (shotcam.js watches it): the one over the glass follows at once */
    setClock(text, zero) { clockTex(text, !!zero); parts.lamp.color.set(zero ? '#ff2a14' : '#e9ecef'); },
    camMode: () => cam.mode,
    camAngle: () => cam.angle,
    /* for the checks: where the rim and the ball are in the picture (CSS px), the clock over the glass, the lamp */
    probe() {
      const at = v => { PV.copy(v).project(camera); return { x: Math.round((PV.x + 1) / 2 * W), y: Math.round((1 - PV.y) / 2 * H), front: PV.z < 1 }; };
      return { rim: at(RV), ball: at(parts.ball.position), clock: parts.clockText, lamp: parts.lamp.color.getHexString() === 'ff2a14', crowd: CROWD.n, up: +CROWD.u.uUp.value.toFixed(2), w: W, h: H };
    },
    angles: () => shot ? { live: shot.live, replay: shot.replay, near: shot.near } : null,
    /* for perf work (scripts only): n pictures of the last frame, each forced through the GPU; ms a picture.
       off: names of things to leave out, to see what each costs */
    bench(n = 20, off = []) {
      const gl = renderer.getContext(), px = new Uint8Array(4), G = { crowd: CROWD.mesh, floor: parts.floor, fixed, world };
      const was = off.map(k => G[k] && G[k].visible);
      off.forEach(k => { if (G[k]) G[k].visible = false; });
      const noMirror = off.includes('mirror'), keep = render;
      const t0 = performance.now();
      for (let i = 0; i < n; i++) { if (noMirror) { renderer.info.reset(); renderer.setClearColor(BG, 1); renderer.clear(); renderer.render(scene, camera); } else keep(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); }
      const ms = (performance.now() - t0) / n;
      off.forEach((k, i) => { if (G[k]) G[k].visible = was[i]; });
      return { ms: +ms.toFixed(1), calls: renderer.info.render.calls, tris: renderer.info.render.triangles, crowd: CROWD.n };
    },
    stats: () => ({ calls: renderer.info.render.calls, tris: renderer.info.render.triangles, figures: PARTS * 10 }),
    dispose() { renderer.dispose(); kit.dispose(); }
  };
}
