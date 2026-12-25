#!/usr/bin/env node
/* Run The Course: is every choice real? The bot plays it out, and this counts.
 *
 *   node course/tools/balance.mjs wins   [--seeds 4] [--days 250]   won days by stage (--fee -2: a player settled on a fee), the goal against the day, the cash that piles up
 *   node course/tools/balance.mjs fees   [--seeds 6]                fee against build, cash a day, at four stages of the game
 *   node course/tools/balance.mjs bot    [--seeds 4]                fee against the bot's own course, a fortnight at each
 *   node course/tools/balance.mjs greens [--seeds 6]                what a Mower Shed level and a greenskeeper's step are worth
 *   node course/tools/balance.mjs signature [--seeds 4]            what each signature hole gives back, on three builds; what a closed hole costs; and (--days 1000) how long the bot takes to all eighteen
 *   node course/tools/balance.mjs tourney [--seeds 6] [--days 300]  each tournament's day against a usual one, its price taken off, at four ages of the bot's own course; and the cash of a bot that books whenever it can beside one that never does
 *   node course/tools/balance.mjs shop   [--seeds 8]                what the shop takes a day with a Trained, Skilled and Expert Shop Attendant, how soon each step pays back, and the whole day beside it
 *   --dir <folder>   measure another copy of the course (its config.js, sim.js and the rest), to set a before beside an after
 *
 * Not a test: it prints, and holds nothing. Everything it reads is the sim's own. */
import { pathToFileURL } from 'node:url';
import path from 'node:path';

const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; };
const dir = path.resolve(arg('dir', path.join(path.dirname(new URL(import.meta.url).pathname), '..')));
const at = f => import(pathToFileURL(path.join(dir, f)).href);
const { CONFIG } = await at('config.js'), { MAP } = await at('map.js'), sim = await at('sim.js'), { makeBot } = await at('bot.js');
/* --set economy.turf.wear=0.3 --set ... : try a number without writing it down */
process.argv.forEach((a, i) => { if (a !== '--set') return; for (const one of process.argv[i + 1].split(',')) { const [k, v] = one.split('='), at = k.split('.'), last = at.pop(); let o = CONFIG; for (const q of at) o = o[q]; if (o[last] === undefined && !process.argv.includes('--new')) throw new Error('no such number: ' + k); o[last] = +v; } });
const what = process.argv[2], clone = v => JSON.parse(JSON.stringify(v)), mean = a => a.reduce((x, y) => x + y, 0) / Math.max(1, a.length);

/* one day. `who`: 'bot' plays and spends; 'idle' is nobody at the controls (the crew alone); 'careless' is a player who looks up one second in `look` */
function day(c, who = 'bot', opt = {}) {
  const ctx = sim.makeCtx(c, CONFIG, MAP), S = sim.startShift(c, CONFIG, MAP), bot = makeBot(); 
  if (opt.pick !== undefined) S.priceNext = opt.pick;   // a player who has settled on a fee
  while (!S.done && !(opt.short && S.phase === 'after')) {
    if (opt.book && S.phase === 'after' && !S.booked) { S.booked = true; const at = MAP.places.clubhouse, card = sim.placeCard(S, ctx, 'clubhouse'); for (const k of ['champ', 'tourney']) { const it = card.items.find(i => i.kind === k); if (!it || !it.can) continue; const x = S.player.x, y = S.player.y; S.player.x = at.x; S.player.y = at.y; sim.command(S, 'buy', k, 'host'); sim.step(S, ctx); S.player.x = x; S.player.y = y; opt.book[k] = (opt.book[k] | 0) + 1; break; } }
    if (who === 'bot' || S.phase === 'after' || (who === 'careless' && Math.floor(S.tick / 10) % (opt.look || 6) === 0)) bot(S, ctx);
    sim.step(S, ctx);
  }
  const e = sim.endShift(S, ctx, c); return { S, r: e.result, c: e.course };
}

