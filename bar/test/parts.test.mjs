/* The browser check runs in parts, side by side. Every part has to be in the workflow, or it would stop being checked and nobody would see it. */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const read = (p) => fs.readFileSync(new URL(p, import.meta.url), 'utf8');

test('every part of the browser check runs in CI, and the saves check with them', () => {
  const parts = [.../const PARTS = \[([^\]]+)\]/.exec(read('./check-browser.mjs'))[1].matchAll(/'(\w+)'/g)].map(m => m[1]);
  const yml = read('../../.github/workflows/bar-browser.yml'), SIZES = [...read('./making-browser.mjs').matchAll(/\['(?:phone|desktop) (\d+)x\d+', \{ viewport/g)].map(m => m[1]), run = /\n +part: \[([^\]]+)\]/.exec(yml)[1].split(',').map(s => s.trim());
  assert.ok(parts.length >= 5); assert.equal(SIZES.length, 3);
  assert.deepEqual(run.slice().sort(), [...parts, 'saves', ...SIZES.map(z => 'making-' + z)].sort());
  assert.match(yml, /making-browser\.mjs \$\{PART#making-\}/);
  assert.match(yml, /check-browser\.mjs \$\{\{ matrix\.part \}\}/); assert.match(yml, /check-saves-browser\.mjs/);
  assert.match(yml, /needs: part\n +if: always\(\)/); assert.match(yml, /needs\.part\.result \}\}" = success/);
});

test('each part is something the check does, and only when it is asked for', () => {
  const src = read('./check-browser.mjs');
  for (const p of ['switch', 'originals', 'early', 'choice', 'crew']) assert.ok(src.includes("if (does('" + p + "')) await "), p);
  assert.ok(src.includes(".filter(([name]) => does(name.split(' ')[0]))")); for (const p of ['phone', 'desktop']) assert.ok(src.includes("['" + p + ' '), p);
});
