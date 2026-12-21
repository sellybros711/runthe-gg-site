/* STARTER PLAYS (the owner, 2026-11-13). Named plays a coach knows, one tap
 * from the clipboard. Each is legal from the default down 1, works, has its
 * own answer to the defense (so Test it has something to show), and has two
 * men who really get the shot (2026-12-10: over 200 seeds the less common
 * shooter takes 15% or more, held by test/starters.test.mjs):
 *
 *   Pin-down             beats going under. A zone takes it away. O5 rolls
 *                        after the pin: over the top it is O5, on a switch
 *                        either one, going under it is O2.
 *   Floppy               O2 off O3 from under the rim. A switch leaves a
 *                        guard on O3, who slips. Beats man, not a zone.
 *   Horns Twist          two ball screens, the big rolls. Fight over and O4
 *                        is alone at the high post. Holds up against all.
 *   Spain pick and roll  a back screen frees the roller, and the back
 *                        screener pops for three. Beats a switch.
 *   Elevator             O2 up through the doors for a top three. Fight
 *                        over and O5 rolls.
 *   Stagger              two screens in a row for O2. The second screener
 *                        slips.
 *   Veer                 a ball screen, then the screener pins away for O2.
 *                        The three, or O5 on the roll.
 *   Curl                 O2 lifts off one pin, O3 curls off the other to
 *                        the rim. A switch leaves O2 the three.
 *
 * Measured over 400 seeds (and 120 a defense) and held by
 * test/starters.test.mjs. Steps carry beat 1: one storyboard frame. */
import { SCENARIO } from './scenario.js?b=3ed8603e6d';
import { shapeKey } from './playbook.js?b=3ed8603e6d';

const P = (x, y) => ({ x, y });
const one = steps => steps.map(s => ({ ...s, beat: 1 }));

