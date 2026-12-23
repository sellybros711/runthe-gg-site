/* Run The Pub: the loop, the HUD, the overlays and the cards.
 *
 * The sim runs on a fixed tick; this file turns taps into commands, draws
 * through render.js, and lays the HTML overlays (station tiles, patrons'
 * bubbles and buzz tags, floats) over the 3D room. Every number a player
 * reads comes from the state or from CONFIG.
 *
 * After hours, Decorate opens the catalog: the room (a longer bar, a wider
 * room, the patio, hires), seats, floor pieces, wall pieces, and the look of
 * every surface. A floor piece follows your finger as a ghost, green where it
 * fits; a wall piece goes on a wall spot. Everything is a sim command.
 *
 * ?debug shows the frame rate and draw calls. ?lite starts in the lighter look, ?shine never leaves the full one.
 * window.__bar is for the checks. */
import { CONFIG, GAME } from './config.js?v=57';
import { canPlace, canHang, canSpot, placeOf, vibeOf } from './map.js?v=28';
import { weatherOf, finishOf, isAway, giftOf, giftPiece, nextStep, chapNow, pieceLevel, levelCost, levelBlock, levelTier, newBar, upgradeBar, resume, midSum, startNight, step, endNight, makeCtx, command, goalOf, clockOf, stageOf, stationOpen, cashNow, padAt, upgradeList, ownsStyle, itemUnlocked, liveMap, cashSeat, chapterName, nextChapter, menuOf, lineOpen, route, rentOf, rentNight, chapterLabel, choiceOf, askMet, happyNow, priceOf, fightMarker, dayName, eventsFor, unlockInfo, bigNightOn, vibeProfile, needsOf, messCovered, ownsWear, recipeOf, glassFor, rackSize, glassSpace, crewStats, wageOf, onMenu, groupOf, groupLines, wellOf, traySize, partOf, nextIng, covers, isFood, agentIn, jobOf, slotFor, priceGroup, priceGroupsOpen, usualUp, heartsOf, toNextHeart, visitMax, usualOf, coastersFor, dueOn } from './sim.js?v=63';
import { tomorrowOf } from './tomorrow.js?v=7';
import { drinkArt, ingArt, stationArt, glassArt, keepArt, coasterArt, coasterKind, heartArt } from './icons.js?v=4';
import { makeBot } from './bot.js?v=61';
import { createStore } from './store.js?v=56';
import { createRenderer, wearOpts } from './render.js?v=116';
import { isLate, newModels, loadNew } from './room.js?v=61';
import { createSound } from './sound.js?v=12';
import { buzz, coins, slide, sparkle, countTo, reveal, veil, isCalm } from './juice.js?v=1';

const $ = (id) => document.getElementById(id);
const DEBUG = /[?&]debug\b/.test(location.search);
/* signed in through the site's shared account (/arcade/auth.js): the store files each night to the account */
const auth = () => { const a = window.RTG_AUTH, s = a && a.state ? a.state() : null; return s && s.signedIn ? { token: a.token(), userId: s.userId } : null; };
/* THREE PUBS (the owner, 2026-12-03): signed in, a player keeps up to CONFIG.saves.slots pubs. The one in play is
   remembered on this device; a guest always plays slot 1. */
const SLOT_KEY = 'rtbar.slot';
function savedSlot() { try { const n = +localStorage.getItem(SLOT_KEY); return n >= 1 && n <= CONFIG.saves.slots ? n : 1; } catch (_) { return 1; } }
let slot = window.RTG_AUTH ? savedSlot() : 1;
let store = createStore({ cfg: CONFIG, auth, slot });
let bar = store.bar(), debugPlay = false;
/* THE ACCOUNT LINE in the menu: who is playing, and whether the bar is saved */
function paintAcct(note) {
  const el = $('acct'); if (!el) return;
  const a = window.RTG_AUTH, s = a && a.state ? a.state() : null, n = store.pending(), held = store.held();
  const line = s && s.signedIn
    ? 'Signed in' + (s.name ? ' as ' + s.name : '') + '. ' + (n ? (held ? n + (n === 1 ? ' night is' : ' nights are') + ' waiting to save. We will try again next time.' : 'Saving ' + n + (n === 1 ? ' night' : ' nights') + '.') : 'Your pub is saved to your account.')
    : 'Playing as a guest. Your pub is saved on this device. Sign in to keep it on any phone.';
  el.textContent = note || line;
  const b = $('signBtn'); if (b) b.style.display = s && s.signedIn ? 'none' : '';
  /* a bar further on than this one is still on this phone (an older save, or one set aside): offer it back */
  const o = store.older(), ob = $('olderBtn');
  if (ob) { ob.style.display = o ? '' : 'none'; if (o) ob.textContent = 'Bring back your pub from night ' + o.night; }
}
/* a night was filed (or kept): the server's bar is the bar, so a new night that has not started plays on it */
function took() {
  const sb = store.bar();
  if (sb !== bar && S && S.phase === 'open' && !S.iced && sb.night === bar.night) { bar = sb; begin(); }
  paintAcct();
}
/* TWO BARS: the account's is behind this phone's. Nothing is swapped until the player picks. */
function showChoose(fromMenu) {
  const c = store.conflict(), el = $('choose');
  if (!c) { el.classList.remove('on'); return; }
  const line = (b) => 'Night ' + b.night + ' · ' + money(b.cash) + (b.name ? ' · ' + b.name : '');
  const signed = !!auth();
  $('choose').querySelector('h2').textContent = fromMenu ? 'An earlier bar' : 'Two bars found';
  $('choose').querySelector('p').textContent = fromMenu ? 'This phone kept a pub that got further than this one.' : 'This phone has a pub your account does not. Which one do you keep?';
  $('chooseBtns').innerHTML = '<button class="btn" data-keep="mine"><span>' + (fromMenu ? 'Bring it back' : 'Keep this phone\'s bar') + '</span><small>' + line(c.mine) + '</small></button>' +
    '<button class="btn ghost" data-keep="server"><span>' + (fromMenu ? 'Keep the one I am playing' : signed ? 'Use my account\'s bar' : 'Keep the one I am playing') + '</span><small>' + line(c.server) + '</small></button>';
  endRest(); el.classList.add('on'); paused = true;
}
$('olderBtn').addEventListener('click', () => { if (store.offerOlder()) { $('menu').classList.remove('on'); $('scrim').classList.remove('on'); showChoose(true); } });
$('chooseBtns').addEventListener('click', async (e) => {
  const b = e.target.closest('[data-keep]'); if (!b) return;
  for (const x of $('chooseBtns').querySelectorAll('button')) x.disabled = true;
  const got = await store.choose(b.dataset.keep);
  if (!got) { for (const x of $('chooseBtns').querySelectorAll('button')) x.disabled = false; paintAcct('Could not reach your account. Try again in a minute.'); return; }
  $('choose').classList.remove('on'); paused = false;
  bar = got; begin(); restBack(); paintAcct();
});
/* THE PIECES THAT COME LATER (`pieces2.js`). `lateIn` is done once this pub's are here: at once if it has none, or after `ms` if the
   network will not give them up. The loading screen waits on it, and so does a pub that arrives from the account. */
const hasLate = (b) => !!(b && b.layout && Array.isArray(b.layout.items) && b.layout.items.some(o => isLate(CONFIG.items[o.id])));
const lateIn = (b, ms) => !hasLate(b) || newModels() ? Promise.resolve() : Promise.race([loadNew(), new Promise((ok) => setTimeout(ok, ms))]);
let lateOk = false;
function resync() {
  /* the account's pub may have a piece whose model is not here yet: it comes first, so nothing pops in */
  store.sync().then((res) => lateIn(store.bar(), 5000).then(() => res)).then((res) => {
    if (res === 'choose') { openingDecided = true; holdOpen = false; showChoose(); paintAcct(); return; }   // two bars: not a new player
    const sb = store.bar();
    /* a different bar arrived (the account's): a night not started yet begins again on it */
    /* or the account holds this night further on than this phone does (played on another phone): pick it up */
    const came = store.midArrived();
    if ((sb !== bar || came) && (!S || (S.phase === 'open' && !S.iced))) { bar = sb; begin(); restBack(); }
    bankGifts();   // a gift this pub is owed, when the night under way was kept
    paintAcct(); decideOpening(); paintHome();
  }).catch(() => { openingDecided = true; holdOpen = false; });
}
let ctx, S, bot = null, botAll = false, scale = 1, settleFrames = 0;

const ICON = {
  ice: () => '<svg viewBox="0 0 24 24"><rect x="4" y="9" width="7" height="7" rx="1.5" fill="#dff3ff" stroke="#fff" stroke-width="1.2"/><rect x="12" y="6" width="7" height="7" rx="1.5" fill="#bfe6ff" stroke="#fff" stroke-width="1.2"/><rect x="11" y="13.5" width="7" height="7" rx="1.5" fill="#cfeeff" stroke="#fff" stroke-width="1.2"/></svg>',
  phone: () => '<svg viewBox="0 0 24 24"><path d="M7 3h4l1.5 4.5-2.5 1.5a11 11 0 0 0 5 5l1.5-2.5L21 13v4a2 2 0 0 1-2 2A16 16 0 0 1 5 5a2 2 0 0 1 2-2z" fill="#ffcf7a"/></svg>',
  sign: () => '<svg viewBox="0 0 24 24"><rect x="3" y="7" width="18" height="10" rx="3" fill="none" stroke="#5fe0ff" stroke-width="2"/><path d="M8 3l4 4 4-4" fill="none" stroke="#fff3df" stroke-width="1.6"/></svg>',
  cash: () => '<svg viewBox="0 0 24 24"><rect x="3" y="6" width="18" height="12" rx="2" fill="#5fd38a"/><circle cx="12" cy="12" r="3" fill="#1f5a34"/></svg>',
  kitchen: () => '<svg viewBox="0 0 24 24"><path d="M4 16a8 8 0 0 1 16 0z" fill="#e0b050"/><rect x="3" y="16" width="18" height="2.4" rx="1" fill="#c7ccd1"/><circle cx="12" cy="7" r="1.6" fill="#e0b050"/></svg>',
  washer: () => '<svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="16" rx="2.5" fill="#8a9298"/><circle cx="12" cy="12.5" r="5" fill="#3a5a6a" stroke="#dfeef0" stroke-width="1.5"/><path d="M9.5 12.5a2.5 2.5 0 0 1 5 0" fill="none" stroke="#bfe6ff" stroke-width="1.4"/><rect x="6" y="5.5" width="4" height="1.6" rx=".8" fill="#5fd38a"/></svg>',
  empties: () => '<svg viewBox="0 0 24 24"><path d="M3.5 7h7l-1 13h-5z" fill="rgba(255,243,223,.18)" stroke="#fff3df" stroke-width="1.5" stroke-linejoin="round"/><path d="M13 5h7.5l-1.2 15h-5.1z" fill="rgba(255,243,223,.18)" stroke="#fff3df" stroke-width="1.5" stroke-linejoin="round"/><path d="M5 17h4M14.5 17h4.5" stroke="#f2c14e" stroke-width="1.4" opacity=".7"/></svg>',
  hand: () => '<svg viewBox="0 0 24 24"><path d="M8 21c-2.2-1.6-3.4-4-3.6-6.6L4 10.5a1.3 1.3 0 0 1 2.5-.4l1 3.2V4.6a1.4 1.4 0 0 1 2.8 0V11V3.4a1.4 1.4 0 0 1 2.8 0V11V4.4a1.4 1.4 0 0 1 2.8 0V11.5V7a1.4 1.4 0 0 1 2.8 0v7.3c0 3-1.3 5.3-3.4 6.7z" fill="#ffd9a8" stroke="#fff3df" stroke-width="1.1" stroke-linejoin="round"/></svg>',
  cab: () => '<svg viewBox="0 0 24 24"><path d="M5 11l2-5h10l2 5" fill="#ffd24a"/><rect x="3" y="11" width="18" height="6" rx="2" fill="#ffd24a"/><circle cx="7.5" cy="17.5" r="2" fill="#222"/><circle cx="16.5" cy="17.5" r="2" fill="#222"/><rect x="10" y="3" width="4" height="2.5" rx=".6" fill="#ffd24a"/></svg>',
};
/* every drink and dish has its own picture (icons.js) */
const drinkIcon = (d) => d === 'empties' ? ICON.empties() : drinkArt(CONFIG, d);
const STAGE_COL = { chatty: 'var(--ok)', loud: 'var(--warn)', sloppy: 'var(--hot)', done: 'var(--bad)' };
const STAGE_WORD = { fresh: '', chatty: 'Chatty', loud: 'Loud', sloppy: 'Sloppy', done: 'Done' };
const money = (n) => '$' + n;
const money2 = (n) => '$' + n.toFixed(2);
/* MOOD FACES (the owner, 2026-12-09, picking it from a list of ideas: "4,5, and 2 for sure"). How long a guest will go on
   waiting is a small face on the chip they already have, not a ring that drains: smiling, flat, tense, scowling. The
   chip's border takes the face's colour. A table's face is its least patient guest; the door's is its least patient party. */
const MOOD_COL = ['var(--ok)', 'var(--warn)', 'var(--hot)', 'var(--bad)'], MOOD_SAY = ['', 'waiting', 'getting impatient', 'about to walk out'];
const moodOf = (f) => f > 0.66 ? 0 : f > 0.4 ? 1 : f > 0.18 ? 2 : 3;
const MOOD_MOUTH = ['M7.6 13.8Q12 18.8 16.4 13.8', 'M8 15.4Q12 17 16 15.4', 'M8.2 16.2H15.8', 'M8 17.6Q12 13.4 16 17.6'];
const moodFace = (m) => '<svg class="mood m' + m + '" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10.6" fill="' + MOOD_COL[m] + '" stroke="#24160f" stroke-width="1.6"/>'
  + '<circle cx="8.6" cy="10" r="1.55" fill="#24160f"/><circle cx="15.4" cy="10" r="1.55" fill="#24160f"/>'
  + (m === 3 ? '<path d="M6.2 6.6L10.2 8.4M17.8 6.6L13.8 8.4" stroke="#24160f" stroke-width="1.7" stroke-linecap="round" fill="none"/>' : '')
  + '<path d="' + MOOD_MOUTH[m] + '" stroke="#24160f" stroke-width="1.8" stroke-linecap="round" fill="none"/></svg>';
/* THE RACK over the tray: a small glass and a number for each kind of clean glass tonight's menu takes, red when it
   is about to run out, and the empties in hand */
function rackHtml() {
  if (!S || !S.clean) return '';
  const used = [];
  for (const id in ctx.map.stations) { const st = ctx.map.stations[id], g = st.drink && stationOpen(ctx, id) && glassFor(CONFIG, CONFIG.drinks[st.drink]); if (g && !used.includes(g)) used.push(g); }
  let h = used.map(g => { const n = S.clean[g], R = CONFIG.glasses.racks[g]; return '<span class="gl' + (n <= 0 ? ' low out' : n <= 2 ? ' low' : '') + '" title="' + n + ' clean ' + R.name + '">' + glassArt(g) + '<b>' + n + '</b></span>'; }).join('');
  const held = S.player.dirty.length;
  if (held) h += '<span class="gl held" title="' + held + ' empties in hand">' + ICON.empties() + '<b>' + held + '</b></span>';
  return h;
}
const VIBE_WORD = { sports: 'Sports', dive: 'Dive', lounge: 'Lounge', pub: 'Pub', party: 'Party', wine: 'Wine', cocktail: 'Cocktail' };
/* a checklist: what a thing needs, each line ticked or crossed */
const checklist = (list) => '<span class="needs">' + list.map(n => '<i class="' + (n.ok ? 'ok' : 'no') + '">' + (n.ok ? '&#10003; ' : '&#10007; ') + n.label + '</i>').join('') + '</span>';

const sound = createSound();
const renderer = createRenderer($('view'), { cfg: CONFIG, upgrades: upgradeList(CONFIG) });
/* tell the camera what the HUD covers: the top bar, the stations when they are a column on the right, the goal line */
function fitHud() {
  const r = rail.getBoundingClientRect(), col = r.width > 0 && r.left > innerWidth * 0.5 && r.height > r.width, t = $('top').getBoundingClientRect();
  renderer.front(deco.front());
  /* an upgrade's card or the pause card docked on the right of a sideways phone: the room is framed in what it leaves free */
  const pc = rest && rest.k === 'card' ? $('restCard') : $('padCard'), docked = pc.classList.contains('on') && innerHeight < 520 && innerWidth > innerHeight;
  renderer.inset(0, docked ? Math.round(pc.offsetWidth + 14) : col ? Math.round(innerWidth - r.left + 6) : 0, Math.round(Math.max(0, t.bottom)), innerHeight < 520 ? 44 : 60);
  /* the pour panel: the glass is framed in what it leaves free (beside it on a wide screen, above it on a tall one) */
  const pr = $('pour');
  if (pr.classList.contains('on')) {
    const W = innerWidth, H = innerHeight, top = Math.max(0, t.bottom) / H;
    if (getComputedStyle(pr).position === 'fixed' && pr.getBoundingClientRect().left > W * 0.3) renderer.povFrame([0, top, pr.getBoundingClientRect().left / W, 1 - 50 / H]);
    else { const rc = $('recipeCard').getBoundingClientRect(), hd = $('pourHead').getBoundingClientRect(), pk = $('picks').getBoundingClientRect(); renderer.povFrame([0, Math.max(hd.bottom, rc.height ? rc.bottom : 0) / H, 1, (pk.height ? pk.top : $('hold').getBoundingClientRect().top) / H]); }
  }
}
addEventListener('resize', () => { renderer.resize(); fitHud(); });
setInterval(fitHud, 300);

/* ---------------------------------------------------------------- a night */
let seen = 0;
/* keeping the night in progress: every few seconds, and whenever the page is hidden or closed */
let midTick = 0, midAt = 0;
function keepMid() {
  if (!S || S.done || S.tick === midTick) return;
  midTick = S.tick;
  if (S.phase === 'open' && !S.log.length) return;
  store.keepMid(S.tick, S.log, midSum(S));
}
/* and it goes to the account when the page comes to rest (store.sendMid): hidden, closed, or the night card up */
addEventListener('pagehide', () => { keepMid(); store.sendMid(true); });
document.addEventListener('visibilitychange', () => { if (document.hidden) { keepMid(); store.sendMid(true); } });
function begin() {
  ctx = makeCtx(bar, CONFIG);
  S = startNight(bar, CONFIG);
  /* a night left part way through (a refresh, a closed tab) picks up where it was */
  let back = false;
  const m = store.mid();
  /* The night played again from its commands IS the night: it is what the server will play too. So it is taken whenever
     it can be played to that tick, even when a number in the game changed since and the take lands a little different.
     Only a log that cannot be played (out of order, or a night that ended) starts the night fresh. */
  if (m) { const r = resume(bar, m.log, m.tick, CONFIG); if (r) { S = r.S; ctx = r.ctx; back = true; } else store.dropMid(); }
  midTick = S.tick;
  seen = 0; fxLater.length = 0; toasts.length = 0; toastOn = null; toastT = 0; $('won').classList.remove('on'); for (const f of S.fx) seen = Math.max(seen, f.n);
  closeCards(); endRest(); deco.close(); document.body.classList.remove('after');
  $('nightLabel').textContent = 'Night ' + S.no;
  labelTiles(ctx.map);
  vis = null;
  settleFrames = 2;
  store.keep(bar);
  bankGifts();   // before the look below: a piece from a gift has to be yours to be worn
  /* what the player changed on the home screen for this night, kept through a refresh */
  const pre = store.pre();
  if (pre.length && !back) { for (const c of pre) command(S, ...c); step(S, ctx); }
  if (movie && bar.night > 1) endMovie();   // the account's bar came in, further on: no opening for it
}

/* THE DAILY GIFT GOES IN THE NIGHT, as a command, so the server plays it too (it checks each against its own record). What the
   pub is owed comes from the store, and is owed until a filed night has it: a refresh, a night started over or another phone
   puts it in again. On the home nothing steps the night, so one step takes it in. Returns the commands it sent. */
function bankGifts() {
  if (!S || S.done) return [];
  const owed = store.owed(S.gift.n, S.layout.owned);
  for (const [, n, cash, happy, item] of owed) command(S, 'gift', n, cash, happy, item);
  if (owed.length && (homeOn || S.phase === 'open')) step(S, ctx);
  return owed;
}

/* ---------------------------------------------------------------- the overlays */
const over = $('over'), rail = $('rail');
const tiles = {};
/* THE RAIL: one button a station (the owner, 2026-12-07). A pouring station is a group of lines (config
   `menu.groups`): the button walks you there, and you pick what to pour once you are at it. */
const GROUPS = CONFIG.menu.groups;
const RAIL = ['ice', 'wash', 'pass', 'taps', 'cocktails', 'shots', 'rail', 'sink', 'shelf', 'fridge', 'phone', 'sign'];
/* still owed from the tray: guests whose order you took, less what is already poured */
const owedOf = (dk) => Math.max(0, S.patrons.filter(p => p.seat >= 0 && p.state === 'want' && p.taken && p.want === dk && !S.staff.some(V => covers(ctx, V, p))).length - S.player.tray.filter(c => c.d === dk).length);
/* the line to walk to at a station: the one most owed, else its first */
function lineFor(g) {
  const ls = groupLines(ctx, g); let best = ls[0], n = 0;
  for (const id of ls) { const k = owedOf(ctx.map.stations[id].drink); if (k > n) { n = k; best = id; } }
  return best;
}
for (const id of RAIL) {
  const b = document.createElement('button');
  b.className = 'tile glass';
  b.addEventListener('click', (e) => { e.stopPropagation(); hideCut(); const to = GROUPS[id] ? lineFor(id) : id; if (to) command(S, 'then', 'st', to); });
  rail.appendChild(b); tiles[id] = b;
}
/* a tile says what its station pours tonight: the menu can change between nights */
function labelTiles(map) {
  for (const id in tiles) {
    const b = tiles[id], G = GROUPS[id], s = map.stations[id];
    const drinks = G ? groupLines(ctx, id).map(l => CONFIG.drinks[map.stations[l].drink]) : [];
    const label = G ? G.name : s.label, key = id + drinks.map(D => D.name).join();
    if (b.dataset.key === key) continue;
    b.dataset.key = key;
    b.setAttribute('aria-label', label);
    const icon = G ? stationArt(id) : id === 'ice' ? ICON.ice() : id === 'wash' ? ICON.washer() : id === 'phone' ? ICON.phone() : id === 'sign' ? ICON.sign() : id === 'pass' ? ICON.kitchen() : drinkIcon(s.drink);
    /* a phone shows the station's name; the side panel on a wide screen also says what it pours */
    const short = id === 'wash' ? 'Washer' : label;
    const sub = G ? '<small class="sub">' + drinks.map(D => D.short || D.name).join(' · ') + '</small>' : '';
    b.innerHTML = icon + '<span class="nm">' + short + '</span><span class="fn">' + label + sub + '</span><i class="badge"></i>';
  }
}
const pats = new Map(), messEls = [];
/* the edge chips: patrons waiting off the side of the screen; a tap pans there */
/* off the screen: past either side, or (a room taller than a sideways phone) above or below it. `edgeAt` is where the
   first such guest on each side is, so a tap on the chip looks right at them */
const edgeAt = [null, null];
const offScreen = (pt) => pt.x < 24 || pt.x > innerWidth - 24 || pt.y < 34 || pt.y > innerHeight - 34;
const edgeOf = (pt, x, y) => { const i = pt.x < 24 ? 0 : pt.x > innerWidth - 24 ? 1 : pt.x < innerWidth / 2 ? 0 : 1; if (!edgeAt[i]) edgeAt[i] = [x, y]; return i; };
const edgeEls = [0, 1].map(i => { const b = document.createElement('button'); b.className = 'edgechip glass ' + (i ? 'r' : 'l'); b.style.display = 'none'; b.addEventListener('click', (e) => { e.stopPropagation(); if (edgeAt[i]) renderer.look(edgeAt[i][0], edgeAt[i][1]); else renderer.pan(i ? -innerWidth * 0.6 : innerWidth * 0.6); }); document.body.appendChild(b); return b; });
function patEl(p) {
  let o = pats.get(p.id);
  if (o) return o;
  const el = document.createElement('div'); el.className = 'pat';
  const bub = document.createElement('button'); bub.className = 'bub';
  const tag = document.createElement('button'); tag.className = 'tag';
  el.append(bub, tag); over.appendChild(el);
  bub.addEventListener('click', (e) => { e.stopPropagation(); hideCut(); const q = S.patrons.find(x => x.id === p.id); if (q) tapGuest(q); });
  tag.addEventListener('click', (e) => { e.stopPropagation(); const q = S.patrons.find(x => x.id === p.id); if (q && q.seat >= 0) showCut(p.id, tag); });
  o = { el, bub, tag, key: '' };
  pats.set(p.id, o);
  return o;
}
/* A TAP ON A GUEST. A regular who knows you and wants the usual is one tap: you go and pour it, and it is walked over. */
function tapGuest(p) { if (usualUp(p) && ctx.seats[p.seat] && ctx.seats[p.seat].kind === 'stool') command(S, 'then', 'u', p.id); else command(S, 'then', 'p', p.id, p.state === 'ride' ? 'cab' : null); }
/* a regular's hearts beside their name */
const heartTag = (p) => p.who ? '<u class="hn">' + heartArt(true) + (p.hearts || 0) + '</u>' : '';
let cutFor = 0;
function showCut(id, near) {
  const r = near.getBoundingClientRect(), m = $('cutMenu');
  cutFor = id; m.classList.add('on');
  m.style.left = Math.max(8, Math.min(innerWidth - 140, r.left)) + 'px'; m.style.top = (r.bottom + 6) + 'px';
}
function hideCut() { $('cutMenu').classList.remove('on'); cutFor = 0; }
$('cutBtn').addEventListener('click', (e) => { e.stopPropagation(); if (cutFor) command(S, 'use', 'p', cutFor, 'cutoff'); hideCut(); });

const tblEls = new Map();
const pt = { x: 0, y: 0, on: true };
/* NO TWO CHIPS OVERLAP (the owner, 2026-12-09: "The biggest issue I have with the game right now is that the buttons to
   interact with each guest are overlapping"). Every chip over the room this frame is listed with where it was placed
   (`chips`: the element, its anchor on screen, and whether it must not move). Any two whose drawn chips touch are pushed
   apart, along whichever way is shorter, a few times over. The push is the CSS `translate` property, which sits beside
   the `transform` that places the chip, so nothing here animates a placed element. */
const chips = [];
function spread() {
  const B = chips.map(([el, x, y, pin]) => { const w = el.offsetWidth - 6, h = el.offsetHeight - 6; return { el, x, y: y - h / 2 - 3, w, h, pin, dx: 0, dy: 0 }; });
  for (let pass = 0; pass < 6; pass++) {
    let moved = false;
    for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) {
      const a = B[i], b = B[j], ex = a.x + a.dx - b.x - b.dx, ey = a.y + a.dy - b.y - b.dy;
      const ox = (a.w + b.w) / 2 - Math.abs(ex), oy = (a.h + b.h) / 2 - Math.abs(ey);
      if (ox <= 0 || oy <= 0) continue;
      moved = true;
      const fa = a.pin ? 0 : b.pin ? 1 : 0.5, fb = b.pin ? 0 : a.pin ? 1 : 0.5;
      if (ox < oy) { const d = (ex > 0 || (ex === 0 && i < j) ? 1 : -1) * ox; a.dx += d * fa; b.dx -= d * fb; }
      else { const d = (ey > 0 || (ey === 0 && i < j) ? 1 : -1) * oy; a.dy += d * fa; b.dy -= d * fb; }
    }
    if (!moved) break;
  }
  for (const b of B) { const t = b.dx || b.dy ? Math.round(b.dx) + 'px ' + Math.round(b.dy) + 'px' : ''; if (b.el.style.translate !== t) b.el.style.translate = t; }
}
/* where each piece you can upgrade stands, for its star: [x, y, height] on the floor plan, or null if the pub has none */
let goWas = false, shopTick = 0;
let lvPick = null, shopPick = null, lvQuiet = 0, lvHold = null, lvFrames = 0;   // what the shop's list picked: a piece to level, an upgrade to build
const lvEls = {};
let spotEl = null;
const LV_COL = ['#8a7d70', '#c98a4a', '#cfd5da', '#f0c24a', '#ffd76a', '#ff9de0'];
const LV_STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2.6l2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17l-5.7 3.1 1.2-6.4L2.8 9.3l6.4-.8z"/></svg>';
const PAD_SPOT = { offsetWidth: 68, offsetHeight: 68, style: {} };
function lvAt(id) {
  const m = ctx.map, c = m.counter, st = m.stations, mid = (c.y0 + c.y1) / 2;
  switch (id) {
    case 'stools': { const ss = ctx.seats.filter(x => x.kind === 'stool'), s0 = ss[ss.length >> 1]; return s0 ? [s0.x, s0.y, 1.3] : m.stools.length ? [m.stoolX, m.stools[m.stools.length >> 1], 1.3] : null; }
    case 'bartop': return [(c.x0 + c.x1) / 2, mid + 1.6, 1.5];
    case 'taps': return [c.x0 + 0.2, st.tap0.y, 2.0];
    case 'shelf': return [0.3, mid - 1.5, 2.6];
    case 'lamps': return [2.5, m.barExt ? 6.4 : 8.0, 3.2];
    case 'tables': { const t = ctx.seats.find(x => x.table); return t ? [(t.mid || [t.x, t.y])[0], (t.mid || [t.x, t.y])[1], 1.4] : null; }
    case 'floor': return [m.doorIn[0] + 1.2, 4.2, 0.2];
    case 'door': return [m.doorIn[0] - 1.9, 0.55, 3.6];
    case 'open': return [m.doorIn[0], -0.05, 3.4];
    case 'washer': return [c.x0 + 0.3, st.wash.y, 1.5];
    case 'jukebox': return [m.pads.jukebox.x, m.pads.jukebox.y, 2.0];
    case 'tv': return [m.pads.tv.x, m.pads.tv.y, 2.8];
    case 'pass': return [m.pads.kitchen.x, m.pads.kitchen.y, 2.2];
  }
  return null;
}
function place(el, x, y, h, how) {
  renderer.project(x, y, h, pt);
  const edge = pt.x < 30 || pt.x > innerWidth - 30;
  pt.x = Math.max(30, Math.min(innerWidth - 30, pt.x));
  el.style.transform = 'translate(' + Math.round(pt.x) + 'px,' + Math.round(pt.y) + 'px) ' + (how || 'translate(-50%,-100%)');
  el.classList.toggle('edge', edge);
  return pt;
}
function floatAt(x, y, h, text, cls) {
  renderer.project(x, y, h, pt);
  const el = document.createElement('div'); el.className = 'float ' + (cls || ''); el.textContent = text;
  el.style.left = Math.round(Math.max(40, Math.min(innerWidth - 40, pt.x))) + 'px'; el.style.top = Math.round(pt.y) + 'px';
  over.appendChild(el); setTimeout(() => el.remove(), 2500);
}

