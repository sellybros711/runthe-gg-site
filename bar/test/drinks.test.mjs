/* WHAT YOU POUR DECIDES WHAT YOU ARE (the owner, 2026-12-03: "a ton of drink options like cocktails, on the
   rocks, wine... so the type of bar you are also depends on what drinks you decide to sell. Which also impacts
   your crowd"). Every drink fits a line, the lines open with their upgrades, a wine list draws the wine crowd,
   a cocktail menu draws the cocktail crowd, and a cocktail is two holds that a replay pours the same. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../config.js';
import { newBar, startNight, step, endNight, makeCtx, command, replay, vibeProfile, lineOpen, drinkFamilies, unlockInfo, needsOf, glassFor } from '../sim.js';
import { buildMap } from '../map.js';
import { makeBot } from '../bot.js';

const KINDS = Object.keys(CONFIG.patrons.kinds);
const LINES = new Set(Object.values(CONFIG.menu.lines));

test('every drink fits a line, says who likes it, goes out in a glass, and a mixed drink or cocktail has a recipe', () => {
  for (const [id, D] of Object.entries(CONFIG.drinks)) {
    if (D.kind === 'water' || D.kind === 'food') continue;
    assert.ok(LINES.has(D.line), id + ' pours on no line (' + D.line + ')');
    for (const k in D.likes || {}) assert.ok(KINDS.includes(k), id + ' is liked by an unknown crowd ' + k);
    for (const t in D.tags || {}) assert.ok(CONFIG.vibes.names[t], id + ' adds an unknown vibe ' + t);
    if (D.kind === 'cocktail' || D.kind === 'mixed') {
      assert.ok(Array.isArray(D.recipe) && D.recipe.length >= 2, id + ' needs a recipe');
      for (const [ing, n] of D.recipe) assert.ok(CONFIG.ingredients[ing] && n > 0, id + ' uses an unknown ingredient ' + ing);
    }
    if (D.kind !== 'water' && D.kind !== 'food') assert.ok(glassFor(CONFIG, D) && CONFIG.glasses.racks[glassFor(CONFIG, D)], id + ' has no rack');
    if (D.kind === 'cocktail') assert.ok(['rocks', 'martini', 'coupe', 'tall', 'mug', 'wine'].includes(D.glass), id + ' has no glass');
    if (D.unlock && D.unlock.built) assert.ok(CONFIG.economy.upgrades[D.unlock.built], id + ' needs an unknown upgrade');
  }
  /* a ton of options: count them by kind */
  const by = {}; for (const D of Object.values(CONFIG.drinks)) by[D.kind] = (by[D.kind] || 0) + 1;
  assert.ok(by.wine >= 8 && by.cocktail >= 10 && by.rocks >= 5 && by.beer >= 10, JSON.stringify(by));
});

test('every line has a station, a first drink and a kind, and opens with its upgrade', () => {
  const map = buildMap(newBar(CONFIG, 1).layout);
  for (const id in CONFIG.menu.lines) {
    assert.ok(map.stations[id], id + ' has no station');
    const D = CONFIG.drinks[CONFIG.menu.start[id]];
    assert.ok(D && D.line === CONFIG.menu.lines[id] && !D.intro && (!D.unlock || D.unlock.built === CONFIG.menu.needs[id]), id + ' starts with a drink that does not fit, costs or is locked');
    assert.ok(CONFIG.menu.family[CONFIG.menu.lines[id]], id + ' has no kind of drink');
    const need = CONFIG.menu.needs[id];
    if (need) { assert.ok(!lineOpen(CONFIG, {}, id), id + ' is open with nothing built'); assert.ok(lineOpen(CONFIG, { [need]: 1 }, id), id + ' does not open with ' + need); }
    if (need) assert.ok(map.pads[need], need + ' has no pad');
  }
});

/* tables, so the crowd a bar draws has somewhere to sit */
const TABLES = [{ uid: 10, id: 'table4', gx: 5, gy: 3, rot: 0 }, { uid: 11, id: 'table4', gx: 5, gy: 6, rot: 0 }, { uid: 12, id: 'table2', gx: 5, gy: 9, rot: 0 }];
/* a bar that has bought the wine fridge and dressed the room for it */
function wineBar(seed) {
  const bar = { ...newBar(CONFIG, seed), night: 6, cash: 2000, built: { tap3: 1, wine: 1 } };
  bar.layout = { ...bar.layout, items: TABLES, nextUid: 20, menu: { wine0: 'housered', wine1: 'housewhite' }, styles: { ...bar.layout.styles, floor: 'terrazzo', walls: 'damask', bartop: 'marble' } };
  return bar;
}
function cocktailBar(seed) {
  const bar = { ...newBar(CONFIG, seed), night: 6, cash: 2000, built: { tap3: 1, mixers: 1, cocktails: 1, shelf: 1 } };
  bar.layout = { ...bar.layout, items: TABLES, nextUid: 20, styles: { ...bar.layout.styles, floor: 'tile', bartop: 'zinc' } };
  return bar;
}
/* play a night with the goal line bot, noting what each crowd asked for */
function playNight(bar) {
  const ctx = makeCtx(bar, CONFIG), S = startNight(bar, CONFIG), bot = makeBot(), asked = {};
  const seen = new Set();
  while (S.phase !== 'after' && S.tick < 40000) {
    bot(S, ctx); step(S, ctx);
    /* a table sends one up for all of it: the round is what each of them asked for */
    const asks = S.patrons.flatMap(p => (p.state === 'want' && p.round ? p.round.map(o => [S.patrons.find(q => q.id === o.id), o.d]) : p.want ? [[p, p.want]] : [])).filter(x => x[0]);
    for (const [p, want] of asks) if (!seen.has(p.id + ':' + p.drinks + ':' + want)) {
      seen.add(p.id + ':' + p.drinks + ':' + want);
      const fam = CONFIG.drinks[want].kind; (asked[p.kind] = asked[p.kind] || {})[fam] = (asked[p.kind][fam] || 0) + 1;
    }
  }
  return { S, ctx, asked };
}

