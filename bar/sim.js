/* Run The Pub: the simulation. (WHY.md) */
import { badName } from './names.js?v=1';
import { rngNext, rngRange, rngInt, mixSeed, dist, clamp, checksum } from './rng.js?v=1';
import { buildMap, houseOf, layHouse, defaultLayout, seatsOf, canPlace, canHang, canSpot, shuffleWall, vibeOf, placesOf, funSpots, createWays } from './map.js?v=82';

/* WHAT PATRONS SAY. (WHY.md) */
export const LINES = Object.freeze({
  chatty: ['Love this place.', 'Great pour.', 'Long day. This helps.', 'You remember my order!'],
  loud: ['THIS SONG!', 'Next round is on me!', 'Who wants to arm wrestle?', 'I LOVE this bar!'],
  sloppy: ["You're my best friend.", "I'll have the blue one.", "I'm totally fine.", 'Is it hot in here?'],
  done: ['Is the floor moving?', 'I should go home.', 'Zzz.', 'Where are my shoes?'],
  water: ['Yeah, yeah. Okay, mom.', 'Hydrate. Got it.', 'Ice water. Classy.'],
  cab: ["You're the best.", 'Same time tomorrow?', 'Home sweet home.'],
  gaveUp: ['Forget it.', 'Too slow, pal.'],
  /* (WHY.md) */
  moan_stools: ['These stools are hard on the back.', 'My stool wobbled all night.'],
  moan_bartop: ['That bar top has seen better days.', 'Sticky bar. Good chat though.'],
  moan_taps: ['Those taps look tired.', 'The taps could use a shine.'],
  moan_shelf: ['Bit bare behind the bar.', 'That back shelf needs some love.'],
  moan_lamps: ['It\'s a bit dim in here.', 'Could barely see my pint.'],
  moan_tables: ['Our table rocked a bit.', 'That table\'s had a hard life.'],
  moan_floor: ['My shoes stuck to the floor.', 'The floor is a bit rough.'],
  moan_door: ['I nearly walked past the place.', 'Hard to spot from the street.'],
  moan_open: ['Wasn\'t sure you were open.', 'That sign is easy to miss.'],
  moan_washer: ['My glass had a smudge.', 'The glasses took a while.'],
  moan_jukebox: ['The jukebox sounds a bit tinny.', 'The jukebox skipped again.'],
  moan_tv: ['Couldn\'t see the score from my seat.', 'That TV is a bit small.'],
  moan_pass: ['The food took its time.', 'The kitchen looked swamped.'],
  moan_nojukebox: ['Bit quiet in here.', 'Some music would be nice.'],
  moan_notv: ['Nowhere to watch the game.'],
  moan_nokitchen: ['I\'d stay longer if you did food.'],
  wrong: ["That's not mine."],
  cutoff: ['Fair enough.', 'Aw, come on.', 'Yeah. Good call.'],
  rude: ["I've had one!"],
  spill: ['Whoops.', 'My bad!'],
  trouble: ['Who you looking at?', 'I can take anybody in here!', 'That\'s MY stool!', 'Fight me, jukebox!', 'Say that again!'],
  kicked: ['Fine. FINE.', 'I was leaving anyway.', 'This place stinks. Love you.'],
  order: ['{d}, please.', "I'll have {an}.", 'Can I get {an}?', '{D} for me.'],
  usual: ['The usual.', 'You know mine.', 'Same again.'],
  /* a regular who knows you, sitting down to their first */
  hello: ['The usual?', 'You know mine.', 'The usual, please.'],
  food: ['Ooh, wings!', 'Now we\'re talking.', 'You read my mind.', 'Carbs. Yes.'],
  /* counter service, and what guests get up to with a drink in hand */
  you: ['And one for yourself.', 'Keep the change, boss.', 'Get yourself one.'],
  round: ['Same again for the table.', 'This round\'s mine.', 'Got a tray?'],
  dart: ['Did you see that?', 'Bullseye! Nearly.', 'Best of three?'], pool: ['Corner pocket.', 'I meant that.', 'Rack them up.'], jukebox: ['Oh, this one!', 'My song!', 'Who picked this?'],
  won: ['YES! Come on!', 'Get IN!'], lost: ['Oh, come ON.', 'My slip is confetti.'],
});
/* 'a Lager', 'an Amber' */
const an = (w) => (/^[AEIOU]/i.test(w) ? 'an ' : 'a ') + w;
const pickLine = (k, n) => LINES[k][((n % LINES[k].length) + LINES[k].length) % LINES[k].length];

const NAMES = ['Mike', 'Jess', 'Tony', 'Kayla', 'Dev', 'Rosa', 'Chris', 'Tash', 'Ben', 'Nina', 'Luis', 'Kim', 'Ray', 'Ann', 'Theo', 'Gabby',
  'Pete', 'Lena', 'Omar', 'Sam', 'Vic', 'Bree', 'Cole', 'Ivy', 'Marco', 'Dana', 'Eli', 'Tara', 'Gus', 'Mel'];

/* WHICH RULES a night is on (WHY.md) */
export function rulesIn(log, cfg) { const c = Array.isArray(log) && log.find(c => Array.isArray(c) && c[1] === 'rules'); return c && Number.isInteger(c[2]) ? clamp(c[2], 1, cfg.rules || 1) : 1; }
/* (WHY.md) */
const olds = new WeakMap();
/* ORIGINALS (`lab.js`) plug in here, on the page and on the server (WHY.md) */
let LAB = null;
export function plugLab(M) { LAB = M; if (M) M.lend({ rngNext, mixSeed, fx, cashNow, crewStats, statsOf, careerOf, handsOf, shopNow, nameOk, cleanName, lineOpen, menuOf, houseOf, cfgFor, biteOf, say }); }
/* rules 8 and before, put back over today's. A null row is one there was not */
const over = (a, b) => { const out = { ...a }; for (const k in b) if (b[k] === null && a[k] && a[k].name) delete out[k]; else out[k] = b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) ? over(a[k] || {}, b[k]) : b[k]; return out; };
function wasFor(cfg, rules) {
  if (rules > 8 || !cfg.was8) return cfg;
  let o = olds.get(cfg); if (!o) olds.set(cfg, o = [{ ...over(cfg, cfg.was8), now: cfg }]);
  return rules > 1 || !cfg.before ? o[0] : o[1] || (o[1] = over(o[0], cfg.before));
}
/* night one: three drinks to learn, and the second tap comes the next day */
const FIRST = new WeakMap();
function firstOf(cfg) { let o = FIRST.get(cfg); if (!o) FIRST.set(cfg, o = { ...cfg, now: cfg, menu: { ...cfg.menu, needs: { ...cfg.menu.needs, tap1: 'keg' } } }); return o; }
export function cfgFor(cfgIn, rules, bar) {
  const now = cfgIn.now || cfgIn, cfg = bar && bar.night === 1 && rules > 8 && now.calm ? firstOf(now) : wasFor(now, rules);
  /* a copy, never the shared one: the server plays many pubs in one process */
  if (rules > 3 && bar && bar.lab) {
    if (!LAB) throw new Error('lab.js first: this pub has drinks of its own');
    const drinks = {}; for (const d in cfg.drinks) if (!cfg.drinks[d].own) drinks[d] = cfg.drinks[d];
    const own = rules > 5 ? cfg : { ...cfg, originals: { ...cfg.originals, ...cfg.originals.before } }; return { ...own, now, base: 1, drinks: Object.assign(drinks, LAB.rows(own, bar.lab)) };
  }
  return cfg;
}
/* THE DARTBOARD (WHY.md) */
const FREE = 9001;
function giveBoard(b, cfg) {
  const L = b.layout; if (L.items.concat(L.away || []).some(o => o.id === 'dart')) return;
  const map = buildMap(L); let at = null;
  for (const w of map.wallSlots) { if (canHang(map, L, cfg, 'dart', w.wall, w.at)) continue; if (!at) at = w; if (funSpots(map, { ...L, items: L.items.concat({ id: 'dart', wall: w.wall, at: w.at }) }, cfg, {}, []).some(q => q.id === 'dart')) { at = w; break; } }
  if (at) L.items = L.items.concat({ uid: FREE, id: 'dart', wall: at.wall, at: at.at, free: 1 });
}
/* THE CAST (WHY.md) */
export function castOf(cfg, seed, n, have) {
  const C = cfg.cast, g = { rng: mixSeed((seed | 0) + 49979687, 25) }, ids = Object.keys(C.list), deck = [];
  while (ids.length) deck.push(ids.splice(Math.floor(rngNext(g) * ids.length), 1)[0]);
  const out = (Array.isArray(have) ? have : []).filter((id, i, a) => C.list[id] && a.indexOf(id) === i);
  if (!out.length) out.push(...deck.filter(id => !C.list[id].needs).slice(0, C.anyone));
  for (const id of deck) if (out.length < n && !out.includes(id)) out.push(id);
  return out;
}
/* what a pub on the new rules has. (WHY.md) */
function settle(b, cfg) {
  if (!b.lived) { giveBoard(b, cfg); b.lived = 1; }
  b.cast = castOf(cfg, b.seed, Math.min(Object.keys(cfg.cast.list).length, cfg.cast.first + cfg.cast.perChapter * (Math.max(1, b.chap.n) - 1)), b.cast);
  const jobs = {}; for (const r in b.jobs || {}) if (cfg.hires[r] && (cfg.hires[r].jobs || []).includes(b.jobs[r])) jobs[r] = b.jobs[r]; b.jobs = jobs;
  /* RULES 9, once (WHY.md) */
  if (b.rules > 8 && !b.nine) { const had = b.built || {}; b.nine = 1; if (had.mixers || had.cocktails) b.all = 1; if (had.mixers) b.layout = { ...b.layout, menu: { mix0: 'rumcoke', mix1: 'vodsoda', ...(b.layout.menu || {}) } }; }
  if (!(Number.isInteger(b.pours) && b.pours > 0)) delete b.pours; else b.pours = Math.min(b.pours, cfg.originals.pours || 10);   // perfect pours saved for the next session
  if (b.rules > 8 && cfg.careers) b.career = careersOf(cfg, b); else delete b.career;
  b.door = Array.isArray(b.door) ? [0, 1, 2, 3, 4, 5, 6].filter(d => b.door.includes(d)) : cfg.doorman.days.slice();
  return b;
}
/* the job a hire is on: the one you gave them, else their own */
export const jobFor = (cfg, jobs, role) => (jobs && jobs[role]) || ((cfg.hires[role] && cfg.hires[role].jobs) || [])[0] || null;

/* ---------------------------------------------------------------- the bar */
export function newBar(cfg, seed = 1) {
  const b = { v: cfg.version, seed: seed | 0, night: 1, cash: cfg.economy.startCash, rep: cfg.stars.repStart, built: {}, best: 0, nights: [],
    layout: defaultLayout(), stats: { safe: 0, perfect: 0, clean: 0, rep: cfg.stars.repStart, bestTake: 0, nights: 0 }, feats: [], hires: {}, crew: {}, applicants: null, glassBuy: {}, promo: { happy: 0 }, prices: {}, pushover: 0, booked: {},
    chap: { n: 1, nights: 0, cheers: 0, season: 0 }, cheers: 0, flags: {}, seen: {}, later: [], tmr: null,
    rentAdj: 0, rival: { pull: cfg.rival.pull, rep: cfg.rival.rep }, regs: {}, coasters: [], gift: { n: 0, happy: 0 } };
  b.layout.board = tidyBoard(cfg); if (cfg.rules > 1) { b.rules = cfg.rules; settle(b, cfg); }
  return b;
}
/* an older bar always loads (WHY.md) */
export function upgradeBar(bar, cfg) {
  const b = { ...bar };
  /* a bar saved when the pub came with six stools keeps its six */
  const sixStools = !b.layout || b.layout.stool5 === undefined;
  if (!b.layout) b.layout = defaultLayout();
  const d = defaultLayout();
  b.layout = { ...d, ...b.layout, styles: { ...d.styles, ...(b.layout.styles || {}) } };
  if (sixStools) { b.layout.stool5 = 1; b.layout.stool6 = 1; }
  if (!Array.isArray(b.layout.items)) b.layout.items = d.items;
  if (!Array.isArray(b.layout.owned)) b.layout.owned = [];
  /* what is put away: yours still, and free to bring back (`stow`) */
  if (!Array.isArray(b.layout.away)) b.layout.away = [];
  if (!b.layout.lv || typeof b.layout.lv !== 'object' || Array.isArray(b.layout.lv)) b.layout.lv = {};
  b.layout.me = { ...d.me, ...(b.layout.me && typeof b.layout.me === 'object' ? b.layout.me : {}) };
  /* the checker floor used to come with the bar. (WHY.md) */
  if (b.layout.styles.floor === 'checker' && !b.layout.owned.includes('floor:checker')) { b.layout.styles = { ...b.layout.styles, floor: 'oldwood' }; b.layout.owned = b.layout.owned.concat(['floor:checker']); }
  b.stats = { safe: 0, perfect: 0, clean: 0, rep: b.rep || cfg.stars.repStart, bestTake: b.best || 0, nights: (b.night || 1) - 1, ...(b.stats || {}) };
  if (!Array.isArray(b.feats)) b.feats = [];
  if (!b.hires || typeof b.hires !== 'object') b.hires = {};
  /* recruiting arrived later: a hire from before it is an average one */
  if (!b.crew || typeof b.crew !== 'object') b.crew = {};
  if (b.applicants === undefined) b.applicants = null;
  /* (WHY.md) */
  if (b.adOut === undefined) b.adOut = null;
  /* (WHY.md) */
  b.act = tidyAct(cfg, b.act); if (!b.actOut || !Array.isArray(b.actOut.list)) b.actOut = null; if (!b.actList || !Array.isArray(b.actList.list)) b.actList = null;
  if (!b.glassBuy || typeof b.glassBuy !== 'object') b.glassBuy = {};
  if (!b.promo || typeof b.promo !== 'object') b.promo = { happy: 0 };
  /* the drinks it made up, and the lines they are on. A pub that never made one has neither */
  if (!b.lab || typeof b.lab !== 'object' || Array.isArray(b.lab)) delete b.lab; else if (LAB) b.lab = LAB.tidy(b.lab);
  if (!b.layout.house || typeof b.layout.house !== 'object' || Array.isArray(b.layout.house)) delete b.layout.house;
  /* (WHY.md) */
  { const pr = {}; if (b.prices && typeof b.prices === 'object') for (const g in cfg.prices.groups) if (cfg.prices.levels[b.prices[g]] && b.prices[g] !== 'fair') pr[g] = b.prices[g]; b.prices = pr; b.layout.board = tidyBoard(LAB && b.lab ? cfgFor(cfg, cfg.rules, b) : cfg, b.layout.board, pr); }
  if (typeof b.pushover !== 'number') b.pushover = 0;
  if (!b.booked || typeof b.booked !== 'object') b.booked = {};
  /* (WHY.md) */
  if (!b.chap || typeof b.chap !== 'object') b.chap = { n: chapterByBuilt(cfg, b.built || {}), nights: 0, cheers: 0, season: 0 };
  if (typeof b.cheers !== 'number') b.cheers = 0;
  if (!b.flags || typeof b.flags !== 'object') b.flags = {};
  if (!b.seen || typeof b.seen !== 'object') b.seen = {};
  if (!Array.isArray(b.later)) b.later = [];
  if (b.tmr === undefined) b.tmr = null;
  if (typeof b.rentAdj !== 'number') b.rentAdj = 0;
  if (!b.rival || typeof b.rival !== 'object') b.rival = { pull: cfg.rival.pull, rep: cfg.rival.rep };
  /* the regulars' points and the coasters. (WHY.md) */
  { const rg = {}, top = cfg.regulars.hearts[cfg.regulars.hearts.length - 1]; if (b.regs && typeof b.regs === 'object') for (const id in cfg.regulars.list) { const n = b.regs[id]; if (Number.isInteger(n) && n > 0) rg[id] = Math.min(top, n); } b.regs = rg; }
  { const known = coasterList(cfg).map(c => c.id), have = Array.isArray(b.coasters) ? b.coasters : []; b.coasters = known.filter(id => have.includes(id)); }
  /* (WHY.md) */
  { const g = b.gift && typeof b.gift === 'object' ? b.gift : {}, int = (v, top) => (Number.isInteger(v) && v > 0 ? Math.min(top, v) : 0); b.gift = { n: int(g.n, 1000000), happy: int(g.happy, cfg.gift.keep) }; }
  /* the rules its night is on. (WHY.md) */
  if (cfg.rules > 1) {
    if (!Number.isInteger(b.rules) || b.rules < 1 || b.rules > cfg.rules) b.rules = cfg.rules;
    if (b.rules > 1) settle(b, cfg); else if (b.layout.items.some(o => o.free)) { b.layout.items = b.layout.items.filter(o => !o.free); b.lived = 0; }
    if (b.rules > 2) b.prices = {};   // they are on the menu now, drink by drink
  }
  return b;
}
/* the regulars. (WHY.md) */
/* how many hearts so many points are */
export function heartsOf(cfg, pts) { let h = 0; for (const n of cfg.regulars.hearts) if ((pts || 0) >= n) h++; return h; }
/* the points still to go to the next heart, 0 when they have them all */
export function toNextHeart(cfg, pts) { const n = cfg.regulars.hearts.find(x => x > (pts || 0)); return n ? n - (pts || 0) : 0; }
/* (WHY.md) */
/* (WHY.md) */
export function giftOf(cfg, chapter, n, have) {
  const G = cfg.gift, day = (n - 1) % G.days + 1, last = day === G.days;
  const cash = G.cash[Math.max(0, Math.min(G.cash.length, chapter | 0) - 1)], item = last ? G.pieces.find(p => !(have || []).includes(p)) || null : null;
  return { n, day, cash: last && !item ? cash * G.fullMul : cash, happy: last ? 1 : 0, item };
}
/* a piece from the gift: [part, id], or null when it is not one */
export function giftPiece(cfg, key) {
  const [part, id] = String(key || '').split(':'), w = cfg.wardrobe.order.includes(part) && cfg.wardrobe[part][id];
  return w && w.gift ? [part, id] : null;
}
export const visitMax = (cfg) => cfg.regulars.points.served + cfg.regulars.points.perfect + cfg.regulars.points.care;
/* WHO COMES ON A NIGHT (WHY.md) */
export function dueOn(cfg, night, regs) {
  const R = cfg.regulars, day = dayOf(night), out = Object.keys(R.list).filter(id => R.list[id].days.includes(day)).map(id => ({ id, friend: false }));
  let left = R.friends;
  for (let k = 0; k < out.length && left > 0; k++) { const d = out[(k + night) % out.length]; if (heartsOf(cfg, regs && regs[d.id]) >= R.friendAt) { d.friend = true; left--; } }
  return out;
}
/* what a regular calls the usual tonight. (WHY.md) */
export function usualOf(ctx, id) {
  const r = ctx.cfg.regulars.list[id]; if (!r) return null;
  const fams = drinkFamilies(ctx);
  for (const d of r.usual) if (fams.some(f => f.drinks.includes(d))) return d;
  for (const d of r.usual) { const f = fams.find(f => f.fam === ctx.cfg.menu.family[ctx.cfg.drinks[d].line]); if (f) return f.drinks[0]; }
  return null;
}
/* (WHY.md) */
export const usualUp = (p) => !!p && !!p.who && p.knows && p.state === 'want' && !!p.taken && p.want === p.usual;
/* A VISIT IS OVER (WHY.md) */
function befriend(S, ctx, p) {
  if (!p.who || p.hearted) return;
  p.hearted = true;
  if (p.gaveUp || p.thrown || !p.drinks) return;
  const R = ctx.cfg.regulars, G = R.points, was = S.regs[p.who] || 0, top = R.hearts[R.hearts.length - 1];
  const n = G.served + (p.perf ? G.perfect : 0) + (!p.over && !p.rude && !p.brawled && !p.troubled ? G.care : 0);
  const now = Math.min(top, was + n), h0 = heartsOf(ctx.cfg, was), h1 = heartsOf(ctx.cfg, now);
  S.regs[p.who] = now;
  S.met.push({ id: p.who, was, now });
  fx(S, 'heart', p.x, p.y, p.name, { id: p.id, who: p.who, up: h1 > h0 ? h1 : 0 });
  if (h0 < R.friendAt && h1 >= R.friendAt) coaster(S, ctx, 'r:' + p.who);
}
/* ---------------------------------------------------------------- the coasters */
/* (WHY.md) */
export function coasterList(cfg) {
  const out = [];
  for (const line of Object.values(cfg.menu.lines).filter((l, i, a) => a.indexOf(l) === i)) for (const d in cfg.drinks) if (cfg.drinks[d].line === line && !cfg.drinks[d].own) out.push({ id: 'd:' + d, kind: 'drink', of: d, rare: !!(cfg.drinks[d].unlock && cfg.drinks[d].unlock.flag) });
  for (const r in cfg.regulars.list) out.push({ id: 'r:' + r, kind: 'regular', of: r, rare: false });
  for (const n of cfg.bigOrder) out.push({ id: 'n:' + n, kind: 'night', of: n, rare: false });
  return out;
}
/* (WHY.md) */
export function coastersFor(cfg, have, flags) { return coasterList(cfg).filter(c => !c.rare || (have || []).includes(c.id) || !!(flags || {})[cfg.drinks[c.of].unlock.flag]); }
function coaster(S, ctx, id) {
  if (S.coasters.includes(id)) return;
  S.coasters.push(id); S.newCoasters.push(id);
  fx(S, 'coaster', S.player.x, S.player.y, id);
}
export function makeCtx(barIn, cfgIn, mapIgnored) {
  const bar = cfgIn.rules > 1 && (!barIn.rules || barIn.rules > 8 && !barIn.nine || !barIn.layout || barIn.rules === 1 && barIn.layout.items.some(o => o.free)) ? upgradeBar(barIn, cfgIn) : barIn, cfg = cfgFor(cfgIn, bar.rules, bar);
  const layout = bar.layout || defaultLayout();
  const map = layHouse(buildMap(layout), cfg, layout);
  const ctx = { cfg, map, dt: 1 / cfg.tickHz, built: { ...bar.built }, layout, vibe: vibeOf(layout, cfg), rules: bar.rules || 1 };
  ctx.seats = seatsOf(map, layout, cfg.items);
  /* (WHY.md) */
  if (ctx.rules > 1) { ctx.places = placesOf(map, cfg, ctx.built); ctx.fun = funSpots(map, layout, cfg, ctx.built, ctx.seats); ctx.way = createWays(map, layout, cfg); }
  return ctx;
}
export function upgradeList(cfg) {
  return Object.keys(cfg.economy.upgrades).sort((a, b) => cfg.economy.upgrades[a].order - cfg.economy.upgrades[b].order);
}
export function stationOpen(ctx, id) { const s = ctx.map.stations[id]; return !!s && (!s.needs || !!ctx.built[s.needs]); }
export function drinksOnTap(ctx) {
  return ['tap0', 'tap1', 'tap2'].filter(id => stationOpen(ctx, id)).map(id => ctx.map.stations[id].drink);
}
/* THE GOAL FOLLOWS YOUR STAFF (WHY.md) */
export function handsOf(cfg, hires) { let n = 1; for (const k in hires || {}) if (hires[k] && cfg.hires[k] && (cfg.hires[k].works === 'tables' || cfg.hires[k].works === 'stools')) n++; return n; }
export function goalOfNight(cfg, night, seats, hands) {
  const g = cfg.economy.goal, served = Math.min(seats || 6, (hands || 1) * g.perHand);
  const cap = Math.round(g.max * Math.min(g.seatCap, Math.max(g.seatFloor, served / 6)));
  return Math.min(cap, g.base + g.perNight * (night - 1));
}
/* THE FIRST NIGHTS (WHY.md) */
export function earlyOf(cfg, night) { return (cfg.early || [])[night - 1] || { crowd: 1, len: 1, goal: 1 }; }
/* THE WEATHER TONIGHT (WHY.md) */
export function weatherOf(cfg, night, seed) {
  const n = Math.max(1, night | 0), si = Math.floor((n - 1) / cfg.season.nights) % 4;
  if (n === 1 || !cfg.weather) return 'clear';
  let h = (Math.imul(n, 0x9e3779b1) + Math.imul(seed | 0, 0x85ebca6b) + 0x1b873593) | 0;
  h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16;
  return (h >>> 0) / 4294967296 < cfg.weather.wet[si] ? (si === 3 ? 'snow' : 'rain') : 'clear';
}
/* ---------------------------------------------------------------- the week */
export const dayOf = (night) => (night - 1) % 7;
export function dayName(cfg, night) { return cfg.week.days[dayOf(night)]; }
/* VIBE: what the room reads as. (WHY.md) */
/* THE MENU (WHY.md) */
export function menuOf(cfg, layout) { return { ...cfg.menu.start, ...(layout.menu || {}), ...houseOf(cfg, layout) }; }
export function lineOpen(cfg, built, id) { const n = cfg.menu.needs[id]; return !n || !!built[n]; }
/* (WHY.md) */
/* RECIPES (config `recipe`). (WHY.md) */
export function recipeOf(cfg, D) {
  if (!D || !D.recipe) return null;
  let R = 0; for (const s of D.recipe) R += s[1];
  const full = cfg.recipe.line * cfg.pour.full; let c = 0;
  return D.recipe.map(([ing, n]) => { c += n; return { ing, n, r: n / R, to: full * c / R }; });
}
/* (WHY.md) */
export function recipeScore(cfg, D, parts) {
  const rec = recipeOf(cfg, D); let A = 0;
  for (const a of parts) A += a[1];
  if (!rec || A <= 0) return { score: 0, ratio: 0, fill: 0 };
  let off = 0;
  for (const r of rec) off += Math.abs(partOf(parts, r.ing) / A - r.r);
  for (const a of parts) if (!rec.some(r => r.ing === a[0])) off += a[1] / A;
  const T = rec[rec.length - 1].to, ratio = Math.max(0, 1 - off), fill = Math.max(0, 1 - Math.abs(A - T) / T);
  return { score: ratio * fill, ratio, fill };
}
/* how much of one ingredient is in the glass so far */
export const partOf = (parts, ing) => { let n = 0; for (const a of parts) if (a[0] === ing) n += a[1]; return n; };
/* (WHY.md) */
export function nextIng(cfg, D, parts) { const rec = recipeOf(cfg, D); if (!rec) return null; const r = rec.find(r => partOf(parts, r.ing) <= 0); return r ? r.ing : null; }
/* (WHY.md) */
export function pourRate(cfg, D, ing) { return D.recipe ? cfg.ingredients[ing].rate : 1 / D.fillS; }
/* (WHY.md) */
export function ingTarget(cfg, D, parts, ing, lvl) {
  const rec = recipeOf(cfg, D), r = rec && rec.find(r => r.ing === ing); if (!r) return null;
  return lvl + Math.max(0, rec[rec.length - 1].to * r.r - partOf(parts, ing));
}
/* the level the current hold should stop at */
export function pourTarget(S, ctx) {
  const P = S.player, cfg = ctx.cfg; if (!P.at) return null;
  const D = cfg.drinks[ctx.map.stations[P.at].drink];
  if (!D.recipe) return (cfg.pour.good + cfg.pour.full) / 2;
  const ing = P.pouring ? P.ing : nextIng(cfg, D, P.parts);
  return ing ? ingTarget(cfg, D, P.parts, ing, P.pouring ? P.lvl0 : P.fill) : null;
}

/* THE STATIONS (WHY.md) */
export function groupOf(cfg, line) { for (const g in cfg.menu.groups) if (cfg.menu.groups[g].lines.includes(line)) return g; return null; }
export function groupLines(ctx, g) { return ctx.cfg.menu.groups[g].lines.filter(id => stationOpen(ctx, id)); }
/* (WHY.md) */
export function wellOf(ctx, g) {
  const out = [];
  for (const id of groupLines(ctx, g)) { const D = ctx.cfg.drinks[ctx.map.stations[id].drink]; for (const r of (D && D.recipe) || []) if (!out.includes(r[0])) out.push(r[0]); }
  return out;
}
/* THE TRAY (WHY.md) */
export function traySize(cfg, built) { let n = cfg.player.tray; for (const id in cfg.economy.upgrades) if (built && built[id]) n += cfg.economy.upgrades[id].tray || 0; return n; }

