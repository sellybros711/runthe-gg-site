/*
 * Run The Floor: the story engine holds together.
 *
 *   node hoops/check-story.mjs            six hundred story careers and the rules they keep
 *   node hoops/check-story.mjs --quick    two hundred
 *
 * Phase C made events data, gave a career memory, people, arcs, hidden traits,
 * a build, a living league, goals and a media feed. Each of those can go wrong
 * in a way nothing throws for: a card about a game dealt after the season is
 * over, a partner named while single, an arc that only ever ends one way, a
 * trait that is revealed and was never there, a real coach in a story. This
 * file plays careers and asks for each property directly.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { checkLeague } from './build/check-league.mjs';
import { launch } from './build/browser.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);
const C = require('./career.js');
const E = require('./engine.js');
const ROWS = require('./data/players.json');
const FX = JSON.parse(fs.readFileSync(path.join(HERE, 'build/fixtures/career-v1-saves.json'), 'utf8'));
const QUICK = process.argv.includes('--quick');
const N = QUICK ? 200 : 600;

const failures = [];
let passed = 0;
function ok(cond, what) { if (cond) passed++; else failures.push(what); }
function section(t) { console.log(`\n${t}\n${'-'.repeat(t.length)}`); }
const clone = (x) => JSON.parse(JSON.stringify(x));
/* The league the checks play: a frozen copy of the rosters (build/check-league.mjs),
   so the weekly roster refresh never moves a check. */
const league = checkLeague(C, ROWS);
const words = (s) => String(s).replace(/\{[a-z0-9]+(?::\w+)?\}/gi, 'X').split(/\s+/).filter(Boolean).length;
const POOLS = { nba: C.EVENTS, am: C.AM_EVENTS, arc: C.ARC_EVENTS, story: C.STORY_EV, team: C.TEAM_EV };

/* One career, every card it was dealt and the state it was dealt in. */
function play(seed, start, pickFn, more) {
  const L = C.newLife(Object.assign({ seed, league, start }, more || {}));
  const r = E.createSeededRNG(E.hashSeed(seed + ':pol'));
  const cards = [];
  let g = 0;
  while (!L.retired && g++ < 4000) {
    if (L.pending.length) {
      const c = L.pending[0];
      cards.push({ c: clone(c), year: L.year, am: !!(L.am && L.stage !== 'nba'), cont: C.continuity(L, c), sd: L.seasonsDone, sl: !!(((L.evlog || {}).sl_first_game || []).length || (L.mem && L.mem['route.undrafted'])) });
      C.choose(L, pickFn ? pickFn(c, r) : Math.floor(r() * c.options.length));
    } else C.step(L);
  }
  return { L, cards };
}

section('1. every event is data the picker can read');
{
  const L = C.newLife({ seed: 'schema', league });
  for (const k in POOLS) for (const id in POOLS[k]) {
    const ev = POOLS[k][id];
    ok(ev.id === id && Array.isArray(ev.phases) && ev.phases.length && Array.isArray(ev.tags) && C.RARITY[ev.rarity] && typeof ev.weight === 'function' && typeof ev.when === 'function',
      `${id}: id, phases, tags, rarity, weight and when are all filled in`);
    let threw = null;
    try { C.reqOk(L, ev.req); } catch (e) { threw = e.message; }
    ok(!threw, `${id}: its prerequisites are all known fields (${threw || 'ok'})`);
  }
  let threw = false;
  try { C.reqOk(L, { nonsense: 1 }); } catch (e) { threw = true; }
  ok(threw, 'an unknown prerequisite is refused, never silently true');
}

section('2. a save from before becomes a story career and grows a story');
{
  /* The original engine retired on 2026-10-15 (the owner's call): an old
     save loads as a story career and the story starts from where it is. */
  for (const k in FX.saves) {
    if (FX.saves[k].retired) continue;
    const L = C.migrate(clone(FX.saves[k]));
    ok(C.storyOn(L), `${k}: it loads as a story career`);
    let g = 0;
    while (!L.retired && g++ < 400) { if (L.pending.length) C.choose(L, 0); else C.step(L); }
    const evs = Object.keys(L.evlog || {}).length, fl = (L.feed || []).length;
    ok(evs > 0 && fl > 0, `${k}: and keeps a story ledger and a feed from there (${evs} events, ${fl} feed lines)`);
  }
  ok(C.storyOn(C.newLife({ seed: 'on', league })) && C.storyOn(C.newLife({ seed: 'off', league, story: false })), 'every new career is a story career, whatever it is asked');
}

const runs = [];
for (let i = 0; i < N; i++) runs.push(play('st' + i, i % 2 ? 'hs' : 'draft'));
/* A COVERAGE CHECK READS MORE THAN THE SWEEP before it calls anything dark.
   The sweep plays today's rosters, and each weekly roster refresh changes
   which of its careers meet a rare node or trait: one that came twice in
   two hundred can come none. So `somewhere` asks the sweep, then plays on
   (careers shared between checks, made only when needed) up to 600 more. A
   node or trait that no career can reach is still dark after all of them. */
const more = [];
function somewhere(hit, cap = 600) {
  if (runs.some(hit)) return true;
  for (let j = 0; j < cap; j++) {
    if (j === more.length) more.push(play('more' + j, j % 2 ? 'hs' : 'draft'));
    if (hit(more[j])) return true;
  }
  return false;
}

section('3. every card says when it is, and the story happens in order');
{
  const NBA = /^(September|December|February|April|Summer) \d{4}$/;
  const AM = /^(Freshman|Sophomore|Junior|Senior) year · (January|December|March|October|Summer)$/;
  /* Phase D's moments between the two: the year away, the weeks before a
     draft, and draft night itself. */
  const AWAY = new RegExp('^(' + Object.values(C.ALT_NAME).join('|') + ') · January$|^Before the \\d{4} draft$|^Draft night \\d{4}$');
  let events = 0, bad = [], cont = [];
  for (const x of runs) for (const k of x.cards) {
    const sev = C.STORY_EV[k.c.id];
    if (k.c.kind !== 'event' || !(C.EVENTS[k.c.id] || C.AM_EVENTS[k.c.id] || C.ARC_EVENTS[k.c.id] || (sev && sev.pool !== 'post'))) continue;
    events++;
    if (!(k.am ? AM : NBA).test(k.c.eyebrow) && !AWAY.test(k.c.eyebrow)) bad.push(k.c.id + ' "' + k.c.eyebrow + '"');
    for (const c of k.cont) cont.push(c);
  }
  ok(events > N * 20, `the sweep met plenty of events (${events})`);
  ok(bad.length === 0, `every event card carries its month (${bad.slice(0, 4).join('; ') || 'all of them'})`);
  ok(cont.length === 0, `no continuity hit on any card (${cont.slice(0, 4).join('; ') || 'none'})`);
  const logs = runs.flatMap((x) => C.continuityLog(x.L));
  ok(logs.length === 0, `no life logged out of order and no memory from the future (${logs.slice(0, 3).join('; ') || 'none'})`);
  /* The scan has to be able to fail: put the regular season back into April. */
  const saved = Object.assign({}, C.STORY_PHASES);
  for (const k in C.STORY_PHASES) delete C.STORY_PHASES[k];
  let hits = 0;
  for (let i = 0; i < 40 && !hits; i++) hits += play('mut' + i, 'draft').cards.reduce((s, k) => s + k.cont.length, 0);
  Object.assign(C.STORY_PHASES, saved);
  ok(hits > 0, `with the April rule removed, the scan reports it (${hits} hits)`);
  const ol = runs.filter((x) => x.cards.some((k) => k.c.id === 'olympics'));
  ok(ol.every((x) => x.cards.filter((k) => k.c.id === 'olympics').every((k) => k.year % 4 === 0)), 'the Olympics come only in Olympic years');
}