if (what === 'wins') {
  const seeds = +arg('seeds', 4), days = +arg('days', 250), bands = [[1, 5], [6, 15], [16, 30], [31, 60], [61, 100], [101, 150], [151, 200], [201, 250], [251, 300], [301, 400], [401, 600], [601, 1200]], who = arg('who', 'bot'), look = +arg('look', 6), pick = arg('fee') === undefined ? undefined : +arg('fee');
  const out = bands.map(() => ({ n: 0, w: 0, ratio: [], step: [] })), tiers = {}, bank = { 100: [], 150: [], 200: [], 250: [], 300: [], 350: [], 400: [], 500: [], 600: [], 800: [], 1000: [] }; let one = 0;
  for (let k = 1; k <= seeds; k++) {
    let c = sim.newCourse(CONFIG, MAP, k * 541), lost = 0, worst = 0, won = 0, best = 0, up = {};
    for (let d = 1; d <= days; d++) {
      const t = c.tier, x = day(c, who, { look, pick: d + 1 >= CONFIG.price.fromDay ? pick : undefined }); c = x.c; if (!up[c.tier]) up[c.tier] = d;
      if (d === 1 && x.r.goalMet) one++;
      const b = out[bands.findIndex(q => d >= q[0] && d <= q[1])], m = tiers[t] || (tiers[t] = { n: 0, w: 0 });
      b.n++; m.n++; b.ratio.push(x.r.cash / Math.max(1, x.r.goal)); b.step.push(x.S.price); if (x.r.goalMet) { b.w++; m.w++; lost = 0; won++; if (won > best) best = won; } else { won = 0; lost++; if (lost > worst) worst = lost; if (process.argv.includes('--show')) console.log('  lost d' + d, t, x.r.event || '-', '$' + x.r.cash, 'of $' + x.r.goal, 'fee', x.S.price); }
      if (bank[d]) bank[d].push(c.cash);
    }
    console.log('seed', k * 541, 'chapters', JSON.stringify(up), 'longest losing run', worst, 'longest winning run', best, 'stars', c.stars);
  }
  console.log('day 1 won', one + '/' + seeds);
  bands.forEach((q, i) => out[i].n && console.log(('days ' + q.join('-')).padEnd(14), (Math.round(out[i].w / out[i].n * 100) + '% won').padStart(9), ' takings / goal', mean(out[i].ratio).toFixed(2), ' low', Math.min(...out[i].ratio).toFixed(2), ' fee', mean(out[i].step).toFixed(2)));
  for (const t in tiers) console.log(t.padEnd(8), Math.round(tiers[t].w / tiers[t].n * 100) + '% of', tiers[t].n);
  for (const d in bank) if (bank[d].length) console.log('cash at day ' + d, bank[d].map(v => '$' + v.toLocaleString('en-US')).join('  '), ' mean $' + Math.round(mean(bank[d])).toLocaleString('en-US'));
}

/* THE STAGES: the course a player might have by then, the money spent four ways. `busy` buys carts, tee times, food and hands; `grand` buys
   the holes' steps, the clubhouse, the gardens, and (when there is one) the lounge and the big tees; `plain` buys a little of each; `all` has bought both. */
