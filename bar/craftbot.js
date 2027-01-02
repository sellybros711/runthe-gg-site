/* Run The Pub: a player who makes drinks. `bot.js` pours and buys by the goal line. This one does the rest of an evening with the shop open: the test mix, a new
 * drink, its two questions, its name, a No. 2, and better jobs for the crew. For the headless script and the tests, never for the page.
 *
 * `train`: they train the crew as well, one each a day out of what is left over. `how` 'none' makes no drinks and only trains.
 * `how`: 'random' takes anything that is open, 'careful' reads the clues and what the crew say, 'expert' knows every table by heart. Its dice are its own. */
import { command, careerOf, cashNow, shopNow, trainList, trainNot, nextStep } from './sim.js';
import * as LAB from './lab.js';

export function makeCrafter({ how = 'careful', seed = 1, train = false } = {}) {
  const roll = ((n) => () => { n = (Math.imul(n, 1664525) + 1013904223) | 0; return (n >>> 8) / 16777216; })(seed * 7919 + 17), pick = (l) => l[Math.floor(roll() * l.length)], some = (l, n) => { const a = l.slice(), out = []; while (out.length < n && a.length) out.push(a.splice(Math.floor(roll() * a.length), 1)[0]); return out; };
  const smart = how !== 'random', words = { great: 3, good: 2, fine: 1, odd: 0 };
  function design(S, cfg) {
    const o = LAB.openOf(cfg, S), most = S.built.cocktails ? 3 : 2; let best = null, top = -1;
    for (let k = 0; k < (smart ? 60 : 1); k++) {
      const d = { b: pick(o.spirits), t: pick(o.flavors), i: some(o.mixins, 1 + Math.floor(roll() * most)) }, long = LAB.isLong(d.i), right = o.glasses.filter(g => LAB.LONG.includes(g) === long), dress = o.garnish.filter(r => LAB.GARNISH[r].includes(d.t));
      d.g = smart && right.length ? pick(right) : pick(o.glasses); d.r = smart && dress.length ? pick(dress) : pick(o.garnish); d.a = pick(LAB.STATS); d.h = smart ? LAB.plainTech(cfg, S, d.i) : pick(o.techniques);
      if (!Object.keys(cfg.menu.lines).some(l => { const w = LAB.lineNot(S, cfg, d.i, d.g, l); return !w || w === 'full'; })) continue;
      const w = words[how === 'expert' ? LAB.wordOf(cfg, d.b, d.t, d.i) : LAB.matchOf(d.b, d.t, d.i).word], v = w * 10 + d.i.length + (LAB.madeBefore(S.lab, [d.b, ...d.i]) ? -15 : 0) + roll(); if (v > top) { top = v; best = d; }
    }
    return best;
  }
  /* the crew, last of all: the most points for the money, and with money to spare: a third of what there is at most, a sixth while a table or a hire for the next chapter is being saved for. 'random' takes anything it can pay for */
  function teach(S, cfg, send) {
    const part = /^(seat|expand|hire|tv|build)$/.test(nextStep(S, cfg).kind) ? 6 : 3;
    for (const role in S.career || {}) if (!trainNot(S, cfg, role)) {
      const l = trainList(S, cfg, role).filter(a => !a.not && (how === 'random' || cashNow(S) >= a.price * part)), worth = (a) => a.skills.length * (a.gain[0] + a.gain[1]) / a.price;
      if (l.length) return send('train' + role, 'train', role, how === 'random' ? pick(l).id : l.sort((a, b) => worth(b) - worth(a))[0].id);
    }
    return false;
  }
  const sender = (S, done) => (k, ...c) => { if (done.has(k)) return false; done.add(k); command(S, ...c); return true; };
  /* what it sends this evening or (`only` the work there is) in the morning, one command at a time: each is decided once the one before has been taken */
  const craft = function (S, ctx, done, only) {
    const cfg = ctx.cfg, send = sender(S, done); if (!shopNow(S) || S.rules < 9) return false; if (how === 'none') return !only && train && teach(S, cfg, send);
    if (!only && !done.has('mix') && S.no >= cfg.originals.from) {
      const o = LAB.openOf(cfg, S), can = LAB.mixable(cfg, S), hit = can.length && (how === 'expert' || how === 'careful' && roll() < 0.5) ? cfg.drinks[pick(can)].recipe.map(r => r[0]) : null, b = hit ? hit[0] : pick(o.spirits), ids = hit ? hit.slice(1) : some(o.mixins, 1 + Math.floor(roll() * 2));
      if (LAB.SPIRITS[b] ? !LAB.mixNot(S, cfg, b, ids) : false) return send('mix', 'testmix', b, ids.join('+')); done.add('mix');
    }
    for (const q of ['p', 'q']) {
      const p = S.lab && S.lab[q]; if (!p) continue;
      if (LAB.ready(S, cfg, q) && !done.has('name' + p.id)) {
        const i = LAB.recipeOf(p).slice(1).map(r => r[0]), on = S.layout.house || {}, total = (l) => { const d = S.lab.d.find(d => d.id === on[l]); return d ? d.c ? LAB.totalOf(d) : 99 : -1; }, lines = Object.keys(cfg.menu.lines).filter(l => !LAB.lineNot(S, cfg, i, p.g, l)).sort((a, b) => total(a) - total(b));
        if (lines.length && total(lines[0]) < 99) return send('name' + p.id, 'launch', p.o ? 'Second ' + p.id : 'Drink ' + p.id, lines[0], q);
      }
      const n = LAB.asking(S, cfg, q); if (n && !done.has('ask' + p.id)) { const sum = (a) => LAB.timesOf(S.lab, cfg, { ...p, d: p.d.map((v, i) => (i === n - 1 ? a : v)) }).reduce((x, y) => x + y), l = Object.keys(LAB.ASKS[n - 1]); return send('ask' + p.id, 'advise', n, smart ? l.sort((a, b) => sum(b) - sum(a))[0] : pick(l)); }
      if (!LAB.craftNot(S, cfg, q)) { done.delete('ask' + p.id); return send('work' + p.id, 'craft', ...(q === 'q' ? ['q'] : [])); }
    }
    if (only) return false;
    for (const role in S.career || {}) { const c = careerOf(S, cfg, role), J = cfg.careers.jobs, up = c.level === cfg.careers.at.length ? c.can.filter(j => J[j].from && !c.known.some(k => k.job === j)).sort((a, b) => (J[b].hidden || 0) - (J[a].hidden || 0)) : []; if (up.length) return send('job' + role, 'promote', role, how === 'random' ? pick(up) : up[0]); }
    if (!done.has('new2') && S.no >= cfg.originals.from) {
      const k = done.has('new') ? 'new2' : 'new', cost = LAB.costFor(S, cfg); if (cost && cashNow(S) < cost * 1.5) { done.add('new2'); return craft(S, ctx, done); }
      const first = smart && S.lab && S.lab.d.filter(d => LAB.canFollow(cfg, S.lab, d)).sort((a, b) => LAB.totalOf(b) - LAB.totalOf(a))[0]; let d = null;
      if (first && roll() < 0.35) { const o = LAB.openOf(cfg, S); for (let n = 0; n < 40 && !d; n++) { const i = some(o.mixins, 1 + Math.floor(roll() * 2)), e = { b: first.b, t: first.t, i, g: LAB.isLong(i) ? 'tall' : 'rocks', r: first.r, a: first.a, h: LAB.plainTech(cfg, S, i), o: first.id }; if (words[LAB.wordOf(cfg, e.b, e.t, i)] > 1 && !LAB.whyNot(S, cfg, e.b, e.t, i, e.g, e.r, e.a, e.h, e.o)) d = e; } }
      d = d || design(S, cfg); if (d && !LAB.whyNot(S, cfg, d.b, d.t, d.i, d.g, d.r, d.a, d.h, d.o)) return send(k, 'create', 'c', d.b, d.t, d.i.join('+'), [d.g, d.r, d.a, d.h].concat(d.o || []).join(':')); done.add(k); return craft(S, ctx, done);
    }
    return train && teach(S, cfg, send);
  };
  craft.teach = (S, ctx, done) => train && shopNow(S) && S.rules > 8 && teach(S, ctx.cfg, sender(S, done));
  return craft;
}