/* GLASSWARE (WHY.md) */
const STEM = { rocks: 'rocks', tall: 'tall', mug: 'mug', martini: 'stem', coupe: 'stem', wine: 'stem' };
export function glassFor(cfg, D) {
  if (!D) return null;
  switch (D.kind) {
    case 'beer': return 'pint'; case 'shot': return 'shot'; case 'mixed': return D.own && STEM[D.glass] || 'tall'; case 'wine': return 'stem'; case 'rocks': return 'rocks';
    case 'cocktail': return STEM[D.glass] || 'rocks';
  }
  return null;
}
function usedUp(S, D, d) { if (D.recipe) { for (const [ing] of D.recipe) S.used[ing] = (S.used[ing] || 0) + 1; } else if (D.kind !== 'water' && D.kind !== 'food') S.used[d] = (S.used[d] || 0) + 1; }
export function rackSize(cfg, built, g, buy) { return cfg.glasses.racks[g].n + (built && built.glassware ? cfg.glasses.more : 0) + (buy && buy[g] || 0) * cfg.glasses.buy.n; }
/* (WHY.md) */
export function glassSpace(cfg, layout) { let n = cfg.glasses.buy.space; for (const k in cfg.expand) if (layout && layout[k]) n += cfg.glasses.buy.perRoom; return n; }
/* THE HOUSE ACT (WHY.md) */
function tidyAct(cfg, a) {
  if (!a || typeof a !== 'object' || !cfg.acts.who[a.id] || !a.st) return null;
  const st = {}; for (const k of cfg.acts.job.stats) st[k] = clamp(Number.isInteger(a.st[k]) ? a.st[k] : cfg.recruit.mid, 1, 10);
  return { id: a.id, st, wage: typeof a.wage === 'number' && a.wage >= 0 ? a.wage : actWage(cfg, st, cfg.acts.who[a.id].kind), days: [0, 1, 2, 3, 4, 5, 6].filter(d => Array.isArray(a.days) && a.days.includes(d)), n: Math.max(0, a.n | 0), photo: a.photo ? 1 : 0 };
}
/* a framed photo of this act: on the wall, or put away */
export const hasPhoto = (L, id) => L.items.concat(L.away || []).some(o => o.id === 'frame' && o.fin === id);
/* (WHY.md) */
export function actPlace(cfg, layout, kind) {
  const k = cfg.acts.kinds[kind]; if (!layout.items.some(o => o.id === k.place)) return false;
  return !k.seats || seatsOf(buildMap(layout), layout, cfg.items).length >= k.seats;
}
/* (WHY.md) */
export const actNeeds = (cfg, kind, info) => { const k = cfg.acts.kinds[kind]; return needsOf(cfg, { chapter: k.chapter, [k.place]: 1, seats: k.seats }, info); };
export const actStay = (cfg, st) => cfg.acts.stay[0] + (cfg.acts.stay[1] - cfg.acts.stay[0]) * (st.talent - 1) / 9;
/* `kind`: a bigger act moves more in tips, and asks for more */
const actSize = (cfg, kind, k) => kind && cfg.acts.kinds[kind][k] || 1;
export const actTip = (cfg, st, day, kind) => cfg.acts.tip * st.charm / 10 * (kind && cfg.acts.kinds[kind].room || cfg.acts.room)[day] * actSize(cfg, kind, 'tip');
export const actWage = (cfg, st, kind) => { const P = cfg.acts.job.pay; return round5((P.base + P.talent * st.talent + P.charm * st.charm) * actSize(cfg, kind, 'pay')); };
/* (WHY.md) */
export function actOff(cfg, act, layout, day, event) {
  if (!act) return 'none';
  if (!act.days.includes(day)) return 'day';
  if (event && cfg.events[event] && !cfg.events[event].big) return 'event';
  return actPlace(cfg, layout, cfg.acts.who[act.id].kind) ? null : 'place';
}
/* who performs tonight. (WHY.md) */
function castAct(S, cfg) {
  const EV = S.event && cfg.events[S.event], was = S.show;
  const as = (id, st) => ({ stay: actStay(cfg, st), tip: actTip(cfg, st, S.day, cfg.acts.who[id].kind), talent: st.talent });
  if (EV && EV.act && actPlace(cfg, S.layout, cfg.acts.who[EV.act].kind)) S.show = { id: EV.act, house: 0, ...as(EV.act, cfg.acts.booked[EV.act]) };
  else if (!actOff(cfg, S.act, S.layout, S.day, S.event)) S.show = { id: S.act.id, house: 1, wage: S.act.wage, ...as(S.act.id, S.act.st) };
  else S.show = null;
  S.wages += (S.show && S.show.wage || 0) - (was && was.wage || 0);
}
/* (WHY.md) */
export function actsFor(cfg, seed, ad, k, layout, not, chapter) {
  const A = cfg.recruit.ads[ad], J = cfg.acts.job, R = cfg.recruit, g = { rng: mixSeed((seed | 0) + 32452843, k) }, out = [];
  const pool = Object.keys(cfg.acts.who).filter(id => id !== not && (cfg.acts.kinds[cfg.acts.who[id].kind].chapter || 1) <= (chapter || 1) && actPlace(cfg, layout, cfg.acts.who[id].kind));
  while (out.length < A.n && pool.length) {
    const id = pool.splice(rngInt(g, 0, pool.length - 1), 1)[0], st = {}; let sum = 0;
    for (const s of J.stats) { st[s] = rngInt(g, A.lo, A.hi); sum += st[s]; }
    const avg = sum / J.stats.length;
    out.push({ id, st, fee: round5(J.cost * (R.fee[0] + R.fee[1] * avg)), wage: actWage(cfg, st, cfg.acts.who[id].kind) });
  }
  return out;
}
/* RECRUITING (WHY.md) */
export function crewStats(cfg, crew, role) { const c = crew && crew[role], out = {}; for (const k of cfg.hires[role].stats || []) out[k] = c && c.st && typeof c.st[k] === 'number' ? c.st[k] : cfg.recruit.mid; return out; }
export const lean = (cfg, st, k) => 1 + ((st && typeof st[k] === 'number' ? st[k] : cfg.recruit.mid) - cfg.recruit.mid) * cfg.recruit[k];
export function wageOf(cfg, crew, role) { const c = crew && crew[role]; return c && typeof c.wage === 'number' ? c.wage : cfg.hires[role].wage; }
const round5 = (v) => Math.round(v / 5) * 5;
/* CAREERS (rules 9, WHY.md). `career[role]` is { j: the job they are on, p: { job: points } } */
const lvlAt = (cfg, n) => cfg.careers.at.filter(k => (n || 0) >= k).length;
const topped = (cfg, C, j) => lvlAt(cfg, C.p[j]) >= cfg.careers.at.length;
/* the jobs somebody can be on: any of the five to learn, and what their topped ones opened */
export const jobsFor = (cfg, C) => Object.keys(cfg.careers.jobs).filter(j => !cfg.careers.jobs[j].from || cfg.careers.jobs[j].from.every(f => topped(cfg, C, f)));
/* who starts where (WHY.md) */
function startCareer(cfg, crew, role, trained) { const st = crewStats(cfg, crew, role), v = Object.values(st), avg = v.reduce((a, b) => a + b, 0) / v.length, n = 1 + cfg.careers.start.filter(k => avg >= k).length + (trained ? 1 : 0), j = jobOf(cfg, role); return { j, p: { [j]: cfg.careers.at[n - 1] } }; }
function careersOf(cfg, b) {
  const out = {}, J = cfg.careers.jobs; for (const role in b.hires || {}) if (cfg.hires[role] && b.hires[role]) {
    const was = b.career && b.career[role], c = startCareer(cfg, b.crew, role, b.hires[role] > 1); out[role] = c; if (!was || typeof was !== 'object' || !was.p) continue;
    const p = {}; for (const again of [0, 1, 2]) for (const j in J) if (!(j in p) && Number.isInteger(was.p[j]) && was.p[j] >= 0 && jobsFor(cfg, { p }).includes(j)) p[j] = Math.min(was.p[j], cfg.careers.at[cfg.careers.at.length - 1]);
    if (Object.keys(p).length) out[role] = { j: was.j in p ? was.j : Object.keys(p)[0], p };
    /* what training gave them: `t` points on a skill, `n` how many they have had, `s` the night number of the last */
    const M = cfg.training; if (!M || !(Number.isInteger(was.n) && was.n > 0)) continue; const t = {};
    for (const k of cfg.hires[role].stats || []) if (was.t && Number.isInteger(was.t[k]) && was.t[k] > 0) t[k] = Math.min(M.most, was.t[k]); Object.assign(out[role], { t, n: was.n, s: Number.isInteger(was.s) ? was.s : 0 });
  }
  return out;
}
/* everything there is to say about one of them (WHY.md) */
export function careerOf(S, cfg, role) {
  const C = S.career && S.career[role]; if (!C || !cfg.careers) return null;
  const base = startCareer(cfg, S.crew, role, (S.hires && S.hires[role]) > 1), K = cfg.careers, D = K.jobs[C.j], have = C.p[C.j] || 0, level = lvlAt(cfg, have); let stat = D.stat || 0; for (const j in C.p) stat += Math.max(0, lvlAt(cfg, C.p[j]) - lvlAt(cfg, base.p[j] || 0)) * K.stat * (j === C.j ? 1 : 0.5);
  return { job: C.j, name: D.name, level, have, need: level < K.at.length ? K.at[level] : null, can: jobsFor(cfg, C).filter(j => j !== C.j), known: Object.keys(C.p).map(j => ({ job: j, level: lvlAt(cfg, C.p[j]) })), stat: Math.min(K.most, stat), raise: C.j === base.j || D.from ? Math.max(0, level - lvlAt(cfg, base.p[C.j])) * K.raise + (D.raise || 0) : 0, spark: (D.spark || 1) * (1 + (cfg.originals.burst ? cfg.originals.burst.level : 0) * (level - 1)), tips: D.tips || 1, both: D.both || 0 };
}
/* somebody's stats and wage tonight, with what their job adds. (WHY.md) */
export function statsOf(S, cfg, role) { const st = crewStats(cfg, S.crew, role), c = careerOf(S, cfg, role), t = c && S.career[role].t || {}; if (c) for (const k in st) st[k] = Math.max(st[k], Math.min(10, st[k] + c.stat + (t[k] || 0))); return st; }
export function payOf(S, cfg, role) { const c = careerOf(S, cfg, role), w = wageOf(cfg, S.crew, role); return c ? Math.round(w * (1 + c.raise)) : w; }
/* TRAINING (rules 9, WHY.md). What is open to somebody, what it costs them, and why not */
const trainRoom = (S, cfg, role, k) => Math.max(0, Math.min(cfg.training.most - ((S.career[role].t || {})[k] || 0), 10 - Math.round(statsOf(S, cfg, role)[k])));
const trainSkills = (cfg, role, A) => (A.for && !A.for.includes(jobOf(cfg, role)) ? [] : A.skills.filter(k => (cfg.hires[role].stats || []).includes(k)));
/* what is still missing for it: [how far off, the line to show], or null when it is open */
function trainNeed(S, cfg, A) {
  const N = A.needs || {}, left = N.classics ? N.classics - ((S.lab && S.lab.cl) || []).length : 0;
  if (N.chapter > S.chapter) return [N.chapter - S.chapter, 'Opens in Chapter ' + N.chapter + '.'];
  if (left > 0) return [left, 'Find ' + left + ' more ' + (left === 1 ? 'classic.' : 'classics.')];
  if (N.built && !S.built[N.built]) return [1, 'Needs the ' + cfg.economy.upgrades[N.built].name.toLowerCase() + '.'];
  if (N.item && !S.layout.items.some(o => o.id === N.item)) return [1, 'Needs a ' + cfg.items[N.item].name.toLowerCase() + '.'];
  return N.hire && !S.hires[N.hire] ? [1, 'Needs a ' + cfg.hires[N.hire].name.toLowerCase() + '.'] : null;
}
const trainPrice = (S, cfg, role, A) => round5(A.cost * (1 + cfg.training.level * (careerOf(S, cfg, role).level - 1)) * (1 + cfg.training.each * (S.career[role].n | 0)));
export function trainNot(S, cfg, role, act) {
  const M = cfg.training; if (!M || !(S.rules > 8) || !S.career || !shopNow(S)) return 'shut'; if (!S.career[role]) return 'none'; if (S.career[role].n && S.career[role].s === S.no) return 'done'; if (act == null) return '';
  const A = Object.prototype.hasOwnProperty.call(M.acts, act) ? M.acts[act] : null, ks = A ? trainSkills(cfg, role, A) : []; if (!ks.length) return 'job';
  return trainNeed(S, cfg, A) ? 'locked' : !ks.some(k => trainRoom(S, cfg, role, k)) ? 'top' : cashNow(S) < trainPrice(S, cfg, role, A) ? 'cash' : '';
}
export function trainList(S, cfg, role) {
  const M = cfg.training, out = []; if (!M || !S.career || !S.career[role]) return out; const top = careerOf(S, cfg, role).need == null;
  for (const id in M.acts) { const A = M.acts[id], skills = trainSkills(cfg, role, A), n = trainNeed(S, cfg, A); if (skills.length) out.push([n ? n[0] : 0, { id, name: A.name, blurb: A.blurb, price: trainPrice(S, cfg, role, A), skills, gain: A.gain.slice(), points: top ? 0 : M.points, open: n ? 0 : 1, ...(n ? { need: n[1] } : {}), not: trainNot(S, cfg, role, id) }]); }
  return out.sort((a, b) => a[0] - b[0]).map(o => o[1]);
}
/* they do it: luck on dice of its own, the same however often the page is loaded */
function train(S, cfg, role, act) {
  if (act == null || trainNot(S, cfg, role, act)) return false;
  const M = cfg.training, A = M.acts[act], C = S.career[role], g = { rng: mixSeed(S.seed, 40009 + Object.keys(cfg.hires).indexOf(role) * 64 + Object.keys(M.acts).indexOf(act)) }, paid = trainPrice(S, cfg, role, A), was = careerOf(S, cfg, role), open = jobsFor(cfg, C), from = statsOf(S, cfg, role), big = rngNext(g) < M.big, up = {}, [lo, hi, best] = A.gain, only = (st) => Object.fromEntries(Object.keys(up).map(k => [k, st[k]]));
  for (const k of trainSkills(cfg, role, A)) { const n = Math.min(big ? best : lo + Math.floor(rngNext(g) * (hi - lo + 1)), trainRoom(S, cfg, role, k)); if (n) up[k] = n; }
  C.t = { ...(C.t || {}) }; for (const k in up) C.t[k] = (C.t[k] || 0) + up[k]; const points = was.need == null ? 0 : M.points;
  C.n = (C.n | 0) + 1; C.s = S.no; C.p[C.j] = Math.min(cfg.careers.at[cfg.careers.at.length - 1], (C.p[C.j] || 0) + points);
  const to = statsOf(S, cfg, role), level = careerOf(S, cfg, role).level, opens = jobsFor(cfg, C).filter(j => !open.includes(j)); S.spent += paid; S.bought.push('train:' + role + ':' + act);
  S.tr = { role, act, up, ...(big ? { big: 1 } : {}), from: only(from), to: only(to), points, ...(level > was.level ? { level } : {}), ...(opens.length ? { opens } : {}), paid };
  fx(S, 'trained', 4, 4, S.crew[role] ? S.crew[role].name : cfg.hires[role].name, { role, act, up, ...(big ? { big: 1 } : {}) }); return true;
}
/* the applicants an ad brings. (WHY.md) */
export function applicantsFor(cfg, seed, role, ad, k) {
  const A = cfg.recruit.ads[ad], H = cfg.hires[role], R = cfg.recruit, g = { rng: mixSeed((seed | 0) + 15485863, k) }, out = [], used = [];
  for (let i = 0; i < A.n; i++) {
    let name = NAMES[rngInt(g, 0, NAMES.length - 1)];
    for (let t = 0; t < 6 && used.includes(name); t++) name = NAMES[rngInt(g, 0, NAMES.length - 1)];
    used.push(name);
    const st = {}; let sum = 0;
    for (const s of H.stats) { st[s] = rngInt(g, A.lo, A.hi); sum += st[s]; }
    const avg = sum / H.stats.length;
    out.push({ name, look: rngInt(g, 0, 1 << 20), st, fee: round5(H.cost * (R.fee[0] + R.fee[1] * avg)), wage: round5(H.wage * (R.wage[0] + R.wage[1] * avg)) });
  }
  return out;
}
export function onMenu(cfg, built, layout) { const m = menuOf(cfg, layout), out = []; for (const id in m) if (lineOpen(cfg, built, id)) out.push(m[id]); return out; }
export function vibeProfile(cfg, built, layout) {
  const pts = {}; for (const t in cfg.vibes.names) pts[t] = cfg.vibes.start[t] || 0;
  const add = (tags, k = 1) => { if (tags) for (const t in tags) pts[t] += tags[t] * k; };
  /* (WHY.md) */
  for (const d of onMenu(cfg, built, layout)) add(cfg.drinks[d] && cfg.drinks[d].tags, cfg.vibes.menuWeight);
  for (const k in layout.styles) { const st = cfg.styles[k] && cfg.styles[k][layout.styles[k]]; if (st) add(st.tags); }
  for (const it of layout.items) { const d = cfg.items[it.id]; if (d) add(d.tags); }
  for (const id in built) { const u = cfg.economy.upgrades[id]; if (u) add(u.tags); }
  let total = 0, top = null; for (const t in pts) { total += pts[t]; if (!top || pts[t] > pts[top]) top = t; }
  const share = {}; for (const t in pts) share[t] = total ? pts[t] / total : 0;
  return { pts, share, top, total };
}
/* what an unlock asks of the bar right now. (WHY.md) */
export function unlockInfo(cfg, night, built, hires, layout, chapter, chap, flags) {
  const map = buildMap(layout), seats = seatsOf(map, layout, cfg.items), per = {};
  for (const st of seats) if (st.table) per[st.table] = (per[st.table] || 0) + 1;
  const count = (id) => layout.items.filter(o => o.id === id).length;
  return { nights: night, built, chapter: chapter || chapterByBuilt(cfg, built), cheers: chap ? chap.cheers : 0, nightsIn: chap ? chap.nights : 0, flags: flags || {}, hires: Object.keys(hires || {}).length,
    tvs: (built.tv ? 1 : 0) + count('tvwall'), seats: seats.length, tables: Object.keys(per).length, table: Math.max(0, ...Object.values(per)),
    stage: count('stage'), piano: count('piano'), taps: 2 + (built.tap3 ? 1 : 0), stools: map.stools.length, vibe: vibeProfile(cfg, built, layout).share };
}
/* (WHY.md) */
export function needsOf(cfg, u, info) {
  const out = [], have = (label, ok) => out.push({ label, ok });
  if (!u) return out;
  if (u.chapter) have('Chapter ' + u.chapter, info.chapter >= u.chapter);
  if (u.nights) have(u.nights + ' nights in', info.nights >= u.nights);
  const low = (n) => /^[A-Z]{2,}$/.test(n) ? n : n.toLowerCase();
  if (u.built) have('The ' + low(cfg.economy.upgrades[u.built].name), !!info.built[u.built]);
  if (u.builds) for (const id of u.builds) have('The ' + low(cfg.economy.upgrades[id].name), !!info.built[id]);
  if (u.tvs) have(u.tvs + ' TVs (you have ' + info.tvs + ')', info.tvs >= u.tvs);
  if (u.seats) have(u.seats + ' seats (you have ' + info.seats + ')', info.seats >= u.seats);
  if (u.tables) have(u.tables + ' tables (you have ' + info.tables + ')', info.tables >= u.tables);
  if (u.table) have('A table for ' + u.table, info.table >= u.table);
  if (u.stools) have(u.stools + ' stools (you have ' + info.stools + ')', info.stools >= u.stools);
  if (u.stage) have('A stage', info.stage >= u.stage);
  if (u.piano) have('A piano', info.piano >= u.piano);
  if (u.taps) have(u.taps + ' taps (you have ' + info.taps + ')', info.taps >= u.taps);
  if (u.hires) have(u.hires + ' on staff (you have ' + info.hires + ')', info.hires >= u.hires);
  if (u.flag) have(cfg.menu.flags[u.flag] || u.flag, !!info.flags[u.flag]);
  if (u.nightsIn) have(u.nightsIn + ' nights this chapter (you have ' + info.nightsIn + ')', info.nightsIn >= u.nightsIn);
  if (u.cheers) have(u.cheers + ' cheers this chapter (you have ' + info.cheers + ')', info.cheers >= u.cheers);
  if (u.vibe) for (const t in u.vibe) have(cfg.vibes.names[t] + ' vibe ' + Math.round(u.vibe[t] * 100) + '% (you have ' + Math.round(info.vibe[t] * 100) + '%)', info.vibe[t] >= u.vibe[t]);
  return out;
}
/* why something is not open yet, in a few words, or null when it is */
export function unlockMiss(cfg, ev, info) {
  const miss = needsOf(cfg, ev.unlock, info).find(n => !n.ok);
  return miss ? 'Needs ' + miss.label.charAt(0).toLowerCase() + miss.label.slice(1) + '.' : null;
}
/* (WHY.md) */
export function bigNightOn(cfg, info, night) {
  if (info.chapter < 2) return null;
  const id = cfg.bigOrder[Math.floor((night - 1) / 7) % cfg.bigOrder.length], ev = cfg.events[id];
  return dayOf(night) === ev.day && !unlockMiss(cfg, ev, info) ? id : null;
}
/* (WHY.md) */
export function eventsFor(cfg, info, night, chapter) {
  const big = bigNightOn(cfg, info, night);
  return Object.keys(cfg.events).filter(id => !cfg.events[id].big).map(id => {
    const ev = cfg.events[id], miss = unlockMiss(cfg, ev, ev.act && chapter > info.chapter ? { ...info, chapter } : info);
    const why = miss || (!ev.days.includes(dayOf(night)) ? 'Only on ' + ev.days.map(d => cfg.week.days[d]).join(', ') + '.' : big ? 'Tomorrow is ' + cfg.events[big].name + '.' : null);
    return { id, ok: !why, why };
  });
}

/* The chapter the bar is in: the highest whose needs are all built. */
/* (WHY.md) */
export function tri(x) { const f = x - Math.floor(x); return f < 0.5 ? f * 2 : 2 - f * 2; }
export function fightMarker(S, cfg) { return S.fight ? tri((S.tick - S.fight.t0) / (cfg.trouble.fight.periodS * cfg.tickHz)) : 0; }
/* a drink or two in you makes you better company */
function hosp(S, cfg) { const st = stageOf(cfg, S.me.buzz); return st === 'chatty' || st === 'loud'; }
/* (WHY.md) */
export function chapterByBuilt(cfg, built) {
  let n = 1;
  for (const c of cfg.chapters) if (c.unlock && c.unlock.builds && c.unlock.builds.every(id => built[id])) n = Math.max(n, c.n);
  return n;
}
export function chapterName(cfg, n) { const c = cfg.chapters.find(x => x.n === n); return c ? c.name : ''; }
/* THE STORY'S CLOCK (WHY.md) */
export const levelOf = (chap) => chap.n + (chap.season || 0);
export const lastChapter = (cfg) => cfg.chapters[cfg.chapters.length - 1].n;
/* (WHY.md) */
export function nextChapter(cfg, chap) {
  const last = lastChapter(cfg);
  if (chap.n < last) { const c = cfg.chapters.find(x => x.n === chap.n + 1); return { n: c.n, name: c.name, season: 0, unlock: { ...(c.unlock || {}), cheers: c.cheers, nightsIn: c.nights } }; }
  const k = (chap.season || 0) + 1, Z = cfg.season;
  return { n: last, name: 'Season ' + (k + 1), season: k, unlock: { cheers: Z.cheers + Z.step * (k - 1), nightsIn: Z.nights } };
}
/* RENT (WHY.md) */
export function rentOf(cfg, bar) { return cfg.rent.base + cfg.rent.perChapter * (bar.chap.n - 1) + (bar.rentAdj || 0); }
export const rentNight = (cfg, night) => dayOf(night) === cfg.rent.day;
export function chapterLabel(cfg, chap) { return chap.season ? 'Season ' + (chap.season + 1) : 'Chapter ' + chap.n + ': ' + chapterName(cfg, chap.n); }
/* THE ASKS (WHY.md) */
export function asksFor(cfg, bar) {
  const chap = bar.chap, lvl = levelOf(chap), g = { rng: mixSeed(bar.seed + 7919, bar.night) };
  const open = Object.keys(cfg.asks).filter(id => { const a = cfg.asks[id]; return (a.chapter || 1) <= chap.n && (!a.built || bar.built[a.built]); });
  const out = [];
  while (out.length < 2 && open.length) {
    const id = open.splice(Math.floor(rngNext(g) * open.length), 1)[0], a = cfg.asks[id];
    const n = a.max ? a.base : a.base + (a.step || 0) * (lvl - 1);
    out.push({ id, n, text: a.text.replace('{n}', a.money ? '$' + n : String(n)) });
  }
  return out;
}
export function askMet(cfg, ask, r) { const a = cfg.asks[ask.id], v = r[a.stat] || 0; return a.max ? v <= ask.n : v >= ask.n; }
/* THE MORNING'S CARD. (WHY.md) */
export function cardFor(cfg, bar) {
  const C = cfg.story.cards, night = bar.night, chap = bar.chap;
  const due = bar.later.filter(l => l.at <= night && C[l.card]).sort((a, b) => a.at - b.at || (a.card < b.card ? -1 : 1))[0];
  if (due) return due.card;
  const ids = Object.keys(C).filter(id => !C[id].follow && (C[id].chapter || 1) <= chap.n && (!C[id].flag || bar.flags[C[id].flag]));
  const beat = ids.find(id => C[id].beat && (C[id].chapter || 1) === chap.n && !bar.seen[id]);
  if (beat) return beat;
  /* (WHY.md) */
  const once = ids.find(id => C[id].once && bar.seen[id] === undefined && !bar.flags[id]);
  if (once) return once;
  const open = ids.filter(id => !C[id].beat && !C[id].once && (bar.seen[id] === undefined || night - bar.seen[id] >= cfg.story.cooldown));
  if (!open.length) return null;
  const g = { rng: mixSeed(bar.seed + 104729, night) };
  return open[Math.floor(rngNext(g) * open.length)];
}
/* a choice as played: a test reads the story's flags */
export function choiceOf(cfg, cardId, i, flags) {
  const c = cfg.story.cards[cardId] && cfg.story.cards[cardId].choices[i];
  if (!c) return null;
  if (!c.test) return c;
  const pass = c.test.some(f => flags[f]);
  return { ...c, ...(pass ? c.pass : c.fail), pass };
}
export const isFood = (cfg, d) => !!d && cfg.drinks[d] && cfg.drinks[d].kind === 'food';
/* (WHY.md) */
export function gamesChance(ctx, more) {
  const g = ctx.cfg.games; let c = more || 0;
  for (const it of ctx.layout.items) if (it.id !== 'max' && g[it.id]) c += g[it.id];
  return Math.min(g.max, c);
}
/* (WHY.md) */
function itemMul(ctx, key) { let m = 1; const had = {}; for (const it of ctx.layout.items) { const d = ctx.cfg.items[it.id]; if (d && d[key] && !had[it.id]) { had[it.id] = 1; m *= d[key]; } } return m; }
const vibeMul = (ctx, k) => { const v = ctx.cfg.vibe[k]; return 1 + Math.min(v[1], ctx.vibe * v[0]); };

/* ---------------------------------------------------------------- a night */
export function startNight(barIn, cfgIn, mapIgnored) {
  const bar = upgradeBar(barIn, cfgIn), cfg = cfgFor(cfgIn, bar.rules, bar);
  const ctx = makeCtx(bar, cfg);
  const S = {
    v: cfg.version, no: bar.night, seed: mixSeed(bar.seed, bar.night), rng: 0, tick: 0, phase: 'open', t: 0, iced: false,
    built: { ...bar.built }, bank: bar.cash, rep: bar.rep, goal: goalOfNight(cfg, bar.night, ctx.seats.length, handsOf(cfg, bar.hires)), spent: 0, bought: [],
    layout: JSON.parse(JSON.stringify(bar.layout)), feats: bar.feats.slice(), stats0: { ...bar.stats }, newFeats: null,
    hires: { ...bar.hires }, crew: JSON.parse(JSON.stringify(bar.crew)), applicants: bar.adOut ? { ...JSON.parse(JSON.stringify(bar.adOut)), agent: true } : bar.applicants ? JSON.parse(JSON.stringify(bar.applicants)) : null, adOut: null, ads: 0, glassBuy: { ...bar.glassBuy }, promo: { ...bar.promo }, prices: { ...bar.prices }, pushover: bar.pushover, rushAt: 0, wages: 0, claimed: [], staff: [], kitchen: [], food: 0, chapter: bar.chap.n, chap: { ...bar.chap },
    player: { x: 1.4, y: 8.4, face: 1, path: [], steer: null, task: null, queue: [], at: null, tray: [], fill: 0, pouring: false, walking: false, stage: 0, lvl0: 0, parts: [], dirty: [], glass: null },
    patrons: [], nextId: 1, bussed: 0, arrivals: [], line: [], cashN: 0, rides: ctx.map.rideSpot.map(() => 0),
    take: 0, stock: 0, sales: 0, tips: 0, served: 0, safe: 0, gaveUp: 0, overServed: 0, turned: 0, waste: 0, stuck: 0, waters: 0, guests: 0, perfect: 0, streak: 0, bestStreak: 0,
    trouble: 0, choice: 0, fight: null, lawsuit: 0, brawls: 0, kicked: 0, fightsWon: 0, fightsLost: 0, myDrinks: 0, me: { buzz: 0 },
    scores: [], fx: [], fxN: 0, queue: [], log: [], done: false, result: null,
  };
  S.rng = S.seed;
  /* THE LIVING BAR (WHY.md) */
  if (bar.rules > 1) {
    S.rules = bar.rules; S.log.push([0, 'rules', bar.rules]); S.pub = bar.seed;
    if (bar.all && bar.rules > 8) S.all = 1;
    S.pours = bar.pours | 0; if (bar.career) S.career = JSON.parse(JSON.stringify(bar.career));
    S.jobs = { ...bar.jobs }; S.door = bar.door.slice(); S.bells = []; S.yous = 0; S.cast = [];
  }
  S.bin = []; S.washer = { in: [], t: 0, ready: false };
  /* (WHY.md) */
  S.used = {};
  /* THE STORY (WHY.md) */
  S.asks = asksFor(cfg, bar); S.card = cardFor(cfg, bar); S.picked = null; S.said = ''; S.storyRep = 0; S.cheerBonus = 0;
  /* THE REGULARS' (WHY.md) */
  S.regs = { ...bar.regs }; S.met = []; S.coasters = bar.coasters.slice(); S.newCoasters = []; S.nextBig = null; S.gift = { ...bar.gift };
  S.flags = { ...bar.flags }; S.later = bar.later.filter(l => !(S.card && l.card === S.card && l.at <= bar.night)).map(l => ({ ...l }));
  const T = bar.tmr || {};
  S.tmr = T; S.tipMul = T.tips || 1; S.patMul = T.patience || 1;
  S.rent = rentNight(cfg, bar.night) ? rentOf(cfg, bar) : 0; S.rentAdd = 0; S.rivalAdj = 0;
  S.rival = bar.flags.rivalOpen ? { ...bar.rival } : null;
  /* THE WEEK (WHY.md) */
  const info = unlockInfo(cfg, bar.night - 1, bar.built, bar.hires, bar.layout);
  S.day = dayOf(bar.night);
  S.event = bigNightOn(cfg, info, bar.night) || (bar.booked[bar.night] && cfg.events[bar.booked[bar.night]] ? bar.booked[bar.night] : null);
  /* (WHY.md) */
  { const e = S.event && cfg.events[S.event]; if (e && e.act && !actPlace(cfg, bar.layout, cfg.acts.who[e.act].kind)) { S.bank += e.cost; S.event = null; } }
  const EV = S.event ? cfg.events[S.event] : null;
  const E = earlyOf(cfg, bar.night), svc = Math.round(cfg.night.serviceS * E.len);
  S.serviceS = svc + (EV && EV.overtimeS || 0);
  S.moments = EV && EV.moments ? EV.moments.map(m => ({ ...m, done: false })) : [];
  S.green = !!(EV && EV.green); S.brideId = 0; S.brideSafe = false; S.booking = null;
  S.goal = Math.round(S.goal * (cfg.week.goalBase + cfg.week.goalCrowd * cfg.week.crowd[S.day]) * (EV && EV.goal || 1) * (T.goal || 1) * E.goal);
  /* THE ENTERTAINMENT (WHY.md) */
  S.act = bar.act ? JSON.parse(JSON.stringify(bar.act)) : null; S.actOut = null;
  S.actList = bar.actOut ? { ...JSON.parse(JSON.stringify(bar.actOut)), agent: true } : bar.actList ? JSON.parse(JSON.stringify(bar.actList)) : null;
  fitOut(S, ctx);
  /* THE ARRIVALS (WHY.md) */
  const crowd = crowdOf(S, ctx), named = dueOn(cfg, bar.night, S.regs);
  for (const r of crowd) bring(S, cfg, r, r.n, S, r.k === 'regular' ? named : []);
  S.due = crowd.map(r => [r.k, r.n]);
  if (S.rules) castNight(S, ctx, bar, svc / (cfg.night.lastCallMin - cfg.night.openMin));
  if (cfg.base && bar.rules > 4) LAB.begin(S, ctx, bar);
  space(S, cfg);
  return S;
}
/* HOW MANY A PUB BRINGS IN, a row for each reason (WHY.md) */
function crowdOf(S, ctx) {
  const cfg = ctx.cfg, a = cfg.arrive, T = S.tmr, EV = S.event ? cfg.events[S.event] : null, old = S.no - 1;
  const mul = (a.repMul[0] + a.repMul[1] * S.rep) * upgradeMul(ctx, 'arrive') * levelMul(ctx, 'arrive') * vibeMul(ctx, 'arrive') * (a.seatMul[0] + a.seatMul[1] * ctx.seats.length / 6)
    * cfg.week.crowd[S.day] * (EV && EV.crowd || 1) * (T.crowd || 1) * earlyOf(cfg, S.no).crowd * (S.rival ? 1 - S.rival.pull : 1)
    * (S.rules > 2 ? 1 - cfg.prices.bite.crowd * pricey(cfg, S.built, S.layout) : priceGroupsOpen(cfg, S.built, S.layout).reduce((m, g) => m + cfg.prices.levels[S.prices[g] || 'fair'].crowd, 1));
  /* (WHY.md) */
  const prof = vibeProfile(cfg, S.built, S.layout), out = [];
  S.vibe = prof.top;
  const vmul = (kind) => { const c = cfg.vibes.crowd[kind]; if (!c) return 1; let m = c.base; for (const t in prof.share) if (c[t]) m += prof.share[t] * c[t]; return m; };
  /* (WHY.md) */
  const add = (k, w, n) => out.push({ k, kind: w.kind, from: w.from, to: w.to, group: w.group, n });
  for (const kind of ['regular', 'afterwork', 'party']) {
    const k = a[kind], due = kind === 'regular' ? dueOn(cfg, S.no, S.regs).length : 0;
    add(kind, { ...k, kind }, Math.max(due, Math.max(due, Math.round((k.n + k.nPerNight * old) * mul * vmul(kind))) + (T.kinds && T.kinds[kind] || 0)));
  }
  /* the rushes, and the happy hour crowd if it was promoted */
  a.rushes.forEach((r, i) => add('r' + i, r, Math.round((r.n + r.nPerNight * old) * mul)));
  if (happyOn(S.promo)) add('h', cfg.happy, Math.round(cfg.happy.extra * mul));
  /* (WHY.md) */
  for (const kind in cfg.vibes.walkIn) { const w = cfg.vibes.walkIn[kind]; add('v' + kind, { ...w, kind }, Math.round(w.n * prof.share[w.tag] * mul)); }
  if (EV && EV.waves) EV.waves.forEach((w, i) => add('e' + i, w, EV.big && w.kind === 'bach' ? w.n : Math.round(w.n * mul)));
  /* (WHY.md) */
  if (T.walkIn) for (const kind in T.walkIn) add('t' + kind, { ...cfg.story.walkIn, kind }, T.walkIn[kind]);
  return out;
}
/* `n` of them on the list, in groups, on these dice */
function bring(S, cfg, r, n, dice, named) {
  const span = cfg.night.lastCallMin - cfg.night.openMin, svc = Math.round(cfg.night.serviceS * earlyOf(cfg, S.no).len);
  while (n > 0) {
    const g = r.group ? Math.min(n, rngInt(dice, r.group[0], r.group[1])) : 1;
    const at = rngRange(dice, r.from, r.to) / span * svc, d = named && named.shift();
    const ar = { at: Math.round(at * cfg.tickHz) / cfg.tickHz, kind: r.kind, n: g, by: r.k };
    if (d) ar.who = d.id;
    S.arrivals.push(ar);
    if (d && d.friend) S.arrivals.push({ at: ar.at + 1, kind: r.kind, n: 1, pal: d.id });
    n -= g;
  }
}
/* SPACED AT THE DOOR (WHY.md) */
function space(S, cfg) {
  S.arrivals.sort((p, q) => p.at - q.at || (p.kind < q.kind ? -1 : 1));
  const svc = Math.round(cfg.night.serviceS * earlyOf(cfg, S.no).len), gap = Math.min(cfg.arrive.gapS, svc * 0.8 / Math.max(1, S.arrivals.length)), endAt = svc * 0.97;
  let lastAt = -1e9;
  for (const ar of S.arrivals) {
    if (ar.at - lastAt < gap) ar.at = Math.min(Math.max(ar.at, endAt), Math.round((lastAt + gap) * cfg.tickHz) / cfg.tickHz);
    lastAt = ar.at;
  }
}
/* THE SHOP IS OPEN: after close, and before the sign is flipped (WHY.md) */
export const shopNow = (S) => S.phase === 'after' || S.phase === 'open' && S.rules > 6;
/* how many nights are behind the pub, for what asks for some */
export const played = (S) => S.no - (S.phase === 'open' && S.rules > 6 ? 1 : 0);
/* THE ROOM AS IT STANDS: a place for everybody, clean glasses, who is on shift and who plays */
function fitOut(S, ctx) {
  const cfg = ctx.cfg;
  S.seats = ctx.seats.map(() => 0); S.mess = ctx.seats.map(() => 0); S.glassAt = ctx.seats.map(() => []); S.cash = ctx.seats.map(() => 0);
  if (S.rules) { S.places = ctx.places.map(() => 0); S.fun = ctx.fun.map(() => 0); }
  /* (WHY.md) */
  const ck = S.hires.cook ? statsOf(S, cfg, 'cook') : null;
  S.cookMul = ck ? lean(cfg, ck, 'speed') : 1; S.foodMul = ck ? lean(cfg, ck, 'skill') : 1;
  /* every rack starts the night clean; the washer is empty */
  S.clean = {}; for (const g in cfg.glasses.racks) S.clean[g] = rackSize(cfg, S.built, g, S.glassBuy);
  /* (WHY.md) */
  S.reserved = 0;
  const EV = S.event && cfg.events[S.event];
  if (EV && EV.waves && EV.waves.some(w => w.kind === 'bach')) {
    const per = {}; for (const st of ctx.seats) if (st.table) per[st.table] = (per[st.table] || 0) + 1;
    let best = 0; for (const t in per) if (!best || per[t] > per[best]) best = +t;
    S.reserved = best;
  }
  /* (WHY.md) */
  S.wages = 0; S.staff = []; S.show = null;
  for (const role of Object.keys(cfg.hires)) if (S.hires[role]) clockIn(S, cfg, role);
  castAct(S, cfg);
  if (S.career) S.crewTip = Object.keys(S.career).reduce((a, r) => { const c = r === 'cook' || S.staff.some(V => V.role === r) ? careerOf(S, cfg, r) : null; return a * (c ? c.tips : 1); }, 1);
}
/* BOUGHT BEFORE YOU OPEN: the room, the crew and the menu are tonight's at once (WHY.md) */
function refit(S, ctx) {
  S.early = 1;
  Object.assign(ctx, makeCtx({ nine: 1, night: S.no, rules: S.rules, built: S.built, layout: JSON.parse(JSON.stringify(S.layout)), lab: S.lab }, ctx.cfg));
  fitOut(S, ctx);
  if (S.lab) { S.lc = S.call = undefined; if (S.rules < 9) S.lw = undefined; LAB.begin(S, ctx, { lab: S.lab, seed: S.pub }); }
  const P = S.player; [P.x, P.y] = clampRoom(ctx.map, P.x, P.y);
  if (P.path.length) P.path = route(ctx.map, P.x, P.y, ...P.path[P.path.length - 1]);
}
/* THE SIGN GOES ROUND on a pub that was changed today (WHY.md) */
function reopen(S, ctx) {
  const cfg = ctx.cfg, P = S.player, was = Object.fromEntries(S.due), dice = { rng: mixSeed(S.seed, 86028121) }; let more = false;
  { const e = S.event && cfg.events[S.event], k = e && e.act && cfg.acts.who[e.act].kind; if (k && !actPlace(cfg, S.layout, k)) { S.bank += e.cost; S.event = null; castAct(S, cfg); fx(S, 'gigoff', P.x, P.y, 'No ' + cfg.items[cfg.acts.kinds[k].place].name.toLowerCase() + ' for ' + e.name + '. You got $' + e.cost + ' back.'); } }
  const now = crowdOf(S, ctx);
  for (const r of now) { const d = r.n - (was[r.k] || 0); delete was[r.k]; if (d > 0) { bring(S, cfg, r, d, dice); more = true; } else drop(S, r.k, -d); }
  for (const k in was) drop(S, k, was[k]);
  S.due = now.map(r => [r.k, r.n]);
  /* one of the cast whose game or stage is gone comes in as anybody would */
  for (const a of S.arrivals) if (a.cast && !castNeed(S, ctx, cfg.cast.list[a.cast].needs)) delete a.cast;
  if (more) space(S, cfg);
}
/* the last to be coming are the first to stay home. Never somebody with a name */
function drop(S, by, n) { for (let i = S.arrivals.length - 1; i >= 0 && n > 0; i--) { const a = S.arrivals[i]; if (a.by !== by || a.who) continue; const m = Math.min(a.n, n); a.n -= m; n -= m; if (!a.n) S.arrivals.splice(i, 1); } }
/* WHO OF THE CAST COMES TONIGHT (WHY.md) */
const castNeed = (S, ctx, need) => !need || (need === 'act' ? !!S.show : need === 'trivia' ? S.event === 'trivia' : !!ctx.built[need] || ctx.layout.items.some(o => o.id === need));
function castNight(S, ctx, bar, k) {
  const C = ctx.cfg.cast, g = { rng: mixSeed(bar.seed + 67867967, bar.night) }, pool = bar.cast.filter(id => castNeed(S, ctx, C.list[id].needs));
  let n = 0; for (const [seats, m] of C.show) if (ctx.seats.length >= seats) n = m;
  while (n-- > 0 && pool.length) {
    const w = pool.map(id => (C.list[id].often ? C.often : C.list[id].needs === 'trivia' ? C.often * 2 : 1)); let r = rngNext(g) * w.reduce((a, b) => a + b, 0), i = 0;
    while (i < pool.length - 1 && r >= w[i]) r -= w[i++];
    const id = pool.splice(i, 1)[0], c = C.list[id], at = rngRange(g, c.from != null ? c.from : 15, c.to != null ? c.to : 290) * k;
    S.arrivals.push({ at: Math.round(at * ctx.cfg.tickHz) / ctx.cfg.tickHz, kind: c.kind, n: c.names.length, cast: id });
    let less = c.names.length; for (let j = S.arrivals.length - 2; j >= 0 && less > 0; j--) { const a = S.arrivals[j]; if (a.who || a.pal || a.cast || !/^(afterwork|party)$/.test(a.kind)) continue; const m = Math.min(a.n, less); a.n -= m; less -= m; if (!a.n) S.arrivals.splice(j, 1); }
  }
}
/* LEVELS (WHY.md) */
export function pieceLevel(layout, id) { return Math.max(1, ((layout && layout.lv) || {})[id] | 0); }
export function levelTier(cfg, lv) { let t = 0; cfg.upgrade.tiers.forEach((x, i) => { if (lv >= x.from) t = i; }); return t; }
export function levelCost(cfg, id, lv) {
  const u = cfg.upgrade, d = u.pieces[id]; let c = d.base;
  for (let k = 1; k < lv; k++) c *= d.grow;
  return Math.round(c / u.round) * u.round;
}
/* (WHY.md) */
export function levelBlock(cfg, layout, built, chapter, id) {
  const u = cfg.upgrade, d = u.pieces[id];
  if (!d) return 'none';
  if (d.needs && !(built || {})[d.needs]) return 'needs';
  const lv = pieceLevel(layout, id);
  if (lv >= u.max) return 'max';
  if (u.tiers[levelTier(cfg, lv + 1)].chapter > chapter) return 'chapter';
  return null;
}
export function levelMul(ctx, key) {
  const u = ctx.cfg.upgrade; let n = 0;
  for (const id in u.pieces) if (u.pieces[id].fx === key) n += pieceLevel(ctx.layout, id) - 1;
  return 1 + u.step * n;
}
function upgradeMul(ctx, key) {
  let m = 1;
  for (const id in ctx.built) { const u = ctx.cfg.economy.upgrades[id]; if (u && u[key]) m *= u[key]; }
  return m;
}
function upgradeAdd(ctx, key) {
  let n = 0;
  for (const id in ctx.built) { const u = ctx.cfg.economy.upgrades[id]; if (u && u[key]) n += u[key]; }
  return n;
}

