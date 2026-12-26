/* Run The Course: the town's side of the story (the owner's pre-launch plan, 2026-12-01: "Town and chapter
 * beats"). Two things on the day's card, both worked out from the course before the day, the course after it
 * and the day's result. A scene that could come round again is remembered in the course's records (sim.js toldOf):
 *
 *   paperOf   the morning paper's headline about the day (The Daily Divot)
 *   beatsOf   a short scene when the day reached a milestone: a first building, a first hire, a new hole,
 *             going Public, a star rating, a round number of days
 *
 * The people: Walt, who sold you the course, and Mayor Dee. Every number in a line comes from the config or
 * the day. Presentation only: nothing here reaches the sim or the server. */

import { the, bareName, goalBasis, tellsOf, toldOf, TELLS } from './sim.js?v=69';

const WALT = 'Walt', MAYOR = 'Mayor Dee';
/* the rival's owner speaks from config (rival.owner) */
const money = v => '$' + Math.round(v).toLocaleString('en-US');

/* WHAT THE EVENING IS SAVING FOR, in the line: how much is short, what it would buy (sim.js nextSpend's `big`), and about how many usual days away it is (`days`, sim.js daysTo. 0: not said).
   A person is trained or hired, a hole has no 'the', and a chapter that is short of stars says so */
export function saveSay(it, short, days) {
  const name = String(it.name || ''), when = days > 0 ? ' About ' + days + (days === 1 ? ' day.' : ' days.') : '', stars = it.kind === 'tier' && it.locked ? it.stars + ' stars' : '';
  if (stars && !(short > 0)) return 'Get to ' + stars + ' to go ' + name.replace(/^Go /, '') + '.';
  return money(short) + ' more ' + (stars ? 'and ' + stars + ' ' : '') + (it.kind === 'train' ? 'to train ' + name.split(' ')[0] : it.kind === 'tier' ? 'to go ' + name.replace(/^Go /, '') : it.layout ? 'for Hole ' + it.hole : it.kind === 'post' || it.kind === 'cand' ? 'to hire a ' + it.job
    : it.kind === 'clear' ? 'to clear the ' + name.replace(/^Clear (the )?/, '').toLowerCase() : it.kind === 'sig' ? 'for a ' + name : 'for ' + (/^Hole \d/.test(name) ? name : the(name))) + '.' + when;
}
/* TOMORROW'S GOAL, one shape every night: the number, and one true reason it is what it is (a tester, 2026-12-26: it was worded six ways, once as 120% of the fees booked, and once a
   win streak raised a goal that a sale had just lowered). `T` is tomorrow set up the way the night would leave the course now (sim.js startShift), `r` today's result, `was` the won days in a
   row before it. In the first week the goal is a share of the fees on tomorrow's tee sheet (sim.js goalFor), and a better crew or another fee moves those, so it says about. */
export function goalSay(T, r, was, cfg) {
  const G = cfg.economy.goal, by = goalBasis(T, cfg), n = v => Math.min(G.most, v), had = n(was), run = n(T.records.streak), up = T.goal > r.goal, week = by.sheet && T.no > 1 && T.no <= G.week.length && T.land === 'home';
  const why = T.goal === r.goal ? 'The same as today.' : T.champ ? 'It is ' + cfg.championship.name + '.' : T.event === 'tourney' ? 'It is a tournament day.'
    : T.event === 'sale' ? cfg.rival.short + ' has a sale, so fewer will come.' : T.event === 'outing' ? 'A big outing is booked.' : T.shut && !r.shut ? 'Hole ' + T.shut + ' is closed.'
    : week ? (up ? (G.week[T.no - 1] > G.week[T.no - 2] && T.goal / r.goal <= (G.week[T.no - 1] / G.week[T.no - 2]) ** 2 ? /* the share is most of the rise */ 'It grows a little each day this week.' : 'More golfers are booked.') : 'Fewer golfers are booked.') : by.sheet ? 'It follows the golfers booked.'
    : G.on[r.event] ? 'Back to a usual day.' : r.shut && !T.shut ? 'Every hole is open again.' : had && !run && !up ? 'The loss ended your run.' : run > had && up ? (run === 1 ? 'You won today.' : 'You have won ' + T.records.streak + ' days in a row.') : up ? 'Your usual day is growing.' : 'Your usual day is smaller.';
  return 'Goal tomorrow: ' + (by.sheet ? 'about ' : '') + money(T.goal) + '. ' + why;
}

