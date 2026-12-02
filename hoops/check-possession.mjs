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
