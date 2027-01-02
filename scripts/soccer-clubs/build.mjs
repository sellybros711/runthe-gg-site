#!/usr/bin/env node
// Run The Pitch club pool, step 2 of 3: turn the raw Wikidata pull into data/club_players.json.
//
//   node scripts/soccer-clubs/build.mjs [--cache .cache/soccer-clubs]
//
// The shape (agreed with the Run The Pitch Agent, 2026-11-26):
//   clubs:   { club_id: { league, names: { "2010s": "Liverpool", ... } } }
//   players: [ { id, name, nation, born, pos, overall, rated, wc_ids, spells: [ { club_id, from, to, loan? } ] } ]
// club_id is the slug players_all uses, so club rows and World Cup rows join. A man is in a club's
// decade if a spell overlaps it by a year; the game builds those units itself (soccer/club.js).
// No date or other run-to-run noise goes in the file, so an unchanged pull rebuilds it byte for byte.
import fs from 'node:fs';
import path from 'node:path';
import { fixName } from './names.mjs';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const CFG = JSON.parse(fs.readFileSync(path.join(ROOT, 'scripts/soccer-clubs/config.json'), 'utf8'));
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const CACHE = path.resolve(ROOT, arg('--cache', '.cache/soccer-clubs'));
const RAW = JSON.parse(fs.readFileSync(path.join(CACHE, 'raw.json'), 'utf8'));
const WC = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/players_all.json'), 'utf8'));
const NOW = +RAW.fetched.slice(0, 4);

// the same slug convertData.js gives club_id
const slug = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const norm = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z ]/g, '').replace(/\s+/g, ' ').trim();
const plain = (label) => label.replace(/^AFC /, '').replace(/ (A\.F\.C\.|F\.C\.|AFC|FC)$/, '').trim();
const decadeOf = (y) => Math.floor(y / 10) * 10;
const dlabel = (d) => `${d}s`;

const WC_COUNTRIES = new Set(WC.map((r) => r.country));
function nation(label) {
  if (!label || CFG.ignore_nations.includes(label)) return null;
  const n = CFG.nations[label] || label;
  return WC_COUNTRIES.has(n) || CFG.no_world_cup.includes(n) ? n : { unknown: label };
}

// clubs, and the years each was in its league (a season starting in y covers y and y + 1)
// A club's id is the World Cup file's id for it where that file has the club, so a club row and a
// World Cup row join. Names are matched on their core: the generic words (FC, Calcio, Club de
// Futbol, a founding year) dropped. Exact core first; else one World Cup club whose core holds, or
// is held by, this one. config club_ids settles the rest by hand, and the gate fails on two
// Wikidata clubs that land on one id.
const GENERIC = new Set('fc cf ac as ss ssc us sc sv vfl vfb tsv rc rcd cd ud sd ue ca cp club de del la le calcio football futbol fussball foot sad spvgg fsv kfc ogc aj es sco osc fco lr bc cfc afc acf acr fbc sg'.split(' '));
const core = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\b([a-z])\./g, '$1')
  .replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter((t) => t && !GENERIC.has(t) && !/^\d+$/.test(t));
