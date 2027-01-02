/*
 * Run The Floor: the games feel alive (Career, phase B).
 *
 *   node hoops/check-moments.mjs            the engine, the frames, and the page
 *   node hoops/check-moments.mjs --quick    the engine and the frames only
 *   node hoops/check-moments.mjs --possession   the engine, then only the possession you play (14)
 *   node hoops/check-moments.mjs --scene        the engine, then only a one-press moment inside a career's scene (15)
 *
 * What phase B added is presentation over an engine that must not change:
 * moving frames drawn by the same rig, a court player, playable moments, the
 * ceremonies and the live ticker. So most of what is held here is a promise
 * that nothing UNDER the picture moved:
 *
 *   a touch of nought is the card the engine always had, byte for byte,
 *   a better release can only turn a miss into a make, never the reverse,
 *   moments are dealt to careers started since they existed and never to a
 *   migrated save (check-saves holds the old engine to its own fixtures),
 *   the ticker shows the games the engine played and nothing else.
 *
 * Then the page: every moment and every ceremony plays to the end on a phone
 * and a desktop, with and without motion, and the meter's button is on the
 * screen where the thumb is.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { launch } from './build/browser.mjs';
const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(HERE, '..');
const require = createRequire(import.meta.url);
const C = require('./career.js');
const B = require('./baller.js');
const QUICK = process.argv.includes('--quick');

const failures = [];
let passed = 0;
function ok(cond, what) { if (cond) passed++; else failures.push(what); }
function section(t) { console.log(`\n${t}\n${'-'.repeat(t.length)}`); }
const clone = (x) => JSON.parse(JSON.stringify(x));
function play(L, n, extraFor) {
  let g = 0;
  while (!L.retired && g++ < n) {
    if (L.pending.length) {
      const c = L.pending[0];
      const i = (L.steps * 7 + c.key.length * 3 + L.age) % c.options.length;
      C.choose(L, i, extraFor ? extraFor(c) : undefined);
    } else C.step(L);
  }
  return L;
}

function loadCourt() {
  const src = fs.readFileSync(path.join(HERE, 'court.js'), 'utf8');
  const win = { RTF_BALLER: B, RTF_KIT: {}, RTF_COURTMAN: require('./courtman.js'), RTF_3P: require('./court3p.js'), matchMedia: () => ({ matches: false }), RTF_SOUND: { cue() {}, crowd() {} } };
  new Function('window', 'module', fs.readFileSync(path.join(HERE, 'util.js'), 'utf8'))(win, undefined);
  new Function('window', 'document', src)(win, { getElementById: () => null, createElement: () => ({ style: {} }), head: { appendChild() {} } });
  return win.RTF_COURT;
}

section('1. a touch of nought is the card the engine always had');
{
  let same = 0;
  for (let k = 0; k < 40; k++) {
    const a = play(C.newLife({ seed: 'tz' + k, start: k % 2 ? 'hs' : 'draft' }), 900);
    const b = play(C.newLife({ seed: 'tz' + k, start: k % 2 ? 'hs' : 'draft' }), 900, () => ({ touch: 0 }));
    if (JSON.stringify(a) === JSON.stringify(b)) same++;
  }
  ok(same === 40, `forty careers, every card answered with touch 0 and without: identical (${same}/40)`);
}

section('2. a better release only ever turns a miss into a make');
{
  /* Walk careers to a shot card, then answer the same card three ways from
     three clones. The draw is the card's own, so a higher touch can only
     widen what goes in. */
  const order = [];
  let cards = 0, kinds = {};
  for (let k = 0; k < 400 && cards < 260; k++) {
    const L = C.newLife({ seed: 'sh' + k, start: k % 3 === 0 ? 'hs' : 'draft' });
    let g = 0;
    while (!L.retired && g++ < 3000) {
      const c = L.pending[0];
      if (c && (c.id === 'clutch' || c.id === 'amclutch' || (c.id === 'moment' && c.ctx.plays[0]))) {
        const res = [-1, 0, 1].map((t) => C.choose(clone(L), 0, { touch: t }));
        const m = res.map((r) => (typeof r.made === 'number' ? r.made : r.made ? 1 : 0));
        order.push(m[0] <= m[1] && m[1] <= m[2]);
        ok(res.every((r) => r.made != null), `${c.id}: the result says whether it went in`);
        kinds[c.id === 'moment' ? c.ctx.m : c.id] = 1;
        cards++;
        C.choose(L, 0);
        continue;
      }
      if (c) C.choose(L, (L.steps + c.key.length) % c.options.length); else C.step(L);
    }
  }
  ok(cards >= 100, `enough shots to say so (${cards})`);
  ok(order.every(Boolean), `never a make at -1 that misses at +1 (${order.filter((x) => !x).length} out of order)`);
  const want = ['clutch', 'amclutch', 'buzzer', 'ft', 'poster', 'block', 'stop', 'post', 'lob', 'steal'];
  ok(want.every((w) => kinds[w]), `every playable card came up (${Object.keys(kinds).join(', ')})`);
}

section('2b. a green release goes in, and nothing short of one does');
{
  /* The court only says green for a touch of exactly 1 in a shot meter's gold
     core. The engine has to honour it as a make and ignore it for anything
     less, so a page that sends green with a lesser touch buys nothing. */
  let shots = 0, greenMade = 0, fake = 0, ftBoth = 0, fts = 0;
  for (let k = 0; k < 300 && shots < 160; k++) {
    const L = C.newLife({ seed: 'gr' + k, start: k % 3 === 0 ? 'hs' : 'draft' });
    let g = 0;
    while (!L.retired && g++ < 3000) {
      const c = L.pending[0];
      if (c && (c.id === 'clutch' || c.id === 'amclutch' || (c.id === 'moment' && c.ctx.plays[0]))) {
        if (c.id === 'moment' && c.ctx.m === 'ft') {
          const r = C.choose(clone(L), 0, { touch: 1, touches: [1, 1], greens: [true, true] });
          fts++; if (r.made === 2) ftBoth++;
        } else {
          const r = C.choose(clone(L), 0, { touch: 1, green: true });
          shots++; if (r.made) greenMade++;
          const a = C.choose(clone(L), 0, { touch: 0.6, green: true }), b = C.choose(clone(L), 0, { touch: 0.6 });
          if (JSON.stringify(a) !== JSON.stringify(b)) fake++;
        }
        C.choose(L, 0);
        continue;
      }
      if (c) C.choose(L, (L.steps + c.key.length) % c.options.length); else C.step(L);
    }
  }
  ok(shots >= 80 && greenMade === shots, `every green release is a make (${greenMade}/${shots})`);
  ok(fts === 0 || ftBoth === fts, `two greens at the line are two makes (${ftBoth}/${fts})`);
  ok(fake === 0, `green with a touch under 1 is ignored (${fake} cards moved)`);
}

section('2c. the hold, the launch and the lane, as rules');
{
  const CT = loadCourt();
  const z = CT.zoneFor(74), c = CT.HOLD_C;
  ok(CT.holdTouch(c, z) === 1, 'letting go at the centre of the green is a green release');
  ok(CT.holdTouch(c + z, z) > 0.4 && CT.holdTouch(c - z, z) > 0.4, 'the edges of the green are good, not perfect');
  ok(CT.holdTouch(0.02, z) <= -0.9 && CT.holdTouch(1, z) === -1, 'letting go at once is short, holding to the end is a brick');
  const ramp = []; for (let p = 0; p <= c; p += 0.01) ramp.push(CT.holdTouch(p, z));
  ok(ramp.every((v, i) => i === 0 || v >= ramp[i - 1] - 1e-9), 'holding longer toward the green is never worse');
  const late = []; for (let p = c; p < 1; p += 0.01) late.push(CT.holdTouch(p, z));
  ok(late.every((v, i) => i === 0 || v <= late[i - 1] + 1e-9), 'holding past it is never better');
  ok(CT.zoneFor(90) > CT.zoneFor(74) && CT.zoneFor(74) > CT.zoneFor(50), 'a better shooter has a bigger green');
  const lo = CT.launchLines(55, 0, false), hi = CT.launchLines(90, 0, false), po = CT.launchLines(90, 0, true);
  ok(hi.R < lo.R && hi.H - hi.R > lo.H - lo.R, `more bounce: a lower rim line and a wider dunk window (${lo.R.toFixed(2)}..${lo.H.toFixed(2)} vs ${hi.R.toFixed(2)}..${hi.H.toFixed(2)})`);
  ok(po.H < hi.H, 'a big already at the rim takes time away');
  const L0 = hi;
  const soft = CT.launchTouch((0.18 + L0.R) / 2, L0.R, L0.H), dunk = CT.launchTouch(L0.R + 0.01, L0.R, L0.H), top = CT.launchTouch(L0.H - 0.01, L0.R, L0.H), met = CT.launchTouch(L0.H + 0.01, L0.R, L0.H);
  ok(soft > 0 && soft < dunk && dunk < top && top === 1, `a layup is safe, a dunk is better, waiting to the edge is best (${soft}, ${dunk}, ${top})`);
  ok(met < 0 && CT.launchTouch(0.05, L0.R, L0.H) < 0, `the help getting there first, or no lift at all, is bad (${met})`);
  const w = CT.laneWindow(60);
  ok(CT.laneTouch(1, 1, 'hands', -1, 0, 60) === 1, 'jumping the man who shows his hands is a pick');
  ok(CT.laneTouch(0, 1, 'read', 0, 0, 60) === -0.8 && CT.laneTouch(0, 1, 'hands', -1, 0, 60) < 0, 'biting on the look, or the wrong man, leaves your man open');
  ok(CT.laneTouch(1, 1, 'read', -1, 0, 60) < 0.5 && CT.laneTouch(1, 1, 'read', -1, 0, 60) > 0, 'a guess that happens to be right is a small reward, not a read');
  ok(CT.laneTouch(1, 1, 'thrown', -1, 120, 60) > CT.laneTouch(1, 1, 'thrown', -1, 520, 60), 'after the throw, sooner is better');
  ok(CT.laneWindow(90) > w && w > CT.laneWindow(40), 'a better defender sees the hands sooner');
}

section('3. every career has moments, an old save too');
{
  const FX = JSON.parse(fs.readFileSync(path.join(HERE, 'build/fixtures/career-v1-saves.json'), 'utf8'));
  let dealt = 0;
  for (const k in FX.saves) {
    const L = play(C.migrate(clone(FX.saves[k])), 600);
    ok(L.opt.moments === true, `${k}: a migrated save plays with moments, like every career (the original engine retired, 2026-10-15)`);
    dealt += (L.log || []).filter((e) => /at the horn|Dunked on|chase-down|last stop|free throws to beat/.test(e.t)).length;
  }
  ok(dealt > 0, `and they come up in one (${dealt})`);
  let n = 0, two = 0;
  for (let k = 0; k < 60; k++) {
    const L = C.newLife({ seed: 'mo' + k, start: 'draft' });
    let g = 0;
    while (!L.retired && g++ < 2000) {
      const c = L.pending[0];
      if (c && c.id === 'moment') { n++; if (c.options.length >= 2) two++; }
      if (c) C.choose(L, 1 % c.options.length); else C.step(L);
    }
  }
  ok(n > 60 && two === n, `moments come up (${n} in 60 careers) and every one offers a real choice (${two})`);
}

section('3b. a duel career: the game is the team\'s, the moment is yours');
{
  ok(C.newLife({ seed: 'd0', start: 'draft' }).opt.duel === 1, 'a new story career is a duel career');
  ok(C.migrate(clone(JSON.parse(fs.readFileSync(path.join(HERE, 'build/fixtures/career-v1-saves.json'), 'utf8')).saves.nba_mid)).opt.duel === 1, 'and so is a career from before the story engine, once it loads');
  let nights = 0, match = 0, g7 = { MW: 0, ML: 0, mW: 0, mL: 0 }, read = { best: 0, bestN: 0, worst: 0, worstN: 0 }, looks = 0;
  let poN = 0, poOk = 0;
  for (let k = 0; k < 500 && (nights < 120 || g7.ML + g7.mW < 20); k++) {
    const L = C.newLife({ seed: 'dl' + k, start: k % 4 ? 'draft' : 'hs' });
    let g = 0;
    while (!L.retired && g++ < 3000) {
      const c = L.pending[0];
      if (!c) { C.step(L); continue; }
      if (c.id === 'moment' && c.ctx.po) {
        /* a playoff night is a game of the series just played (career/beats.js) */
        poN++;
        const x = L.season.po.results.find((z) => z.round === c.ctx.po.round);
        if (x && x.opp === c.ctx.opp && x.games[c.ctx.po.n - 1] === c.ctx.won) poOk++;
      } else if (c.id === 'moment' && c.ctx.won != null) {
        nights++;
        const row = (L.season.box || []).find((r) => r[0] === c.ctx.g);
        if (row && row[1] === c.ctx.opp && (row[3] ? 1 : 0) === c.ctx.won) match++;
      }
      if ((c.id === 'clutch' || c.id === 'amclutch') && c.ctx.look) {
        looks++;
        /* the same card, answered with the read and against it, from clones */
        const LK = { drop: [0, 1], switch: [1, 2], chase: [2, 0], double: [3, 1] }[c.ctx.look];
        for (let r = 0; r < 6; r++) {
          const a = clone(L), b = clone(L);
          a.seed += ':r' + r; b.seed += ':r' + r;
          const ra = C.choose(a, LK[0]), rb = C.choose(b, LK[1]);
          read.bestN++; read.best += ra.made ? 1 : 0; read.worstN++; read.worst += rb.made ? 1 : 0;
        }
        const res = C.choose(L, (L.steps + k) % 4);
        g7[(res.made ? 'M' : 'm') + (res.won ? 'W' : 'L')]++;
        continue;
      }
      C.choose(L, (L.steps * 3 + k) % c.options.length);
    }
  }
  ok(poN >= 10 && poOk === poN, `a playoff moment is a real game of the series, its opponent and result the engine's (${poOk}/${poN})`);
  ok(nights >= 60 && match === nights, `a regular-season moment is a real game from the stretch, its opponent and result the box score's (${match}/${nights})`);
  ok(looks >= 30, `the defense shows a look on Game 7 and tournament clutch cards (${looks})`);
  ok(read.best / read.bestN > read.worst / read.worstN + 0.1, `reading the look pays: ${(read.best / read.bestN * 100).toFixed(0)}% against ${(read.worst / read.worstN * 100).toFixed(0)}% playing into it`);
  ok(g7.ML > 0 && g7.mW > 0 && g7.MW > g7.ML && g7.mL > g7.mW, `a made shot can still lose and a miss can still win, and the shot still matters (${JSON.stringify(g7)})`);
}

