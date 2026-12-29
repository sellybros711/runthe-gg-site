/* RUN THE RAFTERS: THE OFFICIALS. Two or three of them, by the year (KITS.crew), and they work the game you watch.
   They change nothing. game.js says there was a foul and night.js tells it: this file is who blew the whistle, where he stood, what he showed with his arms, and whose hands the ball goes through.
   WHERE THEY STAND. lead: under the baseline of the end being attacked. trail: behind the play. slot, when there are three: out on the far sideline, level with the line. When the ball goes the other way the
   trail is the new lead and the lead is the new trail, so nobody ever has to cross. They give way to everybody: a player never gives way to them.
   An official somebody has a job for (busy) is moved by the script in night.js that asked for him, and goes back to his place when it is done. */
(function () {
const { Man, clamp } = MOTION, { HALF, WIDE, RIM, D, Z } = COURT, L_ = Math.hypot;
/* what a call looks like: [pose, seconds to get there, seconds to hold it]. > is the way the ball goes next, turned into a left or a right arm when it is shown */
const SHOW = {
  foul: [['refUp', .1, .5]], reach: [['refUp', .1, .42], ['>', .14, .5]], block: [['refUp', .1, .38], ['refBlock', .14, .5]], charge: [['refUp', .1, .34], ['refCharge', .14, .5], ['>', .14, .5]], and1: [['refUp', .1, .34], ['refCntA', .08, .04], ['refCntB', .11, .3]],
  out: [['refOpen', .1, .34], ['>', .14, .5]], three: [['refThree', .12, .62]], good3: [['refGood', .1, .62]], tee: [['refTee', .12, .9]], held: [['refHeld', .12, .8]], ft1: [['refOne', .12, .34]], ft2: [['refTwo', .12, .42]], ft3: [['refThr', .12, .42]]
};
function crew(o) {
  const { G, ball, DP, K, year, kit, seed, players } = o, ax = m => G.k * m.x, zz = m => Z(m.d), rnd = PPL.rnd(seed + 41);
  const men = Array.from({ length: kit.size }, (_, i) => { const l = PPL.madeUp(seed * 5 + i * 17 + 3, 'PG'), m = new Man({ p: 'SG', no: null, ...kit, look: { ...l, num: null, h: 71 + Math.floor(rnd() * 4), w: 178 + Math.floor(rnd() * 24), hair: ['short', 'bald', 'buzz', 'receding', 'curly', 'short', 'afro'][Math.floor(rnd() * 7)], gear: rnd() < .2 ? ['glasses'] : [] } }, 0, .5); m.K = K; m.heavy = .04; m.ref = 1; m.us = 2; m.zone = 12; m.role = i; return m; });
  let k0 = 0, side = 1, off = false; const LEAD = 0, TRAIL = 1, SLOT = 2, C = { men, SHOW };
  /* each one's place now, in the frame of the end that is attacked */
  const place = m => {
    const bx = ax(ball), bz = zz(ball); if (off) return [(m.role - 1) * 30, -WIDE + 7]; if (Math.abs(bz) > 34) side = bz > 0 ? 1 : -1;
    if (m.role === LEAD) { const x = HALF + 14, z = Math.abs(clamp(bz * .55, -80, 80)); return [x, side * Math.max(58, z)]; }
    if (m.role === TRAIL) { /* it is being thrown in from under the basket he has just worked: he leaves by the side he is on, and does not cross in front of it */ if (bx < -190) return [-HALF + 20, (zz(m) >= 0 ? 1 : -1) * 122]; return [clamp(bx - 62, -HALF + 20, 34), men.length > 2 ? 122 : side * -88]; } return [clamp(bx + 70, -120, 146), -WIDE + 4];
  };
  C.step = h => {
    if (k0 !== G.k) { if (k0) for (const m of men) if (m.role < SLOT) m.role = 1 - m.role; k0 = G.k; }
    for (const m of men) { m.ox = m.oy = m.ax = m.ay = 0; if (m.busy) { dodge(m, m.far() > 26 ? 1 : .35); continue; } let [x, z] = place(m), far = L_(x - ax(m), z - zz(m)); /* a long way to go is run along the sideline, out of everybody's road */
      if (Math.abs(x - ax(m)) > 74 && !off) { const e = zz(m) >= 0 ? 1 : -1; z = e * Math.max(Math.abs(zz(m)), e > 0 ? 147 : 143); x = ax(m) + clamp(x - ax(m), -130, 130); }
      for (const p of players()) { const dx = x - ax(p), dz = z - zz(p), d = L_(dx, dz); if (d < 40) { const w = (40 - d) / (d || 1); x += dx * w; z += (d < 1 ? 1 : dz) * w; } }
      if (m.tx == null) { m.tx = x; m.tz = z; } const e = Math.min(1, h * 5); m.tx += (x - m.tx) * e; m.tz += (z - m.tz) * e; far = L_(m.tx - ax(m), m.tz - zz(m)); m.go(G.k * m.tx, D(clamp(m.tz, -WIDE - 6, WIDE + 12)), far > 90 ? 248 : far > 44 ? 172 : 84); m.look = [ball.x, ball.d]; if (!m.act || !m.c) m.base = 'idle'; dodge(m, 1); }
  };
  /* he sees a man coming, or a pass, and gets out of the way of it */
  const dodge = (m, w) => {
    for (const p of players().concat(men)) { if (p === m || p === m.with_) continue; let best = null; for (const t of [0, .2, .42]) { const px = m.x + m.vx * t - p.x - p.vx * t, py = (m.d - p.d) * DP * 2.1 + (m.vy - p.vy) * 1.2 * t, d = L_(px, py) || 1, R = p.ref ? 34 : 44; if (d < R && (!best || (R - d) * (1 - t) > best[2])) best = [px / d, py / d, (R - d) * (1 - t)]; } if (best) { m.ox += best[0] * best[2] * 9 * w; m.oy += best[1] * best[2] * 7.5 * w; } }
    const f = ball.fl; if (f && f.to !== m && f.to instanceof Man) { const vx = f.to.x - f.x, vz = Z(f.to.d) - Z(f.d), l = L_(vx, vz) || 1, t = clamp(((m.x - f.x) * vx + (zz(m) - Z(f.d)) * vz) / l / l, 0, 1), px = m.x - f.x - vx * t, pz = zz(m) - Z(f.d) - vz * t, d = L_(px, pz) || 1; if (d < 30) { m.ox += px / d * (30 - d) * 8 * w; m.oy += pz / d * (30 - d) * 8 * w; } }
    const l = L_(m.ox, m.oy); if (l > 185) { m.ox *= 185 / l; m.oy *= 185 / l; }
  };
  /* the one nearest a place (x, z on the floor itself) who has nothing else to do. not: anybody but him */
  C.near = (x, z, not) => men.slice().sort((a, b) => (a.busy ? 900 : 0) + (a === not ? 2000 : 0) + L_(a.x - x, zz(a) - z) - (b.busy ? 900 : 0) - (b === not ? 2000 : 0) - L_(b.x - x, zz(b) - z))[0];
  C.lead = () => men.find(m => m.role === LEAD); C.holder = () => ball.man && ball.man.ref ? ball.man : null;
  C.take = m => { m.busy = 1; m.tx = null; m.slide = false; m.zone = 4; return m; }; C.leave = m => { m.busy = 0; m.tx = null; m.act = null; m.zone = 12; m.with_ = null; m.base = 'idle'; };
  /* he shows it. to: which way the ball goes next, on the floor itself, 1 or -1 */
  C.show = (m, what, to) => { if (!m || m.c && m.showing === what) return 0; const L = SHOW[what].map(([p, a, b]) => [p === '>' ? to > 0 ? 'refPtL' : 'refPtR' : p, a, b]), secs = L.reduce((q, l) => q + l[1] + l[2], 0); m.stop(); m.root = secs; m.square = [m.x, 3]; m.showing = what; m.last = what; L.push(['idle', .16, 0]); m.play(L, q => { q.square = null; q.showing = null; }); C.shown = [what, m]; return secs; };
  /* what is called, from what night.js says is happening */
  C.on = (n, b, x) => {
    const at = m => C.near(m.x, zz(m)), who = () => at(ball); if (n === 'foul') C.show(C.caller = who(), b.fl.kind === 'and1' ? 'and1' : b.fl.kind === 'shot' ? 'foul' : (b.seed || 0) % 2 ? 'block' : 'reach', G.k); else if (n === 'chase') C.show(C.caller = who(), b.ft ? 'foul' : 'reach', G.k);
    else if (n === 'charge') C.show(C.caller = who(), 'charge', -G.k); else if (n === 'lost') C.show(C.caller = who(), 'out', -G.k); else if (n === 'timeout') C.show(who(), 'tee'); else if (n === 'held') C.show(C.caller = who(), 'held');
    else if (n === 'up' && b.val === 3) { const m = C.at3 = at(x); if (!m.busy) C.show(m, 'three'); } else if (n === 'made' && b.val === 3 && !b.fl) { const m = C.at3 || who(); if (!m.busy) { m.c = null; C.show(m, 'good3'); } }
  };
  C.end = () => { off = true; men.forEach(C.leave); }; C.back = () => { off = false; }; C.set = (m, x, z) => { m.x = m.px = m.rx = m.gx = x; m.d = m.pd = m.rd = m.gd = D(z); m.tx = null; };
  /* where they are when the page opens */
  C.start = () => { k0 = G.k; men.forEach(m => { const p = place(m); C.set(m, G.k * p[0], p[1]); m.look = [0, .5]; }); };
  return C;
}
window.REFS = { crew, SHOW };
})();
