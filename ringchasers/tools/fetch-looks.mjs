/* Fetches number, height and weight for every player: node tools/fetch-looks.mjs
   Facts only, no photos. Answers are kept in tools/.cache, so a second run asks the network for nothing.
   1. Wikidata: every item with a Basketball Reference id (P2685), its height, mass and English page title. That id is our own id, so the join is exact.
   2. The encyclopedia: the lead section of each page, 50 titles a call, for the infobox (number history by club and years).
   Then run tools/build-looks.mjs to write looks-data.js. */
import fs from 'node:fs'; import crypto from 'node:crypto'; import { fileURLToPath } from 'node:url';
const C = fileURLToPath(new URL('.cache/', import.meta.url)), UA = 'RosterFactsBot/0.1 (offline prototype; generic client)'; fs.mkdirSync(C, { recursive: true });
const nap = ms => new Promise(r => setTimeout(r, ms)); let gap = 9000;
async function get(url, tag) {
  const f = C + tag + '-' + crypto.createHash('sha1').update(url).digest('hex').slice(0, 12) + '.json'; if (fs.existsSync(f)) return JSON.parse(fs.readFileSync(f));
  for (let k = 0; k < 40; k++) {
    let r; try { r = await fetch(url, { headers: { 'User-Agent': UA, 'Accept-Encoding': 'gzip' } }); } catch (e) { console.log('  network', e.cause?.code || e.message); await nap(15000); continue; }
    if (r.ok) { const j = await r.json(); if (!j.error) { fs.writeFileSync(f, JSON.stringify(j)); await nap(gap); return j; } console.log('  api', j.error.code); }
    const wait = Math.max(+r.headers.get('retry-after') || 0, 8) * 1000 + Math.min(k, 6) * 4000 + Math.random() * 2000; if (r.status !== 200) console.log('  ' + r.status + ', waiting ' + Math.round(wait / 1000) + 's'); await nap(wait);
  }
  throw new Error('gave up on ' + tag);
}
const Q = `SELECT ?id ?t ?h ?hu ?m ?mu WHERE {?p wdt:P2685 ?id. ?a schema:about ?p; schema:isPartOf <https://en.wikipedia.org/>; schema:name ?t. OPTIONAL{?p p:P2048/psv:P2048 ?hv. ?hv wikibase:quantityAmount ?h; wikibase:quantityUnit ?hu} OPTIONAL{?p p:P2067/psv:P2067 ?mv. ?mv wikibase:quantityAmount ?m; wikibase:quantityUnit ?mu}}`;
const wd = (await get('https://query.wikidata.org/sparql?format=json&query=' + encodeURIComponent(Q), 'wikidata')).results.bindings;
const all = JSON.parse(fs.readFileSync(process.env.PLAYERS || '/home/user/runthe-gg-site/hoops/data/players.json')), ids = [...new Set(all.map(x => x.i))], title = {}, facts = {};
for (const b of wd) { const i = b.id.value.split('/').pop(); title[i] = b.t.value; (facts[i] ||= []).push({ h: b.h?.value, hu: b.hu?.value.split('/').pop(), m: b.m?.value, mu: b.mu?.value.split('/').pop() }); }
const T = [...new Set(ids.map(i => title[i]).filter(Boolean))].sort(), page = {}; console.log(ids.length + ' ids, ' + ids.filter(i => !title[i]).length + ' with no match, ' + T.length + ' pages');
for (let a = 0; a < T.length; a += 50) {
  const base = 'https://en.wikipedia.org/w/api.php?action=query&format=json&formatversion=2&maxlag=5&redirects=1&prop=revisions&rvprop=content&rvslots=main&rvsection=0&titles=' + encodeURIComponent(T.slice(a, a + 50).join('|')); let more = '';
  for (;;) { const j = await get(base + more, 'pages'), to = {}; for (const x of [...j.query.normalized || [], ...j.query.redirects || []]) to[x.to] = x.from; for (const p of j.query.pages) { const s = p.revisions?.[0].slots.main.content; if (s) { page[p.title] = s; if (to[p.title]) page[to[p.title]] = s; } } if (!j.continue) break; more = '&' + new URLSearchParams(j.continue); }
  console.log(Math.min(T.length, a + 50) + ' of ' + T.length);
}
const out = {}; for (const i of ids) out[i] = { t: title[i] || null, f: facts[i] || [], w: page[title[i]] || null };
fs.writeFileSync(C + 'joined.json', JSON.stringify(out)); console.log(Object.values(out).filter(x => !x.w).length + ' players with no page text');
/* 3. The infobox lists a man's numbers without saying which club had which. The club's page for that season has the roster with the number each man wore, so that is read too. */
const teams = JSON.parse(fs.readFileSync((process.env.PLAYERS || '/home/user/runthe-gg-site/hoops/data/players.json').replace('players.json', 'teams.json'))).teams, D = String.fromCharCode(8211), S = {};
for (const x of all) { const y = x.s - 1, e = x.s === 2000 ? '2000' : String(x.s % 100).padStart(2, '0'); S[`${y}${D}${e} ${teams[x.t].full} season`] = x.t + x.s; }
const TS = Object.keys(S).sort(), rost = {}; gap = 12000; console.log(TS.length + ' club seasons');
for (let a = 0; a < TS.length; a += 15) {
  const base = 'https://en.wikipedia.org/w/api.php?action=query&format=json&formatversion=2&maxlag=5&redirects=1&prop=revisions&rvprop=content&rvslots=main&titles=' + encodeURIComponent(TS.slice(a, a + 15).join('|')); let more = '';
  for (;;) { const j = await get(base + more, 'season'), to = {}; for (const x of [...j.query.normalized || [], ...j.query.redirects || []]) to[x.to] = x.from; for (const p of j.query.pages) { const s = p.revisions?.[0].slots.main.content, k = S[p.title] || S[to[p.title]]; if (s && k) rost[k] = { t: p.title, w: s }; } if (!j.continue) break; more = '&' + new URLSearchParams(j.continue); }
  console.log(Math.min(TS.length, a + 15) + ' of ' + TS.length + ' seasons');
}
fs.writeFileSync(C + 'rosters.json', JSON.stringify(rost)); console.log(TS.filter(t => !rost[S[t]]).length + ' club seasons with no page');
/* 4. Wikidata sometimes ties a number (P1618) to a club spell. */
const Q2 = `SELECT ?id ?n ?tl ?s ?e WHERE {?p wdt:P2685 ?id. ?p p:P54 ?st. ?st pq:P1618 ?n; ps:P54 ?t. ?t rdfs:label ?tl. FILTER(lang(?tl)="en") OPTIONAL{?st pq:P580 ?s} OPTIONAL{?st pq:P582 ?e}}`, W = {};
for (const b of (await get('https://query.wikidata.org/sparql?format=json&query=' + encodeURIComponent(Q2), 'wikidata')).results.bindings) (W[b.id.value.split('/').pop()] ||= []).push({ n: b.n.value, t: b.tl.value, s: +(b.s?.value || '').slice(0, 4) || 0, e: +(b.e?.value || '').slice(0, 4) || 0 });
fs.writeFileSync(C + 'numbers.json', JSON.stringify(W));