section('4. the copy is short');
{
  const L = C.newLife({ seed: 'copy', league });
  const long = [];
  for (const k in POOLS) for (const id in POOLS[k]) {
    const ev = POOLS[k][id];
    const title = typeof ev.title === 'function' ? ev.title(L) : ev.title;
    let text = '';
    try { text = ev.text(L); } catch (e) { text = ''; }
    if (words(title) > 10) long.push(id + ' title ' + words(title));
    if (words(text) > 22) long.push(id + ' text ' + words(text));
    if ((String(text).match(/[.!?](\s|$)/g) || []).length > 3) long.push(id + ' text has more than three sentences');
    for (const o of ev.options) {
      if (words(o.label) > 7) long.push(id + ' label "' + o.label + '"');
      for (const m of o.run.toString().matchAll(/return '([^']+)'/g)) if (words(m[1]) > 16) long.push(id + ' result ' + words(m[1]) + ': ' + m[1].slice(0, 40));
    }
    /* A second take is held to the same limits as the card it stands in for. */
    for (const t of ev.takes || []) {
      const tt = typeof t.title === 'function' ? t.title(L) : t.title;
      let tx = ''; try { tx = t.text(L); } catch (e) { tx = ''; }
      if (words(tt) > 10) long.push(id + ' take title ' + words(tt));
      if (words(tx) > 22) long.push(id + ' take text ' + words(tx));
      if ((String(tx).match(/[.!?](\s|$)/g) || []).length > 3) long.push(id + ' take text has more than three sentences');
      for (const o of t.options) {
        if (words(o.label) > 7) long.push(id + ' take label "' + o.label + '"');
        if (!o.hint || words(o.hint) > 6 || o.hint === o.label) long.push(id + ' take "' + o.label + '" hint');
        if (!Array.isArray(o.rep)) long.push(id + ' take "' + o.label + '" carries no reputation');
        for (const m of o.run.toString().matchAll(/return '([^']+)'/g)) if (words(m[1]) > 16) long.push(id + ' take result ' + words(m[1]) + ': ' + m[1].slice(0, 40));
      }
    }
  }
  ok(long.length === 0, `titles under 11 words, card text under 23 and three sentences, answers under 8, results under 17 (${long.slice(0, 5).join('; ') || 'all'})`);
  /* Run The Tour's shape: a place over the title, and a line under every
     answer saying what the choice is really about. */
  const bare = [];
  for (const k in POOLS) for (const id in POOLS[k]) {
    const ev = POOLS[k][id];
    const tag = typeof ev.tag === 'function' ? ev.tag(L) : ev.tag;
    if (!tag || words(tag) > 3) bare.push(id + ' tag');
    for (const o of ev.options) if (!o.hint || words(o.hint) > 6 || o.hint === o.label) bare.push(id + ' "' + o.label + '"');
  }
  ok(bare.length === 0, `every card names its place in three words or less, and every answer has a line under it of six or less (${bare.length} missing: ${bare.slice(0, 5).join('; ') || 'none'})`);
}

section('5. arcs: set up, escalate, pay off, and end more than one way');
{
  const how = {}, nodes = {};
  let early = 0;
  for (const x of runs) {
    for (const id in x.L.arcs || {}) { const a = x.L.arcs[id]; if (a.done && a.done !== 'faded') (how[id] = how[id] || new Set()).add(a.done); }
    for (const k of x.cards) if (C.ARC_EVENTS[k.c.id]) { nodes[k.c.id] = (nodes[k.c.id] || 0) + 1; const id = k.c.id.split('_')[1]; const a = x.L.arcs[id]; if (a && k.year < a.at) early++; }
  }
  const arcs = [...new Set(Object.keys(C.ARC_EVENTS).map((n) => n.split('_')[1]))];
  ok(arcs.length >= 6, `six arcs or more (${arcs.join(', ')})`);
  /* Every arc is WRITTEN to end two ways or more: read off the nodes. */
  const SRC = fs.readFileSync(path.join(HERE, 'career.js'), 'utf8');
  for (const id of arcs) {
    const tags = new Set();
    for (const m of SRC.matchAll(new RegExp("end: \\['" + id + "', '([a-z]+)'\\]", 'g'))) tags.add(m[1]);
    for (const m of SRC.matchAll(new RegExp("arcEnd\\(L, '" + id + "', ([^)]*)\\)", 'g'))) for (const q of m[1].matchAll(/'([a-z]+)'/g)) tags.add(q[1]);
    ok(tags.size >= 2, `${id} is written to end at least two ways (${[...tags].join(', ') || 'none'})`);
  }
  /* And the ones this sweep settled often enough to judge DID end two ways.
     A rare arc (a legend one, a farewell season) is judged by the 1,000
     career simulator's "events never dealt", not by a sample of two hundred. */
  for (const id of arcs) {
    const n = runs.filter((x) => x.L.arcs && x.L.arcs[id] && x.L.arcs[id].done && x.L.arcs[id].done !== 'faded').length;
    if (n >= 12) ok(how[id].size >= 2, `${id} settles at least two ways in the sweep (${[...how[id]].join(', ')} over ${n})`);
  }
  const dark = Object.keys(C.ARC_EVENTS).filter((n) => !nodes[n] && !C.ARC_EVENTS[n].authored && !somewhere((x) => x.cards.some((k) => k.c.id === n)));
  ok(dark.length === 0, `every arc node is dealt somewhere (${dark.join(', ') || 'all'})`);
  ok(early === 0, 'no arc node comes before its setup');
  const once = runs.every((x) => { const seen = {}; return x.cards.every((k) => !C.ARC_EVENTS[k.c.id] || !(seen[k.c.id] = (seen[k.c.id] || 0) + 1) || seen[k.c.id] === 1); });
  ok(once, 'an arc node is dealt at most once in a career');
}

section('6. memory and callbacks point backwards');
{
  const L = C.newLife({ seed: 'mem', league });
  C.remember(L, 'arc.feud.won', true);
  ok(C.callback(L, 'arc.feud.won') === '', 'a memory from this season is not called back yet');
  L.year += 2;
  ok(/two seasons ago\.$/.test(C.callback(L, 'arc.feud.won')), `two seasons on it says so (${C.callback(L, 'arc.feud.won')})`);
  L.year += 5;
  ok(/back in \d{4}-\d{2}\.$/.test(C.callback(L, 'arc.feud.won')), `seven seasons on it names the season (${C.callback(L, 'arc.feud.won')})`);
  const fut = runs.filter((x) => Object.values(x.L.mem || {}).some((m) => m.y > x.L.year));
  ok(fut.length === 0, 'no career remembers anything from after it ended');
}

section('7. traits are revealed by play, and only the ones you have');
{
  const seen = {};
  let wrong = 0;
  for (const x of runs) for (const k in x.L.traits) { const t = x.L.traits[k]; if (t.known) { seen[k] = (seen[k] || 0) + 1; if (!t.has || !t.why) wrong++; } }
  ok(wrong === 0, 'every revealed trait is one the career has, with a reason');
  const dark = C.TRAITS.filter((k) => !seen[k] && !somewhere((x) => x.L.traits[k] && x.L.traits[k].known));
  ok(dark.length === 0, `every trait is revealed somewhere (${dark.join(', ') || 'all fifteen'})`);
}

section('8. the people are invented, and the card about them is about them');
{
  const real = new Set(C.COACH_NAMES);
  for (const c in (league.roster || {})) for (const p of league.roster[c] || []) real.add(p.n);
  const leak = [];
  for (const x of runs) for (const id in x.L.people || {}) if (real.has(x.L.people[id].n)) leak.push(x.L.people[id].n);
  ok(leak.length === 0, `no real player or coach in any person ledger (${leak.slice(0, 3).join(', ') || 'none'})`);
  const feedLeak = [];
  for (const x of runs) for (const f of x.L.feed || []) for (const n of C.COACH_NAMES) if (f.t.indexOf(n) >= 0) feedLeak.push(n);
  ok(feedLeak.length === 0, `no real coach in the news feed (${feedLeak.slice(0, 3).join(', ') || 'none'})`);
  /* An agent card is about the agent you had when it was dealt. */
  const L = C.newLife({ seed: 'agent', league });
  const was = C.say(L, '{agent}');
  L.pending.unshift({ id: 'agent_pitch', kind: 'event', key: 'off:agent_pitch', title: '', text: '', options: [{ label: 'a' }, { label: 'b' }] });
  C.choose(L, 0);
  const p = L.people['agent:' + was];
  ok(p && p.rel <= -40, `switching agents is held against the old one, not the new (${was}: ${p ? p.rel : 'missing'})`);
  const avg = runs.reduce((s, x) => s + Object.keys(x.L.people || {}).length, 0) / runs.length;
  ok(avg >= 8, `a career meets a real cast of people (${avg.toFixed(1)} a career)`);
}

section('9. a living league: one MVP, one champion, every season');
{
  let seasons = 0, noMvp = 0, noChamp = 0, clash = 0;
  for (const x of runs) {
    const L = x.L;
    const names = (L.league.figs || []).map((f) => f.n);
    if (names.indexOf(L.name) >= 0 || (L.rival && names.indexOf(L.rival.name) >= 0)) clash++;
    for (const h of L.history) {
      seasons++;
      if (!L.league.champs || !L.league.champs[h.y]) noChamp++;
    }
    if (L.history.some((h) => !h.mvpBy)) noMvp++;
    if (L.history.some((h) => (h.aw || []).indexOf('mvp') >= 0 && h.mvpBy !== L.name)) noMvp++;
  }
  ok(seasons > N * 5, `the sweep played seasons (${seasons})`);
  ok(noChamp === 0, `every NBA season has a champion on record (${noChamp} missing)`);
  ok(noMvp === 0, `every season names an MVP, you or somebody else (${noMvp} careers short)`);
  ok(clash === 0, 'no invented league star shares a name with you or your rival');
}

