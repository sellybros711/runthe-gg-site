/* THE OPTIONS AND THE READ (the owner, 2026-11-26: "the game should know when
 * someone is open to shoot. Every play drawn will have multiple shooting
 * options", and "the person shooting should be the open man depending on what
 * the defense does").
 *
 * TWO HALVES, BOTH PURE:
 *
 *   optionsOf(sc, play)   from the drawing alone: every man who, by the end
 *                         of the play, stands where he can catch and score
 *                         (a play with no action at all has only the man
 *                         with the ball),
 *                         with a short label a coach would say ("wing three
 *                         off the pin-down", "roll to the rim", "spot-up,
 *                         weak side"). The drawn Shoot is option 1; the rest
 *                         are ranked by design value (below). The clipboard
 *                         lists them and the sim reads exactly these.
 *
 *   choose                at the decision moment the sim (readNow) looks
 *                         ahead for each option: how open he will be when the
 *                         ball gets to him and he lets it go, the lane's risk
 *                         (laneRisk), and what the make is worth. choose()
 *                         keeps the call while it is close to the best look,
 *                         and goes off it when the defense took it away.
 *
 * DESIGN VALUE (the clipboard's ranking): the shooter's open make rate for the
 * zone he ends in, times what those points are worth in this game (worthOf),
 * times how the play frees him (HOW): off a screen in full, a roll or a pop a
 * touch less, a spot-up less, a pull-up at the pull-up cost. Under MIN_DESIGN
 * he is not an option (a center at the arc). At most MAX_OPTIONS are listed.
 *
 * Nothing here draws a random number. */
import { COURT, dist, toRim, zoneOf, segDist } from './court-geo.js?b=342638a08a';
import { IDS, planOf, spotsAfter, holderAfter, cleanReads } from './playbook.js?b=342638a08a';

export const MAX_OPTIONS = 5;
/* THE COACH'S READ ORDER (2026-12-10). play.reads is a list of player ids,
   the coach's progression: who the man with the ball looks at first, second,
   third. A play with none (every play before this, and any play left in the
   game's order) reads exactly as it always did. The words for a place in it. */
export const READ_WORDS = Object.freeze(['', 'first', 'second', 'third', 'fourth', 'fifth']);
export { cleanReads };
/* The clipboard's one line on what the order does. */
export const READ_NOTE = 'He reads top to bottom. First good look gets the ball.';
export const MIN_DESIGN = 0.3;
/* How the play frees each kind of option, for the design ranking only. */
const HOW = { cut: 1, roll: 0.97, pop: 0.92, spot: 0.85, post: 0.8 };

/* What a make of `points` is worth here: 1 if it takes the lead, the
   overtime coin if it ties, nothing if you are still behind. A down 1 game
   values every make the same, so the read there is the best make chance. */
export function worthOf(sc, points) {
  const lead = sc.us + points - sc.them;
  return lead > 0 ? 1 : lead === 0 ? (sc.tuning.overtimeWin ?? 0.5) : 0;
}

/* A spot on the floor in a coach's words. */
export function spotWord(p) {
  const z = zoneOf(p), ax = Math.abs(p.x - COURT.RIM.x);
  if (z === 'rim') return 'at the rim';
  if (z === 'three') return p.y <= COURT.CORNER_Y ? 'corner three' : ax <= 7 ? 'top three' : 'wing three';
  if (p.y >= 15 && ax <= 4) return 'high post';
  if (p.y >= 14 && ax <= 12) return 'elbow jumper';
  if (p.y <= 9 && ax >= 7) return 'baseline jumper';
  return toRim(p) <= 11 ? 'short jumper' : 'long two';
}

/* The man with the ball when the play makes its read, the drawn shooter (or
   null), and the index of the pass the read replaces (or -1). */
export function deciderOf(sc, play) {
  const steps = play.steps || [];
  const shot = steps.findIndex(s => s.kind === 'shoot');
  let lp = -1;
  steps.forEach((s, i) => { if (s.kind === 'pass') lp = i; });
  const shooter = shot >= 0 ? steps[shot].who : null;
  if (lp >= 0 && steps[lp].to === holderAfter(sc, steps)) return { who: steps[lp].from, call: shooter, pass: lp };
  return { who: holderAfter(sc, steps), call: shooter, pass: -1 };
}

