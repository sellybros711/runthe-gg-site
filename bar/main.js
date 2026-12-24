/* Run The Pub: the boot, the home screen and the loop.
 *
 * The page opens on the home, so what is here is what the home needs: the pub and its account, the scene, and the panels. Everything a night
 * needs (the HUD, the chips, the cards, the shop) is `play.js`, asked for as the loading screen lifts. Play waits for it (`needPlay`).
 *
 * The sim runs on a fixed tick; taps become commands, and render.js draws. Every number a player reads comes from the state or from CONFIG.
 *
 * ?debug shows the frame rate and draw calls. ?lite starts in the lighter look, ?shine never leaves the full one. ?play goes straight in.
 * window.__bar is for the checks. */
import { CONFIG, GAME } from './config.js?v=68';
import { weatherOf, upgradeBar, resume, midSum, startNight, step, endNight, makeCtx, command, clockOf, cashNow, upgradeList, chapterLabel, fightMarker, dayName, unlockInfo, needsOf, ownsWear, traySize } from './sim.js?v=81';
import { createStore } from './store.js?v=74';
import { createRenderer, wearOpts } from './render.js?v=134';
import { isLate, newModels, loadNew, holdNew } from './room.js?v=79';
import { late } from './late.js?v=1';
import { createSound } from './sound.js?v=23';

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
/* THE PIECES THAT COME LATER (`pieces2.js`). `lateIn` is done once this pub's are here: at once if it has none, or after `ms` if the
   network will not give them up. NOTHING IS EVER SEEN TO TURN UP (the owner, 2026-12-24: "Everything needs to load smoothly and not look like a glitch
   or buggy"): a pub that has any waits for them behind the loading screen. If they still have not come by then they are held (`holdNew`), and set out
   as you go in or while the page is put away (`setOut`), never while you look at the street. */
/* this, or not for longer than `ms` of the page being awake. Counted in short steps: a phone busy drawing the first room for seconds has not been waiting on
   the network, and one long timer would give up the moment it was free, with the file already there */
const atMost = (p, ms) => Promise.race([p, new Promise((ok) => { let n = ms / 100; const step = () => (n-- > 0 ? setTimeout(step, 100) : ok()); step(); })]);
const hasLate = (b) => !!(b && b.layout && Array.isArray(b.layout.items) && b.layout.items.some(o => isLate(CONFIG.items[o.id])));
const lateIn = (b, ms) => !hasLate(b) || newModels(true) ? Promise.resolve() : atMost(loadNew(), ms);
/* WHAT A NIGHT NEEDS (`play.js`): the HUD, the chips, the cards, the shop, and its half of the styles (`playstyle.js`). Null until it is here. `needPlay` is done
   when it is, however many tries that takes, so a tap that needs it waits and then goes ahead. */
let play = null, playComing = null, setOutNow = false;
const needPlay = () => {
  if (!playComing) { for (const f of ['./guide.js?v=1', './icons.js?v=11', './playstyle.js?v=1', './juice.js?v=1', './bot.js?v=79', './tomorrow.js?v=25']) late(f); playComing = late('./play.js?v=1').then((P) => { play = P.createPlay(hub); }); }   // side by side: play.js waits for the rest
  return playComing;
};
const hub = {
  $, get money() { return money; }, get S() { return S; }, get ctx() { return ctx; }, get bar() { return bar; }, get store() { return store; }, get bot() { return bot; }, get scale() { return scale; }, get homeOn() { return homeOn; },
  get paused() { return paused; }, set paused(on) { paused = on; }, get movieShown() { return movieShown; }, set movieShown(n) { movieShown = n; }, set bar(b) { bar = b; },
  get renderer() { return renderer; }, get sound() { return sound; }, get snap() { return snap; }, get ME_LOOK() { return ME_LOOK; }, get KID() { return KID; }, paintAcct, begin, paintHome, wait, auth,
};
/* THE SIGN-IN PANEL (`/arcade/auth-ui.js`, the site's own) is on nobody's screen until it is asked for, so it comes once the pub is up. Being
   signed in is `auth.js`, which is here from the start. A tap that beats the panel waits for it. */
