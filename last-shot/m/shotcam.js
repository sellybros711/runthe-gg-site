/* THE RUN VIEW, PHASE 2: THE HYBRID (2026-11-22). The owner's "start phase 2,
 * the 3D shot cam". The tactics board (court2d.js) draws the play; LEAD game
 * seconds before the release (the gather) the picture dissolves to a 3D
 * camera on a canvas of its own (shotcam3d.js). It opens straight down on
 * the board's own framing and cranes down behind the shooter, so the cut is
 * one move (2026-12-10; it was a slanted wipe at the release): the gather,
 * the rise, the release, the ball's flight from an angle picked by the shot
 * and the seed, the make or the miss, and on a winner a pull back wide. The
 * answer cutaway and anything after the span go back to the board.
 * run-view.js registers it; client.js does not know it is there.
 *
 * THE REPLAY. After a made winner the 3D stays up behind the card, and a
 * Replay button sits at the top of the stage. A tap plays the shot again,
 * slower, from an angle the live run did not use. Never by itself.
 *
 * WHEN THE 3D RUNS (gate(), asked once a page)
 *   - WebGL2, on a real GPU (a software renderer is a weak device)
 *   - navigator.deviceMemory at least 4 GB where the browser says, and
 *     navigator.hardwareConcurrency at least 4
 *   - never with prefers-reduced-motion (checked again every run)
 * Anything else: the board for the whole run, with no errors.
 *
 * WHEN IT LOADS. three.js is Shut The Door's vendored copy, by URL (THREE),
 * never part of this game's bundle; the browser keeps it a year. warm() waits
 * till the stage is on screen (the clipboard), then, in idle time while the
 * coach draws: the download, the scene built a piece at a time, every shader
 * compiled, one picture drawn. Not ready by the release: the board keeps that
 * run. Never on the tap's critical path.
 *
 * THE WATCHDOG. Over the first half second after the cut, the frame rate is
 * measured; under FPS_MIN, the run drops back to the board at once (and the
 * page stops trying the 3D after two such runs). A lost WebGL context or a
 * throw does the same.
 *
 * window.__shotCam (read only) says what happened, for the checks: state,
 * why, runs shown, dropped, the last cut's measured fps. A check may set
 * window.__shotCamOpts = { software: true } before the page loads, to let a
 * software renderer (headless Chromium's SwiftShader) through the gate. */
import { createCourt2d, warm as warm2d, planRun } from './court2d.js?b=6726339c2e';
import { createSound } from './sound.js?b=6726339c2e';

export const THREE = '/shut-the-door/3d/vendor/three-0.170.0/three.module.min.js';
/* LEAD: game seconds before the release that the 3D takes over (the gather). */
export const LEAD = 0.32;
const FPS_MIN = 40, WATCH = 0.5, FADE = 0.22, TAG = 1.6, MAX_DPR = 2;
/* The replay: this much of real speed, and how long the ball plays out. */
const REPLAY_RATE = 0.42, REPLAY_OUT = 3.2, REPLAY_IDLE = 200;
/* A winner's room stays alive behind the card this long (wall seconds), then holds still. */
const PARTY = 7;

const OPTS = () => (typeof window !== 'undefined' && window.__shotCamOpts) || {};
const reduced = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const idle = (fn, timeout = 1200) => typeof requestIdleCallback === 'function' ? requestIdleCallback(fn, { timeout }) : setTimeout(fn, 60);
const breathe = () => new Promise(r => idle(r, 400));

/* What the checks read. */
const STATUS = { state: 'idle', why: null, shown: 0, dropped: 0, fps: null, cutMs: null, on: false, sk: null, after: null, cam: null, angle: null, angles: null, chip: null, span: false, lead: false, stats: null, probe: null, party: false, replay: 'none', replays: 0, warmMs: null };
if (typeof window !== 'undefined') Object.defineProperty(window, '__shotCam', { get: () => Object.assign({}, STATUS), configurable: true });

/* For perf scripts only: time the scene's own picture (see shotcam3d.js bench). */
if (typeof window !== 'undefined') window.__shotCamBench = (n, off) => (SCENE ? SCENE.bench(n, off) : null);

/* ---------- the gate ---------- */
let GATE = null;
export function gate() {
  if (GATE) return GATE;
  const no = why => (GATE = { ok: false, why });
  if (typeof window === 'undefined' || typeof document === 'undefined') return no('no-dom');
  const n = navigator, o = OPTS();
  if (o.off) return no('off');
  if (n.deviceMemory != null && n.deviceMemory < 4) return no('memory');
  if (n.hardwareConcurrency != null && n.hardwareConcurrency < 4) return no('cores');
  try {
    const c = document.createElement('canvas'), gl = c.getContext('webgl2');
    if (!gl) return no('no-webgl2');
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    const name = String(dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER) || '');
    const lose = gl.getExtension('WEBGL_lose_context');
    if (lose) lose.loseContext();
    if (/swiftshader|llvmpipe|softpipe|software|basic render/i.test(name) && !o.software) return no('software');
  } catch (e) { return no('no-webgl2'); }
  return (GATE = { ok: true, why: null });
}