export const STARTERS = Object.freeze([
  {
    id: 'pin-down', name: 'Pin-down', note: 'O5 pins for O2, then rolls. O2 for three or O5 at the rim.',
    play: { goAt: 6, spots: SCENARIO.spots, steps: one([
      { kind: 'screen', who: 'O5', pts: [P(35, 10.5)] },
      { kind: 'move', who: 'O2', pts: [P(33.5, 9), P(38, 14), P(43, 23)] },
      { kind: 'move', who: 'O5', pts: [P(28, 6)] },
      { kind: 'pass', from: 'O1', to: 'O2' },
      { kind: 'shoot', who: 'O2' }]) }
  },
  {
    id: 'floppy', name: 'Floppy', note: 'O2 comes off O3 from under the rim. Switch it and O3 slips. Beats man. Not a zone.',
    play: { goAt: 6, spots: { O1: P(25, 31), O2: P(25, 4), O3: P(32, 8.5), O4: P(16, 9), O5: P(19, 9) }, steps: one([
      { kind: 'screen', who: 'O3', pts: [P(33, 10)] },
      { kind: 'move', who: 'O2', pts: [P(30, 6), P(36, 12), P(43, 22)] },
      { kind: 'move', who: 'O3', pts: [P(28, 6)] },
      { kind: 'pass', from: 'O1', to: 'O2' },
      { kind: 'shoot', who: 'O2' }]) }
  },
  {
    id: 'horns-twist', name: 'Horns Twist', note: 'O4 screens, O5 screens back and rolls. O4 is the outlet up high. Works on anybody.',
    play: { goAt: 8, spots: { O1: P(25, 31), O2: P(48, 4), O3: P(2, 4), O4: P(19, 19.5), O5: P(31, 19.5) }, steps: one([
      { kind: 'screen', who: 'O4', pts: [P(22.5, 28.5)] },
      { kind: 'move', who: 'O1', pts: [P(21, 30), P(18, 25)] },
      { kind: 'screen', who: 'O5', pts: [P(22, 23)] },
      { kind: 'move', who: 'O1', pts: [P(23, 22), P(28, 19)] },
      { kind: 'move', who: 'O5', pts: [P(23, 8)] },
      { kind: 'pass', from: 'O1', to: 'O5' },
      { kind: 'shoot', who: 'O5' }]) }
  },
  {
    id: 'spain', name: 'Spain pick and roll', note: 'O5 picks, O2 back screens his man, then pops. The roll or the three. Beats a switch.',
    play: { goAt: 8, spots: SCENARIO.spots, steps: one([
      { kind: 'screen', who: 'O5', pts: [P(27, 28.5)] },
      { kind: 'move', who: 'O1', pts: [P(31, 28), P(34, 24)] },
      { kind: 'screen', who: 'O2', pts: [P(26, 22)] },
      { kind: 'move', who: 'O5', pts: [P(25, 9)] },
      { kind: 'move', who: 'O2', pts: [P(22, 29.5)] },
      { kind: 'pass', from: 'O1', to: 'O5' },
      { kind: 'shoot', who: 'O5' }]) }
  },
  /* FOUR MORE LAST-SECOND SETS (2026-12-10), each with two men who really
     get the shot, measured the same way and held by the same tests. */
  {
    id: 'elevator', name: 'Elevator', note: 'O2 runs up between O4 and O5. The doors shut. Fight over it and O5 rolls.',
    play: { goAt: 7, spots: { O1: P(11, 27), O2: P(25, 4), O3: P(44, 16), O4: P(21.5, 18), O5: P(28.5, 18) }, steps: one([
      { kind: 'screen', who: 'O4', pts: [P(22, 20)] },
      { kind: 'screen', who: 'O5', pts: [P(28, 20)] },
      { kind: 'move', who: 'O2', pts: [P(25, 12), P(25, 22), P(25, 30)] },
      { kind: 'move', who: 'O5', pts: [P(27, 7)] },
      { kind: 'pass', from: 'O1', to: 'O2' },
      { kind: 'shoot', who: 'O2' }]) }
  },
  {
    id: 'stagger', name: 'Stagger', note: 'O4 and O5 screen in a row for O2. Chase him over both and O5 slips to the rim.',
    play: { goAt: 7, spots: { O1: P(40, 25), O2: P(2, 5), O3: P(48, 5), O4: P(11, 11), O5: P(19, 19) }, steps: one([
      { kind: 'screen', who: 'O4', pts: [P(10, 12)] },
      { kind: 'screen', who: 'O5', pts: [P(18, 21)] },
      { kind: 'move', who: 'O2', pts: [P(7, 11), P(14, 20), P(24, 30)] },
      { kind: 'move', who: 'O5', pts: [P(26, 7)] },
      { kind: 'pass', from: 'O1', to: 'O2' },
      { kind: 'shoot', who: 'O2' }]) }
  },
  {
    id: 'veer', name: 'Veer', note: 'O5 picks for O1, then veers away to pin for O2. The three, or O5 on the roll.',
    play: { goAt: 9, spots: { O1: P(25, 31), O2: P(2, 5), O3: P(48, 5), O4: P(17, 16), O5: P(31.5, 18.5) }, steps: one([
      { kind: 'screen', who: 'O5', pts: [P(27, 28.5)] },
      { kind: 'move', who: 'O1', pts: [P(31, 28), P(35, 23)] },
      { kind: 'screen', who: 'O5', pts: [P(9, 12)] },
      { kind: 'move', who: 'O2', pts: [P(6, 12), P(8, 22)] },
      { kind: 'move', who: 'O5', pts: [P(27, 8)] },
      { kind: 'pass', from: 'O1', to: 'O2' },
      { kind: 'shoot', who: 'O2' }]) }
  },
  {
    id: 'curl', name: 'Curl', note: 'O2 lifts off O5. Then O3 curls off O4 to the rim. Switch it and O2 has the three.',
    play: { goAt: 8, spots: SCENARIO.spots, steps: one([
      { kind: 'screen', who: 'O5', pts: [P(35, 10.5)] },
      { kind: 'move', who: 'O2', pts: [P(33.5, 9), P(38, 14), P(43, 23)] },
      { kind: 'screen', who: 'O4', pts: [P(15, 10.5)] },
      { kind: 'move', who: 'O3', pts: [P(16.5, 9), P(12.5, 13), P(17, 15.5), P(23, 8)] },
      { kind: 'pass', from: 'O1', to: 'O3' },
      { kind: 'shoot', who: 'O3' }]) }
  }
]);

