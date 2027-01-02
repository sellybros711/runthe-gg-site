#!/usr/bin/env node
/* check-possession: a playable moment as one possession (hoops/possession.js).
 *
 * The owner's calls of 2026-11-30: one possession, a stick and buttons, your
 * play decides the shot, the team still decides the game, offense first.
 * The sim is headless, so bots play it here. Held:
 *   1. it runs in node with no DOM, and a possession played the same way
 *      plays out the same
 *   2. every way a possession ends is reachable, and every answer of every
 *      card it plays
 *   3. the touch reads what you did: open beats contested, a good release
 *      beats a bad one, a lost ball is lost
 *   4. reading the look pays: against a double, the open man beats forcing it
 *   5. a decent player earns about what a one-press moment gave, a careless
 *      one less, a man who never shoots nothing
 *   6. the engine takes it: a lost ball never scores, a pass is played now
 *      (its touch moves it), and a career with no touch is the career it was
 *   7. (section 9) it is quick enough to run every tick on a phone
 *   8. your moves are your position's: guards and wings cross and step back,
 *      bigs start on the block, back down, drop step, fake and shoot hooks,
 *      and the ratings decide how well each works
 *   10. the offense plays like basketball (the owner's call, 2026-12-09): a
 *      ball screen that frees you and rolls, a defense that answers it by
 *      its look, teammates who space a drive and cut off the post, a shot on
 *      the move that is a layup or a dunk, a sprint that runs out, and a
 *      dribble move that reads the stick
 *   11. nobody stands still (the owner's call, 2026-12-09): teammates work
 *      to get open and make room for you, the weak side trades places,
 *      defenders off the ball shift their feet, and the next man over
 *      covers for a helper
 *   12. you on defense (Phase 3, the owner's word 2026-12-21): the last
 *      stop, the passing lane and the chase-down block are possessions too.
 *      A foul and a bite are lost, good defense beats bad, the ratings
 *      count, every answer of every card is reachable, and the engine
 *      takes it
 *   13. you read him (the owner's call, 2026-12-24: "better gameplay
 *      mechanics", and asked which: "Everything"). Each move beats what it
 *      should and loses to what it should, the green is the shot's, there are
 *      three passes and two ways past a man at the rim, the screen is called,
 *      the legs run out, no press is lost, a steal is a bet, a stop needs the
 *      board, and reading beats guessing
 *   14. a read on every defensive card (round two, 2026-12-26): a screen set
 *      on you, and over, under or switch is where your feet go, each with its
 *      right night and its price; a passer whose step tells a real pass from a
 *      fake, and who throws it over a man crowding the lane; a runner who goes
 *      round to the side you are not on, or stops short and shows it to you
 *   15. the big on the poster card is planted in the lane (the owner's call,
 *      2026-12-28: "Yes"). A straight sprint does not get by him, he shows the
 *      side he is cheating to, reading it pays and guessing it wrong does not,
 *      there is a way past him for every kind of player, and mashing earns less
 *
 *   node hoops/check-possession.mjs
 */
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { checkLeague } from './build/check-league.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);
const P = require('./possession.js');
const C = require('./career.js');
const E = require('./engine.js');
const league = checkLeague(C, require('./data/players.json'));

let passed = 0;
const failures = [];
const ok = (c, what) => { if (c) passed++; else failures.push(what); };
const section = (t) => console.log(`\n${t}\n${'-'.repeat(t.length)}`);
const mean = (a) => a.reduce((s, x) => s + x, 0) / Math.max(1, a.length);

const RT = { sho: 70, fin: 68, pla: 66, def: 60, reb: 55, ath: 70, iq: 66 };
const spec = (kind, i, look, rt) => ({ kind, seed: 'cp:' + kind + ':' + i, you: { n: 'You', rt: rt || RT }, mates: [{ ovr: 78 }, { ovr: 76 }, { ovr: 74 }, { ovr: 80 }], opp: 78, look: look || null });
const cardOf = (kind) => kind === 'clutch' ? { id: 'clutch' } : { id: 'moment', ctx: { m: kind } };
const LOOKS = ['drop', 'switch', 'chase', 'double'];

section('1. it runs headless, and the same play plays out the same');
{
  ok(typeof window === 'undefined' && typeof P.start === 'function' && typeof P.step === 'function', 'possession.js loads in node with no DOM');
  let same = 0;
  for (let i = 0; i < 40; i++) {
    const kind = Object.keys(P.KINDS)[i % 4];
    const a = P.play(spec(kind, i, LOOKS[i % 4]), P.bots.decent(0.5)), b = P.play(spec(kind, i, LOOKS[i % 4]), P.bots.decent(0.5));
    if (JSON.stringify(a.end) === JSON.stringify(b.end) && a.t === b.t) same++;
  }
  ok(same === 40, `40 possessions played twice the same way end the same (${same})`);
  const k = Object.keys(P.KINDS);
  ok(k.length >= 4 && k.every((x) => P.KINDS[x].clock >= 6 && P.KINDS[x].clock <= 24), `every kind runs a real clock (${k.map((x) => x + ' ' + P.KINDS[x].clock + 's').join(', ')})`);
}

section('2. every end and every answer is reachable');
{
  const ends = {}, answers = {};
  const BOTS = { decent: P.bots.decent(0.6), careless: P.bots.careless(0.6), stall: P.bots.stall(), wander: P.bots.wander(), passer: P.bots.passer(1),
    /* a shooter who walks to the arc first, and one who stops at fifteen feet */
    three: (st) => { const y = st.off[0]; if (st.ball.at !== 0) return {}; return y.y > 26 ? { shoot: { rel: 0.6 } } : { stick: [0, -1] }; },
    /* straight at the rim, and up at five feet */
    rim: (st) => { const y = st.off[0], d = Math.hypot(y.x - P.RIM.x, y.y - P.RIM.y); if (st.ball.at !== 0) return {}; return d < 5 ? { shoot: { rel: 0.6 } } : { stick: [(P.RIM.x - y.x) / d, (y.y - P.RIM.y) / d], move: 'burst' }; },
    /* throws it through the worst lane on the floor */
    force: (st) => { if (st.ball.at !== 0 || st.t < 0.3) return {}; let w = 1, lo = 2; for (let j = 1; j < 5; j++) { const s = P.laneSafe(st, j); if (s < lo) { lo = s; w = j; } } return { pass: w }; },
    mid: (st) => { const y = st.off[0], d = Math.hypot(y.x - P.RIM.x, y.y - P.RIM.y); if (st.ball.at !== 0) return {}; return d < 16 ? { shoot: { rel: 0.6 } } : { stick: [0, 1] }; } };
  for (const kind of Object.keys(P.KINDS)) for (const bn in BOTS) for (let i = 0; i < 60; i++) {
    const st = P.play(spec(kind, bn + i, LOOKS[i % 4]), BOTS[bn]);
    const e = st.end, key = e.kind + (e.how ? ':' + e.how : '') + (e.kind === 'shot' ? (e.who ? ':mate' : ':you') : '');
    ends[key] = 1;
    const a = P.answerOf(cardOf(kind), st);
    answers[kind + ':' + a.i] = 1;
  }
  const wantEnds = ['shot:you', 'shot:mate', 'turnover:stripped', 'turnover:picked', 'turnover:out', 'clock'];
  ok(wantEnds.every((k) => ends[k]), `every end is reachable (${wantEnds.filter((k) => !ends[k]).join(', ') || Object.keys(ends).join(', ')})`);
  const want = ['buzzer:0', 'buzzer:1', 'post:0', 'post:1', 'poster:0', 'poster:1', 'clutch:0', 'clutch:1', 'clutch:2', 'clutch:3'];
  ok(want.every((k) => answers[k]), `every answer of every card is reachable (${want.filter((k) => !answers[k]).join(', ') || 'all ' + want.length})`);
  /* and the answer is one the card has */
  let bad = 0;
  for (const kind of Object.keys(P.KINDS)) for (let i = 0; i < 30; i++) { const a = P.answerOf(cardOf(kind), P.play(spec(kind, 'b' + i), P.bots.decent(0.4))); if (!(a.i >= 0 && a.i <= (kind === 'clutch' ? 3 : 1)) || !(a.extra.touch >= -1 && a.extra.touch <= 1)) bad++; }
  ok(bad === 0, 'every answer is an option the card has, with a touch from -1 to 1');
}

section('3. the touch reads what you did');
{
  /* the same end, changed one thing at a time */
  const st = P.play(spec('buzzer', 'x'), P.bots.careless(0.5));
  const at = (o) => P.answerOf(cardOf('buzzer'), Object.assign({}, st, { end: Object.assign({}, st.end, o) })).extra;
  ok(at({ open: 0.8 }).touch > at({ open: -0.8 }).touch, 'an open shot earns more than a contested one, the release the same');
  ok(at({ rel: 0.9 }).touch > at({ rel: -0.5 }).touch, 'a good release earns more than a bad one, the look the same');
  ok(at({ rel: 1, green: true, open: 0.5 }).green === true && at({ rel: 1, green: true, open: -0.9 }).green !== true, 'a green release on a look is a green; smothered, it is not');
  const stall = P.answerOf(cardOf('buzzer'), P.play(spec('buzzer', 's'), P.bots.stall())).extra;
  ok(stall.lost === true && stall.touch === -1, 'the clock running out is a lost ball');
  /* the poster is going at the big: the man in front does not count against you */
  const ps = P.play(spec('poster', 'y'), P.bots.decent(0.6));
  const pz = (o) => P.answerOf(cardOf('poster'), Object.assign({}, ps, { end: Object.assign({}, ps.end, { kind: 'shot', who: 0, zone: 'rim', rel: 0.6 }, o) })).extra.touch;
  ok(pz({ front: true, open: -1 }) === pz({ front: true, open: 0.5 }), 'on a poster, going at the big is the play: his being there costs nothing');
}

section('4. reading the look pays');
{
  const iso = [], read = [];
  for (let i = 0; i < 200; i++) {
    const s = spec('clutch', 'dbl' + i, 'double');
    iso.push(P.answerOf(cardOf('clutch'), P.play(s, (st) => st.ball.at === 0 ? (st.t > 1 ? { shoot: { rel: 0.6 } } : {}) : {})).extra.touch);
    read.push(P.answerOf(cardOf('clutch'), P.play(s, P.bots.decent(0.6))).extra.touch);
  }
  console.log(`  against a double: forcing it ${mean(iso).toFixed(2)}, finding the open man ${mean(read).toFixed(2)}`);
  ok(mean(read) > mean(iso) + 0.2, 'against a double, finding the open man beats forcing it');
}

