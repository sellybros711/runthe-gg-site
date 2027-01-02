/* Run The Pub: everything a night needs and the home screen does not. The HUD and the chips over the room, the pour's buttons and the keys,
 * the cards (the night's, the morning's, the chapter's, the pause), the opening, and the shop after hours. `main.js` puts up the home and
 * runs the loop. It asks for this file as the loading screen lifts, and Play waits for it (`needPlay`), so nothing here is tapped before it is here.
 *
 * `hub` is what main.js lends. What changes is read through it each time and never kept: the night (`hub.S`), its map (`hub.ctx`), the pub
 * (`hub.bar`), whether the home is up (`hub.homeOn`) and whether a card holds the clock (`hub.paused`). */
import { CONFIG } from './config.js?v=134';
import { canPlace, canHang, canSpot, placeOf } from './map.js?v=82';
import { weatherOf, finishOf, isAway, nextStep, chapNow, pieceLevel, levelCost, levelBlock, levelTier, command, goalOf, clockOf, stageOf, stationOpen, cashNow, upgradeList, ownsStyle, itemUnlocked, liveMap, cashSeat, chapterName, nextChapter, route, rentOf, chapterLabel, askMet, happyNow, priceOf, fightMarker, dayName, eventsFor, unlockInfo, bigNightOn, vibeProfile, needsOf, messCovered, recipeOf, glassFor, groupOf, groupLines, wellOf, traySize, partOf, nextIng, covers, agentIn, usualUp, heartsOf, toNextHeart, visitMax, coastersFor, dueOn, dayOf, actOff, nameOk, dirty, standAt, owes, shopNow, played, castLook } from './sim.js?v=151';
import { wearOpts } from './render.js?v=209';
import { seasonWear } from './people.js?v=75';
import { seasonOf } from './street.js?v=137';
import { loadNew } from './room.js?v=153';
import { late } from './late.js?v=20';
/* late files of their own: asked for as main.js asked for this one, so a failed one is tried again (late.js) */
const { tomorrowOf } = await late('./tomorrow.js?v=100');
const { drinkArt, ingArt, stationArt, glassArt, coasterArt, heartArt } = await late('./icons.js?v=55');
const { buzz, coins, slide, sparkle, countTo, reveal, veil, isCalm } = await late('./juice.js?v=1');
const { makeBot } = await late('./bot.js?v=154');
const { GUIDE } = await late('./guide.js?v=22');
const { PLAY_CSS } = await late('./playstyle.js?v=44');
const LIVING = await late('./living.js?v=61');
const TOUCH = await late('./touch.js?v=54');
/* the old bar of station buttons, for whoever has its switch on (the menu). Off, it is never asked for. On, it is here before the pub is */
const RAIL_KEY = 'rtb-stations', loadRail = () => late('./rail.js?v=5');
const wantsRail = () => { try { return localStorage.getItem(RAIL_KEY) === '1'; } catch (_) { return false; } };
const RAIL0 = wantsRail() ? await loadRail() : null;

