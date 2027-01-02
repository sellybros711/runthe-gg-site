/* RING CHASERS: THE BOX. What each man has done tonight, as far as it has been SEEN.
   The game (game.js) knows how a trip ends before it is shown. So the page never reads a man's line off the game: it reads it here. A trip is handed in the moment it is
   played (took), and each piece of it is let go when it happens on the floor: the points when the ball goes in, the rebound when he has it. So the panel, the stat sheet and the score always say the same.
   On the court (panel), the stat sheet (sheet) and the cards a decision is made on (cards) are drawn here and nowhere else. tools/box.mjs holds the sums */
(() => {
const U = UI, K = PARTS, X = SIM, { $, $$, on, pic, name, city } = U, KEYS = ['pts', 'reb', 'ast', 'stl', 'blk', 'pf', 'fg', 'fga', 'tp', 'tpa', 'ftm', 'fta'], HOT = 3, r3 = k => X.GAME.THREE(k);
const take = q => { const o = { sec: q.sec || 0 }; for (const k of KEYS) o[k] = q[k] || 0; return o; };
/* the book of one night */
function book(B) {
  const men = B.G.T.map(T => T.P), seen = new Map(), owed = new Map(), all = () => men.flat(), run = new Map(); for (const q of all()) { seen.set(q, take(q)); owed.set(q, {}); run.set(q, q.run || 0); }
  const tf = [0, 0], to = [0, 0], marks = () => B.G.T.forEach((T, i) => { tf[i] = T.tf; to[i] = T.to; }); marks();
  /* one piece of a line comes true. Never more of it than the game has written down */
  const let_ = (q, k, n) => { const o = q && owed.get(q); if (!o) return; n = Math.min(o[k] || 0, n == null ? 1 : n); if (n > 0) { o[k] -= n; seen.get(q)[k] += n; O.at.push([q, k]); } };
  const paid = new Set(B.xps); const O = { at: [], fresh: [], xps: B.xps.slice(), tf, to, run, line: q => seen.get(q), hot: q => run.get(q) >= HOT, sum: (i, k) => men[i].reduce((a, q) => a + seen.get(q)[k], 0),
    took() { for (const q of all()) { const s = seen.get(q), o = owed.get(q); for (const k of KEYS) o[k] = (q[k] || 0) - s[k]; } },
    points(b, n) { if (n > 1) let_(b.sh, 'pts', n); else let_(b.fp, 'pts', 1); },
    ev(n, b) {
      if (!b) return; const s = b.sh, three = b.shot && r3(b.shot);
      if (n === 'made') { let_(s, 'fg'); let_(s, 'fga'); if (three) { let_(s, 'tp'); let_(s, 'tpa'); } let_(b.ast, 'ast'); run.set(s, (run.get(s) || 0) + 1); }
      else if (n === 'miss' || n === 'block') { if (!(b.fl && b.fl.kind === 'shot')) { let_(s, 'fga'); if (three) let_(s, 'tpa'); run.set(s, 0); } if (n === 'block') let_(b.by, 'blk'); }
      else if (n === 'steal') let_(b.by, 'stl'); else if (n === 'board') let_(b.reb, 'reb');
      else if (n === 'ftin') { let_(b.fp, 'ftm'); let_(b.fp, 'fta'); } else if (n === 'ftout') let_(b.fp, 'fta');
      if (b.xp && !paid.has(b.xp) && (b.xp.what === 'stop' ? n === 'steal' || n === 'lost' || n === 'charge' || n === 'board' : n === 'made')) pay(b.xp);
      if ((n === 'foul' || n === 'chase' || n === 'charge') && b.fl) { let_(b.fl.by, 'pf'); marks(); } else if (n === 'timeout') marks();
    },
    /* the trip is over, or all of it is: whatever nobody saw a moment for is written in now */
    flush() { for (const q of all()) { seen.set(q, take(q)); owed.set(q, {}); O.at.push([q, 'sec']); } for (const x of B.xps) if (!paid.has(x)) pay(x); marks(); }
  };
  /* the XP of a call that worked, let go like the points: when it has been seen to work */
  const pay = x => { paid.add(x); O.xps.push(x); O.fresh.push(x); };
  return O;
}
/* XP, ONE LOOK: the skill's own icon and color and the number the engine gives (SIM.called). fold: one entry a man and skill */
const SK = { S: 'shoot', I: 'inside', P: 'plays', D: 'def' }, xpOf = (sk, n) => `<em class="bxp" style="--c:${K.COL[SK[sk]]}">${K.chip(SK[sk], 18)}+${K.xp(n)} XP</em>`, fold = l => Object.values(l.reduce((a, x) => { const k = x.i + x.sk; (a[k] = a[k] || { i: x.i, sk: x.sk, n: 0 }).n += x.n; return a; }, {}));
const learned = l => l && l.length ? `<div class="lab">Your calls paid off</div><div class="mat bxl">${fold(l).map(x => { const m = U.S.roster.find(q => q.i === x.i); if (!m) return ''; const q = barOf(m, x.sk); return `<div data-pay="${m.i},${x.sk},${q.v},${q.at}"><span>${m.n}</span>${xpOf(x.sk, x.n)}${K.xpbar(q)}${K.xpnum(q, null, { bare: 1 })}</div>`; }).join('')}</div>` : '',
  /* the bar of that skill, as everywhere else. It stands where he was until the stretch is closed and the engine has given it to him. paid: then it goes to where he is now, when it is looked at */
  barOf = (m, sk) => ({ ...U.xpq(SIM.bars(U.S, m).sk[sk], K.COL[SK[sk]]), down: false }),   /* this is what he won, so it is never the red of a man who slips */
  paid_ = root => { const play = e => K.xpPlay(e, { wait: 250, at: up => FXS.fx(up > 0 ? 'coin' : 'bad') }), io = window.IntersectionObserver && !MOTION.calm && new IntersectionObserver(l => l.forEach(q => { if (q.isIntersecting) { io.unobserve(q.target); play(q.target); } }), { root: root.querySelector('.scroll'), threshold: .8 }); for (const e of root.querySelectorAll('[data-pay]')) { const [i, sk, v, at] = e.dataset.pay.split(','), m = U.S.roster.find(q => String(q.i) === i); e.removeAttribute('data-pay'); if (!m) continue; e.querySelector('.xpb,.xpw').outerHTML = K.xpbar(barOf(m, sk), { v: +v, at: +at }); io ? io.observe(e) : play(e); } };
/* THE BEST MAN SO FAR: what he scored, what he gave the others, what he took away, less the shots he missed */
const worth = l => l.pts + l.reb * .9 + l.ast * 1.3 + l.stl * 1.8 + l.blk * 1.8 - (l.fga - l.fg) * .7 - (l.fta - l.ftm) * .4;
const best = (B, K_) => B.G.T.flatMap((T, i) => T.P.map(q => ({ q, i, w: worth(K_.line(q)) }))).sort((a, b) => b.w - a.w || (a.q.m.i < b.q.m.i ? -1 : 1))[0];

/* ---------- ON THE COURT: your five on the left, theirs on the right, and what each has so far ---------- */
const shirtNo = q => U.wears(q.m);
/* A NAME IN A NARROW ROW IS NEVER CUT: as it is, then closer together, then the last name, then pressed to the width. Measured to the part of a pixel: in whole ones a name a hair too long passed, and had its end cut off */
function fitName(e, m, by) {
  const r = document.createRange(), set = (t, c) => { e.style.cssText = ''; e.textContent = t; e.classList.toggle('tt', c); r.selectNodeContents(e); return r.getBoundingClientRect().width; }, t = name(m), l = X.surname(m, by); set(t, false); e.title = t;
  const pad = parseFloat(getComputedStyle(e).paddingLeft), box = e.getBoundingClientRect().width, room = box - pad; if (!(room > 0) || set(t, false) <= room || set(t, true) <= room || set(l, false) <= room) return;
  const w = set(l, true); if (w > room) { const all = Math.ceil(w + pad) + 1; e.style.cssText = `width:${all}px;transform:scaleX(${box / all});transform-origin:0 0`; }
}
function panel(e, B, bk, kits, floor) {
  const rows = [[], []], chip = k => `--c:${k.c};--t:${k.n || k.t}`; e.innerHTML = [0, 1].map(i => `<div class="oc" data-side="${i}"><div class="och"><b>${i ? '' : 'On the court'}</b><i>Pts</i><i>Reb</i><i>Ast</i></div>${[0, 1, 2, 3, 4].map(() => '<div class="ocr"><u></u><span></span><i></i><i></i><i></i></div>').join('')}</div>`).join('');
  $$('.oc', e).forEach((c, i) => { rows[i] = $$('.ocr', c).map(r => ({ r, u: r.children[0], n: r.children[1], v: [r.children[2], r.children[3], r.children[4]], q: null, s: [] })); });
  const put = (o, q, i, fresh) => { const l = bk.line(q); if (!l) return; if (o.q !== q) { o.q = q; o.s = []; fitName(o.n, q.m, B.G.T[i].P.map(q => q.m)); if (!fresh && !MOTION.calm) { o.r.classList.remove('in'); void o.r.offsetWidth; o.r.classList.add('in'); } o.mark = null; }
    { /* in foul trouble: his fouls, as the red blocks the board has for the club's, under his name. His number stays his number */ const pf = l.pf >= X.GAME.OUT - 1 ? l.pf : 0; if (o.pf !== pf) { o.pf = pf; o.r.classList.toggle('ft', !!pf); o.r.style.setProperty('--f', pf); o.r.title = pf ? pf + ' fouls' : ''; } } const mark = bk.hot(q) ? 'hot' : 'no'; if (o.mark !== mark) { o.mark = mark; o.r.classList.toggle('hot', mark === 'hot'); if (mark === 'hot') { o.u.style.cssText = ''; o.u.innerHTML = K.ic('flame', .9); o.u.title = 'Hot'; } else { o.u.style.cssText = chip(kits[i]); o.u.textContent = shirtNo(q); } }
    [l.pts, l.reb, l.ast].forEach((v, k) => { if (o.s[k] === v) return; const was = o.s[k]; o.s[k] = v; o.v[k].textContent = v; if (was != null && !fresh && !MOTION.calm) { o.v[k].classList.remove('hit'); void o.v[k].offsetWidth; o.v[k].classList.add('hit'); } }); };
  /* what a man just learned, on his own row, for a moment */
  const xp = x => { const o = rows[0].find(o => o.q && o.q.m.i === x.i); if (!o) return; const d = document.createElement('div'); d.innerHTML = xpOf(x.sk, x.n); const c = d.firstChild; $$('.bxp', o.r).forEach(e => e.remove()); o.r.append(c); c.addEventListener('animationend', () => c.remove()); };
  /* who stands where on the panel: a man who comes in takes the row of the man who goes */
  const at = [null, null]; return { xp, look() { if (floor(0, 1) !== at[0] || floor(1, 1) !== at[1]) this.draw(); }, draw(fresh) { at[0] = floor(0, 1); at[1] = floor(1, 1); for (const i of [0, 1]) { const f = floor(i), R = rows[i], have = new Set(R.map(o => o.q)), inn = f.filter(q => !have.has(q)); for (const o of R) { const q = f.includes(o.q) ? o.q : inn.shift(); if (q) put(o, q, i, fresh); } } } };
}

/* ---------- THE STAT SHEET: everybody who played, on both sides. One tap, during the game and after it ---------- */
function rows(B, bk, o, side) {
  const y3 = o.year >= BOOK.LINE_YEAR, bst = best(B, bk), kit = i => o.kits[i], of = (a, b) => `${a}-${b}`;
  const T = B.G.T[side].P.map(q => ({ q, l: bk.line(q) })).filter(z => z.l.sec > 0 || KEYS.some(k => z.l[k])).sort((a, b) => b.l.sec - a.l.sec), S = k => T.reduce((a, z) => a + z.l[k], 0);
    const cells = l => ['pts', 'reb', 'ast', 'stl', 'blk', 'pf'].map(k => `<i>${l[k]}</i>`).join(''), shots = l => `<small>Shots ${of(l.fg, l.fga)}${y3 ? ` · Threes ${of(l.tp, l.tpa)}` : ''} · Free throws ${of(l.ftm, l.fta)}</small>`, sum = Object.fromEntries(KEYS.map(k => [k, S(k)]));
    return `<div class="bxr bxh"><b>${T.length} men</b><i>Min</i><i>Pts</i><i>Reb</i><i>Ast</i><i>Stl</i><i>Blk</i><i>Foul</i></div>${T.map(({ q, l }) => `<div class="bxr${q === bst.q ? ' top' : ''}"><b><u style="--c:${kit(side).c};--t:${kit(side).n || kit(side).t}">${shirtNo(q)}</u>${name(q.m)}</b><i>${l.sec ? Math.max(1, Math.round(l.sec / 60)) : 0}</i>${cells(l)}${shots(l)}${side ? '' : fold(bk.xps).filter(x => x.i === q.m.i).map(x => xpOf(x.sk, x.n)).join('')}</div>`).join('')}<div class="bxr all"><b>Team</b><i></i>${cells(sum)}${shots(sum)}</div>`;
}
function sheet(B, bk, o) {
  const bst = best(B, bk), l0 = bk.line(bst.q), kit = i => o.kits[i], nm = i => i ? city(B.t) : MAKER.board(U.S.club);
  const body = side => rows(B, bk, o, side);
  const w = side => `${nm(side)} <em>${bk.sum(side, 'pts')}</em>`, say = [[l0.pts, 'points'], [l0.reb, 'rebounds'], [l0.ast, 'assists']].map(([v, t]) => `<b>${v}<small>${v === 1 ? t.slice(0, -1) : t}</small></b>`).join('');
  U.open(`<div class="scroll bx"><h2>Stat sheet</h2><p>${o.over ? 'Final' : 'So far'}</p><div class="bxb"><span class="pw" style="background:${kit(bst.i).c}">${U.bust(o.wear(bst.q.m, bst.i), o.over ? 'pump' : 'idle', 4, 132)}</span><div><small>${o.over ? 'Best tonight' : 'Best so far'}</small><h3>${bst.q.m.n}</h3><div class="bxn">${say}</div></div></div>${K.seg([['0', w(0)], ['1', w(1)]], '0', 'data-bs')}<div id="bxt">${body(0)}</div></div>`,
    s => on('[data-bs]', d => { $$('[data-bs]', s).forEach(b => b.setAttribute('aria-pressed', b.dataset.bs === d.bs)); $('#bxt', s).innerHTML = body(+d.bs); }, s), o.shut, 'bxs');
}

/* ---------- THE CARDS A DECISION IS MADE ON. They come down where the panel is, over the crowd: never over the ball, never over the booth ---------- */
const HOW = [[.62, 'Very good chance'], [.5, 'Good chance'], [.38, 'Fair chance'], [.25, 'Small chance'], [0, 'Long shot']], word = p => HOW.find(h => p >= h[0])[1];
const PIC = { foul: 'gym', line: 'shoot', play: 'def', trap: 'ball' }; /* small, and beside the words. Never the picture of an identity: nobody on this card has become anything */
/* one row a call: the man or a small picture, the name, what it does, and the chance. o: state (where the game is), title (what he is asked), pays(q), wear(m) */
function cards(a, o) {
  const pct = p => Math.max(3, Math.min(97, Math.round(p * 100)));
  return `<p>${o.state}</p><h2>${o.title}</h2><div class="pcs">${a.opts.map((q, k) => `<button class="k plc" data-w="${k}" aria-label="${q.play}${q.m ? ', ' + name(q.m) : ''}. ${q.does}. ${q.best ? q.best + '. ' : ''}${word(q.p)} ${o.pays(q)}"><span class="plp">${q.m ? U.bust(o.wear(q.m), 'hold', 4, 118) : K.ic(PIC[q.d], 1.9)}</span><span class="plt"><b>${q.play}</b>${q.m ? `<strong>${name(q.m)}</strong>` : ''}<span>${q.does}</span>${q.best ? `<em>${q.best}</em>` : ''}</span><span class="plo"><i><u style="width:${pct(q.p)}%"></u></i><b>${word(q.p)}</b><small>${o.pays(q)}</small></span></button>`).join('')}</div>`;
}
/* the names on them, when they are on the page: never cut */
const named = (e, a, by) => a.opts.filter(q => q.m).forEach((q, k) => fitName($$('.plt strong', e)[k], q.m, by));
/* a club we did not make has no logo here, so its shirt stands for it. Drawn in 18 by 18 */
const SH = ['..................', '...000......000...', '...0110....0110...', '...01120..02110...', '...011120021110...', '...011112211110...', '..01111111111110..', '.0211111111111120.', '.0211111111111120.', '.0211111111111120.', '.0211111111111120.', '.0211111111111120.', '.0211111111111120.', '.0211111111111120.', '.0211111111111120.', '.0222222222222220.', '.0000000000000000.', '..................'];
const shirts = new Map(), shirt = k => { const key = k.c + k.t; let c = shirts.get(key); if (!c) { c = PPL.cv(18, 18); const g = c.getContext('2d'); SH.forEach((r, y) => [...r].forEach((q, x) => { if (q === '.') return; g.fillStyle = ['#0c0d13', k.c, k.t][q]; g.fillRect(x, y, 1, 1); })); if (shirts.size > 40) shirts.clear(); shirts.set(key, c); } return c; };
window.BOX = { learned, paid: paid_, fold, xpOf, col: sk => K.COL[SK[sk]], book, panel, rows, sheet, cards, named, shirt, best, word, KEYS, fitName };
})();
