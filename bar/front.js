/* Run The Pub: the front of the building, seen from the street.
 *
 * The owner, 2026-12-22, of a golden hour scene another game made: "Option 3 and make no mistakes and I want maximum
 * detail". Option 3 was: a street view of the pub for the home screen, then that look in the live game.
 *
 * The room is a cutaway: it has no south wall, no east face, no upper floor and no roof, because you play looking
 * down into it. From the street that reads as a stage set. This file is the rest of the building, shown only for the
 * street view (`render.js` hides it while you play): a brick front with real openings, so the room you built is what
 * shows through the glass; a painted timber shopfront with the pub's own name on the fascia; an upper floor with lit
 * windows; a cornice, a parapet, a roof and a chimney; the east side with an old painted sign; lamps, string lights,
 * flower boxes and baskets.
 *
 * It is drawn the way the room is: boxes in the pixel board material, bricks painted on a canvas, glows as sprites.
 * No picture files. Nothing here is part of the game's rules.
 *
 * Sizes are in the room's own units (`room.js` W, Zof; a wall is 3.4 high). The front wall stands at y = 0, the east
 * wall at x = map.w + 0.2, and the street is y < 0. */
import * as THREE from '/assets/vendor/three-0.180.0/three.module.min.js';
import { W, Zof, K, Prop, WOOD, PLAIN, painted, canvasTex, glowTex, paintWall } from './room.js?v=72';
import { bench, barrel, crate, wheelie, keg, basket, windowBox, swan } from './outdoors.js?v=15';

const GROUND = 3.4, TOP = 6.3, ROOF = 6.62;   // the shopfront's height, the upper floor's, the parapet's
const IRON = 0x18181b;
/* THE FRONT IS YOUR PUB (the owner, 2026-12-22: "the bar exterior also matches your bar and I want it to resemble a much
   dive-ier bar to start and it should change to reflect your bar as you upgrade"). `opt.grade` is 0 to 1: how far the
   pub has come (its levels and its chapter, `frontGrade`). A new pub is a dive from the street: bare timber, a plywood
   board with the name stencilled on, boarded top lights, a taped pane, one bare bulb, dark rooms upstairs, a bin and
   crates on the pavement, a tag on the side wall. Each step up shows: paint, a real fascia, lamps, lit rooms, flower
   boxes, string lights, barrels, a bench, baskets, gold lines, dentils and quoins, and at the top a ring of bulbs.
   Two pieces answer for themselves: the Door and sign level paints the shopfront, the Lamps level hangs the lights.
   The pub's vibe picks the paint and the neon in the window. `STEPS` is where each thing arrives. */
export const STEPS = { toplights: 0.14, fascia: 0.12, trade: 0.3, boxes: 0.3, barrels: 0.3, keystones: 0.4, gold: 0.45, bench: 0.5, baskets: 0.5, dentils: 0.5, quoins: 0.5, allBaskets: 0.75, allBoxes: 0.75, marquee: 0.85 };
const PAINTS = { dive: [0x24262a, 0x18191c], pub: [0x1d3a2a, 0x16301f], sports: [0x1e3358, 0x15264a], lounge: [0x4f1d28, 0x3a141c], party: [0x45265f, 0x331b48], wine: [0x40203a, 0x2e162a], cocktail: [0x1b1b20, 0x101014] };
const NEONS = { dive: '#ff4f8b', pub: '#ffb84a', sports: '#5fd0ff', lounge: '#ff7a5a', party: '#c77dff', wine: '#ff5a7a', cocktail: '#5fffd0' };
const mix = (a, b, k) => { const f = (sh) => Math.round(((a >> sh) & 255) + (((b >> sh) & 255) - ((a >> sh) & 255)) * k); return (f(16) << 16) | (f(8) << 8) | f(0); };
/* how far a pub has come, 0 to 1: seven parts its levels (the pieces it has), three parts its chapter */
export function frontGrade(cfg, layout, built, chapter) {
  const P = cfg.upgrade.pieces; let sum = 0, n = 0;
  for (const id in P) { if (P[id].needs && !(built && built[P[id].needs])) continue; sum += Math.max(1, (layout && layout.lv && layout.lv[id]) | 0); n++; }
  const avg = n ? sum / n : 1, last = cfg.chapters[cfg.chapters.length - 1].n;
  return Math.max(0, Math.min(1, 0.7 * (avg - 1) / 9 + 0.3 * (Math.max(1, chapter | 0) - 1) / Math.max(1, last - 1)));
}
/* the neon in the window, drawn for the pub's vibe: a mug, a ball, a coupe, a note, a wine glass, a martini */
function paintNeon(g, w, h, vibe) {
  const c = NEONS[vibe] || NEONS.dive; g.clearRect(0, 0, w, h); g.lineJoin = g.lineCap = 'round';
  const draw = () => {
    g.beginPath();
    if (vibe === 'sports') { g.arc(w / 2, h / 2, 34, 0, 7); g.moveTo(w / 2 - 34, h / 2); g.quadraticCurveTo(w / 2, h / 2 - 22, w / 2 + 34, h / 2); g.moveTo(w / 2 - 34, h / 2); g.quadraticCurveTo(w / 2, h / 2 + 22, w / 2 + 34, h / 2); }
    else if (vibe === 'party') { g.moveTo(52, 92); g.lineTo(52, 34); g.lineTo(92, 26); g.lineTo(92, 84); g.moveTo(52, 92); g.arc(42, 92, 10, 0, 7); g.moveTo(92, 84); g.arc(82, 84, 10, 0, 7); }
    else if (vibe === 'wine') { g.moveTo(40, 26); g.quadraticCurveTo(40, 72, 64, 72); g.quadraticCurveTo(88, 72, 88, 26); g.closePath(); g.moveTo(64, 72); g.lineTo(64, 100); g.moveTo(46, 102); g.lineTo(82, 102); }
    else if (vibe === 'cocktail' || vibe === 'lounge') { g.moveTo(32, 30); g.lineTo(96, 30); g.lineTo(64, 68); g.closePath(); g.moveTo(64, 68); g.lineTo(64, 100); g.moveTo(46, 102); g.lineTo(82, 102); g.moveTo(78, 22); g.lineTo(58, 46); }
    else { g.rect(38, 36, 40, 60); g.moveTo(78, 48); g.quadraticCurveTo(100, 50, 98, 66); g.quadraticCurveTo(98, 82, 78, 84); g.moveTo(38, 36); g.quadraticCurveTo(44, 22, 58, 30); g.quadraticCurveTo(68, 20, 78, 36); }
    g.stroke();
  };
  g.shadowColor = c; g.shadowBlur = 16; g.strokeStyle = c; g.lineWidth = 9; draw(); draw();
  g.shadowBlur = 0; g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 2.5; draw();
}

/* split a run of wall into bays of about `want` wide with a pier between each: [[x0, x1], ...] */
function bays(x0, x1, want, pier) {
  const span = x1 - x0; if (span < 0.9) return [];
  const n = Math.max(1, Math.round((span + pier) / (want + pier))), w = (span - pier * (n - 1)) / n, out = [];
  for (let i = 0; i < n; i++) out.push([x0 + i * (w + pier), x0 + i * (w + pier) + w]);
  return out;
}

/* BRICK: flat pieces of wall that share one painted texture, laid by where they stand so the courses line up across
   every piece. `face` is 's' (the street front), 'e' or 'w'. */
