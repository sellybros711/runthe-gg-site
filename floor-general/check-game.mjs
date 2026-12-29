/* Floor General: the plays, the deal, the grade, the run, and the page.
 *
 *   node floor-general/check-game.mjs            all of it
 *   node floor-general/check-game.mjs --quick    no browser
 *   SHOT=/tmp/fg node floor-general/check-game.mjs   and a screenshot a screen
 *
 *  1. The playbook: at least forty plays, each with three or four options and
 *     exactly one best read, every option with a line for the breakdown.
 *  2. THE PICTURE AGREES WITH THE GRADE. The best pass goes to a man nobody is
 *     on through a lane nobody is in, the best shot is open, the best drive has
 *     a clear path, and a pass marked down is covered or in traffic, unless the
 *     play says it is the clock or the score that makes it wrong (sit).
 *  3. The copy: no side of the floor named (a play can be mirrored), no number
 *     typed, no outcome promised that a miss would make a lie, no hint before.
 *  4. The deal: the same five for a day however it is asked, nothing twice in
 *     seven days, five categories, every play used.
 *  5. One run a day: one answer a play, in order, and a finished day refuses.
 *  6. The score: five best reads are 100, speed never pays for a bad read.
 *  7. Every option of every play runs to an end, the same way every time.
 *     An inbounds is a dead ball: the clock waits for the catch, on the number
 *     the brief gave, and the man throwing it in is out of bounds until he has.
 *     Every kind of choice has one key, on all of them.
 *  8. The share gives nothing away.
 *  9. The court is Run The Floor's: every /hoops/ pin is the number hoops asks
 *     for, and with no driver its simulation plays exactly as it did.
 * 10. The page, at 390x844 and 1440x900: a whole day played with the real
 *     controls, saved as it goes, over a reload, and practice counts for nothing.
 *     A reload or the X in a read gives no time back.
 * 11. The board's server: it grades the answers itself, once a day, that day's
 *     plays only, and never reads a score, a time or a name it is sent.
 * 12. Two devices, one account: nobody loses a day and nobody gets two goes.
 * 13. The board on the page: signed out, before it is open, signed in, a day that
 *     finished signed out, a second device, and two players on one phone.
 * 14. THE FILM ROOM (real.js). Every fact a real game gives has a source that says it,
 *     every number in the copy is one of them, the picture agrees with the grade,
 *     every option runs, and none of it reaches a day, the streak or the board.
 *     In the browser: it opens only by its button, plays, tells what happened after
 *     the grade and never before, keeps the first answer, and posts nothing.
 */
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url);
const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.join(HERE, '..');
const QUICK = process.argv.includes('--quick');
const FG = require('./engine.js'), SIM = require('../hoops/possession.js'), P = FG.drive(SIM);
let passes = 0, fails = 0;
const ok = (c, m) => { if (c) passes++; else { fails++; console.log('  FAIL ' + m); } };
const all = (list, f, m) => { const bad = list.map((x) => f(x)).filter(Boolean); ok(list.length > 0 && !bad.length, m + (bad.length ? ': ' + bad.slice(0, 6).join('; ') : ' (' + list.length + ')')); };
const PLAYS = FG.PLAYS, OPTS = PLAYS.flatMap((sc) => sc.o.map((o, i) => ({ sc, o, i, id: `${sc.id} ${o.k}${o.k === 'pass' ? o.to : ''}` })));
const D = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), RIM = [0, 5.25];

/* 1 */
ok(PLAYS.length >= 40, `1 at least forty plays (${PLAYS.length})`);
ok(new Set(PLAYS.map((p) => p.id)).size === PLAYS.length, '1 every play has its own id');
all(Object.keys(FG.CATS), (c) => PLAYS.filter((p) => p.c === c).length < 3 && c, '1 every category has three plays or more');
all(PLAYS, (p) => !FG.CATS[p.c] && p.id, '1 every play is in a category');
all(PLAYS, (p) => (p.o.length < 3 || p.o.length > 4) && p.id, '1 three or four options each');
all(PLAYS, (p) => p.o.filter((o) => o.g === 'best').length !== 1 && p.id, '1 exactly one best read each');
all(PLAYS, (p) => !p.o.some((o) => o.g === 'poor' || o.g === 'bad') && p.id, '1 and a read that is wrong');
all(OPTS, (x) => FG.GRADES.indexOf(x.o.g) < 0 && x.id, '1 every grade is one of the four');
all(PLAYS, (p) => { const k = p.o.map((o) => o.k + (o.to && o.k === 'pass' ? o.to : '')); return (new Set(k).size !== k.length || p.o.some((o) => !['pass', 'shoot', 'drive', 'hold'].includes(o.k)) || p.o.some((o) => o.k === 'pass' && !(o.to >= 1 && o.to <= 4))) && p.id; }, '1 no two options are the same press');
all(OPTS, (x) => !(x.o.t && x.o.w && /[.?]$/.test(x.o.w)) && x.id, '1 every option has its name and its line in the breakdown');
all(PLAYS, (p) => { const n = (p.why.match(/[.?!](\s|$)/g) || []).length; return (!p.n || n < 1 || n > 4) && p.id + ' ' + n; }, '1 every play has its read, in a few short sentences');
all(OPTS.filter((x) => x.o.k === 'hold'), (x) => (!x.o.rl || x.o.rl.length > 9 || !['win', 'foul', 'foul0', 'last', 'new', 'vio', 'strip'].includes(x.o.e)) && x.id, '1 a hold says what its button reads and how it ends');
{ const n = {}; PLAYS.forEach((p) => { const k = p.o[FG.bestOf(p)].k; n[k] = (n[k] || 0) + 1; }); ok(['pass', 'shoot', 'drive', 'hold'].every((k) => n[k] >= 4) && n.pass < PLAYS.length * 0.6, '1 the right answer is not always the same press ' + JSON.stringify(n)); }

/* 2 */
const seg = (p, a, b) => { const l = D(a, b) ** 2 || 1, u = Math.max(0, Math.min(1, ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / l)); return [D(p, [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]), u]; };
const zone = (p) => SIM.zoneOf({ x: p[0], y: p[1] });
const facts = ({ sc, o }) => {
  const Q = FG.spots(sc), you = Q.off[0], gap = (m) => Math.min(...Q.def.map((d) => D(d, m)));
  if (o.k === 'shoot') return { gap: gap(you), zone: zone(you) };
  if (o.k === 'drive') { const to = o.to; return { path: Math.min(...Q.def.map((d, i) => { const s = seg(d, you, to); return i === o.beat || s[1] <= 0.05 ? 99 : s[0]; })) }; }
  const m = Q.off[o.to], land = o.at ? [m[0] + (o.at[0] - m[0]) * 0.55, m[1] + (o.at[1] - m[1]) * 0.55] : m;
  return { gap: gap(m), at: o.at ? gap(o.at) : null, zone: zone(o.at || m), lane: o.lob ? 99 : Math.min(...Q.def.map((d) => { const s = seg(d, you, land); return s[1] > 0.12 && s[1] < 0.93 ? s[0] : 99; })) };
};
all(PLAYS, (p) => { const Q = FG.spots(p), a = Q.off.concat(Q.def); let bad = ''; a.forEach((m, i) => { if (Math.abs(m[0]) > 25 || m[1] < 0 || m[1] > 47) bad = 'off the floor'; a.forEach((n, j) => { if (j > i && D(m, n) < 2) bad = `${i} on ${j}`; }); }); return bad && p.id + ' ' + bad; }, '2 ten men on the floor and nobody standing on anybody');
all(OPTS.filter((x) => x.o.g === 'best' && x.o.k === 'pass'), (x) => { const f = facts(x), clear = f.at != null ? Math.max(f.at, f.gap) : f.gap; return (f.lane < 1.8 || clear < (x.o.at ? 3.4 : 9)) && `${x.id} lane ${f.lane.toFixed(1)} clear ${clear.toFixed(1)}`; }, '2 the best pass has a lane and a man nobody is on');
all(OPTS.filter((x) => x.o.g === 'best' && x.o.k === 'shoot'), (x) => { const f = facts(x); return f.gap < 6 && `${x.id} ${f.gap.toFixed(1)}`; }, '2 the best shot is open');
all(OPTS.filter((x) => x.o.g === 'best' && x.o.k === 'drive'), (x) => { const f = facts(x); return f.path < 3.3 && `${x.id} ${f.path.toFixed(1)}`; }, '2 the best drive has a clear path');
all(OPTS.filter((x) => (x.o.g === 'poor' || x.o.g === 'bad') && x.o.k === 'pass'), (x) => { const f = facts(x); return !(x.o.sit || x.o.by != null || f.gap <= 5.5 || (f.at != null && f.at <= 4.5) || f.lane < 1.8) && `${x.id} gap ${f.gap.toFixed(1)}`; }, '2 a pass marked down is covered, in traffic, or wrong for the score');
all(OPTS.filter((x) => (x.o.g === 'poor' || x.o.g === 'bad') && x.o.k === 'shoot'), (x) => { const f = facts(x); return !(x.o.sit || f.gap <= 5.5) && `${x.id} ${f.gap.toFixed(1)}`; }, '2 and so is a shot');
all(OPTS.filter((x) => (x.o.g === 'poor' || x.o.g === 'bad') && x.o.k === 'drive'), (x) => !(x.o.sit || x.o.by != null) && x.id, '2 and a drive marked down has a man who stops it');
all(OPTS.filter((x) => /\bthree\b/i.test(x.o.t) && x.o.k !== 'hold'), (x) => facts(x).zone !== 'three' && x.id, '2 an option called a three is behind the line');
all(PLAYS.filter((p) => p.mar === -3 && p.clock < 10), (p) => { const i = FG.bestOf(p); return facts({ sc: p, o: p.o[i] }).zone !== 'three' && p.id; }, '2 down three with no time, the best read is a three');
all(PLAYS.filter((p) => p.mar > 0), (p) => p.o.some((o) => o.k === 'shoot' && o.g !== 'bad') && p.id, '2 with a lead late, a quick shot is never a good idea');

/* 3 */
const before = PLAYS.flatMap((p) => [p.b].concat(p.o.filter((o) => o.tag).map((o) => o.tag))), after = PLAYS.flatMap((p) => [p.n, p.why].concat(p.o.flatMap((o) => [o.t, o.w])));
all(before.concat(after), (s) => /\b(left|right) (side|corner|wing|hand)\b|\bto (his|your|the) (left|right)\b/i.test(s) && s, '3 no side of the floor is named, because a play can be mirrored');
all(before.concat(after), (s) => /\d/.test(s) && s, '3 no number is typed: the clock and the lead come from the play');
all(PLAYS, (p) => { const t = [p.b, p.why].map((s) => FG.say(p, s)).join(' '); return /[{}]/.test(t) && p.id; }, '3 every token is filled');
all(PLAYS.filter((p) => p.game && p.mar != null), (p) => !(p.mar === 0 ? /tied/i.test(p.b) : p.mar > 0 ? /up \{lead\}/i.test(p.b) : /down \{lead\}/i.test(p.b)) && p.id, '3 the brief says the score the play has');
all(before, (s) => /\bopen\b|\bcovered\b|\bbest\b/i.test(s) && s, '3 nothing before the decision says who is open');
all(PLAYS.flatMap((p) => p.o).filter((o) => o.p !== 1), (o) => /\b(scored|(it|that) (went in|dropped)|easy two|tied it)\b/i.test(o.w) && o.w, '3 no line says it went in when it might not have');
all(before.concat(after), (s) => [8211, 8212].some((c) => s.includes(String.fromCharCode(c))) && s, '3 no dashes');
all(OPTS.filter((x) => x.o.tag), (x) => x.o.tag.length > 12 && x.o.tag, '3 a name tag fits over a man on a phone');

