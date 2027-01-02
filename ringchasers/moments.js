/* RING CHASERS: MOMENTS. The result of a thing is acted out, and only then said. One small kit for every result in the game.
   It decides nothing and saves nothing: everything in d is settled and in the save before the first frame, so a phone that dies here loses nothing. Who calls it, and with what: moments-play.js.

   MOMENT.play(kind, d)   one result, on the whole screen. Gives a promise: the id of the key he left with. d, for every kind:
       title, line          the words. They come up when the picture has told it
       keys                 [{ id, t, s, quiet }]   what each does, in words. The last one is the orange one
       num                  { l, from, to, say, good }   one number that changed. It is seen changing
       quote                { t }   what the one who decides says, in a bubble at his head
     deal     k: 'yes' | 'no' | 'counter' | 'walk', you: kit, gm: kit, cl: his club (KITS.house), give: [kit, kit in their shirt], get: [kit, kit in your shirt], us: your club. Either man may be missing. brief: 1, he has been seen today. word: a yes, and no trade yet. made: agreed a moment ago, so it is done now
     sign     yes: 1 or 0, man: [kit before, kit in your shirt], you: kit, shirt: a uniform (kits.js), no: his number, club, mark: its logo on a canvas
     leave    man: kit, you: kit, club
     level    man: kit, act: 'shoot' | 'inside', at: the run (for the gym), bar: { n, icon, c, from, was, now }
     unlock   man: kit, act, at: the run, badge: an icon (art.js), c: its color, over: the small line over the title
     hurt     man: kit, doc: kit, club, months: ['NOV', 'DEC'], count: { pre, to, l }
     purse    boss: kit, men: [kit], at: the run (for the arena), cash: { from, to, say }
   MOMENT.tick(e, from, to, say, ms)            a number on a page rolls to where it is going
   MOMENT.fill(e, { from, to }, ms)             a bar fills. Full, it flashes
   MOMENT.fly(html, a, b, n, each)              n small things go from a to b, one after another. each(i) when one lands

   THE FLOORS are the game's own: the arena with its crowd, and the gym (court.js). The rooms are in moments-rooms.js.
   PACE. In full the first time a save sees a kind, in QUICKER of that after (S.mom, by pace.js, under 'm.' + kind). There is no key until it has landed. With less motion it is still pictures, in the order they happened */
