/* RING CHASERS: THE FIRST SEASON. The people of the club show you around, one line at a time, when it matters. It is over when the season is.
   This game only: on the rest of the site no guide opens by itself. So it has an off switch (Settings on your desk, and a key on every tip), and somebody who has finished a season with any club starts with it off.
   A TIP is a small card on the club page (or the summer page) and a soft ring on the thing it means. It stops nobody: the page under it works. It is there until the thing is done, or Later, or No more tips. One at a time, never with a sheet, a person, a ticker or a moment that is landing. Then the ring goes on ahead, from page to page, until he is there.
   THE LIST is every item below that can still be done or is done. A key on the club page, and it opens by itself once when a new stretch starts, until he says Don't show again. After the season it is on your desk.
   ITEMS are in the order the season makes them possible. done(S) asks the run. Where the run keeps nothing (a page that was read), the page itself says so (did).
   S.gd   { on, did: { item: 1 }, no: { item: times he said Later }, saw: { item: times it came up }, nap: { item: 1, not again this stretch }, at: the stretch its counts are for, list: the last stretch the list opened in, shy: 1 the list does not open by itself any more, end }   in the save, so a phone that dies loses nothing
   rtr_guide   on the phone: some club here has finished a season
   GUIDE.screen(page)   every page goes by here (show() in ui.js), after the voices. GUIDE.keep(S)   every save. GUIDE.sheet(true)   the list as it opens by itself */
