/* THE RUN VIEW: which renderer draws a play on the court, and the one
 * thing every renderer shares (the frame between two sim frames).
 *
 * A renderer is createX(canvas) returning
 *   draw(fr, opts)      one frame. opts: cam, focus, after, spin, hold, debug
 *   drawAnswer(o)       the answer cutaway: { kind, seed, k, after }
 *   camStart(frames, run)  a new run: every frame it will show, and { res, play }
 *   redraw()            the last picture again (a resize, a card coming up)
 *   view()              the camera, { s, ox, oy } in CSS px (check-browser reads it)
 * and warm() builds what it can before the first Run It.
 *
 * THE SWITCH. RUN_VIEW names the renderer; client.js asks for nothing else.
 *   board    Phase 1 (2026-11-19): the tactics board (court2d.js), the whole run.
 *   hybrid   Phase 2 (2026-11-22), the one in play: the board for the play,
 *            then the release to finish span (inShotSpan: the frames with the
 *            ball up, fr.sk set, and the after-ball, opts.after) on the 3D shot
 *            cam (shotcam.js, its scene shotcam3d.js, its players figures3d.js)
 *            on a canvas of its own. A device that fails its gate, reduced
 *            motion, a slow first half second or a scene not loaded by the
 *            release all keep the board for the run.
 * client.js, the timing, the captions and the card do not change.
 *
 * THE EAR (2026-12-10). Every renderer is wrapped with one: it hears the
 * frames go by and asks sound.js for what a gym sounds like, all read off the
 * sim's frame, nothing invented: the crowd under the play (rising as the
 * clock runs down, up again with the ball in the air), a sneaker when a man
 * plants or a defender closes out, the pass leaving and the catch, the
 * dribble on the move. The make, the miss and the horn stay client.js's. */
import { createCourt2d, warm as warm2d } from './court2d.js?b=26b670ee81';
import { createShotCam, warm as warmShotCam } from './shotcam.js?b=26b670ee81';
import { createSound } from './sound.js?b=26b670ee81';
import { IDS } from './playbook.js?b=26b670ee81';

const RENDERERS = {
  board: { create: createCourt2d, warm: warm2d },
  hybrid: { create: cv => createShotCam(cv, inShotSpan, between), warm: warmShotCam }
};
export const RUN_VIEW = 'hybrid';

export function createRunView(cv, kind = RUN_VIEW) {
  const v = (RENDERERS[kind] || RENDERERS.board).create(cv), ear = createEar();
  return Object.assign({}, v, {
    camStart(frames, run) { ear.start(); return v.camStart(frames, run); },
    draw(fr, opts) { ear.hear(fr, opts || {}); return v.draw(fr, opts); }
  });
}

/* ---------- the ear ---------- */
/* How loud the room is, 0 to 1: the clock running down, the ball in the air, the ball coming down. */
export function roomLevel(fr, opts = {}) {
  if (!fr) return 0;
  if (opts.hold) return 0.3;
  if (opts.after) return opts.after.made ? 0.85 : Math.max(0.2, 0.6 - opts.after.t * 0.4);
  if (fr.sk != null) return 0.72 + 0.23 * fr.sk;
  return 0.32 + 0.33 * (1 - Math.max(0, Math.min(1, fr.t / 10)));
}
/* Does this change of pose plant a foot hard enough to hear? (sim.js POSE) */
export function plants(def, was, now) {
  if (was === now) return false;
  if (def) return now === 4 || now === 3 || (was === 2 && now === 1) || (was === 1 && now === 2) || (was === 2 && now === 0);
  return (was === 1 || was === 2) && (now === 0 || now === 4 || now === 5 || now === 6 || now === 8);
}
const SQUEAK_GAP = 0.16;   // game seconds between two squeaks
function createEar() {
  const sound = createSound();
  /* what was asked for, for the checks (read only) */
  const heard = {};
  sound.onCue = name => { heard[name] = (heard[name] || 0) + 1; };
  if (typeof window !== 'undefined') Object.defineProperty(window, '__runEar', { get: () => Object.assign({ bed: sound.bedLevel }, heard), configurable: true });
  let prev = null, lastSq = 1e9;
  return {
    start() { prev = null; lastSq = 1e9; for (const k of Object.keys(heard)) delete heard[k]; },
    hear(fr, opts) {
      sound.bed(roomLevel(fr, opts));
      if (!fr || opts.hold || opts.after || !fr.k) { prev = null; return; }
      const p = prev;
      prev = { t: fr.t, h: fr.h, sk: fr.sk, k: fr.k, g: fr.g };
      if (!p || fr.t > p.t || p.t - fr.t > 0.5 || !p.k) return;
      if (fr.sk == null && p.sk == null) {
        if (p.h && !fr.h) sound.pass();
        if (!p.h && fr.h) sound.grab();
      }
      // the dribble on the move: once a stride
      const hi = fr.h ? IDS.indexOf(fr.h) : -1;
      if (hi >= 0 && fr.k[hi] === 2 && p.g && fr.g && fr.g[hi] % 50 < p.g[hi] % 50) sound.tick();
      // a sneaker: somebody planted
      if (lastSq - fr.t >= SQUEAK_GAP) for (let n = 0; n < 10; n++) if (plants(n >= 5, p.k[n], fr.k[n])) { sound.squeak(); lastSq = fr.t; break; }
    }
  };
}
export function warm(kind = RUN_VIEW) { const r = RENDERERS[kind] || RENDERERS.board; if (r.warm) r.warm(); }

/* The span a shot cam would own: the ball in the air, then playing out. */
export const inShotSpan = (fr, opts) => !!fr && (fr.sk != null || !!(opts && opts.after));

/* ---------- between two frames ---------- */
const lerp = (a, b, u) => a + (b - a) * u;
function lerpAng(a, b, u) { const d = ((b - a + 540) % 360) - 180; return (a + d * u + 360) % 360; }
function lerpWrap(a, b, u) { let d = b - a; if (d < -50) d += 100; if (d > 50) d -= 100; return (a + d * u + 100) % 100; }

/* The sim records 30 frames a second; the screen runs at 60 or more. This is
   the frame between a and b, u of the way (0 to 1). */
export function between(a, b, u) {
  if (!b || u <= 0) return a;
  if (u >= 1) return b;
  const arr = (p, q, fn = lerp) => p && q && p.length === q.length ? p.map((v, i) => fn(v, q[i], u)) : p;
  // a catch or a release is a hand off, not a slide: the ball snaps with its frame
  const ballJump = a.h !== b.h && a.h && b.h;
  return Object.assign({}, a, {
    t: lerp(a.t, b.t, u), o: arr(a.o, b.o), x: arr(a.x, b.x), b: ballJump ? (u < 0.5 ? a.b : b.b) : arr(a.b, b.b),
    f: arr(a.f, b.f, lerpAng), g: arr(a.g, b.g, lerpWrap),
    sk: a.sk != null && b.sk != null ? lerp(a.sk, b.sk, u) : a.sk,
    k: u < 0.5 ? a.k : b.k, h: u < 0.5 ? a.h : b.h, s: u < 0.5 ? a.s : b.s
  });
}
