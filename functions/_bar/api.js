/* Run The Pub: the server side of a save, as pure functions so the tests can drive them
 * (functions/api/bar/[[path]].js is the glue).
 *
 *   Every route takes a slot (?slot= or { slot }), 1 to cfg.saves.slots: an account keeps up to three pubs.
 *   GET  /api/bar/slots          what is in each slot, for the home screen (makes nothing)
 *   POST /api/bar/drop           delete the pub in { slot }, its nights with it
 *   GET  /api/bar/state?seed=N   the account's bar (made on the first visit, from that seed)
 *   POST /api/bar/night          file one night: { no, v, checksum, log }
 *   POST /api/bar/claim          move a bar kept on a device into an account that has none yet: { bar }
 *   POST /api/bar/reset          start over: a new bar at night one, from { seed }
 *   POST /api/bar/replace        the player chose this device's bar over the account's: { bar }
 *   POST /api/bar/mid            keep the night in progress beside the pub: { no, seed, tick, sum, v, log }
 *   POST /api/bar/gift           open today's gift, for the pub in { slot, seed }
 *   GET  /api/bar/gift           are there gifts at all: no account needed, and nothing about anyone in it
 *
 * THE SERVER OWNS THE BAR. A filed night is the player's command log, nothing else. The server plays the
 * night again with the game's own simulation (bar/sim.js, the same file the page runs) from the bar it has
 * stored, and keeps ITS bar. The page's checksum is only compared, to say whether the two agreed. The night
 * number must be the bar's next one, so a resend or a second tab changes nothing.
 *
 * A PLAYED NIGHT IS NEVER REFUSED FOR A VERSION. A page a deploy behind still has its night played again
 * here, under today's rules, and gets the result back (2026-12-01: another game lost a day that way).
 * Every command the page can send is one the sim knows; a test holds that. Only a log that cannot be a
 * night (out of order, too big, never reaching the end of the night) is refused, and the page keeps that
 * night on the device and tries again.
 *
 * THE NIGHT IN PROGRESS FOLLOWS THE ACCOUNT (the owner, 2026-12-13). A night is filed only at Open tomorrow, so until
 * then it lived on one phone. The page sends its commands so far and its tick when it comes to rest (the night card,
 * a hidden tab), and `state` hands them back while the pub is still on that night. It is kept, never trusted: it is
 * only a log the page will play again, and the night is still played here when it is filed. The furthest tick wins.
 * The database functions are 201. Before 201 is run they fail, and a save works as it did.
 *
 * THE DAILY GIFT (the owner's cozy plan). One a day an account, by the database's own date (202, New York). What is in it is
 * worked out here from the pub THIS server has stored (`giftOf`), never from the page. The cash is not added to the stored
 * bar: that would change the night the page is part way through. The answer says what the pub is owed (`pays`), the page puts
 * each in its night with the `gift` command, and the night is played with it here. `honest` takes out of a log every gift the
 * record does not have, word for word, and the rest of the night still counts. `bar.gift.n` is the last one banked, so a gift
 * is paid once, and one that never reached a filed night is handed out again. Before 202 is run no gift is offered.
 *
 * A CLAIM is for a bar played on a device before its nights could be replayed (an older save, or more
 * unsent nights than a device keeps). It is taken once, into an account with no bar yet, checked against
 * the game's limits and marked as claimed rather than replayed. */
import { CONFIG } from '../../bar/config.js';
import { newBar, upgradeBar, replay, endNight, visitMax, giftOf, cleanName, nameOk, famOf, plugLab } from '../../bar/sim.js';
import * as LAB from '../../bar/lab.js';
import { pack } from './shelf.js';
import { carryFrom } from './carry.js';

/* a pub's own drinks (Originals) are rules too: in before any night is played here */
plugLab(LAB);

export const MAX_BODY = 400000;
export const MAX_LOG = 20000;
export const MAX_MID = 250000;   // a night in progress, as text: under what 201's table takes
const json = (status, body) => ({ status, json: body });
const slotOf = (v, cfg) => { if (v === undefined || v === null || v === '') return 1; const n = Number(v); return Number.isInteger(n) && n >= 1 && n <= cfg.saves.slots ? n : null; };
const seedOf = v => { const n = Number(v); return Number.isInteger(n) && n >= -2147483648 && n <= 2147483647 ? n : null; };

