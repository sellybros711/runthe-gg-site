/* Run The Pub: the wardrobe shop, and the regulars dressed for the season. The rules (bar/CLAUDE.md, "The wardrobe shop" and "The regulars dress for the season"):
 *   - a piece is paid for once and free to swap for good; it cannot be bought twice, or without the money
 *   - a feat's piece and a gift's piece are never sold
 *   - what is on you is part of the bar: a replay, the server and an older save all agree on it
 *   - each regular has four outfits, no two alike, and keeps their face, their hair and what they are known by
 *
 *   node --test bar/test/wardrobe.test.mjs */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { CONFIG } from '../config.js';
import { newBar, startNight, step, endNight, makeCtx, command, upgradeBar, cashNow, ownsWear, replay, resume } from '../sim.js';
import { makeBot } from '../bot.js';
import { HATS, TOPS } from '../figure.js';
import { seasonWear } from '../people.js';
import { handle, cleanLog } from '../../functions/_bar/api.js';
import { memoryDb } from '../../functions/_bar/db-supabase.js';

/* street.js paints as it loads, so it needs a page. What it says about seasons is two lines, read from it here */
const SEASONS = ['spring', 'summer', 'autumn', 'winter'], street = fs.readFileSync(new URL('../street.js', import.meta.url), 'utf8');
const seasonOf = new Function('SEASONS', 'return ' + street.match(/export const seasonOf = (.*);/)[1])(SEASONS);
assert.ok(street.includes("export const SEASONS = ['" + SEASONS.join("', '") + "']"), 'the seasons changed');
const W = CONFIG.wardrobe, read = (f) => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const all = W.order.flatMap(part => Object.keys(W[part]).map(id => ({ part, id, w: W[part][id] }))), sold = all.filter(o => o.w.cost > 0);
const send = (S, ctx, ...c) => { command(S, ...c); step(S, ctx); };
const begin = (bar) => ({ ctx: makeCtx(bar, CONFIG), S: startNight(bar, CONFIG) });
const rich = (cash = 90000, seed = 31) => { const b = newBar(CONFIG, seed); b.cash = cash; return b; };
/* the night to its card, then after hours, and out */
function playOn(S, ctx, bar, after) {
  const bot = makeBot(); while (S.phase !== 'closed' && S.tick < 40000) { bot(S, ctx); step(S, ctx); }
  send(S, ctx, 'lockup'); if (after) after(S, ctx); if (S.card && S.picked === null) send(S, ctx, 'pick', 0);
  send(S, ctx, 'end'); assert.ok(S.done, 'the night did not end'); return endNight(S, ctx, bar);
}

test('what is on sale: hair, hats, beards, glasses, tops and coats, each a shape the game can draw, in a few prices', () => {
  const people = read('people.js'), pattern = people.match(/const PATTERN = \{([\s\S]*?)\};/)[1], look = (n) => { const m = pattern.match(new RegExp('\\b' + n + ': (\\d+)')); return m ? +m[1] : null; };
  const count = (part, f) => sold.filter(o => o.part === part && (!f || f(o.w))).length;
  assert.ok(count('hair', w => !w.hat) >= 12 && count('hair', w => w.hat) >= 6 && count('face') >= 5 && count('glasses') >= 4 && count('shirt', w => !w.coat) >= 10 && count('shirt', w => w.coat) >= 7);
  for (const { part, id, w } of all) {
    assert.ok(w.name && w.name.length <= 28, part + ':' + id + ' has no short name');
    assert.ok(!w.unlock || (!w.cost && CONFIG.feats[w.unlock]), id + ' is a feat that does not exist, or it has a price too'); assert.ok(!w.gift || !w.cost, id + ' is a gift with a price');
    if (part === 'hair' && w.i != null) assert.equal(HATS.has(w.i), !!w.hat, id + ' hangs with the wrong things');
    if (part === 'shirt' && w.pattern) assert.ok(look(w.pattern) != null && look(w.pattern) < TOPS.length, id + ' is a top nobody can draw: ' + w.pattern);
  }
  /* no two things on a rack are the same thing */
  for (const part of ['hair', 'face', 'glasses', 'shirt']) { const seen = sold.filter(o => o.part === part).map(o => JSON.stringify({ ...o.w, name: 0, cost: 0 })); assert.equal(new Set(seen).size, seen.length, 'two of the same ' + part); }
  assert.ok(sold.every(o => o.w.cost >= 40 && o.w.cost <= 250), 'a price outside the four and the ones there were');
  /* what the regulars are known by is theirs */
  for (const { part, id, w } of all) { if (part === 'hair') assert.ok(![25, 27, 28].includes(w.i), id); if (part === 'shirt') assert.ok(!(look(w.pattern || 'plain') >= 32), id); }
});

