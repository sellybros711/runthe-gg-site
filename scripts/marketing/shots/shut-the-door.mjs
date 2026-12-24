/* Shut The Door: today's daily as a guest. Pick the cutter, put it on a corner, throw, watch it. Pitch after pitch
   until the inning ends one way or the other. Every take is a different at bat. */
export const page = '/shut-the-door/';
export const seconds = 600;
export async function setup(page, t) {
  await t.hold(7000);
  await t.tap(page.locator('button:visible, a:visible').filter({ hasText: /TAKE THE MOUND/i }).first());
  await t.until(() => /pick a pitch/i.test(document.body.innerText), 20000);
  await t.hold(1200);
}
const SPOTS = [[0.15, 0.85], [0.85, 0.9], [0.2, 0.75], [0.8, 0.8], [0.5, 0.95]];
export async function play(page, t) {
  for (let i = 0; i < 7; i++) {
    const txt = await page.evaluate(() => document.body.innerText);
    if (!/pick a pitch|aim: drag/i.test(txt)) break;
    await t.tap(page.locator('button:visible').filter({ hasText: /cutter/i }).first(), { after: 300 });
    // the strike zone on a 432x768 phone, read off the mound screen
    const box = { x: 206, y: 346, width: 124, height: 139 }, [fx, fy] = SPOTS[i % SPOTS.length];
    await page.mouse.click(box.x + box.width * fx, box.y + box.height * fy); await t.hold(400);
    // The meter: power, then the release. A watcher in the page sees the meter's panel go on (it starts its clock
    // then) and taps it at the sweet spots read from meter.js itself: top power (PERFECT_E), then the ring on
    // its mark, timed from the power stop. The finger shows each tap.
    // The meter: power, then the release. Its clock starts the moment its panel goes on (power) and the moment
    // the ring shows (release), and it reads a tap's own timeStamp. So a watcher notes each start, and each tap
    // carries the time of the stage's sweet spot from meter.js itself: top power (PERFECT_E), then the ring on
    // its mark. A slow frame on this machine then cannot move the pitch. The finger shows each tap.
    await page.evaluate(() => {
      const MT = window.STD_METER;
      let tPow = 0; for (let t = 0, best = 9; t < MT.EFFORT_SWEEP_MS; t++) { const d = Math.abs(MT.powerAt(t) - MT.PERFECT_E); if (d < best) { best = d; tPow = t; } }
      const tapAt = (el, ts) => {
        const r = el.getBoundingClientRect();
        const ev = new PointerEvent('pointerdown', { bubbles: true, cancelable: true, clientX: r.left + r.width / 2, clientY: r.top + r.height * 0.6, pointerType: 'touch', isPrimary: true });
        Object.defineProperty(ev, 'timeStamp', { get: () => ts });
        el.dispatchEvent(ev);
      };
      const when = (ts, fn) => { const w = () => (performance.now() >= ts ? fn() : setTimeout(w, Math.max(1, ts - performance.now()))); w(); };
      window.__stdDone = false;
      window.__stdTaps = new Promise((fin) => { const done = () => { window.__stdDone = true; fin(); };
        let panel = null, ringOn = false;
        const mo = new MutationObserver(() => {
          const now = performance.now();
          const el = document.querySelector('[data-stage]');
          if (el && !panel && el.dataset.stage === 'effort' && el.getBoundingClientRect().width) { panel = el; when(now + tPow, () => tapAt(el, now + tPow)); }
          if (panel && !ringOn && panel.dataset.stage === 'acc') {
            ringOn = true; const at = now + MT.MARK * MT.ringMs(MT.powerAt(tPow));
            when(at, () => { tapAt(panel, at); mo.disconnect(); setTimeout(done, 60); });
          }
        });
        mo.observe(document.body, { subtree: true, childList: true, attributes: true });
        // the first throw loads the pitch and can hold the page for 15 s on a machine with no GPU
        setTimeout(() => { mo.disconnect(); done(); }, 60000);
      });
    });
    await t.tap(page.locator('button:visible').filter({ hasText: /^\s*THROW/i }).first(), { after: 0 });
    // polled, not awaited: under record-stepped.mjs the page's clock moves only while the shot waits
    await t.until(() => window.__stdDone, 90000);
    // the next pitch, or the end of the inning (no pitch to pick for a while)
    const next = await t.until(() => /pick a pitch|aim: drag/i.test(document.body.innerText), 45000).then(() => true, () => false);
    if (!next) break;
    await t.hold(900);
  }
  await t.hold(3000);
}
export async function snaps(page, t, snap) { await play(page, t); await snap('end'); console.log((await page.evaluate(() => document.body.innerText)).slice(0, 400)); }
