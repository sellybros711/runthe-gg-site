/* Run The Course: the page. Boot, the loop, the HUD, the results card.
 *
 * The sim (sim.js) is the game. This file feeds it commands, steps it on a
 * fixed tick, and shows what it says. The renderer (render.js) draws the
 * state and is the only file that knows three.js.
 *
 * NOTHING OPENS A GUIDE BY ITSELF. A first visit goes straight into day 1,
 * and the goal line (part of the HUD) says the next thing to do. How it
 * works is behind a button on the You page. */
import { CONFIG, GAME } from './config.js?v=61';
import { MAP } from './map.js?v=24';
import { the, nextBest as bestOf, daysTo, shyOf, usualNext, tourneyPay, tomorrowOf, whatIf, lossOf, halfwayLost, opensAt, staffingOf, tierRank, crewed, handsFree, isRaw, runs, crewFx, sheetPlan, topOf, greensAt, greensNow, cartsAt, wantedOf, nextSpend, dawnLeft, trainedOf, owedOf, asksOf, lookOf, staffRoster, candidates, crewWork, situationOf, castOf, skillOf, hcpText, perksOf, teamOf, skillsOf, lessonDeal, shopBy, racksOut, shopNow, shopDeal, lessonsNow, TEACH, teaches, jobsOf, placeOfJob, netOf, resume, hasItem, startShift, step, endShift, makeCtx, command, goalOf, clockOf, sheetOf, stations, looksOf, shopList, placeCard, placeAt, shown, holesOf, recordsOf, trophiesOf, milestoneOf, membersOf, decoCheck, designCheck, designDecode, designEncode, designBudget, designPoints, landMap, clubsOf, priceList, moodOf, gmShare, hereAfter, prestigeOf, lookNow, duesOf, seatsOf, eachSpends, trapsOf, geomOf, buildOf, jobOpen, stepsUp, feeOf, holeStep, obShown, sigName, opensOn, stakesOf } from './sim.js?v=69';
import { holeGeom, playRounds } from './shot.js?v=4';
import { makeBot } from './bot.js?v=64';
import { createStore } from './store.js?v=69';
import { createAnalytics } from './analytics.js?v=1';
import { createInput } from './input.js?v=4';
import { createRenderer } from './render.js?v=100';
import { paperOf, beatsOf, saveSay, goalSay } from './story.js?v=14';
import './land.js?v=13';   // fetched beside render.js, which uses it, not after it
import './links.js?v=7';   // and the second property beside map.js, which carries it

const $ = id => document.getElementById(id);
/* seconds as minutes and seconds. Rounded first, then split: 119.7 seconds is 2:00, never 1:60 */
const minSec = s => { const n = Math.round(s), r = n % 60; return (n - r) / 60 + ':' + (r < 10 ? '0' : '') + r; };
const money = n => (n < 0 ? '-$' + (-n).toLocaleString('en-US') : '$' + n.toLocaleString('en-US'));
const DEBUG = new URLSearchParams(location.search).has('debug');
const cfg = CONFIG, TICK = 1 / cfg.shift.tick;
/* American spelling, for the name a player reads (the name is only ever shown: no rule and no checksum reads it) */
cfg.economy.upgrades.caddies.name = 'Caddie Program';

/* a mouse clicks and a finger taps: the same sentence, in the word for the thing in your hand */
const MOUSE = !!(window.matchMedia && matchMedia('(hover:hover) and (pointer:fine)').matches), taps = t => (MOUSE ? String(t).replace(/\bTap\b/g, 'Click').replace(/\btap\b/g, 'click') : t);
const auth = () => { const a = window.RTG_AUTH, s = a && a.state ? a.state() : null; return s && s.signedIn ? { token: a.token(), userId: s.userId } : null; };
const store = createStore({ cfg, map: MAP, auth });
/* TWO CLUBS: the page draws one property, the one the course is at when it loads. A move to the other club loads the
   page again on that land (begin). The land asked for in the address wins once, so a browser that will not keep a
   course on the device still lands on the right ground; then it is taken out of the address. */
const LAND_ASK = new URLSearchParams(location.search).get('land');
const map = landMap(MAP, { land: cfg.clubs.lands[LAND_ASK] ? LAND_ASK : store.course().land });
if (LAND_ASK) try { const u = new URL(location.href); u.searchParams.delete('land'); history.replaceState(null, '', u); } catch (e) { /* the address stays as it is */ }
const landName = id => cfg.clubs.lands[id].name, pc0 = v => Math.round(v * 100) + '%';
let moving = false;
function moveTo(land) {
  if (moving) return; moving = true; paused = true;
  hide('results'); layLine('Traveling to ' + landName(land) + '.', 'day');
  const go = () => { const u = new URL(location.href); u.searchParams.set('land', land); location.replace(u); };
  if (saving) { saving.then(go, go); setTimeout(go, NEXT_WAIT); } else go();
}
const analytics = createAnalytics({ token: () => { const a = auth(); return a && a.token; } });

let R = null;
if (window.__load) window.__load(70);
try { R = createRenderer($('view'), map, cfg); } catch (e) { $('fail').style.display = 'flex'; if (window.__loaded) window.__loaded(); }
if (window.__load) window.__load(85);

/* WHAT THE PICTURE SHOWS, HEARD AND FELT: a club on a ball, a putt that drops, hammers on a scaffold, a building landing. The
   renderer says when each is seen, and only what is on the screen makes a sound. */
if (R) R.onSeen((what, x, y, k) => {
  if (what === 'hit') play('thwack', 0.22 + Math.min(0.3, k * 0.012));
  else if (what === 'plop' || what === 'snip') play(what);
  else if (what === 'hammer') { play('hammer', k); buzz(8); }
  else if (what === 'land') { play('land'); buzz([14, 30, 30]); if (onLand) { const f = onLand; onLand = null; f(); } }
  else if (what === 'poof') play('build');
});

let lookAt = null, opened = [], S = null, ctx = null, course = null, courseKey = '', acc = 0, last = 0, scale = 1, paused = false, showRoute = false, bot = null;
let goal = null, goalKey = '', seenGoals = new Set(), ended = false, saving = null, pin = null, overview = false;
const keyOf = c => c.seed + ':' + c.shiftsFiled + ':' + c.cash;

/* ---- FEEDBACK (the look, 2026-12-06; quiet since 2026-12-22): what you earn comes to you ----
   Money in: coins hop out of the spot and fly to the purse, which pops as they land, and how much it was shows under it.
   Money out: bills fly from the purse to what you bought. Nothing is written over anybody: no words, no numbers, no stars.
   All of it is on top of the page (a small pool of elements, moved by the compositor), none of it is in the sim, and a
   player who asked for less motion gets the number without the flights. */
const P = { x: 0, y: 0 };
const CALM = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) || !document.body.animate;
const fliers = [], F0 = { x: 0, y: 0 };
for (let i = 0; i < 36; i++) { const d = document.createElement('i'); d.className = 'fly'; document.body.appendChild(d); fliers.push(d); }
let flyAt = 0;
function flyEl(kind, x0, y0, x1, y1, delay, ms, done) {
  const d = fliers[flyAt++ % fliers.length], hop = 26 + Math.random() * 22, sx = (Math.random() - 0.5) * 44, mx = x0 + sx + (x1 - x0) * 0.2, my = Math.min(y0 - hop, y0 + (y1 - y0) * 0.2);
  d.className = 'fly ' + kind;
  const a = d.animate([
    { transform: 'translate(' + x0 + 'px,' + y0 + 'px) scale(.3)', opacity: 0 },
    { transform: 'translate(' + (x0 + sx) + 'px,' + (y0 - hop) + 'px) scale(1.15)', opacity: 1, offset: 0.24 },
    { transform: 'translate(' + mx + 'px,' + my + 'px) scale(1)', opacity: 1, offset: 0.42 },
    { transform: 'translate(' + x1 + 'px,' + y1 + 'px) scale(.75)', opacity: 1 }], { duration: ms, delay, easing: 'cubic-bezier(.45,0,.55,1)', fill: 'backwards' });
  if (done) a.onfinish = done;
}
const centre = (el, out) => { const r = el.getBoundingClientRect(); out.x = r.left + r.width / 2; out.y = r.top + r.height / 2; return out; };
const onScreen = q => q.x > -20 && q.y > -20 && q.x < innerWidth + 20 && q.y < innerHeight + 20;
const pop = el => { if (!CALM) el.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.35)', offset: 0.4 }, { transform: 'scale(1)' }], { duration: 220, easing: 'ease-out' }); };
/* a small buzz, where the phone has one. Never on a phone that has not been touched yet (the browser says no), never an error. */
function buzz(v) { try { const u = navigator.userActivation; if (navigator.vibrate && !(u && !u.hasBeenActive)) navigator.vibrate(v); } catch (e) { /* no motor, no matter */ } }
const play = (type, k) => { if (SND) SND.fx(type, k); };
/* COINS LAND ONE AT A TIME, each a note higher, and a run of money keeps climbing: money that comes in quickly sounds like a
   streak. The purse counts up as the first one lands, not before it leaves the ground (coinWait, read by countTo). */
const COIN_MS = 560;
let coinRun = 0, coinT = 0, coinWait = 0;
function coinLands(icon, last, big) {
  const now = performance.now(); if (now - coinT > 2200) coinRun = 0; coinT = now;
  pop(icon); play('coin', coinRun++);
  if (last) { const pill = $('cashPill'); pill.animate([{ transform: 'scale(1)' }, { transform: big ? 'scale(1.09)' : 'scale(1.045)', offset: 0.35 }, { transform: 'scale(1)' }], { duration: big ? 340 : 240, easing: 'ease-out' }); if (big) buzz(18); }
}
/* coins between a spot on the course and the cash pill: in when you earn, out when you spend */
function coins(x, y, n, out) {
  if (!R || CALM) return;
  R.project(x, y, P);
  if (!onScreen(P)) return;
  const icon = $('cashPill').querySelector('svg'), to = centre(icon, F0), k = out ? 3 : n < 10 ? 2 : n < 40 ? 3 : n < 150 ? 5 : n < 1000 ? 7 : 10;
  for (let i = 0; i < k; i++) {
    if (out) flyEl('coin', to.x, to.y, P.x, P.y, i * 70, 520);
    else flyEl('coin', P.x, P.y, to.x, to.y, i * 60, COIN_MS + i * 30, () => coinLands(icon, i === k - 1, n >= 150));
  }
  if (!out) coinWait = COIN_MS - 60;
}
/* HOW MUCH THE PURSE MOVED, under the purse: two payments close together are one number, and a loss never hides in a gain */
const plus = { n: 0, until: 0, t: 0 };
function moved(d, wait) {
  if (!d) return;
  setTimeout(() => {
    if ($('results').classList.contains('on')) return;   // the result has the day's money itself, and the chip sat over its title
    const el = $('plus'), now = performance.now(), same = now < plus.until && (d > 0) === (plus.n > 0); plus.n = same ? plus.n + d : d; if (!same || pace <= 1) plus.until = now + 1500;   // while the day runs fast the payments never stop: a new number every so often, not the whole day's
    el.textContent = (plus.n > 0 ? '+' : '') + money(plus.n); el.className = plus.n > 0 ? 'on' : 'on neg';
    clearTimeout(plus.t); plus.t = setTimeout(() => { el.classList.remove('on'); }, 1500);
  }, wait || 0);
}
/* the day's goal is met: the bar flashes, and there is confetti round you */
function goalMoment() {
  tell('Goal met. The rest is extra.', 2600, 'good');
  play('goal'); buzz([20, 50, 40]);
  if (CALM) return;
  $('bar').animate([{ transform: 'scaleY(1)' }, { transform: 'scaleY(2)', offset: 0.3 }, { transform: 'scaleY(1)' }], { duration: 420, easing: 'ease-out' });
  pop($('cashPill').querySelector('svg'));
  if (R) R.party(S.player.x, S.player.y, 40);
}
/* how a hole went, as the group walks off it: the best card in the group against par. A birdie is a twinkle and a sound. An ace is news. */
const HOLE_WAS = new Int16Array(256), ORD_WAS = new Int16Array(256), SQ = { x: 0, y: 0 }; let holesOfDay = null;
function holeNews() {
  const fresh = holesOfDay !== S; holesOfDay = S;
  for (let i = 0; i < S.groups.length && i < 256; i++) { const g = S.groups[i];
    if (!fresh && g.hi > HOLE_WAS[i]) { const sc = g.scores[g.scores.length - 1], h = ctx.route.holes[ORD_WAS[i]]; if (sc && h) { let best = 99; for (const v of sc) if (v < best) best = v; const under = h.par - best;
      if (best === 1) { tell('A hole in one on hole ' + ORD_WAS[i] + '!', 3000, 'good'); play('ace'); buzz([30, 40, 30, 40, 60]); if (R) R.party(h.green.x, h.green.y, 46); }
      else if (under >= 1 && R) { R.project(g.x, g.y, SQ); if (onScreen(SQ)) { play('birdie'); R.twinkle(g.x, g.y, 1.2, 8); } } } }
    HOLE_WAS[i] = g.hi; ORD_WAS[i] = g.ord; }
}
/* THE GREENS HAVE BEGUN TO COST YOU, said the first day it is so, while there is an evening left to do something about it (a tester, 2026-12-24: he heard of it
   when golfers had already stayed away). `shyOf` is the sim's own rule for tomorrow: this is the first time it would take a group. Once a course. */
const GREENS_LOW = 'rtc_greens_v1'; let lowSaid = null;
function greenNews() {
  if (bot || lowSaid === course.seed || S.phase !== 'open' && S.phase !== 'closing') return;
  let n = 0; for (const g of S.groups) if (g.slot >= 0) n++; const at = greensNow(S).mean; if (Math.round(n * shyOf(cfg, at)) < 1) return;
  lowSaid = course.seed; let l = []; try { l = JSON.parse(localStorage.getItem(GREENS_LOW)); if (!Array.isArray(l)) l = []; } catch (e) { l = []; } if (l.includes(course.seed)) return;
  try { localStorage.setItem(GREENS_LOW, JSON.stringify(l.concat(course.seed).slice(-20))); } catch (e) { /* said again on another visit */ }
  const stay = Math.round(n * shyOf(cfg, at));
  tell('The greens are down to ' + Math.floor(at) + '. ' + (stay === 1 ? 'A group' : stay + ' groups') + ' may stay away tomorrow. ' + greensDo(), 3000, 'bad', ALWAYS);   // (the end of the day does not drop it: the evening is when you can act on it)
}
/* what to do about it: yours to cut, or the morning will say when it needs you (sim.js dawnLeft). What to buy for it is the evening's one answer, never this line's */
const greensDo = () => (S.staff.greenskeeper ? 'Dawn will tell you when ' + firstName('greenskeeper') + ' needs a hand.' : 'Cut them at dawn.');
/* a work ring ticks up as it fills */
let tickId = '', tickN = 0;
function ringTicks() { const w = S.work; if (!w.id || !(w.t > 0)) { tickId = ''; tickN = 0; return; }
  if (w.id !== tickId) { tickId = w.id; tickN = 0; }
  let st = null; for (const v of STN) if (v.id === w.id) { st = v; break; } if (!st || !(st.secs > 0)) return;
  const n = Math.min(4, Math.floor(w.t / st.secs * 5)); if (n > tickN) play('tick', n + 1); tickN = n; }
/* a purchase sounds like money going out; the building going up has sounds of its own (R.onSeen, below) */
const SOUND_OF = { pad: 'spend', up: 'spend', built: 'chime', cleared: 'chime', clear: 'spend', layout: 'spend', deco: 'build', undeco: 'build', shape: 'build', post: 'spend', train: 'record', sent: 'sent', filled: 'chime',
  walkoff: 'walkoff', regular: 'hello', met: 'hello', tourney: 'chime', champ: 'chime', sig: 'spend', hire: 'record', tier: 'win', land: 'win', gm: 'chime' };
const nearMe = (x, y, d) => Math.hypot(S.player.x - x, S.player.y - y) < d;
const SPENT = { pad: 1, clear: 1, layout: 1, train: 1, post: 1, hire: 1, up: 1, deco: 1, tourney: 1, champ: 1, land: 1, gm: 1, sig: 1 };
function fx(type, x, y, n, it) {
  if (SPENT[type] && !held) coins(x, y, 0, true);   // (from a place's card the bills fly instead: payShow)
  if (SOUND_OF[type]) play(SOUND_OF[type]);
  if (type === 'cash' || type === 'tip') {
    if (n > 0) { coins(x, y, n, false); if (!coinWait) play('cash'); }
    if (type === 'cash' && x === ctx.map.counter.x && y === ctx.map.counter.y) { if (nearMe(x, y, 4)) { play('hello'); buzz(12); if (R) R.twinkle(x, y, 1.7, 12); } }
    else if (nearMe(x, y, 8)) buzz(12);
  }
  else if (type === 'sent') { if (nearMe(x, y, 4)) { buzz(12); if (R) R.twinkle(x, y, 1.7, 12); } }
  else if (type === 'ride') play('tap');
  else if (type === 'pad') { burst(x, y); pin = null; analytics.track('pad_buy', it && it.layout ? { id: n, layout: it.layout } : { id: n }); if (R) R.rebuild(S, ctx); }
  else if (type === 'clear') { burst(x, y); analytics.track('clear', { id: n }); if (R) R.rebuild(S, ctx); }
  else if (type === 'layout') { burst(x, y); analytics.track('layout', { ord: n, layout: it.layout }); if (R) R.rebuild(S, ctx); }
  else if (type === 'tier') { tell(cfg.economy.tiers[n].name + ' from tomorrow. Higher fees.', 3000, 'good', TODAY); burst(x, y); pin = null; analytics.track('tier', { id: n }); buzz([30, 40, 60]); if (R) R.party(x, y, 60); }
  else if (type === 'train') { burst(x, y); pin = null; if (R) R.rebuild(S, ctx); }
  else if (type === 'post') burst(x, y);
  else if (type === 'moved' || type === 'fired') { if (R) R.rebuild(S, ctx); }
  else if (type === 'hire') { if (R) R.party(S.player.x, S.player.y, 30); burst(x, y); pin = null; analytics.track('hire', { id: n }); buzz(20); if (R) R.rebuild(S, ctx); }
  else if (type === 'closed') closed();
  else if (type === 'up') { burst(x, y); analytics.track('upgrade', { id: n, level: S.levels[n] }); buzz(20); if (R) R.rebuild(S, ctx); pin = null; }
  else if (type === 'sig') { burst(x, y); analytics.track('upgrade', { id: 'sig_' + n, level: it.n + 1 }); buzz([20, 40, 40]); if (R) R.rebuild(S, ctx); pin = null; }
  else if (type === 'built' || type === 'cleared') { if (R) R.rebuild(S, ctx); if (R) { if (type === 'built') { const f = R.fresh(); R.party(f ? f.x : x, f ? f.y : y, 44); } else R.party(x, y, 24); } buzz([20, 40, 40]); }
  else if (type === 'came') { const c = S.crew[n]; if (c) tell(c.name.split(' ')[0] + ' comes with it. In training.', 2800, 'good', TODAY); }
  else if (type === 'unfed') { if (S.groups.reduce((k, g) => k + g.mh, 0) === 1) tell(some(S.groups[n - 1].size, 'golfer', 'golfers') + ' gave up at the Halfway House. ' + (isRaw(S, 'grill') ? firstName('grill') + ' was too slow.' : S.staff.grill ? 'The line was too long.' : 'Nobody served them.'), 2800, 'bad'); }   // the first of a day is news. The rest are the day's result
  else if (type === 'walkoff') { buzz([10, 60, 10]); walkedOff(S.groups[n - 1]); }
  else if (type === 'deco' || type === 'undeco') { if (R) { R.rebuild(S, ctx); R.dust(x, y, 1.2); } }
  else if (type === 'land') { burst(x, y); tell('The land is yours. Travel from You, Your clubs.', 3000, 'good', TODAY); analytics.track('pad_buy', { id: 'land_' + n }); buzz(30); }
  else if (type === 'gm') { burst(x, y); analytics.track('upgrade', { id: 'gm', level: S.gm }); }
  else if (type === 'champ' || type === 'tourney') { burst(x, y); analytics.track('tourney', {}); }
  else if (type === 'mown') { if (S.player.mode === 'mower' && nearMe(x, y, 8)) { play('clean'); buzz(18); if (R) { R.twinkle(x, y, ctx.map.draw.greenR, 18); R.twinkle(x, y, ctx.map.draw.greenR * 0.5, 9); } } }
}
/* A WALK OFF IS NEWS: who left and why, in the line. What went back to them shows under the purse. */
const OFF_WHY = { counter: 'Nobody checked them in.', tee: 'They waited too long to tee off.', course: 'They waited too long out there.' };
const offSay = (n, why) => (n === 1 ? '1 golfer' : n + ' golfers') + ' left. ' + (why === 'counter' && isRaw(S, 'clerk') ? firstName('clerk') + ' was too slow.' : why === 'tee' && isRaw(S, 'starter') ? firstName('starter') + ' was too slow.' : OFF_WHY[why] || '');
function walkedOff(g) {
  const last = S.notes[S.notes.length - 1]; if (!g) return;
  tell(offSay(g.size, last && last.why), 3000, 'bad');
}
/* a small cloud of construction dust where you bought it (the owner, 2026-11-30: clouds, not confetti) */
let held = false;   // a purchase from a place's card is being made
function burst(x, y) { if (R && !held) R.dust(x, y, 1.3); }   // (bought from a place's card, the dust is where it is built)
/* THE REVEAL: a place shows when it is earned (sim.js shown). The ones a player has seen are kept per course on this
   device, so a new one gets its own line: at the start of a day, or the moment it is earned. A course opened here for
   the first time just takes what is showing. */
const SEEN = 'rtc_seen_v1';
function newPlaces() {
  if (!S) return [];
  const now = Object.keys(cfg.economy.places).filter(id => shown(S, cfg, id));
  let all = {}; try { all = JSON.parse(localStorage.getItem(SEEN)) || {}; } catch (e) { all = {}; }
  const had = all[course.seed], fresh = had ? now.filter(id => !had.includes(id)) : [];
  if (!had || fresh.length) { all = { [course.seed]: now }; try { localStorage.setItem(SEEN, JSON.stringify(all)); } catch (e) { /* kept for this visit only */ } }
  return fresh.map(id => 'New: ' + cfg.economy.places[id].name);
}
/* ONE VOICE (the owner, 2026-12-22: "I really want to ensure we don't have so many pop ups"). Everything the game says is said in
   the line at the bottom, one message at a time. What it says, first to last:
     1. A JOB THAT IS COSTING MONEY NOW: a group about to give up at a station that is yours, while you are not in its ring.
        It cuts any news short, and no news starts over it.
     2. BAD NEWS: golfers who left, a day that could not be saved. It takes the line from good news at once.
     3. GOOD NEWS: the day's number and event, a goal met, an ace, a new chapter.
     4. GOLFERS WAITING FOR YOU NOW.
     5. SOMETHING CAME UP, with its Decide button, until it is decided or put off.
     6. THE JOB: what to do next.
   News stays 2 to 3 seconds and then the job comes back.
   WHAT CAN BE LOST. News is one of three things, and tell() is told which (`keep`):
     passing   (nothing)  the day's number and event, a goal met, a walk off. At most NEWS_MAX wait: past that the least important goes
                          (good before bad, then the oldest), and after NEWS_OLD seconds of waiting it is no longer news.
     TODAY     a lasting fact about the course: a hole closed or open, a chapter, what a decision did. Never dropped for
               room or for age, and not by anything that cuts in: it waits its turn again. Only the end of its day drops it.
     ALWAYS    where your course is saved. The same, and the end of the day does not drop it either.
   In its rank a kept one goes first, ahead of the day's number, and the hiring agent waits until it has been read.
   THE CLOCK IS THE PLAYER'S, NOT THE SIM'S. A frame gives the sim 0.1 s at most, so on a slow machine the sim runs slow. Counted that
   way three messages took over twelve seconds, and the last was not seen (2026-12-23). So voice() is given real seconds. It
   stops while the line is covered or the day is paused, and a kept message that was covered has its full time again. */
const TODAY = 'today', ALWAYS = 'always';
const NEWS_MAX = 3, NEWS_OLD = 12, NEWS_RANK = { bad: 2, good: 1, day: 1 };
const news = { q: [], now: null, hid: false }, rankOf = n => NEWS_RANK[n.kind] + (n.keep ? 0.5 : 0);
let asking = 0;   // an answer from the account is on its way, and the player is waiting for it
let steady = '', steadyT = 0, laid = '', laidAs = '', sitOff = false;
function tell(text, ms, kind, keep) {
  const same = text && [news.now].concat(news.q).find(n => n && n.text === text); if (same && !same.keep) same.keep = keep || '';
  if (!text || same) return;
  const left = Math.max(1.4, Math.min(3, (ms || 2400) / 1000)); news.q.push({ text, left, full: left, kind: kind || 'good', keep: keep || '', age: 0 });
  while (news.q.filter(n => !n.keep).length > NEWS_MAX) { let k = -1; news.q.forEach((n, i) => { if (!n.keep && (k < 0 || NEWS_RANK[n.kind] < NEWS_RANK[news.q[k].kind])) k = i; }); news.q.splice(k, 1); }
}
/* somebody is about to leave a station that is yours to run, and you are not there: the sim's own reading of their patience */
const JOB_OF = { counter: 'checkin', tee: 'sendoff', pace: 'bev', keys: 'keys', snack: 'snack', halfway: 'halfway' };
function urgent(g) {
  if (!S || S.done || S.phase === 'after' || !g) return false;
  const id = g.key.replace(/^park:/, ''), base = id === 'sendoff2' ? 'sendoff' : id; if (S.work.id === id) return false;
  for (const v of S.groups) { if (v.st !== 'queue' && v.st !== 'teeWait' && v.st !== 'keys' && v.st !== 'snack' && v.st !== 'halfway') continue; const m = moodOf(S, v, cfg, MO); if (m && m.lvl === 2 && JOB_OF[m.why] === base) return true; }
  return false;
}
const covered = () => homeUp() || overview || !!designing || !!decor || !!document.querySelector('.veil.on');
/* something else takes the line: what was kept, or `unread`, waits its turn again */
function cut(unread) { const n = news.now; news.now = null; if (n && (n.keep || unread)) { n.left = n.full; news.q.unshift(n); } }
/* one step of the voice: `dt` real seconds with the line in front of the player */
function voice(dt) {
  if (!S || ended || covered()) return;
  if (news.hid) { news.hid = false; if (news.now && news.now.keep) news.now.left = news.now.full; }
  const now = urgent(goal);
  for (let i = news.q.length - 1; i >= 0; i--) if ((news.q[i].age += dt) > NEWS_OLD && !news.q[i].keep) news.q.splice(i, 1);
  if (news.now && (news.now.left -= dt) <= 0) news.now = null;
  const n = news.now, unread = n && n.full - n.left < 1;
  if (n && now) cut(unread);
  else if (n && n.kind !== 'bad' && news.q.some(q => q.kind === 'bad')) cut(false);          // bad news does not wait for good news to finish
  else if (n && n.kind === 'day' && !n.keep && news.q.some(q => q.keep)) cut(unread);        // nor does a kept one wait for the day's number, which comes after it if it was not read
  if (!news.now && !now && news.q.length) { let k = 0; news.q.forEach((n, i) => { if (rankOf(n) > rankOf(news.q[k])) k = i; }); news.now = news.q.splice(k, 1)[0]; }
  if (news.now) { layLine(news.now.text, news.now.kind); return; }
  /* the job, once it has held still for a moment: a line that flickers is not read */
  { const p = pinned(); if (p) { layLine(p.text, '', p); return; } }
  if (goal && goal.text !== steady) { steady = goal.text; steadyT = 0; } else steadyT += dt;
  /* AND A LINE THAT ONLY SAYS WHO HAS IT HOLDS FOR LINE_HOLD SECONDS before another like it takes its place: "Ned is sending them off." came and went with every
     group (a tester, 2026-12-25). Anything for you to do, and a change of the day's speed, never waits. */
  const idle = idleLine(goal); if (quietFor < LINE_HOLD) quietFor += dt; if (idle && quietAt && quietAt === laid && quietFor < LINE_HOLD && !now) return;
  if (goal && (now || steadyT > 0.4 || news.was || !laid)) { if (goal.text !== laid) quietFor = 0; quietAt = idle ? taps(goal.text) : ''; layGoal(); if (quietAt) quietAt = laid; }
}
const LINE_HOLD = 6, idleLine = g => !!g && g.act === 'info' && g.open === 'rest' && !/Fast forward|Touch the course/.test(g.text); let quietAt = '', quietFor = LINE_HOLD;
function layGoal() { if (goal) layLine(goal.text, goal.key === 'spend' ? 'spend' : goal.key === 'end' ? 'spent' : goal.key === 'slide' ? 'bad' : goal.act === 'info' && goal.open === 'rest' ? 'info' : '', goal); }
/* the only thing that writes in the line */
function layLine(text, kind, g) {
  const sit = sitUp(), el = $('goal'), out = !!(g && g.act === 'exit');
  news.was = !g;
  if ($('sitBtn').hidden === sit) $('sitBtn').hidden = !sit;
  if ($('leave').classList.contains('now') !== out) $('leave').classList.toggle('now', out);
  if (text === laid && (kind || '') === laidAs) return;
  laid = text; laidAs = kind || ''; $('goalText').textContent = taps(text); el.className = (kind || '') + (text === EVENT.rain[1] ? ' rain' : '');
  if (!CALM) { el.classList.add('pop'); setTimeout(() => el.classList.remove('pop'), 200); }
}
/* the day is over, or another one begins: its news goes with it */
function hush() { news.q = (news.now ? [news.now] : []).concat(news.q).filter(n => n.keep === ALWAYS); news.now = null; steady = laid = ''; }
/* the account's answer is still to come, or not yet read. (An answer that never comes does not hold anybody for long: agentStep) */
const keptUnread = () => asking > 0 || !!(news.now && news.now.keep) || news.q.some(n => n.keep);

/* ---- the words for the day's event, the kinds of group, and what a review says ---- */
const EVENT = { outing: ['Outing', 'An outing is booked. Busy day.'], rain: ['Rain', 'It rained. The greens are rough.'],
  heat: ['Heat wave', 'Heat wave. Short tempers. Big thirst.'], critic: ['Critic', 'A critic is playing today.'],
  sale: [cfg.rival.short + ' sale', cfg.rival.short + ' is running a sale. Fewer groups today.'],
  tourney: ['Tournament', 'Tournament day. Every review counts ' + (cfg.tourney.weight === 2 ? 'double' : cfg.tourney.weight + ' times') + '.'] };
const SAID = { great: 'Great day out.', plain: 'It was fine.', greens: 'The greens were shaggy.', pace: 'Slow going out there.', wait: 'Waited too long to get going.',
  keys: 'We never got our cart keys.', snack: 'We never got our snack.', halfway: 'Nobody served us at the Halfway House.', counter: 'Gave up at the counter.', tee: 'Gave up waiting on tee 1.', course: 'Gave up waiting on the course.', price: 'Too pricey for what it was.', lesson: 'The lesson was no help.' };
const whoOf = n => (n.critic ? 'The critic' : n.reg ? castOf(cfg, n.reg).name : cfg.golfers.types[n.type].name);

/* a signature hole's own name (sim.js sigName), and when the closed one opens */
const nameOf = ord => sigName(cfg, S.seed0, S.land, ord, S.sig), reopens = () => (opensOn(S) > S.no + 1 ? 'It opens on day ' + opensOn(S) + '.' : 'It opens tomorrow.');
const shutTill = () => 'Closed until day ' + opensOn(S) + '.';
let sigNew = '', stepped = '', milesIn = '';   // one that opens in the morning, and a chapter that starts then; and what the night's milestones paid
/* what a review says. A golfer who loved the day and played a signature hole talks about it */
function saidOf(n) {
  const g = n.why === 'great' && S.sig.own.length ? S.groups[n.id - 1] : null, plan = ctx.route.plan;
  if (g) for (let i = 0; i < g.hi; i++) { const o = plan[(g.s + i + n.id) % plan.length]; if (S.sig.own.includes(o) && (o - plan[g.s] + plan.length) % plan.length < g.hi) return 'We came for ' + nameOf(o) + '. Worth it.'; }
  return SAID[n.why];
}
/* ---- a shift ---- */
/* THE HIRING AGENT (the owner, 2026-12-10: "if you put out an ad I want a hiring agent to come in the next day and
   hand you the list of potential hires and then it will pop up on the screen, pause the time of your game until you
   close the pop up by either hiring one or more of them or declining"). The morning after an ad, a visitor walks from
   the gate to you. When they reach you the list opens, one person a page, and the day waits. It closes only by a
   choice: hire (the rest of that job's list goes home, the sim's rule) until no list is left, or send them all home.
   The walk is the page's picture and never the sim's; the hires are ordinary commands (sim.js buy: a list is in your
   hand anywhere). The bot reads the goal line and never meets them. */
/* DECIDE LATER: candidates stay in Staff until they are hired or sent home (sim.js keeps S.pools from day to day). Lists the
   player has put off are remembered on this device, so the agent does not walk in with the same faces every morning. */
let agent = null;
const LATER = 'rtc_later_v1', poolKey = r => S.seed + ':' + r + ':' + S.pools[r].c.map(c => c.name).join();
const putOff = () => { try { const l = JSON.parse(localStorage.getItem(LATER)); return Array.isArray(l) ? l : []; } catch (e) { return []; } };
const newLists = () => { const l = putOff(); return Object.keys(S.pools).filter(r => !l.includes(poolKey(r))); };
function agentArrive() {
  agent = null;
  if (!S || ended || !newLists().length) return;
  const g = ctx.map.gate; agent = { x: g.x, y: g.y, fx: S.player.x, fy: S.player.y, walk: true, leave: false, t: 0 };
}
function agentStep(dt) {
  if (!agent) return;
  if (bot || ended) { agent = null; return; }
  const a = agent, g = ctx.map.gate, tx = a.leave ? g.x : S.player.x, ty = a.leave ? g.y : S.player.y, dx = tx - a.x, dy = ty - a.y, d = Math.hypot(dx, dy), near = a.leave ? 0.6 : 2.3;
  a.fx = tx; a.fy = ty; a.t += dt;
  if (d > near + 0.01) { const s = Math.min(d - near, dt * (a.t > 4 && !a.leave ? 40 : 11)); a.x += dx / d * s; a.y += dy / d * s; a.walk = true; return; }
  a.walk = false;
  if (a.leave) { agent = null; return; }
  if (!Object.keys(S.pools).length) { a.leave = true; return; }   // nothing left to hand over
  if (keptUnread() && a.t < 15) return;                             // a list over the line would hide where your course is saved, and what the night changed
  if (!document.querySelector('.veil.on')) { openCrew({ mode: 'agent', i: 0, hired: 0, ok: false }); analytics.track('agent_list', { no: S.no }); }
}
let worked = [];    // the jobs filled while yesterday was still on: those hires have had their first day
let morning = [];   // what the night brought, for Your course: [what, how much]
function begin() {
  course = store.course(); courseKey = keyOf(course);
  if ((course.land || 'home') !== map.land) { moveTo(course.land); return; }   // the other club is another piece of ground
  ctx = makeCtx(course, cfg, map); ctx.fx = fx;
  /* a day this device was in the middle of picks up where it was (store.keepDay): same course, same day */
  const kept = store.dayOf(), back = kept && kept.seed === course.seed && kept.no === course.shiftsFiled + 1 ? resume(course, kept.log, kept.tick, cfg, map) : null;
  if (back) { S = back.S; ctx = back.ctx; ctx.fx = fx; } else { S = startShift(course, cfg, map); store.dropDay(); }
  keptAt = S.tick; keptLog = S.log.length;
  acc = 0; ended = false; goalKey = ''; goalAt = ''; stickH = sentH = -1; bot = null; pin = errand = wanted = null; trip = asked = ''; cardFor = null; standing = null; standT = 0; sitOff = false; tip = null; nightAt = '';
  hide('place');
  if (R) { R.setHelpers(stations, looksOf, netOf, crewWork, trapsOf, sigName, shopNow, lessonsNow); R.rebuild(S, ctx); R.snapshot(S); }
  $('dayLabel').textContent = 'Day ' + S.no;
  hide('results'); lookAt = null;
  /* an old course on its first morning with three steps (sim.js toSteps): one line, said once */
  const over = course.news, moved = over ? (over.merged ? (over.steps ? 'Training and upgrades have' : 'Upgrades have') + ' fewer, bigger steps now. ' : over.steps ? 'Training has three steps now. ' : '') + (over.gone ? 'The ' + cfg.economy.training.was.job + ' has retired. ' : '') + (over.back ? money(over.back) + ' came back to you.' : '') : '';
  hush();
  /* WHAT THE NIGHT BROUGHT is kept on Your course, behind the one button. The line says the day, its event and a hole that opens. */
  morning = [S.tally.gate ? ['At the gates', money(S.tally.gate)] : 0, S.tally.dues ? [some(S.members, 'member', 'members') + ' paid', money(S.tally.dues)] : 0, S.tally.events ? ['Private event', money(S.tally.events)] : 0, S.full > 0 ? ['Found no tee time', some(S.full, 'group', 'groups')] : 0].concat(newPlaces().map(t => [t, ''])).filter(Boolean);
  if (back) tell('Day ' + S.no + '. Picked up where you left off.', 3000, 'day');
  else if (!bot) {
    play('dawn');
    if (S.no > 1) tell('Day ' + S.no + '. Earn ' + money(S.goal) + '.' + (S.cash > 0 ? ' Your ' + money(S.cash) + ' is in the bank.' : ''), 2200, 'day');   // on day one the line goes straight to the golfers on their way
    if (S.event) tell(S.champ ? CHAMP_DAY : EVENT[S.event][1], 2800, 'day');
    if (stepped === S.tier) { const o = opensAt(cfg, stepped).find(v => v.at), at = o && cfg.economy.places[o.at].name, hole = o && /^hole_/.test(o.at);   // the chapter, and one thing to go and see
      tell(cfg.economy.tiers[stepped].name + ' from today.' + (o ? ' Go and see ' + (hole ? at : 'the ' + o.name + (at === o.name ? '' : ' at the ' + at)) + '.' : ''), 3000, 'good', TODAY); }
    if (opened.length) tell('Hole ' + opened.join(' and ') + (opened.length > 1 ? ' are' : ' is') + ' open.', 2600, 'good', TODAY);
    if (sigNew) tell(sigNew + ' is open. Golfers pay ' + cfg.economy.signature.pays + ' times as much for hole ' + S.sig.own[S.sig.own.length - 1] + '.', 3000, 'good', TODAY);
    if (S.shut) tell('Hole ' + S.shut + ' is closed. ' + reopens(), 2800, 'day', TODAY);
    if (milesIn) tell(milesIn, 2800, 'good', TODAY);   // it is in the cash this morning, and nothing had said where it came from
    if (moved) tell(moved, 3000, 'good', TODAY);
    /* somebody's first morning: one passing line, whoever it is (they walk in at the gate: crew.js) */
    const first = Object.keys(S.staff).filter(r => S.staff[r] && S.crew[r] && S.no > 1 && !(course.work && course.work[r]) && !worked.includes(r));   // (hired in the morning, they started that day)
    if (first.length) tell(first.length > 1 ? first.length + ' new hires start today.' : S.crew[first[0]].name + ' starts today as your ' + cfg.economy.staff[first[0]].name + '.', 2200, 'day');
  }
  opened = []; sigNew = stepped = milesIn = ''; worked = [];
  analytics.track('shift_start', { no: S.no });
  agentArrive();
  /* A DAY PICKED UP AFTER ITS CLOSE is back where it was: on its result until that has been read (dayRead, kept with the day), and after that in the evening, with the same advice */
  dayRead = !!(back && kept.read);
  if (back && S.phase === 'after') { if (dayRead) tip = S.event === 'tourney' ? null : lessonOfDay(); else setTimeout(() => { if (S === back.S && S.phase === 'after' && !ended && !dayRead) closed(); }, 0); }
  hud(true); prices();   // last night's prices are gone before the morning is drawn
  if (homeUp()) paintHome();   // the account's course can land while the home screen is up
  if (stack.length) { if (front() === 'crew') backOne(); else PAINT[front()](); }   // or while a page is
}
/* THE DAY'S CARD comes up when the course closes: the last group is in and the numbers are final.
   From it the player walks the course after hours, or goes straight to the next day. */
function dayCard() {
  const end = endShift(S, ctx, course), r = end.result;
  const ds = Math.round((r.stars - r.stars0) * 100) / 100;
  $('resTitle').textContent = 'Day ' + r.no + (r.goalMet ? ' won' : ' lost');
  cancelAnimationFrame(rollT); $('resCash').textContent = money(r.cash); $('resGoal').textContent = 'Goal ' + money(r.goal) + (r.goalMet ? ' \u2713' : ''); $('resGoal').setAttribute('aria-label', 'Goal ' + money(r.goal) + (r.goalMet ? ', met' : ', missed'));
  $('resFill').style.width = Math.min(100, r.goal ? r.cash / r.goal * 100 : 100) + '%'; $('resFill').classList.toggle('met', r.goalMet);
  { const t = nextGoal(end), el = $('resNextGoal'); el.textContent = t; el.hidden = !t; }
  /* why groups walked off, up here with the result and not only under the fold */
  { const why = $('resWhy'), n = { counter: 0, tee: 0, course: 0 }; for (const v of S.notes) if (n[v.why] !== undefined) n[v.why]++;
    const bits = [n.counter && n.counter + ' at the counter', n.tee && n.tee + ' waiting to tee off', n.course && n.course + ' out on the course'].filter(Boolean);
    why.hidden = !r.walkOffs; why.textContent = (r.walkOffs === 1 ? '1 group walked off' : r.walkOffs + ' groups walked off') + (bits.length ? ': ' + bits.join(', ') + '.' : '.'); }
  if (r.event) { const w = $('resWhy'); w.textContent = EVENT[r.event][0] + ' today.' + (r.walkOffs ? ' ' + w.textContent : ''); w.hidden = false; }
  /* the rating as five stars that land one after another: full, half or empty (the number is in its tile below) */
  { const row = $('resStars'); row.textContent = ''; for (let i = 0; i < 5; i++) { const st = document.createElement('i'); st.className = r.stars >= i + 0.75 ? 'on' : r.stars >= i + 0.25 ? 'half' : ''; st.style.animationDelay = (0.3 + i * 0.13) + 's'; row.append(st); } }
  /* THE TOWN: tomorrow's paper about today, and a scene when the day reached a milestone (story.js) */
  const here = hereAfter(end);   // this club tonight, even on a night you travel (end.course is then the other one)
  const paper = paperOf(course, here, r, cfg, castOf);
  $('paperHead').textContent = paper.head; $('paperSub').textContent = paper.sub;
  const scene = $('resScene'); scene.textContent = '';
  for (const b of beatsOf(course, here, r, cfg)) {
    const el = document.createElement('div'), who = document.createElement('b'), face = document.createElement('span');
    el.className = 'beat'; face.className = 'face'; face.textContent = b.who.replace(/^Mayor /, '')[0];
    { const T = cfg.townsfolk, t = b.who === cfg.rival.owner ? T.chip : /^Mayor /.test(b.who) ? T.mayor : T.walt, url = R && R.portrait ? R.portrait(t.look, false, 112) : '';   /* the town has faces too */
      if (url) { const im = document.createElement('img'); im.src = url; im.alt = ''; face.textContent = ''; face.append(im); } } if (b.who === cfg.rival.owner) el.classList.add('rival'); who.textContent = b.who;
    el.append(face, who); for (const l of b.lines) { const p = document.createElement('p'); p.textContent = l; el.append(p); }
    scene.append(el);
  }
  /* RECORDS AND TROPHIES the day broke or earned, and the day's situation, how it went */
  const rb = $('resRec'); rb.textContent = '';
  if (r.sit && r.sit.pick >= 0) { const x = situationOf(cfg, r.sit.id); if (x) { const p = document.createElement('p'); p.className = 'sit'; p.textContent = fill(x.choices[r.sit.pick].say, r.sit); rb.append(p); } }
  { const a = recordsOf(course.records), b = end.course.records, n = String(S.open.length), lines = [];
    if (b.low[n] && b.low[n] !== a.low[n]) lines.push('Course record: ' + b.low[n] + ' on ' + n + ' holes.');
    if (b.cash > a.cash && a.cash > 0) lines.push('Best day yet: ' + money(b.cash) + '.');
    if (b.best > a.best && b.best >= 2) lines.push('Longest run: ' + b.best + ' won days in a row.');
    const had = trophiesOf(a, r.no - 1, cfg);
    for (const id of trophiesOf(b, r.no, cfg)) if (!had.includes(id)) lines.push('Trophy: ' + cfg.trophies.find(t => t.id === id).name + '.');
    if (r.season) lines.push('Season ' + r.season.n + ': ' + r.season.avg.toFixed(2) + ' stars. ' + (r.season.won ? 'Course of the Year! ' : 'Course of the Year needed ' + r.season.bar.toFixed(1) + '. ') + money(r.season.prize) + '.');
    for (const id of r.miles || []) { const m = cfg.milestones.list.find(x => x.id === id); lines.push('Milestone: ' + m.name + '. ' + money(m.reward) + '.'); }
    for (const l of lines) { const p = document.createElement('p'); p.textContent = l; rb.append(p); } }
  /* THE OTHER CLUB: what it sent today, and where tomorrow starts */
  { const cb = $('resClub'); cb.textContent = ''; const a = r.away;
    const line = t => { const p = document.createElement('p'); p.textContent = t; cb.append(p); };
    if (a && !a.idle) line(a.managed ? landName(a.land) + ': your manager sends ' + money(a.income) + '. It arrives in the morning.' : landName(a.land) + ' has no manager. It sends ' + money(a.income) + ' in the morning. Its rating slipped to ' + a.stars.toFixed(2) + '.');
    if (r.opened2) line(landName(r.opened2) + ' is yours. One Legacy star.');
    if (owns2() && !ended) cb.append(travelBtn(() => { dayCard(); })); }
  { const fb = $('resFee'); fb.textContent = ''; if (feeOpen() && !ended && !S.travel) fb.append(feeBox(() => { const y = $('results').firstElementChild.scrollTop; dayCard(); $('results').firstElementChild.scrollTop = y; })); }
  /* A TOURNAMENT DAY: the top of the leaderboard, to par */
  const lb = $('resBoard'); lb.textContent = '';
  if (r.tourney) {
    const h = document.createElement('h3'); h.textContent = r.tourney.name; lb.append(h);
    if (r.tourney.champ) { const k = r.tourney.champ, p = document.createElement('p'); p.className = 'champ';
      p.textContent = k.great ? 'A Championship to remember. ' + k.avg.toFixed(2) + ' stars. The tour pays ' + money(k.bonus) + '.' : k.avg.toFixed(2) + ' stars on the day. The tour wanted ' + cfg.championship.great + '.'; lb.append(p); }
    r.tourney.board.forEach((x, i) => {
      const row = document.createElement('p'), d = x.score - r.tourney.par;
      const pos = document.createElement('b'), nm = document.createElement('span'), sc = document.createElement('i');
      pos.textContent = String(i + 1); nm.textContent = x.name; sc.textContent = x.score + ' (' + (d === 0 ? 'E' : d > 0 ? '+' + d : String(d)) + ')';
      if (x.reg) row.className = 'reg'; row.append(pos, nm, sc); lb.append(row);
    });
  }
  /* THE DAY IN TILES: three big ones (cash, rounds, stars) that count up, then the rest */
  const rows = [['Cash earned', money(r.cash), r.cash, money], ['Rounds played', r.rounds, r.rounds, v => v], ['Star rating', r.stars.toFixed(2), 0, null, (ds >= 0 ? '+' : '') + ds.toFixed(2)],
    feeFact(), ['Average round', r.rounds ? minSec(r.avgRoundS) : '-'], ['Tips', money(r.tips)], ['Goal bonus', r.goalMet ? money(r.bonus) : '-'], ['Golfers', r.golfers], ['Lowest round', r.low || '-'], ['Walk offs', r.walkOffs]].concat(r.members || r.members0 ? [['Members', r.members + (r.members !== r.members0 ? ' (' + (r.members > r.members0 ? '+' : '') + (r.members - r.members0) + ')' : '')], ['Dues', money(r.dues)]] : []).concat(r.gate ? [['Gate', money(r.gate)]] : []).concat(r.events ? [['Pavilion event', money(r.events)]] : []);
  const box = $('resRows'); box.textContent = '';
  rows.forEach(([k, v, n, fmt, delta], i) => {
    const t = document.createElement('div'), a = document.createElement('span'), b = document.createElement('span');
    t.className = 'tile' + (i < 3 ? ' hero' : ''); t.style.animationDelay = (i * 0.05) + 's';
    a.className = 'k'; a.textContent = k; b.className = 'v'; b.textContent = v; t.append(b, a);
    if (delta) { const d = document.createElement('i'); d.className = ds >= 0 ? 'up' : 'down'; d.textContent = delta; b.append(' ', d); }
    if (fmt && n > 0) { const t0 = performance.now() + 250; const tick = now => { const q = Math.max(0, Math.min(1, (now - t0) / 700)), e = 1 - Math.pow(1 - q, 3); b.textContent = fmt(Math.round(n * e)); if (q < 1) requestAnimationFrame(tick); else b.textContent = v; }; b.textContent = fmt(0); requestAnimationFrame(tick); }
    box.append(t);
  });
  /* WHAT THE CARTS DID TODAY, in one line: who rode, how much sooner they were round, what they paid, who found no time */
  { const el = $('resCarts'); el.hidden = !r.rounds || !(r.carts || r.full > 0);
    el.textContent = 'Carts: ' + r.rode + ' of ' + some(r.rounds, 'group', 'groups') + ' rode' + (r.rentals ? ' and paid ' + money(r.rentals) : '') + '. '
      + (r.rode && r.walkedS > r.rodeS ? 'They finished ' + Math.round(r.walkedS - r.rodeS) + ' seconds sooner than the walkers. ' : '')
      + (r.led ? some(r.led, 'group', 'groups') + ' had a caddie and tipped for it. ' : '')
      + (r.full > 0 ? fullSay(r.full) : ''); if (!r.carts) el.textContent = fullSay(r.full); }
  /* WHAT TRAFFIC DID TO THE GREENS, in one line, on a day it mattered (config economy.turf.say) */
  { const el = $('resGreens'), g = r.greens; el.hidden = !(g.wore >= cfg.economy.turf.say || g.rough || g.shy) || !r.rounds;
    el.textContent = 'Greens: ' + some(Math.round(g.golfers), 'golfer', 'golfers') + ' wore each one down ' + some(Math.round(g.wore), 'point', 'points') + '. ' + (g.mended >= 1 ? 'Your crew mended ' + Math.round(g.mended) + '. ' : '')
      + 'They closed at ' + Math.round(g.close) + '.' + (g.rough && dawnAsked === S.no ? ' ' + (g.rough === 1 ? '1 was' : g.rough + ' were') + ' not cut at dawn.' : '') + (g.shy ? ' ' + some(g.shy, 'group', 'groups') + " did not show up after last night's greens." : ''); }
  /* WHAT THE LESSONS DID, in the sim's own counts */
  { const el = $('resTaught'); el.hidden = !r.pupils; el.className = r.duds > 1 ? 'bad' : ''; el.textContent = r.pupils ? 'Lessons: ' + some(r.pupils, 'pupil', 'pupils') + ' paid ' + money(r.lessons) + '. ' + (r.duds ? r.duds + (r.duds === 1 ? ' said it was' : ' said the lesson was') + ' no help.' : 'They all liked it.') : ''; }
  /* what they said: the worst reviews of the day first, and the best one last */
  const said = $('resSaid'), notes = S.notes.slice().sort((a, b) => a.stars - b.stars || a.id - b.id), pickN = notes.length > 4 ? notes.slice(0, 3).concat(notes[notes.length - 1]) : notes;
  said.textContent = '';
  for (const n of pickN) {
    const li = document.createElement('p'), st = document.createElement('b'); li.className = n.stars < 2.5 ? 'bad' : n.stars >= 4 ? 'good' : '';
    st.textContent = n.stars.toFixed(1) + ' \u2605'; li.append(st, ' ' + whoOf(n) + ': ' + saidOf(n)); said.append(li);
  }
  $('resSaidHead').style.display = pickN.length ? '' : 'none';
  /* YOUR REGULARS: who you met, how their round went, a story when a visit has one, who is sitting out */
  const reg = $('resReg'); reg.textContent = '';
  for (const e of r.regs || []) {
    const c = castOf(cfg, e.id), li = document.createElement('p'), who = document.createElement('b');
    who.textContent = c.name; li.className = e.ev === 'sad' || e.ev === 'away' ? 'bad' : e.ev === 'happy' ? 'good' : e.ev === 'arc' || e.ev === 'hi' || e.ev === 'joined' ? 'story' : '';
    const RG = cfg.regulars, text = e.ev === 'hi' ? 'stopped to chat after the round. "' + c.hi + ' ' + (e.good ? RG.meet.good : RG.meet.bad) + '"'
      : e.ev === 'joined' ? 'is a regular now. "' + RG.joined + '"' : e.ev === 'happy' ? '"' + c.happy + '"' : e.ev === 'sad' ? '"' + c.sad + '"'
      : e.ev === 'arc' ? c.arc[e.n] : e.ev === 'away' ? 'Sitting out the next ' + cfg.regulars.love.awayDays + ' days.' : 'Back to give you another shot.';
    { const feel = e.ev === 'sad' || e.ev === 'away' || (e.ev === 'hi' && !e.good) ? -1 : e.ev === 'happy' || e.ev === 'joined' || e.ev === 'hi' ? 1 : 0;   /* the face they left with */
      const url = R && R.portrait ? R.portrait(c.look | 0, false, 112, false, feel) : ''; if (url) { const im = document.createElement('img'); im.src = url; im.alt = ''; li.append(im); } }
    if (e.ev === 'arc') li.append(text); else li.append(who, ' ' + text);   // a story line names them itself
    reg.append(li);
  }
  $('resRegHead').style.display = reg.childNodes.length ? '' : 'none';
  /* THE FRONT OF THE CARD: one thing to put right tonight, and what the money can do. How many firsts are folded away is said on the fold. */
  tip = ended || r.tourney ? null : lessonOfDay();   // a tournament's own line is the one the card has room for
  { const why = r.goalMet ? null : whyLost(), el = $('resCause'); el.hidden = !why || !!(tip && tip.why === why.why); el.textContent = why ? why.text : '';
    if (r.tourney) { const fell = slidSay(r); el.textContent = tourneySay(r) + (why && why.why !== 'few' && !(fell && fell.why === why.why) ? ' ' + why.text : '') + (fell ? ' ' + fell.text : ''); el.hidden = false; }
    if (r.shut) { el.textContent = (el.hidden ? '' : why.text + ' ') + (why && why.why === 'shut' && !el.hidden ? (opensOn(S) > S.no + 1 ? 'It opens on day ' + opensOn(S) + '.' : 'It opens tomorrow.') : opensOn(S) > S.no + 1 ? 'Hole ' + r.shut + ' is closed until day ' + opensOn(S) + '.' : 'Hole ' + r.shut + ' opens tomorrow.'); el.classList.toggle('calm', el.hidden); el.hidden = false; } else el.classList.toggle('calm', !!r.tourney && r.goalMet); }   // a lesson about the same thing has said it already
  /* and the one answer under it, the very one the line, the prices and Build give (nextBest): the lesson's own when there is one, and with nothing to put right, tonight's best */
  { const n = nextBest(); led = ended || r.tourney ? null : tip ? (tip.be && !tip.buy && n.buy ? Object.assign({}, tip, { text: tip.text + ' Tonight: ' + small(doSay(n.buy)) }) : tip) : n.buy ? { key: 'next', n: 0, text: 'Best tonight: ' + small(doSay(n.buy)) } : n.text ? { key: 'next', n: 0, text: n.text } : null;
    $('resLesson').hidden = !led; $('resLesson').textContent = led ? led.text : ''; $('resNext').textContent = (n.buy || n.fee) && toSave(n) ? thenSave(n.big) : ''; }
  const bad = alsoBad([tip && tip.why, r.goalMet ? '' : (whyLost() || {}).why]); $('resBad').hidden = !bad; $('resBad').textContent = bad ? bad.text : '';
  /* sales lost at the Halfway House, on the front when it is the lesson, what cost the day or the worst of the rest, and here whenever it is not */
  if (halfwayLost(S, cfg).n && !(tip && tip.why === 'halfway') && !(bad && bad.why === 'halfway') && !($('resCause').textContent.includes('Halfway House'))) { const w = $('resWhy'); w.textContent = (w.hidden ? '' : w.textContent + ' ') + COMPLAINT.halfway(); w.hidden = false; }
  { const spend = !ended && canSpend(), a = $('afterBtn'), n = $('nextDay'); a.textContent = spend ? 'Spend ' + money(S.cash) : 'Look round'; a.classList.toggle('plain', !spend); n.classList.toggle('plain', spend); }
  { const k = $('resRec').querySelectorAll('p:not(.sit)').length + $('resScene').childNodes.length; $('wholeN').textContent = k ? k + ' new' : ''; }
}
/* GROUPS WITH NO TEE TIME, and the fee named when it is what brought them: at the usual one fewer would have been turned away */
function fullSay(n) { const p = cfg.price.steps[cfg.price.std + S.price], usual = Math.max(0, Math.round(wantedOf(S) / p.book) - S.sheet.cap); return some(n, 'group', 'groups') + ' found no tee time' + (S.price < 0 && n > usual ? ' at the ' + p.name + ' fee.' : '.'); }
/* TOMORROW'S GOAL, in one line, when it is not today's: the sim's own number, off tomorrow set up the way the night would leave it now (the words: story.js goalSay) */
function nextGoal(end) {
  const r = end.result; if (ended || r.travel) return '';
  return goalSay(startShift(end.course, cfg, map, true), r, recordsOf(course.records).streak, cfg);
}
/* ONE LESSON, OR NONE (the owner's rule, 2026-12-22): what cost the most today, in stars and in money, and the thing you can do about
   it THIS EVENING. Every complaint is read off the day's own reviews, and its cost is the share of the day's stars and of the
   goal it took. It is only a lesson if its fix is open to you tonight and you can pay for it, with what is promised to a hire
   put by. Tap it and it takes you there. With nothing you can act on, nothing is said. */
let tip = null, led = null;   // led: what the front of the card says, the lesson or tonight's best
const FIX = { counter: ['clerk', 'shop'], wait: ['clerk', 'shop'], tee: ['starter'], pace: ['cart_barn', 'driver', 'practice'], course: ['cart_barn', 'driver', 'practice'],
  greens: ['greenskeeper', 'shed', 'irrigation', 'fleet'], shy: ['greenskeeper', 'shed', 'irrigation', 'fleet'], keys: ['attendant'], snack: ['cook'], halfway: ['grill'], price: ['fee'], full: ['cart_barn'], lesson: ['teacher'], shop: ['seller'], putter: ['putter'], pro: ['pro'] };
const COMPLAINT = { counter: n => n + ' left before check in.', tee: n => n + ' got tired of waiting to tee off and left.', course: n => n + ' got tired of waiting on the course and left.', wait: n => n + (slowAt() === 'starter' ? ' waited too long on the first tee.' : ' waited too long to check in.'),
  pace: n => n + ' said it was slow out there.', greens: n => n + ' said the greens were shaggy.', keys: n => n + ' got no cart keys.', snack: n => n + ' got no snack.', halfway: () => { const h = halfwayLost(S, cfg); return some(h.n, 'group', 'groups') + ' gave up at the Halfway House. You lost ' + money(h.cash) + ' in sales.'; }, price: n => n + ' said it cost too much.', full: () => fullSay(S.full), shy: n => n + " stayed away after last night's greens.",
  lesson: () => some(S.tally.duds, 'pupil', 'pupils') + ' said the lesson was no help.', shop: () => some(S.tally.golfers, 'golfer', 'golfers') + ' found nobody in the shop.', putter: () => 'Nobody gives putting lessons.', pro: () => 'Nobody gives lessons at the range.' };
/* WHERE THE WAITING WAS, for the groups whose review was about it: at the counter or on the first tee, in the sim's own seconds of each. (A slow starter was once put right
   with a better Pro Shop, which only makes check in quicker) */
function slowAt() { let c = 0, t = 0; for (const n of S.notes) if (n.why === 'wait') { const g = S.groups[n.id - 1]; if (g) { c += g.wc; t += g.wt; } } return c >= t ? 'clerk' : 'starter'; }
const fixesOf = why => (why === 'wait' && slowAt() === 'starter' ? ['starter'] : FIX[why]);
/* the item a lesson's advice is about, as the evening finds it again (nextBest): its kind, its id and the step it was on */
const buyOf = it => ({ kind: it.kind, id: it.id, level: it.level | 0, raw: !!it.raw, replaces: !!it.replaces });
/* A PURCHASE AS AN ORDER, the same words wherever it is advised: the result, the line and Build */
const small = t => t[0].toLowerCase() + t.slice(1);
function doSay(it) {
  const $ = ', ' + money(it.cost) + '.', h = it.kind === 'post' || it.kind === 'cand' ? (it.replaces ? 'a better ' : /^[AEIOU]/.test(it.job) ? 'an ' : 'a ') + it.job : '';
  return it.kind === 'train' ? 'Train ' + firstName(it.id) + ' for ' + money(it.cost) + '.' : it.kind === 'post' ? 'Advertise for ' + h + $ : it.kind === 'cand' ? 'Hire ' + h + '.' : it.kind === 'tier' ? it.name + $ : it.kind === 'land' ? 'Buy a second club' + $ : it.kind === 'champ' ? it.name + $
    : it.kind === 'sig' ? 'Rebuild hole ' + it.hole + ' as a signature hole' + $ : it.kind === 'clear' ? 'Clear the ' + it.name.replace(/^Clear (the )?/, '').toLowerCase() + $ : it.kind === 'build' ? 'Build ' + (it.layout ? 'Hole ' + it.hole : theOf(it.name)) + $ : it.id === 'go' ? 'Get around faster' + $ : 'Level up ' + theOf(it.name) + $;
}
/* what the money is for after tonight's buy, with no sum: tonight's buy will have moved it */
const thenSave = big => 'Then save ' + saveSay(big.it, 1, 0).replace(/^\$1 more (and [\d.]+ stars )?/, '');
function fixFor(f) {
  if (f === 'fee') { const now = feeOpen() && !S.travel ? priceList(S, ctx).find(x => x.on) : null; return now && now.step > 0 ? { say: 'Set a lower fee at the Pro Shop.', pid: 'shop', fee: true } : null; }
  const owe = owedOf(S, ctx);
  if (f === 'teacher') { const k = S.taughtBad[1] > S.taughtBad[0] ? 1 : 0, role = TEACH[k]; if (!S.staff[role]) return null;
    const j = staffRoster(S, ctx).find(v => v.role === role) || { items: [] }, t = j.items.find(i => i.kind === 'train'), pays = t && t.can && t.cost + owe <= S.cash; if (pays) return { say: doSay(t), staff: true, buy: buyOf(t) };
    const ad = !S.posts[role] && !S.pools[role] && j.items.find(i => i.kind === 'post' && i.can && i.cost + owe + asksOf(S, ctx, role, i.id.slice(role.length + 1)) <= S.cash); return t && !t.done ? null : ad ? { say: doSay(ad), staff: true, buy: buyOf(ad) } : null; }
  if (cfg.economy.staff[f]) {
    const j = staffRoster(S, ctx).find(v => v.role === f), name = cfg.economy.staff[f].name; if (!j || j.hidden || !j.open) return null;
    if (S.pools[f]) { const c = j.items.find(i => i.kind === 'cand' && i.can && !i.choice); return c ? { say: doSay(c), staff: true, buy: buyOf(c) } : null; }
    if (S.posts[f]) return null;                                                        // on the way already
    if (S.staff[f]) { const t = j.items.find(i => i.kind === 'train'); return t && t.can && t.cost + owe <= S.cash ? { say: doSay(t), staff: true, buy: buyOf(t) }
      : t && t.done && S.crew[f] && topOf(S.crew[f], cfg) < STEPS.length ? j.items.filter(i => i.kind === 'post' && i.can && i.cost + owe + asksOf(S, ctx, f, i.id.slice(f.length + 1)) <= S.cash).slice(0, 1).map(i => ({ say: firstName(f) + ' can go no further. ' + doSay(i), staff: true, buy: buyOf(i) }))[0] || null : null; }
    const ad = j.items.find(i => i.kind === 'post' && i.can && i.cost + owe + asksOf(S, ctx, f, i.id.slice(f.length + 1)) <= S.cash); return ad ? { say: doSay(ad), staff: true, buy: buyOf(ad) } : null;
  }
  if (!shown(S, cfg, f)) return null;
  const card = placeCard(S, ctx, f, true), it = mainOf(card); if (!it || !it.can || it.cost + owe > S.cash) return null;
  if (f === 'cart_barn') { const l = it.kind === 'build' ? 0 : it.level, a = cartsAt(S, ctx, l), b = cartsAt(S, ctx, l + 1); if (Math.round(a.roundS) <= Math.round(b.roundS) && a.cap >= b.cap) return null; }   // only if it would help
  return { say: doSay(it), pid: f, it, buy: buyOf(it) };
}
/* NOBODY WAS AT THE STATION: a group gives up at the counter, on the tee, at the barn or at the shack only when no one serves it, so for a job
   nobody holds the advice is to be there, or to hire for it. `can` is when tonight's cash sees that hire through (the ad, and the least
   anybody from it will ask). Null when the job is filled: then it is a matter of speed, and FIX has the answer. */
const POST = { clerk: 'Be at the counter', starter: 'Be at the tee', attendant: 'Be at the barn', cook: 'Be at the Snack Shack', grill: 'Be there' }, UNMANNED = { counter: 'clerk', tee: 'starter', keys: 'attendant', snack: 'cook', halfway: 'grill' };
function beThere(why) {
  let role = UNMANNED[why];
  if (why === 'wait') role = slowAt();
  if (!role || S.staff[role]) return null;
  const name = cfg.economy.staff[role].name, hire = fixFor(role), be = POST[role], out = S.posts[role] || S.pools[role];
  return { say: be + (hire ? (S.pools[role] ? ', or hire a ' : ', or advertise for a ') + name + '.' : out ? ' until your ' + name + ' starts.' : ', or save up for a ' + name + '.'), staff: !!hire, be: true, buy: hire && hire.buy };
}
/* TONIGHT'S ONE ANSWER, for the result, the line, the prices and Build: the sim's (sim.js nextBest), with what the day's lesson asks for put to it. Once the result said train Dot while Build
   said Hole 1. Nothing on this page picks for itself. A dear fee to bring down is free, so it is said first, until it has been. `pid`: the place to walk to, and '' for the Staff page */
let bestAt = '', bestIs = null;
function nextBest() {
  const evening = S.phase === 'after' && !ended, at = [S.seed, S.phase, S.cash, S.log.length, S.pending.length, S.priceNext, Object.values(S.pads).filter(p => p.st === 'done').length, tip ? tip.key : ''].join(); if (at === bestAt && bestIs) return bestIs;
  const n = bestOf(S, ctx, evening && tip ? tip.buy : null), fee = evening && tip && tip.fee && S.priceNext >= S.price && S.price > 0, it = fee ? null : n.buy, keep = evening ? Math.min(S.cash, owedOf(S, ctx)) : 0; bestAt = at;   // keep: promised to a hire on the way, so the line says where it went
  return (bestIs = { buy: it, big: n.big, tip: n.tip || !!fee, fee: !!fee, staff: !!it && !!STAFF_KIND[it.kind], pid: fee ? 'shop' : it && !STAFF_KIND[it.kind] ? it.pid : '', text: fee ? tip.say : it ? doSay(it) : keep > 0 ? 'Keep ' + money(keep) + ' for your new hire.' : toSave(n) ? saveFor(n.big) : '', keep });
}
/* a loss worth leading with: a share of what the day took (config economy.advice). $29 of sales led a $12,483 day (a tester, 2026-12-26) */
const matters = cash => cash >= cfg.economy.advice.matters * Math.max(1, S.tally.fees - S.tally.refunds + S.tally.tips + S.tally.extras);
/* WHAT ELSE WENT WRONG: poor lessons or sales lost at the Halfway House, whichever cost more, when the lesson and the lost day's reason are about something
   else. They were only said inside The whole day (a tester, 2026-12-25). Only what happened: what to do tonight is one answer, and the line above has it. */
function alsoBad(said) {
  const lost = lossOf(S, ctx), cost = w => { const l = lost.find(v => v.why === w); return l ? l.cost : 0; }, list = [];
  if (S.tally.duds > 1) list.push({ why: 'lesson', text: COMPLAINT.lesson() });
  if (matters(halfwayLost(S, cfg).cash)) list.push({ why: 'halfway', text: COMPLAINT.halfway() });
  return list.filter(v => !said.includes(v.why)).sort((a, b) => cost(b.why) - cost(a.why))[0] || null;
}
function lessonOfDay() {
  const by = {}, fee = S.entry || feeOf(S, ctx), add = (why, stars, cash) => { const b = by[why] || (by[why] = { n: 0, stars: 0, cash: 0 }); b.n++; b.stars += stars; b.cash += cash; };
  for (const n of S.notes) if (FIX[n.why]) add(n.why, 5 - n.stars, n.why === 'counter' || n.why === 'tee' || n.why === 'course' ? fee * n.size : 0);
  { const h = halfwayLost(S, cfg); if (h.n) { const b = by.halfway || (by.halfway = { stars: 0 }); b.n = h.n; b.cash = h.cash; } }   // every group that gave up there, whatever it said of the rest of the day
  if (S.tally.duds > 1) by.lesson = { n: S.tally.duds, stars: S.tally.duds * cfg.pro.bad * 4, cash: 0 };   // pupils speak for themselves, whatever the rest of their group thought
  if (!shopBy(S) && S.tally.golfers) by.shop = { n: S.tally.golfers, stars: 0, cash: S.tally.golfers * cfg.economy.shop.base * cfg.economy.tiers[S.tierDay].fee };
  for (const r of TEACH) if (jobOpen(S, cfg, r) && !S.staff[r]) { const d = lessonDeal(S, cfg, r, { hcp: cfg.pro.maxHcp, cha: 3 }, 1); if (d.pupils) by[r] = { n: d.pupils, stars: 0, cash: d.pay }; }
  if (S.full > 0) { const size = S.notes.length ? S.notes.reduce((a, n) => a + n.size, 0) / S.notes.length : 2; by.full = { n: S.full, stars: 0, cash: S.full * size * fee }; }
  const heard = why => (by[why].stars > 0 && why !== 'halfway' && by[why].n >= cfg.economy.advice.groups) || matters(by[why].cash);   // one group's complaint is not a lesson, unless it cost real money
  const list = Object.keys(by).filter(heard).map(why => ({ why, n: by[why].n, cost: by[why].stars / (5 * Math.max(1, S.notes.length)) + by[why].cash / Math.max(1, S.goal) })).sort((a, b) => b.cost - a.cost);
  const all = [], gaps = ['shop'].concat(TEACH); for (const l of list) if (!gaps.includes(l.why)) for (const f of ['', ...fixesOf(l.why)]) { const x = f ? fixFor(f) : beThere(l.why); if (x) all.push(Object.assign({ why: l.why, n: l.n, key: f || 'be' + l.why, text: COMPLAINT[l.why](some(l.n, 'group', 'groups')) + ' ' + x.say }, x)); }
  /* nobody complained, and somebody at a station is still a trainee: the slowest of them is what to put right first */
  for (const f of ['clerk', 'starter']) { const x = isRaw(S, f) ? fixFor(f) : null; if (x) all.push(Object.assign({ why: 'raw', n: 0, key: f, text: firstName(f) + ' takes ' + Math.round(rawTakes(f)) + ' seconds a group. ' + x.say }, x)); }
  /* and last, a job nobody holds: it costs nothing but what it could bring */
  for (const l of list) if (gaps.includes(l.why)) { const x = fixFor(FIX[l.why][0]); if (x) all.push(Object.assign({ why: l.why, n: l.n, key: FIX[l.why][0], text: COMPLAINT[l.why]() + ' ' + x.say }, x)); }
  /* and only what holds up beside everything else the money could do (sim.js nextBest): a $90 shed for a few shaggy greens gives way to a kitchen that pays for itself */
  return turnOf(all.filter(x => !x.buy || bestOf(S, ctx, x.buy).tip));
}
/* THE SAME LESSON IS NOT SAID NIGHT AFTER NIGHT (a tester, 2026-12-24: one line on 7 of 14 results). One that was shown and not acted on gives way to the next
   biggest cause for LESSON_REST days, and with nothing else to say the card leads with tonight's best buy. Kept on this device: it is only words. */
const TOLD = 'rtc_lessons_v1', LESSON_REST = 3;
function turnOf(all) {
  if (!all.length) return null;
  let t = {}; try { t = JSON.parse(localStorage.getItem(TOLD)) || {}; } catch (e) { t = {}; } if (t.seed !== course.seed) t = { seed: course.seed, at: {} };
  const ago = x => (t.at[x.key] && t.at[x.key] !== S.no ? S.no - t.at[x.key] : 99), one = all.find(x => t.at[x.key] === S.no) || all.find(x => ago(x) > LESSON_REST || ago(x) < 0) || null; if (!one) return null;
  t.at[one.key] = S.no; try { localStorage.setItem(TOLD, JSON.stringify(t)); } catch (e) { /* said again tomorrow, then */ }
  return one;
}
/* A LOST DAY SAYS WHY, whether or not there is anything to buy for it: what cost it the most, off the sim's own counts (lossOf), and only
   with nothing at all to blame were there too few golfers. */
function whyLost() {
  const l = lossOf(S, ctx)[0], p = cfg.price.steps[cfg.price.std + S.price], fee = money(Math.round(feeOf(S, ctx))), off = pc0(cfg.economy.signature.off);
  if (!l) return { why: 'few', text: 'Too few golfers. Only ' + S.tally.golfers + ' played.' };
  const text = OFF_WHY[l.why] ? offSay(l.n, l.why) : COMPLAINT[l.why] ? COMPLAINT[l.why](some(l.n, 'group', 'groups'))
    : l.why === 'fee' ? (S.price > 0 ? 'The ' + p.name + ' fee, ' + fee + ', kept ' + some(l.n, 'group', 'groups') + ' away.' : 'The ' + p.name + ' fee, ' + fee + ', did not bring enough golfers.')
    : l.why === 'late' ? some(l.n, 'group was', 'groups were') + ' still out when the day ended.' : l.why === 'cut' ? 'You cut the fee today. Golfers paid less.'
    : l.why === 'sale' ? cfg.rival.short + ' ran a sale. About ' + some(l.n, 'group', 'groups') + ' went there.' : 'Hole ' + l.n + ' is closed. Rounds paid ' + off + ' less. Your goal was ' + off + ' lower too.';
  return { why: l.why === 'fee' && S.price > 0 ? 'price' : l.why, text: (S.event === 'rain' && l.why === 'greens' ? 'It rained. ' : S.event === 'heat' && OFF_WHY[l.why] ? 'It was hot. ' : '') + text };
}
/* THE FEE THAT WAS PLAYED, for the day's facts: the round at today's step, or what each golfer in a tournament's field paid */
const feeFact = () => (S.entry > 0 ? ['Entry fee', money(Math.round(S.entry * S.mods.fee))] : [(S.price ? cfg.price.steps[cfg.price.std + S.price].name + ' green' : 'Green') + ' fee', money(Math.round(feeOf(S, ctx)))]);
/* A TOURNAMENT DAY IN ONE LINE: who won, what the tournament brought, and the tour's bonus, made or missed and why */
function tourneySay(r) {
  const t = r.tourney, k = t.champ, w = t.board[0];
  return (w ? w.name + ' won ' + the(t.name) + '. ' : 'Nobody finished ' + the(t.name) + '. ') + (r.gate ? 'Entries and gates' : 'Entries') + ' paid ' + money(r.fees + r.gate) + '.'
    + (k ? k.great ? ' The ' + money(k.bonus) + ' bonus is yours too, for ' + k.avg.toFixed(2) + ' stars.' : ' No ' + money(tourneyPay(S, cfg, true, S.usual).bonus) + ' bonus: ' + k.avg.toFixed(2) + ' stars, and the tour wanted ' + cfg.championship.great + '.' : '');
}
/* A TOURNAMENT'S RATING, SLIDING (config economy.advice): every review counts for more, and the line said the crew had it all day while it fell from 4.7 to 3.5 (a tester, 2026-12-26). `sliding`: what most
   of the poor reviews are about, once the rating is that far under the morning's */
function sliding() {
  const A = cfg.economy.advice; if (S.event !== 'tourney' || S.notes.length < A.heard || S.stars > S.stars0 - A.slide) return null;
  const by = {}; for (const n of S.notes) if (n.why !== 'great' && COMPLAINT[n.why]) (by[n.why] = by[n.why] || { why: n.why, n: 0, cost: 0 }, by[n.why].n++, by[n.why].cost += 5 - n.stars);
  return Object.values(by).sort((a, b) => b.cost - a.cost)[0] || { why: '', n: 0 };
}
/* where the crowd is stood right now: the tee with the most groups on it, `n` of them or more */
function jam(n) { const at = {}; let best = 0; for (const g of S.groups) if (g.st === 'teeWait') { at[g.ord] = (at[g.ord] || 0) + 1; if (at[g.ord] >= n && (!best || at[g.ord] > at[best])) best = g.ord; } return best; }
const SLID = { wait: () => (slowAt() === 'starter' ? 'Groups wait too long on the first tee.' : 'Groups wait too long to check in.'), counter: () => 'Groups are leaving the counter.', tee: () => 'Groups are leaving the first tee.', greens: () => 'The greens are down to ' + Math.floor(greensNow(S).mean) + '.', keys: () => 'Groups got no cart keys.', snack: () => 'Groups got no snack.', halfway: () => 'Nobody serves the Halfway House.', price: () => 'They say it cost too much.', lesson: () => 'Lessons were no help.' };
/* and before the first of them is in to say so, what will cost it: a crowd on a tee, or shaggy greens */
function slideSay() { const s = sliding(); if (!s && S.event !== 'tourney') return ''; const o = jam(s ? 2 : cfg.economy.advice.jam), low = greensNow(S).mean;
  if (!s) return S.phase !== 'open' ? '' : o ? 'Groups are waiting at hole ' + o + '. That costs stars.' : low < cfg.mood.shaggy ? 'The greens are down to ' + Math.floor(low) + '. That costs stars.' : '';
  return 'Stars are down to ' + S.stars.toFixed(1) + '. ' + (SLID[s.why] ? SLID[s.why]() : o ? 'Groups are waiting at hole ' + o + '.' : s.why ? 'Play is slow out there.' : ''); }
function slidSay(r) { const s = r.stars <= r.stars0 - cfg.economy.advice.slide ? sliding() : null; return s ? { why: s.why, text: 'The rating fell from ' + r.stars0.toFixed(1) + ' to ' + r.stars.toFixed(1) + '.' + (s.why ? ' ' + COMPLAINT[s.why](some(s.n, 'group', 'groups')) : '') } : null; }
$('resLesson').addEventListener('click', () => {
  if (!led || ended) return; const n = nextBest(), be = tip && tip.be; $('afterBtn').click();
  if (n.staff || be) { openStaff(); return; }
  if (n.fee) { const at = ctx.map.places.shop; pin = { id: 'shop', name: cfg.economy.places.shop.name, x: at.x, y: at.y }; showWay(pin); return; }
  if (n.buy) findIt(n.buy);
});
$('wholeBtn').addEventListener('click', () => { const box = $('wholeDay'), b = $('wholeBtn'); box.hidden = !box.hidden; b.setAttribute('aria-expanded', String(!box.hidden));
  [...$('resRec').children].forEach((el, i) => { el.style.animationDelay = Math.min(i, 5) * 0.06 + 's'; });   // timed to the card's own opening (curtain), they left a hole here until their turn came: once the fold is open they come straight in
  if (!box.hidden) $('results').firstElementChild.scrollTop += b.getBoundingClientRect().top - $('results').firstElementChild.getBoundingClientRect().top - 12; });

/* THE DAY'S CARD PLAYS ITSELF IN: the stamp, the stars one by one, then the tune, and each record as it is read out. Its
   sounds are timed to the card's own animations (index.html). A player who asked for less motion hears the tune alone. */
/* the day's money climbs from nothing, its bar with it, and the bar turns green as it passes the goal. A tap on the card skips to the end. */
const ROLL_MS = 850; let rollT = 0, rollEnd = null;
function roll() {
  const cash = $('resCash'), fill = $('resFill'), v = S.tally.fees - S.tally.refunds + S.tally.tips + S.tally.extras, at = n => { cash.textContent = money(n); fill.style.width = Math.min(100, S.goal ? n / S.goal * 100 : 100) + '%'; fill.classList.toggle('met', n >= S.goal); };
  const t0 = performance.now() + 250; cancelAnimationFrame(rollT); rollEnd = () => { cancelAnimationFrame(rollT); rollEnd = null; at(v); };
  const tick = now => { const q = Math.max(0, Math.min(1, (now - t0) / ROLL_MS)); if (q === 1) { rollEnd(); return; } at(Math.round(v * (1 - Math.pow(1 - q, 3)))); rollT = requestAnimationFrame(tick); };
  at(0); rollT = requestAnimationFrame(tick);
}
$('results').addEventListener('pointerdown', () => { if (rollEnd) rollEnd(); });
let curtainT = [];
function curtain(won) {
  for (const t of curtainT) clearTimeout(t); curtainT = [];
  const up = $('results'), at = (ms, fn) => curtainT.push(setTimeout(() => { if (up.classList.contains('on')) fn(); }, ms));
  if (CALM || bot) { play(won ? 'win' : 'lose'); return; }
  roll(); const stars = [...$('resStars').children]; let n = 0;
  at(200, () => { play('stamp'); buzz(15); });
  stars.forEach((st, i) => { if (st.className) { n++; at(400 + i * 130, () => play('star', i)); } });
  const t1 = 520 + n * 130; at(t1, () => { play(won ? 'win' : 'lose'); if (won) { buzz([20, 60, 20, 60, 50]); const c = centre($('resStars'), F0); for (let i = 0; i < 26; i++) { const a = -Math.PI * (0.08 + 0.84 * i / 25); flyEl('conf p' + i % 5, c.x, c.y, c.x + Math.cos(a) * (90 + Math.random() * 90), c.y + 120 + Math.random() * 180, (i % 5) * 26, 1050 + Math.random() * 350); } } });
  [...$('resRec').children].slice(0, 5).forEach((p, i) => { p.style.animationDelay = (t1 + 300 + i * 260) / 1000 + 's'; if (p.className !== 'sit') at(t1 + 700 + i * 260, () => play('record')); });
}
function closed() {
  clearTimeout(plus.t); $('plus').classList.remove('on');
  hush();   // the card tells the day: news of it still waiting does not follow you into the evening (a save's answer is kept)
  dayCard();
  curtain(S.tally.fees - S.tally.refunds + S.tally.tips + S.tally.extras >= S.goal);
  $('resSave').textContent = '';
  $('afterBtn').style.display = ''; $('wholeDay').hidden = true; $('wholeBtn').setAttribute('aria-expanded', 'false'); $('results').firstElementChild.scrollTop = 0;
  show('results'); resultUp();
  /* the day waits while the card is read (a check's bot plays on through it), and the clubhouse stands behind it as the evening comes down */
  if (!bot) { paused = true; input.release(); if (R && !CALM) { const c = map.clubhouse; clearTimeout(wayTimer); lookAt = R.frame([[c.x, c.y, 9]], { l: 0, r: 0, t: 40, b: innerHeight * 0.56 }, 11); } }
}
/* SHARE: the day as a picture (share.js, loaded on the tap). A course name with a blocked word in it is not printed. */
$('shareBtn').addEventListener('click', async () => {
  if (!S || !R) return;
  const btn = $('shareBtn'); btn.disabled = true;
  try {
    const m = await import('./share.js?v=1'), end = endShift(S, ctx, course), r = end.result, low = end.course.records && end.course.records.low[String(S.open.length)];
    const name = S.brand.name && m.nameOk(S.brand.name) ? S.brand.name : 'My course';
    const card = m.drawCard(R.capture(S, ctx, m.signFor(S.brand.name)), { name, line: 'Day ' + r.no + (r.goalMet ? ' won' : ' lost') + ' · ' + r.stars.toFixed(2) + ' stars',
      tiles: [['Earned today', money(r.cash)], ['Rounds', String(r.rounds)], ['Stars', r.stars.toFixed(2)], ['Course record', low ? String(low) : '-']] });
    const how = await m.shareCard(card, name + ', day ' + r.no);
    if (how === 'saved') answer(btn, 'Picture saved');
    analytics.track('share', { how });
  } catch (e) { answer(btn, 'Could not make the picture'); }
  btn.disabled = false;
});
/* what a button did, said on the button itself for a moment */
function answer(b, text) { const was = b.dataset.was || (b.dataset.was = b.textContent); b.textContent = text; clearTimeout(b.off); b.off = setTimeout(() => { b.textContent = was; }, 1800); }
/* ONE PRESS IS ONE THING. A press that began before what is in front came up is not a press on it: whatever opened (a card, the agent's
   list, the day's card), the click that ends that press never reaches it. A key and a script's click have no press, and are left alone.
   When it began is when the finger landed (the event's own time), not when the page got to it: a slow phone hears a tap a frame or three
   late, and a tap made on the course went to the card that had come up since, and shut it. */
let pressAt = 0, frontAt = 0, clickAt = 0;
const heardAt = e => Math.min(performance.now(), e.timeStamp || Infinity);
addEventListener('pointerdown', e => { pressAt = heardAt(e); }, true);
addEventListener('click', e => { clickAt = heardAt(e); if (e.detail && layer && pressAt < frontAt && layer.contains(e.target)) { e.stopImmediatePropagation(); e.preventDefault(); } }, true);
/* THE DAY'S RESULT IS READ BEFORE IT IS LEFT. It comes up by itself, under a thumb that was already on its way. No press on it counts until it
   has been on the screen for READ_MS, in the player's own time and from the frame that first drew it (resAt). When the finger landed is the
   event's own time: on a slow phone a touch from before is handed over after. That is why an early press can only ever put the moment later
   (readBy): one from before the first drawing, heard after it, once counted from itself, and let the next press through long before the
   result had been up for READ_MS. And the finger's time is the only judge. `fresh` is the page's word that it is still being read, and takes nothing away
   from a button: its timer runs late on a busy phone, and a press made after the moment was lost to it. */
const READ_MS = 700; let resAt = Infinity, landed = 0;
function resultUp() {
  const el = $('results'); resAt = Infinity; clearTimeout(resultUp.t); el.classList.toggle('fresh', !bot);
  requestAnimationFrame(() => requestAnimationFrame(() => readBy(performance.now())));
}
function readBy(from) { resAt = resAt < Infinity ? Math.max(resAt, from + READ_MS) : from + READ_MS; clearTimeout(resultUp.t); resultUp.t = setTimeout(() => $('results').classList.remove('fresh'), Math.max(0, resAt - performance.now())); }
/* a thumb that is still tapping has not begun to read: each early press starts the moment again */
const unread = e => landed < resAt && !bot && !!e.target && $('results').contains(e.target);
addEventListener('pointerdown', e => { landed = heardAt(e); if (landed < resAt && resAt < Infinity) readBy(landed); }, true);
addEventListener('click', e => { if (e.detail && unread(e)) { e.stopImmediatePropagation(); e.preventDefault(); } }, true);
/* A DOUBLE TAP IS ONE TAP. When a tap changes what is in front (layers), a second one in the same spot straight after was meant for what has
   gone, not for what was under it. It reaches nothing: no button, no line, no ground. */
const TWICE_MS = 380, TWICE_PX = 44; let lastTap = null, swap = null, spent = false;
function tapped(e) { const t = lastTap = { x: e.clientX, y: e.clientY }; setTimeout(() => { if (lastTap === t) lastTap = null; }, 0); }
function swapped() { if (lastTap) swap = { x: lastTap.x, y: lastTap.y, at: performance.now() }; }
const again = e => !!swap && e.timeStamp < swap.at + TWICE_MS && Math.hypot(e.clientX - swap.x, e.clientY - swap.y) < TWICE_PX;
addEventListener('pointerdown', e => { spent = again(e); if (spent) e.stopImmediatePropagation(); else if (swap && e.timeStamp > swap.at + TWICE_MS) swap = null; }, true);
addEventListener('click', e => { if (!e.detail) return; if (spent || again(e)) { e.stopImmediatePropagation(); e.preventDefault(); return; } tapped(e); }, true);
addEventListener('pointerup', e => { if (!spent) tapped(e); }, true);   // the HUD's own taps are done as the finger lifts (input.js)
/* EVERYTHING YOU CAN TAP ANSWERS THE FINGER AS IT LANDS: it sinks and darkens (index.html, .dn) and clicks, softly, in the same frame. It
   comes back up when the finger lifts, slides off, or starts to scroll. (An iPhone web app has no vibration: the click is all there is.) */
let pressed = null, clicked = null, PR = null;
function unpress() { if (pressed) pressed.classList.remove('dn'); pressed = null; }
addEventListener('pointerdown', e => {
  unpress(); clicked = null; const b = e.target && e.target.closest && e.target.closest('button,summary,#arrow'); if (!b || b.disabled || b.closest('#rtgauthScrim') || unread(e)) return;   // (a button that will not take this press does not answer it)
  pressed = b; PR = b.getBoundingClientRect(); b.classList.add('dn');
  if (e.pointerType === 'touch' && b.id !== 'homePlay') { clicked = b; play('down'); }
}, true);
addEventListener('pointermove', e => { if (pressed && (e.clientX < PR.left - 14 || e.clientX > PR.right + 14 || e.clientY < PR.top - 14 || e.clientY > PR.bottom + 14)) unpress(); }, true);
for (const ev of ['pointerup', 'pointercancel', 'blur']) addEventListener(ev, unpress, true);
/* a mouse and a key are heard as they press it */
addEventListener('click', e => { const b = e.target && e.target.closest && e.target.closest('button'); if (b && !b.disabled && b.id !== 'homePlay' && b !== clicked) play('tap'); clicked = null; }, true);
/* THE PAGE IS NOT A PAGE: no pinch, and no menu of its own under a long press (index.html stops the rest: double tap, selecting, a picture dragged) */
for (const ev of ['gesturestart', 'gesturechange']) addEventListener(ev, e => e.preventDefault(), { passive: false });
if (window.matchMedia && matchMedia('(pointer:coarse)').matches) addEventListener('contextmenu', e => { if (!(e.target.closest && e.target.closest('input,textarea'))) e.preventDefault(); });
$('afterBtn').addEventListener('click', () => { dayRead = true; keepDay(); hide('results'); lookAt = null; paused = document.hidden; last = performance.now(); showPrices(); });
/* AUTO SAVE: the day in progress is kept on this device whenever the player does something, every few seconds of play,
   and as the page is hidden or closed. Nothing is sent: the server still gets the whole day, once, when it ends. */
const KEEP_TICKS = 50;
let keptAt = 0, keptLog = 0, dayRead = false;
function keepDay() { if (!S || S.debug || S.done || ended) return; keptAt = S.tick; keptLog = S.log.length; store.keepDay({ seed: course.seed, no: S.no, tick: S.tick, log: S.log, read: dayRead }); }
function endDay() { if (S && !ended && S.phase === 'after') { command(S, 'end'); paused = document.hidden; last = performance.now(); } }
$('endDay').addEventListener('click', endDay);
function finish() {
  ended = true; input.release(); store.dropDay();   // the day is over: it is filed, not resumed
  { const sl = $('resFee').querySelector('input'); if (sl) sl.disabled = true; }   // and tomorrow's fee is set
  const end = endShift(S, ctx, course), r = end.result, debug = S.debug, open = $('results').classList.contains('on');
  { const shut = S.afterT; worked = S.log.filter(e => e[1] === 'buy' && e[2] === 'cand' && e[0] < shut).map(e => String(e[3]).split(':')[0]); }
  opened = r.opened.slice(); sigNew = r.sig && !r.travel ? nameOf(r.sig) : ''; stepped = r.tier !== S.tierDay && !r.travel ? r.tier : '';
  milesIn = !r.milesPay ? '' : r.miles.length > 1 ? r.miles.length + ' milestones reached. They paid ' + money(r.milesPay) + '.' : 'Milestone: ' + cfg.milestones.list.find(m => m.id === r.miles[0]).name + '. It paid ' + money(r.milesPay) + '.';
  $('afterBtn').style.display = 'none'; $('nextDay').classList.remove('plain'); $('resLesson').hidden = true; hide('place');
  $('resSave').textContent = debug ? 'Debug tools were on. This day was not saved.' : 'Saving.';
  analytics.track('shift_end', { event: r.event || 'none', no: r.no, rounds: r.rounds, cash: r.cash, tips: r.tips, walk_offs: r.walkOffs, goal_met: r.goalMet, stuck: r.stuck, upgrades: r.upgrades, hires: r.hires });
  analytics.flush();
  saving = store.finish(end, S.log, debug).then(how => {
    const text = { debug: 'Debug tools were on. This day was not saved.', device: 'Saved on this device. Sign in to keep it everywhere.', saved: 'Saved to your account.',
      offline: 'Saved on this device. It will send when you are back online.', server: 'Your account had a newer course. That one is loaded.',
      held: 'Not saved yet. It is kept on this device and sent again next time you open the game.',
      refused: 'That day could not be saved. Your account course is loaded.', signedout: 'Saved on this device. Sign in to keep it everywhere.',
      kept: 'Saved on this device. You chose to keep this course here.', ask: 'Saved on this device. Pick which course to keep.' }[how] || 'Saved on this device.';
    $('resSave').textContent = text;
    /* ended from after hours, with the card already put away: straight on to the next morning */
    if (!open) { begin(); savedNews(how); }
    if (how === 'ask') setTimeout(askWhich, 0);      // the account holds another course, or less of this one: asked once the next morning, if it is on its way, is up
    return how;
  });
  if (open && nextAsked) goNext();                  // Next day was the tap that ended it: on to the morning, no second tap
}
/* NEXT DAY IS ONE TAP (the owner, 2026-12-06: "clicked next day and can't get out of this window"). It used to take two:
   the first ended and saved the day and left the card up, with only a line below the fold to say so. Now the tap ends
   the day, the button says it is saving, and the next morning starts as soon as the day is kept. The day is on this
   device the moment it ends, so a slow or lost connection never holds the morning: after NEXT_WAIT it starts anyway and
   the day is filed when the answer comes (store.js keeps it queued). */
/* a day that was kept is not news. One that was not is. */
function savedNews(how) { if (how === 'server') tell('Your account had a newer course.', 3000, 'bad', ALWAYS); else if (how === 'refused') tell('That day could not be saved.', 3000, 'bad', ALWAYS); else if (how === 'held') tell('Not saved yet. We will try again.', 3000, 'bad', ALWAYS); }
const NEXT_WAIT = 4000;
let nextAsked = false;
function goNext() {
  nextAsked = true; $('nextDay').textContent = 'Saving.';
  const go = () => { if (!nextAsked) return; nextAsked = false; $('nextDay').textContent = 'Next day'; begin(); saving.then(savedNews); };
  if (saving) { saving.then(go, go); setTimeout(go, NEXT_WAIT); } else go();
}
$('nextDay').addEventListener('click', () => {
  if (nextAsked) return;                            // already on its way
  if (ended) { goNext(); return; }
  if (!S || S.phase !== 'after') return;
  nextAsked = true; $('nextDay').textContent = 'Saving.'; endDay();   // the card at close: the day ends first, and finish() carries on to the morning
});

/* ---- the HUD ---- */
const SH = [];
let hudCash = -1, hudStars = -1, hudClock = '', hudMode = '';
/* the cash counts up to its new value, and bumps when money comes in */
let shownCash = null, countRaf = 0, onPill = 0;   // onPill: what the purse reads right now
function countTo(v, up) {
  const el = $('cash'), wait = up ? coinWait : 0; coinWait = 0;
  if (shownCash === null || Math.abs(v - onPill) > 50000) { cancelAnimationFrame(countRaf); shownCash = onPill = v; el.textContent = money(v); return; }
  if (v === shownCash) return;
  const from = onPill, t0 = performance.now() + wait; shownCash = v; cancelAnimationFrame(countRaf);
  if (up) setTimeout(() => { el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); setTimeout(() => el.classList.remove('bump'), 320); }, wait);
  /* a frame's own time can be a little before the moment that started this: never count from behind it (it once read more than you had) */
  const tick = now => { const t = Math.max(0, Math.min(1, (now - t0) / 450)), e = 1 - Math.pow(1 - t, 3); onPill = Math.round(from + (v - from) * e); el.textContent = money(onPill); if (t < 1) countRaf = requestAnimationFrame(tick); };
  countRaf = requestAnimationFrame(tick);
}
/* WHAT THE PURSE READS. By day it is today's takings against today's goal, and the bar is that same number: the day is won or lost on
   it. When there is something to pay for (after hours, or a place's card is open) it is the cash you have to spend, and there is no
   bar. The two are never mixed, and the words beside the number say which one it is. THE DAY HAS ONE WORDING, from the first light to the close.
   (A morning opened on last night's cash, "saved", and turned to "of" the goal at the first sale: a tester read the change as money lost, 2026-12-24.)
   What was saved is said in words by the day's first line, and THE BANK is under the purse all day (the owner, 2026-12-25: "clearly shown visually"):
   everything you have, today's takings in it. It goes when the purse reads that same number. */
let purseOf = '';
function purse(up) {
  if (!S) return;
  const earned = S.tally.fees - S.tally.refunds + S.tally.tips + S.tally.extras, spend = S.phase === 'after' || $('place').classList.contains('on'), is = spend ? 'spend' : 'day', v = spend ? S.cash : earned;
  if (is !== purseOf) { purseOf = is; shownCash = null; }   // another number, not the same one moving: it does not count its way there
  const of = spend ? 'to spend' : 'of ' + money(S.goal), pill = $('cashPill'), f = $('barFill');
  $('cashOf').textContent = of; pill.classList.toggle('till', spend); const n = (money(v) + of).length; pill.classList.toggle('long', n > 13); pill.classList.toggle('longer', n > 15); pill.classList.toggle('longest', n > 17);
  $('bank').hidden = spend; $('bankN').textContent = money(S.cash);
  countTo(v, up);
  f.style.width = Math.min(100, S.goal ? earned / S.goal * 100 : 100) + '%'; f.classList.toggle('met', earned >= S.goal);
}
function hud(force) {
  const earned = S.tally.fees - S.tally.refunds + S.tally.tips + S.tally.extras;
  if (force || S.cash !== hudCash || earned !== hud.e) {
    const d = hudCash >= 0 ? S.cash - hudCash : 0;
    if (!force && S.goal > 0 && earned >= S.goal && hud.e < S.goal && hud.g === S.goal) goalMoment();   // crossed it just now, on this day's goal
    hudCash = S.cash; hud.e = earned; hud.g = S.goal;
    if (!force) moved(d, d > 0 ? coinWait : 0);   // a purchase from a card shows itself being paid (payShow)
    purse(d > 0);
  }
  const rated = S.no > 1 || S.notes.length > 0;   // stars are what golfers said, so there are none until one has spoken
  if (force || S.stars !== hudStars || $('starsPill').hidden === rated) { if (!force && hudStars >= 0 && S.stars !== hudStars) { pop($('starsPill').querySelector('svg')); play(S.stars > hudStars ? 'star' : 'poor', 1); } hudStars = S.stars; $('starsPill').hidden = !rated; $('stars').textContent = S.stars.toFixed(1); $('starsPill').setAttribute('aria-label', S.stars.toFixed(2) + ' stars'); }
  holeNews(); greenNews();
  const c = clockOf(S, cfg);
  if (c !== hudClock) { hudClock = c; $('clock').textContent = c; }
  goal = bot ? goalOf(S, ctx) : goalNow(); if (S.phase === 'dawn' && goal.key === 'mower') dawnAsked = S.no;
  if (goal.key !== goalKey) { goalKey = goal.key; const kind = goal.key.split(':')[0]; if (!seenGoals.has(kind)) { seenGoals.add(kind); analytics.track('goal_step', { key: kind, no: S.no }); } }
  const after = S.phase === 'after' && !S.done; if (after !== hud.after) { hud.after = after; document.body.classList.toggle('after', after); purse(false); }
  if (force || (S.tick % 10) === 0) {
    let can = false; for (const i of stationsNow()) if (i.pad && i.can) { can = true; break; } if (can !== hud.can) { hud.can = can; dot('build', can); }
    let meet = !!(goal && goal.staff); for (const r in S.pools) { meet = true; break; } if (!meet && after) meet = nextBest().staff;   // tonight's best can be a hire
    if (meet !== hud.meet) { hud.meet = meet; dot('staff', meet); $('nightStaff').classList.toggle('has', meet); }
    if (after) { const none = !night().length; $('endDay').classList.toggle('now', none); }
  }
  if (S.player.mode !== hudMode) { hudMode = S.player.mode; $('leave').style.display = hudMode === 'walk' ? 'none' : 'block'; }
  if (force && !covered() && !news.now && !news.q.length) layGoal();
}
/* THE JOB, IN THE LINE. The sim's goal (goalOf) is the next thing to do, and the bot plays on it. The page keeps the step and says
   it in as few words as it can (sayJob), except where the sim cannot see the whole picture:
     by day        nothing is for sale: the day is for golfers. With a crew on every station it says so.
     something came up   a Decide button beside whatever the line says, and the line itself when there is no job. The day does not wait for the answer (a tester, 2026-12-26: "The day waits
                         for you." and it opened and ran without him, with the mowing never mentioned). What it does is stay at normal speed, so that is what the line says.
     after hours   spend (night, below), then end the day. */
/* a hole is called by its number, with no 'the' before it, and a chapter is somewhere to go */
const theOf = name => (/^Hole \d/.test(name) ? name : the(name));
const saveFor = big => saveSay(big.it, big.cost - S.cash, daysTo(S, cfg, big.cost - S.cash, course.away)), toSave = n => !!n.big && (n.big.cost > S.cash || !!n.big.it.locked);
const DRAGGED = 'rtc_dragged_v1';
let dragged = false; try { dragged = !!localStorage.getItem(DRAGGED); } catch (e) { /* asked for again on another visit */ }
let goalMemo = null, goalAt = '', dawnAsked = 0;   // dawnAsked: the day whose dawn sent you to the mower, so the night only blames an uncut green on you when it did
function goalNow() {
  const g = goalOf(S, ctx);
  if (S.phase === 'after') { nextBest(); const at = bestAt + (S.plot ? S.plot.left : 0) + S.player.mode; if (at !== goalAt || !goalMemo) { goalAt = at; goalMemo = afterGoal(g); } return goalMemo; }
  goalMemo = null; goalAt = '';
  if (g.key.startsWith('park:') && Math.hypot(S.player.x - g.x, S.player.y - g.y) < 5) g.act = 'exit';   // close enough: get off and walk. (The sim's own spot is a yard wide, and people stop short of it.)
  if (g.key === 'next' && S.no === 1 && S.tick < 20) g.key = 'wait';       // your very first golfers are a step from the gate
  const tr = traineeGoal(g), j = tr || (pace > 1 && /^(next|wait|totee)/.test(g.key) ? fastGoal() : g.key === 'next' ? quietGoal() : g.key.startsWith('closing') ? lastGoal(g) : g); if (!tr) j.text = sayJob(j);
  if (sitUp() && (j.act === 'info' && j.open === 'rest' || j.key === 'next') && pace === 1 && !(sitOff && S.phase === 'dawn')) return { key: 'sit', text: 'Something came up. No fast forward until you decide.', act: 'info', open: 'sit', x: j.x, y: j.y, job: j.act ? null : j };   // `job`: where to stand meanwhile
  return j;
}
/* THE TRAINEES (the owner, 2026-12-24: a basic staff from day one, and you step in where it matters). While somebody at the counter or on the tee is
   still a trainee, the line says who has the job, and asks for you only when the sim says it is getting away from them (goalOf). Standing in their
   ring takes the job over at your own speed; walking off gives it back. */
const firstName = role => (S.crew[role] ? S.crew[role].name.split(' ')[0] : cfg.economy.staff[role].name), rawTakes = role => { const x = S.cx[role]; return x.delay + (role === 'clerk' ? S.fx.checkin : S.fx.sendoff) / x.pace; };
const ASKS = { keys: ['attendant', 'want their cart keys', 'at the barn'], snack: ['cook', 'are at the Snack Shack', 'serve'], halfway: ['grill', 'are at the Halfway House', 'serve'], bev: ['driver', 'are waiting for drinks', 'out there'] };
let steppedIn = 0;
function traineeGoal(g) {
  if (S.phase !== 'open' && S.phase !== 'dawn') return null;
  { const a = ASKS[g.key]; if (a && isRaw(S, a[0])) { const n = S.groups.filter(v => (g.key === 'bev' ? v.st === 'teeWait' && v.hi > 0 && v.wo >= S.fx.bevMin : v.st === g.key)).length; return { key: g.key, x: g.x, y: g.y, text: S.work.id === g.key ? 'You have it. Faster than ' + firstName(a[0]) + '.' : (n > 1 ? n + ' groups ' + a[1] : 'Golfers ' + a[1]) + '. Help ' + firstName(a[0]) + ' ' + a[2] + '.' }; } }
  const clerk = isRaw(S, 'clerk'), tee = isRaw(S, 'starter'); if (!clerk && !tee) return null;
  const id = S.work.id, mine = { checkin: 'clerk', sendoff: 'starter', sendoff2: 'starter' }, C = ctx.map.counter, T = ctx.map.teeRing, at = (role, text) => ({ key: 'help:' + role, text, x: role === 'clerk' ? C.x : T.x, y: role === 'clerk' ? C.y : T.y }), none = text => ({ key: 'watch', text, act: 'info', open: 'rest', x: S.player.x, y: S.player.y });
  if (S.phase === 'dawn') return S.no === 1 && clerk ? none(firstName('clerk') + ' and ' + firstName('starter') + ' run the course. They are new.') : null;
  if (id && isRaw(S, mine[id])) { steppedIn = S.tick; const w = firstName(mine[id]); return at(mine[id], 'You have it. Much faster than ' + w + '.'); }
  const inLine = S.queue.reduce((n, k) => n + (S.groups[k - 1].st === 'queue' ? 1 : 0), 0), onTee = S.groups.reduce((n, v) => n + (v.st === 'teeWait' && v.hi === 0 && !v.sent ? 1 : 0), 0);
  if (g.key === 'checkin' && clerk) return Object.assign(at('clerk', (inLine > 1 ? inLine + ' groups are waiting. ' : 'They are tired of waiting. ') + 'Help ' + firstName('clerk') + ' check in.'), { key: 'checkin' });
  if (/^sendoff/.test(g.key) && tee) return Object.assign(at('starter', (onTee > 1 ? onTee + ' groups are on the tee. ' : 'They are tired of waiting. ') + 'Help ' + firstName('starter') + ' send them off.'), { key: g.key });
  if (!/^(next|wait|totee)/.test(g.key)) return null;
  if (S.no === 1 && clerk && !steppedIn) return S.auto.checkin > 0 ? at('clerk', firstName('clerk') + ' is slow. Stand at Check in to help.') : S.tick < 60 * cfg.shift.tick && !S.tally.fees ? none('Golfers are coming. ' + firstName('clerk') + ' is at the counter.') : none('Paid. ' + firstName('starter') + ' sends them off.');
  if (S.auto.checkin > 0 && clerk) return none(firstName('clerk') + ' is checking them in.');
  if ((S.auto.sendoff > 0 || S.auto.sendoff2 > 0) && tee) return none(firstName('starter') + ' is sending them off.');
  return null;
}
/* AN OPEN QUESTION keeps its Decide button beside the line until it is answered or the gates close, from the first seconds of the day. Put off at dawn, the dawn runs on (calm); once the gates
   are open the day holds normal speed for it (calm), and any moment with no job says so. Nothing hides the job, and nothing hides the question. */
const sitOpen = () => !!(S.sit && S.sit.pick < 0 && (S.phase === 'dawn' || S.phase === 'open')), sitUp = () => sitOpen() && !bot && S.tick * TICK > 3;
/* the fewest words that say it. Until your first two groups are off it also says where, and to stay put once you are there. */
let stood = '';
function sayJob(g) {
  const [k, a, b] = g.key.split(':'), here = Math.hypot(S.player.x - g.x, S.player.y - g.y) < (stood === g.x + ',' + g.y ? 2.8 : 2.2), off = S.groups.reduce((n, v) => n + (v.sent ? 1 : 0), 0), teach = S.no === 1 && off < 2, drag = !dragged && S.no === 1, tee = 'tee ' + (/2$/.test(k) ? S.tee2 : ctx.route.first);
  stood = here ? g.x + ',' + g.y : '';   // a step on the rim of the ring does not flip the words back and forth
  if (k === 'wait') return !teach ? 'Check in the golfers.' : here ? 'Golfers are coming. Stay here.' : drag ? 'Golfers are coming. Drag to Check in.' : 'Golfers are coming. Go to Check in.';
  if (k === 'checkin') return !teach ? 'Check in the golfers.' : here ? 'Stay here to check them in.' : 'Golfers are here. Go to Check in.';
  if (/^(totee|sendoff)/.test(k)) return !teach ? 'Send them off ' + tee + '.' : here ? 'Stay here to send them off.' : !off && S.tally.fees > 0 ? 'Paid. ' + (drag ? 'Drag to walk' : 'Walk') + ' to ' + tee + '.' : 'Walk to ' + tee + '.';
  if (k === 'park') return a && g.act !== 'exit' ? 'Golfers are waiting. Drive back.' : a ? 'Golfers are waiting. Tap Leave.' : 'Tap Leave to get off.';
  if (k === 'mow') return here ? 'Stay here to cut it.' : a === 'pg' ? 'Drive to the putting green.' : 'Drive to green ' + a + '.';
  if (k === 'clear') return 'Mow the tall grass on hole ' + S.plot.ord + '.';
  if (k === 'closing' && pace > 1 && !toTeeOff()) return (+a === 0 ? 'Nobody left to serve.' : 'All sent off.') + ' Fast forward to closing.';
  if (k === 'closing' && toTeeOff()) return (toTeeOff() === 1 ? 'The last group is heading to the tee.' : 'The last ' + toTeeOff() + ' groups are heading to the tee.') + (pace > 1 ? ' Fast forward.' : '');
  if (k === 'closing') return +a === 0 ? 'The last golfers are walking in.' : +a === 1 ? 'One group still out. ' + (+b === 1 ? '1 hole' : b + ' holes') + ' to go.' : 'All sent off. They are playing.';
  return { keys: 'Hand out the cart keys.', snack: 'Serve the Snack Shack.', halfway: 'Serve the Halfway House.', bev: 'Take drinks to the waiting group.', range: 'Refill the range balls.', home: S.staff.greenskeeper ? keeper() + ' has the rest. Drive back.' : 'All cut. Drive back to the shop.', mower: g.low ? g.text : S.staff.greenskeeper ? keeper() + ' can\'t get to ' + some(dawnLeft(S, cfg, true).length, 'green', 'greens') + '. Get the mower.' : 'Cut the greens. Walk to the mower.', mower2: 'Take the mower to hole ' + (S.plot ? S.plot.ord : '') + '.' }[k] || g.text;
}
/* NOBODY ELSE IS COMING. They are only all sent off once every group is off its first tee (with hires to do it the day may run fast before that):
   until then the line says who is still to go, and if they want cart keys from you, it takes you to the barn. */
const toTeeOff = () => S.groups.reduce((n, g) => n + (g.hi === 0 && /^(toQueue|queue|toKeys|keys|toTee|teeWait)$/.test(g.st) ? 1 : 0), 0);
function lastGoal(g) {
  if (!S.staff.attendant && S.groups.some(v => v.st === 'toKeys')) { const p = ctx.map.keys.ring; return { key: 'lastkeys', text: 'Cart keys next. Wait at the barn.', x: p.x, y: p.y }; }
  const say = slideSay(); if (say) return { key: 'slide', text: say, act: 'info', open: 'rest', x: S.player.x, y: S.player.y };
  return Object.assign(g, { act: 'info', open: 'rest' });
}
const keeper = () => (S.crew.greenskeeper ? firstName('greenskeeper') : 'Your greenskeeper');
const CREWFAST = 'Your crew has it. Fast forward. Touch the course to slow down.';
/* THE DAY IS RUNNING FAST (calm), and the line says who has it. No job is given here: the moment one of yours is coming the day is back at normal speed. */
function fastGoal() {
  { const say = slideSay(); if (say) return { key: 'slide', text: say, act: 'info', open: 'rest', x: S.player.x, y: S.player.y }; }
  const text = crewed(S) ? CREWFAST : S.phase !== 'dawn' ? 'Nobody needs you yet. Fast forward.' : (S.gkAt ? keeper() + ' is on the greens. Fast forward.' : 'The greens are done. Fast forward.');
  return { key: 'crew', text, act: 'info', open: 'rest', x: S.player.x, y: S.player.y };
}
function quietGoal() {
  const info = (key, text, open) => ({ key, text, act: 'info', open, x: S.player.x, y: S.player.y }), to = (key, text, p) => ({ key, text, x: p.x, y: p.y });
  let next = null; for (const v of S.groups) if (v.st === 'sched' && v.arrive > S.tick && (!next || v.arrive < next.arrive)) next = v;
  /* in seconds of play, by tens: what a player can use. (The clock is on Your course, and a time of day here meant nothing without it) */
  const wait = next ? (next.arrive - S.tick) * TICK : 0, when = wait > 5 ? 'Next golfers in about ' + Math.max(10, Math.round(wait / 10) * 10) + ' seconds.' : 'Golfers are coming.';
  if (!S.staff.clerk) return to('next', when, ctx.map.counter);
  const n = nextSpend(S, ctx);
  if (n.buy && n.buy.kind === 'cand') return { key: 'hire', text: 'You can hire a ' + n.buy.job + '. Open Staff.', act: 'info', open: 'staff', staff: true, x: S.player.x, y: S.player.y };
  let low = 0; for (const o of S.play) if (S.greens[o] < cfg.mood.shaggy && (!low || S.greens[o] < S.greens[low])) low = o;
  if (low && !S.staff.greenskeeper) return Object.assign(to('mower', 'Green ' + low + ' is shaggy. Get the mower.', S.mower), { low });
  if (!S.staff.starter) return to('next', when, ctx.map.teeRing);
  { const say = slideSay(); if (say) return info('slide', say, 'rest'); }
  return info('crew', crewed(S) ? 'Your crew has it.' : when, 'rest');
}
function afterGoal(g) {
  if (g.act === 'exit' || /^(home|clear)$/.test(g.key.split(':')[0])) return Object.assign(g, { text: sayJob(g) });
  if (S.plot && S.plot.left > 0) return { key: 'mower2', text: 'Mow hole ' + S.plot.ord + ' clear. It opens tomorrow.', x: S.mower.x, y: S.mower.y };
  if (S.player.mode === 'mower') return { key: 'park', text: 'Tap Leave to get off the mower.', act: 'exit', x: S.player.x, y: S.player.y };   // it is easy to walk into by accident, and no card opens while you ride it
  /* the one answer (nextBest): Staff, a place, or a save. The prices stand where they are, for whoever wants another */
  const n = nextBest(), at = n.pid ? (n.fee ? ctx.map.places.shop : n.buy) : S.player;
  if (n.staff) return { key: 'staff', text: n.text + ' Open Staff.', act: 'buy', staff: true, kind: n.buy.kind, id: n.buy.id, x: at.x, y: at.y };
  if (n.pid) return { key: 'spend', text: n.fee ? n.text : 'Best tonight: ' + small(n.text), act: 'buy', pid: n.pid, buy: n.buy, x: at.x, y: at.y };
  return { key: 'end', text: n.text ? n.text + (n.keep > 0 ? ' See you in the morning.' : '') : S.tally.spent > 0 && S.cash <= 0 ? 'All spent. See you in the morning.' : 'All done. See you in the morning.', act: 'end', x: S.player.x, y: S.player.y };
}
/* WHAT A CARD LEADS WITH, and so what its price is: a new chapter when it can be had, then the cheapest thing you can buy there, then
   the cheapest you cannot yet, then what is locked. Everything else at the place is under More here. */
const LEADS = { tier: 1, build: 1, up: 1, clear: 1, gm: 1, sig: 1 }, GOALS = { land: 1, champ: 1 };
/* THE BIG GOALS, a second club and the Championship, lead their card the day you can pay for one (the dearer first), and when every level
   there is built. A tournament leads when there is nothing else, so a card with something to sell never says it is all built. */
function mainOf(card) {
  const cheap = (a, b) => a.cost - b.cost, list = card.items.filter(i => LEADS[i.kind] && !i.done && i.why !== 'tier'), can = list.filter(i => i.can).sort(cheap), goals = card.items.filter(i => GOALS[i.kind] && !i.done).sort(cheap), play = card.items.filter(i => i.kind === 'tourney' && !i.done);
  return can.find(i => i.kind === 'tier') || goals.filter(i => i.can).pop() || can[0] || list.filter(i => !i.locked).sort(cheap)[0] || list[0]
    || play.find(i => i.can) || goals.find(i => !i.locked) || goals[0] || play[0] || null;
}
/* and tonight's best comes before any of that on its own place's card, so the price, the card and the line are one */
const leadOf = card => { const n = card && S.phase === 'after' && !ended ? nextBest() : null; return n && n.buy && n.pid === card.id && card.items.find(i => i.kind === n.buy.kind && i.id === n.buy.id && !i.done) || (card && mainOf(card)); };
/* THE EVENING'S THREE PRICES. After hours up to three places show what they sell: one that is faster, one that earns, one that pleases
   golfers, so the choice is about the course and not about the list. In each, first tonight's best
   (nextBest, and its price is the one that is lit), then the dearest you can pay for, which is the one that changes the most. If one of the three has
   nothing in reach, another good buy stands in. A big goal you can pay for (a chapter, a second club, the Championship) is always one of the three. Cash promised to a hire on the way is never offered. A pick stays put until
   something is bought. */
const SORT = { cart_barn: 'fast', go: 'fast', caddies: 'fast', shop: 'fast', putting_green: 'fast', driving_range: 'fast', short_game: 'fast', bev_cart: 'fast',
  gardens: 'please', irrigation: 'please', fleet: 'please', shed: 'please' };
const sortOf = it => (it.kind === 'clear' ? 'please' : SORT[it.id] || 'earn');
/* clearing the rough comes last, then the dearest first: the one that changes the most */
const worth = (a, b) => (a.kind === 'clear' ? 1 : 0) - (b.kind === 'clear' ? 1 : 0) || b.cost - a.cost, bigGoal = it => !!GOALS[it.kind] || it.kind === 'tier' || it.kind === 'sig';
let nightAt = '', nightList = [];
function night() {
  if (!S || S.phase !== 'after' || S.done) return [];
  const best = nextBest(), at = [S.no, S.cash, S.log.filter(e => e[1] === 'buy').length, best.pid, best.text].join(); if (at === nightAt) return nightList;
  nightAt = at; const owe = owedOf(S, ctx), all = [];
  const add = card => { const it = leadOf(card); if (it && it.can && it.cost > 0 && it.cost + owe <= S.cash) all.push({ pid: card.id, name: card.name, label: it.kind === 'champ' ? cfg.championship.name : it.kind === 'land' ? 'A second club' : it.kind === 'sig' ? 'Signature hole ' + it.hole : card.name, goal: bigGoal(it), x: card.x, y: card.y, it, sort: sortOf(it), way: best.pid === card.id ? 1 : 0 }); };
  for (const pid in cfg.economy.places) if (shown(S, cfg, pid)) add(placeCard(S, ctx, pid, true));
  for (const o of ctx.map.obstacles || []) if (!S.cleared.includes(o.id) && obShown(S, cfg, o)) add(placeCard(S, ctx, 'ob:' + o.id));
  const was = new Set(nightList.map(p => p.pid)), rank = (a, b) => b.way - a.way || (was.has(b.pid) ? 1 : 0) - (was.has(a.pid) ? 1 : 0) || worth(a.it, b.it);
  /* every hole with its three steps could be the next signature hole, all at one price: one of them stands for the rest, the one shown before or the nearest */
  { const sigs = all.filter(p => p.it.kind === 'sig').sort((a, b) => (was.has(b.pid) ? 1 : 0) - (was.has(a.pid) ? 1 : 0) || Math.hypot(a.x - S.player.x, a.y - S.player.y) - Math.hypot(b.x - S.player.x, b.y - S.player.y)); for (const p of sigs.slice(1)) all.splice(all.indexOf(p), 1); }
  all.sort(rank); const out = [];
  for (const k of ['fast', 'earn', 'please']) { const p = all.find(v => v.sort === k && !out.includes(v)); if (p) out.push(p); }
  for (const p of all) { if (out.length >= 3) break; if (!out.includes(p)) out.push(p); }
  /* a big goal you can pay for is always one of them. A signature hole is one too, but it gives way to a chapter, a second club or the Championship, never the other way */
  { const sig = all.find(p => p.it.kind === 'sig'), big = all.find(p => p.goal && p !== sig), put = (p, keep) => { if (!p || out.includes(p)) return; let k = out.length - 1; while (k > 0 && out[k] === keep) k--; if (out[k] !== keep) out[k] = p; }; put(big); put(sig, big); }
  nightList = out.sort((a, b) => b.way - a.way || Math.hypot(a.x - S.player.x, a.y - S.player.y) - Math.hypot(b.x - S.player.x, b.y - S.player.y)); DRAW.pads = new Set(nightList.map(p => 'place:' + p.pid));
  return nightList;
}
/* THE EVENING OPENS ON THE CHOICE: the camera steps back to take in tonight's prices, for a moment, then comes back to you. Walking ends it at once. */
function showPrices() {
  const list = night(); if (!R || !list.length || CALM) return;
  /* on a grown course three places can be too far apart for one look, and it showed the grass between them: the big goal and the nearest stay in */
  const by = list.slice().sort((a, b) => (b.goal ? 1 : 0) - (a.goal ? 1 : 0) || Math.hypot(a.x - S.player.x, a.y - S.player.y) - Math.hypot(b.x - S.player.x, b.y - S.player.y));
  let look; for (;;) { look = R.frame(by.map(p => [p.x, p.y, 3]).concat([[S.player.x, S.player.y, 2]]), { l: 76, r: 76, t: 170, b: innerHeight < 480 ? 90 : 176 }, 12); if (look.zoom <= 30 || by.length < 2) break; by.pop(); }
  look.zoom = Math.min(look.zoom, 30); lookAt = look;
  clearTimeout(wayTimer); wayTimer = setTimeout(() => { if (lookAt === look) lookAt = null; }, 2600);
}
/* tonight there is something to buy, or somebody to hire */
const canSpend = () => !!night().length || !!nextBest().buy;
/* A TAP ON THE GOAL LINE does what it says: opens what it names, or walks you there with the camera showing the way. */
function goalGo() {
  if (!S || ended || bot || !goal || overview || designing || decor) return;
  if (news.now) { news.now = null; laid = ''; return; }   // a tap on news puts it away, and the job is back
  const g = pinned() || goal; analytics.track('goal_tap', { key: g.key.split(':')[0] });
  if (g.open === 'sit') openSit();
  else if (g.staff) openStaff();
  else if (g.open === 'rest') tell(pace > 1 ? 'Nothing to do. Tap the course to slow down.' : 'Nothing to do right now.', pace > 1 ? 2400 : 1600);   // the day plays on. The map stops it, so only the Map button opens the map
  else if (g.act === 'end') return;                     // the day ends on its own button, never by a tap on a sentence
  else if (g.act === 'exit') command(S, 'exit');
  /* a price: its place, with its card on that very thing. Stood there already, the card opens now (a tester, 2026-12-26: the line named the pad under his feet, and a tap did nothing) */
  else if (g.key === 'spend' && placeAt(S, ctx) === g.pid) { closePages(); if (g.buy) wanted = { pid: g.pid, kind: g.buy.kind, id: g.buy.id }; if (g.buy && g.buy.layout) { pickFor = g.pid; pickAt = g.buy.layout; } standing = asked = g.pid; cardFor = null; standT = 1; }
  else if (Math.hypot(S.player.x - g.x, S.player.y - g.y) < 1.2) { tell('You are in the right spot.', 1400); }
  else { if (pin && g.key === 'pin') goPin(pin); else { trip = ''; goTo(g.x, g.y); errand = /^(mow|clear|home|park)/.test(g.key) ? null : { x: g.x, y: g.y, n: 0 }; } showWay(g); }
}
/* ROUND THE BUILDINGS. The sim walks a tap straight there, and round a building by its corners, but a spot inside the walls
   can never be reached (the golfer ran at the wall). So a tap in there becomes the nearest ground outside. */
const boxes = () => { const b = [ctx.map.clubhouse, ctx.map.shed], r = racksOut(S, ctx.map); if (r) b.push(r); return b; };
function clearOf(x, y, m = 0.9) {
  for (let k = 0; k < 2; k++) for (const b of boxes()) {
    const x0 = b.x - b.w / 2 - m, x1 = b.x + b.w / 2 + m, y0 = b.y - b.d / 2 - m, y1 = b.y + b.d / 2 + m;
    if (x <= x0 || x >= x1 || y <= y0 || y >= y1) continue;
    const d = [x - x0, x1 - x, y - y0, y1 - y], i = d.indexOf(Math.min(...d));
    if (i === 0) x = x0; else if (i === 1) x = x1; else if (i === 2) y = y0; else y = y1;
  }
  return { x, y };
}
function goTo(x, y) { const q = clearOf(x, y); command(S, 'goto', Math.round(q.x * 10) / 10, Math.round(q.y * 10) / 10); }
/* A TRIP TO A PLACE ENDS WITH ITS CARD OPEN, however you travel. `trip` is the place you tapped. The cart and the mower drift past a pad and
   the mower opens no card, so you step off a few yards short (STEP_OFF, clear of the pad, so the next walk over it does not climb back on) and
   walk the rest. Stepping onto one on the way ends the sim's own trip: it is taken up again. Your own hand on the stick, or a tap elsewhere, ends it.
   Riding up to a pad you asked Build to find, and stopping by it, steps you off too. */
let trip = '', asked = '', tries = 0; const STEP_OFF = 4.6;   // asked: the place a trip has just reached, until its card is open
/* A JOB YOU TAPPED IS THE SAME (a tester, 2026-12-24: one tap on "Serve the Snack Shack" left him sat in the cart). The parked cart stands on the way, and stepping onto it
   ended the trip there. The way is taken up again, and you step off at the job: `errand` is where it is. */
let errand = null;
function onErrand() {
  const e = errand, p = S.player; if (!e || S.pending.length) return; const d = Math.hypot(p.x - e.x, p.y - e.y);
  if (p.dir >= 0 || d < 1.2 && p.mode === 'walk' || S.done) { errand = null; return; }
  if (p.mode !== 'walk' && d < STEP_OFF) { command(S, 'exit'); goTo(e.x, e.y); }
  else if (!p.go) { if (e.n++ < 4) goTo(e.x, e.y); else errand = null; }
}
function goPin(p) { errand = null; pin = p; trip = p.id || ''; asked = ''; tries = 0; stickH = sentH = -1; goTo(p.x, p.y); }
function travelling() {
  if (S && !ended && !bot && !pin) onErrand();
  if (!pin || !S || ended || bot || S.pending.length) return;
  const p = S.player, d = Math.hypot(p.x - pin.x, p.y - pin.y), on = trip && trip === pin.id;
  if (p.mode === 'walk') { if (on && !p.go && p.dir < 0 && tries++ < 4) goTo(pin.x, pin.y); return; }   // (a few goes at it, never for ever)
  if (d < STEP_OFF && (on || (p.dir < 0 && !p.go && p.vx * p.vx + p.vy * p.vy < 0.3))) { trip = pin.id; command(S, 'exit'); goTo(pin.x, pin.y); }
  else if (on && !p.go && p.dir < 0 && tries++ < 4) goTo(pin.x, pin.y);
}
/* does a straight walk cross a building? (the same margin the sim's own walk keeps) */
function cuts(ax, ay, bx, by, b, m) {
  let t0 = 0, t1 = 1;
  for (const [a, d, lo, hi] of [[ax, bx - ax, b.x - b.w / 2 - m, b.x + b.w / 2 + m], [ay, by - ay, b.y - b.d / 2 - m, b.y + b.d / 2 + m]]) {
    if (d === 0) { if (a <= lo || a >= hi) return false; continue; }
    const p = (lo - a) / d, q = (hi - a) / d; t0 = Math.max(t0, Math.min(p, q)); t1 = Math.min(t1, Math.max(p, q));
  }
  return t0 < t1;
}
/* the first corner to walk to on the way, or null when the way is straight */
function bend(ax, ay, gx, gy) {
  /* stood right up against a wall, no corner looked reachable, and the way ran through the building: it is worked out from a step off it */
  { const q = clearOf(ax, ay, 0.8); ax = q.x; ay = q.y; }
  for (const b of boxes()) {
    if (!cuts(ax, ay, gx, gy, b, 0.75)) continue;
    let best = null, bc = 1e9;
    for (let i = 0; i < 4; i++) {
      const x = b.x + (i & 1 ? 1 : -1) * (b.w / 2 + 1.5), y = b.y + (i & 2 ? 1 : -1) * (b.d / 2 + 1.5);
      if (Math.hypot(ax - x, ay - y) < 0.3 || cuts(ax, ay, x, y, b, 0.75)) continue;
      const c = Math.hypot(ax - x, ay - y) + Math.hypot(x - gx, y - gy) + (cuts(x, y, gx, gy, b, 0.75) ? 1000 : 0);
      if (c < bc) { bc = c; best = { x, y }; }
    }
    if (best) return best;
  }
  return null;
}
/* THE STICK SLIDES ALONG A WALL. Held straight at a building it used to run on the spot. While the way ahead is wall the
   heading sent is along it, toward the goal's side, and the thumb's own heading comes back at the corner. */
let stickH = -1, sentH = -1, slide = 0;
function heading(h) { if (h >= 0) { trip = ''; errand = null; } stickH = h; slide = 0; sendDir(h); }
function sendDir(h) { if (h !== sentH) { sentH = h; command(S, 'dir', h); } }
function steer() {
  if (stickH < 0) return;
  const p = S.player, a = stickH * Math.PI / 8, dx = Math.cos(a), dy = Math.sin(a), m = 0.72;
  for (const b of boxes()) {
    const x0 = b.x - b.w / 2 - m, x1 = b.x + b.w / 2 + m, y0 = b.y - b.d / 2 - m, y1 = b.y + b.d / 2 + m, ax = p.x + dx * 0.4, ay = p.y + dy * 0.4;
    if (ax <= x0 || ax >= x1 || ay <= y0 || ay >= y1) continue;
    const d = [p.x - x0, x1 - p.x, p.y - y0, y1 - p.y], side = d.indexOf(Math.min(...d)), up = side < 2, along = up ? dy : dx;   // up: the wall runs north and south
    if (Math.abs(along) > 0.6) { slide = 0; break; }                                                     // it slides well enough by itself
    if (!slide) { const to = target(), q = to && wayTo(to)[0], c = up ? b.y : b.x, me = up ? p.y : p.x, g = q ? (up ? q.y : q.x) - me : 0;   /* toward the corner the dots turn at, not toward a goal straight behind the wall */ slide = Math.abs(along) > 0.2 ? Math.sign(along) : Math.abs(g) > 1 ? Math.sign(g) : me >= c ? 1 : -1; }
    sendDir(up ? (slide > 0 ? 4 : 12) : slide > 0 ? 0 : 8);
    return;
  }
  slide = 0; sendDir(stickH);
}
const STN = [];
function stationsNow() { return stations(S, ctx, STN); }
const A = { x: 0, y: 0 };
/* WHERE THE LINE IS SENDING YOU: the job, or the pad you asked Build to find. One place, and the dots, the ring and the arrow all agree on it. */
const pinned = () => (pin && !urgent(goal) && !(goal && goal.act === 'exit') ? S.player.mode !== 'walk' && !trip && Math.hypot(S.player.x - pin.x, S.player.y - pin.y) < 4 ? { key: 'park', text: 'Tap Leave to get off the ' + S.player.mode + '.', act: 'exit', x: pin.x, y: pin.y } : { key: 'pin', text: 'Follow the dots to ' + (pin.name || 'the pad') + '.', x: pin.x, y: pin.y } : null);
function target() {
  if (!S || ended || bot || !goal) return null;
  const g = pinned() || goal.job || goal; if (g.staff || (g.act && g.act !== 'buy')) return null;
  if (g.key === 'spend') { if (PRICES.some(p => p.on)) return null; }   // a price is in sight: that says it
  return g;
}
/* the way there, round the buildings: the corners you turn at, then the place. Worked out a few times a second, from where you are. */
const WAY = []; let wayN = 0;
function wayTo(to) {
  if (wayN++ % 6 && WAY.length && WAY[WAY.length - 1].x === to.x && WAY[WAY.length - 1].y === to.y) return WAY;
  WAY.length = 0; let x = S.player.x, y = S.player.y;
  for (let i = 0; i < 4; i++) { const b = bend(x, y, to.x, to.y); if (!b) break; if (Math.hypot(b.x - x, b.y - y) > 0.8) WAY.push(b); x = b.x; y = b.y; }
  WAY.push({ x: to.x, y: to.y }); return WAY;
}
/* the arrow at the edge of the screen, only while the place itself is off it. In sight, the dots and the ring say it. */
function arrow(to) {
  const el = $('arrow');
  if (!to || !R || overview) { el.style.display = 'none'; return; }
  const w = innerWidth, h = innerHeight, m = 46, foot = 118 + (S.phase === 'after' ? 70 : 0);
  const seen = q => q.x > 6 && q.x < w - 6 && q.y > 80 && q.y < h - foot + 30;
  R.project(to.x, to.y, A); if (seen(A)) { el.style.display = 'none'; return; }
  R.project(S.player.x, S.player.y, P); for (const q of wayTo(to)) { R.project(q.x, q.y, A); if (!seen(A)) break; P.x = A.x; P.y = A.y; }   // it stands where the dots leave the screen, so the two never point different ways
  const cx = P.x, cy = P.y, dx = A.x - cx, dy = A.y - cy, edge = up => Math.min(1, dx > 0 ? (w - m - cx) / dx : dx < 0 ? (m - cx) / dx : 9, dy > 0 ? (h - foot - cy) / dy : dy < 0 ? (up - cy) / dy : 9);
  let k = edge(38); { const x = cx + dx * k, y = cy + dy * k; if (x < 300 && y < 126) k = edge(126); else if (x > w - 96 && y < 98) k = edge(98); }   // clear of the purse, the bank under it, the stars and the button
  el.style.display = 'block'; el.style.left = cx + dx * k + 'px'; el.style.top = cy + dy * k + 'px';
  el.style.transform = 'rotate(' + Math.atan2(dx, -dy) + 'rad)';
}
/* WHICH ONE IS YOU: a mark over your head on the first day, and whenever a crowd is standing round you */
let youN = 0, crowd = false;
function you() {
  const el = $('you'); let on = S.player.mode === 'walk' && !bot && !ended && !overview && !designing && !decor;
  if (on && S.no > 1) { if (youN++ % 12 === 0) { let n = 0; for (const g of S.groups) if (g.st !== 'sched' && g.st !== 'gone' && Math.hypot(g.x - S.player.x, g.y - S.player.y) < 3.2) n += g.size; crowd = n >= 4; } on = crowd; }
  el.style.display = on ? 'block' : 'none'; if (!on) return;
  R.project(S.player.x, S.player.y, P, 3.1); el.style.transform = 'translate(' + Math.round(P.x - 11) + 'px,' + Math.round(P.y - 20) + 'px)';
}
/* THE STICK, SHOWN ONCE: day one, when there is somewhere to walk and nobody has dragged yet. It leans the way to go. The first drag
   (or the first key) puts it away for good, on this device. */
function stickShow(to) {
  const el = $('stickHint'), on = !MOUSE && !dragged && S.no === 1 && !!to && !news.now && S.player.mode === 'walk' && !S.player.go && Math.hypot(to.x - S.player.x, to.y - S.player.y) > 2.3;
  if (on !== el.classList.contains('on')) el.classList.toggle('on', on);
  if (on) { const q = wayTo(to)[0]; R.project(S.player.x, S.player.y, P); R.project(q.x, q.y, A); const d = Math.hypot(A.x - P.x, A.y - P.y) || 1; el.style.setProperty('--dx', Math.round((A.x - P.x) / d * 26) + 'px'); el.style.setProperty('--dy', Math.round((A.y - P.y) / d * 26) + 'px'); }
}
function firstDrag() { if (dragged) return; dragged = true; $('stickHint').classList.remove('on'); try { localStorage.setItem(DRAGGED, '1'); } catch (e) { /* put away for this visit */ } }
/* the price over each of tonight's places. A tap walks you there; the card opens on its pad, as ever. */
const PRICES = [];
for (let i = 0; i < 3; i++) { const el = document.createElement('button'); el.type = 'button'; el.className = 'price'; el.id = 'price' + i; el.innerHTML = '<span></span><b><svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6.4" fill="#ffe680" stroke="#173d25" stroke-width="2"/></svg><i style="font-style:normal"></i></b>'; document.body.insertBefore(el, $('payTag')); PRICES.push({ el, on: false, key: '', p: null, x: 0, y: 0 }); }
function prices() {
  const list = S && R && !ended && !bot && !overview && !designing && !decor ? night() : [], w = innerWidth, h = innerHeight, seen = [];
  for (let i = 0; i < 3; i++) { const o = PRICES[i], p = list[i]; let on = false;
    if (p) { R.project(p.x, p.y, P, 0.4); o.x = P.x; o.y = P.y; if (Math.hypot(p.x - S.player.x, p.y - S.player.y) < 2.6) o.y -= 74;   // you are on it: the price stands clear of your head
      on = P.x > 52 && P.x < w - 52 && P.y > (P.x < 330 || P.x > w - 130 ? 150 : 78) && P.y < h - (h < 480 ? 74 : 156);
      const key = p.pid + p.label + p.it.cost; if (o.key !== key) { o.key = key; o.p = p; o.half = Math.max(48, p.label.length * 4 + 14, money(p.it.cost).length * 5.5 + 20); o.el.firstChild.textContent = p.label; o.el.querySelector('i').textContent = money(p.it.cost); o.el.setAttribute('aria-label', p.label + ', ' + money(p.it.cost)); } }
    { const lit = !!p && nextBest().pid === p.pid; if (lit !== o.lit) { o.lit = lit; o.el.classList.toggle('best', lit); } }
    if (on !== o.on) { o.on = on; o.el.classList.toggle('on', on); }
    if (on) seen.push(o); }
  seen.sort((a, b) => b.y - a.y);   // the nearer one keeps its place, and one behind it stands clear above
  for (let i = 1; i < seen.length; i++) for (let j = 0; j < i; j++) if (Math.abs(seen[i].x - seen[j].x) < 116 && seen[j].y - seen[i].y < 74) seen[i].y = seen[j].y - 74;
  for (const o of seen) o.el.style.transform = 'translate(' + Math.round(Math.max(o.half + 4, Math.min(w - o.half - 4, o.x))) + 'px,' + Math.round(o.y) + 'px) translate(-50%,-100%)';
}

/* ONE BUBBLE, for the group nearest to walking off (the owner, 2026-12-22: only the group about to leave, not every group). The sim says
   how each feels (moodOf); this shows the worst of those who would leave, and the red ring is how much of their patience is gone. */
const MO = { why: '', lvl: 0 }, MP = { x: 0, y: 0 }, MOOD = { el: document.createElement('div'), on: false };
MOOD.el.className = 'mood'; MOOD.el.innerHTML = '<i>!</i>'; MOOD.el.setAttribute('aria-hidden', 'true'); document.body.appendChild(MOOD.el);
const usedUp = g => (g.st === 'queue' ? g.wc / (S.fx.patCounter * g.pm) : g.st !== 'teeWait' ? 0 : g.hi === 0 ? g.wt / (S.fx.patTee * g.pm) : g.wo / S.fx.patCourse);
/* A PICTURE OVER EVERY PLACE (the owner, 2026-12-10: "easy to find and locate"): a small badge floats over each
   building, so the Pro Shop and the Cart Barn tell apart at a glance, close up and on the map. Over the building where
   the land says where it stands, else over its pad. A place not built yet is faint. Holes have flags of their own. */
const SPOT_I = {
  clubhouse: '<path d="M3 11.5l9-7.5 9 7.5V20h-6v-6H9v6H3z" fill="currentColor"/>',
  shop: '<path d="M3 3h8.5L21 12.5 12.5 21 3 11.5z" fill="currentColor"/><circle cx="7.6" cy="7.6" r="1.9" fill="#fff8e6"/>',
  starter: '<path d="M6 3v18" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/><path d="M7 4l12 4-12 4z" fill="currentColor"/>',
  shed: '<path d="M3 12h12v5H3z" fill="currentColor"/><path d="M15 13l4-9h2.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><circle cx="6" cy="19" r="2.4" fill="currentColor"/><circle cx="13" cy="19" r="2.4" fill="currentColor"/>',
  parking: '<path d="M8 20V4.5h5.5a4.8 4.8 0 0 1 0 9.6H8" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>',
  gardens: '<circle cx="12" cy="8.5" r="3.2" fill="currentColor"/><circle cx="7.3" cy="10.8" r="2.8" fill="currentColor"/><circle cx="16.7" cy="10.8" r="2.8" fill="currentColor"/><path d="M11 13h2v8h-2z" fill="currentColor"/>',
  cart_barn: '<path d="M4 6h14v2.4H4z" fill="currentColor"/><path d="M5.5 8v6M16.5 8v6" stroke="currentColor" stroke-width="2"/><path d="M3 13h17l1 4H3z" fill="currentColor"/><circle cx="7" cy="19" r="2.3" fill="currentColor"/><circle cx="17" cy="19" r="2.3" fill="currentColor"/>',
  practice: '<ellipse cx="12" cy="18.5" rx="8" ry="2.8" fill="currentColor"/><path d="M12 18V3" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><path d="M13 3.5l7 2.8-7 2.8z" fill="currentColor"/>',
  food: '<path d="M4 11a8 6 0 0 1 16 0z" fill="currentColor"/><path d="M3.5 14h17" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/><path d="M4.5 17h15v1a3 3 0 0 1-3 3h-9a3 3 0 0 1-3-3z" fill="currentColor"/>',
  bev_cart: '<path d="M6 7h12l-1.6 14H7.6z" fill="currentColor"/><path d="M13 7l2-5" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>',
  irrigation: '<path d="M12 2.5c4 5.4 6.5 8.6 6.5 12a6.5 6.5 0 0 1-13 0c0-3.4 2.5-6.6 6.5-12z" fill="currentColor"/>',
  pavilion: '<path d="M12 3l10 8H2z" fill="currentColor"/><path d="M5 11v10M19 11v10M12 11v10" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>'
};
SPOT_I.fleet = SPOT_I.cart_barn;
SPOT_I.grounds = '<path d="M3 20h18v-4h-5v-4h-5V8H6v4H3z" fill="currentColor"/>';
/* where the building stands (the land's own keys), and how high its roof is; a place with neither floats over its pad */
const SPOT_AT = { clubhouse: ['clubhouse', 8.5], shed: ['shed', 6], parking: ['parking', 4], gardens: ['gardens', 4.5], practice: ['puttingGreen', 4.5], food: ['snackShack', 6.5] };
const SPOTS = [], SP = { x: 0, y: 0 }, SPOT_GAP = 48, MAP_HINT = taps($('mapHint').textContent); let spotOn = '';
/* A TAP ON A PICTURE NAMES IT, in the words already at the foot of the Map. The buildings stand close together, so the pictures are
   nudged apart until a finger can tell them from each other. */
function spotPick(id) { spotOn = id; $('mapHint').textContent = id ? cfg.economy.places[id].name : MAP_HINT; for (const o of SPOTS) o.el.classList.toggle('on', !!id && o.id === id); }
function spots() {
  let n = 0;
  /* only on the Map (the owner, 2026-12-11): up close the buildings and the pad tags already say what is what */
  if (S && R && overview && !ended && !designing && !decor) {
    const w = innerWidth, h = innerHeight, map = ctx.map;
    for (const s of stationsNow()) {
      if (!s.place || !SPOT_I[s.place]) continue;
      const at = SPOT_AT[s.place], b = at && map[at[0]], x = b ? b.x : s.x, y = b ? b.y : s.y;
      R.project(x, y, SP, b ? at[1] : 4.2);
      if (SP.x < 18 || SP.x > w - 18 || SP.y < 118 || SP.y > h - 96) continue;
      if (n === SPOTS.length) { const el = document.createElement('button'), o = { el, key: '', id: '', on: false, px: 0, py: 0 }; el.type = 'button'; el.className = 'spot'; el.addEventListener('click', () => spotPick(spotOn === o.id && !MOUSE ? '' : o.id)); if (MOUSE) { el.addEventListener('mouseenter', () => spotPick(o.id)); el.addEventListener('mouseleave', () => spotPick('')); } document.body.append(el); SPOTS.push(o); }
      const o = SPOTS[n++], key = s.place + (s.st === 'open' || s.st === 'locked' ? ':0' : ':1'); o.px = SP.x; o.py = SP.y;
      if (o.key !== key) { o.key = key; o.id = s.place; o.el.innerHTML = '<i><svg viewBox="0 0 24 24" aria-hidden="true">' + SPOT_I[s.place] + '</svg></i><b>' + cfg.economy.places[s.place].name + '</b>'; o.el.setAttribute('aria-label', cfg.economy.places[s.place].name); o.el.title = cfg.economy.places[s.place].name; o.el.classList.toggle('not', key.endsWith(':0')); }
      if (!o.on) { o.on = true; o.el.style.display = 'flex'; }
    }
    apart(SPOTS.slice(0, n), SPOT_GAP, 24, 118, w - 24, h - 96);
    for (let i = 0; i < n; i++) SPOTS[i].el.style.transform = 'translate(' + Math.round(SPOTS[i].px) + 'px,' + Math.round(SPOTS[i].py) + 'px) translate(-50%,-50%)';
  }
  for (let i = n; i < SPOTS.length; i++) if (SPOTS[i].on) { SPOTS[i].on = false; SPOTS[i].el.style.display = 'none'; }
}
function moods() {
  let worst = null, q = 0;
  if (S && R && !ended && !overview && !designing && !decor) for (const g of S.groups) { const v = usedUp(g); if (v >= cfg.mood.cross && v > q && g.st !== 'gone') { q = v; worst = g; } }
  let on = false;
  if (worst) { R.project(worst.x, worst.y, MP); on = MP.x > 24 && MP.x < innerWidth - 24 && MP.y > 136 && MP.y < innerHeight - 90; }
  if (on !== MOOD.on) { MOOD.on = on; MOOD.el.style.display = on ? 'flex' : 'none'; }
  if (on) { MOOD.el.style.setProperty('--p', Math.round(Math.min(1, q) * 100) + '%'); MOOD.el.style.transform = 'translate(' + Math.round(MP.x) + 'px,' + Math.round(MP.y) + 'px) translate(-50%,-185%)'; }
}

/* ---- input: every action is a command ---- */
const T = { x: 0, y: 0 };
const input = createInput($('view'), $('stick'), {
  /* the stick steers on the SCREEN: the view is turned off north (render.js), so a heading is turned with it */
  onDir(h) { handsOn(); if (h >= 0) { firstDrag(); if (!paused) lookAt = null; } if (S && !ended && !bot) heading(h < 0 || !R ? h : (h + R.turn) % 16); },
  onTap(x, y) { handsOn(); if (!S || ended || bot || !R) return; R.pick(x, y, T); stickH = sentH = -1; trip = ''; errand = null; goTo(T.x, T.y); },
  onLeave() { errand = null; handsOn(); if (S && !ended && S.player.mode !== 'walk') command(S, 'exit'); },
  /* the keys are the game's only while the course is in front: never under a sheet, the map or the home screen */
  busy: () => !S || overview || !!designing || !!decor || homeUp() || !!document.querySelector('.veil.on:not(.peek)')
});
/* NOTHING ON THE HUD LETS A TAP THROUGH to the ground under it. A drag that starts there is still the stick: the goal line is
   where a thumb rests. The goal line and its arrow do what they say. */
input.over($('goalText'), goalGo);
input.over($('arrow'), () => { if (pin) goPin(pin); else goalGo(); });
for (const el of document.querySelectorAll('#top .pill,#bank')) input.over(el, () => {});
for (const o of PRICES) { const go = () => { if (o.p && S && !ended) { if (placeAt(S, ctx) === o.p.pid) { cardFor = null; standT = 1; return; }   // already there: its card comes back up
    wanted = null; goPin({ id: o.p.pid, name: o.p.name, x: o.p.x, y: o.p.y }); } }; input.over(o.el, go); o.el.addEventListener('click', e => { if (!e.detail) go(); }); }
$('goalText').addEventListener('click', e => { if (!e.detail) goalGo(); });   // from the keyboard: a finger or a mouse has been dealt with above
$('leave').addEventListener('click', () => { errand = null; handsOn(); if (S && !ended) command(S, 'exit'); });

/* ---- the loop: a fixed tick, drawn in between ---- */
/* NOTHING NEEDS YOU, SO THE DAY RUNS ON (the owner, 2026-12-23; config shift.fastSpeed). calm() is asked before every tick, so the
   first one that is not calm is played at normal speed. It is the page's clock only: the ticks, the commands and the day are the same.
   Calm is the sim's own word that nobody will need you in the next moments (sim.js handsFree: a crew on every station, from the gates
   opening; with part of a crew, no group about to reach a station of yours; or every group off), no question open, nobody on their way to you, and your hands off: not walking, riding, going to a place you
   picked, or working a ring that is yours. (Standing where a hire works is not a job: they have it.) */
let pace = 1, handT = 0;   // how fast the day runs now, and how long your hands were last on it
function handsOn() { handT = cfg.shift.handsS; pace = 1; }
$('view').addEventListener('pointerdown', handsOn);
const JOBS = { checkin: 'clerk', sendoff: 'starter', sendoff2: 'starter', keys: 'attendant', snack: 'cook', range: 'range_hand', bev: 'driver', halfway: 'grill' };   // who runs each station when it is not you
const afoot = p => p.go || p.dir >= 0 || p.vx !== 0 || p.vy !== 0;
function calm() {
  /* dawn with a crew (the owner, 2026-12-24: "dawn can go faster with employees"): the greenskeeper cuts, so once the morning's question
     is answered or put off, or there is none, the wait for the gates runs fast too, whatever other jobs are open. With no greenskeeper dawn is yours to mow in,
     and with one who will not get to every green the rest are yours: the line sends you to the mower (goalOf), and dawn waits at normal speed. */
  if (S.phase === 'dawn') return !!S.staff.greenskeeper && !(handT > 0) && !pin && !(agent && !agent.leave) && !afoot(S.player) && !(S.sit && S.sit.pick < 0 && !sitOff) && !/^(mow|home|park|clear)/.test(goalOf(S, ctx).key);
  if (S.phase !== 'open' || handT > 0 || pin || (agent && !agent.leave) || (S.work.id && !runs(S, JOBS[S.work.id])) || afoot(S.player) || sitOpen()) return false;
  return handsFree(S, ctx, cfg.shift.aheadS);
}
const DRAW = { route: false, overview: false, focus: null, job: null, way: null, pads: null, you: true, rate: 1 };
let frames = 0, frameMs = 0, ratioStep = 0, good = 0, fps = 0, tps = 0, ticksRun = 0, statT = 0;
const RATIOS = [Math.min(devicePixelRatio || 1, 2), 1.5, 1, 0.75].filter((v, i, a) => i === 0 || v < a[0]);
function size() { if (R) R.resize(innerWidth, innerHeight, RATIOS[ratioStep]); }
let sizeDue = false;
addEventListener('resize', () => { size(); if (S && !ended) hud(true); frameEdit(); if (cardFor) liftCam(cardFor); });
/* THE BRAND'S FONTS never hold up the first tick. When both are in, the page switches to them (html.fonts) and the signs on the ground
   are drawn again in them. */
let fontsAsked = false, SND = null, fontsIn = false;
/* THEY ARE ASKED FOR AS THIS FILE STARTS, when everything the start waits for is already here, and the loading screen holds for them up to
   FONT_MS (it is the only thing that waits: the day is playable). So nobody sees plain letters change shape. On a line slower than that they
   swap when they land. */
const FONT_MS = 400, fontsCome = document.fonts ? Promise.all([document.fonts.load('32px "Lilita One"'), document.fonts.load('900 26px Nunito')]).then(() => { fontsIn = true; document.documentElement.classList.add('fonts'); }, () => {}) : Promise.resolve();
function fontsLater() {
  fontsAsked = true;
  /* a fresh launch opens on the home screen; a reload goes straight back into the day */
  let seen = false; try { seen = !!sessionStorage.getItem('rtc_home'); } catch (e) {}
  if (!seen && !bot && !$('which').classList.contains('on')) { $('home').classList.add('first', 'wait'); showHome(); }   // (`wait`: its pieces hold still until it can be seen)
  /* the course is playable: lift the loading screen */
  Promise.race([fontsCome, new Promise(f => setTimeout(f, FONT_MS))]).then(() => { $('home').classList.remove('wait'); if (window.__loaded) window.__loaded(); });
  /* sound comes after the start too (sound.js): every sound is made in code, so there is nothing more to download */
  import('./sound.js?v=4').then(m => { SND = m; paintSound(); }, () => {});
  /* and so does what makes it an installed app: offline, and a new version put on at the home screen (installed.js).
     Fetched a little later still, so it is behind the course's own pictures. With no network it is here already, and has something to say.
     `playing` is a day that is open, a card on it or not: a day picked up again can open on a card, and the clock then stands still until it is answered */
  setTimeout(() => import('./installed.js?v=1').then(m => m.start({ store, auth, homeUp, resync, paint: paintAcct, say: t => tell(t, 3000, 'bad', ALWAYS), playing: () => !!S && $('home').hidden && !$('which').classList.contains('on') && !document.hidden }), () => {}), navigator.onLine ? 4000 : 0);
  fontsCome.then(() => { if (!fontsIn) return; if (R && S) R.relabel(S, ctx, true); if (S) hud(true); });
}
function frame(now) {
  requestAnimationFrame(frame);
  if (!fontsAsked && S && (S.tick > 0 || $('which').classList.contains('on'))) fontsLater();   // a question about which course is not left under the loading screen
  if (SND && S) { SND.mower(S.player.mode === 'mower' && !paused); SND.ambient(parseInt(clockOf(S, cfg), 10)); SND.music(); }
  const real = Math.min(0.5, (now - last) / 1000), dt = Math.min(0.1, real); last = now;   // `dt` is the sim's, `real` is the reader's (voice)
  if (!S) return;
  if (sizeDue) { sizeDue = false; size(); }   // a new resolution clears the canvas: it is set just before a draw, never after one (that showed an empty field for a frame)
  DRAW.edit = designing || decor;   // the renderer lights the course evenly for these and marks the hole (render.js markHole)
  if (paused) { news.hid = true; pace = 1; const on = id => $(id).classList.contains('on'), up = (on('place') || on('results') && S.phase === 'after') && !homeUp(); if ((overview || designing || decor || up) && R) { DRAW.overview = overview; DRAW.focus = designing ? designing.focus : decor ? decor.focus : up ? lookAt : null; DRAW.job = DRAW.way = null; if (up) { DRAW.night = null; moods(); } R.draw(S, ctx, 1, now / 1000, null, DRAW); spots(); } return; }
  DRAW.focus = lookAt; agentStep(dt); DRAW.agent = agent;
  if (!ended) {
    if (!bot && afoot(S.player)) handT = cfg.shift.handsS; else handT -= dt;
    pace = calm() ? Math.min(cfg.shift.fastSpeed, pace + cfg.shift.fastSpeed * dt) : 1;   // up to speed over a second, back down at once
    const part = S.phase, rate = part === 'closing' ? cfg.shift.closeSpeed : pace;   // no waiting at the close: the last groups come in fast
    acc += dt * scale * rate; DRAW.rate = rate;
    if (!bot) steer();
    let n = 0;
    while (acc >= TICK && n < 12 * rate) {
      if (R) R.snapshot(S);
      if (bot) bot(S, ctx);
      step(S, ctx); acc -= TICK; n++; ticksRun++;
      if (S.log.length !== keptLog || S.tick - keptAt >= KEEP_TICKS) keepDay();
      if (S.done) { hud(false); finish(); break; }
      /* something needs you, or the gates opened or closed: what is left of a fast frame is not played into it */
      if (S.phase !== part || (pace > 1 && !calm())) { pace = 1; acc %= TICK; break; }
    }
    if (acc >= TICK) acc = 0;
    if (!ended) { hud(false); stand(real); }   // how long you have stood there is the player's time: by the sim's, a slow phone took seconds to open a card
  }
  if (!paused) travelling();
  if (pin && S && S.player.mode === 'walk' && Math.hypot(S.player.x - pin.x, S.player.y - pin.y) < 1.6) { asked = trip === pin.id ? trip : ''; pin = null; trip = ''; }
  if (R) {
    if (!ended) prices();
    const to = target(), day = S.phase !== 'after';
    DRAW.route = showRoute; DRAW.overview = overview; DRAW.job = to; DRAW.way = to && !overview ? wayTo(to) : null; DRAW.night = day || bot ? null : DRAW.pads;
    R.draw(S, ctx, ended ? 1 : acc / TICK, now / 1000, to, DRAW); arrow(to); moods(); you(); stickShow(to); spots(); voice(real); if (!ended) ringTicks();
  }
  /* dynamic resolution: drop a step when frames run long, climb back when they are short */
  frames++; frameMs += dt * 1000;
  if (frames >= 90) {
    const avg = frameMs / frames; fps = Math.round(1000 / avg);
    if (avg > 22 && ratioStep < RATIOS.length - 1) { ratioStep++; good = 0; sizeDue = true; }
    else if (avg < 17.5 && ratioStep > 0 && ++good >= 6) { ratioStep--; good = 0; sizeDue = true; }
    frames = 0; frameMs = 0;
  }
  if (DEBUG && now - statT > 500) {
    tps = Math.round(ticksRun / ((now - statT) / 1000)); ticksRun = 0; statT = now;
    const i = R ? R.info() : { calls: 0, triangles: 0, dpr: 0 };
    $('dbgStats').textContent = fps + ' fps · ' + tps + ' ticks/s · ' + scale + 'x\n' + i.calls + ' calls · ' + i.triangles + ' tris · dpr ' + i.dpr + (S.debug ? '\nNot saved: debug used' : '');
  }
}
document.addEventListener('visibilitychange', () => {
  paused = document.hidden || !$('home').hidden || overview || !!designing || !!decor || !!document.querySelector('.veil.on:not(#results)') || (!bot && !ended && $('results').classList.contains('on'));
  if (document.hidden) { news.hid = true; input.release(); analytics.last(); keepDay(); }
  last = performance.now();
});

/* ---- THE HOME SCREEN (the owner, 2026-12-22: "We need a Home Screen like a real iPhone app"). The game is paused under it.
   Play goes into the day. It is the Course tab here: the other tabs open their pages over it, and Course or the cross comes back.
   You, Home screen brings it back from the day. Every number on it is the one the game's own top bar shows. ---- */
let homeT = 0;
function homeUp() { const h = $('home'); return !h.hidden && !h.classList.contains('go'); }
function paintHome() {
  if (S) {
    const earned = S.tally.fees - S.tally.refunds + S.tally.tips + S.tally.extras, mid = S.tick >= KEEP_TICKS || S.phase !== 'dawn';
    $('hName').textContent = S.brand.name || 'Your course';
    $('hDay').textContent = 'Day ' + S.no; $('hStars').textContent = S.stars.toFixed(2);
    $('hGoal').textContent = mid ? money(earned) + ' of ' + money(S.goal) : 'Goal ' + money(S.goal);
    $('hPlay').textContent = mid ? 'Continue' : 'Play';
    $('hNext').textContent = !mid ? '' : S.phase === 'after' ? 'After hours' : 'Pick up at ' + clockOf(S, cfg);
  }
  const a = window.RTG_AUTH, st = a && a.state ? a.state() : null; $('hAcct').textContent = st && st.signedIn ? st.name || 'Account' : 'Sign in to save';
}
function showHome() {
  const h = $('home'); clearTimeout(homeT);
  paintHome(); h.classList.add('art'); h.classList.remove('go'); h.hidden = false; paused = true; input.release();
  if (R && R.preload) R.preload();
  setTimeout(() => { if (homeUp()) face('hFace', 80); }, 1200);   // once the screen has come in: drawing you takes a moment
}
/* you, as you are dressed now, in a small frame */
function face(id, size) { const url = S && R && R.selfie ? R.selfie(S, size) : '', box = $(id); if (!url) return; const im = document.createElement('img'); im.src = url; im.alt = ''; box.replaceChildren(im); }
function leaveHome() {
  const h = $('home'); if (!homeUp()) return;
  try { sessionStorage.setItem('rtc_home', '1'); } catch (e) {}
  h.classList.add('go');
  /* the day starts once it can be seen: nothing ticks, draws or downloads under the transition */
  homeT = setTimeout(() => { h.hidden = true; h.classList.remove('first'); paused = document.hidden || !!document.querySelector('.veil.on'); last = performance.now(); if (S && !ended) hud(true); }, 480);
}
$('homePlay').addEventListener('click', () => { if (!homeUp()) return; play('thwack'); leaveHome(); });
$('homeSign').addEventListener('click', () => $('signIn').click());
$('hSnd').addEventListener('click', () => $('sndBtn').click());
$('hMus').addEventListener('click', () => $('musBtn').click());
$('homeBtn').addEventListener('click', () => { closePages(true); showHome(); });
function paintAcct() {
  const a = window.RTG_AUTH, s = a && a.state ? a.state() : null;
  const days = store.pending(), at = s && s.signedIn ? store.where() : 'guest';   // said as it is: 'saved to your account' only when the account has all of it
  $('acct').textContent = at === 'guest' ? 'Playing as a guest. Your course is saved on this device.' : 'Signed in' + (s.name ? ' as ' + s.name : '') + '. '
    + (at === 'account' ? 'Your course is saved to your account.' : at === 'kept' ? 'This course is kept on this device, not in your account.' : at === 'ask' ? 'This course is on this device, not in your account. Pick which to keep.'
      : at === 'pending' && days ? (days === 1 ? '1 day is' : days + ' days are') + ' on this device and not in your account yet.' : 'This course is on this device. Your account has not answered yet.');
  $('backBtn').hidden = !store.backups().length; $('clubsBtn').hidden = !owns2(); $('homeBtn').hidden = homeUp();
  $('signIn').textContent = s && s.signedIn ? 'Account' : 'Sign in to save everywhere';
  if (homeUp()) paintHome();
}
function gainRow(label, was, now, cls) { const d = document.createElement('div'), b = document.createElement('b'); d.className = 'gain'; d.append(label); if (was) { const w = document.createElement('s'); w.textContent = was; b.append(w, ' \u2192 '); } b.append(now); if (cls) b.className = cls; if (now !== '') d.append(b); return d; }
/* YOUR COURSE, the first page: the land, today's money against the goal, who is coming, and the way back to the day */
function paintManage() {
  hud(true); const box = $('manRows'), took = S.tally.fees - S.tally.refunds + S.tally.tips + S.tally.extras; box.textContent = ''; $('manSit').hidden = !sitOpen();
  $('manTitle').textContent = S.brand.name || 'Your course'; $('manTier').textContent = cfg.economy.tiers[S.tier].name;
  $('manCash').textContent = money(took); $('manGoal').textContent = 'Goal ' + money(S.goal) + (took >= S.goal ? ' \u2713' : ''); $('manFill').style.width = Math.min(100, S.goal ? took / S.goal * 100 : 100) + '%'; $('manFill').classList.toggle('met', took >= S.goal);
  const row = (k, v) => box.append(gainRow(k, '', v));
  if (S.event) row('Today', S.champ ? 'Championship' : EVENT[S.event][0]);
  if (S.phase !== 'after') { sheetOf(S, 3, SH); const here = SH.filter(g => g.st !== 'sched').length, soon = SH.filter(g => g.st === 'sched').map(g => clockOf({ tick: g.arrive, dawnS: S.dawnS }, cfg)); row('Next golfers', SH.length ? (here ? ['Here now'] : []).concat([...new Set(soon)]).slice(0, 3).join(' · ') : 'No more today'); }
  if (!$('starsPill').hidden) row('Your stars', S.stars.toFixed(2));
  row('Cash to spend', money(S.cash));
  if (S.phase === 'dawn' || S.phase === 'open') for (const [k, v] of morning) row(k, v);
  if ($('manMap').clientWidth) mapPic();   // (hidden, it has no size yet: openTab draws it once it is up)
}
/* THE LAND AT THE TOP OF YOUR COURSE is the course itself: one frame of it from above, drawn as the page opens and copied (no picture is
   loaded and nothing is drawn while you read), with the Map's own pictures over the places. */
let landAt = { key: '' };
function mapPic() {
  const box = $('manMap').parentNode, pins = $('manPins'); pins.textContent = ''; if (!R) return;
  const w = box.clientWidth, h = box.clientHeight, at = stationsNow().filter(s => s.place && SPOT_I[s.place]).map(s => { const k = SPOT_AT[s.place], b = k && ctx.map[k[0]]; return { s, x: b ? b.x : s.x, y: b ? b.y : s.y }; });
  if (!at.length) return;
  const top = Math.min((parseFloat(getComputedStyle($('closeManage')).top) || 10) + 18, h * 0.4), draw = f => { R.draw(S, ctx, 1, 0, null, { snap: true, overview: true, focus: f, you: false }); for (const p of at) { const q = R.project(p.x, p.y, { x: 0, y: 0 }); p.px = q.x; p.py = q.y; } };
  try {
    /* where to stand: looked at once from the middle, then moved so every place is in the picture and clear of the cross and the Map button. Kept until the places or the screen change */
    const key = [map.land, at.length, innerWidth, innerHeight].join();
    if (landAt.key !== key) {
      const n = at.length, z = 40; draw({ x: at.reduce((a, p) => a + p.x, 0) / n, y: at.reduce((a, p) => a + p.y, 0) / n, zoom: z });
      const X = at.map(p => p.px), Y = at.map(p => p.py), x0 = Math.min(...X), x1 = Math.max(...X), y0 = Math.min(...Y), y1 = Math.max(...Y), k = Math.max((x1 - x0) / (w - 168), (y1 - y0) / (h - top - 32), 0.45);
      const q = R.pick((x0 + x1) / 2 + (innerWidth / 2 - (w - 104) / 2) * k, (y0 + y1) / 2 + (innerHeight / 2 - (top + h - 18) / 2) * k, { x: 0, y: 0 }); landAt = { key, x: q.x, y: q.y, zoom: z * k };
    }
    draw(landAt);
    const v = $('view'), k = v.width / innerWidth, c = $('manMap'); c.width = Math.round(w * k); c.height = Math.round(h * k); c.getContext('2d').drawImage(v, 0, 0, c.width, c.height, 0, 0, c.width, c.height);
    R.draw(S, ctx, 1, 0, null, { snap: true, you: true });   // and the camera is back where it was
  } catch (e) { return; }
  apart(at, 30, 20, 20, w - 20, h - 20);
  for (const p of at) { const el = document.createElement('i'); el.title = cfg.economy.places[p.s.place].name; el.className = 'pin' + (p.s.st === 'open' || p.s.st === 'locked' ? ' not' : ''); el.style.transform = 'translate(' + Math.round(p.px) + 'px,' + Math.round(p.py) + 'px)'; el.innerHTML = '<svg viewBox="0 0 24 24">' + SPOT_I[p.s.place] + '</svg>'; pins.append(el); }
}
/* pictures nudged apart until no two are closer than `gap`, inside a box */
function apart(list, gap, x0, y0, x1, y1) {
  for (let k = 0; k < 40; k++) { let hit = false;
    for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) { const a = list[i], b = list[j]; let dx = b.px - a.px, dy = b.py - a.py, d = Math.hypot(dx, dy); if (d >= gap - 0.5) continue; if (d < 0.01) { dx = 0.01 * (i + 1); dy = 0.01; d = Math.hypot(dx, dy); }
      hit = true; const p = (gap - d) / 2 / d; a.px -= dx * p; a.py -= dy * p; b.px += dx * p; b.py += dy * p; }
    for (const o of list) { o.px = Math.max(x0, Math.min(x1, o.px)); o.py = Math.max(y0, Math.min(y1, o.py)); }
    if (!hit) break; }
}
/* ---- PAGES (the owner, 2026-12-24, shown the app shell: "B looks pretty nice"). The one button opens Your course, and from there the tab bar
   moves between Course, Build, Staff, Records and You. It is on these pages and on the home screen, never over the day or a place's card.
   `stack` is what is open: a tab's page, and one more when something is opened from inside it (a person from Staff, your golfer from You).
   That one comes in from the right and goes back the way it came: its chevron, a swipe from the left edge, Escape, or the browser's back.
   The day waits under them as it does under a sheet, and the cross goes straight back to it. A page never opens by itself. ---- */
const ROOTS = { course: 'manage', build: 'book', staff: 'staff', records: 'records', you: 'youPage' }, TAB_OF = { manage: 'course', book: 'build', staff: 'staff', crew: 'staff', records: 'records', youPage: 'you', deep: 'you' };
const PAINT = { manage: paintManage, book: () => paintBook(), staff: () => paintStaff(), crew: () => paintCrew(), records: () => paintRecTab(), youPage: paintYou, deep: () => paintDeep() };
let stack = [], from = '';   // from: the place whose card opened this page, and so where its chevron goes
/* WHEN A CARD'S OWN MOVE IS OVER, whenever that is: a slow phone starts one late, and a timer took the page from under it halfway. At once if
   nothing moves, and never later than LAST_MS. Returns what calls it off. */
const LAST_MS = 1500;
function afterMove(card, then) { let t = 0, off = false; const go = () => { if (off) return; off = true; clearTimeout(t); then(); }; t = setTimeout(go, LAST_MS);
  Promise.all((card.getAnimations ? card.getAnimations() : []).map(a => a.finished)).then(go, go); return () => { off = true; clearTimeout(t); }; }
const stay = el => { if (el.underOff) el.underOff(); el.underOff = null; };
const front = () => stack[stack.length - 1] || '', dot = (tab, on) => { for (const b of document.querySelectorAll('[data-tab="' + tab + '"]')) b.classList.toggle('has', on); };
function put(id, how, keep) { const el = $(id), card = el.querySelector('.card'); gone(el); stay(el); el.classList.remove('still', 'push', 'pop', 'under'); if (how) el.classList.add(how); card.style.animation = card.style.transition = card.style.transform = ''; openSheet(id); if (!keep) card.scrollTop = 0; }
function drop(id, how) { const el = $(id); if (id === 'crew') crewView = null; el.classList.remove('still', 'push', 'pop'); if (how === 'push') el.classList.add(how); hide(id); if (how === 'still') gone(el); }
function openTab(tab) {
  if (!S || ended) return;
  if (tab === 'course' && homeUp()) { closePages(true); return; }   // the home screen is the Course tab while it is up
  const id = ROOTS[tab], was = front();
  if (was === id) { $(id).querySelector('.card').scrollTo({ top: 0, behavior: CALM ? 'auto' : 'smooth' }); return; }
  if (stack.length > 1 && stack[0] === id) { backOne(); return; }
  if ($('place').classList.contains('on')) closeSheet('place');
  stack = [id]; from = ''; PAINT[id](); if (was) drop(was, 'still');
  put(id, was || homeUp() ? 'still' : ''); if (id === 'manage') mapPic(); pageBar();
}
/* something opened from inside a page. The page under it slips aside, and is there again on the way back */
function push(id) {
  const was = front(); stack.push(id); put(id, was ? 'push' : ''); if (was) { const el = $(was); el.classList.remove('on', 'still', 'push', 'pop'); el.classList.add('under'); el.inert = true; stay(el); el.underOff = afterMove($(id).querySelector('.card'), () => el.classList.remove('under')); }
  pageBar();
}
function backOne() {
  if (stack.length > 1) { const id = stack.pop(); PAINT[front()](); put(front(), 'pop', true); drop(id, 'push'); pageBar(); return; }
  const pid = from; closePages(); if (pid && placeAt(S, ctx) === pid) { paintPlace(pid); openSheet('place'); liftCam(pid); }
}
function closePages(still) {
  if (!stack.length) return; const id = front(); stack = []; from = ''; drop(id, still ? 'still' : '');
  paused = document.hidden || homeUp() || overview; last = performance.now(); if (homeUp()) paintHome(); pageBar();
}
/* the tab bar: up with a page, the current one marked, and the browser told how deep we are */
function pageBar() {
  const bar = $('tabs'), id = front(), tab = TAB_OF[id] || 'course'; bar.classList.toggle('now', homeUp()); bar.classList.toggle('crewed', id === 'crew'); bar.classList.toggle('on', !!id);
  for (const b of document.querySelectorAll('[data-tab]')) if (b.closest('#home') ? b.dataset.tab === 'course' : b.dataset.tab === tab) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
  track();
}
for (const b of document.querySelectorAll('[data-tab]')) b.addEventListener('click', () => openTab(b.dataset.tab));
for (const id of ['closeManage', 'closeBook', 'closeStaff', 'closeRecords', 'closeYou', 'closeDeep', 'closeCrew', 'manBack']) $(id).addEventListener('click', () => closePages());
for (const id of ['deepBack', 'crewBack']) $(id).addEventListener('click', backOne);
/* THE BROWSER'S OWN BACK (a button on Android, a key or a gesture elsewhere) does what the chevron does. Each page open is one step in the
   history, and the Map is one: put there as it opens and taken away as it closes, so on the day itself back leaves the game as it always
   did, and nobody has to press it more often than there are pages. A step left over from before a reload is taken away too. */
const depth = () => stack.length + (overview ? 1 : 0), stepNow = () => (history.state && history.state.rtc) | 0;
let stepping = 0, stepT = 0;   // 1: the history is catching up with us. 2: we are catching up with it
function track() {
  if (stepping) return; const want = depth(), have = stepNow(); if (want === have) return;
  try { if (want > have) { for (let i = have + 1; i <= want; i++) history.pushState({ rtc: i }, ''); return; }
    stepping = 1; clearTimeout(stepT); stepT = setTimeout(() => { stepping = 0; }, 1000); history.go(want - have); } catch (e) { stepping = 0; /* a browser that will not: the game's own ways back all work */ }
}
addEventListener('popstate', () => {
  if (stepping === 1) { clearTimeout(stepT); stepping = 0; track(); return; }
  stepping = 2; const n = stepNow(); for (let i = 0; i < 4 && depth() > n; i++) if (overview) setMap(false); else backOne();
  stepping = 0; track();
});
/* A SWIPE FROM THE LEFT EDGE goes back, with the page under the finger all the way. The edge is ours: the browser's own swipe would move the
   page as well (so a touch that starts there is no tap). */
const EDGE = 22;
for (const id of ['deep', 'crew']) {
  const el = $(id), card = el.querySelector('.card'); let x0 = -1, dx = 0, v = 0, was = 0, at = 0, under = null;
  el.addEventListener('touchstart', e => { x0 = -1; const t = e.touches[0]; if (front() !== id || e.touches.length !== 1 || t.clientX - el.getBoundingClientRect().left > EDGE || innerWidth > 600 && innerHeight > 480) return;
    if (e.cancelable) e.preventDefault(); x0 = was = t.clientX; dx = v = 0; at = e.timeStamp; under = stack.length > 1 ? $(stack[stack.length - 2]) : null; }, { passive: false });
  el.addEventListener('touchmove', e => { if (x0 < 0) return; const t = e.touches[0], w = innerWidth; if (e.cancelable) e.preventDefault(); if (e.timeStamp > at) v = 0.6 * (t.clientX - was) / (e.timeStamp - at) + 0.4 * v; was = t.clientX; at = e.timeStamp; dx = Math.max(0, was - x0);
    card.style.animation = card.style.transition = 'none'; card.style.transform = 'translateX(' + dx + 'px)';
    if (under) { const c = under.querySelector('.card'); stay(under); under.classList.add('under'); c.style.animation = c.style.transition = 'none'; c.style.transform = 'translateX(' + -28 * (1 - dx / w) + '%)'; under.style.setProperty('--u', -28 * (1 - dx / w) + '%'); } }, { passive: false });
  const end = e => { if (x0 < 0) return; x0 = -1; const w = innerWidth, go = e.type === 'touchend' && (dx > w / 3 || (dx > 24 && v > 0.4)); if (!dx) return;
    if (go) { const u = under; el.style.setProperty('--t', Math.round(Math.max(110, Math.min(260, (w - dx) / Math.max(1, v)))) + 'ms'); backOne(); if (u) afterMove(u.querySelector('.card'), () => u.style.removeProperty('--u')); return; }
    const c = under && under.querySelector('.card'); for (const [q, to] of [[card, ''], [c, 'translateX(-28%)']]) if (q) { q.style.transition = 'transform .22s ease-out'; q.style.transform = to; }
    const u = under; afterMove(card, () => { if (x0 >= 0) return; card.style.transition = ''; if (u && front() === id) { u.classList.remove('under'); c.style.animation = c.style.transition = c.style.transform = ''; u.style.removeProperty('--u'); } }); };
  el.addEventListener('touchend', end); el.addEventListener('touchcancel', end);
}
$('menuBtn').addEventListener('click', () => openTab('course'));
$('manSit').addEventListener('click', () => { closePages(); openSit(); });
/* YOU: your golfer, the course's name and colors, sound, the account, and what is seldom needed. Each row opens its own page */
function paintYou() { $('youName').textContent = S.brand.name || 'Your course'; face('youFace', 176); paintAcct(); paintSound(); }
const DEEP = { gear: ['Your golfer', () => paintGear()], brand: ['Name and colors', () => paintBrand()], clubs: ['Your clubs', () => paintClubs()], backs: ['Older courses', () => paintBacks()], how: ['How to play', () => paintHow()] };
let deep = 'gear';
function paintDeep() { for (const k in DEEP) $(k).hidden = k !== deep; $('deepTitle').textContent = DEEP[deep][0]; $('deepBack').lastChild.textContent = from ? cfg.economy.places[from].name : 'You'; DEEP[deep][1](); }
function openDeep(k, pid) { deep = k; from = pid || ''; paintDeep(); push('deep'); $('deep').style.setProperty('--hh', $('deep').querySelector('.head').offsetHeight + 'px'); }   // --hh: what stays in sight on it (you, over the clothes) stays under its head
for (const [id, k] of [['gearBtn', 'gear'], ['brandBtn', 'brand'], ['clubsBtn', 'clubs'], ['backBtn', 'backs'], ['howBtn', 'how']]) $(id).addEventListener('click', () => openDeep(k));
/* RECORDS: what the course has done and its trophies, the milestones ahead, and the people who come back */
let recTab = 'recs';
function paintRecTab() { for (const b of $('recTabs').children) { const on = b.dataset.box === recTab; b.className = on ? 'on' : ''; b.setAttribute('aria-selected', String(on)); $(b.dataset.box).hidden = !on; } ({ recs: paintRecords, miles: paintMiles, regs: paintRegs })[recTab](); }
for (const b of $('recTabs').children) b.addEventListener('click', () => { recTab = b.dataset.box; paintRecTab(); $('records').querySelector('.card').scrollTop = 0; });
/* HOW TO PLAY, behind its button (nothing opens by itself): a section a topic, every number from the config */
function guide() {
  const e = cfg.economy, R = cfg.regulars, T = cfg.tourney, rv = cfg.rival, pub = e.tiers.public, D = cfg.decor, K = cfg.clubs;
  return [
    ['Your day', ['Dawn: your greenskeeper cuts the greens. Take the mower if you want to help.', 'Open: your crew checks groups in and sends them off. Stand in a ring to take over. You are faster than anybody in training.',
      'The line at the bottom always says what is next.', 'Most days something comes up. Tap Decide to make the call.', 'After the last group: walk the course and spend. Then end the day.']],
    ['Your staff', ['You start with ' + Object.keys(e.training.raw.crew).length + ' people in training. Every new building brings another. They are slow until you train them.', 'An ad brings somebody better. They are trained already, and they can go further. Better ads bring better people.', 'The shop sells nothing until you hire a Shop Attendant.', 'Lessons need a coach. Hire one, or use somebody you have. A poor golfer coaches badly, and pupils say so.', 'Once everybody at a station is trained the day runs itself, and fast. Touch the course to slow it down.', 'Train your people there too. Move them between jobs, or let them go.', 'A hiring agent brings the list the next morning. The day waits while you hire or send them home. Each candidate has five skills, and maybe a strength and a weakness.', 'Every job leans on two skills. They are marked on the person.', 'Skills do more than that. A charming clerk earns bigger tips. A greenskeeper with the knack cuts finer. Each person\'s page lists what they bring to the job.', 'The whole crew counts too. A charming crew warms your regulars. A crew that knows grass makes the course look better.',
      'Pay the one you pick. They start ' + STEPS[0] + '. Train them to ' + STEPS[1] + ', then ' + STEPS[2] + '. Each step says what it changes. Not everyone can go all the way.', 'Tap a person in Staff to move them to another job, or to let them go.', 'A coach with a handicap of ' + hcpText(cfg.pro.maxHcp) + ' or better pleases nearly every pupil.']],
    ['Winning a day', ['Each day has a goal. Beat it to win the day and earn a bonus.', 'The goal follows your usual day. It asks for ' + pc0(e.goal.share) + ' of it, and ' + pc0(e.goal.streak) + ' more for each win in a row. A loss starts that over.', 'In your first ' + e.goal.week.length + ' days it follows the tee sheet, so every group you keep counts.', 'Groups lose patience. Keep them moving and they tip.',
      'Rush groups wait less and tip more. Tourists wait longer and spend more.', 'Check everyone in on time and the last group is in by close.']],
    ['Your greens', ['Every golfer wears a green down a little. After ' + cfg.economy.turf.rest + ' in a day, each one does more harm. Shaggy greens cost you stars, and some groups do not show up the next day.', 'A greenskeeper cuts so many greens each dawn, the worst first, and mends them by day. Training them covers more.', 'The Mower Shed cuts finer. Irrigation slows the wear. The Maintenance Barn adds a mower and mends more by day.', 'A busy course earns more and needs all of it. A quiet one can charge more and stay perfect.']],
    ['The green fee', ['From day ' + cfg.price.fromDay + ', set tomorrow\'s fee on the day card or at the Pro Shop.', 'A cheap round packs the tee sheet. Many golfers, small fees, and they spend more once they are here. That is a busy course: carts, a big lot, good upkeep.', 'A dear round brings few. That is a grand course: golfers pay your prestige on top, if it is quiet.', 'Prestige comes from stars, good greens, the Clubhouse, a pretty course and holes built up in full.', 'Pick the fee your course is built for. Without prestige, a dear round reviews harder.',
      'A red ! over a group means they are about to leave. Go to them.', 'The button at the top right has Build, Staff, Records and the Map.']],
    ['Building', ['After hours, up to three prices light up. Walk to one to see what it does.', "Stand on a place's pad to open its card, any time. Build shows you the way to every pad.", 'Every level adds something you can see. Food, Practice and each hole have three big steps.',
      'Buy the next hole from its pad. Mow its plot clear and it opens the next morning.', 'With ' + pub.holes + ' holes and ' + pub.stars + ' stars, the Clubhouse card lets you go Public.']],
    ['Semi-Private', ['A Public course with ' + e.tiers.semi.stars + ' stars can go ' + e.tiers.semi.name + ' at the Clubhouse.', 'It opens the back nine. Buy holes 10 to 18 in order.',
      'Members pay ' + money(cfg.members.dues) + ' each every morning. Good days win more. Bad days lose some.', 'With all 18 open, some groups play 18 and some play a nine.']],
    ['The last chapters', [e.tiers.club.name + ': all 18 holes and ' + e.tiers.club.stars + ' stars. Members pay more, and more of them fit.',
      e.tiers.tour.name + ': ' + e.tiers.tour.stars + ' stars. Tournament days bring a crowd that pays about ' + pc0(e.tiers.tour.gate) + ' of a usual day at the gates.']],
    ['More to build', ['New places show up as your course grows. Each one appears once you build the one before it.', 'Food grows a 19th Hole and a Halfway House. Practice grows a range and a Short Game Area. Then Irrigation, a Maintenance Barn and an Events Pavilion.']],
    ['Your regulars', ['Now and then a new face plays. After the round they stop to chat.', 'Give them good rounds and they come back. After ' + R.becomeAt + ' visits they are regulars.',
      'Each regular cares about one thing. Keep them happy and they bring friends and tip more.',
      'Let them down and they sit out a few days.', 'Some visits tell a story. Read it on the day card.']],
    ['The rival', [rv.name + ' opens across the road on day ' + rv.fromDay + '.', 'Beat its stars and more groups come to you. Fall behind and they go to ' + rv.short + '.',
      'Some days ' + rv.short + ' runs a sale. Fewer groups come that day.']],
    ['Tournaments', ['From day ' + T.fromDay + ', book one at the Clubhouse for tomorrow. It costs ' + pc0(T.cost) + ' of a usual day.', 'A full field, all foursomes. They pay about ' + pc0(T.entry) + ' of a usual day to enter. Food and tips come on top. Every review counts ' + (T.weight === 2 ? 'double' : T.weight + ' times') + '.',
      'The day card has the leaderboard.']],
    ['The big stage', ["A Country Club can add a Members' Lounge, caddies and Championship Tees. They cost a lot. They win members, carry bags and draw tournaments.", 'A ' + e.tiers[cfg.championship.tier].name + ' can host ' + cfg.championship.name + ', once the Tournament Grounds are built. Book it at the Clubhouse. It costs more every time.',
      'Reviews average ' + cfg.championship.great + ' stars that day and it goes in your records.',
      'A ' + e.tiers[e.signature.tier].name + ' can also rebuild a hole with all three steps as a signature hole, from ' + money(e.signature.cost) + '. It closes for ' + e.signature.days + ' days. Then golfers pay ' + e.signature.pays + ' times as much for it.']],
    ['A second club', ['Win Course of the Year as a ' + e.tiers.tour.name + ' and the Clubhouse sells land by the sea. ' + money(K.landCost) + '.',
      'It is a new club. It starts small, with its own cash.', 'Opening it earns a Legacy star. Green fees go up ' + pc0(K.legacyFee) + ' at every club you own.',
      'Hire a General Manager at the Clubhouse before you go. They send ' + pc0(K.gm.share[0]) + ' of a usual day, up to ' + pc0(K.gm.share[1]) + ' at level ' + K.gm.max + '.',
      'An empty desk costs some of it. Keep your staff.', 'With no manager the club earns ' + pc0(K.unmanaged.share) + ' and its rating slips.',
      'You, Your clubs: see both, and say where tomorrow starts.']],
    ['Make it yours', ['You, Name and colors: make the club yours.', 'After hours, the Clubhouse card opens Decorate. Up to ' + D.max + ' pieces. Reviews like a pretty course.',
      "After hours, a hole's card opens Design: bunkers, trees and water.",
      'Holes 4, 5 and 6 come in three layouts. Change one after hours.']],
    ['Seasons', ['A season is ' + cfg.seasons.length + ' days. Its score is your average star rating.', 'Reach ' + cfg.seasons.bar.muni.toFixed(1) + ' stars as a Muni and you are Course of the Year. Every chapter asks for more, and pays more.']],
    ['Your golfer', ['You, Your golfer: pick your skin, shirt, pants, hat, glasses and vest.', 'Some pieces are earned as your course grows. The rest are sold at the Pro Shop.']],
    ['Records', ['Records has your course record, best day, longest run and trophies.', 'Milestones are there too: the next few big goals for your course. Each pays cash the night you reach it.']]
  ];
}
function paintHow() {
  const box = $('how'); if (box.childNodes.length) return;
  for (const [title, lines] of guide()) {
    const d = document.createElement('details'), sm = document.createElement('summary'); sm.textContent = title; d.append(sm);
    for (const l of lines) { const p = document.createElement('p'); p.textContent = taps(l); d.append(p); }
    box.append(d);
  }
}
/* YOUR COURSE'S NAME AND COLORS, on You: its name and colours. Each change is a 'brand' command, so it is saved and replayed. */
const hex = n => '#' + n.toString(16).padStart(6, '0');
function paintBrand() {
  const B = cfg.brand, b = S.brand;
  $('bName').maxLength = B.nameMax; if (document.activeElement !== $('bName')) $('bName').value = b.name;
  for (const [id, key, pick] of [['bClub', 'club', v => v], ['bRoof', 'roof', v => v[0]], ['bWall', 'wall', v => v[0]]]) {
    const box = $(id); box.textContent = '';
    for (const k in B[key]) {
      const btn = document.createElement('button'); btn.type = 'button'; btn.style.background = hex(pick(B[key][k])); btn.setAttribute('aria-label', k);
      if (b[key] === k) btn.className = 'on';
      btn.addEventListener('click', () => setBrand(key, k)); box.append(btn);
    }
  }
}
function setBrand(key, val) { command(S, 'brand', key, val); step(S, ctx); if (R) R.rebuild(S, ctx); paintBrand(); }
/* SOUND AND MUSIC on You, each on or off, remembered on this device */
function paintSound() { if (!SND) return; const st = SND.state(); $('sndBtn').setAttribute('aria-pressed', String(!!st.sound)); $('musBtn').setAttribute('aria-pressed', String(!!st.music)); $('sndRow').hidden = false;
  for (const [id, on] of [['hSnd', st.sound], ['hMus', st.music]]) { $(id).hidden = false; $(id).setAttribute('aria-pressed', String(!!on)); } }
$('sndBtn').addEventListener('click', () => { if (SND) { SND.set('sound', !SND.state().sound); paintSound(); } });
$('musBtn').addEventListener('click', () => { if (SND) { SND.set('music', !SND.state().music); paintSound(); } });
/* RECORDS: the clubhouse plaque, and every trophy, earned or still to win */
function paintRecords() {
  const rec = (S && S.no ? endShift(S, ctx, course).course.records : recordsOf(course && course.records)), box = $('recs'), days = S ? S.no : 0;
  box.textContent = '';
  const rows = [['Course record', Object.keys(rec.low).sort((a, b) => b - a).map(k => rec.low[k] + ' on ' + k + ' holes').join(' · ') || '-'], ['Best day', rec.cash ? money(rec.cash) : '-'],
    ['Longest run', rec.best ? rec.best + (rec.best === 1 ? ' won day' : ' won days') : '-'], ['Rounds played', rec.rounds.toLocaleString('en-US')], ['Course of the Year', rec.seasons ? rec.coty + ' of ' + rec.seasons + (rec.seasons === 1 ? ' season' : ' seasons') : '-'], ['Aces', String(rec.aces)], ['Best stars', rec.stars ? rec.stars.toFixed(2) : '-']];
  const plaque = document.createElement('div'); plaque.className = 'plaque';
  for (const [k, v] of rows) { const r = document.createElement('p'), a = document.createElement('span'), b = document.createElement('b'); a.textContent = k; b.textContent = v; r.append(a, b); plaque.append(r); }
  box.append(plaque);
  const have = trophiesOf(rec, days, cfg), wall = document.createElement('div'), head = document.createElement('h3'); wall.className = 'wall'; head.textContent = 'Trophies · ' + have.length + ' of ' + cfg.trophies.length; box.append(head);
  for (const t of cfg.trophies) { const el = document.createElement('div'), nm = document.createElement('b'), how = document.createElement('small'); el.className = 'trophy' + (have.includes(t.id) ? ' got' : '');
    nm.textContent = t.name; how.textContent = TROPHY_HOW[t.rec](t.at); el.append(nm, how); wall.append(el); }
  box.append(wall);
}
const TROPHY_HOW = { wins: n => 'Win a day', best: n => n + ' won days in a row', rounds: n => n.toLocaleString('en-US') + ' rounds played', aces: n => n === 1 ? 'An ace' : n + ' aces',
  cash: n => money(n) + ' in a day', stars: n => n + ' stars', days: n => 'Day ' + n, tourneys: n => 'Host a tournament', champs: n => n === 1 ? 'Host The Championship' : 'Host The Championship ' + n + ' times' };
/* THE GREEN FEE: a slider for tomorrow's fee, on the day card and at the Pro Shop. Each move is a 'price' command, so
   it is saved and replayed. Tomorrow's tee sheet is booked at it: every number here is read from the sim. */
const feeOpen = () => !!S && S.no + 1 >= cfg.price.fromDay;
function feeBox(after) {
  const list = priceList(S, ctx, course), now = list.find(x => x.on) || list[cfg.price.std], was = S.entry > 0 ? S.entry * S.mods.fee : feeOf(S, ctx);
  const box = document.createElement('div'), h = document.createElement('b'), v = document.createElement('span'), sl = document.createElement('input'), p = document.createElement('p'), ends = document.createElement('div');
  box.className = 'fee'; h.textContent = "Tomorrow's green fee"; v.className = 'v'; v.textContent = money(now.fee) + ' · ' + now.name;
  sl.type = 'range'; const reach = v => sl.style.setProperty('--at', (v - list[0].step) / (list.length - 1)); reach(now.step); sl.min = String(list[0].step); sl.max = String(list[list.length - 1].step); sl.step = '1'; sl.value = String(now.step); sl.setAttribute('aria-label', "Tomorrow's green fee");
  ends.className = 'ends'; { const a = document.createElement('i'), b = document.createElement('i'); a.textContent = money(list[0].fee); b.textContent = money(list[list.length - 1].fee); ends.append(a, b); }
  /* the crowd a fee brings is only as good as the tee times there are for it (the sheet's own count) */
  const cap = now.cap, std = list[cfg.price.std], over = now.want - cap, gain = now.groups - std.groups, few = std.want > cap ? 1 - now.groups / std.groups : 1 - now.book;
  p.textContent = (now.book > 1 ? (over > 0 ? 'About ' + now.want + ' groups would want one of your ' + some(cap, 'tee time', 'tee times') + '. ' + (gain > 0 ? 'So only ' + gain + ' more can play.' : 'So no more can play.') : 'About ' + pc0(now.book - 1) + ' more groups.') + ' They tip less, but spend ' + pc0(now.spend - 1) + ' more on food, carts and the shop.' : now.book < 1 ? (few > 0.005 ? 'About ' + pc0(few) + ' fewer groups. ' : 'Your tee times still fill. ') + (now.more >= 1 ? 'Your prestige adds ' + money(Math.round(now.more)) + ' to the fee.' + (now.quiet < 0.9 ? ' A quieter course adds more.' : '') : now.quiet > 0 ? 'They review harder.' : 'Still too busy for your prestige to count. They review harder.') : 'The usual crowd.' + (over > 0 ? ' ' + some(over, 'group', 'groups') + ' would find no tee time.' : ''))
    + (S.tourney.next === S.no + 1 ? ' Tomorrow is a tournament. This starts the day after.' : '') + (S.entry > 0 ? ' Today each golfer paid ' + money(Math.round(was)) + ' to enter.' : S.price !== now.step ? ' Today it is ' + money(Math.round(was)) + '.' : '');
  sl.addEventListener('change', () => { if (ended) return; command(S, 'price', +sl.value); step(S, ctx); keepDay(); after(); });
  sl.addEventListener('input', () => { const x = list.find(q => q.step === +sl.value); reach(+sl.value); if (x) v.textContent = money(x.fee) + ' · ' + x.name; });
  box.append(h, v, sl, ends, p);
  return box;
}
/* YOUR CLUBS: both of them, what the one you are not at is doing, and the way between them. Travel is a command to
   the sim like any other: say it any time in the day, and tomorrow starts at the other club. */
const owns2 = () => !!(S && (S.hasAway || S.landNew));
function travelBtn(after) {
  const b = document.createElement('button'), other = S.land === 'links' ? 'home' : 'links'; b.type = 'button'; b.className = 'btn small' + (S.travel ? ' plain' : '');
  b.textContent = S.travel ? 'Stay here tomorrow' : 'Start tomorrow at ' + landName(other);
  b.addEventListener('click', () => { command(S, 'travel', S.travel ? 0 : 1); step(S, ctx); keepDay(); after(); });
  return b;
}
function paintClubs() {
  const box = $('clubs'), C = cfg.clubs; box.textContent = '';
  /* today's club as it stands now; the other as it was left */
  const list = clubsOf(Object.assign({}, course, { cash: S.cash, stars: S.stars, gm: S.gm }), cfg);
  if (S.landNew && list.length < 2) list.push({ land: 'links', here: false, fresh: true });
  for (const c of list) {
    const el = document.createElement('div'), h = document.createElement('b'), p = document.createElement('p'); el.className = 'club' + (c.here ? ' here' : '');
    h.textContent = (c.name || landName(c.land)) + (c.here ? ' · You are here' : '');
    p.textContent = c.fresh ? 'Yours tonight. It starts small.'
      : c.stars.toFixed(2) + ' stars · ' + money(c.cash) + ' · ' + c.holes + ' holes · ' + (c.days ? 'A usual day is ' + money(c.take) + '.' : 'Not open yet.');
    el.append(h, p);
    if (!c.fresh) { const m = document.createElement('p'); m.className = 'gm';
      m.textContent = c.gm ? 'General Manager level ' + c.gm + '. Sends ' + pc0(gmShare(cfg, c.gm) * c.fill) + ' of a usual day while you are away.' + (c.fill < 1 ? ' Fill the empty desks for more.' : '')
        : c.here ? 'No General Manager. Hire one at the Clubhouse before you go.' : c.days ? 'No General Manager. It earns ' + pc0(C.unmanaged.share * c.fill) + ' and its rating slips.' : 'Nobody there yet.';
      el.append(m); }
    box.append(el);
  }
  const leg = document.createElement('p'); leg.className = 'legacy'; const n = (course.legacy | 0) + (S.landNew ? 1 : 0);
  leg.textContent = 'Legacy stars: ' + n + '. Green fees up ' + pc0(n * C.legacyFee) + ' at every club.' + (S.landNew ? ' From tomorrow.' : ''); box.append(leg);
  box.append(travelBtn(paintClubs));
  if (S.travel) { const t = document.createElement('p'); t.textContent = 'You leave when the day ends.'; box.append(t); }
}
$('bSave').addEventListener('click', () => { setBrand('name', $('bName').value); answer($('bSave'), 'Saved'); });
/* YOUR GOLFER, on You: every slot's choices. What is theirs puts it on; what is earned says how; what is for sale
   is bought standing at the Pro Shop. Each change is a 'wear' command, so it is saved and replayed like the rest. */
const HOW = it => it.mile ? 'Milestone: ' + cfg.milestones.list.find(m => m.id === it.mile).name : it.trophy ? 'Trophy: ' + cfg.trophies.find(t => t.id === it.trophy).name
  : it.tier ? 'Go ' + cfg.economy.tiers[it.tier].name : it.coty ? 'Course of the Year ' + (it.coty === 1 ? 'once' : it.coty + ' times') : '';
function paintGear() {
  const box = $('gear'), W = cfg.wardrobe, w = S.wardrobe.wear, view = { wardrobe: S.wardrobe, miles: S.miles, records: S.records, shiftsFiled: S.no - 1, tier: S.tier };
  const atShop = placeAt(S, ctx) === 'shop', say = t => { const n = box.querySelector('.said'); n.textContent = t; n.hidden = false; };   // the answer to a tap, by the picture of you that stays in sight
  box.textContent = '';
  /* you, as you are dressed now: it stays in sight while you go down the lists */
  { const strip = document.createElement('div'), tall = innerHeight < 700 ? 76 : 112; strip.style.cssText = 'position:sticky;top:var(--hh,0px);z-index:1;display:flex;justify-content:center;gap:10px;padding:8px 0;background:#fff8e6';
    for (const full of [false, true]) { const url = R && R.selfie ? R.selfie(S, 128, full) : ''; if (!url) continue; const im = document.createElement('img'); im.src = url; im.alt = full ? '' : 'Your golfer';
      im.style.cssText = 'display:block;object-fit:cover;height:' + tall + 'px;width:' + Math.round(tall * (full ? 0.6 : 1)) + 'px;border-radius:20px;background:#cfe8c6'; strip.append(im); }
    strip.style.flexWrap = 'wrap'; const said = document.createElement('p'); said.className = 'note said'; said.hidden = true; said.setAttribute('role', 'status'); said.style.cssText = 'flex:1 0 100%;margin:0;text-align:center;font-weight:900;color:#a8321f'; strip.append(said); box.append(strip); }
  for (const slot in W.slots) {
    const h = document.createElement('p'), row = document.createElement('div'); h.className = 'bk'; h.textContent = W.slots[slot]; row.className = 'opts';
    for (const it of W.items.filter(i => i.slot === slot)) {
      const b = document.createElement('button'), has = hasItem(view, cfg, it), sw = document.createElement('i'), t = document.createElement('span');
      b.type = 'button'; b.className = (w[slot] === it.id ? 'on' : '') + (has ? '' : ' lock');
      if (it.color != null) { sw.style.background = '#' + it.color.toString(16).padStart(6, '0'); b.append(sw); }
      t.textContent = it.name; b.append(t);
      if (!has) { const sm = document.createElement('small'); sm.textContent = it.cost ? money(it.cost) : HOW(it); b.append(sm); }
      b.addEventListener('click', () => {
        if (!has && !it.cost) { say(HOW(it) + ' to wear this.'); return; }
        if (!has && !atShop) { say('Buy it at the Pro Shop.'); return; }
        if (!has && S.cash < it.cost) { say(money(it.cost - S.cash) + ' more to buy this.'); return; }
        command(S, 'wear', slot, it.id); step(S, ctx);
        if (!has) { analytics.track('outfit', {}); }
        paintGear();
      });
      row.append(b);
    }
    box.append(h, row);
  }
  const note = document.createElement('p'); note.className = 'note';
  note.textContent = atShop ? taps('You are at the Pro Shop. Tap anything with a price to buy it.') : 'Earn pieces as your course grows. The rest are sold at the Pro Shop.';
  box.append(note);
}
/* OLDER COURSES: what this device backed up before replacing it. Restoring one backs up the course it replaces. */
function paintBacks() {
  const box = $('backs'); box.textContent = '';
  store.backups().forEach((b, i) => {
    const p = document.createElement('p'), t = document.createElement('span'), go = document.createElement('button');
    t.textContent = (b.course.brand && b.course.brand.name ? b.course.brand.name + ' · ' : '') + 'Day ' + (b.course.shiftsFiled + 1) + ' · ' + money(b.course.cash) + ' · ' + new Date(b.at).toLocaleDateString();
    go.type = 'button'; go.className = 'btn small'; go.textContent = 'Restore';
    go.addEventListener('click', () => { if (store.restore(i)) { closePages(); begin(); tell('Restored. It is kept on this device.', 3000, 'good', ALWAYS); } });
    p.append(t, go); box.append(p);
  });
}
/* MILESTONES, on Records: the next few not yet reached, how far along each is, and what it pays */
function paintMiles() {
  const box = $('miles'); box.textContent = '';
  /* as the course stands now, today's reviews in, and not as it stood this morning: the number that pays tonight is this one */
  const M = cfg.milestones, had = course && Array.isArray(course.miles) ? course.miles : [], c = S && course ? hereAfter(endShift(S, ctx, course)) : course || {};
  const next = M.list.filter(m => !had.includes(m.id)).slice(0, M.show);
  for (const m of next) {
    const p = milestoneOf(m, c, cfg), el = document.createElement('div'), t = document.createElement('b'), pay = document.createElement('i'), bar = document.createElement('div'), fill = document.createElement('span'), how = document.createElement('small');
    el.className = 'mile'; pay.textContent = money(m.reward); t.append(m.name, pay);
    bar.className = 'bar'; fill.style.width = Math.round(Math.min(1, p.v / p.goal) * 100) + '%'; bar.append(fill);
    how.textContent = p.done ? 'Reached. It pays tonight.' : typeof m.at === 'number' ? (m.kind === 'stars' ? 'Now ' + p.v.toFixed(2) + '. End a day on ' + m.at.toFixed(1) + '.' : p.v + ' of ' + m.at) : 'Not yet';
    el.append(t, bar, how); box.append(el);
  }
  const note = document.createElement('p');
  note.textContent = next.length ? had.length + ' of ' + M.list.length + ' reached. Each pays the night you reach it.' : 'Every milestone reached. What a course.';
  box.append(note);
}
/* YOUR REGULARS, on Records: everyone you have met, what they care about, their mood and their visits */
function paintRegs() {
  const box = $('regs'); box.textContent = '';
  const RG = cfg.regulars, have = (S && S.regs) || (course && course.regs) || {};
  /* only people you have met: regulars first, then familiar faces. A stranger is nobody's business yet. */
  const met = RG.cast.filter(c => have[c.id] && have[c.id].n > 0), regs = met.filter(c => have[c.id].n >= RG.becomeAt);
  for (const c of regs.concat(met.filter(c => have[c.id].n < RG.becomeAt))) {
    const v = have[c.id], reg = v.n >= RG.becomeAt;
    const row = document.createElement('div'), name = document.createElement('b'), info = document.createElement('span'), mood = document.createElement('i');
    row.className = 'reg'; name.textContent = c.name;
    const next = RG.arcs.find(a => a > v.n), left = RG.becomeAt - v.n;
    info.textContent = (reg ? 'Regular · Likes ' + RG.likes[c.likes].name : 'Familiar face') + ' · ' + (v.n === 1 ? '1 visit' : v.n + ' visits')
      + (v.off && S && S.no < v.off ? ' · Sitting out' : !reg ? ' · A regular after ' + (left === 1 ? '1 more visit' : left + ' more visits') : next ? ' · Next story at visit ' + next : '');
    const k = Math.round(v.love / 20); mood.textContent = '♥'.repeat(k) + '♡'.repeat(5 - k); mood.setAttribute('aria-label', 'Mood ' + k + ' of 5');
    /* their face, as the course draws them */
    const url = R && R.portrait ? R.portrait(c.look | 0, false, 112, false, v.love < cfg.faces.sadBelow ? -1 : v.love >= cfg.faces.gladFrom ? 1 : 0) : '';
    if (url) { const im = document.createElement('img'); im.src = url; im.alt = ''; row.classList.add('pic'); row.append(im); }
    row.append(name, mood, info); box.append(row);
  }
  const p = document.createElement('p');
  p.textContent = met.length ? 'Keep them happy and they keep coming. After ' + RG.becomeAt + ' visits they are regulars.' : 'New faces turn up as you play. Give them a good round and they come back.';
  box.append(p);
}
$('signIn').addEventListener('click', () => { if (window.RTGAuthUI) window.RTGAuthUI.open(); });

/* ---- Build: everything you can build, and the way to its pad ---- */
const WHAT = { shed: 'You cut greens faster, on a faster mower.', pavilion: 'Every event pays ' + money(cfg.economy.upgrades.pavilion.pay) + ' more. One comes every ' + cfg.economy.late.every + ' days.' };
const GROUNDS = cfg.championship.name + ' needs all four.';
/* what one more of them does to the crowd at a tournament's gates: ' $4,800, up from $4,200' in tomorrow's dollars */
const gate$ = id => { const T = eve().S, at = pads => tourneyPay(Object.assign({}, T, { pads }), cfg, false, usualNext(S, cfg)).gate; return [money(at(T.pads)), money(at(Object.assign({}, T.pads, { [id]: { st: 'done' } })))]; };
const BUILD = { bev_cart: 'Drinks for groups stuck on the course. They calm down and they pay.',
  pavilion: 'Weddings and parties. A private event every ' + cfg.economy.late.every + ' days pays at the gates.',
  ropes: 'Ropes down the 18th and a gate for the fans. ' + GROUNDS, tv_tower: 'A big leaderboard and a camera tower. ' + GROUNDS,
  hospitality: 'A big tent and a field for more cars. ' + GROUNDS, grandstands: 'Seats by the 18th green. ' + GROUNDS };
/* the back nine's holes (and any hole without its own line above) */
for (const id in cfg.economy.pads) if (cfg.economy.pads[id].kind === 'hole') { const n = cfg.economy.pads[id].hole; if (!BUILD[id]) BUILD[id] = 'One more hole. More money a round.'; }
/* a new hole is bought in one of three layouts (MAP.layouts) */
const LAYOUT = { short: 'The lowest fee.', classic: 'A fair test. A little more a round.', signature: 'Water and sand. Golfers pay the most. Reviews love it.' };
/* a Short hole says it is quick only where it is: a par lower than the Classic one (the groups behind wait less) */
const layoutWhat = it => (it.layout === 'short' && it.par < map.layouts[it.hole].classic.par ? 'Groups clear it sooner, so fewer wait behind them. ' : '') + LAYOUT[it.layout];
/* A SHEET LEAVES THE WAY IT CAME: it slides down and its dim fades with it (index.html, .veil.out). Only the picture takes that time. The
   sheet is shut the moment hide() is called: `on` is gone, so the day runs, the keyboard is given back and what is behind has the next
   tap. The sheet on its way out takes none. `then` is what has to wait until nobody can see it. */
const OUT_MS = 220;
function gone(el) {
  if (!el.classList.contains('out')) return;
  clearTimeout(el.outT); el.classList.remove('out'); el.inert = !!layer && el !== layer; el.style.removeProperty('--dim'); el.style.removeProperty('--t'); const then = el.then; el.then = null; if (then) then();
}
function show(id) { const el = $(id); gone(el); el.classList.add('on'); }
function hide(id, then) {
  const el = $(id), card = el.querySelector('.card'); if (!el.classList.contains('on')) { if (then) then(); return; }
  const m = getComputedStyle(card).transform, M = m === 'none' ? null : new DOMMatrixReadOnly(m), y = M ? M.m42 : 0, seen = !el.classList.contains('peek') && !document.hidden;   // from where it is: a thumb may have it, or it is still coming up
  if (seen && y > 0) el.style.setProperty('--dim', getComputedStyle(el, '::before').opacity);
  el.classList.remove('on'); card.style.animation = card.style.transition = card.style.transform = '';
  card.style.setProperty('--y', Math.max(0, y) + 'px'); card.style.setProperty('--x', (M ? Math.max(0, M.m41) : 0) + 'px'); el.then = then; el.classList.add('out'); el.inert = true;
  if (seen) el.outT = setTimeout(() => gone(el), OUT_MS + 20); else gone(el);
}
function openSheet(id) { show(id); paused = true; input.release(); if (!stack.length) $('tabs').classList.add('now'); }   // a sheet over the day has no tab bar over it, not even one on its way out
function closeSheet(id) { if (id === 'place') lookAt = wanted = null; hide(id); paused = document.hidden || homeUp(); last = performance.now(); }
const WHO = { clerk: 'Checks groups in for you.', starter: 'Sends groups off tee 1 for you.', greenskeeper: 'Cuts the greens at dawn for you.', attendant: 'Hands out cart keys for you.',
  cook: 'Serves at the Snack Shack for you.', grill: 'Serves at the Halfway House for you.', range_hand: 'Keeps the range in balls for you.',
  driver: 'Takes drinks to waiting groups for you.', pro: 'Gives lessons at the range.', putter: 'Gives lessons on the putting green.', seller: 'Sells gear in the shop.' };
/* a clerk from before the shop was a job of its own does both (sim.js toJobs) */
/* a job's name where there is little room: Shop, Cart, Halfway, Clerk, Driver, Swing, Putting */
const jobShort = name => name.replace('Front Desk ', '').replace('Cart Driver', 'Driver').replace(/ (Clerk|Coach|Attendant)$/, '');
const whoDoes = role => (role === 'clerk' && S.staff.clerk && S.crew.clerk && S.crew.clerk.both ? 'Checks groups in, and sells in the shop too.' : WHO[role] || '');
const titleOf = (it, here) => (it.kind === 'gm' && !it.level ? 'Hire a General Manager' : it.kind === 'land' || it.kind === 'meet' || it.kind === 'champ' || it.kind === 'job' || it.kind === 'post' || it.kind === 'cand' || it.kind === 'pass' || it.kind === 'move' || it.kind === 'fire' || (it.kind === 'hire' && it.done) || it.kind === 'design' || it.kind === 'clear' || it.kind === 'decor' || it.kind === 'clothes' ? it.name : it.kind === 'sig' ? (here || !it.done ? 'Signature hole' : it.title) : it.kind === 'layout' ? 'Layout: ' + it.name + ' · ' + it.yards + ' yards' : it.layout ? (here ? '' : 'Hole ' + it.hole + ': ') + it.name + ' · ' + it.yards + ' yards' : it.kind === 'build' ? 'Build the ' + it.name : it.kind === 'hire' ? 'Hire a ' + it.name : it.kind === 'tier' || it.kind === 'tourney' ? it.name : it.costs ? it.name + (it.done ? '' : ' · ' + lookOf(cfg, it.id, it.level + 1)) : it.name + ' · Level ' + it.level);
/* WHAT THE NEXT LEVEL ADDS, by name (config economy.looks): the card says it before you pay for it */
const addsOf = it => { const n = it.kind === 'up' && !it.done && !it.costs ? lookOf(cfg, it.id, (it.level | 0) + 1) : ''; return n ? 'Adds: ' + n + '. ' : ''; };
/* THE CARTS, IN REAL NUMBERS (the owner, 2026-12-22: "book more tee times with more carts ... real ways that make real
   changes"). What the next purchase at the barn does to the course as it stands today, every number worked out by the
   sim (cartsAt): the carts, the round, the tee times. And who is asking for a time, so it is clear if more are any use. */
const some = (n, one, many) => n + ' ' + (n === 1 ? one : many);
function cartWhat(it) {
  const { S, ctx } = eve();
  const l = it.kind === 'build' ? 0 : it.level, a = cartsAt(S, ctx, l), b = cartsAt(S, ctx, l + 1), G = cfg.golfers;
  if (it.done) return some(a.fleet, 'cart', 'carts') + '. ' + some(a.cap, 'tee time', 'tee times') + ' a day. The whole fleet is yours.';
  const quick = Math.round(a.roundS) - Math.round(b.roundS), more = b.cap - a.cap, want = wantedOf(S);
  return (l ? some(b.fleet - a.fleet, 'more cart', 'more carts') + ', and all of them faster. ' : b.fleet + ' carts, ' + G.cartRiders + ' golfers to a cart. ')
    + (quick > 0 ? 'The average round drops about ' + some(quick, 'second', 'seconds') + '. ' : '')
    + (more > 0 ? (more === 1 ? '1 more tee time a day' : more + ' more tee times a day') + ', from tomorrow.' : 'Still ' + a.cap + ' tee times a day.')
    + (more > 0 && want <= a.cap && l ? ' You have times to spare. More groups come with stars and a bigger Parking Lot.' : '');
}
/* the barn as it stands: who can ride, what is out, and today's tee sheet */
function cartNote() {
  const out = S.cartsOut, booked = wantedOf(S) - S.full;
  return some(S.fx.fleet, 'cart', 'carts') + (out ? ', ' + out + ' out now' : '') + '. ' + some(S.sheet.cap, 'tee time', 'tee times') + ' today, ' + (S.full > 0 ? 'all booked. ' + some(S.full, 'group', 'groups') + ' found none.' : booked + ' booked.');
}
/* THE GREENS, IN REAL NUMBERS (the owner, 2026-12-22: a busy course or a grand one is the long game). Each place that keeps
   them up says its own job, then where the greens would settle with it at today's traffic, worked out by the sim (greensAt). */
const GREENS = { shed: 1, irrigation: 1, fleet: 1 };
const settles = (a, b) => (Math.round(b.mean) > Math.round(a.mean) ? "At today's traffic the greens would average " + Math.round(b.mean) + ', up from ' + Math.round(a.mean) + '.' : 'The greens average ' + Math.round(a.mean) + " at today's traffic. This adds little until it is busier.");
function greenWhat(it) {
  const E = cfg.economy, l = it.kind === 'build' ? 0 : it.level, a = greensAt(S, ctx, { [it.id]: l }), b = greensAt(S, ctx, { [it.id]: l + 1 }), gk = !!S.staff.greenskeeper, n1 = v => Math.round(v);
  if (it.id === 'shed') return it.done ? (gk ? 'Your greenskeeper cuts to ' + n1(a.fine) + ' of 100. As fine as it gets.' : 'The best mower there is.')
    : gk ? (n1(b.fine) !== n1(a.fine) ? 'Your greenskeeper cuts to ' + n1(b.fine) + ' of 100, up from ' + n1(a.fine) + '. ' : '') + settles(a, b) : WHAT.shed + ' A greenskeeper would cut finer too.';
  if (it.id === 'irrigation') { const off = v => pc0(E.late.soft + E.upgrades.irrigation.soft * (v - 1));
    return it.done ? 'Golfers and the night wear the greens ' + off(l) + ' less.' : (l ? 'Golfers and the night wear the greens ' + off(l + 1) + ' less, up from ' + off(l) + '. ' : 'Sprinklers on every hole. Golfers and the night wear the greens ' + off(1) + ' less. ') + (gk ? settles(a, b) : ''); }
  if (it.done) return 'Your crew mends up to ' + Math.round(a.mends) + ' points of wear a day.';
  return (l ? '' : 'A second mower. ' + (a.cut < a.of ? 'Your greenskeeper cuts ' + (b.cut < b.of ? b.cut + ' of ' + b.of : 'all ' + b.of) + ' greens each dawn, up from ' + a.cut + '. ' : 'Your greenskeeper has time for ' + E.late.greens + ' more greens each dawn. '))
    + 'By day the crew mends up to ' + Math.round(b.mends) + ' points of wear, up from ' + Math.round(a.mends) + '. ' + (gk ? settles(a, b) : 'It needs a greenskeeper to run it.');
}
/* a hole's own green, and all of them (the Mower Shed): what it is now, and what the day's golfers took */
function greenNote(ord) {
  const T = cfg.economy.turf, n = S.trod[ord], times = T.crowd / T.wear;
  return 'Green: ' + Math.round(S.greens[ord]) + ' of 100. ' + (n ? some(n, 'golfer', 'golfers') + ' wore it down ' + Math.round(S.wore[ord]) + ' today.' + (S.mended[ord] >= 1 ? ' Your crew mended ' + Math.round(S.mended[ord]) + '.' : '') : 'Nobody has played it yet today.')
    + (S.rough.includes(ord) ? ' It was not cut at dawn.' : '') + (n > T.rest ? ' After ' + T.rest + ' golfers a day, each one wears it ' + (times === 2 ? 'twice' : times + ' times') + ' as hard.' : '');
}
function greensNote() {
  const g = greensNow(S), a = greensAt(S, ctx);
  return 'Greens: ' + Math.round(g.mean) + ' of 100 on average. The worst is green ' + g.low + ', at ' + Math.round(S.greens[g.low]) + '.' + (S.staff.greenskeeper ? ' Your greenskeeper cuts ' + (a.cut < a.of ? a.cut + ' of ' + a.of : 'all ' + a.of) + ' each dawn.' : '');
}
/* EVERY OTHER UPGRADE, in the sim's own numbers: what it is now and what the next one makes it. */
/* AFTER HOURS A CARD IS ABOUT TOMORROW (2026-12-24): what you buy tonight pays from the morning, in tomorrow's chapter, at the fee you have set. So the
   card reads tomorrow itself, made the way the night will make it (sim.js tomorrowOf), and `iff` that day with one level bought first. By day it reads today. */
let eveFor = '', eveDay = null;
function eve() {
  if (S.phase !== 'after' || ended) return { S, ctx };
  const key = [S.seed, S.log.length, S.cash, S.pending.length, Object.values(S.pads).filter(p => p.st === 'done').length, Math.round(greensNow(S).mean)].join();
  if (key !== eveFor) { eveFor = key; eveDay = tomorrowOf(S, ctx, course); }
  return eveDay;
}
/* the same day with one thing bought first: its levels, a signature hole, a chapter. Kept until the evening changes */
let boughtFor = '', bought = {};
function withIt(o) {
  if (S.phase !== 'after' || ended) return whatIf(S, cfg, o);
  eve(); if (boughtFor !== eveFor) { boughtFor = eveFor; bought = {}; } const k = JSON.stringify(o);
  return bought[k] || (bought[k] = tomorrowOf(S, ctx, course, { buy: o }).S);
}
const iff = (id, l) => withIt({ levels: { [id]: l } }), round$ = T => feeOf(T || eve().S, eve().ctx), n2 = v => '$' + v.toFixed(2), pres = o => Math.round((o && !o.sig ? prestigeOf(withIt({ levels: o }), cfg) : prestigeOf(eve().S, cfg, o)) * 100);
const PRES = o => { const a = pres(), b = pres(o); return b > a ? ' Prestige ' + a + ' to ' + b + '.' : ''; };
const each = v => n2(Math.round(v * 20) / 20) + ' a golfer';
function upWhat(it) {
  const u = cfg.economy.upgrades[it.id], l = it.level, k = l + 1, id = it.id, T = eve().S, E = cfg.economy;
  if (u.hole) return holeWhat(it, u);
  if (id === 'go') return it.done ? 'Nobody on the course is quicker.' : 'New shoes too. You walk and drive ' + pc0(u.speed * l) + ' faster than when you started' + (l > 1 ? ', up from ' + pc0(u.speed * (l - 1)) : '') + '.';
  if (id === 'shop') { const at = n => Math.round(iff(id, n).fx.checkin * 10) / 10, sold = n => iff(id, n).fx.shop;
    if (!shopBy(S)) return it.done ? 'The shop sells nothing until you hire a Shop Attendant.' : 'Check in takes ' + at(k).toFixed(1) + ' seconds, not ' + at(l).toFixed(1) + '. The shop sells nothing until you hire a Shop Attendant.';
    return it.done ? 'Golfers spend about ' + each(sold(l)) + ' on gear.' : 'Check in takes ' + at(k).toFixed(1) + ' seconds, not ' + at(l).toFixed(1) + '. Golfers spend about ' + each(sold(k)) + ' on gear' + (l > 1 ? ', up from ' + n2(sold(l)) : '') + '.'; }
  if (id === 'clubhouse') return it.done ? 'Every fee is ' + pc0(u.fee * (l - 1)) + ' higher for it.' : 'The round goes from ' + n2(round$()) + ' to ' + n2(round$(iff(id, k))) + '. The best tips go up ' + pc0(iff(id, k).fx.tipMax - T.fx.tipMax) + ' of the fee.' + PRES({ clubhouse: k });
  if (id === 'gardens') { const at = o => Math.round(Math.min(1, lookNow(T, cfg, o)) * 100), a = at(), b = at({ gardens: k });
    return it.done ? 'Reviews give the look ' + a + ' of 100.' : (b > a ? 'Reviews would give the look ' + b + ' of 100, up from ' + a + '.' : 'Reviews already give the look 100 of 100.') + PRES({ gardens: k }); }
  if (id === 'parking') return it.done ? 'As many cars as you will ever need.' : pc0(moreWant(l)) + ' more groups want a tee time.' + (S.full > 0 ? ' Your sheet is full today: carts open more times.' : '');
  if (id === 'lounge') return it.done ? 'Room for ' + seatsOf(T, cfg) + ' members at ' + money(duesOf(T, cfg)) + ' a day each.' : u.seats + ' new members join at once. Room for ' + seatsOf(T, cfg, k) + ' in all. Everyone pays ' + money(duesOf(T, cfg, k)) + ' a day, up from ' + money(duesOf(T, cfg, l)) + '.' + PRES({ lounge: k });
  if (id === 'caddies') return it.done ? u.each * (l - 1) + ' caddies.' : u.each + ' more caddies, ' + u.each * l + ' in all. Each looks after a group: it plays as fast as one in carts, tips ' + (u.tip === 2 ? 'double' : u.tip + ' times') + ' and needs no cart.';
  if (id === 'first_tee') return it.done ? 'Tournament fees and gates are ' + pc0(u.field * (l - 1)) + ' higher.' : 'Tournament fees and gates go ' + pc0(u.field * l) + ' over the usual' + (l > 1 ? ', up from ' + pc0(u.field * (l - 1)) : '') + '.' + PRES({ first_tee: k });
  return WHAT[id] || '';
}
/* how many more groups a bigger lot brings: the next level over this one (sim.js startShift) */
const moreWant = l => { const b = cfg.economy.upgrades.parking.bookings; return (1 + b * l) / (1 + b * (l - 1)) - 1; };
/* a hole's three steps (config economy.holeSteps): what a round costs a golfer now and with it, and how the hole plays after */
function holeWhat(it, u) {
  const H = cfg.economy.holeSteps, l = it.level;
  if (it.done) return 'All three steps. Its green never drops under ' + H.floor + '.';
  const a = round$(), b = round$(iff(it.id, l + 1));
  return ['A longer hole. It takes ' + pc0(H.slow) + ' longer to play.', 'Real sand and deep rough, and both are in play. Good golfers rate it higher. A beginner takes ' + pc0(H.lost) + ' longer.', 'Whoever walks on it, the green never drops under ' + H.floor + '.'][l - 1]
    + (n2(a) !== n2(b) ? ' The round goes from ' + n2(a) + ' to ' + n2(b) + '.' : '') + PRES({ [it.id]: l + 1 });
}
/* A SIGNATURE HOLE (config economy.signature): the fee and the prestige with this hole one, by the sim's own working, and what the rebuild takes */
const sigIff = ord => withIt({ sig: ord });
const sigClosed = it => { const G = cfg.economy.signature; return 'Closed for ' + some(it.days, 'day', 'days') + '. Rounds cost ' + pc0(G.off) + ' less until it opens.'; };
function sigWhat(it) {
  if (it.done) return it.opens ? 'The crew is building ' + it.title + '.' : 'Golfers pay ' + cfg.economy.signature.pays + ' times as much for this hole.';
  if (it.why === 'tier') return 'A famous hole of your own. ' + it.need + '.';
  return (it.need ? it.need + '. ' : 'It becomes ' + it.title + '. ') + sigClosed(it);
}
/* A BUILDING OF FOOD OR PRACTICE: what a golfer spends there, and what it does for the day */
function stepWhat(it) {
  const S = eve().S, E = cfg.economy, F = E.food, A = E.practice, id = it.id, wait = it.need ? it.need + '. ' : '';
  if (F[id] !== undefined) return wait + { snack_shack: 'Hot food at the turn. About ' + each(eachSpends(S, cfg, id)) + '. Somebody has to serve them.', bar: 'A drink after the round. About ' + each(eachSpends(S, cfg, id)) + '.', halfway: 'A kitchen on the back nine. Groups stop and buy. About ' + each(eachSpends(S, cfg, id)) + '. Somebody has to serve them.' }[id] + ' A fed group rates the day higher.';
  if (A[id] !== undefined) { const done = stepsUp(S, cfg, 'practice'), cap = n => sheetPlan(cfg, cfg.shift.teeGapS * (1 - A.quick * n), S.starts, S.fx.fleet, S.fx.pace, false, S.fx.slack, S.fx.caddies).cap, n = cap(done + 1) - cap(done);
    return wait + { putting_green: 'A place to warm up. About ' + each(eachSpends(S, cfg, id)) + ' while it is kept mown.', driving_range: 'Range balls. About ' + each(eachSpends(S, cfg, id)) + '. Somebody has to fill the baskets.', short_game: 'Chips and bunker shots. About ' + each(eachSpends(S, cfg, id)) + ' more.' }[id]
      + ' Golfers who warm up play every hole ' + pc0(A.quick) + ' quicker' + (n > 0 ? ': ' + some(n, 'more tee time', 'more tee times') + ' a day.' : '.'); }
  if (cfg.championship.needs.includes(id)) { const [a, b] = gate$(id); return wait + BUILD[id] + ' A tournament\'s gates pay ' + b + ', up from ' + a + '.'; }
  return wait + (BUILD[id] || '');
}
/* what stands at a place built in steps, for its card */
function stepsNote(pl, card) {
  const S = eve().S;
  const up = pl.steps.filter(id => S.pads[id].st === 'done'), E = cfg.economy, list = up.map(id => E.pads[id].name).join(', ');
  if (card.rising) return 'The ' + E.pads[card.rising].name + ' is going up.';
  const sum = up.reduce((n, id) => n + (E.food[id] !== undefined || E.practice[id] !== undefined ? eachSpends(S, cfg, id) : 0), 0);
  return up.length ? list + '.' + (sum ? ' ' + (pl.steps.includes('halfway') && up.includes('halfway') ? 'Up to ' : 'About ') + each(sum) + '.' : '') : '';
}
const PRESNOTE = () => 'Prestige ' + pres() + '. Set a dear fee on a quiet course and golfers pay up to ' + pres() + '% of the usual fee on top.';
function decorWhat() { const look = Math.round(Math.min(1, lookNow(eve().S, cfg)) * 100); return 'Flowers, benches, a fountain. ' + (look < 100 ? 'Reviews give the look ' + look + ' of 100.' : 'Reviews already give the look 100 of 100. More adds prestige.'); }
const whatOf = it => (it.kind === 'sig' ? sigWhat(it) : (it.kind === 'up' || it.kind === 'build') && it.id === 'cart_barn' ? cartWhat(it) : (it.kind === 'up' || it.kind === 'build') && GREENS[it.id] ? addsOf(it) + greenWhat(it) : it.kind === 'land' ? landWhat(it) : it.kind === 'gm' ? gmWhat(it) : it.kind === 'meet' ? 'Flip through them and pick one. Or send them home.' : it.kind === 'job' ? 'A job you assign. Move a hire with a handicap of ' + hcpText(it.max) + ' or better here. Lessons pay every morning.' : it.kind === 'post' || it.kind === 'cand' || it.kind === 'pass' || it.kind === 'move' || it.kind === 'fire' || (it.kind === 'hire' && it.done) ? crewWhat(it) : it.kind === 'clothes' ? 'Hats, shirts, glasses and more. Some you earn. The rest are sold here.' : it.kind === 'train' ? trainWhat(it) : it.kind === 'clear' ? (it.blocks ? 'In the way of ' + theOf(cfg.economy.pads[it.blocks].name) + '. Gone at once.' : 'A tidier course. Reviews like it.') : it.kind === 'design' ? (it.busy ? shutTill() : S.phase === 'after' ? 'Bunkers, trees and water. Reviews like a good looking hole. It plays a little slower.' : 'Design it after hours, when the course is empty.') : it.kind === 'layout' ? (it.busy ? shutTill() : layoutWhat(it) + (S.designs[it.hole] ? ' Clears your design here.' : '') + (it.locked ? ' After hours only.' : '')) : it.layout ? layoutWhat(it) : it.kind === 'build' ? (it.step ? stepWhat(it) : BUILD[it.id]) : it.kind === 'hire' ? WHO[it.id] : it.kind === 'tier' ? tierWhat(it) : it.kind === 'tourney' ? tourneyWhat(it) : it.kind === 'champ' ? champWhat(it) : it.kind === 'decor' ? (S.phase === 'after' ? decorWhat() : 'Decorate after hours, when the course is empty.') : addsOf(it) + (it.kind === 'up' ? upWhat(it) : WHAT[it.id] || '')) || '';
/* A SECOND CLUB and the manager who runs the one you leave: every number from the config */
function landWhat(it) {
  const C = cfg.clubs;
  return it.done ? 'Yours. Travel there from You, Your clubs.' : 'A second club by the sea. It starts small, with its own cash. Opening it earns a Legacy star: green fees up ' + pc0(C.legacyFee) + ' at every club you own.';
}
function gmWhat(it) {
  /* in dollars, off this club's own usual day and the jobs that are filled (sim.js awayDay) */
  const U = cfg.clubs.unmanaged, fill = staffingOf({ tier: S.tier, staff: S.staff, unlocks: eveUnlocks() }, cfg), a$ = share => money(Math.round(usualNext(S, cfg) * share * fill)) + ' a day', desk = fill < 1 ? ' An empty desk costs some of it.' : '';
  return it.done ? 'Runs this club while you are away. Sends about ' + a$(it.share) + ', ' + pc0(it.share) + ' of a usual one.' + desk
    : it.level ? 'Sends about ' + a$(it.share) + ' while you are away. Next level: ' + a$(it.next) + ', ' + pc0(it.next) + ' of a usual one.' + desk
    : 'A General Manager runs this club while you are at the other. They send about ' + a$(it.next) + ', ' + pc0(it.next) + ' of a usual one. Without one it sends ' + a$(U.share) + ' and its rating slips.' + desk;
}
const eveUnlocks = () => { const o = {}; for (const id in S.pads) o[id] = S.pads[id].st === 'building' ? 'done' : S.pads[id].st; return o; };
/* THE CHAMPIONSHIP: what the day brings and what it asks */
const CHAMP_DAY = cfg.championship.name + ' is here. Every review counts ' + cfg.championship.weight + ' times.';
function champWhat(it) {
  const C = cfg.championship;
  if (it.done) return 'Booked. The tour arrives tomorrow.';
  if (it.shut) return 'Hole ' + it.shut + ' is closed. The tour wants every hole open.';
  const say = 'The tour comes to town. ' + paysSay(it.pays) + ' If reviews average ' + C.great + ' stars, the tour adds ' + money(it.pays.bonus) + '.';
  if (it.needs && it.needs.length) return say + ' Build first: ' + it.needs.map(id => cfg.economy.pads[id].name).join(', ') + '.';
  return it.wait > 0 ? say + ' Ready in ' + (it.wait === 1 ? '1 day.' : it.wait + ' days.') : say;
}
/* what a tournament brings, off the card's own item: the sim worked it out with the function that will pay it (tourneyPay) */
const paysSay = p => 'The field pays about ' + money(p.entry) + ' to enter.' + (p.gate ? ' The crowd pays ' + money(p.gate) + ' at the gates.' : '');
function tourneyWhat(it) {
  const T = cfg.tourney;
  if (it.done) return 'Booked. Every group a foursome tomorrow.';
  if (it.shut) return 'Hole ' + it.shut + ' is closed. Every hole has to be open.';
  const say = 'A full field, all foursomes. ' + paysSay(it.pays) + ' Food and tips come on top. Every review counts ' + (T.weight === 2 ? 'double' : T.weight + ' times') + '.';
  return it.locked ? say + ' Ready in ' + (it.wait === 1 ? '1 day.' : it.wait + ' days.') : say;
}
/* ONE PERSON A PAGE (the owner, 2026-12-03, from a hiring screen he loved: arrows either side of "3/12", a name, a
   portrait, the numbers down the side, the fee and one button). Candidates for a job, or everyone on the staff. Buying
   is still a command from the place's own pad, so a page's buttons work when you are standing at that job's place. */
let crewView = null;
const placeOfRole = role => placeOfJob(cfg, role);
const FACE = { skin: ['#f2c9a0', '#d9a273', '#a9714b', '#6b4430'], shirt: ['#ff6a13', '#2f6fd0', '#e5483b', '#2f9b45', '#8a5fd0', '#f2c230'], cap: ['#fff8e6', '#173d25', '#ffc21a', '#e5483b'] };
function faceOf(look) {
  const k = look | 0, skin = FACE.skin[k % 4], shirt = FACE.shirt[(k >> 2) % 6], cap = FACE.cap[(k >> 5) % 4];
  return '<svg viewBox="0 0 100 100" aria-hidden="true"><rect x="18" y="66" width="64" height="44" rx="22" fill="' + shirt + '" stroke="#173d25" stroke-width="3"/><circle cx="50" cy="46" r="23" fill="' + skin + '" stroke="#173d25" stroke-width="3"/>'
    + '<path d="M27 42a23 23 0 0 1 46 0z" fill="' + cap + '" stroke="#173d25" stroke-width="3"/><rect x="24" y="40" width="40" height="6" rx="3" fill="' + cap + '" stroke="#173d25" stroke-width="3" transform="translate(14 0)"/>'
    + '<circle cx="42" cy="52" r="2.6" fill="#173d25"/><circle cx="58" cy="52" r="2.6" fill="#173d25"/><path d="M43 60q7 5 14 0" fill="none" stroke="#173d25" stroke-width="3" stroke-linecap="round"/></svg>';
}
/* WHAT HIRING ANYBODY DOES FOR YOU, before what this one is like: the job is off your hands, and how long they take over it against you (or against
   whoever holds it now), from the sim's own pace for them (crewFx) or its greens (greensAt) */
const TASK = { clerk: 'Checks in a group', starter: 'Sends a group off', attendant: 'Hands out keys', cook: 'Serves a group', grill: 'Serves a group', range_hand: 'Refills the baskets', driver: 'Serves a waiting group' };
/* THE SHOP'S DAY IN DOLLARS, for a candidate, whoever has the job and a step of training: `each` a golfer, at the golfers booked today, and it says so. That is one count from dawn to night
   (the evening once read who had finished, so a card said $20 in the morning and Staff said $10 that night) */
const golfersToday = () => S.groups.reduce((n, g) => n + (g.slot >= 0 ? g.size : 0), 0), shopDay = (each, more) => 'About ' + money(Math.round(each * golfersToday())) + (more ? ' more' : '') + ' a day, at the ' + some(golfersToday(), 'golfer', 'golfers') + ' booked today.';
/* WHAT SOMEBODY DOES IN A JOB, in the sim's own numbers and before they are in it: for a move, a teacher and a candidate */
function jobSay(role, who, step) {
  /* a coach who has taught today is what the day was, the very pupils the result counts. Anybody else is what a day like it would bring */
  if (TEACH.includes(role) && who && who === S.crew[role] && step === S.staff[role] && S.taught[TEACH.indexOf(role)]) { const k = TEACH.indexOf(role), bad = S.taughtBad[k]; return some(S.taught[k], 'pupil', 'pupils') + ' today. ' + (bad ? bad + ' said it was no help.' : 'They all liked it.'); }
  if (TEACH.includes(role)) { const d = lessonDeal(S, cfg, role, who && who.hcp === who.hcp && who.hcp !== undefined ? who : null, step); return 'About ' + some(d.pupils, 'pupil', 'pupils') + ', ' + money(d.pay) + ' a day. ' + (d.lost ? d.lost + (d.lost === 1 ? ' says' : ' say') + ' it is no help.' : 'Nearly all of them like it.'); }
  if (role === 'seller') return shopDay(shopDeal(S, cfg, who, step));
  const T = eve().S, X = Object.assign({}, T, { staff: Object.assign({}, T.staff, { [role]: step }), crew: Object.assign({}, T.crew, { [role]: who }) });
  if (role === 'greenskeeper') { const a = greensAt(X, eve().ctx); return 'Cuts ' + (a.cut < a.of ? a.cut + ' of ' + a.of : 'all ' + a.of) + ' greens.'; }
  const x = crewFx(X, cfg, role), ring = role === 'clerk' ? S.fx.checkin : role === 'starter' ? S.fx.sendoff : cfg.shift.rings[cfg.economy.staff[role].station]; return TASK[role] + ' in ' + secs(x.delay + ring / x.pace) + '.';
}
/* a move, before it is made: what they do there, and what becomes of the job they leave */
function moveSay(m) {
  const who = S.crew[m.role] || null, a = who ? who.name.split(' ')[0] : 'They', other = S.staff[m.to] ? S.crew[m.to] : null, b = other ? other.name.split(' ')[0] : '';
  return a + ': ' + jobSay(m.to, who, S.staff[m.role]) + ' ' + (S.staff[m.to] ? (b || 'The other') + ': ' + jobSay(m.role, other, S.staff[m.to]) : cfg.economy.staff[m.role].station ? 'Somebody in training takes over here.' : 'Nobody is left here.');
}
function gainsOfHire(c, role) {
  const now = S.staff[role] ? S.crew[role] : null, out = [[(WHO[role] || '') + (S.staff[role] || !cfg.economy.staff[role].station ? '' : ' The job no longer needs you.'), '']];
  const as = (who, l) => Object.assign({}, S, { staff: Object.assign({}, S.staff, { [role]: l }), crew: Object.assign({}, S.crew, { [role]: who }) });
  if (role === 'greenskeeper') { const T = eve(), a = greensAt(Object.assign({}, T.S, { staff: Object.assign({}, T.S.staff, { [role]: 1 }), crew: Object.assign({}, T.S.crew, { [role]: c }) }), T.ctx);   /* (after hours, tomorrow's greens: eve) */ out.push(['Cuts at dawn', (a.cut < a.of ? a.cut + ' of ' + a.of : 'All ' + a.of) + ' greens'], ['Mends by day', 'One every ' + cfg.economy.training.mendS[0] + 's']); return out; }
  if (role === 'seller') { const day = (who, l) => money(Math.round(shopDeal(S, cfg, who, l) * golfersToday())) + ' a day'; out.push(['At the ' + some(golfersToday(), 'golfer', 'golfers') + ' booked today', 'About ' + day(c, 1)]); if (now) out.push([now.name.split(' ')[0] + ' now', 'About ' + day(now, S.staff[role])]); return out; }
  if (!TASK[role]) { const day = (who, l) => lessonDeal(S, cfg, role, who, l), d = day(c, 1); out.push(['About ' + some(d.pupils, 'pupil', 'pupils') + ' a day', money(d.pay) + ' a day'], ['No help to', d.lost ? 'About ' + d.lost + ' of them' : 'Hardly any']); if (now) out.push([now.name.split(' ')[0] + ' now', money(day(now, S.staff[role]).pay) + ' a day']); return out; }
  const ring = role === 'clerk' ? S.fx.checkin : role === 'starter' ? S.fx.sendoff : cfg.shift.rings[cfg.economy.staff[role].station], took = (who, l) => { const x = crewFx(as(who, l), cfg, role); return secs(x.delay + ring / x.pace); };
  out.push([TASK[role], took(c, 1) + '. ' + (S.staff[role] ? (now ? now.name.split(' ')[0] : 'Today') + ': ' + took(now, S.staff[role]) : 'You: ' + secs(ring))]); return out;
}
/* A strength or a flaw in one line. Two of them only move how far training can take somebody, and that is settled the day you meet them
   (topOf), so the line says what came of it, or nothing if it changed nothing. Never a chance: "more likely" stood beside "Can become Skilled". */
function traitSay(c, key, set) {
  const t = key && set[key]; if (!t) return '';
  if (!t.pot) return t.say.replace(/\.$/, '');
  const top = topOf(c, cfg) === STEPS.length; return t.pot > 0 ? (top ? 'Can become ' + stepA(STEPS.length) : '') : top ? '' : 'Stops at ' + stepName(topOf(c, cfg));
}
function statRow(box, label, v, max, fit, text) {
  const d = document.createElement('div'), dt = document.createElement('dt'), bar = document.createElement('span'), dd = document.createElement('dd');
  dt.textContent = label; bar.className = 'pips'; dd.textContent = text || String(v); if (fit) d.className = 'fit';
  for (let i = 0; i < max; i++) { const p = document.createElement('i'); if (i < v) p.className = 'on'; bar.append(p); }
  d.append(dt, bar, dd); box.append(d);
}
function crewBtn(label, sub, plain, fn, off) {
  const b = document.createElement('button'); b.type = 'button'; b.className = 'btn' + (plain ? ' plain small' : ''); b.textContent = label; b.disabled = !!off;
  if (sub) { const sm = document.createElement('small'); sm.textContent = sub; b.append(sm); }
  b.addEventListener('click', fn); return b;
}
/* a candidate you cannot pay yet says so, and by how much */
const hireBtn = (c, fn) => (S.cash < c.fee ? crewBtn('Not yet. ' + money(c.fee - S.cash) + ' short', c.name + ' asks ' + money(c.fee) + '. You have ' + money(S.cash) + '.', false, fn, true) : hireFor(crewBtn('Hire ' + c.name, '', false, fn), c.fee));
function hireFor(b, fee) { b.insertAdjacentHTML('beforeend', COIN); b.append(money(fee)); return b; }
/* WHAT AN AD LEADS TO: the least and the most anybody from it will ask. The sim makes tonight's list from tonight's seed (endShift), so
   these are the very people the morning brings, as asksOf already read them. (It was a guess over sixty other lists, less the
   dearest and the cheapest tenth: "$75-$140", and then somebody asked $30.) */
const SPANS = {};
/* a fee, or the two ends of one, and never "$110-$110" */
const spanSay = f => (f[0] === f[1] ? money(f[0]) : money(f[0]) + '-' + money(f[1]));
/* who the cash put by is for (sim.js owedOf) */
const heldFor = () => { const l = [...new Set(Object.keys(S.posts).concat(Object.keys(S.pools)))].filter(r => !S.staff[r]).map(r => cfg.economy.staff[r].name); return l.length > 1 ? l.slice(0, -1).join(', ') + ' and ' + l[l.length - 1] : l[0] || 'hire'; };
function feeSpan(role, method) {
  const k = S.seed + ':' + role + ':' + method; if (SPANS[k]) return SPANS[k];
  const a = candidates(cfg, S.seed, S.no, role, method).map(c => c.fee); return (SPANS[k] = [Math.min(...a), Math.max(...a)]);
}
function paintCrew() {
  if (!crewView) return;   // a click that lands as the staff page closes has nobody to draw
  const v = crewView, RC = cfg.recruit, ST = cfg.economy.staff, acts = $('crewActs'), rest = $('crewMore'); acts.textContent = rest.textContent = '';
  const here = placeAt(S, ctx), buy = staffBuy;
  let list, c, role, pid;
  $('crewCash').textContent = money(S.cash); $('closeCrew').style.display = v.mode === 'agent' ? 'none' : ''; $('crew').classList.toggle('held', v.mode === 'agent');   // this list closes by a choice: no cross and no grab bar
  if (v.mode === 'agent') {
    /* every list the agent brought, one person a page. No way out but a choice. */
    list = []; for (const r in S.pools) S.pools[r].c.forEach((who, k) => list.push({ role: r, k, who }));
    if (!list.length) { v.ok = true; closeCrew(); return; }
    v.i = Math.max(0, Math.min(list.length - 1, v.i)); const e = list[v.i]; c = e.who; role = e.role;
    $('crewHead').textContent = (v.i + 1) + ' of ' + list.length;
    $('crewName').textContent = c.name; $('crewJob').textContent = 'For ' + ST[role].name + (S.staff[role] ? ' · takes over the job' : '');
    acts.append(hireBtn(c, () => { buy('cand', role + ':' + e.k); v.hired++; v.i = 0; paintCrew(); }));
    acts.append(crewBtn(v.hired ? 'Done' : 'No thanks', v.hired ? 'Send the rest home' : 'Send them all home', true, () => { for (const r of Object.keys(S.pools)) buy('pass', r); v.ok = true; closeCrew(); }));
    acts.append(crewBtn('Decide later', 'They wait in Staff', true, () => { try { localStorage.setItem(LATER, JSON.stringify(putOff().filter(k => k.startsWith(S.seed + ':')).slice(-20).concat(Object.keys(S.pools).map(poolKey)))); } catch (x) { /* asked again tomorrow */ } v.ok = true; closeCrew(); }));
    $('crewSay').textContent = '"' + RC.hello[(c.look | 0) % RC.hello.length] + '"';
  } else if (v.mode === 'cands') {
    role = v.role; pid = placeOfRole(role); list = (S.pools[role] && S.pools[role].c) || [];
    if (!list.length) { closeCrew(); return; }
    v.i = Math.max(0, Math.min(list.length - 1, v.i)); c = list[v.i];
    $('crewHead').textContent = (v.i + 1) + ' of ' + list.length;
    $('crewName').textContent = c.name; $('crewJob').textContent = 'For ' + ST[role].name + (S.staff[role] ? ' · takes over the job' : '');
    acts.append(hireBtn(c, () => { buy('cand', role + ':' + v.i); closeCrew(); }));
    acts.append(crewBtn('Send them all home', '', true, () => { buy('pass', role); closeCrew(); }));
    $('crewSay').textContent = '"' + RC.hello[(c.look | 0) % RC.hello.length] + '"';
  } else {
    list = Object.keys(ST).filter(r => S.staff[r]);
    if (!list.length) { closeCrew(); return; }
    if (v.role) { v.i = Math.max(0, list.indexOf(v.role)); v.role = null; }
    v.i = Math.max(0, Math.min(list.length - 1, v.i | 0)); role = list[v.i]; pid = placeOfRole(role);
    const lv = S.staff[role] | 0; c = S.crew[role] || { name: ST[role].name, look: oldLook(role), hus: 3, foc: 3, cha: 3, gro: 3, hcp: TEACH.includes(role) ? cfg.pro.maxHcp : RC.golf.fresh[1], pot: 10, up: '', down: '' };
    $('crewHead').textContent = (v.i + 1) + ' of ' + list.length;
    $('crewName').textContent = c.name; $('crewJob').textContent = ST[role].name + ' · ' + stepName(isRaw(S, role) ? 0 : lv);
    const items = (staffRoster(S, ctx).find(j => j.role === role) || { items: [] }).items, tr = items.find(i => i.kind === 'train');
    if (tr) acts.append(crewBtn(tr.done ? 'Fully trained' : tr.raw ? 'Train ' + firstName(role) : 'Train to ' + tr.next, tr.done ? '' : money(tr.cost) + ' · ' + lessonOf(role, tr.level + 1), false, () => { buy('train', role); paintCrew(); }, tr.done || !tr.can));
    for (const m of items.filter(i => i.kind === 'move')) rest.append(crewBtn(m.name, moveSay(m), true, () => { buy('move', m.id); closeCrew(); }));   // back to Staff: the next button is never under the same finger
    const f = items.find(i => i.kind === 'fire'); if (f) { const b = crewBtn(f.name, '', true, () => sure(b, 'Sure? ' + f.name, (isRaw(S, role) ? '' : 'Their training goes too. ') + (ST[role].station ? 'Somebody in training takes over.' : 'No ' + ST[role].name + ' tomorrow.'), () => { buy('fire', role); closeCrew(); })); rest.append(b); }
    /* an ad for the job they hold: whoever is hired from it takes the job over */
    if (!S.pools[role]) for (const m of items.filter(i => i.kind === 'post' && !i.waiting)) rest.append(crewBtn('Advertise for a replacement: ' + m.name, money(m.cost) + ' · ' + m.n + ' candidates · then ' + spanSay(feeSpan(role, m.id.slice(role.length + 1))) + ' to hire', true, () => { buy('post', m.id); paintCrew(); }, !m.can));
    $('crewSay').textContent = TEACH.includes(role) || role === 'seller' ? jobSay(role, c, lv) : course.work && course.work[role] ? (course.work[role] === 1 ? '1 day on the job' : course.work[role] + ' days on the job') : '';
  }
  /* the portrait is the person as the course draws them (R.portrait); the drawn face only where that cannot be made */
  { const url = R && R.portrait ? R.portrait(c.look | 0, v.mode === 'staff' && role, 448, true) : '', box = $('crewFace'); box.textContent = '';
    if (url) { const im = document.createElement('img'); im.src = url; im.alt = ''; box.append(im); } else box.innerHTML = faceOf(c.look); }
  const st = $('crewStats'); st.textContent = '';
  /* FIVE SKILLS. The two this job leans on come first and are marked. Golf reads as a handicap: lower is better. */
  { const fit = skillsOf(cfg, role); for (const k of Object.keys(RC.skills).sort((a, b) => fit.includes(b) - fit.includes(a))) statRow(st, RC.skills[k].name, c[k], 5, fit.includes(k));
    statRow(st, 'Handicap', 0, 0, fit.includes('golf'), hcpText(c.hcp)); st.lastChild.classList.add('words'); statRow(st, 'Can become', 0, 0, false, stepName(topOf(c, cfg))); st.lastChild.classList.add('words'); }
  /* WHAT THEY BRING TO THIS JOB: every skill the job turns into something, good or bad, then what they are like, a row each */
  { const pk = $('crewPerks'), line = (cls, what, much) => { const li = document.createElement('li'), t = document.createElement('span'), b = document.createElement('b'); li.className = cls; t.textContent = what; b.textContent = much; li.append(t, b); pk.append(li); }; pk.textContent = '';
    if (v.mode !== 'staff') for (const [a, b] of gainsOfHire(c, role)) line('gain', a, b);
    const trait = (key, set) => { const say = traitSay(c, key, set); if (say) line('trait', set[key].name, say); };
    trait(c.up, RC.strengths);
    for (const p of perksOf(c, cfg, role).sort((a, b) => (b.v > 0 ? 1 : 0) - (a.v > 0 ? 1 : 0))) line(p.v > 0 ? 'up' : 'down', ...perkSay(p));
    /* and what the whole crew adds, on a hire's page */
    if (v.mode === 'staff') for (const p of teamOf(S, cfg)) { const [what, much] = perkSay(p); line(p.v > 0 ? 'up' : 'down', what + ' (whole crew)', much); }
    trait(c.down, RC.flaws);
    $('crewPerksH').hidden = !pk.children.length; }
  $('crewPrev').disabled = v.i <= 0; $('crewNext').disabled = v.i >= list.length - 1;
}
/* TRAINING, THREE STEPS BY NAME (config economy.training), and what each one changes about how that person does that job, in
   the sim's own numbers: seconds from crewFx, tee times from sheetPlan, the greens from greensAt. */
const STEPS = cfg.economy.training.steps, RAW = cfg.economy.training.raw, stepName = l => l === 0 ? RAW.name : STEPS[Math.max(1, Math.min(STEPS.length, l | 0)) - 1], stepA = l => (/^[AEIOU]/.test(stepName(l)) ? 'an ' : l > 1 ? '' : 'a ') + stepName(l);
function lessonOf(role, st) {
  const T = cfg.economy.training, R0 = cfg.shift.rings, more = pc0(T.sells[st - 1] / T.sells[st - 2] - 1);
  const ring = { clerk: S.fx.checkin, starter: S.fx.sendoff, attendant: R0.keys, cook: R0.snack, grill: R0.halfway, range_hand: R0.range, driver: R0.bev }[role];
  const took = l => { const x = crewFx({ staff: { [role]: l }, crew: S.crew }, cfg, role); return (Math.round((x.delay + ring / x.pace) * 10) / 10).toFixed(1); }, quick = what => what + ' in ' + took(st) + ' seconds, not ' + took(st - 1) + '. ';
  /* the shop: what the step is worth a day against what it costs, at the golfers there are now */
  if (role === 'seller') { return shopDay(shopDeal(S, cfg, trainedOf(cfg, S.crew[role]), st) - shopDeal(S, cfg, S.crew[role] || null, S.staff[role] | 0), true); }
  if (TEACH.includes(role)) return jobSay(role, trainedOf(cfg, S.crew[role]), st);
  if (st === 1) {   // a first training
    const who = trainedOf(cfg, S.crew[role]), x = crewFx({ staff: { [role]: 1 }, crew: { [role]: who } }, cfg, role), a = S.cx[role], n1 = v => Math.round(v);
    if (role === 'greenskeeper') { const T0 = eve(), b = greensAt(Object.assign({}, T0.S, { crew: Object.assign({}, T0.S.crew, { [role]: who }) }), T0.ctx), now = greensAt(T0.S, T0.ctx); return 'Cuts ' + (b.cut < b.of ? b.cut + ' of ' + b.of : 'all ' + b.of) + ' greens each dawn, not ' + now.cut + '.'; }
    return TASK[role] + ' in ' + n1(x.delay + ring / x.pace) + ' seconds, not ' + n1(a.delay + ring / a.pace) + '.'; }
  if (role === 'clerk') return st === 2 ? quick('Checks in a group') : 'Works the phone too. ' + pc0(T.phone) + ' more groups want a tee time.';
  if (role === 'starter') { if (st === 2) return quick('Sends a group off');
    const S = eve().S, cap = k => sheetPlan(cfg, S.fx.teeGap, S.starts, S.fx.fleet, S.fx.pace, false, k, S.fx.caddies).cap, n = cap(T.slack) - cap(cfg.shift.sheetSlack); return 'Keeps the slow groups moving. ' + (n > 0 ? 'Fits ' + some(n, 'more tee time', 'more tee times') + ' in the day.' : ''); }
  if (role === 'attendant') return (st === 2 ? quick('Hands out keys') : '') + 'Keeps ' + some(T.carts[st - 1] - T.carts[st - 2], 'more cart', 'more carts') + ' on the road.';
  if (role === 'cook' || role === 'grill') return (st === 2 ? quick('Serves a group') : '') + 'Golfers spend ' + more + ' more ' + (role === 'grill' ? 'at the Halfway House.' : 'on food.');
  if (role === 'range_hand') return 'Golfers spend ' + more + ' more at Practice.';
  if (role === 'driver') return st === 2 ? quick('Serves a waiting group') : 'Gets to a group after ' + T.bevMinS + ' seconds of waiting, not ' + cfg.economy.bevMinS + '. More drinks sold.';
  const a = greensAt(S, ctx, { greenskeeper: st - 1 }), b = greensAt(S, ctx, { greenskeeper: st });
  return (a.cut < a.of ? 'Cuts ' + (b.cut < b.of ? b.cut + ' of ' + b.of : 'all ' + b.of) + ' greens each dawn, not ' + a.cut + '. ' : '') + 'Mends one every ' + T.mendS[st - 1] + ' seconds, not ' + T.mendS[st - 2] + '. ' + settles(a, b);
}
/* the three steps drawn: where they are, and how far they can go */
function stepsRow(level, top) {
  const el = document.createElement('div'); el.className = 'steps';
  if (level === 0) { const b = document.createElement('i'); b.textContent = RAW.name; b.className = 'on'; el.append(b); el.style.gridTemplateColumns = 'repeat(4,1fr)'; }
  STEPS.forEach((t, i) => { const b = document.createElement('i'); b.textContent = t; b.className = i + 1 <= level ? 'on' : i + 1 > top ? 'off' : ''; el.append(b); });
  el.setAttribute('aria-label', stepName(level) + ' of ' + STEPS[top - 1]); return el;
}
/* how each thing a skill moves reads on a person's page: what it is, and how much better (`up`) or worse */
const pct = v => (Math.round(v * 1000) / 10) + '%', usd = v => '$' + v.toFixed(2), secs = v => (Math.round(v * 10) / 10) + 's', n1 = v => Math.round(v * 10) / 10;
const waits = at => (v, up) => ['Groups ' + (up ? 'wait ' : 'give up ') + at, secs(v) + (up ? ' longer' : ' sooner')], more = (what, f) => (v, up) => [what, f(v) + (up ? ' over' : ' under') + ' average'], how = (what, f, a, b) => (v, up) => [what, f(v) + ' ' + (up ? a : b)];
const PERK = { gear: more('Each golfer in the shop', usd), tip: more('Tips', pct), patCounter: waits('at the counter'), patTee: waits('on the tee'), patCourse: waits('on the course'),
  fee: more('Green fees', pct), snack: more('Each golfer at the snack shack', usd), bar: more('Each golfer at the bar', usd), halfway: more('Each golfer at the Halfway House', usd), rental: more('Each golfer for a cart', usd), range: more('Each golfer at the range', usd),
  practice: more('Each golfer to warm up', usd), cut: how('Greens are cut', n1, 'finer', 'rougher'), greens: how('Greens cut at dawn', n1, 'more', 'fewer'), wear: how('Greens wear', pct, 'slower', 'faster'),
  pace: how('Golfers play', pct, 'quicker', 'slower'), design: how('The course looks', pct, 'better', 'worse'), love: how('Happy regulars warm up', n1, 'more', 'less') };
const perkSay = p => PERK[p.stat](Math.abs(p.v), p.v > 0);
/* a hire from before recruiting has no face of their own on file: this is the one the course draws them with (render.js, the hires) */
const oldLook = role => 901 + Object.keys(cfg.economy.staff).indexOf(role);
function openCrew(v) { crewView = v; const list = v.mode === 'agent'; if ($('place').classList.contains('on')) closeSheet('place');   /* the agent's list is a sheet over the day. Anybody opened from Staff is a page of it */
  $('crew').classList.remove('still', 'push', 'pop', 'under'); $('crew').classList.toggle('page', !list); paintCrew(); if (!crewView) return; if (list) openSheet('crew'); else push('crew'); }
function closeCrew() { const v = crewView; if (!v || (v.mode === 'agent' && !v.ok)) return;   /* the agent's list closes by a choice only */
  crewView = null; if (v.mode !== 'agent') { if (front() === 'crew') backOne(); return; }
  if (agent) agent.leave = true; closeSheet('crew'); }
$('crewPrev').addEventListener('click', () => { if (crewView) { crewView.i--; paintCrew(); } });
$('crewNext').addEventListener('click', () => { if (crewView) { crewView.i++; paintCrew(); } });
$('nightStaff').addEventListener('click', openStaff);
/* THE STAFF SECTION (the owner, 2026-12-11: "You should not have to post ads for different parts of your course. It
   should be its own section. A fully built out staff section where you put out ads, hire people, assign their roles,
   and train them etc."). Every job on one screen: who is waiting to meet you, your team (train, or open the person to
   move them or let them go), the open jobs (pick an ad), and the jobs that come with a place not built yet. Every
   choice is the sim's own `buy`, made from wherever you stand. */
const JOB_I = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4" fill="currentColor"/><path d="M4 20c0-4.4 3.6-7 8-7s8 2.6 8 7z" fill="currentColor"/></svg>';
let staffAt = -1e9;
function staffBuy(kind, id) { if (kind !== 'pass' && clickAt - staffAt < 350) return; /* one tap that landed twice is one choice, however late the page hears the second (clickAt) */ command(S, 'buy', kind, id); if (R) R.snapshot(S); step(S, ctx); hud(true); staffAt = performance.now(); }
function openStaff() { if (!S || ended) return; openTab('staff'); analytics.track('staff_open', { no: S.no }); }
function paintStaff() {
  const box = $('staffList'), ST = cfg.economy.staff; box.textContent = ''; $('staffCash').textContent = money(S.cash);
  const ros = staffRoster(S, ctx).filter(j => !j.hidden), team = ros.filter(j => j.open && j.level > 0), free = ros.filter(j => j.open && !j.level), shut = ros.filter(j => !j.open), wait = ros.filter(j => j.open && S.pools[j.role]);
  const raws = team.filter(j => isRaw(S, j.role)).length; $('staffNote').textContent = raws ? raws + ' of ' + team.length + ' in training. Train them, or advertise for somebody better.' : 'Train people, move them, or advertise for somebody better.';
  const head = t => { const h = document.createElement('h3'); h.textContent = t; box.append(h); };
  const none = t => { const p = document.createElement('p'); p.className = 'none'; p.textContent = t; box.append(p); };
  const job = (look, role, small, title, text, cls) => {
    const el = document.createElement('div'), pic = document.createElement('div'), h = document.createElement('h4'), p = document.createElement('p'), acts = document.createElement('div'), sm = document.createElement('small');
    el.className = 'job' + (cls ? ' ' + cls : ''); pic.className = 'pic'; acts.className = 'acts';
    const url = look != null && R && R.portrait ? R.portrait(look | 0, role, 112) : '';
    if (url) { const im = document.createElement('img'); im.src = url; im.alt = ''; pic.append(im); } else pic.innerHTML = JOB_I;
    sm.textContent = small; h.append(sm, title); p.textContent = text; el.append(pic, h, p, acts); box.append(el);
    return acts;
  };
  const act = (acts, label, sub, can, fn, off) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'go' + (can ? ' can' : ''); b.textContent = label; b.disabled = !!off;
    if (sub) { const sm = document.createElement('small'); sm.textContent = sub; b.append(sm); } b.addEventListener('click', fn); acts.append(b); };
  /* candidates an ad brought */
  if (wait.length) { head('Waiting to meet you');
    for (const j of wait) { const n = S.pools[j.role].c.length, acts = job(S.pools[j.role].c[0].look, false, j.name, n === 1 ? '1 candidate' : n + ' candidates', 'The cheapest asks ' + money(S.pools[j.role].c.reduce((n, c) => Math.min(n, c.fee), Infinity)) + '. They wait here until you hire one or send them home.');
      act(acts, 'Meet them', '', true, () => openCrew({ mode: 'cands', role: j.role, i: 0, from: 'staff' })); if (j === wait[0]) acts.lastChild.classList.add('now'); } }
  /* the people you have */
  head('Your team');
  if (!team.length) none('Nobody yet. Post a job below.');
  for (const j of team) {
    const who = j.who, tr = j.items.find(i => i.kind === 'train'), acts = job(who ? who.look : oldLook(j.role), j.role, j.name, who ? who.name : j.name, TEACH.includes(j.role) || j.role === 'seller' ? jobSay(j.role, who, j.level) : whoDoes(j.role));
    if (tr) { const top = topOf(who, cfg), next = document.createElement('p'); next.className = 'next'; next.textContent = !tr.done ? 'Next, ' + tr.next + ': ' + lessonOf(j.role, tr.level + 1).trim() + (top < STEPS.length ? ' ' + firstName(j.role) + ' can reach ' + STEPS[top - 1] + ', no further.' : '') : top < STEPS.length ? 'This is as far as they go. An ad brings somebody who can go further.' : 'As good as they get.'; acts.before(stepsRow(tr.level, top), next); }
    if (tr) act(acts, tr.done ? 'Fully trained' : tr.raw ? 'Train ' + firstName(j.role) : 'Train to ' + tr.next, tr.done ? '' : money(tr.cost), tr.can, () => { staffBuy('train', j.role); paintStaff(); }, tr.done || !tr.can);
    act(acts, tr && (tr.raw || tr.done && topOf(who, cfg) < STEPS.length) ? 'Replace or move' : 'Move or let go', '', true, () => openCrew({ mode: 'staff', role: j.role, from: 'staff' }));
  }
  /* the jobs nobody holds */
  const open = free.filter(j => !S.pools[j.role]);
  if (open.length) head('Open jobs');
  for (const j of open) {
    const posts = j.items.filter(i => i.kind === 'post'), out = posts.find(i => i.waiting);
    const acts = job(null, false, j.name, out ? 'The ad is out' : 'Nobody yet', out ? 'A hiring agent brings the candidates in the morning.' : (WHO[j.role] || '') + (TEACH.includes(j.role) ? ' No coach, no lessons.' : j.role === 'seller' ? ' With nobody here it sells nothing. Somebody average: ' + small(shopDay(shopDeal(S, cfg, null, 1))) : '') + ' Pay for an ad, then a signing fee.');
    if (!out) for (const m of posts) { const f = feeSpan(j.role, m.id.slice(j.role.length + 1)), through = S.cash - m.cost - owedOf(S, ctx) >= asksOf(S, ctx, j.role, m.id.slice(j.role.length + 1));
      act(acts, m.name, money(m.cost) + ' · ' + m.n + ' candidates', m.can && through, () => { staffBuy('post', m.id); paintStaff(); }, !m.can);
      const sm = document.createElement('small'); sm.textContent = 'Then ' + spanSay(f) + ' to hire'; acts.lastChild.append(sm); }
    if (!out && posts.length) { const m = posts[0], short = m.cost + owedOf(S, ctx) + asksOf(S, ctx, j.role, m.id.slice(j.role.length + 1)) - S.cash;
      if (short > 0) { const p = document.createElement('p'); p.className = 'warn'; const held = owedOf(S, ctx); p.textContent = (held > 0 ? 'You have ' + money(S.cash) + ', and ' + money(held) + ' of it is kept for the ' + heldFor() + ' on the way. ' : m.can ? 'You have ' + money(S.cash) + '. ' : '') + 'This ad and a hire come to ' + money(short + S.cash - held) + '. ' + money(short) + ' more would do it.'; acts.before(p); }
      /* OR PUT SOMEBODY YOU HAVE INTO IT, best first: one tap, with what they would bring said before it */
      if (TEACH.includes(j.role)) { const can = team.filter(t => t.who && !TEACH.includes(t.role)).sort((a, b) => a.who.hcp - b.who.hcp).slice(0, 3); if (can.length) { const p = document.createElement('p'); p.className = 'next'; p.textContent = 'Or put somebody you have here. Somebody in training takes the job they leave.'; acts.append(p);
        for (const t of can) { const m = t.items.find(i => i.kind === 'move' && i.to === j.role); if (m) { act(acts, 'Use ' + t.who.name.split(' ')[0], jobSay(j.role, t.who, t.level), true, () => { staffBuy('move', m.id); paintStaff(); }); acts.lastChild.classList.add('wide'); } } } } }
  }
  /* the jobs that come with a place */
  if (shut.length) { head('Not open yet');
    for (const j of shut) { const pl = cfg.economy.places[j.pid], at = cfg.economy.staff[j.role].at || buildOf(pl), st = at && S.pads[at] ? S.pads[at].st : 'done', what = 'the ' + (j.need || j.place);
      job(null, false, j.name, 'No job yet', st === 'building' ? 'T' + what.slice(1) + ' is going up. You can hire for it once it is built.' : st !== 'done' ? 'Build ' + what + ' first.' : 'Comes when the course steps up.', 'shut'); } }
}
/* RECRUITING on a card: what an ad brings, who a candidate is, what a move or a goodbye does */
function whoWhat(c) {
  const R = cfg.recruit, up = c.up && R.strengths[c.up], down = c.down && R.flaws[c.down];
  return Object.keys(R.skills).map(k => R.skills[k].name + ' ' + c[k]).join(' · ') + ' · Handicap ' + hcpText(c.hcp) + ' · Can become ' + stepA(topOf(c, cfg)) + '.' + (up && traitSay(c, c.up, R.strengths) ? ' ' + up.name + ': ' + traitSay(c, c.up, R.strengths) + '.' : '') + (down && traitSay(c, c.down, R.flaws) ? ' ' + down.name + ': ' + traitSay(c, c.down, R.flaws) + '.' : '');
}
function crewWhat(it) {
  if (it.kind === 'post') return it.waiting ? 'The ad is out. They arrive in the morning.' : 'A hiring agent brings ' + it.n + ' candidates in the morning. You pay whoever you pick.' + (it.replaces ? ' A new hire takes over the job.' : '');
  if (it.kind === 'cand') return whoWhat(it.who) + (it.replaces ? ' Takes over the job.' : '');
  if (it.kind === 'pass') return 'Nobody is hired. Post the job again any time.';
  if (it.kind === 'move') return it.swap ? 'They trade jobs. Both keep their training.' : 'They keep their training. This job is empty again.';
  if (it.kind === 'fire') return 'The job is empty again. Their training goes with them.';
  return it.who ? whoWhat(it.who) : WHO[it.id] || '';
}
/* a hire's next step: bought with training, like everything else */
function trainWhat(it) {
  if (it.done) return 'As good as they get.';
  return 'Next, ' + it.next + ': ' + lessonOf(it.id, it.level + 1) + ' Training takes ' + (cfg.pro.trainHcp === 1 ? 'a stroke' : cfg.pro.trainHcp + ' strokes') + ' off their handicap.';
}
function tierWhat(it) {
  if (it.done) return 'The new prices start in the morning.';
  const open = opensAt(cfg, it.id).map(v => v.name), say = 'Opens ' + open.join(', ') + '.';
  return it.locked ? say + ' Needs ' + it.holes + ' holes and ' + it.stars.toFixed(1) + ' stars. You have ' + it.have + ' holes and ' + S.stars.toFixed(2) + ' stars.' : say;
}
/* each kind of thing to buy has its own picture on its tile */
const ICON = {
  up: '<path d="M12 4l7 8h-4.5v8h-5v-8H5z" fill="#fff"/>',
  build: '<path d="M14.5 3.5l6 6-2 2-1.5-1.5-8.5 8.5-3-3 8.5-8.5L12.5 5.5z" fill="#fff"/><path d="M4 20l3-3" stroke="#fff" stroke-width="2.5" stroke-linecap="round"/>',
  hire: '<circle cx="12" cy="8" r="4" fill="#fff"/><path d="M4 20c0-4.4 3.6-7 8-7s8 2.6 8 7z" fill="#fff"/>',
  tier: '<path d="M12 3l2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 16.8l-5.4 2.9 1.1-6.1-4.5-4.2 6.1-.8z" fill="#fff"/>',
  design: '<path d="M4 20l1.2-4.8L15.5 4.9l3.6 3.6L8.8 18.8z" fill="#fff"/>',

  decor: '<circle cx="12" cy="9" r="3" fill="#fff"/><circle cx="7.5" cy="11" r="2.6" fill="#fff"/><circle cx="16.5" cy="11" r="2.6" fill="#fff"/><path d="M11 13h2v8h-2z" fill="#fff"/>',
  sig: '<path d="M12 3l2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 16.8l-5.4 2.9 1.1-6.1-4.5-4.2 6.1-.8z" fill="#ffd76a"/>',
  layout: '<path d="M4 8h12l-3-3M20 16H8l3 3" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>',
  land: '<path d="M3 20c3-6 6-9 9-9s6 3 9 9z" fill="#fff"/><path d="M12 11V3l6 2.5-6 2.5" fill="#ffd76a" stroke="#ffd76a" stroke-width="1.2" stroke-linejoin="round"/>',
  gm: '<circle cx="12" cy="7.5" r="4" fill="#fff"/><path d="M4 21c0-4.6 3.6-7.5 8-7.5s8 2.9 8 7.5z" fill="#fff"/><path d="M12 14l-1.6 2 1.6 4 1.6-4z" fill="#173d25"/>',
  champ: '<path d="M7 4h10v4a5 5 0 0 1-10 0z" fill="#ffd76a"/><path d="M10 13h4l1 5H9z" fill="#ffd76a"/><rect x="7" y="18" width="10" height="3" rx="1" fill="#ffd76a"/>',
  tourney: '<path d="M7 4h10v4a5 5 0 0 1-10 0z" fill="#fff"/><path d="M7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4" fill="none" stroke="#fff" stroke-width="2"/><path d="M10 13h4l1 5H9z" fill="#fff"/><rect x="7" y="18" width="10" height="3" rx="1" fill="#fff"/>',
  post: '<path d="M11 12h2v9h-2z" fill="#fff"/><rect x="4" y="3" width="16" height="10" rx="1.6" fill="#fff"/><path d="M7.5 6.6h9M7.5 9.6h6" stroke="#173d25" stroke-width="1.7" stroke-linecap="round"/>',
  meet: '<circle cx="8" cy="8" r="3.4" fill="#fff"/><circle cx="17" cy="9" r="2.8" fill="#fff"/><path d="M1.5 20c0-4 2.9-6.4 6.5-6.4s6.5 2.4 6.5 6.4zM16 20c0-2-.6-3.8-1.7-5.2a5.4 5.4 0 0 1 8.2 5.2z" fill="#fff"/>',
  train: '<path d="M6 12.5l6-6 6 6M6 19l6-6 6 6" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>',
  job: '<path d="M6 5h12v16H6z" fill="#fff"/><path d="M9 3h6v4H9z" fill="#fff" stroke="#173d25" stroke-width="1.2"/><path d="M9 11h6M9 15h6" stroke="#173d25" stroke-width="1.8" stroke-linecap="round"/>',
  clothes: '<path d="M8 3l4 2 4-2 5.5 4-3 3.5-2-1.4V21h-9V9.1l-2 1.4-3-3.5z" fill="#fff"/>',
  clear: '<path d="M6 18l8.5-8.5M12.5 7.5l2-2 4 4-2 2z" fill="#fff" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M4 7l1.2-2.6L7.8 3 5.2 1.8" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round"/>'
};
function row(it, button, here) {
  const el = document.createElement('div'); el.className = 'item' + (it.done ? ' done' : '');
  const h = document.createElement('h3'), p = document.createElement('p'), ico = document.createElement('div'), k = ICON[it.kind] ? it.kind : 'up';
  ico.className = 'ico k-' + k; ico.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + ICON[k] + '</svg>';
  h.textContent = titleOf(it, here); p.textContent = whatOf(it);
  el.append(ico, h, button, p);
  if (it.kind === 'up' || (it.kind === 'gm' && it.level)) { const pips = document.createElement('div'); pips.className = 'pips'; const k = it.costs ? 1 : 0; for (let i = 1; i <= it.max - k; i++) { const d = document.createElement('i'); if (i <= it.level - k) d.className = 'on'; pips.append(d); } el.append(pips); }
  if (it.step) { const pips = document.createElement('div'); pips.className = 'pips'; for (let i = 1; i <= it.of; i++) { const d = document.createElement('i'); if (i < it.step) d.className = 'on'; pips.append(d); } el.append(pips); }
  return el;
}
/* BUILD, ORGANIZED (the owner, 2026-12-10: "organized and easy to understand very quickly", "easy to find
   and locate"). It was one list, over seven phone screens long by day 35. Now: three tabs with a count of what you can
   afford in each, a short row a thing with the one to buy first, a thing offered at several places is one line that opens,
   and what is finished folds away at the bottom. Nothing here buys: a price shows the way to its pad. */
const BOOK_TABS = [['course', 'Holes'], ['build', 'Buildings'], ['you', 'Story']];   // (never a name on the tab bar) the staff has a section of its own (paintStaff)
const STAFF_KIND = { post: 1, cand: 1, hire: 1, train: 1, job: 1, pass: 1, move: 1, fire: 1 }, MINE = { go: 1 };
const CLUB = { land: 1, gm: 1, tier: 1, tourney: 1, champ: 1 };   // the club itself: its chapter, its manager, its big days, the second one, and how you get about
const tabOf = it => (MINE[it.id] || CLUB[it.kind] ? 'you' : /^hole_|^ob:/.test(it.pid || '') || it.kind === 'clear' || it.kind === 'sig' ? 'course' : 'build');
let bookTab = null;
/* FIND SHOWS THE WAY: the camera swings to the pad for a moment, so you see where it is, and comes back to you.
   The renderer draws the trail while the pin is up (render.js). A pad already on the screen needs no swing. */
let wayTimer = 0;
function showWay(to) {
  if (!S || Math.hypot(S.player.x - to.x, S.player.y - to.y) < 11) return;
  const look = { x: to.x, y: to.y, zoom: 11 }; lookAt = look;
  clearTimeout(wayTimer); wayTimer = setTimeout(() => { if (lookAt === look) lookAt = null; }, 1500);
}
/* what was tapped in Build is what its card opens on (paintPlace), whatever else the place sells: a tournament once came up for a $60 pair of shoes. Stood on its pad
   already there is nowhere to go, so the card opens: the price did nothing at all */
let wanted = null;
function findIt(it) {
  wanted = { pid: it.pid, kind: it.kind, id: it.id }; if (it.kind === 'build' && it.layout) { pickFor = it.pid; pickAt = it.layout; }
  if (placeAt(S, ctx) === it.pid && !homeUp()) { closePages(); pin = null; trip = ''; standing = asked = it.pid; cardFor = null; standT = 0; analytics.track('book_find', { id: it.pid }); return; }
  pin = { id: it.pid, name: it.place || '', x: it.x, y: it.y }; const home = homeUp(), to = pin; closePages(); if (home) { leaveHome(); setTimeout(() => showWay(to), 520); } else showWay(to); analytics.track('book_find', { id: it.pid });
}
function findBtn(it) {
  const go = document.createElement('button'); go.type = 'button'; go.className = 'go pay' + (it.can ? ' can' : ''); go.textContent = money(it.cost); go.setAttribute('aria-label', 'Find it: ' + money(it.cost));
  return go;
}
/* ONE SHORT LINE A ROW: the one number of this purchase that says the most, worked out by the sim as its card does (upWhat, gainsOf). What
   shuts it comes first. Where the number would not move, the next one is said. A thing with no number says its first sentence. */
const first = t => (/^.*?[.!](?= |$)/.exec(t) || [t])[0].replace(/\.$/, '');
function briefOf(it) {
  const { S, ctx } = eve(), E = cfg.economy, id = it.id, u = E.upgrades[id], l = it.kind === 'build' ? 0 : it.level | 0, k = l + 1, gk = !!S.staff.greenskeeper, up1 = (t, a, b) => (String(a) !== String(b) ? t(a, b) : '');
  if (it.kind === 'tier' && it.locked) return 'Needs ' + it.holes + ' holes and ' + it.stars.toFixed(1) + ' stars';
  if (it.kind === 'champ' && it.needs && it.needs.length) return 'Build first: ' + it.needs.map(n => E.pads[n].name).join(', ');
  if ((it.kind === 'champ' || it.kind === 'tourney') && it.wait > 0 && !it.shut) return 'Ready in ' + some(it.wait, 'day', 'days');
  if (it.pays && !it.shut) return 'Entries and gates pay about ' + money(it.pays.entry + it.pays.gate);
  if (it.need) return first(it.need);
  if (it.kind === 'sig') return 'Golfers pay ' + E.signature.pays + ' times as much here';
  if (it.kind === 'gm') return 'Sends ' + pc0(it.next) + ' of a usual day';
  if (it.kind === 'land') return 'A second club by the sea';
  if (it.kind === 'clear') return it.blocks ? first(whatOf(it)) : 'Reviews like it';
  let say = '';
  if (id === 'cart_barn') { const a = cartsAt(S, ctx, l), b = cartsAt(S, ctx, k), q = Math.round(a.roundS) - Math.round(b.roundS); say = q > 0 ? 'Rounds go ' + some(q, 'second', 'seconds') + ' faster' : b.cap > a.cap ? some(b.cap - a.cap, 'more tee time', 'more tee times') + ' a day' : some(b.fleet - a.fleet, 'more cart', 'more carts'); }
  else if (id === 'shed') { const a = greensAt(S, ctx, { shed: l }), b = greensAt(S, ctx, { shed: k }); say = (gk && up1((x, y) => 'Greens cut to ' + y + ' of 100', Math.round(a.fine), Math.round(b.fine))) || up1((x, y) => 'You cut a green in ' + y + 's, not ' + x + 's', S.fx.mow.toFixed(1), Math.max(0.1, S.fx.mow - u.mow).toFixed(1)); }
  else if (id === 'irrigation') say = 'Greens wear ' + pc0(E.late.soft + (l ? u.soft * (k - 1) : 0)) + ' less';
  else if (id === 'fleet') say = up1((x, y) => 'Mends ' + y + ' points of wear', Math.round(greensAt(S, ctx, { fleet: l }).mends), Math.round(greensAt(S, ctx, { fleet: k }).mends));
  else if (it.kind === 'build') { const each$ = (E.food[id] !== undefined || E.practice[id] !== undefined) && eachSpends(S, cfg, id); say = each$ ? 'About ' + each(each$) : cfg.championship.needs.includes(id) ? 'Tournament gates pay ' + gate$(id)[1] + ', not ' + gate$(id)[0] : ''; }
  else if (it.kind !== 'up') say = '';
  else if (u.hole || id === 'clubhouse') { const c = v => Math.round(v * 100), d = c(feeOf(iff(id, k), ctx)) - c(feeOf(S, ctx)); say = d > 0 ? 'Golfers pay ' + n2(d / 100) + ' more' : ''; }
  else if (id === 'go') say = pc0(u.speed * l) + ' faster than on day 1';
  else if (id === 'shop') { const at = n => iff(id, n).fx.checkin.toFixed(2); say = !shopBy(S) ? 'Sells nothing. It needs a ' + E.staff.seller.name : up1((x, y) => 'Check in: ' + y + 's, not ' + x + 's', at(l), at(k)); }
  else if (id === 'gardens') { const at = o => Math.round(Math.min(1, lookNow(S, cfg, o)) * 100); say = up1((x, y) => 'The look goes ' + x + ' to ' + y, at(), at({ gardens: k })) || up1((x, y) => 'Prestige ' + x + ' to ' + y, pres(), pres({ gardens: k })); }
  else if (id === 'parking') say = pc0(moreWant(l)) + ' more groups want in';
  else if (id === 'lounge') say = u.seats + ' new members at once';
  else if (id === 'caddies') say = u.each + ' more caddies';
  else if (id === 'first_tee') say = 'Tournaments pay +' + pc0(u.field * l) + (l > 1 ? ', not +' + pc0(u.field * (l - 1)) : '');
  else if (id === 'pavilion') say = 'Every event pays ' + money(u.pay) + ' more';
  return say || first(whatOf(it).replace(addsOf(it), ''));
}
/* a row of Build: its picture, its name, that line, and its price. Finished ones keep their level's word */
const bookName = it => (it.kind === 'up' && (!it.costs || it.id === 'go') ? it.name : it.done ? titleOf(it) : it.kind === 'build' && !it.layout ? it.name : titleOf(it, !it.layout));
function bookRow(it, button, line) {
  const el = document.createElement('div'), h = document.createElement('h3'), p = document.createElement('p'), ico = document.createElement('div'), k = ICON[it.kind] ? it.kind : 'up';
  el.className = 'item' + (it.done ? ' done' : ''); ico.className = 'ico k-' + k; ico.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + ICON[k] + '</svg>';
  h.textContent = bookName(it); p.textContent = line; el.append(ico, h, button, p); return el;
}
/* THERE IS MORE TO COME: the next building this course does not show yet, and what brings it (config places `reveal`, sim.js shown). One line, never a list and never an outline on the ground */
function nextPlace() {
  const E = cfg.economy; for (const pid in E.places) { const pl = E.places[pid], r = pl.reveal, id = buildOf(pl); if (!id || shown(S, cfg, pid)) continue;
    let n = 0; for (const k in S.levels) n += Math.max(0, (S.levels[k] | 0) - 1);
    return 'Next: ' + E.pads[id].name + '. ' + (r.built && S.pads[r.built].st !== 'done' ? 'It comes after ' + theOf(E.pads[r.built].name) + '.' : r.tier && tierRank(cfg, S.tier) < tierRank(cfg, r.tier) ? 'It comes when you go ' + E.tiers[r.tier].name + '.' : r.day && S.no < r.day ? 'It comes on day ' + r.day + '.' : r.ups > n ? 'It comes after ' + some(r.ups - n, 'more upgrade', 'more upgrades') + '.' : ''); }
  return '';
}
function paintBook() {
  const box = $('bookList'), tabs = $('bookTabs'); box.textContent = ''; tabs.textContent = '';
  $('bookCash').textContent = money(S.cash);
  /* one line for a thing offered at several places: the same words at the same price */
  const all = shopList(S, ctx).filter(it => !STAFF_KIND[it.kind]), lines = [], seen = {};
  const nb = nextBest(), top1 = it => !!nb.buy && !nb.staff && it.pid === nb.buy.pid && it.kind === nb.buy.kind && it.id === nb.buy.id;
  for (const it of all) {
    const k = it.done || top1(it) ? '' : it.kind + '|' + titleOf(it, true) + '|' + it.cost, g = k && seen[k];
    if (g) { g.items.push(it); if (it.can) g.can = true; }
    else { const line = { tab: tabOf(it), it, items: [it], can: !!it.can, done: !!it.done }; if (k) seen[k] = line; lines.push(line); }
  }
  /* THE ONE TO BUY has a list of its own at the top of its tab, and it is the only orange price here. It is picked in the order the evening's prices are (night):
     tonight's one answer (nextBest). When that is somebody to train or hire, a fee or a save, the top line says so and goes there */
  const can = lines.filter(l => l.can && !l.done).sort((a, b) => worth(a.it, b.it)), next = lines.find(l => !l.done), best = lines.find(l => top1(l.it)) || null;
  $('bookSay').textContent = taps(can.length ? 'Tap a price and we show you the way.' : 'Nothing in reach yet. Tap a price to find it.');
  if (!bookTab) bookTab = (best || can[0] || next || { tab: 'course' }).tab;
  for (const [id, name] of BOOK_TABS) {
    const b = document.createElement('button'), n = lines.filter(l => l.tab === id && l.can && !l.done).length;
    b.type = 'button'; b.className = 'tab' + (id === bookTab ? ' on' : ''); b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', id === bookTab ? 'true' : 'false'); b.dataset.tab = id; b.textContent = name;
    if (n) { const dot = document.createElement('i'); dot.textContent = n; b.append(dot); }
    b.addEventListener('click', () => { bookTab = id; paintBook(); $('book').querySelector('.card').scrollTop = 0; });
    tabs.append(b);
  }
  const mine = lines.filter(l => l.tab === bookTab), open = mine.filter(l => !l.done && l !== best), done = mine.filter(l => l.done);
  if (!mine.includes(best) && nb.text) { const b = document.createElement('button'), h = document.createElement('small'); b.type = 'button'; b.id = 'bookBest'; h.textContent = 'Best for you now'; b.append(h, nb.text + (nb.staff ? ' Open Staff.' : ''));
    if (nb.staff) b.addEventListener('click', openStaff); else if (best) b.addEventListener('click', () => { bookTab = best.tab; paintBook(); $('book').querySelector('.card').scrollTop = 0; }); else if (nb.fee) b.addEventListener('click', () => { const at = ctx.map.places.shop; findIt({ pid: 'shop', kind: 'fee', id: '', place: cfg.economy.places.shop.name, x: at.x, y: at.y }); }); else b.disabled = true;
    box.append(b); }
  if (!open.length && !mine.includes(best)) { const none = document.createElement('p'); none.className = 'none'; none.textContent = done.length ? 'All done here.' : 'Nothing here yet.'; box.append(none); }
  const list = name => { if (name) { const h = document.createElement('h3'); h.textContent = name; box.append(h); } const g = document.createElement('div'); g.className = 'grp'; box.append(g); return g; }, top = mine.includes(best);
  let grp = null;
  for (const l of (top ? [best] : []).concat(open)) {
    if (l === best) grp = list('Best for you now'); else if (!grp || (top && l === open[0])) grp = list(top ? 'More to build' : '');
    const go = findBtn(l.it); if (l.can) go.classList.add('can'); if (l === best) go.classList.add('now');
    if (l.items.length === 1) { go.addEventListener('click', () => findIt(l.it)); grp.append(bookRow(l.it, go, briefOf(l.it))); continue; }
    /* several places: one line, and the places under it when asked */
    const el = bookRow(l.it, go, l.items.length + ' places. ' + briefOf(l.it)), sub = document.createElement('div'); el.classList.add('many');
    sub.className = 'sub'; sub.hidden = true; go.setAttribute('aria-label', 'Show ' + l.items.length + ' places: ' + money(l.it.cost)); go.setAttribute('aria-expanded', 'false');
    for (const it of l.items) { const r = document.createElement('div'), n = document.createElement('b'), f = findBtn(it); n.textContent = it.place || ''; f.addEventListener('click', () => findIt(it)); r.append(n, f); sub.append(r); }
    go.addEventListener('click', () => { sub.hidden = !sub.hidden; go.setAttribute('aria-expanded', String(!sub.hidden)); });
    grp.append(el, sub);
  }
  { const t = nextPlace(); if (t) { const p = document.createElement('p'); p.className = 'soon'; p.textContent = t; box.append(p); } }
  if (done.length) {
    const fold = document.createElement('button'), list = document.createElement('div'); fold.type = 'button'; fold.className = 'more fold'; fold.textContent = 'Done · ' + done.length; fold.setAttribute('aria-expanded', 'false'); list.className = 'grp'; list.hidden = true;
    for (const l of done) { const it = l.it, go = document.createElement('button'); go.type = 'button'; go.className = 'go'; go.disabled = true;
      go.textContent = it.kind === 'hire' ? 'Hired' : it.kind === 'post' ? 'Posted' : it.kind === 'land' ? 'Yours' : it.kind === 'tier' || it.kind === 'tourney' || it.kind === 'champ' ? 'Soon' : 'Max';
      list.append(bookRow(it, go, it.id === 'shop' && it.kind === 'up' && !shopBy(S) ? briefOf(it) : '')); }
    fold.addEventListener('click', () => { list.hidden = !list.hidden; fold.setAttribute('aria-expanded', String(!list.hidden)); });
    box.append(fold, list);
  }
}
/* A PLACE'S CARD. Stand on a place's pad and its card opens: build it, level what it holds, hire
   who runs it. Every button is a command to the sim, like any other input. */
let cardFor = null, standing = null, standT = 0;
/* A PURCHASE YOU CAN SEE: the card slides down out of the way, the camera goes to what was just added, it rises out
   of the ground, and the card comes back for the next one. The game stays paused the whole time. */
let peeking = false, peekTimer = 0;
let onLand = null;   // what waits for the new piece to land (the renderer says when: a slow phone lands it late, and the card must not come back first)
function peekAt(spot, close, built) {
  const el = $('place'); el.classList.add('peek'); peeking = true; const near = Math.max(8.5, Math.min(12.5, (spot.r || 0) * 1.15)); lookAt = { x: spot.x, y: spot.y, zoom: near };
  clearTimeout(peekTimer); clearTimeout(backTimer);
  const back = () => { if (close) closeSheet('place'); el.classList.remove('peek'); peeking = false; lookAt = null; onLand = null; if (!close && cardFor) liftCam(cardFor); };
  if (!built) { peekTimer = setTimeout(back, 1800); return; }
  /* the camera pulls back as the new piece lands, so you see it in its place. Nothing is said: you are watching it */
  const landed = () => { clearTimeout(backTimer); if (peeking && lookAt) lookAt = { x: spot.x, y: spot.y, zoom: near + 2.5 }; clearTimeout(peekTimer); peekTimer = setTimeout(back, 1250); };
  onLand = landed; backTimer = setTimeout(() => { onLand = null; landed(); }, built * 1000 + 2500);   // and never longer than this, whatever happens
}
/* PAYING YOU CAN WATCH (the owner, 2026-12-09): the purchase is still one tap and already made. This only shows it:
   bills fly from your cash to the spot, a price tag there counts down to nothing, and then the thing is built (the
   renderer holds its new pieces that long). Returns how long until it stands, in seconds. It starts on the first frame
   after the purchase, not at the tap: laying the new course out can take a phone a moment. */
const PAY_S = 0.85, PAY = { x: 0, y: 0 };
let backTimer = 0, payRaf = 0;
function payShow(spot, cost) {
  if (!R || CALM || !(cost > 0)) return R ? R.hold(0) : 0;
  const total = R.hold(PAY_S), tag = $('payTag'), icon = $('cashPill').querySelector('svg'), lift = 1.5 + Math.min(5, (spot.top || 0) * 0.5);
  let t0 = 0, sent = 0;
  cancelAnimationFrame(payRaf); tag.className = 'on';
  const tick = now => {
    if (!t0) t0 = now;
    const q = Math.max(0, Math.min(1, (now - t0) / (PAY_S * 1000)));   // a frame's own time can be a little before the tap: never count from above the price
    R.project(spot.x, spot.y, PAY, lift);
    tag.style.transform = 'translate(' + Math.round(PAY.x) + 'px,' + Math.round(PAY.y) + 'px) translate(-50%,-50%)';
    tag.textContent = money(Math.round(cost * (1 - q)));
    while (sent < 7 && q * PAY_S * 1000 >= 60 + sent * 70) { sent++; const from = centre(icon, F0); flyEl('bill', from.x, from.y, PAY.x, PAY.y, 0, 430); play('coin', 7 - sent); }
    if (q < 1) payRaf = requestAnimationFrame(tick); else { tag.className = 'on paid'; setTimeout(() => { tag.className = ''; }, 260); }
  };
  tag.style.transform = 'translate(-999px,0)'; tag.textContent = money(cost); payRaf = requestAnimationFrame(tick);
  return total;
}
/* THE PLACE STANDS IN SIGHT ABOVE ITS CARD (or beside it, on a wide screen): the camera moves, nothing is dimmed */
function liftCam(pid) {
  if (!R || !$('place').classList.contains('on')) return;
  const at = pid.startsWith('ob:') ? placeCard(S, ctx, pid) : ctx.map.places[pid], card = $('place').querySelector('.card'), low = innerWidth <= 600 && innerHeight > 480; if (!at) return;
  const pl = cfg.economy.places[pid], land = SPOT_AT[pid] && ctx.map[SPOT_AT[pid][0]], site = land || (pl && pl.build && R.site(pl.build)), pts = [[at.x, at.y, 3]]; if (site && Math.hypot(site.x - at.x, site.y - at.y) < 16) pts.push([site.x, site.y, 4]);
  lookAt = R.frame(pts, low ? { l: 10, r: 10, t: 84, b: Math.min(innerHeight * 0.55, card.offsetHeight) + 10 } : { l: 10, r: card.offsetWidth + 34, t: 84, b: 20 }, 9.5);
}
/* what a button says it does */
const verbOf = it => (it.kind === 'clear' ? 'Clear' : it.kind === 'build' ? 'Build' : it.kind === 'layout' ? 'Change' : it.kind === 'sig' ? 'Rebuild' : it.kind === 'tier' ? 'Step up' : it.kind === 'tourney' || it.kind === 'champ' ? 'Book' : it.kind === 'land' ? 'Buy' : it.kind === 'gm' && !it.level ? 'Hire' : it.costs ? (it.id === 'go' ? 'Buy' : 'Build') : 'Level up');
const shutWord = it => (it.kind === 'sig' ? (it.done ? (it.opens ? 'Closed' : 'Yours') : it.why === 'day' ? 'Tonight' : it.why === 'tier' ? 'Locked' : 'Soon') : it.done ? (it.kind === 'land' ? 'Yours' : it.kind === 'tier' || it.kind === 'tourney' || it.kind === 'champ' ? 'Soon' : 'Max') : it.kind === 'layout' ? (it.busy ? 'Closed' : 'Tonight') : (it.kind === 'tourney' || it.kind === 'champ') && !(it.needs && it.needs.length) ? 'Soon' : 'Locked');
const COIN = '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6.4" fill="#ffe680" stroke="#173d25" stroke-width="2"/></svg>';
/* NOW, AND WITH IT: up to three lines, each what a thing is today and what this makes it, all worked out by the sim. What does not change
   is not listed. A thing with no number to show says what it does in a sentence. */
function gainsOf(it) {
  const E = cfg.economy, id = it.id, u = E.upgrades[id], l = it.kind === 'build' ? 0 : it.level | 0, k = l + 1, out = [], { S, ctx } = eve(), add = (t, a, b) => { if (String(a) !== String(b)) out.push([t, String(a), String(b)]); };
  if (it.kind === 'tier') { const T = withIt({ tier: it.id }); add('A round here costs', n2(round$()), n2(round$(T))); if (tierRank(cfg, it.id) >= tierRank(cfg, cfg.members.from)) add('Each member pays a day', S.members ? money(duesOf(S, cfg)) : '', money(duesOf(T, cfg))); return out; }
  if (it.kind === 'sig') { add('A round here costs', n2(round$()), n2(round$(sigIff(it.hole)))); add('Prestige', pres(), pres({ sig: 1 })); return out; }
  if (it.kind !== 'up' && it.kind !== 'build') return out;
  if (id === 'cart_barn') { const a = cartsAt(S, ctx, l), b = cartsAt(S, ctx, k); add('Carts', a.fleet, b.fleet); add('Average round', Math.round(a.roundS) + 's', Math.round(b.roundS) + 's'); add('Tee times a day', a.cap, b.cap); }
  else if (GREENS[id]) { const a = greensAt(S, ctx, { [id]: l }), b = greensAt(S, ctx, { [id]: k }), r1 = v => String(Math.round(v));
    if (id === 'shed') { add('You cut a green in', S.fx.mow.toFixed(1) + 's', Math.max(0.1, S.fx.mow - u.mow).toFixed(1) + 's'); if (S.staff.greenskeeper) add('Your crew cuts to', r1(a.fine), r1(b.fine)); }
    if (id === 'irrigation') add('Wear on the greens', l ? '-' + pc0(E.late.soft + u.soft * (l - 1)) : 'All', '-' + pc0(E.late.soft + u.soft * (k - 1)));
    if (id === 'fleet') { if (S.staff.greenskeeper) add('Greens cut at dawn', a.cut, b.cut); add('Mended by day', Math.round(a.mends), Math.round(b.mends)); }
    if (S.staff.greenskeeper) add('Greens on average', Math.round(a.mean), Math.round(b.mean)); }
  else if (it.kind === 'build') { const each$ = (E.food[id] !== undefined || E.practice[id] !== undefined) && eachSpends(S, cfg, id); if (each$) out.push(['Each golfer spends about', '', n2(Math.round(each$ * 20) / 20)]); if (it.layout) out.push([it.name + ', ' + it.yards + ' yards', '', '']); }
  else if (u.hole) { const H = E.holeSteps; add('A round here costs', n2(round$()), n2(round$(iff(id, k)))); if (l === 3) add('The green never drops under', '', H.floor); else add('It plays', '', pc0(l === 1 ? H.slow : H.lost) + (l === 1 ? ' longer' : ' longer for beginners')); }
  else if (id === 'go') add('You move', l > 1 ? '+' + pc0(u.speed * (l - 1)) : 'As now', '+' + pc0(u.speed * l));
  else if (id === 'shop') { const at = n => iff(id, n).fx.checkin, sold = n => iff(id, n).fx.shop; add('Check in is faster', at(l).toFixed(2) + 's', at(k).toFixed(2) + 's'); if (shopBy(S)) add('Each golfer buys', n2(sold(l)), n2(sold(k))); else add('Gear', '', 'Hire a Shop Attendant'); }
  else if (id === 'clubhouse') { add('A round here costs', n2(round$()), n2(round$(iff(id, k)))); add('Prestige', pres(), pres({ clubhouse: k })); }
  else if (id === 'gardens') { const at = o => Math.round(Math.min(1, lookNow(S, cfg, o)) * 100); add('How the course looks', at(), at({ gardens: k })); add('Prestige', pres(), pres({ gardens: k })); }
  else if (id === 'parking') add('More groups want to play', '+' + pc0(u.bookings * (l - 1)), '+' + pc0(u.bookings * l));
  else if (id === 'lounge') { add('Room for members', seatsOf(S, cfg), seatsOf(S, cfg, k)); add('Each pays a day', money(duesOf(S, cfg, l)), money(duesOf(S, cfg, k))); }
  else if (id === 'caddies') add('Caddies', u.each * (l - 1), u.each * l);
  else if (id === 'first_tee') { add('Tournaments pay', '+' + pc0(u.field * (l - 1)), '+' + pc0(u.field * l)); add('Prestige', pres(), pres({ first_tee: k })); }
  else if (id === 'pavilion') add('Each event pays', money(E.late.pay + u.pay * (l - 1)), money(E.late.pay + u.pay * l));
  const look = it.kind === 'up' && !it.costs && !u.hole ? lookOf(cfg, id, k) : ''; if (look && out.length < 3 && id !== 'cart_barn') out.push(['New here', '', look]);
  return out.slice(0, 3);
}
/* WHAT IS TRUE OF THE PLACE NOW: the carts out, the greens, the prestige. It is the first thing under More here. */
function statusOf(pid, card) {
  const pl = cfg.economy.places[pid];
  return pid === 'cart_barn' ? cartNote() : pl && pl.steps ? stepsNote(pl, card) : pid === 'clubhouse' || pid === 'gardens' ? PRESNOTE() : GREENS[pid] ? greensNote() : /^hole_/.test(pid) && S.play.includes(+pid.slice(5)) ? greenNote(+pid.slice(5)) : '';
}
/* A PLACE'S CARD: its name, the one thing it is best for now with what it changes, and one button. Everything else it does is under
   More here, folded, and none of those buttons is orange. */
let moreFor = '', pickFor = '', pickAt = '';
/* THE BIGGEST PURCHASES ASK ONCE, on the button itself: a signature hole, a second club, the Championship, a General Manager. The first
   press turns it into the question, for a few seconds. The second one buys. Everything else is one tap, as ever. */
const SURE = { sig: 1, land: 1, champ: 1, gm: 1 }, SURE_MS = 4000;
function press(b, pid, it) { if (SURE[it.kind]) sure(b, 'Sure? ' + money(it.cost), '', () => buyNow(pid, it)); else buyNow(pid, it); }
/* the question, on a button of any page: `ask` in its place, with `sub` under it for what is lost, and `go` for the answer */
function sure(b, ask, sub, go) {
  const gap = clickAt - (b.sureAt || -1e9);                     // from the question going up to the finger, however late the page hears it
  if (gap < 350) return;                                        // one tap that landed twice is not an answer
  if (gap < SURE_MS) { b.sureAt = 0; go(); return; }
  const was = b.sureQ && b.firstChild === b.sureQ ? b.sureWas : [...b.childNodes]; b.sureAt = performance.now(); b.textContent = ask; const q = b.sureQ = b.firstChild; b.sureWas = was;   /* its own words, kept: on a slow phone a finger can land after SURE_MS and be heard before the timer has put them back, and the question was then kept as the button's name */ if (sub) { const sm = document.createElement('small'); sm.textContent = sub; b.append(sm); }
  setTimeout(() => { if (b.firstChild === q) b.replaceChildren(...was); }, SURE_MS);
}
function buyNow(pid, it) {
  const paid = it.cost, kind = it.kind, made = S.log.length;   /* what was paid, read before the card is painted again */
  held = true; command(S, 'buy', kind, it.id); if (R) R.snapshot(S); step(S, ctx); held = false; hud(true); paintPlace(pid);
  /* a build that takes a while puts the card away, so the day runs and you watch it go up */
  const f = R && (R.fresh() || ((kind === 'build' || it.id === 'cart_barn') && S.log.length > made ? R.site(it.id) || { x: S.player.x, y: S.player.y, r: 0 } : null)), stands = f && kind !== 'clear' ? payShow(f, paid) : 0;
  if (f) peekAt(f, kind === 'clear' || kind === 'build', stands);
}
/* a place with every level built, and what it still sells (its rows are under More here) */
function leftOf(pid, card) {
  if (card.st !== 'done') return '';
  { const g = card.items.find(i => i.kind === 'sig' && i.done); if (g) return g.opens ? 'Closed for the rebuild. ' + reopens() : 'A signature hole. It pays ' + cfg.economy.signature.pays + ' times as much.'; }
  if (card.items.some(i => i.kind === 'layout' && !i.done)) return 'Every step is built. You can still change its layout.';
  if (pid === 'clubhouse') return 'Every level is built. You can still decorate the course.';
  return pid === 'shop' ? 'Every level is built. Clothes are still for sale.' : '';
}
function paintPlace(pid) {
  const card = placeCard(S, ctx, pid), pl = cfg.economy.places[pid], hole = !!(pl && pl.build && cfg.economy.pads[pl.build].kind === 'hole'), box = $('placeList'); box.textContent = '';
  if (moreFor !== pid) { moreFor = ''; pickFor = ''; }
  { const g = card.items.find(i => i.kind === 'sig' && i.done); $('placeTitle').textContent = card.name + (g ? ' · ' + g.title : ''); }
  /* a new hole comes in layouts: pick one, and the button builds it */
  const picks = card.items.filter(i => i.kind === 'build' && i.layout), pickBox = $('placePick'); pickBox.textContent = '';
  let lead = wanted && wanted.pid === pid && card.items.find(i => i.kind === wanted.kind && i.id === wanted.id && !i.done) || leadOf(card); if (picks.length) lead = picks.find(i => pickFor === pid && i.layout === pickAt) || lead;
  for (const it of picks) { const b = document.createElement('button'); b.type = 'button'; b.className = it === lead ? 'on' : ''; b.setAttribute('aria-pressed', String(it === lead)); b.textContent = cfg.economy.layouts[it.layout].name; b.addEventListener('click', () => { moreFor = moreFor || ''; pickFor = pid; pickAt = it.layout; paintPlace(pid); }); pickBox.append(b); }
  /* its level, as steps, with the next one outlined */
  { const el = $('placeLv'); el.textContent = ''; if (lead && !lead.done) { const up = lead.kind === 'up' || (lead.kind === 'gm' && lead.level), k = lead.costs ? 1 : 0, on = up ? lead.level - k : lead.step ? lead.step - 1 : 0, of = up ? lead.max - k : lead.step ? lead.of : 0;
      const what = up ? (lead.name === card.name || lead.id === 'cart_barn' ? '' : lead.name + (lead.costs ? '' : ' · ')) + (lead.costs ? (lead.name === card.name ? lookOf(cfg, lead.id, lead.level) || 'Step ' + lead.level : '') : 'Level ' + lead.level) : lead.kind === 'build' && !lead.layout ? (lead.name === card.name ? '' : lead.name) : lead.kind === 'tier' || lead.kind === 'gm' || GOALS[lead.kind] || lead.kind === 'tourney' ? lead.name : lead.kind === 'sig' ? 'Signature hole: ' + lead.title : '';
      if (what || of) el.append(what); if (of) { const pips = document.createElement('div'); pips.className = 'pips'; for (let i = 0; i < of; i++) { const d = document.createElement('i'); d.className = i < on ? 'on' : i === on ? 'nx' : ''; pips.append(d); } el.append(pips); } } }
  /* what there is to know before the button: why it is shut, or what is owed to somebody on the way */
  const note = $('placeNote'), full = card.items.filter(i => !STAFF_KIND[i.kind]).every(i => i.done);
  note.className = ''; note.textContent = card.obstacle ? '' : card.st === 'locked' ? card.need + '.' : card.st === 'building' ? (hole ? 'It opens tomorrow morning.' : 'It is being built.') : card.st === 'clearing' ? 'Mow the plot clear. It opens the next morning.' : card.rising ? 'The ' + cfg.economy.pads[card.rising].name + ' is going up.' : lead ? '' : leftOf(pid, card) || (full ? 'All built. Nothing left to buy here.' : 'All built.');
  /* money kept for somebody on the way is easy to spend here by mistake: say so while it matters */
  { const jobs = [...new Set(Object.keys(S.posts).concat(Object.keys(S.pools)))].filter(q => !S.staff[q]);
    if (jobs.length && lead && lead.can && S.cash - lead.cost < owedOf(S, ctx)) { note.className = 'keep'; note.textContent = 'You are hiring. Keep at least ' + money(owedOf(S, ctx)) + ' for the signing ' + (jobs.length === 1 ? 'fee.' : 'fees.'); } }
  const gains = $('placeGains'), btn = $('placeBuy'); gains.textContent = ''; btn.hidden = !lead;
  if (lead) {
    const g = gainsOf(lead); for (const [t, a, b] of g) gains.append(gainRow(t, a, b, b ? (a || /^\$/.test(b) ? 'up' : '') : ''));
    if (!g.length || lead.kind === 'build' || lead.kind === 'sig' || lead.kind === 'tier' || lead.locked) { const d = document.createElement('div'); d.className = 'gain say'; d.textContent = shortWhat(lead); gains.append(d); }
    const short = lead.cost - S.cash; btn.disabled = !lead.can; btn.textContent = lead.locked ? shutWord(lead) : lead.can ? verbOf(lead) : money(short) + ' more to ' + verbOf(lead).toLowerCase();
    if (lead.can || lead.locked) { btn.insertAdjacentHTML('beforeend', COIN); const c = document.createElement('b'); c.textContent = money(lead.cost); btn.append(c); }
    btn.sureAt = 0; btn.onclick = () => press(btn, pid, lead);
  }
  /* MORE HERE */
  const names = [], more = (el, name) => { box.append(el); if (name) names.push(name); }, act = (label, sub, on, fn) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'go' + (on ? ' can' : ''); b.textContent = label; b.disabled = !on; if (sub) { const c = document.createElement('small'); c.className = 'n'; c.textContent = sub; b.append(c); } b.addEventListener('click', fn); return b; };
  const st = card.st === 'done' ? statusOf(pid, card) : ''; if (st) { const d = document.createElement('div'); d.className = 'gain say'; d.textContent = st; box.append(d); }
  if (pid === 'shop' && feeOpen()) { box.append(feeBox(() => paintPlace(pid))); names.push('Green fee'); }
  /* THE STAFF IS NOT RUN FROM A PAD (the owner, 2026-12-11): a place with a job says who holds it and opens Staff */
  if (card.st === 'done' && pl) for (const role of jobsOf(pl)) { if (!jobOpen(S, cfg, role)) continue;
    const who = S.crew[role], name = cfg.economy.staff[role].name, r = row({ kind: 'hire', id: role, name, done: false }, act('Staff', '', true, openStaff), true);
    r.querySelector('h3').textContent = S.staff[role] ? (who ? who.name + ' · ' + name : name) : name + ': nobody yet';
    r.querySelector('p').textContent = S.staff[role] ? stepName(isRaw(S, role) ? 0 : S.staff[role]) + '. ' + (TEACH.includes(role) || role === 'seller' ? jobSay(role, who, S.staff[role]) : 'Train and move them in Staff.') : S.pools[role] ? 'Candidates are waiting in Staff.' : TEACH.includes(role) ? 'No lessons until somebody teaches. Pick one in Staff.' : role === 'seller' ? (shopBy(S) ? firstName('clerk') + ' does both jobs.' : 'The shop sells nothing until you hire one.') : 'Post the job in Staff.';
    more(r, jobShort(name)); }
  for (const it of card.items) {
    if (STAFF_KIND[it.kind] || it === lead || (it.kind === 'sig' && it.done) || (it.layout && it.kind === 'build')) continue;
    const b = act(it.done || it.locked ? shutWord(it) : verbOf(it), '', it.can, () => press(b, pid, it)); if (!it.done) { const c = document.createElement('small'); c.textContent = money(it.cost); b.append(c); }
    more(row(it, b, true), it.done && it.kind === 'up' ? '' : it.kind === 'layout' ? 'Layouts' : it.kind === 'tourney' ? 'Tournament' : it.kind === 'champ' ? 'The Championship' : it.kind === 'land' ? 'A second club' : it.kind === 'sig' ? (it.done ? '' : 'Signature hole') : it.name);
  }
  /* an open hole's design */
  const m = /^hole_(\d+)$/.exec(pid), ord = m ? +m[1] : 0, after = S.phase === 'after';
  if (ord && S.open.includes(ord)) { const used = designPoints(designDecode(S.designs[ord], cfg) || [], cfg), have = designBudget(S, cfg, ord); more(row({ kind: 'design', name: 'Design hole ' + ord, done: false, busy: S.sig.ord === ord }, act('Design', used + ' of ' + have + ' points', after && S.sig.ord !== ord, () => openDesign(ord)), true), 'Design'); }
  /* the clubhouse opens decor mode after hours */
  if (pid === 'clubhouse') more(row({ kind: 'decor', name: 'Decorate the course', done: false }, act('Decorate', S.deco.length + ' of ' + cfg.decor.max, after, openDecor), true), 'Decorate');
  /* the Pro Shop sells clothes for your golfer: its card opens the wardrobe, where buying works while you stand here */
  if (pid === 'shop') more(row({ kind: 'clothes', name: 'Clothes for your golfer', done: false }, act('Look', '', true, () => { closeSheet('place'); openDeep('gear', 'shop'); }), true), 'Clothes');
  const btnM = $('placeMore'), open = moreFor === pid; btnM.style.display = box.childNodes.length ? '' : 'none'; btnM.querySelector('small').textContent = [...new Set(names)].join(' · ') || 'How it is doing'; btnM.setAttribute('aria-expanded', String(open)); box.hidden = !open;
  btnM.onclick = () => { const on = box.hidden; moreFor = on ? pid : ''; box.hidden = !on; btnM.setAttribute('aria-expanded', String(on)); };
}
/* one short sentence for a thing with no number, or one that is shut */
function shortWhat(it) {
    if (it.kind === 'build' && it.need) return it.need + '.';
  if (it.kind === 'sig') return it.need && it.why !== 'day' ? it.need + '.' : sigClosed(it);
  if (it.kind === 'build' && it.id === 'cart_barn') return 'Golfers ride, so rounds are quicker.';
  if (it.kind === 'build' && it.step) return { snack_shack: 'Hot food at the turn. Somebody serves it.', bar: 'A drink after the round.', halfway: 'Food on the back nine. Somebody serves it.', putting_green: 'A place to warm up. Keep it mown.', driving_range: 'Range balls. Somebody fills the baskets.', short_game: 'Chips and bunker shots.' }[it.id] || BUILD[it.id] || '';
  return whatOf(it);
}
/* WHAT YOU ARE EDITING SITS IN THE PART OF THE SCREEN THE SHEET LEAVES OPEN, under the bar at the top: the whole hole, tee to green, or
   for decor the ground you stand on. Asked again when the hole changes shape or the window changes size. */
function frameEdit() {
  const on = designing || decor; if (!on || !R) return;
  const card = $(designing ? 'design' : 'decor'), clear = { l: 10, r: 10, t: Math.max(0, $('top').getBoundingClientRect().bottom) + 14, b: innerHeight - card.offsetTop + 14 };   // offsetTop: where it comes to rest, not where its entrance has got to
  if (decor) { on.focus = on.focus || R.frame([[S.player.x, S.player.y, 1]], clear, 0, 22); return; }
  on.focus = R.frame(S.holes[on.ord - 1].line.map(q => [q.x, q.y, map.draw.greenR + 4]), clear, 12);   // out to the bright edge drawn round it (markHole)
}
/* DESIGN MODE. After hours, an open hole's card opens its design: the camera goes to the hole, and a tap
   places the chosen kind there. The sim's own rules (designCheck) say yes or no, and Save sends one
   'design' command, so the server builds exactly what the player built. Test rounds are the shot model's. */
let designing = null;
const DWHY = { tee: 'Too close to the tee.', green: 'Keep it off the green.', far: 'Too far from the hole.', overlap: 'Something is there already.',
  points: 'Not enough points. Level the hole up for more.', count: 'That is all this hole can hold.', bad: 'That cannot go there.' };
function openDesign(ord) {
  closeSheet('place');
  designing = { ord, tool: 'bunker', list: (designDecode(S.designs[ord], cfg) || []).map(z => Object.assign({}, z)), focus: null };
  paused = true; input.release(); document.body.classList.add('designing'); $('design').hidden = false;
  $('dMsg').textContent = taps('Tap the course to place it.');
  paintDesign();
  analytics.track('design_open', { ord });
}
function draftDesigns() { const d = Object.assign({}, S.designs); if (designing.list.length) d[designing.ord] = designEncode(designing.list); else delete d[designing.ord]; return d; }
function paintDesign() {
  const D = designing, used = designPoints(D.list, cfg), have = designBudget(S, cfg, D.ord);
  $('dTitle').textContent = 'Design hole ' + D.ord; $('dPoints').textContent = 'Points ' + used + ' of ' + have;
  for (const b of document.querySelectorAll('#design [data-tool]')) {
    const k = cfg.design.kinds[b.dataset.tool];
    if (k) b.querySelector('small').textContent = k.points === 1 ? '1 point' : k.points + ' points';
    b.classList.toggle('on', b.dataset.tool === D.tool);
    b.disabled = !!k && used + k.points > have;
  }
  S.holes = holesOf(map, S.layouts, draftDesigns(), cfg);
  if (R) R.rebuild(S, ctx);
  const h = S.holes[D.ord - 1], avg = playRounds(7, [geomOf(h, holeStep(S, cfg, D.ord), cfg, map)], 'average', cfg, 300).average;
  $('dTest').textContent = 'Test rounds: an average golfer takes ' + avg.toFixed(1) + ' here. Par ' + h.par + '.';
  if (!D.focus) frameEdit();                        // once: the picture holds still under a tap
}
function tapDesign(sx, sy) {
  const D = designing;
  if (!R) return;
  R.pick(sx, sy, T);
  const x = Math.round(T.x * 10) / 10, y = Math.round(T.y * 10) / 10;
  if (D.tool === 'remove') {
    let best = -1, bd = 1e9;
    D.list.forEach((z, i) => { const d = Math.hypot(z.x - x, z.y - y); if (d < z.r + 1 && d < bd) { bd = d; best = i; } });
    if (best < 0) { $('dMsg').textContent = taps('Tap something you placed.'); return; }
    D.list.splice(best, 1); $('dMsg').textContent = 'Removed.';
  } else {
    const z = { type: D.tool, x, y, r: cfg.design.kinds[D.tool].r, own: true }, why = designCheck(S, ctx, D.ord, D.list.concat(z));
    if (why) { $('dMsg').textContent = DWHY[why] || DWHY.bad; buzz(30); return; }
    D.list.push(z); $('dMsg').textContent = cfg.design.kinds[D.tool].name + ' placed.';
  }
  paintDesign();
}
function closeDesign(save) {
  const D = designing;
  designing = null; $('design').hidden = true; document.body.classList.remove('designing');
  if (save) {
    command(S, 'design', D.ord, designEncode(D.list)); if (R) R.snapshot(S); step(S, ctx);
    analytics.track('design', { ord: D.ord, points: designPoints(D.list, cfg) });
    tell('Hole ' + D.ord + ' is set. Golfers play it tomorrow.', 2600, 'good', TODAY);
  }
  S.holes = holesOf(map, S.layouts, S.designs, cfg);
  if (R) R.rebuild(S, ctx);
  paused = document.hidden; last = performance.now(); hud(true);
}
for (const b of document.querySelectorAll('#design [data-tool]')) b.addEventListener('click', () => { if (designing && !b.disabled) { designing.tool = b.dataset.tool; $('dMsg').textContent = taps(b.dataset.tool === 'remove' ? 'Tap something you placed.' : 'Tap the course to place it.'); paintDesign(); } });
$('dCancel').addEventListener('click', () => closeDesign(false));
$('dSave').addEventListener('click', () => closeDesign(true));
$('view').addEventListener('pointerdown', e => { if (designing) { tapDesign(e.clientX, e.clientY); e.preventDefault(); e.stopImmediatePropagation(); } }, true);

/* DECOR MODE. After hours the clubhouse card opens it: drag to look round, tap to place the chosen piece. Each
   placement and removal is its own command, so the server builds what the player built (sim.js deco). */
let decor = null;
const XWHY = { full: 'That is all the decor the course can hold.', edge: 'Too close to the edge.', hole: 'Keep it off the holes.', path: 'Keep it off the paths.',
  building: 'Too close to a building.', pad: 'Keep the pads clear.', obstacle: 'Clear that first.', overlap: 'Something is there already.', bad: 'That cannot go there.' };
function openDecor() {
  closeSheet('place');
  decor = { tool: 'flowers', focus: null, down: null };
  paused = true; input.release(); document.body.classList.add('designing'); $('decor').hidden = false;
  $('xMsg').textContent = taps('Drag to look round. Tap to place.');
  paintDecor(); frameEdit();
}
function paintDecor() {
  const box = $('xTools');
  if (!box.childNodes.length) {
    for (const k of Object.keys(cfg.decor.kinds).concat('remove')) {
      const b = document.createElement('button'); b.type = 'button'; b.dataset.tool = k;
      b.textContent = k === 'remove' ? 'Remove' : cfg.decor.kinds[k].name; b.append(document.createElement('small'));
      b.addEventListener('click', () => { if (!decor || b.disabled) return; decor.tool = k; $('xMsg').textContent = taps(k === 'remove' ? 'Tap a piece to take it away. Half back.' : 'Tap the course to place it.'); paintDecor(); });
      box.append(b);
    }
  }
  for (const b of box.querySelectorAll('button')) {
    const k = cfg.decor.kinds[b.dataset.tool];
    b.querySelector('small').textContent = k ? money(k.cost) : '\u00a0';
    b.classList.toggle('on', b.dataset.tool === decor.tool);
    b.disabled = !!k && S.cash < k.cost;
  }
  $('xCount').textContent = S.deco.length + ' of ' + cfg.decor.max + ' · ' + money(S.cash);
}
function tapDecor(sx, sy) {
  if (!R) return;
  R.pick(sx, sy, T);
  const x = Math.round(T.x * 10) / 10, y = Math.round(T.y * 10) / 10;
  if (decor.tool === 'remove') {
    let best = -1, bd = 1e9;
    S.deco.forEach((d, i) => { const e = Math.hypot(d[1] - x, d[2] - y); if (e < cfg.decor.kinds[d[0]].r + 1 && e < bd) { bd = e; best = i; } });
    if (best < 0) { $('xMsg').textContent = taps('Tap a piece you placed.'); return; }
    command(S, 'undeco', best);
  } else {
    const why = decoCheck(S, ctx, decor.tool, x, y);
    if (why) { $('xMsg').textContent = XWHY[why] || XWHY.bad; buzz(30); return; }
    command(S, 'deco', decor.tool, x + ':' + y);
  }
  step(S, ctx); hud(true); paintDecor();
}
function closeDecor() {
  decor = null; $('decor').hidden = true; document.body.classList.remove('designing');
  paused = document.hidden; last = performance.now(); hud(true);
}
$('xDone').addEventListener('click', closeDecor);
$('view').addEventListener('pointerdown', e => { if (decor) { decor.down = { x: e.clientX, y: e.clientY, moved: false }; e.preventDefault(); e.stopImmediatePropagation(); } }, true);
$('view').addEventListener('pointermove', e => {
  if (!decor || !decor.down || !R) return;
  const d = decor.down, dx = e.clientX - d.x, dy = e.clientY - d.y;
  if (!d.moved && dx * dx + dy * dy < 100) return;
  d.moved = true;
  const a = R.pick(d.x, d.y, { x: 0, y: 0 }), b = R.pick(e.clientX, e.clientY, { x: 0, y: 0 });
  decor.focus.x -= b.x - a.x; decor.focus.y -= b.y - a.y; d.x = e.clientX; d.y = e.clientY;
  e.preventDefault(); e.stopImmediatePropagation();
}, true);
$('view').addEventListener('pointerup', e => { if (!decor || !decor.down) return; const d = decor.down; decor.down = null; if (!d.moved) tapDecor(e.clientX, e.clientY); e.preventDefault(); e.stopImmediatePropagation(); }, true);

/* AT WORK, NO CARD COMES UP. A station's ring can lie over the edge of a place's pad (the cart keys and the Pro Shop). With the gates open,
   standing in a ring that is yours to run is work, between groups too, and so is stopping just short of one with a job waiting in it.
   The rest of the pad opens its card as ever, and so does a place you asked for by its price or from Build. */
const RUNS = { checkin: 'clerk', sendoff: 'starter', sendoff2: 'starter', keys: 'attendant', snack: 'cook', halfway: 'grill', range: 'range_hand' };
function atWork(pid) {
  if (S.work.id) return true;
  if ((S.phase !== 'open' && S.phase !== 'closing') || (pin && pin.id === pid) || asked === pid) return false;
  for (const s of stationsNow()) if (!s.pad && RUNS[s.id] && !runs(S, RUNS[s.id])) {
    const job = goal && goal.x === s.x && goal.y === s.y && !goal.act; if (Math.hypot(S.player.x - s.x, S.player.y - s.y) <= cfg.shift.ringR + (job ? 1.2 : 0)) return true; }
  return false;
}
function stand(dt) {
  const pid = S.done || bot ? null : placeAt(S, ctx), p = S.player;
  if (pid !== standing) { standing = pid; standT = 0; if (!pid) cardFor = null; if (asked && pid !== asked) asked = ''; return; }
  if (!pid || cardFor === pid || overview || paused) return;             // (the day's card can come up in this same frame)
  if (p.vx * p.vx + p.vy * p.vy > 0.3 || atWork(pid)) { standT = 0; return; }       // walking across a pad opens nothing
  standT += dt;
  if (standT > 0.35) { cardFor = pid; asked = ''; if (wanted && wanted.pid !== pid) wanted = null; moreFor = pid === 'shop' && S.phase === 'after' && nextBest().fee ? pid : ''; paintPlace(pid); $('place').querySelector('.card').scrollTop = 0; openSheet('place'); liftCam(pid); analytics.track('place_open', { id: pid }); }
}
$('closePlace').addEventListener('click', () => closeSheet('place'));
/* A SHEET FOLLOWS THE FINGER (the owner, 2026-12-06: "I should be able to swipe this down in addition to scrolling to the
   bottom"). Take it by its head, or anywhere once what is in it is at its top, in the middle of a scroll too: it comes down with the
   thumb and its dim goes with it. Let go past a third of the way, or with a flick, and it leaves at the speed it had; short of that it
   springs back. Leaving presses its own cross, so a swipe does exactly what that does, and so does a tap on the dimmed course behind.
   `held` ones close by a choice and are never taken: the agent's list, which course, and the day's card. Nor is a page: it is not a sheet. */
for (const [id, btn] of [['place', 'closePlace'], ['manage', 'closeManage'], ['book', 'closeBook'], ['staff', 'closeStaff'], ['records', 'closeRecords'], ['youPage', 'closeYou'], ['deep', 'closeDeep'], ['crew', 'closeCrew'], ['sit', 'closeSit'], ['results', ''], ['which', '']]) {
  const veil = $(id), card = veil.querySelector('.card'), phone = window.matchMedia ? matchMedia('(max-width:600px)') : { matches: false };
  let y0 = 0, x0 = 0, from = 0, dy = 0, v = 0, was = 0, at = 0, how = 0, grab = false, ends = 0;   // how: 0 not yet, 1 the list scrolls, 2 the sheet is in hand, -1 neither
  const take = y => { how = 2; from = y; card.style.animation = card.style.transition = 'none'; unpress(); };   // (without its slide in, or that would replay on a spring back. hide() gives it back)
  /* where under the finger the list comes to its top. The list goes with the finger, so that is known from where both began (SLOP: what a
     browser keeps back before it scrolls), less what the finger spent past the bottom. The sheet is pulled from there, not from where the
     page first saw the list at its top: moves come a frame apart, later on a slow phone, and the pull between two of them was lost. */
  const SLOP = 15, topAt = y => Math.max(y0, Math.min(y, ends + SLOP));
  card.addEventListener('touchstart', e => {
    if (!phone.matches || e.touches.length !== 1 || veil.classList.contains('held') || veil.classList.contains('page') || e.target.tagName === 'INPUT') { how = -1; return; }
    const t = e.touches[0]; y0 = was = t.clientY; x0 = t.clientX; at = e.timeStamp; dy = v = how = 0; grab = !!e.target.closest('.head'); ends = y0 + card.scrollTop;
  }, { passive: true });
  card.addEventListener('touchmove', e => {
    if (how < 0 || e.touches.length !== 1) return;
    const t = e.touches[0], y = t.clientY, my = y - y0, mx = t.clientX - x0, down = y > was;
    if (e.timeStamp > at) v = 0.6 * (y - was) / (e.timeStamp - at) + 0.4 * v; was = y; at = e.timeStamp;
    if (!how) {
      if (Math.abs(my) < 8 && Math.abs(mx) < 8) return;
      if (Math.abs(mx) > Math.abs(my)) { how = -1; return; }
      if (my > 0 && (grab || card.scrollTop <= 0)) take(y0); else how = 1;
    } else if (how === 1) {
      if (card.scrollTop >= card.scrollHeight - card.clientHeight - 1) ends = Math.min(ends, y + card.scrollTop);
      if (down && card.scrollTop <= 0) take(topAt(y));               // the list has come to its top under the same finger
    }
    if (how !== 2) return;
    dy = Math.max(0, y - from); card.style.transform = 'translateY(' + dy + 'px)'; veil.style.setProperty('--dim', String(Math.max(0, 1 - dy / card.offsetHeight)));
    if (e.cancelable) e.preventDefault();                          // the sheet moves, the list inside does not
  }, { passive: false });
  const end = e => {
    if (how === 1 && v > 0 && card.scrollTop <= 0 && was > topAt(was)) { take(topAt(was)); dy = was - from; card.style.transform = 'translateY(' + dy + 'px)'; }   // it got there after the last move the page heard
    const h = card.offsetHeight, go = how === 2 && e.type === 'touchend' && (dy > h / 3 || (dy > 24 && v > 0.5)), back = how === 2 && !go; how = 0;
    if (go) { veil.style.setProperty('--t', Math.round(Math.max(120, Math.min(OUT_MS, (h - dy) / Math.max(1, v)))) + 'ms'); $(btn).click(); return; }
    if (!back) return;
    card.style.transition = 'transform .26s cubic-bezier(.3,1.3,.5,1)'; card.style.transform = ''; veil.style.removeProperty('--dim');
    void card.offsetWidth; card.style.transition = '';               // begun, so it keeps its own time and curve, and nothing waits on a clock to tidy up
  };
  card.addEventListener('touchend', end); card.addEventListener('touchcancel', end);
  card.addEventListener('scroll', () => card.classList.toggle('far', card.scrollTop > 4), { passive: true });
  if (btn) veil.addEventListener('click', e => { if (e.target === veil && !veil.classList.contains('held') && !veil.classList.contains('peek')) $(btn).click(); });
  /* WHAT UNFOLDS IN A SHEET LIFTS IT: it grows to its new height in place of jumping there */
  card.addEventListener('click', () => { if (CALM || !phone.matches || !veil.classList.contains('on') || card.classList.contains('tall')) return; const a = card.offsetHeight;
    requestAnimationFrame(() => { const b = card.offsetHeight; if (a !== b && veil.classList.contains('on') && !veil.classList.contains('peek')) card.animate([{ height: a + 'px' }, { height: b + 'px' }], { duration: 260, easing: 'cubic-bezier(.3,1,.4,1)' }); }); }, true);
}
/* WHAT IS IN FRONT HAS THE KEYBOARD. Whatever is on top (a sheet, the home screen) is the only thing Tab can reach: the
   rest is inert. Opening it moves focus into it, closing it gives focus back to the button that opened it, and Escape
   closes it with its own button. The agent's list, the which-course question and a finished day close only by a choice. */
const VEILS = ['which', 'crew', 'deep', 'youPage', 'records', 'staff', 'book', 'manage', 'sit', 'place', 'results'], CLOSE = { sit: 'closeSit', place: 'closePlace' };
let layer = null, keyed = false; const focusWas = new Map();
function inFront() {
  const on = id => $(id).classList.contains('on') && !$(id).classList.contains('peek');
  if (on('which')) return $('which');
  if (homeUp()) return stack.length ? $(front()) : $('home');
  for (const id of VEILS) if (on(id)) return $(id);
  return null;
}
function layers() {
  { const p = $('place').classList.contains('on'), v = !p && !!document.querySelector('.veil.on'); document.body.classList.toggle('placing', p); document.body.classList.toggle('sheet', v); purse(false); }   // a sheet has the screen to itself: the HUD steps back
  const top = inFront(); if (top === layer) return;
  const was = layer, at = document.activeElement; layer = top; swapped(); if (top) frontAt = performance.now();
  if (at && at !== document.body) focusWas.set(was, at);
  for (const el of document.body.children) if (el.id && el.id !== 'rtgauthScrim' && el.id !== 'loader' && el.id !== 'debug' && !/^(SCRIPT|LINK|STYLE)$/.test(el.tagName)) el.inert = !!top && el !== top && !(el.id === 'tabs' && stack.length && top.id === front()) || el.classList.contains('out');
  const back = focusWas.get(top);
  if (keyed && back && back.isConnected && (!top || top.contains(back))) { back.focus(); return; }
  if (!top) { if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur(); return; }
  const box = top.querySelector('.card') || top; box.tabIndex = -1; box.focus({ preventScroll: true });
}
{ const mo = new MutationObserver(layers); for (const id of VEILS.concat('home')) mo.observe($(id), { attributes: true, attributeFilter: ['class', 'hidden'] }); }
addEventListener('pointerdown', () => { keyed = false; }, true);
/* a button on the HUD tapped by hand does not keep the keyboard: Space after it is still Leave */
addEventListener('click', e => { const b = e.detail && e.target.closest && e.target.closest('#top button,#foot button,.price'); if (b) b.blur(); });
addEventListener('keydown', e => {
  keyed = true; const auth = $('rtgauthScrim');
  if (e.repeat || (auth && !auth.hidden)) return;
  if (layer === $('home') && (e.key === 'Enter' || e.key === ' ') && !(e.target.closest && e.target.closest('button'))) { $('homePlay').click(); e.preventDefault(); return; }
  if (e.key !== 'Escape') return;
  if (layer) { if (stack.length && layer.id === front()) backOne(); else if (CLOSE[layer.id]) $(CLOSE[layer.id]).click(); else if (layer.id === 'results' && S && !ended && S.phase === 'after') $('afterBtn').click(); }
  else if (overview) setMap(false);
  else if (designing) $('dCancel').click(); else if (decor) $('xDone').click();
}, true);
/* A SITUATION: the manager's call. The card says what came up and each choice; the first is what happens if the
   gates close first. Choosing is a command (sim.js choose). */
const fill = (t, sit) => t.replace(/\{reg\}/g, sit && sit.reg ? castOf(cfg, sit.reg).name : '').replace(/\{bar\}/g, S.pads.bar && S.pads.bar.st === 'done' ? ' at the bar' : '');   // there is no bar until the 19th Hole
/* WHAT EACH CHOICE COSTS AND GIVES, under its name, in the sim's own numbers (stakesOf) */
function stakeText(i) {
  const k = stakesOf(S, cfg, i), out = [], share = (v, up, down) => { if (v !== 1) out.push(v > 1 ? up(pc0(v - 1)) : down(pc0(1 - v))); }, r = k.reviews, s1 = v => v.toFixed(1);
  if (k.cash) out.push('You get ' + money(k.cash) + '.');
  if (k.groups) out.push(some(k.groups, 'more group', 'more groups') + ' today.');
  share(k.fee, p => 'Golfers pay ' + p + ' more today.', p => 'Golfers pay ' + p + ' less today.');
  if (r.length) out.push((r.every(v => v === r[0]) ? r.length + ' reviews of ' + r[0] + ' stars.' : 'Reviews of ' + r.join(' and ') + ' stars.') + (s1(k.stars[0]) !== s1(k.stars[1]) ? ' Your stars go from ' + s1(k.stars[0]) + ' to ' + s1(k.stars[1]) + '.' : ''));
  if (k.greens) out.push(Math.round(k.greens[0]) === Math.round(k.greens[1]) ? 'Greens stay at ' + Math.round(k.greens[0]) + '.' : 'Greens go from ' + Math.round(k.greens[0]) + ' to ' + Math.round(k.greens[1]) + ' of 100.');
  share(k.pat, p => 'Golfers wait ' + p + ' longer before they leave.', p => 'Golfers give up ' + p + ' sooner today.');
  share(k.tip, p => 'Tips are ' + p + ' bigger today.', p => 'Tips are ' + p + ' smaller today.');
  if (k.love) out.push(castOf(cfg, S.sit.reg).name + (k.love > 0 ? ' likes you ' + k.love + ' points more.' : ' likes you ' + -k.love + ' points less.'));
  if (k.carts) out.push(k.carts < 0 ? some(-k.carts, 'cart', 'carts') + ' fewer today.' : some(k.carts, 'more cart', 'more carts') + ' today.');
  if (k.baskets === 0) out.push('No range balls left today.');
  return out.length ? out.join(' ') : k.cost ? 'Nothing gets worse.' : 'Nothing changes.';
}
function openSit() {
  const sit = S.sit, x = sit && situationOf(cfg, sit.id);
  if (!x || sit.pick >= 0) return;
  $('sitText').textContent = fill(x.text, sit);
  const box = $('sitChoices'); box.textContent = '';
  x.choices.forEach((ch, i) => {
    const cost = stakesOf(S, cfg, i).cost, b = document.createElement('button'); b.type = 'button'; b.className = 'btn' + (i === 0 ? ' plain' : ''); b.disabled = S.cash < cost;
    b.textContent = ch.label + (cost ? ' · ' + money(cost) : ''); { const sm = document.createElement('small'); sm.textContent = stakeText(i); b.append(sm); }
    b.addEventListener('click', () => { command(S, 'choose', i); step(S, ctx); closeSheet('sit'); tell(fill(ch.say, sit), 2800, 'good', TODAY); hud(true); analytics.track('situation', { id: sit.id, pick: i }); });
    box.append(b);
  });
  $('sitNote').textContent = (x.choices.some(c => c.cost) ? 'You have ' + money(S.cash) + '. ' : '') + 'If you have not chosen when the gates close, it will be "' + x.choices[0].label + '".';
  openSheet('sit');
}
$('sitBtn').addEventListener('click', openSit);
$('closeSit').addEventListener('click', () => { sitOff = true; closeSheet('sit'); });   // put off: its button stays by the line, and it is on Your course
function openBook() { if (!S || ended) return; openTab('build'); analytics.track('book_open', { no: S.no }); }
$('nightBuild').addEventListener('click', openBook);
/* the whole course at a glance: the day waits while you look */
function setMap(on) { overview = on; spotPick(''); document.body.classList.toggle('map', on); paused = on || document.hidden; if (!on) last = performance.now(); input.release(); track(); }
$('mapBtn').addEventListener('click', () => { if (S && !ended) { closePages(); setMap(true); } });
$('closeMap').addEventListener('click', () => { if (overview) setMap(false); });
$('view').addEventListener('pointerdown', e => { if (overview) { setMap(false); e.stopImmediatePropagation(); } }, true);

/* ---- debug tools, behind ?debug. A day that uses one is never saved. ---- */
if (DEBUG) {
  $('debug').style.display = 'block';
  for (const b of document.querySelectorAll('#debug [data-scale]')) b.addEventListener('click', () => { scale = +b.dataset.scale; });
  $('dbgCash').addEventListener('click', () => { if (S && !ended) command(S, 'cash', 100); });
  $('dbgSpawn').addEventListener('click', () => { if (S && !ended) command(S, 'spawn'); });
  $('dbgRoute').addEventListener('click', () => { showRoute = !showRoute; });
  $('dbgBot').addEventListener('click', () => { bot = bot ? null : makeBot(); });
}

/* ---- boot: straight into the day. The account's course lands behind it. ---- */
size();
if (R) R.lost(() => { $('fail').style.display = 'flex'; });
begin();
analytics.track('open', { first: analytics.first, signed: !!auth() });
last = performance.now();
requestAnimationFrame(frame);
pageBar();   // (and a step in the history from before a reload goes)
/* WHICH COURSE: this device is further along than the account, or holds another course. Nothing is replaced until the
   player picks; the one not kept is backed up (You, Older courses). */
function askWhich() {
  const q = store.asked();
  if (!q) return;
  const none = !q.account; $('whichAccount').textContent = none ? 'Start over on day 1' : 'Use my account\'s course';   // an account nobody has finished a day on has nothing to go back to
  $('whichText').textContent = 'This device has a course on day ' + (q.device + 1) + '. ' + (none ? 'Your account has no days saved yet.' : 'Your account has ' + (q.same ? 'the same course on day ' : 'a course on day ') + (q.account + 1) + '.');
  $('whichNote').textContent = (store.canSave() ? 'Keep this device\'s and it is saved to your account. ' : 'Keep this device\'s and it stays here only, not in your account. ') + (none ? 'Start over' : 'Use your account\'s') + ' and this one is backed up in You, Older courses.';
  openSheet('which');
}
/* THE ANSWER GOES INTO THE DAY. The line is covered by the home screen (or the page they signed in from), so an answer given over
   one of them was not heard until it was put away. A question that comes first already skips the home screen (fontsLater): it is
   the same whichever of the two lands first, and that is only a matter of how slow the phone and its connection are. */
function chose(useAccount) {
  const how = store.choose(useAccount); closePages(); closeSheet('which'); leaveHome();
  if (how === 'sending') { tell('Saving this course to your account.', 2600); paintAcct(); resync(true); return; }
  if (keyOf(store.course()) !== courseKey && !ended) begin();
  tell(useAccount ? 'Your account\'s course is loaded.' : 'Kept on this device, not in your account.', 2800, 'good', ALWAYS); paintAcct();
}
$('whichDevice').addEventListener('click', () => chose(false));
$('whichAccount').addEventListener('click', () => chose(true));
function resync(told) {
  if (told) asking++;
  const done = () => { if (told) asking--; };
  store.sync().then(how => {
    done();
    if (how === 'ask') { askWhich(); return; }
    /* a different course arrived (the account's): the day starts again on it */
    if (keyOf(store.course()) !== courseKey && (!ended || $('results').classList.contains('on'))) { if (!ended) begin(); }
    if (told) { news.q = news.q.filter(n => !/^Saving/.test(n.text)); if (news.now && /^Saving/.test(news.now.text)) news.now = null; tell(how === 'saved' ? 'Saved to your account.' : how === 'refused' || how === 'server' ? 'Your account\'s course is loaded.' : 'Not saved to your account yet. We will try again.', 3000, how === 'saved' ? 'good' : 'bad', ALWAYS); }
    paintAcct();
  }, done);
}
let authSeen = null;
if (window.RTG_AUTH && window.RTG_AUTH.onChange) {
  window.RTG_AUTH.onChange(s => { if (!s.resolved) return; const id = s.signedIn ? s.userId : ''; if (id === authSeen) return; authSeen = id; if (id) resync(); else paintAcct(); });
}
addEventListener('pagehide', () => { analytics.last(); keepDay(); });

/* For the checks (test/check-browser.mjs). Nothing on the page calls it. */
window.__course = {
  game: GAME, state: () => S, ctx: () => ctx, info: () => (R ? R.info() : null), store, art: R ? R.artReady : Promise.resolve(false),
  fx: R ? R.fx : null,   // the look pass's switches, and what each costs on this device (look.js)
  auto(on) { bot = on ? makeBot() : null; }, scale(n) { scale = n; },
  project(x, y, out) { return R ? R.project(x, y, out) : out; },
  readAt: () => resAt, pace: () => pace, pin: () => pin, agent: () => agent, goal: () => goal, tell, line: () => ({ text: $('goalText').textContent, kind: laidAs, now: news.now && news.now.text, waiting: news.q.map(n => n.text) }), pages: () => stack.slice(), night: () => night().map(p => ({ pid: p.pid, cost: p.it.cost, sort: p.sort })), lesson: () => led, way: to => { WAY.length = 0; return wayTo(to).map(q => [q.x, q.y]); }, mainOf: pid => leadOf(placeCard(S, ctx, pid)), best: () => { const n = nextBest(); return { staff: n.staff, fee: n.fee, pid: n.pid, kind: n.buy && n.buy.kind, id: n.buy && n.buy.id, cost: n.buy && n.buy.cost, text: n.text }; },  minSec, openPlace: pid => { paintPlace(pid); openSheet('place'); liftCam(pid); },
  portrait(seed, uniform, size, full, feel) { return R && R.portrait ? R.portrait(seed, uniform, size, full, feel) : ''; },
  /* the share card's capture, for the browser check: what the gate sign said in the picture, and after it */
  async capture() { const m = await import('./share.js?v=1'); R.capture(S, ctx, m.signFor(S.brand.name)); return R.signs(); },
  look(x, y, zoom) { lookAt = x === undefined ? null : { x, y, zoom }; },
  summary: () => ({ tier: S.tier, open: S.open.slice(), event: S.event, notes: S.notes.length, no: S.no, tick: S.tick, phase: S.phase, done: S.done, ended, staff: Object.keys(S.staff), levels: S.levels, cash: S.cash, goal: goal && goal.text, mode: S.player.mode, fps })
};
