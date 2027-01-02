/*
 * Run The Floor: what a Career season is made of, measured.
 *
 *   node hoops/build/season-shape.mjs                       300 careers on this tree's engine
 *   node hoops/build/season-shape.mjs --engine old.js       another build of career.js, for a before and after
 *   node hoops/build/season-shape.mjs --n 1000 --json out.json
 *
 * It answers one question: between the summer and the last game, how much does a player get to
 * DO, where in the year does he get it, how often is it the same thing, and what did it move.
 * It only reads: sim-career.mjs holds the owner's bands.
 */
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i >= 0 ? process.argv[i + 1] : d; };
const C = require(arg('engine', null) ? path.resolve(arg('engine')) : '../career.js');
const E = require('../engine.js');
const league = C.seedLeague(require('../data/players.json'));
const N = +arg('n', 300), JSON_OUT = arg('json', null);

const SLOTS = ['pre', 'early', 'mid', 'late', 'po', 'off'];
const slotOf = (L) => L.phase === 'drafted' ? 'pre' : L.phase;
const words = (s) => String(s || '').split(/\s+/).filter(Boolean).length;
const q = (a, p) => { const s = a.slice().sort((x, y) => x - y); return s.length ? s[Math.min(s.length - 1, Math.floor(s.length * p))] : 0; };
const mean = (a) => a.reduce((x, y) => x + y, 0) / Math.max(1, a.length);
/* Everything that is not a story: the draft, the contracts, the two September cards. */
const by = { slot: {}, id: {} };
const S = [], life = [], title = [], idRep = [], runs = [];
const kindOf = (c) => (c.kind === 'moment' || c.kind === 'clutch') ? 'court' : 'card';
/* The card's own name: a night's card is many cards behind one id. */
const nameOf = (c) => c.id + (c.ctx && c.ctx.m && c.kind === 'moment' ? ':' + c.ctx.m : '') + (c.ctx && c.ctx.b ? ':' + c.ctx.b : '');
for (let i = 0; i < N; i++) {
  const seed = 'shape' + i;
  const L = C.newLife({ seed, league, start: 'draft' });
  const r = E.createSeededRNG(E.hashSeed(seed + ':policy'));
  let g = 0, cur = null, presses = 0; const ids = {}, titles = {};
  const open = () => { cur = { y: L.year, slot: {}, cards: 0, court: 0, played: 0, words: 0, presses: 0, moved: 0, names: [], fame: L.m.fame }; };
  const close = () => { if (cur && L.history.some((h) => h.y === cur.y)) { S.push(cur); } cur = null; };
  while (!L.retired && g++ < 4000) {
    const nba = L.stage === 'nba' && L.season && L.team && !L.season.amateur;
    if (!cur && nba) open();
    if (cur && L.year !== cur.y) { close(); if (nba) open(); }
    if (L.pending.length) {
      const c = L.pending[0], k = Math.floor(r() * c.options.length);
      if (cur) {
        const s = slotOf(L); cur.slot[s] = (cur.slot[s] || 0) + 1;
        if (kindOf(c) === 'court') { cur.court++; if (!c.ctx || !c.ctx.plays || c.ctx.plays[k]) cur.played++; } else cur.cards++;
        cur.words += words(c.title) + words(c.text) + c.options.reduce((a, o) => a + words(o.label) + words(o.hint), 0);
        cur.names.push(nameOf(c));
        ids[nameOf(c)] = (ids[nameOf(c)] || 0) + 1; titles[c.title] = (titles[c.title] || 0) + 1;
        by.slot[s] = (by.slot[s] || 0) + 1; by.id[nameOf(c)] = (by.id[nameOf(c)] || 0) + 1;
      }
      const res = C.choose(L, k);
      if (cur && res) { cur.words += words(res.text); if ((res.diff || []).length) cur.moved++; }
    } else {
      const was = cur, res = C.ageUp(L);
      if (was) { was.presses++; for (const b of res.beats || []) if (b.kind !== 'news') was.words += words(b.text); }
      presses++;
    }
  }
  close();
  const T = C.totals(L), lg = C.legacy(L);
  if (T.seasons) life.push({ seasons: T.seasons, peak: Math.max(...L.history.map((h) => C.show(h.ovr))), end: C.show(L.history[L.history.length - 1].ovr), fans: L.rep ? L.rep.fans : 50, resp: L.rep ? L.rep.resp : 50,
    fame: mean(L.history.map((h) => h.pts)), earned: L.earned, star: T.star, rings: T.rings, hof: lg.score >= 55, score: lg.score, wins: mean(L.history.map((h) => h.w)), min: mean(L.history.map((h) => h.min)), gp: mean(L.history.map((h) => h.gp)), meterF: L.m.fame, meterM: L.m.morale, meterT: L.m.trust, meterH: L.m.health,
    cash: L.cash, coins: coins(L, lg) });
  idRep.push(Object.values(ids).filter((n) => n >= 3).length); title.push(Object.values(titles).reduce((a, n) => a + n - 1, 0));
}
function coins(L) {
  try { const x = require('../economy.js'); return L.history.reduce((a, h) => a + (x.seasonCoins(h) || 0), 0); } catch (e) { return NaN; }
}
const inS = (s) => (s.slot.early || 0) + (s.slot.mid || 0) + (s.slot.late || 0);
const pct = (f) => 100 * S.filter(f).length / Math.max(1, S.length);
/* The longest run of games with nothing to answer, between tip-off and game 82. */
const gap = (s) => { const at = [0]; if (s.slot.early) at.push(27); if (s.slot.mid) at.push(55); if (s.slot.late) at.push(82); at.push(82); let m = 0; for (let i = 1; i < at.length; i++) m = Math.max(m, at[i] - at[i - 1]); return m; };
/* Two seasons running: how much of the later one the player has just seen. */
let same = 0, sameN = 0;
for (let i = 1; i < S.length; i++) if (S[i].y === S[i - 1].y + 1) { const a = new Set(S[i - 1].names); if (S[i].names.length) { same += S[i].names.filter((x) => a.has(x)).length / S[i].names.length; sameN++; } }
const mins = (w, a, wpm) => w / wpm + a * 2.5 / 60;
const out = {
  careers: life.length, seasons: S.length,
  'prompts a season (cards and court)': mean(S.map((s) => s.cards + s.court)),
  'cards': mean(S.map((s) => s.cards)), 'court moments': mean(S.map((s) => s.court)), 'possessions played (random answers)': mean(S.map((s) => s.played)),
  'answers that moved something': mean(S.map((s) => s.moved)),
  ...Object.fromEntries(SLOTS.map((k) => ['at ' + k, mean(S.map((s) => s.slot[k] || 0))])),
  'between tip-off and game 82': mean(S.map(inS)),
  'seasons with nothing from tip-off to game 82 %': pct((s) => inS(s) === 0), 'seasons with one or none %': pct((s) => inS(s) <= 1),
  'no court moment all season %': pct((s) => !s.court),
  'longest stretch with nothing to answer, games': mean(S.map(gap)),
  'nothing by game 27 %': pct((s) => !s.slot.early), 'nothing at the break %': pct((s) => !s.slot.mid), 'nothing at game 82 %': pct((s) => !s.slot.late),
  'presses a season': mean(S.map((s) => s.presses)), 'words a season': mean(S.map((s) => s.words)),
  'minutes a season, read (240 wpm)': mean(S.map((s) => mins(s.words, s.cards + s.court + s.presses, 240))), 'minutes a season, skimmed (600 wpm)': mean(S.map((s) => mins(s.words, s.cards + s.court + s.presses, 600))),
  'cards seen last season too %': 100 * same / Math.max(1, sameN), 'cards met three times or more, a career': mean(idRep), 'exact titles repeated, a career': mean(title),
};
const D = (k, f) => { const a = life.map(f); return `${k}: mean ${mean(a).toFixed(2)}, p10 ${q(a, 0.1).toFixed(1)}, p50 ${q(a, 0.5).toFixed(1)}, p90 ${q(a, 0.9).toFixed(1)}`; };
for (const k in out) console.log(k + ': ' + (+out[k]).toFixed(2));
console.log('\nBalance');
const B = [['peak overall', (x) => x.peak], ['last overall', (x) => x.end], ['reputation, fans', (x) => x.fans], ['reputation, respect', (x) => x.resp], ['points a night', (x) => x.fame], ['minutes', (x) => x.min], ['games played', (x) => x.gp], ['club wins', (x) => x.wins],
  ['final fame', (x) => x.meterF], ['final morale', (x) => x.meterM], ['final trust', (x) => x.meterT], ['final health', (x) => x.meterH], ['coins a career', (x) => x.coins], ['earned, $M', (x) => x.earned], ['cash at the end, $M', (x) => x.cash], ['seasons', (x) => x.seasons], ['legacy score', (x) => x.score]];
for (const [k, f] of B) console.log(D(k, f));
for (const [k, f] of [['All-Star', (x) => x.star > 0], ['a ring', (x) => x.rings > 0], ['Hall', (x) => x.hof]]) console.log(`${k}: ${(100 * life.filter(f).length / life.length).toFixed(1)}%`);
console.log('\nMost dealt, per career'); for (const [k, n] of Object.entries(by.id).sort((a, b) => b[1] - a[1]).slice(0, +arg('top', 25))) console.log(`  ${k} ${(n / life.length).toFixed(2)}`);
if (JSON_OUT) fs.writeFileSync(JSON_OUT, JSON.stringify({ out, life, ids: by.id }));