export function command(S, name, ...args) { S.queue.push([name, ...args]); }

/* ---------------------------------------------------------------- moving */
/* The zones in order. (WHY.md) */
function zoneOf(map, x, y) {
  if (map.patio && x > map.w + 0.2) return 3;
  if (x < map.counter.x0 && y >= map.counter.y0) return 0;
  if (x < map.counter.x1 + 0.1 && y < map.counter.y0) return 1;
  return 2;
}
export function route(map, fx, fy, tx, ty) {
  const a = zoneOf(map, fx, fy), b = zoneOf(map, tx, ty), out = [];
  if (a < b) { for (let z = a; z < b; z++) out.push(map.flap[z]); }
  else if (a > b) { for (let z = a - 1; z >= b; z--) out.push(map.flap[z]); }
  out.push([tx, ty]);
  return out.map(p => [p[0], p[1]]);
}
function clampRoom(map, x, y) {
  const r = map.room, c = map.counter;
  const pb = map.patioBox;
  if (pb && x > map.w + 0.2) return [clamp(x, pb.x0, pb.x1), clamp(y, pb.y0, pb.y1)];
  x = clamp(x, r.x0, map.w - 0.4); y = clamp(y, r.y0, r.y1);
  if (x < c.x0 && y > map.lane.y1) y = map.lane.y1;
  /* a tap on the counter means the nearer side of it */
  if (x > c.x0 - 0.15 && x < c.x1 + 0.15 && y > c.y0 - 0.15 && y < c.y1 + 0.15) {
    if (x < (c.x0 + c.x1) / 2) x = c.x0 - 0.15; else x = c.x1 + 0.15;
  }
  return [x, y];
}
/* STEERING (WHY.md) */
function canStand(map, x, y) {
  const r = map.room, c = map.counter, m = 0.15;
  /* (WHY.md) */
  if (x > c.x0 - m && x < c.x1 + m && y > c.y0 - m) return false;
  if (x < r.x0 || y < r.y0 || y > r.y1) return false;
  if (x < c.x0 && y > map.lane.y1) return false;
  if (x > map.w - 0.4) {
    const pb = map.patioBox;
    if (!pb) return false;
    if (x <= pb.x0) return Math.abs(y - map.flap[2][1]) < 0.8;          // the doorway out to the patio
    return x <= pb.x1 && y >= pb.y0 && y <= pb.y1;
  }
  return true;
}
function steer(P, map, speed, dt) {
  const [dx, dy] = P.steer, n = Math.sqrt(dx * dx + dy * dy), step = speed * dt / n;
  const nx = P.x + dx * step, ny = P.y + dy * step;
  /* (WHY.md) */
  if (canStand(map, nx, ny)) { P.x = nx; P.y = ny; }
  else if (dx && canStand(map, nx, P.y)) P.x = nx;
  else if (dy && canStand(map, P.x, ny)) P.y = ny;
  if (dx) P.face = dx > 0 ? 1 : -1;
}
function walk(o, speed, dt) {
  if (!o.path.length) return false;
  let left = speed * dt;
  while (left > 0 && o.path.length) {
    const [tx, ty] = o.path[0], d = dist(o.x, o.y, tx, ty);
    if (d > 0.001) o.face = tx > o.x + 0.01 ? 1 : tx < o.x - 0.01 ? -1 : o.face;
    if (d <= left) { o.x = tx; o.y = ty; left -= d; o.path.shift(); }
    else { o.x += (tx - o.x) / d * left; o.y += (ty - o.y) / d * left; left = 0; }
  }
  return !o.path.length;
}

/* ---------------------------------------------------------------- buzz */
export function stageOf(cfg, buzz) {
  const b = cfg.buzz;
  return buzz >= b.done ? 'done' : buzz >= b.sloppy ? 'sloppy' : buzz >= b.loud ? 'loud' : buzz >= b.chatty ? 'chatty' : 'fresh';
}
const STAGE_N = { fresh: 0, chatty: 1, loud: 2, sloppy: 3, done: 4 };
function addBuzz(S, ctx, p, d) {
  const before = stageOf(ctx.cfg, p.buzz);
  p.buzz = clamp(p.buzz + d, 0, 100);
  const now = stageOf(ctx.cfg, p.buzz);
  if (now !== before && STAGE_N[now] > STAGE_N[before]) say(S, p, pickLine(now, p.id + S.no));
}
function fx(S, k, x, y, text, extra) {
  S.fxN++;
  S.fx.push({ n: S.fxN, tick: S.tick, k, x, y, text, ...(extra || {}) });
  if (S.fx.length > 40) S.fx.shift();
}
const say = (S, p, text) => fx(S, 'say', p.x, p.y, text, { id: p.id });

/* ---------------------------------------------------------------- patrons */
/* (WHY.md) */
function findSeats(S, ctx, n, kind) {
  const seats = ctx.seats;
  /* a reserved table waits for its party */
  const held = (i) => S.reserved && seats[i].table === S.reserved && kind !== 'bach';
  if (n > 1) {
    const tables = [];
    for (let i = 0; i < seats.length; i++) { const t = seats[i].table; if (t && !tables.includes(t)) tables.push(t); }
    let best = null;
    for (const t of tables) {
      const idx = []; let busy = false;
      for (let i = 0; i < seats.length; i++) if (seats[i].table === t) { if (S.seats[i] || S.mess[i] || held(i)) busy = true; idx.push(i); }
      if (busy || idx.length < n) continue;
      if (!best || idx.length < best.length) best = idx;
    }
    if (best) return best.slice(0, n);
  }
  /* (WHY.md) */
  const out = [], kept = []; for (const a of S.arrivals) if (a.who) kept.push(cfgStool(ctx, a.who));
  const theirs = (i) => seats[i].kind === 'stool' && kept.includes(i);
  for (let pass = 0; pass < 3 && out.length < n; pass++) {
    for (let i = 0; i < seats.length && out.length < n; i++) {
      if (S.seats[i] || S.mess[i] || out.includes(i) || held(i)) continue;
      if (pass === 0 && seats[i].kind !== 'stool') continue;
      if (pass < 2 && theirs(i)) continue;
      out.push(i);
    }
  }
  return out;
}
function pathToSeat(ctx, seat) {
  const map = ctx.map, inX = map.doorIn[0], inY = map.doorIn[1];
  const lead = [[inX, inY]];
  if (seat.kind === 'stool') return lead.concat([[3.95, inY + 0.4], [3.95, seat.y], [seat.x, seat.y]]);
  if (map.patio && seat.x > map.w + 0.2) return lead.concat([[map.w - 0.8, inY + 0.4], [map.w - 0.8, 8], [map.w + 0.6, 8], [seat.x, seat.y]]);
  return lead.concat([[seat.x, inY + 0.4], [seat.x, seat.y]]);
}
const cfgStool = (ctx, who) => ctx.cfg.regulars.list[who].stool;
/* (WHY.md) */
function ownSeat(S, ctx, who, pal) {
  const ok = (i) => ctx.seats[i] && ctx.seats[i].kind === 'stool' && !S.seats[i] && !S.mess[i];
  if (who) { const i = cfgStool(ctx, who); return ok(i) ? i : -1; }
  const q = pal ? S.patrons.find(p => p.who === pal && p.seat >= 0 && ctx.seats[p.seat].kind === 'stool') : null;
  return q ? (ok(q.seat + 1) ? q.seat + 1 : ok(q.seat - 1) ? q.seat - 1 : -1) : -1;
}
function spawnGroup(S, ctx, kind, n, who, pal, cast) {
  const own = ownSeat(S, ctx, who, pal), idx = own >= 0 ? [own] : cast && castSeat(S, ctx, cast, n) || findSeats(S, ctx, n, kind), ch = S.bc && n === 1 && !who && !pal && !cast ? LAB.comes(S, ctx, kind) : null;
  /* (WHY.md) */
  if (idx.length < n && kind !== 'bach') { const m = S.line.length; joinLine(S, ctx, kind, n, who, pal, cast); if (ch) { if (S.line.length > m) { S.line[m].ch = ch; S.line[m].look = castLook(ch.who, 0); } else S.bc.due.unshift(ch); } return; }
  if (kind === 'bach') S.reserved = 0;
  if (idx.length < n) S.turned += n - idx.length;
  if (!idx.length) { fx(S, 'turned', ctx.map.doorIn[0], ctx.map.doorIn[1], 'Full. They left.'); return; }
  const got = idx.map((i, k) => spawn(S, ctx, kind, i, who, pal, cast, k)); if (ch) { got[0].look = castLook(ch.who, 0); LAB.asksFor(S, ctx, got[0], ch); }
  if (S.rules) comeIn(S, ctx, got);
}
/* THE LINE AT THE DOOR (WHY.md) */
export const lineSpot = (map, i) => [map.doorIn[0] - 0.7 - 0.5 * i, 0.6];   // along the front wall, clear of the sidewalk sign
function joinLine(S, ctx, kind, n, who, pal, cast) {
  const D = ctx.cfg.door, map = ctx.map;
  /* a regular and their friend are never turned away (WHY.md) */
  if (S.line.length >= D.lineMax && !who && !pal && !cast) { S.turned += n; fx(S, 'turned', map.doorIn[0], map.doorIn[1], 'Full. They left.'); return; }
  const e = { id: S.nextId++, kind, n, t: D.waitS * (S.rules && doorOn(S) ? ctx.cfg.doorman.wait : 1), look: rngInt(S, 0, 1 << 20), x: map.door[0], y: map.door[1], face: -1, path: [] };
  if (who) { e.who = who; e.look = ctx.cfg.regulars.list[who].look; }
  if (pal) e.pal = pal;
  if (cast) { e.cast = cast; e.look = castLook(cast, 0); }
  S.line.push(e);
  if (S.line.length === 1) fx(S, 'note', map.doorIn[0], map.doorIn[1], 'No seats. They wait.');
}
function stepLine(S, ctx) {
  const map = ctx.map, dt = ctx.dt;
  for (let i = 0; i < S.line.length; i++) {
    const e = S.line[i];
    /* (WHY.md) */
    const own = ownSeat(S, ctx, e.who, e.pal), idx = own >= 0 ? [own] : e.cast && castSeat(S, ctx, e.cast, e.n) || findSeats(S, ctx, e.n, e.kind);
    if (idx.length >= e.n) {
      S.line.splice(i--, 1);
      let lead = true; const got = [];
      for (const k of idx) { const p = spawn(S, ctx, e.kind, k, e.who, e.pal, e.cast, got.length); got.push(p); if (lead) { p.x = e.x; p.y = e.y; p.look = e.look; lead = false; if (e.ch) LAB.asksFor(S, ctx, p, e.ch); } }
      if (S.rules) comeIn(S, ctx, got);
      continue;
    }
    e.t -= dt;
    if (e.t <= 0) { S.line.splice(i--, 1); S.turned += e.n; fx(S, 'turned', e.x, Math.max(0.6, e.y), 'Tired of waiting. They left.'); continue; }
    const [sx, sy] = lineSpot(map, i);
    if (e.y < sy - 0.01 && !e.path.length) e.path = [[map.door[0], sy], [sx, sy]];
    else if (e.y >= sy - 0.01) e.path = Math.abs(e.x - sx) > 0.01 ? [[sx, sy]] : [];
    else e.path[e.path.length - 1] = [sx, sy];
    walk(e, 2.1, dt);
  }
}
function spawn(S, ctx, kind, seatIdx, who, pal, cast, k) {
  const cfg = ctx.cfg, map = ctx.map, K = cfg.patrons.kinds[kind], seat = ctx.seats[seatIdx];
  const id = S.nextId++;
  const name = NAMES[rngInt(S, 0, NAMES.length - 1)];
  const patMul = upgradeMul(ctx, 'patience') * levelMul(ctx, 'patience') * levelMul(ctx, seat.kind === 'stool' ? 'patStool' : 'patTable') * vibeMul(ctx, 'patience') * (seat.kind === 'stool' ? 1 : cfg.tables.patience) * (S.patMul || 1) * itemMul(ctx, 'patience') * ((cfg.items[seat.kind] || {}).soft || 1);
  const p = {
    id, kind, name, look: rngInt(S, 0, 1 << 20), x: map.door[0], y: map.door[1], face: -1, path: pathToSeat(ctx, seat),
    state: 'in', seat: seatIdx, stool: seatIdx, t: 0, since: S.tick, want: null, pat: 0, patMax: cfg.patrons.patienceS * K.patience * patMul,
    drinks: 0, plan: rngInt(S, K.drinks[0], K.drinks[1]) + upgradeAdd(ctx, 'drinks'), buzz: rngRange(S, 0, 8), drove: rngNext(S) < K.drove,
    tab: 0, tip: 0, qSum: 0, qN: 0, shortN: 0, gaveUp: false, over: 0, waters: 0, cut: false, rude: false, ride: -1, safe: false, lastCall: false,
  };
  const gc = gamesChance(ctx, S.show && S.show.stay);
  if (gc > 0 && rngNext(S) < gc) p.plan += 1;
  const EV = S.event ? cfg.events[S.event] : null;
  if (EV && EV.stay && kind === 'regular') p.plan += EV.stay;
  /* ONE OF THE REGULARS (WHY.md) */
  if (who) {
    const R = cfg.regulars, r = R.list[who], h = heartsOf(cfg, S.regs[who]);
    p.who = who; p.name = r.name; p.look = r.look; p.hearts = h; p.knows = h >= R.usualAt; p.usual = usualOf(ctx, who); p.tipUp = 1 + R.tipStep * Math.max(0, h - 1); p.perf = 0;
  } else if (pal) p.pal = pal;
  if (S.rules) { p.place = -1; p.spot = -1; if (who) { const r = cfg.regulars.list[who]; if (r.goes) p.goes = r.goes; if (r.stays) p.stays = 1; } if (cast) castAs(S, ctx, p, cast, k); }
  if (kind === 'bach' && !S.brideId) { p.bride = true; S.brideId = id; p.name = 'The bride'; }
  S.seats[seatIdx] = id;
  S.patrons.push(p);
  S.guests++;
  return p;
}
function moment(S, ctx, m) {
  m.done = true;
  fx(S, 'moment', 4, 8, m.text);
  for (const p of S.patrons) {
    if (p.seat < 0 || p.cut || (m.kinds && !m.kinds.includes(p.kind))) continue;
    /* a cheer sends them to the bar as soon as there is a place at it */
    if (S.rules) { if (sitting(p) && !p.round && !p.ask) { p.plan = Math.max(p.plan, p.drinks + 1); p.t = 0; if (p.state === 'drink') setState(S, p, 'drink', 0.1); } continue; }
    if (p.state === 'drink' || p.state === 'rest' || p.state === 'settle') { p.plan = Math.max(p.plan, p.drinks + 1); orderNext(S, ctx, p); }
  }
}
function setState(S, p, st, t) { p.state = st; p.t = t || 0; p.since = S.tick; }
function chooseWant(S, ctx, p) {
  const K = ctx.cfg.patrons.kinds[p.kind], taps = drinksOnTap(ctx);
  /* the kitchen: one plate a patron, likelier once the drinks kick in */
  /* (WHY.md) */
  const own = S.rules > 2, like = (d) => { const l = ctx.cfg.drinks[d].likes; return l && l[p.kind] || 1; };
  /* (WHY.md) */
  const pull = (d) => own ? like(d) * priceMood(S, ctx.cfg, p.kind, d).orders * (S.layout.board.star === d ? ctx.cfg.prices.draw : 1) : like(d);
  const leanTo = (ids) => { if (!own) return priceLevel(S.prices, ctx.cfg, ids[0]).orders; let a = 0, b = 0; for (const d of ids) { a += pull(d); b += like(d); } return a / b; };
  const pick = (ids) => {
    let sum = 0; const w = ids.map(d => { const x = pull(d); sum += x; return x; });
    let r = rngNext(S) * sum;
    for (let i = 0; i < ids.length; i++) { r -= w[i]; if (r < 0) return ids[i]; }
    return ids[ids.length - 1];
  };
  /* they leave it to you: until you pick, it is the nearest thing on the menu. (WHY.md) */
  if (p.ch && !p.ch.done) { const on = drinkFamilies(ctx).flatMap(f => f.drinks); if (!p.ch.reg) return p.ch.d || LAB.bestOf(S, ctx.cfg, p.ch, on); p.ch.done = 1; const mine = on.filter(d => ctx.cfg.drinks[d].own); if (mine.length) return mine.sort((a, b) => ctx.cfg.drinks[b].price - ctx.cfg.drinks[a].price)[0]; }
  if (S.no === 1 && S.rules > 8 && ctx.cfg.calm) { S.first = (S.first | 0) + 1; if (S.first <= ctx.cfg.calm.beers) return taps[0]; if (S.first === ctx.cfg.calm.beers + 1) return ctx.map.stations.mix0.drink; }
  const plates = platesOf(ctx.built);
  if (plates.length && !p.ate && !p.fired && rngNext(S) < K.food * (S.rules && S.hires.cook ? ctx.cfg.food.cookSells : 1) * leanTo(plates) * (p.buzz >= ctx.cfg.buzz.loud ? 2 : 1)) return pick(plates);
  /* a regular has the usual */
  if (p.usual) return p.usual;
  if (p.cast) { const d = castDrink(S, ctx, p); if (d) return d; }
  /* an Original people ask for by name */
  if (S.call) { const d = LAB.asked(S, ctx.cfg, p.kind, rngNext(S)); if (d) return d; }
  /* WHAT KIND OF DRINK. (WHY.md) */
  const fams = drinkFamilies(ctx), O = K.orders || {};
  let sum = 0; const w = fams.map(f => { const x = (O[f.fam] || 0) * leanTo(f.drinks); sum += x; return x; });
  if (sum <= 0) return pick(taps);
  let r = rngNext(S) * sum;
  for (let i = 0; i < fams.length; i++) { r -= w[i]; if (r < 0) return pick(fams[i].drinks); }
  return pick(fams[fams.length - 1].drinks);
}
/* (WHY.md) */
export function drinkFamilies(ctx) {
  const cfg = ctx.cfg, by = {}, out = [];
  for (const id in cfg.menu.lines) {
    if (!stationOpen(ctx, id)) continue;
    const s = ctx.map.stations[id]; if (!s || !s.drink) continue;
    const fam = cfg.menu.family[cfg.menu.lines[id]];
    if (!by[fam]) { by[fam] = { fam, drinks: [] }; out.push(by[fam]); }
    if (!by[fam].drinks.includes(s.drink)) by[fam].drinks.push(s.drink);
  }
  return out;
}
/* TAKING AN ORDER (WHY.md) */
function orderNext(S, ctx, p) {
  /* A TABLE ORDERS ITS ROUND TOGETHER (WHY.md) */
  const tbl = ctx.seats[p.seat].table;
  if (tbl) for (const q of S.patrons) if (q !== p && q.seat >= 0 && ctx.seats[q.seat].table === tbl && (q.state === 'drink' || q.state === 'rest' || q.state === 'settle') && q.t > 0 && q.t <= ctx.cfg.tables.roundS) q.t = 0;
  p.want = chooseWant(S, ctx, p);
  /* (WHY.md) */
  p.pat = p.patMax * priceMood(S, ctx.cfg, p.kind, p.want).patience;
  /* (WHY.md) */
  p.taken = p.kind === 'regular' && (p.want === p.lastDrink || (!!p.knows && p.want === p.usual));
  setState(S, p, 'want');
  if (p.taken) say(S, p, pickLine(p.lastDrink ? 'usual' : 'hello', p.id + p.drinks));
}
export const waving = (p) => p.state === 'want' && !p.taken;
function takeOrder(S, ctx, p) {
  p.taken = true;
  if (p.round) { say(S, p, pickLine('round', p.id + p.drinks)); return; }
  if (asksNow(p)) { say(S, p, LAB.wishOf(p.ch)); return; }
  const name = ctx.cfg.drinks[p.want].name, t = pickLine('order', p.id + p.drinks);
  say(S, p, t.replace('{d}', name).replace('{D}', name).replace('{an}', an(name)));
}
function wantsMore(S, ctx, p) {
  if (p.cut || p.gaveUp) return false;
  if (S.phase === 'closing') return false;
  if (stageOf(ctx.cfg, p.buzz) === 'done') return false;
  /* (WHY.md) */
  return p.drinks + (p.purse || 0) < p.plan;
}
/* CASH ON THE TABLE (WHY.md) */
export function cashSeat(ctx, i) { const t = ctx.seats[i].table; if (!t) return i; for (let j = 0; j < i; j++) if (ctx.seats[j].table === t) return j; return i; }
export function cashSpot(ctx, i) { const st = ctx.seats[i]; return st.mid || [(st.x + st.serve[0]) / 2, (st.y + st.serve[1]) / 2]; }
/* COMPLAINTS ARE HINTS (WHY.md) */
function grumble(S, ctx, p) {
  const c = ctx.cfg.complaints, seat = ctx.seats[p.seat];
  if (!c || !seat || p.rude || p.gaveUp || (S.moans | 0) >= c.perNight) return;
  if (S.moanT != null && S.t - S.moanT < c.gapS) return;
  if ((p.id * 7 + S.no * 13) % c.oneIn) return;
  const bar = seat.kind === 'stool', near = bar ? ['stools', 'bartop'] : ['tables', 'lamps'];
  const all = near.concat(['taps', 'shelf', 'floor', 'door', 'open', 'washer', 'jukebox', 'tv', 'pass']);
  /* (WHY.md) */
  const done = S.moaned || [], pool = [];
  let low = c.below;
  all.forEach((id, k) => {
    const d = ctx.cfg.upgrade.pieces[id];
    if ((d.needs && !S.built[d.needs]) || (id === 'pass' && !p.ate) || done.includes(id)) return;
    const lv = pieceLevel(ctx.layout, id);
    if (lv >= c.below || lv > low) return;
    if (lv < low) { low = lv; pool.length = 0; }
    pool.push(id); if (k < near.length) pool.push(id);
  });
  for (const id of ['jukebox', 'tv', 'kitchen']) if (!S.built[id] && !done.includes('no' + id)) pool.push('no' + id);
  if (!pool.length) return;
  const pick = 'moan_' + pool[(p.id * 5 + S.no * 3) % pool.length];
  S.moaned = done.concat(pick.slice(5));
  S.moans = (S.moans | 0) + 1; S.moanT = S.t;
  fx(S, 'say', p.x, p.y, pickLine(pick, p.id + S.no), { id: p.id, moan: pick.slice(5) });
}
const atTable = (ctx, p) => p.seat >= 0 && ctx.seats[p.seat].kind !== 'stool';
/* (WHY.md) */
function tipMore(S, ctx, p, c, st) { const V = S.staff.find(o => o.job === 'door'); return (S.crewTip || 1) * (V ? 1 + ctx.cfg.doorman.tip * lean(ctx.cfg, V.st, 'charm') : 1) * (st && p.place < 0 && atTable(ctx, p) ? ctx.cfg.service.tableTip : 1) * (p.cast === 'lucien' ? (c.q >= 0.9 ? 3 : 0.5) : 1); }
function settleUp(S, ctx, p) {
  if (S.rules) thanks(S, ctx, p);
  const tip = Math.round(p.tip * (S.tipMul || 1)), due = p.tab + tip;
  if (due > 0) { const i = cashSeat(ctx, p.seat); if (!S.cash[i]) S.cashN++; S.cash[i] += due; S.sales += p.tab; S.tips += tip; }
  p.tab = 0; p.tip = 0;
  if (!p.thanked) grumble(S, ctx, p);
  leave(S, ctx, p);
}
function scoop(S, ctx, i) {
  const amt = S.cash[i]; if (!amt) return;
  S.cash[i] = 0; S.cashN--; S.take += amt;
  const [x, y] = cashSpot(ctx, i);
  fx(S, 'cash', x, y, '+$' + amt);
}
function stepCash(S, ctx) {
  const R = ctx.cfg.cash.reachM, P = S.player;
  for (let i = 0; i < S.cash.length; i++) {
    if (!S.cash[i]) continue;
    const [x, y] = cashSpot(ctx, i);
    if (dist(P.x, P.y, x, y) <= R || S.staff.some(V => dist(V.x, V.y, x, y) <= R)) scoop(S, ctx, i);
  }
}
function needsRide(cfg, p) { return p.bride || p.buzz >= cfg.buzz.done || (p.drove && p.buzz >= cfg.buzz.sloppy); }
function leave(S, ctx, p) {
  if (S.rules) letSpot(S, ctx, p);
  const map = ctx.map, seat = ctx.seats[p.seat];
  if (p.glass) { S.glassAt[p.seat].push(p.glass); p.glass = null; }
  S.seats[p.seat] = 0; if (p.drinks || p.ate) S.mess[p.seat] = 1;
  p.seat = -1; p.stool = -1; p.want = null;
  /* back the way they came: to the aisle in front of the door */
  const back = S.rules ? ctx.way(p.x, p.y, map.doorIn[0], map.doorIn[1]) : seat.kind === 'stool' ? [[3.95, seat.y], [3.95, map.doorIn[1] + 0.4]]
    : (map.patio && seat.x > map.w + 0.2) ? [[map.w + 0.6, 8], [map.w - 0.8, 8], [map.w - 0.8, map.doorIn[1] + 0.4]] : [[seat.x, map.doorIn[1] + 0.4]];
  if (needsRide(ctx.cfg, p)) {
    let slot = S.rides.indexOf(0); if (slot < 0) slot = 0;
    S.rides[slot] = p.id; p.ride = slot;
    p.path = back.concat([[map.rideSpot[slot][0], map.rideSpot[slot][1]]]);
    setState(S, p, 'ride');
    fx(S, 'ride', p.x, p.y, p.drove ? 'Drove here. Needs a ride.' : 'Needs a ride.', { id: p.id });
  } else {
    p.path = back.concat([[map.doorIn[0], map.doorIn[1]], [map.door[0], map.door[1]]]);
    setState(S, p, 'out');
    befriend(S, ctx, p);
  }
}
function finish(S, ctx, p) {
  const st = ctx.cfg.stars;
  let s = st.start;
  if (p.gaveUp) s += st.gaveUp;
  s += st.overServed * p.over;
  if (p.safe) s += st.safeHome;
  if (p.qN && p.qSum / p.qN >= st.perfectAvg) s += st.perfectBonus;
  if (p.shortN) s += st.shortPours;
  s += st.water * p.waters;
  if (p.rude) s -= 1;
  s += p.priceStars || 0;
  if (p.brawled) s += st.brawl || ctx.cfg.trouble.brawlStars;
  if (p.cheered) s += ctx.cfg.trouble.fight.cheerStars;
  S.scores.push(clamp(s, st.min, st.max));
  if (p.ride >= 0 && S.rides[p.ride] === p.id) S.rides[p.ride] = 0;
  S.patrons.splice(S.patrons.indexOf(p), 1);
}
/* Minutes after 6 PM, and whether the happy hour is on right now. */
export function minutesIn(S, cfg) { return S.t / (S.serviceS || cfg.night.serviceS) * (cfg.night.lastCallMin - cfg.night.openMin); }
/* (WHY.md) */
export const happyOn = (promo) => !!(promo.happy || promo.treat);
export function happyNow(S, cfg) { if (!happyOn(S.promo) || S.phase !== 'service') return false; const m = minutesIn(S, cfg); return m >= cfg.happy.from && m < cfg.happy.to; }
/* TONIGHT'S PRICES (WHY.md) */
export function priceGroup(cfg, d) { const D = cfg.drinks[d]; return !D || D.kind === 'water' ? null : D.kind === 'beer' ? 'beer' : D.kind === 'food' ? 'food' : 'mixed'; }
export function priceLevel(prices, cfg, d) { const g = priceGroup(cfg, d); return cfg.prices.levels[(g && prices && prices[g]) || 'fair'] || cfg.prices.levels.fair; }
/* THE MENU'S OWN HAND (WHY.md) */
export const platesOf = (built) => !built.kitchen ? [] : built.boards ? ['wings', 'fries', 'charcuterie'] : ['wings', 'fries'];
export function famOf(cfg, d) { const D = cfg.drinks[d]; return !D || D.kind === 'water' ? null : D.line ? cfg.menu.family[D.line] : D.kind; }
/* (WHY.md) */
export function markRange(cfg, d) { const D = cfg.drinks[d], R = cfg.prices.range; return [Math.min(0, Math.max(-Math.round(D.price * R.down), Math.ceil(D.cost) + R.over - D.price)), Math.round(D.price * R.up)]; }
/* a whole kind at once: cheap, listed or pricey */
export function markAll(cfg, marks, is, lv) { for (const d in cfg.drinks) if (is(d)) { const D = cfg.drinks[d], [lo, hi] = markRange(cfg, d), n = clamp(Math.round(D.price * cfg.prices.levels[lv].price) - D.price, lo, hi); if (n) marks[d] = n; else delete marks[d]; } }
function tidyBoard(cfg, was, old) {
  const b = was && typeof was === 'object' ? was : {}, marks = {}, o = b.own;
  for (const g in old) markAll(cfg, marks, (d) => priceGroup(cfg, d) === g, old[g]);
  for (const d in b.marks || {}) { const n = b.marks[d]; if (Number.isInteger(n) && n) { const [lo, hi] = famOf(cfg, d) ? markRange(cfg, d) : [-99, 99]; if (clamp(n, lo, hi)) marks[d] = clamp(n, lo, hi); } }
  return { marks, star: typeof b.star === 'string' ? b.star : null, own: o && typeof o.d === 'string' && typeof o.n === 'string' && o.n ? { d: o.d, n: o.n.slice(0, cfg.prices.nameMax) } : null };
}
/* (WHY.md) */
function pricey(cfg, built, layout) { const on = onMenu(cfg, built, layout).concat(platesOf(built)), m = layout.board.marks; let n = 0; for (const d of on) n += (m[d] || 0) / cfg.drinks[d].price; return on.length ? n / on.length : 0; }
/* HOW A PRICE SITS WITH A CROWD. (WHY.md) */
export function biteOf(cfg, kind, d, n) { const D = cfg.drinks[d], F = cfg.prices.feel[kind] || {}, l = D.likes && D.likes[kind] || 1; return n / D.price * (F[famOf(cfg, d)] || F.all || 1) / (l > 1 ? Math.sqrt(l) : 1); }
export function priceMood(S, cfg, kind, d) {
  if (!(S.rules > 2)) return priceLevel(S.prices, cfg, d);
  const b = biteOf(cfg, kind, d, S.layout.board.marks[d] || 0), B = cfg.prices.bite, k = b > 0 ? 1 : 0;
  return { orders: k ? 1 / (1 + B.orders * b) : 1 - B.orders * b, tip: k ? 1 / (1 + B.tip * b) : 1 - B.tip * b, patience: 1 - B.patience * b, stars: -B.stars[k] * b, rounds: B.rounds[k] * b };
}
/* (WHY.md) */
function felt(S, cfg, p, d) { const m = priceMood(S, cfg, p.kind, d); p.priceStars = p.priceStars == null ? m.stars : Math.min(p.priceStars, m.stars); return m; }
/* the old rules charged the listed price (WHY.md) */
function platePrice(S, cfg, p, d) { if (!(S.rules > 2)) return [cfg.drinks[d].price, 1]; return [priceOf(S, cfg, d), felt(S, cfg, p, d).tip]; }
/* the groups a pub sells from tonight. (WHY.md) */
export function priceGroupsOpen(cfg, built, layout) { const out = []; for (const d of onMenu(cfg, built, layout)) { const g = priceGroup(cfg, d); if (g && !out.includes(g)) out.push(g); } if (built && built.kitchen && !out.includes('food')) out.push('food'); return out; }
export function priceOf(S, cfg, d) { const D = cfg.drinks[d]; const up = S.green && D.kind === 'beer' ? cfg.events.stpat.beerUp : 0, base = S.rules > 2 ? D.price + up + (S.layout.board.marks[d] || 0) : Math.round((D.price + up) * priceLevel(S.prices, cfg, d).price); return D.kind === 'food' || S.promo.treat || !happyNow(S, cfg) ? base : Math.round(base * cfg.happy.priceMul); }
/* (WHY.md) */
function payTab(S, ctx, p) {
  S.take += p.tab; S.sales += p.tab;
  if (p.tab) fx(S, 'cash', p.x, p.y, '+$' + p.tab, { id: p.id });
  p.tab = 0; p.tip = 0;
}