const WC_CORE = new Map();
for (const r of WC) if (r.club_id) { const k = core(r.club_at_tournament).join(' '); (WC_CORE.get(k) || WC_CORE.set(k, new Set()).get(k)).add(r.club_id); }
const clubLabel = (q) => (CFG.club_names || {})[q] || RAW.clubs[q].label;
function clubIdOf(q) {
  if (CFG.club_ids[q]) return CFG.club_ids[q];
  const c = core(clubLabel(q));
  const exact = WC_CORE.get(c.join(' '));
  if (exact && exact.size === 1) return [...exact][0];
  const cs = new Set(c), cand = new Set();
  for (const [k, ids] of WC_CORE) {
    const ks = k.split(' ').filter(Boolean);
    if (!ks.length || !cs.size) continue;
    const inter = ks.filter((t) => cs.has(t));
    if ((inter.length === ks.length || inter.length === cs.size) && inter.some((t) => t.length >= 4)) for (const i of ids) cand.add(i);
  }
  if (cand.size === 1) return [...cand][0];
  return slug(plain(clubLabel(q)));
}
const CLUB = {};
for (const lg of CFG.leagues) {
  const L = RAW.leagues.find((x) => x.id === lg.id);
  for (const [y, teams] of Object.entries(L.seasons)) {
    for (const q of teams) {
      const c = (CLUB[q] ||= { league: lg.name, years: new Set(), id: clubIdOf(q) });
      c.years.add(+y).add(+y + 1);
    }
  }
}
// A club item with almost no player spells is the wrong item: Wikidata's links led a season's club
// somewhere its players don't point (Juventus to its owner Exor, Lazio and Barcelona to the
// multi-sports club, found 2026-12-10, when all four shipped no squad and nothing said so). Stop,
// and name each, so it is pinned in config club_same.
const thin = Object.keys(CLUB).filter((q) => (RAW.clubs[q]?.spells || []).length < CFG.min_club_spells);
if (thin.length) {
  console.error(`clubs in a league season with fewer than ${CFG.min_club_spells} player spells (the wrong Wikidata item?); settle each in config club_same:\n  ` +
    thin.map((q) => `${clubLabel(q)} (${q}): ${(RAW.clubs[q]?.spells || []).length}`).join('\n  '));
  process.exit(1);
}
// two Wikidata clubs on one id would merge two clubs' players into one side: stop
const owner = {};
const clash = [];
for (const [q, c] of Object.entries(CLUB)) {
  if (owner[c.id] && owner[c.id] !== q) clash.push(`${c.id}: ${clubLabel(owner[c.id])} (${owner[c.id]}) and ${clubLabel(q)} (${q})`);
  owner[c.id] = q;
}
if (clash.length) { console.error('two clubs on one id; settle each in config club_ids:\n  ' + clash.join('\n  ')); process.exit(1); }

// World Cup rows by name, for wc_ids and the World Cup rating
const byName = new Map();
const bySurname = new Map();
for (const r of WC) {
  const k = norm(r.name);
  (byName.get(k) || byName.set(k, []).get(k)).push(r);
  const s = k.split(' ').pop();
  (bySurname.get(s) || bySurname.set(s, []).get(s)).push(r);
}
const wcBorn = (r) => (r.age_at_tournament ? r.year - r.age_at_tournament : null);
function wcMatch(f, born, nations, spells = []) {
  const sameYear = (r) => wcBorn(r) == null || Math.abs(wcBorn(r) - born) <= 1;
  const fits = (r) => sameYear(r) && (!nations.length || nations.includes(r.country));
  const one = (rows) => new Set(rows.map((r) => norm(r.name) + '|' + r.country)).size === 1;
  const exact = (byName.get(norm(f.name)) || []).filter(sameYear);
  let m = exact.filter(fits);
  // the same full name and birth year is the same man even when Wikidata's nation list misses his
  // World Cup country (James Rodriguez listed only as Spanish)
  if (!m.length && exact.length && one(exact) && exact.every((r) => wcBorn(r) != null)) m = exact;
  if (!m.length) {
    // "Alisson" in the World Cup file is "Alisson Becker" here, and "Dani Alves" is "Daniel Alves":
    // each World Cup word is a word of his, or the start of one; one man, one birth year, one nation
    const toks = norm(f.name).split(' ');
    const has = (x) => toks.some((t) => t === x || (x.length >= 3 && t.startsWith(x)));
    const cands = new Map();
    for (const t of toks) for (const r of bySurname.get(t) || []) if (wcBorn(r) != null && fits(r) && norm(r.name).split(' ').every(has)) cands.set(r.player_id, r);
    if (cands.size && one([...cands.values()])) m = [...cands.values()];
  }
  if (!m.length) {
    // A nickname on one side ("Pep Guardiola" here, "Josep Guardiola" at the World Cup; "Txiki" and
    // "Aitor" Begiristain): a shared word of the name, one birth year, his nation, and he was at
    // the club the World Cup file says he went from, that year. One man, or no link.
    const toks = new Set(norm(f.name).split(' '));
    const atClub = (r) => r.club_id && spells.some((s) => s.club_id === r.club_id && s.from - 1 <= r.year && r.year <= (s.to ?? NOW) + 1);
    const cands = new Map();
    for (const t of toks) for (const r of bySurname.get(t) || []) if (wcBorn(r) != null && sameYear(r) && (!nations.length || nations.includes(r.country)) && atClub(r)) cands.set(r.player_id, r);
    if (cands.size && one([...cands.values()])) m = [...cands.values()];
  }
  return m;
}

