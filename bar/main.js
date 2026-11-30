/* Run The Bar: the loop, the HUD, the overlays and the cards.
 *
 * The sim runs on a fixed tick; this file turns taps into commands, draws
 * through render.js, and lays the HTML overlays (station tiles, patrons'
 * bubbles and buzz tags, floats) over the 3D room. Every number a player
 * reads comes from the state or from CONFIG.
 *
 * ?debug shows the frame rate and draw calls. window.__bar is for the checks. */
import { CONFIG, GAME } from './config.js?v=1';
import { MAP } from './map.js?v=1';
import { newBar, startNight, step, endNight, makeCtx, command, goalOf, clockOf, stageOf, stationOpen, cashNow, padAt, upgradeList } from './sim.js?v=1';
import { makeBot } from './bot.js?v=1';
import { createStore } from './store.js?v=1';
import { createRenderer } from './render.js?v=1';

const $ = (id) => document.getElementById(id);
const DEBUG = /[?&]debug\b/.test(location.search);
const store = createStore(CONFIG);
let bar = store.load() || newBar(CONFIG, (Date.now() & 0x7fffffff) | 1);
let ctx, S, bot = null, botAll = false, scale = 1;

const ICON = {
  beer: (c) => '<svg viewBox="0 0 24 24"><path d="M6 6h10v13a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2z" fill="' + c + '"/><path d="M6 6h10v3H6z" fill="#fff8e8"/><path d="M16 9h2.2a1.8 1.8 0 0 1 1.8 1.8v3.4a1.8 1.8 0 0 1-1.8 1.8H16" fill="none" stroke="#fff3df" stroke-width="1.8"/><path d="M6 6h10v13a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2z" fill="none" stroke="#fff3df" stroke-width="1.6"/></svg>',
  shot: (c) => '<svg viewBox="0 0 24 24"><path d="M7 7h10l-1.5 12h-7z" fill="' + c + '"/><path d="M6.5 5h11l-2 15h-7z" fill="none" stroke="#fff3df" stroke-width="1.7" stroke-linejoin="round"/></svg>',
  water: (c) => '<svg viewBox="0 0 24 24"><path d="M6 5h12l-1.4 14.2a2 2 0 0 1-2 1.8H9.4a2 2 0 0 1-2-1.8z" fill="' + c + '" opacity=".85"/><path d="M6 5h12l-1.4 14.2a2 2 0 0 1-2 1.8H9.4a2 2 0 0 1-2-1.8z" fill="none" stroke="#fff3df" stroke-width="1.6"/><rect x="9" y="10" width="3" height="3" rx=".6" fill="#fff"/><rect x="12.5" y="13" width="3" height="3" rx=".6" fill="#fff"/></svg>',
  ice: () => '<svg viewBox="0 0 24 24"><rect x="4" y="9" width="7" height="7" rx="1.5" fill="#dff3ff" stroke="#fff" stroke-width="1.2"/><rect x="12" y="6" width="7" height="7" rx="1.5" fill="#bfe6ff" stroke="#fff" stroke-width="1.2"/><rect x="11" y="13.5" width="7" height="7" rx="1.5" fill="#cfeeff" stroke="#fff" stroke-width="1.2"/></svg>',
  phone: () => '<svg viewBox="0 0 24 24"><path d="M7 3h4l1.5 4.5-2.5 1.5a11 11 0 0 0 5 5l1.5-2.5L21 13v4a2 2 0 0 1-2 2A16 16 0 0 1 5 5a2 2 0 0 1 2-2z" fill="#ffcf7a"/></svg>',
  sign: () => '<svg viewBox="0 0 24 24"><rect x="3" y="7" width="18" height="10" rx="3" fill="none" stroke="#5fe0ff" stroke-width="2"/><path d="M8 3l4 4 4-4" fill="none" stroke="#fff3df" stroke-width="1.6"/></svg>',
  cash: () => '<svg viewBox="0 0 24 24"><rect x="3" y="6" width="18" height="12" rx="2" fill="#5fd38a"/><circle cx="12" cy="12" r="3" fill="#1f5a34"/></svg>',
  cab: () => '<svg viewBox="0 0 24 24"><path d="M5 11l2-5h10l2 5" fill="#ffd24a"/><rect x="3" y="11" width="18" height="6" rx="2" fill="#ffd24a"/><circle cx="7.5" cy="17.5" r="2" fill="#222"/><circle cx="16.5" cy="17.5" r="2" fill="#222"/><rect x="10" y="3" width="4" height="2.5" rx=".6" fill="#ffd24a"/></svg>',
};
const drinkIcon = (d) => { const D = CONFIG.drinks[d]; return D.kind === 'shot' ? ICON.shot(D.color) : D.kind === 'water' ? ICON.water(D.color) : ICON.beer(D.color); };
const STAGE_COL = { chatty: 'var(--ok)', loud: 'var(--warn)', sloppy: 'var(--hot)', done: 'var(--bad)' };
const STAGE_WORD = { fresh: '', chatty: 'Chatty', loud: 'Loud', sloppy: 'Sloppy', done: 'Done' };

