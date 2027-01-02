/* A DAY WITH SOMEBODY WATCHING, without a browser: the sim plays it, and crew.js and guests.js move everyone through it exactly as they do on the page. The
   renderer is a stand-in: they get its tools by name, and draw nothing here. crew.test.mjs and guests.test.mjs both watch. */
import { CONFIG } from '../config.js';
import { MAP } from '../map.js';
import * as sim from '../sim.js';
import { createCrew } from '../crew.js';
import { unstaffed } from './crews.mjs';

const no = () => {}, any = class { constructor() { return new Proxy(this, { get: (t, k, me) => (k === 'then' ? undefined : () => me) }); } };
const THREE = Object.fromEntries(['Matrix4', 'Quaternion', 'Vector3', 'Color', 'BoxGeometry', 'PlaneGeometry', 'MeshBasicMaterial'].map(k => [k, any]));
const mesh = () => ({ userData: {}, instanceMatrix: {}, instanceColor: {}, setMatrixAt: no, setColorAt: no });
/* the buildings as they stand: [x0, x1, y0, y1] */
export const built = m => [...m.walls, { x: m.snackShack.x, y: m.snackShack.y, w: 5, d: 4 }, { x: m.pads.cart_barn.x + 1, y: m.pads.cart_barn.y + 5.5, w: 7, d: 5 }, { x: m.late.fleet.x, y: m.late.fleet.y, w: 7, d: 5 }, { x: m.late.halfway.x, y: m.late.halfway.y, w: 5, d: 4 }, { x: m.late.bar.x, y: m.late.bar.y, w: 6, d: 4 }, { x: m.late.pavilion.x, y: m.late.pavilion.y, w: 8, d: 5 }].map(b => [b.x - b.w / 2, b.x + b.w / 2, b.y - b.d / 2, b.y + b.d / 2]);

export function late(land, step) {
  const c = unstaffed(CONFIG, MAP, 83); c.shiftsFiled = 300; c.tier = 'tour'; c.stars = 4.7; c.gm = 2; if (land) { const o = sim.newCourse(CONFIG, MAP.lands[land], 83); c.land = land; c.holes = o.holes; }
  for (const h of c.holes) { h.open = true; h.green = 60; c.unlocks['hole_' + h.ord] = 'done'; }
  for (const id in CONFIG.economy.pads) if (CONFIG.economy.pads[id].kind !== 'hole') c.unlocks[id] = 'done';
  for (const id in CONFIG.economy.upgrades) c.levels[id] = 3;
  for (const r in CONFIG.economy.staff) c.staff[r] = step;
  return c;
}
/* `rate` times the speed. `seen` is told of every tick (or every frame, run fast); without it nobody is drawn at all. `from`: only from that tick on, a day picked up again half way through */
export function play(c, rate, seen, bot, from) {
  const ctx = sim.makeCtx(c, CONFIG, MAP), S = sim.startShift(c, CONFIG, MAP), m = ctx.map, net = sim.netOf(ctx);
  const box = built(m).map(([x0, x1, y0, y1]) => ({ x0: x0 - 0.4, x1: x1 + 0.4, y0: y0 - 0.4, y1: y1 + 0.4, h: 6 })), pk = m.parking;
  const bays = Array.from({ length: 13 }, (_, i) => ({ x: pk.x - pk.w / 2 + 1.7 + (i >> 1) * 2.2, y: pk.y + (i % 2 ? 1 : -1) * (pk.d / 2 - 1.7), i })).filter(q => Math.abs(q.x - pk.x) > 1.5 && Math.abs(q.x - m.gate.x) > 1.5).slice(2);
  const K = { THREE, scene: {}, map: m, cfg: CONFIG, hAt: () => 0, figure: no, lookA: () => ({}), UNIFORM: {}, wear: () => ({}), shop: sim.shopNow, lessons: sim.lessonsNow, suit: {}, bib: () => ({}), gcart: no, lay: no, spawn: no, shadow: no, inView: () => true, clip: no, ROOM: { box, flat: [] }, C: {}, CELL: {}, lam: () => ({}), instanced: mesh, ride: 0.1,
    hash: n => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); }, SCREEN: { UPX: -0.707, UPY: 0.707, RTX: 0.707, RTY: 0.707, CE: 0.79, SE: 0.61 }, yardAt: (p, i) => [p.x + 8.7 + (i % 5) * 1.9, p.y + 4.6 + [0, 2.8, -2.8][Math.floor(i / 5)]],
    orderOf: g => ({ steps: [{ m: 0, j: 0 }], rest: new Array(g.size * 2).fill(0), hits: new Array(g.size * 2).fill(0) }), unit: () => 0.043, dt: () => 1 / 30, mapOn: () => false, club: () => 0, legs: () => net.edges, wants: () => [], traps: sim.trapsOf, work: sim.crewWork, shore: null, hidden: () => false,
    ball: no, cap: () => ({}), empty: {}, beds: () => [[-7.5, 5], [-9, 12], [-3, 14], [6, 10]], bays: () => bays, lot: no, lotUp: () => true, stand: () => 0, tables: () => [0, 1, 2, 3, 4, 5].map(i => ({ x: m.snackShack.x + 8, y: m.snackShack.y - 6 + i * 2.4 })), at: (g, o) => { o.x = g.x; o.y = g.y; } };
  const crew = seen ? createCrew(K) : null; let t = 0;
  while (S.phase !== 'after' && S.tick < 9000) { const frames = rate > 1 ? 1 : 3; for (let i = 0; i < (rate > 1 ? rate / 3 : 1) && S.phase !== 'after'; i++) { if (bot) bot(S, ctx); sim.step(S, ctx); } if (crew && S.tick >= (from || 0)) for (let a = 0; a < frames; a++) { t += 1 / 30; crew.people(S, ctx, a / frames, t); if (a === frames - 1) seen(S, ctx, crew.state(), crew); } }
  return S;
}
