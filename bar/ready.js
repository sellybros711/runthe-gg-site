/* Run The Pub: what the next view needs, made ready before it is shown.
 *
 * The first time a phone draws a thing it builds the thing's shader and sends its shape and its pictures to the card, and the page stands still until that is
 * done. The pour is some thirty shaders nobody had drawn yet, so the first one of a visit froze with the room's buttons already gone (the owner, 2026-12-24:
 * "When I go to pour the screen freezes like this sometimes before jumping to the pour screen"). So it is done here, ahead, a little on every other frame:
 *
 *   build   asks for a thing's shaders and does not wait. The browser makes them on its own threads, where it can (KHR_parallel_shader_compile)
 *   finish  takes in the ones that are made. Where a browser will not say (no such extension) each is waited for by itself, one a frame
 *   draw    draws the thing once, tiny, under the picture that is about to be drawn over it. That is what sends it to the card, and on an iPhone it is also
 *           when the last piece of a shader is made
 *
 * It knows nothing of the pub. `add` takes a list of small steps (a generator, one step a `yield`, WAIT for "not yet"), `run` does as many as fit
 * in `ms`, and one at the least: a tenth of a frame while you play, half of one when somebody is standing at the taps. */
import * as THREE from './three.min.js?v=1';
import { bare, goLite, fades, asLite } from './look.js?v=36';

