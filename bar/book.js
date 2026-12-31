/* Run The Pub: THE BOOK, every regular and every coaster. `main.js` opens and shuts it, and only ever by a button. It is its own file
 * because nobody opens it in the first seconds. `lent` is what main.js lends: the night and its map (never kept, they change), which page is
 * open, and the pictures and words it shares with the night card. */
import { coastersFor, heartsOf, toNextHeart, usualOf, unlockInfo, needsOf, lineOpen, onMenu, priceOf, biteOf, stageOf } from './sim.js?v=143';
import { late } from './late.js?v=12';
/* a late file too, so it is asked for as this one was (late.js) */
const { coasterArt, coasterKind, keepArt } = await late('./icons.js?v=47');

/* WHAT THE ROOM SAYS ABOUT YOUR PRICES. A guest who was just handed something steep now and then says so, and a kind price now and then gets a kind word. Words only:
 * it reads the night and never touches it, so no rule, replay or dollar knows of it. It is in this file because it comes late and no start waits for it.
 * {p} is what they paid, {N} the same in words, {a} the thing. Regulars say it their own way. */
export const GRIPES = {
  any: ['{N} bucks for {a}?', '{p}? I\'ll make it last.', 'Ouch. There goes my bus fare.', 'My wallet felt that one.', '{p}? It better sing to me.', 'So that\'s where payday went.', '{p}? I\'ll frame the receipt.', 'Is that a price or a phone number?'],
  drink: ['At these prices I\'m sipping slow.', 'One\'s plenty at {p}.', '{p}? Do I get to keep the glass?', 'For {p} I\'m not spilling a drop.', 'I remember when {p} bought two.'],
  food: ['{p}? I\'m eating the basket too.', 'For {p} I\'m not sharing.'],
  who: { earl: ['{p}? I remember when it was a buck.', '{p}? My first car cost less.'], dot: ['{p}? I\'m eighty, dear. Not rich.', 'I\'ll win that back at darts.'], bigal: ['{p}? That\'s a lot of miles.', 'There goes the gas money.'], marisol: ['{p}? That\'s a whole night of songs.', 'I\'ll need a bigger tip jar.'],
    sully: ['{p}? Now that\'s a big fish.', 'That one hooked my wallet.'], hank: ['{p}? I might have to un-retire.', 'I\'ve seen ransom notes ask for less.'], ruth: ['{p}. That\'s tomorrow\'s headline.', '{p}? Can I quote you on that?'], otis: ['{p}? I only had the one hit.', 'There goes my last royalty check.'] },
  kind: ['Only {p}? Nice.', '{p}? You\'re a saint.', 'My wallet loves this place.', 'Fair price. I like that.', 'At {p} I might stay a while.', 'Did you mean to charge {p}?', 'Best deal on the street.', '{N} bucks! Don\'t tell anyone.'],
};
const WORDS = 'Zero One Two Three Four Five Six Seven Eight Nine Ten Eleven Twelve Thirteen Fourteen Fifteen Sixteen Seventeen Eighteen Nineteen Twenty'.split(' ');
/* how `d` sat with them: 1 steep, -1 kind, 0 nothing to say. The menu's own sum, on what they really paid: a happy hour takes the sting out, and a dearer green beer is not your doing */
export function tookIt(S, cfg, p, d) {
  const D = cfg.drinks[d], T = cfg.prices.talk, m = D && S.rules > 2 && D.price && S.layout.board.marks[d] || 0; if (!m) return 0;
  const over = priceOf(S, cfg, d) - D.price, b = biteOf(cfg, p.kind, d, m > 0 ? Math.max(0, Math.min(m, over)) : Math.min(0, Math.max(m, over)));
  return b >= T.steep ? 1 : b < T.kind ? -1 : 0;
}
/* `lent`: the night, `idOf` (a name to a drink), `an`, `key` (this pub's), `clear` (can they be seen) and `say`. `listen` is asked every frame with whether the room is up */
export function createGripes(lent) {
  const { CONFIG } = lent, T = CONFIG.prices.talk, hz = CONFIG.tickHz, KEY = () => 'rtb-gripes' + lent.key();
  let cur = null, seen = 0, said = [], next = null;
  /* a night come to for the first time, or picked up again: what was said before then still counts */
  function take(S) {
    cur = S; seen = S.fxN; said = []; next = null;
    try { const k = JSON.parse(localStorage.getItem(KEY())); if (k && k.no === S.no && Array.isArray(k.said)) said = k.said.filter(o => o && o.tick <= S.tick); } catch (e) {}
  }
  function lineFor(S, p, d, mood) {
    const own = mood > 0 && p.who && GRIPES.who[p.who], D = CONFIG.drinks[d], food = D.kind === 'food', name = D.short || D.name, n = priceOf(S, CONFIG, d);
    const pool = own ? [own[S.no >> 1 & 1]] : (mood < 0 ? GRIPES.kind : GRIPES.any.concat(food ? GRIPES.food : GRIPES.drink)).filter(l => !said.some(o => o.l === l)), l = pool[(p.id * 5 + S.no * 3) % pool.length];
    return { l, n, t: l.replace('{p}', '$' + n).replace('{N}', WORDS[n] || n).replace('{a}', food ? name : lent.an(name)) };
  }
  function listen(up) {
    const S = lent.S; if (S !== cur) take(S);
    const last = said[said.length - 1], open = S.phase === 'service' || S.phase === 'last';
    for (const f of S.fx) if (f.n > seen) {
      seen = f.n; if (f.k !== 'serve' || !open || next || last && S.tick - last.tick < T.gapS * hz || said.some(o => o.id === f.id)) continue;
      const p = S.patrons.find(q => q.id === f.id), d = lent.idOf(f.text); if (!p || p.cast || !d || !CONFIG.drinks[d] || /sloppy|done/.test(stageOf(CONFIG, p.buzz))) continue;
      const mood = tookIt(S, CONFIG, p, d), n = said.filter(o => o.mood === mood).length;
      /* no dice: who speaks up comes from who they are and the night */
      if (!mood || n >= (mood > 0 ? T.perNight : S.no % T.kindEvery ? 0 : T.kindNight) || (p.id * 7 + S.no * 5 + p.drinks) % (mood > 0 ? T.oneIn : T.kindIn)) continue;
      next = { id: p.id, d, mood, tick: f.tick + T.waitS * hz };
    }
    /* a sip first. It waits for the room to be in view and for anybody else to finish, so no two bubbles lie on each other, and is let go once they are on to something else */
    if (!next || S.tick < next.tick) return;
    const p = S.patrons.find(q => q.id === next.id); if (!p || !/^(drink|rest|settle|carry|back|play)$/.test(p.state)) { next = null; return; }
    if (!up || !lent.clear(p) || S.fx.some(f => f.k === 'say' && S.tick - f.tick < T.waitS * hz)) return;
    const w = lineFor(S, p, next.d, next.mood); said.push({ id: p.id, d: next.d, mood: next.mood, n: w.n, l: w.l, tick: S.tick }); next = null;
    try { localStorage.setItem(KEY(), JSON.stringify({ no: S.no, said })); } catch (e) {}
    lent.say(p, w.t);
  }
  /* for the night card: what was grumbled about most, the dearest for its kind if two are level. '' when nobody did */
  function worst() {
    if (lent.S !== cur) take(lent.S);
    const by = {}; for (const o of said) if (o.mood > 0 && CONFIG.drinks[o.d]) { const q = by[o.d] = by[o.d] || { d: o.d, c: 0, n: 0 }; q.c++; q.n = Math.max(q.n, o.n); }
    const top = Object.values(by).sort((a, b) => b.c - a.c || b.n / CONFIG.drinks[b.d].price - a.n / CONFIG.drinks[a.d].price)[0];
    return top ? 'Guests grumbled about ' + CONFIG.drinks[top.d].name + ' at $' + top.n + '. Steep prices lose orders. See the Menu tab.' : '';
  }
  return { listen, worst, said: () => said };
}