const P = ['putting_green', 'snack_shack', 'driving_range', 'cart_barn'], late = ['bev_cart', 'bar', 'short_game', 'irrigation', 'halfway', 'fleet', 'pavilion'];
const STAGE = {
  early: { day: 14, stars: 3.4, tier: 'muni', n: 6, built: ['cart_barn', 'putting_green', 'snack_shack'], top: 4, low: 1, hole: [1, 2], step: [1, 1], staff: ['clerk', 'starter', 'greenskeeper', 'attendant', 'cook'] },
  public: { day: 61, stars: 4.2, tier: 'public', n: 9, built: P.concat(['bev_cart', 'bar', 'short_game', 'irrigation']), top: 7, low: 3, hole: [1, 3], step: [2, 1], members: 0 },
  club: { day: 141, stars: 4.5, tier: 'club', n: 18, built: P.concat(late), top: 9, low: 4, hole: [2, 4], step: [3, 2], members: 100 },
  tour: { day: 221, stars: 4.7, tier: 'tour', n: 18, built: P.concat(late), top: 10, low: 7, hole: [2, 4], step: [3, 2], members: 180, lounge: 5 }
};
const CREW = ['clerk', 'starter', 'greenskeeper', 'attendant', 'cook', 'range_hand'];
function stage(o, build, k) {
  const c = sim.newCourse(CONFIG, MAP, k * 541); c.shiftsFiled = o.day - 1; c.stars = o.stars; c.tier = o.tier; c.reviews = Array.from({ length: 40 }, () => o.stars); c.members = o.members | 0; c.pg = 80;
  for (const h of c.holes) { if (h.ord <= o.n) { h.open = true; c.unlocks['hole_' + h.ord] = 'done'; } h.green = 80; }
  const all = build === 'all', busy = build === 'busy', grand = build === 'grand', mid = Math.round((o.top + o.low) / 2), lv = (b, g) => (all ? Math.max(b, g) : busy ? b : grand ? g : mid);
  for (const b of o.built) c.unlocks[b] = 'done';
  Object.assign(c.levels, { cart_barn: lv(o.top, o.low), parking: lv(o.top, o.low), shop: lv(o.top, o.low), clubhouse: lv(o.low, o.top), gardens: lv(o.low, o.top), shed: lv(o.top, o.top) });
  for (const id of ['irrigation', 'fleet', 'pavilion']) if (c.unlocks[id]) c.levels[id] = mid;
  for (let i = 1; i <= o.n; i++) c.levels['hole_' + i] = busy ? o.hole[0] : grand || all ? o.hole[1] : Math.round((o.hole[0] + o.hole[1]) / 2);
  if (o.tier === 'club' || o.tier === 'tour') { const g = grand || all ? (o.lounge || 3) : 1; c.levels.lounge = c.levels.first_tee = c.levels.caddies = g; if (g > 1) c.members += 12 * (g - 1); }
  for (const r of (o.staff || CREW.concat(['driver']))) c.staff[r] = grand ? o.step[1] : build === 'plain' ? Math.min(...o.step) : o.step[0];
  /* everybody trained, and nobody better than ordinary at anything (a course starts with three in training, and theirs would be a trainee's day), with somebody in the shop: it sells nothing without */
  c.crew = {}; c.staff.seller = c.staff.clerk;
  if (c.unlocks.halfway && CONFIG.economy.staff.grill) c.staff.grill = c.staff.cook;
  c.staff.greenskeeper = Math.max(...o.step); c.sits = { seen: [['poach', c.shiftsFiled]] };
  return c;
}
/* what a build cost: every level and every step of training, over what any course at that stage has */
function paidFor(c) { let n = 0; for (const id in c.levels) for (let l = 1; l < c.levels[id]; l++) n += sim.upgradeCost(CONFIG, id, l); for (const r in c.staff) if (r !== 'greenskeeper') for (let l = 1; l < c.staff[r]; l++) n += sim.trainCost(CONFIG, r, l); return n; }
/* `n` days in a row at a fee, spending nothing, the reviews its own: the mean of the later ones */
function stay(o, build, fee, seeds, edit, n = 14, from = 4) {
  const T = { cash: 0, rev: 0, stars: 0, rounds: 0, green: 0, won: 0, full: 0, quiet: 0, dues: 0, gear: 0, golfers: 0 }; let m = 0;
  for (let k = 1; k <= seeds; k++) {
    let c = stage(o, build, k); if (edit) edit(c); c.price = fee; const L = clone(c.levels), F = clone(c.staff), X = c.tourney;
    for (let d = 0; d < n; d++) {
      c.levels = clone(L); c.staff = clone(F); c.sits = { seen: [['poach', c.shiftsFiled]] };
      const x = day(c, 'idle', { short: true }); c = x.c; if (d < from) continue;
      m++; T.cash += x.r.cash + x.r.dues; T.dues += x.r.dues; T.rounds += x.r.rounds; T.stars += c.stars; T.rev += mean(x.S.notes.map(v => v.stars)); T.green += (x.r.greens.open + x.r.greens.close) / 2; T.won += x.r.goalMet ? 1 : 0; T.full += x.r.full; T.quiet += x.S.quiet; T.gear += x.S.tally.gear; T.golfers += x.S.tally.golfers;
    }
  }
  for (const k in T) T[k] /= m; return T;
}
if (what === 'fees') {
  const seeds = +arg('seeds', 6), std = CONFIG.price.std, only = arg('stage', '');
  for (const s in STAGE) { if (only && only !== s) continue; console.log('\n' + s + '  ' + CONFIG.price.steps.map(p => p.name.padStart(16)).join(''));
    for (const b of ['busy', 'plain', 'grand', 'all']) { const row = CONFIG.price.steps.map((_, i) => stay(STAGE[s], b, i - std, seeds)), top = Math.max(...row.map(r => r.cash));
      console.log(b.padEnd(6), row.map(r => ((r.cash === top ? '*' : '') + '$' + Math.round(r.cash) + ' ' + Math.round(r.cash / top * 100) + '%').padStart(16)).join(''), '  cost $' + paidFor(stage(STAGE[s], b, 1)).toLocaleString('en-US'));
      if (process.argv.includes('--more')) console.log('      ', row.map(r => (r.rounds.toFixed(0) + 'r ' + r.stars.toFixed(1) + '* g' + r.green.toFixed(0) + ' f' + r.full.toFixed(0)).padStart(16)).join('')); } }
}
/* the bot's own course, which buys a little of everything: a fortnight at each fee from four days of its life, still spending */
if (what === 'bot') {
  const std = CONFIG.price.std, days = [12, 40, 90, 200], T = days.map(() => CONFIG.price.steps.map(() => 0)), seeds = +arg('seeds', 4);
  for (let k = 1; k <= seeds; k++) { let c = sim.newCourse(CONFIG, MAP, k * 541); for (let d = 1; d <= 200; d++) { const at = days.indexOf(d);
    if (at >= 0) CONFIG.price.steps.forEach((_, i) => { let q = clone(c); q.price = i - std; for (let j = 0; j < 14; j++) { const x = day(q, 'bot', { pick: i - std }); q = x.c; T[at][i] += x.r.cash / 14 / seeds; } });
    c = day(c).c; } }
  console.log('from   ' + CONFIG.price.steps.map(p => p.name.padStart(16)).join('')); T.forEach((r, i) => { const top = Math.max(...r); console.log(('day ' + days[i]).padEnd(7) + r.map(v => ((v === top ? '*' : '') + '$' + Math.round(v) + ' ' + Math.round(v / top * 100) + '%').padStart(16)).join('')); });
}
if (what === 'greens') {
  const seeds = +arg('seeds', 6);
  for (const s in STAGE) for (const [b, fee] of [['busy', +arg('busy', -1)], ['grand', +arg('grand', 2)]]) { const o = STAGE[s];
    const go = e => stay(o, b, fee, seeds, e, 20, 8), lv = l => c => { c.levels.shed = l; }, st = n => c => { c.staff.greenskeeper = n; }, say = (n, x, y, cost) => { const g = y.cash - x.cash; console.log('  ' + n.padEnd(26), ('$' + Math.round(x.cash) + ' to $' + Math.round(y.cash)).padEnd(18), ((g >= 0 ? '+' : '') + (g / x.cash * 100).toFixed(1) + '%').padStart(7), ' stars ' + x.rev.toFixed(2) + ' to ' + y.rev.toFixed(2), ' greens ' + Math.round(x.green) + ' to ' + Math.round(y.green), cost ? '  costs $' + cost + (g > 0 ? ', back in ' + (cost / g).toFixed(1) + ' days' : ', never back') : ''); };
    console.log(s + ' ' + b); const sum = (id, a, z) => { let n = 0; for (let l = a; l < z; l++) n += sim.upgradeCost(CONFIG, id, l); return n; };
    const top = Math.max(2, o.top), mid = Math.max(1, Math.round(top / 2)), A = go(lv(1)), M = go(lv(mid)), Z = go(lv(top)); say('shed 1 to ' + mid, A, M, sum('shed', 1, mid)); say('shed ' + mid + ' to ' + top, M, Z, sum('shed', mid, top));
    const g = [1, 2, 3].map(n => go(st(n))); say('greenskeeper 1 to 2', g[0], g[1], sim.trainCost(CONFIG, 'greenskeeper', 1)); say('greenskeeper 2 to 3', g[1], g[2], sim.trainCost(CONFIG, 'greenskeeper', 2)); say('nobody, against step 1', go(c => { delete c.staff.greenskeeper; }), g[0], 0);
    if (b === 'busy') { const barn = l => c => { c.levels.cart_barn = l; }, x = go(barn(1)), y = go(barn(mid)), z = go(barn(top)); say('cart barn 1 to ' + mid, x, y, sum('cart_barn', 1, mid)); say('cart barn ' + mid + ' to ' + top, y, z, sum('cart_barn', mid, top)); }
  }
}
/* THE SHOP ATTENDANT: the same days with each step of training, a little of everything built, at the usual fee. Payback is on the shop's own takings */
if (what === 'shop') {
  const seeds = +arg('seeds', 8), usd = v => '$' + v.toFixed(v < 100 ? 1 : 0);
  console.log('sells ' + CONFIG.economy.shop.sells.join(' ') + '\nstage           golfers  Trained  Skilled   Expert   Skilled back  Expert back   the whole day, by step');
  for (const s in STAGE) { const r = [1, 2, 3].map(n => stay(STAGE[s], 'plain', 0, seeds, c => { c.staff.seller = n; })), g = r.map(q => q.gear), back = n => sim.trainCost(CONFIG, 'seller', n) / (g[n] - g[n - 1]);
    console.log((s + ' day ' + STAGE[s].day).padEnd(15), r[0].golfers.toFixed(0).padStart(7), ...g.map(v => usd(v).padStart(8)), (back(1).toFixed(0) + ' days').padStart(14), (back(2).toFixed(0) + ' days').padStart(12), '  ', r.map(q => usd(q.cash)).join('  ')); }
}
/* SIGNATURE HOLES (config economy.signature): the next one's price against what it adds a day, at the fee that build does best at */
if (what === 'signature') {
  const seeds = +arg('seeds', 4), days = +arg('days', 1000), G = CONFIG.economy.signature, o = STAGE.tour, own = n => c => { c.sig = { own: Array.from({ length: n }, (_, i) => 18 - i), ord: 0, left: 0 }; for (let i = 1; i <= 18; i++) c.levels['hole_' + i] = 4; };
  for (const [b, fee] of [['busy', -1], ['plain', 0], ['grand', 2]]) {
    const at = [0, 1, 4, 5, 9, 10, 17, 18], r = at.map(n => stay(o, b, fee, seeds, own(n))), shut = stay(o, b, fee, seeds, c => { own(0)(c); c.sig = { own: [], ord: 7, left: G.days }; }, 3, 0), whole = stay(o, b, fee, seeds, own(0), 3, 0);
    console.log((b === 'plain' ? 'mixed' : b) + ' (' + CONFIG.price.steps[fee + CONFIG.price.std].name + ' fee)  a closed day $' + Math.round(shut.cash) + ' against $' + Math.round(whole.cash) + ' (' + Math.round((shut.cash / whole.cash - 1) * 100) + '%)');
    for (let i = 0; i < at.length; i += 2) { const n = at[i], add = r[i + 1].cash - r[i].cash, cost = sim.sigCost(CONFIG, n); console.log('  number ' + String(n + 1).padEnd(3) + ' costs $' + cost.toLocaleString('en-US').padEnd(10) + ' day $' + Math.round(r[i].cash) + ' to $' + Math.round(r[i + 1].cash) + ' (+$' + Math.round(add) + ')  back in ' + Math.round(cost / add) + ' days'); }
  }
  for (let k = 1; k <= Math.min(3, seeds); k++) { let c = sim.newCourse(CONFIG, MAP, k * 541), n = 0; const when = []; for (let d = 1; d <= days && n < 18; d++) { c = day(c).c; if (c.sig.own.length > n) { n = c.sig.own.length; when.push(d); } } console.log('seed ' + k * 541 + ': opened on days ' + when.join(' ')); }
}
/* TOURNAMENTS (config tourney, championship): what one day brings to the purse, gate and bonus and all, less what it cost to book, in usual days */
if (what === 'tourney') {
  const seeds = +arg('seeds', 6), last = +arg('days', 300), ages = arg('ages', '60,120,200,300').split(',').map(Number), T = {}, bank = { never: [], always: [] }, made = { tourney: 0, champ: 0 }, usd = v => '$' + Math.round(v).toLocaleString('en-US');
  const purse = r => r.cash + r.bonus + (r.gate || 0) + (r.tourney && r.tourney.champ ? r.tourney.champ.bonus : 0), needs = CONFIG.championship.needs;
  for (let k = 1; k <= seeds; k++) {
    let c = sim.newCourse(CONFIG, MAP, k * 541), b = clone(c); const been = [];
    for (let d = 1; d <= last; d++) {
      const w = day(c); c = w.c; been.push(purse(w.r)); const o = { champ: 0, tourney: 0 }; b = day(b, 'bot', { book: o }).c; made.tourney += o.tourney; made.champ += o.champ;
      if (!ages.includes(d)) continue;
      const row = T[d] || (T[d] = { usual: [], classic: [], champ: [], goal: { classic: [], champ: [] }, won: { classic: 0, champ: 0, plain: [] } }); let q = clone(c); const days = been.slice(-4);   // the four days before it and the four after
      for (let j = 0; j < 4; j++) { const x = day(q, 'bot'); days.push(purse(x.r)); row.won.plain.push(x.r.goalMet ? 1 : 0); q = x.c; }
      const usual = mean(days); row.usual.push(usual);
      for (const id of ['classic', 'champ']) for (let j = 0; j < 4; j++) {
        /* booked from the card the evening before, at the price it asks: the price is read, the day is played */
        const e = clone(c); e.seed += j * 7919; e.sig = Object.assign({}, e.sig, { ord: 0, left: 0 }); e.cash = 1e8; e.tourney = { next: 0, n: 0, last: 0, big: 0, bn: 0, bl: 0 }; if (id === 'champ') { e.tier = 'tour'; for (const h of e.holes) if (!h.open) { h.open = true; h.green = 90; e.unlocks['hole_' + h.ord] = 'done'; } for (const p of needs) e.unlocks[p] = 'done'; if (c.tier !== 'tour') continue; }
        const S = sim.startShift(e, CONFIG, MAP), it = sim.placeCard(S, sim.makeCtx(e, CONFIG, MAP), 'clubhouse').items.find(i => i.kind === (id === 'champ' ? 'champ' : 'tourney')); if (!it) continue;
        e.tourney.next = e.shiftsFiled + 1; if (id === 'champ') e.tourney.big = e.tourney.next;
        const x = day(e, 'bot', { short: true }); row[id].push([purse(x.r), it.cost, usual]); row.goal[id].push(x.r.cash / x.r.goal); row.won[id] += x.r.goalMet ? 1 : 0;
      }
    }
    bank.never.push(c); bank.always.push(b);
  }
  for (const d in T) { const r = T[d], u = mean(r.usual), say = l => (l.length ? usd(mean(l.map(v => v[0] - v[1]))) + ' net = ' + mean(l.map(v => (v[0] - v[1]) / v[2])).toFixed(2) + ' usual days (took ' + usd(mean(l.map(v => v[0]))) + ', cost ' + usd(mean(l.map(v => v[1]))) + ')' : 'none could');
    console.log('day ' + d + '  usual ' + usd(u) + ' (won ' + Math.round(mean(r.won.plain) * 100) + '%)\n    classic ' + say(r.classic) + '  won ' + Math.round(r.won.classic / Math.max(1, r.classic.length) * 100) + '%, day / goal ' + mean(r.goal.classic).toFixed(2) + '\n    champ   ' + say(r.champ) + '  won ' + Math.round(r.won.champ / Math.max(1, r.champ.length) * 100) + '%, day / goal ' + mean(r.goal.champ).toFixed(2)); }
  for (const k in bank) console.log(k.padEnd(7) + ' earned by day ' + last + ': cash ' + bank[k].map(c => usd(c.cash)).join(' ') + ', mean ' + usd(mean(bank[k].map(c => c.cash))) + '; usual day ' + usd(mean(bank[k].map(c => c.take))) + '; signature holes ' + mean(bank[k].map(c => c.sig.own.length)).toFixed(1));
  console.log('booked in all: ' + made.tourney + ' tournaments, ' + made.champ + ' championships, over ' + seeds + ' courses');
}