section('5. a decent player earns what a one-press moment gave');
{
  const rows = {};
  for (const kind of Object.keys(P.KINDS)) {
    const d = [], c = [], s = [];
    for (let i = 0; i < 300; i++) {
      const sp = spec(kind, 'cal' + i, kind === 'clutch' ? LOOKS[i % 4] : null);
      d.push(P.answerOf(cardOf(kind), P.play(sp, P.bots.decent(0.5))).extra.touch);
      c.push(P.answerOf(cardOf(kind), P.play(sp, P.bots.careless(0.5))).extra.touch);
      s.push(P.answerOf(cardOf(kind), P.play(sp, P.bots.stall())).extra.touch);
    }
    rows[kind] = { d: mean(d), c: mean(c), s: mean(s) };
  }
  console.log('  mean touch, decent / careless / stall: ' + Object.keys(rows).map((k) => k + ' ' + rows[k].d.toFixed(2) + ' / ' + rows[k].c.toFixed(2) + ' / ' + rows[k].s.toFixed(2)).join('  '));
  /* A one-press moment's decent press is about a third of the way up (the hold
     meter's good window); the possession should not be easier or harder. */
  ok(Object.values(rows).every((r) => r.d > 0 && r.d < 0.6), 'a decent player earns a touch between 0 and 0.6 on every kind');
  ok(['buzzer', 'clutch'].every((k) => rows[k].d > rows[k].c + 0.15), 'on a set play, forcing a contested shot at once earns less than playing it');
  ok(Object.values(rows).every((r) => r.s === -1), 'a man who never shoots gets nothing');
  ok(rows.poster.d > rows.poster.c, `on a runout, pulling up from deep earns less than going to the rim (${rows.poster.c.toFixed(2)} against ${rows.poster.d.toFixed(2)})`);
}

section('6. the engine takes it');
{
  /* a moment card the engine dealt, answered many ways */
  const momentCard = (L, m) => {
    const card = { id: 'moment', kind: 'moment', key: 'cp:' + m + ':' + L.seed, ctx: { m, opp: 'BOS', plays: [m, null] }, title: '', text: '', eyebrow: '', options: [{ label: 'a', hint: '' }, { label: 'b', hint: '' }] };
    return card;
  };
  const toSeason = (seed) => { const L = C.newLife({ seed, league, start: 'draft' }); let g = 0; while (g++ < 4000 && !(L.stage === 'nba' && L.history.length >= 1 && L.phase === 'early' && !L.pending.length)) { if (L.pending.length) C.choose(L, 0); else C.step(L); } return L; };
  let lostMade = 0, hi = 0, lo = 0, n = 0;
  for (let i = 0; i < 160; i++) {
    const base = toSeason('cpe' + (i % 8));
    const a = JSON.parse(JSON.stringify(base)); a.pending.unshift(momentCard(a, 'buzzer')); a.pending[0].key += i;
    const r0 = C.choose(a, 0, { touch: -1, lost: true }); if (r0 && r0.made) lostMade++;
    const b = JSON.parse(JSON.stringify(base)); b.pending.unshift(momentCard(b, 'buzzer')); b.pending[0].key += i;
    const c = JSON.parse(JSON.stringify(base)); c.pending.unshift(momentCard(c, 'buzzer')); c.pending[0].key += i;
    const rh = C.choose(b, 1, { touch: 1 }), rl = C.choose(c, 1, { touch: -1 });
    if (rh && rh.made) hi++; if (rl && rl.made) lo++; n++;
  }
  ok(lostMade === 0, `a lost ball never scores (${lostMade} of 160)`);
  ok(hi > lo + 15, `a pass is played now: a kick to an open man goes in more than one to a covered man (${hi} against ${lo} of ${n})`);
  /* no touch is the career it was */
  const fp = (seed) => { const L = C.newLife({ seed, league, start: 'draft' }); let g = 0; while (!L.retired && g++ < 6000) { if (L.pending.length) C.choose(L, L.steps % L.pending[0].options.length); else C.step(L); } return JSON.stringify([L.history, L.cash, L.m, L.log.length]); };
  const fp2 = (seed) => { const L = C.newLife({ seed, league, start: 'draft' }); let g = 0; while (!L.retired && g++ < 6000) { if (L.pending.length) C.choose(L, L.steps % L.pending[0].options.length, {}); else C.step(L); } return JSON.stringify([L.history, L.cash, L.m, L.log.length]); };
  let same = 0; for (let i = 0; i < 6; i++) if (fp('cpn' + i) === fp2('cpn' + i)) same++;
  ok(same === 6, `an answer with no touch plays as it did (${same} of 6)`);
}

section('6b. the card says the points the court played');
{
  /* A pull-up three on a runout is the poster card's second answer, and its
     line said "Two points." whatever the shot was. The points come off the
     zone the shot went up from (P.PTS), through extra.pts, never a number the
     card assumed. On main this read "Two points" for a three. */
  const ps = P.play(spec('poster', 'pts'), P.bots.decent(0.6));
  const said = (zone) => {
    const L = C.newLife({ seed: 'cp-pts', league, start: 'draft' });
    let g = 0; while (g++ < 4000 && !(L.stage === 'nba' && L.history.length >= 1 && L.phase === 'early' && !L.pending.length)) { if (L.pending.length) C.choose(L, 0); else C.step(L); }
    L.opt = Object.assign({}, L.opt, { duel: true });
    L.pending.unshift({ id: 'moment', kind: 'moment', key: 'cp:pts:' + zone, ctx: { m: 'poster', opp: 'BOS', won: true, mate: 'Kel Varner', plays: ['poster', null] }, title: '', text: '', eyebrow: '', options: [{ label: 'a', hint: '' }, { label: 'b', hint: '' }] });
    const ans = P.answerOf(cardOf('poster'), Object.assign({}, ps, { end: Object.assign({}, ps.end, { kind: 'shot', who: 0, zone, rel: 1, open: 1, front: false }) }));
    C.choose(L, ans.i, ans.extra);
    return { i: ans.i, pts: ans.extra.pts, text: L.last.text };
  };
  const three = said('three'), mid = said('mid'), rim = said('rim');
  ok(!!P.PTS && P.PTS.three === 3 && P.PTS.mid === 2 && P.PTS.rim === 2, 'a shot is worth three from deep and two inside it (P.PTS)');
  ok(three.i === 1 && three.pts === 3, `a pull-up three on a runout is the card's second answer and carries three points (${three.i}, ${three.pts})`);
  ok(/^Three points\./.test(three.text) && !/\btwo\b/i.test(three.text), `and its line says three, never two ("${three.text}")`);
  ok(/^Two points\./.test(mid.text), `a pull-up inside the arc still says two ("${mid.text}")`);
  ok(rim.pts === 2, `a finish at the rim carries two (${rim.pts})`);
  ok(![three, mid, rim].some((r) => /\{|\}/.test(r.text)), 'no line carries an unfilled token');
}

section('8. your moves are your position\'s');
{
  /* the owner's call (2026-11-30): bigs post up, guards and wings cross and step back */
  const sp = (kind, i, pos, rt, look) => Object.assign(spec(kind, i, look, rt), { you: { n: 'You', rt: rt || RT, pos } });
  ok(['PG', 'SG'].every((p) => P.roleOf({ you: { pos: p } }) === 'guard') && P.roleOf({ you: { pos: 'SF' } }) === 'wing' && ['PF', 'C'].every((p) => P.roleOf({ you: { pos: p } }) === 'big'), 'PG and SG are guards, SF a wing, PF and C bigs');
  const ids = (r) => P.MOVES[r].map((m) => m.id).join(',');
  ok(/cross/.test(ids('guard')) && /stepback/.test(ids('guard')) && /cross/.test(ids('wing')) && /stepback/.test(ids('wing')) && /drop/.test(ids('big')) && /fake/.test(ids('big')) && !/cross|stepback/.test(ids('big')) && !/drop|fake/.test(ids('guard')),
    `a guard and a wing cross and step back; a big drops and fakes, and not the other way (${ids('guard')} / ${ids('big')})`);
  /* a move that is not yours does nothing */
  const tryMove = (pos, mv) => { const st = P.start(sp('buzzer', 'g', pos)); for (let t = 0; t < 30; t++) P.step(st, { move: t === 5 ? mv : null }); return st.events.some((e) => e.kind === mv); };
  ok(!tryMove('C', 'cross') && !tryMove('C', 'stepback') && !tryMove('PG', 'drop') && !tryMove('PG', 'fake') && tryMove('PG', 'stepback') && tryMove('C', 'fake'), 'a move that is not your position\'s does nothing; yours do');
  const g = P.start(sp('clutch', 'p', 'PG')), c = P.start(sp('clutch', 'p', 'C'));
  ok(Math.hypot(c.off[0].x - P.RIM.x, c.off[0].y - P.RIM.y) < 10 && Math.hypot(g.off[0].x - P.RIM.x, g.off[0].y - P.RIM.y) > 20, 'on a set play a big gets it on the block and a guard up top');

  /* a step back makes space, and a better handle makes more */
  const space = (rt, mv, n) => { let s = 0, bit = 0; for (let i = 0; i < n; i++) { const st = P.start(sp('buzzer', 'sb' + i, 'SG', rt)); for (let t = 0; t < 74 && !st.end; t++) P.step(st, t < 50 ? { stick: [0, 1] } : { move: t === 50 ? mv : null }); const d = st.def.reduce((m, x) => Math.min(m, Math.hypot(x.x - st.off[0].x, x.y - st.off[0].y)), 99); s += d; if (st.events.some((e) => e.kind === 'stepback' && e.bit)) bit++; } return { d: s / n, bit: bit / n }; };
  const none = space(RT, null, 120), sb = space(RT, 'stepback', 120);
  const hi = space(Object.assign({}, RT, { pla: 90, ath: 88 }), 'stepback', 200), lo = space(Object.assign({}, RT, { pla: 45, ath: 50 }), 'stepback', 200);
  console.log(`  space off the man: none ${none.d.toFixed(1)} ft, a step back ${sb.d.toFixed(1)} ft; he bites ${(lo.bit * 100).toFixed(0)}% on a poor handle, ${(hi.bit * 100).toFixed(0)}% on a great one`);
  ok(sb.d > none.d + 1.5, 'a step back makes space off the man on you');
  ok(hi.bit > lo.bit + 0.2, 'a great handle gets a bite on a step back more than a poor one');

  /* backing down moves him, and a strong big moves him more */
  const back = (rt) => { let s = 0; for (let i = 0; i < 60; i++) { const st = P.start(sp('post', 'bd' + i, 'C', rt)); const y0 = Math.hypot(st.off[0].x, st.off[0].y - P.RIM.y); for (let t = 0; t < 45 && !st.end; t++) { const y = st.off[0]; const d = Math.hypot(y.x - P.RIM.x, y.y - P.RIM.y) || 1; P.step(st, { stick: [(P.RIM.x - y.x) / d, (y.y - P.RIM.y) / d] }); } s += y0 - Math.hypot(st.off[0].x, st.off[0].y - P.RIM.y); } return s / 60; };
  const backed = (() => { const st = P.start(sp('post', 'bk', 'C')); for (let t = 0; t < 60; t++) { const y = st.off[0]; const d = Math.hypot(y.x - P.RIM.x, y.y - P.RIM.y) || 1; P.step(st, { stick: [(P.RIM.x - y.x) / d, (y.y - P.RIM.y) / d] }); } return st.events.some((e) => e.kind === 'backdown'); })();
  const strong = back(Object.assign({}, RT, { ath: 88, reb: 90 })), weak = back(Object.assign({}, RT, { ath: 48, reb: 45 }));
  console.log(`  feet gained backing down for three quarters of a second: strong ${strong.toFixed(1)}, weak ${weak.toFixed(1)}`);
  ok(backed && strong > 0.5 && strong > weak + 1, 'a big driving into his man backs him down, a strong one farther');

  /* a drop step seals him on your back; the finish decides how often */
  const drop = (rt) => { let past = 0; for (let i = 0; i < 200; i++) { const st = P.start(sp('post', 'dr' + i, 'C', rt)); for (let t = 0; t < 70 && !st.end; t++) { const y = st.off[0]; const d = Math.hypot(y.x - P.RIM.x, y.y - P.RIM.y) || 1; P.step(st, t < 30 ? { stick: [(P.RIM.x - y.x) / d, (y.y - P.RIM.y) / d] } : { move: t === 30 ? 'drop' : null }); } if (!st.end && st.events.some((e) => e.kind === 'drop' && e.bit)) past++; } return past / 200; };
  const dh = drop(Object.assign({}, RT, { fin: 90, ath: 88 })), dl = drop(Object.assign({}, RT, { fin: 45, ath: 50 }));
  ok(dh > dl + 0.2, `a great finisher's drop step seals his man more than a poor one's (${(dh * 100).toFixed(0)}% against ${(dl * 100).toFixed(0)}%)`);

  /* a fake that gets him in the air opens the shot; a post shot is a hook */
  let opened = 0, tried = 0, hooks = 0, shots = 0;
  for (let i = 0; i < 200; i++) {
    const st = P.start(sp('post', 'fk' + i, 'C', Object.assign({}, RT, { iq: 85 })));
    for (let t = 0; t < 40; t++) { const y = st.off[0]; const d = Math.hypot(y.x - P.RIM.x, y.y - P.RIM.y) || 1; P.step(st, { stick: [(P.RIM.x - y.x) / d, (y.y - P.RIM.y) / d] }); }
    const before = P.openOf(st, st.off[0]);
    P.step(st, { move: 'fake' });
    if (st.events.some((e) => e.kind === 'fake' && e.bit)) { tried++; if (P.openOf(st, st.off[0]) > before + 0.3) opened++; }
    while (!st.end && st.move) P.step(st, {});
    P.step(st, { shoot: { rel: 0.5 } });
    if (st.end && st.end.kind === 'shot') { shots++; if (st.end.hook || st.end.zone === 'rim') hooks++; }
  }
  ok(tried > 40 && opened / tried > 0.8, `a fake that gets him in the air opens the shot (${opened} of ${tried})`);
  ok(shots > 150 && hooks === shots, `a big's shot from the post is a hook, or at the rim (${hooks} of ${shots})`);
  const hk = P.answerOf(cardOf('post'), { kind: 'post', end: { kind: 'shot', who: 0, zone: 'mid', open: -0.8, rel: 0.4, hook: true } }).extra.touch;
  const jm = P.answerOf(cardOf('post'), { kind: 'post', end: { kind: 'shot', who: 0, zone: 'mid', open: -0.8, rel: 0.4 } }).extra.touch;
  ok(hk > jm, 'a contested hook earns more than the same contested jumper');

  /* each position, played decently, earns what a one-press moment gave */
  const rows = [];
  for (const pos of ['PG', 'SF', 'C']) for (const kind of Object.keys(P.KINDS)) {
    const d = [], k = [];
    for (let i = 0; i < 200; i++) { const s = sp(kind, 'pc' + pos + i, pos, RT, kind === 'clutch' ? LOOKS[i % 4] : null); d.push(P.answerOf(cardOf(kind), P.play(s, P.bots.decent(0.5))).extra.touch); }
    rows.push([pos, kind, mean(d)]);
  }
  console.log('  decent touch by position: ' + rows.map((r) => r[0] + ' ' + r[1] + ' ' + r[2].toFixed(2)).join('  '));
  ok(rows.every((r) => r[2] > 0 && r[2] < 0.6), 'every position, played decently, earns a touch between 0 and 0.6 on every kind');
  /* and every move turns up when the bots play */
  const seen = {};
  for (const pos of ['PG', 'C']) for (const kind of Object.keys(P.KINDS)) for (let i = 0; i < 60; i++) P.play(sp(kind, 'mv' + pos + i, pos, RT, LOOKS[i % 4]), P.bots.decent(0.5)).events.forEach((e) => { seen[e.kind] = 1; });
  ok(['cross', 'stepback', 'drop', 'fake', 'backdown'].every((k) => seen[k]), `every move turns up in play (${Object.keys(seen).join(', ')})`);
  /* the pass goes where the stick points */
  const pt = P.start(sp('buzzer', 'pt', 'PG'));
  ok(P.passTarget(pt, [-1, 0]) !== P.passTarget(pt, [1, 0]) && pt.off[P.passTarget(pt, [-1, 0])].x < 0 && pt.off[P.passTarget(pt, [1, 0])].x > 0, 'a pass goes to the man the stick points at');
}