/* the milestones a day can reach, each found from before and after */
export function beatsOf(before, after, r, cfg) {
  const out = [], eco = cfg.economy, news = tellsOf(before, after, r, cfg) & ~toldOf(before, cfg), now = k => (news & TELLS[k]) !== 0;   // `now`: it happened today, and never before
  const crew = c => (c && c.crew) || {}, raw = c => Object.keys(crew(c)).filter(k => crew(c)[k].raw), first = who => who.name.split(' ')[0];
  if (r.no === 1) { const n = raw(before).map(k => first(crew(before)[k]));
    out.push({ who: WALT, lines: ["Keys are yours, kid. It's a little muni and it needs love.", n.length > 1 ? n.slice(0, -1).join(', ') + ' and ' + n[n.length - 1] + ' come with it. Train them up.' : 'Keep the greens cut and the folks moving. They\'ll come back.'] }); }
  for (const id in eco.pads) {
    const p = eco.pads[id];
    if (p.kind !== 'unlock' || before.unlocks[id] === 'done' || after.unlocks[id] !== 'done') continue;
    const first = !Object.keys(eco.pads).some(k => eco.pads[k].kind === 'unlock' && before.unlocks[k] === 'done');
    out.push({ who: WALT, lines: first ? ['A ' + p.name + '! I never could afford one of those.', "Folks notice when a place gets better. You'll see."] : ['The ' + p.name + ' looks sharp. The old place is coming back.'] });
  }
  /* the first of the people you started with to be trained, and the first person hired for the shop */
  { const had = raw(before), start = Object.keys(eco.training.raw.crew), done = start.find(k => had.includes(k) && crew(after)[k] && !crew(after)[k].raw && crew(after)[k].name === crew(before)[k].name);
    if (done && now('trained')) out.push({ who: WALT, lines: [first(crew(after)[done]) + ' is trained up? I never had the patience.', 'Now go find who is holding you up next.'] });
    if (now('shop')) out.push({ who: WALT, lines: ['You hired a ' + eco.staff.seller.name + '? Look at you, running a real business.', 'That shop sat dark my whole last year.'] }); }
  for (const ord of r.opened || []) {
    const last = ord === r.opened[r.opened.length - 1], n = after.holes.filter(h => h.open).length, pub = eco.tiers.public;
    out.push({ who: MAYOR, lines: last && n === after.holes.length ? [n + ' holes. A full course, right here in town.', "I'm booking my tee time now."]
      : last && n >= pub.holes && after.tier === 'muni'
      ? [n + ' holes! That\'s a real course now.', 'Get to ' + pub.stars + ' stars and you can go Public.']
      : ['Hole ' + ord + ' opens tomorrow. The town is talking.', "I might even come play it. Don't tell the council."] });
  }
  if (after.tier !== before.tier && eco.tiers[after.tier]) out.push({ who: MAYOR, lines: ['A ' + eco.tiers[after.tier].name + ' course in our town. I\'ll cut the ribbon myself.', 'Bigger crowds from tomorrow. Bigger fees too.'] });
  if (r.tourney && !(before.tourney || {}).n) out.push({ who: MAYOR, lines: ['Our first ' + bareName(r.tourney.name) + '! I handed over the trophy myself.', 'Let\'s make it a tradition.'] });
  const R = cfg.rival, chip = R.owner;
  if (r.no === R.fromDay) out.push({ who: chip, lines: [chip + ', ' + R.name + '. Right across the road.', 'Cute little course. My ' + r.rival.toFixed(1) + ' stars say hi.'] });
  if (now('beat')) out.push({ who: chip, lines: ['Your stars beat mine? Huh.', "Enjoy it. Pinecrest doesn't stay behind for long."] });
  if (now('back')) out.push({ who: chip, lines: ['Back on top where I belong.', 'Your golfers know where to find me.'] });
  if (after.tier !== before.tier && after.tier === 'public') out.push({ who: chip, lines: ['Public, huh? I went private years ago. Some of us have standards.'] });
  if (after.tier !== before.tier && after.tier === 'semi') out.push({ who: chip, lines: ['Semi-Private? Members? You?', "We'll see how long they stay."] });
  if (after.tier !== before.tier && after.tier === 'club') out.push({ who: chip, lines: ['A country club. Across the road from me.', 'Fine. You win this one.'] });
  if (after.tier !== before.tier && after.tier === 'tour') out.push({ who: WALT, lines: ['The tour is coming to our town. To my old course.', "I'm going to need a minute."] });
  if (now('members')) out.push({ who: WALT, lines: [after.members + ' members signed up. They pay every morning, rain or shine.', 'Treat them right and more will come.'] });
  const best = Math.max(r.stars0, (before.records && before.records.stars) || 0);   // the best rating yet is in the records, so each mark is passed once
  for (const s of [3, 4, 4.5]) if (best < s && r.stars >= s) out.push({ who: WALT, lines: [s + ' stars. The paper noticed, and so did I.', s >= 4 ? 'I never got past three. Not once.' : "Not bad for a course I couldn't give away."] });
  for (const d of [10, 25, 50, 100]) if (r.no === d) out.push({ who: WALT, lines: [d + ' days. ' + (d === 10 ? 'I gave you a week, tops.' : d === 25 ? 'The regulars know your name now.' : d === 50 ? "You've made this place your own." : 'A hundred days. Frame something.')] });
  return out;
}

