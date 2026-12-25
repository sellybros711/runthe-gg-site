/* Run The Pub: the living bar, on the page. What a guest does with a drink in their hand, how the cast and everybody's poses get into the room, your
 * crew's strip and the bell. `play.js` asks for it, so it is never part of the home's first load. All of it is drawing or a button: the rules are in `sim.js`.
 *
 * `cast.js` comes with it, so by the time anybody can be let in, every stranger has their own face (nobody is ever seen as somebody else first).
 * `castArt(id)` is the one place that asks who a stranger is, and `createTroupe` the one place that draws them. */
import { command, tableService, bellFor, canBell, jobFor, covers, wageOf } from './sim.js?v=110';
import { late } from './late.js?v=3';
const CAST = await late('./cast.js?v=16');

/* WHO ONE OF THE CAST IS (`cast.js` `castOf`): { name, look, wear, people, icon, about }, or null */
export const castArt = (id) => CAST.castOf(id);

/* ---------------------------------------------------------------- what they do with themselves
   The big poses are `cast.js`'s, by name. These few are quieter and are given the skeleton (people.js `rig`) once the everyday pose is set. Spots are in
   the figure's 2 cm, in the chest's space. The glass is in the left hand. */
const glass = (R) => R.reach(R.L, R.chest, -9, 10, 12, 1);
const sway = (R, t, k) => { const s = Math.sin(t * 3.1); R.hips.position.x += s * 0.025 * k; R.spine.rotation.z += s * 0.07 * k; R.head.rotation.z -= s * 0.09 * k; R.head.rotation.x += Math.abs(s) * 0.08 * k; };
const HERE = {
  /* hands out to the fire */
  warm(R, t) { glass(R); R.reach(R.Rt, R.chest, 7, 13 + Math.sin(t * 2) * 1.4, 20, 1); return { eyes: 1, mouth: 1, lift: 0.4, holdR: 2 }; },
  /* a glass at the chest, listening */
  listen(R, t) { glass(R); sway(R, t, 0.7); return { eyes: Math.sin(t * 0.5) > 0.6 ? 2 : 0, mouth: 1, lift: 0.5 }; },
  /* a puck down the long table: draw it back, let it slide, and watch it go */
  slide(R, t, o) {
    const c = (t / 4 + ((o.look || 0) % 89) / 89) % 1, z = c < 0.4 ? 12 - Math.sin(c / 0.4 * Math.PI / 2) * 6 : c < 0.5 ? 6 + (c - 0.4) * 180 : 24 - Math.max(0, c - 0.75) * 48;
    glass(R); R.spine.rotation.x = 0.3; R.neck.rotation.x = -0.16; R.reach(R.Rt, R.chest, 7, 9, z, 1); return { eyes: c > 0.6 ? 3 : 0, mouth: c > 0.6 ? 1 : 0, lift: 0.4, holdR: 1 };
  },
};
/* at each thing to do: the pose, and whether their glass stays in the left hand (else it is set down out of the way) */
const DOING = { dart: ['throw', 1], pool: ['cue'], shuffle: ['slide', 1], pinball: ['pinball'], arcade: ['pinball'], jukebox: ['point', 1], fireplace: ['warm', 1], piano: ['listen', 1], stage: ['listen', 1], tv: ['listen', 1] };
/* THE ROOM TAKES A GAME TOGETHER: now and then something happens on the screen, and everybody watching shouts or holds their head at once */
const play = (time) => { const k = Math.floor(time / 24), c = time / 24 - k; return c > 0.13 ? null : (k * 7 + 3) % 5 < 3 ? 'cheer' : 'groan'; };
/* HOW A GUEST STANDS. `c`: at (the place or the spot they are at), mode, seated, couch, afoot, held, band (somebody is playing). Gives what is to change:
   { pose, act, glass, mode, carry }, or nothing for the everyday way */
