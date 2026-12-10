#!/usr/bin/env node
// Run The Pitch club pool, step 1 of 3: pull the raw facts from Wikidata (CC0, no key).
//
//   node scripts/soccer-clubs/fetch.mjs [--cache .cache/soccer-clubs] [--fresh]
//
// For each league in config.json: its seasons from `from_season` (each season's 20 clubs, from
// the season item's "participating team"; a season Wikidata leaves empty takes its clubs from
// config `season_teams`), then every "member of sports team" spell at those clubs, then the
// facts of every man in them (born, positions, sport nation, citizenship, Wikipedia count).
// Raw answers go to the cache, never to the repo. build.mjs turns them into the shipped file.
// In the sandbox, run with NODE_USE_ENV_PROXY=1. GitHub's runners reach Wikidata directly.
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const CFG = JSON.parse(fs.readFileSync(path.join(ROOT, 'scripts/soccer-clubs/config.json'), 'utf8'));
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const CACHE = path.resolve(ROOT, arg('--cache', '.cache/soccer-clubs'));
const FRESH = process.argv.includes('--fresh');
// --cached-only: build raw.json from the batches already pulled, skipping the rest (a partial pull, for measuring)
const CACHED_ONLY = process.argv.includes('--cached-only');
const UA = 'RunTheGG-club-data/1.0 (runthe.gg; club pool from Wikidata)';
fs.mkdirSync(CACHE, { recursive: true });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// Wikidata's query service gives each client a budget of query time a minute and answers 429
// (with Retry-After) once it is spent, or 502/504 on a query it gave up on. So: pace every query,
// wait as long as it asks on a 429, and back off longer each time on the rest.
async function sparql(q, tries = 8) {
  for (let a = 0; a < tries; a++) {
    try {
      const r = await fetch('https://query.wikidata.org/sparql', {
        method: 'POST',
        headers: { 'User-Agent': UA, Accept: 'application/sparql-results+json', 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ query: q }),
      });
      if (r.status === 429) {
        const wait = Math.min(300, +(r.headers.get('retry-after') || 60));
        console.error(`  rate limited: waiting ${wait}s`);
        await sleep(wait * 1000);
        continue;
      }
      if (r.status >= 500) throw new Error('HTTP ' + r.status);
      if (!r.ok) throw new Error('HTTP ' + r.status + ' ' + (await r.text()).slice(0, 200));
      const out = (await r.json()).results.bindings;
      await sleep(2000);
      return out;
    } catch (e) {
      console.error(`  retry ${a + 1}: ${e.message}`);
      await sleep(15000 * (a + 1));
    }
  }
  throw new Error(`Wikidata query failed ${tries} times`);
}
// One query for many men, split in halves when it keeps timing out: one heavy item can sink a batch.
async function byChunk(ids, make) {
  try { return await sparql(make(ids), ids.length > 1 ? 3 : 8); } catch (e) {
    if (ids.length === 1) { console.error(`  skipped ${ids[0]}: Wikidata could not answer for it`); return []; }
    const h = Math.ceil(ids.length / 2);
    console.error(`  splitting a batch of ${ids.length}`);
    return [...(await byChunk(ids.slice(0, h), make)), ...(await byChunk(ids.slice(h), make))];
  }
}
const val = (b, k) => (b[k] ? b[k].value : null);
const qid = (u) => (u ? u.slice(u.lastIndexOf('/') + 1) : null);
// "unknown value" comes back as a blank node URI; treat it as no date
const date = (u) => (u && /^\d/.test(u) ? u.slice(0, 10) : null);
async function cached(name, fn) {
  const f = path.join(CACHE, name);
  if (!FRESH && fs.existsSync(f)) return JSON.parse(fs.readFileSync(f, 'utf8'));
  const v = await fn();
  fs.writeFileSync(f, JSON.stringify(v));
  return v;
}

