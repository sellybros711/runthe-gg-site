/* Run The Pub: a player who only reads the goal line.
 *
 * The bot does what the goal line says and nothing else. The headless
 * script, the tests and the browser check all play nights with it, which is
 * how "a new player gets through a night guided only by the goal line" is
 * held: if the goal line stops being enough, the bot fails first. */
import { command, goalOf, fightMarker } from './sim.js?v=145';

export function makeBot({ pourAt = null } = {}) {
  let key = null, since = 0;
  return function bot(S, ctx) {
    const g = goalOf(S, ctx), P = S.player;
    if (g.act === 'pour') {
      /* a recipe stops at each ingredient's line; anything else at the start of the green */
      const D = ctx.cfg.drinks[ctx.map.stations[P.at].drink];
      const stopAt = D.recipe ? P.lvl0 + (g.target - P.lvl0) * (pourAt != null ? pourAt / ctx.cfg.pour.good : 1) : pourAt != null ? pourAt : ctx.cfg.pour.good;
      if (!P.pouring) { if (g.ing) command(S, 'pour', g.ing); else command(S, 'pour'); }
      else if (P.fill >= stopAt) command(S, 'stop');
      key = g.key; return;
    }
    if (g.act === 'choice') { if (key !== g.key) { key = g.key; command(S, 'choice', g.id, g.d); } return; }
    if (g.act === 'line') { if (key !== g.key) { key = g.key; command(S, 'line', g.id); } return; }
    if (g.act === 'mix') { if (key !== g.key) { key = g.key; command(S, 'mix'); } return; }
    if (g.act === 'leave') { if (key !== g.key) { key = g.key; command(S, 'leave'); } return; }
    if (g.act === 'lockup') { if (key !== 'lockup') { key = 'lockup'; command(S, 'lockup'); } return; }
    if (g.act === 'choose') { if (key !== g.key) { key = g.key; command(S, 'resolve', 'kick'); } return; }
    if (g.act === 'fight') { const T = ctx.cfg.trouble.fight, m = fightMarker(S, ctx.cfg); if (Math.abs(m - 0.5) < T.zone / 3) command(S, 'swing'); return; }
    if (g.act === 'finish') { if (key !== 'finish' + S.tick) { key = 'finish' + S.tick; command(S, 'finish', 'walk'); } return; }
    if (g.act === 'dump') { if (key !== 'dump' + S.tick) { key = 'dump' + S.tick; command(S, 'dump'); } return; }
    if (g.act === 'pick') { if (key !== 'pick') { key = 'pick'; command(S, 'pick', g.i); } return; }
    if (g.act === 'end') { if (key !== 'end') { key = 'end'; command(S, 'end'); } return; }
    if (g.act === 'expand') { if (key !== g.key) { key = g.key; command(S, 'expand', g.id); } return; }
    /* the next step toward the chapter (sim.js nextStep): a table, a wall TV, an ad then a hire, a level */
    if (g.act === 'place') { if (key !== g.key) { key = g.key; command(S, 'place', g.id, g.gx, g.gy, 0); } return; }
    if (g.act === 'hang') { if (key !== g.key) { key = g.key; command(S, 'hang', g.id, g.wall, g.at); } return; }
    if (g.act === 'hire') { if (key !== g.key) { key = g.key; if (g.pick >= 0) command(S, 'hire', g.id, g.pick); else command(S, 'advertise', g.id, g.ad); } return; }
    /* the hiring agent's list: hire who the goal picked, or hand it back */
    if (g.act === 'agent') { if (key !== g.key) { key = g.key; if (g.pick >= 0) command(S, 'hire', g.id, g.pick); else command(S, 'dismiss'); } return; }
    if (g.act === 'glasses') { if (key !== g.key) { key = g.key; command(S, 'glasses', g.id); } return; }
    if (g.act === 'level') { if (key !== g.key) { key = g.key; command(S, 'level', g.id); } return; }
    if (g.act === 'buy') { if (key !== g.key + '!') { key = g.key + '!'; command(S, 'buy', g.id); } return; }
    const idle = !P.path.length && !P.task;
    if (g.act === 'wait') {
      if (key !== 'wait' && idle) { key = 'wait'; command(S, 'goto', g.x, g.y); }
      return;
    }
    if (g.act === 'use') {
      /* a new goal, or the same one with the player standing still for a second (it was not done) */
      if (g.key !== key || (idle && S.tick - since > 10)) { key = g.key; since = S.tick; command(S, 'use', g.k, g.id, g.verb || null); }
    }
  };
}
