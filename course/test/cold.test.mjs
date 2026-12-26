/* THE FIRST REPLAY IN A FRESH PROCESS. The other replay tests time it warm, when the engine has compiled everything; a server that has just
   started has not, and that is most of what a save costs there (course/tools/cold.mjs has the parts, README "The first save" the numbers).
   In a file of its own so the engine it starts from is always new. The limits are not Cloudflare's: a cold replay is well over the free plan's
   10 ms already. They are here so that it cannot quietly
   get much worse: with room for a slow runner they catch a first replay that about doubles, not one a third slower (every shortcut of a
   replay turned off is only that much slower cold, and passes). The warm test in sim.test.mjs is the one that sees those. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { days, cold } from '../tools/cold.mjs';

/* CPU milliseconds of the main thread, for the fastest of the fresh processes. Measured 2026-12-24 on four busy cores, 30 processes a day:
   the medians were 20 to 27 early, 43 to 57 mid and 57 to 67 late (the higher the busier the machine), and CI is about 1.5 times slower. A pause on a shared runner is not the sim's cost, so a day that
   reads over gets ten more tries before it counts: a real regression is over on every one. */
const LIMIT = { early: 45, mid: 85, late: 110 };

test('the first replay in a fresh process stays under its limit, on a new, a grown and a late day, and is the same day', async () => {
  const all = await days();
  assert.equal(all.length, 6);
  for (const d of all) {
    const limit = LIMIT[d.name.split(' ')[0]]; let best = 1e9;
    const go = n => { for (const x of cold(d, n)) best = Math.min(best, x.first); };   // cold() throws if the process, or its second replay, disagrees with the day as it was played
    go(3); for (let k = 0; k < 10 && best >= limit; k++) go(1);
    assert.ok(best < limit, d.name + ': the first replay took ' + best.toFixed(1) + ' ms of CPU, over ' + limit);
  }
});
