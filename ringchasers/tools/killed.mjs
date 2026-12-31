/* DOES CLOSING THE GAME EVER COST ANYTHING? node tools/killed.mjs <url> [WxH] [list]
   It plays a season and stops the page at every kind of step, in two ways: loaded again (the page gets a last word), and killed (nothing is saved after the moment, as when a phone ends the app). Then it comes back
   and holds the run, the place and what was seen beside what was there. It fails when
     anything of the run is not what it was, or he does not stand where he stood
     a result that was seen comes out another way, or can be rolled again
     a broken save is not made good by the one before it, or a phone that keeps nothing stops the game or says nothing
     the draft runs by itself, or says nothing when you have no pick
   Three parts, side by side */
import { createRequire } from 'module'; const { chromium } = createRequire(import.meta.url)('playwright');
const [,, url, wh = '390x844', list] = process.argv, [w, h] = wh.split('x').map(Number), t0 = Date.now(), bad = []; let steps = 0; const SLOW = +process.env.SLOW || 1;
/* what a run is, but for what people remember saying (it is said again) and the names of places */
const RUN = `(()=>{const o=JSON.parse(JSON.stringify(UI.S)),was=o.here&&o.here.log;for(const k of ['vox','hud','here'])delete o[k];if(o.day){delete o.day.hud;delete o.day.seen}const sort=v=>Array.isArray(v)?v.map(sort):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,sort(v[k])])):v;return JSON.stringify(sort(o))})()`;
const LAST = '.page:last-child ', PLACE = `([...document.querySelectorAll('.page')].pop()||{className:''}).className.split(/\\s+/).filter(c=>c&&!/^(page|push|under|fade)$/.test(c)).join(' ')`;
const b = await chromium.launch();
async function phone(part) {
  const c = await b.newContext({ viewport: { width: w, height: h } }), p = await c.newPage(), errs = [], q = { p, S: (f, a) => p.evaluate(f, a), ms: n => p.waitForTimeout(n * SLOW), tap: s => p.locator(LAST + s).first().click({ timeout: 20000 * SLOW }), has: s => p.waitForSelector(LAST + s, { timeout: 20000 * SLOW }), sh: s => p.locator('#sheet ' + s).first().click({ timeout: 20000 * SLOW }) };
  let name = ''; const ok = q.ok = (t, v, x) => { if (!v) bad.push(`${part}, ${name}: ${t}${x == null ? '' : ` (${String(x).slice(0, 300)})`}`); }; q.name = n => { name = n; if (list) console.log(((Date.now() - t0) / 1000).toFixed(1), part, n); };
  p.on('pageerror', e => ok('an error', 0, e.stack)); p.on('console', m => /error|warning/.test(m.type()) && !q.quiet && ok('an error', 0, m.text()));
  /* stop here. how: 'kill' lets nothing be saved any more. Then in by the front door */
  q.stop = async how => { if (how === 'kill') await q.S(() => { Storage.prototype.setItem = () => {}; Storage.prototype.removeItem = () => {}; }); await p.reload(); await p.waitForSelector('[data-cont]', { timeout: 20000 * SLOW }); await q.ms(120); };
  q.back = async () => { await q.tap('[data-cont]'); await q.ms(260); };
  /* see: anything of the page that has to be there again */
  q.step = async (n, how, see, o = {}) => {
    q.name(`${n} (${how})`); steps++; const run = await q.S(RUN), at = await q.S(PLACE), was = see && await q.S(see); await q.stop(how); await q.back(); let run2 = await q.S(RUN); const at2 = await q.S(PLACE); for (let i = 0; o.later && run2 !== run && i < 60; i++) { await q.ms(100); run2 = await q.S(RUN); } if (run !== run2 && !o.on) { let i = 0; while (run[i] === run2[i]) i++; ok('the run is not the same', 0, `${run.slice(Math.max(0, i - 40), i + 60)} >> ${run2.slice(Math.max(0, i - 40), i + 60)}`); } ok('not the same place', o.at ? o.at.test(at2) : at === at2, `${at} >> ${at2}`);
    if (see) { const now = await q.S(see); ok('what was seen is not there', o.same ? o.same(was, now) : JSON.stringify(was) === JSON.stringify(now), JSON.stringify([was, now])); } return at === at2; };
  q.setup = f => q.S(f); q.shut = () => c.close(); return q;
}
/* a run ready for its first practice, with everything known */
const READY = `(()=>{UI.S=SIM.autoDraft(SIM.newRun('killed',0,1984));const S=UI.S;S.phase='plan';S.promise=SIM.promises(S)[0];S.cash=5000;UI.top();UI.goTab('club')})()`;

