/* Names the pub and the dog may not have (`names.js`): what is held back, what is let through, and that the sim, the page and the server
 * all give the one answer. The words are spelled here only as far as a test must. */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { CONFIG as C } from '../config.js';
import { badName } from '../names.js';
import { newBar, startNight, makeCtx, step, command as queue, replay, upgradeBar, cleanName, nameOk } from '../sim.js';
import { claimable, cleanLog } from '../../functions/_bar/api.js';
import { makeBot } from '../bot.js';

const src = (f) => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8'), J = (x) => JSON.parse(JSON.stringify(x));
const all = (list, want) => { for (const n of list) assert.equal(badName(n), want, n); };

test('real words and names that hold a bad string are let through', () => {
  all(['Scunthorpe', 'Cockburn', 'Dickens', 'Essex', 'Sussex', 'Hancock', 'Shitake', 'Shiitake Bar', 'Shuttlecock', 'Peacock Inn', 'Cocktail', 'Assassin', 'Class Act', 'Matsushita', 'Fukuoka', 'Wankel', 'Swanky', 'Whitby', 'Titanic', 'Analyst',
    'Raccoon', 'Cocoon', 'Spicy', 'Spice', 'Pakistan', 'Niger', 'Nigel', 'Sniggers', 'Van Dyke', 'Retardant', 'Therapist', 'Grape', 'Drapers Arms', 'Rapeseed', 'Gobbledygook', 'Kikelomo', 'Tranquil', 'Nazareth', 'Fagin\'s', 'Twatt Inn', 'KK Bar'], false);
});

test('mild words a pub sign has always had are let through: that is the owner\'s to change', () => {
  all(['The Cock and Bull', 'The Golden Ass', 'Hell\'s Kitchen', 'Damn Fine Pub', 'Dick\'s Bar', 'Moby Dick', 'Old Bastard', 'Bollocks', 'Pussycat', 'The Pussy Cat', 'Puss in Boots'], false);
});

test('ordinary names are never caught by the swaps or by letters standing alone', () => {
  all(['The Corner Tap', 'Biscuit', 'Route 66', 'Big 45', 'Pub 4 U', 'B 4 5', 'A S H', 'Miss Hit', 'Night Owl', 'The Fox & Hounds', 'Spick and Span', 'Shift', 'Shirt', '', '...', C.regulars ? 'Earl' : ''], false);
  for (const k in C.regulars.list) assert.ok(nameOk(C.regulars.list[k].name)); assert.ok(nameOk(newBar(C, 1).layout.name));
});

test('strong profanity, and the usual dodges', () => {
  all(['fuck', 'The FUCK Inn', 'f.u.c.k', 'f u c k', 'fuuuuck', 'F*u*c*k', 'phuck', 'fcuk', 'motherfucker', 'sh1t', '$hit', '5h1t', 's.h.i.t', 'shiiit', 'shitty', 'bullshit', 'cunt', 'CuNt', 'bitch', 'b1tch', 'Bitches', 'son of a bitch', 'slut', 'wanker', 'w4nk3r', 'pu55y', '@sshole', 'ass hole', 'dick head', 'f\u00fcck'], true);
});

test('slurs get the strictest matching: alone, more than one, stretched, swapped, spaced, cut in two', () => {
  all(['n1gg3r', 'nigga', 'niggers', 'n i g g e r', 'ni gger', 'niggggga', 'xxniggaxx', 'faggot', 'f4gg0t', 'fag', 'Fags', 'spic', 'coon', 'COONS', 'kike', 'g00k', 'chink', 'paki', 'wetback', 'wet back', 'retard', 'Hitler', 'Nazi Bar', 'KKK'], true);
});

/* a night on to after hours, a few commands, and to its end */
function night(b, cmds) {
  const ctx = makeCtx(b, C), S = startNight(b, C), bot = makeBot(); let did = false; const took = [];
  while (!S.done && S.tick < 40000) { if (S.phase === 'after' && !did) { did = true; for (const c of cmds) { const n = S.log.length; queue(S, ...c); step(S, ctx); took.push(S.log.length > n); } } bot(S, ctx); step(S, ctx); }
  assert.ok(S.done); return { S, took };
}
const pub = () => { const b = newBar(C, 5); b.night = 15; b.layout.name = 'The Old Oak'; b.layout.items = [{ uid: 3, id: 'dog', gx: 5, gy: 9, rot: 0, fin: 'beagle', called: 'Biscuit' }]; b.layout.nextUid = 4; return b; };

test('a refused name is never kept: the old one stays, for the pub and the dog', () => {
  const { S, took } = night(pub(), [['rename', 'sh1t show'], ['petname', 3, 'fag'], ['rename', 's@h@i@t'], ['rename', 'The New Oak'], ['petname', 3, 'Crumb']]);
  assert.deepEqual(took, [false, false, false, true, true]); assert.equal(S.layout.name, 'The New Oak'); assert.equal(S.layout.items[0].called, 'Crumb');
  assert.equal(replay(pub(), S.log, C).result.checksum, S.result.checksum);
});

test('a log that carries a refused name, forged or from an older page, still replays, and the server keeps the old name', () => {
  const { S } = night(pub(), [['rename', 'The New Oak']]), at = S.log.findIndex(c => c[1] === 'rename');
  const log = J(S.log); log[at][2] = 'fuck this'; const end = replay(pub(), cleanLog(log), C); assert.ok(end, 'the night is not refused'); assert.equal(end.S.layout.name, 'The Old Oak');
  const twice = replay(pub(), cleanLog(log), C); assert.equal(twice.result.checksum, end.result.checksum);
});

test('a pub moved into an account: a name we would not take is not taken that way either', () => {
  const b = pub(); b.layout.name = 'n1gga'; b.layout.items[0].called = 'sh1t'; b.layout.away = [{ id: 'dog', called: '<b>Ok</b>' }];
  const c = claimable(J(b), C); assert.ok(c); assert.equal(c.layout.name, newBar(C, 5).layout.name); assert.equal(c.layout.items[0].called, undefined); assert.equal(c.layout.away[0].called, 'bOkb');
  assert.equal(claimable(J(pub()), C).layout.name, 'The Old Oak');
});

test('a pub already saved with such a name loads as it is: nobody is renamed behind their back', () => {
  const b = pub(); b.layout.name = 'Shit Creek'; assert.equal(upgradeBar(J(b), C).layout.name, 'Shit Creek'); assert.equal(startNight(upgradeBar(J(b), C), C).layout.name, 'Shit Creek');
});

test('one list, read by the sim that the page and the server share, and never written on a page', () => {
  assert.match(src('sim.js'), /from '\.\/names\.js\?v=\d+'/); for (const f of ['main.js', 'play.js', 'piece.js', 'index.html', 'config.js', '../functions/_bar/api.js']) assert.ok(!/names\.js/.test(src(f)), f + ' has its own way to the list');
  for (const f of ['main.js', 'play.js', 'piece.js', 'staff.js', 'index.html', 'config.js']) for (const w of src(f).split(/[^A-Za-z]+/)) assert.ok(!/^[A-Z]?[a-z]+$/.test(w) || !badName(w), f + ': ' + w);
  assert.equal(cleanName('  The   Oak '), 'The Oak');
});
