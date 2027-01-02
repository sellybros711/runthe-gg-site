/* A PAGE THAT GOES A STEP AT A TIME, for a check that looks at a scene frame by frame. What it finds is then the same on a machine that draws sixty frames a second and on one that draws two.
 *
 *   const clock = await stepped(page)     before the page is opened. It loads and plays on real time, and every page it opens after that does too
 *   await clock.hold()                    the page's own time stands still: performance.now, Date.now, its frames and its timers. What was waiting for a moment to come still waits for it
 *   await clock.step(ms, n)               n times: ms go by, what was due runs, one frame
 *   await clock.until(f, arg, ms, by)     step till f says yes in the page, for at most ms of the page's own time
 *
 * It is not Playwright's clock: 1.49, which CI has, plays every frame that was missed one by one, and a slow machine never gets to the end of them.
 * ONE STEP IN TEN IS DRAWN. In the others everything happens but the painting of pixels (the draw calls are still counted): nothing that uses this looks at a pixel, and the painting is nearly all
 * the time a software renderer takes. */
export async function stepped(page) {
  await page.addInitScript(() => {
    const W = window, P = performance, now = P.now.bind(P), date = Date.now, raf = W.requestAnimationFrame.bind(W), caf = W.cancelAnimationFrame.bind(W), st = W.setTimeout.bind(W), ct = W.clearTimeout.bind(W);
    let held = false, t = 0, ids = 1e9, blind = false; const T = new Map(), F = new Map(), day = date(), load = now();
    P.now = () => (held ? t : now()); Date.now = () => (held ? Math.round(day + t - load) : date());
    W.requestAnimationFrame = (f) => { const id = ++ids, o = { f, real: 0 }; F.set(id, o); if (!held) o.real = raf((at) => { if (held) { o.real = 0; return; } F.delete(id); f(at); }); return id; };
    W.cancelAnimationFrame = (id) => { const o = F.get(id); if (o) { if (o.real) caf(o.real); F.delete(id); } };
    const arm = (id, o) => { o.real = st(() => { if (held || !T.has(id)) return; if (o.every != null) { o.due = now() + o.every; arm(id, o); } else T.delete(id); o.run(); }, Math.max(0, o.due - now())); };
    const add = (f, ms, a, every) => { const id = ++ids, d = Math.max(0, +ms || 0), o = { due: P.now() + d, every: every ? Math.max(1, d) : null, run: () => (typeof f === 'function' ? f(...a) : 0), real: 0 }; T.set(id, o); if (!held) arm(id, o); return id; };
    W.setTimeout = (f, ms, ...a) => add(f, ms, a, false); W.setInterval = (f, ms, ...a) => add(f, ms, a, true);
    W.clearTimeout = W.clearInterval = (id) => { const o = T.get(id); if (o) { ct(o.real); T.delete(id); } };
    for (const G of [W.WebGLRenderingContext, W.WebGL2RenderingContext]) for (const k of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced', 'drawRangeElements']) { const f = G && G.prototype[k]; if (f) G.prototype[k] = function (...a) { if (!blind) return f.apply(this, a); }; }
    W.__clock = {
      hold() { if (held) return; t = now(); held = true; for (const o of T.values()) ct(o.real); },
      step(ms, see) {
        t += ms; blind = !see; const fell = [];
        for (const [id, o] of [...T].filter(([, o]) => o.due <= t).sort((a, b) => a[1].due - b[1].due)) { if (!T.has(id)) continue; if (o.every != null) o.due = t + o.every; else T.delete(id); try { o.run(); } catch (e) { fell.push(e); } }
        const L = [...F]; for (const [id, o] of L) if (F.delete(id)) try { o.f(t); } catch (e) { fell.push(e); }
        blind = false; for (const e of fell) st(() => { throw e; });   // as it would have been: told, and the rest goes on
      },
    };
  });
  let n = 0; const clock = {
    hold: () => page.evaluate(() => window.__clock.hold()),
    async step(ms, times = 1) { for (let i = 0; i < times; i++) await page.evaluate(([ms, see]) => window.__clock.step(ms, see), [ms, n++ % 10 === 0]); },
    async until(f, arg, ms = 120000, by = 200) { for (let t = 0; ; t += by) { if (await page.evaluate(f, arg)) return true; if (t >= ms) return false; await clock.step(by); await new Promise(r => setTimeout(r, 5)); /* a file on its way needs real time */ } },
  };
  return clock;
}
