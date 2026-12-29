/* HOW STEADY IS IT? Steps a scene at exactly 60 frames a second and reads back where every player and the ball were really drawn,
   to the pixel, on every frame. It knows nothing of how the scene works, so it can judge any build:
     node tools/jitter.mjs <url of index.html> [practice|night|all] [WxH] [dpr] [-v]
   Lengths are CSS pixels, of a floor that stays put while the camera moves. What it counts, over all movers:
     jerks    frames where a man's floor speed jumped by more than 1.2 px a frame. Nothing is excused: a man on a floor has no reason to
     hard     the same, past 3 px: a jump the eye cannot miss
     flips    frames where he reversed along a line inside a tenth of a second
     ball     frames where the ball jumped: over 8 px in a frame and over 2.5 times its frames either side
     overlap  pairs of men standing in each other (floor ovals 22 by 9 art pixels), as pair-frames and the worst depth, 0 to 1 (the benches, sat shoulder to shoulder, are left out)
     slip     how much of the ground he covers while a foot is down that foot slides too. 0 is planted, 1 is skating. Read as each new picture of him comes up
     swaps    times two men who touch on the screen traded who is in front
   What a frame costs is another question, asked in real time: tools/pace.mjs */
import { open, SCENE } from './clock.mjs';
export const SPY = () => {
  const LOG = window.__log = []; let F = null; const balls = new Set(); for (let i = 0; i < 16; i++) balls.add(PPL.ball(1, i)); const pb = PPL.ball; PPL.ball = (...a) => { const c = pb(...a); if (c.width < 14) balls.add(c); return c; };
  let camX = 0; const st = () => document.querySelector('.page:last-child .st canvas'), scale = c => c.getBoundingClientRect().width / c.width, at = (x, X, Y) => { const m = x.getTransform(), s = scale(x.canvas); return [(m.a * X + m.e) * s, (m.d * Y + m.f) * s, m.a * s]; };
  const ids = new WeakMap(); let idn = 0; const idOf = k => ids.get(k) || (ids.set(k, k.c.slice(1, 4) + '.' + k.no + '.' + ++idn), ids.get(k)), put = PPL.put; let inPut = null; PPL.put = (x, kit, pose, face, fx, fy, o) => { if (F && x.canvas === st()) { const m = { id: idOf(kit), pose, face, up: (o && o.up) || 0, z: F.men.length }; F.men.push(m); inPut = m; } const r = put(x, kit, pose, face, fx, fy, o); inPut = null; return r; };
  const DI = CanvasRenderingContext2D.prototype.drawImage; CanvasRenderingContext2D.prototype.drawImage = function (im, ...a) {
    if (F && this.canvas === st()) { if (inPut && !balls.has(im)) { const q = PPL.foot, [X, Y, s] = q ? at(this, q[0], q[1]) : at(this, a[0], a[1]); inPut.x = X; inPut.y = Y + inPut.up * s; inPut.s = s; } else if (balls.has(im)) { const [X, Y, s] = at(this, a[0] + im.width / 2, a[1] + im.height / 2); F.ball.push([X, Y, inPut ? inPut.id : '']); } else if (im.width >= 700 || F.bg == null && im.width > 200) { if (F.bg == null) { const m = this.getTransform(), s = scale(this.canvas), full = a.length > 2; F.bg = ((full ? a[4] - a[0] * (a[6] / a[2]) : a[0]) * m.a + m.e) * s; F.by = ((full ? a[5] : a[1]) * m.d + m.f) * s; } } }
    return DI.call(this, im, ...a); };
  window.__open = () => { const c = st(); F = { men: [], ball: [], bg: null, H: c ? c.getBoundingClientRect().height : 0 }; }; window.__shut = () => { if (F) LOG.push(F); F = null; };
};
/* n frames, one entry each. A click is a string of js run before its frame */
export async function run(p, n, stop) { return p.evaluate(async ([n, stop]) => { const f = stop && new Function('return ' + stop); for (let i = 0; i < n; i++) { __open(); await __tick(1); __shut(); const b = document.querySelector('.page:last-child [data-w="0"]'); if (b) { window.__ask = (window.__ask || 0) + 1; if (__ask > 100) { __ask = 0; b.click(); } } if (f && f()) return i; } return n; }, [n, stop || '']); }
export function judge(log, night) {
  const R = { frames: log.length, jerks: 0, hard: 0, flips: 0, maxMove: 0, ball: 0, ballMax: 0, pairs: 0, worst: 0, slip: 0, slipN: 0, swaps: 0, who: {}, at: [], moves: 0 }, M = new Map(), B = []; let pz = null;
  log.forEach((f, i) => {
    const s = f.men[0] ? f.men[0].s : 1, bg = f.bg || 0; for (const m of f.men) { const t = M.get(m.id) || M.set(m.id, []).get(m.id), q = { i, x: m.x - bg, y: m.y - (f.by || 0), pose: m.pose, face: m.face, up: m.up, s }; t.push(q); m.X = q.x; }
    if (f.ball.length === 1) B.push([i, f.ball[0][0] - bg, f.ball[0][1], f.ball[0][2]]); else B.push(null);
    const g = f.men.filter(m => m.up < 1 && !(night && m.y < f.H - 166 * s)); for (let a = 0; a < g.length; a++) for (let b = a + 1; b < g.length; b++) { const q = Math.hypot((g[a].X - g[b].X) / (22 * s), (g[a].y - g[b].y) / (9 * s)); if (q < 1) { R.pairs++; R.who[Math.floor(i / 60)] = (R.who[Math.floor(i / 60)] || 0) + 1; R.worst = Math.max(R.worst, 1 - q); } }
    const z = new Map(f.men.map(m => [m.id, m])); if (pz) { const l = [...z.keys()]; for (let a = 0; a < l.length; a++) for (let b = a + 1; b < l.length; b++) { const A = z.get(l[a]), C = z.get(l[b]), P = pz.get(l[a]), Q = pz.get(l[b]); if (P && Q && Math.abs(A.X - C.X) < 20 * s && Math.abs(A.y - C.y) < 30 * s && (A.z < C.z) !== (P.z < Q.z)) R.swaps++; } } pz = z;
  });
  let step = null; const shut = () => { if (step && step.go > 6) { R.slip += Math.hypot(step.x - step.x0, step.y - step.y0); R.slipN += step.go; } step = null; }; for (const [id, t] of M) { step = null; let last = 0, li = -99; for (let k = 2; k < t.length; k++) { const a = t[k - 2], b = t[k - 1], c = t[k]; if (c.i - a.i !== 2) continue; const vx = c.x - b.x, vy = c.y - b.y, ux = b.x - a.x, uy = b.y - a.y, d = Math.hypot(vx, vy); if (d > .05) R.moves++; R.maxMove = Math.max(R.maxMove, d); const j = Math.hypot(vx - ux, vy - uy); if (j > 1.2) { R.jerks++; if (j > 3) R.hard++; if (R.at.length < 4000) R.at.push([c.i, id, 'jerk', +j.toFixed(1), c.pose]); }
      if (Math.abs(vx) > .3) { if (last && Math.sign(vx) !== Math.sign(last) && c.i - li < 7) { R.flips++; R.at.push([c.i, id, 'flip', +vx.toFixed(1), c.pose]); } last = vx; li = c.i; }
      const P = POSES && POSES[c.pose]; if (P && /^(run|dash|bolt|sprint|walk|amble)\d$/.test(c.pose) && c.up < .5) { const ft = P.fl[2] <= P.fr[2] ? 'fl' : 'fr', an = c.face * Math.PI / 4, fx = c.x + P[ft][1] * Math.sin(an) * c.s, fy = c.y - P[ft][1] * Math.cos(an) * .41 * c.s; if (step && step.ft === ft && step.face === c.face && P[ft][2] < 1.6) { step.g += d; if (b.pose !== c.pose) { step.x = fx; step.y = fy; step.go = step.g; } } else { shut(); step = P[ft][2] < 1.6 ? { ft, face: c.face, x0: fx, y0: fy, x: fx, y: fy, go: 0, g: 0 } : null; } } else shut(); } shut(); }
  for (let k = 2; k < B.length - 1; k++) { const [a, b, c, e] = [B[k - 2], B[k - 1], B[k], B[k + 1]]; if (!b || !c) continue; const d = Math.hypot(c[1] - b[1], c[2] - b[2]); R.ballMax = Math.max(R.ballMax, d); if (!a || !e) continue; const p = Math.hypot(b[1] - a[1], b[2] - a[2]), n = Math.hypot(e[1] - c[1], e[2] - c[2]); if (d > 8 && d > 2.5 * Math.max(p, n, .5)) { R.ball++; R.at.push([c[0], 'ball', 'jump', +d.toFixed(1), c[3]]); } }
  R.slip = R.slipN ? R.slip / R.slipN : 0; return R;
}
let POSES = null; export const setPoses = p => { POSES = p; };
/* every sort of play, against every sort of defense: [kind, how it ends, what they are in, the system it comes from] */
export const NIGHT = [['post', 'made', 'zone', 'post'], ['pnr', 'made', 'man', 'pnr'], ['drive', 'blocked', 'zone', 'half'], ['break', 'made', 'man', 'brk'], ['jumper', 'stolen', 'press', 'half'], ['three', 'made', 'press', 'three'], ['pnr', 'miss', 'man', 'pnr'], ['post', 'made', 'zone', 'post'], ['drive', 'miss', 'press', 'half'], ['three', 'made', 'zone', 'three']];
export async function measure(url, scene, o = {}) {
  const { b, p, errs } = await open(url, o); await p.evaluate(SCENE.base); await p.evaluate(SPY); const legs = [];
  const leg = async (name, n, js, stop) => { if (js) await p.evaluate(js); await p.evaluate(() => { __log.length = 0; __cost.length = 0; }); await run(p, n, stop); setPoses(await p.evaluate(() => { const o = {}; for (const k in PPL.POSE) o[k] = { fl: PPL.POSE[k].fl, fr: PPL.POSE[k].fr }; return o; })); const [log, cost] = await p.evaluate(() => [__log, __cost]); const c = cost.slice().sort((x, y) => x - y); legs.push({ name, ...judge(log, name === 'big night'), cost: c.reduce((x, y) => x + y, 0) / c.length, p99: c[Math.floor(c.length * .99)], slow: c.filter(v => v > 8).length }); if (o.keep) legs.at(-1).log = log; };
  if (scene !== 'night') { for (const [n, k] of [['shooting', 'spot'], ['slides', 'shell'], ['scrimmage', 'five0'], ['handles', 'cone'], ['passing', 'eyes'], ['layups', 'lanes'], ['post', 'feed'], ['glass', 'box'], ['sprints', 'sprint'], ['free throws', 'ft'], ['talk', 'tape']]) { await p.evaluate(SCENE.drill(k)); await p.evaluate(() => __tick(20)); await leg('practice: ' + n, 420, '', `!document.querySelector('.page:last-child.live')`); } await p.evaluate(SCENE.practice); await p.evaluate(() => __tick(20)); await leg('a whole day of it', 1900, '', `!document.querySelector('.page:last-child.live')`); }
  if (scene !== 'practice') { await p.evaluate(SCENE.toNight); await p.evaluate(SCENE.script(NIGHT)); await p.evaluate(SCENE.night); await p.evaluate(() => __tick(20)); await leg('big night', 7200, '', `document.querySelector('.page:last-child [data-next]')`); }
  await b.close(); return { legs, errs };
}
if (process.argv[1].endsWith('jitter.mjs')) {
  const [,, url, scene = 'all', wh = '390x844', dpr = '2', v] = process.argv, [w, h] = wh.split('x').map(Number), { legs, errs } = await measure(url, scene, { w, h, dpr: +dpr }), P = (s, n) => String(s).padStart(n);
  console.log('scene'.padEnd(21) + ['frames', 'jerks', 'hard', 'flips', 'maxMove', 'ball', 'ballMax', 'overlap', 'worst', 'slip', 'swaps'].map(s => P(s, 8)).join(''));
  for (const l of legs) { console.log(l.name.padEnd(21) + [l.frames, l.jerks, l.hard, l.flips, l.maxMove.toFixed(1), l.ball, l.ballMax.toFixed(1), l.pairs, l.worst.toFixed(2), l.slip.toFixed(2), l.swaps].map(s => P(s, 8)).join('')); if (v) console.log(l.at.sort((a, b) => a[0] - b[0]).slice(0, +v.slice(2) || 40).map(q => q.join(' ')).join('\n')); }
  if (errs.length) console.log('errors', errs);
}
