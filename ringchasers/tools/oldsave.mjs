/* SAVES FROM BEFORE REAL DOLLARS: node tools/oldsave.mjs [url]
   old-saves.json.gz holds clubs that were played on the game as it was the day before: by touch and by the bots, several years, the first draft, mid season, a watched night, the summer, in debt, over the cap, with arena pieces.
   Each one is opened. All its money has to move, by the right amount and once, and nothing else in it may move. Then it is opened again, sent there and back as text, and played on.
   With a url it is put on a phone, opened, closed and opened again by touch, and handed over the way an account does it */
import fs from 'fs'; import zlib from 'zlib'; import { createRequire } from 'module'; import { fileURLToPath } from 'url';
const need = createRequire(import.meta.url), here = fileURLToPath(new URL('.', import.meta.url)), OLD = JSON.parse(zlib.gunzipSync(fs.readFileSync(here + 'old-saves.json.gz'))), { X, season } = need('./bot.js'), A = ARENA, P = PAY;
let n = 0; const bad = [], ok = (what, v, more) => { n++; if (!v) bad.push(`${what}${more === undefined ? '' : ': ' + more}`); }, copy = o => JSON.parse(JSON.stringify(o)), near = (a, b, d) => Math.abs(a - b) <= d, sum = l => l.reduce((a, b) => a + b, 0), text = o => JSON.stringify(o);
/* what the old game said a dollar was, written down here again and not asked of pay.js. cap: the old cap. unit: how dear things had become */
const was = S => { const unit = 1 + .045 * (S.n - 1); return { unit, cap: Math.round(2600 * unit * ([.68, .85, .95][S.n - 1] || 1) / 10) * 10 }; };
/* every place in a save that holds money. Anything else that is not the same with and without the change is a mistake */
const MONEY = [/^cash$/, /^debt$/, /^tickets$/, /^paidBack$/, /^usd$/, /^roster\.\d+\.pay$/, /^rookie\.pay$/, /^offers\.\d+\.ask\.\d$/, /^staff\.\w+\.pay$/, /^hist\.\d+\.(gate|food|tv|wages|topup|bill\.\w+)$/, /^led\.(at0|sum\.\w+|t\.\d+|c\.\d+|log\.\d+\.v)$/, /^perk\.build$/, /^day\.P\.men\.\d+\.pay$/, /^(promise|vow\.(list\.\d+|long|said))\.((pay|got)\.v|\$|cost\.hold|d\.[vc]|t|how)$/, /^vow\.(rec\.\d+\.v|hold|next\.build)$/, /^vox\.(log\.\d+|now\.e|due\.\d+)\.(text|d\.\w+)$/];
const flat = (o, p = '', M = {}) => { if (o && typeof o === 'object') for (const k in o) flat(o[k], p ? p + '.' + k : k, M); else M[p] = o; return M; };
for (const [name, raw] of Object.entries(OLD)) {
  const t = text(raw), S = copy(raw), w = was(raw), say = (what, v, more) => ok(`${name}: ${what}`, v, more); X.load(S); const cap = P.capOf(S.year), k = cap / 2150 / w.unit, cash = (what, a, b) => say(what, near(a, b * k, Math.max(2, Math.abs(b * k) * .006)), `${b} is ${a}, not ${Math.round(b * k)}`);
  say('it was a save from before', !raw.usd && raw.v === 7 && S.usd === 1 && S.v === X.SAVE && X.SAVE === 8); { const V = X.convert(copy(raw)); say('the title page and the account carry it over', !!V && V.v === X.SAVE && V.usd === 1); X.load(V); say('the same club that way', text(V) === text(S)); }
  /* the bank */
  cash('cash', S.cash, raw.cash); cash('debt', S.debt || 0, raw.debt || 0); cash('season tickets', S.tickets || 0, raw.tickets || 0);
  /* the men: the same ones, for as long, for the same share of the cap */
  say('nobody lost', S.roster.map(m => [m.i, m.yrs].join()).join() === raw.roster.map(m => [m.i, m.yrs].join()).join()); raw.roster.forEach((m, i) => { const a = S.roster[i].pay / cap, b = m.pay / w.cap; say('his share of the cap', near(a, b, .0008 + b * .012) && a <= b + 1e-9, `${m.n} ${b} is ${a}`); });
  const pay0 = sum(raw.roster.filter(m => !m.out).map(m => m.pay)), pay1 = X.payroll(S); say('over the cap or under it, as before', pay0 > w.cap ? pay1 > cap * .985 : pay1 <= cap, `${pay0} of ${w.cap} is ${pay1} of ${cap}`); (raw.offers || []).forEach((m, i) => { if (m.ask && S.offers[i]) say('what a free agent asks', near(S.offers[i].ask[0] / cap, m.ask[0] / w.cap, .0008 + m.ask[0] / w.cap * .012), m.n); }); for (const j in raw.staff) if (raw.staff[j]) cash('the pay of the ' + j, S.staff[j].pay, raw.staff[j].pay);
  /* what there is to buy. Prices did not go up with the years then, so a price today is the old one at how dear things are */
  for (const q of A.KEYS) { const l = A.lv(raw, q); say('the arena has its pieces', A.lv(S, q) === l, q); if (l < A.most(q)) say('the next piece costs its part of a cap', near(A.next(S, q) / cap, A.P[q].cost[l] / 2150, A.P[q].cost[l] / 2150 * .006 + .5 / cap), `${q} ${A.next(S, q)}`); }
  /* the money page: every line moved, and they still add up to the bank */
  if (raw.led) { const a = S.led, b = raw.led; say('the same lines on the money page', Object.keys(a.sum).join() === Object.keys(b.sum).join() && a.log.length === b.log.length); for (const q in b.sum) cash('a line on the money page, ' + q, a.sum[q], b.sum[q]); (b.c || []).forEach((v, i) => cash('the bank after a stretch', a.c[i], v)); say('the lines add up to the bank', a.at0 + sum(Object.values(a.sum)) === S.cash, `${a.at0} and ${sum(Object.values(a.sum))} is not ${S.cash}`); cash('the bank on day one', a.at0, S.cash === 0 ? 0 : b.at0 || 0); }
  (raw.hist || []).forEach((h, i) => { for (const q of ['gate', 'food', 'tv', 'wages', 'topup']) if (h[q]) cash('a stretch that was played, ' + q, S.hist[i][q], h[q]); });
  /* nothing else moved: the same save opened with the change left out is the same but for money */
  const Q = copy(raw); Q.usd = 1; Q.v = S.v; X.load(Q); const a = flat(copy(S)), b = flat(copy(Q)); for (const p of new Set([...Object.keys(a), ...Object.keys(b)])) if (a[p] !== b[p]) say('only money moves', MONEY.some(r => r.test(p)), `${p} ${b[p]} is ${a[p]}`);
  for (const p in a) if (typeof a[p] === 'number') say('a number', Number.isFinite(a[p]), p);
  /* once, and never again */
  const one = text(S); X.load(S); say('opened twice', text(S) === one); const C = JSON.parse(text(S)); X.load(C); say('sent to an account and back', text(C) === one); const D = JSON.parse(t); X.load(D); say('the backup from before turns into the same club', text(D) === one); const E = copy(S); E.roster = E.roster.slice(); X.load(E); X.load(E); say('and a fourth time', E.cash === S.cash && X.payroll(E) === X.payroll(S));
  if (S.phase === 'plan') { const r = X.rng('on' + name); if (!S.promise) S.promise = X.promises(S)[0]; try { while (S.hist.length < 4) { const Z = X.practice(S, Object.keys(S.lib).slice(0, 3)), N = X.nights(S, Z), G = X.bigNight(S, Z, N); while (!G.over) G.next(); X.closeStretch(S, Z, X.verdict(S, Z, N, G)); if (S.hist.length < 4) X.nextStretch(S); } say('it plays on', S.cash > 0 && S.led.at0 + sum(Object.values(S.led.sum)) === S.cash, S.cash); } catch (e) { say('it plays on', false, e.message); } }
}
{ const S = X.newRun('new', 0, 1984), c = S.cash; ok('a new club is in real dollars from the start', S.usd === 1); X.load(S); ok('and is left alone', S.cash === c); }
console.log(`${Object.keys(OLD).length} saves from before, ${n} claims. ${bad.length ? bad.length + ' wrong' : 'All of it true'}`); for (const t of [...new Set(bad)].slice(0, 30)) console.log('  ' + t);
const URL_ = process.argv[2]; let wrong = 0;
if (URL_) {
  const { chromium } = need('playwright'), b = await chromium.launch(), slow = +process.env.SLOW || 1;
  for (const [name, raw] of Object.entries(OLD)) {
    const c = await b.newContext({ viewport: { width: 390, height: 844 } }), p = await c.newPage(), errs = []; p.on('pageerror', e => errs.push(String(e.stack).slice(0, 300))); const half = raw.phase === 'expand', key = half ? 'rtr_new' : 'rtr_run', open = async () => { await p.goto(URL_ + '?voices=off'); await p.locator('.page:last-child [data-cont]').click({ timeout: 15000 * slow }); await p.waitForFunction(() => window.UI && UI.S && UI.S.roster, null, { timeout: 15000 * slow }); await p.waitForTimeout(900); return p.evaluate(() => { UI.save(); return { cash: UI.S.cash, pay: SIM.payroll(UI.S), cap: SIM.lineOf(UI.S), usd: UI.S.usd, at: UI.S.phase, said: document.querySelector('#bank') ? document.querySelector('#bank').textContent.trim() : '' }; }); };
    try {
      await p.goto(URL_ + '?voices=off'); await p.evaluate(([k, t]) => { localStorage.clear(); localStorage.setItem(k, t); }, [key, text(raw)]); const S = copy(raw); X.load(S); const one = await open(), kept = await p.evaluate(k => localStorage.getItem(k), key), two = await open(), three = await open(), same = q => q.cash === one.cash && q.pay === one.pay && q.cap === one.cap && q.usd === 1;
      const fail = !same(one) || one.cash !== S.cash || one.pay !== X.payroll(S) ? 'the first time' : !same(two) || !same(three) ? 'the second time' : !kept || !JSON.parse(kept).usd ? 'what is kept' : errs.length ? errs[0] : '';
      /* from an account: the text it holds, on another phone. The old one, and the one that was turned already */
      let far = ''; if (!half && !fail) for (const [w, t] of [['old', text(raw)], ['new', kept]]) { await p.goto(URL_ + '?voices=off'); await p.evaluate(t => { localStorage.clear(); if (KEEP.take) KEEP.take(JSON.parse(t)); else localStorage.setItem('rtr_run', t); }, t); const q = await open(); if (!same(q)) far = `from an account, the ${w} one: ${text(q)}, not ${text(one)}`; }
      /* a page still open on the old game clears a save it cannot read. The one before it comes back */
      if (!half && !fail && !far) { await p.evaluate(() => ['rtr_run', 'rtr_run_b', 'rtr_new'].forEach(k => localStorage.removeItem(k))); const q = await open(); if (q.usd !== 1 || q.cap !== one.cap || !(q.cash > 0)) far = 'after an old page cleared it: ' + text(q); }
      if (fail || far) { wrong++; console.log(`  ${name}: ${fail || far} ${fail ? text([one, two, S.cash]) : ''}`); }
    } catch (e) { wrong++; console.log(`  ${name}: ${e.message.slice(0, 300)} ${errs[0] || ''}`); } await c.close();
  }
  await b.close(); console.log(wrong ? `${wrong} do not open as they should` : 'on a phone: each one opened three times and from an account, and it was turned once');
}
process.exit(bad.length || wrong ? 1 : 0);