const authTag = $('authUi');
const authPanel = () => window.RTGAuthUI || !window.RTG_AUTH ? Promise.resolve() : (authComing = authComing || new Promise((ok) => { const e = document.createElement('script'); e.src = authTag.getAttribute('src'); e.onload = ok; e.onerror = () => { e.remove(); setTimeout(() => { authComing = null; authPanel().then(ok); }, 1500); }; document.body.appendChild(e); }));
let authComing = null;
document.addEventListener('click', (e) => { if (window.RTGAuthUI || !e.target.closest('[data-rtg-signin]')) return; e.preventDefault(); wait(e.target.closest('[data-rtg-signin]'), authPanel()).then(() => { if (window.RTGAuthUI) window.RTGAuthUI.open(auth() ? 'account' : 'signin'); }); });
const backToIt = () => { if (play) play.restBack(); };
/* the late pieces go out, with no dust. Until then they are held */
function setOut() { if (setOutNow) return; setOutNow = true; holdNew(false); settleFrames = 2; }
function holdBack() { setOutNow = false; holdNew(true); }
/* A BUTTON WHOSE CODE IS STILL ON ITS WAY is down at once (`press`), and past a third of a second it breathes (`wait`). Then what was asked for happens */
function wait(el, done) { el.classList.add('press'); el.setAttribute('aria-busy', 'true'); const t = setTimeout(() => el.classList.add('wait'), 300), up = () => { clearTimeout(t); el.classList.remove('press', 'wait'); el.removeAttribute('aria-busy'); }; return done.then((v) => { up(); return v; }, (e) => { up(); throw e; }); }
let lateOk = false;
function resync() {
  /* the account's pub may have a piece whose model is not here yet: it comes first, so nothing pops in */
  store.sync().then((res) => lateIn(store.bar(), 5000).then(() => res)).then((res) => {
    if (res === 'choose') { openingDecided = true; holdOpen = false; needPlay().then(() => play.showChoose()); paintAcct(); return; }   // two bars: not a new player
    const sb = store.bar();
    /* a different bar arrived (the account's): a night not started yet begins again on it */
    /* or the account holds this night further on than this phone does (played on another phone): pick it up */
    const came = store.midArrived();
    if ((sb !== bar || came) && (!S || (S.phase === 'open' && !S.iced))) { bar = sb; begin(); backToIt(); }
    bankGifts();   // a gift this pub is owed, when the night under way was kept
    paintAcct(); decideOpening(); paintHome();
  }).catch(() => { openingDecided = true; holdOpen = false; });
}
let ctx, S, bot = null, botAll = false, scale = 1, settleFrames = 0;
const money = (n) => '$' + n;

const sound = createSound();
const renderer = createRenderer($('view'), { cfg: CONFIG, upgrades: upgradeList(CONFIG) });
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
  if (hasLate(bar) && !newModels(true)) holdBack(); else setOut();   // a pub whose own pieces have not come: they wait to be set out
  if (play) play.reset();   // the HUD, the cards and the chips start on it too
  settleFrames = 2;
  store.keep(bar);
  bankGifts();   // before the look below: a piece from a gift has to be yours to be worn
  /* what the player changed on the home screen for this night, kept through a refresh */
  const pre = store.pre();
  if (pre.length && !back) { for (const c of pre) command(S, ...c); step(S, ctx); }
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
/* the menu, and how it works: only ever opened by a button */
let paused = false;
/* the first night holds still until the page knows whether the opening plays (decideOpening, below) */
let openingDecided = false, holdOpen = true;

