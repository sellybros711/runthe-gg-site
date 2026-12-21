/* Head to Head, the shootout from the 10 (the owner, 2026-12-10): the link, the
 * round seeds, who acts, the rounds and the winner.
 *
 *   node --test 4th-and-what/test/h2h.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const H = require('../h2h.js'), E = require('../engine.js'), TR = require('../trivia.js');
const POOL = (TR.core || TR).pool();
const card = (name, set) => POOL.find(p => p.concept === name && (!set || p.set === set)).play;
const VERTS = card('Four Verts'), MESH = card('Mesh'), ZONE = card('Inside Zone');
const DRAWN = { formation: 'gun2x2', moved: { WR1: [-15, -1] }, routes: [{ who: 'WR1', pts: [[-15, 6], [-9.3, 14.6], [-3, 19]] }, { who: 'SLOT', pts: [[-8.5, 4], [2, 6]] }, { who: 'TE', pts: [[8.5, 8], [12, 12]] }],
  blocks: [{ who: 'RB', to: [-2, -4] }], handoff: null, targets: ['WR1', 'SLOT', 'TE'], playAction: true, motion: { who: 'WR2', pts: [[10, -1], [6, -1]] } };

/* plays a shootout out: each turn's actions from a script, a link across between turns */
function playOut(seed, script, names = ['Sam', 'Kai']) {
  let m = H.start(seed, names[0]), links = [];
  let i = 0;
  while (i < script.length) {
    const st = H.replay(m); if (st.over) break;
    const side = st.next.who;
    if (side === 'B' && !m.names.B) m.names.B = names[1];
    H.act(m, side, script[i++]);
    const after = H.replay(m);
    if (after.over || after.next.who !== side) {
      const link = H.encode(m); links.push(link);
      m = H.decode(link); assert.ok(m, 'every link decodes');
    }
  }
  return { m, links, st: H.replay(m) };
}

test('the situation is 4th and goal from the 10, the NFL, the middle', () => {
  const s = H.scenario();
  assert.equal(s.down, 4); assert.equal(s.distance, 10); assert.equal(s.ballOn, 10); assert.equal(s.level, 'nfl'); assert.equal(s.ballX, E.FIELD_W / 2);
  const r = E.run(s, VERTS, 3, { call: 'cover2' });
  assert.ok(r.goal && /Goal/.test(r.situation));
});

test('who acts: call, play, call, play, and the first defender alternates by round', () => {
  assert.deepEqual([0, 1, 2, 3, 4, 5, 6, 7, 8].map(H.actor).join(''), 'ABBABAABA');
  assert.deepEqual([0, 1, 2, 3].map(H.kindOf), ['call', 'play', 'call', 'play']);
  assert.equal(H.firstD(1), 'A'); assert.equal(H.firstD(2), 'B'); assert.equal(H.firstD(3), 'A');
});

test('a link round trips: the calls, the looks, the names and the plays as the link carries them', () => {
  const m = H.start(123456789, 'Sam');
  H.act(m, 'A', { call: 'cover1', shell: 'disguise' });
  m.names.B = 'Kai';
  H.act(m, 'B', { play: DRAWN });
  H.act(m, 'B', { call: 'cover3b', shell: 'show' });
  const link = H.encode(m), back = H.decode(link);
  assert.ok(back);
  assert.equal(back.seed, 123456789); assert.deepEqual(back.names, { A: 'Sam', B: 'Kai' });
  assert.deepEqual(back.acts[0], { call: 'cover1', shell: 'disguise' }); assert.deepEqual(back.acts[2], { call: 'cover3b', shell: 'show' });
  assert.deepEqual(back.acts[1].play, H.canon(DRAWN), 'the drawn play, on the half yard grid');
  assert.deepEqual(H.canon(H.canon(DRAWN)), H.canon(DRAWN), 'canon is stable');
  assert.equal(back.acts[1].play.routes[0].pts[1][0], -9.5, 'points snap to the half yard');
  assert.ok(back.acts[1].play.playAction && back.acts[1].play.motion.who === 'WR2' && back.acts[1].play.moved.WR1[0] === -15);
  assert.equal(H.encode(back), link, 'and it encodes the same again');
  assert.ok(link.length < 160, 'a round and a half fits a text: ' + link.length + ' chars');
  /* the full url, from the page */
  assert.ok(H.decode('https://runthe.gg/4th-and-what/?h2h=' + link));
});

