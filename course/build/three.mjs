#!/usr/bin/env node
/* Run The Course: cut three.js down to what this game uses.
 *
 *   npm install --prefix <a folder outside the repo> three@0.180.0 esbuild@0.25
 *   node course/build/three.mjs <that folder>
 *
 * WHY. The whole library is 720 KB before the game is playable, and the game uses about sixty names of it. This writes the
 * same release with the rest left out (nothing in it is edited, a bundler drops what no name reaches), in three files:
 *
 *   vendor/three-start-<hash>.js    the names the renderer uses: render.js imports it, and it loads with the page
 *   vendor/three-core-<hash>.js     the body behind it, one copy of every class for both of the others
 *   vendor/three-loader-<hash>.js   what the model loader adds (the addons ask for "three" by name, and the import map in
 *                                   index.html sends them here): it loads after play, with the model packs
 *
 * Each is named by its own contents, so a name never means two files and none needs a ?v=.
 *
 * WHEN TO RUN IT. When a course file uses a THREE name that the start file does not hand out: a namespace import gives
 * undefined for it, not an error, so test/vendor.test.mjs reads every THREE.<name> in the game and fails on a missing one.
 * The lists are read from the files themselves, so there is nothing to keep by hand. Then put the new names in render.js (its
 * import of three) and index.html (the import map and the two preloads). The same test holds those.
 *
 * The files are committed, so nobody needs this to play or to deploy. Other games go on using /assets/vendor/three-0.180.0/. */
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url)), COURSE = path.join(HERE, '..'), ADDONS = path.join(COURSE, '../assets/vendor/three-0.180.0/addons');
/* a few more than the game uses today: names that cost next to nothing (the renderer already carries most of what they need),
   so an ordinary change to the drawing does not need a new build */
const SPARE = ['AdditiveBlending', 'MultiplyBlending', 'NormalBlending', 'NoBlending', 'AddEquation', 'MaxEquation', 'MinEquation', 'OneFactor', 'ZeroFactor', 'SrcAlphaFactor', 'OneMinusSrcAlphaFactor', 'SrcColorFactor',
  'OneMinusSrcColorFactor', 'DstColorFactor', 'DstAlphaFactor', 'OneMinusDstAlphaFactor', 'LessDepth', 'LessEqualDepth', 'EqualDepth', 'NotEqualDepth', 'GreaterEqualDepth', 'NeverDepth', 'FrontSide', 'BackSide', 'LinearFilter', 'ClampToEdgeWrapping',
  'FloatType', 'UnsignedByteType', 'RedFormat', 'RGFormat', 'LinearSRGBColorSpace', 'NoToneMapping', 'StaticDrawUsage', 'Vector4', 'Sphere', 'Plane', 'Euler', 'Object3D', 'AmbientLight', 'MathUtils'];

export function usedByGame() {
  const out = new Set();
  for (const f of fs.readdirSync(COURSE)) if (f.endsWith('.js')) for (const m of fs.readFileSync(path.join(COURSE, f), 'utf8').matchAll(/\bTHREE\.([A-Za-z_]\w*)/g)) out.add(m[1]);
  return out;
}
export function usedByLoader() {
  const out = new Set();
  for (const f of ['loaders/GLTFLoader.js', 'utils/BufferGeometryUtils.js']) for (const m of fs.readFileSync(path.join(ADDONS, f), 'utf8').matchAll(/^import\s*\{([^}]*)\}\s*from 'three'/gm)) for (const n of m[1].split(',')) if (n.trim()) out.add(n.trim());
  return out;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const TOOLS = process.argv[2];
  if (!TOOLS) { console.error('usage: node course/build/three.mjs <folder holding node_modules/three and node_modules/esbuild>'); process.exit(2); }
  const esbuild = createRequire(path.join(path.resolve(TOOLS), 'x.js'))('esbuild'), OUT = path.join(COURSE, 'vendor');
  const lib = path.join(path.resolve(TOOLS), 'node_modules/three'), was = JSON.parse(fs.readFileSync(path.join(lib, 'package.json'), 'utf8')).version;
  if (was !== '0.180.0') { console.error('three ' + was + ' is there, and the site uses 0.180.0'); process.exit(2); }
  const names = { start: new Set([...usedByGame(), ...SPARE]), loader: usedByLoader() };
  /* each name is asked of the source file that makes it, not of the library's one index: through the index the bundler counts
     everything as reached by both files, and the loader's part would load at the start */
  const at = {}, src = path.join(lib, 'src');
  for (const f of fs.readdirSync(src, { recursive: true })) {
    if (!f.endsWith('.js') || /^(Three\.|nodes|materials.nodes|renderers.(common|webgpu|webgl-fallback))/.test(f)) continue;   // (the WebGPU half is not this game's)
    for (const m of fs.readFileSync(path.join(src, f), 'utf8').matchAll(/^export (?:(?:const|class|function) (\w+)|\{([^}]*)\};?$)/gm)) for (const n of m[1] ? [m[1]] : m[2].split(',')) if (n.trim()) at[n.trim()] = './' + f;
  }
  const from = n => { if (!at[n]) throw new Error('three.js has no ' + n); return at[n]; };
  fs.mkdirSync(OUT, { recursive: true });
  for (const f of fs.readdirSync(OUT)) if (/^three-.*\.js$/.test(f)) fs.unlinkSync(path.join(OUT, f));
  await esbuild.build({
    entryPoints: { start: 'start', loader: 'loader' }, outdir: OUT, entryNames: 'three-[name]-[hash]', chunkNames: 'three-core-[hash]', bundle: true, splitting: true, minify: true, format: 'esm', legalComments: 'none', target: 'es2020',
    banner: { js: '/* three.js 0.180.0, cut to what Run The Course uses (course/build/three.mjs). Copyright 2010-2025 Three.js Authors, MIT (LICENSE.txt) */' },
    plugins: [{ name: 'entries', setup(b) {
      b.onResolve({ filter: /^(start|loader)$/ }, a => ({ path: a.path, namespace: 'entry' }));
      /* the shaders' comments and indents go, as they do in the library's own build */
      b.onLoad({ filter: /\.glsl\.js$/ }, a => ({ contents: fs.readFileSync(a.path, 'utf8').replace(/\/\* glsl \*\/`([^]*?)`/g, (_, g) => JSON.stringify(g.trim().replace(/\r/g, '').replace(/[ \t]*\/\/.*\n/g, '\n').replace(/[ \t]*\/\*[^]*?\*\//g, '').replace(/^[ \t]+/gm, '').replace(/\n{2,}/g, '\n'))) }));
      b.onLoad({ filter: /.*/, namespace: 'entry' }, a => ({ contents: [...names[a.path]].sort().map(n => 'export { ' + n + ' } from ' + JSON.stringify(from(n)) + ';').join('\n'), resolveDir: path.join(lib, 'src') }));
    } }],
  });
  fs.copyFileSync(path.join(lib, 'LICENSE'), path.join(OUT, 'LICENSE.txt'));
  for (const f of fs.readdirSync(OUT)) console.log(String(fs.statSync(path.join(OUT, f)).size).padStart(8), f);
}
