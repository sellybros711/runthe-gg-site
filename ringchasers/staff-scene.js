/* RING CHASERS: WHAT HAPPENS TO YOUR STAFF IS ACTED OUT, never told in words alone (the owner's ask). On the gym floor, with the men of motion.js and the real floor of court.js.
     STAFFSHOW.play(kind, data)   a promise that is kept when he leaves. kind: 'level' (he got better: o from STAFF.train), 'hire' (one walks out, one walks in), 'fire' (one walks out). One sheet, and nothing is decided in it: it is all in the save before the first step
     STAFFSHOW.steps(job, w, o)   the five levels as five bars, and every one is as high as what he does there (STAFF.does). Gold: he has it. Striped: the next one. The rest say what they cost
     STAFFSHOW.stand(el, kit)     him, alone on the floor, for a sheet that asks about him
     STAFFSHOW.pair(el, inn, out) who would come on the left, who would go on the right. Either can be nobody */
(function () {
const U = UI, C = COURT, K = PARTS, F = STAFF, { X, open, shut, on } = U, { Script, clock } = MOTION, calm = () => MOTION.calm;
/* what the number of a job is: what it is of, and which way it goes */
const OF = { head: 'Favorite ways', teacher: 'Kids grow', trainer: 'Injury risk', scouts: 'Draft guesses' }, WAY = { head: 'further', teacher: 'faster', trainer: 'less', scouts: 'closer' };
const main = (j, w) => F.does(j, w).main, film = n => U.ROLE.price(n, 1);
/* ---------- THE FIVE BARS. o: { from: the level he had, when one is filling now; was: [name, number] a line across it, for the man he would take the place of; plain: no prices } ---------- */
function steps(j, w, o = {}) {
  const n = o.from || F.level(w), high = Math.max(main(j, F.best(w)), o.was ? o.was[1] : 0) * 1.06, h = v => Math.round(v / high * 1000) / 10;
  return `<div class="st5" role="img" aria-label="Level ${F.level(w)} of ${F.TOP}. ${main(j, w)}% ${WAY[j]}, can reach ${main(j, F.best(w))}%">${o.was ? `<hr style="bottom:calc(22px + (100% - 44px) * ${h(o.was[1]) / 100})"><em class="stw" style="bottom:calc(22px + (100% - 44px) * ${h(o.was[1]) / 100})">${o.was[0]} ${o.was[1]}%</em>` : ''}${Array.from({ length: F.TOP }, (_, i) => { const l = i + 1, v = main(j, F.as(w, l)); return `<span class="${l <= n ? 'on' : l === n + 1 && (!o.plain || o.from) ? 'nx' : ''}" data-l="${l}"><b>${v}%</b><i><u style="height:${h(v)}%"></u></i><small>${l <= n || o.plain ? l : film(F.COST[l])}</small></span>`; }).join('')}</div>`;
}
/* ---------- THE FLOOR ---------- */
function floor(el) {
  const S = U.S, st = C.stage(el, 1.5), G = C.gym(st, S), ck = clock(), men = [], scripts = [], marks = []; let t = 0;
  const q = { st, G, men, W: st.W, man(kit, x, d) { const m = new C.Man(kit, x, d); m.K = 1.2; m.zone = 3; m.look = [x, 3]; men.push(m); return m; }, say: g => scripts.push(new Script(g)), mark: (m, k) => marks.push({ m, k, t: 0, x: (marks.length % 3 - 1) * 9 }) };
  /* a small cross that goes up from what the trainer works on */
  const cross = g => { for (const a of marks) { const u = a.t / .9, x = Math.round(a.m.sx + a.x), y = Math.round(a.m.sy - 10 - u * 26); g.globalAlpha = Math.max(0, 1 - u); g.fillStyle = '#17112e'; g.fillRect(x - 5, y - 2, 10, 4); g.fillRect(x - 2, y - 5, 4, 10); g.fillStyle = '#7be07f'; g.fillRect(x - 4, y - 1, 8, 2); g.fillRect(x - 1, y - 4, 2, 8); g.globalAlpha = 1; } };
  U.loop(el, dt => { const a = ck.run(dt, h => { t += h; for (let i = scripts.length - 1; i >= 0; i--) { scripts[i].step(h); if (scripts[i].over) scripts.splice(i, 1); } if (men.length > 1) MOTION.room(men, h, G.DP); for (const m of men) m.step(h, G.DP); for (const b of marks) b.t += h; while (marks.length && marks[0].t > .9) marks.shift(); }); for (const m of men) m.view(a); G.draw(dt, men, [], cross, a); });
  return q;
}
/* a low floor shows less of the wall, so he stands nearer */ const near = el => el.clientHeight < 140 ? .88 : .5;
const there = m => [() => m.far() < 7, 2.6], stand = (el, kit) => { const q = floor(el), m = q.man(kit, 0, near(el)); m.base = 'hips'; q.say(function* () { for (;;) { yield 2.6; m.act = 'refGood'; yield .9; m.act = null; yield 1.6; m.look = [26, .7]; yield 1; m.look = [0, 3]; } }()); return q; };
/* who he works on: somebody who is really on the team. The trainer: the one with the least energy. The assistant: the youngest */
const fit = () => U.S.roster.filter(m => X.fit(m)), least = k => fit().slice().sort((a, b) => a[k] - b[k] || b.o - a.o)[0];
/* HE IS AT WORK. fast: it has been seen in full before */
const WORK = {
  trainer(el, kit, fast, hit) { const m = least('en'), q = floor(el), p = m && q.man(U.kit(m), 24, .5), w = q.man(kit, calm() || fast ? -40 : -q.W / 2 - 20, .5); if (p) { p.act = 'down'; p.look = [24, 3]; }
    q.say(function* () { w.go(p ? -2 : 0, .5, 120); yield there(w); w.look = p ? [p.x, .5] : [0, 3]; w.act = 'crouch'; for (let i = 0; i < 5; i++) { if (p) q.mark(p); if (i === 2) hit(); yield .24; } w.act = null; w.base = 'hips'; if (!p) return; p.act = null; p.play([['crouch', .2, .05], ['idle', .14, 0]]); yield .45; w.act = 'refGood'; for (let i = 0; i < 3; i++) { p.jump(calm() ? 0 : 20, .46, 'cheerA', null); FXS.fx('pop', i); yield .62; } p.act = null; p.base = 'clap'; yield 1.2; w.act = null; }()); return q; },
  teacher: (el, kit, fast, hit) => drill(el, kit, [least('y')], 'L', fast, hit),
  head: (el, kit, fast, hit) => drill(el, kit, X.five(U.S).filter(Boolean).filter(m => X.fit(m)).slice(0, 4), 'A', fast, hit),
  scouts: (el, kit, fast, hit) => drill(el, kit, [null], 'L', fast, hit)
};
/* the real drills of the gym (plays.js), and he walks the side. null: nobody of yours, a kid at a tryout */
function drill(el, kit, l, mode, fast, hit) {
  const S = U.S, st = C.stage(el, 1.5), G = C.gym(st, S), men = l.filter(m => m !== undefined).map((m, i) => { const a = new C.Man(m ? U.kit(m) : PPL.someone(41, { c: '#8a8f9c', t: '#f2ead8', no: 0 }), -50 + i * 34, .62); a.m = m || { i: 'tryout', en: 90, o: 60 }; return a; }); let shot = 0;
  if (!men.length) { setTimeout(hit, 700); return stand(el, kit); }
  const w = new C.Man(kit, men.length > 1 ? 44 : 30, men.length > 1 ? .16 : .44), Z = { drill: mode, id: 'solo', len: 40, work: men.map(a => a.m.i), on: men.map(a => a.m.i), next: () => shot++ % 4 !== 1, rep: () => {} }, P = PLAYS.gym(G, Z, men, S); w.K = 1.2; w.base = 'hips'; w.speak = () => {}; P.add(w); /* plays.js sends a coach to his place by the wall: this one stays where he is seen */ const go = w.go.bind(w), own = [w.x, w.d]; w.go = () => go(own[0], own[1], 90); let t = 0, on_ = 0; U.sp = 1;
  U.loop(el, dt => { t += Math.min(.05, dt); if (t > (fast ? .6 : 1.5)) hit(); const a0 = men[0]; w.look = [a0.x, a0.d]; if (!w.moving && !w.c) { const k = Math.floor(t / 1.1) % 3; if (k !== on_) { on_ = k; w.act = k === 1 ? 'refOne' : k === 2 ? 'clap' : null; } } P.draw(dt, w); }); return { men, w };
}
const pair = (el, inn, out) => { const q = floor(el), x = inn && out ? 42 : 0; if (inn) q.man(inn, -x, near(el)).base = 'hips'; if (out) q.man(out, x, near(el)).base = 'sad'; return q; };
/* ONE GOES, ONE COMES. out, inn: their clothes, or nobody */
const swap = (el, out, inn, hit) => { const q = floor(el), a = out && q.man(out, inn ? 30 : 0, .5); if (a) q.say(function* () { a.base = 'sad'; yield .7; a.act = null; a.base = 'idle'; a.look = null; a.go(q.W / 2 + 60, .5, 84); if (!inn) { yield .6; hit(); } }()); if (inn) { const b = q.man(inn, calm() ? 0 : -q.W / 2 - 30, .5); q.say(function* () { yield a ? 1 : .2; b.go(0, .5, 96); yield there(b); b.look = [0, 3]; hit(); b.act = 'chest'; yield .3; b.act = 'cheerA'; FXS.fx('cheer'); yield .9; b.act = null; b.base = 'hips'; }()); } return q; };

/* ---------- THE SHEET. What changed is seen first, and then the words, few ---------- */
const LATE = { level: [2600, 1100], hire: [2900, 1200], fire: [1700, 900] };
function play(kind, d) { return new Promise(left => {
  const full = PACE.full(d.pace), { job: j, now: w, was: a } = d, go = w || a, T = calm() ? 60 : LATE[kind][full ? 0 : 1] / U.base, from = a ? main(j, a) : 0, to = w ? main(j, w) : 0;
  open(`<div class="scroll stx" data-show="${kind}"><div class="st"></div><div class="stn"><small>${X.JOBS[j]}${w ? ` · ${F.tier(w)}` : ''}</small><h2>${go.n}</h2></div>${w ? steps(j, w, { from: kind === 'level' ? F.level(a) : .5, plain: 1 }) : ''}<p class="stv"><span>${OF[j]}</span><b data-at="${from}">${from}%</b><span>${WAY[j]}</span></p><div class="land">${d.got && d.got.length ? `<div class="brg">${d.got.map(i => `<span>${K.tile(i, 40)}${BOOK.D[i].n}</span>`).join('')}</div>` : ''}${d.say ? `<p class="stsay">"${d.say}"${d.by ? `<small>${d.by}</small>` : ''}</p>` : ''}</div></div><div class="foot">${K.go('Back to staff', '', '', 'data-do')}</div>`, s => {
    const el = s.querySelector('.st'), kit = d.kit; const bars = [...s.querySelectorAll('.st5>span')], n = w ? F.level(w) : 0, live = () => s.querySelector('.stx') && bars.every(b => b.isConnected);
    const fill = k => { const b = bars[k - 1]; if (!b) return; b.className = 'on pop'; FXS.fx('coin', k); }, num = () => { const e = s.querySelector('.stv b'); K.count(e, to, v => v + '%', 800); };
    /* when it happens on the floor, the bar fills. Never later than LATE, on a phone that is slow */
    let once = 0; function hit() { if (once++ || !live()) return; if (kind === 'level') fill(n); else for (let k = 1; k <= n; k++) setTimeout(() => live() && fill(k), calm() ? 0 : (k - 1) * 170 / U.base); num(); setTimeout(() => { if (!live()) return; s.querySelector('.stx').classList.add('done'); FXS.fx(kind === 'fire' ? 'stamp' : 'win'); }, calm() ? 0 : 850 / U.base); } setTimeout(hit, T);
    if (kind === 'level') { WORK[j](el, kit, !full, hit); requestAnimationFrame(() => fly(Math.min(6, Math.ceil(d.cost / 10)), el)); } else swap(el, d.out, d.inn, hit);
    on('[data-do]', () => shut(), s); PACE.hold(s, d.pace, { key: '[data-do],[data-x]' });
  }, left, 'worksheet');
}); }
/* Game film goes from the count in the top bar to where it is used */
function fly(n, to) { const a = document.querySelector('#top .film') || document.querySelector('#film'); if (calm() || !a || !to) return; const p = a.getBoundingClientRect(), q = to.getBoundingClientRect(); for (let i = 0; i < n; i++) { const e = document.createElement('i'); e.className = 'flyf'; e.innerHTML = K.ic('film', 1.25); e.style.left = p.left + p.width / 2 - 10 + 'px'; e.style.top = p.top + p.height / 2 - 10 + 'px'; document.body.append(e); U.fill(); const dx = q.left + q.width / 2 - p.left - p.width / 2, dy = q.top + q.height / 2 - p.top - p.height / 2; e.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${dx * .4 + (i % 2 ? 26 : -26)}px,${dy * .45}px) scale(1.25)`, opacity: 1, offset: .55 }, { transform: `translate(${dx}px,${dy}px) scale(.5)`, opacity: .2 }], { duration: 620 / U.base, delay: i * 90 / U.base, easing: 'ease-in', fill: 'both' }).onfinish = () => { FXS.fx('coin', i); e.remove(); }; } }
window.STAFFSHOW = { play, fly, steps, stand, pair, floor, OF, WAY };
})();
