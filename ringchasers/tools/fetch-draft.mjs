/* Fetches what is known of a man before his draft: node tools/fetch-draft.mjs
   Facts only, from the encyclopedia, one request at a time with a pause between. Everything is kept in tools/.cache, so it can be stopped, and goes on where it was.
   Needs tools/.cache/joined.json (made by tools/fetch-looks.mjs: every man's id, the title of his page and the top of it).
   1. The page of every draft from 1975 to 2025: who really went where.
   2. The whole page of every man drafted in those years, for his college seasons. First round men first, so a run that is cut short has the ones who matter.
   Then run tools/build-prospects.mjs, which writes prospects.js. */
import fs from 'node:fs'; import zlib from 'node:zlib'; import { fileURLToPath } from 'node:url';
const C = fileURLToPath(new URL('.cache/', import.meta.url)), UA = 'RosterFactsBot/0.1 (offline prototype; generic client)', nap = ms => new Promise(r => setTimeout(r, ms)), GAP = 5000, J = JSON.parse(fs.readFileSync(C + 'joined.json')); fs.mkdirSync(C + 'draft', { recursive: true }); fs.mkdirSync(C + 'men', { recursive: true });
async function get(url) {
  for (let k = 0; k < 40; k++) {
    let r; try { r = await fetch(url, { headers: { 'User-Agent': UA, 'Accept-Encoding': 'gzip' } }); } catch (e) { console.log('  network', e.cause?.code || e.message); await nap(15000); continue; }
    if (r.ok) { const j = await r.json(); if (!j.error) { await nap(GAP); return j; } console.log('  api', j.error.code); }
    await nap(Math.max(+r.headers.get('retry-after') || 0, 8) * 1000 + Math.min(k, 6) * 4000);
  } throw new Error('gave up');
}
/* titles -> { title asked for: text } */
async function pages(T) {
  const out = {}, base = 'https://en.wikipedia.org/w/api.php?action=query&format=json&formatversion=2&maxlag=5&redirects=1&prop=revisions&rvprop=content&rvslots=main&titles=' + encodeURIComponent(T.join('|')); let more = '';
  for (;;) { const j = await get(base + more), to = {}; for (const x of [...j.query.normalized || [], ...j.query.redirects || []]) to[x.to] = to[x.from] || x.from; for (const p of j.query.pages) { const s = p.revisions?.[0].slots.main.content; if (s) out[to[p.title] || p.title] = s; } if (!j.continue) return out; more = '&' + new URLSearchParams(j.continue); }
}
const key = i => C + 'men/' + i + '.gz', put = (f, s) => fs.writeFileSync(f, zlib.gzipSync(s));
const Y = Array.from({ length: 51 }, (_, k) => 1975 + k).filter(y => !fs.existsSync(C + `draft/${y}.gz`)); for (let a = 0; a < Y.length; a += 10) { const l = Y.slice(a, a + 10), P = await pages(l.map(y => y + ' NBA draft')); for (const y of l) if (P[y + ' NBA draft']) put(C + `draft/${y}.gz`, P[y + ' NBA draft']); console.log('drafts to ' + l.at(-1)); }
const of = (w, k) => +((w || '').match(new RegExp('\\|\\s*' + k + '\\s*=\\s*(\\d+)')) || [])[1] || 0, L = Object.entries(J).map(([i, x]) => ({ i, t: x.t, y: of(x.w, 'draft_year'), r: of(x.w, 'draft_round'), p: of(x.w, 'draft_pick') })).filter(x => x.t && x.y >= 1975 && x.p && !fs.existsSync(key(x.i))).sort((a, b) => a.r - b.r || (a.p > 14) - (b.p > 14) || b.y - a.y);
console.log(L.length + ' men to read'); for (let a = 0; a < L.length; a += 20) { const l = L.slice(a, a + 20), P = await pages(l.map(x => x.t)); for (const x of l) if (P[x.t]) put(key(x.i), P[x.t]); else console.log('  no page: ' + x.t); if (a % 200 === 0) console.log(a + ' of ' + L.length); } console.log('done');
