/* The floor's own shade and wear (relief.js): dark round what stands on it, clear in the open, worn where people walk. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createGround, reliefOf } from '../relief.js';
import { Prop, K, W, Zof } from '../props.js';

const box = (x, y, r, h0, h1) => { const p = new Prop(20); p.box(x - r, x + r, y - r, y + r, h0, h1, 0xffffff); return { attributes: { position: { array: p.P.slice(0, p.n * 3) } } }; };
const at = (g, x, y, k = 0) => { const i = g.tex.image; return i.data[(Math.floor((y + 0.2) / 0.08) * i.width + Math.floor((x + 0.2) / 0.08)) * 4 + k]; };

test('what stands on the floor darkens it, and the open floor stays clear', () => {
  const g = createGround(); g.set(8, K, [box(5, 5, 0.4, 0, 1)], [[5, 0.5, 5, 3]], true);
  assert.equal(g.tex.image.width, 105);
  assert.ok(at(g, 5.5, 5) < 170, 'beside it: ' + at(g, 5.5, 5)); assert.ok(at(g, 7.5, 9) > 250); assert.ok(at(g, 5, 7) > 250);
  assert.ok(at(g, 5, 2, 1) > 60, 'walked on'); assert.equal(at(g, 2, 9, 1), 0);
});
test('something moved eases over and ends where a fresh one would', () => {
  const g = createGround(), f = createGround(); g.set(8, K, [box(5, 5, 0.4, 0, 1)], [], true); g.set(8, K, [box(3, 9, 0.4, 0, 1)], []); f.set(8, K, [box(3, 9, 0.4, 0, 1)], [], true);
  const was = at(g, 3.5, 9); g.step(0.1); const mid = at(g, 3.5, 9); for (let i = 0; i < 10; i++) g.step(0.1);
  assert.ok(was > mid && mid > at(g, 3.5, 9)); assert.deepEqual([...g.tex.image.data], [...f.tex.image.data]);
});
test('a dark line in a painting is a groove, and a plain painting is flat', () => {
  const can = (line) => ({ width: 32, height: 32, getContext: () => ({ getImageData: () => { const data = new Uint8ClampedArray(32 * 32 * 4).fill(140); if (line) for (let y = 0; y < 32; y++) data.fill(20, (y * 32 + 16) * 4, (y * 32 + 16) * 4 + 4); return { data }; } }) });
  const flat = reliefOf(can(false)).image.data, cut = reliefOf(can(true)).image.data, i = (10 * 32 + 16) * 4;
  assert.deepEqual([flat[i], flat[i + 1], flat[i + 3]], [128, 128, 255]); assert.ok(cut[i + 3] < 180); assert.ok(cut[i - 4] > 138 && cut[i + 4] < 118, 'both sides lean into it');
});