const renderer = createRenderer($('view'), { map: MAP, cfg: CONFIG, upgrades: upgradeList(CONFIG) });
addEventListener('resize', () => renderer.resize());

/* ---------------------------------------------------------------- a night */
function begin() {
  ctx = makeCtx(bar, CONFIG, MAP);
  S = startNight(bar, CONFIG, MAP);
  renderer.settle(S.built);
  seen = 0; for (const f of S.fx) seen = Math.max(seen, f.n);
  closeCards(); document.body.classList.remove('after');
  $('nightLabel').textContent = 'Night ' + S.no;
  store.save(bar);
}
let seen = 0;

/* ---------------------------------------------------------------- the overlays */
const over = $('over');
const tiles = {};
for (const id of Object.keys(MAP.stations)) {
  const s = MAP.stations[id], b = document.createElement('button');
  b.className = 'tile glass'; b.setAttribute('aria-label', s.label);
  const icon = id === 'ice' ? ICON.ice() : id === 'phone' ? ICON.phone() : id === 'sign' ? ICON.sign() : drinkIcon(s.drink);
  b.innerHTML = icon + '<span>' + (s.drink ? CONFIG.drinks[s.drink].name : s.label) + '</span>';
  b.addEventListener('click', (e) => { e.stopPropagation(); hideCut(); command(S, 'use', 'st', id); });
  over.appendChild(b); tiles[id] = b;
}
/* the taps sit close together, so their tiles stagger left and right */
const TILE_X = { tap0: 0.25, tap1: 1.2, tap2: 0.25 };
const pats = new Map();
function patEl(p) {
  let o = pats.get(p.id);
  if (o) return o;
  const el = document.createElement('div'); el.className = 'pat';
  const bub = document.createElement('button'); bub.className = 'bub';
  const tag = document.createElement('button'); tag.className = 'tag';
  el.append(bub, tag); over.appendChild(el);
  bub.addEventListener('click', (e) => { e.stopPropagation(); hideCut(); const q = S.patrons.find(x => x.id === p.id); if (q) command(S, 'use', 'p', p.id, q.state === 'ride' ? 'cab' : null); });
  tag.addEventListener('click', (e) => { e.stopPropagation(); const q = S.patrons.find(x => x.id === p.id); if (q && q.stool >= 0) showCut(p.id, tag); });
  o = { el, bub, tag, key: '' };
  pats.set(p.id, o);
  return o;
}
let cutFor = 0;
function showCut(id, near) {
  const r = near.getBoundingClientRect(), m = $('cutMenu');
  cutFor = id; m.classList.add('on');
  m.style.left = Math.max(8, Math.min(innerWidth - 140, r.left)) + 'px'; m.style.top = (r.bottom + 6) + 'px';
}
function hideCut() { $('cutMenu').classList.remove('on'); cutFor = 0; }
$('cutBtn').addEventListener('click', (e) => { e.stopPropagation(); if (cutFor) command(S, 'use', 'p', cutFor, 'cutoff'); hideCut(); });

const pt = { x: 0, y: 0, on: true };
function place(el, x, y, h, dy) {
  renderer.project(x, y, h, pt);
  pt.x = Math.max(30, Math.min(innerWidth - 30, pt.x));
  el.style.transform = 'translate(' + Math.round(pt.x) + 'px,' + Math.round(pt.y + (dy || 0)) + 'px) translate(-50%,-100%)';
  return pt;
}
function floatAt(x, y, h, text, cls) {
  renderer.project(x, y, h, pt);
  const el = document.createElement('div'); el.className = 'float ' + (cls || ''); el.textContent = text;
  el.style.left = Math.round(pt.x) + 'px'; el.style.top = Math.round(pt.y) + 'px';
  over.appendChild(el); setTimeout(() => el.remove(), 2500);
}