test('every piece on sale: bought once at its price and on you, then free to swap for good', () => {
  const { S, ctx } = begin(rich());
  for (const { part, id, w } of sold) {
    const was = cashNow(S), free = Object.keys(W[part]).find(k => !W[part][k].cost && !W[part][k].unlock && !W[part][k].gift);
    assert.ok(!ownsWear(S, CONFIG, part, id)); send(S, ctx, 'wear', part, id);
    assert.equal(S.layout.me[part], id); assert.equal(cashNow(S), was - w.cost, id + ' did not cost its price');
    send(S, ctx, 'wear', part, id); send(S, ctx, 'wear', part, free); assert.equal(S.layout.me[part], free);
    send(S, ctx, 'wear', part, id); assert.equal(S.layout.me[part], id); assert.equal(cashNow(S), was - w.cost, id + ' was paid for twice');
    assert.equal(S.layout.owned.filter(o => o === 'me:' + part + ':' + id).length, 1);
  }
});

test('not without the money, and never a feat or a gift that is not yours, whatever you have', () => {
  const poor = begin(rich(39)); for (const { part, id } of sold) { send(poor.S, poor.ctx, 'wear', part, id); assert.notEqual(poor.S.layout.me[part], id, id + ' was worn without the money'); }
  assert.equal(cashNow(poor.S), 39); assert.deepEqual(poor.S.layout.owned, []);
  const { S, ctx } = begin(rich()); for (const { part, id, w } of all.filter(o => o.w.gift || o.w.unlock)) { send(S, ctx, 'wear', part, id); assert.notEqual(S.layout.me[part], id, id + ' is ' + (w.gift ? 'a gift' : 'a feat') + ' and was sold'); }
  assert.equal(cashNow(S), 90000);
  /* once they are yours they are worn like the rest */
  S.feats.push(W.shirt.gold.unlock); S.layout.owned.push('me:shirt:argyle'); for (const id of ['gold', 'argyle']) { send(S, ctx, 'wear', 'shirt', id); assert.equal(S.layout.me.shirt, id); } assert.equal(cashNow(S), 90000);
});