section('3c. a crowd is in the right building');
{
  /* Only a road crowd waves at a man on the line, and only a home crowd goes quiet when he misses
     (2026-12-24). Read off every free throw and lost Game 7 dealt, the card, the booth and the scene. */
  const win = { RTF_BALLER: B, RTF_CAREER: C, RTF_ENGINE: require('./engine.js'), RTF_COURT: loadCourt(), RTF_KIT: {}, matchMedia: () => ({ matches: false, addEventListener() {} }), addEventListener() {} };
  let S = null;
  try {
    new Function('window', 'module', fs.readFileSync(path.join(HERE, 'util.js'), 'utf8'))(win, undefined);
    new Function('window', 'document', 'localStorage', fs.readFileSync(path.join(HERE, 'scenes.js'), 'utf8'))(win, { getElementById: () => null, createElement: () => ({ style: {} }), head: { appendChild() {} }, addEventListener() {} }, { getItem: () => null, setItem() {} });
    S = win.RTF_SCENES;
  } catch (e) { failures.push('the scenes load for this check: ' + e.message); }
  const LOUD = /waving|trying to get in your head|Loud in here|building got to him|building erupts/, HUSH = /[Qq]uiet|silent|holding its breath|is breathing/;
  const n = { home: 0, road: 0, g7home: 0, g7road: 0 }, wrong = new Set(), told = { home: new Set(), road: new Set() };
  for (let k = 0; S && k < 400; k++) {
    const L = C.newLife({ seed: 'vn' + k, start: 'draft' }); let g = 0;
    while (!L.retired && g++ < 3000) {
      const c = L.pending[0];
      if (!c) { C.step(L); continue; }
      const i = (L.steps * 7 + c.key.length * 3 + L.age) % c.options.length;
      if (c.id === 'moment' && c.ctx.m === 'ft') {
        const at = c.ctx.home === 0 ? 'road' : 'home', bad = at === 'home' ? LOUD : HUSH, sp = S.playSpec ? S.playSpec(c, 0, S.ctxOf(L)) : { intro: '', missCall: [] };
        n[at]++;
        const lines = [c.text, sp.intro].concat(sp.missCall, S.build(L, null, c).beats.map((b) => typeof b.tx === 'function' ? b.tx({}) : b.tx || ''));
        for (const t of lines) { if (typeof t !== 'string' || bad.test(t)) wrong.add(at + ': ' + t); else if (LOUD.test(t) || HUSH.test(t)) told[at].add(t); }
      }
      const seven = c.id === 'clutch' ? c.ctx.home : null, res = C.choose(L, i);
      if (seven != null && res.won === false && res.made === false && c.ctx.look) {
        const at = seven ? 'home' : 'road', bad = seven ? LOUD : HUSH, x = S.build(L, S.pickScene(res, L)).beats[0], t = typeof x.tx === 'function' ? x.tx(S.ctxOf(L, S.pickScene(res, L).x)) : x.tx;
        n['g7' + at]++;
        for (const s of [res.text, t]) if (bad.test(s)) wrong.add('Game 7 ' + at + ': ' + s);
      }
    }
  }
  ok(n.home > 60 && n.road > 60 && told.home.size >= 4 && told.road.size >= 4 && !wrong.size, `a free throw reads the building it is shot in (${n.home} at home, ${n.road} on the road; ${[...wrong].slice(0, 4).join('; ') || 'none in the wrong one'})`);
  ok(n.g7home > 5 && n.g7road > 5 && ![...wrong].some((w) => /^Game 7/.test(w)), `a lost Game 7 is quiet at home and loud on the road (${n.g7home} at home, ${n.g7road} away)`);
  const BT = JSON.stringify(['reunion', 'champs', 'push', 'circled_2'].map((id) => [C.BEATS[id].tag, C.BEATS[id].t, C.BEATS[id].x, C.BEATS[id].o]));
  ok(!/visitors|run a video|crowd'?,|quiet flight|quiet bus/i.test(BT), 'a night dealt home or away does not name the wrong one (your old club, the champs, the late push, the game you circled)');
}

section('3d. the words follow the score and what the court showed');
{
  /* QA, 2026-12-24. The bar said TIED, the shot went in, and the line was "You hit it to force
     overtime". On the stop at home the court called NO GOOD! and the line was "They score anyway".
     Every line a played night can end on is read here, off cards real careers were dealt, against
     the two things the player has just seen: how the game stood, and whether the shot went in. */
  const TIED = /^(buzzer|clutch|amclutch)$/, bad = new Set(), seen = {};
  const judge = (k, i, r) => {
    const t = r.text, key = k + i + (r.made ? 'M' : 'm') + (r.won ? 'W' : 'L');
    (seen[key] = seen[key] || new Set()).add(t);
    const no = (why) => bad.add(`${key} ${why}: ${t}`);
    if (TIED.test(k)) {
      if (/horn|force overtime/.test(t)) no('names a clock the court did not');
      if (r.made && r.won && /overtime|tie it/.test(t)) no('a make in a tie is the winner');
      if (r.made && !r.won && !(/tie it/.test(t) && /overtime/i.test(t))) no('a make in a tie leads until they answer');
      if (!r.made && !/overtime|tips it home|puts it back/.test(t)) no('a miss in a tie is overtime or a second chance');
    }
    if (((k === 'buzzer' || k === 'post') && i === 1 || /clutch/.test(k) && i === 3) && /\blate\b|sails|draw two/.test(t)) no('the pass got to him and he shot it');
    /* on defense a made key is their miss, and the court showed it miss */
    if (k === 'stop' || (k === 'steal' && i === 1)) {
      if (r.made ? !/miss/.test(t) || /score|buries|hits\b/.test(t) : /miss/.test(t)) no('says the shot the court did not show');
      if (r.made && !r.won && !/tip|still win/.test(t)) no('they missed and won, and nothing says how');
      if (/horn/.test(t)) no('names a clock the court did not');
    }
    if (k === 'poster' && i === 0 && !r.made && /foul/i.test(t)) no('the court showed a shot, not a whistle');
    if (k === 'block' && i === 0 && !r.made && /and one/i.test(t)) no('the court showed a layup, not a whistle');
    if (/\{|undefined/.test(t)) no('a token is not filled');
  };
  const dealt = {}, cards = {}, HOW = { off: ['picked', 'stripped', 'out', 'charge', 'clock'], def: ['and1', 'bit', 'reach', 'fake', 'cheat', 'guess'] }, lost = { n: 0, wrong: [] };
  const RUNS = 12;   /* a clone of a career is the slow part, so this is what sets how long 3d takes */
  for (let k = 0; k < 400; k++) {
    const L = C.newLife({ seed: 'wd' + k, start: k % 3 ? 'draft' : 'hs' }); let g = 0;
    while (!L.retired && g++ < 3000) {
      const c = L.pending[0];
      if (!c) { C.step(L); continue; }
      const id = c.id === 'moment' ? c.ctx.m : c.id;
      if ((c.id === 'moment' ? c.ctx.won != null : /^(clutch|amclutch)$/.test(id) && c.ctx.look) && (cards[id] = cards[id] || 0) < RUNS) {
        cards[id]++;
        if (/^(stop|steal|block)$/.test(id) && !dealt[id]) dealt[id] = clone(L);
        for (let i = 0; i < c.options.length; i++) for (let r = 0; r < 4; r++) { const a = clone(L); a.seed += ':w' + r; judge(id, i, C.choose(a, i, { touch: r % 2 ? 0.8 : -0.8 })); }
        if (id !== 'ft' && id !== 'lob' && cards[id] <= 2) for (const how of HOW[/stop|steal|block/.test(id) ? 'def' : 'off']) {
          const a = clone(L), b = clone(L), res = C.choose(a, 0, { touch: -1, lost: true, how }), shot = C.choose(b, 0, { touch: -1, lost: true });
          lost.n++;
          if (!res.lost || res.made || res.text === shot.text || /iron|rim|No good|miss|scores?\b/.test(res.text) || res.won !== shot.won || !/ (You win it anyway|A loss)\.$/.test(res.text)) lost.wrong.push(id + ' ' + how + ': ' + res.text);
          /* the words only: nothing the engine keeps moves with them */
          const bare = (x) => JSON.stringify(Object.assign({}, x, { last: Object.assign({}, x.last, { text: '' }) }));
          if (bare(a) !== bare(b)) lost.wrong.push(id + ' ' + how + ' moved the career');
        }
      }
      C.choose(L, (L.steps * 7 + c.key.length * 3 + L.age) % c.options.length);
    }
    if (Object.keys(cards).length >= 10 && Object.values(cards).every((n) => n >= RUNS)) break;
  }
  ok(['buzzer', 'post', 'poster', 'stop', 'steal', 'block', 'clutch', 'amclutch'].every((k) => cards[k] >= 8), `every played card was dealt (${Object.keys(cards).map((k) => k + ' ' + cards[k]).join(', ')})`);
  const ends = ['buzzer0', 'buzzer1', 'clutch0', 'clutch3', 'amclutch0', 'amclutch3', 'stop0', 'stop1', 'steal1'].flatMap((k) => ['MW', 'ML', 'mW', 'mL'].map((e) => k + e)), miss = ends.filter((e) => !seen[e]);
  ok(!miss.length, `and each of its ways to end came up (${miss.join(', ') || Object.keys(seen).length + ' ends'})`);
  ok(!bad.size, `no line contradicts the score or the shot (${[...bad].slice(0, 6).join(' | ') || 'none'})`);
  ok(lost.n >= 80 && !lost.wrong.length, `a ball that never got to a shot says how it was lost, and only the words move (${lost.n} read; ${lost.wrong.slice(0, 3).join(' | ') || 'none wrong'})`);
  /* and the possession sends the word */
  const PS = require('./possession.js'), sp = (kind, i) => ({ kind, side: PS.DKINDS[kind] ? 'def' : 'off', seed: 'how' + i, you: { n: 'You', rt: { sho: 70, fin: 70, pla: 70, reb: 60, def: 70, ath: 70, iq: 70 }, pos: 'SG' }, mates: [1, 2, 3, 4].map((n) => ({ n: 'M' + n, ovr: 75, real: 0 })), opp: 78, look: null, home: true });
  const dumb = [], how = {};
  for (const kind of Object.keys(PS.KINDS).concat(Object.keys(PS.DKINDS))) for (const bot of (PS.DKINDS[kind]
    ? [PS.dbots.decent(0.4), () => ({ steal: true }), (s) => ({ steal: s.t > 1.1 }), () => ({ contest: true }), (s) => ({ move: s.t > 0.2 ? 'double' : null, double: true })]
    : [PS.bots.careless(0.4), PS.bots.stall(), () => ({ stick: [1, 0] }), () => ({ stick: [0, 1], sprint: true }), () => ({ pass: 1 }), (s) => ({ move: 'drop', stick: [0, 1] })])) for (let i = 0; i < 40; i++) {
    const st = PS.play(sp(kind, i), bot), an = PS.answerOf({ id: 'moment', ctx: { m: kind } }, st);
    if (an.extra.lost) { how[an.extra.how] = 1; if (!HOW.off.concat(HOW.def).includes(an.extra.how)) dumb.push(kind + ' ' + JSON.stringify(an.end)); }
    if (kind === 'stop' && an.i === 1 && !an.extra.lost && !an.end.doubled !== (an.extra.how === 'solo')) dumb.push('solo ' + JSON.stringify(an.end));
  }
  ok(Object.keys(how).length >= 5 && !dumb.length, `a possession says how a ball was lost, every time (${Object.keys(how).join(', ')}; ${dumb.slice(0, 2).join(' | ') || 'none silent'})`);

  /* AND ON DEFENSE THE LINE SAYS THE PLAY HE MADE (2026-12-26). The court told him he read the pass
     and the career said "You bite". Played possessions are read here, each on a dealt card, won and
     lost, made and missed, against what the sim says happened (the end, never the word it sent). */
  const D = PS.dbots, at = (react, f) => () => { const b = D.decent(react); return (st) => { const x = b(st); f(st, x); return x; }; };
  const runs = {
    steal: [() => D.decent(), () => D.decent(0.02), () => D.decent(0.2), () => D.jumpy(), () => D.stance(), () => D.statue(), at(9, (st, x) => { if (st.swing.step || st.ball.fly) x.steal = true; }), at(9, (st, x) => { if (st.ball.fly && st.ball.fly.t > st.ball.fly.dur * 0.7) x.steal = true; }), at(9, (st, x) => { if (!st.ai) x.stick = [0, 0]; if (st.ball.fly) x.steal = true; }), at(9, (st, x) => { if (st.swing.faked) x.steal = true; })],
    block: [() => D.decent(), () => D.decent(0.02), () => D.decent(0.12), () => D.decent(0.3), () => D.statue(), at(0.12, (st, x) => { if (st.shot && st.shot.fake && st.shot.t > 0.1) x.contest = true; }), at(0.15, (st, x) => { x.sprint = false; }), at(9, (st, x) => { if (!st.shot && Math.hypot(st.off[0].x - PS.RIM.x, st.off[0].y - PS.RIM.y) < 8) x.contest = true; }), at(0.15, (st, x) => { if (st.ai.fin === 'side') x.stick = [-x.stick[0], x.stick[1]]; })],
    stop: ['over', 'under', 'switch', 'read'].flatMap((w) => [() => D.decent(0.3, w), () => D.decent(9, w)]).concat([() => D.statue(), () => D.doubler(), () => D.jumpy(), at(0.3, (st, x) => { const p = st.pick; if (p && p.phase === 'set') { const y = st.def[0], tx = p.pos.x + p.ax * 3 - p.ux * 3, ty = p.pos.y + p.ay * 3 - p.uy * 3, n = Math.hypot(tx - y.x, ty - y.y) || 1; x.stick = [(tx - y.x) / n, (y.y - ty) / n]; x.sprint = true; } }), (() => { const mk = () => { const b = D.decent(0.3, 'switch'); return (st) => { const x = b(st); if (st.pick && st.pick.phase === 'done') x.stick = [0, 0]; return x; }; }; return mk; })()]),
  };
  const said = {}, off = new Set(), told = {}, moves = new Set(); let read = 0, plays = 0;
  for (const kind of Object.keys(runs)) runs[kind].forEach((mk, bi) => { for (let i = 0; i < 60; i++) {
    const spec0 = Object.assign(sp(kind, bi + ':' + i), kind === 'stop' ? { pick: i % 4 > 0 } : {}), st = PS.play(spec0, mk()), e = st.end, an = PS.answerOf({ id: 'moment', ctx: { m: kind } }, st), w = an.extra.saw || (an.extra.lost ? 'lost ' + an.extra.how : 'plain'), id = kind + an.i + ' ' + w;
    plays++; told[id] = (told[id] || 0) + 1;
    if (told[id] > 4) continue;
    for (const won of [0, 1]) for (let r = 0; r < 4; r++) {
      const deal = clone(dealt[kind]); deal.seed += ':saw' + i + ':' + r; deal.pending[0].ctx.won = won;
      const a = clone(deal), res = C.choose(a, an.i, an.extra), t = res.text, no = (why) => off.add(`${id} ${why}: ${t}`); read++;
      (said[id + (res.made ? ' M' : ' m')] = said[id + (res.made ? ' M' : ' m')] || new Set()).add(t);
      if (/\{|undefined/.test(t)) no('a token is not filled');
      if (!/(win|loss|Ballgame|anyway|win it)\.$/.test(t)) no('does not say how the night went');
      /* bite is a fake's word, and only a fake's */
      const bit = e.how === 'fake' || e.kind === 'dshot' && !!e.flew;
      if (/\bbites?\b/i.test(t) !== bit) no(bit ? 'he went for a fake and it does not say so' : 'he never went for a fake');
      if (kind === 'steal' && e.kind === 'jump' && !e.early && !res.made) {
        const good = !!e.sat || e.when === 'on';
        if (/read it/.test(t) !== good) no(good ? 'he was on time' : 'he was not on time');
        if (/too soon/.test(t) !== (e.when === 'early') || /late/.test(t) !== (e.when === 'late' && !e.sat)) no('the wrong end of the clock');
        if (good && /too far off/.test(t) !== e.off > e.reach) no('reach');
        if (!/ayup for them/.test(t)) no('the court showed a layup');
      }
      if (kind === 'block' && an.i === 0 && !e.how) {
        if (/saw you/.test(t)) no('he looked back');
        if (!res.made && !e.flew && /late/.test(t) !== (e.when === 'late' && e.d <= 4.4)) no('the clock');
        if (!res.made && !e.flew && /time it right/.test(t) !== (e.when === 'on' && e.d <= 4.4)) no('he was on time');
        if (/wrong side/.test(t) && e.fin !== 'side') no('nobody went round him');
      }
      if (kind === 'stop' && e.kind === 'dshot' && !e.doubled) {
        if (/find their big/.test(t) !== !!e.fed || /at your big/.test(t) !== (!!e.byBig && !e.fed)) no('who shot, and over whom');
        if (/switch/.test(t) && e.pick !== 'switch') no('he never switched');
        if (/corner/.test(t) && !(e.pick === 'over' && !e.right && e.zone === 'rim')) no('no corner was turned');
        if (/under the screen/.test(t) && !(e.pick === 'under' && !e.right && e.zone !== 'rim')) no('he did not pull up');
        if (/jumper away/.test(t) && !(e.pick === 'over' && e.right && e.zone === 'rim') || /rim away/.test(t) && !(e.pick === 'under' && e.right && e.zone !== 'rim')) no('that is not what he took away');
        if (/too soon/.test(t) !== (e.pick === 'early' && !e.byBig)) no('too soon');
        if (/You make him miss/.test(t) && !(e.contest > 0.3)) no('the court called it a clean look');
      }
      /* the words only: the word sent moves nothing the engine keeps */
      if (r < 1 && an.extra.saw) {
        const b = clone(deal), x2 = Object.assign({}, an.extra); delete x2.saw; const res2 = C.choose(b, an.i, x2), bare = (x) => JSON.stringify(Object.assign({}, x, { last: Object.assign({}, x.last, { text: '' }) }));
        if (bare(a) !== bare(b) || res.made !== res2.made || res.won !== res2.won || res.tone !== res2.tone || JSON.stringify(res.diff) !== JSON.stringify(res2.diff)) moves.add(id);
      }
    }
  } });
  const WORDS = ['steal0 soon', 'steal0 late', 'steal0 short', 'steal0 past', 'steal0 lost fake', 'steal0 lost guess', 'steal1 open', 'block0 flew', 'block0 wrong', 'block0 far', 'block0 early', 'block0 on', 'stop0 early', 'stop0 corner', 'stop0 pullup', 'stop0 tookshot', 'stop0 tookrim', 'stop0 big', 'stop0 fed', 'stop0 open'], quiet = WORDS.filter((k) => !said[k + ' m']);
  ok(!quiet.length, `every way a play on defense can go was played and read (${quiet.join(', ') || WORDS.length + ' ways'}, ${plays} possessions, ${read} lines)`);
  ok(!off.size, `the line after a play on defense is the play he made: bite is only for a fake, and a pass he read says so (${[...off].slice(0, 5).join(' | ') || 'none wrong'})`);
  ok(!moves.size, `and only the words move with it (${[...moves].slice(0, 4).join(', ') || 'nothing else'})`);
}

section('4. the ticker is the games the engine played');
{
  const L = C.newLife({ seed: 'tick', start: 'draft' });
  let g = 0, chunks = 0, good = 0;
  while (!L.retired && g++ < 600 && chunks < 30) {
    if (L.pending.length) { C.choose(L, 0); continue; }
    const before = L.season ? { w: L.season.w, l: L.season.l, phase: L.phase } : null;
    C.step(L);
    const s = L.season;
    if (before && s && s.box && before.phase !== L.phase && ['early', 'mid', 'late'].includes(L.phase)) {
      chunks++;
      const w = s.box.filter((x) => x[3]).length, l = s.box.length - w;
      if (s.w - before.w === w && s.l - before.l === l) good++;
    }
  }
  ok(chunks >= 10 && good === chunks, `every stretch's games add up to the record it moved (${good}/${chunks})`);
}

section('5. every moving frame is the rig, inside the grid');
{
  const edge = new Set(), missing = new Set(), flat = new Set();
  for (let i = 0; i < 30; i++) {
    const lk = B.lookFor('fr' + i);
    /* every height from 6'0" to 7'4", at both ends of the weight range a man
       that tall may carry, and the tallest hair on the tallest man */
    lk.ht = 72 + (i % 5) * 4;
    lk.wt = Math.round((195 + (lk.ht - 75) * 8) / 5) * 5 + [-30, 40, 0, -30, 40][i % 5];
    if (i % 5 === 4 && i % 2) lk.hair = 'afro';
    for (const build of ['lean', 'standard', 'strong']) {
      lk.build = build;
      for (const set in B.SETS) for (let f = 0; f < B.SETS[set]; f++) for (const dress of ['', 'suit', 'cap']) {
        const pose = set + f, parts = B.paint(lk, { pose, parts: true, dress });
        const names = new Set();
        for (let y = 0; y < B.H; y++) for (let x = 0; x < B.W; x++) {
          const n = parts[y][x];
          if (!n) continue;
          names.add(n.replace(/-?1$/, ''));
          if (x === 0 || x === B.W - 1 || y === 0 || y === B.H - 1) edge.add(pose + ' ' + build + ' ' + n);
        }
        for (const [need, re] of [['head', /^head$/], ['hand', /hand$/], ['shoe', /^shoe$/]]) if (![...names].some((n) => re.test(n))) missing.add(pose + ' ' + need);
        const cols = new Set(); B.paint(lk, { pose, dress, c1: '#552583', c2: '#FDB927', num: 23 }).forEach((r) => r.forEach((c) => { if (c) cols.add(c); }));
        /* 18 and not 20 since the player was redrawn as an athlete: the face
           lost its eye whites and its blush, two colours that were never
           shading, and a bald man with no beard in his club's shoes, legs
           tucked in a dunk, shows his sock in about four pixels. He measured
           19. A count was only ever a stand-in for shading, so the claim
           itself is asked as well, below: the jersey is lit in at least three
           of its five tones. Flat is a handful. */
        if (cols.size < 18) flat.add(pose);
        if (!dress) { const J = new Set(B.ramp('#552583')), seen = new Set(); B.paint(lk, { pose, c1: '#552583', c2: '#FDB927', num: 23 }).forEach((r) => r.forEach((c) => { if (J.has(c)) seen.add(c); })); if (seen.size < 3) flat.add(pose + ' jersey'); }
      }
    }
  }
  ok(edge.size === 0, `no frame touches the grid's edge (${[...edge].slice(0, 3).join('; ') || 'none'})`);
  ok(missing.size === 0, `every frame has a head, hands and shoes (${[...missing].slice(0, 3).join('; ') || 'all'})`);
  ok(flat.size === 0, `every frame is shaded, not flat (${[...flat].slice(0, 3).join(', ') || 'all'})`);
  const sets = Object.keys(B.SETS);
  ok(['walk', 'dribble', 'shot', 'dunk', 'block', 'cheer', 'sad', 'shake', 'wave'].every((s) => sets.includes(s)), `the nine sets of DESIGN.md section 11 (${sets.join(', ')})`);
  /* A frame differs from its neighbours: a set that repeats itself is not motion. */
  const dull = [];
  const lk = B.lookFor('motion');
  for (const set in B.SETS) for (let f = 1; f < B.SETS[set]; f++) {
    if (JSON.stringify(B.paint(lk, { pose: set + f })) === JSON.stringify(B.paint(lk, { pose: set + (f - 1) }))) dull.push(set + f);
  }
  ok(dull.length === 0, `every frame moves from the one before it (${dull.join(', ') || 'all'})`);
  /* Asked against the man himself rather than a fixed row: the camera now
     looks down 30 degrees, so every height is foreshortened and a row that
     was over the head from the old camera is not from this one. */
  const crown = (pose) => { const g = B.paint({}, { pose, parts: true }); for (let y = 0; y < B.H; y++) if (g[y].some((n) => n === 'head')) return y; return B.H; };
  const hipRow = (pose) => { const g = B.paint({}, { pose, parts: true }); for (let y = 0; y < B.H; y++) if (g[y].some((n) => n === 'shorts')) return y; return 0; };
  ok(B.handAt('shot2', 1)[1] < crown('shot2') && B.handAt('dribble0', 1)[1] > hipRow('dribble0'), 'the hand is over the head at the release and low on the dribble');
}

/* ── the page ─────────────────────────────────────────────────────────── */
async function browser() {
  const b = await launch();
  const SHELL = '<!doctype html><meta charset="utf-8"><body style="margin:0;background:#000"><div id=h style="position:relative;width:100vw;height:100vh"></div></body>';
  async function open(w, h, reduced, dpr) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr || 1, reducedMotion: reduced ? 'reduce' : 'no-preference' });
    const page = await ctx.newPage();
    const boom = [];
    page.on('pageerror', (e) => boom.push(String(e).slice(0, 160)));
    await page.route('http://local.test/**', (r) => {
      const f = path.join(ROOT, new URL(r.request().url()).pathname);
      if (f.endsWith('.js') && fs.existsSync(f)) return r.fulfill({ body: fs.readFileSync(f), contentType: 'text/javascript; charset=utf-8' });
      return r.fulfill({ body: SHELL, contentType: 'text/html; charset=utf-8' });
    });
    await page.goto('http://local.test/shell.html');
    for (const s of ['hoops/util.js', 'hoops/career-kit.js', 'hoops/baller.js', 'hoops/sound.js', 'hoops/courtman.js', 'hoops/court3p.js', 'hoops/court.js', 'hoops/possession.js', 'hoops/possession-ui.js', 'hoops/ticker.js']) await page.addScriptTag({ url: 'http://local.test/' + s });
    return { ctx, page, boom };
  }
  const ME = { look: { skin: 5, hair: 'braids', hc: 0, build: 'strong', shoes: 'club' }, c1: '#00471B', c2: '#EEE1C6', num: 34, age: 26 };

  section('6. every moment plays to the end, on a phone and a desktop');
  for (const [w, h, reduced] of [[390, 640, false], [1280, 720, false], [390, 640, true]]) {
    const { ctx, page, boom } = await open(w, h, reduced);
    const kinds = ['three', 'mid', 'drive', 'pass', 'buzzer', 'ft', 'poster', 'stop', 'block', 'post', 'lob', 'steal', 'drive:euro', 'drive:reverse', 'post:hook', 'post:turn', 'post:dropstep'];
    const res = [];
    for (const [ki, kind] of kinds.entries()) {
      /* half the moments are played as a make and half as a miss, the other
         way round on the second screen, so both endings of each are drawn */
      const flip = (ki + (w > 400 ? 1 : 0)) % 2 === 1;
      const r = await page.evaluate(({ kind, ME, flip }) => new Promise((done) => {
        const host = document.getElementById('h');
        host.innerHTML = '';
        let asked = 0, t0 = performance.now();
        const [k0, variant] = kind.split(':');
        const m = window.RTF_COURT.moment(host, { kind: k0, variant, rating: 72, rateName: 'Shooting', room: 'nba', c1: ME.c1, c2: ME.c2, oc: '#C8102E', me: ME,
          bug: { home: 'MIL', away: 'CHI', clock: '0:07' }, intro: 'Here we go.', makeCall: 'Yes!', missCall: 'No.' },
          { resolve: (q) => { asked++; window.lastQ = typeof q === 'object' ? q.touch : q; return { made: kind === 'ft' ? 1 : flip ? false : asked % 2 === 1 }; }, done: () => { const ms = performance.now() - t0; clearInterval(window.__iv); m.stop(); done({ asked, ms, q: window.lastQ }); } });
        /* a moment can ask for more than one press (two free throws, the
           gather and the rise): press whenever the controls are armed */
        let box = null;
        const iv = setInterval(() => {
          const ctl = host.querySelector('.ct-ctl[data-armed]');
          if (!ctl) return;
          const go = ctl.querySelector('.ct-go'), rc = go.getBoundingClientRect();
          if (!box) box = window.goBox = { top: rc.top, bottom: rc.bottom, vis: !!go.offsetParent };
          if (!ctl.dataset.hit) { ctl.dataset.hit = '1'; setTimeout(() => { go.click(); delete ctl.dataset.hit; }, 450); }
        }, 120);
        window.__iv = iv;
      }), { kind, ME, flip });
      const box = await page.evaluate(() => window.goBox);
      res.push({ kind, ...r, box });
    }
    ok(res.every((r) => r.asked === 1), `${w}x${h}${reduced ? ' reduced' : ''}: every moment asks the engine exactly once (${res.map((r) => r.kind + ':' + r.asked).join(' ')})`);
    ok(res.every((r) => r.box.vis && r.box.top >= 0 && r.box.bottom <= h), `the meter's button is on the screen (${res.filter((r) => !(r.box.vis && r.box.bottom <= h)).map((r) => r.kind).join(', ') || 'all'})`);
    ok(res.every((r) => r.q >= -1 && r.q <= 1), 'the touch handed over is between -1 and 1');
    ok(res.every((r) => r.ms < (reduced ? 12000 : 16000)), `and each is over in a few seconds (${Math.max(...res.map((r) => Math.round(r.ms)))}ms at most)`);
    ok(boom.length === 0, `no page errors (${boom.join(' | ') || 'none'})`);
    await ctx.close();
  }

  section('7. the meter: the green is the best release, and a steady rating widens it');
  {
    const { ctx, page } = await open(390, 640, false);
    const t = await page.evaluate(() => {
      const T = window.RTF_COURT.touchOf, Z = window.RTF_COURT.zoneFor;
      const z = Z(70);
      const pts = []; for (let p = 0; p <= 1.0001; p += 0.01) pts.push(T(p, z));
      const half = pts.slice(0, 51);
      return { mid: T(0.5, z), edge: T(0.5 + z, z), far: T(0, z), mono: half.every((v, i) => i === 0 || v >= half[i - 1] - 1e-9), wide: Z(95) > Z(70) && Z(70) > Z(40), min: Math.min(...pts), max: Math.max(...pts) };
    });
    ok(t.mid === 1 && Math.abs(t.edge - 0.5) < 1e-9 && t.far === -1, `the middle is 1, the edge of the green a half, the end of the bar -1 (${t.mid}, ${t.edge}, ${t.far})`);
    ok(t.mono, 'closer to the middle is never worse');
    ok(t.wide, 'a better rating is a wider green');
    ok(t.min >= -1 && t.max <= 1, 'the touch never leaves -1 to 1');
    const r = await page.evaluate(() => { const RT = window.RTF_COURT.reactTouch, T = window.RTF_COURT.touchOf, Z = window.RTF_COURT.zoneFor(70);
      const ms = []; for (let m = 0; m <= 1200; m += 10) ms.push(RT(m, 70));
      return { bite: RT(-50, 99), fast: RT(150, 60), late: RT(900, 99), mono: ms.every((v, i) => i === 0 || v <= ms[i - 1] + 1e-9), better: RT(330, 90) > RT(330, 50), core: T(0.5 + Z * 0.29, Z), off: T(0.5 + Z + 0.03, Z) };
    });
    ok(r.bite < 0 && r.fast === 1 && r.late < 0, `a read: pressing before the move is a bite, a quick one perfect, a late one negative (${r.bite}, ${r.fast}, ${r.late})`);
    ok(r.mono && r.better, 'slower is never better, and a better rating buys a little time');
    ok(r.core === 1 && r.off < 0.5 && r.off > 0, `the gold core is perfect and a release just outside the green is worth little (${r.core}, ${r.off.toFixed(2)})`);
    await ctx.close();
  }

  section('8. the ceremonies and the ticker play to the end');
  for (const reduced of [false, true]) {
    const { ctx, page, boom } = await open(390, 700, reduced);
    const names = await page.evaluate(() => Object.keys(window.RTF_COURT.CEREMONY));
    const out = [];
    for (const name of names) {
      const r = await page.evaluate(({ name, ME }) => new Promise((done) => {
        const host = document.getElementById('h'); host.innerHTML = '';
        const t0 = performance.now();
        const room = { jersey: 'draft', hall: 'hall', award: 'draft' }[name] || 'nba';
        const live = window.RTF_COURT.ceremony(host, name, { name: 'Test Name', num: 34, pick: 7, teamName: 'Milwaukee Bucks', nick: 'Bucks', year: 2030, c1: ME.c1, c2: ME.c2, commish: 'Invented Person', from: 2025, to: 2040 },
          { room, me: ME, done: () => { const l3 = host.querySelector('.ct-l3 b'); live.stop(); done({ ms: performance.now() - t0, l3: l3 ? l3.textContent : '' }); } });
        if (!live) done({ ms: -1 });
      }), { name, ME });
      out.push({ name, ...r });
    }
    ok(names.length >= 8, `the ceremonies are there (${names.join(', ')})`);
    ok(out.every((r) => r.ms > 0 && r.ms < 9000), `${reduced ? 'reduced motion' : 'with motion'}: every ceremony ends (${out.map((r) => r.name + ' ' + Math.round(r.ms)).join(', ')})`);
    ok(out.every((r) => r.l3 === 'Test Name'), 'and names the player on the lower third');
    /* THE ROOM IS NEVER SQUEEZED. A ceremony drew its whole room into the top
       of the frame and then its floor again below, so the walkout and the
       enshrinement showed two floors with a seam between. Every draw of the
       room's picture keeps its height. */
    if (!reduced) {
      const sq = await page.evaluate(({ ME }) => new Promise((done) => {
        const host = document.getElementById('h'); host.innerHTML = '';
        const P = CanvasRenderingContext2D.prototype, orig = P.drawImage, bad = [];
        let st = null;
        P.drawImage = function(img){
          if (st && (img === st.room || img === st.soft)) {
            const a = arguments, R = img === st.soft ? st.R : 1;
            const sh = a.length >= 9 ? a[4] : img.height, dh = a.length >= 9 ? a[8] : a.length >= 5 ? a[4] : img.height / R;
            if (Math.abs(sh / R - dh) > 0.5) bad.push(Math.round(sh / R) + ' into ' + Math.round(dh));
          }
          return orig.apply(this, arguments);
        };
        const live = window.RTF_COURT.ceremony(host, 'debut', { name: 'Test Name', num: 34, pick: 7, teamName: 'Milwaukee Bucks', nick: 'Bucks', year: 2030, c1: ME.c1, c2: ME.c2, commish: 'Invented Person', from: 2025, to: 2040 }, { room: 'nba', me: ME, done: () => {} });
        st = live.stage;
        setTimeout(() => { P.drawImage = orig; live.stop(); done({ bad, soft: !!st.soft }); }, 900);
      }), { ME });
      ok(sq.bad.length === 0 && !sq.soft, `a ceremony draws its room once, unsqueezed and sharp (${sq.bad.slice(0, 2).join(', ') || 'never squeezed'}${sq.soft ? ', blurred' : ''})`);
    }
    const tk = await page.evaluate(() => new Promise((done) => {
      const games = []; for (let g = 1; g <= 27; g++) games.push({ n: g, opp: 'BOS', home: g % 2 === 0, won: g % 3 !== 0, pts: g === 9 ? 41 : 18, reb: 6, ast: 4, out: g === 14, key: g === 9 });
      const d = { kind: 'rs', label: 'Games 1 to 27', team: 'MIL', c1: '#00471B', c2: '#EEE1C6', w0: 0, l0: 0, games, news: ['the Lakers fire their coach.'] };
      const t0 = performance.now();
      window.RTF_TICKER.play(d, { done: () => done({ ms: performance.now() - t0, rec }) });
      let rec = '';
      const finish = () => { const g = document.querySelector('#tk-go'); if (g && g.textContent === 'Continue') { rec = document.querySelector('#tk-rec').textContent; g.click(); } else setTimeout(finish, 100); };
      document.querySelector('[data-sp="4"]').click();
      setTimeout(finish, 100);
    }));
    ok(tk.rec === '18-9', `the ticker ends on the stretch's own record (${tk.rec})`);
    ok(boom.length === 0, `no page errors (${boom.join(' | ') || 'none'})`);
    await ctx.close();
  }

  section('9. sound is off until it is switched on');
  {
    const { ctx, page } = await open(390, 640, false);
    const s = await page.evaluate(() => ({ on: window.RTF_SOUND.on(), cue: window.RTF_SOUND.cue('swish'), n: window.RTF_SOUND.CUES.length }));
    ok(!s.on && s.cue === false, 'off by default, and a cue does nothing while it is off');
    ok(s.n >= 9, `the cues the design names (${s.n})`);
    await ctx.close();
  }
  section('10. hold to shoot, load to dunk, read the lane: the real presses');
  {
    const { ctx, page, boom } = await open(390, 700, false);
    /* run(kind, variant, how): start a moment, wait for its control, then press
       the way a player does, and hand back what reached the engine */
    const run = (kind, variant, how) => page.evaluate(({ kind, variant, how, ME }) => new Promise((done) => {
      const host = document.getElementById('h'); host.innerHTML = '';
      let got = null;
      const m = window.RTF_COURT.moment(host, { kind, variant, rating: 74, rateName: 'Shooting', c1: ME.c1, c2: ME.c2, oc: '#C8102E', me: ME, seed: 'press' },
        { resolve: (q) => { got = q; return { made: true }; }, done: () => { m.stop(); done({ got, fb: window.__fb || '' }); } });
      const watch = () => {
        const ctl = host.querySelector('.ct-ctl[data-armed]');
        if (!ctl) return setTimeout(watch, 50);
        const go = ctl.querySelector('.ct-go'), kindNow = ctl.dataset.armed;
        const fb = () => { const f = host.querySelector('.ct-fbk'); window.__fb = f ? f.textContent : ''; };
        if (how === 'green' || how === 'early' || how === 'blur' || how === 'key' || how === 'dunk' || how === 'layup') {
          const fill = ctl.querySelector('.ct-fill'), zone = ctl.querySelector('.ct-zone');
          if (how === 'key') document.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true }));
          else go.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }));
          const t0 = performance.now();
          const up = () => {
            if (how === 'blur') window.dispatchEvent(new Event('blur'));
            else if (how === 'key') document.dispatchEvent(new KeyboardEvent('keyup', { key: ' ', bubbles: true }));
            else window.dispatchEvent(new PointerEvent('pointerup', { bubbles: true }));
            setTimeout(fb, 30);
          };
          const loop = () => {
            const f = parseFloat(fill.style.width) || 0;
            if (kindNow === 'launch') {
              const bands = [...ctl.querySelectorAll('.ct-band')].map((b) => [parseFloat(b.style.left), parseFloat(b.style.left) + parseFloat(b.style.width)]);
              const tgt = how === 'layup' ? (bands[0][0] + bands[0][1]) / 2 : (bands[2][0] + bands[2][1]) / 2;
              if (f >= tgt) return up();
            } else {
              const zl = parseFloat(zone.style.left), zw = parseFloat(zone.style.width), c = zl + zw / 2;
              if (how === 'early' && performance.now() - t0 > 60) return up();
              if (how === 'blur' && performance.now() - t0 > 200) return up();
              if ((how === 'green' || how === 'key') && f >= c - zw * 0.08) return up();
            }
            requestAnimationFrame(loop);
          };
          requestAnimationFrame(loop);
        } else if (how === 'lane-hands' || how === 'lane-bite') {
          const lanes = [...ctl.querySelectorAll('.ct-lane')];
          const look = () => {
            const hands = lanes.findIndex((b) => b.classList.contains('hands')), eyes = lanes.findIndex((b) => b.classList.contains('eyes'));
            if (how === 'lane-hands' && hands >= 0) { document.dispatchEvent(new KeyboardEvent('keydown', { key: String(hands + 1), bubbles: true })); return setTimeout(fb, 30); }
            if (how === 'lane-bite' && eyes >= 0 && hands < 0) { lanes[eyes].dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true })); return setTimeout(fb, 30); }
            setTimeout(look, 16);
          };
          look();
        }
      };
      watch();
    }), { kind, variant, how, ME });
    const g = await run('three', 'pullup', 'green');
    ok(g.got && g.got.touch === 1 && g.got.green === true, `held and let go in the gold: a green release (${JSON.stringify(g.got)}, "${g.fb}")`);
    const k = await run('three', 'catch', 'key');
    ok(k.got && k.got.touch >= 0.97 && k.got.green === true, `the same with Space held and let go (${JSON.stringify(k.got)})`);
    const e = await run('mid', 'pullup', 'early');
    ok(e.got && e.got.touch < 0 && !e.got.green, `let go at once: short, and no green (${JSON.stringify(e.got)}, "${e.fb}")`);
    const bl = await run('three', 'pullup', 'blur');
    ok(bl.got && Number.isFinite(bl.got.touch), `losing the window lets go rather than holding for ever (${JSON.stringify(bl.got)})`);
    const f2 = await run('ft', 'ft', 'green');
    ok(f2.got && f2.got.touches && f2.got.touches[0] === 1 && f2.got.greens && f2.got.greens[0] === true && f2.got.greens[1] === false, `free throws are two holds, each judged on its own (${JSON.stringify(f2.got)})`);
    const d = await run('drive', 'dunk', 'dunk');
    ok(d.got && d.got.touch === 1 && d.got.green === true && /down/i.test(d.fb), `a dunk loaded to the edge of the help is thrown down (${JSON.stringify(d.got)}, "${d.fb}")`);
    const l = await run('drive', 'dunk', 'layup');
    ok(l.got && l.got.touch > 0 && l.got.touch < 0.5 && /laid/i.test(l.fb), `let go early and it is laid in, safely (${JSON.stringify(l.got)}, "${l.fb}")`);
    const h = await run('steal', 'lane', 'lane-hands');
    ok(h.got && h.got.touch === 1, `jumping the man who shows his hands is a pick (${JSON.stringify(h.got)}, "${h.fb}")`);
    const bt = await run('steal', 'lane', 'lane-bite');
    ok(bt.got && bt.got.touch < 0.5, `jumping on his eyes alone is never a pick (${JSON.stringify(bt.got)}, "${bt.fb}")`);
    ok(boom.length === 0, `no page errors (${boom.join(' | ') || 'none'})`);
    await ctx.close();
  }
  /* THE COURT'S GREEN PAYS OFF TOO (2026-12-22), as section 14 holds it on a
     possession: the word comes up off the man who let it go, a green that goes
     down throws sparks off the rim and turns it gold for three frames, and a
     miss, a release short of the green, a read (no release) and reduced motion
     throw nothing. The page's clock is stepped a frame at a time while the
     meter climbs, so a loaded machine lands in the gold every time. */
  section('10b. a green release pays off on the court');
  for (const [w, h, dpr, reduced] of [[390, 844, 2, false], [1440, 900, 1, false], [390, 844, 2, true]]) {
    const { ctx, page, boom } = await open(w, h, reduced, dpr);
    const W10 = `10b ${w}${reduced ? ' reduced' : ''}`;
    /* the shell has no page stylesheet, so the word is read where it was set */
    const shoot = (kind, how, made) => page.evaluate(({ kind, how, made, ME }) => new Promise((done) => {
      const host = document.getElementById('h'); host.innerHTML = '';
      const [k, variant] = kind.split(':'), words = [], real = window.__pn || (window.__pn = performance.now.bind(performance));
      let clock = real(), t0 = real(), busy = false, over = false, n = 0, got = null;
      const raf = window.__raf || (window.__raf = window.requestAnimationFrame.bind(window));
      const m = window.RTF_COURT.moment(host, { kind: k, variant, rating: 74, rateName: 'Shooting', c1: ME.c1, c2: ME.c2, oc: '#C8102E', me: ME, seed: 'pay', bug: { home: 'MIL', away: 'CHI', clock: '0:07' } },
        { resolve: (q) => (got = q, { made: k === 'ft' ? made.filter(Boolean).length : made, shots: k === 'ft' ? made : undefined }), done: end });
      const giveUp = setTimeout(() => end('late'), 30000);
      function end(x) { over = true; clearTimeout(giveUp); performance.now = real; window.requestAnimationFrame = raf; const f = m.stage.fx || {}; m.stop(); done({ late: x === 'late' || !words.length, got, words, spawned: f.spawned, flashed: f.flashed, left: (f.sparks || []).length }); }
      const read = () => { const f = m.stage.fx || {}, e = host.querySelector('.ct-fbk'); if (!e) return words.push({ text: '' });
        const b = e.getBoundingClientRect(), hb = host.getBoundingClientRect(), bug = host.querySelector('.ct-bug').getBoundingClientRect(), cs = getComputedStyle(e);
        words.push({ text: e.textContent, rise: e.classList.contains('rise'), me: f.me && { x: f.me.x, y: f.me.y }, at: f.wordAt, cx: b.left + b.width / 2, inside: b.left >= hb.left && b.right <= hb.right, bug: bug.bottom, h: b.height, anim: cs.animationName, op: +cs.opacity }); };
      const step = () => {
        const ctl = host.querySelector('.ct-ctl[data-armed]');
        if (busy || over) return;
        if (!ctl) return void setTimeout(step, 30);
        busy = true;
        const go = ctl.querySelector('.ct-go'), fill = ctl.querySelector('.ct-fill'), zone = ctl.querySelector('.ct-zone'), kd = ctl.dataset.armed;
        if (how === 'tap') { go.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true })); setTimeout(read, 0); return; }
        /* 1/120 s a frame while it is held */
        clock = real(); performance.now = () => clock;
        window.requestAnimationFrame = (f) => raf(() => { f(clock); });
        go.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }));
        let near = false;
        const look = () => {
          clock += near ? 0.5 : 1000 / 120; n++;
          const p = parseFloat(fill.style.width) || 0; let tgt;
          if (kd === 'launch') { const b = [...ctl.querySelectorAll('.ct-band')][2]; tgt = parseFloat(b.style.left) + parseFloat(b.style.width) / 2; }
          else tgt = parseFloat(zone.style.left) + parseFloat(zone.style.width) * 0.44;
          if (how === 'early') tgt = 25;
          /* a hair outside the gold core, a touch of about 0.98 */
          if (how === 'edge') { tgt = parseFloat(zone.style.left) + parseFloat(zone.style.width) * 0.3395; near = p > tgt - 3; }
          if (p >= tgt || n > 900) {
            window.dispatchEvent(new PointerEvent('pointerup', { bubbles: true }));
            read(); performance.now = real; window.requestAnimationFrame = raf; busy = false; setTimeout(step, 60);
            return;
          }
          raf(look);
        };
        raf(look);
      };
      step();
    }), { kind, how, made, ME });
    const upOff = (x) => x && x.rise && x.me && x.at && x.inside && Math.abs(x.cx - x.at.x) < 2 && Math.abs(x.at.x - x.me.x) < 90 && (x.at.y <= x.me.y + 1 || x.at.y <= x.bug + x.h + 8);
    const say = (r) => `${r.words.map((x) => x.text).join(', ')}, ${r.spawned} sparks, ${r.flashed} gold frames${r.late ? ', never ended' : ''}`;
    for (const kind of ['three:pullup', 'drive:layup', 'drive:dunk', 'post:hook', 'post:dropstep']) {
      const g = await shoot(kind, 'green', true), x = g.words[0] || {};
      ok(!g.late && (kind === 'drive:dunk' ? /down/i : /^Green$/).test(x.text) && upOff(x), `${W10} ${kind}: a green's word comes up off the shooter (${JSON.stringify(x)})`);
      if (reduced) ok(g.spawned === 0 && g.flashed === 0 && x.anim === 'none' && x.op === 1, `${W10} ${kind}: the word only, and it can be read (${say(g)}, animation ${x.anim}, opacity ${x.op})`);
      else ok(g.spawned > 0 && g.flashed === 3 && g.left === 0, `${W10} ${kind}: a made green throws sparks off the rim and turns it gold for three frames (${say(g)})`);
    }
    if (!reduced) {
      const f = await shoot('ft', 'green', [true, false]);
      ok(f.words.length === 2 && f.words.every(upOff) && f.spawned === 24 && f.flashed === 3, `${W10} ft: each shot pays for itself, one down and one off the rim (${say(f)})`);
      const miss = await shoot('three:pullup', 'green', false);
      ok(upOff(miss.words[0]) && miss.spawned === 0 && miss.flashed === 0, `${W10}: a green that rims out throws nothing (${say(miss)})`);
      const early = await shoot('three:pullup', 'early', true);
      ok(upOff(early.words[0]) && !/^Green/.test(early.words[0].text) && early.spawned === 0 && early.flashed === 0, `${W10}: a release short of the green throws nothing, made or not (${say(early)})`);
      const edge = await shoot('three:pullup', 'edge', true);
      ok(edge.got && !edge.got.green && edge.got.touch >= 0.97 && /^Good, /.test(edge.words[0].text) && edge.spawned === 0, `${W10}: a hair outside the gold is Good and not Green, which is what the engine is told (${JSON.stringify(edge.got)}, ${say(edge)})`);
      const read = await shoot('pass', 'tap', true);
      ok(read.words.length > 0 && !read.words[0].rise && read.spawned === 0 && read.flashed === 0, `${W10}: a pass is a read, not a release, and throws nothing (${say(read)})`);
    }
    /* GOING UP ON THE PUMP SAYS WHEN, NOT HOW IT WENT (2026-12-24). It said "Bit on the fake" and
       then he threw the lob down: the press is the player's, the make is the engine's. */
    const pump = await page.evaluate((ME) => new Promise((done) => {
      const host = document.getElementById('h'); host.innerHTML = ''; let got = null, word = '', hit = false; const t0 = performance.now();
      const m = window.RTF_COURT.moment(host, { kind: 'lob', rating: 74, rateName: 'Athleticism', pressure: 0.6, c1: ME.c1, c2: ME.c2, oc: '#C8102E', me: ME, seed: 'pump', bug: { home: 'MIL', away: 'CHI', clock: '3:17' }, makeCall: 'Lob city! Slam!', missCall: 'Too high!' }, { resolve: (q) => (got = q, { made: true, won: true }), done: () => { over = true; } });
      let over = false;
      const see = () => { const c = host.querySelector('.ct-call'), f = host.querySelector('.ct-fbk'); if (!hit && /Pump fake/.test(c ? c.textContent : '')) { hit = true; host.querySelector('.ct-go').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true })); } if (hit && !word && f && f.textContent) word = f.textContent; if (over || performance.now() - t0 > 30000) { m.stop(); return done({ hit, word, touch: got && got.touch != null ? got.touch : got }); } requestAnimationFrame(see); };
      requestAnimationFrame(see);
    }), ME);
    ok(pump.hit && pump.touch < 0 && /early/i.test(pump.word) && !/bit|fake/i.test(pump.word), `${W10} lob: going up on the pump is early, and never says he was fooled over a lob he throws down (${JSON.stringify(pump)})`);
    ok(boom.length === 0, `${W10}: no page errors (${boom.join(' | ') || 'none'})`);
    await ctx.close();
  }
  /* ONE GRID (2026-12-24, the retro court). This held that the men were traced
     at least two fine pixels a cell. The owner asked for a retro picture, so
     what is held now is the opposite kind of care: one pixel for everything, a
     whole number of the screen's, big enough to see, and a man painted at the
     size he is drawn, never scaled and never smoothed. */
  section('11. the court is one hard pixel grid, from behind and from the side');
  for (const kind of ['three', 'lob']) {
    const { ctx, page, boom } = await open(390, 760, false, 3);
    const r = await page.evaluate(({ ME, kind }) => new Promise((done) => {
      const host = document.getElementById('h'); host.innerHTML = '';
      const P = CanvasRenderingContext2D.prototype, di = P.drawImage, men = []; let soft = 0;
      P.drawImage = function (im) { const a = arguments, t = this.getTransform(); if (a.length === 5 && im.width > 6 && im.height > 40 && im.height < 300) { men.push(im.height / (a[4] * Math.abs(t.d))); if (this.imageSmoothingEnabled) soft++; } return di.apply(this, a); };
      const m = window.RTF_COURT.moment(host, { kind, rating: 72, rateName: 'Shooting', room: 'nba', c1: ME.c1, c2: ME.c2, oc: '#C8102E', me: ME, bug: { home: 'MIL', away: 'CHI', clock: '0:07' }, intro: 'Go.' }, { resolve: () => ({ made: true }), done: () => {} });
      setTimeout(() => {
        P.drawImage = di;
        const cv = host.querySelector('.ct canvas'), css = parseFloat(cv.style.width), dev = css * devicePixelRatio / cv.width, W = m.stage.W3;
        const d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data; let thin = 0; for (let i = 3; i < d.length; i += 4) if (d[i] !== 255) thin++;
        const out = { w: cv.width, px: css / cv.width, dev, men: men.length, scaled: men.filter((q) => Math.abs(q - 1) > 0.001).length, soft, back: !!W, thin, render: getComputedStyle(cv).imageRendering };
        m.stop(); done(out);
      }, 2500);
    }), { ME, kind });
    ok(Math.abs(r.dev - Math.round(r.dev)) < 0.01 && r.px >= 1 && r.px <= 2, `${kind}: a pixel of the court is a whole number of the screen's, no finer than one of the page's own and no coarser than two (${r.dev} of them, ${r.px.toFixed(2)} CSS pixels)`);
    ok(r.back === (kind === 'three') && (r.back || r.men > 20) && r.scaled === 0 && r.soft === 0 && r.thin === 0, `${kind}: nobody on it is scaled or smoothed, and no pixel is half there (${r.men} men drawn by the canvas, ${r.scaled} scaled, ${r.soft} smoothed)`);
    ok(/pixelated|crisp/.test(r.render), `${kind}: and the browser keeps the edges hard (${r.render})`);
    ok(!boom.length, 'and nothing threw (' + boom.join(' | ') + ')');
    await ctx.close();
  }

  section('12. a tall phone spends its spare rows on floor, not on stands');
  {
    /* A portrait phone has far more rows than the play needs. They went to the
       crowd above the floor line: half the screen was blurred stands over a
       small man. The floor line moves up on a tall frame, and a short frame
       (a landscape screen) keeps the broadcast height it always had. */
    const fyOf = async (w, h, kind) => {
      const { ctx, page } = await open(w, h, true, 2);
      const r = await page.evaluate(({ ME, kind }) => new Promise((done) => {
        const host = document.getElementById('h'); host.innerHTML = '';
        const m = window.RTF_COURT.moment(host, { kind, rating: 72, rateName: 'Shooting', room: 'nba', c1: ME.c1, c2: ME.c2, oc: '#C8102E', me: ME, bug: { home: 'MIL', away: 'CHI', clock: '0:07' }, intro: 'Go.' }, { resolve: () => ({ made: true }), done: () => {} });
        setTimeout(() => { const s = m.stage; m.stop(); done({ fy: s.fy, ch: s.ch, play: s.playY, rim: s.rim[1], line: s.B3 ? s.B3.hy / s.W3.h : null, hoop: s.hoop3, me: s.me3 && { top: s.me3.top, x: s.me3.x, h: s.me3.h }, H: s.W3 && s.W3.h, W: s.W3 && s.W3.w }); }, 1500);
      }), { ME, kind });
      await ctx.close();
      return r;
    };
    const tall = await fyOf(390, 844, 'stop'), wide = await fyOf(1280, 720, 'stop');
    ok(tall.fy / tall.ch <= 0.4, `on a 390x844 phone the stands are at most 40% of the court (${(tall.fy / tall.ch * 100).toFixed(0)}%)`);
    ok(tall.fy < tall.rim, `and the floor line is above the rim, so the basket stands on the floor (${tall.fy} against ${tall.rim})`);
    ok(Math.abs(wide.fy / wide.ch - 0.46) < 0.02, `a landscape screen keeps its broadcast floor line (${(wide.fy / wide.ch * 100).toFixed(0)}%)`);
    /* and from behind him: more floor than stands, the glass over his head and
       all of it in the picture, and him big in the bottom half of it */
    for (const [w, h] of [[390, 844], [1280, 720]]) for (const kind of ['three', 'ft', 'poster']) {
      const b3 = await fyOf(w, h, kind);
      ok(b3.line != null && b3.line > 0.08 && b3.line <= 0.42 && b3.hoop && b3.me && b3.hoop.x > 2.9 * b3.hoop.s && b3.hoop.x < b3.W - 2.9 * b3.hoop.s && b3.hoop.y - 2.7 * b3.hoop.s > 0 && b3.me.top > b3.hoop.y - (kind === 'poster' ? 4 : 0) && b3.me.h > b3.H * 0.15, `${w}x${h} ${kind}: from behind, the floor starts ${b3.line == null ? 'nowhere' : (b3.line * 100).toFixed(0) + '%'} down, the whole glass is in the picture, and he stands under it, ${b3.me && (b3.me.h / b3.H * 100).toFixed(0)}% of it tall`);
    }
  }

  /* ONE BUILDING (2026-12-23). The one-press court had its own floor and a
     blurred room behind it, so the two playable scenes were two places. The
     court is painted by the possession's painter now, from its own corner. */
  section('12b. from the side, the court is the painter\'s own building');
  for (const [w, h, dpr] of [[390, 844, 3], [1440, 900, 1]]) {
    const { ctx, page, boom } = await open(w, h, false, dpr);
    const run = (road) => page.evaluate(({ ME, road }) => new Promise((done) => {
      const CT = window.RTF_COURT, A = window.RTF_POSS_UI && window.RTF_POSS_UI.arena, o = document.getElementById('h');
      o.innerHTML = '<div style="position:fixed;inset:0;display:flex;flex-direction:column"><div id="cs" style="position:relative;flex:1;min-height:0"></div><div style="padding:12px">A caption.<div id="cc"></div></div></div>';
      if (!A) return done({ none: true });
      const hop0 = A.hop, pt0 = A.painter; let hops = 0, made = [], blank = 0, live = 0;
      A.hop = function () { hops++; return hop0.apply(this, arguments); };
      A.painter = function () { made.push([].slice.call(arguments)); return pt0.apply(this, arguments); };
      const n0 = CT.paints(); let armed = 0, first = null;
      const m = CT.moment(document.getElementById('cs'), { kind: 'stop', rating: 72, rateName: 'Shooting', room: 'nba', c1: ME.c1, c2: road ? '#EEE1C5' : ME.c2, roomC1: road ? '#1D428A' : ME.c1, roomC2: '#FFC72C', oc: '#1D428A', me: ME, seed: 'one', bug: { home: 'MIL', away: 'GSW', clock: '0:07' }, intro: 'Go.', ctlHost: document.getElementById('cc') }, { resolve: () => ({ made: true, won: true }), done: () => end() });
      const st = m.stage, look = () => { if (st.dead) return; if (!st.floor) blank++; else { live++; if (!first) first = { x: (st.state.actors || []).filter((a) => a.who === 'me').map((a) => a.x - st.rim[0])[0], n: CT.paints() - n0 }; } if (document.querySelector('#cc .ct-ctl[data-armed]') && st.floor && ++armed === 20) document.querySelector('#cc .ct-go').click(); requestAnimationFrame(look); };
      requestAnimationFrame(look);
      const end = () => {
        const L = st.lens, R = st.R, cv = st.floor, px = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height), at = (x, y) => { const q = A.project(L, x, y, 0); return [q.x, q.y]; };
        /* the painted lines are where the lens says they are: brighter than the boards two feet off them */
        /* the line within a pixel of where it should be, the boards at their own spot
           (a pixel is a third of a foot now, so a wide look at them finds the next line) */
        const lum = (x, y, w = 1) => { let v = 0; for (let j = -w; j <= w; j++) for (let i = -w; i <= w; i++) { const k = ((Math.round(y) + j) * cv.width + Math.round(x) + i) * 4; v = Math.max(v, px.data[k + 2]); } return v; };
        const on = [[0, 29], [-8, 10], [-4, 19], [-12, 47], [-25, 20], [-22, 8]].filter(([x, y]) => { const a = at(x, y); return a[0] > 4 && a[1] > 4 && a[0] < cv.width - 4 && a[1] < cv.height - 4; }).map(([x, y]) => { const a = at(x, y), b = at(x * 0.86, y - 2.2); return lum(a[0], a[1]) - lum(b[0], b[1], 0); });
        /* a man on the three point line stands on the painted three point line */
        const f = st.foot(st.rim[0] - 23.75 * 3 * Math.sin(Math.PI / 3), st.playY), arc = at(0, 29);
        /* fans, not a blur: hard edges between neighbours up in the stands */
        let edge = 0, tot = 0; const yy = Math.round(st.fy * R * 0.5); for (let y = Math.max(2, yy - 30); y < yy + 30; y++) for (let x = 1; x < cv.width; x++) { const i = (y * cv.width + x) * 4; tot++; if (Math.abs(px.data[i] - px.data[i - 4]) > 24) edge++; }
        A.hop = hop0; A.painter = pt0;
        const again = pt0.apply(A, made[made.length - 1]).step(1e9).getContext('2d').getImageData(0, 0, cv.width, cv.height).data; let off = 0; for (let i = 0; i < again.length; i++) if (again[i] !== px.data[i]) off++;
        const out = { on, foot: Math.hypot(f[0] * R - arc[0], f[1] * R - arc[1]) / R, edge: edge / tot, off, hops, blank, live, first, paints: CT.paints() - n0, x: -34 };
        m.stop(); done(out);
      };
    }), { ME, road });
    const r = await run(false), v = await run(true);
    ok(!r.none && r.off === 0 && r.on.length >= 4 && r.on.every((d) => d > 12), `12b ${w}: the court is the possession's own floor, with its lines where this camera sees them (${r.none ? 'no shared arena' : r.on.join(', ') + ' brighter, ' + r.off + ' pixels off'})`);
    ok(!r.none && r.foot < 0.6, `12b ${w}: a man at the three point line stands on the painted one (${r.foot && r.foot.toFixed(2)} cells off)`);
    ok(!r.none && r.edge > 0.04, `12b ${w}: there are fans in the stands, not a blur (${r.edge && (r.edge * 100).toFixed(1)}% hard edges)`);
    ok(!r.none && r.blank >= 1 && r.first && r.first.n === r.paints && r.paints <= 2, `12b ${w}: the floor is painted a few rows a frame before the lights come up, and never again when you let go (${r.blank} frames dark, ${r.first && r.first.n} painted then, ${r.paints} in all)`);
    ok(!r.none && r.first && Math.abs(r.first.x - r.x) < 1, `12b ${w}: you stand where the play puts you from the first frame (${r.first && r.first.x} cells from the rim)`);
    ok(!r.none && r.hops > 0 && v.hops === 0, `12b ${w}: your building gets up when you win it, theirs stays down (${r.hops} and ${v.hops} frames)`);
    ok(!boom.length, `12b ${w}: and nothing threw (${boom.join(' | ')})`);
    await ctx.close();
  }

  /* AND FROM BEHIND, THE POSSESSION'S OWN (2026-12-24): the same textures, asked
     for by the same colours, laid under the camera so a painted line is where
     the camera says it is; painted a few rows a frame before the lights come
     up; and only your own building gets up. */
  section('12c. from behind, the court is the possession\'s own building');
  for (const [w, h, dpr] of [[390, 844, 3], [1440, 900, 1]]) {
    const { ctx, page, boom } = await open(w, h, false, dpr);
    const run = (road) => page.evaluate(({ ME, road }) => new Promise((done) => {
      const W3 = window.RTF_3P, o = document.getElementById('h'), n0 = W3.made();
      o.innerHTML = '<div style="position:fixed;inset:0;display:flex;flex-direction:column"><div id="cs" style="position:relative;flex:1;min-height:0"></div><div style="padding:12px">A caption.<div id="cc"></div></div></div>';
      const m = window.RTF_COURT.moment(document.getElementById('cs'), { kind: 'ft', rating: 72, rateName: 'Shooting', room: 'nba', c1: ME.c1, c2: road ? '#EEE1C5' : ME.c2, roomC1: road ? '#1D428A' : ME.c1, roomC2: '#FFC72C', oc: '#1D428A', me: ME, seed: 'one', bug: { home: 'MIL', away: 'GSW', clock: '0:07' }, intro: 'Go.', ctlHost: document.getElementById('cc') }, { resolve: () => ({ made: 2, won: true }), done: () => end() });
      const st = m.stage; let blank = 0, live = 0, ups = 0, armed = 0, lines = null, first = null, hold = 0, worst = 0, t0 = 0;
      const bg = st.W3.begin, slice = st.W3.tex().step;
      const look = () => {
        if (st.dead) return;
        if (!st.W3.tex().ready) blank++; else { live++; if (!first) first = { n: W3.made() - n0, x: (st.state.actors || []).filter((a) => a.who === 'me').map((a) => a.x - st.rim[0])[0] }; }
        const ctl = document.querySelector('#cc .ct-ctl[data-armed]');
        if (ctl && st.W3.tex().ready && !hold && ++armed === 20) {
          /* the free throw line, the lane's side and the arc under the glass, read off the canvas against the boards beside them */
          const cam = st.W3.cam(), cv = document.querySelector('#cs canvas'), px = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height), at = (x, y) => { const q = W3.project(cam, x, y, 0); return [q.x, q.y]; };
          const lum = (x, y) => { let v = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const k = ((Math.round(y) + j) * cv.width + Math.round(x) + i) * 4; v = Math.max(v, px.data[k + 2] || 0); } return v; };
          lines = [[-5.4, 19], [5.4, 19], [-8, 17.2], [8, 17.2], [-3.4, 7.4], [3.4, 7.4], [-6, 0.1], [6, 0.1]].map(([x, y]) => [at(x, y), at(x * 0.72, y - 1.4)]).filter(([a, b]) => a[0] > 3 && a[0] < cv.width - 3 && a[1] < cv.height - 3).map(([a, b]) => lum(a[0], a[1]) - lum(b[0], b[1]));
          armed = 0; document.querySelector('#cc .ct-go').click();
        }
        requestAnimationFrame(look);
      };
      st.W3.begin = function (c, q) { if (q && q.up) ups++; return bg.apply(this, arguments); };
      requestAnimationFrame(look);
      const end = () => { const same = W3.tex({ c1: road ? '#1D428A' : ME.c1, c2: road ? '#FFC72C' : '#FFC72C', mine: ME.c1, theirs: '#1D428A', small: false }) === st.W3.tex(); st.W3.begin = bg; m.stop(); done({ blank, live, ups, lines, first, made: W3.made() - n0, slices: st.W3.tex().slices, same }); };
    }), { ME, road });
    const r = await run(false), v = await run(true);
    ok(r.lines && r.lines.length >= 4 && r.lines.every((d) => d > 12) && r.same, `12c ${w}: the court is the possession's own floor, with its lines where this camera sees them (${r.lines && r.lines.join(', ')} brighter)`);
    ok(r.blank >= 1 && r.slices >= 2 && r.first && r.first.n === 1 && r.made === 1, `12c ${w}: it is painted a few rows a frame before the lights come up, and never again when you let go (${r.blank} frames dark, ${r.slices} slices, ${r.made} painted)`);
    ok(r.first && Math.abs(r.first.x + 54) < 1, `12c ${w}: the shooter is at the line from the first frame (${r.first && r.first.x})`);
    ok(r.ups > 0 && v.ups === 0, `12c ${w}: your building gets up when you win it, theirs stays down (${r.ups} and ${v.ups} frames)`);
    ok(!boom.length, `12c ${w}: and nothing threw (${boom.join(' | ')})`);
    await ctx.close();
  }

  section('13. inside a scene: the floor never jumps and nobody leaves it');
  {
    /* Found playing the game, with every check above green. In a scene the
       meter lives in the caption under the court, so it coming and going
       changed the court's box: the floor line dropped a quarter of a phone
       screen the moment you let go, with the ball in the air. And the
       reaction drew only you, so the man guarding you vanished at the end of
       every play, and a stop that lost shouted LOCKED UP over a tip it never
       showed. This plays every kind in that layout and samples the stage. */
    const { ctx, page, boom } = await open(390, 844, false, 1);
    const kinds = ['three', 'mid', 'drive', 'pass', 'buzzer', 'ft', 'poster', 'stop', 'block', 'post', 'lob', 'steal', 'stop:lose', 'block:lose'];
    const res = [];
    for (const kind of kinds) {
      res.push(await page.evaluate(({ kind, ME }) => new Promise((done) => {
        const [k0, lose] = kind.split(':');
        const h = document.getElementById('h'); h.innerHTML = '';
        h.style.cssText = 'position:relative;width:100vw;height:100vh;display:flex;flex-direction:column';
        h.innerHTML = '<div id="cs" style="position:relative;flex:1;min-height:0"></div><div style="padding:12px;color:#fff">A caption line.<div id="cc"></div></div>';
        const host = document.getElementById('cs');
        const key = (a) => a.who === 'me' ? 'me' : JSON.stringify([a.who.look, a.who.c1]);
        const S = [];
        let iv = 0;
        const m = window.RTF_COURT.moment(host, { kind: k0, rating: 72, rateName: 'Shooting', room: 'nba', c1: ME.c1, c2: ME.c2, oc: '#C8102E', me: ME, mate: { look: { skin: 2, hair: 'fade' }, num: 11 },
          bug: { home: 'MIL', away: 'CHI', clock: '0:07' }, intro: 'Here we go.', makeCall: 'Yes!', missCall: 'No.', seed: 'cont-' + kind, ctlHost: document.getElementById('cc') },
          { resolve: () => ({ made: k0 === 'ft' ? 2 : true, won: !lose }), done: () => { clearInterval(iv); m.stop(); done({ kind, S }); } });
        iv = setInterval(() => {
          const st = m.stage;
          const armed = !!document.querySelector('#cc .ct-ctl[data-armed]');
          S.push({ armed, cast: st.castDrawn || 0, line: Math.round((host.getBoundingClientRect().top + st.line()) * 10) / 10, who: (st.state.actors || []).map(key) });
          const ctl = document.querySelector('#cc .ct-ctl[data-armed]');
          if (ctl && !ctl.dataset.hit) { ctl.dataset.hit = '1'; setTimeout(() => { ctl.querySelector('.ct-go').click(); delete ctl.dataset.hit; }, 450); }
        }, 40);
      }), { kind, ME }));
    }
    for (const r of res) {
      const a0 = r.S.findIndex((x) => x.armed), lines = r.S.slice(a0).map((x) => x.line);
      const moved = a0 < 0 ? -1 : Math.max(...lines) - Math.min(...lines);
      /* the people on the floor when the last press went in */
      const lastArmed = r.S.map((x) => x.armed).lastIndexOf(true), at = r.S[lastArmed + 1] || r.S[lastArmed];
      const lost = r.S.slice(lastArmed + 1).find((x) => !at.who.every((w) => x.who.includes(w)));
      r.moved = moved; r.lost = lost ? at.who.filter((w) => !lost.who.includes(w)).length : 0;
      r.most = Math.max(...r.S.slice(lastArmed + 1).map((x) => x.who.length)); r.atPress = at.who.length;
    }
    ok(res.every((r) => r.moved === 0), `13 the floor line holds from the first press to the end (${res.filter((r) => r.moved !== 0).map((r) => r.kind + ' ' + r.moved + 'px').join(', ') || 'every kind'})`);
    ok(res.every((r) => r.lost === 0), `13 nobody on the floor at the press leaves it before the end (${res.filter((r) => r.lost).map((r) => r.kind).join(', ') || 'every kind'})`);
    ok(res.filter((r) => /:lose/.test(r.kind)).every((r) => r.most > r.atPress), `13 a stop that still loses shows their man tipping it in (${res.filter((r) => /:lose/.test(r.kind)).map((r) => r.kind + ' ' + r.atPress + '->' + r.most).join(', ')})`);
    /* AND THE REST OF THE FLOOR IS THERE: the other men, both kits, behind
       the play (a free throw was one man and a hoop) */
    const castMax = (r) => Math.max(0, ...r.S.map((x) => x.cast));
    ok(res.every((r) => castMax(r) >= (/^steal/.test(r.kind) ? 2 : 4)), `13 the rest of the floor is on it (${res.map((r) => r.kind + ' ' + castMax(r)).join(', ')})`);
    ok(!boom.length, '13 and nothing threw (' + boom.join(' | ') + ')');
    await ctx.close();
  }

  section('14. the paint pool: the same pixels, in order, and fast enough for the cast');
  {
    /* B22. One paint worker traced a desktop's moment a frame at a time, about
       a quarter of a second each, so the men on the floor stood for a second
       and a half and their reaction poses came back five seconds in: pressed
       quickly, they stood through the reaction. A pool traces several at once,
       and has to hand back the very pixels the main thread paints, in the
       queue's order (the front, then soon, then the back). */
    const { ctx, page, boom } = await open(1440, 900, false, 1);
    const pool = await page.evaluate(async (ME) => {
      const B = window.RTF_BALLER, hc = navigator.hardwareConcurrency || 0;
      /* the order frames reach a worker, read off the messages */
      const sent = [], PM = Worker.prototype.postMessage;
      Worker.prototype.postMessage = function(d){ if (d && d.o) sent.push(d.o.pose + ':' + (d.o.tag || '')); return PM.apply(this, arguments); };
      /* (a page from before the pool has one worker and no _pool) */
      const PL = () => B._pool ? B._pool() : { max: 1, workers: 1, ok: true, queued: -1 };
      const P0 = PL();
      const ask = (pose, res, u, tag, extra) => new Promise((r) => B.paintAsync(ME.look, Object.assign({ pose, res, c1: ME.c1, c2: ME.c2, num: ME.num, age: ME.age, yaw: 60, tag }, extra || {}), r, u));
      /* a frame for the front goes to a worker at once; one for the back
         waits while anything is being traced, even with a worker free */
      const fill = [ask('stand', 3, true, 'fill0')], bg = ask('walk1', 3, false, 'bA');
      const bgWaits = PL().queued === 1 && PL().workers === 1;
      /* fill every worker, then ask in a muddle */
      for (let i = 1; i < P0.max; i++) fill.push(ask('stand', 3, true, 'fill' + i));
      fill.push(bg);
      const rest = [ask('cheer0', 3, false, 'b1'), ask('cheer1', 3, true, 'f1'), ask('sad0', 3, 2, 's1'), ask('sad1', 3, false, 'b2'), ask('shot2', 3, true, 'f2'), ask('dunk3', 3, 2, 's2'),
        ask('bounce5', 2, true, 'f3', { faceless: true, c1: '#C8102E', c2: '#000000', num: '' })];
      const queuedNow = PL().queued;
      const imgs = await Promise.all(fill.concat(rest));
      Worker.prototype.postMessage = PM;
      /* every one against the main thread's own paint of it */
      const opts = [...Array(P0.max)].map(() => ['stand', 3]).concat([['walk1', 3], ['cheer0', 3], ['cheer1', 3], ['sad0', 3], ['sad1', 3], ['shot2', 3], ['dunk3', 3], ['bounce5', 2, { faceless: true, c1: '#C8102E', c2: '#000000', num: '' }]]);
      let same = 0;
      imgs.forEach((im, i) => {
        const o = opts[i], g = B._gridData(B.paint(ME.look, Object.assign({ pose: o[0], res: o[1], c1: ME.c1, c2: ME.c2, num: ME.num, age: ME.age, yaw: 60 }, o[2] || {})));
        if (im && im.w === g.w && im.h === g.h && im.d.length === g.d.length && im.d.every((v, k) => v === g.d[k])) same++;
      });
      return { hc, max: P0.max, workers: PL().workers, ok: PL().ok, queuedNow, bgWaits, same, n: imgs.length, order: sent.slice(P0.max).map((s) => s.split(':')[1]) };
    }, ME);
    const wantMax = Math.max(1, Math.min(4, (pool.hc || 2) - 1));
    ok(pool.max === wantMax && (pool.hc < 3 || pool.max >= 2), `14 a pool of ${pool.max} paint workers for ${pool.hc} cores (one left for the page, four at most)`);
    ok(pool.ok && pool.workers === pool.max && pool.queuedNow === 8, `14 with every worker busy, the rest wait in the one queue (${pool.workers} workers, ${pool.queuedNow} waiting)`);
    ok(pool.bgWaits, '14 a frame for the background waits while a wanted one is traced, so it never takes their cores');
    ok(pool.same === pool.n && pool.n === pool.max + 8, `14 a frame from the pool is the main thread's paint, pixel for pixel (${pool.same} of ${pool.n})`);
    ok(pool.order.join(' ') === 'f3 f2 f1 s1 s2 bA b1 b2', `14 and they leave the queue front first (the last asked first), then soon, then the back (${pool.order.join(' ')})`);

    /* A QUICK PRESS ON A DESKTOP, in a scene's layout. Every man on the floor
       answers the play. His frames used to come back from the paint workers, so
       this counted the rounds of tracing before the last man had his (12 at
       most). The court's men are painted as they are drawn now (courtman.js),
       so the claim is the end of that road: nothing on a court is asked of the
       workers or traced by the rig at all, and every man in the picture has
       answered in the first two frames of the reaction. */
    const quick = [];
    for (const kind of ['three', 'stop', 'drive']) {
      quick.push(await page.evaluate(({ kind, ME }) => new Promise((done) => {
        const B = window.RTF_BALLER, PA = B.paintAsync, PT = B.paint; let asked = 0, traced = 0;
        B.paintAsync = function () { asked++; return PA.apply(this, arguments); }; B.paint = function () { traced++; return PT.apply(this, arguments); };
        const h = document.getElementById('h'); h.innerHTML = '';
        h.style.cssText = 'position:relative;width:100vw;height:100vh;display:flex;flex-direction:column';
        h.innerHTML = '<div id="cs" style="position:relative;flex:1;min-height:0"></div><div style="padding:12px;color:#fff">A caption line.<div id="cc"></div></div>';
        const host = document.getElementById('cs'), S = [];
        let over = false;
        const t0 = performance.now();
        const m = window.RTF_COURT.moment(host, { kind, rating: 72, rateName: 'Shooting', room: 'nba', c1: ME.c1, c2: ME.c2, oc: '#C8102E', me: ME, mate: { look: { skin: 2, hair: 'fade' }, num: 11 },
          bug: { home: 'MIL', away: 'CHI', clock: '0:07' }, intro: 'Here we go.', makeCall: 'Yes!', missCall: 'No.', seed: 'quick-' + kind, ctlHost: document.getElementById('cc') },
          { resolve: () => ({ made: true, won: true }), done: () => { over = true; m.stop(); B.paintAsync = PA; B.paint = PT; const k = S.findIndex((x) => x.mood); done({ kind, asked, traced, mood: k >= 0 ? S[k].mood : '', men: k >= 0 ? S[k].men : 0, first: k >= 0 ? Math.max(...S.slice(k, k + 3).map((x) => x.moved)) : -1 }); } });
        const see = () => {
          if (over) return;
          const st = m.stage; S.push({ mood: st.state.mood || '', moved: st.castMoved || 0, men: st.castDrawn || 0 });
          /* pressed as soon as it is armed, 900ms in at the earliest */
          const ctl = document.querySelector('#cc .ct-ctl[data-armed]');
          if (ctl && !ctl.dataset.hit && performance.now() - t0 > 900) { ctl.dataset.hit = '1'; ctl.querySelector('.ct-go').click(); delete ctl.dataset.hit; }
          requestAnimationFrame(see);
        };
        requestAnimationFrame(see);
      }), { kind, ME }));
    }
    ok(quick.every((q) => q.asked === 0 && q.traced === 0), `14 nobody on a court is traced, by a worker or on the page (${quick.map((q) => q.kind + ' ' + q.asked + '/' + q.traced).join(', ')})`);
    ok(quick.every((q) => q.mood && q.men >= 4 && q.first === q.men), `14 pressed quickly on a desktop, every man on the floor answers the play in its first frames (${quick.map((q) => q.kind + ' ' + q.first + ' of ' + q.men).join(', ')})`);
    ok(!boom.length, '14 and nothing threw (' + boom.join(' | ') + ')');
    await ctx.close();
  }

  await b.close();
}
/* ── 14. a possession you play (possession.js, possession-ui.js) ──────────
   The owner's call of 2026-11-30, on the real page: an offensive moment is a
   possession with a stick and buttons. Played the way a player plays it, with
   pointer and key events, and every answer read where it reaches C.choose. */