function drawOverlays() {
  const P = S.player;
  const service = S.phase === 'service' || S.phase === 'last' || S.phase === 'closing';
  const g = goalOf(S, ctx);
  for (const id in tiles) {
    const t = tiles[id], s = MAP.stations[id];
    const show = stationOpen(ctx, id) && (S.phase === 'open' ? (id === 'ice' || id === 'sign') : service && id !== 'ice' && id !== 'sign');
    t.style.display = show ? '' : 'none';
    if (!show) continue;
    place(t, id === 'sign' ? s.x : TILE_X[id] != null ? TILE_X[id] : 0.7, s.y, id === 'sign' ? 2.2 : 2.35);
    t.classList.toggle('hot', g.k === 'st' && g.id === id);
  }
  const live = new Set();
  for (const p of S.patrons) {
    live.add(p.id);
    const o = patEl(p), stage = stageOf(CONFIG, p.buzz);
    let key = p.state + '|' + (p.want || '') + '|' + stage + '|' + p.tab;
    if (key !== o.key) {
      o.key = key;
      o.bub.className = 'bub glass';
      o.bub.style.display = '';
      if (p.state === 'want') o.bub.innerHTML = drinkIcon(p.want) + '<span>' + CONFIG.drinks[p.want].name + '</span>';
      else if (p.state === 'tab') { o.bub.classList.add('tab'); o.bub.innerHTML = ICON.cash() + '<span>Tab $' + p.tab + '</span>'; }
      else if (p.state === 'ride' || p.state === 'cab') { o.bub.classList.add('ride'); o.bub.innerHTML = ICON.cab() + '<span>' + (p.state === 'cab' ? 'Cab coming' : 'Needs a ride') + '</span>'; }
      else o.bub.style.display = 'none';
      o.tag.style.setProperty('--c', STAGE_COL[stage] || '#8a7d70');
      o.tag.innerHTML = '<b>' + p.name + '</b>' + (STAGE_WORD[stage] ? '<em>' + STAGE_WORD[stage] + '</em>' : '');
      o.el.style.display = p.state === 'in' || p.state === 'out' ? 'none' : '';
      o.el.classList.toggle('up', p.stool < 0);
    }
    if (p.state === 'want' || p.state === 'tab') {
      const f = Math.max(0, p.pat / (p.state === 'tab' ? CONFIG.patrons.tabPatienceS * (p.kind === 'regular' ? 1.3 : 1) : p.patMax));
      o.bub.style.setProperty('--p', f.toFixed(3));
      if (p.state === 'want') o.bub.style.setProperty('--ring', f > 0.5 ? 'var(--ok)' : f > 0.25 ? 'var(--warn)' : 'var(--bad)');
    }
    if (p.state === 'cab') o.bub.style.setProperty('--p', Math.max(0, p.t / CONFIG.ride.cabS).toFixed(3));
    o.bub.classList.toggle('hot', g.k === 'p' && g.id === p.id);
    if (p.stool >= 0) { renderer.project(p.x + 0.45, p.y, 1.3, pt); o.el.style.transform = 'translate(' + Math.round(pt.x) + 'px,' + Math.round(pt.y) + 'px) translate(0,-50%)'; }
    else place(o.el, p.x, p.y, 2.5);
  }
  for (const [id, o] of pats) if (!live.has(id)) { o.el.remove(); pats.delete(id); }
  /* floats for what just happened */
  for (const f of S.fx) {
    if (f.n <= seen) continue;
    seen = f.n;
    const cls = { say: 'say', cash: 'cash', pour: f.q >= 1 ? 'good' : f.q < 0.7 ? 'bad' : '', over: 'bad', spill: 'bad', safe: 'good', turned: 'bad' }[f.k] || '';
    const at = f.id ? S.patrons.find(p => p.id === f.id) : null, x = at ? at.x + 0.3 : f.x, y = at ? at.y : f.y;
    if (f.k === 'last' || f.k === 'lights' || f.k === 'open') banner(f.text);
    else if (f.k === 'cash') { floatAt(x, y, 2.6, f.text, cls); bump(); }
    else if (f.k === 'built') floatAt(x, y, 1.6, f.text + ' is in!', 'good');
    else floatAt(x, y, f.k === 'say' ? 3.0 : 2.6, f.text, cls);
  }
}
let bannerT = 0;
function banner(text) { const b = $('banner'); b.textContent = text; b.classList.add('on'); clearTimeout(bannerT); bannerT = setTimeout(() => b.classList.remove('on'), 1600); }
function bump() { const t = $('take'); t.classList.add('bump'); setTimeout(() => t.classList.remove('bump'), 220); }