(function () {
const U = window.UI, K = PARTS, C = COURT, RM = MROOMS, { Man, Script, clamp, ease } = MOTION, { cv } = PPL, mix = K.mix, INK = '#17112e', QUICKER = .6, calm = () => MOTION.calm;
const fx = (n, k) => FXS.fx(n, k), lerp = (a, b, t) => a + (b - a) * t, hash = R3.hash;

/* ---------- POSES OF ITS OWN ---------- a hand to shake, reading, a no, writing, winding a bandage, a sack held open */
{ const P = (h, lean, fl, fr, hl, hr, o) => ({ h, lean, fl, fr, hl, hr, ...o }), put = (n, q) => { PPL.POSE[n] = PPL.POSE[n] || q; };
  put('mShakeA', P([0, 1, 22.6], 3, [-5, -1, 0], [5, 3, 0], [-9, 2, 23], [3, 17, 33])); put('mShakeB', P([0, 1, 22.2], 3.4, [-5, -1, 0], [5, 3, 0], [-9, 2, 23], [3, 17, 28]));
  put('mRead', P([0, 0, 22.4], 4.6, [-5, 0, 0], [5, 0, 0], [-6, 9, 26], [6, 9, 26], { nod: 3 })); put('mNod', P([0, 0, 22.4], 2.4, [-5, 0, 0], [5, 0, 0], [-7, 7, 25], [7, 7, 25], { nod: 4 })); put('mUp', P([0, 0, 22.8], .4, [-5, 0, 0], [5, 0, 0], [-7, 7, 25], [7, 7, 25]));
  put('mNoA', P([0, 0, 22.8], -.6, [-5, 0, 0], [5, 0, 0], [-15, 5, 30], [15, 5, 30], { tw: .5, out: 4 })); put('mNoB', P([0, 0, 22.8], -.6, [-5, 0, 0], [5, 0, 0], [-15, 5, 30], [15, 5, 30], { tw: -.5, out: 4 }));
  put('mSignA', P([0, 0, 21.4], 6, [-5, 0, 0], [5, 0, 0], [-8, 9, 24], [4, 12, 25], { nod: 3 })); put('mSignB', P([0, 0, 21.4], 6, [-5, 0, 0], [5, 0, 0], [-8, 9, 24], [10, 12, 25], { nod: 3 }));
  put('mWrapA', P([0, 0, 10], 7, [-6, -6, 0], [6, 6, 0], [-5, 13, 24], [6, 13, 17], { nod: 2 })); put('mWrapB', P([0, 0, 10], 7, [-6, -6, 0], [6, 6, 0], [-5, 13, 17], [6, 13, 24], { nod: 2 })); }

/* THE STAGE. on: 'arena', 'gym', or nothing for a room. G.x(x, d) and G.y(d) are where somebody stands in the picture, G.scr what of it is on the screen */
function stage(el, Q, d) {
  const h = el.clientHeight, on = Q.on, st = C.stage(el, on === 'arena' ? clamp(h / 400, 1.4, 2.4) : on === 'gym' ? clamp(h / 440, 1.3, 2.1) : clamp(h / 318, 1.8, 2.8)), W = st.W, H = st.H, low = (el.dataset.low || 0) / st.k, O = on === 'arena' ? C.arena(st, d.at, 1, (d.at.n || 1) + 7) : on === 'gym' ? C.gym(st, d.at) : null, DP = O ? O.DP : 150, base = H - Math.round(low) - 7, cx = W / 2;
  const G = { st, W, H, O, base, low, men: [], things: [], top: [], bits: [], scripts: [], balls: [], t: 0, shake: 0, flash: 0, lift: O ? 0 : Math.round(low * .5), x: (v, dd) => O ? O.pj(v, dd == null ? .5 : dd)[0] : cx + v, y: dd => O ? O.pj(0, dd)[1] : base + (dd - .5) * DP };
  G.scr = (x, y) => [(x - (on === 'arena' ? O.cam : 0)) * st.k, y * st.k]; if (!O) { G.back = Math.round(G.y(.09)); const L = Math.ceil(Math.max(0, G.lift)) + 4; G.pad = L; G.bg = Q.room({ W, H: H + L, back: G.back + L, st }, d); G.back = Math.round(G.y(.09)); }
  G.man = (kit, x, dd, pose, f) => { const m = new Man(kit, x, dd); m.zone = 3; m.base = pose || 'idle'; m.key = m.p = m.from = PPL.POSE[m.base] ? m.base : 'idle'; if (f != null) G.turn(m, f); G.men.push(m); return m; };
  G.turn = (m, f) => { m.an = f * Math.PI / 4; if (m.an > Math.PI) m.an -= Math.PI * 2; m.f = f; m.look = [m.x + Math.sin(f * Math.PI / 4) * 99, m.d - Math.cos(f * Math.PI / 4) * .44]; };
  G.go = (m, x, dd, v) => { m.look = null; if (calm()) { m.x = m.px = m.gx = x; m.d = m.pd = m.gd = dd; } else m.go(x, dd, v || 84); }; G.there = m => [() => m.far() < 5, 3];
  G.thing = (dd, draw) => { const q = { d: dd, draw, x: 0, y: 0 }; G.things.push(q); return q; };
  G.say = g => G.scripts.push(new Script(g)); G.slide = (q, k, to, s) => { const from = q[k]; let t = 0; if (calm()) { q[k] = to; return; } G.scripts.push({ step(h) { t += h; q[k] = lerp(from, to, ease(Math.min(1, t / s))); if (t >= s) this.over = true; }, over: false }); };
  G.pop = (x, y, n, c, o = {}) => { if (calm()) return; for (let i = 0; i < n; i++) { const a = (o.up ? -Math.PI * (.15 + .7 * i / n) : i / n * Math.PI * 2) + (hash(i, n) - .5) * .5, v = (o.v || 60) * (.6 + hash(n, i) * .7); G.bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, s: (o.s || .5) * (.7 + hash(i, 7) * .6), c: c[i % c.length], g: o.g || 0, w: o.w || 2 }); } };
  G.rain = (c, n) => { if (calm()) return; if (O && O.party) return O.party(c); for (let i = 0; i < n; i++) G.bits.push({ x: hash(i, 1) * W, y: -6 - G.lift - hash(i, 2) * H * .7, vx: (hash(i, 3) - .5) * 14, vy: 46 + hash(i, 4) * 30, t: 0, s: 4, c: c[i % c.length], g: 0, w: 2, h: 3, wob: i }); };
  const step = h => { G.t += h; G.shake = Math.max(0, G.shake - h * 4); G.flash = Math.max(0, G.flash - h * 4.5); for (const s of G.scripts) s.step(calm() ? h * 2.4 : h); G.scripts = G.scripts.filter(s => !s.over); for (const m of G.men) m.step(h, DP); if (G.step) G.step(h); for (const b of G.bits) { b.t += h; b.vy += b.g * h; b.x += b.vx * h; b.y += b.vy * h; } G.bits = G.bits.filter(b => b.t < b.s && b.y < H + 4); }, ck = MOTION.clock(), order = [];
  const over = g => { const R = (x, y, w, h, f) => { g.fillStyle = f; g.fillRect(st.snap(x), st.snap(y), w, h); }; for (const f of G.top) f(g, R); for (const b of G.bits) R(b.x + (b.wob != null ? Math.sin(b.t * 5 + b.wob) * 3 : 0), b.y, b.w, b.h || b.w, b.c); if (G.flash) { g.fillStyle = `rgba(255,255,255,${(Math.min(1, G.flash) * .75).toFixed(2)})`; g.fillRect(on === 'arena' ? O.cam - 4 : -4, -G.lift - 8, W + 8, H + 16 + G.lift); } };
  G.draw = dt => { const a = ck.run(dt, step), g = st.g, R = (x, y, w, h, f) => { g.fillStyle = f; g.fillRect(st.snap(x), st.snap(y), w, h); }; for (const m of G.men) m.view(a);
    if (on === 'arena') return O.draw(dt, G.men, null, { eye: 0, alpha: a, over: g => { for (const q of G.things) if (!q.off) q.draw(g, R, q); over(g); } });
    if (on === 'gym') { O.props = g => { if (G.under) G.under(g, R); }; return O.draw(dt, G.men, G.balls, over, a); }
    const k = calm() ? 0 : Math.round(G.shake * 3) * (Math.floor(G.t * 40) & 1 ? 1 : -1); st.at(0, k + G.lift); g.drawImage(G.bg, 0, -G.pad); RM.hung(g, G.bg.hung, -G.pad); const L = [...G.men.map(m => ({ d: m.rd, m })), ...G.things.filter(q => !q.off)].sort((p, q) => p.d - q.d); for (const m of G.men) if (!m.noshade) C.shadow(g, G.x(m.rx), G.y(m.rd), 14);
    for (const q of L) if (q.m) { const m = q.m, X = G.x(m.rx), Y = G.y(m.rd); PPL.put(g, m.kit, m.pose(), m.f, X, Y, { up: m.rup, noball: 1 }); if (m.over) m.over(R, X, Y - m.rup, g); } else q.draw(g, R, q); over(g); st.at(0, 0); };
  return G;
}
/* a word in big pixels, the same letters as the signs in the town */
const wordAt = (R, t, x, y, px, f) => HOME.glyphs(t).forEach((q, i) => q.forEach((v, j) => { if (v) R(x + i * px, y + j * px, px, px, f); })), wordW = (t, px) => HOME.wordW(t, px);
/* a desk: its top is a strip you look down on, and it has drawers */
const desk = (G, d, w, more) => G.thing(d, (g, R) => { const x = G.x(0) - w / 2, y = G.y(d), t = y - 36, W1 = '#9a5f35', T = RM.tone; R(x - 3, y, w + 6, 4, 'rgba(23,12,30,.34)'); R(x + 1, t + 15, w - 2, 21, INK); R(x + 2, t + 15, w - 4, 20, T(W1, INK, .34)); R(x + 2, t + 15, w - 4, 3, T(W1, INK, .6)); const n = Math.floor(w / 32); for (let i = 0; i < n; i++) { const X = x + 5 + i * ((w - 8) / n), b = (w - 8) / n - 3; R(X, t + 20, b, 12, T(W1, INK, .55)); R(X + 1, t + 21, b - 2, 10, T(W1, INK, .16)); R(X + 1, t + 21, b - 2, 1, T(W1, '#ffffff', .22)); R(X + b / 2 - 3, t + 25, 6, 2, '#ffc83a'); R(X + b / 2 - 3, t + 27, 6, 1, '#7a4a12'); } R(x - 3, t - 1, w + 6, 17, INK); R(x - 2, t, w + 4, 13, W1); for (let i = 0; i < 5; i++) R(x + (i * 37) % w, t + 2 + i * 2.2, 22, 1, T(W1, INK, .2)); R(x - 2, t, w + 4, 1, '#e9b279'); R(x - 2, t + 13, w + 4, 2, T(W1, '#ffffff', .2)); if (more) more(g, R, x, t); });
/* A SHEET OF PAPER ON IT. The offer: a shirt for a shirt. And what was stamped on it */
const paper = (g, R, x, y, c1, c2, ink) => { R(x - 20, y + 5, 42, 3, 'rgba(23,12,30,.3)'); RM.thing(g, 'paper', x, y + 7, 42, 32, null, { flat: .62 }) || (R(x - 19, y - 8, 38, 15, INK), R(x - 18, y - 7, 36, 13, '#fff8e8')); R(x - 14, y - 10, 28, 9, '#fbeedb'); RM.jersey(g, x - 9, y - 4, 14, c1); RM.jersey(g, x + 9, y - 4, 14, c2); RM.icon(g, 'swap', x, y - 4, 7);
  /* the stamp is ink, so there is paper behind it */ if (ink) { R(x - 14, y - 19, 28, 28, INK); R(x - 13, y - 18, 26, 26, '#fff8e8'); R(x - 13, y + 6, 26, 2, '#dcc9a0'); RM.thing(g, ink, x, y - 5.5, 23, 23, null, { mid: 1 }) || RM.icon(g, ink === 'yes' ? 'check' : 'x', x, y - 5, 19); } };