const today = new Date().toISOString().slice(0, 10);
const out = { fetched: today, leagues: [] };
const allClubs = new Set();
for (const lg of CFG.leagues) {
  const rows = await cached(`seasons-${lg.id}.json`, () => sparql(`
    SELECT ?season ?start ?team WHERE {
      ?season wdt:P3450 wd:${lg.qid}; wdt:P580 ?start.
      FILTER(?start >= "${lg.from_season}-07-01"^^xsd:dateTime)
      OPTIONAL { ?season wdt:P1923 ?team } }`));
  const seasons = {};
  for (const b of rows) {
    const start = date(val(b, 'start'));
    if (!start || start > today) continue;
    const y = +start.slice(0, 4);
    (seasons[y] ||= new Set());
    if (b.team) seasons[y].add(qid(val(b, 'team')));
  }
  for (const [y, teams] of Object.entries(lg.season_teams || {})) {
    if (seasons[y] && seasons[y].size) continue; // Wikidata has it now: theirs wins
    seasons[y] = new Set(teams);
  }
  // A season may list a club's "men's team" item (Q103229495, part of the club by P361) instead of
  // the club: recent Bundesliga seasons do. Players' spells point to the club, so map it there.
  // Some link up by P749 (parent organization) instead; config club_same settles the rest.
  const listed = [...new Set(Object.values(seasons).flatMap((t) => [...t]))].sort();
  const parent = { ...(CFG.club_same || {}) };
  for (let i = 0; i < listed.length; i += 200) {
    const part = listed.slice(i, i + 200);
    const rows = await cached(`parents2-${lg.id}-${i / 200}-${part[0]}.json`, () => sparql(`
      SELECT ?t ?club WHERE { VALUES ?t { ${part.map((x) => 'wd:' + x).join(' ')} } ?t wdt:P31 wd:Q103229495; (wdt:P361|wdt:P749) ?club. }`));
    for (const b of rows) parent[qid(val(b, 't'))] = qid(val(b, 'club'));
  }
  // Config has the last word. Wikidata's links lead some of the biggest clubs away from the item
  // their players point to: Juventus to its owner (Exor), Roma to its holding company, Lazio and
  // Barcelona to the multi-sports club. Each came back with no players and shipped no squad
  // (found 2026-12-10). club_same pins such a club to itself.
  Object.assign(parent, CFG.club_same || {});
  // follow the links up: a men's team can be part of a multi-sports club that club_same maps on
  const up = (q, n = 0) => (parent[q] && parent[q] !== q && n < 5 ? up(parent[q], n + 1) : q);
  for (const y of Object.keys(seasons)) seasons[y] = new Set([...seasons[y]].map((q) => up(q)));
  const list = Object.keys(seasons).map(Number).sort();
  out.leagues.push({ id: lg.id, seasons: Object.fromEntries(list.map((y) => [y, [...seasons[y]].sort()])) });
  for (const y of list) for (const t of seasons[y]) allClubs.add(t);
}

const FROM = Math.min(...CFG.leagues.map((l) => l.from_season));
const clubs = {};
const people = new Set();
for (const t of [...allClubs].sort()) {
  const rows = await cached(`club-${t}.json`, async () => {
    const r = await sparql(`
      SELECT ?clubLabel ?p ?s ?e ?how ?apps ?goals WHERE {
        BIND(wd:${t} AS ?club)
        OPTIONAL { ?club rdfs:label ?clubLabel FILTER(lang(?clubLabel) = "en") }
        ?p p:P54 ?st. ?st ps:P54 ?club. ?p wdt:P31 wd:Q5.
        OPTIONAL { ?st pq:P580 ?s } OPTIONAL { ?st pq:P582 ?e } OPTIONAL { ?st pq:P1642 ?how }
        OPTIONAL { ?st pq:P1350 ?apps } OPTIONAL { ?st pq:P1351 ?goals } }`);
    await sleep(1000);
    return r;
  });
  const spells = new Map();
  for (const b of rows) {
    const p = qid(val(b, 'p'));
    const k = [p, date(val(b, 's')), date(val(b, 'e'))].join('|');
    const sp = spells.get(k) || { p, from: date(val(b, 's')), to: date(val(b, 'e')), loan: false, apps: null, goals: null };
    if (val(b, 'apps') != null) sp.apps = Math.max(sp.apps ?? 0, +val(b, 'apps'));
    if (val(b, 'goals') != null) sp.goals = Math.max(sp.goals ?? 0, +val(b, 'goals'));
    if (qid(val(b, 'how')) === CFG.loan_qid) sp.loan = true;
    spells.set(k, sp);
  }
  // only spells a decade can place: a start date, and not over before the league window
  for (const sp of spells.values()) {
    if (!sp.from || (sp.to && +sp.to.slice(0, 4) < FROM)) spells.delete([sp.p, sp.from, sp.to].join('|'));
    else people.add(sp.p);
  }
  clubs[t] = { label: rows.length ? val(rows[0], 'clubLabel') : t, spells: [...spells.values()] };
  console.log(`${clubs[t].label}: ${spells.size} spells`);
}
out.clubs = clubs;