/* 4 */
{
  const d0 = FG.dayOf(Date.UTC(2026, 11, 24, 12)), days = []; for (let i = 0; i < 420; i++) days.push(d0 + i);
  const sets = days.map((d) => FG.deal(d));
  delete require.cache[require.resolve('./engine.js')];
  const again = require('./engine.js'), back = days.slice().reverse().filter((_, i) => i % 7 === 0);
  all(back, (d) => again.deal(d).join() !== FG.deal(d).join() && d, '4 a day deals the same five however it is asked for');
  /* midnight in New York is 05:00 UTC in winter and 04:00 in summer */
  const at = (...a) => FG.dayOf(Date.UTC(...a));
  ok(at(2026, 11, 24, 5) === d0 && at(2026, 11, 25, 4, 59, 59) === d0 && at(2026, 11, 25, 5) === d0 + 1, '4 the day turns at midnight Eastern, in winter');
  ok(at(2026, 6, 5, 3, 59, 59) === at(2026, 6, 4, 12) && at(2026, 6, 5, 4) === at(2026, 6, 4, 12) + 1, '4 and in summer');
  ok(FG.isoOf(d0) === '2026-12-24' && FG.numOf('2026-12-24') === d0 && FG.numberOf(d0) === 24, '4 the day is the calendar date, and its number did not move');
  all(Array.from({ length: 800 }, (_, i) => d0 - 400 + i), (d) => { const a = FG.startOf(d), b = FG.nextAt(d), h = (b - a) / 36e5; return (FG.dayOf(a) !== d || FG.dayOf(a - 1) !== d - 1 || FG.dayOf(b - 1) !== d || FG.dayOf(b) !== d + 1 || h < 23 || h > 25) && FG.isoOf(d); }, '4 the countdown ends on the second the day does, the two clock changes a year included');
  const H = require('../hoops/economy.js');
  all(Array.from({ length: 600 }, (_, i) => Date.UTC(2026, 0, 1) + i * 17.3 * 36e5), (t) => { const d = FG.isoOf(FG.dayOf(t)); return d !== H.dayOf(t) && d; }, '4 it is the same day the dailies in hoops are on, by their own helper');
  all(sets, (s) => (s.length !== FG.N || new Set(s).size !== FG.N) && s.join(), '4 five different plays a day');
  all(sets, (s) => new Set(s.map((id) => FG.byId(id).c)).size < FG.N && s.join(), '4 from five categories');
  all(days.slice(7), (d, i) => { const seen = new Set(sets.slice(d - d0 - 6, d - d0).flat()); return sets[d - d0].some((id) => seen.has(id)) && d; }, '4 nothing comes back inside seven days');
  ok(new Set(sets.slice(0, 30).flat()).size === PLAYS.length, '4 a month deals every play in the book');
  ok(sets.every((s) => !s.slice(0, -1).some((id) => FG.byId(id).c === 'end')), '4 the end of a game is the end of the day');
  all([0, -5, d0 - 400, 60000], (d) => FG.deal(d).length !== FG.N && d, '4 a phone with a broken clock still gets five');
}

/* 5 */
{
  const day = 20811, set = FG.deal(day); let st = FG.clean(null);
  const file = (id, o) => FG.file(st, day, id, o, 900);
  ok(file(set[1], 0).err === 'order', '5 the plays are answered in order');
  let r = file(set[0], 0); st = r.st;
  ok(!r.err && st.days[day].p.length === 1, '5 an answer is kept');
  ok(file(set[0], 1).err === 'order' && st.days[day].p[0][1] === 0, '5 and cannot be given again');
  ok(file(set[1], 9).err === 'option', '5 an option that is not there is refused');
  for (let i = 1; i < 5; i++) st = file(set[i], FG.bestOf(FG.byId(set[i]))).st;
  const s = st.days[day].s, before = JSON.stringify(st);
  ok(st.days[day].done === 1 && st.log[day] === s && s === FG.scoreOf(st.days[day].p), '5 five answers finish the day and file its score');
  ok(set.every((id) => file(id, 0).err === 'done') && JSON.stringify(st) === before, '5 a finished day takes nothing more');
  ok(!FG.file(st, day + 1, FG.deal(day + 1)[0], 0, 900).err, '5 and tomorrow is open');
  const held = FG.clean({ days: { [day + 1]: { set: ['pnr_drop', 'clk_early', 'end_up2'], p: [], done: 0 } } });
  ok(FG.today(held, day + 1).set[0] === 'pnr_drop', '5 a day already started keeps the plays it was dealt');
  const log = (l) => FG.streak({ days: {}, log: l }, day);
  ok(log({ [day]: 80, [day - 1]: 60, [day - 2]: 90 }).cur === 3 && log({ [day - 1]: 60, [day - 2]: 90 }).cur === 2 && log({ [day - 2]: 90 }).cur === 0 && log({ [day - 2]: 90 }).best === 90, '5 the streak counts days in a row and is alive until today is missed');
  /* THE CHANGEOVER. The day used to turn at midnight UTC, so somebody who plays at
     eight in the evening Eastern had already filed the next date's day. */
  ok(log({ [day + 1]: 85, [day]: 80, [day - 1]: 60 }).cur === 3 && log({ [day + 1]: 85, [day]: 80 }).cur === 2, '5 a day filed the evening the clock moved still counts in the streak');
  { let e = FG.clean(null); FG.deal(day + 1).forEach((id) => { e = FG.file(e, day + 1, id, 0, 900).st; });
    ok(FG.today(e, day + 1).done && FG.file(e, day + 1, FG.deal(day + 1)[0], 0, 900).err === 'done' && !FG.today(e, day).done, '5 and when its date comes round it is done, not played again'); }
  ok(FG.clean('junk').days && FG.clean({ days: 3, log: [] }).log, '5 a broken save opens as an empty one');
}

/* 6 */
{
  const t = FG.THINK;
  ok(FG.points('best', 0, t) * FG.N === 100, '6 five best reads, made fast, are 100');
  ok(FG.letter(FG.READ.best * FG.N) === 'A' && FG.letter(100) === 'A+' && FG.letter(0) === 'F', '6 five best reads are an A however slow');
  ok(['poor', 'bad', 'late'].every((g) => FG.points(g, 0, t) === FG.READ[g]), '6 a fast wrong read earns nothing for being fast');
  ok(FG.READ.best > FG.READ.fine + FG.SPEED && FG.READ.fine > FG.READ.poor && FG.READ.poor > FG.READ.bad && FG.READ.late === 0, '6 a slow best read beats a fast fine one');
  let last = 99; const down = []; for (let ms = 0; ms <= t * 1000; ms += 250) { const s = FG.speedPts(ms, t); down.push(s <= last && s >= 0 && s <= FG.SPEED && Number.isInteger(s)); last = s; }
  ok(down.every(Boolean) && last === 0 && FG.speedPts(500, t) === FG.SPEED, '6 speed only ever falls, in whole points, to nothing at the buzzer');
  ok(FG.LETTERS.every((l, i, a) => !i || l[1] < a[i - 1][1]) && FG.LETTERS[FG.LETTERS.length - 1][1] === 0, '6 the letters go down in order');
  ok(FG.gradeOf(['pnr_drop', -1, 0, 0]) === 'late', '6 no answer is too slow');
}

/* 7 */
const runIt = (sc, i, day) => {
  const st = P.start(FG.specFor(sc, day || 20811)); let n = 0, off = '';
  while (!st.end && !(st.over && st.over.t > 0.3) && n++ < 3000) {
    P.step(st, st.phase === 'read' && i >= 0 && st.readT > 0.3 ? { pick: i } : {});
    st.off.concat(st.def).forEach((m) => { if (!isFinite(m.x + m.y) || Math.abs(m.x) > 27 || m.y < -1 || m.y > 48) off = 'off the floor'; });
  }
  const e = st.end;
  return { st, done: !!(st.end || st.over), off, how: e ? e.kind + ':' + (e.how || e.zone) : 'over:' + (st.over && st.over.how), made: !!(e && P.answerOf(null, st).made), secs: st.t - st.lead - st.ms / 1000 };
};
{
  const runs = OPTS.map((x) => ({ x, r: runIt(x.sc, x.i) }));
  all(runs, ({ x, r }) => (!r.done || r.off || r.secs > 4.2) && `${x.id} ${r.how} ${r.off}`, '7 every option runs to an end in a few seconds');
  all(runs.filter(({ x }) => x.o.g === 'best'), ({ x, r }) => /turnover|clock/.test(r.how) && x.id, '7 the best read never ends in a turnover');
  all(runs.filter(({ x }) => x.o.by != null), ({ x, r }) => r.how !== 'turnover:' + (x.o.how || 'picked') && `${x.id} ${r.how}`, '7 a man who should take it takes it');
  all(runs.filter(({ x }) => x.o.e === 'vio'), ({ x, r }) => r.how !== 'clock:clock' && x.id, '7 holding it with no time runs the clock out');
  all(runs.filter((_, i) => i % 5 === 0), ({ x, r }) => { const b = runIt(x.sc, x.i); return (b.how !== r.how || b.made !== r.made || b.st.off[1].x !== r.st.off[1].x) && x.id; }, '7 the same play the same day ends the same way');
  all(PLAYS, (p) => { const r = runIt(p, -1); return (!r.done || r.st.choice !== -1 || r.made) && p.id; }, '7 the decision clock running out ends it too');
  all(PLAYS, (p) => { const r = runIt(p, -1), t = FG.lateLine(p), h = FG.holdOf(p); return (r.how !== 'turnover:stripped' || !/never made the call/.test(t) || !/took it/.test(t) || /\byou held|too long|look was gone/i.test(t) || !!h !== / only counts if you press it\./.test(t) || (h && !t.includes(h.rl))) && `${p.id} ${r.how}`; }, '7 no call is told the same true way on every play: none was made, and they took it');
  ok(FG.points('late', 0, 5) === 0 && PLAYS.some((p) => p.o[FG.bestOf(p)].k === 'hold'), '7 and it is worth nothing even where the read is to hold it');
  all(runs.filter(({ r }) => /^turnover/.test(r.how)), ({ x }) => !/\b(he|his|they|two men|three men|five men|a big|the help)\b/i.test(x.o.w) && `${x.id}: ${x.o.w}`, '7 a choice that ends in a turnover is told by who stopped it');
  all(runs.filter(({ r }) => /^turnover/.test(r.how)), ({ x }) => /\b(a miss|it went in|got something|no time for that)\b/i.test(x.o.w) && `${x.id}: ${x.o.w}`, '7 and never as a shot, or as the clock');
  const inb = PLAYS.filter((p) => p.c === 'inb');
  all(inb, (p) => { let bad = ''; for (const day of [3, 4, 20811]) { const s = P.start(FG.specFor(p, day)); if (!s.inb) return p.id + ' has nobody throwing it in'; while (s.phase === 'lead') { if (s.clock !== p.clock) bad = `clock ${s.clock}`; const m = s.off[p.feed]; if (s.ball.at === p.feed && Math.abs(m.x) < 26) bad = `throws from ${m.x.toFixed(1)}`; P.step(s, {}); } if (s.clock !== p.clock || Math.abs(s.off[p.feed].x) > 24) bad = 'the read'; } return bad && p.id + ' ' + bad; }, '7 on an inbounds the clock waits for the catch, and the ball comes from out of bounds');
  all(PLAYS, (p) => { const s = P.start(FG.specFor(p, 3)); while (s.phase !== 'read') P.step(s, {}); for (let i = 0; i < 30; i++) P.step(s, {}); return s.clock !== p.clock && p.id; }, '7 the number in the brief is the number on the clock when you decide');
  all(PLAYS, (p) => { const m = P.movesOf(P.start(FG.specFor(p, 3))).map((x) => x.id), d = m.indexOf('burst'), h = m.indexOf('hold'), has = (k) => p.o.some((o) => o.k === k); return (d !== (has('drive') ? 0 : -1) || h !== (has('hold') ? 1 : -1)) && p.id + ' ' + m.join(); }, '7 Drive is always the first button and Hold or Reset the second, so neither changes keys');
  { const p = PLAYS[0], s = P.start(FG.specFor(p, 3, { used: 2000 })); while (s.phase !== 'read') P.step(s, {}); const at = s.readT; P.step(s, {}); P.step(s, { pick: 0 }); ok(at === 2 && s.ms >= 2000, '7 a read picked up again starts from the time it had used, and is graded on all of it');
    const z = P.start(FG.specFor(p, 3, { used: 99e3 })); while (z.phase !== 'read') P.step(z, {}); P.step(z, {}); ok(z.choice === -1 && z.ms === FG.thinkOf(p) * 1000, '7 and one with nothing left is over'); }
  let mk = 0, n = 0, mb = 0, nb = 0; for (let d = 0; d < 12; d++) OPTS.forEach((x) => { if (x.o.k === 'hold' || x.o.p != null || (d + x.i) % 3) return; const r = runIt(x.sc, x.i, 20811 + d); if (!/^shot/.test(r.how)) return; if (x.o.g === 'best') { n++; mk += r.made; } if (x.o.g === 'poor' || x.o.g === 'bad') { nb++; mb += r.made; } });
  ok(mk / n > 0.65 && mk / n < 0.95 && mb / nb < 0.35, `7 a good read usually pays and a bad one usually doesn't (${(100 * mk / n).toFixed(0)}% of ${n}, ${(100 * mb / nb).toFixed(0)}% of ${nb})`);
  const st = P.start(FG.specFor(PLAYS[0], 1)); while (st.phase !== 'read') P.step(st, { hold: true, sprint: true, pass: 1 });
  P.step(st, { sprint: true }); ok(st.phase === 'read' && st.choice == null, '7 a button held before the floor stops is not an answer');
  P.step(st, {}); P.step(st, { sprint: true }); ok(st.phase === 'play' && PLAYS[0].o[st.choice].k === 'drive', '7 and pressing it again is');
  const hint = PLAYS.filter((p) => p.o.filter((o) => o.k === 'pass').length > 1 && p.o[FG.bestOf(p)].k === 'pass');
  const led = hint.filter((p, i) => { const s = P.start(FG.specFor(p, 20811 + i)); return s.aim === p.o[FG.bestOf(p)].to; }).length;
  ok(led < hint.length * 0.7, `7 the man the stick rests on is not a hint (${led} of ${hint.length})`);
  all(PLAYS, (p) => { const s = P.start(FG.specFor(p, 3)); while (s.phase !== 'read') P.step(s, {}); const seen = new Set([1, 2, 3, 4].map((k) => P.openOf(s, s.off[k]) + ':' + P.laneSafe(s, k))); return seen.size !== 1 && p.id; }, '7 the court marks nobody as open and no lane as safe before you decide');
  all(PLAYS, (p) => { const s = P.start(FG.specFor(p, 3)); while (s.phase !== 'read') P.step(s, {}); const Q = FG.spots(p), f = s.spec.flip; return s.off.some((m, i) => D([m.x * f, m.y], Q.off[i]) > 0.6) && p.id; }, '7 the set arrives where the play says it does');
}

