/* Run The Pub: what the night card may say about tomorrow.
 *
 * Every line on it is true whatever you do after close: the day of the week, the weather (the night's own seed), who of
 * the regulars is due and who brings a friend (their days and their hearts, both settled once the pub is shut), a big
 * night (booked by the card itself, `S.nextBig` in sim.js), and the rent. What still hangs on you is said as what it
 * needs, never as a promise. `bar/test/regulars.test.mjs` plays the next night and holds each line to it.
 *
 * Pure: the page draws it, and the sim never reads it. */
import { mixSeed } from './rng.js?v=1';
import { dayName, dayOf, weatherOf, dueOn, heartsOf, toNextHeart, visitMax, eventsFor, unlockInfo, needsOf, rentNight } from './sim.js?v=108';

export function tomorrowOf(cfg, bar, S) {
  const night = S.no + 1, day = dayOf(night), W = cfg.week, crowd = W.crowd[day];
  const info = unlockInfo(cfg, S.no, S.built, S.hires, S.layout);   // the same question the next night asks (startNight)
  const due = dueOn(cfg, night, S.regs).map(d => {
    const pts = S.regs[d.id] || 0, left = toNextHeart(cfg, pts);
    /* `near`: a visit that goes well is enough for their next heart */
    return { ...d, name: cfg.regulars.list[d.id].name, hearts: heartsOf(cfg, pts), near: left > 0 && left <= visitMax(cfg) ? heartsOf(cfg, pts) + 1 : 0 };
  });
  /* a big night whose day it is, that the pub is not ready for: what is missing, so there is something to do about it */
  let short = null;
  if (!S.nextBig && info.chapter >= 2) {
    const id = cfg.bigOrder[Math.floor((night - 1) / 7) % cfg.bigOrder.length], ev = cfg.events[id];
    if (ev.day === day) short = { id, name: ev.name, needs: needsOf(cfg, ev.unlock, info).filter(n => !n.ok).map(n => n.label) };
  }
  return {
    night, day: dayName(cfg, night), crowd: W.says.find(s => crowd >= s.from).text,
    weather: weatherOf(cfg, night, mixSeed(bar.seed, night)),
    big: S.nextBig || null, short: short && short.needs.length ? short : null,
    book: S.nextBig ? [] : eventsFor(cfg, info, night, S.chapter).filter(e => e.ok).map(e => e.id),
    rent: rentNight(cfg, night), due,
  };
}
