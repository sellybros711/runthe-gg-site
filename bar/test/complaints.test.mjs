/* COMPLAINTS: a guest leaving says one line about the weakest thing in the pub. A hint, a few a night, and nothing more. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../config.js';
import { newBar, makeCtx, startNight, step, LINES } from '../sim.js';
import { makeBot } from '../bot.js';

const C = CONFIG.complaints;
/* play one night with the bot and collect every complaint said */
function night(bar) {
  const ctx = makeCtx(bar, CONFIG), S = startNight(bar, CONFIG), bot = makeBot(), said = []; let seen = 0;
  while (!S.done && S.tick < 40000) {
    bot(S, ctx); step(S, ctx);
    for (const f of S.fx) if (f.n > seen) { seen = f.n; if (f.moan) said.push({ ...f, t: S.t }); }
  }
  assert.ok(S.done, 'the night ended');
  return { S, said };
}
const withLv = (n, built = {}) => { const bar = newBar(CONFIG, 3); const lv = {}; for (const id in CONFIG.upgrade.pieces) lv[id] = n; bar.layout = { ...bar.layout, lv }; bar.built = { ...bar.built, ...built }; return bar; };

test('a worn pub hears a few complaints a night, never more than the cap, and never close together', () => {
  let total = 0;
  for (let seed = 1; seed <= 6; seed++) {
    const { said } = night(newBar(CONFIG, seed));
    assert.ok(said.length <= C.perNight, 'seed ' + seed + ': ' + said.length + ' complaints');
    for (let i = 1; i < said.length; i++) assert.ok(said[i].t - said[i - 1].t >= C.gapS, 'two complaints ' + (said[i].t - said[i - 1].t).toFixed(1) + ' s apart');
    total += said.length;
  }
  assert.ok(total > 0, 'six worn nights and nobody said a word');
});

test('every complaint is a real line about a piece the pub has, or a thing it lacks', () => {
  const { said, S } = night(newBar(CONFIG, 2));
  for (const f of said) {
    const lines = LINES['moan_' + f.moan];
    assert.ok(lines && lines.includes(f.text), f.moan + ': ' + f.text);
    if (f.moan.startsWith('no')) assert.ok(!S.built[f.moan.slice(2)], 'complained of no ' + f.moan.slice(2) + ' in a pub that has one');
    else { const d = CONFIG.upgrade.pieces[f.moan]; assert.ok(d && !(d.needs && !S.built[d.needs]), 'complained about a ' + f.moan + ' the pub does not have'); }
  }
});

test('a fine pub that has everything hears nothing', () => {
  for (let seed = 1; seed <= 3; seed++) {
    const bar = withLv(C.below, { jukebox: 1, tv: 1, kitchen: 1 }); bar.seed = seed;
    assert.equal(night(bar).said.length, 0);
  }
});

test('every line is short, and has no dash in it', () => {
  for (const k in LINES) if (k.startsWith('moan_')) for (const l of LINES[k]) { assert.ok(l.length <= 40, l); assert.ok(![8211, 8212].some(c => l.includes(String.fromCharCode(c))), l); }
});
