/* THE CLIPBOARD. A whiteboard half court where the coach draws the play.
 *
 *   no tool  drag a player to set where he starts (before he has a route)
 *   Move     drag from a player to draw his route (bends become segments)
 *   Screen   the same, and the route ends in a set screen (a short bar)
 *   Pass     tap the man with the ball, then a teammate (a dashed line)
 *   Shoot    tap the man with the ball to make him the shooter (a wavy line)
 *
 * Pointer events only, so a thumb and a mouse are the same input. Every step
 * is numbered in the order it was drawn, which is the order it runs (the
 * order rule, with its overlaps, is at the top of playbook.js). A cut that
 * comes off a screen is labelled with what a coach would call it (pin-down,
 * flare, pick and roll), from the same code the sim uses.
 *
 * FRAMES (the storyboard). The play is drawn picture by picture: Next frame
 * opens a new frame with everyone where the last one left them, and the
 * frames before it show faintly. A new step joins the frame on show. Frames
 * are presentation only: the sim never reads them (playbook.js). */
import { fitView, sizeCanvas, courtLines } from './view.js?b=26b670ee81';
import { COURT, dist } from './court-geo.js?b=26b670ee81';
import { IDS, holderAfter, spotsAfter, shooterOf, problems, labelsOf, beatOf, framesOf, stepsBefore, stepsThrough, addToFrame, playKey } from './playbook.js?b=26b670ee81';
import { startSpots, targetFor, settle } from './defense.js?b=26b670ee81';
import { optionsOf } from './reads.js?b=26b670ee81';

const HIT = 3.4;          // feet: how close a tap must land to a player
const MIN_ROUTE = 2.5;    // feet: shorter than this is a tap, not a route
/* Two players never share a spot (from QA, 2026-12-10): a dragged spot stops
   this far from every other one, a body's width and a little. */
export const MIN_APART = 2.2;