const coin = (g, x, y, r) => RM.icon(g, 'coin', x, y, 11, r);

/* ---------- THE SMALL ONES, for a page that is a scene already ---------- */
const run = (ms, f, done) => { const t0 = performance.now(), T = calm() ? 1 : ms / U.base, go = t => { const u = Math.min(1, Math.max(0, (t - t0) / T)); f(u); if (u < 1) requestAnimationFrame(go); else if (done) done(); }; requestAnimationFrame(go); };
const tick = (e, from, to, say, ms) => new Promise(ok => { const s = say || (v => '' + v); let was = null; e.textContent = s(from); run(ms || Math.min(900, 260 + Math.abs(to - from) * 90), u => { const v = Math.round(lerp(from, to, ease(u))); if (v === was) return; if (was != null) fx('pop', Math.floor(u * 8)); was = v; e.textContent = s(v); }, () => { e.textContent = s(to); if (from !== to) { e.classList.remove('hit'); void e.offsetWidth; e.classList.add('hit', to > from ? 'rise' : 'fall'); } ok(); }); });
const fill = (e, { from, to }, ms, each) => new Promise(ok => { const i = e.firstElementChild || e.appendChild(document.createElement('i')); let lv = 0; i.style.width = from * 100 + '%'; run(ms || 700, u => { const v = lerp(from, to, ease(u)), n = Math.floor(v); if (n > lv) { lv = n; e.classList.remove('burst'); void e.offsetWidth; e.classList.add('burst'); if (each) each(n); } i.style.width = Math.min(1, v - (to > 1 ? n : 0)) * 100 + '%'; }, ok); });
const fly = (html, a, b, n, each) => new Promise(ok => { const host = document.getElementById('app'), h = host.getBoundingClientRect(), p = a.getBoundingClientRect(), q = b.getBoundingClientRect(); if (calm()) { for (let i = 0; i < n; i++) if (each) each(i); return ok(); } for (let i = 0; i < n; i++) setTimeout(() => { const e = document.createElement('span'); e.className = 'mo-fly'; e.innerHTML = html; host.append(e); const x0 = p.left + p.width / 2 - h.left, y0 = p.top + p.height / 2 - h.top, x1 = q.left + q.width / 2 - h.left, y1 = q.top + q.height / 2 - h.top, s = (hash(i, 5) - .5) * 70; run(520, u => { e.style.transform = `translate(${lerp(x0, x1, u) + Math.sin(u * Math.PI) * s}px,${lerp(y0, y1, u * u) - Math.sin(u * Math.PI) * 40}px)`; }, () => { e.remove(); fx('coin', i); b.classList.remove('hit'); void b.offsetWidth; b.classList.add('hit'); if (each) each(i); if (i === n - 1) ok(); }); }, i * 90 / U.base); });

/* ---------- THE KINDS ---------- each: room or on, and go(G, d, o) what happens. o: say() the words, bubble(m, t) a line at his head, land() the key */
const KIND = {};

