/* Run The Pub: the menu. A price for each drink, tonight's special and the house drink (the owner, 2026-12-25: "a legit interactive stylized menu
 * where you can adjust the things you sell plus their prices"). Rules 3. `old-nights2.json` was played by the game as it was before (config 48). */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { CONFIG } from '../config.js';
import { newBar, upgradeBar, startNight, step, endNight, makeCtx, command, replay, resume, midSum, priceOf, priceMood, biteOf, markRange, famOf, priceGroup, priceGroupsOpen, cleanName, cashNow } from '../sim.js';
import { makeBot } from '../bot.js';
import { runNights } from '../headless.mjs';
import { handle, claimable, cleanLog } from '../../functions/_bar/api.js';

const D = CONFIG.drinks, SOLD = Object.keys(D).filter(d => famOf(CONFIG, d)), copy = (x) => JSON.parse(JSON.stringify(x));
const OLD = JSON.parse(fs.readFileSync(new URL('./old-nights2.json', import.meta.url), 'utf8'));
const cmd = (S, ctx, ...c) => { command(S, ...c); step(S, ctx); };
const did = (S, ctx, ...c) => { const n = S.log.length; cmd(S, ctx, ...c); return S.log.length > n; };
/* a pub after hours, its night played by the auto-player */
function after(over, seed = 31) {
  const bar = { ...newBar(CONFIG, seed), cash: 5000, ...over }, ctx = makeCtx(bar, CONFIG), S = startNight(bar, CONFIG), bot = makeBot();
  while (S.phase !== 'closed') { bot(S, ctx); step(S, ctx); } cmd(S, ctx, 'lockup'); if (S.card) cmd(S, ctx, 'pick', 0);
  return { bar, ctx, S };
}
const shut = ({ bar, ctx, S }) => { cmd(S, ctx, 'end'); assert.ok(S.done); return endNight(S, ctx, bar).bar; };

test('every price has a range round its listed one, whole dollars, and never below what it costs to pour', () => {
  const R = CONFIG.prices.range;
  for (const d of SOLD) {
    const [lo, hi] = markRange(CONFIG, d), p = D[d].price;
    assert.ok(Number.isInteger(lo) && Number.isInteger(hi) && lo <= 0 && hi >= 1, d + ' ' + [lo, hi]);
    assert.ok(p + lo >= D[d].cost + R.over || lo === 0, d + ' can be sold at a loss'); assert.ok(-lo <= p * R.down + 0.5 && hi <= p * R.up + 0.5, d + ' goes too far');
  }
  assert.deepEqual(markRange(CONFIG, 'lager'), [-2, 3]);
});

test('MARK: one drink a dollar at a time, inside its range, after hours, and it is what the drink sells for tomorrow', () => {
  const t = after({ built: { kitchen: 1, tap3: 1 } }), { S, ctx } = t, M = () => S.layout.board.marks;
  assert.ok(did(S, ctx, 'mark', 'lager', 2)); assert.equal(M().lager, 2);
  for (const bad of [['lager', 2], ['lager', 4], ['lager', -3], ['lager', 1.5], ['lager', '1'], ['lager', null], ['water', 1], ['zzz', 1], ['constructor', 1]]) assert.ok(!did(S, ctx, 'mark', ...bad), 'took ' + bad);
  assert.ok(did(S, ctx, 'mark', 'amber', -1)); assert.ok(did(S, ctx, 'mark', 'wings', 3)); assert.ok(did(S, ctx, 'mark', 'dark', 1)); assert.ok(did(S, ctx, 'mark', 'dark', 0)); assert.ok(!('dark' in M()));
  const next = shut(t); assert.deepEqual(next.layout.board.marks, { lager: 2, amber: -1, wings: 3 });
  const N = startNight(next, CONFIG); assert.equal(priceOf(N, CONFIG, 'lager'), D.lager.price + 2); assert.equal(priceOf(N, CONFIG, 'amber'), D.amber.price - 1); assert.equal(priceOf(N, CONFIG, 'wings'), D.wings.price + 3);
  const c = makeCtx(next, CONFIG); N.phase = 'service'; assert.ok(!did(N, c, 'mark', 'lager', 1), 'a price changed before closing time');
  /* the food is really paid for at that price */
  const paid = (m) => { const b = { ...newBar(CONFIG, 12), night: 9, rep: 4.4, built: { kitchen: 1, tap3: 1 }, chap: { n: 2, nights: 0, cheers: 0, season: 0 } }; b.layout.board.marks = m; const { results } = runNights({ nights: 1, bar: b, check: true }); return results[0]; };
  assert.ok(paid({ wings: 3, fries: 3 }).food > 0);
});