section('10. goals are offered, chased, and judged');
{
  const G = runs.flatMap((x) => x.L.goals || []);
  ok(G.length > N * 5, `goals are set most seasons (${G.length})`);
  const share = G.filter((g) => g.met).length / Math.max(1, G.length);
  ok(share > 0.25 && share < 0.8, `a goal is a real ask: met ${(share * 100).toFixed(0)}% of the time`);
  const kinds = new Set(G.map((g) => g.k));
  ok(kinds.size >= 7, `goals fit many careers (${[...kinds].join(', ')})`);
}

section('12. Phase D: origins, routes, endings, epilogues and the legend switch');
{
  /* Every origin can be chosen, and it is the one the career reports. */
  for (const k of C.ORIGIN_KEYS) {
    const L = C.newLife({ seed: 'or' + k, league, start: 'hs', origin: k });
    ok(L.origin === k && C.legacy(L).origin === C.ORIGINS[k].name, `the ${k} origin is kept and reported`);
  }
  const anyOrigin = C.newLife({ seed: 'or-any', league });
  ok(C.ORIGIN_KEYS.indexOf(anyOrigin.origin) >= 0, 'with none chosen, one is drawn from the list');
  /* The legend switch, off: no legend card in a single career, ever. */
  let legendOff = 0, legendOn = 0;
  for (let i = 0; i < Math.ceil(N / 4); i++) {
    for (const k of play('lgoff' + i, i % 2 ? 'hs' : 'draft', null, { legend: false }).cards) if (C.evById(k.c.id) && C.evById(k.c.id).legend) legendOff++;
  }
  for (const x of runs) for (const k of x.cards) if (C.evById(k.c.id) && C.evById(k.c.id).legend) legendOn++;
  ok(legendOff === 0, `with legend moments switched off, none is dealt (${legendOff})`);
  ok(legendOn > 0, `with them on, the sweep meets some (${legendOn}), so the zero above means something`);
  /* Routes are recognized from what the career did, and only known ones. */
  const met = new Set();
  let unknown = [];
  for (const x of runs) for (const r of C.routesOf(x.L)) { met.add(r); if (!C.ROUTES[r]) unknown.push(r); }
  ok(unknown.length === 0, `every recognized route is in the catalog (${unknown.slice(0, 3).join(', ') || 'all'})`);
  ok(met.size >= 12, `the sweep recognized many routes (${met.size} of ${Object.keys(C.ROUTES).length})`);
  /* Endings: a catalog of thirty or more, and every finished career has one. */
  ok(C.ENDING_COUNT() >= 30, `thirty endings or more in the catalog (${C.ENDING_COUNT()})`);
  const done = runs.filter((x) => x.L.history.length && x.L.retired);
  const bare = done.filter((x) => !(x.L.final && x.L.final.ending && x.L.final.ending.tier));
  ok(done.length > 20 && bare.length === 0, `every finished NBA career carries an ending (${done.length - bare.length} of ${done.length})`);
  const tierIds = new Set(Object.keys(C.HOF_TIERS));
  ok(done.every((x) => tierIds.has(x.L.final.ending.tier)), 'every ending tier is one of the catalog\'s');
  /* Every road out of the game has its epilogue, and it closes the career. */
  for (const p of C.AFTER_PATHS) ok(!!C.STORY_EV['ep_' + p[0]], `the ${p[0]} path has an epilogue`);
  const eps = done.filter((x) => x.cards.some((k) => /^ep_/.test(k.c.id)));
  ok(eps.length > 10, `finished careers meet their epilogue (${eps.length})`);
  /* Real people stay on the court in everything Phase D wrote. */
  const L = C.newLife({ seed: 'tok', league });
  const real = [];
  const AUTH = Object.assign({}, C.STORY_EV);
  for (const id in C.ARC_EVENTS) if (C.ARC_EVENTS[id].authored) AUTH[id] = C.ARC_EVENTS[id];
  const SRC = fs.readFileSync(path.join(HERE, 'career.js'), 'utf8');
  for (const id in AUTH) {
    const at = SRC.search(new RegExp('\\n  ' + id + ': '));
    if (at < 0) { real.push(id + ' (not found in the source)'); continue; }
    const rest = SRC.slice(at + 4);
    const m = rest.search(/\n  [a-z0-9_]+: |\n\}\);/);
    const chunk = rest.slice(0, m < 0 ? 3000 : m);
    if (C.BASKETBALL_ONLY[id]) continue;
    for (const t of C.REAL_TOKENS) if (new RegExp('\\{' + t + '(:[a-z]+)?\\}').test(chunk)) real.push(id + ' {' + t + '}');
  }
  ok(real.length === 0, `no Phase D card puts a real player or coach in a story (${real.slice(0, 4).join(', ') || 'none'})`);
  ok(Object.keys(AUTH).length >= 150, `Phase D wrote the content it claims (${Object.keys(AUTH).length} cards)`);
  void L;
}

section('14. the game narrates, and a card that comes back comes back different');
{
  /* The narrator's line, the second takes and the varied system cards are a
     story career's alone. Played here as a player meets them: the line is
     short, true to the moment, never unfilled, and not on every card; a card
     dealt again in one career never repeats the take it was last dealt in;
     every take is met somewhere; and a career from before the story engine
     sees none of it. */
  const DASH = new RegExp('[' + String.fromCharCode(8211, 8212) + ']');
  const runs = [];
  for (let i = 0; i < 40; i++) runs.push(play('narr' + i, i % 2 ? 'hs' : 'draft'));
  let cards = 0, led = 0, bad = [], longLead = [];
  const takeSeen = {}, takeN = {}, repeatSame = [], titles = {};
  for (const x of runs) {
    const last = {};
    for (const k of x.cards) {
      const c = k.c;
      cards++;
      if (c.lead) {
        led++;
        if (/\{[a-z0-9]+(?::\w+)?\}|undefined|NaN/.test(c.lead) || DASH.test(c.lead)) bad.push(c.id + ': ' + c.lead);
        if (words(c.lead) > 16) longLead.push(c.lead);
      }
      if (c.take != null) {
        (takeSeen[c.id] = takeSeen[c.id] || new Set()).add(c.take); takeN[c.id] = (takeN[c.id] || 0) + 1;
        if (last[c.id] != null && last[c.id] === c.take) repeatSame.push(c.id);
        last[c.id] = c.take;
      } else if (C.EVENTS[c.id] && C.EVENTS[c.id].takes || C.AM_EVENTS[c.id] && C.AM_EVENTS[c.id].takes) {
        (takeSeen[c.id] = takeSeen[c.id] || new Set()).add(0); takeN[c.id] = (takeN[c.id] || 0) + 1;
        if (last[c.id] === 0) repeatSame.push(c.id);
        last[c.id] = 0;
      }
      (titles[c.id] = titles[c.id] || new Set()).add(c.title.replace(/\d+/g, '#'));
    }
  }
  const share = led / cards;
  ok(share > 0.15 && share < 0.6, `the narrator speaks on some cards and not all of them (${(share * 100).toFixed(0)}% of ${cards})`);
  ok(!bad.length, `every narrator line is filled in and carries no dash (${bad.slice(0, 3).join(' | ') || 'all'})`);
  ok(!longLead.length, `every narrator line is sixteen words or less (${longLead.slice(0, 2).join(' | ') || 'all'})`);
  ok(!repeatSame.length, `a card dealt again in one career never comes back as the same take (${repeatSame.slice(0, 4).join(', ') || 'none'})`);
  const withTakes = [...Object.keys(C.EVENTS), ...Object.keys(C.AM_EVENTS)].filter((id) => (C.EVENTS[id] || C.AM_EVENTS[id]).takes);
  const dark = [];
  /* A card dealt a few times here can show one take by chance: forty careers
     on today's rosters deal it to whom they deal it, and two deals of a two
     take card match half the time. So a card that looks dark is played on
     until it has been dealt in forty more careers that reach it. A card whose
     takes are never dealt is dark in all of them; one that was unlucky here
     shows a second take within a few. */
  const seenOf = (id, from) => {
    const s = new Set(from);
    for (let j = 0, met = 0; j < 400 && met < 40 && s.size < 2; j++) {
      const x = play('narrx' + j, j % 2 ? 'hs' : 'draft');
      let hit = false;
      for (const k of x.cards) if (k.c.id === id) { s.add(k.c.take || 0); hit = true; }
      if (hit) met++;
    }
    return s;
  };
  for (const id of withTakes) {
    const n = ((C.EVENTS[id] || C.AM_EVENTS[id]).takes.length) + 1, s = takeSeen[id];
    if (s && takeN[id] >= 4 && s.size < Math.min(n, 2) && seenOf(id, s).size < Math.min(n, 2)) dark.push(id);
  }
  ok(withTakes.length >= 25 && !dark.length, `${withTakes.length} cards carry other takes, and each one dealt four times or more here showed more than one (${dark.join(', ') || 'all'})`);
  const one = ['clutch', 'retire', 'injury', 'coach_review'].filter((id) => titles[id] && titles[id].size < 2);
  ok(!one.length, `the system cards are put more than one way (${['clutch', 'retire', 'injury', 'coach_review'].map((id) => id + ' ' + (titles[id] ? titles[id].size : 0)).join(', ')})`);
}