export const WAIT = 'wait';
/* how many shaders are not here yet? Takes in one at the least, and more while `ms` lasts. Also the pictures' own renderer's (snap.js) */
export function finisher(renderer) {
  const done = new WeakSet(), says = renderer.extensions.has('KHR_parallel_shader_compile');
  return (ms) => {
    const t = performance.now(); let left = 0, full = false;
    for (const p of renderer.info.programs) {
      if (done.has(p)) continue;
      if (full || (says && !p.isReady())) { left++; continue; }
      p.getUniforms(); done.add(p); full = performance.now() - t >= ms;
    }
    return left;
  };
}
export function createReady(renderer) {
  const lanes = []; let n = 0, moved = 0, seen = 0, quiet = 0, worst = 0, worstAt = '', spent = 0, heavy = 0;
  const finish = finisher(renderer), says = renderer.extensions.has('KHR_parallel_shader_compile');
  const build = (o, camera, scene) => { const was = renderer.info.programs.length; renderer.compile(o, camera, scene); if (renderer.info.programs.length > was) heavy++; };
  const vp = new THREE.Vector4(), drawable = (o) => o.isMesh || o.isPoints || o.isLine || o.isSprite;
  /* only these, whatever hides them: they and the lights share a layer nobody else is on for the length of the draw */
  function draw(scene, camera, list) {
    heavy++;
    const undo = [], set = (o, k, v) => { const was = o[k]; if (was === v) return; undo.push(() => { o[k] = was; }); o[k] = v; };
    const L = 1 << 30, on = (o) => set(o.layers, 'mask', o.layers.mask | L);
    scene.traverse(o => { if (o.isLight) on(o); });
    for (const o of list) { on(o); set(o, 'frustumCulled', false); if (o.isInstancedMesh && !o.count) set(o, 'count', 1); for (let p = o; p && p !== scene; p = p.parent) set(p, 'visible', true); }
    set(camera.layers, 'mask', L); set(renderer.shadowMap, 'autoUpdate', false);
    renderer.getViewport(vp); renderer.setViewport(0, 0, 8, 8);
    try { renderer.render(scene, camera); } finally { renderer.setViewport(vp); for (const f of undo.reverse()) f(); }
  }
  /* one thing for every material whose shader is to be made, or (`all`, once they are) one for every shader. The ones cut flat by a plane are left to whoever knows the plane (pov.js) */
  function kinds(root, all) {
    const out = new Map(); root.traverse(o => { if (!drawable(o)) return; for (const m of [].concat(o.material || [])) { const now = all && renderer.properties.get(m).currentProgram, k = (now ? now.id + ' ' : m.uuid) + !!o.isInstancedMesh + !!o.instanceColor; if (!out.has(k) && (all || !(m.clippingPlanes && m.clippingPlanes.length))) out.set(k, o); } });
    return [...new Set(out.values())];
  }
  const drawables = (root) => { const out = []; root.traverse(o => { if (drawable(o)) out.push(o); }); return out; };

  const add = (name, steps, key) => { moved = performance.now(); lanes.push({ name, steps, key, waits: false }); };
  /* somebody is waiting for this one */
  const first = (key) => { const i = lanes.findIndex(l => l.key === key); if (i > 0) lanes.unshift(lanes.splice(i, 1)[0]); };
  /* one step. A list that has to wait for the browser goes to the back, so the others get on. False when there is nothing to do but wait */
  const step = () => {
    const l = lanes[0]; if (!l) return false; const t = performance.now(), r = l.steps.next(), took = performance.now() - t; spent += took; if (took > worst) { worst = took; worstAt = l.name + ' ' + (l.n | 0); } l.n = (l.n | 0) + 1;
    l.waits = !r.done && r.value === WAIT; if (!l.waits) { n++; moved = performance.now(); } if (r.done || l.waits) lanes.splice(lanes.indexOf(l), 1); if (l.waits) lanes.push(l);
    return lanes.some(x => !x.waits);
  };
  /* what a new shader or a first draw costs is paid where this clock cannot see it: so one a frame, or `most` */
  const run = (ms, most = 1) => { const t = performance.now(); heavy = 0; while (step() && performance.now() - t < ms && heavy < most); if (moved === seen) quiet++; else { seen = moved; quiet = 0; } };
  /* how long nothing has been done, and a few frames of it: on a slow phone one frame can be seconds, and that is the work itself and not a wait */
  const still = () => quiet < 5 ? 0 : performance.now() - moved;

  /* A NEW LIGHT IS A NEW SHADER FOR EVERYTHING IT CAN FALL ON. So a thing with a lamp in it (a jukebox, a TV) is let into the room when the room's shaders for one
     lamp more are made. `lit(f)` runs f with it there, and nobody sees that */
  function* brighter(scene, camera, lit, then) {
    const seen = new Set(), list = []; lit(() => scene.traverseVisible(o => { if (drawable(o)) for (const m of [].concat(o.material || [])) if (!seen.has(m.uuid + !!o.isInstancedMesh)) { seen.add(m.uuid + !!o.isInstancedMesh); list.push([o, m]); } }));
    const mine = []; for (const [o, m] of list) { lit(() => { build(o, camera, scene); const p = renderer.properties.get(m).currentProgram; if (p && !mine.some(x => x[0] === p.id)) mine.push([p.id, o]); }); yield; }
    yield* made();
    for (const [, o] of mine) { lit(() => draw(scene, camera, [o])); yield; }
    then();
  }

  /* WHAT IS HIDDEN IN THE ROOM NOW and will be seen later (the sun's beams, a pint, the bubbles over a head): its shaders are made, and drawn once each */
  function* hidden(scene, camera) {
    const got = [], list = []; const walk = (o, off) => { off = off || !o.visible; if (off && drawable(o)) list.push(o); for (const c of o.children) walk(c, off); }; walk(scene, false);
    const seen = new Set(); for (const o of list) for (const m of [].concat(o.material || [])) { const k = m.uuid + !!o.isInstancedMesh; if (seen.has(k)) continue; seen.add(k); got.push([o, m]); build(o, camera, scene); yield; }
    yield* made();
    const ids = new Set(); for (const [o, m] of got) { const p = renderer.properties.get(m).currentProgram; if (!p || ids.has(p.id)) continue; ids.add(p.id); draw(scene, camera, [o]); yield; }
  }
  /* until every shader asked for is made. Ten seconds of a phone drawing is long enough to wait: past that the first draw makes what is left. So it is, one
     draw a frame, in a browser that cannot say when they are. One taken in is something done: a slow phone takes in one a frame for longer than the six seconds
     `still` is given (render.js), and used to be sent into a pour with half its shaders to make */
  function* made() { for (let i = 0, was = 0; says && i < 600; i++) { const left = finish(4); if (!left) return; if (left < was) moved = performance.now(); was = left; yield WAIT; } }
  /* a thing in another of its paints, for as long as `f` runs */
  const as = (o, m, c) => (f) => { const was = o.material; o.material = Array.isArray(was) ? was.map(x => x === m ? c : x) : c; try { asLite(() => f(o)); } finally { o.material = was; } };
  /* THE SHINE COMES OFF (render.js `lite`), in one frame and with nothing to wait for: every surface that shines or has its relief in its shader gets a plain twin first, and only when the
     twins' shaders are made does the shine go. It used to go at once, and a phone that could not keep up then stood still to build the lot again.
     `places` says where to look, and is asked again before the shine goes: the pour's file can come, or a new bottle, while the twins are being made. What came
     then used to lose its shine with no twin, and the first pour stood still for it */
  function* lite(places) {
    const twins = [], seen = new Set(), ids = new Set(); let done = 0;
    const fresh = () => { const out = []; for (const [scene, camera] of places()) for (const o of drawables(scene)) for (const m of [].concat(o.material || [])) { const k = m.uuid + !!o.isInstancedMesh; if (fades(m) && !seen.has(k)) { seen.add(k); out.push([scene, camera, o, m]); } } return out; };
    for (let list = fresh(); list.length; list = fresh()) {
      for (const [scene, camera, o, m] of list) { const c = bare(m), wearing = as(o, m, c); twins.push([c, wearing, scene, camera]); wearing(() => build(o, camera, scene)); yield; }
      yield* made();
      /* each is drawn once too, then they are let go together */
      for (; done < twins.length; done++) { const [c, wearing, scene, camera] = twins[done], p = renderer.properties.get(c).currentProgram; if (!p || ids.has(p.id)) continue; ids.add(p.id); wearing((o) => draw(scene, camera, [o])); yield; }
    }
    const all = places(); goLite(...all.map(p => p[0])); yield;
    /* the ones not on screen take theirs too, before the twins go */
    for (const [scene, camera] of all) for (const o of kinds(scene)) { build(o, camera, scene); yield; }
    for (const [c] of twins) c.dispose();
  }
  return { add, first, run, build, draw, made, kinds, drawables, hidden, brighter, lite, still, busy: (name) => lanes.some(l => !name || l.name === name), stats: () => ({ n, spent, worst, worstAt, left: lanes.map(l => l.name) }) };
}