/* a log the sim could have written: [tick, name, ...args], ticks never going back, plain values only */
export function cleanLog(log) {
  if (!Array.isArray(log) || log.length > MAX_LOG) return null;
  let t = 0;
  for (const c of log) {
    if (!Array.isArray(c) || c.length < 2 || c.length > 8) return null;
    if (!Number.isInteger(c[0]) || c[0] < t || c[0] > 5000000) return null;
    if (typeof c[1] !== 'string' || c[1].length > 16) return null;
    for (let i = 2; i < c.length; i++) { const v = c[i]; if (!(v === null || typeof v === 'boolean' || (typeof v === 'number' && Number.isFinite(v)) || (typeof v === 'string' && v.length <= 40))) return null; }
    t = c[0];
  }
  return log;
}

/* a bar as stored: the game's own shape, brought up to date */
export function toBar(row, cfg = CONFIG) {
  if (!row || !row.bar || typeof row.bar !== 'object') return null;
  return upgradeBar(row.bar, cfg);
}

/* the limits a claimed bar must sit inside: what a bar can reach by playing */
/* `book`: what a new pub of this account would start with, and what the stored pub has (`carryFrom`). Drinks a moved pub says it began with have to be in there */
export function claimable(bar, cfg = CONFIG, book = null) {
  if (!bar || typeof bar !== 'object') return null;
  const b = upgradeBar(bar, cfg);
  const num = (v, lo, hi) => typeof v === 'number' && Number.isFinite(v) && v >= lo && v <= hi;
  if (!Number.isInteger(b.night) || b.night < 1 || b.night > cfg.claim.maxNight) return null;
  if (!num(b.cash, -cfg.claim.maxCash, cfg.claim.maxCash) || !num(b.rep, cfg.stars.min, cfg.stars.max) || !Number.isInteger(b.seed)) return null;
  if (JSON.stringify(pack(b)).length > cfg.claim.maxBytes) return null;   // as it will be stored: its recipe book written small
  for (const id in b.built) if (!cfg.economy.upgrades[id]) return null;
  for (const id in b.hires) if (!cfg.hires[id]) return null;
  for (const id in b.crew) { const c = b.crew[id]; if (!cfg.hires[id] || !c || typeof c !== 'object' || !num(c.wage, 0, cfg.hires[id].wage * 3)) return null; for (const k in c.st || {}) if (!num(c.st[k], 1, 10)) return null; }
  for (const id in b.glassBuy) if (!cfg.glasses.racks[id] || !num(b.glassBuy[id], 0, 50)) return null;
  /* the regulars and the coasters: `upgradeBar` has already dropped anything the game does not know. A regular comes once
     a night at most, so their points are held to the nights played. */
  for (const id in b.regs) if (b.regs[id] > visitMax(cfg) * (b.night - 1)) return null;
  /* the names on it, as if they had been typed here: one we will not keep is the name a new pub has, or no name for the dog */
  { const n = cleanName(b.layout.name); b.layout.name = n && nameOk(b.layout.name) ? n : newBar(cfg, b.seed).layout.name; }
  for (const o of b.layout.items.concat(b.layout.away)) if (o && o.called != null) { const n = cleanName(o.called); if (n && nameOk(o.called)) o.called = n; else delete o.called; }
  { const B = b.layout.board, o = B.own, n = o && cleanName(o.n, cfg.prices.nameMax).trim(); if (o) B.own = n && nameOk(o.n) && famOf(cfg, o.d) ? { d: o.d, n } : null; }   // and the house drink's
  if (b.all && (b.night < cfg.claim.allFrom || !(b.built.mixers || b.built.cocktails))) delete b.all;   // everything open is for a pub that had its mixers before rules 9
  /* a career is no more than its shifts and its trainings: over that, everybody is back where they would have come in */
  if (b.career) { const K = cfg.careers, M = cfg.training, most = (b.night - 1) * (K.shift + K.craft) + b.night * M.points + K.at[3], top = Math.max(...Object.values(M.acts).map(A => A.gain[2] * A.skills.length)); if (Object.values(b.career).some(c => Object.values(c.p).reduce((n, v) => n + v, 0) > most || c.n > b.night || c.s > b.night || Object.values(c.t || {}).reduce((n, v) => n + v, 0) > c.n * top)) b.career = upgradeBar({ ...b, career: undefined }, cfg).career; }
  if (b.lab && !labClaim(b, cfg, book)) return null;
  if (!b.chap || !Number.isInteger(b.chap.n) || b.chap.n < 1 || b.chap.n > cfg.chapters[cfg.chapters.length - 1].n) return null;
  return b;
}