export const starterById = id => STARTERS.find(s => s.id === id) || null;

/* A fresh copy to put on the clipboard. */
export const starterPlay = id => {
  const s = starterById(id);
  return s ? JSON.parse(JSON.stringify(s.play)) : null;
};

/* THE LADDER NEEDS YOUR OWN PLAY (the owner, 2026-11-23). In the playtest
   the unedited Pin-down won levels 1-1 to 1-5 with no drawing at all, so a
   new player was never pushed to draw. In a level a starter cannot run as is:
   the Plays sheet there shows none, and a play whose shape (shapeKey: spots,
   routes, Go at) is a starter's keeps Run It off with OWN_HINT. One edit (a
   spot, a route, the Go at) makes it the player's own. Free play, the Daily,
   Beat my play and playbooks are unchanged. */
/* A STARTER'S OLD SHAPE IS STILL A STARTER: a player who kept one as is has
   not made it his own, so the Ladder's rule cannot be dodged with an old
   save. The Pin-down before its roll (2026-11-26), and the Floppy, the Horns
   Twist and the Spain pick and roll as they were before each got a second
   live option (2026-12-10). */
const LEGACY = [
  { goAt: 6, spots: SCENARIO.spots, steps: [
    { kind: 'screen', who: 'O5', pts: [P(35, 10.5)] }, { kind: 'move', who: 'O2', pts: [P(33.5, 9), P(38, 14), P(43, 23)] },
    { kind: 'pass', from: 'O1', to: 'O2' }, { kind: 'shoot', who: 'O2' }] },
  { goAt: 6, spots: { O1: P(25, 31), O2: P(25, 4), O3: P(34, 7), O4: P(17, 8), O5: P(32, 8.5) }, steps: [
    { kind: 'screen', who: 'O5', pts: [P(33, 10)] }, { kind: 'move', who: 'O2', pts: [P(30, 6), P(36, 12), P(43, 22)] },
    { kind: 'pass', from: 'O1', to: 'O2' }, { kind: 'shoot', who: 'O2' }] },
  { goAt: 8, spots: { O1: P(25, 31), O2: P(48, 4), O3: P(2, 4), O4: P(19, 19.5), O5: P(31, 19.5) }, steps: [
    { kind: 'screen', who: 'O4', pts: [P(22.5, 28.5)] }, { kind: 'move', who: 'O1', pts: [P(21, 30), P(18, 25)] },
    { kind: 'screen', who: 'O5', pts: [P(22, 23)] }, { kind: 'move', who: 'O1', pts: [P(23, 22), P(28, 19)] },
    { kind: 'move', who: 'O5', pts: [P(25, 9)] }, { kind: 'pass', from: 'O1', to: 'O5' }, { kind: 'shoot', who: 'O5' }] },
  { goAt: 8, spots: SCENARIO.spots, steps: [
    { kind: 'screen', who: 'O5', pts: [P(27, 28.5)] }, { kind: 'move', who: 'O1', pts: [P(31, 28), P(34, 24)] },
    { kind: 'screen', who: 'O2', pts: [P(26, 22)] }, { kind: 'move', who: 'O5', pts: [P(25, 9)] },
    { kind: 'pass', from: 'O1', to: 'O5' }, { kind: 'shoot', who: 'O5' }] }
];
export const LEGACY_STARTERS = Object.freeze(LEGACY);
const KEYS = new Set([...STARTERS.map(s => shapeKey(s.play)), ...LEGACY.map(shapeKey)]);
export function isStarter(play) {
  /* the shape only: a read order of the coach's own does not make a starter his */
  try { return !!play && KEYS.has(shapeKey(play)); } catch (e) { return false; }
}
export const OWN_HINT = 'Make it yours. Change the starter or draw your own.';
export const NO_STARTERS = 'No starters in the Ladder. Draw your own play.';