export function doing(p, c, time) {
  const n = p.cast, T = time + p.id;
  if (c.afoot && p.path.length) return p.state === 'carry' && p.plateOf && !p.round ? { pose: 'plate', carry: null } : c.held && c.held.length === 1 ? { pose: 'carry' } : null;
  let pose = null, g = 0;
  if (p.state === 'play' && !c.couch && c.mode === 'stand') {
    const D = DOING[c.at.id] || ['listen', 1], show = c.at.id === 'stage' || c.at.id === 'piano'; [pose, g] = D;
    if (n === 'viv' && (c.at.id === 'jukebox' || show)) { pose = 'sing'; g = 0; }
    else if (c.at.id === 'tv' && play(time) || show && c.band && (T * 0.09 + p.id * 0.37) % 1 < (n === 'roxy' ? 0.5 : 0.14)) { pose = c.at.id === 'tv' ? play(time) : 'cheer'; g = 0; }
  } else if (c.seated && p.state === 'nap') return { pose: 'nap', mode: 'sit' };
  else if (c.seated && c.mode === 'sit' && (p.state === 'drink' || p.state === 'rest') && !p.plateOf) {
    if (c.tv && (p.kind === 'fans' || n === 'jordan')) pose = play(time);
    if (!pose && n === 'agnes') pose = 'read';
    if (!pose && n === 'bea' && (time / 26) % 1 < 0.09) pose = 'cheer';
    if (!pose && n === 'gus' && (T / 19) % 1 < 0.2) pose = 'point';
  }
  return pose ? HERE[pose] ? { act: HERE[pose], glass: g } : { pose, glass: g } : null;
}

/* THE TROUPE: everybody who is more than an everyday figure, in the room's own group. `put` is render.js putFigure. Between people.begin() and
   people.end(): begin(), then each of them, then end(). */
const WIPE = 1.5;
export function createTroupe(world, put) {
  const kit = CAST.createCast(world), last = new Map(), trail = new Map(), holds = (id) => CAST.HAND.has(id);
  /* anybody: with what the pose needs in their hand, and for a moment after, while it is put away */
  function posed(key, x, y, yaw, mode, t, sway, look, o) {
    if (o.pose) last.set(key, t); return o.pose || t - last.get(key) < 0.5 && t >= last.get(key) ? kit.posed(put, key, x, y, yaw, mode, t, sway, look, o) : put(key, x, y, yaw, mode, t, sway, look, o);
  }
  return {
    begin: kit.begin, end: kit.end, calls: kit.calls, doing, posed, holds,
    guest: (p, ...a) => p.cast ? kit.put(put, p.cast, p.ci || 0, a[0], a[1], a[2], a[3], a[4], a[5], a[6], a[8]) || put(...a) : posed(...a),
    member: (id, i, ...a) => kit.put(put, id, i, ...a),
    /* YOUR STAFF CLEARING UP. In the rules a seat is clear the moment they reach it. Here they give it a wipe first and then hurry along the way they
       really went until they have caught up: `q` is that way. Nothing in the night waits for it. */
    staff(V, S, ctx, dt) {
      let T = trail.get(V.role); if (!T || Math.abs(T.lx - V.x) + Math.abs(T.ly - V.y) > 2 || T.no !== S.no) trail.set(V.role, T = { q: [], x: V.x, y: V.y, seat: -1, no: S.no });
      const j = V.plan && V.plan[0], st = T.seat >= 0 && ctx.seats[T.seat];
      if (st && !S.mess[T.seat] && !(j && j.seat === T.seat)) { const m = st.mid || [st.x, st.y]; if (Math.abs(V.x - st.serve[0]) + Math.abs(V.y - st.serve[1]) < 1.6) {
        /* at a table they lean in at its nearest corner, where no chair is */
        const c = st.table && !/stool|booth|sofa|picnic/.test(st.kind), x = c ? m[0] + (T.lx < m[0] ? -0.72 : 0.72) : T.lx, y = c ? m[1] + (T.ly < m[1] ? -0.72 : 0.72) : T.ly;
        T.q.push({ x, y, wipe: WIPE, yaw: Math.atan2(m[0] - x, y - m[1]) }); } }
      T.seat = j && j.do === 'bus' && S.mess[j.seat] ? j.seat : -1;
      if (T.q.length && (V.x !== T.lx || V.y !== T.ly)) T.q.push({ x: V.x, y: V.y }); T.lx = V.x; T.ly = V.y;
      if (!T.q.length) { T.x = V.x; T.y = V.y; return null; }
      let left = dt * (4 + T.q.length * 0.02), yaw = T.yaw || 0, moving = false;
      while (T.q.length && left > 0) {
        const n = T.q[0], d = Math.hypot(n.x - T.x, n.y - T.y); if (d > 0.001) { const s = Math.min(d, left); yaw = Math.atan2(n.x - T.x, T.y - n.y); T.x += (n.x - T.x) * s / d; T.y += (n.y - T.y) * s / d; left -= s; moving = true; if (s < d) break; }
        if (n.wipe > 0) { n.wipe -= dt; T.yaw = n.yaw; return { x: T.x, y: T.y, yaw: n.yaw, mode: 'stand', pose: 'wipe' }; } T.q.shift();
      }
      T.yaw = yaw; return { x: T.x, y: T.y, yaw, mode: moving ? 'walk' : 'stand' };
    },
  };
}