section('10. the offense plays like basketball');
{
  const sp = (kind, i, pos, look, rt) => Object.assign(spec(kind, 'of' + i, look, rt), { you: { n: 'You', rt: rt || RT, pos } });
  const dRim = (m) => Math.hypot(m.x - P.RIM.x, m.y - P.RIM.y);
  const gap = (st) => Math.hypot(st.def[st.on].x - st.off[0].x, st.def[st.on].y - st.off[0].y);
  /* wait for the screen, then dribble off it (way 1) or away from it (way -1) for half a second */
  const offScreen = (i, look, way) => {
    const st = P.start(sp('buzzer', i, 'PG', look)); let n = 0, after = -1;
    while (!st.end && n++ < 300) {
      const sc = st.screen;
      if (sc.phase === 'come') P.step(st, { call: true }); else { if (after < 0) after = 0; P.step(st, { stick: [sc.side * way, 0.2] }); if (++after >= 36) break; }
    }
    return st;
  };
  let set = 0, rolled = 0, near = 0, sepOn = 0, sepOff = 0, m = 0;
  for (let i = 0; i < 120; i++) {
    const a = offScreen(i, null, 1), b = offScreen(i, null, -1);
    if (a.events.some((e) => e.kind === 'screen')) set++;
    if (a.end || b.end) continue;
    m++; sepOn += gap(a); sepOff += gap(b);
    for (let t = 0; t < 110 && !a.end; t++) P.step(a, {});
    if (a.events.some((e) => e.kind === 'roll')) { rolled++; if (dRim(a.off[a.screen.k]) < 9) near++; }
  }
  console.log(`  a ball screen: set ${set} of 120; the man on you is ${(sepOn / m).toFixed(1)} ft off coming off it, ${(sepOff / m).toFixed(1)} ft going away from it; the screener rolled ${rolled} times, ${near} to the rim`);
  ok(set >= 110, `on a set play a guard gets a ball screen (${set} of 120)`);
  ok(sepOn / m > sepOff / m + 1.5, 'coming off the screen frees you more than going away from it');
  ok(rolled >= 100 && near >= rolled * 0.9, `the screener rolls to the rim (${near} of ${rolled})`);
  ok(!P.start(sp('buzzer', 0, 'C')).screen && !P.start(sp('poster', 0, 'PG')).screen, 'a big on the block and a runout get no screen');
  /* the look answers the screen */
  const sw = (look) => { let k = 0; for (let i = 0; i < 60; i++) { const st = offScreen(i, look, 1); if (st.on !== 0 && st.events.some((e) => e.kind === 'switch')) k++; } return k; };
  const swS = sw('switch'), swD = sw('drop'), swN = sw(null);
  ok(swS >= 50 && swD === 0 && swN === 0, `a switching defense switches the screen, and no other does (${swS}, ${swD}, ${swN} of 60)`);
  let hungN = 0, hungC = 0;
  for (let i = 0; i < 80; i++) { const a = offScreen(i, null, 1), b = offScreen(i, 'chase', 1); hungN += a.screen.hang; hungC += b.screen.hang; }
  ok(hungN > hungC * 1.3, `a defense that chases fights over the screen quicker (hung ${(hungN / 80).toFixed(2)} s against ${(hungC / 80).toFixed(2)} s)`);

  /* teammates space a drive, and nobody ends up on top of anybody */
  let spaced = 0, moved = 0, stacked = 0;
  for (let i = 0; i < 80; i++) {
    const st = P.start(sp('buzzer', 'dr' + i, 'SG', LOOKS[i % 4])), side = i % 2 ? 1 : -1;
    for (let t = 0; t < 120 && !st.end; t++) { const y = st.off[0], tx = side * 9, ty = 8, d = Math.hypot(tx - y.x, ty - y.y) || 1; P.step(st, d < 2 ? {} : { stick: [(tx - y.x) / d, (y.y - ty) / d] }); }
    if (st.events.some((e) => e.kind === 'space')) spaced++;
    if (st.home.some((h, k) => Math.hypot(h.x - st.set.mates[k][0], h.y - st.set.mates[k][1]) > 6 && k !== st.screen.k - 1)) moved++;
    for (let a = 0; a < 4; a++) for (let b = a + 1; b < 4; b++) if (Math.hypot(st.home[a].x - st.home[b].x, st.home[a].y - st.home[b].y) < 4) stacked++;
  }
  ok(spaced >= 70 && moved >= 60 && stacked === 0, `teammates space the floor around a drive, and no two share a spot (${spaced} drives, ${moved} moved, ${stacked} stacked)`);
  /* a big holding it on the block gets a cutter */
  let cuts = 0, inside = 0;
  for (let i = 0; i < 60; i++) {
    const st = P.start(sp('post', 'ct' + i, 'C'));
    for (let t = 0; t < 170 && !st.end; t++) P.step(st, {});
    if (st.events.some((e) => e.kind === 'cut') && st.cutter) { cuts++; if (dRim(st.off[st.cutter]) < 10) inside++; }
  }
  ok(cuts >= 55 && inside >= cuts * 0.9, `a man cuts through the lane when a big holds it on the block (${inside} of ${cuts} got inside)`);

  /* a shot held on the way to the rim is a finish */
  const drive = (rt, clear, hold, relAt) => {
    const st = P.start(sp('buzzer', 'ga', 'SG', null, rt));
    st.off[0].x = 0; st.off[0].y = 22; st.screen.phase = 'roll'; st.screen.rolled = true;
    if (clear) st.def.forEach((d, k) => { d.x = -20 + k * 10; d.y = 44; });
    let h = 0;
    for (let t = 0; t < 200 && !st.end; t++) {
      const d = dRim(st.off[0]);
      if (clear) st.def.forEach((dd, k) => { dd.x = -20 + k * 10; dd.y = 44; dd.vx = dd.vy = 0; });
      if (st.gather) { h++; P.step(st, d <= relAt ? { shoot: { rel: 0.6 } } : { hold: true }); }
      else P.step(st, { stick: [0, 1], hold: hold && d < 12 });
    }
    return st;
  };
  const lay = drive(RT, true, true, 8), dnk = drive(Object.assign({}, RT, { fin: 88, ath: 90 }), true, true, 5), flt = drive(RT, true, true, 11.5);
  ok(lay.end && lay.end.fin === 'layup' && lay.end.zone === 'rim' && lay.events.some((e) => e.kind === 'gather'), `Shoot held on a drive is a gather and a layup (${lay.end && (lay.end.fin || lay.end.kind)})`);
  ok(dnk.end && dnk.end.fin === 'dunk', `with the lane clear and the legs for it, it is a dunk (${dnk.end && (dnk.end.fin || dnk.end.kind)})`);
  ok(flt.end && flt.end.fin === 'floater' && flt.end.zone !== 'rim', `let go early, it is a floater (${flt.end && (flt.end.fin || flt.end.kind)})`);
  const still = P.start(sp('buzzer', 'st', 'SG')); for (let t = 0; t < 20; t++) P.step(still, { hold: true });
  ok(!still.gather && Math.hypot(still.off[0].x, still.off[0].y - 30) < 0.5, 'Shoot held standing up top is a jump shot: you do not move');
  const T = (o) => P.answerOf(cardOf('buzzer'), { kind: 'buzzer', end: Object.assign({ kind: 'shot', who: 0, zone: 'rim', open: -0.4, rel: 0.5 }, o) }).extra.touch;
  ok(T({ fin: 'layup' }) > T({}) && T({ zone: 'mid', fin: 'floater' }) < T({ zone: 'mid', open: 0.4 }), 'a finish on the move beats the same shot standing still, and a floater is the harder shot');

  /* sprint is held, and it runs out */
  const walk = P.start(sp('buzzer', 'sp', 'PG')), run = P.start(sp('buzzer', 'sp', 'PG'));
  for (let t = 0; t < 50; t++) { P.step(walk, { stick: [1, 0] }); P.step(run, { stick: [1, 0], sprint: true }); }
  const lead = run.off[0].x - walk.off[0].x, left = run.stamina;
  for (let t = 0; t < 130 && !run.end; t++) P.step(run, { stick: [t % 40 < 30 ? -1 : 1, 0], sprint: true });
  const spent = run.tired;
  for (let t = 0; t < 150 && !run.end; t++) P.step(run, {});
  ok(lead > 2 && left < 0.75 && walk.stamina === 1, `sprinting is quicker and spends the legs (${lead.toFixed(1)} ft ahead in under a second, ${(left * 100).toFixed(0)}% left)`);
  ok(spent && !run.tired && run.stamina > 0.35, 'held too long the legs go, and a breather brings them back');

  /* the dribble move reads the stick */
  const cross = (stick, close) => {
    const st = P.start(sp('buzzer', 'cr', 'PG'));
    if (close) for (let t = 0; t < 14; t++) P.step(st, { stick: [0, 1] });
    const x0 = st.off[0].x;
    P.step(st, { stick, move: 'cross' });
    const ev = st.events.find((e) => e.kind === 'cross');
    for (let t = 0; t < 9 && !st.end; t++) P.step(st, { stick });
    return { as: ev && ev.as, dx: st.off[0].x - x0 };
  };
  const cR = cross([1, 0]), cL = cross([-1, 0]), hz = cross([0, 0]), spn = cross([0, 1], true);
  ok(cR.as === 'cross' && cL.as === 'cross' && cR.dx > 1.5 && cL.dx < -1.5, `a crossover is a hard step the way the stick points (${cR.dx.toFixed(1)} ft, ${cL.dx.toFixed(1)} ft)`);
  ok(hz.as === 'hesi' && Math.abs(hz.dx) < 0.5 && spn.as === 'spin', `at rest it is a hesitation, into the man a spin (${hz.as}, ${spn.as})`);
}