/* A DEAL, in the other GM's office. The same start for a yes and a no: your offer goes over the desk, he reads it, and his face is the answer. Yes: a stamp, a hand, and the two men change places. No: a stamp, it comes back, and nobody moves */
KIND.deal = {
  room: (G, d) => RM.office(G, { cl: d.cl }),
  go: (G, d, o) => {
    const you = G.man(d.you, -28, .17, 'idle', 3), gm = G.man(d.gm, 28, .17, 'arms', 5), a = d.give[0] && !d.brief && G.man(d.give[0], -52, .5, 'idle', 3), b = d.get[0] && !d.brief && G.man(d.get[0], 52, .5, 'hips', 5), D = .29, top = G.y(D) - 29;
    desk(G, D, 104, (g, R, x, t) => { RM.put(g, 'files', x + 12, t + 8); RM.put(g, 'lamp', x + 96, t + 9); });
    const pp = G.thing(D + .001, (g, R, q) => { paper(g, R, G.x(0) + q.x, top, d.us.c, d.cl.c, q.ink); if (q.more) RM.icon(g, 'plus', G.x(0) + q.x + 17, top - 11, 12); }); pp.x = -15;
    const st = G.thing(D + .002, (g, R, q) => RM.put(g, 'stamp', G.x(0) + q.x, top + 1 + q.y)); st.off = 1;
    /* k: yes, no, counter (he changes it and gives it back) or walk (he has had enough, and goes). made: it was agreed a moment ago, so it begins with the hand. word: a yes that is not a trade yet, so nobody changes places */
    const k = d.k || (d.yes ? 'yes' : 'no'), hush = s => d.brief ? s * .45 : s;
    G.say(function* () {
      if (k === 'no' && d.brief) { pp.x = 12; gm.base = 'mUp'; yield .2; fx('groan'); for (let i = 0; i < 4; i++) { gm.act = i & 1 ? 'mNoB' : 'mNoA'; yield .13; } gm.act = null; gm.base = 'arms'; you.base = 'sad'; G.slide(pp, 'x', -15, .2); o.bubble(gm, d.quote && d.quote.t); yield .2; o.say(); yield .15; o.land(); return; }
      if (d.made) { pp.x = 0; pp.ink = 'yes'; gm.base = 'idle'; yield .2; } else {
        yield hush(.2); you.act = 'pass'; fx('flip'); G.slide(pp, 'x', 14, hush(.28)); yield hush(.32); you.act = null;
        gm.act = 'mRead'; yield hush(.5); gm.act = 'mUp'; yield .16;
        if (k === 'yes') { gm.act = 'mNod'; yield .13; gm.act = 'mUp'; yield .1; } else if (k === 'counter') { /* he has a better idea */ gm.act = 'mNoA'; yield .18; gm.act = 'mUp'; yield .12; gm.act = 'mSignA'; yield .14; gm.act = 'mSignB'; fx('tap'); pp.more = 1; G.pop(G.x(14), top - 6, 9, ['#ffc83a', '#fff'], { v: 50, s: .3 }); yield .16; gm.act = 'pass'; fx('flip'); G.slide(pp, 'x', -13, .3); yield .3; gm.act = null; gm.base = 'hips'; you.base = 'mRead'; o.bubble(gm, d.quote && d.quote.t); yield .4; o.say(); yield .3; o.land(); return; }
        else for (let i = 0; i < (k === 'walk' ? 5 : 4); i++) { gm.act = i & 1 ? 'mNoB' : 'mNoA'; yield .14; }
        /* the stamp */ st.off = 0; st.x = 14; st.y = -30; G.slide(st, 'y', 0, .13); yield .14; pp.ink = k === 'yes' ? 'yes' : 'no'; G.shake = 1; fx('stamp'); G.pop(G.x(14), top, 8, ['#fff6e4', '#e6d2a4'], { v: 50, s: .3 }); yield .2; G.slide(st, 'y', -34, .16); yield .14; st.off = 1; }
      if (k === 'yes') {
        G.slide(pp, 'x', 0, .2); if (!d.word && (a || b)) G.say(function* () { yield .22; if (a) G.go(a, 52, .54, 140); if (b) G.go(b, -52, .46, 140); }()); G.turn(gm, 6); G.turn(you, 2); G.go(you, -17, .17, 60); G.go(gm, 17, .17, 60); yield .16; G.turn(you, 2); G.turn(gm, 6); for (let i = 0; i < 2; i++) { you.act = gm.act = 'mShakeA'; yield .11; you.act = gm.act = 'mShakeB'; yield .11; } fx('coin', 3); G.pop(G.x(0), G.y(.17) - 32, 8, ['#ffe28a', '#fff'], { v: 46, s: .35 });
        if (d.word) { you.act = gm.act = null; yield .1; G.turn(you, 3); G.turn(gm, 5); you.base = 'pump'; gm.base = 'hips'; fx('win'); o.bubble(gm, d.quote && d.quote.t); yield .3; o.say(); yield .35; o.land(); return; }
        /* the two of them change places, and a hand for each other on the way */
        const q = b || a; if (q) yield [() => Math.abs(q.x) < 5, 1.4]; fx('bounce'); G.pop(G.x(0), G.y(.5) - 44, 7, ['#fff'], { v: 54, s: .25 }); G.flash = .5; if (a) a.kit = d.give[1]; if (b) b.kit = d.get[1]; if (q) yield* [G.there(q)]; if (b) { G.turn(b, 4); b.act = null; b.base = 'cheer'; } if (a) { G.turn(a, 5); a.base = 'clap'; } you.act = gm.act = null; you.base = 'clap'; gm.base = 'clap'; G.turn(you, 3); G.turn(gm, 5); fx('cheer'); G.rain([d.us.c, d.us.t, '#fff6e2'], 34); yield .1; o.say(); yield .4; o.land();
      } else {
        gm.act = null; G.slide(pp, 'x', -15, .3); fx('groan'); if (k === 'walk') { gm.base = 'point'; o.bubble(gm, d.quote && d.quote.t); yield .5; o.hush(); gm.base = 'idle'; fx('slam'); G.go(gm, 112, .17, 104); you.base = 'woe'; if (b) { b.base = 'idle'; G.go(b, 112, .5, 96); } if (a) a.base = 'hips'; yield .5; o.say(); yield .35; o.land(); return; }
        gm.base = 'arms'; yield .3; you.base = 'sad'; you.act = null; if (a) a.base = 'hips'; if (b) { b.base = 'idle'; G.go(b, 112, .5, 76); } yield .15; o.bubble(gm, d.quote && d.quote.t); yield .36; o.say(); yield .28; o.land();
      } }()); }
};