function stepPatron(S, ctx, p) {
  if (S.rules && stepGuest(S, ctx, p)) return;
  const cfg = ctx.cfg, dt = ctx.dt, map = ctx.map;
  /* TROUBLE: a sloppy patron may start it, one at a time */
  if (p.seat >= 0 && !S.trouble && !p.cut && (S.phase === 'service' || S.phase === 'last') && (p.state === 'want' || p.state === 'drink' || p.state === 'rest')
    && STAGE_N[stageOf(cfg, p.buzz)] >= STAGE_N.sloppy) {
    const T = cfg.trouble, sec = S.staff.find(V => V.role === 'security');
    const ch = T.chancePerS * dt * (T.kind[p.kind] || 1) * (1 + Math.min(T.pushoverMax, S.pushover) * T.pushoverMul) * (sec ? T.securityMul / lean(cfg, sec.st, 'charm') : 1);
    if (rngNext(S) < ch) startTrouble(S, ctx, p);
  }
  if (p.brawlIn > 0) { p.brawlIn -= dt; if (p.brawlIn <= 0 && p.seat >= 0) { brawl(S, ctx, p); return; } }
  /* sober up a little while seated */
  if (p.buzz > 0 && p.seat >= 0) p.buzz = Math.max(0, p.buzz - cfg.buzz.decayPerS * dt);
  switch (p.state) {
    case 'in':
      if (walk(p, 2.1, dt)) { setState(S, p, 'settle', rngRange(S, cfg.patrons.settleS[0], cfg.patrons.settleS[1])); }
      break;
    case 'settle': case 'drink': case 'rest':
      p.t -= dt;
      if (p.t <= 0) {
        if (p.glass) { S.glassAt[p.seat].push(p.glass); p.glass = null; }
        if (S.phase !== 'closing' && wantsMore(S, ctx, p)) orderNext(S, ctx, p);
        else settleUp(S, ctx, p);
      }
      break;
    case 'trouble':
      p.t -= dt;
      if (p.t <= 0) brawl(S, ctx, p);
      break;
    case 'want': {
      let drain = dt * (hosp(S, cfg) ? cfg.me.patience : 1);
      const tp = S.trouble && S.trouble !== p.id ? patronById(S, S.trouble) : null;
      if (tp && tp.seat >= 0 && dist(tp.x, tp.y, p.x, p.y) < cfg.trouble.nearM) drain *= cfg.trouble.nearPatience;
      const seat = ctx.seats[p.seat];
      for (let i = 0; i < ctx.seats.length; i++) {
        const q = S.seats[i] ? S.patrons.find(o => o.id === S.seats[i]) : null;
        if (!q || q === p) continue;
        const o = ctx.seats[i];
        if ((o.x - seat.x) * (o.x - seat.x) + (o.y - seat.y) * (o.y - seat.y) < 2.0 && stageOf(cfg, q.buzz) === 'loud') { drain *= cfg.patrons.kinds[p.kind].hatesLoud || cfg.buzz.loudAnnoys; break; }
      }
      p.pat -= drain;
      if (p.pat <= 0) {
        p.gaveUp = true; S.gaveUp++; say(S, p, pickLine('gaveUp', p.id));
        payTab(S, ctx, p); leave(S, ctx, p);
      }
      break;
    }
    case 'ride':
      walk(p, 1.6, dt);
      break;
    case 'cab':
      walk(p, 1.6, dt);
      p.t -= dt;
      if (p.t <= 0) {
        p.safe = true; S.safe++;
        if (p.ride >= 0 && S.rides[p.ride] === p.id) S.rides[p.ride] = 0;
        p.ride = -1;
        p.path = [[map.doorIn[0], map.doorIn[1]], [map.door[0], map.door[1]]];
        fx(S, 'safe', p.x, p.y, p.bride ? 'The bride got home safe!' : 'Safe home', { id: p.id });
        if (p.bride) S.brideSafe = true;
        setState(S, p, 'out');
        befriend(S, ctx, p);
      }
      break;
    case 'out':
      if (walk(p, 2.1, dt)) finish(S, ctx, p);
      break;
  }
}

/* THE LIVING BAR (WHY.md) */
/* with somebody on Tables, a guest at a table is served where they sit */
export const tableService = (S) => !!S.rules && S.staff.some(V => V.job === 'tables');
const doorOn = (S) => S.staff.some(V => V.job === 'door');
/* somebody on Tables has only so many hands. (WHY.md) */
const served = (S, ctx, i) => ctx.seats[i].kind !== 'stool' && tableService(S) && S.patrons.filter(p => p.state === 'want' && p.place < 0 && p.seat >= 0 && ctx.seats[p.seat].table).length < ctx.cfg.service.perServer * S.staff.filter(V => V.job === 'tables').length;
const sitting = (p) => p.place < 0 && p.spot < 0 && (p.state === 'settle' || p.state === 'drink' || p.state === 'rest');
const between = (S, ab) => rngRange(S, ab[0], ab[1]);
const goHome = (ctx, p) => { const s = ctx.seats[p.seat]; p.path = ctx.way(p.x, p.y, s.x, s.y); };
/* (WHY.md) */
export function standAt(ctx, p) {
  if (p.seat < 0) return null;
  if (p.place >= 0) { const q = ctx.places[p.place]; return p.state === 'want' ? [q.sx, q.sy] : null; }
  if (p.spot >= 0 || p.state === 'in' || p.state === 'up' || p.state === 'carry' || p.state === 'back') return null;
  const s = ctx.seats[p.seat]; return clampRoom(ctx.map, s.serve[0], s.serve[1]);
}
/* (WHY.md) */
function letPlace(S, p) { if (p.place >= 0) { if (S.places[p.place] === p.id) S.places[p.place] = 0; p.place = -1; } }
function letSpot(S, ctx, p) {
  letPlace(S, p); p.wish = null; p.mine = 0;
  if (p.spot >= 0) { const q = ctx.fun[p.spot]; if (S.fun[p.spot] === p.id) S.fun[p.spot] = 0; if (q.seat != null && S.seats[q.seat] === p.id) S.seats[q.seat] = 0; p.spot = -1; }
  if (p.round) {
    for (const o of p.round) { const q = o.id === p.id ? null : patronById(S, o.id); if (q && q.ask === p.id) { q.ask = 0; if (q.state === 'wait') setState(S, q, 'rest', 2); } if (o.cup) { S.waste++; if (o.cup.g) S.bin.push(o.cup.g); } }
    p.round = null;
  }
  if (p.ask) { const r = patronById(S, p.ask); if (r && r.round) r.round = r.round.filter(o => o.id !== p.id); p.ask = 0; }
}
/* (WHY.md) */
function comeIn(S, ctx, got) {
  const D = ctx.map.doorIn;
  for (const q of got) { q.grp = got.length > 1 ? got[0].id : 0; const s = ctx.seats[q.seat]; q.path = q.y < 0 ? [[D[0], D[1]], ...ctx.way(D[0], D[1], s.x, s.y)] : ctx.way(q.x, q.y, s.x, s.y); }
  const p = got[0]; if (p && ctx.seats[p.seat].kind !== 'stool' && !served(S, ctx, p.seat)) order(S, ctx, p);
}
/* READY FOR ANOTHER. (WHY.md) */
function order(S, ctx, p) {
  const cfg = ctx.cfg, seat = ctx.seats[p.seat], d = p.wish || (p.wish = chooseWant(S, ctx, p)), food = isFood(cfg, d), here = seat.kind === 'stool' ? !food : served(S, ctx, p.seat);
  if (here) {
    if (seat.table) for (const q of S.patrons) if (q !== p && q.seat >= 0 && ctx.seats[q.seat].table === seat.table && sitting(q) && q.t <= cfg.service.roundS) { if (q.state === 'drink') q.t = Math.min(q.t, 0.1); else q.t = 0; }
    if (p.treats) roundFor(S, ctx, p, d);
    p.qAt = 0; ask(S, ctx, p, d); return true;
  }
  /* whoever has been looking for a place the longest is next up to it */
  if (!p.qAt) p.qAt = S.tick + 1;
  let k = -1; for (let i = 0; i < ctx.places.length && k < 0; i++) if (!S.places[i] && (ctx.places[i].k === 'win') === food) k = i;
  if (k < 0 || S.patrons.some(q => q !== p && q.qAt && q.qAt < p.qAt && q.t <= 0.2 && sitting(q) && q.wish && isFood(cfg, q.wish) === food)) return false;
  p.qAt = 0;
  if (!food) roundFor(S, ctx, p, d);
  const q = ctx.places[k], was = p.state; S.places[k] = p.id; p.place = k;
  setState(S, p, 'up');
  p.path = was === 'in' && p.y < 0 ? [[ctx.map.doorIn[0], ctx.map.doorIn[1]], ...ctx.way(ctx.map.doorIn[0], ctx.map.doorIn[1], q.x, q.y)] : ctx.way(p.x, p.y, q.x, q.y);
  return true;
}
/* who else is in on it. (WHY.md) */
function roundFor(S, ctx, p, d) {
  const V = ctx.cfg.service, tbl = ctx.seats[p.seat].table, near = (q) => (q.x - p.x) * (q.x - p.x) + (q.y - p.y) * (q.y - p.y);
  if (asksNow(p)) return;
  const free = (q) => q !== p && !(q.ch && !q.ch.done) && q.seat >= 0 && !q.ask && !q.round && !q.cut && q.place < 0 && (sitting(q) && (q.state !== 'drink' || q.t <= V.roundS) || q.state === 'in' && !q.drinks) && STAGE_N[stageOf(ctx.cfg, q.buzz)] < STAGE_N.sloppy;
  let who = [];
  if (p.treats) who = S.patrons.filter(q => free(q) && q.state !== 'in' && near(q) < 30).sort((a, b) => near(a) - near(b) || a.id - b.id).slice(0, p.treats - 1);
  else if (tbl && ctx.seats[p.seat].kind !== 'stool') who = S.patrons.filter(q => free(q) && ctx.seats[q.seat].table === tbl && (q.state === 'in' ? q.grp && q.grp === p.grp : wantsMore(S, ctx, q)));
  if (!who.length) return;
  p.round = [{ id: p.id, d }];
  for (const q of who) {
    let w = chooseWant(S, ctx, q); if (isFood(ctx.cfg, w)) w = q.lastDrink || drinksOnTap(ctx)[0];   // a plate is for whoever goes up for it
    if (q.glass) { S.glassAt[q.seat].push(q.glass); q.glass = null; }
    q.ask = p.id; p.round.push({ id: q.id, d: w }); if (q.state !== 'in') setState(S, q, 'wait');
  }
}
function ask(S, ctx, p, d) {
  p.want = d; p.wish = null; p.mine = 0;
  p.pat = p.patMax * priceMood(S, ctx.cfg, p.kind, d).patience * (asksNow(p) ? ctx.cfg.originals.choice.patience : 1);
  p.taken = !p.round && p.kind === 'regular' && (d === p.lastDrink || (!!p.knows && d === p.usual)) || isFood(ctx.cfg, d) && p.place >= 0 && !!S.hires.cook;
  setState(S, p, 'want');
  if (p.cast && !p.said) { p.said = 1; const c = ctx.cfg.cast.list[p.cast]; if (!p.ci) fx(S, 'say', p.x, p.y, c.say, { id: p.id, cast: p.cast }); }
  else if (p.taken && !isFood(ctx.cfg, d)) say(S, p, pickLine(p.lastDrink ? 'usual' : 'hello', p.id + p.drinks));
}
/* WITH A DRINK IN HAND (WHY.md) */
function pickFun(S, ctx, p) {
  const F = ctx.cfg.fun; if (S.phase !== 'service' || p.stays || p.kind === 'bach' || p.nap || STAGE_N[stageOf(ctx.cfg, p.buzz)] >= STAGE_N.sloppy) return -1;
  const act = S.show && ctx.cfg.acts.kinds[ctx.cfg.acts.who[S.show.id].kind].place, to = p.goes === 'act' ? act : p.goes === 'song' ? act || 'jukebox' : p.goes;
  const free = []; ctx.fun.forEach((q, i) => { if (!S.fun[i] && (q.seat == null || !S.seats[q.seat] && !S.mess[q.seat])) free.push(i); });
  const at = (id) => free.filter(i => ctx.fun[i].id === id);
  if (to) { const l = at(to); return l.length ? l[0] : -1; }
  /* friends go together: a mate who is at something is joined */
  const mate = p.grp ? S.patrons.find(q => q !== p && q.grp === p.grp && q.spot >= 0) : null, with_ = mate ? at(ctx.fun[mate.spot].id) : [];
  const r = rngNext(S), n = rngNext(S); if (!free.length || r >= F.chance) return -1;
  return with_.length ? with_[0] : free[Math.min(free.length - 1, Math.floor(n * free.length))];
}
function takeAway(S, ctx, p) {
  const sip = p.t * (p.slow || 1), k = pickFun(S, ctx, p), away = p.place >= 0; p.sip = sip; p.want = null; p.mine = 0;
  letPlace(S, p);
  if (k < 0) { if (away) { setState(S, p, 'carry'); goHome(ctx, p); } else setState(S, p, 'drink', sip); return; }
  const q = ctx.fun[k]; S.fun[k] = p.id; p.spot = k; if (q.seat != null) S.seats[q.seat] = p.id;
  p.playS = Math.max(Math.min(sip, 45), between(S, ctx.cfg.fun.spots[q.id].s));
  setState(S, p, 'carry'); p.path = ctx.way(p.x, p.y, q.x, q.y);
}
/* a round lands: everyone who asked for one has it in front of them */
function landRound(S, ctx, p) {
  const R = p.round; p.round = null;
  for (const o of R) {
    const q = o.id === p.id ? p : patronById(S, o.id);
    if (!q || q.seat < 0 || q !== p && q.ask !== p.id) { if (o.cup.g) S.bin.push(o.cup.g); continue; }
    q.ask = 0; q.path = q.state === 'in' ? q.path : []; const on = q.state === 'in';
    pourInto(S, ctx, q, o.cup, o.cup.st, p.treats ? p : q);
    if (on) { q.sip = q.t * (q.slow || 1); setState(S, q, 'carry'); } else takeAway(S, ctx, q);
  }
  if (p.toast && !S.toasted) { S.toasted = 1; fx(S, 'moment', p.x, p.y, 'Happy birthday, Bea!'); for (const q of S.patrons) if (q.seat >= 0 && q.grp !== p.grp) q.tip += 1; }
}
/* what this guest is still owed. (WHY.md) */
export function owes(ctx, p) {
  if (p.state !== 'want') return [];
  if (p.round) return p.round.filter(o => !o.cup).map(o => o.d);
  return isFood(ctx.cfg, p.want) ? [] : [STAGE_N[stageOf(ctx.cfg, p.buzz)] >= STAGE_N.sloppy ? 'water' : p.want];
}
/* (WHY.md) */
const party = (S, ctx, p) => { const t = p.place < 0 && p.seat >= 0 && ctx.seats[p.seat].table; return t ? [p, ...S.patrons.filter(q => q !== p && q.seat >= 0 && q.place < 0 && q.state === 'want' && ctx.seats[q.seat].table === t)] : [p]; };
function lacking(S, ctx, P, p) {
  const left = P.tray.map(c => c.d), out = [];
  for (const q of party(S, ctx, p)) if (q.taken && (q === p || !yetToPick(q))) for (const d of owes(ctx, q)) { const i = left.indexOf(d); if (i >= 0) left.splice(i, 1); else out.push(d); }
  return out;
}
const trayFor = (ctx, V) => ctx.cfg.hires[V.role].tray || ctx.cfg.share.tray;
/* (WHY.md) */
function canGive(S, ctx, P, p) {
  const some = party(S, ctx, p).some(q => q.taken && owes(ctx, q).some(d => bestOf(P.tray, d) >= 0)) || p.state === 'want' && !p.round && P.tray.some(c => c.d === p.want);
  return some && (!p.round && party(S, ctx, p).length === 1 || !lacking(S, ctx, P, p).length || P.tray.length >= (P.st ? trayFor(ctx, P) : traySize(ctx.cfg, S.built)));
}
/* HAND IT OVER (WHY.md) */
function give(S, ctx, P, p) {
  if (p.round) {
    let n = 0;
    for (const o of p.round) { if (o.cup) continue; const k = bestOf(P.tray, o.d); if (k < 0) continue; o.cup = P.tray.splice(k, 1)[0]; if (P.st) o.cup.st = P.st; n++; fx(S, 'hand', p.x, p.y, ctx.cfg.drinks[o.d].name, { id: p.id }); }
    if (!n) return false;
    if (p.round.every(o => o.cup)) { letPlace(S, p); p.want = null; p.mine = 0; setState(S, p, 'carry'); goHome(ctx, p); if (S.no % 2 === p.id % 2) say(S, p, pickLine('round', p.id)); }
    else p.pat = Math.max(p.pat, p.patMax * 0.6);
    return true;
  }
  handOver(S, ctx, P, p); after(S, ctx, p); return true;
}
/* they have been handed something: where that sends them */
function after(S, ctx, p) {
  if (p.state === 'drink') { p.mine = 0; takeAway(S, ctx, p); }
  else if (p.state === 'rest' && p.place >= 0) { letPlace(S, p); p.mine = 0; setState(S, p, 'back'); goHome(ctx, p); }
}
function giveAll(S, ctx, P, p) { for (const q of party(S, ctx, p)) if (q.state === 'want' && q.taken && (q === p || !yetToPick(q) && owes(ctx, q).some(d => bestOf(P.tray, d) >= 0))) give(S, ctx, P, q); }
/* the plate is up: they take it from the window themselves */
function eat(S, ctx, p, k) {
  const cfg = ctx.cfg, d = S.kitchen.splice(k, 1)[0].d, D = cfg.drinks[d], tbl = ctx.seats[p.seat].kind !== 'stool', [cost, tm] = platePrice(S, cfg, p, d);
  p.tab += cost; p.tip += cost * tm * cfg.patrons.tipRate * cfg.buzz.tip[stageOf(cfg, p.buzz)] * cfg.patrons.kinds[p.kind].tip * vibeMul(ctx, 'tip') * (tbl ? cfg.tables.tip : 1) * (S.foodMul || 1) * (p.tipUp || 1);
  p.ate = p.fed = true; p.fired = null; p.plateOf = d; S.food++; addBuzz(S, ctx, p, D.buzz);
  if (p.plate) for (const q of S.patrons) if (q.grp === p.grp && q !== p) q.ate = q.fed = true;
  say(S, p, pickLine('food', p.id + S.food)); fx(S, 'serve', p.x, p.y, D.name, { id: p.id, q: 1 });
  letPlace(S, p); p.want = null; p.mine = 0; p.sip = between(S, cfg.patrons.drinkS) * 0.7; setState(S, p, 'carry'); goHome(ctx, p);
}
/* (WHY.md) */
function giveUp(S, ctx, p) {
  say(S, p, pickLine('gaveUp', p.id));
  const all = [p, ...(p.round && !p.treats ? p.round.map(o => patronById(S, o.id)).filter(q => q && q !== p && q.ask === p.id) : [])];
  for (const q of all) { if (q.seat < 0) continue; q.gaveUp = true; S.gaveUp++; payTab(S, ctx, q); leave(S, ctx, q); }
}
/* (WHY.md) */
function stepGuest(S, ctx, p) {
  const st = p.state; if (st === 'trouble' || st === 'ride' || st === 'cab' || st === 'out') return false;
  const cfg = ctx.cfg, dt = ctx.dt, V = cfg.service, late = S.phase === 'closing', on = S.phase === 'service' || S.phase === 'last', stage = stageOf(cfg, p.buzz);
  /* trouble only starts at a seat */
  if (!S.trouble && on && !p.cut && !p.round && p.place < 0 && p.spot < 0 && (st === 'want' || st === 'drink' || st === 'rest') && STAGE_N[stage] >= STAGE_N.sloppy) {
    const T = cfg.trouble, sec = S.staff.find(o => o.job === 'door'), ch = T.chancePerS * dt * (T.kind[p.kind] || 1) * (1 + Math.min(T.pushoverMax, S.pushover) * T.pushoverMul) * (sec ? T.securityMul / lean(cfg, sec.st, 'charm') : 1);
    if (rngNext(S) < ch) { startTrouble(S, ctx, p); return true; }
  }
  if (p.brawlIn > 0) { p.brawlIn -= dt; if (p.brawlIn <= 0) { brawl(S, ctx, p); return true; } }
  if (p.buzz > 0 && st !== 'in') p.buzz = Math.max(0, p.buzz - cfg.buzz.decayPerS * dt);
  const done = () => { if (p.glass) { S.glassAt[p.seat].push(p.glass); p.glass = null; } p.plateOf = null; };
  const next = () => { if (wantsMore(S, ctx, p) && !late) return true; settleUp(S, ctx, p); return false; };
  switch (st) {
    case 'in': if (walk(p, V.walk, dt)) { if (p.ask) setState(S, p, 'wait'); else setState(S, p, 'settle', between(S, cfg.patrons.settleS)); } break;
    case 'settle': case 'rest': p.t -= dt; if (late) settleUp(S, ctx, p); else if (p.t <= 0 && next() && !order(S, ctx, p)) { if (S.tick - p.qAt > p.patMax * V.queue * cfg.tickHz) giveUp(S, ctx, p); else p.t = V.lookS; } break;
    case 'up': if (late) settleUp(S, ctx, p); else if (walk(p, V.walk, dt)) ask(S, ctx, p, p.wish); break;
    case 'wait': { const r = patronById(S, p.ask); if (!r || !r.round) { p.ask = 0; setState(S, p, 'rest', 2); } break; }
    case 'carry':
      if (!walk(p, V.carry, dt)) break;
      if (p.round) { landRound(S, ctx, p); break; }
      if (p.spot >= 0) { setState(S, p, 'play', p.playS); const id = ctx.fun[p.spot].id; if (LINES[id] && (p.id * 5 + S.no) % 4 === 0) say(S, p, pickLine(id, p.id)); break; }
      setState(S, p, 'drink', p.sip); break;
    case 'play': {
      p.t -= dt; if (p.t > 0 && S.phase === 'service') break;
      const id = ctx.fun[p.spot].id, F = cfg.fun; S.take += F.spots[id].coin; S.sales += F.spots[id].coin; S.coins = (S.coins || 0) + F.spots[id].coin; p.tip *= 1 + F.tip; p.plays = (p.plays || 0) + 1;
      if (id === 'pool' && p.cast === 'eddie') { const q = S.patrons.find(o => o !== p && o.spot >= 0 && ctx.fun[o.spot].id === 'pool'); if (q) { q.plan++; say(S, p, 'Lucky shot. Next one\'s on me.'); } }
      letSpot(S, ctx, p); setState(S, p, 'back'); goHome(ctx, p); break;
    }
    case 'back': if (walk(p, V.walk, dt)) { done(); if (next()) setState(S, p, 'rest', between(S, cfg.patrons.restS)); } break;
    case 'drink':
      if (late && p.t > V.drinkUpS) p.t = V.drinkUpS;
      p.t -= dt;
      if (p.fan && S.phase === 'service' && (S.tick - p.since) % 170 === 80) { const won = (p.id + S.no + S.tick / 10 | 0) % 2; say(S, p, pickLine(won ? 'won' : 'lost', p.id + S.tick)); p.cheer = won ? 1 : -1; }
      if (p.t > 0) break;
      done();
      if (p.nap && !late) { setState(S, p, 'nap', between(S, p.nap)); break; }
      if (next()) setState(S, p, 'rest', between(S, cfg.patrons.restS)); break;
    case 'nap': p.t -= dt; if (p.t <= 0 || S.phase !== 'service') settleUp(S, ctx, p); break;
    case 'want': {
      if (late) { settleUp(S, ctx, p); break; }
      const food = isFood(cfg, p.want);
      /* somebody on Tables calls the order in, whoever ends up making it */
      if (!p.taken && p.place < 0 && atTable(ctx, p) && S.tick - p.since > 12 && tableService(S)) p.taken = true;
      if (food && p.place >= 0 && p.taken) { const k = S.kitchen.findIndex(o => o.ready && o.d === p.want && (o.id === p.id || !patronById(S, o.id))); if (k >= 0) { eat(S, ctx, p, k); break; } }
      let drain = dt * (hosp(S, cfg) ? cfg.me.patience : 1) * (p.calm ? 0.2 : 1) * (food && p.fired ? 0.5 : 1);
      const tp = S.trouble && S.trouble !== p.id ? patronById(S, S.trouble) : null; if (tp && tp.seat >= 0 && dist(tp.x, tp.y, p.x, p.y) < cfg.trouble.nearM) drain *= cfg.trouble.nearPatience;
      let loud = 1, tale = 1;
      for (const q of S.patrons) { if (q === p || q.seat < 0 || q.state === 'in') continue; const dd = (q.x - p.x) * (q.x - p.x) + (q.y - p.y) * (q.y - p.y); if (dd < 2 && stageOf(cfg, q.buzz) === 'loud') loud = cfg.patrons.kinds[p.kind].hatesLoud || cfg.buzz.loudAnnoys; if (q.near && dd < 5 && q.place < 0 && q.spot < 0) tale = q.near; }
      p.pat -= drain * loud * tale; if (p.pat <= 0) giveUp(S, ctx, p);
      break;
    }
  }
  return true;
}
/* "And one for yourself". (WHY.md) */
function thanks(S, ctx, p) {
  const Y = ctx.cfg.you, c = p.cast && !p.ci && !p.gaveUp && !p.cut && p.drinks ? ctx.cfg.cast.list[p.cast] : null, k = S.tipMul || 1;
  if (p.gaveUp || p.rude || p.over) return;
  const won = c && c.lucky && (p.id + S.no) % ctx.cfg.cast.luck === 0;
  if (won) { p.tip += ctx.cfg.cast.luckCash / k; fx(S, 'moment', p.x, p.y, 'Lucky Len won! He tips the whole bar.'); }
  if (c && c.gift) p.tip += c.gift / k;
  if (c && c.bye && (won || !c.lucky)) { fx(S, 'say', p.x, p.y, c.bye, { id: p.id, cast: p.cast }); p.thanked = 1; }
  if (p.drinks >= Y.drinks && !p.shortN && (p.id * 7 + S.no * 3) % 10 < Y.of10) { p.tip += Y.cash / k; S.yous++; if (!p.thanked) { p.thanked = 1; fx(S, 'say', p.x, p.y, pickLine('you', p.id + S.no), { id: p.id, you: Y.cash }); } }
}
/* ONE OF THE CAST walks in: their name, their look and their one habit */
export const castLook = (id, k) => { let h = 7 + k * 977; for (let i = 0; i < id.length; i++) h = (Math.imul(h, 31) + id.charCodeAt(i)) >>> 0; return h % 1048576; };
function castAs(S, ctx, p, id, k) {
  const c = ctx.cfg.cast.list[id]; p.cast = id; p.ci = k || 0; p.name = c.names[p.ci] || p.name; p.look = castLook(id, p.ci);
  for (const f of ['goes', 'slow', 'calm', 'near', 'stays', 'nap', 'toast', 'plate', 'fan']) if (c[f]) p[f] = c[f];
  if (c.plan) p.plan = c.plan; if (c.round && !p.ci) p.treats = c.round; p.tipUp = (p.tipUp || 1) * (c.tip || 1);
  if (c.wet && weatherOf(ctx.cfg, S.no, S.seed) !== 'clear') { p.plan += c.wet; p.slow = 1.4; }   // the one guest who minds the weather
  if (!p.ci && !S.cast.includes(id)) S.cast.push(id);
}
function castSeat(S, ctx, id, n) {
  const want = ctx.cfg.cast.list[id].seat, map = ctx.map, open = (i) => !S.seats[i] && !S.mess[i] && !(S.reserved && ctx.seats[i].table === S.reserved); if (!want || want === 'stool') return null;
  if (want === 'two') { const l = []; ctx.seats.forEach((s, i) => { if (s.kind === 'sofa' && open(i)) l.push(i); }); return n === 2 && l.length === 2 ? l : null; }
  const piece = (k) => { const o = ctx.layout.items.find(o => o.id === k); return !o ? null : o.gx != null ? [o.gx + 0.5, o.gy + 0.5] : [(map.spots.find(q => q.id === o.spot) || { x: 7 }).x, 13]; };
  const at = want === 'dog' ? piece('dog') : want === 'fire' ? piece('fireplace') : want === 'tv' ? [map.pads.tv.x, 13.5] : [map.doorIn[0] - 1.5, 0.5]; if (!at) return null;
  let best = -1, bd = 1e9; ctx.seats.forEach((s, i) => { const d = dist(s.x, s.y, at[0], at[1]); if (open(i) && d < bd) { bd = d; best = i; } });
  return best < 0 ? null : [best];
}
function castDrink(S, ctx, p) {
  const c = ctx.cfg.cast.list[p.cast], cfg = ctx.cfg, on = drinkFamilies(ctx).flatMap(f => f.drinks);
  if (c.hard) return on.slice().sort((a, b) => (cfg.drinks[b].recipe || []).length - (cfg.drinks[a].recipe || []).length || cfg.drinks[b].price - cfg.drinks[a].price)[0];
  if (c.local) { const L = drinksOnTap(ctx), t = (d) => { const q = cfg.drinks[d].tags || {}; return (q.dive || 0) * 2 + (q.pub || 0); }; return L.slice().sort((a, b) => t(b) - t(a))[0]; }
  if (c.same) { const q = S.patrons.find(o => o !== p && o.cast === p.cast); return q ? q.wish || q.want || q.lastDrink : null; }
  if (c.plate && ctx.built.kitchen && !p.ate && !p.ci && p.drinks) return ctx.built.boards ? 'charcuterie' : 'fries';
  return null;
}