test('the hidden call is not readable at a glance', () => {
  const a = H.start(42, 'Sam'), b = H.start(42, 'Sam');
  H.act(a, 'A', { call: 'cover0', shell: 'show' }); H.act(b, 'A', { call: 'cover3', shell: 'show' });
  const la = H.encode(a), lb = H.encode(b);
  assert.notEqual(la, lb);
  for (const l of [la, lb]) assert.ok(!/cover|Cover|show|disguise/.test(l));
  const raw = Buffer.from(la.replace(/-/g, '+').replace(/_/g, '/'), 'base64');
  assert.ok(!raw.includes(Buffer.from('Sam')), 'even the names are masked');
});

test('a bad link is refused: a wrong check, a wrong version, junk', () => {
  const m = H.start(7, 'Sam'); H.act(m, 'A', { call: 'cover2', shell: 'show' });
  const l = H.encode(m);
  const flip = l.slice(0, 10) + (l[10] === 'A' ? 'B' : 'A') + l.slice(11);
  assert.equal(H.decode(flip), null);
  assert.equal(H.decode('hello'), null); assert.equal(H.decode(''), null); assert.equal(H.decode(null), null);
  assert.equal(H.decode('AAAAAAAAAAAAAAAAAAAAAAAA'), null);
});

test('a result is recomputed, never read from the link: tampered board bits change nothing', () => {
  const { m } = playOut(99, [{ call: 'cover0', shell: 'show' }, { play: VERTS }, { call: 'cover2', shell: 'disguise' }, { play: MESH }]);
  const st = H.replay(m);
  const truth = st.rounds[0].out;
  /* the link says the opposite of every snap */
  const lie = JSON.parse(JSON.stringify(m)); lie.claims = H.claimsOf(st).map(x => !x);
  const back = H.decode(H.encode(lie));
  assert.deepEqual(back.claims, lie.claims, 'the lie rides along');
  assert.deepEqual(H.replay(back).rounds[0].out, truth, 'and the engine says what happened');
  /* the replay runs the engine on the round seed, the call and the play, nothing else */
  const calls = [];
  H.replay(m, { run: (sc, p, seed, opt) => { calls.push({ seed, opt }); return E.run(sc, p, seed, opt); } });
  assert.deepEqual(calls.map(c => c.seed), [H.roundSeed(99, 1), H.roundSeed(99, 1)], 'both snaps of a round on the round seed');
  assert.deepEqual(calls.map(c => c.opt), [{ call: 'cover0', shell: 'show' }, { call: 'cover2', shell: 'disguise' }]);
  const r = E.run(H.scenario(), H.canon(VERTS), H.roundSeed(99, 1), { call: 'cover0', shell: 'show' });
  assert.equal(st.rounds[0].out.B, r.win ? 'td' : 'stop');
});

test('round seeds: deterministic, different by round and by match; test seeds never the round\'s', () => {
  assert.equal(H.roundSeed(5, 2), H.roundSeed(5, 2));
  const s = new Set([1, 2, 3, 4, 5, 6].map(r => H.roundSeed(5, r))); assert.equal(s.size, 6);
  assert.notEqual(H.roundSeed(5, 1), H.roundSeed(6, 1));
  const t = H.testSeeds(5, 1, 70); assert.equal(t.length, 70); assert.ok(!t.includes(H.roundSeed(5, 1)));
});