/* the drinks a moved pub made up: a name is asked about as if it was typed here (one we will not keep is called House drink), a score is four whole numbers from
   1 to 10, and what it sold is no more than a pub can pour in the nights it has played. More than one a night is not a real pub */
const alike = (a, d) => ['nm', 'b', 't', 'i', 'c'].every(k => JSON.stringify(a[k]) === JSON.stringify(d[k]));
function labClaim(b, cfg, book) {
  const L = b.lab, nights = b.night - 1, top = (v, n) => (Number.isInteger(v) && v > 0 ? Math.min(v, n) : 0);
  /* what it says it started with is what the account really has, or it goes. What it made itself is one a night */
  const from = Number.isInteger(L.from) ? L.from : 0, no = (d) => +String(d.id).slice(1), gave = book ? book.d : [];
  if (L.n - from > nights + 1) return false;
  if (from) L.d = L.d.filter(d => no(d) > from || gave.some(o => alike(o, d)));
  b.lab = { ...L, ...(L.p ? { p: { ...L.p } } : {}), d: L.d.map(o => {
    const d = { ...o }, n = cleanName(d.nm, cfg.prices.nameMax).trim(); d.nm = n && nameOk(d.nm) ? n : 'House drink';
    if (d.c !== undefined && !LAB.totalOf(d)) delete d.c;
    if (d.sold !== undefined) d.sold = top(d.sold, nights * LAB.SOLD_MOST); if (d.pf !== undefined) d.pf = top(d.pf, d.sold | 0);
    if (no(d) <= from) { delete d.at; } else if (d.at !== undefined) d.at = top(d.at, nights);
    if (d.h !== undefined && !LAB.TECHS.includes(d.h)) delete d.h;
    if (d.cut !== undefined && (!Object.keys(LAB.PARTNERS).includes(d.cut) || !Array.isArray(d.i) || d.i.some(p => p[0] === d.cut))) delete d.cut;
    if (d.on !== undefined) d.on = top(d.on, nights); if (d.fa !== undefined) d.fa = top(d.fa, nights);
    return d;
  }) };
  /* the rungs it climbed: worked out again from the score, the pours and the nights, one drink a list. No more of the top one than there have been lists */
  const won = {}, lists = [0, 1, 2, 3, 4].map(k => (k > 2 ? Math.floor(nights / cfg.originals.fame.rungs[k - 1][5]) : Infinity));
  const said = new Map(b.lab.d.filter(d => d.f !== undefined).map(d => [d, top(d.f, 4)])); for (const d of said.keys()) d.f = 0;
  for (const d of [...said.keys()].sort((x, y) => LAB.totalOf(y) - LAB.totalOf(x))) {
    let k = 0;
    while (k < said.get(d) && (won[k + 1] | 0) < lists[k + 1] && LAB.asksOf(cfg, b.lab, d, k + 1).every(a => a[1] >= a[2])) { d.f = ++k; won[k] = (won[k] | 0) + 1; }
    if (!k) { delete d.f; delete d.fa; }
  }
  /* what it is working on: no more points than its nights could have given */
  for (const q of ['p', 'q']) if (b.lab[q]) { const p = b.lab[q] = { ...b.lab[q] }; p.n = top(p.n, Array.isArray(p.i) ? LAB.nightsOf(cfg, p) : cfg.originals.nights); if (Array.isArray(p.x)) p.x = p.x.map(v => top(v, p.n * LAB.NIGHT_MOST)); }
  /* the classics it found: one a night at most, and each only from parts that were open by then. The levels are worked out from the drinks, so they need nothing */
  if (b.lab.cl) { const say = b.lab.cl; b.lab.cl = []; const had = book && from ? say.filter(c => book.cl && book.cl.includes(c)) : []; b.lab.cl.push(...had); for (let i = 0; i < Math.min(nights, say.length - had.length); i++) { const c = LAB.mixable(cfg, b).find(c => say.includes(c)); if (!c) break; b.lab.cl.push(c); } b.lab.cl.sort((x, y) => say.indexOf(x) - say.indexOf(y)); if (!b.lab.cl.length) delete b.lab.cl; }
  /* a No. 2 has a first, and is the only one of it */
  if (![1, 2].includes(b.lab.wk)) delete b.lab.wk;   // the sessions not yet counted for the crew: two at most
  { const seen = new Set(); for (const d of [...b.lab.d, b.lab.p, b.lab.q]) if (d && d.o !== undefined) { const one = b.lab.d.find(o => o.id === d.o); if (!one || one.o || seen.has(d.o) || no(one) >= no(d) || one.b !== d.b || one.t !== d.t || LAB.totalOf(one) < cfg.originals.follow.from) delete d.o; else seen.add(d.o); } }
  /* a trophy is from an awards night it has played, with a drink of that season */
  if (b.lab.tr) { const E = cfg.originals.awards.every; b.lab.tr = b.lab.tr.filter(n => n % E === 0 && n <= nights && b.lab.d.some(d => LAB.totalOf(d) >= cfg.originals.awards.from && d.at > n - E && d.at <= n)); if (!b.lab.tr.length) delete b.lab.tr; }
  /* the guests who left it to you: two a night at most, from the third night */
  if (b.lab.ch) { const C = cfg.originals.choice, ch = {}; let left = Math.max(0, nights - C.from + 1) * 2; for (const id in C.who) { const n = Math.min(left, top(b.lab.ch[id], C.hits)); if (n) { ch[id] = n; left -= n; } } if (Object.keys(ch).length) b.lab.ch = ch; else delete b.lab.ch; }
  if (b.lab.tm !== undefined && !(Number.isInteger(b.lab.tm) && b.lab.tm > 0 && b.lab.tm <= b.night)) delete b.lab.tm;
  return true;
}