function position(labels, wcRows) {
  if (wcRows.length) {
    const c = {};
    for (const r of wcRows) c[r.position] = (c[r.position] || 0) + 1;
    return Object.entries(c).sort((a, b) => b[1] - a[1])[0][0];
  }
  const got = new Set();
  for (const l of labels.map((x) => x.toLowerCase())) {
    if (/goal ?keeper|goaltender/.test(l)) got.add('GK');
    else if (/back|defender|sweeper|libero|stopper/.test(l)) got.add('DEF');
    else if (/midfield|playmaker|wing half/.test(l)) got.add('MID');
    else if (/forward|striker|winger|attacker|wing$/.test(l)) got.add('FWD');
  }
  // two listed: the more specific role wins over a plain midfielder
  for (const p of ['GK', 'DEF', 'FWD', 'MID']) if (got.has(p)) return p;
  return null;
}

const players = [];
const NAME_ORDER = ['es', 'pt', 'it', 'fr', 'de'];
const dropped = { not_a_man: 0, too_old: 0, no_position: 0, no_name: 0, no_spell: 0 };
const unknownNations = {};
for (const [id, f] of Object.entries(RAW.people)) {
  if (f.sex !== 'Q6581097') { dropped.not_a_man++; continue; }
  const born = f.dob ? +f.dob.slice(0, 4) : null;
  if (!born || born < CFG.born_from) { dropped.too_old++; continue; }
  // Wikidata moves many stars' names to the multilingual label and drops the English one
  // (Lionel Messi, 2026): fall back to it, then to the first other language we pull.
  f.name ||= f.labels?.mul || NAME_ORDER.map((l) => f.labels?.[l]).find(Boolean) || null;
  if (!f.name || /^Q\d+$/.test(f.name)) { dropped.no_name++; continue; }
  // every club spell of his, in order, so a spell nobody closed can end where the next one starts
  const starts = Object.values(RAW.clubs).flatMap((c) => c.spells.filter((s) => s.p === id && !s.loan).map((s) => +s.from.slice(0, 4)));
  const spells = [];
  for (const [q0, c] of Object.entries(RAW.clubs)) {
    for (const s of c.spells) {
      if (s.p !== id) continue;
      const from = +s.from.slice(0, 4);
      // a spell Wikidata files at the wrong club (config spell_fix, by man: Kaka's Milan years at Inter)
      const fix = (CFG.spell_fix?.[id] || []).find((x) => x.club === q0 && x.from === from);
      const q = fix ? fix.to : q0;
      if (!CLUB[q]) continue;
      // a spell nobody closed: it ends where his next spell starts (Rashford's United years end at
      // Villa). With no later spell it is his club now if it is recent or he is of playing age
      // (Neuer at Bayern since 2011); else it is an old spell Wikidata never closed.
      const next = s.to ? null : Math.min(...starts.filter((y) => y > from));
      if (!s.to && !Number.isFinite(next) && from < NOW - CFG.open_spell_years && born < NOW - CFG.open_spell_age) continue;
      const to = s.to ? +s.to.slice(0, 4) : Number.isFinite(next) ? next : null;
      const last = to ?? NOW;
      let inLeague = false;
      for (let y = from; y <= last; y++) if (CLUB[q].years.has(y)) inLeague = true;
      if (!inLeague || last < CFG.decades[0]) continue;
      spells.push({ club_id: CLUB[q].id, from, to, ...(s.loan ? { loan: true } : {}) });
    }
  }
  if (!spells.length) { dropped.no_spell++; continue; }
  const nats = [...f.sport, ...f.cit].map(nation).filter((n) => typeof n === 'string');
  for (const n of [...f.sport, ...f.cit].map(nation)) if (n && typeof n === 'object') unknownNations[n.unknown] = (unknownNations[n.unknown] || 0) + 1;
  // config wc_link: a man the match can't settle (his World Cup clubs are outside the pool and a
  // namesake ties him), linked by hand to his World Cup rows
  const wc = CFG.wc_link?.[id] ? CFG.wc_link[id].map((w) => WC.find((r) => r.player_id === w)).filter(Boolean) : wcMatch(f, born, nats, spells);
  const pos = position(f.pos, wc);
  if (!pos) { dropped.no_position++; continue; }
  const sportNat = f.sport.map(nation).find((n) => typeof n === 'string');
  const nat = wc.length ? wc[0].country : sportNat || nats[0] || null;
  spells.sort((a, b) => a.from - b.from || (a.to ?? 9999) - (b.to ?? 9999) || a.club_id.localeCompare(b.club_id));
  players.push({
    // the World Cup file's name where he is in it ("John Obi Mikel", not Wikidata's "Mikel John Obi"), so both sides agree
    id, name: wc.length ? [...wc].sort((a, b) => b.year - a.year)[0].name.replace(/ \*$/, '') : fixName(id, f.name, CFG, f.labels), nation: nat, born, pos,
    overall: wc.length ? Math.max(...wc.map((r) => r.wc_overall)) : null,
    rated: wc.length ? 'wc' : 'rule',
    links: f.links,
    wc_ids: [...new Set(wc.map((r) => r.player_id))].sort(),
    spells,
  });
}

