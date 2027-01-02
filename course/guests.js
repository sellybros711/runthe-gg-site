/* Run The Course: the guests using what the player built, for the renderer (crew.js hands it its tools).
 *
 * THE OWNER, 2026-12-24: "I want the guests to interact with the things you're building. Buying stuff from the pro shop that you
 * offer, driving range, putting green, etc". So a golfer the sim sold something to is seen having it, and every place that stands has somebody in it.
 *
 *   const GUESTS = createGuests(K, H)   K: the renderer's tools (createCrew's kit). H: crew.js's own (its walkers, its hands, and the time in H.now)
 *   GUESTS.step()                       move everyone, once for each slice of the frame
 *   GUESTS.draw()                       set them and their cars down
 *   GUESTS.holds(g, m)                  is golfer m of group g drawn here just now? The renderer then leaves that one out
 *   GUESTS.back(g)                      how far back in the line at a tee a group is drawn (render.js stands it there)
 *   GUESTS.stop(g)                      and how far back at the Snack Shack or the Halfway House
 *   GUESTS.buyers()                    who is at the racks or on their way to them, for the Shop Attendant (crew.js)
 *   GUESTS.lesson(role)                a teacher's class: the places in it, who is there and who is coming
 *   GUESTS.wears(look)                  the cap somebody bought in the shop today, or undefined
 *   GUESTS.state()                      who is drawn where, for the tests
 *
 * IT ONLY READS. The sim never waits for anybody here, and a day is the same day with this file taken out (guests.test.mjs).
 *
 * WHERE THE TIME COMES FROM. The sim has a group at one place at a time and is never contradicted. A golfer is drawn somewhere else only
 *   before   the sim has them due at the gate (`sched`, with an `arrive`): they park, warm up on the balls they pay for at the counter, and are at the
 *            gate when the sim has them walk in
 *   between  the counter and their tee time: into the shop, or a few putts by the first tee. teeIn() is the soonest the sim's own rules could send
 *            them, and they are on their way back before it. The first of a group goes no further than the shop, so somebody is always where the sim has the group
 *   after    the sim is done with them (`gone`): their balls if they did not hit them before, a drink, a look at the gardens, and the drive home
 * Nobody is at a practice place while the sim has their group out on the course.
 *
 * TRUE, from the sim: who bought in the shop (shopNow: with nobody running it nobody is at the racks) and that a group which spent more carries more out,
 * who had a lesson and with which teacher (lessonsNow: the pupils drawn are those golfers, and one it did not help misses their putts), how many baskets went to which group, the food a group was
 * served, that every group which finishes pays at the 19th Hole, the putting green's condition (nobody pays to putt under practiceMinCondition,
 * and nobody does), who comes, when, and when they go. How many of a place's mats, cups and tables there are is how built up it is.
 * FOR THE EYE ONLY: which golfer of a group it is, how long they stay, where each ball goes, who rests at the shack's tables or stops by a flower
 * bed on the way home, and the members on the Lounge's deck (S.members pays dues, but no member is a golfer the sim walks about). */