test('MARKS sets a whole section, and PRICE, as an older page sends it, still sets a whole group', () => {
  const { S, ctx } = after({}), M = () => S.layout.board.marks, L = CONFIG.prices.levels;
  const want = (is, lv) => Object.fromEntries(SOLD.filter(is).map(d => [d, Math.round(D[d].price * L[lv].price) - D[d].price]).filter(x => x[1]));
  assert.ok(did(S, ctx, 'marks', 'beer', 'dear')); assert.deepEqual(M(), want(d => famOf(CONFIG, d) === 'beer', 'dear'));
  assert.ok(did(S, ctx, 'marks', 'beer', 'fair')); assert.deepEqual(M(), {});
  for (const bad of [['beer', 'free'], ['cigars', 'dear'], ['mixed', null], ['beer', 'constructor'], ['constructor', 'dear']]) assert.ok(!did(S, ctx, 'marks', ...bad));
  assert.ok(did(S, ctx, 'price', 'mixed', 'cheap')); assert.deepEqual(M(), want(d => priceGroup(CONFIG, d) === 'mixed', 'cheap'));
  assert.ok(!did(S, ctx, 'price', 'mixed', 'steep')); assert.ok(!did(S, ctx, 'price', 'mixed', 'constructor')); assert.ok(!did(S, ctx, 'price', 'shot', 'dear'));
  assert.ok(priceGroupsOpen(CONFIG, { kitchen: 1 }, S.layout).includes('food'));
});

test('THE SPECIAL: one at a time, something you sell, and it goes when the drink does', () => {
  const { S, ctx } = after({ built: { tap3: 1 } }), star = () => S.layout.board.star;
  assert.ok(did(S, ctx, 'star', 'lager')); assert.equal(star(), 'lager'); assert.ok(!did(S, ctx, 'star', 'lager'));
  assert.ok(did(S, ctx, 'star', 'dark')); assert.equal(star(), 'dark');
  for (const bad of ['housered', 'wings', 'water', 'zzz']) assert.ok(!did(S, ctx, 'star', bad), bad);
  S.phase = 'after'; S.no = 9; assert.ok(did(S, ctx, 'menu', 'tap2', 'stout'), 'the stout did not go on'); assert.equal(star(), null, 'the special is a drink nobody pours');
  assert.ok(did(S, ctx, 'star', 'stout')); assert.ok(did(S, ctx, 'star', null)); assert.equal(star(), null);
});
test('more of them order the special', () => {
  const pours = (star) => { let n = 0, all = 0; for (let seed = 1; seed <= 24; seed++) { const b = { ...newBar(CONFIG, seed), night: 8, rep: 4.3, built: { tap3: 1 } }; b.layout.board.star = star; const ctx = makeCtx(b, CONFIG), S = startNight(b, CONFIG), bot = makeBot(); while (S.phase !== 'closed') { bot(S, ctx); step(S, ctx); } n += S.used.dark || 0; all += S.served; } return n / all; };
  const was = pours(null), is = pours('dark'); assert.ok(is > was * 1.25, 'the special went from ' + was.toFixed(2) + ' to ' + is.toFixed(2) + ' of what is poured');
});

test('THE HOUSE DRINK: one, with a clean name no longer than it may be, and the server gives the same answer', async () => {
  const { S, ctx, bar } = after({}), own = () => S.layout.board.own, max = CONFIG.prices.nameMax;
  assert.ok(did(S, ctx, 'dub', 'lager', 'Corner Gold')); assert.deepEqual(own(), { d: 'lager', n: 'Corner Gold' }); assert.ok(!did(S, ctx, 'dub', 'lager', 'Corner Gold'));
  for (const bad of ['shit', 'S H I T', 'sh1t house', 'F.u.c.k']) { assert.ok(!did(S, ctx, 'dub', 'lager', bad), 'took ' + bad); assert.equal(own().n, 'Corner Gold'); }
  assert.ok(!did(S, ctx, 'dub', 'water', 'Tap')); assert.ok(!did(S, ctx, 'dub', 'zzz', 'Tap')); assert.ok(!did(S, ctx, 'dub', 'amber', '  <> '), 'a name of nothing');
  assert.ok(did(S, ctx, 'dub', 'amber', '  Uncle   Ray\u2603s <Very> Long Amber Ale ')); assert.equal(own().d, 'amber'); assert.ok(own().n.length <= max && own().n === cleanName('Uncle Rays Very Long Amber Ale', max).trim());
  assert.ok(did(S, ctx, 'dub', 'amber', '')); assert.equal(own(), null);
  assert.ok(did(S, ctx, 'dub', 'shot', 'Corner Gold')); assert.ok(cleanLog(S.log), 'the server would refuse the log');
  const again = replay(bar, [...copy(S.log), [S.tick, 'end']], CONFIG); assert.deepEqual(again.S.layout.board, copy(S.layout.board));
  /* a pub carried into an account is asked about its name too */
  const b = upgradeBar(newBar(CONFIG, 3), CONFIG); b.layout.board.own = { d: 'lager', n: 'shit' }; assert.equal(claimable(copy(b)).layout.board.own, null);
  b.layout.board.own = { d: 'lager', n: 'Good <Gold>' }; assert.deepEqual(claimable(copy(b)).layout.board.own, { d: 'lager', n: 'Good Gold' });
});