/* Every scoring option the drawing makes, in the order the man with the
   ball reads them: the game's (the drawn Shoot first, then by design) or the
   coach's own (play.reads), numbered from 1 either way. Pure: the same play,
   the same list. */
export function optionsOf(sc, play) {
  const base = gameOptions(sc, play), order = orderIn(play, base);
  if (!order) return base;
  return order.map((who, k) => ({ ...base.find(o => o.who === who), n: k + 1 }));
}

/* The coach's order over the options the drawing makes now, as player ids,
   or null when it is the game's order (none saved, or the same thing). An id
   the drawing no longer makes an option is dropped, and an option the order
   does not name goes after the ones it does, in the game's order. */
function orderIn(play, base) {
  const r = cleanReads(play && play.reads);
  if (!r || base.length < 2) return null;
  const mine = r.filter(id => base.some(o => o.who === id));
  const out = [...mine, ...base.filter(o => !mine.includes(o.who)).map(o => o.who)];
  return out.every((id, k) => base[k].who === id) ? null : out;
}
/* Does this play carry a read order of the coach's own? */
export const hasReadOrder = (sc, play) => !!orderIn(play, gameOptions(sc, play));

/* The play with option `who` moved one place up (dir -1) or down (dir 1) the
   read order, or back to the game's order (who null). A new play object; an
   order that comes out as the game's is not kept. */
export function moveRead(sc, play, who, dir) {
  const out = { ...play };
  delete out.reads;
  if (who == null) return out;
  const ids = optionsOf(sc, play).map(o => o.who), i = ids.indexOf(who), j = i + (dir < 0 ? -1 : 1);
  if (i < 0 || j < 0 || j >= ids.length) return play.reads ? { ...play } : out;
  [ids[i], ids[j]] = [ids[j], ids[i]];
  if (orderIn({ reads: ids }, gameOptions(sc, play))) out.reads = ids;
  return out;
}

const lastRoute = (steps, j, who) => { for (let i = j - 1; i >= 0; i--) if ((steps[i].kind === 'move' || steps[i].kind === 'screen') && steps[i].who === who) return i; return -1; };
/* The options in the game's own order. */
function gameOptions(sc, play) {
  if (!play || !play.spots || !Array.isArray(play.steps)) return [];
  let plan;
  try { plan = planOf(sc, play); } catch (e) { return []; }
  const steps = play.steps, end = spotsAfter(play, steps), dec = deciderOf(sc, play);
  const ballAt = dec.call ? end[dec.call] : end[dec.who];
  const action = steps.some(s => (s.kind === 'move' || s.kind === 'screen') && s.who !== dec.who);
  const out = [];
  for (const id of IDS) {
    const at = end[id];
    if (!at || !sc.roster[id]) continue;
    const arch = sc.roster[id].arch, A = sc.archetypes[arch], zone = zoneOf(at), points = zone === 'three' ? 3 : 2;
    // his last route, and what it was
    let j = -1;
    steps.forEach((s, k) => { if ((s.kind === 'move' || s.kind === 'screen') && s.who === id) j = k; });
    /* a play with no action (nobody but the man with the ball moves) has no
       options but his own shot: the defense is set, and a one tap shot stays
       a one tap shot. Once anything is drawn, everybody on the floor counts. */
    if (!action && id !== dec.who && id !== dec.call) continue;
    /* A SCREEN FOR NOBODY (2026-12-10, from QA). A man whose last job is a
       screen no cut comes off is standing in it with his back to the ball:
       the coach did not draw him a shot, and the read threw him passes
       nobody drew (and lost some). He is not an option until a cut uses his
       screen or he is given a move after it. */
    if (j >= 0 && steps[j].kind === 'screen' && !plan[j].usedBy.length && id !== dec.who && id !== dec.call) continue;
    let kind = 'spot', label;
    const where = spotWord(at);
    const P = j >= 0 ? plan[j] : null;
    if (id === dec.who) {
      kind = 'handler';
      label = zone === 'rim' ? 'drive to the rim' : zone === 'three' ? 'pull-up three' : 'pull-up jumper';
    } else if (P && P.uses.length) {
      kind = 'cut';
      /* a screener who then comes off a screen himself is rolling (the Spain
         pick and roll's big, off the back screen): a roll, not a cut */
      const prev = lastRoute(steps, j, id), rolling = prev >= 0 && steps[prev].kind === 'screen' && plan[prev].usedBy.length > 0;
      label = P.name === 'curl' && zone === 'rim' && !rolling ? 'curl to the rim' : (zone === 'rim' ? (rolling ? 'roll' : 'cut to the rim') : where) + ' off the ' + P.name;
    } else if (P && P.start && P.start.mode === 'used') {
      kind = toRim(at) <= 9 ? 'roll' : 'pop';
      label = kind === 'roll' ? 'roll to the rim' : zone === 'three' ? 'pop for three' : 'pop to the ' + where.replace(/ jumper$/, '');
    } else if (zone === 'three') {
      const side = Math.abs(at.x - COURT.RIM.x) <= 5 || Math.abs(ballAt.x - COURT.RIM.x) <= 3 ? null : (at.x - COURT.RIM.x) * (ballAt.x - COURT.RIM.x) > 0 ? 'strong side' : 'weak side';
      label = (at.y <= COURT.CORNER_Y ? 'corner spot-up' : 'spot-up') + (side && id !== dec.call ? ', ' + side : '');
    } else {
      kind = zone === 'rim' ? 'post' : 'spot';
      label = zone === 'rim' ? 'dunker spot' : where;
    }
    const how = kind === 'handler' ? (zone === 'rim' ? 1 : zone === 'three' ? sc.tuning.pullupThree : sc.tuning.pullupTwo) : HOW[kind] || HOW.spot;
    const design = Math.round(A[zone] * worthOf(sc, points) * how * 1000) / 1000;
    out.push({ who: id, kind, at: { x: Math.round(at.x * 10) / 10, y: Math.round(at.y * 10) / 10 }, zone, points, label, design, call: id === dec.call });
  }
  const call = out.find(o => o.call);
  const rest = out.filter(o => !o.call && o.design >= MIN_DESIGN).sort((a, b) => b.design - a.design || IDS.indexOf(a.who) - IDS.indexOf(b.who));
  const list = (call ? [call, ...rest] : rest).slice(0, MAX_OPTIONS);
  return list.map((o, k) => ({ n: k + 1, ...o }));
}