section('11. nobody stands still');
{
  const sp = (kind, i, pos, look) => Object.assign(spec(kind, 'mo' + i, look), { you: { n: 'You', rt: RT, pos } });
  /* you hold the ball for three seconds: how far does everyone else travel? */
  let mateFt = 0, defFt = 0, far = 0, off = 0, ex = 0, n = 0, still = 0;
  for (let i = 0; i < 60; i++) {
    const st = P.start(sp(i % 2 ? 'buzzer' : 'clutch', i, 'PG', LOOKS[i % 4]));
    const path = { m: [0, 0, 0, 0], d: [0, 0, 0, 0, 0] }, last = { m: st.off.slice(1).map((o) => ({ x: o.x, y: o.y })), d: st.def.map((o) => ({ x: o.x, y: o.y })) };
    for (let t = 0; t < 240 && !st.end; t++) {
      P.step(st, {});
      st.off.slice(1).forEach((o, k) => { path.m[k] += Math.hypot(o.x - last.m[k].x, o.y - last.m[k].y); last.m[k] = { x: o.x, y: o.y }; if (Math.abs(o.x) > 25 || o.y < 0 || o.y > 47) off++; });
      st.def.forEach((o, k) => { path.d[k] += Math.hypot(o.x - last.d[k].x, o.y - last.d[k].y); last.d[k] = { x: o.x, y: o.y }; });
    }
    if (st.end) continue;
    n++;
    const sk = st.screen.k - 1;
    path.m.forEach((p, k) => { if (k !== sk) { mateFt += p / 3; if (p < 6) still++; } });
    path.d.forEach((p, k) => { if (k !== st.on && k !== st.screen.k) { defFt += p / 3; if (p < 2) still++; } });
    st.off.slice(1).forEach((o, k) => { if (k !== sk && Math.hypot(o.vx, o.vy) < 3 && Math.hypot(o.x - st.home[k].x, o.y - st.home[k].y) > 9) far++; });
    if (st.events.some((e) => e.kind === 'exchange' || (e.kind === 'cut' && e.back))) ex++;
  }
  console.log(`  four seconds with the ball in your hands: a teammate travels ${(mateFt / n).toFixed(1)} ft, a defender off the ball ${(defFt / n).toFixed(1)} ft`);
  ok(n >= 50 && still === 0, `no teammate and no defender off the ball stands still (${still} did, over ${n} possessions)`);
  ok(far === 0 && off === 0, `and nobody settles far off his spot, or leaves the floor (${far} far, ${off} off)`);
  ok(ex >= n * 0.9, `the weak side wing and corner trade places, or a denied man goes behind his man (${ex} of ${n})`);
  /* dribble at a teammate and he makes room */
  let room = 0, tried = 0;
  for (let i = 0; i < 40; i++) {
    const st = P.start(sp('buzzer', 'rm' + i, 'PG')), h = st.home[1];
    for (let t = 0; t < 150 && !st.end; t++) { const y = st.off[0], d = Math.hypot(h.x - y.x, h.y - y.y); P.step(st, d > 6 ? { stick: [(st.home[1].x - y.x) / d, (y.y - st.home[1].y) / d] } : {}); }
    if (st.end) continue;
    tried++; if (Math.hypot(st.off[2].x - st.off[0].x, st.off[2].y - st.off[0].y) > 8) room++;
  }
  ok(tried >= 25 && room >= tried * 0.9, `a teammate you dribble at makes room (${room} of ${tried})`);
  /* help the helper */
  const st = P.start(sp('buzzer', 'hh', 'SG'));
  for (let t = 0; t < 30; t++) P.step(st, {});
  st.off[0].x = 0; st.off[0].y = 13; st.hist.length = 0; st.hist.push({ x: 0, y: 13 });
  st.def[0].x = 0; st.def[0].y = 9;
  const calm = P.defTargets(st);
  st.def[0].y = 22;
  const beat = P.defTargets(st);
  const movedN = beat.filter((t, k) => k !== 0 && Math.hypot(t.x - calm[k].x, t.y - calm[k].y) > 0.5).length;
  ok(movedN >= 2, `beaten, one man helps and the next one over sinks to cover for him (${movedN} defenders change their spot)`);
}

