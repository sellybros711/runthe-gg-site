/* RUN THE RAFTERS: WHO GOES WHERE.
   sim.js says what happens (who shoots, from what sort of play, and how it ends). This file only makes it look like basketball: sets, cuts,
   screens, help, box outs and the run back. It changes no result. A play is a script that is told as it happens (MOTION.Script).
   The floor: x along it from the middle, 226 to a rim; z across it, 0 in the middle, about 96 to a sideline. k: which way they attack, 1 or -1 */
(function () {
const { Man, Ball, Script, clock, room, clamp, ease } = MOTION, { RIM, RH } = COURT, CE = Math.cos(.42), ZD = 211, D = z => .5 + z / ZD, Z = d => (d - .5) * ZD, dist = (a, b) => Math.hypot(a.x - b.x, Z(a.d) - Z(b.d)), reach = (m, pose) => PPL.hand(m.kit, pose, m.f, 'a')[2] * CE;
/* what any floor with a ball on it can do */
const moves = (G, rim) => {
  const M = {
    /* the ball up off the floor and into two hands, when the bounce brings it */
    *hands(m) { if (m.has === 1) { yield [() => { const p = m.ph - Math.floor(m.ph); return p > .72 || p < .16; }, .5]; m.has = 'hold'; yield .05; } },
    *pass(a, c, o) {
      o = o || {}; const b = G.ballOf(a); if (!b) return; yield* M.hands(a); a.square = [c.x, c.d]; a.root = .42; a.play('pass'); yield .13; const L = Math.hypot(c.x - a.x, (c.d - a.d) * G.DP * 1.4), T = clamp(L / 400, .2, .68); a.square = null; b.fly(c, T, o.arc || 3 + L * .03, null, 5); c.cue = 1; const wait = Math.max(0, T - .15); yield wait; if (c.sp < 40 && !c.c && !c.j) { c.look = [a.x, a.d]; c.play('catch'); } yield [() => b.man === c, .5]; G.fx('bounce'); c.cue = 0;
    },
    /* rise and shoot. ends as it leaves his fingers */
    *jumper(m, o) { o = o || {}; const b = G.ballOf(m); yield* M.hands(m); m.stop(); m.square = rim(m); m.root = 1.5; m.heavy = 6; m.play('shot', q => { q.square = null; q.heavy = 0; q.root = 0; }); yield .24; m.leap(o.h || 11, .5); yield .11; if (o.at) o.at(); yield .02; return b; },
    /* one step and up. t: the takeoff, the landing */
    *layup(m, x, d) { const b = G.ballOf(m); yield* M.hands(m); m.heavy = 6; m.square = rim(m); m.play('layup', q => { q.square = null; q.heavy = 0; }); yield .11; m.leap(Math.max(15, G.rh - 8 - reach(m, 'layup')), .62, { x, d }); yield .22; return b; },
    *dunk(m, x, d) { const b = G.ballOf(m); yield* M.hands(m); m.heavy = 9; m.square = rim(m); m.play('dunk', q => { q.square = null; q.heavy = 0; }); yield .14; const s = .62; m.leap(Math.max(14, G.rh + 5 - reach(m, 'dunk')), s, { x, d, hang: .34 }); yield .2; yield .05; return b; }
  }; return M;
};

/* ---------- THE BIG NIGHT ---------- */
/* on: { told(b) as it is settled, done(b) when the next may begin, fx(name) } */
function night(st, O, my, th, rest, on) {
  const all = [...my, ...th], DP = O.DP, ck = clock(), rnd = PPL.rnd, env = { DP, sc: O.sc, on: (e, b, v) => { if (v > .3) on.fx('bounce'); } }, G = { DP, rh: RH, fx: on.fx, q: 0, k: 1, slow: 1, last: false, busy: false }, ball = G.ball = new Ball(0, .5, 50, env); G.ballOf = m => ball.man === m ? ball : null; ball.tr = [];
  const M = moves(G, () => [G.k * RIM, .5]), scripts = []; let main = null, freeze = 0, slow = 1, off = my, df = th, settled = true, trk = 0; const say = (g) => { const s = new Script(g); scripts.push(s); return s; }, px = x => G.k * x, at = (m, x, z, v) => m.go(px(x), D(z), v), ax = m => G.k * m.x;
  all.forEach(m => { m.zone = 4; m.gd = m.d; }); rest.forEach((m, i) => { m.K = 1; m.base = 'idle'; m.x = m.gx = m.px = m.rx = (m.us ? -140 : 84) + (i % 3) * 29; });
  /* the places they start: they bring it up, we are back */
  { const S = [[-6, 6], [34, -56], [30, 58], [78, -30], [84, 34]]; const lay = (l, s, g) => l.forEach((m, i) => { m.x = m.px = m.rx = m.gx = s * S[i][0] + g; m.d = m.pd = m.rd = m.gd = D(S[i][1]); m.an = -Math.PI / 2; m.f = 6; m.look = [-RIM, .5]; }); lay(th, 1, 34); lay(my, -1, -40); my.forEach(m => { m.f = 2; m.an = Math.PI / 2; m.look = [60, .5]; }); }
  { const pg = th.find(m => m.m.p === 'PG') || th[0]; ball.x = pg.x; ball.d = pg.d; ball.give(pg); pg.has = 1; ball.o[0] = 10; }
  const big = l => l.slice().sort((a, b) => ({ C: 5, PF: 4, SF: 3, SG: 2, PG: 1 }[b.m.p] || 0) - ({ C: 5, PF: 4, SF: 3, SG: 2, PG: 1 }[a.m.p] || 0)), hit = (s) => { if (!MOTION.calm) freeze = s; };
  const relax = m => { m.square = null; m.slide = false; m.back = false; m.heavy = 0; m.job = null; m.stick = 0; if (m.act) m.act = null; };
  /* THE DEFENDER. Between his man and the rim, nearer when his man has the ball, a step toward the ball when he does not */
  const guard = (m, h) => {
    const o = m.on; if (!o) return; const bm = ball.man, hot = bm === o || ball.fl && ball.fl.to === o, ox = ax(o), oz = Z(o.d), trans = ox < 62; let L = Math.hypot(RIM - ox, oz) || 1, g = hot ? m.tight || 27 : 33 + Math.min(26, Math.abs(ball.x - o.x) * .12); g = Math.min(g, Math.max(8, L - 16)); let tx = ox + (RIM - ox) / L * g, tz = oz - oz / L * g; if (!hot) { tx += (ax(ball) - ox) * .08; tz += (Z(ball.d) - oz) * .13; } if (trans) { tx = Math.max(tx, 96 + (m.n % 3) * 34); tz = clamp(tz * .9, -72, 72); } if (m.stick > 0) { m.stick -= h; tx = tx * .25 + ax(m) * .75; tz = tz * .25 + Z(m.d) * .75; }
    tx = clamp(tx, -230, 236); const e = m.tx == null ? 1 : .13; m.tx = (m.tx == null ? tx : m.tx) + (tx - (m.tx == null ? tx : m.tx)) * e; m.tz = (m.tz == null ? tz : m.tz) + (tz - (m.tz == null ? tz : m.tz)) * e; const far = Math.hypot(m.tx - ax(m), m.tz - Z(m.d)); at(m, m.tx, m.tz, far > 90 ? 262 : far > 34 ? 190 : hot ? 172 : 112); m.zone = 6; m.slide = m.slide ? far < 64 : far < 30 && !trans; m.look = hot || trans ? [o.x, o.d] : [(o.x + ball.x) / 2, (o.d + ball.d) / 2];
  };
  const free = m => { m.job = null; m.tx = m.tz = null; }, defend = l => l.forEach(m => { m.job = guard; m.tx = m.tz = null; });
  /* five out, or four and a man inside, on the end they attack. s: which side is the strong one */
  const SET = s => ({ top: [84, 4 * s], wing: [112, 62 * s], weak: [112, -60 * s], corner: [188, 86 * s], far: [192, -84 * s], elbow: [146, 32 * s], dunker: [196, -44 * s] });
  const runTo = (m, p, v) => { free(m); m.slide = false; m.zone = 4; at(m, p[0], p[1], v || 236); m.look = [px(RIM), .5]; m.base = 'ready'; };

  function* bring(b, pg, spots) {
    /* whoever is nearest picks it up, and gives it to the man who runs the show */
    if (!ball.man || !off.includes(ball.man)) yield* collect(off);
    let h = ball.man; for (const [m, p] of spots) if (m !== h) runTo(m, p, 205 + (m.n * 13) % 40);
    if (h && h !== pg) { pg.look = [h.x, h.d]; if (dist(h, pg) < 40) at(pg, clamp(ax(h) + 60, -190, 150), Z(pg.d) * .6, 220); yield [() => dist(h, pg) > 44, .8]; yield* M.pass(h, pg, { arc: 5 }); }
    const mine = spots.find(s => s[0] === h); if (mine && h !== pg) runTo(h, mine[1], 232);
    pg.has = 1; const top = spots.find(s => s[0] === pg)[1]; runTo(pg, top, 214); yield [() => ax(pg) > top[0] - 26, 3.4];
    yield [() => spots.every(([m]) => m.far() < 26), .7]; G.q = .3;
  }
  function* collect(l) { if (ball.man && l.includes(ball.man)) return; const m = l.slice().sort((a, b) => dist(a, ball) - dist(b, ball))[0]; relax(m); free(m); const s = say(function* () { for (;;) { if (ball.man) return; m.go(ball.x + ball.vx * .16, clamp(ball.d + ball.vd * .16, .04, .97), 225); yield .05; } }()); yield [() => ball.man || Math.hypot(m.x - ball.x, (m.d - ball.d) * DP * 1.4) < 15 && ball.h < 46, 2.2]; s.over = true; if (!ball.man) { ball.give(m); m.stop(); } }
  /* a man stands still where another's defender has to go round him */
  function* screen(m, vs, side) { const x = ax(vs), z = Z(vs.d); runTo(m, [x - 4, z + side * 25], 190); yield [() => m.far() < 10, 1]; m.look = [vs.x, vs.d]; m.act = 'screen'; m.heavy = 9; vs.stick = .85; }

  function* play(b) {
    const last = b.last, r = rnd(b.seed || 1); G.k = b.us ? 1 : -1; off = b.us ? my : th; df = b.us ? th : my; settled = false; G.q = 0; G.last = last; all.forEach(relax); off.concat(df).forEach((m, i) => m.n = i % 5);
    const sh = b.sh = off.find(q => q.m === b.m) || off[0], line = off.slice(); let dm = df[off.indexOf(sh)]; const by = b.by && df.find(q => q.m === b.by); df.forEach((m, i) => { m.on = off[i]; }); if (by && by !== dm) { dm.on = by.on; by.on = sh; dm = by; } b.dm = dm; defend(df);
    const pg = off.find(q => q !== sh && q.m.p === 'PG') || off.find(q => q !== sh && q.m.p === 'SG') || off.find(q => q !== sh), K = b.kind, s = r() < .5 ? 1 : -1, P = SET(s), others = big(off.filter(q => q !== sh && q !== pg)), c = others[0], u = others[1], w = others[2]; b.big = (K === 'drive' || K === 'break') && (b.m.I >= 76 || /PF|C/.test(b.m.p)); let done = false;
    if (K === 'break') { yield* fast(b, sh, dm, pg, others, s); done = true; }
    if (!done && K === 'three') {
      if (r() < .55) { yield* bring(b, pg, [[pg, P.top], [sh, P.wing], [c, P.dunker], [u, P.weak], [w, P.corner]]); yield .2;
        /* drive and kick: he takes it at them until his man's defender has to help, then out it goes */
        at(pg, 158, -10 * s, 215); const help = dm; free(help); help.slide = false; const hs = say(function* () { yield .16; help.look = [pg.x, pg.d]; at(help, 172, 14 * s, 175); help.slide = true; }()); at(sh, 104, 66 * s, 90); yield [() => ax(pg) > 134, 1.2]; pg.stop(); yield* steal(b, pg, sh, dm); if (b.over) return; hs.over = true; if (help) help.job = guard; }
      else { yield* bring(b, pg, [[pg, P.top], [sh, P.corner], [c, [168, 44 * s]], [u, P.weak], [w, P.far]]); yield .15;
        /* he comes up off a screen from the corner */
        const sc = say(screen(c, dm, -s)); yield .3; at(sh, 108, 60 * s, 225); yield [() => ax(sh) < 136, 1.4]; yield* steal(b, pg, sh, dm); if (b.over) return; c.act = null; runTo(c, P.dunker, 150); }
      yield [() => sh.sp < 60, .4]; yield* shot(b, sh, dm, 47);
    } else if (!done && K === 'jumper') {
      yield* bring(b, pg, [[pg, P.top], [sh, P.wing], [c, [150, 20 * s]], [u, P.weak], [w, P.far]]); yield* steal(b, pg, sh, dm); if (b.over) return; runTo(pg, [96, -34 * s], 120);
      /* a screen at the wing, two dribbles off it, and up */
      const sc = say(screen(c, dm, -s)); sh.look = [px(RIM), .5]; yield .55; sh.has = 1; yield .1; const x1 = [138, 26 * s]; at(sh, x1[0] - 22, 30 * s, 190); yield .28; at(sh, x1[0], x1[1] * .8, 190); yield [() => sh.far() < 14, 1.1]; c.act = null; c.heavy = 0; runTo(c, [186, 30 * s], 140); yield* shot(b, sh, dm, 38);
    } else if (!done) {
      if (r() < .5) { yield* bring(b, pg, [[pg, P.top], [sh, [116, 54 * s]], [c, P.dunker], [u, P.weak], [w, P.far]]); yield* steal(b, pg, sh, dm); if (b.over) return; runTo(pg, [90, -26 * s], 130);
        /* one on one from the wing: a jab, and go */
        sh.look = [px(RIM), .5]; yield .12; sh.play('jab'); yield .3; sh.has = 1; at(sh, 142, 40 * s, 150); yield .22; dm.stick = .45; at(sh, 196, 13 * s, 250); }
      else { yield* bring(b, pg, [[pg, P.top], [sh, [150, 78 * s]], [c, [130, -34 * s]], [u, P.weak], [w, P.far]]); yield .15;
        /* the back door: two steps up, his man leans, and he is gone behind him */
        at(sh, 132, 70 * s, 130); yield .4; dm.stick = .5; at(sh, 190, 26 * s, 252); yield .26; yield* steal(b, pg, sh, dm, 1); if (b.over) return; sh.has = 1; at(sh, 200, 14 * s, 250); }
      yield* rim(b, sh, dm, others, s);
    }
  }
  /* the pass that starts it, or the one that is picked off */
  function* steal(b, a, c, dm, quick) {
    if (b.how !== 'stolen') { yield* M.pass(a, c); G.q = Math.max(G.q, .55); return; } b.over = true; free(dm); dm.slide = false; const mx = ax(a) * .42 + ax(c) * .58, mz = Z(a.d) * .42 + Z(c.d) * .58; yield* M.hands(a); a.square = [c.x, c.d]; at(dm, mx, mz, 290); yield [() => dm.far() < 26, .7]; a.root = .4; a.play('pass'); yield .13; a.square = null; ball.fly(dm, clamp(dist(a, dm) / 380, .16, .5), 4, null, 5); if (dm.sp < 60) dm.play('catch'); yield [() => ball.man === dm, .7]; yield* gone(b, dm);
  }
  /* he has it, and everyone turns round */
  function* gone(b, dm) { settle(b); dm.has = 1; const o = b.sh; relax(dm); dm.slide = false; G.k = -G.k; const swap = off; off = df; df = swap; runTo(dm, [-20, Z(dm.d) * .5], 240); off.forEach((m, i) => { if (m !== dm) runTo(m, [-4 + i * 24, [-62, 58, -30, 34, 0][i]], 206); }); df.forEach((m, i) => { m.on = off[i]; m.lagT = .15 + i * .06; }); o.play('woe'); o.root = .5; yield .22; defend(df); yield b.last ? 1.5 : .95; }
  function* strip(b, sh, dm) { b.over = true; free(dm); dm.slide = false; dm.go(sh.x + px(18), sh.d, 280); yield [() => dist(dm, sh) < 34, .8]; dm.look = [sh.x, sh.d]; dm.play('steal'); yield .1; on.fx('block'); const bx = G.k; ball.free(-bx * 60 + 0, (dm.d > .5 ? -.25 : .25), 60); sh.stop(); yield .16; dm.go(ball.x + ball.vx * .2, ball.d + ball.vd * .2, 260); yield [() => Math.hypot(dm.x - ball.x, (dm.d - ball.d) * DP * 1.4) < 18, .8]; ball.give(dm); yield* gone(b, dm); }
  /* three lanes, one man back */
  function* fast(b, sh, dm, pg, others, s) {
    if (!ball.man || !off.includes(ball.man)) yield* collect(off); const h = ball.man; free(dm); defend(df.filter(m => m !== dm)); df.forEach(m => { if (m !== dm) { m.stick = .5; } }); others.concat(pg).filter(m => m !== h).forEach((m, i) => runTo(m, [[186, 70 * s], [176, -72 * s], [96, 20 * s], [60, -30 * s]][i], 236 - i * 14));
    if (h !== sh) { runTo(sh, [clamp(ax(h) + 150, -120, 120), 22 * s], 270); yield [() => ax(sh) > ax(h) + 56, .9]; yield* M.pass(h, sh, { arc: 12 }); runTo(h, [70, -14 * s], 190); } sh.has = 1; runTo(sh, [196, 13 * s], 272); G.q = .5; dm.slide = false; dm.back = false;
    if (b.how === 'stolen') { yield [() => ax(sh) > 60, 2]; yield* strip(b, sh, dm); return; }
    say(function* () { for (let i = 0; i < 40 && !settled && !dm.j; i++) { at(dm, Math.max(ax(sh) + 30, 176), Z(sh.d) * .5, 240); dm.look = [sh.x, sh.d]; dm.slide = dm.far() < 24; yield .06; } }()); yield* rim(b, sh, dm, others, s);
  }
  /* he gets to the rim, and somebody has something to say about it */
  function* rim(b, sh, dm, others, s) {
    const hb = df.filter(m => m !== dm).sort((p, q) => Math.abs(ax(p) - 196) + Math.abs(Z(p.d)) - Math.abs(ax(q) - 196) - Math.abs(Z(q.d)))[0], side = Z(sh.d) > 0 ? 1 : -1; if (b.how === 'stolen') { yield* strip(b, sh, dm); return; } if (b.how === 'blocked') { free(dm); dm.slide = false; at(dm, 210, side * 2, 262); } else if (hb && b.kind !== 'break') { free(hb); hb.slide = false; at(hb, 204, -side * 26, 150); hb.look = [sh.x, sh.d]; }
    G.q = .72; if (b.last) { G.slow = MOTION.calm ? 1 : .6; O.zoom = .09; } yield [() => ax(sh) > (b.big ? 172 : 176), 2]; const x = px(RIM - (b.big ? 14 : 19)), d = D(side * (b.big ? 1.5 : 5)); settle0(b);
    if (b.how === 'blocked') { say(function* () { yield .06; dm.heavy = 9; dm.look = [sh.x, sh.d]; dm.play('block'); yield .13; dm.leap(Math.max(20, RH + 2 - reach(dm, 'block')), .62, { x: x + px(4), d: d + (dm.d > d ? .05 : -.05) }); }()); } else if (hb) say(function* () { yield .1; if (dist(hb, sh) < 74) { hb.look = [sh.x, sh.d]; hb.play('contest'); yield .1; hb.leap(12, .46); } }());
    yield* b.big ? M.dunk(sh, x, d) : M.layup(sh, x, d); if (b.how === 'blocked') { yield [() => dm.up > 12, .3]; yield* blocked(b, sh, dm); return; }
    if (b.big && b.made) { ball.fly([px(RIM), .5, RH + 5], .07, 0, null, 0); yield .075; ball.swish(px(RIM), .5); O.net(G.k); O.rattle(G.k); O.net(G.k); O.shake = 1; on.fx('slam'); hit(.075); yield* after(b, sh); return; }
    yield* toward(b, sh, b.big ? 4 : 9, 1);
  }
  function* shot(b, sh, dm, arc) {
    if (b.how === 'stolen') { yield* strip(b, sh, dm); return; } G.q = .72; settle0(b); if (b.last) { G.slow = MOTION.calm ? 1 : .6; O.zoom = .11; }
    if (b.how === 'blocked') { free(dm); dm.slide = false; dm.go(sh.x + px(24), sh.d, 240); }
    say(function* () { yield .16; if (b.how === 'blocked') { dm.look = [sh.x, sh.d]; dm.play('block'); yield .1; dm.leap(30, .62, { x: sh.x + px(17), d: sh.d + .02 }); } else if (dist(dm, sh) < 66) { dm.look = [sh.x, sh.d]; dm.play('contest'); yield .1; dm.leap(11, .46); } }()); yield* M.jumper(sh); if (b.how === 'blocked') { yield* blocked(b, sh, dm); return; } yield* toward(b, sh, arc, 0);
  }
  /* it is in the air. The rest find a body */
  function* toward(b, sh, arc, near) {
    ball.trail = arc > 20; ball.tr.length = 0; const ang = near ? 0 : Math.atan2(Z(sh.d), RIM - ax(sh)), miss = b.how === 'miss', long = (b.seed || 0) % 2 ? 1 : -1, ex = miss ? px(RIM + Math.cos(ang) * 9 * long) : px(RIM), ed = miss ? D(Math.sin(ang) * 5 * -long) : .5, T = Math.sqrt(8 * arc / MOTION.GRAV);
    if (!near) say(function* () { yield .2; for (const m of df) if (m.on && m !== b.dm && ax(m) > 140 && !m.c && !m.j) { m.job = null; m.slide = false; m.look = [ball.x, ball.d]; m.stop(); m.act = 'box'; m.heavy = 4; } }());
    ball.lob([ex, ed, RH + 4], arc, null); yield T; ball.trail = false; if (!miss) { ball.swish(px(RIM), .5); O.net(G.k); on.fx('swish'); if (b.n === 3 || b.last) hit(.06); yield* after(b, sh); return; }
    /* off the iron: sometimes twice */
    O.rattle(G.k); on.fx('rim'); const RB = df.slice().sort((p, q) => Math.hypot(ax(p) - 192, Z(p.d)) - Math.hypot(ax(q) - 192, Z(q.d)))[0]; df.forEach(m => { if (m.act === 'box') m.act = null; m.heavy = 0; }); free(RB); RB.slide = false; const land = [clamp(ax(RB) * .5 + 96, 176, 204), clamp(Z(RB.d) * .7, -34, 34)];
    at(RB, land[0], land[1], 205); if (b.last || (b.seed || 0) % 3 === 0) { ball.lob([px(RIM - Math.cos(ang) * 8 * long), .5, RH + 4], 7, null, 8); yield Math.sqrt(56 / MOTION.GRAV); O.rattle(G.k); on.fx('rim'); }
    settle(b); const up = 15, top = reach(RB, 'jumpup') + up, t2 = Math.sqrt(8 * 26 / MOTION.GRAV); ball.lob([px(land[0]), D(land[1]), top + 2], 26, null, 6); RB.look = [ball.x, ball.d]; yield Math.max(.02, t2 - .36); RB.stop(); RB.look = [px(RIM), .5]; RB.play('board'); yield .13; RB.leap(up, .52, { x: px(land[0]), d: D(land[1]) }); yield .225; ball.give(RB); ball.k = .5; yield* after(b, sh, RB);
  }
  function* blocked(b, sh, dm) { on.fx('block'); O.bits.star(...(p => [p[0], p[1] - ball.h])(O.pj(ball.x, ball.d))); O.shake = .7; hit(.09); ball.free(-G.k * 118, (Z(sh.d) > 0 ? .34 : -.34), 96); settle(b); yield* after(b, sh, null, dm); }
  const settle0 = b => { b.aim = 1; }, settle = b => { if (settled) return; settled = true; G.q = 1; O.zoom = b.last ? O.zoom * .5 : 0; on.told(b); };
  /* what they do about it, and the start of the run back, so the next one is already under way */
  function* after(b, sh, RB, dm) {
    settle(b); const made = b.made, sc = off, dn = df; G.slow = 1; df.forEach(m => { if (m.act === 'box') m.act = null; m.heavy = 0; }); yield RB ? .3 : .12;
    if (made && !b.last) say(function* () { yield [() => !sh.c && !sh.j, 1]; sh.root = .34; sh.play(b.big ? 'flex' : 'pump'); }()); else if (dm) say(function* () { yield [() => !dm.c && !dm.j, 1]; dm.play('flex'); dm.root = .3; }()); else if (!made) say(function* () { yield [() => !sh.c && !sh.j, .8]; if (b.last) sh.play('woe'); }()); if (b.last) { yield 1.25; return; }
    /* who gets it, who runs, who gets back */
    const k0 = G.k; G.k = -k0; off = dn; df = sc; const pg = off.find(m => m.m.p === 'PG') || off[0]; const took = RB || null; off.forEach((m, i) => { m.n = i; if (m !== took && m !== dm) runTo(m, [m === pg ? -104 : [20, 60, -30, 40, 10][i], m === pg ? (Z(m.d) > 0 ? 34 : -34) : [-60, 62, -34, 36, 0][i]], m === pg ? 170 : 176 + i * 9); }); df.forEach((m, i) => { m.on = off[i]; }); say(function* () { for (const m of df.slice().sort((p, q) => ax(q) - ax(p))) { if (m === sh) continue; yield .07; if (!m.j) { relax(m); defend([m]); } } yield .55; if (df.includes(sh) && !sh.job) { relax(sh); defend([sh]); } }());
    if (!took) { yield* collect(dm ? off : off.filter(m => m !== pg)); } const h = ball.man; if (h && h !== pg && pg !== h) { yield [() => !h.c && !h.j, .6]; h.look = [pg.x, pg.d]; } yield .12;
  }
  /* ---- the clock of it all ---- */
  const tick = h => {
    if (freeze > 0) { freeze -= h; for (const m of all) { m.px = m.x; m.pd = m.d; m.pup = m.up; } ball.px = ball.x; ball.pd = ball.d; ball.ph = ball.h; return; } slow += (G.slow - slow) * .12; const q = h * slow;
    if (main) { main.step(q); if (main.over) { const b = main.b; main = null; G.busy = false; for (const s of scripts) if (!s.keep) s.over = s.over; on.done(b); } } for (let i = scripts.length - 1; i >= 0; i--) { scripts[i].step(q); if (scripts[i].over) scripts.splice(i, 1); }
    for (const m of all) if (m.job) m.job(m, q); room(all, q, DP); if (ball.man) { const m = ball.man; m.ox *= .35; m.oy *= .35; } for (const m of all) { m.gd = clamp(m.gd, .035, .97); m.step(q, DP); if (m.c && m.d > .985) m.d = .985; } ball.step(q); if (ball.trail && trk++ % 2 === 0) { ball.tr.unshift([ball.x, ball.d, ball.h]); if (ball.tr.length > 12) ball.tr.pop(); }
  }, tickRest = h => { for (const m of rest) { if (m.lagT > 0) { m.lagT -= h; if (m.lagT <= 0) m.base = m.next; } else if (m.ct > 0 && m.ct < 90 && (m.ct -= h) <= 0) m.base = 'idle'; m.look = [ball.x, 1]; m.step(h, DP); } }, ck2 = clock();
  Object.assign(G, {
    run(b) { G.q = 0; if (main) main.over = true; scripts.length = 0; b.seed = (b.seed || 0); main = new Script(play(b)); main.b = b; G.busy = true; G.slow = 1; O.zoom = 0; }, halt() { main = null; scripts.length = 0; G.busy = false; G.slow = 1; O.zoom = 0; ball.trail = false; all.forEach(m => { relax(m); m.has = ball.man === m ? 'hold' : false; m.zone = 3; m.v = 130; }); },
    /* the bench finds out one man at a time */
    bench(us, base, secs) { rest.forEach((m, i) => { m.next = m.us === us ? base : m.us === 1 - us && base === 'cheer' && secs > 9 ? 'sad' : 'idle'; m.lagT = .06 + (i % 3) * .11; m.ct = secs + (i % 3) * .15; }); },
    draw(dt, d0, o) { const a = ck.run(dt, tick), b = ck2.run(d0, tickRest); for (const m of all) m.view(a); for (const m of rest) m.view(b); ball.view(a); O.draw(d0, men, ball, { eye: o.eye != null ? o.eye : ball.x * .62 + G.k * (G.busy ? 70 : 0), red: o.red, alpha: a }); }
  }); const men = [...all, ...rest]; return G;
}

/* ---------- PRACTICE. The same floor every day, three things to do on it ---------- */
function gym(G0, P, men, S) {
  const DP = G0.DP, W = G0.W, env = { DP, sc: G0.sc, on: (e, b, v) => { if (v > .5) FXS.fx('bounce'); } }, G = { DP, rh: G0.rh, fx: n => FXS.fx(n), balls: [], t: 0 }, ck = clock(), RX = 0, RD = .062, M = moves(G, () => [0, 0]); let mode = '', scripts = [], r = PPL.rnd(P.len + (S.stretch || 0) * 7 + 3), swing = 0; G.ballOf = m => G.balls.find(b => b.man === m); men.forEach(m => { m.K = 1.2; m.zone = 4; });
  const rack = () => { const b = new Ball(-W / 2 + 30, .1, 30, env); G.balls.push(b); return b; }, say = g => scripts.push(new Script(g)), fit = () => men.filter(m => !m.hurt), wide = Math.min(W / 2 - 24, 104) / 104;
  /* it goes up and it comes down: through, or off the iron */
  function* flight(m, b, made, arc) { b.lob([made ? RX : RX + (r() < .5 ? -9 : 9), RD, G.rh + 4], arc, null); yield Math.sqrt(8 * arc / MOTION.GRAV); if (made) { b.swish(RX, RD); G0.net(); FXS.fx('swish'); yield .18; b.vd = .12; b.vx = (m.x > 0 ? 1 : -1) * 6; } else { G0.rattle(); FXS.fx('rim'); b.free((r() - .5) * 90, .34 + r() * .2, 86); } }
  const loose = b => !b.man && !b.fl && !b.net && b.h < 40, near = (m, b) => Math.hypot(m.x - b.x, (m.d - b.d) * DP) < 15;
  function* fetch(m, b) { while (!b.man && !b.dead) { m.go(clamp(b.x + b.vx * .2, -W / 2 + 16, W / 2 - 16), clamp(b.d + b.vd * .25, .075, .95), 215); if (loose(b) && near(m, b)) { b.give(m); m.stop(); return true; } yield .04; } return b.man === m; }

  /* SHOOTING LINE. Shoot, follow it, get it, pass it to the next man, and go back to your mark. A man on fire stays put and gets fed */
  const ARC = [[-96, .42], [-56, .66], [0, .78], [56, .66], [96, .42]]; let turn = 0;
  const mark = k => [ARC[k][0] * wide, ARC[k][1]], open = me => fit().filter(q => q !== me && !G.ballOf(q) && !G.balls.some(b => b.fl && b.fl.to === q) && q.ready).sort((a, b) => (b.hot ? 1 : 0) - (a.hot ? 1 : 0) || a.last - b.last)[0];
  function* shooter(m, k) { m.last = -k; const [x, d] = mark(k); for (;;) {
      m.ready = false; m.slide = false; m.square = null; m.base = 'ready'; m.go(x, d, m.hot ? 200 : 178); m.look = [0, 0]; yield [() => m.far() < 9, 2.5]; m.ready = true; m.look = [0, 0];
      while (!G.ballOf(m)) { const b = G.balls.find(q => loose(q) && !q.own); if (b && !m.hot && !fit().some(q => q !== m && !q.hot && !G.ballOf(q) && Math.hypot(q.x - b.x, q.d - b.d) < Math.hypot(m.x - b.x, m.d - b.d))) { b.own = m; m.ready = false; yield* fetch(m, b); b.own = null; break; } yield .06; }
      let b = G.ballOf(m); if (!b) continue; m.ready = false;
      if (m.far() < 40 && m.d > .3) { m.last = turn++; if (!m.hot) { m.look = [0, 0]; m.has = 1; yield .42; } else yield .1; m.go(x, d, 120); yield* M.jumper(m, { h: 11 }); const b2 = b; say(flight(m, b2, r() < (m.hot ? 1 : .72), 40 + (d - .4) * 20)); yield [() => !m.c && !m.j, .9]; if (m.hot) continue; b2.own = m; const ok = yield* fetch(m, b2); b2.own = null; if (!ok) continue; b = b2; }
      m.look = [0, .8]; let to = null; for (let i = 0; i < 30 && !(to = open(m)); i++) { if (i === 3) m.has = 1; yield .08; } if (to) yield* M.pass(m, to); else if (G.ballOf(m)) { m.has = 1; m.go(x, d, 150); yield [() => m.far() < 9, 1.6]; }
    } }

  /* SLIDES. All together, down and wide, one way and then the other. Every fourth is a slap of the floor and up to contest */
  function* slides(m, k) { const row = k < 3 ? 0 : 1, x = (row ? (k - 3.5) * 100 : (k - 1) * 82) * wide, d = row ? .76 : .44; m.slide = false; m.look = [m.x, 3]; m.base = 'idle'; m.go(x - 20 * wide, d, 170); yield [() => m.far() < 7, 2]; for (;;) { yield [() => swing > 0, 4]; const n0 = swing, side = n0 & 1 ? 1 : -1; m.look = [x, 3]; m.slide = true; m.lagged = 1; yield (Math.abs(x) * .0006); if (n0 % 4 === 0) { m.play('slap'); yield .3; m.play('block'); yield .14; m.leap(15, .5); } else m.go(x + side * 23 * wide, d, m.hot ? 128 : 104); yield [() => swing !== n0, 3]; } }

  /* SCRIMMAGE. Three on two, and the last pass is not always where you think. Whoever gets the rebound starts the next one */
  function* scrim() {
    let n = Math.floor(r() * 6), ord = fit(); const b = G.balls[0] || rack(); if (!b.man) { const c = ord.slice().sort((p, q) => Math.abs(p.x - b.x) - Math.abs(q.x - b.x))[0]; if (b.h > 20 && b.x < -W / 2 + 40) b.fly(c, .5, 14, null, 5); else yield* fetch(c, b); yield [() => b.man, 1.4]; if (!b.man) b.give(c); }
    for (;;) {
      ord = fit(); const a0 = b.man && !b.man.hurt ? b.man : null; ord.sort((p, q) => (q === a0) - (p === a0) || p.last - q.last || p.q - q.q); const [a, u, v, d1, d2] = ord, s = n % 2 ? 1 : -1, R = 92 * wide; ord.forEach(m => { m.square = null; m.act = null; m.heavy = 0; m.base = 'ready'; m.job = null; });
      if (!u) { yield .5; continue; } if (!a0) { yield* fetch(a, b); }
      a.has = 1; a.slide = false; a.go(-12 * s, .8, 168); a.look = [0, 0]; u.slide = false; u.go(74 * s * wide, .58, 180); u.look = [a.x, a.d]; if (v) { v.slide = false; v.go(-78 * s * wide, .5, 180); v.look = [a.x, a.d]; }
      const mark1 = (m, on, sag) => { if (!m) return; m.job = () => { const o = on(), L = Math.hypot(o.x, o.d * DP) || 1, g = o === b.man || b.fl && b.fl.to === o ? 34 : 48 + (sag || 0); m.go(o.x * (1 - g / L), Math.max(.1, o.d * (1 - g / L)), m.far() > 40 ? 190 : 124); m.look = [o.x, o.d]; m.zone = 6; m.slide = m.far() < 40; }; }; let hold = a; mark1(d1, () => hold); mark1(d2, () => hold === u ? v || a : u, 10);
      yield [() => a.far() < 12, 1.8]; yield .22; const kind = n++ % 3, big = u.m.I > 74 || /C|PF/.test(u.m.p);
      const finish = function* (m, dk) { m.has = 1; if (m.d > .36) { const x = m.x > 0 ? 30 : -30; m.go(x, .26, 205); yield [() => m.d < .33, 1.3]; } if (d2 && !d2.j) { d2.job = null; d2.look = [m.x, m.d]; d2.play('contest'); d2.leap(12, .46); } const x = m.x > 0 ? 14 : -14, ball = yield* dk ? M.dunk(m, x * .5, RD + .055) : M.layup(m, x, RD + .07); if (!ball) return; if (dk) { ball.fly([RX, RD, G.rh + 5], .07, 0, null, 0); yield .075; ball.swish(RX, RD); G0.net(); G0.rattle(); G0.net(); G0.shake = .7; FXS.fx('slam'); } else { ball.lob([RX, RD, G.rh + 4], 8, null); yield Math.sqrt(64 / MOTION.GRAV); ball.swish(RX, RD); G0.net(); FXS.fx('swish'); } ball.nd = RD; m.last = ++turn; };
      if (kind === 0) { yield* M.pass(a, u); hold = u; u.look = [0, 0]; yield .1; u.play('jab'); yield .26; yield* finish(u, big); }
      else if (kind === 1 && v) { yield* M.pass(a, u); hold = u; u.has = 1; u.go(34 * s, .42, 190); v.go(-86 * s * wide, .56, 90); yield .42; yield* M.pass(u, v); hold = v; v.look = [0, 0]; yield .06; if (d2) { d2.look = [v.x, v.d]; } yield* M.jumper(v); say(flight(v, b, r() < .75, 42)); v.last = ++turn; yield .85; }
      else { yield* M.pass(a, u); hold = u; a.go(-26 * s, .3, 215); u.look = [a.x, a.d]; yield .34; yield* M.pass(u, a, { arc: 6 }); hold = a; yield* finish(a, a.m.I > 78); }
      [d1, d2].forEach(m => { if (m) { m.job = null; m.slide = false; m.act = null; } }); if (v && !v.c) { v.play('hop'); } yield .12; const g = ord.filter(m => !m.hurt && !m.j).sort((p, q) => Math.hypot(p.x - b.x, (p.d - b.d) * DP) - Math.hypot(q.x - b.x, (q.d - b.d) * DP)), c = g[0] || ord[0]; if (!b.man) yield* fetch(c, b); yield .1;
    } }

  const start = m => { scripts.forEach(s => s.over = true); scripts = []; mode = m; const keep = m === 'L' ? 4 : m === 'G' ? 1 : 0; men.forEach(q => { q.job = null; q.square = null; q.slide = false; q.act = null; q.heavy = 0; q.zone = 4; q.last = q.last || 0; q.ready = false; q.own = null; if (q.c) q.c.then = null; if (!q.j) q.root = 0; });
    /* balls nobody needs are rolled away to the side they are nearest */
    G.balls.forEach((b, i) => { b.own = null; if (i >= keep && !b.dead) { b.dead = true; b.free((b.x > 0 ? 1 : -1) * 170, .1, 20); } }); G.balls = [...G.balls.filter(b => !b.dead), ...G.balls.filter(b => b.dead)]; const L = fit();
    if (m === 'L') { men.forEach((q, k) => { if (!q.hurt) say(shooter(q, k)); }); say(function* () { for (let i = G.balls.filter(b => !b.dead).length; i < 4; i++) { const b = rack(); yield .1; let to = null; for (let j = 0; j < 40 && !(to = open(null)); j++) yield .08; if (to) b.fly(to, .55, 26, null, 5); else b.free(60, .3, 40); yield .22; } }()); }
    if (m === 'S') { swing = 0; men.forEach((q, k) => { if (!q.hurt) say(slides(q, k)); }); say(function* () { yield .9; for (;;) { swing++; yield swing % 4 === 0 ? .95 : .62; } }()); } if (m === 'G') say(scrim());
    if (m === 'rest') men.forEach((q, i) => { if (!q.hurt) { q.base = 'sad'; q.look = [q.x, 3]; q.stop(); } });
    if (m === 'done') men.forEach((q, k) => { q.hurt = 0; q.go([0, -46, 46, -88, 88][k] * wide, [.62, .5, .5, .68, .68][k], 150); q.look = [q.x, 3]; q.base = k === 0 ? 'cheer' : k % 2 ? 'clap' : 'hips'; }); };
  let sig = ''; const tick = h => { G.t += h; const want = P.done ? 'done' : P.rest ? 'rest' : P.drill, s = want + men.map(m => P.done ? 0 : m.hurt ? 1 : 0).join(''); if (s !== sig) { sig = s; start(want); for (const m of men) if (m.hurt && want !== 'done') { m.act = null; m.go(W / 2 - 18, .3, 60); m.look = [0, 3]; m.base = 'hurt'; } }
    for (let i = scripts.length - 1; i >= 0; i--) { const q = scripts[i]; q.step(h); if (q.over) { const j = scripts.indexOf(q); if (j >= 0) scripts.splice(j, 1); } } for (const m of men) if (m.job) m.job(); room(men, h, DP); for (const m of men) { m.gx = clamp(m.gx, -W / 2 + 14, W / 2 - 14); m.step(h, DP); if (m.bump > 0) { m.bump = 0; if (!m.j && !m.c) m.leap(5, .22); } } for (const b of G.balls) b.step(h); if (G.balls.some(b => b.dead && Math.abs(b.x) > W / 2 + 30)) G.balls = G.balls.filter(b => !(b.dead && Math.abs(b.x) > W / 2 + 30)); };
  G.draw = (dt, co, extra) => { const a = ck.run(dt, tick); for (const m of men) m.view(a); for (const b of G.balls) b.view(a); co.rx = co.x; co.rd = co.d; co.rup = 0; G0.draw(dt, L5, G.balls, extra); }; const L5 = [...men]; G.add = m => L5.push(m); return G;
}
window.PLAYS = { night, gym };
})();