/* ---------------------------------------------------------------- DECORATE */
/* pictures for the screens that are not the game: portraits and pieces (snap.js) */
/* The studio (snap.js) is asked for with the first picture somebody opens, not at the start. A key names a picture. */
const snap = (() => {
  let real = null, coming = null; const waiting = new Set();
  const load = () => (coming = coming || late('./snap.js?v=108').then((M) => { real = M.createSnap(CONFIG); for (const el of waiting) real.fill(el); waiting.clear(); }));
  return {
    fill(el) { if (real) return real.fill(el); waiting.add(el); load(); }, stop(el) { waiting.delete(el); if (real) real.stop(el); }, get: (k) => (real ? real.get(k) : undefined), load,
    /* the faces the next cards will show, taken ahead one at a time, so a card opens with them on it */
    warm(keys) { load(); coming.then(() => real.warm(keys)); },
    /* a person: their look, and the options people.js draws them with */
    personKey: (look, opts, full) => 'p:' + (look | 0) + ':' + encodeURIComponent(JSON.stringify(opts || {})) + (full ? ':full' : ''),
    levelKey: (id, lv, styles) => 'l:' + id + ':' + lv + ':' + encodeURIComponent(JSON.stringify(styles || {})),
  };
})();
const ME_LOOK = 4242, KID = { size: 0.62, lift: 0.33 };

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
const homeFront = () => !HOME_SHOT && (homeTab !== 'you' || !setOutNow);   // the Look panel's camera goes in once the pub's pieces can be set out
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
  if (gOn && !giftComing) setTimeout(loadGifts, 2500);   // here before anyone reaches for it, and not in the first second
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
/* what is drawn on the panel is its own file (gift.js), asked for when the panel is first opened */
let gifts = null, giftComing = null;
const loadGifts = () => (giftComing = giftComing || needPlay().then(() => late('./gift.js?v=8')).then((M) => { gifts = M.createGifts({ get S() { return S; }, get bar() { return bar; }, get won() { return giftWon; }, get wait() { return giftWait; }, get note() { return giftNote; }, $, CONFIG, snap, money, esc, me: ME_LOOK, wearOpts, sound }); if (homeOn && homeTab === 'gift') paintHome(); }));
function paintGift(signed, gf) { if (gifts) gifts.paint(signed, gf); else loadGifts(); }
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
  if (!homeOn || homeTab !== 'gift') { needPlay().then(() => play.toast(gifts.art(day), money(cash) + ' from Uncle Ray', item ? gifts.nameOf(item) + ' too. It is on you now.' : 'It is in the safe.', 'gift')); paintHome(); return; }
  giftWon = { n, cash, happy, item }; paintHome();
  gifts.moment(day, was, item);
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
/* THROUGH THE DOOR. Everything the first look inside can show is here before the home goes: the night's half of the page, this pub's own pieces, the pour's
   close-up (a night picked up at a tap swoops straight in), whoever is playing, and the shop or the hiring list when that is what you walk into. */
const playing = () => !!(S.show || (S.event && CONFIG.events[S.event].host));
const allIn = () => !!play && (!hasLate(bar) || !!newModels(true)) && renderer.povIn() && (!playing() || !!renderer.show()) && play.restIn();
const goingIn = () => needPlay().then(() => Promise.all([lateIn(bar, 9000), atMost(renderer.loadPov(), 6000), playing() && atMost(renderer.loadShow(), 6000), atMost(play.needRest(), 6000)]));
let going = false;
function playFromHome() {
  const go = () => { going = false; if (!homeOn) return; setOut(); hideHome(); if (openingDecided) maybeOpening(); backToIt(); };
  if (allIn()) { go(); return; }
  if (going) return; going = true; wait($('hPlay'), goingIn()).then(go); setTimeout(() => { if (going) $('hPlaySub').textContent = 'One moment.'; }, 300);
}
/* the Look panel looks at you inside, so it needs the room as it is */
function lookIn() { if (!setOutNow) lateIn(bar, 5000).then(() => { if (homeTab === 'you') setOut(); }); }
/* another pub */
function useSlot(n, row) {
  if (n === slot) return;
  const next = createStore({ cfg: CONFIG, auth, slot: n });
  const go = () => {
    if (n === slot) return;
    midTick = -1; keepMid();   // tonight in the pub you leave is kept, and is there when you come back
    slot = n; try { localStorage.setItem(SLOT_KEY, String(n)); } catch (_) {}
    store = next;
    bar = store.bar(); begin(); homeCut = true;
    if (auth()) resync();
    paintAcct(); paintHome();
  };
  /* its own pieces first, so the street changes once */
  if (row && hasLate(next.bar()) && !newModels(true)) wait(row, lateIn(next.bar(), 5000)).then(go); else go();
}
$('hPlay').addEventListener('click', playFromHome);
$('homeBtn').addEventListener('click', showHome);
$('home').addEventListener('click', (e) => { const b = e.target.closest('[data-ht]'); if (!b) return;
  if (b.dataset.ht === 'gift' && !gifts) { if (!b.classList.contains('press')) wait(b, loadGifts()).then(() => { if (homeOn && !homeTab) { homeTab = b.dataset.ht; paintHome(); } }); return; }   // the panel opens with something in it
  homeTab = homeTab === b.dataset.ht ? null : b.dataset.ht; giftWon = null; giftNote = ''; if (homeTab === 'you') lookIn(); paintHome(); });