async function possessions() {
  const b = await launch();
  const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.css': 'text/css' };
  async function serve(route) {
    const u = new URL(route.request().url());
    if (u.hostname !== 'local.test') return route.abort();
    if (u.pathname.startsWith('/sb/')) return route.fulfill({ status: 404, contentType: 'application/json', body: '{}' });
    let rel = decodeURIComponent(u.pathname);
    if (rel.endsWith('/')) rel += 'index.html';
    const f = path.join(ROOT, rel);
    if (!fs.existsSync(f)) return route.abort();
    await route.fulfill({ status: 200, contentType: TYPES[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) });
  }
  async function open(w, h, o = {}) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: o.dpr || 1, reducedMotion: o.reduced ? 'reduce' : 'no-preference' });
    const page = await ctx.newPage();
    const boom = [];
    page.on('pageerror', (e) => boom.push(String(e).slice(0, 200)));
    await page.addInitScript(() => { try { localStorage.setItem('rtf.guide.v1', '1'); } catch (e) {} window.RTF_BOARD_URL = 'http://local.test/sb'; });
    if (o.init) await page.addInitScript(o.init);
    await page.route('**/*', serve);
    await page.goto('http://local.test/hoops/' + (o.hash || ''), { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => window.RTF_PAGE && window.RTF_PAGE.data && window.RTF_PAGE.data.allPlayers && window.RTF_POSS_UI && window.RTF_SCENES, null, { timeout: 30000 });
    return { ctx, page, boom };
  }
  /* A card in a scene, the way the page puts one: a throwaway life, the card on
     top, and every answer that reaches the engine written down. */
  const deal = (page, kind, m) => page.evaluate(({ kind, m }) => {
    const C = window.RTF_CAREER, SC = window.RTF_SCENES, PU = window.RTF_POSS_UI;
    const L = PU.practiceLife();
    /* a guard, every time: a throwaway life's position is a roll, and a big
       backing his man down plays these presses differently (the pos claims
       below hold the roles) */
    L.pos = 'SG';
    let card = PU.practiceCard(L, kind);
    /* a one-press moment of the same shape: free throws, or a defensive one */
    if (m) card = Object.assign({}, card, { title: 'One press', ctx: Object.assign({}, card.ctx, { m, plays: [m, null] }), options: [{ label: 'Play it straight' }, { label: 'The other way' }] });
    L.pending.unshift(card);
    window.__rec = []; window.__done = 0; window.__card = card;
    const bd = SC.build(L, null, card);
    SC.play(bd.beats, bd.ctx, { card: () => L.pending[0], choose: (n, ex) => { window.__rec.push([n, ex === undefined ? null : JSON.parse(JSON.stringify(ex))]); return C.choose(L, n, ex); }, follow: () => [], done: () => { window.__done++; } });
  }, { kind, m });
  /* Tapped through the scene until its choices are drawn. Twelve tries of
     120ms was a second and a half of wall time, which a loaded machine spent
     before the scene had drawn, and the next line clicked a button that was
     not there. Now it is the choices, or twenty seconds. */
  const toChoice = async (page) => {
    for (const w0 = Date.now(); Date.now() - w0 < 20000;) {
      if (await page.$('#scov .sc-ch button')) return true;
      await page.evaluate(() => document.querySelector('#scov .sc-stage').click());
      await page.waitForTimeout(120);
    }
    return !!(await page.$('#scov .sc-ch button'));
  };
  const live = (page) => page.evaluate(() => { const l = window.RTF_POSS_UI.live(); if (!l) return null; const s = l.st; return { phase: l.phase(), yaw: l.view().yaw, y: s.off[0].y, x: s.off[0].x, clock: s.clock, ball: s.ball.at, fly: !!s.ball.fly, events: s.events.map((e) => e.kind), end: s.end, ans: l.answer() }; });
  /* THE SIM'S TIME, NOT THE WALL'S. The court steps the sim in fixed ticks,
     but a frame is capped at 0.1 s, so on a starved machine (a slow CI
     runner, or another suite on the same box) a second of wall time can be
     a handful of ticks. A claim that waited 400ms and asked whether the
     clock moved then measured the machine, not the game. These wait until
     the sim has run n ticks (or ended), with a long wall cap. */
  const ticksOn = (page, n) => page.evaluate((n) => new Promise((done) => {
    const l0 = window.RTF_POSS_UI.live(), t0 = l0 ? l0.st.tick : 0, w0 = performance.now();
    const look = () => { const l = window.RTF_POSS_UI.live(); if (!l || l.st.end || l.st.tick - t0 >= n || performance.now() - w0 > 20000) return done(l ? l.st.tick - t0 : -1); requestAnimationFrame(look); };
    requestAnimationFrame(look);
  }), n);
  /* A STEADY CLOCK for the release claims: every animation frame is told
     exactly 1/120 s passed, so the meter climbs the same on a loaded machine
     as on an idle one, and a release read off the court's own meter lands in
     the gold core every time. Nothing else about the page changes. */
  const steady = () => { const raf = window.requestAnimationFrame.bind(window); let t = 0, last = -1; window.requestAnimationFrame = (f) => raf((ts) => { if (ts !== last) { last = ts; t += 1000 / 120; } f(t); }); };
  /* hold Space and let go when the court's own meter sits in the gold core */
  const greenShot = (page) => page.evaluate(() => new Promise((done) => {
    const l = window.RTF_POSS_UI.live(), key = (type) => window.dispatchEvent(new KeyboardEvent(type, { key: ' ', bubbles: true, cancelable: true }));
    key('keydown');
    let n = 0;
    const look = () => { const h = l.hold(); n++; if (!h.on) return done({ pos: -1, n }); if (Math.abs(h.pos - 0.78) <= h.zone * 0.3 - 0.002 || n > 600) { key('keyup'); return done({ pos: h.pos, n }); } requestAnimationFrame(look); };
    requestAnimationFrame(look);
  }));
  const fxEnd = (page) => page.waitForSelector('.ps .ps-end:not([hidden])', { timeout: 20000 }).then(() => page.evaluate(() => { const l = window.RTF_POSS_UI.live(); return Object.assign(l.fx(), { end: l.st.end, made: !!(l.result() && (l.result().made === true || l.result().made > 0)) }); }));
  /* a cap on the wall, not a claim: on the steady clock the walk-on is 96 frames, more than 8s on a starved box */
  const waitPlay = (page) => page.waitForFunction(() => { const l = window.RTF_POSS_UI.live(); return l && l.phase() === 'play'; }, null, { timeout: 20000 });
  /* THE BOT, through the page: possession.js's decent bot reads the state and
     its wish is played on the controls, a thumb on the stick, J to pass and
     Space held until the meter is in the green. */
  const botPlay = (page) => page.evaluate(() => new Promise((done) => {
    const PU = window.RTF_POSS_UI, P = window.RTF_POSSESSION, t0 = performance.now();
    const bot = P.bots.decent(1), zone = document.querySelector('.ps .ps-zone');
    const r = zone.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    const ev = (type, x, y) => zone.dispatchEvent(new PointerEvent(type, { pointerId: 7, clientX: x, clientY: y, bubbles: true, cancelable: true, pointerType: 'touch' }));
    const key = (type, k) => window.dispatchEvent(new KeyboardEvent(type, { key: k, bubbles: true, cancelable: true }));
    let down = false, shooting = 0;
    const dur = (matchMedia('(prefers-reduced-motion:reduce)').matches ? 1.6 : 1) * 0.95;
    const iv = setInterval(() => {
      const l = PU.live();
      if (!l) { clearInterval(iv); return done({ ms: performance.now() - t0, gone: true }); }
      if (l.phase() === 'end') { clearInterval(iv); if (down) ev('pointerup', cx, cy); return done({ ms: performance.now() - t0, ans: l.answer(), end: l.st.end }); }
      if (l.phase() !== 'play' || shooting) return;
      const want = bot(l.st);
      if (want.shoot) {
        if (down) { ev('pointerup', cx, cy); down = false; }
        shooting = 1; key('keydown', ' ');
        setTimeout(() => key('keyup', ' '), Math.round(dur * Math.pow(0.78, 1 / 1.3) * 1000));
        return;
      }
      if (want.pass) { key('keydown', 'j'); key('keyup', 'j'); return; }
      /* a move is a tap on its own button, the way a thumb plays it */
      if (want.move) { const mb = document.querySelector('.ps .ps-mv[data-mv="' + want.move + '"]'); if (mb) { mb.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, pointerId: 5 })); mb.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: 5 })); } }
      /* the bot wishes in the floor's directions, a thumb pushes in the screen's */
      const y0 = l.view().yaw, q = want.stick || [0, 0], s = [q[0] * Math.cos(y0) - q[1] * Math.sin(y0), q[1] * Math.cos(y0) + q[0] * Math.sin(y0)];
      if (!down) { ev('pointerdown', cx, cy); down = true; }
      ev('pointermove', cx + s[0] * 50, cy - s[1] * 50);
    }, 30);
  }));

  if (SCENE) { await sceneCourts(open, toChoice); await b.close(); return; }
  for (const [w, h, dpr] of [[390, 844, 3], [1440, 900, 1]]) {
    section(`14. a possession you play, ${w}x${h}`);
    const { ctx, page, boom } = await open(w, h, { dpr });
    await deal(page, 'buzzer');
    await toChoice(page);
    const ask = await page.evaluate(() => [...document.querySelectorAll('#scov .sc-ch button')].map((x) => x.textContent));
    ok(ask.length === 2 && /^Play it/.test(ask[0]) && /^Skip/.test(ask[1]), `14 a possession card shows Play it and Skip (${ask.join(' | ')})`);
    /* Skip answers it the way a one-press moment did with no press */
    await page.evaluate(() => document.querySelectorAll('#scov .sc-ch button')[1].click());
    /* on the answer, not on 150ms: a loaded machine had not filed it yet */
    await page.waitForFunction(() => window.__rec.length >= 1, null, { timeout: 10000 }).catch(() => {});
    const sk = await page.evaluate(() => ({ rec: window.__rec, ps: !!document.querySelector('.ps') }));
    ok(sk.rec.length === 1 && sk.rec[0][0] === 0 && sk.rec[0][1] === null && !sk.ps, `14 Skip answers the first option with no touch, and plays nothing (${JSON.stringify(sk.rec)})`);
    await page.keyboard.press('Escape');

    /* Play it: the possession, and the keys reach it. The sim runs on the clock, so on a loaded
       machine the walk up stretches and a defender can strip you, or the drag can carry you over
       the line, before the shot is ever taken. That is the game working, not the claim failing:
       finish that possession through Continue and deal again, at most three times. */
    let lay, kits, a, k1, k2, s1, rec1, pushed = 1;
    for (let tryNo = 1; ; tryNo++) {
    await deal(page, 'buzzer');
    await toChoice(page);
    await page.click('#scov .ps-go');
    await waitPlay(page);
    if (!lay) {
    /* BEHIND THE MAN YOU PLAY (the owner's call, 2026-12-24). The broadcast
       camera was a pan inside one painted picture, and what was held was that
       everybody was in it. The camera is on the floor now, so what is held is
       what a third person view has to be: in every frame of play you are in it
       head to foot, seen from behind, big, low, under the basket; the whole
       glass is in it; the ball is in it; and nothing you need is under the bar
       or the controls. A teammate can be off the side, and then a flag at the
       edge has to say where. Sampled every frame, moving. */
    /* THE FIRST FRAME READS: your back is clear and the man on you is beside you */
    const pile = await page.evaluate(() => { const l = window.RTF_POSS_UI.live(); return { c: l.clear(), signs: l.signs().length }; });
    ok(pile.c.you <= 0.34 && pile.c.him <= 0.62, `14 at the set up your back is clear and the man on you shows beside you (${(pile.c.you * 100).toFixed(0)}% of you hidden, ${(pile.c.him * 100).toFixed(0)}% of him)`);
    ok(pile.signs > 0, `14 and there are words on the boards (${pile.signs})`);
    lay = await page.evaluate(() => { const l = window.RTF_POSS_UI.live(), L = l.layout(), k = l.look(), W3 = window.RTF_3P; return { cell: L.cell, dpr: L.dpr, h: L.h, w: L.w, me: k.men[k.me], far: Math.min(...Object.values(k.men).filter(Boolean).map((m) => m[4])), cv: document.querySelector('.ps-cv').width, css: parseFloat(document.querySelector('.ps-cv').style.width), dist: W3.DIST }; });
    ok(lay.me[4] > lay.far * 1.8, `14 near is big and far is small: you are drawn ${(lay.me[4] / lay.far).toFixed(1)} times the farthest man`);
    ok(Number.isInteger(lay.cell) && lay.cell / lay.dpr >= 1.2 && lay.cell / lay.dpr <= 2 && lay.cv === lay.w && Math.abs(lay.css * lay.dpr / lay.cv - lay.cell) < 0.001, `14 a pixel of the picture is a whole number of the screen's, never finer than one of the page's own and no coarser than two (${lay.cell} at ${lay.dpr}x)`);
    /* Who is real is read in the page, beside the kits. It was read in node,
       where there is no window, and only reached when a teammate had a face
       (an invented one), so it threw now and then rather than checking. */
    kits = await page.evaluate(() => { const l = window.RTF_POSS_UI.live(), k = l.kits(); k.real = l.st.spec.mates.map((m) => !!(m && m.real)); return k; });
    const faced = kits.mates.map((k, i) => k.faceless ? null : (kits.real[i] ? 'real' : 'invented')).filter(Boolean);
    ok(kits.real.length === kits.mates.length && kits.def.faceless && kits.mates.every((k, i) => k.faceless || !kits.real[i]) && !kits.me.faceless, `14 every defender and every real teammate is faceless; you are drawn as you (faces on: ${faced.join(', ') || 'none'})`);
    }
    a = await live(page);
    await page.evaluate(() => { const w = window.__cam = { n: 0, bad: [], tall: [], back: 0, xs: [], ys: [], off: 0, flagged: 0 }; const top = document.querySelector('.ps .ps-hud').getBoundingClientRect().bottom, padEl = document.querySelector('.ps .ps-pad').getBoundingClientRect().top;
      const see = () => { const l = window.RTF_POSS_UI.live(); if (!l || !l.look || l.phase() !== 'play' || l.hold().on) { if (l && l.phase() === 'play' && l.look) requestAnimationFrame(see); return; }
        const L = l.layout(), k = l.look(), t = top * L.dpr - 2, b = padEl * L.dpr + 2, inn = (q) => q && q[0] >= 0 && q[2] <= L.dw && q[1] >= t && q[3] <= b, me = k.men[k.me]; w.n++;
        if (!inn(me)) w.bad.push('you ' + me); if (!inn(k.rim)) w.bad.push('rim ' + k.rim); if (!(me && k.hoop[1] < me[1])) w.bad.push('under the rim ' + k.hoop + ' ' + me);
        if (k.ball && (k.ball[0] < 0 || k.ball[0] > L.dw || k.ball[1] < t || k.ball[1] > b)) w.bad.push('ball ' + k.ball);
        if (me && (me[1] + me[3]) / 2 < (t + b) / 2) w.bad.push('high ' + me);
        const root = document.querySelector('.ps'), tg = +root.getAttribute('data-target'); if (tg) { const m = k.men['off' + tg], cx = m && (m[0] + m[2]) / 2; if (!m || cx < 0 || cx > L.dw) { w.off++; if (root.getAttribute('data-flag') === (m && cx > L.dw || !m && l.st.off[tg].x > l.st.off[0].x ? 'r' : 'l')) w.flagged++; } }
        const y0 = l.st.off[0]; if (Math.hypot(y0.vx, y0.vy) < 4.5 || y0.vy < 0 && Math.abs(y0.vx) < -y0.vy * 0.7) { if (!w.up) w.up = performance.now(); if (performance.now() - w.up > 350) { w.upn = (w.upn || 0) + 1; if (me && [0, 1, 7].includes(me[5])) w.back++; } } else w.up = 0; /* (the camera backing off to show an open man, or closing in again, is held below) */ if (!l.view().open && l.view().big < 1.01) w.tall.push(me ? me[4] : 0); else w.wide = (w.wide || 0) + 1; w.xs.push(k.x); w.ys.push(k.y);
        requestAnimationFrame(see); };
      requestAnimationFrame(see); });
    await page.keyboard.down('ArrowUp'); await ticksOn(page, 36); await page.keyboard.up('ArrowUp');
    k1 = await live(page);
    /* THE THUMB IS PUSHED TO THE SIDE WITH ROOM, and what it moves you is measured the way it was pushed.
       This pushed right whatever was there and read the floor's own x. But a ball screen is set on that side
       in some deals and he runs into the men (right, bodies are solid: 1.2 to 2 feet in thirty ticks), and
       on a phone the camera turns with him, so his right is half up the floor (1.5 across and 5.6 along it).
       Both were chance, about one run in ten. */
    const side = await page.evaluate(() => { const s = window.RTF_POSS_UI.live().st, me = s.off[0], room = (g) => Math.min(24 - me.x * g, ...s.off.slice(1).concat(s.def).map((m) => { const a = (m.x - me.x) * g; return a > -1 && Math.abs(m.y - me.y) < 5 ? Math.max(0, a) : 99; })); return room(1) >= room(-1) ? 1 : -1; });
    pushed = side;
    const zb = await page.evaluate(() => { const r = document.querySelector('.ps .ps-zone').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
    await page.mouse.move(zb.x, zb.y); await page.mouse.down(); await page.mouse.move(zb.x + 55 * side, zb.y, { steps: 4 }); await ticksOn(page, 30);
    k2 = await live(page);
    await page.mouse.up();
    if (tryNo === 1) {
      const cam = await page.evaluate(() => { const w = window.__cam; return { n: w.n, bad: w.bad.slice(0, 3), nb: w.bad.length, tall: Math.min(...w.tall), back: w.back, upn: w.upn || 0, off: w.off, flagged: w.flagged, x: Math.max(...w.xs) - Math.min(...w.xs), y: Math.max(...w.ys) - Math.min(...w.ys) }; });
      ok(cam.n >= 3 && !cam.nb, `14 in every frame of play you, the ball and the whole basket are on the screen, clear of the bar and the controls, with you under the rim and low in the picture (${cam.n} frames, ${cam.nb} off${cam.nb ? ': ' + cam.bad.join('; ') : ''})`);
      ok(cam.upn >= 3 && cam.back === cam.upn, `14 the camera is behind you: we see your back in every frame you stand or run at the rim (${cam.back} of ${cam.upn})`);
      ok(cam.y > 1.5 || cam.x > 1.5, `14 and it goes where you go (${cam.x.toFixed(1)} feet across, ${cam.y.toFixed(1)} up the floor)`);
      ok(cam.off === cam.flagged, `14 a man you would pass to who is off the side is flagged at the edge he is off (${cam.flagged} of ${cam.off} frames)`);
      const was = 61 * (w < 760 ? 1.31 : 2.62);   /* how tall the broadcast camera drew you at its widest, in CSS pixels */
      ok(cam.tall > was * 1.25, `14 you are drawn bigger than the broadcast camera drew you (${Math.round(cam.tall)} CSS pixels, was ${Math.round(was)})`);
    }
    await page.keyboard.down('Space'); await page.waitForTimeout(700); await page.keyboard.up('Space');
    await ticksOn(page, 3);
    s1 = await live(page);
    rec1 = await page.evaluate(() => window.__rec);
    const lost = s1 && s1.end && s1.end.kind === 'turnover' ? s1.end : null;   /* stripped or out before the release */
    if (!lost || tryNo >= 3) break;
    console.log(`  (try ${tryNo}: lost it before the shot, ${JSON.stringify({ how: lost.how, after: lost.after })}; dealing again)`);
    await page.waitForSelector('.ps .ps-end:not([hidden])', { timeout: 8000 });
    await page.evaluate(() => document.querySelector('#scov .ct-go').click());
    await page.waitForTimeout(200);
    }
    ok(k1 && k1.y < a.y - 2, `14 the arrow keys move you toward the rim (${a.y.toFixed(1)} to ${k1.y.toFixed(1)} feet out)`);
    const yw = k1 && k2 ? (k1.yaw + k2.yaw) / 2 : 0, went = k1 && k2 ? ((k2.x - k1.x) * Math.cos(yw) - (k1.y - k2.y) * Math.sin(yw)) * pushed : 0;
    ok(k2 && went > 2, `14 a thumb on the stick moves you the way it is pushed (${went.toFixed(1)} feet to the ${pushed > 0 ? 'right' : 'left'})`);
    ok(s1 && s1.end && s1.end.kind === 'shot' && s1.end.who === 0 && s1.end.rel > -1 && s1.end.rel <= 1, `14 a held and released shot ends it (${JSON.stringify(s1 && s1.end && { kind: s1.end.kind, rel: s1.end.rel })})`);
    ok(rec1.length === 1 && s1.ans && rec1[0][0] === s1.ans.i && JSON.stringify(rec1[0][1]) === JSON.stringify(s1.ans.extra), `14 the answer sent to C.choose is P.answerOf's (${JSON.stringify(rec1[0])} against ${JSON.stringify(s1.ans && { i: s1.ans.i, extra: s1.ans.extra })})`);
    await page.waitForSelector('.ps .ps-end:not([hidden])', { timeout: 8000 });
    const endTx = await page.evaluate(() => ({ t: document.querySelector('.ps .ps-end p').textContent, go: !!document.querySelector('#scov .ps-end .ct-go') }));
    ok(endTx.t.length > 4 && endTx.go, `14 the court shows the engine's result and its text ("${endTx.t}")`);
    await page.evaluate(() => document.querySelector('#scov .ct-go').click());
    /* on the career going on, not on 200ms */
    await page.waitForFunction(() => !document.querySelector('.ps') && window.__done >= 1, null, { timeout: 10000 }).catch(() => {});
    ok(await page.evaluate(() => !document.querySelector('.ps') && window.__done === 1), '14 Continue goes on with the career');

    /* a pass flies, and a teammate's shot is the answer */
    await deal(page, 'buzzer');
    /* A SCENE THAT WAITS FOR ITS ROOM WAITS EMPTY. The last scene's choices
       were left in the caption under the hold, hidden but in the page, and
       anything that looked for this scene's choices found those. */
    const held = await page.evaluate(() => { const o = document.querySelector('#scov'); return { hold: o.classList.contains('sc-hold'), left: [...o.querySelectorAll('.sc-body button, .sc-body p')].map((e) => e.textContent.slice(0, 24)) }; });
    ok(!held.hold || !held.left.length, `14 a scene held for its room shows nothing left from the last one (${held.hold ? (held.left.join(', ') || 'empty') : 'not held'})`);
    await toChoice(page);
    await page.click('#scov .ps-go');
    await waitPlay(page);
    await page.click('.ps .ps-pass');
    await ticksOn(page, 3);
    const p1 = await live(page);
    ok(p1 && p1.events.includes('pass') && (p1.fly || p1.ball > 0 || p1.end), `14 Pass sends the ball to a teammate (${p1 && p1.events.join(',')})`);
    await page.waitForSelector('.ps .ps-end:not([hidden])', { timeout: 9000 });
    const p2 = await live(page), rec2 = await page.evaluate(() => window.__rec);
    ok(p2.ans && rec2.length === 1 && rec2[0][0] === p2.ans.i && JSON.stringify(rec2[0][1]) === JSON.stringify(p2.ans.extra), `14 and its end is the answer too (${JSON.stringify(rec2[0])})`);
    await page.evaluate(() => document.querySelector('#scov .ct-go').click());
    await page.keyboard.press('Escape');

    /* the walkers' rule: a bare click on the first .ct-go is a shot */
    await deal(page, 'post');
    await toChoice(page);
    await page.evaluate(() => document.querySelector('#scov .sc-ch button').click());
    await waitPlay(page);
    await page.evaluate(() => document.querySelector('#scov .ct-go').click());
    await ticksOn(page, 3);
    const c1 = await live(page);
    ok(c1 && c1.end && c1.end.kind === 'shot', `14 a bare click on Shoot, the way the walkers press, takes the shot (${c1 && c1.end && c1.end.kind})`);
    await page.waitForSelector('.ps .ps-end:not([hidden])', { timeout: 8000 });
    await page.evaluate(() => document.querySelector('#scov .ct-go').click());
    await page.keyboard.press('Escape');

    /* THE CAMERA LEADS THE DRIBBLE (round two, 2026-12-26). It trailed: running
       across a phone you were drawn at 82 hundredths of the way over, on the edge
       you were running at. And nobody may change size for it. */
    {
      const o = await open(w, h, { dpr, hash: '#play=buzzer&pos=PG' });
      await o.page.waitForSelector('.ps', { timeout: 30000 }); await waitPlay(o.page);
      const r = await o.page.evaluate(async () => {
        const l = window.RTF_POSS_UI.live(), s = l.st, D = l.layout(), P = window.RTF_POSSESSION, fr = () => new Promise((q) => requestAnimationFrame(q)), key = (k, t) => window.dispatchEvent(new KeyboardEvent(t, { key: k, bubbles: true, cancelable: true })), out = {};
        s.screen.phase = 'roll'; s.screen.rolled = true;
        for (const [k, x0, g] of [['d', -15, 1], ['a', 15, -1]]) {
          s.off[0].x = x0; s.off[0].y = 27; s.off[0].vx = s.off[0].vy = 0; s.reachAt = 99; s.def.forEach((d, i) => { if (i === s.on) { d.x = x0 * 0.9; d.y = 22; } });
          for (const t = performance.now(); performance.now() - t < 900;) { s.clock = 7; s.reachAt = 99; await fr(); }
          const at = [], tall = []; key(k, 'keydown');
          while (s.off[0].x * g < 5 && !s.end && at.length < 900) { s.clock = 7; s.reachAt = 99; await fr(); if (s.off[0].x * g > -3) { const m = l.look().men.off0; at.push((m[0] + m[2]) / 2 / D.dw); tall.push(m[7]); } }
          key(k, 'keyup'); out[k] = { n: at.length, lo: Math.min(...at), hi: Math.max(...at), sizes: new Set(tall).size, flips: tall.filter((q, i) => i > 1 && q !== tall[i - 1] && q === tall[i - 2]).length };
        }
        return out;
      });
      ok(r.d.n > 3 && r.a.n > 3 && r.d.hi < 0.6 && r.a.lo > 0.4, `14 run across and there is more floor ahead of you than behind (you are ${(r.d.lo * 100).toFixed(0)} to ${(r.d.hi * 100).toFixed(0)}% of the way over going right, ${(r.a.lo * 100).toFixed(0)} to ${(r.a.hi * 100).toFixed(0)}% going left)`);
      ok(r.d.sizes <= 2 && r.a.sizes <= 2 && !r.d.flips && !r.a.flips, `14 and you do not change size for it (${r.d.sizes} and ${r.a.sizes} sizes, ${r.d.flips + r.a.flips} flickers)`);
      ok(!o.boom.length, `14 the camera: no page errors (${o.boom.join(' | ') || 'none'})`);
      await o.ctx.close();
    }
    /* A READ ON EVERY DEFENSIVE CARD (round two): what there is to read is on the
       screen while it can still be used, in words that fit, and the keys answer it */
    for (const [kind, force, way] of [['stop', { pick: true }, 'over'], ['stop', { pick: true }, 'under'], ['stop', { pick: true }, 'switch'], ['steal', { force: { pass: 'lob' } }, null], ['block', { force: { fin: 'side' } }, null]]) {
      const o = await open(w, h, { dpr, hash: '#play=buzzer&pos=SG' });
      await o.page.waitForSelector('.ps', { timeout: 30000 });
      await o.page.evaluate(([kind, force]) => { const P = window.RTF_POSSESSION, start = P.start; P.start = (sp) => start(Object.assign({}, sp, force)); location.hash = '#play=' + kind + '&pos=SG'; }, [kind, force]);
      await o.page.waitForFunction((k) => { const l = window.RTF_POSS_UI.live(); return l && l.st.kind === k && l.phase() === 'play'; }, kind, { timeout: 40000 });
      const r = await o.page.evaluate((way) => new Promise((done) => {
        const PU = window.RTF_POSS_UI, l = PU.live(), P = window.RTF_POSSESSION, bot = P.dbots.decent(0.2, way || undefined), key = (k, on) => window.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { key: k, bubbles: true, cancelable: true })), read = {}, said = {}, tell = {}, early = [], lane = { n: 0, out: [], front: 0, tall: { off0: [], off1: [], def0: [] } }, t0 = performance.now(); let off = 0;
        const go = () => {
          if (l.phase() !== 'play' || performance.now() - t0 > 40000) { ['a', 'd', 'w', 's', 'Shift'].forEach((k) => key(k, false)); const box = document.createElement('div'); box.className = 'ps-fbk'; document.querySelector('.ps').appendChild(box); const wide = PU.words().map((t) => { box.textContent = t; const q = box.getBoundingClientRect(); return [t, q.left, q.right]; }).filter((q) => q[1] < 0 || q[2] > innerWidth); box.remove(); return done({ tell: Object.keys(tell), wants: l.st.pick && l.st.pick.wants, early, lane, vh: innerHeight, read: Object.keys(read), said: Object.keys(said), off, wide: wide.length, words: PU.words().length, ev: l.st.events.map((e) => e.as || e.kind), end: l.st.end && l.st.end.kind, how: l.st.end && l.st.end.how2 }); }
          const rd = document.querySelector('.ps').getAttribute('data-read'); if (rd) read[rd] = 1; const f = document.querySelector('.ps-fbk'); if (!f.hidden) { said[f.textContent] = 1; const q = f.getBoundingClientRect(); if (q.left < 0 || q.right > innerWidth) off++; }
          /* what he wants, before you have gone: in how he carries it, and in no word */
          const pk = l.st.pick; if (pk && !pk.way && ['come', 'set'].includes(pk.phase) && l.carry) { tell[l.carry() || 'plain'] = 1; if (!f.hidden && /want|jumper|rim/i.test(f.textContent)) early.push(f.textContent); }
          /* the lane, from where the camera has it */
          if (l.st.kind === 'steal' && !l.st.ai && l.st.t > 0.05) { const k = l.look(), D = l.layout(), hud = document.querySelector('.ps .ps-hud').getBoundingClientRect().bottom * D.dpr - 2, pd = document.querySelector('.ps .ps-pad').getBoundingClientRect().top * D.dpr + 2; lane.n++; if (k.y > l.st.off[0].y + 5 && (innerWidth >= 760 || [0, 1, 7].includes(k.men.off0 && k.men.off0[5]))) lane.front++; for (const id of ['off0', 'off1', 'def0']) { const q = k.men[id]; if (!q || q[0] < 0 || q[2] > D.dw || q[1] < hud || q[3] > pd) lane.out.push(id + ' ' + (q || []).slice(0, 4)); if (q) lane.tall[id].push(q[7] * D.cell / D.dpr); } if (k.rim[0] < 0 || k.rim[2] > D.dw) lane.out.push('rim ' + k.rim); }
          const m = bot(l.st), y0 = l.view().yaw, q = m.stick || [0, 0], s = [q[0] * Math.cos(y0) - q[1] * Math.sin(y0), q[1] * Math.cos(y0) + q[0] * Math.sin(y0)];
          key('d', s[0] > 0.35); key('a', s[0] < -0.35); key('w', s[1] > 0.35); key('s', s[1] < -0.35); key('Shift', !!m.sprint);
          if (m.contest) { key(' ', true); key(' ', false); } if (m.steal) { key('j', true); key('j', false); }
          requestAnimationFrame(go);
        };
        requestAnimationFrame(go);
      }), way);
      const what = way ? 'screen, ' + way : kind === 'steal' ? 'pass over you' : 'chase';
      ok(r.end && r.read.includes(kind === 'stop' ? 'screen' : kind === 'steal' ? 'step' : 'side') && r.said.some((t) => (kind === 'stop' ? /^Screen (left|right)$/ : kind === 'steal' ? /Wait for it/ : /^He goes (left|right)/).test(t)), `14 the ${what}: it is marked on the floor and over a head, and said (${r.said.map((t) => t.replace('\n', ', ')).join(' | ')})`);
      ok(r.off === 0 && r.wide === 0 && r.words > 10, `14 the ${what}: and every word of it fits the screen (${r.off} frames off, ${r.wide} of ${r.words} too wide)`);
      /* the owner, 2026-12-28, on whether the callout should tell you what he wants: "Work it out" */
      if (kind === 'stop') ok(r.tell.join() === (r.wants === 'shot' ? 'tall' : 'low') && !r.early.length, `14 the ${what}: what he wants is in how he carries the ball (${r.tell.join(', ')} for the ${r.wants}), and nothing says it before you go (${r.early[0] || 'nothing'})`);
      /* and on the passing lane, asked for a closer camera still behind the ball: "yes" */
      if (kind === 'steal') {
        const T = r.lane.tall, lo = (k) => Math.min(...T[k]), flips = Object.values(T).reduce((n, t) => n + t.filter((q, i) => i > 1 && q !== t[i - 1] && q === t[i - 2]).length, 0);
        ok(r.lane.n > 3 && !r.lane.out.length && r.lane.front === r.lane.n, `14 the lane: the passer, you, your man and the glass are in the picture in every frame of it, from behind the ball (${r.lane.n} frames, ${r.lane.out[0] || 'nobody out'}, behind him${w < 760 ? ', his back to us,' : ''} in ${r.lane.front})`);
        ok(w < 760 ? lo('off0') > 190 && lo('def0') > 88 && lo('off1') > 88 : lo('off0') > 250 && lo('def0') > 170 && lo('off1') > 170, `14 the lane: and close enough to read (the passer ${lo('off0').toFixed(0)} CSS pixels tall, you ${lo('def0').toFixed(0)}, your man ${lo('off1').toFixed(0)})`);
        ok(!flips, `14 the lane: nobody flickers between two sizes (${flips})`);
      }
      if (kind === 'stop') ok(r.ev.includes(way) && r.ev.includes('pset'), `14 the ${what}: the keys take you round it (${r.ev.filter((k) => ['over', 'under', 'switch', 'reject'].includes(k)).join(', ')})`);
      ok(!o.boom.length, `14 the ${what}: no page errors (${o.boom.join(' | ') || 'none'})`);
      await o.ctx.close();
    }
    /* YOU ON DEFENSE (Phase 3): the stop, the passing lane and the chase are
       possessions too. The card asks Play it or Skip, the buttons are the
       defense's, the sim's decent defender plays it on the real controls,
       and what the engine is told is the possession's own answer. */
    for (const m of ['stop', 'steal', 'block']) {
      await deal(page, 'buzzer', m);
      await toChoice(page);
      const ask = await page.evaluate(() => ({ btn: [...document.querySelectorAll('#scov .sc-ch button')].map((x) => x.textContent), how: (document.querySelector('#scov .ps-how') || {}).textContent || '' }));
      await page.evaluate(() => document.querySelector('#scov .sc-ch button').click());
      await waitPlay(page);
      const at = await page.evaluate(() => { const l = window.RTF_POSS_UI.live(), s = l.st; return { side: s.side, kind: s.kind, btn: [...document.querySelectorAll('.ps .ps-b')].filter((b) => b.offsetParent).map((b) => b.textContent.replace(/(Q|R|Shift|J|Space)$/, '')), on: [...document.querySelectorAll('.ps .ps-b')].filter((b) => b.offsetParent).every((b) => { const r = b.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth; }), drawn: +document.querySelector('.ps').getAttribute('data-drawn') }; });
      const want = m === 'block' ? ['Sprint', 'Block'] : m === 'stop' ? ['Double', 'Sprint', 'Steal', 'Contest'] : ['Sprint', 'Steal', 'Contest'];
      ok(/^Play it/.test(ask.btn[0] || '') && /^Skip/.test(ask.btn[1] || '') && !/shoot/i.test(ask.how) && ask.how.length > 10, `14 ${m}: the card asks Play it or Skip, and says what you will do (${ask.how})`);
      ok(at.side === 'def' && at.kind === m && want.every((x) => at.btn.includes(x)) && at.btn.length === want.length && !at.btn.includes('Shoot') && !at.btn.includes('Pass') && at.on && at.drawn === 10, `14 ${m}: you are on defense, with ${at.btn.join(', ')} on the screen and all ten men drawn`);
      const r = await page.evaluate(() => new Promise((done) => {
        const PU = window.RTF_POSS_UI, P = window.RTF_POSSESSION, bot = P.dbots.decent(), t0 = performance.now();
        const key = (k, on) => window.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { key: k, bubbles: true, cancelable: true }));
        const iv = setInterval(() => {
          const l = PU.live();
          if (!l) { clearInterval(iv); return done({ gone: true }); }
          if (l.phase() === 'end') { clearInterval(iv); ['a', 'd', 'w', 's', 'Shift'].forEach((k) => key(k, false)); return done({ ms: performance.now() - t0, sim: l.st.tick * P.DT, ans: l.answer(), end: l.st.end, res: l.result(), text: (document.querySelector('.ps .ps-end p') || {}).textContent || '', call: (document.querySelector('.ps .ps-end .eye') || {}).textContent || '', moved: Math.hypot(l.st.def[0].x - l.st.hist[0].x, l.st.def[0].y - l.st.hist[0].y) }); }
          if (l.phase() !== 'play') return;
          const w = bot(l.st), y0 = l.view().yaw, q = w.stick || [0, 0], s = [q[0] * Math.cos(y0) - q[1] * Math.sin(y0), q[1] * Math.cos(y0) + q[0] * Math.sin(y0)];
          key('d', s[0] > 0.35); key('a', s[0] < -0.35); key('w', s[1] > 0.35); key('s', s[1] < -0.35); key('Shift', !!w.sprint);
          if (w.contest) { key(' ', true); key(' ', false); }
          if (w.steal) { key('j', true); key('j', false); }
        }, 16);
      }));
      const rec = await page.evaluate(() => window.__rec);
      ok(r && r.ans && r.end && rec.length === 1 && rec[0][0] === r.ans.i && JSON.stringify(rec[0][1]) === JSON.stringify(r.ans.extra), `14 ${m}: it ends by itself, and the engine is told the possession's answer (${JSON.stringify(rec[0])})`);
      /* the game's seconds, not the machine's: a starved page stretches a
         possession's wall time without making it any longer to play */
      ok(r && r.text.length > 8 && r.call.length > 2 && r.sim < 16, `14 ${m}: the court says how it went (${r && r.call}: ${r && r.text}) in ${r && r.sim.toFixed(1)}s of play (${r && (r.ms / 1000).toFixed(1)}s on this machine)`);
      ok(r && r.ans && (m === 'steal' ? (r.end.kind === 'jump' && r.ans.i === 0) : m === 'block' ? r.ans.i === 0 : r.end.kind === 'dshot'), `14 ${m}: the keys play it (Space ${m === 'block' ? 'blocks' : 'contests'}, J steals, Shift sprints): ${r && r.end && r.end.kind}, answer ${r && r.ans && r.ans.i}`);
      await page.evaluate(() => document.querySelector('#scov .ct-go, .ps .ps-cont').click());
      await page.keyboard.press('Escape');
      await page.evaluate(() => { const ov = document.querySelector('#scov'); if (ov && !ov.hidden && document.querySelector('#scov .sc-skip')) document.querySelector('#scov .sc-skip').click(); });
      await page.waitForTimeout(100);
    }
    /* a bare click on the big button, the way the walkers press, never hangs a defensive possession: it ends by itself */
    await deal(page, 'buzzer', 'stop');
    await toChoice(page);
    await page.evaluate(() => document.querySelector('#scov .sc-ch button').click());
    await waitPlay(page);
    await page.evaluate(() => document.querySelector('#scov .ct-go').click());
    await page.waitForSelector('.ps .ps-end:not([hidden])', { timeout: 20000 });
    const wk = await page.evaluate(() => { const l = window.RTF_POSS_UI.live(); return { end: l.st.end && l.st.end.kind, jumped: l.st.events.some((e) => e.kind === 'jump') }; });
    ok(wk.end && wk.jumped, `14 stop: a bare click on Contest is a jump, and the possession ends without another press (${wk.end})`);
    await page.evaluate(() => document.querySelector('#scov .ct-go, .ps .ps-cont').click());
    await page.keyboard.press('Escape');

    /* free throws still play as one press */
    for (const m of ['ft']) {
      await deal(page, 'buzzer', m);
      await toChoice(page);
      const opt = await page.evaluate(() => ({ ask: !!document.querySelector('#scov .ps-ask'), first: (document.querySelector('#scov .sc-ch button') || {}).textContent || '' }));
      /* PRESSED ON THE GAME'S STATE, NOT ON TIME. Polled from node every
         100ms, a loaded machine let the moment's own window close between two
         looks. Polled on animation frames it still lost, and a trace under
         load showed why: a one-press moment's whole window (the steal's, when
         it was one: the glances, the throw, "Too late" 1.1s on) opened and
         closed in the node round trip between pressing the choice and
         starting to look, so it answered itself unpressed ("0 press"). Now the looker is in place BEFORE the choice
         is pressed, in the same turn, and a MutationObserver presses in the
         turn the court arms its button and shows it ([data-armed]), before
         any of the moment's timers can fire. The same click on the same
         button. It looks again until the answer is filed: two free throws are
         two presses. */
      const pressOn = (first) => page.evaluate((first) => new Promise((done) => {
        let over = false, mo = null;
        const end = (n) => { if (over) return; over = true; if (mo) mo.disconnect(); clearTimeout(cap); done(n); };
        const look = () => { if (over) return; if (window.__rec.length >= 1) return end(0); const g = document.querySelector('#scov .ct-ctl[data-armed] .ct-go'); if (g && g.offsetParent) { g.click(); end(1); } };
        const cap = setTimeout(() => end(0), 20000);
        mo = new MutationObserver(look);
        mo.observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['hidden', 'class', 'style', 'data-armed'] });
        if (first) document.querySelector('#scov .sc-ch button').click();
        look();
      }), first);
      let pressed = await pressOn(true);
      for (let k = 0; k < 30 && !(await page.evaluate(() => window.__rec.length >= 1)); k++) {
        pressed += await pressOn(false);
        await page.waitForTimeout(50);
      }
      const r = await page.evaluate(() => ({ rec: window.__rec, ps: !!document.querySelector('.ps') }));
      ok(!opt.ask && /Play it straight/.test(opt.first) && pressed >= 1 && r.rec.length === 1 && r.rec[0][1] && Number.isFinite(r.rec[0][1].touch) && !r.ps, `14 ${m}: still the card's own answers and one press on the court (${pressed} press, ${JSON.stringify(r.rec[0])})`);
      await page.keyboard.press('Escape');
      await page.evaluate(() => { const l = window.RTF_SCENES; const ov = document.querySelector('#scov'); if (ov && !ov.hidden) document.querySelector('#scov .sc-skip').click(); });
      await page.waitForTimeout(100);
    }
    ok(!boom.length, `14 no page errors (${boom.join(' | ') || 'none'})`);
    await ctx.close();

    /* the practice addresses: nothing links to them, each opens a possession
       you can play, and none of them writes a save */
    const times = [];
    for (const kind of ['buzzer', 'post', 'poster', 'clutch']) {
      const o = await open(w, h, { dpr, hash: '#play=' + kind });
      await o.page.waitForSelector('.ps[data-kind="' + kind + '"]', { timeout: 30000 });
      const before = await o.page.evaluate(() => ({ save: localStorage.getItem(window.RTF_CAREER_UI.KEY), hash: location.hash }));
      await waitPlay(o.page);
      const c0 = await live(o.page); await ticksOn(o.page, 24); const c2 = await live(o.page);
      const r = await botPlay(o.page);
      times.push(r.ms);
      await o.page.waitForTimeout(50);
      await o.page.evaluate(() => document.querySelector('.ps .ct-go').click());
      await o.page.waitForTimeout(100);
      const after = await o.page.evaluate(() => ({ save: localStorage.getItem(window.RTF_CAREER_UI.KEY), gone: !document.querySelector('#ps-practice'), scroll: document.documentElement.style.overflow }));
      ok(c2.clock < c0.clock - 0.2 && r.ans && r.end, `14 /hoops/#play=${kind} opens a possession that plays, and a bot plays it to the end through the page (${r.end && r.end.kind}, ${Math.round(r.ms)}ms)`);
      ok(before.hash === '' && before.save === after.save && after.gone && after.scroll === '', `14 #play=${kind} takes its address off, writes no save and closes clean`);
      ok(!o.boom.length, `14 #play=${kind}: no page errors (${o.boom.join(' | ') || 'none'})`);
      await o.ctx.close();
    }
    console.log(`  a bot through the page: ${times.map((t) => (t / 1000).toFixed(1) + 's').join(', ')}`);

    /* A GREEN RELEASE PAYS OFF (2026-12-22): the word comes up off the
       shooter, and a green that goes down throws sparks off the rim and turns
       it gold for three frames. A release short of the green never does. */
    {
      const o = await open(w, h, { dpr, hash: '#play=buzzer&pos=SG', init: steady });
      await o.page.waitForSelector('.ps', { timeout: 30000 });
      await waitPlay(o.page);
      const rel = await greenShot(o.page);
      await o.page.waitForTimeout(30);
      const at = await o.page.evaluate(() => { const l = window.RTF_POSS_UI.live(), f = l.fx(), b = document.querySelector('.ps .ps-fbk').getBoundingClientRect(); const k = l.look(), D = l.layout().dpr; return { f, glass: b.right > k.rim[0] / D + 3 && b.left < k.rim[2] / D - 3 && b.bottom > k.rim[1] / D + 3 && b.top < k.rim[3] / D - 3, box: { cx: b.left + b.width / 2, bottom: b.bottom, shown: !document.querySelector('.ps .ps-fbk').hidden } }; });
      ok(!at.glass, `14 and it stays off the glass, where the ball is going (${at.glass})`);
      const g = await fxEnd(o.page);
      ok(g.end && g.end.kind === 'shot' && g.end.rel >= 1 && g.green, `14 a release in the gold core is a green (${JSON.stringify(rel)}, touch ${g.end && g.end.rel})`);
      ok(at.box.shown && at.f.rise && /^Green/.test(at.f.word) && at.f.me && Math.abs(at.box.cx - at.f.wordAt.x) < 2 && Math.abs(at.f.wordAt.x - at.f.me.x) < 80 && at.f.wordAt.y <= at.f.me.y + 1, `14 the word comes up off the shooter, not out of a box ("${at.f.word}" at ${Math.round(at.box.cx)},${at.f.wordAt && at.f.wordAt.y} over a man at ${at.f.me && Math.round(at.f.me.x)},${at.f.me && Math.round(at.f.me.y)}; its rise is CSS, so the anchor is read, not the moving box)`);
      ok(!g.made || (g.spawned > 0 && g.flashed === 3), `14 a green that goes down throws sparks off the rim and turns it gold for three frames (${g.made ? 'made' : 'missed'}, ${g.spawned} sparks, ${g.flashed} gold frames)`);
      ok(g.made ? true : g.spawned === 0 && /^Green/.test(g.word), `14 a green that rims out still says Green and throws nothing (${g.made ? 'made' : g.spawned + ' sparks, ' + g.word})`);
      await o.ctx.close();
      /* A MAKE IS SHOWN AGAIN, once, close, and a press skips it. The engine's
         answer is set here (a make), because the claim is about the picture. */
      for (const skip of [false, true]) {
        const q = await open(w, h, { dpr, hash: '#play=buzzer&pos=SG', init: steady });
        await q.page.evaluate(() => { const C = window.RTF_CAREER, ch = C.choose; C.choose = function(){ return Object.assign({}, ch.apply(C, arguments), { made: true, won: true, text: 'It goes.' }); }; });
        await q.page.waitForSelector('.ps', { timeout: 30000 });
        await waitPlay(q.page);
        await greenShot(q.page);
        const rp = await q.page.evaluate((skip) => new Promise((done) => {
          const vis = () => { const e = document.querySelector('.ps .ps-rep'); return e ? getComputedStyle(e).visibility : 'none'; };
          const t0 = performance.now(), seen = { rep: 0, z: 0, live: 0, marks: 0, order: [] };
          const see = () => { const l = window.RTF_POSS_UI.live(), p = l.phase(); if (seen.order[seen.order.length - 1] !== p) seen.order.push(p);
            if (p === 'result' && l.view) seen.live = Math.max(seen.live, l.view().z);
            if (p === 'replay') { seen.rep++; seen.word = vis(); const k = l.look(); if (k) seen.yaw = Math.max(seen.yaw || 0, Math.abs(k.yaw)); if (skip && seen.rep === 40) document.querySelector('.ps').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerId: 9 })); }
            if (p === 'end' || performance.now() - t0 > 40000) { seen.gone = vis(); seen.end = !document.querySelector('.ps .ps-end').hidden; return done(seen); } requestAnimationFrame(see); };
          requestAnimationFrame(see); }), skip);
        ok(rp.rep > 0 && rp.word === 'visible' && rp.gone === 'hidden' && rp.end && rp.order.filter((x) => x === 'replay').length === 1 && (!skip || rp.rep < 60), `14 a make is shown again once${skip ? ', and a press skips it' : ''}, then the end card (${rp.order.join(', ')}; ${rp.rep} frames)`);
        ok(rp.yaw > 0.8, `14 and it is shown from the side, the broadcast's angle, not from behind him again (${(rp.yaw * 57.3).toFixed(0)} degrees round)`);
        ok(!q.boom.length, `14 the replay: no page errors (${q.boom.join(' | ') || 'none'})`);
        await q.ctx.close();
      }
      {
        /* the bug says the club, and one clock: the bar, the glass and the sim agree */
        const q = await open(w, h, { dpr, hash: '#play=buzzer&pos=SG' });
        await q.page.waitForSelector('.ps', { timeout: 30000 }); await waitPlay(q.page); await ticksOn(q.page, 20);
        const bug = await q.page.evaluate(() => { const l = window.RTF_POSS_UI.live(), b = document.querySelector('.ps .ps-bug'), r = b.getBoundingClientRect(), c = [...b.children].map((x) => x.getBoundingClientRect()); return { clk: +(b.querySelector('.ps-clk b') || {}).textContent, sim: l.st.clock, tm: b.querySelector('.tm').textContent, op: b.querySelector('.op').textContent, on: r.left >= 0 && r.right <= innerWidth && r.top >= 0, cut: c.some((x) => x.height > r.height + 1 || x.right > r.right + 1), has: (b.querySelector('.has') || {}).className || '' }; });
        ok(Math.abs(bug.clk - bug.sim) < 0.2 && bug.tm && bug.op && bug.on && !bug.cut && /tm/.test(bug.has), `14 the bug: both clubs, the arrow on the side with the ball, and the sim's own clock (${bug.tm} ${bug.op} ${bug.clk} against ${bug.sim.toFixed(2)})`);
        await q.ctx.close();
      }
      const o2 = await open(w, h, { dpr, hash: '#play=buzzer&pos=SG' });
      await o2.page.waitForSelector('.ps', { timeout: 30000 });
      await waitPlay(o2.page);
      await o2.page.evaluate(() => document.querySelector('.ps .ct-go').click());
      const e2 = await fxEnd(o2.page);
      ok(e2.end && e2.end.kind === 'shot' && !e2.green && e2.spawned === 0 && e2.flashed === 0 && !/^Green/.test(e2.word), `14 a release short of the green throws no sparks and no gold, made or not (${e2.made ? 'made' : 'missed'}, "${e2.word}", ${e2.spawned} sparks)`);
      await o2.ctx.close();
    }
    /* THE POSSESSION FILLS THE SCREEN (the arena, 2026-12-22). The floor sat in
       a black frame: on a phone a dead band between the floor and the
       controls, on a desk the court a box in the middle with the dark down
       both sides. Now the arena is painted around it (the scorer's table,
       the benches, the lit stands) and falls to navy, never to the frame's
       black. Read off the canvas the player sees, between the bar and the
       controls: no row and no column of it is more than half #05070d (within
       10 a channel, which takes in the old stands' noise). And it is painted
       once for the size: a possession played on costs no second paint. */
    {
      const o = await open(w, h, { dpr, hash: '#play=buzzer' });
      await o.page.waitForSelector('.ps', { timeout: 30000 });
      await waitPlay(o.page);
      await ticksOn(o.page, 30);
      const dk = await o.page.evaluate(() => {
        const cv = document.querySelector('.ps canvas.ps-cv'), L = window.RTF_POSS_UI.live().layout();
        const top = Math.ceil(document.querySelector('.ps .ps-hud').getBoundingClientRect().bottom * L.dpr / L.cell), bot = Math.floor(document.querySelector('.ps .ps-pad').getBoundingClientRect().top * L.dpr / L.cell);
        const W = cv.width, H = bot - top, d = cv.getContext('2d').getImageData(0, top, W, H).data;
        const rows = new Uint32Array(H), cols = new Uint32Array(W);
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = (y * W + x) * 4; if (Math.abs(d[i] - 5) <= 10 && Math.abs(d[i + 1] - 7) <= 10 && Math.abs(d[i + 2] - 13) <= 10) { rows[y]++; cols[x]++; } }
        let wr = 0, wc = 0, nr = 0, nc = 0;
        for (let y = 0; y < H; y++) { const f = rows[y] / W; if (f > wr) wr = f; if (f > 0.5) nr++; }
        for (let x = 0; x < W; x++) { const f = cols[x] / H; if (f > wc) wc = f; if (f > 0.5) nc++; }
        return { H, W, wr, wc, nr, nc };
      });
      ok(dk.H > 40 && dk.nr === 0 && dk.nc === 0, `14 the arena fills the screen: between the bar and the controls no row or column is the frame's black (worst row ${(dk.wr * 100).toFixed(0)}%, worst column ${(dk.wc * 100).toFixed(0)}%, ${dk.nr} rows and ${dk.nc} columns over half, of ${dk.H}x${dk.W})`);
      await ticksOn(o.page, 60);
      const pt0 = await o.page.evaluate(() => { const l = window.RTF_POSS_UI.live(); return { n: l.texPaints(), ready: l.texReady() }; });
      /* and for any club: a black one (its trim and its seats) still falls to navy */
      const clubs = await o.page.evaluate(() => {
        /* the same picture, the camera where a possession has it, for each club's building */
        const W3 = window.RTF_3P, L = window.RTF_POSS_UI.live().layout();
        const top = Math.ceil(document.querySelector('.ps .ps-hud').getBoundingClientRect().bottom * L.dpr / L.cell), bot = Math.floor(document.querySelector('.ps .ps-pad').getBoundingClientRect().top * L.dpr / L.cell);
        return [['#000000', '#FFFFFF', '#000000', '#C8102E'], ['#000000', '#C4CED4', '#5A2D81', '#000000'], ['#C8102E', '#000000', '#C8102E', '#002B5C'], ['#002B5C', '#F9A01B', '#007A33', '#FDB927']].map((k) => {
          const S = W3.make(null, { c1: k[0], c2: k[1], mine: k[2], theirs: k[3] }); S.size(L.dw / L.dpr, L.dh / L.dpr, L.dpr, L.cell); S.tex().step(1e9);
          S.begin(W3.behind(0, 28, { w: L.w, man: L.man, feet: L.feet }), { t: 0 });
          const H = bot - top, W = S.w, d = new Uint8Array(S.buf().buffer, top * W * 4, H * W * 4);
          const rows = new Uint32Array(H), cols = new Uint32Array(W);
          for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = (y * W + x) * 4; if (Math.abs(d[i] - 5) <= 10 && Math.abs(d[i + 1] - 7) <= 10 && Math.abs(d[i + 2] - 13) <= 10) { rows[y]++; cols[x]++; } }
          let nr = 0, nc = 0; for (let y = 0; y < H; y++) if (rows[y] > W / 2) nr++; for (let x = 0; x < W; x++) if (cols[x] > H / 2) nc++;
          return k[0] + ':' + nr + '/' + nc;
        });
      });
      ok(clubs.length === 4 && clubs.every((c) => /:0\/0$/.test(c)), `14 for a black club, a red one and a navy one, the arena never falls to the frame's black (${clubs.join(', ')} rows/columns)`);
      ok(pt0.n === 1 && pt0.ready, `14 the building is painted once, not again as the camera moves (${pt0.n} paints)`);
      await o.ctx.close();
    }

    /* THE PLAY NEVER STOPS TO PAINT A MAN (2026-12-23). A man whose frame the
       workers had not handed back was painted on the main thread in the middle
       of the play, up to thirty times in one possession, 45ms each on a slow
       phone, and the whole floor was painted on the press. Now both are ready
       before they are needed: the floor while the card is read, the men by
       the workers, and a man holds the frame he is in for a beat, never
       long enough to read as frozen. A defensive card is the one that was
       never warmed at all. */
    for (const kind of ['buzzer', 'stop']) {
      const o = await open(w, h, { dpr });
      await deal(o.page, kind);
      await toChoice(o.page);
      const warm = await o.page.waitForFunction(() => window.RTF_POSS_UI.texWarm() === 1, null, { timeout: 20000 }).then(() => o.page.evaluate(() => window.RTF_POSS_UI.texWarm()), () => 0);
      ok(warm === 1, `14 ${kind}: the building is painted while the card is read, before Play it is pressed (${warm})`);
      await o.page.click('#scov .ps-go');
      await waitPlay(o.page);
      const r = await o.page.evaluate(() => new Promise((done) => {
        /* the court's men are painted as they are first seen (courtman.js), a
           millisecond each, so what is held is that the rig in baller.js
           traces nobody, here or in a worker, that a frame never paints more
           than a few, and that no man is left out of the picture for it */
        const BL = window.RTF_BALLER, paint = BL.paint, pa = BL.paintAsync, CM = window.RTF_COURTMAN; let n = 0, drew = 0, most = 0, was = CM.paints(), less = 0, under = 0, sizes = 0, flip = 0, had = window.RTF_3P.cached(); const tall = {};
        const hold = document.createElement('div'); hold.innerHTML = BL.live(BL.lookFor('under'), { c1: '#00471B', c2: '#EEE1C6', num: 7, scale: 1 }); document.body.appendChild(hold); const fig = document.querySelectorAll('canvas.rtf-live').length;
        const CP = CanvasRenderingContext2D.prototype, di = CP.drawImage; CP.drawImage = function(){ const q = window.RTF_POSS_UI.live(); if (q && q.phase() !== 'end' && this.canvas.classList.contains('rtf-live')) under++; return di.apply(this, arguments); };
        BL.paint = function(){ n++; return paint.apply(this, arguments); }; BL.paintAsync = function(){ n++; return pa.apply(this, arguments); };
        const t0 = performance.now(), look = () => {
          const l = window.RTF_POSS_UI.live(); drew++;
          const c = CM.paints(); if (l && l.phase() === 'play') most = Math.max(most, c - was); was = c;
          /* the size each man was painted at: one that goes there and straight back is a flicker */
          if (l && l.look && l.phase() === 'play') for (const [k, m] of Object.entries(l.look().men)) if (m) { const q = tall[k] || (tall[k] = []); q.push(m[7]); const z = q.length; if (z > 2 && q[z - 1] !== q[z - 2]) { sizes++; if (q[z - 1] === q[z - 3]) flip++; } }
          if (l && l.look && l.phase() === 'play' && Object.values(l.look().men).filter(Boolean).length < 9 && l.look().men[l.look().me] == null) less++;
          if (l && l.phase() !== 'end' && performance.now() - t0 < 40000) return requestAnimationFrame(look);
          BL.paint = paint; BL.paintAsync = pa; CP.drawImage = di; hold.remove(); done({ n, drew, sizes, flip, fresh: window.RTF_3P.cached() - had, most, less, under, fig, end: !!l && l.phase() === 'end' });
        };
        requestAnimationFrame(look);
      }));
      ok(r.end && r.n === 0, `14 ${kind}: the rig traces no man while the play is live, on the page or in a worker (${r.n} in ${r.drew} frames)`);
      /* at most: one for you, one for everybody else, one ahead of time (it was
         ten, which with the floor to draw was a long task on a slow phone). The
         worker (court3p.js) paints everybody but you, so the page can go a whole
         play with none: that sprites are being painted at all is read off how
         many more there are than when it started */
      ok(r.fresh > 20 && r.most <= 3 && r.less === 0, `14 ${kind}: a frame of play paints three new sprites at most on the page, the worker paints the rest, and nobody drops out of it (${r.most} at most, ${r.fresh} new in all, ${r.less} frames without you)`);
      ok(r.sizes > 0 && r.flip <= Math.max(3, r.sizes * 0.05), `14 ${kind}: a man waiting on his next frame never flickers between two sizes (${r.flip} of ${r.sizes} changes went straight back)`);
      ok(r.under === 0 && r.fig > 0, `14 ${kind}: the figures on the page underneath rest while it is played (${r.under} drawn, ${r.fig} on the page)`);
      if (kind === 'buzzer') {
        const same = await o.page.evaluate(() => {
          const W3 = window.RTF_3P, k = (c2) => ({ c1: '#00471B', c2, mine: '#00471B', theirs: '#C8102E' }), a = W3.tex(k('#EEE1C6')); a.step(1e9);
          const b = W3.tex(k('#eee1c6')); let n = 0; while (!b.step(0)) n++;
          let d = a === b ? 1e9 : 0; const cmp = (x, y) => { if (x.length !== y.length) d++; for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) d++; };
          a.floor.forEach((f, i) => cmp(f, b.floor[i])); a.crowd.forEach((f, i) => cmp(f, b.crowd[i])); cmp(a.board, b.board); return { d, n };
        });
        ok(same.d === 0 && same.n > 100, `14 a building painted a row at a time is the same one, pixel for pixel (${same.d} off, ${same.n} slices)`);
      }
      ok(!o.boom.length, `14 ${kind}: no page errors (${o.boom.join(' | ') || 'none'})`);
      await o.ctx.close();
    }

    /* A MAN FACES WHERE HE RUNS, AND A DEFENDER THE BALL (2026-12-23, and from
       behind since 2026-12-24). There are eight sides of a man now, not three,
       and which one is seen depends on where the camera is, so each run is
       held to the side a camera behind him has to see: up the floor his back,
       across it his side, the way he is going, back down it his front. The sim
       is held on a straight run, so nothing gets in the way. */
    {
      const o = await open(w, h, { dpr, hash: '#play=buzzer&pos=SG' });
      await o.page.waitForSelector('.ps', { timeout: 30000 }); await waitPlay(o.page);
      const face = await o.page.evaluate(async () => {
        const l = window.RTF_POSS_UI.live(), s = l.st, P = window.RTF_POSSESSION, step = P.step, out = {}, W3 = window.RTF_3P;
        P.step = () => {}; s.off[0].x = 0; s.off[0].y = 26;
        const go = async (vx, vy) => { const want = () => { const q = l.look(); return W3.side8({ x: q.x, y: q.y }, 0, 26, Math.atan2(vx, -vy)); }; s.off[0].vx = vx; s.off[0].vy = vy; let v = null; for (const t0 = performance.now(); performance.now() - t0 < 15000;) { await new Promise((r) => requestAnimationFrame(r)); v = l.look().men.off0; if (v && performance.now() - t0 > 700 && v[5] === want()) break; } return v ? [v[5], want()] : [-1, 0]; };
        out.up = await go(0, -12); out.right = await go(12, 0); out.left = await go(-12, 0); out.down = await go(0, 12);
        s.off[0].vx = s.off[0].vy = 0; s.def.forEach((d) => { d.vx = d.vy = 0; }); for (const t0 = performance.now(); performance.now() - t0 < 500;) await new Promise((r) => requestAnimationFrame(r));
        /* a defender's chest is to the ball: the side we see of him is the one a camera there sees of a man looking at you */
        const k = l.look(), cam = { x: k.x, y: k.y }; out.def = s.def.map((d, i) => { const m = k.men['def' + i]; if (!m) return 1; const want = W3.side8(cam, d.x, d.y, Math.atan2(s.off[0].x - d.x, d.y - s.off[0].y)), q = Math.abs(((m[5] - want + 12) % 8) - 4); return q <= 1 ? 1 : 0; });
        P.step = step; return out;
      });
      /* the camera may stand a step round you now, so each run is held to the side
         that camera has to see, exactly, and to being a back, a side or a front */
      ok([['up', [7, 0, 1]], ['right', [1, 2, 3]], ['left', [5, 6, 7]], ['down', [3, 4, 5]]].every(([k, s]) => face[k][0] === face[k][1] && s.includes(face[k][0])) && new Set(['up', 'right', 'left', 'down'].map((k) => face[k][0])).size === 4, `14 you are drawn facing where you run: your back up the floor, your side across it, your front back down it (${JSON.stringify(face)})`);
      ok(face.def.every((x) => x === 1), `14 every defender faces the ball (${face.def.join('')})`);
      await o.ctx.close();
    }

    /* THE STICK IS THE SCREEN'S (2026-12-24): up is up the picture, at the rim,
       wherever on the floor you are, and right is right. Read off the picture:
       where the man went on it, and that up from a wing closes on the basket. */
    {
      const o = await open(w, h, { dpr, hash: '#play=buzzer&pos=SG' });
      await o.page.waitForSelector('.ps', { timeout: 30000 }); await waitPlay(o.page);
      const r = await o.page.evaluate(() => { const l = window.RTF_POSS_UI.live(), W3 = window.RTF_3P, L = l.layout(), out = [], s = l.st, step = window.RTF_POSSESSION.step; window.RTF_POSSESSION.step = () => {};
        return new Promise((done) => { const spots = [[0, 28], [-20, 20], [20, 20], [-21, 7], [21, 7]]; const next = (i) => { if (i >= spots.length) { window.RTF_POSSESSION.step = step; return done(out); } s.off[0].x = spots[i][0]; s.off[0].y = spots[i][1]; s.off[0].vx = s.off[0].vy = 0; const t0 = performance.now(); const f = () => { if (performance.now() - t0 < 1600) return requestAnimationFrame(f); const c = W3.behind(spots[i][0], spots[i][1], { w: L.w, man: L.man, feet: L.feet, yaw: l.view().yaw }), at = (x, y) => W3.project(c, x, y, 0), p = spots[i], up = l.stick([0, 1]), ri = l.stick([1, 0]), a = at(p[0], p[1]), b = at(p[0] + up[0] * 2, p[1] - up[1] * 2), q = at(p[0] + ri[0] * 2, p[1] - ri[1] * 2), d = (x, y) => Math.hypot(x, y - 5.25); out.push({ spot: p, up: b.y < a.y && b.d > a.d + 1.7, right: q.x > a.x && Math.abs(q.d - a.d) < 0.4, closer: d(p[0], p[1]) - d(p[0] + up[0] * 2, p[1] - up[1] * 2), yaw: +l.view().yaw.toFixed(2) }); next(i + 1); }; requestAnimationFrame(f); }; next(0); }); });
      ok(r.length === 5 && r.every((x) => x.up && x.right && x.closer > 1), `14 up on the stick is up the screen and at the rim, right is right, from anywhere (${r.map((x) => x.spot.join(',') + ' closes ' + x.closer.toFixed(1)).join('; ')} feet of 2)`);
      await o.ctx.close();
    }

    /* PRESSED BEFORE THE WARM-UP WAS THROUGH (2026-12-23): with no idle time to
       warm in, the floor was painted whole on the press, up to half a second
       of frozen page on a slow phone, and the ball was traced as it first
       turned. Both come a piece a frame behind the call, before the clock. */
    {
      const o = await open(w, h, { dpr, init: () => { window.requestIdleCallback = undefined; } });
      await deal(o.page, 'buzzer'); await toChoice(o.page);
      await o.page.click('#scov .ps-go');
      await waitPlay(o.page); await ticksOn(o.page, 60);
      const c = await o.page.evaluate(() => { const l = window.RTF_POSS_UI.live(); return { n: l.texSlices(), paints: l.texPaints(), ready: l.texReady() }; });
      ok(c.n >= 2 && c.paints === 1, `14 pressed early, the building is painted a few rows a frame before the clock starts, never in one go (${c.n} frames, ${c.paints} painted)`);
      ok(c.ready, `14 and the clock waits for it (${c.ready})`);
      await o.ctx.close();
    }

    /* THE DOORS FOR ANOTHER PAGE THAT PLAYS ON THIS FLOOR (2026-12-24).
       frame() is the one that matters: a camera this close loses a corner man
       off the side, and a game that asks who is open cannot. Everybody named is
       on the screen, head to foot, with whoever has the ball, you and the whole
       glass, clear of the bar and the controls, for as long as it is asked for;
       and let go, it is behind you again. The plainest spacing there is, both
       corners and both wings, from the top and from a wing. */
    {
      const o = await open(w, h, { dpr }); await deal(o.page, 'buzzer');
      const r = await o.page.evaluate(async () => {
        const PU = window.RTF_POSS_UI, P = window.RTF_POSSESSION, L0 = PU.practiceLife(); L0.pos = 'SG';
        const card = PU.practiceCard(L0, 'buzzer'), po = PU.optsFor(L0, card, null), host = document.createElement('div'); host.style.cssText = 'position:fixed;inset:0;z-index:300'; document.body.appendChild(host);
        let ended = 0, done = 0; const step = P.step, out = { fits: [], plain: 0 };
        const l = PU.play(host, Object.assign(po, { word: 'DOWN 2', hide: ['shoot'], boards: 'SOME OTHER GAME', panel: false, smart: false, ended: () => { ended++; }, done: () => { done++; } }));
        const fr = () => new Promise((q) => requestAnimationFrame(q)), wait = async (ms) => { for (const t = performance.now(); performance.now() - t < ms;) await fr(); };
        out.word = host.querySelector('.ps-bug .cx').textContent; const vis = (q) => { const e = host.querySelector(q); return !!(e && e.offsetParent !== null && getComputedStyle(e).display !== 'none'); };
        out.shoot = vis('.ps-shoot'); out.pass = vis('.ps-pass');
        while (l.phase() !== 'play') await fr();
        P.step = () => {}; const top = host.querySelector('.ps-hud').getBoundingClientRect().bottom, pad = host.querySelector('.ps-pad').getBoundingClientRect().top;
        window.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true })); await fr(); out.key = l.hold().on; window.dispatchEvent(new KeyboardEvent('keyup', { key: ' ', bubbles: true }));
        const put = (sp) => sp.forEach(([x, y], i) => { const m = l.st.off[i], g = l.st.def[i]; m.x = x; m.y = y; m.vx = m.vy = 0; g.x = x * 0.8; g.y = y * 0.8 + 1; g.vx = g.vy = 0; });
        const D = l.layout(), off = () => { const k = l.look(), t = top * D.dpr - 2, b = pad * D.dpr + 2, bad = []; [0, 1, 2, 3, 4].forEach((i) => { const m = k.men['off' + i]; if (!m || m[0] < 0 || m[2] > D.dw || m[1] < t || m[3] > b) bad.push('off' + i); }); if (k.rim[0] < 0 || k.rim[2] > D.dw || k.rim[1] < t || k.rim[3] > b) bad.push('rim'); return bad; };
        for (const sp of [[[0, 28], [-22.5, 4], [22.5, 4], [-20, 21], [20, 21]], [[-18, 24], [23, 3], [-22, 5], [14, 27], [3, 9]]]) {
          put(sp); l.frame(null); await wait(900); out.plain += off().length; l.frame([1, 2, 3, 4]); await wait(1600); const seen = new Set(); for (let i = 0; i < 12; i++) { off().forEach((x) => seen.add(x)); await fr(); } out.fits.push([...seen].join(' ')); out.tall = Math.min(out.tall || 1e9, ...[0, 1, 2, 3, 4].map((i) => (l.look().men['off' + i] || [0, 0, 0, 0, 0])[4]));
        }
        const st = l.still(), cv = host.querySelector('.ps-cv'), a = st.getContext('2d').getImageData(0, 0, st.width, st.height).data; let ink = 0; for (let i = 0; i < a.length; i += 4) if (a[i] + a[i + 1] + a[i + 2] > 60) ink++; out.still = st.width === cv.width && st.style.width === cv.style.width && ink > a.length / 4 * 0.4;
        l.frame(null); await wait(1800); const k = l.look().men.off0; out.back = k && k[4]; out.feet = D.man * D.cell / D.dpr;
        P.step = step; l.st.clock = 0.05; for (const t = performance.now(); !ended && performance.now() - t < 12000;) await fr(); await wait(300);
        out.ended = ended; out.done = done; out.panel = vis('.ps-end'); out.there = !!host.querySelector('.ps-cv'); l.stop(); host.remove(); return out;
      });
      ok(r.fits.length === 2 && r.fits.every((x) => x === '') && r.tall > 40, `14 asked for four teammates, all of them, the ball and the glass are on the screen, clear of the bar and the controls (${r.fits.map((x) => x || 'all in').join('; ')}; the smallest is ${Math.round(r.tall)} CSS pixels)`);
      ok(w > 760 || r.plain > 0, `14 and it is the asking that does it: from behind you some of them are off the side (${r.plain} off)`);
      ok(r.back > r.feet * 0.9, `14 let go, the camera is behind you again (${Math.round(r.back)} CSS pixels tall of ${Math.round(r.feet)})`);
      ok(r.word === 'DOWN 2' && !r.shoot && r.pass && !r.key, `14 the bar says what it is told, and a button that is not a choice is gone with its key (${r.word}, Shoot ${r.shoot}, Pass ${r.pass}, Space ${r.key})`);
      ok(r.still && r.ended === 1 && r.done === 0 && !r.panel && r.there, `14 a page with its own ending gets the picture and no panel (${JSON.stringify({ still: r.still, ended: r.ended, panel: r.panel, there: r.there })})`);
      await o.ctx.close();
    }
    /* THE SMART PASS IS NEVER OUT OF SIGHT. Stopped, with a man on you and a
       shooter alone in the corner, the camera opens up until he is in it, stays
       open, and goes back once he is not the pass. */
    {
      const o = await open(w, h, { dpr, hash: '#play=buzzer&pos=SG' });
      await o.page.waitForSelector('.ps', { timeout: 30000 }); await waitPlay(o.page);
      const r = await o.page.evaluate(async () => {
        const l = window.RTF_POSS_UI.live(), s = l.st, P = window.RTF_POSSESSION, step = P.step, D = l.layout(), fr = () => new Promise((q) => requestAnimationFrame(q)), wait = async (ms) => { for (const t = performance.now(); performance.now() - t < ms;) await fr(); };
        P.step = () => {};
        const put = (m, x, y) => { m.x = x; m.y = y; m.vx = m.vy = 0; };
        const spots = [[-4, 27], [23, 4], [-20, 21], [-22, 5], [-6, 9]]; spots.forEach(([x, y], i) => { put(s.off[i], x, y); put(s.def[i], i === 1 ? 6 : i ? x * 0.93 : -3.6, i === 1 ? 9 : i ? y * 0.95 : 25); });
        const k = P.passTarget(s, [0, 0]); await wait(2200);
        const m = l.look().men['off' + k], open = l.view().open; let flick = 0, was = open; for (let i = 0; i < 40; i++) { await fr(); if (l.view().open !== was) flick++; was = l.view().open; }
        put(s.def[1], 22, 5); await wait(2600); const shut = l.view().open; P.step = step;
        return { k, open, inn: !!m && m[0] >= 0 && m[2] <= D.dw, flick, shut };
      });
      ok(r.k === 1 && r.open === 1 && r.inn && r.flick === 0 && r.shut === 0, `14 a wide open man in the far corner is in the picture when you stop, and it does not hunt (${JSON.stringify(r)})`);
      await o.ctx.close();
    }

    /* YOUR MOVES ARE YOUR POSITION'S (the owner, 2026-11-30): a guard's
       buttons are a guard's and a big's a big's, a tap reaches the sim, and a
       big on a set play starts on the block */
    for (const [kind, pos] of [['buzzer', 'PG'], ['buzzer', 'C'], ['post', 'C'], ['post', 'SG'], ['poster', 'SF'], ['clutch', 'PF']]) {
      const o = await open(w, h, { dpr, hash: '#play=' + kind + '&pos=' + pos });
      await o.page.waitForSelector('.ps[data-kind="' + kind + '"]', { timeout: 30000 });
      const at = await o.page.evaluate(() => { const l = window.RTF_POSS_UI.live(); return { role: l.st.role, x: l.st.off[0].x, y: l.st.off[0].y, set: l.st.set.you, btn: [...document.querySelectorAll('.ps .ps-mv')].map((b) => b.textContent.replace(/(Q|R|Shift)$/, '')), on: [...document.querySelectorAll('.ps .ps-mv')].every((b) => { const r = b.getBoundingClientRect(); return b.offsetParent && r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth; }) }; });
      await waitPlay(o.page);
      const big = pos === 'PF' || pos === 'C';
      const want = big ? ['Drop step', 'Fake'] : ['Cross', 'Step back'], not = big ? 'Cross' : 'Drop step';
      ok(want.every((x) => at.btn.includes(x)) && !at.btn.includes(not) && at.btn.includes('Sprint') && at.on, `14 #play=${kind}&pos=${pos} opens a ${at.role}, with ${at.btn.join(', ')} on the screen and no ${not}`);
      if (big && kind === 'buzzer') ok(Math.hypot(at.x - at.set[0], at.y - at.set[1]) < 0.5 && Math.hypot(at.x + 8, at.y - 9) < 2, `14 a big on a buzzer card starts on the block (${at.x.toFixed(1)}, ${at.y.toFixed(1)})`);
      /* a tapped move reaches the sim: its event appears */
      const id = await o.page.evaluate(() => document.querySelector('.ps .ps-mv0').getAttribute('data-mv'));
      await o.page.evaluate(() => { const b = document.querySelector('.ps .ps-mv0'); b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, pointerId: 3 })); b.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: 3 })); });
      await ticksOn(o.page, 4);
      const ev = await o.page.evaluate(() => { const l = window.RTF_POSS_UI.live(); return l ? { ev: l.st.events.map((e) => e.kind), end: l.st.end && l.st.end.how, cd: getComputedStyle(document.querySelector('.ps .ps-mv0')).getPropertyValue('--cd') } : null; });
      ok(ev && (ev.ev.includes(id) || ev.end === 'charge'), `14 ${pos}: a tap on ${id} reaches the sim (${ev && ev.ev.join(',')})`);
      ok(ev && (+ev.cd > 0 || ev.end), `14 ${pos}: and its button shows it cooling down (${ev && ev.cd})`);
      ok(!o.boom.length, `14 #play=${kind}&pos=${pos}: no page errors (${o.boom.join(' | ') || 'none'})`);
      await o.ctx.close();
    }
    /* the keys: R is the second move */
    {
      const o = await open(w, h, { dpr, hash: '#play=buzzer&pos=SG' });
      await o.page.waitForSelector('.ps', { timeout: 30000 });
      await waitPlay(o.page);
      await o.page.keyboard.press('r');
      await ticksOn(o.page, 4);
      const ev = await o.page.evaluate(() => window.RTF_POSS_UI.live().st.events.map((e) => e.kind));
      ok(ev.includes('stepback'), `14 R is a guard's step back (${ev.join(',')})`);
      await o.ctx.close();
    }
    /* EVERY ACTION, BY THUMB AND BY KEY (the owner's call, 2026-12-24: "better
       gameplay mechanics"). A flick or a tap on the pad, a flick on Pass, the
       Screen button and the stick tapped twice, and the key that is on each.
       What is asked is what the simulation was told. */
    for (const by of ['touch', 'keys']) {
      const o = await open(w, h, { dpr, hash: '#play=buzzer&pos=SG' });
      await o.page.waitForSelector('.ps', { timeout: 30000 });
      await waitPlay(o.page);
      const got = await o.page.evaluate(async (by) => {
        const l = window.RTF_POSS_UI.live(), P = window.RTF_POSSESSION, step = P.step, told = [], out = {}, fr = () => new Promise((q) => requestAnimationFrame(q));
        /* the sim is held still and only listens, so one press cannot end the play before the next */
        P.step = (st, inp) => { told.push(JSON.parse(JSON.stringify(inp))); return st; };
        const el = (q) => document.querySelector('.ps ' + q), pt = (e, type, x, y, id) => e.dispatchEvent(new PointerEvent(type, { pointerId: id || 4, clientX: x, clientY: y, bubbles: true, cancelable: true, pointerType: 'touch' }));
        const flick = async (q, dx, dy) => { const e = el(q), r = e.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2; pt(e, 'pointerdown', x, y); if (dx || dy) pt(e, 'pointermove', x + dx, y + dy); pt(e, 'pointerup', x + dx, y + dy); };
        const key = (k, type) => window.dispatchEvent(new KeyboardEvent(type, { key: k, bubbles: true, cancelable: true })), tap = async (k) => { key(k, 'keydown'); key(k, 'keyup'); };
        const T = by === 'touch', ask = async (name, go, has) => { told.length = 0; await go(); for (let n = 0; n < 12; n++) await fr(); out[name] = told.some(has); };
        await ask('cross right', T ? () => flick('.ps-disc', 26, 0) : async () => { key('d', 'keydown'); await tap('q'); }, (i) => i.move === 'cross' && (T ? i.dir === 1 : i.stick[0] > 0.5));
        if (!T) key('d', 'keyup');
        await ask('cross left', T ? () => flick('.ps-disc', -26, 0) : async () => { key('a', 'keydown'); await tap('q'); }, (i) => i.move === 'cross' && (T ? i.dir === -1 : i.stick[0] < -0.5));
        if (!T) key('a', 'keyup');
        await ask('spin', T ? () => flick('.ps-disc', 0, -26) : () => tap('f'), (i) => i.move === 'spin');
        await ask('step back', T ? () => flick('.ps-disc', 0, 26) : () => tap('r'), (i) => i.move === 'stepback');
        await ask('hesitation', T ? () => flick('.sg-mid', 0, 0) : () => tap('c'), (i) => i.move === 'hesi');
        if (T) await ask('a word tapped', () => flick('.sg-up', 0, 0), (i) => i.move === 'spin');
        await ask('screen', T ? () => flick('.ps-call-scr', 0, 0) : () => tap('x'), (i) => i.call === true);
        await ask('pass', T ? () => flick('.ps-pass', 0, 0) : () => tap('j'), (i) => i.pass > 0 && !i.how);
        await ask('lob', T ? () => flick('.ps-pass', 0, -26) : () => tap('k'), (i) => i.pass > 0 && i.how === 'lob');
        await ask('bounce', T ? () => flick('.ps-pass', 0, 26) : () => tap('l'), (i) => i.pass > 0 && i.how === 'bounce');
        /* twice on the stick and held, or the key */
        const z = el('.ps-zone'), r = z.getBoundingClientRect(), zx = r.left + r.width / 2, zy = r.top + r.height / 2;
        await ask('sprint', T ? async () => { pt(z, 'pointerdown', zx, zy, 6); pt(z, 'pointerup', zx, zy, 6); pt(z, 'pointerdown', zx, zy, 6); pt(z, 'pointermove', zx, zy - 40, 6); for (let n = 0; n < 40; n++) await fr(); told.length = 0; } : async () => { key('Shift', 'keydown'); for (let n = 0; n < 40; n++) await fr(); told.length = 0; }, (i) => i.sprint === true);
        if (T) pt(z, 'pointerup', zx, zy, 6); else key('Shift', 'keyup');
        /* Shoot is held, and the thumb says how he finishes while it is */
        await ask('hold and aim', T ? async () => { pt(z, 'pointerdown', zx, zy, 6); pt(z, 'pointermove', zx + 40, zy, 6); const b = el('.ps-shoot').getBoundingClientRect(); pt(el('.ps-shoot'), 'pointerdown', b.left + 9, b.top + 9, 8); } : async () => { key('d', 'keydown'); key(' ', 'keydown'); }, (i) => i.hold === true && i.aim && i.aim[0] > 0.5);
        /* and a pass still comes out of it */
        await ask('pass out of a shot', T ? () => flick('.ps-pass', 0, 0) : () => tap('j'), (i) => i.pass > 0 && !i.hold);
        out.let = !l.hold().on;
        if (T) pt(z, 'pointerup', zx, zy, 6); else { key('d', 'keyup'); key(' ', 'keyup'); }
        /* the ball is in his hands: Pass asks for it back */
        l.st.ball = { at: 1, fly: null }; await ask('ask for it back', T ? () => flick('.ps-pass', 0, 0) : () => tap('j'), (i) => i.back === true); l.st.ball = { at: 0, fly: null };
        P.step = step;
        return out;
      }, by);
      const dead = Object.keys(got).filter((k) => !got[k]);
      ok(Object.keys(got).length >= 13 && !dead.length, `14 every action answers ${by === 'touch' ? 'a thumb' : 'its key'}: ${Object.keys(got).filter((k) => k !== 'let').join(', ')} (${dead.length ? 'dead: ' + dead.join(', ') : 'none dead'})`);
      ok(!o.boom.length, `14 and nothing threw (${o.boom.join(' | ') || 'none'})`);
      if (by === 'touch') {
        /* what a control does is on the control, whole, on the screen, and nothing opened by itself */
        const on = await o.page.evaluate(() => {
          const l = window.RTF_POSS_UI.live(), desk = l.layout().desk, vis = (e) => { const r = e.getBoundingClientRect(); return e.offsetParent && r.left >= 0 && r.top >= 0 && r.right <= innerWidth + 0.5 && r.bottom <= innerHeight + 0.5; };
          const bs = [...document.querySelectorAll('.ps .ps-b')].filter((b) => b.offsetParent), box = bs.map((b) => { const r = b.getBoundingClientRect(); return [b.textContent, r.left, r.top, r.right, r.bottom, b.closest('.ps-disc') ? 1 : 0]; });
          const lap = []; box.forEach((a, i) => box.slice(i + 1).forEach((b) => { const ox = Math.min(a[3], b[3]) - Math.max(a[1], b[1]), oy = Math.min(a[4], b[4]) - Math.max(a[2], b[2]); if (ox > 8 && oy > 8 && !(a[5] ^ b[5])) lap.push(a[0] + '/' + b[0]); }));
          const lab = document.querySelector('.ps-base b');
          return { desk, all: bs.every(vis), n: bs.length, lap, keys: [...document.querySelectorAll('.ps .ps-b .ps-k')].filter((k) => k.offsetParent && !k.hidden).map((k) => k.textContent).join(' '), stick: !lab.offsetParent ? 'none' : vis(lab), open: !document.querySelector('.ps-guide').hidden };
        });
        ok(on.all && on.n >= 8 && !on.lap.length && !on.open, `14 the controls are all on the screen and none sits on another, and no guide opened by itself (${on.n} buttons${on.lap.length ? ', ' + on.lap.join(' ') : ''})`);
        ok(on.desk ? /Q/.test(on.keys) && ['F', 'C', 'R', 'X', 'J', 'K', 'L', 'Shift', 'Space'].every((k) => on.keys.includes(k)) : on.stick === true, on.desk ? `14 the key is on every control (${on.keys})` : `14 and the stick says it can sprint, whole (${on.stick})`);
        const g = await o.page.evaluate(async () => { const l = window.RTF_POSS_UI.live(), fr = () => new Promise((q) => requestAnimationFrame(q)), P = window.RTF_POSSESSION; document.querySelector('.ps-q').click(); await fr(); const c0 = l.st.clock, open = !document.querySelector('.ps-guide').hidden, t = document.querySelector('.ps-guide').textContent; for (let i = 0; i < 20; i++) await fr(); const c1 = l.st.clock; document.querySelector('.ps-guide button').click(); for (let i = 0; i < 20; i++) await fr(); return { open, same: c0 === c1, on: l.st.clock < c1 || !!l.st.end, shut: document.querySelector('.ps-guide').hidden, names: Object.values(P.padOf(l.st)).every((id) => t.includes(P.MOVE_NAME[id])) }; });
        ok(g.open && g.same && g.shut && g.on && g.names, `14 the guide is behind the ?, stops the clock while it is up, and names every move (${JSON.stringify(g)})`);
      }
      await o.ctx.close();
    }
    /* the stick answers at once: one push, and he is moving inside two frames */
    {
      const o = await open(w, h, { dpr, hash: '#play=buzzer&pos=SG' });
      await o.page.waitForSelector('.ps', { timeout: 30000 });
      await waitPlay(o.page);
      const r = await o.page.evaluate(() => new Promise((done) => {
        const zone = document.querySelector('.ps .ps-zone'), z = zone.getBoundingClientRect(), cx = z.left + z.width / 2, cy = z.top + z.height / 2;
        const st = window.RTF_POSS_UI.live().st, t0 = st.tick, x0 = st.off[0].x;
        zone.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 9, clientX: cx, clientY: cy, bubbles: true, cancelable: true, pointerType: 'touch' }));
        zone.dispatchEvent(new PointerEvent('pointermove', { pointerId: 9, clientX: cx + 30, clientY: cy, bubbles: true, cancelable: true, pointerType: 'touch' }));
        /* counted in frames the player sees, not milliseconds: a starved
           machine stretches a frame, it does not make the stick slower */
        const t1 = performance.now();
        let frames = 0;
        const look = () => { frames++; if (st.off[0].vx > 2) return done({ ticks: st.tick - t0, frames, ms: performance.now() - t1, vx: st.off[0].vx }); if (frames > 60 || performance.now() - t1 > 20000) return done({ ticks: st.tick - t0, frames: 999, ms: performance.now() - t1, vx: st.off[0].vx }); requestAnimationFrame(look); };
        requestAnimationFrame(look);
      }));
      ok(r.frames <= 4, `14 a push on the stick moves him at once (${r.frames} frames, ${r.ticks} ticks, ${Math.round(r.ms)}ms, ${r.vx.toFixed(1)} ft/s)`);
      await o.ctx.close();
    }
  }
  {
    section('14. practice always ends with words');
    /* A made-up Game 7 was the first round of a season with no bracket behind it. The engine threw
       looking for the next opponent, the page swallowed it, and the court ended on a call and no
       text (QA, 2026-12-24: 37 of 60). Answered here as the court answers it. */
    const o = await open(390, 844, {});
    const t = await o.page.evaluate(() => { const C = window.RTF_CAREER, PU = window.RTF_POSS_UI, L0 = PU.practiceLife(), out = { n: 0, dumb: [], ends: {} };
      for (const kind of PU.PRACTICE) for (let k = 0; k < (kind === 'clutch' ? 60 : 12); k++) {
        const L = JSON.parse(JSON.stringify(L0)); L.seed += ':' + k; const card = PU.practiceCard(L, kind); card.key += ':' + k; L.pending = [card]; out.n++;
        let r = null; try { r = C.choose(L, k % card.options.length, { touch: k % 3 ? 0.9 : -0.9 }); } catch (e) { out.dumb.push(kind + ' threw ' + e.message); continue; }
        if (!r || !r.text || r.text.length < 8 || typeof r.made !== 'boolean') out.dumb.push(kind + ' ' + JSON.stringify(r && r.text)); else if (kind === 'clutch') out.ends[(r.made ? 'M' : 'm') + (r.won ? 'W' : 'L')] = 1;
      } return out; });
    ok(t.n >= 130 && !t.dumb.length && Object.keys(t.ends).length === 4, `14 every practice possession ends with a line (${t.n} answered, Game 7 ending ${Object.keys(t.ends).join(', ')}; ${t.dumb.slice(0, 3).join(' | ') || 'none without one'})`);
    ok(!o.boom.length, `14 practice: no page errors (${o.boom.join(' | ') || 'none'})`);
    await o.ctx.close();
  }
  await reloads();
  /* A RELOAD GIVES THE POSSESSION BACK (QA, 2026-12-24). It came back as plain answers, and the first
     one was rolled for a play nobody had played. A saved career on a card you play, opened from the
     front page the way a player opens it: the card is on its court, the life is the one that was
     saved, and the engine is asked once, at the end of the play. */
  async function reloads() {
    section('14. a reload gives the possession back');
    for (const [w, h] of [[390, 844], [1440, 900]]) {
      const o = await open(w, h, { init: () => { window.__asked = []; const iv = setInterval(() => { const C = window.RTF_CAREER; if (!C || C.__seen) return; C.__seen = 1; clearInterval(iv); const ch = C.choose; C.choose = function(L, i, ex){ const cur = window.RTF_CAREER_UI && window.RTF_CAREER_UI.state().cur; if (L === cur) window.__asked.push([L.pending[0] && L.pending[0].key, i, ex === undefined ? null : JSON.parse(JSON.stringify(ex))]); return ch.apply(C, arguments); }; }, 5); } });
      const page = o.page;
      const put = (kind, one) => page.evaluate(({ kind, one }) => {
        const C = window.RTF_CAREER, PU = window.RTF_POSS_UI, L = PU.practiceLife(); L.pos = 'SG';
        const card = PU.practiceCard(L, kind); card.key = 'moment:' + L.year + ':reload:' + kind; card.eyebrow = 'Game 40';
        if (one) { card.ctx.m = 'ft'; card.ctx.plays = ['ft', null]; card.key += ':ft'; card.options = [{ label: 'Step right to the line' }, { label: 'Let them ice you' }]; }
        L.pending = [card].concat(L.pending.filter((c) => c.id !== 'moment'));
        window.RTF_CAREER_UI.state().cur = L;
        localStorage.setItem(window.RTF_CAREER_UI.KEY, JSON.stringify(window.RTF_CAREER_UI.state()));
        return card.key;
      }, { kind, one });
      const life = () => page.evaluate(() => JSON.stringify(JSON.parse(localStorage.getItem(window.RTF_CAREER_UI.KEY)).cur));
      const back = async () => {
        await page.reload({ waitUntil: 'domcontentloaded' });
        await page.waitForFunction(() => window.RTF_PAGE && window.RTF_PAGE.data && window.RTF_PAGE.data.allPlayers && window.RTF_POSS_UI && window.RTF_SCENES && window.RTF_CAREER_UI && window.RTF_CAREER.__seen && !document.querySelector('#b-career').disabled, null, { timeout: 30000 });
        await page.evaluate(() => document.querySelector('#b-career').click());
        await page.waitForTimeout(300);
      };
      const asked = () => page.evaluate(() => window.__asked);
      const goes = async () => { const up = await page.evaluate(() => window.RTF_SCENES.isOpen()); return up && await toChoice(page) ? page.evaluate(() => [...document.querySelectorAll('#scov .sc-ch button')].map((x) => x.textContent).join(' | ')) : 'no scene: ' + await page.evaluate(() => [...document.querySelectorAll('.cr-choice .cr-ol')].map((x) => x.textContent).join(' | ')); };
      const W14 = `14 ${w}x${h}`;

      const key = await put('stop'), was = await life();
      await back();
      const a = await goes();
      ok(/^Play it/.test(a) && (await asked()).length === 0 && await life() === was, `${W14} reloaded on the offer, the card comes back with Play it, and nothing has been answered (${a})`);
      if (/^Play it/.test(a)) {
        await page.click('#scov .ps-go'); await waitPlay(page); await ticksOn(page, 20);
        await back();
        const m = await goes();
        ok(/^Play it/.test(m) && (await asked()).length === 0 && await life() === was, `${W14} reloaded in the middle of the play, it comes back with Play it and the same life (${m})`);
        await page.click('#scov .ps-go'); await waitPlay(page);
        await page.waitForSelector('.ps .ps-end:not([hidden])', { timeout: 30000 });
        const one = await asked(), txt = await page.evaluate(() => document.querySelector('.ps .ps-end p').textContent);
        ok(one.length === 1 && one[0][0] === key && one[0][2] && one[0][2].touch !== undefined, `${W14} played, the engine is asked once, with what you did (${JSON.stringify(one)})`);
        await page.evaluate(() => document.querySelector('.ps .ps-cont, #scov .ct-go').click());
        await page.waitForSelector('#cr-out:not([hidden]) .cr-o-t', { timeout: 10000 });
        const sheet = await page.evaluate(() => document.querySelector('#cr-out .cr-o-t').textContent);
        ok(txt.length > 8 && sheet === txt, `${W14} and the outcome says what the court said ("${txt}" and "${sheet}")`);
        const done = await life();
        ok(!done.includes('"key":"' + key + '"'), `${W14} the card is answered and saved`);
        await back();
        ok((await asked()).length === 0 && !(await page.evaluate((key) => (window.RTF_CAREER_UI.state().cur.pending[0] || {}).key === key, key)) && await life() === done, `${W14} a reload after it does not ask it again or move the life`);
      }
      await put('buzzer');
      await page.reload({ waitUntil: 'domcontentloaded' });
      await page.waitForFunction(() => window.RTF_CAREER_UI && window.RTF_CAREER && window.RTF_CAREER.__seen && window.RTF_SCENES && !document.querySelector('#b-career').disabled, null, { timeout: 30000 });
      /* a way in that opens no court (the Locker opens the career under it): the plain answer is not a roll */
      await page.evaluate(() => { window.RTF_CAREER_UI.openCloset('street'); document.querySelector('.cr-choice').click(); });
      const p = await goes();
      ok(/^Play it/.test(p) && (await asked()).length === 0, `${W14} the first plain answer of a card you play opens its court, and rolls nothing (${p})`);
      await put('buzzer', true);
      await back();
      const f = await goes(), n0 = (await asked()).length;
      ok(/Step right to the line/.test(f) && !/^no scene/.test(f) && n0 === 0, `${W14} a one press moment comes back on its court too (${f})`);
      ok(!o.boom.length, `${W14} no page errors (${o.boom.join(' | ') || 'none'})`);
      await o.ctx.close();
    }
  }
  {
    /* THE CROWD UNDER A POSSESSION (2026-12-22): sound only inside an animated
       moment, and a possession is one. With sound on, a crowd holds under the
       play and rises as the clock runs down, a held shot has a tone that stops
       on the release, and both are silent once the result is in, when the tab
       is hidden, and always with sound off. Read from what sound.js was
       asked for, which is what reaches the speakers. */
    section('14. the crowd under a possession');
    const on = () => { try { localStorage.setItem('rtf.sound.v1', 'on'); } catch (e) {} };
    const o = await open(390, 844, { dpr: 2, hash: '#play=buzzer&pos=SG', init: on });
    await o.page.waitForSelector('.ps', { timeout: 30000 });
    await waitPlay(o.page);
    await ticksOn(o.page, 6);
    const a = await o.page.evaluate(() => Object.assign(window.RTF_SOUND.live(), { clock: window.RTF_POSS_UI.live().st.clock }));
    await o.page.keyboard.down('Space'); await ticksOn(o.page, 12);
    const hd = await o.page.evaluate(() => window.RTF_SOUND.live());
    await o.page.keyboard.up('Space'); await ticksOn(o.page, 2);
    const up = await o.page.evaluate(() => window.RTF_SOUND.live());
    await o.page.waitForSelector('.ps .ps-end:not([hidden])', { timeout: 20000 });
    await ticksOn(o.page, 2); await o.page.waitForTimeout(100);
    const z = await o.page.evaluate(() => window.RTF_SOUND.live());
    ok(a.bed > 0.3 && a.bedOn && a.ctx, `14 with sound on, a crowd holds under the play (${a.bed} at ${a.clock.toFixed(1)}s)`);
    ok(hd.hold && hd.holdOn && !up.hold && !up.holdOn, `14 a held shot has a tone, and it stops on the release (held ${hd.hold}, let go ${up.hold})`);
    ok(z.bed === 0 && !z.bedOn && !z.hold, `14 the crowd lets go once the result is in (${JSON.stringify(z)})`);
    await o.page.evaluate(() => document.querySelector('.ps .ct-go').click());
    await o.ctx.close();
    /* the clock running down, and the tab going away */
    const o2 = await open(390, 844, { dpr: 2, hash: '#play=buzzer&pos=SG', init: on });
    await o2.page.waitForSelector('.ps', { timeout: 30000 });
    await waitPlay(o2.page);
    const run = await o2.page.evaluate(() => new Promise((done) => {
      /* nobody plays this one: the man on you keeps his hands down, or one time in
         ten he has the ball before the clock is late (2026-12-24, the reach) */
      window.RTF_POSS_UI.live().st.reachAt = 99;
      const l = window.RTF_POSS_UI.live(), S = window.RTF_SOUND; let first = null, late = null, w0 = performance.now();
      const look = () => { const c = l.st.clock, b = S.live().bed; if (first == null && l.phase() === 'play') first = { c, b }; if (c < 1 && l.phase() === 'play') late = { c, b }; if (l.phase() !== 'play' || c < 0.6 || performance.now() - w0 > 30000) return done({ first, late, end: l.st.end && l.st.end.kind }); requestAnimationFrame(look); };
      requestAnimationFrame(look);
    }));
    ok(run.first && run.late && run.late.b > run.first.b + 0.3, `14 the crowd rises as the clock runs down (${run.first && run.first.b} at ${run.first && run.first.c.toFixed(1)}s, ${run.late && run.late.b} at ${run.late && run.late.c.toFixed(1)}s${run.end ? ', ended ' + run.end : ''})`);
    await o2.ctx.close();
    const o3 = await open(390, 844, { dpr: 2, hash: '#play=buzzer&pos=SG', init: on });
    await o3.page.waitForSelector('.ps', { timeout: 30000 });
    await waitPlay(o3.page);
    await ticksOn(o3.page, 4);
    await o3.page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); });
    await ticksOn(o3.page, 4);
    const hid = await o3.page.evaluate(() => window.RTF_SOUND.live());
    ok(hid.bed === 0 && !hid.bedOn && !hid.hold, `14 a hidden tab silences the crowd (${JSON.stringify(hid)})`);
    await o3.ctx.close();
    /* sound off, the default: a whole possession makes nothing */
    const o4 = await open(390, 844, { dpr: 2, hash: '#play=buzzer&pos=SG' });
    await o4.page.waitForSelector('.ps', { timeout: 30000 });
    await waitPlay(o4.page);
    await ticksOn(o4.page, 6);
    await o4.page.keyboard.down('Space'); await ticksOn(o4.page, 10);
    const off = await o4.page.evaluate(() => window.RTF_SOUND.live());
    await o4.page.keyboard.up('Space');
    ok(!off.ctx && off.bed === 0 && !off.hold, `14 with sound off a possession makes no sound at all (${JSON.stringify(off)})`);
    ok(!o.boom.length && !o2.boom.length && !o3.boom.length && !o4.boom.length, `14 the crowd: no page errors (${o.boom.concat(o2.boom, o3.boom, o4.boom).join(' | ') || 'none'})`);
    await o4.ctx.close();
  }
  {
    /* ONE SLICE A FRAME FOR EVERY ROOM (2026-12-23). Every 3D room being
       traced took its own 12ms of every frame, so four of them were four
       times that, and they ran on under a possession. Four rooms are asked
       for at once here and the page's frames are read: all of them together
       take about one slice. Then a coarse trace lands before a fine one asked
       for first (a scene waits on the coarse one), a room asked for twice is
       traced once, and nothing is traced while a possession is played. */
    section('14. the rooms share one slice a frame, and wait for the play');
    const o = await open(390, 844, { dpr: 3 });
    const r = await o.page.evaluate(() => new Promise((done) => {
      const S = window.RTF_STAGE, spec = (kind, tag) => S.build(kind, { c1: '#00471B', c2: '#EEE1C6', oc: '#3a4566', board: '', nick: tag, kind: 'nba', loud: false, tex: '' });
      const raf = window.requestAnimationFrame.bind(window), ms = []; let cur = null;
      window.requestAnimationFrame = (f) => raf((ts) => { const t = performance.now(); f(ts); if (cur != null) cur += performance.now() - t; });
      const order = [], big = ['studio', 'press', 'locker', 'office'].map((k) => spec(k, 'chk'));
      let left = big.length + 2, twice = [];
      const got = () => { if (--left === 0) { window.requestAnimationFrame = raf; done({ mid: ms.slice().sort((a, b) => a - b)[ms.length >> 1], n: ms.length, order: order.join(','), once: twice.length === 2 && twice[0] === twice[1] }); } };
      S.draw(big[0], 92, 200, 3, (x) => { order.push('fine'); twice.push(x); got(); });
      S.draw(big[0], 92, 200, 1, () => { order.push('coarse'); got(); });
      S.draw(big[0], 92, 200, 3, (x) => { twice.push(x); got(); });
      big.slice(1).forEach((b) => S.draw(b, 92, 200, 3, got));
      const tick = () => { if (cur != null && left > 2) ms.push(cur); cur = 0; if (left > 0) raf(tick); }; raf(tick);
      setTimeout(() => { if (left > 0) done({ mid: 999, n: ms.length, order: order.join(',') + ' (stuck)', once: false }); }, 60000);
    }));
    ok(r.n > 10 && r.mid < 24, `14 four rooms traced at once take one slice of a frame between them (${r.mid.toFixed(1)}ms a frame over ${r.n} frames)`);
    ok(/^coarse,fine/.test(r.order), `14 a room's coarse trace lands before its fine one (${r.order})`);
    ok(r.once, `14 a room asked for twice is traced once`);
    await deal(o.page, 'buzzer');
    await toChoice(o.page);
    await o.page.click('#scov .ps-go');
    await waitPlay(o.page);
    const w0 = await o.page.evaluate(() => {
      const S = window.RTF_STAGE; window.__late = 0;
      S.draw(S.build('hall', { c1: '#00471B', c2: '#EEE1C6', oc: '#3a4566', board: '', nick: 'chk2', kind: 'nba', loud: false, tex: '' }), 92, 200, 3, () => { window.__late++; });
      return S._jobs ? S._jobs() : { n: -1, ms: -1 };
    });
    await ticksOn(o.page, 60);
    const w1 = await o.page.evaluate(() => ({ j: window.RTF_STAGE._jobs ? window.RTF_STAGE._jobs() : { n: -1, ms: -2 }, late: window.__late, playing: window.RTF_POSS_UI.live() && window.RTF_POSS_UI.live().phase() !== 'end' }));
    ok(w1.playing && !w1.late && w1.j.ms === w0.ms && w1.j.n >= 1, `14 no room is traced while a possession is played (${w1.j.ms - w0.ms}ms spent, ${w1.j.n} waiting)`);
    const over = await o.page.waitForFunction(() => { const l = window.RTF_POSS_UI.live(); return l && l.phase() === 'end'; }, null, { timeout: 60000 }).then(() => '', () => o.page.evaluate(() => { const l = window.RTF_POSS_UI.live(); return l ? l.phase() + ' at ' + l.st.clock + 's, tick ' + l.st.tick : 'gone'; }));
    ok(!over, `14 and the play it waited on ends (${over || 'ended'})`);
    const after = await o.page.waitForFunction(() => window.__late === 1, null, { timeout: 30000 }).then(() => true, () => false);
    ok(after, '14 and the room that waited is traced once the play ends');
    ok(!o.boom.length, `14 the rooms: no page errors (${o.boom.join(' | ') || 'none'})`);
    await o.ctx.close();
  }
  {
    section('14. reduced motion still plays');
    const o = await open(390, 844, { dpr: 2, reduced: true, hash: '#play=buzzer' });
    await o.page.waitForSelector('.ps', { timeout: 30000 });
    await waitPlay(o.page);
    await o.page.evaluate(() => { window.__still = { z: [], ph: [] }; const see = () => { const l = window.RTF_POSS_UI.live(); if (!l || !l.view) return; const v = l.view(); window.__still.z.push([v.z, v.x, v.y].join()); window.__still.ph.push(l.phase()); if (l.phase() !== 'end') requestAnimationFrame(see); }; requestAnimationFrame(see); });
    const r = await botPlay(o.page);
    ok(r.end && r.ans, `14 with reduced motion a possession plays to its end (${r.end && r.end.kind}, ${Math.round(r.ms)}ms)`);
    const still = await o.page.evaluate(() => ({ n: window.__still.z.length, v: [...new Set(window.__still.z)], rep: window.__still.ph.includes('replay') }));
    ok(still.n > 3 && still.v.length === 1 && /^1,/.test(still.v[0]) && !still.rep, `14 with reduced motion the camera holds one wide shot and nothing is replayed (${still.v.length} views in ${still.n} frames, ${still.v[0]})`);
    ok(!o.boom.length, `14 no page errors (${o.boom.join(' | ') || 'none'})`);
    await o.ctx.close();
    const o3 = await open(390, 844, { dpr: 2, reduced: true, hash: '#play=buzzer&pos=SG', init: steady });
    await o3.page.waitForSelector('.ps', { timeout: 30000 });
    await waitPlay(o3.page);
    await greenShot(o3.page);
    const g3 = await fxEnd(o3.page);
    ok(g3.green && /^Green/.test(g3.word) && g3.spawned === 0 && g3.flashed === 0, `14 with reduced motion a green gets the word only (${g3.word}, ${g3.spawned} sparks, ${g3.flashed} gold frames)`);
    await o3.ctx.close();
  }
  await sceneCourts(open, toChoice);
  await b.close();
}
/* ── 15. a one-press moment inside a career's scene ─────────────────────────
   QA, 2026-12-24. Section 13 plays the court alone; these were only wrong with
   the real page round it, told the way a career tells it (opts.tell). */