class Bricks {
  constructor() { this.p = []; this.u = []; this.n = []; }
  rect(face, a0, a1, h0, h1, at) {
    if (a1 - a0 < 0.005 || h1 - h0 < 0.005) return;
    const T = 1.7;   // one tile of the texture, in the room's units
    let c, nrm;
    if (face === 's') { const z = Zof(at); c = [[W(a0), h0, z], [W(a1), h0, z], [W(a1), h1, z], [W(a0), h1, z]]; nrm = [0, 0, 1]; }
    else if (face === 'e') { const x = W(at); c = [[x, h0, Zof(a0)], [x, h0, Zof(a1)], [x, h1, Zof(a1)], [x, h1, Zof(a0)]]; nrm = [1, 0, 0]; }
    else { const x = W(at); c = [[x, h0, Zof(a1)], [x, h0, Zof(a0)], [x, h1, Zof(a0)], [x, h1, Zof(a1)]]; nrm = [-1, 0, 0]; }
    const uv = [[a0 / K / T, h0 / T], [a1 / K / T, h0 / T], [a1 / K / T, h1 / T], [a0 / K / T, h1 / T]];
    const order = face === 'w' ? [0, 1, 2, 0, 2, 3] : face === 'e' ? [0, 1, 2, 0, 2, 3] : [0, 1, 2, 0, 2, 3];
    for (const i of order) { this.p.push(...c[i]); this.u.push(...uv[i]); this.n.push(...nrm); }
  }
  /* a wall with holes cut in it: `holes` are [a0, a1, h0, h1], none overlapping */
  wall(face, a0, a1, h0, h1, at, holes) {
    const hs = holes.slice().sort((p, q) => p[0] - q[0]);
    let a = a0;
    for (const [b0, b1, g0, g1] of hs) {
      this.rect(face, a, b0, h0, h1, at);
      this.rect(face, b0, b1, h0, g0, at); this.rect(face, b0, b1, g1, h1, at);
      a = b1;
    }
    this.rect(face, a, a1, h0, h1, at);
  }
  mesh(mat) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    return new THREE.Mesh(g, mat);
  }
}