test('HOW A PRICE SITS: nothing at the listed one, more the further it goes, and each crowd in its own way', () => {
  const S = (marks) => ({ rules: 3, layout: { board: { marks } } });
  for (const k in CONFIG.patrons.kinds) for (const d of SOLD) {
    const [lo, hi] = markRange(CONFIG, d); let was = null;
    assert.deepEqual(Object.values(priceMood(S({}), CONFIG, k, d)).map(x => x + 0), [1, 1, 1, 0, 0], k + ' ' + d);
    for (let n = lo; n <= hi; n++) {
      const m = priceMood(S({ [d]: n }), CONFIG, k, d);
      assert.ok(m.orders > 0.2 && m.orders < 2.5 && m.tip > 0.2 && m.tip < 2.5 && m.patience > 0.3 && m.patience < 1.7, k + ' ' + d + ' ' + n + ': ' + JSON.stringify(m));
      if (was) assert.ok(m.orders < was.orders && m.tip < was.tip && m.patience < was.patience && m.stars <= was.stars && m.rounds > was.rounds, k + ' ' + d + ' jumps at ' + n); was = m;
    }
  }
  assert.ok(biteOf(CONFIG, 'regular', 'amber', 2) > 1.5 * biteOf(CONFIG, 'cocktail', 'martini', 4), 'regulars do not mind the price of a beer more');
  assert.ok(biteOf(CONFIG, 'regular', 'stout', 1) < biteOf(CONFIG, 'regular', 'dark', 1), 'what they love is not minded less');
});

test('NO ONE SETTING WINS: listed prices hold up, the cheapest and the dearest lose, and a fair price is rated higher', () => {
  const all = (f) => Object.fromEntries(SOLD.map(d => [d, f(d)]).filter(x => x[1]));
  const run = (marks) => { let net = 0, stars = 0; const N = 40; for (let seed = 1; seed <= N; seed++) { const b = { ...newBar(CONFIG, seed * 7), night: 8 + seed % 7, rep: 4.3, built: { tap3: 1, jukebox: 1 } }; Object.assign(b.layout, { stool5: 1, stool6: 1 }); b.layout.board.marks = marks; const { results: [r] } = runNights({ nights: 1, bar: b }); net += r.take - r.stock; stars += r.stars; } return { net: net / N, stars: stars / N }; };
  const listed = run({}), min = run(all(d => markRange(CONFIG, d)[0])), max = run(all(d => markRange(CONFIG, d)[1])), up = run(all(() => 1));
  assert.ok(min.net < listed.net * 0.95, 'giving it away pays: ' + [min.net, listed.net]); assert.ok(max.net < listed.net * 1.02, 'the dearest menu wins: ' + [max.net, listed.net]);
  assert.ok(Math.abs(up.net / listed.net - 1) < 0.12, 'a dollar on everything is a different game: ' + [up.net, listed.net]);
  assert.ok(max.stars < up.stars && up.stars < listed.stars && listed.stars < min.stars, 'stars: ' + [min.stars, listed.stars, up.stars, max.stars]);
});

test('AN OLDER PUB: its one setting a group becomes the same dollars on every drink, and nothing it does not know is kept as a price', () => {
  const b = upgradeBar({ ...newBar(CONFIG, 1), prices: { beer: 'dear', food: 'cheap', hats: 'dear', mixed: 'steep' } }, CONFIG), M = b.layout.board.marks;
  for (const d of SOLD) { const g = priceGroup(CONFIG, d), lv = g === 'beer' ? 1.25 : g === 'food' ? 0.8 : 1; assert.equal(D[d].price + (M[d] || 0), Math.round(D[d].price * lv), d); }
  assert.deepEqual(b.prices, {}); assert.deepEqual(upgradeBar(copy(b), CONFIG).layout.board, b.layout.board, 'loading it twice changed it');
  const none = newBar(CONFIG, 1); delete none.prices; delete none.layout.board; assert.deepEqual(upgradeBar(none, CONFIG).layout.board, { marks: {}, star: null, own: null });
  /* a broken one is mended, a drink from a newer page is kept as it is */
  const odd = newBar(CONFIG, 1); odd.layout.board = { marks: { lager: 40, amber: 'x', dark: 1.5, zz: 2 }, star: 7, own: { d: 'lager' } };
  assert.deepEqual(upgradeBar(odd, CONFIG).layout.board, { marks: { lager: 3, zz: 2 }, star: null, own: null });
  runNights({ nights: 1, bar: { ...odd, layout: { ...odd.layout, board: { marks: { zz: 2 }, star: 'zz', own: { d: 'zz', n: 'Odd' } } } }, check: true });
});