test('in the middle of a night: what is yours goes on free, and nothing is sold', async () => {
  const db = memoryDb(), call = (method, sub, body, query = {}) => handle({ method, sub, body, query, uid: 'u' }, db), own = 'me:shirt:puffer';
  let bar = (await call('GET', 'state', null, { seed: '31' })).json.bar; bar.cash = 500; bar.layout.owned.push(own); db.bars.get('u').bar = JSON.parse(JSON.stringify(bar));
  const plain = begin(bar), { S, ctx } = begin(bar), bots = [makeBot(), makeBot()], seen = new Set();
  /* two of the same night, one of them changing clothes in every part of it: nothing but the clothes is different */
  for (let i = 0; S.phase !== 'closed' && S.tick < 40000; i++) {
    bots[0](plain.S, plain.ctx); step(plain.S, plain.ctx); bots[1](S, ctx);
    const fresh = !seen.has(S.phase) && !(S.phase === 'open' && !S.iced), was = cashNow(S);
    if (fresh) { command(S, 'wear', 'shirt', 'puffer'); command(S, 'wear', 'hair', 'long'); if (S.phase !== 'open') { command(S, 'wear', 'face', 'goatee'); command(S, 'wear', 'shirt', 'gold'); command(S, 'wear', 'shirt', 'argyle'); } }   // the shop is still open until the sign is flipped
    step(S, ctx);
    if (fresh) { seen.add(S.phase); assert.equal(S.layout.me.shirt, 'puffer'); assert.equal(S.layout.me.hair, 'long'); assert.equal(S.layout.me.face, bar.layout.me.face, 'a goatee was sold mid-night'); assert.equal(S.spent, plain.S.spent); command(S, 'wear', 'shirt', 'white'); command(S, 'wear', 'hair', 'short'); }
  }
  assert.ok(['open', 'service', 'last'].every(p => seen.has(p)), 'it was never asked in ' + [...seen]); assert.ok(!S.layout.owned.includes('me:face:goatee'));
  assert.equal(S.result.checksum, plain.S.result.checksum, 'changing clothes changed the night');
  send(S, ctx, 'wear', 'shirt', 'puffer'); assert.equal(S.layout.me.shirt, 'puffer', 'not with the night card up');
  /* picked up part way, and played by the server, it is the same */
  const at = S.log.filter(c => c[1] === 'wear')[1][0] + 1, half = resume(bar, S.log.filter(c => c[0] < at), at, CONFIG); assert.equal(half.S.layout.me.shirt, 'puffer');
  send(S, ctx, 'lockup'); if (S.card) send(S, ctx, 'pick', 0); send(S, ctx, 'end'); const end = endNight(S, ctx, bar);
  const r = await call('POST', 'night', { no: 1, v: CONFIG.version, checksum: S.result.checksum, log: S.log }); assert.equal(r.status, 200, JSON.stringify(r.json)); assert.equal(r.json.match, true);
  assert.deepEqual(r.json.bar.layout.me, end.bar.layout.me); assert.equal(r.json.bar.cash, end.bar.cash); assert.equal(r.json.bar.layout.me.shirt, 'puffer');
});

test('bought and worn is kept: a replay, the server and the next night have the same clothes and the same cash', async () => {
  const db = memoryDb(), call = (method, sub, body, query = {}) => handle({ method, sub, body, query, uid: 'u' }, db);
  let bar = (await call('GET', 'state', null, { seed: '31' })).json.bar; const { S, ctx } = begin(bar);
  send(S, ctx, 'wear', 'hair', 'quiff');
  const end = playOn(S, ctx, bar, (S, ctx) => { for (const c of [['hair', 'watch'], ['face', 'goatee'], ['glasses', 'halfMoon'], ['hair', 'quiff']]) send(S, ctx, 'wear', ...c); });
  assert.ok(cleanLog(S.log), 'the server would not read the log'); assert.ok(S.log.some(c => c[1] === 'wear'));
  const again = replay(bar, S.log, CONFIG); assert.equal(again.result.checksum, end.result.checksum); { const b = endNight(again.S, again.ctx, bar).bar; assert.deepEqual(b.layout.me, end.bar.layout.me); assert.equal(b.cash, end.bar.cash); }
  const r = await call('POST', 'night', { no: 1, v: CONFIG.version, checksum: end.result.checksum, log: S.log }); assert.equal(r.status, 200, JSON.stringify(r.json));
  assert.deepEqual(r.json.bar.layout.me, end.bar.layout.me); assert.deepEqual(r.json.bar.layout.owned, end.bar.layout.owned); assert.equal(r.json.bar.cash, end.bar.cash);
  assert.ok(end.bar.layout.owned.includes('me:face:goatee') && end.bar.layout.me.face === 'goatee', 'nothing was bought: ' + end.bar.layout.owned);
  const next = begin(end.bar); assert.deepEqual(next.S.layout.me, end.bar.layout.me);
  /* the longest name on the rack is one the server takes */
  for (const { part, id } of all) assert.ok(cleanLog([[1, 'wear', part, id]]), id);
});