/* a lit upstairs window from inside: curtains half drawn, a lamp, a pot plant or a cat on the sill */
function paintRoom(g, w, h, seed, on) {
  let s = seed * 9301 + 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  if (!on) { g.fillStyle = '#141a26'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(120,150,200,.16)'; g.fillRect(0, 0, w, h * 0.45); g.fillStyle = '#0c1018'; g.fillRect(0, 0, w * 0.22, h); g.fillRect(w * 0.8, 0, w * 0.2, h); return; }
  const warm = ['#ffcf7a', '#ffc46a', '#ffd98e', '#f7b45c'][Math.floor(r() * 4)];
  const gr = g.createRadialGradient(w * (0.35 + r() * 0.3), h * 0.4, 6, w / 2, h / 2, h * 0.75); gr.addColorStop(0, '#fff3cf'); gr.addColorStop(0.5, warm); gr.addColorStop(1, '#b8742c');
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
  /* what stands in the room: a lamp shade, a shelf, a picture */
  g.fillStyle = 'rgba(90,50,20,.55)'; g.fillRect(w * (0.3 + r() * 0.3), h * 0.18, w * 0.2, h * 0.16); g.fillRect(w * 0.1, h * 0.62, w * 0.8, 5);
  const col = ['#8a2f2a', '#2f5d62', '#6a4a8a', '#3f6b3a', '#8a6a2a'][Math.floor(r() * 5)];
  g.fillStyle = col; const cw = w * (0.2 + r() * 0.14);
  for (const [x0, dir] of [[0, 1], [w, -1]]) { g.beginPath(); g.moveTo(x0, 0); g.lineTo(x0 + dir * cw, 0); g.quadraticCurveTo(x0 + dir * cw * 0.5, h * 0.55, x0 + dir * cw * 0.75, h); g.lineTo(x0, h); g.fill(); }
  g.fillStyle = 'rgba(0,0,0,.22)'; for (let x = 4; x < cw; x += 9) { g.fillRect(x, 0, 2, h); g.fillRect(w - x - 2, 0, 2, h); }
  if (r() < 0.5) { g.fillStyle = '#2f5a34'; const px = w * (0.4 + r() * 0.2); for (let k = 0; k < 7; k++) { g.beginPath(); g.ellipse(px + (r() - 0.5) * 22, h - 26 - r() * 30, 5, 13, (r() - 0.5) * 1.6, 0, 7); g.fill(); } g.fillStyle = '#8a4a2a'; g.fillRect(px - 10, h - 16, 20, 16); }
  else { g.fillStyle = '#1c1512'; const cx = w * (0.42 + r() * 0.16), cy = h - 14; g.beginPath(); g.ellipse(cx, cy, 15, 11, 0, 0, 7); g.fill(); g.beginPath(); g.arc(cx + 11, cy - 13, 8, 0, 7); g.fill(); g.beginPath(); g.moveTo(cx + 5, cy - 18); g.lineTo(cx + 7, cy - 27); g.lineTo(cx + 12, cy - 20); g.fill(); g.beginPath(); g.moveTo(cx + 12, cy - 20); g.lineTo(cx + 17, cy - 27); g.lineTo(cx + 18, cy - 17); g.fill(); }
}

/* WHERE THE FRONT IS OPEN: the door, then the big panes left and right of it, each [x0, x1, height0, height1]. The room
   uses it too: it is where the low sun comes in (`sunlight.js`), so the light on the floor is this shopfront's.
   `frontHoles` adds how many tall lights the bars cut each one into, and 0 for the door, which has no bars. */
const SILL = 0.72, HEAD = 2.34, LIGHT = 2.72, DH = 2.64;   // the big panes, a transom at HEAD, then small top lights up to LIGHT
function openings(map) {
  const X0 = -0.2, X1 = map.w + 0.2, dx = map.doorIn[0], D0 = dx - 0.78, D1 = dx + 0.78;
  const left = bays(X0 + 0.42, D0 - 0.3, 2.05, 0.3), right = bays(D1 + 0.3, X1 - 0.42, 1.5, 0.3);
  return { left, right, holes: [[D0, D1, 0, DH], ...left.concat(right).map(([a, b]) => [a, b, SILL, LIGHT])] };
}
const tallOf = (a, b, clear) => clear ? 1 : Math.max(1, Math.round((b - a) / 0.72));   // the window OPEN hangs in is one clear pane
export function frontHoles(map) {
  const { left, right, holes } = openings(map);
  return holes.map((h, i) => [...h, i ? tallOf(h[0], h[1], right.length && i - 1 === left.length) : 0]);
}

export function buildFront(map, layout, opt = {}) {
  const group = new THREE.Group(); group.name = 'front';
  const fw = map.w + 0.4, X0 = -0.2, X1 = map.w + 0.2, dx = map.doorIn[0], YF = 0, YB = 14.4;
  const name = (layout && layout.name || 'The Corner Tap').toUpperCase();
  const snow = !!opt.snow;
  const G = Math.max(0, Math.min(1, opt.grade == null ? 1 : opt.grade)), ld = opt.door || 1, ll = opt.lamps || 1, vibe = PAINTS[opt.vibe] ? opt.vibe : 'dive';
  const has = (k) => G >= STEPS[k];
  /* the shopfront's timber is bare and weathered until the Door and sign is painted (its level 3, as inside) */
  const bare = ld < 3;
  const [GREEN, GREEN_D] = bare ? [0x35271c, 0x271c14] : PAINTS[vibe];
  const GOLD = has('gold') ? 0xc9a24a : GREEN_D;
  const STONE = mix(0x8b8478, 0xb9ad98, G), STONE_D = mix(0x6c665c, 0x8d8372, G);
  const hash = (k) => { const x = Math.sin(k * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  const temps = [];
  const tex = (t) => { temps.push(t); return t; };

  /* stone, iron and leaves share one batch: each batch is a draw call, and the street view has a budget */
  const timber = new Prop(1500), stone = new Prop(3000), metal = stone, glass = new Prop(100), lit = new Prop(200), leaf = stone; stone.as(PLAIN);
  /* stand both at a spot on the pavement or the wall, facing the road, and put them back */
  const put = (x, y, f, ...a) => { timber.go(x, y); stone.go(x, y); f(...a); timber.go().as(WOOD); stone.go().as(PLAIN); };
  const bricks = new Bricks();
  const glows = [], bulbs = [], rooms = [];

  /* ---------------------------------------------------------------- the street front */
  /* the door bay is the room's own door (its frame, its mat, OPEN over it): the wall leaves it a clear opening */
  const D0 = dx - 0.78, D1 = dx + 0.78, { left, right, holes } = openings(map);
  bricks.wall('s', X0, X1, 0, GROUND, YF, holes);
  /* up the stairs: one sash window over each bay, and one over the door */
  const upper = left.concat([[dx - 0.55, dx + 0.55]], right).map(([a, b]) => { const m = (a + b) / 2, hw = Math.min(0.62, (b - a) / 2 - 0.06); return [m - hw, m + hw, 4.05, 5.62]; });
  bricks.wall('s', X0, X1, GROUND, TOP, YF, upper);
  /* the east side: the old painted sign's wall, with windows upstairs and one small one down */
  const eastUp = bays(1.6, YB - 1.4, 1.25, 1.75).map(([a, b]) => [a, b, 4.05, 5.62]);
  /* a pub with a patio has a way out to it through this wall (`room.js` leaves the same gap) */
  const eastHoles = map.patio ? [[6.2, 9.8, 0, 2.7], [YB - 3.1, YB - 2.2, 1.5, 2.5]] : [[YB - 3.1, YB - 2.2, 1.5, 2.5]];
  bricks.wall('e', YF, YB, 0, GROUND, X1, eastHoles);
  bricks.wall('e', YF, YB, GROUND, TOP, X1, eastUp);
  /* the west side stands over the roof next door, and the back closes the box */
  bricks.wall('w', YF, YB, GROUND, TOP, X0, []);

  /* SHOPFRONT: a plinth, panelled risers under the glass, piers with capitals, glazing bars, a fascia with the name */
  stone.box(X0 - 0.06, X1 + 0.06, YF - 0.1, YF, 0, 0.14, STONE_D, STONE);
  const pier = (x0, x1) => {
    timber.box(x0, x1, YF - 0.11, YF, 0.14, 2.86, GREEN);
    timber.box(x0 + 0.05, x1 - 0.05, YF - 0.13, YF - 0.11, 0.3, 2.6, GREEN_D);                 // a sunk panel
    metal.box(x0 + 0.05, x1 - 0.05, YF - 0.135, YF - 0.13, 2.56, 2.6, GOLD); metal.box(x0 + 0.05, x1 - 0.05, YF - 0.135, YF - 0.13, 0.3, 0.34, GOLD);
    stone.box(x0 - 0.04, x1 + 0.04, YF - 0.16, YF, 2.86, 2.96, STONE);                          // its capital
    stone.box(x0 - 0.02, x1 + 0.02, YF - 0.13, YF, 0.14, 0.26, STONE_D);
  };
  const edges = new Set();
  for (const [a, b] of left.concat(right)) { edges.add(a.toFixed(3)); edges.add(b.toFixed(3)); }
  const runs = [[X0, (left[0] || [D0 - 0.3])[0]]];
  for (let i = 0; i + 1 < left.length; i++) runs.push([left[i][1], left[i + 1][0]]);
  runs.push([(left[left.length - 1] || [0, X0 + 0.42])[1], D0]);
  runs.push([D1, (right[0] || [X1 - 0.42])[0]]);
  for (let i = 0; i + 1 < right.length; i++) runs.push([right[i][1], right[i + 1][0]]);
  runs.push([(right[right.length - 1] || [0, D1 + 0.3])[1], X1]);
  for (const [a, b] of runs) if (b - a > 0.05) pier(a, b);
  const pane = (a, b, idx) => {
    /* the riser: three raised panels with a gold line */
    timber.box(a, b, YF - 0.09, YF, 0.14, SILL, GREEN);
    const n = Math.max(2, Math.round((b - a) / 0.7)), pw = (b - a - 0.1) / n;
    for (let i = 0; i < n; i++) { const p0 = a + 0.05 + i * pw + 0.04, p1 = a + 0.05 + (i + 1) * pw - 0.04; timber.box(p0, p1, YF - 0.11, YF - 0.09, 0.24, SILL - 0.12, GREEN_D); metal.box(p0 + 0.03, p1 - 0.03, YF - 0.115, YF - 0.11, 0.3, 0.315, GOLD); }
    stone.box(a - 0.03, b + 0.03, YF - 0.16, YF + 0.02, SILL - 0.05, SILL + 0.02, STONE);       // the sill
    /* the frame, a transom at HEAD, and the bars: three tall panes below, six small lights above */
    timber.box(a, a + 0.06, YF - 0.07, YF + 0.02, SILL, LIGHT, GREEN); timber.box(b - 0.06, b, YF - 0.07, YF + 0.02, SILL, LIGHT, GREEN);
    timber.box(a, b, YF - 0.07, YF + 0.02, LIGHT - 0.06, LIGHT, GREEN); timber.box(a, b, YF - 0.08, YF + 0.02, HEAD - 0.035, HEAD + 0.035, GREEN);
    const tall = tallOf(a, b);
    /* the window OPEN hangs in (the first to the right of the door) is one clear pane, so no bar crosses the sign */
    if (!(right.length && idx === left.length)) for (let i = 1; i < tall; i++) { const x = a + (b - a) * i / tall; timber.box(x - 0.022, x + 0.022, YF - 0.06, YF + 0.01, SILL, HEAD, GREEN); }
    const small = tall * 2;
    for (let i = 1; i < small; i++) { const x = a + (b - a) * i / small; timber.box(x - 0.015, x + 0.015, YF - 0.06, YF + 0.01, HEAD, LIGHT, GREEN); }
    glass.box(a + 0.06, b - 0.06, YF - 0.035, YF - 0.025, SILL + 0.02, HEAD - 0.035, 0xcfe4ff);
    /* the top lights are amber glass: they glow whenever the pub is lit */
    if (has('toplights')) lit.box(a + 0.06, b - 0.06, YF - 0.035, YF - 0.025, HEAD + 0.035, LIGHT - 0.06, 0xffb04a);
    else if (idx % 2 === 0) { timber.box(a + 0.04, b - 0.04, YF - 0.075, YF - 0.03, HEAD + 0.02, LIGHT - 0.04, 0x5f523c); for (const nx of [a + 0.16, b - 0.16]) metal.box(nx - 0.012, nx + 0.012, YF - 0.08, YF - 0.075, HEAD + 0.1, HEAD + 0.124, 0x2a2a2e); }   // boarded up with ply
    else glass.box(a + 0.06, b - 0.06, YF - 0.035, YF - 0.025, HEAD + 0.035, LIGHT - 0.06, 0x8a7a66);                                     // dull, dusty glass
    /* a dive's cracked pane, held with tape: a stepped line of grey across one light */
    if (G < 0.2 && idx === 1) for (let i = 0; i < 7; i++) { const tx = a + 0.2 + i * 0.07, th = SILL + 0.5 + i * 0.11; metal.box(tx, tx + 0.09, YF - 0.04, YF - 0.036, th, th + 0.05, 0xb9b4a8); }
  };
  left.concat(right).forEach(([a, b], i) => pane(a, b, i));
  /* the door bay: a fanlight over the room's own frame, and brass numbers on the pier */
  timber.box(D0, D1, YF - 0.08, YF + 0.02, DH - 0.06, DH, GREEN);
  /* THE FASCIA. A dive has a sheet of ply screwed over the old board, the name stencilled on in black and a strip of
     lead above. Then a painted board the width of the front with the name in gold and a stone cornice, gold lines, dentils
     under the cornice, and at the top a ring of bulbs round it. */
  const F0 = 2.96, F1 = 3.52, ply = !has('fascia');
  const board = (t, x0, x1, h0, h1, glowK) => { const m = new THREE.Mesh(new THREE.PlaneGeometry((x1 - x0) / K, h1 - h0), new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: glowK, transparent: true, roughness: 0.5, depthWrite: false })); m.position.set(W((x0 + x1) / 2), (h0 + h1) / 2, Zof(YF - (ply ? 0.147 : 0.207))); group.add(m); return m; };
  const nameW = Math.max(1.6, D0 - X0 - 0.5);
  if (ply) {
    timber.box(X0 - 0.02, X1 + 0.02, YF - 0.1, YF, F0, F1, bare ? 0x35271c : GREEN_D);                       // the old board, flaking
    timber.box(X0 + 0.18, X0 + 0.32 + nameW, YF - 0.14, YF - 0.1, F0 + 0.05, F1 - 0.06, 0x6b5d45);           // the ply
    for (const [sx, sh] of [[X0 + 0.26, F0 + 0.1], [X0 + 0.24 + nameW, F0 + 0.1], [X0 + 0.26, F1 - 0.13], [X0 + 0.24 + nameW, F1 - 0.13]]) metal.box(sx - 0.014, sx + 0.014, YF - 0.146, YF - 0.14, sh, sh + 0.028, 0x2a2a2e);
    metal.box(X0 - 0.06, X1 + 0.06, YF - 0.16, YF, F1, F1 + 0.05, 0x4a4c50);                                  // a strip of lead flashing
    board(tex(canvasTex(1024, 128, (g, w, h) => {
      g.clearRect(0, 0, w, h); g.textAlign = 'center'; g.textBaseline = 'middle';
      let size = 84; for (; size > 20; size -= 2) { g.font = '900 ' + size + 'px Impact, "Arial Narrow", "Arial Black", sans-serif'; if (g.measureText(name).width <= w - 120) break; }
      g.fillStyle = 'rgba(236,226,200,.9)'; g.fillText(name, w / 2, h / 2 + 2);
      /* stencil bridges, and paint that ran */
      g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000'; for (let x = 60; x < w - 40; x += 46) g.fillRect(x, 0, 5, h);
      g.globalCompositeOperation = 'source-over'; g.fillStyle = 'rgba(236,226,200,.55)'; let sd = 31; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 9; i++) g.fillRect(120 + r() * (w - 240), h / 2 + 20, 3, 14 + r() * 26);
    })), X0 + 0.3, X0 + 0.2 + nameW, F0 + 0.1, F1 - 0.1, 0);
  } else {
    timber.box(X0 - 0.02, X1 + 0.02, YF - 0.2, YF, F0, F1, GREEN);
    if (has('gold')) { metal.box(X0 - 0.02, X1 + 0.02, YF - 0.205, YF - 0.2, F0 + 0.04, F0 + 0.06, GOLD); metal.box(X0 - 0.02, X1 + 0.02, YF - 0.205, YF - 0.2, F1 - 0.06, F1 - 0.04, GOLD); }
    stone.box(X0 - 0.1, X1 + 0.1, YF - 0.3, YF, F1, F1 + 0.09, STONE);
    stone.box(X0 - 0.06, X1 + 0.06, YF - 0.25, YF, F1 + 0.09, F1 + 0.15, STONE_D);
    if (has('dentils')) for (let x = X0; x < X1 - 0.02; x += 0.22) stone.box(x, x + 0.1, YF - 0.27, YF, F1 - 0.075, F1, STONE);
    const gilt = has('gold') ? '#f0cd72' : '#d9d2bf', under = has('gold') ? '#3a2a10' : 'rgba(0,0,0,.45)';
    board(tex(canvasTex(1024, 128, (g, w, h) => {
      g.clearRect(0, 0, w, h); g.textAlign = 'center'; g.textBaseline = 'middle';
      let size = 92; for (; size > 20; size -= 2) { g.font = '700 ' + size + 'px Georgia, "Times New Roman", serif'; if (g.measureText(name).width <= w - 150) break; }
      g.fillStyle = under; g.fillText(name, w / 2 + 3, h / 2 + 5); g.fillStyle = gilt; g.fillText(name, w / 2, h / 2 + 1);
      if (has('gold')) { g.fillStyle = '#e8c56a'; for (const x of [44, w - 44]) { g.beginPath(); for (let i = 0; i < 10; i++) { const rr = i % 2 ? 7 : 17, a = i / 10 * Math.PI * 2 - Math.PI / 2; g.lineTo(x + Math.cos(a) * rr, h / 2 + Math.sin(a) * rr); } g.fill(); } }
    })), X0 + 0.25, X0 + 0.25 + nameW, F0 + 0.09, F1 - 0.09, has('gold') ? 0.55 : 0.25);
    if (has('trade') && X1 - D1 > 1.2) board(tex(canvasTex(512, 128, (g, w, h) => { g.clearRect(0, 0, w, h); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = 'italic 700 46px Georgia, "Times New Roman", serif'; g.fillStyle = under; g.fillText('Ales & Spirits', w / 2 + 2, h / 2 + 4); g.fillStyle = gilt; g.fillText('Ales & Spirits', w / 2, h / 2); })), D1 + 0.1, X1 - 0.15, F0 + 0.12, F1 - 0.12, has('gold') ? 0.5 : 0.2);
  }
  /* swan neck lamps over the fascia, one to each bay, washing the board with light */
  const lampAt = (x) => {
    put(x, YF, () => { stone.push(0, F1, 0); swan(stone, 0.52); stone.pop(); }); lit.cyl(x, YF - 0.42, 0.06, F1 + 0.02, F1 + 0.05, 0xffe2a8, 8);
    glows.push([x, YF - 0.42, F1 - 0.1, 0xffc070, 1.5, 0.5]);
  };
  /* the Lamps level hangs them: one bare bulb on a flex to start, then a swan neck to every other bay, then to every bay */
  if (ll < 3) { const bx = D0 - 0.5; metal.box(bx - 0.006, bx + 0.006, YF - 0.3, YF - 0.288, F1 - 0.26, F1 + 0.06, IRON); metal.box(bx - 0.01, bx + 0.01, YF - 0.3, YF, F1 + 0.05, F1 + 0.07, IRON); lit.cyl(bx, YF - 0.294, 0.035, F1 - 0.34, F1 - 0.26, 0xffe2a8, 8); glows.push([bx, YF - 0.3, F1 - 0.3, 0xffc070, 1.2, 0.4]); }
  else left.concat(right).forEach(([a, b], i) => { if (ll >= 6 || i % 2 === 0) lampAt((a + b) / 2); });

  /* ---------------------------------------------------------------- upstairs */
  const sash = (face, a, b, h0, h1, at, k) => {
    /* more rooms are lit as the pub comes up, and a dive has a window or two boarded over */
    const boarded = G < 0.2 && k % 4 === 3, on = !boarded && (k === 0 || hash(k + 3) < 0.1 + 0.85 * G);
    rooms.push({ face, a, b, h0, h1, at, k, on });
    const bx = (u0, u1, v0, v1, d, col, B) => { if (face === 's') B.box(u0, u1, at - d, at + 0.04, v0, v1, col); else B.box(at - 0.04, at + d, u0, u1, v0, v1, col); };
    /* a stone lintel with a keystone, a sill on two brackets, a white sash with one bar across and one down */
    bx(a - 0.1, b + 0.1, h1, h1 + 0.2, 0.05, STONE, stone); if (has('keystones')) bx((a + b) / 2 - 0.08, (a + b) / 2 + 0.08, h1 - 0.02, h1 + 0.26, 0.08, STONE, stone);
    if (boarded) { bx(a + 0.02, b - 0.02, h0 + 0.03, h1 - 0.03, 0.035, 0x5f523c, timber); bx(a + 0.02, b - 0.02, (h0 + h1) / 2 - 0.05, (h0 + h1) / 2 + 0.05, 0.05, 0x4e4331, timber); }
    bx(a - 0.12, b + 0.12, h0 - 0.1, h0, 0.12, STONE, stone); bx(a - 0.06, a + 0.04, h0 - 0.22, h0 - 0.1, 0.07, STONE_D, stone); bx(b - 0.04, b + 0.06, h0 - 0.22, h0 - 0.1, 0.07, STONE_D, stone);
    const WH = mix(0xa39c8c, 0xe9e2d0, G);
    bx(a, a + 0.05, h0, h1, 0.02, WH, timber); bx(b - 0.05, b, h0, h1, 0.02, WH, timber); bx(a, b, h1 - 0.05, h1, 0.02, WH, timber); bx(a, b, h0, h0 + 0.05, 0.02, WH, timber);
    bx(a, b, (h0 + h1) / 2 - 0.03, (h0 + h1) / 2 + 0.03, 0.03, WH, timber); bx((a + b) / 2 - 0.018, (a + b) / 2 + 0.018, h0, h1, 0.015, WH, timber);
    if (on) glows.push(face === 's' ? [(a + b) / 2, at - 0.2, (h0 + h1) / 2, 0xffb860, 2.2, 0.22] : [at + 0.2, (a + b) / 2, (h0 + h1) / 2, 0xffb860, 2.2, 0.22]);
    /* a flower box on the sill of every other window, then on every one */
    if (!boarded && (has('allBoxes') || (has('boxes') && k % 2 === 0))) {
      const t = face === 's' ? 0 : Math.PI / 2, m = (a + b) / 2, X = face === 's' ? m : at, Y = face === 's' ? at : m; timber.go(X, Y, t, h0); stone.go(X, Y, t, h0); windowBox(timber, stone, (b - a) / K + 0.08, k, snow); timber.go().as(WOOD); stone.go().as(PLAIN);
    }
  };
  upper.forEach(([a, b, h0, h1], k) => sash('s', a, b, h0, h1, YF, k));
  eastUp.forEach(([a, b, h0, h1], k) => sash('e', a, b, h0, h1, X1, k + 5));
  /* the small window in the east wall, downstairs: the room shows through it */
  { const a = YB - 3.1, b = YB - 2.2; stone.box(X1 - 0.02, X1 + 0.06, a - 0.1, b + 0.1, 2.5, 2.66, STONE); stone.box(X1 - 0.02, X1 + 0.1, a - 0.1, b + 0.1, 1.42, 1.5, STONE); glass.box(X1 - 0.03, X1 - 0.02, a, b, 1.5, 2.5, 0xcfe4ff); timber.box(X1 - 0.04, X1 + 0.02, (a + b) / 2 - 0.02, (a + b) / 2 + 0.02, 1.5, 2.5, 0xe9e2d0); }

  /* a band of stone between the floors, quoins up the street corner, the top cornice, the parapet and its coping */
  stone.box(X1 - 0.02, X1 + 0.07, YF, YB, GROUND - 0.06, GROUND + 0.12, STONE);
  /* the east wall's foot: a stone plinth, and a pier at the corner to match the front */
  stone.box(X1, X1 + 0.07, YF, YB, 0, 0.3, STONE_D); timber.box(X1 + 0.2 - 0.02, X1 + 0.31, YF - 0.11, YF + 0.5, 0.14, 2.86, GREEN);
  /* quoins: long and short stones up the street corner, upstairs only (the shopfront has its own pier there) */
  if (has('quoins')) for (let h = GROUND + 0.2, i = 0; h < TOP - 0.3; h += 0.4, i++) { const l = i % 2 ? 0.26 : 0.42; stone.box(X1 + 0.2 - l, X1 + 0.225, YF - 0.025, YF + 0.02, h, h + 0.34, 0x8f8676); stone.box(X1 + 0.2, X1 + 0.225, YF - 0.025, YF + (i % 2 ? 0.42 : 0.26), h, h + 0.34, 0x8f8676); }
  const cornice = (h, out, tall, col) => { stone.box(X0 - out, X1 + out, YF - out, YB + 0.02, h, h + tall, col); };
  cornice(TOP - 0.02, 0.1, 0.1, STONE_D); cornice(TOP + 0.08, 0.2, 0.1, STONE);
  if (has('dentils')) { for (let x = X0 - 0.1; x < X1 + 0.1; x += 0.3) stone.box(x, x + 0.13, YF - 0.17, YF, TOP - 0.14, TOP - 0.02, STONE); for (let y = YF + 0.1; y < YB; y += 0.3) stone.box(X1, X1 + 0.17, y, y + 0.13, TOP - 0.14, TOP - 0.02, STONE); }
  bricks.rect('s', X0, X1, TOP + 0.18, ROOF, YF); bricks.rect('e', YF, YB, TOP + 0.18, ROOF, X1); bricks.rect('w', YF, YB, TOP + 0.18, ROOF, X0);
  stone.box(X0 - 0.07, X1 + 0.07, YF - 0.07, YF + 0.22, ROOF, ROOF + 0.08, snow ? 0xeef2f7 : STONE);
  stone.box(X1 - 0.22, X1 + 0.07, YF, YB, ROOF, ROOF + 0.08, snow ? 0xeef2f7 : STONE);
  stone.box(X0 - 0.07, X0 + 0.22, YF, YB, ROOF, ROOF + 0.08, snow ? 0xeef2f7 : STONE);
  /* THE ROOF and the ceiling under it. The ceiling is what you see past the lamps when you look in at the window. */
  stone.box(X0, X1, YF, YB, TOP + 0.1, TOP + 0.2, snow ? 0xe6ecf3 : 0x2c2a30);
  lit.box(X0, X1, YF + 0.02, YB, GROUND + 0.02, GROUND + 0.04, 0x1c120d);
  /* THE FELT on it, which a phone's home looks straight down on: strips laid side by side, each lapped over the last, with a few
     patches, a cooler with its fan, two vents and the hatch you come up by. Snow lies in drifts and leaves the kit showing */
  { const w = 1.15; for (let y = YF + 0.1, i = 0; y < YB - 0.2; y += w, i++) { const e = Math.min(YB - 0.1, y + w), c = snow ? [0xe6ecf3, 0xdce4ee, 0xeef2f7][i % 3] : [0x2c2a30, 0x34313a, 0x2f2c35][i % 3]; stone.go((X0 + X1) / 2, (y + e) / 2, 0, TOP + 0.2); const a = (X1 - X0) / 2 / K - 0.05, b = (e - y) / 2 / K; stone.lay(-a, a, -b, b, 0.004, c).lay(-a, a, b - 0.05, b, 0.008, snow ? 0xc9d3df : 0x1c1a20); if (!snow && i % 3 === 1) stone.lay(a * (i % 2 ? -0.5 : 0.35), a * (i % 2 ? -0.5 : 0.35) + 1.1, -b * 0.6, b * 0.5, 0.011, 0x413d49); }
    const kx = X0 + (X1 - X0) * 0.64; stone.go(kx, 5.6, 0, TOP + 0.2).bx(-0.7, 0.7, 0.1, 0.82, -0.5, 0.5, 0x9aa0a6, { r: 0, off: 'back', top: snow ? 0xeef2f7 : 0xb0b6bc }); if (!snow) stone.disc(0, 0.825, 0, 0.36, 0x34383e, null, 9).ring(0, 0.83, 0, 0.32, 0.4, 0xd0d6dc, 9); for (let k = 0; k < 4; k++) stone.patch(-0.58, 0.58, 0.24 + k * 0.13, 0.29 + k * 0.13, 0.504, 0x5a6066);
    for (const [x, y] of [[X0 + 1.1, 9.2], [kx - 1.6, 3.1]]) stone.go(x, y, 0, TOP + 0.2).lathe([[0.08, 0], [0.075, 0.45], [0.17, 0.48], [0, 0.64]], 6, 0x8a9096);
    stone.go(X0 + 2.6, 12.4, 0, TOP + 0.2).bx(-0.5, 0.5, 0, 0.28, -0.5, 0.5, 0x5e5852, { r: 0, off: 'back', top: snow ? 0xeef2f7 : 0x77716a }).bx(-0.12, 0.12, 0.28, 0.32, 0.3, 0.36, 0x1c1c20, { r: 0 }).go(); }
  /* a chimney stack with three pots, an aerial, a skylight glowing, a water tank on legs */
  const cx = X0 + 1.4, cy = 5.2;
  bricks.rect('s', cx - 0.5, cx + 0.5, TOP + 0.2, TOP + 1.55, cy - 0.35); bricks.rect('e', cy - 0.35, cy + 0.35, TOP + 0.2, TOP + 1.55, cx + 0.5); bricks.rect('w', cy - 0.35, cy + 0.35, TOP + 0.2, TOP + 1.55, cx - 0.5);
  stone.box(cx - 0.58, cx + 0.58, cy - 0.43, cy + 0.43, TOP + 1.55, TOP + 1.66, snow ? 0xeef2f7 : STONE_D);
  for (const k of [-0.28, 0, 0.28]) stone.go(cx + k, cy, 0, TOP + 1.66).lathe([[0.12, 0], [0.12, 0.04], [0.085, 0.07], [0.075, 0.26], [0.1, 0.28], [0.1, 0.34], [0.07, 0.34], [0, 0.24, 0x1a1210]], 9, 0xa6562f).go();
  metal.box(X1 - 1.2, X1 - 1.17, 3, 3.03, TOP + 0.2, TOP + 1.9, IRON); for (const [h, l] of [[1.8, 0.5], [1.6, 0.4], [1.4, 0.3]]) metal.box(X1 - 1.185 - l, X1 - 1.185 + l, 3, 3.03, TOP + h, TOP + h + 0.025, IRON);
  stone.box(map.w / 2 - 0.9, map.w / 2 + 0.9, 8.4, 9.9, TOP + 0.2, TOP + 0.36, STONE_D); lit.box(map.w / 2 - 0.8, map.w / 2 + 0.8, 8.5, 9.8, TOP + 0.36, TOP + 0.38, 0xffc87a);
  stone.box(X1 - 2.65, X1 - 1.75, 10.95, 11.85, TOP + 0.68, TOP + 0.76, 0x4a3a2c); for (const [ax, ay] of [[-0.38, -0.38], [0.38, -0.38], [-0.38, 0.38], [0.38, 0.38]]) metal.box(X1 - 2.2 + ax - 0.04, X1 - 2.2 + ax + 0.04, 11.4 + ay - 0.04, 11.4 + ay + 0.04, TOP + 0.2, TOP + 0.75, IRON);
  put(X1 - 2.2, 11.4, () => { timber.push(0, TOP + 0.75, 0).lathe([[0.6, 0], [0.63, 0.45], [0.6, 0.95], [0.66, 0.94], [0.4, 1.16], [0, 1.3]], 14, 0x6a4a2e); timber.pop(); for (const y of [0.12, 0.45, 0.78]) stone.hoop(0, TOP + 0.75 + y, 0, 0.635, 0.014, IRON, 14, 3); if (snow) stone.lathe([[0.62, TOP + 1.72], [0.38, TOP + 1.95], [0, TOP + 2.08]], 12, 0xeef2f7); });
  /* a dive has a satellite dish bolted to the parapet, and a patch of new felt on the roof */
  if (G < 0.5) { metal.box(X1 - 3.4, X1 - 3.36, 0.5, 0.54, ROOF, ROOF + 0.5, IRON); stone.go(X1 - 3.38, 0.4, 0, ROOF + 0.5).push(0, 0, 0, 1.15).lathe([[0, -0.05], [0.13, -0.015], [0.2, 0.04], [0.18, 0.04], [0, -0.025]], 10, 0x8f949c).pop().go(); metal.box(X1 - 3.39, X1 - 3.37, 0.18, 0.42, ROOF + 0.46, ROOF + 0.5, IRON); if (!snow) stone.box(map.w / 2 + 1.4, map.w / 2 + 3.2, 3.2, 5.0, TOP + 0.2, TOP + 0.215, 0x3a3840); }
  /* a downpipe on the east wall, and a hopper at its head */
  metal.box(X1 + 0.02, X1 + 0.1, 0.5, 0.58, 0.14, TOP - 0.02, 0x23252b); metal.box(X1 + 0.02, X1 + 0.16, 0.44, 0.64, TOP - 0.3, TOP - 0.06, 0x23252b);

  /* ---------------------------------------------------------------- the old painted sign on the east wall */
  { const a = 1.2, b = map.patio ? 5.7 : Math.min(YB - 5.2, 8.2), t = tex(canvasTex(512, 256, (g, w, h) => {
      g.clearRect(0, 0, w, h);
      g.fillStyle = 'rgba(232,222,196,.5)'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(60,40,24,.55)'; g.lineWidth = 8; g.strokeRect(10, 10, w - 20, h - 20);
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = 'rgba(46,28,18,.72)';
      g.font = '900 58px Georgia, "Times New Roman", serif'; g.fillText('FINE ALES', w / 2, 74);
      g.font = 'italic 700 34px Georgia, "Times New Roman", serif'; g.fillText('wines, spirits', w / 2, 134); g.fillText('& good company', w / 2, 178);
      g.font = '700 22px Georgia, serif'; g.fillText('* POURED WITH CARE *', w / 2, 222);
      /* weathered: flecks of brick show through */
      let s = 77; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; g.globalCompositeOperation = 'destination-out';
      for (let i = 0, n = Math.round(2600 - 2200 * G); i < n; i++) { g.fillStyle = 'rgba(0,0,0,' + (0.25 + r() * 0.6) + ')'; g.fillRect(r() * w, r() * h, 2 + r() * 9, 1 + r() * 4); }
    }));
    const m = new THREE.Mesh(new THREE.PlaneGeometry((b - a) / K, 1.7), new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.95, depthWrite: false }));
    m.material.opacity = 0.45 + 0.55 * G;
    m.rotation.y = Math.PI / 2; m.position.set(W(X1 + 0.012), 1.75, Zof((a + b) / 2)); group.add(m); }
  /* a dive's side wall has been tagged, and somebody pasted bills by the corner. Paint and a scrub take them off. */
  if (G < 0.3) {
    const t = tex(canvasTex(512, 256, (g, w, h) => {
      g.clearRect(0, 0, w, h); g.lineCap = g.lineJoin = 'round';
      const spray = (col, lw, pts) => { g.strokeStyle = col; g.lineWidth = lw; g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); };
      spray('rgba(90,200,220,.8)', 16, [[40, 190], [70, 80], [110, 190], [140, 80], [180, 190]]); spray('rgba(240,90,160,.8)', 14, [[210, 90], [210, 190], [280, 190], [280, 90], [210, 90]]);
      spray('rgba(240,220,90,.8)', 12, [[320, 190], [360, 80], [400, 190], [340, 140], [384, 140]]); spray('rgba(255,255,255,.5)', 4, [[30, 215], [470, 222]]);
      for (const [x, y, c] of [[430, 40, '#d9cdb0'], [470, 110, '#c9b6a0'], [436, 150, '#e2d6c0']]) { g.fillStyle = c; g.fillRect(x, y, 56, 74); g.fillStyle = 'rgba(40,30,24,.6)'; g.fillRect(x + 6, y + 8, 44, 10); g.fillRect(x + 6, y + 26, 30, 6); g.fillRect(x + 6, y + 40, 38, 6); }
    }));
    const m = new THREE.Mesh(new THREE.PlaneGeometry(3.4 / K, 1.5), new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.95, depthWrite: false }));
    m.rotation.y = Math.PI / 2; m.position.set(W(X1 + 0.014), 0.95, Zof(YB - 6.6)); group.add(m);
  }

  /* ---------------------------------------------------------------- baskets, bulbs and the things on the pavement */
  /* a hanging basket on a bracket at each end pier and beside the door */
  for (const [k, xs] of [['baskets', [D0 - 0.42, D1 + 0.42]], ['allBaskets', [X0 + 0.22, X1 - 0.22]]]) if (has(k)) for (const x of xs) put(x, YF, () => { stone.push(0, 0, 0.1); basket(stone, 2.72, snow); stone.pop(); });
  /* STRING LIGHTS: swags of bulbs along the cornice over the shopfront, and one line out to the lamp post */
  const swag = (x0, x1, y0, y1, h, sag, n) => { for (let i = 0; i <= n; i++) { const t = i / n; bulbs.push([x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, h - Math.sin(t * Math.PI) * sag, i]); } };
  const posts = [X0 - 0.05].concat(left.map(([a, b]) => b + 0.15), [D1 + 0.15], right.map(([a, b]) => b + 0.15));
  posts[posts.length - 1] = X1 + 0.05;
  /* the Lamps level again: string lights from its level 4, and the line out to a post from its level 6 */
  if (ll >= 4) for (let i = 0; i + 1 < posts.length; i++) swag(posts[i], posts[i + 1], YF - 0.34, YF - 0.34, F1 + 0.62, 0.2, Math.max(4, Math.round((posts[i + 1] - posts[i]) / 0.3)));
  if (ll >= 6) { swag(X1 + 0.05, X1 + 2.3, YF - 0.34, YF - 1.5, F1 + 0.62, 0.5, 9); metal.box(X1 + 2.26, X1 + 2.34, YF - 1.54, YF - 1.46, 0, F1 + 0.7, IRON); metal.box(X1 + 2.2, X1 + 2.4, YF - 1.6, YF - 1.4, 0, 0.1, IRON); }
  /* at the top, a ring of bulbs round the fascia, as a marquee has */
  if (has('marquee')) { const n = Math.round((X1 - X0) / 0.22); for (const hh of [F0 + 0.02, F1 - 0.02]) for (let i = 0; i <= n; i++) bulbs.push([X0 + (X1 - X0) * i / n, YF - 0.215, hh, i === 0 ? 0 : i * 5]); }
  /* out on the pavement: two barrels to stand a pint on, a bench under the long window, a bicycle against the pier */
  if (!has('barrels')) {
    /* a dive's pavement: a wheelie bin with its lid up, a stack of crates, an empty keg, weeds along the wall */
    const bx = X0 + 0.9, by = YF - 0.55;
    put(bx, by, wheelie, stone); for (let i = 0; i < 3; i++) put(X0 + 2.2, YF - 0.5, () => { timber.push((i % 2) * 0.04, i * 0.28, 0, 0, (i - 1) * 0.07); crate(timber, [0xb8383a, 0x2f6fd0, 0xe0a52a][i], i === 2); timber.pop(); });
    put(X0 + 3.0, YF - 0.45, keg, stone); put(X0 + 3.45, YF - 0.42, () => stone.push(0, 0.2, 0, 0, 0.3, Math.PI / 2) && keg(stone) || stone.pop());
    if (!snow) for (let i = 0; i < 14; i++) { const wx = X0 + 0.3 + hash(i) * (X1 - X0 - 0.6); if (wx > D0 - 0.2 && wx < D1 + 0.2) continue; leaf.box(wx, wx + 0.03, YF - 0.14, YF - 0.11, 0, 0.1 + hash(i + 9) * 0.16, 0x4a7a3a); leaf.box(wx + 0.04, wx + 0.065, YF - 0.16, YF - 0.13, 0, 0.06 + hash(i + 5) * 0.1, 0x3f6b34); }
  } else for (const [x, y] of [[X0 + 1.0, YF - 0.95], [X0 + 2.5, YF - 1.1]]) put(x, y, barrel, timber, stone);
  if (has('barrels')) for (const [bx, by] of [[X0 + 1.0, YF - 0.95], [X0 + 2.5, YF - 1.1]]) { glass.cyl(bx - 0.08, by + 0.04, 0.045, 0.92, 1.08, 0xf2b23a, 8); lit.cyl(bx - 0.08, by + 0.04, 0.04, 1.06, 1.1, 0xfff3d6, 8); glass.cyl(bx + 0.1, by - 0.06, 0.045, 0.92, 1.08, 0x7a3a14, 8); lit.cyl(bx + 0.1, by - 0.06, 0.04, 1.06, 1.1, 0xf3e2c0, 8); }
  if (has('bench') && right.length) { const [a, b] = right[right.length - 1], m = (a + b) / 2; put(m, YF - 0.44, bench, timber, stone, 1.5); }

  /* ---------------------------------------------------------------- meshes */
  const timberMat = painted({ roughness: 0.62, metalness: 0.04 });
  const stoneMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.86 });
  const brickTex = canvasTex(512, 512, (g, w, h) => paintWall(g, w, h, 'brick', 4242));
  brickTex.wrapS = brickTex.wrapT = THREE.RepeatWrapping; temps.push(brickTex);
  /* the brick is sooty on a dive and comes up clean */
  const brickMat = new THREE.MeshStandardMaterial({ map: brickTex, roughness: 0.94, color: mix(0xa8948a, 0xffe9dc, G) });
  /* and until it is cleaned, rain has run dirt down the wall under every sill upstairs */
  if (G < 0.4) {
    const gt = tex(canvasTex(512, 64, (g, w, h) => { g.clearRect(0, 0, w, h); upper.forEach(([a, b]) => { for (let i = 0; i < 7; i++) { const x = ((a + (b - a) * (0.08 + hash(a * 9 + i) * 0.84)) - X0) / (X1 - X0) * w, len = h * (0.35 + hash(a * 5 + i) * 0.65), gr = g.createLinearGradient(0, 0, 0, len); gr.addColorStop(0, 'rgba(20,14,10,.75)'); gr.addColorStop(1, 'rgba(20,14,10,0)'); g.fillStyle = gr; g.fillRect(x, 0, 5 + hash(i + a) * 7, len); } }); }));
    const gm = new THREE.Mesh(new THREE.PlaneGeometry((X1 - X0) / K, 0.42), new THREE.MeshBasicMaterial({ map: gt, transparent: true, opacity: Math.min(1, (0.4 - G) * 3.2), depthWrite: false }));
    gm.position.set(W((X0 + X1) / 2), 3.95 - 0.1 - 0.21, Zof(YF - 0.008)); group.add(gm);
  }
  /* THE NEON IN THE WINDOW says what kind of place this is. A dive always has one; a smarter pub keeps it for its vibe. */
  const firstBay = left[0] || right[0];
  let neonMat = null;
  if (firstBay && (vibe !== 'pub' || G < 0.45)) {
    neonMat = new THREE.MeshBasicMaterial({ map: tex(canvasTex(128, 128, (g, w, h) => paintNeon(g, w, h, vibe))), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
    const nm = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.62), neonMat), nx = (firstBay[0] + firstBay[1]) / 2 - (firstBay[1] - firstBay[0]) * 0.22;
    nm.position.set(W(nx), 1.72, Zof(YF + 0.05)); nm.renderOrder = 7; group.add(nm);
    glows.push([nx, YF - 0.1, 1.72, parseInt(NEONS[vibe].slice(1), 16), 1.4, 0.3]);
  }
  const glassMat = new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, opacity: 0.2, roughness: 0.06, metalness: 0.1, depthWrite: false, side: THREE.DoubleSide });
  const litMat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
  const add = (b, mat, order) => { if (!b.n) return null; const m = b.mesh(mat); if (order) m.renderOrder = order; group.add(m); return m; };
  group.add(bricks.mesh(brickMat));
  add(stone, stoneMat); add(timber, timberMat); add(lit, litMat);
  const glassMesh = add(glass, glassMat, 6);

  /* the bulbs: one instanced mesh, and one set of points for their glow */
  const bulbMesh = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.042, 0), new THREE.MeshBasicMaterial({ toneMapped: false }), bulbs.length);
  const BC = [0xffd27a, 0xff8a5a, 0xffe9b8, 0x8ad0ff, 0xffb04a], m4 = new THREE.Matrix4(), col = new THREE.Color(), gp = new Float32Array(bulbs.length * 3), gc = new Float32Array(bulbs.length * 3);
  bulbs.forEach(([x, y, h, i], k) => { m4.makeTranslation(W(x), h, Zof(y)); bulbMesh.setMatrixAt(k, m4); col.set(BC[i % BC.length]); bulbMesh.setColorAt(k, col); gp[k * 3] = W(x); gp[k * 3 + 1] = h; gp[k * 3 + 2] = Zof(y) + 0.02; gc[k * 3] = col.r; gc[k * 3 + 1] = col.g; gc[k * 3 + 2] = col.b; });
  group.add(bulbMesh);
  const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.BufferAttribute(gp, 3)); bg.setAttribute('color', new THREE.BufferAttribute(gc, 3));
  const bulbGlow = new THREE.Points(bg, new THREE.PointsMaterial({ map: glowTex, size: 0.5, vertexColors: true, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false }));
  group.add(bulbGlow);
  /* THE ROOMS UPSTAIRS: every window is one cell of one painted sheet, and all of them are one mesh */
  const cols = Math.min(8, Math.max(1, rooms.length)), rowsN = Math.max(1, Math.ceil(rooms.length / cols));
  const sheet = tex(canvasTex(cols * 128, rowsN * 192, (g) => { rooms.forEach((r, i) => { g.save(); g.translate((i % cols) * 128, Math.floor(i / cols) * 192); g.beginPath(); g.rect(0, 0, 128, 192); g.clip(); paintRoom(g, 128, 192, r.k * 7 + 3, r.on); g.restore(); }); }));
  const rp = [], ru = [];
  rooms.forEach((r, i) => {
    const u0 = (i % cols) / cols, u1 = u0 + 1 / cols, v1 = 1 - Math.floor(i / cols) / rowsN, v0 = v1 - 1 / rowsN;
    const c = r.face === 's' ? [[W(r.a), r.h0, Zof(r.at + 0.06)], [W(r.b), r.h0, Zof(r.at + 0.06)], [W(r.b), r.h1, Zof(r.at + 0.06)], [W(r.a), r.h1, Zof(r.at + 0.06)]]
      : [[W(r.at - 0.06), r.h0, Zof(r.a)], [W(r.at - 0.06), r.h0, Zof(r.b)], [W(r.at - 0.06), r.h1, Zof(r.b)], [W(r.at - 0.06), r.h1, Zof(r.a)]];
    const uv = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
    for (const j of [0, 1, 2, 0, 2, 3]) { rp.push(...c[j]); ru.push(...uv[j]); }
  });
  const roomsMat = new THREE.MeshBasicMaterial({ map: sheet, toneMapped: false });
  if (rooms.length) { const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.Float32BufferAttribute(rp, 3)); rg.setAttribute('uv', new THREE.Float32BufferAttribute(ru, 2)); group.add(new THREE.Mesh(rg, roomsMat)); }
  /* every lamp's wash and every lit window's spill: one set of points, the strength of each in its colour */
  const hp = new Float32Array(glows.length * 3), hc = new Float32Array(glows.length * 3);
  glows.forEach(([x, y, h, c, size, op], i) => { col.set(c).multiplyScalar(op * 1.6); hp[i * 3] = W(x); hp[i * 3 + 1] = h; hp[i * 3 + 2] = Zof(y); hc[i * 3] = col.r; hc[i * 3 + 1] = col.g; hc[i * 3 + 2] = col.b; });
  const hg = new THREE.BufferGeometry(); hg.setAttribute('position', new THREE.BufferAttribute(hp, 3)); hg.setAttribute('color', new THREE.BufferAttribute(hc, 3));
  const halo = new THREE.Points(hg, new THREE.PointsMaterial({ map: glowTex, size: 2.0, vertexColors: true, transparent: true, opacity: 1, blending: THREE.AdditiveBlending, depthWrite: false }));
  group.add(halo);
  /* SMOKE from the middle pot: a few soft puffs that rise, drift and thin out */
  const smoke = [];
  for (let i = 0; i < 1; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xcfc6c0, transparent: true, opacity: 0, depthWrite: false })); group.add(s); smoke.push(s); }

  /* `lit` is 0 to 1: how much of the night's light is on (windows, lamps, bulbs). `time` moves what moves. */
  function update(time, lit01) {
    const k = Math.max(0, Math.min(1, lit01 == null ? 1 : lit01));
    litMat.color.setScalar(0.25 + 0.75 * k);
    bulbMesh.visible = bulbGlow.visible = k > 0.02;
    bulbGlow.material.opacity = 0.55 * k * (0.9 + 0.1 * Math.sin(time * 2.3));
    halo.material.opacity = k; roomsMat.color.setScalar(0.35 + 0.65 * k);
    /* a dive's neon buzzes and drops out now and then */
    if (neonMat) neonMat.opacity = k * (G < 0.3 && Math.sin(time * 1.7) > 0.93 && Math.sin(time * 31) > 0 ? 0.25 : 0.92 + 0.08 * Math.sin(time * 9));
    smoke.forEach((s, i) => { const t = ((time * 0.11 + i / smoke.length) % 1); s.position.set(W(cx) + t * 1.4 + Math.sin(time * 0.6 + i) * 0.12, TOP + 2.05 + t * 2.6, Zof(cy) + t * 0.5); const sz = 0.5 + t * 1.6; s.scale.set(sz, sz, 1); s.material.opacity = 0.3 * Math.sin(t * Math.PI) * (1 - t * 0.4); });
  }
  update(0, 1);
  const dispose = () => { group.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material && o.material.map !== glowTex && o.material.dispose) o.material.dispose(); }); for (const t of temps) t.dispose(); };
  /* OPEN HANGS IN THE WINDOW TO THE RIGHT OF THE DOOR (the owner, 2026-12-22: "Can we put the open sign in the window to
     the right of the door"). This is that pane: its middle, and the room the sign has, a little inside the frame. */
  const ob = right[0] || left[left.length - 1];
  const openSpot = ob ? { x: (ob[0] + ob[1]) / 2, h: (SILL + HEAD) / 2, w: (ob[1] - ob[0]) - 0.24, tall: HEAD - SILL - 0.2 } : null;
  return { group, update, dispose, glassMesh, openSpot, key: frontKey(map, layout, snow, opt) };
}
export const frontKey = (map, layout, snow, opt = {}) => [map.w, map.doorIn[0], map.patio ? 1 : 0, (layout && layout.name || 'The Corner Tap').toUpperCase(), snow ? 1 : 0, Math.round((opt.grade == null ? 1 : opt.grade) * 40), opt.door || 1, opt.lamps || 1, opt.vibe || 'dive'].join('|');