/* THE GIFT RECORD of an account, and what the pub in this slot is owed. Null when the database has none (202 not run yet).
   Any other failure throws. */
const gone = (e) => !!e && e.status === 404;
const tidy = (g) => (!g || typeof g !== 'object' ? null : { n: g.n | 0, ready: g.ready === true, next: Math.max(0, g.next_s | 0),
  items: (Array.isArray(g.items) ? g.items : []).filter(i => typeof i === 'string'),
  pays: (Array.isArray(g.pays) ? g.pays : []).map(p => ({ n: p.n | 0, cash: p.cash | 0, happy: p.happy ? 1 : 0, item: typeof p.item === 'string' ? p.item : null })) });
async function giftRecord(db, uid, slot) {
  if (!db.gift) return null;
  try { return tidy(await db.gift(uid, slot)); } catch (e) { if (gone(e)) return null; throw e; }
}
/* a log with only the gifts that are really this pub's. A forged or a stale one is taken out and the night is still played. */
export function honest(log, rec) {
  const pays = new Map((rec ? rec.pays : []).map(p => [p.n, p])), items = rec ? rec.items : [];
  return log.filter(c => {
    if (c[1] !== 'gift') return true;
    const [, , n, cash, happy, item = null] = c, p = pays.get(n);
    return n === 0 ? items.includes(item) : !!p && p.cash === cash && p.happy === happy && p.item === item;
  });
}
/* a bar that came from a device keeps only the pieces and the happy hours its account was really given */
export function giftless(b, rec, cfg = CONFIG) {
  const G = cfg.gift, n = rec ? rec.n : 0, have = rec ? rec.items : [], start = newBar(cfg, 1).layout.me, weeks = Math.floor(n / G.days);
  const real = (part, id) => !(cfg.wardrobe[part] && cfg.wardrobe[part][id] && cfg.wardrobe[part][id].gift) || have.includes(part + ':' + id);
  const me = { ...b.layout.me };
  for (const part of cfg.wardrobe.order) if (!real(part, me[part])) me[part] = start[part];
  const owned = b.layout.owned.filter(o => { const [k, part, id] = String(o).split(':'); return k !== 'me' || real(part, id); });
  return { ...b, layout: { ...b.layout, me, owned }, promo: weeks ? b.promo : { ...b.promo, treat: 0 }, gift: { n: Math.min(b.gift.n, n), happy: Math.min(b.gift.happy, weeks) } };
}

