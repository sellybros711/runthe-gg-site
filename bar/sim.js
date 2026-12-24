/* Run The Pub: the simulation.
 *
 * One state object on a fixed tick (CONFIG.tickHz), a command queue, and
 * nothing else. It reads no clock, no DOM and no Math.random, and decides
 * with + - * / and sqrt only (rng.js says why). The same bar, config and
 * command log give the same night everywhere: replay() proves it, and a later
 * phase lets the server trust a filed night that way.
 *
 * A NIGHT: open (fill the ice, flip the sign), service (6 PM to 1:30 AM),
 * last call (to 2 AM), closing (the lights come up and everyone heads out),
 * closed (the night's card), after hours (walk the empty bar, spend, and
 * decorate), done.
 *
 * Every input is a command: goto, use, pour, stop, lockup, buy, end, and
 * after hours the decorating ones: expand, style, place, hang, move, remove,
 * rename, petname, act (the entertainment), and the hiring ones: advertise, hire, train, fire, and glasses. The page turns taps into commands; the bot turns the goal line
 * into them. */
import { badName } from './names.js?v=1';
import { rngNext, rngRange, rngInt, mixSeed, dist, clamp, checksum } from './rng.js?v=1';
import { buildMap, defaultLayout, seatsOf, canPlace, canHang, canSpot, shuffleWall, vibeOf } from './map.js?v=32';

/* WHAT PATRONS SAY. Picked by id and stage, never by the generator, so a line
   can change without moving a single draw. */
export const LINES = Object.freeze({
  chatty: ['Love this place.', 'Great pour.', 'Long day. This helps.', 'You remember my order!'],
  loud: ['THIS SONG!', 'Next round is on me!', 'Who wants to arm wrestle?', 'I LOVE this bar!'],
  sloppy: ["You're my best friend.", "I'll have the blue one.", "I'm totally fine.", 'Is it hot in here?'],
  done: ['Is the floor moving?', 'I should go home.', 'Zzz.', 'Where are my shoes?'],
  water: ['Yeah, yeah. Okay, mom.', 'Hydrate. Got it.', 'Ice water. Classy.'],
  cab: ["You're the best.", 'Same time tomorrow?', 'Home sweet home.'],
  gaveUp: ['Forget it.', 'Too slow, pal.'],
  /* what a guest says on the way out about the weakest thing in the pub (`grumble`): a hint, never an order */
  moan_stools: ['These stools are hard on the back.', 'My stool wobbled all night.'],
  moan_bartop: ['That bar top has seen better days.', 'Sticky bar. Good chat though.'],
  moan_taps: ['Those taps look tired.', 'The taps could use a shine.'],
  moan_shelf: ['Bit bare behind the bar.', 'That back shelf needs some love.'],
  moan_lamps: ['It is a bit dim in here.', 'Could barely see my pint.'],
  moan_tables: ['Our table rocked a bit.', 'That table has had a hard life.'],
  moan_floor: ['My shoes stuck to the floor.', 'The floor is a bit rough.'],
  moan_door: ['I nearly walked past the place.', 'Hard to spot from the street.'],
  moan_open: ['Was not sure you were open.', 'That sign is easy to miss.'],
  moan_washer: ['My glass had a smudge.', 'The glasses took a while.'],
  moan_jukebox: ['The jukebox sounds a bit tinny.', 'The jukebox skipped again.'],
  moan_tv: ['Could not see the score from my seat.', 'That TV is a bit small.'],
  moan_pass: ['The food took its time.', 'The kitchen looked swamped.'],
  moan_nojukebox: ['Bit quiet in here.', 'Some music would be nice.'],
  moan_notv: ['Nowhere to watch the game.'],
  moan_nokitchen: ['I would stay longer if you did food.'],
  wrong: ["That's not mine."],
  cutoff: ['Fair enough.', 'Aw, come on.', 'Yeah. Good call.'],
  rude: ["I've had one!"],
  spill: ['Whoops.', 'My bad!'],
  trouble: ['Who you looking at?', 'I can take anybody in here!', 'That is MY stool!', 'Fight me, jukebox!', 'Say that again!'],
  kicked: ['Fine. FINE.', 'I was leaving anyway.', 'This place stinks. Love you.'],
  order: ['{d}, please.', "I'll have {an}.", 'Can I get {an}?', '{D} for me.'],
  usual: ['The usual.', 'You know mine.', 'Same again.'],
  /* a regular who knows you, sitting down to their first */
  hello: ['The usual?', 'You know mine.', 'The usual, please.'],
  food: ['Ooh, wings!', 'Now we are talking.', 'You read my mind.', 'Carbs. Yes.'],
});
/* 'a Lager', 'an Amber' */
const an = (w) => (/^[AEIOU]/i.test(w) ? 'an ' : 'a ') + w;
const pickLine = (k, n) => LINES[k][((n % LINES[k].length) + LINES[k].length) % LINES[k].length];

const NAMES = ['Mike', 'Jess', 'Tony', 'Kayla', 'Dev', 'Rosa', 'Chris', 'Tash', 'Ben', 'Nina', 'Luis', 'Kim', 'Ray', 'Ann', 'Theo', 'Gabby',
  'Pete', 'Lena', 'Omar', 'Sam', 'Vic', 'Bree', 'Cole', 'Ivy', 'Marco', 'Dana', 'Eli', 'Tara', 'Gus', 'Mel'];

/* ---------------------------------------------------------------- the bar */
export function newBar(cfg, seed = 1) {
  return { v: cfg.version, seed: seed | 0, night: 1, cash: cfg.economy.startCash, rep: cfg.stars.repStart, built: {}, best: 0, nights: [],
    layout: defaultLayout(), stats: { safe: 0, perfect: 0, clean: 0, rep: cfg.stars.repStart, bestTake: 0, nights: 0 }, feats: [], hires: {}, crew: {}, applicants: null, glassBuy: {}, promo: { happy: 0 }, prices: {}, pushover: 0, booked: {},
    chap: { n: 1, nights: 0, cheers: 0, season: 0 }, cheers: 0, flags: {}, seen: {}, later: [], tmr: null,
    rentAdj: 0, rival: { pull: cfg.rival.pull, rep: cfg.rival.rep }, regs: {}, coasters: [], gift: { n: 0, happy: 0 } };
}
/* An older bar gains what a newer one has, so a saved bar always loads. */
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
  /* the checker floor used to come with the bar: a bar still on it moves to the old planks and keeps the
     checker as its own, so switching back is free */
  if (b.layout.styles.floor === 'checker' && !b.layout.owned.includes('floor:checker')) { b.layout.styles = { ...b.layout.styles, floor: 'oldwood' }; b.layout.owned = b.layout.owned.concat(['floor:checker']); }
  b.stats = { safe: 0, perfect: 0, clean: 0, rep: b.rep || cfg.stars.repStart, bestTake: b.best || 0, nights: (b.night || 1) - 1, ...(b.stats || {}) };
  if (!Array.isArray(b.feats)) b.feats = [];
  if (!b.hires || typeof b.hires !== 'object') b.hires = {};
  /* recruiting arrived later: a hire from before it is an average one */
  if (!b.crew || typeof b.crew !== 'object') b.crew = {};
  if (b.applicants === undefined) b.applicants = null;
  /* the ad that is out, and the list the hiring agent brings for it in the morning */
  if (b.adOut === undefined) b.adOut = null;
  /* the house act, the ad out for one, and the list June brought: an older pub has none of it, and one this page cannot read is no act */
  b.act = tidyAct(cfg, b.act); if (!b.actOut || !Array.isArray(b.actOut.list)) b.actOut = null; if (!b.actList || !Array.isArray(b.actList.list)) b.actList = null;
  if (!b.glassBuy || typeof b.glassBuy !== 'object') b.glassBuy = {};
  if (!b.promo || typeof b.promo !== 'object') b.promo = { happy: 0 };
  /* tonight's prices: only a group and a level the game knows; anything else is the fair price */
  { const pr = {}; if (b.prices && typeof b.prices === 'object') for (const g in cfg.prices.groups) if (cfg.prices.levels[b.prices[g]] && b.prices[g] !== 'fair') pr[g] = b.prices[g]; b.prices = pr; }
  if (typeof b.pushover !== 'number') b.pushover = 0;
  if (!b.booked || typeof b.booked !== 'object') b.booked = {};
  /* the story arrived after the first bars were saved: an older bar keeps the chapter it had earned */
  if (!b.chap || typeof b.chap !== 'object') b.chap = { n: chapterByBuilt(cfg, b.built || {}), nights: 0, cheers: 0, season: 0 };
  if (typeof b.cheers !== 'number') b.cheers = 0;
  if (!b.flags || typeof b.flags !== 'object') b.flags = {};
  if (!b.seen || typeof b.seen !== 'object') b.seen = {};
  if (!Array.isArray(b.later)) b.later = [];
  if (b.tmr === undefined) b.tmr = null;
  if (typeof b.rentAdj !== 'number') b.rentAdj = 0;
  if (!b.rival || typeof b.rival !== 'object') b.rival = { pull: cfg.rival.pull, rep: cfg.rival.rep };
  /* the regulars' points and the coasters: only ones the game knows, so an older bar has none and a broken one is mended */
  { const rg = {}, top = cfg.regulars.hearts[cfg.regulars.hearts.length - 1]; if (b.regs && typeof b.regs === 'object') for (const id in cfg.regulars.list) { const n = b.regs[id]; if (Number.isInteger(n) && n > 0) rg[id] = Math.min(top, n); } b.regs = rg; }
  { const known = coasterList(cfg).map(c => c.id), have = Array.isArray(b.coasters) ? b.coasters : []; b.coasters = known.filter(id => have.includes(id)); }
  /* the daily gifts: the number of the last one banked here, and the happy hours on the house still to use */
  { const g = b.gift && typeof b.gift === 'object' ? b.gift : {}, int = (v, top) => (Number.isInteger(v) && v > 0 ? Math.min(top, v) : 0); b.gift = { n: int(g.n, 1000000), happy: int(g.happy, cfg.gift.keep) }; }
  return b;
}
/* ---------------------------------------------------------------- the regulars
   (the owner's cozy plan: "Regulars who remember"). `bar.regs` is a number a regular, the points of every visit so far. */
/* how many hearts so many points are */
export function heartsOf(cfg, pts) { let h = 0; for (const n of cfg.regulars.hearts) if ((pts || 0) >= n) h++; return h; }
/* the points still to go to the next heart, 0 when they have them all */
export function toNextHeart(cfg, pts) { const n = cfg.regulars.hearts.find(x => x > (pts || 0)); return n ? n - (pts || 0) : 0; }
/* ---------------------------------------------------------------- the daily gift
   (the owner's cozy plan). The sim has no date. It is told of a gift by the `gift` command, and the server checks that command
   against its own record before it plays the night (functions/_bar/api.js). `bar.gift.n` is the last gift banked in this pub, so
   none is paid twice. */
/* gift number `n` (1 is the first ever) for a pub in this chapter, and an account that has these pieces already */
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
/* WHO COMES ON A NIGHT, and who brings a friend. The day of the week and the hearts alone decide, so the night card can
   say it the night before and it is always true: nothing bought, booked or picked in between changes it. */
export function dueOn(cfg, night, regs) {
  const R = cfg.regulars, day = dayOf(night), out = Object.keys(R.list).filter(id => R.list[id].days.includes(day)).map(id => ({ id, friend: false }));
  let left = R.friends;
  for (let k = 0; k < out.length && left > 0; k++) { const d = out[(k + night) % out.length]; if (heartsOf(cfg, regs && regs[d.id]) >= R.friendAt) { d.friend = true; left--; } }
  return out;
}
/* what a regular calls the usual tonight: the first drink on their list the pub pours, else another of the same kind,
   else nothing and they order like anyone */
export function usualOf(ctx, id) {
  const r = ctx.cfg.regulars.list[id]; if (!r) return null;
  const fams = drinkFamilies(ctx);
  for (const d of r.usual) if (fams.some(f => f.drinks.includes(d))) return d;
  for (const d of r.usual) { const f = fams.find(f => f.fam === ctx.cfg.menu.family[ctx.cfg.drinks[d].line]); if (f) return f.drinks[0]; }
  return null;
}
/* they know you, and they are waiting on the usual: no order to take, and one tap fetches it (`use` 'u') */
export const usualUp = (p) => !!p && !!p.who && p.knows && p.state === 'want' && !!p.taken && p.want === p.usual;
/* A VISIT IS OVER, and it went as it went: up to three points, once a visit, and never any taken away */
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
/* Every coaster there is, in the order the page shows them: a drink ('d:lager'), a regular ('r:dot'), a big night
   ('n:playoff'). A drink that only a story choice opens (`unlock.flag`) is `rare`: it counts once you have it or could. */
export function coasterList(cfg) {
  const out = [];
  for (const line of Object.values(cfg.menu.lines).filter((l, i, a) => a.indexOf(l) === i)) for (const d in cfg.drinks) if (cfg.drinks[d].line === line) out.push({ id: 'd:' + d, kind: 'drink', of: d, rare: !!(cfg.drinks[d].unlock && cfg.drinks[d].unlock.flag) });
  for (const r in cfg.regulars.list) out.push({ id: 'r:' + r, kind: 'regular', of: r, rare: false });
  for (const n of cfg.bigOrder) out.push({ id: 'n:' + n, kind: 'night', of: n, rare: false });
  return out;
}
/* the ones this pub can collect: a rare one only when it is in hand, or the story has opened it */
export function coastersFor(cfg, have, flags) { return coasterList(cfg).filter(c => !c.rare || (have || []).includes(c.id) || !!(flags || {})[cfg.drinks[c.of].unlock.flag]); }
function coaster(S, ctx, id) {
  if (S.coasters.includes(id)) return;
  S.coasters.push(id); S.newCoasters.push(id);
  fx(S, 'coaster', S.player.x, S.player.y, id);
}
export function makeCtx(bar, cfg, mapIgnored) {
  const layout = bar.layout || defaultLayout();
  const map = buildMap(layout);
  const ctx = { cfg, map, dt: 1 / cfg.tickHz, built: { ...bar.built }, layout, vibe: vibeOf(layout, cfg) };
  ctx.seats = seatsOf(map, layout, cfg.items);
  return ctx;
}
export function upgradeList(cfg) {
  return Object.keys(cfg.economy.upgrades).sort((a, b) => cfg.economy.upgrades[a].order - cfg.economy.upgrades[b].order);
}
export function stationOpen(ctx, id) { const s = ctx.map.stations[id]; return !!s && (!s.needs || !!ctx.built[s.needs]); }
export function drinksOnTap(ctx) {
  return ['tap0', 'tap1', 'tap2'].filter(id => stationOpen(ctx, id)).map(id => ctx.map.stations[id].drink);
}
/* THE GOAL FOLLOWS YOUR STAFF (the owner, 2026-12-10). Seats count toward the goal only as far as there are hands to
   serve them: you, and everyone hired who pours (`hands`), `perHand` seats each. Tables with nobody to work them do
   not raise the goal. */
export function handsOf(cfg, hires) { let n = 1; for (const k in hires || {}) if (hires[k] && cfg.hires[k] && (cfg.hires[k].works === 'tables' || cfg.hires[k].works === 'stools')) n++; return n; }
export function goalOfNight(cfg, night, seats, hands) {
  const g = cfg.economy.goal, served = Math.min(seats || 6, (hands || 1) * g.perHand);
  const cap = Math.round(g.max * Math.min(g.seatCap, Math.max(g.seatFloor, served / 6)));
  return Math.min(cap, g.base + g.perNight * (night - 1));
}
/* THE FIRST NIGHTS run smaller and shorter (`config.js` `early`): what this night is times, all 1 once past them */
export function earlyOf(cfg, night) { return (cfg.early || [])[night - 1] || { crowd: 1, len: 1, goal: 1 }; }
/* THE WEATHER TONIGHT: 'clear', 'rain' or 'snow' (`config.js` `weather`). It comes from the night's number and the pub's
   seed, so a night has the same weather every time it is opened, on any phone. The first night is always clear, and it
   snows only in winter. Nothing in the sim reads it: the page dresses the night with it. */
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
/* VIBE: what the room reads as. Every style, piece and upgrade carries tags; the shares of the
   tags decide the crowd (see CONFIG.vibes). */