section('12. you on defense');
{
  const DRT = { sho: 70, fin: 68, pla: 66, def: 66, reb: 55, ath: 70, iq: 66 };
  const ds = (kind, i, rt) => ({ kind, side: 'def', seed: 'cd:' + kind + ':' + i, you: { n: 'You', rt: rt || DRT, pos: 'SG' }, mates: [{ ovr: 78 }, { ovr: 76 }, { ovr: 74 }, { ovr: 80 }], opp: 78, look: null });
  const dk = Object.keys(P.DKINDS), N = 240;
  const run = (kind, bot, rt, tag) => { const T = [], I = {}, E = {}; let lost = 0; for (let i = 0; i < N; i++) { const st = P.play(ds(kind, (tag || '') + i, rt), bot); const a = P.answerOf(cardOf(kind), st), e = st.end; I[a.i] = 1; E[e.kind + (e.how ? ':' + e.how : '')] = 1; if (a.extra.lost) lost++; T.push(a.extra.touch == null ? 0 : a.extra.touch); } return { t: mean(T), I, E, lost }; };
  ok(dk.join(',') === 'stop,steal,block' && dk.every((k) => P.kindOf(cardOf(k)) === k) && P.kindOf({ id: 'moment', ctx: { m: 'ft' } }) === null && P.kindOf({ id: 'moment', ctx: { m: 'lob' } }) === null,
    'the stop, the passing lane and the chase are possessions; free throws and the lob stay one press');
  const s0 = P.start(ds('stop', 0)), b0 = P.start(ds('block', 0)), l0 = P.start(ds('steal', 0));
  ok([s0, b0, l0].every((s) => s.side === 'def') && P.movesOf(s0).map((m) => m.id).join(',') === 'double,burst' && P.movesOf(b0).map((m) => m.id).join(',') === 'burst', 'on defense your buttons are the defense\'s: the Double on a stop, and a sprint');
  ok(Math.hypot(s0.def[0].x - s0.off[0].x, s0.def[0].y - s0.off[0].y) < 5 && Math.hypot(s0.def[0].x, s0.def[0].y - P.RIM.y) < Math.hypot(s0.off[0].x, s0.off[0].y - P.RIM.y), 'on a stop you start between their scorer and the rim');
  ok(b0.def[0].y > b0.off[0].y + 2 && b0.off[0].y > 38, 'on a chase he is ahead of you, and both of you are a long way from the rim');
  ok(Math.hypot(l0.def[0].x - l0.off[1].x, l0.def[0].y - l0.off[1].y) < 7 && l0.ball.at === 0, 'on the swing pass your man is on the wing and the ball is up top');
  /* the same possession plays out the same */
  let same = 0; for (let i = 0; i < 30; i++) { const k = dk[i % 3], a = P.play(ds(k, 's' + i), P.dbots.decent()), b = P.play(ds(k, 's' + i), P.dbots.decent()); if (JSON.stringify(a.end) === JSON.stringify(b.end) && a.t === b.t) same++; }
  ok(same === 30, `30 defensive possessions played twice the same way end the same (${same})`);

  const R = {};
  for (const k of dk) R[k] = { decent: run(k, P.dbots.decent()), statue: run(k, P.dbots.statue()), jumpy: run(k, P.dbots.jumpy()), doubler: run(k, P.dbots.doubler()), stance: run(k, P.dbots.stance()) };
  console.log('  mean touch, decent / statue / jumpy: ' + dk.map((k) => k + ' ' + R[k].decent.t.toFixed(2) + ' / ' + R[k].statue.t.toFixed(2) + ' / ' + R[k].jumpy.t.toFixed(2)).join('  '));
  ok(dk.every((k) => R[k].decent.t > 0 && R[k].decent.t < 0.6), 'a decent defender earns a touch between 0 and 0.6 on every kind, as on offense');
  ok(R.stop.statue.t < R.stop.decent.t - 0.5 && R.steal.statue.t < R.steal.stance.t - 0.5, 'a man who stands and watches gets scored on');
  ok(R.stop.jumpy.lost > 10 && R.stop.jumpy.t < R.stop.decent.t, `leaving your feet at every twitch and reaching at everything gets you fouls (${R.stop.jumpy.lost} of ${N})`);
  ok(R.steal.jumpy.lost === N, 'jumping a pass that was never thrown is a bite, every time');
  ok(R.stop.decent.lost === 0 && R.steal.decent.lost === 0 && R.block.decent.lost === 0, 'a defender who waits for the real thing never bites');
  /* every answer of every card */
  ok(R.stop.decent.I[0] && R.stop.doubler.I[1] && R.steal.decent.I[0] && R.steal.stance.I[1] && R.block.decent.I[0] && R.block.statue.I[1], 'every answer of every card is reachable: guard him or double, jump it or stay home, chase him or let it go');
  ok(Object.keys(R.stop.doubler.I).join() === '1' && R.stop.doubler.t > 0 && R.stop.doubler.t < 0.6, `the Double is the card's second answer, and a tight trap earns it (${R.stop.doubler.t.toFixed(2)})`);
  const let0 = P.answerOf(cardOf('block'), P.play(ds('block', 'lg'), P.dbots.statue()));
  ok(let0.i === 1 && let0.extra.touch === undefined && !let0.extra.lost, 'never leaving your feet on a chase is letting it go: the second answer, with no touch');
  /* the timing of the jump is the contest */
  const tim = (react) => run('stop', P.dbots.decent(react), null, 'tm').t;
  const onTime = tim(0.3), early = tim(0.02), never = run('stop', (st) => { const b = P.dbots.decent()(st); delete b.contest; return b; }, null, 'tm').t;
  console.log(`  a stop, by when you leave your feet: on his release ${onTime.toFixed(2)}, at his first twitch ${early.toFixed(2)}, never ${never.toFixed(2)}`);
  ok(onTime > never + 0.1 && onTime > early + 0.1, 'a hand up at his release beats one that went too early, and beats none at all');
  const rd = (react) => run('steal', P.dbots.decent(react), null, 'rd').t;
  ok(rd(0.1) > rd(0.3) + 0.15, `reading the pass sooner earns more (${rd(0.1).toFixed(2)} against ${rd(0.3).toFixed(2)})`);
  /* the ratings count */
  const slow = run('block', P.dbots.decent(), Object.assign({}, DRT, { def: 50, ath: 52 }), 'rt').t, quick = run('block', P.dbots.decent(), DRT, 'rt').t;
  ok(quick > slow + 0.3, `slow legs do not catch him on a chase (${slow.toFixed(2)} against ${quick.toFixed(2)})`);
  /* a poke can knock it loose, and a great defender's does more often */
  const pokes = (rt) => { let n = 0; for (let i = 0; i < 200; i++) { const st = P.start(ds('stop', 'pk' + i, rt)); for (let t = 0; t < 400 && !st.end; t++) { const b = P.dbots.decent()(st); if (t % 75 === 40) b.steal = true; P.step(st, b); } n += st.pokes; } return n; };
  const pkHi = pokes(Object.assign({}, DRT, { def: 92, ath: 88 })), pkLo = pokes(Object.assign({}, DRT, { def: 48, ath: 50 }));
  ok(pkHi > pkLo && pkHi > 10, `a poke knocks it loose sometimes, a great defender's more often (${pkHi} against ${pkLo} in 200)`);
  /* the engine takes it: lost never succeeds, and a better touch gets more stops */
  const toS = (seed) => { const L = C.newLife({ seed, league, start: 'draft' }); let g = 0; while (g++ < 4000 && !(L.stage === 'nba' && L.history.length >= 1 && L.phase === 'early' && !L.pending.length)) { if (L.pending.length) C.choose(L, 0); else C.step(L); } return L; };
  const dcard = (L, m, i) => ({ id: 'moment', kind: 'moment', key: 'cd:' + m + ':' + L.seed + i, ctx: { m, opp: 'BOS', plays: [m, null] }, title: '', text: '', eyebrow: '', options: [{ label: 'a', hint: '' }, { label: 'b', hint: '' }] });
  let lostOk = 0, hi = 0, lo = 0;
  for (let i = 0; i < 120; i++) {
    const base = toS('cde' + (i % 6)), m = dk[i % 3];
    const a = JSON.parse(JSON.stringify(base)); a.pending.unshift(dcard(a, m, i)); const r0 = C.choose(a, 0, { touch: -1, lost: true }); if (r0 && r0.made) lostOk++;
    const b = JSON.parse(JSON.stringify(base)); b.pending.unshift(dcard(b, m, i)); const rh = C.choose(b, 0, { touch: 0.9 }); if (rh && rh.made) hi++;
    const c = JSON.parse(JSON.stringify(base)); c.pending.unshift(dcard(c, m, i)); const rl = C.choose(c, 0, { touch: -0.9 }); if (rl && rl.made) lo++;
  }
  ok(lostOk === 0 && hi > lo + 15, `the engine takes it: a foul or a bite is never a stop, and good defense gets more of them (${hi} against ${lo} of 120)`);
}