/* ---------------------------------------------------------------- the HUD */
let lastGoal = '';
function drawHud() {
  $('clock').textContent = clockOf(S, CONFIG);
  const after = S.phase === 'after';
  const take = Math.round(S.take);
  $('goalLabel').textContent = after ? 'Cash' : 'Tonight';
  $('goalOf').textContent = after ? '' : '/ $' + S.goal;
  $('take').textContent = '$' + (after ? cashNow(S) : take);
  const f = after ? 1 : Math.max(0, Math.min(1, take / S.goal));
  $('goalFill').style.width = (f * 100).toFixed(1) + '%';
  $('goalFill').classList.toggle('met', !after && take >= S.goal);
  const st = S.scores.length ? S.scores.reduce((a, b) => a + b, 0) / S.scores.length : bar.rep;
  $('stars').textContent = st.toFixed(1);
  const g = goalOf(S, ctx);
  if (g.text !== lastGoal) { lastGoal = g.text; const el = $('goalText'); el.textContent = g.text; el.classList.add('pop'); setTimeout(() => el.classList.remove('pop'), 200); }
  /* the pour sheet */
  const P = S.player, pour = $('pour');
  const on = !!P.at;
  pour.classList.toggle('on', on);
  if (on) {
    const d = CONFIG.drinks[MAP.stations[P.at].drink];
    $('pourName').textContent = d.name + ' · $' + d.price;
    const top = CONFIG.pour.over;
    $('fillEl').style.height = Math.min(100, P.fill / top * 100) + '%';
    $('fillEl').style.setProperty('--drink', d.color);
    $('fillEl').style.background = d.color;
    const foam = d.kind === 'beer' && P.fill > 0.5;
    $('foamEl').style.opacity = foam ? 1 : 0; $('foamEl').style.bottom = Math.max(0, Math.min(100, P.fill / top * 100) - 8) + '%';
    const band = $('band');
    band.style.bottom = (CONFIG.pour.good / top * 100) + '%'; band.style.height = ((CONFIG.pour.full - CONFIG.pour.good) / top * 100) + '%';
  }
  document.body.classList.toggle('after', after);
  /* the pad under the player, after hours */
  const pad = padAt(S, ctx), card = $('padCard');
  if (pad && !S.built[pad]) {
    const u = CONFIG.economy.upgrades[pad], cash = cashNow(S);
    $('padName').textContent = u.name; $('padBlurb').textContent = u.blurb;
    const b = $('buyBtn'); b.textContent = cash >= u.cost ? 'Buy for $' + u.cost : 'Need $' + u.cost + '. You have $' + cash + '.'; b.disabled = cash < u.cost; b.dataset.id = pad;
    card.classList.add('on');
  } else card.classList.remove('on');
}

/* ---------------------------------------------------------------- the night's card */
function showResults() {
  const r = S.result;
  $('resTitle').textContent = 'Night ' + r.no + ' is in the books';
  $('resLine').textContent = r.goalMet ? 'Goal met. Bonus $' + r.bonus + '.' : 'Goal missed by $' + (r.goal - r.take) + '. Tomorrow is another night.';
  const rows = [
    ['Take', '$' + r.take], ['Tips in that', '$' + r.tips], ['Goal', '$' + r.goal], ['Drinks served', r.served], ['Perfect pours', r.perfect],
    ['Safe rides home', r.safe], ['Waters poured', r.waters], ['Gave up waiting', r.gaveUp], ['Over-served', r.overServed], ['Turned away (full)', r.turned], ['Stars', r.stars.toFixed(1)],
  ];
  $('resRows').innerHTML = rows.map(([k, v]) => '<span>' + k + '</span><b>' + v + '</b>').join('');
  $('results').classList.add('on');
}
$('lockBtn').addEventListener('click', () => { command(S, 'lockup'); $('results').classList.remove('on'); });
$('buyBtn').addEventListener('click', () => { const id = $('buyBtn').dataset.id; if (id) command(S, 'buy', id); });
$('endNight').addEventListener('click', () => command(S, 'end'));
function closeCards() { for (const id of ['results', 'padCard', 'menu']) $(id).classList.remove('on'); $('how').hidden = true; $('how').classList.remove('on'); $('scrim').classList.remove('on'); }