/* SIGNED, in your press room. He writes his name, and you hand him the shirt. Or he reads it, and it is no: the shirt comes down and he goes */
const SIG = [[0, 3], [1, 1], [2, 0], [3, 2], [3, 5], [4, 6], [5, 4], [6, 2], [7, 4], [8, 5], [9, 3], [10, 4], [11, 5], [12, 3], [13, 2], [14, 4], [15, 5], [16, 4], [17, 4], [18, 3], [19, 2], [20, 1]];
KIND.sign = {
  room: (G, d) => RM.press(G, { cl: d.club, mark: d.mark }),
  go: (G, d, o) => {
    const yT = .34, you = G.man(d.you, -48, .3, 'clap', 3), m = G.man(d.man[0], 96, .2, 'idle', 6), T = RM.tone, c = d.club.c, no = d.yes === 0;
    /* the table, in a cloth in your colors with your logo on it */ G.thing(yT, (g, R) => { const y = G.y(yT), x = G.x(0) - 28, w = 92; R(x - 3, y, w + 6, 4, 'rgba(23,12,30,.34)'); R(x - 1, y - 36, w + 2, 37, INK); R(x, y - 35, w, 14, T(c, '#ffffff', .16)); R(x, y - 35, w, 1, T(c, '#ffffff', .6)); R(x, y - 21, w, 20, c); for (let i = 0; i < w; i += 9) { R(x + i, y - 18, 3, 17, T(c, INK, .26)); R(x + i + 4, y - 18, 1, 17, T(c, '#ffffff', .12)); } R(x, y - 21, w, 2, d.club.t); R(x, y - 3, w, 2, d.club.t); if (d.mark) g.drawImage(d.mark, x + w / 2 - 9, y - 19, 18, 18); RM.put(g, 'mics', x + w - 15, y - 23); R(x + w - 34, y - 36, 5, 10, INK); R(x + w - 33, y - 35, 3, 8, '#a9dcee'); R(x + w - 33, y - 36, 3, 2, '#ffffff'); R(x + w - 33, y - 32, 3, 3, c); });
    const pp = G.thing(yT + .001, (g, R, q) => { const x = G.x(0) - 12 + q.y, y = G.y(yT) - 39; R(x, y + 18, 46, 3, 'rgba(23,12,30,.3)'); RM.thing(g, 'paper', x + 22, y + 20, 46, 35, null, { flat: .62 }) || (R(x - 1, y - 1, 46, 21, INK), R(x, y, 44, 19, '#fff8e8')); SIG.slice(0, Math.floor(q.x * SIG.length)).forEach(([i, j], n) => { const b = n ? SIG[n - 1][1] : j; R(x + 9 + i * 1.2, y + 10.5 + Math.min(j, b) * .95, 1.3, Math.abs(j - b) * .95 + 1.3, '#1c3f9a'); });
      if (q.x > 0 && q.x < 1) { const [i, j] = SIG[Math.min(SIG.length - 1, Math.floor(q.x * SIG.length))]; RM.thing(g, 'pen', x + 9 + i * 1.2 + 9, y + 11 + j - 9, 20, 20, null, { mid: 1 }); } });
    const sh = C.heldUp(d.shirt, d.no, PPL.fineOf(G.st.fine)), shirt = G.thing(.36, (g, R, q) => { g.drawImage(sh, G.st.snap(G.x(0) + q.x - 15), G.st.snap(G.y(.3) - 53 + q.y), 30, 32); }); shirt.off = 1; shirt.x = -32;
    /* the writers in front, seen from behind, and their cameras */ const W = Array.from({ length: Math.ceil(G.W / 26) + 1 }, (_, i) => ({ k: PPL.someone(740 + i * 3, { shorts: false }), x: (i - Math.ceil(G.W / 26) / 2) * 26 + (i & 1 ? 4 : -3), y: 44 + (i * 7) % 9 })), hit = [];
    G.top.push((g, R) => { W.forEach((w, i) => { const X = G.x(0) + w.x, Y = G.base + w.y; PPL.person(g, w.k, 8, 0, Math.round(X - 28), Math.round(Y - 60)); if (i % 2) { R(X + 5, Y - 62, 13, 10, INK); R(X + 6, Y - 61, 11, 8, '#3a3f56'); R(X + 9, Y - 64, 5, 3, '#8b93ad'); } const q = hit[i]; if (q && G.t - q < .15) { R(X + 4, Y - 71, 15, 15, '#fff'); R(X - 2, Y - 65, 27, 3, '#fff'); R(X + 10, Y - 77, 3, 27, '#fff'); } }); g.fillStyle = 'rgba(14,8,34,.5)'; g.fillRect(-4, G.base - 2, G.W + 8, G.H); });
    const snap = function* (n) { for (let i = 0; i < n; i++) { hit[((i * 3) % Math.max(1, W.length >> 1)) * 2 + 1] = G.t; if (!calm() && i % 3 === 0) G.flash = .32; fx('tap'); yield .11 + hash(i, 2) * .1; } };
    G.say(function* () {
      yield .1; G.go(m, 15, .2, 118); yield G.there(m); G.turn(m, 4); m.act = 'mRead'; yield no ? .6 : .2;
      if (no) { you.base = 'idle'; you.act = 'refOpen'; shirt.off = 0; for (let i = 0; i < 4; i++) { m.act = i & 1 ? 'mNoB' : 'mNoA'; yield .15; } fx('groan'); G.slide(pp, 'y', -12, .25); m.act = null; yield .15; o.bubble(m, d.quote && d.quote.t); G.slide(shirt, 'y', 16, .35); yield .35; shirt.off = 1; you.act = null; you.base = 'sad'; yield .5; G.turn(m, 2); G.go(m, 100, .2, 84); yield .3; o.say(); yield .4; o.land(); return; }
      /* he signs */ G.slide(pp, 'x', 1, .75); for (let i = 0; i < 3; i++) { m.act = 'mSignA'; yield .13; m.act = 'mSignB'; yield .13; } fx('stamp'); m.act = 'mUp'; yield .12;
      /* and the shirt */ you.base = 'idle'; you.act = 'refOpen'; shirt.off = 0; shirt.y = 12; G.slide(shirt, 'y', 0, .16); fx('flip'); yield .32; G.slide(shirt, 'x', 15, .2); G.slide(shirt, 'y', -6, .2); yield .2; shirt.off = 1; you.act = null; you.base = 'clap'; m.kit = d.man[1]; m.act = null; m.base = 'cheer'; G.flash = .9; fx('win'); G.pop(G.x(15), G.y(.2) - 40, 12, [d.club.t, '#fff', d.club.c], { v: 80, s: .5 }); G.rain([d.club.c, d.club.t, '#fff6e2'], 30);
      G.say(snap(12)); yield .3; o.say(); yield .55; o.land(); }()); }
};

/* LET GO. Your office. A hand, his bag, and the door */
KIND.leave = {
  room: (G, d) => RM.office(G, { cl: d.club }),
  go: (G, d, o) => {
    const you = G.man(d.you, -34, .42, 'idle', 2), m = G.man(d.man, 20, .42, 'sad', 6); desk(G, .24, 104, (g, R, x, t) => { RM.put(g, 'files', x + 14, t + 8); RM.icon(g, 'office', x + 56, t - 4, 26); RM.put(g, 'lamp', x + 96, t + 9); }); const bag = G.thing(.46, (g, R, q) => RM.put(g, 'bag', G.x(q.held ? m.rx + 8 : q.x), G.y(.46) - (q.held ? 12 : 0), d.club.c)); bag.x = 40;
    G.say(function* () { yield .3; G.go(you, -17, .42, 70); G.go(m, 17, .42, 50); yield .3; G.turn(you, 2); G.turn(m, 6); m.base = 'idle'; for (let i = 0; i < 2; i++) { you.act = m.act = 'mShakeA'; yield .14; you.act = m.act = 'mShakeB'; yield .14; } fx('tap'); you.act = m.act = null; m.base = 'idle'; yield .15; G.turn(m, 2); yield .15; bag.held = 1; m.has = 'hold'; G.go(m, 112, .42, 66); you.base = 'hips'; fx('flip'); yield .55; o.say(); yield .45; o.land(); }()); }
};

