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
 *  8. The share gives nothing away.
 *  9. The court is Run The Floor's: every /hoops/ pin is the number hoops asks
 *     for, and with no driver its simulation plays exactly as it did.
 * 10. The page, at 390x844 and 1440x900: a whole day played with the real
 *     controls, saved as it goes, over a reload, and practice counts for nothing.
 */
import fs from 'node:fs';
import path from 'node:path';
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
  ok(FG.dayOf(Date.UTC(2026, 11, 24, 0, 0, 1)) === d0 && FG.dayOf(Date.UTC(2026, 11, 24, 23, 59, 59)) === d0 && FG.dayOf(Date.UTC(2026, 11, 25)) === d0 + 1, '4 the day turns at midnight UTC, for everybody at once');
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
      const u = new URL(r.request().url()); if (u.hostname !== 'local.test') { out.push(u.href); return r.abort(); }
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
      const br = await page.evaluate(() => ({ t: document.querySelector('.fg-sheet').textContent, you: document.querySelectorAll('.fg-opts .you').length, n: document.querySelectorAll('.fg-opts li').length, foot: document.querySelector('.fg-sheet [data-go]').getBoundingClientRect().bottom, live: !!FG_UI._state().live, still: !!document.querySelector('.fg-still'), focus: document.activeElement.matches('[data-go]') }));
      ok(br.t.includes(FG.say(sc, sc.why)) && br.t.includes(FG.GRADE_WORD[FG.gradeOf(pk)]) && br.t.includes('+' + pk[3]) && br.n === sc.o.length && br.you === (pk[1] < 0 ? 0 : 1), T(`${sc.id}: the breakdown has the grade, the points and the read`));
      ok(br.foot <= h + 1 && !br.live && br.still && br.focus, T(`${sc.id}: its button is on the screen and the court has stopped`));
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
    /* practice */
    const was = JSON.stringify(sv);
    await page.click('[data-prac]'); await toRead(); await page.keyboard.press('w'); await page.evaluate(() => { FG_UI._state().live.st.spec.pick = 0; });
    await page.waitForSelector('.fg-sheet', { timeout: 30000 });
    ok(JSON.stringify(await saved()) === was, T('practice files nothing'));
    await load();
    ok((await state()).screen === 'result' && JSON.stringify(await saved()) === was && !(await page.$('[data-go]')), T('a finished day opens on its result and has no Start'));
    ok(!boom.length && !miss.length && !out.length, T(`nothing threw, nothing was missing, nothing left the site (${[...boom, ...miss, ...out].join(' | ')})`));
    await ctx.close();
  }
  await b.close();
}
console.log(`\n${passes} passed${fails ? ', ' + fails + ' FAILED' : ''}.`);
process.exit(fails ? 1 : 0);