export function createGuests(K, H) {
  const { map, cfg, hash, spawn, C, CELL, hAt, inView } = K, { now, actor, go, move, halt, look, set, holds: hold, both, put, toss, solid, rowTo } = H;
  const TICK = cfg.shift.tick, WALK = 4.6, BRISK = 5.8, HURRY = 6.8, LESSON = { putts: 'putter', swings: 'pro' }, OFF = [[-0.89, 0.79], [0.89, 0.79], [-0.89, -0.84], [0.89, -0.84]];   // OFF: how a group stands (render.js OFF, at its spacing)
  const RG = map.range, PG = map.puttingGreen, SG = map.late.short_game, BAR = map.late.bar, CT = map.counter, CH = map.clubhouse, GD = map.gardens, PK = map.parking, GT = map.gate, EN = map.entrance;
  const LN = { x: CH.x - 17.6, y: CH.y - 11 };   // the Members' Lounge, as grown.js sets it
  const V = new Map(), GS = new Map(), CARS = new Map(), WEAR = new Map(), MEM = [], LEAD = { pro: null }; let E = 0, P = {}, key = '', T = 0, S = null, was = 0, fresh = true, nextMem = 0;
  const vk = (g, m) => g.id * 8 + m, done = id => !!S.pads[id] && S.pads[id].st === 'done', lvOf = id => S.levels[id] || 1;

  /* ---- the places, and where in each somebody stands: { x, y, fx, fy } and what they face. Laid out again when something is built ---- */
  function places() {
    const L = cfg.economy, up = L.places.practice.steps.filter(done).length, fed = L.places.food.steps.filter(done).length, step = n => Math.min(L.upgradeMax, 1 + L.looks.step * n);
    const k = [up, fed, lvOf('shop'), lvOf('gardens'), lvOf('lounge'), lvOf('parking'), K.stand(), !!S.staff.pro, !!S.staff.putter, H.racks().length].join(); if (k === key) return; key = k;
    const old = P; P = {}; const add = (id, list) => { if (list.length) P[id] = { id, slots: list.map(q => Object.assign({ who: 0 }, q)) }; };
    if (done('driving_range') && S.fx.range > 0) { const x = RG.x + RG.w / 2, n = 4 + step(up), mat = i => ({ x, y: RG.y - RG.d / 2 + 0.85 + i * (RG.d - 2.4) / 13, fx: x - 9, i }); add('range', Array.from({ length: n }, (_, i) => mat(i)).filter(q => !S.staff.pro || q.i < 11)); if (S.staff.pro) add('swings', [13, 12, 11].map(mat)); }   // the lesson has the top of the row
    /* a cup each: far enough off it to roll one, and off the next one along */
    if (done('putting_green')) { const l = []; for (let i = 0; i < 2 + step(up); i++) { const a = i * 2.4, r = PG.r * (0.35 + hash(i + 3) * 0.45), cx = PG.x + Math.cos(a) * r, cy = PG.y + Math.sin(a) * r; let best = null, bs = 1.1;
        for (let q = 0; q < 12; q++) { const b = q * 0.5236, bx = cx + Math.cos(b) * 1.9, by = cy + Math.sin(b) * 1.9, x = bx + Math.sin(b) * 0.62, y = by - Math.cos(b) * 0.62; if (Math.hypot(x - PG.x, y - PG.y) > PG.r - 0.3) continue; let s = 9; for (const o of l) s = Math.min(s, Math.hypot(o.x - x, o.y - y)); if (s > bs) { bs = s; best = { x, y, bx, by, cx, cy, fx: bx, fy: by }; } } if (best) l.push(best); }
      /* a lesson has up to a third of them, side by side, on the side nearest you */
      if (S.staff.putter && l.length > 1) { const a = l.reduce((p, q) => (q.x - q.y > p.x - p.y ? q : p)), near = l.slice().sort((p, q) => Math.hypot(p.x - a.x, p.y - a.y) - Math.hypot(q.x - a.x, q.y - a.y)).slice(0, Math.min(3, Math.ceil(l.length / 3))); add('putts', near); for (const q of near) l.splice(l.indexOf(q), 1); } add('green', l); }
    if (done('short_game')) { const px = SG.x + 0.6, py = SG.y + 0.4; add('short', [[2.9, -3.0, 0], [4.4, -0.7, 1], [3.5, 2.7, 0], [-5.0, -1.3, 1], [-3.1, 3.3, 1], [5.4, 1.1, 0]].slice(0, 2 + step(up) / 2 | 0).map(([x, y, sand]) => ({ x: SG.x + x, y: SG.y + y, cx: px, cy: py, sand }))); }
    /* the shop: two at each rack that is out (crew.js), and two behind them. No racks: nobody sells anything */
    { const l = H.racks().flatMap(q => [-0.42, 0.42].map(d => ({ x: q.x + d, y: q.y - 0.95, fx: q.x + d, fy: q.y }))); if (l.length) l.push(...H.racks().slice(0, 2).map(q => ({ x: q.x, y: q.y - 1.85, fx: q.x, fy: q.y }))); add('shop', l); }
    /* the 19th Hole: two on the bench of each table, and one standing at each side of it with a glass */
    if (done('bar')) { const l = []; for (let i = 0; i < Math.min(step(fed), 8); i++) { const sd = i % 2 ? 1 : -1, x = BAR.x + sd * (5 + Math.floor(i / 4) * 2.4), y = BAR.y + 1.2 - (Math.floor(i / 2) % 2) * 2.6; l.push({ x: x - 0.38, y: y - 1.05, sit: 1, fx: x - 0.38, fy: y - 6 }, { x: x + 0.38, y: y - 1.05, sit: 1, fx: x + 0.38, fy: y - 6 }, { x: x + 0.95, y: y + 0.25, fx: x, fy: y }, { x: x - 0.95, y: y + 0.25, fx: x, fy: y }); } l.sort((p, q) => hash(p.x * 7 + p.y * 3) - hash(q.x * 7 + q.y * 3)); add('bar', l); }
    if (done('snack_shack')) { const l = []; for (const q of K.tables('snack').slice(0, step(fed))) l.push({ x: q.x + 0.9, y: q.y - 0.7, fx: q.x, fy: q.y }, { x: q.x - 1.05, y: q.y - 0.35, fx: q.x, fy: q.y }); add('shack', l); }
    { const l = []; if (lvOf('gardens') >= 7) for (const [x, y] of [[-2.3, -1.6], [2.4, -1.4], [0.4, -2.8]]) l.push({ x: GD.x + x, y: GD.y + y, fx: GD.x, fy: GD.y }); for (const [x, y] of K.beds()) if (Math.hypot(x - GT.x, y - GT.y) < 42) l.push({ x: x + 1.5, y: y - 0.7, fx: x, fy: y }); add('gardens', l.filter(q => H.free(q.x, q.y))); if (P.gardens) P.gardens.max = 2 + Math.floor(lvOf('gardens') / 2); }
    if (lvOf('lounge') >= 2) { const n = lvOf('lounge'), l = n < 3 ? [[1.6, -2.7], [2.6, -2.3]] : [[-1.5, -2.5], [1.5, -2.6], [0.3, -3.1], [-0.6, -2.4], [0.9, -2.3], [-1.6, -3.2]].slice(0, n); add('lounge', l.map(([x, y], i) => ({ x: LN.x + x, y: LN.y + y, lift: n < 3 ? 0 : 0.25, fx: LN.x + (n < 3 ? 2 : [0.3, 0.3, -0.6, 0.3, 0.3, -0.6][i]), fy: LN.y + [-3.1, -3.1, -2.4, -3.1, -3.1, -2.4][i] }))); }
    for (const v of V.values()) if (v.slot && !(P[v.stops[0].at] && P[v.stops[0].at].slots.length > v.n0)) { v.slot = null; v.there = false; } else if (v.slot) { v.slot = P[v.stops[0].at].slots[v.n0]; v.slot.who = v.id; }
    for (const v of MEM) v.slot = null; if (old.lounge) MEM.length = 0;
  }

  /* ---- the clock of a visit ---- */
  /* THE SOONEST THE SIM COULD SEND A GROUP OFF ITS FIRST TEE, in seconds: what is left of its walk (and of the keys), the hole in front, the gap behind the
     last group, everyone who checked in before them for that tee (each has to play the hole first), and the send off itself. Every part is one of the sim's own rules. */
  function teeIn(g) {
    const sh = cfg.shift, ctx = now.ctx, h = ctx.route.holes[g.ord], gap = S.fx.teeGap * S.sheet.k, b = S.busy[g.ord] && S.groups[S.busy[g.ord] - 1]; let w = 0, x = g.x, y = g.y;
    if (g.st !== 'teeWait') { let l = 0; for (let i = g.pi; i < g.path.length; i++) { l += Math.hypot(g.path[i].x - x, g.path[i].y - y); x = g.path[i].x; y = g.path[i].y; } w = l / (g.cart ? sh.golferCart : sh.golferWalk); if (g.st === 'toKeys' || g.st === 'keys') w += Math.hypot(h.wait.x - x, h.wait.y - y) / sh.golferCart + (g.st === 'toKeys' ? sh.rings.keys * 0.6 : 0); }
    let t = Math.max(b ? (b.t1 - S.tick) / TICK : 0, (S.lastTee[g.ord] - S.tick) / TICK + gap, 0);
    for (const o of S.groups) if (o !== g && o.hi === 0 && o.ord === g.ord && o.check && o.check < g.check && (o.st === 'teeWait' || o.st === 'toTee' && !(g.cart && !o.cart))) t += Math.max(gap, holeS(o, h));
    return Math.max(w, t, g.sent ? 0 : w + S.fx.sendoff * 0.9);
  }
  /* a group's time on a hole, by the sim's own sum (sim.js teeOff), less a little */
  const holeS = (g, h) => { const n = cfg.golfers; return 0.95 * n.holeS[h.par] * S.paceK * n.sizeFactor[g.size - 1] * Math.min(S.fx.slowest, n.paceFactor[g.pace]) * n.types[g.type].pace * (g.cart ? S.fx.pace : g.cad ? S.fx.cadPace : 1) * S.fx.swift; };
  const first = g => g.hi === 0 && (g.st === 'toKeys' || g.st === 'keys' || g.st === 'toTee' || g.st === 'teeWait');
  const riding = g => g.cart && (g.st === 'toTee' || g.st === 'toNext' || g.st === 'toSnack' || g.st === 'toHalfway' || g.st === 'leave');
  /* where golfer m of a group belongs, as the renderer stands them (render.js draw) */
  const F = { x: 0, y: 0 };
  function place(g, m) {
    /* due, and in early: the next group in stands at the gate where the sim will have it. Those due after it wait in rows inside, a row a group (they all stood in the one spot: a tester, 2026-12-25) */
    if (g.st === 'sched') { let k = 0; for (const q of S.groups) if (q.st === 'sched' && (q.arrive < g.arrive || q.arrive === g.arrive && q.id < g.id) && (GS.get(q.id) || F).come) k++;
      if (k) { F.x = GT.x + 1.3 + 0.9 * m; F.y = GT.y + 0.5 + k; } else { F.x = GT.x; F.y = GT.y - 0.85 * m; } return F; }
    if (g.st === 'play' || riding(g) || m && (g.st === 'toKeys' || g.st === 'keys' || g.st === 'toTee')) {   // (they go on ahead to the tee and wait there)
      const h = now.ctx.route.holes[g.ord]; if (g.st === 'play') { F.x = h.tee.x + (m - (g.size - 1) / 2) * 1.3; F.y = h.tee.y - (m % 2) * 0.5; } else { F.x = h.wait.x + OFF[m][0]; F.y = h.wait.y + OFF[m][1]; } return F; }
    K.at(g, F); if (g.st === 'queue' || g.st === 'toQueue') { F.y -= 0.85 * m; return F; }
    const q = back(g); F.x += OFF[m][0] + map.teeWait.dx * 1.25 * q; F.y += OFF[m][1] + map.teeWait.dy * 1.25 * q; return F;
  }
  /* how many places back in the line at a tee a group stands. They walk up when it moves, not all at once */
  const BACK = new Map();
  function back(g) { const v = BACK.get(g.id); return v === undefined ? 0 : v; }
  /* and at the Snack Shack and the Halfway House: how many groups got there before this one and still wait. They step up as the one in front goes (render.js stands them, and their carts) */
  const STOP = new Map();
  const waited = g => (g.st === 'snack' ? g.ws : g.wh);
  function stops() { for (const g of S.groups) { if (g.st !== 'snack' && g.st !== 'halfway') { STOP.delete(g.id); continue; } let to = 0; for (const q of S.groups) if (q !== g && q.st === g.st && (waited(q) > waited(g) || waited(q) === waited(g) && q.id < g.id)) to++; const v = STOP.has(g.id) ? STOP.get(g.id) : to, d = to - v, k = now.ds * 1.5; STOP.set(g.id, Math.abs(d) <= k ? to : v + Math.sign(d) * k); } }
  function lines() { for (const g of S.groups) { const to = g.st === 'teeWait' ? Math.max(0, (S.teeQ[g.ord] || []).indexOf(g.id)) : 0; let v = BACK.get(g.id); if (v === undefined) { if (!to) continue; v = 0; } if (g.st !== 'teeWait') { BACK.delete(g.id); continue; } const d = to - v, k = now.ds * 1.5; BACK.set(g.id, Math.abs(d) <= k ? to : v + Math.sign(d) * k); } }
  const crow = (a, x, y) => Math.hypot(a.x - x, a.y - y) * 1.18;   // a walk is a little longer than the straight way
  /* must they put the club down now? The gates have closed, they are due at the gate, or their tee time is near.
     (A lesson the sim has sold is given all the same, and nobody is hurried past a flower bed on the way home) */
  function late(v, s) {
    if (s.at === 'range' || s.at === 'green' || s.at === 'short' || s.at === 'shack') { if (S.phase !== 'open') return true; } else if (S.phase === 'after') return true;
    if (v.kind === 'late') return false; const g = v.g; if (s.at === 'green' && (g.st === 'sched' || g.st === 'toQueue' || g.st === 'queue')) return false;   // one of the group has the counter: the rest putt until it is done
    if (v.kind === 'early' && s.at !== 'green') return g.st !== 'sched' || g.arrive / TICK - T < crow(v.a, GT.x, GT.y) / BRISK + 0.4;
    if (!first(g)) return true; const h = now.ctx.route.holes[g.ord]; return (s.at !== 'shop' || T - v.t0 > 1.9 && v.there) && teeIn(g) < crow(v.a, h.wait.x, h.wait.y) / HURRY + 0.4;
  }

  /* ---- a visit ---- */
  function visit(g, m, kind, x, y, stops) { const a = actor('guest', 320 + g.id * 4 + m, x, y); a.look = () => K.lookA(g.look + m, WEAR.get(g.look + m)); a.id = 'guest'; const v = { id: vk(g, m), g, m, kind, a, stops, slot: null, n0: 0, there: false, t0: 0, home: false, carry: '', beat: hash(g.id * 5 + m) * 3 }; V.set(v.id, v); return v; }
  function take(v, id) { const p = P[id]; if (!p) return false; if (p.max && p.slots.filter(s => s.who).length >= p.max) return false; const n = p.slots.length, from = id === 'bar' || id === 'shack' || id === 'shop' || LESSON[id] ? 0 : (Math.abs(v.id) * 5 + v.m) % n; for (let i = 0; i < n; i++) { const j = (from + i) % n, s = p.slots[j]; if (!s.who && !(p.max && K.hidden(s.x, s.y))) { /* (a flower bed behind the clubhouse is no use to anybody watching) */ s.who = v.id; v.slot = s; v.n0 = j; return true; } } return false; }
  function leaves(v) { if (v.slot) v.slot.who = 0; v.slot = null; v.there = false; v.a.lift0 = 0; v.stops.shift(); halt(v.a); }
  const full = id => !P[id] || P[id].slots.every(s => s.who);

  /* what somebody does at a place. `e` is the eye's clock: a swing is a swing's length however fast the day runs */
  const ACT = {
    range(v, a, s, e) { const c = (e + v.beat) % 3.3; a.want = Math.atan2(-1, 0); if (c < 1.35) H.shotAt(a, c / 1.35, v.id); else a.hit = false; },
    green(v, a, s, e) { const c = (e + v.beat) % 4.4, n = Math.floor((e + v.beat) / 4.4); look(a, c < 2 ? s.bx : s.cx, c < 2 ? s.by : s.cy); a.pose = 'putt'; a.t = Math.max(0, Math.min(1, (c - 0.7) / 1.3)); const drop = hash(v.id + n * 3) * 100 < (v.helped === undefined ? S.pg : v.helped ? 85 : 8), u = Math.max(0, Math.min(1, (c - 1.35) / 1.1)), r = drop ? u : u * 1.16, wob = Math.sin(u * 14) * (1 - S.pg / 100) * 0.22;   // a shaggy green bobbles it off line, and fewer go in
      if (c > 2.45 && drop) { if (!v.in && a.near) { v.in = true; for (let i = 0; i < 4; i++) spawn(CELL.star, s.cx, s.cy, hAt(s.cx, s.cy) + 0.25, Math.cos(i * 1.57) * 0.8, Math.sin(i * 1.57) * 0.8, 1.3, 2, 1, 0.55, 0.1, 0.5, 1, 4, 0xfff2b0); } } else { v.in = false; if (a.near) K.ball(s.bx + (s.cx - s.bx) * r + (s.cy - s.by) * wob * 0.3, s.by + (s.cy - s.by) * r - (s.cx - s.bx) * wob * 0.3, 0); } },
    short(v, a, s, e) { const c = (e + v.beat) % 4.2, n = Math.floor((e + v.beat) / 4.2), ex = s.cx + (hash(v.id + n) - 0.5) * 1.6, ey = s.cy + (hash(v.id + n * 7) - 0.5) * 1.4; look(a, s.cx, s.cy);
      if (c < 1.2) { a.pose = 'swing'; a.t = 0.22 + c / 1.2 * 0.6; a.r = rowTo(a, s.cx, s.cy); } const u = (c - 0.72) / 0.95, w = Math.max(0, Math.min(1, u)); if (u > 0 && !v.in) { v.in = true; if (a.near) for (let i = 0; i < 5; i++) spawn(s.sand ? CELL.puff : CELL.blade, a.x + (s.cx - a.x) * 0.1, a.y + (s.cy - a.y) * 0.1, hAt(a.x, a.y) + 0.2, (s.cx - a.x) * 0.25 + (hash(i + n) - 0.5), (s.cy - a.y) * 0.25 + (hash(i * 3 + n) - 0.5), 1.6, 4, 1, s.sand ? 0.35 : 0.7, s.sand ? 0.9 : 0.5, 0.6, s.sand ? 0.8 : 1, 3, s.sand ? 0xf0dfb0 : 0x7fc25a); } if (u <= 0) v.in = false;
      if (a.near) K.ball(a.x + (ex - a.x) * (0.08 + w * 0.92), a.y + (ey - a.y) * (0.08 + w * 0.92), Math.sin(Math.min(1, w * 1.25) * Math.PI) * 1.5); },
    shop(v, a, s, e) { look(a, s.fx, s.fy); const c = T - v.t0; if (v.got) { look(a, s.fx, s.fy + 1); hold(a, 'give', goods(v)); } else if (c > 0.45) hold(a, 'out', c > 1 && !S.staff.seller ? goods(v) : null); },   // with a Shop Attendant it is handed over (crew.js seller)
    swings(v, a, s, e) { const l = LEAD.pro; if (l) { a.hit = false; look(a, l.x, l.y); } else ACT.range(v, a, s, e); }, putts(v, a, s, e) { ACT.green(v, a, s, e); },
    bar(v, a, s, e) { drink(v, a, s, e); }, lounge(v, a, s, e) { drink(v, a, s, e); }, shack(v, a, s, e) { drink(v, a, s, e); },
    gardens(v, a, s, e) { look(a, s.fx, s.fy); const c = (e + v.beat) % 6; if (c > 3.4 && c < 5) a.arm = 'out'; }
  };
  function drink(v, a, s, e) { look(a, s.fx, s.fy); a.lift0 = s.lift || 0; const c = (e + v.beat * 2) % 5.2; if (s.sit) { a.pose = 'sit'; a.lift0 = 0.02; a.hold = q => { const d = q.row === 0 || q.row === 4 ? 6 : q.row < 4 ? 7 : -7; put(q, CELL.cup, d, c < 1.3 ? 19 : 12, 1, 0xffe39a); }; return; } hold(a, c < 1.3 ? 'give' : 'out', q => { const h = q.pt || [8, 16]; put(q, CELL.cup, h[0], h[1] + 4, 1, 0xffe39a); }); }
  const goods = v => q => { const h = q.pt || [8, 16]; if (v.buy === 'cap') put(q, CELL.newcap, h[0], h[1] + 3, 1, K.club()); else put(q, CELL.shopbag, h[0], h[1] - 4, 1, K.club()); };
  const HOLD = { bag: () => q => { const h = q.pt || [6, 18]; put(q, CELL.shopbag, h[0], h[1] - 4, 1, K.club(), q.row < 2 || q.row === 7); }, basket: () => both(CELL.basket, 1, 3), food: v => both(v.m % 2 ? CELL.cup : CELL.food, 3, 2) };

  /* one slice of time for one golfer. True when the visit is over and they are back where the renderer draws them (or driven home) */
  function visitStep(v) {
    const a = v.a, g = v.g; a.moving = false; a.arm = ''; a.hold = null; a.pose = '';
    if (v.walk) { if (move(a, WALK * (1 - 0.05 * v.m))) { v.walk = false; halt(a); } return false; }   // from the car, out by the lane and up to the gate
    const s = v.stops[0];
    if (s) {
      if (s.at === 'pile') {   // a full basket, off the pile by the range
        const q = H.stack; if (late(v, { at: 'range' }) || full('range')) { v.stops.shift(); return false; } go(a, q.x + 0.2 + (v.id % 4) * 0.6, q.y - 1.1 - (g.id % 3) * 0.55); if (!move(a, WALK)) return false; look(a, q.x + 0.9, q.y); a.arm = 'out'; if (!v.there) { v.there = true; v.t0 = T; } if (T - v.t0 > 0.6) { v.carry = 'basket'; v.there = false; v.stops.shift(); halt(a); } return false; }
      if (!v.slot && !late(v, s) && !take(v, s.at)) { if (LESSON[s.at] && v.kind === 'late' && P[s.at] && !s.again && v.stops.length > 1) { s.again = true; v.stops.push(v.stops.shift()); } else leaves(v); return false; }   // the class is full: something else first
      if (late(v, s)) { if (s.at === 'shop' && v.there) bought(v); leaves(v); return false; }
      if (!v.there) { go(a, v.slot.x, v.slot.y); if (v.carry) hold(a, 'carry', HOLD[v.carry](v)); if (move(a, v.kind === 'mid' ? BRISK : WALK)) { v.there = true; v.t0 = T; if (v.carry === 'basket') v.carry = ''; } return false; }
      if (LESSON[s.at] && T - v.t0 > 5) G(g).had.add(LESSON[s.at] + v.m);
      if (s.at === 'shop' && S.staff.seller ? v.got ? T - v.got > 0.55 : T - v.t0 > 3.4 : T - v.t0 > s.sec) { if (s.at === 'shop') bought(v); leaves(v); return false; }
      return false;
    }
    if (v.carry) hold(a, 'carry', HOLD[v.carry](v));
    if (v.kind === 'late') { const c = CARS.get(g.id), q = c && c.b ? c.door(v.m) : null; if (!v.lane) { go(a, GT.x, PK.y + PK.d / 2 - 0.4); if (move(a, WALK)) v.lane = 1; return false; } if (v.lane === 1) { a.path = q ? [{ x: GT.x, y: PK.y }, { x: q.x, y: PK.y }, q] : [{ x: GT.x, y: PK.y }, { x: EN.x + 0.6 + v.m * 0.4, y: PK.y }, { x: EN.x + 0.6 + v.m * 0.4, y: map.road.y + 2.6 }];   // (with the lot full they were dropped off, and are picked up at the road)
      a.pi = 0; a.tx = NaN; v.lane = 2; } return move(a, WALK); }
    /* carrying what they bought: with the group, step for step, until it plays or drives */
    if (v.with) { if (g.st === 'play' || riding(g) && !v.food || v.food && (T - v.with > 14 || g.st === 'snack' || g.st === 'halfway')) return true; if (riding(g)) { v.ride = true; return false; } v.ride = false; const q = place(g, v.m), dx = q.x - a.x, dy = q.y - a.y, d = Math.hypot(dx, dy); a.x = q.x; a.y = q.y; if (d > 0.004 && g.st !== 'teeWait' && g.st !== 'keys' && g.st !== 'queue') { a.moving = true; a.want = Math.atan2(dx, -dy); } else look(a, now.ctx.route.holes[g.ord].tee.x, now.ctx.route.holes[g.ord].tee.y); return false; }
    const q = place(g, v.m), d = Math.hypot(q.x - a.x, q.y - a.y); if (d < 0.4 && g.st !== 'sched') { if (v.m > 0 && (g.st === 'toKeys' || g.st === 'keys' || g.st === 'toTee')) { look(a, g.x, g.y); return false; } if (v.carry === 'bag' && first(g) && !riding(g)) { v.with = T; return false; } return true; }
    if (g.st === 'sched') { go(a, q.x, q.y); if (move(a, BRISK)) look(a, CT.x, CT.y); return false; }
    if (d < 7 && H.clear(a.x, a.y, q.x, q.y)) { a.path = [{ x: q.x, y: q.y }]; a.pi = 0; a.tx = NaN; } else go(a, q.x, q.y); move(a, g.st === 'play' ? 9 : Math.max(HURRY, Math.min(8, d * 1.4))); return false;
  }
  /* what they came out of the shop with: a bag in the hand, or the club's cap on their head for the rest of the day. A coin for it */
  function bought(v) { const a = v.a; if (v.buy === 'cap') WEAR.set(v.g.look + v.m, K.cap()); else v.carry = 'bag'; if (a.near) for (let i = 0; i < 2; i++) toss(CELL.coin, a.x, a.y, 1.2, a.x + 0.3 + i * 0.3, a.y + 1.1, 1.2, 0.5, i * 0.12); }

  /* ---- the car park: a car a group. It comes in off the road before they are due and goes when the last of them is back at it ---- */
  function car(g, at) { const bays = K.bays(); if (!bays.length) return; let b = null; for (const q of bays) if (![...CARS.values()].some(c => c.b === q || c.b && c.b.i === q.i)) { b = q; break; }
    const c = { g, b, st: 'in', x: EN.x + 58, y: map.road.y + 1.2, dx: -1, dy: 0, p: [], t: at, door: m => ({ x: b ? b.x + (m % 2 ? -1.05 : 1.05) : EN.x + 1.5, y: b ? b.y + (b.y > PK.y ? -0.9 : 0.9) * (m > 1 ? 1.4 : 0.6) : PK.y }) };
    c.p = [{ x: EN.x, y: map.road.y + 1.2 }, { x: EN.x, y: PK.y }].concat(b ? [{ x: b.x, y: PK.y }, { x: b.x, y: b.y }] : []); c.len = 0; let x = c.x, y = c.y; for (const q of c.p) { c.len += Math.hypot(q.x - x, q.y - y); x = q.x; y = q.y; } CARS.set(g.id, c); return c; }
  const CARV = 13;
  function carStep(c) { if (c.st === 'in' && !c.p.length) return false; if (c.st === 'in' && T < c.t) return false;
    let left = CARV * now.ds; while (left > 0 && c.p.length) { const q = c.p[0], dx = q.x - c.x, dy = q.y - c.y, d = Math.hypot(dx, dy); if (d > 0.01) { c.dx = dx / d; c.dy = dy / d; } if (d <= left) { c.x = q.x; c.y = q.y; left -= d; c.p.shift(); } else { c.x += dx / d * left; c.y += dy / d * left; left = 0; } }
    return c.st === 'out' && !c.p.length; }
  function carGoes(c) { if (c.st === 'out') return; c.st = 'out'; c.p = (c.b ? [{ x: c.b.x, y: PK.y }] : []).concat([{ x: EN.x, y: PK.y }, { x: EN.x, y: map.road.y - 1.2 }, { x: EN.x - 58, y: map.road.y - 1.2 }]); }
  /* carS: how long the drive in takes, and walkS from the car to the gate */
  const carS = 8.6, walkS = 3.4;

  /* ---- the day, read off the groups ---- */
  const G = g => { let o = GS.get(g.id); if (!o) GS.set(g.id, o = { st: g.st, n: 0, hit: new Set(), had: new Set(), come: null }); return o; };
  const fit = () => S.pg >= cfg.economy.practiceMinCondition, trip = (a, b) => Math.hypot(a.x - b.x, a.y - b.y) * 1.18 / WALK, MATS = { x: RG.x + RG.w / 2, y: RG.y };
  /* BEFORE THEY ARE DUE: where golfer m of a group goes, and how long before the group is due at the gate they get out of the car. Everyone who will be sold a
     basket hits it, but for the last of them, who would sooner putt and has theirs after the round. Whoever putts stays at it while the first of the group checks them all in. */
  function plan(g, o, m) {
    const putts = m && P.green && fit(), q = { sec: walkS + 0.4, stops: [] };
    if (!m || o.balls === undefined) { /* those due before them have the baskets first (sim.js checkIn), and a range hand keeps the pile up */
      let due = g.size; for (const q of S.groups) if (q.st === 'toQueue' || q.st === 'queue' || q.st === 'sched' && (q.arrive < g.arrive || q.arrive === g.arrive && q.id < g.id)) due += q.size; o.balls = !!P.range && (!!S.staff.range_hand || due <= S.baskets); }
    const chips = P.short && fit();
    if (putts && (!o.balls && !(chips && m % 2) || o.balls && m === g.size - 1)) { q.sec += 7; q.stops.push({ at: 'green', sec: 90 }); return q; }
    if (o.balls) { q.sec += trip(H.stack, GT) + trip(H.stack, MATS) + trip(MATS, GT) + 14; q.stops.push({ at: 'pile' }, { at: 'range', sec: 60 }); }
    if (chips) { q.sec += 8 + trip(SG, GT) * (o.balls ? 0.9 : 2); const c = { at: 'short', sec: 8 }; if (!o.balls) c.sec = 60; if (o.balls && m % 2) q.stops.unshift(c); else { if (o.balls) q.stops[1].sec = 13; q.stops.push(c); } }
    return q;
  }
  function comes(g, o) {
    const at = g.arrive / TICK, open = S.dawnS + 0.3; o.come = o.come || [];
    for (let m = 0; m < g.size; m++) { if (o.come[m]) continue; const l = plan(g, o, m); let t0 = at - l.sec; if (l.stops.length && t0 < open) { t0 = open; if (at - open < walkS + 8 && l.stops[0].at !== 'green') l.stops = []; } if (!l.stops.length) t0 = at - walkS - 0.4;   // no practice before the gates open
      if (!o.car && T >= t0 - carS) { const c = o.car = car(g, t0 - carS); if (c && T > c.t + 0.5) { const d = now.ds; now.ds = T - c.t; carStep(c); now.ds = d; } }   // (a game picked up again half way through)
      if (T < t0) continue; o.come[m] = true; const c = o.car, q = c ? c.door(m) : { x: PK.x + 1, y: PK.y }, v = visit(g, m, 'early', q.x, q.y, l.stops);
      v.walk = true; const w = (m - 1.5) * 0.42;   // side by side down the lane, and not all in one step
      v.a.path = [{ x: q.x, y: PK.y + w }, { x: GT.x + w, y: PK.y + w }, { x: GT.x + (l.stops.length ? w : 0), y: l.stops.length ? PK.y + PK.d / 2 - 0.4 : GT.y - 0.85 * m }]; v.a.pi = 0; v.a.tx = NaN; }
  }
  /* THE LESSONS golfer m of a group is down for (the sim gave them at the counter) and has not had yet */
  const lessons = (g, o, m) => { const l = []; for (const c of now.lessons) { const at = c.role === 'pro' ? 'swings' : 'putts', q = c.pupils.find(p => p.g === g.id && p.i === m); if (q && P[at] && !o.had.has(c.role + m)) l.push({ at, sec: 16, helped: q.helped }); } return l; };
  const placeOf = at => (at === 'swings' ? MATS : PG);
  /* checked in: what the sim sold them. How many carry something out is how much the group spent (g.gear), against the most a golfer spends there */
  function checked(g, o) {
    const E = cfg.economy, H0 = E.shop, spent = now.shop.to.find(q => q.g === g.id), most = (H0.base + E.upgrades.shop.sells * (E.upgradeMax - 1)) * E.tiers[S.tierDay].fee; o.buy = spent ? Math.max(1, Math.min(g.size, Math.round(spent.spent / most))) : 0;
    o.n = o.left; const spare = teeIn(g), h = now.ctx.route.holes[g.ord];
    let left = o.buy; for (let m = 0; m < g.size; m++) { if (V.has(vk(g, m))) continue; const stops = [], buys = left-- > 0; if (buys) stops.push({ at: 'shop', sec: 1.9 });
      /* a lesson before they tee off, where there is time for one. The others have theirs after the round */
      const less = m ? lessons(g, o, m).find(q => { const c = placeOf(q.at); return spare > (Math.hypot(c.x - g.x, c.y - g.y) + Math.hypot(c.x - h.wait.x, c.y - h.wait.y)) * 1.18 / BRISK + (buys ? 3.4 : 0) + 7; }) : null; if (less) stops.push(less);
      /* a few putts by the first tee: only where they are sold (the green is fit to putt on) and there is time to get there and back */
      else if (m && P.green && fit() && spare > (Math.hypot(PG.x - g.x, PG.y - g.y) + Math.hypot(PG.x - h.wait.x, PG.y - h.wait.y)) * 1.18 / BRISK + (buys ? 3.4 : 0) + 2) stops.push({ at: 'green', sec: 90 });
      if (!stops.length) continue; const up = m ? null : H.stepsUp(g), x = g.x + (up ? up.x : 0), y = g.y - 0.85 * m + (up ? up.y : 0), v = visit(g, m, 'mid', x, y, stops); if (buys) v.buy = (g.id + m) % 3 === 1 ? 'cap' : 'bag'; }
  }
  /* the sim is done with them. The group is at the gate, their clubs go in the car, and the evening is theirs */
  function finished(g, o) {
    for (let m = 0; m < g.size; m++) { const w = V.get(vk(g, m)); if (w) { w.kind = 'late'; w.stops = []; continue; } const stops = lessons(g, o, m), h = hash(g.id * 17 + m * 5 + S.no); if (!stops.some(q => q.at === 'swings') && m < o.n && !o.hit.has(m) && P.range && S.phase === 'open' && !full('range')) stops.push({ at: 'pile' }, { at: 'range', sec: 15 });
      const bar = S.fx.bar > 0 && P.bar && (!m || h < 0.75 || !P.shack);   // most of them to the 19th Hole; a few sit down under the shack's parasols
      if (!stops.length && P.green && fit() && h < (bar ? 0.3 : 0.5)) stops.push({ at: 'green', sec: 13 });
      if (bar) stops.push({ at: 'bar', sec: 20 + h * 12 }); else { if (P.shack && h > 0.25) stops.push({ at: 'shack', sec: 14 + h * 8 }); }
      if (hash(g.id * 7 + m * 11 + S.no) < S.fx.design * 0.5) stops.push({ at: 'gardens', sec: 7 + h * 4 });   // more of them stop the better the course looks (the sim's own part of a review)
      visit(g, m, 'late', g.x + OFF[m][0], g.y + OFF[m][1], stops.slice(0, 4)); }
  }
  function served(g) { for (let m = 0; m < g.size; m++) if (!V.has(vk(g, m))) { const q = place(g, m), v = visit(g, m, 'mid', q.x, q.y, []); v.with = T; v.food = true; v.carry = 'food'; } }

  function step() {
    S = now.S; T = now.T; const d = S.seed + ':' + S.no + ':' + (S.land || ''); if (d !== was) { was = d; V.clear(); GS.clear(); CARS.clear(); WEAR.clear(); BACK.clear(); MEM.length = 0; LEAD.pro = null; key = ''; P = {}; fresh = true; baskets = S.baskets; nextMem = 0; }
    places(); E = now.E;
    let gone = Math.max(0, baskets - S.baskets); baskets = S.baskets;
    for (const g of S.groups) { const o = G(g), st = o.st; o.left = 0;
      if (fresh) { if (g.st !== 'sched' && g.st !== 'gone') { o.car = car(g, T); if (o.car) { const c = o.car, q = c.p[c.p.length - 1]; c.x = q.x; c.y = q.y; c.p = []; if (c.b) { c.dx = 0; c.dy = c.b.y > PK.y ? 1 : -1; } } } o.st = g.st; continue; }
      if (g.st === 'sched') { if (S.phase !== 'closing' && S.phase !== 'after' && g.arrive / TICK - T < 75) comes(g, o); continue; }
      if (g.st === st) continue; o.st = g.st; if (st === 'sched') for (let m = 0; m < g.size; m++) { const w = V.get(vk(g, m)); if (w) w.kind = 'mid'; }   // the sim has them in at the gate
      if (g.st === 'gone') { if (st === 'leave') finished(g, o); else for (let m = 0; m < g.size; m++) { const w = V.get(vk(g, m)); if (w) { w.kind = 'late'; w.stops = []; w.carry = ''; } else if (Math.hypot(g.x - GT.x, g.y - GT.y) < 3) visit(g, m, 'late', g.x + OFF[m][0], g.y + OFF[m][1], []); } }
      else if ((st === 'queue' || st === 'toQueue') && g.check) { o.left = Math.min(g.size, gone); gone -= o.left; checked(g, o); }
      else if ((st === 'snack' && !g.ms || st === 'halfway' && !g.mh) && g.st === 'toNext') served(g); }
    fresh = false; lines(); stops();
    for (const [id, v] of V) if (visitStep(v)) V.delete(id); else if (v.there && v.stops[0] && (v.stops[0].at === 'range' || v.stops[0].at === 'swings' && v.m < G(v.g).n)) G(v.g).hit.add(v.m);
    for (const [id, c] of CARS) { const g = c.g; if (!c.b && c.st === 'in' && !c.p.length && (c.wait = (c.wait || 0) + now.ds) > 2) carGoes(c); if (g.st === 'gone' && c.st === 'in' && !c.p.length) { let n = 0; for (let m = 0; m < g.size; m++) if (V.has(vk(g, m))) n++; if (!n) carGoes(c); } if (carStep(c)) CARS.delete(id); }
    members();
  }
  let baskets = 0, memN = 0;
  /* THE MEMBERS on the Lounge's deck: more of them the more there are, and room for more the further it is built. For the eye only */
  function members() {
    const p = P.lounge, want = p && (S.phase === 'open' || S.phase === 'closing') ? Math.min(p.slots.length, Math.ceil((S.members | 0) / 30)) : 0;
    if (MEM.length < want && T > nextMem && S.phase === 'open') { nextMem = T + 4; const n = ++memN, a = actor('member', 700 + n % 60, GT.x, GT.y); const seed = 8100 + (S.no * 11 + n * 17) % 400; a.look = () => K.lookA(seed, K.empty); MEM.push({ id: -n, m: n, a, slot: null, there: false, t0: 0, beat: hash(n) * 3, st: 'in' }); }
    for (let i = MEM.length - 1; i >= 0; i--) { const v = MEM[i], a = v.a; a.moving = false; a.arm = ''; a.hold = null; a.pose = '';
      if (v.st === 'in') { if (!v.slot && (!p || !take(v, 'lounge'))) { v.st = 'out'; continue; } if (!v.there) { go(a, v.slot.x, v.slot.y); if (move(a, WALK)) { v.there = true; v.t0 = T; } } else if (T - v.t0 > 50 + v.beat * 12 || S.phase === 'after') { v.slot.who = 0; v.slot = null; v.st = 'out'; a.lift0 = 0; halt(a); } }
      else { go(a, GT.x, GT.y); if (move(a, WALK)) MEM.splice(i, 1); } }
  }

  /* ---- setting them down ---- */
  const HUES = [0xd94f4f, 0x3d7fd9, 0xf4f2ec, 0x3a4650, 0xe0a030, 0x2fa89a, 0x7f62b8, 0xb9c2c9];
  function draw() {
    const mapOn = K.mapOn(); let up = 0; const pics = K.lotUp();
    for (const c of CARS.values()) { const parked = !c.p.length && c.b; if (parked && pics) { up |= 1 << c.b.i; continue; } if (!mapOn && T >= c.t && inView(c.x, c.y, 5)) { solid('car', c.x, c.y, c.dx, c.dy, 0, HUES[((c.b ? c.b.i : c.g.id) + S.no) % 8]); K.shadow(c.x, c.y, 1.7); } }
    K.lot(up);
    for (const v of V.values()) { const a = v.a; if (v.ride) { a.near = false; continue; } if (v.there && v.slot && v.stops[0]) { a.near = !mapOn && inView(a.x, a.y, 4); v.helped = v.stops[0].helped; ACT[v.stops[0].at](v, a, v.slot, E); } set(a); }
    for (const v of MEM) { const a = v.a; if (v.there && v.slot) { a.near = !mapOn && inView(a.x, a.y, 4); ACT.lounge(v, a, v.slot, E); } set(a); }
  }

  return { step, draw, wears: look => WEAR.get(look),
    buyers: () => [...V.values()].filter(v => v.buy && !v.got && v.slot && v.stops[0].at === 'shop').sort((p, q) => q.there - p.there || p.t0 - q.t0),
    /* `lead`: the teacher shows them how, from where they stand, and everyone in the class watches. null: they carry on */
    lesson(role) { const at = role === 'pro' ? 'swings' : 'putts', all = [...V.values()].filter(v => v.slot && v.stops[0].at === at); return { slots: P[at] ? P[at].slots : [], on: all.filter(v => v.there), due: all.find(v => !v.there) || null, lead(p) { LEAD[role] = p; } }; },
    putts(v, a, s) { ACT.green(v, a, s, E); },
    back, stop: g => STOP.get(g.id) || 0, holds(g, m) { const v = V.get(vk(g, m)); return !!v && !v.ride; },
    state() { const o = []; for (const v of V.values()) o.push({ g: v.g.id, m: v.m, kind: v.kind, x: v.a.x, y: v.a.y, at: v.there && v.stops[0] && v.slot ? v.stops[0].at : '', to: v.stops[0] ? v.stops[0].at : '', pose: v.a.pose, t: v.a.t, moving: v.a.moving, arm: v.a.arm, carry: v.carry, col: v.a.near ? v.a.col : -1, with: !!v.with, ride: !!v.ride, buys: v.buy || '', got: !!v.got });
      return { on: o, members: MEM.filter(v => v.there).length, membersAt: MEM.map(v => ({ x: v.a.x, y: v.a.y })), cars: [...CARS.values()].map(c => ({ g: c.g.id, x: c.x, y: c.y, parked: !!c.b && !c.p.length && c.st === 'in' })), slots: Object.fromEntries(Object.keys(P).map(k => [k, P[k].slots.length])), hats: WEAR.size, sold: Object.fromEntries([...GS].filter(q => q[1].buy !== undefined).map(([id, q]) => [id, { n: q.n, buy: q.buy, hit: q.hit.size }])) }; } };
}