/* ---------- PART ONE: the first draft, the office, practice, the games, the night, the papers ---------- */
async function one() {
  const q = await phone('season'), { p, S, tap, ms, ok, has, sh, step } = q;
  await p.goto(url + '?seed=killed&voices=off'); await has('[data-go]'); await ms(200); await tap('[data-go]'); await ms(250); await tap('[data-go]'); await has('.xc'); await ms(200);
  for (let k = 0; k < 2; k++) { await tap(`[data-i="${k}"]`); await tap('[data-take]'); await ms(950); } const names = `[...document.querySelectorAll('.page:last-child .xc .nam')].map(e=>e.textContent).join()`;
  if (!await S(() => !!localStorage.rtr_new)) { q.name('first draft'); steps++; ok('the men picked are not saved anywhere', 0); } else await step('first draft', 'kill', names);
  await S(READY); await ms(250);
  await S(() => UI.phone('none')); await ms(150); { const n = await S(() => { const S = UI.S; for (const m of S.roster) { const o = SIM.shop(S, m.i)[0]; if (o) { UI.block(m, () => UI.goTab('office')); return m.i; } } }); ok('nobody to trade', n); await sh('[data-ok]'); await ms(560); await sh('[data-sure]'); await ms(350); ok('no trade was made', await S(() => UI.S.moves) === 1); } await step('a trade', 'kill');
  await S(() => { const S = UI.S; const o = S.offers.find(o => SIM.canSign(S, o, 1)); SIM.sign(S, o, 1); UI.save(); UI.goTab('office'); }); await step('a signing', 'kill');
  await S(() => { UI.goTab('roster', 'none'); const S = UI.S, [m, k] = SIM.bench(S).flatMap(m => [0, 1, 2, 3, 4].map(k => [m, k])).find(([m, k]) => !SIM.mayMove(S, m.i, k)); UI.start(m.i, k); UI.goTab('roster', 'none'); }); await step('a new starter', 'kill', `UI.S.five.join()`);
  await S(() => UI.goTab('gym', 'none')); await ms(100); await tap('[data-up]'); await ms(560); await sh('[data-sure]'); await ms(300); ok('nothing was bought', await S(() => UI.S.gym) === 1); await S(() => UI.goTab('gym', 'none')); await step('a bigger gym', 'kill');
  await S(() => { UI.staffPage('none'); }); await ms(100); { const n = await S(() => { const c = SIM.hirable(UI.S, 'trainer')[0]; SIM.hire(UI.S, 'trainer', c); UI.goTab('office', 'none'); return UI.S.staff.trainer.n; }); ok('nobody hired', n); } await step('a hire', 'reload');
  await S(() => { BOARD.schedule('none'); for (const d of Object.keys(UI.S.lib).slice(0, 3)) UI.sched.put(d); }); const drills = `[...document.querySelectorAll('.page:last-child #sl [data-s]')].map(e=>e.getAttribute('aria-label')).join()`; await step('drills picked', 'kill', drills);
  const pr = `[document.querySelector('.page:last-child #k1').textContent,document.querySelectorAll('.page:last-child .pips2 i').length]`, sums = `JSON.stringify(UI.P&&[UI.P.sys,UI.P.steps])`;
  await tap('[data-go]'); await has('.st canvas'); await ms(300); await step('the first huddle', 'kill', sums);
  for (let i = 0; i < 400 && !/Drill 2/.test(await S(`(document.querySelector('.page:last-child #k1')||{}).textContent||''`)); i++) { await S(() => { UI.base = 12; const e = document.querySelector('.page:last-child .st'); if (e) e.click(); }); await ms(25); } await S(() => { UI.base = 1; }); await step('the second drill', 'reload', sums);
  await tap('[data-fin]'); await has('[data-next]'); await ms(150); await step('what practice did', 'kill', `document.querySelector('.page:last-child h1').textContent`);
  await tap('[data-next]'); await ms(250); await step('before the games', 'kill');
  await tap('[data-go]'); await ms(1900); const games = `[...document.querySelectorAll('.page:last-child .dy.on')].map(e=>e.textContent)`, more = (a, z) => a.length > 0 && z.length >= a.length && a.every((t, i) => t === z[i]); await step('in the middle of the games', 'kill', games, { same: more });
  { const [t, on] = await S(() => [document.querySelector('#rec').textContent, document.querySelectorAll('.page:last-child .dy.on.w').length + '-' + document.querySelectorAll('.page:last-child .dy.on.l').length]); ok('the bar on top does not count the games shown', t === on, `${t}, shown ${on}`); }
  await tap('[data-go]'); await p.waitForFunction(() => UI.S.phase === 'big', null, { timeout: 30000 * SLOW }); await ms(100); await step('the games are over', 'reload', games);
  { const l = await S(() => { const t = document.querySelector('#rec').textContent, n = UI.N.list.filter(g => g.w).length, m = UI.N.list.length - n; return [t, `${n}-${m}`]; }); ok('the bar on top is not the record', l[0] === l[1], l.join(' and ')); }
  await tap('[data-go]').catch(() => {}); await ms(300); await S(() => { if (!document.querySelector('.page:last-child.eve')) BOARD.bigEve(l => FLOW.bigNight(l)); }); await ms(150); await step('the night before', 'kill');
  await tap('[data-go]'); await has('#booth'); await S(() => { UI.sp = 3; UI.base = 5; }); const seen = `[UI.B.beats.length,UI.B.s.join('-')]`;
  for (let i = 0; i < 400 && await S(() => UI.B.beats.length) < 6; i++) { await S(() => { const e = document.querySelector('.page:last-child [data-w="1"]'); if (e) e.click(); }); await ms(30); } await S(() => { UI.base = 1; });
  const mid = await S(() => ({ ls: { ...localStorage }, beats: JSON.stringify(UI.B.beats.map(b => [b.k, b.set, b.shot, b.made, b.s])) })); await step('in the middle of the big night', 'kill', seen, { same: (a, z) => z[0] >= a[0] - 1 });
  ok('other plays than before', await S(b => { const a = JSON.parse(b), z = JSON.parse(JSON.stringify(UI.B.beats.map(b => [b.k, b.set, b.shot, b.made, b.s]))), n = Math.min(a.length, z.length); return n >= a.length - 1 && JSON.stringify(a.slice(0, n)) === JSON.stringify(z.slice(0, n)); }, mid.beats));
  await S(() => { UI.B.next.was = 1; }); await tap('[data-fin]'); await has('[data-next]'); const end = await S(seen); await step('the big night is over', 'kill', seen); await has('[data-next]'); ok('it can end another way', JSON.stringify(await S(seen)) === JSON.stringify(end));
  await tap('[data-next]'); await ms(500); await step('the papers come out', 'kill', `document.querySelector('.page:last-child .press p').textContent`); await tap('[data-go]'); await p.waitForFunction(() => UI.S.hist.length === 1, null, { timeout: 30000 * SLOW }); await ms(200); await step('the papers are out', 'kill', `document.querySelector('#rec').textContent`);
  await p.waitForFunction(() => UI.S.hist.length === 1, null, { timeout: 30000 * SLOW }); await ms(250); await tap('[data-go]'); await ms(400); ok('the second stretch does not begin', await S(() => UI.S.stretch === 1 && UI.S.phase === 'plan' && UI.S.W + UI.S.L > 19)); await step('the second stretch', 'kill');
  /* a man is hurt: the page is there again, and says the same */
  await S(() => { const S = UI.S, m = SIM.five(S)[1]; m.hurt = 2; SIM.mend(S); S.struck = m.i; FLOW.struck(); }); await has('[data-replace]'); await step('a man is hurt', 'kill', `document.querySelector('.page:last-child').textContent`); await tap('[data-home]'); await ms(300); await step('after he is hurt', 'kill'); ok('the page comes twice', !await S(() => UI.S.struck || FLOW.struck()));
  await q.shut();
}