async function sceneCourts(open, toChoice) {
  section('15. a one-press moment inside the scene, start to end');
  const dealIn = (page, m) => page.evaluate((m) => {
    const C = window.RTF_CAREER, SC = window.RTF_SCENES, PU = window.RTF_POSS_UI, CT = window.RTF_COURT;
    if (!window.__wrapped) { window.__wrapped = CT.moment; CT.moment = function () { return window.__m = window.__wrapped.apply(this, arguments); }; }
    window.__errs = []; if (!window.__hear) { window.__hear = 1; window.addEventListener('error', (e) => { if (e.message) window.__errs.push(e.message); }); }
    const L = PU.practiceLife(); L.pos = 'SG'; L.team = 'IND';
    let card = PU.practiceCard(L, 'buzzer');
    card = Object.assign({}, card, { title: 'One press', ctx: Object.assign({}, card.ctx, { opp: 'DEN', home: 1, m, plays: [m, null] }), options: [{ label: 'Play it straight' }, { label: 'The other way' }] });
    L.pending.unshift(card); window.__done = 0; window.__told = 0;
    const bd = SC.build(L, null, card);
    SC.play(bd.beats, bd.ctx, { card: () => L.pending[0], choose: (n, ex) => C.choose(L, n, ex), follow: () => [], tell: (r, cb) => { window.__told++; setTimeout(cb, 700); }, done: () => { window.__done++; } });
  }, m);
  for (const [w, h] of [[1440, 900], [390, 844]]) {
    const { ctx, page, boom } = await open(w, h, {});
    for (const m of ['ft', 'lob']) {
      await dealIn(page, m); await toChoice(page);
      const small = await page.evaluate(() => ['.sc-out span', '.sc-who span'].map((q) => parseFloat(getComputedStyle(document.querySelector('#scov ' + q)).fontSize)));
      ok(small.every((f) => f >= 10), `15 ${w} ${m}: the scene's plates are 10px or more (${small.join(', ')})`);
      const r = await page.evaluate(() => new Promise((done) => {
        const far = (a, b) => { const q = (c) => { const n = parseInt(c.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; }, x = q(a), y = q(b); return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]); };
        const out = { armed: 0, blind: 0, near: 999, ahead: 0, cast: 0 }, t0 = performance.now(); let pressed = false;
        window.__m = null; document.querySelector('#scov .sc-ch button').click();
        const see = () => {
          const m = window.__m, st = m && m.stage, ctl = document.querySelector('#scov .ct-ctl[data-armed]');
          if (window.__told || performance.now() - t0 > 40000) return done(Object.assign(out, { told: window.__told }));
          if (ctl && st) {
            if (!(st.W3 ? st.W3.tex().ready : st.room)) out.blind++;
            const mine = st.opts.c1, them = (st.state.actors || []).filter((a) => a.who !== 'me' && a.who.c1 !== mine).concat((st.cast || []).filter((c) => c.side === 'them'));
            them.forEach((a) => { out.near = Math.min(out.near, far(a.who.c1, mine)); });
            /* the men between the ball and the rim before he goes up, on the side court */
            if (!st.W3 && st.room) { const who = st.castNow || st.cast.map((c) => { const p = st.spot(c.u, c.v); return p && { who: c.who, x: p.x }; }).filter(Boolean), bx = (st.state.ball || {}).x || 0;
              out.cast = Math.max(out.cast, who.length); out.ahead = Math.max(out.ahead, (st.state.actors || []).concat(who).filter((a) => a.who !== 'me' && a.who.c1 !== mine && a.x > bx + 4).length); }
            out.armed++;
            if (!pressed && out.armed > 40) { pressed = true; const go = ctl.querySelector('.ct-go'); go.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, pointerId: 3 })); setTimeout(() => window.dispatchEvent(new PointerEvent('pointerup', { pointerId: 3 })), 500); }
          } else if (pressed && m) pressed = false, out.armed = 1;
          requestAnimationFrame(see);
        };
        requestAnimationFrame(see);
      }));
      ok(r.told === 1 && r.armed > 0, `15 ${w} ${m}: it plays, and its outcome is told once (${r.told})`);
      ok(!r.blind, `15 ${w} ${m}: the button is never up over a court that is not drawn yet (${r.blind} frames)`);
      ok(r.near >= 120, `15 ${w} ${m}: two clubs in the same navy are told apart (${Math.round(r.near)} between the kits)`);
      if (m === 'lob') ok(r.ahead === 1, `15 ${w} lob: two on one is one man back, and the rest behind the ball (${r.ahead} ahead of it)`);
      await page.waitForFunction(() => window.__done > 0 || (document.querySelector('#scov .sc-stage').click(), false), null, { timeout: 20000, polling: 150 }).catch(() => {});
      const e = await page.evaluate(() => ({ errs: window.__errs, up: getComputedStyle(document.getElementById('crash')).display !== 'none', done: window.__done }));
      ok(e.done === 1 && !e.errs.length && !e.up, `15 ${w} ${m}: and the scene ends with no error on the screen (${e.errs[0] || 'none'})`);
      await page.evaluate(() => { document.getElementById('crash').style.display = 'none'; });
    }
    if (w > 760) {
      /* and a window dragged narrow and wide again with a scene up */
      await dealIn(page, 'ft'); await toChoice(page);
      await page.setViewportSize({ width: 700, height: h }); await page.waitForTimeout(400);
      await page.setViewportSize({ width: w, height: h }); await page.waitForTimeout(400);
      const e = await page.evaluate(() => ({ errs: window.__errs, full: document.getElementById('scov').classList.contains('sc-full') }));
      ok(!e.errs.length && e.full, `15 a window dragged across the wide layout and back: no error, and the room fills it again (${e.errs[0] || 'none'})`);
    }
    ok(!boom.length, `15 ${w}: no page errors (${boom.join(' | ') || 'none'})`);
    await ctx.close();
  }
  {
    /* every pair of clubs, home and road, through the one rule */
    const CM = require('./courtman.js'), E = require('./engine.js'), rgb = (c) => { const n = parseInt(c.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
    let near = 0, pairs = 0;
    for (const a of C.CLUBS) for (const b of C.CLUBS) if (a !== b) { const x = E.clubSkin(a), y = E.clubSkin(b), o = CM.apart ? CM.apart({ c1: x.primary, c2: x.secondary, oc: y.primary, oc2: y.secondary }) : { oc: y.primary }, p = rgb(x.primary), q = rgb(o.oc); pairs++; if (Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) < 120) near++; }
    ok(pairs === 870 && !near, `15 no two clubs meet in kits that read alike (${near} of ${pairs})`);
  }
  {
    /* THE BACKDOOR IS SEEN: jump the lane before he throws it, and the man you
       left cuts, is found, and lays it in, before the end card says so */
    const { ctx, page, boom } = await open(390, 844, { dpr: 2, hash: '#play=steal&pos=SG' });
    await page.waitForFunction(() => { const l = window.RTF_POSS_UI.live(); return l && l.phase() === 'play'; }, null, { timeout: 60000 });
    const r = await page.evaluate(() => new Promise((done) => {
      const t0 = performance.now(), out = { fly: 0, rim: 0, him: 0, n: 0 };
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'j', bubbles: true })); window.dispatchEvent(new KeyboardEvent('keyup', { key: 'j', bubbles: true }));
      let was = null;
      const see = () => { const l = window.RTF_POSS_UI.live(), p = l.phase(); if (p === 'end' || performance.now() - t0 > 40000) return done(Object.assign(out, { p, end: l.st.end, t: document.querySelector('.ps .ps-end p').textContent }));
        if (p === 'result') { const k = l.look(), b = k.ball, m = k.men.off1; out.n++; if (m && m[2] > 0 && m[0] < innerWidth * devicePixelRatio) out.him++; if (b && b[0] > k.rim[0] && b[0] < k.rim[2] && b[1] > k.rim[1] && b[1] < k.rim[3]) out.rim++; if (was && b && Math.hypot(b[0] - was[0], b[1] - was[1]) > 6) out.fly++; was = b; }
        requestAnimationFrame(see); };
      see();
    }));
    ok(r.p === 'end' && r.end && r.end.kind === 'jump' && r.end.early && r.fly > 3 && r.rim > 1 && r.him > r.n * 0.8, `15 a man you left goes backdoor: the pass and the layup are on the screen (${r.fly} frames of flight, ${r.rim} at the rim, him in ${r.him} of ${r.n}; "${r.t}")`);
    ok(!boom.length, `15 the backdoor: no page errors (${boom.join(' | ') || 'none'})`);
    await ctx.close();
  }
}
const SCENE = process.argv.includes('--scene');
if (!QUICK) { if (!SCENE && !process.argv.includes('--possession')) await browser(); await possessions(); }

console.log(`\n${passed} passed${failures.length ? ', ' + failures.length + ' FAILED' : ''}`);
for (const f of failures) console.log('  FAIL: ' + f);
process.exit(failures.length ? 1 : 0);