/* THE MENU: what each line pours (the start, changed by the bar), and whether a line is open yet */
export function menuOf(cfg, layout) { return { ...cfg.menu.start, ...(layout.menu || {}) }; }
export function lineOpen(cfg, built, id) { const n = cfg.menu.needs[id]; return !n || !!built[n]; }
/* a drink poured in two holds: the spirit, then the rest (a mixed drink, a cocktail) */
/* RECIPES (config `recipe`): a mixed drink or cocktail is poured one ingredient at a time, each up to its line.
   recipeOf gives the steps: the ingredient, its share of the drink (r) and the level its line sits at (to). */
export function recipeOf(cfg, D) {
  if (!D || !D.recipe) return null;
  let R = 0; for (const s of D.recipe) R += s[1];
  const full = cfg.recipe.line * cfg.pour.full; let c = 0;
  return D.recipe.map(([ing, n]) => { c += n; return { ing, n, r: n / R, to: full * c / R }; });
}
/* how close a recipe came: the ratio's match, times how close the glass is to its line. `parts` is what went
   in, [ingredient, amount] each. Anything that is not in the recipe counts against the ratio in full. */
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
/* the recipe's next ingredient that is not in the glass yet, or null when they all are */
export function nextIng(cfg, D, parts) { const rec = recipeOf(cfg, D); if (!rec) return null; const r = rec.find(r => partOf(parts, r.ing) <= 0); return r ? r.ing : null; }
/* how much of the glass a hold pours each second: a recipe's ingredient, or the drink's own pour */
export function pourRate(cfg, D, ing) { return D.recipe ? cfg.ingredients[ing].rate : 1 / D.fillS; }
/* the level a hold of one ingredient should stop at: where the glass stands, plus what the recipe still wants
   of it. Null for something the recipe does not take. */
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

/* THE STATIONS (config `menu.groups`; the owner, 2026-12-07: "each station should have a button, like taps,
   Fridge, cocktail ... so then the user has to select which drink to pour or which ingredients to use").
   A station is a group of lines. You walk to it, then pick what to pour there. */
export function groupOf(cfg, line) { for (const g in cfg.menu.groups) if (cfg.menu.groups[g].lines.includes(line)) return g; return null; }
export function groupLines(ctx, g) { return ctx.cfg.menu.groups[g].lines.filter(id => stationOpen(ctx, id)); }
/* everything on hand at a recipe station: each ingredient its drinks take, in the order they come up */
export function wellOf(ctx, g) {
  const out = [];
  for (const id of groupLines(ctx, g)) { const D = ctx.cfg.drinks[ctx.map.stations[id].drink]; for (const r of (D && D.recipe) || []) if (!out.includes(r[0])) out.push(r[0]); }
  return out;
}
/* THE TRAY: how many drinks it carries, with the bigger trays bought (config `economy.upgrades`, `tray`) */
export function traySize(cfg, built) { let n = cfg.player.tray; for (const id in cfg.economy.upgrades) if (built && built[id]) n += cfg.economy.upgrades[id].tray || 0; return n; }

/* GLASSWARE (config `glasses`): the rack a drink goes out from, and how many a rack holds */
const STEM = { rocks: 'rocks', tall: 'tall', mug: 'mug', martini: 'stem', coupe: 'stem', wine: 'stem' };
export function glassFor(cfg, D) {
  if (!D) return null;
  switch (D.kind) {
    case 'beer': return 'pint'; case 'shot': return 'shot'; case 'mixed': return 'tall'; case 'wine': return 'stem'; case 'rocks': return 'rocks';
    case 'cocktail': return STEM[D.glass] || 'rocks';
  }
  return null;
}
function usedUp(S, D, d) { if (D.recipe) { for (const [ing] of D.recipe) S.used[ing] = (S.used[ing] || 0) + 1; } else if (D.kind !== 'water' && D.kind !== 'food') S.used[d] = (S.used[d] || 0) + 1; }
export function rackSize(cfg, built, g, buy) { return cfg.glasses.racks[g].n + (built && built.glassware ? cfg.glasses.more : 0) + (buy && buy[g] || 0) * cfg.glasses.buy.n; }
/* how many sets of each glass the shelves hold: more with every room you expand into */
export function glassSpace(cfg, layout) { let n = cfg.glasses.buy.space; for (const k in cfg.expand) if (layout && layout[k]) n += cfg.glasses.buy.perRoom; return n; }
/* THE HOUSE ACT (`CONFIG.acts`): { id: who, st: { talent, charm }, wage, days: [0 to 6], n: nights played, photo } */
function tidyAct(cfg, a) {
  if (!a || typeof a !== 'object' || !cfg.acts.who[a.id] || !a.st) return null;
  const st = {}; for (const k of cfg.acts.job.stats) st[k] = clamp(Number.isInteger(a.st[k]) ? a.st[k] : cfg.recruit.mid, 1, 10);
  return { id: a.id, st, wage: typeof a.wage === 'number' && a.wage >= 0 ? a.wage : actWage(cfg, st), days: [0, 1, 2, 3, 4, 5, 6].filter(d => Array.isArray(a.days) && a.days.includes(d)), n: Math.max(0, a.n | 0), photo: a.photo ? 1 : 0 };
}
/* a framed photo of this act: on the wall, or put away */
export const hasPhoto = (L, id) => L.items.concat(L.away || []).some(o => o.id === 'frame' && o.fin === id);
/* is what this kind of act needs standing in the pub? */
export const actPlace = (cfg, layout, kind) => layout.items.some(o => o.id === cfg.acts.kinds[kind].place);
export const actStay = (cfg, st) => cfg.acts.stay[0] + (cfg.acts.stay[1] - cfg.acts.stay[0]) * (st.talent - 1) / 9;
export const actTip = (cfg, st, day) => cfg.acts.tip * st.charm / 10 * cfg.acts.room[day];
export const actWage = (cfg, st) => { const P = cfg.acts.job.pay; return round5(P.base + P.talent * st.talent + P.charm * st.charm); };
/* why the house act is not on, on a night with this day and event, or null when they play */
export function actOff(cfg, act, layout, day, event) {
  if (!act) return 'none';
  if (!act.days.includes(day)) return 'day';
  if (event && cfg.events[event] && !cfg.events[event].big) return 'event';
  return actPlace(cfg, layout, cfg.acts.who[act.id].kind) ? null : 'place';
}
/* who performs tonight: whoever is booked, else the house act on one of their nights. A wage is owed only for a night played */
function castAct(S, cfg) {
  const EV = S.event && cfg.events[S.event], was = S.show;
  const as = (st) => ({ stay: actStay(cfg, st), tip: actTip(cfg, st, S.day), talent: st.talent });
  if (EV && EV.act) S.show = { id: EV.act, house: 0, ...as(cfg.acts.booked[EV.act]) };
  else if (!actOff(cfg, S.act, S.layout, S.day, S.event)) S.show = { id: S.act.id, house: 1, wage: S.act.wage, ...as(S.act.st) };
  else S.show = null;
  S.wages += (S.show && S.show.wage || 0) - (was && was.wage || 0);
}
/* the acts an ad brings: only ones this pub has a place for, and nobody twice */
export function actsFor(cfg, seed, ad, k, layout, not) {
  const A = cfg.recruit.ads[ad], J = cfg.acts.job, R = cfg.recruit, g = { rng: mixSeed((seed | 0) + 32452843, k) }, out = [];
  const pool = Object.keys(cfg.acts.who).filter(id => id !== not && actPlace(cfg, layout, cfg.acts.who[id].kind));
  while (out.length < A.n && pool.length) {
    const id = pool.splice(rngInt(g, 0, pool.length - 1), 1)[0], st = {}; let sum = 0;
    for (const s of J.stats) { st[s] = rngInt(g, A.lo, A.hi); sum += st[s]; }
    const avg = sum / J.stats.length;
    out.push({ id, st, fee: round5(J.cost * (R.fee[0] + R.fee[1] * avg)), wage: actWage(cfg, st) });
  }
  return out;
}
/* RECRUITING: a hire's ratings, and what a rating does. An average hire (no ratings saved) rates mid on everything. */
export function crewStats(cfg, crew, role) { const c = crew && crew[role], out = {}; for (const k of cfg.hires[role].stats || []) out[k] = c && c.st && typeof c.st[k] === 'number' ? c.st[k] : cfg.recruit.mid; return out; }
export const lean = (cfg, st, k) => 1 + ((st && typeof st[k] === 'number' ? st[k] : cfg.recruit.mid) - cfg.recruit.mid) * cfg.recruit[k];
export function wageOf(cfg, crew, role) { const c = crew && crew[role]; return c && typeof c.wage === 'number' ? c.wage : cfg.hires[role].wage; }
const round5 = (v) => Math.round(v / 5) * 5;
/* the applicants an ad brings: drawn from the bar's seed, the night and how many ads tonight, so a replay draws the same people */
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
  /* what you pour counts for more than a piece of decor (the owner, 2026-12-03: the type of bar "depends on what drinks you decide to sell") */
  for (const d of onMenu(cfg, built, layout)) add(cfg.drinks[d] && cfg.drinks[d].tags, cfg.vibes.menuWeight);
  for (const k in layout.styles) { const st = cfg.styles[k] && cfg.styles[k][layout.styles[k]]; if (st) add(st.tags); }
  for (const it of layout.items) { const d = cfg.items[it.id]; if (d) add(d.tags); }
  for (const id in built) { const u = cfg.economy.upgrades[id]; if (u) add(u.tags); }
  let total = 0, top = null; for (const t in pts) { total += pts[t]; if (!top || pts[t] > pts[top]) top = t; }
  const share = {}; for (const t in pts) share[t] = total ? pts[t] / total : 0;
  return { pts, share, top, total };
}
/* what an unlock asks of the bar right now: nights run, upgrades, chapter, staff, TVs, seats, tables, a stage, taps, a vibe */
export function unlockInfo(cfg, night, built, hires, layout, chapter, chap, flags) {
  const map = buildMap(layout), seats = seatsOf(map, layout, cfg.items), per = {};
  for (const st of seats) if (st.table) per[st.table] = (per[st.table] || 0) + 1;
  const count = (id) => layout.items.filter(o => o.id === id).length;
  return { nights: night, built, chapter: chapter || chapterByBuilt(cfg, built), cheers: chap ? chap.cheers : 0, nightsIn: chap ? chap.nights : 0, flags: flags || {}, hires: Object.keys(hires || {}).length,
    tvs: (built.tv ? 1 : 0) + count('tvwall'), seats: seats.length, tables: Object.keys(per).length, table: Math.max(0, ...Object.values(per)),
    stage: count('stage'), piano: count('piano'), taps: 2 + (built.tap3 ? 1 : 0), stools: map.stools.length, vibe: vibeProfile(cfg, built, layout).share };
}
/* the checklist an unlock asks for: each line, and whether the bar has it */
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
/* the big night on a given night, if any: one a week from Chapter 2, in bigOrder */
export function bigNightOn(cfg, info, night) {
  if (info.chapter < 2) return null;
  const id = cfg.bigOrder[Math.floor((night - 1) / 7) % cfg.bigOrder.length], ev = cfg.events[id];
  return dayOf(night) === ev.day && !unlockMiss(cfg, ev, info) ? id : null;
}
/* the weekly events, and whether each can be booked for a given night */
export function eventsFor(cfg, info, night) {
  const big = bigNightOn(cfg, info, night);
  return Object.keys(cfg.events).filter(id => !cfg.events[id].big).map(id => {
    const ev = cfg.events[id], miss = unlockMiss(cfg, ev, info);
    const why = miss || (!ev.days.includes(dayOf(night)) ? 'Only on ' + ev.days.map(d => cfg.week.days[d]).join(', ') + '.' : big ? 'Tomorrow is ' + cfg.events[big].name + '.' : null);
    return { id, ok: !why, why };
  });
}

/* The chapter the bar is in: the highest whose needs are all built. */
/* a triangle wave, 0 to 1 and back, one cycle per unit: the fight meter and the wobble use it */
export function tri(x) { const f = x - Math.floor(x); return f < 0.5 ? f * 2 : 2 - f * 2; }
export function fightMarker(S, cfg) { return S.fight ? tri((S.tick - S.fight.t0) / (cfg.trouble.fight.periodS * cfg.tickHz)) : 0; }
/* a drink or two in you makes you better company */
function hosp(S, cfg) { const st = stageOf(cfg, S.me.buzz); return st === 'chatty' || st === 'loud'; }
/* The chapter by what is built: the rule before the story. Only an older saved bar uses it, once. */
export function chapterByBuilt(cfg, built) {
  let n = 1;
  for (const c of cfg.chapters) if (c.unlock && c.unlock.builds && c.unlock.builds.every(id => built[id])) n = Math.max(n, c.n);
  return n;
}
export function chapterName(cfg, n) { const c = cfg.chapters.find(x => x.n === n); return c ? c.name : ''; }
/* THE STORY'S CLOCK. The level sets how hard the asks are: the chapter, plus a step for every season after the last. */
export const levelOf = (chap) => chap.n + (chap.season || 0);
export const lastChapter = (cfg) => cfg.chapters[cfg.chapters.length - 1].n;
/* what the next chapter (or season) needs: the room, the cheers, the nights. null at none. */
export function nextChapter(cfg, chap) {
  const last = lastChapter(cfg);
  if (chap.n < last) { const c = cfg.chapters.find(x => x.n === chap.n + 1); return { n: c.n, name: c.name, season: 0, unlock: { ...(c.unlock || {}), cheers: c.cheers, nightsIn: c.nights } }; }
  const k = (chap.season || 0) + 1, Z = cfg.season;
  return { n: last, name: 'Season ' + (k + 1), season: k, unlock: { cheers: Z.cheers + Z.step * (k - 1), nightsIn: Z.nights } };
}
/* RENT: what Mrs. Petrakis takes each week, and whether tonight is the night */
export function rentOf(cfg, bar) { return cfg.rent.base + cfg.rent.perChapter * (bar.chap.n - 1) + (bar.rentAdj || 0); }
export const rentNight = (cfg, night) => dayOf(night) === cfg.rent.day;
export function chapterLabel(cfg, chap) { return chap.season ? 'Season ' + (chap.season + 1) : 'Chapter ' + chap.n + ': ' + chapterName(cfg, chap.n); }
/* THE ASKS: two a night, drawn from the open ones by the night's own seed, so a replay draws the same two. */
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
/* THE MORNING'S CARD: one that came back for you first, then the chapter's beats in order, then any open card
   not seen lately. None when nothing fits: a quiet morning. */