/* the paper's headline: the biggest thing that happened, and a line under it */
export function paperOf(before, after, r, cfg, castOf) {
  let head;
  const named = after.brand && after.brand.name, US = named || 'Local course', us = named || 'the local course';   // your course's name, once it has one
  const arc = (r.regs || []).find(e => e.ev === 'arc'), hi = (r.regs || []).find(e => e.ev === 'hi');
  if (r.tourney && r.tourney.board.length) head = r.tourney.board[0].name + ' wins ' + the(r.tourney.name);
  else if (after.tier !== before.tier && cfg.economy.tiers[after.tier]) head = US + ' goes ' + cfg.economy.tiers[after.tier].name;
  else if ((r.opened || []).length) head = 'Hole ' + r.opened[r.opened.length - 1] + ' opens tomorrow';
  else if (r.rival && r.stars0 < r.rival && r.stars >= r.rival) head = US + ' passes ' + cfg.rival.short;
  else if (r.stars0 < 4 && r.stars >= 4) head = 'Four stars for ' + us;
  else if (arc) head = castOf(cfg, arc.id).arc[arc.n];
  else if (r.rival && r.stars0 >= r.rival && r.stars < r.rival) head = cfg.rival.short + ' pulls ahead of ' + us;
  else if (r.no === cfg.rival.fromDay) head = cfg.rival.name + ' opens across the road';
  else if (r.event === 'sale') head = r.goalMet ? cfg.rival.short + " sale can't stop " + us : cfg.rival.short + ' sale steals the crowd';
  else if (r.duds >= 3) head = r.duds + ' golfers say a lesson at ' + us + ' was no help';
  else if (r.walkOffs >= 3) head = r.walkOffs + ' groups walk off at ' + us;
  else if (r.event === 'rain') head = r.goalMet ? 'Rain or not, the course hits its goal' : 'Rain washes out the day';
  else if (r.event === 'outing') head = r.goalMet ? 'Big outing, big day' : 'Outing swamps the course';
  else if (r.event === 'heat') head = r.goalMet ? (after.unlocks && after.unlocks.snack_shack === 'done' ? 'Heat wave sells out the snack shack' : 'Hot day, and the course still hits its goal') : 'Heat wave wilts the course';
  else if (r.event === 'critic') head = r.stars >= r.stars0 ? 'Critic leaves happy' : 'Critic leaves grumbling';
  else if (hi) head = 'New face at the course: ' + castOf(cfg, hi.id).name;
  else head = r.goalMet ? 'Course beats its goal by ' + money(r.cash - r.goal) : 'Tough day: ' + money(r.cash) + ' of ' + money(r.goal);
  const sub = r.rounds + (r.rounds === 1 ? ' round. ' : ' rounds. ') + r.stars.toFixed(1) + ' stars.' + (r.low ? ' Low round ' + r.low + '.' : '') + (r.rival ? ' ' + cfg.rival.short + ' ' + r.rival.toFixed(1) + '.' : '');
  return { head, sub };
}