export function createBook(lent) {
  const { $, CONFIG, REGS, snap, facePic, hearts5, nextGive, coasterName, drinkIcon, an, chapLive } = lent;
  function paint() {
    const have = lent.S.coasters, all = coastersFor(CONFIG, have, lent.S.flags), met = Object.keys(REGS.list).filter(id => lent.S.regs[id]).length;
    for (const b of $('bookTabs').children) { b.classList.toggle('on', b.dataset.bk === lent.page); b.setAttribute('aria-selected', b.dataset.bk === lent.page); }
    $('bookEb').textContent = (lent.S.layout.name || 'Your pub'); $('bookTitle').textContent = lent.page === 'regs' ? 'Your regulars' : 'Your coasters';
    $('bookList').classList.toggle('regs', lent.page === 'regs');
    if (lent.page === 'regs') {
      const stools = lent.ctx.map.stools.length;
      $('bookSub').textContent = met ? 'Serve them well to earn hearts. You never lose one.' : 'Be quick, pour it perfect and look after them. That earns hearts.';
      $('bookList').innerHTML = Object.keys(REGS.list).map(id => {
        const r = REGS.list[id], pts = lent.S.regs[id] || 0, h = heartsOf(CONFIG, pts), us = usualOf(lent.ctx, id), want = r.usual[0], full = h >= REGS.hearts.length, got = h >= REGS.keepAt;
        const left = toNextHeart(CONFIG, pts), prev = h ? REGS.hearts[h - 1] : 0, span = full ? 1 : REGS.hearts[h] - prev;
        return '<div class="reg' + (pts ? '' : ' nw') + '"><span class="cPic">' + facePic(id) + '</span><div class="rm"><div class="rt"><b>' + r.name + '</b>' + hearts5(h) + '</div><p>' + r.about + '</p>' +
          '<div class="rf"><span>' + (us ? drinkIcon(us) + CONFIG.drinks[us].name : 'Drinks whatever\'s on') + '</span><span>' + (r.stool < stools ? 'Stool ' + (r.stool + 1) : 'No stool ' + (r.stool + 1) + ' yet') + '</span></div>' +
          (us !== want ? '<small class="wish">Would love ' + an(CONFIG.drinks[want].name) + '.</small>' : '') +
          '<div class="rd" role="img" aria-label="Comes on ' + r.days.map(d => CONFIG.week.days[d]).join(', ') + '">' + CONFIG.week.days.map((d, i) => '<i class="' + (r.days.includes(i) ? 'on' : '') + '">' + d[0] + '</i>').join('') + '</div>' +
          (full ? '<small class="nxh">' + 'All hearts. Tips ' + Math.round(REGS.tipStep * 100 * (h - 1)) + '% more.</small>' : '<u class="rb"><s style="width:' + Math.round((pts - prev) / span * 100) + '%"></s></u><small class="nxh">Next heart: ' + nextGive(h) + '.</small>') + '</div>' +
          '<span class="kp' + (got ? ' on' : '') + '" role="img" aria-label="' + (got ? r.keep.name : 'No keepsake yet') + '">' + keepArt(r.keep.id) + '</span></div>';
      }).join('');
      snap.fill($('bookList'));
    } else {
      $('bookSub').textContent = have.length + ' of ' + all.length + '. They hang behind the bar.';
      const GR = [['beer', 'Beer'], ['shot', 'Shots'], ['mixed', 'Mixed drinks'], ['wine', 'Wine'], ['rocks', 'Top shelf'], ['cocktail', 'Cocktails'], ['regular', 'Regulars'], ['night', 'Big nights']];
      $('bookList').innerHTML = '<div id="coSay" aria-live="polite">Tap one to see how you get it.</div>' + GR.map(([k, n]) => { const L = all.filter(c => coasterKind(CONFIG, c) === k); return '<h4>' + n + '<small>' + L.filter(c => have.includes(c.id)).length + ' of ' + L.length + '</small></h4><div class="coGrid">' + L.map(c => '<button class="co' + (have.includes(c.id) ? ' on' : '') + '" data-co="' + c.id + '" aria-label="' + coasterName(c) + (have.includes(c.id) ? '' : ', not yet') + '">' + coasterArt(CONFIG, c) + '</button>').join('') + '</div>'; }).join('');
    }
  }
  /* how a coaster is won, and what still stands in its way */
  function how(c) {
    const got = lent.S.coasters.includes(c.id), nm = coasterName(c);
    if (c.kind === 'regular') return got ? nm + ' is a friend of the pub.' : 'Get ' + nm + ' to ' + REGS.friendAt + ' hearts.';
    const info = unlockInfo(CONFIG, lent.S.no, lent.S.built, lent.S.hires, lent.S.layout, lent.S.chapter, chapLive(), lent.S.flags), miss = (u) => { const m = needsOf(CONFIG, u, info).filter(n => !n.ok).map(n => n.label); return m.length ? ' Needs ' + m.map(t => t.charAt(0).toLowerCase() + t.slice(1)).join(', ') + '.' : ''; };
    if (c.kind === 'night') return got ? nm + '. You hosted it.' : 'Host ' + nm + '. It comes on a ' + CONFIG.week.days[CONFIG.events[c.of].day] + '.' + miss(CONFIG.events[c.of].unlock);
    if (got) return nm + '. Poured perfect.';
    const D = CONFIG.drinks[c.of], need = Object.keys(CONFIG.menu.lines).filter(l => CONFIG.menu.lines[l] === D.line).every(l => !lineOpen(CONFIG, lent.S.built, l)) ? CONFIG.menu.needs[Object.keys(CONFIG.menu.lines).find(l => CONFIG.menu.lines[l] === D.line)] : null;
    return nm + '. ' + (D.recipe ? 'Make' : 'Pour') + ' one perfect.' + (need ? ' Needs the ' + CONFIG.economy.upgrades[need].name.toLowerCase() + '.' : miss(D.unlock) || (onMenu(CONFIG, lent.S.built, lent.S.layout).includes(c.of) ? ' It\'s on tonight.' : ' Put it on the menu after close.'));
  }
  const gripes = createGripes(lent);
  return { paint, how, listen: gripes.listen, worst: gripes.worst };
}