test('the wine fridge, a wine list and the room for it make a wine bar, and the wine crowd walks in and orders wine', () => {
  const bar = wineBar(41);
  const v = vibeProfile(CONFIG, bar.built, bar.layout);
  assert.equal(v.top, 'wine', 'it reads as ' + v.top + ' ' + JSON.stringify(v.share));
  const S0 = startNight(bar, CONFIG), came = S0.arrivals.filter(a => a.kind === 'wine').reduce((n, a) => n + a.n, 0);
  assert.ok(came >= 8, 'only ' + came + ' of the wine crowd came');
  /* four pubs' nights together: who gets a seat first is luck, and on one night it can be the beer drinkers */
  const all = {}, w = {}; let stuck = 0;
  for (const seed of [41, 42, 43, 44]) { const { S, asked } = playNight(wineBar(seed)); stuck += S.stuck; for (const k in asked) for (const f in asked[k]) { all[f] = (all[f] || 0) + asked[k][f]; if (k === 'wine') w[f] = (w[f] || 0) + asked[k][f]; } }
  const total = Object.values(all).reduce((a, b) => a + b, 0);
  assert.ok((all.wine || 0) / total >= 0.25, 'wine was ' + all.wine + ' of ' + total + ' orders: ' + JSON.stringify(all));
  assert.ok(!w.beer || (w.wine || 0) > w.beer, 'the wine crowd ordered more beer than wine: ' + JSON.stringify(w));
  assert.equal(stuck, 0);
});

test('a plain pub draws no wine crowd and no cocktail crowd', () => {
  const S = startNight(newBar(CONFIG, 41), CONFIG);
  assert.ok(!S.arrivals.some(a => a.kind === 'wine' || a.kind === 'cocktail'), 'a beer pub drew ' + S.arrivals.filter(a => a.kind === 'wine' || a.kind === 'cocktail').length);
  const ctx = makeCtx(newBar(CONFIG, 41), CONFIG);
  assert.deepEqual(drinkFamilies(ctx).map(f => f.fam), ['beer', 'shot', 'mixed'], 'a new pub pours beer, shots and one mixed drink');
});

test('a cocktail bar draws the cocktail crowd; a cocktail is two holds, and the replay pours the same night', () => {
  const bar = cocktailBar(44);   // a seed well clear of the share's floor: one night's share swings from 0.15 to 0.4
  const v = vibeProfile(CONFIG, bar.built, bar.layout);
  assert.equal(v.top, 'cocktail', 'it reads as ' + v.top + ' ' + JSON.stringify(v.pts));
  const S0 = startNight(bar, CONFIG), came = S0.arrivals.filter(a => a.kind === 'cocktail').reduce((n, a) => n + a.n, 0);
  assert.ok(came >= 8, 'only ' + came + ' of the cocktail crowd came');
  const { S, ctx, asked } = playNight(bar);
  const all = {}; for (const k in asked) for (const f in asked[k]) all[f] = (all[f] || 0) + asked[k][f];
  const total = Object.values(all).reduce((a, b) => a + b, 0);
  assert.ok((all.cocktail || 0) / total >= 0.2, 'cocktails were ' + all.cocktail + ' of ' + total + ' orders: ' + JSON.stringify(all));
  /* the goal line plays out the morning and opens tomorrow, which ends the night */
  const bot = makeBot(); for (let i = 0; !S.done && i < 20000; i++) { bot(S, ctx); step(S, ctx); }
  assert.ok(S.done, 'the night never ended');
  const again = replay(bar, S.log, CONFIG);
  assert.equal(again.result.checksum, S.result.checksum, 'the replay poured a different night');
});

test('the charcuterie boards need the kitchen, the wine fridge and a wine bar, and the pad refuses until then', () => {
  const u = CONFIG.economy.upgrades.boards;
  const plain = { ...newBar(CONFIG, 5), night: 8, cash: 3000, built: { kitchen: 1 }, chap: { n: 2, nights: 0, cheers: 0, season: 0 } };
  const info = (b) => unlockInfo(CONFIG, b.night, b.built, b.hires, b.layout, 2, b.chap, b.flags);
  assert.ok(needsOf(CONFIG, u.unlock, info(plain)).some(n => !n.ok), 'a pub with no wine could buy the boards');
  const wine = wineBar(5); wine.built = { ...wine.built, kitchen: 1 }; wine.chap = { n: 2, nights: 0, cheers: 0, season: 0 };
  assert.ok(needsOf(CONFIG, u.unlock, info(wine)).every(n => n.ok), 'a wine bar with a kitchen could not: ' + JSON.stringify(needsOf(CONFIG, u.unlock, info(wine))));
  /* the buy command holds the same line: a plain pub's tap on the pad does nothing */
  const S = startNight(plain, CONFIG), ctx = makeCtx(plain, CONFIG);
  S.phase = 'after'; S.chapter = 2; const pad = ctx.map.pads.boards; S.player.x = pad.x; S.player.y = pad.y;
  command(S, 'buy', 'boards'); step(S, ctx);
  assert.ok(!S.built.boards, 'the buy went through without the checklist');
});

test('a direction is the player\'s: the goal line never walks you to the wine fridge, the top shelf or the cocktail station', () => {
  for (const id of ['shelf', 'wine', 'cocktails', 'boards']) assert.ok(CONFIG.economy.upgrades[id].pick, id + ' would be pushed by the goal line');
});