(function () {
const U = UI, K = PARTS, { X, open, on, shut, season } = U, app = document.getElementById('app'), FLAG = 'rtr_guide', Q = new URLSearchParams(location.search), off = Q.get('voices') === 'off' || Q.get('guide') === 'off';   // off: for the tools that look at something else
const HERE = '.page:last-child ', tab = k => `#tabs [data-tab="${k}"]:not([aria-current])`, OFFICE = tab('office'), KEY = '.page.home:last-child .foot [data-go]', plan = S => S.phase === 'plan', time = S => S.phase === 'over' ? 9 : S.stretch, spring = S => S.phase === 'over' || S.off, staff = S => Object.keys(X.JOBS).filter(j => S.staff[j]).length;
/* who: who says it. text: what. The owner is one of four, and each says it his own way. Where there is no scout yet, the coach says it. from: the stretch it comes up in by itself (none: only on the list). when: it can only be done then. tip: it can be done before, but it comes up by itself only then. shut: too late for it this season, and it leaves the list. go: what its key on the list does. way: what the ring is on, the nearest first */
const ITEMS = [
  { id: 'promise', who: 'owner', from: 0, when: plan, text: { patient: 'Promise the town one thing. Keep it, and there\'s a prize.', hasty: 'What do we promise the town? Keep it and there\'s a prize.', tight: 'Make the town a promise. Keep it and there\'s a prize.', stars: 'Make the town a promise! Keep it and there\'s a prize.' }, done: S => !!S.promise, shut: S => time(S) > 0, go: () => U.promise(), way: [KEY] },
  { id: 'practice', who: 'coach', from: 0, when: plan, text: 'Pick the drills. Running them makes us better.', done: S => S.lastP.length > 0, go: () => BOARD.schedule(), way: [KEY] },
  { id: 'roster', who: 'coach', from: 0, text: 'Meet your starters. Tap one, check his legs.', go: () => U.goTab('roster'), way: [tab('roster')] },
  { id: 'swap', who: 'coach', from: 1, text: 'You pick who starts. Tap two men to swap.', go: () => U.goTab('roster'), way: [HERE + '[data-main]', tab('roster')], shut: spring },
  { id: 'staff', who: 'owner', from: 0, tip: S => S.stretch > 0 || S.phase !== 'plan', text: { patient: 'You can hire one person this year. A trainer means fewer men hurt.', hasty: 'Who do we hire? A trainer means fewer men hurt.', tight: 'One hire a season, no more. A trainer means fewer men hurt.', stars: 'Hire somebody good! With a trainer, fewer men get hurt.' }, done: S => !!S.hired, go: () => U.staffPage('push'), way: [HERE + '[data-j="trainer"]', HERE + '[data-of="staff"]', OFFICE] },
  { id: 'call', who: 'coach', from: 0, when: S => S.phase === 'big', text: 'Big nights, I ask. You call the play.', go: () => U.goTab('club'), way: [KEY], shut: S => !!S.off },
  { id: 'sheet', who: 'coach', text: 'Play a big night. Then read the stat sheet.', shut: S => !!S.off },
  { id: 'money', who: 'owner', from: 1, text: { patient: 'Cash is what we have. The cap is for player pay.', hasty: 'Seen our money yet? Cash is ours, the cap is for player pay.', tight: 'Read the bills, I did twice. The cap is only for player pay.', stars: 'Cash pays for the lights! The cap is for player pay.' }, go: () => MONEY.page(), way: ['#bank'] },
  { id: 'arena', who: 'owner', from: 1, text: { patient: 'Build one piece of the arena. Every one does something for us.', hasty: 'Why wait? Build a piece of the arena, every one does something.', tight: 'Build a piece of the arena. Read what it does first.', stars: 'Build a piece of the arena! Every one does something.' }, go: () => U.arena('push'), way: [HERE + '[data-of="arena"]', OFFICE] },
  { id: 'schedule', who: 'coach', from: 1, tip: S => S.phase !== 'plan', text: 'Open the schedule. See who\'s next.', go: () => document.getElementById('rec').click(), way: ['#rec'] },
  { id: 'sign', who: 'owner', from: 2, text: { patient: 'Short a man? You can sign a free agent without a trade.', hasty: 'Need a man now? Sign a free agent, no trade needed.', tight: 'Need another man? A free agent costs pay, not a trade.', stars: 'Sign a free agent, no trade needed! Then tell me who.' }, done: S => S.roster.some(m => m.by === 'sign'), shut: spring, go: () => U.agents('push'), way: [HERE + '[data-of="agents"]', OFFICE] },
  { id: 'trade', who: 'owner', from: 2, when: plan, text: { patient: 'Hear one trade offer out. You can always say no.', hasty: 'Is somebody calling? Hear an offer out, you can say no.', tight: 'Hear a trade offer out. Listening is free.', stars: 'Hear a trade offer out! Saying no is fine too.' }, done: S => (S.moves || 0) > 0, shut: S => !X.tradeOpen(S), go: () => U.phone('push'), way: [HERE + '[data-of="phone"]', OFFICE] },
  { id: 'scout', who: 'scout', from: 3, text: { scout: 'Pick a rookie. I\'ll drive out and watch him myself.', coach: 'Scout a rookie before the draft. You\'ll know more.' }, done: S => !!S.trips && Object.keys(S.trips.m).length > 0, shut: S => FLOW.drafted(S) || !!S.off, go: () => CLASS.page('push'), way: [HERE + '[data-scout]', OFFICE] },
  { id: 'account', who: 'owner', from: 3, tip: S => S.phase !== 'plan', text: { patient: 'Sign in, and your club is kept. You can play on any phone.', hasty: 'Signed in yet? Then your club plays on any phone.', tight: 'Sign in and your club is saved. It costs nothing.', stars: 'Sign in and keep your club! Then play it on any phone.' }, done: () => !!ACCOUNT.uid(), go: () => U.gm('push'), way: [HERE + '.acct', '#top .crest'] },
  { id: 'kept', who: 'owner', text: { patient: 'Keep your promise. A broken one costs us fans.', hasty: 'Will you keep that promise? Break it and we lose fans.', tight: 'Keep your promise. Fans buy tickets, and breaking it costs us fans.', stars: 'Keep your promise! Break it and we lose fans.' }, done: S => !!(S.promise && S.promise.done), shut: S => !S.promise && time(S) > 0 },
  { id: 'draft', who: 'scout', text: { scout: 'I saw these kids play. Pick one on draft night.', coach: 'Draft night\'s coming. Pick a rookie.' }, done: S => !!(S.rookies || []).length, shut: S => !!S.off || FLOW.drafted(S) },
  { id: 'summer', who: 'owner', from: 0, when: S => !!S.off && MARKET.open(S), text: { patient: 'Free agents come in the summer. Make one man an offer.', hasty: 'Free agents come in the summer. Who gets our first offer?', tight: 'Free agents come in the summer. Make one a fair offer.', stars: 'Summer means free agents! Make somebody an offer.' }, done: S => !!S.off && !MARKET.open(S), go: () => FLOW.off('push'), way: [HERE + '[data-s="fa"]'] },
  { id: 'squad', who: 'coach', from: 0, tip: S => !!S.off, when: S => DEV.early(S) && S.roster.some(m => !DEV.no(S, m)), text: 'Send a young bench player to the Dev Squad. He grows faster.', done: S => S.roster.some(m => m.dev || m.dk) || DEV.chosen(S).length > 0, shut: S => !DEV.early(S) && time(S) < 9 && !S.off, go: () => U.dev('push'), way: [HERE + '[data-s="dev"]'] }];
const SUMMER = ['summer', 'squad'], G = S => S && S.gd, live = S => !!G(S) && !S.gd.end, did = (S, id) => +!!G(S).did[id], find = id => ITEMS.find(q => q.id === id);
/* it has been done, once and for all */
const mark = id => { const S = U.S; if (live(S) && !S.gd.did[id]) { S.gd.did[id] = 1; if (S.phase) U.keep(); } };
/* the run is asked at every save. A season that is over ends it, and the phone remembers */
function keep(S) {
  if (!S || !S.phase || S.phase === 'expand' || !S.club) return; if (S.n > 1 && !KEEP.get(FLAG)) KEEP.set(FLAG, 1);
  if (!S.gd) { if (S.n !== 1) return; S.gd = { on: KEEP.get(FLAG) ? 0 : 1, did: {}, no: {}, saw: {}, at: 0, list: S.stretch, end: 0 }; }
  const g = S.gd; if (g.end) return; for (const q of ITEMS) if (!g.did[q.id] && q.done && q.done(S)) g.did[q.id] = 1; if (S.here && S.here.log && S.here.log.some(e => e != null)) g.did.call = 1;
  if (S.n > 1 && !S.off) g.end = 1;
}
/* what is on the list: what is done, and what there is still time for */
const list = S => ITEMS.filter(q => did(S, q.id) || !S.gd.end && !(q.shut && q.shut(S))), count = S => { const L = list(S); return [L.filter(q => did(S, q.id)).length, L.length]; };
const says = (S, q) => { const w = q.who === 'owner' ? 'owner' : q.who === 'scout' && S.staff.scouts ? 'scout' : 'coach'; return { who: w, by: w === 'owner' ? VOICES.owner(S).n : w === 'scout' ? S.staff.scouts.n : S.coach, text: q.text[w === 'owner' ? VOICES.owner(S).t : w] || q.text }; };

/* ---------- THE RING: on the nearest thing on the way that can be seen. Never on a sheet: there he is in the middle of something ---------- */
let way = null, ring = null, tip = null, page = null, t0 = 0, spent = null;
const seen = e => { const r = e.getBoundingClientRect(); return r.width > 4 && r.height > 4 && getComputedStyle(e).visibility !== 'hidden'; }, front = () => document.querySelector('.vx,.vx-tick,#sheet.on,.idx,.page:last-child [data-pace],.toast');
const aim = q => { for (const s of (q && q.way) || []) { const e = document.querySelector(s); if (e && !e.disabled && seen(e)) return e; } return null; };
function follow() {
  const S = U.S, e = way && live(S) && !document.querySelector('#sheet.on,.vx') && aim(way); if (!e) { if (ring) ring.remove(); ring = null; if (way) setTimeout(() => requestAnimationFrame(follow), 120); return; }
  if (!ring) { ring = document.createElement('i'); ring.className = 'gd-ring'; ring.setAttribute('aria-hidden', 'true'); app.append(ring); } if (ring.to !== e) { ring.to = e; const s = e.closest('.scroll'); if (s) { const a = e.getBoundingClientRect(), b = s.getBoundingClientRect(); if (a.bottom > b.bottom || a.top < b.top) e.scrollIntoView({ block: 'center' }); } }
  const r = e.getBoundingClientRect(), a = app.getBoundingClientRect(), s = e.closest('.scroll'), b = s && s.getBoundingClientRect(); ring.hidden = !!b && (r.top > b.bottom - 20 || r.bottom < b.top + 20); ring.style.cssText = `left:${r.left - a.left - 5}px;top:${r.top - a.top - 5}px;width:${r.width + 10}px;height:${r.height + 10}px`; requestAnimationFrame(follow);
}
const point = q => { const was = way; way = q; if (q && !was) requestAnimationFrame(follow); };

/* ---------- A TIP ---------- */
/* where the card goes: the place down the page where it is over the least. Never on what it points at, nor on the key at the bottom */
function place(b, e) {
  const A = app.getBoundingClientRect(), v = document.getElementById('view').getBoundingClientRect(), h = b.offsetHeight, x0 = b.offsetLeft, x1 = x0 + b.offsetWidth, box = e => { const r = e.getBoundingClientRect(); return [r.left - A.left, r.top - A.top, r.right - A.left, r.bottom - A.top]; }, L = [[box(e).map((n, i) => n + (i < 2 ? -8 : 8)), 1e4], ...[...page.querySelectorAll('.foot')].map(f => [box(f), 1e4]), ...[...page.querySelectorAll('button,a')].map(f => [box(f), 6]), ...[...page.querySelectorAll('.mat,h2')].map(f => [box(f), 1])]; let best = null;
  for (let y = v.top - A.top + 8; y + h <= v.bottom - A.top - 6; y += 4) { const c = L.reduce((n, [r, w]) => n + w * Math.max(0, Math.min(x1, r[2]) - Math.max(x0, r[0])) * Math.max(0, Math.min(y + h, r[3]) - Math.max(y, r[1])), 0); if (!best || c < best[0]) best = [c, y]; } if (best) b.style.top = best[1] + 'px';
}
function drop() { if (tip) tip.b.remove(); tip = null; }
function show(q, e) {
  const S = U.S, g = S.gd, s = says(S, q), P = VOICES.person(s), b = document.createElement('section'); g.saw[q.id] = (g.saw[q.id] || 0) + 1; spent = page; b.className = 'gd-tip mat'; b.setAttribute('role', 'note'); b.setAttribute('aria-label', `${P.name}, ${P.role}`);
  b.innerHTML = `<div class="gd-say"><span class="pp">${U.pic(VOICES.head(s, 48), 48)}</span><p><small>${P.name}</small>${s.text}</p></div><div class="gd-keys"><button class="k" data-gn>No more tips</button><button class="k" data-gz>Later</button></div>`; app.append(b); U.fill(); tip = { b, q }; place(b, e); FXS.fx('pop'); point(q);
  on('[data-gz]', () => { FXS.fx('tap'); g.no[q.id] = (g.no[q.id] || 0) + 1; (g.nap = g.nap || {})[q.id] = 1; U.keep(); drop(); point(null); }, b); on('[data-gn]', () => { FXS.fx('tap'); set(0); U.toast('No more tips. The list is still here.'); }, b); U.keep();
}
/* Later: not before the next stretch, and after two of those only on the list. Three times passed by is a Later too */
const due = S => { const g = S.gd, t = S.stretch; if (!g.on) return null; if (g.at !== t) { g.at = t; g.saw = {}; g.nap = {}; } return ITEMS.find(q => (!S.off || SUMMER.includes(q.id)) && q.from != null && t >= q.from && !did(S, q.id) && !(q.shut && q.shut(S)) && (!q.when || q.when(S)) && (!q.tip || q.tip(S)) && (g.no[q.id] || 0) < 2 && !(g.nap && g.nap[q.id]) && (g.saw[q.id] || 0) < 3); };
const set = v => { const S = U.S; if (!live(S)) return; S.gd.on = v ? 1 : 0; if (!v) { drop(); point(null); } U.keep(); };

/* ---------- THE LIST ---------- */
/* own: true when it opened by itself. Then it has the key that stops that, for good in this run. It stands at the top on the left: far from the X and from Close */
function sheet(own) {
  const S = U.S; keep(S); if (!G(S)) return; /* what there is still to do comes first */ const L = list(S).sort((a, b) => did(S, a.id) - did(S, b.id)), [n, all] = count(S); S.gd.list = S.stretch; drop(); point(null); U.keep();
  open(`<div class="scroll"><h2>Your first season</h2><p>${n} of ${all} done.</p>${own === true && live(S) ? '<button class="k gd-shy" data-gs>Don\'t show again</button>' : ''}<div class="gd-list">${L.map(q => { const ok = did(S, q.id), s = says(S, q), to = !ok && q.go && !S.gd.end && (!q.when || q.when(S)) && !(S.off && !SUMMER.includes(q.id)), t = to ? 'button' : 'div'; return `<${t} class="${to ? 'k quiet ' : ''}gd-row${ok ? ' ok' : ''}" ${to ? `data-g="${q.id}"` : ''}><span class="pp">${U.pic(VOICES.head(s, 40), 40)}</span><span>${s.text}</span>${ok ? `<i class="gd-ok" aria-label="Done">${K.ic('check', 1)}</i>` : to ? K.ic('next', .9) : ''}</${t}>`; }).join('')}</div></div><div class="foot">${K.go('Close', '', '', 'data-ok')}</div>`, s => { on('[data-ok]', shut, s); on('[data-gs]', () => { FXS.fx('tap'); S.gd.shy = 1; U.keep(); shut(); U.toast('It\'s under Guide on the club page.'); }, s); on('[data-g]', d => { const q = find(d.g); shut(); point(q); q.go(); }, s); }, null, 'tall gd');
}
/* the key on the club page, under the one that holds what they said */
const key = p => { const S = U.S, [n, all] = count(S), b = document.createElement('button'); b.className = 'k gd-key'; b.innerHTML = `<small>Guide</small><b>${n}/${all}</b>`; b.setAttribute('aria-label', `Guide to your first season. ${n} of ${all} done`); b.onclick = () => { FXS.fx('tap'); sheet(); }; p.querySelector('.mid').append(b); };
/* on your desk: the switch while it lasts, and the list for good */
const door = () => G(U.S) ? '<button class="k quiet wide" data-gl>Your first season</button>' : '', knob = () => live(U.S) ? `<button class="k quiet place" data-gt role="switch" aria-checked="${!!U.S.gd.on}"><span>First season tips</span><span class="sw ${U.S.gd.on ? 'on' : ''}"></span></button>${/* with the tips off it does not open by itself either */ U.S.gd.on ? `<button class="k quiet place" data-gw role="switch" aria-checked="${!U.S.gd.shy}"><span>Guide opens by itself</span><span class="sw ${U.S.gd.shy ? '' : 'on'}"></span></button>` : ''}` : '', wire = (again, s) => { on('[data-gl]', sheet, s); on('[data-gt]', () => { set(!U.S.gd.on); again(); }, s); on('[data-gw]', () => { U.S.gd.shy = U.S.gd.shy ? 0 : 1; U.keep(); again(); }, s); };

/* the last word of the owner, when the season is over (the trigger is in voices.js) */
window.VOICE_LINES['o.guide'] = { all: ['You\'ve seen a whole year of it. The {club} are all yours now.', 'One full season. You know this job now, so no more tips.', 'That\'s a year. From here, nobody tells you how to run the {club}.'], patient: ['One full year. You know this job now, and the {club} have roots.'], hasty: ['You know the job now. What\'s next for the {club}?'], tight: ['A full year, and every bill is read. No more tips from me.'], stars: ['A whole year! I told everyone at dinner the {club} are yours.'] };

/* ---------- WHEN ---------- */
const room = p => p.classList.contains('home') && !p.classList.contains('first') || p.classList.contains('ofs');
function screen(p) {
  page = p; t0 = performance.now(); drop(); const S = U.S; if (off || !S || !S.phase || S.phase === 'expand') return point(null); keep(S); if (!live(S)) return point(null);
  const C = p.classList; if (C.contains('ros')) mark('roster'); if (C.contains('mny')) mark('money'); if (way && did(S, way.id)) point(null); if (C.contains('home') && !C.contains('first')) { point(null); key(p); }
}
/* NOTHING COMES UP UNDER A FINGER: while one is down, or just was, the page stays as it is. A list over the key he was pressing took his tap, and sent him somewhere else */
let held = false; addEventListener('pointerdown', () => { held = true; }, true); for (const k of ['pointerup', 'pointercancel']) addEventListener(k, () => { held = false; t0 = Math.max(t0, performance.now()); }, true);
/* looked at a few times a second, and only where there is room for it */
setInterval(() => {
  const S = U.S; if (off || !page || !page.isConnected || U.page !== page || !live(S)) return; if (page.matches('.lge.sked')) mark('schedule'); if (way && did(S, way.id)) { drop(); point(null); } if (tip) { if (front() && !document.querySelector('.toast')) drop(); return; }
  if (spent === page || !room(page) || front() || held || performance.now() - t0 < 700 / U.base) return; const g = S.gd;
  if (page.classList.contains('home') && S.phase === 'plan' && S.stretch > g.list && g.on && !g.shy) { const [n, all] = count(S); g.list = S.stretch; spent = page; if (n < all) { sheet(true); /* it came by itself: a tap already on its way was meant for the page */ return U.still(450, 0); } }
  const q = due(S), e = q && aim(q); if (e) show(q, e);
}, 200);
/* what the run does not keep: two men who traded places, a piece of the arena, an offer that was heard, a stat sheet that was read */
const after = (o, f, id, ok) => { const was = o[f]; o[f] = function (...a) { const r = was.apply(this, a); if (a[0] === U.S || !ok) { if (!ok || ok(r, a)) mark(id); } return r; }; };
after(X, 'move', 'swap', r => !r); after(X, 'upgrade', 'arena', (r, a) => r && a[1] !== 'gym'); after(TRADES, 'ask', 'trade'); after(BOX, 'sheet', 'sheet');
/* a tip is on its way: the small line along the top waits in the log */ const soon = S => !off && live(S) && !!due(S);
window.GUIDE = { ITEMS, soon, screen, keep, list, count, sheet, door, knob, wire, set, due, live, get tip() { return tip; }, get way() { return way; } };
})();