// One World Cup row, one man. A common or one-word name ("David Silva", "Kaka", "Raul") can match
// several Wikidata men of that birth year: the star and a namesake nobody has heard of. The row goes
// to the one with a spell at the row's club, else the one whose nation is the row's country when
// only one is, else to the one Wikipedia knows
// far better (twice the articles of the next). A real toss-up belongs to neither, and they fall
// to the rule. (Dropping every shared row cost Kaka, Raul, Lucio and David Silva their World Cups.)
const claims = {};
for (const p of players) for (const w of p.wc_ids) (claims[w] ||= []).push(p);
const WC_BY_ID = new Map(WC.map((r) => [r.player_id, r]));
const rowOwner = {};
const tossUps = [];
for (const [w, ps] of Object.entries(claims)) {
  if (ps.length === 1) { rowOwner[w] = ps[0]; continue; }
  const byHand = ps.filter((p) => CFG.wc_link?.[p.id]?.includes(w));
  if (byHand.length === 1) { rowOwner[w] = byHand[0]; continue; }
  const row = WC_BY_ID.get(w);
  // the World Cup row names his club at that tournament: the one man with a spell there is him
  const atClub = row.club_id ? ps.filter((p) => p.spells.some((s) => s.club_id === row.club_id)) : [];
  if (atClub.length === 1) { rowOwner[w] = atClub[0]; continue; }
  const sameNation = ps.filter((p) => p.nation === row.country);
  if (sameNation.length === 1) { rowOwner[w] = sameNation[0]; continue; }
  const pool = sameNation.length ? sameNation : ps;
  const byFame = [...pool].sort((a, b) => b.links - a.links);
  if (byFame[0].links >= 2 * Math.max(1, byFame[1].links)) rowOwner[w] = byFame[0];
  else tossUps.push(`${w}: ${byFame.map((p) => `${p.name} ${p.born} ${p.nation} (${p.links})`).join(" / ")}`);
}
for (const p of players) {
  const mine = p.wc_ids.filter((w) => rowOwner[w] === p);
  if (mine.length === p.wc_ids.length) continue;
  p.wc_ids = mine;
  if (!mine.length) { p.rated = 'rule'; p.overall = null; p.name = fixName(p.id, RAW.people[p.id].name, CFG, RAW.people[p.id].labels); }
  else p.overall = Math.max(...mine.map((w) => WC_BY_ID.get(w).wc_overall));
}