// The men's facts, a hundred at a time. Sitelinks (how many Wikipedias have an article) is the
// fame signal the rating rule uses for a man who never went to a World Cup.
const ids = [...people].sort();
const natSpells = [];
const CHUNK = 100; // 250 timed out on a pull of the big four leagues
const facts = {};
function addPeople(rows) {
  for (const b of rows) {
    const p = qid(val(b, 'p'));
    const f = (facts[p] ||= { name: null, dob: null, sex: null, pos: [], sport: [], cit: [], links: 0 });
    f.name ||= val(b, 'name');
    f.dob ||= date(val(b, 'dob'));
    f.sex ||= qid(val(b, 'sex'));
    f.links = Math.max(f.links, +(val(b, 'links') || 0));
    // ids now, names once at the end: naming them inside this query timed out
    for (const k of ['pos', 'sport', 'cit']) {
      const x = qid(val(b, k));
      if (x && !f[k].includes(x)) f[k].push(x);
    }
  }
}
const NAME_LANGS = ['en', 'mul', 'es', 'pt', 'it', 'fr', 'de'];
function addLabels(rows) {
  for (const b of rows) {
    const f = facts[qid(val(b, 'p'))];
    if (!f) continue;
    (f.labels ||= {})[b.l['xml:lang']] = val(b, 'l');
  }
}
const addCaps = (rows) => { for (const b of rows) natSpells.push({ p: qid(val(b, 'p')), team: qid(val(b, 'team')), apps: val(b, 'apps'), goals: val(b, 'goals') }); };
if (CACHED_ONLY) {
  // every batch already pulled, whatever its boundaries were: a changed club list shifts them
  const want = new Set(ids);
  for (const f of fs.readdirSync(CACHE)) {
    const rows = /^(people|caps)-/.test(f) && !f.startsWith('labels-') ? JSON.parse(fs.readFileSync(path.join(CACHE, f), 'utf8')).filter((b) => want.has(qid(val(b, 'p')))) : null;
    if (rows && f.startsWith('people-')) addPeople(rows);
    if (rows && f.startsWith('caps-')) addCaps(rows);
  }
  for (const f of fs.readdirSync(CACHE)) if (f.startsWith('labels-people-')) addLabels(JSON.parse(fs.readFileSync(path.join(CACHE, f), 'utf8')));
}
for (let i = 0; i < ids.length && !CACHED_ONLY; i += CHUNK) {
  const chunk = ids.slice(i, i + CHUNK);
  const rows = await cached(`people-${i / CHUNK}-${chunk[0]}.json`, async () => {
    const r = await byChunk(chunk, (chunk) => `
      SELECT ?p ?name ?dob ?sex ?pos ?sport ?cit ?links WHERE {
        VALUES ?p { ${chunk.map((x) => 'wd:' + x).join(' ')} }
        OPTIONAL { ?p rdfs:label ?name FILTER(lang(?name) = "en") }
        OPTIONAL { ?p wdt:P569 ?dob } OPTIONAL { ?p wdt:P21 ?sex } OPTIONAL { ?p wdt:P413 ?pos }
        OPTIONAL { ?p wdt:P1532 ?sport } OPTIONAL { ?p wdt:P27 ?cit }
        OPTIONAL { ?p wikibase:sitelinks ?links } }`);
    await sleep(1000);
    return r;
  });
  addPeople(rows);
  // national team spells, ids only. A senior men's side is Q135408445 ("men's national association
  // football team"); Q6979593 alone holds only the youth sides. naming the teams inside this query timed out at 100 men
  const caps = await cached(`caps-${i / CHUNK}-${chunk[0]}.json`, async () => {
    const r = await byChunk(chunk, (chunk) => `
      SELECT ?p ?team ?apps ?goals WHERE {
        VALUES ?p { ${chunk.map((x) => 'wd:' + x).join(' ')} }
        ?p p:P54 ?st. ?st ps:P54 ?team. VALUES ?cls { wd:Q6979593 wd:Q135408445 } ?team wdt:P31 ?cls.
        OPTIONAL { ?st pq:P1350 ?apps } OPTIONAL { ?st pq:P1351 ?goals } }`);
    await sleep(1000);
    return r;
  });
  addCaps(caps);
  // the name in several languages, so a vandalised English label can be outvoted (names.mjs)
  const labels = await cached(`labels-people-${i / CHUNK}-${chunk[0]}.json`, async () => {
    const r = await byChunk(chunk, (chunk) => `
      SELECT ?p ?l WHERE { VALUES ?p { ${chunk.map((x) => 'wd:' + x).join(' ')} }
        ?p rdfs:label ?l FILTER(lang(?l) IN (${NAME_LANGS.map((x) => '"' + x + '"').join(',')})) }`);
    await sleep(1000);
    return r;
  });
  addLabels(labels);
  console.log(`people ${Math.min(i + CHUNK, ids.length)}/${ids.length}`);
}
// name the positions and nations once, and put the names where the ids were
const named = [...new Set(Object.values(facts).flatMap((f) => [...f.pos, ...f.sport, ...f.cit]))].sort();
const nameOf = {};
for (let i = 0; i < named.length; i += 200) {
  const part = named.slice(i, i + 200);
  const rows = await cached(`labels-${i / 200}-${part[0]}.json`, () => sparql(`
    SELECT ?t ?l WHERE { VALUES ?t { ${part.map((x) => 'wd:' + x).join(' ')} } ?t rdfs:label ?l FILTER(lang(?l) = "en") }`));
  for (const b of rows) nameOf[qid(val(b, 't'))] = val(b, 'l');
}
for (const f of Object.values(facts)) for (const k of ['pos', 'sport', 'cit']) f[k] = f[k].map((x) => nameOf[x]).filter(Boolean);