test('A NIGHT BEGUN ON RULES 2 FINISHES ON THEM: the same checksum, take and cash, on the page and on the server', async () => {
  for (const o of OLD) {
    const r = replay(copy(o.bar), copy(o.log), CONFIG); assert.ok(r); assert.equal(r.S.rules, 2);
    assert.equal(r.result.checksum, o.checksum, 'night ' + o.bar.night + ' came out different'); assert.equal(r.result.take, o.take);
    const { bar } = endNight(r.S, r.ctx, upgradeBar(copy(o.bar), CONFIG)); assert.equal(bar.cash, o.cash); assert.equal(bar.rules, CONFIG.rules);
    /* what it set for tomorrow is on the menu, drink by drink */
    for (const d of SOLD.filter(d => d !== 'whiskeycola')) assert.equal(D[d].price + (bar.layout.board.marks[d] || 0), Math.round(D[d].price * CONFIG.prices.levels[o.prices[priceGroup(CONFIG, d)] || 'fair'].price), d);
    /* picked up part way through by today's page, and finished */
    const kept = upgradeBar(copy(o.bar), CONFIG), m = resume(kept, copy(o.log.slice(0, o.mid.n)), o.mid.tick, CONFIG); assert.ok(m); assert.equal(midSum(m.S), o.mid.sum); assert.equal(m.S.rules, 2);
    const bot = makeBot(); while (m.S.phase !== 'after') { bot(m.S, m.ctx); step(m.S, m.ctx); }
    /* and the new menu can be used after hours that same night */
    assert.ok(did(m.S, m.ctx, 'star', 'lager')); assert.ok(did(m.S, m.ctx, 'mark', 'amber', m.S.layout.board.marks.amber === 1 ? 2 : 1)); while (!m.S.done) { bot(m.S, m.ctx); step(m.S, m.ctx); }
    const row = { bar: copy(o.bar), nights_filed: o.bar.night - 1, claimed: false }, db = { open: async () => copy(row), file: async (u, n) => { row.bar = copy(n.bar); return { filed: true }; } };
    const a = await handle({ method: 'POST', sub: 'night', query: {}, body: { no: o.bar.night, v: 48, checksum: m.S.result.checksum, log: m.S.log }, uid: 'u' }, db, CONFIG);
    assert.equal(a.status, 200); assert.ok(a.json.match, 'the server and the page disagreed'); assert.deepEqual(row.bar, copy(endNight(m.S, m.ctx, kept).bar));
  }
});

test('a night not begun yet starts on today\'s rules, whatever the pub was stored with', () => {
  const main = fs.readFileSync(new URL('../main.js', import.meta.url), 'utf8'); assert.match(main, /const now = \{ \.\.\.bar, rules: CONFIG\.rules \}/); assert.match(main, /S = startNight\(now, CONFIG\)/);
  const o = copy(OLD[0].bar), S = startNight({ ...o, rules: CONFIG.rules }, CONFIG); assert.equal(S.rules, CONFIG.rules); assert.equal(priceOf(S, CONFIG, 'lager'), Math.round(D.lager.price * CONFIG.prices.levels.dear.price));
});

test('the menu page: lent what it needs, a look for every kind of pub, a letter for every one it may write, and no rule of its own', () => {
  const src = fs.readFileSync(new URL('../menu.js', import.meta.url), 'utf8');
  for (const t in CONFIG.vibes.names) assert.match(src, new RegExp('\\n  ' + t + ':\\s+\\{ of: \'(chalk|card)\''), t + ' has no look');
  const letters = src.slice(src.indexOf('const LETTERS'), src.indexOf('const HAND')), has = (c) => new RegExp('[`|\\n]' + c.replace(/[$.*+?^()|[\]\\\/]/g, '\\$&') + '[\\d.]+ M').test(letters);
  for (const c of 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789$.,\'?!:-+()%&') assert.ok(has(c), 'the chalk hand cannot write ' + c);
  assert.ok(!/Math\.random/.test(src)); assert.ok(!/import .*(config|play)\.js/.test(src), 'it is lent the config, so the house name reaches it');
});