/* ---------- PART TWO: the end of a year ---------- */
const YEAR = o => `(()=>{const X=SIM,S=UI.S=X.autoDraft(X.newRun('${o.seed || 'kend'}',0,${o.y || 1984}));for(let k=0;k<4;k++){S.five=X.bestFive(S);const P=X.practice(S,Object.keys(S.lib).slice(0,X.slotsOf(S))),N=X.nights(S,P),B=X.bigNight(S,P,N);while(!B.over)B.next();X.closeStretch(S,P,X.verdict(S,P,N,B));if(k<3)X.nextStretch(S)}S.phase='over';${o.more || ''};X.load(S);UI.save();UI.goTab('club','none')})()`;
async function two() {
  const q = await phone('spring'), { p, S, tap, ms, ok, has, sh, step } = q; await p.goto(url + '?seed=killed&voices=off'); await has('[data-go]'); await ms(150);
  await S(YEAR({ more: `S.W=70;S.L=12` })); await ms(200); await tap('[data-go]'); await has('[data-h]'); await step('a series', 'kill'); if (!await p.locator(LAST + '[data-h]').count()) await tap('[data-go]'); await has('[data-h]'); await ms(200);
  const book = `JSON.stringify([UI.S.post.now.x,UI.S.post.now.y,UI.S.post.now.g])`; await tap('[data-go]'); await ms(500); await step('two games are being played', 'kill', book);
  { const n = await S(() => document.querySelectorAll('.page:last-child #rs > div').length); ok('games in the book that were never shown', await p.locator(LAST + '#rs').count() && n <= 2, n); }
  /* a night that can end it. The series is set to where it can */
  await S(() => { const S = UI.S, n = S.post.now, g = { s: [100, 90], w: true, how: 'even', plan: 'own', d: null }; n.g = [{ ...g }, { ...g, s: [90, 100], w: false }, { ...g }, { ...g, s: [90, 100], w: false }, { ...g }, { ...g, s: [90, 100], w: false }]; n.x = 3; n.y = 3; n.done = 0; n.won = false; n.hold = { how: 'even', l: 'own' }; n.saw = 0; UI.save(); FLOW.seasonEnd(); }); await ms(300); await step('game seven is next', 'kill', book);
  if (!await p.locator('#booth').count()) { if (await p.locator('.page.home:last-child').count()) { await tap('[data-go]'); await ms(300); } await tap('[data-go]'); } await has('#booth'); await S(() => { UI.sp = 3; UI.base = 5; }); for (let i = 0; i < 300 && await S(() => UI.B.beats.length) < 5; i++) { await S(() => { const e = document.querySelector('.page:last-child [data-w="0"]'); if (e) e.click(); }); await ms(30); } await S(() => { UI.base = 1; });
  const s1 = await S(() => JSON.stringify(UI.B.beats.slice(0, 4).map(b => [b.k, b.set, b.shot, b.made]))); await step('in the middle of game seven', 'kill', `UI.B?JSON.stringify(UI.B.beats.slice(0,4).map(b=>[b.k,b.set,b.shot,b.made])):''`); ok('no game', s1.length > 4);
  await q.S(() => { UI.base = 1; }); if (await p.locator(LAST + '[data-fin]').count()) { await tap('[data-fin]'); await has('[data-next]'); } await step('the horn', 'kill', `(()=>{const n=UI.S.post&&UI.S.post.now&&UI.S.post.now.g.length?UI.S.post.now:(UI.S.post||UI.S.po).rounds.slice(-1)[0];return n.g.length+' '+n.g[6].s})()`, { at: /ply|champ/, on: 1 });
  await q.shut();
}
/* the year is over, and the draft */
async function three() {
  const q = await phone('summer'), { p, S, tap, ms, ok, has, sh, step } = q; await p.goto(url + '?seed=killed&voices=off'); await has('[data-go]'); await ms(150);
  const DONE = `S.po=X.playoffs(S);S.roster.forEach((m,i)=>{m.yrs=i<2?1:3});X.closeSeason(S)`;
  await S(YEAR({ more: DONE })); await S(() => { AWARDS.give(UI.S).done = 1; UI.save(); FLOW.seasonEnd(); }); await ms(250); await step('awards night', 'kill'); if (!await p.locator('.page.awl:last-child').count()) await S(() => FLOW.awards()); await ms(150);
  await tap('[data-go]'); await ms(250); await step('what the season was worth', 'kill');
  await tap('[data-go]'); await ms(400); await step('who picks when', 'kill'); await S(() => { UI.base = 14; }); for (let i = 0; i < 200 && !/draft/i.test(await p.locator(LAST + '[data-go]').innerText()); i++) await ms(30); await tap('[data-go]'); await ms(100); await S(() => { UI.base = 1; });
  const gone = `[...document.querySelectorAll('.page:last-child .rows em')].length`; await has('#pl'); /* the picks of the others are played again from the same dice a moment after he is back. later: wait for them, and then it has to be the same league */ await step('others are picking', 'kill', null, { later: 1 }); await S(() => { UI.base = 14; }); await tap('[data-go]').catch(() => {}); await p.waitForSelector(LAST + '[data-p]', { timeout: 30000 * SLOW }); await S(() => { UI.base = 1; }); await step('you are on the clock', 'reload', null);
  await S(() => { UI.base = 14; }); await tap('[data-go]').catch(() => {}); await p.waitForSelector(LAST + '[data-p]', { timeout: 30000 * SLOW }); await S(() => { UI.base = 1; }); const six = `[...document.querySelectorAll('.page:last-child [data-p] b')].map(e=>e.textContent).join()`, l6 = await S(six); await tap('[data-p="1"]'); await tap('[data-go]'); await ms(200); const rk = await S(() => UI.S.rookies.join()); await step('a pick', 'kill', `UI.S.rookies.join()`);
  ok('nobody was picked', rk && l6); await S(() => { UI.base = 14; }); for (let i = 0; i < 300 && !/summer/.test(await p.locator(LAST + '[data-go]').innerText()); i++) { await tap('[data-go]').catch(() => {}); await ms(30); } await S(() => { UI.base = 1; }); await tap('[data-go]'); await ms(300); ok('drafted twice', await S(() => UI.S.rookies.length) === 1);
  await has('[data-k]'); await tap('[data-k][data-y="3"]'); await ms(120); await step('a deal that ends', 'kill', `JSON.stringify(UI.S.keep)`); for (let i = 0; i < 6 && !/summer/.test(await p.locator(LAST + '.foot [data-go]').innerText()); i++) { await tap('.foot [data-go]'); await ms(150); } await tap('.foot [data-go]'); await ms(560); await sh('[data-sure]'); await ms(350);
  await step('the summer, man by man', 'kill'); await tap('[data-go]'); await has('[data-why]'); await ms(100); await step('the summer', 'kill'); const n = await S(() => UI.S.n); await tap('[data-go]'); await ms(350); ok('no new season', await S(() => UI.S.n) === n + 1); await step('a new season', 'kill');
  /* THE DRAFT THAT RAN ITSELF. The pick was traded away. He still sees who picks when and every man who goes, and is told why he has none */
  q.name('a year with no pick'); steps++; await S(YEAR({ seed: 'nopick', more: DONE + `;S.picks.find(p=>p.t==='me'&&p.y===S.year+1).h=Object.keys(X.DATA.clubs)[3]` })); await S(() => { UI.base = 10; void FLOW.draft(); }); await ms(200); ok('who picks when is not shown', /ord1/.test(await S(PLACE)), await S(PLACE)); ok('it does not say why', /traded your pick/i.test(await p.locator(LAST).innerText()), await p.locator(LAST).innerText()); if (/ord1/.test(await S(PLACE))) { for (let i = 0; i < 200 && !/draft/i.test(await p.locator(LAST + '[data-go]').innerText()); i++) await ms(30); await tap('[data-go]'); } await ms(1100); ok('nobody is seen picking', await S(gone) > 0); ok('it ran to the end by itself', /dr/.test(await S(PLACE)));
  /* a save that is broken, and one that is cut in half: the one before it opens */
  q.name('a broken save'); steps++; await S(YEAR({ seed: 'broken', more: DONE })); await S(() => { UI.goTab('roster', 'none'); UI.save(); UI.goTab('club', 'none'); UI.save(); }); q.quiet = 1;
  for (const cut of ['half', 'words', 'empty']) { await S(c => { const t = localStorage.rtr_run, set = Storage.prototype.setItem; set.call(localStorage, 'rtr_run', c === 'half' ? t.slice(0, t.length / 2) : c === 'words' ? 'null' : '{}'); Storage.prototype.setItem = () => {}; }, cut); await p.reload(); await ms(500); const there = await p.waitForSelector('[data-cont]', { timeout: 20000 * SLOW }).catch(() => null); ok(`${cut}: the club is lost`, there); if (!there) break; await q.back(); ok(`${cut}: another club`, await S(() => UI.S && UI.S.seed) === 'broken'); ok(`${cut}: nothing is said`, /broken/.test(await S(() => (document.querySelector('.toast') || {}).textContent || ''))); await S(() => { UI.goTab('roster', 'none'); UI.save(); UI.goTab('club', 'none'); UI.save(); }); }
  /* a phone that is full, and one that keeps nothing at all */
  q.name('a full phone'); steps++; await S(() => { window.__s = Storage.prototype.setItem; Storage.prototype.setItem = () => { throw new DOMException('full', 'QuotaExceededError'); }; if (UI.S) { UI.S.cash++; UI.save(); } }); await ms(100); const said = () => S(() => (document.querySelector('.toast') || {}).textContent || ''); ok('nothing is said', /not being saved/.test(await said()), await said()); await S(() => { document.querySelectorAll('.toast').forEach(e => e.remove()); UI.S.cash++; UI.save(); }); ok('it is said again', !await said());
  await q.shut();
}
const run = async f => { try { await f(); } catch (e) { bad.push(`${f.name}: stopped. ${String(e.stack).slice(0, 1500)}`); } };
await Promise.all([one, two, three].map(run)); await b.close();
console.log(`${wh}: stopped at ${steps} steps in ${Math.round((Date.now() - t0) / 1000)} seconds, ${bad.length ? `${bad.length} things wrong` : 'and it was all there every time'}`); for (const t of bad) console.log('  ' + t); process.exit(bad.length ? 1 : 0);
