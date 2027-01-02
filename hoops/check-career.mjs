/*
 * Run The Floor: Career, the rules and the screens.
 *
 *   node hoops/check-career.mjs           everything
 *   node hoops/check-career.mjs --quick   the engine only, no browser
 *
 * Career is one invented player's whole NBA life, a season at a time, with a
 * card to answer between every stretch of games. Every way it goes wrong is
 * silent: a career that never ends is a button that keeps saying "Next
 * season", a card nobody can reach is content nobody sees, and a season of
 * 81 wins renders exactly like a season of 41. So the claims are PROPERTIES
 * over hundreds of careers played three ways, plus one career played through
 * the real page.
 *
 * EVERYBODY IN A STORY HAS A NAME. Teammates and opponents are real players
 * off the data, NBA head coaches are real coaches who get fired and hired,
 * and everybody else is generated. Section 5 holds both halves: the source
 * types no real player outside the coaches table (a real person arrives
 * through the data), no generated pairing is somebody real, and nothing a
 * career prints names a person by job alone or shows an unfilled token.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { checkLeague, CHECK_ROSTERS, CHECK_RATINGS } from './build/check-league.mjs';
import { launch } from './build/browser.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(HERE, '..');
const require = createRequire(import.meta.url);
const C = require('./career.js');
const ROWS = require('./data/players.json');
const QUICK = process.argv.includes('--quick');

const failures = [];
let passed = 0;
function ok(cond, what) { if (cond) passed++; else failures.push(what); }
function section(t) { console.log(`\n${t}\n${'-'.repeat(t.length)}`); }

/* The league the checks play: a frozen copy of the rosters (build/check-league.mjs),
   so the weekly roster refresh never moves a check. */
const league = checkLeague(C, ROWS);
/* An en or em dash in copy, built from its code points so this file carries none. */
const DASH = new RegExp('[' + String.fromCharCode(8211, 8212) + ']');

/* Three ways to answer a card, so a branch only one policy takes is still
   walked. `random` is seeded off the career, so the sweep is the same sweep
   every run. */
function pickFor(pol, L, c) {
  const n = c.options.length;
  if (pol === 'first') return 0;
  if (pol === 'last') return n - 1;
  return (L.steps * 7 + c.key.length * 3 + L.age) % n;
}
function play(seed, pol, opts, hook) {
  const L = C.newLife(Object.assign({ seed, league }, opts));
  const seen = [];
  let guard = 0;
  while (!L.retired && guard++ < 3000) {
    if (L.pending.length) {
      const c = L.pending[0];
      seen.push(c.id);
      const i = pickFor(pol, L, c);
      C.choose(L, i);
    } else C.step(L);
    if (hook) hook(L);
  }
  return { L, seen, guard };
}

// ── 1. every career ends, and nothing in it is broken ──────────────────────
section('1. six hundred careers, three ways of answering, all of them end');
const all = [];
const fired = {};
{
  let notDone = 0, bad = [], twoOpts = true, maxW = 0, maxPpg = 0, maxGuard = 0, cards = 0;
  for (const pol of ['first', 'last', 'random']) {
    for (let i = 0; i < 200; i++) {
      const opts = { pos: C.POS[i % 5], arch: C.ARCH_KEYS[i % 6], bg: C.BG_KEYS[(i >> 1) % 4] };
      let r;
      try { r = play(pol + ':' + i, pol, opts, (L) => {
        if (L.pending.length && L.pending[0].options.length < 2 && L.pending[0].id !== 'fa') twoOpts = false;
      }); } catch (e) { bad.push(pol + i + ': ' + String(e).slice(0, 120)); continue; }
      const { L, seen, guard } = r;
      cards += seen.length;
      for (const id of seen) fired[id] = (fired[id] || 0) + 1;
      if (!L.retired) notDone++;
      maxGuard = Math.max(maxGuard, guard);
      for (const h of L.history) {
        maxW = Math.max(maxW, h.w);
        maxPpg = Math.max(maxPpg, h.pts);
        for (const k of ['pts', 'reb', 'ast', 'stl', 'blk', 'min', 'fgp', 'tpp', 'ovr', 'w', 'l', 'gp']) {
          if (!Number.isFinite(h[k])) bad.push(`${pol}${i} ${h.y}: ${k} is ${h[k]}`);
        }
        if (h.w + h.l !== 82) bad.push(`${pol}${i} ${h.y}: a record of ${h.w}-${h.l}`);
        if (h.gp > 82 || h.gp < 0) bad.push(`${pol}${i} ${h.y}: ${h.gp} games`);
        /* An award has a floor a season has to clear, whatever the draw says. */
        const aw = h.aw || [];
        if (aw.includes('roy') && h.pts < 11) bad.push(`${pol}${i} ${h.y}: Rookie of the Year at ${h.pts} a night`);
        if (aw.includes('mvp') && h.ovr < 89) bad.push(`${pol}${i} ${h.y}: MVP at an overall of ${h.ovr}`);
        if (aw.includes('scor') && h.pts < 30.5) bad.push(`${pol}${i} ${h.y}: a scoring title at ${h.pts}`);
        if (aw.includes('fmvp') && h.po !== 'Champion') bad.push(`${pol}${i} ${h.y}: Finals MVP without the ring`);
      }
      for (const k of Object.keys(L.rt)) if (L.rt[k] < 25 || L.rt[k] > 99) bad.push(`${pol}${i}: ${k} at ${L.rt[k]}`);
      if (!Number.isFinite(L.cash) || !Number.isFinite(L.earned)) bad.push(`${pol}${i}: money is not a number`);
      all.push({ L, pol, f: L.final });
    }
  }
  ok(bad.length === 0, `nothing throws and every number is a number (${bad.slice(0, 3).join(' | ') || 'none'})`);
  ok(notDone === 0, `every career reaches retirement (${notDone} did not)`);
  ok(maxGuard < 600, `inside a sane number of presses (worst ${maxGuard})`);
  ok(twoOpts, 'every card but free agency offers a real choice');
  /* The best real team lost nine. A game's odds are clamped at 0.84, so a
     74 win season is a draw in the tail and has to stay one: the claim is how
     often, and a hard ceiling nobody reaches. The ceiling was written as the
     sample's own max once (76), and a change to who gets drafted moved one
     season to 77 in nine thousand, which is a coin landing, not a defect. */
  let big = 0, seasonsAll = 0;
  for (const x of all) for (const h of x.L.history) { seasonsAll++; if (h.w >= 74) big++; }
  ok(big / seasonsAll < 0.005, `a 74 win season is rare (${(big / seasonsAll * 100).toFixed(2)}% of seasons)`);
  ok(maxW < 80, `nobody wins 80 (${maxW})`);
  ok(maxPpg <= 38, `no season averages more than 38 a night (${maxPpg})`);
  console.log(`  ${all.length} careers, ${cards} cards answered`);
}

/* Section 2's free careers, for the All-Star band section 8 holds. */
const FREE = [];
// ── 2. the shape of a life ─────────────────────────────────────────────────
section('2. most careers are good ones, a few are great, and the bands hold');
{
  /* THE BANDS ARE READ OFF THE CAREERS PLAYERS START. A free career begins
     on draft night from a generated road (C.generateRoad), and a Pro one in
     high school (section 8 holds that one to the same bands). Section 1's
     draft night with a background card is a door no player has had since
     Phase E, so it is played for coverage and never measured: it read 15%
     All-Star while the careers people play read 20 to 23%. Six hundred
     careers, because two hundred put a margin of about two and a half
     points on the share. */
  const rnd = [];
  for (let i = 0; i < 600; i++) {
    const L = C.generateRoad({ seed: 'gen:' + i, league, pos: C.POS[i % 5], arch: C.ARCH_KEYS[i % 6] });
    let guard = 0;
    while (!L.retired && guard++ < 3000) {
      if (L.pending.length) C.choose(L, pickFor('random', L, L.pending[0]));
      else C.step(L);
    }
    if (L.retired) rnd.push({ L, pol: 'random', f: L.final });
  }
  FREE.push(...rnd);
  const share = (f) => rnd.filter(f).length / rnd.length;
  const pct = (a, q) => { const s = a.slice().sort((x, y) => x - y); return s[Math.floor(q * (s.length - 1))]; };
  const mvp = share((x) => x.f.totals.mvp > 0);
  const star = share((x) => x.f.totals.star > 0);
  const hof = share((x) => x.f.score >= 55);
  const seasons = pct(rnd.map((x) => x.f.totals.seasons), 0.5);
  const peakPts = pct(rnd.map((x) => Math.max(0, ...x.L.history.map((h) => h.pts))), 0.5);
  const rookie = pct(rnd.map((x) => (x.L.history[0] || { pts: 0 }).pts), 0.5);
  const verdicts = new Set(all.map((x) => x.f.verdict));
  console.log(`  MVP ${(mvp * 100).toFixed(1)}%  All-Star ${(star * 100).toFixed(0)}%  Hall ${(hof * 100).toFixed(0)}%`
    + `  seasons p50 ${seasons}  peak ppg p50 ${peakPts}  rookie ppg p50 ${rookie}`);
  /* An MVP is rare and real and the Hall is earned. The All-Star band is
     held in section 8, over free and Pro careers together. */
  ok(mvp > 0.002 && mvp < 0.06, `an MVP is rare but reachable (${(mvp * 100).toFixed(1)}%)`);
  ok(hof > 0.08 && hof < 0.42, `the Hall is earned (${(hof * 100).toFixed(0)}%)`);
  ok(seasons >= 8 && seasons <= 18, `a career runs a decade or so (${seasons})`);
  ok(peakPts >= 12 && peakPts <= 24, `a typical best season is a starter's (${peakPts})`);
  ok(rookie >= 3 && rookie <= 12, `a rookie is a rookie (${rookie})`);
  ok(verdicts.size >= 5, `the verdicts span the ladder (${[...verdicts].join(', ')})`);
}

// ── 3. every card can be dealt ─────────────────────────────────────────────
section('3. every event fires somewhere in the sweep');
{
  /* A card nobody can reach is content nobody sees, and it throws nothing. */
  /* The hometown club only exists for a career that has a hometown, which is
     one that started in high school, so section 8 asks for it. */
  const ids = Object.keys(C.EVENTS).filter((id) => id !== 'hometown_call');
  const dark = ids.filter((id) => !fired[id]);
  ok(dark.length === 0, `every one of ${ids.length} events is dealt (${dark.join(', ') || 'none dark'})`);
  for (const id of ['combine', 'interview', 'pworkout', 'agent', 'training', 'clutch', 'fa', 'retire', 'extension', 'allstar', 'injury']) {
    ok(fired[id] > 0, `the ${id} card is dealt (${fired[id] || 0})`);
  }
}

// ── 4. the same choices make the same career, and a save is the career ─────
section('4. determinism, and a reload mid-career changes nothing');
{
  const a = play('det:1', 'random', { pos: 'SG', arch: 'scorer', bg: 'oad' }).L;
  const b = play('det:1', 'random', { pos: 'SG', arch: 'scorer', bg: 'oad' }).L;
  ok(JSON.stringify(a.history) === JSON.stringify(b.history), 'one seed and one set of answers is one career');
  /* Round trip through JSON at every step, which is what a reload is. */
  const L = C.newLife({ seed: 'det:1', pos: 'SG', arch: 'scorer', bg: 'oad', league });
  let M = L, g = 0;
  while (!M.retired && g++ < 3000) {
    M = JSON.parse(JSON.stringify(M));
    if (M.pending.length) C.choose(M, pickFor('random', M, M.pending[0]));
    else C.step(M);
  }
  ok(JSON.stringify(M.history) === JSON.stringify(a.history), 'a career reloaded before every press ends the same way');
  /* And a different seed is a different life. */
  const c = play('det:2', 'random', { pos: 'SG', arch: 'scorer', bg: 'oad' }).L;
  ok(JSON.stringify(c.history) !== JSON.stringify(a.history), 'another seed is another career');
}

// ── 5. everybody has a name, and the real ones are real ─────────────────────
section('5. real players and coaches by name, everybody else generated');
{
  const names = new Set();
  for (const r of ROWS) if (r.n && r.n.indexOf(' ') > 0) names.add(r.n);
  const coaches = new Set(C.COACH_NAMES);
  /* A real person reaches a line through the data or the coaches table, never
     typed into a story. So the source, less the coaches table, names nobody
     real: a storyline about a real player written by hand is the defect. */
  for (const f of ['career.js', 'scenes.js', 'baller.js']) {
    let src = fs.readFileSync(path.join(HERE, f), 'utf8');
    for (const n of coaches) src = src.split(n).join('');
    const hits = [...names].filter((n) => src.indexOf(n) >= 0);
    ok(hits.length === 0, `${f} types none of ${names.size} real players outside the coaches table (${hits.slice(0, 5).join(', ') || 'none'})`);
  }
  /* Every pairing the generated lists can make is nobody real. Read off the
     lists themselves, so a name added to one is checked against every other. */
  const pairs = (A, B) => A.flatMap((a) => B.map((b) => a + ' ' + b));
  const made = {
    people: pairs(C.PEOPLE_M.concat(C.PEOPLE_F, C.PEOPLE_X), C.PEOPLE_LAST),
    rookies: pairs(C.FIRST, C.PEOPLE_LAST),
    defaults: pairs(C.FIRST, C.LAST),
    rivals: pairs(C.RIVAL_FIRST, C.RIVAL_LAST),
  };
  for (const k of Object.keys(made)) {
    const clash = made[k].filter((n) => names.has(n) || coaches.has(n));
    ok(clash.length === 0, `no generated ${k} name is a real player or coach (${clash.slice(0, 3).join(', ') || 'none'}, of ${made[k].length})`);
  }
  const clash = [];
  for (let i = 0; i < 3000; i++) { const n = C.randomName('nm' + i); if (names.has(n)) clash.push(n); }
  ok(clash.length === 0, `no random default name is a real player's (${clash.slice(0, 3).join(', ') || 'none'})`);
  ok(C.CLUBS.every((c) => C.COACHES_NOW[c] && C.COACHES_NOW[c][0]), 'every club opens with a real head coach');
  ok(new Set(C.CLUBS.map((c) => C.COACHES_NOW[c][0])).size === C.CLUBS.length, 'no coach opens on two benches');
  ok(!C.COACH_POOL.some((x) => C.CLUBS.some((c) => C.COACHES_NOW[c][0] === x[0])), 'the pool holds nobody already on a bench');

  /* What a career actually says, over a sweep of careers both ways in. The old
     role phrasings are the defect: "the coach", "a teammate", "the
     commissioner" is a line about a job. And a token nobody filled is a line
     that shows its own plumbing. */
  const ROLE = [/\bthe coach\b/i, /\byour coach (says|makes|likes|tells|wants|takes)/i, /\ba teammate\b/i, /\bthe commissioner\b/i,
    /\bthe owner\b/i, /\bthe trainers\b/i, /\bthe doctors\b/i, /\byour partner (has|wants|says)/i, /\bthe veteran\b/i,
    /\byour starting center\b/i, /\bthe assistant\b/i, /\ba rival coach\b/i, /\byour agent (makes|cries)/i, /\bthe new coach\b/i];
  const bad = [], open = [];
  let years = 0, changes = 0, rehired = 0, noCoach = 0, twoBench = 0, cardCoach = 0, cardCoachOk = 0;
  const fired = new Set();
  const realAt = {};
  const look = (L, t, where) => {
    if (typeof t !== 'string') return;
    if (/\{[a-z0-9]+(:[a-z]+)?\}/i.test(t)) open.push(where + ': ' + t);
    for (const re of ROLE) if (re.test(t)) { bad.push(where + ': ' + t); break; }
  };
  for (let i = 0; i < (QUICK ? 40 : 90); i++) {
    const L = C.newLife({ seed: 'names:' + i, start: i % 2 ? 'hs' : 'draft', league });
    let g = 0, prev = JSON.stringify(C.coachState(L).coach);
    const seen = (L2) => {
      const cs = C.coachState(L2).coach, on = {};
      for (const c of C.CLUBS) {
        if (!cs[c]) { noCoach++; continue; }
        if (on[cs[c].n]) twoBench++;
        on[cs[c].n] = 1;
      }
    };
    while (!L.retired && g++ < 4000) {
      if (L.pending.length) {
        const c = L.pending[0];
        for (const t of [c.title, c.text, c.eyebrow]) look(L, t, c.id);
        for (const o of c.options) { look(L, o.label, c.id); look(L, o.hint, c.id); }
        if (c.id === 'coach_bench' || c.id === 'film_session') { cardCoach++; if ((c.title + c.text).indexOf(C.coachName(L, L.team)) >= 0) cardCoachOk++; }
        const r = C.choose(L, pickFor('random', L, c));
        look(L, r.text, c.id);
        for (const b of r.beats || []) look(L, b.text, 'beat');
      } else {
        const y = L.year;
        const st = C.step(L);
        for (const b of st.beats) look(L, b.text, 'beat');
        if (L.year !== y) {
          years++;
          const cur = C.coachState(L).coach, old = JSON.parse(prev);
          for (const c of C.CLUBS) {
            if (old[c] && cur[c] && old[c].n !== cur[c].n) {
              changes++;
              fired.add(old[c].n);
              if (fired.has(cur[c].n)) rehired++;
            }
          }
          const off = L.year - (league.latest + 1);
          const a = realAt[off] = realAt[off] || [0, 0];
          for (const c of C.CLUBS) { a[0] += cur[c] ? cur[c].real : 0; a[1]++; }
        }
        prev = JSON.stringify(C.coachState(L).coach);
      }
      seen(L);
    }
    for (const l of L.log) look(L, l.t, 'log');
  }
  ok(open.length === 0, `no line shows an unfilled {token} (${open.slice(0, 2).join(' | ') || 'none'})`);
  ok(bad.length === 0, `no line names a person by job alone (${bad.slice(0, 3).join(' | ') || 'none'})`);
  ok(noCoach === 0, `every club has a head coach after every step (${noCoach} empty benches)`);
  ok(twoBench === 0, `no coach is on two benches at once (${twoBench})`);
  const per = changes / Math.max(1, years);
  console.log(`  coaching changes a summer ${per.toFixed(2)}  rehired after a firing ${rehired}  real coaches at year 1 ${(realAt[1][0] / realAt[1][1]).toFixed(2)}, year 10 ${realAt[10] ? (realAt[10][0] / realAt[10][1]).toFixed(2) : '-'}`);
  ok(per >= 3 && per <= 9, `the carousel moves about as often as the real league (${per.toFixed(2)} changes a summer, want 3 to 9)`);
  ok(rehired > 0, 'a fired coach turns up on another bench');
  ok(realAt[1] && realAt[1][0] / realAt[1][1] >= 0.95 && realAt[10] && realAt[10][0] / realAt[10][1] >= 0.75,
    'the benches stay mostly real coaches for a decade, then turn over');
  ok(cardCoach > 0 && cardCoachOk === cardCoach, `a card about your coach names the coach of your club (${cardCoachOk} of ${cardCoach})`);

  /* Teammates: year one's are the club's real roster, and the league turns
     over into generated rookies as the real men retire. */
  const L = C.newLife({ seed: 'mates', league });
  const real = new Set();
  /* With today's rosters (league.rs) the real Celtics are the file's, whose
     rookies are already on it; without, the data's last season. */
  if (league.rs) for (const p of league.roster.BOS) real.add(p[0]);
  else for (const r of ROWS) if (r.s === league.latest && r.t === 'BOS') real.add(r.n);
  const y1 = C.matesOf(L, 'BOS');
  const y1real = y1.filter((m) => m.real);
  ok(y1real.length >= 8 && y1real.every((m) => real.has(m.n)) && y1.length - y1real.length <= 1,
    `year one's Celtics are the real Celtics, plus one rookie from a draft the data has not seen (${y1.slice(0, 3).map((m) => m.n).join(', ')})`);
  /* The league moves now: players change clubs, so the claim is about the
     league rather than one club. Ten years on the 2026 men are veterans; by
     fifteen most of them have aged out, which is what real time does. */
  L.year += 10;
  let real10 = 0, gen10 = 0;
  for (const c of C.CLUBS) for (const m of C.matesOf(L, c)) { if (m.real) real10++; else gen10++; }
  ok(real10 >= 60 && gen10 >= 60, `ten years on, the league is real veterans and generated rookies (${real10} real, ${gen10} generated)`);
  const gens = []; for (const c of C.CLUBS) for (const m of C.matesOf(L, c)) if (!m.real) gens.push(m.n);
  ok(gens.every((n) => !names.has(n)), 'no generated player is a real player');
  L.year += 20;
  ok(C.CLUBS.every((c) => C.matesOf(L, c).every((m) => !m.real)), 'thirty years on, the real men have all retired');
}

// ── 5c. real people stay on the court ───────────────────────────────────────
/* A real player or coach may appear in games, rosters, trades, awards,
   hirings and firings, and never in a quote, a feud, a night out or a
   podcast. The engine types every token: REAL_TOKENS name a real person, and an
   NBA event may only use one if BASKETBALL_ONLY lists it, with the reason.
   The source is scanned too, because the press room and the between-card
   actions are strings outside the event pool. */
section('5c. real people: on the court, and in the room on a story career');
{
  const real = new RegExp('\\{(' + C.REAL_TOKENS.join('|') + ')(:\\w+)?\\}', 'g');
  const bad = [];
  for (const id in C.EVENTS) {
    const src = JSON.stringify(C.EVENTS[id], (k, v) => typeof v === 'function' ? v.toString() : v);
    const m = src.match(real);
    if (m && !C.BASKETBALL_ONLY[id]) bad.push(id + ' ' + [...new Set(m)].join(' '));
  }
  ok(bad.length === 0, `no NBA event outside the basketball list uses a real person (${bad.join('; ') || 'none'})`);
  /* An arc is a story, so it is invented people only, every node. */
  const arcBad = Object.keys(C.ARC_EVENTS).filter((id) => real.test(JSON.stringify(C.ARC_EVENTS[id], (k, v) => typeof v === 'function' ? v.toString() : v)) && (real.lastIndex = 0, true));
  real.lastIndex = 0;
  ok(arcBad.length === 0, `no arc uses a real person (${arcBad.join(', ') || 'none'})`);
  ok(Object.keys(C.BASKETBALL_ONLY).every((id) => C.EVENTS[id] || (C.AM_EVENTS && C.AM_EVENTS[id])), 'every entry on the basketball list is a real event');
  /* The season's beats (career/beats.js) are a pool too, held the same way: a real coach only in
     a beat that says why it is basketball, and no reason kept for a beat that names nobody. */
  const beatReal = Object.keys(C.BEATS).filter((id) => { real.lastIndex = 0; const hit = real.test(JSON.stringify(C.BEATS[id], (k, v) => typeof v === 'function' ? v.toString() : v)); real.lastIndex = 0; return hit; });
  const beatBad = beatReal.filter((id) => !C.BEAT_BASKETBALL[id]).concat(Object.keys(C.BEAT_BASKETBALL).filter((id) => beatReal.indexOf(id) < 0));
  ok(Object.keys(C.BEATS).length >= 50 && beatReal.length > 0 && beatBad.length === 0, `no beat uses a real person except the basketball ones, each with its reason (${beatBad.join(', ') || beatReal.length + ' of ' + Object.keys(C.BEATS).length})`);
  /* Strings outside both pools: allowed only where the line is a known
     basketball context. Comments and the token switch itself are not copy. */
  const src = fs.readFileSync(path.join(HERE, 'career.js'), 'utf8').split('\n');
  const okLine = [/^\s*(\/\/|\*|\/\*)/, /case '/, /high school team', hint: 'Chemistry, and \{coach\}/, /Talk to \{coach\}/, /\{coach\} plays it in the film session/, /Fills \{coach\}/, /\{coach\} wants to try you at/];
  const outside = [];
  let inPool = false, depth = 0;
  src.forEach((line, i) => {
    if (/^const (EVENTS|AM_EVENTS|ARC_EVENTS|TAKES|BEATS) = \{/.test(line)) { inPool = true; depth = 0; }
    if (inPool) { depth += (line.match(/\{/g) || []).length - (line.match(/\}/g) || []).length; if (depth <= 0 && /^\};/.test(line)) inPool = false; return; }
    if (real.test(line) && !okLine.some((r) => r.test(line))) outside.push(i + 1);
    real.lastIndex = 0;
  });
  ok(outside.length === 0, `no real token in copy outside the pools except the basketball lines (${outside.slice(0, 6).join(', ') || 'none'})`);
  /* The invented locker room: three a club, named, never a real player. */
  const L = C.newLife({ seed: 'locker', league });
  L.team = 'BOS';
  L.stage = 'col'; /* off the league there is no real room to read */
  const lk = C.lockerOf(L);
  const realNames = new Set(ROWS.map((r) => r.n || r.name));
  ok(lk.length === 3 && lk.every((m) => m.n && !realNames.has(m.n)), `off the league, every club carries three invented teammates (${lk.map((m) => m.n).join(', ')})`);
  /* A story career in the league reads the REAL room instead (the owner's
     call, 2026-10): the oldest man, the youngest, and the best of the rest,
     all on the club's roster right now, and {topp} a real man elsewhere. */
  {
    const S = C.newLife({ seed: 'locker-real', league, story: true });
    S.stage = 'nba'; S.team = 'BOS';
    if (C.storyOn(S)) {
      const rk = C.lockerOf(S);
      const room = new Set(C.matesOf(S, 'BOS').map((m) => m.n));
      ok(rk.length === 3 && rk.every((m) => room.has(m.n)) && new Set(rk.map((m) => m.n)).size === 3, `a story career's locker room is three different men on its own roster (${rk.map((m) => m.n).join(', ')})`);
      ok(rk[0].age >= Math.max(rk[1].age, rk[2].age) && rk[1].age <= rk[2].age, 'the veteran is the oldest of them and the rookie the youngest');
      const op = C.say(S, '{topp}');
      const elsewhere = C.CLUBS.filter((c) => c !== 'BOS').some((c) => C.matesOf(S, c).some((m) => m.n === op));
      ok(elsewhere && !room.has(op), `{topp} is a real man on another club (${op})`);
      S.stage = 'col';
      ok(C.lockerOf(S).every((m) => m.real == null), 'off the league the room is invented again');
    } else ok(false, 'a new career is a story career');
  }
  ok(Object.values(C.CAST).every((n) => !realNames.has(n)), 'nobody in the recurring cast shares a name with a real player');
  const said = C.say(L, '{tm} {tm2} {tvet} {trook} {tco} {topp} {beat} {critic} {fan} {friend} {trainer}');
  ok(!/\{/.test(said), `every invented token resolves (${said})`);
}

// ── 6. the money and the clock ─────────────────────────────────────────────
section('6. contracts, the cap and the clock');
{
  const L = C.newLife({ seed: 'money', league });
  ok(C.capFor(2027) === 165 && C.capFor(2028) > 165, 'the cap starts at $165M and grows');
  let maxPct = 0, sawFA = 0, sawExt = 0;
  for (const x of all) {
    for (const h of x.L.history) maxPct = Math.max(maxPct, h.sal / C.capFor(h.y));
  }
  for (let i = 0; i < 60; i++) {
    play('fa:' + i, 'random', {}, (M) => {
      const c = M.pending[0];
      if (c && c.id === 'fa') {
        sawFA++;
        for (const o of c.ctx.offers) if (o.salary / C.capFor(M.year) > 0.35 * 1.08 + 0.001) maxPct = 9;
      }
      if (c && c.id === 'extension') sawExt++;
    });
  }
  ok(maxPct <= 0.35 * 1.08 + 0.001, `no deal pays more than the max (${(maxPct * 100).toFixed(1)}% of the cap)`);
  ok(sawFA > 0 && sawExt > 0, `free agency and extensions both happen (${sawFA}, ${sawExt})`);
  ok(L.year === league.latest + 1, `a career starts the season after the data's last (${L.year})`);
}

// ── 9. the people around you, and the moments ─────────────────────────────
section('9. a rival, a life, milestones, and what comes after');
{
  let rivals = 0, rivalBad = [], married = 0, kids = 0, maxKids = 0, after = 0, jerseys = 0, jBad = [], miles = 0, milesMissed = 0;
  for (const x of all) {
    const L = x.L, f = x.f;
    if (L.rival) {
      rivals++;
      const r = L.rival;
      if (!Number.isFinite(r.pts) || r.seasons.some((h) => !Number.isFinite(h.pts) || h.pts > 36)) rivalBad.push(L.seed);
      if (r.seasons.length > 0 && r.name === L.name) rivalBad.push(L.seed + ' shares a name');
    }
    const life = C.lifeOf(L);
    if (life.rel === 'married') married++;
    kids += life.kids; maxKids = Math.max(maxKids, life.kids);
    if (f.after && f.after.length > 10) after++;
    if (f.jersey) {
      jerseys++;
      if (L.history.filter((h) => h.t === f.jersey).length < 7) jBad.push(L.seed);
    }
    /* A career that crossed twenty thousand says so in the story. */
    if (f.totals.pts >= 20000) {
      if (L.log.some((e) => /^20,000 career points/.test(e.t))) miles++; else milesMissed++;
    }
  }
  const n = all.length;
  console.log(`  rival ${rivals}/${n}  married ${married}  kids ${kids}  after ${after}  jerseys ${jerseys}  20k club ${miles}`);
  ok(rivals === all.filter((x) => x.L.draft).length, 'every drafted or undrafted career has a rival from its class');
  ok(rivalBad.length === 0, `the rival's numbers are real numbers (${rivalBad.slice(0, 3).join(', ') || 'none'})`);
  ok(married / n > 0.1 && married / n < 0.9 && maxKids <= 4, `a life happens off the floor (${married} married, at most ${maxKids} kids)`);
  ok(after === n, `every career ends on what comes next (${after} of ${n})`);
  ok(jBad.length === 0 && jerseys > 0, `a retired number means seven years in one city (${jerseys} retired, ${jBad.length} wrong)`);
  ok(milesMissed === 0 && miles > 0, `twenty thousand points is a moment (${miles} logged, ${milesMissed} missed)`);
  const src = fs.readFileSync(path.join(HERE, 'career.js'), 'utf8');
  ok(!/partner'?s name/i.test(src), 'the people in your life are roles');
}

// ── 8. the road: high school, college, and the draft it ends at ───────────
section('8. three hundred careers from high school, and where they land');
{
  const fired8 = {}, bad = [], routes = {}, ages = {};
  let notDone = 0, picks = [], hsPts = [], colPts = [], seeds = [], champ = 0, state = 0, five = 0, at17 = 0;
  const road = [];
  for (const pol of ['first', 'last', 'random']) {
    for (let i = 0; i < 100; i++) {
      let r;
      try { r = play('road:' + pol + ':' + i, pol, { start: 'hs', pos: C.POS[i % 5], arch: C.ARCH_KEYS[i % 6] }); }
      catch (e) { bad.push(pol + i + ': ' + String(e).slice(0, 140)); continue; }
      const { L, seen } = r;
      for (const id of seen) fired8[id] = (fired8[id] || 0) + 1;
      if (!L.retired) notDone++;
      road.push({ L, pol, f: L.final });
      routes[L.bg] = (routes[L.bg] || 0) + 1;
      if (L.draft) picks.push(L.draft.pick || 99);
      const draftAge = (L.history[0] || {}).age;
      /* An undrafted man who goes overseas comes back when he is good enough
         to be noticed, which can be years. Nobody drafts a rec league player
         off a promise any more, so those roads are counted apart. */
      if (draftAge != null && !C.recall(L, 'route.undrafted')) ages[draftAge] = (ages[draftAge] || 0) + 1;
      if (draftAge != null && C.recall(L, 'route.undrafted') && draftAge > 31) bad.push(`${pol}${i}: an undrafted rookie at ${draftAge}`);
      if (draftAge === 18 && !C.recall(L, 'route.reclass')) bad.push(`${pol}${i}: an 18-year-old rookie who never reclassified`);
      for (const h of L.amHist) {
        for (const k of ['pts', 'reb', 'ast', 'gp', 'w', 'l', 'ovr']) if (!Number.isFinite(h[k])) bad.push(`${pol}${i} ${h.lvl} ${h.y}: ${k} is ${h[k]}`);
        const aw = h.aw || [];
        if (h.lvl === 'HS') {
          hsPts.push(h.pts);
          /* Twenty-six games and at most four more in the state tournament. */
          if (h.w + h.l < 26 || h.w + h.l > 30) bad.push(`${pol}${i} ${h.y}: a high school record of ${h.w}-${h.l}`);
          if (aw.includes('hs_mrbb') && h.age < 16) bad.push(`${pol}${i}: Mr. Basketball as a sophomore`);
          if (aw.includes('hs_state')) state++;
          if (h.age === 17) { at17++; if (h.rank <= 25) five++; }
        }
        if (h.lvl === 'NCAA') {
          colPts.push(h.pts);
          /* Thirty-one, a conference tournament, and at most six in March. */
          if (h.w + h.l < 32 || h.w + h.l > 41) bad.push(`${pol}${i} ${h.y}: a college record of ${h.w}-${h.l}`);
          if (h.seed != null) { seeds.push(h.seed); if (h.seed < 1 || h.seed > 16) bad.push(`a ${h.seed} seed`); }
          /* A freshman is 18, or 17 after reclassifying and 19 after a prep or gap year (Phase D). */
          if (aw.includes('c_fr') && (h.age < 17 || h.age > 19)) bad.push(`${pol}${i}: Freshman of the Year at ${h.age}`);
          if (aw.includes('c_npoy') && h.gp < 20) bad.push(`${pol}${i}: Player of the Year in ${h.gp} games`);
          if (aw.includes('c_champ')) champ++;
          if (aw.includes('c_mop') && !aw.includes('c_champ')) bad.push(`${pol}${i}: Most Outstanding Player without the title`);
        }
      }
    }
  }
  ok(bad.length === 0, `nothing throws and every road number is sane (${bad.slice(0, 3).join(' | ') || 'none'})`);
  ok(notDone === 0, `every road career reaches retirement (${notDone} did not)`);
  const q = (a, p) => { const x = a.slice().sort((m, n) => m - n); return x[Math.floor(p * (x.length - 1))]; };
  console.log(`  high school ppg p50 ${q(hsPts, 0.5)} max ${Math.max(...hsPts)}  college ppg p50 ${q(colPts, 0.5)} max ${Math.max(...colPts)}`);
  ok(Math.max(...hsPts) <= 36 && q(hsPts, 0.5) >= 10 && q(hsPts, 0.5) <= 24, 'high school lines are a high school star\'s');
  ok(Math.max(...colPts) <= 33 && q(colPts, 0.5) >= 8 && q(colPts, 0.5) <= 20, 'college lines are a college player\'s');
  /* Every card the road deals is dealt somewhere. */
  const dark = Object.keys(C.AM_EVENTS).filter((id) => !fired8[id]);
  ok(dark.length === 0, `every one of ${Object.keys(C.AM_EVENTS).length} road events is dealt (${dark.join(', ') || 'none dark'})`);
  for (const id of ['hs_summer', 'offers', 'commit', 'signing', 'declare', 'portal', 'amclutch', 'combine', 'hometown_call', 'after']) ok(fired8[id] > 0, `the ${id} card is dealt (${fired8[id] || 0})`);
  /* Every way out of high school is taken by somebody. Overseas is the one a
     blind policy almost never picks (it needs a ranked player who waited past
     junior year), so a policy that wants it walks it on purpose. */
  for (let i = 0; i < 40 && !routes.intl; i++) {
    const L = C.newLife({ seed: 'abroad:' + i, start: 'hs', league });
    let g = 0;
    while (!L.retired && g++ < 3000) {
      if (L.pending.length) {
        const c = L.pending[0];
        let k = 0;
        if (c.id === 'offers') k = c.options.length - 1;
        if (c.id === 'commit') { const j = c.options.findIndex((o) => o.route === 'intl'); k = j >= 0 ? j : 0; }
        C.choose(L, k);
      } else C.step(L);
    }
    if (L.bg === 'intl' && L.amHist.some((h) => h.lvl === 'Overseas') && L.history.length) routes.intl = (routes.intl || 0) + 1;
  }
  ok(routes.oad && routes.senior && routes.gl && routes.intl, `college, four years, the G League and overseas all happen (${JSON.stringify(routes)})`);
  /* 18 only after reclassifying (asserted above); 23 and 24 after a prep year,
     four seasons and a year stashed overseas. */
  ok(Object.keys(ages).every((a) => a >= 18 && a <= 24) && (ages[19] || 0) > (ages[23] || 0) + (ages[24] || 0), `a rookie is 19 to 22, with the Phase D roads either side (${JSON.stringify(ages)})`);
  ok(champ > 0 && state > 0, `titles happen at both levels (${state} state, ${champ} national)`);
  ok(seeds.length > 0 && seeds.filter((x) => x === 1).length / seeds.length < 0.25, `a 1 seed is the top of the field, not the norm (${seeds.filter((x) => x === 1).length} of ${seeds.length})`);
  /* A five-star is rare. Measured: about one in five of these players, all of
     whom are on the road to the league. */
  ok(five / at17 > 0.06 && five / at17 < 0.32, `about one in five is a five-star by 17 (${(five / at17 * 100).toFixed(0)}%)`);
  /* THE ROAD ENDS WHERE THE BACKGROUNDS DO. A road that hands out better
     players than draft night does makes skipping it a mistake, and the other
     way round makes playing it a chore. So the bands are section 2's. */
  const rnd = road.filter((x) => x.pol === 'random');
  const share = (f) => rnd.filter(f).length / rnd.length;
  const mvp = share((x) => x.f.totals.mvp > 0), hof = share((x) => x.f.score >= 55), star = share((x) => x.f.totals.star > 0);
  const drafted = picks.filter((p) => p <= 60).length / picks.length;
  console.log(`  MVP ${(mvp * 100).toFixed(1)}%  All-Star ${(star * 100).toFixed(0)}%  Hall ${(hof * 100).toFixed(0)}%  drafted ${(drafted * 100).toFixed(0)}%`);
  ok(mvp < 0.07, `an MVP from the road is as rare as from draft night (${(mvp * 100).toFixed(1)}%)`);
  ok(hof > 0.08 && hof < 0.42, `the Hall rate sits in section 2's band (${(hof * 100).toFixed(0)}%)`);
  /* ABOUT ONE CAREER IN FIVE IS AN ALL-STAR: the owner's call, 2026-10-15,
     20 to 25%. A career is a free one (section 2, the generated road) or a
     Pro one (here, the road from high school), counted equally. They sit
     about five points apart, because a played road beats one the game plays
     for you, so each alone sits on an edge of a five point band. Never move
     the band to meet the game: tune the game (BAL.star) to the band. */
  const free = FREE.filter((x) => x.f.totals.star > 0).length / Math.max(1, FREE.length);
  const both = (free + star) / 2;
  ok(FREE.length >= 500, `section 2 measured its free careers (${FREE.length})`);
  ok(both >= 0.20 && both <= 0.25, `about one career in five makes an All-Star team (${(both * 100).toFixed(2)}%: free ${(free * 100).toFixed(2)}, Pro ${(star * 100).toFixed(2)}; band 20 to 25)`);
  ok(drafted > 0.8 && drafted < 1, `most of them are drafted, not all (${(drafted * 100).toFixed(0)}%)`);
  /* A COLLEGE SUMMER IS NOT A PRO SUMMER. The summer card was the league's and
     colYear deals it too, so a freshman read "Your first summer as a pro" over
     Summer League. Reported by a player. Every summer card a college year deals
     is read, and the pro words and pro programs may not be on it. */
  {
    const PRO = /\bpro\b|camp opens|summer league|national team|private skills|slows the decline/i;
    let colCards = 0, proCards = 0, nbaCards = 0;
    const leaks = [];
    for (let i = 0; i < 40; i++) {
      const L = C.newLife({ seed: 'colsum:' + i, start: 'hs', league, pos: C.POS[i % 5] });
      let g = 0;
      while (!L.retired && g++ < 3000 && L.history.length < 2) {
        if (L.pending.length) {
          const c = L.pending[0];
          if (c.id === 'training') {
            const words = [c.title, c.text].concat(c.options.map((o) => o.label + ' ' + (o.hint || ''))).join(' | ');
            if (!L.team) { colCards++; if (PRO.test(words)) leaks.push(L.age + ': ' + words.slice(0, 120)); }
            else { nbaCards++; if (/summer league|first summer as a pro/i.test(words)) proCards++; }
          }
          C.choose(L, i % Math.max(1, c.options.length));
        } else C.step(L);
      }
    }
    ok(colCards > 20 && leaks.length === 0, `a college summer card says nothing about the pros (${colCards} read, ${leaks.length} leaked${leaks[0] ? ': ' + leaks[0] : ''})`);
    ok(nbaCards > 20 && proCards > 0, `and the league's summer card still does (${proCards} of ${nbaCards})`);
  }
  /* And the road round-trips through JSON like the league half does. */
  const a = play('road:det', 'random', { start: 'hs', pos: 'PG', arch: 'floor' }).L;
  let M = C.newLife({ seed: 'road:det', start: 'hs', pos: 'PG', arch: 'floor', league }), g = 0;
  while (!M.retired && g++ < 3000) {
    M = JSON.parse(JSON.stringify(M));
    if (M.pending.length) C.choose(M, pickFor('random', M, M.pending[0])); else C.step(M);
  }
  ok(JSON.stringify(M.amHist) === JSON.stringify(a.amHist) && JSON.stringify(M.history) === JSON.stringify(a.history),
    'a road career reloaded before every press is the same career');
  const src = fs.readFileSync(path.join(HERE, 'career.js'), 'utf8');
  ok(/AM_EVENTS/.test(src), 'the road reads its own cards');
}

section('10. the press room, the persona, the look');
{
  /* Every topic is asked somewhere, and every answer is a tone the engine
     knows. A topic nothing reaches is a microphone nobody ever stands at. */
  const topics = {};
  let tonesOk = true, pressN = 0;
  /* An MVP is one career in fifty or so, so a fixed sample is a coin toss on
     whether that podium is reached. The claim is that every topic CAN be held,
     so it searches until each one has been, past the first 260. */
  const allHeld = () => Object.keys(C.PRESSERS).every((t) => topics[t]);
  for (let i = 0; i < 900 && (i < 260 || !allHeld()); i++) {
    play('press' + i, ['first', 'last', 'random'][i % 3], { start: i % 2 ? 'hs' : 'draft' }, (L) => {
      const c = L.pending[0];
      if (c && c.id === 'presser') {
        topics[c.topic] = 1;
        if (c.options.some((o) => !C.TONES[o.tone])) tonesOk = false;
      }
      pressN += 0;
    });
  }
  ok(Object.keys(C.PRESSERS).every((t) => topics[t]), `every press conference topic is held somewhere (${Object.keys(topics).join(', ')})`);
  ok(tonesOk, 'every answer carries a tone the engine knows');
  /* A press conference moves the meters a little and the reputation a lot,
     and the persona is read off the reputation, never stored. */
  const L = C.newLife({ seed: 'press:unit', start: 'draft', league });
  const card = C.presserCard(L, 'title');
  L.pending.unshift(card);
  const before = JSON.stringify(L.rep), fame0 = L.m.fame;
  const k = card.options.findIndex((o) => o.tone === 'team');
  const r = C.choose(L, k);
  ok(r && r.text && JSON.stringify(L.rep) !== before && Math.abs(L.m.fame - fame0) <= 5, `an answer moves the reputation and barely the meters (${before} to ${JSON.stringify(L.rep)})`);
  ok(!('persona' in L), 'the persona is not stored on the career');
  L.rep = { fans: 20, resp: 20 }; const v = C.personaOf(L);
  L.rep = { fans: 80, resp: 80 }; const f = C.personaOf(L);
  ok(v === 'Villain' && f === 'Face of the league', `the corners of the grid are the two ends (${v}, ${f})`);
  /* Every one of the nine is somebody a way of answering arrives at. */
  const all = {};
  const style = (kind) => (M, c) => {
    if (c.id === 'presser') {
      const want = { villain: ['cocky'], quiet: ['cold'], show: ['showman'], face: ['team', 'humble', 'loyal'], low: ['cold'], fan: ['showman', 'loyal'] }[kind] || [];
      for (const t of want) { const j = c.options.findIndex((o) => o.tone === t); if (j >= 0) return j; }
      return 0;
    }
    const rp = C.EVENT_REP[c.id];
    if (!rp) return 0;
    const sc = (x) => ({ villain: -x[0] - x[1], quiet: -x[0] + x[1], show: x[0] - x[1], face: x[0] + x[1], pro: x[1] - Math.abs(x[0]),
      low: -x[0] - Math.abs(x[1]), loose: -x[1] - Math.abs(x[0]), fan: x[0] - Math.abs(x[1]), mid: -Math.abs(x[0]) - Math.abs(x[1]) })[kind];
    let best = 0; rp.forEach((x, i) => { if (sc(x) > sc(rp[best])) best = i; });
    return best;
  };
  for (const kind of ['villain', 'quiet', 'show', 'face', 'pro', 'low', 'loose', 'fan', 'mid']) {
    for (let i = 0; i < (QUICK ? 60 : 140); i++) {
      const M = C.newLife({ seed: 'persona:' + kind + i, start: i % 2 ? 'hs' : 'draft', league });
      const pick = style(kind);
      let g = 0;
      while (!M.retired && g++ < 4000) { if (M.pending.length) C.choose(M, pick(M, M.pending[0])); else C.step(M); }
      all[C.personaOf(M)] = 1;
    }
  }
  /* Villain is rare by design (about one villain-style career in a hundred
     and forty ends there), so a fixed sample is a coin flip on whether it is
     met. A persona not met yet is searched for further, with the style that
     aims at it, up to a bound: the claim is that it can be reached. */
  const AIM = ['villain', 'low', 'quiet', 'loose', 'mid', 'pro', 'show', 'fan', 'face'];
  C.PERSONAS.flat().forEach((p, j) => {
    for (let i = 0; !all[p] && i < 600; i++) {
      const M = C.newLife({ seed: 'persona+:' + AIM[j] + i, start: i % 2 ? 'hs' : 'draft', league });
      const pick = style(AIM[j]);
      let g = 0;
      while (!M.retired && g++ < 4000) { if (M.pending.length) C.choose(M, pick(M, M.pending[0])); else C.step(M); }
      all[C.personaOf(M)] = 1;
    }
  });
  const missing = C.PERSONAS.flat().filter((p) => !all[p]);
  ok(missing.length === 0, `all nine personas are reachable (${missing.join(', ') || 'all nine'})`);
  ok(Object.keys(C.EVENT_REP).every((id) => (C.EVENTS[id] || C.TEAM_EV[id]) && (C.EVENTS[id] || C.TEAM_EV[id]).options.length === C.EVENT_REP[id].length),
    'every reputation row names a real event and one entry per option');
  /* The look: a whitelist of short plain values, and the drawing's own
     fallback for anything it does not know. */
  const look = C.cleanLook({ skin: 3, hair: 'afro', hc: 2.4, beard: '<b>', band: 'x'.repeat(20), evil: 'yes', shoes: 'red' });
  ok(look.skin === 3 && look.hair === 'afro' && look.hc === 2 && !('beard' in look) && !('band' in look) && !('evil' in look),
    `a look keeps only short plain values on known keys (${JSON.stringify(look)})`);
  const BL = require('./baller.js');
  const n = BL.normal({ hair: 'mullet', skin: 40, shoes: 'red' });
  ok(n.hair === BL.DEFAULT.hair && n.skin === BL.SKINS.length - 1 && n.shoes === 'red', 'the drawing falls back on anything it does not know');
  ok(JSON.stringify(BL.lookFor('Same Name')) === JSON.stringify(BL.lookFor('Same Name')), 'a name always hashes to the same look');
  const looks = new Set(); for (let i = 0; i < 200; i++) looks.add(JSON.stringify(BL.lookFor('n' + i)));
  ok(looks.size > 150, `two hundred names are not two hundred twins (${looks.size} looks)`);
  /* The drawing is a sprite, built of parts. Every pose of every look keeps
     each part off the grid's edge (an edge eats the outline, which is how a
     flat top first came out with its crown sliced off), has a head, two hands
     and two shoes, breathes (the second frame differs), and is shaded rather
     than flat: a figure in a handful of colours is the rectangle man this
     replaced. */
  {
    const poses = ['stand', 'ball', 'up', 'trophy', 'suit', 'cap'];
    const edge = [], missing = [], still = [], flat = [];
    for (let i = 0; i < 40; i++) {
      const lk = BL.lookFor('sprite' + i);
      for (const pose of poses) {
        const o = { c1: '#1d428a', c2: '#ffc72c', num: i % 100, pose };
        const parts = BL.paint(lk, Object.assign({ parts: true }, o));
        const names = new Set();
        for (let y = 0; y < BL.H; y++) for (let x = 0; x < BL.W; x++) {
          const n = parts[y][x];
          if (!n) continue;
          names.add(n.replace(/-?1$/, ''));
          if (x === 0 || x === BL.W - 1 || y === 0 || y === BL.H - 1) edge.push(`${pose} ${lk.hair} ${n} at ${x},${y}`);
        }
        const has = (re) => [...names].some(n => re.test(n));
        for (const [need, re] of [['head', /^head$/], ['hand', /hand$|^grip$/], ['shoe', /^shoe$/]]) if (!has(re)) missing.push(`${pose} ${lk.hair}: no ${need}`);
        const f0 = BL.paint(lk, o), f1 = BL.paint(lk, Object.assign({ frame: 1 }, o));
        if (JSON.stringify(f0) === JSON.stringify(f1)) still.push(pose);
        const cols = new Set(); f0.forEach(r => r.forEach(c => { if (c) cols.add(c); }));
        /* 22 and not 24 since the camera moved to the 3/4 corner: the far ear
           is hidden and the face is a narrower strip, so a bald man standing
           measured 23. A count only ever stood in for shading, so the claim is
           asked directly too: the jersey is lit in at least three of its tones.
           20 since the crew neck: the higher neckline covers the chest skin, so
           a buzz cut standing measured 21 with the jersey still in its tones. */
        if (cols.size < 20) flat.push(`${pose} ${lk.hair} (${cols.size})`);
        if (pose !== 'suit' && pose !== 'cap' && pose !== 'trophy') { const J = new Set(BL.ramp('#1d428a')), seen = new Set(); f0.forEach(r => r.forEach(c => { if (J.has(c)) seen.add(c); })); if (seen.size < 3) flat.push(`${pose} ${lk.hair} jersey`); }
      }
    }
    ok(!edge.length, `no part of the sprite touches the grid's edge (${edge.slice(0, 3).join('; ') || 'none'})`);
    ok(!missing.length, `every pose has a head, hands and shoes (${missing.slice(0, 3).join('; ') || 'all'})`);
    ok(!still.length, `every pose breathes (${still.slice(0, 3).join(', ') || 'all'})`);
    ok(!flat.length, `every figure is shaded, not flat (${flat.slice(0, 3).join('; ') || 'all'})`);
  }
  /* An old save, from before looks and reputations, still plays and still
     has a persona. */
  const O = C.newLife({ seed: 'old:save', start: 'draft', league });
  delete O.look; delete O.rep;
  let g2 = 0;
  while (!O.retired && g2++ < 3000) { if (O.pending.length) C.choose(O, 0); else C.step(O); }
  ok(O.retired && typeof C.personaOf(O) === 'string', 'a save from before any of this plays to the end');
}

// ── 11. Phase E: the generated road, legacy, difficulty, challenges ───────
section('11. Phase E: the generated road, a son, difficulty and challenges');
{
  const run11 = (L, pol) => { let g = 0; while (!L.retired && g++ < 4000) { if (L.pending.length) C.choose(L, pickFor(pol || 'random', L, L.pending[0])); else C.step(L); } return L; };
  /* A generated road is the real road, played for him and stopped at the
     combine: the same seed is the same road, and two seeds are two roads. */
  const a = C.generateRoad({ seed: 'g1', league }), b = C.generateRoad({ seed: 'g1', league }), c = C.generateRoad({ seed: 'g2', league });
  ok(JSON.stringify(a) === JSON.stringify(b), 'the same seed generates the same road');
  ok(C.roadStory(a).join() !== C.roadStory(c).join(), 'two seeds generate two different roads');
  let atCombine = 0, gens = 60, starts = new Set();
  for (let i = 0; i < gens; i++) {
    const L = C.generateRoad({ seed: 'gen' + i, league, pos: C.POS[i % 5] });
    if (L.stage === 'nba' && L.pending[0] && L.pending[0].id === 'combine' && L.amHist.length && L.opt.gen === 1) atCombine++;
    starts.add(C.roadStory(L).join(' '));
  }
  ok(atCombine === gens, `every generated road stops at the draft combine (${atCombine} of ${gens})`);
  ok(starts.size >= gens * 0.97, `and no two launching points are the same (${starts.size} of ${gens} distinct)`);
  /* NORMAL IS EVERY CAREER BEFORE PHASE E, TO THE BIT. */
  const n1 = run11(C.newLife({ seed: 'n1', league, start: 'hs' })), n2 = run11(C.newLife({ seed: 'n1', league, start: 'hs', diff: 'normal' }));
  ok(JSON.stringify(n1) === JSON.stringify(n2), 'a Normal career is the same career with no difficulty at all');
  ok(!n2.opt.diff, 'and Normal is never written onto the save');
  const h = run11(C.newLife({ seed: 'n1', league, start: 'hs', diff: 'hard' }));
  ok(h.opt.diff === 'hard' && JSON.stringify(h.history) !== JSON.stringify(n1.history), 'Hard plays a different career off the same seed');
  /* A son: the father's name on every card, the league he left, and a start
     after he retired. */
  const dad = run11(C.generateRoad({ seed: 'dad', league }));
  const T = C.totals(dad), H = dad.history;
  const par = { id: dad.seed, name: dad.name, num: dad.num, pos: dad.pos, pts: T.pts, seasons: T.seasons, score: dad.final.score, verdict: dad.final.verdict,
    rings: T.rings, star: T.star, hof: dad.final.ending.hof, clubs: [...new Set(H.map((x) => x.t))], jersey: dad.final.jersey, gen: 1, end: H[H.length - 1].y, age: H[H.length - 1].age };
  const son = C.newLife({ seed: 'son', league, start: 'hs', parent: par, parentLeague: C.leagueEnd(dad), name: 'Kid ' + dad.name.split(' ').pop() });
  ok(son.parent && son.origin === 'pro_son' && C.say(son, '{father}') === dad.name, `a son's father is the career he came from (${C.say(son, '{father}')})`);
  ok(son.year > H[H.length - 1].y, `he starts after his father's last season (${son.year} after ${H[H.length - 1].y})`);
  ok(C.recall(son, 'origin.father').v === T.pts, 'and the points to pass are his father\'s real points');
  const coachDad = JSON.stringify(dad.league.coach), coachSon = JSON.stringify(son.league.coach);
  ok(coachDad !== coachSon && Object.keys(son.league.coach).length === 30, 'the league he starts in is his father\'s, played forward');
  /* Every challenge reads the career, and a challenge that fixes the
     difficulty fixes it. */
  const hard = C.newLife({ seed: 'ch', league, challenge: 'ch_hard', diff: 'easy' });
  ok(hard.challenge === 'ch_hard' && hard.opt.diff === 'hard', 'The hard way plays on Hard whatever was picked');
  const late = run11(C.generateRoad({ seed: 'late1', league, challenge: 'ch_late' }));
  const cs = C.challengeOf(late);
  ok(cs && typeof cs.prog === 'string' && cs.prog.length > 2 && cs.met === C.CHALLENGES.ch_late.test(late), `a challenge reports where it stands ("${cs && cs.prog}")`);
  ok(late.draft && (late.draft.pick == null || late.draft.pick > 14), `Second round starts him low on the board (pick ${late.draft && late.draft.pick})`);
  /* The written story: chapters, true numbers, no junk. */
  const st = C.careerStory(dad);
  ok(st.length >= 4 && st.some((x) => x.h === 'The league') && st.every((x) => !(/undefined|NaN|\{[a-z]+\}/.test(x.p) || DASH.test(x.p))), `a career's story has its chapters and no junk (${st.map((x) => x.h).join(', ')})`);
  ok(new RegExp(T.pts.toLocaleString('en-US')).test(st.map((x) => x.p).join(' ')), 'and the points in it are the career\'s');
}

/* Six archetypes for each position, named for that position, each on one of
   the six base kinds the sim reads; and a size that moves the ratings. */
{
  section('11c. archetypes by position, and height and weight');
  const names = new Set();
  let bad = [];
  for (const p of C.POS) {
    const ks = C.archesFor(p);
    if (ks.length !== 6) bad.push(p + ' has ' + ks.length);
    const nm = new Set(ks.map((k) => C.ARCHES[k].name));
    if (nm.size !== 6) bad.push(p + ' repeats a name');
    for (const k of ks) { const a = C.ARCHES[k]; if (a.pos !== p || C.ARCH_KEYS.indexOf(a.base) < 0 || DASH.test(a.name + a.blurb)) bad.push(k); names.add(p + a.name); }
    const L = C.newLife({ seed: 'arch:' + p, pos: p, arch: C.archesFor(p === 'C' ? 'PG' : 'C')[0], league });
    if (C.ARCHES[L.arch].pos) bad.push(p + ' took another position\'s archetype');
  }
  ok(!bad.length, `six archetypes a position, all its own (${bad.join('; ') || C.POS.map((p) => C.archesFor(p).length).join('/')})`);
  const tall = C.newLife({ seed: 'size', pos: 'C', arch: 'c_rim', ht: 88, wt: 290, league });
  const small = C.newLife({ seed: 'size', pos: 'C', arch: 'c_rim', ht: 81, wt: 225, league });
  ok(tall.rt.reb > small.rt.reb && tall.rt.ath < small.rt.ath && tall.dur < small.dur, `a big center rebounds more, moves less and breaks down sooner (reb ${tall.rt.reb}/${small.rt.reb}, ath ${tall.rt.ath}/${small.rt.ath}, dur ${tall.dur}/${small.dur})`);
  ok(tall.ht === 88 && tall.wt === 290 && C.newLife({ seed: 'size', pos: 'PG', ht: 90, league }).ht === 78, 'a size outside the position is held to its range');
  const old = C.newLife({ seed: 'size:old', pos: 'SF', arch: 'twoway', league });
  ok(old.ht === 79 && C.ARCHES[old.arch].name === 'Two-way wing', `a career with no size picked stands at the middle of its position, and an old archetype still reads (${old.ht})`);
}

/* The rotation adds up, you are in it once, and the league moves around you. */
{
  section('11d. the rotation and a league that moves');
  const L = C.newLife({ seed: 'rot', league, start: 'draft' });
  let g = 0, checked = 0, bad = [];
  const start = {}, seenGp = {};
  let twoAway = 0;
  for (const c of C.CLUBS) start[c] = C.matesOf(L, c).map((m) => m.n).join('|');
  while (!L.retired && g++ < 4000 && L.year < L.league.latest + 5) {
    if (L.pending.length) C.choose(L, 0); else C.step(L);
    const R = C.rotationOf(L);
    if (!R || !L.season || !L.season.gp || seenGp[L.year + ':' + L.season.gp]) continue;
    seenGp[L.year + ':' + L.season.gp] = 1;
    checked++;
    const tot = R.list.reduce((a, x) => a + x.min, 0), you = R.list.filter((x) => x.you);
    if (Math.abs(tot - 240) > 1) bad.push(L.year + ': ' + tot + ' minutes');
    if (you.length !== 1 || you[0].rank !== R.rank) bad.push(L.year + ': you are not in it once');
    const five = R.list.slice(0, 5);
    if (five.map((x) => x.slot).join() !== 'PG,SG,SF,PF,C') bad.push(L.year + ': the five do not cover the positions');
    if (R.list.slice(5).some((x, i, a) => i && x.min > a[i - 1].min + 0.05)) bad.push(L.year + ': the bench is out of order');
    if (five.some((x) => Math.abs(C.POS.indexOf(x.pos) - C.POS.indexOf(x.slot)) >= 2) && R.list.slice(5).some((y) => y.min > 0)) twoAway++;
    if (R.list.filter((x) => x.slot).some((x) => !x.you) && !R.list.some((x) => x.slot) ) bad.push('no starters');
  }
  ok(checked > 3 && !bad.length, `the rotation adds to 240 with you in it once (${checked} looks${bad.length ? ': ' + bad.slice(0, 2).join('; ') : ''})`);
  ok(twoAway === 0, `nobody starts two positions from his own while the bench has a man (${twoAway})`);
  /* bestFive is the best five: checked against every way of choosing five
     and seating them, on rosters drawn from the real league. */
  let worse = 0;
  for (const c of C.CLUBS.slice(0, 8)) {
    const ms = C.matesOf(L, c).slice(0, 8).map((m) => ({ v: Math.max(0.1, m.w), pos: m.pos }));
    const got = C.bestFive(ms).score;
    let best = 0;
    const perm = (used, j, sc) => { if (j === 5) { best = Math.max(best, sc); return; } ms.forEach((m, i) => { if (!used.includes(i)) perm(used.concat([i]), j + 1, sc + m.v * C.fitAt(m.pos, C.POS[j], null)); }); };
    perm([], 0, 0);
    if (got < best - 1e-9) worse++;
  }
  ok(worse === 0, `the starting five is the best five that covers the positions (${worse} of 8 beaten by brute force)`);
  const moved = C.CLUBS.filter((c) => C.matesOf(L, c).map((m) => m.n).join('|') !== start[c]).length;
  const feedMoves = (L.feed || []).filter((f) => f.k === 'move').length;
  ok(moved >= 25 && feedMoves > 0, `rosters change over four summers (${moved} of 30 clubs, ${feedMoves} moves in the news)`);
  const R0 = C.rostOf(L), sizes = C.CLUBS.map((c) => R0[c].length);
  ok(Math.min(...sizes) >= 13 && Math.max(...sizes) <= 15, `every club carries thirteen to fifteen (${Math.min(...sizes)} to ${Math.max(...sizes)})`);
}

/* A Saturday contest names its field and its scores, and they have to agree
   with the headline: a champion is first, a loss is not, the final is ordered,
   nobody is in it twice, and a three-point loss is out in round one. */
{
  section('11b. All-Star Saturday: who you were up against');
  let n = 0, bad = [], kinds = {}, realIn = 0, seatsIn = 0;
  const realNames = new Set(ROWS.map((r) => r.n));
  for (let s = 0; s < 400 && n < 120; s++) {
    const L = C.newLife({ seed: 'contest:' + s, league });
    for (let k = 0; k < 4000 && !L.retired; k++) {
      const c = L.pending[0];
      if (c && c.id === 'allstar') {
        const r = C.choose(L, s % 2), ct = r.contest; n++;
        kinds[ct.kind] = (kinds[ct.kind] || 0) + 1;
        const won = r.tone === 'gold', mine = ct.rows.find((x) => x.you), fin = ct.rows.filter((x) => x.f != null);
        if (won !== (mine.place === 1)) bad.push(s + ': headline and place disagree');
        if (new Set(ct.rows.map((x) => x.n)).size !== ct.rows.length) bad.push(s + ': a name twice');
        if (fin.some((x, i) => i && x.f >= fin[i - 1].f)) bad.push(s + ': the final is out of order');
        if (ct.kind === 'three' && !won && mine.f != null) bad.push(s + ': a three-point loss reached the final');
        if (ct.rows.some((x) => /undefined|NaN/.test(x.n + x.club))) bad.push(s + ': junk in a row');
        if (!L.log.some((x) => x.t.startsWith(ct.name + ':'))) bad.push(s + ': no log line');
        realIn += ct.rows.filter((x) => !x.you && realNames.has(x.n)).length; seatsIn += ct.rows.length - 1;
        break;
      }
      if (c) C.choose(L, 0); else C.step(L);
    }
  }
  ok(n >= 60 && kinds.dunk && kinds.three, `contests reached in the sweep (${n}: ${JSON.stringify(kinds)})`);
  ok(!bad.length, `every field agrees with its result${bad.length ? ': ' + bad.slice(0, 3).join('; ') : ''}`);
  ok(realIn / seatsIn > 0.6, `the field is mostly real players (${realIn} of ${seatsIn} seats)`);
}

/* ── 12. the front office, the bench and the summer ──────────────────────
   Reported by the owner: trades only happened when a card said so, a talk
   with the coach was one button and a coin, the rosters had Curry at
   shooting guard, and a summer could move a man twelve points. */
{
  section('12. positions, the deadline, the coach and how a player changes');
  if (league.rs) {
    const where = (n) => { for (const c of C.CLUBS) { const p = league.roster[c].find((x) => x[0] === n); if (p) return p; } return null; };
    const want = { 'Stephen Curry': 'PG', 'Jalen Brunson': 'PG', 'Shai Gilgeous-Alexander': 'PG', 'Nikola Jokić': 'C', 'Draymond Green': 'PF' };
    const wrongPos = Object.keys(want).filter((n) => where(n) && where(n)[1] !== want[n]);
    ok(!wrongPos.length, `real men play the position the data lists (${wrongPos.map((n) => n + ' at ' + where(n)[1]).join(', ') || 'Curry PG, Jokic C, Green PF'})`);
    const noPG = C.CLUBS.filter((c) => !league.roster[c].some((x) => x[1] === 'PG'));
    ok(noPG.length <= 3, `a point guard on nearly every club (${noPG.length} without: ${noPG.join(', ')})`);
    const cur = where('Stephen Curry');
    ok(cur && cur[3] >= 4.5, `a season cut short by injury is not a worse player (Curry's worth ${cur && cur[3]})`);
    /* His worth is measured at 38, so the season he joins at 39 takes one
       year off it and not a lifetime: the old rule discounted every year past
       thirty and left him a quarter of himself. */
    /* A man the real ratings cover is rated for the season about to be
       played, so he is aged from the season after it. */
    const L0 = C.newLife({ seed: 'age:check', league, story: true });
    L0.year = (cur && cur[5] ? cur[4] : league.rs - 1) + 1;
    const now = C.matesOf(L0, 'GSW').find((m) => m.n === 'Stephen Curry');
    ok(now && now.w >= cur[3] * 0.7 && now.w < cur[3], `and he is aged one year, not nine (${now && now.w} against ${cur && cur[3]})`);
  }
  /* The deadline and the coach, over careers played three ways. */
  let dl = 0, traded = 0, swap = 0, stars = 0, badName = 0, talks = 0, focusPaid = 0, focusSet = 0, up = 0, cut = 0;
  let dlDeals = 0, badHead = [];
  let dupNames = 0, bigSummer = 0, bigSkill = 0, summers = 0, legsFirst = 0, legsN = 0, posTalk = 0, posFar = 0, notFive = 0, fiveChecks = 0, outranked = [], starChecks = 0;
  const kinds = new Set();
  for (let k = 0; k < 90; k++) {
    const L = C.newLife({ seed: 'fo:' + k, league, story: true });
    let g = 0, prev = null;
    while (!L.retired && g++ < 4000) {
      if (L.pending.length) {
        const c = L.pending[0];
        if (c.id === 'deadline') {
          dl++; kinds.add(c.ctx.why);
          const gm = C.say(L, '{gm}'), from = L.team, i = k % 4;
          const R = C.rostNow(L), had = R[c.ctx.dests[0]].map((e) => e.n).concat(R[c.ctx.dests[1]].map((e) => e.n));
          const res = C.choose(L, i);
          if (L.team !== from) {
            traded++;
            if (C.matesOf(L, from).some((m) => had.indexOf(m.n) >= 0)) swap++;
            if (/{gm}/.test(res.text) || (res.text.indexOf(C.say(L, '{gm}')) >= 0 && C.say(L, '{gm}') !== gm)) badName++;
          }
          continue;
        }
        if (c.id === 'coach_talk') {
          talks++;
          const ks = c.ctx.ks, i = ks.indexOf('focus') >= 0 && k % 2 ? ks.indexOf('focus') : (k + talks) % ks.length;
          if (ks[i] === 'pos') { posTalk++; const was = L.pos; C.choose(L, i); if (L.pos !== was && Math.abs(C.POS.indexOf(L.pos) - C.POS.indexOf(was)) !== 1) posFar++; continue; }
          if (ks[i] === 'focus') focusSet++;
          C.choose(L, i); continue;
        }
        C.choose(L, (L.steps * 7 + c.key.length * 3) % c.options.length);
        continue;
      }
      /* Ask the coach once a season, as a player who wants a word. */
      if (L.team && L.phase === 'early' && (!L.flags.acts || L.flags.acts.y !== L.year)) { L.cash = Math.max(L.cash, 0.5); C.act(L, 'coach'); continue; }
      const before = L.phase === 'po' || L.phase === 'late' ? Object.assign({}, L.rt) : null, ovr0 = C.ovrOf(L), age0 = L.age, foc = L.focus && L.focus.k;
      const out = C.step(L);
      for (const b of out.beats) {
        if (/starting five|real spot|fourth quarter/.test(b.text)) up++;
        if (/cuts your minutes/.test(b.text)) cut++;
        if (/summer project paid off/.test(b.text)) focusPaid++;
        if (/^Deadline/.test(b.text)) {
          dlDeals++;
          /* The first man named is the one the deal is about. */
          const m = /have traded (.+?)(?:,| and | to the )/.exec(b.text);
          const nm = m && m[1];
          const hits = C.CLUBS.map((c) => C.matesOf(L, c).find((e) => e.n === nm)).filter(Boolean);
          if (hits.length > 1) dupNames++;
          else if (hits[0] && C.show(hits[0].ovr) >= 90 && hits[0].age <= 30) stars++;
          if (!/^Deadline(?: deal)?: the [\w .']+ have traded .+ to the [\w .']+ (for .+|to clear cap space|for cash considerations)\.$/.test(b.text)) badHead.push(b.text);
        }
      }
      if (before && out.beats.some((b) => b.kind === 'dev')) {
        summers++;
        const gain = C.ovrOf(L) - ovr0;
        if (gain > 9) bigSummer++;
        for (const r of C.RATINGS) if (L.rt[r] - before[r] > 8 + (r === foc ? 2 : 0)) bigSkill++;
        if (age0 >= 31) { legsN++; if (before.ath - L.rt.ath >= before.sho - L.rt.sho) legsFirst++; }
      }
      if (L.team && L.season && L.season.gp && L.phase === 'early') {
        const role = C.roleOf(L), rot = C.rotationOf(L);
        fiveChecks++;
        if (role.starter !== !!rot.slot && role.min >= 22 && role.min <= 26) notFive++;
        const me = C.effOvr(L), you = rot.list.find((x) => x.you);
        for (const x of rot.list) {
          if (x.you || x.ovr == null || x.ovr <= me + C.CLEAR_GAP) continue;
          starChecks++;
          if (x.min <= you.min || x.rank > you.rank || role.min > x.min) outranked.push(x.n + ' ' + C.show(x.ovr) + ' (' + x.min + ' min, #' + x.rank + ') under you ' + C.show(C.ovrOf(L)) + ' (' + you.min + ', #' + you.rank + ')');
        }
      }
    }
  }
  /* Reported by a player: an 85 first in the rotation over a 95 point guard. */
  ok(starChecks > 200 && outranked.length === 0, `a teammate clearly better than you plays more and ranks higher (${outranked.length} of ${starChecks}: ${outranked.slice(0, 2).join(' | ')})`);
  ok(dl >= 25 && kinds.size >= 2, `the deadline calls about you, for more than one reason (${dl} calls: ${[...kinds].join(', ')})`);
  ok(traded >= 8 && swap === traded, `a deadline trade sends a named man back the other way (${swap} of ${traded})`);
  /* A deadline blockbuster happens in the real league (a star or two a
     decade), but a young superstar moving most Februaries is a league nobody
     would recognize. */
  ok(stars <= Math.max(2, dlDeals * 0.02), `a young superstar rarely moves at the deadline (${stars} of ${dlDeals} deadline deals)`);
  ok(dlDeals > 100 && badHead.length === 0, `a deadline headline reads like a newsroom wrote it: who traded what to whom for what (${badHead.slice(0, 2).join(' | ') || dlDeals + ' deals'})`);
  ok(dupNames === 0, `no two men in the league share a name (${dupNames} deadline names found twice)`);
  ok(badName === 0, `the result names the general manager who made the call, not the new one (${badName})`);
  ok(talks >= 300, `a talk with the coach is a conversation with options (${talks} talks)`);
  ok(focusSet > 30 && focusPaid >= focusSet * 0.5, `a coach's summer project pays off in the summer (${focusPaid} of ${focusSet})`);
  ok(posTalk > 5 && posFar === 0, `a position change is only ever to the spot next door (${posTalk} asked, ${posFar} too far)`);
  ok(up > 40 && cut > 40 && up < cut * 2.5 && cut < up * 2.5, `the coach both promotes and cuts on what you show (${up} up, ${cut} down)`);
  ok(summers > 500 && bigSummer === 0, `no summer moves a man more than nine (${bigSummer} of ${summers})`);
  ok(bigSkill === 0, `and no skill more than seven, eight with rounding (${bigSkill})`);
  ok(legsN > 40 && legsFirst / legsN > 0.65, `past thirty the legs go before the jumper (${legsFirst} of ${legsN})`);
}

/* ONE MOVE A MAN A SUMMER, AND REAL MEN BEFORE INVENTED ONES. A player
   reported a summer that traded Jaylon Tyson to the Pelicans and signed him
   to the Hornets in the next line. And a short club drafted an invented
   rookie every summer whether it needed one or not, which pushed real men off
   the end of the roster and out of the league. */
{
  section('12b. one move a summer, and the free agents are real');
  let summers = 0, twice = [], gen2 = [], gen4 = [], realWaived = 0, moves = 0, trades = 0, withPicks = 0;
  for (let i = 0; i < 40; i++) {
    let lastY = -1;
    play('mv:' + i, 'random', { pos: C.POS[i % 5], arch: C.ARCH_KEYS[i % 6] }, (L) => {
      const lg = L.league;
      if (!lg.rost || lg.rostY === lastY) return;
      lastY = lg.rostY;
      summers++;
      const seen = {};
      for (const x of (lg.fo && lg.fo.tx) || []) {
        if (x.y !== L.year || x.w !== 'summer' || !x.m) continue;
        for (const n of x.m) { seen[n] = (seen[n] || 0) + 1; if (seen[n] === 2) twice.push(n + ' ' + L.year); }
        moves++;
        if (x.k === 'trade' && /pick/.test(x.t)) withPicks++;
        if (x.k === 'trade') trades++;
      }
      let tot = 0, gen = 0;
      for (const c in lg.rost) for (const e of lg.rost[c]) { tot++; if (e.g) gen++; }
      const k = lastY - (lg.rs || 0);
      if (k === 2) gen2.push(gen / tot);
      if (k === 4) gen4.push(gen / tot);
      for (const e of lg.pool || []) if (e.g) realWaived++;
    });
  }
  const mean = (a) => a.reduce((x, y) => x + y, 0) / (a.length || 1);
  ok(summers > 200 && twice.length === 0, `no man is reported moving twice in one summer (${twice.slice(0, 3).join(', ') || 'none'} over ${summers} summers)`);
  /* A real draft brings about forty rookies a year into a league of 450, and
     the real league turns over that fast too. What must not happen is real
     men pushed out for invented ones: rookies replace retirements and the
     men nobody signs, so two drafts in the league is still four fifths real. */
  ok(gen2.length > 20 && mean(gen2) < 0.22, `two summers in, the league is mostly real men (${(mean(gen2) * 100).toFixed(1)}% invented, two draft classes)`);
  ok(gen4.length > 20 && mean(gen4) < 0.4, `four summers in, still mostly real (${(mean(gen4) * 100).toFixed(1)}% invented)`);
  ok(moves > 300 && trades > 100 && withPicks / trades > 0.4, `a summer has trades and signings, and most trades carry picks (${moves} moves, ${withPicks} of ${trades} trades with picks)`);
  ok(realWaived === 0, `the free agent pool holds only real men (${realWaived} invented found)`);
  ok(league.fa && league.fa.length > 20, `today's free agents are seeded into the pool (${league.fa ? league.fa.length : 0})`);
}

/* EVERY ROAD ENDS ON TODAY'S DRAFT, AND THE DRAFT IS NOT YOURS TO PICK. A
   player reported landing in a 2030 league that had shuffled for years, and
   being offered the first pick most careers through a workout that promised
   a slot. */
{
  section('12c. the draft is 2026-27, the combine is a week, and the slot is the board\'s');
  const rs = league.rs || league.latest + 1;
  let n = 0, onToday = 0, future = [], ones = 0, picks = 0, interviews = 0, works = 0, slotHint = 0, sameBos = 0, distinct = new Set();
  for (let i = 0; i < 240; i++) {
    const L = i % 2 ? C.generateRoad({ seed: 'dr:' + i, league, pos: C.POS[i % 5] }) : C.newLife({ seed: 'dr:' + i, league, start: 'hs', pos: C.POS[i % 5] });
    let g = 0;
    while (g++ < 3000 && !(L.pending.length && L.pending[0].id === 'combine')) { if (L.pending.length) C.choose(L, (L.steps * 7 + i) % L.pending[0].options.length); else C.step(L); }
    n++;
    if (L.year === rs) onToday++;
    const walk = (o, p) => { if (typeof o === 'number') { if (Number.isInteger(o) && o > rs && o < 2100 && !/^(league|arcs\.\w+\.y$)/.test(p)) future.push(p + '=' + o); return; } if (o && typeof o === 'object') for (const k in o) walk(o[k], p ? p + '.' + k : k); };
    walk(JSON.parse(JSON.stringify(L)), '');
    const R = C.rostOf(L);
    if (R && league.roster && R.BOS.some((e) => e.n === league.roster.BOS[0][0])) sameBos++;
    /* Play the week the way a player chasing the top of the board would. */
    while (g++ < 3000 && !L.draft) {
      if (L.pending.length) {
        const c = L.pending[0];
        if (c.id === 'interview') interviews++;
        if (c.id === 'pworkout') works++;
        if (c.options.some((o) => /pick \d|picks? \d|\d+(st|nd|rd|th)\b/i.test((o.hint || '') + o.label))) slotHint++;
        C.choose(L, 0);
      } else C.step(L);
    }
    if (L.draft && L.draft.pick) { picks++; if (L.draft.pick === 1) ones++; }
  }
  ok(onToday === n, `every road reaches the combine in the ${rs - 1}-${String(rs).slice(2)} season (${onToday} of ${n})`);
  ok(future.length === 0, `nothing the road wrote is dated after it (${future.slice(0, 3).join(', ') || 'none'})`);
  ok(sameBos === n, `the drafted league is today's rosters (${sameBos} of ${n})`);
  ok(interviews >= n * 1.5 && works >= n * 0.9, `the combine is two interviews and a workout (${interviews} interviews, ${works} workouts over ${n})`);
  ok(slotHint === 0, `no card in the draft week offers you a slot (${slotHint})`);
  ok(picks > 150 && ones / picks < 0.06, `the first pick is rare (${ones} of ${picks})`);
  for (let i = 0; i < 30; i++) { const L = C.newLife({ seed: 'sig:' + i, league, start: 'hs', pos: 'SG', arch: 'scorer' }); if (L.flags.sig) distinct.add(L.flags.sig.up[0] + '>' + L.flags.sig.down); }
  ok(distinct.size >= 15, `thirty shooting guards built the same way start as different players (${distinct.size} different strengths and weaknesses)`);
}

/* EVERY PLAYER HAS AN OVERALL AND MINUTES FOLLOW IT. A player reported a
   77 in his second year leading a club with three better players in
   minutes: teammates were rated in win shares and you in an overall, and
   the conversion made you an All-Star. */
{
  section('12d. every player has an overall, and minutes follow the club\'s order');
  const L0 = C.newLife({ seed: 'ovr', league, start: 'draft' });
  const all = [];
  for (const c of C.CLUBS) for (const m of C.matesOf(L0, c)) all.push(m);
  ok(all.length > 300 && all.every((m) => Number.isFinite(m.ovr) && m.ovr >= 40 && m.ovr <= 99), `every man in the league has an overall (${all.length})`);
  const by = (n) => (all.find((m) => m.n === n) || {}).ovr;
  const top = all.slice().sort((a, b) => b.ovr - a.ovr)[0];
  ok(top.ovr >= 86, `the league's best player rates like one (${top.n} ${top.ovr})`);
  const med = (k) => { const v = C.CLUBS.map((c) => (C.matesOf(L0, c)[k] || {}).ovr).sort((a, b) => a - b); return v[15]; };
  /* THE REAL RATINGS AND THE REAL PAY. A man the 2K ratings cover reads his
     rating exactly in the season it is for, a man they leave out reads under
     75, and his salary is the real one. Read off the frozen files. */
  if (league.rs) {
    const RT = CHECK_RATINGS;
    const ids = {};
    const RO = CHECK_ROSTERS;
    for (const c in RO.clubs) for (const m of RO.clubs[c]) ids[m.n] = m.i;
    const L1 = C.newLife({ seed: 'real', league, start: 'draft' });
    L1.year = league.rs;
    const men = []; for (const c of C.CLUBS) for (const m of C.matesOf(L1, c)) men.push(m);
    const wrong = men.filter((m) => RT.men[ids[m.n]] && RT.men[ids[m.n]].o && C.show(m.ovr) !== RT.men[ids[m.n]].o);
    ok(!wrong.length, `every rated man reads his 2K rating (${wrong.slice(0, 3).map((m) => m.n + ' ' + C.show(m.ovr) + ' not ' + RT.men[ids[m.n]].o).join(', ') || men.length + ' men'})`);
    const over = men.filter((m) => ids[m.n] && !(RT.men[ids[m.n]] || {}).o && C.show(m.ovr) >= 75);
    ok(!over.length, `a man the 2K ratings leave out reads under 75 (${over.slice(0, 3).map((m) => m.n + ' ' + C.show(m.ovr)).join(', ') || 'all'})`);
    const wem = men.find((m) => m.n === 'Victor Wembanyama');
    ok(!wem || C.show(wem.ovr) >= 95, `Wembanyama is at least a 95 (${wem && C.show(wem.ovr)})`);
    const badPay = men.filter((m) => RT.men[ids[m.n]] && RT.men[ids[m.n]].p && m.pay !== RT.men[ids[m.n]].p);
    ok(!badPay.length, `every man is paid his real salary this season (${badPay.slice(0, 3).map((m) => m.n + ' $' + m.pay).join(', ') || 'all'})`);
    L1.year = league.rs + 3;
    ok(C.CLUBS.every((c) => C.matesOf(L1, c).every((m) => m.pay > 0 && m.pay < 80)), 'and a market salary for every man in a later season');
  }
  ok(C.show(99) === 99 && C.show(62) === 75 && C.show(92) === 97, `the scale a player reads runs to 99 (a rookie 62 reads ${C.show(62)}, an MVP 92 reads ${C.show(92)})`);
  let mono = true; for (let x = 20; x < 99; x += 0.5) if (C.show(x + 0.5) < C.show(x)) mono = false;
  ok(mono, 'and it never runs backwards, so no comparison of two overalls can change');
  /* On the scale a player reads, which is 2K's: a club's best man is about
     a 90 and its fifth about a 79. */
  ok(C.show(med(0)) >= 87 && C.show(med(0)) <= 93 && C.show(med(4)) >= 76 && C.show(med(4)) <= 82, `a club's best man is about a 90 and its fifth about a 79 (${C.show(med(0))}, ${C.show(med(4))})`);
  let looks = 0, crowded = 0, overplayed = [], netOk = 0, netN = 0;
  for (let i = 0; i < 60; i++) {
    const L = C.generateRoad({ seed: 'mn:' + i, league, pos: C.POS[i % 5] });
    let g = 0, lastY = 0;
    while (!L.retired && g++ < 4000 && L.history.length < 8) {
      if (L.pending.length) C.choose(L, (L.steps * 7 + i) % L.pending[0].options.length); else C.step(L);
      if (L.stage !== 'nba' || !L.team || !L.season || L.year === lastY) continue;
      lastY = L.year;
      const mates = C.matesOf(L, L.team), me = C.view(L).ovr;
      const role = C.roleOf(L);
      looks++;
      const better = mates.filter((m) => m.ovr >= me + 2).length;
      if (better >= 3) { crowded++; if (role.min > 33.5 || role.label === 'Franchise player') overplayed.push(L.year + ': ' + me + ' with ' + better + ' better, ' + role.min + ' min'); }
      /* Club strength follows the rosters: the better half by overall is the
         better half by net rating, most of the time. */
      const o = C.CLUBS.map((c) => [C.clubOvr(L, c), C.clubNet(L, c)]).sort((a, b) => a[0] - b[0]);
      netN++; if (o.slice(15).reduce((a, x) => a + x[1], 0) > o.slice(0, 15).reduce((a, x) => a + x[1], 0)) netOk++;
    }
  }
  ok(looks > 200 && crowded > 20 && overplayed.length === 0, `with three better teammates you never lead the club in minutes (${overplayed.slice(0, 2).join('; ') || crowded + ' crowded seasons, none overplayed'})`);
  ok(netOk >= netN * 0.9, `the clubs with better players are the better clubs (${netOk} of ${netN})`);

  section('12e. a trade means you moved, and it is told the way it reaches you');
  /* Reported: "traded to the Pacers while on the Pacers". It was your club's
     own deadline deal (a teammate sold) carrying the kind the scene reads as
     YOUR trade. A trade beat must mean you changed clubs, and a club's deal
     is a different kind. */
  let tb = 0, club = 0, wrong = [];
  const whens = new Set();
  for (let i = 0; i < 80; i++) {
    const L = C.generateRoad({ seed: 'tr:' + i, league, pos: C.POS[i % 5] });
    let g = 0;
    while (!L.retired && g++ < 4000 && L.history.length < 12) {
      const before = L.team;
      const res = L.pending.length ? C.choose(L, (L.steps * 7 + i) % L.pending[0].options.length) : C.step(L);
      for (const b of (res && res.beats) || []) {
        if (b.kind === 'club_trade') club++;
        if (b.kind !== 'trade') continue;
        tb++; whens.add(b.when);
        if (!before || before === L.team || b.from !== before || b.to !== L.team) wrong.push(L.year + ' ' + before + ' to ' + L.team + ' (' + b.from + ' to ' + b.to + ')');
        if (!b.agent || !b.oldgm || !b.newgm || !b.fam) wrong.push('a trade beat with nobody to tell you: ' + JSON.stringify(b));
      }
    }
  }
  ok(tb > 30 && wrong.length === 0, `every trade beat is a real move, with the people who tell you (${tb} trades${wrong.length ? ': ' + wrong.slice(0, 2).join('; ') : ''})`);
  ok(club > 50, `your club's own deadline deals are club news, not your trade (${club})`);
  ok(whens.has('deadline') && whens.has('summer'), `trades come at the deadline and in the summer (${[...whens].join(', ')})`);
  const Ls = C.newLife({ seed: 'self', league, start: 'draft' });
  let gs = 0; while (!Ls.team && gs++ < 400) { if (Ls.pending.length) C.choose(Ls, 0); else C.step(Ls); }
  const t0 = Ls.team, log0 = Ls.log.length, mv0 = Ls.flags.moved || 0;
  C.tradeTo(Ls, t0, () => 0.5);
  ok(Ls.team === t0 && Ls.log.length === log0 && (Ls.flags.moved || 0) === mv0, 'nobody is traded to the club he is already on');
  const SC = fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), 'scenes.js'), 'utf8');
  const ids = [...new Set((SC.match(/'trade_[a-z]+'/g) || []).map((x) => x.slice(1, -1)))];
  ok(ids.length >= 6 && ids.every((id) => new RegExp('\\n  ' + id + ': \\[').test(SC)), `every trade scene the picker can choose is written (${ids.join(', ')})`);
  ok(!/has\('club_trade'\)/.test(SC) && !/Breaking\. ' \+ c\.name \+ ' has been traded/.test(SC), 'a club deal never plays as your trade, and a trade is not a studio graphic');

  section('12f. a two-way rookie starts in the G League, and the first night follows the depth chart');
  /* Reported: undrafted, signed out of Summer League, and the opening night
     scene had him checking in. A two-way deal is G League nights until the
     club converts it, and the debut is told from the role he has. */
  let twN = 0, twOver = [], conv = 0;
  for (let i = 0; i < 40; i++) {
    const L = C.newLife({ seed: 'tw:' + i, league, start: 'draft' });
    let g = 0; while (!L.team && g++ < 400) { if (L.pending.length) C.choose(L, 0); else C.step(L); }
    if (!L.team || !L.contract) continue;
    L.contract.tw = 1;
    const y0 = L.year;
    while (!L.retired && g++ < 2000 && L.year === y0) {
      if (L.season && L.season.role && L.contract.tw) { twN++; if (!L.season.role.tw || L.season.role.min > 7) twOver.push(L.season.role.label + ' ' + L.season.role.min); }
      const res = L.pending.length ? C.choose(L, 0) : C.step(L);
      for (const b of (res && res.beats) || []) if (/converts your two-way/.test(b.text || '')) conv++;
    }
  }
  ok(twN > 20 && twOver.length === 0, `a two-way player plays G League minutes until he is converted (${twN} looks${twOver.length ? ': ' + twOver.slice(0, 2).join('; ') : ''})`);
  ok(conv > 0, `a two-way deal can be converted in season (${conv})`);
  const dids = ['debut_start', 'debut_bench', 'debut_dnp', 'debut_gl'];
  ok(dids.every((id) => new RegExp('\\n  ' + id + ': \\[').test(SC)) && !/\n  debut: \[/.test(SC), 'the first night is four scenes, not one');
  ok(/if \(ct\.tw\) \{[^}]*debut_gl/.test(SC), 'a two-way rookie opens the season in the G League scene');
}

/* THE LEAGUE OFFICE. Reported by the owner: players did not grow or decline
   at a natural rate, role players hung around to 37 doing nothing, trades
   had no picks in them, and a headline read "X to the Pacers". Measured over
   a dozen careers played to the end, a season at a time. */
{
  section('12g. the league ages, retires, drafts and trades like the real one');
  const byYear = {}, leave = [], grow = [], fade = [], heads = [], overMax = [];
  const arcs = new Map(), top20 = {}, prime = {};
  let lingering = 0, looked = 0;
  for (let k = 0; k < 12; k++) {
    const L = C.newLife({ seed: 'office:' + k, league, start: 'draft' });
    let g = 0, lastY = 0, prev = null;
    while (!L.retired && g++ < 5000) {
      if (L.pending.length) C.choose(L, (L.steps * 7 + k) % L.pending[0].options.length); else C.step(L);
      if (L.stage !== 'nba' || !L.league.rost || L.year === lastY) continue;
      lastY = L.year;
      const y = L.year - L.league.rs, cap = C.capFor(L.year);
      const now = new Map();
      for (const c of C.CLUBS) for (const m of C.matesOf(L, c)) {
        now.set(m.n, m);
        const b = byYear[y] = byYear[y] || { n: 0, old: 0, s85: 0 };
        b.n++; if (m.age >= 35) b.old++; if (C.show(m.ovr) >= 85) b.s85++;
        if (y >= 3) { looked++; if (m.age >= 35 && C.show(m.ovr) < 75) lingering++; }
        if (m.pay > cap * 0.351 && (!m.real || y >= 5)) overMax.push(m.n + ' $' + m.pay + ' in ' + L.year);
        if (prev && prev.has(m.n)) { const d = m.ovr - prev.get(m.n).ovr; if (m.age <= 23) grow.push(d); if (m.age >= 32) fade.push(d); }
      }
      /* Every man's rating by age, for where a career peaks, and who the
         best twenty in the league are, real or invented. */
      const all = [...now.values()];
      for (const m of all) { const key = k + ':' + m.n; const h = arcs.get(key) || []; h.push([m.age, m.ovr]); arcs.set(key, h); }
      const t20 = all.sort((a, b) => b.ovr - a.ovr).slice(0, 20), tt = top20[y] = top20[y] || [0, 0];
      tt[0] += t20.filter((m) => m.real).length; tt[1] += 20;
      if (y === 0) for (const m of all) if (m.real && m.age <= 22 && m.pg && /^A/.test(m.pg)) prime[k + ':' + m.n] = C.show(m.ovr);
      if (prev && y >= 2) for (const [n, m] of prev) if (!now.has(n) && m.age >= 26) leave.push(m.age + 1);
      prev = now;
    }
    for (const x of (L.league.fo && L.league.fo.tx) || []) heads.push(x);
  }
  const mean = (a) => a.reduce((x, y) => x + y, 0) / (a.length || 1);
  const med = (a) => a.slice().sort((x, y) => x - y)[Math.floor(a.length / 2)];
  const late = Object.keys(byYear).filter((y) => y >= 4 && y <= 14 && byYear[y].n > 2000);
  const oldShare = mean(late.map((y) => byYear[y].old / byYear[y].n));
  ok(late.length >= 6 && oldShare > 0.012 && oldShare < 0.06, `about one man in thirty is 35 or older, as in the real league (${(oldShare * 100).toFixed(1)}%)`);
  ok(lingering / looked < 0.004, `a 35-year-old who can no longer play is out of the league (${lingering} of ${looked} roster spots)`);
  ok(leave.length > 500 && med(leave) >= 31 && med(leave) <= 35, `a career ends in the early thirties for most, later for a star (median ${med(leave)} of ${leave.length})`);
  ok(mean(grow) > 1.5 && mean(fade) < -1, `the young grow and the old fade, a year at a time (${mean(grow).toFixed(1)} a year at 23 and under, ${mean(fade).toFixed(1)} at 32 and over)`);
  const s0 = byYear[0] ? byYear[0].s85 / byYear[0].n : 0, s10 = mean(late.filter((y) => y >= 8).map((y) => byYear[y].s85 / byYear[y].n));
  ok(s10 > s0 * 0.6 && s10 < s0 * 1.5, `the league keeps its stars as the real ones age out (85 and up: ${(s0 * 100).toFixed(1)}% at the start, ${(s10 * 100).toFixed(1)}% ten years on)`);
  ok(overMax.length === 0, `a deal the league signs never pays past the max, 35 percent of the cap (${overMax.slice(0, 2).join(', ') || 'none'})`);
  const tr = heads.filter((x) => x.k === 'trade'), pk = tr.filter((x) => /pick/.test(x.t));
  ok(tr.length > 200 && pk.length / tr.length > 0.4, `most trades carry draft picks (${pk.length} of ${tr.length})`);
  const head = /^The [\w .']+ have traded .+ to the [\w .']+ (for .+|to clear cap space|for cash considerations)\.$/;
  const badT = tr.filter((x) => !head.test(x.t));
  ok(badT.length === 0, `a trade headline says who traded what to whom for what (${badT.slice(0, 2).map((x) => x.t).join(' | ') || 'all ' + tr.length})`);
  ok(heads.some((x) => x.k === 'draft' && /first overall/.test(x.t)) && heads.some((x) => x.k === 'fa' && /-year, \$/.test(x.t)) && heads.some((x) => x.k === 'retire'), 'the league has a draft night, free agency and retirements');
  /* A career peaks at 27 to 29, as in the real league: the age at a man's
     best rating, for every man the sweep watched from 24 to 32. */
  const peaks = [];
  for (const h of arcs.values()) { const ages = h.map((x) => x[0]); if (Math.min(...ages) > 24 || Math.max(...ages) < 32) continue; peaks.push(h.slice().sort((a, b) => b[1] - a[1])[0][0]); }
  ok(peaks.length > 100 && med(peaks) >= 27 && med(peaks) <= 29, `a career peaks at 27 to 29 (median ${med(peaks)} of ${peaks.length} careers watched from 24 to 32)`);
  /* Today's young real stars grow into the league's best, and the invented
     classes behind them do not take the league over within a decade. */
  const share = (y) => top20[y] ? top20[y][0] / top20[y][1] : 1;
  ok(share(5) >= 0.75 && share(8) >= 0.45, `real players still lead the league years in (top twenty: ${(share(5) * 100).toFixed(0)}% real at year 5, ${(share(8) * 100).toFixed(0)}% at year 8)`);
  const grew = Object.keys(prime).map((key) => { const h = arcs.get(key) || []; return Math.max(...h.map((x) => C.show(x[1]))) - prime[key]; });
  ok(grew.length > 10 && med(grew) >= 6, `a young real player graded A grows into it (median ${med(grew)} points over his start, ${grew.length} watched)`);
  const blowout = tr.filter((x) => (x.t.match(/,/g) || []).length > 4);
  ok(blowout.length / tr.length < 0.05, `a trade is a few men and a few picks, not a roster (${blowout.length} of ${tr.length} name more than five assets)`);
}

{
  section('12h. the career answers what your club does');
  const got = {}, bad = [];
  let seasons = 0;
  for (let k = 0; k < 40; k++) {
    const L = C.newLife({ seed: 'club:' + k, league, start: 'draft' });
    let g = 0;
    while (!L.retired && g++ < 5000) {
      if (L.pending.length) {
        const c = L.pending[0];
        if (C.TEAM_EV[c.id]) {
          got[c.id] = (got[c.id] || 0) + 1;
          const x = L.flags.twNow || {};
          if (/\{|undefined|NaN|null/.test(c.title + c.text)) bad.push(c.id + ': ' + c.title + ' / ' + c.text);
          if (x.n && c.id !== 'tm_cold_meeting' && !/(race|hot|cold|top|rebuild|allin)/.test(x.k) && (c.title + c.text).indexOf(x.n) < 0) bad.push(c.id + ' does not name ' + x.n);
        }
        C.choose(L, (L.steps * 7 + k) % c.options.length);
      } else C.step(L);
    }
    seasons += L.history.length;
  }
  const ids = Object.keys(C.TEAM_EV), dark = ids.filter((id) => !got[id]);
  const n = Object.values(got).reduce((a, b) => a + b, 0);
  ok(dark.length === 0, `every club card is dealt somewhere (${dark.join(', ') || 'all ' + ids.length})`);
  ok(n / seasons > 0.6 && n / seasons < 1.6, `about one club card a season, not a flood (${(n / seasons).toFixed(2)})`);
  ok(bad.length === 0, `a club card names the man it is about and fills every token (${bad.slice(0, 2).join(' | ') || 'none'})`);
  ok(Object.keys(C.TEAM_KINDS).every((k) => C.TEAM_KINDS[k].every((id) => C.TEAM_EV[id])), 'every situation has its cards');
}

section('18. your moves: every one is open somewhere, does what it says, and a career still ends');
{
  /* MOVES (the owner's call, 2026-10-16). A player who takes every move he is
     offered, the first time each is open and then now and then, must reach
     every one, never read a broken line, and still come to an end. */
  const N = QUICK ? 60 : 150;
  const took = {}, bad = [], groups = new Set(['team', 'court', 'body', 'brand', 'life']);
  /* THE MOVES SCREEN SAYS WHICH MOVES PUT A DECISION ON THE TABLE ("Then you
     decide", career-ui.js MOVE_CARD) and which card each leaves. It reads that
     from its own table, so the table is held here to what C.act really does:
     every move in it leaves its card, and no other move leaves one. */
  const UI_SRC = fs.readFileSync(path.join(HERE, 'career-ui.js'), 'utf8');
  const mcm = UI_SRC.match(/var MOVE_CARD = (\{[^}]*\});/);
  const MOVE_CARD = mcm ? Function('return ' + mcm[1])() : null;
  ok(!!MOVE_CARD && Object.keys(MOVE_CARD).length >= 5, `the moves screen's table of moves that leave a card is found (${MOVE_CARD ? Object.keys(MOVE_CARD).join(', ') : 'missing'})`);
  const leaves = {};
  let ended = 0, chaseOffer = 0, contenderTo = 0, contenderAsk = 0;
  for (let i = 0; i < N; i++) {
    const L = C.newLife({ seed: 'mv' + i, league, start: i % 3 ? 'draft' : 'hs', pos: C.POS[i % 5] });
    let g = 0;
    try {
      while (!L.retired && g++ < 5000) {
        if (!L.pending.length) {
          const open = C.actsOpen(L).filter((a) => a.ok && a.id !== 'coach' && a.id !== 'trade');
          for (const a of open) if (!groups.has(a.group)) bad.push(a.id + ' has no group');
          const a = open.find((x) => !took[x.id]) || open[(L.steps + L.age) % Math.max(1, open.length)];
          if (a && (L.steps % 3 === 0 || !took[a.id])) {
            if (a.id === 'contender') contenderAsk++;
            const p0 = L.pending.length;
            const r = C.act(L, a.id);
            if (r) { const c = L.pending.length > p0 ? L.pending[L.pending.length - 1] : null; (leaves[a.id] = leaves[a.id] || new Set()).add(c ? (c.id === 'extension' ? c.key : c.id) : '-'); }
            if (!r) bad.push(a.id + ' was open and did nothing');
            else { took[a.id] = (took[a.id] || 0) + 1; if (DASH.test(r.text) || /undefined|NaN|\{[a-z]/.test(r.text)) bad.push(a.id + ': ' + r.text); }
            continue;
          }
          const t0 = L.team, asked = L.flags.tradeAsk === 'contender';
          C.step(L);
          if (asked && L.team !== t0 && L.team && C.clubTier && L.flags.tradeAsk === false) contenderTo++;
        } else {
          const c = L.pending[0];
          if (c.id === 'fa' && c.ctx && c.ctx.offers.some((f) => f.chase)) chaseOffer++;
          C.choose(L, (L.steps * 7 + c.key.length * 3 + L.age) % c.options.length);
          if (L.last && (DASH.test(L.last.text || '') || /undefined|NaN|\{[a-z]/.test(L.last.text || ''))) bad.push(c.id + ': ' + L.last.text);
        }
      }
    } catch (e) { bad.push('crash: ' + e.message); }
    if (L.retired) ended++;
  }
  const moves = Object.keys(C.ACTS).filter((k) => k !== 'coach' && k !== 'trade'), dark = moves.filter((k) => !took[k]);
  ok(moves.length >= 20, `there are moves to make (${moves.length})`);
  ok(!dark.length, `every move is open to somebody (${dark.join(', ') || 'all ' + moves.length})`);
  ok(ended === N, `a career of moves still ends (${ended} of ${N})`);
  ok(!bad.length, `every move reads clean and does something (${bad.slice(0, 3).join(' | ') || 'all'})`);
  if (MOVE_CARD) {
    const lie = Object.keys(leaves).filter((id) => { const s = [...leaves[id]]; return MOVE_CARD[id] ? !(s.length === 1 && s[0] === MOVE_CARD[id]) : !(s.length === 1 && s[0] === '-'); });
    ok(!lie.length, `"Then you decide" is on exactly the moves that leave a card, and it is the card the screen says (${lie.map((id) => id + ': ' + [...leaves[id]].join('/')).join(', ') || 'all ' + Object.keys(leaves).length})`);
  }
  ok(chaseOffer > 0, `chasing a ring brings a contender's call in free agency (${chaseOffer})`);
  ok(contenderAsk > 0 && contenderTo > 0, `asking out to a contender gets you traded in the summer (${contenderTo} of ${contenderAsk})`);
}

section('19. deals from who you are, more ways out, and goals asked some years');
{
  /* Stage D, E and F of the paths (the owner's calls, 2026-10-16). Played by
     the plain answering bot, so the careers are the careers anyone gets. */
  const N = 300;
  const how = {}, brands = {}, bad = [];
  let deals = 0, seasons = 0, summers = 0, heldSummers = 0, goals = 0, careerInj = 0;
  for (let i = 0; i < N; i++) {
    const L = C.newLife({ seed: 'en' + i, league, start: i % 2 ? 'hs' : 'draft' });
    let g = 0;
    while (!L.retired && g++ < 6000) {
      if (L.pending.length) {
        const c = L.pending[0];
        if (c.id === 'deal') { deals++; for (const o of c.options) if (o.label.length > 40) bad.push(o.label); }
        if (c.id === 'training' && L.stage === 'nba') summers++;
        if (c.id === 'goal') goals++;
        if (c.id === 'careerinj') careerInj++;
        if (c.id === 'ontop') how.topOffered = (how.topOffered || 0) + 1;
        C.choose(L, (L.steps * 7 + c.key.length * 3 + L.age) % c.options.length);
        if (L.last && (DASH.test(L.last.text || '') || /undefined|NaN|\{[a-z]/.test(L.last.text || ''))) bad.push(c.id + ': ' + L.last.text);
      } else { const st = C.step(L); if ((st.beats || []).some((b) => b.kind === 'summer')) heldSummers++; }
    }
    seasons += L.history.length;
    for (const x of L.deals || []) brands[x.n] = 1;
    const t = (L.log.filter((l) => /injury ended|Walked away on top|Cut, and never|one last season in Europe/.test(l.t)).pop() || {}).t || '';
    const k = /injury ended/.test(t) ? 'injury' : /Walked away/.test(t) ? 'top' : /Cut, and never/.test(t) ? 'cut' : /Europe/.test(t) ? 'finale' : '';
    if (k) how[k] = (how[k] || 0) + 1;
  }
  ok(!bad.length, `deals and endings read clean (${bad.slice(0, 2).join(' | ') || 'all'})`);
  ok(deals / N > 0.5 && deals / N < 4, `the brands call some summers, not every one (${(deals / N).toFixed(2)} a career)`);
  ok(Object.keys(brands).length >= 10, `the brands that sign a player are many (${Object.keys(brands).length} of ${C.DEALS.length})`);
  ok(C.DEALS.every((d) => !/^(Nike|Adidas|Gatorade|State Farm|Taco Bell|Subway|Kia|Geico|Crocs|Peloton|Airbnb|DoorDash|Bose|Old Spice|Wheaties)$/i.test(d.n)), 'no brand is a real brand\'s name');
  /* Walking away on top is the player's call, so it is held to being asked;
     the rest are held to happening. */
  /* Walking away on top is offered to under one career in a hundred, so 300
     careers on today's rosters can meet none (the 2026-11-09 refresh did).
     A way out the sweep missed is played on by the same bot, up to 1,500
     careers in all (the owner's call, 2026-11-11); one no career can reach
     still fails, and says how many careers it searched. */
  const WAYS = ['injury', 'cut', 'finale', 'topOffered'];
  let searched = N;
  for (let j = 0; searched < 1500 && !WAYS.every((k) => how[k]); j++, searched++) {
    const L = C.newLife({ seed: 'enx' + j, league, start: j % 2 ? 'hs' : 'draft' });
    let g = 0;
    while (!L.retired && g++ < 6000) {
      if (L.pending.length) { const c = L.pending[0]; if (c.id === 'ontop') how.topOffered = (how.topOffered || 0) + 1; C.choose(L, (L.steps * 7 + c.key.length * 3 + L.age) % c.options.length); }
      else C.step(L);
    }
    const t = (L.log.filter((l) => /injury ended|Cut, and never|one last season in Europe/.test(l.t)).pop() || {}).t || '';
    const k = /injury ended/.test(t) ? 'injury' : /Cut, and never/.test(t) ? 'cut' : /Europe/.test(t) ? 'finale' : '';
    if (k) how[k] = (how[k] || 0) + 1;
  }
  ok(WAYS.every((k) => how[k]), `every new way out happens or is offered (${JSON.stringify(how)} in ${searched} careers)`);
  /* The owner's call: a career ending injury is likelier the worse the
     body. Read off the engine's own chance at a sound and a worn body. */
  const P = (dur, health) => C.careerEndP({ dur, m: { health }, age: 29, mem: {}, traits: {} });
  ok(P(40, 60) > P(65, 90) * 2.5 && P(65, 90) > P(90, 100), `a worn body is far likelier to end on an injury (${P(40, 60).toFixed(3)}, ${P(65, 90).toFixed(3)}, ${P(90, 100).toFixed(3)})`);
  ok(careerInj > 0, `the career ending injury card is dealt (${careerInj})`);
  /* The owner's call of 2026-11-26: a routine summer is held and done at tip-off, a big one still asks. */
  ok((summers + heldSummers) / seasons > 0.9 && summers / seasons > 0.15 && heldSummers / seasons > 0.3, `every year has a summer: asked after something big, held when it is routine (${(summers / seasons).toFixed(2)} asked and ${(heldSummers / seasons).toFixed(2)} held a season)`);
  ok(goals / seasons > 0.45 && goals / seasons < 0.85, `the goal is asked some years, not every year (${(goals / seasons).toFixed(2)} a season)`);
}

section('20. the people you live with: every act is open somewhere, does what it says, and they remember');
{
  /* Phase 2 of the BitLife plan (the owner's call, 2026-11-24). A bot that
     lives with its people: half its free turns go to an act on somebody. */
  const E = require('./engine.js');
  const N = 160, seen = {}, bad = [], over = [], twice = [], order = [];
  let acts = 0, divorces = 0, costOff = 0, kidsByAct = 0, gone = 0, mended = 0, ended = 0, noteMiss = 0, moved = 0;
  for (let i = 0; i < N; i++) {
    const L = C.newLife({ seed: 'bond' + i, league, start: i % 2 ? 'hs' : 'draft' });
    const r = E.createSeededRNG(E.hashSeed('bond-p' + i));
    let g = 0, yr = null, n = 0, who = {};
    while (!L.retired && g++ < 9000) {
      if (L.pending.length) { C.choose(L, Math.floor(r() * L.pending[0].options.length)); continue; }
      if (L.year !== yr) { yr = L.year; n = 0; who = {}; }
      const cand = [];
      for (const p of C.peopleOpen(L)) for (const a of p.acts) if (a.ok) cand.push([p, a]);
      /* An act not seen yet goes first, so the rare ones are found. */
      const fresh = cand.filter((c) => !seen[c[1].id]);
      if (cand.length && r() < 0.55) {
        const [p, a] = (fresh.length ? fresh : cand)[Math.floor(r() * (fresh.length ? fresh : cand).length)];
        const cash0 = L.cash, rel0 = L.people[p.id].rel, notes0 = L.people[p.id].notes.length, wed = L.life && L.life.rel === 'married', kids0 = L.life ? L.life.kids : 0;
        const res = C.personAct(L, p.id, a.id);
        if (!res) { bad.push('refused an open act: ' + a.id); continue; }
        acts++; seen[a.id] = (seen[a.id] || 0) + 1; n++;
        if (who[p.id]) twice.push(p.id + ' in ' + L.year); who[p.id] = 1;
        if (n > C.BOND_MAX) over.push(L.year);
        if (DASH.test(res.text + res.title) || /undefined|NaN|\{[a-z]/.test(res.text + res.title)) bad.push(a.id + ': ' + res.text);
        /* at the end of the meter there is nowhere left to move */
        if (L.people[p.id].rel !== rel0 || Math.abs(rel0) === 100 || a.id === 'leave' || a.id === 'mend') moved++;
        if (L.people[p.id].notes.length === notes0 && notes0 < 5) noteMiss++;
        if (a.id === 'leave' && wed) { divorces++; if (Math.abs((cash0 - L.cash) - Math.round(Math.max(0, cash0) * 0.4 * 10) / 10) > 0.11) costOff++; }
        if (a.id === 'family' && L.life.kids === kids0 + 1) kidsByAct++;
        if (a.id === 'cut') gone++;
        if (a.id === 'mend' && !L.people[p.id].gone) mended++;
        /* nothing is open on somebody cut off but reaching out */
        const after = C.peopleOpen(L).find((x) => x.id === p.id);
        if (L.people[p.id].gone && after && after.acts.some((x) => x.id !== 'mend')) bad.push('an act on somebody cut off');
      } else C.step(L);
    }
    if (L.retired) ended++;
    /* met, engaged, married, a child: still in that order when asked for on purpose */
    let met = false, eng = false, mar = false;
    for (const e of L.log) {
      if (/^Met /.test(e.t)) { met = true; eng = false; }
      else if (/^Engaged to /.test(e.t)) { if (!met) order.push('engaged before meeting'); eng = true; met = false; }
      else if (/^Married /.test(e.t)) { if (!eng) order.push('married without an engagement'); mar = true; eng = false; }
      else if (/^Became a parent|^Welcomed kid/.test(e.t) && !mar) order.push('a child before a wedding');
    }
  }
  const dark = Object.keys(C.BONDS).filter((k) => !seen[k]);
  console.log(`  ${acts} acts over ${N} careers  ${Object.keys(seen).length} of ${Object.keys(C.BONDS).length} kinds  divorces ${divorces}  kids ${kidsByAct}  cut ${gone}  mended ${mended}`);
  ok(dark.length === 0, `every act on a person is taken somewhere (${dark.join(', ') || 'all ' + Object.keys(C.BONDS).length})`);
  ok(!bad.length, `every act reads clean and is taken when open (${bad.slice(0, 3).join(' | ') || 'all'})`);
  ok(!over.length && !twice.length, `a year holds ${C.BOND_MAX} acts and one a person (${over.length} over, ${twice.length} twice)`);
  ok(moved === acts && noteMiss === 0, `every act moves the person and leaves a note on them (${moved} of ${acts}, ${noteMiss} without a note)`);
  ok(divorces > 0 && costOff === 0, `a divorce costs the two fifths of the cash the engine takes (${divorces} divorces, ${costOff} off)`);
  ok(kidsByAct > 0 && gone > 0 && mended > 0, `a family is started, somebody is cut off and somebody is won back (${kidsByAct}, ${gone}, ${mended})`);
  ok(!order.length, `a life asked for on purpose keeps its order (${order.slice(0, 2).join(', ') || 'met, engaged, married, a child'})`);
  ok(ended === N, `a career lived with its people still ends (${ended} of ${N})`);
  /* A career that never opens the People screen is the career it was. */
  const fp = (L) => JSON.stringify([L.history, L.log.length, L.cash, L.m]);
  const plain = (seed, peek) => { const L = C.newLife({ seed, league, start: 'draft' }); let g = 0; while (!L.retired && g++ < 6000) { if (L.pending.length) C.choose(L, L.steps % L.pending[0].options.length); else { if (peek) C.peopleOpen(L); C.step(L); } } return fp(L); };
  let same = 0; for (let i = 0; i < 12; i++) if (plain('bq' + i, false) === plain('bq' + i, true)) same++;
  ok(same === 12, `reading the people changes nothing (${same} of 12 careers identical)`);
}

section('21. what the money is for: things, a payroll, money at work, and going broke');
{
  /* Phase 3 of the BitLife plan (the owner's call, 2026-11-24). */
  const E = require('./engine.js');
  const N = 120, seen = {}, bad = [], worthOff = [], sellOff = [];
  let ended = 0, brokeN = 0, took = 0, lost = 0, acts = 0;
  for (let i = 0; i < N; i++) {
    const L = C.newLife({ seed: 'wealth' + i, league, start: i % 2 ? 'hs' : 'draft' });
    const r = E.createSeededRNG(E.hashSeed('wealth-p' + i));
    let g = 0;
    while (!L.retired && g++ < 9000) {
      if (L.pending.length) { C.choose(L, Math.floor(r() * L.pending[0].options.length)); continue; }
      const V = C.wealthOpen(L);
      if (V && r() < 0.35) {
        const c = [];
        for (const s of V.shop) if (s.ok) c.push(['buy', s.id]);
        for (const s of V.hire) if (s.ok) c.push(['hire', s.id]);
        for (const s of V.invest) if (s.ok) c.push(['invest', s.id, Math.max(s.min, Math.round(V.cash * 0.3 * 10) / 10)]);
        for (const o of V.own) if (r() < 0.2) c.push(['sell', o.i, null, o.sell]);
        for (const o of V.inv) if (r() < 0.2) c.push(['cashout', o.id, null, o.out]);
        for (const o of V.staff) if (r() < 0.1) c.push(['fire', o.id]);
        const fresh = c.filter((x) => !seen[x[0] + ':' + (x[0] === 'sell' ? '' : x[1])]);
        if (c.length) {
          const x = (fresh.length ? fresh : c)[Math.floor(r() * (fresh.length ? fresh : c).length)];
          const cash0 = L.cash;
          const res = C.wealthAct(L, x[0], x[1], x[2]);
          if (!res) { bad.push('refused an open act: ' + x[0] + ' ' + x[1]); continue; }
          acts++; seen[x[0] + ':' + (x[0] === 'sell' ? '' : x[1])] = 1;
          if (DASH.test(res.text + res.title) || /undefined|NaN|\{[a-z]/.test(res.text + res.title)) bad.push(x[0] + ': ' + res.text);
          if ((x[0] === 'sell' || x[0] === 'cashout') && Math.abs((L.cash - cash0) - x[3]) > 0.051) sellOff.push(x[0] + ' ' + x[1] + ': ' + (L.cash - cash0).toFixed(2) + ' against ' + x[3]);
          const W = L.wealth, sum = L.cash + W.own.reduce((t, o) => t + o.val, 0) + Object.values(W.inv).reduce((t, v) => t + v.val, 0);
          if (Math.abs(sum - C.netWorth(L)) > 0.011) worthOff.push(sum + ' against ' + C.netWorth(L));
          continue;
        }
      }
      C.step(L);
    }
    if (L.retired) ended++;
    if (L.flags.broke) brokeN++;
    if (L.log.some((e) => / took off\.$/.test(e.t))) took++;
    if (L.log.some((e) => / went to nothing\.$/.test(e.t))) lost++;
  }
  const want = [].concat(Object.keys(C.THINGS).map((k) => 'buy:' + k), Object.keys(C.STAFF).map((k) => 'hire:' + k), Object.keys(C.STAFF).map((k) => 'fire:' + k),
    Object.keys(C.INVEST).map((k) => 'invest:' + k), Object.keys(C.INVEST).map((k) => 'cashout:' + k), ['sell:']);
  const dark = want.filter((k) => !seen[k]);
  console.log(`  ${acts} acts over ${N} careers  broke ${brokeN}  an investment took off in ${took}, went to nothing in ${lost}`);
  ok(dark.length === 0, `everything for sale is bought, every hire made and let go, every investment made and cashed (${dark.join(', ') || 'all ' + want.length})`);
  ok(!bad.length, `every act reads clean and is taken when open (${bad.slice(0, 3).join(' | ') || 'all'})`);
  ok(!sellOff.length, `a sale pays the price the screen showed (${sellOff.slice(0, 2).join(' | ') || 'every one'})`);
  ok(!worthOff.length, `net worth is the cash plus what is owned and invested (${worthOff.slice(0, 2).join(' | ') || 'every time'})`);
  ok(took > 0 && lost > 0, `money at work can take off and can go to nothing (${took}, ${lost})`);
  ok(ended === N, `a career that spends still ends (${ended} of ${N})`);
  /* THE UPKEEP ON THE SCREEN IS THE UPKEEP CHARGED, and the lifestyle does
     its work. A career walked to a summer, given things and a payroll. */
  const toOff = (seed) => { const L = C.newLife({ seed, league, start: 'draft' }); let g = 0; while (!L.retired && g++ < 3000 && !(L.phase === 'off' && !L.pending.length && L.history.length >= 2)) { if (L.pending.length) C.choose(L, 0); else C.step(L); } return L; };
  {
    const L = toOff('upkeep'); L.cash = 60;
    for (const id of ['mansion', 'supercar', 'chain']) C.wealthAct(L, 'buy', id);
    C.wealthAct(L, 'hire', 'chef'); C.wealthAct(L, 'hire', 'stylist');
    const V = C.wealthOpen(L), cash0 = L.cash, m0 = Object.assign({}, L.m), val0 = L.wealth.own.map((o) => o.val);
    L.m.morale = 50; L.m.fame = 50; L.m.health = 50;
    C.step(L);
    ok(Math.abs((cash0 - L.cash) - V.upkeep) < 0.051 && V.upkeep > 0, `a year of the lifestyle costs the upkeep the screen showed (${(cash0 - L.cash).toFixed(1)} against ${V.upkeep})`);
    ok(L.m.morale > 50 && L.m.fame > 50 && L.m.health > 50, `a home lifts morale, a stylist fame and a chef health (${L.m.morale}, ${L.m.fame}, ${L.m.health})`);
    ok(L.wealth.own[0].val > val0[0] && L.wealth.own[1].val < val0[1], 'a home gains value and a car loses it');
  }
  /* GOING BROKE. Things go at fire sale prices first; with nothing to sell,
     the payroll walks and it is in the log. */
  {
    const L = toOff('firesale'); L.cash = 50; C.wealthAct(L, 'buy', 'jet'); L.cash = 0.5;
    C.step(L);
    ok(!L.flags.broke && L.wealth.own.length === 0 && L.cash > 0, `a man who cannot cover a jet sells it in a hurry and is not broke (${L.cash})`);
    const B = toOff('broke'); B.cash = 5; C.wealthAct(B, 'hire', 'crew'); C.wealthAct(B, 'hire', 'adviser'); B.cash = 0.1;
    C.step(B);
    ok(B.flags.broke && B.cash === 0 && !Object.keys(B.wealth.staff).length && B.log.some((e) => e.t === 'Went broke.'), 'with nothing to sell he is broke: the payroll walks and the log says so');
  }
  /* A career that never opens the money screen is the career it was. */
  const fp = (L) => JSON.stringify([L.history, L.log.length, L.cash, L.m]);
  const plain = (seed, peek) => { const L = C.newLife({ seed, league, start: 'draft' }); let g = 0; while (!L.retired && g++ < 6000) { if (L.pending.length) C.choose(L, L.steps % L.pending[0].options.length); else { if (peek) C.wealthOpen(L); C.step(L); } } return fp(L); };
  let same = 0; for (let i = 0; i < 12; i++) if (plain('wq' + i, false) === plain('wq' + i, true)) same++;
  ok(same === 12, `reading the money changes nothing (${same} of 12 careers identical)`);
}

// ── 21b. what the People and Money screens asked the engine for ───────────
section('21b. what the screens asked for: why an act is closed, what it did to the person, a condo that costs something');
{
  const E = require('./engine.js');
  const L = C.newLife({ seed: 'asks', league, start: 'draft' });
  let g = 0; while (g++ < 4000 && !(L.stage === 'nba' && L.history.length >= 2 && L.phase === 'off' && !L.pending.length)) { if (L.pending.length) C.choose(L, 0); else C.step(L); }
  L.cash = 20;
  const P = C.peopleOpen(L), all = C.peopleAll(L);
  ok(all.length >= P.length && all.every((x) => typeof x.mood === 'string' && x.mood.length > 2) && all.length === Object.keys(L.people).length, `everybody in the ledger has a mood word, act or no act (${all.length} people, ${P.length} with an act)`);
  const who = P.find((x) => x.acts.some((a) => a.ok)), a0 = who.acts.find((a) => a.ok);
  ok(who.acts.every((a) => a.ok ? a.why === null : ['year', 'person', 'cash'].indexOf(a.why) >= 0), 'an open act has no reason; a closed one names its reason');
  const res = C.personAct(L, who.id, a0.id);
  ok(res && res.rel && res.rel.from === who.rel && res.rel.to === L.people[who.id].rel && typeof res.rel.mood === 'string', `an act says what it did to the person (${res && res.rel && res.rel.from} to ${res && res.rel && res.rel.to})`);
  const again = C.peopleOpen(L).find((x) => x.id === who.id);
  ok(again.acts.length > 0 && again.acts.every((a) => !a.ok && a.why === 'person'), 'after it, every act on that person is closed, and says the person is why');
  L.cash = 0;
  const poor = C.peopleOpen(L).reduce((t, x) => t.concat(x.id === who.id ? [] : x.acts.filter((a) => a.cost > 0)), []);
  ok(poor.length > 0 && poor.every((a) => !a.ok && a.why === 'cash'), 'short of the price, the cash is why');
  /* A divorce says what it will take before it is filed. */
  {
    let M = null;
    for (let i = 0; i < 40 && !M; i++) {
      const X = C.generateRoad({ seed: 'asks-m' + i, league }); const r = E.createSeededRNG(i + 1); let n = 0, k = 0;
      while (!X.retired && k++ < 9000 && !M) {
        if (X.pending.length) { C.choose(X, Math.floor(r() * X.pending[0].options.length)); n = 0; continue; }
        if (C.lifeOf(X).rel === 'married' && X.cash >= 2) { M = X; break; }
        const pp = C.peopleOpen(X).find((p) => p.role === 'Partner'), w = pp && ['elope', 'propose', 'date'].find((id) => pp.acts.some((a) => a.id === id && a.ok));
        if (n++ < 6 && (C.lifeOf(X).rel === 'single' ? C.act(X, 'mingle') : w && C.personAct(X, pp.id, w))) continue;
        n = 0; C.step(X);
      }
    }
    const pp = M && C.peopleOpen(M).find((p) => p.role === 'Partner'), lv = pp && pp.acts.find((a) => a.id === 'leave');
    const c0 = M ? M.cash : 0; if (lv && lv.ok) C.personAct(M, pp.id, 'leave');
    ok(!!lv && lv.takes > 0 && (!lv.ok || Math.abs((c0 - M.cash) - lv.takes) < 0.051), `a divorce says what it will take, and takes it (${lv && lv.takes})`);
  }
  /* A condo costs something to keep, and broke is not forever. */
  {
    const X = C.newLife({ seed: 'asks-w', league, start: 'draft' });
    let k = 0; while (k++ < 4000 && !(X.stage === 'nba' && X.history.length >= 1 && X.phase === 'off' && !X.pending.length)) { if (X.pending.length) C.choose(X, 0); else C.step(X); }
    X.cash = 3;
    const shop = C.wealthOpen(X).shop;
    ok(shop.every((x) => C.THINGS[x.id].keep === 0 || x.keep > 0), `nothing with upkeep shows a keep of nought (the condo: ${shop.find((x) => x.id === 'condo').keep})`);
    C.wealthAct(X, 'buy', 'condo');
    const V = C.wealthOpen(X), cash0 = X.cash, y0 = X.year;
    ok(V.upkeep > 0 && V.own[0].keep === V.upkeep, `a condo alone has an upkeep (${V.upkeep})`);
    while (k++ < 8000 && X.year === y0 && !X.retired) { if (X.pending.length) C.choose(X, 0); else C.step(X); }
    X.flags.broke = X.year; X.cash = 0.2; X.wealth.own = [];
    const B = C.wealthOpen(X) || (function() { while (X.pending.length) C.choose(X, 0); return C.wealthOpen(X); })();
    ok(B && B.broke === X.year && B.wasBroke === X.year, 'broke shows while he has next to nothing');
    X.cash = 30;
    const R = C.wealthOpen(X);
    ok(R && R.broke === null && R.wasBroke === X.year, 'a man who rebuilt is not broke now, and the year he was is kept');
  }
  /* The season a press closes comes back with the press. */
  {
    const X = C.newLife({ seed: 'asks-c', league, start: 'draft' });
    let k = 0, got = 0, bad = 0, turns = 0;
    while (k++ < 600 && !X.retired && turns < 4) {
      if (X.pending.length) { C.choose(X, 0); continue; }
      const had = X.season, a = C.ageUp(X);
      if (a.turned) { turns++; if (X.history.length) { if (a.closed && a.closed.year === X.year - 1) got++; else bad++; } } else if (a.closed !== null) bad++;
    }
    ok(got >= 2 && bad === 0, `the press that turns the year hands back the season it closed (${got} of ${turns})`);
  }
}

// ── 22. replay: the ribbon, the life card and five more challenges ────────
section('22. replay: every life ends with one ribbon, the life fits on a card, and the new challenges can be met');
{
  /* Phase 7 of the BitLife plan (the owner's call, 2026-11-24). */
  const E = require('./engine.js');
  const partner = (L, wants) => { const P = C.peopleOpen(L).find((p) => p.role === 'Partner'); if (!P) return false; for (const w of wants) if (P.acts.some((a) => a.id === w && a.ok)) return !!C.personAct(L, P.id, w); return false; };
  /* The bots somebody chasing a ribbon would be. Each answers true when it did something. */
  const BOTS = {
    family: (L) => C.lifeOf(L).rel === 'single' ? !!C.act(L, 'mingle') : partner(L, ['family', 'elope', 'propose', 'date']),
    heart: (L) => C.lifeOf(L).rel === 'single' ? !!C.act(L, 'mingle') : partner(L, C.lifeOf(L).rel === 'married' ? ['leave'] : ['elope', 'propose', 'date']),
    villain: (L) => { for (const P of C.peopleOpen(L)) for (const w of ['trash', 'freeze', 'callout']) if (P.acts.some((a) => a.id === w && a.ok)) return !!C.personAct(L, P.id, w); return false; },
    broke: (L) => { const V = C.wealthOpen(L); if (!V) return false; const h = V.hire.find((x) => x.ok); if (h) return !!C.wealthAct(L, 'hire', h.id); const b = V.shop.filter((x) => x.ok).sort((a, b) => b.cost - a.cost)[0]; return b ? !!C.wealthAct(L, 'buy', b.id) : false; },
  };
  /* The wild side (phase 4): what somebody who lives that way does on a night out. */
  const can = (L, id) => { const V = C.wildOpen(L); return V && V.acts.find((a) => a.id === id && a.ok); };
  const stake = (a) => Math.max(a.min, Math.round(a.max * 25) / 100);
  Object.assign(BOTS, {
    gone: (L) => can(L, 'pills') ? !!C.wildAct(L, 'pills') : can(L, 'party') ? !!C.wildAct(L, 'party') : false,
    jail: (L) => can(L, 'party') ? !!C.wildAct(L, 'party') : false,
    roller: (L) => { const W = L.wild; if (W && W.net >= 5) return W.hab.bet >= 30 && can(L, 'rehab') ? !!C.wildAct(L, 'rehab') : false; const a = can(L, 'casino'); return a ? !!C.wildAct(L, 'casino', stake(a)) : false; },
    second: (L) => { const W = L.wild; if (W && W.clean) return false; if (W && Object.keys(W.hook).length) return can(L, 'rehab') ? !!C.wildAct(L, 'rehab') : false; return can(L, 'party') ? !!C.wildAct(L, 'party') : false; },
  });
  /* The man who wants the Jailbird fights every charge himself. */
  const CARDS = { jail: (c) => c.id === 'wildarrest' ? 2 : null };
  const play = (seed, bot, extra, card) => {
    const L = C.generateRoad(Object.assign({ seed, league }, extra || {}));
    const r = E.createSeededRNG(E.hashSeed('rb-p' + seed));
    let g = 0, n = 0;
    while (!L.retired && g++ < 9000) {
      if (L.pending.length) { const c = L.pending[0], k = card ? card(c) : null; C.choose(L, k != null ? k : Math.floor(r() * c.options.length)); n = 0; continue; }
      if (bot && n++ < 12 && bot(L)) continue;
      n = 0; C.step(L);
    }
    return L;
  };
  const JUNK22 = /\bundefined\b|\bNaN\b|\[object |\{[a-z]/;
  const seen = {}, bad = [], moved = [], order = [];
  let lives = 0;
  const look = (L) => {
    lives++;
    const was = JSON.stringify(L);
    const rb = C.ribbonOf(L), card = C.lifeCard(L);
    if (JSON.stringify(L) !== was) moved.push(L.seed);
    seen[rb.id] = (seen[rb.id] || 0) + 1;
    if (!C.RIBBONS[rb.id] || !rb.name || !rb.line) bad.push('no ribbon: ' + L.seed);
    const T = C.totals(L);
    if (card.ribbon.id !== rb.id || card.verdict !== L.final.verdict || card.facts.length > 5 || (L.history.length && !card.facts.length)) bad.push('card off: ' + L.seed);
    if (L.history.length) {
      const st = Object.fromEntries(card.stats.map((x) => [x.k, x.v]));
      if (st.Points !== T.pts.toLocaleString('en-US') || st.Rings !== String(T.rings) || st.Seasons !== String(L.history.length) || st.Worth !== C.money(C.netWorth(L))) bad.push('card numbers: ' + L.seed);
      if (card.from !== L.history[0].y || card.to !== L.history[L.history.length - 1].y || card.teams.length !== new Set(L.history.map((h) => h.t).filter(Boolean)).size) bad.push('card years: ' + L.seed);
    } else if (card.stats.length || card.from !== null) bad.push('a card with numbers for a man who never played: ' + L.seed);
    const all = [card.text, rb.name, rb.line].concat(card.facts).join(' | ');
    if (DASH.test(all) || JUNK22.test(all)) bad.push('card copy: ' + all.slice(0, 90));
    if (card.text.split('\n').length < 3 || card.text.indexOf(L.name) !== 0) bad.push('share text: ' + L.seed);
    return rb.id;
  };
  /* The plain careers, played on until every ribbon that needs no bot has shown. */
  const NEED_BOT = ['broke', 'heart', 'family', 'villain', 'gone', 'jail', 'roller', 'second'];
  const natural = C.RIBBON_KEYS.filter((k) => NEED_BOT.indexOf(k) < 0);
  let plain = 0;
  const mix = {};
  for (let i = 0; i < 700 && (i < 150 || natural.some((k) => !seen[k])); i++) { const id = look(play('rb' + i, null)); plain++; if (i < 150) mix[id] = (mix[id] || 0) + 1; }
  const top = Object.keys(mix).sort((a, b) => mix[b] - mix[a])[0];
  /* Somebody chasing one gets it. */
  const got = {};
  /* Twenty lives each, played on (to eighty) while a ribbon has shown fewer than twice: the tables pay few. */
  const tries = {};
  for (const k of NEED_BOT) { got[k] = 0; tries[k] = 0; for (let i = 0; i < 80 && (i < 20 || got[k] < 2); i++) { tries[k]++; if (look(play('rb:' + k + i, BOTS[k], null, CARDS[k])) === k) got[k]++; } }
  console.log(`  ${lives} lives  ${plain} plain  ribbons seen ${Object.keys(seen).length} of ${C.RIBBON_KEYS.length}  the commonest in 150: ${top} ${mix[top]}  chased: ${NEED_BOT.map((k) => k + ' ' + got[k] + '/' + tries[k]).join(', ')}`);
  const dark = C.RIBBON_KEYS.filter((k) => !seen[k]);
  ok(C.RIBBON_KEYS.length >= 20 && dark.length === 0, `every ribbon ends a life somewhere (${dark.join(', ') || 'all ' + C.RIBBON_KEYS.length})`);
  ok(NEED_BOT.every((k) => got[k] >= 2), `a ribbon you live for can be chased: ${NEED_BOT.map((k) => k + ' ' + got[k] + ' of ' + tries[k]).join(', ')}`);
  ok(Object.keys(mix).length >= 12 && mix[top] <= 150 * 0.3, `150 plain careers spread over ${Object.keys(mix).length} ribbons and none takes three in ten (${top} ${mix[top]})`);
  ok(!bad.length, `every life has a ribbon and a card whose numbers are the engine's (${bad.slice(0, 3).join(' | ') || lives + ' lives'})`);
  ok(!moved.length, `reading the ribbon and the card changes nothing (${moved.length ? moved.slice(0, 3).join(', ') : 'every life identical'})`);
  /* The first ribbon that fits is the ribbon, and the last fits everybody. */
  {
    const L = play('rb-order', null), keys = C.RIBBON_KEYS;
    ok(C.RIBBONS[keys[keys.length - 1]].test(L, {}) === true, 'the last ribbon fits anybody');
    const B = JSON.parse(JSON.stringify(L)); B.flags.banned = 1;
    ok(C.ribbonOf(B).id === 'banned', 'a ban outranks everything else');
  }
  /* The five challenges of phase 7. */
  const NEW = ['ch_roy', 'ch_old', 'ch_suitcase', 'ch_family', 'ch_mogul'];
  ok(NEW.every((k) => C.CHALLENGES[k] && C.CHALLENGES[k].name && C.CHALLENGES[k].blurb), `five more challenges (${C.CHALLENGE_KEYS.length} in all)`);
  {
    let met = 0, said = 0;
    for (let i = 0; i < 16; i++) { const L = play('ch-fam' + i, BOTS.family, { challenge: 'ch_family' }); const c = C.challengeOf(L); if (c.met) met++; if (typeof c.prog === 'string' && c.prog.length > 3) said++; }
    ok(met >= 4 && said === 16, `Family man is met by a man who lives for it (${met} of 16) and always says where it stands`);
    let div = null;
    for (let i = 0; i < 20 && !div; i++) { const L = play('ch-div' + i, BOTS.heart, { challenge: 'ch_family' }); if (C.lifeOf(L).div) div = L; }
    const c = div && C.challengeOf(div);
    ok(!!c && !c.met && c.out && c.prog === 'Divorced', 'a divorce is counted, and it ends Family man');
    ok(C.CHALLENGES.ch_mogul.blurb.indexOf(C.money(300)) > 0 || /\$\d+M/.test(C.CHALLENGES.ch_mogul.blurb), `Mogul says its own number ("${C.CHALLENGES.ch_mogul.blurb}")`);
  }
}

// ── 23. the wild side ─────────────────────────────────────────────────────
section('23. the wild side: the tables, nights out, pills and rehab, and what the league and the law do about it');
{
  /* Phase 4 of the BitLife plan (the owner's call, 2026-11-24: anything BitLife does). */
  const E = require('./engine.js');
  const N = 140, seen = {}, cards = {}, bad = [], cashOff = [];
  const st = { ended: 0, died: 0, jail: 0, hooked: {}, clean: 0, sat: 0, acts: 0, over: 0, zero: 0 };
  const JUNK23 = /\bundefined\b|\bNaN\b|\[object |\{[a-z]/;
  for (let i = 0; i < N; i++) {
    const L = C.generateRoad({ seed: 'wild' + i, league });
    const r = E.createSeededRNG(E.hashSeed('wild-p' + i));
    let g = 0;
    while (!L.retired && g++ < 9000) {
      if (L.pending.length) {
        const c = L.pending[0];
        if (/^wild/.test(c.id)) { cards[c.id] = (cards[c.id] || 0) + 1; const t = C.say(L, [c.title, c.text].concat(c.options.map((o) => o.label + ' ' + o.hint)).join(' | ')); if (DASH.test(t) || JUNK23.test(t)) bad.push(c.id + ': ' + t.slice(0, 80)); }
        C.choose(L, Math.floor(r() * c.options.length)); continue;
      }
      const V = C.wildOpen(L);
      if (V && V.left > 0 && r() < 0.5) {
        const open = V.acts.filter((x) => x.ok && (x.id !== 'rehab' || r() < 0.3));
        if (open.length) {
          const x = open[Math.floor(r() * open.length)], amt = x.amt ? Math.max(x.min, Math.round(x.max * 10) / 100) : undefined, cash0 = L.cash, n0 = V.left;
          const res = C.wildAct(L, x.id, amt);
          if (!res) { bad.push('refused an open act: ' + x.id); continue; }
          st.acts++; seen[x.id] = 1;
          const t = [res.title, res.text].concat(res.more).join(' | ');
          if (DASH.test(t) || JUNK23.test(t)) bad.push(x.id + ': ' + t.slice(0, 80));
          if (x.amt && Math.abs(Math.abs(L.cash - cash0) - amt) > 0.101 && Math.abs((L.cash - cash0) - amt * 0.9) > 0.101) cashOff.push(x.id + ' ' + amt + ': ' + (L.cash - cash0).toFixed(2));
          const V2 = C.wildOpen(L); if (V2 && V2.left !== n0 - 1) st.over++;
          continue;
        }
      }
      C.step(L);
    }
    if (L.retired) st.ended++;
    if (L.flags.died) st.died++;
    if (L.flags.jail) st.jail++;
    if (L.wild) { for (const k in L.wild.hook) st.hooked[k] = 1; if (L.wild.clean) st.clean++; st.sat += L.wild.rec.filter((x) => x.g).length; }
    if (/NaN|null/.test(JSON.stringify(L.history.map((h) => [h.gp, h.pts, h.min, h.fgp])))) st.zero++;
    for (const e of L.log) if (JUNK23.test(e.t) || DASH.test(e.t)) bad.push('log: ' + e.t.slice(0, 80));
  }
  console.log(`  ${st.acts} nights over ${N} careers  arrests ${cards.wildarrest || 0}  investigations ${cards.wildprobe || 0}  suspensions ${st.sat}  jail ${st.jail}  rehab ${st.clean}  died ${st.died}`);
  const dark = C.WILD_KEYS.filter((k) => !seen[k]);
  ok(C.WILD_KEYS.length >= 5 && dark.length === 0, `everything on the wild side is done somewhere (${dark.join(', ') || 'all ' + C.WILD_KEYS.length})`);
  ok(!bad.length, `every night, card and log line reads clean (${bad.slice(0, 3).join(' | ') || 'all'})`);
  ok(!cashOff.length, `a bet moves the cash by the stake (${cashOff.slice(0, 2).join(' | ') || 'every one'})`);
  ok(st.over === 0, `a night out spends one of the year's ${C.WILD_MAX}`);
  ok(st.ended === N, `every career still ends (${st.ended} of ${N})`);
  ok((cards.wildarrest || 0) >= 5 && (cards.wildprobe || 0) >= 5 && st.sat >= 10 && st.jail >= 1, 'the law and the league answer: arrests, investigations, suspensions and time inside all happen');
  ok(st.hooked.bet && st.hooked.drink && st.clean >= 5, 'a habit takes hold, and rehab is taken');
  ok(st.zero === 0, 'a season sat out is still a season: no line of it is broken');

  /* The pieces, on a life held still. */
  const toSeason = (seed) => { const L = C.newLife({ seed, league, start: 'draft' }); let g = 0; while (g++ < 4000 && !(L.stage === 'nba' && L.history.length >= 2 && L.phase === 'early' && !L.pending.length)) { if (L.pending.length) C.choose(L, 0); else C.step(L); } L.age = Math.max(L.age, 22); return L; };
  {
    const L = toSeason('wild-a'); L.cash = 10;
    const peek = JSON.stringify(L); C.wildOpen(L);
    ok(JSON.stringify(L) === peek && !L.wild, 'reading the wild side changes nothing and makes nothing');
    ok(C.wildAct(L, 'casino', 99) === null && C.wildAct(L, 'casino', 0.01) === null && C.wildAct(L, 'nope') === null, 'a bet past the cash, under the least, or on nothing is refused');
    const c0 = L.cash; C.wildAct(L, 'casino', 2);
    ok(Math.abs(Math.abs(L.cash - c0) - 2) < 0.051 && Math.abs(L.wild.net - (L.cash - c0)) < 0.051 && L.wild.hab.bet === 10, `the tables pay or take the stake, and the habit grows (${(L.cash - c0).toFixed(1)})`);
    C.wildAct(L, 'party'); if (L.pending.length) C.choose(L, 1); C.wildAct(L, 'party'); if (L.pending.length) C.choose(L, 1);
    ok(C.wildOpen(L) === null || C.wildOpen(L).left === 0, `three nights is the year (${C.WILD_MAX})`);
  }
  {
    /* A habit takes hold at the line, costs him every year, and rehab ends it. */
    const L = toSeason('wild-b'); L.cash = 40;
    L.wild = { heat: 0, hab: { bet: 55, drink: 0, pills: 0 }, hook: {}, rec: [], net: 0, susp: 0, y: L.year, n: 0, used: {} };
    C.wildAct(L, 'casino', 1);
    ok(L.wild.hook.bet === L.year && L.log.some((e) => /hold on you/.test(e.t)), `at ${C.HOOKED_AT} the habit has hold of him, and the log says so`);
    let g = 0; const y0 = L.year, c0 = L.cash; while (g++ < 400 && L.year === y0 && !L.retired) { if (L.pending.length) C.choose(L, 0); else C.step(L); }
    ok(L.log.some((e) => /^Lost \$.* gambling\.$/.test(e.t)), 'a man the tables have hold of loses a share of his cash every year');
    while (L.pending.length) C.choose(L, 0);
    const V = C.wildOpen(L), open = V && V.acts.find((a) => a.id === 'rehab');
    ok(!!open, 'rehab is open to a man with a habit');
    if (open) { L.cash = Math.max(L.cash, 1); C.wildAct(L, 'rehab'); }
    ok(L.wild.clean === L.year && !Object.keys(L.wild.hook).length && L.wild.hab.bet === 0, 'rehab clears every habit and is remembered');
  }
  {
    /* Games taken in a season start now and are sat; games taken in the summer are served from opening night. */
    const L = toSeason('wild-c'); const s = L.season, g0 = s.g, gp0 = s.gp;
    L.pending.push({ id: 'wildprobe', kind: 'event', key: 'wildprobe:test', eyebrow: '', scene: '', title: '', text: '', options: [{ label: 'a', hint: '' }, { label: 'b', hint: '' }] });
    L.wild = { heat: 60, hab: { bet: 0, drink: 0, pills: 0 }, hook: {}, rec: [], net: 0, susp: 0, y: L.year, n: 0, used: {} };
    C.choose(L, 0);
    ok(s.ban && s.ban.from === g0 + 1 && s.ban.until === g0 + 1 + 10 && L.wild.heat === 0, `telling the league everything costs ten games from tonight (${s.ban && s.ban.from} to ${s.ban && s.ban.until - 1})`);
    let g = 0; while (g++ < 50 && L.season === s && s.g < Math.min(82, g0 + 27) && !L.retired) { if (L.pending.length) C.choose(L, 0); else C.step(L); }
    const played = s.gp - gp0, went = s.g - g0;
    ok(went > 10 && played <= went - 10, `he sits them: ${played} played of the next ${went}`);
  }
  {
    const L = toSeason('wild-d');
    L.wild = { heat: 0, hab: { bet: 0, drink: 0, pills: 0 }, hook: {}, rec: [], net: 0, susp: 25, y: L.year, n: 0, used: {} };
    let g = 0; const y0 = L.year; while (g++ < 600 && !(L.year > y0 && L.season && L.season.g > 0) && !L.retired) { if (L.pending.length) C.choose(L, 0); else C.step(L); }
    ok(!!L.season && !!L.season.ban && L.season.ban.from === 1 && L.season.ban.until === 26 && L.wild.susp === 0, 'games owed from the summer are served from opening night');
  }
  {
    /* The end: the career closes where it stood, with its numbers and a ribbon. */
    let dead = null;
    for (let i = 0; i < 60 && !dead; i++) {
      const L = C.generateRoad({ seed: 'wild-end' + i, league }); let g = 0, n = 0; const r = E.createSeededRNG(i + 3);
      while (!L.retired && g++ < 9000) {
        if (L.pending.length) { C.choose(L, Math.floor(r() * L.pending[0].options.length)); n = 0; continue; }
        const V = C.wildOpen(L), a = V && (V.acts.find((x) => x.id === 'pills' && x.ok) || V.acts.find((x) => x.id === 'party' && x.ok));
        if (a && n++ < 6 && C.wildAct(L, a.id)) continue;
        n = 0; C.step(L);
      }
      if (L.flags.died) dead = L;
    }
    ok(!!dead, 'a man who lives on pills and nights out can die of it');
    if (dead) {
      ok(dead.retired && dead.phase === 'retired' && !dead.pending.length && dead.final && typeof dead.final.verdict === 'string' && /^Gone at \d+\./.test(dead.log[dead.log.length - 1].t), `the career closes where it stood ("${dead.log[dead.log.length - 1].t}")`);
      ok(C.ribbonOf(dead).id === 'gone' && C.lifeCard(dead).facts.some((f) => /^Died at/.test(f)), 'his ribbon and his card say so');
    }
  }
  /* A career that never goes out is the career it was. */
  const fp = (L) => JSON.stringify([L.history, L.log.length, L.cash, L.m]);
  const plain = (seed, peek) => { const L = C.newLife({ seed, league, start: 'draft' }); let g = 0; while (!L.retired && g++ < 6000) { if (L.pending.length) C.choose(L, L.steps % L.pending[0].options.length); else { if (peek) C.wildOpen(L); C.step(L); } } return fp(L); };
  let same = 0; for (let i = 0; i < 12; i++) if (plain('xq' + i, false) === plain('xq' + i, true)) same++;
  ok(same === 12, `reading the wild side changes nothing (${same} of 12 careers identical)`);
  /* The two challenges. */
  ok(['ch_clean', 'ch_house'].every((k) => C.CHALLENGES[k] && C.CHALLENGES[k].blurb.length > 8) && C.CHALLENGES.ch_house.blurb.indexOf(C.money(5)) > 0, `two challenges from the wild side ("${C.CHALLENGES.ch_house.blurb}")`);
}

// ── 23b. real men stay on the court, and what the last screens asked for ──
section('23b. no real man can be acted on, and the wild side and the later life say more');
{
  const E = require('./engine.js');
  /* Every real player the checks' league holds, by name. */
  const realNames = new Set(); for (const c in CHECK_ROSTERS) for (const e of (Array.isArray(CHECK_ROSTERS[c]) ? CHECK_ROSTERS[c] : [])) realNames.add(Array.isArray(e) ? e[0] : e.n);
  let inLedger = 0, acted = [], flagged = 0, listed = 0, invented = 0;
  for (let i = 0; i < 40; i++) {
    const L = C.generateRoad({ seed: 'real' + i, league }); const r = E.createSeededRNG(E.hashSeed('real-p' + i)); let g = 0;
    while (!L.retired && g++ < 9000) {
      if (L.pending.length) { C.choose(L, Math.floor(r() * L.pending[0].options.length)); continue; }
      if (g % 7 === 0) for (const P of C.peopleOpen(L)) { listed++; if (C.realMan(L, P.n)) acted.push(P.n + ' (' + P.role + ')'); else if (P.role === 'Teammate') invented++; }
      C.step(L);
    }
    for (const x of C.peopleAll(L)) if (C.realMan(L, x.n)) { inLedger++; if (x.real === true) flagged++; if (C.personAct(L, x.id, 'dinner') || C.personAct(L, x.id, 'callout') || C.personAct(L, x.id, 'trash')) acted.push('acted: ' + x.n); }
  }
  console.log(`  ${inLedger} real men in 40 ledgers  ${listed} people offered an act  ${invented} of them invented teammates`);
  const lg = C.newLife({ seed: 'real-x', league, start: 'draft' });
  const some = Object.keys(lg.league.roster).reduce((t, c) => t + lg.league.roster[c].length, 0);
  ok(some > 300 && C.realMan(lg, lg.league.roster.BOS[0][0]) && !C.realMan(lg, 'Nobody Atall'), `the engine knows every real player by name (${some})`);
  ok(inLedger >= 20 && flagged === inLedger, `real men are in the ledger, and every one is marked real (${flagged} of ${inLedger})`);
  ok(acted.length === 0, `no real man is ever offered an act or can be acted on (${acted.slice(0, 3).join(', ') || 'none in ' + listed + ' offers'})`);
  ok(invented > 0, `an invented teammate still can be (${invented})`);

  /* The wild side says why a night is closed, lists every night, and never offers a stake past the cash. */
  const toSeason = (seed, age) => { const L = C.newLife({ seed, league, start: 'draft' }); let g = 0; while (g++ < 4000 && !(L.stage === 'nba' && L.history.length >= 1 && L.phase === 'early' && !L.pending.length)) { if (L.pending.length) C.choose(L, 0); else C.step(L); } L.age = age; return L; };
  {
    const Y = toSeason('wild-y', 20); Y.cash = 5; Y.m.health = 95;
    const V = C.wildOpen(Y);
    ok(V.acts.length === C.WILD_KEYS.length && ['casino', 'party', 'pills', 'rehab'].every((id) => { const a = V.acts.find((x) => x.id === id); return !a.ok && a.why === 'shut' && a.note.length > 5; }) && C.wildAct(Y, 'casino', 1) === null, `a twenty year old sees every night, and the ones not for him yet say why ("${V.acts[0].note}")`);
    const A = toSeason('wild-z', 25); A.cash = 2.98; A.m.health = 60;
    const W = C.wildOpen(A), tab = W.acts.find((a) => a.id === 'casino');
    ok(tab.ok && tab.why === null && tab.max <= A.cash && W.acts.find((a) => a.id === 'rehab').why === 'shut', `the most he can stake is never more than he has (${tab.max} of ${A.cash})`);
    ok(!!C.wildAct(A, 'casino', tab.max), 'and the engine takes that stake');
    A.cash = 0.01; const P = C.wildOpen(A).acts.find((a) => a.id === 'casino');
    ok(!P.ok && P.why === 'cash' && P.need === P.min && P.note === 'Needs ' + C.money(P.need) + '. You have ' + C.money(0.01) + '.', `short of the least stake, the cash is why, and the note says both figures ("${P.note}")`);
    A.cash = 9; A.wild.n = C.WILD_MAX; const N = C.wildOpen(A).acts.find((a) => a.id === 'casino');
    ok(!N.ok && N.why === 'nights', 'with the nights spent, the nights are why');
    A.wild.rec.push({ y: A.year, what: 'test', g: 25 }); A.season.ban = { from: A.season.g + 1, until: A.season.g + 26, why: 'test' };
    const R = C.wildOpen(A);
    A.wild.rec.push({ y: A.year, what: 'arrest' }); A.wild.rec.push({ y: A.year, what: 'jail', g: 60 }); A.wild.rec.push({ y: A.year, what: 'rehab', g: 15 }); A.wild.susp = 7;
    const Q = C.wildOpen(A);
    ok(Q.counts.arrests === 1 && Q.counts.inside === 1 && Q.counts.suspensions === 1 && Q.owedText === 'You owe 7 games. They start on opening night.' && C.wildOpen(Object.assign(JSON.parse(JSON.stringify(A)), { pending: [] })).owed === 7, `the record is counted and the games owed are said by the engine ("${Q.owedText}")`);
    A.wild.susp = 0;
    ok(R.record.every((x) => typeof x.text === 'string' && x.text.length > 5 && !DASH.test(x.text)) && R.sitting && /^Suspended for a failed drug test\. Back after game \d+\.$/.test(R.sitting.text), `the record and a suspension come in words ("${R.sitting && R.sitting.text}")`);
  }
  /* A man who died young gets a sober line, and the later life names its press and his family. */
  {
    let dead = null, old = null;
    for (let i = 0; i < 60 && !dead; i++) {
      const L = C.generateRoad({ seed: 'wild-end' + i, league }); let g = 0, n = 0; const r = E.createSeededRNG(i + 3);
      while (!L.retired && g++ < 9000) {
        if (L.pending.length) { C.choose(L, Math.floor(r() * L.pending[0].options.length)); n = 0; continue; }
        const V = C.wildOpen(L), a = V && (V.acts.find((x) => x.id === 'pills' && x.ok) || V.acts.find((x) => x.id === 'party' && x.ok));
        if (a && n++ < 6 && C.wildAct(L, a.id)) continue;
        n = 0; C.step(L);
      }
      if (L.flags.died) dead = L; else if (!old) old = L;
    }
    ok(!!dead && /^He was \d+\. The numbers stop there\.$/.test(dead.final.blurb) && C.lifeCard(dead).blurb === dead.final.blurb, `a man who died young has a sober line ("${dead && dead.final.blurb}")`);
    C.laterStart(old);
    const V = C.laterOf(old);
    ok(typeof V.next === 'string' && V.next.indexOf('years go by') > 0 && typeof V.life === 'string' && V.life.length > 3, `the later life names its press and his family ("${V.next}", "${V.life}")`);
  }
}

// ── 24. a childhood ───────────────────────────────────────────────────────
section('24. before the league: a childhood in nine cards, and the same sophomore at the end of it');
{
  /* Phase 5 of the BitLife plan (the owner's call, 2026-11-24). */
  const E = require('./engine.js');
  const JUNK24 = /\bundefined\b|\bNaN\b|\[object |\{[a-z]/;
  const sum = (L) => C.RATINGS.reduce((t, k) => t + L.rt[k], 0);
  const took = {}, bad = [], shape = [];
  let same = 0, ages = 0, ended = 0, kept = 0, safe = 0, saved = 0;
  const N = 60;
  for (let i = 0; i < N; i++) {
    const L = C.newLife({ seed: 'kid' + i, league, start: 'kid' }), H = C.newLife({ seed: 'kid' + i, league, start: 'hs' });
    const seenAges = [];
    let n = 0, twin = null;
    while (L.kid && !L.kid.done && n < 20) {
      const c = L.pending[0], k = C.kidOf(L);
      seenAges.push(L.age);
      if (c.id !== 'kid' || L.stage !== 'kid' || L.pending.length !== 1 || k.i !== n || k.of !== C.KID.length) bad.push('card ' + n + ' of ' + L.seed);
      const t = [c.eyebrow, c.title, c.text].concat(c.options.map((o) => o.label + ' ' + o.hint)).join(' | ');
      if (DASH.test(t) || JUNK24.test(t)) bad.push('copy: ' + t.slice(0, 90));
      /* nothing else is open while he is a child */
      if (C.step(L).blocked && C.peopleOpen(L).length === 0 && C.wealthOpen(L) === null && C.wildOpen(L) === null && C.actsOpen(L).length === 0) safe++;
      /* a save in the middle of it plays on the same */
      if (n === 4) twin = C.migrate(JSON.parse(JSON.stringify(L)));
      const pick = (i * 3 + n * 5 + (i >> 2)) % c.options.length;
      took[n + ':' + pick] = 1;
      const res = C.choose(L, pick);
      if (twin && n >= 4) C.choose(twin, pick);
      if (!res || DASH.test(res.text) || JUNK24.test(res.text)) bad.push('answer: ' + (res && res.text));
      n++;
    }
    if (twin && JSON.stringify(twin) === JSON.stringify(L)) saved++;
    if (JSON.stringify(seenAges) === JSON.stringify(C.KID_AGES)) ages++;
    const ids = (X) => X.pending.map((c) => c.id).join(',');
    if (L.stage === 'hs' && L.age === H.age && L.year === H.year && ids(L) === ids(H) && L.am.hs.name === H.am.hs.name && L.pot === H.pot && L.origin === H.origin && JSON.stringify(L.traits) === JSON.stringify(H.traits) && !H.kid) same++;
    if (sum(L) !== sum(H)) shape.push(L.seed + ' ' + sum(L) + ' against ' + sum(H));
    if (Object.keys(L.mem).filter((k) => /^kid\./.test(k)).length === C.KID.length - 1) kept++;
    if (!/^Born in /.test(L.log[0].t) || L.log.some((e, j) => j && e.y < L.log[j - 1].y)) bad.push('log: ' + L.log[0].t);
    if (i < 30) { const r = E.createSeededRNG(E.hashSeed('kid-p' + i)); let g = 0; while (!L.retired && g++ < 9000) { if (L.pending.length) C.choose(L, Math.floor(r() * L.pending[0].options.length)); else C.step(L); } if (L.retired && C.ribbonOf(L).id) ended++; }
  }
  const all = []; C.KID.forEach((k, j) => k.o.forEach((o, x) => all.push(j + ':' + x)));
  const dark = all.filter((k) => !took[k]);
  const wrong = []; C.KID.forEach((k, j) => k.o.forEach((o) => { if (o.up && (C.RATINGS.indexOf(o.up) < 0 || o.down.length !== 2 || o.down.some((d) => C.RATINGS.indexOf(d) < 0 || d === o.up) || o.down[0] === o.down[1])) wrong.push(j + ' ' + o.label); }));
  console.log(`  ${N} childhoods  ${C.KID.length} cards  ${all.length} answers  ages ${C.KID_AGES.join(', ')}`);
  ok(C.KID.length === 9 && C.KID.length === C.KID_AGES.length && ages === N, `nine cards, birth to fourteen, in order (${ages} of ${N})`);
  ok(dark.length === 0, `every answer is taken somewhere (${dark.join(', ') || 'all ' + all.length})`);
  ok(wrong.length === 0, `every answer gives to one rating and takes from two others (${wrong.join(', ') || 'all'})`);
  ok(!bad.length, `every card, answer and log line reads clean (${bad.slice(0, 3).join(' | ') || 'all'})`);
  ok(same === N, `at fifteen he is the sophomore the high school start makes: the school, the year, the ceiling, the traits, the first cards (${same} of ${N})`);
  ok(!shape.length, `shaped, not strengthened: the ratings add up to what they did (${shape.slice(0, 2).join(' | ') || 'every one'})`);
  ok(kept === N, `what he chose is remembered (${kept} of ${N})`);
  ok(safe === N * C.KID.length, 'nothing else is open while he is a child, and a press does nothing');
  ok(saved === N, `a childhood saved in the middle plays on the same (${saved} of ${N})`);
  ok(ended === 30, `a life from birth still ends, with a ribbon (${ended} of 30)`);
}

// ── 25. after the whistle ─────────────────────────────────────────────────
section('25. after the whistle: the rest of a life, four years a press, to the end');
{
  /* Phase 6 of the BitLife plan (the owner's call, 2026-11-24). */
  const E = require('./engine.js');
  const JUNK25 = /\bundefined\b|\bNaN\b|\[object |\{[a-z]/;
  const N = 90, bad = [], evs = {}, jobs = {}, took = {}, ages = [];
  let started = 0, over = 0, finalSame = 0, young = 0, rose = 0, presses = 0, blockedOk = 0, blockedN = 0, paid = 0, paidN = 0;
  let deadMan = null;
  for (let i = 0; i < N; i++) {
    const L = C.generateRoad({ seed: 'later' + i, league });
    const r = E.createSeededRNG(E.hashSeed('later-p' + i));
    let g = 0;
    while (!L.retired && g++ < 9000) { if (L.pending.length) C.choose(L, Math.floor(r() * L.pending[0].options.length)); else C.step(L); }
    const fin = JSON.stringify(L.final), was = JSON.stringify(L);
    const peek = C.laterOf(L);
    if (JSON.stringify(L) !== was || peek.on || peek.can !== !L.flags.died) bad.push('laterOf before it starts: ' + L.seed);
    if (C.laterAge(L) !== null) bad.push('aged before it started: ' + L.seed);
    const V = C.laterStart(L);
    if (!V) { bad.push('would not start: ' + L.seed); continue; }
    started++;
    if (C.laterStart(L) !== null) bad.push('started twice: ' + L.seed);
    jobs[L.later.job] = 1;
    if (L.later.job !== (C.LATER_JOBS[L.final.path] ? L.final.path : 'family')) bad.push('job is not the after card\'s: ' + L.seed);
    g = 0;
    while (!L.later.over && g++ < 200) {
      if (L.pending.length) {
        const c = L.pending[0];
        blockedN++; const b = C.laterAge(L); if (b && b.blocked && !b.beats.length) blockedOk++;
        if (c.id !== 'later' || L.pending.length !== 1) bad.push('card: ' + c.id);
        evs[c.ctx.ev] = 1;
        const t = [c.eyebrow, c.title, c.text].concat(c.options.map((o) => o.label + ' ' + o.hint)).join(' | ');
        if (DASH.test(t) || JUNK25.test(t)) bad.push('copy: ' + t.slice(0, 90));
        const k = Math.floor(r() * c.options.length); took[c.ctx.ev + ':' + k] = 1;
        const res = C.choose(L, k);
        if (!res || DASH.test(res.text) || JUNK25.test(res.text)) bad.push('answer: ' + (res && res.text));
        continue;
      }
      const age0 = L.age, cash0 = L.cash, pay = C.laterOf(L).pay, rung0 = L.later.rung, plain = !L.wealth;
      const a = C.laterAge(L); presses++;
      if (L.age !== age0 + C.LATER_STEP) bad.push('a press is not four years: ' + L.seed);
      if (plain && L.later.rung === rung0) { paidN++; if (Math.abs((L.cash - cash0) - pay * C.LATER_STEP) < 0.25) paid++; }
      if (L.later.rung > rung0) rose++;
      for (const b of a.beats) if (DASH.test(b.text) || JUNK25.test(b.text)) bad.push('beat: ' + b.text.slice(0, 80));
      if (a.over && age0 + C.LATER_STEP < 50) young++;
    }
    if (L.later.over) { over++; ages.push(L.later.died); if (!deadMan) deadMan = L; }
    if (JSON.stringify(L.final) === fin) finalSame++;
    const end = C.laterOf(L);
    if (!end.over || end.died !== L.age || typeof end.line !== 'string' || end.line.indexOf(L.name) !== 0 || DASH.test(end.line) || JUNK25.test(end.line)) bad.push('the last page: ' + JSON.stringify(end).slice(0, 90));
    if (C.laterAge(L) !== null) bad.push('aged after the end: ' + L.seed);
    for (const e of L.log) if (JUNK25.test(e.t) || DASH.test(e.t)) bad.push('log: ' + e.t.slice(0, 80));
  }
  ages.sort((a, b) => a - b);
  const evDark = C.LATER_EV_KEYS.filter((k) => !evs[k]);
  const all = []; for (const k of C.LATER_EV_KEYS) C.LATER_EV[k].o.forEach((o, x) => all.push(k + ':' + x));
  const optDark = all.filter((k) => !took[k]);
  console.log(`  ${started} lives after  ${presses} presses (${(presses / Math.max(1, started)).toFixed(1)} a life)  died at ${ages[0]} to ${ages[ages.length - 1]}, median ${ages[Math.floor(ages.length / 2)]}  jobs ${Object.keys(jobs).length} of ${C.LATER_JOB_KEYS.length}  promotions ${rose}`);
  ok(started === N && over === N, `every retired man can live the rest of his life, and it ends (${over} of ${N})`);
  ok(finalSame === N, `the career's last page is never touched: the Hall card is the Hall card (${finalSame} of ${N})`);
  ok(!bad.length, `it starts once, in the job the after card chose, a press is four years, and every line reads clean (${bad.slice(0, 3).join(' | ') || 'all'})`);
  ok(evDark.length === 0 && C.LATER_EV_KEYS.length >= 14, `every card of the later life is dealt somewhere (${evDark.join(', ') || 'all ' + C.LATER_EV_KEYS.length})`);
  ok(optDark.length <= 2, `and nearly every answer taken (${all.length - optDark.length} of ${all.length}${optDark.length ? ': ' + optDark.join(', ') : ''})`);
  ok(Object.keys(jobs).length >= 8 && rose >= 20, `the jobs are worked and climbed (${Object.keys(jobs).length} jobs, ${rose} promotions)`);
  ok(young === 0 && ages[0] >= 50 && ages[ages.length - 1] <= 96 + C.LATER_STEP, `nobody dies of old age young, and nobody lives forever (${ages[0]} to ${ages[ages.length - 1]})`);
  ok(blockedN > 50 && blockedOk === blockedN, 'a card waiting stops the years');
  ok(paidN > 50 && paid === paidN, `with nothing owned, four years pay four years of the job (${paid} of ${paidN})`);
  /* A man who died young has no later life, and a career in progress has none yet. */
  {
    const D = C.newLife({ seed: 'later-young', league, start: 'draft' });
    ok(C.laterStart(D) === null && C.laterOf(D).can === false, 'a career still being played cannot skip to it');
    const X = JSON.parse(JSON.stringify(deadMan)); delete X.later; X.flags.died = X.year;
    ok(C.laterStart(X) === null && C.laterOf(X).can === false, 'a man who died young has no later life');
  }
  /* The money still has to be paid for. */
  {
    const X = JSON.parse(JSON.stringify(deadMan)); delete X.later; X.pending = [];
    X.cash = 30; X.wealth = { own: [{ id: 'jet', y: X.year, paid: 45, val: 45 }], staff: { crew: X.year, chef: X.year }, inv: {} };
    X.final.path = 'family';
    C.laterStart(X);
    let g = 0; while (!X.later.over && !X.flags.broke && g++ < 60) { if (X.pending.length) C.choose(X, 1); else C.laterAge(X); }
    ok(!!X.flags.broke || X.wealth.own.length === 0, `a lifestyle with no paycheck is sold off, or breaks him (${X.flags.broke ? 'broke in ' + X.flags.broke : 'the jet went'})`);
  }
}

// ── 26. the routine summer is folded ──────────────────────────────────────
section('26. a routine summer is held, shown, changeable, and done at tip-off');
{
  /* The owner's call, 2026-11-26. */
  const E = require('./engine.js');
  const JUNK26 = /\bundefined\b|\bNaN\b|\[object |\{[a-z]/;
  const N = 60, bad = [], asked = {}, sits = {};
  let held = 0, done = 0, cards = 0, changed = 0, kept = 0, firstAsked = 0, peekSame = 0, lost = 0, stale = 0;
  for (let i = 0; i < N; i++) {
    const L = C.newLife({ seed: 'fold' + i, league, start: 'draft' });
    const r = E.createSeededRNG(E.hashSeed('fold-p' + i));
    let g = 0, first = true, pending = null;
    while (!L.retired && g++ < 8000) {
      if (L.pending.length) {
        const c = L.pending[0];
        if (c.id === 'training') { cards++; if (first) { firstAsked++; first = false; } if (C.summerOf(L)) bad.push('a card and a held summer in one year: ' + L.seed); }
        C.choose(L, Math.floor(r() * c.options.length)); continue;
      }
      const was = JSON.stringify(L), S = C.summerOf(L);
      if (JSON.stringify(L) === was) peekSame++; else bad.push('reading the summer changed the life');
      if (S && !pending) {
        held++; first = false;
        const t = [S.label, S.hint].concat(S.options.map((o) => o.label + ' ' + o.hint)).join(' | ');
        if (S.options.length < 2 || !S.options.some((o) => o.key === S.key) || DASH.test(t) || JUNK26.test(t)) bad.push('held summer: ' + t.slice(0, 80));
        if (C.summerPick(L, 'nope') !== null) bad.push('picked a program that was not on offer');
        pending = { key: S.key, y: L.year, last: L.flags.summerLast };
        /* one in three, he changes the plan by hand */
        if (i % 3 === 0) { const o = S.options.find((x) => x.key !== S.key); const R = C.summerPick(L, o.key); if (R && R.key === o.key) { changed++; pending.key = o.key; pending.mine = 1; } else bad.push('could not change the plan'); }
      }
      const st = C.step(L);
      if (pending) {
        const b = (st.beats || []).find((x) => x.kind === 'summer');
        if (L.year !== pending.y) { lost++; pending = null; }
        else if (b) {
          done++;
          if (b.key !== pending.key || typeof b.label !== 'string' || !b.label) bad.push('the summer beat does not name its program: ' + b.key);
          if (!L.mem['summer.' + pending.key] || C.summerOf(L) !== null || DASH.test(b.text) || JUNK26.test(b.text) || !/^Your summer: /.test(b.text)) bad.push('the held summer was not done as shown: ' + b.text.slice(0, 80));
          if (pending.mine ? L.flags.summerLast === pending.key : L.flags.summerLast === pending.last) kept++;
          if (/third year running/.test(b.text)) stale++;
          pending = null;
        }
      }
    }
  }
  console.log(`  ${N} careers  ${cards} summers asked  ${held} held  ${changed} changed by hand  ${stale} gone stale`);
  ok(firstAsked === N, `the first summer always asks (${firstAsked} of ${N})`);
  ok(held > cards && cards / N >= 2, `most summers are held, and a career is still asked some (${(cards / N).toFixed(1)} asked and ${(held / N).toFixed(1)} held a career)`);
  ok(done === held - lost && lost <= 2, `every held summer is done at tip-off (${done} of ${held})`);
  ok(kept === done, `a plan changed by hand is the plan from then on; one left alone changes nothing he chose (${kept} of ${done})`);
  ok(changed >= 20, `the plan can be changed for any program on offer (${changed})`);
  ok(stale <= held * 0.05, `a held summer does not go stale by repeating itself (${stale} of ${held})`);
  ok(!bad.length && peekSame > 1000, `a held summer reads clean, is one of the programs on offer, and reading it changes nothing (${bad.slice(0, 3).join(' | ') || 'all'})`);
  /* A summer after something big still asks. */
  {
    const L = C.newLife({ seed: 'fold-big', league, start: 'draft' });
    let g = 0; while (g++ < 4000 && !(L.stage === 'nba' && L.history.length >= 2 && L.phase === 'off' && !L.pending.length)) { if (L.pending.length) C.choose(L, 0); else C.step(L); }
    L.m.health = 40;
    while (g++ < 5000 && L.phase === 'off' && !L.pending.length) C.step(L);
    ok(L.pending.some((c) => c.id === 'training') && C.summerOf(L) === null, 'a body that needs looking at gets the card, not a plan');
  }
}

// ── 27. the written story knows the whole life ────────────────────────────
section('27. the career story says a childhood, a death and a later life when they happened');
{
  const E = require('./engine.js');
  const end = (L, seed, wild) => { const r = E.createSeededRNG(E.hashSeed('st-p' + seed)); let g = 0, n = 0; while (!L.retired && g++ < 9000) { if (L.pending.length) { C.choose(L, Math.floor(r() * L.pending[0].options.length)); n = 0; continue; } if (wild) { const V = C.wildOpen(L), a = V && (V.acts.find((x) => x.id === 'pills' && x.ok) || V.acts.find((x) => x.id === 'party' && x.ok)); if (a && n++ < 6 && C.wildAct(L, a.id)) continue; } n = 0; C.step(L); } return L; };
  const text = (L) => C.careerStory(L).map((x) => x.h + ': ' + x.p).join(' | ');
  const K = end(C.newLife({ seed: 'st-kid', league, start: 'kid' }), 'kid'), H = end(C.newLife({ seed: 'st-kid', league, start: 'hs' }), 'kid');
  const ks = C.careerStory(K).find((x) => x.h === 'Where it started'), hs = C.careerStory(H).find((x) => x.h === 'Where it started');
  ok(!!ks && /(driveway|the park|alone with a ball)/.test(ks.p) && /(soccer|football|chess|only ever basketball)/.test(ks.p) && /(travel team|town team)/.test(ks.p), `a childhood that was played opens the story ("${ks && ks.p.slice(0, 90)}")`);
  ok(!!hs && !/(driveway|chess club|travel team|town team)/.test(hs.p), 'a career with no childhood says nothing of one');
  let dead = null;
  for (let i = 0; i < 60 && !dead; i++) { const L = end(C.generateRoad({ seed: 'wild-end' + i, league }), 'd' + i, true); if (L.flags.died) dead = L; }
  const de = dead && C.careerStory(dead).find((x) => x.h === 'The end');
  ok(!dead.history.length || (!!de && /^You were gone at \d+,/.test(de.p) && !/retired/.test(de.p)), `a man who died young did not retire ("${de ? de.p.slice(0, 60) : 'never played'}")`);
  const O = end(C.generateRoad({ seed: 'st-old', league }), 'old');
  ok(!C.careerStory(O).some((x) => x.h === 'After the whistle'), 'a life not lived after the game has no chapter for it');
  C.laterStart(O); let g = 0; while (!O.later.over && g++ < 200) { if (O.pending.length) C.choose(O, 0); else C.laterAge(O); }
  const la = C.careerStory(O).find((x) => x.h === 'After the whistle');
  ok(!!la && /You lived to \d+\.$/.test(la.p) && (/^After the game: /.test(la.p) || /^You went home and stayed\./.test(la.p)), `a later life is the last chapter ("${la && la.p}")`);
  const all = [text(K), text(dead), text(O)].join(' | ');
  ok(!DASH.test(all) && !/\bundefined\b|\bNaN\b|\{[a-z]/.test(all), 'and all of it reads clean');
}

// ── 28. the open list of the BitLife plan: a childhood called back, people in the later life ──
section('28. a childhood is called back in the league, and the later life has people in it');
{
  const E = require('./engine.js');
  const JUNK28 = /\bundefined\b|\bNaN\b|\[object |\{[a-z]/;
  const IDS = Object.keys(C.STORY_EV).filter((k) => /^kid_/.test(k));
  const seen = {}, bad = [];
  let kidLives = 0, hsDealt = 0;
  for (let i = 0; i < 240 && (i < 120 || IDS.some((k) => !seen[k])); i++) {
    const start = i % 4 === 3 ? 'hs' : 'kid';
    const L = C.newLife({ seed: 'kcb' + i, league, start });
    const r = E.createSeededRNG(E.hashSeed('kcb-p' + i)); let g = 0;
    if (start === 'kid') kidLives++;
    while (!L.retired && g++ < 9000) {
      if (L.pending.length) {
        const c = L.pending[0];
        if (/^kid_/.test(c.id)) {
          seen[c.id] = (seen[c.id] || 0) + 1;
          if (start !== 'kid') hsDealt++;
          const t = [c.title, c.text].concat(c.options.map((o) => o.label + ' ' + o.hint)).join(' | ');
          if (DASH.test(t) || JUNK28.test(t)) bad.push(c.id + ': ' + t.slice(0, 80));
          const res = C.choose(L, Math.floor(r() * c.options.length));
          if (!res || DASH.test(res.text) || JUNK28.test(res.text)) bad.push(c.id + ' answer: ' + (res && res.text));
          continue;
        }
        C.choose(L, Math.floor(r() * c.options.length));
      } else C.step(L);
    }
  }
  const dark = IDS.filter((k) => !seen[k]);
  console.log(`  ${kidLives} lives from birth  ${IDS.length} cards that call a childhood back  ${Object.values(seen).reduce((a, b) => a + b, 0)} dealt`);
  ok(IDS.length >= 6 && dark.length === 0, `every childhood callback is dealt somewhere (${dark.join(', ') || 'all ' + IDS.length})`);
  ok(hsDealt === 0, `a career with no childhood is never called back to one (${hsDealt})`);
  ok(!bad.length, `they read clean (${bad.slice(0, 2).join(' | ') || 'all'})`);
  ok(IDS.every((k) => /recall\(L, 'kid\.' \+ k\)|kidWas\(/.test(String(C.STORY_EV[k].when || '')) || /kid\./.test(String(C.STORY_EV[k].when || ''))), 'each one asks for a memory the childhood left');

  /* People in the later life: family, friends, a partner, a rival; not the locker room or the press. */
  const groups = {}, acts = {}, wrong = [];
  let lives = 0, before = 0, after = 0, refused = 0;
  for (let i = 0; i < 40; i++) {
    const L = C.generateRoad({ seed: 'lp' + i, league }); const r = E.createSeededRNG(i + 9); let g = 0;
    while (!L.retired && g++ < 9000) { if (L.pending.length) C.choose(L, Math.floor(r() * L.pending[0].options.length)); else C.step(L); }
    if (C.peopleOpen(L).length) before++;
    if (!C.laterStart(L)) continue;
    lives++; g = 0;
    while (!L.later.over && g++ < 300) {
      if (L.pending.length) { C.choose(L, Math.floor(r() * L.pending[0].options.length)); continue; }
      let did = false;
      for (const p of C.peopleOpen(L)) {
        groups[p.group] = 1;
        if (!/^(family|friend|partner|foe)$/.test(p.group) || C.realMan(L, p.n)) wrong.push(p.group + ' ' + p.n);
        const open = p.acts.filter((x) => x.ok), a = open[Math.floor(r() * open.length)];
        if (a && r() < 0.5) { const res = C.personAct(L, p.id, a.id); if (!res) refused++; else { acts[a.id] = 1; did = true; if (DASH.test(res.text) || JUNK28.test(res.text)) wrong.push(res.text); } break; }
      }
      if (!did) C.laterAge(L);
    }
    if (C.peopleOpen(L).length) after++;
  }
  console.log(`  ${lives} later lives  groups ${Object.keys(groups).join(', ')}  ${Object.keys(acts).length} kinds of act taken`);
  ok(lives >= 30 && before === 0 && after === 0, `people open only while the later life is being lived (${before} before, ${after} after)`);
  ok(groups.family && groups.friend && !wrong.length, `the later life lists family, friends, a partner and rivals, nobody real (${wrong.slice(0, 2).join(', ') || 'clean'})`);
  ok(Object.keys(acts).length >= 6 && refused === 0, `acts on them are taken and read clean (${Object.keys(acts).join(', ')})`);
  {
    const L = C.generateRoad({ seed: 'lp-word', league }); const r = E.createSeededRNG(3); let g = 0;
    const was = C.bondsPeriod(L);
    while (!L.retired && g++ < 9000) { if (L.pending.length) C.choose(L, Math.floor(r() * L.pending[0].options.length)); else C.step(L); }
    C.laterStart(L);
    ok(was === 'year' && C.bondsPeriod(L) === 'four years', `the acts are counted over a year in the career and four years in the later life ("${was}", "${C.bondsPeriod(L)}")`);
  }
}

if (!QUICK) await browser();

console.log('');
if (failures.length) {
  console.error(`${passed} passed, ${failures.length} FAILED\n`);
  for (const f of failures) console.error('  FAIL: ' + f);
  process.exit(1);
}
console.log(`${passed} assertions passed.`);

// ── 7. the page ────────────────────────────────────────────────────────────
/* NAVIGATION ONLY (the BitLife pace, 2026-11-24). The main button is Age up
   now, and when it turns the year the year summary is a sheet over the screen
   that one tap continues. A walk that presses on taps it, the way a player
   does, and says whether it did. What the button and the summary must be is
   claimed in 7f; no walk's own claim moved. */
/* THE OUTCOME (7l). An answer is told on a sheet before the next thing is asked, and any tap takes it away. A walk that is about something else takes it away and plays on. */
/* It does not hear a tap until Continue is live (the double-tap arm, 320ms), so a walk waits for that rather than spending presses on it. */
function passOut(page) { return page.evaluate(async () => { const go = () => document.querySelector('#cr-out:not([hidden]) #cr-o-go'); if (!go()) return false; for (let i = 0; i < 100 && go() && go().disabled; i++) await new Promise((d) => setTimeout(d, 20)); if (go()) document.querySelector('#cr-out .cr-o-t').click(); return true; }); }
async function passYear(page) { if (await passOut(page)) return true; return turnYear(page); }
function turnYear(page) { return page.evaluate(() => { const g = document.querySelector('#cr-yr-go'); if (!g || g.getBoundingClientRect().height === 0) return false; g.click(); return true; }); }

async function browser() {
  section('7. a whole career through the real page, on a phone');
  const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png' };
  /* THE CAREER BOARD, stood in on the same origin. No request leaves the
     machine: the board is a live project, and a career filed there by a
     checker would sit on it for ever. The submit records what it was sent,
     because what matters is that no score is in it. */
  const careers = [], sent = [];
  async function stand(route, u) {
    const req = route.request();
    const json = (body, headers) => route.fulfill({ status: 200, contentType: 'application/json',
      headers: Object.assign({ 'access-control-expose-headers': 'content-range' }, headers || {}), body: JSON.stringify(body) });
    if (u.pathname.endsWith('/rpc/rtf_submit_career')) {
      const p = JSON.parse(req.postData() || '{}');
      sent.push(p);
      const T = { pts: p.p_pts, reb: p.p_reb, ast: p.p_ast, rings: p.p_rings, mvp: p.p_mvp, fmvp: p.p_fmvp, an: p.p_an, an1: p.p_an1,
        star: p.p_star, dpoy: p.p_dpoy, roy: p.p_roy, olympic: p.p_olympic, ncaa: p.p_ncaa, npoy: p.p_npoy, aa1: p.p_aa1 };
      careers.push({ id: 900 + careers.length, created_at: new Date().toISOString(), user_id: null, display_name: null,
        client_id: p.p_id, score: C.legacyScore(T), player: p.p_player, pos: p.p_pos, num: p.p_num, road: p.p_road,
        college: p.p_college, pick: p.p_pick, first_year: p.p_from, last_year: p.p_to, clubs: p.p_clubs, jersey: p.p_jersey,
        peak: p.p_peak, seasons: p.p_seasons, gp: p.p_gp, ...T });
      /* Three careers ahead of it, so the place is not trivially first. */
      for (let i = 0; i < 3; i++) careers.push({ id: 800 + i, created_at: new Date().toISOString(), user_id: null, display_name: 'rival' + i,
        client_id: 'x' + i, score: 400 + i, player: 'Somebody Else', pos: 'SG', num: 1, road: false, college: null, pick: 1,
        first_year: 2026, last_year: 2045, clubs: ['BOS'], jersey: null, peak: 30, seasons: 20, gp: 1500, pts: 40000, reb: 5000, ast: 5000,
        rings: 5, mvp: 4, fmvp: 4, an: 15, an1: 12, star: 18, dpoy: 0, roy: 1, olympic: 2, ncaa: 0, npoy: 0, aa1: 0 });
      return json(900);
    }
    if (u.pathname.endsWith('/rtf_careers')) {
      const q = u.searchParams;
      let rows = careers.slice();
      const gt = q.get('score');
      if (gt && gt.startsWith('gt.')) rows = rows.filter((r) => r.score > Number(gt.slice(3)));
      if (q.get('select') === 'id') return json(rows.slice(0, 1).map((r) => ({ id: r.id })), { 'content-range': '0-0/' + rows.length });
      const by = (q.get('order') || 'score.desc').split(',')[0].split('.');
      rows.sort((x, y) => (by[1] === 'asc' ? 1 : -1) * (x[by[0]] - y[by[0]]));
      return json(rows);
    }
    return route.fulfill({ status: 404, contentType: 'application/json', body: '{"message":"not stood in"}' });
  }
  async function serve(route) {
    const u = new URL(route.request().url());
    if (u.hostname !== 'local.test') return route.abort();
    if (u.pathname.startsWith('/sb/')) return stand(route, u);
    let rel = decodeURIComponent(u.pathname);
    if (rel.endsWith('/')) rel += 'index.html';
    const f = path.join(ROOT, rel);
    if (!fs.existsSync(f)) return route.abort();
    await route.fulfill({ status: 200, contentType: TYPES[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) });
  }
  const b = await launch();
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, reducedMotion: 'reduce' });
  const page = await ctx.newPage();
  const boom = [];
  page.on('pageerror', (e) => boom.push(String(e).slice(0, 200)));
  /* Scenes off for this walk: it answers the plain cards, which are what is
     under every scene. scenesWalk() below plays the other half. */
  await page.addInitScript(() => { try { localStorage.setItem('rtf.guide.v1', '1'); localStorage.setItem('rtf.scenes.v1', 'off'); } catch (e) {} window.RTF_BOARD_URL = 'http://local.test/sb'; });
  await page.route('**/*', serve);
  await page.goto('http://local.test/hoops/', { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('#b-career:not([disabled])', { state: 'attached', timeout: 30000 });

  const home = await page.evaluate(() => ({
    docked: !!document.querySelector('#dock #b-career'),
    label: document.querySelector('#b-career').textContent,
    title: (document.querySelector('#ch-title') || {}).textContent || '',
  }));
  ok(home.docked, 'the dock carries the career button on a phone');
  ok(/start your career/i.test(home.label), `with nothing started it says Start ("${home.label}")`);

  /* The card itself is a door, like the puzzle cards under it: on a phone its
     button is in the dock, so a tap on the card is the first press a player
     makes. A real tap on the heading, not a scripted click on the button. */
  const card = await page.evaluate(() => {
    const h = document.querySelector('#career');
    const c = document.querySelector('#ch-chip');
    return { live: h.classList.contains('live'), cursor: getComputedStyle(h).cursor,
      chip: c ? getComputedStyle(c).display !== 'none' && c.textContent : '' };
  });
  ok(card.live && card.cursor === 'pointer', `the career card reads as pressable (${card.cursor})`);
  ok(card.chip === 'Play', `and wears a Play chip like the puzzle cards ("${card.chip}")`);
  await page.locator('#ch-title').scrollIntoViewIfNeeded();
  await page.locator('#ch-title').click();
  await page.waitForSelector('#cr-go', { timeout: 10000 }).catch(() => {});
  ok(await page.evaluate(() => !!document.querySelector('#cr-go')), 'a tap on the career card opens Career');
  /* The builder: what is picked is what is played. High school is the
     default; draft night shows the backgrounds and hides them again. */
  await page.click('[data-pos="C"]');
  const archs = await page.$$eval('[data-arch]', (b) => b.map((x) => x.getAttribute('data-arch')));
  ok(archs.length === 6 && archs.every((k) => /^c_/.test(k)), `a center picks from six center archetypes (${archs.join(', ')})`);
  await page.click('[data-size="ht:1"]'); await page.click('[data-size="wt:5"]');
  const sz = await page.evaluate(() => ({ ht: document.querySelector('#cr-ht').textContent, wt: document.querySelector('#cr-wt').textContent, line: document.querySelector('#cr-sizeline').textContent }));
  ok(/^7'1"$/.test(sz.ht) && /lb$/.test(sz.wt) && /rebounding/.test(sz.line), `height and weight step and say what they do (${sz.ht}, ${sz.wt}: ${sz.line})`);
  await page.click('[data-arch="c_rim"]');
  /* THE BUILDER IS FOUR SHORT STEPS. It was four and a half phone screens of
     one form with the start button at the bottom. Every step has to fit in
     about one and a half screens, the player and his ratings stay on top, and
     the start button is on the screen at every step. */
  for (const st of ['player', 'look', 'story', 'start']) {
    await page.click(`[data-bstep="${st}"]`);
    const m = await page.evaluate((st) => {
      const go = document.querySelector('#cr-go').getBoundingClientRect(), pane = document.querySelector(`[data-pane="${st}"]`);
      const others = [...document.querySelectorAll('[data-pane]')].filter((x) => x !== pane && !x.hidden).length;
      const pv = document.querySelector('.cr-build .cr-preview');
      return { h: document.documentElement.scrollHeight, vh: innerHeight, goIn: go.top >= 0 && go.bottom <= innerHeight, shown: !!pane && !pane.hidden, others,
        rt: pv ? pv.querySelectorAll('.k-row').length : 0 };
    }, st);
    ok(m.shown && m.others === 0, `the ${st} step shows alone`);
    ok(m.goIn, `the start button is on screen on the ${st} step`);
    ok(m.h <= m.vh * 1.75, `the ${st} step is under 1.75 phone screens (${(m.h / m.vh).toFixed(2)})`);
    ok(m.rt === 7, `the player and all seven ratings stay on top on the ${st} step (${m.rt})`);
  }
  /* Facial hair has a colour of its own, shown once there is facial hair. */
  await page.click('[data-bstep="look"]');
  await page.click('[data-lk="beard"][data-lv="none"]');
  ok(!(await page.$('[data-lk="bc"]')), 'no facial hair color row for a clean face');
  await page.click('[data-lk="beard"][data-lv="full"]');
  await page.click('[data-lk="bc"][data-lv="6"]');
  ok(await page.evaluate(() => document.querySelector('[data-lk="bc"][data-lv="6"]').classList.contains('on')), 'a facial hair color can be picked apart from the hair');
  await page.click('[data-bstep="start"]');
  /* PHASE E: a guest starts on draft night, from a road generated for him.
     High school is Run The Floor Pro: the press opens the offer and changes
     nothing. Then Pro, stood in, and the walk plays the road itself. */
  const free = await page.evaluate(() => ({ on: (document.querySelector('[data-start].on') || {}).getAttribute && document.querySelector('[data-start].on').getAttribute('data-start'),
    road: (document.querySelector('#cr-roadbox') || {}).textContent || '', bg: !!document.querySelector('[data-bg]'), pro: /Pro/.test(document.querySelector('[data-start="hs"]').textContent) }));
  ok(free.on === 'gen' && free.pro && !free.bg, `a guest starts on draft night, high school wears the Pro tag, and nobody picks a background (${free.on})`);
  /* The road is a reveal: the builder never shows it, the career opens on it. */
  ok(!free.road, 'the builder does not show the road to the draft before the career starts');
  const hid = await page.evaluate(() => ({ line: (document.querySelector('[data-pane="start"]') || {}).textContent || '', road: window.RTF_CAREER_UI.previewRoad().join(' ') }));
  ok(/played the moment you start/.test(hid.line), 'the start step says the road is played when the career starts');
  ok(/combine/.test(hid.road) && !/undefined|NaN/.test(hid.road), `a road is still generated behind the scenes ("${hid.road.slice(0, 60)}")`);
  await page.click('[data-start="hs"]');
  const gate = await page.evaluate(() => ({ sheet: !document.getElementById('pro-sheet').hidden, on: document.querySelector('[data-start].on').getAttribute('data-start') }));
  ok(gate.sheet && gate.on === 'gen', 'pressing high school without Pro opens the offer and keeps draft night');
  /* Stood in through the one call Career asks, because the page's own
     account read answers "not signed in, no Pro" whenever it lands. */
  await page.evaluate(() => { const x = document.querySelector('#pro-sheet [data-pro-x]'); if (x) x.click(); window.RTF_MODES_UI.proOpen = () => true; });
  await page.click('[data-start="hs"]');
  ok(!(await page.$('#cr-roadbox')) && !(await page.$('[data-bg]')), 'with Pro, a high school start shows no generated road');
  await page.click('[data-bstep="player"]');
  /* THE NAME IS SAID BEFORE THE CAREER STARTS. The board drops a name with a
     digit or an emoji, and the builder used to take it and say nothing. Blank
     says a name is picked; a bad one says so and offers the cleaned name. */
  await page.fill('#cr-name', '');
  ok(/pick a name/i.test(await page.$eval('#cr-namehint', (e) => e.textContent)), 'a blank name says one is picked for you');
  await page.fill('#cr-name', 'Big Mike 23');
  const nh = await page.$eval('#cr-namehint', (e) => ({ bad: e.classList.contains('bad'), fix: (e.querySelector('.cr-namefix') || {}).textContent || '' }));
  ok(nh.bad && nh.fix === 'Use Big Mike', `a name the board drops is flagged with a fix ("${nh.fix}")`);
  await page.click('.cr-namefix');
  ok((await page.$eval('#cr-name', (e) => e.value)) === 'Big Mike' && !(await page.$eval('#cr-namehint', (e) => e.textContent)), 'the fix fills the field and the warning goes');
  await page.fill('#cr-name', 'Checker McTest');
  await page.click('#cr-go');
  const made = await page.evaluate(() => RTF_CAREER_UI.state().cur);
  ok(made && made.pos === 'C' && made.arch === 'c_rim' && made.ht === 85 && made.stage === 'hs' && made.age === 15 && made.name === 'Checker McTest',
    `the builder's picks are the career's (${made && [made.pos, made.arch, made.stage, made.age, made.name].join(', ')})`);
  ok(made && made.look && made.look.beard === 'full' && made.look.bc === 6, `the facial hair color is the career's (${made && JSON.stringify(made.look)})`);
  const third = await page.evaluate(() => (document.querySelectorAll('.cr-fact .k')[2] || {}).textContent || '');
  ok(/ranking/i.test(third), `a sophomore is told his ranking, not his bank (${third})`);
  /* ONE PRESS, ONE CARD. A held number key repeats, and a double tap lands
     its second tap on the next card, which the tray draws under the same
     thumb. Both used to answer cards nobody had read. Counted at C.choose. */
  {
    await page.evaluate(() => { const C = window.RTF_CAREER, o = C.choose; window.__chN = 0; window.__chO = o; C.choose = function(){ window.__chN++; return o.apply(this, arguments); }; });
    const toCard = async () => { for (let i = 0; i < 80; i++) { if (await passYear(page)) continue; if (await page.evaluate(() => !!RTF_CAREER_UI.state().cur.pending.length)) return true; await page.click('#cr-next'); } return false; };
    if (await toCard()) {
      await page.waitForTimeout(400);
      await page.evaluate(() => { window.__chN = 0; for (let k = 0; k < 4; k++) document.dispatchEvent(new KeyboardEvent('keydown', { key: '1', repeat: k > 0, bubbles: true })); });
      ok((await page.evaluate(() => window.__chN)) === 1, 'a held number key answers one card, not every card behind it');
    }
    let dbl = 0, tries = 0;
    for (let t = 0; t < 8; t++) {
      if (!(await toCard())) break;
      await page.waitForTimeout(400);
      const r = await page.$eval('.cr-choice[data-i="0"]', (e) => { const q = e.getBoundingClientRect(); return { x: q.x + q.width / 2, y: q.y + q.height / 2 }; });
      await page.evaluate(() => { window.__chN = 0; });
      await page.mouse.click(r.x, r.y); await page.waitForTimeout(110); await page.mouse.click(r.x, r.y); await page.waitForTimeout(250);
      tries++; if ((await page.evaluate(() => window.__chN)) > 1) dbl++;
    }
    ok(tries >= 4 && dbl === 0, `a double tap answers one card (${dbl} of ${tries} answered two)`);
    await page.evaluate(() => { window.RTF_CAREER.choose = window.__chO; });
  }

  /* Play it out, pressing the first choice or the next button, reading the
     glass for a field that printed as nothing. */
  let rosAsked = false, rosSigned = false, arcSeen = false;
  const cutFacts = [];
  let presses = 0, junk = [], reloaded = false, offOpened = false, resumed = null, keyed = false, docked = false, offFold = [], cardsSeen = 0, tall = false, trayed = false, trayBad = [];
  /* The career starts in high school (asserted above), and the double tap
     arm before this loop can press through all of it on a short high school
     career, so the stage it started in is counted as seen. */
  const stagesSeen = made && made.stage ? { [made.stage]: 1 } : {};
  while (presses++ < 900) {
    const st = await page.evaluate(() => {
      const s = RTF_CAREER_UI.state();
      const t = document.querySelector('#s-car').innerText;
      const cut = [...document.querySelectorAll('#s-car .cr-fact b')].filter((e) => e.scrollWidth > e.clientWidth + 1).map((e) => e.textContent);
      return { cut, cur: !!s.cur, last: !!s.last, junk: /\bundefined\b|\bNaN\b|\[object/.test(t), steps: s.cur ? s.cur.steps : 0, stage: s.cur && s.cur.stage,
        card: s.cur && s.cur.pending[0] ? s.cur.pending[0].key : null, cid: s.cur && s.cur.pending[0] ? s.cur.pending[0].id : null };
    });
    if (st.junk && junk.length < 3) junk.push('press ' + presses);
    if (st.cut && st.cut.length && cutFacts.length < 3) cutFacts.push(st.cut.join(', '));
    if (st.stage) stagesSeen[st.stage] = 1;
    if (!st.cur) break;
    if (await passYear(page)) continue;
    /* Once, mid-career: reload and land on the same card. */
    if (!reloaded && st.steps >= 12 && st.card) {
      reloaded = true;
      await page.reload({ waitUntil: 'domcontentloaded' });
      await page.waitForSelector('#b-career:not([disabled])', { state: 'attached', timeout: 30000 });
      const lab = await page.evaluate(() => document.querySelector('#b-career').textContent);
      ok(/continue your career/i.test(lab), `mid-career the front page offers to continue ("${lab}")`);
      await page.evaluate(() => document.querySelector('#b-career').click());
      await page.waitForSelector('#s-car.active');
      resumed = await page.evaluate(() => { const s = RTF_CAREER_UI.state(); return s.cur && s.cur.pending[0] ? s.cur.pending[0].key : null; });
      ok(resumed === st.card, `a reload lands on the same card (${st.card} against ${resumed})`);
    }
    /* Once: the Seasons tab draws the arc, a column a season, the peak
       labelled, and a tap names the season in words. */
    if (!arcSeen && !st.card) {
      const a = await page.evaluate(() => {
        const L = RTF_CAREER_UI.state().cur, n = (L.amHist || []).length + L.history.length;
        if (n < 3) return null;
        const t = document.querySelector('[data-tab="seasons"]'); if (!t) return null; t.click();
        const arc = document.querySelector('.cr-arc'); if (!arc) return { n, cols: 0 };
        const b = arc.querySelectorAll('.cr-arcb'); b[0].click();
        const out = { n, cols: b.length, peak: arc.querySelectorAll('.cr-arcb.pk em').length, cap: arc.querySelector('.cr-arccap').textContent, wide: arc.scrollWidth > arc.clientWidth };
        const s0 = document.querySelector('[data-tab="log"]'); if (s0) s0.click();
        return out;
      });
      if (a) {
        arcSeen = true;
        ok(a.cols === a.n && a.peak === 1 && !a.wide, `the arc draws a column a season with one peak, inside its box (${a.cols} of ${a.n})`);
        ok(/OVR/.test(a.cap) && !/undefined|NaN/.test(a.cap), `a tap on a column says which season it was ("${a.cap}")`);
      }
    }
    /* Once: the off-the-court sheet opens and an action lands. */
    if (!offOpened && st.steps >= 6 && !st.card) {
      const off = await page.$('#cr-off');
      if (off) {
        offOpened = true;
        await off.click();
        await page.waitForSelector('#cr-sheet:not([hidden])');
        /* The sheet is your moves (7c holds it): a move is opened, then made. */
        const tile = await page.$('#cr-sheet [data-mv]:not(.is-off)');
        if (tile) await tile.click();
        const btn = await page.$('#cr-sheet [data-oact]:not([disabled])');
        if (btn) {
          await btn.click();
          const res = await page.evaluate(() => (document.querySelector('.cr-result') || {}).textContent || '');
          ok(res.length > 10, `an action off the court answers in a sentence ("${res.slice(0, 50)}")`);
        } else ok(true, 'the sheet opens (nothing affordable yet)');
        const shut = await page.evaluate(() => { const s = document.querySelector('#cr-sheet'); if (!s.hidden) document.querySelector('#cr-sheet-x').click(); return true; });
        ok(shut, 'and it closes');
        /* what the action did is told on the outcome sheet, over the button this
           loop presses next: it is read and taken away, as after any answer */
        await passOut(page);
      }
    }
    /* Once each: a number key answers the card on top, the next action is
       where the thumb is, a meter explains itself on a tap, and nothing on a
       phone scrolls sideways. */
    if (!tall && st.card && st.steps >= 4) {
      tall = true;
      const r = await page.evaluate(() => {
        const diff = ['Shooting', 'Finishing', 'Playmaking', 'Defense', 'Rebounding', 'Athleticism', 'Basketball IQ'].map((l, i) => ({ k: 'r' + i, label: l, d: 2 }))
          .concat([{ k: 'health', label: 'Health', d: -4 }, { k: 'morale', label: 'Morale', d: 5 }, { k: 'fame', label: 'Fame', d: 3 }, { k: 'trust', label: 'Trust', d: -2 }, { k: 'cash', label: 'Cash', d: 0.4, money: true }]);
        const beats = [1, 2, 3, 4, 5, 6].map((n) => ({ text: 'A line of what happened that runs long enough to wrap on a phone, number ' + n + '.', tone: n % 2 ? 'good' : '' }));
        window.scrollTo(0, 0);
        RTF_CAREER_UI.paintPress({ beats, result: { label: 'The long way', text: 'A long answer to a long question, the kind that fills the receipt and then some more.', tone: 'good', diff }, draft: null });
        const c = document.querySelector('.cr-choice').getBoundingClientRect();
        return Math.round(c.bottom);
      });
      ok(r > 0 && r <= 844, `under the tallest receipt, the card's first answer is still on the screen (${r})`);
    }
    /* THE DECISION TRAY. On a phone the card on top is docked to the bottom
       of the screen: fixed, at most 45% of it, every answer reachable without
       scrolling the page, the column padded so nothing hides behind it, and
       no step button while it waits. Asked at two phones and a desktop, where
       the card stays in the column. A long setup folds behind More.
       RE-SPECCED FOR THE TABS (the owner's call, 2026-11-10): the foot of the
       screen is the tab bar now, so the tray docks on top of it rather than on
       the bottom edge, and an answer counts as reachable only above it. Retire
       now left the column for Player, so "the last of the column" is the
       lowest thing the column shows, not the Retire button, which would pass
       by being hidden. Everything else in this arm is as it was. */
    if (!trayed && st.card && st.steps >= 5) {
      trayed = true;
      /* Read after the next frame: the tray's padding follows its height through a
         ResizeObserver, which is delivered before a frame is painted. Reading in
         between measures a frame nobody sees (the flake at 360x640, a Story line
         10px under the tray, never on screen). */
      const probe = () => page.evaluate(() => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok)))).then(() => page.evaluate(() => {
        const c = document.querySelector('#cr-card'), o = [...c.querySelectorAll('.cr-choice')];
        const r = c.getBoundingClientRect(), y0 = window.scrollY, H = window.innerHeight;
        const fixed = getComputedStyle(c).position === 'fixed';
        const tb = document.querySelector('.k-tabbar'), tq = tb ? tb.getBoundingClientRect() : null;
        const dock = tq && tq.height > 0 && tq.width >= window.innerWidth - 1 ? Math.round(tq.top) : H;
        let reach = true;
        o.forEach((b) => { b.scrollIntoView({ block: 'nearest' }); const q = b.getBoundingClientRect(); if (q.top < 0 || q.bottom > dock + 0.5) reach = false; });
        const moved = Math.abs(window.scrollY - y0) > 1 && fixed;
        c.scrollTop = 0;
        window.scrollTo(0, document.documentElement.scrollHeight);
        const col = [...document.querySelectorAll('#s-car .cr-grid *')].filter((e) => e !== c && !c.contains(e) && getComputedStyle(e).position !== 'fixed' && e.getBoundingClientRect().height > 0);
        /* what shows of each: a line scrolled inside a box of its own (the Story
           feed scrolls past 440px) is cut at that box, not drawn under the tray */
        const seen = (e) => { let b = e.getBoundingClientRect().bottom; for (let p = e.parentElement; p && p !== document.body; p = p.parentElement) { if (/(auto|scroll|hidden)/.test(getComputedStyle(p).overflowY)) b = Math.min(b, p.getBoundingClientRect().bottom); } return b; };
        const qb = col.length ? Math.max(...col.map(seen)) : Infinity, top2 = c.getBoundingClientRect().top;
        const under = col.filter((e) => seen(e) > top2 + 1).slice(0, 2).map((e) => (e.id || e.className || e.tagName).toString().slice(0, 30) + ' ' + Math.round(e.getBoundingClientRect().bottom)).join(', ');
        return { fixed, h: r.height, H, dock, bottom: Math.round(r.bottom), reach, moved, clear: !fixed || qb <= top2 + 1, under, top2: Math.round(top2), next: !!document.querySelector('#cr-next'), rise: c.className };
      }));
      for (const [w, h] of [[390, 844], [360, 640]]) {
        await page.setViewportSize({ width: w, height: h });
        await page.evaluate(() => RTF_CAREER_UI.paintPress({ beats: [], result: null }));
        const t = await probe();
        ok(t.fixed && t.bottom === t.dock, `at ${w}x${h} the card is a tray docked to the foot of the screen, on the tab bar (${t.fixed ? 'fixed' : 'in the column'}, bottom ${t.bottom}, tabs at ${t.dock} of ${t.H})`);
        ok(t.h <= t.H * 0.46, `at ${w}x${h} the tray is at most 45% of the screen (${Math.round(t.h)}px)`);
        ok(t.reach && !t.moved, `at ${w}x${h} every answer is reachable without scrolling the page`);
        ok(t.clear, `at ${w}x${h} the column is padded so the last of it clears the tray (${t.under || 'all clear'} against ${t.top2})`);
        ok(!t.next, `at ${w}x${h} there is no step button while a card waits`);
        const more = await page.evaluate(() => {
          const L = RTF_CAREER_UI.state().cur, c = L.pending[0], was = c.text;
          c.text = Array(12).fill('A long setup for a card that runs well past three lines on a phone.').join(' ');
          RTF_CAREER_UI.paintPress({ beats: [], result: null });
          const m = document.querySelector('#cr-card-more'), shown = !!m && !m.hidden;
          const h0 = document.querySelector('#cr-card').getBoundingClientRect().height;
          if (m) m.click();
          const p = document.querySelector('#cr-card-p'), open = !!p && !p.classList.contains('cr-clamp');
          const h1 = document.querySelector('#cr-card').getBoundingClientRect().height;
          c.text = was; RTF_CAREER_UI.paintPress({ beats: [], result: null });
          return { shown, open, grew: h1 >= h0, cap: h1 <= innerHeight * 0.46 };
        });
        ok(more.shown && more.open && more.grew && more.cap, `at ${w}x${h} a long setup folds behind More, opens in place and stays under the cap (${JSON.stringify(more)})`);
      }
      await page.setViewportSize({ width: 1280, height: 900 });
      await page.evaluate(() => RTF_CAREER_UI.paintPress({ beats: [], result: null }));
      const d = await page.evaluate(() => getComputedStyle(document.querySelector('#cr-card')).position);
      ok(d !== 'fixed', `on a desktop the card stays in the column (${d})`);
      await page.setViewportSize({ width: 390, height: 844 });
      await page.evaluate(() => RTF_CAREER_UI.paintPress({ beats: [], result: null }));
    }
    /* A CLUB ON A CARD OPENS ITS ROSTER. Asked once on a stood-in offer at
       the NBA stage (the card a walk meets is a coin toss), and then on the
       first real card that carries one, where Sign from the sheet answers it. */
    if (!rosAsked && st.card && st.stage === 'nba') {
      rosAsked = true;
      const r = await page.evaluate(() => {
        const L = RTF_CAREER_UI.state().cur;
        L.pending.unshift({ id: 'rostest', kind: 'fa', key: 'rostest', eyebrow: 'Free agency', scene: "Agent's office", title: 'Two offers. Where do you sign?',
          options: [{ label: 'Sign with the Rockets', hint: '4 years, $34M a year · Starter · Contender', club: 'HOU' }, { label: 'Sign with the Jazz', hint: '4 years, $32M a year · Starter · Rebuilding', club: 'UTA' }] });
        RTF_CAREER_UI.paintPress({ beats: [], result: null });
        const btns = document.querySelectorAll('#cr-card [data-ros]').length;
        document.querySelector('#cr-card [data-ros="1"]').click();
        const sh = document.querySelector('#cr-sheet'), open = !sh.hidden;
        const rows = sh.querySelectorAll('.cr-rot-ros li:not(.cr-rot-h)').length, you = sh.querySelectorAll('.cr-rot-ros li.you').length;
        const h = (sh.querySelector('h3') || {}).textContent || '', go = (sh.querySelector('#cr-ros-go') || {}).textContent || '';
        const junk = /\bundefined\b|\bNaN\b/.test(sh.innerText);
        const ch = document.querySelector('#cr-card .cr-choice').getBoundingClientRect(), rb = document.querySelector('#cr-card [data-ros]').getBoundingClientRect();
        sh.querySelector('#cr-sheet-x').click();
        const shut = sh.hidden, still = L.pending[0].key === 'rostest';
        L.pending.shift(); RTF_CAREER_UI.paintPress({ beats: [], result: null });
        return { btns, open, rows, you, h, go, junk, shut, still, side: rb.left >= ch.right - 1 && rb.height >= 40 };
      });
      ok(r.btns === 2 && r.side, `every club answer carries a Roster button beside it, big enough to press (${r.btns})`);
      ok(r.open && /Jazz/.test(r.h) && r.rows >= 10 && r.you === 1 && !r.junk, `Roster opens that club's players with you placed among them (${r.h}, ${r.rows} rows)`);
      ok(r.go === 'Sign with the Jazz', `the sheet's own button is the same answer ("${r.go}")`);
      ok(r.shut && r.still, 'Back closes it and the decision is still waiting');
    }
    if (rosAsked && !rosSigned && st.card) {
      const real = await page.$('#cr-card [data-ros]');
      if (real) {
        rosSigned = true;
        await real.click();
        await page.waitForSelector('#cr-sheet:not([hidden]) #cr-ros-go');
        await page.click('#cr-ros-go');
        const after = await page.evaluate(() => { const s = RTF_CAREER_UI.state(); return { card: s.cur && s.cur.pending[0] ? s.cur.pending[0].key : null, shut: document.querySelector('#cr-sheet').hidden }; });
        ok(after.shut && after.card !== st.card, `Sign from a real ${st.card} roster answers the card (${st.card} to ${after.card})`);
        continue;
      }
    }
    if (!keyed && st.card && st.steps >= 3) {
      keyed = true;
      await page.keyboard.press('1');
      /* the outcome takes the focus while it is up, and Enter on it hands the focus on */
      const told = await page.evaluate(() => !!document.querySelector('#cr-out:not([hidden])') && document.querySelector('#cr-out').contains(document.activeElement));
      ok(told, 'a key press is told its outcome with the focus on it');
      await page.waitForFunction(() => document.activeElement && document.activeElement.id === 'cr-o-go', null, { timeout: 2000 }).catch(() => {});
      await page.keyboard.press('Enter');
      const after = await page.evaluate(() => { const s = RTF_CAREER_UI.state(); return { card: s.cur && s.cur.pending[0] ? s.cur.pending[0].key : null, steps: s.cur ? s.cur.steps : 0,
        you: (document.querySelector('.cr-result .cr-you') || {}).textContent || '', focus: document.activeElement ? document.activeElement.id : '' }; });
      ok(after.focus === 'cr-card-h' || after.focus === 'cr-next', `after a key press, focus lands on what is next, not on the page (${after.focus || 'body'})`);
      ok(/^You: /.test(after.you), `the 1 key answers the card, and the receipt says what you chose ("${after.you}")`);
      continue;
    }
    if (!docked && !st.card) {
      const nb = await page.$('#cr-next');
      if (nb) {
        docked = true;
        await page.evaluate(() => window.scrollTo(0, 0));
        const r = await nb.boundingBox();
        ok(r && r.y >= 0 && r.y + r.height <= 844, `the next action is on the screen from the top of the page (${r && Math.round(r.y)})`);
        const tip = await page.evaluate(() => { const m = document.querySelector('.cr-meters .k-meter'); m.click(); const o = !!document.querySelector('.k-meter.is-open .k-tip'); m.click(); return o; });
        ok(tip, 'a meter opens its explanation on a tap');
        const wide = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
        ok(wide <= 0, `nothing scrolls sideways on a phone (${wide}px)`);
      }
    }
    /* The walk files its career to the board, so it turns the bookie down:
       a yes can end in a lifetime ban, and a banned career is off the board
       (check-story holds that half). */
    const c = st.cid === 'wp_bet' ? (await page.$$('.cr-choice'))[1] : await page.$('.cr-choice');
    if (c) {
      /* A card the game is waiting on is on the screen, not below the fold. */
      /* Every card, all of the first answer, not a sample: what pushed one
         off the screen was a long receipt above it, which comes and goes. */
      const r = await c.boundingBox();
      if (!(r && r.y >= 0 && r.y + r.height <= 844) && offFold.length < 3) offFold.push(`${st.card} at press ${presses} (${r && Math.round(r.y + r.height)})`);
      cardsSeen++;
      const tb = await page.evaluate(() => { const k = document.querySelector('#cr-card'); return getComputedStyle(k).position === 'fixed' && k.getBoundingClientRect().height <= innerHeight * 0.46; });
      if (!tb && trayBad.length < 3) trayBad.push(`${st.card} at press ${presses}`);
      await c.click();
    } else {
      const nx = await page.$('#cr-next');
      if (!nx) { ok(false, `press ${presses}: neither a card nor a next button`); break; }
      await nx.click();
    }
  }
  ok(junk.length === 0, `no field ever printed as undefined or NaN (${junk.join(', ') || 'none'})`);
  ok(cutFacts.length === 0, `no figure on the career's fact tiles is ever cut short (${cutFacts.join(' | ') || 'none'})`);
  ok(reloaded, 'the reload arm ran');
  ok(tall, 'the tall receipt arm ran');
  ok(trayed, 'the tray arm ran');
  ok(trayBad.length === 0, `every card on the walk is a docked tray under the cap (${trayBad.join(', ') || 'all'})`);
  ok(keyed && docked, 'the keyboard and the docked-action arms ran');
  ok(cardsSeen > 20 && offFold.length === 0, `every card's first answer is on the screen (${cardsSeen} cards; ${offFold.join(', ') || 'none off'})`);
  ok(stagesSeen.hs && (stagesSeen.col || stagesSeen.pro) && stagesSeen.nba, `the walk went from high school to the league (${Object.keys(stagesSeen).join(', ')})`);
  const fin = await page.evaluate(() => ({
    last: RTF_CAREER_UI.state().last, v: (document.querySelector('.cr-final .v') || {}).textContent || '',
    hof: RTF_CAREER_UI.state().hof.length,
  }));
  ok(fin.last && fin.v.length > 3, `it ends on a verdict ("${fin.v}")`);
  ok(fin.hof === 1, `and the career goes on the shelf (${fin.hof})`);

  /* THE CAREER BOARD. Filed once, with totals and no score, and the Hall card
     says where it sits. */
  await page.waitForFunction(() => /of \d+ careers/.test((document.querySelector('#cr-place') || {}).textContent || ''), null, { timeout: 15000 }).catch(() => {});
  const placed = await page.evaluate(() => (document.querySelector('#cr-place') || {}).textContent || '');
  ok(sent.length === 1, `the career is filed once (${sent.length})`);
  ok(sent[0] && !Object.keys(sent[0]).some((k) => /score/.test(k)), 'and it sends no score: the server works that out');
  ok(sent[0] && sent[0].p_player === 'Checker McTest' && sent[0].p_road === true && sent[0].p_seasons === fin.last.totals.seasons
    && sent[0].p_pts === fin.last.totals.pts && sent[0].p_rings === fin.last.totals.rings,
    'what it sends is the career on the Hall card');
  ok(/^4th of 4 careers/.test(placed.trim()), `the Hall card says where it sits ("${placed.trim().slice(0, 60)}")`);
  ok(/Guest/.test(placed), 'and a guest is told signing in puts a name on it');
  const toBoard = await page.$('#cr-board');
  ok(!!toBoard, 'the Hall card has a way to the board');
  if (toBoard) await boardWalk(fin);
  await page.evaluate(() => { const h = document.querySelector('#cr-home'); if (h) h.click(); });
  /* Back home the hero remembers it. */
  await page.waitForTimeout(250);
  const best = await page.evaluate(() => ({ t: (document.querySelector('#ch-best') || {}).textContent || '', hid: document.querySelector('#ch-best').hidden }));
  ok(!best.hid && /Checker McTest/.test(best.t), `the front page names your best career ("${best.t}")`);
  /* The career is a slot on the account: the key is in cloud.js's list. */
  const cl = await page.evaluate(() => window.RTF_CLOUD && window.RTF_CLOUD.MODE_KEYS['rtf.life.v1']);
  ok(cl === 'life', `the career is a slot on the shelf (${cl})`);
  /* A walk that never reached retirement has no Hall card, and a crash here
     would hide every failure above it. */
  if (fin.hof) await vaultWalk(fin); else ok(false, 'the Vault walk needs a finished career, and the walk never filed one');
  ok(boom.length === 0, `no page errors (${boom.join(' | ') || 'none'})`);
  console.log(`  ${presses} presses to retirement`);
  ok(arcSeen, 'the walk reached a career long enough to read the arc');
  await scenesWalk(b, serve);
  await continueWalk(b, serve);
  await pathsWalk(b, serve);
  await deskWalk(b, serve);
  await appWalk(b, serve);
  await ageWalk(b, serve);
  await lifeWalk(b, serve);
  await screensWalk(b, serve);
  await motionWalk(b, serve);
  await outcomeWalk(b, serve);
  await installWalk(b);
  await b.close();

  /* ── 7k. THE INSTALLED APP (batch 6) ──────────────────────────────────
     A service worker needs a secure origin, which the stood-in local.test is
     not, so this walk serves the tree from a real server on localhost. It can
     go down (offline) and it can bump one ?v= (a deploy). The manifest is
     valid and installable; the service worker registers on hoops/ only and
     controls nothing outside it; the game opens with no signal; a ?v= bump
     reaches the player on the next load; and nothing prompts to install. */
  async function installWalk(b) {
    section('7k. the installed app: the manifest, the service worker, offline, a bump, and no prompt');
    const http = await import('node:http');
    const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.css': 'text/css',
      '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.webmanifest': 'application/manifest+json' };
    const srv = { down: false, bump: null, hits: [] };
    const server = http.createServer((req, res) => {
      if (srv.down) { req.socket.destroy(); return; }
      const u = new URL(req.url, 'http://localhost');
      srv.hits.push(u.pathname + u.search);
      if (u.pathname.startsWith('/sb/')) { res.writeHead(200, { 'content-type': 'application/json' }); res.end('[]'); return; }
      let rel = decodeURIComponent(u.pathname); if (rel.endsWith('/')) rel += 'index.html';
      const f = path.join(ROOT, rel);
      if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end('no'); return; }
      let body = fs.readFileSync(f);
      if (srv.bump && rel === '/hoops/index.html') body = Buffer.from(body.toString().replace(/career-ui\.js\?v=\d+/, 'career-ui.js?v=' + srv.bump));
      if (srv.bump && rel === '/hoops/career-ui.js' && u.searchParams.get('v') === String(srv.bump)) body = Buffer.concat([body, Buffer.from('\n;window.__bump=' + srv.bump + ';\n')]);
      res.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-cache' });
      res.end(body);
    });
    await new Promise((r) => server.listen(0, 'localhost', r));
    const base = 'http://localhost:' + server.address().port;
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, reducedMotion: 'reduce', serviceWorkers: 'allow' });
    const boom = [];
    const newPage = async () => { const p = await ctx.newPage(); p.on('pageerror', (e) => boom.push(String(e).slice(0, 200)));
      await p.addInitScript((sb) => { try { localStorage.setItem('rtf.guide.v1', '1'); localStorage.setItem('rtf.scenes.v1', 'off'); } catch (e) {} window.RTF_BOARD_URL = sb; }, base + '/sb'); return p; };
    let page = await newPage();
    const ready = async () => { await page.waitForSelector('#b-career:not([disabled])', { state: 'attached', timeout: 30000 }); };
    try {
      await page.goto(base + '/hoops/', { waitUntil: 'domcontentloaded' }); await ready();
      /* the manifest */
      const man = await page.evaluate(async () => {
        const link = document.querySelector('link[rel="manifest"]'); if (!link) return { link: false };
        const r = await fetch(link.href); let m = null; try { m = await r.json(); } catch (e) {}
        if (!m) return { link: true, json: false };
        const abs = (x) => new URL(x, link.href).href, icons = m.icons || [];
        const got = await Promise.all(icons.map(async (i) => { const q = await fetch(abs(i.src)); return { sizes: i.sizes, purpose: i.purpose || 'any', ok: q.ok && /image\/png/.test(q.headers.get('content-type') || '') }; }));
        const meta = (document.querySelector('meta[name="theme-color"]') || {}).content;
        /* the icon's Continue career shortcut, resolved the way a launcher resolves it */
        const sc = (m.shortcuts || []).find((x) => /continue career/i.test(x.name || ''));
        const scut = sc ? { url: abs(sc.url), icons: await Promise.all((sc.icons || []).map(async (i) => { const q = await fetch(abs(i.src)); return q.ok && /image\/png/.test(q.headers.get('content-type') || ''); })),
          known: (sc.icons || []).every((i) => icons.some((j) => abs(j.src) === abs(i.src))) } : null;
        return { link: true, json: true, name: m.name, short: m.short_name, start: abs(m.start_url), scope: abs(m.scope), here: new URL('./', location.href).href, display: m.display,
          theme: m.theme_color, bg: m.background_color, meta, icons: got, scut };
      });
      const hex = /^#[0-9a-f]{6}$/i;
      ok(man.json && man.name && man.short && man.start === man.here && man.scope === man.here && man.display === 'standalone' && hex.test(man.theme) && hex.test(man.bg) && man.meta === man.theme,
        `the manifest is valid: a name, standalone, start and scope at hoops/, and the theme color the page wears (${man.name}, ${man.display}, ${man.theme})`);
      ok(man.icons && ['192x192', '512x512'].every((sz) => man.icons.some((i) => i.sizes === sz && i.ok && /any/.test(i.purpose))) && man.icons.some((i) => /maskable/.test(i.purpose) && i.ok),
        `and its icons are there: 192, 512 and a maskable one (${(man.icons || []).map((i) => i.sizes + (i.ok ? '' : ' missing')).join(', ')})`);
      /* the Continue career shortcut: there, inside hoops/, on ?go=career, wearing the game's own icon */
      const scu = man.scut ? new URL(man.scut.url) : null;
      ok(!!scu && scu.origin === base && scu.href.indexOf(man.scope) === 0 && scu.pathname === '/hoops/' && scu.searchParams.get('go') === 'career',
        `the manifest has a Continue career shortcut, inside hoops/, opening /hoops/?go=career (${scu ? scu.pathname + scu.search : 'none'})`);
      ok(!!man.scut && man.scut.icons.length > 0 && man.scut.icons.every(Boolean) && man.scut.known, `and it wears the game's existing icons (${man.scut ? man.scut.icons.length : 0})`);
      /* the service worker: on hoops/, and nowhere else */
      const reg = await page.evaluate(async () => { if (!navigator.serviceWorker) return null; const r = await Promise.race([navigator.serviceWorker.ready, new Promise((d) => setTimeout(() => d(null), 8000))]); return r ? { scope: r.scope, url: r.active && r.active.scriptURL } : null; });
      ok(!!reg && reg.scope === base + '/hoops/' && /\/hoops\/sw\.js$/.test(reg.url || ''), `the service worker registers on the game's page, scoped to hoops/ (${reg ? reg.scope : 'none'})`);
      await page.reload({ waitUntil: 'domcontentloaded' }); await ready(); await page.waitForTimeout(800);
      const ctl = await page.evaluate(() => !!navigator.serviceWorker && !!navigator.serviceWorker.controller);
      ok(ctl, 'and controls the game from the next load');
      const site = await ctx.newPage();
      await site.goto(base + '/index.html', { waitUntil: 'domcontentloaded' }).catch(() => {});
      const other = await site.evaluate(async () => { if (!navigator.serviceWorker) return { ctl: false, reg: null }; const r = await navigator.serviceWorker.getRegistration('/'); return { ctl: !!navigator.serviceWorker.controller, reg: r ? r.scope : null }; }).catch(() => ({ ctl: false, reg: 'error' }));
      await site.close();
      ok(!other.ctl && !other.reg, `the site's front page is not controlled by it (${other.reg || 'no registration'})`);
      /* offline: the game's own files open, nothing outside hoops/ was kept */
      const kept = await page.evaluate(async () => { const out = []; for (const k of await caches.keys()) { const c = await caches.open(k); for (const r of await c.keys()) out.push(new URL(r.url).pathname); } return out; });
      ok(kept.length > 5 && kept.every((p) => p.indexOf('/hoops/') === 0), `it keeps only the game's own files (${kept.length} kept, ${kept.filter((p) => p.indexOf('/hoops/') !== 0).slice(0, 2).join(', ') || 'none outside hoops/'})`);
      srv.down = true;
      let offline = false;
      try { await page.reload({ waitUntil: 'domcontentloaded', timeout: 15000 }); await ready(); offline = await page.evaluate(() => !!RTF_CAREER_UI && !!document.querySelector('#b-career')); } catch (e) {}
      const outside = await page.evaluate(async () => { try { await fetch('/index.html', { cache: 'no-store' }); return 'fetched'; } catch (e) { return 'failed'; } }).catch(() => 'error');
      ok(offline, 'with no signal the game still opens, from its own kept files');
      ok(outside === 'failed', `and a page outside hoops/ is not served from it (${outside})`);
      srv.down = false;
      /* a page that failed to load offline is no page to reload: start a fresh one */
      if (!offline) { await page.close().catch(() => {}); page = await newPage(); }
      /* a deploy: a ?v= bump reaches the player on the very next load */
      await page.goto(base + '/hoops/', { waitUntil: 'domcontentloaded' }); await ready(); await page.waitForTimeout(500);
      const was = await page.evaluate(() => (document.querySelector('script[src*="career-ui.js"]') || {}).src || '');
      srv.bump = 99001;
      await page.reload({ waitUntil: 'domcontentloaded' }); await ready(); await page.waitForTimeout(500);
      const now = await page.evaluate(async () => { const keys = []; for (const k of await caches.keys()) { const c = await caches.open(k); for (const r of await c.keys()) if (/career-ui\.js/.test(r.url)) keys.push(new URL(r.url).search); }
        return { bump: window.__bump || null, src: (document.querySelector('script[src*="career-ui.js"]') || {}).src || '', kept: keys }; });
      ok(now.bump === 99001 && /v=99001/.test(now.src), `a ?v= bump reaches the player on the next load, not a stale copy (${was.split('/').pop()} to ${now.src.split('/').pop()}, ran ${now.bump})`);
      ok(now.kept.length === 1 && now.kept[0] === '?v=99001', `and the old version is dropped from the store (${now.kept.join(', ')})`);
      srv.bump = null;
      /* no install prompt, ever, from the game */
      const prompt = await page.evaluate(() => { const e = new Event('beforeinstallprompt', { cancelable: true }); window.dispatchEvent(e); return { held: e.defaultPrevented, words: /\binstall\b/i.test(document.body.innerText) }; });
      ok(prompt.held && !prompt.words, `nothing prompts to install: the browser's offer is held back and the game never asks (held ${prompt.held}, words ${prompt.words})`);
      /* the shortcut, opened as the launcher opens it: with nothing saved it is the front page,
         with a career saved it is that career. The URL is the manifest's, not written here. */
      if (scu) {
        const viaShortcut = async () => {
          await page.close().catch(() => {}); page = await newPage();
          await page.goto(scu.href, { waitUntil: 'domcontentloaded' }); await ready();
          await page.waitForFunction(() => !/go=career/.test(location.search), null, { timeout: 15000 }).catch(() => {});
          await page.waitForTimeout(400);
          return page.evaluate(() => { const a = document.querySelector('.screen.active'); return { scr: a ? a.id : null, cur: !!RTF_CAREER_UI.state().cur, builder: !!document.querySelector('#cr-go') }; });
        };
        let at = await viaShortcut();
        ok(at.scr === 's-home' && !at.cur, `the shortcut with no career saved lands on the front page (${at.scr})`);
        await page.evaluate(() => document.querySelector('#b-career').click());
        await page.waitForSelector('#cr-go'); await page.click('#cr-go');
        await page.waitForFunction(() => !!RTF_CAREER_UI.state().cur, null, { timeout: 15000 }).catch(() => {});
        at = await viaShortcut();
        ok(at.scr === 's-car' && at.cur && !at.builder, `and with a career saved it opens into Career (${at.scr}, builder ${at.builder})`);
      } else ok(false, 'the shortcut is there to open');
      ok(boom.length === 0, `no page errors on the installed walk (${boom.join(' | ') || 'none'})`);
    } finally {
      await ctx.close();
      try { server.closeAllConnections(); } catch (e) {}
      await new Promise((r) => server.close(r));
    }
  }

  /* PHASE E, through the page: the Vault, the share card, a son, and an Easy
     career that is kept but never filed. */
  async function vaultWalk(fin) {
    /* The reload arm above dropped the stood-in Pro. */
    await page.evaluate(() => { window.RTF_MODES_UI.proOpen = () => true; });
    const card = await page.evaluate(() => { const c = RTF_CAREER_UI.state().hof[0]; return { story: c.story, id: c.id, ids: c.ids, found: c.found }; });
    /* THE RIVAL IN WORDS (2026-12-21): "0x All-Star, 0 rings." was the line. */
    const riv = await page.evaluate(() => { const U = RTF_CAREER_UI, p = [...document.querySelectorAll('#s-car p')].find((x) => { const k = x.querySelector('.k'); return k && k.textContent === 'Your rival'; });
      return { shown: p ? p.textContent : null, has: !!RTF_CAREER_UI.state().hof[0].rival, zero: U.rivalLine({ name: 'Dre Calloway', pts: 2116, star: 0, rings: 0 }), one: U.rivalLine({ name: 'Dre Calloway', pts: 9000, star: 3, rings: 1 }) }; });
    ok(riv.zero === 'Dre Calloway: 2,116 points. Never an All-Star. No rings.' && riv.one === 'Dre Calloway: 9,000 points. 3x All-Star. 1 ring.', `the rival line says a zero in words, in short sentences (${riv.zero} | ${riv.one})`);
    ok(!riv.has || (riv.shown && !/\b0x\b|\b0 rings?\b|, \d+x/.test(riv.shown)), `and the Hall card's own rival line reads that way (${riv.shown || 'no rival this career'})`);
    ok(Array.isArray(card.story) && card.story.length >= 3 && !card.story.some((x) => /undefined|NaN/.test(x.p) || DASH.test(x.p)), `the Hall card keeps a written story (${card.story && card.story.map((x) => x.h).join(', ')})`);
    ok(card.found && card.found.length > 0, `a first career puts its ending and its road in the Vault (${(card.found || []).length})`);
    await page.evaluate(() => RTF_CAREER_UI.open());
    await page.waitForSelector('#cr-vault2');
    const px = await page.evaluate(() => { const cv = RTF_CAREER_UI.drawCard(); const d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data; const set = {};
      for (let i = 0; i < d.length; i += 4 * 97) set[d[i] + ',' + d[i + 1] + ',' + d[i + 2]] = 1; return { w: cv.width, h: cv.height, colours: Object.keys(set).length }; });
    ok(px.w === 540 && px.h === 756 && px.colours > 20, `the share card draws (${px.w}x${px.h}, ${px.colours} colours)`);
    await page.click('#cr-vault2');
    const vs = await page.evaluate(() => ({ sum: document.querySelector('.cr-vsum').textContent, got: document.querySelectorAll('.cr-vgrid li.got').length,
      secret: [].filter.call(document.querySelectorAll('.cr-vgrid li.no'), (li) => li.textContent.indexOf('Secret') === 0).length }));
    ok(vs.got === card.found.length && new RegExp('^' + vs.got + 'of').test(vs.sum.replace(/\s+/g, '')), `the Vault counts what was found (${vs.sum.trim()})`);
    ok(vs.secret > 0, 'and a secret ending not found yet keeps its name hidden');
    await page.click('[data-vtab="careers"]');
    await page.click('[data-arc]');
    ok(!!(await page.$('.cr-story')), 'a career in the archive opens into its story');
    /* Play as his son needs a son: a career that never had one is not offered
       the button. The walk's own career gets one afterwards so the son half
       below still runs. The archive entry is matched on the id the page files
       it under (cardId: the card's id, or name:at), which a Hall card does not
       always carry, so matching on h.id alone missed it and the walk waited
       for a son button that never came. */
    /* canFather() asks two things: a son, and a father who played. A walk
       from high school can end without a single pro season (undrafted, or
       out before a game), and then there is no son to play whatever the life
       says. The claim follows the whole rule, and that walk skips the son
       half below ON PURPOSE, saying so, rather than waiting on a button the
       rule says is not there. */
    const sons = await page.evaluate(() => { const h = RTF_CAREER_UI.state().hof[0]; return { n: h.sons, btn: !!document.querySelector('[data-son]'), life: h.life, seasons: (h.totals ? h.totals.seasons : h.seasons) || 0 }; });
    ok(typeof sons.n === 'number' && sons.btn === (sons.n > 0 && sons.seasons > 0), `the son button follows the sons and the pro seasons (${sons.n} in "${sons.life}", ${sons.seasons} seasons, button ${sons.btn})`);
    if (!sons.seasons) { console.log('  (this walk\'s career never played a pro season, so it has no son to play: the son half is skipped this run)'); return; }
    if (!sons.n) {
      await page.evaluate(() => { const st = RTF_CAREER_UI.state(), h = st.hof[0], id = String(h.id || (h.name + ':' + (h.at || h.from))); h.sons = 0; (st.arc || []).forEach((a) => { if (a.id === id) a.sons = 0; }); });
      await page.click('[data-vtab="family"]'); await page.click('[data-vtab="careers"]'); await page.click('[data-arc]');
      ok(!(await page.$('[data-son]')), 'no son, no Play as his son');
      await page.evaluate(() => { const st = RTF_CAREER_UI.state(), h = st.hof[0], id = String(h.id || (h.name + ':' + (h.at || h.from))); h.sons = 1; (st.arc || []).forEach((a) => { if (a.id === id) a.sons = 1; }); });
    }
    await page.click('[data-vtab="family"]');
    const fam = await page.evaluate(() => document.querySelector('[role="tabpanel"]').textContent);
    ok(/No families yet/.test(fam), `a family needs two generations ("${fam.trim().slice(0, 40)}")`);
    await page.click('[data-vtab="careers"]');
    await page.click('[data-arc]');
    await page.click('[data-son]');
    await page.waitForSelector('.cr-son');
    await page.click('[data-bstep="story"]');
    await page.click('[data-diff="easy"]');
    await page.click('#cr-go');
    const son = await page.evaluate(() => { const L = RTF_CAREER_UI.state().cur; return { father: L.parent && L.parent.name, origin: L.origin, first: (L.amHist[0] || L.history[0] || {}).y || L.year, diff: L.opt.diff,
      say: window.RTF_CAREER.say(L, '{father}') }; });
    ok(son.father === 'Checker McTest' && son.say === 'Checker McTest' && son.origin === 'pro_son', `a son carries his father's name (${son.father}, ${son.origin})`);
    ok(son.first > fin.last.to, `and starts after his father retired (${son.first} after ${fin.last.to})`);
    await page.evaluate(() => { const C = window.RTF_CAREER, L = RTF_CAREER_UI.state().cur; let g = 0;
      while (!L.retired && g++ < 4000) { if (L.pending.length) { if (L.pending[0].id === 'after') break; C.choose(L, 0); } else C.step(L); }
      RTF_CAREER_UI.paintPress({ beats: [], result: null }); });
    for (let k = 0; k < 4; k++) { await passOut(page); const c = await page.$('.cr-choice'); if (!c) break; await c.click(); await page.waitForTimeout(150); }
    const easy = await page.evaluate(() => ({ last: !!RTF_CAREER_UI.state().last, note: !!document.querySelector('.cr-easy'), gen: (document.querySelector('.cr-gen') || {}).textContent || '' }));
    ok(easy.last && easy.note && /Generation 2/.test(easy.gen), `an Easy son ends on a Hall card that says so (${easy.gen.trim()})`);
    ok(sent.length === 1, `and an Easy career is not filed to the board (${sent.length} filed)`);
    await page.click('#cr-vault2');
    await page.click('[data-vtab="family"]');
    const tree = await page.evaluate(() => document.querySelectorAll('.cr-tree li').length);
    ok(tree === 2, `the family tree draws both generations (${tree})`);
  }

  /* ── 7c. CAREER PATHS ON THE SCREEN (the owner's brief, 2026-10-17) ───────
     The engine's step 6 had moves, real comparisons, brands and new endings
     that the page showed as one flat list and paragraphs. Each claim here is
     what a player sees: every open move is on the moves screen under its own
     group, with the reason when it cannot be taken; a move is one decision
     and its card wears it; the shades the log names are the ones revealed;
     the brands paying you are listed as they pay; the Hall card's two new
     chapters are rows; and every ending card is drawn as one. Careers are
     found by playing the engine in the page, then shown the way a press
     shows them. */
  async function pathsWalk(b, serve) {
    section('7c. career paths: the moves screen, shades of, deals, the card back and the endings');
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, reducedMotion: 'reduce' });
    const page = await ctx.newPage();
    const boom = [];
    page.on('pageerror', (e) => boom.push(String(e).slice(0, 200)));
    await page.addInitScript(() => { try { localStorage.setItem('rtf.guide.v1', '1'); localStorage.setItem('rtf.scenes.v1', 'off'); } catch (e) {} window.RTF_BOARD_URL = 'http://local.test/sb'; });
    await page.route('**/*', serve);
    await page.goto('http://local.test/hoops/', { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#b-career:not([disabled])', { state: 'attached', timeout: 30000 });
    await page.evaluate(() => document.querySelector('#b-career').click());
    await page.waitForSelector('#cr-go');
    await page.click('#cr-go');
    /* SHADES OF, on the first screen: the three names the log says, in order,
       and gone after the first press. */
    const sh = await page.evaluate(() => {
      const L = RTF_CAREER_UI.state().cur, el = document.querySelector('#cr-shades');
      const line = (L.log.find((l) => /^Scouts see shades of /.test(l.t)) || {}).t || '';
      return { names: el ? [...el.querySelectorAll('.cr-shl .nm')].map((x) => x.textContent) : [], shades: L.shades || [], line,
        top: el ? Math.round(el.getBoundingClientRect().bottom) : 0, figs: el ? el.querySelectorAll('img,canvas,.rtf-baller').length : -1 };
    });
    ok(sh.shades.length === 3 && sh.names.join('|') === sh.shades.join('|'), `a new career opens on the three shades of, the career's own (${sh.names.join(', ') || 'none shown'})`);
    ok(sh.shades.length === 3 && sh.line === 'Scouts see shades of ' + sh.shades[0] + ', ' + sh.shades[1] + ' and ' + sh.shades[2] + '.', `and they are the names the Story log says ("${sh.line}")`);
    ok(sh.figs === 0, 'the reveal draws nobody: a real player is a name there');
    ok(sh.top > 0 && sh.top <= 844 * 0.55, `the reveal sits above the tray on a phone (bottom ${sh.top})`);
    await page.evaluate(() => { const c = document.querySelector('.cr-choice') || document.querySelector('#cr-next'); c.click(); });
    ok(!(await page.$('#cr-shades')), 'the first press puts the reveal away');
    /* A career is found by playing the engine here; then it is the page's. */
    const find = (kind, extra) => page.evaluate(({ kind, extra }) => {
      const C = window.RTF_CAREER, st = RTF_CAREER_UI.state(), lg = st.cur.league;
      const P = {
        moves: (L) => !L.pending.length && L.stage === 'nba' && L.phase === 'off' && L.history.length >= 3 && C.actsOpen(L).filter((a) => a.ok).length >= 6 && (L.deals || []).length,
        deal: (L) => L.pending[0] && L.pending[0].id === 'deal' && L.pending[0].ctx.list.length >= 2,
        careerinj: (L) => L.pending[0] && L.pending[0].id === 'careerinj',
        ontop: (L) => L.pending[0] && L.pending[0].id === 'ontop',
        tenday: (L) => L.pending[0] && L.pending[0].id === 'nooffer' && L.pending[0].options.some((o) => o.act === 'tenday'),
        europe: (L) => L.pending[0] && L.pending[0].id === 'retire' && L.pending[0].options.some((o) => o.act === 'finale'),
        hall: (L) => !L.pending.length && L.history.length >= 6 && (L.deals || []).filter((x) => !x.dropped).length >= 1,
        act: (L) => !L.pending.length && C.actsOpen(L).some((a) => a.id === extra && a.ok),
      };
      for (let i = 0; i < 400; i++) {
        const L = C.newLife({ seed: (kind === 'ontop' ? 'top' : 'pw' + kind) + i, league: lg, start: 'draft', pos: C.POS[i % 5] });
        let g = 0;
        while (!L.retired && g++ < 6000) {
          if (P[kind](L)) { st.cur = L; RTF_CAREER_UI.paintPress({ beats: [], result: null }); return true; }
          if (L.pending.length) { const c = L.pending[0]; const k = c.options.findIndex((o) => /one more|keep playing|come back|ten day|overseas/i.test(o.label)); C.choose(L, k < 0 ? 0 : k); }
          else { const a = C.actsOpen(L).find((x) => x.ok && /^(podcast|speak|proam)$/.test(x.id)); if (a) C.act(L, a.id); else C.step(L); }
        }
      }
      return false;
    }, { kind, extra });
    /* YOUR MOVES. Every open move is a tile in its group's tab; a tab counts
       the moves you can make; a move you cannot make says why, in the words
       of the reason: done this season, or what it costs against the bank. */
    if (await find('moves')) {
      await page.evaluate(() => { const C = window.RTF_CAREER, L = RTF_CAREER_UI.state().cur; const a = C.actsOpen(L).find((x) => x.ok && x.group === 'life' && x.cost > 0); if (a) C.act(L, a.id); L.cash = 0.12; RTF_CAREER_UI.paintPress({ beats: [], result: null }); });
      const btn = await page.evaluate(() => { const b = document.querySelector('#cr-off'); return b ? b.textContent : ''; });
      await passOut(page); await page.click('#cr-off');
      await page.waitForSelector('#cr-sheet:not([hidden])');
      const mv = await page.evaluate(async () => {
        const C = window.RTF_CAREER, L = RTF_CAREER_UI.state().cur;
        const open = C.actsOpen(L).filter((a) => a.id !== 'coach' && a.id !== 'trade');
        const tabs = [...document.querySelectorAll('#cr-sheet [data-mgroup]')].map((t) => t.getAttribute('data-mgroup'));
        const seen = {}, bad = [], counts = [];
        for (const g of tabs) {
          document.querySelector(`#cr-sheet [data-mgroup="${g}"]`).click();
          const n = +((document.querySelector(`#cr-sheet [data-mgroup="${g}"] i`) || {}).textContent || 0);
          const want = open.filter((a) => a.group === g && a.ok).length;
          if (n !== want) counts.push(g + ' ' + n + ' of ' + want);
          for (const t of document.querySelectorAll('#cr-sheet [data-mv]')) {
            const id = t.getAttribute('data-mv'), a = open.find((x) => x.id === id);
            seen[id] = 1;
            if (!a) { bad.push(id + ' is not open'); continue; }
            if (t.getAttribute('data-g') !== a.group || g !== a.group) bad.push(id + ' under ' + g);
            const why = (t.querySelector('.cr-mvchip.why') || {}).textContent || '';
            const want2 = a.ok ? '' : a.used ? 'Done this season' : 'Costs ' + C.money(a.cost) + '.';
            if (a.ok ? why || t.classList.contains('is-off') : !t.classList.contains('is-off') || why.indexOf(want2) !== 0) bad.push(id + ': "' + why + '"');
            if (/undefined|NaN/.test(t.textContent)) bad.push(id + ' prints undefined');
          }
        }
        const missing = open.filter((a) => !seen[a.id]).map((a) => a.id);
        return { tabs, missing, bad, counts, used: open.filter((a) => a.used).length, broke: open.filter((a) => !a.ok && !a.used).length, n: open.length };
      });
      ok(mv.tabs.join(',') === 'team,court,body,brand,life', `the moves screen is the five groups (${mv.tabs.join(', ')})`);
      ok(mv.n > 5 && !mv.missing.length, `every open move is on it (${mv.n} open, missing ${mv.missing.join(', ') || 'none'})`);
      ok(!mv.bad.length, `each under its own group, and one that cannot be taken says why (${mv.bad.slice(0, 3).join(' | ') || 'all'})`);
      ok(mv.used > 0 && mv.broke > 0, `the walk saw both reasons, done this season and too dear (${mv.used} done, ${mv.broke} too dear)`);
      ok(!mv.counts.length && /Your moves/.test(btn), `each tab counts the moves you can make (${mv.counts.join(', ') || 'all right'})`);
      /* the deals the brand tab lists are the ones paying you */
      const dl = await page.evaluate(() => {
        const bt = document.querySelector('#cr-sheet [data-mgroup="brand"]'); if (bt) bt.click();
        const L = RTF_CAREER_UI.state().cur, C = window.RTF_CAREER, now = (L.deals || []).filter((x) => !x.dropped && x.until >= L.year);
        const rows = [...document.querySelectorAll('#cr-sheet .cr-deal[data-deal]')].map((r) => r.querySelector('.who b').textContent + '|' + r.querySelector('.pay b').textContent + '|' + r.querySelector('.end b').textContent);
        const want = now.map((x) => x.n + '|' + C.money(x.pay) + '|' + (x.until - 1) + '-' + String(x.until).slice(2));
        return { rows, want, marks: document.querySelectorAll('#cr-sheet .cr-deal .cr-bmark img').length };
      });
      ok(dl.want.length > 0 && dl.rows.join(',') === dl.want.join(',') && dl.marks >= dl.want.length, `the Brand tab lists every deal paying you: the brand, what it pays and its last season (${dl.rows.join(', ') || 'none'})`);
      await page.evaluate(() => { const x = document.querySelector('#cr-sheet-x'); if (x) x.click(); });
      await page.evaluate(() => { const t = document.querySelector('[data-tab="trophies"]'); if (t) t.click(); });
      const tr = await page.evaluate(() => document.querySelectorAll('.cr-tabsec .cr-deal[data-deal]').length);
      ok(tr === dl.want.length, `and so does the Trophies tab (${tr})`);
    } else ok(false, 'the moves walk found a career with moves and a deal');
    /* A MOVE IS ONE DECISION: a tap opens it, Make the move runs it, and a
       move that leaves a card hands it to the tray in the move's colour. */
    if (await find('act', 'legend')) {
      await passOut(page); await page.click('#cr-off');
      await page.evaluate(() => { const t = document.querySelector('#cr-sheet [data-mgroup="body"]'); if (t) t.click(); });
      const before = await page.evaluate(() => RTF_CAREER_UI.state().cur.pending.length);
      await page.evaluate(() => { const t = document.querySelector('#cr-sheet [data-mv="legend"]'); if (t) t.click(); });
      const dec = await page.evaluate(() => ({ h: (document.querySelector('#cr-mv-h') || {}).textContent || '', go: !!document.querySelector('#cr-sheet [data-oact="legend"]:not([disabled])'),
        then: /decision comes next/.test(document.querySelector('#cr-sheet').textContent), still: RTF_CAREER_UI.state().cur.pending.length }));
      ok(/Train with a legend/i.test(dec.h) && dec.go && dec.then && dec.still === before, `a tap opens the move as a decision and runs nothing yet ("${dec.h}")`);
      await page.evaluate(() => { const t = document.querySelector('#cr-sheet [data-oact="legend"]'); if (t) t.click(); });
      const card = await page.evaluate(() => { const c = document.querySelector('#cr-card'); return c ? { id: RTF_CAREER_UI.state().cur.pending[0].id, cls: c.className, tag: (c.querySelector('.cr-mvtag') || {}).textContent || '',
        edge: getComputedStyle(c).getPropertyValue('--cr-edge').trim(), res: (document.querySelector('.cr-result .cr-you') || {}).textContent || '', shut: document.querySelector('#cr-sheet').hidden } : null; });
      ok(card && card.id === 'legendcamp' && card.shut && /Train with a legend/i.test(card.res), `Make the move runs it, and the card it leaves is on top (${card && card.id})`);
      ok(card && /cr-mvcard/.test(card.cls) && card.tag === 'Your move · Body' && card.edge === '#3ecf8e', `and that card wears the move: its group and its colour (${card && card.tag}, ${card && card.edge})`);
    } else ok(false, 'the walk found a career that can train with a legend');
    /* THE DEAL CARD: every brand answer wears its mark. */
    if (await find('deal')) {
      const d = await page.evaluate(() => { const L = RTF_CAREER_UI.state().cur, c = L.pending[0];
        return { n: c.ctx.list.length, marks: [...document.querySelectorAll('#cr-card .cr-choice')].map((b) => b.querySelectorAll('.cr-bmark img').length), cls: document.querySelector('#cr-card').className }; });
      ok(/cr-dealcard/.test(d.cls) && d.marks.slice(0, d.n).every((m) => m === 1) && d.marks.slice(d.n).every((m) => m === 0), `on the deal card each brand wears its mark and turning them down wears none (${d.marks.join(',')})`);
    } else ok(false, 'the walk found a deal card');
    /* THE ENDINGS. Each is drawn as an ending, the answer that ends the
       career is marked, and the ending is no taller than the tray allows. */
    const ENDS = { careerinj: 'end-inj', ontop: 'end-top', tenday: 'end-wait', europe: 'end-ret' };
    for (const k of Object.keys(ENDS)) {
      if (!(await find(k))) { ok(false, `the walk found a ${k} card`); continue; }
      const e = await page.evaluate(() => { const c = document.querySelector('#cr-card'), L = RTF_CAREER_UI.state().cur, card = L.pending[0];
        const opts = [...c.querySelectorAll('.cr-choice')];
        return { cls: c.className, eye: (c.querySelector('.cr-eye') || {}).textContent || '', h: c.getBoundingClientRect().height,
          last: opts.map((b, i) => b.classList.contains('cr-last') ? i : -1).filter((i) => i >= 0),
          ends: card.options.map((o, i) => o.act === 'retire' || /^Retire$/.test(o.label) || /on top/i.test(o.label) ? i : -1).filter((i) => i >= 0),
          tags: opts.map((b) => (b.querySelector('.cr-etag') || {}).textContent || ''), acts: card.options.map((o) => o.act || '') }; });
      ok(e.cls.indexOf(ENDS[k]) >= 0 && e.cls.indexOf('cr-end') >= 0 && e.eye.length > 4, `the ${k} card is drawn as an ending ("${e.eye}")`);
      ok(e.last.length === 1 && e.last.join() === e.ends.join(), `on the ${k} card the answer that ends it is the one marked (${e.last.join()} of ${e.ends.join()})`);
      if (k === 'tenday') ok(e.tags[e.acts.indexOf('tenday')] === 'One more call', `the ten day wait is its own kind of answer ("${e.tags[e.acts.indexOf('tenday')]}")`);
      if (k === 'europe') ok(e.tags[e.acts.indexOf('finale')] === 'One last year', `one last year in Europe is its own kind of answer ("${e.tags[e.acts.indexOf('finale')]}")`);
      ok(e.h <= 844 * 0.46, `the ${k} card fits the tray (${Math.round(e.h)}px)`);
    }
    const sc = await page.evaluate(() => ['careerinj', 'ontop'].filter((id) => window.RTF_SCENES.PRESENTABLE.indexOf(id) < 0));
    ok(!sc.length, `the injury that ends it and the walk away are told in a scene first (${sc.join(', ') || 'both'})`);
    /* THE BACK OF THE CARD: the two chapters are rows, the same names the
       chapters say, and the story does not tell them twice. */
    if (await find('hall')) {
      await passOut(page); if (await page.$('#cr-t-me')) await page.click('#cr-t-me');
      await page.click('#cr-quit'); await page.click('#cr-retire-yes');
      for (let k = 0; k < 8 && !(await page.evaluate(() => !!RTF_CAREER_UI.state().last)); k++) { await page.evaluate(() => { const c = document.querySelector('.cr-choice'); if (c) c.click(); }); await page.waitForTimeout(100); }
      const h = await page.evaluate(() => { const card = RTF_CAREER_UI.state().last, el = document.querySelector('.cr-cback');
        const ch = (n) => ((card.story || []).find((x) => x.h === n) || {}).p || '';
        return { comps: el ? [...el.querySelectorAll('.cr-cbcomps .nm')].map((x) => x.textContent) : [], brands: el ? [...el.querySelectorAll('.cr-cbbrands .who b')].map((x) => x.textContent) : [],
          cc: card.comps || [], bb: (card.brands || []).map((x) => x.n), like: ch('Who you were like'), sold: ch('Your face sold'),
          twice: [...document.querySelectorAll('.cr-story .cr-sub')].filter((x) => /Who you were like|Your face sold/.test(x.textContent)).length,
          junk: el ? /undefined|NaN/.test(el.textContent) : true }; });
      ok(h.comps.length === 3 && h.comps.join('|') === h.cc.join('|') && h.comps.every((n) => h.like.indexOf(n) >= 0), `the card back lists who you were like, the chapter's names in order (${h.comps.join(', ')})`);
      ok(h.brands.length > 0 && h.brands.join('|') === h.bb.join('|') && h.brands.every((n) => h.sold.indexOf(n) >= 0), `and every brand your face sold (${h.brands.join(', ')})`);
      ok(h.twice === 0 && !h.junk, 'the story does not tell those two chapters twice, and the card back prints nothing empty');
    } else ok(false, 'the walk found a career with a deal to retire');
    ok(boom.length === 0, `no page errors on the paths walk (${boom.join(' | ') || 'none'})`);
    await ctx.close();
  }

  /* THE DESKTOP LAYOUT. Career was a phone column stranded on a wide
     screen: the builder one long form across 1,000px, the Hall card a strip
     of art in the middle of a wide frame, the shades reveal pushing the card
     down across both columns. On a desktop the builder, the life view and
     the Hall card are two columns side by side, nothing scrolls sideways and
     nothing is cut, and a held column taller than the window still shows its
     foot. The Hall card's set is drawn at the card's own shape, whole pixels
     a cell, on a desktop and on a phone. */
  /* ── 7e. THE APP SHELL AND THE SHEETS (the owner's call, 2026-11-10) ─────
     Career is an app: one app bar that is the player, five tabs (a bar at the
     foot of a phone, a rail down a desktop), the tray and the next button on
     the tabs, a bar when a card waits on another tab, Retire on Player, the
     site's own bar gone while Career is up. And every sheet closes on Escape,
     opened by a tap or a click, even after a tap on its own words: Your moves
     never did, because it drew its tiles after it opened and focus stayed
     outside it. Asked at 390x844 and 360x640 by touch and 1440x900 by mouse. */
  async function appWalk(b, serve) {
    section('7e. the app shell: one bar, five tabs, the tray on the tabs, and sheets that close');
    for (const [w, h, touch] of [[390, 844, true], [360, 640, true], [1440, 900, false]]) {
      const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, reducedMotion: 'reduce', hasTouch: touch });
      const page = await ctx.newPage();
      const boom = [];
      page.on('pageerror', (e) => boom.push(String(e).slice(0, 200)));
      await page.addInitScript(() => { try { localStorage.setItem('rtf.guide.v1', '1'); localStorage.setItem('rtf.scenes.v1', 'off'); } catch (e) {} window.RTF_BOARD_URL = 'http://local.test/sb'; });
      await page.route('**/*', serve);
      /* a page before the game, so a back that leaves Career has somewhere to go */
      await page.goto('http://local.test/hoops/how-to-play.html', { waitUntil: 'domcontentloaded' });
      await page.goto('http://local.test/hoops/', { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('#b-career:not([disabled])', { state: 'attached', timeout: 30000 });
      await page.evaluate(() => document.querySelector('#b-career').click());
      await page.waitForSelector('#cr-go');
      /* ONE IDENTITY (batch 5): the app bar and the player card say the
         same name, number, position, club and overall as the one source,
         and every face on the screen is drawn from it (data-ident). */
      const idOn = () => page.evaluate(() => {
        /* a page with no identity source answers a null one, which fails below rather than throwing */
        const id = RTF_CAREER_UI.ident ? RTF_CAREER_UI.ident() : { key: 'none', name: null, numText: null, pos: null, club: null, ovr: null }, q = (s) => document.querySelector(s), t = (s) => (q(s) || {}).textContent || '';
        const faces = [...document.querySelectorAll('#cr-shell [data-ident], #s-car [data-ident]')].filter((e) => e.getBoundingClientRect().width > 0).map((e) => e.getAttribute('data-ident'));
        const tags = [...document.querySelectorAll('#s-car .cr-id .k-strip .k-tag')].map((e) => e.textContent);
        return { id, faces, bar: { name: t('.k-who b'), sub: t('.k-who span'), ovr: t('#cr-ab-ovr') },
          card: { name: t('.cr-id .k-hero'), club: t('.cr-id .k-id .k-tag'), ovr: t('#cr-ovr'), num: tags.some((x) => x.indexOf(id.numText) === 0), pos: tags.some((x) => x.indexOf(id.pos + ' · ') === 0) } };
      });
      /* THE TYPE FLOOR (batch 4): no visible text in Career under 10px, in the
         screens, the shell, the sheets, the tray and toasts. Read off the
         computed size of every visible text node, not the source. */
      const tiny = () => page.evaluate(() => {
        const out = [];
        for (const sc of ['#s-car', '#cr-shell', '#cr-sheet', '#rtf-locker', '.k-toasts']) {
          const root = document.querySelector(sc); if (!root) continue;
          const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let n;
          while ((n = w.nextNode())) {
            if (!n.textContent.trim()) continue;
            const p = n.parentElement, r = p.getBoundingClientRect(), cs = getComputedStyle(p);
            if (!r.width || !r.height || cs.visibility === 'hidden' || p.closest('[hidden]') || (!p.offsetParent && cs.position !== 'fixed')) continue;
            const f = parseFloat(cs.fontSize);
            if (f < 9.95 && out.length < 4) out.push((p.className || p.tagName).toString().split(' ').pop() + ' ' + f + 'px "' + n.textContent.trim().slice(0, 14) + '"');
          }
        }
        return out;
      });
      const floor = [];
      for (const stp of ['player', 'look', 'story', 'start']) { await page.click(`[data-bstep="${stp}"]`); await page.waitForTimeout(120); floor.push(...(await tiny()).map((x) => 'builder ' + x)); }
      /* THE BUILDER'S FIRST STEP FITS (2026-12-21). On a phone the name was 122px
         beside the number and New and a generated name did not fit in it, the two
         size sliders were 30 to 45px of track, and the start button took two lines
         beside the next step. */
      await page.click('[data-bstep="player"]'); await page.waitForTimeout(150);
      const fit = await page.evaluate(() => { const nm = document.querySelector('#cr-name'), go = document.querySelector('#cr-go'), rg = document.createRange(); rg.selectNodeContents(go);
        return { nameW: Math.round(nm.getBoundingClientRect().width), nameH: Math.round(nm.getBoundingClientRect().height), nameFits: nm.scrollWidth <= nm.clientWidth + 1, name: nm.value,
          ranges: [...document.querySelectorAll('.cr-range')].map((e) => Math.round(e.getBoundingClientRect().width)), goLines: rg.getClientRects().length, goCut: go.scrollWidth > go.clientWidth + 1, go: go.textContent }; });
      ok(fit.nameFits && fit.nameH >= 44, `${w}x${h}: the builder's name field shows the whole name and is a 44px target ("${fit.name}" in ${fit.nameW}px, ${fit.nameH}px tall)`);
      ok(fit.ranges.length === 2 && fit.ranges.every((x) => x >= 120), `${w}x${h}: the height and weight sliders each have at least 120px of track (${fit.ranges.join(', ')})`);
      ok(fit.goLines === 1 && !fit.goCut, `${w}x${h}: "${fit.go}" is one line, none of it cut (${fit.goLines} lines)`);
      await page.click('#cr-go');
      const press = async (sel) => { await passOut(page); return touch ? page.tap(sel, { timeout: 4000 }) : page.click(sel, { timeout: 4000 }); };
      const tryPress = async (sel) => { try { await press(sel); return true; } catch (e) { return false; } };
      const find = (kind) => page.evaluate((kind) => {
        const C = window.RTF_CAREER, st = RTF_CAREER_UI.state(), lg = st.cur.league;
        const P = {
          mid: (L) => L.team && L.stage === 'nba' && L.history.length >= 2 && L.season && L.season.g > 20 && !L.pending.length && C.actsOpen(L).some((a) => a.ok),
          card: (L) => L.team && L.stage === 'nba' && L.history.length >= 2 && L.pending.length && L.pending[0].options.length >= 2 && !/^(retire|nooffer|careerinj|ontop)$/.test(L.pending[0].id),
        };
        for (let i = 0; i < 200; i++) {
          const L = C.newLife({ seed: 'app' + kind + i, league: lg, start: 'draft', pos: C.POS[i % 5] });
          let g = 0;
          while (!L.retired && g++ < 6000) {
            if (P[kind](L)) { st.cur = L; RTF_CAREER_UI.paintPress({ beats: [], result: null }); window.scrollTo(0, 0); return true; }
            if (L.pending.length) { const c = L.pending[0]; const k = c.options.findIndex((o) => /one more|keep playing|come back|ten day|overseas/i.test(o.label)); C.choose(L, k < 0 ? 0 : k); }
            else C.step(L);
          }
        }
        return false;
      }, kind);
      const vis = (sel) => page.evaluate((sel) => { const e = document.querySelector(sel); if (!e) return false; const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden'; }, sel);
      const tag = `${w}x${h}`;
      if (!(await find('mid'))) { ok(false, `${tag}: found a career mid season`); await ctx.close(); continue; }
      await page.waitForTimeout(300);
      /* the site's own bar and footer are gone, the app bar is the player */
      const bar = await page.evaluate(() => {
        const L = RTF_CAREER_UI.state().cur, C = window.RTF_CAREER, ab = document.querySelector('.k-abar');
        const seen = (e) => !!e && e.getBoundingClientRect().height > 0;
        if (!ab) return { site: seen(document.querySelector('.appbar')), foot: seen(document.querySelector('footer.legal')), ab: false };
        const r = ab.getBoundingClientRect(), sub = (ab.querySelector('.k-who span') || {}).textContent || '';
        const club = (document.querySelector('.cr-id .k-id .k-tag') || {}).textContent || '';
        return { site: seen(document.querySelector('.appbar')), foot: seen(document.querySelector('footer.legal')), ab: seen(ab), top: Math.round(r.top), fixed: getComputedStyle(ab).position === 'fixed',
          name: (ab.querySelector('.k-who b') || {}).textContent === L.name, sub, club, want: L.pos + ' · #' + L.num + ' · ' + club,
          ovr: (document.querySelector('#cr-ab-ovr') || {}).textContent, card: (document.querySelector('#cr-ovr') || {}).textContent, eng: String(C.show(C.ovrOf(L))),
          face: !!ab.querySelector('#cr-lookbtn .rtf-baller'), count: document.querySelectorAll('.k-abar').length };
      });
      ok(!bar.site && !bar.foot, `${tag}: the site's top bar and footer are gone while Career is up (bar ${bar.site}, footer ${bar.foot})`);
      ok(bar.ab && bar.count === 1 && bar.top === 0 && bar.fixed && bar.face, `${tag}: one app bar, fixed at the top, wearing the player's face (${bar.ab ? bar.top : 'none'})`);
      ok(bar.ab && bar.name && bar.sub === bar.want && bar.club.length > 1, `${tag}: it names him the way his card does ("${bar.sub || ''}")`);
      ok(bar.ab && bar.ovr === bar.eng && bar.card === bar.eng, `${tag}: and its overall is the engine's and the card's (${bar.ovr}, ${bar.card}, ${bar.eng})`);
      /* five tabs, big enough, where the thumb or the eye is */
      const tabs = await page.evaluate(() => {
        const t = [...document.querySelectorAll('.k-tabbar [data-ctab]')], H = innerHeight, W = innerWidth;
        return t.map((b) => { const r = b.getBoundingClientRect(); const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return { id: b.getAttribute('data-ctab'), label: (b.querySelector('span') || {}).textContent, w: r.width, h: r.height, l: Math.round(r.left), t: Math.round(r.top), b: Math.round(r.bottom), mine: !!hit && b.contains(hit), H, W }; });
      });
      ok(tabs.map((x) => x.label).join(',') === 'Now,Moves,Team,Player,Legacy', `${tag}: five tabs, Now, Moves, Team, Player, Legacy (${tabs.map((x) => x.label).join(', ') || 'none'})`);
      ok(tabs.length === 5 && tabs.every((x) => x.w >= 44 && x.h >= 44 && x.mine), `${tag}: every tab is at least 44 by 44 and nothing covers it`);
      if (w < 920) ok(tabs.length === 5 && tabs.every((x) => x.b === x.H && x.t === tabs[0].t), `${tag}: on a phone they are one bar at the foot of the screen`);
      else ok(tabs.length === 5 && tabs.every((x, i) => x.l === 0 && (!i || x.t >= tabs[i - 1].b)), `${tag}: on a desktop they are a rail down the left`);
      /* each tab shows its own part of the career */
      const show = async (t) => { const okp = await tryPress('#cr-t-' + t); await page.waitForTimeout(250); return okp && (await page.evaluate((t) => { const b = document.querySelector('#cr-t-' + t); return !!b && b.getAttribute('aria-current') === 'page'; }, t)); };
      const side = () => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      const quitNow = await vis('#cr-quit');
      ok(!quitNow && (await vis('#cr-stage')) && (await vis('#cr-next')), `${tag}: Now holds the stage and the next button, and not Retire now`);
      const mv = (await show('moves')) && await page.evaluate(() => {
        const sh = document.querySelector('#cr-sheet'), g = document.querySelector('#cr-sheet [data-mgroup]'), t = document.querySelector('#cr-t-moves').getBoundingClientRect();
        const hit = document.elementFromPoint(t.left + t.width / 2, t.top + t.height / 2);
        return !sh.hidden && !!g && g.getBoundingClientRect().height > 0 && !!hit && !!hit.closest('#cr-t-moves');
      });
      ok(mv, `${tag}: Moves is your moves, a screen between the bars with the tabs still there`);
      const tm = (await show('team')) && (await vis('[data-tab="people"]')) && !(await vis('#cr-stage')) && (await page.evaluate(() => document.querySelector('#cr-sheet').hidden));
      ok(tm, `${tag}: Team holds the roster, People and the league, and Moves has closed`);
      const pl = (await show('me')) && (await vis('.cr-id')) && (await vis('#cr-quit')) && (await page.evaluate(() => { const f = document.querySelector('.cr-rtfold'); return !!f && f.open; }));
      ok(pl, `${tag}: Player holds the card, the ratings open, and Retire now`);
      if (pl) {
        await press('#cr-quit');
        const rt = await page.evaluate(() => !document.querySelector('#cr-sheet').hidden && !!document.querySelector('#cr-retire-yes'));
        ok(rt, `${tag}: Retire now still asks first`);
        await page.evaluate(() => { const x = document.querySelector('#cr-sheet-x'); if (x) x.click(); });
      }
      const lg = (await show('legacy')) && (await vis('[data-tab="seasons"]')) && !(await vis('[data-tab="people"]'));
      ok(lg, `${tag}: Legacy holds the seasons, the trophies and the legacy`);
      ok((await side()) <= 0, `${tag}: no tab scrolls sideways (${await side()}px)`);
      await show('now');
      /* THE SHEETS CLOSE ON ESCAPE. Opened as a player opens them, then a tap
         on the sheet's own words, then Escape. */
      const sheets = [
        ['Your moves', async () => (await tryPress('#cr-off')), '#cr-sheet'],
        ['Your look', async () => (await tryPress('#cr-lookbtn')), '#cr-sheet'],
        ['Retire now', async () => { if (await page.$('#cr-t-me')) await tryPress('#cr-t-me'); return tryPress('#cr-quit'); }, '#cr-sheet'],
        ['the Locker', async () => { if (await page.$('#cr-t-me')) { await tryPress('#cr-t-me'); return tryPress('[data-prow="locker"]'); } return tryPress('#ab-coins'); }, '#rtf-locker'],
      ];
      for (const [name, opener, scrim] of sheets) {
        await show('now').catch(() => {});
        await page.evaluate(() => window.scrollTo(0, 0));
        const opened = (await opener()) && (await page.waitForSelector(scrim + ':not([hidden])', { timeout: 3000 }).then(() => true).catch(() => false));
        if (!opened) { ok(false, `${tag}: ${name} opens by ${touch ? 'tap' : 'click'}`); continue; }
        await page.waitForTimeout(250);
        const words = await page.evaluate((scrim) => { const s = document.querySelector(scrim), h = s && s.querySelector('h3, .lk-sub, p'); if (!h) return null; const r = h.getBoundingClientRect(); return { x: r.left + Math.min(20, r.width / 2), y: r.top + r.height / 2 }; }, scrim);
        if (words) { if (touch) await page.touchscreen.tap(words.x, words.y); else await page.mouse.click(words.x, words.y); }
        await page.keyboard.press('Escape');
        await page.waitForTimeout(250);
        const shut = await page.evaluate((scrim) => document.querySelector(scrim).hidden, scrim);
        ok(shut, `${tag}: ${name}, opened by ${touch ? 'a tap' : 'a click'}, closes on Escape after a tap on its words`);
        if (!shut) await page.evaluate((scrim) => { const s = document.querySelector(scrim); const x = s.querySelector('#cr-sheet-x, .lk-x'); if (x) x.click(); s.hidden = true; }, scrim);
      }
      /* the roster from a card, stood in, the way 7 asks it */
      await show('now').catch(() => {});
      const ros = await page.evaluate(() => {
        const L = RTF_CAREER_UI.state().cur;
        L.pending.unshift({ id: 'rostest', kind: 'fa', key: 'rostest', eyebrow: 'Free agency', scene: "Agent's office", title: 'Two offers. Where do you sign?',
          options: [{ label: 'Sign with the Rockets', hint: '4 years, $34M a year', club: 'HOU' }, { label: 'Sign with the Jazz', hint: '4 years, $32M a year', club: 'UTA' }] });
        RTF_CAREER_UI.paintPress({ beats: [], result: null });
        return !!document.querySelector('#cr-card [data-ros="1"]');
      });
      if (ros) {
        await tryPress('#cr-card [data-ros="1"]');
        const op = await page.waitForSelector('#cr-sheet:not([hidden])', { timeout: 3000 }).then(() => true).catch(() => false);
        await page.keyboard.press('Escape'); await page.waitForTimeout(250);
        ok(op && (await page.evaluate(() => document.querySelector('#cr-sheet').hidden)), `${tag}: a club's roster from a card closes on Escape`);
        await page.evaluate(() => { const L = RTF_CAREER_UI.state().cur; if (L.pending[0] && L.pending[0].id === 'rostest') L.pending.shift(); RTF_CAREER_UI.paintPress({ beats: [], result: null }); });
      } else ok(false, `${tag}: a stood-in offer carries a Roster button`);
      /* A CARD WAITING WHILE YOU READ ANOTHER TAB */
      if (await find('card')) {
        await page.waitForTimeout(250);
        const onNow = await page.evaluate(() => {
          const c = document.querySelector('#cr-card'), t = document.querySelector('.k-tabbar'), o = document.querySelector('#cr-card .cr-choice');
          if (!c || !t) return null;
          const r = c.getBoundingClientRect(), q = t.getBoundingClientRect(), a = o.getBoundingClientRect(), ab = document.querySelector('.k-actx').getBoundingClientRect();
          return { fixed: getComputedStyle(c).position === 'fixed', bottom: Math.round(r.bottom), tabTop: Math.round(q.top), rail: q.width < innerWidth / 2, first: a.top >= ab.bottom - 1 && a.bottom <= (q.width < innerWidth / 2 ? innerHeight : q.top) + 0.5 };
        });
        if (w < 720) ok(onNow && onNow.fixed && onNow.bottom === onNow.tabTop, `${tag}: the tray stands on the tab bar (${onNow && onNow.bottom} on ${onNow && onNow.tabTop})`);
        else ok(onNow && !onNow.fixed, `${tag}: on a desktop the card is in the column`);
        ok(onNow && onNow.first, `${tag}: its first answer is on screen, between the bars`);
        const away = (await show('team')) && await page.evaluate(() => {
          const L = RTF_CAREER_UI.state().cur, wb = document.querySelector('#cr-wait'), dot = document.querySelector('#cr-t-now .k-dot');
          const c = document.querySelector('#cr-card');
          return { bar: !!wb && !wb.hidden && wb.getBoundingClientRect().height > 0 && wb.textContent.indexOf(L.pending[0].title) >= 0, dot: !!dot, tray: !!c && c.getBoundingClientRect().height > 0 };
        });
        ok(away && away.bar && away.dot && !away.tray, `${tag}: on Team a bar says a decision is waiting and names it, Now wears a dot, and the tray steps aside`);
        const back = (await tryPress('#cr-wait-go')) && (await page.waitForTimeout(250), true) && await page.evaluate(() => {
          const n = document.querySelector('#cr-t-now'), o = document.querySelector('#cr-card .cr-choice'), r = o && o.getBoundingClientRect();
          return !!n && n.getAttribute('aria-current') === 'page' && !!r && r.top >= 0 && r.bottom <= innerHeight && document.querySelector('#cr-wait').hidden;
        });
        ok(back, `${tag}: Answer goes back to Now and the card`);
      } else ok(false, `${tag}: found a career with a card waiting`);
      /* THE NEXT THING IS ALWAYS ON SCREEN, between the bars, press after press */
      if (await find('mid')) {
        const off = [];
        let n = 0;
        for (let i = 0; i < 40; i++) {
          const tk = await page.$('#tkov:not([hidden]) #tk-go');
          if (tk) { await tk.click(); await page.waitForTimeout(120); continue; }
          if (await passYear(page)) { await page.waitForTimeout(120); continue; }
          const sel = (await page.$('.cr-choice')) ? '.cr-choice' : (await page.$('#cr-next')) ? '#cr-next' : null;
          if (!sel || !(await page.evaluate(() => !!RTF_CAREER_UI.state().cur))) break;
          await page.waitForFunction((sel) => { const e = document.querySelector(sel); return e && !e.disabled; }, sel, { timeout: 3000 }).catch(() => {});
          if (!(await tryPress(sel))) { off.push('press ' + i + ' failed'); break; }
          n++;
          await page.waitForTimeout(450);
          const at = await page.evaluate(() => {
            const e = document.querySelector('.cr-choice') || document.querySelector('#cr-next'); if (!e) return null;
            const r = e.getBoundingClientRect(), ab = document.querySelector('.k-actx'), tb = document.querySelector('.k-tabbar');
            const top = ab ? ab.getBoundingClientRect().bottom : 0, q = tb ? tb.getBoundingClientRect() : null, foot = q && q.width >= innerWidth - 1 ? q.top : innerHeight;
            return { ok: r.top >= top - 1 && r.bottom <= foot + 0.5, y: Math.round(r.top), b: Math.round(r.bottom), top: Math.round(top), foot: Math.round(foot) };
          });
          if (at && !at.ok && off.length < 3) off.push(`press ${i}: ${at.y}-${at.b} outside ${at.top}-${at.foot}`);
        }
        ok(n >= 20 && !off.length, `${tag}: after each of ${n} presses the next answer or button is on screen between the bars (${off.join('; ') || 'all'})`);
      } else ok(false, `${tag}: found a second career mid season`);
      if (await find('mid')) {
        await page.waitForTimeout(300);
        for (const t of ['now', 'team', 'legacy', 'me']) {
          await show(t);
          const subs = await page.$$eval('#s-car .cr-tabs [data-tab]', (a) => a.filter((x) => x.offsetParent).map((x) => x.getAttribute('data-tab')));
          if (!subs.length) floor.push(...(await tiny()).map((x) => t + ' ' + x));
          for (const sb of subs) { await tryPress(`[data-tab="${sb}"]`); await page.waitForTimeout(120); floor.push(...(await tiny()).map((x) => t + '/' + sb + ' ' + x)); }
        }
        if (await show('moves')) for (const g of ['team', 'court', 'body', 'brand', 'life']) { await tryPress(`#cr-sheet [data-mgroup="${g}"]`); await page.waitForTimeout(100); floor.push(...(await tiny()).map((x) => 'moves ' + x)); }
        await show('now');
        if (await tryPress('#cr-lookbtn')) { await page.waitForTimeout(300); for (const lt of ['body', 'street', 'court', 'shop']) { await tryPress(`[data-ltab="${lt}"]`); await page.waitForTimeout(300); floor.push(...(await tiny()).map((x) => 'look ' + x)); } await page.keyboard.press('Escape'); await page.waitForTimeout(200); }
        await show('me'); if (await tryPress('[data-prow="locker"]')) { await page.waitForTimeout(400); floor.push(...(await tiny()).map((x) => 'locker ' + x)); await page.keyboard.press('Escape'); await page.waitForTimeout(200); }
        await show('now');
        await page.evaluate(() => { const C = window.RTF_CAREER, L = RTF_CAREER_UI.state().cur; let g = 0; while (g++ < 3000 && !L.pending.length) C.step(L);
          RTF_CAREER_UI.paintPress({ beats: [{ text: 'A beat.', tone: 'good' }], result: { label: 'A', text: 'An answer.', tone: 'good', diff: [{ k: 'r0', label: 'Shooting', d: 2 }, { k: 'cash', label: 'Cash', d: 0.4, money: true }] } }); });
        await page.waitForTimeout(250); floor.push(...(await tiny()).map((x) => 'tray ' + x));
        ok(floor.length === 0, `${tag}: no visible text in Career is under 10px, builder, tabs, moves, look, locker and tray (${floor.slice(0, 4).join('; ') || 'none'})`);
      } else ok(false, `${tag}: found a career for the type floor`);
      if (await find('mid')) {
        await page.waitForTimeout(250);
        let bad = [];
        for (const t of ['now', 'me']) {
          await show(t);
          const r = await idOn(), id = r.id;
          if (!r.faces.length || r.faces.some((k) => k !== id.key)) bad.push(t + ' faces ' + [...new Set(r.faces)].join('/') + ' want ' + id.key);
          if (r.bar.name !== id.name || r.bar.sub !== id.pos + ' · ' + id.numText + ' · ' + id.club || r.bar.ovr !== id.ovr) bad.push(t + ' app bar ' + r.bar.name + ' | ' + r.bar.sub + ' | ' + r.bar.ovr);
          if (t === 'me' && (r.card.name !== id.name || r.card.club !== id.club || r.card.ovr !== id.ovr || !r.card.num || !r.card.pos)) bad.push('card ' + JSON.stringify(r.card));
        }
        ok(bad.length === 0, `${tag}: his face, name, number, position, club and overall read the same in the app bar and on the player card, from one source (${bad.slice(0, 2).join('; ') || 'all one'})`);
        await show('now');
      } else ok(false, `${tag}: found a career for the identity walk`);
      /* ADD TO HOME SCREEN (batch 6): a quiet row on Player that does
         nothing until it is tapped. A held browser offer is handed over on
         the tap; without one, the tap opens a short how-to. Nothing shows,
         opens or prompts without a tap, on any tab. */
      if (await find('mid')) {
        await page.waitForTimeout(250);
        /* stand in the browser's offer, with a prompt that counts its calls */
        await page.evaluate(() => { window.__prompted = 0; const e = new Event('beforeinstallprompt', { cancelable: true }); e.prompt = () => { window.__prompted++; return Promise.resolve(); }; window.dispatchEvent(e); window.__held = e.defaultPrevented; });
        const quiet = [];
        for (const t of ['now', 'team', 'legacy', 'me']) {
          await show(t); await page.waitForTimeout(150);
          const q = await page.evaluate(() => ({ p: window.__prompted, sheet: !document.querySelector('#cr-sheet').hidden && !document.querySelector('#cr-sheet').classList.contains('cr-flat'),
            row: [...document.querySelectorAll('[data-prow="install"]')].filter((e) => e.getBoundingClientRect().height > 0).length }));
          if (q.p || q.sheet || (t !== 'me' && q.row)) quiet.push(t + JSON.stringify(q));
        }
        const row = await page.evaluate(() => { const r = document.querySelector('[data-prow="install"]'); if (!r) return null; const b = r.getBoundingClientRect(); return { text: r.textContent, h: Math.round(b.height), w: Math.round(b.width) }; });
        ok(await page.evaluate(() => window.__held) && quiet.length === 0 && !!row && /Add to home screen/.test(row.text) && row.h >= 44,
          `${tag}: the Add to home screen row is on Player only, and nothing prompts or opens before a tap (${quiet.join('; ') || 'quiet'}; row ${row ? row.h + 'px' : 'missing'})`);
        await tryPress('[data-prow="install"]'); await page.waitForTimeout(250);
        const one = await page.evaluate(() => ({ p: window.__prompted, sheet: !document.querySelector('#cr-sheet').hidden }));
        ok(one.p === 1 && !one.sheet, `${tag}: a tap hands over the browser's held offer, once (${one.p} prompts, sheet ${one.sheet})`);
        await tryPress('[data-prow="install"]'); await page.waitForTimeout(300);
        const how = await page.evaluate(() => { const sh = document.querySelector('#cr-sheet'); return { p: window.__prompted, open: !sh.hidden, text: sh.textContent }; });
        await page.keyboard.press('Escape'); await page.waitForTimeout(200);
        const shut = await page.evaluate(() => document.querySelector('#cr-sheet').hidden);
        ok(how.p === 1 && how.open && /browser menu/.test(how.text) && /Add to Home screen/.test(how.text) && shut, `${tag}: with the offer spent, a tap opens the how-to, and it closes (${how.open ? 'opened' : 'did not open'}, ${shut ? 'closed' : 'still up'})`);
        if (w === 390) {
          const ictx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, reducedMotion: 'reduce', hasTouch: true, isMobile: true,
            userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1' });
          const ip = await ictx.newPage();
          await ip.addInitScript(() => { try { localStorage.setItem('rtf.guide.v1', '1'); localStorage.setItem('rtf.scenes.v1', 'off'); } catch (e) {} window.RTF_BOARD_URL = 'http://local.test/sb'; });
          await ip.route('**/*', serve);
          await ip.goto('http://local.test/hoops/', { waitUntil: 'domcontentloaded' });
          await ip.waitForSelector('#b-career:not([disabled])', { state: 'attached', timeout: 30000 });
          await ip.evaluate(() => document.querySelector('#b-career').click()); await ip.waitForSelector('#cr-go'); await ip.click('#cr-go'); await ip.waitForTimeout(400);
          await ip.tap('#cr-t-me').catch(() => {}); await ip.waitForTimeout(250);
          const pre = await ip.evaluate(() => !document.querySelector('#cr-sheet').hidden);
          await ip.tap('[data-prow="install"]').catch(() => {}); await ip.waitForTimeout(300);
          const ih = await ip.evaluate(() => { const sh = document.querySelector('#cr-sheet'); return { open: !sh.hidden, text: sh.textContent }; });
          ok(!pre && ih.open && /Tap Share/.test(ih.text) && /Add to Home Screen/.test(ih.text), `${tag}: on an iPhone the tap opens the Share how-to, and nothing before it (${ih.open ? 'opened' : 'did not open'})`);
          await ictx.close();
        }
        await show('now');
      } else ok(false, `${tag}: found a career for the home screen row`);
      /* NO FULL REPAINT, AND MOTION THAT ASKS FIRST (batch 3). A tab switch
         redraws nothing that did not change: his face in the app bar, the tab
         bar, the player card and the meters are the same nodes after it. A
         press keeps the face and the tab bar, and keeps the card whenever the
         card did not change, never showing a stale overall. With reduced
         motion nothing animates on a tab or a sheet; with motion on, a tab
         fades (opacity only, so the fixed tray stays pinned to the window)
         and a sheet rises. */
      if (await find('mid')) {
        await page.waitForTimeout(300);
        const keep = await page.evaluate(async () => {
          const q = (s) => document.querySelector(s), mark = () => [q('#cr-lookbtn'), q('.k-tabbar'), q('.cr-id'), q('.cr-meters')];
          const bad = []; let m = mark();
          for (const t of ['team', 'legacy', 'me', 'now']) {
            q('#cr-t-' + t).click(); await new Promise((x) => setTimeout(x, 250));
            const n = mark(); ['face', 'tab bar', 'card', 'meters'].forEach((w, i) => { if (!n[i] || n[i] !== m[i]) bad.push(t + ' ' + w); }); m = n;
          }
          return bad;
        });
        ok(keep.length === 0, `${tag}: switching tabs redraws nothing that did not change (${keep.slice(0, 3).join(', ') || 'face, tab bar, card and meters kept'})`);
        const pr = { n: 0, face: 0, bar: 0, card: 0, stale: [], same: 0, actor: 0 };
        for (let i = 0; i < 40 && pr.n < 16; i++) {
          /* the year's summary is tapped through, as every walk does (Age up) */
          if (await passYear(page)) { await page.waitForTimeout(150); continue; }
          if (await page.$('#tkov:not([hidden]) #tk-go')) { await page.click('#tkov #tk-go').catch(() => {}); await page.waitForTimeout(150); continue; }
          const before = await page.evaluate(() => { const id = document.querySelector('.cr-id'); window.__m = [document.querySelector('#cr-lookbtn'), document.querySelector('.k-tabbar'), id, document.querySelector('.cr-id .k-actor > *'), id && id.getAttribute('data-ident')]; return !!RTF_CAREER_UI.state().cur; });
          const sel = (await page.$('.cr-choice')) ? '.cr-choice' : (await page.$('#cr-next')) ? '#cr-next' : null;
          if (!before || !sel) break;
          await page.waitForFunction((sel) => { const e = document.querySelector(sel); return e && !e.disabled; }, sel, { timeout: 3000 }).catch(() => {});
          if (!(await tryPress(sel))) break;
          await page.waitForTimeout(450);
          const a = await page.evaluate(() => { const L = RTF_CAREER_UI.state().cur; if (!L) return null; const C = window.RTF_CAREER, m = window.__m;
            return { face: document.querySelector('#cr-lookbtn') === m[0], bar: document.querySelector('.k-tabbar') === m[1], card: document.querySelector('.cr-id') === m[2],
              ovr: (document.querySelector('#cr-ovr') || {}).textContent, eng: String(C.show(C.ovrOf(L))), team: L.team,
              /* his figure on the card, while the face it shows did not change */
              same: !!document.querySelector('.cr-id') && document.querySelector('.cr-id').getAttribute('data-ident') === m[4], actor: document.querySelector('.cr-id .k-actor > *') === m[3] }; });
          if (!a) break;
          pr.n++; pr.face += a.face; pr.bar += a.bar; pr.card += a.card; if (a.same) { pr.same++; pr.actor += a.actor; }
          if (a.ovr !== a.eng && pr.stale.length < 3) pr.stale.push(a.ovr + ' for ' + a.eng);
        }
        ok(pr.n >= 10 && pr.face === pr.n && pr.bar === pr.n, `${tag}: across ${pr.n} presses his face and the tab bar are never redrawn (${pr.face} and ${pr.bar} kept)`);
        ok(pr.n >= 10 && pr.card * 2 >= pr.n && !pr.stale.length, `${tag}: the player card is kept when it did not change, and never shows a stale overall (${pr.card} of ${pr.n} kept; ${pr.stale.join(', ') || 'none stale'})`);
        ok(pr.same >= 8 && pr.actor === pr.same, `${tag}: a new overall, age or contract changes the number on the card, never his figure (${pr.actor} of ${pr.same} presses kept him)`);
        const running = () => page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running' && a.effect && a.effect.target && a.effect.target.closest && a.effect.target.closest('#s-car, #cr-sheet') && (a.effect.getComputedTiming().duration || 0) > 0)
          .map((a) => ({ name: a.animationName || '', el: (a.effect.target.id || a.effect.target.className || '').toString().slice(0, 24), tf: JSON.stringify(a.effect.getKeyframes()).indexOf('transform') >= 0 })));
        /* reduced motion (this context): nothing moves on a tab or a sheet */
        await show('team'); const rmTab = await running(); await show('now');
        await tryPress('#cr-lookbtn'); await page.waitForTimeout(40); const rmSheet = await running();
        await page.keyboard.press('Escape'); await page.waitForTimeout(200);
        ok(rmTab.length === 0 && rmSheet.length === 0, `${tag}: with reduced motion a tab and a sheet arrive with no motion (${JSON.stringify(rmTab.concat(rmSheet)).slice(0, 120)})`);
        /* motion on: a tab fades without a transform, a sheet rises */
        await page.emulateMedia({ reducedMotion: 'no-preference' });
        await tryPress('#cr-t-team'); await page.waitForTimeout(30); const onTab = await running();
        await show('now');
        await tryPress('#cr-lookbtn'); await page.waitForTimeout(30); const onSheet = await running();
        await page.keyboard.press('Escape'); await page.waitForTimeout(400);
        await page.emulateMedia({ reducedMotion: 'reduce' });
        ok(onTab.some((x) => x.name === 'cr-tabin') && !onTab.some((x) => x.tf && /grid|cr-body/.test(x.el)), `${tag}: with motion on a tab fades in, opacity only (${onTab.map((x) => x.name).join(', ') || 'nothing ran'})`);
        ok(onSheet.some((x) => x.name === 'k-sheet-up'), `${tag}: and a sheet rises (${onSheet.map((x) => x.name).join(', ') || 'nothing ran'})`);
      } else ok(false, `${tag}: found a career for the repaint walk`);
      /* BACK STAYS IN CAREER (batch 2): a phone's back or the browser's
         closes the sheet, then steps back through the tabs, then holds on
         Now. It never leaves the game. And each tab keeps its scroll and its
         sub-tab. */
      if (await find('mid')) {
        await page.waitForTimeout(300);
        /* a back that leaves the game is a failure, not a crash: read where we are, whatever page it is */
        const back = async () => { await page.evaluate(() => history.back()).catch(() => {}); await page.waitForTimeout(450); await page.waitForLoadState('domcontentloaded').catch(() => {}); };
        const home = async () => { if (!(await page.evaluate(() => !!document.querySelector('#s-car.active')).catch(() => false))) {
          await page.goto('http://local.test/hoops/', { waitUntil: 'domcontentloaded' }); await page.waitForSelector('#b-career:not([disabled])', { state: 'attached', timeout: 30000 });
          await page.evaluate(() => document.querySelector('#b-career').click()); await page.waitForTimeout(500); } };
        const where = () => page.evaluate(() => ({ url: location.pathname, car: !!document.querySelector('#s-car.active'), tab: (document.querySelector('.k-tabbar [aria-current="page"]') || {}).id || '',
          sheet: !!document.querySelector('#cr-sheet:not([hidden]):not(.cr-flat), #rtf-locker:not([hidden])') })).catch(() => ({ url: '?', car: false, tab: '', sheet: false }));
        await show('team');
        const ty = await page.evaluate(() => { window.scrollTo(0, Math.min(200, document.documentElement.scrollHeight - innerHeight - 10)); return Math.round(window.scrollY); });
        await page.waitForTimeout(150);
        await show('legacy');
        const opened = await tryPress('#cr-lookbtn') && (await page.waitForSelector('#cr-sheet:not([hidden])', { timeout: 3000 }).then(() => true).catch(() => false));
        await back(); const w1 = await where();
        ok(opened && w1.car && !w1.sheet && w1.tab === 'cr-t-legacy', `${tag}: back closes the sheet and stays on Legacy (${JSON.stringify(w1)})`);
        await back(); const w2 = await where(), y2 = await page.evaluate(() => Math.round(window.scrollY)).catch(() => -1);
        ok(w2.car && w2.tab === 'cr-t-team', `${tag}: back again returns to Team, the tab before (${w2.tab || w2.url})`);
        ok(w2.car && ty > 40 && Math.abs(y2 - ty) <= 2, `${tag}: and Team is scrolled where it was, not where the browser kept it (${y2} of ${ty})`);
        await back(); const w3 = await where();
        ok(w3.car && w3.tab === 'cr-t-now', `${tag}: back again returns to Now (${w3.tab || w3.url})`);
        /* on Now the first back says how to leave and stays; a second one while that toast is up leaves, like Leave on Player */
        await page.waitForTimeout(3400);
        await back(); const w4 = await where(), toast = await page.evaluate(() => [...document.querySelectorAll('.k-toast')].some((t) => /back again to leave/i.test(t.textContent))).catch(() => false);
        ok(w4.car && w4.tab === 'cr-t-now' && w4.url === '/hoops/' && toast, `${tag}: the first back on Now stays and says a second one leaves (${w4.url}, ${w4.car ? 'Career' : 'not Career'}, toast ${toast})`);
        await back(); const w4b = await page.evaluate(() => ({ url: location.pathname, home: !!document.querySelector('#s-home.active'), car: !!document.querySelector('#s-car.active') })).catch(() => ({ url: '?', home: false, car: false }));
        ok(w4b.url === '/hoops/' && w4b.home && !w4b.car, `${tag}: a second back while it is up leaves to the front page, like Leave (${w4b.url}, ${w4b.home ? 'front page' : 'not the front page'})`);
        await home();
        if (await show('moves')) { await back(); const w5 = await where(); ok(w5.car && w5.tab === 'cr-t-now' && (await page.evaluate(() => document.querySelector('#cr-sheet').hidden).catch(() => false)), `${tag}: back from Moves closes it onto Now`); }
        else ok(false, `${tag}: Moves opens for the back walk`);
        await home();
        /* each tab keeps its scroll and its sub-tab: the roster is long enough to scroll */
        await show('team');
        await tryPress('[data-tab="team"]'); await page.waitForTimeout(250);
        const want = await page.evaluate(() => { const m = document.documentElement.scrollHeight - innerHeight; const y = Math.min(260, Math.max(0, m - 10)); window.scrollTo(0, y); return { y: Math.round(window.scrollY), m }; });
        await page.waitForTimeout(150);
        await show('legacy'); await tryPress('[data-tab="trophies"]'); await page.waitForTimeout(250);
        await page.evaluate(() => window.scrollTo(0, 0));
        await show('now'); await show('team');
        const sub = () => page.evaluate(() => { const t = document.querySelector('#s-car .cr-tabs [aria-selected="true"]'); return t ? t.getAttribute('data-tab') : ''; });
        const got = { y: await page.evaluate(() => Math.round(window.scrollY)), sub: await sub() };
        ok(want.y > 40 && Math.abs(got.y - want.y) <= 2 && got.sub === 'team', `${tag}: Team comes back scrolled where it was (${got.sub}, ${got.y} of ${want.y})`);
        await show('legacy');
        const lg2 = await sub();
        ok(lg2 === 'trophies', `${tag}: Legacy comes back on Trophies, the sub-tab you left it on (${lg2})`);
        await show('team'); await tryPress('[data-tab="people"]'); await page.waitForTimeout(250);
        await show('now'); await show('team');
        const pp = await sub();
        ok(pp === 'people', `${tag}: and Team comes back on People when you left it there (${pp})`);
        await show('now');
      } else ok(false, `${tag}: found a career for the back walk`);
      /* Leave on Player still leaves, and back from the front page does not drop into Career */
      if (await page.$('#cr-t-me')) await show('me');
      await tryPress('#cr-home'); await page.waitForTimeout(400);
      const left = await page.evaluate(() => !!document.querySelector('#s-home.active'));
      await page.evaluate(() => history.back()).catch(() => {}); await page.waitForTimeout(500); await page.waitForLoadState('domcontentloaded').catch(() => {});
      const after = await page.evaluate(() => ({ url: location.pathname, car: !!document.querySelector('#s-car.active') })).catch(() => ({ url: '?', car: false }));
      ok(left && !after.car, `${tag}: Leave goes to the front page, and back from there does not reopen Career (${after.url})`);
      if (after.url !== '/hoops/') { await page.goto('http://local.test/hoops/', { waitUntil: 'domcontentloaded' }); await page.waitForSelector('#b-career:not([disabled])', { state: 'attached', timeout: 30000 }); }
      await page.evaluate(() => { if (!document.querySelector('#s-car.active')) document.querySelector('#b-career').click(); });
      await page.waitForTimeout(400);

      /* the identity after the career: the Hall card, its share card and the Vault are his too */
      if (await find('mid')) {
        const before = await page.evaluate(() => RTF_CAREER_UI.ident ? RTF_CAREER_UI.ident() : { key: 'none', name: '', numText: '' });
        await show('me'); await tryPress('#cr-quit'); await tryPress('#cr-retire-yes');
        for (let k = 0; k < 10 && !(await page.evaluate(() => !!RTF_CAREER_UI.state().last && !RTF_CAREER_UI.state().cur)); k++) { await page.evaluate(() => { const c = document.querySelector('.cr-choice') || document.querySelector('#cr-yr-go'); if (c) c.click(); }); await page.waitForTimeout(150); }
        await page.waitForTimeout(400);
        const hall = await page.evaluate(() => { const last = RTF_CAREER_UI.ident ? RTF_CAREER_UI.ident('last') : null, fig = document.querySelector('.cr-final [data-ident]'), nm = document.querySelector('.cr-final .nm');
          const cv = RTF_CAREER_UI.drawCard();
          return { last, fig: fig ? fig.getAttribute('data-ident') : null, nm: nm ? nm.getAttribute('data-ident') : null, nmText: nm ? nm.textContent : '', share: !!cv && cv.width > 0 }; });
        ok(hall.last && hall.last.key === before.key && hall.fig === before.key && hall.nm === before.key && hall.nmText.indexOf(before.name + ' · ' + before.numText) === 0 && hall.share,
          `${tag}: the Hall card and its share card are drawn from the identity he played with (${hall.fig} and ${hall.last && hall.last.key} against ${before.key}; "${hall.nmText.slice(0, 40)}")`);
        await tryPress('#cr-vault2'); await page.waitForTimeout(200); await tryPress('[data-vtab="careers"]'); await page.waitForTimeout(200);
        const vk = await page.evaluate(() => [...document.querySelectorAll('#s-car .cr-aentry [data-ident]')].map((e) => e.getAttribute('data-ident')));
        ok(vk.indexOf(before.key) >= 0, `${tag}: and the Vault draws him from it too (${vk.length} faces, his ${vk.indexOf(before.key) >= 0 ? 'among them' : 'missing'})`);
        await page.evaluate(() => { const b = document.querySelector('#cr-vback'); if (b) b.click(); });
        await page.waitForTimeout(200);
      } else ok(false, `${tag}: found a career for the Hall identity walk`);
      /* and the site's bar is back on the front page */
      await page.evaluate(() => { const h = document.querySelector('#cr-home'); if (h) h.click(); else window.RTF_PAGE.goHome(); });
      await page.waitForTimeout(250);
      const home = await page.evaluate(() => { const a = document.querySelector('.appbar'), s = document.querySelector('#cr-shell'); return { bar: !!a && a.getBoundingClientRect().height > 0, shell: !!s && s.getBoundingClientRect().height + s.offsetHeight > 0 }; });
      ok(home.bar && !home.shell, `${tag}: on the front page the site's bar is back and the app shell is gone`);
      ok(boom.length === 0, `${tag}: no page errors (${boom.join(' | ') || 'none'})`);
      await ctx.close();
    }
  }

  /* ── 7f. AGE UP AND THE YEAR SUMMARY (the BitLife pace, 2026-11-24) ───────
     A year is one tap. The main button is Age up: one press is C.ageUp, which
     plays the season on to the next decision, the turn of the year or the
     end. What a press played is a short feed of headlines, not a line a beat.
     When the year turns, the season that closed is one sheet, read like the
     back of a trading card, and one tap continues. Every way this goes wrong
     is silent: a button that still plays one stretch reads the same, a figure
     typed twice drifts from the engine's, and a summary that a press slips
     under plays a year nobody saw. So every figure on the sheet is held to
     C.yearSummary, at a phone and at a desktop: the overall as printed and its
     change (ovrShown, ovrShownChange), the playoffs in the engine's words
     (playoffsText), net worth and upkeep, and what a meter and the bank moved
     against where the engine says the year began (start). The scenes half is
     in 7b.

     THE BRACKET ALWAYS PLAYS OUT (the owner's call, 2026-11-25). Your playoff
     games open the live ticker at the speed they always had; the rest of the
     bracket, and a bracket you are not in, open it too and run faster. A
     stretch of the regular season opens nothing. */
  async function ageWalk(b, serve) {
    section('7f. Age up and the year summary: a year a tap, the season on one card');
    for (const [w, h, touch] of [[390, 844, true], [1440, 900, false]]) {
      const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, reducedMotion: 'reduce', hasTouch: touch });
      const page = await ctx.newPage();
      const boom = [];
      page.on('pageerror', (e) => boom.push(String(e).slice(0, 200)));
      await page.addInitScript(() => { try { localStorage.setItem('rtf.guide.v1', '1'); localStorage.setItem('rtf.scenes.v1', 'off'); } catch (e) {} window.RTF_BOARD_URL = 'http://local.test/sb'; });
      await page.route('**/*', serve);
      await page.goto('http://local.test/hoops/how-to-play.html', { waitUntil: 'domcontentloaded' });
      await page.goto('http://local.test/hoops/', { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('#b-career:not([disabled])', { state: 'attached', timeout: 30000 });
      await page.evaluate(() => document.querySelector('#b-career').click());
      await page.waitForSelector('#cr-go');
      await page.click('#cr-go');
      const tag = `${w}x${h}`;
      const press = async (sel) => { await passOut(page); return touch ? page.tap(sel, { timeout: 4000 }) : page.click(sel, { timeout: 4000 }); };
      const tryPress = async (sel) => { try { await press(sel); return true; } catch (e) { return false; } };
      const armed = (sel) => page.waitForFunction((sel) => { const e = document.querySelector(sel); return e && !e.disabled; }, sel, { timeout: 3000 }).catch(() => {});
      /* Every press of Age up and of the one-stretch step the page makes, and
         what the last Age up handed back. */
      await page.evaluate(() => {
        const C = window.RTF_CAREER, age = C.ageUp, step = C.step;
        window.__n = { age: 0, step: 0, last: null };
        window.__age0 = age;
        C.ageUp = function(L){ const r = age.apply(this, arguments); window.__n.age++; window.__n.last = { beats: r.beats.map((x) => ({ kind: x.kind, text: x.text })), steps: r.steps, blocked: r.blocked, turned: r.turned, retired: r.retired }; return r; };
        C.step = function(){ window.__n.step++; return step.apply(this, arguments); };
      });
      /* A career is found by playing the engine (its own step, kept aside so
         the count above is the page's presses only); then it is the page's. */
      const find = (kind) => page.evaluate((kind) => {
        const C = window.RTF_CAREER, st = RTF_CAREER_UI.state(), lg = st.cur.league;
        const nba = (L) => L.team && L.stage === 'nba' && !L.pending.length;
        const P = {
          pre: (L) => nba(L) && L.history.length >= 2 && L.phase === 'pre',
          champ: (L) => nba(L) && L.phase === 'off' && L.history.length >= 2 && L.history[L.history.length - 1].po === 'Champion' && L.history[L.history.length - 1].aw.length >= 2,
          late: (L) => nba(L) && L.phase === 'late' && L.season && L.season.po && !L.season.po.out,
          /* a year that misses the playoffs outright, and one that makes them and goes out (a copy is aged up to see) */
          miss: (L) => nba(L) && L.phase === 'late' && L.history.length >= 1 && L.season && L.season.po && L.season.po.out && L.season.seed > 10,
          exit: (L) => {
            if (!(nba(L) && L.phase === 'late' && L.history.length >= 1 && L.season && L.season.po && !L.season.po.out && L.season.seed <= 6)) return false;
            const T = JSON.parse(JSON.stringify(L));
            try { age0(T); } catch (e) { return false; }
            const r = T.season && T.season.po ? T.season.po.results : [];
            return T.phase === 'off' && r.length > 0 && !r[r.length - 1].won && r[r.length - 1].round < 3;
          },
          /* an offseason whose next press turns the year into a held summer, with no card waiting (a copy is aged up to see) */
          summer: (L) => {
            if (!(nba(L) && L.phase === 'off' && L.history.length >= 2 && C.summerOf)) return false;
            const T = JSON.parse(JSON.stringify(L));
            let r = null;
            try { r = age0(T); } catch (e) { return false; }
            const S = r && r.turned && !T.retired && !T.pending.length ? C.summerOf(T) : null;
            return !!S && S.options.length >= 3;
          },
        };
        const age0 = window.__age0;
        const was = window.__n.step;
        try {
          for (let i = 0; i < 300; i++) {
            const L = C.newLife({ seed: 'age' + kind + i, league: lg, start: 'draft', pos: C.POS[i % 5] });
            let g = 0;
            while (!L.retired && g++ < 6000) {
              if (P[kind](L)) { st.cur = L; RTF_CAREER_UI.paintPress({ beats: [], result: null }); window.scrollTo(0, 0); return true; }
              if (L.pending.length) { const c = L.pending[0]; const k = c.options.findIndex((o) => /one more|keep playing|come back|ten day|overseas/i.test(o.label)); C.choose(L, k < 0 ? 0 : k); }
              else C.step(L);
            }
          }
          return false;
        } finally { window.__n.step = was; }
      }, kind);
      /* What the sheet says, and what C.yearSummary says, side by side. The
         engine's figures are formatted here by the engine's own functions. */
      const sheet = () => page.evaluate(() => {
        const C = window.RTF_CAREER, E = window.RTF_ENGINE, L = RTF_CAREER_UI.state().cur, s = C.yearSummary(L);
        const sh = document.querySelector('#cr-sheet'), box = sh && sh.querySelector('.k-sheet'), go = document.querySelector('#cr-yr-go');
        if (!sh || sh.hidden || !box || !go) return null;
        const tx = (sel) => { const e = box.querySelector(sel); return e ? e.textContent.trim() : null; };
        const money = (m) => m < 0 ? '-' + C.money(-m) : C.money(m);
        const r = box.getBoundingClientRect(), g = go.getBoundingClientRect(), hit = document.elementFromPoint(g.left + g.width / 2, g.top + g.height / 2);
        const line = {}; box.querySelectorAll('.cr-yr-st').forEach((e) => { line[e.querySelector('span').textContent] = e.querySelector('b').textContent; });
        const meters = {}; box.querySelectorAll('.cr-yr-m').forEach((e) => { meters[e.getAttribute('data-m')] = { v: e.querySelector('.v').textContent, pips: e.querySelectorAll('.k-pips i.on').length, d: (e.querySelector(':scope > i') || {}).textContent || '' }; });
        const chip = (sel) => { const e = box.querySelector(sel); return e ? (e.classList.contains('up') ? '+' : '-') + e.textContent.trim() : ''; };
        const ovr = s.ovrShown, dOvr = s.ovrShownChange;
        /* what moved, against where the engine says the year began */
        const st0 = s.start, dNum = {}, dM = {};
        for (const k of Object.keys(s.meters)) { dNum[k] = st0 ? s.meters[k] - st0.meters[k] : 0; dM[k] = dNum[k] ? (dNum[k] > 0 ? '+' : '') + dNum[k] : ''; }
        const dc = st0 ? Math.round((s.cash - st0.cash) * 10) / 10 : 0;
        return {
          modal: box.getAttribute('role') === 'dialog' && box.getAttribute('aria-modal') === 'true' && box.classList.contains('cr-yr'),
          fit: r.top >= 0 && r.bottom <= innerHeight + 0.5 && r.left >= 0 && r.right <= innerWidth + 0.5, box: [Math.round(r.top), Math.round(r.bottom)],
          side: document.documentElement.scrollWidth - innerWidth,
          /* a figure wider than the cell it sits in (his name is the one line that may end in an ellipsis) */
          cut: [...box.querySelectorAll('.cr-yr-age, .cr-yr-ovr, .cr-yr-st, .cr-yr-rec > div, .cr-yr-cash > div, .cr-yr-m, .cr-yr-moved, #cr-yr-club')].filter((e) => e.scrollWidth > e.clientWidth + 1).map((e) => e.textContent).slice(0, 3),
          go: { h: Math.round(g.height), on: g.top >= r.top && g.bottom <= innerHeight + 0.5, mine: !!hit && go.contains(hit), focus: document.activeElement === go, text: go.textContent },
          got: { age: tx('#cr-yr-age'), season: tx('#cr-yr-season'), club: tx('#cr-yr-club'), ovr: tx('#cr-yr-ovr'), dOvr: chip('.cr-yr-ovr .cr-yr-d'), rec: tx('#cr-yr-rec'), seed: tx('.cr-yr-rec span'), po: tx('#cr-yr-po'),
            aw: [...box.querySelectorAll('#cr-yr-aw .k-tag')].map((e) => e.textContent), sal: tx('#cr-yr-sal'), cash: tx('#cr-yr-cash'), dCash: chip('.cr-yr-cash .cr-yr-d'), earned: tx('#cr-yr-earned'),
            worth: tx('#cr-yr-worth'), upkeep: tx('#cr-yr-upkeep'), line, meters, moved: tx('#cr-yr-moved') },
          want: { age: String(s.age), season: (s.y - 1) + '-' + String(s.y).slice(2) + ' season', club: E.teamName(s.team) + (s.role ? ' · ' + s.role : ''), ovr: String(ovr), dOvr: dOvr ? (dOvr > 0 ? '+' : '-') + Math.abs(dOvr) : '',
            rec: s.record[0] + '-' + s.record[1], seed: s.seed ? C.ordinal(s.seed) + ' seed' : null, po: s.playoffsText, poRaw: s.playoffs, aw: s.awards.map((a) => C.AWARD_NAME[a] || a), sal: money(s.salary), cash: money(s.cash), earned: money(s.earned),
            worth: money(s.worth), upkeep: money(s.upkeep), worthSum: Math.abs(s.worth - C.netWorth(L)) < 0.011 && s.upkeep === C.upkeepOf(L), started: !!st0, closed: !!(s.filed && s.filed.length), dNum, dM, dCash: dc ? (dc > 0 ? '+' : '-') + C.money(Math.abs(dc)) : '',
            line: { PTS: String(s.line.pts), REB: String(s.line.reb), AST: String(s.line.ast), GP: String(s.gp), MIN: String(s.line.min), STL: String(s.line.stl), BLK: String(s.line.blk), 'FG%': String(s.line.fgp), '3P%': String(s.line.tpp), 'FT%': String(s.line.ftp) },
            meters: s.meters, cashNum: s.cash },
          y: s.y, year: L.year, steps: L.steps, name: tx('#cr-yr-h') === L.name,
          ident: { got: (box.querySelector('#cr-yr-h') || { getAttribute: () => '' }).getAttribute('data-ident'), want: RTF_CAREER_UI.ident ? RTF_CAREER_UI.ident().key : 'none', bar: (document.querySelector('.k-who') || { getAttribute: () => '' }).getAttribute('data-ident') },
        };
      });
      const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
      /* the claims about a summary on screen, asked of each one the walk meets */
      const holdSheet = (s, n) => {
        ok(s.modal && s.y === s.year - 1 && s.name, `${tag}: when the year turns, the season that closed is one sheet over the screen, in his name (${n})`);
        ok(s.ident.got && s.ident.got === s.ident.want && s.ident.bar === s.ident.want, `${tag}: the summary is drawn from the one identity, the app bar's (${n}: ${s.ident.got} against ${s.ident.want})`);
        ok(s.fit && s.side <= 0 && !s.cut.length, `${tag}: it fits the screen, scrolls nowhere sideways and cuts no figure (${s.box.join(' to ')} of ${h}, ${s.side}px, ${s.cut.join(', ') || 'none cut'})`);
        ok(s.go.h >= 44 && s.go.on && s.go.mine && s.go.focus && /continue/i.test(s.go.text), `${tag}: Continue is on the sheet, at least 44px tall, under nothing, and holds the focus (${s.go.h}px)`);
        ok(s.got.age === s.want.age && s.got.season === s.want.season && s.got.club === s.want.club, `${tag}: age, season, club and role are C.yearSummary's (${s.got.age}, ${s.got.season}, ${s.got.club})`);
        ok(same(s.got.line, s.want.line), `${tag}: the stat line is C.yearSummary's, all ten figures (${JSON.stringify(s.got.line)})`);
        const po = s.got.po || '';
        ok(s.got.rec === s.want.rec && s.got.seed === s.want.seed && po === s.want.po && / /.test(po), `${tag}: the record and the seed are C.yearSummary's, and the playoffs are told in the engine's words (${s.got.rec}, ${s.got.seed}, "${po}" for ${s.want.poRaw})`);
        ok(same(s.got.aw, s.want.aw), `${tag}: the awards are the season's, by the engine's names (${s.got.aw.join(', ') || 'none'})`);
        ok(s.got.ovr === s.want.ovr && s.got.dOvr === s.want.dOvr, `${tag}: the overall is the engine's printed overall and its change is the engine's (${s.got.ovr} ${s.got.dOvr || 'even'}, want ${s.want.ovr} ${s.want.dOvr || 'even'})`);
        ok(s.got.sal === s.want.sal && s.got.cash === s.want.cash && s.got.earned === s.want.earned, `${tag}: salary, bank and career earnings are C.yearSummary's (${s.got.sal}, ${s.got.cash}, ${s.got.earned})`);
        ok(s.got.worth === s.want.worth && s.got.upkeep === s.want.upkeep && s.want.worthSum, `${tag}: net worth and the yearly upkeep are on it, and they are C.yearSummary's (${s.got.worth}, ${s.got.upkeep})`);
        ok(Object.keys(s.want.dM).every((k) => s.got.meters[k] && s.got.meters[k].d === s.want.dM[k]) && s.got.dCash === s.want.dCash, `${tag}: what a meter and the bank moved is held against where the engine says the year began (${Object.keys(s.want.dM).map((k) => k + ' ' + (s.want.dM[k] || 'even')).join(', ')}; bank ${s.want.dCash || 'even'})`);
        const mk = Object.keys(s.want.meters);
        ok(mk.length === 4 && mk.every((k) => s.got.meters[k] && s.got.meters[k].v === String(s.want.meters[k]) && s.got.meters[k].pips === Math.round(Math.max(0, Math.min(100, s.want.meters[k])) / 10)), `${tag}: the four meters stand where C.yearSummary says (${mk.map((k) => k + ' ' + (s.got.meters[k] || {}).v).join(', ')})`);
      };
      const nextOn = () => page.evaluate(() => {
        const e = document.querySelector('.cr-choice') || document.querySelector('#cr-next'); if (!e) return null;
        const r = e.getBoundingClientRect(), ab = document.querySelector('.k-actx'), tb = document.querySelector('.k-tabbar');
        const top = ab ? ab.getBoundingClientRect().bottom : 0, q = tb ? tb.getBoundingClientRect() : null, foot = q && q.width >= innerWidth - 1 ? q.top : innerHeight;
        return r.top >= top - 1 && r.bottom <= foot + 0.5;
      });
      /* Play on to the turn of the year the way a player does: answer the
         card, or Age up. Says how many of each, and whether Age up was ever
         offered over a waiting card. */
      const toTurn = async () => {
        let ages = 0, cards = 0, over = 0;
        for (let i = 0; i < 60; i++) {
          if (await page.$('#cr-yr-go')) return { ages, cards, over, turned: true };
          const st = await page.evaluate(() => { const L = RTF_CAREER_UI.state().cur; return L ? { card: L.pending.length, btn: !!document.querySelector('#cr-next'), opt: !!document.querySelector('.cr-choice') } : null; });
          if (!st) break;
          if (st.card && st.btn) over++;
          const sel = st.opt ? '.cr-choice' : st.btn ? '#cr-next' : null;
          if (!sel) break;
          await armed(sel);
          if (!(await tryPress(sel))) break;
          if (st.opt) cards++; else ages++;
          await page.waitForTimeout(380);
        }
        return { ages, cards, over, turned: !!(await page.$('#cr-yr-go')) };
      };

      /* THE BUTTON */
      if (!(await find('pre'))) { ok(false, `${tag}: found a career at the start of a season`); await ctx.close(); continue; }
      await page.waitForTimeout(300);
      const btn = await page.evaluate(() => {
        const C = window.RTF_CAREER, L = RTF_CAREER_UI.state().cur, e = document.querySelector('#cr-next');
        if (!e) return null;
        const wd = e.querySelector('.cr-age-w'), nx = e.querySelector('.cr-age-n'), r = e.getBoundingClientRect();
        return { word: wd ? wd.textContent.trim() : e.textContent.trim(), next: nx ? nx.textContent.trim() : '', want: C.nextLabel(L), h: Math.round(r.height), cut: !!nx && nx.scrollWidth > nx.clientWidth + 1, steps: L.steps, year: L.year };
      });
      ok(btn && btn.word === 'Age up' && btn.next === btn.want && btn.next.length > 3 && !btn.cut && btn.h >= 48, `${tag}: the main button says Age up, and under it what comes first in the engine's words ("${btn && btn.word}", "${btn && btn.next}")`);
      await armed('#cr-next');
      await tryPress('#cr-next');
      await page.waitForTimeout(450);
      const one = await page.evaluate((KEY) => {
        const L = RTF_CAREER_UI.state().cur, n = window.__n, last = n.last || { beats: [] };
        const feed = document.querySelector('#cr-feed'), saved = JSON.parse(localStorage.getItem(KEY) || 'null');
        const head = feed ? [...feed.children].filter((e) => !e.classList.contains('cr-fold')).map((e) => e.textContent) : [];
        const fold = feed ? [...feed.querySelectorAll('.cr-fold ul li')].map((e) => e.textContent) : [];
        const recs = last.beats.filter((x) => x.kind === 'record'), news = last.beats.filter((x) => x.kind === 'news').map((x) => x.text);
        const tk = document.querySelector('#tkov');
        return { age: n.age, step: n.step, steps: L.steps, year: L.year, stop: L.pending.length ? 'a decision' : last.turned ? 'the turn of the year' : L.retired ? 'the end' : '', played: last.steps || 0,
          saved: !!(saved && saved.cur && saved.cur.steps === L.steps), head, fold, beats: last.beats.length, texts: last.beats.map((x) => x.text).sort(),
          rec: !recs.length || head.includes(recs[recs.length - 1].text), newsUp: news.filter((t) => head.includes(t)).length, onlyNews: news.length === last.beats.length,
          card: !!document.querySelector('#cr-card .cr-choice'), btn: !!document.querySelector('#cr-next'), pending: L.pending.length, tk: !!tk && !tk.hidden };
      }, 'rtf.life.v1');
      ok(one.age === 1 && one.step === 0 && one.played >= 1 && one.steps === btn.steps + one.played, `${tag}: one press is one C.ageUp, and no press of the page's plays a single stretch (${one.age} Age up, ${one.step} step, ${one.played} stretches played)`);
      ok(!!one.stop, `${tag}: it played on until ${one.stop || 'nothing: it stopped for no reason'}`);
      ok(one.saved, `${tag}: the career is saved after the press`);
      ok(one.beats > 0 && one.head.length >= 1 && one.head.length <= 6 && one.rec && (one.onlyNews || one.newsUp === 0), `${tag}: what it played is a short feed of headlines, the latest record among them and the league's news folded away (${one.head.length} lines of ${one.beats} beats)`);
      ok(same(one.head.concat(one.fold).sort(), one.texts), `${tag}: and nothing is dropped: the headlines and the fold are every beat the press played (${one.head.length} and ${one.fold.length} of ${one.beats})`);
      if (one.fold.length) {
        await tryPress('#cr-feed .cr-fold summary');
        await page.waitForTimeout(150);
        const open = await page.evaluate(() => [...document.querySelectorAll('#cr-feed .cr-fold ul li')].every((e) => e.getBoundingClientRect().height > 0));
        ok(open, `${tag}: the fold opens on a tap`);
      }
      ok(!one.tk, `${tag}: a stretch of the regular season plays with no overlay`);
      ok(!one.pending || (one.card && !one.btn), `${tag}: a decision waiting stops Age up: the card is up and the button is gone`);

      /* THE YEAR: on to the turn, then the summary */
      const t1 = await toTurn();
      ok(t1.turned && t1.over === 0, `${tag}: the year turns after ${t1.ages + 1} presses of Age up with ${t1.cards} decisions between them, and Age up is never offered over a waiting card (${t1.over})`);
      await page.waitForTimeout(350);
      const s1 = await sheet();
      if (s1) {
        holdSheet(s1, 'the first');
        /* this career was handed to the page mid life: the mark of where the
           year began is the engine's, on the life, so the change is still told */
        ok(s1.want.started, `${tag}: a career handed to the page mid life still knows where its year began`);
        /* a press that slips under the sheet plays nothing */
        const under = await page.evaluate(() => {
          const L = RTF_CAREER_UI.state().cur, a = { steps: L.steps, pending: L.pending.length, log: L.log.length };
          const n = document.querySelector('#cr-next'), c = document.querySelector('.cr-choice');
          if (n) n.click(); if (c) c.click();
          document.dispatchEvent(new KeyboardEvent('keydown', { key: '1', bubbles: true }));
          return { same: L.steps === a.steps && L.pending.length === a.pending && L.log.length === a.log, up: !document.querySelector('#cr-sheet').hidden, had: !!(n || c) };
        });
        ok(under.same && under.up, `${tag}: a press that slips under the summary plays nothing and answers nothing`);
        /* a toast used to land across the meters: a new club's welcome is
           raised by the same press that turns the year */
        const toast = await page.evaluate(() => {
          window.RTF_KIT.toast('<span>Welcome to the club.</span>');
          const all = document.querySelectorAll('.k-toasts .k-toast'), t = all[all.length - 1], s = document.querySelector('#cr-sheet .k-sheet');
          if (!t || !s) return null;
          const a = t.getBoundingClientRect(), b = s.getBoundingClientRect();
          return { clear: a.height > 0 && (a.bottom <= b.top || a.top >= b.bottom || a.right <= b.left || a.left >= b.right), t: [Math.round(a.top), Math.round(a.bottom)], s: [Math.round(b.top), Math.round(b.bottom)] };
        });
        ok(toast && toast.clear, `${tag}: a toast that lands while the summary is up does not cover it (toast ${toast ? toast.t.join(' to ') : 'none'}, sheet ${toast ? toast.s.join(' to ') : 'none'})`);
        /* ONE POP AT A TIME (2026-12-22): a signed in season close raises its
           coins, its Pass XP and often a quest in one press. They used to
           stack over the summary's meters and its Continue. Raised here by the
           real producers (a stood in sign in, put back after), they take turns
           in one slot that keeps off the sheet and off the toast. */
        await page.evaluate(() => { const st = RTF_AUTH.state; window.__st = st; RTF_AUTH.state = () => Object.assign({}, st(), { signedIn: true }); RTF_EARN.pay('cc:7f:' + Date.now(), 50, 'run'); });
        const seenPop = new Set(); let mostUp = 0, onSheet = [], onToast = false;
        for (let i = 0; i < 70 && !(seenPop.has('xp') && seenPop.has('coins')); i++) {
          const r = await page.evaluate(() => {
            const vis = (e) => { const s = getComputedStyle(e), b = e.getBoundingClientRect(); return b.width > 0 && b.height > 0 && s.visibility !== 'hidden' && Number(s.opacity) > 0.05; };
            const bx = (e) => { const b = e.getBoundingClientRect(); return { l: b.left, t: b.top, r: b.right, b: b.bottom, x: e.textContent.trim().slice(0, 24) }; };
            const cut = (a, c) => a.l < c.r - 1 && c.l < a.r - 1 && a.t < c.b - 1 && c.t < a.b - 1;
            const up = [...document.querySelectorAll('.k-lane > *')].filter(vis).map(bx), sh = document.querySelector('#cr-sheet .k-sheet'), s = sh ? bx(sh) : null;
            const ts = [...document.querySelectorAll('.k-toasts .k-toast')].filter(vis).map(bx);
            return { up: up.map((p) => p.x), sheet: s ? up.filter((p) => cut(p, s)).map((p) => p.x + ' ' + Math.round(p.t) + '-' + Math.round(p.b) + ' on ' + Math.round(s.t)) : [], toast: up.some((p) => ts.some((t) => cut(p, t))) };
          });
          mostUp = Math.max(mostUp, r.up.length); onSheet = onSheet.concat(r.sheet); onToast = onToast || r.toast;
          r.up.forEach((x) => { if (/Pass XP/.test(x)) seenPop.add('xp'); if (/coins/.test(x)) seenPop.add('coins'); });
          await page.waitForTimeout(100);
        }
        await page.evaluate(() => { RTF_AUTH.state = window.__st; });
        ok(seenPop.has('xp') && seenPop.has('coins') && mostUp === 1, `${tag}: a season's coins and Pass XP over the summary come one at a time, both seen (${[...seenPop].join(', ') || 'none seen'}; ${mostUp} up at most)`);
        ok(!onSheet.length && !onToast, `${tag}: and no pop lands on the summary or on a toast (${onSheet.slice(0, 2).join('; ') || 'clear'})`);
        await tryPress('#cr-yr-go');
        await page.waitForTimeout(350);
        const gone = await page.evaluate(() => { const L = RTF_CAREER_UI.state().cur, sh = document.querySelector('#cr-sheet'); return { hidden: sh.hidden, empty: !document.querySelector('#cr-yr-go'), steps: L.steps, car: !!document.querySelector('#s-car.active') }; });
        ok(gone.hidden && gone.empty && gone.steps === s1.steps && gone.car && (await nextOn()), `${tag}: one tap continues: the sheet is gone, nothing more was played, and the next answer or button is on screen between the bars`);
      } else ok(false, `${tag}: the year summary came up when the year turned`);

      /* THE NEXT YEAR: what moved, held against the mark of the last turn */
      const t2 = await toTurn();
      await page.waitForTimeout(350);
      const s2 = t2.turned ? await sheet() : null;
      if (s2) {
        holdSheet(s2, 'the second');
        const dm = Object.keys(s2.want.dNum).map((k) => ({ k, d: s2.want.dNum[k] }));
        const fell = dm.filter((x) => x.d < 0).sort((a, b) => a.d - b.d)[0], rose = dm.filter((x) => x.d > 0).sort((a, b) => b.d - a.d)[0];
        const mv = s2.got.moved || '';
        /* over the closing rows it also says where each ended (7l), so the end is held here to the figure */
        const to = (v) => (s2.want.closed ? ' to ' + v : '') + '.';
        const says = (!s2.want.dOvr || mv.includes('Overall ' + (s2.want.dOvr[0] === '+' ? 'up ' : 'down ') + s2.want.dOvr.slice(1) + to(s2.want.ovr))) && (!fell || mv.includes(' down ' + Math.abs(fell.d) + to(s2.want.meters[fell.k]))) && (!rose || mv.includes(' up ' + rose.d + to(s2.want.meters[rose.k])));
        ok(says && mv.length > 0, `${tag}: what moved is said in words on top: the overall, the meter that fell furthest and the one that rose furthest ("${mv}")`);
        /* every way of closing it is the one tap: Escape on a keyboard, back on a phone */
        if (touch) await page.evaluate(() => history.back()); else await page.keyboard.press('Escape');
        await page.waitForTimeout(450);
        const out = await page.evaluate(() => ({ hidden: document.querySelector('#cr-sheet').hidden, car: !!document.querySelector('#s-car.active'), steps: RTF_CAREER_UI.state().cur.steps }));
        ok(out.hidden && out.car && out.steps === s2.steps && (await nextOn()), `${tag}: ${touch ? 'back' : 'Escape'} closes it too, stays in Career and plays nothing`);
      } else ok(false, `${tag}: a second year turned and its summary came up`);

      /* A TITLE YEAR: the awards and the playoffs line */
      if (await find('champ')) {
        /* a save from before the engine marked the year: no mark on the life */
        await page.evaluate(() => { const L = RTF_CAREER_UI.state().cur; delete L.flags.yearMark; delete L.flags.yearWas; });
        await page.waitForTimeout(250);
        await armed('#cr-next');
        await tryPress('#cr-next');
        await page.waitForTimeout(450);
        const s3 = await sheet();
        if (s3) {
          holdSheet(s3, 'a title year');
          ok(s3.want.aw.length >= 2 && /champion/i.test(s3.got.po), `${tag}: a title year wears its awards and says champion (${s3.got.aw.join(', ')}; "${s3.got.po}")`);
          ok(!s3.want.started && Object.keys(s3.got.meters).every((k) => s3.got.meters[k].d === '') && s3.got.dCash === '', `${tag}: a save from before the year was marked guesses no change in a meter or the bank`);
          await tryPress('#cr-yr-go');
          await page.waitForTimeout(250);
        } else ok(false, `${tag}: one press from the summer of a title year turns it and shows the summary`);
      } else ok(false, `${tag}: found a title year to age up from`);

      /* THE HELD SUMMER (the owner's call, 2026-11-26). A routine summer is
         no card: the engine holds a plan from the turn of the year to tip-off
         (section 26). What a player has of it is one line and a Change
         button, on the year summary and on Now, and a line with the wrong
         program on it, a list short a program, or a tap that changes the
         words and not the plan would all look fine. So the walk reads the
         line against C.summerOf, taps Change, reads the list against the
         programs on offer, taps one, reads what the engine holds and what
         was saved, does it again from Now, and then tips the season off and
         reads the program the engine did. */
      if (await find('summer')) {
        await page.evaluate(() => {
          const C = window.RTF_CAREER, pick = C.summerPick;
          window.__sm = [];
          if (pick) C.summerPick = function(L, k){ window.__sm.push(k); return pick.apply(this, arguments); };
        });
        await armed('#cr-next');
        await tryPress('#cr-next');
        await page.waitForSelector('#cr-yr-go', { timeout: 5000 }).catch(() => {});
        await page.waitForTimeout(300);
        /* the line, wherever it is drawn, beside what the engine holds */
        const line = (id) => page.evaluate((id) => {
          const C = window.RTF_CAREER, L = RTF_CAREER_UI.state().cur, S = C.summerOf ? C.summerOf(L) : null;
          const e = document.querySelector('#' + id), btn = e && e.querySelector('.cr-sm-b'), tx = (sel) => { const x = e && e.querySelector(sel); return x ? x.textContent.trim() : null; };
          let saved = null; try { const st = JSON.parse(localStorage.getItem('rtf.life.v1')); saved = st && st.cur && st.cur.flags && st.cur.flags.summerHold ? st.cur.flags.summerHold.k : null; } catch (x) {}
          const r = btn ? btn.getBoundingClientRect() : null, hit = r ? document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2) : null;
          const er = e ? e.getBoundingClientRect() : null;
          return { there: !!e, label: tx('.cr-sm-l'), hint: tx('.cr-sm-h'), key: e ? e.getAttribute('data-summer') : null, btn: btn ? btn.textContent.trim() : null,
            h: r ? Math.round(r.height) : 0, mine: !!hit && !!btn && btn.contains(hit), inside: !!er && er.left >= 0 && er.right <= innerWidth + 0.5, cut: !!e && e.scrollWidth > e.clientWidth + 1,
            side: document.documentElement.scrollWidth - innerWidth, want: S ? { key: S.key, label: 'Your summer: ' + S.label, hint: S.hint } : null, saved, held: S ? S.key : null,
            calls: window.__sm.slice(), steps: L.steps, sheet: !document.querySelector('#cr-sheet').hidden, year: !!document.querySelector('#cr-yr-go') };
        }, id);
        /* the list Change opens, beside the programs on offer */
        const list = () => page.evaluate(() => {
          const C = window.RTF_CAREER, L = RTF_CAREER_UI.state().cur, S = C.summerOf ? C.summerOf(L) : null;
          const sh = document.querySelector('#cr-sheet'), box = sh && sh.querySelector('.k-sheet'), rows = box && !sh.hidden ? [...box.querySelectorAll('.cr-smp-o')] : [];
          const r = box ? box.getBoundingClientRect() : null;
          return { open: !!sh && !sh.hidden && rows.length > 0, got: rows.map((e) => [e.getAttribute('data-summer'), (e.querySelector('.cr-ol') || {}).textContent, (e.querySelector('small') || {}).textContent]),
            want: S ? S.options.map((o) => [o.key, o.label, o.hint]) : null, on: rows.filter((e) => e.getAttribute('aria-pressed') === 'true').map((e) => e.getAttribute('data-summer')), key: S ? S.key : null,
            low: Math.min.apply(null, rows.map((e) => Math.round(e.getBoundingClientRect().height)).concat(999)), fit: !!r && r.top >= 0 && r.bottom <= innerHeight + 0.5 && r.left >= 0 && r.right <= innerWidth + 0.5,
            side: document.documentElement.scrollWidth - innerWidth, modal: !!box && box.getAttribute('role') === 'dialog', calls: window.__sm.slice(), x: !!document.querySelector('#cr-smp-x') };
        });
        const sameRows = (a, b) => !!a && !!b && JSON.stringify(a) === JSON.stringify(b);
        const holdLine = (v, where) => {
          ok(v.there && !!v.want && v.label === v.want.label && v.hint === v.want.hint && v.key === v.want.key, `${tag}: ${where}, the held summer is one line, "Your summer:" and the engine's program with its hint (${v.label || 'no line'}; ${v.hint || 'no hint'})`);
          ok(v.there && /^change$/i.test(v.btn || '') && v.h >= 44 && v.mine && v.inside && !v.cut && v.side <= 0, `${tag}: ${where}, Change is on the line, at least 44px tall, under nothing, and the line cuts nothing (${v.h}px)`);
        };
        const holdList = (l, where) => {
          ok(l.open && l.modal && sameRows(l.got, l.want) && l.got.length >= 2, `${tag}: ${where}, Change lists exactly the programs on offer, each with the engine's label and hint (${l.got.map((x) => x[0]).join(', ') || 'no list'})`);
          ok(l.open && l.on.length === 1 && l.on[0] === l.key && l.low >= 44 && l.fit && l.side <= 0 && l.x, `${tag}: ${where}, the planned one is the one marked, every program is at least 44px tall and the list fits the screen (${l.on.join(', ') || 'none marked'}, ${l.low}px)`);
        };
        const sY = await sheet(), y0 = await line('cr-yr-sm');
        if (sY) holdSheet(sY, 'a year that opens a held summer'); else ok(false, `${tag}: the year turned into a held summer and its summary came up`);
        holdLine(y0, 'on the year summary');
        /* CHANGE, ON THE SUMMARY */
        await tryPress('#cr-yr-sm .cr-sm-b');
        await page.waitForTimeout(250);
        const l1 = await list();
        holdList(l1, 'on the year summary');
        ok(l1.calls.length === 0, `${tag}: opening the list changes nothing the engine holds (${l1.calls.length} calls)`);
        const k1 = l1.want ? (l1.want.find((o) => o[0] !== l1.key) || [])[0] : null;
        await tryPress('#cr-sheet .cr-smp-o[data-summer="' + k1 + '"]');
        await page.waitForTimeout(250);
        const y1 = await line('cr-yr-sm');
        ok(!!k1 && y1.calls.length === 1 && y1.calls[0] === k1 && y1.held === k1, `${tag}: a tap on a program is C.summerPick with that program, once, and the engine holds it (${y1.calls.join(', ') || 'no call'}; holds ${y1.held})`);
        ok(y1.saved === k1, `${tag}: and it is saved at once (${y1.saved})`);
        ok(y1.year && y1.sheet && y1.steps === y0.steps, `${tag}: the tap lands back on the summary, which is still up, and plays nothing`);
        holdLine(y1, 'after the change');
        const sY1 = await sheet();
        ok(!!sY1 && sY1.fit && /continue/i.test(sY1.go.text) && sY1.go.on && sY1.go.mine, `${tag}: Continue is still on the sheet, under nothing`);
        await tryPress('#cr-yr-go');
        await page.waitForTimeout(350);
        /* THE SAME LINE ON NOW, until tip-off */
        await page.evaluate(() => { const e = document.querySelector('#cr-now-sm'); if (e) e.scrollIntoView({ block: 'center' }); });
        await page.waitForTimeout(150);
        const n0 = await line('cr-now-sm');
        ok(!n0.sheet && n0.held === k1, `${tag}: the summary closes and the plan is the one picked`);
        holdLine(n0, 'on Now');
        await tryPress('#cr-now-sm .cr-sm-b');
        await page.waitForTimeout(300);
        const l2 = await list();
        holdList(l2, 'on Now');
        /* closing the list picks nothing */
        await tryPress('#cr-smp-x');
        await page.waitForTimeout(300);
        const n1 = await line('cr-now-sm');
        ok(!n1.sheet && n1.calls.length === 1 && n1.held === k1 && n1.steps === y0.steps, `${tag}: Close shuts the list and leaves the plan alone (${n1.calls.length - 1} more calls)`);
        await page.evaluate(() => { const e = document.querySelector('#cr-now-sm'); if (e) e.scrollIntoView({ block: 'center' }); });
        await tryPress('#cr-now-sm .cr-sm-b');
        await page.waitForTimeout(300);
        const k2 = l2.want ? (l2.want.find((o) => o[0] !== k1 && o[0] !== l1.key) || [])[0] : null;
        await tryPress('#cr-sheet .cr-smp-o[data-summer="' + k2 + '"]');
        await page.waitForTimeout(350);
        const n2 = await line('cr-now-sm');
        ok(!!k2 && n2.calls.length === 2 && n2.calls[1] === k2 && n2.held === k2 && n2.saved === k2 && !n2.sheet && n2.steps === y0.steps, `${tag}: from Now, a tap changes what the engine holds, saves it and closes the list (${n2.calls.join(', ') || 'no call'}; holds ${n2.held}, saved ${n2.saved})`);
        holdLine(n2, 'on Now after the change');
        /* TIP-OFF: the program on the line is the program the engine does, and it is a headline */
        let tip = null;
        for (let i = 0; i < 8 && !tip; i++) {
          const sel = (await page.$('.cr-choice')) ? '.cr-choice' : '#cr-next';
          await armed(sel);
          if (!(await tryPress(sel))) break;
          await page.waitForTimeout(400);
          if (await page.$('#cr-yr-go')) break;
          tip = await page.evaluate(() => {
            const C = window.RTF_CAREER, L = RTF_CAREER_UI.state().cur, last = window.__n.last, b = last && (last.beats || []).find((x) => x.kind === 'summer');
            if (!b) return null;
            const heads = [...document.querySelectorAll('#cr-feed > li:not(.cr-fold)')].map((e) => e.textContent.trim());
            return { text: b.text, head: heads.indexOf(b.text) >= 0, held: C.summerOf(L), last: L.flags.summerLast, line: !!document.querySelector('#cr-now-sm'), did: !!L.mem['summer.' + L.flags.summerLast] };
          });
        }
        const lab2 = l2.want && k2 ? (l2.want.find((o) => o[0] === k2) || [])[1] : null;
        ok(!!tip && !!lab2 && tip.text.indexOf('Your summer: ' + lab2.toLowerCase() + '. ') === 0 && tip.last === k2 && tip.did, `${tag}: at tip-off the program the engine does is the one the line showed (${tip ? tip.text.slice(0, 60) : 'no summer beat'})`);
        ok(!!tip && tip.head, `${tag}: and the engine's summer line is one of the feed's headlines, not under the fold`);
        ok(!!tip && tip.held === null && !tip.line, `${tag}: once it is done nothing is held and the line is gone from Now`);
        /* a press that played a lot still leads with the summer: more toned beats than the feed has headlines */
        const crowd = await page.evaluate(() => {
          const beats = []; for (let i = 0; i < 9; i++) beats.push({ kind: 'award', text: 'Headline number ' + i + '.', tone: 'gold' });
          beats.push({ kind: 'summer', text: 'Your summer: checked. It was done.', tone: 'good' });
          RTF_CAREER_UI.paintPress({ beats, result: null });
          const heads = [...document.querySelectorAll('#cr-feed > li:not(.cr-fold)')].map((e) => e.textContent.trim()), under = [...document.querySelectorAll('#cr-feed .cr-fold li')].map((e) => e.textContent.trim());
          const out = { head: heads.indexOf('Your summer: checked. It was done.') >= 0, heads: heads.length, under: under.length, all: heads.length + under.length };
          RTF_CAREER_UI.paintPress({ beats: [], result: null });
          return out;
        });
        ok(crowd.head && crowd.all === 10 && crowd.under > 0, `${tag}: behind nine other headlines the summer is still above the fold, and nothing is dropped (${crowd.heads} shown, ${crowd.under} folded)`);
      } else ok(false, `${tag}: found a year that turns into a held summer`);

      /* THE BIG NIGHTS STILL PLAY LIVE, with scenes on: your playoff games
         open the live ticker, and a stretch of the regular season does not.
         Scripted presses here: a scene can be up over the button. */
      await page.evaluate(() => {
        localStorage.removeItem('rtf.scenes.v1');
        const TK = window.RTF_TICKER, play = TK.play; window.__boards = [];
        window.__paces = []; window.__missed = [];
        TK.play = function(d, o){ window.__boards.push(d ? d.kind : ''); window.__paces.push(o && o.pace > 0 ? o.pace : 1); window.__missed.push(!!(d && d.missed)); return play.apply(this, arguments); };
      });
      const boardsNow = () => page.evaluate(() => { const t = document.querySelector('#tkov'); return { boards: window.__boards.slice(), paces: window.__paces.slice(), missed: window.__missed.slice(), tk: !!t && !t.hidden, pace: t ? +t.getAttribute('data-pace') : 0, lab: t && t.querySelector('.tk-lab') ? t.querySelector('.tk-lab').textContent : '' }; });
      const ageNow = () => page.evaluate(async () => { window.__boards.length = 0; window.__paces.length = 0; window.__missed.length = 0; const a = window.__n.age; document.querySelector('#cr-next').click(); await new Promise((r) => setTimeout(r, 400)); return window.__n.age - a; });
      const closeBoard = () => page.evaluate(async () => { const g = document.querySelector('#tkov:not([hidden]) #tk-go'); if (!g) return false; g.click(); await new Promise((r) => setTimeout(r, 150)); return true; });
      if (await find('pre')) {
        const rs = await page.evaluate(async () => { window.__boards.length = 0; const a = window.__n.age; document.querySelector('#cr-next').click(); await new Promise((r) => setTimeout(r, 400)); const t = document.querySelector('#tkov'); return { aged: window.__n.age - a, boards: window.__boards.slice(), tk: !!t && !t.hidden, on: window.RTF_SCENES.on() }; });
        ok(rs.on && rs.aged === 1 && !rs.tk && rs.boards.length === 0, `${tag}: with scenes on, a stretch of the regular season still opens no live ticker (${rs.boards.join(', ') || 'none'})`);
        await page.evaluate(() => { const L = RTF_CAREER_UI.state().cur; for (let k = 0; k < 30 && window.RTF_SCENES.isOpen(); k++) { const b = document.querySelector('#scov .sc-ch button') || document.querySelector('#scov .sc-skip'); if (b) b.click(); } });
      } else ok(false, `${tag}: found a second career at the start of a season`);
      if (await find('late')) {
        const po = await page.evaluate(async () => { window.__boards.length = 0; const a = window.__n.age; document.querySelector('#cr-next').click(); await new Promise((r) => setTimeout(r, 400)); const t = document.querySelector('#tkov'); return { aged: window.__n.age - a, boards: window.__boards.slice(), tk: !!t && !t.hidden }; });
        ok(po.aged === 1 && po.tk && po.boards.length === 1 && /^(po|pi)$/.test(po.boards[0]), `${tag}: and your playoff games still play on the live ticker (${po.boards.join(', ') || 'no board'})`);
      } else ok(false, `${tag}: found a career with the playoffs ahead`);
      await page.evaluate(() => { for (let k = 0; k < 8; k++) { const g = document.querySelector('#tkov:not([hidden]) #tk-go'); if (g) g.click(); } });
      /* A BRACKET YOU ARE NOT IN. The year misses the playoffs: one press, and
         the bracket plays out on the live ticker without you, faster. */
      if (await find('miss')) {
        const aged = await ageNow(), m = await boardsNow();
        ok(aged === 1 && m.tk && m.boards.length === 1 && m.boards[0] === 'rest' && m.missed[0] && /without you/i.test(m.lab), `${tag}: a bracket you are not in opens the live ticker and plays out (${m.boards.join(', ') || 'no board'}; "${m.lab}")`);
        ok(m.paces[0] > 1 && m.pace === m.paces[0], `${tag}: and it runs faster than your own games (${m.paces[0]} times the pace)`);
        await closeBoard();
        const shut = await boardsNow();
        ok(!shut.tk && shut.boards.length === 1, `${tag}: one tap on Continue closes it, and nothing else plays`);
      } else ok(false, `${tag}: found a year that misses the playoffs`);
      /* THE REST OF THE BRACKET. You make the playoffs and go out: your games
         first at their own speed, then the bracket plays on, faster. */
      if (await find('exit')) {
        const aged = await ageNow(), a = await boardsNow();
        ok(aged === 1 && a.tk && a.boards.length === 1 && /^(po|pi)$/.test(a.boards[0]) && a.paces[0] === 1 && a.pace === 1, `${tag}: out of the playoffs, your games play first, at the speed they always had (${a.boards.join(', ') || 'no board'}, pace ${a.paces.join(', ')})`);
        await closeBoard();
        const r = await boardsNow();
        ok(r.tk && r.boards.length === 2 && r.boards[1] === 'rest' && !r.missed[1], `${tag}: then the rest of the bracket plays out on the live ticker (${r.boards.join(', ')}; "${r.lab}")`);
        ok(r.paces[1] > r.paces[0] && r.pace === r.paces[1], `${tag}: faster than your own games (${r.paces[1]} against ${r.paces[0]})`);
        await closeBoard();
        const end = await boardsNow();
        ok(!end.tk && end.boards.length === 2, `${tag}: and that is all of it: two boards, then the screen`);
      } else ok(false, `${tag}: found a year that makes the playoffs and goes out`);
      /* FASTER IS MEASURED, with motion on (a board with reduced motion is
         finished at once and waits for nothing). The page is opened again with
         motion on; the board the page plays for a missed year is played twice
         more, at your own games' pace and at the pace the page asked for, and
         every wait between beats is read. */
      if (touch) {
        await page.evaluate(() => { for (let k = 0; k < 8; k++) { const g = document.querySelector('#tkov:not([hidden]) #tk-go'); if (g) g.click(); } });
        await page.emulateMedia({ reducedMotion: 'no-preference' });
        await page.goto('http://local.test/hoops/', { waitUntil: 'domcontentloaded' });
        await page.waitForSelector('#b-career:not([disabled])', { state: 'attached', timeout: 30000 });
        await page.evaluate(() => document.querySelector('#b-career').click());
        await page.waitForSelector('#s-car.active #cr-body', { timeout: 15000 });
        const sp = await page.evaluate(async () => {
          const C = window.RTF_CAREER, TK = window.RTF_TICKER, st = RTF_CAREER_UI.state(), lg = st.cur && st.cur.league;
          if (!lg) return { err: 'no career came back' };
          let hit = null;
          for (let i = 0; i < 300 && !hit; i++) {
            const L = C.newLife({ seed: 'agemiss' + i, league: lg, start: 'draft', pos: C.POS[i % 5] });
            let g = 0;
            while (!L.retired && g++ < 6000) {
              if (L.team && L.stage === 'nba' && !L.pending.length && L.phase === 'late' && L.history.length >= 1 && L.season && L.season.po && L.season.po.out && L.season.seed > 10) { hit = L; break; }
              if (L.pending.length) C.choose(L, 0); else C.step(L);
            }
          }
          if (!hit) return { err: 'no missed year found' };
          /* the walk's pages open with scenes off; the broadcast needs them on */
          localStorage.removeItem('rtf.scenes.v1');
          st.cur = hit; RTF_CAREER_UI.paintPress({ beats: [], result: null });
          const play = TK.play; let got = null;
          TK.play = function(d, o){ if (!got) got = { d, pace: o && o.pace }; return play.apply(this, arguments); };
          document.querySelector('#cr-next').click();
          await new Promise((r) => setTimeout(r, 300));
          TK.play = play;
          const t = document.querySelector('#tkov'), live = !!t && !t.hidden && /live/i.test((t.querySelector('.tk-live') || {}).textContent || '');
          if (!got) return { err: 'no board played' };
          /* every wait the board asks the clock for, run at once */
          const waits = (pace) => {
            const real = window.setTimeout, out = [];
            window.setTimeout = function(fn, ms){ out.push(ms || 0); if (out.length < 400) fn(); return 0; };
            let lv; try { lv = play.call(TK, got.d, pace ? { pace } : {}); } finally { window.setTimeout = real; }
            if (lv) lv.close();
            return out;
          };
          const own = waits(0), fast = waits(got.pace);
          return { kind: got.d.kind, pace: got.pace, live, own, fast, reduced: matchMedia('(prefers-reduced-motion:reduce)').matches };
        });
        const sum = (a) => a.slice(1).reduce((t, x) => t + x, 0);
        ok(sp && !sp.err && !sp.reduced && sp.kind === 'rest' && sp.live && sp.own.length > 3 && sp.own.length === sp.fast.length, `${tag}: with motion on, the bracket you are not in plays beat by beat (${sp && sp.err ? sp.err : sp.own.length + ' beats'})`);
        ok(sp && !sp.err && sp.pace > 1 && sp.fast.slice(1).every((x, i) => x <= sp.own[i + 1]) && sum(sp.fast) < sum(sp.own) && Math.abs(sum(sp.own) / sum(sp.fast) - sp.pace) < 0.01,
          `${tag}: and every wait in it is shorter than at your own games' pace (${sp && !sp.err ? Math.round(sum(sp.fast)) + 'ms against ' + Math.round(sum(sp.own)) + 'ms, ' + sp.pace + ' times' : 'not measured'})`);
        await page.emulateMedia({ reducedMotion: 'reduce' });
      }
      ok(boom.length === 0, `${tag}: no page errors (${boom.join(' | ') || 'none'})`);
      await ctx.close();
    }
  }

  /* 7g. PEOPLE AND MONEY (the BitLife plan, phases 2 and 3, the screens).
     The engine has twenty acts on a person and six verbs on the money
     (sections 20 and 21). A screen can lose any of them silently: an act with
     no button is content nobody sees, a price typed on the page drifts from
     the price charged, and a button that says Buy and hires is a bug nobody
     reports. So a bot lives a career in the engine until an act it has not
     tapped yet is open, hands that life to the page, and the walk TAPS it:
     People on Now, the person, the act. Then everything for sale is bought,
     everybody hired, every investment made with the amount picker, and all of
     it sold, let go and cashed out again, by tapping. After every tap the
     figures on screen are held to C.peopleOpen and C.wealthOpen. Phone and
     desktop. */
  async function lifeWalk(b, serve) {
    section('7g. people and money: every act reachable by tapping, every figure the engine\'s');
    for (const [w, h, touch] of [[390, 844, true], [1440, 900, false]]) {
      const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, reducedMotion: 'reduce', hasTouch: touch });
      const page = await ctx.newPage();
      const boom = [];
      page.on('pageerror', (e) => boom.push(String(e).slice(0, 200)));
      await page.addInitScript(() => { try { localStorage.setItem('rtf.guide.v1', '1'); localStorage.setItem('rtf.scenes.v1', 'off'); } catch (e) {} window.RTF_BOARD_URL = 'http://local.test/sb'; });
      await page.route('**/*', serve);
      await page.goto('http://local.test/hoops/', { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('#b-career:not([disabled])', { state: 'attached', timeout: 30000 });
      await page.evaluate(() => document.querySelector('#b-career').click());
      await page.waitForSelector('#cr-go');
      await page.click('#cr-go');
      const tag = `${w}x${h}`;
      /* a screen that is not there fails its claims; it does not end the run */
      try {
      const press = async (sel) => { await passOut(page); return touch ? page.tap(sel, { timeout: 4000 }) : page.click(sel, { timeout: 4000 }); };
      const tryPress = async (sel) => { try { await press(sel); return true; } catch (e) { return false; } };
      const side = () => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      /* Every call the page makes on the engine's two screens. */
      await page.evaluate(() => {
        const C = window.RTF_CAREER, pa = C.personAct, wa = C.wealthAct, act = C.act;
        window.__calls = [];
        C.personAct = function(L, pid, aid){ const r = pa.apply(this, arguments); window.__calls.push({ f: 'person', pid, aid, ok: !!r, text: r && r.text, who: r && r.who, diff: r ? r.diff : null, also: r ? r.also : null }); return r; };
        C.wealthAct = function(L, verb, id, arg){ const r = wa.apply(this, arguments); window.__calls.push({ f: 'wealth', verb, id: String(id), arg: arg == null ? null : arg, ok: !!r, text: r && r.text, diff: r ? r.diff : null }); return r; };
        C.act = function(L, id){ const r = act.apply(this, arguments); window.__calls.push({ f: 'move', id, ok: !!r, text: r && r.text }); return r; };
        window.__pa = pa; window.__bot = { i: 0, L: null, seen: {} };
      });
      /* THE BOT: a life lived in the engine until an act nobody has tapped
         yet is open on somebody. It acts on people itself now and then (the
         engine's own call, kept aside), which is how a person gets cut off, a
         partner met and a wedding reached. */
      const nextAct = () => page.evaluate(() => {
        const C = window.RTF_CAREER, E = window.RTF_ENGINE, B = window.__bot, st = RTF_CAREER_UI.state();
        const lg = (B.L || st.cur).league;
        const want = Object.keys(C.BONDS).concat('mingle').filter((k) => !B.seen[k]);
        if (!want.length) return { done: true };
        for (let guard = 0; guard < 400000; guard++) {
          if (!B.L || B.L.retired) { B.L = C.newLife({ seed: 'life' + (B.i++), league: lg, start: 'draft' }); B.r = E.createSeededRNG(E.hashSeed('life-p' + B.i)); B.g = 0; if (B.i > 400) return { done: false, dark: want }; }
          const L = B.L, r = B.r;
          if (L.pending.length) { C.choose(L, Math.floor(r() * L.pending[0].options.length)); continue; }
          const open = C.peopleOpen(L);
          const mingle = C.actsOpen(L).find((a) => a.id === 'mingle' && a.ok);
          if (mingle && !B.seen.mingle) { st.cur = L; RTF_CAREER_UI.paintPress({ beats: [], result: null }); window.scrollTo(0, 0); return { aid: 'mingle' }; }
          let hit = null;
          for (const p of open) for (const a of p.acts) if (a.ok && !B.seen[a.id] && !hit) hit = { pid: p.id, aid: a.id, n: p.n, name: a.name, cost: a.cost, group: p.group };
          if (hit) { st.cur = L; RTF_CAREER_UI.paintPress({ beats: [], result: null }); window.scrollTo(0, 0); return hit; }
          /* live with them a little, so the rare acts open */
          const cand = [];
          for (const p of open) for (const a of p.acts) if (a.ok) cand.push([p.id, a.id]);
          if (cand.length && r() < 0.5) { const c = cand[Math.floor(r() * cand.length)]; window.__pa.call(C, L, c[0], c[1]); }
          else C.step(L);
        }
        return { done: false, dark: want };
      });
      /* What the People screen shows, and what the engine says, side by side. */
      const people = () => page.evaluate(() => {
        const C = window.RTF_CAREER, L = RTF_CAREER_UI.state().cur, open = C.peopleOpen(L);
        const rows = [...document.querySelectorAll('#s-car [data-person]')].filter((e) => e.getBoundingClientRect().height > 0);
        const vis = (e) => !!e && e.getBoundingClientRect().height > 0;
        const last = (p) => p.notes.length ? p.notes[p.notes.length - 1][0] + ': ' + p.notes[p.notes.length - 1][1] : '';
        const left = document.querySelector('#cr-pp-left');
        return {
          tab: document.querySelector('#s-car').getAttribute('data-ctab'), sub: (document.querySelector('#s-car [data-tab][aria-selected="true"]') || { getAttribute: () => '' }).getAttribute('data-tab'),
          ids: rows.map((e) => e.getAttribute('data-person')), want: open.map((p) => p.id),
          groups: [...document.querySelectorAll('#s-car [data-pgroup]')].map((e) => e.getAttribute('data-pgroup')), wantGroups: [...new Set(open.map((p) => p.group))],
          moods: rows.map((e) => e.querySelector('.cr-mood').textContent), wantMoods: open.map((p) => p.mood),
          notes: rows.map((e) => { const n = e.querySelector('.note'); if (!n) return ''; const c = n.cloneNode(true); const d = c.querySelector('.cr-ppdone'); if (d) d.remove(); return c.textContent; }), wantNotes: open.map(last),
          used: rows.map((e) => !!e.querySelector('.cr-ppdone')), wantUsed: open.map((p) => p.used),
          small: rows.filter((e) => e.getBoundingClientRect().height < 44).length,
          left: left && vis(left) ? left.textContent : null, wantLeft: C.bondsLeft(L) + ' of ' + C.BOND_MAX,
          first: open.length ? open[0].group : '', partner: open.some((p) => p.group === 'partner'),
          badge: (document.querySelector('#cr-go-people i') || {}).textContent || '',
        };
      });
      const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
      const toNow = async () => { await page.evaluate(() => { const t = document.querySelector('#cr-t-now'); if (t && t.getAttribute('aria-current') !== 'page') t.click(); window.scrollTo(0, 0); }); await page.waitForTimeout(120); };

      /* ── PEOPLE ── */
      const tapped = {}, miss = [], wrong = [], listBad = [], sheetBad = [], recBad = [];
      let first = null, n = 0, lastHit = null;
      for (let k = 0; k < 40; k++) {
        const hit = await nextAct();
        if (hit.done != null) { if (!hit.done) miss.push(...(hit.dark || [])); break; }
        lastHit = hit;
        await page.waitForTimeout(150);
        const before = await page.evaluate(() => { const C = window.RTF_CAREER, L = RTF_CAREER_UI.state().cur; window.__calls.length = 0; return { left: C.bondsLeft(L), badge: (document.querySelector('#cr-go-people i') || {}).textContent || '', btn: !!document.querySelector('#cr-go-people'), open: C.peopleOpen(L).length }; });
        if (!first) {
          first = before;
          ok(before.btn && (await page.evaluate(() => { const e = document.querySelector('#cr-go-people').getBoundingClientRect(), m = document.querySelector('#cr-go-money').getBoundingClientRect(); return e.height >= 44 && m.height >= 44 && e.width > 0 && m.width > 0; })), `${tag}: Now has a People button and a Money button, each at least 44px tall`);
          ok(before.badge === (before.open ? String(before.left) : ''), `${tag}: the People button counts the acts left this year, C.bondsLeft (${before.badge} for ${before.left})`);
        }
        if (!(await tryPress('#cr-go-people'))) { wrong.push(hit.aid + ': no People button'); await page.evaluate((a) => { window.__bot.seen[a] = 1; }, hit.aid); continue; }
        await page.waitForTimeout(280);
        const P = await people();
        if (P.tab !== 'team' || P.sub !== 'people') listBad.push(hit.aid + ': landed on ' + P.tab + '/' + P.sub);
        if (!same(P.ids, P.want)) listBad.push(hit.aid + ': the list is not peopleOpen');
        if (!same(P.moods, P.wantMoods) || !same(P.notes, P.wantNotes) || !same(P.used, P.wantUsed)) listBad.push(hit.aid + ': a mood, a note or a done mark is off');
        if (!same(P.groups, P.wantGroups) || (P.partner && P.groups[0] !== 'partner')) listBad.push(hit.aid + ': groups ' + P.groups.join(','));
        if (P.left !== P.wantLeft || P.small) listBad.push(hit.aid + ': left "' + P.left + '" want "' + P.wantLeft + '", ' + P.small + ' short rows');
        if (hit.aid === 'mingle') {
          const m = await page.evaluate(() => { const C = window.RTF_CAREER, L = RTF_CAREER_UI.state().cur, a = C.actsOpen(L).find((x) => x.id === 'mingle'), e = document.querySelector('#cr-pp-mingle'); return e ? { text: e.textContent, name: a.name, cost: C.money(a.cost), h: e.getBoundingClientRect().height } : null; });
          if (!m || !m.text.includes(m.name) || !m.text.includes(m.cost) || m.h < 44) sheetBad.push('mingle: the single man\'s row is not the move');
          await tryPress('#cr-pp-mingle');
          await page.waitForTimeout(250);
          const c = await page.evaluate(() => ({ calls: window.__calls.slice(), rec: (document.querySelector('.cr-tabsec .cr-result .k-what') || {}).textContent || '' }));
          if (c.calls.length === 1 && c.calls[0].f === 'move' && c.calls[0].id === 'mingle' && c.calls[0].ok) { tapped.mingle = 1; if (c.rec !== c.calls[0].text) recBad.push('mingle: receipt'); }
          else wrong.push('mingle: ' + JSON.stringify(c.calls));
          await page.evaluate(() => { window.__bot.seen.mingle = 1; });
          await toNow();
          continue;
        }
        if (!(await tryPress('[data-person="' + hit.pid + '"]'))) { wrong.push(hit.aid + ': no row for ' + hit.pid); await page.evaluate((a) => { window.__bot.seen[a] = 1; }, hit.aid); await toNow(); continue; }
        await page.waitForTimeout(280);
        /* the person: every act the engine lists, its cost, and what is closed */
        const S = await page.evaluate((pid) => {
          const C = window.RTF_CAREER, L = RTF_CAREER_UI.state().cur, p = C.peopleOpen(L).find((x) => x.id === pid), sh = document.querySelector('#cr-sheet');
          const btns = [...sh.querySelectorAll('[data-pact]')], box = sh.querySelector('.k-sheet').getBoundingClientRect();
          return { up: !sh.hidden, h: (sh.querySelector('#cr-pp-h') || {}).textContent, n: p.n, mood: (sh.querySelector('#cr-pp-mood') || {}).textContent, wantMood: p.mood,
            ids: btns.map((e) => e.getAttribute('data-pact')), want: p.acts.map((a) => a.id),
            names: btns.every((e, i) => p.acts[i] && e.textContent.includes(p.acts[i].name) && e.textContent.includes(p.acts[i].blurb)),
            costs: btns.every((e, i) => p.acts[i] && (!p.acts[i].cost || e.textContent.includes(C.money(p.acts[i].cost)))),
            shut: btns.every((e, i) => p.acts[i] && e.disabled === !p.acts[i].ok && (p.acts[i].ok || !!e.querySelector('.cr-mvchip.why'))),
            small: btns.filter((e) => e.getBoundingClientRect().height < 44).length, fit: box.left >= 0 && box.right <= innerWidth + 0.5 && box.bottom <= innerHeight + 0.5,
            left: (sh.querySelector('#cr-pa-left') || {}).textContent, wantLeft: C.bondsLeft(L) + ' of ' + C.BOND_MAX, notes: sh.querySelectorAll('.cr-ppnotes li').length, wantNotes: p.notes.length };
        }, hit.pid);
        if (!S.up || S.h !== S.n || S.mood !== S.wantMood || !same(S.ids, S.want) || !S.names || !S.costs || !S.shut || S.small || !S.fit || S.left !== S.wantLeft || S.notes !== S.wantNotes) sheetBad.push(hit.aid + ': ' + JSON.stringify(S).slice(0, 220));
        const rel0 = await page.evaluate((pid) => RTF_CAREER_UI.state().cur.people[pid].rel, hit.pid);
        if (!(await tryPress('#cr-sheet [data-pact="' + hit.aid + '"]'))) { wrong.push(hit.aid + ': its button could not be tapped'); await page.evaluate((a) => { window.__bot.seen[a] = 1; const x = document.querySelector('#cr-sheet-x'); if (x) x.click(); }, hit.aid); await toNow(); continue; }
        await page.waitForTimeout(300);
        const R = await page.evaluate((o) => {
          const C = window.RTF_CAREER, L = RTF_CAREER_UI.state().cur, c = window.__calls.slice(), rec = document.querySelector('.cr-tabsec .cr-result');
          const read = (q) => rec ? [...rec.querySelectorAll(q)].map((e) => e.querySelector('span').textContent + ' ' + e.querySelector('b').textContent) : [], rows = read('.cr-rows li'), also = read('.cr-also li');
          const p = L.people[o.pid], left = document.querySelector('#cr-pp-left');
          return { calls: c, hidden: document.querySelector('#cr-sheet').hidden, rec: rec ? rec.querySelector('.k-what').textContent : null, you: rec ? rec.querySelector('.cr-you').textContent : '', rows, also,
            dRel: p ? p.rel - o.rel0 : 0, left: left ? left.textContent : null, wantLeft: C.bondsLeft(L) + ' of ' + C.BOND_MAX, bonds: C.bondsLeft(L), tab: document.querySelector('#s-car').getAttribute('data-ctab'),
            saved: (() => { try { const s = JSON.parse(localStorage.getItem('rtf.life.v1')); return !!(s && s.cur && s.cur.flags && s.cur.flags.bonds && s.cur.flags.bonds.n === L.flags.bonds.n); } catch (e) { return false; } })() };
        }, { pid: hit.pid, rel0 });
        const call = R.calls[0];
        if (R.calls.length === 1 && call.f === 'person' && call.pid === hit.pid && call.aid === hit.aid && call.ok) tapped[hit.aid] = 1;
        else wrong.push(hit.aid + ': the tap called ' + JSON.stringify(R.calls).slice(0, 160));
        if (call && call.ok) {
          const sg = (x) => (x > 0 ? '+' : '') + x;
          const wantRows = (R.dRel ? ['With ' + String(call.who).split(' ')[0] + ' ' + sg(R.dRel)] : []).length + (call.diff || []).length;
          if (R.rec !== call.text || !R.hidden || !R.you.includes(hit.name) || !R.you.includes(call.who) || R.rows.length !== wantRows || R.also.join('|') !== (call.also || []).map((x) => x.label + ' ' + sg(x.d)).join('|') || (R.dRel && !R.rows[0].endsWith(sg(R.dRel)))
            || R.left !== R.wantLeft || R.bonds !== before.left - 1 || R.tab !== 'team' || !R.saved) recBad.push(hit.aid + ': ' + JSON.stringify({ rec: R.rec, text: call.text, you: R.you, rows: R.rows, want: wantRows, also: R.also, wantAlso: call.also, left: R.left, wl: R.wantLeft, saved: R.saved }).slice(0, 260));
        }
        n++;
        await page.evaluate((a) => { window.__bot.seen[a] = 1; }, hit.aid);
        await toNow();
      }
      const all = await page.evaluate(() => Object.keys(window.RTF_CAREER.BONDS).concat('mingle'));
      const dark = all.filter((a) => !tapped[a]);
      ok(dark.length === 0 && all.length >= 21, `${tag}: every act on a person is reached by tapping People, the person and the act, and going out is one tap for a single man (${all.length - dark.length} of ${all.length}${dark.length ? '; not tapped: ' + dark.join(', ') : ''})`);
      ok(!wrong.length && !miss.length, `${tag}: a tap on an act is C.personAct with that person and that act, once (${wrong.concat(miss).slice(0, 2).join(' | ') || 'every one'})`);
      ok(!listBad.length, `${tag}: People is everyone C.peopleOpen lists, by group with a partner on top, each with the engine's mood and their last note, and it says how many acts are left (${listBad.slice(0, 2).join(' | ') || n + ' screens'})`);
      ok(!sheetBad.length, `${tag}: a person's sheet lists every act open on them with its cost, and a closed one is disabled and says why (${sheetBad.slice(0, 1).join(' | ') || 'every sheet'})`);
      ok(!recBad.length, `${tag}: after an act the sheet closes on its result: the engine's line, what it moved, one act fewer left, and the career saved (${recBad.slice(0, 1).join(' | ') || 'every act'})`);
      /* one a person, and no time left: said, not guessed */
      {
        await toNow();
        const z = await page.evaluate(() => {
          const C = window.RTF_CAREER, B = window.__bot;
          /* a life with two people open and a full year in hand */
          for (let g = 0; g < 200000; g++) {
            const L = B.L;
            if (!L || L.retired) { B.L = C.newLife({ seed: 'life-z' + (B.i++), league: RTF_CAREER_UI.state().cur.league, start: 'draft' }); continue; }
            if (L.pending.length) { C.choose(L, 0); continue; }
            const open = C.peopleOpen(L);
            if (open.length >= 2 && C.bondsLeft(L) === C.BOND_MAX && open[0].acts.some((a) => a.ok) && open[1].acts.some((a) => a.ok)) { RTF_CAREER_UI.state().cur = L; RTF_CAREER_UI.paintPress({ beats: [], result: null }); return { a: open[0].id, b: open[1].id, act: open[0].acts.find((a) => a.ok).id }; }
            C.step(L);
          }
          return null;
        });
        if (z) {
          await tryPress('#cr-go-people'); await page.waitForTimeout(250);
          await tryPress('[data-person="' + z.a + '"]'); await page.waitForTimeout(250);
          await tryPress('#cr-sheet [data-pact="' + z.act + '"]'); await page.waitForTimeout(280);
          await tryPress('[data-person="' + z.a + '"]'); await page.waitForTimeout(250);
          const again = await page.evaluate(() => { const b = [...document.querySelectorAll('#cr-sheet [data-pact]')]; return { n: b.length, shut: b.every((e) => e.disabled), why: b.every((e) => /one act a person/i.test((e.querySelector('.why') || {}).textContent || '')) }; });
          ok(again.n > 0 && again.shut && again.why, `${tag}: somebody already acted on this year is closed, and the sheet says one act a person (${again.n} acts)`);
          await page.evaluate(() => { document.querySelector('#cr-sheet-x').click(); const L = RTF_CAREER_UI.state().cur; L.flags.bonds.n = window.RTF_CAREER.BOND_MAX; RTF_CAREER_UI.paintPress({ beats: [], result: null }); });
          await tryPress('#cr-go-people'); await page.waitForTimeout(250);
          await tryPress('[data-person="' + z.b + '"]'); await page.waitForTimeout(250);
          const none = await page.evaluate(() => { const C = window.RTF_CAREER, L = RTF_CAREER_UI.state().cur, b = [...document.querySelectorAll('#cr-sheet [data-pact]')]; return { left: C.bondsLeft(L), n: b.length, shut: b.every((e) => e.disabled), why: b.every((e) => /no time left/i.test((e.querySelector('.why') || {}).textContent || '')), head: (document.querySelector('#cr-pa-left') || {}).textContent, badge: !!document.querySelector('#cr-go-people i') }; });
          ok(none.left === 0 && none.n > 0 && none.shut && none.why && none.head === '0 of ' + (await page.evaluate(() => window.RTF_CAREER.BOND_MAX)), `${tag}: with the year's time spent every act is closed and says so (${none.head})`);
          await page.evaluate(() => document.querySelector('#cr-sheet-x').click());
        } else ok(false, `${tag}: found a life with two people and a full year`);
      }

      /* ── MONEY ── */
      await toNow();
      /* a man with money, in the league, nothing bought yet */
      const rich = await page.evaluate(() => {
        const C = window.RTF_CAREER, st = RTF_CAREER_UI.state();
        for (let i = 0; i < 60; i++) {
          const L = C.newLife({ seed: 'rich' + i, league: st.cur.league, start: 'draft' });
          let g = 0;
          while (!L.retired && g++ < 3000) {
            if (L.team && L.stage === 'nba' && !L.pending.length && L.phase === 'mid' && L.history.length >= 2 && C.wealthOpen(L)) { L.cash = 400; st.cur = L; RTF_CAREER_UI.paintPress({ beats: [], result: null }); window.scrollTo(0, 0); window.__calls.length = 0; return true; }
            if (L.pending.length) C.choose(L, 0); else C.step(L);
          }
        }
        return false;
      });
      ok(rich, `${tag}: found a career in the league to spend in`);
      const goMoney = await tryPress('#cr-go-money');
      await page.waitForTimeout(300);
      /* The screen against C.wealthOpen: the three figures, and every row of
         the shelf that is up. */
      const money = () => page.evaluate(() => {
        const C = window.RTF_CAREER, L = RTF_CAREER_UI.state().cur, V = C.wealthOpen(L), sec = document.querySelector('#cr-money');
        const m = (x) => x < 0 ? '-' + C.money(-x) : C.money(x), tx = (s) => { const e = sec.querySelector(s); return e ? e.textContent : null; };
        const r = sec.getBoundingClientRect(), bar = document.querySelector('.k-actx'), top = bar ? bar.getBoundingClientRect().bottom : 0;
        const pane = (sec.querySelector('[data-wpane]') || { getAttribute: () => '' }).getAttribute('data-wpane');
        const rows = [...sec.querySelectorAll('[data-deal]')].map((e) => ({ verb: e.getAttribute('data-deal'), id: e.getAttribute('data-id'), text: e.textContent, fig: e.querySelector('.cr-wf b').textContent, sub: e.querySelector('.cr-wf small').textContent, off: e.classList.contains('is-off'), h: e.getBoundingClientRect().height, cut: e.scrollWidth > e.clientWidth + 1 }));
        const want = !V ? [] : pane === 'things' ? V.own.map((o) => ({ verb: 'sell', id: String(o.i), fig: m(o.val), has: [o.name, m(o.paid), m(o.keep), String(o.y)], off: false })).concat(V.shop.map((o) => ({ verb: 'buy', id: o.id, fig: m(o.cost), has: [o.name, o.blurb, m(o.keep)], off: !o.ok })))
          : pane === 'staff' ? V.staff.map((o) => ({ verb: 'fire', id: o.id, fig: m(o.pay), has: [o.name, String(o.since)], off: false })).concat(V.hire.map((o) => ({ verb: 'hire', id: o.id, fig: m(o.pay), has: [o.name, o.blurb], off: !o.ok })))
          : V.inv.map((o) => ({ verb: 'cashout', id: o.id, fig: m(o.val), has: [o.name, m(o.put), String(o.y)], off: false })).concat(V.invest.map((o) => ({ verb: 'invest', id: o.id, fig: m(o.min), has: [o.name, o.blurb], off: !o.ok })));
        const rowsOk = rows.length === want.length && rows.every((x, i) => x.verb === want[i].verb && x.id === want[i].id && x.fig === want[i].fig && x.off === want[i].off && want[i].has.every((t) => x.text.includes(t)));
        const tabs = [...sec.querySelectorAll('[data-wtab]')].map((e) => e.querySelector('i').textContent).join(',');
        return { tab: document.querySelector('#s-car').getAttribute('data-ctab'), seen: r.height > 0 && r.top < innerHeight && r.top >= top - 2, cash: tx('#cr-w-cash'), worth: tx('#cr-w-worth'), upkeep: tx('#cr-w-upkeep'),
          want: V ? { cash: m(V.cash), worth: m(V.worth), upkeep: m(V.upkeep) } : null, pane, rowsOk, n: rows.length, small: rows.filter((x) => x.h < 44).length, cut: rows.filter((x) => x.cut).length,
          tabs, wantTabs: V ? [V.own.length, V.staff.length, V.inv.length].join(',') : '', rec: tx('.cr-result .k-what'), broke: tx('#cr-w-broke'), shut: tx('#cr-w-shut') };
      });
      const figs = (M) => M.want && M.cash === M.want.cash && M.worth === M.want.worth && M.upkeep === M.want.upkeep;
      const M0 = await money();
      ok(goMoney && M0.tab === 'me' && M0.seen, `${tag}: Money on Now lands on Player with the money on screen under the bar`);
      ok(figs(M0) && M0.tabs === M0.wantTabs, `${tag}: cash, net worth and the yearly upkeep are on top, and they are C.wealthOpen's (${M0.cash}, ${M0.worth}, ${M0.upkeep})`);
      const shelfBad = [], dealBad = [], figBad = [], done = {};
      const shelf = async (t) => { await tryPress('[data-wtab="' + t + '"]'); await page.waitForTimeout(160); const M = await money(); if (M.pane !== t || !M.rowsOk || M.small || M.cut || !figs(M) || M.tabs !== M.wantTabs) shelfBad.push(t + ': ' + JSON.stringify({ pane: M.pane, rows: M.rowsOk, n: M.n, small: M.small, cut: M.cut, figs: figs(M), tabs: M.tabs })); return M; };
      /* One decision: tap the row, read the sheet against the engine, tap the
         button, and hold the call and the screen after it. */
      const deal = async (verb, id, pick) => {
        await page.evaluate(() => { window.__calls.length = 0; });
        if (!(await tryPress('#cr-money [data-deal="' + verb + '"][data-id="' + id + '"]'))) { dealBad.push(verb + ' ' + id + ': no row to tap'); return; }
        await page.waitForTimeout(220);
        if (pick) await pick();
        const D = await page.evaluate((o) => {
          const C = window.RTF_CAREER, L = RTF_CAREER_UI.state().cur, V = C.wealthOpen(L), sh = document.querySelector('#cr-sheet'), m = (x) => C.money(x), go = document.querySelector('#cr-w-go');
          const f = (l, k) => l.find((x) => String(x[k]) === o.id);
          const it = o.verb === 'buy' ? f(V.shop, 'id') : o.verb === 'sell' ? f(V.own, 'i') : o.verb === 'hire' ? f(V.hire, 'id') : o.verb === 'fire' ? f(V.staff, 'id') : o.verb === 'invest' ? f(V.invest, 'id') : f(V.inv, 'id');
          const has = o.verb === 'buy' ? [m(it.cost), m(it.keep), m(V.cash)] : o.verb === 'sell' ? [m(it.paid), m(it.val), m(it.sell)] : o.verb === 'hire' ? [m(it.pay), m(V.cash)] : o.verb === 'fire' ? [m(it.pay)] : o.verb === 'invest' ? [m(it.min), m(it.max)] : [m(it.put), m(it.val), m(it.out)];
          const text = sh.querySelector('.k-sheet').textContent, box = sh.querySelector('.k-sheet').getBoundingClientRect(), g = go.getBoundingClientRect();
          const inp = document.querySelector('#cr-amt-in');
          return { up: !sh.hidden, name: (document.querySelector('#cr-w-h') || {}).textContent === it.name, has: has.every((t) => text.includes(t)), go: go.textContent, goOn: !go.disabled && g.height >= 44 && g.bottom <= innerHeight + 0.5 && g.top >= 0,
            fit: box.left >= 0 && box.right <= innerWidth + 0.5 && box.bottom <= innerHeight + 0.5, amt: inp ? { v: +inp.value, min: +inp.min, max: +inp.max, shown: document.querySelector('#cr-amt-v').textContent, wantMin: it.min, wantMax: it.max } : null,
            pays: o.verb === 'sell' ? it.sell : o.verb === 'cashout' ? it.out : null, cash: L.cash };
        }, { verb, id: String(id) });
        if (!D.up || !D.name || !D.has || !D.goOn || !D.fit) dealBad.push(verb + ' ' + id + ': the sheet ' + JSON.stringify(D).slice(0, 200));
        if (verb === 'invest' && !(D.amt && D.amt.min === D.amt.wantMin && D.amt.max === D.amt.wantMax && D.amt.v >= D.amt.min && D.amt.v <= D.amt.max && D.go.includes(D.amt.shown))) dealBad.push('invest ' + id + ': the picker ' + JSON.stringify(D.amt));
        await tryPress('#cr-w-go');
        await page.waitForTimeout(260);
        const A = await page.evaluate(() => ({ calls: window.__calls.slice(), hidden: document.querySelector('#cr-sheet').hidden, cash: RTF_CAREER_UI.state().cur.cash, saved: (() => { try { return JSON.parse(localStorage.getItem('rtf.life.v1')).cur.cash === RTF_CAREER_UI.state().cur.cash; } catch (e) { return false; } })() }));
        const c = A.calls[0], M = await money();
        if (!(A.calls.length === 1 && c.f === 'wealth' && c.verb === verb && c.id === String(id) && c.ok && A.hidden && A.saved)) dealBad.push(verb + ' ' + id + ': the tap called ' + JSON.stringify(A.calls).slice(0, 160));
        else done[verb + ':' + (verb === 'sell' ? '' : id)] = 1;
        if (verb === 'invest' && c && !(D.amt && Math.abs(c.arg - D.amt.v) < 1e-9 && Math.abs((D.cash - A.cash) - D.amt.v) < 0.051)) dealBad.push('invest ' + id + ': put in ' + (c && c.arg) + ', the picker said ' + (D.amt && D.amt.v));
        if (D.pays != null && Math.abs((A.cash - D.cash) - D.pays) > 0.051) dealBad.push(verb + ' ' + id + ': paid ' + (A.cash - D.cash).toFixed(2) + ', the sheet said ' + D.pays);
        if (!figs(M) || !M.rowsOk || M.tabs !== M.wantTabs || (c && M.rec !== c.text)) figBad.push(verb + ' ' + id + ': ' + JSON.stringify({ figs: figs(M), rows: M.rowsOk, tabs: M.tabs, rec: M.rec, text: c && c.text }).slice(0, 200));
      };
      const ids = await page.evaluate(() => { const C = window.RTF_CAREER; return { things: Object.keys(C.THINGS), staff: Object.keys(C.STAFF), inv: Object.keys(C.INVEST) }; });
      await shelf('things');
      for (const id of ids.things) await deal('buy', id);
      await shelf('staff');
      for (const id of ids.staff) await deal('hire', id);
      await shelf('inv');
      /* the amount picker, three ways: a preset, the slider's keys, the plus button */
      let way = 0;
      for (const id of ids.inv) {
        const k = way++ % 3;
        await deal('invest', id, async () => {
          if (k === 0) await tryPress('#cr-sheet [data-amt="half"]');
          else if (k === 1) { await page.focus('#cr-amt-in'); for (let j = 0; j < 7; j++) await page.keyboard.press('ArrowRight'); }
          else { for (let j = 0; j < 3; j++) await tryPress('#cr-amt-up'); }
          await page.waitForTimeout(80);
        });
      }
      const full = await shelf('inv');
      const owned = await page.evaluate(() => { const V = window.RTF_CAREER.wealthOpen(RTF_CAREER_UI.state().cur); return { own: V.own.length, staff: V.staff.length, inv: V.inv.length, upkeep: V.upkeep, worth: V.worth, cash: V.cash }; });
      ok(owned.own === ids.things.length && owned.staff === ids.staff.length && owned.inv === ids.inv.length && owned.upkeep > 0, `${tag}: everything for sale is bought, everybody hired and every investment made, by tapping (${owned.own} things, ${owned.staff} on the payroll, ${owned.inv} investments, ${full.upkeep} a year)`);
      for (const id of ids.inv) await deal('cashout', id);
      await shelf('staff');
      for (const id of ids.staff) await deal('fire', id);
      await shelf('things');
      for (let j = 0; j < ids.things.length; j++) await deal('sell', 0);
      const empty = await page.evaluate(() => { const V = window.RTF_CAREER.wealthOpen(RTF_CAREER_UI.state().cur); return V.own.length + V.staff.length + V.inv.length; });
      const wantDone = [].concat(ids.things.map((k) => 'buy:' + k), ids.staff.map((k) => 'hire:' + k), ids.staff.map((k) => 'fire:' + k), ids.inv.map((k) => 'invest:' + k), ids.inv.map((k) => 'cashout:' + k), ['sell:']);
      const darkW = wantDone.filter((k) => !done[k]);
      ok(darkW.length === 0 && empty === 0, `${tag}: and all of it is sold, let go and cashed out again, by tapping: every verb on every thing (${wantDone.length - darkW.length} of ${wantDone.length}${darkW.length ? '; not done: ' + darkW.slice(0, 4).join(', ') : ''})`);
      ok(!dealBad.length, `${tag}: a row opens one decision with the engine's figures on it, and its button is C.wealthAct with that verb and that thing, once; an investment puts in the amount the picker shows and a sale pays what the sheet said (${dealBad.slice(0, 2).join(' | ') || 'every one'})`);
      ok(!shelfBad.length, `${tag}: each shelf lists what C.wealthOpen lists, what he has and then what is for sale, every figure the engine's, no row under 44px or cut (${shelfBad.slice(0, 1).join(' | ') || 'three shelves'})`);
      ok(!figBad.length, `${tag}: after every one the three figures, the shelf and the receipt are the engine's (${figBad.slice(0, 1).join(' | ') || 'every time'})`);
      ok((await side()) <= 0, `${tag}: the money screen scrolls nowhere sideways (${await side()}px)`);
      /* short of cash: closed, and it says what it needs */
      {
        await page.evaluate(() => { const L = RTF_CAREER_UI.state().cur; L.cash = 0.2; RTF_CAREER_UI.paintPress({ beats: [], result: null }); document.querySelector('#cr-money').scrollIntoView(); });
        const M = await shelf('things');
        const poor = await page.evaluate(() => { const C = window.RTF_CAREER, L = RTF_CAREER_UI.state().cur, V = C.wealthOpen(L); return V.shop.filter((o) => !o.ok).every((o) => { const e = document.querySelector('[data-deal="buy"][data-id="' + o.id + '"]'); return e && e.classList.contains('is-off') && e.textContent.includes('Needs ' + C.money(o.cost)) && e.textContent.includes('You have ' + C.money(L.cash)); }) && V.shop.some((o) => !o.ok); });
        await tryPress('#cr-money [data-deal="buy"][data-id="jet"]'); await page.waitForTimeout(220);
        const shut = await page.evaluate(() => { const g = document.querySelector('#cr-w-go'), y = document.querySelector('#cr-sheet .cr-mvwhy'); window.__calls.length = 0; if (g) g.click(); return { off: !!g && g.disabled, why: y ? y.textContent : '', calls: window.__calls.length }; });
        ok(M.rowsOk && poor && shut.off && /needs/i.test(shut.why) && shut.calls === 0, `${tag}: short of cash, a thing is closed, says what it needs and what he has, and its button buys nothing ("${shut.why}")`);
        await page.evaluate(() => document.querySelector('#cr-sheet-x').click());
      }
      /* broke is said plainly, in the year the engine wrote down */
      {
        const br = await page.evaluate(() => { const L = RTF_CAREER_UI.state().cur; const none = !document.querySelector('#cr-w-broke'); L.flags.broke = L.year - 1; RTF_CAREER_UI.paintPress({ beats: [], result: null }); const e = document.querySelector('#cr-w-broke'); return { none, text: e ? e.textContent : '', y: String(window.RTF_CAREER.wealthOpen(L).broke), seen: !!e && e.getBoundingClientRect().height > 0 }; });
        ok(br.none && br.seen && /broke/i.test(br.text) && br.text.includes(br.y), `${tag}: a man who went broke is told so plainly, with the year, and nobody else is ("${br.text}")`);
        await page.evaluate(() => { delete RTF_CAREER_UI.state().cur.flags.broke; });
      }
      /* a card waiting: both screens say so and offer nothing */
      {
        const w8 = await page.evaluate(async () => {
          const C = window.RTF_CAREER, L = RTF_CAREER_UI.state().cur;
          for (let g = 0; g < 400 && !L.pending.length && !L.retired; g++) C.step(L);
          if (!L.pending.length) return null;
          RTF_CAREER_UI.paintPress({ beats: [], result: null });
          const m = document.querySelector('#cr-w-shut'), deals = document.querySelectorAll('#cr-money [data-deal]').length, btns = !!document.querySelector('#cr-go-people') || !!document.querySelector('#cr-go-money');
          document.querySelector('#cr-t-team').click(); await new Promise((r) => setTimeout(r, 200));
          const t = document.querySelector('[data-tab="people"]'); if (t) t.click(); await new Promise((r) => setTimeout(r, 200));
          const p = document.querySelector('#cr-pp-shut');
          return { money: m ? m.textContent : '', deals, btns, people: p ? p.textContent : '', persons: document.querySelectorAll('#s-car [data-person]').length, open: C.peopleOpen(L).length, V: C.wealthOpen(L) };
        });
        ok(w8 && /decision is waiting/i.test(w8.money) && w8.deals === 0 && /decision is waiting/i.test(w8.people) && w8.persons === 0 && !w8.btns && w8.open === 0 && w8.V === null, `${tag}: while a decision waits both screens say so and offer nothing, as the engine has it (${w8 ? w8.deals + ' deals, ' + w8.persons + ' people' : 'no card came'})`);
      }
      } catch (e) { ok(false, `${tag}: the people and money walk ran to its end (${String(e && e.message || e).split('\n')[0].slice(0, 160)})`); }
      ok(boom.length === 0, `${tag}: no page errors (${boom.join(' | ') || 'none'})`);
      await ctx.close();
    }
  }

  /* 7h. THE LIFE SCREENS (the BitLife plan, phases 4 to 7, the screens): the
     wild side, replay, life after basketball and a childhood. The engine
     holds what each does (sections 22 to 25). What a screen can lose is held
     here, the way 7g holds People and Money: an act with no button, a figure
     typed on the page, a gate that lets a free player through, a card that
     reads like any other when it is an arrest. A bot lives lives in the
     engine until what is wanted is true, hands the life to the page, and the
     walk TAPS. After every tap the screen is held to the engine: C.wildOpen,
     C.ribbonOf, C.lifeCard, C.laterOf, C.kidOf. Phone and desktop. */
  async function screensWalk(b, serve) {
    section('7h. the life screens: the wild side, the ribbon and the life card, the rest of a life, a childhood');
    for (const [w, h, touch] of [[390, 844, true], [1440, 900, false]]) {
      const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, reducedMotion: 'reduce', hasTouch: touch });
      const page = await ctx.newPage();
      const boom = [];
      page.on('pageerror', (e) => boom.push(String(e).slice(0, 200)));
      await page.addInitScript(() => { try { localStorage.setItem('rtf.guide.v1', '1'); localStorage.setItem('rtf.scenes.v1', 'off'); } catch (e) {} window.RTF_BOARD_URL = 'http://local.test/sb'; });
      await page.route('**/*', serve);
      await page.goto('http://local.test/hoops/', { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('#b-career:not([disabled])', { state: 'attached', timeout: 30000 });
      await page.evaluate(() => document.querySelector('#b-career').click());
      await page.waitForSelector('#cr-go');
      const tag = `${w}x${h}`;
      const press = async (sel) => { await passOut(page); return touch ? page.tap(sel, { timeout: 4000 }) : page.click(sel, { timeout: 4000 }); };
      const tryPress = async (sel) => { try { await press(sel); return true; } catch (e) { return false; } };
      const side = () => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
      const proSheet = () => page.evaluate(() => { const s = document.querySelector('#pro-sheet'); return !!s && !s.hidden; });
      const shutPro = () => page.evaluate(() => { const x = document.querySelector('#pro-sheet [data-pro-x]'); if (x) x.click(); });
      /* a screen that is not there fails its claims; it does not end the run */
      try {
      /* ── THE BUILDER: all the challenges, and From birth behind Pro ── */
      await tryPress('[data-bstep="story"]');
      await page.evaluate(() => { const d = document.querySelector('.cr-chal'); if (d) d.open = true; });
      await page.waitForTimeout(150);
      const keys = await page.evaluate(() => window.RTF_CAREER.CHALLENGE_KEYS.slice());
      const chBad = [];
      for (const k of keys) {
        if (!(await tryPress('[data-ch="' + k + '"]'))) { chBad.push(k + ': could not be tapped'); continue; }
        await page.waitForTimeout(60);
        const c = await page.evaluate((k) => { const C = window.RTF_CAREER, e = document.querySelector('[data-ch="' + k + '"]'), r = e.getBoundingClientRect(), s = document.querySelector('.cr-chal summary');
          return { on: e.getAttribute('aria-pressed') === 'true', ons: document.querySelectorAll('[data-ch][aria-pressed="true"]').length, text: e.textContent.includes(C.CHALLENGES[k].name) && e.textContent.includes(C.CHALLENGES[k].blurb), h: r.height, cut: e.scrollWidth > e.clientWidth + 1, sum: s.textContent.includes(C.CHALLENGES[k].name) }; }, k);
        if (!c.on || c.ons !== 1 || !c.text || c.h < 44 || c.cut || !c.sum) chBad.push(k + ': ' + JSON.stringify(c));
      }
      const chN = await page.evaluate(() => ({ n: document.querySelectorAll('[data-ch]').length, chip: (document.querySelector('#cr-ch-n') || {}).textContent }));
      ok(keys.length >= 16 && chN.n === keys.length + 1 && chN.chip === String(keys.length) && !chBad.length, `${tag}: the challenge picker shows every challenge the engine has, each with its name and what it asks, each one tap, and says how many (${chN.n - 1} of ${keys.length}${chBad.length ? '; ' + chBad.slice(0, 2).join(' | ') : ''})`);
      await tryPress('[data-ch=""]');
      await tryPress('[data-bstep="start"]');
      await page.waitForTimeout(120);
      const kb = await page.evaluate(() => { const C = window.RTF_CAREER, e = document.querySelector('[data-start="kid"]'), hs = document.querySelector('[data-start="hs"]');
        return e ? { text: e.textContent, pro: !!e.querySelector('.cr-pro'), hsPro: !!hs.querySelector('.cr-pro'), locked: e.classList.contains('cr-locked'), n: C.KID.length, to: C.KID_AGES[C.KID_AGES.length - 1], h: e.getBoundingClientRect().height, first: document.querySelector('#cr-start [data-start]') === e } : null; });
      ok(kb && /from birth/i.test(kb.text) && kb.pro && kb.hsPro && kb.locked && kb.text.includes(kb.n + ' moments') && kb.text.includes('birth to ' + kb.to) && kb.h >= 44 && kb.first, `${tag}: "From birth" is a start, first in the list, marked Pro like the high school start, and says how many moments and to what age in the engine's numbers (${kb ? kb.n + ' to ' + kb.to : 'no button'})`);
      await tryPress('[data-start="kid"]');
      await page.waitForTimeout(250);
      const kg = { sheet: await proSheet(), on: await page.evaluate(() => document.querySelector('[data-start="kid"]').getAttribute('aria-pressed')) };
      await shutPro();
      ok(kg.sheet && kg.on === 'false', `${tag}: a free player who taps From birth gets the Pro sheet and the start does not change`);

      /* a career, for the league every bot life is made in */
      await press('#cr-go');
      await page.waitForTimeout(250);
      await page.evaluate(() => {
        const C = window.RTF_CAREER, E = window.RTF_ENGINE, wa = C.wildAct, la = C.laterAge, ch = C.choose, ls = C.laterStart;
        window.__lg = RTF_CAREER_UI.state().cur.league;
        window.__calls = [];
        window.__wa = wa;
        C.wildAct = function(L, id, amt){ const cash = L.cash, r = wa.apply(this, arguments); window.__calls.push({ f: 'wild', id, amt: amt == null ? null : amt, cash, ok: !!r, text: r && r.text, more: r ? r.more : null, card: !!(r && r.card) }); return r; };
        C.laterAge = function(L){ const r = la.apply(this, arguments); window.__calls.push({ f: 'later', ok: !!r, beats: r ? r.beats.map((x) => x.text) : null, over: !!(r && r.over), of: r && r.over ? C.laterOf(L) : null, rb: r && r.over ? C.ribbonOf(L) : null, lc: r && r.over ? C.lifeCard(L) : null }); return r; };
        C.laterStart = function(L){ const r = ls.apply(this, arguments); window.__calls.push({ f: 'start', ok: !!r }); return r; };
        C.choose = function(L, i){ const id = L.pending[0] && L.pending[0].id, r = ch.apply(this, arguments); window.__calls.push({ f: 'choose', i, id, ok: !!r, text: r && r.text }); return r; };
        window.__ch = ch;
        /* a life played by a bot, the way section 22 plays one */
        window.__play = function(seed, bot){
          const L = C.newLife({ seed, league: window.__lg, start: 'draft' }), r = E.createSeededRNG(E.hashSeed('p' + seed));
          let g = 0, n = 0;
          while (!L.retired && g++ < 9000) {
            if (L.pending.length) { ch.call(C, L, Math.floor(r() * L.pending[0].options.length)); n = 0; continue; }
            if (bot && n++ < 12 && bot(L)) continue;
            n = 0; C.step(L);
          }
          return L;
        };
        const partner = (L, wants) => { const P = C.peopleOpen(L).find((p) => p.role === 'Partner'); if (!P) return false; for (const x of wants) if (P.acts.some((a) => a.id === x && a.ok)) return !!C.personAct(L, P.id, x); return false; };
        const can = (L, id) => { const V = C.wildOpen(L); return V && V.acts.find((a) => a.id === id && a.ok); };
        window.__bots = {
          family: (L) => C.lifeOf(L).rel === 'single' ? !!C.act(L, 'mingle') : partner(L, ['family', 'elope', 'propose', 'date']),
          gone: (L) => can(L, 'pills') ? !!wa.call(C, L, 'pills') : can(L, 'party') ? !!wa.call(C, L, 'party') : false,
        };
        window.__show = function(L){ const st = RTF_CAREER_UI.state(); st.cur = L; st.last = null; st.rest = null; RTF_CAREER_UI.paintPress({ beats: [], result: null }); window.scrollTo(0, 0); };
      });

      /* ── THE WILD SIDE ── */
      /* What the sheet shows, and what C.wildOpen says, side by side. */
      const wild = () => page.evaluate(() => {
        const C = window.RTF_CAREER, L = RTF_CAREER_UI.state().cur, V = C.wildOpen(L), sh = document.querySelector('#cr-sheet'), tx = (s) => { const e = sh.querySelector(s); return e ? e.textContent : null; };
        if (!V || sh.hidden || !sh.querySelector('#cr-wild')) return null;
        const m = (x) => C.money(x), acts = [...sh.querySelectorAll('[data-wact]')], habs = [...sh.querySelectorAll('[data-habit]')], box = sh.querySelector('.k-sheet').getBoundingClientRect();
        const n = { a: 0, s: 0, j: 0 }; V.record.forEach((r) => { if (r.what === 'arrest') n.a++; else if (r.what === 'jail') n.j++; else if (r.what !== 'rehab') n.s++; });
        return { left: tx('#cr-wd-left'), wantLeft: V.left + ' of ' + V.of,
          ids: acts.map((e) => e.getAttribute('data-wact')), want: V.acts.map((a) => a.id),
          acts: acts.every((e, i) => { const a = V.acts[i]; return a && e.textContent.includes(a.name) && e.textContent.includes(a.blurb) && (a.amt || !a.cost || e.textContent.includes(m(a.cost))) && e.classList.contains('is-off') === !a.ok && (a.ok || !!e.querySelector('.why')); }),
          small: acts.filter((e) => e.getBoundingClientRect().height < 44).length,
          habs: habs.length === V.habits.length && habs.every((e, i) => { const x = V.habits[i]; return e.getAttribute('data-habit') === x.id && e.querySelector('.v').textContent === String(x.level) && e.classList.contains('is-hooked') === x.hooked && (!x.hooked || e.textContent.includes(String(x.since))); }),
          net: tx('#cr-wd-net'), wantNet: V.net > 0 ? 'Up ' + m(V.net) : V.net < 0 ? 'Down ' + m(-V.net) : 'Even', heat: tx('#cr-wd-heat'), wantHeat: String(V.heat), owed: tx('#cr-wd-owed'), wantOwed: String(V.owed),
          rec: [tx('#cr-wd-arr'), tx('#cr-wd-susp'), tx('#cr-wd-jail')].join(','), wantRec: [n.a, n.s, n.j].join(','), rows: sh.querySelectorAll('.cr-wd-reclist li').length, wantRows: V.record.length,
          sit: tx('#cr-wd-sit'), wantSit: V.sitting ? String(V.sitting.until) : V.owed ? String(V.owed) : null, res: tx('.cr-result .k-what'), more: [...sh.querySelectorAll('.cr-wd-more li')].map((e) => e.textContent),
          /* the words are the engine's: why a night is closed (note), the record (record[].text) and a suspension being served (sitting.text) */
          words: acts.every((e, i) => { const a = V.acts[i], y = e.querySelector('.why'); return !a || a.ok || (!!y && y.textContent === a.note); })
            && JSON.stringify([...sh.querySelectorAll('.cr-wd-reclist li')].map((e) => e.textContent)) === JSON.stringify(V.record.slice().reverse().map((r) => r.y + r.text))
            && (!V.sitting || tx('#cr-wd-sit') === V.sitting.text),
          fit: box.left >= 0 && box.right <= innerWidth + 0.5 && box.bottom <= innerHeight + 0.5 };
      });
      const wildOk = (S) => S && S.words && S.left === S.wantLeft && same(S.ids, S.want) && S.acts && !S.small && S.habs && S.net === S.wantNet && S.heat === S.wantHeat && S.owed === S.wantOwed && S.rec === S.wantRec && S.rows === S.wantRows && (S.wantSit === null ? S.sit === null : !!S.sit && S.sit.includes(S.wantSit)) && S.fit;
      /* THE BOT: a life until an act nobody has tapped yet is open. It goes
         out itself now and then (the engine's own call, kept aside), which is
         how a habit grows and rehab opens. */
      const nextWild = () => page.evaluate(() => {
        const C = window.RTF_CAREER, E = window.RTF_ENGINE, B = window.__wb || (window.__wb = { i: 0, L: null, seen: {} });
        const want = C.WILD_KEYS.filter((k) => !B.seen[k]);
        if (!want.length) return { done: true };
        for (let g = 0; g < 300000; g++) {
          if (!B.L || B.L.retired) { B.L = C.newLife({ seed: 'wd' + (B.i++), league: window.__lg, start: 'draft' }); B.r = E.createSeededRNG(E.hashSeed('wd-p' + B.i)); if (B.i > 300) break; }
          const L = B.L, r = B.r;
          if (L.pending.length) { window.__ch.call(C, L, Math.floor(r() * L.pending[0].options.length)); continue; }
          const V = C.wildOpen(L);
          const hit = V && V.acts.find((a) => a.ok && !B.seen[a.id]);
          if (hit) { window.__show(L); return { id: hit.id, name: hit.name, amt: hit.amt, min: hit.min, left: V.left }; }
          const a = V && V.acts.find((x) => x.ok && (x.id === 'party' || x.id === 'pills'));
          if (a && r() < 0.6) window.__wa.call(C, L, a.id); else C.step(L);
        }
        return { done: false, dark: want };
      });
      const tapped = {}, wrong = [], sheetBad = [], decBad = [], afterBad = [];
      let firstNow = null, way = 0;
      for (let k = 0; k < 12; k++) {
        const hit = await nextWild();
        if (hit.done != null) { if (!hit.done) wrong.push('never open: ' + (hit.dark || []).join(',')); break; }
        await page.waitForTimeout(150);
        const now = await page.evaluate(() => { const C = window.RTF_CAREER, V = C.wildOpen(RTF_CAREER_UI.state().cur), e = document.querySelector('#cr-go-wild'); window.__calls.length = 0; return e ? { badge: (e.querySelector('i') || {}).textContent || '', left: V.left, h: e.getBoundingClientRect().height, people: !!document.querySelector('#cr-go-people'), money: !!document.querySelector('#cr-go-money') } : null; });
        if (!firstNow) { firstNow = now; ok(now && now.h >= 44 && now.people && now.money && now.badge === String(now.left), `${tag}: Now has a Wild side button beside People and Money, at least 44px tall, counting the nights left this year (${now ? now.badge + ' for ' + now.left : 'no button'})`); }
        const seen = (a) => page.evaluate((a) => { window.__wb.seen[a] = 1; const x = document.querySelector('#cr-sheet-x'); if (x && !document.querySelector('#cr-sheet').hidden) x.click(); }, a);
        if (!(await tryPress('#cr-go-wild'))) { wrong.push(hit.id + ': no Wild side button'); await seen(hit.id); continue; }
        await page.waitForTimeout(260);
        const S = await wild();
        if (!wildOk(S)) sheetBad.push(hit.id + ': ' + JSON.stringify(S).slice(0, 260));
        if (!(await tryPress('#cr-sheet [data-wact="' + hit.id + '"]'))) { wrong.push(hit.id + ': its row could not be tapped'); await seen(hit.id); continue; }
        await page.waitForTimeout(200);
        /* the stake, three ways: a preset, the plus button, the slider's keys */
        if (hit.amt) {
          const how = way++ % 3;
          if (how === 0) await tryPress('#cr-sheet [data-amt="half"]');
          else if (how === 1) { for (let j = 0; j < 4; j++) await tryPress('#cr-amt-up'); }
          else { await page.focus('#cr-amt-in'); for (let j = 0; j < 9; j++) await page.keyboard.press('ArrowRight'); }
          await page.waitForTimeout(80);
        }
        const D = await page.evaluate((id) => { const C = window.RTF_CAREER, L = RTF_CAREER_UI.state().cur, V = C.wildOpen(L), a = V.acts.find((x) => x.id === id), sh = document.querySelector('#cr-sheet'), go = sh.querySelector('#cr-wd-go'), g = go.getBoundingClientRect(), inp = sh.querySelector('#cr-amt-in'), text = sh.querySelector('.k-sheet').textContent;
          return { h: (sh.querySelector('#cr-wd-dh') || {}).textContent === a.name, blurb: text.includes(a.blurb), cost: a.amt ? text.includes(C.money(a.min)) : !a.cost || text.includes(C.money(a.cost)), bank: text.includes(C.money(L.cash)), nights: text.includes(V.left + ' of ' + V.of),
            goOn: !go.disabled && g.height >= 44 && g.top >= 0 && g.bottom <= innerHeight + 0.5, go: go.textContent, amt: inp ? { v: +inp.value, min: +inp.min, max: +inp.max, shown: sh.querySelector('#cr-amt-v').textContent, wantMin: a.min, cash: L.cash, engMax: a.max } : null }; }, hit.id);
        if (!D.h || !D.blurb || !D.cost || !D.bank || !D.nights || !D.goOn) decBad.push(hit.id + ': ' + JSON.stringify(D).slice(0, 200));
        if (hit.amt && !(D.amt && D.amt.min === D.amt.wantMin && D.amt.max <= D.amt.cash + 1e-9 && D.amt.max <= D.amt.engMax + 1e-9 && D.amt.v > D.amt.min && D.amt.v <= D.amt.max && D.go.includes(D.amt.shown))) decBad.push(hit.id + ': the stake picker ' + JSON.stringify(D.amt));
        await tryPress('#cr-wd-go');
        await page.waitForTimeout(280);
        const A = await page.evaluate(() => { const C = window.RTF_CAREER, L = RTF_CAREER_UI.state().cur, sh = document.querySelector('#cr-sheet'), card = document.querySelector('#cr-card');
          return { calls: window.__calls.filter((c) => c.f === 'wild'), hidden: sh.hidden, pending: L.pending.length ? L.pending[0].id : null, heavy: !!card && card.classList.contains('cr-heavy'), nowRes: (document.querySelector('#cr-stage .cr-result .k-what') || {}).textContent || null,
            saved: (() => { try { const s = JSON.parse(localStorage.getItem('rtf.life.v1')); return !!(s && s.cur && s.cur.wild && s.cur.wild.n === L.wild.n && s.cur.cash === L.cash); } catch (e) { return false; } })() }; });
        const c = A.calls[0];
        if (A.calls.length === 1 && c.id === hit.id && c.ok && (hit.amt ? D.amt && Math.abs(c.amt - D.amt.v) < 1e-9 && c.amt <= c.cash : c.amt == null)) tapped[hit.id] = 1;
        else wrong.push(hit.id + ': the tap called ' + JSON.stringify(A.calls).slice(0, 160));
        if (c && c.ok) {
          if (c.card) { if (!A.hidden || !A.pending || !A.saved || A.nowRes !== c.text) afterBad.push(hit.id + ' (a card): ' + JSON.stringify(A).slice(0, 200)); }
          else {
            const S2 = await wild();
            if (!wildOk(S2) || S2.res !== c.text || !same(S2.more, c.more || []) || S2.left !== (hit.left - 1) + ' of ' + S2.wantLeft.split(' of ')[1] || !A.saved) afterBad.push(hit.id + ': ' + JSON.stringify({ ok: wildOk(S2), res: S2 && S2.res, text: c.text, left: S2 && S2.left, saved: A.saved }).slice(0, 220));
          }
        }
        await seen(hit.id);
      }
      const allW = await page.evaluate(() => window.RTF_CAREER.WILD_KEYS.slice());
      const darkW = allW.filter((a) => !tapped[a]);
      ok(allW.length >= 5 && !darkW.length, `${tag}: every night on the wild side is reached by tapping Wild side, the night and its button (${allW.length - darkW.length} of ${allW.length}${darkW.length ? '; not tapped: ' + darkW.join(', ') : ''})`);
      ok(!wrong.length, `${tag}: a tap is C.wildAct with that night, once, and a stake is the amount the picker shows, never more than the bank (${wrong.slice(0, 2).join(' | ') || 'every one'})`);
      ok(!sheetBad.length, `${tag}: the sheet is C.wildOpen: the nights left, tonight's choices with a closed one saying why, each habit's level, the gambling net, the league's heat, games owed and the record (${sheetBad.slice(0, 1).join(' | ') || 'every sheet'})`);
      ok(!decBad.length, `${tag}: a night opens one decision with the engine's price or least stake, the bank and the nights left on it, and a button on screen (${decBad.slice(0, 1).join(' | ') || 'every one'})`);
      ok(!afterBad.length, `${tag}: after a night the sheet shows what happened in the engine's words with one night fewer, and the career is saved (${afterBad.slice(0, 1).join(' | ') || 'every night'})`);
      /* hooked, sitting out, games owed, no nights left: said, in the engine's numbers */
      {
        const hk = await page.evaluate(() => {
          const C = window.RTF_CAREER, E = window.RTF_ENGINE;
          for (let i = 0; i < 200; i++) {
            const L = C.newLife({ seed: 'hook' + i, league: window.__lg, start: 'draft' }), r = E.createSeededRNG(E.hashSeed('hk' + i));
            let g = 0;
            while (!L.retired && g++ < 6000) {
              if (L.pending.length) { window.__ch.call(C, L, Math.floor(r() * L.pending[0].options.length)); continue; }
              const V = C.wildOpen(L);
              if (V && V.sitting && V.habits.some((x) => x.hooked) && V.record.length) { window.__show(L); return { until: V.sitting.until, since: V.habits.find((x) => x.hooked).since }; }
              const a = V && V.acts.find((x) => x.ok && (x.id === 'pills' || x.id === 'party' || x.id === 'bookie'));
              if (a) window.__wa.call(C, L, a.id, a.amt ? a.min : undefined); else C.step(L);
            }
          }
          return null;
        });
        await page.waitForTimeout(150);
        const nowSit = await page.evaluate(() => (document.querySelector('#cr-now-sit') || {}).textContent || '');
        await tryPress('#cr-go-wild'); await page.waitForTimeout(260);
        const S = await wild();
        const red = await page.evaluate(() => { const e = document.querySelector('#cr-sheet .cr-wd-hab.is-hooked'), o = document.querySelector('#cr-sheet .cr-wd-hab:not(.is-hooked)'); return e && o ? { a: getComputedStyle(e.querySelector('.cr-wd-bar i')).backgroundColor, b: getComputedStyle(o.querySelector('.cr-wd-bar i')).backgroundColor, text: e.textContent } : null; });
        ok(hk && wildOk(S) && nowSit.includes(String(hk.until)) && S.sit.includes(String(hk.until)) && red && red.a !== red.b && red.text.includes(String(hk.since)), `${tag}: a habit that has hold of him is a different colour and says since when, and a man sitting out is told so on Now and on the sheet, to the engine's game ("${nowSit}")`);
        const owe = await page.evaluate(() => { const C = window.RTF_CAREER, L = RTF_CAREER_UI.state().cur; document.querySelector('#cr-sheet-x').click(); L.season.ban = null; L.wild.susp = 7; L.wild.n = C.WILD_MAX; RTF_CAREER_UI.paintPress({ beats: [], result: null }); const V = C.wildOpen(L); return { owed: V.owed, left: V.left, now: (document.querySelector('#cr-now-sit') || {}).textContent || '', badge: !!document.querySelector('#cr-go-wild i') }; });
        await tryPress('#cr-go-wild'); await page.waitForTimeout(260);
        const S3 = await wild();
        const shut = await page.evaluate(() => { const b = [...document.querySelectorAll('#cr-sheet [data-wact]')]; return { n: b.length, why: b.every((e) => /no nights left/i.test((e.querySelector('.why') || {}).textContent || '')) }; });
        await tryPress('#cr-sheet [data-wact]'); await page.waitForTimeout(200);
        const dead = await page.evaluate(() => { const g = document.querySelector('#cr-wd-go'); window.__calls.length = 0; if (g) g.click(); return { off: !!g && g.disabled, calls: window.__calls.length }; });
        ok(owe.owed === 7 && owe.now.includes('7') && !owe.badge && wildOk(S3) && S3.owed === '7' && shut.n > 0 && shut.why && dead.off && dead.calls === 0, `${tag}: games owed next season are said on Now and on the sheet, and with the year's nights spent every night is closed, says so, and its button does nothing ("${owe.now}")`);
        await page.evaluate(() => { const x = document.querySelector('#cr-wd-back'); if (x) x.click(); const y = document.querySelector('#cr-sheet-x'); if (y) y.click(); });
      }
      /* the law and the league: a card, and a heavy one */
      {
        const hv = await page.evaluate(() => {
          const C = window.RTF_CAREER, E = window.RTF_ENGINE, out = {};
          for (let i = 0; i < 400 && (!out.wildarrest || !out.wildprobe); i++) {
            const L = C.newLife({ seed: 'law' + i, league: window.__lg, start: 'draft' }), r = E.createSeededRNG(E.hashSeed('law' + i));
            let g = 0;
            while (!L.retired && g++ < 5000) {
              if (L.pending.length) { const id = L.pending[0].id; if ((id === 'wildarrest' || id === 'wildprobe') && !out[id]) { out[id] = JSON.parse(JSON.stringify(L)); break; } window.__ch.call(C, L, Math.floor(r() * L.pending[0].options.length)); continue; }
              const V = C.wildOpen(L), a = V && V.acts.find((x) => x.ok && (x.id === (i % 2 ? 'bookie' : 'party')));
              if (a) window.__wa.call(C, L, a.id, a.amt ? a.min : undefined); else C.step(L);
            }
          }
          window.__law = out;
          return Object.keys(out);
        });
        const bad = [];
        for (const id of ['wildarrest', 'wildprobe']) {
          if (hv.indexOf(id) < 0) { bad.push(id + ': never dealt'); continue; }
          await page.evaluate((id) => { const C = window.RTF_CAREER, L = C.migrate(window.__law[id]); L.league = window.__lg; window.__show(L); }, id);
          await page.waitForTimeout(200);
          const c = await page.evaluate(() => { const L = RTF_CAREER_UI.state().cur, c = L.pending[0], e = document.querySelector('#cr-card'), plain = document.createElement('div'); const cs = getComputedStyle(e);
            return { heavy: e.classList.contains('cr-heavy'), eye: (e.querySelector('.cr-hveye') || {}).textContent || '', title: e.querySelector('#cr-card-h').textContent === c.title, opts: [...e.querySelectorAll('.cr-choice .cr-ol')].map((x) => x.textContent), want: c.options.map((o) => o.label),
              hints: [...e.querySelectorAll('.cr-choice')].every((x, i) => !c.options[i].hint || x.textContent.includes(c.options[i].hint)), edge: cs.getPropertyValue('--cr-edge').trim(), lights: getComputedStyle(e.querySelector('.cr-band'), '::after').height, wild: !!document.querySelector('#cr-go-wild'), small: [...e.querySelectorAll('.cr-choice')].filter((x) => x.getBoundingClientRect().height < 44).length }; });
          if (!c.heavy || !/arrest|investigation/i.test(c.eye) || !c.title || !same(c.opts, c.want) || !c.hints || c.edge !== '#ff5a4e' || !(parseFloat(c.lights) > 0) || c.wild || c.small) bad.push(id + ': ' + JSON.stringify(c).slice(0, 200));
          await page.evaluate(() => { window.__calls.length = 0; });
          await tryPress('#cr-card .cr-choice[data-i="1"]'); await page.waitForTimeout(450);
          const a = await page.evaluate(() => ({ calls: window.__calls.filter((x) => x.f === 'choose'), res: (document.querySelector('#cr-stage .cr-result .k-what') || {}).textContent || null, still: !!document.querySelector('#cr-card.cr-heavy') }));
          if (!(a.calls.length === 1 && a.calls[0].id === id && a.calls[0].i === 1 && a.res === a.calls[0].text && !a.still)) bad.push(id + ': the answer ' + JSON.stringify(a).slice(0, 160));
        }
        ok(!bad.length, `${tag}: an arrest and an investigation are cards with every answer the engine gives, and they read as heavy: a red edge, a bar of lights, a line that says what this is; an answer is C.choose and its result is shown (${bad.slice(0, 2).join(' | ') || 'both'})`);
      }
      ok((await side()) <= 0, `${tag}: the wild side scrolls nowhere sideways (${await side()}px)`);

      /* ── REPLAY: the ribbon, the life card, the shelf, the son ── */
      const life = await page.evaluate(() => {
        const C = window.RTF_CAREER;
        for (let i = 0; i < 200; i++) {
          const L = window.__play('son' + i, window.__bots.family);
          if (!L.retired || L.flags.died || L.flags.banned || C.sonsOf(L) < 1 || L.history.length < 6 || !C.laterOf(L).can) continue;
          const rb = C.ribbonOf(L), lc = C.lifeCard(L), fin = { verdict: L.final.verdict, score: L.final.score };
          const st = RTF_CAREER_UI.state(); st.cur = L; st.last = null; st.rest = null;
          window.__shared = []; window.RTF_PAGE.shareImage = (t, b) => { window.__shared.push({ t, size: b && b.size, type: b && b.type }); }; window.RTF_PAGE.shareText = (t) => { window.__shared.push({ t, size: 0 }); };
          RTF_CAREER_UI.finish();
          return { rb, lc, fin, sons: C.sonsOf(L), link: window.RTF_PAGE.SHARE_URL, keys: C.RIBBON_KEYS.slice(), names: C.RIBBON_KEYS.map((k) => C.RIBBONS[k].n), pts: C.totals(L).pts.toLocaleString('en-US'), age: L.age };
        }
        return null;
      });
      ok(!!life, `${tag}: found a finished life with a son to end through the page`);
      await page.waitForTimeout(350);
      const F = await page.evaluate(() => {
        const q = (s) => document.querySelector(s), r = (s) => { const e = q(s); return e ? e.getBoundingClientRect() : null; }, t = (s) => { const e = q(s); return e ? e.textContent : null; };
        const lc = q('#cr-lc'), st = JSON.parse(localStorage.getItem('rtf.life.v1'));
        return { rib: q('#cr-rib') ? { id: q('#cr-rib').getAttribute('data-rib'), n: t('#cr-rib .cr-rib-n'), l: t('#cr-rib .cr-rib-l'), top: r('#cr-rib').top, h: r('#cr-rib').height, fs: parseFloat(getComputedStyle(q('#cr-rib .cr-rib-n')).fontSize) } : null,
          v: r('.cr-final .v') ? { top: r('.cr-final .v').top, text: t('.cr-final .v') } : null,
          lc: lc ? { id: lc.querySelector('.cr-lc-rib').getAttribute('data-rib'), n: lc.querySelector('.cr-lc-rib b').textContent, l: lc.querySelector('.cr-lc-rib span').textContent, name: lc.querySelector('.cr-lc-n').textContent, v: lc.querySelector('.cr-lc-v').textContent, sub: lc.querySelector('.cr-lc-sub').textContent,
            stats: [...lc.querySelectorAll('.cr-lc-stats div')].map((e) => ({ k: e.querySelector('span').textContent, v: e.querySelector('b').textContent })), facts: [...lc.querySelectorAll('.cr-lc-facts li')].map((e) => e.textContent), l0: lc.getBoundingClientRect().left, r0: lc.getBoundingClientRect().right, cut: [...lc.querySelectorAll('b,li,h3')].filter((e) => e.scrollWidth > e.clientWidth + 1).length } : null,
          heir: r('#cr-heir') ? { top: r('#cr-heir').top, h: r('#cr-son').height, text: t('#cr-heir'), pro: !!q('#cr-son .cr-pro') } : null, share: r('#cr-share') ? r('#cr-share').top : null, again: r('#cr-again') ? r('#cr-again').top : null,
          later: q('#cr-later') ? { text: t('#cr-later'), pro: !!q('#cr-later .cr-pro'), h: r('#cr-later').height, box: t('#cr-ltbox') } : null,
          found: [...document.querySelectorAll('.cr-found .k-tag')].map((e) => e.textContent), vault: st.vault, rest: !!st.rest, lastRib: st.last && st.last.ribbon ? st.last.ribbon.id : null, hofRib: st.hof[0] && st.hof[0].ribbon ? st.hof[0].ribbon.id : null, arcRib: st.arc[0] ? st.arc[0].rib : null };
      });
      ok(life && F.rib && F.v && F.rib.id === life.rb.id && F.rib.n === life.rb.name && F.rib.l === life.rb.line && F.rib.top < F.v.top && F.rib.h > 0 && F.rib.fs >= 28 && F.v.text === life.fin.verdict, `${tag}: the ribbon is the headline of the end screen, above the verdict, and it is C.ribbonOf's name and line (${F.rib ? F.rib.n : 'no ribbon'} over "${F.v ? F.v.text : ''}")`);
      ok(life && F.lc && F.lc.id === life.lc.ribbon.id && F.lc.n === life.lc.ribbon.name && F.lc.l === life.lc.ribbon.line && F.lc.name === life.lc.name && F.lc.v === life.lc.verdict && same(F.lc.stats, life.lc.stats) && same(F.lc.facts, life.lc.facts) && F.lc.stats.length === 6 && F.lc.sub.includes('#' + life.lc.num) && F.lc.sub.includes(life.lc.from + '-' + life.lc.to), `${tag}: the life card is C.lifeCard: the ribbon, the name, the verdict, the six tiles and every line, figure for figure (${F.lc ? F.lc.stats.map((x) => x.v).join(' ') : 'no card'})`);
      ok(F.lc && F.lc.l0 >= 0 && F.lc.r0 <= w + 0.5 && !F.lc.cut && (await side()) <= 0, `${tag}: the life card fits the screen, nothing on it cut, and the end screen scrolls nowhere sideways`);
      ok(life && F.vault['b:' + life.rb.id] && F.lastRib === life.rb.id && F.hofRib === life.rb.id && F.arcRib === life.rb.id && F.found.indexOf('Ribbon: ' + life.rb.name) >= 0, `${tag}: the ribbon is kept in the Vault the way an ending is (b:${life ? life.rb.id : ''}), on the Hall card and the career's entry, and the end screen says it is new`);
      ok(life && F.heir && F.share !== null && F.heir.top < F.share && F.heir.top < F.again && F.heir.h >= 44 && F.heir.pro && F.heir.text.includes(life.pts) && /play on as your son/i.test(F.heir.text), `${tag}: a man with a son is offered "Play on as your son" above Share and New career, marked Pro for a free player, with his father's points on it (${life ? life.pts : ''})`);
      /* share: the text is the engine's, and the picture is the card */
      {
        await page.evaluate(() => { window.__shared.length = 0; });
        /* ONE SHARE (2026-12-21): the card's own "Share this card" sent the same
           picture and words as the end screen's Share, so it is gone */
        const dup = await page.evaluate(() => !!document.querySelector('#cr-lc-share'));
        await tryPress('#cr-share'); await page.waitForTimeout(500);
        const sh = await page.evaluate(() => { const cv = RTF_CAREER_UI.drawLife(), d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data, set = {}; for (let i = 0; i < d.length; i += 4 * 97) set[d[i] + ',' + d[i + 1] + ',' + d[i + 2]] = 1;
          /* nothing drawn runs into the card's side margins: every line, the
             ribbon's own included, stays inside its card (above the frame's
             bottom edge at 736) */
          const W = cv.width, bad = [];
          for (let y = 300; y < 732; y++) for (const x0 of [21, W - 38]) for (let x = x0; x < x0 + 17; x++) { const i = (y * W + x) * 4; if (d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114 > 170) { bad.push(y); break; } }
          return { list: window.__shared.slice(), w: cv.width, h: cv.height, colors: Object.keys(set).length, text: RTF_CAREER_UI.lifeShareText(), spill: [...new Set(bad.map((y) => Math.floor(y / 10) * 10))] }; });
        const wantT = life ? life.lc.text + '\nLive your own NBA life: ' + life.link : '';
        ok(life && !dup && sh.list.length === 1 && sh.list.every((x) => x.t === wantT && x.size > 1000 && x.type === 'image/png') && sh.text === wantT && sh.w === 540 && sh.h === 756 && sh.colors >= 12 && !DASH.test(wantT), `${tag}: Share on the end screen shares C.lifeCard's text with the link and a picture of the card, 540 by 756 and drawn, and the card carries no second Share that sends the same (${sh.list.length} shares, ${sh.colors} colours${dup ? ', a second Share button' : ''})`);
        ok(sh.spill.length === 0, `${tag}: every line drawn on the shared life card, the ribbon's line included, stays inside the card (${sh.spill.length ? 'text in the side margin at y ' + sh.spill.join(', ') : 'none past the margin'})`);
      }
      /* the son and the rest of his life are Pro's: a free player sees both and gets the sheet */
      {
        await tryPress('#cr-son'); await page.waitForTimeout(250);
        const a = { sheet: await proSheet(), final: await page.evaluate(() => !!document.querySelector('.cr-final') && !document.querySelector('#cr-go')) };
        await shutPro();
        ok(a.sheet && a.final, `${tag}: a free player who taps the son gets the Pro sheet and stays on the end screen`);
        await page.evaluate(() => { window.__calls.length = 0; });
        await tryPress('#cr-later'); await page.waitForTimeout(250);
        const l = { sheet: await proSheet(), calls: await page.evaluate(() => window.__calls.filter((c) => c.f === 'start' || c.f === 'later').length), on: await page.evaluate(() => window.RTF_CAREER.laterOf(RTF_CAREER_UI.state().rest).on), view: await page.evaluate(() => !!document.querySelector('#cr-lt')) };
        await shutPro();
        ok(F.later && /live the rest of his life/i.test(F.later.text) && F.later.pro && F.later.h >= 44 && F.later.box.includes(String(life.age)) && F.rest && l.sheet && l.calls === 0 && !l.on && !l.view, `${tag}: a retired man is offered "Live the rest of his life", marked Pro; a free player who taps it gets the Pro sheet and the life is not started`);
      }
      /* the Vault's ribbon shelf */
      {
        await page.evaluate(() => RTF_CAREER_UI.openVault()); await page.waitForTimeout(250);
        const V = await page.evaluate(() => { const st = RTF_CAREER_UI.state(), li = [...document.querySelectorAll('#cr-ribshelf [data-rib]')];
          return { ids: li.map((e) => e.getAttribute('data-rib')).sort(), got: li.filter((e) => e.classList.contains('got')).map((e) => e.getAttribute('data-rib')), named: li.every((e) => e.querySelector('.n').textContent === window.RTF_CAREER.RIBBONS[e.getAttribute('data-rib')].n),
            lines: li.every((e) => e.classList.contains('got') === !!e.querySelector('small') && (!e.querySelector('small') || e.querySelector('small').textContent === window.RTF_CAREER.RIBBONS[e.getAttribute('data-rib')].line)),
            n: (document.querySelector('#cr-rib-n') || {}).textContent, have: Object.keys(st.vault).filter((k) => k.slice(0, 2) === 'b:').map((k) => k.slice(2)), first: li[0] && li[0].classList.contains('got'), small: li.filter((e) => e.getBoundingClientRect().height < 40).length,
            sum: document.querySelector('.cr-vsum').textContent, tot: Object.keys(st.vault).length, entry: (document.querySelector('.cr-ribshelf') || {}).offsetHeight > 0 }; });
        const sw = await side();
        await page.evaluate(() => document.querySelector('[data-vtab="careers"]').click()); await page.waitForTimeout(150);
        const ent = await page.evaluate(() => (document.querySelector('.cr-aentry') || {}).textContent || '');
        ok(life && same(V.ids, life.keys.slice().sort()) && V.ids.length >= 26 && same(V.got.slice().sort(), V.have.slice().sort()) && V.got.indexOf(life.rb.id) >= 0 && V.named && V.lines && V.n === V.have.length + ' of ' + life.keys.length && V.first && !V.small && sw <= 0 && V.sum.includes(String(V.tot)) && ent.includes(life.rb.name), `${tag}: the Vault has a ribbon shelf: every ribbon the engine has, named, the found ones lit first with their line, "${V.n}", counted in what is found, and the career's entry says its ribbon`);
        await page.evaluate(() => document.querySelector('#cr-vback').click()); await page.waitForTimeout(150);
      }

      /* ── LIFE AFTER BASKETBALL (Pro) ── */
      {
        await page.evaluate(() => { window.RTF_MODES_UI.proOpen = () => true; window.__calls.length = 0; window.scrollTo(0, 0); });
        await tryPress('#cr-later'); await page.waitForTimeout(350);
        const lt = () => page.evaluate(() => { const C = window.RTF_CAREER, R = RTF_CAREER_UI.state().rest, q = (s) => { const e = document.querySelector(s); return e ? e.textContent : null; };
          if (!R || !document.querySelector('#cr-lt')) return null;
          const V = C.laterOf(R), m = (x) => x < 0 ? '-' + C.money(-x) : C.money(x), go = document.querySelector('#cr-lt-go'), g = go ? go.getBoundingClientRect() : null, c = R.pending[0] || null;
          return { on: V.on, age: q('#cr-lt-age') === String(V.age), title: q('#cr-lt-title') === V.title, pay: q('#cr-lt-pay') === m(V.pay), cash: q('#cr-lt-cash') === m(V.cash), worth: q('#cr-lt-worth') === m(V.worth), health: q('#cr-lt-health') === String(V.health), ageN: V.age,
            go: go ? { text: go.textContent, h: g.height, seen: g.top >= 0 && g.bottom <= innerHeight + 0.5, step: typeof V.next === 'string' && V.next.length > 5 && q('#cr-lt-next') === V.next, life: !V.life || q('#cr-lt-life') === V.life + '.' } : null, card: c ? { title: q('#cr-pgcard #cr-card-h') === c.title, opts: same2([...document.querySelectorAll('#cr-pgcard .cr-choice .cr-ol')].map((e) => e.textContent), c.options.map((o) => o.label)), small: [...document.querySelectorAll('#cr-pgcard .cr-choice')].filter((e) => e.getBoundingClientRect().height < 44).length, n: c.options.length } : null,
            ppl: (() => { const b = document.querySelector('#cr-lt-people'), i = b && b.querySelector('i'), open = C.peopleOpen(R).length; return { there: !!b, badge: i ? i.textContent : '', want: open ? String(C.bondsLeft(R)) : '', open, h: b ? b.getBoundingClientRect().height : 0 }; })(),
            noCard: !document.querySelector('#cr-pgcard'), feed: [...document.querySelectorAll('#cr-lt-feed li')].map((e) => e.textContent), res: q('.cr-lt-res .k-what'), shell: getComputedStyle(document.querySelector('#cr-shell') || document.body).display, tabs: !!document.querySelector('#s-car.cr-app'), saved: (() => { try { const s = JSON.parse(localStorage.getItem('rtf.life.v1')); return !!(s.rest && s.rest.later && s.rest.age === R.age && s.rest.later.n === R.later.n); } catch (e) { return false; } })() };
          function same2(a, b){ return JSON.stringify(a) === JSON.stringify(b); }
        });
        const figs = (S) => S && S.on && S.age && S.title && S.pay && S.cash && S.worth && S.health;
        const S0 = await lt();
        const st0 = await page.evaluate(() => window.__calls.filter((c) => c.f === 'start'));
        ok(figs(S0) && st0.length === 1 && st0[0].ok && S0.saved && !S0.tabs && S0.go && S0.go.h >= 44 && S0.go.seen && S0.go.step && S0.go.life && S0.noCard, `${tag}: with Pro the same button is C.laterStart, once: a screen with no tabs, his age, what he is called and what it pays, his family, cash, net worth and health, all C.laterOf's, and one main button that says how many years a press is, in the engine's words`);
        /* HIS PEOPLE (the later life's open list): a button by Age up carries
           C.bondsLeft as its badge, opens the career's People list on exactly
           the people C.peopleOpen lists, an act taken by tapping is
           C.personAct and is saved, and the button closes back to his life. */
        {
          const P0 = S0 && S0.ppl;
          ok(P0 && P0.open > 0 && P0.there && P0.badge === P0.want && P0.h >= 44, `${tag}: the later life has a People button by Age up, carrying C.bondsLeft as its badge, the way Now does (${P0 ? P0.badge + ' of ' + P0.want + ', ' + P0.open + ' people' : 'no screen'})`);
          await tryPress('#cr-lt-people'); await page.waitForTimeout(250);
          const L1 = await page.evaluate(() => { const C = window.RTF_CAREER, R = RTF_CAREER_UI.state().rest, open = C.peopleOpen(R);
            const rows = [...document.querySelectorAll('#cr-ltpp [data-person]')].map((e) => e.getAttribute('data-person'));
            const any = [...document.querySelectorAll('#cr-ltpp .cr-ppt b, #cr-ltpp .cr-ppl b')].map((e) => e.textContent);
            return { panel: !!document.querySelector('#cr-ltpp'), go: !!document.querySelector('#cr-lt-go'), rows, open: open.map((p) => p.id), names: any, want: open.map((p) => p.n), groups: open.map((p) => p.group), real: open.filter((p) => C.realMan(R, p.n)).length,
              left: (document.querySelector('#cr-ltpp #cr-pp-left') || {}).textContent, leftWant: C.bondsLeft(R) + ' of ' + C.BOND_MAX,
              per: C.bondsPeriod ? C.bondsPeriod(R) : null, head: (document.querySelector('#cr-ltpp #cr-pp-head p') || {}).textContent || '', all: (document.querySelector('#cr-ltpp') || {}).textContent || '' }; });
          ok(L1.panel && !L1.go && L1.rows.length > 0 && same(L1.rows, L1.open) && same(L1.names, L1.want) && L1.groups.every((g) => /^(family|friend|partner|foe)$/.test(g)) && !L1.real && L1.left === L1.leftWant, `${tag}: it opens the career's People list, and every person on it is one C.peopleOpen lists, in its order, nobody else (${L1.rows.length} people, ${L1.left})`);
          await page.evaluate(() => { const C = window.RTF_CAREER, pa = window.__paO = C.personAct; window.__pa = []; C.personAct = function(L, pid, aid){ const r = pa.apply(this, arguments); window.__pa.push({ pid, aid, ok: !!r, text: r ? r.text : null }); return r; }; });
          const pick = await page.evaluate(() => { const C = window.RTF_CAREER, R = RTF_CAREER_UI.state().rest; for (const p of C.peopleOpen(R)) { const a = p.acts.filter((x) => x.ok && !x.cost)[0] || p.acts.filter((x) => x.ok)[0]; if (a) return { pid: p.id, aid: a.id, rel: R.people[p.id].rel, n: (R.flags.bonds && R.flags.bonds.y === R.year) ? R.flags.bonds.n : 0 }; } return null; });
          let A = null;
          if (pick) {
            await tryPress('#cr-ltpp [data-person="' + pick.pid + '"]'); await page.waitForTimeout(250);
            const sheet = await page.evaluate(() => { const s = document.querySelector('#cr-sheet'); return !!s && !s.hidden && !!s.querySelector('#cr-pp-h'); });
            L1.time = await page.evaluate(() => (document.querySelector('#cr-sheet .cr-pp-time') || {}).textContent || '');
            await tryPress('#cr-sheet [data-pact="' + pick.aid + '"]'); await page.waitForTimeout(300);
            A = await page.evaluate((pk) => { const R = RTF_CAREER_UI.state().rest, st = JSON.parse(localStorage.getItem('rtf.life.v1')), sv = st.rest || {};
              return { calls: window.__pa.slice(), n: R.flags.bonds && R.flags.bonds.y === R.year ? R.flags.bonds.n : 0, who: !!(R.flags.bonds && R.flags.bonds.who[pk.pid]), saved: !!(sv.flags && sv.flags.bonds && sv.flags.bonds.n === R.flags.bonds.n && sv.flags.bonds.who[pk.pid] && sv.people[pk.pid].rel === R.people[pk.pid].rel),
                res: (document.querySelector('#cr-ltpp .cr-result .k-what') || {}).textContent, done: (document.querySelector('#cr-ltpp [data-person="' + pk.pid + '"] .cr-ppdone') || {}).textContent || '', panel: !!document.querySelector('#cr-ltpp'), left: (document.querySelector('#cr-ltpp #cr-pp-left') || {}).textContent, leftWant: window.RTF_CAREER.bondsLeft(R) + ' of ' + window.RTF_CAREER.BOND_MAX }; }, pick);
            A.sheet = sheet;
          }
          ok(pick && A && A.sheet && A.calls.length === 1 && A.calls[0].pid === pick.pid && A.calls[0].aid === pick.aid && A.calls[0].ok && A.n === pick.n + 1 && A.who && A.saved && A.res === A.calls[0].text && A.panel && A.left === A.leftWant, `${tag}: a person's sheet takes an act by tapping: it is C.personAct, once, the engine holds one fewer act and the person as done, it is saved, and the receipt is the engine's words (${A ? A.left : 'no act'})`);
          /* the acts are counted over four years here, and the screen says so in C.bondsPeriod's words */
          {
            const per = L1.per, these = 'these ' + per;
            ok(per && per !== 'year' && L1.head === L1.leftWant + ' left ' + these + '. One a person.' && (L1.time || '').indexOf(L1.leftWant + ' left ' + these + '.') === 0 && A && A.done === 'Done ' + these && !/this year|each year/.test(L1.all + (L1.time || '') + A.done), `${tag}: the People list and sheet count the acts over C.bondsPeriod, not a year ("${L1.head}", "${A ? A.done : ''}")`);
          }
          await tryPress('#cr-ltpp-x'); await page.waitForTimeout(250);
          const B = await lt();
          ok(B && B.go && B.ppl.there && B.ppl.badge === B.ppl.want && !(await page.evaluate(() => !!document.querySelector('#cr-ltpp'))), `${tag}: it closes back to his life, the badge now ${B ? B.ppl.badge : '?'}, C.bondsLeft's`);
          await page.evaluate(() => { if (window.__paO) window.RTF_CAREER.personAct = window.__paO; });
        }
        const bad = [], seenCards = {};
        let presses = 0, cards = 0, over = null;
        for (let i = 0; i < 120 && !over; i++) {
          const S = await lt();
          if (!S) { bad.push('the screen went away at ' + i); break; }
          if (!figs(S)) bad.push('figures at ' + i);
          if (S.card ? S.ppl.there : (S.ppl.there !== S.ppl.open > 0 || S.ppl.badge !== S.ppl.want)) bad.push('people button at ' + i + ': ' + JSON.stringify(S.ppl));
          await page.evaluate(() => { window.__calls.length = 0; });
          if (S.card) {
            if (!S.card.title || !S.card.opts || S.card.small || S.go) bad.push('card at ' + i + ': ' + JSON.stringify(S.card));
            const pick = i % S.card.n;
            await page.waitForTimeout(340);
            if (!(await tryPress('#cr-pgcard .cr-choice[data-i="' + pick + '"]'))) { bad.push('a card answer could not be tapped'); break; }
            await page.waitForTimeout(160);
            const a = await page.evaluate(() => window.__calls.slice()), S2 = await lt();
            if (!(a.length === 1 && a[0].f === 'choose' && a[0].id === 'later' && a[0].i === pick && a[0].ok && S2 && S2.res === a[0].text && S2.saved)) bad.push('answer at ' + i + ': ' + JSON.stringify(a).slice(0, 120));
            cards++;
          } else {
            await page.waitForTimeout(340);
            if (!(await tryPress('#cr-lt-go'))) { bad.push('the button could not be tapped'); break; }
            await page.waitForTimeout(160);
            const a = await page.evaluate(() => window.__calls.slice());
            if (!(a.length === 1 && a[0].f === 'later' && a[0].ok)) { bad.push('press at ' + i + ': ' + JSON.stringify(a).slice(0, 120)); break; }
            presses++;
            if (a[0].over) { over = a[0]; break; }
            const S2 = await lt();
            if (!S2 || !same(S2.feed, a[0].beats) || !S2.saved || S2.ageN !== S.ageN + (await page.evaluate(() => window.RTF_CAREER.LATER_STEP))) bad.push('after press ' + presses + ': feed ' + JSON.stringify(S2 && S2.feed).slice(0, 100));
          }
        }
        ok(!bad.length && presses >= 3 && cards >= 1, `${tag}: one press is C.laterAge, once: the years go by, the beats are the feed, every figure moves with the engine, a card the years deal is answered as a card, C.choose with that answer, and while it waits there is no People button (${presses} presses, ${cards} cards${bad.length ? '; ' + bad.slice(0, 2).join(' | ') : ''})`);
        await page.waitForTimeout(400);
        const E2 = await page.evaluate(() => { const q = (s) => { const e = document.querySelector(s); return e ? e.textContent : null; }, lc = document.querySelector('#cr-lt-lc'), st = JSON.parse(localStorage.getItem('rtf.life.v1'));
          return { end: !!document.querySelector('#cr-lt-end'), line: q('#cr-lt-line'), rib: q('#cr-lt-rib .cr-rib-n'), ribL: q('#cr-lt-rib .cr-rib-l'), facts: lc ? [...lc.querySelectorAll('.cr-lc-facts li')].map((e) => e.textContent) : null, stats: lc ? [...lc.querySelectorAll('.cr-lc-stats div')].map((e) => ({ k: e.querySelector('span').textContent, v: e.querySelector('b').textContent })) : null,
            rest: st.rest, later: st.last.later, verdict: st.last.verdict, score: st.last.score, vault: st.vault, hofRib: st.hof[0].ribbon.id, go: !!document.querySelector('#cr-lt-go'), ppl: !!document.querySelector('#cr-lt-people, #cr-ltpp') }; });
        ok(over && over.of && E2.end && E2.line === over.of.line && !!E2.line && E2.rib === over.rb.name && E2.ribL === over.rb.line && same(E2.facts, over.lc.facts) && same(E2.stats, over.lc.stats) && !E2.go && !E2.ppl && !DASH.test(E2.line), `${tag}: when it ends there is one last page, with no People button: the engine's last line, the ribbon the whole life earned and the life card, read again off the life ("${E2.line}")`);
        ok(over && E2.rest === null && E2.later && E2.later.line === over.of.line && E2.verdict === life.fin.verdict && E2.score === life.fin.score && E2.vault['b:' + over.rb.id] && E2.hofRib === over.rb.id, `${tag}: the life is kept on his card and leaves the slot, a new ribbon goes in the Vault, and the Hall verdict and score are the ones the career ended with`);
        await page.evaluate(() => { window.__shared.length = 0; });
        await tryPress('#cr-lt-share'); await page.waitForTimeout(500);
        const sh2 = await page.evaluate(() => window.__shared.slice());
        await tryPress('#cr-lt-card'); await page.waitForTimeout(250);
        const back = await page.evaluate(() => ({ final: !!document.querySelector('.cr-final'), said: (document.querySelector('#cr-lt-said') || {}).textContent, btn: (document.querySelector('#cr-later') || {}).textContent || '', rib: (document.querySelector('#cr-rib .cr-rib-n') || {}).textContent }));
        ok(over && sh2.length === 1 && sh2[0].t.indexOf(over.lc.text) === 0 && back.final && back.said === over.of.line && /last page/i.test(back.btn) && back.rib === over.rb.name, `${tag}: the last page shares the life card as it now reads, and his Hall card carries the last line and the way back to the page`);
      }

      /* ── GONE TOO SOON ── */
      {
        const gone = await page.evaluate(() => {
          const C = window.RTF_CAREER;
          for (let i = 0; i < 400; i++) {
            const L = window.__play('gone' + i, window.__bots.gone);
            if (!L.flags.died || L.history.length < 3) continue;
            const o = { rb: C.ribbonOf(L), age: L.age, y: L.flags.died, can: C.laterOf(L).can, sons: C.sonsOf(L), after: L.final.after, blurb: L.final.blurb };
            const st = RTF_CAREER_UI.state(); st.cur = L; st.last = null; st.rest = null;
            RTF_CAREER_UI.finish();
            return o;
          }
          return null;
        });
        await page.waitForTimeout(300);
        const G = await page.evaluate(() => { const q = (s) => document.querySelector(s), st = JSON.parse(localStorage.getItem('rtf.life.v1')), card = q('#cr-gone');
          return { card: !!card, h: (q('#cr-end-h') || {}).textContent, rib: (q('#cr-rib') || { getAttribute: () => '' }).getAttribute('data-rib'), when: (q('#cr-gone-when') || {}).textContent || '', rays: !!q('.cr-final .cr-rays'), foil: !!q('.cr-final .cr-foil'), gold: !!q('.cr-final.k-gold'), later: !!q('#cr-later'), rest: st.rest, text: card ? card.textContent : '', epi: (q('.cr-epi') || {}).textContent || '', son: !!q('#cr-heir'),
            fig: card && card.querySelector('.rtf-baller') ? getComputedStyle(card.querySelector('.rtf-baller')).filter : '', scene: !!document.querySelector('.sc-root:not([hidden]), #rtf-scene:not([hidden])') }; });
        ok(gone && G.card && /gone too soon/i.test(G.h) && G.rib === 'gone' && gone.rb.id === 'gone' && G.when.includes(String(gone.y)) && G.when.includes('Age ' + gone.age) && !G.rays && !G.foil && !G.gold && /grayscale/.test(G.fig) && !G.text.includes(gone.blurb) && G.epi.includes(gone.after), `${tag}: a man who died young has his own end: the Gone too soon ribbon, the year and his age, no gold, no rays, no foil, the figure greyed, and the verdict's quip left off (${G.when})`);
        ok(gone && !gone.can && !G.later && G.rest === null && G.son === (gone.sons > 0), `${tag}: he has no life after basketball to live: no offer, nothing kept behind the card, and a son is still offered when he left one`);
      }

      /* ── A CHILDHOOD (Pro) ── */
      {
        await page.evaluate(() => { localStorage.removeItem('rtf.life.v1'); window.RTF_MODES_UI.proOpen = () => true; RTF_CAREER_UI.open(); });
        await page.waitForSelector('#cr-go');
        await tryPress('[data-bstep="start"]'); await tryPress('[data-start="kid"]'); await page.waitForTimeout(150);
        const pv = await page.evaluate(() => ({ on: document.querySelector('[data-start="kid"]').getAttribute('aria-pressed'), go: document.querySelector('#cr-go').textContent, pro: !!document.querySelector('[data-start="kid"] .cr-pro') }));
        await page.evaluate(() => { window.__calls.length = 0; });
        await press('#cr-go'); await page.waitForTimeout(300);
        const kid = () => page.evaluate(() => { const C = window.RTF_CAREER, L = RTF_CAREER_UI.state().cur, K = C.kidOf(L), c = L.pending[0], q = (s) => document.querySelector(s), root = q('#s-car'), opts = [...document.querySelectorAll('.cr-kid-o')], sh = q('#cr-shell');
          if (L.stage !== 'kid' || !q('#cr-kid')) return null;
          const age = q('#cr-kid-age');
          return { i: K.i, of: K.of, age: age.textContent === String(K.age), ageSize: parseFloat(getComputedStyle(age).fontSize), dots: document.querySelectorAll('#cr-kid-dots i').length, done: document.querySelectorAll('#cr-kid-dots i.done').length, tag: q('#cr-kid-tag').textContent === c.scene, title: q('#cr-card-h').textContent === c.title, text: !c.text || q('.cr-kid-x').textContent === c.text,
            opts: JSON.stringify(opts.map((e) => e.querySelector('b').textContent)) === JSON.stringify(c.options.map((o) => o.label)), hints: opts.every((e, j) => !c.options[j].hint || e.textContent.includes(c.options[j].hint)), n: opts.length, small: opts.filter((e) => e.getBoundingClientRect().height < 44).length, seen: opts.every((e) => { const r = e.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight + 0.5; }),
            chrome: { shell: sh ? getComputedStyle(sh).display : 'none', app: root.classList.contains('cr-app'), meters: !!q('#s-car .k-meters'), next: !!q('#cr-next'), tabs: !!q('#s-car .cr-tabs'), money: /\$\d/.test(q('#cr-kid').textContent), ovr: /OVR/.test(q('#cr-kid').textContent), moves: !!q('#cr-off'), life: !!q('#cr-go-wild') || !!q('#cr-go-money') },
            then: (q('#cr-kid-then') || {}).textContent || null, side: document.documentElement.scrollWidth - innerWidth, saved: (() => { try { const s = JSON.parse(localStorage.getItem('rtf.life.v1')); return s.cur.stage === 'kid' && s.cur.kid.i === K.i; } catch (e) { return false; } })() }; });
        const K0 = await kid();
        const clean = (S) => S && S.chrome.shell === 'none' && !S.chrome.app && !S.chrome.meters && !S.chrome.next && !S.chrome.tabs && !S.chrome.money && !S.chrome.ovr && !S.chrome.moves && !S.chrome.life;
        ok(pv.on === 'true' && !pv.pro && /day one/i.test(pv.go) && K0 && K0.i === 0 && K0.saved, `${tag}: with Pro, From birth is chosen and the start button starts a life at its first page (start: 'kid')`);
        ok(clean(K0) && K0.ageSize >= 80, `${tag}: a childhood has no app around it: no bar, no tabs, no meters, no money, no overall, no moves, and the age is the biggest thing on the page (${K0 ? K0.ageSize : 0}px)`);
        const kbad = [], picks = [];
        let pages = 0;
        for (let i = 0; i < 12; i++) {
          const S = await kid();
          if (!S) break;
          if (!S.age || S.dots !== S.of || S.done !== S.i || !S.tag || !S.title || !S.text || !S.opts || !S.hints || S.small || !S.seen || S.side > 0 || !clean(S) || !S.saved) kbad.push('page ' + S.i + ': ' + JSON.stringify(S).slice(0, 240));
          const pick = (i * 2 + 1) % S.n;
          await page.evaluate(() => { window.__calls.length = 0; });
          await page.waitForTimeout(340);
          if (!(await tryPress('.cr-kid-o[data-i="' + pick + '"]'))) { kbad.push('page ' + S.i + ': an answer could not be tapped'); break; }
          await page.waitForTimeout(160);
          const a = await page.evaluate(() => window.__calls.filter((c) => c.f === 'choose'));
          if (!(a.length === 1 && a[0].id === 'kid' && a[0].i === pick && a[0].ok)) kbad.push('page ' + S.i + ': the tap called ' + JSON.stringify(a).slice(0, 120));
          const S2 = await kid();
          if (S2 && S2.then !== a[0].text) kbad.push('page ' + S.i + ': the caption is not what the answer said');
          picks.push(pick); pages++;
        }
        const of = await page.evaluate(() => window.RTF_CAREER.KID.length);
        ok(!kbad.length && pages === of && of >= 9, `${tag}: every page of the childhood is the engine's card: the age, the place, the moment and every answer, one tap each on screen, C.choose with that answer, and what it did is the caption on the next page (${pages} of ${of}${kbad.length ? '; ' + kbad.slice(0, 2).join(' | ') : ''})`);
        await page.waitForTimeout(300);
        const H = await page.evaluate(() => { const C = window.RTF_CAREER, L = RTF_CAREER_UI.state().cur, K = C.kidOf(L), q = (s) => document.querySelector(s), sh = q('#cr-shell'), c = L.pending[0];
          return { stage: L.stage, age: L.age, done: K.done, picks: K.picks, app: q('#s-car').classList.contains('cr-app'), shell: sh ? getComputedStyle(sh).display : 'none', kid: !!q('#cr-kid'), card: c ? q('#cr-card-h') && q('#cr-card-h').textContent === c.title : false, cardId: c ? c.id : null, tab: q('#s-car').getAttribute('data-ctab'), meters: !!q('#s-car .k-meters'),
            res: (q('#cr-stage .cr-result .k-what') || {}).textContent || '', wipe: !!q('.k-wipe'), saved: (() => { try { const s = JSON.parse(localStorage.getItem('rtf.life.v1')); return s.cur.stage === L.stage && s.cur.kid.done === 1; } catch (e) { return false; } })() }; });
        ok(H.stage === 'hs' && H.done && same(H.picks, picks) && !H.kid && H.app && H.shell !== 'none' && H.tab === 'now' && H.meters && H.card && H.cardId !== 'kid' && H.saved && !!H.res && (await side()) <= 0, `${tag}: the last answer hands the same life to the high school game with no step between: the app is up on Now, he is ${H.age}, his first card as a sophomore is on top, and the picks are the ones tapped`);
      }
      } catch (e) { ok(false, `${tag}: the life screens walk ran to its end (${String(e && e.message || e).split('\n')[0].slice(0, 160)})`); }
      ok(boom.length === 0, `${tag}: no page errors (${boom.join(' | ') || 'none'})`);
      await ctx.close();
    }
  }

  /* ── 7i. WHAT MOVES IS SEEN (the owner, 2026-11-30: "a lot of information
     gets lost simply due to the lack of animations and enhanced ui treatment
     like dimming the background on popups"). With motion ON, the way a player
     has it, at a phone and a desktop, and once more with reduced motion:
     - every sheet stands on one scrim: the page dimmed and a little soft,
       fading in while the sheet rises in 150 to 300ms, and leaving as a copy
       that fades over the page and takes no tap, while the sheet itself is
       hidden at once; the scrim, Escape and back each close it;
     - a big beat in the feed (an award, a trade, an injury, a ring) is
       marked big off the engine's own kind, heavier and larger than a
       routine line, and lands with an entrance of 300ms or less;
     - a meter, the bank and the overall that a press moved wear a signed
       delta in its direction, count to the engine's value and land on it;
     - a new card lights its band as it lands;
     - nothing waits: the next press is live and under nothing the moment a
       choice is made or a sheet closes.
     With reduced motion the same marks are there and nothing moves. Every
     claim but the scrim tap, Escape, back and the live press reads something
     main never drew. */
  async function motionWalk(b, serve) {
    section('7i. what moves is seen: one scrim, a leave, big beats, what moved, and nothing in the way');
    for (const [w, h, touch, rm] of [[390, 844, true, 'no-preference'], [1440, 900, false, 'no-preference'], [390, 844, true, 'reduce']]) {
      const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, reducedMotion: rm, hasTouch: touch });
      const page = await ctx.newPage();
      const boom = [];
      page.on('pageerror', (e) => boom.push(String(e).slice(0, 200)));
      await page.addInitScript(() => { try { localStorage.setItem('rtf.guide.v1', '1'); localStorage.setItem('rtf.scenes.v1', 'off'); } catch (e) {} window.RTF_BOARD_URL = 'http://local.test/sb'; });
      await page.route('**/*', serve);
      await page.goto('http://local.test/hoops/how-to-play.html', { waitUntil: 'domcontentloaded' });
      await page.goto('http://local.test/hoops/', { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('#b-career:not([disabled])', { state: 'attached', timeout: 30000 });
      await page.evaluate(() => document.querySelector('#b-career').click());
      await page.waitForSelector('#cr-go');
      await page.click('#cr-go');
      const moving = rm !== 'reduce';
      const tag = `${w}x${h}${moving ? '' : ' reduced'}`;
      const press = async (sel) => { const el = await page.$(sel); if (!el) return false; try { if (touch) await el.tap({ timeout: 3000 }); else await el.click({ timeout: 3000 }); return true; } catch (e) { return false; } };
      /* a life the engine plays to the state asked for; then it is the page's */
      const find = (kind) => page.evaluate((kind) => {
        const C = window.RTF_CAREER, st = RTF_CAREER_UI.state(), lg = st.cur.league;
        const nba = (L) => L.team && L.stage === 'nba';
        const BIG = ['award', 'trade', 'injury', 'champ'];
        const P = {
          life: (L) => nba(L) && !L.pending.length && L.history.length >= 3 && L.phase === 'early' && C.wildOpen && C.wildOpen(L) && C.peopleOpen(L).length && L.cash > 2,
          card: (L) => nba(L) && L.pending.length && L.history.length >= 1 && L.season && L.season.g > 0 && L.pending[0].options.length >= 2,
          /* a press whose feed has a big beat, that does not turn the year (a copy is aged up to see) */
          big: (L) => {
            if (!(nba(L) && !L.pending.length && L.history.length >= 1)) return false;
            const T = JSON.parse(JSON.stringify(L));
            let r = null;
            try { r = C.ageUp(T); } catch (e) { return false; }
            return !!r && !r.turned && !T.retired && (r.beats || []).some((x) => BIG.indexOf(x.kind) >= 0);
          },
          turn: (L) => {
            if (!(nba(L) && !L.pending.length && L.phase === 'off' && L.history.length >= 2)) return false;
            const T = JSON.parse(JSON.stringify(L));
            let r = null;
            try { r = C.ageUp(T); } catch (e) { return false; }
            return !!r && r.turned && !T.retired;
          },
        };
        for (let i = 0; i < 300; i++) {
          const L = C.newLife({ seed: 'motion' + kind + i, league: lg, start: 'draft', pos: C.POS[i % 5] });
          let g = 0;
          while (!L.retired && g++ < 6000) {
            if (P[kind](L)) { st.cur = L; RTF_CAREER_UI.paintPress({ beats: [], result: null }); window.scrollTo(0, 0); return true; }
            if (L.pending.length) { const c = L.pending[0]; const k = c.options.findIndex((o) => /one more|keep playing|come back|ten day|overseas/i.test(o.label)); C.choose(L, k < 0 ? 0 : k); }
            else C.step(L);
          }
        }
        return false;
      }, kind);
      const nowTab = async () => { await page.evaluate(() => { const t = document.querySelector('#cr-t-now'); if (t) t.click(); }); await page.waitForTimeout(200); };
      const meTab = async () => { await page.evaluate(() => document.querySelector('#cr-t-me').click()); await page.waitForTimeout(200); };

      /* THE SHEETS */
      ok(await find('life'), `${tag}: a grown life with people, money and the wild side open is found`);
      await page.waitForTimeout(300);
      const SHEETS = {
        person: async () => { await nowTab(); await press('#cr-go-people'); await page.waitForTimeout(200); return press('[data-person]'); },
        wild: async () => { await nowTab(); return press('#cr-go-wild'); },
        look: async () => press('#cr-lookbtn'),
        deal: async () => { await nowTab(); await press('#cr-go-money'); await page.waitForTimeout(200); return press('[data-deal]'); },
        locker: async () => { await meTab(); return press('[data-prow="locker"]'); },
        retire: async () => { await meTab(); return press('#cr-quit'); },
      };
      const sheetNow = () => page.evaluate(() => {
        const sc = document.querySelector('#cr-sheet:not([hidden]):not(.cr-flat), #rtf-locker:not([hidden])');
        if (!sc) return null;
        const sh = sc.querySelector('.k-sheet'), s = getComputedStyle(sc), t = getComputedStyle(sh);
        const ms = (v) => Math.round(parseFloat(v) * (/ms$/.test(v) ? 1 : 1000));
        const a = (String(s.backgroundColor).match(/rgba?\(([^)]+)\)/) || [])[1];
        const alpha = a ? (a.split(',')[3] == null ? 1 : +a.split(',')[3]) : 0;
        return { id: sc.id, alpha, blur: s.backdropFilter, scrimIn: s.animationName, scrimMs: ms(s.animationDuration), sheetIn: t.animationName, sheetMs: ms(t.animationDuration) };
      });
      const after = () => page.evaluate(() => {
        const open = !!document.querySelector('#cr-sheet:not([hidden]):not(.cr-flat), #rtf-locker:not([hidden])');
        const g = [...document.querySelectorAll('.k-ghost')].filter((e) => e.getBoundingClientRect().height > 0);
        return { open, ghost: g.length, ghostTaps: g.some((e) => getComputedStyle(e).pointerEvents !== 'none'), ghostIds: g.reduce((n, e) => n + e.querySelectorAll('[id]').length, 0),
          ghostRead: !!document.querySelector('.k-scrim.k-ghost:not([hidden])'), inCareer: !!document.querySelector('#s-car.active') };
      });
      let seen = 0;
      for (const [name, open] of Object.entries(SHEETS)) {
        if (!(await open())) { ok(false, `${tag}: the ${name} sheet opens by tapping`); continue; }
        seen++;
        await page.waitForTimeout(40);
        const s0 = await sheetNow();
        await page.waitForTimeout(400);
        const s1 = await sheetNow();
        if (!s0 || !s1) { ok(false, `${tag}: the ${name} sheet is up`); continue; }
        ok(s1.alpha >= 0.6 && /blur\(\d/.test(s1.blur), `${tag}: the ${name} sheet stands on the scrim, the page dimmed and soft (alpha ${s1.alpha}, ${s1.blur})`);
        if (moving) ok(s0.scrimIn === 'k-scrim-in' && s0.sheetIn === 'k-sheet-up' && s0.scrimMs >= 150 && s0.scrimMs <= 300 && s0.sheetMs >= 150 && s0.sheetMs <= 300,
          `${tag}: the ${name} sheet's scrim fades in and the sheet rises, each in 150 to 300ms (${s0.scrimIn} ${s0.scrimMs}ms, ${s0.sheetIn} ${s0.sheetMs}ms)`);
        else ok(s0.scrimIn === 'none' && s0.sheetIn === 'none', `${tag}: with reduced motion the ${name} sheet neither fades nor rises (${s0.scrimIn}, ${s0.sheetIn})`);
        await page.keyboard.press('Escape');
        await page.waitForTimeout(30);
        const g0 = await after();
        if (moving) ok(!g0.open && g0.ghost === 1 && !g0.ghostTaps && g0.ghostIds === 0 && !g0.ghostRead,
          `${tag}: Escape hides the ${name} sheet at once, and it leaves as a copy that takes no tap, keeps no id and reads as no open sheet (open ${g0.open}, ${g0.ghost} copies)`);
        else ok(!g0.open && g0.ghost === 0, `${tag}: with reduced motion Escape hides the ${name} sheet with no leave (open ${g0.open}, ${g0.ghost} copies)`);
        await page.waitForTimeout(400);
        const g1 = await after();
        ok(g1.ghost === 0, `${tag}: the ${name} sheet's leave is gone in under 430ms (${g1.ghost})`);
        if (await open()) { await page.waitForTimeout(350); await page.mouse.click(4, Math.round(h * 0.06)); await page.waitForTimeout(60); ok(!(await after()).open, `${tag}: a tap on the scrim closes the ${name} sheet`); }
        else ok(false, `${tag}: the ${name} sheet opens again`);
        await page.waitForTimeout(400);
        if (await open()) { await page.waitForTimeout(350); await page.goBack().catch(() => {}); await page.waitForTimeout(300); const gb = await after(); ok(!gb.open && gb.inCareer, `${tag}: back closes the ${name} sheet and stays in Career`); }
        else ok(false, `${tag}: the ${name} sheet opens a third time`);
        await page.waitForTimeout(400);
      }
      ok(seen === Object.keys(SHEETS).length, `${tag}: every sheet was opened (${seen} of ${Object.keys(SHEETS).length})`);
      /* a sheet closing leaves the next press live at once: Age up under the leave answers a tap */
      if (await SHEETS.wild()) {
        await page.waitForTimeout(350);
        await page.keyboard.press('Escape');
        const hit = await page.evaluate(() => {
          const n = document.querySelector('#cr-next'); if (!n) return null;
          const r = n.getBoundingClientRect(), e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
          return { mine: !!e && n.contains(e), off: n.disabled, ghost: document.querySelectorAll('.k-ghost').length };
        });
        ok(!!hit && hit.mine && !hit.off && (!moving || hit.ghost === 1), `${tag}: the moment a sheet closes, Age up is live and under nothing${moving ? ', the leave still on screen' : ''} (${hit ? (hit.mine ? 'hit' : 'covered') + ', ' + hit.ghost + ' leaving' : 'no button'})`);
        await page.waitForTimeout(400);
      } else ok(false, `${tag}: the wild side opens to be closed`);
      /* a new club's welcome with Age up on screen stands above it (the dock is sticky, not fixed) */
      await nowTab();
      await page.waitForTimeout(3400);
      const wd = await page.evaluate(async () => {
        const L = RTF_CAREER_UI.state().cur, E = window.RTF_ENGINE, was = L.team, other = Object.keys(E.TEAM_NAMES).filter((t) => t !== was)[0];
        L.team = other; RTF_CAREER_UI.paintPress({ beats: [], result: null });
        await new Promise((r) => setTimeout(r, 700));
        const w = 'Welcome to the ' + E.teamName(other) + '.', t = [...document.querySelectorAll('.k-toast')].filter((e) => e.textContent === w).pop(), n = document.querySelector('#cr-next');
        const out = t && n ? (() => { const a = t.getBoundingClientRect(), q = n.getBoundingClientRect(); return { over: q.height > 0 && q.top < a.bottom && q.bottom > a.top && q.left < a.right && q.right > a.left, t: [Math.round(a.top), Math.round(a.bottom)], n: [Math.round(q.top), Math.round(q.bottom)] }; })() : null;
        L.team = was; RTF_CAREER_UI.paintPress({ beats: [], result: null });
        return out;
      });
      ok(!!wd && !wd.over, `${tag}: a welcome with Age up on screen stands clear of it (toast ${wd ? wd.t.join(' to ') : 'none'}, Age up ${wd ? wd.n.join(' to ') : '-'})`);
      await page.waitForTimeout(3400);

      /* THE YEAR SUMMARY: the same scrim and the same leave */
      if (await find('turn')) {
        await page.waitForTimeout(300);
        await press('#cr-next');
        await page.waitForSelector('#cr-yr-go', { timeout: 4000 }).catch(() => {});
        /* THE SEASON TURNS (2026-12-22): the screen behind the summary dips
           through navy once, with the new season's years over the sheet, while
           Continue is live under nothing; reduced motion gets no dip */
        const dip = await page.evaluate(() => {
          const d = document.querySelector('.cr-dip'), yb = document.querySelector('.cr-dip-y'), go = document.querySelector('#cr-yr-go'), box = document.querySelector('#cr-sheet .k-sheet');
          const C = window.RTF_CAREER, s = C.yearSummary(RTF_CAREER_UI.state().cur), y = s.y + 1, want = (y - 1) + '-' + String(y).slice(2);
          let free = false; if (go) { const r = go.getBoundingClientRect(), e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); free = !!e && go.contains(e); }
          const yr = yb && !yb.hidden ? yb.getBoundingClientRect() : null, br = box ? box.getBoundingClientRect() : null;
          return { on: !!d && d.classList.contains('on'), runs: d ? +d.getAttribute('data-runs') : 0, text: yb ? yb.textContent : '', want, free, tap: d ? getComputedStyle(d).pointerEvents : 'none',
            clear: !yr || !br || yr.bottom <= br.top + 1, shown: !!yr };
        });
        if (moving) {
          ok(dip.on && dip.runs === 1 && dip.text === dip.want, `${tag}: the closed season dips the screen once, with the new season's years (${dip.runs} runs, "${dip.text}" for ${dip.want})`);
          ok(dip.free && dip.tap === 'none' && dip.clear, `${tag}: the dip takes no tap and lies under the sheet: Continue is live at once and the years stay off it (${dip.free ? 'live' : 'covered'}, ${dip.shown ? 'years shown' : 'no room for the years'})`);
        } else ok(!dip.on && !dip.runs && dip.free, `${tag}: with reduced motion the summary comes with no dip (${dip.runs} runs)`);
        await page.waitForTimeout(450);
        const y = await sheetNow();
        ok(!!y && y.alpha >= 0.6 && /blur\(\d/.test(y.blur), `${tag}: the year summary stands on the same scrim (${y ? y.alpha + ', ' + y.blur : 'not up'})`);
        /* what the year moved: its chips pop in (or sit still), and the overall lands on C.yearSummary's figure */
        await page.waitForTimeout(300);
        const ym = await page.evaluate(() => {
          const C = window.RTF_CAREER, s = C.yearSummary(RTF_CAREER_UI.state().cur), box = document.querySelector('#cr-sheet .cr-yr');
          if (!box) return null;
          const chips = [...box.querySelectorAll('.cr-yr-d, .cr-yr-m > i.up, .cr-yr-m > i.down')].map((e) => getComputedStyle(e).animationName);
          return { ovr: box.querySelector('#cr-yr-ovr').textContent, want: String(s.ovrShown), d: s.ovrShownChange || 0, chips };
        });
        ok(!!ym && ym.ovr === ym.want, `${tag}: the summary's overall lands on the engine's figure (${ym ? ym.ovr + ' of ' + ym.want + ', change ' + ym.d : 'no sheet'})`);
        ok(!!ym && ym.chips.length >= 1 && ym.chips.every((a) => a === (moving ? 'k-md-in' : 'none')), `${tag}: every change on the summary ${moving ? 'pops in' : 'is there and does not move'} (${ym ? ym.chips.join(', ') || 'no chip' : '-'})`);
        /* a new club's welcome raised while the summary is up waits for it, then stands clear of every control and takes no tap */
        const raised = await page.evaluate(() => {
          const L = RTF_CAREER_UI.state().cur, E = window.RTF_ENGINE, other = Object.keys(E.TEAM_NAMES).filter((t) => t !== L.team)[0];
          window.__wasTeam = L.team; L.team = other;
          RTF_CAREER_UI.paintPress({ beats: [], result: null });
          return 'Welcome to the ' + E.teamName(other) + '.';
        });
        await page.waitForTimeout(400);
        const under = await page.evaluate((w) => [...document.querySelectorAll('.k-toast')].filter((t) => t.textContent === w).length, raised);
        ok(!!raised && under === 0, `${tag}: a welcome raised while the summary is up is not drawn under it (${under})`);
        await press('#cr-yr-go');
        await page.waitForTimeout(30);
        const g = await after();
        ok(!g.open && (moving ? g.ghost === 1 && !g.ghostTaps : g.ghost === 0), `${tag}: Continue hides the summary at once${moving ? ', and it leaves as a copy that takes no tap' : ', with no leave'} (${g.ghost})`);
        await page.waitForTimeout(450);
        const tw = await page.evaluate((w) => {
          const t = [...document.querySelectorAll('.k-toast')].filter((e) => e.textContent === w).pop();
          if (!t) return null;
          const a = t.getBoundingClientRect(), hits = [];
          document.querySelectorAll('#cr-next, .cr-choice, #cr-shell .k-tabbar button').forEach((c) => { const q = c.getBoundingClientRect(); if (q.height && q.top < a.bottom && q.bottom > a.top && q.left < a.right && q.right > a.left) hits.push(c.id || c.className); });
          const out = { hits, pe: getComputedStyle(t).pointerEvents, t: [Math.round(a.top), Math.round(a.bottom)] };
          const L = RTF_CAREER_UI.state().cur; L.team = window.__wasTeam; RTF_CAREER_UI.paintPress({ beats: [], result: null });
          return out;
        }, raised);
        ok(!!tw && !tw.hits.length && tw.pe === 'none', `${tag}: once the summary closes the welcome shows, over no answer, no Age up and no tab, and takes no tap (${tw ? tw.t.join(' to ') + ', ' + (tw.hits.join(' ') || 'clear') + ', ' + tw.pe : 'never shown'})`);
        await page.waitForTimeout(3400);
      } else ok(false, `${tag}: a press that turns the year is found`);

      /* A BIG BEAT */
      if (await find('big')) {
        await page.waitForTimeout(300);
        await press('#cr-next');
        await page.waitForTimeout(40);
        const f = await page.evaluate(() => {
          const BIG = ['award', 'trade', 'injury', 'champ'];
          const lis = [...document.querySelectorAll('#cr-feed > li:not(.cr-fold)')];
          const big = lis.filter((l) => BIG.indexOf(l.getAttribute('data-k')) >= 0);
          const plain = lis.filter((l) => !l.classList.contains('cr-big') && !/gold|good|bad/.test(l.className));
          const st = (l) => { const s = getComputedStyle(l); return { k: l.getAttribute('data-k'), cls: l.className, fs: parseFloat(s.fontSize), fw: +s.fontWeight, anim: s.animationName, ms: Math.round(parseFloat(s.animationDuration) * 1000), icon: !!l.querySelector(':scope > .k-ico') }; };
          return { big: big.map(st), plain: plain.map(st), n: lis.length };
        });
        const bg = f.big[0];
        ok(!!bg && /cr-big/.test(bg.cls) && bg.icon, `${tag}: a big beat in the feed is marked big off the engine's kind and wears its icon (${bg ? bg.k + ': ' + bg.cls : 'none among the headlines'})`);
        ok(!!bg && bg.fw >= 700 && f.plain.every((p) => p.fs < bg.fs && p.fw < bg.fw), `${tag}: it is heavier and larger than every routine line (${bg ? bg.fs + 'px ' + bg.fw : '-'} against ${f.plain.map((p) => p.fs + 'px ' + p.fw).join(', ') || 'no routine line'})`);
        if (moving) ok(!!bg && bg.anim === 'cr-big-in' && bg.ms >= 150 && bg.ms <= 300, `${tag}: and it lands with its own entrance in 150 to 300ms (${bg ? bg.anim + ' ' + bg.ms + 'ms' : '-'})`);
        else ok(!!bg && bg.anim === 'none', `${tag}: with reduced motion it is marked big and does not move (${bg ? bg.anim : '-'})`);
        await page.evaluate(() => { const g = document.querySelector('#cr-yr-go'); if (g) g.click(); });
      } else ok(false, `${tag}: a press with a big beat is found`);

      /* WHAT MOVED: answer cards and Age up until meters and the bank have moved */
      if (await find('card')) {
        await page.waitForTimeout(300);
        /* WHAT MOVED FLIES THERE (2026-12-22): a recorder in the page keeps
           every flight piece's last place before it is put away, against the
           box of the meter (or the bank) it was sent to at that frame */
        await page.evaluate(() => {
          window.__fl = []; const last = new Map();
          const f = () => {
            document.querySelectorAll('.k-fly').forEach((e) => {
              if (e.hidden) { if (last.has(e)) { window.__fl.push(last.get(e)); last.delete(e); } return; }
              const r = e.getBoundingClientRect(), k = e.getAttribute('data-k');
              const m = k === 'cash' ? document.querySelector('#s-car .cr-bank') : document.querySelector('#s-car .cr-meters .k-meter.cr-m-' + k);
              const t = m ? m.getBoundingClientRect() : null, x = r.left + r.width / 2, y = r.top + r.height / 2;
              last.set(e, { k, out: e.classList.contains('k-fly-out'), inside: !!t && x >= t.left && x <= t.right && y >= t.top && y <= t.bottom, mark: !!(m && m.querySelector('.k-md')), tap: getComputedStyle(e).pointerEvents });
            });
            requestAnimationFrame(f);
          };
          requestAnimationFrame(f);
        });
        let meterSeen = 0, bankSeen = 0, ovrSeen = 0, counted = 0, live = 0, liveOf = 0, lit = 0, litOf = 0;
        const bad = [];
        /* a season's beats (career/beats.js) move a meter by a point or three, so two moves can be
           two small ones: it plays on until one was big enough to be seen counting. The presses
           past the sample below are read for what moved, not for what the next press is under */
        for (let i = 0; i < 40 && (meterSeen < 2 || bankSeen < 1 || litOf < 1 || liveOf < 4 || (moving && counted < 1)); i++) {
          const sample = meterSeen < 2 || bankSeen < 1 || litOf < 1 || liveOf < 4;
          await passYear(page);
          await page.waitForTimeout(250);
          const pre = await page.evaluate(() => { const C = window.RTF_CAREER, L = RTF_CAREER_UI.state().cur; if (!L) return null; const c = document.querySelector('#cr-card'); return { m: Object.assign({}, L.m), cash: L.cash, ovr: C.show(C.ovrOf(L)), key: c ? c.querySelector('#cr-card-h').textContent : null, card: L.pending.length }; });
          if (!pre) break;
          let t0 = Date.now();
          if (!(await press(pre.card ? '.cr-choice' : '#cr-next'))) break;
          /* the next press is live at once */
          const nx = await page.evaluate(() => {
            const yr = document.querySelector('#cr-out:not([hidden]) #cr-o-go') || document.querySelector('#cr-yr-go');
            const n = (yr && yr.getBoundingClientRect().height ? yr : null) || document.querySelector('.cr-choice') || document.querySelector('#cr-next');
            if (!n) return null;
            const r = n.getBoundingClientRect();
            const out = {};
            if (r.bottom < 0 || r.top > innerHeight) return Object.assign(out, { skip: true });
            const e = document.elementFromPoint(r.left + r.width / 2, Math.min(innerHeight - 2, Math.max(1, r.top + r.height / 2)));
            return Object.assign(out, { mine: !!e && n.contains(e), off: !!n.disabled, what: n.id || n.className, by: e ? (e.id || e.className || e.tagName) : 'nothing' });
          });
          const landed = () => page.evaluate(() => { const c = document.querySelector('#cr-card'), band = c && c.querySelector(':scope > .cr-band'); return { card: c ? c.querySelector('#cr-card-h').textContent : null, band: band ? getComputedStyle(band).animationName : null }; });
          let cd = await landed();
          let early = await page.evaluate(() => [...document.querySelectorAll('#s-car .cr-meters .k-meter')].map((m) => (m.querySelector('.k-mv') || {}).textContent));
          /* and it answers within 600ms of the tap: the page's own double-tap arm (ARM_MS) is 320ms from the paint, and no animation may hold it longer */
          await page.waitForTimeout(Math.max(0, 600 - (Date.now() - t0)));
          const on = await page.evaluate(() => {
            const yr = document.querySelector('#cr-out:not([hidden]) #cr-o-go') || document.querySelector('#cr-yr-go');
            const n = (yr && yr.getBoundingClientRect().height ? yr : null) || document.querySelector('.cr-choice') || document.querySelector('#cr-next');
            return !!n && !n.disabled;
          });
          if (sample && nx && !nx.skip) { liveOf++; if (nx.mine && on) live++; else bad.push(`the next press was ${nx.mine ? 'still off at 600ms' : 'covered by ' + nx.by} (${nx.what}) after press ${i}`); }
          /* an answer is told first (7l): what is under it arrives, and what it moved counts, once it has gone */
          if (await passOut(page)) {
            t0 = Date.now(); cd = await landed();
            early = await page.evaluate(() => [...document.querySelectorAll('#s-car .cr-meters .k-meter')].map((m) => (m.querySelector('.k-mv') || {}).textContent));
          }
          if (cd.card && cd.card !== pre.key) { litOf++; if (moving ? /cr-band-lit/.test(cd.band || '') : cd.band === 'none') lit++; }
          await page.waitForTimeout(Math.max(0, 1000 - (Date.now() - t0)));
          const got = await page.evaluate((pre) => {
            const C = window.RTF_CAREER, L = RTF_CAREER_UI.state().cur; if (!L) return null;
            const money = (m) => m < 0 ? '-' + C.money(-m) : C.money(m);
            const md = (e) => { const x = e && e.querySelector('.k-md'); return x ? { t: x.textContent, up: x.classList.contains('up') } : null; };
            const meters = [...document.querySelectorAll('#s-car .cr-meters .k-meter')].map((m) => ({ k: (m.className.match(/cr-m-(\w+)/) || [])[1], v: (m.querySelector('.k-mv') || {}).textContent, md: md(m) }));
            const bk = document.querySelector('#s-car .cr-bank'), ab = document.querySelector('.k-aovr');
            const dc = L.cash - pre.cash;
            return { m: Object.assign({}, L.m), cash: L.cash, cashTxt: money(L.cash), wasTxt: money(pre.cash), dCash: (dc > 0 ? '+' : '-') + C.money(Math.abs(dc)), ovr: C.show(C.ovrOf(L)), meters,
              bank: bk ? { v: bk.querySelector(':scope > b').textContent, md: md(bk) } : null, ab: ab ? { v: ab.querySelector('#cr-ab-ovr').textContent, md: md(ab) } : null };
          }, pre);
          if (!got) break;
          got.meters.forEach((m, ix) => {
            const was = pre.m[m.k], now = got.m[m.k];
            if (was == null || was === now) { if (m.md) bad.push(m.k + ' shows a delta it did not move'); return; }
            meterSeen++;
            const want = (now > was ? '+' : '-') + Math.abs(now - was);
            if (!(m.md && m.md.t === want && m.md.up === now > was && m.v === String(now))) bad.push(`${m.k} ${was} to ${now}: delta ${m.md ? m.md.t : 'none'}, shows ${m.v}`);
            if (moving && Math.abs(now - was) >= 4 && early[ix] !== String(now)) counted++;
          });
          if (got.bank && got.wasTxt !== got.cashTxt) {
            bankSeen++;
            if (!(got.bank.md && got.bank.md.t === got.dCash && got.bank.md.up === got.cash > pre.cash && got.bank.v === got.cashTxt)) bad.push(`bank ${got.wasTxt} to ${got.cashTxt}: delta ${got.bank.md ? got.bank.md.t : 'none'} (want ${got.dCash}), shows ${got.bank.v}`);
          }
          if (got.ab && pre.ovr !== got.ovr) {
            ovrSeen++;
            const want = (got.ovr > pre.ovr ? '+' : '-') + Math.abs(got.ovr - pre.ovr);
            if (!(got.ab.md && got.ab.md.t === want && got.ab.v === String(got.ovr))) bad.push(`overall ${pre.ovr} to ${got.ovr}: delta ${got.ab.md ? got.ab.md.t : 'none'}, shows ${got.ab.v}`);
          }
        }
        ok(meterSeen >= 1 && bankSeen >= 1 && !bad.length, `${tag}: every meter, the bank and the overall a press moved wear the signed delta in its direction and land on the engine's value (${meterSeen} meter moves, ${bankSeen} bank, ${ovrSeen} overall; ${bad.slice(0, 3).join('; ') || 'all held'})`);
        if (moving) ok(counted >= 1, `${tag}: a meter that moved four or more counts there rather than jumping (${counted} seen counting)`);
        ok(liveOf >= 3 && live === liveOf, `${tag}: right after every press the next one is under nothing at once and answers when the page's double-tap arm is over (${live} of ${liveOf})`);
        ok(litOf >= 1 && lit === litOf, `${tag}: a new card ${moving ? 'lights its band as it lands' : 'arrives with nothing moving'} (${lit} of ${litOf})`);
        const fl = await page.evaluate(() => window.__fl || []), gain = fl.filter((x) => !x.out);
        if (moving) {
          ok(gain.length >= 1 && gain.every((x) => x.inside), `${tag}: what an answer moved flies from its receipt and ends inside that meter's box (${gain.filter((x) => x.inside).length} of ${gain.length} pieces, to ${[...new Set(gain.map((x) => x.k))].join(', ') || 'nothing'})`);
          ok(fl.every((x) => x.mark && x.tap === 'none'), `${tag}: a piece flies only to a meter the engine moved, and takes no tap (${fl.filter((x) => !x.mark).length} to an unmoved meter, ${fl.filter((x) => x.tap !== 'none').length} pressable)`);
        } else ok(!fl.length, `${tag}: with reduced motion nothing flies (${fl.length} pieces)`);
      } else ok(false, `${tag}: a life with a card waiting is found`);

      /* THE RIBBON: the line a life is remembered by unfurls as the end screen lands */
      const rib = await page.evaluate(async () => {
        const C = window.RTF_CAREER, st = RTF_CAREER_UI.state(), lg = st.cur.league;
        for (let i = 0; i < 40; i++) {
          const L = C.newLife({ seed: 'motionrib' + i, league: lg, start: 'draft', pos: C.POS[i % 5] });
          let g = 0;
          while (!L.retired && g++ < 8000) { if (L.pending.length) C.choose(L, 0); else C.step(L); }
          if (!L.retired || !C.ribbonOf || !C.ribbonOf(L)) continue;
          st.cur = L; st.last = null; st.rest = null;
          RTF_CAREER_UI.finish();
          await new Promise((r) => setTimeout(r, 60));
          const n = document.querySelector('#cr-rib .cr-rib-n');
          if (!n) return { none: true };
          const s = getComputedStyle(n);
          return { anim: s.animationName, ms: Math.round(parseFloat(s.animationDuration) * 1000), text: n.textContent, want: C.ribbonOf(L).name };
        }
        return null;
      });
      ok(!!rib && rib.text === rib.want && (moving ? rib.anim === 'cr-rib-in' && rib.ms >= 150 && rib.ms <= 300 : rib.anim === 'none'),
        `${tag}: the ribbon on the end screen ${moving ? 'unfurls in 150 to 300ms' : 'is there and does not move'} (${rib ? (rib.text || '') + ', ' + rib.anim + ' ' + rib.ms + 'ms' : 'no finished life'})`);
      ok(boom.length === 0, `${tag}: no page errors (${boom.join(' | ') || 'none'})`);
      await ctx.close();
    }
  }
  /* THE OUTCOME (the owner, 2026-12-23: "we need to emphasize the outcome of the
     scenarios you choose"). Career answers a card by the engine; the sheet that
     tells it is read against the life before and after, never against itself. */
  async function outcomeWalk(b, serve) {
    section('7l. the outcome: what you chose, how it went, and what it moved, before anything else is asked');
    for (const [w, h, dpr, touch, rm] of [[390, 844, 2, true, 'no-preference'], [1440, 900, 1, false, 'no-preference'], [390, 844, 2, true, 'reduce']]) {
      const tag = `${w}x${h}${rm === 'reduce' ? ' reduced motion' : ''}`;
      const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr, isMobile: touch, hasTouch: touch, reducedMotion: rm });
      const page = await ctx.newPage(); const boom = [];
      page.on('pageerror', (e) => boom.push(String(e).slice(0, 160)));
      await page.addInitScript(() => { try { localStorage.setItem('rtf.guide.v1', '1'); localStorage.setItem('rtf.scenes.v1', 'off'); } catch (e) {} window.RTF_BOARD_URL = 'http://local.test/sb'; });
      await page.route('**/*', serve);
      await page.goto('http://local.test/hoops/', { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('#b-career:not([disabled])', { state: 'attached', timeout: 30000 });
      await page.evaluate(() => document.querySelector('#b-career').click());
      await page.waitForSelector('#cr-go'); await page.click('#cr-go');
      await page.waitForFunction(() => window.RTF_CAREER_UI && RTF_CAREER_UI.state().cur, null, { timeout: 20000 });
      /* a life at a card, answered on the page, and what the sheet says of it */
      const find = (kind, from) => page.evaluate(({ kind, from }) => {
        const C = window.RTF_CAREER, st = RTF_CAREER_UI.state(), lg = st.cur.league;
        /* an answer that gives with one hand and takes with the other, tried on a copy first */
        const both = (L, c) => { if (L.stage !== 'nba' || !L.season || c.kind !== 'event' || !L.history.length) return false; const lg0 = L.league; L.league = null; const T = JSON.parse(JSON.stringify(L)); L.league = lg0; T.league = JSON.parse(JSON.stringify(lg0)); const r = C.choose(T, 0), d = (r && r.diff || []).filter((x) => x.k in L.m).map((x) => x.d); return !!r && !r.tone && d.some((x) => x > 0) && d.some((x) => x < 0) && Math.max(...d) < 3 * -Math.min(...d); };
        for (let i = from; i < from + 200; i++) {
          const L = C.newLife({ seed: 'outcome' + i, league: lg, start: 'draft', pos: C.POS[i % 5] }); let g = 0;
          while (!L.retired && g++ < 1500) {
            const c = L.pending[0];
            if (c && (kind === 'both' ? both(L, c) : kind === 'seven' ? c.id === 'clutch' && c.ctx && c.ctx.look : kind === 'clutch' ? c.ctx && (c.id === 'clutch' ? c.ctx.look : c.ctx.won != null) : kind === 'combine' ? c.id === 'combine' : kind === 'any' ? L.stage === 'nba' && L.season && c.kind !== 'fa' && c.id !== 'clutch' && c.id !== 'retire' && L.history.length >= 1 : false)) { st.cur = L; RTF_CAREER_UI.paintPress({ beats: [], result: null }); window.scrollTo(0, 0); return { i, n: c.options.length }; }
            if (c) C.choose(L, (g + i) % c.options.length); else C.step(L);
          }
        }
        return null;
      }, { kind, from });
      await page.evaluate(() => { const C = window.RTF_CAREER, was = C.choose; C.choose = function (L) { const m = Object.assign({}, L.m), cash = L.cash, pick = C.projectedPick(L), r = was.apply(this, arguments); if (L === RTF_CAREER_UI.state().cur) window.__co = { m, cash, pick, r, now: Object.assign({}, L.m), cashNow: L.cash, pickNow: C.projectedPick(L), n: (window.__co ? window.__co.n : 0) + 1 }; return r; }; });
      const pick = async (sel) => { try { if (touch) await page.tap(sel, { timeout: 3000 }); else await page.click(sel, { timeout: 3000 }); return true; } catch (e) { return false; } };
      const read = () => page.evaluate(() => {
        const C = window.RTF_CAREER, co = window.__co, ov = document.querySelector('#cr-out'), box = ov && !ov.hidden && ov.querySelector('.cr-out');
        if (!box || !co) return { up: false };
        const tx = (q) => (box.querySelector(q) || {}).textContent || '', M = { health: 1, morale: 1, fame: 1, trust: 1 };
        const rows = [...box.querySelectorAll('.cr-o-r')].map((e) => ({ k: e.dataset.k, was: e.dataset.was, now: e.dataset.now, shown: e.querySelector('.v b').getAttribute('aria-label') || e.querySelector('.v b').textContent, d: e.querySelector('.d').textContent, up: e.classList.contains('up') }));
        const bad = [];
        for (const k of Object.keys(M)) {
          const r = rows.find((x) => x.k === k), d = co.now[k] - co.m[k];
          if (!d) { if (r) bad.push(k + ' did not move'); continue; }
          if (!r) { if (rows.length < 6) bad.push(k + ' moved ' + d + ' and is not told'); continue; }
          if (r.was !== String(co.m[k]) || r.now !== String(co.now[k]) || r.d !== (d > 0 ? '+' : '-') + Math.abs(d) || r.up !== d > 0) bad.push(k + ' ' + co.m[k] + ' to ' + co.now[k] + ' reads ' + JSON.stringify(r));
        }
        const cs = getComputedStyle(box.querySelector('.cr-o-top')), go = box.querySelector('#cr-o-go'), g = go.getBoundingClientRect(), card = document.querySelector('#cr-card');
        const small = []; const w = document.createTreeWalker(box, NodeFilter.SHOW_TEXT);
        while (w.nextNode()) { const e = w.currentNode.parentElement; if (w.currentNode.textContent.trim() && e.getClientRects().length && parseFloat(getComputedStyle(e).fontSize) < 10) small.push(w.currentNode.textContent); }
        const moves = [box, ...box.querySelectorAll('*')].filter((e) => getComputedStyle(e).animationName !== 'none').length;
        return { up: true, word: tx('#cr-o-w'), size: parseFloat(getComputedStyle(box.querySelector('#cr-o-w')).fontSize), color: cs.backgroundColor, tone: (box.className.match(/\b(gold|good|bad|mixed|flat|paid)\b/) || [''])[0], big: box.classList.contains('big'), play: tx('.cr-o-play'), night: tx('.cr-o-when'),
          you: tx('.cr-o-you').includes(co.r.label), told: tx('.cr-o-t') === co.r.text, rows, bad, small, moves, res: { won: co.r.won, made: co.r.made, tone: co.r.tone }, pick: [co.pick, co.pickNow],
          go: { h: g.height, seen: g.top >= 0 && g.bottom <= innerHeight + 0.5 }, asks: !!card && getComputedStyle(card).visibility !== 'hidden', wide: box.scrollWidth - box.clientWidth };
      });
      const gone = () => page.evaluate(() => { const o = document.querySelector('#cr-out'); return !o || o.hidden; });
      const seen = []; let from = 0, missed = 0, slow = 0, stuck = 0, shut = 0;
      for (let t = 0; t < 12; t++) {
        const f = await find('any', from); if (!f) break; from = f.i + 1;
        await page.waitForTimeout(60);
        if (!(await pick('.cr-choice[data-i="' + t % f.n + '"]'))) { stuck++; continue; }
        const live = await page.waitForFunction(() => { const g = document.querySelector('#cr-out:not([hidden]) #cr-o-go'); return g && !g.disabled; }, null, { timeout: 700 }).then(() => true).catch(() => false);
        const r = await read(); if (!r.up) { missed++; continue; }
        if (!live) slow++;
        seen.push(r);
        /* a tap on its own words, its colour, or the page behind takes it away; and a key */
        if (t % 3 === 0) await pick('#cr-out .cr-o-t'); else if (t % 3 === 1) await page.keyboard.press('Escape'); else await pick('#cr-o-go');
        await page.waitForTimeout(60);
        if (await gone()) shut++;
      }
      const all = (f) => seen.length >= 8 && seen.every(f), why = (f) => JSON.stringify(seen.filter((x) => !f(x)).slice(0, 2)).slice(0, 300);
      ok(seen.length >= 10 && !missed && !stuck, `${tag}: every answer is told on a sheet of its own (${seen.length} told, ${missed} not, ${stuck} not pressed)`);
      ok(all((x) => x.you && x.told), `${tag}: it says what you chose and what happened, in the engine's words (${why((x) => x.you && x.told)})`);
      ok(all((x) => !x.bad.length) && seen.some((x) => x.rows.length), `${tag}: every meter it moved reads from what it was to what it is, with the size, and none it did not (${seen.reduce((n, x) => n + x.rows.length, 0)} rows; ${seen.flatMap((x) => x.bad).slice(0, 2).join('; ') || 'all held'})`);
      ok(all((x) => x.word && !x.asks), `${tag}: a word says how it went, and the next card waits until it is gone (${why((x) => x.word && !x.asks)})`);
      const cols = {}; seen.forEach((x) => { cols[x.tone] = x.color; });
      ok(Object.keys(cols).length >= 2 && new Set(Object.values(cols)).size === Object.keys(cols).length, `${tag}: a good one and a bad one are different colours (${JSON.stringify(cols)})`);
      ok(all((x) => x.go.h >= 44 && x.go.seen && x.wide <= 0 && !x.small.length), `${tag}: Continue is on the screen, at least 44px, and nothing is cut or under 10px (${why((x) => x.go.h >= 44 && x.go.seen && x.wide <= 0 && !x.small.length)})`);
      ok(seen.length && !slow && shut === seen.length, `${tag}: nothing is waited for: it answers inside 700ms, and a tap anywhere, a key or Continue takes it away (${slow} slow, ${shut} of ${seen.length} shut)`);
      ok(all((x) => rm === 'reduce' ? !x.moves : x.moves > 0), `${tag}: ${rm === 'reduce' ? 'with reduced motion nothing on it moves' : 'it moves as it lands'}`);
      /* the second tap of a double tap neither closes it nor answers the next card */
      const dt = await find('any', from);
      if (dt) {
        /* the tray has risen before a finger reaches it */
        await page.waitForTimeout(500);
        const n0 = await page.evaluate(() => window.__co ? window.__co.n : 0);
        /* in the page, so a slow machine cannot turn 110ms between taps into a slow second tap */
        const gap = await page.evaluate(async () => {
          const r = document.querySelector('.cr-choice[data-i="0"]').getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2, t0 = performance.now();
          document.elementFromPoint(x, y).click();
          await new Promise((d) => setTimeout(d, 110));
          const g = performance.now() - t0, e = document.elementFromPoint(x, y); if (e) e.click();
          return Math.round(g);
        });
        const once = [await page.evaluate(() => window.__co.n) - n0, !(await gone())];
        ok(once[0] === 1 && once[1], `${tag}: a double tap answers once and leaves the outcome up (${once[0]} answered, ${once[1] ? 'up' : 'gone'}, ${gap}ms between)`);
        await page.waitForTimeout(350); await page.keyboard.press('Escape'); await page.waitForTimeout(60);
      } else ok(false, `${tag}: a life to double tap is found`);
      /* a played moment: the game by its own word and colour, your play beside it, and louder than a small one */
      const cl = []; from = 0;
      for (let t = 0; t < 5; t++) {
        const f = await find('clutch', from); if (!f) break; from = f.i + 1;
        await page.waitForTimeout(60);
        if (!(await pick('.cr-choice[data-i="0"]'))) continue;
        await page.waitForTimeout(420);
        const r = await read(); if (r.up) cl.push(r);
        await page.keyboard.press('Escape'); await page.waitForTimeout(60);
      }
      const fit = (x) => x.res.won != null && x.word === (x.res.won ? 'You win' : 'You lose') && (x.res.won ? x.tone === 'gold' || x.tone === 'good' : x.tone === 'bad') && x.big && x.play && !/undefined/.test(x.play);
      const small = seen.filter((x) => !x.big)[0];
      ok(cl.length >= 3 && cl.every(fit) && small && cl[0].size > small.size, `${tag}: a big game says You win or You lose by the engine's own result, with your play beside it, and louder than a small answer (${cl.map((x) => x.word + ', ' + x.play).join('; ') || 'none'}; ${small ? small.size : '?'}px to ${cl[0] ? cl[0].size : '?'}px)`);
      /* the combine moves the board, which no meter shows */
      const cb = []; from = 0;
      for (let t = 0; t < 4; t++) {
        const f = await find('combine', from); if (!f) break; from = f.i + 1;
        await page.waitForTimeout(60);
        if (!(await pick('.cr-choice[data-i="0"]'))) continue;
        await page.waitForTimeout(400);
        const r = await read(); if (r.up) cb.push(r);
        await page.keyboard.press('Escape'); await page.waitForTimeout(60);
      }
      const said = (p) => p > 60 ? 'Undrafted' : ordinal(p), ordinal = (n) => n + (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');
      ok(cb.some((x) => x.pick[0] !== x.pick[1]) && cb.every((x) => { const r = x.rows.find((y) => y.k === 'pick'); return x.pick[0] === x.pick[1] ? !r : r && r.was === said(x.pick[0]) && r.now === said(x.pick[1]) && r.up === x.pick[1] < x.pick[0]; }), `${tag}: a day at the combine says where the board had you and where it has you now (${cb.map((x) => x.pick.join(' to ')).join(', ')})`);
      /* WHERE HE IS AND WHAT TO PRESS (the owner, 2026-12-23: "not easy to follow").
         The season is four steps with his lit, the line counts the games, one
         button on Now is the loud one, and what a press did stands over the road
         that got him here. Each phase is a life of the engine's, not a mock. */
      const at = await page.evaluate(() => {
        const C = window.RTF_CAREER, st = RTF_CAREER_UI.state(), lg = st.cur.league, out = [];
        const WANT = { combine: 'Combine', draft: 'Draft night', pre: 'Preseason', early: 'Season', mid: 'Season', late: 'Season', po: 'Playoffs', off: 'Summer' };
        for (const ph of Object.keys(WANT)) {
          let hit = null;
          for (let i = 0; i < 60 && !hit; i++) {
            const L = C.newLife({ seed: 'where' + i, league: lg, start: 'draft', pos: C.POS[i % 5] }); let g = 0;
            while (!L.retired && g++ < 500) { if (L.phase === ph && (ph === 'combine' || ph === 'draft' || L.season) && !(ph !== 'combine' && L.pending.length)) { hit = L; break; } if (L.pending.length) C.choose(L, 0); else C.step(L); }
          }
          if (!hit) { out.push({ ph, none: true }); continue; }
          st.cur = hit; RTF_CAREER_UI.paintPress({ beats: [], result: null });
          const li = [...document.querySelectorAll('#cr-trk li')], on = li.filter((x) => x.getAttribute('aria-current') === 'step');
          const loud = [...document.querySelectorAll('#s-car .k-btn')].filter((e) => e.getClientRects().length && !e.classList.contains('k-sec') && !e.closest('.k-scrim'));
          const s = hit.season;
          out.push({ ph, want: WANT[ph], on: on.map((x) => x.textContent), steps: li.length, wide: li.some((x) => x.firstElementChild.nextElementSibling.offsetWidth > x.clientWidth), fill: on[0] ? on[0].querySelector('i').style.width : '', line: document.querySelector('.k-actx b').textContent,
            g: s ? s.g : null, y: s ? s.year : null, loud: loud.map((e) => e.id), card: hit.pending.length });
        }
        return out;
      });
      ok(at.length === 8 && at.every((x) => !x.none && x.on.length === 1 && x.on[0] === x.want && x.steps >= 3 && !x.wide), `${tag}: the season is steps and the one he is in is lit (${at.map((x) => x.ph + ' ' + (x.on || ['none']).join()).join(', ')})`);
      ok(at.filter((x) => /early|mid|late/.test(x.ph)).every((x) => x.line.includes('Game ' + x.g + ' of 82') && x.fill === Math.round(x.g / 82 * 100) + '%') && at.filter((x) => x.ph === 'off').every((x) => x.line === 'Summer ' + x.y), `${tag}: the line counts the games out of 82, and a summer is not Game 82 (${at.map((x) => x.line).join('; ')})`);
      ok(at.filter((x) => !x.card).every((x) => x.loud && x.loud.length === 1 && x.loud[0] === 'cr-next'), `${tag}: one loud button on Now, and it is the one that moves the career (${at.map((x) => (x.loud || []).join('+')).join(', ')})`);
      const first = await find('combine', 0);
      if (first) { await page.waitForTimeout(60); await pick('.cr-choice[data-i="0"]'); await page.waitForTimeout(400); await page.keyboard.press('Escape'); await page.waitForTimeout(60); }
      const order = await page.evaluate(() => { const r = document.querySelector('#cr-stage .cr-result'), b = document.querySelector('#cr-roadbox'); return r ? { road: !!b, top: !b || !!(r.compareDocumentPosition(b) & 4), first: document.querySelector('#cr-stage').firstElementChild === r } : null; });
      ok(!!order && order.top && order.first, `${tag}: what a press did is the first thing on Now (${JSON.stringify(order)})`);
      /* WHAT HAS NO METER IS TOLD TOO (2026-12-23): the engine's `also` rows, quieter than the
         rows above them, with its own was and now, on the sheet and on the receipt after it */
      const alsoFind = (kind, from) => page.evaluate(({ kind, from }) => {
        const C = window.RTF_CAREER, st = RTF_CAREER_UI.state(), lg = st.cur.league;
        const copy = (L) => { const g = L.league; L.league = null; const t = JSON.parse(JSON.stringify(L)); L.league = g; t.league = JSON.parse(JSON.stringify(g)); return t; };
        const show = (L, i) => { st.cur = L; RTF_CAREER_UI.paintPress({ beats: [], result: null }); window.scrollTo(0, 0); return { i }; };
        for (let i = from; i < from + 200; i++) {
          const L = C.newLife({ seed: 'also' + i, league: lg, start: 'draft', pos: C.POS[i % 5] }); let g = 0;
          while (!L.retired && g++ < 1500) {
            const c = L.pending[0];
            if (c && kind === 'po' && c.id === 'moment' && c.ctx.po) return show(L, i);
            if (c && (kind === 'both' || kind === 'only') && c.kind === 'event' && L.stage === 'nba') { const r = C.choose(copy(L), 0); if (r && r.also.length && (kind === 'both' ? r.diff.length : !r.diff.length && !r.tone && r.won == null && !r.beats.length)) { const T = copy(L); C.choose(T, 0); if (!(T.pending[0] && T.pending[0].id === 'moment')) return show(L, i); } }
            if (c && kind === 'tone' && c.kind === 'event' && L.stage === 'nba') { const T = copy(L), r = C.choose(T, 0); if (r && /^(good|bad)$/.test(r.tone) && r.won == null && r.made == null && !r.contest && !(T.pending[0] && T.pending[0].id === 'moment')) return show(L, i); }
            if (!c && kind === 'year' && L.history.length >= 1 && L.phase !== 'off') { const T = copy(L), r = C.ageUp(T); if (r.turned && !T.retired && r.beats.some((b) => b.kind === 'filed')) return show(L, i); }
            /* a year whose close and whole pull a meter opposite ways, and whose summer moved a closing row again (and left one) */
            if (!c && kind === 'against' && L.history.length >= 1 && L.phase === 'off') { const T = copy(L), r = C.ageUp(T), s = r.turned && !T.retired && C.yearSummary(T); if (s && s.start && s.filed && s.filed.some((x) => x.now !== s.meters[x.k]) && s.filed.some((x) => x.now === s.meters[x.k]) && s.filed.some((x) => x.d * (s.meters[x.k] - s.start.meters[x.k]) < 0)) return show(L, i); }
            if (c) C.choose(L, (g + i) % c.options.length); else C.step(L);
          }
        }
        return null;
      }, { kind, from });
      const told7 = async () => { await page.waitForFunction(() => { const g = document.querySelector('#cr-out:not([hidden]) #cr-o-go'); return g && !g.disabled; }, null, { timeout: 3000 }).catch(() => {}); };
      const alsoRead = (q) => page.evaluate((q) => { const box = document.querySelector(q); return box ? { rows: [...box.querySelectorAll('.cr-also li')].map((e) => [e.querySelector('span').textContent, e.querySelector('i').textContent, e.querySelector('b').textContent, e.querySelector('b').className].join(' ')), cut: [...box.querySelectorAll('.cr-also li')].filter((e) => { const a = e.getBoundingClientRect(), b = box.getBoundingClientRect(); return a.right > b.right + 0.5 || a.left < b.left - 0.5; }).length,
        fs: Math.max(0, ...[...box.querySelectorAll('.cr-also li *')].map((e) => parseFloat(getComputedStyle(e).fontSize))), main: Math.min(99, ...[...box.querySelectorAll('.cr-o-r .v b')].map((e) => parseFloat(getComputedStyle(e).fontSize))), word: (box.querySelector('#cr-o-w') || {}).textContent, want: window.__co.r.also.map((x) => [x.label, x.was + ' > ' + x.now, (x.d > 0 ? '+' : '-') + Math.abs(x.d), x.d > 0 ? 'up' : 'down'].join(' ')) } : null; }, q);
      const al = []; from = 0;
      for (let t = 0; t < 6; t++) {
        const f = await alsoFind(t < 4 ? 'both' : 'only', from); if (!f) break; from = t === 3 ? 0 : f.i + 1;
        await page.waitForTimeout(60);
        if (!(await pick('.cr-choice[data-i="0"]'))) continue;
        await told7();
        const s = await alsoRead('#cr-out .cr-out');
        await page.keyboard.press('Escape'); await page.waitForTimeout(60);
        const q = await alsoRead('#cr-stage .cr-result');
        al.push({ s, q, only: t >= 4 });
      }
      const alOk = (x) => x.s && x.q && x.s.want.length && x.s.rows.join('|') === x.s.want.join('|') && x.q.rows.join('|') === x.s.want.join('|') && !x.s.cut && !x.q.cut;
      ok(al.length >= 5 && al.every(alOk), `${tag}: what has no meter (fans, respect, work ethic, durability) is told on the sheet and the receipt, each from what it was to what it is (${al.map((x) => x.s && x.s.rows.join(', ')).join('; ')}${al.every(alOk) ? '' : ' WANT ' + JSON.stringify(al.filter((x) => !alOk(x))[0])})`);
      ok(al.filter((x) => !x.only).every((x) => x.s && x.s.fs && x.s.fs < x.s.main) && al.some((x) => x.only) && al.filter((x) => x.only).every((x) => x.s && !/Locked in/.test(x.s.word)), `${tag}: they are drawn smaller than the meters' rows, and an answer that moved only them does not say Locked in (${al.map((x) => x.s && x.s.word).join(', ')})`);
      /* THE ENGINE'S TONE, where it gives one, is the sheet's */
      const tn = []; from = 0;
      for (let t = 0; t < 4; t++) {
        const f = await alsoFind('tone', from); if (!f) break; from = f.i + 1;
        await page.waitForTimeout(60);
        if (!(await pick('.cr-choice[data-i="0"]'))) continue;
        await told7(); const x = await read(); if (x.up) tn.push(x);
        await page.keyboard.press('Escape'); await page.waitForTimeout(60);
      }
      ok(tn.length >= 3 && tn.every((x) => x.tone === x.res.tone), `${tag}: an answer the engine calls good or bad wears that, not a guess (${tn.map((x) => x.res.tone + ' ' + x.tone).join(', ') || 'none seen'})`);
      /* A PLAYOFF NIGHT IS A ROUND AND A GAME (ctx.po, never a game of the season): on the card, the sheet, the receipt and the scene's board */
      const pn = []; from = 0;
      for (let t = 0; t < 3; t++) {
        const f = await alsoFind('po', from); if (!f) break; from = f.i + 1;
        await page.waitForTimeout(60);
        const want = await page.evaluate(() => { const C = window.RTF_CAREER, L = RTF_CAREER_UI.state().cur, c = L.pending[0], S = window.RTF_SCENES; return { say: C.ROUNDS[c.ctx.po.round] + ' · Game ' + c.ctx.po.n, n: c.ctx.po.n, card: document.querySelector('#cr-card').textContent, boards: S.build(L, null, c).beats.filter((b) => b.board).map((b) => b.board), plates: S.build(L, null, c).beats.filter((b) => b.loud).map((b) => b.role) }; });
        if (!(await pick('.cr-choice[data-i="0"]'))) continue;
        await told7();
        const s = await page.evaluate(() => (document.querySelector('#cr-out .cr-o-top') || {}).textContent || '');
        await page.keyboard.press('Escape'); await page.waitForTimeout(60);
        pn.push({ want, s, q: await page.evaluate(() => (document.querySelector('#cr-stage .cr-result') || {}).textContent || '') });
      }
      ok(pn.length >= 2 && pn.every((x) => x.want.card.includes(x.want.say) && x.s.includes(x.want.say) && x.q.includes(x.want.say) && x.want.boards.length && x.want.boards.every((b) => b === 'GAME ' + x.want.n) && x.want.plates.length && x.want.plates.every((b) => b === x.want.say) && !/undefined/.test(x.s + x.q)), `${tag}: a playoff night says its round and its game on the card, the sheet, the receipt, the scene's board and its plate (${pn.map((x) => x.want.say + ' on ' + x.want.boards.join()).join('; ') || 'none'})`);
      ok(cl.every((x) => /Game \d/.test(x.night)), `${tag}: and any played night says which game it was (${cl.map((x) => x.night).join('; ')})`);
      /* WHY THE METERS MOVED WHEN THE SEASON CLOSED: the engine's rows and reasons on the year summary, its line in the feed, and nothing at all on a save from before they were kept */
      const yr = [];
      for (const [old, kind] of [[false, 'year'], [true, 'year'], [false, 'against']]) {
        await page.evaluate(() => { if (window.__ys) window.RTF_CAREER.yearSummary = window.__ys; }); /* the search reads the engine's own rows */
        if (!(await alsoFind(kind, 0))) break;
        await page.waitForTimeout(500);
        await page.evaluate((old) => { const C = window.RTF_CAREER; if (!window.__ys) window.__ys = C.yearSummary; C.yearSummary = function (L) { const s = window.__ys.apply(this, arguments); if (s && old) s.filed = null; return s; }; const a = C.ageUp; C.ageUp = function () { C.ageUp = a; return (window.__fb = a.apply(this, arguments)); }; document.querySelector('#cr-next').disabled = false; document.querySelector('#cr-next').click(); }, old);
        await page.waitForSelector('#cr-yr-go', { timeout: 8000 }).catch(() => {});
        await page.waitForTimeout(500);
        yr.push(await page.evaluate(() => {
          const s = window.__ys(RTF_CAREER_UI.state().cur), box = document.querySelector('#cr-sheet .cr-yr'); if (!box) return null;
          const rows = [...box.querySelectorAll('#cr-yr-why li')].map((e) => [e.querySelector('span').textContent, e.querySelector('i').textContent, e.querySelector('b').textContent, (e.querySelector('small') || {}).textContent || ''].join(' · '));
          const want = (s.filed || []).map((r) => [r.label, r.was + ' > ' + r.now, (r.d > 0 ? '+' : '') + r.d, r.why].join(' · '));
          const head = !!box.querySelector('.cr-yr-wh'), moved = !!box.querySelector('#cr-yr-moved'), meters = box.querySelectorAll('.cr-yr-m').length, cut = box.scrollWidth - box.clientWidth, over = box.scrollHeight - box.clientHeight, twoUp = !!box.querySelector('.cr-yr-cols');
          /* the year's line and the closing rows, each read for where it says a meter ended */
          const NAME = { Overall: 'ovr', Health: 'health', Morale: 'morale', Fame: 'fame', Coach: 'trust' }, end = Object.assign({ ovr: s.ovrShown }, s.meters), from = s.start ? Object.assign({ ovr: s.ovrShown - s.ovrShownChange }, s.start.meters) : null;
          const said = [...box.querySelectorAll('#cr-yr-moved > span')].map((e) => e.textContent), whole = box.querySelector('#cr-yr-whole'), wh = box.querySelector('#cr-yr-why');
          const sum = {
            head: whole ? whole.textContent : '', first: !!whole && !!wh && !!(whole.compareDocumentPosition(wh) & 4) && whole.nextElementSibling === box.querySelector('#cr-yr-moved'), said,
            ends: said.map((t) => { const m = /^(\w+) (up|down) (\d+) to (\d+)\.$/.exec(t), k = m && NAME[m[1]]; return !!k && !!from && +m[4] === end[k] && (m[2] === 'up' ? 1 : -1) * m[3] === end[k] - from[k]; }),
            rows: [...box.querySelectorAll('#cr-yr-why li')].map((e) => { const k = e.getAttribute('data-k'), a = e.querySelector('.cr-yr-aft'), now = +e.querySelector('i').textContent.split('>')[1], at = a ? +(/^After the offseason: (\d+)\.$/.exec(a.textContent) || [])[1] : now; return { k, at, want: end[k], aft: !!a, need: now !== end[k] }; }),
          };
          /* Change opens the summer's list: its heading is clear of the first of them */
          const ch = box.querySelector('#cr-yr-sm .cr-sm-b'); let gap = null;
          if (ch) { ch.click(); gap = Math.round(document.querySelector('.cr-smp-o').getBoundingClientRect().top - document.querySelector('#cr-smp-h').getBoundingClientRect().bottom); document.querySelector('#cr-smp-x').click(); }
          document.querySelector('#cr-yr-go').click();
          const fb = window.__fb.beats.filter((b) => b.kind === 'filed')[0], li = document.querySelector('#cr-feed > li[data-k="filed"]');
          return { gap, over, twoUp, sum, rows, want, head, moved, meters, cut, feed: li ? { t: li.textContent, icon: !!li.querySelector('.k-ico'), d: getComputedStyle(li.querySelector('span'), '::after').content.replace(/"/g, ''), down: li.classList.contains('down') } : null, fb: fb ? { t: fb.text, d: fb.now - fb.was } : null };
        }));
        await page.waitForTimeout(200);
      }
      await page.evaluate(() => { if (window.__ys) window.RTF_CAREER.yearSummary = window.__ys; });
      ok(yr[0] && yr[0].want.length && yr[0].rows.join('|') === yr[0].want.join('|') && yr[0].cut <= 0, `${tag}: the year summary says why fame, morale and the coach moved when the season closed, in C.yearSummary's rows (${yr[0] ? yr[0].rows.join('; ') || 'none drawn' : 'no summary'})`);
      ok(yr[1] && !yr[1].rows.length && !yr[1].head && yr[1].meters === 4, `${tag}: a save from before the reasons were kept shows what it did before, with no empty heading (${yr[1] ? yr[1].rows.length + ' rows' : 'no summary'})`);
      /* THE YEAR'S TOTAL IS NOT READ AGAINST ITS LAST STEP ("Fame up 14" over "Fame -3"): the line is headed as the whole year and says where
         each meter ended, and a closing row the summer moved again says where that left it, so both land on the figure the meter stands at */
      const sm = yr.filter((x, i) => x && i !== 1).map((x) => x.sum);
      ok(sm.length === 2 && sm.every((x) => x.head === 'The whole year' && x.first && x.said.length && x.ends.every(Boolean)), `${tag}: over the closing rows the headline is the whole year's, and says where each meter ended (${sm.map((x) => (x.head || 'no heading') + ': ' + x.said.join(' ')).join('; ') || 'no summary'})`);
      ok(sm.length === 2 && sm.every((x) => x.rows.length && x.rows.every((r) => r.at === r.want && r.aft === r.need)) && sm[1].rows.some((r) => r.aft) && sm[1].rows.some((r) => !r.aft), `${tag}: every closing row ends on the figure the meter stands at, the summer's answers told when they moved it (${sm.map((x) => x.rows.map((r) => r.k + ' ' + r.at + ' of ' + r.want + (r.aft ? ' after the offseason' : '')).join(', ')).join('; ')})`);
      const gaps = yr.filter(Boolean).map((x) => x.gap).filter((x) => x != null);
      ok(gaps.length && gaps.every((x) => x >= 10), `${tag}: the summer's list stands clear of its heading (${gaps.join(', ') || 'no held summer seen'}px)`);
      if (w >= 920) ok(yr[0] && yr[2] && yr[0].over <= 0 && yr[2].over <= 0 && !yr[1].twoUp, `${tag}: on a desktop a summary with the closing rows is all on screen, nothing under Continue, and one without them is the sheet it was (${yr.map((x) => x && x.over).join(', ')}px past it)`);
      ok(yr[1] && !yr[1].sum.head && yr[1].sum.said.length && yr[1].sum.said.every((t) => /^(\w+ (up|down) \d+|A steady year)\.$/.test(t)), `${tag}: and with no closing rows the headline reads as it always did (${yr[1] ? yr[1].sum.said.join(' ') : 'no summary'})`);
      ok(yr[0] && yr[0].feed && yr[0].feed.t === yr[0].fb.t && yr[0].feed.icon && yr[0].feed.down === yr[0].fb.d < 0 && yr[0].feed.d === (yr[0].fb.d > 0 ? '+' : '') + yr[0].fb.d, `${tag}: the fall is a headline of the feed, in the engine's line, with the meter's icon and the size (${yr[0] && yr[0].feed ? yr[0].feed.t + ' ' + yr[0].feed.d : 'not above the fold'})`);
      /* A TRADE OFF LEANS THE WAY IT WENT, and a card that hands you the ball says so */
      const LEAD = { 'Coach likes it': 'trust', 'People notice': 'fame', 'Feels good': 'morale', 'Good for the body': 'health', 'Closer now': 'bond', 'Money in': 'cash', 'More minutes': 'min' };
      const mixed = seen.filter((x) => x.tone === 'mixed');
      for (let t = 0, at = 0; t < 8 && mixed.length < 3; t++) {
        const f = await find('both', at); if (!f) break; at = f.i + 1;
        await page.waitForTimeout(60);
        if (!(await pick('.cr-choice[data-i="0"]'))) continue;
        await page.waitForTimeout(380);
        const r = await read(); if (r.up && r.tone === 'mixed') mixed.push(r);
        await page.keyboard.press('Escape'); await page.waitForTimeout(60);
      }
      ok(mixed.length >= 1 && mixed.every((x) => LEAD[x.word] ? x.rows.some((r) => r.k === LEAD[x.word] && r.up) && x.rows.length : x.word === 'It costs you' ? x.rows.some((r) => !r.up) : x.word === 'You got better' || x.word === 'Give and take'), `${tag}: a trade off is named by what it gave most of, or says it cost you (${mixed.map((x) => x.word).join(', ') || 'none seen'})`);
      const bf = await find('any', 0);
      if (bf) {
        await page.waitForTimeout(60);
        await page.evaluate(() => { const C = window.RTF_CAREER, was = C.choose; C.choose = function (L) { C.choose = was; const r = was.apply(this, arguments); r.card.ctx = Object.assign({}, r.card.ctx, { b: 'x' }); r.tone = ''; delete r.made; delete r.won; L.pending.unshift({ id: 'moment', kind: 'moment', key: 'x', scene: 'The floor', title: 'x', text: 'x', ctx: { b: 'x' }, options: [{ label: 'a', hint: '' }, { label: 'b', hint: '' }] }); return r; }; });
        await pick('.cr-choice[data-i="0"]'); await page.waitForTimeout(400);
        const r = await read();
        ok(r.up && r.word === 'Your play' && r.tone === 'flat', `${tag}: an answer that puts the ball in your hands says Your play, neither good nor bad (${r.word}, ${r.tone})`);
        await page.keyboard.press('Escape'); await page.waitForTimeout(60);
      } else ok(false, `${tag}: a life with a card is found for the ball in your hands`);
      /* NOTHING TO PRESS IS UNDER THE TOP BAR, from the press itself: pressed from down the page, the next thing is clear of the bar at once, not after a glide */
      const bar = [];
      for (let t = 0; t < 6; t++) {
        const got = await page.evaluate((from) => {
          const C = window.RTF_CAREER, st = RTF_CAREER_UI.state(), lg = st.cur.league;
          for (let i = from; i < from + 60; i++) {
            const L = C.newLife({ seed: 'bar' + i, league: lg, start: 'draft', pos: C.POS[i % 5] }); let g = 0;
            while (!L.retired && g++ < 600) { if (!L.pending.length && (L.phase === 'early' || L.phase === 'mid' || L.phase === 'pre') && L.history.length >= 2) { st.cur = L; RTF_CAREER_UI.paintPress({ beats: [], result: null }); return i; } if (L.pending.length) C.choose(L, 0); else C.step(L); }
          }
          return null;
        }, t * 10);
        if (got == null) break;
        await page.waitForTimeout(80);
        bar.push(await page.evaluate(() => {
          window.scrollTo(0, 600); const y = scrollY;
          document.querySelector('#cr-next').disabled = false; document.querySelector('#cr-next').click();
          const n = document.querySelector('.cr-choice') || document.querySelector('#cr-next'), q = n.getBoundingClientRect();
          return { y, top: Math.round(q.top), bar: Math.round(document.querySelector('.k-actx').getBoundingClientRect().bottom), tk: !!document.querySelector('#tkov:not([hidden])') };
        }));
        await page.waitForTimeout(60);
      }
      ok(bar.length >= 4 && bar.some((x) => x.y > 100) && bar.every((x) => x.top >= x.bar), `${tag}: pressed from down the page, the next thing to press is never under the top bar, not even for a frame (${bar.map((x) => x.top + ' against ' + x.bar + ' from ' + x.y).join('; ')})`);
      /* and on a phone what a press moved is over Age up, not behind it */
      if (touch) {
        const clear = []; from = 0;
        for (let t = 0; t < 14 && clear.length < 4; t++) {
          const f = await find('any', from); if (!f) break; from = f.i + 1;
          await page.waitForTimeout(60);
          if (!(await pick('.cr-choice[data-i="0"]'))) continue;
          await page.waitForTimeout(380); await page.keyboard.press('Escape'); await page.waitForTimeout(700);
          const m = await page.evaluate(() => { const d = document.querySelector('#cr-dock'); if (!d || !d.getClientRects().length) return null; const b = document.querySelector('.cr-meters').getBoundingClientRect(); return { rows: document.querySelectorAll('#cr-stage .cr-rows li').length, foot: Math.round(b.bottom), dock: Math.round(document.querySelector('#cr-next').getBoundingClientRect().top) }; });
          if (m && m.rows <= 3) clear.push(m);
        }
        ok(clear.length >= 2 && clear.every((x) => x.foot <= x.dock), `${tag}: after an answer the four meters stand clear of Age up (${clear.map((x) => x.foot + ' over ' + x.dock).join('; ') || 'none seen'})`);
      }
      /* A GAME 7 YOU PLAYED IS NOT CALLED AGAIN: the court showed it and the outcome told it. One you skipped is called first, then told. */
      if (rm !== 'reduce') {
        const order = [];
        for (const how of ['play', 'skip']) {
          if (!(await find('seven', 0))) break;
          order.push(await page.evaluate(async (how) => {
            const SC = window.RTF_SCENES, C = window.RTF_CAREER, L = RTF_CAREER_UI.state().cur, PU = window.RTF_POSS_UI, was = PU.play, out = [], b = SC.build(L, null, L.pending[0]);
            const zz = (ms) => new Promise((d) => setTimeout(d, ms));
            PU.play = (ov, po) => { const r = po.resolve({ i: 0, extra: {} }); setTimeout(() => po.done(r), 0); return { stop() {} }; };
            let done = false;
            SC.play(b.beats, b.ctx, { card: () => L.pending[0] && L.pending[0].id === 'clutch' ? L.pending[0] : null, choose: (n, x) => C.choose(L, n, x),
              tell: (r, cb) => { out.push('told'); setTimeout(cb, 0); }, follow: (r) => { const p = SC.pickScene(r, L); return p ? SC.build(L, p, null).beats : []; }, done: () => { done = true; } });
            for (let i = 0; i < 400 && !done; i++) {
              const ov = document.querySelector('#scov'), btn = ov.querySelector('[data-ps="' + how + '"]');
              if (ov.classList.contains('sc-hold')) { await zz(30); continue; }
              if (btn && btn.getClientRects().length) { btn.click(); out.length = 0; await zz(20); continue; }
              const who = ov.querySelector('.sc-who b').textContent, tx = ov.querySelector('.sc-tap');
              if (tx && !tx.hidden && out[out.length - 1] !== who) out.push(who);
              ov.querySelector('.sc-stage').click(); await zz(20);
            }
            PU.play = was; if (!done) document.querySelector('#scov').hidden = true;
            return { done, out, booth: SC.CAST.vance.name };
          }, how));
        }
        const at = (o, x) => o.out.indexOf(x);
        ok(order.length === 2 && order.every((o) => o.done) && order[0].out[0] === 'told' && !order[0].out.includes(order[0].booth) && at(order[1], order[1].booth) === 0 && at(order[1], 'told') === 1,
          `${tag}: a Game 7 you played is told once and not called again, and one you skipped is called and then told (${order.map((o) => o.out.join(' > ')).join('; ')})`);
      }
      ok(boom.length === 0, `${tag}: no page errors (${boom.join(' | ') || 'none'})`);
      await ctx.close();
    }
  }
  async function deskWalk(b, serve) {
    section('7d. the desktop layout and the Hall card');
    const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, reducedMotion: 'reduce' });
    const page = await ctx.newPage();
    const boom = [];
    page.on('pageerror', (e) => boom.push(String(e).slice(0, 200)));
    await page.addInitScript(() => { try { localStorage.setItem('rtf.guide.v1', '1'); localStorage.setItem('rtf.scenes.v1', 'off'); } catch (e) {} window.RTF_BOARD_URL = 'http://local.test/sb'; });
    await page.route('**/*', serve);
    await page.goto('http://local.test/hoops/', { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#b-career:not([disabled])', { state: 'attached', timeout: 30000 });
    await page.evaluate(() => document.querySelector('#b-career').click());
    await page.waitForSelector('#cr-go');
    /* what every screen must keep: no sideways scroll, and no control or
       line of copy that runs out of the panel it sits in */
    const sound = () => page.evaluate(() => {
      const de = document.documentElement, cut = [];
      for (const el of document.querySelectorAll('#s-car button, #s-car input, #s-car .k-panel h3, #s-car .cr-final .v, #s-car .cr-final p, #s-car .cr-tot > div')) {
        const r = el.getBoundingClientRect();
        if (!r.width || !r.height) continue;
        const box = el.parentElement.closest('.k-panel, .cr-final, .k-sheet') || document.querySelector('#s-car');
        const q = box.getBoundingClientRect();
        if (r.left < q.left - 1 || r.right > q.right + 1 || r.left < 0 || r.right > de.clientWidth) cut.push((el.id || el.className || el.tagName).toString().slice(0, 30));
        if (el.scrollWidth > el.clientWidth + 1 && getComputedStyle(el).overflowX !== 'visible' && el.tagName !== 'INPUT') cut.push((el.id || el.className || el.tagName) + ' clips its text');
      }
      return { side: de.scrollWidth - de.clientWidth, cut };
    });
    const beside = (a, b2) => page.evaluate(([a, b2]) => {
      const x = document.querySelector(a), y = document.querySelector(b2);
      if (!x || !y) return { ok: false, why: 'missing ' + (!x ? a : b2) };
      const p = x.getBoundingClientRect(), q = y.getBoundingClientRect();
      return { ok: p.right <= q.left + 1 && Math.abs(p.top - q.top) < 40 && p.width > 300 && q.width > 300, why: Math.round(p.left) + '-' + Math.round(p.right) + ' | ' + Math.round(q.left) + '-' + Math.round(q.right) };
    }, [a, b2]);
    /* THE BUILDER: the player and his ratings on the left, the steps on the
       right, the player drawn whole-number big, the start button on screen
       at every step */
    const bs = await beside('.cr-build .cr-preview', '.cr-build .cr-steps');
    ok(bs.ok, `on a desktop the builder's player sits beside its steps (${bs.why})`);
    for (const st of ['player', 'look', 'story', 'start']) {
      await page.click(`[data-bstep="${st}"]`);
      const m = await page.evaluate(() => {
        const go = document.querySelector('#cr-go').getBoundingClientRect(), f = document.querySelector('.cr-pfig .rtf-baller'), set = document.querySelector('.cr-pfig .k-px'), box = document.querySelector('.cr-pfig').getBoundingClientRect();
        const fr = f ? f.getBoundingClientRect() : null, sr = set ? set.getBoundingClientRect() : null;
        return { go: go.top >= 0 && go.bottom <= innerHeight, fw: fr ? fr.width : 0, cover: !!sr && sr.left <= box.left + 1 && sr.right >= box.right - 1 && Math.abs(sr.height - box.height) < 1 && Number.isInteger(sr.height / 80) };
      });
      const s = await sound();
      ok(m.go, `on a desktop the start button is on screen on the ${st} step`);
      ok(m.fw >= 44 * 4 && m.fw % 44 === 0 && m.cover, `on the ${st} step the player is drawn whole-number big on a set that fills his frame (${m.fw}px)`);
      ok(s.side <= 0 && !s.cut.length, `the ${st} step scrolls nowhere sideways and cuts nothing (${s.side}px, ${s.cut.slice(0, 3).join(', ') || 'none'})`);
    }
    await page.click('[data-bstep="player"]');
    /* THE LIFE VIEW: the card beside the stage, and the shades reveal over
       the stage rather than across both columns */
    await page.click('#cr-go');
    await page.waitForSelector('#cr-shades');
    const lv = await beside('.cr-grid > .cr-side', '.cr-grid .cr-shades');
    ok(lv.ok, `on a desktop the shades reveal sits beside the player card, over the stage (${lv.why})`);
    const lm = await page.evaluate(() => { const s = document.querySelector('.cr-side').getBoundingClientRect(), m = document.querySelector('.cr-main').getBoundingClientRect(); return s.right <= m.left + 1 && m.width >= 560; });
    ok(lm, 'and the stage and the card on top are the right column, at least 560px wide');
    let s = await sound();
    ok(s.side <= 0 && !s.cut.length, `the life view scrolls nowhere sideways and cuts nothing (${s.side}px, ${s.cut.slice(0, 3).join(', ') || 'none'})`);
    /* a short window: the held column still shows its foot */
    await page.setViewportSize({ width: 1280, height: 560 });
    await page.evaluate(() => { const c = document.querySelector('.cr-choice') || document.querySelector('#cr-next'); if (c) c.click(); }); await passOut(page);
    await page.waitForTimeout(400);
    const foot = await page.evaluate(async () => {
      const side = document.querySelector('.cr-grid > .cr-side'), sh = side.getBoundingClientRect().height, y0 = side.getBoundingClientRect().top + scrollY;
      window.scrollTo(0, y0 + sh - innerHeight + 40);
      await new Promise((d) => setTimeout(d, 150));
      const r = side.getBoundingClientRect();
      return { b: Math.round(r.bottom), h: innerHeight, tall: Math.round(sh), room: document.documentElement.scrollHeight - innerHeight - scrollY };
    });
    ok(foot.tall > 560 - 64 && foot.room > 0 && foot.b <= foot.h + 1, `in a 1280x560 window the player card's column (${foot.tall}px) shows its foot once scrolled past it (bottom ${foot.b} of ${foot.h})`);
    await page.setViewportSize({ width: 1440, height: 900 });
    /* THE HALL CARD, found by playing the engine, then retired through the page */
    const found = await page.evaluate(() => {
      const C = window.RTF_CAREER, st = RTF_CAREER_UI.state(), lg = st.cur.league;
      for (let i = 0; i < 200; i++) {
        const L = C.newLife({ seed: 'desk' + i, league: lg, start: 'draft', pos: C.POS[i % 5] });
        let g = 0;
        while (!L.retired && g++ < 6000) {
          if (!L.pending.length && L.history.length >= 8) { st.cur = L; RTF_CAREER_UI.paintPress({ beats: [], result: null }); return true; }
          if (L.pending.length) { const c = L.pending[0]; const k = c.options.findIndex((o) => /one more|keep playing|come back|ten day|overseas/i.test(o.label)); C.choose(L, k < 0 ? 0 : k); }
          else C.step(L);
        }
      }
      return false;
    });
    if (found) {
      /* DESKTOP SPACING (2026-12-23): the faults a 1440px window showed, each held where it was */
      await passOut(page); await page.waitForTimeout(200);
      const box = (sel) => page.evaluate((sel) => [...document.querySelectorAll(sel)].filter((e) => e.getClientRects().length).map((e) => { const r = e.getBoundingClientRect(); return { l: Math.round(r.left), r: Math.round(r.right), t: Math.round(r.top), b: Math.round(r.bottom) }; }), sel);
      const hd7 = (await box('.cr-tabsec > .cr-feedh'))[0], sp = (await box('.cr-tabsec'))[0];
      ok(hd7 && sp && hd7.l === sp.l && hd7.r === sp.r, `on a desktop the Story heading runs edge to edge of its panel (${JSON.stringify([hd7, sp])})`);
      const fc = await page.evaluate(() => { const e = document.querySelector('.cr-spec'); const out = {}; for (const odd of [true, false]) { if ((e.children.length % 2 === 1) !== odd) e.lastElementChild.remove(); const a = e.getBoundingClientRect(), z = e.lastElementChild.getBoundingClientRect(); out[odd ? 'odd' : 'even'] = Math.round(a.right - z.left) >= Math.round(a.width) - 1 && Math.abs(z.right - a.right) < 1.5; } return out; });
      ok(fc.odd === true && fc.even === false, `on a desktop the last of an odd number of facts takes its row, and of an even number does not (${JSON.stringify(fc)})`);
      await page.click('#cr-t-team'); await page.waitForTimeout(250);
      await page.evaluate(() => { const t = document.querySelector('[data-tab="team"]'); if (t) t.click(); }); await page.waitForTimeout(250);
      const rot = await page.evaluate(() => { const q = (e) => e.getBoundingClientRect(), li = [...document.querySelectorAll('.cr-tabsec .cr-rot > .cr-rot-r')], sep = document.querySelector('.cr-rot-sep'), h = document.querySelector('.cr-rot-h');
        const far = li.map((e) => { const r = document.createRange(); r.selectNodeContents(e.querySelector('.who b')); return q(e.querySelector('.ovr')).left - r.getBoundingClientRect().right; });
        return { n: li.length, far: Math.round(Math.max(...far)), beside: !!li[5] && q(li[5]).left >= q(li[0]).right && Math.abs(q(li[5]).top - q(li[0]).top) < 2, order: li.slice(1, 5).every((e, i) => q(e).top > q(li[i]).top) && li.slice(6).every((e, i) => q(e).top > q(li[i + 5]).top), heads: sep && Math.abs(q(sep).top - q(h).top) < 2 && [...sep.querySelectorAll('.v')].filter((e) => q(e).width).length === 4 }; });
      ok(rot.n > 5 && rot.beside && rot.order && rot.heads && rot.far < 400, `on a desktop the bench stands beside the starters, in order and under its own headings, and no name is far from its numbers (${JSON.stringify(rot)})`);
      const tp = (await box('.cr-tabsec'))[0];
      await page.click('#cr-t-moves'); await page.waitForSelector('.cr-mvroot'); await page.waitForTimeout(250);
      const mp = (await box('#cr-sheet .cr-mvroot'))[0];
      ok(tp && mp && Math.abs(mp.l - tp.l) <= 1 && Math.abs(mp.r - tp.r) <= 1, `on a desktop Moves stands in the column every other tab stands in (${JSON.stringify([mp, tp])})`);
      await page.click('#cr-t-me'); await page.waitForTimeout(250);
      const ws = await box('.cr-wlist > li > *'), rows = {}; ws.forEach((x) => { (rows[x.t] = rows[x.t] || []).push(x.b); });
      ok(ws.length >= 6 && Object.values(rows).some((v) => v.length === 2) && Object.values(rows).every((v) => v.every((x) => x === v[0])), `on a desktop two things for sale in a row are one height (${ws.length} seen)`);
      await page.click('#cr-quit'); await page.click('#cr-retire-yes');
      for (let k = 0; k < 8 && !(await page.evaluate(() => !!RTF_CAREER_UI.state().last)); k++) { await page.evaluate(() => { const c = document.querySelector('.cr-choice'); if (c) c.click(); }); await page.waitForTimeout(100); }
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.waitForTimeout(300);
      const hb = await beside('.cr-final', '.cr-epi, .cr-cback, .cr-story');
      ok(hb.ok, `on a desktop the Hall card sits beside its back (${hb.why})`);
      /* the set fills the card, whole pixels a cell, the floor under his feet */
      const art = () => page.evaluate(() => {
        const card = document.querySelector('.cr-final'), img = card.querySelector('.cr-hset img'), fig = card.querySelector('.cr-hin .rtf-baller');
        const inner = (card.querySelector('.cr-hcard') || card).getBoundingClientRect(), r = img.getBoundingClientRect();
        const px = r.width / img.naturalWidth;
        return { cover: r.left <= inner.left + 1 && r.top <= inner.top + 1 && r.right >= inner.right - 1 && r.bottom >= inner.bottom - 1,
          whole: Number.isInteger(Math.round(px * 1000) / 1000) && px >= 3, px: Math.round(px * 100) / 100, w: Math.round(r.width), cw: Math.round(inner.width),
          frame: getComputedStyle(card).backgroundImage.indexOf('gradient') >= 0, foil: !!card.querySelector('.cr-foil'), feet: fig ? Math.round(fig.getBoundingClientRect().bottom - inner.top) : -1 };
      });
      let a = await art();
      ok(a.cover && a.whole, `the Hall card's set fills the card at whole pixels a cell (${a.w}px over ${a.cw}, ${a.px}px a cell)`);
      ok(a.frame && a.foil, 'the Hall card wears a cast frame and a foil sheen');
      const fo = await page.evaluate(() => [...document.querySelectorAll('#s-car details.cr-sec.k-fold > summary')].map((e) => { const a = e.getBoundingClientRect(), z = e.parentElement.getBoundingClientRect(); return [Math.round(a.left - z.left), Math.round(z.right - a.right)]; }));
      ok(fo.length >= 1 && fo.every((x) => x.every((n) => n === 0 || n === 1)), `a folded panel's heading is as wide as its panel (${fo.map((x) => x.join(' and ')).join('; ') || 'none'}px in)`);
      s = await sound();
      ok(s.side <= 0 && !s.cut.length, `the Hall card scrolls nowhere sideways and cuts nothing (${s.side}px, ${s.cut.slice(0, 3).join(', ') || 'none'})`);
      /* the type floor on the Hall card and the Vault (batch 4) */
      const tinyH = () => page.evaluate(() => { const out = []; const w = document.createTreeWalker(document.querySelector('#s-car'), NodeFilter.SHOW_TEXT); let n;
        while ((n = w.nextNode())) { if (!n.textContent.trim()) continue; const p = n.parentElement, r = p.getBoundingClientRect(), cs = getComputedStyle(p);
          if (!r.width || !r.height || cs.visibility === 'hidden' || !p.offsetParent) continue; if (parseFloat(cs.fontSize) < 9.95 && out.length < 4) out.push((p.className || p.tagName).toString().split(' ').pop() + ' ' + cs.fontSize); } return out; });
      const th = await tinyH();
      await page.click('#cr-vault2'); await page.waitForTimeout(200);
      const tv = []; for (const v of ['endings', 'careers', 'family']) { await page.click(`[data-vtab="${v}"]`).catch(() => {}); await page.waitForTimeout(120); tv.push(...(await tinyH())); }
      await page.click('#cr-vback'); await page.waitForTimeout(200);
      ok(!th.length && !tv.length, `on a desktop no text on the Hall card or in the Vault is under 10px (${th.concat(tv).slice(0, 4).join('; ') || 'none'})`);
      await page.setViewportSize({ width: 1280, height: 640 });
      await page.waitForTimeout(300);
      await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight / 2));
      await page.waitForTimeout(200);
      const sh = await page.evaluate(() => { const r = document.querySelector('#cr-again').getBoundingClientRect(); return { b: Math.round(r.bottom), h: innerHeight }; });
      ok(sh.b > 0 && sh.b <= sh.h, `in a 1280x640 window New career is on screen halfway down the Hall card's back (bottom ${sh.b} of ${sh.h})`);
      await page.setViewportSize({ width: 390, height: 844 });
      await page.waitForTimeout(400);
      a = await art();
      s = await sound();
      ok(a.cover && a.whole, `on a phone the Hall card's set fills the card at whole pixels a cell (${a.w}px over ${a.cw}, ${a.px}px a cell)`);
      ok(s.side <= 0 && !s.cut.length, `on a phone the Hall card scrolls nowhere sideways and cuts nothing (${s.side}px, ${s.cut.slice(0, 3).join(', ') || 'none'})`);
    } else ok(false, 'the desktop walk found a career to retire');
    ok(boom.length === 0, `no page errors on the desktop walk (${boom.join(' | ') || 'none'})`);
    await ctx.close();
  }
  async function boardWalk(fin) {
  await toBoard.click();
  await page.waitForSelector('#s-board.active .bd-ent');
  const bd = await page.evaluate(() => {
    const on = document.querySelector('#bd-tabs .bd-tab.on');
    const mine = document.querySelector('.bd-row.me');
    const ents = [].slice.call(document.querySelectorAll('.bd-ent'));
    return { tab: on && on.textContent, axes: [].map.call(document.querySelectorAll('#bd-axes button'), (b) => b.textContent).join(','),
      n: ents.length, mine: mine ? mine.querySelector('.bd-meta').textContent : '', count: document.querySelector('#bd-count').textContent };
  });
  ok(bd.tab === 'Career' && bd.axes === 'Legacy,Points,Rings', `the board opens on the Career tab (${bd.tab}; ${bd.axes})`);
  ok(bd.n === 4 && /4 careers/.test(bd.count), `and lists every career filed (${bd.n}, ${bd.count})`);
  ok(/Checker McTest/.test(bd.mine) && new RegExp(fin.v).test(bd.mine), `your row is marked and wears the Hall's verdict ("${bd.mine}")`);
  await page.click('.bd-row.me');
  const opened = await page.evaluate(() => (document.querySelector('.bd-ent.open .bd-team') || {}).textContent || '');
  ok(/Draft/.test(opened) && /points/.test(opened) && !/undefined|NaN/.test(opened), `a row opens into the career ("${opened.slice(0, 70)}")`);
  await page.click('#bd-axes [data-ax="rings"]');
  await page.waitForSelector('#s-board.active .bd-ent');
  const ringsUnit = await page.evaluate(() => (document.querySelector('.bd-rec span') || {}).textContent || '');
  ok(/rings?/.test(ringsUnit), `the Rings order reads in rings ("${ringsUnit}")`);
  await page.click('#b-board-back');
  await page.waitForTimeout(200);
  }
}

/* ── 7b. the scenes ────────────────────────────────────────────────────────
   A draft night career with scenes on, through the real page. The claims:
   the moments are told, a decision is asked INSIDE the scene and answered
   through the engine, Skip never skips a decision, the plain card is under
   every scene, and switching scenes off means no overlay at all. */
async function scenesWalk(b, serve) {
  section('7b. the scenes, through the real page');
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, reducedMotion: 'reduce' });
  const page = await ctx.newPage();
  const boom = [];
  page.on('pageerror', (e) => boom.push(String(e).slice(0, 200)));
  await page.addInitScript(() => { try { localStorage.setItem('rtf.guide.v1', '1'); } catch (e) {} window.RTF_BOARD_URL = 'http://local.test/sb'; });
  await page.route('**/*', serve);
  await page.goto('http://local.test/hoops/', { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('#b-career:not([disabled])', { state: 'attached', timeout: 30000 });
  await page.evaluate(() => document.querySelector('#b-career').click());
  await page.waitForSelector('#cr-go');
  /* The look chosen in the builder is the career's. */
  await page.click('[data-bstep="look"]');
  await page.click('[data-lk="hair"][data-lv="afro"]');
  await page.click('[data-bstep="start"]');
  await page.click('[data-start="gen"]');
  await page.click('[data-bstep="player"]');
  /* The road is generated, and a road can end off the board. This walk is
     about draft night on a podium, so it asks for a road the board likes:
     New draws another, which is what a player does too. */
  for (let k = 0; k < 40; k++) {
    const p = await page.evaluate(() => { const m = /around (\d+)/.exec(window.RTF_CAREER_UI.previewRoad().join(' ')); return m ? +m[1] : 99; });
    if (p <= 20) break;
    await page.click('#cr-dice');
  }
  await page.click('[data-bstep="look"]');
  await page.click('[data-lk="hair"][data-lv="afro"]');
  await page.click('[data-bstep="player"]');
  await page.fill('#cr-name', 'Scene McTest');
  await page.click('#cr-go');
  const look = await page.evaluate(() => RTF_CAREER_UI.state().cur.look);
  /* a live life, kept for the trade plates below: the Hall record at the end
     of the walk carries no league, and a trade is only played on a live one */
  await page.evaluate(() => { window.__liveL = JSON.parse(JSON.stringify(RTF_CAREER_UI.state().cur)); });
  ok(look && look.hair === 'afro', `the builder's look is the career's (${JSON.stringify(look)})`);
  const pic = await page.evaluate(() => !!document.querySelector('.cr-id .rtf-baller'));
  ok(pic, 'the identity card draws the player');

  const seen = {}, rooms = {}, podium = [], jobs = [], looks = [], onStage = [];
  let roomBlur = null;
  let possWait = 0, presses = 0, choseInScene = 0, skipHeld = false, underneath = false, pressBefore = 0, movesPlayed = 0, ticks = 0, lastX = null, years = 0, outs = 0;
  /* 7f, counted on this walk because it is the one with scenes on: every
     press of Age up, the seasons that closed on one, and which board each
     live ticker was. */
  await page.evaluate(() => {
    const C = window.RTF_CAREER, TK = window.RTF_TICKER, age = C.ageUp, play = TK.play;
    window.__age = { n: 0, closed: 0, boards: [], paces: [], missed: 0 };
    C.ageUp = function(L){ const r = age.apply(this, arguments); window.__age.n++; if (r.turned) { const s = C.yearSummary(L); if (s && s.y === L.year - 1) window.__age.closed++; } return r; };
    TK.play = function(d, o){ window.__age.boards.push(d ? d.kind : ''); window.__age.paces.push(o && o.pace > 0 ? o.pace : 1); if (d && d.missed) window.__age.missed++; return play.apply(this, arguments); };
  });
  await page.evaluate(() => { window.played = 0; });
  /* A SCENE NEVER SHOWS ITS PEOPLE IN AN UNDRAWN ROOM (2026-12-21). Every
     frame the overlay is up, the room is read: a 3D room with no trace on it
     yet (no data-res, and no held picture of the same room) must have the
     beat held, the cast and the caption hidden, never a man in a black void.
     And a hold ends: none is longer than the cap in scenes.js. */
  await page.evaluate(() => {
    const w = window.__hold = { frames: 0, bare: 0, held: 0, holds: 0, longest: 0, at: 0, seen: [] };
    const tick = () => {
      const ov = document.querySelector('#scov');
      if (ov && !ov.hidden) {
        const rm = ov.querySelector('.sc-3d');
        const undrawn = !!rm && !rm.hasAttribute('data-res') && !rm._held;
        const hold = ov.classList.contains('sc-hold');
        const vis = (s) => { const e = ov.querySelector(s); return !!e && getComputedStyle(e).visibility !== 'hidden'; };
        w.frames++;
        if (undrawn && (vis('.sc-cast') || vis('.sc-cap'))) { w.bare++; if (w.seen.length < 4) w.seen.push((rm.className.match(/rm-\w+/) || [''])[0]); }
        if (hold) { w.held++; if (!w.at) { w.at = performance.now(); w.holds++; } w.longest = Math.max(w.longest, performance.now() - w.at); } else w.at = 0;
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
  while (presses++ < 1400) {
    /* a beat held for its room is not a press: wait for the room */
    if (await passOut(page)) { presses--; outs++; continue; }
    if (await page.evaluate(() => !!document.querySelector('#scov.sc-hold:not([hidden])'))) { presses--; await page.waitForTimeout(40); continue; }
    const st = await page.evaluate(() => {
      const s = RTF_CAREER_UI.state();
      const ov = document.querySelector('#scov');
      const open = !!(ov && !ov.hidden);
      return { cur: !!s.cur, open, ch: open && !!ov.querySelector('.sc-ch button'),
        who: open ? ov.querySelector('.sc-who b').textContent : '', role: open ? ov.querySelector('.sc-who span').textContent : '',
        commish: s.cur && window.RTF_CAREER.say ? window.RTF_CAREER.say(s.cur, '{commish}') : '', room: open && ov.querySelector('.sc-room') ? ov.querySelector('.sc-room').className : '',
        card: s.cur && s.cur.pending[0] ? s.cur.pending[0].id : null, press: s.cur && s.cur.flags.press || 0,
        plain: !!document.querySelector('#cr-card'),
        /* the look of the shot: the room is not blurred, the cast is drawn on
           whole device pixels, and on the draft stage his feet are on it */
        look: open ? (() => {
          const rm = ov.querySelector('.sc-3d'), back = rm && rm.querySelector('.st-back');
          const cv = [...ov.querySelectorAll('.sc-cast canvas:not(.st-sh)')].filter((c) => c.offsetParent && ov.querySelector('.sc-cast').style.visibility !== 'hidden');
          const dpr = window.devicePixelRatio || 1;
          const whole = (c) => { const q = c.getBoundingClientRect().width * dpr / c.width; return Math.abs(q - Math.round(q)) < 0.02 && Math.round(q) >= 1; };
          const crisp = cv.every(whole) && (!back || !back.width || rm.getAttribute('data-fine') !== '1' || whole(back));
          /* the room is the 3D stage, traced on the figure's own fine grid */
          const three = !!(rm && window.RTF_STAGE && back);
          const sameGrid = !back || !back.width || !cv.length || rm.getAttribute('data-fine') !== '1' || cv.every((c) => Math.abs(c.getBoundingClientRect().width / c.width - back.getBoundingClientRect().width / back.width) < 0.02);
          /* a figure's feet are on its floor spot, where the room's own
             projection puts that spot */
          let feet = null, hidden = null;
          if (three && cv.length) {
            const S = window.RTF_STAGE, spec = S.build(rm.getAttribute('data-room'), JSON.parse(rm.getAttribute('data-o')));
            const box = rm.querySelector('.st3').getBoundingClientRect(), k = cv[0].getBoundingClientRect().width / 44;
            const cc = (rm.getAttribute('data-cam') || '0,0').split(',').map(Number), cam = { ox: cc[0], oy: cc[1] };
            feet = Math.max(...cv.map((c) => { const p = S.project(cam, spec.spots[c.dataset.slot] || spec.spots.main); const r = c.getBoundingClientRect(); return Math.abs(r.top + S.FOOT_Y * k - (box.top + p[1] * k)); }));
            /* and furniture in front of a figure covers him: a host behind the
               studio desk or the draft podium has his feet under its layer */
            const host = cv.find((c) => /host/.test(c.dataset.slot)), l1 = rm.querySelector('.st-l1');
            if (host && l1 && l1.width && /rm-(studio|draft)/.test(rm.className) && rm.getAttribute('data-res') === String(l1.width / Math.round(box.width / k))) {
              const p = S.project(cam, spec.spots[host.dataset.slot]); const r = (l1.width / box.width);
              const x = Math.round((p[0] * k) * r), y = Math.round((p[1] * k - 6) * r);
              hidden = l1.getContext('2d').getImageData(x, y, 1, 1).data[3] > 0;
            }
          }
          return { blur: !!(back && /blur/.test(getComputedStyle(back).filter)), three, sameGrid, cast: cv.length, crisp, feet, hidden, room: rm ? rm.className : '', shot: !!ov.querySelector('.sc-shot') };
        })() : null };
    });
    if (!st.cur && !st.open) break;
    /* A playable moment: the court is up and the meter waits for a press.
       Press it, then let the court finish. */
    const tick = await page.evaluate(() => { const t = document.querySelector('#tkov'); if (t && !t.hidden) { window.tickers = (window.tickers || 0) + 1; document.querySelector('#tk-go').click(); return 1; } return 0; });
    if (tick) { ticks++; continue; }
    /* A POSSESSION PLAYS ON ITS OWN CLOCK, and looking at it is not a press. The
       loop used to spend one on every look: a press of Contest each 50ms of a
       stop, then a tap on the stage each look through the shot and its replay.
       A slow machine draws a possession out, so a career with a few of them ran
       through all 1,400 and never finished (twice on 2026-12-24). It is pressed
       once when it is live and once at its end; between those the walk waits. */
    const poss = await page.evaluate(() => { const l = window.RTF_POSS_UI && window.RTF_POSS_UI.live(); if (!l) return ''; const ph = l.phase(); if (l.__walked === ph || (ph !== 'play' && ph !== 'end')) return 'w'; const g = document.querySelector('#scov .ct-go'); if (!g || !g.offsetParent) return 'w'; l.__walked = ph; g.click(); return ph; });
    if (poss) { if (poss === 'w') { presses--; if (possWait++ > 6000) { lastX = { stuck: 'a possession never ended' }; break; } } else if (poss === 'end') movesPlayed++; await page.waitForTimeout(100); continue; }
    const court = await page.evaluate(() => { const g = document.querySelector('#scov .ct-go'); if (g && g.offsetParent) { g.click(); played++; return 'p'; } return document.querySelector('#scov .sc-court:not(.sc-shot)') ? 'w' : ''; }).catch(() => '');
    if (court) { if (court === 'p') movesPlayed++; await page.waitForTimeout(court === 'w' ? 250 : 50); continue; }
    if (st.open) {
      seen[st.who] = 1;
      if (st.role === 'Commissioner') podium.push(st.who === st.commish && !/^the /i.test(st.who));
      /* The walk runs reduced, and the reduced rule drops every filter, so a
         blur put back would pass unseen. The room is read once with motion on. */
      if (st.look && roomBlur == null) {
        await page.emulateMedia({ reducedMotion: 'no-preference' });
        roomBlur = await page.evaluate(() => { const img = document.querySelector('#scov .st3 .st-back'); return img ? getComputedStyle(img).filter : null; });
        await page.emulateMedia({ reducedMotion: 'reduce' });
      }
      if (st.look) { looks.push(st.look); if (st.role === 'Commissioner' && !st.look.shot && /rm-draft/.test(st.look.room)) onStage.push(st.look.cast > 0 && st.look.feet != null && st.look.feet < 2); }
      if (/^(the commissioner|your coach)$/i.test(st.who)) jobs.push(st.who);
      (st.room.match(/rm-\w+/g) || []).forEach((r) => { rooms[r] = 1; });
      if (st.ch) {
        /* Skip never skips a decision: the button is gone and Escape leaves
           the question up. */
        if (!skipHeld) {
          const shown = await page.evaluate(() => !document.querySelector('#scov .sc-skip').hidden);
          await page.keyboard.press('Escape');
          /* a beat waiting for its room shows its buttons once the room is drawn */
          await page.waitForFunction(() => !document.querySelector('#scov.sc-hold'), null, { timeout: 4000 }).catch(() => {});
          const still = await page.evaluate(() => !!document.querySelector('#scov .sc-ch button') && !document.querySelector('#scov').hidden);
          ok(!shown && still, 'a decision in a scene cannot be skipped past');
          /* And the same card is on the plain screen underneath. */
          underneath = st.plain && !!st.card;
          skipHeld = true;
        }
        pressBefore = st.press;
        await page.evaluate(() => document.querySelector('#scov .sc-ch button').click());
        choseInScene++;
      } else {
        await page.evaluate(() => document.querySelector('#scov .sc-stage').click());
      }
      continue;
    }
    /* A card or Next button that has just arrived is ARMED (disabled for a
       moment so a double tap cannot answer it unseen). element.click() does
       nothing on a disabled button, so the walk waits it out rather than
       spending a press on it, and does not count the wait. */
    if (await turnYear(page)) { presses--; years++; continue; }
    const r = await page.evaluate(() => { const c = document.querySelector('.cr-choice') || document.querySelector('#cr-next'); if (!c) return 'x'; if (c.disabled) return 'w'; c.click(); return c.id === 'cr-next' ? 'n' : 'c'; });
    if (r === 'w') { presses--; await page.waitForTimeout(120); continue; }
    if (r === 'x') { lastX = await page.evaluate(() => ({ html: document.body.innerText.slice(0, 300), scov: !!document.querySelector('#scov:not([hidden])'), tk: !!document.querySelector('#tkov:not([hidden])'), court: !!document.querySelector('.sc-court') })); break; }
  }
  ok(choseInScene > 0 && outs >= choseInScene, `every decision made inside a scene is told its outcome over the room it was made in (${outs} told, ${choseInScene} decisions in scenes)`);
  console.log(`  ${presses} presses in the scenes walk, ${possWait} looks at a possession playing`);
  if (lastX || presses >= 1400) console.log('  walk ended:', presses, JSON.stringify(lastX));
  ok(podium.length > 0 && podium.every(Boolean), `draft night is told from the podium, by the career's own commissioner (${podium.length} beats, ${Object.keys(seen).join(', ')})`);
  ok(looks.length > 0 && looks.every((l) => !l.blur) && roomBlur != null && !/blur/.test(roomBlur), `no scene room is blurred, with motion on or off: pixel art behind the cast stays crisp (${roomBlur})`);
  ok(looks.every((l) => l.crisp), `every figure on a scene's stage is drawn on whole device pixels (${looks.filter((l) => !l.crisp).length} soft)`);
  ok(onStage.length > 0 && onStage.every(Boolean), `the commissioner is drawn, standing on his spot on the draft stage (${onStage.filter(Boolean).length} of ${onStage.length})`);
  ok(looks.length > 0 && looks.every((l) => l.three), `every scene room is the 3D stage, not a flat set (${looks.filter((l) => !l.three).length} flat)`);
  ok(looks.every((l) => l.sameGrid), `the room is traced on the figure's own fine pixel grid (${looks.filter((l) => !l.sameGrid).length} off grid)`);
  ok(looks.filter((l) => l.feet != null).every((l) => l.feet < 2), `every figure's feet are on its floor spot (worst ${Math.max(0, ...looks.map((l) => l.feet || 0)).toFixed(2)}px)`);
  const occl = looks.filter((l) => l.hidden != null);
  ok(occl.length > 0 && occl.every((l) => l.hidden), `furniture in front of a figure covers him: the desk or podium is over a host's feet (${occl.filter((l) => l.hidden).length} of ${occl.length})`);
  ok(jobs.length === 0, `no plate names a person by job alone (${jobs.slice(0, 2).join(', ') || 'none'})`);
  ok(rooms['rm-draft'] && rooms['rm-press'] && rooms['rm-arena'], `the draft stage, the press room and the arena all appear (${Object.keys(rooms).join(', ')})`);
  ok(choseInScene >= 1, `decisions are answered inside scenes (${choseInScene})`);
  {
    const h = await page.evaluate(() => window.__hold);
    ok(h.frames > 100 && h.bare === 0, `no scene shows its cast or its words in a room not yet drawn: the beat waits for the room (${h.bare} bare frames of ${h.frames}${h.seen.length ? ', in ' + h.seen.join(', ') : ''})`);
    ok(h.longest <= 1700, `and a beat never waits longer than the cap (longest ${Math.round(h.longest)}ms over ${h.holds} holds)`);
  }
  {
    /* THE PLAYOFFS PLAY ON THE LIVE TICKER: your games and the rest of the
       bracket (the owner's call, 2026-11-25). Every board the walk met is
       counted by what it was. */
    const age = await page.evaluate(() => window.__age);
    const mine = age.boards.filter((k) => k === 'po' || k === 'pi').length, rest = age.boards.filter((k) => k === 'rest').length;
    ok(ticks >= 3 && mine >= 1 && rest >= 1 && mine + rest === age.boards.length, `the playoffs play on the live ticker: your games and the rest of the bracket (${mine} boards of yours, ${rest} of the bracket playing out, ${ticks} presses)`);
    const own = age.paces.filter((p, i) => age.boards[i] !== 'rest'), out = age.paces.filter((p, i) => age.boards[i] === 'rest');
    ok(rest >= 1 && own.every((p) => p === 1) && out.every((p) => p > 1), `your games keep their speed and the bracket playing out runs faster (${[...new Set(own)].join(', ') || 'none'} against ${[...new Set(out)].join(', ') || 'none'})`);
    ok(rest >= 1 && rest >= age.missed, `a bracket you are not in opens the live ticker too (${age.missed} of the ${rest} played without you from the start)`);
  }
  ok(underneath, 'and the card a scene asks is on the plain screen underneath');
  {
    /* 7f, with scenes on: the main button is Age up, a stretch of the regular
       season goes by with no overlay, and the year summary shows once for
       every season that closed, after the scenes of that press. */
    const age = await page.evaluate(() => window.__age);
    ok(age.n > 0, `with scenes on, the main button plays C.ageUp (${age.n} presses)`);
    ok(age.n > 0 && age.boards.filter((k) => k === 'rs').length === 0, `a stretch of the regular season never opens the live ticker (${age.boards.filter((k) => k === 'rs').length} of ${age.boards.length} boards)`);
    ok(age.closed > 0 && years === age.closed, `the year summary shows once for every season that closed (${years} summaries, ${age.closed} seasons)`);
  }
  const fin = await page.evaluate(() => RTF_CAREER_UI.state().last);
  ok(fin && fin.look && fin.look.hair === 'afro', 'the Hall card keeps the look');
  /* A TRADE'S GM IS NAMED ON HIS PLATE. The page plays a chained scene over
     the career's opening context, which has no trade in it, so a plate read
     there said "General manager, undefined" over no name. Every way a trade
     reaches you is played here the way the page plays it. */
  {
    const plates = await page.evaluate(async () => {
      const S = window.RTF_SCENES, L = window.__liveL, out = [];
      const ways = [{ when: 'summer' }, { when: 'deadline' }, { when: 'season' }, { how: 'ask' }];
      for (let k = 0; k < 12; k++) {
        const w = ways[k % ways.length];
        const b = Object.assign({ kind: 'trade', from: 'BRK', to: 'MIA', oldgm: 'Gary Oldfield', newgm: 'Ned Newman', agent: 'Tess Rowe', fam: 'Mom', famRole: 'mom', oldmate: 'Sam Pike' }, w);
        const L2 = Object.assign({}, L, { year: L.year + k, team: 'MIA' });
        const pick = S.pickScene({ beats: [b] }, L2);
        if (!pick) continue;
        const beats = S.build(L2, pick, null).beats, ctx = S.build(L2, null, null).ctx;
        S.play(beats, ctx, {});
        /* a beat held for its room takes no tap until the room is drawn */
        const unheld = async () => { for (let t = 0; t < 100 && document.querySelector('#scov.sc-hold'); t++) await new Promise((d) => setTimeout(d, 30)); };
        for (let i = 0; i < beats.length; i++) {
          await new Promise((d) => setTimeout(d, 60));
          await unheld();
          const who = document.querySelector('#scov .sc-who');
          if (who && /gm$/.test(beats[i].who || '')) out.push(who.innerText.replace(/\s+/g, ' '));
          const st = document.querySelector('#scov .sc-stage'); if (st) st.click();
        }
        document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
        await new Promise((d) => setTimeout(d, 60));
      }
      return out;
    });
    ok(plates.length > 0 && plates.every((p) => /General manager, \w/i.test(p) && !/undefined/i.test(p) && /Oldfield|Newman/i.test(p)), `every trade GM's plate names him and his club (${plates.slice(0, 2).join(' | ') || 'none seen'})`);
  }
  /* THE BIG ROOMS (the art agent's batch 4, B17 to B19). Found by looking:
     every check was green while the studio's back wall was an empty plane,
     the press room's step and repeat was one word floor to ceiling (LOCKER
     ROOM with no club, MFGIC on a desktop's one cell trace), and the draft
     walk played on a flat set, two men a quarter of a phone high over half a
     screen of seat squares, beside a commissioner with another man's face. */
  {
    const rooms5 = await page.evaluate(async () => {
      const S = window.RTF_STAGE, BL = window.RTF_BALLER, out = {};
      const trace = (R, cw, ch) => new Promise((d) => S.draw(R, cw, ch, 1, d));
      /* a word on the wall keeps every stroke on a one cell trace: a texel of
         WT is a cell or more across and down once the camera turns the wall */
      const a = S.project({ ox: 0, oy: 0 }, [0, 0, -50]), bx = S.project({ ox: 0, oy: 0 }, [S.WT || 1, 0, -50]), by = S.project({ ox: 0, oy: 0 }, [0, -(S.WT || 1), -50]);
      out.texel = [Math.abs(bx[0] - a[0]), Math.abs(by[1] - a[1])];
      /* the studio: the show's name over the video wall, every stroke lit */
      const st = S.build('studio', { c1: '#1d428a', c2: '#ffc72c', oc: '#c06bff', board: '', nick: 'Lakers', kind: 'studio', loud: false, tex: '', outlet: 'THE PAINT ROOM' });
      const word = S.textTex('THE PAINT ROOM', '#ffffff', 1);
      let lit = 0; for (let y = 0; y < word.h; y++) for (let x = 0; x < word.w; x++) if (word.at(x, y) === '#ffffff') lit++;
      const so = await trace(st, 180, 140), sd = so.back.getContext('2d').getImageData(0, 0, so.back.width, so.back.height).data;
      let white = 0; for (let i = 0; i < sd.length; i += 4) if (sd[i] === 255 && sd[i + 1] === 255 && sd[i + 2] === 255) white++;
      out.studio = { fascia: !!st.fascia, lit, white };
      /* the press room: a backdrop in the club's colours, its words the
         club's name and the game's own sponsors, never a real brand */
      const pr = S.build('press', { c1: '#0077c0', c2: '#c4ced4', oc: '', board: '', nick: 'Magic', kind: 'press', loud: false, tex: '' });
      const bare = S.build('press', { c1: '#0077c0', c2: '#c4ced4', oc: '', board: '', nick: '', kind: 'press', loud: false, tex: '' });
      const po = await trace(pr, 180, 140), pd = po.back.getContext('2d').getImageData(0, 0, po.back.width, po.back.height).data;
      const band = new Set(BL.ramp('#c4ced4').map((h) => h.toLowerCase()));
      const hx = (i) => '#' + [pd[i], pd[i + 1], pd[i + 2]].map((v) => v.toString(16).padStart(2, '0')).join('');
      let bandPx = 0; for (let i = 0; i < pd.length; i += 4) if (band.has(hx(i))) bandPx++;
      out.press = { backdrop: !!pr.backdrop, words: pr.words || null, bare: bare.words || null, bandPx };
      /* draft night: the LED wall says the club once, not MAGIC over MAGIC */
      out.draftWall = (S.build('draft', { c1: '#0077c0', c2: '#c4ced4', oc: '', board: 'MAGIC', nick: 'Magic', kind: 'draft', loud: false, tex: '' }).screenWords || null);
      /* the walk itself, played the way the page plays draft night */
      const SC = window.RTF_SCENES, L = window.__liveL, bb = SC.build(L, { id: 'draft', x: { pick: (L.draft && L.draft.pick) || 7 } }, null);
      SC.play(bb.beats, bb.ctx, {});
      const unheld = async () => { for (let t = 0; t < 100 && document.querySelector('#scov.sc-hold'); t++) await new Promise((d) => setTimeout(d, 30)); };
      await new Promise((d) => setTimeout(d, 400));
      await unheld();
      document.querySelector('#scov .sc-stage').click();
      await new Promise((d) => setTimeout(d, 600));
      await unheld();
      const ov = document.querySelector('#scov'), cs = ov._shotStage, rm = ov.querySelector('.sc-3d.rm-draft');
      const stg = ov.querySelector('.sc-stage').getBoundingClientRect(), cv = ov.querySelector('.sc-shot canvas');
      const w = { shot: !!cv, stage3d: !!(rm && rm.offsetParent), bare: !!ov.querySelector('.sc-shot .ct-bare'), cs: !!cs };
      if (cs && rm && cv) {
        const box = rm.querySelector('.st3'), br = box.getBoundingClientRect(), cell = br.height / rm._rows;
        const spec = S.build(rm.getAttribute('data-room'), JSON.parse(rm.getAttribute('data-o'))), cam = (rm.getAttribute('data-cam') || '0,0').split(',').map(Number);
        const p = S.project({ ox: cam[0], oy: cam[1] }, spec.spots.main), cr = cv.getBoundingClientRect();
        w.man = 54 * cs.k / stg.height; w.sameCell = Math.abs(cs.k - cell);
        w.feet = Math.abs(cr.top + (cs.floorY - 62 + S.FOOT_Y) * cs.k - (br.top + p[1] * cell));
        const com = (cs.state.actors || []).find((x) => x.who && x.who !== 'me' && x.who.dress === 'suit' && x.who.age == null && x.who.num === '');
        w.com = !!com && JSON.stringify(com.who.look) === JSON.stringify(BL.lookFor('speaker:' + bb.ctx.commish));
      }
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      out.walk = w;
      return out;
    });
    const REAL = ['NIKE', 'ADIDAS', 'GATORADE', 'STATE FARM', 'KIA', 'BOSE', 'CROCS', 'SUBWAY', 'DOORDASH', 'PELOTON', 'JORDAN', 'PUMA', 'REEBOK', 'UNDER ARMOUR', 'NEW BALANCE', 'SPALDING', 'WILSON', 'TACO BELL', 'AIRBNB', 'GEICO', 'NBA'];
    const words = (rooms5.press.words || []).concat(rooms5.press.bare || []);
    ok(rooms5.texel[0] >= 1 && rooms5.texel[1] >= 1, `a word on a back wall is a cell or more a stroke on the screen, so a one cell trace drops none (${rooms5.texel.map((v) => v.toFixed(2)).join(' by ')})`);
    ok(rooms5.studio.fascia && rooms5.studio.white >= rooms5.studio.lit * 0.9, `the studio wall carries the show's name, every stroke lit on a one cell trace (${rooms5.studio.white} of ${rooms5.studio.lit} texels)`);
    ok(rooms5.press.backdrop && rooms5.press.bandPx >= 150, `the press room has a step and repeat with a band in the club's second colour (${rooms5.press.bandPx} px)`);
    ok(rooms5.press.words && rooms5.press.words.includes('MAGIC') && rooms5.press.bare && !rooms5.press.bare.some((x) => /LOCKER/.test(x)), `the backdrop names the club, and a room with no club never reads LOCKER ROOM (${JSON.stringify(rooms5.press.words)})`);
    ok(words.length > 0 && !words.some((x) => REAL.some((r) => new RegExp('\\b' + r + '\\b').test(x))), `no real brand on the backdrop: the club and the game's own puns only (${[...new Set(words)].join(', ')})`);
    ok(rooms5.draftWall && rooms5.draftWall.length === 1, `once the pick is in, the draft wall names the club one time (${JSON.stringify(rooms5.draftWall)})`);
    const wk = rooms5.walk;
    ok(wk.shot && wk.stage3d && wk.bare && wk.cs, `the draft walk is played on the 3D draft stage, not the court's flat set (${JSON.stringify({ shot: wk.shot, stage3d: wk.stage3d, bare: wk.bare })})`);
    ok(wk.man >= 0.36, `on a phone the man on the stage is more than a third of its height (${((wk.man || 0) * 100).toFixed(0)}%)`);
    ok(wk.sameCell != null && wk.sameCell < 0.01 && wk.feet < 2, `the walk is on the room's own cell grid, his feet on the stage spot (cell off ${(wk.sameCell || 0).toFixed(3)}px, feet off ${(wk.feet || 0).toFixed(2)}px)`);
    ok(wk.com, 'the commissioner who shakes his hand is the one who read the pick: the same face');
  }
  /* EVERY SCENE FILLS ITS FRAME (the owner, on batch 4: "I don't want to see
     any empty space around the scenes. You should be immersed"). A phone's
     wide shot sat under a band of the void above the walls; a desktop's room
     was a small box in the dark, with black beside and under the caption, and
     a medium shot clipped the room to its own scaled box. This walks every 3D
     room, a wide beat and a medium beat, on a phone and a desktop, and samples
     the outer rows and columns of the scene (and its foot above the caption)
     every 4px: a point the room's canvas does not cover, or one the room
     painted as the void over its walls (the renderer's _void mask), is empty,
     and a run of three is a fail. The people the shot is about stay in it. */
  {
    const fillWalk = async () => {
  const S = window.RTF_STAGE, SC = window.RTF_SCENES, st0 = RTF_CAREER_UI.state(), L = window.__liveL || st0.cur || st0.last;
  const sleep = (ms) => new Promise((d) => setTimeout(d, ms));
  const esc = () => { for (let i = 0; i < 8 && SC.isOpen(); i++) document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); };
  const out = [];
  const ROOMS = S.ROOMS.slice();
  for (const room of ROOMS) {
    const who = room === 'studio' ? 'hollis' : room === 'draft' ? 'commish' : 'kim';
    const beats = [{ who, room, pic: null, tx: 'The first line in this room.' }, { who, room, pic: room === 'studio' || room === 'draft' ? null : 'me', pose: 'suit', tx: 'The second line, a little longer, so the caption wraps on a phone screen.' }];
    esc(); await sleep(60);
    const ctx = SC.build(L, null, null).ctx;
    SC.play(beats, ctx, {});
    for (let bi = 0; bi < beats.length; bi++) {
      const ov = document.querySelector('#scov');
      for (let w = 0; w < 120; w++) { const rm = ov.querySelector('.sc-3d'); if (rm && rm.getAttribute('data-fine') === '1') break; await sleep(60); }
      await sleep(250);
      const rm = ov.querySelector('.sc-3d'), back = rm && rm.querySelector('.st-back');
      const W = window.innerWidth, H = window.innerHeight;
      const hud = ov.querySelector('.sc-hud').getBoundingClientRect(), cap = ov.querySelector('.sc-cap').getBoundingClientRect();
      const br = back ? back.getBoundingClientRect() : null, stage = ov.querySelector('.sc-stage');
      const top = Math.ceil(hud.bottom) + 1, bot = H - 2;
      const pts = [];
      for (let x = 1; x < W - 1; x += 4) pts.push(['top', x, top]);
      for (let x = 1; x < W - 1; x += 4) pts.push(['bottom', x, bot]);
      /* and the scene's own foot, just above the caption, where a phone's stage ends */
      for (let x = 1; x < W - 1; x += 4) pts.push(['foot', x, Math.floor(cap.top) - 2]);
      for (let y = top; y < bot; y += 4) { pts.push(['left', 1, y]); pts.push(['right', W - 2, y]); }
      const inCap = (x, y) => x >= cap.left && x <= cap.right && y >= cap.top && y <= cap.bottom;
      const runs = {}, cur = {}, worst = {};
      for (const [edge, x, y] of pts) {
        let bad = 0;
        if (inCap(x, y)) { cur[edge] = 0; continue; }
        const el = document.elementFromPoint(x, y);
        if (!el || el === stage || !stage.contains(el)) bad = 1;
        else if (!br || x < br.left || x >= br.right || y < br.top || y >= br.bottom) bad = 1;
        else {
          const u = Math.floor((x - br.left) / br.width * back.width), v = Math.floor((y - br.top) / br.height * back.height);
          if (back._void && back._void[v * back.width + u]) bad = 2;
        }
        cur[edge] = bad ? (cur[edge] || 0) + 1 : 0;
        if (bad) { worst[edge] = Math.max(worst[edge] || 0, cur[edge]); runs[edge + (bad === 1 ? ':uncovered' : ':void')] = (runs[edge + (bad === 1 ? ':uncovered' : ':void')] || 0) + 1; }
      }
      /* the people the shot is about stay in it, under the bar and above the caption */
      const visBot = Math.min(cap.top, stage.getBoundingClientRect().bottom);
      const shot = ov._shot, figs = [...ov.querySelectorAll('.sc-cast [data-slot]')].filter((f) => !shot || f.dataset.slot === shot);
      const off = figs.map((f) => { const r = f.getBoundingClientRect(); const head = r.top + r.height * 0.06, feet = r.top + r.height * 0.91; return { slot: f.dataset.slot, head: Math.round(head - hud.bottom), feet: Math.round(visBot - feet), l: Math.round(r.left + r.width * 0.25), r: Math.round(W - (r.left + r.width * 0.75)) }; })
        .filter((o) => o.head < -2 || o.feet < -2 || o.l < -2 || o.r < -2);
      out.push({ room, beat: bi, shot: shot || 'wide', worst: Math.max(0, ...Object.values(worst)), runs, off, lens: (ov.querySelector('.sc-lens') || {}).style ? ov.querySelector('.sc-lens').style.transform : '' });
      if (bi < beats.length - 1) { document.querySelector('#scov .sc-stage').click(); await sleep(40); }
    }
    esc(); await sleep(60);
  }
  return out;
};
    const fillOk = (res) => res.filter((r) => r.worst >= 3 || r.off.length);
    const phoneFill = await page.evaluate(fillWalk);
    const dctx = await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, reducedMotion: 'reduce' });
    const dp = await dctx.newPage();
    const dboom = [];
    dp.on('pageerror', (e) => dboom.push(String(e).slice(0, 200)));
    await dp.addInitScript(() => { try { localStorage.setItem('rtf.guide.v1', '1'); } catch (e) {} window.RTF_BOARD_URL = 'http://local.test/sb'; });
    await dp.route('**/*', serve);
    await dp.goto('http://local.test/hoops/', { waitUntil: 'domcontentloaded' });
    await dp.waitForSelector('#b-career:not([disabled])', { state: 'attached', timeout: 30000 });
    await dp.evaluate(() => document.querySelector('#b-career').click());
    await dp.waitForSelector('#cr-go');
    await dp.click('#cr-go');
    await dp.waitForTimeout(600);
    await dp.evaluate(() => { for (let i = 0; i < 8 && window.RTF_SCENES.isOpen(); i++) document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); window.__liveL = JSON.parse(JSON.stringify(RTF_CAREER_UI.state().cur)); });
    const deskFill = await dp.evaluate(fillWalk);
    const show = (res) => fillOk(res).slice(0, 4).map((r) => r.room + ' ' + r.shot + (r.worst >= 3 ? ' ' + JSON.stringify(r.runs) : '') + (r.off.length ? ' off ' + JSON.stringify(r.off) : '')).join('; ');
    const rooms3 = [...new Set(phoneFill.map((r) => r.room))];
    ok(rooms3.length >= 10 && phoneFill.length === rooms3.length * 2 && deskFill.length === phoneFill.length, `the fill walk plays every 3D room twice, wide and medium, at both sizes (${rooms3.join(', ')})`);
    ok(fillOk(phoneFill).length === 0, `on a phone every scene fills its frame, edge to edge, with its people in it (${fillOk(phoneFill).length} of ${phoneFill.length} not: ${show(phoneFill) || 'none'})`);
    ok(fillOk(deskFill).length === 0, `on a desktop every scene fills the window behind its caption, with its people in it (${fillOk(deskFill).length} of ${deskFill.length} not: ${show(deskFill) || 'none'})`);
    ok(!dboom.length, `and nothing threw on the desktop walk (${dboom.join(' | ') || 'none'})`);
    await dctx.close();
  }
  /* Off means off. */
  await page.evaluate(() => { localStorage.setItem('rtf.scenes.v1', 'off'); const a = document.querySelector('#cr-again'); if (a) a.click(); });
  await page.waitForSelector('#cr-go');
  await page.click('[data-bstep="start"]');
  await page.click('[data-start="gen"]');
  const want = await page.evaluate(() => window.RTF_CAREER_UI.previewRoad().join(' '));
  await page.click('#cr-go');
  /* and the career opens on it, open, as the first thing; the first press folds it */
  const rv = await page.evaluate(() => { const r = document.querySelector('#cr-roadbox'); return r ? { open: r.open, text: r.textContent, reveal: !!r.querySelector('.cr-reveal') } : null; });
  ok(rv && rv.open && rv.reveal && /Your road to the draft/.test(rv.text), 'a draft-night career opens on its road to the draft, revealed');
  ok(rv && want.split(' ').slice(0, 6).every((w) => rv.text.includes(w)), 'and it is the road the builder generated');
  let opened = false;
  for (let k = 0; k < 40; k++) {
    if (await passYear(page)) continue;
    const r = await page.evaluate(() => { if (window.RTF_SCENES.isOpen()) return 'o'; const c = document.querySelector('.cr-choice'); if (c) { c.click(); return 'c'; } const n = document.querySelector('#cr-next'); if (n) { n.click(); return 'n'; } return 'x'; });
    if (r === 'o') { opened = true; break; }
    if (r === 'x') break;
  }
  ok(!opened, 'with scenes switched off no scene ever opens');
  ok(boom.length === 0, `no page errors with scenes on (${boom.join(' | ') || 'none'})`);
  console.log(`  ${presses} presses, ${choseInScene} decisions inside scenes, ${movesPlayed} moments played on the court, ${ticks} ticker presses, cast: ${Object.keys(seen).length}`);
  await ctx.close();
}

/* ── 7j. ?go=career: the app icon's Continue career ─────────────────────────
   The owner's batch 6: a shortcut opens straight into the saved career. With
   nothing saved, or the career finished, it lands where a normal open lands,
   never on an empty screen, and it opens no guide or sheet by itself. */
async function continueWalk(b, serve) {
  section('7j. ?go=career opens the saved career, and with none lands on the front page');
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, reducedMotion: 'reduce' });
  const boom = [];
  const visit = async (url) => {
    const pg = await ctx.newPage();
    pg.on('pageerror', (e) => boom.push(String(e).slice(0, 200)));
    await pg.route('**/*', serve);
    await pg.goto(url, { waitUntil: 'domcontentloaded' });
    await pg.waitForSelector('#b-career:not([disabled])', { state: 'attached', timeout: 30000 });
    /* the link is read once the league is in, and taken off the address when it is */
    await pg.waitForFunction(() => !/go=career/.test(location.search), null, { timeout: 15000 }).catch(() => {});
    await pg.waitForTimeout(400);
    return pg;
  };
  const where = (pg) => pg.evaluate(() => {
    const act = document.querySelector('.screen.active');
    const vis = (el) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden'; };
    const pops = [...document.querySelectorAll('[aria-modal="true"], [role="dialog"]')].filter((el) => !el.hidden && vis(el)).map((el) => el.id || el.className);
    return { scr: act ? act.id : null, search: location.search, builder: !!document.querySelector('#cr-go'),
      cur: !!(window.RTF_CAREER_UI.state().cur), label: (document.querySelector('#b-career') || {}).textContent || '', pops };
  });

  /* nothing saved: the front page, as a normal open */
  await ctx.addInitScript(() => { try { localStorage.setItem('rtf.scenes.v1', 'off'); } catch (e) {} window.RTF_BOARD_URL = 'http://local.test/sb'; });
  let pg = await visit('http://local.test/hoops/?go=career');
  let w = await where(pg);
  ok(w.scr === 's-home' && /start your career/i.test(w.label) && !w.cur, `with no career saved, ?go=career lands on the front page with Start on it (${w.scr}, "${w.label}")`);
  ok(w.search === '', `and the link is taken off the address (${JSON.stringify(w.search)})`);
  ok(w.pops.length === 0, `and nothing opens by itself (${w.pops.join(', ') || 'none'})`);

  /* start one, the way a player does: the button, then the builder's start */
  await pg.evaluate(() => document.querySelector('#b-career').click());
  await pg.waitForSelector('#cr-go');
  await pg.click('#cr-go');
  await pg.waitForFunction(() => !!window.RTF_CAREER_UI.state().cur, null, { timeout: 15000 }).catch(() => {});
  const name = await pg.evaluate(() => { const L = window.RTF_CAREER_UI.state().cur; return L ? L.name : null; });
  ok(!!name, `a career is under way to come back to (${name})`);
  await pg.close();

  /* saved: straight into it, the life and not the builder */
  pg = await visit('http://local.test/hoops/?go=career');
  w = await where(pg);
  ok(w.scr === 's-car' && w.cur && !w.builder, `with a career saved, ?go=career opens it (${w.scr}, builder ${w.builder})`);
  ok(await pg.evaluate((n) => document.querySelector('#s-car').textContent.includes(n.split(' ').slice(-1)[0]), name), 'and it is the saved player on screen');
  ok(w.search === '' && w.pops.length === 0, `the link is spent and no guide or sheet opened (${JSON.stringify(w.search)}; ${w.pops.join(', ') || 'none'})`);
  /* a reload after it is an ordinary visit */
  await pg.reload({ waitUntil: 'domcontentloaded' });
  await pg.waitForSelector('#b-career:not([disabled])', { state: 'attached', timeout: 30000 });
  await pg.waitForTimeout(400);
  w = await where(pg);
  ok(w.scr === 's-home' && /continue/i.test(w.label), `a reload after it is the front page, with Continue on it (${w.scr}, "${w.label}")`);
  /* other query strings ride along untouched */
  await pg.close();
  pg = await visit('http://local.test/hoops/?fresh=7&go=career');
  w = await where(pg);
  ok(w.scr === 's-car' && w.search === '?fresh=7', `the rest of the query stays (${JSON.stringify(w.search)})`);
  await pg.close();

  /* a finished career is not one to continue */
  pg = await visit('http://local.test/hoops/');
  await pg.evaluate(() => { const k = window.RTF_CAREER_UI.KEY, s = JSON.parse(localStorage.getItem(k)); s.cur.retired = true; localStorage.setItem(k, JSON.stringify(s)); });
  await pg.close();
  pg = await visit('http://local.test/hoops/?go=career');
  w = await where(pg);
  ok(w.scr === 's-home' && w.pops.length === 0, `with the career finished, ?go=career lands on the front page (${w.scr})`);
  await pg.close();
  ok(boom.length === 0, `no page errors on the link (${boom.join(' | ') || 'none'})`);
  await ctx.close();
}
