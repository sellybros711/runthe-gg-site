/* RING CHASERS: THE BIG NIGHTS. The trophy handed over on the floor and the Finals MVP, ring night, and the day a man who won it here comes back.
   Every one is told on the same stage: your building (or the one it was won in), its crowd, the real men in that night's shirts, and a table in the middle of the floor. Nothing here decides anything: who won, who was on the team and who was the best man is in the save before the first frame.
     SCENES.title(next)   the trophy, then the Finals MVP. Once for every title: S.po.cer says it has been told
     SCENES.number(next)  a number goes up. One a night, and never on a night that has rings
     SCENES.passed(next)  one of yours who still plays has earned his. Once for a man
     SCENES.night(next)   in front of a big night at home: the rings, the season after a title, or a ring for a man who came back in another shirt. Calls next at once when there is nothing to tell
   HOW IT GOES ON. A scene is a list of beats. There is no key until a beat has landed, and it takes no tap for the first half second (WAIT). S.scn remembers which kinds have been told in full: after that they are shorter, never instant. Killed in the middle, it begins again, and nothing is given twice */
(function () {
const X = SIM, U = UI, K = PARTS, A = AWARDS, R = RECORDS, C = COURT, FL = window.FLOW, { $, on, show, pic, flow } = U, { E } = REVEALS, { Script, ease, clamp } = MOTION, last = R.last, mix = K.mix, wordW = HOME.wordW;
const WAIT = 450, HELD = 34, TOP = 27, TZ = 34;   // how high a trophy is, how high the table is, and how far down the floor it stands
const full = k => !(U.S.scn && U.S.scn[k]), told = k => { U.S.scn = { ...U.S.scn, [k]: 1 }; };

/* THE STAGE. o: { t: whose building (nothing: yours), dark: the lights are down, seats: how full } */
function stage(o) {
  const S = U.S; U.at('club'); flow(true); U.full(true); U.sp = 1; const host = o.t ? { ...S, club: KITS.house(o.t, U.city(o.t), S.year), house: ARENA.theirs(o.t, S.year), vow: null } : S;
  const p = show('live scn', `<div class="st"></div><section class="mat pym scp"><div class="cm"><span id="cf"></span><p><small id="cw"></small><span id="cs"></span></p></div><div class="sca" id="sca"></div></section><div class="foot" id="ft"></div>`, 'fade'), el = $('.st', p), dp = window.devicePixelRatio || 1, st = C.stage(el, Math.max(1, Math.floor(Math.min(1.5, el.clientHeight / 330) * dp) / dp)) /* a short phone still has the whole building in it */, O = C.arena(st, host, o.seats || 1, S.n + 7, KITS.crowd(S.club, S.year)) /* the ones who are still there are yours */, ck = MOTION.clock(), z = PPL.fineOf(st.fine);
  const G = { S, p, st, O, z, men: [], scripts: [], things: [], eye: 0, focus: null, dark: o.dark ? 1 : 0, dim: o.dark ? 1 : 0, spot: null, sx: 0, sz: 0, said: 9, long: 0, mouth: null, t: 0, live: () => U.page === p };
  G.man = (kit, x, zz) => { const m = new C.Man(kit, x, C.D(zz)); m.look = [x, 3]; m.zone = 3; G.men.push(m); return m; }; G.say = g => { const s = new Script(g); G.scripts.push(s); return s; };
  G.walk = (m, x, zz, v) => { m.look = null; m.go(x, C.D(zz), v || 78); }; G.there = m => () => m.far() < 7;
  G.speak = s => { const e = $('#cs', p); e.textContent = s; e.classList.remove('fresh1'); void e.offsetWidth; e.classList.add('fresh1'); G.said = 0; G.long = Math.min(3, .4 + s.length / 21); };
  G.card = h => { $('#sca', p).innerHTML = h; U.fill(); }; G.voice = (kit, who) => { $('#cw', p).textContent = who; G.mouth = A.closeUp(kit, $('#cf', p), 58); G.kit = kit; };
  /* the key: only when there is something to leave, and not for the tap that was on its way */
  G.key = (word, sub, fn) => { const f = $('#ft', p); f.innerHTML = K.go(word, sub || '', 'next', 'data-on'); const t0 = performance.now(); let gone = 0; on('[data-on]', () => { if (gone || performance.now() - t0 < WAIT) return; gone = 1; f.innerHTML = ''; fn(); }, p); };
  G.roar = (s, x) => { O.cheer = Math.max(O.cheer, s); O.wave(O.pj(x || 0, .5)[0], 1); FXS.fx('cheer'); };
  /* a thing on the table or in a man's hands. It goes from one to the other, it is never put there */
  G.thing = (k, x) => { const q = { k, x, m: null, e: 0, c: TROPHY.trophy(k, HELD * z) }; G.things.push(q); return q; };
  const at = q => { const [tx, ty] = O.pj(q.x, C.D(TZ), TOP); if (!q.m) return [tx, ty]; const m = q.m, h = PPL.hand(m.kit, m.pose(), m.f, 'a'), [x, y] = O.pj(m.rx, m.rd, h[2] * Math.cos(.42) + m.rup - 4), e = ease(q.e); return [tx + (x + h[0] - tx) * e, ty + (y - ty) * e - Math.sin(e * Math.PI) * 5]; };
  /* the table: a cloth in the club's color to the floor, with its edge in the other one */
  const table = g => { const [x, y] = O.pj(0, C.D(TZ)), w = o.wide || 34, F = (a, b, c, d, f) => { g.fillStyle = f; g.fillRect(Math.round(x) + a, Math.round(y) + b, c, d); }, c = S.club.c; F(-w - 2, 0, w * 2 + 4, 3, 'rgba(30,14,30,.3)'); F(-w - 1, -TOP - 1, w * 2 + 2, TOP + 2, '#17112e'); F(-w, -TOP, w * 2, TOP, c); for (let i = 0; i < w * 2; i += 9) F(-w + i, -TOP + 4, 3, TOP - 4, mix(c, '#17112e', .26)); F(-w, -TOP, w * 2, 3, mix(c, '#ffffff', .35)); F(-w, -4, w * 2, 2, S.club.t); };
  const night = g => { if (G.dim < .02) return; const W = st.W + 4, H = st.H + 4, a = G.dim, X0 = st.snap(O.cam) - 2; /* the lights are down, all but one. Its edge is in steps, like every other light here */ const [cx, cy] = O.pj(G.sx, C.D(G.sz)); for (const [r, d] of [[1, .3], [1.22, .3], [1.5, .34]]) { g.fillStyle = `rgba(10,6,26,${(d * a).toFixed(3)})`; const w = 62 * r, h = 21 * r, up = 96 + 14 * r; for (let y = -2; y < H; y += 2) { const v = y > cy ? (y - cy) / h : y > cy - up ? 0 : 9, q = y < cy - up ? w * .55 * r * (.35 + .65 * Math.max(0, y) / Math.max(1, cy - up)) : v < 1 ? w * Math.sqrt(1 - v * v) : 0, l = Math.round(cx - q), rr = Math.round(cx + q); if (l > X0) g.fillRect(X0, y, l - X0, 2); if (rr < X0 + W) g.fillRect(Math.max(X0, rr), y, X0 + W - Math.max(X0, rr), 2); } } };
  U.loop(p, dt => { const a = ck.run(dt, h => { G.t += h; G.said += h; for (let i = G.scripts.length - 1; i >= 0; i--) { G.scripts[i].step(h); if (G.scripts[i] && G.scripts[i].over) G.scripts.splice(i, 1); } const walk = G.men.filter(m => m.moving && !m.set); if (walk.length > 1) MOTION.room(walk, h, O.DP); else for (const m of walk) m.ox = m.oy = 0; for (const m of G.men) { if (!m.moving) m.ox = m.oy = 0; m.step(h, O.DP); } for (const q of G.things) q.e = q.m ? Math.min(1, q.e + h * 3) : 0; G.dim += clamp(G.dark - G.dim, -h * 1.4, h * 1.4); if (G.spot) { const m = G.spot; G.sx += (m.x - G.sx) * Math.min(1, h * 6); G.sz += (C.Z(m.d) - G.sz) * Math.min(1, h * 6); } });
    for (const m of G.men) m.view(a); O.draw(dt, G.men, null, { eye: G.eye, alpha: a, focus: G.focus, over: g => { const tb = C.D(TZ), front = G.men.filter(m => m.rd > tb).sort((x, y) => x.rd - y.rd), held = m => { for (const q of G.things) if (q.m === m) { const [x, y] = at(q), w = q.c.width / z, t = q.c.height / z; g.drawImage(q.c, st.snap(x - w / 2), st.snap(y - t), w, t); } }; for (const m of G.men) if (m.rd <= tb) held(m); if (o.table !== 0) table(g); held(null); if (G.on) G.on(g, O); for (const m of front) { const [x, y] = O.pj(m.rx, m.rd); PPL.put(g, m.kit, m.pose(), m.f, x, y, { up: m.rup, noball: 1 }); held(m); } night(g); if (G.after) G.after(g, O); } }); if (G.mouth) G.mouth(PPL.lips(G.said, G.long)); });
  return G;
}
/* two rows behind the table, the best men in front and in the middle */
const ROW = [[-44, -6], [44, -6], [-84, 0], [-22, -62], [22, -62], [-66, -56], [66, -56], [-106, -48], [106, -48], [0, -108], [-44, -104], [44, -104], [-88, -98]];
const best = l => l.slice().sort(X.byO), town = S => S.club.city;

/* ---------- TITLE NIGHT ---------- */
function title(next) {
  const S = U.S, po = S.po, n = po && po.rounds[po.rounds.length - 1]; if (!n || po.cer || !po.champ.me) return next(); U.spot({ k: 'champs' }); U.save();
  const long = full('title'), F = A.finalsMvp(S), g = n.g.length - 1, home = X.hosts({ seed: po.rank }, n.opp, g), N = U.tonight(n.opp.t, !home), uk = home ? N.home : N.away, boss = HALL.boss(S.n), men = best(S.roster).slice(0, 13), G = stage({ t: home ? null : n.opp.t, seats: home ? 1 : .4 }), { O } = G, fs = n.g[g].s, who = m => U.wear(m, uk);
  const L = men.map((m, i) => { const a = G.man(who(m), ROW[i][0] * 1.7 + (i % 2 ? -30 : 30), ROW[i][1] - 6); a.m = m; a.base = 'cheer'; return a; }), cap = L.find(a => !F || a.m.i !== F.i) || L[0], mvp = F && L.find(a => a.m.i === F.i), B = G.man(boss, MOTION.calm ? 74 : 250, 26), cup = G.thing('title', mvp ? -14 : 0), mv = mvp ? G.thing('fmvp', 16) : null;
  PPL.warm([[[cap.kit, mvp && mvp.kit].filter(Boolean), ['reachUp', 'refGood', 'chest', 'cheerA', 'cheerB'], [4], true]], null, null, G.z); G.voice(boss, `Commissioner ${last(A.LEADER)}`); O.party([S.club.c, S.club.t, '#fff6e2']); G.roar(long ? 9 : 5); G.card(`<small class="aw0">${S.year} to ${S.year + 1}</small><h2 class="pop">Champions!</h2>`);
  O.info = { s: fs, home: home ? 0 : 1, kits: [uk.c, (home ? N.away : N.home).c], roar: () => 1, clock: () => '0:00', q: () => 4, left: () => 0, over: () => true };   // the board still says how it ended
  const over = () => { po.cer = 1; told('title'); U.save(); next(); }, back = m => { m.base = 'cheer'; m.act = null; }, near = () => L.forEach((a, i) => { if (a === cap) return; a.base = 'clap'; G.walk(a, ROW[i][0], ROW[i][1], 64); G.say(function* () { yield [G.there(a), 3]; a.look = [a.x, 3]; }()); });
  const take = function* (m, q, line) { m.base = 'idle'; m.act = null; G.walk(m, q.x, TZ - 17, 74); yield [G.there(m), 3.4]; m.look = [m.x, 3]; yield .3; m.act = 'chest'; yield .22; q.m = m; yield long ? .8 : .45; G.focus = m; O.zoom = MOTION.calm ? 0 : .34; m.act = 'refGood'; yield .16; if (line) line(); FXS.fx('win'); G.roar(9); L.forEach(a => { if (a !== m) back(a); }); yield long ? 2.4 : 1.4; };
  G.say(function* () {
    near(); B.base = 'idle'; G.walk(B, 74, 26, 84); yield [G.there(B), 4]; B.look = [cap.x, .5]; G.speak(`${town(S)}, ${S.titles > 1 ? 'you did it again' : 'you did it'}.`); yield long ? 2.2 : 1; G.speak('Come and get it.'); yield long ? .9 : .4;
    yield* take(cap, cup, () => { G.card(`<small class="aw0">${S.year} to ${S.year + 1}</small><h2 class="pop">Champions!</h2><p class="mut">${E(cap.m.n)} lifts the trophy.</p>`); });
    if (!mvp) { G.key('Go on', '', over); return; }
    G.key('Finals MVP', 'Who is it?', () => G.say(function* () {
      O.zoom = 0; G.focus = null; cap.look = [cap.x, 3]; cap.base = 'idle'; cap.act = null; /* it goes with him, over to the side */ cap.lifts = 1; cap.base = 'refGood'; G.walk(cap, -76, 12, 42); L.forEach(a => { if (a !== cap) { a.base = 'clap'; } });
      G.card(`<small class="aw0">Finals MVP</small><h2>Who is it?</h2>`); G.speak('One more thing.'); yield long ? 2.4 : 1.1; cap.look = [cap.x, 3]; G.speak(`${F.n}.`);
      G.card(`<small class="aw0">Finals MVP</small><h2 class="pop">${E(F.n)}</h2><p class="scs">${F.line.map(([v, k]) => `<b>${v}</b><small>${k}</small>`).join('')}</p>`); FXS.fx('stamp'); yield* take(mvp, mv); G.key('Go on', '', over);
    }()));
  }());
}

/* ---------- RING NIGHT, and THE RETURN: a man, a box, a ring. o: { y: which title, men: [{ i, n, kit }], back: he plays for them now } ---------- */
const owed = S => { const H = R.hall(S), W = H.won_ || []; const l = W[W.length - 1]; if (l && !l.done && l.y === S.year - 1) { const men = l.men.map(q => S.roster.find(m => m.i === q.i)).filter(m => m && !l.got.includes(m.i)); if (men.length) return { l, men: best(men).reverse(), y: l.y }; } return null; };
/* a man who won it here, and plays for tonight's club, and has not had his. The oldest title first, one man a night */
const back = (S, t) => { for (const l of R.hall(S).won_ || []) for (const q of l.men) if (!l.got.includes(q.i) && !S.roster.some(m => m.i === q.i)) { const m = X.clubMen(S, t).find(m => m.i === q.i); if (m && !m.out) return { l, men: [m], y: l.y, back: t }; } return null; };
const HOMECOMING = 120;   // new fans, when one of the old ones is given his
function night(next) {
  const S = U.S, o = owed(S) || (S.now && back(S, S.now.big)); if (!o) return number(next);   // a big night is always at home
  const kind = o.back ? 'return' : 'ring', long = full(kind), t = o.back, uk = KITS.of(S.club, S.year).home, tk = t && U.tonight(t).away, rg = TROPHY.rings(S).find(q => q.y === o.y) || TROPHY.rings(S).pop(), cl = rg.cl, G = stage({ dark: 1, wide: 18 }), { O } = G, coach = PPL.bossOf(U.coach(), S.year, uk, 0), line = o.men.slice(-13), sm = innerHeight < 740, Z0 = sm ? 74 : 92; TROPHY.nights();
  const L = line.map((m, i) => { const a = G.man(t ? U.away(m, t, tk) : U.wear(m, uk), t ? (MOTION.calm ? -60 : -230) : -58 - (i % 4) * 34, t ? 20 : -78 + Math.floor(i / 4) * 34); a.m = m; a.base = 'idle'; return a; }), HC = G.man(coach, 40, 22); HC.base = 'idle'; if (t) S.roster.filter(m => o.l.men.some(q => q.i === m.i)).slice(0, 6).forEach((m, i) => { const a = G.man(U.wear(m, uk), 78 + (i % 3) * 32, -60 + Math.floor(i / 3) * 40); a.base = 'clap'; a.pal = 1; });
  /* the number on his back tonight. He may have worn another one the year they won */
  const worn = m => { const k = L.find(a => a.m === m).kit; return PPL.wears(k.no, k.look); };
  const cell = d => pic(TROPHY.box(d ? 'open' : 'closed', Z0, d, cl), Z0), face = (m, d) => `<div class="rgn"><span class="rbx">${d ? `<i class="rglit">${pic(TROPHY.light(Z0 * 1.2), Z0 * 1.2)}</i>` : ''}${cell(d)}</span><span><small class="aw0">${o.y} to ${o.y + 1} champions</small><h2>${E(m.n)}</h2><b>#${E(worn(m))}</b></span></div>`;
  G.voice(coach, S.coach); G.spot = HC; G.sx = 0; G.sz = 20; G.card(`<h2>Ring night</h2><p class="mut">${t ? `${E(o.men[0].n)} is back in ${E(town(S))}.` : `${line.length} ${line.length === 1 ? 'ring' : 'rings'} tonight.`}</p>`); G.speak(t ? 'He won it here. This is his.' : 'We have something for you.');
  /* it goes up where it can be seen by everybody */
  let up = 0, going = 0; /* it comes up bigger and is as small as the others when it is there: the same picture in the same place as in the game after it (RECORDS.hang) */ const to = t ? null : O.rehang('b'); G.after = g => { if (!going || o.l.done) return; const H_ = O.hang; up = MOTION.calm ? 1 : Math.min(1, (G.t - going) / 3.2); const e = ease(up), k = 1 + .7 * (1 - Math.min(1, e * 2)), { w, h, x: x1, y: y1 } = H_.slot, cx = O.pj(0, .5)[0], far = x1 + w / 2 - cx, x = cx + Math.sign(far) * Math.min(Math.abs(far), 130) * (1 - e) + far * e /* straight up on its own side, never over the board */, y0 = O.pj(0, C.D(-60))[1] - 70, y = y0 + (y1 - y0) * e, a = (w / 2 - Math.round(w * .1)) * k; g.fillStyle = '#c9b98a'; g.fillRect(st_(x - a), 0, 1, Math.max(0, y + 1)); g.fillRect(st_(x + a - 1), 0, 1, Math.max(0, y + 1)); g.imageSmoothingEnabled = k > 1; g.drawImage(H_.pic, st_(x - (w / 2 + 2) * k), st_(y), (w + 4) * k, h * k); g.imageSmoothingEnabled = false; }; const st_ = v => G.st.snap(v);
  const done = () => { for (const m of line) if (!o.l.got.includes(m.i)) o.l.got.push(m.i); if (!t) { o.l.done = 1; O.rehang(); } else S.fans += HOMECOMING; told(kind); U.save(); };
  G.say(function* () {
    yield long ? 2.2 : 1.2;
    for (const [k, a] of L.entries()) {
      const star = k === L.length - 1, slow = long ? star ? 1.5 : 1 : star ? 1 : .55; G.card(face(a.m)); G.speak(star && !t ? `And ${a.m.n}.` : `${a.m.n}.`); G.spot = a; G.walk(a, 0, 8, t ? 96 : 104); yield [G.there(a), 4]; a.look = [a.x, 3]; yield .35 * slow; FXS.fx('hot'); G.card(face(a.m, rg.d)); $('.rbx', G.p).classList.add('open'); a.play(star ? 'flex' : 'pump'); G.roar(star ? 6 : 2.4, a.x); if (star) { G.focus = a; O.zoom = MOTION.calm ? 0 : .3; if (!t) HC.act = 'clapA'; } yield 1.5 * slow + (star ? .9 : 0);
      if (!star) { a.base = 'clap'; const n = k; G.walk(a, 66 + (n % 4) * 32, -78 + Math.floor(n / 4) * 34, 92); G.say(function* () { yield [G.there(a), 4]; a.look = [a.x, 3]; }()); yield .25; }
    }
    G.dark = 0; O.zoom = 0; G.focus = null; O.party([cl.c, cl.t, '#fff6e2']); FXS.fx('win'); L.forEach(a => { a.base = 'cheer'; }); G.men.forEach(a => { if (a.pal) a.base = 'cheer'; }); G.roar(9);
    if (t) { G.card(face(a_().m, rg.d)); done(); G.speak('Now go and beat him.'); yield long ? 1.6 : .9; G.key('Play the game', `${U.num(HOMECOMING)} new fans`, next); return; }
    G.card(`<small class="aw0">${o.y} to ${o.y + 1}</small><h2 class="pop">The banner goes up</h2><p class="mut">${S.titles > 1 ? `That is ${S.titles} of them.` : 'The first one.'}</p>`); going = G.t; G.speak('Look up.'); yield long ? 3.4 : 2.4; done(); G.key('Play the game', `${U.city(S.now.big)} is here`, next);
  }()); const a_ = () => L[L.length - 1];
}
/* ---------- A NUMBER GOES UP: a man who played for us long and well, and has stopped, the season after (who and when: due, in records.js). One a night. You are asked once. Then the building is his: he walks out in a suit, his shirt with his name and number goes up to the roof, and it is still there when the game begins ---------- */
/* what the club owner says of him, by temper. The man himself never speaks, here or when he passes the bar: a real player is given no words that we made up. He waves, points at the crowd and has a hand on his chest */
const OF = { patient: 'We waited years for a man like {last}. He was worth it.', hasty: 'I wanted to win. {last} wanted it more.', tight: 'I paid {last} a lot. Best money I ever spent.', stars: 'They came to see {last}. So did I.' };
/* his back: the shirt with his name over the number. px: how wide */
const plainly = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ı/g, 'i').replace(/ø/g, 'o').replace(/đ/g, 'd').replace(/ł/g, 'l').toUpperCase();
function backOf(u, n, no, px) { const E = LOGO.plainShirt(u, no, px), c = PPL.cv(E.width, E.height), g = c.getContext('2d'); g.putImageData(E, 0, 0); const t = plainly(n), G_ = HOME.glyphs(t), w = Math.min(px * .62, G_.length * px / 44), d = w / G_.length, h = Math.max(d, px / 56), x0 = (E.width - w) / 2, y0 = E.height * .27; g.fillStyle = u.n; G_.forEach((q, i) => q.forEach((v, j) => { if (v) { const a = Math.round(x0 + i * d), b = Math.round(y0 + j * h); g.fillRect(a, b, Math.round(x0 + (i + 1) * d) - a, Math.round(y0 + (j + 1) * h) - b); } })); return c; }
/* THE SHIRT OVER THE CIRCLE, and what he earned coming in one thing at a time: the board names it, its trophy lands on the floor in front of him and his lamps come on, until all of them burn. Both nights below are built on it. S: { sh: his shirt (1 there, 2 on its way up, 3 down off its lines and into the owner's hands, 0 none), at: when it left, tr: the trophies on the floor } */
const KIND = { mvp: 'mvp', fmvp: 'fmvp', t: 'title' }, SAYS_ = { s: (h, n) => R.plural(h.s, 'season'), t: h => R.plural(h.t, 'title'), pk: h => R.plural(h.pk, 'All-Star season'), aw: (h, n) => R.plural(n, 'more award'), top: (h, n) => n > 1 ? 'Most points for the club' : 'Top three in club points', fmvp: h => R.plural(R.count(h, 'fmvp'), 'Finals MVP'), mvp: h => R.plural(R.count(h, 'mvp'), 'MVP') };
/* the shirt as it goes up and as it hangs, as sharp as the screen */ const hungShirt = (u, h, n) => backOf(u, last(h.n), String(h.no), Math.round(52 * n));
function shirted(G, h, his, long) {
  const { O } = G, no = String(h.no), fam = last(h.n), big = hungShirt(his, h, G.z), Q = { sh: 1, at: 0, tr: [], rise: long ? 4.6 : 3, ghost: 0 }, s_ = v => G.st.snap(v), H = R.hall(U.S); O.rehang('s');
  Q.card = (t, sub) => `<div class="numc">${pic(backOf(his, fam, no, 68 * 3), 68)}<div><small class="aw0">Club record book · ${h.y0} to ${h.y1 + 1}</small><h2>${E(h.n)}</h2>${t ? `<p>${t}</p>` : ''}</div></div>${sub || ''}`;
  /* its place under the roof, with the others: where it hangs in every game after this (RECORDS.hang) */
  const line = (g, x, w, y) => { g.fillStyle = '#c9b98a'; for (const k of [-.25, .25]) g.fillRect(s_(x + w * k), 0, 1, Math.max(0, y + 2)); };
  G.after = g => {
    for (const q of Q.tr) { const e = MOTION.calm ? 1 : Math.min(1, (G.t - q.t) / .42), [x, y] = O.pj(q.x, C.D(40)), w = q.c.width / G.z, t = q.c.height / G.z, up = (1 - e * e) * 150, sq = e < 1 ? 1 : 1 - .16 * Math.max(0, 1 - (G.t - q.t - .42) / .16); g.fillStyle = 'rgba(16,8,26,.38)'; g.fillRect(s_(x - w * .4 * e), s_(y - 1), w * .8 * e, 3); g.drawImage(q.c, s_(x - w / 2), s_(y - t * sq - up), w, t * sq); }
    const { slot } = O.hang, W1 = slot ? slot.w : 20, H1 = slot ? slot.h : 22, X1 = slot ? slot.x + W1 / 2 : 0, Y1 = slot ? slot.y : 0, [x0, y0] = O.pj(0, C.D(8)); if (Q.ghost) { const a = Math.floor(G.t * 3) & 1 ? .55 : .3; g.globalAlpha = a; g.drawImage(big, s_(X1 - W1 / 2), Y1, W1, H1); g.globalAlpha = 1; line(g, X1, W1, Y1); }
    if (!Q.sh) return; /* first out from under the big board, and then up beside it */ const go_ = Q.sh === 2 ? MOTION.calm ? 1 : Math.min(1, (G.t - Q.at) / Q.rise) : 0, ex = ease(Math.min(1, go_ / .5)), e = ease(Math.max(0, (go_ - .25) / .75)), dn = Q.sh === 3 ? MOTION.calm ? 1 : Math.min(1, (G.t - Q.at) / .9) : 0, dv = ease(dn), w = 52 - (52 - W1) * e - 26 * dv, hh = w * (28 / 26 + (H1 / W1 - 28 / 26) * e), x = x0 + (X1 - x0) * ex + 62 * dv, sway = Q.sh === 1 && !MOTION.calm ? Math.round(Math.sin(G.t * 1.7) * 2) / 2 : 0, y = y0 - 118 + (Y1 - y0 + 118) * e + dv * 74 + sway; if (!dn) line(g, x, w, y); g.imageSmoothingEnabled = w < 52; g.drawImage(big, s_(x - w / 2), s_(y), w, hh); g.imageSmoothingEnabled = false;
  };
  const board = (...l) => { O.board.card = { kit: { p: h.p, no: h.no, ...his, look: PPL.lookOf({ i: '', n: h.n, p: h.p, no: h.no }, h.y1 || U.S.year) }, no, l, t: O.board.t }; }; Q.board = board;
  /* the lamps. What he has is counted up from the record book (tally), the biggest last */
  Q.earnOf = function* (h_) {
    const t = R.tally(H, h_), L = ['s', 'top', 'aw', 'pk', 't', 'fmvp', 'mvp'].filter(k => t[k]).sort((a, b) => (a === 'mvp' || a === 'fmvp') - (b === 'mvp' || b === 'fmvp') || t[a] - t[b]), tro = L.filter(k => KIND[k]); let v = 0;
    G.card(Q.card('<span id="nw">&nbsp;</span>', `<div class="lmps" aria-label="${R.worthOf(H, h_)} points, ${R.BAR} needed">${'<i></i>'.repeat(R.BAR)}<b id="nv">0</b></div>`)); yield .5;
    for (const k of L) { const el = $('#nw', G.p), lamps = [...G.p.querySelectorAll('.lmps i')]; el.textContent = SAYS_[k](h_, t[k]); el.className = ''; void el.offsetWidth; el.className = 'pop'; board(k === 'pk' ? `${h_.pk} ALL-STAR` : k === 'top' ? t[k] > 1 ? 'TOP SCORER' : 'TOP 3 SCORER' : plainly(el.textContent)); if (KIND[k]) { Q.tr.push({ x: (tro.indexOf(k) - (tro.length - 1) / 2) * 34, t: G.t, c: TROPHY.trophy(KIND[k], 30 * G.z) }); yield .42; O.cheer = Math.max(O.cheer, 4); } FXS.fx('stamp');
      for (let n = 0; n < t[k]; n++) { v++; if (lamps[v - 1]) lamps[v - 1].className = 'on'; $('#nv', G.p).textContent = v; if (v === R.BAR) { G.p.querySelector('.lmps').classList.add('full'); FXS.fx('win'); G.roar(9); } if (v <= R.BAR + 3) yield long ? .13 : .07; } yield long ? .62 : .28; }
    $('#nv', G.p).textContent = v; yield long ? .7 : .4;
  };
  Q.earn = () => Q.earnOf(h); return Q;
}
/* the men of today stand along the floor for him */
const along = (G, uk, not) => best(G.S.roster.filter(q => !q.out && q.i !== not)).slice(0, 8).forEach((q, k) => { const a = G.man(U.wear(q, uk), (k % 2 ? 1 : -1) * (74 + (k >> 1) * 28), -52 + (k >> 1) * 6); a.base = 'clap'; });
function number(next) {
  const S = U.S, i = R.due(S); if (!i) return passed(next); const H = R.hall(S), h = H.men[i], no = String(h.no), long = full('number'), home = KITS.of(MAKER.then(S, h.y1 || S.year), h.y1 || S.year).home, m = { i, n: h.n, p: h.p, no: h.no }, look = PPL.lookOf(m, h.y1 || S.year), suit = HALL.dressed({ p: h.p, no: +no || 0 }, look, S.club.t), boss = VOICES.ownerOf(S), fam = last(h.n), uk = KITS.of(S.club, S.year).home;
  const G = stage({ dark: 1, table: 0 }), { O } = G; G.p.classList.add('numg'); const many = (n, w) => R.plural(n, w), mvp = R.count(h, 'mvp'), fm = R.count(h, 'fmvp'), facts = [[R.num(h.s), h.s === 1 ? 'season' : 'seasons'], [R.num(h.pts), 'points'], [h.t, h.t === 1 ? 'title' : 'titles'], [mvp, mvp === 1 ? 'MVP' : 'MVPs'], [fm, fm === 1 ? 'Finals MVP' : 'Finals MVPs'], [h.pk, 'All-Star']].filter(q => q[0]);
  const stats = `<p class="scs">${facts.slice(0, 4).map(([v, k]) => `<b>${v}</b><small>${k}</small>`).join('')}</p>`, honor = [many(h.s, 'season') + ' here', h.t && many(h.t, 'title'), mvp && many(mvp, 'MVP'), fm && many(fm, 'Finals MVP')].filter(Boolean).map(q => `<span class="nw1">${q}</span>`).join(' · ');
  const keeps = S.roster.find(q => String(R.wore(S, q)) === no), A_ = G.man(suit, MOTION.calm ? -70 : -230, 8), BO = G.man(boss.kit, 62, 20), Q = shirted(G, h, home, long); A_.base = BO.base = 'idle'; G.sx = 0; G.sz = 8; G.spot = { x: 0, d: C.D(8) }; along(G, uk); G.voice(boss.kit, boss.n);
  const show_ = function* () {
    G.card(`<small class="aw0">Before the game</small><h2>${E(S.club.city)}, please stand</h2>`); G.spot = BO; G.speak(OF[boss.t].replace('{last}', fam)); yield long ? 3.4 : 2;
    G.spot = A_; Q.board(`FOR THE ${plainly(S.club.name)}`, ...facts.map(([v, k]) => `${v} ${k.toUpperCase()}`)); G.card(Q.card(honor)); G.walk(A_, 0, 8, long ? 66 : 84); FXS.fx('hot'); G.roar(6, -100); yield [G.there(A_), 5]; A_.look = [0, 3]; A_.act = 'refGood'; G.roar(9); yield long ? 2 : 1.1; A_.act = null;
    G.card(Q.card('For this club:', stats)); yield long ? 1.5 : .8; A_.act = 'point'; O.cheer = 9; yield long ? 1.5 : .8; A_.act = null; yield .2; G.speak(`Thank you, ${fam}.`); A_.act = 'chest'; yield long ? 2 : 1.2;
    G.card(`<small class="aw0">${E(h.n)}</small><h2 class="pop">Number ${no} goes up</h2>`); Q.at = G.t; Q.sh = 2; O.cheer = 9; yield Q.rise + .2;
    R.retire(S, i); told('number'); U.save(); O.rehang(); Q.sh = 0; G.dark = 0; O.party([S.club.c, S.club.t, '#fff6e2']); FXS.fx('win'); G.roar(9); G.men.forEach(a => { if (a !== A_ && a !== BO) a.base = 'cheer'; }); BO.base = 'clap'; A_.act = 'refGood'; G.card(`<small class="aw0">${E(h.n)}</small><h2 class="pop">Number ${no} is retired</h2><p class="mut">${keeps ? `${E(U.name(keeps))} keeps it while he is here. Nobody new gets it.` : 'Nobody here wears it again.'}</p>`); yield long ? 2.2 : 1.4; G.key('Play the game', `${U.city(S.now.big)} is here`, next);
  };
  if (H.up && H.up.i === i && !H.up.done) return G.say(show_());
  /* the question comes when he has been seen to earn it. No: the shirt comes down off its lines and the lights go up */
  G.say(function* () { G.speak(`Remember ${fam}?`); yield* Q.earn(); G.speak('This one is up to you.'); const c = $('#sca', G.p); c.insertAdjacentHTML('beforeend', '<p class="nq">Retire his number? It hangs here for good.</p>'); $('#ft', G.p).innerHTML = `<button class="k" data-no>Leave it</button>${K.go(`Retire #${no}`, 'Before this game', 'star', 'data-yes')}`; const t0 = performance.now(), soon = () => performance.now() - t0 < WAIT; let once = 0; U.fill();
    on('[data-no]', () => { if (once || soon()) return; once = 1; R.refuse(S, i); U.save(); $('#ft', G.p).innerHTML = ''; Q.sh = 3; Q.at = G.t; G.dark = 0; G.say(function* () { yield 1.3; next(); }()); }, G.p); on('[data-yes]', () => { if (once || soon()) return; once = 1; $('#ft', G.p).innerHTML = ''; R.agree(S, i); U.save(); G.say(show_()); }, G.p);
  }());
}
/* ---------- HE HAS EARNED IT: one of yours who passed the bar. He still plays, so nothing hangs yet: his lamps fill in front of everybody, and up on the wire is the place it will have. Once for a man, one a night ---------- */
function passed(next) {
  const S = U.S, i = R.fresh(S); if (!i) return next(); const H = R.hall(S), h = H.men[i], m = S.roster.find(q => q.i === i), long = full('earned'), uk = KITS.of(S.club, S.year).home, no = String(R.wore(S, m)), boss = VOICES.ownerOf(S), G = stage({ dark: 1, table: 0 }); G.p.classList.add('numg'); G.sx = 0; G.sz = 8;
  const A_ = G.man(U.wear(m, uk), MOTION.calm ? -60 : -230, 8), BO = G.man(boss.kit, 62, 20), Q = shirted(G, { ...h, no }, uk, long); Q.sh = 0; A_.base = BO.base = 'idle'; G.spot = A_; along(G, uk, i); G.voice(boss.kit, boss.n);
  G.say(function* () {
    G.card(Q.card('')); G.speak(`${h.n}, come out here.`); G.walk(A_, 0, 8, long ? 88 : 104); FXS.fx('hot'); G.O.cheer = 4; yield [G.there(A_), 4]; A_.look = [0, 3]; yield* Q.earnOf(h); A_.act = 'refGood'; yield long ? 1 : .6; A_.act = null; A_.look = [0, 9]; Q.ghost = 1; G.speak('Look up. That spot is yours.'); G.card(`<small class="aw0">${E(h.n)}</small><h2 class="pop">Number ${no} has earned it</h2><p class="mut">It goes up once he retires.</p>`); FXS.fx('win'); H.seen = [...(H.seen || []), i]; told('earned'); U.save(); yield long ? 2.6 : 1.5; G.key('Play the game', `${U.city(S.now.big)} is here`, next);
  }());
}
window.SCENES = { shirt: hungShirt, title, night, number, passed, owed, back, HOMECOMING };
/* the trophy comes before the page with the banner (yearend.js) */
const champs = FL.champs; FL.champs = () => title(champs);
})();
