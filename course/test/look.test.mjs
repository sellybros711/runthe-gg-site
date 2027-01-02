/* What the look pass turns on, by the address and the device (look.js). The drawing itself is checked in a browser. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { NAMES, SHIPPED, lookAsked, softDraw } from '../look.js';

const on = o => NAMES.filter(n => o[n]).join();

test('with nothing asked a player gets the six the owner picked, and a device that draws in software gets none', () => {
  assert.equal(on(lookAsked('', false)), 'ground,contact,shadows,water,backlight,grade');
  assert.equal(on(lookAsked('', false)), NAMES.filter(n => SHIPPED.includes(n)).join());
  assert.equal(on(lookAsked('?x=1', false)), on(lookAsked('', false)));
  assert.equal(on(lookAsked('', true)), '');
});

test('what the address asks for is what is on, whatever the device', () => {
  for (const soft of [false, true]) {
    assert.equal(on(lookAsked('?look=all', soft)), NAMES.join());
    assert.equal(on(lookAsked('?look=none', soft)), '');
    assert.equal(on(lookAsked('?a=b&look=mist,glow', soft)), 'mist,glow');
    assert.equal(on(lookAsked('?look=nothing', soft)), '');
  }
});

test('a device is known to draw in software by the name it gives', () => {
  for (const n of ['ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)', 'llvmpipe (LLVM 15.0.7, 256 bits)', 'Google SwiftShader']) assert.ok(softDraw(n), n);
  for (const n of ['Apple GPU', 'Adreno (TM) 650', 'Mali-G78', 'ANGLE (Apple, ANGLE Metal Renderer: Apple M1, Unspecified Version)', '', undefined]) assert.ok(!softDraw(n), String(n));
});
