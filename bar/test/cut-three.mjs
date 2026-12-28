#!/usr/bin/env node
/* Run The Pub: cut the 3D library down to the parts the game uses.
 *
 *   node bar/test/cut-three.mjs          writes bar/three.min.js
 *
 * `/assets/vendor/three-0.180.0/` is the whole of three.js, for every game. The pub uses about half of it, and it is the biggest thing a new
 * player waits for. This keeps what the files here name (`THREE.Something`) and whatever that needs, and drops the rest. Not a line of the
 * library is changed: it is the vendored copy with the unused classes left out.
 *
 * It is not a build step. The file it writes is committed and served as it is, like the vendored one. Run it again only when something here
 * uses a part of three.js for the first time (`bar/test/start.test.mjs` says so) or the vendored version moves, then bump its ?v=.
 * It needs `bun` on the machine, for its bundler, and downloads nothing. */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const BAR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), VENDOR = path.resolve(BAR, '../assets/vendor/three-0.180.0/three.module.min.js');
const used = new Set();
for (const f of fs.readdirSync(BAR)) if (f.endsWith('.js') && f !== 'three.min.js') for (const m of fs.readFileSync(path.join(BAR, f), 'utf8').matchAll(/\bTHREE\.([A-Za-z0-9_]+)/g)) used.add(m[1]);
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cut-three-')), entry = path.join(dir, 'in.js'), out = path.join(dir, 'out.js');
fs.writeFileSync(entry, 'export { ' + [...used].sort().join(', ') + ' } from ' + JSON.stringify(VENDOR) + ';\n');
execFileSync('bun', ['build', entry, '--minify', '--outfile=' + out], { stdio: ['ignore', 'ignore', 'inherit'] });
const code = fs.readFileSync(out, 'utf8').replace(/\/\*\*[\s\S]*?\*\/\n?/g, (c) => (/@license/.test(c) ? '' : c));
fs.writeFileSync(path.join(BAR, 'three.min.js'), '/**\n * @license\n * Copyright 2010-2025 Three.js Authors\n * SPDX-License-Identifier: MIT\n *\n * three.js r180, the parts Run The Pub uses. Made by bar/test/cut-three.mjs. Do not edit. */\n' + code);
fs.rmSync(dir, { recursive: true });
console.log('bar/three.min.js: ' + used.size + ' names, ' + Math.round(fs.statSync(path.join(BAR, 'three.min.js')).size / 1024) + ' KB');