export function createPlay(hub) {
{ const st = document.createElement('style'); st.textContent = PLAY_CSS; document.head.appendChild(st); document.body.classList.add('styled'); document.getElementById('how').innerHTML = GUIDE; }   // the night's parts are shown from here on
const { $, renderer, money, sound, snap, paintAcct, ME_LOOK, begin, paintHome, KID } = hub;
const touch = renderer.lendTouch(TOUCH);   // the light round what needs you
renderer.lend(LIVING);   // the cast, and how a guest stands at the dartboard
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
const crew = LIVING.createCrew({ get S() { return hub.S; }, get ctx() { return hub.ctx; }, $, CONFIG, snap, sound, money, drinkIcon: (d) => drinkIcon(d) });
const STAGE_COL = { chatty: 'var(--ok)', loud: 'var(--warn)', sloppy: 'var(--hot)', done: 'var(--bad)' };
const STAGE_WORD = { fresh: '', chatty: 'Chatty', loud: 'Loud', sloppy: 'Sloppy', done: 'Done' };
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
  if (!hub.S || !hub.S.clean) return '';
  const used = [];
  for (const id in hub.ctx.map.stations) { const st = hub.ctx.map.stations[id], g = st.drink && stationOpen(hub.ctx, id) && glassFor(CONFIG, CONFIG.drinks[st.drink]); if (g && !used.includes(g)) used.push(g); }
  let h = used.map(g => { const n = hub.S.clean[g], R = CONFIG.glasses.racks[g]; return '<span class="gl' + (n <= 0 ? ' low out' : n <= 2 ? ' low' : '') + '" title="' + n + ' clean ' + R.name + '">' + glassArt(g) + '<b>' + n + '</b></span>'; }).join('');
  const held = hub.S.player.dirty.length;
  if (held) h += '<span class="gl held" title="' + held + ' empties in hand">' + ICON.empties() + '<b>' + held + '</b></span>';
  return h;
}
const VIBE_WORD = { sports: 'Sports', dive: 'Dive', lounge: 'Lounge', pub: 'Pub', party: 'Party', wine: 'Wine', cocktail: 'Cocktail' };
/* a checklist: what a thing needs, each line ticked or crossed */
const checklist = (list) => '<span class="needs">' + list.map(n => '<i class="' + (n.ok ? 'ok' : 'no') + '">' + (n.ok ? '&#10003; ' : '&#10007; ') + n.label + '</i>').join('') + '</span>';
/* tell the camera what the HUD covers: the top bar, the stations when they are a column on the right, the goal line */
function fitHud() {
  /* an iPhone's home screen app is given a page as short as its status bar, so the home indicator is already below it: no second gap for it (the owner's phone) */
  document.body.classList.toggle('short', !!navigator.standalone && innerHeight > innerWidth && screen.height - innerHeight > 40);
  const r = rail.getBoundingClientRect(), col = r.width > 0 && r.left > innerWidth * 0.5 && r.height > r.width, t = $('top').getBoundingClientRect();
  renderer.front(deco.front());
  /* an upgrade's card or the pause card docked on the right of a sideways phone: the room is framed in what it leaves free */
  const pc = rest && rest.k === 'card' ? $('restCard') : $('padCard'), docked = pc.classList.contains('on') && innerHeight < 520 && innerWidth > innerHeight;
  renderer.inset(0, docked ? innerWidth - pc.offsetLeft + (rest ? 8 : 48) : col ? Math.round(innerWidth - r.left + 6) : 0, Math.round(Math.max(0, t.bottom)), innerHeight < 520 ? (railOn() ? 44 : 10) : railOn() || shopOn() ? 60 : 30);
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

/* ---------------------------------------------------------------- the overlays */
const over = $('over'), rail = $('rail');
/* A STATION is one thing in the room (the owner, 2026-12-07: one a station). A pouring station is a group of lines (config `menu.groups`): a tap on it
   walks you there, and you pick what to pour once you are at it. */
const GROUPS = CONFIG.menu.groups;
/* still owed from the tray: guests whose order you took, less what is already poured (touch.js) */
const owedOf = (dk) => TOUCH.owedOf(hub.S, hub.ctx, dk);
/* the line to walk to at a station: the one most owed, else its first */
function lineFor(g) {
  const ls = groupLines(hub.ctx, g); let best = ls[0], n = 0;
  for (const id of ls) { const k = owedOf(hub.ctx.map.stations[id].drink); if (k > n) { n = k; best = id; } }
  return best;
}

/* ---------------------------------------------------------------- THE ROOM IS WHAT YOU TAP (the owner, 2026-12-24: "You should be able to click on the
   different parts in the part to activate them not just the buttons"). `now` is what needs you (touch.js `needs`), and it glows. A small sign over it says
   what it is until you know it, and after that only a count. The next step always has its name. */
const LEARN = 4, KNOWN = 3, STUCK_S = 8, ASK_S = 6;   // nights the words stay up, times you use a thing before its name goes, seconds of standing still, seconds a ? is answered for
const wide = matchMedia('(hover: hover) and (min-width: 900px)');   // a computer: the signs carry their keys, and the pointer names what it is over
let things = [], thingsCtx = null, now = {}, hover = null, asking = 0;
const taps = {}, signs = new Map(), KNOWN_KEY = 'rtb-known';
let known = {}; try { known = JSON.parse(localStorage.getItem(KNOWN_KEY)) || {}; } catch (_) {}
const learnt = (id) => hub.S.no > LEARN || (known[id] || 0) >= KNOWN;
const kindOf = (t) => t.seat != null ? 'seat' : t.id;
function learn(k) { if ((known[k] || 0) >= KNOWN) return; known[k] = (known[k] || 0) + 1; try { localStorage.setItem(KNOWN_KEY, JSON.stringify(known)); } catch (_) {} }
const inService = () => hub.S.phase === 'service' || hub.S.phase === 'last' || hub.S.phase === 'closing';
/* may it be tapped now? The ice and the sign before you open, the rest after. A clean table is only floor */
function live(t) {
  if (t.id === 'corner') return !!labp && !labp.making() && shopOn() && !deco.open;   // nothing of a drink in the works is in a night
  if (hub.S.phase === 'open') return !deco.open && (t.id === 'ice' || t.id === 'sign');
  if (!inService() || t.id === 'ice' || t.id === 'sign') return false;
  return t.seat != null ? !!now[t.id] : t.id === 'bell' ? hub.S.staff.length > 0 && !!hub.S.rules : true;
}
/* THE SHOP IS OPEN after close, and before you open too (the owner, 2026-12-29: "I want to be able to see the tabs before I open the bar as well"). Not while June
   is here with her list */
const early = () => hub.S.phase === 'open' && shopNow(hub.S) && !juneIn() && !(vis && vis.agent && vis.phase !== 'out' && vis.phase !== 'gone'), shopOn = () => hub.S.phase === 'after' || early();
const mid = { x: 0, y: 0 }, midOf = (q) => renderer.project(q.sim[0], q.sim[1], q.sim[2], mid);
/* WHAT A TAP ON THE ROOM MEANS: the nearest thing that makes sense. How far off a finger may be grows with how much the thing wants you, and it is
   never less than a thumb. A guest who is asking counts too, by their body: their bubble is a button of its own and is over all of this. */
const REACH = [14, 22, 26], PULL = [0, 10, 16];
const la = { x: 0, y: 0 }, lb = { x: 0, y: 0 };
function nearLine(l, x, y) { renderer.project(l[0], l[2], 0.2, la); renderer.project(l[1], l[2], 0.2, lb); const dx = lb.x - la.x, dy = lb.y - la.y, f = Math.max(0, Math.min(1, ((x - la.x) * dx + (y - la.y) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(x - la.x - dx * f, y - la.y - dy * f); }
function pickAt(x, y, g) {
  let best = null, bs = 1e9;
  for (const t of things) {
    if (!live(t) && !(g && t.id === 'corner' && labp && inService())) continue; const q = touch.shape(t); if (!q) continue;   // the test corner says one line to a tap in a night, and nothing points at it
    const k = now[t.id] ? now[t.id].k : 0, ppm = renderer.ppm(); let d = touch.away(t, x, y, midOf(q)); const on = d < 1.5, low = Math.min(q.half[0], q.half[1]) * ppm;
    if (t.lane) for (const l of t.lane) d = Math.min(d, 3 + nearLine(l, x, y));
    if (d > Math.max(REACH[k], 23 - low)) continue;
    /* right on it beats anything beside it, however much that wants you. On two at once, one behind the other: the one you are nearer the middle of */
    const far = Math.hypot(mid.x - x, mid.y - y), sc = on ? -30 - PULL[k] * 0.4 + far * 0.3 : d - PULL[k] + far * 0.03; if (sc < bs) { bs = sc; best = t; }
  }
  /* one of your crew, while the shop is open: their page. What is under the finger itself, and lit, comes before them */
  if (shopOn()) for (const V of hub.S.staff) { if (!hub.S.hires[V.role]) continue; const at = renderer.crewAt(V, hub.S); renderer.where(V.role, at[0], at[1], gl); renderer.project(gl.x, gl.y, 1.0, pt); const d = Math.hypot(pt.x - x, (pt.y - y) * 0.8); if (d < 26 && d - 26 < bs) { bs = d - 26; best = { crew: V.role }; } }
  for (const p of hub.S.patrons) {
    if (!((p.seat >= 0 && (!hub.S.rules || standAt(hub.ctx, p))) || p.state === 'ride')) continue;
    const ask = p.state === 'want' || p.state === 'ride' || p.state === 'trouble'; renderer.where('p' + p.id, p.x, p.y, gl); renderer.project(gl.x, gl.y, 1.1, pt);
    const d = Math.hypot(pt.x - x, pt.y - y), o = ask && pats.get(p.id);
    /* right on somebody who is asking, or where their bubble was a moment ago (they walk, and the room moves under a finger): that is them, and not the
       window or the taps behind them, unless what is behind is lit */
    let on = ask && d < 16; if (o && !on && o.bub.style.display !== 'none') { renderer.project(gl.x, gl.y, 2.2, pt); on = Math.hypot(pt.x - x, pt.y - 22 - y) < 27; }
    if (!on && d > (ask ? 40 : 24)) continue;
    const sc = (on ? -33 : Math.max(0, d - 12) - (ask ? 11 : -5)) - (g && g.k === 'p' && g.id === p.id ? 6 : 0); if (sc < bs) { bs = sc; best = p; }
  }
  return best;
}
/* a thing was tapped, by its shape, its sign, its key, the arrow at the edge or an old button */
function act(id) {
  const w = now[id] || {}, t = things.find(o => o.id === id); hideCut(); touchedAt = performance.now(); taps[id] = performance.now() / 1000; asking = 0;
  if (w.k && t) learn(kindOf(t));
  if (id === 'till') { askTill(); return; }
  /* the test corner: the page it is made on, and one line while you serve */
  if (id === 'corner') { if (shopOn()) { labp.open(); deco.show('originals'); } else { const [x, y] = renderer.jarAt; floatAt(x, y, 2.2, 'We make our own drinks here after hours.', 'say'); } return; }
  if (id === 'bell') { if (crew.ring()) buzz(8); else sound.ding(); return; }
  if (w.go) { command(hub.S, 'then', 'p', w.go[1], 'glass'); return; }
  if (t && t.seat != null) { command(hub.S, 'then', 'm', w.seat != null ? w.seat : t.seat); return; }
  /* the phone is for a cab: it rings one for whoever has waited longest for a ride */
  if (id === 'phone') { const r = hub.S.patrons.filter(p => p.state === 'ride').sort((a, b) => a.id - b.id)[0]; if (r) { command(hub.S, 'then', 'p', r.id, 'cab'); return; } }
  const to = GROUPS[id] ? lineFor(id) : id; if (to) command(hub.S, 'then', 'st', to);
}
let touchedAt = 0;   // when a hand last did something: standing still for a while brings the words back
/* HAVE ONE is on the till. The first tap asks, over the till, so a slip never costs you a drink */
let tillT = 0;
function askTill() { const b = $('meBtn'); tillT = performance.now(); b.classList.add('ask'); }
const PIC = { ice: ICON.ice, wash: ICON.washer, phone: ICON.phone, sign: ICON.sign, pass: ICON.kitchen, corner: () => '<svg viewBox="0 0 24 24"><path d="M6 8h12v11a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2z" fill="#cfe2ea" stroke="#1c100a" stroke-width="1.400"/><path d="M7 13h10v6a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1z" fill="#f0a030"/><path d="M6.500 4h11v4h-11z" fill="#c99a5a" stroke="#1c100a" stroke-width="1.400"/></svg>', sink: () => drinkIcon('water') }, artOf = (id) => GROUPS[id] ? stationArt(id) : (PIC[id] || ICON.empties)();
const signBox = document.createElement('div'); over.appendChild(signBox);   // before the guests, so an order is always on top of a sign
const way = document.createElement('button'); way.className = 'wayto'; document.body.appendChild(way);
way.addEventListener('click', (e) => { e.stopPropagation(); const t = things.find(o => o.id === way.dataset.id), q = t && touch.shape(t); if (!q) return; renderer.look(q.sim[0], q.sim[1]); act(t.id); });
/* the glasses that are running low, over the washer: a glass and a number each (red at none). Plenty of everything says nothing */
function lowGlasses() {
  const S = hub.S, used = []; if (!S.clean) return '';
  for (const id in hub.ctx.map.stations) { const st = hub.ctx.map.stations[id], g = st.drink && stationOpen(hub.ctx, id) && glassFor(CONFIG, CONFIG.drinks[st.drink]); if (g && !used.includes(g)) used.push(g); }
  return used.filter(g => S.clean[g] <= 3).map(g => '<i class="gl' + (S.clean[g] <= 1 ? ' low' : '') + '">' + glassArt(g) + '<b>' + S.clean[g] + '</b></i>').join('') + (S.player.dirty.length && S.washer.t > 0 ? '<i class="gl held">' + ICON.empties() + '<b>' + S.player.dirty.length + '</b></i>' : '');
}
/* the signs over the room, and the arrow to what is off it */
function drawThings(g, pov) {
  if (thingsCtx !== hub.ctx.map) { thingsCtx = hub.ctx.map; things = TOUCH.thingsOf(hub.ctx, hub.S.built, CONFIG, hub.S.layout); hover = null; }
  /* at a station the room stays as it was, light and signs and all, until the frame that draws the pour (render.js `povShown`): the one you are at is the lit one */
  const S = hub.S, at = S.player.at; now = at && !pov ? TOUCH.needs({ ...S, player: { ...S.player, at: null } }, hub.ctx, { act: 'use', k: 'st', id: at }) : TOUCH.needs(S, hub.ctx, g);
  const clear = !pov && !hub.homeOn && !document.body.classList.contains('movie') && !deco.open && !cardWas; let off = null;
  for (const t of things) {
    const w = now[t.id], glasses = t.id === 'wash' && inService() ? lowGlasses() : '', over = hover === t.id;
    let s = signs.get(t.id); const show = clear && t.seat == null && t.id !== 'till' && live(t) && (w || glasses || over);
    const q = show || (clear && w && w.k === 2) ? touch.shape(t) : null;
    if (!q) { if (s) s.el.style.display = 'none'; continue; }
    midOf(q); const x = mid.x, y = mid.y, ppm = renderer.ppm(), m = t.seat != null ? -24 : 6, out = x < m || x > innerWidth - m || y < 60 || y > innerHeight - 30;
    if (out && w && w.k === 2 && !off) off = { t, x, y };
    if (!show || out) { if (s) s.el.style.display = 'none'; continue; }
    if (!s) { const el = document.createElement('button'); el.className = 'wl'; el.dataset.id = t.id; el.addEventListener('click', (e) => { e.stopPropagation(); act(t.id); }); signBox.appendChild(el); signs.set(t.id, s = { el, key: '' }); }
    const k = w ? w.k : 0, name = k === 2 || over || (k === 1 && (!learnt(kindOf(t)) || !(w.n || glasses))), n = w ? w.n : '', kb = wide.matches && (k > 0 || over) && t.key != null;
    const key = k + '|' + name + '|' + n + '|' + (w && w.up ? 1 : 0) + '|' + glasses + '|' + kb;
    if (key !== s.key) {
      s.key = key; s.el.className = 'wl k' + (over && !k ? 1 : k) + (w && w.up ? ' up' : ''); waitEls = waitEls.filter(e => e !== s.el);
      s.el.innerHTML = '<span>' + (kb ? '<kbd>' + t.key + '</kbd>' : '') + (name ? t.name : n && !w.up && k ? artOf(t.id) : '') + glasses + (n ? '<b>' + n + '</b>' : '') + '</span>';
      s.el.setAttribute('aria-label', t.name + (n ? ', ' + n : '') + (w && k === 2 ? '. Next' : ''));
    }
    s.el.style.display = '';
    const top = y - q.half[1] * ppm - 3, hw = Math.max(24, s.el.offsetWidth / 2 + 4), bx = Math.max(hw, Math.min(innerWidth - hw, x));
    s.el.style.transform = 'translate(' + Math.round(bx) + 'px,' + Math.round(top) + 'px) translate(-50%,-100%)';
    chips.push([s.el, bx, top, -1, t.id]);
  }
  /* a sign stays off the other things that are lit: the taps' never sits on the washer behind them */
  if (clear) for (const t of things) { const w = now[t.id], q = w && w.k && touch.shape(t); if (!q) continue; midOf(q); const ppm = renderer.ppm(), h = Math.min(46, q.half[1] * 2 * ppm); chips.push([{ offsetWidth: Math.min(52, q.half[0] * 2 * ppm), offsetHeight: h, style: {} }, mid.x, mid.y + h / 2, 'thing', t.id]); }
  /* the arrow, on the edge nearest the thing, clear of the plaques on top and the tray below */
  way.classList.toggle('on', !!off);
  if (off) {
    const cx = innerWidth / 2, cy = innerHeight / 2, dx = off.x - cx, dy = off.y - cy, slim = innerHeight < 520, shut = early(), lx = innerWidth / 2 - (shut && slim ? 126 : 50), up = cy - (slim ? 80 : 178), dn = innerHeight - cy - (slim ? 74 : shut ? 196 : 110);
    const f = Math.min(lx / Math.max(1, Math.abs(dx)), (dy < 0 ? up : dn) / Math.max(1, Math.abs(dy)));
    way.style.left = Math.round(cx + dx * f) + 'px'; way.style.top = Math.round(cy + dy * f) + 'px'; way.style.setProperty('--a', Math.round(Math.atan2(dy, dx) * 180 / Math.PI) + 'deg');
    if (way.dataset.id !== off.t.id) { way.dataset.id = off.t.id; way.innerHTML = artOf(off.t.id); way.setAttribute('aria-label', 'Go to ' + off.t.name); }
  }
  /* the till's question goes by itself, or when you walk off */
  const me = $('meBtn'); if (me.classList.contains('ask')) { const t = things.find(o => o.id === 'till'), q = t && touch.shape(t); if (!q || !clear || !inService() || performance.now() - tillT > 6000) me.classList.remove('ask'); else if (!railOn()) { midOf(q); me.style.left = Math.round(Math.max(8, Math.min(innerWidth - me.offsetWidth - 8, mid.x - me.offsetWidth / 2))) + 'px'; me.style.top = Math.round(Math.max(70, mid.y - q.half[1] * renderer.ppm() - me.offsetHeight - 6)) + 'px'; } }
}
/* what the renderer lights this frame */
function glowNow() { const out = {}; if (!hub.homeOn) for (const id in now) if (now[id].k) out[id] = now[id].k; if (waitAt && performance.now() - waitT > 300) out[waitAt] = 3; if (hover && !out[hover]) out[hover] = 1; return out; }
/* THE STATION BUTTONS, back for whoever wants them: a switch in the menu, off unless it is turned on */
let railer = null; const railOn = () => !!railer && document.body.classList.contains('stations');
function putRail(M) { if (!railer) railer = M.createRail({ get ctx() { return hub.ctx; }, $, CONFIG, GROUPS, ICON, stationArt, drinkIcon, groupLines, stationOpen, act, now: () => now }); railer.label(hub.ctx.map); document.body.classList.add('stations'); $('meBtn').classList.remove('ask'); $('meBtn').style.left = $('meBtn').style.top = ''; fitHud(); }
{ const b = document.createElement('button'), word = () => { const on = document.body.classList.contains('stations'); b.setAttribute('aria-pressed', String(on)); b.querySelector('small').textContent = on ? 'On' : 'Off'; };
  b.className = 'mrow'; b.id = 'railBtn'; b.innerHTML = '<i class="mi"><svg viewBox="0 0 24 24"><rect x="3" y="13" width="5" height="7" rx="1.500"/><rect x="9.500" y="13" width="5" height="7" rx="1.500"/><rect x="16" y="13" width="5" height="7" rx="1.500"/><path d="M4 8h16"/></svg></i><span>Station buttons</span><small></small><em class="tog"><s></s></em>';
  $('soundBtn').after(b); word();
  b.addEventListener('click', () => { const on = !document.body.classList.contains('stations'); try { localStorage.setItem(RAIL_KEY, on ? '1' : '0'); } catch (_) {} if (!on) { document.body.classList.remove('stations'); word(); fitHud(); } else hub.wait(b, loadRail()).then((M) => { putRail(M); word(); }); }); }
const pats = new Map(), messEls = [];
/* the edge chips: patrons waiting off the side of the screen; a tap pans there */
/* off the screen: past either side, or (a room taller than a sideways phone) above or below it. `edgeAt` is where the
   first such guest on each side is, so a tap on the chip looks right at them */
const edgeAt = [null, null]; let edgeHot = -1;   // the side the next step is off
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
  bub.addEventListener('click', (e) => { e.stopPropagation(); hideCut(); const q = hub.S.patrons.find(x => x.id === p.id); if (q) tapGuest(q); });
  tag.addEventListener('click', (e) => { e.stopPropagation(); const q = hub.S.patrons.find(x => x.id === p.id); if (q && q.seat >= 0) showCut(p.id, tag); });
  o = { el, bub, tag, key: '' };
  pats.set(p.id, o);
  return o;
}
/* A TAP ON A GUEST. A regular who knows you and wants the usual is one tap: you go and pour it, and it is walked over. */
function tapGuest(p) { touchedAt = performance.now(); if (choicer && choicer.tap(p)) return; if (!hub.S.rules && usualUp(p) && hub.ctx.seats[p.seat] && hub.ctx.seats[p.seat].kind === 'stool') command(hub.S, 'then', 'u', p.id); else command(hub.S, 'then', 'p', p.id, p.state === 'ride' ? 'cab' : null); }
/* a regular's hearts beside their name */
/* one of the cast wears their own small picture on the bubble until they have had a drink: it says who is asking */
const propTag = (p) => { const a = p.cast && !p.drinks && LIVING.castArt(p.cast); return a ? '<i class="prop">' + a.icon + '</i>' : ''; };
const heartTag = (p) => p.who ? '<u class="hn">' + heartArt(true) + (p.hearts || 0) + '</u>' : '';
let cutFor = 0;
function showCut(id, near) {
  const r = near.getBoundingClientRect(), m = $('cutMenu');
  /* a tap on one of the cast says who they are, in a line, above the button */
  const q = hub.S.patrons.find(x => x.id === id), a = q && q.cast && LIVING.castArt(q.cast), w = $('cutWho'); w.hidden = !a; w.textContent = a ? a.about : '';
  cutFor = id; m.classList.add('on'); m.classList.toggle('who', !!a);
  m.style.left = Math.max(8, Math.min(innerWidth - (a ? m.offsetWidth + 8 : 140), r.left)) + 'px'; m.style.top = Math.min(r.bottom + 6, innerHeight - m.offsetHeight - 8) + 'px';
}
function hideCut() { $('cutMenu').classList.remove('on'); cutFor = 0; }
$('cutBtn').addEventListener('click', (e) => { e.stopPropagation(); if (cutFor) command(hub.S, 'use', 'p', cutFor, 'cutoff'); hideCut(); });

const tblEls = new Map();
const pt = { x: 0, y: 0, on: true };
/* NO TWO CHIPS OVERLAP (the owner, 2026-12-09: "The biggest issue I have with the game right now is that the buttons to
   interact with each guest are overlapping"). Every chip over the room this frame is listed with where it was placed
   (`chips`: the element, its anchor on screen, and whether it must not move). Any two whose drawn chips touch are pushed
   apart, along whichever way is shorter, a few times over. The push is the CSS `translate` property, which sits beside
   the `transform` that places the chip, so nothing here animates a placed element. */
const chips = [];   // [element, x, y, how firmly it stands: true never moves, false gives way to those, -1 (a sign over a thing) gives way to all, 'thing' is a lit thing itself, which only other things' signs keep off]
function spread() {
  const B = chips.map(([el, x, y, pin, of]) => { const w = el.offsetWidth - 6, h = el.offsetHeight - 6; return { el, x, y: y - h / 2 - 3, w, h, pin, of, dx: 0, dy: 0 }; });
  for (let pass = 0; pass < 6; pass++) {
    let moved = false;
    for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) {
      const a = B[i], b = B[j]; if (a.pin === 'thing' ? b.pin !== -1 || a.of === b.of : b.pin === 'thing' && (a.pin !== -1 || a.of === b.of)) continue; const ex = a.x + a.dx - b.x - b.dx, ey = a.y + a.dy - b.y - b.dy;
      const ox = (a.w + b.w) / 2 - Math.abs(ex), oy = (a.h + b.h) / 2 - Math.abs(ey);
      if (ox <= 0 || oy <= 0) continue;
      moved = true;
      const pa = a.pin === 'thing' ? 1 : +a.pin, pb = b.pin === 'thing' ? 1 : +b.pin, fa = pa > 0 && pb > 0 ? 0 : pa === pb ? 0.5 : pa < pb ? 1 : 0, fb = pa > 0 && pb > 0 ? 0 : 1 - fa;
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
  const m = hub.ctx.map, c = m.counter, st = m.stations, mid = (c.y0 + c.y1) / 2;
  switch (id) {
    case 'stools': { const ss = hub.ctx.seats.filter(x => x.kind === 'stool'), s0 = ss[ss.length >> 1]; return s0 ? [s0.x, s0.y, 1.3] : m.stools.length ? [m.stoolX, m.stools[m.stools.length >> 1], 1.3] : null; }
    case 'bartop': return [(c.x0 + c.x1) / 2, mid + 1.6, 1.5];
    case 'taps': return [c.x0 + 0.2, st.tap0.y, 2.0];
    case 'shelf': return [0.3, mid - 1.5, 2.6];
    case 'lamps': return [2.5, m.barExt ? 6.4 : 8.0, 3.2];
    case 'tables': { const t = hub.ctx.seats.find(x => x.table); return t ? [(t.mid || [t.x, t.y])[0], (t.mid || [t.x, t.y])[1], 1.4] : null; }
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
function floatAt(x, y, h, text, cls, id) {
  renderer.project(x, y, h, pt);
  const el = document.createElement('div'); el.className = 'float ' + (cls || ''); el.textContent = text;
  el.style.left = Math.round(Math.max(40, Math.min(innerWidth - 40, pt.x))) + 'px'; el.style.top = Math.round(pt.y) + 'px';
  over.appendChild(el); setTimeout(() => el.remove(), 2500);
  if (cls === 'say') speak(el, x, y, h, id);
}
/* A LINE SOMEBODY SAYS STAYS OVER THEM FOR AS LONG AS IT IS UP, as they walk and as the view moves (the owner: "It should always remain over the person who said it"). It can be read, all of it: it is
   on the screen, drawn over every chip and name, and clear of the other lines, their own chip, their face and what is fixed to the screen. It takes no tap. `stepSays` places it each frame,
   after the room is drawn, so it is never a frame behind. It moves with their face to the dot. Only its place beside them eases, when the old one is no good any more. (WHY.md) */
const SAY_FIXED = '#top,#chips,#goalText,#askQ,#tray,#crew,#rail,#meBtn,.edgechip,.wayto,#won.on,#banner.on,#chPick.on,.chAns', SAY_GAP = 9, SAY_EDGE = 6, SAY_HEAD = 1.55, SAY_LOOK = 250, SAY_STAY = 40, TAIL = 8, SAY_MOST = 2, SAY_WAIT = 3000;
const says = [], sayCam = {}, sayWas = {}, sayP = {}; let sayRects = [], sayAt = 0, sayT = 0, sayNext = null;
const sayFit = (v, size, most) => Math.max(SAY_EDGE, Math.min(most - SAY_EDGE - size, v));
function speak(el, x, y, h, id) {
  /* one in two rows is as wide as its words are, not as wide as it might be */
  if (el.offsetHeight > 36) { const r = document.createRange(); r.selectNodeContents(el); el.style.width = Math.ceil(r.getBoundingClientRect().width) + 21 + 'px'; }
  const L = { el, id, x, y, h, w: el.offsetWidth, tall: el.offsetHeight, f: {}, was: {}, own: [], at: 0, born: performance.now(), o: null }; el.style.left = el.style.top = '0'; if (id) L.tail = el.appendChild(document.createElement('i'));
  sayFace(L); if (sayOff(L)) return el.remove();
  /* TWO GUESTS TALK AT ONCE AND NO MORE, so each stays close to who said it. One more waits for a place, for as long as it is fresh. Only one waits: it is never a queue. A line with nobody to it is the answer to a tap, and does not wait */
  if (id && sayFull()) { el.remove(); sayNext = sayNext || { x, y, h, id, text: el.textContent, at: L.born }; return; }
  says.push(L); sayAt = 0; stepSays(); const A = id && says.find(o => o !== L && o.id && !o.gone); if (A) { sayPair(A, L); stepSays(); }
}
/* what somebody asks of you stands over them till you pick (choice.js), and is one of the two */
const sayFull = () => says.filter(L => L.id && L.el.isConnected).length + (choicer ? hub.S.patrons.filter(choicer.asks).length : 0) >= SAY_MOST;
/* where their face is on the screen now. A line with nobody to it goes by the place it was said over */
function sayFace(L) {
  const p = L.id && hub.S.patrons.find(q => q.id === L.id); L.lost = !!L.id && !p; if (L.lost) return;
  if (p) renderer.where('p' + L.id, p.x, p.y, sayP); else { sayP.x = L.x; sayP.y = L.y; }
  const x = sayP.x, y = sayP.y; renderer.project(x, y, L.h, sayP); const up = sayP.y; renderer.project(x, y, p ? SAY_HEAD : L.h, L.f); L.up = up - L.f.y - L.tall;
}
const sayOff = (L) => L.lost || renderer.povShown() || L.f.x < 0 || L.f.y < 0 || L.f.x > innerWidth || L.f.y > innerHeight;
/* what is on the screen is measured four times a second, never each frame. In between, a chip in the room goes along with the view, and a guest's own chip with them */
function sayLook() {
  sayRects = [];
  for (const e of document.querySelectorAll(SAY_FIXED + ',#over .bub,#over .tag')) { if (getComputedStyle(e).visibility === 'hidden') continue; const r = e.getBoundingClientRect(); if (r.width) sayRects.push({ e, l: r.left, r: r.right, t: r.top, b: r.bottom, room: e.matches('.bub,.tag'), keep: e.classList.contains('wish'), i: e.classList.contains('bub') ? 5 : 0 }); }
  Object.assign(sayWas, sayCam); for (const L of says) { Object.assign(L.was, L.f); const p = L.id && hub.S.patrons.find(q => q.id === L.id), st = p && hub.ctx.seats[p.seat]; L.own = [pats.get(L.id), st && tblEls.get(st.table)].filter(Boolean).map(o => o.el); }
}
/* what this line has to mind: `hard` it may not lie on, and its tail stops at all but the ways and the face. Of two lines the older has the say, and nothing goes between a line and its guest */
function sayBoxes(L) {
  const B = sayRects.map(q => { const own = L.own.some(e => e.contains(q.e)), x = own ? L.f.x - L.was.x : q.room ? sayCam.x - sayWas.x : 0, y = own ? L.f.y - L.was.y : q.room ? sayCam.y - sayWas.y : 0; return { l: q.l + x, r: q.r + x, t: q.t + y, b: q.b + y, i: q.i, hard: own || !q.room || q.keep, by: own ? 0 : q.room ? 2 : 4 }; });
  for (const o of says) { if (o === L) break; if (o.box) B.push({ ...o.box, i: 0, hard: true, by: 20 }); if (o.way) B.push({ ...o.way, i: 0, hard: true, by: -1 }); }
  if (L.id) B.push({ l: L.f.x - 9, r: L.f.x + 9, t: L.f.y - 9, b: L.f.y + 9, i: 0, hard: true, by: -1 });
  /* the faces of the others near them: better not lain on, and a tail does not go across one */
  if (L.id) for (const q of hub.S.patrons) if (q.id !== L.id && q.state !== 'out') { renderer.where('p' + q.id, q.x, q.y, sayP); renderer.project(sayP.x, sayP.y, SAY_HEAD, sayP); if (Math.hypot(sayP.x - L.f.x, sayP.y - L.f.y) < 150) B.push({ l: sayP.x - 9, r: sayP.x + 9, t: sayP.y - 9, b: sayP.y + 9, i: 0, by: -1, face: true }); }
  return B;
}
/* THE TAIL points at the face of whoever said it, from the nearest part of the bubble at x, y. It is `n` long, from inside the bubble, and `out` of that is seen. It stops short of
   anything that is tapped and of any other words, their own chip too: that one is over their head already. None for somebody the bubble lies right over */
function tail(L, x, y, B) {
  const w = L.w, h = L.tall, m = Math.min(13, h / 2), a = Math.max(x + m, Math.min(x + w - m, L.f.x)), b = Math.max(y + m, Math.min(y + h - m, L.f.y)), far = Math.hypot(L.f.x - a, L.f.y - b) || 1, u = (L.f.x - a) / far, v = (L.f.y - b) / far;
  /* where that way goes into a box and comes out of it, along its length */
  const on = (at, d, lo, hi) => d ? (d > 0 ? [(lo - at) / d, (hi - at) / d] : [(hi - at) / d, (lo - at) / d]) : lo < at && at < hi ? [-1e9, 1e9] : [1e9, -1e9];
  const cross = (l, r, t, z) => { const p = on(a, u, l, r), q = on(b, v, t, z); return [Math.max(p[0], q[0]), Math.min(p[1], q[1])]; };
  const from = Math.min(far, cross(x, x + w, y, y + h)[1]); let n = Math.min(far, Math.max(from, cross(2, innerWidth - 2, 2, innerHeight - 2)[1])), by = 1, over = 0;
  for (const q of B) if (q.face) { const [p, z] = cross(q.l, q.r, q.t, q.b); if (z > from && p < n && z > p) over = 60; } else if (q.by >= 0) { const [p, z] = cross(q.l + q.i, q.r - q.i, q.t + q.i, q.b - q.i), at = Math.max(p, from + TAIL); if (z > at && at < n) { n = at; by = q.by; } }
  return { a, b, n, out: n - from, cost: n - from + (far - n) * by + over + (y > L.f.y && n - from > 24 ? 60 : 0) + Math.max(0, n - from - 40) * 2, turn: Math.atan2(-u, v) };
}
/* how good a place is, `ox`, `oy` from their face: near to right over them, on nothing, with a short tail that gets there. A tail that ends at another line would say the wrong thing.
   The place it has may touch a thing by a few dots (`clear`), so a chip that sways does not shift it */
function sayCost(L, ox, oy, B, best, clear) {
  const w = L.w, h = L.tall, x = sayFit(L.f.x + ox, w, innerWidth), y = sayFit(L.f.y + oy, h, innerHeight), y0 = sayFit(L.f.y + L.up, h, innerHeight), far = Math.abs(x - sayFit(L.f.x - w / 2, w, innerWidth)) + Math.abs(y - y0) * (y > y0 ? 2 : 1); if (far >= best) return 1e9;
  let on = 0; for (const q of B) { const m = q.hard ? clear : -q.i; if (x < q.r + m && x + w > q.l - m && y < q.b + m && y + h > q.t - m) { if (q.hard) return 1e9; on++; } }
  return far + on * 12 + (L.id ? tail(L, x, y, B).cost : 0);
}
/* the nearest clear place is always flush with the edge of something, so those are the only ones to try */
function sayPlace(L, B) {
  const H = B.filter(q => q.hard); let best = 1e9, o = { x: -L.w / 2, y: L.up };
  for (const x of [-L.w / 2, ...H.flatMap(q => [q.l - L.w - SAY_GAP - L.f.x, q.r + SAY_GAP - L.f.x])]) for (const y of [L.up, ...H.flatMap(q => [q.t - L.tall - SAY_GAP - L.f.y, q.b + SAY_GAP - L.f.y])]) { const c = sayCost(L, x, y, B, best, 0); if (c < best) { best = c; o = { x, y }; } }
  return { ...o, cost: best };
}
/* THE SECOND LINE TO COME UP: if the first one would do better a little to a side, so that both tails are short, it goes there. At once if it only just came up, and else it eases */
function sayPair(A, L) {
  const B = sayBoxes(A), now = performance.now(); let best = 1e18, to = null, on = null;
  for (const o of [A.o, ...[13 - A.w, -0.75 * A.w, -0.25 * A.w, -13].map(x => ({ x, y: A.up }))]) {
    const c = sayCost(A, o.x, o.y, B, 1e9, o === A.o ? -3 : 0); if (c >= 1e9) continue; sayLie(A, sayFit(A.f.x + o.x, A.w, innerWidth), sayFit(A.f.y + o.y, A.tall, innerHeight), B);
    const p = sayPlace(L, sayBoxes(L)), sum = c * c + p.cost * p.cost + (o === A.o ? 0 : 900); if (sum < best) { best = sum; to = o; on = p; }
  }
  if (to) { A.o = to; if (now - A.born < 130) A.d = to; L.o = L.d = on; }
}
/* what a line takes up at x, y: its words, and the way to its guest */
function sayLie(L, x, y, B) { const t = tail(L, x, y, B); L.box = { l: x, r: x + L.w, t: y, b: y + L.tall }; L.way = { l: Math.min(t.a, L.f.x) - 9, r: Math.max(t.a, L.f.x) + 9, t: Math.min(t.b, L.f.y) - 9, b: Math.max(t.b, L.f.y) + 9 }; return t; }
function stepSays() {
  const now = performance.now(), dt = Math.min(0.1, (now - sayT) / 1000), dot = devicePixelRatio || 1; sayT = now; for (let i = says.length; i--;) if (!says[i].el.isConnected) says.splice(i, 1);
  if (sayNext && now - sayNext.at > SAY_WAIT) sayNext = null; if (sayNext && !sayFull()) { const n = sayNext; sayNext = null; floatAt(n.x, n.y, n.h, n.text, 'say', n.id); }
  if (!says.length) return;
  renderer.project(0, 0, 0, sayCam); for (const L of says) sayFace(L); if (now - sayAt > SAY_LOOK) { sayAt = now; sayLook(); }
  for (const L of says) {
    /* WHOEVER SAID IT HAS GONE OFF THE SCREEN, or out of the pub: the line goes too, a little early. There is nobody left for it to be over */
    const age = now - L.born; if (!L.gone && age > 130 && age < 2000 && sayOff(L)) { L.gone = true; L.el.style.animation = 'hush .22s linear forwards'; setTimeout(() => L.el.remove(), 240); }
    const B = sayBoxes(L), cur = L.o ? sayCost(L, L.o.x, L.o.y, B, 1e9, -3) : 1e9;
    if (!L.o || !L.gone && now - L.at > (cur < 1e9 ? SAY_LOOK : 90)) { L.at = L.o ? now : now - says.indexOf(L) * 80; /* not all in one frame */ const o = sayPlace(L, B); if (!L.o) L.o = L.d = o; else if (cur >= 1e9 || o.cost < cur - SAY_STAY - Math.hypot(o.x - L.o.x, o.y - L.o.y)) L.o = o; }
    const k = 1 - Math.exp(-dt * 14); L.d = { x: L.d.x + (L.o.x - L.d.x) * k, y: L.d.y + (L.o.y - L.d.y) * k };
    const x = Math.round(sayFit(L.f.x + L.d.x, L.w, innerWidth) * dot) / dot, y = Math.round(sayFit(L.f.y + L.d.y, L.tall, innerHeight) * dot) / dot, t = sayLie(L, x, y, B);
    const to = 'translate(' + x + 'px,' + y + 'px)'; if (L.to !== to) L.el.style.transform = L.to = to; if (!L.tail) continue;
    const n = t.out > 0 ? t.n : 0, s = dt * 600; L.n = L.n == null ? n : Math.max(L.n - s, Math.min(L.n + s, n));
    const tt = 'translate(' + (t.a - x - 10).toFixed(1) + 'px,' + (t.b - y).toFixed(1) + 'px) rotate(' + t.turn.toFixed(3) + 'rad) scale(1,' + (L.n / 100).toFixed(3) + ')'; if (L.tt !== tt) L.tail.style.transform = L.tt = tt;
  }
}

const WX_SAY = { rain: 'Rain tonight', snow: 'Snow tonight' };
/* on a wet night some of the goodnights are about it */
const BYE_WX = { rain: ['Stay dry, boss.', 'Good night to be inside.', 'Still coming down out there.'], snow: ['Mind the ice, boss.', 'Warmest room in town.', 'Wish me luck out there.'] };
const BYE = ['Night, boss.', 'See you tomorrow.', 'Good pour tonight.', 'Same time tomorrow?', 'Best seat in town.', 'Thanks for the drink.', 'Tell Earl I said hi.'], BYE_MAX = 4, byeState = new Map();
let byeNo = 0, byeN = 0;
const fxLater = [];
/* THE CHANGE OF VIEW (render.js `VIEW_S`): the room goes dark as the camera drops, and the glass comes up out of it. It lies over the room and its bubbles and under
   the buttons. The fade is the browser's own, so it goes on being smooth if a frame is late */
const dip = document.createElement('div'); dip.id = 'dip'; dip.setAttribute('aria-hidden', 'true'); over.after(dip);
/* at a station whose close-up is not ready yet: the thing itself is lit under your hand, and past a third of a second its light breathes. Its sign says so too, and
   with the station buttons on its button is down and breathes as in main.js `wait` */
let waitAt = null, waitT = 0, waitEls = [];
function stepWait() {
  const g = renderer.waiting() ? groupOf(CONFIG, hub.S.player.at) : null;
  if (g !== waitAt) { for (const e of waitEls) { e.classList.remove('press', 'wait'); e.removeAttribute('aria-busy'); } waitEls = []; waitAt = g; waitT = performance.now(); }
  if (!g) return;
  const late = performance.now() - waitT > 300; if (!late) taps[g] = performance.now() / 1000;   // held bright, as when it was tapped
  for (const e of [signs.has(g) ? signs.get(g).el : null, railOn() ? railer.button(g) : null]) { if (!e) continue; if (!waitEls.includes(e)) { waitEls.push(e); e.classList.add('press'); e.setAttribute('aria-busy', 'true'); } if (late) e.classList.add('wait'); }
}
/* are you beside them, so the glass came out of your hand and not a hire's */
const near = (q) => { const P = hub.S.player; return Math.hypot(P.x - q.x, P.y - q.y) < 2.6; };
let drinkByName = {}; const nameDrinks = () => { drinkByName = {}; for (const id in CONFIG.drinks) drinkByName[CONFIG.drinks[id].name] = id; }; nameDrinks();
const gl = { x: 0, y: 0 };   // where a guest is drawn this frame (render.js glides between ticks)
function drawOverlays() {
  const pov = renderer.povShown();   // the buttons change with the picture, in the same frame
  document.body.classList.toggle('pov', pov); dip.classList.toggle('on', renderer.dip());
  const service = hub.S.phase === 'service' || hub.S.phase === 'last' || hub.S.phase === 'closing';
  const g0 = goalOf(hub.S, hub.ctx), g = g0.act === 'choice' ? { ...g0, k: 'p' } : g0;   // who has left it to you is a guest to go to
  const here = new Set(), edges = [0, 0], tbls = new Map();
  chips.length = 0;
  drawThings(g, pov); if (railer && railOn()) railer.draw(g, pov, hub.S.phase); stepWait();
  edgeAt[0] = edgeAt[1] = null; edgeHot = -1;
  for (const p of hub.S.patrons) {
    here.add(p.id);
    const o = patEl(p), stage = stageOf(CONFIG, p.buzz);
    /* A GOODNIGHT on the way out, from a few happy guests a night. Drawing only: the sim never hears it. */
    if (byeNo !== hub.S.no) { byeNo = hub.S.no; byeN = 0; byeState.clear(); }
    { const was = byeState.get(p.id);
      if (was !== p.state) { byeState.set(p.id, p.state);
        if (p.state === 'out' && was && was !== 'in' && p.lastDrink && !pov && byeN < BYE_MAX && (p.id + hub.S.no) % 3 === 0 && stage !== 'done' && stage !== 'sloppy' && !hub.S.fx.some(f => f.id === p.id && f.k === 'say' && hub.S.tick - f.tick < 40)) { byeN++; const wxl = BYE_WX[weatherOf(CONFIG, hub.S.no, hub.S.seed)], line = wxl && byeN % 2 ? wxl[(p.id + hub.S.no) % wxl.length] : BYE[(p.id * 5 + hub.S.no) % BYE.length]; floatAt(p.x + 0.3, p.y, 2.6, line, 'say', p.id); } } }
    const seat = p.seat >= 0 ? hub.ctx.seats[p.seat] : null;
    /* AT A TABLE the order and the drinks owed are the table's: one chip for all of it (below), none a guest */
    /* counter service: at the bar or the food window a guest wears a chip of their own, and a round is one chip with all of it on */
    const up = p.place >= 0 && p.state === 'want', afoot = p.state === 'up' || p.state === 'carry' || p.state === 'back';
    const tbl = seat && seat.table && p.state === 'want' && !up && !(choicer && choicer.keyOf(p)) ? seat.table : 0, his = p.state === 'want' ? crew.colourOf(p) : '', ordered = p.round && p.taken ? owes(hub.ctx, p) : null;
    if (tbl) { let T = tbls.get(tbl); if (!T) tbls.set(tbl, T = { ps: [], seat }); T.ps.push(p); }
    const mood = p.state === 'want' ? moodOf(Math.max(0, p.pat / p.patMax)) : -1;
    const key = p.state + '|' + (p.want || '') + '|' + !!p.taken + '|' + stage + '|' + pov + '|' + tbl + '|' + mood + '|' + (ordered ? ordered.join() : '') + '|' + (p.fired || '') + '|' + his + (choicer && p.ch ? choicer.keyOf(p) : '');
    if (key !== o.key) {
      o.key = key;
      o.el.classList.toggle('theirs', !!his); o.el.style.setProperty('--crew', his || 'transparent'); o.el.classList.toggle('cast', !!p.cast);
      o.bub.className = 'bub glass';
      o.bub.style.display = ''; o.bub.removeAttribute('aria-label');
      if (tbl) o.bub.style.display = 'none';
      else if (p.state === 'want' && !p.taken) { o.bub.classList.add('wave', 'solo'); o.bub.setAttribute('aria-label', 'Ready to order' + (mood ? ', ' + MOOD_SAY[mood] : '')); o.bub.innerHTML = ICON.hand() + moodFace(mood) + propTag(p); }
      else if (p.state === 'want' && ordered) {
        const by = {}; for (const d of ordered) by[d] = (by[d] || 0) + 1; o.bub.classList.add('multi');
        o.bub.setAttribute('aria-label', 'A round: ' + Object.keys(by).map(d => by[d] + ' ' + CONFIG.drinks[d].name).join(', ') + (mood ? ', ' + MOOD_SAY[mood] : ''));
        o.bub.innerHTML = Object.keys(by).map(d => '<span class="dk">' + drinkIcon(d) + (by[d] > 1 ? '<b>' + by[d] + '</b>' : '') + '</span>').join('') + moodFace(mood) + propTag(p);
      }
      else if (p.state === 'want') { o.bub.classList.toggle('cook', !!p.fired); o.bub.setAttribute('aria-label', (p.fired ? 'Waiting on the kitchen: ' : 'Wants ') + CONFIG.drinks[p.want].name + (mood ? ', ' + MOOD_SAY[mood] : '')); const us = usualUp(p); o.bub.classList.toggle('usual', us); if (us) o.bub.setAttribute('aria-label', p.name + ' wants the usual: ' + CONFIG.drinks[p.want].name + '. One tap' + (mood ? ', ' + MOOD_SAY[mood] : '')); o.bub.innerHTML = drinkIcon(p.want) + '<span>' + CONFIG.drinks[p.want].name + '</span>' + moodFace(mood) + propTag(p) + (us ? '<em class="ub">' + heartArt(true) + 'Usual</em>' : ''); }
      if (p.state === 'want') { o.bub.style.setProperty('--p', '1'); o.bub.style.setProperty('--ring', MOOD_COL[mood]); }
      else if (p.state === 'trouble') { renderer.look(p.x, p.y); o.bub.classList.add('trouble'); o.bub.innerHTML = '<b class="bang">!</b><span>Trouble</span>'; }
      else if (p.state === 'ride' || p.state === 'cab') { o.bub.classList.add('ride'); o.bub.innerHTML = ICON.cab() + '<span>' + (p.state === 'cab' ? 'Cab coming' : 'Needs a ride') + '</span>'; }
      else o.bub.style.display = 'none';
      if (choicer && !tbl) choicer.paint(p, o, mood);
      o.tag.style.setProperty('--c', STAGE_COL[stage] || '#8a7d70');
      o.tag.innerHTML = '<b>' + p.name + '</b>' + heartTag(p) + (STAGE_WORD[stage] ? '<em>' + STAGE_WORD[stage] + '</em>' : '');
      /* a guest with a bubble up needs no name beside it, until the drink shows: then the tag is back, and opens Cut off */
      o.el.classList.toggle('asks', o.bub.style.display !== 'none');   // somebody asking is never under a neighbour's name
      o.el.classList.toggle('quiet', o.bub.style.display !== 'none' && !STAGE_WORD[stage] && p.state !== 'ride' && p.state !== 'cab' && p.state !== 'trouble');
      o.el.style.display = pov || p.state === 'in' || p.state === 'out' || (afoot || p.state === 'wait') && !p.cast ? 'none' : '';
      /* trouble and a ride home draw over every other bubble, so a tap on them never lands on a neighbour */
      o.el.classList.toggle('urgent', p.state === 'trouble' || p.state === 'ride');
    }
    if (pov) continue;
    if (p.state === 'trouble') o.bub.style.setProperty('--p', Math.max(0, p.t / CONFIG.trouble.fuseS).toFixed(3));
    if (p.state === 'cab') o.bub.style.setProperty('--p', Math.max(0, p.t / CONFIG.ride.cabS).toFixed(3));
    o.bub.classList.toggle('hot', g.k === 'p' && g.id === p.id);
    /* tapped to do next: a ring says the tap was heard */
    { const Pq = hub.S.player, qd = (Pq.task && (Pq.task.k === 'p' || Pq.task.k === 'u') && Pq.task.id === p.id) || (!!Pq.after && !!Pq.at && Pq.after.id === p.id) || (Pq.queue || []).some(t => (t.k === 'p' || t.k === 'u') && t.id === p.id); if (o.qd !== qd) { o.qd = qd; o.bub.classList.toggle('queued', qd); } }
    /* off the screen (a room wider than the phone): counted on an edge chip instead */
    renderer.where('p' + p.id, p.x, p.y, gl); renderer.project(gl.x, gl.y, 2.0, pt);
    const needs = !tbl && (p.state === 'want' || p.state === 'ride' || p.state === 'cab' || p.state === 'trouble');
    if (offScreen(pt)) { o.el.style.visibility = 'hidden'; if (needs) { const hot = g.k === 'p' && g.id === p.id, i = edgeOf(pt, p.x, p.y); edges[i]++; if (hot) { edgeHot = i; edgeAt[i] = [p.x, p.y]; } } continue; }
    o.el.style.visibility = '';
    const shown = o.bub.style.display !== 'none';
    if (up || (seat && seat.kind === 'stool' && !(p.spot >= 0) && !afoot)) {
      /* AT THE BAR the chip sits over the guest's own head and is just the picture (the owner, 2026-12-09: "the buttons to
         interact with each guest are overlapping. We need to solve this"). Beside the stool, with the drink's name spelled out,
         a row of stools seen from the corner stacked every chip on its neighbour. Words stay for a ride home and for trouble. */
      const words = o.wish || p.state === 'ride' || p.state === 'cab' || p.state === 'trouble';
      o.el.classList.add('up'); o.el.classList.toggle('mini', shown && !words); place(o.el, p.x, p.y, 2.15);
    } else {
      /* at a table: just the icon, and the name only when they need watching */
      const watch = o.wish || stage === 'sloppy' || stage === 'done' || p.state === 'ride' || p.state === 'cab';
      o.el.classList.add('up'); o.el.classList.toggle('mini', !watch); place(o.el, p.x, p.y, 2.4);
    }
    if (o.wish) choicer.hold(o, pt);
    if (shown) chips.push([o.el, pt.x, pt.y, o.wish || p.state === 'trouble' || p.state === 'ride']); else { if (o.el.style.translate) o.el.style.translate = ''; const w = o.el.offsetWidth; if (w) chips.push([{ offsetWidth: w + 6, offsetHeight: o.el.offsetHeight + 8, style: {} }, pt.x, pt.y, 'thing', 'tag']); }   /* a name: signs keep off it */
  }
  for (let i = 0; i < 2; i++) { const e = edgeEls[i]; e.classList.toggle('hot', edgeHot === i && !way.classList.contains('on')); e.style.display = edges[i] ? '' : 'none'; if (edges[i]) e.innerHTML = (i ? '' : '&#8592; ') + edges[i] + ' waiting' + (i ? ' &#8594;' : ''); }
  for (const [id, o] of pats) if (!here.has(id)) { o.el.remove(); pats.delete(id); }
  /* THE TABLE'S CHIP (the owner, 2026-12-08: "let the tables order all together", and "so many buttons crowding the
     screen"). One a table: a hand while anyone there is ready to order, and each drink owed with its count.
     A tap walks you over, and the sim serves the whole table on that visit. */
  for (const [t, T] of tbls) {
    let o = tblEls.get(t);
    if (!o) {
      const el = document.createElement('button'); el.className = 'bub tbl glass';
      el.addEventListener('click', (e) => { e.stopPropagation(); hideCut(); if (o.go) command(hub.S, 'then', 'p', o.go); });
      over.appendChild(el); tblEls.set(t, o = { el, key: '', go: 0 });
    }
    const wave = T.ps.filter(p => !p.taken), owed = T.ps.filter(p => p.taken);
    const by = {}; for (const p of owed) by[p.want] = (by[p.want] || 0) + 1;
    /* the face is the least patient of them, and the tap goes to that guest: whoever has waited longest */
    let f = 1, go = T.ps[0];
    for (const p of T.ps) { const x = Math.max(0, p.pat / p.patMax); if (x < f) { f = x; go = p; } }
    o.go = go.id;
    const mood = moodOf(f);
    const who = T.ps.find(p => p.cast && !p.drinks), key = wave.length + '|' + Object.keys(by).map(d => d + by[d]).join(',') + '|' + mood + '|' + (who ? who.cast : '');
    if (key !== o.key) {
      o.key = key;
      o.el.classList.toggle('wave', wave.length > 0);
      o.el.innerHTML = (wave.length ? ICON.hand() : '') + Object.keys(by).map(d => '<span class="dk">' + drinkIcon(d) + (by[d] > 1 ? '<b>' + by[d] + '</b>' : '') + '</span>').join('') + moodFace(mood) + (who ? propTag(who) : '');
      o.el.setAttribute('aria-label', [wave.length ? 'Ready to order' : '', ...Object.keys(by).map(d => by[d] + ' ' + CONFIG.drinks[d].name), MOOD_SAY[mood]].filter(Boolean).join(', '));
      o.el.style.setProperty('--p', '1'); o.el.style.setProperty('--ring', MOOD_COL[mood]);
    }
    o.el.classList.toggle('theirs', T.ps.every(p => crew.colourOf(p))); o.el.style.setProperty('--crew', crew.colourOf(T.ps[0]) || 'transparent');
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
  const mess = (hub.S.mess || []).map((m, i) => hub.S.rules ? hub.ctx.seats[i] && dirty(hub.S, hub.ctx, i) : m);
  for (let i = 0; i < Math.max(mess.length, messEls.length); i++) {
    /* a table is cleared in one visit, so it shows one chip: on its first messy seat, over the middle of the table */
    const tb = hub.ctx.seats[i] && hub.ctx.seats[i].table;
    let first = true; if (tb && mess[i]) for (let j = 0; j < i; j++) if (mess[j] && hub.ctx.seats[j] && hub.ctx.seats[j].table === tb) { first = false; break; }
    const on = !pov && service && !!mess[i] && !!hub.ctx.seats[i] && first;
    if (!on) { if (messEls[i]) messEls[i].style.display = 'none'; continue; }
    if (!messEls[i]) {
      const b = document.createElement('button'); b.className = 'bub mess glass'; b.setAttribute('aria-label', 'Clear the empties');
      b.addEventListener('click', (e) => { e.stopPropagation(); hideCut(); act(TOUCH.seatThing(hub.ctx, i)); });
      over.appendChild(b); messEls[i] = b;
    }
    const b = messEls[i], st = hub.ctx.seats[i];
    b.style.display = '';
    b.classList.toggle('hot', g.k === 'm' && g.id === i);
    b.classList.toggle('theirs', messCovered(hub.S, hub.ctx, i));
    const due = hub.S.cash[cashSeat(hub.ctx, i)] || 0;
    const say = due + (learnt('seat') ? '' : 'n');
    if (b.dataset.due !== say) { b.dataset.due = say; b.classList.toggle('paid', due > 0); b.innerHTML = due ? ICON.cash() + '<span>' + money(due) + '</span>' : ICON.empties() + (learnt('seat') ? '' : '<span>Clear</span>'); b.setAttribute('aria-label', due ? 'Pick up ' + money(due) + ' and clear the empties' : 'Clear the empties'); }
    const at = st.kind !== 'stool' && st.mid ? st.mid : [st.x, st.y];
    /* off the side of the screen it is not here at all: if it is the next step the arrow says so */
    renderer.project(at[0], at[1], 0.6, pt); if (pt.x < -24 || pt.x > innerWidth + 24) { b.style.display = 'none'; continue; }
    /* a table that still has guests ordering keeps its own chip above: this one drops to the table's foot, clear of it */
    place(b, st.kind === 'stool' ? hub.ctx.map.counter.x1 - 0.2 : at[0], at[1], st.kind === 'stool' ? 1.4 : tb && tbls.has(tb) ? 0.1 : 1.2);
    chips.push([b, pt.x, pt.y, false]);
  }
  /* LEVELS, after hours (the owner, 2026-12-09: "upgrade everything in their bar"): every piece you can upgrade wears a
     brass star with its level, where the piece stands. A tap opens its card: now and next, the price, what it does. They are
     chips over the room like any other, so they never overlap (`spread`). Nothing shows while the pub is open. */
  const lvOn = shopOn() && !pov && !deco.open && !document.body.classList.contains('morning');
  for (const id in CONFIG.upgrade.pieces) {
    const at = lvOn && id === lvPick && !(CONFIG.upgrade.pieces[id].needs && !hub.S.built[CONFIG.upgrade.pieces[id].needs]) ? lvAt(id) : null;
    let b = lvEls[id];
    if (!at) { if (b) b.style.display = 'none'; continue; }
    if (!b) {
      b = lvEls[id] = document.createElement('button'); b.className = 'bub lv glass';
      b.addEventListener('click', (e) => e.stopPropagation());
      over.appendChild(b);
    }
    const lv = pieceLevel(hub.S.layout, id), tier = levelTier(CONFIG, lv), key = lv + '|' + (lvPick === id);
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
  if (!shopOn() || document.body.classList.contains('morning')) { lvPick = null; shopPick = null; }
  /* THE SPOT: an upgrade picked in the shop shows where it will be built, with its name over it */
  const sp = lvOn && shopPick && !hub.S.built[shopPick] ? liveMap(hub.S).pads[shopPick] : null;
  if (!spotEl) { spotEl = document.createElement('div'); spotEl.className = 'spotTag'; over.appendChild(spotEl); }
  if (sp) {
    const t = CONFIG.economy.upgrades[shopPick].name + ' goes here';
    if (spotEl.textContent !== t) spotEl.textContent = t;
    renderer.project(sp.x, sp.y, 1.1, pt);
    spotEl.style.display = offScreen(pt) ? 'none' : '';
    place(spotEl, sp.x, sp.y, 1.1);
  } else spotEl.style.display = 'none';
  spread(); if (bookIn) bookIn.listen(!pov && !rest && !hub.paused && !hub.homeOn);
  /* a serve or a tab that landed behind the pour view is shown as the room comes back, not lost */
  const due = !pov && fxLater.length ? fxLater.splice(0) : null;
  const nDue = due ? due.length : 0, fresh = hub.S.fx.filter(f => f.n > seen);
  for (let fi = 0; fi < nDue + fresh.length; fi++) {
    const late = fi < nDue, f = late ? due[fi] : fresh[fi - nDue];
    if (!late) seen = f.n;
    const sfx = { cash: 'cash', serve: 'clink', hand: 'clink', bell: 'ding', last: 'bell', orderup: 'ding', safe: 'ding', built: 'whoosh', placed: 'whoosh', styled: 'whoosh', hired: 'whoosh', chapter: 'whoosh', spill: 'oops', over: 'oops', rush: 'cheer', trouble: 'oops', brawl: 'punch', hit: 'punch', miss: 'punch', knocked: 'oops', cheer: 'cheer', lawsuit: 'oops', mydrink: 'clink', story: 'ding', menu: 'whoosh' }[f.k];
    if (sfx && !late) sound[sfx]();
    /* a regular's new heart, or a coaster won: a small card up top, over the room or the pour alike */
    if (f.k === 'coaster') { if (hub.S.phase !== 'closed') toast(coasterArt(CONFIG, coasterOf(f.text)), 'A new coaster', coasterName(coasterOf(f.text)), 'cst'); continue; }
    if (labp && labp.fx(f)) continue;
    if (f.k === 'idea' || f.k === 'thimble') { if (pov) { if (f.k === 'idea' && fxLater.length < 8) fxLater.push(f); } else if (labp) { const q = f.id ? hub.S.patrons.find(p => p.id === f.id) : null; renderer.project(q ? q.x : f.x, q ? q.y : f.y, 1.9, pt); if (f.k === 'thimble' && q) floatAt(q.x + 0.3, q.y, 3.0, labp.sip(f), 'say', q.id); if (!offScreen(pt)) labp.token(f, { x: pt.x, y: pt.y }); } continue; }
    if (choicer && f.k === 'say' && choicer.mute(f)) continue;
    if (f.k === 'choice') { if (pov) fxLater.push(f); else if (choicer) choicer.answer(f); continue; }
    /* a session that ran by itself as you opened: one line, and one for two drinks when it is the same line. On your own there is no crew to thank */
    if (f.k === 'worked') { const t = f.last || hub.S.staff.length ? f.text : 'You worked on it a bit before opening.'; if (!toasts.some(o => o[2] === t)) toast(glassArt('tall'), 'Your new drink', t, 'he'); continue; }
    if (f.k === 'gigoff') { toast(ICON.cash(), 'Money back', f.text, 'he'); continue; }
    if (f.k === 'heart' && f.up) toast(heartArt(true), CONFIG.regulars.list[f.who].name + ' · ' + f.up + (f.up === 1 ? ' heart' : ' hearts'), gives(f.who, f.up), 'he');
    if (pov && f.k !== 'pour') { if ((f.k === 'serve' || f.k === 'cash' || f.k === 'hand') && fxLater.length < 8) fxLater.push(f); continue; }
    const cls = { say: 'say', cash: 'cash', pour: f.q >= 1 ? 'good' : f.q < 0.7 ? 'bad' : '', over: 'bad', spill: 'bad', safe: 'good', turned: 'bad' }[f.k] || '';
    const at = f.id ? hub.S.patrons.find(p => p.id === f.id) : null, x = at ? at.x + 0.3 : f.x, y = at ? at.y : f.y;
    if (f.k === 'last' || f.k === 'lights' || f.k === 'open' || f.k === 'rush' || f.k === 'chapter' || f.k === 'brawl' || f.k === 'knocked' || f.k === 'lawsuit' || f.k === 'moment' || f.k === 'booked' || f.k === 'menu') banner(f.text);
    else if (f.k === 'hit' || f.k === 'miss') { bigFloat(f.text, f.k === 'hit' ? 'good' : 'bad'); impact(f.k === 'hit' ? 70 : 40, f.k === 'hit' ? 5 : 3); }
    else if (f.k === 'orderup') floatAt(1.2, 13.2, 2.4, f.text, 'good');
    else if (f.k === 'pour') { bigFloat(f.text + (f.streak > 1 ? ' x' + f.streak : ''), cls, 'Tip x' + (Math.round(f.tm * 10) / 10));
      /* a perfect pour sparkles and sings, a note higher for each one in a row */
      if (f.q >= 1) { sound.perfect(f.streak); sparkle(over, innerWidth / 2, innerHeight * 0.34, 8, 70); buzz(8); } }
    else if (f.k === 'serve' || f.k === 'hand') {
      /* the glass slides from your hand to the guest. A round slides over at the bar, and is only counted once it lands on the table */
      if (at && !(f.k === 'serve' && hub.S.rules && !near(at))) { const did = drinkByName[f.text]; renderer.where('me', hub.S.player.x, hub.S.player.y, gl); renderer.project(gl.x, gl.y, 1.35, pt); const fx0 = pt.x, fy0 = pt.y; renderer.project(at.x, at.y, 1.25, pt);
        if (did && !offScreen(pt)) slide(over, drinkArt(CONFIG, did), { x: fx0, y: fy0 }, { x: pt.x, y: pt.y }); buzz(6); }
      if (f.tip && !(choicer && choicer.hushTip(f.id))) floatAt(x, y, 2.6, '+$' + f.tip.toFixed(2) + ' tip', (f.q >= 1 ? 'good' : f.q < 0.7 ? 'bad' : '') + ' tip');
    }
    else if (f.k === 'cash') {
      /* the money hops to the till: the readout jumps as the first coin lands */
      floatAt(x, y, 2.6, f.text, cls); renderer.project(x, y, 1.6, pt);
      if (offScreen(pt)) bump(); else coins(over, { x: pt.x, y: pt.y }, $('take'), Math.max(2, Math.min(6, Math.round((parseFloat(String(f.text).replace(/[^0-9.]/g, '')) || 0) / 12) + 2)), () => { bump(); sound.coin(); });
    }
    else if (f.k === 'leveled') { const at = lvAt(f.id); if (at) floatAt(at[0], at[1], at[2], f.text + ' level ' + f.lv + '!', 'good'); sound.cash(); renderer.leveled(f.id, f.lv, at, hub.S.layout); setTimeout(() => sound.cheer(), 800); }
    else if (f.k === 'hired' && f.id && deco.promoted(f)) { /* said on the Staff page's own banner */ }
    else if (f.k === 'trained') deco.trained(f);   // watched on their page
    else if (f.k === 'built' || f.k === 'placed' || f.k === 'hired') { if (f.room) banner(f.text + '!'); else floatAt(x, y, 1.6, f.text + (f.k === 'hired' ? ' hired!' : ' is in!'), 'good'); if (f.uid && hub.S.layout.items.some(o => o.uid === f.uid && o.id === 'piano')) sound.piano(); }
    else if (f.k === 'styled') banner(f.text + '!');
    /* a visit that went well: a heart floats up as they get their coat */
    else if (f.k === 'heart') { floatAt(x, y, 3.7, '', 'heart' + (f.up ? ' up' : '')); over.lastChild.innerHTML = heartArt(true); if (f.up) { renderer.project(x, y, 2.2, pt); sparkle(over, pt.x, pt.y, 10, 46); buzz([10, 50, 14]); } }
    else if (f.k === 'story') { /* said back in the visitor's bubble */ }
    else floatAt(x, y, f.k === 'say' ? 3.0 : 2.6, f.text, cls, f.id);
  }
  if (choicer) choicer.frame(!pov && !rest && !hub.paused && !hub.homeOn && inService());
  stepSays();
}
/* A SMALL CARD UP TOP for something won: a picture, a line, a smaller line. One at a time, no tap needed, none takes one. */
const toasts = [], TOAST_S = 2.3, TOAST_GAP = 0.26; let toastOn = null, toastT = 0;
function toast(pic, title, sub, cls, s) { toasts.push([pic, title, sub, cls, s]); }
/* It keeps its own time, a frame at a time, and only while the room is yours to look at: not over the pause card or its count,
   not under a card you opened, not on the home. One that was up when you left comes back whole. On the night card it is
   already written down, so what is left is let go. */
function stepToast(dt) {
  const el = $('won'), held = !!rest || hub.paused || hub.homeOn || document.hidden;
  if (hub.S.phase === 'closed' || hub.S.phase === 'after' || hub.S.phase === 'done') { toasts.length = 0; if (toastOn) { toastOn = null; el.classList.remove('on'); } return; }
  if (held) { if (toastOn) { toasts.unshift(toastOn); toastOn = null; toastT = 0; el.classList.remove('on'); } return; }
  if (toastT > 0) { toastT -= dt; if (toastT <= 0 && toastOn) { toastOn = null; toastT = TOAST_GAP; el.classList.remove('on'); } return; }
  if (!toasts.length) return;
  const [pic, title, sub, cls, s] = toastOn = toasts.shift(); toastT = s || TOAST_S;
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
let onRound = true;
const seatTable = (p) => p.seat >= 0 && !!hub.ctx.seats[p.seat].table;
let stuckKey = '', stuckAt = 0;
let lastGoal = '', selIng = null, selAt = null;
function waitingLine() {
  const n = hub.S.patrons.filter(p => p.state === 'want' || p.state === 'ride').length;
  return n ? n + ' waiting' : 'Nobody waiting';
}
let takeShown = 0, takeKey = '', takeText = null, goalNo = 0, goalSaid = true;
const calm = matchMedia('(prefers-reduced-motion: reduce)');
/* THE PLAQUES FIT, however big the sum: the clock's dial goes first, then the star's medal, then the pint, then the words are a size smaller. Looked at only when
   something there changes its length, and nothing comes back before the night turns or the screen does, so no plaque flickers as the money moves */
let fitKey = '', fitFor = '', fit = 0;
/* are its words wider than it is? To the fraction: half a dot short and the browser already ends them in dots */
const cut = (e) => { const r = document.createRange(); r.selectNodeContents(e); return r.getBoundingClientRect().width > e.getBoundingClientRect().width + 0.02; };
function fitTop() {
  const after = document.body.classList.contains('shop'), base = innerWidth + ',' + innerHeight + after + document.fonts.status, key = base + [takeText, $('clock').dataset.k, $('nightLabel').textContent].map(t => String(t).length) + $('goalOf').textContent.length;
  if (key === fitKey) return; fitKey = key; if (base !== fitFor) { fitFor = base; fit = 0; }
  const top = $('top'), t = $('take'), c = $('clock'), star = $('starPlq'), d = $('deco');
  for (;; fit++) {
    top.dataset.fit = '1 2 3 4'.slice(0, fit * 2);
    if (fit > 3 || ![t, c, $('goalOf').parentElement, $('nightLabel')].some(cut) && $('menuBtn').offsetLeft + $('menuBtn').offsetWidth <= innerWidth && !(after && innerHeight < 521 && innerWidth > innerHeight && star.offsetLeft + star.offsetWidth > d.offsetLeft - 4)) return;
  }
}
function drawHud() {
  const ck = clockOf(hub.S, CONFIG), hm = /(\d+):(\d+)/.exec(ck);
  if ($('clock').dataset.k !== ck) {
    $('clock').dataset.k = ck; $('clock').innerHTML = ck.replace(/ ?([AP]M)$/, '<i>$1</i>');
    /* the pub clock's hands follow the night */
    if (hm) { const dial = $('dial'); dial.children[0].style.setProperty('--a', ((+hm[1] % 12) * 30 + +hm[2] / 2) + 'deg'); dial.children[1].style.setProperty('--a', (+hm[2] * 6) + 'deg'); }
  }
  const hh = happyNow(hub.S, CONFIG);
  /* happy hour is on its own chalkboard under the clock; the label keeps the words for a screen reader */
  const nl = 'Night ' + hub.S.no + ' · ' + dayName(CONFIG, hub.S.no).slice(0, 3) + (hh ? '<u> · Happy hour</u>' : '');
  if ($('nightLabel').dataset.k !== nl) { $('nightLabel').dataset.k = nl; $('nightLabel').innerHTML = nl; }
  $('hhChip').style.display = hh && hub.S.phase !== 'after' && hub.S.phase !== 'closed' ? '' : 'none';
  /* the weather tonight, on its own chalkboard: said only when there is some */
  { const wx = weatherOf(CONFIG, hub.S.no, hub.S.seed), wc = $('wxChip'), on = wx !== 'clear' && hub.S.phase !== 'after' && hub.S.phase !== 'closed'; wc.style.display = on ? '' : 'none'; if (on && wc.dataset.k !== wx) { wc.dataset.k = wx; wc.textContent = WX_SAY[wx]; } }
  const evc = $('eventChip'); const evOn = !!hub.S.event && !(CONFIG.events[hub.S.event].act && !hub.S.show) && hub.S.phase !== 'after' && hub.S.phase !== 'closed';
  evc.style.display = evOn ? '' : 'none'; if (evOn) evc.textContent = CONFIG.events[hub.S.event].name;
  $('nightLabel').classList.toggle('hh', hh);
  /* the line at the door: how many people are waiting on a seat */
  const lc = $('lineChip'), waiting = hub.S.line.reduce((n, e) => n + e.n, 0);
  const lm = waiting ? moodOf(Math.min(...hub.S.line.map(e => e.t / CONFIG.door.waitS))) : 0, lk = waiting + ':' + lm;
  lc.style.display = waiting ? '' : 'none'; if (waiting && lc.dataset.n !== lk) { lc.dataset.n = lk; lc.innerHTML = moodFace(lm) + waiting + ' at the door'; lc.setAttribute('aria-label', waiting + ' at the door' + (lm ? ', ' + MOOD_SAY[lm] : '')); }
  /* before you open the plaque is the goal, and it is your cash while you are shopping */
  const after = hub.S.phase === 'after', shop = shopOn(), till = after || shop && !!(deco.open || lvPick || shopPick);
  const take = Math.round(hub.S.take);
  $('goalLabel').textContent = till ? 'Cash' : 'Goal';
  $('goalOf').textContent = till ? '' : money(hub.S.goal);
  /* the money counts up to what it is, a few dollars a frame, so a tab paid or an upgrade bought is seen landing */
  { const tv = till ? cashNow(hub.S) : take, k = hub.S.no + (till ? 'a' : 's');
    if (takeKey !== k || calm.matches) { takeKey = k; takeShown = tv; }
    else if (takeShown !== tv) { const d = tv - takeShown; takeShown += Math.sign(d) * Math.max(1, Math.ceil(Math.abs(d) * 0.16)); if (Math.sign(tv - takeShown) !== Math.sign(d)) takeShown = tv; }
    if (takeText !== takeShown) { takeText = takeShown; $('take').textContent = money(takeShown); } }
  const f = till ? 1 : Math.max(0, Math.min(1, take / hub.S.goal));
  $('goalFill').style.height = (f * 100).toFixed(1) + '%';
  $('goalFill').classList.toggle('met', !after && take >= hub.S.goal);
  /* THE GOAL IS MET: once a night, as the take crosses it. A night picked up past its goal says nothing. */
  { const met = !after && hub.S.phase !== 'closed' && take >= hub.S.goal;
    if (goalNo !== hub.S.no) { goalNo = hub.S.no; goalSaid = met || after || hub.S.phase === 'closed'; }
    else if (met && !goalSaid) { goalSaid = true; const r = $($('goalBar').offsetWidth ? 'goalBar' : 'takePill').getBoundingClientRect(); sound.goal(); sparkle(document.body, r.left + r.width / 2, r.top + 4, 10, 40); buzz([12, 60, 12]); impact(60, 3); const tp = $('takePill'); tp.classList.add('made'); setTimeout(() => tp.classList.remove('made'), 1300); } }
  const st = hub.S.scores.length ? hub.S.scores.reduce((a, b) => a + b, 0) / hub.S.scores.length : hub.bar.rep;
  $('stars').textContent = st.toFixed(1); fitTop();
  const g = goalOf(hub.S, hub.ctx);
  const gt = deco.open ? deco.hint() : vis && vis.phase === 'in' ? CONFIG.story.cast[vis.who].name + ' just walked in.' : g.text;
  if (gt !== lastGoal) { lastGoal = gt; const el = $('goalText'), m = after && /^(.*\S) ((?:It's|They're|Go) (?:in|to) \w+\.)$/.exec(gt), sp = document.createElement('span'); sp.textContent = m ? m[1] + ' ' : gt; if (m) { const w = document.createElement('small'); w.textContent = m[2]; sp.appendChild(w); } el.replaceChildren(...(gt ? [sp] : [])); el.classList.add('pop'); setTimeout(() => el.classList.remove('pop'), 200); }
  /* THE WORDS ARE FOR LEARNING. From a pub's fifth night the room's light does it, and the line comes when you have stood still a while with
     something to do, or tap the ? */
  { const quiet = hub.S.no > LEARN && (hub.S.phase === 'open' || inService()) && !railOn(), t = performance.now();
    if (!quiet || stuckKey !== g.key || hub.S.player.path.length || hub.paused || rest) { stuckKey = g.key; stuckAt = t; }
    const stuck = g.act !== 'wait' && t - Math.max(stuckAt, touchedAt) > STUCK_S * 1000;
    if (asking && t > asking) asking = 0;
    document.body.classList.toggle('quiet', quiet); document.body.classList.toggle('tell', quiet && (stuck || !!asking)); }
  /* after hours the next step is a button: it opens the shop where that step is bought */
  const goNow = after && !deco.open && g.act !== 'pick' && !document.body.classList.contains('morning');
  if (goNow !== goWas) { goWas = goNow; $('goalText').classList.toggle('go', goNow); }
  if (shop && !(shopTick++ % 20)) deco.count();
  /* THE POUR PANEL (the owner, 2026-12-07): at a station you pick what to pour. The taps show every beer on,
     the fridge and the shelf their bottles; a recipe station shows its recipes and every ingredient on hand, and
     you build the drink one ingredient at a time, then serve it. */
  const P = hub.S.player;
  const on = !!P.at && renderer.povShown(), came = on && !$('pour').classList.contains('on');
  $('pour').classList.toggle('on', on);
  if (on) {
    const dk = hub.ctx.map.stations[P.at].drink, d = CONFIG.drinks[dk], gr = groupOf(CONFIG, P.at), size = traySize(CONFIG, hub.S.built);
    const rec = recipeOf(CONFIG, d), g = glassFor(CONFIG, d), noGlass = !!g && !P.glass && !P.stage && hub.S.clean[g] <= 0;
    const well = rec ? wellOf(hub.ctx, gr) : [];
    if (selAt !== P.at || !well.includes(selIng)) { selAt = P.at; selIng = null; }
    document.body.classList.toggle('mixing', !!rec);
    $('pourName').textContent = GROUPS[gr].name + ' · ' + d.name + ' ' + money(priceOf(hub.S, CONFIG, dk));
    $('pourWait').textContent = waitingLine() + (hub.S.streak > 1 ? ' · Perfect streak ' + hub.S.streak : '');
    /* the picks: every drink this station pours tonight, and how many of each are still owed */
    const lines = groupLines(hub.ctx, gr), pk = lines.map(l => l + hub.ctx.map.stations[l].drink + owedOf(hub.ctx.map.stations[l].drink)).join() + '|' + P.at + '|' + (P.stage ? 1 : 0);
    const picks = $('picks');
    if (picks.dataset.k !== pk) {
      picks.dataset.k = pk;
      picks.innerHTML = lines.map(l => { const k = hub.ctx.map.stations[l].drink, D = CONFIG.drinks[k], n = owedOf(k);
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
        + extra.map(a => '<span class="bad">' + ingArt(CONFIG, a[0]) + CONFIG.ingredients[a[0]].name + ' isn\'t in it</span>').join('') : '';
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
    $('pourHint').innerHTML = noGlass ? 'No clean ' + CONFIG.glasses.racks[g].name + '. Run the washer.'
      : rec ? (selIng ? 'Hold to pour the ' + CONFIG.ingredients[selIng].name.toLowerCase() + '. Let go at its <i>line</i>.' : P.stage ? 'Pick the next ingredient, or serve it.' : 'Pick an ingredient. Follow the recipe.')
      : lines.length > 1 ? 'Pick a drink. Hold. Let go between the <i>green rings</i>.' : 'Hold. Let go between the <i>green rings</i>.';
    /* the tray, filling up */
    const tk2 = P.tray.map(c => c.d).join() + '|' + size, pt = $('pourTray');
    if (pt.dataset.k !== tk2) { pt.dataset.k = tk2; let h = ''; for (let i = 0; i < size; i++) h += P.tray[i] ? '<i class="tslot on">' + drinkIcon(P.tray[i].d) + '</i>' : '<i class="tslot"></i>'; pt.innerHTML = h; }
    if (came) fitHud();   // while it is dark: the glass is framed in what this panel leaves, not in what the last one did
  } else document.body.classList.remove('mixing');
  crew.draw((hub.S.phase === 'service' || hub.S.phase === 'last' || hub.S.phase === 'closing') && !hub.homeOn);
  /* THE TRAY IS FOR A ROUND (the owner, 2026-12-29): a single drink goes straight over the bar. It slides in when there is a round to fill and away after */
  const tray = $('tray'), traySz = traySize(CONFIG, hub.S.built);
  /* THE TRAY, always in view during service: a spot for every drink it holds, filled as you pour */
  const serving = hub.S.phase === 'service' || hub.S.phase === 'last' || hub.S.phase === 'closing';
  tray.classList.toggle('on', serving && !renderer.povShown());
  const roundOn = !hub.S.rules || P.tray.length > 1 || hub.S.patrons.some(p => p.state === 'want' && p.taken && p.mine && hub.S.tick - p.mine < 200 && (p.round || !(p.place >= 0) && seatTable(p)));
  onRound = roundOn; tray.classList.toggle('away', !roundOn); document.body.classList.toggle('trayaway', !roundOn);
  tray.classList.toggle('full', P.tray.length >= traySz);
  const tk = P.tray.map(c => c.d).join(',') + '|' + traySz + '|' + rackHtml();
  if (tray.dataset.k !== tk) {
    const grew = tk.length > (tray.dataset.k || '').length;
    tray.dataset.k = tk;
    const full = P.tray.length >= traySz;
    let html = '<b class="tcount">' + (full ? 'Tray full' : 'Tray ' + P.tray.length + '/' + traySz) + '</b>';
    for (let i = 0; i < traySz; i++) html += P.tray[i] ? '<i class="tslot on">' + drinkIcon(P.tray[i].d) + '</i>' : '<i class="tslot"></i>';
    $('trayItems').innerHTML = html; $('rack').innerHTML = rackHtml(); tray.dataset.n = traySz;
    $('dumpBtn').style.display = P.tray.length ? '' : 'none'; tray.classList.toggle('held', P.tray.length > 0);
    if (grew) { tray.classList.remove('pop'); void tray.offsetWidth; tray.classList.add('pop'); }
  }
  document.body.classList.toggle('after', after); document.body.classList.toggle('early', shop && !after);
  /* the board is there as you come in. It slides up once June has gone, and off as the sign goes round. Whatever was open goes with it */
  if (shop !== shopWas) { shopWas = shop; if (!shop) { if (labp) labp.close(); if (deco.open) deco.close(); } const c = !shop && inService() ? 'off' : shop && vis && vis.agent ? 'rise' : '', b = $('decoTabs'); if (c && !hub.homeOn) { b.classList.add(c); setTimeout(() => b.classList.remove(c), 260); } document.body.classList.toggle('shop', shop); shopTick = 0; fitHud(); }
  /* TROUBLE: the choice, then the fight */
  const ch = hub.S.choice ? hub.S.patrons.find(q => q.id === hub.S.choice) : null;
  $('troubleCard').classList.toggle('on', !!ch && !hub.S.fight);
  if (ch) $('troubleName').textContent = ch.name + ' is starting trouble.';
  const F = hub.S.fight;
  $('fight').classList.toggle('on', !!F);
  document.body.classList.toggle('fighting', !!F);
  if (F) {
    const T = CONFIG.trouble.fight;
    $('fightMark').style.left = (fightMarker(hub.S, CONFIG) * 100).toFixed(1) + '%';
    $('fightZone').style.left = ((0.5 - T.zone / 2) * 100) + '%'; $('fightZone').style.width = (T.zone * 100) + '%';
    $('fightPips').textContent = 'Hits ' + F.hits + ' of ' + T.hitsToWin + ' · Misses ' + F.misses + ' of ' + T.missesToLose;
    $('fightSwing').style.display = F.down ? 'none' : ''; $('fightEnd').style.display = F.down ? '' : 'none';
    $('fightTitle').textContent = F.down ? 'They\'re down.' : 'Swing when the marker is in the green.';
  }
  /* a drink for you: the button, and the room blurring as you go */
  const meSt = stageOf(CONFIG, hub.S.me.buzz), serving2 = hub.S.phase === 'service' || hub.S.phase === 'last' || hub.S.phase === 'closing';
  $('meBtn').style.display = serving2 && !renderer.povShown() ? '' : 'none';
  $('meBtn').innerHTML = 'Have one <small>' + money(CONFIG.me.cost) + (meSt === 'chatty' || meSt === 'loud' ? ' · good company' : meSt === 'sloppy' || meSt === 'done' ? ' · you\'re sloppy' : '') + '</small>';
  const blur = { fresh: 0, chatty: 0, loud: 0.8, sloppy: 2, done: 3.5 }[meSt];
  $('view').style.filter = blur ? 'blur(' + blur + 'px)' : '';

  /* what the shop's list picked, after hours: an upgrade to build or a piece to level. A level just bought keeps its card
     down for a moment, so the upgrade is seen in the room, then the card is back for the next one. */
  if (shopPick && hub.S.built[shopPick]) shopPick = null;
  const pad = !deco.open && shop ? shopPick : null, card = $('padCard');
  /* the quiet moment starts when the level lands, however slow the frame */
  /* and it lasts as long as the moment takes to draw: counted in frames as well as time, so a slow phone still sees it */
  if (lvPick && lvHold !== null && pieceLevel(hub.S.layout, lvPick) !== lvHold) { lvHold = null; lvQuiet = performance.now() + 1800; lvFrames = 40; }
  if (lvFrames > 0 && lvHold === null) lvFrames--;
  if (lvPick && (performance.now() < lvQuiet || lvFrames > 0)) card.classList.remove('on');
  else if (lvPick) {
    /* THE LEVEL CARD: now and next side by side, the price, what it does, and why not when it cannot be bought */
    const U = CONFIG.upgrade, d = U.pieces[lvPick], lv = pieceLevel(hub.S.layout, lvPick), cash = cashNow(hub.S);
    const block = levelBlock(CONFIG, hub.S.layout, hub.S.built, hub.S.chapter, lvPick), top = block === 'max';
    const cost = top ? 0 : levelCost(CONFIG, lvPick, lv), tn = U.tiers[levelTier(CONFIG, lv)], tx = top ? null : U.tiers[levelTier(CONFIG, lv + 1)];
    const pct = (n) => Math.round((n - 1) * U.step * 100);
    $('padName').textContent = d.name; $('padBlurb').textContent = d.does;
    /* its picture is the one you are buying: the next level, in your own colours */
    const lk = snap.levelKey(lvPick, top ? lv : lv + 1, hub.S.layout.styles);
    card.dataset.pad = 'lv:' + lvPick; padPic(lk);
    $('padMore').innerHTML = '<div class="lvRow"><span><small>Now</small><b>Level ' + lv + '</b><i>' + tn.name + '</i><em>+' + pct(lv) + '%</em></span>'
      + (top ? '<span class="nx"><small>Top</small><b>Legend</b><i>Doesn\'t get better</i></span>' : '<u></u><span class="nx"><small>Next</small><b>Level ' + (lv + 1) + '</b><i>' + tx.name + '</i><em>+' + pct(lv + 1) + '%</em></span>') + '</div>'
      + (block === 'chapter' ? checklist([{ ok: false, label: tx.name + ' opens in chapter ' + tx.chapter }]) : '');
    const stt = top ? 'done' : block ? 'lock' : cash >= cost ? 'buy' : 'cant';
    $('padPrice').outerHTML = '<em id="padPrice" class="price ' + stt + '">' + (stt === 'lock' ? SVG_LOCK : '') + '<span>' + (top ? 'Level ' + lv : money(cost)) + '</span></em>';
    const b = $('buyBtn'); b.textContent = top ? 'Maxed out' : block ? 'Not yet' : cash >= cost ? 'Upgrade for ' + money(cost) : 'Need ' + money(cost) + '. You have ' + money(cash) + '.';
    b.disabled = top || !!block || cash < cost; b.dataset.id = ''; b.dataset.lv = lvPick;
    card.classList.add('on');
  } else if (pad) {
    const u = CONFIG.economy.upgrades[pad], cash = cashNow(hub.S);
    $('padName').textContent = u.name; $('padBlurb').textContent = u.blurb;
    const miss = u.unlock ? needsOf(CONFIG, u.unlock, unlockInfo(CONFIG, played(hub.S), hub.S.built, hub.S.hires, hub.S.layout, hub.S.chapter, chapLive(), hub.S.flags)) : [];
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
  /* after hours Open tomorrow rides above the card */
  /* on a sideways phone the card is docked on the right and the button steps out of the way */
  const up = after && carded && innerHeight > 520 ? Math.max(0, Math.min(card.offsetHeight + 8, innerHeight - 270)) : 0;
  if (up !== cardUp) { cardUp = up; document.body.style.setProperty('--cardUp', up + 'px'); }
}
let cardUp = 0, cardWas = false, shopWas = false;
/* the card's picture, asked for once */
function padPic(key) { const e = $('padIc'); if (e.dataset.pic === key) return; e.dataset.pic = key; e.innerHTML = '<img class="snapImg" alt="" data-snap="' + key + '">'; snap.fill(e); }

/* ---------------------------------------------------------------- the night's card */
function unlockOf(id) {
  for (const k in CONFIG.styles) for (const s in CONFIG.styles[k]) if (CONFIG.styles[k][s].unlock === id) return CONFIG.styles[k][s].name;
  for (const k in CONFIG.items) if (CONFIG.items[k].unlock === id) return CONFIG.items[k].name;
  return '';
}
function showResults() {
  if (labp && labp.closing(showResults)) return;
  const r = hub.S.result;
  $('resEb').textContent = dayName(CONFIG, r.no) + ' · Night ' + r.no + (r.event ? ' · ' + CONFIG.events[r.event].name : '');
  $('resTitle').textContent = r.goalMet ? 'Goal met' : 'Goal missed';
  $('results').classList.toggle('won', !!r.goalMet);
  $('resLine').textContent = r.goalMet ? 'You got the ' + money(r.bonus) + ' bonus.' : 'You were ' + money(r.goal - r.take) + ' short. You\'ll get it tomorrow.';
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
    ...(r.kicked ? [['Troublemakers kicked out', r.kicked]] : []), ...(r.brawls ? [['Brawls', r.brawls]] : []),
    ...(r.fightsWon || r.fightsLost ? [['Fights won and lost', r.fightsWon + ' and ' + r.fightsLost]] : []), ...(r.myDrinks ? [['Drinks you had', r.myDrinks]] : []), ['Gave up waiting', r.gaveUp], ['Over-served', r.overServed], ['Turned away (full)', r.turned],
  ];
  /* CHEERS: the goal and the night's two asks */
  const lines = [{ text: 'Hit ' + money(r.goal), ok: r.goalMet }, ...r.asks];
  paintMet(r); paintTomorrow();
  const cl = chapLive(), nx = nextChapter(CONFIG, hub.S.chap);
  $('resCheers').innerHTML = '<h4>' + r.cheers + (r.cheers === 1 ? ' cheer' : ' cheers') + ' tonight</h4>' + checklist(lines.map(l => ({ label: l.text, ok: l.ok }))) +
    '<small>' + chapterLabel(CONFIG, hub.S.chap) + '. ' + cl.cheers + ' of ' + nx.unlock.cheers + ' cheers. ' + cl.nights + ' of ' + nx.unlock.nightsIn + ' nights.</small>';
  /* the queue you lost: guests the pub had no seat for. And the price they grumbled about most, if they did (book.js) */
  const lost = $('resLost'), dear = bookIn ? bookIn.worst() : ''; lost.hidden = !r.turned && !dear;
  lost.textContent = (r.turned ? r.turned + (r.turned === 1 ? ' guest' : ' guests') + ' left. You had no free seats.' + (dear && '\n') : '') + dear;
  $('resCheers').insertAdjacentHTML('beforeend', '<button id="resChap"><span>See what ' + (nx.season ? nx.name : 'Chapter ' + nx.n) + ' needs</span><b>›</b></button>');
  $('resChap').addEventListener('click', showChap);
  $('resRows').innerHTML = rows.map(([k, v]) => '<span>' + k + '</span><b>' + v + '</b>').join('');
  $('resMoreRows').innerHTML = more.map(([k, v]) => '<span>' + k + '</span><b>' + v + '</b>').join('');
  /* who played, what they cost and what they brought in */
  const sh = r.show, shown = sh ? '<div class="feat gigCard"><i class="fi">♪</i><div><b>' + CONFIG.acts.who[sh.id].name + ' played</b><span>' + (sh.house ? 'Paid ' + money(sh.wage) : 'Booked for ' + money(CONFIG.events[sh.id].cost)) + '. Guests tipped ' + money(sh.tips) + ' more.' + (sh.photo ? ' ' + sh.n + ' nights in, and their photo is on the wall.' : '') + '</span></div></div>' : '';
  $('resFeats').innerHTML = shown + (r.feats || []).map(id => {
    const f = CONFIG.feats[id];
    return '<div class="feat"><i class="fi">★</i><div><b>' + f.name + '</b><span>' + f.text + ' Unlocked: ' + unlockOf(id) + '.</span></div></div>';
  }).join('') + (choicer ? choicer.told(r) : '') + deco.went(r); snap.fill($('results'));
  /* LAUNCH NIGHT: the four critics' cards, under the take */
  { const was = $('resCards'); if (was) was.remove(); const box = r.lab && labp && labp.cards(r); if (box) $('resHero').after(box); }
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
  if ($('resCards')) for (const b of $('resCards').querySelectorAll('h4,.wg,.four button,.sum')) {
    const rung = +b.dataset.rung, card = b.tagName === 'BUTTON';
    steps.push([b, at, rung || card ? (quick) => { if (card) b.classList.add('up'); if (quick) return; if (rung) { sound.goal(); if (rung === 4) { sound.cheer(); const q = b.getBoundingClientRect(); sparkle(document.body, q.left + q.width / 2, q.top + 70, 26, 170); } } else sound.ding(); } : null]); at += rung === 4 ? 1500 : rung ? 900 : card ? 620 : 230;
  }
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
/* the same person everywhere: in the room, on the card, and when they come by in the morning, dressed for the season that night is in */
const regWear = (id, no = hub.S.no) => seasonWear(REGS.list[id].wear, seasonOf(CONFIG, no));
const faceKey = (id, no) => snap.personKey(REGS.list[id].look, regWear(id, no)), facePic = (id, no) => '<img alt="" data-snap="' + faceKey(id, no) + '">';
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
    return '<div class="metRow' + (up ? ' up' : '') + '"><span class="cPic">' + facePic(m.id) + '</span><span><b>' + REGS.list[m.id].name + '</b><small>' + (up ? gives(m.id, h1) : left && left <= visitMax(CONFIG) ? 'One good night away from a new heart.' : 'Had a good night.') + '</small></span>' + hearts5(h1) + '</div>';
  });
  const won = r.coasters || [];
  $('resMet').innerHTML = (rows.length ? '<h4>Your regulars</h4>' : '') + rows.join('') +
    (won.length ? '<h4>' + (won.length === 1 ? 'A new coaster' : won.length + ' new coasters') + '</h4><div class="wonRow">' + won.map(id => '<span>' + coasterArt(CONFIG, coasterOf(id)) + '<small>' + coasterName(coasterOf(id)) + '</small></span>').join('') + '</div>' : '');
}
/* TOMORROW, on the night card (the owner's cozy plan): a reason to play one more. `tomorrowOf` says only what is true. */
const WX_IC = { clear: '<svg viewBox="0 0 24 24"><path d="M15.5 3.500a8.700 8.700 0 1 0 5 12.300A7.200 7.200 0 0 1 15.500 3.500z" fill="#ffe08a"/></svg>', rain: '<svg viewBox="0 0 24 24"><path d="M7 13.500a4 4 0 0 1 .3-8 5.300 5.300 0 0 1 10-.3 4.200 4.200 0 0 1-.6 8.300z" fill="#b9c8dc"/><path d="M8.500 16l-1.300 4M12.500 16l-1.300 4M16.500 16l-1.300 4" stroke="#7ab8ff" stroke-width="2" stroke-linecap="round"/></svg>', snow: '<svg viewBox="0 0 24 24"><path d="M12 3v18M4.200 7.500l15.600 9M19.800 7.500l-15.600 9" stroke="#dff3ff" stroke-width="2" stroke-linecap="round"/></svg>' };
const WX_TOM = { clear: 'A clear night', rain: 'Rain', snow: 'Snow' };
function paintTomorrow() {
  const T = tomorrowOf(CONFIG, hub.bar, hub.S), el = $('resTom'), ev = T.big && CONFIG.events[T.big];
  const note = (d) => d.near ? 'Close to heart\u00a0' + d.near : d.hearts >= REGS.hearts.length ? 'An old friend' : hub.S.regs[d.id] ? 'Coming in' : 'A new face';
  el.innerHTML = '<div class="tomTop"><i>' + WX_IC[T.weather] + '</i><span><small>Tomorrow</small><b>' + T.day + '</b></span></div>' +
    '<div class="tomTags"><i>' + T.crowd + '</i><i>' + WX_TOM[T.weather] + '</i>' + (T.rent ? '<i>Rent is due</i>' : '') + '</div>' +
    (ev ? '<div class="tomBig">' + coasterArt(CONFIG, { kind: 'night', of: T.big }) + '<span><b>' + ev.name + '</b><small>' + ev.blurb + '</small></span></div>'
      : T.short ? '<div class="tomBig short">' + coasterArt(CONFIG, { kind: 'night', of: T.short.id }) + '<span><b>' + T.short.name + ' could be tomorrow</b><small>You still need ' + T.short.needs.map(n => n.charAt(0).toLowerCase() + n.slice(1)).join(', ') + '.</small></span></div>'
      : hub.S.booking ? '<div class="tomBook">You booked ' + CONFIG.events[hub.S.booking].name + ' for tomorrow.</div>'
      : T.book.length ? '<div class="tomBook">You can book ' + T.book.filter(id => !hub.S.act || hub.S.act.id !== id).map(id => CONFIG.events[id].name).join(', ').replace(/, ([^,]*)$/, ' or $1') + ' in the shop.</div>' : '') +
    (T.due.length ? '<div class="tomDue">' + T.due.map(d => '<div class="due' + (d.near ? ' near' : '') + '"><span class="cPic">' + facePic(d.id, hub.S.no + 1) + '</span><b>' + d.name + '</b>' + hearts5(d.hearts) + '<small>' + (d.friend ? 'With a friend' : note(d)) + '</small></div>').join('') + '</div>' : '') +
    '<button id="resBook" class="lnk"><span>See all your regulars</span><b>›</b></button>';
  snap.fill($('results'));   // one list of pictures for the whole card: tonight's faces, then tomorrow's
  /* and the way out says what is coming, so it is read without a scroll */
  $('lockBtn').innerHTML = 'Lock up<small></small>';
  $('lockBtn').lastChild.textContent = 'Tomorrow: ' + T.day + (ev ? ' · ' + ev.name : T.due.length ? '. ' + T.due.slice(0, T.due.length > 2 ? 1 : 2).map(d => d.name).join(' and ') + (T.due.length > 2 ? ' and ' + (T.due.length - 1) + ' more' : '') + (T.due.length > 1 ? ' are' : ' is') + ' due.' : '.');
  $('resBook').addEventListener('click', (e) => showBook('regs', e.currentTarget));
}
/* THE BOOK: every regular, and every coaster. Opened from the menu or the night card, only ever by a button. */
let bookPage = 'regs';
function showBook(pg, from) {
  if (!bookIn) { (from ? hub.wait(from, loadBook()) : loadBook()).then(() => showBook(pg)); return; }   // the card opens with its pages in it
  bookPage = pg || bookPage; paintBook(); $('menu').classList.remove('on'); $('book').classList.add('on'); $('book').scrollTop = 0; $('scrim').classList.add('on'); hub.paused = true;
}
function hideBook() { $('book').classList.remove('on'); $('scrim').classList.remove('on'); hub.paused = false; }
/* what is on its pages is its own file (book.js), asked for with the Staff page a little after the pub is up */
let bookIn = null, bookComing = null;
const loadBook = () => (bookComing = bookComing || late('./book.js?v=84').then((M) => { bookIn = M.createBook({ get S() { return hub.S; }, get ctx() { return hub.ctx; }, get page() { return bookPage; }, $, CONFIG, REGS, snap, facePic, hearts5, nextGive, coasterOf, coasterName, drinkIcon, an, chapLive,
  key: () => '.' + hub.bar.seed, idOf: (n) => drinkByName[n], clear: (p) => (renderer.project(p.x + 0.3, p.y, 3.0, pt), !offScreen(pt)), say: (p, t) => floatAt(p.x + 0.3, p.y, 3.0, t, 'say', p.id) }); if ($('book').classList.contains('on')) paintBook(); }));
function paintBook() { if (bookIn) bookIn.paint(); else loadBook(); }
$('bookTabs').addEventListener('click', (e) => { const b = e.target.closest('[data-bk]'); if (b) { bookPage = b.dataset.bk; paintBook(); $('book').scrollTop = 0; } });
$('bookList').addEventListener('click', (e) => { const b = e.target.closest('[data-co]'); if (!b) return; for (const x of $('bookList').querySelectorAll('.co.sel')) x.classList.remove('sel'); b.classList.add('sel'); $('coSay').textContent = bookIn.how(coasterOf(b.dataset.co)); });
$('bookClose').addEventListener('click', hideBook);
$('regsBtn').addEventListener('click', (e) => showBook('regs', e.currentTarget));
$('coastBtn').addEventListener('click', (e) => showBook('coast', e.currentTarget));
/* AN IMPACT FRAME, kept for the big moments (the owner, 2026-12-14: yes to impact frames, used gently): the goal met, a
   new chapter, a punch. The room holds still for `ms` and the picture gives a small nudge of `px`. Never on a serve: this
   is a cozy game. The sim is only stepped a beat late, so a night plays the same. Reduced motion gets neither. */
let hitUntil = 0;
function impact(ms, px) {
  if (calm.matches || hub.scale > 1) return;
  hitUntil = performance.now() + ms;
  try { $('view').animate([{ transform: 'translate(0,0)' }, { transform: 'translate(' + px + 'px,' + -px + 'px)' }, { transform: 'translate(' + -px * 0.6 + 'px,' + px * 0.5 + 'px)' }, { transform: 'translate(0,0)' }], { duration: 240, easing: 'ease-out' }); } catch (e) {}
}
/* the shop's rows come in one after another when it opens or a tab is picked, and not on every redraw after a buy */
{ const fresh = () => { const l = $('decoList'); l.classList.remove('fresh'); void l.offsetWidth; l.classList.add('fresh'); clearTimeout(fresh.t); fresh.t = setTimeout(() => l.classList.remove('fresh'), 600); };
  for (const id of ['decoTabs', 'decoSub']) { const el = $(id); if (el) el.addEventListener('click', () => requestAnimationFrame(fresh)); } }
$('lockBtn').addEventListener('click', () => { if (resSkip) resSkip(); command(hub.S, 'lockup'); $('results').classList.remove('on'); veil($('veil'), 600); });
$('buyBtn').addEventListener('click', () => { const id = $('buyBtn').dataset.id, lv = $('buyBtn').dataset.lv; if (lv) { command(hub.S, 'level', lv); lvHold = pieceLevel(hub.S.layout, lv); lvQuiet = performance.now() + 4000; $('padCard').classList.remove('on'); /* the card gets out of the way: the upgrade is watched in the room */ } else if (id) command(hub.S, 'buy', id); });
$('goalText').addEventListener('click', () => {
  if (hub.S.phase !== 'after' || deco.open || !$('goalText').classList.contains('go')) return;
  const st = nextStep(hub.S, CONFIG);
  const at = { pad: ['up', 'build'], level: ['lv', 'levels'], expand: ['expand'], glasses: ['glass'], place: ['item'], hang: ['item'], hire: ['find'] }[st.act] || [];
  deco.show(st.tab || at[1] || null, at[0] && '[data-' + at[0] + '="' + st.id + '"]');
});
$('padBack').addEventListener('click', () => { const t = lvPick ? 'levels' : 'build'; lvPick = null; shopPick = null; $('padCard').classList.remove('on'); deco.show(t); });
$('endNight').addEventListener('click', () => { deco.close(); command(hub.S, 'end'); });
$('kickBtn').addEventListener('click', () => command(hub.S, 'resolve', 'kick'));
$('stayBtn').addEventListener('click', () => command(hub.S, 'resolve', 'stay'));
$('fightBtn').addEventListener('click', () => command(hub.S, 'resolve', 'fight'));
$('fightSwing').addEventListener('pointerdown', (e) => { e.preventDefault(); command(hub.S, 'swing'); });
$('walkBtn').addEventListener('click', () => command(hub.S, 'finish', 'walk'));
$('keepBtn').addEventListener('click', () => command(hub.S, 'finish', 'keep'));
$('meBtn').addEventListener('click', (e) => { e.stopPropagation(); tillT = performance.now(); command(hub.S, 'drink'); });
$('askQ').addEventListener('click', (e) => { e.stopPropagation(); asking = asking ? 0 : performance.now() + ASK_S * 1000; });
$('dumpBtn').addEventListener('click', (e) => { e.stopPropagation(); command(hub.S, 'dump'); });
/* the chapter's tally with tonight counted, once the night is over */
function chapLive() {
  const c = hub.S.chap, r = hub.S.result;
  return r ? { ...c, cheers: c.cheers + r.cheers + hub.S.cheerBonus, nights: c.nights + 1 } : c;
}
/* TONIGHT'S ASKS: a chip that fills as you go; a tap opens the list */
let asksOpen = false;
$('asks').addEventListener('click', (e) => { e.stopPropagation(); asksOpen = !asksOpen; });
function drawAsks() {
  const el = $('asks'), on = hub.S.phase === 'service' || hub.S.phase === 'last' || hub.S.phase === 'closing' || hub.S.phase === 'open';
  el.style.display = on ? '' : 'none';
  if (!on) return;
  const lines = [{ text: 'Hit ' + money(hub.S.goal), ok: hub.S.take >= hub.S.goal, live: true }, ...hub.S.asks.map(a => {
    const A = CONFIG.asks[a.id], v = Math.round(hub.S[A.stat] || 0);
    return { text: a.text + (A.max ? '' : ' (' + (A.money ? money(v) : v) + ')'), ok: askMet(CONFIG, a, hub.S), max: A.max };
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
  if (c.later) out.push('<i>Comes back later</i>');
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
  const V = CONFIG.story.visit, map = liveMap(hub.S), P = hub.S.player, C = CONFIG.story.cast.agent;
  if (!vis) {
    if (!juneIn()) return;
    const at = [map.stoolX + 0.55, P.y];
    vis = { agent: true, who: 'agent', x: map.door[0], y: map.door[1], path: route(map, map.door[0], map.door[1], at[0], at[1]), phase: 'in', t: 0, look: 7741, said: C.hand, had: Object.keys(hub.S.hires).length + !!hub.S.act };
  }
  if (vis.phase === 'in' || vis.phase === 'out') {
    walkVis(V.speed * dt);
    if (!vis.path.length) {
      if (vis.phase === 'out') { vis.phase = 'gone'; return; }
      vis.phase = 'talk'; vis.yaw = -Math.PI / 2;
    }
  }
  if (vis.phase === 'talk') {
    if (juneIn()) deco.agent();
    else { vis.phase = 'say'; vis.t = V.sayS; vis.said = Object.keys(hub.S.hires).length + !!hub.S.act > vis.had ? C.bye : C.none; }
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
/* June is here with a list: people for a job, or acts for the stage */
const juneIn = () => agentIn(hub.S) || (hub.S.phase === 'open' && !!hub.S.actList && !!hub.S.actList.agent);
const callerKey = (who, look) => { const c = CONFIG.story.cast[who]; return snap.personKey(look, REGS.list[who] ? regWear(who) : { shirt: c.shirt, pants: c.pants }); };
function stepVisit(dt) {
  if (juneIn() || (vis && vis.agent && hub.S.phase !== 'after' && hub.S.phase !== 'closed' && hub.S.phase !== 'done')) { stepAgent(dt); return; }
  if (hub.S.phase !== 'after' || !hub.S.card) { vis = null; return; }
  const V = CONFIG.story.visit, map = liveMap(hub.S), P = hub.S.player;
  if (!vis) {
    if (hub.S.picked !== null) return;                       // answered before anyone came in (the auto player)
    const who = CONFIG.story.cards[hub.S.card].who, at = [map.stoolX + 0.55, P.y];
    vis = { card: hub.S.card, who, x: map.door[0], y: map.door[1], path: route(map, map.door[0], map.door[1], at[0], at[1]), phase: 'in', t: 0, look: [...who].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) };
    snap.warm([callerKey(who, vis.look)]);   // taken while they walk in, so the card opens with their face on it
  }
  if (vis.phase === 'in' || vis.phase === 'out') {
    walkVis(V.speed * dt);
    if (!vis.path.length) {
      if (vis.phase === 'out') { vis.phase = 'gone'; return; }
      vis.phase = 'talk'; vis.yaw = -Math.PI / 2;           // facing you across the bar
    }
  }
  if (vis.phase === 'talk' && hub.S.picked !== null) { vis.phase = 'say'; vis.t = V.sayS; }
  if (vis.phase === 'say') { vis.t -= dt; if (vis.t <= 0) { vis.phase = 'out'; vis.path = route(map, vis.x, vis.y, map.door[0], map.door[1]); } }
}
function visitorUi() {
  if (!vis || vis.phase === 'gone') return null;
  const c = CONFIG.story.cast[vis.who];
  return { x: vis.x, y: vis.y, yaw: vis.yaw || 0, mode: vis.phase === 'in' || vis.phase === 'out' ? 'walk' : 'stand', look: vis.look, shirt: c.shirt, pants: c.pants, wear: REGS.list[vis.who] && regWear(vis.who) };
}
/* their answer, in a bubble over their head that you can read */
function drawSay() {
  /* the agent says what she is here for on the way in, and a word on the way out */
  const said = vis && vis.agent ? vis.said : hub.S.said;
  const el = $('sayBubble'), on = !!vis && (vis.phase === 'say' || (!!vis.agent && vis.phase === 'in')) && !!said;
  el.classList.toggle('on', on);
  if (!on) return;
  if (el.dataset.t !== said) { el.dataset.t = said; el.innerHTML = '<span></span>'; el.querySelector('span').textContent = said; }
  renderer.project(vis.x, vis.y, 2.15, pt);
  el.style.transform = 'translate(' + Math.round(Math.max(8, Math.min(innerWidth - el.offsetWidth - 8, pt.x - el.offsetWidth / 2))) + 'px,' + Math.round(Math.max(70, pt.y - el.offsetHeight)) + 'px)';
}
function drawStory() {
  const here = !!vis && vis.phase === 'talk';
  const on = hub.S.phase === 'after' && !!hub.S.card && hub.S.picked === null && here && !document.body.classList.contains('decorating');
  const el = $('story');
  el.classList.toggle('on', on);
  /* while someone is on their way in, or talking, the morning is theirs */
  document.body.classList.toggle('morning', hub.S.phase === 'after' && !!vis && (vis.phase === 'in' || vis.phase === 'talk' || vis.phase === 'say'));
  if (!on || el.dataset.card === hub.S.card) return;
  const C = CONFIG.story.cards[hub.S.card], who = CONFIG.story.cast[C.who];
  el.dataset.card = hub.S.card;
  $('storyWho').textContent = who.name;
  $('storyPic').innerHTML = '<img alt="" data-snap="' + callerKey(C.who, vis.look) + '">';
  snap.fill(el);
  $('storyRole').textContent = who.role;
  $('storyText').textContent = C.text;
  $('storyBtns').innerHTML = C.choices.map((c, i) => '<button class="btn' + (i ? ' ghost' : '') + '" data-pick="' + i + '"><span>' + c.label + '</span><small>' + fxChips(c) + '</small></button>').join('');
}
$('storyBtns').addEventListener('click', (e) => {
  const b = e.target.closest('[data-pick]'); if (!b) return;
  command(hub.S, 'pick', +b.dataset.pick);
});
function closeCards() { lvPick = null; shopPick = null; for (const id of ['results', 'padCard', 'menu', 'chapCard', 'book']) $(id).classList.remove('on'); $('how').hidden = true; $('how').classList.remove('on'); $('scrim').classList.remove('on'); }

/* THE CHAPTER CARD: what the next chapter asks for, ticked off, and the one thing to do next (sim.js nextStep). Opened from
   the menu, the night's card and the home screen: only ever by a button. */
function showChap() {
  const chap = chapNow(hub.S), nx = nextChapter(CONFIG, chap), st = nextStep(hub.S, CONFIG);
  const list = needsOf(CONFIG, nx.unlock, unlockInfo(CONFIG, hub.S.no, hub.S.built, hub.S.hires, hub.S.layout, hub.S.chapter, chap, hub.S.flags));
  $('chapEb').textContent = 'Now: ' + chapterLabel(CONFIG, hub.S.chap);
  $('chapTitle').textContent = 'Next: ' + (nx.season ? nx.name : 'Chapter ' + nx.n + ', ' + nx.name);
  $('chapList').innerHTML = list.map(n => '<div class="' + (n.ok ? 'ok' : '') + '"><i>' + (n.ok ? '✓' : '✗') + '</i><span>' + n.label + '</span></div>').join('');
  $('chapStep').textContent = st.line;
  $('menu').classList.remove('on'); $('chapCard').classList.add('on'); $('scrim').classList.add('on'); hub.paused = true;
}
function hideChap() {
  $('chapCard').classList.remove('on'); $('scrim').classList.remove('on'); hub.paused = false;
}
$('chapBtn').addEventListener('click', showChap);
$('chapClose').addEventListener('click', hideChap);
$('menuBtn').addEventListener('click', () => { paintAcct(); paintMenuHead(); $('pauseBtn').hidden = !inNight(); $('menu').classList.add('on'); $('scrim').classList.add('on'); hub.paused = true; });
$('closeMenu').addEventListener('click', () => { $('menu').classList.remove('on'); $('scrim').classList.remove('on'); hub.paused = false; });

/* STEPPING AWAY (the owner's cozy plan, 2026-12-22: "Auto pause. The night stops by itself when you leave the app", and
   "Welcome back card ... Then a three count before the clock runs"). `rest` is that pause, and it is its own state, never
   `paused`: that one belongs to the cards you open yourself. While it is set the loop does not step the sim. Nothing
   else happens to the night: no command, no change to what is kept.
     away    the page is out of sight. Back within CONFIG.rest.awayS and the night just goes on.
     card    the card is up: the night, the time, who is waiting, the tray, the take. It waits for its button.
     count   3, 2, 1 over the room, and the clock runs. A tap skips it. Leaving again puts the card back. */
let rest = null, hidAt = 0;
const inNight = () => !!hub.S && !hub.S.done && (hub.S.phase === 'service' || hub.S.phase === 'last');
/* nothing stays held down while you are gone: a pour, a key */
function letGoAll() {
  release();
  if (hub.S && hub.S.player.pouring && !hub.bot) command(hub.S, 'stop');
  if (held.size) { held.clear(); sendSteer(); }
}
function paintRest(back) {
  const P = hub.S.player, waits = hub.S.patrons.filter(p => p.state === 'want' || p.state === 'ride'), wants = waits.filter(p => p.state === 'want');
  const m = wants.length ? moodOf(Math.max(0, Math.min(...wants.map(p => p.pat / p.patMax)))) : -1;
  const take = Math.round(hub.S.take), f = Math.max(0, Math.min(1, take / hub.S.goal));
  $('restEb').textContent = 'Night ' + hub.S.no + ' · ' + dayName(CONFIG, hub.S.no);
  $('restTitle').textContent = back ? 'Welcome back' : 'Paused';
  $('restHero').innerHTML = '<i class="pintG' + (take >= hub.S.goal ? ' met' : '') + '" aria-hidden="true"><i><s style="height:' + (f * 100).toFixed(1) + '%"></s></i></i>'
    + '<span class="big"><small>The take</small><b>' + money(take) + '</b><em>of ' + money(hub.S.goal) + '</em></span>'
    + '<span class="togo' + (take >= hub.S.goal ? ' met' : '') + '">' + (take >= hub.S.goal ? 'Goal met' : '<b>' + money(hub.S.goal - take) + '</b><small>to go</small>') + '</span>';
  $('restTiles').innerHTML = '<div><b>' + clockOf(hub.S, CONFIG).replace(/ ?([AP]M)$/, ' <i>$1</i>') + '</b><small>' + (hub.S.phase === 'last' ? 'Last call' : 'The clock') + '</small></div>'
    + '<div' + (m > 0 ? ' role="group" aria-label="' + waits.length + ' waiting, ' + MOOD_SAY[m] + '"' : '') + '><b>' + waits.length + (m >= 0 ? moodFace(m) : '') + '</b><small>Waiting</small></div>'
    + '<div><b>' + P.tray.length + (P.tray.length ? '<span class="tk">' + P.tray.map(c => drinkIcon(c.d)).join('') + '</span>' : '') + '</b><small>On your tray</small></div>';
  /* your hand is off the pour, so the line is the one you come back to */
  $('restStep').textContent = goalOf({ ...hub.S, player: { ...P, pouring: false } }, hub.ctx).text;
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
function restBack() { if (!hub.homeOn && !hub.paused && !hub.bot && inNight()) openRest(true); }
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
  rest.t += dt * hub.scale;   // the checks' clock: scale(0) holds a number still
  const n = CONFIG.rest.count - Math.floor(rest.t / CONFIG.rest.beatS);
  if (n <= 0) endRest(); else if (n !== rest.n) showCount(n);
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    if (!hidAt) hidAt = Date.now();   // the wall clock: performance.now stops on some phones while they sleep
    sound.sleep(); letGoAll();
    if (rest && rest.k === 'count') openRest(rest.back);
    else if (!rest && !hub.paused && !hub.homeOn && inNight()) rest = { k: 'away' };
    return;
  }
  const gone = hidAt ? Date.now() - hidAt : 0; hidAt = 0;
  if (rest && rest.k === 'away') { if (gone >= CONFIG.rest.awayS * 1000) openRest(true); else endRest(); }
});
$('restGo').addEventListener('click', startCount);
/* a tap at any moment of the count skips it, the first one included: whoever taps twice on the button wants to be in */
$('countIn').addEventListener('click', () => { if (rest && rest.k === 'count') endRest(); });
$('pauseBtn').addEventListener('click', () => { $('menu').classList.remove('on'); $('scrim').classList.remove('on'); hub.paused = false; openRest(false); });
const soundBtn = $('soundBtn');
const soundLabel = () => { soundBtn.setAttribute('aria-pressed', sound.muted ? 'false' : 'true'); $('soundWord').textContent = sound.muted ? 'Off' : 'On'; };
/* the menu's top: you, the pub's name, the night and the cash */
function paintMenuHead() {
  const L = hub.S && hub.S.layout;
  $('menuPub').textContent = (L && L.name) || 'Your pub';
  $('menuSub').textContent = hub.S ? 'Night ' + hub.S.no + ' · ' + money(cashNow(hub.S)) : '';
  if (hub.S) { const nx = nextChapter(CONFIG, chapNow(hub.S)); $('chapWord').textContent = nx.season ? nx.name : 'Chapter ' + nx.n;
    const n = Object.keys(hub.S.regs).reduce((a, id) => a + heartsOf(CONFIG, hub.S.regs[id]), 0);
    $('regsWord').textContent = n + (n === 1 ? ' heart' : ' hearts'); $('coastWord').textContent = hub.S.coasters.length + ' of ' + coastersFor(CONFIG, hub.S.coasters, hub.S.flags).length; }
  $('menuPic').innerHTML = '<img alt="" data-snap="' + snap.personKey(ME_LOOK, wearOpts(CONFIG, L && L.me)) + '">';
  snap.fill($('menu'));
}
soundLabel();
soundBtn.addEventListener('click', () => { sound.setMuted(!sound.muted); soundLabel(); });
$('howBtn').addEventListener('click', () => { $('menu').classList.remove('on'); const h = $('how'); h.hidden = false; requestAnimationFrame(() => h.classList.add('on')); });
$('howClose').addEventListener('click', () => { $('how').classList.remove('on'); $('how').hidden = true; $('scrim').classList.remove('on'); hub.paused = false; });
$('resetBtn').addEventListener('click', async () => {
  if (!confirm('Start over from night one? You\'ll lose your pub and your cash.')) return;
  const b = await hub.store.reset();
  if (!b) { paintAcct('Couldn\'t reach your account. Try again in a minute.'); return; }
  hub.bar = b; begin(); hub.paused = false; closeCards(); paintAcct();
  /* starting over is a first night again: from the home screen, the opening plays on Play */
  if (hub.homeOn) { try { localStorage.removeItem(SEEN_KEY); } catch (_) {} paintHome(); } else { hub.movieShown++; startMovie(); }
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
/* THE HOUSE DRINK (`layout.board.own`): the page calls it by the name you gave it, everywhere the drink is named. CONFIG is this page's own copy, and no
   rule reads a name, so the server needs none of this */
let christened = null;
function christen() {
  if (christened) { Object.assign(CONFIG.drinks[christened.d], christened.was); christened = null; }
  const o = hub.S && hub.S.layout.board.own, D = o && CONFIG.drinks[o.d]; if (!D) return;
  christened = { d: o.d, was: { name: D.name, short: D.short } }; D.name = o.n; D.short = undefined;
}
/* ORIGINALS (labpage.js): the drinks the pub makes up. Here before the first look inside for a pub that has one, and with the shop for the rest */
/* BARTENDER'S CHOICE (choice.js): somebody who leaves it to you. With the shop's pages. Till then they are any other guest */
let choicer = null, choicerComing = null;
const loadChoice = () => (choicerComing = choicerComing || hub.needLab({ lab: 1 }).then(() => late('./choice.js?v=1')).then((M) => { choicer = M.createChoice({ get S() { return hub.S; }, get ctx() { return hub.ctx; }, $, CONFIG, renderer, snap, sound, over, drinkIcon, moodFace, money, sparkle, buzz, toast, lookOf: (who) => castLook(who, 0), bubOf: (id) => pats.get(id) && pats.get(id).bub,
  esc: (t) => String(t).replace(/[<>&"]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c])), top: () => Math.max($('top').getBoundingClientRect().bottom, innerHeight > innerWidth ? $('chips').getBoundingClientRect().bottom : 0), bottom: () => (innerHeight < 520 ? 12 : 64) }); for (const o of pats.values()) o.key = ''; }));
let labp = null, labpComing = null;
const loadLab = () => (labpComing = labpComing || hub.needLab({ lab: 1 }).then(() => late('./labpage.js?v=38')).then((M) => { labp = M.createLabpage({ get S() { return hub.S; }, $, CONFIG, money, ingArt, drinkArt, renderer, sound, tint: hub.tint, over, an, KIND_WORD, calm: isCalm, wait: hub.wait, render: () => deco.render(), pub: () => hub.bar.seed, named: () => { hub.showOwn(hub.ctx.cfg.base && hub.ctx.cfg.drinks); christen(); nameDrinks(); },
  banner, clear: () => !hub.paused && !rest && !(vis && /in|talk|say/.test(vis.phase)) && !deco.open && !document.querySelector('#results.on,#restCard.on,#chapCard.on,#scrim.on'), closeShop: () => deco.close(), openShop: () => { if (shopOn()) deco.show('originals'); }, jarAt() { const [x, y] = renderer.jarAt; renderer.project(x, y, 1.1, jarPt); jarPt.x = Math.max(24, Math.min(innerWidth - 24, jarPt.x)); jarPt.y = Math.max(80, Math.min(innerHeight - 40, jarPt.y)); return jarPt; } }); if (deco.open) deco.render(); }));
const jarPt = { x: 0, y: 0 };
const deco = (() => {
  const el = $('deco'), list = $('decoList'), tabs = $('decoTabs'), slotsEl = $('slots');
  let sel = null;   // the piece whose own page is open: { id, uid, fin }. No uid: one to buy, or to bring back
  let open = false, tab = 'build', mode = null, findFor = null, letGo = null;   // mode: { kind: 'place', id, gx, gy, rot, uid? } or { kind: 'hang', id, uid? }
  /* THE SHOP (the owner, 2026-12-10: "The pads on the floor are hard to press accurately and hard to read. We need a new
     way of doing this"). Everything bought after hours is a row in one list with five tabs, which stand at the bottom of the screen
     after close (2026-12-25: "the 5 tabs should be at the bottom of the screen"). A tab with more than one page shows them as chips. An upgrade or a level is picked from its row: the shop steps aside, the camera goes
     to the spot, and the card there buys it. */
  const TABS = [['build', 'Build', ['build']], ['levels', 'Levels', ['levels']], ['furnish', 'Furnish', ['seats', 'floor', 'back', 'wall', 'look']], ['staff', 'Staff', ['staff']], ['menu', 'Menu', ['menu', 'originals', 'events']]];
  const PAGE = { seats: 'Seats', floor: 'Decor', back: 'Back wall', wall: 'Walls', look: 'Look', menu: 'Drinks', originals: 'Your drinks', events: 'This week' };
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
  const TITLES = { build: 'Build', levels: 'Levels', staff: 'Your staff', events: 'This week', menu: 'Menu', originals: 'Your drinks', seats: 'Seats', floor: 'Decor', back: 'Back wall', wall: 'Walls', look: 'Style' };
  tabs.innerHTML = TABS.map(([k, n, pages]) => '<button data-top="' + k + '" data-tab="' + pages[0] + '">' + TAB_ICON[k] + '<span>' + n + '</span><b></b></button>').join('');
  /* a tab opens on the page it was last left at */
  const lastPage = {};
  const go = (t) => { if (tab !== t) list.scrollTop = 0; if (staff) staff.home(); if (groupOfTab(tab)[0] !== 'menu') dress(t); tab = t; lastPage[groupOfTab(t)[0]] = t; mode = null; sel = null; render(); };
  /* a tap opens the sheet on that tab, or swaps what is in it. The open tab again closes it, or puts away a piece being placed */
  tabs.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return; const k = b.dataset.top, t = lastPage[k] || b.dataset.tab;
    /* a page whose file is still on its way: the tab waits for it, so the sheet comes up with something on it */
    const need = !open && (k === 'staff' && !staff ? loadStaff() : k === 'menu' && !board ? loadMenu() : null);
    if (need) { if (!b.classList.contains('press')) hub.wait(b, need).then(() => { if (!open && shopOn() && !hub.homeOn) api.show(t); }); return; }
    if (!open) api.show(t); else if (groupOfTab(tab)[0] !== k) go(t); else if (mode) { mode = null; render(); } else api.close();
  });
  const lit = () => { for (const b of tabs.children) { const on = open && b.dataset.top === groupOfTab(tab)[0]; b.classList.toggle('on', on); b.setAttribute('aria-expanded', on); } };
  /* pulled down by its top it closes, where it is a sheet (it has a grab handle) and not a panel */
  { let from = null, by = 0;
    const drop = () => { if (from === null) return; from = null; el.style.transition = el.style.transform = ''; if (by > 70) api.close(); };
    el.addEventListener('pointerdown', (e) => { if (!el.firstElementChild.offsetHeight || e.target.closest('button') || e.clientY - el.getBoundingClientRect().top > 70) return; from = e.clientY; by = 0; el.setPointerCapture(e.pointerId); el.style.transition = 'none'; });
    el.addEventListener('pointermove', (e) => { if (from !== null) el.style.transform = 'translateY(' + (by = Math.max(0, e.clientY - from)) + 'px)'; });
    el.addEventListener('pointerup', drop); el.addEventListener('pointercancel', drop); }
  subs.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) go(b.dataset.tab); });
  /* picked from a row: the shop steps aside and the room shows the spot */
  function pick(kind, id) {
    api.close();
    if (kind === 'lv') { shopPick = null; lvPick = id; lvQuiet = 0; lvHold = null; lvFrames = 0; const at = lvAt(id); if (at) renderer.look(at[0], at[1]); }
    else { lvPick = null; shopPick = id; const pd = liveMap(hub.S).pads[id]; if (pd) renderer.look(pd.x, pd.y); }
  }
  const pips = (lv, max) => '<span class="pips">' + Array.from({ length: max }, (_, i) => '<s' + (i < lv ? ' class="f"' : '') + '></s>').join('') + '</span>';
  $('decoClose').addEventListener('click', () => api.close());
  const cash = () => cashNow(hub.S);
  /* what a piece does to the room's vibe, as a short line: 'Sports +3, Dive +1' */
  const VSHORT = VIBE_WORD;
  const tagLine = (tags) => tags && Object.keys(tags).length ? Object.keys(tags).map(t => VSHORT[t] + ' +' + tags[t]).join(', ') + '.' : '';
  /* a checklist: what it needs, ticked off */
  /* the vibe meter: what the room reads as, and who that draws */
  const VCOL = { sports: '#3db8ff', dive: '#ff8a3d', lounge: '#c07aff', pub: '#5fd38a', party: '#ff5ab0', wine: '#b8304a', cocktail: '#ffd24a' };
  const DRAWS = { sports: 'fans', dive: 'regulars', lounge: 'couples on dates', pub: 'regulars and the after-work crowd', party: 'the party crowd', wine: 'the wine crowd and couples', cocktail: 'the cocktail crowd' };
  function vibeMeter() {
    const v = vibeProfile(CONFIG, hub.S.built, hub.S.layout);
    const nm = CONFIG.vibes.names[v.top].toLowerCase();
    return '<div class="vibe"><p>Your pub feels like ' + an(nm).slice(0, -nm.length) + '<b>' + nm + '</b>. It brings in ' + DRAWS[v.top] + '.</p>' +
      '<div class="vbar">' + Object.keys(CONFIG.vibes.names).map(t => '<i style="width:' + (v.share[t] * 100).toFixed(1) + '%;background:' + VCOL[t] + '"></i>').join('') + '</div>' +
      '<div class="vkey">' + Object.keys(CONFIG.vibes.names).map(t => '<span style="--c:' + VCOL[t] + '">' + VSHORT[t] + ' ' + Math.round(v.share[t] * 100) + '%</span>').join('') + '</div></div>';
  }
  const row = itemRow, NOPE = '<p class="nope" role="alert" hidden>That name won\'t do here. Try another.</p>';
  /* STAFF, and THE HIRE SCREEN, are their own file (staff.js): nobody hires in the first seconds, so it is asked for a little after the
     pub is up, or by whoever needs it first */
  const portrait = (look, opts, cls, full) => '<img class="snapImg ' + (cls || '') + '" alt="" data-snap="' + snap.personKey(look, opts, full) + '">';
  let staff = null, staffComing = null;
  const loadStaff = () => (staffComing = staffComing || late('./staff.js?v=83').then((M) => { staff = M.createStaff({ get S() { return hub.S; }, get find() { return findFor; }, get letGo() { return letGo; }, set letGo(v) { letGo = v; }, $, CONFIG, snap, money, cash, portrait, row, itemCard, pricePill, checklist, an, dayShort, chapLive, renderer, banner, render, later, juneIn, sound, sparkle, me: () => [ME_LOOK, wearOpts(CONFIG, hub.S.layout.me)], goLook: () => go('look'), shown: () => open && tab === 'staff', icon: TAB_ICON.staff }); if (open && tab === 'staff') render(); }));
  /* YOU, and THE WARDROBE under it (wardrobe.js, the same one the home's Look panel has). Both are kept and put back each time the page is drawn, and your
     picture changes only once the new one is made, so nothing on the page goes blank when you put something on. */
  let rack = null, rackComing = null;
  const you = document.createElement('div'), youKey = () => snap.personKey(ME_LOOK, wearOpts(CONFIG, hub.S.layout.me));
  you.className = 'youCard'; you.innerHTML = '<img class="snapImg youPic" alt=""><span><small>Behind the bar</small><b>You</b><small>Pick what to wear. Your guests will see it.</small></span>';
  const youPic = async () => { const k = youKey(), im = you.firstChild; if (im.dataset.snap === k) return; await snap.ready([k]); const u = snap.get(k); if (!u || k !== youKey()) return; const n = new Image(); n.src = u; await n.decode().catch(() => {}); im.src = u; im.dataset.snap = k; im.classList.add('on'); };
  const loadRack = () => (rackComing = rackComing || Promise.all([hub.loadWard().then((w) => { const b = w.box('shop', { pill: pricePill }); return b.show('tops').then(() => { rack = b; }); }), youPic()]).then(() => { if (open && tab === 'look') render(); }));
  /* ---------------- the pieces to furnish with. Each one's own page is piece.js, asked for with the Staff page */
  let pages = null, pagesComing = null;
  const loadPages = () => (pagesComing = pagesComing || late('./piece.js?v=83').then((M) => { pages = M.createPieces({ get S() { return hub.S; }, CONFIG, money, cash, row, itemCard, itemPic, placed, doesOf, tagLine, NOPE }); if (open && (sel || tab === 'back')) render(); }));
  /* ---------------- the menu. It is dressed for what the pub reads as each time it is come to */
  let board = null, boardComing = null;
  const loadMenu = () => (boardComing = boardComing || late('./menu.js?v=49').then((M) => { board = M.createMenu({ get S() { return hub.S; }, CONFIG, sheet: el, money, money2, drinkIcon, KIND_WORD, VIBE_WORD, VIBE_COL: VCOL, DRAWS, an, chapLive, slot: () => '.' + hub.bar.seed, tick: () => sound.tick(), calm: isCalm, render, named: christen, ours: () => labp, goOurs: () => go('originals'), real: (d) => christened && christened.d === d ? christened.was.name : CONFIG.drinks[d].name, build: (id) => { go('build'); const r = list.querySelector('[data-up="' + id + '"]'); if (r) { r.scrollIntoView({ block: 'center' }); r.classList.add('hit'); } } }); const now = open && groupOfTab(tab)[0] === 'menu'; board.dress(!now); if (now) render(); }));
  const dress = (t) => { if (board && groupOfTab(t)[0] === 'menu') { board.dress(); list.scrollTop = 0; } };
  const lvPic = (d) => d.seats && !d.styles ? pieceLevel(hub.S.layout, 'tables') : 1;
  const itemPic = (id, fin, cls) => '<img class="snapImg' + (cls ? ' ' + cls : '') + '" alt="" data-snap="i:' + id + ':' + lvPic(CONFIG.items[id]) + (fin ? ':' + fin : '') + '">';
  const placed = (id) => hub.S.layout.items.filter(o => o.id === id);
  /* why it cannot be bought yet, or nothing */
  const lockOf = (id) => { const d = CONFIG.items[id]; return isAway(hub.S.layout, id) || itemUnlocked(hub.S, CONFIG, id) ? '' : d.unlock ? 'Locked. ' + CONFIG.feats[d.unlock].text : (d.chapter || 1) > hub.S.chapter ? 'Opens in Chapter ' + d.chapter + '.' : d.wait || 'Not yet.'; };
  /* what it does, in a few words. Every number in it is the game's own */
  const doesOf = (id) => { const d = CONFIG.items[id]; return (d.seats ? 'Seats ' + d.seats + '. ' : '') + (d.patio ? 'Patio only. ' : '') + (d.wall ? 'Against a wall. ' : '') + (d.blurb ? d.blurb + ' ' : '') + (CONFIG.fun.spots[id] && !d.seats ? 'Guests hang out here with a drink. ' : CONFIG.games[id] ? 'Some guests stay for one more. ' : ''); };
  function pieceCard(id) {
    const d = CONFIG.items[id], L = hub.S.layout, here = placed(id), full = d.max && here.length >= d.max, lock = here.length ? '' : lockOf(id), away = isAway(L, id);
    const fin = d.styles ? finishOf(d, here[0] || L.away.find(o => o.id === id)) : null, price = lock ? 'Locked' : full ? (d.styles ? 'Yours' : 'Placed') : away ? 'Yours' : d.cost ? money(d.cost) : 'Free';
    /* one with finishes opens its own page, money or not: looking is free */
    return itemCard((d.pet && ((here[0] || L.away.find(o => o.id === id) || {}).called || '').replace(/&/g, '&amp;')) || d.name, lock || doesOf(id) + tagLine(d.tags), price, 'data-item="' + id + '"', !!lock || (d.styles ? false : full || cash() < d.cost), itemPic(id, fin));
  }
  const lookAt = (o) => { const map = liveMap(hub.S), c = o.wall ? null : placeOf(map, CONFIG.items[o.id], o); if (c) renderer.look(c.cx, c.cy); else if (o.wall === 'b') renderer.look(o.at, 13.5); else renderer.look(map.w - 0.5, o.at); };
  function openPiece(id, uid) { const d = CONFIG.items[id]; sel = { id, uid: uid || (d.max === 1 && placed(id)[0] ? placed(id)[0].uid : null), fin: null }; mode = null; const o = sel.uid && hub.S.layout.items.find(q => q.uid === sel.uid); if (o) lookAt(o); list.scrollTop = 0; render(); }
  function doPiece(a) {
    const { id, uid } = sel;
    if (a === 'back') { sel = null; render(); return; }
    if (a === 'place' || a === 'another') { if (a === 'another') { sel = { id, uid: null, fin: null }; render(); return; } start(id, null, sel.fin); return; }
    if (a === 'move') { const o = hub.S.layout.items.find(q => q.uid === uid); start(id, uid); if (o && o.gx != null) { mode.gx = o.gx; mode.gy = o.gy; mode.rot = o.rot; showMode(); } return; }
    if (a === 'stow') command(hub.S, 'stow', uid); else if (a === 'sell') command(hub.S, 'remove', uid);
    sel = null; later();
  }
  const petName = (d, uid) => { const o = d.pet && (hub.S.layout.items.find(q => q.uid === uid) || hub.S.layout.away.find(q => CONFIG.items[q.id] === d)); return o && o.called || ''; };
  const SURF = { floor: 'Floor', walls: 'Walls', bartop: 'Bar top', stools: 'Stools', neon: 'Neon', lamps: 'Lamps' };
  function render() {
    const grp = groupOfTab(tab);
    lit();
    subs.innerHTML = grp[2].length > 1 ? grp[2].map(t => '<button data-tab="' + t + '"' + (t === tab ? ' class="on"' : '') + '>' + PAGE[t] + '</button>').join('') : '';
    $('decoCash').textContent = money(cash());
    $('decoTitle').textContent = tab === 'staff' && staff && staff.title() || TITLES[tab] || 'Your pub';
    /* the vibe meter where what you pick changes it: the room, the menu and the look */
    $('decoVibe').innerHTML = sel || tab === 'staff' || tab === 'events' || tab === 'menu' || tab === 'originals' || tab === 'levels' ? '' : vibeMeter();
    /* THE MENU is a thing of its own (menu.js): a chalkboard or a card in leather. This week is on the same board */
    const onMenu = !!board && grp[0] === 'menu'; if (board) board.wear(onMenu); list.classList.toggle('wk', onMenu && (tab === 'events' || tab === 'originals'));
    if (tab !== 'originals') el.classList.remove('tall');   // the height the open recipe book asks for (labpage.js)
    if (tab === 'originals' && labp) { list.classList.remove('grid'); if (list.firstChild !== labp.el || list.childNodes.length > 1) list.replaceChildren(labp.el); labp.render(); if (onMenu) board.letter(list); return; }
    if (onMenu && tab === 'menu') { if (list.firstChild !== board.el || list.childNodes.length > 1) list.replaceChildren(board.el); board.render(); return; }
    list.classList.toggle('grid', !sel && /^(seats|floor|back|wall)$/.test(tab));
    const L = hub.S.layout, out = [];
    if (tab === 'build') {
      /* every upgrade the pub has room for, the ones you can pay for first */
      const pads = liveMap(hub.S).pads, can = [], save = [], wait = [], done = [];
      for (const id of upgradeList(CONFIG)) {
        const u = CONFIG.economy.upgrades[id]; if (!pads[id]) continue;
        if (hub.S.built[id]) { done.push(u.name); continue; }
        if ((u.chapter || 1) > hub.S.chapter) { wait.push([id, u, 'Opens in Chapter ' + u.chapter + ': ' + chapterName(CONFIG, u.chapter) + '.']); continue; }
        const miss = u.unlock ? needsOf(CONFIG, u.unlock, unlockInfo(CONFIG, played(hub.S), hub.S.built, hub.S.hires, hub.S.layout, hub.S.chapter, chapLive(), hub.S.flags)).filter(n => !n.ok) : [];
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
      out.push('<p class="note">Every level makes it better. You\'ll see it change in the room.</p>');
      for (const id in U.pieces) {
        const d = U.pieces[id]; if (d.needs && !hub.S.built[d.needs]) continue;
        if (!lvAt(id)) continue;
        const lv = pieceLevel(L, id), block = levelBlock(CONFIG, L, hub.S.built, hub.S.chapter, id), top = block === 'max', cost = top ? 0 : levelCost(CONFIG, id, lv);
        const st = top ? 'done' : block ? 'lock' : cash() >= cost ? 'buy' : 'cant';
        out.push('<button class="item ' + st + '" data-lv="' + id + '">' + snapPic(snap.levelKey(id, lv, L.styles)) + '<span><b>' + d.name + ' · Level ' + lv + '</b><small>' + d.does + '</small>' + pips(lv, U.max || 10) + '</span>' + pricePill(top ? 'Top' : money(cost), st) + '</button>');
      }
    } else if (tab === 'staff') {
      if (staff) out.push(...staff.rows()); else { loadStaff(); out.push('<p class="note">One moment.</p>'); }
    } else if (tab === 'menu' && !board) {
      loadMenu(); out.push('<p class="note">One moment.</p>');
    } else if (tab === 'originals') {
      loadLab(); out.push('<p class="note">One moment.</p>');
    } else if (tab === 'events') {
      /* TOMORROW: the day, a big night if one is coming, and the events you can book */
      const tm = hub.S.no + 1, info = unlockInfo(CONFIG, hub.S.no, hub.S.built, hub.S.hires, hub.S.layout, hub.S.chapter, chapLive()), big = hub.S.nextBig || bigNightOn(CONFIG, info, tm);
      /* THE STORY: what the next chapter asks of the bar */
      const nx = nextChapter(CONFIG, hub.S.chap);
      out.push('<h4>Next: ' + (nx.season ? nx.name : 'Chapter ' + nx.n + ', ' + nx.name) + '</h4>');
      out.push('<div class="nextch">' + checklist(needsOf(CONFIG, nx.unlock, info)) + '</div>');
      /* THE WEEK'S BILLS AND THE COMPETITION */
      const rentNow = rentOf(CONFIG, hub.bar), dueIn = (CONFIG.rent.day - ((hub.S.no) % 7) + 7) % 7, now = hub.S.phase === 'open';
      if (now) out.push('<p class="note">' + (hub.S.event ? CONFIG.events[hub.S.event].name + ' is on tonight.' : 'Tonight\'s plan is set.') + ' What you book here is for tomorrow.</p>');
      out.push('<h4>This week</h4>');
      out.push('<div class="weekline">Rent is ' + money(rentNow) + ', every ' + CONFIG.week.days[CONFIG.rent.day] + '. ' + (now && hub.S.rent ? 'Due tonight.' : dueIn === 0 ? 'Due tomorrow night.' : 'Due in ' + (dueIn + 1) + ' nights.') + '</div>');
      if (hub.bar.flags.rivalOpen || hub.S.flags.rivalOpen) {
        const rv = hub.bar.rival, mine = hub.S.result ? hub.S.result.rep : hub.bar.rep;
        out.push('<div class="weekline">' + CONFIG.rival.name + ' is across the street. Their rep is ' + rv.rep.toFixed(1) + '. Yours is ' + mine.toFixed(1) + '. They take ' + Math.round(rv.pull * 100) + '% of your crowd. ' + (mine >= rv.rep ? 'You\'re winning people back.' : 'They\'re winning.') + '</div>');
      }
      out.push('<h4>Tomorrow is ' + dayName(CONFIG, tm) + '</h4>');
      { const due = dueOn(CONFIG, tm, hub.S.regs); if (due.length) out.push('<div class="weekline">Coming in: ' + due.map(d => REGS.list[d.id].name + (d.friend ? ' and a friend' : '')).join(', ') + '.</div>'); }
      { const off = actOff(CONFIG, hub.S.act, hub.S.layout, dayOf(tm), big || hub.S.booking), who = hub.S.act && CONFIG.acts.who[hub.S.act.id], w = who && who.name; if (hub.S.act && !off) out.push('<div class="weekline">' + w + (who.many ? ' play' : ' plays') + ' tomorrow. ' + money(hub.S.act.wage) + ' for the night.</div>'); else if (off === 'event') out.push('<div class="weekline">' + w + (who.many ? ' have' : ' has') + ' the night off, unpaid.</div>'); }
      if (big) out.push(row(CONFIG.events[big].name, 'A big night. ' + CONFIG.events[big].blurb, 'Coming', '', true));
      for (const e of eventsFor(CONFIG, info, tm)) {
        const ev = CONFIG.events[e.id], on = hub.S.booking === e.id, list = needsOf(CONFIG, ev.unlock, info);
        if (ev.act && hub.S.act && hub.S.act.id === ev.act) continue;   // on the payroll: their nights are ticked on the Staff page
        const days = ev.days.length > 6 ? '' : 'On ' + ev.days.map(d => CONFIG.week.days[d]).join(', ') + '.';
        out.push(row(ev.name, ev.blurb + ' ' + (e.ok ? '' : days) + (list.length ? checklist(list) : ''), on ? 'Booked' : e.ok ? money(ev.cost) : 'Locked', 'data-book="' + (on ? '' : e.id) + '"', !e.ok || !!hub.S.nextBig || (!on && cash() < ev.cost), ev.act && staff ? '<span class="gigPic">' + portrait(...staff.LOOKS[ev.act]) + '</span>' : ''));
      }
      /* the big nights ahead, and what each needs, so you can build toward them */
      out.push('<h4>Big nights</h4>');
      for (const id of CONFIG.bigOrder) { const ev = CONFIG.events[id], list = needsOf(CONFIG, ev.unlock, info); out.push(row(ev.name, ev.blurb + ' ' + CONFIG.week.days[ev.day] + 's.' + checklist(list), list.every(n => n.ok) ? 'Ready' : 'Not yet', '', true)); }
      out.push('<p class="hintp">One event a night. Big nights come once a week from Chapter 2.</p>');
    } else if (tab === 'look' && !rack) {
      loadRack(); out.push('<p class="note">One moment.</p>');
    } else if (tab === 'look') {
      out.push('<div class="rename"><label for="barName">The sign over the door</label><div><input id="barName" maxlength="18" value="' + (L.name || '').replace(/[<>"&]/g, '') + '"><button id="nameBtn">Save</button></div>' + NOPE + '</div>');
      /* YOU first: what you wear behind the bar */
      out.push('<div id="rackAt"></div>');
      out.push('<h4>The pub</h4>');
      for (const k in CONFIG.styles) {
        out.push('<h4>' + SURF[k] + '</h4>');
        const cards = [];
        for (const id in CONFIG.styles[k]) {
          const s = CONFIG.styles[k][id], cur = L.styles[k] === id, owned = ownsStyle(hub.S, CONFIG, k, id), locked = s.unlock && !hub.S.feats.includes(s.unlock);
          const sub = (locked ? 'Locked. ' + CONFIG.feats[s.unlock].text : cur ? 'In use.' : owned ? 'Yours.' : '') + ' ' + tagLine(s.tags);
          cards.push(itemCard(s.name, sub, cur ? 'On' : locked ? 'Locked' : owned ? 'Use' : money(s.cost), 'data-style="' + k + ':' + id + '"', cur || locked || (!owned && cash() < s.cost), '<img class="snapImg' + (/floor|walls|neon/.test(k) ? ' cover' : '') + '" alt="" data-snap="s:' + k + ':' + id + '">'));
        }
        out.push('<div class="grid3">' + cards.join('') + '</div>');
      }
    } else {
      if ((sel || tab === 'back') && !pages) { loadPages(); out.push('<p class="note">One moment.</p>'); }
      else if (sel) { const rows = pages.page(sel); if (rows) out.push(...rows); else { sel = null; render(); return; } }
      else {
        const all = Object.keys(CONFIG.items), I = CONFIG.items;
        /* thirty-six pieces in short groups: what is for the same thing together */
        const groups = tab === 'seats' ? [['Inside', (d) => d.cat === 'seat' && !d.patio && d.spot !== 'back'], ['On the patio', (d) => d.cat === 'seat' && d.patio], ['On the back wall', (d) => d.cat === 'seat' && d.spot === 'back']]
          : tab === 'floor' ? [['Games', (d, id) => d.cat === 'floor' && id in CONFIG.games && !d.spot], ['Around the room', (d, id) => d.cat === 'floor' && !(id in CONFIG.games) && !d.patio && d.spot !== 'back'], ['On the patio', (d) => d.cat === 'floor' && d.patio]]
          : tab === 'back' ? [['Big pieces', (d) => d.spot === 'back']] : [['On the wall', (d) => d.cat === 'wall']];
        if (tab === 'back') out.push(...pages.spots());
        for (const [head, is] of groups) { const ids = all.filter(id => !I[id].given && is(I[id], id)); if (ids.length) out.push('<h4>' + head + '</h4>', ...ids.map(pieceCard)); }
        /* the photos of your acts: never on sale, so they have their own place in the list, up or put away */
        const mine = (o) => I[o.id] && I[o.id].given && I[o.id].styles[o.fin], up = tab === 'wall' ? L.items.filter(mine) : [], kept = tab === 'wall' ? L.away.filter(mine) : [];
        if (up.length + kept.length) out.push('<h4>Photos</h4>', ...up.concat(kept).map(o => itemCard(I[o.id].styles[o.fin], o.uid ? 'On the wall.' : 'Put away.', o.uid ? 'Yours' : 'Free', o.uid ? 'data-own="' + o.uid + '"' : 'data-kept="' + o.id + ':' + o.fin + '"', false, itemPic(o.id, o.fin))));
        out.push('<p class="hintp">Tap a piece in the pub to move it or change it.</p>');
      }
    }
    list.innerHTML = out.join('');
    if (onMenu) board.letter(list);
    if ($('rackAt')) { $('rackAt').replaceWith(you, rack.el); rack.refresh(); youPic(); }
    snap.fill(list); if (tab === 'staff' && staff) staff.after();
    /* A NAME: the pub's or the dog's. One we will not put up (sim.js `nameOk`, which the server asks too) says so, and the field stays as it is */
    for (const [id, btn, send] of [['petName', 'petBtn', (n) => command(hub.S, 'petname', sel.uid, n)], ['barName', 'nameBtn', (n) => command(hub.S, 'rename', n)]]) {
      const f = $(id); if (!f) continue; const say = f.closest('.rename').querySelector('.nope');
      const save = () => { if (!nameOk(f.value)) { say.hidden = false; f.setAttribute('aria-invalid', 'true'); f.focus(); return; } send(f.value); f.blur(); later(); };
      $(btn).addEventListener('click', (e) => { e.stopPropagation(); save(); }); f.addEventListener('input', () => { say.hidden = true; f.removeAttribute('aria-invalid'); });
      f.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') save(); }); f.addEventListener('pointerdown', (e) => e.stopPropagation());
    }
    showMode();
  }
  list.addEventListener('click', (e) => {
    const gg = e.target.closest('button.gig'); if (gg) { const d = +gg.dataset.gig; if (gg.dataset.door) command(hub.S, 'door', d, hub.S.door.includes(d) ? 0 : 1); else command(hub.S, 'act', 'days', d, hub.S.act && hub.S.act.days.includes(d) ? 0 : 1); later(); return; }
    const b = e.target.closest('button.item'); if (!b || b.getAttribute('aria-disabled')) return;
    if (b.dataset.up) pick('up', b.dataset.up);
    else if (b.dataset.lv) pick('lv', b.dataset.lv);
    else if (b.dataset.expand) { command(hub.S, 'expand', b.dataset.expand); later(); }
    else if (b.dataset.find) { findFor = findFor === b.dataset.find ? null : b.dataset.find; render(); }
    else if (b.dataset.ad) { const [r, ad] = b.dataset.ad.split(':'); if (r === 'act') command(hub.S, 'act', 'ad', ad); else command(hub.S, 'advertise', r, ad); findFor = null; later(); banner('Ad posted. The agent comes tomorrow.', 2400); }
    else if (b.dataset.see) { staff.hire.show(b.dataset.see, 0); }
    else if (b.dataset.gigfire) { if (letGo === 'act') { command(hub.S, 'act', 'fire'); letGo = null; later(); } else { letGo = 'act'; render(); } }
    else if (b.dataset.fire) { if (letGo === b.dataset.fire) { command(hub.S, 'fire', letGo); letGo = null; later(); } else { letGo = b.dataset.fire; render(); } }
    else if (staff && staff.tap(b.dataset)) { /* a job of theirs (careers.js) */ }
    else if (b.dataset.glass) { command(hub.S, 'glasses', b.dataset.glass); later(); }
    else if (b.dataset.train) { command(hub.S, 'train', ...b.dataset.train.split(':')); later(); }
    else if (b.dataset.book != null) { if (b.dataset.book) command(hub.S, 'book', b.dataset.book); else command(hub.S, 'unbook'); later(); }
    else if (b.dataset.style) { const [k, id] = b.dataset.style.split(':'); command(hub.S, 'style', k, id); later(); }
    else if (b.dataset.wear) { const [k, id] = b.dataset.wear.split(':'); command(hub.S, 'wear', k, id); later(); }
    else if (b.dataset.own) { const o = hub.S.layout.items.find(q => q.uid === +b.dataset.own); if (o) openPiece(o.id, o.uid); }
    else if (b.dataset.act && sel) doPiece(b.dataset.act);
    else if (b.dataset.kept) { const [id, fin] = b.dataset.kept.split(':'); sel = { id, uid: null, fin }; mode = null; list.scrollTop = 0; render(); }
    else if (b.dataset.fin && sel) { if (sel.uid) { command(hub.S, 'restyle', sel.uid, b.dataset.fin); later(); } else { sel.fin = b.dataset.fin; render(); } }
    else if (b.dataset.item) { if (CONFIG.items[b.dataset.item].styles) openPiece(b.dataset.item); else start(b.dataset.item); }
  });
  function later() { setTimeout(render, 150); }
  /* placing: the first free spot near the middle of the floor, then wherever the finger says */
  function start(id, uid, fin) {
    const d = CONFIG.items[id], map = liveMap(hub.S);
    if (d.cat === 'wall') { mode = { kind: 'hang', id, uid, fin }; showMode(); return; }
    if (d.spot) { mode = { kind: 'stand', id, uid, fin }; const s = map.spots.filter(q => !canSpot(map, CONFIG, id, q.id)); if (s.length) renderer.look(s.reduce((n, q) => n + q.x, 0) / s.length, s[0].y || 13); showMode(); return; }
    let best = null;
    for (const g of map.grid) for (let gy = g.gy0; gy < g.gy1; gy++) for (let gx = g.gx0; gx < g.gx1; gx++) {
      if (!canPlace(map, hub.S.layout, CONFIG, id, gx, gy, 0, uid)) { const dd = Math.abs(gx - 6) + Math.abs(gy - 7); if (!best || dd < best.dd) best = { gx, gy, dd }; }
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
    const d = CONFIG.items[m.id], map = liveMap(hub.S);
    $('placeName').textContent = petName(d, m.uid) || d.name;
    $('placeSell').style.display = m.uid && !d.pet && !d.given ? '' : 'none'; $('placeFin').style.display = m.uid && d.styles ? '' : 'none'; $('placeFin').textContent = d.pet || d.given ? 'More' : 'Finishes';
    if (m.uid) $('placeSell').textContent = 'Sell · ' + money(Math.floor(d.cost * CONFIG.sellBack));
    if (m.kind === 'place') {
      const why = canPlace(map, hub.S.layout, CONFIG, m.id, m.gx, m.gy, m.rot, m.uid);
      $('placeText').textContent = why || (m.uid ? 'Move it here?' : 'Tap the floor to move it.');
      $('placeOk').textContent = m.uid ? 'Move here' : d.cost ? 'Place · ' + money(d.cost) : 'Place';
      $('placeOk').disabled = !!why; $('placeOk').style.display = ''; $('placeTurn').style.display = d.w !== d.d ? '' : 'none';
    } else if (m.kind === 'stand') {
      /* a big piece: the spots it can take. What stands in one goes in the back room, or takes this one's place */
      const spots = map.spots.filter(s => !canSpot(map, CONFIG, m.id, s.id)), from = m.uid && hub.S.layout.items.find(o => o.uid === m.uid);
      $('placeText').textContent = m.uid ? 'Tap where you want it.' : spots.some(s => hub.S.layout.items.some(o => o.spot === s.id)) ? 'Tap a spot. What\'s there now goes to the back room. It\'s still yours.' : spots.length > 1 ? 'Tap a spot.' : !hub.S.layout.wide && d.spot === 'back' && hub.S.built.jukebox ? 'Tap the spot. The jukebox moves along.' : 'Tap the spot.';
      $('placeOk').style.display = 'none'; $('placeTurn').style.display = 'none';
      for (const s of spots) {
        const o = hub.S.layout.items.find(q => q.spot === s.id); if (from && from.spot === s.id) continue;
        const b = document.createElement('button'); b.className = 'slot' + (o ? ' swap' : ''); b.setAttribute('aria-label', s.name + (o ? ', ' + CONFIG.items[o.id].name + ' is there' : '')); b.innerHTML = '<span>' + (o ? '⇄' : '+') + '</span>';
        b.addEventListener('click', (e) => { e.stopPropagation(); if (m.uid) command(hub.S, 'move', m.uid, s.id); else if (m.fin) command(hub.S, 'stand', m.id, s.id, m.fin); else command(hub.S, 'stand', m.id, s.id); mode = null; sel = null; later(); });
        b.dataset.spot = s.id; slotsEl.appendChild(b);
      }
    } else {
      $('placeText').textContent = 'Tap a spot on the wall.';
      $('placeOk').style.display = 'none'; $('placeTurn').style.display = 'none';
      for (const s of map.wallSlots) {
        if (canHang(map, hub.S.layout, CONFIG, m.id, s.wall, s.at, m.uid)) continue;
        const b = document.createElement('button'); b.className = 'slot'; b.setAttribute('aria-label', 'Wall spot'); b.innerHTML = '<span>+</span>';
        b.addEventListener('click', (e) => { e.stopPropagation(); if (m.uid) command(hub.S, 'move', m.uid, s.wall, s.at); else if (m.fin) command(hub.S, 'hang', m.id, s.wall, s.at, m.fin); else command(hub.S, 'hang', m.id, s.wall, s.at); mode = null; sel = null; later(); });
        b.dataset.wall = s.wall; b.dataset.at = s.at; slotsEl.appendChild(b);
      }
    }
  }
  $('placeTurn').addEventListener('click', () => { if (mode && mode.kind === 'place') { mode.rot = mode.rot ? 0 : 1; showMode(); } });
  $('placeCancel').addEventListener('click', () => { mode = null; render(); });
  $('placeOk').addEventListener('click', () => {
    const m = mode; if (!m || m.kind !== 'place') return;
    if (m.uid) command(hub.S, 'move', m.uid, m.gx, m.gy, m.rot); else if (m.fin) command(hub.S, 'place', m.id, m.gx, m.gy, m.rot, m.fin); else command(hub.S, 'place', m.id, m.gx, m.gy, m.rot);
    mode = null; sel = null; later();
    /* the dog has moved in: straight to its page, to be asked its name */
    if (!m.uid && CONFIG.items[m.id].pet) setTimeout(() => { const o = hub.S.layout.items.find(q => q.id === m.id); if (o && open) openPiece(o.id, o.uid); }, 260);
  });
  $('placeSell').addEventListener('click', () => { if (mode && mode.uid) { command(hub.S, 'remove', mode.uid); mode = null; sel = null; later(); } });
  $('placeFin').addEventListener('click', () => { if (mode && mode.uid) openPiece(mode.id, mode.uid); });
  const api = {
    get open() { return open; },
    /* the camera steps round to dress the east wall only on the Furnish pages: a list of upgrades leaves the room as it is */
    front: () => open && groupOfTab(tab)[0] === 'furnish',
    pick,
    /* how many upgrades and levels the cash in hand buys right now: the numbers on the Build and Levels tabs */
    count() {
      const c = cash(), pads = liveMap(hub.S).pads, can = { build: 0, levels: 0 };
      for (const id of upgradeList(CONFIG)) { const u = CONFIG.economy.upgrades[id]; if (!pads[id] || hub.S.built[id] || (u.chapter || 1) > hub.S.chapter || c < u.cost) continue; if (u.unlock && needsOf(CONFIG, u.unlock, unlockInfo(CONFIG, played(hub.S), hub.S.built, hub.S.hires, hub.S.layout, hub.S.chapter, chapLive(), hub.S.flags)).some(x => !x.ok)) continue; can.build++; }
      for (const id in CONFIG.upgrade.pieces) { const d = CONFIG.upgrade.pieces[id]; if ((d.needs && !hub.S.built[d.needs]) || !lvAt(id) || levelBlock(CONFIG, hub.S.layout, hub.S.built, hub.S.chapter, id)) continue; if (c >= levelCost(CONFIG, id, pieceLevel(hub.S.layout, id))) can.levels++; }
      for (const b of tabs.children) { const n = can[b.dataset.top] || '', e = b.lastChild; if (e.textContent !== String(n)) { e.textContent = n; b.setAttribute('aria-label', b.children[1].textContent + (n && '. ' + n + ' you can buy')); } }
      { const b = tabs.querySelector('[data-top="menu"]'), w = !!labp && labp.waits(); if (b.classList.contains('due') !== w) { b.classList.toggle('due', w); b.setAttribute('aria-label', 'Menu' + (w ? '. Your drink needs you' : '')); } }
    },
    /* open the shop, on a page if one is named, and at a row if one is asked for */
    show(t, row) { lvPick = shopPick = null; loadNew();
      if (hub.S.phase === 'open' && (hub.S.player.task || {}).id === 'sign') command(hub.S, 'goto', hub.S.player.x, hub.S.player.y);   // on the way to open, and then not yet
      $('decoTop').firstChild.firstChild.textContent = hub.S.phase === 'open' ? 'Before you open' : 'After hours';
      hub.loadWard().then((w) => w.warm('tops', () => open)); if (t) { tab = t; lastPage[groupOfTab(t)[0]] = t; } dress(tab); if (staff) staff.home(); open = true; mode = null; sel = null; el.classList.add('on'); document.body.classList.add('decorating'); render();
      const r = row && list.querySelector(row); if (r) { const a = r.getBoundingClientRect(), l = list.getBoundingClientRect(); list.scrollTop += a.top - l.top - (l.height - a.height) / 2; r.classList.add('hit'); } },
    close() { open = false; mode = null; snap.stop(list); el.classList.remove('on', 'min'); $('placeBar').classList.remove('on'); slotsEl.innerHTML = ''; document.body.classList.remove('decorating'); lit(); },
    /* a tap on the floor while decorating: move the ghost, or pick up a placed piece */
    tap(at) {
      if (!open) return false;
      if (mode && mode.kind === 'place') {
        const d = CONFIG.items[mode.id], cw = mode.rot ? d.d : d.w, cd = mode.rot ? d.w : d.d;
        mode.gx = Math.round(at.x - cw / 2); mode.gy = Math.round(at.y - cd / 2); showMode(); return true;
      }
      const floorMap = liveMap(hub.S), hit = hub.S.layout.items.find(o => { const d = CONFIG.items[o.id], c = d && !o.wall ? placeOf(floorMap, d, o) : null; return !!c && at.x >= c.x0 && at.x < c.x0 + c.cw && at.y >= c.y0 && at.y < c.y0 + c.cd; });
      if (hit && hit.spot) { openPiece(hit.id, hit.uid); return true; }
      if (hit) { start(hit.id, hit.uid); mode.gx = hit.gx; mode.gy = hit.gy; mode.rot = hit.rot; showMode(); return true; }
      const map = liveMap(hub.S);
      const wp = hub.S.layout.items.filter(o => o.wall && CONFIG.items[o.id]).map(o => ({ o, d: o.wall === 'b' ? Math.abs(at.x - o.at) + Math.abs(at.y - 13.6) : Math.abs(at.y - o.at) + Math.abs(at.x - map.w) })).sort((a, b) => a.d - b.d)[0];
      if (wp && wp.d < 1.2) { mode = { kind: 'hang', id: wp.o.id, uid: wp.o.uid }; showMode(); return true; }
      return true;
    },
    ui() {
      if (!open) return { decorating: false };
      const m = mode;
      if (m && m.kind === 'place') return { decorating: true, grid: true, ghost: { it: { uid: -1, id: m.id, gx: m.gx, gy: m.gy, rot: m.rot, fin: m.fin || (m.uid && (hub.S.layout.items.find(o => o.uid === m.uid) || {}).fin) }, ok: !canPlace(liveMap(hub.S), hub.S.layout, CONFIG, m.id, m.gx, m.gy, m.rot, m.uid) } };
      return { decorating: true, grid: false, spots: tab === 'back' || !!m && m.kind === 'stand' };
    },
    slots() {
      if (!slotsEl.children.length) return;
      const map = liveMap(hub.S);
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
    hint() { return mode ? (mode.kind === 'place' ? 'Tap the floor to place it.' : mode.kind === 'stand' ? 'Pick a spot.' : 'Pick a wall spot.') : tab === 'build' || tab === 'levels' ? 'Tap one to see it in the room.' : 'Set up your pub.'; },
    mode: () => mode,
    render,
    /* somebody's own page: a tap on them in the room */
    person(role) { const see = () => { api.show('staff'); staff.see(role); list.scrollTop = 0; render(); }; if (staff) see(); else loadStaff().then(() => { if (shopOn() && !hub.homeOn) see(); }); },
    /* the hiring agent's list, opened by the agent reaching the bar */
    agent: () => { if (staff) staff.hire.agent(); else loadStaff(); }, loadStaff, loadPages, loadMenu, promoted: (f) => !!staff && staff.promoted(f), trained: (f) => !!staff && staff.trained(f), onStaff: () => open && tab === 'staff', went: (r) => staff ? staff.went(r) : '', staffIn: () => !!staff, restIn: () => !!staff && !!pages && !!board && !!labp,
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
/* A PHONE GIVES A TAP TO THE NEAREST BUTTON, even one the finger only came near. Beside a guest's bubble that took taps meant for the taps or the till behind
   it. So where the finger really was is kept, and when that is off the bubble the room is asked first. On the bubble, the bubble always has it */
let fingerX = 0, fingerY = 0, beside = false;   // where it went down, and that it was off the button it was given to
addEventListener('pointerdown', (e) => { fingerX = e.clientX; fingerY = e.clientY; const b = e.target.closest && e.target.closest('button'), r = b && b.getBoundingClientRect(); beside = !!r && !(fingerX >= r.left && fingerX <= r.right && fingerY >= r.top && fingerY <= r.bottom); }, true);
over.addEventListener('click', (e) => {
  if (!beside || !e.isTrusted || !e.detail) return; beside = false;
  const hit = pickAt(fingerX, fingerY, goalOf(hub.S, hub.ctx)); if (hit && hit.boxes) { e.stopPropagation(); e.preventDefault(); act(hit.id); }
}, true);
view.addEventListener('pointerup', (e) => {
  if (!downAt) return;
  const moved = Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y);
  downAt = null; hideCut();
  if (moved > 14 || hub.paused || panning) return;
  const at = renderer.unproject(e.clientX, e.clientY);
  lvPick = null; shopPick = null;   // a tap on the room puts the shop's card away
  if (deco.onStaff()) { const c = pickAt(e.clientX, e.clientY); if (c && c.crew) { deco.person(c.crew); return; } }
  if (deco.open && at && deco.tap(at)) return;
  touchedAt = performance.now(); asking = 0;
  /* a thing or a guest under the finger first (`pickAt`) */
  const hit = pickAt(e.clientX, e.clientY, goalOf(hub.S, hub.ctx));
  if (hit && hit.boxes) { act(hit.id); return; }
  if (hit && hit.crew) { sound.tick(); deco.person(hit.crew); return; }
  if (hit) { tapGuest(hit); return; }
  /* the dog: a scratch behind the ears. No command and no number: it lifts its head, and the tail goes */
  const dog = renderer.dog();
  if (dog) { renderer.project(dog[0], dog[1], 0.25, pt); if (Math.hypot(pt.x - e.clientX, pt.y - e.clientY) < 28) { renderer.pat(); sound.tail(); buzz(10); sparkle(over, pt.x, pt.y - 14, 5, 34); const d = hub.S.layout.items.find(o => CONFIG.items[o.id] && CONFIG.items[o.id].pet); if (d && d.called) floatAt(dog[0], dog[1], 0.8, d.called); return; } }
  if (at) { renderer.recenter(); command(hub.S, 'goto', Math.round(at.x * 10) / 10, Math.round(at.y * 10) / 10); }
});
/* the pointer on a computer: it names what it is over, and shows that it can be clicked */
view.addEventListener('pointermove', (e) => {
  if (e.pointerType !== 'mouse' || e.buttons) return; const h = hub.paused || rest || hub.homeOn || deco.open || renderer.povShown() ? null : pickAt(e.clientX, e.clientY);
  hover = h && h.boxes && h.seat == null ? h.id : null; view.style.cursor = h ? 'pointer' : '';
});
view.addEventListener('pointerleave', () => { hover = null; });
/* STEP AWAY from the tap: you stay at it while someone else waits on the same drink, so this walks you off it */
$('stepBack').addEventListener('click', () => command(hub.S, 'leave'));
$('mixBtn').addEventListener('click', () => command(hub.S, 'mix'));
$('picks').addEventListener('click', (e) => { const b = e.target.closest('[data-line]'); if (b && b.dataset.line !== hub.S.player.at) command(hub.S, 'line', b.dataset.line); });
$('well').addEventListener('click', (e) => { const b = e.target.closest('[data-ing]'); if (b) selIng = b.dataset.ing; });
const hold = $('hold');
/* a hold pours what is picked: the drink at a tap or a bottle, the ingredient at a recipe station */
const pourNow = () => { const d = CONFIG.drinks[hub.ctx.map.stations[hub.S.player.at].drink]; if (!d.recipe) command(hub.S, 'pour'); else if (selIng) command(hub.S, 'pour', selIng); else { const w = $('well'); w.classList.remove('nudge'); void w.offsetWidth; w.classList.add('nudge'); } };
const press = (e) => { e.preventDefault(); if (!hub.S.player.at) return; hold.classList.add('down'); try { hold.setPointerCapture(e.pointerId); } catch (_) {} pourNow(); };
const release = () => { if (!hold.classList.contains('down')) return; hold.classList.remove('down'); command(hub.S, 'stop'); };
hold.addEventListener('pointerdown', press);
hold.addEventListener('pointerup', release); hold.addEventListener('pointercancel', release); hold.addEventListener('lostpointercapture', release);
addEventListener('keydown', (e) => { if (e.code === 'Space' && !e.repeat && hub.S.player.at && !rest) { e.preventDefault(); hold.classList.add('down'); pourNow(); } });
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
  command(hub.S, 'steer', x, y);
}
/* what E reaches: the nearest station or patron within an arm's length or so */
function reach() {
  const P = hub.S.player, map = liveMap(hub.S), R = 1.1;
  let best = null, bd = R;
  for (const id in map.stations) {
    const st = map.stations[id];
    if (id === 'sign' && hub.S.phase !== 'open') continue;
    if (!stationOpen(hub.ctx, id) && id !== 'sign') continue;
    const d = Math.hypot(st.x - P.x, st.y - P.y);
    if (d < bd) { bd = d; best = { k: 'st', id }; }
  }
  for (const p of hub.S.patrons) {
    const busy = p.state === 'want' || p.state === 'ride' || p.state === 'trouble';
    if (!busy) continue;
    const at = hub.S.rules && p.state !== 'ride' ? standAt(hub.ctx, p) || [99, 99] : p.seat >= 0 ? hub.ctx.seats[p.seat].serve : [p.x, p.y];
    const d = Math.hypot(at[0] - P.x, at[1] - P.y);
    if (d < bd) { bd = d; best = { k: 'p', id: p.id, ride: p.state === 'ride' }; }
  }
  return best;
}
addEventListener('keydown', (e) => {
  if (rest || typing(e) || e.metaKey || e.ctrlKey || e.altKey) return;
  if (KEYS[e.code]) { e.preventDefault(); held.add(e.code); sendSteer(); return; }
  touchedAt = performance.now();
  /* a station by its number, the one on its sign: 1 is the taps */
  { const n = /^(?:Digit|Numpad)(\d)$/.exec(e.code), t = n && !e.repeat && !hub.S.player.at && !hub.paused && !hub.homeOn && things.find(o => o.key === +n[1]); if (t && live(t)) { e.preventDefault(); act(t.id); return; } }
  if ((e.code === 'KeyE' || e.code === 'Enter' && !(shopOn() && e.target.closest('button'))) && !e.repeat) {   // after close Enter presses the button you are on
    const t = reach(); if (!t) return;
    e.preventDefault();
    if (t.k === 'p' && choicer && choicer.tap(hub.S.patrons.find(p => p.id === t.id))) return;
    if (t.k === 'st') command(hub.S, 'use', 'st', t.id); else command(hub.S, 'use', 'p', t.id, t.ride ? 'cab' : null);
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
  const you = wearOpts(CONFIG, hub.S && hub.S.layout && hub.S.layout.me), face = { skin: you.skin, hairStyle: you.hair, bald: you.bald, hair: you.hairColor, body: you.body };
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
  hub.paused = true; document.body.classList.add('movie'); $('movie').classList.add('on');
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
  movie = null; hub.paused = false; document.body.classList.remove('movie'); $('movie').classList.remove('on'); $('mvCard').classList.remove('on');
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
$('openingBtn').addEventListener('click', () => { $('menu').classList.remove('on'); $('scrim').classList.remove('on'); hub.movieShown++; startMovie(); });

/* TWO BARS: the account's is behind this phone's. Nothing is swapped until the player picks. */
function showChoose(fromMenu) {
  const c = hub.store.conflict(), el = $('choose');
  if (!c) { el.classList.remove('on'); return; }
  const line = (b) => 'Night ' + b.night + ' · ' + money(b.cash) + (b.name ? ' · ' + b.name : '');
  const signed = !!hub.auth();
  $('choose').querySelector('h2').textContent = fromMenu ? 'An earlier pub' : 'Two pubs found';
  $('choose').querySelector('p').textContent = fromMenu ? 'This phone has an older pub that got further than this one.' : 'This phone has a pub your account doesn\'t. Which one do you want to keep?';
  $('chooseBtns').innerHTML = '<button class="btn" data-keep="mine"><span>' + (fromMenu ? 'Bring it back' : 'Keep this phone\'s pub') + '</span><small>' + line(c.mine) + '</small></button>' +
    '<button class="btn ghost" data-keep="server"><span>' + (fromMenu ? 'Keep the one I\'m playing' : signed ? 'Use my account\'s pub' : 'Keep the one I\'m playing') + '</span><small>' + line(c.server) + '</small></button>';
  endRest(); el.classList.add('on'); hub.paused = true;
}
$('olderBtn').addEventListener('click', () => { if (hub.store.offerOlder()) { $('menu').classList.remove('on'); $('scrim').classList.remove('on'); showChoose(true); } });
$('chooseBtns').addEventListener('click', async (e) => {
  const b = e.target.closest('[data-keep]'); if (!b) return;
  for (const x of $('chooseBtns').querySelectorAll('button')) x.disabled = true;
  await hub.needLab({ lab: 1 });   // either of them may have drinks of its own
  const got = await hub.store.choose(b.dataset.keep);
  if (!got) { for (const x of $('chooseBtns').querySelectorAll('button')) x.disabled = false; paintAcct('Couldn\'t reach your account. Try again in a minute.'); return; }
  $('choose').classList.remove('on'); hub.paused = false;
  hub.bar = got; begin(); restBack(); paintAcct();
});
/* ---------------------------------------------------------------- what main.js asks of it */
let gigSaid = -1;
/* a night has begun, or one was picked up again: what the last one left lying about is put away */
function reset() {
  christen(); nameDrinks();
  seen = 0; fxLater.length = 0; toasts.length = 0; toastOn = null; toastT = 0; $('won').classList.remove('on'); for (const f of hub.S.fx) seen = Math.max(seen, f.n);
  if (labp) labp.close(); if (choicer) choicer.close();
  closeCards(); endRest(); deco.close(); document.body.classList.remove('after');
  $('nightLabel').textContent = 'Night ' + hub.S.no;
  if (railer) railer.label(hub.ctx.map);
  thingsCtx = null; now = {}; asking = 0; touchedAt = performance.now();
  vis = null;
  if (movie && hub.bar.night > 1) endMovie();   // the account's bar came in, further on: no opening for it
}
/* the night ended and the next one is up */
function turned(chapterUp) {
  setTimeout(() => snap.warm(faces()), 1500);
  if (!chapterUp) { veil($('veil')); return; }
  banner(chapterUp, 3200); sound.cheer(); sound.goal(); buzz([14, 70, 14, 70, 20]); impact(90, 4); sparkle(document.body, innerWidth / 2, innerHeight * 0.36, 16, 130); setTimeout(() => sparkle(document.body, innerWidth / 2, innerHeight * 0.36, 12, 90), 350);
}
/* who the next cards will show: you, the regulars due tonight and tomorrow, and anyone who has applied */
function faces() {
  const S = hub.S, keys = [snap.personKey(ME_LOOK, wearOpts(CONFIG, S.layout.me))], due = new Set([S.no, S.no + 1].flatMap(n => dueOn(CONFIG, n, S.regs).map(d => d.id)));
  for (const id of due) keys.push(faceKey(id)); if (S.applicants) for (const c of S.applicants.list) keys.push(snap.personKey(c.look, {}));
  return keys;
  }
/* the shop's pages, asked for as you go in and waited for by nobody: the tabs are up at once, and one whose page is not here yet waits by itself */
const rests = () => { deco.loadStaff(); deco.loadPages(); deco.loadMenu(); loadLab(); loadBook(); loadChoice(); };
const wantsRest = () => hub.S.phase === 'after' || hub.S.phase === 'closed';
let jarOn = null;
/* each frame, before the room is drawn: what moves by itself, and what the renderer should know */
function before(dt) {
  stepVisit(dt); stepMovie(dt); stepRest(dt); stepToast(dt);
  const ui = deco.ui(); ui.spot = shopPick; ui.held = !!rest || hub.paused || hub.homeOn; ui.visitor = visitorUi(); ui.movie = movieUi(); ui.ing = selIng; ui.round = onRound; ui.things = things; ui.taps = taps; ui.glow = hub.homeOn || movie || deco.open || cardWas ? null : glowNow();
  if (labp && !hub.homeOn) Object.assign(ui, labp.ui(dt, ui)); if (inService()) ui.jar = null; jarOn = ui.jar || null;   // the drink in the works is put away while you serve
  return ui;
}
/* and after it. Whoever plays tonight is said once */
function after(gig) {
  const S = hub.S;
  if (gig && gig.doing() !== 'gone' && gigSaid !== S.no) { gigSaid = S.no; const e = S.event && CONFIG.events[S.event]; banner(S.show ? CONFIG.acts.who[S.show.id].name + (CONFIG.acts.who[S.show.id].many ? ' are' : ' is') + ' on tonight.' : e.host + ' has the questions.', 2400); }
  drawOverlays(); drawHud(); drawAsks(); drawStory(); drawSay(); deco.slots();
}
if (RAIL0) putRail(RAIL0);   // last: it measures the page, and that asks the shop
reset();
return {
  reset, turned, before, after, makeBot, endRest, chapLive, showChap, showResults, restBack, startMovie, endMovie, seenOpening, soundLabel, toast,
  /* the parts nobody opens in the first seconds are files of their own */
  loadRest: rests,
  /* walking in on the shop: its pages are wanted at once. On June with her list, only the one she opens: the rest come while she walks in */
  restIn: () => (!hub.S.lab || !!labp) && (!wantsRest() || deco.restIn() && !!choicer) && (!juneIn() || deco.staffIn()), needRest: () => Promise.all([hub.S.lab && loadLab(), juneIn() && deco.loadStaff(), ...(wantsRest() ? [deco.loadStaff(), deco.loadPages(), deco.loadMenu(), loadLab(), loadBook(), loadChoice()] : [])]),
  faces, showChoose,
  /* for the checks: what a tap at a spot on the screen would do, and everything that can be tapped with where it is */
  at: (x, y) => { const h = pickAt(x, y, goalOf(hub.S, hub.ctx)); return h ? h.boxes ? h.id : 'p' + h.id : null; },
  things: () => things.map(t => { const q = live(t) && touch.shape(t); if (!q) return null; midOf(q); const m = renderer.ppm(); return { id: t.id, k: now[t.id] ? now[t.id].k : 0, x: mid.x, y: mid.y, w: q.half[0] * 2 * m, h: q.half[1] * 2 * m }; }).filter(Boolean),
  jar: () => jarOn, hold: (now) => !!rest || now < hitUntil, resting: () => rest, visit: () => vis, movie: () => movie, deco,
};
}