section('13. you read him');
{
  const sp = (kind, i, pos, look, rt) => Object.assign(spec(kind, 'rd' + i, look, rt), { you: { n: 'You', rt: rt || RT, pos } });
  const D = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), RIM = P.RIM;
  const all = (r) => Object.assign({}, RT, { sho: r, fin: r, pla: r, def: r, reb: r, ath: r, iq: r });
  /* the man on you, three and a half feet off and doing one thing */
  const face = (i, pos, state, rt) => {
    const st = P.start(sp(pos === 'C' ? 'post' : 'buzzer', i, pos, null, rt)), d = st.def[0], y = st.off[0];
    if (pos !== 'C') { y.x = 0; y.y = 24; }
    const n = D(y, RIM); d.x = y.x + (RIM.x - y.x) / n * 3.4; d.y = y.y + (RIM.y - y.y) / n * 3.4;
    d.lean = state === 'lean' ? 0.95 : 0; d.heels = state === 'back' ? 0.95 : 0; d.reach = state === 'reach' ? 0.3 : 0; st.pushT = state === 'push' ? 1.2 : 0;
    return st;
  };
  const tryIt = (id, state, n, rt, dir) => { let bit = 0, lost = 0, broke = 0; const pos = id === 'drop' || id === 'fake' || state === 'push' ? 'C' : 'PG'; for (let i = 0; i < n; i++) { const st = face(id + state + i, pos, state, rt); P.step(st, { move: id, dir: dir || (id === 'cross' || id === 'drop' ? -1 : 0) }); const e = st.events.find((x) => x.kind === id || x.as === id); if (e && e.bit) bit++; if (e && e.broke) broke++; if (st.end) lost++; } return { bit: bit / n, lost: lost / n, broke: broke / n }; };
  const seen = ['lean', 'reach', 'back', 'push', 'set'].map((s) => P.stanceOf(face('s', s === 'push' ? 'C' : 'PG', s)).id);
  ok(seen.join() === 'lean,reach,back,push,set', `what he is doing has a word: ${seen.join(', ')}`);
  const rows = [], bad = [];
  for (const id in P.BEATS) {
    const B = P.BEATS[id], win = Math.min(...B.beats.map((s) => tryIt(id, s, 200).bit)), lose = Math.max(...B.loses.map((s) => tryIt(id, s, 200, null, s === 'lean' && B.beats.includes('lean') ? 1 : 0).bit));
    rows.push(`${id} beats ${B.beats.join('/')} ${(win * 100).toFixed(0)}%, loses to ${B.loses.join('/')} ${(lose * 100).toFixed(0)}%`);
    if (!(win > 0.5 && lose < 0.12 && win > lose + 0.4)) bad.push(id);
  }
  console.log('  ' + rows.join('\n  '));
  ok(bad.length === 0 && Object.keys(P.BEATS).length === 6, `every move beats what it should and loses to what it should (${bad.join(', ') || 'all six'})`);
  ok(tryIt('cross', 'lean', 200, null, 1).bit < 0.1, 'a crossover into the way he is leaning fools nobody');
  ok(tryIt('cross', 'reach', 500).lost > tryIt('cross', 'set', 500).lost + 0.08, 'and one in front of a hand that is already out can cost you the ball');
  const deep = tryIt('cross', 'lean', 600, all(88)), poor = tryIt('cross', 'lean', 600, all(50)), guess = tryIt('cross', 'set', 600, all(88));
  ok(deep.broke > 0.2 && poor.broke < deep.broke / 2 && guess.broke === 0, `only a deep mistake read right puts him on the floor, and a handle does it (${(deep.broke * 100).toFixed(0)}% of those, ${(poor.broke * 100).toFixed(0)}% for a poor one, never on a guess)`);
  /* the states come from what you do, not from a coin */
  const from = (stick, look) => { const c = {}; for (let i = 0; i < 40; i++) { const st = P.start(sp('buzzer', 'fr' + i, 'PG')); for (let t = 0; t < 40 && !st.end; t++) { P.step(st, { stick }); const s = P.stanceOf(st); if (s.id !== 'reach') c[s.id + (s.dir > 0 ? 'R' : s.dir < 0 ? 'L' : '')] = 1; } } return Object.keys(c); };
  const right = from([1, 0]), left = from([-1, 0]), at = from([0, 1]);
  ok(right.includes('leanR') && !right.includes('leanL') && left.includes('leanL') && !left.includes('leanR') && at.includes('back'), `go across and he leans with you, come at him and he backs up (${right.join('/')}, ${left.join('/')}, ${at.join('/')})`);

  /* no press is lost, and his feet are feet */
  const bf = P.start(sp('buzzer', 'bf', 'PG')); P.step(bf, { move: 'cross', dir: 1 }); for (let t = 0; t < 4; t++) P.step(bf, {}); P.step(bf, { move: 'stepback' }); for (let t = 0; t < 30; t++) P.step(bf, {});
  ok(bf.events.filter((e) => e.kind === 'cross' || e.kind === 'stepback').map((e) => e.kind).join() === 'cross,stepback', 'a move pressed in the middle of another waits its turn');
  const feet = (first) => { const st = P.start(sp('buzzer', 'ft', 'PG')); st.off[0].x = 0; for (let t = 0; t < 30; t++) P.step(st, { stick: [first, 0], sprint: true }); let n = 0; while (st.off[0].vx < 8 && n++ < 60) P.step(st, { stick: [1, 0] }); return n; };
  const go = feet(0), back = feet(-1), first = (() => { const st = P.start(sp('buzzer', 'f1', 'PG')); P.step(st, { stick: [1, 0] }); P.step(st, { stick: [1, 0] }); P.step(st, { stick: [1, 0] }); return st.off[0].vx; })();
  ok(first > 2 && back > go + 6, `he answers the stick at once (${first.toFixed(1)} ft/s in three ticks), and turning back at a sprint costs him (${back} ticks against ${go})`);
  const ln = (push) => { const st = P.start(sp('buzzer', 'ln', 'PG')); st.off[0].x = 24.6; st.off[0].vx = 12; for (let t = 0; t < 8 && !st.end; t++) P.step(st, { stick: [push, 0] }); return st.end; };
  ok(!ln(0) && ln(1) && ln(1).how === 'out', 'carried to the line he keeps a foot in; pushed over it he is out');

  /* the green */
  const M = (f, x, y) => { const st = P.start(sp('buzzer', 'm', 'SG')); st.off[0].x = x == null ? 0 : x; st.off[0].y = y == null ? 29 : y; st.def.forEach((d, k) => { d.x = -20 + k * 10; d.y = 46; }); f(st); return P.meterOf(st); };
  const open = M(() => {}), near = M((st) => { st.def[0].x = 0; st.def[0].y = 26.5; }), tired = M((st) => { st.stamina = 0.1; }), spent = M((st) => { st.tired = true; }), run = M((st) => { st.off[0].vx = 15; }), far = M(() => {}, 0, 33), rush = M((st) => { st.hurry = 1; }), sb = M((st) => { st.off[0].vx = 15; st.lastMove = { id: 'stepback', bit: true, at: 0 }; });
  console.log(`  the green, against open and rested (${open.k.toFixed(2)}): a hand in your face ${near.k.toFixed(2)}, tired ${tired.k.toFixed(2)}, spent ${spent.k.toFixed(2)}, on the run ${run.k.toFixed(2)}, too deep ${far.k.toFixed(2)}, rushed ${rush.k.toFixed(2)}`);
  ok([near, tired, spent, run, far, rush].every((m) => m.k < open.k * 0.9) && spent.k < tired.k && sb.k > run.k * 1.1, 'the green is wider open, rested, set and close, and tighter without any of them');
  ok(M(() => {}).rate === RT.sho && M(() => {}, 0, 18).rate === (RT.sho + RT.iq) / 2 && M(() => {}, 0, 8).rate === (RT.fin + RT.ath) / 2, 'and it starts from his own rating from that spot');
  const dv = P.meterOf({ driver: {}, off: [{ x: 0, y: 29 }], def: [], spec: { you: { rt: RT } } });
  ok(dv.k === 1 && P.padOf({ driver: {}, role: 'guard' }) === null && P.stanceOf({ driver: {}, off: [{}] }).id === 'off', 'a page with its own play keeps the plain meter and the plain buttons');
  /* beating him opens the shot */
  const jump = (id, state) => { const o = []; for (let i = 0; i < 120; i++) { const st = face('jp' + i, 'SG', state, all(80)); P.step(st, { move: id, dir: -1 }); while (st.move && !st.end) P.step(st, {}); for (let t = 0; t < 47 && !st.end; t++) P.step(st, { hold: true }); if (!st.end) o.push(P.openOf(st, st.off[0])); } return mean(o); };
  const won = jump('stepback', 'back'), lostIt = jump('stepback', 'reach');
  ok(won > 0.1 && won > lostIt + 0.5, `a step back that was read is an open jumper by the time it goes, and one that was not is not (${won.toFixed(2)} against ${lostIt.toFixed(2)})`);

  /* at the rim */
  const E = (o) => P.answerOf(cardOf('buzzer'), { kind: 'buzzer', end: Object.assign({ kind: 'shot', who: 0, zone: 'rim', fin: 'layup', open: -0.8, rel: 0.4, front: true }, o) }).extra.touch;
  ok(E({ contact: true, power: 1 }) > E({}) + 0.1 && E({ contact: true, power: 0 }) < E({}), 'through him pays for a strong finisher and costs a slight one');
  /* (held the three quarters of a second the green takes, as a thumb holds it) */
  const rim = (aim, rt) => { const c = { charge: 0, around: 0, contact: 0, n: 0 }; for (let i = 0; i < 200; i++) { const st = P.start(sp('poster', 'rm' + i, 'SG', null, rt)); let t = 0; while (!st.end && t++ < 400) { const y = st.off[0]; if (st.gather) P.step(st, st.gather.t > 0.78 ? { shoot: { rel: 0.5 }, aim } : { hold: true, aim }); else P.step(st, { stick: [(RIM.x - y.x) / (D(y, RIM) || 1), 1], hold: D(y, RIM) < 11.5 }); } c.n++; if (st.end.how === 'charge') c.charge++; if (st.end.around) c.around++; if (st.end.contact) c.contact++; } return c; };
  const through = rim([0, 1]), side = rim([1, 0], all(85)), slow = rim([1, 0], all(50)), plain = rim([0, 0]);
  ok(through.contact > 60 && plain.contact === 0 && plain.around === 0 && side.around > slow.around + 15 && slow.around > 20, `the stick says how: at him is contact (${through.contact} of 200), to a side is around him (${side.around} for a great finisher, ${slow.around} for a poor one), at rest is a layup`);

  /* three passes, led */
  const lane = (o) => { const st = P.start(sp('buzzer', 'lp', 'PG')); st.off[0].x = 0; st.off[0].y = 28; st.off[1].x = -4; st.off[1].y = 9; st.off[1].vx = st.off[1].vy = 0; st.def.forEach((d, k) => { d.x = 22; d.y = 44 - k; }); const u = o.u; st.def[2].x = -4 * u + o.off; st.def[2].y = 28 - 19 * u; return ['chest', 'lob', 'bounce'].map((h) => P.laneSafe(st, 1, h)); };
  const mid = lane({ u: 0.5, off: 0.2 }), arm = lane({ u: 0.5, off: 1.3 }), end = lane({ u: 1.05, off: 0.5 });
  ok(mid[0] < 0.75 && mid[1] === 1 && arm[2] === 1 && arm[0] < 1 && end[1] < 0.75, `a man in the lane is there for a straight pass and not for a lob (${mid.map((v) => v.toFixed(2)).join('/')}), a bounce goes past a man half a step off it (${arm.map((v) => v.toFixed(2)).join('/')}), and a man at the end of it has the lob (${end.map((v) => v.toFixed(2)).join('/')})`);
  const ld = P.start(sp('buzzer', 'ld', 'PG')); ld.off[2].vx = -12; ld.off[2].vy = -4; const L2 = P.leadOf(ld, 2, 'chest');
  ok(L2.x < ld.off[2].x - 3 && L2.y < ld.off[2].y - 1, `a pass is led to where he is going (${(ld.off[2].x - L2.x).toFixed(1)} feet ahead of him)`);
  let oop = 0, oopOpen = [], chs = [];
  for (let i = 0; i < 200; i++) for (const how of ['lob', 'chest']) { const st = P.start(sp('buzzer', 'op' + i, 'PG')); st.off[1].x = -8; st.off[1].y = 15; st.def[1].x = -9; st.def[1].y = 20; st.home[0] = { x: -3.5, y: 7 }; st.cutter = 1; for (let t = 0; t < 8; t++) P.step(st, {}); if (st.end) continue; P.step(st, { pass: 1, how }); for (let t = 0; t < 300 && !st.end; t++) P.step(st, {}); if (st.end.kind !== 'shot' || !st.end.who) continue; if (how === 'lob') { if (st.end.oop) oop++; oopOpen.push(st.end.open); } else chs.push(st.end.open); }
  ok(oop > 120 && mean(oopOpen) > mean(chs) + 0.1, `a lob to a man behind his man is caught at the rim (${oop} of 200), and beats throwing it at him (${mean(oopOpen).toFixed(2)} against ${mean(chs).toFixed(2)})`);
  const gg = P.start(sp('buzzer', 'gg', 'PG')); P.step(gg, { pass: 1 }); for (let t = 0; t < 200 && !gg.end && gg.ball.at !== 1; t++) P.step(gg, {}); for (let t = 0; t < 60 && !gg.end && gg.ball.at !== 0; t++) P.step(gg, { back: true });
  ok(!gg.end && gg.ball.at === 0 && gg.events.some((e) => e.kind === 'back'), 'ask for it back and he gives it back');
  const g2 = P.start(sp('buzzer', 'gg', 'PG')); P.step(g2, { pass: 1 }); for (let t = 0; t < 14; t++) P.step(g2, {}); const air = !!g2.ball.fly; P.step(g2, { back: true }); for (let t = 0; t < 90 && !g2.end && g2.ball.at !== 0; t++) P.step(g2, {});
  ok(air && !g2.end && g2.ball.at === 0, 'and asked for while the pass is still in the air, it still comes back');
  let dn = 0, cut = 0; for (let i = 0; i < 80; i++) { const st = P.start(sp('buzzer', 'dn' + i, 'PG')); for (let t = 0; t < 200 && !st.end; t++) P.step(st, {}); if (st.events.some((e) => e.kind === 'deny')) { dn++; if (st.events.some((e) => e.kind === 'cut' && e.back)) cut++; } }
  ok(dn > 20 && dn < 60 && cut >= dn * 0.8, `some nights a man is denied, and goes behind his man for it (${dn} of 80, ${cut} cut)`);

  /* the screen */
  const when = (call, dir) => { const st = P.start(sp('buzzer', 'sc', 'PG')); for (let t = 0; t < 300 && !st.end; t++) { P.step(st, { call: call && t === 5, dir }); if (st.screen.phase === 'set') break; } return { t: st.t, side: st.screen.side }; };
  const called = when(true, 1), alone = when(false), lf = when(true, -1);
  ok(called.t < alone.t - 1 && called.side === 1 && lf.side === -1, `the screen comes when you call it, on the side you ask (${called.t.toFixed(1)} s against ${alone.t.toFixed(1)} left alone)`);
  const cov = {}; for (let i = 0; i < 60; i++) cov[P.start(sp('buzzer', 'cv' + i, 'PG')).cover] = 1;
  ok(Object.keys(cov).sort().join() === P.COVERS.slice().sort().join() && LOOKS.every((l) => P.start(sp('buzzer', 'c', 'PG', l)).cover === l), `the defense picks what it does with it (${Object.keys(cov).join(', ')}), and a card that showed a look keeps its word`);

  /* the legs, and mashing */
  const legs = (moves) => { const st = face('lg', 'PG', 'set'); moves.forEach((m) => { P.step(st, { move: m }); for (let t = 0; t < 56 && !st.end; t++) P.step(st, {}); }); return st; };
  const tm = legs(['hesi']).stamina, sp0 = P.start(sp('buzzer', 'lg2', 'PG')); sp0.def[0].lean = 0; P.step(sp0, { move: 'stepback' });
  ok(sp0.stamina < 0.95 && sp0.hurry > 0.3 && tm <= 1, `a move costs the legs, and a guess is hurried (${sp0.stamina.toFixed(2)} of the legs left, hurry ${sp0.hurry.toFixed(2)})`);
  const T = {}; for (const pos of ['SG', 'C']) for (const kind of ['buzzer', 'clutch', 'post']) {
    const run = (b) => { const o = []; for (let i = 0; i < 240; i++) o.push(P.answerOf(cardOf(kind), P.play(sp(kind, 'rv' + i, pos, kind === 'clutch' ? LOOKS[i % 4] : null, all(75)), b())).extra.touch); return mean(o); };
    const mash = () => { let n = 0; const ids = pos === 'C' ? ['drop', 'spin', 'fake'] : ['cross', 'hesi', 'spin', 'stepback']; return (st) => { n++; return st.ball.at !== 0 ? {} : n > 150 ? { shoot: { rel: 0.5 } } : n % 9 === 0 ? { move: ids[(n / 9) % ids.length | 0], dir: n % 2 ? 1 : -1 } : { stick: [Math.sin(n / 7), 0.4], sprint: true }; }; };
    T[pos + ' ' + kind] = [run(() => P.bots.sharp(0.5)), run(() => P.bots.decent(0.5)), run(mash)];
  }
  console.log('  touch, the same release: reads him / plays it plain / mashes: ' + Object.keys(T).map((k) => k + ' ' + T[k].map((v) => v.toFixed(2)).join(' / ')).join('  '));
  ok(Object.values(T).every((r) => r[1] > r[2] + 0.1), 'mashing every button earns less than playing it plain, everywhere');
  ok(mean(Object.values(T).map((r) => r[0] - r[1])) > 0 && Object.values(T).every((r) => r[0] > r[1] - 0.1), 'and reading him earns at least as much as playing it plain, and more on the whole');

  /* on defense: he reads you, a steal is a bet, a stop needs the board */
  const ds = (i, rt) => ({ kind: 'stop', side: 'def', seed: 'cr:' + i, you: { n: 'You', rt: rt || RT, pos: 'SG' }, mates: [{ ovr: 78 }, { ovr: 76 }, { ovr: 74 }, { ovr: 80 }], opp: 78, look: null });
  const shook = (lean) => { let n = 0; for (let i = 0; i < 40; i++) { const st = P.start(ds('sk' + i)); st.ai.tell = { t: 0.23, dir: 1, then: 'drive' }; st.lean = lean; P.step(st, {}); P.step(st, {}); if (st.events.some((e) => e.kind === 'cross' && e.bit)) n++; } return n; };
  ok(shook(0.9) === 40 && shook(0) === 0 && shook(-0.9) === 0, 'chase the side he shows you and he crosses you over; sit on it and he does not');
  const poke = (exp) => { let got = 0, gone = 0, foul = 0; for (let i = 0; i < 400; i++) { const st = P.start(ds('pk' + i)), h = st.off[0], y = st.def[0], n = D(h, RIM); y.x = h.x + (RIM.x - h.x) / n * 2.5; y.y = h.y + (RIM.y - h.y) / n * 2.5; st.ai.exposed = exp ? 0.3 : 0; P.step(st, { steal: true }); if (st.pokes) got++; if (st.events.some((e) => e.kind === 'gone')) gone++; if (st.end) foul++; } return { got: got / 400, gone: gone / 400, foul: foul / 400 }; };
  const pe = poke(true), pn = poke(false);
  ok(pe.got > pn.got * 2.5 && pn.gone > 0.6 && pn.foul > 0.02, `a steal is there while the ball changes hands (${(pe.got * 100).toFixed(0)}% against ${(pn.got * 100).toFixed(0)}%), and a miss lets him by (${(pn.gone * 100).toFixed(0)}%) or is a whistle (${(pn.foul * 100).toFixed(0)}%)`);
  const bx = (press) => { const o = []; let n = 0; for (let i = 0; i < 200; i++) { const st = P.play(ds('bx' + i), (() => { const b = P.dbots.decent(); return (s) => s.board ? (press != null && s.board.t >= press ? { contest: true } : {}) : b(s); })()); if (st.end.box == null) continue; n++; o.push(P.answerOf(cardOf('stop'), st).extra.touch); } return { n, t: mean(o) }; };
  const b0 = bx(0.1), b1 = bx(0.4), b2 = bx(null);
  ok(b0.n > 40 && b0.t > b1.t && b1.t > b2.t && b0.t > b2.t + 0.12, `a jumper is not a stop until somebody boxes out: at once ${b0.t.toFixed(2)}, late ${b1.t.toFixed(2)}, never ${b2.t.toFixed(2)} (${b0.n} jumpers)`);
  const wh = (r) => { const c = {}; for (let i = 0; i < 120; i++) { const e = P.play(ds('wh' + i), P.dbots.decent(r)).end; if (e.when && e.zone !== 'rim') c[e.when] = (c[e.when] || 0) + 1; } return Object.keys(c).sort((a, b) => c[b] - c[a])[0]; };
  ok(wh(0) === 'early' && wh(0.24) === 'on' && wh(9) === 'none', `and it says when you jumped (${wh(0)}, ${wh(0.24)}, ${wh(9)})`);
}