/* ---------------------------------------------------------------- THE CREW STRIP AND THE BELL */
const CSS = `
#crew{position:fixed;right:10px;bottom:calc(var(--sb) + 70px);z-index:6;display:none;flex-wrap:wrap-reverse;justify-content:flex-end;gap:5px;max-width:158px;font-family:Figtree,system-ui,sans-serif}
#crew.on{display:flex}body:not(.stations) #bell{display:none}body.pov #crew,body.after #crew,body.fighting #crew,body.home #crew,body.movie #crew{display:none}
#crew .cw,#bell{position:relative;width:46px;height:46px;padding:0;border:0;border-radius:50%;background:radial-gradient(circle at 50% 30%,#6b4a30,#2c1b12);box-shadow:0 0 0 2px #d2a04e,0 5px 12px rgba(0,0,0,.5);cursor:pointer;transition:transform .09s ease-out,filter .09s}
#crew .cw:active,#bell:active{transform:scale(.94)}
#crew .cw .fc{position:absolute;inset:2px;border-radius:50%;overflow:hidden;display:block}#crew .cw .fc img{width:100%;height:100%;object-fit:cover;display:block}
#crew .cw.sel{box-shadow:0 0 0 3px #ffd98f,0 0 14px rgba(255,191,92,.6)}
#crew .cw .jb{position:absolute;right:-4px;bottom:-4px;width:21px;height:21px;border-radius:50%;background:#1d120c;box-shadow:0 0 0 1.5px var(--c,#d2a04e);display:grid;place-items:center;color:#ffe2ad}#crew .cw .jb svg{width:14px;height:14px}
#crew .cw .ct{position:absolute;left:-4px;top:-5px;min-width:19px;height:19px;padding:0 4px;box-sizing:border-box;border-radius:10px;background:var(--c,#b8262b);color:#fff;font:900 12px/19px Figtree,system-ui,sans-serif;text-align:center;display:none}#crew .cw .ct.on{display:block}
#crew .cw .cr{position:absolute;right:-5px;top:-7px;display:flex}#crew .cw .cr svg{width:17px;height:17px;filter:drop-shadow(0 1px 2px #000);margin-left:-8px}
#bell{background:radial-gradient(circle at 40% 30%,#ffe7a8,#d99a2b 60%,#8d5a14);display:grid;place-items:center;color:#3a2108}#bell svg{width:27px;height:27px}#bell:disabled{filter:grayscale(.75) brightness(.62);cursor:default}
#bell.ring svg{animation:bellring .5s ease-in-out}@keyframes bellring{20%{transform:rotate(16deg)}50%{transform:rotate(-14deg)}80%{transform:rotate(7deg)}}
#bell i{position:absolute;left:-4px;top:-5px;min-width:19px;height:19px;padding:0 4px;box-sizing:border-box;border-radius:10px;background:#1d120c;color:#ffd98f;font:900 12px/19px Figtree,system-ui,sans-serif;font-style:normal;text-align:center;box-shadow:0 0 0 1.5px #d2a04e}#bell i:empty{display:none}
#jobs{position:fixed;z-index:21;width:236px;padding:12px;border-radius:16px;background:linear-gradient(180deg,#4a3020,#2a1910);box-shadow:0 0 0 2px #d2a04e,0 14px 34px rgba(0,0,0,.6);color:#fff3df;font-family:Figtree,system-ui,sans-serif;opacity:0;translate:0 10px;pointer-events:none;transition:opacity .16s,translate .2s cubic-bezier(.2,.9,.3,1.2);visibility:hidden}
#jobs.on{opacity:1;translate:0 0;pointer-events:auto;visibility:visible}#jobs b{display:block;font-size:17px;font-weight:900}#jobs small{display:block;color:#e9c98f;font-size:13px;font-weight:700;margin-bottom:9px}
#jobs button{display:flex;width:100%;min-height:50px;align-items:center;gap:10px;margin-top:7px;padding:6px 11px;border:0;border-radius:12px;background:rgba(255,230,190,.1);color:#fff3df;font:inherit;text-align:left;cursor:pointer;box-shadow:inset 0 0 0 1.5px rgba(255,230,190,.16)}
#jobs button svg{flex:none;width:23px;height:23px;color:#ffd98f}#jobs button span{font-weight:850;font-size:15px;line-height:1.15}#jobs button em{display:block;font:650 12px/1.25 Figtree,system-ui,sans-serif;color:#d9c3a4;margin-top:1px}
#jobs button.on{background:linear-gradient(180deg,#f6b54a,#d98a25);color:#2b1708;box-shadow:none}#jobs button.on svg{color:#2b1708}#jobs button.on em{color:#4e2d0c}
.pat.theirs .bub,.bub.tbl.theirs{opacity:.42;filter:saturate(.45);animation:none!important}.pat.theirs .bub::before,.bub.tbl.theirs::before{background:var(--crew,#8a7d70)}.pat.theirs .bub svg.mood,.bub.tbl.theirs svg.mood{display:none}
.pat .bub{transition:opacity .25s,filter .25s}.pat.asks{z-index:3}.pat.cast.mini:not(.asks) .tag{display:flex}
.pat .bub.multi{padding:8px 11px;gap:6px}.pat.mini .bub.multi .dk{display:flex;flex-direction:row;align-items:center;gap:1px;font:900 13px Figtree,system-ui,sans-serif}
.pat .bub.cook{--ring:var(--amber)}.pat.cast .tag{box-shadow:0 0 0 1.5px #d2a04e,var(--lift,0 2px 6px rgba(0,0,0,.4));color:#ffe2ad}.pat.cast .tag::before{background:#ffcf5a!important}
@media (max-width:699px){#crew{bottom:calc(var(--sb) + 74px)}}
@media (min-width:900px) and (min-height:521px){#crew{right:18px;bottom:24px;max-width:300px;gap:8px}#crew .cw,#bell{width:54px;height:54px}#bell svg{width:31px;height:31px}#crew .cw .ct,#bell i{font-size:15px;height:22px;min-width:22px;line-height:22px}#jobs{width:270px}#jobs b{font-size:19px}#jobs small{font-size:15px}#jobs button span{font-size:17px}#jobs button em{font-size:15px}}
@media (max-height:520px) and (orientation:landscape){#crew{right:auto;left:max(10px,env(safe-area-inset-left));bottom:auto;top:138px;flex-wrap:wrap;justify-content:flex-start;max-width:196px;gap:6px}body.crewed .edgechip.l{left:214px}#crew .cw,#bell{width:44px;height:44px}#jobs{width:226px;padding:9px}#jobs button{min-height:44px;margin-top:5px}}
@media (prefers-reduced-motion:reduce){#jobs{transition:none}#bell.ring svg{animation:none}}`;
const I = (d) => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>';
const JOB_IC = { bar: I('<path d="M7 4h9l-1 16H8z"/><path d="M7.400 9h8.200"/>'), tables: I('<path d="M4 9h16M12 9v10M8 19h8"/><path d="M6 5h3M15 5h3"/>'), buss: I('<path d="M5 8h6l-1 11H6zM13 5h6l-1 14h-4z"/>'), door: I('<path d="M6 21V4h12v17M4 21h16"/><path d="M14.500 12.500v.1"/>') };
const BELL = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 5a7.500 7.500 0 0 1 7.500 7.500V15h-15v-2.500A7.500 7.500 0 0 1 12 5z"/><rect x="3" y="16.300" width="18" height="2.700" rx="1.300"/><rect x="10.700" y="2.300" width="2.600" height="2.600" rx="1.200"/></svg>';
export const CREW_COL = { server: '#d2383d', bartender: '#4a86d8', barback: '#5c9a55', security: '#5a5a62' };
const UNIFORM = { server: { shirt: 0xb8262b, apron: true }, bartender: { shirt: 0x24508f, apron: true }, security: { shirt: 0x111111, apron: false }, barback: { shirt: 0x3f6b3a, apron: true } };
const FACE = { server: 9026, bartender: 9142, security: 9055, barback: 9117 };