export function cardFor(cfg, bar) {
  const C = cfg.story.cards, night = bar.night, chap = bar.chap;
  const due = bar.later.filter(l => l.at <= night && C[l.card]).sort((a, b) => a.at - b.at || (a.card < b.card ? -1 : 1))[0];
  if (due) return due.card;
  const ids = Object.keys(C).filter(id => !C[id].follow && (C[id].chapter || 1) <= chap.n && (!C[id].flag || bar.flags[C[id].flag]));
  const beat = ids.find(id => C[id].beat && (C[id].chapter || 1) === chap.n && !bar.seen[id]);
  if (beat) return beat;
  /* something that comes once, on the first morning with nothing else to tell */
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
/* The chance a patron stays for one more, from the games in the room (`CONFIG.games`) and the house act. One cap for all of it. */
export function gamesChance(ctx, more) {
  const g = ctx.cfg.games; let c = more || 0;
  for (const it of ctx.layout.items) if (it.id !== 'max' && g[it.id]) c += g[it.id];
  return Math.min(g.max, c);
}
/* what the pieces in the room do for everyone (`patience` on an item): once each, however many there are */
function itemMul(ctx, key) { let m = 1; const had = {}; for (const it of ctx.layout.items) { const d = ctx.cfg.items[it.id]; if (d && d[key] && !had[it.id]) { had[it.id] = 1; m *= d[key]; } } return m; }
const vibeMul = (ctx, k) => { const v = ctx.cfg.vibe[k]; return 1 + Math.min(v[1], ctx.vibe * v[0]); };

/* ---------------------------------------------------------------- a night */
export function startNight(barIn, cfg, mapIgnored) {
  const bar = upgradeBar(barIn, cfg);
  const ctx = makeCtx(bar, cfg);
  const S = {
    v: cfg.version, no: bar.night, seed: mixSeed(bar.seed, bar.night), rng: 0, tick: 0, phase: 'open', t: 0, iced: false,
    built: { ...bar.built }, bank: bar.cash, rep: bar.rep, goal: goalOfNight(cfg, bar.night, ctx.seats.length, handsOf(cfg, bar.hires)), spent: 0, bought: [],
    layout: JSON.parse(JSON.stringify(bar.layout)), feats: bar.feats.slice(), stats0: { ...bar.stats }, newFeats: null,
    hires: { ...bar.hires }, crew: JSON.parse(JSON.stringify(bar.crew)), applicants: bar.adOut ? { ...JSON.parse(JSON.stringify(bar.adOut)), agent: true } : bar.applicants ? JSON.parse(JSON.stringify(bar.applicants)) : null, adOut: null, ads: 0, glassBuy: { ...bar.glassBuy }, promo: { ...bar.promo }, prices: { ...bar.prices }, pushover: bar.pushover, rushAt: 0, wages: 0, claimed: [], staff: [], kitchen: [], food: 0, chapter: bar.chap.n, chap: { ...bar.chap },
    player: { x: 1.4, y: 8.4, face: 1, path: [], steer: null, task: null, queue: [], at: null, tray: [], fill: 0, pouring: false, walking: false, stage: 0, lvl0: 0, parts: [], dirty: [], glass: null },
    patrons: [], nextId: 1, seats: ctx.seats.map(() => 0), mess: ctx.seats.map(() => 0), glassAt: ctx.seats.map(() => []), bussed: 0, arrivals: [], line: [], cash: ctx.seats.map(() => 0), cashN: 0, rides: ctx.map.rideSpot.map(() => 0),
    take: 0, stock: 0, sales: 0, tips: 0, served: 0, safe: 0, gaveUp: 0, overServed: 0, turned: 0, waste: 0, stuck: 0, waters: 0, guests: 0, perfect: 0, streak: 0, bestStreak: 0,
    trouble: 0, choice: 0, fight: null, lawsuit: 0, brawls: 0, kicked: 0, fightsWon: 0, fightsLost: 0, myDrinks: 0, me: { buzz: 0 },
    scores: [], fx: [], fxN: 0, queue: [], log: [], done: false, result: null,
  };
  S.rng = S.seed;
  /* the cook has no body: their speed cooks faster, their skill earns a better tip on the food */
  const ck = bar.hires.cook ? crewStats(cfg, bar.crew, 'cook') : null;
  S.cookMul = ck ? lean(cfg, ck, 'speed') : 1; S.foodMul = ck ? lean(cfg, ck, 'skill') : 1;
  /* every rack starts the night clean; the washer is empty */
  S.clean = {}; for (const g in cfg.glasses.racks) S.clean[g] = rackSize(cfg, bar.built, g, bar.glassBuy);
  S.bin = []; S.washer = { in: [], t: 0, ready: false };
  /* what was poured from each bottle tonight (a drink, or a recipe's ingredients): the bottles on the bar go down by it */
  S.used = {};
  /* THE STORY: tonight's two asks, the morning's card (shown once you lock up), and what this morning's choice did to tonight */
  S.asks = asksFor(cfg, bar); S.card = cardFor(cfg, bar); S.picked = null; S.said = ''; S.storyRep = 0; S.cheerBonus = 0;
  /* THE REGULARS' points and the coasters so far, and what tonight adds to them */
  S.regs = { ...bar.regs }; S.met = []; S.coasters = bar.coasters.slice(); S.newCoasters = []; S.nextBig = null; S.gift = { ...bar.gift };
  S.flags = { ...bar.flags }; S.later = bar.later.filter(l => !(S.card && l.card === S.card && l.at <= bar.night)).map(l => ({ ...l }));
  const T = bar.tmr || {};
  S.tmr = T; S.tipMul = T.tips || 1; S.patMul = T.patience || 1;
  S.rent = rentNight(cfg, bar.night) ? rentOf(cfg, bar) : 0; S.rentAdd = 0; S.rivalAdj = 0;
  S.rival = bar.flags.rivalOpen ? { ...bar.rival } : null;
  /* THE WEEK: the day, and the night's event (a big night, or what was booked) */
  const info = unlockInfo(cfg, bar.night - 1, bar.built, bar.hires, bar.layout);
  S.day = dayOf(bar.night);
  S.event = bigNightOn(cfg, info, bar.night) || (bar.booked[bar.night] && cfg.events[bar.booked[bar.night]] ? bar.booked[bar.night] : null);
  /* an act booked for a piano or a stage that has gone since: the booking is off, and the money comes back */
  { const e = S.event && cfg.events[S.event]; if (e && e.act && !actPlace(cfg, bar.layout, cfg.acts.who[e.act].kind)) { S.bank += e.cost; S.event = null; } }
  const EV = S.event ? cfg.events[S.event] : null;
  const E = earlyOf(cfg, bar.night), svc = Math.round(cfg.night.serviceS * E.len);
  S.serviceS = svc + (EV && EV.overtimeS || 0);
  S.moments = EV && EV.moments ? EV.moments.map(m => ({ ...m, done: false })) : [];
  S.green = !!(EV && EV.green); S.brideId = 0; S.brideSafe = false; S.booking = null; S.reserved = 0;
  /* a big party has a reservation: their table is held until they walk in */
  if (EV && EV.waves && EV.waves.some(w => w.kind === 'bach')) {
    const per = {}; for (const st of ctx.seats) if (st.table) per[st.table] = (per[st.table] || 0) + 1;
    let best = 0; for (const t in per) if (!best || per[t] > per[best]) best = +t;
    S.reserved = best;
  }
  S.goal = Math.round(S.goal * (cfg.week.goalBase + cfg.week.goalCrowd * cfg.week.crowd[S.day]) * (EV && EV.goal || 1) * (T.goal || 1) * E.goal);
  /* the hires who work tonight: the server on the tables, the bartender on the stools; the cook has no body here */
  for (const role of Object.keys(cfg.hires)) if (S.hires[role]) clockIn(S, cfg, role);
  /* THE ENTERTAINMENT: the house act, the list June brings for one, and who plays tonight */
  S.act = bar.act ? JSON.parse(JSON.stringify(bar.act)) : null; S.actOut = null; S.show = null;
  S.actList = bar.actOut ? { ...JSON.parse(JSON.stringify(bar.actOut)), agent: true } : bar.actList ? JSON.parse(JSON.stringify(bar.actList)) : null;
  castAct(S, cfg);
  /* THE ARRIVALS. Drawn once, up front, so the door list never moves with what the player does. */
  const a = cfg.arrive;
  const mul = (a.repMul[0] + a.repMul[1] * bar.rep) * upgradeMul(ctx, 'arrive') * levelMul(ctx, 'arrive') * vibeMul(ctx, 'arrive') * (a.seatMul[0] + a.seatMul[1] * ctx.seats.length / 6)
    * cfg.week.crowd[S.day] * (EV && EV.crowd || 1) * (T.crowd || 1) * E.crowd * (S.rival ? 1 - S.rival.pull : 1)
    * priceGroupsOpen(cfg, bar.built, bar.layout).reduce((m, g) => m + cfg.prices.levels[bar.prices[g] || 'fair'].crowd, 1);
  const span = cfg.night.lastCallMin - cfg.night.openMin;
  /* the room's vibe shifts the crowd: more regulars in a dive, more of the party crowd in a party spot */
  const prof = vibeProfile(cfg, bar.built, bar.layout);
  S.vibe = prof.top;
  const vmul = (kind) => { const c = cfg.vibes.crowd[kind]; if (!c) return 1; let m = c.base; for (const t in prof.share) if (c[t]) m += prof.share[t] * c[t]; return m; };
  /* the regulars whose day it is are among the regulars who come, and they always come. A friend is one more. */
  const due = dueOn(cfg, bar.night, S.regs);
  for (const kind of ['regular', 'afterwork', 'party']) {
    const k = a[kind], named = kind === 'regular' ? due.slice() : [];
    let n = Math.max(named.length, Math.max(named.length, Math.round((k.n + k.nPerNight * (bar.night - 1)) * mul * vmul(kind))) + (T.kinds && T.kinds[kind] || 0));
    while (n > 0) {
      const g = k.group ? Math.min(n, rngInt(S, k.group[0], k.group[1])) : 1;
      const at = rngRange(S, k.from, k.to) / span * svc, d = named.shift();
      const ar = { at: Math.round(at * cfg.tickHz) / cfg.tickHz, kind, n: g };
      if (d) ar.who = d.id;
      S.arrivals.push(ar);
      if (d && d.friend) S.arrivals.push({ at: ar.at + 1, kind, n: 1, pal: d.id });
      n -= g;
    }
  }
  /* the rushes, and the happy hour crowd if it was promoted */
  const waves = cfg.arrive.rushes.map(r => ({ ...r, n: r.n + r.nPerNight * (bar.night - 1) }));
  if (happyOn(bar.promo)) waves.push({ ...cfg.happy, n: cfg.happy.extra });
  /* and some only walk in when the room calls them: fans to a sports bar, couples to a lounge */
  for (const kind in cfg.vibes.walkIn) { const w = cfg.vibes.walkIn[kind]; waves.push({ ...w, kind, n: w.n * prof.share[w.tag] }); }
  if (EV && EV.waves) for (const w of EV.waves) waves.push({ ...w, fixed: !!EV.big && w.kind === 'bach' });
  /* a morning's choice can send people tonight: a fixed count, through the evening */
  if (T.walkIn) for (const kind in T.walkIn) waves.push({ kind, n: T.walkIn[kind], from: cfg.story.walkIn.from, to: cfg.story.walkIn.to, group: cfg.story.walkIn.group, fixed: true });
  for (const w of waves) {
    let n = w.fixed ? w.n : Math.round(w.n * mul);
    while (n > 0) {
      const g = Math.min(n, rngInt(S, w.group[0], w.group[1]));
      const at = rngRange(S, w.from, w.to) / span * svc;
      S.arrivals.push({ at: Math.round(at * cfg.tickHz) / cfg.tickHz, kind: w.kind, n: g });
      n -= g;
    }
  }
  S.arrivals.sort((p, q) => p.at - q.at || (p.kind < q.kind ? -1 : 1));
  /* SPACED AT THE DOOR (the owner, 2026-12-08: "we should stagger guests more"): two parties never walk in on each other's
     heels. Each waits `gapS` after the one before, less on a night so full that the gaps would not fit. */
  const gap = Math.min(a.gapS, svc * 0.8 / Math.max(1, S.arrivals.length)), endAt = svc * 0.97;
  let lastAt = -1e9;
  for (const ar of S.arrivals) {
    if (ar.at - lastAt < gap) ar.at = Math.min(Math.max(ar.at, endAt), Math.round((lastAt + gap) * cfg.tickHz) / cfg.tickHz);
    lastAt = ar.at;
  }
  return S;
}
/* LEVELS (`config.js` `upgrade`): what a piece is at, what the next one costs, and what all of them are worth */
export function pieceLevel(layout, id) { return Math.max(1, ((layout && layout.lv) || {})[id] | 0); }
export function levelTier(cfg, lv) { let t = 0; cfg.upgrade.tiers.forEach((x, i) => { if (lv >= x.from) t = i; }); return t; }
export function levelCost(cfg, id, lv) {
  const u = cfg.upgrade, d = u.pieces[id]; let c = d.base;
  for (let k = 1; k < lv; k++) c *= d.grow;
  return Math.round(c / u.round) * u.round;
}
/* why the next level cannot be bought yet, or null when it can (cash aside) */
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
/* The zones in order: 0 the lane behind the bar, 1 the strip south of the
   bar, 2 the floor, 3 the patio. map.flap[z] joins zone z to zone z + 1. */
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
/* STEERING with the keys: where the bartender may stand. The counter is solid, the lane behind the bar ends
   where the bar does, and the patio is only reached through its doorway. */
function canStand(map, x, y) {
  const r = map.room, c = map.counter, m = 0.15;
  /* the counter runs to the back wall: the only way round it is past its south end */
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
  /* straight on if the way is clear, else slide along whatever is in the way */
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
/* A group of n wants a whole table to itself; a single takes a stool first. */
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
  /* people leave a regular's stool for them while they are still due and there is another seat */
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
/* a regular's own stool, when the pub has it and it is free and clean; a friend sits beside whoever brought them */
function ownSeat(S, ctx, who, pal) {
  const ok = (i) => ctx.seats[i] && ctx.seats[i].kind === 'stool' && !S.seats[i] && !S.mess[i];
  if (who) { const i = cfgStool(ctx, who); return ok(i) ? i : -1; }
  const q = pal ? S.patrons.find(p => p.who === pal && p.seat >= 0 && ctx.seats[p.seat].kind === 'stool') : null;
  return q ? (ok(q.seat + 1) ? q.seat + 1 : ok(q.seat - 1) ? q.seat - 1 : -1) : -1;
}
function spawnGroup(S, ctx, kind, n, who, pal) {
  const own = ownSeat(S, ctx, who, pal), idx = own >= 0 ? [own] : findSeats(S, ctx, n, kind);
  /* no room for all of them: they wait at the door. The booked party is the one that sits as it can. */
  if (idx.length < n && kind !== 'bach') { joinLine(S, ctx, kind, n, who, pal); return; }
  if (kind === 'bach') S.reserved = 0;
  if (idx.length < n) S.turned += n - idx.length;
  if (!idx.length) { fx(S, 'turned', ctx.map.doorIn[0], ctx.map.doorIn[1], 'Full. They left.'); return; }
  for (const i of idx) spawn(S, ctx, kind, i, who, pal);
}
/* THE LINE AT THE DOOR (the owner, 2026-12-09). A party with nowhere to sit waits just inside the door, one of them
   holding the place, and is seated the moment the room has seats for all of them. They wait `door.waitS` and then
   leave. The line holds `door.lineMax` parties: past that the door is turned away from, as it always was. */
export const lineSpot = (map, i) => [map.doorIn[0] - 0.7 - 0.5 * i, 0.6];   // along the front wall, clear of the sidewalk sign
function joinLine(S, ctx, kind, n, who, pal) {
  const D = ctx.cfg.door, map = ctx.map;
  /* a regular and the friend they bring are never turned away at the door: they wait, however long the line */
  if (S.line.length >= D.lineMax && !who && !pal) { S.turned += n; fx(S, 'turned', map.doorIn[0], map.doorIn[1], 'Full. They left.'); return; }
  const e = { id: S.nextId++, kind, n, t: D.waitS, look: rngInt(S, 0, 1 << 20), x: map.door[0], y: map.door[1], face: -1, path: [] };
  if (who) { e.who = who; e.look = ctx.cfg.regulars.list[who].look; }
  if (pal) e.pal = pal;
  S.line.push(e);
  if (S.line.length === 1) fx(S, 'note', map.doorIn[0], map.doorIn[1], 'No seats. They wait.');
}
function stepLine(S, ctx) {
  const map = ctx.map, dt = ctx.dt;
  for (let i = 0; i < S.line.length; i++) {
    const e = S.line[i];
    /* first in the line that fits: a pair is not kept out by the four ahead of them */
    const own = ownSeat(S, ctx, e.who, e.pal), idx = own >= 0 ? [own] : findSeats(S, ctx, e.n, e.kind);
    if (idx.length >= e.n) {
      S.line.splice(i--, 1);
      let lead = true;
      for (const k of idx) { const p = spawn(S, ctx, e.kind, k, e.who, e.pal); if (lead) { p.x = e.x; p.y = e.y; p.look = e.look; lead = false; } }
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
function spawn(S, ctx, kind, seatIdx, who, pal) {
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
  /* ONE OF THE REGULARS: their name, their look, and what they call the usual tonight. With a heart they know you. */
  if (who) {
    const R = cfg.regulars, r = R.list[who], h = heartsOf(cfg, S.regs[who]);
    p.who = who; p.name = r.name; p.look = r.look; p.hearts = h; p.knows = h >= R.usualAt; p.usual = usualOf(ctx, who); p.tipUp = 1 + R.tipStep * Math.max(0, h - 1); p.perf = 0;
  } else if (pal) p.pal = pal;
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
    if (p.state === 'drink' || p.state === 'rest' || p.state === 'settle') { p.plan = Math.max(p.plan, p.drinks + 1); orderNext(S, ctx, p); }
  }
}
function setState(S, p, st, t) { p.state = st; p.t = t || 0; p.since = S.tick; }
function chooseWant(S, ctx, p) {
  const K = ctx.cfg.patrons.kinds[p.kind], taps = drinksOnTap(ctx);
  /* the kitchen: one plate a patron, likelier once the drinks kick in */
  /* which line, then which drink on it: each crowd leans toward what it likes */
  const pick = (ids) => {
    let sum = 0; const w = ids.map(d => { const l = ctx.cfg.drinks[d].likes; const x = l && l[p.kind] || 1; sum += x; return x; });
    let r = rngNext(S) * sum;
    for (let i = 0; i < ids.length; i++) { r -= w[i]; if (r < 0) return ids[i]; }
    return ids[ids.length - 1];
  };
  if (ctx.built.kitchen && !p.ate && !p.fired && rngNext(S) < K.food * priceLevel(S.prices, ctx.cfg, 'wings').orders * (p.buzz >= ctx.cfg.buzz.loud ? 2 : 1)) return pick(ctx.built.boards ? ['wings', 'fries', 'charcuterie'] : ['wings', 'fries']);
  /* a regular has the usual */
  if (p.usual) return p.usual;
  /* WHAT KIND OF DRINK (the owner, 2026-12-03: "the type of bar you are also depends on what drinks you decide to
     sell"): the kinds the bar pours tonight, each as much as this crowd leans to it, then a drink of that kind */
  const fams = drinkFamilies(ctx), O = K.orders || {};
  let sum = 0; const w = fams.map(f => { const x = (O[f.fam] || 0) * priceLevel(S.prices, ctx.cfg, f.drinks[0]).orders; sum += x; return x; });
  if (sum <= 0) return pick(taps);
  let r = rngNext(S) * sum;
  for (let i = 0; i < fams.length; i++) { r -= w[i]; if (r < 0) return pick(fams[i].drinks); }
  return pick(fams[fams.length - 1].drinks);
}
/* the kinds of drink on tonight, in line order, each with its drinks (taps first, so a crowd with no lean orders beer) */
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
/* TAKING AN ORDER (the owner, 2026-12-03: "you should have to take the person's order before seeing what
   they want"). A patron ready to order waves you over; what they want shows only once you (or a hire who
   works their seats) have been to take it. A regular having the same again needs no visit: the usual. */
function orderNext(S, ctx, p) {
  /* A TABLE ORDERS ITS ROUND TOGETHER: whoever there is nearly done drinks up and orders with you */
  const tbl = ctx.seats[p.seat].table;
  if (tbl) for (const q of S.patrons) if (q !== p && q.seat >= 0 && ctx.seats[q.seat].table === tbl && (q.state === 'drink' || q.state === 'rest' || q.state === 'settle') && q.t > 0 && q.t <= ctx.cfg.tables.roundS) q.t = 0;
  p.want = chooseWant(S, ctx, p);
  /* at a cheap price they wait longer for it; at a dear one they want it fast */
  p.pat = p.patMax * priceLevel(S.prices, ctx.cfg, p.want).patience;
  /* a regular who knows you needs no visit for the usual, not even for the first one */
  p.taken = p.kind === 'regular' && (p.want === p.lastDrink || (!!p.knows && p.want === p.usual));
  setState(S, p, 'want');
  if (p.taken) say(S, p, pickLine(p.lastDrink ? 'usual' : 'hello', p.id + p.drinks));
}
export const waving = (p) => p.state === 'want' && !p.taken;
function takeOrder(S, ctx, p) {
  p.taken = true;
  const name = ctx.cfg.drinks[p.want].name, t = pickLine('order', p.id + p.drinks);
  say(S, p, t.replace('{d}', name).replace('{D}', name).replace('{an}', an(name)));
}
function wantsMore(S, ctx, p) {
  if (p.cut || p.gaveUp) return false;
  if (S.phase === 'closing') return false;
  if (stageOf(ctx.cfg, p.buzz) === 'done') return false;
  /* the purse: a dear drink uses up more of the night's plan, a cheap one less */
  return p.drinks + (p.purse || 0) < p.plan;
}
/* CASH ON THE TABLE (the owner, 2026-12-09, picking it from a list of ideas). A guest who is done does not wait to be
   settled up: they leave what they owe and the tip where they sat, and walk out by themselves. The money is yours when
   you, or anyone on your staff, comes within reach of it (`cash.reachM`) or clears the seat. A table keeps one pile, in
   its middle. What is still lying there when the last guest has gone is swept into the till, so none of it is lost. */
export function cashSeat(ctx, i) { const t = ctx.seats[i].table; if (!t) return i; for (let j = 0; j < i; j++) if (ctx.seats[j].table === t) return j; return i; }
export function cashSpot(ctx, i) { const st = ctx.seats[i]; return st.mid || [(st.x + st.serve[0]) / 2, (st.y + st.serve[1]) / 2]; }
/* COMPLAINTS ARE HINTS (the owner, 2026-12-09: "I just want you to be able to see and recognize complaints yourself as just
   like tiny tips or hints", and 2026-12-10: "nightly but they don't have to be very frequent and it could just be a speech
   bubble as someone is leaving"). A guest who has paid and is walking out sometimes says one line about the weakest thing
   they met: the lowest piece near where they sat, or a thing the pub does not have. Nothing lights up and nothing is owed.
   A few a night at most, well apart (`CONFIG.complaints`). No dice: who speaks comes from their id and the night. */
function grumble(S, ctx, p) {
  const c = ctx.cfg.complaints, seat = ctx.seats[p.seat];
  if (!c || !seat || p.rude || p.gaveUp || (S.moans | 0) >= c.perNight) return;
  if (S.moanT != null && S.t - S.moanT < c.gapS) return;
  if ((p.id * 7 + S.no * 13) % c.oneIn) return;
  const bar = seat.kind === 'stool', near = bar ? ['stools', 'bartop'] : ['tables', 'lamps'];
  const all = near.concat(['taps', 'shelf', 'floor', 'door', 'open', 'washer', 'jukebox', 'tv', 'pass']);
  /* the lowest pieces they met, the ones they sat at counted twice; never the same subject twice in a night */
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
function settleUp(S, ctx, p) {
  const tip = Math.round(p.tip * (S.tipMul || 1)), due = p.tab + tip;
  if (due > 0) { const i = cashSeat(ctx, p.seat); if (!S.cash[i]) S.cashN++; S.cash[i] += due; S.sales += p.tab; S.tips += tip; }
  p.tab = 0; p.tip = 0;
  grumble(S, ctx, p);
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
  const map = ctx.map, seat = ctx.seats[p.seat];
  if (p.glass) { S.glassAt[p.seat].push(p.glass); p.glass = null; }
  S.seats[p.seat] = 0; if (p.drinks || p.ate) S.mess[p.seat] = 1;
  p.seat = -1; p.stool = -1; p.want = null;
  /* back the way they came: to the aisle in front of the door */
  const back = seat.kind === 'stool' ? [[3.95, seat.y], [3.95, map.doorIn[1] + 0.4]]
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
/* is there a happy hour: your own (`happy`, on until you turn it off), or one from the daily gift (`treat`, for one night).
   A treat is on the house: the crowd comes and every drink still sells at its full price. */
export const happyOn = (promo) => !!(promo.happy || promo.treat);
export function happyNow(S, cfg) { if (!happyOn(S.promo) || S.phase !== 'service') return false; const m = minutesIn(S, cfg); return m >= cfg.happy.from && m < cfg.happy.to; }
/* TONIGHT'S PRICES: the group a drink is priced with, and the level that group is set to */
export function priceGroup(cfg, d) { const D = cfg.drinks[d]; return !D || D.kind === 'water' ? null : D.kind === 'beer' ? 'beer' : D.kind === 'food' ? 'food' : 'mixed'; }
export function priceLevel(prices, cfg, d) { const g = priceGroup(cfg, d); return cfg.prices.levels[(g && prices && prices[g]) || 'fair'] || cfg.prices.levels.fair; }
/* the groups a pub sells from tonight: beer always, mixed drinks with any line that is not a tap, food with the kitchen */
export function priceGroupsOpen(cfg, built, layout) { const out = []; for (const d of onMenu(cfg, built, layout)) { const g = priceGroup(cfg, d); if (g && !out.includes(g)) out.push(g); } if (built && built.kitchen && !out.includes('food')) out.push('food'); return out; }
export function priceOf(S, cfg, d) { const D = cfg.drinks[d]; const base = Math.round((D.price + (S.green && D.kind === 'beer' ? cfg.events.stpat.beerUp : 0)) * priceLevel(S.prices, cfg, d).price); return D.kind === 'food' || S.promo.treat || !happyNow(S, cfg) ? base : Math.round(base * cfg.happy.priceMul); }
/* someone who storms out, is thrown out or is caught in a brawl pays what they owe at once, and no tip */
function payTab(S, ctx, p) {
  S.take += p.tab; S.sales += p.tab;
  if (p.tab) fx(S, 'cash', p.x, p.y, '+$' + p.tab, { id: p.id });
  p.tab = 0; p.tip = 0;
}

function stepPatron(S, ctx, p) {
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

/* ---------------------------------------------------------------- the player */
function bestOf(tray, d) { let k = -1; for (let i = 0; i < tray.length; i++) if (tray[i].d === d && (k < 0 || tray[i].q > tray[k].q)) k = i; return k; }
function patronById(S, id) { for (const p of S.patrons) if (p.id === id) return p; return null; }
function targetOf(S, ctx, task) {
  const map = ctx.map;
  if (task.k === 'st') { const s = map.stations[task.id]; return s ? [s.x, s.y] : null; }
  if (task.k === 'pad') { const s = map.pads[task.id]; return s ? [s.x, s.y] : null; }
  if (task.k === 'm') { const s = ctx.seats[task.id]; return s && S.mess[task.id] ? clampRoom(map, s.serve[0], s.serve[1]) : null; }
  const p = patronById(S, task.id); if (!p) return null;
  /* THE USUAL, in one tap: straight to them when it is on the tray, else to where it is poured */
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
    /* A RECIPE: each hold pours the ingredient you picked, as much as you hold for. It is not a drink until you
       serve it (`mix`). Running over ends it. */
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
  if (grade === 'perfect') S.perfect++;
  /* the tip this drink will earn: its grade, and the streak of perfect pours behind it */
  S.streak = grade === 'perfect' ? S.streak + 1 : 0;
  S.bestStreak = Math.max(S.bestStreak, S.streak);
  if (grade === 'perfect') tm *= 1 + Math.min(po.tip.streakMax, (S.streak - 1) * po.tip.streakStep);
  const parts = P.parts.map(a => a.slice());
  P.stage = 0; P.parts = []; P.ing = null;
  usedUp(S, D, d);
  S.stock += D.cost || 0;
  /* it goes out in the clean glass taken from its rack when the pour began */
  const g = P.glass || null; P.glass = null;
  P.tray.push({ d, q, short, tm, g });
  P.lastPour = { d, f, q, label, tick: S.tick, streak: S.streak, tm, parts };
  P.fill = 0;
  if (grade === 'perfect') { P.tray[P.tray.length - 1].pf = 1; coaster(S, ctx, 'd:' + d); }
  /* YOU STAY AT THE STATION (the owner, 2026-12-07: "you can pour as many fill your tray"). A full tray steps
     you back; so does any other move. */
  const from = P.at, A = P.after;
  if (P.tray.length >= traySize(cfg, S.built)) P.at = null;
  fx(S, 'pour', P.x, P.y, label, { q, streak: S.streak, tm });
  /* poured for a regular's usual (one tap, `use` 'u'): you walk it over. One that ran over or came up short (a call came in
     and your hand let go) stays with you: pour again, and the best one goes. */
  if (A && A.at === from && grade !== 'spilled' && !short) {
    P.after = null;
    const task = { k: 'p', id: A.id, verb: null }, p = patronById(S, A.id), tg = usualUp(p) && p.want === d ? targetOf(S, ctx, task) : null;
    if (tg) { P.at = null; P.task = task; P.path = route(ctx.map, P.x, P.y, tg[0], tg[1]); }
  }
}
/* what was tapped to do next (`then`): start on the first that can still be done, once the hands are free */
function nextQueued(S, ctx) {
  const P = S.player, Q = P.queue;
  if (!Q || !Q.length) return;
  if (P.task || P.at || P.path.length || P.steer || S.fight || S.choice || P.stun > 0) { if (P.at || S.fight || S.choice || P.stun > 0) P.queue = []; return; }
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
  if (task.k === 'u') {
    const p = patronById(S, task.id); if (!usualUp(p)) return;
    /* it was on the tray when you set off, or it is now: hand it over. Else you are at the tap: pour it. */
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
      S.phase = 'service'; S.t = 0;
      fx(S, 'open', P.x, P.y, S.event ? cfg.events[S.event].name + '!' : happyOn(S.promo) ? "We're open. Happy hour!" : "We're open."); return;
    }
    if (id === 'phone') return;
    if (S.phase === 'open' || S.phase === 'closed' || S.phase === 'after') return;
    if (id === 'pass') { atPass(S, ctx, P); return; }
    if (id === 'wash') {
      const r = washerVisit(S, ctx, P);
      fx(S, 'note', P.x, P.y, r.racked ? 'Racked ' + r.racked + ' clean glasses.' + (r.started ? ' Washer is running.' : '') : r.started ? 'Washer is running.' : r.dropped ? 'Empties in the bin.' : washerBusy(S) ? 'Still washing.' : 'Nothing to wash.');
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
      fx(S, 'note', P.x, P.y, 'Cab is on the way.');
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
    /* the tray already holds it (or a water for a sloppy one): hand it straight over */
    const sloppy = STAGE_N[stageOf(cfg, p.buzz)] >= STAGE_N.sloppy;
    if (sloppy && !isFood(cfg, p.want) ? bestOf(P.tray, 'water') >= 0 : bestOf(P.tray, p.want) >= 0) handOver(S, ctx, P, p);
    tableToo(S, ctx, P, tbl, p);
    return;
  }
  handOver(S, ctx, P, p);
  tableToo(S, ctx, P, tbl, p);
}
/* ONE VISIT SERVES THE TABLE (the owner, 2026-12-08: "let the tables order all together so you don't need to take 4 peoples
   orders"). Everyone else there who is waving gives their order, and whoever's drink is on the tray gets it.
   A stool is its own seat: nothing here applies to it. */
function tableToo(S, ctx, P, tbl, p) {
  if (!tbl) return;
  for (const q of S.patrons.slice()) {
    if (q === p || q.seat < 0 || ctx.seats[q.seat].table !== tbl) continue;
    if (waving(q)) q.taken = true;
    if (q.state === 'want' && q.taken && bestOf(P.tray, q.want) >= 0) handOver(S, ctx, P, q);
  }
}

/* Hand something on the tray to a patron: their drink, or a water. Shared by
   the player and the server. True when the visit is done. */
function handOver(S, ctx, P, p) {
  const cfg = ctx.cfg;
  const seated = p.state === 'want' || p.state === 'drink' || p.state === 'settle' || p.state === 'rest';
  if (P.tray.some(c => c.d !== EMPTIES)) {
    /* what to hand over: their drink if they are not sloppy, else a water if there is one, else their drink */
    const sloppy = STAGE_N[stageOf(cfg, p.buzz)] >= STAGE_N.sloppy;
    const mine = p.state === 'want' && p.taken ? bestOf(P.tray, p.want) : -1, water = bestOf(P.tray, 'water');
    /* a sloppy patron gets food if it is on the tray (it sells and it sobers), else a water */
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
      p.tab += D.price;
      p.tip += D.price * cfg.patrons.tipRate * cfg.buzz.tip[stage] * K.tip * vibeMul(ctx, 'tip') * (atTable ? cfg.tables.tip : 1) * (S.foodMul || 1) * (p.tipUp || 1);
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
    const price = priceOf(S, cfg, c.d);
    /* what they thought of the price: a dear drink costs a little of their rating, a cheap one earns a little */
    { const ps = priceLevel(S.prices, cfg, c.d).stars; p.priceStars = p.priceStars == null ? ps : Math.min(p.priceStars, ps); p.purse = (p.purse || 0) + priceLevel(S.prices, cfg, c.d).rounds; }
    p.tab += price;
    const tipNow = (hosp(S, cfg) ? cfg.me.tip : 1) * price * cfg.patrons.tipRate * (c.tm != null ? c.tm : c.q) * cfg.buzz.tip[stage] * K.tip * upgradeMul(ctx, 'tip') * levelMul(ctx, 'tip') * levelMul(ctx, ctx.seats[p.seat].kind === 'stool' ? 'tipStool' : 'tipTable') * vibeMul(ctx, 'tip') * (ctx.seats[p.seat].kind !== 'stool' ? cfg.tables.tip : 1) * (P.st ? lean(cfg, P.st, 'charm') : 1) * (p.tipUp || 1) * (1 + (S.show && S.show.tip || 0));
    if (S.show) S.show.tips = (S.show.tips || 0) + tipNow * (1 - 1 / (1 + S.show.tip));
    p.tip += tipNow; if (c.pf && p.who) p.perf++;
    p.qSum += c.q; p.qN++; if (c.short) p.shortN++;
    p.drinks++; S.served++; p.lastDrink = c.d;
    if (p.glass) S.glassAt[p.seat].push(p.glass);
    p.glass = c.g || null;
    addBuzz(S, ctx, p, D.buzz * K.buzz * (p.fed ? cfg.food.fedBuzz : 1));
    p.want = null;
    setState(S, p, 'drink', rngRange(S, cfg.patrons.drinkS[0], cfg.patrons.drinkS[1]) * (D.kind === 'shot' ? 0.45 : 1) * (atTable ? cfg.tables.drinkS : 1));
    fx(S, 'serve', p.x, p.y, D.name, { id: p.id, q: c.q, tip: tipNow });
    return true;
  }
  return false;
}


/* ---------------------------------------------------------------- bussing */
/* A seat a guest left is messy until somebody clears it (config `bus`). The empties take a tray slot each
   and go into the sink. Nobody sits at a messy seat. */
export const EMPTIES = 'empties';
function bus(S, ctx, P, i) {
  if (!S.mess[i]) return false;
  if (P.tray.length + ctx.cfg.bus.slots > traySize(ctx.cfg, S.built)) { fx(S, 'note', P.x, P.y, 'Tray is full.'); return false; }
  /* a table is cleared in one go: every messy seat at it, for the one trip */
  const tbl = ctx.seats[i].table, gs = [];
  for (let j = 0; j < ctx.seats.length; j++) {
    if (j !== i && !(tbl && ctx.seats[j].table === tbl && S.mess[j])) continue;
    S.mess[j] = 0; S.bussed++; gs.push(...S.glassAt[j].splice(0));
  }
  scoop(S, ctx, cashSeat(ctx, i));
  for (let k = 0; k < ctx.cfg.bus.slots; k++) P.tray.push({ d: EMPTIES, q: 0, short: false, gs: k ? [] : gs });
  return true;
}
/* THE GLASS WASHER (config `glasses`). A visit puts a clean rack back up, drops the empties in its bin, and
   starts a cycle when it is free. Shared by you, the barback and the hires. */
export const washerBusy = (S) => S.washer.t > 0;
/* stepping away from a pour half made: its glass goes in with the empties */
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
/* empties picked up at a seat (and the rest of its table) while you are there, as your free hand allows */
function collect(S, ctx, V, i) {
  const carry = ctx.cfg.glasses.carry, tbl = ctx.seats[i].table; let n = 0;
  for (let j = 0; j < ctx.seats.length; j++) {
    if (j !== i && !(tbl && ctx.seats[j].table === tbl)) continue;
    if (S.mess[j]) continue;
    while (S.glassAt[j].length && V.dirty.length < carry) { V.dirty.push(S.glassAt[j].pop()); n++; }
  }
  return n;
}
/* where the empties are: a rack's glasses in your hands, on the tray, in the bin or the washer, or on a seat */
export function glassesOut(S, g) {
  let n = 0; const P = S.player;
  for (const x of P.dirty) if (x === g) n++;
  for (const c of P.tray) if (c.gs) for (const x of c.gs) if (x === g) n++;
  return n;
}
const seatWorked = (ctx, V, i) => { const w = ctx.cfg.hires[V.role].works, st = ctx.seats[i]; return w === 'mess' || (w === 'tables' ? st.kind !== 'stool' : w === 'stools' ? st.kind === 'stool' : false); };
/* every hire clears the seats they work (the owner, 2026-12-10: staff "automatically help you run the bar"). Training makes
   them quicker at it. */
const busses = (ctx, V) => V.role === 'barback' || ctx.cfg.hires[V.role].works === 'tables' || ctx.cfg.hires[V.role].works === 'stools';
export function messCovered(S, ctx, i) { return S.staff.some(V => busses(ctx, V) && seatWorked(ctx, V, i)); }
const speedOf = (ctx, V) => ctx.cfg.hires[V.role].speed * lean(ctx.cfg, V.st, 'speed') * (V.trained && ctx.cfg.train[V.role] ? ctx.cfg.train[V.role].speed : 1);
const pourOf = (ctx, V) => ctx.cfg.hires[V.role].speed * lean(ctx.cfg, V.st, 'skill') * (V.trained && ctx.cfg.train[V.role] ? ctx.cfg.train[V.role].speed : 1);
/* plan a bussing run for a hire: the messy seats they work, nearest first, as the tray allows, then the washer */
function planBus(S, ctx, V) {
  const taken = new Set(); for (const o of S.staff) if (o !== V) for (const j of o.plan) if (j.do === 'bus') taken.add(j.seat);
  const seats = [];
  for (let i = 0; i < S.mess.length; i++) if (S.mess[i] && seatWorked(ctx, V, i) && !taken.has(i)) seats.push(i);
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
    if (!S.mess[j.seat]) { V.plan.shift(); return true; }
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
/* the barback's glass run: put up a clean rack, start the washer, or pick up the empties on the seats */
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
/* At the pass: pick up whatever is ready (as the tray allows), then fire a
   ticket for every food order not yet fired, and fries for anyone sloppy who
   wants another drink. A ticket cooks for food.cookS; the pass holds
   food.tickets. The cook hire fires as orders come in. */
function fireTickets(S, ctx) {
  const cfg = ctx.cfg; let n = 0;
  const wants = S.patrons.filter(p => p.seat >= 0 && p.state === 'want' && p.taken && !p.fired && !p.ate &&
    (isFood(cfg, p.want) || STAGE_N[stageOf(cfg, p.buzz)] >= STAGE_N.sloppy)).sort((a, b) => a.pat - b.pat || a.id - b.id);
  for (const p of wants) {
    if (S.kitchen.length >= cfg.food.tickets) break;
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

/* a hire's food run: a plate is up for one of their guests, or one of them ordered food and there is no cook to fire it */
function planFood(S, ctx, V) {
  const cfg = ctx.cfg;
  if (!S.built.kitchen || !ctx.map.stations.pass) return false;
  const up = S.kitchen.some(k => { if (!k.ready) return false; const p = patronById(S, k.id); return !!p && covers(ctx, V, p); });
  const fire = !S.hires.cook && S.kitchen.length < cfg.food.tickets && S.patrons.some(p => covers(ctx, V, p) && p.state === 'want' && p.taken && !p.fired && !p.ate && isFood(cfg, p.want));
  if (!up && !fire) return false;
  V.plan.push({ do: 'pass' });
  return true;
}

/* ---------------------------------------------------------------- the hires */
/* A hire works one part of the bar and nothing else: the server the tables,
   the bartender the stools. Every think seconds, if idle, a hire takes up to a
   tray of the most urgent drink orders there (a water for anyone sloppy),
   pours each at its station a little slower than you, runs them out, and
   closes tabs when there is nothing to pour. Food is yours (or the cook's).
   A patron a hire has taken is claimed, so the goal line leaves them be. */
const isTable = (ctx, p) => p.seat >= 0 && ctx.seats[p.seat].kind !== 'stool';
export function covers(ctx, V, p) { const w = ctx.cfg.hires[V.role].works; return p.seat >= 0 && (w === 'tables' ? isTable(ctx, p) : w === 'stools' ? !isTable(ctx, p) : false); }
/* where a drink is poured: the line it is on tonight */
function stationFor(map, d) { if (d === 'water') return 'sink'; for (const id in map.stations) if (map.stations[id].drink === d) return id; return 'sink'; }
function pourTime(cfg, d, H) {
  const D = cfg.drinks[d], rec = recipeOf(cfg, D);
  if (D.kind === 'water') return D.fillS / H.speed;
  if (!rec) return D.fillS * cfg.pour.good / H.speed;
  let t = 0, at = 0; for (const st of rec) { t += (st.to - at) / cfg.ingredients[st.ing].rate; at = st.to; }
  return t / H.speed;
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
    /* they take the orders in their part of the bar the moment they look up */
    for (const p of S.patrons) if (p.state === 'want' && !p.taken && covers(ctx, V, p)) p.taken = true;
    /* a plate that is up goes out first: it is hot, and it sobers */
    if (planFood(S, ctx, V)) return;
    /* a round they can make: the most urgent orders that still have a clean glass. An order with no glass waits for
       the washer, and the rest of the room is served meanwhile (it used to stall the whole round, 2026-12-10). */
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
    /* nothing to pour: clear the seats, fetch the empties and work the washer */
    else if (planBus(S, ctx, V) || planGlass(S, ctx, V, true)) return;
    /* their own part is quiet: a hand for another hire who is behind (never your seats: you may be pouring for them) */
    else if (round(p => p.seat >= 0 && S.staff.some(o => o !== V && covers(ctx, o, p)))) { /* helping */ }
    else {
      const two = H.same ? 0.9 : 0, rest = (H.same || V.role) === 'bartender' ? [1.5, 9.6 - two] : [3.6 + two, map.counter.y0 - 0.65];
      if (dist(V.x, V.y, rest[0], rest[1]) > 0.3) { V.path = route(map, V.x, V.y, rest[0], rest[1]); }
      return;
    }
  }
  const j = V.plan[0];
  if (j.do === 'pass') {
    /* at the pass: the plates that are up for their guests, and every order not yet fired */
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
    /* no clean glass for it: a trip to the washer first, and if there is still none, the round is off */
    const g = glassFor(cfg, cfg.drinks[j.d]);
    if (g && S.clean[g] <= 0) {
      if (!j.washed) { j.washed = true; V.plan.unshift({ do: 'wash' }); return; }
      V.plan = []; V.claimed = []; return;
    }
    const st = map.stations[stationFor(map, j.d)];
    if (dist(V.x, V.y, st.x, st.y) > 0.05) { V.path = route(map, V.x, V.y, st.x, st.y); return; }
    if (g) S.clean[g]--;
    /* skill pours: how fast a drink is made is the hire's skill, how fast they walk is their speed */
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
/* out the door, in a cab if they need one: trouble never ends in a drunk drive home */
function walkOut(S, ctx, p, line) {
  endTrouble(S, p); p.brawlIn = 0; p.thrown = true;
  if (line) say(S, p, pickLine(line, p.id));
  payTab(S, ctx, p); leave(S, ctx, p);
}
function brawl(S, ctx, p) {
  const T = ctx.cfg.trouble;
  /* nobody else in the bar: there is nobody to brawl with (the owner, 2026-12-03). They grumble and walk out. */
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
/* Security: stands by the door; when trouble starts, walks over and walks them out */
function stepSecurity(S, ctx, V) {
  const cfg = ctx.cfg, H = cfg.hires.security, dt = ctx.dt, map = ctx.map;
  if (S.phase !== 'service' && S.phase !== 'last' && S.phase !== 'closing') return;
  if (V.path.length) { V.walking = true; if (!walk(V, cfg.player.speed * H.speed * lean(cfg, V.st, 'speed'), dt)) return; }
  V.walking = false;
  const p = S.trouble ? patronById(S, S.trouble) : null;
  if (p && p.seat >= 0) {
    const sv = clampRoom(map, ctx.seats[p.seat].serve[0], ctx.seats[p.seat].serve[1]);
    if (dist(V.x, V.y, sv[0], sv[1]) > 0.05) { V.path = route(map, V.x, V.y, sv[0], sv[1]); return; }
    S.kicked++; fx(S, 'note', V.x, V.y, 'Security walked ' + p.name + ' out.');
    walkOut(S, ctx, p, 'kicked');
    return;
  }
  if (dist(V.x, V.y, 5.0, 1.8) > 0.3) V.path = route(map, V.x, V.y, 5.0, 1.8);
}

/* a hire starts work: their wage is owed tonight, and if the job has a body it is on the floor */
function clockIn(S, cfg, role) {
  const h = cfg.hires[role], base = h.same || role;
  S.wages += wageOf(cfg, S.crew, role);
  if (!h.works) return;
  const at = base === 'bartender' ? [1.4, 10.5] : base === 'security' ? [5.0, 1.8] : base === 'barback' ? [1.4, 12.0] : [1.4, 6.0];
  const c = S.crew[role], off = h.same ? 0.9 : 0;
  S.staff.push({ role, trained: S.hires[role] > 1, name: c ? c.name : null, look: c ? c.look : null, st: crewStats(cfg, S.crew, role), x: at[0], y: at[1] - off, face: 1, path: [], tray: [], plan: [], t: 0, pour: null, walking: false, think: 0, claimed: [], dirty: [] });
}
/* a role you can hire for now: not on staff, its chapter reached, what it needs built, its checklist met */
export function canHire(S, cfg, role) {
  const h = cfg.hires[role];
  if (!h || S.hires[role] || (h.same && !S.hires[h.same]) || (h.chapter || 1) > S.chapter || (h.needs && !S.built[h.needs])) return false;
  return !(h.unlock && unlockMiss(cfg, h, unlockInfo(cfg, S.no, S.built, S.hires, S.layout)));
}
/* the job an ad for this role fills next: the job itself, or its second pair of hands (`same`) once the first is filled */
export const jobOf = (cfg, role) => (cfg.hires[role] && cfg.hires[role].same) || role;
export function slotFor(S, cfg, role) {
  const base = jobOf(cfg, role);
  return Object.keys(cfg.hires).find(k => jobOf(cfg, k) === base && canHire(S, cfg, k)) || null;
}
/* the hiring agent is in with a list: nothing opens until you have hired or sent them off */
export const agentIn = (S) => S.phase === 'open' && !!S.applicants && !!S.applicants.agent;
/* ---------------------------------------------------------------- after hours: the room */
export function ownsStyle(S, cfg, surface, id) {
  const st = cfg.styles[surface] && cfg.styles[surface][id];
  if (!st) return false;
  if (st.cost === 0 && !st.unlock) return true;
  if (st.unlock) return S.feats.includes(st.unlock);
  return S.layout.owned.includes(surface + ':' + id);
}
/* your look: a part of the wardrobe is yours if it is free, a feat handed it to you, or you bought it */
export function ownsWear(S, cfg, part, id) {
  const w = cfg.wardrobe[part] && cfg.wardrobe[part][id];
  if (!w) return false;
  if (w.unlock) return S.feats.includes(w.unlock);
  if (w.gift) return S.layout.owned.includes('me:' + part + ':' + id);
  return w.cost === 0 || S.layout.owned.includes('me:' + part + ':' + id);
}
export function itemUnlocked(S, cfg, id) { const d = cfg.items[id]; return !!d && !d.given && (!d.unlock || S.feats.includes(d.unlock)) && (!d.flag || !!S.flags[d.flag]) && (d.chapter || 1) <= S.chapter; }
export function liveMap(S) { return buildMap(S.layout); }
/* FINISHES (`styles` on an item): a piece with none of its own, or one this page does not know, wears the first */
export const finishOk = (def, f) => !!(def && def.styles && Object.prototype.hasOwnProperty.call(def.styles, f));
export const finishOf = (def, it) => (!def || !def.styles ? null : finishOk(def, it && it.fin) ? it.fin : Object.keys(def.styles)[0]);
export const isAway = (L, id) => (L.away || []).some(o => o.id === id);
/* a piece on its way into the room: from the back room in what it wore, or in the finish picked for it */
function wearFin(L, def, it, back, fin) { const f = fin != null ? fin : back >= 0 ? L.away[back].fin : null; if (back >= 0) { if (L.away[back].called) it.called = L.away[back].called; if (def.pet && L.away[back].fin) it.fin = L.away[back].fin; else if (f) it.fin = f; L.away.splice(back, 1); } else if (f) it.fin = f; }
function putAway(L, it) { L.items.splice(L.items.indexOf(it), 1); L.away.push({ id: it.id, ...(it.fin ? { fin: it.fin } : {}), ...(it.called ? { called: it.called } : {}) }); }

/* A NAME A PLAYER TYPED: the pub's, and the dog's. Letters, digits and a little punctuation, one space at a time, `NAME_MAX` long */
export const NAME_MAX = 18;
/* and one we will not put up (`names.js`). Asked of what was typed and of what would be kept, so a mark taken out of the middle hides nothing */
export const nameOk = (t) => !badName(t) && !badName(cleanName(t));
export const cleanName = (t) => String(t || '').replace(/[^A-Za-z0-9 '&.!]/g, '').replace(/\s+/g, ' ').trim().slice(0, NAME_MAX);
function decorate(S, ctx, name, a, b, c, d, e) {
  const cfg = ctx.cfg, L = S.layout;
  const pay = (cost) => { if (cashNow(S) < cost) return false; S.spent += cost; return true; };
  switch (name) {
    case 'expand': {
      const e = cfg.expand[a];
      if (!e || L[a] || (e.needs && !L[e.needs]) || !pay(e.cost)) return false;
      /* the patio sits past the east wall, so when that wall moves the patio and what stands on it move with it */
      if (a === 'wide2' && L.patio) { const edge = buildMap(L).w; for (const it of L.items) if (it.gx != null && it.gx > edge) it.gx += 4; }
      L[a] = 1; S.bought.push(a);
      fx(S, 'built', 6, 7, e.name, { id: a, room: true });
      return true;
    }
    case 'level': {
      /* one level of one piece: paid for, and the piece in the room is a new one (`fx` 'leveled') */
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
      /* A BIG PIECE IN ITS SPOT (`map.js` `spots`): the corner, the back wall or by the door. Whatever stood there is put away, and
         is still yours. A tall one moves along what hangs behind it. One that is put away comes back free. */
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
      /* put a piece away: it leaves the room and stays yours. What comes one to a pub, and the photos of your acts. */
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
      S.spent -= Math.floor(def.cost * cfg.sellBack);
      L.items.splice(i, 1);
      return true;
    }
    case 'petname': {
      /* what the dog is called: cleaned as the pub's own name is. Nothing left after that, and it has no name */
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

function apply(S, ctx, c) {
  const P = S.player, map = S.phase === 'after' ? buildMap(S.layout) : ctx.map, cfg = ctx.cfg;
  const [name, a, b, v, w, extra] = c;
  switch (name) {
    case 'steer': {
      /* the keys: a direction held, or none. Steering drops a pour and any walk that was under way. */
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
    /* A TAP WHILE YOU ARE ON YOUR WAY TO SOMEONE IS DONE NEXT, NOT LOST (the owner, 2026-12-14: input buffering). While
       the task in hand is a guest or a table to clear, another tap waits its turn, up to `player.queue`. Anything else
       (standing idle, at a station, walking to one) and it is a plain `use`. The page sends this for a tap; `use`
       itself is unchanged, so an older night's log plays as it did. */
    case 'then': {
      if (S.phase === 'done' || S.fight || P.stun > 0) return false;
      const task = a === 'p' ? { k: 'p', id: b | 0, verb: v || null } : a === 'u' ? { k: 'u', id: b | 0 } : a === 'm' ? { k: 'm', id: b | 0 } : { k: 'st', id: String(b) };
      if (!targetOf(S, ctx, task)) return false;
      const same = (x) => x && x.k === task.k && x.id === task.id && (x.verb || null) === (task.verb || null);
      const Q = P.queue || (P.queue = []), last = Q.length ? Q[Q.length - 1] : P.task;
      /* on the way to pour a usual is on the way to a station, like any other */
      const pours = last && last.k === 'u' && !(usualUp(patronById(S, last.id)) && bestOf(P.tray, patronById(S, last.id).want) >= 0);
      if (!P.task || P.steer || !P.path.length || !last || last.k === 'st' || pours) return apply(S, ctx, ['use', a, b, v]);
      if (same(P.task) || Q.some(same)) return false;
      if (Q.length >= cfg.player.queue) return false;
      Q.push(task);
      return true;
    }
    case 'use': {
      if (S.phase === 'done' || S.fight || P.stun > 0) return false;
      P.steer = null; P.queue = [];
      const task = a === 'p' ? { k: 'p', id: b | 0, verb: v || null } : a === 'u' ? { k: 'u', id: b | 0 } : a === 'pad' ? { k: 'pad', id: String(b) } : a === 'm' ? { k: 'm', id: b | 0 } : { k: 'st', id: String(b) };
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
      /* a drink needs a clean glass: none left in its rack and the pour does not start */
      if (!P.stage && g && !P.glass && S.clean[g] <= 0) return false;
      /* a recipe pours the ingredient picked (with none named, the recipe's next one) */
      let ing = null;
      if (D.recipe) {
        ing = a == null ? nextIng(cfg, D, P.parts) : String(a);
        if (!ing || !wellOf(ctx, groupOf(cfg, P.at)).includes(ing)) return false;
      }
      if (!D.recipe || !P.stage) { P.fill = 0; P.parts = []; P.stage = 0; }
      if (g && !P.glass) { S.clean[g]--; P.glass = g; }
      P.ing = ing; P.lvl0 = P.fill; P.pouring = true; return true;
    }
    /* pick another drink at the station you stand at: the next tap, the other bottle, the other recipe */
    case 'line': {
      if (!P.at || P.pouring || P.stage) return false;
      const gr = groupOf(cfg, P.at), to = String(a);
      if (!gr || to === P.at || groupOf(cfg, to) !== gr || !stationOpen(ctx, to)) return false;
      letGo(P); P.at = to; P.fill = 0; P.x = map.stations[to].x; P.y = map.stations[to].y;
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
    case 'lockup': { if (S.phase !== 'closed') return false; S.phase = 'after'; return true; }
    case 'buy': {
      if (S.phase !== 'after') return false;
      const u = cfg.economy.upgrades[a], pad = map.pads[a];
      if (!u || !pad || S.built[a] || (u.chapter || 1) > S.chapter) return false;
      if (u.unlock && unlockMiss(cfg, u, unlockInfo(cfg, S.no, S.built, S.hires, S.layout, S.chapter, S.chap, S.flags))) return false;
      /* bought from the shop's list, wherever you stand (the owner, 2026-12-10: "The pads on the floor are hard to press
         accurately and hard to read. We need a new way of doing this"). The pad is only where the thing is built. */
      if (cashNow(S) < u.cost) return false;
      S.built[a] = 1; S.spent += u.cost; S.bought.push(a);
      fx(S, 'built', pad.x, pad.y, u.name, { id: a });
      return true;
    }
    case 'advertise': {
      /* RECRUITING (the owner, 2026-12-10: "if you put out an ad I want a hiring agent to come in the next day and
         hand you the list"). After hours: pay for an ad for one job. One ad is out at a time. The list is drawn now,
         so a replay draws the same people, and nobody sees it until the agent walks in tomorrow. */
      if (S.phase !== 'after' || S.adOut || S.actOut || !cfg.hires[a] || !slotFor(S, cfg, a)) return false;
      const A = cfg.recruit.ads[b], role = jobOf(cfg, a);
      if (!A || (A.chapter || 1) > S.chapter || cashNow(S) < A.cost) return false;
      S.spent += A.cost; S.bought.push('ad:' + role + ':' + b);
      S.adOut = { role, ad: b, list: applicantsFor(cfg, S.seed, role, b, S.ads++) };
      return true;
    }
    case 'hire': {
      /* b: an applicant's place in the list. They take the job, or its second pair of hands, and come off the list;
         the rest stay to be hired too. With the agent in (before you open) they start tonight. Without b (an older
         page), an average hire at the role's price, after hours. */
      const h0 = cfg.hires[a]; if (!h0) return false;
      const L = S.applicants;
      if (S.phase !== 'after' && !(agentIn(S) && b != null)) return false;
      let who = null, slot = a;
      if (b != null) {
        who = L && L.role === jobOf(cfg, a) && L.list[b] ? L.list[b] : null; if (!who) return false;
        slot = slotFor(S, cfg, a); if (!slot) return false;
      } else if (!canHire(S, cfg, a)) return false;
      const fee = who ? who.fee : h0.cost;
      if (cashNow(S) < fee) return false;
      S.hires[slot] = 1; S.spent += fee; S.bought.push('hire:' + slot);
      if (who) { S.crew[slot] = { name: who.name, look: who.look, st: { ...who.st }, wage: who.wage }; L.list.splice(b, 1); L.hired = (L.hired || 0) + 1; if (!L.list.length) S.applicants = null; }
      if (S.phase === 'open') clockIn(S, cfg, slot);
      fx(S, 'hired', 4, 4, who ? who.name : h0.name, { id: slot });
      return true;
    }
    case 'act': {
      /* THE ENTERTAINMENT. `a` says what: 'ad' posts for a house act (`b` is where), 'hire' takes `b` off the list, 'days' ticks day `b`
         on or off (`v`), 'pass' hands the list back, 'fire' lets them go. June's list never holds the door: it waits in the shop. */
      const A = cfg.recruit.ads[b], J = cfg.acts.job, morning = S.phase === 'open' && !!S.actList;
      if (S.phase !== 'after' && !(morning && (a === 'hire' || a === 'pass'))) return false;
      if (a === 'ad') {
        if (S.act || S.actOut || S.adOut || J.chapter > S.chapter || !A || (A.chapter || 1) > S.chapter || cashNow(S) < A.cost) return false;
        const list = actsFor(cfg, S.seed, b, S.ads, S.layout, null); if (!list.length) return false;
        S.ads++; S.spent += A.cost; S.bought.push('ad:act:' + b); S.actOut = { ad: b, list }; return true;
      }
      if (a === 'hire') {
        const who = S.actList && S.actList.list[b]; if (S.act || !who || cashNow(S) < who.fee) return false;
        S.spent += who.fee; S.bought.push('hire:act'); S.actList = null;
        S.act = { id: who.id, st: { ...who.st }, wage: who.wage, days: cfg.acts.days.slice(), n: 0, photo: hasPhoto(S.layout, who.id) ? 1 : 0 };   // back for a second spell: their photo is yours already
        if (S.phase === 'open') castAct(S, cfg);   // here before you open: if it is one of their nights, they play it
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
      if (!S.applicants || (S.phase !== 'open' && S.phase !== 'after')) return false;
      S.applicants = null;
      return true;
    }
    case 'glasses': {
      /* more of one glass, while the shelves have room (more with every room you expand into) */
      const G = cfg.glasses.racks[a];
      if (S.phase !== 'after' || !G || (S.glassBuy[a] || 0) >= glassSpace(cfg, S.layout) || cashNow(S) < G.cost) return false;
      S.glassBuy[a] = (S.glassBuy[a] || 0) + 1; S.spent += G.cost; S.bought.push('glasses:' + a);
      return true;
    }
    case 'train': {
      if (S.phase !== 'after') return false;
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
        /* you lose: knocked down, and the word is out that this bar is a pushover */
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
      if (a === 'keep') { S.lawsuit += cfg.trouble.fight.lawsuit; fx(S, 'lawsuit', p.x, p.y, 'That one is going to cost you.'); }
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
      if (S.phase !== 'after') return false;
      const refund = S.booking ? cfg.events[S.booking].cost : 0;
      if (name === 'unbook') { if (!S.booking) return false; S.spent -= refund; S.booking = null; return true; }
      const ev = cfg.events[a]; if (!ev || ev.big || S.booking === a || S.nextBig || ev.act && S.act && S.act.id === ev.act) return false;   // your own act is not booked, their day is ticked
      const info = unlockInfo(cfg, S.no, S.built, S.hires, S.layout);
      const row = eventsFor(cfg, info, S.no + 1).find(e => e.id === a);
      if (!row || !row.ok || cashNow(S) + refund < ev.cost) return false;
      /* one event a night: a new booking replaces the old one, refunded */
      S.spent += ev.cost - refund; S.booking = a;
      fx(S, 'booked', 4, 8, ev.name + ' is booked for tomorrow.');
      return true;
    }
    case 'price': {
      /* tomorrow's price for one group: cheap, fair or dear */
      if (S.phase !== 'after' || !cfg.prices.groups[a] || !cfg.prices.levels[b]) return false;
      if (b === 'fair') delete S.prices[a]; else S.prices[a] = b;
      return true;
    }
    case 'promo': {
      if (S.phase !== 'after') return false;
      if (a === 'happy') { S.promo.happy = b ? 1 : 0; return true; }
      /* one on the house, from the daily gift: held in `S.gift.happy`, spent for tomorrow alone, handed back if you change your mind */
      if (a !== 'treat' || !!b === !!S.promo.treat || (b && !S.gift.happy)) return false;
      S.gift.happy += b ? -1 : 1; S.promo.treat = b ? 1 : 0; return true;
    }
    case 'gift': {
      /* THE DAILY GIFT: gift number `a` (0 is a piece alone, for another of your pubs), its cash, its happy hour and its piece.
         Any time of the night: it goes in the safe, never in the take. A new piece goes straight on. */
      const top = cfg.gift.most, piece = w == null ? null : giftPiece(cfg, w), owns = piece && S.layout.owned.includes('me:' + w);
      if (S.phase === 'done' || !Number.isInteger(a) || a < 0 || !Number.isInteger(b) || b < 0 || b > top || (v !== 0 && v !== 1) || (w != null && !piece)) return false;
      if (a ? a <= S.gift.n : b || v || !piece || owns) return false;
      if (a) { S.gift.n = a; S.bank += b; S.gift.happy = Math.min(cfg.gift.keep, S.gift.happy + v); }
      if (piece && !owns) S.layout.owned.push('me:' + w);
      if (piece && a) S.layout.me = { ...(S.layout.me || {}), [piece[0]]: piece[1] };
      return true;
    }
    case 'fire': { if (S.phase !== 'after' || !S.hires[a]) return false; delete S.hires[a]; delete S.crew[a]; return true; }
    case 'expand': case 'style': case 'wear': case 'place': case 'hang': case 'stand': case 'restyle': case 'stow': case 'move': case 'remove': case 'rename': case 'petname': case 'level':
      /* your look and the pub's name can also change on the home screen, before the night opens (the owner,
         2026-12-03: a home page "where you can... customize your character") */
      if (S.phase !== 'after' && !((name === 'wear' || name === 'rename') && S.phase === 'open' && !S.iced)) return false;
      return decorate(S, ctx, name, a, b, v, w, extra);
    case 'menu': {
      /* put a drink on a line: it must fit the line, be open, and not be on another line. The first time costs the stocking. */
      if (S.phase !== 'after') return false;
      const D = cfg.drinks[b], line = cfg.menu.lines[a];
      if (!D || !line || D.line !== line || !lineOpen(cfg, S.built, a)) return false;
      const m = menuOf(cfg, S.layout);
      if (m[a] === b || Object.keys(m).some(k => k !== a && m[k] === b && lineOpen(cfg, S.built, k))) return false;
      if (D.unlock && needsOf(cfg, D.unlock, unlockInfo(cfg, S.no, S.built, S.hires, S.layout, S.chapter, S.chap, S.flags)).some(x => !x.ok)) return false;
      const owned = S.layout.stocked || [], fresh = !!D.intro && !owned.includes(b);
      if (fresh && cashNow(S) < D.intro) return false;
      if (fresh) { S.spent += D.intro; S.layout.stocked = owned.concat(b); }
      S.layout.menu = { ...(S.layout.menu || {}), [a]: b };
      fx(S, 'menu', P.x, P.y, D.name + ' is on the menu', { line: a, d: b });
      return true;
    }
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
    case 'end': { if (S.phase !== 'after' || (S.card && S.picked === null)) return false; S.phase = 'done'; S.done = true; return true; }
  }
  return false;
}
export function cashNow(S) { return S.bank + (S.result ? S.result.take + S.result.bonus - S.result.wages - S.result.lawsuit - S.result.stock - S.result.rent : S.take - Math.round(S.stock)) - S.spent; }

/* ---------------------------------------------------------------- the tick */
export function step(S, ctx) {
  if (S.done) return;
  const cfg = ctx.cfg, dt = ctx.dt, N = cfg.night, P = S.player;
  while (S.queue.length) {
    const c = S.queue.shift();
    if (apply(S, ctx, c)) S.log.push([S.tick, ...c]);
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
      if (happyOn(S.promo) && before < cfg.happy.to && now >= cfg.happy.to) fx(S, 'rush', 4, 8, 'Happy hour is over.');
    }
    while (S.arrivals.length && S.phase === 'service' && S.arrivals[0].at <= S.t) {
      const a = S.arrivals.shift();
      spawnGroup(S, ctx, a.kind, a.n, a.who, a.pal);
    }
    if (S.line.length) stepLine(S, ctx);
    /* the night's moments: a touchdown, a trivia round, a song: everybody it moves orders at once */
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
      for (const p of S.patrons.slice()) if (p.state === 'want' || p.state === 'settle' || p.state === 'rest') settleUp(S, ctx, p);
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
  for (const V of S.staff) { if (V.role === 'security') stepSecurity(S, ctx, V); else if (V.role === 'barback') stepBarback(S, ctx, V); else stepHire(S, ctx, V); }
  if (S.kitchen.length || S.hires.cook) stepKitchen(S, ctx);
  if (S.cashN) stepCash(S, ctx);
  if (S.washer.t > 0) { S.washer.t -= dt; if (S.washer.t <= 0) { S.washer.t = 0; S.washer.ready = true; const w = ctx.map.stations.wash; fx(S, 'note', w.x, w.y, 'Glasses are clean.'); } }
  for (const p of S.patrons.slice()) {
    stepPatron(S, ctx, p);
    if (S.patrons.includes(p) && p.state !== 'ride' && p.state !== 'cab' && S.tick - p.since > Math.max(N.watchdogS, (p.patMax || 0) + 10) * cfg.tickHz) {
      S.stuck++; if (p.seat >= 0) S.seats[p.seat] = 0;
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
  /* a night the house act played counts, and enough of them put their photo on the wall. With no place free it waits for one */
  if (S.show && S.show.house) S.act.n++;
  let hung = 0;
  if (S.act && !S.act.photo && hasPhoto(S.layout, S.act.id)) S.act.photo = 1;
  if (S.act && !S.act.photo && S.act.n >= cfg.acts.photoAt) {
    const map = buildMap(S.layout), slot = map.wallSlots.find(w => !canHang(map, S.layout, cfg, 'frame', w.wall, w.at));
    if (slot) { S.act.photo = hung = 1; S.layout.items.push({ uid: S.layout.nextUid++, id: 'frame', wall: slot.wall, at: slot.at, fin: S.act.id }); }
  }
  const EVc = S.event ? cfg.events[S.event] : null;
  if (EVc && EVc.big) coaster(S, ctx, 'n:' + S.event);
  /* A BIG NIGHT ON THE CARD IS A PROMISE. If tomorrow's is on now, it is on: `endNight` books it, so selling the TV after
     close does not call it off. */
  S.nextBig = bigNightOn(cfg, unlockInfo(cfg, S.no, S.built, S.hires, S.layout), S.no + 1);
  const brideBonus = S.brideSafe && EVc && EVc.brideBonus ? EVc.brideBonus : 0;
  const bonus = (goalMet ? cfg.economy.goalBonus : 0) + brideBonus;
  const rep = Math.round((S.rep * cfg.stars.repKeep + stars * (1 - cfg.stars.repKeep)) * 100) / 100;
  const r = { no: S.no, day: S.day, event: S.event, brideBonus, take, stock: Math.round(S.stock), rent: S.rent, rivalPull: S.rival ? S.rival.pull : 0, wages: S.wages, lawsuit: S.lawsuit, brawls: S.brawls, kicked: S.kicked, fightsWon: S.fightsWon, fightsLost: S.fightsLost, myDrinks: S.myDrinks, sales: S.sales, tips: S.tips, served: S.served, guests: S.guests, safe: S.safe, gaveUp: S.gaveUp,
    overServed: S.overServed, food: S.food, bestStreak: S.bestStreak, turned: S.turned, waste: S.waste, waters: S.waters, perfect: S.perfect, stars, goal: S.goal, goalMet, bonus, rep, stuck: S.stuck, ticks: S.tick };
  if (S.show) r.show = { id: S.show.id, house: S.show.house, wage: S.show.wage || 0, tips: Math.round(S.show.tips || 0), n: S.show.house ? S.act.n : 0, photo: S.show.house ? hung : 0 };
  /* CHEERS: one for the goal, one for each ask met */
  r.asks = S.asks.map(a => ({ id: a.id, text: a.text, ok: askMet(cfg, a, r) }));
  r.cheers = (goalMet ? 1 : 0) + r.asks.filter(a => a.ok).length;
  /* the regulars you looked after tonight, their points before and after, and the coasters won */
  r.met = S.met.map(m => ({ ...m })); r.coasters = S.newCoasters.slice();
  r.checksum = checksum(JSON.stringify(r));
  S.result = r;
  /* FEATS: counted across nights; a new one unlocks its look at once, for after hours tonight */
  S.newFeats = featsFor(statsAfter(S.stats0, r, cfg), cfg, S.feats);
  S.feats.push(...S.newFeats);
  r.feats = S.newFeats.slice();
  S.promo.treat = 0;   // the one on the house was for tonight
  S.phase = 'closed';
  S.player.path = []; S.player.steer = null; S.player.task = null; S.player.at = null; S.player.tray = []; S.player.pouring = false;
  for (const V of S.staff) { V.plan = []; V.tray = []; V.pour = null; V.path = []; V.claimed = []; }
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
  const bar = upgradeBar(barIn, ctx.cfg);
  const r = S.result;
  const next = {
    ...bar, night: bar.night + 1, cash: cashNow(S), built: { ...S.built }, best: Math.max(bar.best || 0, r.take),
    layout: JSON.parse(JSON.stringify(S.layout)), stats: statsAfter(bar.stats, r, ctx.cfg), feats: S.feats.slice(), hires: { ...S.hires }, crew: JSON.parse(JSON.stringify(S.crew)), applicants: S.applicants && !S.applicants.agent ? JSON.parse(JSON.stringify(S.applicants)) : null, adOut: S.adOut ? JSON.parse(JSON.stringify(S.adOut)) : null, glassBuy: { ...S.glassBuy }, promo: { ...S.promo }, prices: { ...S.prices }, booked: S.nextBig || S.booking ? { [bar.night + 1]: S.nextBig || S.booking } : {}, regs: { ...S.regs }, coasters: S.coasters.slice(), gift: { ...S.gift }, pushover: Math.max(0, S.pushover - ctx.cfg.trouble.pushoverDecay),
    nights: [...(bar.nights || []).slice(-29), { no: r.no, take: r.take, stars: r.stars, safe: r.safe, goalMet: r.goalMet, bought: S.bought.slice(), cheers: r.cheers }],
    rep: Math.round(clamp(r.rep + S.storyRep, ctx.cfg.stars.min, ctx.cfg.stars.max) * 100) / 100,
    flags: { ...S.flags }, later: S.later.slice(), tmr: S.tmrNext || null,
    act: S.act ? JSON.parse(JSON.stringify(S.act)) : null, actOut: S.actOut ? JSON.parse(JSON.stringify(S.actOut)) : null, actList: S.actList ? JSON.parse(JSON.stringify({ ...S.actList, agent: undefined })) : null,
    seen: S.card ? { ...bar.seen, [S.card]: bar.night } : { ...bar.seen },
  };
  /* THE STORY'S CLOCK: tonight's cheers count toward the chapter; the next one opens when the bar has all it asks */
  const won = r.cheers + S.cheerBonus;
  let chap = { ...bar.chap, nights: bar.chap.nights + 1, cheers: bar.chap.cheers + won }, up = null;
  const nx = nextChapter(ctx.cfg, chap);
  const info = unlockInfo(ctx.cfg, bar.night, next.built, next.hires, next.layout, chap.n, chap);
  if (nx && needsOf(ctx.cfg, nx.unlock, info).every(x => x.ok)) { chap = { n: nx.n, nights: 0, cheers: 0, season: nx.season }; up = chapterLabel(ctx.cfg, chap); }
  next.chap = chap; next.cheers = (bar.cheers || 0) + won;
  /* RENT: the lease remembers; short after paying, and she is back in the morning */
  next.rentAdj = (bar.rentAdj || 0) + S.rentAdd;
  if (r.rent && next.cash < 0 && !next.later.some(l => l.card === 'rentShort')) next.later = next.later.concat({ card: 'rentShort', at: bar.night + 1 });
  /* THE RIVAL: a better bar than theirs wins people back; a worse one loses them */
  if (next.flags.rivalOpen) {
    const Z = ctx.cfg.rival, rv = { ...(bar.rival || { pull: Z.pull, rep: Z.rep }) };
    rv.pull = Math.round(clamp(rv.pull + S.rivalAdj + (next.rep >= rv.rep ? -Z.shrink : Z.grow), Z.min, Z.max) * 1000) / 1000;
    rv.rep = Math.round(Math.min(Z.repMax, rv.rep + Z.repStep) * 1000) / 1000;
    next.rival = rv;
  }
  return { bar: next, result: { ...r, spent: S.spent, bought: S.bought.slice(), cashAfter: next.cash, feats: S.newFeats.slice(), cheersWon: won, chap, chapterUp: up, card: S.card, picked: S.picked, said: S.said } };
}

/* Re-run a night from its bar and command log. Same rules, same answer. */
/* THE NIGHT AGAIN, from the bar it started from and its command log: the server's copy of what happened.
 * Before the sign is flipped and after the night's card, a tick where nobody moves changes nothing but
 * the clock, so an idle stretch is skipped to the next command. A player can leave Decorate open for an
 * hour and the night still replays, quickly and the same. Only a log that is out of order, or one that
 * never reaches the end of the night, is refused. */
export function replay(bar, log, cfg, mapIgnored, maxTicks) {
  if (!Array.isArray(log)) return null;
  const b = upgradeBar(bar, cfg);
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
/* THE NIGHT UP TO NOW, for a page that was closed or refreshed part way through: the same night from the same bar and the
 * commands so far, run to the tick it was left at. The bar is the one the night started from, as the page holds it. */
export function resume(bar, log, tick, cfg) {
  if (!Array.isArray(log) || !(tick > 0)) return null;
  const ctx = makeCtx(bar, cfg), S = startNight(bar, cfg);
  let i = 0;
  while (!S.done && S.tick < tick) {
    while (i < log.length && log[i][0] === S.tick) { S.queue.push(log[i].slice(1)); i++; }
    if (i < log.length && log[i][0] < S.tick) return null;
    /* every tick is played, none skipped (the owner, 2026-12-11: "I finished the first day and closed out and when I went
       back on it's making me restart"). A skipped stretch once lost a washer that was still running, the night no longer
       matched and was thrown away. An empty room costs next to nothing to step. */
    step(S, ctx);
  }
  return S.done || i < log.length ? null : { S, ctx };
}
/* a few numbers of a night in progress: a resumed night must land on the same ones, or it is not the same night */
export function midSum(S) { return [S.tick, S.phase, Math.round(S.take * 100), S.served, S.patrons.length, S.fxN].join(':'); }
/* nothing in the room can change this tick: no one is in, nobody walks, nothing wears off */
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
  /* the nearest pad still for sale: not built, open in this chapter, its checklist met */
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

/* THE GOAL LINE: what to do next, in one short sentence, and where.
 * The page shows the text; the bot does the act. Nothing else guides a new player. */
/* THE NEXT STEP (the owner, 2026-12-10: "make sure all of the upgrades and things you can do are organized and easy to
   understand very quickly"; the auto-play showed the goal line going quiet after Chapter 2 with cash piling up). One thing
   to do next, in order: what the next chapter asks for that money buys (its builds, seats, staff, TVs), then the nights
   and cheers it asks for, then a level with spare cash. `text` is the goal line. `act` is what the auto-player does with
   it, and `tab` is where a player finds it in Decorate. `afford` is false while it is being saved for. */
export function chapNow(S) { const c = S.chap, r = S.result; return r ? { ...c, cheers: c.cheers + r.cheers + (S.cheerBonus || 0), nights: c.nights + 1 } : c; }
/* a free spot for a floor piece: one with an aisle around it first, then any */
function freeSpot(cfg, map, L, id) {
  for (const gap of [3, 2, 1]) for (const g of map.grid) {
    if (!!g.patio !== !!cfg.items[id].patio) continue;
    for (let gx = g.gx0; gx < g.gx1; gx += gap) for (let gy = g.gy0 + 1; gy < g.gy1; gy += gap) if (!canPlace(map, L, cfg, id, gx, gy, 0)) return { gx, gy };
  }
  return null;
}
/* a name inside a sentence: lower case, but a name that is all capitals (TV) stays as it is */
const lowName = (n) => (n === n.toUpperCase() ? n : n.toLowerCase());
export function nextStep(S, cfg) {
  /* an ad is out: the agent brings the list in the morning, so the price of that hire is kept back tonight */
  const keep = S.adOut ? cfg.hires[S.adOut.role].cost : 0;
  const L = S.layout, have = cashNow(S), cash = have - keep, chap = chapNow(S), nx = nextChapter(cfg, chap), u = nx.unlock;
  const info = unlockInfo(cfg, S.no, S.built, S.hires, L, S.chapter, chap, S.flags), map = buildMap(L);
  const what = nx.season ? nx.name : 'Chapter ' + nx.n, pre = 'Next for ' + what + ': ';
  /* `line` is the step alone, for a card that already says "do this next" */
  const tail = (o) => (o.cost != null && cash < o.cost ? (keep && have >= o.cost ? ' Keep $' + keep + ' to hire.' : ' You have $' + have + '.') : o.where ? ' ' + o.where : '');
  const cap = (t) => t.charAt(0).toUpperCase() + t.slice(1);
  const out = (o) => ({ ...o, afford: o.cost == null || cash >= o.cost, text: (o.lead || '') + o.text + tail(o), line: cap(o.text) + tail(o) });
  /* the stools the pub did not come with: cheap, and the first way to seat more */
  const stool = ['stool5', 'stool6', 'barExt'].find(id => !L[id]);
  const stoolStep = (lead) => { const e = cfg.expand[stool]; return out({ kind: 'expand', act: 'expand', id: stool, tab: 'build', cost: e.cost, key: 'expand:' + stool, lead, text: (stool === 'barExt' ? 'a longer bar' : 'a ' + e.name.toLowerCase()) + ', $' + e.cost + '.', where: 'Shop, then Build.' }); };
  if (stool && stool !== 'barExt' && cash >= cfg.expand[stool].cost) return stoolStep('Next: ');
  /* glasses: a rack smaller than the room runs dry mid-rush (the auto-play, 2026-12-10). Pints for every seat, half
     that of the others on the menu. */
  { const seen = [], space = glassSpace(cfg, L), seatsNow = info.seats;
    for (const d of onMenu(cfg, S.built, L)) {
      const g = cfg.drinks[d] && glassFor(cfg, cfg.drinks[d]); if (!g || seen.includes(g)) continue; seen.push(g);
      const G = cfg.glasses.racks[g], need = g === 'pint' ? seatsNow : seatsNow / 2;
      if (rackSize(cfg, S.built, g, S.glassBuy) >= need || (S.glassBuy[g] || 0) >= space || cash < G.cost) continue;
      return out({ kind: 'glasses', act: 'glasses', id: g, tab: 'staff', cost: G.cost, key: 'glasses:' + g + ':' + (S.glassBuy[g] || 0), lead: 'Next: ', text: 'more ' + G.name + ', $' + G.cost + '. They run out in a rush.', where: 'Shop, then Staff.' });
    } }
  /* a pad that can be paid for now: the next thing to pour or play, in the order they open */
  for (const id of upgradeList(cfg)) {
    const b = cfg.economy.upgrades[id];
    if (S.built[id] || b.pick || cash < b.cost || (b.chapter || 1) > S.chapter) continue;
    if (b.unlock && needsOf(cfg, b.unlock, info).some(n => !n.ok)) continue;
    return out({ kind: 'build', act: 'pad', id, cost: b.cost, key: 'pad:' + id, lead: 'Next: ', text: 'the ' + lowName(b.name) + ', $' + b.cost + '.', where: 'Shop, then Build.' });
  }
  /* what the chapter asks for that is built */
  for (const id of (u.builds || []).concat(u.built ? [u.built] : [])) {
    if (S.built[id]) continue;
    const b = cfg.economy.upgrades[id];
    return out({ kind: 'build', act: 'pad', id, cost: b.cost, key: 'pad:' + id, lead: pre, text: 'the ' + lowName(b.name) + ', $' + b.cost + '.', where: 'Shop, then Build.' });
  }
  /* seats: a stool while there is one to add, then a four-top where one fits, then a bigger floor */
  const seat = (lead) => {
    if (stool && stool !== 'barExt') return stoolStep(lead);
    for (const id of ['table4', 'table2']) {
      const at = itemUnlocked(S, cfg, id) && freeSpot(cfg, map, L, id);
      if (at) { const d = cfg.items[id]; return out({ kind: 'seat', act: 'place', id, gx: at.gx, gy: at.gy, tab: 'seats', cost: d.cost, key: 'place:' + id + ':' + at.gx + ',' + at.gy, lead, text: 'a ' + d.name.toLowerCase() + ', $' + d.cost + '.', where: 'Shop, then Furnish.' }); }
    }
    const room = ['wide', 'wide2'].find(id => !L[id] && (!cfg.expand[id].needs || L[cfg.expand[id].needs]));
    if (room) { const e = cfg.expand[room]; return out({ kind: 'expand', act: 'expand', id: room, tab: 'build', cost: e.cost, key: 'expand:' + room, lead, text: 'more floor for tables, $' + e.cost + '.', where: 'Shop, then Build.' }); }
    return stool ? stoolStep(lead) : null;
  };
  /* staff before more seats: a room one person cannot serve loses its stars (the auto-play, 2026-12-10) */
  /* someone who pours comes first: a server as soon as there are tables for one, then whoever else can be hired */
  const pourer = ['server', 'bartender', 'server2', 'bartender2'].find(r => canHire(S, cfg, r));
  /* more seats than the hands you have can serve (the same sum the goal uses): the next pair of hands comes first */
  const stretched = info.seats > handsOf(cfg, S.hires) * cfg.economy.goal.perHand;
  const role = pourer || (S.hires.server || S.hires.bartender ? Object.keys(cfg.hires).find(r => canHire(S, cfg, r)) : null);
  const hireLead = pourer && stretched ? 'Next: ' : pre;
  /* an ad is out: the agent brings the list in the morning, so tonight there is nothing more to do about staff */
  const adOut = !!S.adOut || !!S.actOut;
  if (!role && u.seats && info.seats < u.seats) { const st = seat(pre); if (st) return st; }
  if (((u.hires && info.hires < u.hires) || (pourer && stretched)) && !adOut) {
    if (role) {
      const h = cfg.hires[role], ad = Object.keys(cfg.recruit.ads)[0], list = S.applicants && S.applicants.role === jobOf(cfg, role) ? S.applicants.list : null;
      /* an ad first, then the cheapest of who applied */
      let pick = -1; if (list) list.forEach((w, i) => { if (pick < 0 || w.fee < list[pick].fee) pick = i; });
      const adCost = cfg.recruit.ads[ad].cost, cost = pick >= 0 ? list[pick].fee : adCost + h.cost;
      return out({ kind: 'hire', act: 'hire', id: role, ad, pick, tab: 'staff', cost, key: 'hire:' + role + ':' + (pick >= 0 ? 'pick' : 'ad'), lead: hireLead, text: pick >= 0 ? 'hire a ' + h.name.toLowerCase() + '.' : 'post a ' + h.name.toLowerCase() + ' job, $' + adCost + '. Keep $' + h.cost + ' to hire.', where: 'Shop, then Staff.' });
    }
    /* nobody can be hired yet: the first hire waits on tables */
    const st = seat(pre + 'staff need tables first. Add '); if (st) return st;
  }
  if (u.seats && info.seats < u.seats) { const st = seat(pre); if (st) return st; }
  if (u.tvs && info.tvs < u.tvs) {
    const slot = map.wallSlots.find(w => !canHang(map, L, cfg, 'tvwall', w.wall, w.at)), d = cfg.items.tvwall;
    if (slot && itemUnlocked(S, cfg, 'tvwall')) return out({ kind: 'tv', act: 'hang', id: 'tvwall', wall: slot.wall, at: slot.at, tab: 'wall', cost: d.cost, key: 'hang:tvwall:' + slot.wall + slot.at, lead: pre, text: 'a ' + d.name.toLowerCase() + ', $' + d.cost + '.', where: 'Shop, then Furnish.' });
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
  if (lv) return out({ kind: 'level', act: 'level', id: lv.id, cost: lv.cost, key: 'level:' + lv.id + ':' + pieceLevel(L, lv.id), text: 'Spare cash: ' + cfg.upgrade.pieces[lv.id].name.toLowerCase() + ' to level ' + (pieceLevel(L, lv.id) + 1) + ', $' + lv.cost + '.', where: 'Shop, then Levels.' });
  return out({ kind: 'play', act: 'end', key: 'end', text: play });
}
export function goalOf(S, ctx) {
  const cfg = ctx.cfg, P = S.player, map = ctx.map;
  const st = id => ({ act: 'use', k: 'st', id, key: 'st:' + id });
  if (S.phase === 'done') return { text: '', act: 'none', key: 'done' };
  if (S.phase === 'open') {
    /* the hiring agent is in: the cheapest applicant you can pay for, while a job is open, then the list goes back */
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
    /* the one next step (nextStep): bought when it can be paid for and saved for when it cannot. An upgrade is bought
       from the shop's list, wherever you stand. */
    const st = nextStep(S, cfg);
    if (st.act === 'pad' && st.afford) {
      const u = cfg.economy.upgrades[st.id];
      return { text: 'Buy the ' + lowName(u.name) + ' for $' + u.cost + '. Shop, then Build.', act: 'buy', id: st.id, key: 'pad:' + st.id };
    }
    return st.afford && st.act !== 'pad' ? st : { text: st.text, act: 'end', key: 'end' };
  }
  if (P.at) {
    const d = cfg.drinks[map.stations[P.at].drink];
    if (P.pouring) return { text: d.recipe ? 'Let go at the ' + cfg.ingredients[P.ing].name.toLowerCase() + ' line.' : 'Let go in the green.', act: 'pour', key: 'pour:' + P.at + P.stage, target: pourTarget(S, ctx) };
    if (P.stage) {
      const nx = nextIng(cfg, d, P.parts);
      if (!nx) return { text: (d.how === 'shake' ? 'Shake it and serve.' : d.how === 'stir' ? 'Stir it and serve.' : 'Serve it.'), act: 'mix', key: 'mix:' + P.at + S.tick };
      return { text: 'Now the ' + cfg.ingredients[nx].name.toLowerCase() + '.', act: 'pour', ing: nx, key: 'pour:' + P.at + P.stage, target: pourTarget(S, ctx) };
    }
    /* what is still owed from this station: this drink first, then another of its lines, else step back */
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
  /* a hire's part of the bar is theirs (drinks, food and tabs); rides are always yours */
  const hired = (p) => S.staff.some(V => covers(ctx, V, p));
  const seated = S.patrons.filter(p => p.seat >= 0 && !hired(p));
  const byPat = (a, b) => a.pat - b.pat || a.id - b.id;
  const pat = (p, verb) => ({ act: 'use', k: 'p', id: p.id, verb: verb || null, key: 'p:' + p.id + ':' + (verb || '') });
  const near = (p) => { const s = ctx.seats[p.seat]; return dist(P.x, P.y, s.serve[0], s.serve[1]); };
  /* TROUBLE comes first: a fight in progress, a choice to make, someone starting it */
  if (S.fight) {
    if (S.fight.down) return { text: 'Walk them out, or keep swinging?', act: 'finish', key: 'finish' };
    return { text: 'Swing when the marker is in the middle.', act: 'fight', key: 'fight' };
  }
  if (P.stun > 0) return { text: 'You are seeing stars. Hang on.', act: 'wait', key: 'stun', x: P.x, y: P.y };
  if (S.choice) { const c = patronById(S, S.choice); if (c && c.state === 'trouble') return { text: 'Kick ' + c.name + ' out, let them stay, or fight?', act: 'choose', key: 'choose:' + c.id }; }
  if (S.trouble && !S.staff.some(V => V.role === 'security')) { const c = patronById(S, S.trouble); if (c && c.seat >= 0) return { text: c.name + ' is starting trouble. Deal with it.', ...pat(c) }; }
  const ride = S.patrons.filter(p => p.state === 'ride').sort((a, b) => a.id - b.id)[0];
  const wants = seated.filter(p => p.state === 'want').sort(byPat);
  const ok = (p) => STAGE_N[stageOf(cfg, p.buzz)] < STAGE_N.sloppy;
  const ready = S.kitchen.find(k => { if (!k.ready) return false; const q = patronById(S, k.id); return !q || !hired(q); });
  const room = P.tray.length < traySize(cfg, S.built);
  const grab = () => ({ text: 'Order up! Grab the ' + cfg.drinks[ready.d].name + '.', ...st('pass') });
  /* what a patron should get from the tray: their order, or their plate, or a water */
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
  /* OUT OF A GLASS: put a clean rack up, run the washer, or pick up the empties where they are */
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
    /* room on the tray, and someone else waiting who is not in a hurry yet: make theirs too */
    if (room && calm) for (const w of wants) { if (targets.includes(w)) continue; const a = action(w); if (a && a.id !== 'pass') return { ...a, text: 'Room on the tray. ' + a.text }; }
    if (targets.length) {
      const t = targets.slice().sort((a, b) => near(a) - near(b) || a.id - b.id)[0];
      const k = P.tray.findIndex(c => c.d === owed(t));
      const give = cfg.drinks[k >= 0 ? P.tray[k].d : P.tray.find(c => isFood(cfg, c.d) || c.d === 'water').d].name;
      return { text: 'Give ' + t.name + ' the ' + give + '.', ...pat(t) };
    }
    if (!ride && !(ready && room)) return { text: 'Nobody wants that. Pour it out.', act: 'dump', key: 'dump' };
  }
  /* BUSSING: a full tray of empties goes to the sink; a messy seat nobody else clears is yours */
  const messy = [];
  for (let i = 0; i < S.mess.length; i++) if (S.mess[i] && !messCovered(S, ctx, i)) messy.push(i);
  const seatD = (i) => dist(P.x, P.y, ctx.seats[i].serve[0], ctx.seats[i].serve[1]);
  messy.sort((a, b) => seatD(a) - seatD(b) || a - b);
  const clear = (i) => ({ text: S.cash[cashSeat(ctx, i)] ? 'Grab the cash. Clear the empties.' : 'Clear the empties.', act: 'use', k: 'm', id: i, key: 'm:' + i });
  if (empties && (!room || !messy.length)) return { text: 'Drop the empties at the washer.', ...st('wash') };
  if (P.dirty.length >= cfg.glasses.carry) return { text: 'Hands full of empties. Drop them at the washer.', ...st('wash') };
  if (ride) return { text: ride.name + ' needs a ride. Call a cab.', ...pat(ride, 'cab') };
  if (ready && room) return grab();
  /* the most urgent order that can be acted on, unless one nearly as urgent is much closer */
  const can = wants.filter(w => action(w));
  let want = can[0];
  for (const w of can) if (w.pat < want.pat + 5 && near(w) + 3 < near(want)) want = w;
  /* a messy seat while the door has guests waiting to sit beats a calm order */
  if (messy.length && room && (!want || want.pat > cfg.player.trayWaitS)) return clear(messy[0]);
  if (want) return action(want);
  if (messy.length && room) return clear(messy[0]);
  if (empties) return { text: 'Drop the empties at the washer.', ...st('wash') };
  /* a quiet moment: keep the glasses coming */
  if (!S.staff.some(V => V.role === 'barback')) {
    if (S.washer.ready) return { text: 'The glasses are clean. Rack them.', ...st('wash') };
    if (!S.washer.t && (P.dirty.length || S.bin.length)) return { text: 'Run the glass washer.', ...st('wash') };
  }
  if (S.kitchen.length) return { text: 'The kitchen is on it.', act: 'wait', key: 'wait', x: 1.4, y: 11.5 };
  if (S.phase === 'closing') return { text: 'Lights are up. Get everyone home.', act: 'wait', key: 'wait', x: 1.4, y: 6 };
  if (S.phase === 'last') return { text: 'Last call. One more round.', act: 'wait', key: 'wait', x: 1.4, y: 8.4 };
  return { text: seated.length ? 'Keep an eye on your seats.' : 'Watch the door. Here they come.', act: 'wait', key: 'wait', x: 1.4, y: 8.4 };
}