// The rule: a man with no World Cup is rated from what Wikidata says of his career, read against
// the World Cup ratings of the men in this pool who have both. The inputs: fame (how many
// Wikipedias carry him), his top-flight appearances at these clubs, goals per game, and senior
// caps. A straight least-squares fit on the World Cup men, minus a step for never having been
// picked, then held between the floor and the ceiling, so a formula man stays below the greats.
const apps = {}, goals = {};
for (const c of Object.values(RAW.clubs)) for (const s of c.spells) {
  if (s.apps != null) apps[s.p] = (apps[s.p] || 0) + s.apps;
  if (s.goals != null) goals[s.p] = (goals[s.p] || 0) + s.goals;
}
function features(p) {
  const f = RAW.people[p.id] || {};
  const a = apps[p.id] || 0;
  return [1, Math.log1p(p.links), Math.log1p(a), a ? 0 : 1, a ? Math.min(1, (goals[p.id] || 0) / a) : 0, Math.log1p(f.caps || 0), f.caps ? 0 : 1];
}
function fit(rows) {
  // normal equations with a touch of ridge, solved by Gaussian elimination: no dependency, same answer every run
  const k = rows[0][0].length, A = Array.from({ length: k }, () => new Array(k + 1).fill(0));
  for (const [x, y] of rows) for (let i = 0; i < k; i++) { for (let j = 0; j < k; j++) A[i][j] += x[i] * x[j]; A[i][k] += x[i] * y; }
  for (let i = 1; i < k; i++) A[i][i] += 1e-3 * rows.length;
  for (let i = 0; i < k; i++) {
    let m = i; for (let r = i + 1; r < k; r++) if (Math.abs(A[r][i]) > Math.abs(A[m][i])) m = r;
    [A[i], A[m]] = [A[m], A[i]];
    for (let r = 0; r < k; r++) if (r !== i) { const f = A[r][i] / A[i][i]; for (let c = i; c <= k; c++) A[r][c] -= f * A[i][c]; }
  }
  return A.map((row, i) => row[k] / row[i]);
}
const train = players.filter((p) => p.rated === 'wc').map((p) => [features(p), p.overall]);
const coef = fit(train);
const predict = (x) => x.reduce((s, v, i) => s + v * coef[i], 0);
const err = train.reduce((s, [x, y]) => s + Math.abs(predict(x) - y), 0) / train.length;
const rule = (p) => Math.max(CFG.rule_floor, Math.min(CFG.rule_ceiling, Math.round(predict(features(p)) - 3)));
for (const p of players) { if (p.rated === 'rule') p.overall = rule(p); delete p.links; }
// Club legends with no World Cup, rated by hand (config legends). A World Cup rating wins.
const legendNotes = [];
for (const [id, L] of Object.entries(CFG.legends || {})) {
  const p = players.find((x) => x.id === id);
  if (!p) legendNotes.push(`${L.name} (${id}) is not in the pool`);
  else if (p.rated === 'wc') legendNotes.push(`${L.name} (${id}) has a World Cup: kept at his World Cup ${p.overall}, not ${L.overall}`);
  else { p.overall = L.overall; p.rated = 'legend'; }
}
const pts = [`fit on ${train.length} World Cup men, mean error ${err.toFixed(1)}`, `weights ${coef.map((c) => c.toFixed(2)).join(' ')} (const, fame, apps, no apps, goals/game, caps, no caps)`];
players.sort((a, b) => a.name.localeCompare(b.name) || a.id.localeCompare(b.id));

