/* RING CHASERS: YOUR ACCOUNT. The site's own (arcade/auth.js, and its one sign in sheet), and the club kept on it as well as on the phone.
   Signed out, nothing in here does anything but draw one small key: no script is fetched and nothing is sent, until you tap it or have signed in on this phone before.

   THE PHONE IS THE TRUTH OF THE MOMENT. keep.js saves here first, and the account catches up behind it: when a practice, a game or a season is over, once a minute at most, and when the app is put away.
   THE ACCOUNT'S COPY is one slot of the site's shelf (ps_saves, through assets/cloudsave.js): { tag, trail, seed, h, card, run }. tag: a word of its own for each save. trail: the tags before it. card: what a list says of the club. run: the very text
   that is on the phone, so it comes back letter for letter.
   NOTHING IS WRITTEN OVER WITHOUT YOUR WORD. Before a save goes up the tag up there is read. If it is the one this phone wrote or took last, the new one follows it. If the one up there follows ours, and nothing was played here since, it comes down. Anything
   else is two clubs, and you pick (two()). ACCOUNT.decide is that rule and nothing else, and runs in node (tools/account.mjs).
   What this phone knows of it is rtr_cloud: { who, tag, seed, h, next, over, gone, mine }. next: a save that was sent and never answered, because the phone went dark. When it is the one up there, it was ours. over: a new club you started in place of the one up there. gone: the one you deleted. mine: [seed, account] of the club here.

   ACCOUNT.screen(page)   every page goes by here (show() in ui.js). It puts the key on the title and on your desk
   ACCOUNT.uid(), token(), client(), open()   for decades.js */