export function createBoard(cv, sc, getPlay, setPlay, ui) {
  let tool = null, drag = null, pickFrom = null, V = null, showH = null;
  const MIN_SHOW = 34, ROOM = 8;
  function showFor(p) {
    let y = 0;
    const at = q => { if (q && Number.isFinite(q.y) && q.y > y) y = q.y; };
    for (const k of Object.keys(p.spots || {})) at(p.spots[k]);
    for (const s of p.steps || []) for (const q of s.pts || []) at(q);
    return Math.min(COURT.H, Math.max(MIN_SHOW, y + ROOM));
  }
  /* the frame on show, and how many there are (the last may be empty, just opened) */
  let beat = 1, frameCount = 1;
  /* WHAT UNDO CAN BRING BACK besides a step (from QA, 2026-12-10): the play
     as it was before Clear, or before a starting spot was dragged. It holds
     only while the play is still what that left (playKey), so an Undo never
     reaches back over a later edit. */
  let stash = null;
  const stashed = () => { try { return !!stash && playKey(play()) === stash.key; } catch (e) { return false; } };
  const keep = (prev, now, what) => { try { stash = { prev, key: playKey(now), what }; } catch (e) { stash = null; } };
  /* have the starting spots been moved off the scenario's set? */
  const spotsMoved = () => { const a = play().spots, b = sc0().spots; return IDS.some(id => !a[id] || !b[id] || dist(a[id], b[id]) > 0.05); };

  const play = () => getPlay();
  const steps = () => play().steps;
  const lastBeat = () => play().steps.reduce((m, st) => Math.max(m, beatOf(st)), 1);
  /* everything drawn so far, up to the end of the frame on show */
  const upTo = () => stepsThrough(play(), beat);
  const sc0 = () => (ui.scenario ? ui.scenario() : sc);
  const commit = p => { setPlay(p); syncFrames(); draw(); };
  function syncFrames() { frameCount = Math.max(lastBeat(), frameCount); if (beat > frameCount) beat = frameCount; }
  function addStep(step) { return addToFrame(play(), beat, step); }

  function hitPlayer(ft, at) {
    let best = null, bd = HIT;
    for (const id of IDS) { const d = dist(ft, at[id]); if (d < bd) { bd = d; best = id; } }
    return best;
  }

  function locked() {
    const shot = play().steps.find(st => st.kind === 'shoot');
    if (shot && beat >= beatOf(shot)) { ui.hint('The shot is the last step. Undo to add more.'); return true; }
    return false;
  }

  function down(e) {
    if (!V) return;
    cv.setPointerCapture && cv.setPointerCapture(e.pointerId);
    const ft = V.ft({ x: e.offsetX, y: e.offsetY });
    const at = spotsAfter(play(), upTo());
    const who = hitPlayer(ft, at);
    if (!tool) {
      if (!who) return;
      if (beat > 1) { ui.hint('Players start where frame 1 has them. Go to frame 1 to move them.'); return; }
      if (steps().some(s => s.who === who || s.from === who || s.to === who)) { ui.hint(who + ' already has a job. Undo or Clear to move him.'); return; }
      drag = { kind: 'spot', who, from: clone(play()), ok: { ...play().spots[who] } };
      return;
    }
    if (tool === 'move' || tool === 'screen') {
      if (!who) { ui.hint('Start the route on a player.'); return; }
      if (locked()) return;
      drag = { kind: tool, who, pts: [at[who]], raw: [at[who]] };
      return;
    }
    if (tool === 'pass') {
      if (locked()) return;
      const h = holderAfter(sc0(), upTo());
      if (!pickFrom) {
        if (who !== h) { ui.hint(h + ' has the ball. Tap him first.'); return; }
        pickFrom = h; ui.hint('Now tap who gets it.'); draw(); return;
      }
      if (!who || who === pickFrom) { pickFrom = null; ui.hint('Pass cancelled.'); draw(); return; }
      const p = addStep({ kind: 'pass', from: pickFrom, to: who }); pickFrom = null;
      commit(p); feedback(p); return;
    }
    if (tool === 'shoot') {
      if (locked()) return;
      if (beat < lastBeat()) { ui.hint('The shot goes in the last frame.'); return; }
      const h = holderAfter(sc0(), upTo());
      if (who !== h) { ui.hint(who ? who + ' needs the ball. Pass to him first.' : 'Tap ' + h + '. He has the ball.'); return; }
      const p = addStep({ kind: 'shoot', who }); ui.hint(''); commit(p);
    }
  }

  function move(e) {
    if (!drag || !V) return;
    const ft = clampFt(V.ft({ x: e.offsetX, y: e.offsetY }));
    if (drag.kind === 'spot') {
      /* never on top of a teammate: pushed out to MIN_APART, or left where it last had room */
      const at = apart(ft, drag.who, play().spots);
      if (!at) return;
      drag.ok = at;
      const p = clone(play()); p.spots[drag.who] = r1(at); setPlay(p); draw(); return;
    }
    const last = drag.raw[drag.raw.length - 1];
    if (dist(last, ft) >= 0.6) { drag.raw.push(ft); drag.pts = simplify(drag.raw, 1.3); draw(); }
  }

  function up() {
    if (!drag) return;
    const d = drag; drag = null;
    if (d.kind === 'spot') {
      const was = d.from.spots[d.who], now = play().spots[d.who];
      if (dist(was, now) > 0.05) { keep(d.from, play(), 'spot'); }
      commit(play()); return;
    }
    const pts = simplify(d.raw, 1.3).slice(1);
    const len = pathLen([d.raw[0], ...pts]);
    if (len < MIN_ROUTE) { ui.hint('Drag farther to draw a route.'); draw(); return; }
    const p = addStep({ kind: d.kind, who: d.who, pts: pts.map(r1) });
    commit(p); feedback(p);
  }

  /* One line on what the step just drawn will do, in the words the sim uses. */
  function feedback(p) {
    let i = -1;
    p.steps.forEach((st, k) => { if (beatOf(st) === beat) i = k; });
    if (i < 0) return;
    const s = p.steps[i], label = labelsOf(sc0(), p)[i];
    const cap = t => t.charAt(0).toUpperCase() + t.slice(1);
    if (label === 'handoff') ui.hint('Handoff. He takes it on the run.');
    else if (label === 'roll') ui.hint('He rolls once the screen is used.');
    else if (label === 'pop') ui.hint('He pops once the screen is used.');
    else if (label) ui.hint(cap(label) + '. He waits for the screen, then comes off it.');
    else if (s.kind === 'screen') ui.hint('Screen set. Draw the cut off it next.');
    else if (s.kind === 'pass') ui.hint('The pass is timed to meet him.');
    else ui.hint('');
  }

  cv.addEventListener('pointerdown', down);
  cv.addEventListener('pointermove', move);
  cv.addEventListener('pointerup', up);
  cv.addEventListener('pointercancel', () => { drag = null; draw(); });

  /* ---------- drawing ---------- */
  function draw() {
    const { w, h, ctx } = sizeCanvas(cv);
    if (w < 60 || h < 60) return;   // its screen is hidden: drawn again when it shows
    /* THE CLIPBOARD'S CROP (2026-11-19). Every play lives within about 36 ft
       of the baseline, yet the whole half court was drawn, so on a short phone
       the players were small and the labels ran into each other. The view
       shows the baseline down to the deepest player or route plus room to
       drag, never under MIN_SHOW ft, and holds still while a finger is down
       (it settles on the next draw after the drag). */
    if (!drag || showH == null) showH = showFor(play());
    V = fitView(w, h, 12, showH);
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#fbfaf6'; ctx.fillRect(0, 0, w, h);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    // the floor
    ctx.strokeStyle = 'rgba(34,50,77,.35)'; ctx.lineWidth = 1.5;
    for (const line of courtLines()) poly(ctx, line.map(V.px));
    const rim = V.px(COURT.RIM);
    ctx.strokeStyle = '#E0533D'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(rim.x, rim.y, 0.75 * V.s, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(34,50,77,.6)'; ctx.lineWidth = 3;
    poly(ctx, [V.px({ x: COURT.RIM.x - 3, y: 4 }), V.px({ x: COURT.RIM.x + 3, y: 4 })]);

    // the steps, in order: earlier frames faint, the frame on show in full, later frames hidden
    const p = play(), S = sc0();
    const before = [], labels = labelsOf(S, p);
    p.steps.forEach((s, i) => {
      const b = beatOf(s), at = spotsAfter(p, before);
      before.push(s);
      if (b > beat) return;
      ctx.globalAlpha = b === beat ? 1 : b === beat - 1 ? 0.22 : 0.1;
      drawStep(ctx, s, at, i + 1, b === beat ? labels[i] : null, b !== beat);
      ctx.globalAlpha = 1;
    });
    if (drag && drag.kind !== 'spot') drawRoute(ctx, drag.pts, drag.kind, 'rgba(34,50,77,.55)');

    // where this frame starts, and where it has got to so far
    const start = spotsAfter(p, stepsBefore(p, beat)), now = spotsAfter(p, upTo());
    const holder0 = holderAfter(S, stepsBefore(p, beat)), holder = holderAfter(S, upTo());
    // defenders: where they set up on frame 1, then shading the frame's start
    const known = ui.scheme ? ui.scheme() : null;
    const xs = known ? scoutSpots(S, { ...p, spots: start }, known) : startSpots(S, { ...p, spots: start });
    for (const xid of Object.keys(S.matchups)) drawX(ctx, V.px(xs[xid]));
    // players: where the frame starts, ghosted where they end up
    for (const id of IDS) {
      if (dist(now[id], start[id]) > 0.5) drawO(ctx, V.px(now[id]), id, { ghost: true });
      drawO(ctx, V.px(start[id]), id, { ball: id === holder0, picked: pickFrom === id });
    }
    if (holder !== holder0 && !shooterOf(p)) ring(ctx, V.px(now[holder]), '#E8742A');
    /* the scoring options (reads.js), numbered where each one catches it, on
       the frame where the play ends. Drawn only: nothing to tap. */
    if (beat >= lastBeat() && p.steps.length) for (const o of optionsOf(S, p)) badge(ctx, V.px(o.at), o.n, o.call);
    ui.changed(p, { beat, frames: frameCount, undo: steps().length > 0 || beat > 1 || stashed(), clear: steps().length > 0 || spotsMoved() });
  }

  function drawStep(ctx, s, at, n, label, faint) {
    const ink = '#22324d';
    if (faint) {
      // an earlier frame: the line only, no numbers or labels
      if (s.kind === 'move' || s.kind === 'screen') drawRoute(ctx, [at[s.who], ...s.pts], s.kind, ink);
      else if (s.kind === 'pass') { ctx.strokeStyle = ink; ctx.lineWidth = 2.2; ctx.setLineDash([7, 6]); poly(ctx, [V.px(at[s.from]), V.px(at[s.to])]); ctx.setLineDash([]); }
      return;
    }
    if (s.kind === 'move' || s.kind === 'screen') {
      const pts = [at[s.who], ...s.pts];
      drawRoute(ctx, pts, s.kind, ink);
      const m = V.px(midOf(pts));
      num(ctx, m, n);
      if (label) tag(ctx, { x: m.x, y: m.y + 16 }, label, ink);
    } else if (s.kind === 'pass') {
      const a = V.px(at[s.from]), b = V.px(at[s.to]);
      ctx.strokeStyle = ink; ctx.lineWidth = 2.2; ctx.setLineDash([7, 6]);
      poly(ctx, [a, b]); ctx.setLineDash([]);
      arrow(ctx, a, b, ink);
      num(ctx, { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, n);
      if (label) tag(ctx, { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 + 16 }, label, ink);
    } else if (s.kind === 'shoot') {
      const a = V.px(at[s.who]), b = V.px(COURT.RIM);
      wavy(ctx, a, b, '#E0533D');
      num(ctx, { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, n, '#E0533D');
    }
  }

  function drawRoute(ctx, ptsFt, kind, ink) {
    const pts = ptsFt.map(V.px);
    ctx.strokeStyle = ink; ctx.lineWidth = 2.6;
    poly(ctx, pts);
    const a = pts[pts.length - 2] || pts[0], b = pts[pts.length - 1];
    if (kind === 'screen') {
      const dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L, k = 0.9 * V.s * 1.4;
      ctx.lineWidth = 3.4; poly(ctx, [{ x: b.x + nx * k, y: b.y + ny * k }, { x: b.x - nx * k, y: b.y - ny * k }]);
    } else arrow(ctx, a, b, ink);
  }

  /* ---------- public ---------- */
  return {
    draw,
    setTool(t) { tool = tool === t ? null : t; pickFrom = null; drag = null; draw(); return tool; },
    get tool() { return tool; },
    /* Undo takes back the last step of the frame on show; an empty frame closes. */
    undo() {
      /* straight after Clear or a dragged spot: that comes back first */
      if (stashed()) {
        const u = stash; stash = null; pickFrom = null;
        setPlay(u.prev); frameCount = lastBeat(); beat = frameCount; draw();
        ui.hint(u.what === 'spot' ? 'Spot moved back.' : 'Your play is back.');
        return;
      }
      const p = clone(play());
      let k = -1;
      p.steps.forEach((st, i) => { if (beatOf(st) === beat) k = i; });
      pickFrom = null;
      if (k >= 0) { p.steps.splice(k, 1); setPlay(p); }
      else if (beat > 1 && beat === frameCount) { frameCount--; beat--; }
      else if (beat > 1) return;
      syncFrames(); draw();
    },
    /* Clear takes the steps off and keeps the floor the coach set. With no
       steps left it puts the spots back on the scenario's set. Undo right
       after brings back what it took. */
    clear() {
      const before = clone(play()), p = clone(before);
      const hadSteps = p.steps.length > 0;
      if (hadSteps) { p.steps = []; delete p.reads; }
      else if (spotsMoved()) p.spots = clone(sc0().spots);
      else return;
      pickFrom = null; beat = 1; frameCount = 1;
      keep(before, p, 'clear');
      commit(p);
      ui.hint(hadSteps ? 'Cleared. Undo brings it back.' : 'Spots reset. Undo brings them back.');
    },
    get canUndo() { return steps().length > 0 || beat > 1 || stashed(); },
    get canClear() { return steps().length > 0 || spotsMoved(); },
    get beat() { return beat; },
    get frames() { return frameCount; },
    /* Go to a frame (1 to frames). */
    setBeat(n) { beat = Math.max(1, Math.min(frameCount, n)); pickFrom = null; drag = null; draw(); },
    /* Next frame: the next one, or a new one when this is the last (not twice empty). */
    nextFrame() {
      pickFrom = null;
      if (beat < frameCount) beat++;
      else if (framesOf(play())[beat - 1] && framesOf(play())[beat - 1].length) { frameCount++; beat = frameCount; }
      else { ui.hint('Draw something in this frame first.'); return false; }
      draw(); return true;
    },
    /* A play swapped in from outside (the playbook): show its last frame. */
    reset() { stash = null; frameCount = lastBeat(); beat = frameCount; pickFrom = null; drag = null; draw(); },
    problems: () => problems(sc, play()),
    view: () => V
  };
}

/* ---------- helpers ---------- */
/* Where the defense sets up when the scout already told you the scheme (a
   ladder level): defense.js's own startSpots with the scheme known, so a 2-3
   shows as a 2-3 on the clipboard. Placed one by one, as the sim places them. */
function scoutSpots(sc, play, scheme) {
  const st = { scheme, O: {}, X: [], ball: { holder: sc.handler, pos: null, flight: null } };
  for (const id of Object.keys(play.spots)) st.O[id] = { id, arch: sc.roster[id].arch, pos: { ...play.spots[id] }, vel: { x: 0, y: 0 } };
  for (const [xid, man] of Object.entries(sc.matchups)) st.X.push({ id: xid, man, holdT: 0, underT: 0 });
  const out = {};
  for (const x of st.X) x.pos = targetFor(x, st, sc.tuning);
  settle(Object.values(st.O), st.X, sc.tuning);
  for (const x of st.X) out[x.id] = x.pos;
  return out;
}
/* A dragged spot, kept MIN_APART from every other player: pushed straight
   out of anyone it lands on. Null when there is no room there (wedged
   between two, or against a line): the spot stays where it last fit. */
export function apart(ft, who, spots) {
  let p = { x: ft.x, y: ft.y };
  for (let pass = 0; pass < 4; pass++) {
    let hit = false;
    for (const id of IDS) {
      if (id === who || !spots[id]) continue;
      const o = spots[id], dx = p.x - o.x, dy = p.y - o.y, d = Math.hypot(dx, dy);
      if (d >= MIN_APART - 1e-6) continue;
      hit = true;
      const ux = d > 1e-6 ? dx / d : 0, uy = d > 1e-6 ? dy / d : 1;
      p = clampFt({ x: o.x + ux * (MIN_APART + 0.01), y: o.y + uy * (MIN_APART + 0.01) });
    }
    if (!hit) return p;
  }
  return IDS.every(id => id === who || !spots[id] || dist(p, spots[id]) >= MIN_APART - 1e-6) ? p : null;
}
const clone = o => JSON.parse(JSON.stringify(o));
const r1 = p => ({ x: Math.round(p.x * 10) / 10, y: Math.round(p.y * 10) / 10 });
const clampFt = p => ({ x: Math.max(0.5, Math.min(COURT.W - 0.5, p.x)), y: Math.max(0.5, Math.min(COURT.H - 0.5, p.y)) });
const pathLen = pts => pts.reduce((s, p, i) => i ? s + dist(pts[i - 1], p) : 0, 0);
function midOf(pts) {
  const L = pathLen(pts) / 2; let acc = 0;
  for (let i = 1; i < pts.length; i++) {
    const d = dist(pts[i - 1], pts[i]);
    if (acc + d >= L) { const k = (L - acc) / (d || 1); return { x: pts[i - 1].x + (pts[i].x - pts[i - 1].x) * k, y: pts[i - 1].y + (pts[i].y - pts[i - 1].y) * k }; }
    acc += d;
  }
  return pts[pts.length - 1];
}

/* Ramer Douglas Peucker: a freehand drag becomes a few straight segments. */
export function simplify(pts, eps) {
  if (pts.length < 3) return pts.slice();
  const a = pts[0], b = pts[pts.length - 1];
  let idx = 0, best = 0;
  for (let i = 1; i < pts.length - 1; i++) {
    const d = perp(pts[i], a, b);
    if (d > best) { best = d; idx = i; }
  }
  if (best <= eps) return [a, b];
  return [...simplify(pts.slice(0, idx + 1), eps).slice(0, -1), ...simplify(pts.slice(idx), eps)];
}
function perp(p, a, b) {
  const dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy);
  if (!L) return Math.hypot(p.x - a.x, p.y - a.y);
  return Math.abs(dy * p.x - dx * p.y + b.x * a.y - b.y * a.x) / L;
}

function poly(ctx, pts) { ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)); ctx.stroke(); }
function arrow(ctx, a, b, ink) {
  const ang = Math.atan2(b.y - a.y, b.x - a.x), k = 9;
  ctx.fillStyle = ink; ctx.beginPath(); ctx.moveTo(b.x, b.y);
  ctx.lineTo(b.x - Math.cos(ang - 0.45) * k, b.y - Math.sin(ang - 0.45) * k);
  ctx.lineTo(b.x - Math.cos(ang + 0.45) * k, b.y - Math.sin(ang + 0.45) * k); ctx.closePath(); ctx.fill();
}
function wavy(ctx, a, b, ink) {
  const dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L, n = Math.max(3, Math.round(L / 14));
  ctx.strokeStyle = ink; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(a.x, a.y);
  for (let i = 1; i <= n * 8; i++) { const t = i / (n * 8), w = Math.sin(t * n * Math.PI * 2) * 4 * (1 - t); ctx.lineTo(a.x + dx * t + nx * w, a.y + dy * t + ny * w); }
  ctx.stroke();
}
function num(ctx, p, n, ink = '#22324d') {
  ctx.fillStyle = '#fff'; ctx.strokeStyle = ink; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.arc(p.x, p.y, 8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = ink; ctx.font = '700 10px DM Sans, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(String(n), p.x, p.y + 0.5);
}
function tag(ctx, p, text, ink) {
  ctx.font = '700 10px DM Sans, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const w = ctx.measureText(text).width + 8;
  ctx.fillStyle = 'rgba(251,250,246,.92)'; ctx.fillRect(p.x - w / 2, p.y - 7, w, 14);
  ctx.fillStyle = ink; ctx.fillText(text, p.x, p.y + 0.5);
}
function drawO(ctx, p, id, o = {}) {
  ctx.globalAlpha = o.ghost ? 0.28 : 1;
  ctx.fillStyle = '#fff'; ctx.strokeStyle = '#22324d'; ctx.lineWidth = 2.2;
  ctx.beginPath(); ctx.arc(p.x, p.y, 13, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#22324d'; ctx.font = '800 12px Outfit, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(id, p.x, p.y + 0.5);
  if (o.ball && !o.ghost) { ctx.fillStyle = '#E8742A'; ctx.beginPath(); ctx.arc(p.x + 10, p.y - 10, 5, 0, Math.PI * 2); ctx.fill(); }
  ctx.globalAlpha = 1;
  if (o.picked) ring(ctx, p, '#E8742A');
}
/* An option's number, up and left of where he ends (the ball dot sits up and right). A
   rounded square, so it never reads as a step's round number on the route (playtest, 2026-12-21). */
function badge(ctx, p, n, call) {
  const x = p.x - 14, y = p.y - 14, h = 8.5, r = 3;
  ctx.fillStyle = call ? '#E8742A' : '#22324d'; ctx.strokeStyle = '#fbfaf6'; ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x - h + r, y - h); ctx.lineTo(x + h - r, y - h); ctx.quadraticCurveTo(x + h, y - h, x + h, y - h + r);
  ctx.lineTo(x + h, y + h - r); ctx.quadraticCurveTo(x + h, y + h, x + h - r, y + h);
  ctx.lineTo(x - h + r, y + h); ctx.quadraticCurveTo(x - h, y + h, x - h, y + h - r);
  ctx.lineTo(x - h, y - h + r); ctx.quadraticCurveTo(x - h, y - h, x - h + r, y - h);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.font = '800 11px Outfit, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(String(n), x, y + 0.5);
}
function ring(ctx, p, c) { ctx.strokeStyle = c; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(p.x, p.y, 17, 0, Math.PI * 2); ctx.stroke(); }
function drawX(ctx, p) {
  ctx.strokeStyle = '#E0533D'; ctx.lineWidth = 3; const k = 7;
  poly(ctx, [{ x: p.x - k, y: p.y - k }, { x: p.x + k, y: p.y + k }]);
  poly(ctx, [{ x: p.x + k, y: p.y - k }, { x: p.x - k, y: p.y + k }]);
}