// each club's name in each decade: the World Cup file's name of the time where it has the club, else Wikidata's
const clubs = {};
for (const [q, c] of Object.entries(CLUB)) {
  const names = {};
  for (const d of CFG.decades) {
    if (![...c.years].some((y) => decadeOf(y) === d)) continue;
    const seen = {};
    for (const r of WC) if (r.club_id === c.id && decadeOf(r.year) === d) seen[r.club_at_tournament] = (seen[r.club_at_tournament] || 0) + 1;
    const top = Object.entries(seen).sort((a, b) => b[1] - a[1])[0];
    names[dlabel(d)] = top ? top[0] : plain(clubLabel(q));
  }
  clubs[c.id] = { league: c.league, wikidata: q, names };
}
// A club's decade ships only if its non-loan men make a full squad (the gate's 2 GK, 6 DEF,
// 6 MID, 4 FWD). A club in the league for one season of a decade, or this decade where Wikidata
// lags, can fall short: that decade is left out of names, and the game builds no side for it.
const NEED = CFG.squad;
const inDecade = (s, d) => s.from <= d + 9 && (s.to ?? NOW) >= d;
const short = [];
for (const [id, c] of Object.entries(clubs)) {
  for (const dl of Object.keys(c.names)) {
    const d = +dl.slice(0, 4);
    const n = { GK: 0, DEF: 0, MID: 0, FWD: 0 };
    for (const p of players) if (p.spells.some((s) => s.club_id === id && !s.loan && inDecade(s, d))) n[p.pos]++;
    if (!Object.entries(NEED).every(([k, v]) => n[k] >= v)) { delete c.names[dl]; short.push(`${id} ${dl} (${Object.entries(n).map(([k, v]) => v + ' ' + k).join(', ')})`); }
  }
}
for (const [id, c] of Object.entries(clubs)) if (!Object.keys(c.names).length) delete clubs[id];
const ships = (s) => clubs[s.club_id] && Object.keys(clubs[s.club_id].names).some((dl) => inDecade(s, +dl.slice(0, 4)));
for (const p of players) p.spells = p.spells.filter((s) => clubs[s.club_id]);
const kept = players.filter((p) => p.spells.some(ships));

// One index and one players file per league (agreed with the Run The Pitch Agent): five leagues in
// one file run past the 3 MB the gate allows. A man who played in two leagues is in both files,
// whole, under one id; the game merges by id.
const LEAGUE_ID = Object.fromEntries(CFG.leagues.map((l) => [l.name, l.id]));
const out = {
  about: 'Run The Pitch club pool. Facts from Wikidata (CC0). overall: the best World Cup rating where rated is "wc", "legend" is a club legend with no World Cup rated by hand (never above legend_ceiling), else the rule (scripts/soccer-clubs/build.mjs), never above rule_ceiling. Players are in leagues[id].file.',
  rule_ceiling: CFG.rule_ceiling,
  legend_ceiling: CFG.legend_ceiling,
  leagues: Object.fromEntries(CFG.leagues.filter((l) => Object.values(clubs).some((c) => c.league === l.name)).map((l) => [l.id, { name: l.name, file: `data/club_players/${l.id}.json` }])),
  clubs: Object.fromEntries(Object.entries(clubs).sort()),
};
fs.writeFileSync(path.join(ROOT, 'data/club_players.json'), JSON.stringify(out) + '\n');
fs.mkdirSync(path.join(ROOT, 'data/club_players'), { recursive: true });
for (const [id, l] of Object.entries(out.leagues)) {
  const mine = kept.filter((p) => p.spells.some((s) => LEAGUE_ID[clubs[s.club_id].league] === id));
  fs.writeFileSync(path.join(ROOT, l.file), JSON.stringify({ league: id, players: mine }) + '\n');
}
const wcN = kept.filter((p) => p.rated === 'wc').length;
const legN = kept.filter((p) => p.rated === 'legend').length;
console.log(`data/club_players.json: ${Object.keys(clubs).length} clubs, ${kept.length} men (${wcN} rated from the World Cup, ${legN} legends by hand, ${kept.length - wcN - legN} by the rule)`);
if (legendNotes.length) console.log('legends not applied:\n  ' + legendNotes.join('\n  '));
console.log('left out:', JSON.stringify(dropped));
console.log('the rule:', pts.join('; '));
console.log(`World Cup rows two men claim and neither clearly holds: ${tossUps.length}`);
for (const x of tossUps) console.log('  ' + x);
console.log(`club decades left out, short of a squad: ${short.length}`);
for (const x of short) console.log('  ' + x);
if (Object.keys(unknownNations).length) console.log('nations not mapped:', JSON.stringify(unknownNations));