const WX_SAY = { rain: 'Rain tonight', snow: 'Snow tonight' };
/* on a wet night some of the goodnights are about it */
const BYE_WX = { rain: ['Stay dry, boss.', 'Good night to be inside.', 'Still coming down out there.'], snow: ['Mind the ice, boss.', 'Warmest room in town.', 'Wish me luck out there.'] };
const BYE = ['Night, boss.', 'See you tomorrow.', 'Good pour tonight.', 'Same time tomorrow?', 'Best seat in town.', 'Thanks for the drink.', 'Tell Earl I said hi.'], BYE_MAX = 4, byeState = new Map();
let byeNo = 0, byeN = 0;
const fxLater = [];
const drinkByName = {}; for (const id in CONFIG.drinks) drinkByName[CONFIG.drinks[id].name] = id;
const gl = { x: 0, y: 0 };   // where a guest is drawn this frame (render.js glides between ticks)
function drawOverlays() {
  const pov = renderer.pov() > 0.15;
  document.body.classList.toggle('pov', pov);
  const service = S.phase === 'service' || S.phase === 'last' || S.phase === 'closing';
  const g = goalOf(S, ctx);
  for (const id in tiles) {
    const t = tiles[id], G = GROUPS[id];
    const show = !pov && (G ? groupLines(ctx, id).length > 0 : stationOpen(ctx, id)) && (S.phase === 'open' ? (id === 'ice' || id === 'sign') : service && id !== 'ice' && id !== 'sign');
    /* the station rail: fixed down the left edge, in the bar's order north to south */
    t.style.display = show ? '' : 'none';
    if (!show) continue;
    t.classList.toggle('hot', g.k === 'st' && (g.id === id || (!!G && G.lines.includes(g.id))));
    /* a pouring station counts the drinks still owed from it */
    if (G) { let n = 0; for (const l of groupLines(ctx, id)) n += owedOf(ctx.map.stations[l].drink); const bd = t.querySelector('.badge'); bd.textContent = n ? String(n) : ''; bd.classList.toggle('up', n > 0); }
    if (id === 'pass') { const n = S.kitchen.filter(k => k.ready).length, c = S.kitchen.length; const bd = t.querySelector('.badge'); bd.textContent = n ? n + ' up' : c ? c + ' on' : ''; bd.classList.toggle('up', n > 0); }
    /* the washer: a clean rack waiting, the seconds left on a cycle, or the empties in its bin */
    if (id === 'wash' && S.washer) { const W = S.washer, bd = t.querySelector('.badge'); bd.textContent = W.ready ? 'Clean' : W.t > 0 ? Math.ceil(W.t) + 's' : S.bin.length ? S.bin.length + ' in' : ''; bd.classList.toggle('up', W.ready); }
  }
  const live = new Set(), edges = [0, 0], tbls = new Map();
  chips.length = 0;
  edgeAt[0] = edgeAt[1] = null;
  for (const p of S.patrons) {
    live.add(p.id);
    const o = patEl(p), stage = stageOf(CONFIG, p.buzz);
    /* A GOODNIGHT on the way out, from a few happy guests a night. Drawing only: the sim never hears it. */
    if (byeNo !== S.no) { byeNo = S.no; byeN = 0; byeState.clear(); }
    { const was = byeState.get(p.id);
      if (was !== p.state) { byeState.set(p.id, p.state);
        if (p.state === 'out' && was && was !== 'in' && p.lastDrink && !pov && byeN < BYE_MAX && (p.id + S.no) % 3 === 0 && stage !== 'done' && stage !== 'sloppy' && !S.fx.some(f => f.id === p.id && f.k === 'say' && S.tick - f.tick < 40)) { byeN++; const wxl = BYE_WX[weatherOf(CONFIG, S.no, S.seed)], line = wxl && byeN % 2 ? wxl[(p.id + S.no) % wxl.length] : BYE[(p.id * 5 + S.no) % BYE.length]; floatAt(p.x + 0.3, p.y, 2.6, line, 'say'); } } }
    const seat = p.seat >= 0 ? ctx.seats[p.seat] : null;
    /* AT A TABLE the order and the drinks owed are the table's: one chip for all of it (below), none a guest */
    const tbl = seat && seat.table && p.state === 'want' ? seat.table : 0;
    if (tbl) { let T = tbls.get(tbl); if (!T) tbls.set(tbl, T = { ps: [], seat }); T.ps.push(p); }
    const mood = p.state === 'want' ? moodOf(Math.max(0, p.pat / p.patMax)) : -1;
    const key = p.state + '|' + (p.want || '') + '|' + !!p.taken + '|' + stage + '|' + pov + '|' + tbl + '|' + mood;
    if (key !== o.key) {
      o.key = key;
      o.bub.className = 'bub glass';
      o.bub.style.display = ''; o.bub.removeAttribute('aria-label');
      if (tbl) o.bub.style.display = 'none';
      else if (p.state === 'want' && !p.taken) { o.bub.classList.add('wave', 'solo'); o.bub.setAttribute('aria-label', 'Ready to order' + (mood ? ', ' + MOOD_SAY[mood] : '')); o.bub.innerHTML = ICON.hand() + moodFace(mood); }
      else if (p.state === 'want') { o.bub.setAttribute('aria-label', 'Wants ' + CONFIG.drinks[p.want].name + (mood ? ', ' + MOOD_SAY[mood] : '')); const us = usualUp(p); o.bub.classList.toggle('usual', us); if (us) o.bub.setAttribute('aria-label', p.name + ' wants the usual: ' + CONFIG.drinks[p.want].name + '. One tap' + (mood ? ', ' + MOOD_SAY[mood] : '')); o.bub.innerHTML = drinkIcon(p.want) + '<span>' + CONFIG.drinks[p.want].name + '</span>' + moodFace(mood) + (us ? '<em class="ub">' + heartArt(true) + 'Usual</em>' : ''); }
      if (p.state === 'want') { o.bub.style.setProperty('--p', '1'); o.bub.style.setProperty('--ring', MOOD_COL[mood]); }
      else if (p.state === 'trouble') { renderer.look(p.x, p.y); o.bub.classList.add('trouble'); o.bub.innerHTML = '<b class="bang">!</b><span>Trouble</span>'; }
      else if (p.state === 'ride' || p.state === 'cab') { o.bub.classList.add('ride'); o.bub.innerHTML = ICON.cab() + '<span>' + (p.state === 'cab' ? 'Cab coming' : 'Needs a ride') + '</span>'; }
      else o.bub.style.display = 'none';
      o.tag.style.setProperty('--c', STAGE_COL[stage] || '#8a7d70');
      o.tag.innerHTML = '<b>' + p.name + '</b>' + heartTag(p) + (STAGE_WORD[stage] ? '<em>' + STAGE_WORD[stage] + '</em>' : '');
      /* a guest with a bubble up needs no name beside it, until the drink shows: then the tag is back, and opens Cut off */
      o.el.classList.toggle('quiet', o.bub.style.display !== 'none' && !STAGE_WORD[stage] && p.state !== 'ride' && p.state !== 'cab' && p.state !== 'trouble');
      o.el.style.display = pov || p.state === 'in' || p.state === 'out' ? 'none' : '';
      /* trouble and a ride home draw over every other bubble, so a tap on them never lands on a neighbour */
      o.el.classList.toggle('urgent', p.state === 'trouble' || p.state === 'ride');
    }
    if (pov) continue;
    if (p.state === 'trouble') o.bub.style.setProperty('--p', Math.max(0, p.t / CONFIG.trouble.fuseS).toFixed(3));
    if (p.state === 'cab') o.bub.style.setProperty('--p', Math.max(0, p.t / CONFIG.ride.cabS).toFixed(3));
    o.bub.classList.toggle('hot', g.k === 'p' && g.id === p.id);
    /* tapped to do next: a ring says the tap was heard */
    { const Pq = S.player, qd = (Pq.task && (Pq.task.k === 'p' || Pq.task.k === 'u') && Pq.task.id === p.id) || (!!Pq.after && !!Pq.at && Pq.after.id === p.id) || (Pq.queue || []).some(t => (t.k === 'p' || t.k === 'u') && t.id === p.id); if (o.qd !== qd) { o.qd = qd; o.bub.classList.toggle('queued', qd); } }
    /* off the screen (a room wider than the phone): counted on an edge chip instead */
    renderer.where('p' + p.id, p.x, p.y, gl); renderer.project(gl.x, gl.y, 2.0, pt);
    const needs = !tbl && (p.state === 'want' || p.state === 'ride' || p.state === 'cab' || p.state === 'trouble');
    if (offScreen(pt)) { o.el.style.visibility = 'hidden'; if (needs) edges[edgeOf(pt, p.x, p.y)]++; continue; }
    o.el.style.visibility = '';
    const shown = o.bub.style.display !== 'none';
    if (seat && seat.kind === 'stool') {
      /* AT THE BAR the chip sits over the guest's own head and is just the picture (the owner, 2026-12-09: "the buttons to
         interact with each guest are overlapping. We need to solve this"). Beside the stool, with the drink's name spelled out,
         a row of stools seen from the corner stacked every chip on its neighbour. Words stay for a ride home and for trouble. */
      const words = p.state === 'ride' || p.state === 'cab' || p.state === 'trouble';
      o.el.classList.add('up'); o.el.classList.toggle('mini', shown && !words); place(o.el, p.x, p.y, 2.15);
    } else {
      /* at a table: just the icon, and the name only when they need watching */
      const watch = stage === 'sloppy' || stage === 'done' || p.state === 'ride' || p.state === 'cab';
      o.el.classList.add('up'); o.el.classList.toggle('mini', !watch); place(o.el, p.x, p.y, 2.4);
    }
    if (shown) chips.push([o.el, pt.x, pt.y, p.state === 'trouble' || p.state === 'ride']); else if (o.el.style.translate) o.el.style.translate = '';
  }
  for (let i = 0; i < 2; i++) { const e = edgeEls[i]; e.style.display = edges[i] ? '' : 'none'; if (edges[i]) e.innerHTML = (i ? '' : '&#8592; ') + edges[i] + ' waiting' + (i ? ' &#8594;' : ''); }
  for (const [id, o] of pats) if (!live.has(id)) { o.el.remove(); pats.delete(id); }
  /* THE TABLE'S CHIP (the owner, 2026-12-08: "let the tables order all together", and "so many buttons crowding the
     screen"). One a table: a hand while anyone there is ready to order, and each drink owed with its count.
     A tap walks you over, and the sim serves the whole table on that visit. */
  for (const [t, T] of tbls) {
    let o = tblEls.get(t);
    if (!o) {
      const el = document.createElement('button'); el.className = 'bub tbl glass';
      el.addEventListener('click', (e) => { e.stopPropagation(); hideCut(); if (o.go) command(S, 'then', 'p', o.go); });
      over.appendChild(el); tblEls.set(t, o = { el, key: '', go: 0 });
    }
    const wave = T.ps.filter(p => !p.taken), owed = T.ps.filter(p => p.taken);
    const by = {}; for (const p of owed) by[p.want] = (by[p.want] || 0) + 1;
    /* the face is the least patient of them, and the tap goes to that guest: whoever has waited longest */
    let f = 1, go = T.ps[0];
    for (const p of T.ps) { const x = Math.max(0, p.pat / p.patMax); if (x < f) { f = x; go = p; } }
    o.go = go.id;
    const mood = moodOf(f);
    const key = wave.length + '|' + Object.keys(by).map(d => d + by[d]).join(',') + '|' + mood;
    if (key !== o.key) {
      o.key = key;
      o.el.classList.toggle('wave', wave.length > 0);
      o.el.innerHTML = (wave.length ? ICON.hand() : '') + Object.keys(by).map(d => '<span class="dk">' + drinkIcon(d) + (by[d] > 1 ? '<b>' + by[d] + '</b>' : '') + '</span>').join('') + moodFace(mood);
      o.el.setAttribute('aria-label', [wave.length ? 'Ready to order' : '', ...Object.keys(by).map(d => by[d] + ' ' + CONFIG.drinks[d].name), MOOD_SAY[mood]].filter(Boolean).join(', '));
      o.el.style.setProperty('--p', '1'); o.el.style.setProperty('--ring', MOOD_COL[mood]);
    }
    o.el.classList.toggle('hot', g.k === 'p' && T.ps.some(p => p.id === g.id));
    const mid = T.seat.mid || [T.seat.x, T.seat.y];
    renderer.project(mid[0], mid[1], 1.9, pt);
    if (pov || offScreen(pt)) { o.el.style.display = 'none'; if (!pov) edges[edgeOf(pt, mid[0], mid[1])]++; continue; }
    o.el.style.display = '';
    place(o.el, mid[0], mid[1], 1.9);
    chips.push([o.el, pt.x, pt.y, false]);
  }
  for (const [t, o] of tblEls) if (!tbls.has(t)) { o.el.remove(); tblEls.delete(t); }
  /* BUSSING: a Clear chip on every messy seat; a tap walks you over to take the empties. With cash lying there the
     chip is the money: its sum, in gold. Walking up picks the cash up, and the chip goes back to Clear. */
  const mess = S.mess || [];
  for (let i = 0; i < Math.max(mess.length, messEls.length); i++) {
    /* a table is cleared in one visit, so it shows one chip: on its first messy seat, over the middle of the table */
    const tb = ctx.seats[i] && ctx.seats[i].table;
    let first = true; if (tb && mess[i]) for (let j = 0; j < i; j++) if (mess[j] && ctx.seats[j] && ctx.seats[j].table === tb) { first = false; break; }
    const on = !pov && service && !!mess[i] && !!ctx.seats[i] && first;
    if (!on) { if (messEls[i]) messEls[i].style.display = 'none'; continue; }
    if (!messEls[i]) {
      const b = document.createElement('button'); b.className = 'bub mess glass'; b.setAttribute('aria-label', 'Clear the empties');
      b.addEventListener('click', (e) => { e.stopPropagation(); hideCut(); command(S, 'then', 'm', i); });
      over.appendChild(b); messEls[i] = b;
    }
    const b = messEls[i], st = ctx.seats[i];
    b.style.display = '';
    b.classList.toggle('hot', g.k === 'm' && g.id === i);
    b.classList.toggle('theirs', messCovered(S, ctx, i));
    const due = S.cash[cashSeat(ctx, i)] || 0;
    if (b.dataset.due !== '' + due) { b.dataset.due = due; b.classList.toggle('paid', due > 0); b.innerHTML = due ? ICON.cash() + '<span>' + money(due) + '</span>' : ICON.empties() + '<span>Clear</span>'; b.setAttribute('aria-label', due ? 'Pick up ' + money(due) + ' and clear the empties' : 'Clear the empties'); }
    const at = st.kind !== 'stool' && st.mid ? st.mid : [st.x, st.y];
    /* a table that still has guests ordering keeps its own chip above: this one drops to the table's foot, clear of it */
    place(b, st.kind === 'stool' ? ctx.map.counter.x1 - 0.2 : at[0], at[1], st.kind === 'stool' ? 1.4 : tb && tbls.has(tb) ? 0.1 : 1.2);
    chips.push([b, pt.x, pt.y, false]);
  }
  /* LEVELS, after hours (the owner, 2026-12-09: "upgrade everything in their bar"): every piece you can upgrade wears a
     brass star with its level, where the piece stands. A tap opens its card: now and next, the price, what it does. They are
     chips over the room like any other, so they never overlap (`spread`). Nothing shows while the pub is open. */
  const lvOn = S.phase === 'after' && !pov && !deco.open && !document.body.classList.contains('morning');
  for (const id in CONFIG.upgrade.pieces) {
    const at = lvOn && id === lvPick && !(CONFIG.upgrade.pieces[id].needs && !S.built[CONFIG.upgrade.pieces[id].needs]) ? lvAt(id) : null;
    let b = lvEls[id];
    if (!at) { if (b) b.style.display = 'none'; continue; }
    if (!b) {
      b = lvEls[id] = document.createElement('button'); b.className = 'bub lv glass';
      b.addEventListener('click', (e) => e.stopPropagation());
      over.appendChild(b);
    }
    const lv = pieceLevel(S.layout, id), tier = levelTier(CONFIG, lv), key = lv + '|' + (lvPick === id);
    if (b.dataset.k !== key) {
      b.dataset.k = key;
      b.innerHTML = LV_STAR + '<b>' + lv + '</b>';
      b.style.setProperty('--ring', LV_COL[tier]); b.style.setProperty('--p', '1');
      b.classList.toggle('hot', lvPick === id);
      b.setAttribute('aria-label', CONFIG.upgrade.pieces[id].name + ', level ' + lv);
    }
    renderer.project(at[0], at[1], at[2], pt);
    if (offScreen(pt)) { b.style.display = 'none'; continue; }
    b.style.display = '';
    place(b, at[0], at[1], at[2]);
    chips.push([b, pt.x, pt.y, false]);
  }
  if (S.phase !== 'after' || document.body.classList.contains('morning')) { lvPick = null; shopPick = null; }
  /* THE SPOT: an upgrade picked in the shop shows where it will be built, with its name over it */
  const sp = lvOn && shopPick && !S.built[shopPick] ? liveMap(S).pads[shopPick] : null;
  if (!spotEl) { spotEl = document.createElement('div'); spotEl.className = 'spotTag'; over.appendChild(spotEl); }
  if (sp) {
    const t = CONFIG.economy.upgrades[shopPick].name + ' goes here';
    if (spotEl.textContent !== t) spotEl.textContent = t;
    renderer.project(sp.x, sp.y, 1.1, pt);
    spotEl.style.display = offScreen(pt) ? 'none' : '';
    place(spotEl, sp.x, sp.y, 1.1);
  } else spotEl.style.display = 'none';
  spread();
  /* a serve or a tab that landed behind the pour view is shown as the room comes back, not lost */
  const due = !pov && fxLater.length ? fxLater.splice(0) : null;
  const nDue = due ? due.length : 0, fresh = S.fx.filter(f => f.n > seen);
  for (let fi = 0; fi < nDue + fresh.length; fi++) {
    const late = fi < nDue, f = late ? due[fi] : fresh[fi - nDue];
    if (!late) seen = f.n;
    const sfx = { cash: 'cash', serve: 'clink', last: 'bell', orderup: 'ding', safe: 'ding', built: 'whoosh', placed: 'whoosh', styled: 'whoosh', hired: 'whoosh', chapter: 'whoosh', spill: 'oops', over: 'oops', rush: 'cheer', trouble: 'oops', brawl: 'punch', hit: 'punch', miss: 'punch', knocked: 'oops', cheer: 'cheer', lawsuit: 'oops', mydrink: 'clink', story: 'ding', menu: 'whoosh' }[f.k];
    if (sfx && !late) sound[sfx]();
    /* a regular's new heart, or a coaster won: a small card up top, over the room or the pour alike */
    if (f.k === 'coaster') { if (S.phase !== 'closed') toast(coasterArt(CONFIG, coasterOf(f.text)), 'A new coaster', coasterName(coasterOf(f.text)), 'cst'); continue; }
    if (f.k === 'heart' && f.up) toast(heartArt(true), CONFIG.regulars.list[f.who].name + ' · ' + f.up + (f.up === 1 ? ' heart' : ' hearts'), gives(f.who, f.up), 'he');
    if (pov && f.k !== 'pour') { if ((f.k === 'serve' || f.k === 'cash') && fxLater.length < 8) fxLater.push(f); continue; }
    const cls = { say: 'say', cash: 'cash', pour: f.q >= 1 ? 'good' : f.q < 0.7 ? 'bad' : '', over: 'bad', spill: 'bad', safe: 'good', turned: 'bad' }[f.k] || '';
    const at = f.id ? S.patrons.find(p => p.id === f.id) : null, x = at ? at.x + 0.3 : f.x, y = at ? at.y : f.y;
    if (f.k === 'last' || f.k === 'lights' || f.k === 'open' || f.k === 'rush' || f.k === 'chapter' || f.k === 'brawl' || f.k === 'knocked' || f.k === 'lawsuit' || f.k === 'moment' || f.k === 'booked' || f.k === 'menu') banner(f.text);
    else if (f.k === 'hit' || f.k === 'miss') { bigFloat(f.text, f.k === 'hit' ? 'good' : 'bad'); impact(f.k === 'hit' ? 70 : 40, f.k === 'hit' ? 5 : 3); }
    else if (f.k === 'orderup') floatAt(1.2, 13.2, 2.4, f.text, 'good');
    else if (f.k === 'pour') { bigFloat(f.text + (f.streak > 1 ? ' x' + f.streak : ''), cls, 'Tip x' + (Math.round(f.tm * 10) / 10));
      /* a perfect pour sparkles and sings, a note higher for each one in a row */
      if (f.q >= 1) { sound.perfect(f.streak); sparkle(over, innerWidth / 2, innerHeight * 0.34, 8, 70); buzz(8); } }
    else if (f.k === 'serve') {
      /* the glass slides from your hand to the guest */
      if (at) { const did = drinkByName[f.text]; renderer.where('me', S.player.x, S.player.y, gl); renderer.project(gl.x, gl.y, 1.35, pt); const fx0 = pt.x, fy0 = pt.y; renderer.project(at.x, at.y, 1.25, pt);
        if (did && !offScreen(pt)) slide(over, drinkArt(CONFIG, did), { x: fx0, y: fy0 }, { x: pt.x, y: pt.y }); buzz(6); }
      if (f.tip) floatAt(x, y, 2.6, '+$' + f.tip.toFixed(2) + ' tip', (f.q >= 1 ? 'good' : f.q < 0.7 ? 'bad' : '') + ' tip');
    }
    else if (f.k === 'cash') {
      /* the money hops to the till: the readout jumps as the first coin lands */
      floatAt(x, y, 2.6, f.text, cls); renderer.project(x, y, 1.6, pt);
      if (offScreen(pt)) bump(); else coins(over, { x: pt.x, y: pt.y }, $('take'), Math.max(2, Math.min(6, Math.round((parseFloat(String(f.text).replace(/[^0-9.]/g, '')) || 0) / 12) + 2)), () => { bump(); sound.coin(); });
    }
    else if (f.k === 'leveled') { const at = lvAt(f.id); if (at) floatAt(at[0], at[1], at[2], f.text + ' level ' + f.lv + '!', 'good'); sound.cash(); renderer.leveled(f.id, f.lv, at, S.layout); setTimeout(() => sound.cheer(), 800); }
    else if (f.k === 'built' || f.k === 'placed' || f.k === 'hired') { if (f.room) banner(f.text + '!'); else floatAt(x, y, 1.6, f.text + (f.k === 'hired' ? ' hired!' : ' is in!'), 'good'); if (f.uid && S.layout.items.some(o => o.uid === f.uid && o.id === 'piano')) sound.piano(); }
    else if (f.k === 'styled') banner(f.text + '!');
    /* a visit that went well: a heart floats up as they get their coat */
    else if (f.k === 'heart') { floatAt(x, y, 3.7, '', 'heart' + (f.up ? ' up' : '')); over.lastChild.innerHTML = heartArt(true); if (f.up) { renderer.project(x, y, 2.2, pt); sparkle(over, pt.x, pt.y, 10, 46); buzz([10, 50, 14]); } }
    else if (f.k === 'story') { /* said back in the visitor's bubble */ }
    else floatAt(x, y, f.k === 'say' ? 3.0 : 2.6, f.text, cls);
  }
}
/* A SMALL CARD UP TOP for something won: a picture, a line, a smaller line. One at a time, no tap needed, none takes one. */
const toasts = [], TOAST_S = 2.3, TOAST_GAP = 0.26; let toastOn = null, toastT = 0;
function toast(pic, title, sub, cls) { toasts.push([pic, title, sub, cls]); }
/* It keeps its own time, a frame at a time, and only while the room is yours to look at: not over the pause card or its count,
   not under a card you opened, not on the home. One that was up when you left comes back whole. On the night card it is
   already written down, so what is left is let go. */
function stepToast(dt) {
  const el = $('won'), held = !!rest || paused || homeOn || document.hidden;
  if (S.phase === 'closed' || S.phase === 'after' || S.phase === 'done') { toasts.length = 0; if (toastOn) { toastOn = null; el.classList.remove('on'); } return; }
  if (held) { if (toastOn) { toasts.unshift(toastOn); toastOn = null; toastT = 0; el.classList.remove('on'); } return; }
  if (toastT > 0) { toastT -= dt; if (toastT <= 0 && toastOn) { toastOn = null; toastT = TOAST_GAP; el.classList.remove('on'); } return; }
  if (!toasts.length) return;
  const [pic, title, sub, cls] = toastOn = toasts.shift(); toastT = TOAST_S;
  el.className = 'on ' + cls; el.innerHTML = '<i>' + pic + '</i><span><b></b><small></small></span>';
  /* on a tall screen: under the chalkboards in the room, and right under the top bar while you pour, clear of the grade */
  { const r = $(document.body.classList.contains('pov') ? 'top' : 'chips').getBoundingClientRect(); el.style.top = r.height && innerHeight > innerWidth ? Math.round(r.bottom + 8) + 'px' : ''; }
  el.querySelector('b').textContent = title; el.querySelector('small').textContent = sub; sound.ding();
}
let bannerT = 0;
function banner(text, ms) { const b = $('banner'); b.textContent = text; b.classList.add('on'); clearTimeout(bannerT); bannerT = setTimeout(() => b.classList.remove('on'), ms || 1600); }
function bigFloat(text, cls, sub) { const el = document.createElement('div'); el.className = 'float big ' + (cls || ''); el.textContent = text; if (sub) { const s2 = document.createElement('small'); s2.textContent = sub; el.appendChild(s2); } el.style.left = '50%'; el.style.top = '34%'; over.appendChild(el); setTimeout(() => el.remove(), 1800); }
function bump() { const t = $('take'); t.classList.add('bump'); setTimeout(() => t.classList.remove('bump'), 220); }

