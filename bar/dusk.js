/* Run The Pub: the hour of the night, as light.
 *
 * A night opens at golden hour at 6 PM and fades to full night as the clock runs. This file says how far along that is:
 * `minuteOf` reads the sim's clock and `lightAt` turns a minute into the numbers the renderer lights the room with. The
 * curve itself is `CONFIG.light`. Drawing only: it reads the night and changes nothing, and nothing in sim.js may read
 * it. It has no three.js in it, so a test can hold the curve (`test/light.test.mjs`). */
import { minutesIn } from './sim.js?v=108';

/* minutes after opening. Before the sign flips it is 6 PM. Once the bar has closed there is no minute: it is night. */
export function minuteOf(S, cfg) {
  if (S.phase === 'open') return 0;
  if (S.phase === 'service' || S.phase === 'last' || S.phase === 'closing') return Math.max(0, minutesIn(S, cfg));
  return Infinity;
}

const mix = (a, b, k) => a + (b - a) * k;
/* a colour is mixed a channel at a time, as light: 0 to 1 each, straight from its hex */
const rgb = (c) => [(c >> 16 & 255) / 255, (c >> 8 & 255) / 255, (c & 255) / 255];
const mixC = (a, b, k) => { const p = rgb(a), q = rgb(b); return p.map((v, i) => mix(v, q[i], k)); };
const COLOURS = ['sunC', 'skyC', 'fillC', 'keyC'], NUMBERS = ['sun', 'low', 'sky', 'fill', 'key', 'lamps', 'windows', 'golden', 'blue', 'night'];

/* the light at a minute: every number eased from one stop of the curve to the next. Colours come back as [r, g, b]. */
export function lightAt(cfg, min) {
  const S = cfg.light.stops, last = S[S.length - 1];
  let a = last, b = last, k = 0;
  if (min < last.at) { let i = 0; while (S[i + 1].at <= min) i++; a = S[i]; b = S[i + 1]; k = (Math.max(a.at, min) - a.at) / (b.at - a.at); k = k * k * (3 - 2 * k); }
  const out = {};
  for (const n of NUMBERS) out[n] = mix(a[n], b[n], k);
  for (const c of COLOURS) out[c] = mixC(a[c], b[c], k);
  return out;
}
