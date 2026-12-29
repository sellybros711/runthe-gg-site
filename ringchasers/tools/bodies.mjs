/* DOES EVERYBODY HAVE A SPOT OF HIS OWN? node tools/bodies.mjs <url> [nights] [year] [-v]
   Steps the scripted night (every shot, set and whistle) and then real ones, and reads where every man on the floor stands, on every frame:
     touch    pairs of players whose bodies touch (floor ovals 22 by 9 art pixels, and neither is over the other's head), as pair-frames, and the share of frames with any
     share    the same with their middles inside 60% of that: two men on one spot
     lane     how often three or more defenders stand in the lane while the ball is held in a half court
     paint    share, inside 12 feet of the rim that is attacked
     official an official on a player, on another official, or with a pass going through him (the ball within 12 of him over the floor and below his head). The man he hands the ball to is left out
     tag      frames where an official stands in front of the man the name is over
   It reads the actors and not the picture, so an old build can be asked too. Fails past the limits at the bottom */
import { open, SCENE } from './clock.mjs'; import { NIGHT } from './jitter.mjs';
const [,, url, N = '3', year = '1995', v] = process.argv, T = { frames: 0, touch: 0, any: 0, share: 0, shareF: 0, paint: 0, worst: 0, ref: 0, refs: 0, lane: 0, tag: 0, passes: 0, set: 0, crowd: 0 }, W = {}; let errs = [];
for (let k = 0; k <= +N; k++) {
  const o = await open(url, { seed: 1984 + k }), p = o.p; await p.evaluate(SCENE.base.replace("'m1',0,1984", `'bo${k}',${k % 3},${year}`)); await p.evaluate(SCENE.toNight); if (!k) await p.evaluate(SCENE.script(NIGHT)); await p.evaluate(SCENE.night);
  const r = await p.evaluate(async () => {
    const o = { frames: 0, touch: 0, any: 0, share: 0, shareF: 0, paint: 0, worst: 0, ref: 0, refs: 0, lane: 0, tag: 0, passes: 0, set: 0, crowd: 0 }, w = {}, C = COURT; let ask = 0, was = null;
    for (let i = 0; i < 40000; i++) { await __tick(1); const q = document.querySelector('.page:last-child [data-w="0"]'); if (q && ++ask > 90) { ask = 0; q.click(); } if (document.querySelector('.page:last-child [data-next]')) break;
      const G = UI.CT.N2, O = UI.CT.O, B = UI.B.beats[UI.B.beats.length - 1]; if (G.stage === 'huddle') continue; const on = G.everyone.filter(m => !m.sat && !m.coach).map(m => { const [x, y] = O.pj(m.x, m.d); return { m, x, y }; }).filter(q => Math.abs(C.Z(q.m.d)) < C.WIDE - 2 || q.m.ref); o.frames++; let any = 0, sh = 0; const ball = G.ball;
      for (let a = 0; a < on.length; a++) for (let b = a + 1; b < on.length; b++) { const A = on[a], D = on[b], q = Math.hypot((A.x - D.x) / 22, (A.y - D.y) / 9); if (q >= 1 || Math.abs((A.m.up || 0) - (D.m.up || 0)) > 30 || A.m.with_ === D.m || D.m.with_ === A.m && (A.m.ref || D.m.ref)) continue; if (A.m.ref && D.m.ref) { if (q < .6) o.refs++; continue; } if (A.m.ref || D.m.ref) { if (q < .6) { o.ref++; const n = 'ref ' + (B ? B.set + ' ' + B.how : '') + (A.m.busy || D.m.busy ? ' busy' : ''); w[n] = (w[n] || 0) + 1; } continue; }
        any = 1; o.touch++; if (q < .6) { sh = 1; o.share++; o.worst = Math.max(o.worst, 1 - q); const X = (A.m.x + D.m.x) / 2; if (Math.hypot(Math.abs(X) - C.RIM, C.Z((A.m.d + D.m.d) / 2)) < 12 * C.FT) o.paint++; const n = (B ? B.set + ' ' + (B.shot || '') + ' ' + B.how : '') + ' ' + [A.m.p.replace(/~.*|\d/g, ''), D.m.p.replace(/~.*|\d/g, '')].sort().join('+'); w[n] = (w[n] || 0) + 1; } }
      if (B && !G.stage && !G.men && ball.man && ball.man.who) { const k = ball.man.x > 0 ? 1 : -1, five = on.filter(q => q.m.who && q.m.team === (ball.man.team ? 0 : 1)); if (ball.man.x * k > 40 && on.filter(q => q.m.who).every(q => q.m.x * k > 30)) { o.set++; if (five.filter(q => q.m.x * k > C.HALF - 19 * C.FT && Math.abs(C.Z(q.m.d)) < 8 * C.FT).length > 2) o.crowd++; } }
      if (any) o.any++; if (sh) o.shareF++;
      const f = ball.fl, thru = f && f.to && f.to.who && f.x != null; if (thru && was !== f) { o.passes++; was = f; f.hit = 0; } if (thru) for (const { m } of on) if (m.ref && !f.hit && m.with_ !== f.to && ball.h < 60 && f.t > .06 && Math.hypot(m.x - ball.x, C.Z(m.d) - C.Z(ball.d)) < 12) { f.hit = 1; o.lane++; w['LANE ' + (B && B.set + B.how) + ' role ' + m.role + (m.busy ? ' busy ' : ' ') + Math.round(m.x) + ',' + Math.round(C.Z(m.d)) + ' to ' + Math.round(f.to.x) + ',' + Math.round(C.Z(f.to.d)) + ' from ' + Math.round(f.x) + ',' + Math.round(C.Z(f.d))] = 1; }
      const h = ball.man; if (h && h.who && NIGHT.TAGAT.m === h && NIGHT.TAGAT.a > .5) { const [hx, hy] = O.pj(h.x, h.d); for (const q of on) if (q.m.ref && q.m.with_ !== h && q.y > hy && q.y - hy < 52 && Math.abs(q.x - hx) < 13) o.tag++; } }
    return { o, w }; });
  for (const q in T) T[q] = q === 'worst' ? Math.max(T[q], r.o[q]) : T[q] + r.o[q]; for (const q in r.w) W[q] = (W[q] || 0) + r.w[q]; errs.push(...o.errs); await o.b.close();
}
const pc = x => (x / T.frames * 100).toFixed(2) + '%'; console.log(`${T.frames} frames, on the floor or in the air\nplayers touching: ${T.touch} pair-frames, ${pc(T.any)} of frames\ntwo on one spot: ${T.share} pair-frames, ${pc(T.shareF)} of frames, ${T.paint} of them by the rim, worst ${T.worst.toFixed(2)}\nthree or more defenders in the lane: ${(T.crowd / T.set * 100).toFixed(1)}% of a set half court\nofficials: on a player ${T.ref} frames, on each other ${T.refs}, in the way of ${T.lane} of ${T.passes} passes, in front of the man with the name ${pc(T.tag)}`);
if (v) console.log(Object.entries(W).sort((a, b) => b[1] - a[1]).slice(0, 40).map(q => q[1] + '  ' + q[0]).join('\n')); if (errs.length) console.log(errs[0]);
const bad = errs.length || T.shareF / T.frames > .01 || T.ref / T.frames > .002 || T.lane / T.passes > .01 || T.tag / T.frames > .01; console.log(bad ? 'TOO CLOSE' : 'all clear'); process.exit(bad ? 1 : 0);