/* A LEVEL UP, in your gym. He does the thing he got better at, three times. Each one goes into ONE bar. The third fills it */
KIND.level = {
  on: 'gym',
  go: (G, d, o) => {
    const O = G.O, H = O.hoop, inside = d.act === 'inside', m = G.man(d.man, inside ? -30 : -34, inside ? .44 : .47, 'idle', 1), b = { rx: 0, rd: 0, rh: 0, turn: 0 }; let on = 0; const show = v => { on = v; G.balls = v && !calm() ? [b] : []; }, aim = () => { m.look = [0, .04]; }; aim();
    G.step = h => H.step(h, []); G.under = (g, R) => { if (!G.lit) return; const X = G.x(m.rx, m.rd), Y = G.y(m.rd) - 34; for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2 + (calm() ? 0 : G.t * .6); C.poly(g, [[X, Y], [X + Math.cos(a) * 320, Y + Math.sin(a) * 320], [X + Math.cos(a + .26) * 320, Y + Math.sin(a + .26) * 320]], 'rgba(255,222,110,.34)'); } C.shadow(g, X, Y + 34, 30); void R; };
    const hit = k => { H.still = false; H.spit({ vh: -230, ox: 0 }); if (inside) { H.vd = 40; } fx('swish'); fx('coin', k); const [x, y] = O.pj(0, .062, O.rh); G.pop(x, y + 8, 9, ['#ffe28a', '#fff'], { v: 56, s: .35 }); o.feed(k); };
    const fall = function* () { let t = 0; while (t < .16) { t += 1 / 60; b.rx = 0; b.rd = .062; b.rh = O.rh - t * 240; yield 1 / 60; } show(0); };
    const shot = function* (k) {
      if (inside) { G.go(m, -7, .2, 250); yield [() => m.d < .25, .6]; m.look = [0, .04]; m.leap(30, .5, { x: -3, d: .11 }); m.act = 'dunk'; show(1); let t = 0; while (t < .22) { t += 1 / 60; b.rx = m.x + 5; b.rd = m.d + .004; b.rh = m.up + 62; yield 1 / 60; } hit(k); m.act = null; yield* fall(); if (k < 2) { yield .06; G.go(m, -30, .42, 250); yield .24; aim(); } return; }
      m.act = 'gather'; yield .1; m.act = 'rise'; yield .07; m.act = 'release'; show(1); const x0 = m.x + 5, d0 = m.d - .01; fx('tap'); let t = 0; const T = calm() ? .03 : .4; while (t < T) { t += 1 / 60; const u = Math.min(1, t / T); b.rx = lerp(x0, 0, u); b.rd = lerp(d0, .062, u); b.rh = lerp(64, O.rh + 3, u) + Math.sin(u * Math.PI) * 44; b.turn += .3; if (u > .3) m.act = 'follow'; yield 1 / 60; } hit(k); m.act = null; yield* fall(); };
    /* something new in him. Twice, and then the badge comes down on its chain and stays over his head */ if (d.badge) { const b_ = { y: -60, on: 0 }; G.top.push((g, R) => { if (!b_.on) return; const X = G.x(m.x, m.d), Y = G.y(m.d) - 98 + b_.y; R(X - 19, 0, 1, Y - 14, '#c9b98a'); R(X + 18, 0, 1, Y - 14, '#c9b98a'); R(X - 24, Y - 21, 48, 42, INK); R(X - 23, Y - 20, 46, 40, '#ffc83a'); R(X - 23, Y - 20, 46, 2, '#fff0b0'); R(X - 23, Y + 17, 46, 3, '#c98a1c'); R(X - 19, Y - 16, 38, 32, INK); R(X - 18, Y - 15, 36, 30, K.mix(d.c, INK, .62)); RM.icon(g, d.badge, X, Y, 27); });
      G.say(function* () { yield .2; for (let k = 0; k < 2; k++) yield* shot(k); if (inside) { G.go(m, -24, .42, 260); yield .3; } m.act = null; m.base = 'idle'; m.look = null; G.turn(m, 4); yield .12; b_.on = 1; G.slide(b_, 'y', 0, .26); fx('link'); yield .27; G.flash = .8; G.lit = 1; fx('hot'); m.base = 'flex'; G.pop(G.x(m.x, m.d), G.y(m.d) - 98, 20, ['#ffc83a', '#fff', d.c], { v: 110, s: .6 }); G.slide(b_, 'y', -5, .1); yield .1; G.slide(b_, 'y', 0, .12); yield .3; o.say(); yield .5; fx('win'); o.land(); }()); return; }
    G.say(function* () { yield .25; for (let k = 0; k < 3; k++) yield* shot(k); G.flash = .9; fx('hot'); G.lit = 1; if (inside) G.go(m, -30, .4, 260); m.act = null; m.base = 'flex'; if (!inside) { m.look = null; G.turn(m, 4); } o.level(); yield .3; if (inside) { G.turn(m, 4); } G.pop(G.x(m.x, m.d), G.y(m.d) - 36, 18, ['#ffc83a', '#fff', d.at.club.c], { v: 110, s: .6 }); yield .15; o.say(); yield .4; fx('win'); o.land(); }()); }
};

/* SOMETHING NEW IN HIM: he is seen doing it, and then there is a badge for it */
KIND.unlock = KIND.level;