/* ---------- the loader (one scene a page) ---------- */
let HOST = null;      // the hybrid that owns the 3D canvas
let SCENE = null, LOADING = null, WARM_ASKED = false;
function stageSize(cv) {
  const r = (cv.parentElement || cv).getBoundingClientRect();
  return { w: Math.max(1, Math.round(r.width)), h: Math.max(1, Math.round(r.height)), dpr: Math.min(MAX_DPR, window.devicePixelRatio || 1) };
}
function load() {
  if (LOADING || !HOST) return LOADING;
  const g = gate();
  if (!g.ok) { STATUS.state = 'off'; STATUS.why = g.why; return null; }
  if (reduced()) { STATUS.state = 'off'; STATUS.why = 'reduced-motion'; return null; }
  STATUS.state = 'loading';
  const host = HOST;
  LOADING = (async () => {
    const [T, M] = await Promise.all([import(THREE), import('./shotcam3d.js?b=6726339c2e')]);
    await breathe();
    const t0 = performance.now();
    const sc = M.createScene(T, host.c3);
    host.c3.addEventListener('webglcontextlost', e => { e.preventDefault(); fail('context-lost'); });
    const s = stageSize(host.cv);
    await sc.warm(s.w, s.h, s.dpr, breathe);
    SCENE = sc; STATUS.state = 'ready'; STATUS.warmMs = Math.round(performance.now() - t0);
    host.onReady();
  })().catch(e => { fail('load: ' + (e && e.message || e)); });
  return LOADING;
}
function fail(why) {
  STATUS.state = 'failed'; STATUS.why = why; SCENE = null;
  if (HOST) HOST.hide3d();
}

/* Start the download once the stage is on screen (the clipboard), never
   before: the home screen pays nothing. */
function arm() {
  if (!HOST || !WARM_ASKED || LOADING) return;
  const go = () => idle(() => load(), 1500);
  const el = HOST.cv.parentElement;
  if (typeof IntersectionObserver === 'function' && el) {
    const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { io.disconnect(); go(); } });
    io.observe(el);
  } else go();
}
export function warm() {
  warm2d();
  if (WARM_ASKED) return;
  WARM_ASKED = true;
  arm();
}