section('14. a read on every defensive card');
{
  const DRT = { sho: 70, fin: 68, pla: 66, def: 70, reb: 64, ath: 70, iq: 70 };
  const ds = (kind, i, o, rt) => Object.assign({ kind, side: 'def', seed: 'r2:' + kind + ':' + i, you: { n: 'You', rt: rt || DRT, pos: 'SG' }, mates: [{ ovr: 78 }, { ovr: 76 }, { ovr: 74 }, { ovr: 80 }], opp: 78, look: null }, o);
  const touch = (kind, st) => P.answerOf(cardOf(kind), st).extra.touch, has = (st, k) => st.events.find((e) => e.kind === k);

  /* THE SCREEN. Sixty cards of each want, each way round it */
  let n = 0, dealt = 0; for (let i = 0; i < 300; i++) { n++; if (P.start(ds('stop', 'd' + i)).pick) dealt++; }
  ok(dealt > n * 0.35 && dealt < n * 0.65, `about half the stops have a screen in them (${dealt} of ${n})`);
  const T = {}, went = {}; let set = 0, total = 0, stood = 0;
  for (const wants of ['shot', 'rim']) for (const way of ['over', 'under', 'switch']) { const o = []; let same = 0; for (let i = 0; o.length < 120 && i < 600; i++) { const sp = ds('stop', 'w' + i, { pick: true }); if (P.start(sp).pick.wants !== wants) continue; const st = P.play(sp, P.dbots.decent(0.28, way)); total++; if (has(st, 'pset')) set++; const w = has(st, 'way'); if (w && w.as === way) same++; o.push(touch('stop', st)); if (st.t < 3) stood++; } T[wants + ' ' + way] = mean(o); went[wants + ' ' + way] = same / o.length; }
  console.log('  the screen, touch by what he wants and what you did: ' + Object.keys(T).map((k) => k + ' ' + T[k].toFixed(2)).join('  '));
  ok(set > total * 0.97, `it gets set (${set} of ${total})`);
  ok(Object.values(went).every((v) => v > 0.7), `and where your feet went is what you did: in front is over, behind is under, standing on it is a switch (${Object.keys(went).map((k) => k + ' ' + (went[k] * 100).toFixed(0) + '%').join(', ')})`);
  ok(T['shot over'] > T['shot under'] + 0.12 && T['rim under'] > T['rim over'] + 0.12, 'over is the answer to a shooter and under is the answer to a driver, and each is wrong on the other night');
  ok(T['shot switch'] < T['shot over'] && T['rim switch'] < T['rim under'] && Object.values(T).every((v) => v > -0.35 && v < 0.6), 'a switch is never the best of the three, and none of them is hopeless or a gift');
  /* on a pad of keys (eight ways), a sixth of a second late, from a camera that is turned */
  const keyed = (way) => { let hit = 0; const N = 200; for (let i = 0; i < N; i++) { const st = P.start(ds('stop', 'k' + i, { pick: true })), b = P.dbots.decent(0.28, way), late = [], a = ((i % 7) - 3) * 0.2, c = Math.cos(a), n2 = Math.sin(a); let g = 0; while (!st.end && !has(st, 'way') && g++ < 900) { const x = b(st), q = x.stick || [0, 0], on = (v) => (v > 0.35 ? 1 : v < -0.35 ? -1 : 0), kx = on(q[0] * c - q[1] * n2), ky = on(q[1] * c + q[0] * n2), m = Math.hypot(kx, ky) || 1; late.push([(kx * c + ky * n2) / m, (ky * c - kx * n2) / m]); x.stick = late.length > 10 ? late.shift() : [0, 0]; P.step(st, x); } if (has(st, 'way') && has(st, 'way').as === way) hit++; } return hit / N; };
  const KY = ['over', 'under', 'switch'].map(keyed);
  ok(KY.every((v) => v > 0.75), `and on keys, a sixth of a second late, what you meant is still what you did (over ${(KY[0] * 100).toFixed(0)}%, under ${(KY[1] * 100).toFixed(0)}%, switch ${(KY[2] * 100).toFixed(0)}%)`);
  const early = (() => { let k = 0, m = 0; for (let i = 0; i < 60; i++) { const st = P.start(ds('stop', 'e' + i, { pick: true })), b = P.dbots.decent(0.28, 'over'); let g = 0; while (!st.end && g++ < 900) { const p = st.pick, inp = b(st); if (p.phase === 'come' && p.comeT && st.t - p.comeT > 0.5) { /* already on his way round as it is being set */ const y = st.def[0], h = st.home[p.k], d = Math.hypot(h.x - y.x, h.y - 3 - y.y) || 1; inp.stick = [(h.x - y.x) / d, (y.y - h.y + 3) / d]; } if (p.phase === 'set') { const y = st.def[0], at = P.pickSpot(st, y), q = P.pickPath(st, at.u < 0 ? 'over' : 'under')[at.a < -0.9 ? 0 : 1], d = Math.hypot(q.x - y.x, q.y - y.y) || 1; inp.stick = [(q.x - y.x) / d, (y.y - q.y) / d]; inp.sprint = true; } P.step(st, inp); if (has(st, 'reject') || has(st, 'way')) break; } if (has(st, 'pset')) m++; if (has(st, 'reject')) k++; } return [k, m]; })();
  ok(early[0] > early[1] * 0.4, `jump round it before he uses it and he goes the other way (${early[0]} of ${early[1]})`);
  let fed = 0, sw = 0, solid = 0; for (let i = 0; i < 80; i++) { const st = P.start(ds('stop', 'f' + i, { pick: true })), b = P.dbots.decent(0.28, 'switch'); let g = 0; while (!st.end && g++ < 900) { const inp = has(st, 'way') ? {} : b(st); P.step(st, inp); if (st.pick.phase === 'go' && Math.hypot(st.def[0].x - st.off[st.pick.k].x, st.def[0].y - st.off[st.pick.k].y) < 1.9) solid++; } if (has(st, 'way') && has(st, 'way').as === 'switch') { sw++; if (st.end.fed) fed++; } }
  ok(sw > 60 && fed > sw * 0.8 && solid === 0, `switch and leave their big alone and he gets it on his way to the rim (${fed} of ${sw}), and nobody goes through a screen (${solid} ticks)`);
  const plain = P.play(ds('stop', 'pl', { pick: false }), P.dbots.decent()); ok(!plain.pick && !has(plain, 'pick'), 'a stop with no screen has none');

  /* THE LANE. The step tells the truth, and the pass over you is caught late */
  let lied = 0, stepN = 0, fakes = 0, lobC = 0, lobF = 0;
  for (let i = 0; i < 200; i++) { const st = P.start(ds('steal', 'l' + i)), crowd = i % 2, b = P.dbots.decent(9); let g = 0; while (!st.end && !has(st, 'pass') && g++ < 600) { const A = st.off[1], H = st.off[0], y = st.def[0], u = crowd ? 0.36 : 0.12, x = A.x + (H.x - A.x) * u, z = A.y + (H.y - A.y) * u - (crowd ? 0 : 3), d = Math.hypot(x - y.x, z - y.y); P.step(st, { stick: d > 0.4 ? [(x - y.x) / d, (y.y - z) / d] : [0, 0] }); } const p = has(st, 'pass'), q = has(st, 'pstep'); if (has(st, 'pfake')) { fakes++; if (q && q.t < has(st, 'pfake').t) lied++; } if (p) { stepN++; if (!q || p.t - q.t < 0.2 || p.t - q.t > 0.3) lied++; if (p.how === 'lob') crowd ? lobC++ : lobF++; } }
  ok(stepN > 150 && fakes > 60 && lied === 0, `every real pass starts with a step a quarter second before it, and no fake has one (${stepN} passes, ${fakes} fakes, ${lied} lies)`);
  ok(lobC > lobF * 2 && lobC > 10, `crowd the lane and it goes over you (${lobC} of 100, ${lobF} when you do not)`);
  const jump = (how, at) => { const o = []; for (let i = 0; i < 100; i++) { const st = P.start(ds('steal', 'j' + i, { force: { pass: how } })), b = P.dbots.decent(9); let g = 0; while (!st.end && g++ < 900) { const inp = b(st); if (at === 'step' ? st.swing.step && !st.swing.thrown : st.ball.fly && st.ball.fly.t / st.ball.fly.dur >= at) inp.steal = true; P.step(st, inp); } o.push(touch('steal', st)); } return mean(o); };
  const J = { step: jump('chest', 'step'), soon: jump('chest', 0.1), late: jump('chest', 0.7), lobSoon: jump('lob', 0.1), lobLate: jump('lob', 0.66), lobStep: jump('lob', 'step') };
  console.log('  jumping it: ' + Object.keys(J).map((k) => k + ' ' + J[k].toFixed(2)).join('  '));
  ok(J.step > J.soon && J.soon > J.late + 0.4, 'a straight one: on his step is best, then at once, and late is nothing');
  ok(J.lobLate > 0.3 && J.lobSoon < -0.5 && J.lobStep < -0.5, 'one over the top: early is under it, and it is yours as it comes down');
  const lean = P.start(ds('steal', 'ch', {})); lean.swing.passAt = 9; lean.swing.fakeAt = null; let warn = null; while (!lean.end && lean.t < 4) { P.step(lean, { stick: [(lean.off[0].x - lean.def[0].x) / 10, (lean.def[0].y - lean.off[0].y) / 10] }); if (warn == null && P.laneOf(lean).seen > 0) warn = lean.t; }
  ok(lean.end && lean.end.how === 'cheat' && has(lean, 'seen') && lean.end && lean.t - warn > 0.45, `lean too far into the lane and he sees you, with half a second to get back (${lean.end && (lean.t - warn).toFixed(2)} s)`);

  /* THE CHASE */
  const chase = (fin, bot, rt) => { const o = []; let bit = 0; for (let i = 0; i < 120; i++) { const st = P.play(ds('block', 'c' + i, { force: { fin } }, rt), bot()); o.push(touch('block', st)); if (st.end.flew) bit++; } return { t: mean(o), bit }; };
  const good = () => P.dbots.decent(0.12), bites = () => { const b = good(); return (st) => { const x = b(st); if (st.shot && st.shot.fake && st.shot.t > 0.1) x.contest = true; return x; }; }, straight = () => { const b = good(); let side = 0; return (st) => { const x = b(st); if (st.ai.fin && !side) side = -(st.ai.side || 1); if (side && !st.shot) { const f = st.off[0], d = Math.hypot(P.RIM.x - f.x, P.RIM.y - f.y) || 1, rx = -(P.RIM.y - f.y) / d, ry = (P.RIM.x - f.x) / d, tx = f.x + rx * side * 5.5, ty = f.y + ry * side * 5.5, y = st.def[0], q = Math.hypot(tx - y.x, ty - y.y) || 1; x.stick = [(tx - y.x) / q, (y.y - ty) / q]; } return x; }; };
  const C1 = { stay: chase('stop', good), bite: chase('stop', bites), with: chase('side', good), wrong: chase('side', straight) };
  console.log('  the chase: he stops and you stay down ' + C1.stay.t.toFixed(2) + ', you bite ' + C1.bite.t.toFixed(2) + '; he goes to a side and you go with him ' + C1.with.t.toFixed(2) + ', the other way ' + C1.wrong.t.toFixed(2));
  ok(C1.stay.bit === 0 && C1.bite.bit > 80 && C1.stay.t > C1.bite.t + 0.5, 'he stops short: stay down and he is yours, leave your feet and you fly by him');
  ok(C1.with.t > C1.wrong.t + 0.5, 'he goes round to the side you are not on: go with him or watch it');
  const fins = {}; let told = 9; for (let i = 0; i < 240; i++) { const st = P.play(ds('block', 'k' + i), P.dbots.decent()); fins[st.end.fin] = (fins[st.end.fin] || 0) + 1; const l = has(st, 'look'), w = has(st, 'windup'); if (l && w) told = Math.min(told, w.t - l.t); }
  ok(['lay', 'side', 'stop'].every((k) => fins[k] > 20) && told > 0.35, `he does all three, and always shows it first (${Object.keys(fins).map((k) => k + ' ' + fins[k]).join(', ')}; ${told.toFixed(2)} s ahead at the least)`);
}

