/* Run The Course: the cut down three.js (course/build/three.mjs) hands out every name the game asks for.
 *
 * `import * as THREE` gives undefined for a missing name, not an error, so a drawing change that uses a new one would
 * break only on the screen that draws it. And the files are named by their contents, in three places that must agree. */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { usedByGame, usedByLoader } from '../build/three.mjs';

const read = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const files = fs.readdirSync(new URL('../vendor/', import.meta.url)), one = k => { const f = files.filter(n => n.startsWith('three-' + k + '-')); assert.equal(f.length, 1, 'one ' + k + ' file, not ' + f.length); return f[0]; };

test('every THREE name in the game, and every one the model loader imports, is in the vendored files', async () => {
  const start = await import('../vendor/' + one('start')), loader = await import('../vendor/' + one('loader')), used = usedByGame();
  assert.ok(used.size > 50 && usedByLoader().size > 50, 'the names were not found');
  assert.deepEqual([...used].filter(n => start[n] === undefined), [], 'not in the start file: run node course/build/three.mjs');
  assert.deepEqual([...usedByLoader()].filter(n => loader[n] === undefined), [], 'not in the loader file: run node course/build/three.mjs');
  assert.equal(start.Mesh, loader.Mesh, 'two copies of three.js');
});

test('the page and the renderer ask for the vendored files that are there, and nothing asks for the whole library', () => {
  const page = read('index.html'), draw = read('render.js');
  assert.ok(draw.includes("import * as THREE from './vendor/" + one('start') + "'"), 'render.js imports another start file');
  assert.ok(page.includes('{"three":"/course/vendor/' + one('loader') + '"}'), 'the import map names another loader file');
  for (const k of ['start', 'core']) assert.ok(page.includes('<link rel="modulepreload" href="vendor/' + one(k) + '">'), 'the ' + k + ' file is not preloaded');
  for (const t of [page, draw]) assert.ok(!/three\.(module|core)\.min\.js/.test(t), 'the whole library is asked for');
});