/* the menu, and how it works: only ever opened by a button */
$('menuBtn').addEventListener('click', () => { $('menu').classList.add('on'); $('scrim').classList.add('on'); paused = true; });
$('closeMenu').addEventListener('click', () => { $('menu').classList.remove('on'); $('scrim').classList.remove('on'); paused = false; });
$('howBtn').addEventListener('click', () => { $('menu').classList.remove('on'); const h = $('how'); h.hidden = false; requestAnimationFrame(() => h.classList.add('on')); });
$('howClose').addEventListener('click', () => { $('how').classList.remove('on'); $('how').hidden = true; $('scrim').classList.remove('on'); paused = false; });
$('resetBtn').addEventListener('click', () => { if (!confirm('Start over from night one? Your bar and cash go back to the start.')) return; store.clear(); bar = newBar(CONFIG, (Date.now() & 0x7fffffff) | 1); begin(); paused = false; });
let paused = false;

/* ---------------------------------------------------------------- input: one thumb */
const view = $('view');
let downAt = null;
view.addEventListener('pointerdown', (e) => { downAt = { x: e.clientX, y: e.clientY, t: e.timeStamp }; });
view.addEventListener('pointerup', (e) => {
  if (!downAt) return;
  const moved = Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y);
  downAt = null; hideCut();
  if (moved > 14 || paused) return;
  /* a patron under the finger first: their body, not just the bubble */
  let best = null, bd = 46;
  for (const p of S.patrons) {
    renderer.project(p.x, p.y, 1.1, pt);
    const d = Math.hypot(pt.x - e.clientX, pt.y - e.clientY);
    if (d < bd) { bd = d; best = p; }
  }
  if (best && (best.stool >= 0 || best.state === 'ride')) { command(S, 'use', 'p', best.id, best.state === 'ride' ? 'cab' : null); return; }
  const at = renderer.unproject(e.clientX, e.clientY);
  if (at) command(S, 'goto', Math.round(at.x * 10) / 10, Math.round(at.y * 10) / 10);
});
const hold = $('hold');
const press = (e) => { e.preventDefault(); hold.classList.add('down'); try { hold.setPointerCapture(e.pointerId); } catch (_) {} command(S, 'pour'); };
const release = () => { if (!hold.classList.contains('down')) return; hold.classList.remove('down'); command(S, 'stop'); };
hold.addEventListener('pointerdown', press);
hold.addEventListener('pointerup', release); hold.addEventListener('pointercancel', release); hold.addEventListener('lostpointercapture', release);
addEventListener('keydown', (e) => { if (e.code === 'Space' && !e.repeat && S.player.at) { e.preventDefault(); hold.classList.add('down'); command(S, 'pour'); } });
addEventListener('keyup', (e) => { if (e.code === 'Space') release(); });

/* ---------------------------------------------------------------- the loop */
let acc = 0, last = performance.now(), frames = 0, fpsT = last, fps = 0, wasPhase = '';
function frame(now) {
  const dt = Math.min(0.25, (now - last) / 1000); last = now;
  if (!paused && !document.hidden) {
    acc += dt * scale;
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
    if (S.phase === 'closed') showResults();
    wasPhase = S.phase;
  }
  if (S.done) { const end = endNight(S, ctx, bar); bar = end.bar; store.save(bar); begin(); }
  renderer.draw(S, ctx, now / 1000);
  drawOverlays(); drawHud();
  frames++;
  if (now - fpsT > 1000) { fps = frames; frames = 0; fpsT = now; if (DEBUG) { const i = renderer.info(); $('dbg').textContent = fps + ' fps · ' + i.calls + ' calls · ' + i.tris + ' tris'; } }
  requestAnimationFrame(frame);
}
if (DEBUG) $('dbg').style.display = 'block';
begin();
requestAnimationFrame(frame);

window.__bar = {
  state: () => S, bar: () => bar, ctx: () => ctx, info: () => renderer.info(), fps: () => fps,
  project: (x, y, h) => { const o = {}; renderer.project(x, y, h, o); return o; },
  auto(on, all) { bot = on ? makeBot() : null; botAll = !!all; }, scale(n) { scale = n; },
  summary: () => ({ phase: S.phase, night: S.no, take: Math.round(S.take), result: S.result, built: { ...S.built }, cash: cashNow(S) }),
  game: GAME,
};