/* ---------------------------------------------------------------- the HUD */
let lastGoal = '', selIng = null, selAt = null;
function waitingLine() {
  const n = S.patrons.filter(p => p.state === 'want' || p.state === 'ride').length;
  return n ? n + ' waiting' : 'Nobody waiting';
}
let takeShown = 0, takeKey = '', takeText = null, goalNo = 0, goalSaid = true;
const calm = matchMedia('(prefers-reduced-motion: reduce)');
function drawHud() {
  const ck = clockOf(S, CONFIG), hm = /(\d+):(\d+)/.exec(ck);
  if ($('clock').dataset.k !== ck) {
    $('clock').dataset.k = ck; $('clock').innerHTML = ck.replace(/ ?([AP]M)$/, '<i>$1</i>');
    /* the pub clock's hands follow the night */
    if (hm) { const dial = $('dial'); dial.children[0].style.setProperty('--a', ((+hm[1] % 12) * 30 + +hm[2] / 2) + 'deg'); dial.children[1].style.setProperty('--a', (+hm[2] * 6) + 'deg'); }
  }
  const hh = happyNow(S, CONFIG);
  /* happy hour is on its own chalkboard under the clock; the label keeps the words for a screen reader */
  const nl = 'Night ' + S.no + ' · ' + dayName(CONFIG, S.no).slice(0, 3) + (hh ? '<u> · Happy hour</u>' : '');
  if ($('nightLabel').dataset.k !== nl) { $('nightLabel').dataset.k = nl; $('nightLabel').innerHTML = nl; }
  $('hhChip').style.display = hh && S.phase !== 'after' && S.phase !== 'closed' ? '' : 'none';
  /* the weather tonight, on its own chalkboard: said only when there is some */
  { const wx = weatherOf(CONFIG, S.no, S.seed), wc = $('wxChip'), on = wx !== 'clear' && S.phase !== 'after' && S.phase !== 'closed'; wc.style.display = on ? '' : 'none'; if (on && wc.dataset.k !== wx) { wc.dataset.k = wx; wc.textContent = WX_SAY[wx]; } }
  const evc = $('eventChip'); const evOn = !!S.event && S.phase !== 'after' && S.phase !== 'closed';
  evc.style.display = evOn ? '' : 'none'; if (evOn) evc.textContent = CONFIG.events[S.event].name;
  $('nightLabel').classList.toggle('hh', hh);
  /* the line at the door: how many people are waiting on a seat */
  const lc = $('lineChip'), waiting = S.line.reduce((n, e) => n + e.n, 0);
  const lm = waiting ? moodOf(Math.min(...S.line.map(e => e.t / CONFIG.door.waitS))) : 0, lk = waiting + ':' + lm;
  lc.style.display = waiting ? '' : 'none'; if (waiting && lc.dataset.n !== lk) { lc.dataset.n = lk; lc.innerHTML = moodFace(lm) + waiting + ' at the door'; lc.setAttribute('aria-label', waiting + ' at the door' + (lm ? ', ' + MOOD_SAY[lm] : '')); }
  const after = S.phase === 'after';
  const take = Math.round(S.take);
  $('goalLabel').textContent = after ? 'Cash' : 'Goal';
  $('goalOf').textContent = after ? '' : money(S.goal);
  /* the money counts up to what it is, a few dollars a frame, so a tab paid or an upgrade bought is seen landing */
  { const tv = after ? cashNow(S) : take, k = S.no + (after ? 'a' : 's');
    if (takeKey !== k || calm.matches) { takeKey = k; takeShown = tv; }
    else if (takeShown !== tv) { const d = tv - takeShown; takeShown += Math.sign(d) * Math.max(1, Math.ceil(Math.abs(d) * 0.16)); if (Math.sign(tv - takeShown) !== Math.sign(d)) takeShown = tv; }
    if (takeText !== takeShown) { takeText = takeShown; $('take').textContent = money(takeShown); } }
  const f = after ? 1 : Math.max(0, Math.min(1, take / S.goal));
  $('goalFill').style.height = (f * 100).toFixed(1) + '%';
  $('goalFill').classList.toggle('met', !after && take >= S.goal);
  /* THE GOAL IS MET: once a night, as the take crosses it. A night picked up past its goal says nothing. */
  { const met = !after && S.phase !== 'closed' && take >= S.goal;
    if (goalNo !== S.no) { goalNo = S.no; goalSaid = met || after || S.phase === 'closed'; }
    else if (met && !goalSaid) { goalSaid = true; const r = $('goalBar').getBoundingClientRect(); sound.goal(); sparkle(document.body, r.left + r.width / 2, r.top + 4, 10, 40); buzz([12, 60, 12]); impact(60, 3); const tp = $('takePill'); tp.classList.add('made'); setTimeout(() => tp.classList.remove('made'), 1300); } }
  const st = S.scores.length ? S.scores.reduce((a, b) => a + b, 0) / S.scores.length : bar.rep;
  $('stars').textContent = st.toFixed(1);
  const g = goalOf(S, ctx);
  const gt = deco.open ? deco.hint() : vis && vis.phase === 'in' ? CONFIG.story.cast[vis.who].name + ' just walked in.' : g.text;
  if (gt !== lastGoal) { lastGoal = gt; const el = $('goalText'); el.textContent = gt; el.classList.add('pop'); setTimeout(() => el.classList.remove('pop'), 200); }
  /* after hours the next step is a button: it opens the shop where that step is bought */
  const goNow = after && !deco.open && g.act !== 'pick' && !document.body.classList.contains('morning');
  if (goNow !== goWas) { goWas = goNow; $('goalText').classList.toggle('go', goNow); }
  if (after && !(shopTick++ % 20)) { const n = deco.count(), t = n ? String(n) : ''; if ($('shopN').textContent !== t) { $('shopN').textContent = t; $('decoBtn').setAttribute('aria-label', n ? 'Shop. ' + n + ' you can buy' : 'Shop'); } }
  /* THE POUR PANEL (the owner, 2026-12-07): at a station you pick what to pour. The taps show every beer on,
     the fridge and the shelf their bottles; a recipe station shows its recipes and every ingredient on hand, and
     you build the drink one ingredient at a time, then serve it. */
  const P = S.player;
  const on = !!P.at && renderer.pov() > 0.4;
  $('pour').classList.toggle('on', on);
  if (on) {
    const dk = ctx.map.stations[P.at].drink, d = CONFIG.drinks[dk], gr = groupOf(CONFIG, P.at), size = traySize(CONFIG, S.built);
    const rec = recipeOf(CONFIG, d), g = glassFor(CONFIG, d), noGlass = !!g && !P.glass && !P.stage && S.clean[g] <= 0;
    const well = rec ? wellOf(ctx, gr) : [];
    if (selAt !== P.at || !well.includes(selIng)) { selAt = P.at; selIng = null; }
    document.body.classList.toggle('mixing', !!rec);
    $('pourName').textContent = GROUPS[gr].name + ' · ' + d.name + ' ' + money(priceOf(S, CONFIG, dk));
    $('pourWait').textContent = waitingLine() + (S.streak > 1 ? ' · Perfect streak ' + S.streak : '');
    /* the picks: every drink this station pours tonight, and how many of each are still owed */
    const lines = groupLines(ctx, gr), pk = lines.map(l => l + ctx.map.stations[l].drink + owedOf(ctx.map.stations[l].drink)).join() + '|' + P.at + '|' + (P.stage ? 1 : 0);
    const picks = $('picks');
    if (picks.dataset.k !== pk) {
      picks.dataset.k = pk;
      picks.innerHTML = lines.map(l => { const k = ctx.map.stations[l].drink, D = CONFIG.drinks[k], n = owedOf(k);
        return '<button class="pick glass' + (l === P.at ? ' on' : '') + (P.stage && l !== P.at ? ' off' : '') + '" data-line="' + l + '" aria-label="' + D.name + '"' + (l === P.at ? ' aria-pressed="true"' : '') + '>' + drinkIcon(k) + '<span>' + (D.short || D.name) + '</span>' + (n ? '<i class="badge up">' + n + '</i>' : '') + '</button>'; }).join('');
    }
    /* THE RECIPE CARD: every ingredient and its parts, with how much of each is in the glass */
    const card = $('recipeCard'), full = rec ? rec[rec.length - 1].to : 0;
    const share = (r) => Math.min(1, partOf(P.parts, r.ing) / (full * r.r));
    const extra = rec ? P.parts.filter(a => !rec.some(r => r.ing === a[0])) : [];
    const rk = rec ? dk + ':' + rec.map(r => Math.round(share(r) * 20)).join() + ':' + extra.map(a => a[0]).join() : '';
    if (card.dataset.k !== rk) {
      card.dataset.k = rk;
      card.innerHTML = rec ? '<b class="rcT">' + d.name + '</b>' + rec.map(r => { const k = share(r);
        return '<span class="' + (k >= 0.85 ? 'done' : k > 0 ? 'now' : '') + '">' + ingArt(CONFIG, r.ing) + CONFIG.ingredients[r.ing].name + ' <b>' + r.n + '</b><u style="width:' + Math.round(k * 100) + '%"></u></span>'; }).join('')
        + extra.map(a => '<span class="bad">' + ingArt(CONFIG, a[0]) + CONFIG.ingredients[a[0]].name + ' is not in it</span>').join('') : '';
      card.style.display = rec ? '' : 'none';
    }
    /* THE WELL: everything on hand at this station. You pick, then hold. */
    const wl = $('well'), wk = rec ? well.join() + '|' + selIng : '';
    if (wl.dataset.k !== wk) {
      wl.dataset.k = wk;
      wl.innerHTML = well.map(i => '<button class="ing glass' + (i === selIng ? ' on' : '') + '" data-ing="' + i + '" aria-label="' + CONFIG.ingredients[i].name + '"' + (i === selIng ? ' aria-pressed="true"' : '') + '>' + ingArt(CONFIG, i) + '<span>' + CONFIG.ingredients[i].name + '</span></button>').join('');
      wl.style.display = rec ? '' : 'none';
    }
    const how = d.how === 'shake' ? 'Shake and serve' : d.how === 'stir' ? 'Stir and serve' : 'Serve';
    const mb = $('mixBtn'); mb.style.display = rec ? '' : 'none'; mb.textContent = how; mb.classList.toggle('off', !P.stage || P.pouring); mb.classList.toggle('hot', !!rec && P.stage > 0 && !nextIng(CONFIG, d, P.parts) && !P.pouring);
    $('hold').classList.toggle('off', noGlass || (!!rec && !selIng));
    $('pourHint').innerHTML = noGlass ? 'No clean ' + CONFIG.glasses.racks[g].name + '. Hit the washer.'
      : rec ? (selIng ? 'Hold to pour the ' + CONFIG.ingredients[selIng].name.toLowerCase() + '. Let go at its <i>line</i>.' : P.stage ? 'Pick the next ingredient, or serve it.' : 'Pick an ingredient. Follow the recipe.')
      : lines.length > 1 ? 'Pick a drink. Hold. Let go between the <i>green rings</i>.' : 'Hold. Let go between the <i>green rings</i>.';
    /* the tray, filling up */
    const tk2 = P.tray.map(c => c.d).join() + '|' + size, pt = $('pourTray');
    if (pt.dataset.k !== tk2) { pt.dataset.k = tk2; let h = ''; for (let i = 0; i < size; i++) h += P.tray[i] ? '<i class="tslot on">' + drinkIcon(P.tray[i].d) + '</i>' : '<i class="tslot"></i>'; pt.innerHTML = h; }
  } else document.body.classList.remove('mixing');
  /* the tray: what is in hand */
  const tray = $('tray'), traySz = traySize(CONFIG, S.built);
  /* THE TRAY, always in view during service: a spot for every drink it holds, filled as you pour */
  const serving = S.phase === 'service' || S.phase === 'last' || S.phase === 'closing';
  tray.classList.toggle('on', serving && renderer.pov() < 0.2);
  tray.classList.toggle('full', P.tray.length >= traySz);
  const tk = P.tray.map(c => c.d).join(',') + '|' + traySz + '|' + rackHtml();
  if (tray.dataset.k !== tk) {
    const grew = tk.length > (tray.dataset.k || '').length;
    tray.dataset.k = tk;
    const full = P.tray.length >= traySz;
    let html = '<b class="tcount">' + (full ? 'Tray full' : 'Tray ' + P.tray.length + '/' + traySz) + '</b>';
    for (let i = 0; i < traySz; i++) html += P.tray[i] ? '<i class="tslot on">' + drinkIcon(P.tray[i].d) + '</i>' : '<i class="tslot"></i>';
    $('trayItems').innerHTML = html; $('rack').innerHTML = rackHtml(); tray.dataset.n = traySz;
    $('dumpBtn').style.display = P.tray.length ? '' : 'none';
    if (grew) { tray.classList.remove('pop'); void tray.offsetWidth; tray.classList.add('pop'); }
  }
  document.body.classList.toggle('after', after);
  /* TROUBLE: the choice, then the fight */
  const ch = S.choice ? S.patrons.find(q => q.id === S.choice) : null;
  $('troubleCard').classList.toggle('on', !!ch && !S.fight);
  if (ch) $('troubleName').textContent = ch.name + ' is starting trouble.';
  const F = S.fight;
  $('fight').classList.toggle('on', !!F);
  document.body.classList.toggle('fighting', !!F);
  if (F) {
    const T = CONFIG.trouble.fight;
    $('fightMark').style.left = (fightMarker(S, CONFIG) * 100).toFixed(1) + '%';
    $('fightZone').style.left = ((0.5 - T.zone / 2) * 100) + '%'; $('fightZone').style.width = (T.zone * 100) + '%';
    $('fightPips').textContent = 'Hits ' + F.hits + ' of ' + T.hitsToWin + ' · Misses ' + F.misses + ' of ' + T.missesToLose;
    $('fightSwing').style.display = F.down ? 'none' : ''; $('fightEnd').style.display = F.down ? '' : 'none';
    $('fightTitle').textContent = F.down ? 'They are down.' : 'Swing when the marker is in the green.';
  }
  /* a drink for you: the button, and the room blurring as you go */
  const meSt = stageOf(CONFIG, S.me.buzz), serving2 = S.phase === 'service' || S.phase === 'last' || S.phase === 'closing';
  $('meBtn').style.display = serving2 && renderer.pov() < 0.2 ? '' : 'none';
  $('meBtn').innerHTML = 'Have one <small>' + money(CONFIG.me.cost) + (meSt === 'chatty' || meSt === 'loud' ? ' · good company' : meSt === 'sloppy' || meSt === 'done' ? ' · you are sloppy' : '') + '</small>';
  const blur = { fresh: 0, chatty: 0, loud: 0.8, sloppy: 2, done: 3.5 }[meSt];
  $('view').style.filter = blur ? 'blur(' + blur + 'px)' : '';

  /* what the shop's list picked, after hours: an upgrade to build or a piece to level. A level just bought keeps its card
     down for a moment, so the upgrade is seen in the room, then the card is back for the next one. */
  if (shopPick && S.built[shopPick]) shopPick = null;
  const pad = !deco.open && S.phase === 'after' ? shopPick : null, card = $('padCard');
  /* the quiet moment starts when the level lands, however slow the frame */
  /* and it lasts as long as the moment takes to draw: counted in frames as well as time, so a slow phone still sees it */
  if (lvPick && lvHold !== null && pieceLevel(S.layout, lvPick) !== lvHold) { lvHold = null; lvQuiet = performance.now() + 1800; lvFrames = 40; }
  if (lvFrames > 0 && lvHold === null) lvFrames--;
  if (lvPick && (performance.now() < lvQuiet || lvFrames > 0)) card.classList.remove('on');
  else if (lvPick) {
    /* THE LEVEL CARD: now and next side by side, the price, what it does, and why not when it cannot be bought */
    const U = CONFIG.upgrade, d = U.pieces[lvPick], lv = pieceLevel(S.layout, lvPick), cash = cashNow(S);
    const block = levelBlock(CONFIG, S.layout, S.built, S.chapter, lvPick), top = block === 'max';
    const cost = top ? 0 : levelCost(CONFIG, lvPick, lv), tn = U.tiers[levelTier(CONFIG, lv)], tx = top ? null : U.tiers[levelTier(CONFIG, lv + 1)];
    const pct = (n) => Math.round((n - 1) * U.step * 100);
    $('padName').textContent = d.name; $('padBlurb').textContent = d.does;
    /* its picture is the one you are buying: the next level, in your own colours */
    const lk = snap.levelKey(lvPick, top ? lv : lv + 1, S.layout.styles);
    card.dataset.pad = 'lv:' + lvPick; padPic(lk);
    $('padMore').innerHTML = '<div class="lvRow"><span><small>Now</small><b>Level ' + lv + '</b><i>' + tn.name + '</i><em>+' + pct(lv) + '%</em></span>'
      + (top ? '<span class="nx"><small>Top</small><b>Legend</b><i>Nothing finer</i></span>' : '<u></u><span class="nx"><small>Next</small><b>Level ' + (lv + 1) + '</b><i>' + tx.name + '</i><em>+' + pct(lv + 1) + '%</em></span>') + '</div>'
      + (block === 'chapter' ? checklist([{ ok: false, label: tx.name + ' opens in chapter ' + tx.chapter }]) : '');
    const stt = top ? 'done' : block ? 'lock' : cash >= cost ? 'buy' : 'cant';
    $('padPrice').outerHTML = '<em id="padPrice" class="price ' + stt + '">' + (stt === 'lock' ? SVG_LOCK : '') + '<span>' + (top ? 'Level ' + lv : money(cost)) + '</span></em>';
    const b = $('buyBtn'); b.textContent = top ? 'As good as it gets' : block ? 'Not yet' : cash >= cost ? 'Upgrade for ' + money(cost) : 'Need ' + money(cost) + '. You have ' + money(cash) + '.';
    b.disabled = top || !!block || cash < cost; b.dataset.id = ''; b.dataset.lv = lvPick;
    card.classList.add('on');
  } else if (pad) {
    const u = CONFIG.economy.upgrades[pad], cash = cashNow(S);
    $('padName').textContent = u.name; $('padBlurb').textContent = u.blurb;
    const miss = u.unlock ? needsOf(CONFIG, u.unlock, unlockInfo(CONFIG, S.no, S.built, S.hires, S.layout, S.chapter, chapLive(), S.flags)) : [];
    const short = miss.filter(n => !n.ok).length;
    card.dataset.pad = pad; padPic('u:' + pad);
    const tags = u.tags ? '<span class="tags">' + Object.keys(u.tags).map(t => '<i>' + VIBE_WORD[t] + ' +' + u.tags[t] + '</i>').join('') + '</span>' : '';
    $('padMore').innerHTML = tags + (miss.length ? checklist(miss) : '');
    const st = short ? 'lock' : cash >= u.cost ? 'buy' : 'cant';
    $('padPrice').outerHTML = '<em id="padPrice" class="price ' + st + '">' + (st === 'lock' ? SVG_LOCK : '') + '<span>' + money(u.cost) + '</span></em>';
    const b = $('buyBtn'); b.textContent = short ? 'Not yet' : cash >= u.cost ? 'Buy for ' + money(u.cost) : 'Need ' + money(u.cost) + '. You have ' + money(cash) + '.'; b.disabled = cash < u.cost || !!short; b.dataset.id = pad; b.dataset.lv = '';
    card.classList.add('on');
  } else card.classList.remove('on');
  const carded = card.classList.contains('on'); if (carded !== cardWas) { cardWas = carded; document.body.classList.toggle('carded', carded); fitHud(); }
  /* after hours the two buttons ride above the card. The goal line sits under it, so the card's own height less that gap. */
  /* on a wide screen they already sit either side of it */
  const beside = innerWidth - card.offsetWidth > 400;
  const up = S.phase === 'after' && card.classList.contains('on') && !beside ? Math.max(0, Math.min(card.offsetHeight - 44, innerHeight - 220)) : 0;
  if (up !== cardUp) { cardUp = up; document.body.style.setProperty('--cardUp', up + 'px'); }
}
let cardUp = 0, cardWas = false;
/* the card's picture, asked for once */
function padPic(key) { const e = $('padIc'); if (e.dataset.pic === key) return; e.dataset.pic = key; e.innerHTML = '<img class="snapImg" alt="" data-snap="' + key + '">'; snap.fill(e); }

/* ---------------------------------------------------------------- the night's card */
function unlockOf(id) {
  for (const k in CONFIG.styles) for (const s in CONFIG.styles[k]) if (CONFIG.styles[k][s].unlock === id) return CONFIG.styles[k][s].name;
  for (const k in CONFIG.items) if (CONFIG.items[k].unlock === id) return CONFIG.items[k].name;
  return '';
}
function showResults() {
  const r = S.result;
  $('resEb').textContent = dayName(CONFIG, r.no) + ' · Night ' + r.no + (r.event ? ' · ' + CONFIG.events[r.event].name : '');
  $('resTitle').textContent = r.goalMet ? 'Goal met' : 'Goal missed';
  $('results').classList.toggle('won', !!r.goalMet);
  $('resLine').textContent = r.goalMet ? 'You earned the ' + money(r.bonus) + ' bonus.' : 'Short by ' + money(r.goal - r.take) + '. Tomorrow is another night.';
  /* the take against the goal, and the stars the guests gave */
  const full = Math.floor(r.stars), half = r.stars - full >= 0.5;
  $('resHero').innerHTML = '<div class="hero"><div class="big"><small>Tonight\'s take</small><b>' + money(r.take) + '</b>' +
    '<div class="bar' + (r.goalMet ? '' : ' miss') + '"><s style="width:' + Math.min(100, Math.round(r.take / Math.max(1, r.goal) * 100)) + '%"></s></div><em>Goal ' + money(r.goal) + '</em></div>' +
    '<div class="rate"><b>' + r.stars.toFixed(1) + '</b><span class="stars">' + [1, 2, 3, 4, 5].map(k => '<i class="' + (k <= full ? 'f' : k === full + 1 && half ? 'h' : '') + '">★</i>').join('') + '</span><small>Stars</small></div></div>';
  $('resTiles').innerHTML = [[r.served, 'Drinks served'], [r.perfect, 'Perfect pours'], [money(r.tips), 'Tips'], [r.safe, 'Safe rides home'], [r.waters, 'Waters poured'], [r.bestStreak || 0, 'Best streak']]
    .map(([v, k]) => '<div><b>' + v + '</b><small>' + k + '</small></div>').join('');
  /* the money, then the rest of the night behind a tap */
  const rows = [
    ['Take', money(r.take)], ...(r.goalMet ? [['Goal bonus', '+' + money(r.bonus)]] : []), ...(r.brideBonus ? [['The bride got home safe', '+' + money(r.brideBonus)]] : []), ...(r.wages ? [['Wages', '-' + money(r.wages)]] : []), ...(r.stock ? [['Stock poured', '-' + money(r.stock)]] : []), ...(r.rent ? [['Rent to Mrs. Petrakis', '-' + money(r.rent)]] : []), ...(r.lawsuit ? [['Lawsuit', '-' + money(r.lawsuit)]] : []),
  ];
  const more = [
    ...(r.rivalPull ? [[CONFIG.rival.name + ' kept', Math.round(r.rivalPull * 100) + '% of your crowd']] : []), ...(r.food ? [['Plates of food', r.food]] : []),
    ...(r.kicked ? [['Trouble walked out', r.kicked]] : []), ...(r.brawls ? [['Brawls', r.brawls]] : []),
    ...(r.fightsWon || r.fightsLost ? [['Fights won and lost', r.fightsWon + ' and ' + r.fightsLost]] : []), ...(r.myDrinks ? [['Your own drinks', r.myDrinks]] : []), ['Gave up waiting', r.gaveUp], ['Over-served', r.overServed], ['Turned away (full)', r.turned],
  ];
  /* CHEERS: the goal and the night's two asks */
  const lines = [{ text: 'Hit ' + money(r.goal), ok: r.goalMet }, ...r.asks];
  paintMet(r); paintTomorrow();
  const cl = chapLive(), nx = nextChapter(CONFIG, S.chap);
  $('resCheers').innerHTML = '<h4>' + r.cheers + (r.cheers === 1 ? ' cheer' : ' cheers') + ' tonight</h4>' + checklist(lines.map(l => ({ label: l.text, ok: l.ok }))) +
    '<small>' + chapterLabel(CONFIG, S.chap) + '. ' + cl.cheers + ' of ' + nx.unlock.cheers + ' cheers. ' + cl.nights + ' of ' + nx.unlock.nightsIn + ' nights.</small>';
  /* the queue you lost: guests the pub had no seat for */
  const lost = $('resLost'); lost.hidden = !r.turned;
  if (r.turned) lost.textContent = r.turned + (r.turned === 1 ? ' guest' : ' guests') + ' walked on. No seat for them.';
  $('resCheers').insertAdjacentHTML('beforeend', '<button id="resChap"><span>See what ' + (nx.season ? nx.name : 'Chapter ' + nx.n) + ' needs</span><b>›</b></button>');
  $('resChap').addEventListener('click', showChap);
  $('resRows').innerHTML = rows.map(([k, v]) => '<span>' + k + '</span><b>' + v + '</b>').join('');
  $('resMoreRows').innerHTML = more.map(([k, v]) => '<span>' + k + '</span><b>' + v + '</b>').join('');
  $('resFeats').innerHTML = (r.feats || []).map(id => {
    const f = CONFIG.feats[id];
    return '<div class="feat"><i class="fi">★</i><div><b>' + f.name + '</b><span>' + f.text + ' Unlocked: ' + unlockOf(id) + '.</span></div></div>';
  }).join('');
  $('results').scrollTop = 0; $('resMore').open = false;
  $('results').classList.add('on');
  /* THE CARD COUNTS UP: the take, then the stars, the tiles, the cheers and the money, a line at a time. A tap shows
     the rest at once. Every word is in the page from the start, so a screen reader and a check read it whole. */
  if (resSkip) resSkip();
  const R = $('results'), steps = [], big = R.querySelector('.hero .big b'), fillBar = R.querySelector('.hero .bar s'), w = fillBar.style.width;
  let stopCount = null, at = 250;
  fillBar.style.width = '0%';
  steps.push([R.querySelector('.hero'), 150, (quick) => { if (quick) { if (stopCount) stopCount(); big.textContent = money(r.take); fillBar.style.transition = 'none'; fillBar.style.width = w; } else { stopCount = countTo(big, r.take, money, 800); requestAnimationFrame(() => { fillBar.style.width = w; }); } }]);
  at = 950;
  R.querySelectorAll('.hero .stars i').forEach((st, k) => { if (st.className) { steps.push([st, at, (quick) => { if (!quick) sound.tick(); }]); at += 110; } });
  at += 120;
  for (const t of $('resTiles').children) { steps.push([t, at, null]); at += 70; }
  for (const el of [$('resLost'), ...$('resFeats').children, ...$('resMet').children]) if (el && !el.hidden) { steps.push([el, at, null]); at += 120; }
  steps.push([$('resCheers').querySelector('h4'), at, null]); at += 140;
  $('resCheers').querySelectorAll('.need > *, .needs > *, li').forEach((li) => { steps.push([li, at, (quick) => { if (!quick) sound.tick(); }]); at += 170; });
  for (const el of $('resCheers').querySelectorAll('small, #resChap')) { steps.push([el, at, null]); at += 80; }
  for (const el of $('resTom').children) { steps.push([el, at, null]); at += 110; }
  steps.push([R.querySelector('h4.sh'), at, null]); at += 60;
  for (const el of $('resRows').children) { steps.push([el, at, null]); at += 28; }
  steps.push([$('resMore'), at, null]);
  if (r.goalMet) steps.push([null, 900, (quick) => { if (!quick) { sound.goal(); const b = big.getBoundingClientRect(); sparkle(document.body, b.left + 50, b.top + 20, 10, 60); } }]);
  resSkip = reveal(R, steps);
}
let resSkip = null;
/* ---------------------------------------------------------------- the regulars and the coasters */
const REGS = CONFIG.regulars, dayShort = (n) => CONFIG.week.days[n].slice(0, 3);
const hearts5 = (h) => '<span class="hearts" role="img" aria-label="' + h + ' of ' + REGS.hearts.length + ' hearts">' + REGS.hearts.map((_, i) => heartArt(i < h)).join('') + '</span>';
/* the same person everywhere: in the room, on the card, and when they come by in the morning */
const facePic = (id) => '<img alt="" data-snap="' + snap.personKey(REGS.list[id].look, REGS.list[id].wear) + '">';
/* what a heart brings, from the numbers the sim plays */
function gives(id, h) {
  const tip = 'Tips ' + Math.round(REGS.tipStep * 100 * (h - 1)) + '% more.';
  return h === REGS.usualAt ? 'Knows you now. The usual is one tap.' : h === REGS.friendAt ? 'Brings a friend. Tips more too.' : h === REGS.keepAt ? 'Left you a keepsake: ' + REGS.list[id].keep.name.toLowerCase() + '.' : tip;
}
const nextGive = (h) => { const n = h + 1; return n === REGS.usualAt ? 'the usual is one tap' : n === REGS.friendAt ? 'brings a friend' : n === REGS.keepAt ? 'leaves you a keepsake' : 'tips ' + Math.round(REGS.tipStep * 100 * (n - 1)) + '% more'; };
const coasterOf = (id) => ({ id, kind: { d: 'drink', r: 'regular', n: 'night' }[id[0]], of: id.slice(2) });
const coasterName = (c) => c.kind === 'drink' ? CONFIG.drinks[c.of].name : c.kind === 'regular' ? REGS.list[c.of].name : CONFIG.events[c.of].name;
/* TONIGHT'S REGULARS and the coasters won, on the night card: only when there are some */
function paintMet(r) {
  const rows = (r.met || []).filter(m => m.now > m.was).map(m => {
    const h0 = heartsOf(CONFIG, m.was), h1 = heartsOf(CONFIG, m.now), up = h1 > h0, left = toNextHeart(CONFIG, m.now);
    return '<div class="metRow' + (up ? ' up' : '') + '"><span class="cPic">' + facePic(m.id) + '</span><span><b>' + REGS.list[m.id].name + '</b><small>' + (up ? gives(m.id, h1) : left && left <= visitMax(CONFIG) ? 'One good night from a new heart.' : 'Had a good night.') + '</small></span>' + hearts5(h1) + '</div>';
  });
  const won = r.coasters || [];
  $('resMet').innerHTML = (rows.length ? '<h4>Your regulars</h4>' : '') + rows.join('') +
    (won.length ? '<h4>' + (won.length === 1 ? 'A new coaster' : won.length + ' new coasters') + '</h4><div class="wonRow">' + won.map(id => '<span>' + coasterArt(CONFIG, coasterOf(id)) + '<small>' + coasterName(coasterOf(id)) + '</small></span>').join('') + '</div>' : '');
}
/* TOMORROW, on the night card (the owner's cozy plan): a reason to play one more. `tomorrowOf` says only what is true. */
const WX_IC = { clear: '<svg viewBox="0 0 24 24"><path d="M15.5 3.500a8.700 8.700 0 1 0 5 12.300A7.200 7.200 0 0 1 15.500 3.500z" fill="#ffe08a"/></svg>', rain: '<svg viewBox="0 0 24 24"><path d="M7 13.500a4 4 0 0 1 .3-8 5.300 5.300 0 0 1 10-.3 4.200 4.200 0 0 1-.6 8.300z" fill="#b9c8dc"/><path d="M8.500 16l-1.300 4M12.500 16l-1.300 4M16.500 16l-1.300 4" stroke="#7ab8ff" stroke-width="2" stroke-linecap="round"/></svg>', snow: '<svg viewBox="0 0 24 24"><path d="M12 3v18M4.200 7.500l15.600 9M19.800 7.500l-15.600 9" stroke="#dff3ff" stroke-width="2" stroke-linecap="round"/></svg>' };
const WX_TOM = { clear: 'A clear night', rain: 'Rain', snow: 'Snow' };
function paintTomorrow() {
  const T = tomorrowOf(CONFIG, bar, S), el = $('resTom'), ev = T.big && CONFIG.events[T.big];
  const note = (d) => d.near ? 'Close to heart\u00a0' + d.near : d.hearts >= REGS.hearts.length ? 'An old friend' : S.regs[d.id] ? 'Due in' : 'A new face';
  el.innerHTML = '<div class="tomTop"><i>' + WX_IC[T.weather] + '</i><span><small>Tomorrow</small><b>' + T.day + '</b></span></div>' +
    '<div class="tomTags"><i>' + T.crowd + '</i><i>' + WX_TOM[T.weather] + '</i>' + (T.rent ? '<i>Rent is due</i>' : '') + '</div>' +
    (ev ? '<div class="tomBig">' + coasterArt(CONFIG, { kind: 'night', of: T.big }) + '<span><b>' + ev.name + '</b><small>' + ev.blurb + '</small></span></div>'
      : T.short ? '<div class="tomBig short">' + coasterArt(CONFIG, { kind: 'night', of: T.short.id }) + '<span><b>' + T.short.name + ' could be tomorrow</b><small>It still needs ' + T.short.needs.map(n => n.charAt(0).toLowerCase() + n.slice(1)).join(', ') + '.</small></span></div>'
      : T.book.length ? '<div class="tomBook">You can book ' + T.book.map(id => CONFIG.events[id].name).join(' or ') + ' in the shop.</div>' : '') +
    (T.due.length ? '<div class="tomDue">' + T.due.map(d => '<div class="due' + (d.near ? ' near' : '') + '"><span class="cPic">' + facePic(d.id) + '</span><b>' + d.name + '</b>' + hearts5(d.hearts) + '<small>' + (d.friend ? 'With a friend' : note(d)) + '</small></div>').join('') + '</div>' : '') +
    '<button id="resBook" class="lnk"><span>See all your regulars</span><b>›</b></button>';
  snap.fill($('results'));   // one list of pictures for the whole card: tonight's faces, then tomorrow's
  /* and the way out says what is coming, so it is read without a scroll */
  $('lockBtn').innerHTML = 'Lock up<small></small>';
  $('lockBtn').lastChild.textContent = 'Tomorrow: ' + T.day + (ev ? ' · ' + ev.name : T.due.length ? '. ' + T.due.slice(0, T.due.length > 2 ? 1 : 2).map(d => d.name).join(' and ') + (T.due.length > 2 ? ' and ' + (T.due.length - 1) + ' more' : '') + (T.due.length > 1 ? ' are' : ' is') + ' due.' : '.');
  $('resBook').addEventListener('click', () => showBook('regs'));
}
/* THE BOOK: every regular, and every coaster. Opened from the menu or the night card, only ever by a button. */
let bookPage = 'regs';
function showBook(pg) { bookPage = pg || bookPage; paintBook(); $('menu').classList.remove('on'); $('book').classList.add('on'); $('book').scrollTop = 0; $('scrim').classList.add('on'); paused = true; }
function hideBook() { $('book').classList.remove('on'); $('scrim').classList.remove('on'); paused = false; }
function paintBook() {
  const have = S.coasters, all = coastersFor(CONFIG, have, S.flags), met = Object.keys(REGS.list).filter(id => S.regs[id]).length;
  for (const b of $('bookTabs').children) { b.classList.toggle('on', b.dataset.bk === bookPage); b.setAttribute('aria-selected', b.dataset.bk === bookPage); }
  $('bookEb').textContent = (S.layout.name || 'Your pub'); $('bookTitle').textContent = bookPage === 'regs' ? 'Your regulars' : 'Your coasters';
  $('bookList').classList.toggle('regs', bookPage === 'regs');
  if (bookPage === 'regs') {
    const stools = ctx.map.stools.length;
    $('bookSub').textContent = met ? 'Serve them well and hearts grow. They never go down.' : 'Serve them in time, pour it perfect, see them right. Hearts grow.';
    $('bookList').innerHTML = Object.keys(REGS.list).map(id => {
      const r = REGS.list[id], pts = S.regs[id] || 0, h = heartsOf(CONFIG, pts), us = usualOf(ctx, id), want = r.usual[0], full = h >= REGS.hearts.length, got = h >= REGS.keepAt;
      const left = toNextHeart(CONFIG, pts), prev = h ? REGS.hearts[h - 1] : 0, span = full ? 1 : REGS.hearts[h] - prev;
      return '<div class="reg' + (pts ? '' : ' nw') + '"><span class="cPic">' + facePic(id) + '</span><div class="rm"><div class="rt"><b>' + r.name + '</b>' + hearts5(h) + '</div><p>' + r.about + '</p>' +
        '<div class="rf"><span>' + (us ? drinkIcon(us) + CONFIG.drinks[us].name : 'Has what is on') + '</span><span>' + (r.stool < stools ? 'Stool ' + (r.stool + 1) : 'No stool ' + (r.stool + 1) + ' yet') + '</span></div>' +
        (us !== want ? '<small class="wish">Would love ' + an(CONFIG.drinks[want].name) + '.</small>' : '') +
        '<div class="rd" role="img" aria-label="Comes on ' + r.days.map(d => CONFIG.week.days[d]).join(', ') + '">' + CONFIG.week.days.map((d, i) => '<i class="' + (r.days.includes(i) ? 'on' : '') + '">' + d[0] + '</i>').join('') + '</div>' +
        (full ? '<small class="nxh">' + 'All hearts. Tips ' + Math.round(REGS.tipStep * 100 * (h - 1)) + '% more.</small>' : '<u class="rb"><s style="width:' + Math.round((pts - prev) / span * 100) + '%"></s></u><small class="nxh">Next heart: ' + nextGive(h) + '.</small>') + '</div>' +
        '<span class="kp' + (got ? ' on' : '') + '" role="img" aria-label="' + (got ? r.keep.name : 'A keepsake, not yet') + '">' + keepArt(r.keep.id) + '</span></div>';
    }).join('');
    snap.fill($('bookList'));
  } else {
    $('bookSub').textContent = have.length + ' of ' + all.length + '. They hang on the board behind the bar.';
    const GR = [['beer', 'Beer'], ['shot', 'Shots'], ['mixed', 'Mixed drinks'], ['wine', 'Wine'], ['rocks', 'Top shelf'], ['cocktail', 'Cocktails'], ['regular', 'Regulars'], ['night', 'Big nights']];
    $('bookList').innerHTML = '<div id="coSay" aria-live="polite">Tap one to see how you get it.</div>' + GR.map(([k, n]) => { const L = all.filter(c => coasterKind(CONFIG, c) === k); return '<h4>' + n + '<small>' + L.filter(c => have.includes(c.id)).length + ' of ' + L.length + '</small></h4><div class="coGrid">' + L.map(c => '<button class="co' + (have.includes(c.id) ? ' on' : '') + '" data-co="' + c.id + '" aria-label="' + coasterName(c) + (have.includes(c.id) ? '' : ', not yet') + '">' + coasterArt(CONFIG, c) + '</button>').join('') + '</div>'; }).join('');
  }
}
/* how a coaster is won, and what still stands in its way */
function coasterHow(c) {
  const got = S.coasters.includes(c.id), nm = coasterName(c);
  if (c.kind === 'regular') return got ? nm + ' is a friend of the pub.' : 'Get ' + nm + ' to ' + REGS.friendAt + ' hearts.';
  const info = unlockInfo(CONFIG, S.no, S.built, S.hires, S.layout, S.chapter, chapLive(), S.flags), miss = (u) => { const m = needsOf(CONFIG, u, info).filter(n => !n.ok).map(n => n.label); return m.length ? ' Needs ' + m.map(t => t.charAt(0).toLowerCase() + t.slice(1)).join(', ') + '.' : ''; };
  if (c.kind === 'night') return got ? nm + '. You ran it.' : 'Run ' + nm + '. It comes on a ' + CONFIG.week.days[CONFIG.events[c.of].day] + '.' + miss(CONFIG.events[c.of].unlock);
  if (got) return nm + '. Poured perfect.';
  const D = CONFIG.drinks[c.of], need = Object.keys(CONFIG.menu.lines).filter(l => CONFIG.menu.lines[l] === D.line).every(l => !lineOpen(CONFIG, S.built, l)) ? CONFIG.menu.needs[Object.keys(CONFIG.menu.lines).find(l => CONFIG.menu.lines[l] === D.line)] : null;
  return nm + '. ' + (D.recipe ? 'Make' : 'Pour') + ' one perfect.' + (need ? ' Needs the ' + CONFIG.economy.upgrades[need].name.toLowerCase() + '.' : miss(D.unlock) || (onMenu(CONFIG, S.built, S.layout).includes(c.of) ? ' It is on tonight.' : ' Put it on the menu after close.'));
}
$('bookTabs').addEventListener('click', (e) => { const b = e.target.closest('[data-bk]'); if (b) { bookPage = b.dataset.bk; paintBook(); $('book').scrollTop = 0; } });
$('bookList').addEventListener('click', (e) => { const b = e.target.closest('[data-co]'); if (!b) return; for (const x of $('bookList').querySelectorAll('.co.sel')) x.classList.remove('sel'); b.classList.add('sel'); $('coSay').textContent = coasterHow(coasterOf(b.dataset.co)); });
$('bookClose').addEventListener('click', hideBook);
$('regsBtn').addEventListener('click', () => showBook('regs'));
$('coastBtn').addEventListener('click', () => showBook('coast'));
/* AN IMPACT FRAME, kept for the big moments (the owner, 2026-12-14: yes to impact frames, used gently): the goal met, a
   new chapter, a punch. The room holds still for `ms` and the picture gives a small nudge of `px`. Never on a serve: this
   is a cozy game. The sim is only stepped a beat late, so a night plays the same. Reduced motion gets neither. */