/* ---------------------------------------------------------------- the player */
function bestOf(tray, d) { let k = -1; for (let i = 0; i < tray.length; i++) if (tray[i].d === d && (k < 0 || tray[i].q > tray[k].q)) k = i; return k; }
function patronById(S, id) { for (const p of S.patrons) if (p.id === id) return p; return null; }
function targetOf(S, ctx, task) {
  const map = ctx.map;
  if (task.k === 'st') { const s = map.stations[task.id]; return s ? [s.x, s.y] : null; }
  if (task.k === 'pad') { const s = map.pads[task.id]; return s ? [s.x, s.y] : null; }
  if (task.k === 'm') { const s = ctx.seats[task.id]; return s && dirty(S, ctx, task.id) ? clampRoom(map, s.serve[0], s.serve[1]) : null; }
  const p = patronById(S, task.id); if (!p) return null;
  if (S.rules && task.verb !== 'cab') {
    const at = standAt(ctx, p); if (!at || task.verb) return at;
    /* (WHY.md) */
    if (p.state !== 'want' || !p.taken || canGive(S, ctx, S.player, p)) return at;
    if (isFood(ctx.cfg, p.want)) return p.fired ? at : [map.stations.pass.x, map.stations.pass.y];
    const d = lacking(S, ctx, S.player, p)[0], q = d && map.stations[stationFor(map, d)]; return q ? [q.x, q.y] : at;
  }
  /* THE USUAL (WHY.md) */
  if (task.k === 'u') { if (!usualUp(p) || p.seat < 0) return null; if (bestOf(S.player.tray, p.want) >= 0) return targetOf(S, ctx, { k: 'p', id: p.id }); const s = map.stations[stationFor(map, p.want)]; return s ? [s.x, s.y] : null; }
  if (task.verb === 'cab') return [map.stations.phone.x, map.stations.phone.y];
  if (p.seat >= 0) { const s = ctx.seats[p.seat]; return clampRoom(map, s.serve[0], s.serve[1]); }
  return null;
}
function stopPour(S, ctx) {
  const P = S.player, cfg = ctx.cfg, po = cfg.pour, st = ctx.map.stations[P.at];
  P.pouring = false;
  const f = P.fill, d = st.drink, D = cfg.drinks[d];
  let q, label, grade, tm, short;
  if (D.recipe) {
    /* A RECIPE (WHY.md) */
    if (f < po.over) {
      const amt = f - P.lvl0;
      if (amt <= 0) return;
      const had = P.parts.find(a => a[0] === P.ing);
      if (had) had[1] += amt; else P.parts.push([P.ing, amt]);
      P.stage = P.parts.length;
      const nx = nextIng(cfg, D, P.parts);
      fx(S, 'pour1', P.x, P.y, nx ? 'Now the ' + cfg.ingredients[nx].name.toLowerCase() + '.' : 'All in. Serve it.', { q: 1 });
      return;
    }
    q = po.q.spilled; label = 'Ran over'; grade = 'spilled'; short = true; tm = po.tip.spilled; S.waste += 1; S.take -= po.wasteCost;
  } else {
    if (f < 0.15) { P.fill = 0; return; }
    if (f >= po.over) { q = po.q.spilled; label = 'Ran over'; S.waste += 1; S.take -= po.wasteCost; }
    else if (f > po.full) { q = po.q.over; label = D.kind === 'beer' ? 'Too much head' : 'Heavy pour'; }
    else if (f >= po.good) { q = po.q.perfect; label = 'Perfect'; }
    else if (f >= po.short) { q = po.q.short; label = 'A bit short'; }
    else { q = po.q.short * 0.6; label = 'Short pour'; }
    short = f < po.good;
    grade = q >= po.q.perfect ? 'perfect' : q >= po.q.over ? 'over' : q >= po.q.short ? 'short' : q >= po.q.spilled ? 'spilled' : 'short';
    tm = po.tip[grade];
  }
  plate(S, ctx, d, q, label, grade, tm, short);
}
/* a recipe served: scored on what went in the glass */
function finishMix(S, ctx) {
  const P = S.player, cfg = ctx.cfg, d = ctx.map.stations[P.at].drink, D = cfg.drinks[d];
  const R = cfg.recipe, q = recipeScore(cfg, D, P.parts).score, short = q < R.good;
  const grade = q >= R.perfect ? 'perfect' : short ? 'short' : 'over';
  const label = (grade === 'perfect' ? 'Spot on. ' : short ? 'Off the recipe. ' : 'Close. ') + Math.round(q * 100) + '%';
  plate(S, ctx, d, q, label, grade, R.tip.min + (R.tip.max - R.tip.min) * clamp((q - R.tip.floor) / (1 - R.tip.floor), 0, 1), short);
}
/* a finished drink goes on the tray */
function plate(S, ctx, d, q, label, grade, tm, short) {
  const P = S.player, cfg = ctx.cfg, po = cfg.pour, D = cfg.drinks[d], f = P.fill;
  if (grade === 'perfect') { S.perfect++; if (S.rules > 8) S.pours = Math.min(cfg.originals.pours, S.pours + 1); }
  /* (WHY.md) */
  S.streak = grade === 'perfect' ? S.streak + 1 : 0;
  S.bestStreak = Math.max(S.bestStreak, S.streak);
  if (grade === 'perfect') tm *= 1 + Math.min(po.tip.streakMax, (S.streak - 1) * po.tip.streakStep);
  const parts = P.parts.map(a => a.slice());
  P.stage = 0; P.parts = []; P.ing = null;
  usedUp(S, D, d);
  S.stock += D.cost || 0;
  /* (WHY.md) */
  const g = P.glass || null; P.glass = null;
  P.tray.push({ d, q, short, tm, g });
  P.lastPour = { d, f, q, label, tick: S.tick, streak: S.streak, tm, parts };
  P.fill = 0;
  if (grade === 'perfect') { P.tray[P.tray.length - 1].pf = 1; if (!D.own) coaster(S, ctx, 'd:' + d); }
  if (S.rules) { fx(S, 'pour', P.x, P.y, label, { q, streak: S.streak, tm }); poured(S, ctx, grade, short); return; }
  /* YOU STAY AT THE STATION. (WHY.md) */
  const from = P.at, A = P.after;
  if (P.tray.length >= traySize(cfg, S.built)) P.at = null;
  fx(S, 'pour', P.x, P.y, label, { q, streak: S.streak, tm });
  /* (WHY.md) */
  if (A && A.at === from && grade !== 'spilled' && !short) {
    P.after = null;
    const task = { k: 'p', id: A.id, verb: null }, p = patronById(S, A.id), tg = usualUp(p) && p.want === d ? targetOf(S, ctx, task) : null;
    if (tg) { P.at = null; P.task = task; P.path = route(ctx.map, P.x, P.y, tg[0], tg[1]); }
  }
}
/* COUNTER SERVICE: a glass is full. (WHY.md) */
function poured(S, ctx, grade, short) {
  const P = S.player, from = P.at, c = P.tray[P.tray.length - 1], wants = (p) => p && p.state === 'want' && p.taken && party(S, ctx, p).some(q => q.taken && owes(ctx, q).includes(c.d)), full = P.tray.length >= traySize(ctx.cfg, S.built);
  const A = P.after && patronById(S, P.after.id), t = wants(A) ? A : S.patrons.filter(p => wants(p) && !inHand(S, ctx, p)).sort((a, b) => a.pat - b.pat || a.id - b.id)[0];
  P.after = null;
  if (!t) { if (full) P.at = null; return; }
  t.mine = S.tick; takeOver(S, t);
  /* (WHY.md) */
  if ((grade === 'spilled' || short) && !full) { P.after = { id: t.id, at: from }; return; }
  const more = lacking(S, ctx, P, t), here = groupOf(ctx.cfg, from);
  if (more.length && !full && more.some(d => groupOf(ctx.cfg, stationFor(ctx.map, d)) === here)) { P.after = { id: t.id, at: from }; return; }
  P.at = null; const task = { k: 'p', id: t.id, verb: null }, tg = targetOf(S, ctx, task);
  if (tg) { P.task = task; P.path = route(ctx.map, P.x, P.y, tg[0], tg[1]); }
}
/* a hire has it: never make another (WHY.md) */
const inHand = (S, ctx, p) => S.staff.some(V => V.claimed.includes(p.id) && (V.pour && owes(ctx, p).includes(V.pour.d) || owes(ctx, p).some(d => bestOf(V.tray, d) >= 0)));
/* (WHY.md) */
function takeOver(S, p) {
  for (const V of S.staff) {
    if (!V.claimed.includes(p.id)) continue; V.claimed = V.claimed.filter(id => id !== p.id);
    for (const j of V.plan.filter(j => j.do === 'pour' && j.for === p.id && !(V.pour && V.plan[0] === j))) V.plan.splice(V.plan.indexOf(j), 1);
    V.plan = V.plan.filter(j => !(j.do === 'serve' && j.id === p.id));
  }
  S.bells = S.bells.filter(id => id !== p.id);
}
/* (WHY.md) */
function meet(S, ctx, id) {
  const P = S.player, p = patronById(S, id), task = { k: 'p', id, verb: null }, tg = p && targetOf(S, ctx, task); if (!tg) return;
  if (dist(P.x, P.y, tg[0], tg[1]) > 0.1) { P.task = task; P.path = route(ctx.map, P.x, P.y, tg[0], tg[1]); return; }
  if (p.state === 'trouble') { S.choice = p.id; return; }
  if (p.place < 0 && standAt(ctx, p) && dist(P.x, P.y, ...standAt(ctx, p)) < 0.1) { P.face = 1; collect(S, ctx, P, p.seat); }
  if (p.state !== 'want') { if (P.tray.some(c => c.d === 'water')) { handOver(S, ctx, P, p); after(S, ctx, p); } return; }
  p.mine = S.tick;
  if (!p.taken) {
    for (const q of party(S, ctx, p)) if (!q.taken) { if (q === p) takeOrder(S, ctx, q); else q.taken = true; q.mine = S.tick; }
    if (isFood(ctx.cfg, p.want)) fireTickets(S, ctx); else if (!yetToPick(p) && canGive(S, ctx, P, p)) giveAll(S, ctx, P, p);   // what you carry for somebody else is not your answer (WHY.md)
    return;
  }
  if (isFood(ctx.cfg, p.want)) { fireTickets(S, ctx); return; }
  if (canGive(S, ctx, P, p)) { giveAll(S, ctx, P, p); return; }
  const d = lacking(S, ctx, P, p)[0]; if (!d) return;
  const st = stationFor(ctx.map, d); arrive(S, ctx, { k: 'st', id: st });
  if (P.at === st) P.after = { id: p.id, at: st }; else if (d === 'water' && P.tray.some(c => c.d === 'water')) meet(S, ctx, id);
}
/* (WHY.md) */
function nextQueued(S, ctx) {
  const P = S.player, Q = P.queue;
  if (!Q || !Q.length) return;
  if (P.task || P.at || P.path.length || P.steer || S.fight || S.choice || P.stun > 0) { if (S.rules && P.at && P.after && !S.fight && !S.choice) return;   /* pouring for somebody: what was tapped next waits until it is handed over */
    if (P.at || S.fight || S.choice || P.stun > 0) P.queue = []; return; }
  while (Q.length) {
    const task = Q.shift(), tg = targetOf(S, ctx, task);
    if (!tg) continue;
    P.task = task; P.path = route(ctx.map, P.x, P.y, tg[0], tg[1]);
    return;
  }
}
function arrive(S, ctx, task) {
  const P = S.player, cfg = ctx.cfg;
  P.after = null;
  if (S.rules && (task.k === 'u' || task.k === 'p' && !task.verb)) { meet(S, ctx, task.id); return; }
  if (task.k === 'u') {
    const p = patronById(S, task.id); if (!usualUp(p)) return;
    /* (WHY.md) */
    if (bestOf(P.tray, p.want) >= 0) {
      const sv = targetOf(S, ctx, { k: 'p', id: p.id });
      if (dist(P.x, P.y, sv[0], sv[1]) < 0.1) { arrive(S, ctx, { k: 'p', id: p.id, verb: null }); return; }
      P.task = { k: 'p', id: p.id, verb: null }; P.path = route(ctx.map, P.x, P.y, sv[0], sv[1]); return;
    }
    const id = stationFor(ctx.map, p.want);
    if (dist(P.x, P.y, ctx.map.stations[id].x, ctx.map.stations[id].y) > 0.1) return;
    arrive(S, ctx, { k: 'st', id });
    if (P.at === id) P.after = { id: p.id, at: id };
    return;
  }
  if (task.k === 'st') {
    const id = task.id;
    if (!stationOpen(ctx, id)) return;
    if (id === 'ice') { if (S.phase === 'open' && !S.iced) { S.iced = true; fx(S, 'note', P.x, P.y, 'Ice is in.'); } return; }
    if (id === 'sign') {
      if (S.phase !== 'open') return;
      if (!S.iced) { fx(S, 'note', P.x, P.y, 'Fill the ice first.'); return; }
      if (agentIn(S)) { fx(S, 'note', P.x, P.y, 'The hiring agent is waiting.'); return; }
      if (S.early) reopen(S, ctx);
      if (S.lab) LAB.opening(S, ctx);
      S.phase = 'service'; S.t = 0;
      fx(S, 'open', P.x, P.y, S.event ? cfg.events[S.event].name + '!' : happyOn(S.promo) ? "We're open. Happy hour!" : "We're open."); return;
    }
    if (id === 'phone') return;
    if (S.phase === 'open' || S.phase === 'closed' || S.phase === 'after') return;
    if (id === 'pass') { atPass(S, ctx, P); return; }
    if (id === 'wash') {
      const r = washerVisit(S, ctx, P);
      fx(S, 'note', P.x, P.y, r.racked ? 'Racked ' + r.racked + ' clean glasses.' + (r.started ? ' Washer\'s running.' : '') : r.started ? 'Washer\'s running.' : r.dropped ? 'Empties in the bin.' : washerBusy(S) ? 'Still washing.' : 'Nothing to wash.');
      return;
    }
    if (P.tray.length >= traySize(cfg, S.built)) { fx(S, 'note', P.x, P.y, 'Tray is full.'); return; }
    if (id === 'sink') { P.tray.push({ d: 'water', q: 1, short: false }); return; }
    P.at = id; P.fill = 0; P.pouring = false; P.face = -1; P.stage = 0; P.parts = []; letGo(P);
    return;
  }
  if (task.k === 'pad') return;
  if (task.k === 'm') { bus(S, ctx, P, task.id); return; }
  const p = patronById(S, task.id); if (!p) return;
  if (task.verb === 'cab') {
    if (p.state === 'ride') {
      setState(S, p, 'cab', cfg.ride.cabS);
      fx(S, 'note', P.x, P.y, 'Cab\'s on the way.');
    }
    return;
  }
  if (p.seat < 0) return;
  P.face = 1;
  const got = collect(S, ctx, P, p.seat);
  if (task.verb === 'glass') { if (got) fx(S, 'note', P.x, P.y, 'Got ' + got + (got === 1 ? ' empty.' : ' empties.')); return; }
  if (p.state === 'trouble') { S.choice = p.id; return; }
  const seated = p.state === 'want' || p.state === 'drink' || p.state === 'settle' || p.state === 'rest';
  if (task.verb === 'cutoff') {
    if (!seated || p.cut) return;
    p.cut = true;
    const stage = stageOf(cfg, p.buzz);
    if (STAGE_N[stage] < STAGE_N.loud) { p.rude = true; say(S, p, pickLine('rude', p.id)); }
    else say(S, p, pickLine('cutoff', p.id));
    if (p.state === 'want') settleUp(S, ctx, p);
    return;
  }
  const tbl = ctx.seats[p.seat].table;
  if (waving(p)) {
    takeOrder(S, ctx, p);
    /* (WHY.md) */
    const sloppy = STAGE_N[stageOf(cfg, p.buzz)] >= STAGE_N.sloppy;
    if (sloppy && !isFood(cfg, p.want) ? bestOf(P.tray, 'water') >= 0 : bestOf(P.tray, p.want) >= 0) handOver(S, ctx, P, p);
    tableToo(S, ctx, P, tbl, p);
    return;
  }
  handOver(S, ctx, P, p);
  tableToo(S, ctx, P, tbl, p);
}
/* ONE VISIT SERVES THE TABLE (WHY.md) */
function tableToo(S, ctx, P, tbl, p) {
  if (!tbl) return;
  for (const q of S.patrons.slice()) {
    if (q === p || q.seat < 0 || ctx.seats[q.seat].table !== tbl) continue;
    if (waving(q)) q.taken = true;
    if (q.state === 'want' && q.taken && bestOf(P.tray, q.want) >= 0) handOver(S, ctx, P, q);
  }
}

/* Hand something on the tray to a patron. (WHY.md) */
function handOver(S, ctx, P, p) {
  const cfg = ctx.cfg;
  const seated = p.state === 'want' || p.state === 'drink' || p.state === 'settle' || p.state === 'rest';
  if (P.tray.some(c => c.d !== EMPTIES)) {
    /* (WHY.md) */
    const sloppy = STAGE_N[stageOf(cfg, p.buzz)] >= STAGE_N.sloppy;
    const mine = p.state === 'want' && p.taken ? bestOf(P.tray, p.want) : -1, water = bestOf(P.tray, 'water');
    /* (WHY.md) */
    const plate = p.fired ? bestOf(P.tray, p.fired) : P.tray.findIndex(c => isFood(cfg, c.d));
    let k;
    if (mine >= 0 && (!sloppy || isFood(cfg, p.want))) k = mine;
    else if (sloppy && seated && plate >= 0) k = plate;
    else if (water >= 0 && seated) k = water;
    else k = mine;
    if (k < 0) { say(S, p, pickLine('wrong', 0)); return true; }
    const c = P.tray[k];
    if (c.d === 'water') {
      if (!seated) return true;
      P.tray.splice(k, 1); S.waters++; p.waters++;
      addBuzz(S, ctx, p, cfg.drinks.water.buzz);
      say(S, p, pickLine('water', p.id + p.waters));
      if (p.state === 'want') { p.want = null; setState(S, p, 'rest', cfg.buzz.waterRestS); }
      return true;
    }
    P.tray.splice(k, 1);
    const stage = stageOf(cfg, p.buzz), D = cfg.drinks[c.d], K = cfg.patrons.kinds[p.kind];
    const atTable = ctx.seats[p.seat].kind !== 'stool';
    if (D.kind === 'food') {
      const [cost, tm] = platePrice(S, cfg, p, c.d);
      p.tab += cost;
      p.tip += cost * tm * cfg.patrons.tipRate * cfg.buzz.tip[stage] * K.tip * vibeMul(ctx, 'tip') * (atTable ? cfg.tables.tip : 1) * (S.foodMul || 1) * (p.tipUp || 1);
      p.ate = true; p.fed = true; p.fired = null; S.food++;
      addBuzz(S, ctx, p, D.buzz);
      say(S, p, pickLine('food', p.id + S.food));
      if (p.state === 'want') { p.want = null; setState(S, p, 'drink', rngRange(S, cfg.patrons.drinkS[0], cfg.patrons.drinkS[1]) * (atTable ? cfg.tables.drinkS : 1)); }
      fx(S, 'serve', p.x, p.y, D.name, { id: p.id, q: 1 });
      return true;
    }
    if (stage === 'sloppy' && rngNext(S) < cfg.buzz.sloppySpill) {
      S.waste++; S.take -= cfg.pour.wasteCost; say(S, p, pickLine('spill', p.id + S.tick));
      fx(S, 'spill', p.x, p.y, 'Spilled', { id: p.id });
      p.pat = Math.max(p.pat, p.patMax * 0.5);
      return true;
    }
    if (STAGE_N[stage] >= STAGE_N.sloppy) { p.over++; S.overServed++; fx(S, 'over', p.x, p.y, 'Over-served', { id: p.id }); }
    pourInto(S, ctx, p, c, P.st, p);
    return true;
  }
  return false;
}
/* the drink is theirs. (WHY.md) */
function pourInto(S, ctx, p, c, st, payer) {
  const cfg = ctx.cfg, stage = stageOf(cfg, p.buzz), D = cfg.drinks[c.d], K = cfg.patrons.kinds[p.kind], atTable = ctx.seats[p.seat].kind !== 'stool';
  const price = priceOf(S, cfg, c.d);
  /* (WHY.md) */
  const mood = felt(S, cfg, p, c.d); p.purse = (p.purse || 0) + mood.rounds;
  payer.tab += price;
  let tipNow = (hosp(S, cfg) ? cfg.me.tip : 1) * price * cfg.patrons.tipRate * (c.tm != null ? c.tm : c.q) * cfg.buzz.tip[stage] * K.tip * upgradeMul(ctx, 'tip') * levelMul(ctx, 'tip') * levelMul(ctx, ctx.seats[p.seat].kind === 'stool' ? 'tipStool' : 'tipTable') * vibeMul(ctx, 'tip') * (ctx.seats[p.seat].kind !== 'stool' ? cfg.tables.tip : 1) * (st ? lean(cfg, st, 'charm') : 1) * (p.tipUp || 1) * (1 + (S.show && S.show.tip || 0)) * (S.rules ? tipMore(S, ctx, p, c, st) : 1) * (mood.tip || 1);
  if (asksNow(p)) tipNow = LAB.answered(S, ctx, p, c.d, price, tipNow);
  if (S.show) S.show.tips = (S.show.tips || 0) + tipNow * (1 - 1 / (1 + S.show.tip));
  payer.tip += tipNow; if (c.pf && p.who) p.perf++;
  p.qSum += c.q; p.qN++; if (c.short) p.shortN++;
  p.drinks++; S.served++; p.lastDrink = c.d; if (D.own && S.lab) LAB.served(S, c);
  if (p.glass) S.glassAt[p.seat].push(p.glass);
  p.glass = c.g || null;
  addBuzz(S, ctx, p, D.buzz * K.buzz * (p.fed ? cfg.food.fedBuzz : 1));
  p.want = null;
  setState(S, p, 'drink', rngRange(S, cfg.patrons.drinkS[0], cfg.patrons.drinkS[1]) * (D.kind === 'shot' ? 0.45 : 1) * (atTable ? cfg.tables.drinkS : 1));
  fx(S, 'serve', p.x, p.y, D.name, { id: p.id, q: c.q, tip: tipNow });
}


/* ---------------------------------------------------------------- bussing */
/* (WHY.md) */
export const EMPTIES = 'empties';
/* (WHY.md) */
export function dirty(S, ctx, i) {
  if (S.mess[i]) return true; if (!S.rules || !S.glassAt[i].length) return false;
  const t = ctx.seats[i].table; let n = 0; for (let j = 0; j < ctx.seats.length; j++) if (j === i || t && ctx.seats[j].table === t) n += S.glassAt[j].length; return n >= ctx.cfg.bus.stack;
}
function bus(S, ctx, P, i) {
  if (!dirty(S, ctx, i)) return false;
  /* counter service. (WHY.md) */
  if (S.rules) {
    if (P.dirty.length >= ctx.cfg.glasses.carry) { if (P === S.player) fx(S, 'note', P.x, P.y, 'Your hands are full. Hit the washer.'); return false; }
    const t = ctx.seats[i].table; for (let j = 0; j < ctx.seats.length; j++) { if (j !== i && !(t && ctx.seats[j].table === t)) continue; if (S.mess[j]) { S.mess[j] = 0; S.bussed++; } P.dirty.push(...S.glassAt[j].splice(0)); }
    scoop(S, ctx, cashSeat(ctx, i)); return true;
  }
  if (P.tray.length + ctx.cfg.bus.slots > traySize(ctx.cfg, S.built)) { fx(S, 'note', P.x, P.y, 'Tray is full.'); return false; }
  /* (WHY.md) */
  const tbl = ctx.seats[i].table, gs = [];
  for (let j = 0; j < ctx.seats.length; j++) {
    if (j !== i && !(tbl && ctx.seats[j].table === tbl && S.mess[j])) continue;
    S.mess[j] = 0; S.bussed++; gs.push(...S.glassAt[j].splice(0));
  }
  scoop(S, ctx, cashSeat(ctx, i));
  for (let k = 0; k < ctx.cfg.bus.slots; k++) P.tray.push({ d: EMPTIES, q: 0, short: false, gs: k ? [] : gs });
  return true;
}
/* THE GLASS WASHER (config `glasses`). (WHY.md) */
export const washerBusy = (S) => S.washer.t > 0;
/* (WHY.md) */
function letGo(P) { if (P.glass) { P.dirty.push(P.glass); P.glass = null; } }
function washerVisit(S, ctx, V) {
  const W = S.washer, cfg = ctx.cfg;
  let racked = 0, dropped = 0, started = 0;
  if (W.ready) { for (const g of W.in) { S.clean[g]++; racked++; } W.in = []; W.ready = false; }
  for (const c of V.tray) if (c.d === EMPTIES) for (const g of c.gs || []) { S.bin.push(g); dropped++; }
  V.tray = V.tray.filter(c => c.d !== EMPTIES);
  dropped += V.dirty.length; S.bin.push(...V.dirty); V.dirty = [];
  if (!W.t && !W.ready && S.bin.length) { W.in = S.bin.splice(0, cfg.glasses.cap); W.t = cfg.glasses.washS / levelMul(ctx, 'wash'); started = W.in.length; }
  return { racked, dropped, started };
}
/* (WHY.md) */
function collect(S, ctx, V, i) {
  const carry = ctx.cfg.glasses.carry, tbl = ctx.seats[i].table; let n = 0;
  for (let j = 0; j < ctx.seats.length; j++) {
    if (j !== i && !(tbl && ctx.seats[j].table === tbl)) continue;
    if (S.mess[j]) continue;
    while (S.glassAt[j].length && V.dirty.length < carry) { V.dirty.push(S.glassAt[j].pop()); n++; }
  }
  return n;
}
/* (WHY.md) */
export function glassesOut(S, g) {
  let n = 0; const P = S.player;
  for (const x of P.dirty) if (x === g) n++;
  for (const c of P.tray) if (c.gs) for (const x of c.gs) if (x === g) n++;
  return n;
}
const seatWorked = (ctx, V, i) => { if (V.both) return true; if (V.job) return V.job === 'buss' || (V.job === 'tables' ? ctx.seats[i].kind !== 'stool' : V.job === 'bar' && ctx.seats[i].kind === 'stool'); const w = ctx.cfg.hires[V.role].works, st = ctx.seats[i]; return w === 'mess' || (w === 'tables' ? st.kind !== 'stool' : w === 'stools' ? st.kind === 'stool' : false); };
/* every hire clears the seats they work. (WHY.md) */
const busses = (ctx, V) => V.job ? V.job === 'buss' : V.role === 'barback' || ctx.cfg.hires[V.role].works === 'tables' || ctx.cfg.hires[V.role].works === 'stools';
export function messCovered(S, ctx, i) { return S.staff.some(V => busses(ctx, V) && seatWorked(ctx, V, i)); }
const speedOf = (ctx, V) => ctx.cfg.hires[V.role].speed * lean(ctx.cfg, V.st, 'speed') * (V.trained && ctx.cfg.train[V.role] ? ctx.cfg.train[V.role].speed : 1);
const pourOf = (ctx, V) => ctx.cfg.hires[V.role].speed * lean(ctx.cfg, V.st, 'skill') * (V.trained && ctx.cfg.train[V.role] ? ctx.cfg.train[V.role].speed : 1);
/* (WHY.md) */
function planBus(S, ctx, V) {
  const taken = new Set(); for (const o of S.staff) if (o !== V) for (const j of o.plan) if (j.do === 'bus') taken.add(j.seat);
  const seats = [];
  for (let i = 0; i < S.mess.length; i++) if (dirty(S, ctx, i) && seatWorked(ctx, V, i) && !taken.has(i) && !(S.rules && seats.some(j => ctx.seats[j].table && ctx.seats[j].table === ctx.seats[i].table))) seats.push(i);
  if (!seats.length) return false;
  const d = (i) => dist(V.x, V.y, ctx.seats[i].serve[0], ctx.seats[i].serve[1]);
  seats.sort((a, b) => d(a) - d(b) || a - b);
  for (const i of seats.slice(0, ctx.cfg.player.tray)) V.plan.push({ do: 'bus', seat: i });
  V.plan.push({ do: 'wash' });
  return true;
}
/* one step of a bussing plan; true while it is busy */
function stepBus(S, ctx, V, j) {
  const map = ctx.map;
  if (j.do === 'bus') {
    const st = ctx.seats[j.seat], sv = clampRoom(map, st.serve[0], st.serve[1]);
    if (!dirty(S, ctx, j.seat) || S.rules && V.dirty.length >= ctx.cfg.glasses.carry) { V.plan.shift(); return true; }
    if (dist(V.x, V.y, sv[0], sv[1]) > 0.05) { V.path = route(map, V.x, V.y, sv[0], sv[1]); return true; }
    bus(S, ctx, V, j.seat); V.plan.shift(); return true;
  }
  if (j.do === 'collect') {
    const st = ctx.seats[j.seat], sv = clampRoom(map, st.serve[0], st.serve[1]);
    if (!S.glassAt[j.seat].length || S.mess[j.seat]) { V.plan.shift(); return true; }
    if (dist(V.x, V.y, sv[0], sv[1]) > 0.05) { V.path = route(map, V.x, V.y, sv[0], sv[1]); return true; }
    collect(S, ctx, V, j.seat); V.plan.shift(); return true;
  }
  if (j.do === 'wash') {
    const sk = map.stations.wash;
    if (dist(V.x, V.y, sk.x, sk.y) > 0.05) { V.path = route(map, V.x, V.y, sk.x, sk.y); return true; }
    washerVisit(S, ctx, V); V.plan.shift(); return true;
  }
  return false;
}
function stepBarback(S, ctx, V) {
  const cfg = ctx.cfg, H = cfg.hires.barback;
  if (S.phase !== 'service' && S.phase !== 'last' && S.phase !== 'closing') return;
  if (V.path.length) { V.walking = true; if (!walk(V, cfg.player.speed * speedOf(ctx, V), ctx.dt)) return; }
  V.walking = false;
  if (V.plan.length) { stepBus(S, ctx, V, V.plan[0]); return; }
  V.think -= ctx.dt; if (V.think > 0) return;
  V.think = H.think / lean(cfg, V.st, 'skill');
  if (planBus(S, ctx, V) || planGlass(S, ctx, V)) return;
  const rest = [1.4, 12.0]; if (dist(V.x, V.y, rest[0], rest[1]) > 0.3) V.path = route(ctx.map, V.x, V.y, rest[0], rest[1]);
}
/* (WHY.md) */
function planGlass(S, ctx, V, only) {
  const W = S.washer;
  if (W.ready || (!W.t && (S.bin.length || V.dirty.length))) { V.plan.push({ do: 'wash' }); return true; }
  const seats = [];
  for (let i = 0; i < S.glassAt.length; i++) if (S.glassAt[i].length && !S.mess[i] && S.seats[i] && (!only || seatWorked(ctx, V, i))) seats.push(i);
  if (!seats.length) return false;
  const d = (i) => dist(V.x, V.y, ctx.seats[i].serve[0], ctx.seats[i].serve[1]);
  seats.sort((a, b) => d(a) - d(b) || a - b);
  let n = V.dirty.length;
  for (const i of seats) { if (n >= ctx.cfg.glasses.carry) break; V.plan.push({ do: 'collect', seat: i }); n += S.glassAt[i].length; }
  V.plan.push({ do: 'wash' });
  return true;
}

/* ---------------------------------------------------------------- the kitchen */
/* (WHY.md) */
function fireTickets(S, ctx) {
  const cfg = ctx.cfg; let n = 0;
  const wants = S.patrons.filter(p => p.seat >= 0 && p.state === 'want' && p.taken && !p.fired && !p.ate &&
    (isFood(cfg, p.want) || !S.rules && STAGE_N[stageOf(cfg, p.buzz)] >= STAGE_N.sloppy)).sort((a, b) => a.pat - b.pat || a.id - b.id);
  for (const p of wants) {
    if (S.kitchen.length >= cfg.food.tickets + (S.rules && S.hires.cook ? cfg.food.cookTickets : 0)) break;
    const d = isFood(cfg, p.want) ? p.want : 'fries';
    S.kitchen.push({ d, t: (cfg.drinks[d].cookS || cfg.food.cookS) / levelMul(ctx, 'cook'), ready: false, id: p.id });
    p.fired = d; n++;
  }
  return n;
}
function atPass(S, ctx, P) {
  const cfg = ctx.cfg; let got = 0;
  for (let i = 0; i < S.kitchen.length && P.tray.length < traySize(cfg, S.built);) {
    if (S.kitchen[i].ready) { P.tray.push({ d: S.kitchen[i].d, q: 1, short: false }); S.kitchen.splice(i, 1); got++; } else i++;
  }
  const fired = fireTickets(S, ctx);
  fx(S, 'note', P.x, P.y, got ? 'Got it.' : fired ? 'Fired. ' + fired + ' on.' : S.kitchen.length ? 'Still cooking.' : 'Nothing to fire.');
}
function stepKitchen(S, ctx) {
  if (S.hires.cook) fireTickets(S, ctx);
  for (const k of S.kitchen) if (!k.ready) { k.t -= ctx.dt * (S.cookMul || 1); if (k.t <= 0) { k.ready = true; fx(S, 'orderup', 1.2, 13, 'Order up! ' + ctx.cfg.drinks[k.d].name + '.'); } }
}

/* (WHY.md) */
const runsTo = (ctx, V, p) => covers(ctx, V, p) || V.job === 'buss' && p.seat >= 0 && !(p.place >= 0) && isTable(ctx, p);
/* a hire's food run. (WHY.md) */
function planFood(S, ctx, V) {
  const cfg = ctx.cfg;
  if (!S.built.kitchen || !ctx.map.stations.pass) return false;
  const up = S.kitchen.some(k => { if (!k.ready) return false; const p = patronById(S, k.id); return !!p && (S.rules ? runsTo(ctx, V, p) && !S.staff.some(o => o !== V && (o.claimed.includes(p.id) || o.plan.some(j => j.do === 'pass'))) : covers(ctx, V, p)); });
  const fire = !S.hires.cook && S.kitchen.length < cfg.food.tickets && S.patrons.some(p => ((S.rules ? runsTo(ctx, V, p) : covers(ctx, V, p)) || S.rules && p.place >= 0 && S.tick - p.since > cfg.share.youS * cfg.tickHz && !(p.mine && S.tick - p.mine < cfg.share.mineS * cfg.tickHz)) && p.state === 'want' && (p.taken || S.rules && p.place >= 0) && !p.fired && !p.ate && isFood(cfg, p.want) && !(S.rules && S.staff.some(o => o !== V && o.plan.some(j => j.do === 'pass'))));
  if (!up && !fire) return false;
  V.plan.push({ do: 'pass' });
  return true;
}