/* The clipboard's line for an option: "1 O2 wing three off the pin-down". */
export const optionLine = o => o.n + ' ' + o.who + ' ' + o.label;

/* ---------- the read, inside the sim ---------- */

/* The risk that a pass from a to b is lost: distance, and a defender sitting
   in its lane (not the passer's own man, not anybody standing on the passer,
   not the receiver's own man closing out on the catch). The sim's throw and
   the read both use this, so the read weighs the risk the throw will roll. */
export function laneRisk(T, defenders, a, b, o = {}) {
  const len = dist(a, b), long = len > T.longPass;
  let lane = Infinity;
  const dx = b.x - a.x, dy = b.y - a.y, L2 = dx * dx + dy * dy;
  for (const x of defenders) {
    if (o.handoff || !L2 || x === o.skip || dist(x.pos, a) <= 2) continue;
    const t = ((x.pos.x - a.x) * dx + (x.pos.y - a.y) * dy) / L2;
    if (t < 0.1 || t > (x.man === o.to ? 0.75 : 0.9)) continue;
    lane = Math.min(lane, segDist(x.pos, a, b));
  }
  const longK = long ? Math.min(1, (len - T.longPass) / 10 + 0.3) : 0;
  const laneK = Math.max(0, Math.min(1, (T.laneCover - lane) / T.laneCover));
  const risk = (T.passRiskLong ?? 0.06) * longK + (T.passRiskLane ?? 0.1) * laneK;
  return { risk, long, laneK, len };
}

/* THE CHOICE. cands: [{ n, who, value, open, call }]. The call is the drawn
   shooter: he runs it while its value is at least `stay` of the best look,
   and goes to the best look when the defense took it away.

   THE COACH'S ORDER (2026-12-10). With `order` (the option numbers as the
   coach ranked them) the read is a progression: the man with the ball takes
   the first one in that order whose value is at least `orderStay` of the best
   look on the floor. So the order matters (a first read that is a fair look
   gets the ball over a better second read), and a first read the defense
   took away is passed up. rank is how far down the order he went, from 1.
   The best look always passes its own bar, so the progression always ends. */