/* HURT, in the trainer's room. He is on the table, the trainer winds the bandage, and the calendar on the wall loses its leaves. How many games counts up with them */
KIND.hurt = {
  room: (G, d) => RM.care(G, { cl: d.club }),
  go: (G, d, o) => {
    const m = G.man(d.man, 9, .3, 'slump', 4), doc = G.man(d.doc, -33, .46, 'mWrapA', 2); m.up = m.pup = 12; m.noshade = 1; let w = 0, k = 0, done = 0, gone = 0; const keep = m.step.bind(m); m.step = (h, D) => { keep(h, D); m.up = 12; };
    G.thing(.29, (g, R) => { const X = G.x(9), Y = G.y(.3), T = RM.tone, c = d.club.c; R(X - 44, Y - 2, 88, 4, 'rgba(23,12,30,.3)'); if (RM.thing(g, 'table', X, Y + 2, 88, 50, null, { club: c, flat: .66 })) return; for (const q of [-37, -10, 7, 32]) { R(X + q, Y - 16, 5, 17, INK); R(X + q + 1, Y - 16, 3, 16, '#aeb9c4'); R(X + q + 1, Y - 16, 1, 16, '#eef3f8'); } R(X - 36, Y - 7, 72, 3, INK); R(X - 36, Y - 6, 72, 1, '#aeb9c4'); R(X - 43, Y - 27, 86, 12, INK); R(X - 42, Y - 26, 84, 10, c); R(X - 42, Y - 26, 84, 3, T(c, '#ffffff', .42)); R(X - 42, Y - 18, 84, 2, T(c, INK, .35)); for (const q of [-21, 0, 21]) R(X + q, Y - 23, 1, 6, T(c, INK, .3)); });
    /* the bandage, on his shin and round again */ m.over = (R, X, Y, g) => { const n = Math.floor(w * 4); for (let i = 0; i < n; i++) { const y = Y + 1 - i * 2.2; R(X - 11, y, 7.4, 2.2, '#fdf0da'); R(X - 11, y + 1.6, 3, .6, '#b8b2a4'); R(X - 8, y + 1.2, 2.4, .6, '#b8b2a4'); R(X - 5.6, y + .8, 2, .6, '#b8b2a4'); R(X - 11, y, .6, 2.2, INK); R(X - 4, y, .6, 2.2, INK); } if (w > 0 && w < 1) { const a = w * 30, x = X - 7 + Math.cos(a) * 9, y = Y - w * 7 + Math.sin(a) * 3; RM.thing(g, 'bandage', x, y, 15, 14, null, { mid: 1 }); } };
    /* the calendar */ const M = d.months, cw = 56, ch = 57, cX = G.x(0) - cw / 2, cY = Math.max(3, G.y(.3) - 150), leaves = [], DUE = M.length > 1 ? 0 : 7 / 21;
    /* what is on the page: the month, and its days, crossed off. x, y: where the page begins */ const page = (R, x, y, t, last, n, g) => { wordAt(R, t, x + (cw - wordW(t, 2)) / 2, y + 2, 2, '#c4202e'); for (let j = 0; j < 3; j++) for (let i = 0; i < 7; i++) R(x + 7.5 + i * 6, y + 15 + j * 5.2, 4, 3.6, j * 7 + i < n ? '#e0737f' : '#d5c39c'); if (last) /* this is the month he is back. Not a day: nobody knows the day */ RM.icon(g, 'check', x + cw / 2, y + 21, done < .12 ? 30 : 23); };
    G.top.push((g, R) => { R(cX + 3, cY + 8, cw, ch - 5, 'rgba(23,12,30,.26)'); RM.thing(g, 'calendar', cX + cw / 2, cY + ch, cw, ch) || (R(cX, cY + 6, cw, ch - 6, INK), R(cX + 1, cY + 7, cw - 2, 13, '#d2213c'), R(cX + 1, cY + 21, cw - 2, ch - 22, '#fff8e8')); page(R, cX, cY + 22, M[Math.min(M.length - 1, k)], k >= M.length - 1 && done, gone, g);
      for (const l of leaves) { const t = G.t - l.t, z = Math.max(.3, 1 - t * .9); if (t > .62) continue; g.save(); g.translate(cX + cw / 2 + t * l.v, cY + 38 + t * t * 260 - t * 30); g.rotate(t * l.v * .03); g.scale(z, z); g.globalAlpha = Math.min(1, (.62 - t) * 5); R(-cw / 2 + 2, -17, cw - 4, 34, INK); R(-cw / 2 + 3, -16, cw - 6, 32, '#fff3dc'); page(R, -cw / 2, -17, l.m, 0, 21, g); g.restore(); } });
    G.say(function* () {
      yield .35; G.say(function* () { for (let i = 0; i < 9; i++) { doc.act = i & 1 ? 'mWrapA' : 'mWrapB'; yield .14; } doc.act = null; doc.base = 'mWrapA'; }()); { const q = { get w() { return w; }, set w(v) { w = v; } }; G.slide(q, 'w', 1, 1.3); } yield .2;
      /* the days are crossed off, and a month that is over is torn off */ const all = M.length - 1 + DUE, T = calm() ? .02 : .95 + M.length * .17; let t = 0, tock = 0; while (t < T) { yield 1 / 30; t += 1 / 30; const u = ease(Math.min(1, t / T)), at = u * all, m_ = Math.min(M.length - 1, Math.floor(at)); if (m_ > k) { if (!calm()) leaves.push({ t: G.t, m: M[k], v: (k & 1 ? 1 : -1) * (70 + hash(k, 1) * 40) }); k = m_; fx('flip'); } gone = Math.round((at - k) * 21); if (t >= T || t - tock > .09) { tock = t; o.count(Math.min(1, t >= T ? 1 : u)); } } gone = Math.round(DUE * 21);
      done = .01; G.scripts.push({ step(h) { done += h; if (done > 1) this.over = true; }, over: false }); fx('stamp'); m.base = 'sit'; yield .3; o.say(); yield .7; o.land(); }()); }
};

/* MONEY, on your own floor and with your own crowd. The owner of the club opens a sack, and it goes up into your cash */
KIND.purse = {
  on: 'arena',
  go: (G, d, o) => {
    const O = G.O, B = G.man(d.boss, -56, .2, 'idle', 3), L = d.men.slice(0, 5).map((k, i) => G.man(k, [8, 44, 78, -88, 112][i], [.15, .21, .14, .12, .22][i], 'clap', i === 3 ? 3 : 5)), sk = { x: -14, d: .33 }; let open_ = 0; const air = [];
    G.thing(sk.d, (g, R) => { const X = G.x(sk.x, sk.d), Y = G.y(sk.d); C.shadow(g, X, Y, 22); RM.put(g, open_ ? 'sack_open' : 'sack', X, Y); void R; });
    G.top.push(g => { const X = G.x(sk.x, sk.d), Y = G.y(sk.d) - 46, X1 = O.cam + G.W / 2 - 26 / G.st.k * 1.4, Y1 = 36 / G.st.k; for (const c of air) { const u = (G.t - c.t) / .62; if (u < 0 || u >= 1) continue; const e = ease(u); coin(g, lerp(X, X1, e) + Math.sin(u * Math.PI) * c.s, lerp(Y, Y1, e) - Math.sin(u * Math.PI) * 12, Math.abs(Math.cos(G.t * 13 + c.s)) * .6 + .4); } });
    G.say(function* () {
      yield .3; B.act = 'mRead'; fx('flip'); yield .25; open_ = 1; fx('link'); G.pop(G.x(sk.x, sk.d), G.y(sk.d) - 46, 12, ['#ffc83a', '#fff0b0'], { v: 84, s: .45, up: 1, g: 200 }); B.act = 'cheerB'; L.forEach(m => { m.base = 'cheer'; }); O.cheer = 6; O.wave(O.pj(0, .5)[0], 1); fx('cheer'); yield .12;
      const n = calm() ? 1 : 12; for (let i = 0; i < n; i++) { air.push({ t: G.t, s: (hash(i, 3) - .5) * 90 }); const k = i + 1; G.say(function* () { yield calm() ? .01 : .6; fx('coin', i); o.cash(k / n); }()); yield .085; } yield calm() ? .1 : .55; B.act = null; B.base = 'clap'; L.forEach(m => { m.base = 'clap'; }); G.rain([d.at.club.c, d.at.club.t, '#fff6e2'], 26); fx('win'); o.bubble(B, d.quote && d.quote.t); yield .25; o.say(); yield .5; o.land(); }()); }
};