/* ---------- the hybrid ---------- */
/* between: the frame between two sim frames (run-view.js), for the replay. */
export function createShotCam(cv, inShotSpan, between) {
  const board = createCourt2d(cv);
  const c3 = document.createElement('canvas');
  c3.className = 'surface shot3d'; c3.hidden = true; c3.setAttribute('aria-hidden', 'true');
  cv.after(c3);
  const tag = document.createElement('div');
  tag.className = 'shotcam'; tag.textContent = 'SHOT CAM'; tag.hidden = true; tag.setAttribute('aria-hidden', 'true');
  c3.after(tag);
  /* the replay button: only ever shown after a made winner the 3D carried to its end */
  const again = document.createElement('button');
  again.type = 'button'; again.className = 'replay3d'; again.hidden = true;
  again.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12a8 8 0 1 0 2.6-5.9M4 4v4.5h4.5"/></svg><span>Replay</span>';
  again.setAttribute('aria-label', 'Replay the shot');
  tag.after(again);
  const clockEl = document.getElementById('clock');
  /* the page sets its clock after the picture is drawn: the clock over the
     glass follows the page's the moment it changes, not a frame later */
  if (clockEl && typeof MutationObserver === 'function') new MutationObserver(() => {
    if (showing && SCENE && !RP) { const c = clockNow(); SCENE.setClock(c.clock, c.zero); STATUS.probe = SCENE.probe(); }
  }).observe(clockEl, { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ['class'] });
  let R = null;          // this run: { src, plan, use, cut, t0, ... }
  let showing = false;
  let RP = null;         // a replay in play: { g, w, i, prev, first }

  const self = {
    cv, c3,
    hide3d() {
      STATUS.on = false; stopReplay(); offer(false);
      if (!showing && c3.hidden) return;
      showing = false; c3.hidden = true; tag.hidden = true; c3.style.opacity = '';
    },
    onReady() { if (R && R.src && !R.plan) R.plan = planRun(R.src); }
  };
  HOST = self;
  if (WARM_ASKED) arm();
  // the court put away (back to the clipboard): the 3D goes with it
  if (typeof MutationObserver === 'function') new MutationObserver(() => { if (cv.hidden) self.hide3d(); }).observe(cv, { attributes: true, attributeFilter: ['hidden'] });

  function camStart(frames, run) {
    board.camStart(frames, run);
    self.hide3d();
    STATUS.sk = null; STATUS.after = null; STATUS.span = false; STATUS.lead = false; STATUS.chip = null; STATUS.angle = null; STATUS.angles = null;
    const F = run && run.res && run.res.frames, f0 = F ? F.find(f => f.sk != null) : null;
    R = { src: run || null, plan: null, use: null, cut: null, n: 0, t0: f0 && run.res.shot ? f0.t : null, prev: 0, dropped: false, ended: false, idle: 0 };
    // the 3D's read of the run, in idle time (the board did its own in camStart)
    const mine = R;
    if (run && SCENE) idle(() => { if (R === mine && !mine.plan) mine.plan = planRun(run); }, 800);
  }

  /* At the cut: 3D for this run, or the board. */
  function decide() {
    if (!SCENE || !R.src || reduced() || STATUS.dropped >= 2) return false;
    try { if (!R.plan) R.plan = planRun(R.src); SCENE.setRun(R.plan, OPTS().angles || null); } catch (e) { fail('plan: ' + e.message); return false; }
    return !!(R.plan && R.plan.shot);
  }

  function drop(why) {
    R.dropped = true; STATUS.dropped++; STATUS.why = why;
    self.hide3d();
  }

  /* The page's own clock, for the one over the glass and the light at 0.0. */
  const clockNow = () => clockEl ? { clock: clockEl.textContent, zero: clockEl.classList.contains('zero') } : { clock: null, zero: false };
  /* Where the board's camera is: the feet at the middle of the stage and how many it shows top to bottom. */
  function boardFrame(s) {
    const v = board.view();
    return v && v.s ? { cx: (s.w / 2 - v.ox) / v.s, cy: (s.h / 2 - v.oy) / v.s, span: s.h / v.s } : null;
  }

  function draw(fr, opts = {}) {
    stopReplay(); offer(false);
    /* the span: LEAD before the release (the gather), the ball in the air, the ball playing out */
    const lead = !!(R && fr && !opts.hold && !opts.after && fr.sk == null && R.t0 != null && fr.t <= R.t0 + LEAD && fr.t >= R.t0 - 0.05);
    const span = R && fr && !opts.hold && (lead || inShotSpan(fr, opts));
    STATUS.span = !!span; STATUS.lead = lead;
    if (!span) { self.hide3d(); return board.draw(fr, opts); }
    if (R.use == null) R.use = decide();
    if (!R.use || R.dropped || !SCENE) { self.hide3d(); return board.draw(fr, opts); }
    const now = performance.now();
    const first = R.cut == null;
    if (first) { R.cut = now; R.prev = now; STATUS.shown++; STATUS.fps = null; }
    const dt = Math.min(0.1, (now - R.prev) / 1000); R.prev = now;
    const since = (now - R.cut) / 1000;
    // the dissolve: the board under it till the 3D has the whole stage
    const u = Math.min(1, since / FADE);
    if (u < 1) board.draw(fr, opts);
    const s = stageSize(cv);
    try {
      SCENE.resize(s.w, s.h, s.dpr);
      SCENE.draw(fr, Object.assign({}, opts, clockNow(), first ? { from: boardFrame(s) } : null), dt, first);
    } catch (err) { fail('draw: ' + (err && err.message)); return board.draw(fr, opts); }
    if (!showing) { showing = true; c3.hidden = false; }
    STATUS.on = true; STATUS.sk = fr.sk; STATUS.after = opts.after ? opts.after.t : null; STATUS.cam = SCENE.camMode(); STATUS.angle = SCENE.camAngle(); STATUS.chip = SCENE.chipBox(); STATUS.stats = SCENE.stats(); STATUS.probe = SCENE.probe();
    if (first) STATUS.angles = SCENE.angles();
    c3.style.opacity = u >= 1 ? '' : String(u * u * (3 - 2 * u));
    tag.textContent = 'SHOT CAM'; tag.classList.remove('rep'); tag.hidden = since > TAG;
    if (first) STATUS.cutMs = performance.now() - now;
    /* the run carried to its end: once the frames stop coming (the card is up)
       a winner offers its replay, and its room keeps celebrating behind the card */
    R.ended = !!(opts.after && opts.after.made && R.plan && R.plan.winner);
    clearTimeout(R.idle);
    if (R.ended) { const mine = R; R.last = { fr, opts }; R.idle = setTimeout(() => { if (R === mine && showing && !RP) { offer(true); party(mine); } }, REPLAY_IDLE); }
    // the watchdog: the frame rate over the first half second (the cut's own frame not counted)
    if (!first && !R.watched) {
      R.n++;
      if (R.n === 1) R.t0w = now;
      const span = (now - R.t0w) / 1000;
      if (span >= WATCH || (R.n >= 4 && span > 0 && (R.n - 1) / span < 20)) {
        R.watched = true; STATUS.fps = Math.round((R.n - 1) / Math.max(span, 1e-3));
        if (STATUS.fps < FPS_MIN && !OPTS().noWatch) { drop('slow ' + STATUS.fps + ' fps'); return board.draw(fr, opts); }
      }
    }
  }

  /* The celebration, kept going once the page has stopped asking for frames:
     the same last frame, the wall clock running (the crowd, the confetti, the
     camera's drift). It stops for a replay, a new run or the court put away. */
  function party(mine) {
    let prev = performance.now(), left = PARTY;
    STATUS.party = true;
    function tick(now) {
      if (R !== mine || !showing || RP || !SCENE || left <= 0) { STATUS.party = false; return; }
      const dt = Math.min(0.05, (now - prev) / 1000); prev = now; left -= dt;
      const s = stageSize(cv);
      try { SCENE.resize(s.w, s.h, s.dpr); SCENE.draw(mine.last.fr, Object.assign({}, mine.last.opts, clockNow()), dt, false); } catch (err) { fail('party: ' + (err && err.message)); return; }
      STATUS.angle = SCENE.camAngle(); STATUS.probe = SCENE.probe();
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }

  /* ---------- the replay ---------- */
  function offer(on) {
    if (again.hidden === !on) return;
    again.hidden = !on;
    STATUS.replay = on ? 'offered' : RP ? 'playing' : 'none';
  }
  function stopReplay() {
    if (!RP) return;
    RP = null; tag.hidden = true; tag.classList.remove('rep');
    STATUS.replay = 'none';
  }
  function replay() {
    if (!SCENE || !R || !R.ended || !showing || RP || reduced()) return;
    const F = R.src.res.frames, T0 = R.t0 + LEAD;
    let i = 0;
    while (i < F.length - 1 && F[i + 1].t >= T0) i++;
    const mine = RP = { i, g: Math.min(F[i].t, T0), w: 0, prev: performance.now(), first: true, run: R };
    offer(false); STATUS.replay = 'playing'; STATUS.replays++;
    tag.textContent = 'REPLAY'; tag.classList.add('rep'); tag.hidden = false;
    const angle = (SCENE.angles() || {}).replay || 'net', last = F[F.length - 1], seed = R.src.res.seed;
    function tick(now) {
      if (RP !== mine || R !== mine.run || !SCENE || !showing) return;
      const raw = Math.min(0.05, (now - mine.prev) / 1000), dt = raw * REPLAY_RATE; mine.prev = now;
      let fr, after = null;
      if (mine.i < F.length - 1) {
        mine.g -= dt;
        while (mine.i < F.length - 1 && F[mine.i + 1].t >= mine.g) mine.i++;
        const a = F[mine.i], b = F[mine.i + 1];
        fr = b && between ? between(a, b, a.t > b.t ? Math.max(0, Math.min(1, (a.t - mine.g) / (a.t - b.t))) : 0) : a;
      } else { if (!mine.w) createSound().swish(); mine.w += dt; fr = last; after = { t: mine.w, made: true, seed }; }
      const s = stageSize(cv);
      try {
        SCENE.resize(s.w, s.h, s.dpr);
        SCENE.draw(fr, { after, replay: angle, clock: Math.max(0, fr.t).toFixed(1), zero: false }, mine.first ? 0 : dt, mine.first);
      } catch (err) { fail('replay: ' + (err && err.message)); return; }
      mine.first = false;
      STATUS.angle = SCENE.camAngle(); STATUS.cam = SCENE.camMode(); STATUS.probe = SCENE.probe();
      if (mine.w >= REPLAY_OUT * REPLAY_RATE) { RP = null; tag.hidden = true; tag.classList.remove('rep'); offer(true); return; }
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }
  again.addEventListener('click', e => { e.stopPropagation(); replay(); });

  function drawAnswer(o) { self.hide3d(); board.drawAnswer(o); }

  /* a resize or a card coming up: the last picture again, in whichever view it was */
  function redraw() {
    if (showing && SCENE) { const s = stageSize(cv); SCENE.resize(s.w, s.h, s.dpr); SCENE.render(); board.redraw(); return; }
    board.redraw();
  }

  return { draw, drawAnswer, camStart, redraw, view: () => board.view() };
}