// name the national teams once, then keep the senior side only: youth, Olympic and B teams are
// separate items with these words in their names
const teams = [...new Set(natSpells.map((x) => x.team))].sort();
const teamLabel = {};
for (let i = 0; i < teams.length; i += 200) {
  const part = teams.slice(i, i + 200);
  const rows = await cached(`nat-teams-${i / 200}-${part[0]}.json`, () => sparql(`
    SELECT ?t ?l WHERE { VALUES ?t { ${part.map((x) => 'wd:' + x).join(' ')} } ?t rdfs:label ?l FILTER(lang(?l) = "en") }`));
  for (const b of rows) teamLabel[qid(val(b, 't'))] = val(b, 'l');
}
for (const x of natSpells) {
  const label = teamLabel[x.team] || '';
  if (!label || /under|U-?\d|youth|olympic| B team|amateur/i.test(label)) continue;
  const f = facts[x.p];
  if (!f) continue;
  if (x.apps != null) f.caps = Math.max(f.caps || 0, +x.apps);
  if (x.goals != null) f.intgoals = Math.max(f.intgoals || 0, +x.goals);
  f.national = f.national || label;
}
out.people = facts;
fs.writeFileSync(path.join(CACHE, 'raw.json'), JSON.stringify(out));
console.log(`wrote ${path.relative(ROOT, path.join(CACHE, 'raw.json'))}: ${Object.keys(clubs).length} clubs, ${ids.length} men`);