export function createCrew(lent) {
  const { $, CONFIG, snap, sound, money, drinkIcon } = lent;
  { const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st); }
  const base = (role) => CONFIG.hires[role].same || role, el = document.createElement('div'), card = document.createElement('div'), bell = document.createElement('button'), faces = new Map();
  el.id = 'crew'; el.setAttribute('role', 'group'); el.setAttribute('aria-label', 'Your crew'); card.id = 'jobs'; card.setAttribute('role', 'dialog'); bell.id = 'bell'; bell.innerHTML = BELL + '<i></i>';
  el.append(bell); document.body.append(el, card);
  let open = null, shown = '';
  const nameOf = (V) => V.name || CONFIG.hires[V.role].name, close = () => { if (!open) return; open = null; card.classList.remove('on'); for (const f of faces.values()) f.b.classList.remove('sel'); };
  /* the brass bell on the end of the bar is the one you ring (touch.js). This button is it for whoever has the station buttons on */
  const ring = () => { close(); const p = bellFor(lent.S, lent.ctx); if (!p) return false; command(lent.S, 'bell'); sound.ding(); bell.classList.remove('ring'); void bell.offsetWidth; bell.classList.add('ring'); return true; };
  bell.addEventListener('click', (e) => { e.stopPropagation(); ring(); });
  addEventListener('pointerdown', (e) => { if (open && !e.target.closest('#jobs,#crew')) close(); }, true);
  function pick(role) {
    const V = lent.S.staff.find(o => o.role === role); if (!V || open === role) { close(); return; }
    open = role; for (const [r, f] of faces) f.b.classList.toggle('sel', r === role); shown = ''; paint();
  }
  function paint() {
    const V = lent.S.staff.find(o => o.role === open); if (!V) { close(); return; }
    const h = CONFIG.hires[V.role], key = open + V.job; if (key === shown) return; shown = key;
    card.setAttribute('aria-label', nameOf(V) + ', pick a job');
    card.innerHTML = '<b></b><small>' + h.name + ' · ' + money(wageOf(CONFIG, lent.S.crew, V.role)) + ' tonight</small>' + h.jobs.map(j => '<button data-job="' + j + '"' + (j === V.job ? ' class="on" aria-pressed="true"' : ' aria-pressed="false"') + '>' + JOB_IC[j] + '<span>' + CONFIG.jobs[j].name + '<em>' + CONFIG.jobs[j].does + '</em></span></button>').join('');
    card.firstChild.textContent = nameOf(V); card.classList.add('on');
    /* above the face, or below it where the strip is at the top, and always on the screen */
    const f = faces.get(open).b.getBoundingClientRect(), w = card.offsetWidth, hh = card.offsetHeight, up = f.top - hh - 12;
    card.style.left = Math.round(Math.max(8, Math.min(innerWidth - w - 8, f.left + f.width / 2 - w / 2))) + 'px'; card.style.top = Math.round(up > 8 ? up : Math.max(8, Math.min(innerHeight - hh - 8, f.bottom + 10))) + 'px';
    if (up <= 8 && f.bottom + 10 + hh > innerHeight) card.style.left = Math.round(Math.min(innerWidth - w - 8, f.right + 12)) + 'px';
  }
  card.addEventListener('click', (e) => { const b = e.target.closest('[data-job]'); if (!b || !open) return; command(lent.S, 'job', open, b.dataset.job); for (const x of card.querySelectorAll('button')) x.classList.toggle('on', x === b); setTimeout(close, 260); });
  function draw(on) {
    const S = lent.S, ctx = lent.ctx, crew = on && S.rules ? S.staff : [];
    el.classList.toggle('on', crew.length > 0); document.body.classList.toggle('crewed', crew.length > 0); if (!crew.length) { close(); return; }
    const live = new Set();
    for (const V of crew) {
      live.add(V.role); let f = faces.get(V.role); const face = snap.personKey(V.look != null ? V.look : FACE[base(V.role)] + (/2$/.test(V.role) ? 170 : 0), { ...UNIFORM[base(V.role)], pants: 0x1c1c1c });
      if (!f || f.face !== face) {
        if (f) f.b.remove(); const b = document.createElement('button'); b.className = 'cw'; b.dataset.role = V.role; b.style.setProperty('--c', CREW_COL[base(V.role)]);
        b.innerHTML = '<span class="fc"><img class="snapImg" alt="" data-snap="' + face + '"></span><span class="cr"></span><span class="ct"></span><span class="jb"></span>'; b.addEventListener('click', (e) => { e.stopPropagation(); pick(V.role); });
        el.insertBefore(b, bell); faces.set(V.role, f = { b, face, k: '' }); snap.fill(b);
      }
      /* what they have in hand, and who is waiting in their part */
      const n = V.job === 'buss' || V.job === 'door' ? 0 : S.patrons.filter(p => p.state === 'want' && covers(ctx, V, p)).length, hold = V.tray.map(c => c.d).concat(V.pour ? V.pour.d : []).slice(0, 3), k = V.job + n + hold.join();
      if (f.k !== k) { f.k = k; f.b.querySelector('.jb').innerHTML = JOB_IC[V.job] || ''; const c = f.b.querySelector('.ct'); c.textContent = n; c.classList.toggle('on', n > 0); f.b.querySelector('.cr').innerHTML = hold.map(drinkIcon).join(''); f.b.setAttribute('aria-label', nameOf(V) + ', on ' + CONFIG.jobs[V.job].name + (n ? ', ' + n + ' waiting' : '') + '. Change their job'); }
    }
    for (const [r, f] of faces) if (!live.has(r)) { f.b.remove(); faces.delete(r); if (open === r) close(); }
    const can = canBell(S, ctx), next = can && S.bells.length < CONFIG.share.bells ? bellFor(S, ctx) : null, q = S.bells.length;
    bell.style.display = can ? '' : 'none'; if (bell.disabled !== !next) bell.disabled = !next;
    const say = next ? 'Ring the bell. ' + next.name + ' goes to the next free hire' : 'The bell. Nobody is waiting on you'; if (bell.getAttribute('aria-label') !== say) bell.setAttribute('aria-label', say);
    const num = bell.querySelector('i'), nt = q ? String(q) : ''; if (num.textContent !== nt) num.textContent = nt;
    if (open) paint();
  }
  /* whose colour a guest a hire has promised wears */
  const colourOf = (p) => { const V = lent.S.staff.find(o => o.claimed && o.claimed.includes(p.id)); return V ? CREW_COL[base(V.role)] : lent.S.bells && lent.S.bells.includes(p.id) ? '#d99a2b' : ''; };
  return { draw, close, ring, colourOf, open: () => open };
}
export { tableService, jobFor };