/* ---------------------------------------------------------------- the hires */
/* (WHY.md) */
const isTable = (ctx, p) => p.seat >= 0 && ctx.seats[p.seat].kind !== 'stool';
export function covers(ctx, V, p) { if (V.job) return p.seat >= 0 && !(p.place >= 0) && !(p.spot >= 0) && (V.job === 'tables' ? isTable(ctx, p) : V.job === 'bar' && !isTable(ctx, p)); const w = ctx.cfg.hires[V.role].works; return p.seat >= 0 && (w === 'tables' ? isTable(ctx, p) : w === 'stools' ? !isTable(ctx, p) : false); }
/* where a drink is poured: the line it is on tonight */
/* the two lines at the rail for a drink that is not on the menu (WHY.md) */
const SPARE = ['bc0', 'bc1'];
function spareLines(S, ctx) { const st = ctx.map.stations; for (const l of SPARE) if (st[l] && S.player.at !== l && !S.patrons.some(p => p.state === 'want' && p.want === st[l].drink)) delete st[l]; }
function stationFor(map, d) { if (d === 'water') return 'sink'; for (const id in map.stations) if (map.stations[id].drink === d) return id; return 'sink'; }
function pourTime(cfg, d, H) {
  const D = cfg.drinks[d], rec = recipeOf(cfg, D);
  if (D.kind === 'water') return D.fillS / H.speed;
  if (!rec) return D.fillS * cfg.pour.good / H.speed;
  let t = 0, at = 0; for (const st of rec) { t += (st.to - at) / cfg.ingredients[st.ing].rate; at = st.to; }
  return t / H.speed;
}
/* YOUR STAFF ON ONE FLOOR WITH YOU. (WHY.md) */
function stepCrew(S, ctx, V) {
  if (S.phase !== 'service' && S.phase !== 'last' && S.phase !== 'closing') return;
  if (V.job === 'door') { stepSecurity(S, ctx, V); return; }
  const cfg = ctx.cfg, H = cfg.hires[V.role], G = cfg.share, dt = ctx.dt, map = ctx.map, pours = H.pourQ != null;
  if (V.path.length) { V.walking = true; if (!walk(V, cfg.player.speed * speedOf(ctx, V), dt)) return; }
  V.walking = false;
  if (V.pour) {
    V.pour.t -= dt; if (V.pour.t > 0) return;
    S.stock += cfg.drinks[V.pour.d].cost || 0; usedUp(S, cfg.drinks[V.pour.d], V.pour.d);
    V.tray.push({ d: V.pour.d, q: V.pour.d === 'water' ? 1 : Math.min(1, H.pourQ * lean(cfg, V.st, 'skill')), short: false, g: V.pour.g, tm: G.pourTip * Math.min(1, H.pourQ * lean(cfg, V.st, 'skill')) });
    V.pour = null; V.plan.shift();
  }
  const j = V.plan[0];
  if (j && (j.do === 'bus' || j.do === 'wash' || j.do === 'collect')) { stepBus(S, ctx, V, j); return; }
  if (!j) { V.claimed = []; crewPlan(S, ctx, V, pours); return; }
  const at = (x, y) => { if (dist(V.x, V.y, x, y) <= 0.05) return true; V.path = route(map, V.x, V.y, x, y); return false; };
  if (j.do === 'pass') {
    const st = map.stations.pass; if (!at(st.x, st.y)) return; V.plan.shift();
    const got = [];
    for (let i = 0; i < S.kitchen.length && V.tray.length < trayFor(ctx, V);) { const k = S.kitchen[i], p = patronById(S, k.id); if (k.ready && p && runsTo(ctx, V, p)) { V.tray.push({ d: k.d, q: 1, short: false }); S.kitchen.splice(i, 1); got.push(p.id); } else i++; }
    for (const p of S.patrons) if (p.state === 'want' && !p.taken && p.place >= 0 && isFood(cfg, p.want)) p.taken = true;
    fireTickets(S, ctx); for (const id of got) V.plan.push({ do: 'serve', id }); V.claimed = got; return;
  }
  if (j.do === 'pour') {
    const g = glassFor(cfg, cfg.drinks[j.d]);
    if (g && S.clean[g] <= 0) { if (!j.washed) { j.washed = true; V.plan.unshift({ do: 'wash' }); return; } V.plan.shift(); return; }
    const st = map.stations[stationFor(map, j.d)]; if (!at(st.x, st.y)) return;
    if (g) S.clean[g]--; V.pour = { d: j.d, g, t: pourTime(cfg, j.d, { speed: pourOf(ctx, V) }) }; return;
  }
  const p = patronById(S, j.id), sv = p && (p.state === 'want' || p.fired) ? standAt(ctx, p) : null;
  if (!sv) { V.plan.shift(); V.claimed = V.claimed.filter(id => id !== j.id); return; }
  if (!at(sv[0], sv[1])) return;
  V.plan.shift(); V.claimed = V.claimed.filter(id => id !== j.id);
  if (p.place < 0) collect(S, ctx, V, p.seat);
  if (V.tray.length) give(S, ctx, V, p);
}
/* a guest who left it to you, and has nothing yet */
/* they left it to you, something in the book suits them, and you have not picked */
const yetToPick = (p) => asksNow(p) && !p.ch.d && !!p.ch.best;
export const asksNow = (p) => !!p && !!p.ch && !p.ch.reg && !p.ch.done;
/* somebody who left it to you: the crew wait a while for you to pick */
const yoursToPick = (S, cfg, p) => !!asksNow(p) && !p.ch.d && S.tick - p.since < cfg.originals.choice.staffS * cfg.tickHz;
function crewPlan(S, ctx, V, pours) {
  const cfg = ctx.cfg, G = cfg.share, H = cfg.hires[V.role], map = ctx.map, hz = cfg.tickHz, room = trayFor(ctx, V);
  const taken = new Set(); for (const o of S.staff) if (o !== V) for (const id of o.claimed) taken.add(id);
  const mine = (p) => p.mine && S.tick - p.mine < G.mineS * hz || yoursToPick(S, cfg, p), asks = (p) => p.state === 'want' && !taken.has(p.id) && standAt(ctx, p);
  /* a drink nobody took after all: whoever else wants one has it */
  if (V.tray.length) {
    const q = S.patrons.filter(p => asks(p) && p.taken && owes(ctx, p).some(d => bestOf(V.tray, d) >= 0)).sort((a, b) => a.pat - b.pat || a.id - b.id)[0];
    if (q) { V.plan.push({ do: 'serve', id: q.id }); V.claimed = [q.id]; return; }
    for (const c of V.tray) if (c.d !== 'water') { S.waste++; S.take -= isFood(cfg, c.d) ? cfg.food.wasteCost : cfg.pour.wasteCost; if (c.g) V.dirty.push(c.g); } V.tray = [];
  }
  const buss = V.job === 'buss', other = S.staff.some(o => o !== V && o.job === 'buss');
  if (V.dirty.length >= (buss ? cfg.glasses.carry : 1) || V.dirty.length && !buss) { V.plan.push({ do: 'wash' }); return; }
  V.think -= ctx.dt; if (V.think > 0) return; V.think = H.think / lean(cfg, V.st, 'skill');
  const round = (is) => {
    const left = { ...S.clean }, wants = [], pour = [];
    for (const p of S.patrons.filter(p => asks(p) && !isFood(cfg, p.want) && !p.fired && is(p)).sort((a, b) => a.pat - b.pat || a.id - b.id)) {
      const need = owes(ctx, p).filter(d => { const g = glassFor(cfg, cfg.drinks[d]); if (!g) return true; if (left[g] <= 0) return false; left[g]--; return true; }).slice(0, room - pour.length);
      if (!need.length) continue; wants.push(p); for (const d of need) pour.push({ do: 'pour', d, for: p.id }); if (pour.length >= room) break;
    }
    if (!wants.length) return false;
    for (const p of wants) p.taken = true;
    V.plan.push(...pour, ...wants.map(p => ({ do: 'serve', id: p.id }))); V.claimed = wants.map(p => p.id); return true;
  };
  if (pours) {
    S.bells = S.bells.filter(id => { const p = patronById(S, id); return p && p.state === 'want' && !taken.has(id); });
    if (S.bells.length) { const id = S.bells.shift(), p = patronById(S, id); if (isFood(cfg, p.want)) { V.plan.push({ do: 'pass' }); V.claimed = [id]; return; } if (round(q => q.id === id)) return; }
    if (buss ? false : planFood(S, ctx, V)) return;
    if (!buss && round(p => covers(ctx, V, p) && !mine(p))) return;
    /* (WHY.md) */
    if ((!buss || V.both) && round(p => !covers(ctx, V, p) && !mine(p) && S.tick - p.since > G.youS * hz)) return;
  }
  /* whoever is bussing runs the plates out to the tables too */
  if (buss && tableService(S) && planFood(S, ctx, V)) return;
  if (buss || V.both || !other) { if (planBus(S, ctx, V) || planGlass(S, ctx, V, !buss)) return; }
  else if (V.dirty.length) { V.plan.push({ do: 'wash' }); return; }
  const two = H.same ? 0.9 : 0, rest = V.job === 'bar' ? [1.5, 9.6 - two] : buss ? [1.4, 12.0 - two * 0.7] : [3.6 + two, map.counter.y0 - 0.65];
  if (dist(V.x, V.y, rest[0], rest[1]) > 0.3) V.path = route(map, V.x, V.y, rest[0], rest[1]);
}
function stepHire(S, ctx, V) {
  const cfg = ctx.cfg, H = cfg.hires[V.role], dt = ctx.dt, map = ctx.map;
  if (S.phase !== 'service' && S.phase !== 'last' && S.phase !== 'closing') return;
  if (V.path.length) { V.walking = true; if (!walk(V, cfg.player.speed * speedOf(ctx, V), dt)) return; }
  V.walking = false;
  if (V.plan[0] && (V.plan[0].do === 'bus' || V.plan[0].do === 'wash' || V.plan[0].do === 'collect')) { stepBus(S, ctx, V, V.plan[0]); return; }
  if (V.pour) {
    V.pour.t -= dt;
    if (V.pour.t > 0) return;
    S.stock += cfg.drinks[V.pour.d].cost || 0;
    usedUp(S, cfg.drinks[V.pour.d], V.pour.d);
    V.tray.push({ d: V.pour.d, q: V.pour.d === 'water' ? 1 : Math.min(1, H.pourQ * lean(cfg, V.st, 'skill')), short: false, g: V.pour.g });
    V.pour = null; V.plan.shift();
  }
  const job = V.plan[0];
  if (!job) {
    V.claimed = [];
    if (V.tray.length) { for (const c of V.tray) if (c.d !== 'water' && c.d !== EMPTIES) { S.waste++; S.take -= cfg.pour.wasteCost; if (c.g) V.dirty.push(c.g); } V.tray = V.tray.filter(c => c.d === EMPTIES); }
    if (V.dirty.length || V.tray.length) { V.plan.push({ do: 'wash' }); return; }
    V.think -= dt; if (V.think > 0) return;
    V.think = H.think / lean(cfg, V.st, 'skill');
    const taken = new Set(); for (const o of S.staff) if (o !== V) for (const id of o.claimed) taken.add(id);
    /* (WHY.md) */
    for (const p of S.patrons) if (p.state === 'want' && !p.taken && covers(ctx, V, p)) p.taken = true;
    /* a plate that is up goes out first: it is hot, and it sobers */
    if (planFood(S, ctx, V)) return;
    /* (WHY.md) */
    const round = (mine) => {
      const cand = S.patrons.filter(p => mine(p) && p.state === 'want' && p.taken && !isFood(cfg, p.want) && !p.fired && !taken.has(p.id))
        .sort((a, b) => a.pat - b.pat || a.id - b.id);
      const left = { ...S.clean }, wants = [], drinks = [];
      for (const p of cand) {
        if (wants.length >= cfg.player.tray) break;
        const d = STAGE_N[stageOf(cfg, p.buzz)] >= STAGE_N.sloppy ? 'water' : p.want, g = glassFor(cfg, cfg.drinks[d]);
        if (g) { if (left[g] <= 0) continue; left[g]--; }
        wants.push(p); drinks.push(d);
      }
      if (!wants.length) return false;
      for (const d of drinks) V.plan.push({ do: 'pour', d });
      for (const p of wants) V.plan.push({ do: 'serve', id: p.id });
      V.claimed = wants.map(p => p.id);
      return true;
    };
    if (round(p => covers(ctx, V, p))) { /* their own seats first */ }
    /* (WHY.md) */
    else if (planBus(S, ctx, V) || planGlass(S, ctx, V, true)) return;
    /* (WHY.md) */
    else if (round(p => p.seat >= 0 && S.staff.some(o => o !== V && covers(ctx, o, p)))) { /* helping */ }
    else {
      const two = H.same ? 0.9 : 0, rest = (H.same || V.role) === 'bartender' ? [1.5, 9.6 - two] : [3.6 + two, map.counter.y0 - 0.65];
      if (dist(V.x, V.y, rest[0], rest[1]) > 0.3) { V.path = route(map, V.x, V.y, rest[0], rest[1]); }
      return;
    }
  }
  const j = V.plan[0];
  if (j.do === 'pass') {
    /* (WHY.md) */
    const st = map.stations.pass;
    if (dist(V.x, V.y, st.x, st.y) > 0.05) { V.path = route(map, V.x, V.y, st.x, st.y); return; }
    V.plan.shift();
    const got = [];
    for (let i = 0; i < S.kitchen.length && V.tray.length < cfg.player.tray;) {
      const k = S.kitchen[i], p = patronById(S, k.id);
      if (k.ready && p && covers(ctx, V, p)) { V.tray.push({ d: k.d, q: 1, short: false }); S.kitchen.splice(i, 1); got.push(p.id); } else i++;
    }
    fireTickets(S, ctx);
    for (const id of got) V.plan.push({ do: 'serve', id });
    V.claimed = got;
    return;
  }
  if (j.do === 'pour') {
    /* (WHY.md) */
    const g = glassFor(cfg, cfg.drinks[j.d]);
    if (g && S.clean[g] <= 0) {
      if (!j.washed) { j.washed = true; V.plan.unshift({ do: 'wash' }); return; }
      V.plan = []; V.claimed = []; return;
    }
    const st = map.stations[stationFor(map, j.d)];
    if (dist(V.x, V.y, st.x, st.y) > 0.05) { V.path = route(map, V.x, V.y, st.x, st.y); return; }
    if (g) S.clean[g]--;
    /* skill pours, speed walks (WHY.md) */
    V.pour = { d: j.d, g, t: pourTime(cfg, j.d, { speed: pourOf(ctx, V) }) };
    return;
  }
  const p = patronById(S, j.id);
  if (!p || p.seat < 0) { V.plan.shift(); return; }
  const sv = clampRoom(map, ctx.seats[p.seat].serve[0], ctx.seats[p.seat].serve[1]);
  if (dist(V.x, V.y, sv[0], sv[1]) > 0.05) { V.path = route(map, V.x, V.y, sv[0], sv[1]); return; }
  V.plan.shift();
  collect(S, ctx, V, p.seat);
  handOver(S, ctx, V, p);
}

/* ---------------------------------------------------------------- trouble */
function startTrouble(S, ctx, p) {
  S.trouble = p.id; p.want = null; p.troubled = true;
  setState(S, p, 'trouble', ctx.cfg.trouble.fuseS);
  say(S, p, pickLine('trouble', p.id + S.tick));
  fx(S, 'trouble', p.x, p.y, p.name + ' is starting trouble!', { id: p.id });
}
function endTrouble(S, p) { if (S.trouble === p.id) S.trouble = 0; if (S.choice === p.id) S.choice = 0; }
/* never a drunk drive home (WHY.md) */
function walkOut(S, ctx, p, line) {
  endTrouble(S, p); p.brawlIn = 0; p.thrown = true;
  if (line) say(S, p, pickLine(line, p.id));
  payTab(S, ctx, p); leave(S, ctx, p);
}
function brawl(S, ctx, p) {
  const T = ctx.cfg.trouble;
  /* nobody to brawl with (WHY.md) */
  if (!S.patrons.some(q => q !== p && q.seat >= 0)) {
    fx(S, 'note', p.x, p.y, 'Nobody to fight. ' + p.name + ' storms out.');
    walkOut(S, ctx, p, null); return;
  }
  S.brawls++; S.take -= T.brawlCost; S.waste += T.brawlWaste;
  fx(S, 'brawl', p.x, p.y, 'A brawl broke out!', { id: p.id });
  /* the nearest few have had enough */
  const near = S.patrons.filter(q => q !== p && q.seat >= 0 && q.state !== 'trouble').sort((a, b) => dist(a.x, a.y, p.x, p.y) - dist(b.x, b.y, p.x, p.y) || a.id - b.id).slice(0, T.brawlLeave);
  for (const q of near) { q.brawled = true; payTab(S, ctx, q); leave(S, ctx, q); }
  p.brawled = true;
  walkOut(S, ctx, p, null);
}
/* (WHY.md) */
function stepSecurity(S, ctx, V) {
  const cfg = ctx.cfg, H = cfg.hires.security, dt = ctx.dt, map = ctx.map;
  if (S.phase !== 'service' && S.phase !== 'last' && S.phase !== 'closing') return;
  if (V.path.length) { V.walking = true; if (!walk(V, cfg.player.speed * H.speed * lean(cfg, V.st, 'speed'), dt)) return; }
  V.walking = false;
  const p = S.trouble ? patronById(S, S.trouble) : null;
  if (p && p.seat >= 0) {
    const sv = clampRoom(map, ctx.seats[p.seat].serve[0], ctx.seats[p.seat].serve[1]);
    if (dist(V.x, V.y, sv[0], sv[1]) > 0.05) { V.path = route(map, V.x, V.y, sv[0], sv[1]); return; }
    S.kicked++; fx(S, 'note', V.x, V.y, (S.rules ? V.name || 'The door' : 'Security') + ' walked ' + p.name + ' out.');
    walkOut(S, ctx, p, 'kicked');
    return;
  }
  /* and on the new rules the door calls the cabs */
  if (S.rules) { const q = S.patrons.find(o => o.state === 'ride' && !o.path.length); if (q) { setState(S, q, 'cab', cfg.ride.cabS); return; } }
  if (dist(V.x, V.y, 5.0, 1.8) > 0.3) V.path = route(map, V.x, V.y, 5.0, 1.8);
}

/* (WHY.md) */
function clockIn(S, cfg, role) {
  const h = cfg.hires[role], base = h.same || role;
  if (S.rules && base === 'security' && !S.door.includes(S.day)) return;   // the door is paid for the nights it is ticked
  S.wages += payOf(S, cfg, role);
  if (!h.works) return;
  const at = base === 'bartender' ? [1.4, 10.5] : base === 'security' ? [5.0, 1.8] : base === 'barback' ? [1.4, 12.0] : [1.4, 6.0];
  const c = S.crew[role], off = h.same ? 0.9 : 0;
  S.staff.push({ role, trained: S.hires[role] > 1, name: c ? c.name : null, look: c ? c.look : null, st: statsOf(S, cfg, role), x: at[0], y: at[1] - off, face: 1, path: [], tray: [], plan: [], t: 0, pour: null, walking: false, think: 0, claimed: [], dirty: [], ...(S.rules ? { job: jobFor(cfg, S.jobs, role) } : {}), ...((careerOf(S, cfg, role) || {}).both ? { both: 1 } : {}) });
}
/* (WHY.md) */
export function canHire(S, cfg, role) {
  const h = cfg.hires[role];
  if (!h || S.hires[role] || (h.same && !S.hires[h.same]) || (h.chapter || 1) > S.chapter || (h.needs && !S.built[h.needs])) return false;
  return !(h.unlock && unlockMiss(cfg, h, unlockInfo(cfg, played(S), S.built, S.hires, S.layout)));
}
/* the job an ad for this role fills next. (WHY.md) */
export const jobOf = (cfg, role) => (cfg.hires[role] && cfg.hires[role].same) || role;
export function slotFor(S, cfg, role) {
  const base = jobOf(cfg, role);
  return Object.keys(cfg.hires).find(k => jobOf(cfg, k) === base && canHire(S, cfg, k)) || null;
}
/* (WHY.md) */
export const agentIn = (S) => S.phase === 'open' && !!S.applicants && !!S.applicants.agent;
/* ---------------------------------------------------------------- after hours: the room */
export function ownsStyle(S, cfg, surface, id) {
  const st = cfg.styles[surface] && cfg.styles[surface][id];
  if (!st) return false;
  if (st.cost === 0 && !st.unlock) return true;
  if (st.unlock) return S.feats.includes(st.unlock);
  return S.layout.owned.includes(surface + ':' + id);
}
/* (WHY.md) */
export function ownsWear(S, cfg, part, id) {
  const w = cfg.wardrobe[part] && cfg.wardrobe[part][id];
  if (!w) return false;
  if (w.unlock) return S.feats.includes(w.unlock);
  if (w.gift) return S.layout.owned.includes('me:' + part + ':' + id);
  return w.cost === 0 || S.layout.owned.includes('me:' + part + ':' + id);
}
export function itemUnlocked(S, cfg, id) { const d = cfg.items[id]; return !!d && !d.given && (!d.unlock || S.feats.includes(d.unlock)) && (!d.flag || !!S.flags[d.flag]) && (d.chapter || 1) <= S.chapter; }
export function liveMap(S) { return buildMap(S.layout); }
/* FINISHES (WHY.md) */
export const finishOk = (def, f) => !!(def && def.styles && Object.prototype.hasOwnProperty.call(def.styles, f));
export const finishOf = (def, it) => (!def || !def.styles ? null : finishOk(def, it && it.fin) ? it.fin : Object.keys(def.styles)[0]);
export const isAway = (L, id) => (L.away || []).some(o => o.id === id);
/* (WHY.md) */
function wearFin(L, def, it, back, fin) { const f = fin != null ? fin : back >= 0 ? L.away[back].fin : null; if (back >= 0) { if (L.away[back].called) it.called = L.away[back].called; if (def.pet && L.away[back].fin) it.fin = L.away[back].fin; else if (f) it.fin = f; L.away.splice(back, 1); } else if (f) it.fin = f; }
function putAway(L, it) { L.items.splice(L.items.indexOf(it), 1); L.away.push({ id: it.id, ...(it.fin ? { fin: it.fin } : {}), ...(it.called ? { called: it.called } : {}) }); }

