/* RING CHASERS: THE MOB. What a team does to the man who won it for them at the very end.
   He runs, they catch him, they get under him and up he goes, over their heads. The bench is out on the floor, the coach is in it, the building is on its feet. The other five walk off.
   Built from actors and scripts like everything else on the floor (motion.js), and nothing here changes a result. night.js hands it E: its own ways to tell somebody what to do.
     lift(E, team, hero, o)   o.full: thrown in the air twice and carried off, the first time you see it. After that it is shorter. o.quiet: it was done to you, so they jump around him and nobody is lifted
                              o.land: called when the big part has been seen. Until then there is no key to leave with
     off(E, team)             the ones it was done to */
(() => {
const { ease, clamp, GRAV } = MOTION, UP = 45;   /* how far off the floor he lies: a man's reach over his head, less the way from his back to the floor in his own picture */
/* he lies across them, flat, his side to us: two in front and two behind, under his shoulders and under his legs. Then the ring, open in front and behind him, so he is seen against the stands */
const UNDER = [[-15, 8], [13, 8], [-17, -9], [16, -9]], RING = [[-46, 2], [46, 2], [-72, 18], [72, 18], [-60, -24], [60, -24], [-88, -6], [88, -6], [-104, 26], [104, 26], [-34, -40]];
const glad = (m, h) => { m.look = [h.x, h.d]; m.square = null; };

function lift(E, T, h, o) {
  const { say, relax, free, stand, D, benchers, sign, fx, O, G } = E, calm = MOTION.calm, bench = benchers(T).filter(m => m !== h && !m.who.m.hurt); if (h.sat) stand(h); if (E.ball.man) E.ball.free(0, 0, 40);
  const five = T.floor.filter(m => m !== h).slice(0, 4).sort((a, b) => b.who.h - a.who.h), far = Math.sign(h.x) || 1, X = clamp(h.x - far * 118, -110, 110), Z = clamp(E.zz(h) * .4, -18, 34), under = five.map((m, i) => ({ m, x: UNDER[i][0], z: UNDER[i][1] })); let cx = X, up = 0, landed = false;
  /* nobody crosses the floor to the far side of him: the ones who come from the left stand on the left */
  { const l = under.map(u => u.m).sort((a, b) => a.x - b.x), s = [UNDER[0], UNDER[2], UNDER[3], UNDER[1]]; l.forEach((m, i) => { const u = under.find(u => u.m === m); [u.x, u.z] = s[i]; }); }
  for (const m of [h, ...five]) { relax(m); free(m); m.has = false; m.zone = 3; m.heavy = 0; m.back = false; m.with_ = null; m.base = 'cheer'; m.look = null; }
  const land = () => { if (!landed) { landed = true; if (o.land) o.land(); } }, ring = RING.map(([x, z]) => ({ x, z })), roar = (s, big) => { if (!o.quiet) { O.cheer = Math.max(O.cheer, s); O.wave(O.pj(cx, .5)[0], big ? 1 : 0); } };
  G.focus = o.quiet ? null : h; h.up_ = 0; if (!o.quiet) { /* drawn before they are wanted */ const n = [0, 1, 2, 3, 4, 5, 6, 7].map(i => 'lift' + i), z = PPL.fineOf(E.fine); PPL.warm([[five.map(m => m.kit), ['hoistA', 'hoistM', 'hoist', ...n], [4], true], [[h.kit], ['rideB', 'rideA', 'rideC'], [far > 0 ? 2 : 6], true], [[h.kit], ['pump', 'pumpA'], [4], true]], null, null, z); }
  /* the bench empties */
  bench.forEach((m, k) => { const q = ring[k % ring.length]; say(function* () { yield .3 + k * .11; stand(m); m.rt = m.re = 0; m.base = 'cheer'; m.look = null; m.go(X + q.x, D(Z + q.z), 226 - k * 5); yield [() => m.far() < 6, 3.4]; glad(m, h); }()); });
  /* the coach gets there last, and he is not standing with his arms folded */
  say(function* () { yield .5; sign(T.side > 0 ? 1 : 0, 'pump', .8); yield .7; const c = T.coach; T.huddled = 1; c.cw = 0; c.ct = 0; c.act = null; c.base = 'clap'; c.go(X + (X > 0 ? -1 : 1) * 104, D(-60), 88); }());
  say(function* () {
    /* he is gone before they can catch him */
    h.act = null; h.look = null; h.go(X, D(Z), 176); yield .12; five.forEach((m, i) => { const u = under.find(u => u.m === m); m.go(X + u.x * 1.9, D(Z + u.z * 2.2), 262 - i * 6); }); roar(3, 1); yield [() => h.far() < 10, 1.7]; h.look = [h.x, 3]; h.play('pump'); if (o.full) yield .35;
    yield [() => five.filter(m => m.far() < 12).length > 2, 1.4]; five.forEach(m => glad(m, h)); fx('cheer'); yield o.full ? .55 : .3;
    if (o.quiet) { yield 1.6; land(); return; }
    /* down, hold of him, and up */
    for (const m of [h, ...five]) { m.mob = 1; m.ox = m.oy = m.ax = m.ay = m.ex = m.ey = 0; m.wall = null; }
    for (const u of under) { u.m.base = 'hoistA'; u.m.act = null; u.m.up = 0; u.m.hopping = 0; u.m.look = [u.m.x, 3]; u.m.go(X + u.x, D(Z + u.z), 120); } h.c = null; h.hopping = 0; h.base = 'idle'; h.go(X, D(Z), 60); yield [() => under.every(u => u.m.far() < 5), .7]; yield .16;
    let t = 0, from = 0, to = 0, T_ = 1, v = 0, fly = false, t_ = 0; const bob = q => calm || up < UP - 3 ? 0 : 1.6 * Math.sin(q * 6.4); /* he is never still up there */ h.job = (m, s) => { t += s; if (fly) { up += v * s; v -= GRAV * s; if (up <= to && v < 0) { fly = false; from = up; to = UP - 6; t = 0; T_ = .12; } } else up = from + (to - from) * ease(Math.min(1, t / T_)); let x = 0, d = 0; for (const u of under) { x += u.m.x - u.x; d += u.m.d - (D(Z + u.z) - D(Z)); } m.x = m.gx = x / 4; m.d = m.gd = d / 4; m.vx = m.vy = 0; m.up = up + (fly ? 0 : bob(t_ += s)); if (m.base.startsWith('ride')) m.look = [m.x + far * 200, m.d]; cx = m.x; };
    const go = (a, s) => { from = up; to = a; t = 0; T_ = s; }, all = p => under.forEach(u => { u.m.base = p; });
    h.look = [h.x + far * 200, h.d]; h.base = 'rideB'; all('hoistM'); go(UP * .55, .24); yield .22; all('hoist'); go(UP, .3); yield .3; h.base = 'rideA'; O.zoom = calm ? 0 : .3; roar(9, 1); fx('cheer'); yield .8; h.base = 'rideB'; yield .5;
    if (o.full && !calm) for (let i = 0; i < 2; i++) { /* one, two, and he flies */ all('hoistM'); go(UP - 11, .2); yield .24; all('hoist'); fly = true; to = UP - 3; v = i ? 172 : 150; h.base = 'rideC'; if (i) fx('cheer'); roar(8, 1); yield [() => !fly, 1.2]; all('hoistM'); yield .14; all('hoist'); go(UP, .2); h.base = i ? 'rideA' : 'rideB'; yield .34; }
    land();
    /* and away with him, a little way, toward his own bench */
    under.forEach(u => { u.m.lifts = 1; }); const dx = clamp(T.side * 60 - X, -46, 46); under.forEach(u => { u.m.zone = 1; u.m.go(X + dx + u.x, D(Z + u.z), 24); }); bench.forEach((m, k) => { const q = ring[k % ring.length]; m.zone = 1; m.go(X + dx + q.x, D(Z + q.z), 25); });
    for (let k = 0; ; k++) { h.base = k % 3 === 2 ? 'rideB' : 'rideA'; yield 1.1; if (k % 3 === 1 && O.cheer < 2) roar(4, 1); }
  }());
}

function off(E, T) {
  const { say, relax, free, benchers, D, zz, C, sign } = E; T.huddled = 0; T.floor.forEach((m, k) => { relax(m); free(m); m.has = false; m.stop(); m.base = 'sad'; m.look = [m.x, 3]; say(function* () { yield .1 + k * .07; m.play([['woe', .16, .5 + k * .1], ['sad', .3, 0]]); m.root = .55; yield .7 + k * .12; m.zone = 5; /* round the crowd in the middle, and out by the end of the floor */ const e = Math.sign(m.x || 1); m.go(e * (218 + k * 9), D(zz(m) * .7 - 20), 74); yield [() => m.far() < 14, 4]; m.go(e * (236 + (k % 3) * 9), D(-96 + k * 16), 50); yield [() => m.far() < 8, 7]; m.look = [m.x, 3]; }()); });
  C.men.forEach((m, k) => { m.job = null; say(function* () { yield .5; C.leave(m); m.go((k & 1 ? 1 : -1) * 222, D(70 + k * 12), 90); }()); });
  benchers(T).forEach((m, k) => { m.rt = .3 + k * .1; m.rp = 'slump'; m.rs = 99; }); sign(T.side > 0 ? 1 : 0, 'arms', 99);
}
window.MOB = { lift, off };
})();