/* A NEW PUB starts with the recipe book of the account's others (`carryFrom`). Read only, from pubs that are there: nothing is opened. Null when there is nothing to bring */
async function shared(db, uid, slot, cfg, mine) {
  const list = await db.slots(uid), labs = mine && mine.lab ? [mine.lab] : [];
  for (const s of Array.isArray(list) ? list : []) if (s && s.slot !== slot && s.slot >= 1 && s.slot <= cfg.saves.slots) { const row = await db.open(uid, 1, newBar(cfg, 1), s.slot), b = toBar(row, cfg); if (b && b.lab) labs.push(b.lab); }
  return labs.length ? carryFrom(cfg, labs) : null;
}
export async function handle({ method, sub, query, body, uid }, db, cfg = CONFIG) {
  const s = String(sub || '').replace(/\/+$/, '');
  if (s !== 'state' && s !== 'night' && s !== 'claim' && s !== 'reset' && s !== 'replace' && s !== 'slots' && s !== 'drop' && s !== 'mid' && s !== 'gift') return json(404, { error: 'not found' });
  if (s === 'gift' && method === 'GET') {
    /* a guest's home asks before it says a sign in brings gifts */
    let on = false;
    if (db.gift) try { await db.gift(null, 1); on = true; } catch (e) { on = false; }
    return { ...json(200, { on }), cache: on ? 3600 : 0 };
  }
  if (!uid) return json(401, { error: 'sign in' });
  if (s === 'slots') {
    /* the home screen's cards: read only, nothing is made */
    if (method !== 'GET') return json(405, { error: 'method' });
    try { const list = await db.slots(uid); return json(200, { slots: Array.isArray(list) ? list : [], max: cfg.saves.slots }); } catch (e) { return json(503, { error: 'database' }); }
  }
  const slot = slotOf(method === 'GET' ? query && query.slot : body && body.slot, cfg);
  if (slot === null) return json(400, { error: 'slot' });
  if (s === 'drop') {
    if (method !== 'POST') return json(405, { error: 'method' });
    try { const r = await db.drop(uid, slot); return json(200, { ok: true, dropped: !!(r && r.dropped) }); } catch (e) { return json(503, { error: 'database' }); }
  }
  let row = null;
  try {
    const seed = seedOf(query && query.seed);
    const fresh = newBar(cfg, seed === null ? ((Math.random() * 4294967296) | 0) : seed);
    row = await db.open(uid, fresh.seed, fresh, slot);
  } catch (e) { return json(503, { error: 'database' }); }
  let bar = toBar(row, cfg);
  if (!bar) return json(503, { error: 'database' });
  const info = { filed: row.nights_filed | 0, claimed: !!row.claimed };
  if (s === 'state') {
    if (method !== 'GET') return json(405, { error: 'method' });
    /* the night in progress, if one is kept for the night this pub is on. A database without 201 has none. */
    let mid = null;
    /* never played and nothing made: it gets the others' book. Any trouble and it is a new pub like any other, and asks again next time */
    if (bar.night === 1 && !info.filed && !info.claimed && !bar.lab) try { const lab = await shared(db, uid, slot, cfg); if (lab) { const b = { ...bar, lab }, z = await db.reset(uid, b, slot); if (z && z.reset) bar = b; } } catch (e) { /* as it was */ }
    try { const m = db.mid ? await db.mid(uid, slot) : null; if (m && m.night === bar.night && m.seed === bar.seed && Number.isInteger(m.tick) && m.tick > 0 && cleanLog(m.log)) mid = { night: m.night, seed: m.seed, tick: m.tick, v: m.v | 0, sum: typeof m.sum === 'string' ? m.sum : null, log: m.log }; } catch (e) { mid = null; }
    /* and the daily gift. No record (202 not run, or the database hiccuped): no gift is offered, and the load is as it was. */
    let gift = null;
    try { gift = await giftRecord(db, uid, slot); } catch (e) { gift = null; }
    return json(200, { bar, ...info, ...(mid ? { mid } : {}), ...(gift ? { gift } : {}) });
  }
  if (method !== 'POST') return json(405, { error: 'method' });
  if (!body || typeof body !== 'object') return json(400, { error: 'body' });

  if (s === 'mid') {
    /* the night in progress: only for the night this pub is on, and only a log the sim could have written */
    if (body.no !== bar.night || body.seed !== bar.seed) return json(409, { error: 'night' });
    const log = cleanLog(body.log);
    if (!log || !Number.isInteger(body.tick) || body.tick < 1 || body.tick > 5000000) return json(400, { error: 'log' });
    if (JSON.stringify(log).length > MAX_MID) return json(400, { error: 'log' });
    const sum = typeof body.sum === 'string' && body.sum.length <= 64 ? body.sum : null;
    if (!db.midPut) return json(503, { error: 'database' });
    try { const r = await db.midPut(uid, { night: bar.night, seed: bar.seed, tick: body.tick, v: cfg.version, sum, log }, slot); return json(200, { ok: true, kept: !!(r && r.kept) }); } catch (e) { return json(503, { error: 'database' }); }
  }
  if (s === 'gift') {
    /* only into the pub the player is looking at */
    if (body.seed !== bar.seed) return json(409, { error: 'pub' });
    try {
      let gift = await giftRecord(db, uid, slot), claimed = false;
      if (!gift) return json(404, { error: 'no gifts' });
      if (gift.ready) {
        const r = await db.giftClaim(uid, slot, bar.seed, giftOf(cfg, bar.chap.n, gift.n + 1, gift.items));
        if (!r || !tidy(r.gift)) return json(503, { error: 'database' });
        claimed = !!r.claimed; gift = tidy(r.gift);
      }
      return json(200, { ok: true, claimed, gift });
    } catch (e) { return json(503, { error: 'database' }); }
  }
  if (s === 'reset') {
    /* the player asked to start over: the server makes the new bar itself */
    const seed = seedOf(body.seed);
    if (seed === null) return json(400, { error: 'seed' });
    const b = newBar(cfg, seed);
    let r = null;
    /* every gift so far was the old pub's: a new pub from the same seed is not paid them again */
    try { const g = await giftRecord(db, uid, slot); if (g) b.gift.n = g.n; } catch (e) { return json(503, { error: 'database' }); }
    try { const lab = await shared(db, uid, slot, cfg); if (lab) b.lab = lab; } catch (e) { /* a new pub like any other */ }
    try { r = await db.reset(uid, b, slot); } catch (e) { return json(503, { error: 'database' }); }
    if (!r || !r.reset) return json(503, { error: 'database' });
    return json(200, { ok: true, bar: b, filed: 0, claimed: false });
  }
  if (s === 'replace') {
    /* the player was shown both bars and chose this device's. It is checked like a claim, then the account's bar
       starts over and takes it in, with the two functions 193 already has (no new SQL). */
    let b = null, book = null;
    if (body.bar && body.bar.lab && body.bar.lab.from) try { book = await shared(db, uid, slot, cfg, bar); } catch (e) { return json(503, { error: 'database' }); }
    b = claimable(body.bar, cfg, book);
    if (!b) return json(400, { error: 'bar' });
    try {
      b = giftless(b, await giftRecord(db, uid, slot), cfg);
      const z = await db.reset(uid, newBar(cfg, b.seed), slot);
      if (!z || !z.reset) return json(503, { error: 'database' });
      const r = await db.claim(uid, b, slot);
      if (!r || !r.claimed) return json(503, { error: 'database' });
    } catch (e) { return json(503, { error: 'database' }); }
    return json(200, { ok: true, bar: b, filed: 0, claimed: true });
  }
  if (s === 'claim') {
    /* only into an account whose bar has never been played */
    if (info.filed > 0 || bar.night > 1) return json(409, { error: 'has bar', bar, ...info });
    let b = claimable(body.bar, cfg);
    if (!b) return json(400, { error: 'bar' });
    let r = null;
    try { b = giftless(b, await giftRecord(db, uid, slot), cfg); r = await db.claim(uid, b, slot); } catch (e) { return json(503, { error: 'database' }); }
    if (!r || !r.claimed) return json(409, { error: 'has bar', bar, ...info });
    return json(200, { ok: true, bar: b, filed: 0, claimed: true });
  }

  /* a night */
  if (body.no !== bar.night) return json(409, { error: 'night', bar, ...info });
  let log = cleanLog(body.log);
  if (!log) return json(400, { error: 'log' });
  /* its gifts, against the record. When the record cannot be read the night waits on the device and is sent again. */
  if (log.some(c => c[1] === 'gift')) { try { log = honest(log, await giftRecord(db, uid, slot)); } catch (e) { return json(503, { error: 'database' }); } }
  const end = replay(bar, log, cfg);
  if (!end) return json(400, { error: 'log' });
  const { bar: next, result } = endNight(end.S, end.ctx, bar);
  const r = end.result;
  let filed = null;
  try {
    filed = await db.file(uid, { no: bar.night, v: cfg.version, bar: next, take: r.take, cheers: result.cheersWon | 0, stars: r.stars, checksum: r.checksum, match: r.checksum === body.checksum }, slot);
  } catch (e) { return json(503, { error: 'database' }); }
  if (!filed || !filed.filed) {
    /* somebody filed this night first (a second tab): hand back what is stored */
    try { const again = await db.open(uid, bar.seed, bar, slot); return json(409, { error: 'night', bar: toBar(again, cfg), filed: again.nights_filed | 0 }); } catch (e) { return json(503, { error: 'database' }); }
  }
  return json(200, { ok: true, match: r.checksum === body.checksum, bar: next, result: { no: r.no, take: r.take, cheers: result.cheersWon, checksum: r.checksum }, filed: info.filed + 1 });
}

