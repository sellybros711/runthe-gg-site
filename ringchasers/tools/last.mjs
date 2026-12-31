/* THE LAST SECONDS: the clock and the ball agree. node tools/last.mjs <url> [nights] [list]
   It takes a few hundred close nights to their last half minute, and watches the end of each frame by frame, with the painting off. It fails when
     a ball leaves a hand after the clock says 0.0, or a last shot is up with more than a second and a half left
     the horn sounds before the ball has left the hand, or there is no horn, or there are two
     a basket lands with another time on the clock than the game wrote down
     the clock runs while nobody has the ball inside the lines, goes up, or races in the last five seconds
     a trip starts with less time than anybody needs to catch and shoot (GAME.LEAST) */
import { open } from './clock.mjs';
const [, , url = 'http://localhost:8765/', N = 240, list] = process.argv, { b, p, errs } = await open(url, { w: 390, h: 844, dpr: 1, seed: 5 }); let bad = 0; const ok = (n, v, more) => { if (!v) bad++; console.log((v ? 'ok    ' : 'FAIL  ') + n + (v || !more ? '' : ': ' + more)); };
await p.evaluate(() => { const a = COURT.arena; COURT.arena = (...q) => { const O = a(...q); O.draw = () => {}; return O; }; });
const r = { nights: 0, shots: 0, horns: 0, last: 0, made: 0, rows: [], bad: { late: [], early: [], horn: [], land: [], dead: [], up: [], race: [], least: [], stuck: [] } };
for (let from = 0; from < +N; from += 20) { const q = await p.evaluate(async ([from, to]) => {
  const out = { nights: 0, shots: 0, horns: 0, last: 0, made: 0, rows: [], bad: { late: [], early: [], horn: [], land: [], dead: [], up: [], race: [], least: [], stuck: [] } }, note = (k, t) => out.bad[k].push(t);
  for (let k = from; k < to; k++) {
    const S = UI.S = SIM.autoDraft(SIM.newRun('bz' + k, k % 3, [1976, 1984, 1995, 2004, 2019][k % 5])); S.phase = 'plan'; for (const i in BOOK.D) S.lib[i] = 1; S.five = SIM.bestFive(S); const P = UI.P = SIM.practice(S, ['shell', 'five0', 'spot']); UI.N = SIM.nights(S, P); S.phase = 'big';
    const log = [], B = SIM.bigNight(S, P, UI.N); while (!B.over && B.G.t > 30) { const a = B.ask(); if (a) { log.push(k % a.opts.length); B.answer(a, a.opts[k % a.opts.length]); } else { log.push(null); B.next(); } } if (B.over || Math.abs(B.s[0] - B.s[1]) > 4) continue;
    out.nights++; FLOW.bigNight(null, log); const { N2, BT } = UI.CT, ev = BT.ev; let cur = null, shot = 0, gone = -1, tick = 0, buzz = [], v0 = N2.clock.v, ask = 0, row = null, still = 0, been = 0; const real = N2.clock.onhorn; N2.clock.onhorn = q => { buzz.push([tick, gone]); real(q); };
    const say = t => `night ${k}, trip ${cur.k} (${cur.t0.toFixed(1)} to ${cur.t1.toFixed(1)}, ${cur.set}, ${cur.shot || cur.how}): ${t}`, text = () => document.querySelector('.page:last-child #ck').textContent;
    BT.ev = (n, q, x) => { if (n === 'made' && !(q.ft) && q.q > 3) { const v = N2.clock.v; if (!(q.t1 <= 0 && v < .7) && Math.abs(v - q.t1) > .12) note('land', say(`it lands at ${v.toFixed(2)}`)); } return ev(n, q, x); };
    for (let i = 0; i < 9000; i++) {
      await __tick(1); tick++; const w = document.querySelector('.page:last-child [data-w="0"]'); if (w && ++ask > 40) { ask = 0; w.click(); } const beat = UI.B.beats[UI.B.beats.length - 1], was_ = cur, over = document.querySelector('.page:last-child [data-next]'), ball = N2.ball, v = N2.clock.v;
      if (beat !== cur) { if (cur && cur.horn) { out.horns++; if (buzz.length !== 1) note('horn', say(`${buzz.length} horns`)); } cur = beat; shot = 0; gone = -1; buzz = []; v0 = v; still = 0; been = 0; if (cur.t0 < GAME.LEAST - 1e-9) note('least', say('')); }
      if (over) { if (cur && cur.horn) { out.horns++; if (buzz.length !== 1) note('horn', say(`${buzz.length} horns at the end`)); } break; } if (!cur || cur.q < 4) continue;
      const man = ball.man, inside = man && !man.ref && Math.abs(man.x) < COURT.HALF && Math.abs(COURT.Z(man.d)) < COURT.WIDE + 6; if (inside) been = 1; if (N2.clock.st !== 'off' && beat === was_ && v > v0 + 1e-6) note('up', say(`${v0.toFixed(2)} to ${v.toFixed(2)}`)); if (v < v0 - 1e-6 && man && !inside && !been && !shot && !settledBy(cur)) note('dead', say(`with ${man.ref ? 'an official' : 'the man out of bounds'}`));
      if (v < 5 && v > cur.t1 + .3 && v0 - v > 4 / 60 && v0 - v < 60) note('race', say(`${((v0 - v) * 60).toFixed(1)} seconds a second at ${v.toFixed(1)}`)); if (v < 5 && v > cur.t1 + .05 && v0 === v && inside && !shot && N2.stage !== 'line' && cur.how !== 'foul') { if (++still === 70) note('stuck', say(`stands at ${v.toFixed(1)}`)); } else still = 0; v0 = v;
      if (!shot && ball.fl && ball.shot && N2.stage !== 'line') { shot = 1; gone = tick; out.shots++; const s = text(); if (cur.last) out.last++; if (s === '0.0' || s === '0:00') note('late', say('the clock says ' + s)); if (cur.horn && cur.t1 <= 0 && !(cur.fl) && v > 1.5) note('early', say(`gone at ${v.toFixed(2)}`)); if (cur.horn) for (const z of buzz) note('horn', say('before the ball was gone')); if (cur.t0 < 8) out.rows.push(`${k}.${cur.k} ${cur.t0.toFixed(1)} ${cur.t1.toFixed(1)} ${cur.set} ${cur.shot} ${cur.how}${cur.rush ? ' rush' : ''} at ${v.toFixed(2)}`); }
    }
  } function settledBy(q) { return q.over || q.ft; } return out;
}, [from, Math.min(+N, from + 20)]); for (const k of ['nights', 'shots', 'horns', 'last', 'made']) r[k] += q[k]; r.rows.push(...q.rows); for (const k in r.bad) r.bad[k].push(...q.bad[k]); }
if (list) console.log(r.rows.join('\n')); console.log(`${r.nights} close nights, ${r.shots} shots in the last half minute, ${r.last} of them the last one, ${r.horns} horns`);
const say = (n, k) => ok(n, !r.bad[k].length, r.bad[k].length + ' times: ' + r.bad[k].slice(0, 6).join(' | '));
say('every ball leaves the hand with time on the clock', 'late'); say('a last shot takes the clock with it', 'early'); say('one horn, and the ball is gone when it sounds', 'horn'); say('a basket lands with the time the game wrote down', 'land'); say('the clock stands while the ball is dead', 'dead'); say('and never goes up', 'up'); say('it does not race at the end', 'race'); say('or stand still while they play', 'stuck'); say('no trip starts with no time', 'least'); ok('no errors on the page', !errs.length, errs.slice(0, 2).join(' | '));
await b.close(); process.exit(bad ? 1 : 0);