export function choose(cands, stay, order, orderStay = 0.75) {
  if (!cands.length) return null;
  const best = cands.reduce((b, c) => (c.value > b.value + 1e-9 ? c : b), cands[0]);
  if (Array.isArray(order) && order.length) {
    let rank = 0;
    for (const n of order) {
      const c = cands.find(q => q.n === n);
      if (!c) continue;
      rank++;
      if (c.value >= best.value * orderStay - 1e-9) return { pick: c, why: 'order', rank };
    }
    return { pick: best, why: best.open >= 4 ? 'open' : 'best' };
  }
  const call = cands.find(c => c.call);
  if (call && call.value >= best.value * stay - 1e-9) return { pick: call, why: 'call' };
  return { pick: best, why: best.open >= 4 ? 'open' : 'best' };
}

/* "O2", "O2 and O5", "O2, O5 and O1". */
export const listWho = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
/* The men the progression passed up before it got to the pick, in order. */
export const passedOpts = read => (read && read.order && read.rank > 1 ? read.options.filter(o => o.n < read.rank).sort((a, b) => a.n - b.n) : []);
export const passedUp = read => passedOpts(read).map(o => o.who);

/* WHY A MAN WAS PASSED UP, in the words the board's rings use (from QA,
   2026-12-10: the caption said "covered" about a man with a green ring).
   Late: the read saw him get his shot off only at the bail-out mark. Then
   the ring's own thresholds: under COVERED_FT feet he is covered (red), under
   OPEN_FT a hand is up (amber), and past that he was open and somebody else
   was simply the better look. */
export const COVERED_FT = 2, OPEN_FT = 4;
export const lookOf = o => (o.late ? 'late' : o.open < COVERED_FT ? 'covered' : o.open < OPEN_FT ? 'hand' : 'open');
/* One short sentence on the man (or men) the read went past. past: true for
   the reason's past tense ("O2 was covered."). */
export function passedLine(opts, past) {
  const who = listWho(opts.map(o => o.who)), kinds = new Set(opts.map(lookOf)), many = opts.length > 1;
  const k = kinds.size === 1 ? [...kinds][0] : 'mixed';
  if (k === 'late') return who + (past ? (many ? ' were late.' : ' was late.') : ' late.');
  if (k === 'covered') return who + (past ? (many ? ' were covered.' : ' was covered.') : ' covered.');
  if (k === 'hand') return who + (past ? ' had a hand up.' : ' hand up.');
  return who + (past ? (many ? ' were passed up.' : ' was passed up.') : ' passed up.');
}

/* The read's own words, short. lead: what the defense did ("They switched."). */
export function readCaption(read, lead) {
  const c = read.options.find(o => o.call), p = read.options.find(o => o.who === read.pick);
  /* the coach's order: say how far down it he went, and nothing when the
     first read is the drawn shot (the play ran as drawn) */
  if (read.order && p) {
    if (read.rank <= 1) return p.call ? null : p.who + ' was the first read.';
    return passedLine(passedOpts(read)) + ' ' + p.who + ' was the ' + READ_WORDS[read.rank] + ' read.';
  }
  if (!c || !p || read.why === 'call') return null;
  const look = lookOf(c);
  /* the call was open and somebody else was better: no "covered", and no
     word on the defense, which did not take him away */
  if (look === 'open') return c.who + ' open. ' + (p.who === read.by ? p.who + ' keeps it.' : p.who + ' the better look.');
  const head = (lead ? lead + ' ' : '') + passedLine([c]);
  if (p.who === read.by) return head + ' ' + p.who + ' keeps it.';
  /* the pick covered too: the chip says COVERED, so the caption does not call it a good look (playtest, 2026-12-21) */
  return head + ' ' + p.who + (p.open >= OPEN_FT ? ' open.' : p.open < COVERED_FT ? ' had more room.' : ' the best look.');
}
/* What the reason leads with when the read went off the call (past tense). */
export function readReason(read) {
  const c = read.options.find(o => o.call), p = read.options.find(o => o.who === read.pick);
  if (!p) return '';
  if (read.order) {
    const up = passedOpts(read);
    return up.length ? passedLine(up, true) + ' ' + p.who + ' was the ' + READ_WORDS[read.rank] + ' read. ' : p.call ? '' : p.who + ' was the first read. ';
  }
  if (!c || read.pick === read.call) return '';
  const go = read.pick === read.by ? read.by + ' kept it. ' : read.by + ' found ' + read.pick + '. ';
  if (lookOf(c) === 'open') return read.pick === read.by ? read.by + ' had the better look and kept it. ' : read.pick + ' was the better look. ' + read.by + ' found him. ';
  return passedLine([c], true) + ' ' + go;
}