/* WHO IS ASKING: the Supabase session from Authorization: Bearer, resolved by Supabase's own /auth/v1/user
   (the same rule as functions/api/stripe/_verify.js). A save needs a real account: an anonymous sign-in, if
   the site ever turned them on, is a guest, and a guest's bar stays on the device. */
export async function verifyAccount(env, request, fetchFn = fetch) {
  if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE) return null;
  const m = (request.headers.get('Authorization') || '').match(/^Bearer\s+(.+)$/i);
  if (!m) return null;
  const jwt = m[1].trim();
  if (!jwt || jwt === env.SUPABASE_SERVICE_ROLE || jwt === env.SUPABASE_ANON) return null;
  try {
    const r = await fetchFn(env.SUPABASE_URL + '/auth/v1/user', { headers: { apikey: env.SUPABASE_SERVICE_ROLE, Authorization: 'Bearer ' + jwt } });
    if (!r.ok) return null;
    const u = await r.json();
    if (!u || typeof u.id !== 'string' || !u.id || u.is_anonymous === true) return null;
    return u.id;
  } catch (e) { return null; }
}

/* request helpers for the route, kept here so the bar loads nothing from another game */
export async function readBody(request, max) {
  try { const t = await request.text(); if (t.length > max) return null; return JSON.parse(t); } catch (e) { return null; }
}
export function sameOrigin(request) {
  const o = request.headers.get('Origin');
  if (!o) return true;
  try { return new URL(o).host === new URL(request.url).host; } catch (e) { return false; }
}