let hitUntil = 0;
function impact(ms, px) {
  if (calm.matches || scale > 1) return;
  hitUntil = performance.now() + ms;
  try { $('view').animate([{ transform: 'translate(0,0)' }, { transform: 'translate(' + px + 'px,' + -px + 'px)' }, { transform: 'translate(' + -px * 0.6 + 'px,' + px * 0.5 + 'px)' }, { transform: 'translate(0,0)' }], { duration: 240, easing: 'ease-out' }); } catch (e) {}
}
/* the shop's rows come in one after another when it opens or a tab is picked, and not on every redraw after a buy */
{ const fresh = () => { const l = $('decoList'); l.classList.remove('fresh'); void l.offsetWidth; l.classList.add('fresh'); clearTimeout(fresh.t); fresh.t = setTimeout(() => l.classList.remove('fresh'), 600); };
  for (const id of ['decoBtn', 'decoTabs', 'decoSub']) { const el = $(id); if (el) el.addEventListener('click', () => requestAnimationFrame(fresh)); } }
$('lockBtn').addEventListener('click', () => { if (resSkip) resSkip(); command(S, 'lockup'); $('results').classList.remove('on'); veil($('veil'), 600); });
$('buyBtn').addEventListener('click', () => { const id = $('buyBtn').dataset.id, lv = $('buyBtn').dataset.lv; if (lv) { command(S, 'level', lv); lvHold = pieceLevel(S.layout, lv); lvQuiet = performance.now() + 4000; $('padCard').classList.remove('on'); /* the card gets out of the way: the upgrade is watched in the room */ } else if (id) command(S, 'buy', id); });
$('goalText').addEventListener('click', () => {
  if (S.phase !== 'after' || deco.open || !$('goalText').classList.contains('go')) return;
  const st = nextStep(S, CONFIG);
  if (st.act === 'pad') deco.pick('up', st.id); else if (st.act === 'level') deco.pick('lv', st.id); else deco.show(st.tab || null);
});
$('padBack').addEventListener('click', () => { const t = lvPick ? 'levels' : 'build'; lvPick = null; shopPick = null; $('padCard').classList.remove('on'); deco.show(t); });
$('endNight').addEventListener('click', () => { deco.close(); command(S, 'end'); });
$('kickBtn').addEventListener('click', () => command(S, 'resolve', 'kick'));
$('stayBtn').addEventListener('click', () => command(S, 'resolve', 'stay'));
$('fightBtn').addEventListener('click', () => command(S, 'resolve', 'fight'));
$('fightSwing').addEventListener('pointerdown', (e) => { e.preventDefault(); command(S, 'swing'); });
$('walkBtn').addEventListener('click', () => command(S, 'finish', 'walk'));
$('keepBtn').addEventListener('click', () => command(S, 'finish', 'keep'));
$('meBtn').addEventListener('click', (e) => { e.stopPropagation(); command(S, 'drink'); });
$('dumpBtn').addEventListener('click', (e) => { e.stopPropagation(); command(S, 'dump'); });
/* the chapter's tally with tonight counted, once the night is over */
function chapLive() {
  const c = S.chap, r = S.result;
  return r ? { ...c, cheers: c.cheers + r.cheers + S.cheerBonus, nights: c.nights + 1 } : c;
}
/* TONIGHT'S ASKS: a chip that fills as you go; a tap opens the list */
let asksOpen = false;
$('asks').addEventListener('click', (e) => { e.stopPropagation(); asksOpen = !asksOpen; });
function drawAsks() {
  const el = $('asks'), on = S.phase === 'service' || S.phase === 'last' || S.phase === 'closing' || S.phase === 'open';
  el.style.display = on ? '' : 'none';
  if (!on) return;
  const lines = [{ text: 'Hit ' + money(S.goal), ok: S.take >= S.goal, live: true }, ...S.asks.map(a => {
    const A = CONFIG.asks[a.id], v = Math.round(S[A.stat] || 0);
    return { text: a.text + (A.max ? '' : ' (' + (A.money ? money(v) : v) + ')'), ok: askMet(CONFIG, a, S), max: A.max };
  })];
  const key = lines.map(l => l.text + l.ok).join('|') + asksOpen;
  if (key === el.dataset.key) return;
  el.dataset.key = key;
  /* an "at most" ask holds until it breaks, so it shows as kept; the rest fill when they are met */
  const pip = (l) => '<i class="' + (l.ok ? 'ok' : 'no') + '"></i>';
  el.innerHTML = '<span class="ah">Cheers</span><span class="pips">' + lines.map(pip).join('') + '</span>' +
    (asksOpen ? '<span class="al">' + lines.map(l => '<em class="' + (l.ok ? 'ok' : 'no') + '">' + (l.ok ? '✓ ' : '○ ') + l.text + '</em>').join('') + '</span>' : '');
}
/* THE MORNING: someone with a problem, once you lock up. Each choice says what it costs and what it brings. */
function fxChips(c) {
  if (c.test) return '<i class="gamble">A gamble</i>';
  const out = [], T = c.tomorrow || {};
  if (c.cash) out.push('<i class="' + (c.cash > 0 ? 'up' : 'down') + '">' + (c.cash > 0 ? '+' : '-') + money(Math.abs(c.cash)) + '</i>');
  if (c.rep) out.push('<i class="' + (c.rep > 0 ? 'up' : 'down') + '">Rep ' + (c.rep > 0 ? 'up' : 'down') + '</i>');
  if (T.crowd) out.push('<i>' + (T.crowd > 1 ? 'Busier' : 'Quieter') + ' tomorrow</i>');
  if (T.kinds) for (const k in T.kinds) out.push('<i>' + (T.kinds[k] > 0 ? 'More' : 'Fewer') + ' ' + KIND_WORD[k] + ' tomorrow</i>');
  if (T.walkIn) for (const k in T.walkIn) out.push('<i>' + T.walkIn[k] + ' more ' + KIND_WORD[k] + ' tomorrow</i>');
  if (T.tips) out.push('<i class="' + (T.tips > 1 ? 'up' : 'down') + '">' + (T.tips > 1 ? 'Better' : 'Worse') + ' tips tomorrow</i>');
  if (T.patience) out.push('<i class="' + (T.patience > 1 ? 'up' : 'down') + '">' + (T.patience > 1 ? 'More' : 'Less') + ' patience tomorrow</i>');
  if (T.goal) out.push('<i>' + (T.goal > 1 ? 'Higher' : 'Lower') + ' goal tomorrow</i>');
  if (c.later) out.push('<i>This comes back</i>');
  if (c.rentUp) out.push('<i class="down">Rent +' + money(c.rentUp) + ' a week</i>');
  if (c.rival) out.push('<i class="' + (c.rival < 0 ? 'up' : 'down') + '">' + CONFIG.rival.name + (c.rival < 0 ? ' loses ground' : ' gains ground') + '</i>');
  if (c.late) out.push('<i class="down">A late fee</i>');
  if (c.cheer) out.push('<i class="up">A cheer</i>');
  if (c.opens) out.push('<i class="up">' + CONFIG.items[c.opens].name + ' in the shop</i>');
  return out.join('');
}
const an = (w) => (/^[aeiou]/i.test(w) ? 'an ' : 'a ') + w;
const KIND_WORD = { regular: 'regulars', afterwork: 'after-work folks', party: 'party people', date: 'couples', fans: 'fans', bach: 'party guests', wine: 'the wine crowd', cocktail: 'the cocktail crowd' };
/* THE MORNING VISIT: whoever has the problem walks in the door, comes up to the bar across from you, and asks.
   Their card opens once they are standing there. Your answer is said back in a bubble over their head, then
   they leave. All of it is drawing: the choice itself is the sim's pick command, so a replay is the same. */
let vis = null;
/* THE HIRING AGENT (the owner, 2026-12-10: "a hiring agent to come in the next day and hand you the list"). An ad
   posted after hours brings her in before you open. She walks to the bar, the list opens, and when it is closed
   she says a word and leaves. The hiring itself is the sim's hire and dismiss commands. */
function stepAgent(dt) {
  const V = CONFIG.story.visit, map = liveMap(S), P = S.player, C = CONFIG.story.cast.agent;
  if (!vis) {
    if (!agentIn(S)) return;
    const at = [map.stoolX + 0.55, P.y];
    vis = { agent: true, who: 'agent', x: map.door[0], y: map.door[1], path: route(map, map.door[0], map.door[1], at[0], at[1]), phase: 'in', t: 0, look: 7741, said: C.hand, had: Object.keys(S.hires).length };
  }
  if (vis.phase === 'in' || vis.phase === 'out') {
    walkVis(V.speed * dt);
    if (!vis.path.length) {
      if (vis.phase === 'out') { vis.phase = 'gone'; return; }
      vis.phase = 'talk'; vis.yaw = -Math.PI / 2;
    }
  }
  if (vis.phase === 'talk') {
    if (agentIn(S)) deco.agent();
    else { vis.phase = 'say'; vis.t = V.sayS; vis.said = Object.keys(S.hires).length > vis.had ? C.bye : C.none; }
  }
  if (vis.phase === 'say') { vis.t -= dt; if (vis.t <= 0) { vis.phase = 'out'; vis.path = route(map, vis.x, vis.y, map.door[0], map.door[1]); } }
}
function walkVis(go) {
  while (go > 0 && vis.path.length) {
    const [tx, ty] = vis.path[0], dx = tx - vis.x, dy = ty - vis.y, d = Math.sqrt(dx * dx + dy * dy);
    vis.yaw = Math.atan2(dx, -dy);
    if (d <= go) { vis.x = tx; vis.y = ty; vis.path.shift(); go -= d; } else { vis.x += dx / d * go; vis.y += dy / d * go; go = 0; }
  }
}
function stepVisit(dt) {
  if (agentIn(S) || (vis && vis.agent && S.phase !== 'after' && S.phase !== 'closed' && S.phase !== 'done')) { stepAgent(dt); return; }
  if (S.phase !== 'after' || !S.card) { vis = null; return; }
  const V = CONFIG.story.visit, map = liveMap(S), P = S.player;
  if (!vis) {
    if (S.picked !== null) return;                       // answered before anyone came in (the auto player)
    const who = CONFIG.story.cards[S.card].who, at = [map.stoolX + 0.55, P.y];
    vis = { card: S.card, who, x: map.door[0], y: map.door[1], path: route(map, map.door[0], map.door[1], at[0], at[1]), phase: 'in', t: 0, look: [...who].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) };
  }
  if (vis.phase === 'in' || vis.phase === 'out') {
    walkVis(V.speed * dt);
    if (!vis.path.length) {
      if (vis.phase === 'out') { vis.phase = 'gone'; return; }
      vis.phase = 'talk'; vis.yaw = -Math.PI / 2;           // facing you across the bar
    }
  }
  if (vis.phase === 'talk' && S.picked !== null) { vis.phase = 'say'; vis.t = V.sayS; }
  if (vis.phase === 'say') { vis.t -= dt; if (vis.t <= 0) { vis.phase = 'out'; vis.path = route(map, vis.x, vis.y, map.door[0], map.door[1]); } }
}
function visitorUi() {
  if (!vis || vis.phase === 'gone') return null;
  const c = CONFIG.story.cast[vis.who];
  return { x: vis.x, y: vis.y, yaw: vis.yaw || 0, mode: vis.phase === 'in' || vis.phase === 'out' ? 'walk' : 'stand', look: vis.look, shirt: c.shirt, pants: c.pants, wear: REGS.list[vis.who] && REGS.list[vis.who].wear };
}
/* their answer, in a bubble over their head that you can read */
function drawSay() {
  /* the agent says what she is here for on the way in, and a word on the way out */
  const said = vis && vis.agent ? vis.said : S.said;
  const el = $('sayBubble'), on = !!vis && (vis.phase === 'say' || (!!vis.agent && vis.phase === 'in')) && !!said;
  el.classList.toggle('on', on);
  if (!on) return;
  if (el.dataset.t !== said) { el.dataset.t = said; el.innerHTML = '<span></span>'; el.querySelector('span').textContent = said; }
  renderer.project(vis.x, vis.y, 2.15, pt);
  el.style.transform = 'translate(' + Math.round(Math.max(8, Math.min(innerWidth - el.offsetWidth - 8, pt.x - el.offsetWidth / 2))) + 'px,' + Math.round(Math.max(70, pt.y - el.offsetHeight)) + 'px)';
}
function drawStory() {
  const here = !!vis && vis.phase === 'talk';
  const on = S.phase === 'after' && !!S.card && S.picked === null && here && !document.body.classList.contains('decorating');
  const el = $('story');
  el.classList.toggle('on', on);
  /* while someone is on their way in, or talking, the morning is theirs */
  document.body.classList.toggle('morning', S.phase === 'after' && !!vis && (vis.phase === 'in' || vis.phase === 'talk' || vis.phase === 'say'));
  if (!on || el.dataset.card === S.card) return;
  const C = CONFIG.story.cards[S.card], who = CONFIG.story.cast[C.who];
  el.dataset.card = S.card;
  $('storyWho').textContent = who.name;
  $('storyPic').innerHTML = '<img alt="" data-snap="' + snap.personKey(vis.look, REGS.list[C.who] ? REGS.list[C.who].wear : { shirt: who.shirt, pants: who.pants }) + '">';
  snap.fill(el);
  $('storyRole').textContent = who.role;
  $('storyText').textContent = C.text;
  $('storyBtns').innerHTML = C.choices.map((c, i) => '<button class="btn' + (i ? ' ghost' : '') + '" data-pick="' + i + '"><span>' + c.label + '</span><small>' + fxChips(c) + '</small></button>').join('');
}
$('storyBtns').addEventListener('click', (e) => {
  const b = e.target.closest('[data-pick]'); if (!b) return;
  command(S, 'pick', +b.dataset.pick);
});
function closeCards() { lvPick = null; shopPick = null; for (const id of ['results', 'padCard', 'menu', 'chapCard', 'book']) $(id).classList.remove('on'); $('how').hidden = true; $('how').classList.remove('on'); $('scrim').classList.remove('on'); }

/* THE CHAPTER CARD: what the next chapter asks for, ticked off, and the one thing to do next (sim.js nextStep). Opened from
   the menu, the night's card and the home screen: only ever by a button. */
function showChap() {
  const chap = chapNow(S), nx = nextChapter(CONFIG, chap), st = nextStep(S, CONFIG);
  const list = needsOf(CONFIG, nx.unlock, unlockInfo(CONFIG, S.no, S.built, S.hires, S.layout, S.chapter, chap, S.flags));
  $('chapEb').textContent = 'Now: ' + chapterLabel(CONFIG, S.chap);
  $('chapTitle').textContent = 'Next: ' + (nx.season ? nx.name : 'Chapter ' + nx.n + ', ' + nx.name);
  $('chapList').innerHTML = list.map(n => '<div class="' + (n.ok ? 'ok' : '') + '"><i>' + (n.ok ? '✓' : '✗') + '</i><span>' + n.label + '</span></div>').join('');
  $('chapStep').textContent = st.line;
  $('menu').classList.remove('on'); $('chapCard').classList.add('on'); $('scrim').classList.add('on'); paused = true;
}
function hideChap() {
  $('chapCard').classList.remove('on'); $('scrim').classList.remove('on'); paused = false;
}
$('chapBtn').addEventListener('click', showChap);
$('chapClose').addEventListener('click', hideChap);
$('hPubLine').addEventListener('click', showChap);
/* the menu, and how it works: only ever opened by a button */
let paused = false;
/* the first night holds still until the page knows whether the opening plays (decideOpening, below) */
let openingDecided = false, holdOpen = true;
$('menuBtn').addEventListener('click', () => { paintAcct(); paintMenuHead(); $('pauseBtn').hidden = !inNight(); $('menu').classList.add('on'); $('scrim').classList.add('on'); paused = true; });
$('closeMenu').addEventListener('click', () => { $('menu').classList.remove('on'); $('scrim').classList.remove('on'); paused = false; });

/* STEPPING AWAY (the owner's cozy plan, 2026-12-22: "Auto pause. The night stops by itself when you leave the app", and
   "Welcome back card ... Then a three count before the clock runs"). `rest` is that pause, and it is its own state, never
   `paused`: that one belongs to the cards you open yourself. While it is set the loop does not step the sim. Nothing
   else happens to the night: no command, no change to what is kept.
     away    the page is out of sight. Back within CONFIG.rest.awayS and the night just goes on.
     card    the card is up: the night, the time, who is waiting, the tray, the take. It waits for its button.
     count   3, 2, 1 over the room, and the clock runs. A tap skips it. Leaving again puts the card back. */
let rest = null, hidAt = 0;
const inNight = () => !!S && !S.done && (S.phase === 'service' || S.phase === 'last');
/* nothing stays held down while you are gone: a pour, a key */
function letGoAll() {
  release();
  if (S && S.player.pouring && !bot) command(S, 'stop');
  if (held.size) { held.clear(); sendSteer(); }
}
function paintRest(back) {
  const P = S.player, waits = S.patrons.filter(p => p.state === 'want' || p.state === 'ride'), wants = waits.filter(p => p.state === 'want');
  const m = wants.length ? moodOf(Math.max(0, Math.min(...wants.map(p => p.pat / p.patMax)))) : -1;
  const take = Math.round(S.take), f = Math.max(0, Math.min(1, take / S.goal));
  $('restEb').textContent = 'Night ' + S.no + ' · ' + dayName(CONFIG, S.no);
  $('restTitle').textContent = back ? 'Welcome back' : 'Paused';
  $('restHero').innerHTML = '<i class="pintG' + (take >= S.goal ? ' met' : '') + '" aria-hidden="true"><i><s style="height:' + (f * 100).toFixed(1) + '%"></s></i></i>'
    + '<span class="big"><small>The take</small><b>' + money(take) + '</b><em>of ' + money(S.goal) + '</em></span>'
    + '<span class="togo' + (take >= S.goal ? ' met' : '') + '">' + (take >= S.goal ? 'Goal met' : '<b>' + money(S.goal - take) + '</b><small>to go</small>') + '</span>';
  $('restTiles').innerHTML = '<div><b>' + clockOf(S, CONFIG).replace(/ ?([AP]M)$/, ' <i>$1</i>') + '</b><small>' + (S.phase === 'last' ? 'Last call' : 'The clock') + '</small></div>'
    + '<div' + (m > 0 ? ' role="group" aria-label="' + waits.length + ' waiting, ' + MOOD_SAY[m] + '"' : '') + '><b>' + waits.length + (m >= 0 ? moodFace(m) : '') + '</b><small>Waiting</small></div>'
    + '<div><b>' + P.tray.length + (P.tray.length ? '<span class="tk">' + P.tray.map(c => drinkIcon(c.d)).join('') + '</span>' : '') + '</b><small>On your tray</small></div>';
  /* your hand is off the pour, so the line is the one you come back to */
  $('restStep').textContent = goalOf({ ...S, player: { ...P, pouring: false } }, ctx).text;
}
function openRest(back) {
  if (!inNight()) { endRest(); return; }
  letGoAll(); hideCut();
  rest = { k: 'card', back }; paintRest(back);
  $('countIn').hidden = true; $('restCard').classList.add('on'); $('scrim').classList.add('on'); document.body.classList.add('resting');
  fitHud(); $('restGo').focus({ preventScroll: true });
}
function endRest() {
  if (!rest) return;
  const had = rest.k; rest = null;
  $('countIn').hidden = true; $('restCard').classList.remove('on'); document.body.classList.remove('resting');
  if (had === 'card') { $('scrim').classList.remove('on'); fitHud(); }
  if (document.activeElement && document.activeElement.closest('#restCard, #countIn')) document.activeElement.blur();
}
/* coming back into a night that was under way: Continue on the home, or a night the account brought in. A check that
   plays the page by itself (`bot`) has not been anywhere. */