/* ---------- ONE MOMENT ---------- */
/* ?moments=off: the checks of everything else go past them (tools), by the key that leaves him where he was */
const OFF = /[?&]moments=off\b/.test(location.search);
let up = 0; const esc = t => REVEALS.E(t), full = k => !(window.PACE && !PACE.full('m.' + k));
/* the owner's pictures of the things in it come first: they are asked for early (moments-play.js), so there is nothing to wait for but on a slow net the first time. Meanwhile nothing else can be touched */
async function play(kind, d) { if (!OFF && ART_MAP.things && !ART.ready('things')) { const l = [...document.getElementById('app').children].filter(e => !e.inert); l.forEach(e => { e.inert = true; }); await Promise.race([ART.load('things'), new Promise(r => setTimeout(r, 1500))]); l.forEach(e => { e.inert = false; }); } return play_(kind, d); }
function play_(kind, d) {
  if (OFF) return Promise.resolve((d.keys || [{ id: 'on' }])[0].id);
  return new Promise(res => {
    const app = document.getElementById('app'), Q = KIND[kind], first = full(kind), e = document.createElement('section'), keys = d.keys || [{ id: 'on', t: 'Go on' }], B = d.bar, N = d.num; e.className = `mo mo-${kind}`; e.setAttribute('role', 'dialog'); e.setAttribute('aria-modal', 'true'); e.setAttribute('aria-label', d.title); const under = [...app.children]; under.forEach(q => { q._in = q.inert; q.inert = true; }); up++;
    e.innerHTML = `<div class="mo-st" data-low="0">${d.cash ? `<div class="mo-hud">${K.ic('coin', 1.6)}<b>${esc(d.cash.say(d.cash.from))}</b></div>` : ''}<div class="mo-b" hidden></div></div><div class="mo-dn"><div class="mo-w">${B ? `<div class="mo-bar" style="--c:${B.c}">${B.icon}<div><p><b>${esc(B.n)}</b><span class="mo-lv"><em>${esc(B.was)}</em></span></p><span class="mo-tr"><i style="width:${B.from * 100}%"></i></span></div></div>` : ''}${d.count ? `<div class="mo-cnt" style="visibility:hidden">${d.count.pre ? `<span>${esc(d.count.pre)}</span>` : ''}<b>0</b><span>${esc(d.count.l)}</span></div>` : ''}<div class="mo-tx" aria-live="polite"></div></div><div class="foot mo-ft">${keys.map((k, i) => i === keys.length - 1 ? K.go(esc(k.t), k.s ? esc(k.s) : '', '', `data-mo="${k.id}"`) : `<button class="k quiet" data-mo="${k.id}">${esc(k.t)}</button>`).join('')}</div></div>`; app.append(e);
    const $ = s => e.querySelector(s), btn = [...e.querySelectorAll('[data-mo]')]; btn.forEach(b => { b.disabled = true; b.dataset.pace = 0; }); $('.mo-st').dataset.low = $('.mo-dn').offsetHeight; const G = stage($('.mo-st'), Q, d); if (B || d.count) { $('.mo-dn').classList.add('on'); G.lift = 0; }
    const near = m => { const [x, y] = G.scr(G.x(m.x, m.d), G.y(m.d) - 72 - (m.up || 0)); return { x, y }; }; let over = 0, seen = B ? B.from : 0;
    const o = {
      bubble: (m, t) => { if (!t) return; G.slide(G, 'lift', 0, .3); const b = $('.mo-b'), q = near(m), w = $('.mo-st').clientWidth; b.textContent = t; b.hidden = false; const bw = Math.min(w - 24, b.offsetWidth), l = clamp(q.x - bw / 2, 12, w - 12 - bw); b.style.left = l + 'px'; b.style.top = Math.max(d.cash ? 64 : 8, q.y - b.offsetHeight - 8) + 'px'; b.style.setProperty('--t', clamp(q.x - l, 18, bw - 18) + 'px'); b.classList.add('on'); },
      hush: () => { $('.mo-b').hidden = true; }, say: () => { G.slide(G, 'lift', 0, .3); $('.mo-tx').innerHTML = `${d.over ? `<small>${esc(d.over)}</small>` : ''}<h2>${esc(d.title)}</h2>${d.line ? `<p>${esc(d.line)}</p>` : ''}${N ? `<div class="mo-n"><span>${esc(N.l)}</span><i>${esc((N.say || String)(N.from))}</i><u></u><b class="nn">${esc((N.say || String)(N.from))}</b></div>` : ''}`; $('.mo-tx').classList.add('on'); $('.mo-dn').classList.add('on'); if (N) setTimeout(() => tick($('.nn'), N.from, N.to, N.say, 620).then(() => { const b = $('.nn'); if (b && N.good != null) b.classList.add(N.good ? 'up' : 'dn'); }), calm() ? 0 : 260); },
      feed: k => { if (!B) return; const to = k < 2 ? lerp(B.from, .92, (k + 1) / 2) : B.to, was = seen; seen = to; fill($('.mo-tr'), { from: was, to: Math.min(1, to) }, 240); }, level: () => { const q = $('.mo-lv'); q.innerHTML = `<em class="new">${esc(B.now)}</em>`; $('.mo-bar').classList.add('won'); },
      count: u => { if (!d.count) return; const q = $('.mo-cnt b'); q.parentNode.style.visibility = ''; q.textContent = Math.round(d.count.to * u); q.classList.remove('hit'); void q.offsetWidth; q.classList.add('hit'); }, cash: u => { const q = $('.mo-hud'), b = q.querySelector('b'); b.textContent = d.cash.say(Math.round(lerp(d.cash.from, d.cash.to, u))); q.classList.remove('hit'); void q.offsetWidth; q.classList.add('hit'); },
      land: () => { e.dataset.land = 1; btn.forEach(b => { b.dataset.pace = 1; setTimeout(() => { b.disabled = false; delete b.dataset.pace; if (b.classList.contains('go') && document.activeElement === document.body) b.focus({ preventScroll: true }); }, 450 / U.base); }); } };
    btn.forEach(b => b.addEventListener('click', () => { if (over) return; over = 1; fx('tap'); if (window.PACE) PACE.saw('m.' + kind); under.forEach(q => { q.inert = q._in; }); up--; e.classList.add('bye'); setTimeout(() => { e.remove(); /* the pictures go back at once, a phone has little room for them (PPL.wipe) */ PPL.wipe(e); for (const c of [G.bg, ...(G.O && G.O.back || [])]) if (c) c.width = c.height = 0; if (!up) RM.free(); }, calm() ? 0 : 180); res(b.dataset.mo); }));
    PPL.warm(G.men.map(m => m.kit), ['idle'], [4], PPL.fineOf(G.st.fine)); Q.go(G, d, o); let last = 0; const f = t => { if (!e.isConnected) return; const dt = last ? Math.min(.05, (t - last) / 1000) : .0001; last = t; G.draw(MOMENT.hold ? 0.0001 : dt * U.base / (first ? 1 : QUICKER)); requestAnimationFrame(f); }; G.draw(.0001); requestAnimationFrame(f); MOMENT.now = { G, e, kind, step: s => { for (let i = 0; i < Math.round(s * 60); i++) G.draw(1 / 60 + 1e-5); } };
  });
}
window.MOMENT = { play, tick, fill, fly, KIND, QUICKER, get on() { return up > 0; } };
})();