section('15. nothing reads the same twice: the summer, the goal and the answers');
{
  /* A card that comes back every season (the summer, the goal, Game 7, an
     injury, a free agency) is the most read copy in the game, so it is the
     copy most able to feel like a loop. What is held: across a career the
     exact same card text, the exact same set of answers and the exact same
     title come back rarely, the summer reads off the season it follows, and
     last year's goal is named rather than gestured at. Measured before this
     pass: 11.5 repeated texts, 10.9 repeated answer sets and 18.6 repeated
     titles a career. */
  const N = 40;
  let rt = 0, ro = 0, rti = 0, sum = 0, sumFact = 0, named = 0, back = 0, longSum = [];
  for (let i = 0; i < N; i++) {
    const x = play('fresh' + i, i % 2 ? 'hs' : 'draft');
    const T = {}, O = {}, Ti = {};
    for (const k of x.cards) {
      const c = k.c, op = c.options.map((o) => o.label).join('/');
      if (T[c.text]) rt++; if (O[op]) ro++; if (Ti[c.title]) rti++;
      T[c.text] = O[op] = Ti[c.title] = 1;
      if (c.id === 'training' && !/college|campus|school/i.test(c.title + c.text)) {
        sum++;
        if (/\d/.test(c.text) || /All-Star|ring|year \d|bench|rotation/.test(c.text)) sumFact++;
        if (words(c.text) > 22) longSum.push(c.text);
      }
      if (c.id === 'goal' && /Last year/.test(c.text)) { back++; if (/Last year(?:'s goal is still on the wall)?:? ?(?:you said )?[a-z]/.test(c.text) && !/hit yours|missed yours/.test(c.text)) named++; }
    }
  }
  ok(rt / N < 4, `a career rarely reads the same card text twice (${(rt / N).toFixed(1)} a career)`);
  ok(ro / N < 4, `a career rarely meets the same set of answers twice (${(ro / N).toFixed(1)} a career)`);
  ok(rti / N < 6, `a career rarely reads the same title twice (${(rti / N).toFixed(1)} a career)`);
  ok(sum > 100 && sumFact / sum > 0.4, `the summer card says something true about the season it follows (${sumFact} of ${sum})`);
  ok(!longSum.length, `the summer card is 22 words or less (${longSum.slice(0, 2).join(' | ') || 'all'})`);
  ok(back > 20 && named / back > 0.8, `last year's goal is named when it is brought up (${named} of ${back})`);
  /* SUMMER LEAGUE "AGAIN" NEEDS A FIRST TIME. A player was offered Play
     Summer League again in his first summer as a pro. A rookie is offered it
     plain, and not at all if this summer already sent him to Vegas; from his
     second summer it says again. */
  let rookAgain = 0, rookTwice = 0, rookPlain = 0, laterAgain = 0;
  for (let i = 0; i < 80; i++) {
    const x = play('slg' + i, i % 2 ? 'hs' : 'draft');
    for (const k of x.cards) {
      if (k.c.id !== 'training' || k.am) continue;
      const L0 = k.c.options.map((o) => o.label).join('|');
      if (k.sd === 0) { if (/Summer League again|Vegas again/.test(L0)) rookAgain++; if (k.sl && /Summer League|Vegas/.test(L0)) rookTwice++; if (/Play Summer League(?! again)/.test(L0)) rookPlain++; }
      else if (k.sd <= 2 && /Summer League again|Vegas again/.test(L0)) laterAgain++;
    }
  }
  ok(!rookAgain, `a rookie is never offered Summer League "again" (${rookAgain})`);
  ok(!rookTwice, `a rookie already sent to Vegas this summer is not offered it again (${rookTwice})`);
  ok(rookPlain > 0 && laterAgain > 0, `the first summer offers it plain and a later one says again (${rookPlain} plain, ${laterAgain} again)`);
}

section('17. an answer matters later: every remembered answer is read, every arc forks on it');
{
  /* ANSWERS THAT MATTER (the owner's call, 2026-10-16). Measured before:
     81 of 103 keys an answer remembers were never read again, and 14 arcs
     started the same way whatever the player said. Read off the parts, so a
     new card that remembers something nobody reads fails here. */
  const DIR = path.join(HERE, 'career');
  const src = fs.readdirSync(DIR).filter((f) => f.endsWith('.js')).map((f) => fs.readFileSync(path.join(DIR, f), 'utf8')).join('\n');
  const set = new Set();
  for (const m of src.matchAll(/\bset: '([^']+)'/g)) set.add(m[1]);
  for (const m of src.matchAll(/\bset: \[([^\]]*)\]/g)) for (const k of m[1].matchAll(/'([^']+)'/g)) set.add(k[1]);
  const read = new Set(Object.keys(C.CALLBACKS));
  for (const m of src.matchAll(/recall\(L, '([^']+)'/g)) read.add(m[1]);
  for (const m of src.matchAll(/\bcb: '([^']+)'/g)) read.add(m[1]);
  for (const m of src.matchAll(/\b(?:mem|notMem): \[([^\]]*)\]/g)) for (const k of m[1].matchAll(/'([^']+)'/g)) read.add(k[1]);
  const unread = [...set].filter((k) => !read.has(k)).sort();
  ok(set.size > 80, `the answers' memories are found (${set.size})`);
  ok(!unread.length, `every memory an answer leaves is read again (${unread.join(', ') || 'all ' + set.size})`);
  /* A card whose every answer starts the same arc must start it differently
     (its data, or what it remembers), and every field an answer hands an arc
     is read by the arc. */
  const blocks = src.split(/\n  (?=[a-z][a-z0-9_]*: \{)/);
  const same = [], fields = [];
  for (const b of blocks) {
    const id = b.slice(0, b.indexOf(':'));
    const opts = b.split(/\bO\(/).slice(1);
    if (opts.length < 2) continue;
    const starts = opts.map((o) => { const m = o.match(/start: \[('[a-z0-9]+')[^\]]*?(\{[^}]*\})?\]/); return m ? { arc: m[1], d: m[2] || '', set: (o.match(/\bset: (\[[^\]]*\]|'[^']+')/) || [])[1] || '' } : null; });
    for (const st of starts) if (st && st.d) for (const f of st.d.matchAll(/([a-z]+): /g)) fields.push([id, st.arc.slice(1, -1), f[1]]);
    if (starts.every(Boolean) && new Set(starts.map((x) => x.arc)).size === 1 && new Set(starts.map((x) => x.d + '|' + x.set)).size === 1) same.push(id);
  }
  ok(blocks.length > 300, `the cards are found (${blocks.length})`);
  ok(!same.length, `no card starts the same arc the same way whatever you answer (${same.join(', ') || 'none'})`);
  const unreadF = fields.filter(([, arc, f]) => !new RegExp("arcData\\(L, '" + arc + "'\\)\\." + f + '\\b|arcData\\(L, \'' + arc + "'\\);?[^\\n]*\\b" + f + '\\b').test(src)).map((x) => x.join('.'));
  ok(fields.length > 20, `the data answers hand to arcs is found (${fields.length})`);
  ok(!unreadF.length, `every field an answer hands an arc is read by it (${[...new Set(unreadF)].join(', ') || 'all'})`);
}

section('18. more in every season: the beats are true, they come back, and they pay nothing extra');
{
  /* The owner's call of 2026-12-23 (career/beats.js). A beat says things about a season that
     was really played, so what can go wrong is a number that was not the night's, a comeback
     about a club he left, a stretch gone quiet again, or a meter walked up by having more to
     answer. Each is asked for directly. */
  const B = C.BEATS, SLOT = ['pre', 'early', 'mid', 'late', 'po'], METER = { health: 1, morale: 1, fame: 1, trust: 1, cash: 1 };
  const ids = Object.keys(B), wrong = [], parts = [], comebacks = new Set();
  const bw = (s) => words(String(s).replace(/<\w+>/g, 'X')), ends = (s) => (String(s).match(/[.!?](\s|$)/g) || []).length;
  const setsOf = (v) => Array.isArray(v) ? { '': v } : v;
  for (const id of ids) {
    const b = B[id], bad = (x) => wrong.push(id + ' ' + x);
    if (!b.tag || words(b.tag) > 3) bad('place');
    if (b.then ? b.at.length : !b.at.length || b.at.some((a) => SLOT.indexOf(a) < 0)) bad('slots');
    const T = setsOf(b.t), X = setsOf(b.x), O = setsOf(b.o);
    for (const k in O) {
      parts.push(id + (k ? ':' + k : ''));
      if (!(T[k] || T['']) || !(X[k] || X[''])) bad('has no words for ' + k);
      if (O[k].length < 2) bad('one answer');
      for (const j of [0, 1]) if (Math.abs(O[k].reduce((a, o) => a + o.rep[j], 0)) > 0.25) bad('raises a reputation whatever you answer');
      for (const o of O[k]) {
        if (bw(o.l) > 7 || !o.sub || bw(o.sub) > 6) bad('answer "' + o.l + '"');
        for (const x of [o].concat(o.no || [])) {
          for (const f in x.fx || {}) if (!METER[f] || Math.abs(x.fx[f]) > 4) bad(f + ' ' + x.fx[f] + ': a beat moves a meter a little and nothing else');
          for (const s of typeof x.s === 'object' ? Object.values(x.s) : [x.s]) if (!s || bw(s) > 16) bad('result ' + bw(s) + ': ' + s);
        }
        if (o.p != null && !(o.no && o.no.s)) bad('a gamble with no way to lose');
        if (o.then) { comebacks.add(o.then[0]); if (!B[o.then[0]] || !B[o.then[0]].then || !o.then[1]) bad('comes back as nothing'); }
      }
    }
    for (const k in T) for (const t of T[k]) if (bw(t) > 10) bad('title: ' + t);
    for (const k in X) for (const t of X[k]) if (bw(t) > 22 || ends(t) > 3) bad('text: ' + t);
  }
  ok(ids.length >= 50 && parts.length >= 70, `a season draws from a deep pool (${ids.length} beats, ${parts.length} ways they go)`);
  ok(!wrong.length, `every beat is short, has two answers or more, moves a meter by a little and nothing else (${wrong.slice(0, 5).join('; ') || 'all'})`);
  const orphan = ids.filter((id) => B[id].then && !comebacks.has(id));
  ok(!orphan.length && comebacks.size >= 10, `every comeback is left by an answer (${comebacks.size} of them; ${orphan.join(', ') || 'no orphan'})`);

  /* Played: each card is read against the games in the save while they are still there. */
  const series = new Set(); let rounds = 0;
  const met = {}, lie = [], odd = [], quiet = [], tooSoon = [], shape = [], perSeason = [], nights = [];
  let came = 0, played = 0, seasons = 0, dealt = 0, early = 0;
  const truth = (L, c, sink) => {
    const k = c.ctx.k, box = (L.season.box || []);
    if (c.ctx.slot === 'po') {
      const po = L.season.po, x = po.results[po.results.length - 1];
      if (x ? k.opp && (C.nick(x.opp) !== k.opp || x.w !== k.w || x.l !== k.l) : !po.pi) sink.push(c.key + ' is not the series he played');
      if (k.pg && !!x.games[k.pg - 1] !== !!k.won) sink.push(c.key + ' game ' + k.pg);
      if (k.b != null && !x.games.some((g, i) => { const w = x.games.slice(0, i + 1).filter(Boolean).length; return w === k.a && i + 1 - w === k.b; })) sink.push(c.key + ' was never ' + k.a + '-' + k.b);
      if (k.next && (po.out || po.cur)) sink.push(c.key + ' has nobody next');
      series.add(L.seed + L.year + (x ? x.round : 'p'));
    }
    if (k.g) { const r = box.find((x) => x[0] === k.g); if (!r || r[1] !== k.c || r[4] !== k.p || !!r[3] !== !!k.won || (r[2] ? 'vs' : 'at') !== k.at) sink.push(c.key + ' game ' + k.g); }
    if (c.ctx.b === 'cold' || c.ctx.b === 'hot') { const m = box.filter((x) => x[4] >= 0).slice(-6), a = Math.round(m.reduce((s, x) => s + x[4], 0) / m.length * 10) / 10; if (a !== k.last) sink.push(c.key + ' ' + k.last + ' was ' + a); }
    if (c.ctx.b === 'road' || c.ctx.b === 'road_2') { const w = box.filter((x) => !x[2] && x[3]).length; if (w !== k.w) sink.push(c.key + ' road ' + k.w + ' was ' + w); }
    if (/[<>{}]|undefined|NaN/.test(c.title + c.text + c.eyebrow + c.options.map((o) => o.label + o.hint).join(''))) sink.push(c.key + ' has a hole in it: ' + c.title);
  };
  const go = (seed, start, strip) => {
    const L = C.newLife({ seed, league, start }), r = E.createSeededRNG(E.hashSeed(seed + ':b')), last = {};
    let g = 0, y = null, at = {}, left = {}, used = {};
    const file = () => { if (y && L.history.some((h) => h.y === y)) { seasons++; for (const s of ['early', 'mid', 'late']) if (!at[s]) quiet.push(seed + ' ' + y + ' ' + s); perSeason.push((at.early || 0) + (at.mid || 0) + (at.late || 0)); } };
    while (!L.retired && g++ < 4000) {
      if (strip && L.season) { delete L.season.bt; delete L.season.btq; delete L.flags.bt; }
      if (L.season && L.stage === 'nba' && L.year !== y) { file(); y = L.year; at = {}; left = {}; used = {}; }
      if (!L.pending.length) { C.step(L); continue; }
      const c = clone(L.pending[0]), n = Math.floor(r() * c.options.length);
      if (L.season && at) at[L.phase] = (at[L.phase] || 0) + 1;
      if (c.ctx && c.ctx.b && c.kind === 'event') {
        const b = B[c.ctx.b], id = c.ctx.b + (c.ctx.k.key ? ':' + c.ctx.k.key : '');
        if (!L.season || !L.team || c.ctx.t !== L.team || c.ctx.y !== L.year) { odd.push(seed + ' ' + c.key + ' is about a club or a season he left'); C.choose(L, n); continue; }
        met[id] = (met[id] || 0) + 1;
        truth(L, c, lie);
        if (c.ctx.k.g) { if (used[c.ctx.k.g]) odd.push(c.key + ' is a night already told'); used[c.ctx.k.g] = 1; }
        if (b.then) { came++; if (left[c.ctx.b] !== L.team) odd.push(seed + ' ' + c.key + ' was never left for him here'); }
        else if (!strip) { dealt++; const d = last[c.ctx.b] ? L.year - last[c.ctx.b] : 99, gap = b.gap || C.BEAT_PACE.gap; if (d < Math.min(gap, 2)) tooSoon.push(c.ctx.b); else if (d < gap) early++; last[c.ctx.b] = L.year; }
        const res = C.choose(L, n), q = ((L.season && L.season.btq) || []);
        for (const x of q) left[x.b] = x.t;
        if (!res || typeof res.text !== 'string' || !res.text || /[<>{}]|undefined|NaN/.test(res.text) || !Array.isArray(res.diff) || !Array.isArray(res.beats) || res.label !== c.options[n].label || res.diff.some((d) => !d.label || !Number.isFinite(d.d))) shape.push(c.key + ' ' + n + ': ' + (res && res.text));
        const top = L.pending[0];
        if (top && top.id === 'moment' && top.ctx.b === c.ctx.b && !nights.includes(top)) {
          played++;
          if (top.ctx.g !== c.ctx.k.g || top.ctx.opp !== c.ctx.k.c || !!top.ctx.won !== !!c.ctx.k.won) lie.push(c.key + ' opened another night');
          const m = C.choose(L, 0, { touch: 0 });
          if (!m || !!m.won !== !!c.ctx.k.won || m.made == null) shape.push(top.key + ' result');
        }
      } else { if (c.kind === 'moment' && c.ctx.g) used[c.ctx.g] = 1; C.choose(L, n); }
    }
    file();
    for (const h of L.history) rounds += { R1: 1, R2: 2, CF: 3, Finals: 3, Champion: 3, 'Play-in': 1 }[h.po] || 0;
    return L;
  };
  const NB = QUICK ? 120 : 260;
  for (let i = 0; i < NB; i++) go('beat' + i, i % 2 ? 'hs' : 'draft');
  const dark = () => parts.filter((p) => !met[p]);
  for (let i = 0; i < 500 && dark().length; i++) go('beat+' + i, i % 2 ? 'hs' : 'draft');
  ok(!dark().length, `every beat comes up, every way it can go (${dark().join(', ') || parts.length + ' of ' + parts.length})`);
  ok(seasons > 1000 && !quiet.length, `no stretch of a season is empty: early, mid and late each ask something (${quiet.length} empty in ${seasons} seasons; ${quiet.slice(0, 3).join(', ') || 'none'})`);
  const avg = perSeason.reduce((a, x) => a + x, 0) / Math.max(1, perSeason.length);
  ok(avg >= 5 && avg <= 8, `a season asks about six things from tip-off to game 82, up from 2.3 (${avg.toFixed(1)})`);
  ok(series.size / Math.max(1, rounds) > 0.75, `most playoff series short of the Finals are followed by a beat (${series.size} of ${rounds})`);
  ok(!lie.length, `every night, run and road record a beat names is the one in the box scores (${lie.slice(0, 4).join('; ') || 'all'})`);
  ok(!odd.length && came > 200, `a comeback follows its own answer, the same season, at the same club, and a night is told once (${came} came back; ${odd.slice(0, 3).join('; ') || 'none out of place'})`);
  /* When everything true of a stretch is resting, the longest rested comes back early: rare, and never two seasons running. */
  ok(!tooSoon.length && early / dealt < 0.01, `a beat rests before it comes round again (${[...new Set(tooSoon)].join(', ') || 'never two seasons running'}; ${early} of ${dealt} came back early to fill a quiet stretch)`);
  ok(!shape.length && played > 50, `every answer hands back what every card does, and a big night opens the possession of that same game (${played} played; ${shape.slice(0, 3).join('; ') || 'all whole'})`);
  /* The truth check has to be able to fail. */
  const M = C.newLife({ seed: 'beat-lie', league, start: 'draft' }); let g = 0, hit = null;
  while (g++ < 900 && !hit) { if (M.pending.length) { const c = M.pending[0]; if (c.ctx && c.ctx.b && c.ctx.k && c.ctx.k.g) { hit = clone(c); hit.ctx.k.p += 7; } else C.choose(M, 0); } else C.step(M); }
  const caught = []; if (hit) truth(M, hit, caught);
  ok(caught.length === 1, `a night with seven points added to it is caught (${caught[0] || 'missed'})`);
  /* A METER NEVER FALLS WITHOUT A REASON (2026-12-23). What a beat gave is his: nothing is taken
     back when the season is filed. What filing does move (fame, morale, the coach) is handed over
     with its reason, adds up, and the biggest fall is said. */
  let filed = 0, falls = 0; const unsaid = [];
  for (let i = 0; i < 60; i++) {
    const L = C.newLife({ seed: 'beat-d' + i, league, start: 'draft' }); let n = 0;
    while (!L.retired && n++ < 4000) {
      if (L.pending.length) { C.choose(L, L.steps % L.pending[0].options.length); continue; }
      const closing = L.season && L.season.po && L.season.po.out && L.phase === 'po', was = clone(L.m), y = L.year, res = C.step(L);
      if (!closing || L.history[L.history.length - 1].y !== y) continue;
      const S = C.yearSummary(L), rows = S && S.filed;
      if (!rows) { unsaid.push(y + ' has no reasons'); continue; }
      filed++;
      for (const x of rows) if (!x.why || x.d !== x.now - x.was || x.was !== was[x.k] || !x.d) unsaid.push(y + ' ' + x.k + ' ' + JSON.stringify(x));
      const drop = rows.filter((x) => x.d < 0).sort((a, b) => a.d - b.d)[0], said = (res.beats || []).find((b) => b.kind === 'filed');
      if (drop) { falls++; if (!said || said.text.indexOf(drop.label + ' ' + drop.was + ' to ' + drop.now + '. ') !== 0) unsaid.push(y + ' fell quietly'); } else if (said) unsaid.push(y + ' says a fall there was not');
    }
  }
  ok(filed > 300 && falls > 100 && !unsaid.length, `a season is filed with a reason for every meter it moves, and the biggest fall is said (${filed} seasons, ${falls} falls; ${unsaid.slice(0, 3).join('; ') || 'all said'})`);
  /* THE MOVES NO ANSWER MADE (2026-12-24). A stretch costs the body its minutes, and a new coach
     starts him at fifty. Each is a `filed` line in the feed with the true figures and a true reason.
     The owner, 2026-12-24: a stretch he sat out all of costs his health nothing, and so does say
     nothing; and a trade or a signing says why the coach's trust started over. */
  const quietly = [], reset = { trade: 0, sign: 0, buyout: 0, bad: [] }; let tired = 0, sat = 0, hired = 0, fellTo = 0;
  const moved = (L, was, tr, beats, how) => {
    if (!L.team || L.team === was || L.stage !== 'nba' || L.retired || tr === 50) return;
    const b = (beats || []).filter((x) => x.kind === 'filed' && x.k === 'trust'), co = C.coachOf(L, L.team);
    if (b.length !== 1 || b[0].was !== tr || b[0].now !== 50 || b[0].d !== 50 - tr || !/^New club\. You start fresh with /.test(b[0].why) || !b[0].why.includes(co.n) || b[0].text !== 'Coach trust ' + tr + ' to 50. ' + b[0].why || /\.\.$/.test(b[0].text)) reset.bad.push(how + ' ' + was + ' to ' + L.team + ' at ' + tr + ': ' + JSON.stringify(b.map((x) => x.text)));
    else reset[how]++;
  };
  for (let i = 0; i < 60; i++) {
    const L = C.newLife({ seed: 'why' + i, league, start: 'draft' }); let n = 0;
    while (!L.retired && n++ < 4000) {
      const at = L.team, before = L.m.trust;
      if (L.pending.length) { const r = C.choose(L, L.steps % L.pending[0].options.length); moved(L, at, before, r && r.beats, (r && r.beats || []).some((b) => b.kind === 'trade') ? 'trade' : 'sign'); continue; }
      if (i % 2 && L.phase === 'mid' && C.actsOpen(L).some((a) => a.id === 'buyout' && a.ok)) { const r = C.act(L, 'buyout'); moved(L, at, before, r && r.beats, 'buyout'); continue; }
      const ph = L.phase, y = L.year, hp = L.m.health, tr = L.m.trust, res = C.step(L), B1 = (res.beats || []).filter((b) => b.kind === 'filed');
      for (const b of B1) if (b.d !== b.now - b.was || !b.d || !b.why || b.text.indexOf(' ' + b.was + ' to ' + b.now + '. ' + b.why) < 0 || !/[.!]$/.test(b.text) || /\.\.$/.test(b.text)) quietly.push(y + ' ' + JSON.stringify(b));
      if (['drafted', 'pre', 'early', 'mid'].includes(ph) && L.season && L.season.box && L.season.box.length && L.phase !== ph) {
        const box = L.season.box, min = L.season.role.min, cost = Math.round(min * 0.1 * box.length / 27), mine = box.some((g) => g[4] >= 0), b = B1.find((x) => x.k === 'health');
        /* the summer is done before the first game, so only a stretch after it starts from hp */
        if (!mine) { sat++; if (b || (ph !== 'pre' && ph !== 'drafted' && L.m.health !== hp)) quietly.push(y + ' ' + ph + ' sat it all out and health went ' + hp + ' to ' + L.m.health); }
        else if (cost && hp > 40 && (!b || b.d !== -cost || (ph !== 'pre' && ph !== 'drafted' && b.was !== hp))) quietly.push(y + ' ' + ph + ' health ' + hp + ' cost ' + cost + ' said ' + (b && b.text));
        if (b && !b.why.includes(' ' + Math.round(min) + ' minute')) quietly.push(y + ' ' + ph + ' ' + b.why);
        if (b && mine) tired++;
      }
      if (ph === 'off' && !L.retired && L.year !== y && (res.beats || []).some((b) => b.kind === 'coach') && tr !== 50) {
        const b = B1.find((x) => x.k === 'trust'), co = C.coachOf(L, L.team);
        if (!b || b.now !== 50 || L.m.trust !== 50 || b.was !== tr || !b.why.includes(co.n)) quietly.push(y + ' ' + (co && co.n) + ' took over at ' + tr + ', said ' + (b && b.text)); else { hired++; if (b.d < 0) fellTo++; }
      }
    }
  }
  ok(sat >= 5, `and stretches he sat out all of came up, and cost him nothing (${sat})`);
  ok(reset.trade > 20 && reset.sign > 40 && !reset.bad.length, `a trade or a signing says why the coach's trust started over, with the new coach's name (${reset.trade} trades, ${reset.sign} signings, ${reset.buyout} buyouts; ${reset.bad.slice(0, 3).join(' | ') || 'all said'})`);
  ok(tired > 1000 && !quietly.length, `a stretch says what it cost the body and the minutes that did it (${tired} played, ${sat} sat out; ${quietly.slice(0, 3).join('; ') || 'all said'})`);
  ok(hired > 40 && fellTo > 20 && !quietly.length, `a new coach's fresh start is said, with his name (${hired} hired, ${fellTo} of them a fall)`);
  /* THE ANSWERS ARE EVEN, so nothing has to be taken back: across a card, what the answers give
     fame, morale and the coach together is a point or two at most. */
  const rich = [];
  for (const id of ids) for (const [w, set] of Object.entries(setsOf(B[id].o))) for (const m of ['fame', 'morale', 'trust']) {
    const sum = set.reduce((a, o) => a + ((o.fx || {})[m] || 0) * (o.no ? 0.5 : 1) + (o.no && o.no.fx ? (o.no.fx[m] || 0) * 0.5 : 0), 0);
    if (sum > 2.01 && sum / set.length > 1) rich.push(id + (w ? ':' + w : '') + ' ' + m + ' ' + sum);
  }
  ok(!rich.length, `no beat pays whatever you answer (${rich.slice(0, 5).join(', ') || 'all even'})`);

  /* WHAT AN ANSWER MOVES IS ALL IN ITS RESULT. Asked of every answer in the sweep: the bank to the
     ten thousand, the reputation, the habits, the body, and a club's interest before the draft. */
  const hid = [], kinds = {}; let bills = 0;
  for (let i = 0; i < 80; i++) {
    const L = C.newLife({ seed: 'told' + i, league, start: i % 2 ? 'hs' : 'draft' }), r = E.createSeededRNG(E.hashSeed('told' + i)); let n = 0;
    const see = () => ({ cash: L.cash, fans: Math.round(C.repOf(L).fans), resp: Math.round(C.repOf(L).resp), eth: Math.round(L.eth), dur: Math.round(L.dur), intr: Object.assign({}, L.flags.intr) });
    while (!L.retired && n++ < 4000) {
      if (!L.pending.length) { C.step(L); continue; }
      const c = L.pending[0], a = see(), res = C.choose(L, Math.floor(r() * c.options.length)), b = see(), row = (k, club) => ((k === 'cash' ? res.diff : res.also).find((x) => x.k === k && (!club || x.club === club)) || { d: 0 }).d;
      for (const k of ['fans', 'resp', 'eth', 'dur']) { if (b[k] - a[k]) kinds[k] = (kinds[k] || 0) + 1; if (row(k) !== b[k] - a[k]) hid.push(c.id + ' ' + k); }
      for (const club in b.intr) { const d = b.intr[club] - (a.intr[club] || 0); if (d) kinds.club = (kinds.club || 0) + 1; if (row('club', club) !== d) hid.push(c.id + ' interest'); }
      const spent = Math.round((b.cash - a.cash) * 100); if (Math.abs(Math.round(row('cash') * 100) - spent) > 0) hid.push(c.id + ' cash ' + spent);
      if (spent < 0 && spent > -10) bills++;
      if ((L.phase === 'combine' || L.phase === 'draft') && /NBA season|Rookie year|on a locker/.test(c.lead || '')) hid.push(c.id + ' calls him a rookie before the draft');
    }
  }
  ok(!hid.length && ['fans', 'resp', 'eth', 'dur', 'club'].every((k) => kinds[k] > 0), `every answer reports what it moved, the reputation, the habits, the body and a club's interest with it (${hid.slice(0, 4).join('; ') || JSON.stringify(kinds)})`);
  ok(bills > 20, `a small bill is charged (${bills} under a hundred thousand dollars)`);
  /* A season saved before beats, and one that loses its beat fields at every step, plays on. */
  const st = go('beat-old', 'draft', true);
  ok(st.retired, 'a career whose save has no beat fields plays on to the end');
}

section('16. the bracket is the one the engine played');
{
  /* The playoff screen draws the whole bracket off bracketOf. Every series
     of yours on it has to be the one you played, against the club you
     played, and the club it crowns has to be the champion the league
     records. A bracket worked out again later must not crown anybody else. */
  let seasons = 0, played = 0, wrong = [], crowned = 0, piSeen = 0, open4 = 0;
  for (let i = 0; i < 14; i++) {
    const L = C.newLife({ seed: 'bracket' + i, league, start: 'draft' });
    let g = 0;
    while (!L.retired && g++ < 3000) {
      const ph = L.phase;
      if (L.pending.length) C.choose(L, 0); else C.step(L);
      if (ph === 'off' || L.phase !== 'off' || L.stage !== 'nba' || !L.season || !L.season.po) continue;
      seasons++;
      const s = L.season, po = s.po, bk = C.bracketOf(L);
      if (!bk) { wrong.push(s.year + ' no bracket'); continue; }
      if (bk.piWent) piSeen++;
      for (const r of po.results) {
        played++;
        const x = r.round < 3 ? (bk.conf[bk.cf][r.round] || []).find((y) => y.you) : bk.finals;
        const opp = x ? (x.a === bk.team ? x.b : x.a) : null;
        if (opp !== r.opp) wrong.push(s.year + ' round ' + r.round + ': ' + opp + ' on the bracket, ' + r.opp + ' played');
        else if (x.w !== (r.won ? bk.team : r.opp)) wrong.push(s.year + ' round ' + r.round + ' has the wrong winner');
      }
      for (const cf of ['East', 'West']) for (const row of bk.conf[cf]) for (const x of row) if (x.w == null || Math.max(x.sa, x.sb) !== 4) open4++;
      if (bk.finals.w == null || Math.max(bk.finals.sa, bk.finals.sb) !== 4) open4++;
      if (bk.champ === L.league.champs[s.year]) crowned++;
      else wrong.push(s.year + ' crowns ' + bk.champ + ', the league records ' + L.league.champs[s.year]);
    }
  }
  ok(seasons >= 100 && played >= 60, `the sweep files seasons and plays series (${seasons} seasons, ${played} series)`);
  ok(piSeen > 0, `it meets a play-in (${piSeen})`);
  ok(!wrong.length, `every series of yours on the bracket is the one you played (${wrong.slice(0, 3).join(' | ') || 'all'})`);
  ok(!open4, `every series on a filed bracket is finished at four wins (${open4} open)`);
  ok(crowned === seasons, `the bracket crowns the champion the league records (${crowned} of ${seasons})`);
  /* A career banned for life is off the board: the board reads its verdict
     off the score and would call it a Journeyman. */
  const ban = C.newLife({ seed: 'banned', league, start: 'draft' });
  for (let g = 0; g < 400 && ban.history.length < 2; g++) { if (ban.pending.length) C.choose(ban, 0); else C.step(ban); }
  const filed = !!C.boardSummary(ban);
  ban.flags.banned = true;
  ok(filed && C.boardSummary(ban) === null, `a career banned for life is not filed to the board (${filed ? 'filed before the ban' : 'never filed'})`);
}

section('13. the road ends in today\'s league');
{
  /* A high school career is dated back so the usual draft is the real one,
     and nothing in the league moves before it. A player reported the Thunder
     without Shai Gilgeous-Alexander, picking 10th, in a league six summers on. */
  const latest = league.latest;
  const byYear = {};
  let real = null;
  for (let i = 0; i < 120; i++) {
    const L = C.generateRoad({ seed: 'cal' + i, league });
    byYear[L.year] = (byYear[L.year] || 0) + 1;
    if (!real && L.year === latest + 1) real = L;
  }
  const early = Object.keys(byYear).filter((y) => +y > latest + 1).reduce((s2, y) => s2 + byYear[y], 0);
  ok((byYear[latest + 1] || 0) >= 120 * 0.3, `the usual draft is the real one: a third or more of roads reach the league in ${latest + 1} (${JSON.stringify(byYear)})`);
  ok(early < 120 * 0.7, 'and the rest arrive a few years later, not all of them');
  ok(real && real.opt.cal === 1, 'a high school story career carries the calendar flag');
  if (real) {
    /* No real player has changed clubs, and the only ones gone are veterans
       retiring at the end of the data's season, the same rule a draft night
       start meets. */
    const R = C.rostOf(real);
    /* A man traded during the data's season is listed by both of his clubs. */
    const dataClubs = {}, now = {};
    for (const c in league.roster || {}) for (const p of league.roster[c] || []) (dataClubs[p[0]] = dataClubs[p[0]] || []).push(c);
    for (const c in R) for (const e of R[c]) (now[e.n] = now[e.n] || []).push(c);
    const moved = [], young = [];
    for (const n in dataClubs) {
      for (const c of now[n] || []) if (dataClubs[n].indexOf(c) < 0) moved.push(n + ' to ' + c);
      const p = league.roster[dataClubs[n][0]].find((x) => x[0] === n);
      /* On today's rosters nobody has left at all: they are under contract
         for this season. Without the file, a veteran may retire at the end of
         the data's season. */
      if (!now[n] && (league.rs || real.year - p[2] < 33)) young.push(n);
    }
    ok(moved.length === 0, `arriving on the real draft, no real player has changed clubs (${moved.slice(0, 4).join(', ') || 'none'})`);
    ok(young.length === 0, `and nobody ${league.rs ? '' : 'under 33 '}has left the league (${young.slice(0, 4).join(', ') || 'none'})`);
    const okc = (R.OKC || []).map((e) => e.n);
    ok(okc.indexOf('Shai Gilgeous-Alexander') >= 0, 'the Thunder still have Shai Gilgeous-Alexander');
    const order = Object.keys(real.league.net).sort((a, b) => real.league.net[a] - real.league.net[b]);
    const top = Object.keys(league.net).sort((a, b) => league.net[b] - league.net[a])[0];
    ok(real.league.net[top] === league.net[top] && order.indexOf(top) === order.length - 1, `club strength is the data's: ${top}, the best club, picks last`);
  }
  /* The catch-up path: a screen that reads the rosters in the high school
     years, then again at the draft, replays the summers between. Those are
     the real past, so nobody may be traded in them. */
  const hsL = C.newLife({ seed: 'calhs', league, start: 'hs' });
  C.rostOf(hsL);
  hsL.year = latest + 1;
  const R2 = C.rostNow(hsL), moved2 = [];
  for (const c in R2) for (const e of R2[c]) {
    const homes = []; for (const k in league.roster || {}) if ((league.roster[k] || []).some((p) => p[0] === e.n)) homes.push(k);
    if (homes.length && homes.indexOf(c) < 0) moved2.push(e.n + ' to ' + c);
  }
  ok(moved2.length === 0, `rosters read in high school and again at the draft show no trades in between (${moved2.slice(0, 3).join(', ') || 'none'})`);
  /* A draft night career that never went to high school keeps its calendar. */
  const bg = C.newLife({ seed: 'calbg', league, story: true });
  ok(!bg.opt.cal && bg.year === latest + 1, 'a draft night start without a road is not back-dated');
}

section('11. the page shows it: people, legacy, news, and what you are known for');
await (async () => {
  const ROOT = path.join(HERE, '..');
  const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2' };
  async function serve(route) {
    const u = new URL(route.request().url());
    if (u.hostname !== 'local.test') return route.abort();
    let rel = decodeURIComponent(u.pathname);
    if (rel.endsWith('/')) rel += 'index.html';
    const f = path.join(ROOT, rel);
    if (!fs.existsSync(f)) return route.fulfill({ status: 404, body: '' });
    await route.fulfill({ status: 200, contentType: TYPES[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) });
  }
  /* A story career seven seasons in, and an old save, side by side. */
  const story = runs.find((x) => x.L.history.length >= 9 && Object.keys(x.L.people).length >= 6);
  const mid = C.newLife({ seed: story.L.seed, league, start: story.L.amHist.length ? 'hs' : 'draft' });
  const r = E.createSeededRNG(E.hashSeed(story.L.seed + ':pol'));
  let g = 0;
  while (!mid.retired && g++ < 4000 && mid.history.length < 7) { if (mid.pending.length) C.choose(mid, Math.floor(r() * mid.pending[0].options.length)); else C.step(mid); }
  const old = C.migrate(clone(FX.saves.nba_mid));
  const b = await launch();
  async function open(L) {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, reducedMotion: 'reduce' });
    const page = await ctx.newPage();
    const errs = [];
    page.on('pageerror', (e) => errs.push(String(e).slice(0, 160)));
    await page.addInitScript((sv) => { try { localStorage.setItem('rtf.guide.v1', '1'); localStorage.setItem('rtf.scenes.v1', 'off'); localStorage.setItem('rtf.life.v1', sv); } catch (e) {} },
      JSON.stringify({ cur: L, hof: [], last: null }));
    await page.route('**/*', serve);
    await page.goto('http://local.test/hoops/', { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#b-career:not([disabled])', { state: 'attached', timeout: 30000 });
    await page.evaluate(() => document.querySelector('#b-career').click());
    await page.waitForSelector('#s-car .cr-tabsec', { timeout: 15000 });
    return { ctx, page, errs };
  }
  /* The tabs live inside the five (the app shell, 2026-11-10): People and
     News are on Team, Legacy on Legacy. A tab is pressed where a player
     finds it. */
  const OWNER = { people: 'team', news: 'team', legacy: 'legacy' };
  async function show(page, t) {
    if (await page.$('#cr-t-' + OWNER[t])) await page.click('#cr-t-' + OWNER[t]);
    await page.click('[data-tab="' + t + '"]');
  }
  async function labelsFit(page) {
    const out = [];
    for (const o of ['team', 'legacy']) {
      if (await page.$('#cr-t-' + o)) await page.click('#cr-t-' + o);
      out.push(...(await page.$$eval('.cr-tabs [data-tab]', (a) => a.filter((x) => x.offsetParent !== null).map((x) => x.scrollWidth <= x.clientWidth + 1))));
    }
    return out;
  }
  const s1 = await open(mid);
  const tabs = await s1.page.$$eval('.cr-tabs [data-tab]', (a) => a.map((x) => x.getAttribute('data-tab')));
  ok(['people', 'legacy', 'news'].every((t) => tabs.indexOf(t) >= 0), `a story career has the People, Legacy and News tabs (${tabs.join(', ')})`);
  for (const t of ['people', 'legacy', 'news']) {
    await show(s1.page, t);
    const html = await s1.page.$eval('.cr-tabs + [role="tabpanel"]', (e) => e.textContent);
    ok(html.length > 60 && !/undefined|NaN|\{[a-z]+\}/.test(html), `the ${t} tab draws real content (${html.slice(0, 50).replace(/\s+/g, ' ')})`);
  }
  const fits = await labelsFit(s1.page), shown = await s1.page.$$eval('.cr-tabs [data-tab]:not([data-tab="log"])', (a) => a.length);
  ok(fits.length === shown && shown >= 5 && fits.every(Boolean), `every tab label fits its tab on a phone (${fits.length} of ${shown} seen)`);
  ok(s1.errs.length === 0, `no page error (${s1.errs.join(' | ') || 'none'})`);
  await s1.ctx.close();
  const s2 = await open(old);
  const tabs2 = await s2.page.$$eval('.cr-tabs [data-tab]', (a) => a.map((x) => x.getAttribute('data-tab')));
  /* An old save is a story career once it loads (the original engine
     retired, 2026-10-15), so it gets the story tabs, and each has to draw
     for a career that started without them. */
  ok(['people', 'legacy', 'news'].every((t) => tabs2.indexOf(t) >= 0), `an old save opens with the story tabs too (${tabs2.join(', ')})`);
  for (const t of ['people', 'legacy', 'news']) {
    await show(s2.page, t);
    const html = await s2.page.$eval('.cr-tabs + [role="tabpanel"]', (e) => e.textContent);
    ok(html.length > 20 && !/undefined|NaN|\{[a-z]+\}/.test(html), `an old save's ${t} tab draws (${html.slice(0, 50).replace(/\s+/g, ' ')})`);
  }
  ok(s2.errs.length === 0, `an old save opens without an error (${s2.errs.join(' | ') || 'none'})`);
  await s2.ctx.close();
  /* A season's beat on a phone: the card draws with the night over it, and asking for the ball
     puts that same night's possession up next. */
  let bl = null;
  for (let i = 0; i < 80 && !bl; i++) {
    const L = C.newLife({ seed: 'beat-pg' + i, league, start: 'draft' }); let n = 0;
    while (!L.retired && n++ < 700) { const c = L.pending[0]; if (!c) { C.step(L); continue; } if (c.kind === 'event' && c.ctx && c.ctx.b === 'rival' && L.season.role.min >= 24) { bl = L; break; } C.choose(L, 0); }
  }
  ok(!!bl, 'a rival night is found for the page');
  if (bl) {
    const night = bl.pending[0].eyebrow, s3 = await open(bl);
    const seen = await s3.page.$eval('#cr-card', (e) => ({ when: e.querySelector('.cr-when').textContent, n: e.querySelectorAll('.cr-choice').length, t: e.textContent }));
    ok(seen.when === night && seen.n === 3 && !/undefined|NaN|[<>{}]/.test(seen.t), `a beat draws on a phone with its night and three answers (${seen.when}, ${seen.n})`);
    await s3.page.click('#cr-card .cr-choice[data-i="0"]');
    await s3.page.waitForFunction(() => { const L = window.RTF_CAREER_UI.state().cur; return L && L.pending[0] && L.pending[0].id === 'moment'; }, null, { timeout: 15000 }).catch(() => {});
    const nx = await s3.page.evaluate(() => { const c = window.RTF_CAREER_UI.state().cur.pending[0]; return c && { id: c.id, when: c.eyebrow, b: c.ctx && c.ctx.b }; });
    ok(nx && nx.id === 'moment' && nx.when === night && nx.b === 'rival', `asking for him puts that night's possession up next (${nx && nx.id}, ${nx && nx.when})`);
    ok(s3.errs.length === 0, `no page error on the beat (${s3.errs.join(' | ') || 'none'})`);
    await s3.ctx.close();
  }
  await b.close();
})();

console.log(`\n${failures.length ? failures.map((f) => '  FAIL: ' + f).join('\n') + '\n\n' : ''}${passed} passed${failures.length ? ', ' + failures.length + ' FAILED' : ''}.`);
process.exit(failures.length ? 1 : 0);