(function (root) {
const hash = t => { let a = 5381, b = 52711; for (let i = 0; i < t.length; i++) { const c = t.charCodeAt(i); a = Math.imul(a, 33) ^ c; b = Math.imul(b, 31) ^ c; } return (a >>> 0).toString(36) + (b >>> 0).toString(36); };
/* WHAT TO DO. here: { seed, h } or null. up: { tag, seed, h, trail } or null. c: what this phone knows. uid: who is signed in
   none: no club anywhere. same: nothing to do. push: send ours. take: bring theirs. drop: delete the one up there. ask: he picks. other: the club here is another account's */
function decide(here, up, c, uid) {
  const ours = c.who === uid, theirs = here && c.mine && c.mine[0] === here.seed && c.mine[1] !== uid;
  if (!up) return !here ? 'none' : theirs ? 'other' : 'push';
  if (ours && c.gone === up.tag) return here ? theirs ? 'ask' : 'push' : 'drop';
  if (!here) return 'take'; if (theirs) return 'ask'; if (here.h === up.h && here.seed === up.seed) return 'same';
  if (ours && c.tag === up.tag) return here.seed === c.seed ? here.h === c.h ? 'same' : 'push' : c.over === here.seed ? 'push' : 'ask';
  return ours && here.seed === c.seed && here.h === c.h && up.seed === here.seed && (up.trail || []).includes(c.tag) ? 'take' : 'ask';
}
const A = root.ACCOUNT = { decide, hash }; if (typeof module !== 'undefined') module.exports = A; if (!root.document || !root.UI) return;

const U = UI, K = PARTS, { X, open, on, shut, toast, season } = U, GAME = 'ringchasers', SLOT = 'club', NOTE = 'rtr_cloud', TRAIL = 60, REST = 4000, GAP = 60000, doc = document, app = doc.getElementById('app');
/* state: out, wait (asking), same, push (on its way), off (no answer), ask, other, new (the club up there is from a newer game than this page) */
let uid = null, name = null, state = 'out', up = null, asked = 0, busy = null, again = 0, timer = 0, sent = 0, at = '', later = 0, loads = null;
const note = () => KEEP.get(NOTE) || {}, learn = o => KEEP.set(NOTE, { ...note(), ...o }), here = () => { const q = KEEP.peek(); return q ? { ...q, h: hash(q.t), seed: q.r.seed } : null; };
const auth = () => root.RTG_AUTH, client = () => { try { return root.__RTG_SB__ || null; } catch (e) { return null; } }, token = () => { const a = auth(); return uid && a && a.token() || null; };
const slow = (p, ms) => Promise.race([Promise.resolve(p).catch(() => null), new Promise(r => setTimeout(r, ms || 12000, null))]), tag = () => Array.from(crypto.getRandomValues(new Uint8Array(6)), v => (v % 36).toString(36)).join('');

/* ---------- THE SCRIPTS OF THE ACCOUNT: the site's own, named in index.html (a template, so nothing loads by itself). Fetched once, in order, when somebody taps the key or has been signed in here */
const one = src => new Promise((yes, no) => { const s = doc.createElement('script'); s.src = src; s.onload = yes; s.onerror = () => { s.remove(); no(new Error(src)); }; doc.head.append(s); }), got = {};
const load = () => loads || (loads = (async () => { for (const s of doc.getElementById('acct').content.querySelectorAll('script')) { const f = s.getAttribute('src'); if (!got[f]) { await one(f); got[f] = 1; } } auth().onChange(heard); })().then(() => true, () => { loads = null; return false; }));
/* a session on this phone, or on the way back from Google or from a mail */
const known = () => { try { if (/access_token=|error_description=|[?&]code=/.test(location.hash + location.search)) return true; return Object.keys(localStorage).some(k => /^sb-.*auth(-token)?$/.test(k) && /access_token/.test(localStorage.getItem(k) || '')); } catch (e) { return false; } };
let first = null; const answered = new Promise(r => { first = r; });
function heard(s) { if (!s || !s.resolved) return; const was = uid; uid = s.signedIn && s.userId || null; name = uid && String(s.name || '').replace(/[^\w-]/g, '').slice(0, 24) || null; if (uid !== was) { up = null; asked = 0; later = 0; set(uid ? 'wait' : 'out'); if (uid) { /* the site's sheet asks for a name when it is quicker than the profile. He has one, so it may go */ if (name && root.RTGAuthUI) RTGAuthUI.close(); sync(); } if (root.DECADES) DECADES.who(); } else paint(); if (!uid) first(); }

/* ---------- UP AND DOWN ---------- */
/* what is up there, but for the run itself, which is large. undefined: no answer */
async function head() { const c = client(); if (!c) return; const r = await slow(c.from('ps_saves').select('progress,tag:payload->>tag,seed:payload->>seed,h:payload->>h,trail:payload->trail,card:payload->card').eq('game', GAME).eq('slot', SLOT).maybeSingle()); if (!r || r.error) return; return r.data ? { ...r.data, trail: Array.isArray(r.data.trail) ? r.data.trail : [] } : null; }
/* a club out of a card: one of the three, or made again by the maker, so nothing in it is taken on trust */
const clubIn = c => !c || typeof c !== 'object' ? X.CLUBS[0] : c.own ? MAKER.make(c) : X.CLUBS.find(q => q.mark === c.mark) || X.CLUBS[0];
const card = S => { const q = U.rec(S); return { club: S.club, y: S.year, n: S.n, W: q.W, L: q.L, t: S.titles || 0 }; }, trail = (...l) => [...new Set(l.flat().filter(Boolean))].slice(-TRAIL);
/* the title page, and nobody is choosing a new club on it: the only place where a club may change under you */
const door = () => { const p = U.page; return !U.S && p && p.classList.contains('title') && !p.querySelector('[data-same]') ? p : null; };
const sync = () => { if (busy) { again = 1; return busy; } clearTimeout(timer); timer = 0; return busy = step().catch(() => set('off')).then(() => { busy = null; first(); if (again) { again = 0; return sync(); } }); };
async function step(force) {
  if (!uid || !loads) return; const who = uid, q = await head(); if (uid !== who) return; asked = Date.now(); if (q === undefined) return set('off'); up = q; const sentOff = note(); if (up && sentOff.who === who && sentOff.next && sentOff.next.tag === up.tag) learn({ ...sentOff.next, next: null, over: null, gone: null }); const h = here(), c = note(), d = force || decide(h, up, c, uid);
  if (d === 'none' || d === 'same') { if (d === 'same') learn({ who, tag: up.tag, seed: h.seed, h: h.h, over: null, gone: null, mine: [h.seed, who] }); return set(d === 'none' ? 'none' : 'same'); }
  if (d === 'ask' || d === 'other') return set(d); if (d === 'drop') { const r = await RTG_SAVE.drop(GAME, SLOT); if (RTG_SAVE.offline) return set('off'); up = null; learn({ tag: null, gone: null }); return set('none', r); }
  if (d === 'take') { if (!door()) return set(h ? 'ask' : 'wait'); return take(); }
  set('push'); const T = tag(); learn({ ...(c.who === uid ? {} : { who, tag: null, seed: null, h: null, over: null, gone: null }), next: { tag: T, seed: h.seed, h: h.h } }); const r = await slow(RTG_SAVE.put(GAME, SLOT, { tag: T, trail: trail(up && up.trail, c.who === uid ? c.tag : null, up && up.tag), seed: h.seed, h: h.h, card: card(h.r), run: h.t }, (up ? +up.progress || 0 : 0) + 1), 20000); if (uid !== who) return; if (!r) return set('off'); if (!r.ok) { if (force) return set('ask'); again = 1; return; }
  sent = Date.now(); learn({ who, tag: T, seed: h.seed, h: h.h, next: null, over: null, gone: null, mine: [h.seed, who] }); up = { tag: T, seed: h.seed, h: h.h, progress: r.progress, trail: [], card: card(h.r) }; set('same');
}
/* can this page open that run? A newer one waits for a newer page. An older one is carried over the way ui.js does it, tried on a copy */
const opens = r => { if (!r || r.v > X.SAVE) return 'new'; if (r.v === X.SAVE) return ''; try { return X.convert(JSON.parse(JSON.stringify(r))) ? '' : 'old'; } catch (e) { return 'old'; } };
async function take(mine) {
  const who = uid, was = here(), r = await slow(RTG_SAVE.get(GAME, SLOT), 20000); if (uid !== who) return false; if (!r || !r.payload || !r.payload.run) { set('off'); return false; } const q = r.payload; let run = null; try { run = typeof q.run === 'string' ? JSON.parse(q.run) : q.run; } catch (e) { /* it does not open */ } const no = run ? opens(run) : 'old', now_ = here(); if (no) { set(no === 'new' ? 'new' : 'ask'); return false; }
  if (!mine && (!door() || (was && was.h) !== (now_ && now_.h))) { set('ask'); return false; }
  if (!KEEP.take(run)) { set('off'); return false; } const h = here(); learn({ who, tag: q.tag, seed: h.seed, h: h.h, over: null, gone: null, mine: [h.seed, who] }); up = { ...q, run: null, progress: r.progress }; set('same'); if (door()) U.title('none'); return true;
}
/* every save goes by here (keep.js). A step of the season is over: it goes up soon. Anything smaller waits for the next step, or for the app to be put away */
KEEP.heard = (k, S) => {
  if (k === 'half') { const c = note(), h = here(); if (uid && h && c.who === uid && c.over !== S.seed && (c.seed === h.seed || c.over === h.seed)) learn({ over: S.seed }); return; }
  if (k === 'gone') { const c = note(); if (uid && c.who === uid && c.tag) { learn({ gone: c.tag, over: null }); sync(); } return; }
  if (root.DECADES) DECADES.heard(S); if (!uid) return; const c = note(); if (!c.mine || c.mine[0] !== S.seed) learn({ mine: [S.seed, uid] });
  if (state === 'ask' || state === 'other' || state === 'new') return; const n = [S.seed, S.n, S.stretch, S.phase].join('.'); if (n !== at) { at = n; soon(); } };
const soon = () => { if (!timer) timer = setTimeout(sync, Math.max(REST, sent + GAP - Date.now())); }, behind = () => { const h = here(), c = note(); return !!h && (c.who !== uid || c.h !== h.h); };
doc.addEventListener('visibilitychange', () => { if (!uid) return; if (doc.visibilityState === 'hidden') { if (['same', 'push', 'off', 'none', 'wait'].includes(state) && behind()) sync(); } else if (state === 'off' || Date.now() - asked > GAP * 5) sync(); }); addEventListener('online', () => { if (uid && state === 'off') sync(); if (uid && root.DECADES) DECADES.who(); });

/* ---------- THE PAGES ---------- */
const SAY = { same: 'Your club is saved to your account.', push: 'Saving to your account.', wait: 'Checking your account.', off: 'No connection. Your club is saved on this phone.', none: 'Your next club is saved to your account.', ask: 'You have two saved clubs.', other: 'This club was saved to another account.', new: 'A newer game saved your club. Load this page again.' };
function set(s) { state = s; app.toggleAttribute('data-two', s === 'ask'); paint(); }
const face = '<i class="who" aria-hidden="true"></i>', LINE1 = 'Sign in to keep your club on every device.';
function paint() { for (const b of doc.querySelectorAll('.acct')) { b.dataset.at = !uid ? 'out' : state === 'ask' ? 'ask' : state === 'same' || state === 'push' || state === 'none' ? 'in' : 'off'; b.setAttribute('aria-label', uid ? `Your account${state === 'ask' ? '. Two saved clubs' : ''}` : 'Sign in'); } const l = doc.querySelector('.page:last-child .acl'); if (l) l.textContent = !uid ? known() ? '' : LINE1 : state === 'same' ? '' : SAY[state] || ''; const s = doc.getElementById('acs'); if (s) s.textContent = SAY[state]; }
/* the key: on the title, and on your desk */
A.screen = p => {
  const desk = p.querySelector('.dsk'), title = p.classList.contains('title'); if (title || desk) { const b = doc.createElement('button'); b.className = 'k acct'; b.innerHTML = face; b.onclick = () => { FXS.fx('tap'); A.open(); }; if (desk) p.querySelector('.bar').append(b); else { const d = doc.createElement('div'); d.className = 'acw'; d.innerHTML = '<p class="acl"></p>'; d.append(b); p.append(d); p.addEventListener('click', held, true); } paint(); if (title && uid && !busy && (state === 'wait' || state !== 'ask' && behind())) sync(); }
  if (root.DECADES) DECADES.screen(p); };
/* Keep going, and the account has not answered yet, or there are two clubs: first things first. It never holds you up for longer than HOLD */
const HOLD = 2500; let passed = 0; function held(e) {
  const b = e.target.closest('[data-cont]'); if (!b || passed) { passed = 0; return; } const go = () => { const n = U.page.querySelector('[data-cont]'); if (n) { passed = 1; n.click(); } };
  if (state === 'ask' && !later) { e.stopPropagation(); FXS.fx('tap'); return two(); } if (!known() || asked || navigator.onLine === false || !(state === 'wait' || !uid)) return;
  e.stopPropagation(); if (b.dataset.w) return; b.dataset.w = 1; const l = U.page.querySelector('.acl'); if (l) l.textContent = SAY.wait; slow(answered, HOLD).then(() => { asked = asked || 1; if (!door()) return; if (state === 'ask' && !later) two(); else go(); }); }
A.open = async () => {
  if (uid) return sheet(); if (!await load() || !root.RTGAuthUI) return toast('Accounts are offline. Your club is saved on this phone.', 4000); if (uid) return sheet(); RTGAuthUI.open('signin'); };
function sheet() {
  open(`<div class="scroll"><h2>${name || 'Your account'}</h2><p id="acs" role="status">${SAY[state]}</p>${state === 'ask' ? '<button class="k wide" data-two>Pick a club</button>' : state === 'other' ? '<button class="k wide" data-mv><span>Save it to yours<small>The other account keeps its copy</small></span></button>' : ''}<div class="keys">${name ? '' : '<button class="k" data-nm>Pick a username</button>'}<button class="k" data-dc>Leaderboard</button><button class="k" data-ac>Account</button></div></div>`, s => {
    on('[data-two]', () => { shut(); two(); }, s); on('[data-mv]', () => { shut(); learn({ mine: null }); sync(); }, s); on('[data-nm]', () => { shut(); RTGAuthUI.open('username'); }, s); on('[data-dc]', () => { shut(); DECADES.page(); }, s); on('[data-ac]', () => { shut(); RTGAuthUI.open('account'); }, s); }); }

/* TWO CLUBS: the one on this phone and the one on the account, side by side, and one question before the other is deleted */
function two() {
  const h = here(); if (!h || !up || !up.card) return sync(); const back = () => { if (U.S) U.gm('pop'); else U.title('pop'); }, L = [['phone', 'On this phone', card(h.r)], ['account', 'On your account', up.card]].map(([k, w, c]) => ({ k, w, cl: clubIn(c.club), y: +c.y || 0, n: +c.n || 1, W: +c.W || 0, L: +c.L || 0, t: +c.t || 0 }));
  const small = c => `${season(c.y)} · Season ${c.n} · ${c.W}-${c.L}`, won = c => c.t ? ` · ${c.t} ${c.t === 1 ? 'title' : 'titles'}` : '', full = c => `${c.cl.city} ${c.cl.name}`; U.flow(true);
  U.show('twoc', `${U.bar('Two saved clubs')}<div class="scroll"><p>Which one do you keep?</p>${L.map(c => `<button class="k tc" data-tk="${c.k}"><small>${c.w}</small>${MAKER.badge(c.cl, 84)}<b>${full(c)}</b><span>${small(c)}${won(c)}</span></button>`).join('')}</div><div class="foot"><button class="k" data-lt>Decide later<small>Plays the one on this phone</small></button></div>`, 'push'); LOGO.need(L.map(c => c.cl));
  on('[data-back]', back); on('[data-lt]', () => { later = 1; if (U.S) return back(); U.title('pop'); passed = 1; U.page.querySelector('[data-cont]').click(); });
  on('[data-tk]', d => { const [k, o] = L[0].k === d.tk ? L : [L[1], L[0]], row = (l, c, x) => [l, full(c), `${small(c)}${won(c)}.${x || ''}`, MAKER.badge(c.cl, 52)];
    U.sure({ ask: `Keep the club ${k.w.toLowerCase()}?`, rows: [row('You keep', k), row('You lose', o, ' All deleted.')], yes: 'Keep this one', bad: 1, fn: async () => {
      shut(); if (d.tk === 'phone') { if (busy) await busy; busy = step('push').catch(() => set('off')).then(() => { busy = null; }); await busy; toast(state === 'same' ? 'Saved to your account.' : 'No connection. Pick again later.'); return back(); }
      const S = U.S; U.free(); U.S = null; if (await take(1)) { U.title('pop'); toast('Your club is here.'); } else { U.S = S; toast(state === 'new' ? SAY.new : 'No connection. Pick again later.'); back(); } } }); }); }

Object.assign(A, { uid: () => uid, token, client, load, known, sync, two, state: () => state, name: () => name });
addEventListener('load', () => { if (known()) load().then(q => { if (!q) { set('off'); first(); } }); });
})(typeof window !== 'undefined' ? window : globalThis);