function restBack() { if (!homeOn && !paused && !bot && inNight()) openRest(true); }
function startCount() {
  if (!rest || rest.k !== 'card') return;
  const back = rest.back; endRest();
  if (isCalm()) return;
  rest = { k: 'count', t: 0, n: 0, back };
  $('countIn').hidden = false; $('countIn').focus({ preventScroll: true });
  showCount(CONFIG.rest.count);
}
function showCount(n) {
  rest.n = n; const b = $('countN'); b.textContent = n; sound.knock(CONFIG.rest.count - n);
  b.animate([{ transform: 'scale(1.7)', opacity: 0 }, { transform: 'scale(.94)', opacity: 1, offset: 0.55 }, { transform: 'scale(1)', opacity: 1 }], { duration: 300, easing: 'cubic-bezier(.2,.8,.3,1)' });
}
function stepRest(dt) {
  if (!rest || rest.k !== 'count' || document.hidden) return;
  rest.t += dt * scale;   // the checks' clock: scale(0) holds a number still
  const n = CONFIG.rest.count - Math.floor(rest.t / CONFIG.rest.beatS);
  if (n <= 0) endRest(); else if (n !== rest.n) showCount(n);
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    if (!hidAt) hidAt = Date.now();   // the wall clock: performance.now stops on some phones while they sleep
    sound.sleep(); letGoAll();
    if (rest && rest.k === 'count') openRest(rest.back);
    else if (!rest && !paused && !homeOn && inNight()) rest = { k: 'away' };
    return;
  }
  const gone = hidAt ? Date.now() - hidAt : 0; hidAt = 0;
  if (rest && rest.k === 'away') { if (gone >= CONFIG.rest.awayS * 1000) openRest(true); else endRest(); }
});
$('restGo').addEventListener('click', startCount);
/* a tap at any moment of the count skips it, the first one included: whoever taps twice on the button wants to be in */
$('countIn').addEventListener('click', () => { if (rest && rest.k === 'count') endRest(); });
$('pauseBtn').addEventListener('click', () => { $('menu').classList.remove('on'); $('scrim').classList.remove('on'); paused = false; openRest(false); });
const soundBtn = $('soundBtn');
const soundLabel = () => { soundBtn.setAttribute('aria-pressed', sound.muted ? 'false' : 'true'); $('soundWord').textContent = sound.muted ? 'Off' : 'On'; };
/* the menu's top: you, the pub's name, the night and the cash */
function paintMenuHead() {
  const L = S && S.layout;
  $('menuPub').textContent = (L && L.name) || 'Your pub';
  $('menuSub').textContent = S ? 'Night ' + S.no + ' · ' + money(cashNow(S)) : '';
  if (S) { const nx = nextChapter(CONFIG, chapNow(S)); $('chapWord').textContent = nx.season ? nx.name : 'Chapter ' + nx.n;
    const n = Object.keys(S.regs).reduce((a, id) => a + heartsOf(CONFIG, S.regs[id]), 0);
    $('regsWord').textContent = n + (n === 1 ? ' heart' : ' hearts'); $('coastWord').textContent = S.coasters.length + ' of ' + coastersFor(CONFIG, S.coasters, S.flags).length; }
  $('menuPic').innerHTML = '<img alt="" data-snap="' + snap.personKey(ME_LOOK, wearOpts(CONFIG, L && L.me)) + '">';
  snap.fill($('menu'));
}
soundLabel();
soundBtn.addEventListener('click', () => { sound.setMuted(!sound.muted); soundLabel(); });
$('howBtn').addEventListener('click', () => { $('menu').classList.remove('on'); const h = $('how'); h.hidden = false; requestAnimationFrame(() => h.classList.add('on')); });
$('howClose').addEventListener('click', () => { $('how').classList.remove('on'); $('how').hidden = true; $('scrim').classList.remove('on'); paused = false; });
$('resetBtn').addEventListener('click', async () => {
  if (!confirm('Start over from night one? Your pub and cash go back to the start.')) return;
  const b = await store.reset();
  if (!b) { paintAcct('Could not reach your account. Try again in a minute.'); return; }
  bar = b; begin(); paused = false; closeCards(); paintAcct();
  /* starting over is a first night again: from the home screen, the opening plays on Play */
  if (homeOn) { try { localStorage.removeItem(SEEN_KEY); } catch (_) {} paintHome(); } else { movieShown++; startMovie(); }
});

/* a row in a list: a piece, a style, a drink, a look */
/* the price on the right is a pill: amber to buy, green when it is yours or on, grey when it is out of reach,
   a padlock when it is locked. `swatch` is a colour, or an icon (svg or a picture) when it starts with '<'. */
const DONE = /^(On|Hired|Built|Placed|Trained|Booked|Full|Coming|Ready|Wearing)$/;
const SVG_LOCK = '<svg viewBox="0 0 24 24"><rect x="5" y="11" width="14" height="10" rx="2.5" fill="currentColor"/><path d="M8 11V8a4 4 0 0 1 8 0v3" fill="none" stroke="currentColor" stroke-width="2.4"/></svg>';
const SVG_CHECK = '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const priceState = (price, disabled) => price === 'Locked' || price === 'Not yet' ? 'lock' : DONE.test(price) ? 'done' : disabled ? 'cant' : 'buy';
const pricePill = (price, st) => '<em class="price ' + st + '">' + (st === 'lock' ? SVG_LOCK : st === 'done' ? SVG_CHECK : '') + '<span>' + price + '</span></em>';
const picOf = (swatch) => swatch == null || swatch === '' ? '' : swatch.startsWith('<i') ? swatch : swatch[0] === '<' ? '<i class="ic">' + swatch + '</i>' : '<i class="sw" style="background:' + swatch + '"></i>';
/* a rendered picture (snap.js) in a row, by its key */
const snapPic = (key) => '<i class="ic pc"><img class="snapImg" alt="" data-snap="' + key + '"></i>';
function itemRow(label, sub, price, attrs, disabled, swatch) {
  const st = priceState(price, disabled);
  return '<button class="item ' + st + (disabled ? ' locked' : '') + '" ' + attrs + (disabled ? ' aria-disabled="true"' : '') + '>' + picOf(swatch) + '<span><b>' + label + '</b><small>' + sub + '</small></span>' + pricePill(price, st) + '</button>';
}
/* a card in a grid: a picture on top (a rendered piece, a swatch, an icon), the name, a line, the price */
function itemCard(label, sub, price, attrs, disabled, pic) {
  const st = priceState(price, disabled);
  return '<button class="item card2 ' + st + (disabled ? ' locked' : '') + '" ' + attrs + (disabled ? ' aria-disabled="true"' : '') + '><i class="pic">' + (pic || '') + '</i><span><b>' + label + '</b><small>' + sub + '</small></span>' + pricePill(price, st) + '</button>';
}
/* what a thing to wear looks like: a colour is a chip of it, anything with a shape is you wearing it */
const wearPic = (part, id, me) => /^(skin|hairColor|eyes)$/.test(part) ? CONFIG.wardrobe[part][id].color : snapPic(snap.personKey(ME_LOOK, wearOpts(CONFIG, { ...me, [part]: id }), /^(body|bottom|shoes|apron)$/.test(part)));
/* YOUR LOOK as rows: in Decorate after close, and on the home screen before the night opens. Feats hand you some;
   some cost once. */
function wearRows() {
  const WR = CONFIG.wardrobe, me = (S.layout && S.layout.me) || {}, cash = cashNow(S), out = [];
  for (const part of WR.order) {
    out.push('<h5>' + WR.names[part] + '</h5>');
    for (const id in WR[part]) {
      const w = WR[part][id], cur = me[part] === id, owned = ownsWear(S, CONFIG, part, id), locked = w.unlock && !S.feats.includes(w.unlock);
      if (w.gift && !owned) continue;   // from the daily gift: here once it is yours
      const sub = locked ? 'Locked. ' + CONFIG.feats[w.unlock].text : cur ? 'Wearing it.' : owned ? 'Yours.' : '';
      out.push(itemRow(w.name, sub, cur ? 'On' : locked ? 'Locked' : owned ? 'Wear' : money(w.cost), 'data-wear="' + part + ':' + id + '"', cur || locked || (!owned && cash < w.cost), wearPic(part, id, me)));
    }
  }
  return out;
}