const closeSheet = () => { homeTab = null; giftWon = null; giftNote = ''; if (clipWatch) for (const v of $('hHow').querySelectorAll('video')) v.pause(); paintHome(); };
$('hClose').addEventListener('click', closeSheet);
$('hDim').addEventListener('click', closeSheet);
addEventListener('keydown', (e) => { if (e.key === 'Escape' && homeOn && homeTab) closeSheet(); });
$('hSlots').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.signin) { $('hAcct').click(); return; }
  if (b.dataset.slot) useSlot(+b.dataset.slot, b);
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
  if (act === 'rules') wait(b, needPlay()).then(() => { const h = $('how'); h.hidden = false; $('scrim').classList.add('on'); requestAnimationFrame(() => h.classList.add('on')); });
  else if (act === 'opening') wait(b, goingIn()).then(() => { setOut(); hideHome(); movieShown++; play.startMovie(); });
  else if (act === 'sound') { sound.setMuted(!sound.muted); if (play) play.soundLabel(); paintHome(); }
  else if (act === 'reset') wait(b, needPlay()).then(() => $('resetBtn').click());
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
$('hPubLine').addEventListener('click', () => wait($('hPubLine'), needPlay()).then(() => play.showChap()));
if (homeOn) { document.body.classList.add('home'); }
/* the day can turn while the page is put away: the dot is right when you are back */
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (!hasLate(bar) || newModels(true)) setOut(); } else if (homeOn && !homeTab) paintHome(); });

/* ---------------------------------------------------------------- the loop */
let acc = 0, last = performance.now(), frames = 0, fpsT = last, fps = 0, wasPhase = '';
let lockedFor = [];   // upgrades whose checklist is not met yet: their pads stay hidden
/* A PHONE THAT CANNOT KEEP UP drops the shine (render.js lite): three slow seconds in a row while the bar is open */
const SLOW_FPS = 28, SLOW_FOR = 3;
let slowFor = 0, wentLite = /[?&]shine\b/.test(location.search);   // ?shine keeps the full look whatever the frame rate (to compare)
let drawn = 0;
/* THE LOADING SCREEN LIFTS ON A FINISHED PICTURE: the street with this pub's own pieces in it, and the lettering in its own faces (they come from
   elsewhere, so not for long). Straight into a night, it waits for the night's own things too. */
holdNew(true);
Promise.all([homeOn ? lateIn(bar, 9000) : goingIn(), document.fonts && document.fonts.ready ? atMost(document.fonts.ready, 1500) : null]).then(() => { if (!homeOn || !hasLate(bar) || newModels(true)) setOut(); lateOk = true; });
/* WHAT THE HOME DID WITHOUT, once the loading screen is gone and nothing is in the way of the first look: what Play waits for, then this pub's own
   pieces if they had not come, the pour's close-up, the pictures, and last the pages of the shop */
