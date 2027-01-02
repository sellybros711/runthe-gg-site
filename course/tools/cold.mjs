#!/usr/bin/env node
/* Run The Course: what the FIRST replay in a fresh server process costs, and where it goes.
 *
 *   node course/tools/cold.mjs                      six days (early, mid, late, on both lands), 30 fresh processes each
 *   node course/tools/cold.mjs --n 60               more processes
 *   node course/tools/cold.mjs --only mid           the days whose name has this in it
 *   node course/tools/cold.mjs --dir <repo>         time another copy of the repo on the same days, to set a before beside an after.
 *                                                   With --dir the two take turns, process by process, so a busy machine is fair to both
 *   node course/tools/cold.mjs --json               the medians and 95th percentiles as data
 *   node course/tools/cold.mjs --flags --no-opt     flags for the fresh node, comma separated: --no-opt (never optimise), --no-lazy (compile at load)
 *
 * Every sample is a node process that has run nothing else. It times the server's work in the order the server does it: load each
 * module, read the body, make the course from its row (toCourse), makeCtx, startShift, the day, endShift. Then the same day again.
 * The number is CPU time on the main thread (process.threadCpuUsage), which is nearest to what Cloudflare bills. `all threads` adds
 * the engine's own helpers (compiling and collecting off to the side), and `wall` is the clock, for scale.
 *
 *   node course/tools/cold.mjs --workerd <node_modules>   the same days through the real save route (handle) in a fresh `workerd`, Cloudflare's own
 *                                                   open source runtime, bundled by esbuild as Pages does it. Needs both in that folder (wrangler
 *                                                   brings them; npx keeps it under ~/.npm/_npx). `load` is the runtime starting with the bundle, `first` is
 *                                                   the first save and `second` the same save again, on the thread that runs the page's code
 *   node course/tools/cold.mjs --workerd <node_modules> --warm 1   and what the first save costs when the bundle replays that many days of its own as it loads
 *                                                   (nothing on the site does this: it is here to price the idea)
 *
 * NODE IS NOT THE WORKERS RUNTIME. The engine (V8) and this code are the same, so what is compiled, interpreted and optimised, and
 * the shares, carry over. The absolute numbers do not: Cloudflare's machines are not this one, its isolate may be started with other
 * flags, and it loads one bundle of every Function on the site before the request (outside the request's own CPU limit).
 *
 * days() and cold() are what course/test/cold.test.mjs holds the limit with. */
