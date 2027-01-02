/* Run The Course: the small copies a player downloads (course/build/min.mjs) are what the sources make, and play the same game.
 *
 * The server replays a filed day with sim.js, and the page played it with sim.js.min.js. One bit of difference and the day is refused. */
import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import { sources, asksOf, copyOf, tool, toolsAt, TOOL, VERSION, FIRST, END } from '../build/min.mjs';
import { days } from '../tools/cold.mjs';
import { toCourse } from '../../functions/_course/api.js';

const file = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8'), RUN = 'run node course/build/min.mjs';
const all = sources(), copies = fs.readdirSync(new URL('../', import.meta.url)).filter(f => f.endsWith(END));

test('every script the page can load has a copy made from it as it is now, and the page loads the copies', () => {
  assert.deepEqual(copies.map(f => f.slice(0, -END.length)).sort(), all, RUN);
  assert.ok(all.length > 15 && ['sim.js', 'render.js', 'grown.js', 'installed.js'].every(f => all.includes(f)), 'not all of the game was found: ' + all);
  for (const f of all) {
    const code = file(f + END), sha = crypto.createHash('sha256').update(fs.readFileSync(new URL('../' + f, import.meta.url))).digest('hex').slice(0, 16);
    assert.ok(code.startsWith('/* made from ' + f + ' ' + sha + ' '), f + END + ' is stale: ' + RUN);
    assert.deepEqual(asksOf(code).sort(), asksOf(file(f)).map(a => a.replace('?', END + '?')).sort(), f + END + ' asks for other files: ' + RUN);
  }
  const loads = [...file('index.html').matchAll(/<script[^>]*\ssrc="([^"?]+)\?v=\w+"/g)].map(m => m[1]).filter(s => !s.startsWith('/')); assert.deepEqual(loads, [FIRST + END], 'index.html should load the copy of main.js');
});

/* the tool is not a dependency of the site. CI puts it there (course-checks.yml), so there it has to be */
const t = tool();
test('the copies are, byte for byte, what the sources make', { skip: !t && !process.env.CI && TOOL + ' is not here, so only the check above was made: npm install --prefix ' + toolsAt() + ' ' + TOOL + '@' + VERSION }, () => {
  assert.ok(t, 'npm install --prefix ' + toolsAt() + ' ' + TOOL + '@' + VERSION);
  assert.deepEqual(all.filter(f => copyOf(t, f).code !== file(f + END)), [], 'not what the source makes: ' + RUN);
});

/* one of each: the page's (the copies) and the server's (the sources) */
const load = async end => { const at = f => import('../' + f + end), [{ CONFIG }, M, sim, { makeBot }] = await Promise.all(['config.js', 'map.js', 'sim.js', 'bot.js'].map(at)); return { CONFIG, MAP: M.MAP, landOf: M.landOf, sim, makeBot }; };
const day = ({ CONFIG, MAP, sim, makeBot }, c) => { const ctx = sim.makeCtx(c, CONFIG, MAP), S = sim.startShift(c, CONFIG, MAP), bot = makeBot(); while (!S.done) { bot(S, ctx); sim.step(S, ctx); } return { S, end: sim.endShift(S, ctx, c) }; };
const clone = o => JSON.parse(JSON.stringify(o));

test('a day is the same day in the copy and in the source, on both properties, in every chapter', async () => {
  const src = await load(''), min = await load(END), tiers = Object.keys(src.CONFIG.economy.tiers); assert.notEqual(src.sim.step, min.sim.step, 'one file was loaded twice');
  assert.deepEqual(min.CONFIG, src.CONFIG); assert.deepEqual(min.MAP, src.MAP); let n = 0; const seen = new Set(), sums = new Set();
  const run = (c, count, what) => {
    let a = clone(c), b = clone(c);
    for (let i = 0; i < count; i++) {
      const x = day(src, a), y = day(min, b), at = what + ', day ' + x.S.no; n++; seen.add((c.land || 'home') + ' ' + a.tier); sums.add(x.end.result.checksum);
      assert.equal(y.end.result.checksum, x.end.result.checksum, at);
      assert.equal(JSON.stringify([y.S, y.end]), JSON.stringify([x.S, x.end]), at + ': all of it');   // every number of the day, not only what the checksum reads
      assert.equal(JSON.stringify(src.sim.replay(b, clone(y.S.log), src.CONFIG, src.MAP)), JSON.stringify(min.sim.replay(a, clone(x.S.log), min.CONFIG, min.MAP)), at + ': each replays the other');
      a = x.end.course; b = y.end.course;
    }
  };
  for (const land of ['home', 'links']) for (const seed of [7, 311]) run(Object.assign(src.sim.newCourse(src.CONFIG, src.landOf(land), seed), { land }), 12, land + ' from the start');
  for (const d of await days()) {
    const c = toCourse(d.day.row); assert.equal(min.sim.replay(c, clone(d.day.log), min.CONFIG, min.MAP).result.checksum, d.sum, d.name + ' as it was filed');
    if (/^mid/.test(d.name)) for (const tier of tiers) run(Object.assign(clone(c), { tier }), 2, d.name + ' ' + tier); else if (/^late/.test(d.name)) run(c, 4, d.name);
  }
  assert.ok(sums.size === n && n >= 60, n + ' days, ' + sums.size + ' of them different'); assert.equal(seen.size, 2 * tiers.length, [...seen].join());
});