function theRest() {
  needPlay().then(() => setTimeout(() => play.loadRest(), 3000));
  if (playing()) renderer.loadShow(); setTimeout(loadNew, hasLate(bar) ? 0 : 3300);
  setTimeout(authPanel, 200); setTimeout(() => renderer.loadPov(), 500); setTimeout(() => { snap.load(); needPlay().then(() => snap.warm(play.faces())); }, 1500);
}
function frame(now) {
  const dt = Math.min(0.25, (now - last) / 1000); last = now;
  if (play && !paused && !play.resting() && !holdOpen && !homeOn && !document.hidden) {
    if (!play.hold(now)) acc += dt * scale;   // an impact frame holds the room still for a beat (impact)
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
  if (play && S.phase !== wasPhase) {
    if (S.phase === 'closed') { play.showResults(); keepMid(); store.sendMid(); }
    wasPhase = S.phase;
  }
  if (S.done) {
    const end = endNight(S, ctx, bar), log = S.log.slice();
    /* the night just done is not one to go back into: what was kept of it goes first, or `begin` would play its commands on tomorrow */
    bar = end.bar; store.dropMid(); begin(); play.turned(end.result.chapterUp);
    /* keep the night, and file it to the account: the server's bar comes back and the next night plays on it */
    store.finish(end.bar, end.result, log, debugPlay).then(took).catch(() => {});
  }
  if (now - midAt > 3000) { midAt = now; keepMid(); }
  const ui = play ? play.before(dt) : { decorating: false, held: true }; ui.alpha = Math.min(1, acc * CONFIG.tickHz); ui.settle = settleFrames > 0; ui.movie = ui.movie || homeUi();
  ui.locked = upgradeList(CONFIG).filter(id => (CONFIG.economy.upgrades[id].chapter || 1) > S.chapter);
  if (play && S.phase === 'after' && !(S.tick % 10)) lockedFor = upgradeList(CONFIG).filter(id => { const u = CONFIG.economy.upgrades[id]; return u.unlock && needsOf(CONFIG, u.unlock, unlockInfo(CONFIG, S.no, S.built, S.hires, S.layout, S.chapter, play.chapLive(), S.flags)).some(n => !n.ok); });
  if (lockedFor.length) ui.locked = ui.locked.concat(lockedFor); if (settleFrames > 0) settleFrames--;
  renderer.draw(S, ctx, now / 1000, ui);
  /* the room is on screen: lift the loading screen (index.html #loading). Two frames, so the first slow one has landed. */
  if (drawn < 2 && (drawn === 0 || lateOk) && ++drawn === 2) {
    document.body.classList.add('ready');
    const ld = $('loading'); setTimeout(() => { if (ld) ld.remove(); setTimeout(theRest, 20); }, 700); }
  const open_ = S.phase === 'service' || S.phase === 'last' || S.phase === 'closing';
  /* whoever plays tonight: the jukebox gives way for a set, and the room is told once who it is */
  const gig = open_ && !homeOn && renderer.show();
  if (gig) gig.hear(sound, now / 1000);
  sound.frame(S.player.pouring && !(play && play.resting()), open_ ? Math.min(1, S.patrons.length / Math.max(6, ctx.seats.length)) : 0, open_ && !!S.built.jukebox && !(gig && gig.playing()), homeOn || S.phase === 'done' ? 'clear' : weatherOf(CONFIG, S.no, S.seed));
  if (play) play.after(gig);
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
  if (!homeOn) needPlay().then(() => { if (!homeOn) maybeOpening(); });
}
/* the opening plays when a brand new pub is first played: from Play on the home screen */
function maybeOpening() {
  if (bar.night === 1 && !store.older() && S.phase === 'open' && !S.iced && !play.seenOpening() && !/[?&]noopening\b/.test(location.search)) { movieShown++; play.startMovie(); }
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
if (window.RTG_AUTH && window.RTG_AUTH.boot) window.RTG_AUTH.boot();   // the panel does this too, but it is not here yet
if (window.RTG_AUTH && window.RTG_AUTH.onChange) {
  window.RTG_AUTH.onChange(s => {
    if (!s.resolved) return; const id = s.signedIn ? s.userId : ''; if (id === authSeen) return; authSeen = id;
    if (id) { resync(); loadSlots(); }
    else { slotList = null; if (slot !== 1) useSlot(1); paintAcct(); decideOpening(); paintHome(); askGuestGifts(); }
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
  visit: () => (play && play.visit() ? play.visit().phase : null),
  state: () => S, bar: () => bar, ctx: () => ctx, info: () => renderer.info(), fps: () => fps, lite: () => wentLite, pov: () => renderer.pov(),
  project: (x, y, h) => { const o = {}; renderer.project(x, y, h, o); return o; },
  where: (key, x, y) => renderer.where(key, x, y, {}),
  auto(on, all) { bot = on ? play.makeBot() : null; botAll = !!all; if (on) debugPlay = true; }, scale(n) { scale = n; },
  summary: () => ({ phase: S.phase, night: S.no, take: Math.round(S.take), result: S.result, built: { ...S.built }, cash: cashNow(S) }),
  load(b) { bar = upgradeBar(b, CONFIG); debugPlay = true; store.debug(bar); begin(); },
  late: () => !!newModels(), lateHere: () => !!newModels(true),   // the late pieces are here and set out, or only here
  /* who plays tonight, what they are doing, and where they are on the screen */
  gig: () => { const g = renderer.show(), at = g && g.spot(); if (!at) return null; const q = { x: 0, y: 0 }; renderer.project(at[0], at[1], 1, q); return { who: g.who(), doing: g.doing(), playing: g.playing(), x: q.x, y: q.y }; },
  deco: () => ({ open: !!play && play.deco.open, mode: play ? play.deco.mode() : null }),
  marker: () => fightMarker(S, CONFIG),
  game: GAME,
  movie: () => (play && play.movie() ? play.movie().i : -1), movieShown: () => movieShown, skipMovie: () => play.endMovie(),
  rest: () => { const r = play && play.resting(); return r ? { k: r.k, n: r.n || 0 } : null; },
  home: () => homeOn, slot: () => slot, play: () => playFromHome(), homeShot(at, look, pos, fov, front) { HOME_SHOT = { at, look, fov, front: !!front }; if (pos) HOME_AT = pos; homeCut = true; },
};