/* the winner rules, with the engine stubbed to say what each snap does */
test('winner: one scores and the other is stopped; both or neither is another round', () => {
  const cases = [
    { outs: [[true, false]], win: 'B', rounds: 1 },          /* round 1: B is on offense first */
    { outs: [[false, true]], win: 'A', rounds: 1 },
    { outs: [[true, true], [false, false], [true, false]], win: 'B', rounds: 3 },
    { outs: [[true, true], [true, false]], win: 'A', rounds: 2 }, /* round 2: B defends first, so A is on offense first */
    { outs: [[false, false], [true, true]], win: null, rounds: 2 }
  ];
  for (const c of cases) {
    let n = 0;
    const flat = c.outs.flat();
    const m = H.start(1, 'Sam');
    for (let k = 0; k < c.outs.length * 4; k++) m.acts.push(H.kindOf(k) === 'call' ? { call: 'cover1', shell: 'show' } : { play: MESH });
    const st = H.replay(m, { run: () => ({ win: flat[n++] }) });
    assert.equal(st.winner, c.win, JSON.stringify(c.outs));
    assert.equal(st.rounds.length, c.rounds);
    assert.equal(st.over, !!c.win);
    if (!c.win) assert.deepEqual([st.next.who, st.next.kind, st.next.round], [H.firstD(c.rounds + 1), 'call', c.rounds + 1]);
  }
});

test('turns: who may act, and the link ends at the turn', () => {
  const m = H.start(3, 'Sam');
  assert.throws(() => H.act(m, 'B', { call: 'cover1' }), /turn/);
  H.act(m, 'A', { call: 'cover1', shell: 'show' });
  assert.throws(() => H.act(m, 'A', { play: MESH }), /turn/);
  assert.throws(() => H.act(m, 'B', { play: { formation: 'gun3x1', routes: [], blocks: [], targets: [] } }), /play/, 'a play needs a read or a carrier');
  assert.equal(H.sender(m), 'A');
});

test('a full shootout over links is the same on both phones, and nothing comes after the end', () => {
  const script = [];
  const plays = [VERTS, MESH, ZONE, DRAWN];
  for (let i = 0; i < 40; i++) script.push(i % 2 === 0 ? { call: H.CALLS[i % 7], shell: i % 3 ? 'show' : 'disguise' } : { play: plays[i % 4] });
  const a = playOut(2024, script), b = playOut(2024, script);
  assert.equal(a.links.join(), b.links.join(), 'deterministic');
  assert.ok(a.st.over, 'someone wins in ' + a.st.rounds.length + ' rounds');
  assert.equal(a.st.winner, a.st.rounds[a.st.rounds.length - 1].out.A === 'td' ? 'A' : 'B');
  const last = a.links[a.links.length - 1];
  assert.ok(last.length < 1200, 'the last link: ' + last.length + ' chars over ' + a.st.rounds.length + ' rounds');
  /* one more action past the end is refused */
  const m = H.decode(last); m.acts.push({ call: 'cover1', shell: 'show' });
  assert.equal(H.decode(H.encode(m)), null);
  assert.throws(() => H.act(H.decode(last), 'A', { call: 'cover1' }));
  /* the links agree with each other as the history grows */
  for (let i = 1; i < a.links.length; i++) assert.ok(H.agrees(H.decode(a.links[i - 1]), H.decode(a.links[i])));
});

test('names: short, plain, no dashes', () => {
  assert.equal(H.cleanName('  Kai  '), 'Kai');
  assert.equal(H.cleanName('A very long name indeed'), 'A very long');
  assert.equal(H.cleanName('<b>x</b>'), 'bxb');
  assert.equal(H.cleanName('Jo' + String.fromCharCode(8212) + 'Jo'), 'Jo Jo');
  assert.equal(H.cleanName('Zoë'), 'Zoë');
});

test('the calls read as Daily Defense\'s buttons, from the engine', () => {
  assert.deepEqual(H.CALLS, E.CALL_KEYS.slice().sort((a, b) => H.CALLS.indexOf(a) - H.CALLS.indexOf(b)));
  assert.equal(H.callText('cover0'), 'Cover 0 · man, 6 rush');
  assert.equal(H.callText('cover1b'), 'Cover 1 · man, 5 rush');
  assert.equal(H.callText('cover2'), 'Cover 2 · zone, 4 rush');
});