/* A NAME A PLAYER TYPED. (WHY.md) */
export const NAME_MAX = 18;
/* and one we will not put up. (WHY.md) */
export const nameOk = (t) => !badName(t) && !badName(cleanName(t));
export const cleanName = (t, max) => String(t || '').replace(/[^A-Za-z0-9 '&.!]/g, '').replace(/\s+/g, ' ').trim().slice(0, max || NAME_MAX);
function decorate(S, ctx, name, a, b, c, d, e) {
  const cfg = ctx.cfg, L = S.layout;
  const pay = (cost) => { if (cashNow(S) < cost) return false; S.spent += cost; return true; };
  switch (name) {
    case 'expand': {
      const e = cfg.expand[a];
      if (!e || L[a] || (e.needs && !L[e.needs]) || !pay(e.cost)) return false;
      /* (WHY.md) */
      if (a === 'wide2' && L.patio) { const edge = buildMap(L).w; for (const it of L.items) if (it.gx != null && it.gx > edge) it.gx += 4; }
      L[a] = 1; S.bought.push(a);
      fx(S, 'built', 6, 7, e.name, { id: a, room: true });
      return true;
    }
    case 'level': {
      /* (WHY.md) */
      if (levelBlock(cfg, L, S.built, S.chapter, a)) return false;
      const lv = pieceLevel(L, a), cost = levelCost(cfg, a, lv);
      if (!pay(cost)) return false;
      L.lv = { ...(L.lv || {}), [a]: lv + 1 };
      fx(S, 'leveled', 6, 7, cfg.upgrade.pieces[a].name, { id: a, lv: lv + 1, tier: levelTier(cfg, lv + 1) });
      return true;
    }
    case 'style': {
      const st = cfg.styles[a] && cfg.styles[a][b];
      if (!st || L.styles[a] === b) return false;
      if (st.unlock && !S.feats.includes(st.unlock)) return false;
      if (!ownsStyle(S, cfg, a, b)) { if (!pay(st.cost)) return false; L.owned.push(a + ':' + b); }
      L.styles[a] = b;
      fx(S, 'styled', 6, 7, st.name, { surface: a });
      return true;
    }
    case 'wear': {
      const w = cfg.wardrobe[a] && cfg.wardrobe[a][b];
      if (!w || a === 'order' || a === 'names' || (L.me || {})[a] === b) return false;
      if (w.unlock && !S.feats.includes(w.unlock)) return false;
      if (!ownsWear(S, cfg, a, b)) { if (w.gift || !pay(w.cost)) return false; L.owned.push('me:' + a + ':' + b); }
      L.me = { ...(L.me || {}), [a]: b };
      fx(S, 'styled', 6, 7, w.name, { surface: 'me' });
      return true;
    }
    case 'place': case 'hang': {
      const def = cfg.items[a], back = L.away.findIndex(o => o.id === a && (!def || !def.given || (name === 'hang' ? d : e) == null || o.fin === (name === 'hang' ? d : e)));   // a photo is asked for by who is in it
      if (!def || back < 0 && !itemUnlocked(S, cfg, a)) return false;
      if (def.max && L.items.filter(o => o.id === a).length >= def.max) return false;
      const map = buildMap(L);
      const why = name === 'place' ? canPlace(map, L, cfg, a, b, c, d ? 1 : 0) : canHang(map, L, cfg, a, b, c);
      const fin = name === 'place' ? e : d;
      if (why || fin != null && !finishOk(def, fin) || !(back >= 0 || pay(def.cost))) return false;
      const it = name === 'place' ? { uid: L.nextUid++, id: a, gx: b, gy: c, rot: d ? 1 : 0 } : { uid: L.nextUid++, id: a, wall: b, at: c };
      wearFin(L, def, it, back, fin);
      L.items.push(it);
      fx(S, 'placed', 6, 7, def.name, { uid: it.uid });
      return true;
    }
    case 'stand': {
      /* A BIG PIECE IN ITS SPOT (WHY.md) */
      const def = cfg.items[a], back = L.away.findIndex(o => o.id === a), map = buildMap(L);
      if (!def || back < 0 && !itemUnlocked(S, cfg, a) || L.items.some(o => o.id === a) || canSpot(map, cfg, a, b) || c != null && !finishOk(def, c)) return false;
      const along = shuffleWall(map, L, cfg, def, b); if (!along) return false;
      const was = L.items.find(o => o.spot === b); if (was && !cfg.items[was.id]) return false;
      if (back < 0 && !pay(def.cost)) return false;
      const it = { uid: L.nextUid++, id: a, spot: b }; wearFin(L, def, it, back, c);
      if (was) putAway(L, was);
      for (const [o, wall, at] of along) { o.wall = wall; o.at = at; }
      L.items.push(it);
      fx(S, 'placed', 6, 7, def.name, { uid: it.uid });
      return true;
    }
    case 'restyle': {
      /* free, and as often as you like. The dog is the dog it is. */
      const it = L.items.find(o => o.uid === a), def = it && cfg.items[it.id];
      if (!def || def.pet || def.given || !finishOk(def, b) || finishOf(def, it) === b) return false;
      it.fin = b; fx(S, 'styled', 6, 7, def.name, { uid: it.uid });
      return true;
    }
    case 'stow': {
      /* (WHY.md) */
      const it = L.items.find(o => o.uid === a), def = it && cfg.items[it.id];
      if (!def || !(def.spot || def.pet || def.given)) return false;
      putAway(L, it); return true;
    }
    case 'move': {
      const it = L.items.find(o => o.uid === a); if (!it || !cfg.items[it.id]) return false;
      const map = buildMap(L);
      if (it.spot) {
        /* to another spot: what stands there takes this one */
        if (it.spot === b || canSpot(map, cfg, it.id, b)) return false;
        const o = L.items.find(q => q.spot === b); if (o && !cfg.items[o.id]) return false;
        const from = it.spot, undo = L.items.map(q => ({ ...q }));
        it.spot = b; if (o) o.spot = from;
        for (const q of [it, o]) { if (!q) continue; const along = shuffleWall(map, L, cfg, cfg.items[q.id], q.spot); if (!along) { L.items = undo; return false; } for (const [h, wall, at] of along) { h.wall = wall; h.at = at; } }
        fx(S, 'placed', 6, 7, cfg.items[it.id].name, { uid: it.uid });
        return true;
      }
      if (it.gx != null) { if (canPlace(map, L, cfg, it.id, b, c, d ? 1 : 0, it.uid)) return false; it.gx = b; it.gy = c; it.rot = d ? 1 : 0; }
      else { if (canHang(map, L, cfg, it.id, b, c, it.uid)) return false; it.wall = b; it.at = c; }
      fx(S, 'placed', 6, 7, cfg.items[it.id].name, { uid: it.uid });
      return true;
    }
    case 'remove': {
      const i = L.items.findIndex(o => o.uid === a); if (i < 0) return false;
      const def = cfg.items[L.items[i].id]; if (!def || def.pet || def.given) return false;   // a piece from a newer page is never dropped here, and the dog and a photo are never sold
      if (!L.items[i].free) S.spent -= Math.floor(def.cost * cfg.sellBack);   // the board that came with the pub cost nothing and sells for nothing
      L.items.splice(i, 1);
      return true;
    }
    case 'petname': {
      /* (WHY.md) */
      const it = L.items.find(o => o.uid === a), n = cleanName(b); if (!it || !cfg.items[it.id] || !cfg.items[it.id].pet || !nameOk(b) || (it.called || '') === n) return false;
      if (n) it.called = n; else delete it.called; return true;
    }
    case 'rename': {
      const n = cleanName(a);
      if (!n || !nameOk(a)) return false;   // the old name stays up
      L.name = n; return true;
    }
  }
  return false;
}

/* who the bell is for. (WHY.md) */
export const canBell = (S, ctx) => !!S.rules && S.staff.some(V => ctx.cfg.hires[V.role].pourQ != null);
export function bellFor(S, ctx) {
  if (!canBell(S, ctx)) return null;
  return S.patrons.filter(p => p.state === 'want' && standAt(ctx, p) && !S.bells.includes(p.id) && !S.staff.some(V => V.claimed.includes(p.id)) && !(isFood(ctx.cfg, p.want) && p.fired)).sort((a, b) => a.since - b.since || a.id - b.id)[0] || null;
}
/* (WHY.md) */
function claim(S, ctx, id) {
  const p = patronById(S, id); if (!p || p.state !== 'want') return true;
  if (inHand(S, ctx, p)) { const V = S.staff.find(o => o.claimed.includes(p.id)); fx(S, 'note', p.x, p.y, (V.name || ctx.cfg.hires[V.role].name) + ' has it.', { id: p.id }); return false; }
  takeOver(S, p); p.mine = S.tick; return true;
}
/* what changes nothing about tonight's room */
const STILL = ['testmix', 'craft', 'advise', 'goto', 'steer', 'use', 'then', 'stop', 'leave', 'gift', 'wear', 'rename', 'petname', 'advertise', 'dismiss', 'book', 'unbook'];
function apply(S, ctx, c) {
  const P = S.player, map = S.phase === 'after' ? buildMap(S.layout) : ctx.map, cfg = ctx.cfg, shop = shopNow(S);
  const [name, a, b, v, w, extra] = c;
  switch (name) {
    case 'steer': {
      /* (WHY.md) */
      if (S.phase === 'done' || S.fight) return false;
      if (!Number.isInteger(a) || !Number.isInteger(b) || Math.abs(a) > 1 || Math.abs(b) > 1) return false;
      if (!a && !b) { if (!P.steer) return false; P.steer = null; return true; }
      if (P.steer && P.steer[0] === a && P.steer[1] === b) return false;
      if (P.pouring) stopPour(S, ctx);
      P.at = null; P.fill = 0; P.task = null; P.stage = 0; P.parts = []; letGo(P); P.path = []; P.queue = [];
      P.steer = [a, b];
      return true;
    }
    case 'goto': {
      if (S.phase === 'done' || S.fight || P.stun > 0) return false;
      P.steer = null;
      if (typeof a !== 'number' || typeof b !== 'number') return false;
      if (P.pouring) stopPour(S, ctx);
      P.at = null; P.fill = 0; P.task = null; P.stage = 0; P.parts = []; letGo(P); P.queue = [];
      const [x, y] = clampRoom(map, a, b);
      P.path = route(map, P.x, P.y, x, y);
      return true;
    }
    /* A TAP WHILE YOU ARE ON YOUR WAY TO (WHY.md) */
    case 'then': {
      if (S.phase === 'done' || S.fight || P.stun > 0) return false;
      const task = a === 'p' ? { k: 'p', id: b | 0, verb: v || null } : a === 'u' ? { k: 'u', id: b | 0 } : a === 'm' ? { k: 'm', id: b | 0 } : { k: 'st', id: String(b) };
      if (!targetOf(S, ctx, task)) return false;
      const same = (x) => x && x.k === task.k && x.id === task.id && (x.verb || null) === (task.verb || null);
      const Q = P.queue || (P.queue = []), last = Q.length ? Q[Q.length - 1] : P.task;
      /* (WHY.md) */
      const pours = last && last.k === 'u' && !(usualUp(patronById(S, last.id)) && bestOf(P.tray, patronById(S, last.id).want) >= 0);
      if (!P.task || P.steer || !P.path.length || !last || last.k === 'st' || pours) return apply(S, ctx, ['use', a, b, v]);
      if (same(P.task) || Q.some(same)) return false;
      if (Q.length >= cfg.player.queue) return false;
      if (S.rules && (task.k === 'p' || task.k === 'u') && !task.verb && !claim(S, ctx, task.id)) return true;
      Q.push(task);
      return true;
    }
    case 'use': {
      if (S.phase === 'done' || S.fight || P.stun > 0) return false;
      P.steer = null; P.queue = [];
      const task = a === 'p' ? { k: 'p', id: b | 0, verb: v || null } : a === 'u' ? { k: 'u', id: b | 0 } : a === 'pad' ? { k: 'pad', id: String(b) } : a === 'm' ? { k: 'm', id: b | 0 } : { k: 'st', id: String(b) };
      /* (WHY.md) */
      if (S.rules && (task.k === 'p' || task.k === 'u') && !task.verb && !claim(S, ctx, task.id)) return true;
      const tg = targetOf(S, ctx, task); if (!tg) return false;
      if (P.pouring) stopPour(S, ctx);
      P.at = null; P.fill = 0; P.stage = 0; P.parts = []; letGo(P);
      P.task = task;
      P.path = route(map, P.x, P.y, tg[0], tg[1]);
      return true;
    }
    case 'pour': {
      if (!P.at || P.pouring || P.tray.length >= traySize(cfg, S.built)) return false;
      const st = map.stations[P.at]; if (!st || !st.drink || st.drink === 'water') return false;
      const D = cfg.drinks[st.drink], g = glassFor(cfg, D);
      /* (WHY.md) */
      if (!P.stage && g && !P.glass && S.clean[g] <= 0) return false;
      /* (WHY.md) */
      let ing = null;
      if (D.recipe) {
        ing = a == null ? nextIng(cfg, D, P.parts) : String(a);
        if (!ing || !wellOf(ctx, groupOf(cfg, P.at)).includes(ing)) return false;
      }
      if (!D.recipe || !P.stage) { P.fill = 0; P.parts = []; P.stage = 0; }
      if (g && !P.glass) { S.clean[g]--; P.glass = g; }
      P.ing = ing; P.lvl0 = P.fill; P.pouring = true; return true;
    }
    /* (WHY.md) */
    case 'line': {
      if (!P.at || P.pouring || P.stage) return false;
      const gr = groupOf(cfg, P.at), to = String(a);
      if (!gr || to === P.at || groupOf(cfg, to) !== gr || !stationOpen(ctx, to)) return false;
      letGo(P); P.at = to; P.fill = 0; P.x = map.stations[to].x; P.y = map.stations[to].y;
      return true;
    }
    /* BARTENDER'S CHOICE: any finished drink in the book, on the menu or not. (WHY.md) */
    case 'choice': {
      const p = patronById(S, a), id = String(b); if (!p || !asksNow(p) || p.state !== 'want' || p.round || LAB.pickNot(S, cfg, id) || S.staff.some(V => V.claimed.includes(p.id)) || P.parts.length || P.tray.some(c => c.d === p.want && p.ch.d)) return false;
      p.ch.d = p.want = id; p.taken = true; p.mine = S.tick; spareLines(S, ctx);
      if (stationFor(map, id) === 'sink') { const l = SPARE.find(q => !map.stations[q]); if (l) map.stations[l] = { x: map.stations.mix0.x, y: map.stations.mix0.y, label: cfg.drinks[id].name, drink: id }; }
      return true;
    }
    /* serve the recipe in the glass as it stands */
    case 'mix': { if (!P.at || P.pouring || !P.parts.length) return false; finishMix(S, ctx); return true; }
    /* step back from the station */
    case 'leave': { if (!P.at || P.pouring) return false; P.at = null; P.fill = 0; P.stage = 0; P.parts = []; letGo(P); return true; }
    case 'stop': { if (!P.pouring) return false; stopPour(S, ctx); return true; }
    case 'dump': {
      if (!P.tray.length) return false;
      for (const c of P.tray) if (c.d !== 'water' && c.d !== EMPTIES) { S.waste++; S.take -= cfg.pour.wasteCost; if (c.g) P.dirty.push(c.g); }
      P.tray = P.tray.filter(c => c.d === EMPTIES); if (!P.tray.length) fx(S, 'note', P.x, P.y, 'Poured out.'); return true;
    }
    case 'rules': return false;   // the first line of a log: read before the night starts (`rulesIn`)
    /* THE CREW STRIP (WHY.md) */
    case 'job': {
      if (!S.rules || S.phase === 'done' || !S.hires[a] || !(cfg.hires[a].jobs || []).includes(b) || jobFor(cfg, S.jobs, a) === b) return false;
      if (b === cfg.hires[a].jobs[0]) delete S.jobs[a]; else S.jobs[a] = b;
      const V = S.staff.find(o => o.role === a), was = tableService(S);
      if (V) { V.job = b; if (!V.pour && !V.tray.length) { V.plan = []; V.claimed = []; } }
      /* (WHY.md) */
      if (was && !tableService(S)) for (const p of S.patrons) if (p.state === 'want' && p.place < 0 && ctx.seats[p.seat].kind !== 'stool' && !S.staff.some(o => o.claimed.includes(p.id))) { p.wish = p.want; p.want = null; setState(S, p, 'rest', 0); }
      return true;
    }
    /* THE BELL (WHY.md) */
    case 'bell': {
      if (!S.rules || S.phase !== 'service' && S.phase !== 'last' || S.bells.length >= cfg.share.bells) return false;
      const p = bellFor(S, ctx); if (!p) return false;
      S.bells.push(p.id); p.mine = 0; if (P.after && P.after.id === p.id) P.after = null;
      fx(S, 'bell', p.x, p.y, 'Ding. ' + p.name + ' is next.', { id: p.id }); return true;
    }
    /* THE DOOR (WHY.md) */
    case 'door': {
      if (!S.rules || !shop || !Number.isInteger(a) || a < 0 || a > 6 || S.door.includes(a) === !!b) return false;
      S.door = b ? S.door.concat(a).sort((x, y) => x - y) : S.door.filter(d => d !== a); return true;
    }
    case 'lockup': { if (S.phase !== 'closed') return false; S.phase = 'after'; return true; }
    case 'buy': {
      if (!shop) return false;
      const u = cfg.economy.upgrades[a], pad = map.pads[a];
      if (!u || !pad || S.built[a] || (u.chapter || 1) > S.chapter) return false;
      if (u.unlock && unlockMiss(cfg, u, unlockInfo(cfg, played(S), S.built, S.hires, S.layout, S.chapter, S.chap, S.flags))) return false;
      /* (WHY.md) */
      if (cashNow(S) < u.cost) return false;
      S.built[a] = 1; S.spent += u.cost; S.bought.push(a);
      fx(S, 'built', pad.x, pad.y, u.name, { id: a });
      return true;
    }
    case 'advertise': {
      /* RECRUITING (WHY.md) */
      if (!shop || S.adOut || S.actOut || !cfg.hires[a] || !slotFor(S, cfg, a)) return false;
      const A = cfg.recruit.ads[b], role = jobOf(cfg, a);
      if (!A || (A.chapter || 1) > S.chapter || cashNow(S) < A.cost) return false;
      S.spent += A.cost; S.bought.push('ad:' + role + ':' + b);
      S.adOut = { role, ad: b, list: applicantsFor(cfg, S.seed, role, b, S.ads++) };
      return true;
    }
    case 'hire': {
      /* b: an applicant's place in the list. (WHY.md) */
      const h0 = cfg.hires[a]; if (!h0) return false;
      const L = S.applicants;
      if (!shop && !(agentIn(S) && b != null)) return false;
      let who = null, slot = a;
      if (b != null) {
        who = L && L.role === jobOf(cfg, a) && L.list[b] ? L.list[b] : null; if (!who) return false;
        slot = slotFor(S, cfg, a); if (!slot) return false;
      } else if (!canHire(S, cfg, a)) return false;
      const fee = who ? who.fee : h0.cost;
      if (cashNow(S) < fee) return false;
      S.hires[slot] = 1; S.spent += fee; S.bought.push('hire:' + slot);
      if (who) { S.crew[slot] =  { name: who.name, look: who.look, st: { ...who.st }, wage: who.wage }; L.list.splice(b, 1); L.hired = (L.hired || 0) + 1; if (!L.list.length) S.applicants = null; }
      if (S.career) S.career[slot] = startCareer(cfg, S.crew, slot);
      if (S.phase === 'open' && !shop) clockIn(S, cfg, slot);   // on today's rules the room is fitted out again (`refit`)
      fx(S, 'hired', 4, 4, who ? who.name : h0.name, { id: slot });
      return true;
    }
    case 'act': {
      /* THE ENTERTAINMENT. (WHY.md) */
      const A = cfg.recruit.ads[b], J = cfg.acts.job, morning = S.phase === 'open' && !!S.actList;
      if (!shop && !(morning && (a === 'hire' || a === 'pass'))) return false;
      if (a === 'ad') {
        if (S.act || S.actOut || S.adOut || J.chapter > S.chapter || !A || (A.chapter || 1) > S.chapter || cashNow(S) < A.cost) return false;
        const list = actsFor(cfg, S.seed, b, S.ads, S.layout, null, S.chapter); if (!list.length) return false;
        S.ads++; S.spent += A.cost; S.bought.push('ad:act:' + b); S.actOut = { ad: b, list }; return true;
      }
      if (a === 'hire') {
        const who = S.actList && S.actList.list[b]; if (S.act || !who || !cfg.acts.who[who.id] || cashNow(S) < who.fee) return false;   // an act from a newer page is on the list and cannot be hired here
        S.spent += who.fee; S.bought.push('hire:act'); S.actList = null;
        S.act = { id: who.id, st: { ...who.st }, wage: who.wage, days: cfg.acts.days.slice(), n: 0, photo: hasPhoto(S.layout, who.id) ? 1 : 0 };   // back for a second spell: their photo is yours already
        if (S.phase === 'open' && !shop) castAct(S, cfg);   // here before you open: if it is one of their nights, they play it
        fx(S, 'hired', 4, 4, cfg.acts.who[who.id].name, { id: 'act' }); return true;
      }
      if (a === 'pass') { if (!S.actList) return false; S.actList = null; return true; }
      if (!S.act) return false;
      if (a === 'days') { if (!Number.isInteger(b) || b < 0 || b > 6 || S.act.days.includes(b) === !!v) return false; S.act.days = v ? S.act.days.concat(b).sort((p, q) => p - q) : S.act.days.filter(d => d !== b); return true; }
      if (a === 'fire') { S.act = null; return true; }
      return false;
    }
    case 'dismiss': {
      /* the list is handed back: the agent leaves, and you can open */
      if (!S.applicants || (S.phase !== 'open' && !shop)) return false;
      S.applicants = null;
      return true;
    }
    case 'glasses': {
      /* (WHY.md) */
      const G = cfg.glasses.racks[a];
      if (!shop || !G || (S.glassBuy[a] || 0) >= glassSpace(cfg, S.layout) || cashNow(S) < G.cost) return false;
      S.glassBuy[a] = (S.glassBuy[a] || 0) + 1; S.spent += G.cost; S.bought.push('glasses:' + a);
      return true;
    }
    /* a better job, or one more to learn. They keep all they know */
    case 'promote': {
      const C = S.career && S.career[a]; if (!shop || !C || b === C.j || !jobsFor(cfg, C).includes(b)) return false;
      C.j = b; if (!(b in C.p)) C.p[b] = 0; fx(S, 'hired', 4, 4, cfg.careers.jobs[b].name, { id: a }); return true;
    }
    case 'train': {
      if (S.rules > 8) return train(S, cfg, a, b);
      if (!shop) return false;
      const T = cfg.train[a];
      if (!T || S.hires[a] !== 1 || cashNow(S) < T.cost) return false;
      S.hires[a] = 2; S.spent += T.cost; S.bought.push('train:' + a);
      fx(S, 'hired', 4, 4, cfg.hires[a].name + ' trained', { id: a });
      return true;
    }
    case 'resolve': {
      const p = S.choice ? patronById(S, S.choice) : null;
      if (!p || p.state !== 'trouble') return false;
      const T = cfg.trouble;
      if (a === 'kick') { S.kicked++; walkOut(S, ctx, p, 'kicked'); return true; }
      if (a === 'stay') {
        endTrouble(S, p); setState(S, p, 'rest', 4);
        if (rngNext(S) < T.stayBrawl) p.brawlIn = T.fuseS * 0.6;
        fx(S, 'note', p.x, p.y, 'Fine. Behave.');
        return true;
      }
      if (a === 'fight') { S.choice = 0; S.fight = { id: p.id, t0: S.tick, hits: 0, misses: 0, down: false }; P.path = []; P.task = null; P.queue = []; return true; }
      return false;
    }
    case 'swing': {
      const F = S.fight; if (!F || F.down) return false;
      const T = cfg.trouble.fight, m = fightMarker(S, cfg), p = patronById(S, F.id);
      if (m >= 0.5 - T.zone / 2 && m <= 0.5 + T.zone / 2) { F.hits++; fx(S, 'hit', p.x, p.y, 'POW!'); }
      else { F.misses++; fx(S, 'miss', P.x, P.y, 'OOF!'); }
      F.t0 = S.tick;
      if (F.hits >= T.hitsToWin) { F.down = true; fx(S, 'down', p.x, p.y, p.name + ' is down.'); }
      else if (F.misses >= T.missesToLose) {
        /* (WHY.md) */
        S.fight = null; S.fightsLost++; P.stun = T.stunS;
        S.pushover = Math.min(cfg.trouble.pushoverMax, S.pushover + 1);
        setState(S, p, 'trouble', cfg.trouble.fuseS * 0.5);
        fx(S, 'knocked', P.x, P.y, 'You got knocked down.');
      }
      return true;
    }
    case 'finish': {
      const F = S.fight; if (!F || !F.down) return false;
      const p = patronById(S, F.id); S.fight = null; S.fightsWon++;
      if (a === 'keep') { S.lawsuit += cfg.trouble.fight.lawsuit; fx(S, 'lawsuit', p.x, p.y, 'That one\'s going to cost you.'); }
      else { for (const q of S.patrons) if (q !== p && q.seat >= 0) q.cheered = true; fx(S, 'cheer', p.x, p.y, 'The bar cheers.'); }
      walkOut(S, ctx, p, null);
      return true;
    }
    case 'drink': {
      if (!(S.phase === 'service' || S.phase === 'last' || S.phase === 'closing') || P.at || S.fight) return false;
      S.me.buzz = Math.min(100, S.me.buzz + cfg.me.buzz); S.take -= cfg.me.cost; S.myDrinks++;
      fx(S, 'mydrink', P.x, P.y, 'Cheers.');
      return true;
    }
    case 'book': case 'unbook': {
      if (!shop) return false;
      const refund = S.booking ? cfg.events[S.booking].cost : 0;
      if (name === 'unbook') { if (!S.booking) return false; S.spent -= refund; S.booking = null; return true; }
      const ev = cfg.events[a]; if (!ev || ev.big || S.booking === a || S.nextBig || ev.act && S.act && S.act.id === ev.act) return false;   // your own act is not booked, their day is ticked
      const info = unlockInfo(cfg, S.no, S.built, S.hires, S.layout);   // it is for tomorrow: tonight counts
      const row = eventsFor(cfg, info, S.no + 1, S.chapter).find(e => e.id === a);
      if (!row || !row.ok || cashNow(S) + refund < ev.cost) return false;
      /* one event a night: a new booking replaces the old one, refunded */
      S.spent += ev.cost - refund; S.booking = a;
      fx(S, 'booked', 4, 8, ev.name + ' is booked for tomorrow.');
      return true;
    }
    case 'price': {
      /* (WHY.md) */
      if (!shop || !cfg.prices.groups[a] || !(cfg.prices.levels[b] || {}).price) return false;
      markAll(cfg, S.layout.board.marks, (d) => priceGroup(cfg, d) === a, b);
      return true;
    }
    case 'marks': {
      /* a section of the menu, all of it at once */
      if (!shop || !(cfg.prices.levels[b] || {}).price || !Object.keys(cfg.drinks).some(d => famOf(cfg, d) === a)) return false;
      markAll(cfg, S.layout.board.marks, (d) => famOf(cfg, d) === a, b);
      return true;
    }
    case 'mark': {
      /* one drink: `b` dollars over its listed price, or under it */
      const M = S.layout.board.marks; if (!shop || !famOf(cfg, a) || !Number.isInteger(b) || b === (M[a] || 0)) return false;
      const [lo, hi] = markRange(cfg, a); if (b < lo || b > hi) return false;
      if (b) M[a] = b; else delete M[a];
      return true;
    }
    case 'star': {
      /* (WHY.md) */
      const B = S.layout.board; if (!shop || (a || null) === B.star || a && !onMenu(cfg, S.built, S.layout).concat(platesOf(S.built)).includes(a)) return false;
      B.star = a || null; return true;
    }
    case 'dub': {
      /* (WHY.md) */
      const B = S.layout.board, n = cleanName(b, cfg.prices.nameMax).trim(), had = B.own && B.own.d === a;
      if (!shop || !famOf(cfg, a) || cfg.drinks[a].own || !nameOk(b) || (n ? had && B.own.n === n : !had)) return false;
      B.own = n ? { d: a, n } : null; return true;
    }
    case 'promo': {
      if (!shop) return false;
      if (a === 'happy') { S.promo.happy = b ? 1 : 0; return true; }
      /* one on the house, from the daily gift. (WHY.md) */
      if (a !== 'treat' || !!b === !!S.promo.treat || (b && !S.gift.happy)) return false;
      S.gift.happy += b ? -1 : 1; S.promo.treat = b ? 1 : 0; return true;
    }
    case 'gift': {
      /* THE DAILY GIFT (WHY.md) */
      const top = cfg.gift.most, piece = w == null ? null : giftPiece(cfg, w), owns = piece && S.layout.owned.includes('me:' + w);
      if (S.phase === 'done' || !Number.isInteger(a) || a < 0 || !Number.isInteger(b) || b < 0 || b > top || (v !== 0 && v !== 1) || (w != null && !piece)) return false;
      if (a ? a <= S.gift.n : b || v || !piece || owns) return false;
      if (a) { S.gift.n = a; S.bank += b; S.gift.happy = Math.min(cfg.gift.keep, S.gift.happy + v); }
      if (piece && !owns) S.layout.owned.push('me:' + w);
      if (piece && a) S.layout.me = { ...(S.layout.me || {}), [piece[0]]: piece[1] };
      return true;
    }
    case 'fire': { if (!shop || !S.hires[a]) return false; delete S.hires[a]; delete S.crew[a]; if (S.career) delete S.career[a]; return true; }
    case 'expand': case 'style': case 'wear': case 'place': case 'hang': case 'stand': case 'restyle': case 'stow': case 'move': case 'remove': case 'rename': case 'petname': case 'level':
      /* your look and the pub's name can also change on the home screen (WHY.md) */
      if (!shop && !((name === 'wear' || name === 'rename') && S.phase === 'open' && !S.iced)
        && !(name === 'wear' && ownsWear(S, cfg, a, b))) return false;   // what is yours already goes on at any hour. Only buying waits
      return decorate(S, ctx, name, a, b, v, w, extra);
    case 'menu': {
      /* put a drink on a line. (WHY.md) */
      if (!shop) return false;
      const D = cfg.drinks[b], line = cfg.menu.lines[a];
      if (!D || !line || D.line !== line || !lineOpen(cfg.now || cfg, S.built, a)) return false;
      const m = menuOf(cfg, S.layout);
      if (m[a] === b || Object.keys(m).some(k => k !== a && m[k] === b && lineOpen(cfg, S.built, k))) return false;
      if (D.own && Object.keys(houseOf(cfg, S.layout)).filter(k => k !== a).length >= LAB.capOf(S, cfg)) return false;
      const found = S.rules > 8 && S.lab && (S.lab.cl || []).includes(b);   // a classic you found is yours to sell
      if (!found && D.unlock && needsOf(cfg, D.unlock, unlockInfo(cfg, played(S), S.built, S.hires, S.layout, S.chapter, S.chap, S.flags)).some(x => !x.ok)) return false;
      const owned = S.layout.stocked || [], fresh = !!D.intro && !found && !owned.includes(b);
      if (fresh && cashNow(S) < D.intro) return false;
      if (fresh) { S.spent += D.intro; S.layout.stocked = owned.concat(b); }
      if (S.layout.board.star === m[a]) S.layout.board.star = null;
      /* an Original goes over the line's own drink, and a classic put there clears it */
      if (D.own) S.layout.house = { ...S.layout.house, [a]: b };
      else {
        if (S.rules > 3 && S.layout.house) { delete S.layout.house[a]; if (!Object.keys(S.layout.house).length) delete S.layout.house; }
        S.layout.menu = { ...(S.layout.menu || {}), [a]: b };
      }
      fx(S, 'menu', P.x, P.y, D.name + ' is on the menu', { line: a, d: b });
      return true;
    }
    /* ORIGINALS (`lab.js`): start one, answer its question, name it and put it on, or let it go */
    case 'testmix': if (!(S.rules > 8)) return false;
    case 'create': case 'craft': case 'advise': case 'launch': case 'scrap': { if (S.rules > 4 && !LAB) throw new Error('lab.js first'); return S.rules > 4 && LAB.act(S, ctx, name, a, b, v, w, extra); }
    case 'pick': {
      if (S.phase !== 'after' || !S.card || S.picked !== null) return false;
      const c = choiceOf(cfg, S.card, a, S.flags);
      if (!c) return false;
      S.picked = a; S.said = c.say || '';
      if (c.cash) S.bank += c.cash;
      if (c.rep) S.storyRep += c.rep;
      if (c.flag) S.flags[c.flag] = 1;
      if (c.cheer) S.cheerBonus += c.cheer;
      if (c.later) S.later.push({ card: c.later.card, at: S.no + 1 + c.later.in });
      if (c.rentUp) S.rentAdd += c.rentUp;
      if (c.rival) S.rivalAdj += c.rival;
      if (c.late) { const short = -cashNow(S); if (short > 0) S.bank -= Math.round(short * cfg.rent.lateFee); }
      S.tmrNext = c.tomorrow || null;
      fx(S, 'story', P.x, P.y, S.said, { card: S.card, i: a });
      return true;
    }
    case 'end': { if (S.phase !== 'after' || (S.card && S.picked === null)) return false; if (S.lab) LAB.settle(S, ctx); S.phase = 'done'; S.done = true; return true; }
  }
  return false;
}
export function cashNow(S) { return S.bank + (S.prize || 0) + (S.result ? S.result.take + S.result.bonus - S.result.wages - S.result.lawsuit - S.result.stock - S.result.rent : S.take - Math.round(S.stock)) - S.spent; }

/* ---------------------------------------------------------------- the tick */
export function step(S, ctx) {
  if (S.done) return;
  const cfg = ctx.cfg, dt = ctx.dt, N = cfg.night, P = S.player;
  while (S.queue.length) {
    const c = S.queue.shift();
    if (apply(S, ctx, c)) { S.log.push([S.tick, ...c]); if (S.phase === 'open' && shopNow(S) && !STILL.includes(c[0])) refit(S, ctx); }
  }
  /* a fight stops the room: everyone watches until it is over */
  if (S.fight) { S.tick++; return; }
  if (P.stun > 0) P.stun = Math.max(0, P.stun - dt);
  if (S.me.buzz > 0) S.me.buzz = Math.max(0, S.me.buzz - cfg.me.decayPerS * dt);
  if (S.phase === 'service' || S.phase === 'last') {
    const before = minutesIn(S, cfg);
    S.t += dt;
    const now = minutesIn(S, cfg);
    if (S.phase === 'service') {
      for (const r of cfg.arrive.rushes) if (before < r.from && now >= r.from) fx(S, 'rush', 4, 8, r.name + '!');
      if (happyOn(S.promo) && before < cfg.happy.to && now >= cfg.happy.to) fx(S, 'rush', 4, 8, 'Happy hour\'s over.');
    }
    while (S.arrivals.length && S.phase === 'service' && S.arrivals[0].at <= S.t) {
      const a = S.arrivals.shift();
      spawnGroup(S, ctx, a.kind, a.n, a.who, a.pal, a.cast);
    }
    if (S.line.length) stepLine(S, ctx);
    if (ctx.map.stations.bc0 || ctx.map.stations.bc1) spareLines(S, ctx);
    if (S.lw && S.rules < 9 && S.phase === 'service') LAB.tick(S, ctx);
    /* (WHY.md) */
    if (S.phase === 'service') for (const m of S.moments) if (!m.done && now >= m.at) moment(S, ctx, m);
    if (S.phase === 'service' && S.t >= S.serviceS) {
      S.phase = 'last'; S.arrivals.length = 0;
      for (const e of S.line) S.turned += e.n;
      S.line.length = 0;
      fx(S, 'last', 4, 8, 'Last call!');
      for (const p of S.patrons) if (p.seat >= 0 && !p.cut && !p.lastCall && stageOf(cfg, p.buzz) !== 'done') {
        p.lastCall = true;
        if (p.drinks >= p.plan) p.plan = p.drinks + 1;
      }
    }
    if (S.phase === 'last' && S.t >= S.serviceS + N.lastCallS) {
      S.phase = 'closing';
      fx(S, 'lights', 4, 8, 'Lights up. Time to go home.');
      for (const p of S.patrons.slice()) if (!S.rules && (p.state === 'want' || p.state === 'settle' || p.state === 'rest')) settleUp(S, ctx, p);
    }
  }
  const pace = cfg.player.speed * (STAGE_N[stageOf(cfg, S.me.buzz)] >= STAGE_N.sloppy ? cfg.me.slowWalk : 1);
  if (P.steer && !(P.stun > 0)) { P.walking = true; steer(P, S.phase === 'after' ? buildMap(S.layout) : ctx.map, pace, dt); }
  else if (P.path.length && !(P.stun > 0)) { P.walking = true; if (walk(P, cfg.player.speed * (STAGE_N[stageOf(cfg, S.me.buzz)] >= STAGE_N.sloppy ? cfg.me.slowWalk : 1), dt)) { P.walking = false; const t = P.task; P.task = null; if (t) arrive(S, ctx, t); nextQueued(S, ctx); } }
  else P.walking = false;
  if (P.pouring) {
    const d = cfg.drinks[ctx.map.stations[P.at].drink];
    /* past sloppy yourself, the pour surges and stalls */
    const wob = STAGE_N[stageOf(cfg, S.me.buzz)] >= STAGE_N.sloppy ? 1 + cfg.me.wobble * (tri(S.tick / 7) * 2 - 1) : 1;
    P.fill += dt * pourRate(cfg, d, P.ing) * wob;
    if (P.fill >= cfg.pour.over) stopPour(S, ctx);
  }
  for (const V of S.staff) { if (S.rules) stepCrew(S, ctx, V); else if (V.role === 'security') stepSecurity(S, ctx, V); else if (V.role === 'barback') stepBarback(S, ctx, V); else stepHire(S, ctx, V); }
  if (S.kitchen.length || S.hires.cook) stepKitchen(S, ctx);
  if (S.cashN) stepCash(S, ctx);
  if (S.washer.t > 0) { S.washer.t -= dt; if (S.washer.t <= 0) { S.washer.t = 0; S.washer.ready = true; const w = ctx.map.stations.wash; fx(S, 'note', w.x, w.y, 'Glasses are clean.'); } }
  for (const p of S.patrons.slice()) {
    stepPatron(S, ctx, p);
    if (S.patrons.includes(p) && p.state !== 'ride' && p.state !== 'cab' && p.state !== 'wait' && S.tick - p.since > Math.max(N.watchdogS, (p.patMax || 0) * (p.calm ? 5 : S.rules ? 2.6 : 1) + 10, (p.sip || 0) + 10) * cfg.tickHz) {
      S.stuck++; if (S.rules) letSpot(S, ctx, p); if (p.seat >= 0) S.seats[p.seat] = 0;
      p.seat = -1; p.stool = -1; p.path = [[ctx.map.doorIn[0], ctx.map.doorIn[1]], [ctx.map.door[0], ctx.map.door[1]]]; setState(S, p, 'out');
    }
  }
  if (S.phase === 'closing' && !S.patrons.length) close(S, ctx);
  S.tick++;
}

function close(S, ctx) {
  const cfg = ctx.cfg;
  /* plates nobody picked up */
  for (const k of S.kitchen) { S.waste++; S.take -= cfg.food.wasteCost; }
  S.kitchen = [];
  /* cash still on the tables goes in the till */
  for (let i = 0; i < S.cash.length; i++) if (S.cash[i]) { S.take += S.cash[i]; S.cash[i] = 0; }
  S.cashN = 0;
  const stars = S.scores.length ? Math.round(S.scores.reduce((a, b) => a + b, 0) / S.scores.length * 10) / 10 : cfg.stars.repStart;
  const take = Math.round(S.take);
  const goalMet = take >= S.goal;
  /* (WHY.md) */
  if (S.show && S.show.house) S.act.n++;
  let hung = 0;
  if (S.act && !S.act.photo && hasPhoto(S.layout, S.act.id)) S.act.photo = 1;
  if (S.act && !S.act.photo && S.act.n >= cfg.acts.photoAt) {
    const map = buildMap(S.layout), slot = map.wallSlots.find(w => !canHang(map, S.layout, cfg, 'frame', w.wall, w.at));
    if (slot) { S.act.photo = hung = 1; S.layout.items.push({ uid: S.layout.nextUid++, id: 'frame', wall: slot.wall, at: slot.at, fin: S.act.id }); }
  }
  const EVc = S.event ? cfg.events[S.event] : null;
  if (EVc && EVc.big) coaster(S, ctx, 'n:' + S.event);
  /* A BIG NIGHT ON THE CARD IS A PROMISE. (WHY.md) */
  S.nextBig = bigNightOn(cfg, unlockInfo(cfg, S.no, S.built, S.hires, S.layout), S.no + 1);
  if (S.nextBig && S.booking) { S.spent -= cfg.events[S.booking].cost; S.booking = null; }   // booked before opening, and a big night has come up since: the money is back
  const brideBonus = S.brideSafe && EVc && EVc.brideBonus ? EVc.brideBonus : 0;
  const bonus = (goalMet ? cfg.economy.goalBonus : 0) + brideBonus;
  const rep = Math.round((S.rep * cfg.stars.repKeep + stars * (1 - cfg.stars.repKeep)) * 100) / 100;
  const r = { no: S.no, day: S.day, event: S.event, brideBonus, take, stock: Math.round(S.stock), rent: S.rent, rivalPull: S.rival ? S.rival.pull : 0, wages: S.wages, lawsuit: S.lawsuit, brawls: S.brawls, kicked: S.kicked, fightsWon: S.fightsWon, fightsLost: S.fightsLost, myDrinks: S.myDrinks, sales: S.sales, tips: S.tips, served: S.served, guests: S.guests, safe: S.safe, gaveUp: S.gaveUp,
    overServed: S.overServed, food: S.food, bestStreak: S.bestStreak, turned: S.turned, waste: S.waste, waters: S.waters, perfect: S.perfect, stars, goal: S.goal, goalMet, bonus, rep, stuck: S.stuck, ticks: S.tick };
  /* A SHIFT IS WORTH A POINT, and more with a drink in the works */
  if (S.career) { const up = [], K = cfg.careers; for (const role in S.career) if (role === 'cook' || S.staff.some(V => V.role === role)) { const C = S.career[role], was = careerOf(S, cfg, role), top = K.at[K.at.length - 1], open = jobsFor(cfg, C); C.p[C.j] = Math.min(top, (C.p[C.j] || 0) + K.shift + Math.min(2, (S.lab && S.lab.wk) | 0) * K.craft); const now = careerOf(S, cfg, role); if (now.level > was.level) up.push({ role, job: C.j, level: now.level, opens: jobsFor(cfg, C).filter(j => !open.includes(j)) }); } if (up.length) r.careers = up; }
  if (S.lab) { const w = LAB.close(S, ctx); if (w.work || w.cards || w.fame || w.auto || w.open || w.choice) r.lab = w; }
  if (S.rules > 8 && cfg.originals.awards && S.no % cfg.originals.awards.every === 0) r.awards = S.lab ? LAB.awards(S, cfg, take) : { none: 1 };
  if (S.rules) { r.yous = S.yous; r.coins = S.coins || 0; r.cast = S.cast.slice(); }
  if (S.show) r.show = { id: S.show.id, house: S.show.house, wage: S.show.wage || 0, tips: Math.round(S.show.tips || 0), n: S.show.house ? S.act.n : 0, photo: S.show.house ? hung : 0 };
  /* CHEERS: one for the goal, one for each ask met */
  r.asks = S.asks.map(a => ({ id: a.id, text: a.text, ok: askMet(cfg, a, r) }));
  r.cheers = (goalMet ? 1 : 0) + r.asks.filter(a => a.ok).length;
  /* (WHY.md) */
  r.met = S.met.map(m => ({ ...m })); r.coasters = S.newCoasters.slice();
  r.checksum = checksum(JSON.stringify(r));
  S.result = r;
  /* FEATS (WHY.md) */
  S.newFeats = featsFor(statsAfter(S.stats0, r, cfg), cfg, S.feats);
  S.feats.push(...S.newFeats);
  r.feats = S.newFeats.slice();
  S.promo.treat = 0;   // the one on the house was for tonight
  S.phase = 'closed';
  S.player.path = []; S.player.steer = null; S.player.task = null; S.player.at = null; S.player.tray = []; S.player.pouring = false;
  for (const V of S.staff) { V.plan = []; V.tray = []; V.pour = null; V.path = []; V.claimed = []; }
  if (S.rules) S.bells = [];
  S.trouble = 0; S.choice = 0; S.fight = null; S.player.stun = 0;
  S.player.x = 1.4; S.player.y = Math.min(8.4, ctx.map.counter.y1 - 1);
}
export function statsAfter(stats, r, cfg) {
  const s = { ...stats };
  s.safe += r.safe; s.perfect += r.perfect; s.nights += 1; s.rep = r.rep; s.bestTake = Math.max(s.bestTake, r.take);
  if (r.gaveUp === 0 && r.served >= 30) s.clean += 1;
  return s;
}
export function featsFor(stats, cfg, have) {
  return Object.keys(cfg.feats).filter(id => !have.includes(id) && stats[cfg.feats[id].stat] >= cfg.feats[id].at);
}

/* The night is over: the bar as it stands for tomorrow. */
export function endNight(S, ctx, barIn) {
  const now = ctx.cfg.now || ctx.cfg, bar = upgradeBar(barIn, now);
  const r = S.result;
  const next = {
    ...bar, night: bar.night + 1, cash: cashNow(S), built: { ...S.built }, best: Math.max(bar.best || 0, r.take),
    layout: JSON.parse(JSON.stringify(S.layout)), stats: statsAfter(bar.stats, r, ctx.cfg), feats: S.feats.slice(), hires: { ...S.hires }, crew: JSON.parse(JSON.stringify(S.crew)), applicants: S.applicants && !S.applicants.agent ? JSON.parse(JSON.stringify(S.applicants)) : null, adOut: S.adOut ? JSON.parse(JSON.stringify(S.adOut)) : null, glassBuy: { ...S.glassBuy }, promo: { ...S.promo }, prices: {}, booked: S.nextBig || S.booking ? { [bar.night + 1]: S.nextBig || S.booking } : {}, regs: { ...S.regs }, coasters: S.coasters.slice(), gift: { ...S.gift }, pushover: Math.max(0, S.pushover - ctx.cfg.trouble.pushoverDecay),
    nights: [...(bar.nights || []).slice(-29), { no: r.no, take: r.take, stars: r.stars, safe: r.safe, goalMet: r.goalMet, bought: S.bought.slice(), cheers: r.cheers }],
    rep: Math.round(clamp(r.rep + S.storyRep, ctx.cfg.stars.min, ctx.cfg.stars.max) * 100) / 100,
    flags: { ...S.flags }, later: S.later.slice(), tmr: S.tmrNext || null,
    act: S.act ? JSON.parse(JSON.stringify(S.act)) : null, actOut: S.actOut ? JSON.parse(JSON.stringify(S.actOut)) : null, actList: S.actList ? JSON.parse(JSON.stringify({ ...S.actList, agent: undefined })) : null,
    seen: S.card ? { ...bar.seen, [S.card]: bar.night } : { ...bar.seen },
    ...(S.rules ? { jobs: { ...S.jobs }, door: S.door.slice() } : {}), ...(S.lab ? { lab: JSON.parse(JSON.stringify(S.lab)) } : {}), ...(S.career ? { career: JSON.parse(JSON.stringify(S.career)) } : {}), ...(S.rules > 8 ? { pours: S.pours } : {}),
  };
  /* THE STORY'S CLOCK (WHY.md) */
  const won = r.cheers + S.cheerBonus;
  let chap = { ...bar.chap, nights: bar.chap.nights + 1, cheers: bar.chap.cheers + won }, up = null;
  const nx = nextChapter(ctx.cfg, chap);
  const info = unlockInfo(ctx.cfg, bar.night, next.built, next.hires, next.layout, chap.n, chap);
  if (nx && needsOf(ctx.cfg, nx.unlock, info).every(x => x.ok)) { chap = { n: nx.n, nights: 0, cheers: 0, season: nx.season }; up = chapterLabel(ctx.cfg, chap); }
  next.chap = chap; next.cheers = (bar.cheers || 0) + won;
  /* RENT (WHY.md) */
  next.rentAdj = (bar.rentAdj || 0) + S.rentAdd;
  if (r.rent && next.cash < 0 && !next.later.some(l => l.card === 'rentShort')) next.later = next.later.concat({ card: 'rentShort', at: bar.night + 1 });
  /* THE RIVAL (WHY.md) */
  if (next.flags.rivalOpen) {
    const Z = ctx.cfg.rival, rv = { ...(bar.rival || { pull: Z.pull, rep: Z.rep }) };
    rv.pull = Math.round(clamp(rv.pull + S.rivalAdj + (next.rep >= rv.rep ? -Z.shrink : Z.grow), Z.min, Z.max) * 1000) / 1000;
    rv.rep = Math.round(Math.min(Z.repMax, rv.rep + Z.repStep) * 1000) / 1000;
    next.rival = rv;
  }
  /* the next night is on today's rules, whichever this one was on */
  if (ctx.cfg.rules > 1) { next.rules = ctx.cfg.rules; next.layout.items = next.layout.items.slice(); settle(next, now); }
  return { bar: next, result: { ...r, spent: S.spent, bought: S.bought.slice(), cashAfter: next.cash, feats: S.newFeats.slice(), cheersWon: won, chap, chapterUp: up, card: S.card, picked: S.picked, said: S.said } };
}

/* (WHY.md) */
/* THE NIGHT AGAIN (WHY.md) */
export function replay(bar, log, cfg, mapIgnored, maxTicks) {
  if (!Array.isArray(log)) return null;
  const b = upgradeBar({ ...bar, rules: rulesIn(log, cfg) }, cfg);
  const ctx = makeCtx(b, cfg), S = startNight(b, cfg);
  const last = log.length ? log[log.length - 1][0] : 0;
  const cap = maxTicks || (last + 20000);
  let i = 0;
  while (!S.done && S.tick < cap) {
    while (i < log.length && log[i][0] === S.tick) { S.queue.push(log[i].slice(1)); i++; }
    if (i < log.length && log[i][0] < S.tick) return null;
    if (!S.queue.length && i < log.length && idle(S)) { S.tick = log[i][0]; continue; }
    step(S, ctx);
  }
  return S.done ? { S, ctx, result: S.result } : null;
}
/* THE NIGHT UP TO NOW (WHY.md) */
export function resume(bar, log, tick, cfg) {
  if (!Array.isArray(log) || !(tick > 0)) return null;
  const b = upgradeBar({ ...bar, rules: rulesIn(log, cfg) }, cfg), ctx = makeCtx(b, cfg), S = startNight(b, cfg);
  let i = 0;
  while (!S.done && S.tick < tick) {
    while (i < log.length && log[i][0] === S.tick) { S.queue.push(log[i].slice(1)); i++; }
    if (i < log.length && log[i][0] < S.tick) return null;
    /* every tick is played, none skipped (WHY.md) */
    step(S, ctx);
  }
  return S.done || i < log.length ? null : { S, ctx };
}
/* a resumed night must land on the same ones (WHY.md) */
export function midSum(S) { return [S.tick, S.phase, Math.round(S.take * 100), S.served, S.patrons.length, S.fxN].join(':'); }
/* true only when nothing at all can change this tick (WHY.md) */
export function idle(S) {
  const P = S.player;
  return (S.phase === 'open' || S.phase === 'closed' || S.phase === 'after') && !S.patrons.length && !S.fight && !S.kitchen.length
    && !P.steer && !P.path.length && !P.walking && !P.task && !P.pouring && P.stun <= 0 && S.me.buzz <= 0 && S.staff.every(V => !V.path.length && !V.pour)
    && !(S.washer.t > 0);   // a washer still running finishes by itself
}

/* ---------------------------------------------------------------- reading the night */
export function clockOf(S, cfg) {
  const N = cfg.night;
  let m;
  if (S.phase === 'open') m = N.openMin;
  else if (S.phase === 'service') m = N.openMin + (N.lastCallMin - N.openMin) * Math.min(1, S.t / (S.serviceS || N.serviceS));
  else if (S.phase === 'last') m = N.lastCallMin + (N.closeMin - N.lastCallMin) * Math.min(1, (S.t - (S.serviceS || N.serviceS)) / N.lastCallS);
  else m = N.closeMin;
  m = Math.floor(m) % (24 * 60);
  const h = Math.floor(m / 60), mm = m % 60, h12 = ((h + 11) % 12) + 1;
  return h12 + ':' + (mm < 10 ? '0' : '') + mm + (h >= 12 ? ' PM' : ' AM');
}
export function padAt(S, ctx) {
  if (S.phase !== 'after') return null;
  /* (WHY.md) */
  let best = null, bd = 0.9, info = null;
  for (const id in ctx.map.pads) {
    const u = ctx.cfg.economy.upgrades[id];
    if (S.built[id] || !u || (u.chapter || 1) > S.chapter) continue;
    const p = ctx.map.pads[id], d = dist(S.player.x, S.player.y, p.x, p.y);
    if (d >= bd) continue;
    if (u.unlock && unlockMiss(ctx.cfg, u, info = info || unlockInfo(ctx.cfg, S.no, S.built, S.hires, S.layout, S.chapter, S.chap, S.flags))) continue;
    bd = d; best = id;
  }
  return best;
}

/* THE GOAL LINE (WHY.md) */
/* THE NEXT STEP (WHY.md) */
export function chapNow(S) { const c = S.chap, r = S.result; return r ? { ...c, cheers: c.cheers + r.cheers + (S.cheerBonus || 0), nights: c.nights + 1 } : c; }
/* one with an aisle first (WHY.md) */
function freeSpot(cfg, map, L, id) {
  for (const gap of [3, 2, 1]) for (const g of map.grid) {
    if (!!g.patio !== !!cfg.items[id].patio) continue;
    for (let gx = g.gx0; gx < g.gx1; gx += gap) for (let gy = g.gy0 + 1; gy < g.gy1; gy += gap) if (!canPlace(map, L, cfg, id, gx, gy, 0)) return { gx, gy };
  }
  return null;
}
/* (WHY.md) */
const lowName = (n) => (n === n.toUpperCase() ? n : n.toLowerCase());
export function nextStep(S, cfg) {
  /* (WHY.md) */
  const keep = S.adOut ? cfg.hires[S.adOut.role].cost : 0;
  const L = S.layout, have = cashNow(S), cash = have - keep, chap = chapNow(S), nx = nextChapter(cfg, chap), u = nx.unlock;
  const info = unlockInfo(cfg, S.no, S.built, S.hires, L, S.chapter, chap, S.flags), map = buildMap(L);
  const what = nx.season ? nx.name : 'Chapter ' + nx.n, pre = 'Next for ' + what + ': ';
  /* (WHY.md) */
  const tail = (o) => (o.cost != null && cash < o.cost ? (keep && have >= o.cost ? ' Keep $' + keep + ' to hire.' : ' You have $' + have + '.') : o.where ? ' ' + o.where : '');
  const cap = (t) => t.charAt(0).toUpperCase() + t.slice(1);
  const out = (o) => ({ ...o, afford: o.cost == null || cash >= o.cost, text: (o.lead || '') + o.text + tail(o), line: cap(o.text) + tail(o) });
  /* (WHY.md) */
  const stool = ['stool5', 'stool6', 'barExt'].find(id => !L[id]);
  const stoolStep = (lead) => { const e = cfg.expand[stool]; return out({ kind: 'expand', act: 'expand', id: stool, tab: 'build', cost: e.cost, key: 'expand:' + stool, lead, text: (stool === 'barExt' ? 'a longer bar' : 'a ' + e.name.toLowerCase()) + ', $' + e.cost + '.', where: 'It\'s in Build.' }); };
  if (stool && stool !== 'barExt' && cash >= cfg.expand[stool].cost) return stoolStep('Next: ');
  /* (WHY.md) */
  { const seen = [], space = glassSpace(cfg, L), seatsNow = info.seats;
    for (const d of onMenu(cfg, S.built, L)) {
      const g = cfg.drinks[d] && glassFor(cfg, cfg.drinks[d]); if (!g || seen.includes(g)) continue; seen.push(g);
      const G = cfg.glasses.racks[g], need = g === 'pint' ? seatsNow : seatsNow / 2;
      if (rackSize(cfg, S.built, g, S.glassBuy) >= need || (S.glassBuy[g] || 0) >= space || cash < G.cost) continue;
      return out({ kind: 'glasses', act: 'glasses', id: g, tab: 'staff', cost: G.cost, key: 'glasses:' + g + ':' + (S.glassBuy[g] || 0), lead: 'Next: ', text: 'more ' + G.name + ', $' + G.cost + '. They run out in a rush.', where: 'They\'re in Staff.' });
    } }
  /* (WHY.md) */
  for (const id of upgradeList(cfg)) {
    const b = cfg.economy.upgrades[id];
    if (S.built[id] || b.pick || cash < b.cost || (b.chapter || 1) > S.chapter) continue;
    if (b.unlock && needsOf(cfg, b.unlock, info).some(n => !n.ok)) continue;
    return out({ kind: 'build', act: 'pad', id, cost: b.cost, key: 'pad:' + id, lead: 'Next: ', text: 'the ' + lowName(b.name) + ', $' + b.cost + '.', where: 'It\'s in Build.' });
  }
  /* what the chapter asks for that is built */
  for (const id of (u.builds || []).concat(u.built ? [u.built] : [])) {
    if (S.built[id]) continue;
    const b = cfg.economy.upgrades[id];
    return out({ kind: 'build', act: 'pad', id, cost: b.cost, key: 'pad:' + id, lead: pre, text: 'the ' + lowName(b.name) + ', $' + b.cost + '.', where: 'It\'s in Build.' });
  }
  /* (WHY.md) */
  const seat = (lead) => {
    if (stool && stool !== 'barExt') return stoolStep(lead);
    for (const id of ['table4', 'table2']) {
      const at = itemUnlocked(S, cfg, id) && freeSpot(cfg, map, L, id);
      if (at) { const d = cfg.items[id]; return out({ kind: 'seat', act: 'place', id, gx: at.gx, gy: at.gy, tab: 'seats', cost: d.cost, key: 'place:' + id + ':' + at.gx + ',' + at.gy, lead, text: 'a ' + d.name.toLowerCase() + ', $' + d.cost + '.', where: 'It\'s in Furnish.' }); }
    }
    const room = ['wide', 'wide2'].find(id => !L[id] && (!cfg.expand[id].needs || L[cfg.expand[id].needs]));
    if (room) { const e = cfg.expand[room]; return out({ kind: 'expand', act: 'expand', id: room, tab: 'build', cost: e.cost, key: 'expand:' + room, lead, text: 'more floor for tables, $' + e.cost + '.', where: 'It\'s in Build.' }); }
    return stool ? stoolStep(lead) : null;
  };
  /* staff before more seats (WHY.md) */
  /* (WHY.md) */
  const pourer = ['server', 'bartender', 'server2', 'bartender2'].find(r => canHire(S, cfg, r) && (r === 'server' || S.hires.server));   // the bar comes after the tables have somebody
  /* (WHY.md) */
  const stretched = info.seats > handsOf(cfg, S.hires) * cfg.economy.goal.perHand;
  const role = pourer || (S.hires.server || S.hires.bartender ? Object.keys(cfg.hires).find(r => canHire(S, cfg, r)) : null);
  const hireLead = pourer && stretched ? 'Next: ' : pre;
  /* (WHY.md) */
  const adOut = !!S.adOut || !!S.actOut;
  if (!role && u.seats && info.seats < u.seats) { const st = seat(pre); if (st) return st; }
  if (((u.hires && info.hires < u.hires) || (pourer && stretched)) && !adOut) {
    if (role) {
      const h = cfg.hires[role], ad = Object.keys(cfg.recruit.ads)[0], list = S.applicants && S.applicants.role === jobOf(cfg, role) ? S.applicants.list : null;
      /* an ad first, then the cheapest of who applied */
      let pick = -1; if (list) list.forEach((w, i) => { if (pick < 0 || w.fee < list[pick].fee) pick = i; });
      const adCost = cfg.recruit.ads[ad].cost, cost = pick >= 0 ? list[pick].fee : adCost + h.cost;
      return out({ kind: 'hire', act: 'hire', id: role, ad, pick, tab: 'staff', cost, key: 'hire:' + role + ':' + (pick >= 0 ? 'pick' : 'ad'), lead: hireLead, text: pick >= 0 ? 'hire a ' + h.name.toLowerCase() + '.' : 'post a ' + h.name.toLowerCase() + ' job, $' + adCost + '. Keep $' + h.cost + ' to hire.', where: 'Go to Staff.' });
    }
    /* nobody can be hired yet: the first hire waits on tables */
    const st = seat(pre + 'staff need tables first. Add '); if (st) return st;
  }
  if (u.seats && info.seats < u.seats) { const st = seat(pre); if (st) return st; }
  if (u.tvs && info.tvs < u.tvs) {
    const slot = map.wallSlots.find(w => !canHang(map, L, cfg, 'tvwall', w.wall, w.at)), d = cfg.items.tvwall;
    if (slot && itemUnlocked(S, cfg, 'tvwall')) return out({ kind: 'tv', act: 'hang', id: 'tvwall', wall: slot.wall, at: slot.at, tab: 'wall', cost: d.cost, key: 'hang:tvwall:' + slot.wall + slot.at, lead: pre, text: 'a ' + d.name.toLowerCase().replace('tv', 'TV') + ', $' + d.cost + '.', where: 'It\'s in Furnish.' });
  }
  /* nothing left to buy for it: the nights and the cheers */
  const nights = Math.max(0, u.nightsIn - chap.nights), cheers = Math.max(0, u.cheers - chap.cheers);
  const plural = (n, w) => n + ' more ' + w + (n === 1 ? '' : 's');
  const play = nights || cheers ? what + ' needs ' + [nights ? plural(nights, 'night') : '', cheers ? plural(cheers, 'cheer') : ''].filter(Boolean).join(' and ') + '.' : what + ' opens tomorrow.';
  /* spare cash: the cheapest level that can be bought */
  let lv = null;
  for (const id in cfg.upgrade.pieces) {
    if (levelBlock(cfg, L, S.built, S.chapter, id)) continue;
    const c = levelCost(cfg, id, pieceLevel(L, id));
    if (c <= cash && (!lv || c < lv.cost)) lv = { id, cost: c };
  }
  if (lv) return out({ kind: 'level', act: 'level', id: lv.id, cost: lv.cost, key: 'level:' + lv.id + ':' + pieceLevel(L, lv.id), text: 'Got spare cash? Take the ' + lowName(cfg.upgrade.pieces[lv.id].name) + ' to level ' + (pieceLevel(L, lv.id) + 1) + ', $' + lv.cost + '.', where: 'Go to Levels.' });
  return out({ kind: 'play', act: 'end', key: 'end', text: play });
}
/* COUNTER SERVICE (WHY.md) */
function goalLive(S, ctx) {
  const cfg = ctx.cfg, P = S.player, map = ctx.map, hz = cfg.tickHz, G = cfg.share, st = id => ({ act: 'use', k: 'st', id, key: 'st:' + id });
  const size = traySize(cfg, S.built), low = (d) => cfg.drinks[d].name, pat = (p, w, verb) => ({ act: 'use', k: 'p', id: p.id, verb: verb || null, key: 'p:' + p.id + ':' + (verb || w) });
  const dry = (d) => { const g = glassFor(cfg, cfg.drinks[d]); return !!g && S.clean[g] <= 0 && P.glass !== g; };
  const theirs = (p) => S.staff.some(V => V.claimed.includes(p.id)) || S.bells.includes(p.id);
  const wants = S.patrons.filter(p => p.state === 'want' && standAt(ctx, p) && !theirs(p));
  const own = wants.filter(p => yoursToPick(S, cfg, p) || p.mine && S.tick - p.mine < G.mineS * hz || !S.staff.some(V => covers(ctx, V, p)) || S.tick - p.since > G.helpS * hz);
  /* (WHY.md) */
  let pool = own.length ? own : wants.filter(p => S.tick - p.since > G.idleS * hz);
  if (!pool.length) pool = S.patrons.filter(p => p.state === 'want' && standAt(ctx, p) && theirs(p) && !inHand(S, ctx, p) && S.tick - p.since > G.helpS * hz);
  if (P.at) {
    const here = map.stations[P.at].drink, d = cfg.drinks[here], A = P.after && patronById(S, P.after.id), gr = groupOf(cfg, P.at);
    if (P.pouring) return { text: d.recipe ? 'Let go at the ' + cfg.ingredients[P.ing].name.toLowerCase() + ' line.' : 'Let go in the green.', act: 'pour', key: 'pour:' + P.at + P.stage, target: pourTarget(S, ctx) };
    if (P.stage) {
      const nx = nextIng(cfg, d, P.parts);
      if (!nx) return { text: (d.how === 'shake' ? 'Shake it and serve.' : d.how === 'stir' ? 'Stir it and serve.' : 'Serve it.'), act: 'mix', key: 'mix:' + P.at + S.tick };
      return { text: 'Now the ' + cfg.ingredients[nx].name.toLowerCase() + '.', act: 'pour', ing: nx, key: 'pour:' + P.at + P.stage, target: pourTarget(S, ctx) };
    }
    const need = new Set(); for (const p of A && A.state === 'want' ? [A] : own.filter(p => p.taken)) for (const k of lacking(S, ctx, P, p)) need.add(k);
    if (P.tray.length < size) {
      if (need.has(here) && !dry(here)) { const nx = d.recipe ? nextIng(cfg, d, P.parts) : null; return { text: d.recipe ? 'Pick the ' + cfg.ingredients[nx].name.toLowerCase() + '. Hold to pour.' : 'Hold to pour the ' + d.name + '.', act: 'pour', ing: nx, key: 'pour:' + P.at + P.stage, target: pourTarget(S, ctx) }; }
      if (gr) for (const id of groupLines(ctx, gr)) { const k = map.stations[id].drink; if (id !== P.at && need.has(k) && !dry(k)) return { text: 'Pick the ' + low(k) + '.', act: 'line', id, key: 'line:' + id + S.tick }; }
    }
    return { text: P.tray.length ? 'Step back. Hand it over.' : 'Nothing to pour here. Step back.', act: 'leave', key: 'leave:' + S.tick };
  }
  if (S.fight) return S.fight.down ? { text: 'Walk them out, or keep swinging?', act: 'finish', key: 'finish' } : { text: 'Swing when the marker is in the middle.', act: 'fight', key: 'fight' };
  if (P.stun > 0) return { text: 'You\'re seeing stars. Hang on.', act: 'wait', key: 'stun', x: P.x, y: P.y };
  if (S.choice) { const c = patronById(S, S.choice); if (c && c.state === 'trouble') return { text: 'Kick ' + c.name + ' out, let them stay, or fight?', act: 'choose', key: 'choose:' + c.id }; }
  if (S.trouble && !doorOn(S)) { const c = patronById(S, S.trouble); if (c && c.seat >= 0) return { text: c.name + ' is starting trouble. Deal with it.', ...pat(c, 'x') }; }
  const near = (p) => { const a = standAt(ctx, p); return dist(P.x, P.y, a[0], a[1]); };
  /* what is in your hands first */
  if (P.tray.length) {
    const t = wants.filter(p => p.taken && P.tray.some(c => owes(ctx, p).includes(c.d) || !p.round && c.d === p.want)).sort((a, b) => (b.mine || 0) - (a.mine || 0) || a.pat - b.pat || a.id - b.id)[0];
    if (t && canGive(S, ctx, P, t)) { const c = P.tray.find(c => owes(ctx, t).includes(c.d)) || P.tray[0]; return { text: t.round ? 'Hand ' + t.name + ' the round.' : 'Give ' + t.name + ' the ' + low(c.d) + '.', ...pat(t, 'give' + P.tray.length) }; }
    if (t) { const d = lacking(S, ctx, P, t).find(k => !dry(k)); if (d) return { text: 'Now ' + an(low(d)) + ' for the tray.', ...pat(t, 'more' + P.tray.length) }; }
    if (!t) return { text: 'Nobody wants that. Pour it out.', act: 'dump', key: 'dump' };
  }
  const carry = cfg.glasses.carry, W = S.washer;
  if (P.dirty.length >= carry) return { text: 'Hands full of empties. Drop them at the washer.', ...st('wash') };
  /* (WHY.md) */
  const act = (p) => {
    if (!p.taken) return { text: 'Take ' + p.name + "'s order.", ...pat(p, 'take') };
    if (asksNow(p) && !p.ch.d && p.ch.best) return { text: p.name + ' wants something ' + p.ch.t + '. Pick one from your book.', act: 'choice', id: p.id, d: p.ch.best, key: 'choice:' + p.id };
    if (isFood(cfg, p.want)) return p.fired || S.kitchen.length >= cfg.food.tickets ? null : { text: 'Fire the ' + low(p.want) + ' for ' + p.name + '.', ...pat(p, 'fire') };
    const L = lacking(S, ctx, P, p), d = L.find(k => !dry(k));
    if (!d) return L.length ? glassRun(glassFor(cfg, cfg.drinks[L[0]])) : null;
    if (p.round) return { text: 'A round for ' + p.name + '. Start with ' + an(low(d)) + '.', ...pat(p, 'pour') };
    if (d === 'water') return { text: p.name + ' is sloppy. Pour a water instead.', ...pat(p, 'pour') };
    return { text: (usualUp(p) ? 'The usual for ' + p.name + '. ' : '') + (cfg.drinks[d].recipe ? 'Make ' : 'Pour ') + an(low(d)) + (usualUp(p) ? '.' : ' for ' + p.name + '.'), ...pat(p, 'pour') };
  };
  function glassRun(g) {
    const out = 'Out of ' + cfg.glasses.racks[g].name + '. ';
    if (W.ready || !W.t && (P.dirty.length || S.bin.length)) return { text: out + (W.ready ? 'Rack the clean ones.' : 'Run the washer.'), ...st('wash') };
    let i = -1, bd = 1e9; S.glassAt.forEach((l, k) => { const s = ctx.seats[k].serve, d = dist(P.x, P.y, s[0], s[1]); if (l.includes(g) && d < bd) { bd = d; i = k; } });
    if (i < 0) return null; if (dirty(S, ctx, i)) return { text: out + 'Clear a table.', act: 'use', k: 'm', id: i, key: 'm:' + i };
    const q = S.patrons.find(o => o.seat === i && standAt(ctx, o)); return q ? { text: out + 'Grab the empties by ' + q.name + '.', ...pat(q, '', 'glass') } : null;
  }
  const can = pool.map(p => [p, act(p)]).filter(x => x[1]).sort((a, b) => a[0].pat - b[0].pat || a[0].id - b[0].id);
  let best = can[0]; for (const x of can) if (x[0].pat < best[0].pat + 6 && near(x[0]) + 2.5 < near(best[0])) best = x;
  /* on your way to somebody already: it stays them. (WHY.md) */
  const T = P.task, on = T && can.find(x => x[1].k === T.k && x[1].id === T.id && (x[1].verb || null) === (T.verb || null)); if (on && on[0].pat < can[0][0].pat + 6) best = on;
  const calm = !best || best[0].pat > cfg.player.trayWaitS * 1.6;
  const ride = !doorOn(S) && S.patrons.filter(p => p.state === 'ride').sort((a, b) => a.id - b.id)[0];
  if (ride && calm) return { text: ride.name + ' needs a ride. Call a cab.', ...pat(ride, '', 'cab') };
  /* (WHY.md) */
  const d2 = (i) => dist(P.x, P.y, ctx.seats[i].serve[0], ctx.seats[i].serve[1]), messy = []; for (let i = 0; i < S.mess.length; i++) if (dirty(S, ctx, i) && !messCovered(S, ctx, i)) messy.push(i); messy.sort((a, b) => d2(a) - d2(b) || a - b);
  const clear = () => ({ text: S.cash[cashSeat(ctx, messy[0])] ? 'Grab the cash. Clear the empties.' : 'Clear the empties.', act: 'use', k: 'm', id: messy[0], key: 'm:' + messy[0] });
  if (messy.length && calm && (S.line.length || !best || messy.length >= 4 && best[0].pat > 25)) return clear();
  if (best) return best[1];
  if (ride) return { text: ride.name + ' needs a ride. Call a cab.', ...pat(ride, '', 'cab') };
  if (P.dirty.length || !messCovered(S, ctx, 0) && (W.ready || !W.t && S.bin.length)) return { text: W.ready ? 'The glasses are clean. Rack them.' : P.dirty.length ? 'Drop the empties at the washer.' : 'Run the glass washer.', ...st('wash') };
  const rest = { act: 'wait', key: 'wait', x: 1.4, y: 9 };
  /* everyone who is left wants a glass that is in the wash */
  { const p = pool.find(p => p.taken && lacking(S, ctx, P, p).some(dry)); if (p) return { text: 'Out of ' + cfg.glasses.racks[glassFor(cfg, cfg.drinks[lacking(S, ctx, P, p).find(dry)])].name + '. The washer\'s on it.', ...rest }; }
  if (S.kitchen.length) return { text: 'The kitchen\'s on it.', ...rest };
  if (S.phase === 'closing') return { text: 'Lights are up. Get everyone home.', ...rest };
  if (S.phase === 'last') return { text: 'Last call. One more round.', ...rest };
  return { text: S.patrons.some(p => p.spot >= 0) ? 'Everybody\'s happy. Enjoy it.' : S.patrons.length ? 'Keep an eye on the bar.' : 'Watch the door. Here they come.', ...rest };
}
export function goalOf(S, ctx) {
  const cfg = ctx.cfg, P = S.player, map = ctx.map;
  const st = id => ({ act: 'use', k: 'st', id, key: 'st:' + id });
  if (S.phase === 'done') return { text: '', act: 'none', key: 'done' };
  if (S.phase === 'open') {
    /* (WHY.md) */
    if (agentIn(S)) {
      const L = S.applicants, open = !!slotFor(S, cfg, L.role), cash = cashNow(S);
      let pick = -1; if (open) L.list.forEach((w, i) => { if (w.fee <= cash && (pick < 0 || w.fee < L.list[pick].fee)) pick = i; });
      return { text: 'The hiring agent is here. See who applied.', act: 'agent', id: L.role, pick, key: 'agent:' + L.list.length + ':' + pick };
    }
    if (!S.iced) return { text: S.no === 1 ? 'Your first night. Fill the ice bin.' : 'Fill the ice bin.', ...st('ice') };
    return { text: 'Flip the sign. Time to open.', ...st('sign') };
  }
  if (S.phase === 'closed') return { text: 'Lock up.', act: 'lockup', key: 'lockup' };
  if (S.phase === 'after') {
    const cash = cashNow(S);
    if (S.card && S.picked === null) return { text: cfg.story.cast[cfg.story.cards[S.card].who].name + ' needs an answer.', act: 'pick', i: 0, key: 'pick' };
    /* (WHY.md) */
    const st = nextStep(S, cfg);
    if (st.act === 'pad' && st.afford) {
      const u = cfg.economy.upgrades[st.id];
      return { text: 'Buy the ' + lowName(u.name) + ' for $' + u.cost + '. It\'s in Build.', act: 'buy', id: st.id, key: 'pad:' + st.id };
    }
    return st.afford && st.act !== 'pad' ? st : { text: st.text, act: 'end', key: 'end' };
  }
  if (S.rules) return goalLive(S, ctx);
  if (P.at) {
    const d = cfg.drinks[map.stations[P.at].drink];
    if (P.pouring) return { text: d.recipe ? 'Let go at the ' + cfg.ingredients[P.ing].name.toLowerCase() + ' line.' : 'Let go in the green.', act: 'pour', key: 'pour:' + P.at + P.stage, target: pourTarget(S, ctx) };
    if (P.stage) {
      const nx = nextIng(cfg, d, P.parts);
      if (!nx) return { text: (d.how === 'shake' ? 'Shake it and serve.' : d.how === 'stir' ? 'Stir it and serve.' : 'Serve it.'), act: 'mix', key: 'mix:' + P.at + S.tick };
      return { text: 'Now the ' + cfg.ingredients[nx].name.toLowerCase() + '.', act: 'pour', ing: nx, key: 'pour:' + P.at + P.stage, target: pourTarget(S, ctx) };
    }
    /* (WHY.md) */
    const mine = (p) => p.seat >= 0 && p.state === 'want' && p.taken && !isFood(cfg, p.want) && STAGE_N[stageOf(cfg, p.buzz)] < STAGE_N.sloppy && !S.staff.some(V => covers(ctx, V, p));
    const short = (dk) => S.patrons.filter(p => mine(p) && p.want === dk).length > P.tray.filter(c => c.d === dk).length;
    const dry = (D) => { const k = glassFor(cfg, D); return !!k && S.clean[k] <= 0 && P.glass !== k; };
    if (short(map.stations[P.at].drink) && !dry(d)) {
      const nx = d.recipe ? nextIng(cfg, d, P.parts) : null;
      return { text: d.recipe ? 'Pick the ' + cfg.ingredients[nx].name.toLowerCase() + '. Hold to pour.' : 'Hold to pour the ' + d.name + '.', act: 'pour', ing: nx, key: 'pour:' + P.at + P.stage, target: pourTarget(S, ctx) };
    }
    const gr = groupOf(cfg, P.at);
    if (gr) for (const id of groupLines(ctx, gr)) { const dk = map.stations[id].drink; if (id !== P.at && short(dk) && !dry(cfg.drinks[dk])) return { text: 'Pick the ' + cfg.drinks[dk].name + '.', act: 'line', id, key: 'line:' + id + S.tick }; }
    return { text: P.tray.length ? 'Step back. Take them out.' : 'Nothing to pour here. Step back.', act: 'leave', key: 'leave:' + S.tick };
  }
  /* a hire's part is theirs (WHY.md) */
  const hired = (p) => S.staff.some(V => covers(ctx, V, p));
  const seated = S.patrons.filter(p => p.seat >= 0 && !hired(p));
  const byPat = (a, b) => a.pat - b.pat || a.id - b.id;
  const pat = (p, verb) => ({ act: 'use', k: 'p', id: p.id, verb: verb || null, key: 'p:' + p.id + ':' + (verb || '') });
  const near = (p) => { const s = ctx.seats[p.seat]; return dist(P.x, P.y, s.serve[0], s.serve[1]); };
  /* TROUBLE (WHY.md) */
  if (S.fight) {
    if (S.fight.down) return { text: 'Walk them out, or keep swinging?', act: 'finish', key: 'finish' };
    return { text: 'Swing when the marker is in the middle.', act: 'fight', key: 'fight' };
  }
  if (P.stun > 0) return { text: 'You\'re seeing stars. Hang on.', act: 'wait', key: 'stun', x: P.x, y: P.y };
  if (S.choice) { const c = patronById(S, S.choice); if (c && c.state === 'trouble') return { text: 'Kick ' + c.name + ' out, let them stay, or fight?', act: 'choose', key: 'choose:' + c.id }; }
  if (S.trouble && !S.staff.some(V => V.role === 'security')) { const c = patronById(S, S.trouble); if (c && c.seat >= 0) return { text: c.name + ' is starting trouble. Deal with it.', ...pat(c) }; }
  const ride = S.patrons.filter(p => p.state === 'ride').sort((a, b) => a.id - b.id)[0];
  const wants = seated.filter(p => p.state === 'want').sort(byPat);
  const ok = (p) => STAGE_N[stageOf(cfg, p.buzz)] < STAGE_N.sloppy;
  const ready = S.kitchen.find(k => { if (!k.ready) return false; const q = patronById(S, k.id); return !q || !hired(q); });
  const room = P.tray.length < traySize(cfg, S.built);
  const grab = () => ({ text: 'Order up! Grab the ' + cfg.drinks[ready.d].name + '.', ...st('pass') });
  /* (WHY.md) */
  const owed = (w) => (isFood(cfg, w.want) ? w.want : ok(w) ? w.want : w.fired && P.tray.some(c => c.d === w.fired) ? w.fired : 'water');
  /* how to get a patron what they want, or null while it is cooking */
  const kitchenOpen = !!ctx.built.kitchen && S.kitchen.length < cfg.food.tickets;
  function action(w) {
    if (!w.taken) return { text: 'Take ' + w.name + "'s order.", ...pat(w) };
    if (isFood(cfg, w.want)) return w.fired ? null : kitchenOpen ? { text: 'Fire the ' + cfg.drinks[w.want].name + ' for ' + w.name + '.', ...st('pass') } : null;
    if (!ok(w)) {
      if (w.fired) return null;
      if (kitchenOpen && !w.ate) return { text: w.name + ' is sloppy. Fire some fries.', ...st('pass') };
      return { text: w.name + ' is sloppy. Pour a water instead.', ...st('sink') };
    }
    const d = cfg.drinks[w.want], g = glassFor(cfg, d);
    if (g && S.clean[g] <= 0 && !P.glass) return glassRun(g);
    return { text: usualUp(w) ? 'The usual for ' + w.name + '. ' + (d.recipe ? 'Make ' : 'Pour ') + an(d.name) + '.' : (d.recipe ? 'Make ' : 'Pour ') + an(d.name) + ' for ' + w.name + '.', ...st(stationFor(map, w.want)) };
  }
  /* OUT OF A GLASS (WHY.md) */
  const rackName = (g) => cfg.glasses.racks[g].name;
  function glassRun(g) {
    const W = S.washer, out = 'Out of ' + rackName(g) + '. ';
    if (W.ready && W.in.includes(g)) return { text: out + 'Rack the clean ones.', ...st('wash') };
    if (!W.ready && !W.t && (P.dirty.includes(g) || S.bin.includes(g) || P.tray.some(c => c.gs && c.gs.includes(g)))) return { text: out + 'Run the washer.', ...st('wash') };
    if (W.ready && (P.dirty.includes(g) || S.bin.includes(g))) return { text: out + 'Rack the clean ones and run it again.', ...st('wash') };
    if (P.dirty.length >= cfg.glasses.carry) return { text: out + 'Drop your empties at the washer.', ...st('wash') };
    for (let i = 0; i < S.glassAt.length; i++) {
      if (!S.glassAt[i].includes(g)) continue;
      if (S.mess[i]) { if (room) return { text: out + 'Clear a table.', act: 'use', k: 'm', id: i, key: 'm:' + i }; continue; }
      const q = S.patrons.find(o => o.seat === i);
      if (q) return { text: out + 'Grab the empties by ' + q.name + '.', ...pat(q, 'glass') };
    }
    return null;
  }
  /* THE TRAY. Match what is on it to who wants it, most urgent first. */
  const empties = P.tray.filter(c => c.d === EMPTIES).length;
  if (P.tray.length > empties) {
    const left = P.tray.map(c => c.d).filter(d => d !== EMPTIES), targets = [];
    for (const w of wants) {
      if (!w.taken) continue;
      const i = left.indexOf(owed(w));
      if (i >= 0) { left.splice(i, 1); targets.push(w); }
    }
    const waterLeft = left.filter(d => d === 'water').length;
    if (waterLeft) for (const p of seated.filter(p => !ok(p) && !targets.includes(p) && ['drink', 'settle', 'rest'].includes(p.state))) { targets.push(p); break; }
    for (const d of left) { if (!isFood(cfg, d)) continue; const p = seated.find(q => !targets.includes(q) && !ok(q) && ['want', 'drink', 'settle', 'rest'].includes(q.state)); if (p) targets.push(p); }
    const calm = targets.length && targets[0].pat > cfg.player.trayWaitS && !ride;
    if (ready && room && calm) return grab();
    /* (WHY.md) */
    if (room && calm) for (const w of wants) { if (targets.includes(w)) continue; const a = action(w); if (a && a.id !== 'pass') return { ...a, text: 'Room on the tray. ' + a.text }; }
    if (targets.length) {
      const t = targets.slice().sort((a, b) => near(a) - near(b) || a.id - b.id)[0];
      const k = P.tray.findIndex(c => c.d === owed(t));
      const give = cfg.drinks[k >= 0 ? P.tray[k].d : P.tray.find(c => isFood(cfg, c.d) || c.d === 'water').d].name;
      return { text: 'Give ' + t.name + ' the ' + give + '.', ...pat(t) };
    }
    if (!ride && !(ready && room)) return { text: 'Nobody wants that. Pour it out.', act: 'dump', key: 'dump' };
  }
  /* BUSSING (WHY.md) */
  const messy = [];
  for (let i = 0; i < S.mess.length; i++) if (S.mess[i] && !messCovered(S, ctx, i)) messy.push(i);
  const seatD = (i) => dist(P.x, P.y, ctx.seats[i].serve[0], ctx.seats[i].serve[1]);
  messy.sort((a, b) => seatD(a) - seatD(b) || a - b);
  const clear = (i) => ({ text: S.cash[cashSeat(ctx, i)] ? 'Grab the cash. Clear the empties.' : 'Clear the empties.', act: 'use', k: 'm', id: i, key: 'm:' + i });
  if (empties && (!room || !messy.length)) return { text: 'Drop the empties at the washer.', ...st('wash') };
  if (P.dirty.length >= cfg.glasses.carry) return { text: 'Hands full of empties. Drop them at the washer.', ...st('wash') };
  if (ride) return { text: ride.name + ' needs a ride. Call a cab.', ...pat(ride, 'cab') };
  if (ready && room) return grab();
  /* (WHY.md) */
  const can = wants.filter(w => action(w));
  let want = can[0];
  for (const w of can) if (w.pat < want.pat + 5 && near(w) + 3 < near(want)) want = w;
  /* (WHY.md) */
  if (messy.length && room && (!want || want.pat > cfg.player.trayWaitS)) return clear(messy[0]);
  if (want) return action(want);
  if (messy.length && room) return clear(messy[0]);
  if (empties) return { text: 'Drop the empties at the washer.', ...st('wash') };
  /* a quiet moment: keep the glasses coming */
  if (!S.staff.some(V => V.role === 'barback')) {
    if (S.washer.ready) return { text: 'The glasses are clean. Rack them.', ...st('wash') };
    if (!S.washer.t && (P.dirty.length || S.bin.length)) return { text: 'Run the glass washer.', ...st('wash') };
  }
  if (S.kitchen.length) return { text: 'The kitchen\'s on it.', act: 'wait', key: 'wait', x: 1.4, y: 11.5 };
  if (S.phase === 'closing') return { text: 'Lights are up. Get everyone home.', act: 'wait', key: 'wait', x: 1.4, y: 6 };
  if (S.phase === 'last') return { text: 'Last call. One more round.', act: 'wait', key: 'wait', x: 1.4, y: 8.4 };
  return { text: seated.length ? 'Keep an eye on your seats.' : 'Watch the door. Here they come.', act: 'wait', key: 'wait', x: 1.4, y: 8.4 };
}