/* ---------------------------------------------------------------- DECORATE */
/* pictures for the screens that are not the game: portraits and pieces (snap.js) */
/* The studio (snap.js) is asked for with the first picture somebody opens, not at the start. A key names a picture. */
const snap = (() => {
  let real = null, coming = null; const waiting = new Set();
  const load = () => (coming = coming || import('./snap.js?v=90').then((M) => { real = M.createSnap(CONFIG); for (const el of waiting) real.fill(el); waiting.clear(); }, () => { setTimeout(() => { coming = null; if (waiting.size) load(); }, 1500); }));
  return {
    fill(el) { if (real) return real.fill(el); waiting.add(el); load(); }, stop(el) { waiting.delete(el); if (real) real.stop(el); }, get: (k) => (real ? real.get(k) : undefined), load,
    /* a person: their look, and the options people.js draws them with */
    personKey: (look, opts, full) => 'p:' + (look | 0) + ':' + encodeURIComponent(JSON.stringify(opts || {})) + (full ? ':full' : ''),
    levelKey: (id, lv, styles) => 'l:' + id + ':' + lv + ':' + encodeURIComponent(JSON.stringify(styles || {})),
  };
})();
const deco = (() => {
  const el = $('deco'), list = $('decoList'), tabs = $('decoTabs'), slotsEl = $('slots');
  let sel = null;   // the piece whose own page is open: { id, uid, fin }. No uid: one to buy, or to bring back
  let open = false, tab = 'build', mode = null, line = 'tap0', findFor = null, letGo = null;   // mode: { kind: 'place', id, gx, gy, rot, uid? } or { kind: 'hang', id, uid? }
  /* THE SHOP (the owner, 2026-12-10: "The pads on the floor are hard to press accurately and hard to read. We need a new
     way of doing this"). Everything bought after hours is a row in one list with five tabs. A tab with more than one page
     shows them as chips under the tabs. An upgrade or a level is picked from its row: the shop steps aside, the camera goes
     to the spot, and the card there buys it. */
  const TABS = [['build', 'Build', ['build']], ['levels', 'Levels', ['levels']], ['furnish', 'Furnish', ['seats', 'floor', 'back', 'wall', 'look']], ['staff', 'Staff', ['staff']], ['menu', 'Menu', ['menu', 'events']]];
  const PAGE = { seats: 'Seats', floor: 'Decor', back: 'Back wall', wall: 'Walls', look: 'Look', menu: 'Drinks', events: 'This week' };
  const groupOfTab = (t) => TABS.find(g => g[2].includes(t)) || TABS[0];
  const subs = $('decoSub');
  /* each tab has its icon and its own title over the list */
  const TI = (d) => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + d + '</svg>';
  const TAB_ICON = {
    build: TI('<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>'),
    levels: TI('<path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.5 6.7 19.4l1.2-6L3.4 9.3l6-.7z"/>'),
    furnish: TI('<path d="M7 4h10v8H7z"/><path d="M5 12h14v3H5zM7 15v6M17 15v6"/>'),
    staff: TI('<circle cx="12" cy="8" r="3.6"/><path d="M4.5 20.5c1-4 4-6 7.5-6s6.5 2 7.5 6"/>'),
    events: TI('<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>'),
    menu: TI('<path d="M7 3h10l-1.5 17h-7z"/><path d="M7.6 9h8.8"/>'),
    seats: TI('<path d="M7 4h10v8H7z"/><path d="M5 12h14v3H5zM7 15v6M17 15v6"/>'),
    floor: TI('<path d="M8 21h8l-1-6H9z"/><path d="M12 15c0-4-4-5-6-9 4 0 6 2 6 5 0-3 2-6 6-6-1 4-5 5-6 10"/>'),
    wall: TI('<rect x="4" y="4" width="16" height="16" rx="1.5"/><path d="M4 16l5-5 4 4 3-3 4 4"/><circle cx="15.5" cy="8.5" r="1.4"/>'),
    look: TI('<path d="M8 3l-5 3 2 5 3-1v11h8V10l3 1 2-5-5-3c-.5 2-2 3-4 3s-3.5-1-4-3z"/>'),
  };
  const TITLES = { build: 'Build', levels: 'Levels', staff: 'Your staff', events: 'This week', menu: 'The menu', seats: 'Seats', floor: 'Decor', back: 'The back wall', wall: 'Walls', look: 'The look' };
  tabs.innerHTML = TABS.map(([k, n, pages]) => '<button data-top="' + k + '" data-tab="' + pages[0] + '">' + TAB_ICON[k] + '<span>' + n + '</span></button>').join('');
  /* a tab opens on the page it was last left at */
  const lastPage = {};
  const go = (t) => { if (tab !== t) list.scrollTop = 0; tab = t; lastPage[groupOfTab(t)[0]] = t; mode = null; sel = null; render(); };
  tabs.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; if (groupOfTab(tab)[0] !== b.dataset.top) go(lastPage[b.dataset.top] || b.dataset.tab); });
  subs.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) go(b.dataset.tab); });
  $('decoBtn').addEventListener('click', () => api.show());
  /* picked from a row: the shop steps aside and the room shows the spot */
  function pick(kind, id) {
    api.close();
    if (kind === 'lv') { shopPick = null; lvPick = id; lvQuiet = 0; lvHold = null; lvFrames = 0; const at = lvAt(id); if (at) renderer.look(at[0], at[1]); }
    else { lvPick = null; shopPick = id; const pd = liveMap(S).pads[id]; if (pd) renderer.look(pd.x, pd.y); }
  }
  const pips = (lv, max) => '<span class="pips">' + Array.from({ length: max }, (_, i) => '<s' + (i < lv ? ' class="f"' : '') + '></s>').join('') + '</span>';
  $('decoClose').addEventListener('click', () => api.close());
  const cash = () => cashNow(S);
  /* what a piece does to the room's vibe, as a short line: 'Sports +3, Dive +1' */
  const VSHORT = VIBE_WORD;
  const tagLine = (tags) => tags ? Object.keys(tags).map(t => VSHORT[t] + ' +' + tags[t]).join(', ') + '.' : '';
  /* a checklist: what it needs, ticked off */
  /* the vibe meter: what the room reads as, and who that draws */
  const VCOL = { sports: '#3db8ff', dive: '#ff8a3d', lounge: '#c07aff', pub: '#5fd38a', party: '#ff5ab0', wine: '#b8304a', cocktail: '#ffd24a' };
  const DRAWS = { sports: 'fans', dive: 'regulars', lounge: 'couples on dates', pub: 'regulars and the after-work crowd', party: 'the party crowd', wine: 'the wine crowd and couples', cocktail: 'the cocktail crowd' };
  function vibeMeter() {
    const v = vibeProfile(CONFIG, S.built, S.layout);
    const nm = CONFIG.vibes.names[v.top].toLowerCase();
    return '<div class="vibe"><p>Your pub reads as ' + an(nm).slice(0, -nm.length) + '<b>' + nm + '</b>. It draws ' + DRAWS[v.top] + '.</p>' +
      '<div class="vbar">' + Object.keys(CONFIG.vibes.names).map(t => '<i style="width:' + (v.share[t] * 100).toFixed(1) + '%;background:' + VCOL[t] + '"></i>').join('') + '</div>' +
      '<div class="vkey">' + Object.keys(CONFIG.vibes.names).map(t => '<span style="--c:' + VCOL[t] + '">' + VSHORT[t] + ' ' + Math.round(v.share[t] * 100) + '%</span>').join('') + '</div></div>';
  }
  const row = itemRow;
  /* STAFF (the owner, 2026-12-03: "you pay recruiters to go out and look for hires, and they come back with a list of
     employees that have different strengths and weaknesses"). Each role: who you have, or how to look for one, then
     the applicants an ad brought. Then the glass shelves. */
  const R = CONFIG.recruit;
  const bars = (role, st) => '<span class="stats">' + CONFIG.hires[role].stats.map(k => '<span class="st"><i>' + R.names[k] + '</i><u><s style="width:' + st[k] * 10 + '%"></s></u><b>' + st[k] + '</b></span>').join('') + '</span>';
  const traits = (st) => { const t = []; for (const k in st) { if (st[k] >= R.goodAt) t.push('<i class="good">' + R.good[k] + '</i>'); else if (st[k] <= R.badAt) t.push('<i class="bad">' + R.bad[k] + '</i>'); } return t.length ? '<span class="traits">' + t.join(' ') + '</span>' : ''; };
  const does = (role) => { const h = CONFIG.hires[role]; return h.stats.map(k => R.names[k] + ' ' + h.does[k]).join('. ') + '.'; };
  /* the clothes a hire works in: the same as they wear in the room (render.js) */
  const UNIFORM = { server: { shirt: 0xb8262b, apron: true }, bartender: { shirt: 0x24508f, apron: true }, security: { shirt: 0x111111, apron: false }, barback: { shirt: 0x3f6b3a, apron: true }, cook: { shirt: 0xf3efe6, apron: true } };
  const uniform = (role) => ({ ...UNIFORM[jobOf(CONFIG, role)], pants: 0x1c1c1c });
  const portrait = (look, opts, cls) => '<img class="snapImg ' + (cls || '') + '" alt="" data-snap="' + snap.personKey(look, opts) + '">';
  const roleLook = (role) => ({ server: 9001, bartender: 9002, security: 9003, barback: 9004, cook: 9005 })[jobOf(CONFIG, role)];
  function staffRows() {
    const out = [], ch = S.chapter, L = S.applicants;
    out.push('<p class="note">Post a job tonight. The hiring agent brings the list tomorrow, before you open. A better ad brings better people.</p>');
    /* a second pair of hands sits right under the job it doubles */
    const jobs = Object.keys(CONFIG.hires).filter(k => !CONFIG.hires[k].same).flatMap(k => [k, ...Object.keys(CONFIG.hires).filter(j => CONFIG.hires[j].same === k)]);
    for (const id of jobs) {
      const h = CONFIG.hires[id], have = !!S.hires[id], job = jobOf(CONFIG, id);
      /* a second pair of hands is a job only once the first is filled */
      if (h.same && !S.hires[h.same]) continue;
      if (have) {
        const c = S.crew[id], st = crewStats(CONFIG, S.crew, id), nm = c ? c.name : 'Your ' + h.name.toLowerCase();
        out.push('<div class="staff on"><div class="sPic">' + portrait(c ? c.look : roleLook(id), uniform(id)) + '</div><div class="sMain"><small class="role">' + h.name + (S.hires[id] > 1 ? ' · Trained' : '') + '</small><b>' + nm + '</b>' +
          '<span class="wage">' + money(wageOf(CONFIG, S.crew, id)) + ' a night</span>' + bars(id, st) + '</div></div>');
        const T = CONFIG.train[id], acts = [];
        if (T) { const done = S.hires[id] > 1; acts.push(row(done ? 'Trained' : 'Train ' + (c ? c.name : 'them'), T.blurb, done ? 'Trained' : money(T.cost), 'data-train="' + id + '"', done || cash() < T.cost)); }
        acts.push(row(letGo === id ? 'Tap again to let them go' : 'Let ' + (c ? c.name : 'them') + ' go', 'Frees the job. The fee is not paid back.', letGo === id ? 'Sure?' : 'Let go', 'data-fire="' + id + '"', false));
        out.push('<div class="acts">' + acts.join('') + '</div>');
        continue;
      }
      const later_ = (h.chapter || 1) > ch, needs = h.needs && !S.built[h.needs];
      const hn = needsOf(CONFIG, h.unlock, unlockInfo(CONFIG, S.no, S.built, S.hires, S.layout, S.chapter, chapLive())), short = hn.some(n => !n.ok);
      const shut = later_ || needs || short;
      const why = later_ ? 'Opens in Chapter ' + h.chapter + ': ' + chapterName(CONFIG, h.chapter) + '.' : needs ? 'Needs the ' + CONFIG.economy.upgrades[h.needs].name.toLowerCase() + '.' : h.blurb + checklist(hn);
      out.push('<div class="staff open' + (shut ? ' shut' : '') + '"><div class="sPic empty">' + TAB_ICON.staff + '</div><div class="sMain"><small class="role">Open job' + (h.same ? ' · a second one' : '') + '</small><b>' + h.name + '</b><small>' + (shut ? why : h.blurb + ' ' + does(id)) + '</small></div></div>');
      if (shut) continue;
      const list_ = L && L.role === job && !L.agent ? L.list : null;
      /* an ad is out: the agent brings its list in the morning, and one ad is out at a time */
      if (S.adOut) { out.push(row(S.adOut.role === job ? 'Ad posted' : 'Post a job', S.adOut.role === job ? R.ads[S.adOut.ad].name + '. The hiring agent brings the list tomorrow.' : 'One ad at a time. The agent comes tomorrow.', S.adOut.role === job ? 'Posted' : 'Post', 'data-none="1"', true)); continue; }
      if (list_) out.push('<button class="item see buy" data-see="' + id + '"><span><b>See ' + list_.length + ' applicant' + (list_.length > 1 ? 's' : '') + '</b><small>From the ' + R.ads[L.ad].name.toLowerCase() + '.</small></span>' + pricePill('Open', 'buy') + '</button>');
      out.push(row(findFor === id ? 'Close' : list_ ? 'Post a new ad' : 'Post a job', 'Pick where to post it. The agent brings the list tomorrow.', findFor === id ? 'Close' : 'Post', 'data-find="' + id + '"', false));
      if (findFor === id) {
        const ADI = { sign: '🪧', paper: '📰', online: '💻', agency: '🤝' };
        out.push('<div class="ads">' + Object.keys(R.ads).map(ad => {
          const A = R.ads[ad], soon = (A.chapter || 1) > ch;
          return itemCard(A.name, (soon ? 'Opens in Chapter ' + A.chapter + '.' : A.blurb) + '<span class="adMeta">' + A.n + ' applicants · rated ' + A.lo + '-' + A.hi + '</span>' + stars(A.lo, A.hi), soon ? 'Locked' : money(A.cost), 'data-ad="' + id + ':' + ad + '"', soon || cash() < A.cost, '<span class="emo">' + ADI[ad] + '</span>');
        }).join('') + '</div>');
      }
    }
    /* GLASSES: buy more of a kind while the shelves have room */
    const space = glassSpace(CONFIG, S.layout), kinds = [];
    for (const d of onMenu(CONFIG, S.built, S.layout)) { const g = CONFIG.drinks[d] && glassFor(CONFIG, CONFIG.drinks[d]); if (g && !kinds.includes(g)) kinds.push(g); }
    out.push('<h4>Glasses</h4>');
    out.push('<p class="note">Your shelves hold ' + space + ' extra sets of each glass. Every room you add holds ' + CONFIG.glasses.buy.perRoom + ' more.</p>');
    for (const g of kinds) {
      const G = CONFIG.glasses.racks[g], n = S.glassBuy[g] || 0, full = n >= space;
      out.push(row(G.one, rackSize(CONFIG, S.built, g, S.glassBuy) + ' on the rack. ' + (full ? 'The shelf is full.' : n + ' of ' + space + ' extra sets.') + '<span class="meter">' + '<i></i>'.repeat(n) + '<u></u>'.repeat(Math.max(0, space - n)) + '</span>', full ? 'Full' : '+' + CONFIG.glasses.buy.n + ' · ' + money(G.cost), 'data-glass="' + g + '"', full || cash() < G.cost, glassArt(g)));
    }
    return out;
  }
  /* THE HIRE SCREEN (the owner, 2026-12-03, of Game Dev Story's: "a good layout and I like it"). One applicant at a
     time: their name and wage up top, their portrait, their ratings as bars with the number, an overall bar, what
     they say, the fee, and Hire. Arrows or a swipe page through the list; the dots show where you are. */
  const hire = (() => {
    const H = $('hire'); let role = null, at = 0, key = '';
    const SI = { speed: '<svg viewBox="0 0 24 24"><path d="M13 2L4 14h7l-1 8 9-12h-7z" fill="currentColor"/></svg>', skill: '<svg viewBox="0 0 24 24"><path d="M7 3h10l-1.5 17h-7z" fill="currentColor"/></svg>', charm: '<svg viewBox="0 0 24 24"><path d="M12 21s-8-5-8-11a4.5 4.5 0 0 1 8-3 4.5 4.5 0 0 1 8 3c0 6-8 11-8 11z" fill="currentColor"/></svg>' };
    const saysOf = (c) => { const k = Object.keys(c.st).sort((a, b) => c.st[b] - c.st[a])[0], avg = Object.values(c.st).reduce((a, b) => a + b, 0) / Object.keys(c.st).length; const L = R.says[avg < 4 ? 'green' : k]; return L[c.look % L.length]; };
    let wait = 0;
    function draw() {
      const A = S.applicants;
      /* a new ad lands on the next step of the sim: wait for it a moment before giving up */
      if (!A || A.role !== role) { if (role && !ag && wait++ < 12) setTimeout(draw, 100); else close(); return; }
      wait = 0;
      /* the job this list fills next: the job itself, or its second pair of hands. None left: the list is done. */
      const slot = slotFor(S, CONFIG, role);
      if (ag && !slot && A.hired) { close(); return; }
      const list = A.list, n = list.length; at = Math.max(0, Math.min(n - 1, at));
      const c = list[at], h = CONFIG.hires[role], ks = h.stats, avg = ks.reduce((a, k) => a + c.st[k], 0) / ks.length, can = cash() >= c.fee && !!slot;
      $('hireTitle').textContent = ag ? 'Who applied' : 'Hire ' + an(h.name.toLowerCase());
      $('hireSub').textContent = (ag ? h.name + ' · from the ' : 'From the ') + R.ads[A.ad].name.toLowerCase() + ' · ' + money(cash()) + ' in the till';
      $('hireBack').textContent = ag ? (A.hired ? 'Done' : 'Decline') : '‹ Back';
      $('hireCard').innerHTML =
        '<div class="apTop"><div class="apName"><b>' + c.name + '</b><small>' + h.name + ' · ' + (at + 1) + ' of ' + n + '</small></div><div class="apWage"><small>Wage</small><b>' + money(c.wage) + '</b><small>a night</small></div></div>' +
        '<div class="apBody"><div class="apPic">' + portrait(c.look, {}, 'big') + '<span class="apLvl">' + avg.toFixed(1) + '</span></div>' +
        '<div class="apStats">' + ks.map(k => '<div class="apSt ' + k + '"><i>' + SI[k] + '</i><span><small>' + R.names[k] + '</small><em>' + h.does[k] + '</em></span><b>' + c.st[k] + '</b><u><s style="width:' + c.st[k] * 10 + '%"></s></u></div>').join('') + '</div></div>' +
        '<div class="apPow"><small>Overall</small><u><s style="width:' + avg * 10 + '%"></s></u></div>' +
        '<p class="apSay">“' + saysOf(c) + '”</p>' + traits(c.st) +
        '<div class="apDeal"><span><small>Signing fee</small><b>' + money(c.fee) + '</b></span><button class="btn" id="hireBtn"' + (can ? '' : ' disabled') + '>' + (can ? 'Hire ' + c.name : slot ? 'Not enough cash' : 'No job open') + '</button></div>';
      /* a new face starts at the top of the card (the card scrolls on a wide phone) */
      if (key !== c.name) { key = c.name; $('hireCard').scrollTop = 0; }
      $('hireDots').innerHTML = list.map((_, i) => '<i class="' + (i === at ? 'on' : '') + '"></i>').join('');
      $('hirePrev').disabled = at === 0; $('hireNext').disabled = at === n - 1;
      snap.fill($('hireCard'));
      $('hireBtn').addEventListener('click', () => {
        const r0 = role, nm = c.name; command(S, 'hire', role, at);
        /* the agent's list stays up: you can hire another, or close it */
        if (ag) { $('hireBtn').disabled = true; setTimeout(() => { if (role) draw(); }, 200); return; }
        close(); setTimeout(() => { if (S.crew[r0] && S.crew[r0].name === nm || S.hires[r0]) banner(nm + ' is hired!'); render(); }, 150);
      });
    }
    /* `ag`: the hiring agent handed you this list before opening (the owner, 2026-12-10). Nothing else can be done
       until it is closed, by hiring or by declining, and closing it hands the list back (`dismiss`). */
    let ag = false, sent = null;
    function show(r, i, agent) { role = r; at = i || 0; wait = 0; ag = !!agent; H.classList.add('on'); H.classList.toggle('agent', ag); document.body.classList.add('hiring'); setTimeout(draw, 60); }
    function close() {
      if (ag && agentIn(S)) { command(S, 'dismiss'); sent = S; }
      H.classList.remove('on'); document.body.classList.remove('hiring'); role = null; ag = false;
    }
    const go = (d) => { at += d; draw(); };
    $('hirePrev').addEventListener('click', () => go(-1)); $('hireNext').addEventListener('click', () => go(1));
    $('hireBack').addEventListener('click', () => { const was = ag; close(); if (!was) render(); });
    /* a swipe pages too */
    let sx = null;
    $('hireCard').addEventListener('pointerdown', (e) => { sx = e.clientX; });
    $('hireCard').addEventListener('pointerup', (e) => { if (sx == null) return; const d = e.clientX - sx; sx = null; if (Math.abs(d) > 50 && S.applicants) { const n = S.applicants.list.length; if (d < 0 && at < n - 1) go(1); else if (d > 0 && at > 0) go(-1); } });
    return { show, close, open: () => !!role, agent: () => { if (!role && sent !== S && agentIn(S)) show(S.applicants.role, 0, true); } };
  })();
  /* the level an ad brings, as five stars: the low end solid, up to the high end outlined */
  const stars = (lo, hi) => '<span class="stars">' + [1, 2, 3, 4, 5].map(k => '<i class="' + (k * 2 <= lo ? 'f' : k * 2 - 1 <= hi ? 'h' : '') + '">★</i>').join('') + '</span>';
  /* ---------------- the pieces to furnish with, and each one's own page */
  const lvPic = (d) => d.seats && !d.styles ? pieceLevel(S.layout, 'tables') : 1;
  const itemPic = (id, fin, cls) => '<img class="snapImg' + (cls ? ' ' + cls : '') + '" alt="" data-snap="i:' + id + ':' + lvPic(CONFIG.items[id]) + (fin ? ':' + fin : '') + '">';
  const placed = (id) => S.layout.items.filter(o => o.id === id);
  /* why it cannot be bought yet, or nothing */
  const lockOf = (id) => { const d = CONFIG.items[id]; return isAway(S.layout, id) || itemUnlocked(S, CONFIG, id) ? '' : d.unlock ? 'Locked. ' + CONFIG.feats[d.unlock].text : (d.chapter || 1) > S.chapter ? 'Opens in Chapter ' + d.chapter + '.' : d.wait || 'Not yet.'; };
  /* what it does, in a few words. Every number in it is the game's own */
  const doesOf = (id) => { const d = CONFIG.items[id]; return (d.seats ? 'Seats ' + d.seats + '. ' : '') + (d.patio ? 'Patio only. ' : '') + (d.wall ? 'Against a wall. ' : '') + (d.blurb ? d.blurb + ' ' : '') + (CONFIG.games[id] ? 'Some stay for one more. ' : ''); };
  function pieceCard(id) {
    const d = CONFIG.items[id], L = S.layout, here = placed(id), full = d.max && here.length >= d.max, lock = here.length ? '' : lockOf(id), away = isAway(L, id);
    const fin = d.styles ? finishOf(d, here[0] || L.away.find(o => o.id === id)) : null, price = lock ? 'Locked' : full ? (d.styles ? 'Yours' : 'Placed') : away ? 'Yours' : d.cost ? money(d.cost) : 'Free';
    /* one with finishes opens its own page, money or not: looking is free */
    return itemCard(d.name, lock || doesOf(id) + tagLine(d.tags), price, 'data-item="' + id + '"', !!lock || (d.styles ? false : full || cash() < d.cost), itemPic(id, fin));
  }
  /* what stands in each spot along the back wall */
  function spotRows() {
    const map = liveMap(S), rows = map.spots.filter(s => s.id !== 'door').map(s => { const o = S.layout.items.find(q => q.spot === s.id), d = o && CONFIG.items[o.id]; return row(s.name, d ? d.name + ', ' + d.styles[finishOf(d, o)].toLowerCase() + '.' : 'Empty. Pick a big piece for it.', d ? 'Change' : 'Empty', d ? 'data-own="' + o.uid + '"' : 'data-spot="' + s.id + '"', !d, d ? '<span class="pic">' + itemPic(o.id, finishOf(d, o)) + '</span>' : ''); });
    const more = !S.layout.wide ? CONFIG.expand.wide : !S.layout.wide2 ? CONFIG.expand.wide2 : null;
    return ['<h4>What stands where</h4>', '<div class="spots">' + rows.join('') + '</div>'].concat(more ? ['<p class="note">' + more.name + ' for more room along the wall.</p>'] : []);
  }
  /* ONE PIECE'S PAGE: its picture, every finish as a picture, and what can be done with it. Free to change once it is yours. */
  function piecePage() {
    const { id, uid } = sel, d = CONFIG.items[id], L = S.layout, it = uid ? L.items.find(o => o.uid === uid) : null;
    if (uid && !it) { sel = null; return []; }
    const away = !it && L.away.find(o => o.id === id), fin = it ? finishOf(d, it) : (d.pet && away ? null : sel.fin) || finishOf(d, away), out = [], fixed = d.pet && (it || away), short = !it && !away && cash() < d.cost;
    out.push('<button class="item backrow" data-act="back"><span><b>‹ All pieces</b></span></button>');
    out.push('<div class="pieceTop">' + itemPic(id, fin, 'big') + '<span><b>' + d.name + '</b><small>' + doesOf(id) + tagLine(d.tags) + '</small><em>' + (it ? 'Yours' : away ? 'Yours. In the back room.' : money(d.cost)) + '</em></span></div>');
    const act = (a, t, sub, price, off) => out.push(row(t, sub, price, 'data-act="' + a + '"', !!off));
    if (!it) act('place', away ? 'Bring it back' : d.pet ? 'Take it in' : 'Buy it', short ? money(d.cost - cash()) + ' short.' : 'Next: pick where it goes.', away ? 'Free' : money(d.cost), short);
    out.push('<h4>' + (d.pet ? (fixed ? 'Your dog' : 'Which dog is it?') : id === 'pinball' ? 'Which machine' : 'Finish') + '</h4>');
    if (!fixed) out.push('<p class="note">' + (d.pet ? 'Look closely. Whoever moves in stays.' : it || away ? 'Free to change, any time after hours.' : 'Pick any. Changing it later is free.') + '</p>');
    out.push('<div class="grid3 fins">' + Object.keys(d.styles).filter(f => !fixed || f === fin).map(f => itemCard(d.styles[f], '', f === fin ? (it || away ? 'On' : 'Picked') : it || away ? 'Free' : 'Pick', 'data-fin="' + f + '"', false, itemPic(id, f)).replace('class="item', 'class="' + (f === fin ? 'on ' : '') + 'item')).join('') + '</div>');
    if (it) {
      if (!(d.spot && liveMap(S).spots.filter(s => !canSpot(liveMap(S), CONFIG, id, s.id)).length < 2)) act('move', 'Move it', d.spot ? 'Swap places with another, or take an empty spot.' : 'Somewhere else in the pub.', 'Move');
      if (d.spot || d.pet) act('stow', d.pet ? 'Send it to the back room' : 'Put it away', d.pet ? 'It naps by the boiler. Bring it back any time.' : 'It stays yours. Bring it back for nothing.', 'Free');
      if (!d.pet) act('sell', 'Sell it', 'Half of what it cost.', money(Math.floor(d.cost * CONFIG.sellBack)));
      if (!d.max) act('another', 'Another one', 'One more, in any finish.', money(d.cost), cash() < d.cost);
    } else {
      const have = placed(id); if (have.length) out.push('<h4>In the pub</h4>', '<div class="spots">' + have.map(o => row(d.styles[finishOf(d, o)], 'Change it, move it or sell it.', 'Open', 'data-own="' + o.uid + '"', false, '<span class="pic">' + itemPic(id, finishOf(d, o)) + '</span>')).join('') + '</div>');
    }
    return out;
  }
  const lookAt = (o) => { const map = liveMap(S), c = o.wall ? null : placeOf(map, CONFIG.items[o.id], o); if (c) renderer.look(c.cx, c.cy); else if (o.wall === 'b') renderer.look(o.at, 13.5); else renderer.look(map.w - 0.5, o.at); };
  function openPiece(id, uid) { const d = CONFIG.items[id]; sel = { id, uid: uid || (d.max === 1 && placed(id)[0] ? placed(id)[0].uid : null), fin: null }; mode = null; const o = sel.uid && S.layout.items.find(q => q.uid === sel.uid); if (o) lookAt(o); list.scrollTop = 0; render(); }
  function doPiece(a) {
    const { id, uid } = sel;
    if (a === 'back') { sel = null; render(); return; }
    if (a === 'place' || a === 'another') { if (a === 'another') { sel = { id, uid: null, fin: null }; render(); return; } start(id, null, sel.fin); return; }
    if (a === 'move') { const o = S.layout.items.find(q => q.uid === uid); start(id, uid); if (o && o.gx != null) { mode.gx = o.gx; mode.gy = o.gy; mode.rot = o.rot; showMode(); } return; }
    if (a === 'stow') command(S, 'stow', uid); else if (a === 'sell') command(S, 'remove', uid);
    sel = null; later();
  }
  const SURF = { floor: 'Floor', walls: 'Walls', bartop: 'Bar top', stools: 'Stools', neon: 'Neon', lamps: 'Lamps' };
  function render() {
    const grp = groupOfTab(tab);
    for (const b of tabs.children) b.classList.toggle('on', b.dataset.top === grp[0]);
    subs.innerHTML = grp[2].length > 1 ? grp[2].map(t => '<button data-tab="' + t + '"' + (t === tab ? ' class="on"' : '') + '>' + PAGE[t] + '</button>').join('') : '';
    $('decoCash').textContent = money(cash());
    $('decoTitle').textContent = TITLES[tab] || 'Your pub';
    /* the vibe meter where what you pick changes it: the room, the menu and the look */
    $('decoVibe').innerHTML = sel || tab === 'staff' || tab === 'events' || tab === 'levels' ? '' : vibeMeter();
    list.classList.toggle('grid', !sel && /^(seats|floor|back|wall)$/.test(tab));
    const L = S.layout, out = [];
    if (tab === 'build') {
      /* every upgrade the pub has room for, the ones you can pay for first */
      const pads = liveMap(S).pads, can = [], save = [], wait = [], done = [];
      for (const id of upgradeList(CONFIG)) {
        const u = CONFIG.economy.upgrades[id]; if (!pads[id]) continue;
        if (S.built[id]) { done.push(u.name); continue; }
        if ((u.chapter || 1) > S.chapter) { wait.push([id, u, 'Opens in Chapter ' + u.chapter + ': ' + chapterName(CONFIG, u.chapter) + '.']); continue; }
        const miss = u.unlock ? needsOf(CONFIG, u.unlock, unlockInfo(CONFIG, S.no, S.built, S.hires, S.layout, S.chapter, chapLive(), S.flags)).filter(n => !n.ok) : [];
        if (miss.length) wait.push([id, u, 'Needs: ' + miss[0].label + '.']);
        else (cash() >= u.cost ? can : save).push([id, u, u.blurb]);
      }
      const upRow = ([id, u, sub], st) => '<button class="item ' + st + (st === 'lock' ? ' locked' : '') + '" data-up="' + id + '">' + snapPic('u:' + id) + '<span><b>' + u.name + '</b><small>' + sub + (st === 'cant' ? ' ' + money(u.cost - cash()) + ' short.' : '') + '</small></span>' + pricePill(money(u.cost), st) + '</button>';
      if (can.length) { out.push('<h4>You can buy</h4>'); for (const r of can) out.push(upRow(r, 'buy')); }
      if (save.length) { out.push('<h4>Save up for</h4>'); for (const r of save.sort((x, y) => x[1].cost - y[1].cost)) out.push(upRow(r, 'cant')); }
      if (wait.length) { out.push('<h4>Later</h4>'); for (const r of wait) out.push(upRow(r, 'lock')); }
      out.push('<h4>A bigger pub</h4>');
      for (const id in CONFIG.expand) {
        const e = CONFIG.expand[id], have = !!L[id], needs = e.needs && !L[e.needs];
        out.push(row(e.name, have ? 'Built.' : needs ? 'Needs: ' + CONFIG.expand[e.needs].name + '.' : e.blurb, have ? 'Built' : money(e.cost), 'data-expand="' + id + '"', have || needs || cash() < e.cost, snapPic('x:' + id)));
      }
      if (done.length) out.push('<p class="note">Built: ' + done.join(', ') + '.</p>');
    } else if (tab === 'levels') {
      /* every piece you can upgrade (the owner, 2026-12-09: "upgrade everything in their bar"): its level, what it does, the price */
      const U = CONFIG.upgrade;
      out.push('<p class="note">Each level makes the piece a little better, and you see it change in the room.</p>');
      for (const id in U.pieces) {
        const d = U.pieces[id]; if (d.needs && !S.built[d.needs]) continue;
        if (!lvAt(id)) continue;
        const lv = pieceLevel(L, id), block = levelBlock(CONFIG, L, S.built, S.chapter, id), top = block === 'max', cost = top ? 0 : levelCost(CONFIG, id, lv);
        const st = top ? 'done' : block ? 'lock' : cash() >= cost ? 'buy' : 'cant';
        out.push('<button class="item ' + st + '" data-lv="' + id + '">' + snapPic(snap.levelKey(id, lv, L.styles)) + '<span><b>' + d.name + ' · Level ' + lv + '</b><small>' + d.does + '</small>' + pips(lv, U.max || 10) + '</span>' + pricePill(top ? 'Top' : money(cost), st) + '</button>');
      }
    } else if (tab === 'staff') {
      out.push(...staffRows());
    } else if (tab === 'menu') {
      { const hp = CONFIG.happy, hon = !!S.promo.happy, mins = (m) => { const t = CONFIG.night.openMin + m, h = Math.floor(t / 60) % 24; return ((h + 11) % 12 + 1) + (h >= 12 ? ' PM' : ' AM'); };
        out.push(row('Happy hour', 'Tomorrow, ' + mins(hp.from) + ' to ' + mins(hp.to) + '. Drinks cost less. More walk in.', hon ? 'On' : 'Off', 'data-promo="' + (hon ? 0 : 1) + '"', false));
        /* one on the house, from the daily gift: only there while you hold one */
        const tr = S.promo.treat, left = S.gift.happy;
        if (tr || left) out.push(row('Happy hour on the house', tr ? 'Tomorrow, ' + mins(hp.from) + ' to ' + mins(hp.to) + '. Drinks sell at full price. Tap to save it.' : 'You have ' + left + '. More walk in, and drinks sell at full price. For one night.', tr ? 'On' : 'Use', 'data-treat="' + (tr ? 0 : 1) + '"', false)); }
      /* THE MENU: pick a line, then what it pours. Each drink says what it costs, who likes it and what it does to the vibe. */
      const m = menuOf(CONFIG, S.layout), LN = { tap0: 'Tap 1', tap1: 'Tap 2', tap2: 'Tap 3', shot: 'Shots', mix0: 'Rail 1', mix1: 'Rail 2', wine0: 'Wine 1', wine1: 'Wine 2', rocks0: 'Shelf 1', rocks1: 'Shelf 2', ck0: 'Cocktail 1', ck1: 'Cocktail 2' };
      /* what you pour is what you are (the owner, 2026-12-03): what each kind of drink brings */
      /* TONIGHT'S PRICES (the owner, 2026-12-10: one setting each for beer, mixed drinks and food). Three buttons a
         group. The line under the name is one real drink at that price, and what the setting does. */
      out.push('<h4>Prices for tomorrow</h4>');
      const PR = CONFIG.prices, onNow = onMenu(CONFIG, S.built, S.layout);
      for (const g of priceGroupsOpen(CONFIG, S.built, S.layout)) {
        const cur = S.prices[g] || 'fair', L = PR.levels[cur];
        const eg = g === 'food' ? 'wings' : onNow.find(d => priceGroup(CONFIG, d) === g), D = CONFIG.drinks[eg];
        out.push('<div class="prow"><span class="pt"><b>' + PR.groups[g].name + '</b><small>' + D.name + ' ' + money(Math.round(D.price * L.price)) + '. ' + L.blurb + '</small></span><span class="seg">' +
          Object.keys(PR.levels).map(k => '<button class="sg' + (k === cur ? ' on' : '') + '" data-price="' + g + ':' + k + '" aria-pressed="' + (k === cur) + '">' + PR.levels[k].name + '</button>').join('') + '</span></div>');
      }
      out.push('<h4>What each line pours</h4>');
      out.push('<p class="note">What you pour decides who walks in. Beer brings a pub or sports crowd. Wine brings the wine crowd. Cocktails bring the cocktail crowd.</p>');
      const info = unlockInfo(CONFIG, S.no, S.built, S.hires, S.layout, S.chapter, chapLive(), S.flags);
      out.push('<div class="lines">' + Object.keys(LN).map(k => '<button class="ln' + (k === line ? ' on' : '') + (lineOpen(CONFIG, S.built, k) ? '' : ' shut') + '" data-line="' + k + '"><b>' + LN[k] + '</b><small>' + (lineOpen(CONFIG, S.built, k) ? CONFIG.drinks[m[k]].name : 'Needs the ' + CONFIG.economy.upgrades[CONFIG.menu.needs[k]].name.toLowerCase()) + '</small></button>').join('') + '</div>');
      const kind = CONFIG.menu.lines[line], open_ = lineOpen(CONFIG, S.built, line), stocked = S.layout.stocked || [];
      for (const d in CONFIG.drinks) {
        const D = CONFIG.drinks[d]; if (D.line !== kind) continue;
        const elsewhere = Object.keys(m).find(k => k !== line && m[k] === d && lineOpen(CONFIG, S.built, k));
        const list = needsOf(CONFIG, D.unlock, info), short = list.some(n => !n.ok), cur = m[line] === d;
        const fresh = !!D.intro && !stocked.includes(d);
        const likes = D.likes ? Object.keys(D.likes).filter(k => D.likes[k] > 1).map(k => KIND_WORD[k]).join(', ') : '';
        const sub = money(Math.round(D.price * PR.levels[S.prices[priceGroup(CONFIG, d)] || 'fair'].price)) + ' a pour. Stock ' + money2(D.cost) + '.' + (likes ? ' Liked by ' + likes + '.' : '') + (D.tags ? ' ' + tagLine(D.tags) : '') + (elsewhere ? ' On ' + LN[elsewhere] + '.' : '') + (short ? checklist(list) : '');
        out.push(row(D.name, sub, cur ? 'On' : short ? 'Locked' : fresh ? money(D.intro) : 'Free', 'data-menu="' + line + ':' + d + '"', cur || short || !!elsewhere || !open_ || (fresh && cash() < D.intro), drinkIcon(d)));
      }
    } else if (tab === 'events') {
      /* TOMORROW: the day, a big night if one is coming, and the events you can book */
      const tm = S.no + 1, info = unlockInfo(CONFIG, S.no, S.built, S.hires, S.layout, S.chapter, chapLive()), big = S.nextBig || bigNightOn(CONFIG, info, tm);
      /* THE STORY: what the next chapter asks of the bar */
      const nx = nextChapter(CONFIG, S.chap);
      out.push('<h4>Next: ' + (nx.season ? nx.name : 'Chapter ' + nx.n + ', ' + nx.name) + '</h4>');
      out.push('<div class="nextch">' + checklist(needsOf(CONFIG, nx.unlock, info)) + '</div>');
      /* THE WEEK'S BILLS AND THE COMPETITION */
      const rentNow = rentOf(CONFIG, bar), dueIn = (CONFIG.rent.day - ((S.no) % 7) + 7) % 7;
      out.push('<h4>This week</h4>');
      out.push('<div class="weekline">Rent is ' + money(rentNow) + ', every ' + CONFIG.week.days[CONFIG.rent.day] + '. ' + (dueIn === 0 ? 'Due tomorrow night.' : 'Due in ' + (dueIn + 1) + ' nights.') + '</div>');
      if (bar.flags.rivalOpen || S.flags.rivalOpen) {
        const rv = bar.rival, mine = S.result ? S.result.rep : bar.rep;
        out.push('<div class="weekline">' + CONFIG.rival.name + ' is across the street. Their rep ' + rv.rep.toFixed(1) + ', yours ' + mine.toFixed(1) + '. They keep ' + Math.round(rv.pull * 100) + '% of your crowd. ' + (mine >= rv.rep ? 'You are winning people back.' : 'They are winning.') + '</div>');
      }
      out.push('<h4>Tomorrow is ' + dayName(CONFIG, tm) + '</h4>');
      { const due = dueOn(CONFIG, tm, S.regs); if (due.length) out.push('<div class="weekline">Due in: ' + due.map(d => REGS.list[d.id].name + (d.friend ? ' and a friend' : '')).join(', ') + '.</div>'); }
      if (big) out.push(row(CONFIG.events[big].name, 'A big night. ' + CONFIG.events[big].blurb, 'Coming', '', true));
      for (const e of eventsFor(CONFIG, info, tm)) {
        const ev = CONFIG.events[e.id], on = S.booking === e.id, list = needsOf(CONFIG, ev.unlock, info);
        const days = 'On ' + ev.days.map(d => CONFIG.week.days[d]).join(', ') + '.';
        out.push(row(ev.name, ev.blurb + ' ' + (e.ok ? '' : days) + (list.length ? checklist(list) : ''), on ? 'Booked' : e.ok ? money(ev.cost) : 'Locked', 'data-book="' + (on ? '' : e.id) + '"', !e.ok || !!S.nextBig || (!on && cash() < ev.cost)));
      }
      /* the big nights ahead, and what each needs, so you can build toward them */
      out.push('<h4>Big nights</h4>');
      for (const id of CONFIG.bigOrder) { const ev = CONFIG.events[id], list = needsOf(CONFIG, ev.unlock, info); out.push(row(ev.name, ev.blurb + ' ' + CONFIG.week.days[ev.day] + 's.' + checklist(list), list.every(n => n.ok) ? 'Ready' : 'Not yet', '', true)); }
      out.push('<p class="hintp">One event a night. Big nights come once a week from Chapter 2.</p>');
    } else if (tab === 'look') {
      out.push('<div class="rename"><label for="barName">The sign over the door</label><div><input id="barName" maxlength="18" value="' + (L.name || '').replace(/[<>"&]/g, '') + '"><button id="nameBtn">Save</button></div></div>');
      /* YOU first: what you wear behind the bar */
      const you = wearOpts(CONFIG, L.me);
      out.push('<div class="youCard">' + portrait(ME_LOOK, you, 'youPic') + '<span><small>Behind the bar</small><b>You</b><small>Change what you wear. Guests see it.</small></span></div>', ...wearRows());
      out.push('<h4>The pub</h4>');
      for (const k in CONFIG.styles) {
        out.push('<h4>' + SURF[k] + '</h4>');
        const cards = [];
        for (const id in CONFIG.styles[k]) {
          const s = CONFIG.styles[k][id], cur = L.styles[k] === id, owned = ownsStyle(S, CONFIG, k, id), locked = s.unlock && !S.feats.includes(s.unlock);
          const sub = (locked ? 'Locked. ' + CONFIG.feats[s.unlock].text : cur ? 'In use.' : owned ? 'Yours.' : '') + ' ' + tagLine(s.tags);
          cards.push(itemCard(s.name, sub, cur ? 'On' : locked ? 'Locked' : owned ? 'Use' : money(s.cost), 'data-style="' + k + ':' + id + '"', cur || locked || (!owned && cash() < s.cost), '<img class="snapImg' + (/floor|walls|neon/.test(k) ? ' cover' : '') + '" alt="" data-snap="s:' + k + ':' + id + '">'));
        }
        out.push('<div class="grid3">' + cards.join('') + '</div>');
      }
    } else {
      if (sel) out.push(...piecePage());
      else {
        const all = Object.keys(CONFIG.items), I = CONFIG.items;
        /* thirty-six pieces in short groups: what is for the same thing together */
        const groups = tab === 'seats' ? [['Inside', (d) => d.cat === 'seat' && !d.patio && d.spot !== 'back'], ['On the patio', (d) => d.cat === 'seat' && d.patio], ['On the back wall', (d) => d.cat === 'seat' && d.spot === 'back']]
          : tab === 'floor' ? [['Games', (d, id) => d.cat === 'floor' && !!CONFIG.games[id] && !d.spot], ['Around the room', (d, id) => d.cat === 'floor' && !CONFIG.games[id] && !d.patio && d.spot !== 'back'], ['On the patio', (d) => d.cat === 'floor' && d.patio]]
          : tab === 'back' ? [['Big pieces', (d) => d.spot === 'back']] : [['On the wall', (d) => d.cat === 'wall']];
        if (tab === 'back') out.push(...spotRows());
        for (const [head, is] of groups) { const ids = all.filter(id => is(I[id], id)); if (ids.length) out.push('<h4>' + head + '</h4>', ...ids.map(pieceCard)); }
        out.push('<p class="hintp">Tap a piece in the pub to move it or change it.</p>');
      }
    }
    list.innerHTML = out.join('');
    snap.fill(list);
    const nb = $('nameBtn'); if (nb) nb.addEventListener('click', (e) => { e.stopPropagation(); command(S, 'rename', $('barName').value); later(); });
    const ni = $('barName'); if (ni) { ni.addEventListener('keydown', (e) => e.stopPropagation()); ni.addEventListener('pointerdown', (e) => e.stopPropagation()); }
    showMode();
  }
  list.addEventListener('click', (e) => {
    const lb = e.target.closest('button.ln'); if (lb) { line = lb.dataset.line; render(); return; }
    const sg = e.target.closest('button.sg'); if (sg) { const [g, k] = sg.dataset.price.split(':'); command(S, 'price', g, k); later(); return; }
    const b = e.target.closest('button.item'); if (!b || b.getAttribute('aria-disabled')) return;
    if (b.dataset.up) pick('up', b.dataset.up);
    else if (b.dataset.lv) pick('lv', b.dataset.lv);
    else if (b.dataset.expand) { command(S, 'expand', b.dataset.expand); later(); }
    else if (b.dataset.menu) { const [ln, d] = b.dataset.menu.split(':'); command(S, 'menu', ln, d); later(); }
    else if (b.dataset.find) { findFor = findFor === b.dataset.find ? null : b.dataset.find; render(); }
    else if (b.dataset.ad) { const [r, ad] = b.dataset.ad.split(':'); command(S, 'advertise', r, ad); findFor = null; later(); banner('Ad posted. The agent comes tomorrow.', 2400); }
    else if (b.dataset.see) { hire.show(b.dataset.see, 0); }
    else if (b.dataset.fire) { if (letGo === b.dataset.fire) { command(S, 'fire', letGo); letGo = null; later(); } else { letGo = b.dataset.fire; render(); } }
    else if (b.dataset.glass) { command(S, 'glasses', b.dataset.glass); later(); }
    else if (b.dataset.train) { command(S, 'train', b.dataset.train); later(); }
    else if (b.dataset.treat != null) { command(S, 'promo', 'treat', +b.dataset.treat); later(); }
    else if (b.dataset.promo != null) { command(S, 'promo', 'happy', +b.dataset.promo); later(); }
    else if (b.dataset.book != null) { if (b.dataset.book) command(S, 'book', b.dataset.book); else command(S, 'unbook'); later(); }
    else if (b.dataset.style) { const [k, id] = b.dataset.style.split(':'); command(S, 'style', k, id); later(); }
    else if (b.dataset.wear) { const [k, id] = b.dataset.wear.split(':'); command(S, 'wear', k, id); later(); }
    else if (b.dataset.own) { const o = S.layout.items.find(q => q.uid === +b.dataset.own); if (o) openPiece(o.id, o.uid); }
    else if (b.dataset.act && sel) doPiece(b.dataset.act);
    else if (b.dataset.fin && sel) { if (sel.uid) { command(S, 'restyle', sel.uid, b.dataset.fin); later(); } else { sel.fin = b.dataset.fin; render(); } }
    else if (b.dataset.item) { if (CONFIG.items[b.dataset.item].styles) openPiece(b.dataset.item); else start(b.dataset.item); }
  });
  function later() { setTimeout(render, 150); }
  /* placing: the first free spot near the middle of the floor, then wherever the finger says */
  function start(id, uid, fin) {
    const d = CONFIG.items[id], map = liveMap(S);
    if (d.cat === 'wall') { mode = { kind: 'hang', id, uid, fin }; showMode(); return; }
    if (d.spot) { mode = { kind: 'stand', id, uid, fin }; const s = map.spots.filter(q => !canSpot(map, CONFIG, id, q.id)); if (s.length) renderer.look(s.reduce((n, q) => n + q.x, 0) / s.length, s[0].y || 13); showMode(); return; }
    let best = null;
    for (const g of map.grid) for (let gy = g.gy0; gy < g.gy1; gy++) for (let gx = g.gx0; gx < g.gx1; gx++) {
      if (!canPlace(map, S.layout, CONFIG, id, gx, gy, 0, uid)) { const dd = Math.abs(gx - 6) + Math.abs(gy - 7); if (!best || dd < best.dd) best = { gx, gy, dd }; }
    }
    mode = { kind: 'place', id, uid, fin, gx: best ? best.gx : map.grid[0].gx0, gy: best ? best.gy : map.grid[0].gy0, rot: 0 };
    showMode();
  }
  function showMode() {
    const m = mode;
    el.classList.toggle('min', !!m);
    $('placeBar').classList.toggle('on', !!m);
    slotsEl.innerHTML = '';
    if (!m) return;
    const d = CONFIG.items[m.id], map = liveMap(S);
    $('placeName').textContent = d.name;
    $('placeSell').style.display = m.uid && !d.pet ? '' : 'none'; $('placeFin').style.display = m.uid && d.styles ? '' : 'none'; $('placeFin').textContent = d.pet ? 'More' : 'Finishes';
    if (m.uid) $('placeSell').textContent = 'Sell · ' + money(Math.floor(d.cost * CONFIG.sellBack));
    if (m.kind === 'place') {
      const why = canPlace(map, S.layout, CONFIG, m.id, m.gx, m.gy, m.rot, m.uid);
      $('placeText').textContent = why || (m.uid ? 'Move it here?' : 'Tap the floor to move it.');
      $('placeOk').textContent = m.uid ? 'Move here' : d.cost ? 'Place · ' + money(d.cost) : 'Place';
      $('placeOk').disabled = !!why; $('placeOk').style.display = ''; $('placeTurn').style.display = d.w !== d.d ? '' : 'none';
    } else if (m.kind === 'stand') {
      /* a big piece: the spots it can take. What stands in one goes in the back room, or takes this one's place */
      const spots = map.spots.filter(s => !canSpot(map, CONFIG, m.id, s.id)), from = m.uid && S.layout.items.find(o => o.uid === m.uid);
      $('placeText').textContent = m.uid ? 'Tap where it should stand.' : spots.some(s => S.layout.items.some(o => o.spot === s.id)) ? 'Tap a spot. What is there now goes in the back room, and stays yours.' : spots.length > 1 ? 'Tap a spot.' : !S.layout.wide && d.spot === 'back' && S.built.jukebox ? 'Tap the spot. The jukebox moves along.' : 'Tap the spot.';
      $('placeOk').style.display = 'none'; $('placeTurn').style.display = 'none';
      for (const s of spots) {
        const o = S.layout.items.find(q => q.spot === s.id); if (from && from.spot === s.id) continue;
        const b = document.createElement('button'); b.className = 'slot' + (o ? ' swap' : ''); b.setAttribute('aria-label', s.name + (o ? ', ' + CONFIG.items[o.id].name + ' is there' : '')); b.innerHTML = '<span>' + (o ? '⇄' : '+') + '</span>';
        b.addEventListener('click', (e) => { e.stopPropagation(); if (m.uid) command(S, 'move', m.uid, s.id); else if (m.fin) command(S, 'stand', m.id, s.id, m.fin); else command(S, 'stand', m.id, s.id); mode = null; sel = null; later(); });
        b.dataset.spot = s.id; slotsEl.appendChild(b);
      }
    } else {
      $('placeText').textContent = 'Tap a spot on the wall.';
      $('placeOk').style.display = 'none'; $('placeTurn').style.display = 'none';
      for (const s of map.wallSlots) {
        if (canHang(map, S.layout, CONFIG, m.id, s.wall, s.at, m.uid)) continue;
        const b = document.createElement('button'); b.className = 'slot'; b.setAttribute('aria-label', 'Wall spot'); b.innerHTML = '<span>+</span>';
        b.addEventListener('click', (e) => { e.stopPropagation(); if (m.uid) command(S, 'move', m.uid, s.wall, s.at); else if (m.fin) command(S, 'hang', m.id, s.wall, s.at, m.fin); else command(S, 'hang', m.id, s.wall, s.at); mode = null; sel = null; later(); });
        b.dataset.wall = s.wall; b.dataset.at = s.at; slotsEl.appendChild(b);
      }
    }
  }
  $('placeTurn').addEventListener('click', () => { if (mode && mode.kind === 'place') { mode.rot = mode.rot ? 0 : 1; showMode(); } });
  $('placeCancel').addEventListener('click', () => { mode = null; render(); });
  $('placeOk').addEventListener('click', () => {
    const m = mode; if (!m || m.kind !== 'place') return;
    if (m.uid) command(S, 'move', m.uid, m.gx, m.gy, m.rot); else if (m.fin) command(S, 'place', m.id, m.gx, m.gy, m.rot, m.fin); else command(S, 'place', m.id, m.gx, m.gy, m.rot);
    mode = null; sel = null; later();
  });
  $('placeSell').addEventListener('click', () => { if (mode && mode.uid) { command(S, 'remove', mode.uid); mode = null; sel = null; later(); } });
  $('placeFin').addEventListener('click', () => { if (mode && mode.uid) openPiece(mode.id, mode.uid); });
  const api = {
    get open() { return open; },
    /* the camera steps round to dress the east wall only on the Furnish pages: a list of upgrades leaves the room as it is */
    front: () => open && groupOfTab(tab)[0] === 'furnish',
    pick,
    /* how many upgrades and levels the cash in hand buys right now: the number on the Shop button */
    count() {
      const c = cash(), pads = liveMap(S).pads; let n = 0;
      for (const id of upgradeList(CONFIG)) { const u = CONFIG.economy.upgrades[id]; if (!pads[id] || S.built[id] || (u.chapter || 1) > S.chapter || c < u.cost) continue; if (u.unlock && needsOf(CONFIG, u.unlock, unlockInfo(CONFIG, S.no, S.built, S.hires, S.layout, S.chapter, chapLive(), S.flags)).some(x => !x.ok)) continue; n++; }
      for (const id in CONFIG.upgrade.pieces) { const d = CONFIG.upgrade.pieces[id]; if ((d.needs && !S.built[d.needs]) || !lvAt(id) || levelBlock(CONFIG, S.layout, S.built, S.chapter, id)) continue; if (c >= levelCost(CONFIG, id, pieceLevel(S.layout, id))) n++; }
      return n;
    },
    /* open the shop, on a page if one is named */
    show(t) { loadNew(); if (t) { tab = t; lastPage[groupOfTab(t)[0]] = t; } open = true; mode = null; sel = null; el.classList.add('on'); document.body.classList.add('decorating'); render(); },
    close() { open = false; mode = null; snap.stop(list); el.classList.remove('on', 'min'); $('placeBar').classList.remove('on'); slotsEl.innerHTML = ''; document.body.classList.remove('decorating'); },
    /* a tap on the floor while decorating: move the ghost, or pick up a placed piece */
    tap(at) {
      if (!open) return false;
      if (mode && mode.kind === 'place') {
        const d = CONFIG.items[mode.id], cw = mode.rot ? d.d : d.w, cd = mode.rot ? d.w : d.d;
        mode.gx = Math.round(at.x - cw / 2); mode.gy = Math.round(at.y - cd / 2); showMode(); return true;
      }
      const floorMap = liveMap(S), hit = S.layout.items.find(o => { const d = CONFIG.items[o.id], c = d && !o.wall ? placeOf(floorMap, d, o) : null; return !!c && at.x >= c.x0 && at.x < c.x0 + c.cw && at.y >= c.y0 && at.y < c.y0 + c.cd; });
      if (hit && hit.spot) { openPiece(hit.id, hit.uid); return true; }
      if (hit) { start(hit.id, hit.uid); mode.gx = hit.gx; mode.gy = hit.gy; mode.rot = hit.rot; showMode(); return true; }
      const map = liveMap(S);
      const wp = S.layout.items.filter(o => o.wall && CONFIG.items[o.id]).map(o => ({ o, d: o.wall === 'b' ? Math.abs(at.x - o.at) + Math.abs(at.y - 13.6) : Math.abs(at.y - o.at) + Math.abs(at.x - map.w) })).sort((a, b) => a.d - b.d)[0];
      if (wp && wp.d < 1.2) { mode = { kind: 'hang', id: wp.o.id, uid: wp.o.uid }; showMode(); return true; }
      return true;
    },
    ui() {
      if (!open) return { decorating: false };
      const m = mode;
      if (m && m.kind === 'place') return { decorating: true, grid: true, ghost: { it: { uid: -1, id: m.id, gx: m.gx, gy: m.gy, rot: m.rot, fin: m.fin || (m.uid && (S.layout.items.find(o => o.uid === m.uid) || {}).fin) }, ok: !canPlace(liveMap(S), S.layout, CONFIG, m.id, m.gx, m.gy, m.rot, m.uid) } };
      return { decorating: true, grid: false, spots: tab === 'back' || !!m && m.kind === 'stand' };
    },
    slots() {
      if (!slotsEl.children.length) return;
      const map = liveMap(S);
      /* left and top, never transform: the pulse animates transform, and the two fought (the owner's video,
         2026-12-03: the spots "are moving all across the screen nonstop") */
      for (const b of slotsEl.children) {
        const at = +b.dataset.at, sp = b.dataset.spot && map.spots.find(s => s.id === b.dataset.spot);
        if (sp) renderer.project(sp.x, sp.y || 13.3, 0.6, pt); else if (b.dataset.wall === 'b') renderer.project(at, 13.95, 1.9, pt); else renderer.project(map.w - 0.1, at, 1.9, pt);
        const off = pt.x < 8 || pt.x > innerWidth - 8 || pt.y < 8 || pt.y > innerHeight - 8;
        b.style.display = off ? 'none' : '';
        b.style.left = Math.round(pt.x) + 'px'; b.style.top = Math.round(pt.y) + 'px';
      }
    },
    hint() { return mode ? (mode.kind === 'place' ? 'Tap the floor to place it.' : mode.kind === 'stand' ? 'Pick a spot.' : 'Pick a wall spot.') : tab === 'build' || tab === 'levels' ? 'Tap a row to see it in the room.' : 'Make it yours.'; },
    mode: () => mode,
    render,
    /* the hiring agent's list, opened by the agent reaching the bar */
    agent: () => hire.agent(),
  };
  return api;
})();

/* ---------------------------------------------------------------- input: one thumb */
const view = $('view');
let downAt = null, panning = false;
/* THE PAGE STAYS PUT. A phone can zoom or scroll the page away on a quick double tap, whatever the viewport tag says, and
   then the game is off the screen with no way back. So the second tap of a pair never reaches the browser's own gesture
   (it is sent on as a plain click), a pinch is refused, and a page that moved anyway is put back. */
{
  let lastEnd = 0, startX = 0, startY = 0;
  const typing = (t) => !!(t && t.closest && t.closest('input,textarea,select'));
  addEventListener('touchstart', (e) => { const t = e.touches[0]; startX = t.clientX; startY = t.clientY; if (e.touches.length > 1 && e.cancelable) e.preventDefault(); }, { passive: false });
  addEventListener('touchend', (e) => {
    const t = e.changedTouches[0], still = Math.hypot(t.clientX - startX, t.clientY - startY) < 12, quick = e.timeStamp - lastEnd < 400;
    lastEnd = e.timeStamp;
    if (!quick || !still || typing(e.target) || !e.cancelable) return;
    e.preventDefault();
    if (e.target !== view && e.target.click) e.target.click();
  }, { passive: false });
  for (const k of ['gesturestart', 'gesturechange', 'dblclick']) addEventListener(k, (e) => { if (!typing(e.target)) e.preventDefault(); }, { passive: false });
  const home = () => { if (typing(document.activeElement)) return; if (scrollX || scrollY) scrollTo(0, 0); const d = document.scrollingElement; if (d && (d.scrollTop || d.scrollLeft)) d.scrollTop = d.scrollLeft = 0; if (document.body.scrollTop) document.body.scrollTop = 0; };
  addEventListener('scroll', home, { passive: true });
  if (window.visualViewport) { visualViewport.addEventListener('scroll', home); visualViewport.addEventListener('resize', home); }
  addEventListener('orientationchange', home); addEventListener('pageshow', home);
}
const panDown = (e) => { downAt = { x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY }; panning = false; };
view.addEventListener('pointerdown', panDown);
const panMove = (e) => {
  if (!downAt) return;
  if (e.pointerType === 'mouse' && !e.buttons) { downAt = null; return; }   // the button came up outside the window
  /* a drag pans the camera along a room wider than the screen */
  if (!panning && Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y) > 14 && renderer.following()) panning = true;
  if (panning) { renderer.pan(e.clientX - downAt.lx, e.clientY - downAt.ly); downAt.lx = e.clientX; downAt.ly = e.clientY; }
};
view.addEventListener('pointermove', panMove);
/* a busy room is covered in bubbles, so a drag that starts on one looks along the room too, and does not count as a tap on it */
let pannedAt = -1e9;
over.addEventListener('pointerdown', panDown);
over.addEventListener('pointermove', panMove);
for (const k of ['pointerup', 'pointercancel']) over.addEventListener(k, () => { if (panning) pannedAt = performance.now(); downAt = null; });
over.addEventListener('click', (e) => { if (performance.now() - pannedAt < 400) { e.stopPropagation(); e.preventDefault(); } }, true);
view.addEventListener('pointerup', (e) => {
  if (!downAt) return;
  const moved = Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y);
  downAt = null; hideCut();
  if (moved > 14 || paused || panning) return;
  const at = renderer.unproject(e.clientX, e.clientY);
  lvPick = null; shopPick = null;   // a tap on the room puts the shop's card away
  if (deco.open && at && deco.tap(at)) return;
  /* a patron under the finger first: their body, not just the bubble */
  let best = null, bd = 46;
  for (const p of S.patrons) {
    renderer.project(p.x, p.y, 1.1, pt);
    const d = Math.hypot(pt.x - e.clientX, pt.y - e.clientY);
    if (d < bd) { bd = d; best = p; }
  }
  if (best && (best.seat >= 0 || best.state === 'ride')) { tapGuest(best); return; }
  /* the dog: a scratch behind the ears. No command and no number: it lifts its head, and the tail goes */
  const dog = renderer.dog();
  if (dog) { renderer.project(dog[0], dog[1], 0.25, pt); if (Math.hypot(pt.x - e.clientX, pt.y - e.clientY) < 28) { renderer.pat(); sound.tail(); buzz(10); sparkle(over, pt.x, pt.y - 14, 5, 34); return; } }
  if (at) { renderer.recenter(); command(S, 'goto', Math.round(at.x * 10) / 10, Math.round(at.y * 10) / 10); }
});
/* STEP AWAY from the tap: you stay at it while someone else waits on the same drink, so this walks you off it */
$('stepBack').addEventListener('click', () => command(S, 'leave'));
$('mixBtn').addEventListener('click', () => command(S, 'mix'));
$('picks').addEventListener('click', (e) => { const b = e.target.closest('[data-line]'); if (b && b.dataset.line !== S.player.at) command(S, 'line', b.dataset.line); });
$('well').addEventListener('click', (e) => { const b = e.target.closest('[data-ing]'); if (b) selIng = b.dataset.ing; });
const hold = $('hold');
/* a hold pours what is picked: the drink at a tap or a bottle, the ingredient at a recipe station */
const pourNow = () => { const d = CONFIG.drinks[ctx.map.stations[S.player.at].drink]; if (!d.recipe) command(S, 'pour'); else if (selIng) command(S, 'pour', selIng); else { const w = $('well'); w.classList.remove('nudge'); void w.offsetWidth; w.classList.add('nudge'); } };
const press = (e) => { e.preventDefault(); if (!S.player.at) return; hold.classList.add('down'); try { hold.setPointerCapture(e.pointerId); } catch (_) {} pourNow(); };
const release = () => { if (!hold.classList.contains('down')) return; hold.classList.remove('down'); command(S, 'stop'); };
hold.addEventListener('pointerdown', press);
hold.addEventListener('pointerup', release); hold.addEventListener('pointercancel', release); hold.addEventListener('lostpointercapture', release);
addEventListener('keydown', (e) => { if (e.code === 'Space' && !e.repeat && S.player.at && !rest) { e.preventDefault(); hold.classList.add('down'); pourNow(); } });
addEventListener('keyup', (e) => { if (e.code === 'Space') release(); });