test('an older pub keeps loading in what it wears, hats and all', () => {
  const old = newBar(CONFIG, 8); old.layout.me = { body: 'slim', skin: 's4', hair: 'cap', hairColor: 'black', face: 'beard', shirt: 'jacket', apron: 'none' }; old.layout.owned = ['me:hair:cap', 'me:shirt:jacket', 'me:hair:harborCap'];
  const up = upgradeBar(JSON.parse(JSON.stringify(old)), CONFIG); for (const k in old.layout.me) assert.equal(up.layout.me[k], old.layout.me[k]); assert.deepEqual(up.layout.owned, old.layout.owned);
  const { S, ctx } = begin(up), cash = cashNow(S); for (const id of ['harborCap', 'short', 'cap']) { send(S, ctx, 'wear', 'hair', id); assert.equal(S.layout.me.hair, id); } assert.equal(cashNow(S), cash);
  /* one that wears something this page has never heard of is still a pub, and plays its night */
  old.layout.me.shirt = 'spacesuit'; const odd = begin(upgradeBar(old, CONFIG)); assert.ok(playOn(odd.S, odd.ctx, old).bar);
});

test('the regulars dress for the season: four outfits each, no two alike, and always themselves', () => {
  const list = CONFIG.regulars.list; assert.equal(Object.keys(list).length, 8);
  for (const id in list) {
    const base = list[id].wear, out = SEASONS.map(s => seasonWear(base, s)); assert.equal(out[0], base, id + ' changed in spring');
    assert.equal(new Set(out.map(o => JSON.stringify([o.shirt, o.pants, o.known && o.known.top]))).size, 4, id + ' wears one outfit in two seasons');
    out.slice(1).forEach((o, i) => {
      const s = SEASONS[i + 1]; assert.ok(o.known, id + ' has nothing for ' + s);
      for (const k of ['hair', 'hairColor', 'skin', 'face', 'glasses', 'body']) assert.equal(o[k], base[k], id + ' is not the same person in ' + s + ': ' + k);
      assert.equal(seasonWear(base, s), o, 'asked twice, made twice');
      assert.ok(TOPS[o.known.top], id + ' has no top in ' + s);
    });
    assert.equal(TOPS[out[3].known.top], 'scarf', id + ' has no coat and scarf in winter'); assert.ok(out[3].known.tie, id + '\'s scarf has no colour of its own');
  }
  /* across the room they are still eight people in every season */
  for (const s of SEASONS) assert.equal(new Set(Object.values(list).map(r => seasonWear(r.wear, s).shirt)).size, 8, 'two regulars in one colour in ' + s);
});

test('the same night is the same clothes: the season is the night\'s number and nothing else', () => {
  const per = CONFIG.season.nights; for (let n = 1; n <= per * 9; n++) assert.equal(seasonOf(CONFIG, n), SEASONS[Math.floor((n - 1) / per) % 4]);
  /* everywhere one is drawn goes through it: the room, the line, the pour, the cards and the morning */
  for (const f of ['render.js', 'play.js', 'book.js', 'pov.js']) assert.ok(!/regulars\.list\[[^\]]+\]\.wear(?!, seasonOf)|REGS\.list\[[^\]]+\]\.wear(?!, seasonOf)/.test(read(f)), f + ' draws a regular without asking what season it is');
});

test('pictures nobody is looking at are never made while a night is played', () => {
  const w = read('wardrobe.js'), m = read('main.js'), p = read('play.js');
  assert.match(w, /async function warm\(rack, still\) \{ for \(const o of list\(rack\)\) \{ if \(!still\(\)\) return;/); assert.equal((w.match(/snap\.ready\(/g) || []).length, 2, 'a new place asks for pictures: does it stop when the panel shuts?');
  assert.match(m, /ward\.warm\(rack, \(\) => homeOn/); assert.match(p, /\.warm\('tops', \(\) => open\)/);
});
