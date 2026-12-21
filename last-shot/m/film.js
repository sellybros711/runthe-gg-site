/* THE FILM ROOM (2026-12-10). One short line on every result card that
 * teaches: what the defense did, and what beats it next time. The owner wants
 * the game to be "both a fun game and an educational coaching tool".
 *
 * NOTHING IS INVENTED. The line is picked from what the run's result says
 * happened, never from the drawing or a guess:
 *
 *   res.how, res.shot      no shot, a heave, a lost pass, a make too early, a
 *                          two when it took a three: the lesson is the clock
 *                          or the pass, before any word on the defense
 *   res.scheme             what they played: switch, fight over, go under, a
 *                          zone, the match-up
 *   res.screens            whether a screen was used at all (no screen, no
 *                          word on a screen scheme), and whether the shooter
 *                          was the cutter or the screener
 *   res.read               whether the man with the ball went off the call
 *
 * What beats what is the sim's own behaviour, held by test/film.test.mjs
 * against the sim: going under gives the jumper room, fighting over leaves
 * the roll, a switch puts a small on the roller, and each zone's soft spots
 * are the ones its shape leaves (defense.js ZONE_SHAPES).
 *
 * Pure. Numbers in a line come from the scenario and the result. Short
 * sentences, no dashes, a coach talking on the walk back to the bench. */
import { isZone } from './scenario.js?b=26b670ee81';

/* Each zone in a coach's words, and where its shape is soft. Measured, not
   taken from a book: a spot-up at each place against each zone (the film
   test runs it again), and these are the places the shooter had 4 ft or more. */
export const ZONE_SOFT = Object.freeze({
  zone23: { name: '2-3', soft: 'the wings and the top' },
  zone131: { name: '1-3-1', soft: 'the corners' },
  zone32: { name: '3-2', soft: 'the corners and the high post' }
});

/* Was the look a good one? The sim's own open threshold (4 ft). */
const OPEN_FT = 4;

/* The shooter's part in the last screen that involved him: 'cut', 'roll', or null. */
function roleOf(res) {
  const who = res.shooter, S = res.screens || [];
  for (let k = S.length - 1; k >= 0; k--) {
    if (S[k].cutter === who) return 'cut';
    if (S[k].screener === who) return 'roll';
  }
  return null;
}

/* { key, text }: key names the lesson (for the tests and the report), text is
   what the card shows. */
export function filmOf(sc, res) {
  if (!res || res.preview) return null;
  const say = (key, text) => ({ key, text });
  const shot = res.shot, used = (res.screens || []).length > 0, S = res.scheme;

  /* the clock and the ball first: no word on the defense explains these */
  if (res.how === 'clock' || !shot) {
    if (res.how === 'turnover') {
      const p = (res.passes || [])[res.passes.length - 1];
      return p && p.long ? say('long-pass', 'That pass was too long. Bring him closer to the ball.')
        : say('lane', 'A defender sat in that passing lane. Pass away from him.');
    }
    return say('clock', 'No shot went up. Start the play sooner.');
  }
  if (shot.bailout) return say('bailout', 'The play ran out of clock. Go earlier or draw fewer steps.');
  if (res.how === 'short') return say('short', 'Down ' + res.down + ', a two was never enough. Draw it for three.');
  if (res.answer) {
    const win = sc.winWindow.toFixed(1), at = res.shotAt.toFixed(1);
    return res.outcome === 'win' ? say('early-won', 'You scored with ' + at + ' left and got away with it. Under ' + win + ', they get no answer.')
      : say('early', 'You scored with ' + at + ' left. Too early. Under ' + win + ', they get no answer.');
  }

  const role = roleOf(res), open = shot.open >= OPEN_FT, rim = shot.zone === 'rim';
  /* a zone that sits in its spots: screens do not move it */
  if (ZONE_SOFT[S]) {
    const z = ZONE_SOFT[S];
    return say(S, 'They sat in a ' + z.name + ' zone. Screens don\'t move it. Attack ' + z.soft + '.');
  }
  /* man to man with no screen used: they never had to choose */
  if (!used) return say('no-screen', 'No screen, so they never had to choose. Set one for your shooter.');

  if (S === 'switch' || S === 'matchup') {
    const lead = S === 'matchup' ? 'A match-up zone switches every screen.' : 'They switched it.';
    /* a small on the roller only when the shot says a guard was on him */
    if (role === 'roll') return /^(PG|SG)$/.test(shot.byArch || '') ? say('switch-roll', lead + ' That put a small on your roller. Go back to it.')
      : say('switch-roll-big', lead + ' Your screener rolled into the gap. Keep going to him.');
    return say('switch', lead + ' A slip beats a switch. Roll the screener to the rim.');
  }
  if (S === 'over') {
    if (role === 'roll') return say('over-roll', 'They fought over the top. That leaves the roll, and you found it.');
    if (role === 'cut' && rim) return say('over-rim', 'They fought over. A cut to the rim gets behind that.');
    return say('over', 'They fought over the top. The roll is open behind it.');
  }
  if (S === 'under') {
    if (rim) return say('under-rim', 'They went under and sat in the lane. Shoot the jumper they gave up.');
    if (role === 'cut') return open ? say('under-open', 'They went under. That gives a shooter room. Make them pay.')
      : say('under-late', 'They went under and still got a hand up. The jumper has to go up sooner.');
    return say('under', 'They went under the screen. The jumper off it is open.');
  }
  return isZone(S) ? null : say('no-screen', 'No screen, so they never had to choose. Set one for your shooter.');
}

export const filmLine = (sc, res) => { const f = filmOf(sc, res); return f ? f.text : ''; };