/* THE KEYS on a desktop: the arrows or WASD walk the bartender (up the screen is up), E or Enter uses what is
   within reach (a station, or a patron at the bar), Space pours. A steer is sent only when the keys held change,
   so the night's log stays small and a replay walks the same way. */
const KEYS = { ArrowUp: [0, 1], KeyW: [0, 1], ArrowDown: [0, -1], KeyS: [0, -1], ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0] };
const held = new Set();
let steerSent = '0,0';
const typing = (e) => { const t = e.target; return t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable); };
function sendSteer() {
  let x = 0, y = 0;
  for (const k of held) { x += KEYS[k][0]; y += KEYS[k][1]; }
  x = Math.sign(x); y = Math.sign(y);
  /* the corner view looks north-west: up the screen is toward the bar and the back wall at once, right is toward the back and the east */
  [x, y] = [Math.sign(x - y), Math.sign(x + y)];
  const key = x + ',' + y;
  if (key === steerSent) return;
  steerSent = key;
  if (x || y) renderer.recenter();
  command(S, 'steer', x, y);
}
/* what E reaches: the nearest station or patron within an arm's length or so */
function reach() {
  const P = S.player, map = liveMap(S), R = 1.1;
  let best = null, bd = R;
  for (const id in map.stations) {
    const st = map.stations[id];
    if (id === 'sign' && S.phase !== 'open') continue;
    if (!stationOpen(ctx, id) && id !== 'sign') continue;
    const d = Math.hypot(st.x - P.x, st.y - P.y);
    if (d < bd) { bd = d; best = { k: 'st', id }; }
  }
  for (const p of S.patrons) {
    const busy = p.state === 'want' || p.state === 'ride' || p.state === 'trouble';
    if (!busy) continue;
    const at = p.seat >= 0 ? ctx.seats[p.seat].serve : [p.x, p.y];
    const d = Math.hypot(at[0] - P.x, at[1] - P.y);
    if (d < bd) { bd = d; best = { k: 'p', id: p.id, ride: p.state === 'ride' }; }
  }
  return best;
}
addEventListener('keydown', (e) => {
  if (rest || typing(e) || e.metaKey || e.ctrlKey || e.altKey) return;
  if (KEYS[e.code]) { e.preventDefault(); held.add(e.code); sendSteer(); return; }
  if ((e.code === 'KeyE' || e.code === 'Enter') && !e.repeat) {
    const t = reach(); if (!t) return;
    e.preventDefault();
    if (t.k === 'st') command(S, 'use', 'st', t.id); else command(S, 'use', 'p', t.id, t.ride ? 'cab' : null);
  }
});
addEventListener('keyup', (e) => { if (KEYS[e.code]) { held.delete(e.code); sendSteer(); } });
/* a key let go while the window was away would walk forever: a lost focus lets go of everything */
addEventListener('blur', () => { if (held.size) { held.clear(); sendSteer(); } });

/* ---------------------------------------------------------------- THE OPENING
   (the owner, 2026-12-03). Once, before the very first night: you grew up in this bar, Uncle Ray ran it, and
   twenty years on he asks if you want it. Staged in the room with its own cast and camera (render.js draws it);
   the night waits underneath. Tap to move on, Skip to leave. The menu plays it again. Drawing only. */
const OPEN = CONFIG.story.opening, SEEN_KEY = 'rtb-opening-seen';
const hashLook = (w) => [...w].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
const ME_LOOK = 4242, KID = { size: 0.62, lift: 0.33 };
/* the shots, in the room's metres: where the camera stands [x, y, height] and what it looks at */
const SHOTS = {
  wide: { at: [7.4, 4.6, 3.5], look: [2.4, 10.2, 1.0] },
  stools: { at: [5.9, 8.4, 1.8], look: [3.3, 11.0, 1.05] },
  taps: { at: [4.7, 8.1, 1.95], look: [1.4, 10.5, 1.15] },
  door: { at: [6.9, 4.4, 2.7], look: [3.6, 10.3, 1.0] },
  talk: { at: [8.4, 10.2, 1.9], look: [3.95, 11.9, 1.25] },
};
function movieCast(name, t, s) {
  const U = OPEN.uncle, ray = (o) => ({ key: 'm-ray', look: hashLook('ray'), shirt: U.shirt, pants: U.pants, ...o });
  const earl = { key: 'm-earl', x: 3.5, y: 11.6, yaw: -Math.PI / 2, mode: 'sit', look: hashLook('earl'), shirt: CONFIG.story.cast.earl.shirt, pants: CONFIG.story.cast.earl.pants };
  /* you, as you look in your wardrobe: the kid has your face and hair */
  const you = wearOpts(CONFIG, S && S.layout && S.layout.me), face = { skin: you.skin, hairStyle: you.hair, bald: you.bald, hair: you.hairColor, body: you.body };
  const kid = (o) => ({ key: 'm-kid', look: ME_LOOK, ...face, shirt: 0x3d7fd9, pants: 0x2c3a55, size: KID.size, ...o });
  const me = (o) => ({ key: 'm-me', look: ME_LOOK, ...face, face: you.face, shirt: 0xf3efe6, pants: 0x22252b, ...o });
  const oldRay = ray({ x: 3.5, y: 11.6, yaw: -Math.PI / 2, mode: 'sit', hair: U.old });
  if (name === 'past') return [ray({ x: 1.2, y: 10.9, yaw: Math.PI / 2, mode: 'pour', hair: U.young, apron: true }), earl, kid({ x: 3.5, y: 10.3, yaw: -Math.PI / 2 - 0.5, mode: 'sit', lift: KID.lift })];
  if (name === 'pour') return [ray({ x: 1.25, y: 11.2, yaw: Math.PI / 2 + 0.5, mode: 'stand', hair: U.young, apron: true, talk: true }), earl, kid({ x: 1.25, y: 10.0, yaw: Math.PI / 2, mode: 'pour', lift: 0.3, carry: ['lager'] })];
  if (name === 'alone') return [oldRay];
  if (name === 'walkin') {
    const k = Math.min(1, t / Math.max(1, (s || 5) - 0.6)), from = [5.6, 1.2], to = [4.35, 12.25];
    return [oldRay, me({ x: from[0] + (to[0] - from[0]) * k, y: from[1] + (to[1] - from[1]) * k, yaw: Math.atan2(to[0] - from[0], from[1] - to[1]), mode: k < 1 ? 'walk' : 'stand' })];
  }
  if (name === 'talk' || name === 'yes') return [ray({ x: 3.5, y: 11.6, yaw: 1.55, mode: name === 'yes' ? 'cheer' : 'sit', hair: U.old, talk: name === 'talk' }), me({ x: 4.35, y: 12.25, yaw: -0.9, mode: 'stand' })];
  return [];
}
let movie = null;
function seenOpening() { try { return localStorage.getItem(SEEN_KEY) === '1'; } catch (_) { return false; } }
function startMovie() {
  movie = { i: 0, t: 0, cut: true };
  paused = true; document.body.classList.add('movie'); $('movie').classList.add('on');
  showScene();
}
function showScene() {
  const sc = OPEN.scenes[movie.i];
  $('mvCard').textContent = sc.card ? sc.text : ''; $('mvCard').classList.toggle('on', !!sc.card);
  $('mvWho').textContent = sc.who ? OPEN.uncle.name : '';
  $('mvText').textContent = sc.card ? '' : sc.who ? '"' + sc.text + '"' : sc.text;
  const ask = $('mvAsk'); ask.innerHTML = '';
  if (sc.ask) { const b = document.createElement('button'); b.className = 'btn'; b.textContent = sc.ask; b.addEventListener('click', (e) => { e.stopPropagation(); nextScene(); }); ask.appendChild(b); }
  movie.cut = !!sc.card || movie.i === 0 || !!(OPEN.scenes[movie.i - 1] || {}).card;
}
function nextScene() { if (!movie) return; movie.i++; movie.t = 0; if (movie.i >= OPEN.scenes.length) endMovie(); else showScene(); }
function endMovie() {
  movie = null; paused = false; document.body.classList.remove('movie'); $('movie').classList.remove('on'); $('mvCard').classList.remove('on');
  try { localStorage.setItem(SEEN_KEY, '1'); } catch (_) {}
  renderer.recenter();
}
function stepMovie(dt) {
  if (!movie) return;
  const sc = OPEN.scenes[movie.i];
  movie.t += dt;
  if (sc.s && movie.t >= sc.s) nextScene();
}
function movieUi() {
  if (!movie) return null;
  const sc = OPEN.scenes[movie.i], cut = movie.cut; movie.cut = false;
  return { cast: movieCast(sc.cast, movie.t, sc.s), cam: SHOTS[sc.shot], lit: !!sc.lit, cut };
}
$('movie').addEventListener('click', () => { if (movie && !OPEN.scenes[movie.i].ask) nextScene(); });
$('mvSkip').addEventListener('click', (e) => { e.stopPropagation(); endMovie(); });
$('openingBtn').addEventListener('click', () => { $('menu').classList.remove('on'); $('scrim').classList.remove('on'); movieShown++; startMovie(); });

/* ---------------------------------------------------------------- HOME */
/* THE HOME SCREEN comes first (the owner, 2026-12-03: "a home page for this game before the game where you can see
   your profile, customize your character, how to play gifs of gameplay with descriptions, a play button that changes
   to a continue button if you have an active game going", and three save spaces). Your bartender stands behind the
   bar at the top; under it, your pub and Play or Continue, your pubs, then You, How to play and Settings. The night
   waits under it. Nothing on it opens by itself: How to play is a tab the player picks. */
let homeOn = !/[?&]play\b/.test(location.search), homeTab = null, wearPart = 'shirt', slotList = null, homeCut = true;
/* you behind the bar, facing the room, between two taps. A phone sees you above the card with a wide lens; a wide
   screen keeps you right of the panel. */
/* HOME_LOOK: the Look panel is open on a phone, so you stand in the top of the screen, over the panel */
const HOME_LOOK = { at: [4.7, 10.3, 1.75], look: [1.3, 10.3, 0.2], fov: 56 };
const HOME_PHONE = { at: [5.1, 10.3, 1.75], look: [1.3, 10.3, 0.5], fov: 62 }, HOME_WIDE = { at: [5.1, 10.3, 1.75], look: [1.3, 8.7, 0.95], fov: 50 };
/* HOME_FULL: a part of the look that is below the bar top (a build, a top, legs, shoes, an apron) is picked out on
   the open floor, head to toe, seen from behind the bar where the light is, so you can see what you are choosing */