section('15. the big is planted in the lane');
{
  const at = (v) => ({ sho: v, fin: v, pla: v, def: v, reb: v - 6, ath: v, iq: v }), dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), R = P.RIM;
  const at1 = (i, v) => ({ kind: 'poster', seed: 'pl' + i, you: { n: 'You', rt: at(v), pos: ['PG', 'SG', 'SF'][i % 3] }, mates: [{ ovr: 78 }, { ovr: 76 }, { ovr: 74 }, { ovr: 80 }], opp: 78, look: null });
  /* the card's own odds (career/season.js), so a read is worth what the career says it is */
  const odds = (i, v) => (i ? 0.8 : Math.max(0.2, Math.min(0.75, 0.34 + (v - 60) * 0.008))), pays = (st, v) => { const a = P.answerOf(cardOf('poster'), st); return a.extra.lost ? 0 : Math.max(0.05, Math.min(0.9, odds(a.i, v) + a.extra.touch * 0.2)); };
  const go = (st) => { const y = st.off[0], d = dist(y, R) || 1; return [-y.x / d, (y.y - R.y) / d]; }, rel = 0.75;
  const drive = (aim) => () => { let lean = 0; return (st) => { const y = st.off[0], s = P.stanceOf(st); if (s.dir && !st.gather) lean = s.dir; const a = dist(y, st.def[0]) < 5 ? aim(lean) : [0, 0]; return st.gather ? (st.gather.t > 0.6 ? { shoot: { rel }, aim: a } : { hold: true, aim: a }) : { stick: go(st), sprint: true, hold: dist(y, R) < 11 }; }; };
  const BOT = { straight: drive(() => [0, 0]), through: drive(() => [0, 1]), open: drive((l) => [-l || 1, 0]), wrong: drive((l) => [l || 1, 0]),
    pull: () => { let h = 0; return (st) => { if (h || dist(st.off[0], R) < 16) { h += 1 / 60; return h > 0.75 ? { shoot: { rel } } : { hold: h > 0.05, stick: [0, 0] }; } return { stick: go(st), sprint: true }; }; },
    wing: () => (st) => { if (st.ball.at !== 0) return {}; let b = null, bv = 0.15; for (const k of [1, 2]) for (const how of ['chest', 'bounce', 'lob']) { if (dist(st.off[k], R) > 13) continue; const v = P.passLook(st, k, how) * P.laneSafe(st, k, how); if (v > bv) { bv = v; b = { pass: k, how }; } } const d = dist(st.off[0], R); return b || (d > 12 ? { stick: go(st), sprint: d > 20 } : { stick: [0, 0] }); },
    back: () => (st) => (st.t > 0.7 && st.ball.at === 0 ? { pass: 1 } : { stick: [0, 1], sprint: true }) };
  const G = {}, by = {}; for (const b in BOT) G[b] = [52, 70, 88].map((v) => { let s = 0; for (let i = 0; i < 300; i++) { const st = P.play(at1(i, v), BOT[b]()); s += pays(st, v); if (v === 70 && st.end.front === false && st.end.who === 0) by[b] = (by[b] || 0) + 1; } return s / 300; });
  console.log('  what each way at him is worth at 52, 70 and 88: ' + Object.keys(G).map((k) => k + ' ' + G[k].map((v) => (v * 100).toFixed(0)).join('/')).join('  '));
  /* he waits where the card says he does, and you do not run past him */
  let far = 0, met = 9, past = 0, told = 9, sides = { '-1': 0, 1: 0 };
  for (let i = 0; i < 200; i++) { const st = P.start(at1(i, 70)); let g = 0, saw = 0; while (!st.end && st.t < 2 && g++ < 200) { P.step(st, { stick: go(st), sprint: true }); const b = st.def[0], y = st.off[0]; far = Math.max(far, dist(b, R)); if (dist(y, R) < dist(b, R)) past++; met = Math.min(met, dist(y, b)); const s = P.stanceOf(st); if (s.id === 'lean' && !saw) { saw = 1; told = Math.min(told, dist(y, b)); sides[s.dir]++; } } }
  ok(far < 7 && past === 0 && met < 3, `he stands in the lane and a straight sprint runs into him (never more than ${far.toFixed(1)} feet from the rim, ${past} ticks past him)`);
  ok(told > 4.5 && sides[-1] > 60 && sides[1] > 60, `and he shows the side he is cheating to while there is time to use it (${told.toFixed(1)} feet off at the latest, ${sides[-1]} one way and ${sides[1]} the other)`);
  ok(!by.straight && !by.through && by.open > (by.wrong || 0) + 60, `a man who does not read him has him in his face (${by.open} of 300 clear of him to the open side, ${by.wrong || 0} to the other)`);
  ok([0, 1, 2].every((k) => G.open[k] > G.wrong[k] + 0.07 && G.open[k] > G.straight[k] + 0.07), 'round him to the side he is not on is worth more than guessing wrong or running at him, for everybody');
  ok(G.through[2] > G.straight[2] && G.through[0] < G.straight[0], `through him is for the strong (${(G.through[2] * 100).toFixed(0)} against ${(G.straight[2] * 100).toFixed(0)} at 88, ${(G.through[0] * 100).toFixed(0)} against ${(G.straight[0] * 100).toFixed(0)} at 52)`);
  ok([0, 1, 2].every((k) => Math.max(G.open[k], G.pull[k], G.wing[k]) > 0.6) && G.pull[0] > 0.6 && G.wing[1] > 0.6, 'and there is always a way: pull up, or hold him and find the man running with you');
  ok([0, 1, 2].every((k) => G.back[k] < 0.5), `a pass thrown back into the men chasing is not one of them (${(G.back[1] * 100).toFixed(0)})`);
}

section('9. quick enough for a phone');
{
  const t0 = Date.now(); let ticks = 0;
  for (let i = 0; i < 2000; i++) { const st = P.play(spec(Object.keys(P.KINDS)[i % 4], 'sp' + i, LOOKS[i % 4]), P.bots.decent(0.5)); ticks += st.tick; }
  const ms = Date.now() - t0, per = ms / ticks * 1000;
  console.log(`  ${ticks} ticks in ${ms} ms, ${per.toFixed(1)} microseconds a tick`);
  ok(per < 200, `a tick costs well under a frame (${per.toFixed(1)} microseconds)`);
}

console.log('');
if (failures.length) { console.error(`${passed} passed, ${failures.length} FAILED\n`); for (const f of failures) console.error('  FAIL: ' + f); process.exit(1); }
console.log(`${passed} passed.`);