import { spawn, spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const SELF = fileURLToPath(import.meta.url), REPO = path.resolve(path.dirname(SELF), '../..');
export const PHASES = ['modules', 'body', 'course', 'ctx', 'start', 'day', 'end', 'first', 'second', 'request'];

if (process.argv[2] === '--child') await child(process.argv[3], process.argv[4]);

/* ---- one fresh process ---- */
async function child(repo, file) {
  const at = f => pathToFileURL(path.join(repo, f)).href;
  const text = fs.readFileSync(file, 'utf8'), src = f => fs.readFileSync(path.join(repo, f), 'utf8');
  /* the modules in the order they are needed, each by the very address sim.js and map.js ask for it, so none is loaded twice */
  const asked = (from, f) => { const m = src('course/' + from).match(new RegExp("'\\./(" + f.replace('.', '\\.') + "[^']*)'")); return m ? m[1] : f; };
  const list = [['rng', 'course/' + asked('sim.js', 'rng.js')], ['shot', 'course/' + asked('sim.js', 'shot.js')], ['config', 'course/config.js'], ['links', 'course/' + asked('map.js', 'links.js')], ['map', 'course/map.js'], ['sim', 'course/sim.js'], ['api', 'functions/_course/api.js']];
  const href = f => { const [p, q] = f.split('?'); return at(p) + (q ? '?' + q : ''); };
  /* the kernel only writes a running thread's time down at its next tick (4 ms) or when it stops, so it stops for a moment first */
  const nap = new Int32Array(new SharedArrayBuffer(4)), own = () => { Atomics.wait(nap, 0, 0, 0.05); const u = process.threadCpuUsage(); return (u.user + u.system) / 1000; }, all = () => { const u = process.cpuUsage(); return (u.user + u.system) / 1000; };
  own(); all();
  const out = { mods: {} }, a0 = all(), w0 = performance.now(); let t = own();
  const lap = k => { const n = own(); out[k] = (out[k] || 0) + n - t; t = own(); };
  const m0 = t, M = {};
  for (const [k, f] of list) { M[k] = await import(href(f)); const n = own(); out.mods[k] = n - t; t = own(); }
  out.modules = own() - m0;
  const a1 = all(), w1 = performance.now(); t = own();
  const { CONFIG } = M.config, { MAP } = M.map, sim = M.sim, r0 = t;
  const q = JSON.parse(text); lap('body');
  const course = M.api.toCourse(q.row); lap('course');
  /* replay(), opened up, so that each part has its own time */
  const f0 = own();
  const ctx = sim.makeCtx(course, CONFIG, MAP); lap('ctx');
  const S = sim.startShift(course, CONFIG, MAP, true); lap('start');
  for (const c of q.log) S.pending.push(c);
  while (!S.done) if (!sim.coast(S, ctx)) sim.step(S, ctx);
  lap('day');
  const e = sim.endShift(S, ctx, course); lap('end');
  out.first = own() - f0; out.request = own() - r0;
  out.threads = all() - a1; out.wall = performance.now() - w1; out.loadThreads = a1 - a0; out.loadWall = w1 - w0;
  t = own(); const again = sim.replay(course, q.log, CONFIG, MAP); lap('second');
  out.sum = e.result.checksum; out.same = JSON.stringify(e) === JSON.stringify(again);
  process.stdout.write(JSON.stringify(out));
  process.exit(0);
}

/* ---- the days ---- */
/* Made by playing them with the bot, on this copy. Each is what the server has when a day is filed: the database's row, and the log. */
export async function days(only) {
  const { CONFIG } = await import('../config.js'), { MAP, landOf } = await import('../map.js'), sim = await import('../sim.js'), { makeBot } = await import('../bot.js');
  const play = c => { const ctx = sim.makeCtx(c, CONFIG, MAP), S = sim.startShift(c, CONFIG, MAP), bot = makeBot(); while (!S.done) { bot(S, ctx); sim.step(S, ctx); } return { S, end: sim.endShift(S, ctx, c) }; };
  const fresh = (land, seed) => Object.assign(sim.newCourse(CONFIG, landOf(land), seed), { land });
  const grown = (land, seed, o) => {
    const c = fresh(land, seed), E = CONFIG.economy;
    Object.assign(c, { tier: o.tier, stars: o.stars, shiftsFiled: o.no - 1, days: o.no - 1, take: o.take, cash: o.cash, members: o.members, pg: 85, miles: CONFIG.milestones.list.map(m => m.id), reviews: new Array(CONFIG.stars.window).fill(o.stars) });
    for (const h of c.holes) { h.open = true; h.green = 85; c.unlocks['hole_' + h.ord] = 'done'; c.levels['hole_' + h.ord] = o.hole; }
    for (const id of o.built || Object.keys(E.pads)) c.unlocks[id] = 'done';
    for (const id in o.levels) c.levels[id] = o.levels[id];
    for (const r of o.crew) c.staff[r] = o.step;
    if (o.sig) c.sig = { own: o.sig, ord: 0, left: 0 };
    if (o.tourney) { c.tourney = { next: o.no, n: 6, last: o.no - 9, big: 0, bn: 0, bl: 0 }; c.records.tour = 1; }
    c.sits = { seen: CONFIG.situations.list.map(x => [x.id, o.no - 1]) };
    return sim.migrateCourse(c, CONFIG, MAP);
  };
  const CREW = ['clerk', 'starter', 'greenskeeper', 'attendant', 'cook', 'range_hand', 'driver'], out = [];
  for (const land of ['home', 'links']) {
    const make = {
      early: () => { let c = fresh(land, 541); for (let d = 1; d < 5; d++) c = play(c).end.course; return c; },
      mid: () => grown(land, 1082, { no: 60, tier: 'semi', stars: 4.2, take: 6000, cash: 9000, members: 40, hole: 2, step: 1, crew: CREW.slice(0, 5), built: ['cart_barn', 'putting_green', 'snack_shack', 'driving_range', 'bev_cart', 'bar', 'short_game', 'irrigation'], levels: { cart_barn: 5, shed: 4, clubhouse: 4, gardens: 4, shop: 4, parking: 4 } }),
      late: () => grown(land, 1623, { no: 200, tier: 'tour', stars: 4.7, take: 20000, cash: 400000, members: 180, hole: 4, step: 3, crew: CREW, sig: [18, 17, 16], tourney: true, levels: { cart_barn: 9, shed: 8, clubhouse: 8, gardens: 8, shop: 8, parking: 8 } })
    };
    for (const k in make) {
      const name = k + ' ' + land; if (only && !name.includes(only)) continue;
      const c = make[k](), { S, end } = play(c);
      out.push({ name, no: S.no, holes: S.open.length, groups: S.groups.length, event: S.event, sum: end.result.checksum, day: { row: rowOf(c, land), log: S.log } });
    }
  }
  return out;
}
/* a course as the database hands it back (supabase/187 course_open): the columns, and the rest in state */
function rowOf(c, land) {
  const state = {}; for (const k in c) if (!['schema', 'seed', 'name', 'cash', 'stars', 'shiftsFiled', 'holes'].includes(k)) state[k] = c[k];
  state.land = land;
  return { course: { schema_version: c.schema, seed: c.seed, name: c.name, tier: c.tier, cash: c.cash, stars: c.stars, shifts_filed: c.shiftsFiled, state },
    holes: c.holes.map(h => ({ ord: h.ord, par: h.par, open: h.open, condition: { green: h.green, fairway: h.fairway } })) };
}

/* ---- n fresh processes for one day ---- */
export function cold(day, n = 1, { repo = REPO, flags = [] } = {}) {
  const file = path.join(os.tmpdir(), 'course-cold-' + process.pid + '-' + Math.floor(performance.now() * 1000) + '.json'), out = [];
  fs.writeFileSync(file, JSON.stringify(day.day));
  try {
    for (let i = 0; i < n; i++) {
      const r = spawnSync(process.execPath, [...flags, SELF, '--child', repo, file], { encoding: 'utf8', env: Object.assign({}, process.env, { NODE_OPTIONS: '' }) });
      if (r.status !== 0) throw new Error('the fresh process failed: ' + r.stderr);
      const x = JSON.parse(r.stdout);
      if (x.sum !== day.sum || !x.same) throw new Error(day.name + ': the fresh process did not replay the same day');
      out.push(x);
    }
  } finally { fs.rmSync(file, { force: true }); }
  return out;
}
/* ---- n fresh runtimes (workerd) for one day ---- */
const PORT = 8790;
async function bundle(mods, repo, dir, warm, warmDay) {
  const file = path.join(dir, 'entry.mjs'), out = path.join(dir, 'worker.mjs'), from = f => JSON.stringify(path.join(repo, f));
  fs.writeFileSync(file, `import { handle } from ${from('functions/_course/api.js')};
    const save = async d => (await handle({ method: 'POST', sub: 'shift', uid: 'u', query: {}, body: { no: d.row.course.shifts_filed + 1, v: 0, checksum: '', log: d.log } }, { open: async () => d.row, file: async () => ({ filed: true }) })).json;
    ${warm ? `const day = ${JSON.stringify(JSON.stringify(warmDay))}; for (let i = 0; i < ${warm}; i++) await save(JSON.parse(day));` : ''}
    export default { async fetch(q) { return new Response(q.method === 'GET' ? 'up' : JSON.stringify(await save(await q.json()))); } };`);
  const { default: esbuild } = await import(pathToFileURL(path.join(mods, 'esbuild/lib/main.js')).href);
  await esbuild.build({ entryPoints: [file], outfile: out, bundle: true, format: 'esm', target: 'es2022', logLevel: 'error' });
  fs.writeFileSync(path.join(dir, 'config.capnp'), `using W = import "/workerd/workerd.capnp";
const c :W.Config = (services = [(name = "main", worker = (modules = [(name = "worker.mjs", esModule = embed "worker.mjs")], compatibilityDate = "2023-10-30"))], sockets = [(name = "http", address = "127.0.0.1:${PORT}", http = (), service = "main")]);`);
  return path.join(dir, 'config.capnp');
}
async function runtime(mods, config, d) {
  const bin = createRequire(path.join(mods, 'workerd/package.json')).resolve('@cloudflare/workerd-' + process.platform + '-' + (process.arch === 'arm64' ? 'arm64' : '64') + '/bin/workerd');
  const p = spawn(bin, ['serve', config], { stdio: 'ignore' }), url = 'http://127.0.0.1:' + PORT, own = () => +fs.readFileSync(`/proc/${p.pid}/task/${p.pid}/schedstat`, 'utf8').split(' ')[0] / 1e6;
  try {
    for (let i = 0; ; i++) { try { await (await fetch(url)).text(); break; } catch (e) { if (i > 400) throw new Error('workerd did not start'); await new Promise(r => setTimeout(r, 25)); } }
    const body = JSON.stringify(d.day), out = { load: own() };
    for (const k of ['first', 'second']) { const t = own(), j = await (await fetch(url, { method: 'POST', body })).json(); out[k] = own() - t; if (!j.ok || j.result.checksum !== d.sum) throw new Error(d.name + ': workerd did not replay the same day'); }
    return out;
  } finally { await new Promise(r => { p.on('exit', r); p.kill('SIGKILL'); }); }
}
export const at = (list, p) => { const s = [...list].sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.floor(s.length * p))]; };