const HOME_FULL = { at: [1.6, 10.3, 2.3], look: [6, 10.3, -0.45], fov: 60 }, HOME_FULL_WIDE = { at: [1.5, 11.3, 2.0], look: [6, 11.9, 0.7], fov: 42 }, FULL_AT = [6, 10.3, -Math.PI / 2];
const FULL_PARTS = { body: 1, shirt: 1, bottom: 1, shoes: 1, apron: 1 };
let HOME_SHOT = null, HOME_AT = [1.3, 10.3, Math.PI / 2], homeFull = false;
const esc = (t) => String(t == null ? '' : t).replace(/[<>&"]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c]));
/* THE HOME IS THE PUB FROM THE STREET, at golden hour (the owner, 2026-12-22: option 3, "maximum detail"). The camera
   stands across the road off the east corner, so the front and the side both show, the sign hangs over the corner and
   the sky fills the top of the screen. You stand by your own door. The room behind the glass is the one you built.
   The Look panel still goes inside (`HOME_LOOK`, `HOME_FULL`), because you pick clothes by looking at yourself.
   A wider pub pushes the camera back and along, so the whole front is still in the picture. */
const homeFront = () => !HOME_SHOT && homeTab !== 'you';
function homeExt(wide) {
  const w = ctx && ctx.map ? ctx.map.w : 8, more = Math.max(0, w - 8);
  return wide ? { at: [w + 3.6 + more * 0.4, -10.6 - more * 0.5, 4.9], look: [w / 2 + 1.4, 0.6, 2.9], fov: 44 }
    : { at: [w / 2 + 5.2 + more * 0.45, -25.5 - more * 3.4, 9.8 + more * 0.5], look: [w / 2 - 0.1 + more * 0.1, 0, 0.2], fov: 53 };
}
function homeUi() {
  if (!homeOn || !S) return null;
  if (homeFront()) {
    const wide = innerWidth > innerHeight && (innerWidth >= 900 || innerHeight < 520), dxm = ctx.map.doorIn[0], cam = homeExt(wide);
    const cut = homeCut || homeFull !== 'ext'; homeCut = false; homeFull = 'ext';
    const px = dxm - 1.3, py = -0.72;   // to the left of the door: OPEN hangs in the window on its right
    return { cast: [{ key: 'm-ext', x: px, y: py, yaw: Math.atan2(cam.at[0] - px, -(cam.at[1] - py)), mode: 'stand', look: ME_LOOK, wear: wearOpts(CONFIG, S.layout && S.layout.me) }], cam, lit: true, cut, front: true };
  }
  const wide = innerWidth > innerHeight && (innerWidth >= 900 || innerHeight < 520), full = !!(!HOME_SHOT && homeTab === 'you' && FULL_PARTS[wearPart]), at = full ? FULL_AT : HOME_AT;
  const cut = homeCut || full !== homeFull; homeCut = false; homeFull = full;   // the two spots are a cut apart: nobody slides across the room
  return { cast: [{ key: full ? 'm-full' : 'm-home', x: at[0], y: at[1], yaw: at[2], mode: 'stand', look: ME_LOOK, wear: wearOpts(CONFIG, S.layout && S.layout.me) }], cam: HOME_SHOT || (full ? (wide ? HOME_FULL_WIDE : HOME_FULL) : wide ? HOME_WIDE : homeTab === 'you' ? HOME_LOOK : HOME_PHONE), lit: true, cut, front: HOME_SHOT ? !!HOME_SHOT.front : false };
}
/* THE HOW TO PLAY CLIPS, in the order a new player meets each thing. Recorded from the game by `howto/record.mjs`: a clip
   named here is a job there. Record them again when the look of the game moves on, and bump CLIP_V. */
const CLIP_V = 12;
const CLIPS = [
  ['order', 'Take the order', 'A raised hand is ready to order. Tap it and you walk over. A whole table orders at once.'],
  ['pour', 'Pour it right', 'Tap a station and pick a drink. Hold the button. Let go between the green rings. Perfect pours tip the most.'],
  ['serve', 'Walk it out', 'Your tray holds ' + CONFIG.player.tray + ' drinks. Tap whoever ordered. A bigger tray carries up to ' + traySize(CONFIG, Object.fromEntries(Object.keys(CONFIG.economy.upgrades).map(k => [k, 1]))) + '.'],
  ['bus', 'Cash and empties', 'Guests leave their money where they sat. Walk up and it is yours. Clear the empties too. Nobody sits at a dirty seat.'],
  ['safe', 'Get them home', 'Getting sloppy? Pour a water. Needs a ride? Tap them for a cab. Nobody drives home drunk.'],
  ['usual', 'The usual', 'Regulars who know you want the usual. Tap them once. Pour it. It goes straight over.'],
  ['mix', 'Mix a drink', 'Pick what goes in the glass. Hold each one to its line. The closer you get, the better they tip.'],
  ['shop', 'After close, the shop', 'Pick a row to see where it goes. Buy it and watch it go up. What you build decides who walks in.'],
  ['level', 'Level it up', 'Everything has ' + CONFIG.upgrade.max + ' levels. You see each one in the room.'],
];
/* the home's own icons, drawn like the rest of the house style */
const HI = (d) => '<svg viewBox="0 0 24 24">' + d + '</svg>';
const H_IC = {
  body: HI('<circle cx="12" cy="6" r="3"/><path d="M6 21v-6a6 6 0 0 1 12 0v6"/>'),
  hair: HI('<path d="M5 13a7 7 0 0 1 14 0"/><path d="M5 13c2-1 4-4 4-6M19 13c-3 0-6-3-7-6"/>'),
  face: HI('<circle cx="12" cy="12" r="8.5"/><path d="M9 10h.01M15 10h.01M8.5 14.5c2 2 5 2 7 0"/>'),
  apron: HI('<path d="M8 3v4M16 3v4M6 7h12l-1 14H7z"/>'),
  star: '<svg viewBox="0 0 24 24"><path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.5 6.7 19.4l1.2-6L3.4 9.3l6-.7z"/></svg>',
  pint: HI('<path d="M7 4h10l-1 15H8zM7 9h10"/>'),
  sound: HI('<path d="M4 10v4h4l5 4V6L8 10z"/><path d="M16.5 9a4 4 0 0 1 0 6M19 6.5a7.5 7.5 0 0 1 0 11"/>'),
  user: HI('<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>'),
  redo: HI('<path d="M4 12a8 8 0 1 0 3-6.2"/><path d="M4 4v4h4"/>'),
  bin: HI('<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>'),
  games: HI('<rect x="3" y="7" width="18" height="11" rx="4"/><path d="M8 11v3M6.5 12.5h3M15 12h.01M17 14h.01"/>'),
  book: HI('<path d="M4 5h6a2 2 0 0 1 2 2v13a2 2 0 0 0-2-2H4zM20 5h-6a2 2 0 0 0-2 2v13a2 2 0 0 1 2-2h6z"/>'),
  film: HI('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M10 9.5l4.5 2.5-4.5 2.5z"/>'),
};
const H_SHEETS = { you: ['Your look', null], pubs: ['Three to an account', 'Your pubs'], how: ['How to play', 'Learn the ropes'], gift: ['From Uncle Ray', 'A gift a day'], more: ['Run The Pub', 'Settings'] };
function paintHome() {
  if (!homeOn || !S) return;
  const a = window.RTG_AUTH, st = a && a.state ? a.state() : null, signed = !!(st && st.signedIn);
  const L = S.layout || {}, started = bar.night > 1 || S.iced || S.phase !== 'open';
  /* the counters, the account, the sign and Play */
  $('hRes').innerHTML = '<span><i class="c">$</i>' + money(Math.round(cashNow(S))).replace('$', '') + '</span><span><i class="s">' + H_IC.star + '</i>' + bar.rep.toFixed(1) + '</span><span><i class="p">' + H_IC.pint + '</i>' + (bar.cheers | 0) + '</span>';
  $('hAcctName').textContent = signed ? (st.name || 'You') : 'Sign in';
  $('hAv').innerHTML = signed ? esc(String(st.name || 'You').charAt(0).toUpperCase()) : H_IC.user;
  $('hKick').textContent = 'Night ' + S.no + ' · ' + dayName(CONFIG, S.no);
  $('hPubName').textContent = L.name || 'Your pub';
  $('hPlayWord').textContent = started ? 'Continue' : 'Play';
  const midNight = S.phase !== 'open' && S.phase !== 'after';
  $('hPlaySub').textContent = S.phase === 'after' ? 'After close' : midNight ? clockOf(S, CONFIG) + ' · ' + money(Math.round(S.take)) + ' of ' + money(S.goal) : 'Goal ' + money(S.goal);
  $('hOver').hidden = S.phase === 'open'; $('hOver').textContent = 'Start night ' + S.no + ' over';
  $('hPubLine').textContent = chapterLabel(CONFIG, bar.chap).replace(': ', ' · ');
  /* YOUR PUBS: three signed in, one for a guest. Always drawn, so the panel opens on them. */
  const out = [];
  const slotRow = (n, cls, small, title, sub, go, attrs) => '<button class="pubslot' + cls + '" ' + attrs + '><span class="n"><span>' + n + '</span></span><span class="t">' + (small ? '<small>' + small + '</small>' : '') + '<b>' + title + '</b><span class="s">' + sub + '</span></span>' + (go ? '<span class="go">' + go + '</span>' : '') + '</button>';
  for (let n = 1; n <= CONFIG.saves.slots; n++) {
    if (!signed && n > 1) { out.push(slotRow(n, ' lock', '', 'An empty pub', 'Sign in to open it.', 'Sign in', 'data-signin="1"')); continue; }
    const cur = n === slot, info = cur ? { name: L.name, night: bar.night, cash: cashNow(S) } : slotList ? slotList.find(x => x.slot === n) : undefined;
    if (info === undefined && !cur) { out.push(slotRow(n, '', '', 'Loading', '&nbsp;', '', 'disabled')); continue; }
    if (!info) { out.push(slotRow(n, ' empty', '', 'An empty pub', 'Start a new one here.', 'Open', 'data-slot="' + n + '"')); continue; }
    out.push(slotRow(n, cur ? ' on' : '', cur ? 'Playing' : '', esc(info.name || 'Your pub'), 'Night ' + info.night + ' · ' + money(Math.round(+info.cash || 0)), cur ? '' : 'Switch', 'data-slot="' + n + '"'));
  }
  $('hSlots').innerHTML = out.join('');
  /* the gift button: only when there are gifts to open. The dot says one is ready. */
  const gf = store.gift(), gOn = signed ? !!gf : guestGifts;
  $('hGiftBtn').hidden = !gOn; $('hGiftBtn').classList.toggle('ready', signed && !!gf && gf.ready);
  $('hGiftBtn').setAttribute('aria-label', signed && gf && gf.ready ? 'Gift. One is ready.' : 'Gift');
  if (homeTab === 'gift' && !gOn) homeTab = null;
  $('home').classList.toggle('giving', homeTab === 'gift');
  /* the panel that is open, if one is */
  const sheet = homeTab && H_SHEETS[homeTab];
  $('hSheet').hidden = $('hDim').hidden = !sheet;
  $('home').classList.toggle('look', homeTab === 'you');
  for (const [id, t] of [['hYou', 'you'], ['hPubs', 'pubs'], ['hHow', 'how'], ['hGift', 'gift'], ['hMore', 'more']]) $(id).hidden = homeTab !== t;
  if (!sheet) return;
  const WR = CONFIG.wardrobe;
  $('hSheetEb').textContent = sheet[0];
  $('hSheetTitle').textContent = sheet[1] || WR.names[wearPart];
  if (homeTab === 'you') {
    const canWear = (S.phase === 'open' && !S.iced) || S.phase === 'after';
    const me = (S.layout && S.layout.me) || {}, cash = cashNow(S), tiles = [];
    for (const id in WR[wearPart]) {
      const w = WR[wearPart][id], cur = me[wearPart] === id, owned = ownsWear(S, CONFIG, wearPart, id), locked = w.unlock && !S.feats.includes(w.unlock);
      if (w.gift && !owned) continue;   // from the daily gift: here once it is yours
      const cant = !cur && !locked && !owned && cash < w.cost;
      const tag = cur ? '<em class="on">Wearing</em>' : locked ? '<em class="own">' + esc(CONFIG.feats[w.unlock].name || 'Locked') + '</em>' : owned ? '<em class="own">' + (w.gift ? 'A gift' : w.cost ? 'Owned' : 'Free') + '</em>' : '<em>' + money(w.cost) + '</em>';
      const pic = w.color ? '<i style="background:' + w.color + '"></i>' : '<i>' + (H_IC[wearPart] || H_IC.body) + '</i>';
      tiles.push('<button class="hTile' + (cur ? ' on' : '') + (locked ? ' lk' : '') + (cant ? ' cant' : '') + '" data-wear="' + wearPart + ':' + id + '"' + (cur || locked || cant || !canWear ? ' aria-disabled="true"' : '') + (locked ? ' title="' + esc(CONFIG.feats[w.unlock].text) + '"' : '') + '>' + pic + '<b>' + esc(w.name) + '</b>' + tag + '</button>');
    }
    $('hYou').innerHTML = '<div class="hSeg">' + WR.order.map(k => '<button data-part="' + k + '"' + (k === wearPart ? ' class="on"' : '') + '>' + WR.names[k] + '</button>').join('') + '</div>' +
      (canWear ? '' : '<p class="hNote">Change your look before the night opens, or after close.</p>') +
      '<div class="hGrid">' + tiles.join('') + '</div><div class="hCash"><span>To spend</span><b>' + money(Math.round(cash)) + '</b></div>';
    const seg = $('hYou').querySelector('.hSeg'), on = seg.querySelector('.on');
    if (on) seg.scrollLeft = on.offsetLeft - (seg.clientWidth - on.offsetWidth) / 2;
  } else if (homeTab === 'pubs') {
    /* drawn above */
  } else if (homeTab === 'gift') {
    paintGift(signed, gf);
  } else if (homeTab === 'how') {
    $('hHow').innerHTML = CLIPS.map(([id, t, d]) => '<div class="clip"><video muted loop playsinline preload="none" poster="howto/' + id + '.jpg?v=' + CLIP_V + '" data-src="howto/' + id + '.mp4?v=' + CLIP_V + '"></video><div><b>' + t + '</b><p>' + d + '</p></div></div>').join('') +
      '<div class="hList"><button class="hRow" data-act="rules"><i>' + H_IC.book + '</i><span>All the rules</span></button><button class="hRow" data-act="opening"><i>' + H_IC.film + '</i><span>Watch the opening</span></button></div>';
    playClips();
  } else {
    $('hMore').innerHTML = '<div class="hList">' +
      '<button class="hRow" data-act="sound" aria-pressed="' + (sound.muted ? 'false' : 'true') + '"><i>' + H_IC.sound + '</i><span>Sound</span><span class="tog"><s></s></span></button>' +
      '<button class="hRow" data-signin="1"><i>' + H_IC.user + '</i><span>' + (signed ? 'Your account' : 'Sign in') + '<small>' + (signed ? 'Signed in as ' + esc(st.name || 'you') + '. Your pubs are saved.' : 'Playing as a guest. Your pub is on this phone.') + '</small></span></button>' +
      '<button class="hRow" data-act="reset"><i>' + H_IC.redo + '</i><span>Start this pub over</span></button>' +
      (signed ? '<button class="hRow warn" data-act="drop"><i>' + H_IC.bin + '</i><span>Delete this pub</span></button>' : '') +
      '<a class="hRow" href="/"><i>' + H_IC.games + '</i><span>More games<small>runthe.gg</small></span></a>' +
      '</div>';
  }
}
/* THE DAILY GIFT (the owner's cozy plan): seven days on a shelf. The count goes up by one a gift and waits for you, so nothing here
   says a day was missed. What is in one is `giftOf`, the sum the server does. Whether one is ready is the server's word. */
let guestGifts = false, giftWait = false, giftWon = null, giftNote = '';
const PARCEL = [['#b8543f', '#f6d99a'], ['#4d7d5c', '#f3e6c8'], ['#c08a35', '#8a2f2a'], ['#5b6fa0', '#f6d99a'], ['#8d5a86', '#f3e6c8'], ['#3f8a86', '#f7c46a'], ['#a83238', '#ffe3a0']];
const parcelArt = (i, open) => { const [c, r] = PARCEL[(i - 1) % PARCEL.length]; return '<svg class="pcl" viewBox="0 0 48 48" aria-hidden="true">' + (open
  ? '<path d="M9 23h30v18a3 3 0 0 1-3 3H12a3 3 0 0 1-3-3z" fill="' + c + '" opacity=".55"/><path d="M9 23l-5-7 14 2 6 5zM39 23l5-7-14 2-6 5z" fill="' + c + '" opacity=".75"/><path d="M17 33l5 5 9-11" fill="none" stroke="#8ff0dd" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round"/>'
  : '<rect x="8" y="21" width="32" height="23" rx="3" fill="' + c + '"/><path d="M8 36h32v5a3 3 0 0 1-3 3H11a3 3 0 0 1-3-3z" fill="#000" opacity=".16"/><rect x="21" y="21" width="6" height="23" fill="' + r + '"/><rect x="5" y="14" width="38" height="9" rx="2.5" fill="' + c + '"/><rect x="5" y="14" width="38" height="3" rx="1.5" fill="#fff" opacity=".2"/><rect x="21" y="14" width="6" height="9" fill="' + r + '"/><path d="M24 14C21 5 11 4 11 9.500c0 4 7 4.5 13 4.500zM24 14c3-9 13-10 13-4.5 0 4-7 4.5-13 4.500z" fill="none" stroke="' + r + '" stroke-width="3.2" stroke-linejoin="round"/>') + '</svg>'; };
/* you in a piece: head and shoulders for a top or a hat, head to toe for the rest. A top is shown without the apron over it. */
function pieceShot(key) {
  const [part, id] = giftPiece(CONFIG, key), me = { ...((S.layout && S.layout.me) || {}), [part]: id };
  if (part === 'shirt') me.apron = 'none';
  return '<img alt="" data-snap="' + snap.personKey(ME_LOOK, wearOpts(CONFIG, me), part !== 'shirt' && part !== 'hair') + '">';
}
const pieceName = (key) => { const [part, id] = giftPiece(CONFIG, key); return CONFIG.wardrobe[part][id].name; };
function paintGift(signed, gf) {
  const G = CONFIG.gift, n = gf ? gf.n : 0, ready = !signed || (gf && gf.ready), items = gf ? gf.items : [], el = $('hGift'), pub = esc(S.layout.name || 'your pub');
  if (giftWon && giftWon.item) {
    const [part] = giftPiece(CONFIG, giftWon.item), under = part === 'shirt' && S.layout.me.apron !== 'none';
    el.innerHTML = '<div class="gWon"><span class="pic">' + pieceShot(giftWon.item) + '</span><b>' + pieceName(giftWon.item) + '</b><p>' + (under ? 'You have it on now, under the apron.' : 'You have it on now.') + ' It is yours in every pub. Change it in Look.</p>' +
      '<div class="gTags"><i>' + money(giftWon.cash) + ' for ' + pub + '</i><i>A happy hour on the house</i></div></div>' +
      '<div class="gFoot"><button class="brass gGo" data-gift="done"><span><b>Take a look</b></span></button></div>';
    snap.fill(el); return;
  }
  /* where the round is: the day to open now, or the last one opened */
  const at = ready ? n % G.days + 1 : (n - 1) % G.days + 1, opened = ready ? at - 1 : at, base = n - opened;
  const days = [];
  for (let d = 1; d < G.days; d++) {
    const done = d <= opened, now = ready && d === at, g = giftOf(CONFIG, bar.chap.n, base + d, items);
    days.push('<div class="gDay' + (done ? ' done' : now ? ' now' : '') + '" data-day="' + d + '"><small>' + (now && signed ? 'Today' : 'Day ' + d) + '</small>' + parcelArt(d, done) + '<b>' + (done ? 'Opened' : money(g.cash)) + '</b></div>');
  }
  const big = giftOf(CONFIG, bar.chap.n, base + G.days, items), bigDone = opened === G.days, bigNow = ready && at === G.days;
  const bigHtml = '<div class="gBig' + (bigDone ? ' done' : bigNow ? ' now' : '') + '" data-day="' + G.days + '"><span class="pic">' + (!bigDone && big.item ? pieceShot(big.item) : parcelArt(G.days, bigDone)) + '</span><span class="t"><small>' + (bigNow && signed ? 'Today' : 'Day ' + G.days) + '</small>' +
    (bigDone ? '<b>Opened</b><p>A fresh round starts with the next one.</p>' : '<b>' + (big.item ? pieceName(big.item) : 'Double cash') + '</b><p>' + money(big.cash) + ' and a happy hour on the house.' + (big.item ? '' : ' You have every piece there is.') + '</p>') + '</span></div>';
  const today = ready ? giftOf(CONFIG, bar.chap.n, base + at, items) : null, held = S.gift.happy;
  const foot = !signed ? '<button class="brass gGo" data-signin="1"><span><b>Sign in</b><small>Gifts come with an account</small></span></button>'
    : ready ? '<button class="brass gGo" data-gift="open"' + (giftWait ? ' disabled' : '') + '><span><b>' + (giftWait ? 'Opening' : 'Open it') + '</b><small>' + money(today.cash) + ' for ' + pub + '</small></span></button>'
    : '<div class="gSaid"><b>' + (giftWon ? money(giftWon.cash) + ' for ' + pub : 'All opened for today') + '</b><small>The next one is ready tomorrow.</small></div>';
  el.innerHTML = '<div class="gGrid">' + days.join('') + '</div>' + bigHtml +
    (held ? '<p class="gLine held">You have ' + held + (held === 1 ? ' happy hour' : ' happy hours') + ' on the house. Use ' + (held === 1 ? 'it' : 'one') + ' after close: Shop, then Menu.</p>' : '') +
    '<p class="gLine">' + (!signed ? 'They are kept with your account. Sign in and the first one is ready.' : 'Skip a day and you lose nothing. They wait for you. A new day starts at midnight, ' + G.zoneName + '.') + '</p>' +
    '<div class="gFoot">' + (giftNote ? '<p class="gLine note" role="status">' + giftNote + '</p>' : '') + foot + '</div>';
  snap.fill(el);
}
/* OPEN TODAY'S: the server says yes, the gift goes in the night, and then it is a moment */
async function openGift() {
  if (giftWait) return;
  const was = Math.round(cashNow(S)), mine = store; giftWait = true; giftNote = ''; paintHome();
  const res = await mine.openGift().catch(() => 'offline');
  giftWait = false;
  if (mine !== store) { paintHome(); return; }   // another pub was opened meanwhile: this one has it when you come back
  const won = bankGifts().filter(c => c[1] > 0).pop();
  if (!won) {
    giftNote = res === 'offline' ? 'Could not reach your account. Try again in a minute.' : res === 'moved' ? 'Your pub just caught up with your account. Try once more.' : '';
    if (res === 'moved') resync();
    paintHome(); return;
  }
  const [, n, cash, happy, item] = won, day = (n - 1) % CONFIG.gift.days + 1;
  midTick = -1; keepMid();
  if (!homeOn || homeTab !== 'gift') { toast(parcelArt(day), money(cash) + ' from Uncle Ray', item ? pieceName(item) + ' too. It is on you now.' : 'It is in the safe.', 'gift'); paintHome(); return; }
  giftWon = { n, cash, happy, item }; paintHome();
  const from = $('hGift').querySelector(item ? '.pic' : '[data-day="' + day + '"]'), purse = $('hRes').firstChild, r = from.getBoundingClientRect(), at = { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  sound.ding(); buzz(item ? [14, 60, 20] : 14); sparkle(document.body, at.x, at.y, item ? 16 : 10, item ? 110 : 54);
  if (!isCalm()) from.animate([{ transform: 'scale(.86)' }, { transform: 'scale(1.07)', offset: 0.5 }, { transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.2,.8,.3,1)' });
  if (item) sound.goal();
  /* the cash counts up from what it was as the coins land. It is already in: this is only the telling. */
  const num = purse.lastChild, now = Math.round(cashNow(S)), say = (v) => money(was + v).replace('$', '');
  if (!isCalm()) num.textContent = say(0);
  coins(document.body, at, purse, item ? 9 : 6, () => { sound.cash(); countTo(num, now - was, say, 520); });
}
/* a guest has no record to count on, so gifts come with an account. The home only says so where there are gifts to open. */
async function askGuestGifts() {
  try { const r = await fetch('/api/bar/gift'); guestGifts = r.ok && (await r.json()).on === true; } catch (_) { guestGifts = false; }
  if (!auth()) paintHome();
}
/* the clips play only while they are on screen */
let clipWatch = null;
function playClips() {
  if (!('IntersectionObserver' in window)) return;
  if (!clipWatch) clipWatch = new IntersectionObserver((es) => { for (const e of es) { const v = e.target; if (e.isIntersecting) { if (!v.src) v.src = v.dataset.src; v.play().catch(() => {}); } else v.pause(); } }, { threshold: 0.4 });
  for (const v of $('hHow').querySelectorAll('video')) clipWatch.observe(v);
}
async function loadSlots() {
  const s = auth();
  if (!s) { slotList = null; paintHome(); return; }
  try {
    const r = await fetch('/api/bar/slots', { headers: { Authorization: 'Bearer ' + s.token }, cache: 'no-store' });
    if (r.ok) { const j = await r.json(); slotList = Array.isArray(j.slots) ? j.slots : []; }
    else if (slotList === null) slotList = [];
  } catch (_) { if (slotList === null) slotList = []; }
  paintHome();
}
function showHome() {
  homeOn = true; homeCut = true; document.body.classList.add('home');
  $('menu').classList.remove('on'); $('scrim').classList.remove('on');
  if (S && S.player.pouring) command(S, 'stop');
  homeTab = null;
  paintHome(); loadSlots();
}
function hideHome() {
  homeOn = false; document.body.classList.remove('home');
  if (clipWatch) for (const v of $('hHow').querySelectorAll('video')) v.pause();
  paused = false; renderer.recenter();
}
/* the other choice a saved night gives: throw it away and play the night from its start */
$('hOver').addEventListener('click', () => {
  if (!confirm('Start night ' + S.no + ' over? What you did tonight is lost.')) return;
  store.dropMid(); begin(); store.dropMid(); paintHome();
});
function playFromHome() { hideHome(); if (openingDecided) maybeOpening(); restBack(); }
/* another pub */
function useSlot(n, quiet) {
  if (n === slot) return;
  midTick = -1; keepMid();   // tonight in the pub you leave is kept, and is there when you come back
  slot = n; try { localStorage.setItem(SLOT_KEY, String(n)); } catch (_) {}
  store = createStore({ cfg: CONFIG, auth, slot: n });
  bar = store.bar(); begin(); homeCut = true;
  if (auth()) resync();
  paintAcct(); paintHome();
}
$('hPlay').addEventListener('click', playFromHome);
$('homeBtn').addEventListener('click', showHome);
$('home').addEventListener('click', (e) => { const b = e.target.closest('[data-ht]'); if (!b) return; homeTab = homeTab === b.dataset.ht ? null : b.dataset.ht; giftWon = null; giftNote = ''; paintHome(); });
const closeSheet = () => { homeTab = null; giftWon = null; giftNote = ''; if (clipWatch) for (const v of $('hHow').querySelectorAll('video')) v.pause(); paintHome(); };
$('hClose').addEventListener('click', closeSheet);
$('hDim').addEventListener('click', closeSheet);
addEventListener('keydown', (e) => { if (e.key === 'Escape' && homeOn && homeTab) closeSheet(); });
$('hSlots').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.signin) { $('hAcct').click(); return; }
  if (b.dataset.slot) useSlot(+b.dataset.slot);
});
$('home').addEventListener('click', async (e) => {
  const b = e.target.closest('button'); if (!b || b.closest('#hSlots') || b.dataset.ht || b.id === 'hClose') return;
  if (b.dataset.part) { wearPart = b.dataset.part; paintHome(); return; }
  if (b.dataset.signin && b.id !== 'hAcct') { $('hAcct').click(); return; }
  if (b.dataset.gift) { if (b.dataset.gift === 'open') openGift(); else closeSheet(); return; }
  if (b.dataset.wear) {
    if (b.getAttribute('aria-disabled')) return;
    const [k, id] = b.dataset.wear.split(':');
    command(S, 'wear', k, id);
    /* before the night opens, the change is one step of the night (no time passes) and kept for it */
    if (S.phase === 'open') { step(S, ctx); if (S.layout.me[k] === id) store.addPre(['wear', k, id]); }
    setTimeout(paintHome, S.phase === 'open' ? 0 : 150);
    return;
  }
  const act = b.dataset.act; if (!act) return;
  if (act === 'rules') { const h = $('how'); h.hidden = false; $('scrim').classList.add('on'); requestAnimationFrame(() => h.classList.add('on')); }
  else if (act === 'opening') { hideHome(); movieShown++; startMovie(); }
  else if (act === 'sound') { sound.setMuted(!sound.muted); soundLabel(); paintHome(); }
  else if (act === 'reset') $('resetBtn').click();
  else if (act === 'drop') {
    if (!confirm('Delete this pub for good? Its nights go with it.')) return;
    const ok = await store.drop();
    if (!ok) { paintAcct('Could not reach your account. Try again in a minute.'); return; }
    store = createStore({ cfg: CONFIG, auth, slot });
    bar = store.bar(); begin(); homeCut = true;
    if (auth()) resync();
    loadSlots();
  }
});
$('howClose').addEventListener('click', () => { if (homeOn) $('scrim').classList.remove('on'); });
if (homeOn) { document.body.classList.add('home'); }
/* the day can turn while the page is put away: the dot is right when you are back */
document.addEventListener('visibilitychange', () => { if (!document.hidden && homeOn && !homeTab) paintHome(); });

/* ---------------------------------------------------------------- the loop */
let acc = 0, last = performance.now(), frames = 0, fpsT = last, fps = 0, wasPhase = '';
let lockedFor = [];   // upgrades whose checklist is not met yet: their pads stay hidden
/* A PHONE THAT CANNOT KEEP UP drops the shine (render.js lite): three slow seconds in a row while the bar is open */
const SLOW_FPS = 28, SLOW_FOR = 3;
let slowFor = 0, wentLite = /[?&]shine\b/.test(location.search);   // ?shine keeps the full look whatever the frame rate (to compare)
let drawn = 0;
lateIn(bar, 9000).then(() => { lateOk = true; });   // the loading screen lifts once this pub's own pieces are here
function frame(now) {
  const dt = Math.min(0.25, (now - last) / 1000); last = now;
  if (!paused && !rest && !holdOpen && !homeOn && !document.hidden) {
    if (now >= hitUntil) acc += dt * scale;   // an impact frame holds the room still for a beat (impact)
    const tick = 1 / CONFIG.tickHz;
    let n = 0;
    while (acc >= tick && n < 400) {
      acc -= tick; n++;
      /* the auto player stops at the night's card unless asked to play on, so a check sees it */
      if (bot && (botAll || S.phase !== 'closed')) bot(S, ctx);
      const was = S.phase;
      step(S, ctx);
      if (S.done || S.phase !== was) break;
    }
  }
  if (S.phase !== wasPhase) {
    if (S.phase === 'closed') { showResults(); keepMid(); store.sendMid(); }
    wasPhase = S.phase;
  }
  if (S.done) {
    const end = endNight(S, ctx, bar), log = S.log.slice();
    bar = end.bar; begin(); if (end.result.chapterUp) { banner(end.result.chapterUp, 3200); sound.cheer(); sound.goal(); buzz([14, 70, 14, 70, 20]); impact(90, 4); sparkle(document.body, innerWidth / 2, innerHeight * 0.36, 16, 130); setTimeout(() => sparkle(document.body, innerWidth / 2, innerHeight * 0.36, 12, 90), 350); }
    else veil($('veil'));
    /* keep the night, and file it to the account: the server's bar comes back and the next night plays on it */
    store.finish(end.bar, end.result, log, debugPlay).then(took).catch(() => {});
  }
  if (now - midAt > 3000) { midAt = now; keepMid(); }
  stepVisit(dt); stepMovie(dt); stepRest(dt); stepToast(dt);
  const ui = deco.ui(); ui.alpha = Math.min(1, acc * CONFIG.tickHz); ui.spot = shopPick; ui.settle = settleFrames > 0; ui.held = !!rest || paused || homeOn; ui.visitor = visitorUi(); ui.movie = movieUi() || homeUi(); ui.ing = selIng;
  ui.locked = upgradeList(CONFIG).filter(id => (CONFIG.economy.upgrades[id].chapter || 1) > S.chapter);
  if (S.phase === 'after' && !(S.tick % 10)) lockedFor = upgradeList(CONFIG).filter(id => { const u = CONFIG.economy.upgrades[id]; return u.unlock && needsOf(CONFIG, u.unlock, unlockInfo(CONFIG, S.no, S.built, S.hires, S.layout, S.chapter, chapLive(), S.flags)).some(n => !n.ok); });
  if (lockedFor.length) ui.locked = ui.locked.concat(lockedFor); if (settleFrames > 0) settleFrames--;
  renderer.draw(S, ctx, now / 1000, ui);
  /* the room is on screen: lift the loading screen (index.html #loading). Two frames, so the first slow one has landed. */
  if (drawn < 2 && (drawn === 0 || lateOk) && ++drawn === 2) {
    /* what nobody needs in the first second: the pour's close-up, then the new pieces' models for the shop */
    setTimeout(() => renderer.loadPov(), 1200); setTimeout(() => snap.load(), 2500); setTimeout(() => loadNew(), 4000); document.body.classList.add('ready'); const ld = $('loading'); if (ld) setTimeout(() => ld.remove(), 700); }
  const open_ = S.phase === 'service' || S.phase === 'last' || S.phase === 'closing';
  sound.frame(S.player.pouring && !rest, open_ ? Math.min(1, S.patrons.length / Math.max(6, ctx.seats.length)) : 0, open_ && !!S.built.jukebox, homeOn || S.phase === 'done' ? 'clear' : weatherOf(CONFIG, S.no, S.seed));
  drawOverlays(); drawHud(); drawAsks(); drawStory(); drawSay(); deco.slots();
  frames++;
  if (now - fpsT > 1000) {
    fps = frames; frames = 0; fpsT = now;
    if (!wentLite && !document.hidden && (S.phase === 'service' || S.phase === 'last')) { slowFor = fps < SLOW_FPS ? slowFor + 1 : 0; if (slowFor >= SLOW_FOR) { wentLite = true; renderer.lite(); } }
    if (DEBUG) { const i = renderer.info(); $('dbg').textContent = fps + ' fps · ' + i.calls + ' calls · ' + i.tris + ' tris'; } }
  requestAnimationFrame(frame);
}
if (DEBUG) $('dbg').style.display = 'block';
begin();
paintHome();
/* WHETHER THE OPENING PLAYS is decided once a page load, and only once the bar is known: a guest's bar at once, a
   signed in player's after the account answers. Only a brand new bar plays it: night 1, no further-on save set
   aside on this phone, nothing done tonight yet. A device that is new to a player never plays it on an older bar. */
let movieShown = 0;
function decideOpening() {
  if (openingDecided) return; openingDecided = true; holdOpen = false;
  if (!homeOn) maybeOpening();
}
/* the opening plays when a brand new pub is first played: from Play on the home screen */
function maybeOpening() {
  if (bar.night === 1 && !store.older() && S.phase === 'open' && !S.iced && !seenOpening() && !/[?&]noopening\b/.test(location.search)) { movieShown++; startMovie(); }
}
{
  const a = window.RTG_AUTH, st = a && a.state ? a.state() : null;
  if (!a || (st && st.resolved && !st.signedIn)) decideOpening();
  /* the account never answered (offline, blocked): play as the guest this page is */
  else setTimeout(() => { const s2 = a.state ? a.state() : null; if (!s2 || !s2.signedIn) decideOpening(); }, 4000);
}
requestAnimationFrame(frame);
/* the account: on load, and whenever someone signs in or out */
let authSeen = null;
if (window.RTG_AUTH && window.RTG_AUTH.onChange) {
  window.RTG_AUTH.onChange(s => {
    if (!s.resolved) return; const id = s.signedIn ? s.userId : ''; if (id === authSeen) return; authSeen = id;
    if (id) { resync(); loadSlots(); }
    else { slotList = null; if (slot !== 1) useSlot(1, true); paintAcct(); decideOpening(); paintHome(); askGuestGifts(); }
  });
}

window.__bar = {
  wide: () => renderer.side(),
  look: (x, y) => renderer.look(x, y),
  season: () => renderer.season(),
  front: () => ({ on: renderer.frontOn(), dusk: renderer.dusk(), ...(renderer.frontOpt() || {}) }),
  light: () => renderer.light(),
  census: () => renderer.census(),
  openAt: () => renderer.openAt(),
  visit: () => (vis ? vis.phase : null),
  state: () => S, bar: () => bar, ctx: () => ctx, info: () => renderer.info(), fps: () => fps, lite: () => wentLite, pov: () => renderer.pov(),
  project: (x, y, h) => { const o = {}; renderer.project(x, y, h, o); return o; },
  where: (key, x, y) => renderer.where(key, x, y, {}),
  auto(on, all) { bot = on ? makeBot() : null; botAll = !!all; if (on) debugPlay = true; }, scale(n) { scale = n; },
  summary: () => ({ phase: S.phase, night: S.no, take: Math.round(S.take), result: S.result, built: { ...S.built }, cash: cashNow(S) }),
  load(b) { bar = upgradeBar(b, CONFIG); debugPlay = true; store.debug(bar); begin(); },
  late: () => !!newModels(),
  deco: () => ({ open: deco.open, mode: deco.mode() }),
  marker: () => fightMarker(S, CONFIG),
  game: GAME,
  movie: () => (movie ? movie.i : -1), movieShown: () => movieShown, skipMovie: () => endMovie(),
  rest: () => (rest ? { k: rest.k, n: rest.n || 0 } : null),
  home: () => homeOn, slot: () => slot, play: () => playFromHome(), homeShot(at, look, pos, fov, front) { HOME_SHOT = { at, look, fov, front: !!front }; if (pos) HOME_AT = pos; homeCut = true; },
};
