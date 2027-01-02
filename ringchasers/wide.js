/* RING CHASERS: EVERY SCREEN. The layouts are in wide.css. Here is what css cannot do: the way back out of a page, by the phone's own Back.
   Nothing here knows what a page is about. It closes, it goes back, and it never decides anything for the player */
(() => {
const U = UI, app = document.getElementById('app'), $ = s => document.querySelector(s);

/* ---------- BACK. A phone's Back key and its swipe do what the arrow on the page does: the sheet closes, the page goes back, the room goes home.
   Where there is nowhere to go back to it says so, and only a second Back leaves. What was played is saved as it happens (keep.js), so leaving loses nothing.
   One entry of ours lies on top of the browser's pile. Back takes it off, and the next tap lays it there again ---------- */
const lay = () => { if (!history.state || history.state.rc !== 1) try { history.pushState({ rc: 1 }, ''); } catch (e) { /* a page inside a page that may not: Back stays the browser's */ } };
/* what Back does now. false: nowhere to go */
function back() {
  const vx = $('.vx:not(.vx-off)'), page = U.page, on = app.dataset.nav === 'on', key = page && page.querySelector('[data-back]');
  if ($('#sheet.on')) U.dismiss(); else if (vx) { if (!vx.matches('.vx-asks')) vx.click(); }
  else if (key && !key.disabled) key.click();
  else if (on && !$('#tabs [data-tab=club][aria-current]')) U.goTab('club'); else return false;
  return true;
}
let out = 0;
addEventListener('popstate', () => { if (history.state && history.state.rc === 1) return; if (back()) { out = 0; return lay(); } if (!out) U.toast('Go back once more to leave.'); out = 1; });
addEventListener('pointerdown', () => { out = 0; lay(); }, true); lay();

/* ---------- WHICH SCREEN THIS IS. desk: three parts, a rail, the middle and a column. tab: a tablet held upright. Nothing: a phone. wide.css does the rest ---------- */
const root = document.documentElement, SPOTS = false; /* true draws a faint line round the saved spots, to look at them */
/* flat: a phone on its side. Practice and a night use the width (the scene, and the column beside it). Every other page asks for the phone upright, and is still there when it is */
const flat = () => innerWidth >= 560 && innerWidth > innerHeight && innerHeight < 500 && Math.min(screen.width, screen.height) < 600;
const kind = () => { const w = innerWidth, h = innerHeight; return flat() || w >= 960 && h >= 500 && w > h ? 'desk' : w >= 700 && h >= 600 ? 'tab' : ''; };
let now = '';
const typing = () => { const a = document.activeElement; return a && /^(INPUT|SELECT|TEXTAREA)$/.test(a.tagName); }; /* the keyboard is up: the window is short, and the screen is what it was */
const set = () => { if (now !== undefined && typing()) return; now = kind(); root.toggleAttribute('data-flat', flat()); if (now) root.dataset.w = now; else delete root.dataset.w; }; set();
/* THE WINDOW CHANGED, or the tablet was turned. The layout follows at once. A page with a scene on it is drawn again from what is saved, just as when the game is opened (FLOW.resume), so a night goes on from the same moment.
   Not under an open sheet: that waits until it is closed. A phone's own bars coming and going change only the height, and nothing is drawn again for them */
let late = 0, was = [innerWidth, now]; const turned = () => { clearTimeout(late); late = setTimeout(() => { if (now === was[1] && (innerWidth === was[0] || !now)) { was[0] = innerWidth; return; } /* a phone a little wider is the same page */ if (typing() || $('#sheet.on,.vx:not(.vx-off)')) return turned(); set(); was = [innerWidth, now]; const p = U.page; if (U.S && p && !p.matches('.title,.eras,.ourc,.mkp') && U.S.roster && U.S.phase !== 'expand') FLOW.resume(); }, 260); };
addEventListener('resize', () => { set(); dress(U.page); turned(); }); if (SPOTS) root.dataset.spots = 1;

/* ---------- THE KEYBOARD. 1 to 5 are the rooms, and the cards of a decision in a game. Enter is the orange key, or whatever is in focus. Escape closes a sheet, and goes back where there is none (ui.js closes it).
   Up and down walk the rooms when one of them has the focus. Tab stays inside an open sheet, and closing it gives the focus back to what opened it ---------- */
const sheet = $('#sheet'), KEYS = 'button:not(:disabled):not([tabindex="-1"]),input,select,a[href]', seen = e => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden'; let from = null; sheet.tabIndex = -1;
new MutationObserver(() => { const on = sheet.classList.contains('on'), a = document.activeElement; if (on && !sheet.contains(a)) { if (a && a !== document.body) from = a; sheet.focus({ preventScroll: true }); } else if (!on && sheet.contains(a)) { a.blur(); } if (!on && from) { if (from.isConnected) from.focus({ preventScroll: true }); from = null; } }).observe(sheet, { attributes: true, attributeFilter: ['class'] });
/* ui.js hears Escape first and closes the sheet: that one Escape does not leave the page too */
let open_ = false; addEventListener('keydown', () => { open_ = sheet.classList.contains('on'); }, true);
addEventListener('keydown', e => {
  if (e.altKey || e.ctrlKey || e.metaKey) return; const a = document.activeElement, free = !a || a === document.body || a === sheet, type = a && /^(INPUT|SELECT|TEXTAREA)$/.test(a.tagName), on = sheet.classList.contains('on'), vx = $('.vx:not(.vx-off)'), p = U.page, hit = q => { if (!q || q.disabled || e.repeat) return; e.preventDefault(); q.click(); };
  if (e.key === 'Tab' && on) { const l = [...sheet.querySelectorAll(KEYS)].filter(seen), i = l.indexOf(a), n = e.shiftKey ? i <= 0 ? l.length - 1 : i - 1 : i < 0 || i === l.length - 1 ? 0 : i + 1; if (l.length) { e.preventDefault(); l[n].focus(); } return; }
  if (type) return; if (vx) { if (e.key === 'Enter' && free || e.key === ' ' && free || e.key === 'Escape') { if (!vx.matches('.vx-asks')) return hit(vx); const k = vx.querySelector('[data-vx]'); if (k && e.key !== 'Escape') { e.preventDefault(); k.focus(); } } return; }
  if (e.key === 'Enter' && free) return hit((on ? sheet : p).querySelector('.go:not([hidden]):not(:disabled)')); if (on || open_ || !p) return;
  if (e.key === 'Escape') return hit(p.querySelector('[data-back]'));
  const n = +e.key; if (n) { const c = [...p.querySelectorAll('.pcall:not([hidden]) [data-w]')]; return hit(c.length ? c[n - 1] : app.dataset.nav === 'on' && !app.matches('.full') && $(`#tabs button:nth-child(${n})`)); }
  const t = a && a.closest('#tabs button'), d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]; if (t && d) { const l = [...$('#tabs').children], i = (l.indexOf(t) + d + l.length) % l.length; hit(l[i]); const k = $('#tabs').children[i]; if (k) k.focus(); }
});
/* a wheel turns a strip that goes sideways, and a list that is under it stays where it is */
addEventListener('wheel', e => { const r = e.target.closest && e.target.closest('.roll,.pros'); if (!r || r.scrollWidth <= r.clientWidth + 2 || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return; r.scrollLeft += e.deltaY; e.preventDefault(); }, { passive: false });

/* ---------- HOW LARGE A PICTURE PIXEL IS. Always a whole number of the screen's own. A wide scene is drawn larger only when it still shows as much as a phone does, and otherwise it shows more.
   Behind it lie at most three drawn pixels to a picture pixel: more could not be told apart, and a big sharp screen would fill the memory with it ---------- */
/* fine: the largest whole part of a picture's pixel, three at most. Five and seven have none, so up says which way to step off them */
const fit = (w, h, k, minW, minH, up) => { const d = devicePixelRatio || 1; let n = Math.max(1, Math.round(Math.max(k, Math.floor(Math.min(w / minW, h / minH) * d) / d) * d)); while (n > 4 && n % 2 && n % 3) n += up ? 1 : -1; return { k: n / d, fine: n % 3 === 0 ? 3 : n % 2 ? 1 : 2 }; };
const stage_ = COURT.stage; COURT.stage = (el, k) => {
  if (!now || !el || !el.matches('.st')) return stage_(el, k); const q = fit(el.clientWidth, el.clientHeight, k, el.closest('.scn') ? 400 : 430 / k, (el.matches('.dim') ? 480 : 300) / k), s = stage_(el, k), e = s.el;
  s.size = () => { s.k = q.k; s.fine = s.g.fine = q.fine; s.W = Math.ceil(el.clientWidth / q.k - .01); s.H = Math.ceil(el.clientHeight / q.k - .01); e.width = s.W * q.fine; e.height = s.H * q.fine; e.style.cssText = `width:${s.W * q.k}px;height:${s.H * q.k}px;display:block;image-rendering:pixelated`; s.g.imageSmoothingEnabled = false; s.at(0, 0); };
  s.size(); return s;
};
/* the arena is painted as wide as its hall is (court.js). On a wider floor it stands in the middle, and the club's own color is beside it */
const HALL = 720, arena_ = COURT.arena; COURT.arena = (st, ...a) => { if (now && st.W > HALL) { st.W = HALL; const e = st.el; e.width = HALL * st.fine; e.style.width = HALL * st.k + 'px'; e.style.margin = '0 auto'; st.g.imageSmoothingEnabled = false; st.at(0, 0); e.parentNode.classList.add('boxed'); } return arena_(st, ...a); };

/* ---------- THE COLUMN on the right of a page, and the name on the rail ---------- */
const top = $('#top'), view = $('#view');
function dress(p) {
  const S = U.S, c = S && S.club; if (c && top.dataset.club !== c.name) top.dataset.club = c.name; if (now !== 'desk' || !p || p.querySelector('.wside')) return;
  /* your five, on a page that has nothing of its own for the column. Only to read */
  const five = c && S.roster && !p.matches('.home,.mkp,.ros,.sch,.dr,.live,.eve') && !app.matches('.full') && SIM.five(S).length === 5 && SIM.five(S).every(m => m) ? `<div class="side5"><h3>Your five</h3>${SIM.five(S).map((m, k) => `<div><u>${SIM.SPOTS[k]}</u><span>${U.name(m)}</span><b>${m.o}</b>${U.legs(m)}</div>`).join('')}</div>` : '';
  const e = document.createElement('aside'); e.className = 'wside'; e.innerHTML = '<div class="wmark"></div><div class="saved saved-side" data-ad="side 300x250" aria-hidden="true"></div>' + five; p.prepend(e);
  /* the day's drills, in order, and the one that is on */
  if (p.matches('.prc') && U.P && U.P.steps) { const d = document.createElement('div'), K = PARTS; d.className = 'day5'; d.innerHTML = `<h3>Today</h3>${U.P.steps.map(s => `<div>${K.tile(s.id, 30)}<span>${BOOK.D[s.id].n}</span></div>`).join('')}`; e.append(d); const k1 = p.querySelector('#k1'), mark = () => { const n = +(/^Drill (\d+)/.exec(k1.textContent) || [])[1]; if (n) [...d.children].slice(1).forEach((r, i) => { r.className = i + 1 < n ? 'done' : i + 1 === n ? 'on' : ''; }); }; new MutationObserver(mark).observe(k1, { childList: true, characterData: true, subtree: true }); mark(); }
  if (c) { const m = PARTS.crest(c, 190); e.firstChild.append(U.put ? U.put(e.firstChild, m, 190) : m); }
}
/* the two spots that are not on a page: under the rooms of a rail, and under everything on an upright tablet */
for (const [k, n] of [['rail', 'rail 160x600'], ['base', 'base 728x90']]) { const e = document.createElement('div'); e.className = 'saved saved-' + k; e.dataset.ad = n; e.setAttribute('aria-hidden', 'true'); app.append(e); }
{ const e = document.createElement('div'); e.className = 'turn'; e.setAttribute('role', 'status'); e.innerHTML = '<i></i><h2>Turn your phone upright</h2>'; app.append(e); }
/* dressed the moment it is asked for, or else as soon as the page is there */
new MutationObserver(() => dress(U.page)).observe(view, { childList: true });

/* the town: as near as it is on a phone, and never so far off that its picture (home.js) runs out */
const town = (w, h) => { if (!now) return null; const d = devicePixelRatio || 1, least = Math.max(w / 716, h / 816), k = Math.max(1, Math.floor(Math.min(w / 372, h / 392) * d) / d, Math.ceil(least * d) / d), q = fit(w, h, k, 1e9, 1e9, 1); return q; };

/* THE STAT SHEET BESIDE THE GAME, always up to what has been seen (box.js). It is written again when the panel over it is. rows: one side's men */
const night = (p, panel, rows) => { dress(p); const draw = panel.draw, e = p.querySelector('.wside'); if (!e) return panel; const d = document.createElement('div'); d.className = 'live2'; e.append(d); panel.draw = fresh => { draw.call(panel, fresh); d.innerHTML = [0, 1].map(i => `<div class="bx2">${rows(i)}</div>`).join(''); }; return panel; };

/* how wide the middle of a page is, for a page that draws its own pictures to fit. 0 on a phone */
const room = () => now === 'desk' ? Math.min(900, view.clientWidth - 324 - 44) : now ? Math.min(660, view.clientWidth - 48) : 0;

window.WIDE = { back, room, night, fit, town, kind: () => now };
})();
