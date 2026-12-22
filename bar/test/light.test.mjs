/* A NIGHT OPENS AT GOLDEN HOUR AND FADES TO NIGHT WITH THE CLOCK (the owner, 2026-12-22). `CONFIG.light` is the curve,
   `dusk.js` reads the sim's clock against it, and the sim itself never reads the light. */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { CONFIG } from '../config.js';
import { minuteOf, lightAt } from '../dusk.js';
import { newBar, startNight } from '../sim.js';

const at = (over) => lightAt(CONFIG, minuteOf({ ...startNight(newBar(CONFIG, 5), CONFIG), ...over }, CONFIG));

test('it is golden hour until the sign flips and as it does, and night after dark, after close and after hours', () => {
  for (const S of [{ phase: 'open', t: 0 }, { phase: 'service', t: 0 }]) { const L = at(S); assert.equal(L.golden, 1); assert.equal(L.sun, 1); assert.ok(L.lamps < 0.5); }
  const night = at({ phase: 'closed' }); assert.equal(night.night, 1); assert.equal(night.sun, 0); assert.equal(night.sky, 0); assert.equal(night.lamps, 1); assert.equal(night.windows, 1);
  for (const phase of ['last', 'closing', 'after', 'done']) assert.deepEqual(at({ phase, t: 400 }), night, phase + ' is not night');
});

test('it follows the clock on the wall, not the seconds: a short first night is as dark at 11 PM as a long one', () => {
  const long = at({ phase: 'service', t: 100, serviceS: 210 }), short = at({ phase: 'service', t: 50, serviceS: 105 });
  assert.deepEqual(long, short);
  assert.equal(lightAt(CONFIG, 300).night, 1);
});

test('the curve only goes one way: the sun goes down, the lamps and the windows come up, and the hours add up to one', () => {
  let was = lightAt(CONFIG, 0);
  for (let m = 1; m <= 480; m++) {
    const L = lightAt(CONFIG, m);
    assert.ok(Math.abs(L.golden + L.blue + L.night - 1) < 1e-9, m + ' minutes in the hours add up to ' + (L.golden + L.blue + L.night));
    assert.ok(L.sun <= was.sun && L.low >= was.low && L.lamps >= was.lamps && L.windows >= was.windows && L.night >= was.night, 'the evening goes backwards at ' + m);
    for (const k of ['sun', 'fill', 'key', 'sky']) assert.ok(Math.abs(L[k] - was[k]) < 0.1, k + ' jumps at ' + m);
    was = L;
  }
  assert.ok(lightAt(CONFIG, 120).sun === 0 && lightAt(CONFIG, 120).blue > 0.5, 'eight o clock is not the blue hour');
});

test('the light is drawing only: the sim does not read it', () => {
  const src = fs.readFileSync(new URL('../sim.js', import.meta.url), 'utf8');
  assert.ok(!/cfg\.light|dusk\.js|sunlight\.js/.test(src));
});