if (process.argv[1] && path.resolve(process.argv[1]) === SELF) {
  const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; };
  const n = +arg('n', 30), other = arg('dir'), flags = arg('flags', '').split(',').filter(Boolean), copies = other ? [['before', path.resolve(other)], ['after', REPO]] : [['', REPO]], json = {};
  const keys = PHASES.concat(['threads', 'wall']), say = v => v.toFixed(1).padStart(5);
  if (arg('workerd')) {
    const mods = path.resolve(arg('workerd')), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'course-workerd-')), warm = +arg('warm', 0), keep = ['load', 'first', 'second'];
    try {
      const own = warm ? (await days('early links'))[0].day : null, set = [];   // the day it warms with is never one of those timed below but this one
      for (const [label, repo] of copies) { const dir = fs.mkdtempSync(path.join(tmp, 'c')); set.push([label, await bundle(mods, repo, dir, warm, own)]); }
      for (const d of await days(arg('only'))) {
        const got = set.map(() => []); for (let i = 0; i < n; i++) for (let j = 0; j < set.length; j++) got[j].push(await runtime(mods, set[j][1], d));
        set.forEach(([label], j) => console.log((d.name + ' ' + label).padEnd(19) + keep.map(k => k + ' ' + at(got[j].map(x => x[k]), 0.5).toFixed(1).padStart(5) + ' /' + at(got[j].map(x => x[k]), 0.95).toFixed(1).padStart(5)).join('  ')));
      }
    } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
    process.exit(0);
  }
  for (const d of await days(arg('only'))) {
    const got = copies.map(() => []);
    for (let i = 0; i < n; i++) copies.forEach(([, repo], j) => got[j].push(...cold(d, 1, { repo, flags })));
    console.error(d.name + ': day ' + d.no + ', ' + d.holes + ' holes, ' + d.groups + ' groups' + (d.event ? ', ' + d.event : '') + ', ' + d.day.log.length + ' commands');
    copies.forEach(([label], j) => {
      const row = {}; for (const k of keys) row[k] = [at(got[j].map(x => x[k]), 0.5), at(got[j].map(x => x[k]), 0.95)];
      row.mods = {}; for (const k in got[j][0].mods) row.mods[k] = at(got[j].map(x => x.mods[k]), 0.5);
      json[(d.name + ' ' + label).trim()] = row;
      if (!process.argv.includes('--json')) console.log((d.name + ' ' + label).padEnd(19) + keys.map(k => k + ' ' + say(row[k][0]) + ' /' + say(row[k][1])).join('  '));
      if (!process.argv.includes('--json') && process.argv.includes('--mods')) console.log('  ' + Object.entries(row.mods).map(([k, v]) => k + ' ' + v.toFixed(2)).join('  '));
    });
  }
  if (process.argv.includes('--json')) console.log(JSON.stringify(json, null, 1));
  else console.log('ms of CPU, median / 95th percentile of ' + n + ' fresh processes. first = ctx to end; request = body to end; threads = the request on every thread');
}