/* 8 */
{
  const day = 20811, set = FG.deal(day), d = { set, p: set.map((id, i) => [id, i === 2 ? -1 : FG.bestOf(FG.byId(id)), 900, i === 2 ? 0 : 20]), done: 1, s: 80 };
  const t = FG.shareText(d, day, 3, 'https://runthe.gg/floor-general/');
  const told = set.flatMap((id) => { const p = FG.byId(id); return [p.n, p.b, FG.CATS[p.c]].concat(p.o.flatMap((o) => [o.t, o.tag || p.n])); }).filter((s) => t.toLowerCase().includes(s.toLowerCase()));
  ok(!told.length && t.includes('80') && t.includes('3 days straight') && [...t.split('\n')[1]].length === 5, '8 the share is the score and five marks, no play and no answer ' + told.join());
}

/* 9 */
{
  const pin = (f) => Object.fromEntries([...fs.readFileSync(path.join(ROOT, f), 'utf8').matchAll(/src=["'](?:\/hoops\/)?([a-z0-9-]+\.js)\?v=(\d+)["']/g)].map((m) => [m[1], m[2]]));
  const mine = [...fs.readFileSync(path.join(HERE, 'index.html'), 'utf8').matchAll(/src="\/hoops\/([a-z0-9-]+\.js)\?v=(\d+)"/g)].map((m) => [m[1], m[2]]), theirs = pin('hoops/index.html');
  all(mine, ([f, v]) => theirs[f] !== v && `${f} is v${v} here and v${theirs[f]} in hoops/index.html`, '9 every script from hoops is asked for by the number hoops uses');
  ok(mine.length >= 4 && !fs.readdirSync(HERE).some((f) => ['possession.js', 'possession-ui.js', 'baller.js', 'sound.js'].includes(f)), '9 and none of them is a copy');
  /* a painter that starts leaning on another hoops file says so here, by name, before a blank court does */
  const SPARE = ['RTF_CAREER', 'RTF_CAREER_UI', 'RTF_PAGE', 'RTF_ENGINE', 'RTF_WARD', 'RTF_COURT', 'RTF_LIFE', 'RTF_KIT'];
  const src = (f) => fs.readFileSync(path.join(ROOT, 'hoops', f), 'utf8'), files = fs.readdirSync(path.join(ROOT, 'hoops')).filter((f) => f.endsWith('.js')), have = mine.map((m) => m[0]);
  const wants = [...new Set(have.flatMap((f) => [...src(f).matchAll(/\bRTF_[A-Z0-9_]+\b/g)].map((m) => m[0])))].filter((n) => !SPARE.includes(n));
  const from = (n) => files.find((f) => new RegExp('\\.' + n + '\\s*=[^=]').test(src(f)));
  all(wants, (n) => from(n) && !have.includes(from(n)) && `${n} is in hoops/${from(n)}, which floor-general/index.html does not load`, '9 everything the painter leans on is loaded');
  const font = (f) => [...new Set([...fs.readFileSync(path.join(ROOT, f), 'utf8').matchAll(/fonts\/([a-z0-9-]+\.woff2\?v=\d+)/g)].map((m) => m[1]))].sort().join();
  ok(font('floor-general/index.html') && font('floor-general/index.html') === font('hoops/index.html'), '9 the faces too');
  const spec = (k, s) => ({ kind: k, seed: s, you: { n: 'A', rt: { ath: 75, pla: 75, sho: 75, fin: 75, iq: 75, reb: 60, def: 70 }, pos: 'PG' }, mates: [1, 2, 3, 4].map(() => ({ n: 'B', ovr: 75 })), opp: 76, look: 'drop' });
  const play = (sim, k, s) => { const st = sim.start(spec(k, s)), bot = SIM.DKINDS[k] ? SIM.dbots.decent() : SIM.bots.decent(0.6); let n = 0; while (!st.end && n++ < 3000) sim.step(st, bot(st)); return JSON.stringify([st.end, st.t, st.off, st.def, sim.answerOf({ id: 'x' }, st)]); };
  all(['buzzer', 'poster', 'clutch', 'stop', 'steal'].flatMap((k) => [1, 2, 3].map((s) => [k, 's' + s])), ([k, s]) => play(P, k, s) !== play(SIM, k, s) && k, '9 with no driver the simulation plays exactly as it does in hoops');
}

/* 11 */
const API = await import('../functions/_floor-general/api.js');
/* what 204 does, in memory: supabase/test/floor_general_board_test.sql holds the real one to the same */
function memory(){
  const rows = [], names = {};
  const place = (day, u) => { const d = rows.filter((x) => x.day === day), m = d.find((x) => x.u === u); return { rank: 1 + d.filter((x) => x.score > m.score).length, players: d.length, row: m }; };
  return { rows, names, sent: [],
    async submit(u, day, picks, score, best){ this.sent.push([u, day, picks, score, best]); const had = rows.some((x) => x.u === u && x.day === day); if (!had) rows.push({ u, day, picks, score, best }); const p = place(day, u); return { taken: !had, score: p.row.score, best_reads: p.row.best, rank: p.rank, players: p.players, streak: 1, best: 1 }; },
    board(day, u){ const d = rows.filter((x) => x.day === day).sort((a, b) => b.score - a.score); return d.map((x) => ({ rank: 1 + d.filter((y) => y.score > x.score).length, username: names[x.u] || 'SwiftScout48', score: x.score, best_reads: x.best, mine: x.u === u, players: d.length })).filter((x, i) => i < 50 || x.mine); } };
}
{
  const now = Date.UTC(2026, 11, 24, 17), day = FG.dayOf(now), iso = '2026-12-24', set = FG.deal(day), best = set.map((id) => [id, FG.bestOf(FG.byId(id))]);
  const db = memory(), ask = (body, o) => API.handle(Object.assign({ method: 'POST', sub: 'score', uid: 'u1', body, now }, o), db);
  let r = await ask({ day: iso, picks: best, score: 9999, s: 9999, ms: [1, 1, 1, 1, 1], speed: 15, uid: 'u2', user_id: 'u2', username: 'somebody' });
  ok(r.status === 200 && r.json.score === FG.READ.best * FG.N && r.json.score === FG.BOARD_MAX && r.json.taken, '11 five best reads are ' + FG.BOARD_MAX + ', whatever score, time or name is sent with them');
  ok(db.sent.length === 1 && db.sent[0][0] === 'u1' && db.sent[0][4] === 5 && !JSON.stringify(db.sent).includes('9999') && !JSON.stringify(db.sent).includes('u2'), '11 the row is the session\'s account and the server\'s own number');
  r = await ask({ day: iso, picks: best.map((p) => [p[0], -1]) });
  ok(!r.json.taken && r.json.score === FG.BOARD_MAX, '11 a second go changes nothing');
  const mixed = set.map((id, i) => [id, i === 4 ? -1 : i % FG.byId(id).o.length]);
  r = await ask({ day: iso, picks: mixed }, { uid: 'u3' });
  ok(r.json.score === mixed.reduce((a, p) => a + FG.READ[FG.gradeOf(p)], 0) && r.json.score === FG.readsOf({ p: mixed }) && r.json.rank === 2, '11 the grade is the playbook\'s, and the place follows it');
  const n = db.sent.length, no = async (b, o, st, m) => { const x = await ask(b, o); ok(x.status === st && db.sent.length === n, '11 refused: ' + m + ' (' + x.status + ')'); };
  await no({ day: iso, picks: best }, { uid: null }, 401, 'nobody signed in');
  await no({ day: '2026-12-25', picks: FG.deal(day + 1).map((id) => [id, 0]) }, {}, 409, 'tomorrow');
  await no({ day: '2026-12-23', picks: FG.deal(day - 1).map((id) => [id, 0]) }, {}, 409, 'yesterday, at noon');
  await no({ day: iso, picks: FG.deal(day + 1).map((id) => [id, 0]) }, {}, 400, 'another day\'s plays');
  await no({ day: iso, picks: best.slice().reverse() }, {}, 400, 'the right plays in the wrong order');
  await no({ day: iso, picks: best.slice(0, 4) }, {}, 400, 'four answers');
  await no({ day: iso, picks: best.concat([best[0]]) }, {}, 400, 'six');
  for (const o of [9, -2, 1.5, '0', null]) await no({ day: iso, picks: [[set[0], o]].concat(best.slice(1)) }, {}, 400, 'an option that is not there, ' + JSON.stringify(o));
  for (const b of [null, 'x', [], { day: iso }, { day: 20811, picks: best }, { day: '2026-12-24; drop', picks: best }]) await no(b, {}, b && b.day === iso ? 400 : 409, 'a body like ' + JSON.stringify(b).slice(0, 30));
  await no({ day: iso, picks: best }, { method: 'GET' }, 405, 'a GET');
  await no({ day: iso, picks: best }, { sub: 'elsewhere' }, 404, 'any other path');
  const late = FG.startOf(day + 1);
  ok((await ask({ day: iso, picks: best }, { uid: 'u5', now: late + 60e3 })).status === 200 && (await ask({ day: iso, picks: best }, { uid: 'u6', now: late + FG.GRACE * 36e5 })).status === 409, '11 a run that went past midnight is taken for ' + FG.GRACE + ' hours and no longer');
  ok((await API.handle({ method: 'POST', sub: 'score', uid: 'u', body: { day: iso, picks: best }, now }, { submit: async () => { throw Object.assign(new Error('x'), { status: 404 }); } })).json.error === 'not open', '11 before the migration has run it says the board is not open');
  const req = (h) => new Request('https://runthe.gg/api/floor-general/score', { method: 'POST', headers: h }), env = { SUPABASE_URL: 'https://x.test', SUPABASE_SERVICE_ROLE: 'svc', SUPABASE_ANON: 'anon' };
  const who = (h, u) => API.verifyAccount(env, req(h), async () => ({ ok: !!u, json: async () => u }));
  ok(await who({ Authorization: 'Bearer t' }, { id: 'a', email: 'x@y.z' }) === 'a' && await who({ Authorization: 'Bearer t' }, { id: 'a', is_anonymous: true }) === null && await who({ Authorization: 'Bearer svc' }, { id: 'a' }) === null && await who({}, { id: 'a' }) === null && await who({ Authorization: 'Bearer t' }, null) === null, '11 the account is the one Supabase says the session is');
  ok(!API.sameOrigin(req({ Origin: 'https://elsewhere.test' })) && API.sameOrigin(req({ Origin: 'https://runthe.gg' })), '11 and only this site\'s own page may ask');
  const sql = fs.readFileSync(path.join(ROOT, 'supabase/204_floor_general_board.sql'), 'utf8'), code = sql.replace(/--.*$/gm, '');
  ok(/to service_role;/.test(code) && !/grant[^;]*floor_general_submit[^;]*(anon|authenticated|public)/i.test(code) && !/email/i.test(code) && !/grant[^;]*on (table )?public\.floor_general_(daily|streaks)/i.test(code), '11 the migration lets only the server write, and never touches an email');
  const files = ['account.js', 'ui.js', 'engine.js', 'court.js'].map((f) => fs.readFileSync(path.join(HERE, f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')).join('');
  ok(!/\bemail\b/i.test(files), '11 no email is read by the page');
}

/* 12 */
{
  const day = 20811, D = (n, at, o) => ({ set: FG.deal(day), p: FG.deal(day).slice(0, n).map((id) => [id, 0, 900, 10]), done: n === 5 ? 1 : 0, ...(n === 5 ? { s: 50, at } : {}), ...o });
  const st = (d, log) => ({ days: d, log: log || {} }), a = st({ [day]: D(5, 200, { s: 90 }), [day - 1]: D(5, 50) }, { [day]: 90, [day - 1]: 50 }), b = st({ [day]: D(5, 100, { s: 70 }), [day - 2]: D(5, 20) }, { [day]: 70, [day - 2]: 50, [day - 9]: 44 });
  const ab = FG.merge(a, b), ba = FG.merge(b, a);
  ok(FG.stable(ab) === FG.stable(ba) && FG.stable(FG.merge(ab, a)) === FG.stable(ab) && FG.stable(FG.merge(ab, ab)) === FG.stable(ab), '12 two devices come to the same record, whichever goes first, and again changes nothing');
  ok(ab.log[day] === 70 && ab.days[day].s === 70, '12 the day finished first is the one that stands');
  ok([day - 1, day - 2, day - 9].every((k) => ab.log[k] != null) && FG.streak(ab, day).cur === 3, '12 no day is lost, and the streak is both of theirs');
  ok(FG.merge(st({ [day]: D(5, 200) }, { [day]: 50 }), st({ [day]: D(3) })).days[day].done === 1 && FG.merge(st({ [day]: D(3) }), st({ [day]: D(1) })).days[day].p.length === 3, '12 a finished day beats one still going, and the further along of two');
  ok(FG.merge(st({}, { [day]: 90 }), st({}, { [day]: 60 })).log[day] === 60, '12 with only the scores left, the lower stands');
  const seq = [st({}), st({ [day - 1]: D(3) }), st({ [day - 1]: D(5, 1) }, { [day - 1]: 50 }), st({ [day - 1]: D(5, 1), [day]: D(1) }, { [day - 1]: 50 }), ab].map(FG.progress);
  ok(seq.every((x, i) => !i || x > seq[i - 1]) && FG.progress(ab) >= Math.max(FG.progress(a), FG.progress(b)) && seq[4] < 2 ** 31, '12 progress only grows, so the shelf never refuses a day further on ' + seq.join());
  const big = { days: {}, log: {} }; for (let i = 0; i < 900; i++) big.log[day - i] = 50; for (let i = 0; i < 40; i++) big.days[day - i] = D(5, i);
  ok(JSON.stringify(FG.pack(big)).length < 16000 && Object.keys(FG.pack(big).days).length === 3, '12 two years of days is a small save');
}

/* 14 */
/* the plays, their order and what they deal, as one fingerprint. Adding, taking out or
   moving a play changes everybody's day (CLAUDE.md), so it is a deliberate edit here */
const DEAL = '6766d5083227e06d';
const REALBOOK = require('./real.js'), SRC = JSON.parse(fs.readFileSync(path.join(HERE, 'real-sources.json'), 'utf8'));
const inPlay = (r) => new Set(r.o.map((o) => o.k + (o.to && o.k === 'pass' ? o.to : '')));
{
  const print = () => createHash('sha256').update(JSON.stringify([PLAYS.map((p) => p.id), Array.from({ length: 420 }, (_, i) => FG.deal(20811 + i))])).digest('hex').slice(0, 16);
  const bare = print();
  ok(bare === DEAL, `14 the playbook deals the days it always has (${bare})`);
  FG.shelve(REALBOOK);
  delete require.cache[require.resolve('./engine.js')];
  const fresh = require('./engine.js'); fresh.shelve(REALBOOK);
  ok(createHash('sha256').update(JSON.stringify([fresh.PLAYS.map((p) => p.id), Array.from({ length: 420 }, (_, i) => fresh.deal(20811 + i))])).digest('hex').slice(0, 16) === DEAL, '14 and with the real games loaded it deals the very same ones');
  const R = FG.REAL, RO = R.flatMap((sc) => sc.o.map((o, i) => ({ sc, o, i, id: `${sc.id} ${o.k}${o.k === 'pass' ? o.to : ''}` })));
  ok(R.length >= 12, `14 at least twelve real games (${R.length})`);
  ok(new Set(R.map((r) => r.id)).size === R.length && !R.some((r) => PLAYS.some((p) => p.id === r.id)), '14 each with an id of its own, none of them a daily play\'s');
  ok(new Set(R.map((r) => r.d8.slice(0, 3))).size >= 5 && new Set(R.map((r) => r.us)).size >= 8, '14 from five decades or more, and eight teams');
  /* the fields, and somebody who vouches for each */
  const DAY8 = /^(19|20)\d\d-\d\d-\d\d$/, NEED = ['date', 'game', 'at', 'fin', 'score', 'clock', 'who', 'no', 'did'];
  all(R, (r) => !(DAY8.test(r.d8) && r.gm && r.at && r.at.length === 3 && REALBOOK.TEAMS[r.us] && REALBOOK.TEAMS[r.op] && r.us !== r.op && r.q && r.s.length === 2 && r.fin.length === 2 && r.fin[0] !== r.fin[1] && r.who && Number.isInteger(r.no) && r.o[r.did] && ['said', 'near'].includes(r.ck) && r.real) && r.id, '14 every one has its date, its game, its building, its teams, both scores, its clock, its man and what he did');
  all(R, (r) => { const e = SRC.scenes[r.id]; return !(e && e.placed && e.sources.length && e.sources.every((s) => /^https:\/\/(en\.wikipedia\.org\/w\/index\.php\?title=[^&]+&oldid=\d{6,}|www\.wikidata\.org\/|archive\.org\/)/.test(s.url) && s.title && Object.keys(s.gives).length)) && r.id; }, '14 every one has its sources, each a page as it was read, and says which spots are ours');
  const says = (r, k) => SRC.scenes[r.id].sources.map((s) => s.gives[k]).filter(Boolean).join(' | ');
  all(R.flatMap((r) => NEED.concat(Object.keys(r.x || {})).map((k) => [r, k])), ([r, k]) => !says(r, k) && `${r.id} ${k}`, '14 and a source for every field and every number');
  all(Object.keys(SRC.scenes), (id) => !R.some((r) => r.id === id) && id, '14 and no source for a game that is not here');
  const nums = (t) => (t.match(/\d+(\.\d+)?/g) || []).map(Number), has = (t, n) => nums(t).includes(n);
  all(R, (r) => { const M = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'], [y, m, d] = r.d8.split('-'); return !(says(r, 'date').includes(`${M[+m - 1]} ${+d}`) && r.gm.includes(y) && SRC.scenes[r.id].sources.some((s) => (s.title + s.gives.date).includes(y) || s.url.includes('Shot'))) && r.id; }, '14 the date is the date the source gives');
  all(R, (r) => { const f = says(r, 'fin'), a = REALBOOK.TEAMS[r.us], b = REALBOOK.TEAMS[r.op]; return !(f.includes(`${a[0]} ${a[1]} ${r.fin[0]}`) && f.includes(`${b[0]} ${b[1]} ${r.fin[1]}`) && !!r.ot === /overtime/.test(f)) && `${r.id} ${f}`; }, '14 the final score is the source\'s, team by team, and so is the overtime');
  all(R, (r) => { const t = says(r, 'score'), [a, b] = r.s; return !(has(t, a) && has(t, b)) && `${r.id} ${t}`; }, '14 and the score when you have to decide');
  const WORDS = { 5: 'five', 7: 'seven' };
  all(R, (r) => { const t = says(r, 'clock'), n = nums(t); return !(r.ck === 'said' ? has(t, r.clock) || (WORDS[r.clock] && t.includes(WORDS[r.clock])) : n.length && Math.min(...n) <= r.clock && r.clock - Math.min(...n) <= 8 && (n.length < 2 || r.clock <= Math.max(...n))) && `${r.id} ${r.clock}: ${t}`; }, '14 the clock is the source\'s number, or "about" one it brackets');
  all(R, (r) => !(has(says(r, 'no'), r.no) && says(r, 'at').toLowerCase().includes(r.at[1].toLowerCase().split(' ')[0])) && r.id, '14 and so are his number and the town');
  all(R.flatMap((r) => Object.entries(r.x || {}).map(([k, v]) => [r, k, v])), ([r, k, v]) => !has(says(r, k), v) && `${r.id} ${k} ${v}: ${says(r, k)}`, '14 and every number told afterwards');
  /* the copy */
  const texts = (r) => [r.b, r.n, r.why, r.real].concat(r.o.flatMap((o) => [o.t, o.w, o.tag || '', o.rl || '']));
  all(R.flatMap((r) => texts(r).map((t) => [r, t])), ([r, t]) => /\d/.test(t) && `${r.id}: ${t}`, '14 no number is typed into the copy');
  all(R.flatMap((r) => texts(r).map((t) => [r, FG.say(r, t)])), ([r, t]) => /[{}]/.test(t) && `${r.id}: ${t}`, '14 and every token is filled');
  all(R, (r) => { const t = texts(r).join(' '); return Object.keys(r.x || {}).some((k) => !t.includes(`{${k}}`)) && r.id; }, '14 and no number is kept that nothing says');
  all(R.flatMap((r) => [r.b].concat(r.o.filter((o) => o.tag).map((o) => o.tag))), (t) => /\bopen\b|\bcovered\b|\bbest\b/i.test(t) && t, '14 nothing before the decision says who is open');
  all(R, (r) => { const n = (r.real.replace(/J\. R\./, 'JR').match(/[.?!](\s|$)/g) || []).length; return (n < 2 || n > 4) && `${r.id} ${n}`; }, '14 what happened is a few short sentences');
  all(R, (r) => { return !r.who.split(' ').some((w) => r.real.includes(w)) && r.id; }, '14 and it says his name');
  all(RO.filter((x) => x.o.p !== 1), (x) => /\b(scored|(it|that) (went in|dropped)|easy two|tied it)\b/i.test(x.o.w) && x.id, '14 no line says your shot went in when it might not have');
  all(R, (r) => { const b = r.at[2]; return (!/^[A-Z ]{3,16}$/.test(b)) && b; }, '14 the words on the boards fit on them');
  /* the grade */
  all(R, (r) => (r.o.length < 3 || r.o.length > 4 || inPlay(r).size !== r.o.length || r.o.filter((o) => o.g === 'best').length !== 1 || r.o.some((o) => !FG.GRADES.includes(o.g) || !o.w || !o.t) || r.o.some((o) => o.tag && o.tag.length > 12)) && r.id, '14 three or four options, exactly one best read');
  const kinds = {}; R.forEach((r) => { const k = r.o[FG.bestOf(r)].k; kinds[k] = (kinds[k] || 0) + 1; });
  ok(['pass', 'shoot', 'drive', 'hold'].every((k) => kinds[k] >= 2), '14 the right answer is not always the same press ' + JSON.stringify(kinds));
  ok(R.some((r) => r.o[r.did].g !== 'best'), '14 and what the great man did is not always it');
  /* the picture, held to what section 2 holds a play to */
  all(R, (p) => { const Q = FG.spots(p), a = Q.off.concat(Q.def); let bad = ''; a.forEach((m, i) => { if (Math.abs(m[0]) > 25 || m[1] < 0 || m[1] > 47) bad = 'off the floor'; a.forEach((n, j) => { if (j > i && D(m, n) < 2) bad = `${i} on ${j}`; }); }); return bad && p.id + ' ' + bad; }, '14 ten men on the floor and nobody standing on anybody');
  all(RO.filter((x) => x.o.g === 'best' && x.o.k === 'pass'), (x) => { const f = facts(x), clear = f.at != null ? Math.max(f.at, f.gap) : f.gap; return (f.lane < 1.8 || clear < (x.o.at ? 3.4 : 9)) && `${x.id} lane ${f.lane.toFixed(1)} clear ${clear.toFixed(1)}`; }, '14 the best pass has a lane and a man nobody is on');
  all(RO.filter((x) => x.o.g === 'best' && x.o.k === 'shoot'), (x) => { const f = facts(x); return (x.o.tight ? f.gap > 5.5 || f.gap < 2 : f.gap < 6) && `${x.id} ${f.gap.toFixed(1)}`; }, '14 the best shot is open, or says that the real one was not');
  all(RO.filter((x) => x.o.tight), (x) => (x.o.g !== 'best' || x.sc.clock > 5 || x.sc.o.some((o, i) => o.k === 'pass' && !o.sit && facts({ sc: x.sc, o }).gap > 5.5)) && x.id, '14 and that is only late, with nobody any freer to throw it to');
  all(RO.filter((x) => x.o.g === 'best' && x.o.k === 'drive'), (x) => { const f = facts(x); return f.path < 3.3 && `${x.id} ${f.path.toFixed(1)}`; }, '14 the best drive has a clear path');
  all(RO.filter((x) => (x.o.g === 'poor' || x.o.g === 'bad') && x.o.k === 'pass'), (x) => { const f = facts(x); return !(x.o.sit || x.o.by != null || f.gap <= 5.5 || f.lane < 1.8) && `${x.id} gap ${f.gap.toFixed(1)}`; }, '14 a pass marked down is covered, in traffic, or wrong for the clock');
  all(RO.filter((x) => (x.o.g === 'poor' || x.o.g === 'bad') && x.o.k === 'shoot'), (x) => { const f = facts(x); return !(x.o.sit || f.gap <= 5.5) && `${x.id} ${f.gap.toFixed(1)}`; }, '14 and so is a shot');
  all(RO.filter((x) => (x.o.g === 'poor' || x.o.g === 'bad') && x.o.k === 'drive'), (x) => !(x.o.sit || x.o.by != null) && x.id, '14 and a drive marked down has a man who stops it');
  all(RO.filter((x) => /\bthree\b/i.test(x.o.t) && x.o.k !== 'hold'), (x) => facts(x).zone !== 'three' && x.id, '14 an option called a three is behind the line');
  all(R.filter((p) => p.s[0] - p.s[1] === -3), (p) => facts({ sc: p, o: p.o[FG.bestOf(p)] }).zone !== 'three' && p.id, '14 down three late, the best read is a three');
  all(R.filter((r) => r.x && r.x.dist && /^(shoot|pass)$/.test(r.o[r.did].k)), (r) => { const Q = FG.spots(r), o = r.o[r.did], d = D(Q.off[o.k === 'pass' ? o.to : 0], RIM); return Math.abs(d - r.x.dist) > 1.5 && `${r.id} ${d.toFixed(1)} of ${r.x.dist}`; }, '14 a shot whose length is on record is taken from that far out');
  all(R.filter((r) => r.s[0] > r.s[1]), (r) => (r.o[FG.bestOf(r)].k !== 'hold' || r.o.some((o) => o.k === 'shoot' && o.g !== 'bad')) && r.id, '14 with the lead, the read is to keep it');
  /* it runs */
  const runs = RO.map((x) => ({ x, r: runIt(x.sc, x.i) }));
  all(runs, ({ x, r }) => (!r.done || r.off || r.secs > 4.2) && `${x.id} ${r.how} ${r.off} ${r.secs.toFixed(1)}`, '14 every option of every real game runs to an end');
  all(runs.filter(({ x }) => x.o.g === 'best'), ({ x, r }) => /turnover|clock/.test(r.how) && `${x.id} ${r.how}`, '14 the best read never ends in a turnover');
  all(runs.filter(({ x }) => x.o.by != null), ({ x, r }) => r.how !== 'turnover:' + (x.o.how || 'picked') && `${x.id} ${r.how}`, '14 a man who should take it takes it');
  all(runs.filter(({ x }) => x.o.e === 'vio'), ({ x, r }) => r.how !== 'clock:clock' && x.id, '14 holding it with no time runs the clock out');
  all(R, (p) => { const r = runIt(p, -1); return (!r.done || r.st.choice !== -1 || r.how !== 'turnover:stripped') && p.id; }, '14 and making no call ends it too');
  all(R, (p) => { const s = P.start(FG.specFor(p, 3, { flip: 1 })); while (s.phase !== 'read') P.step(s, {}); return s.clock !== p.clock && p.id; }, '14 the clock you decide on is the one in the brief');
  all(R, (p) => { const m = P.movesOf(P.start(FG.specFor(p, 3))).map((x) => x.id), d = m.indexOf('burst'), h = m.indexOf('hold'), any = (k) => p.o.some((o) => o.k === k); return (d !== (any('drive') ? 0 : -1) || h !== (any('hold') ? 1 : -1)) && p.id; }, '14 on the same keys as the daily');
  /* the record */
  const day = 20811, a = R[0].id, was = FG.file(null, day, FG.deal(day)[0], 0, 900).st; let st = FG.fileReal(was, a, 0, 900, 5, 100).st;
  ok(FG.stable(st.days) === FG.stable(was.days) && FG.stable(st.log) === FG.stable(was.log) && FG.filmOf(st).seen === 1, '14 an answer is kept, and the day and the streak never hear of it');
  ok(FG.fileReal(st, a, 1, 900).err === 'done' && FG.fileReal(st, PLAYS[0].id, 0, 900).err === 'scene' && FG.fileReal(st, R[1].id, 9, 900).err === 'option' && FG.file(st, day, a, 0, 900).err === 'order', '14 the first answer stands, a daily play cannot be filed here, nor one of these in a day');
  const two = FG.fileReal(FG.fileReal(null, a, 2, 900, 5, 50).st, R[1].id, 0, 900, 5, 60).st, m1 = FG.merge(st, two), m2 = FG.merge(two, st);
  ok(FG.stable(m1) === FG.stable(m2) && m1.film[a][0] === 2 && Object.keys(m1.film).length === 2 && FG.progress(m1) >= Math.max(FG.progress(st), FG.progress(two)) && FG.stable(FG.pack(m1).film) === FG.stable(m1.film) && !FG.empty(two), '14 two devices agree on it, and the account carries it');
  /* history: its own mark and its own points, and the read is still the read */
  const H = FG.HISTORY, score = (r, i, ms) => FG.realPoints(r, i, ms, FG.thinkOf(r)) + (FG.madeHistory(r, i) ? H : 0), slow = 1e6, off = R.filter((r) => r.o[r.did].g !== 'best'), low = Math.min(...R.map((r) => score(r, FG.bestOf(r), slow)));
  ok(Number.isInteger(H) && H >= 3 && off.length === 6, `14 history is worth ${H}, and on ${off.length} of them it was not the best read`);
  all(off, (r) => { const g = FG.READ[r.o[r.did].g]; return [0, 1000, 2500, slow].some((ms) => { const s = score(r, r.did, ms); return s !== g + H || s >= score(r, FG.bestOf(r), slow) || s <= FG.points(r.o[r.did].g, ms, FG.thinkOf(r)); }) && `${r.id} ${score(r, r.did, 0)}`; }, '14 there it beats the same grade without it, and the fastest is still under the slowest best read');
  ok(FG.GRADES.filter((g) => g !== 'best').every((g) => FG.READ[g] + H < FG.READ.best) && low >= FG.READ.best, '14 and that holds for any grade there is');
  all(R.filter((r) => r.o[r.did].g === 'best'), (r) => score(r, r.did, 0) !== FG.READ.best + FG.SPEED + H && r.id, '14 where history was the best read he gets both');
  all(RO, (x) => { const m = FG.marksOf(FG.fileReal(null, x.sc.id, x.i, 900, 5, 1).st, x.sc.id); return ((m.history === 'first') !== (x.i === x.sc.did) || (m.best === 'first') !== (x.o.g === 'best') || m.pts !== score(x.sc, x.i, 900) || FG.gradeOf([x.sc.id, x.i]) !== x.o.g) && x.id; }, '14 the mark is there when the call is his and only then, and no grade moves for it');
  ok(R.every((r) => { const m = FG.marksOf(FG.fileReal(null, r.id, -1, 900, 5, 1).st, r.id); return !m.best && !m.history && m.pts === 0; }), '14 no call is no mark and no points');
  { const r = off[0], bi = FG.bestOf(r), other = r.o.findIndex((o, i) => i !== bi && i !== r.did), s0 = FG.fileReal(null, r.id, other, 900, 5, 1).st, p0 = FG.filmOf(s0).pts;
    const s1 = FG.replayReal(s0, r.id, r.did), s2 = FG.replayReal(s1.st, r.id, bi), s3 = FG.replayReal(s2.st, r.id, bi), m = FG.marksOf(s2.st, r.id);
    ok(s1.got === FG.MARK.history && s2.got === FG.MARK.best && !s3.got && m.best === 'replay' && m.history === 'replay' && m.first === other && FG.filmOf(s2.st).pts === p0 && FG.stable(s2.st.film[r.id].slice(0, 4)) === FG.stable(s0.film[r.id].slice(0, 4)), '14 a replay picks up the marks he is missing, never a point, and the first answer is not moved');
    ok(FG.replayReal(null, r.id, bi).err && FG.replayReal(s0, r.id, 9).err && !FG.replayReal(s0, r.id, other).got, '14 and only on one he has answered, for a call that earns it');
    ok(FG.progress(s0) < FG.progress(s1.st) && FG.progress(s1.st) < FG.progress(s2.st) && FG.progress({ film: Object.fromEntries(R.map((q) => [q.id, [0, 1, 1, 1, 3]])) }) === R.length * 3 && R.length * 3 <= 63, '14 the account knows a mark is further on');
    const a2 = s1.st, b2 = FG.replayReal(s0, r.id, bi).st, ab = FG.merge(a2, b2), c2 = FG.fileReal(null, r.id, r.did, 900, 5, 9).st, late2 = FG.merge(s0, c2);
    ok(FG.stable(ab) === FG.stable(FG.merge(b2, a2)) && FG.marksOf(ab, r.id).best === 'replay' && FG.marksOf(ab, r.id).history === 'replay' && FG.stable(late2) === FG.stable(FG.merge(c2, s0)) && FG.marksOf(late2, r.id).first === other && FG.marksOf(late2, r.id).history === 'replay' && FG.filmOf(late2).pts === p0 && FG.stable(FG.merge(ab, ab)) === FG.stable(ab), '14 two devices keep every mark, and the first answer is the one that scores'); }
  ok(FG.boardOf(day, FG.deal(day).map((id, i) => [i ? id : a, 0])) === null && !/real\.js|shelve/.test(fs.readFileSync(path.join(ROOT, 'functions/_floor-general/api.js'), 'utf8')), '14 the board\'s server has never heard of them and takes none');
}

/* 10 */
if (!QUICK) {
  const pw = (() => { try { return require('playwright'); } catch (e) { return createRequire('/opt/node22/lib/node_modules/')('playwright'); } })();
  const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
  const b = await pw.chromium.launch();
  for (const [w, h] of [[390, 844], [1440, 900]]) {
    const phone = w < 800, ctx = await b.newContext({ viewport: { width: w, height: h }, hasTouch: phone, isMobile: phone }), page = await ctx.newPage(), boom = [], out = [], miss = [];
    const T = (m) => `10 ${w}: ${m}`;
    page.on('pageerror', (e) => boom.push(String(e).slice(0, 200)));
    await page.route('**/*', async (r) => {
      const u = new URL(r.request().url()); if (u.hostname === 'cdn.jsdelivr.net' && /supabase-js/.test(u.pathname)) return r.abort(); if (u.hostname !== 'local.test') { out.push(u.href); return r.abort(); }
      let f = path.join(ROOT, decodeURIComponent(u.pathname)); if (f.endsWith('/')) f += 'index.html';
      if (!fs.existsSync(f)) { miss.push(u.pathname); return r.fulfill({ status: 404, body: '' }); }
      return r.fulfill({ status: 200, contentType: TYPES[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) });
    });
    const shot = async (n) => { if (process.env.SHOT) await page.screenshot({ path: `${process.env.SHOT}-${n}-${w}.png` }); };
    const state = () => page.evaluate(() => { const s = FG_UI._state(); return s && { screen: s.screen, i: s.i, sc: s.sc, phase: s.live ? s.live.st.phase : null, choice: s.live ? s.live.st.choice : null }; });
    const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem(FG.KEY) || 'null'));
    const wide = () => page.evaluate(() => [...document.querySelectorAll('#app *')].filter((e) => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width && s.visibility !== 'hidden' && (r.right > innerWidth + 1 || r.left < -1) && !e.closest('.fg-court') && !e.matches('canvas'); }).map((e) => e.className || e.tagName).slice(0, 3));
    const small = () => page.evaluate(() => { const n = []; const t = document.createTreeWalker(document.querySelector('#app'), NodeFilter.SHOW_TEXT); let x; while ((x = t.nextNode())) { const p = x.parentElement; if (!x.textContent.trim() || p.closest('.fg-court,[hidden]') || !p.getBoundingClientRect().width) continue; if (parseFloat(getComputedStyle(p).fontSize) < 10) n.push(x.textContent.trim().slice(0, 20)); } return n; });
    /* the day is pinned, so the walk is the same walk every day */
    await page.addInitScript(() => { const t0 = Date.UTC(2026, 11, 24, 12), r0 = Date.now(); const now = Date.now.bind(Date); Date.now = () => t0 + (now() - r0); });
    const load = async () => { await page.goto('http://local.test/floor-general/'); await page.waitForSelector('#app [data-first]'); };
    await load(); await page.waitForTimeout(500);
    ok((await state()).screen === 'door' && await page.evaluate(() => !document.querySelector('.fg-how').open), T('it opens on the door, with nothing explained until asked'));
    ok(!(await wide()).length && !(await small()).length, T('the door fits and reads'));
    await shot('door');
    await page.click('.fg-how summary');
    ok(await page.evaluate(() => { const t = document.querySelector('.fg-how').textContent; return FG.GRADES.every((g) => t.includes(FG.READ[g] + ' points')) && t.includes(String(FG.SPEED)); }), T('how it is graded is the numbers the engine uses'));
    const set = await page.evaluate(() => FG.deal(FG.dayOf()));
    const toRead = async () => { await page.waitForSelector('.fg-brief [data-go]'); await page.click('.fg-brief [data-go]'); await page.waitForFunction(() => { const s = FG_UI._state(); return s.live && s.live.st.phase === 'read' && s.live.st.free; }, null, { timeout: 30000 }); };
    const press = async (sel) => { const r = await page.locator(sel).boundingBox(); await page.mouse.move(r.x + r.width / 2, r.y + r.height / 2); await page.mouse.down(); return r; };
    const ways = [];
    await page.click('[data-go]');
    for (let i = 0; i < 5; i++) {
      await page.waitForSelector('.fg-brief');
      const sc = FG.byId(set[i]);
      if (i === 0) { ok(await page.evaluate(() => { const t = document.querySelector('.fg-brief').textContent; const s = FG.byId(FG_UI._state().sc); return !t.includes(s.n) && !s.o.some((o) => t.includes(o.t)); }), T('the brief says the situation and not the read')); await shot('brief'); }
      await toRead(); await page.waitForTimeout(160);
      const seen = await page.evaluate(() => ({ tags: [...document.querySelectorAll('.fg-tag')].filter((e) => !e.hidden).map((e) => { const r = e.getBoundingClientRect(); return { t: e.textContent, x: r.left, r: r.right, y: r.top, h: r.height }; }), bar: !document.querySelector('.fg-read').hidden, cx: document.querySelector('.ps-bug .cx').textContent, shoot: getComputedStyle(document.querySelector('.ps-shoot')).display !== 'none', mv: [...document.querySelectorAll('.ps-mv')].map((e) => e.getAttribute('aria-label')) }));
      const want = sc.o.filter((o) => o.k === 'pass').map((o) => o.tag).sort().join();
      ok(seen.bar && seen.tags.map((t) => t.t).sort().join() === want && seen.tags.every((t) => t.x >= -1 && t.r <= w + 1 && t.y > 40), T(`${sc.id}: every man you can pass to is named on the screen`));
      ok(seen.tags.every((a, x) => seen.tags.every((c, y) => x >= y || a.r <= c.x + 1 || c.r <= a.x + 1 || Math.abs(a.y - c.y) >= 24)), T(`${sc.id}: and no name covers another`));
      ok(seen.cx === FG.bugWord(sc) && seen.shoot === sc.o.some((o) => o.k === 'shoot') && seen.mv.includes('Drive') === sc.o.some((o) => o.k === 'drive') && (seen.mv.length === sc.o.filter((o) => o.k === 'drive' || o.k === 'hold').length), T(`${sc.id}: the buttons are the choices`));
      if (i === 0) await shot('decision');
      if (i === 4) {
        const used = () => page.evaluate(() => FG_UI._state().live.st.readT); await page.waitForTimeout(500);
        const a = await used(); await load(); await page.click('[data-go]'); await page.waitForSelector('.fg-brief');
        ok(/picks up where it was/.test(await page.textContent('.fg-brief')), T('the brief says the clock is still where it was')); await toRead();
        const c = await used(); await page.click('#app>.fg-x'); await page.waitForSelector('.fg-door'); await page.click('[data-go]'); await toRead(); const e = await used();
        ok(a >= 0.4 && c >= a && e >= c && (await saved()).days[await page.evaluate(() => FG.dayOf())].p.length === 4, T(`a reload and the X give no time back (${[a, c, e].map((x) => x.toFixed(2)).join(', ')})`));
      }
      /* a different way of answering each time, with the real controls */
      const has = (k) => sc.o.some((o) => o.k === k); let did = null, wantK = null;
      if (i === 4) { did = 'nothing'; wantK = 'late'; }
      else if (has('pass') && !ways.includes('tag')) { did = 'tag'; const o = sc.o.find((q) => q.k === 'pass'); wantK = 'pass' + o.to; if (phone) await page.tap(`.fg-tag[data-to="${o.to}"]`); else await page.click(`.fg-tag[data-to="${o.to}"]`); }
      else if (has('pass') && !ways.includes('stick')) {
        did = 'stick'; const o = sc.o.filter((q) => q.k === 'pass').pop(); wantK = 'pass' + o.to;
        const dir = await page.evaluate((k) => { const s = FG_UI._state().live.st, a = s.off[0], m = s.off[k], n = Math.hypot(m.x - a.x, m.y - a.y); return [(m.x - a.x) / n, (m.y - a.y) / n]; }, o.to);
        if (phone) { const z = await page.locator('.ps-zone').boundingBox(), cx = z.x + z.width / 2, cy = z.y + z.height / 2; await page.mouse.move(cx, cy); await page.mouse.down(); await page.mouse.move(cx + dir[0] * 40, cy + dir[1] * 40, { steps: 3 }); await page.waitForTimeout(80); await page.evaluate(() => { const e = document.querySelector('.ps-pass'), r = e.getBoundingClientRect(); e.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, pointerId: 77, clientX: r.x + 9, clientY: r.y + 9 })); }); await page.waitForTimeout(80); await page.mouse.up(); }
        else { const k = [dir[0] < -0.35 ? 'a' : dir[0] > 0.35 ? 'd' : null, dir[1] < -0.35 ? 'w' : dir[1] > 0.35 ? 's' : null].filter(Boolean); for (const q of k) await page.keyboard.down(q); await page.waitForTimeout(80); await page.keyboard.press('j'); await page.waitForTimeout(80); for (const q of k) await page.keyboard.up(q); }
      }
      else if (has('drive') && !ways.includes('drive')) { did = 'drive'; wantK = 'drive'; await press('.ps-mv[data-mv="burst"]'); await page.waitForTimeout(60); await page.mouse.up(); }
      else if (has('hold') && !ways.includes('hold')) { did = 'hold'; wantK = 'hold'; await press('.ps-mv[data-mv="hold"]'); await page.waitForTimeout(60); await page.mouse.up(); }
      else { did = 'shoot'; wantK = 'shoot'; if (phone) { await press('.ps-shoot'); await page.waitForTimeout(500); await page.mouse.up(); } else { await page.keyboard.down(' '); await page.waitForTimeout(500); await page.keyboard.up(' '); } }
      ways.push(did);
      await page.waitForFunction((n) => { const s = JSON.parse(localStorage.getItem(FG.KEY) || '{}'); return s.days && s.days[FG.dayOf()] && s.days[FG.dayOf()].p.length === n; }, i + 1, { timeout: 15000 }).catch(() => {});
      const row = (await saved()).days[await page.evaluate(() => FG.dayOf())], pk = row.p[i] || [], o = sc.o[pk[1]], got = pk[1] === -1 ? 'late' : o ? o.k + (o.k === 'pass' ? o.to : '') : '?';
      ok(pk[0] === sc.id && got === wantK, T(`${sc.id}: answered by ${did}, saved as ${wantK} before the play is over (${got})`));
      await page.waitForSelector('.fg-sheet', { timeout: 30000 });
      /* the sheet rises 30px over 240ms (fgUp). Measured in that rise its button reads up to 30px low:
         CI saw 846 of 844 once, 18px from rest. So the claim waits for the rise to end, then measures. */
      await page.waitForFunction(() => { const e = document.querySelector('.fg-sheet'); return e && e.getAnimations().every((x) => x.playState === 'finished'); }, null, { timeout: 5000 }).catch(() => {});
      const br = await page.evaluate(() => ({ t: document.querySelector('.fg-sheet').textContent, you: document.querySelectorAll('.fg-opts .you').length, n: document.querySelectorAll('.fg-opts li').length, foot: document.querySelector('.fg-sheet [data-go]').getBoundingClientRect().bottom, live: !!FG_UI._state().live, still: !!document.querySelector('.fg-still'), focus: document.activeElement.matches('[data-go]'), on: (document.activeElement.className || document.activeElement.tagName) + '' }));
      ok(br.t.includes(FG.say(sc, sc.why)) && br.t.includes(FG.GRADE_WORD[FG.gradeOf(pk)]) && br.t.includes('+' + pk[3]) && br.n === sc.o.length && br.you === (pk[1] < 0 ? 0 : 1), T(`${sc.id}: the breakdown has the grade, the points and the read`));
      if (phone) { const v = await page.evaluate(() => { const b = FG_UI._state().band, c = document.querySelector('.fg-still'), m = new DOMMatrix(getComputedStyle(c).transform); return { a: b[0] * m.a + m.f, b: b[1] * m.a + m.f, top: document.querySelector('.fg-sheet').getBoundingClientRect().top, z: m.a }; }); ok(v.a >= 0 && v.b <= v.top + 1, T(`${sc.id}: every man he was reading is above the sheet (${Math.round(v.a)} to ${Math.round(v.b)} of ${Math.round(v.top)}, at ${v.z.toFixed(2)})`)); }
      ok(br.foot <= h + 1 && !br.live && br.still && br.focus, T(`${sc.id}: its button is on the screen and the court has stopped (foot ${Math.round(br.foot)} of ${h}, live ${br.live}, still ${br.still}, focus on ${br.on})`));
      ok(!(await wide()).length && !(await small()).length, T(`${sc.id}: the breakdown fits and reads`));
      if (i === 0) { await page.waitForTimeout(350); await shot('breakdown'); }
      if (i === 1) { await load(); const s = await state(); ok(s.screen === 'door' && s.i === 2 && /Keep going/.test(await page.textContent('[data-go]')), T('a reload carries on at the next play, never the last one')); await page.click('[data-go]'); }
      else await page.click('.fg-sheet [data-go]');
    }
    ok(['tag', 'stick', 'nothing'].every((k) => ways.includes(k)) && ways.length === 5, T('the day was played with a tap, the stick and the buttons (' + ways.join() + ')'));
    await page.waitForSelector('.fg-result');
    const sv = await saved(), day = await page.evaluate(() => FG.dayOf()), dd = sv.days[day];
    ok(dd.done === 1 && +(await page.textContent('[data-score]')) === dd.s && (await page.textContent('.fg-let')) === FG.letter(dd.s), T('the result is the score that was filed'));
    ok(await page.evaluate(() => document.querySelectorAll('.fg-result .fg-marks .fg-m').length === 5 && /day straight/.test(document.querySelector('.fg-tiles').textContent)), T('five marks and the streak'));
    ok(!(await wide()).length && !(await small()).length, T('the result fits and reads'));
    await shot('result');
    const card = await page.evaluate(() => { const d = JSON.parse(localStorage.getItem(FG.KEY)).days[FG.dayOf()], c = FG_UI.card(d, FG.dayOf()), p = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; const seen = new Set(); for (let i = 0; i < p.length; i += 4004) seen.add(p[i] + ',' + p[i + 1] + ',' + p[i + 2]); return { w: c.width, n: seen.size, url: c.toDataURL() }; });
    ok(card.w === 1080 && card.n > 5, T('the share card draws'));
    if (process.env.SHOT && phone) fs.writeFileSync(process.env.SHOT + '-card.png', Buffer.from(card.url.split(',')[1], 'base64'));
    await page.evaluate(() => { window.__s = null; navigator.canShare = () => true; navigator.share = (o) => { window.__s = { text: o.text, files: (o.files || []).length }; return Promise.resolve(); }; });
    await page.click('[data-share]'); await page.waitForFunction(() => window.__s);
    ok(await page.evaluate(() => window.__s.files === 1 && window.__s.text.includes('Basketball IQ')), T('Share sends the card and the words'));
    /* the keys, on the painter's own buttons, all of the book */
    if (!phone) {
      const keys = await page.evaluate(() => FG.PLAYS.map((sc) => {
        const host = document.createElement('div'); host.style.cssText = 'position:fixed;inset:0'; document.body.appendChild(host);
        const l = FG_COURT.play(host, FG.specFor(sc, 20811), FG_COURT.kits(20811), '', () => {}), k = {};
        l.root.querySelectorAll('.ps-b').forEach((b) => { if (b.style.display !== 'none') k[b.matches('.ps-pass') ? 'pass' : b.matches('.ps-shoot') ? 'shoot' : b.dataset.mv === 'burst' ? 'drive' : b.dataset.mv] = b.querySelector('.ps-k').textContent; });
        const line = l.root.querySelector('.fg-keys').textContent; l.stop(); host.remove(); return { id: sc.id, k, line };
      }));
      const by = {}; keys.forEach((x) => Object.keys(x.k).forEach((a) => { (by[a] = by[a] || new Set()).add(x.k[a]); }));
      ok(keys.length === PLAYS.length && Object.keys(by).sort().join() === 'drive,hold,pass,shoot' && Object.keys(by).every((a) => by[a].size === 1 && by[a].has(FG.KEY_OF[a])), T(`no kind of choice has two keys, on all ${keys.length} plays (${Object.keys(by).map((a) => a + ' ' + [...by[a]].join('/')).join(', ')})`));
      all(keys, (x) => { const p = FG.byId(x.id), want = [...new Set(p.o.map((o) => o.k))].sort().join(); return (Object.keys(x.k).sort().join() !== want || Object.keys(x.k).some((a) => !x.line.includes(FG.KEY_OF[a] + ': '))) && x.id; }, T('and every choice has its key on the button and in the line under it'));
    }
    /* practice */
    const was = JSON.stringify(sv);
    await page.click('[data-prac]'); await toRead(); await page.keyboard.press('w');
    { /* a man's number is his pass */
      const sc = FG.byId(set[0]), i = sc.o.findIndex((o) => o.k === 'pass'); await page.keyboard.press(String(sc.o[i].to));
      await page.waitForFunction(() => { const l = FG_UI._state().live; return l && l.st.choice != null; }, null, { timeout: 5000 }).catch(() => {});
      ok((await state()).choice === i, T('a man\'s own number throws it to him')); }
    await page.waitForSelector('.fg-sheet', { timeout: 30000 });
    ok(JSON.stringify(await saved()) === was, T('practice files nothing'));
    await load();
    ok((await state()).screen === 'result' && JSON.stringify(await saved()) === was && !(await page.$('[data-go]')), T('a finished day opens on its result and has no Start'));
    ok(!boom.length && !miss.length && !out.length, T(`nothing threw, nothing was missing, nothing left the site (${[...boom, ...miss, ...out].join(' | ')})`));
    await ctx.close();
  }
  /* 14, on the page */
  for (const [w, h] of [[390, 844], [1440, 900]]) {
    const T = (m) => `14 ${w}: ${m}`, phone = w < 800, ctx = await b.newContext({ viewport: { width: w, height: h }, hasTouch: phone, isMobile: phone }), page = await ctx.newPage(), boom = [], asked = [];
    page.on('pageerror', (e) => boom.push(String(e).slice(0, 200)));
    await page.route('**/*', async (r) => {
      const u = new URL(r.request().url()); if (u.hostname !== 'local.test' || r.request().method() !== 'GET') { if (!/cdn\.jsdelivr/.test(u.hostname)) asked.push(r.request().method() + ' ' + u.href); return r.abort(); }
      let f = path.join(ROOT, decodeURIComponent(u.pathname)); if (f.endsWith('/')) f += 'index.html';
      return fs.existsSync(f) ? r.fulfill({ status: 200, contentType: TYPES[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) }) : r.fulfill({ status: 404, body: '' });
    });
    await page.addInitScript(() => { const t0 = Date.UTC(2026, 11, 24, 12), r0 = Date.now(); const now = Date.now.bind(Date); Date.now = () => t0 + (now() - r0); });
    const load = async () => { await page.goto('http://local.test/floor-general/'); await page.waitForSelector('#app [data-first]'); }, text = (q) => page.evaluate((k) => (document.querySelector(k) || {}).textContent || '', q);
    const rec = () => page.evaluate(() => JSON.parse(localStorage.getItem(FG.KEY) || 'null')), screen = () => page.evaluate(() => FG_UI._state().screen);
    const fits = () => page.evaluate(() => { const n = []; document.querySelectorAll('#app *').forEach((e) => { if (e.closest('.fg-court') || e.matches('canvas')) return; const r = e.getBoundingClientRect(), s = getComputedStyle(e); if (r.width && (r.right > innerWidth + 1 || r.left < -1)) n.push('wide ' + e.className); if ([...e.childNodes].some((c) => c.nodeType === 3 && c.textContent.trim()) && r.width && parseFloat(s.fontSize) < 10) n.push('small ' + e.textContent.slice(0, 12)); if (e.tagName === 'BUTTON' && r.height && r.height < 36) n.push('short ' + e.textContent.slice(0, 12)); }); return n.join(); });
    const toRead = async () => { await page.waitForSelector('.fg-brief [data-go]'); await page.click('.fg-brief [data-go]'); await page.waitForFunction(() => { const s = FG_UI._state(); return s.live && s.live.st.phase === 'read' && s.live.st.free; }, null, { timeout: 30000 }); };
    const call = (i) => page.evaluate((k) => { FG_UI._state().live.st.spec.pick = k; }, i);
    await load(); await page.waitForTimeout(1500);
    ok(await screen() === 'door' && !(await page.$('.fg-shelf')) && (await page.$$('[data-film]')).length === 1, T('it does not open by itself: one button on the door does'));
    const day0 = await page.evaluate(() => FG.dayOf()), set0 = await page.evaluate(() => FG.today(FG_ACCOUNT.load(), FG.dayOf()).set.join());
    ok(set0 === FG.deal(day0).join() && !set0.split(',').some((id) => FG.REAL.some((r) => r.id === id)), T('the day on the page is the day it was'));
    /* leave a daily read half way, and see that a real game does not wipe its clock */
    await page.click('[data-go]'); await toRead(); await page.waitForTimeout(400); await page.click('#app>.fg-x'); await page.waitForSelector('.fg-door');
    const heldAt = await page.evaluate(() => FG_ACCOUNT.held(FG.dayOf(), FG.deal(FG.dayOf())[0]));
    await page.click('[data-film]');
    ok((await page.$$('[data-scene]')).length === FG.REAL.length && !(await fits()), T('the shelf has every one, and fits ' + await fits()));
    ok(await page.evaluate(() => { const t = document.querySelector('.fg-shelf').textContent; return FG.REAL.every((r) => t.includes(r.who) && t.includes(r.gm)) && !FG.REAL.some((r) => t.includes(r.n) || t.includes(FG.say(r, r.real)) || r.o.some((o) => t.includes(o.t))); }), T('it says whose shoes and which game, and gives nothing away'));
    const pass = FG.REAL.find((r) => r.o[FG.bestOf(r)].k === 'pass' && r.o[r.did].g === 'best' && !r.inb), miss = FG.REAL.find((r) => r.o[r.did].g === 'bad');
    for (const [sc, i] of [[pass, FG.bestOf(pass)], [miss, FG.bestOf(miss)]]) {
      if (await screen() !== 'shelf') { await page.click('[data-shelf]'); }
      await page.click(`[data-scene="${sc.id}"]`);
      const br = await text('.fg-brief');
      ok(br.includes(sc.who) && br.includes(sc.gm) && br.includes(sc.at[0]) && br.includes(`${sc.mine.city} ${sc.s[0]}, ${sc.them.city} ${sc.s[1]}`) && br.includes(FG.say(sc, sc.b)) && !br.includes(sc.n) && !sc.o.some((o) => br.includes(o.t)) && !br.includes(String(sc.fin.join())) && !(await fits()), T(`${sc.id}: the brief has the game, the building and the score, and not the read`));
      await toRead(); await page.waitForTimeout(150);
      const court = await page.evaluate(() => ({ bug: document.querySelector('.ps-bug').textContent, tags: [...document.querySelectorAll('.fg-tag')].filter((e) => !e.hidden).map((e) => { const r = e.getBoundingClientRect(); return [e.textContent, r.left, r.right]; }) }));
      ok(court.bug.includes(sc.mine.k) && court.bug.includes(sc.them.k) && court.bug.includes(FG.bugWord(sc)) && court.tags.length === sc.o.filter((o) => o.k === 'pass').length && court.tags.every((t) => t[1] >= -1 && t[2] <= w + 1), T(`${sc.id}: the court has both teams, and the names he can throw to`));
      ok(!(await page.$('.fg-tell')), T(`${sc.id}: nothing is told before the call`));
      await call(i); await page.waitForSelector('.fg-sheet', { timeout: 30000 });
      const gr = await text('.fg-sheet');
      ok(gr.includes(FG.GRADE_WORD.best) && gr.includes(FG.say(sc, sc.why)) && !gr.includes(FG.say(sc, sc.real)) && (await rec()).film[sc.id][0] === i, T(`${sc.id}: graded on the read and saved, and still not told`));
      await page.waitForFunction(() => document.querySelector('.fg-sheet').getAnimations().every((x) => x.playState === 'finished'));
      ok(await page.evaluate(() => document.querySelector('.fg-sheet [data-go]').getBoundingClientRect().bottom <= innerHeight + 1), T(`${sc.id}: its button is on the screen`));
      await page.click('.fg-sheet [data-go]');
      await page.waitForFunction(() => document.querySelector('.fg-tell').getAnimations().every((x) => x.playState === 'finished'));
      const tell = await text('.fg-tell');
      ok(await screen() === 'reveal' && tell.includes(FG.say(sc, sc.real)) && tell.includes(`${sc.mine.city} ${sc.fin[0]}, ${sc.them.city} ${sc.fin[1]}`) && tell.includes(sc.d8.slice(0, 4)) && tell.includes(sc.o[sc.did].t) && !(await fits()), T(`${sc.id}: then what really happened, with the date and the score`));
      ok(await page.evaluate(() => { const r = document.querySelector('.fg-tell').getBoundingClientRect(); return r.bottom <= innerHeight + 1 && r.top >= 0; }), T(`${sc.id}: all of it on the screen`));
      const his = i === sc.did, hg = await page.evaluate(() => { const e = document.querySelector('.fg-hist'); return e && e.textContent; });
      ok(his ? /Made history/.test(hg) && hg.includes('+' + FG.HISTORY) : hg === null && /pick up the history mark/.test(tell), T(`${sc.id}: ${his ? 'his call is marked, with its points' : 'a call that was not his is not marked, and it says the mark is still there'}`));
    }
    /* again: the first answer stands */
    const was = JSON.stringify(await rec());
    await page.click('[data-shelf]'); await page.click(`[data-scene="${pass.id}"]`);
    ok(/first answer stands/.test(await text('.fg-brief')) && !!(await page.$('[data-tell]')), T('one you have played says so, and will tell it again'));
    await toRead(); await call(FG.bestOf(pass) ? 0 : 1); await page.waitForSelector('.fg-sheet', { timeout: 30000 });
    ok(JSON.stringify(await rec()) === was, T('playing it again changes nothing'));
    await page.click('.fg-sheet [data-go]'); await page.keyboard.press('Escape');
    ok(await screen() === 'shelf' && /2 of \d+ played/.test(await text('.fg-shelf')), T('Escape goes back to the shelf, which has kept count'));
    /* go back and make the call he made */
    const tiles = (id) => page.evaluate((k) => [...document.querySelectorAll(`[data-scene="${k}"] .fg-m`)].map((e) => e.getAttribute('aria-label')).join(' | '), id);
    ok(await tiles(pass.id) === 'Best read | Made history' && await tiles(miss.id) === 'Best read | Made history, not yet' && (await text('.fg-shelf')).includes(FG.HISTORY + ' points'), T(`the shelf shows both marks for each, and what history is worth (${await tiles(miss.id)})`));
    ok(await page.evaluate((k) => { const q = (n) => { const e = document.querySelector(`[data-scene="${k[n]}"] .fg-m:nth-of-type(2)`), c = getComputedStyle(e); return c.backgroundColor + getComputedStyle(e.firstElementChild).fill; }; return q(0) !== q(1); }, [pass.id, miss.id]), T('and one he has does not look like one he has not'));
    const ptsWas = FG.filmOf(await rec()).pts;
    await page.click(`[data-scene="${miss.id}"]`); await toRead(); await call(miss.did); await page.waitForSelector('.fg-sheet', { timeout: 30000 });
    ok((await text('.fg-sheet')).includes(FG.GRADE_WORD[miss.o[miss.did].g]), T('his call is graded what it is graded'));
    await page.click('.fg-sheet [data-go]'); await page.waitForFunction(() => document.querySelector('.fg-tell').getAnimations().every((x) => x.playState === 'finished'));
    const hx = await text('.fg-hist');
    ok(/Made history/.test(hx) && hx.includes('still ' + FG.GRADE_WORD[miss.o[miss.did].g]) && /No points on a replay/.test(hx) && !hx.includes('+') && !(await fits()) && await page.evaluate(() => document.querySelector('.fg-tell').getBoundingClientRect().top >= 0), T('a replay picks up history, says the read is what it was, and pays nothing'));
    await page.click('[data-shelf]');
    ok(await tiles(miss.id) === 'Best read | Made history, on a replay' && FG.filmOf(await rec()).pts === ptsWas && (await rec()).film[miss.id][0] === FG.bestOf(miss), T('and the shelf has it, with the first answer where it was'));
    const third = FG.REAL.find((r) => r !== pass && r !== miss); await page.click(`[data-scene="${third.id}"]`); await toRead(); await page.waitForTimeout(400); await page.click('#app>.fg-x'); await page.waitForSelector('.fg-shelf');
    ok(await page.evaluate((id) => FG_ACCOUNT.heldFilm(id) >= 300, third.id) && !(await rec()).film[third.id], T('the X on one gives no time back, and answers nothing'));
    const at = await rec();
    ok(!Object.keys(at.days).length && !Object.keys(at.log).length && await page.evaluate(() => FG_ACCOUNT.held(FG.dayOf(), FG.deal(FG.dayOf())[0])) === heldAt && heldAt >= 300, T('the day has not been touched, nor the clock of the read he left'));
    await page.click('[data-back]'); await page.waitForSelector('.fg-door');
    ok(await page.evaluate(() => FG.today(FG_ACCOUNT.load(), FG.dayOf()).set.join()) === set0 && !boom.length && !asked.length, T(`the door is as it was, nothing threw and nothing was posted (${[...boom, ...asked].join(' | ')})`));
    await ctx.close();
  }
  /* 13. The site's own account library with a stand-in behind it, and the board's
     own server code (section 11) over a table in memory. Nothing leaves the machine. */
  const CDN = `window.supabase = { createClient: function(){ var s = JSON.parse(localStorage.getItem('test.session') || 'null'); var q = { select: function(){ return q; }, eq: function(){ return q; }, maybeSingle: function(){ return Promise.resolve({ data: s && { username: s.user.name } }); } };
    return { auth: { onAuthStateChange: function(){}, getSession: function(){ return Promise.resolve({ data: { session: s } }); }, signOut: function(){ localStorage.removeItem('test.session'); return Promise.resolve({}); } }, from: function(){ return q; }, rpc: function(){ return Promise.resolve({ data: null }); } }; } };`;
  for (const [w, h] of [[390, 844], [1440, 900]]) {
    const T = (m) => `13 ${w}: ${m}`, phone = w < 800, db = memory(), shelf = {}, boom = [], out = [], writes = []; let open = false, cdn = true;
    const dir = process.env.BOARD_SHOT;
    const NOW = Date.UTC(2026, 11, 24, 17), day = FG.dayOf(NOW), set = FG.deal(day), iso = FG.isoOf(day);
    db.names = Object.assign(db.names, { lefty: 'lefty', bankshot: 'bankshot', dimes: 'dimes', hotroute: 'hotroute' });
    const answers = (k) => set.map((id, i) => [id, i < k ? FG.bestOf(FG.byId(id)) : FG.byId(id).o.findIndex((o) => o.g === 'poor' || o.g === 'bad')]);
    const device = async (session, seed) => {
      const ctx = await b.newContext({ viewport: { width: w, height: h }, hasTouch: phone, isMobile: phone, deviceScaleFactor: phone && dir ? 2 : 1 }), page = await ctx.newPage();
      page.on('pageerror', (e) => boom.push(String(e).slice(0, 200)));
      await page.route('**/*', async (r) => {
        const q = r.request(), u = new URL(q.url()), J = (status, x) => r.fulfill({ status, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*' }, body: JSON.stringify(x) });
        const tok = (q.headers().authorization || '').replace('Bearer ', ''), uid = db.names[tok] || tok === 'fresh' ? tok : null;
        if (u.hostname === 'cdn.jsdelivr.net') return cdn ? r.fulfill({ contentType: 'text/javascript', body: CDN }) : r.abort();
        if (u.pathname === '/api/floor-general/score') { const x = await API.handle({ method: q.method(), sub: 'score', uid, body: q.postDataJSON(), now: NOW }, open ? db : { submit: async () => { throw Object.assign(new Error(), { status: 404 }); } }); return J(x.status, x.json); }
        if (u.hostname.endsWith('.supabase.co')) {
          if (q.method() === 'OPTIONS') return J(200, {});
          const fn = u.pathname.split('/').pop(), a = q.postDataJSON() || {};
          if (fn === 'ps_save_get') return J(200, uid && shelf[uid] ? [Object.assign({ ok: true, slot: a.p_slot }, shelf[uid])] : []);
          if (fn === 'ps_save_put') { writes.push([uid, a.p_game, a.p_slot]); const had = shelf[uid]; if (had && had.progress > a.p_progress) return J(200, [Object.assign({ ok: false, slot: a.p_slot }, had)]); shelf[uid] = { payload: a.p_payload, progress: a.p_progress }; return J(200, [Object.assign({ ok: true, slot: a.p_slot }, shelf[uid])]); }
          if (fn === 'floor_general_board') return open ? J(200, db.board(a.p_day, uid)) : J(404, { code: 'PGRST202' });
          if (fn === 'floor_general_streak_board') return open ? J(200, [{ rank: 1, username: 'bankshot', streak: 12, best: 30, mine: false, players: 2 }, { rank: 2, username: 'lefty', streak: 3, best: 3, mine: uid === 'lefty', players: 2 }]) : J(404, { code: 'PGRST202' });
          return J(404, {});
        }
        if (u.hostname !== 'local.test') { out.push(u.href); return r.abort(); }
        let f = path.join(ROOT, decodeURIComponent(u.pathname)); if (f.endsWith('/')) f += 'index.html';
        return fs.existsSync(f) ? r.fulfill({ status: 200, contentType: TYPES[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) }) : r.fulfill({ status: 404, body: '' });
      });
      await page.addInitScript(([t0, s, sd]) => { const r0 = Date.now(), now = Date.now.bind(Date); Date.now = () => t0 + (now() - r0); if (!sessionStorage.getItem('t')) { sessionStorage.setItem('t', '1'); if (s) localStorage.setItem('test.session', JSON.stringify(s)); if (sd) for (const k in sd) localStorage.setItem(k, sd[k]); } }, [NOW, session, seed]);
      const load = async () => { await page.goto('http://local.test/floor-general/'); await page.waitForSelector('#app [data-first]'); };
      await load();
      return { ctx, page, load, text: (q) => page.evaluate((s) => (document.querySelector(s) || {}).textContent || '', q), rec: (who) => page.evaluate((k) => JSON.parse(localStorage.getItem(k) || 'null'), FG.KEY + (who ? ':' + who : '')) };
    };
    const as = (n) => ({ access_token: n, user: { id: n, name: n === 'fresh' ? null : n, created_at: '2020-01-01' } });
    const finished = (k) => { let s = FG.clean(null); answers(k).forEach((p) => { s = FG.file(s, day, p[0], p[1], 900).st; }); s.log[day - 1] = 70; s.log[day - 2] = 70; s.days[day].at = NOW - 60e3; return s; };
    const shot = async (d, n) => { if (dir) { await d.page.waitForTimeout(250); await d.page.screenshot({ path: path.join(dir, `${n}-${w}.png`) }); } };
    const fits = (d) => d.page.evaluate(() => { const n = []; document.querySelectorAll('#app *').forEach((e) => { const r = e.getBoundingClientRect(), f = parseFloat(getComputedStyle(e).fontSize); if (r.width && (r.right > innerWidth + 1 || r.left < -1)) n.push('wide ' + e.className); if (e.childNodes.length && [...e.childNodes].some((c) => c.nodeType === 3 && c.textContent.trim()) && r.width && f < 10) n.push('small ' + e.textContent.slice(0, 12)); if (/BUTTON/.test(e.tagName) && r.height && r.height < 36) n.push('short ' + e.textContent.slice(0, 12)); }); return n.join(); });

    /* signed out, before the owner has run the migration */
    let d = await device(null, { [FG.KEY]: JSON.stringify(finished(4)) });
    await d.page.waitForFunction(() => FG_ACCOUNT.ready());
    ok(await d.page.evaluate(() => document.getElementById('rtgauthScrim') && document.getElementById('rtgauthScrim').hidden), T('no sign in opens by itself'));
    ok(/Sign in to put it on the board/.test(await d.text('[data-place]')) && !db.sent.length, T('a finished day signed out asks, on the page, and sends nothing'));
    await d.page.evaluate(() => { FG_UI._board(); }); await d.page.waitForFunction(() => /open yet/.test(document.querySelector('.fg-none').textContent));
    ok(!(await fits(d)), T('before it is open the board says so, and fits ' + await fits(d)));
    await shot(d, '1-before-the-sql');
    /* open, with players on it */
    open = true;
    for (const [u, k] of [['bankshot', 5], ['dimes', 4], ['hotroute', 3]]) await API.handle({ method: 'POST', sub: 'score', uid: u, body: { day: iso, picks: answers(k) }, now: NOW }, db);
    await d.page.click('[data-tab="today"]'); await d.page.waitForSelector('.fg-rows ol li');
    let rows = await d.page.evaluate(() => [...document.querySelectorAll('.fg-rows ol li')].map((e) => e.textContent));
    ok(rows.length === 3 && /^1bankshot5 of 585$/.test(rows[0]) && !(await d.page.$('.fg-rows .you')) && /Sign in/.test(await d.text('.fg-foot .fg-place')), T('signed out the board is there to read, with a way to sign in ' + rows[0]));
    ok(new RegExp('Five best reads is ' + FG.BOARD_MAX).test(await d.text('.fg-foot')), T('it says what it counts'));
    await shot(d, '2-signed-out');
    await d.page.click('.fg-foot [data-acct]');
    ok(await d.page.evaluate(() => !document.getElementById('rtgauthScrim').hidden), T('and a press opens the site\'s own sheet')); await shot(d, '3-sign-in');
    await d.page.click('#rtgauthX');
    /* he signs in: the same page, with a session */
    await d.page.evaluate((s) => localStorage.setItem('test.session', s), JSON.stringify(as('lefty'))); await d.load();
    await d.page.waitForFunction(() => /\d(st|nd|rd|th)/.test((document.querySelector('[data-place]') || {}).textContent || ''));
    ok(/2nd of 4 today/.test(await d.text('[data-place]')), T('signing in posts the day he already played (' + await d.text('[data-place]') + ')'));
    ok(await d.rec() === null && (await d.rec('lefty')).days[day].done === 1 && (await d.rec('lefty')).days[day].board === 1, T('and the days he had come with him'));
    ok(!(await fits(d)), T('the result fits with its place on it ' + await fits(d))); await shot(d, '4-result-signed-in');
    await d.page.click('[data-place] button'); await d.page.waitForSelector('.fg-rows .you');
    ok(/2lefty You4 of 5/.test(await d.text('.fg-rows .you')) && !(await d.page.$('.fg-foot .fg-place')), T('signed in, his row is marked'));
    ok(!(await fits(d)), T('the board fits ' + await fits(d))); await shot(d, '5-signed-in');
    await d.page.click('[data-tab="streaks"]'); await d.page.waitForSelector('.fg-rows .you');
    ok(/1bankshot3012/.test(await d.text('.fg-rows ol li')), T('the streaks are the other tab')); await shot(d, '6-streaks');
    await d.page.waitForFunction(() => window.RTG_SAVE.idle());
    ok(shelf.lefty && shelf.lefty.payload.log[day] === (await d.rec('lefty')).log[day] && writes.every((x) => x[1] === 'floor_general' && x[2] === 'daily'), T('the account has a copy'));
    /* a real game answered here goes with the account, and nowhere near the board */
    { const sent = db.sent.length, id = FG.REAL[0].id; await d.page.evaluate((k) => FG_ACCOUNT.save(FG.fileReal(FG_ACCOUNT.load(), k, 0, 900).st), id); await d.page.waitForFunction(() => window.RTG_SAVE.idle());
      ok(shelf.lefty.payload.film[id][0] === 0 && db.sent.length === sent && shelf.lefty.payload.log[day] === (await d.rec('lefty')).log[day], T('a real game he played is saved to the account, and the board is sent nothing')); }
    const n0 = writes.length, sent0 = db.rows.length; await d.load(); await d.page.waitForFunction(() => FG_ACCOUNT.ready()); await d.page.waitForTimeout(500);
    ok(writes.length === n0 && db.rows.length === sent0, T('opening the page again writes nothing'));

    /* a second device: his day is done there too, and his streak came along */
    const e = await device(as('lefty'));
    await e.page.waitForSelector('.fg-result'); await e.page.waitForFunction(() => /2nd of 4/.test(document.querySelector('[data-place]').textContent));
    ok(/3days straight/.test(await e.text('.fg-tiles')) && !(await e.page.$('[data-go]')), T('on a second device today is done and the streak is there'));
    await e.page.click('[data-film]'); ok(/1 of \d+ played/.test(await e.text('.fg-shelf')), T('and so is the real game he played'));
    await e.ctx.close();
    /* a third, half way through its own go when the account answers late */
    const f = await device(as('lefty'), { ['floor-general.who']: 'lefty', [FG.KEY + ':lefty']: JSON.stringify((() => { let s = FG.clean(null); answers(5).slice(0, 2).forEach((p) => { s = FG.file(s, day, p[0], p[1], 900).st; }); return s; })()) });
    await f.page.waitForSelector('.fg-result');
    ok((await f.rec('lefty')).days[day].s === (await d.rec('lefty')).days[day].s && db.rows.filter((x) => x.u === 'lefty').length === 1, T('a half played day on another device gives way to the finished one'));
    await f.ctx.close();

    /* the phone is handed over: signed out, then somebody else */
    await d.page.evaluate(() => { localStorage.removeItem('test.session'); }); await d.load(); await d.page.waitForSelector('.fg-door');
    ok(await d.page.evaluate(() => FG_ACCOUNT.ready() || new Promise((r) => FG_ACCOUNT.on(() => r(true)))) && await d.rec() === null && !/straight/.test(await d.text('.fg-door')), T('signed out, his streak is not the next player\'s'));
    await d.page.evaluate((s) => localStorage.setItem('test.session', s), JSON.stringify(as('fresh'))); await d.load(); await d.page.waitForFunction(() => FG_ACCOUNT.signedIn());
    ok(await d.page.evaluate(() => !!document.querySelector('.fg-door')) && !shelf.fresh && db.rows.filter((x) => x.u === 'fresh').length === 0, T('a new account on the same phone starts with nothing of his'));
    await d.page.click('[data-board]'); await d.page.waitForSelector('.fg-rows ol li'); ok(/Play today/.test(await d.text('[data-back]')), T('the door has the board on it too')); await d.ctx.close();

    /* no account library at all: the game does not notice */
    cdn = false; const g = await device(null); await g.page.click('[data-go]'); await g.page.waitForSelector('.fg-brief');
    ok(true, T('with accounts blocked the day still starts')); await g.ctx.close();
    ok(!boom.length && !out.length, T(`nothing threw and nothing left the machine (${[...boom, ...out].join(' | ')})`));
  }
  await b.close();
}
console.log(`\n${passes} passed${fails ? ', ' + fails + ' FAILED' : ''}.`);
process.exit(fails ? 1 : 0);
