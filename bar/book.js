/* Run The Pub: THE BOOK, every regular and every coaster. `main.js` opens and shuts it, and only ever by a button. It is its own file
 * because nobody opens it in the first seconds. `lent` is what main.js lends: the night and its map (never kept, they change), which page is
 * open, and the pictures and words it shares with the night card. */
import { coastersFor, heartsOf, toNextHeart, usualOf, unlockInfo, needsOf, lineOpen, onMenu } from './sim.js?v=103';
import { late } from './late.js?v=1';
/* a late file too, so it is asked for as this one was (late.js) */
const { coasterArt, coasterKind, keepArt } = await late('./icons.js?v=30');

export function createBook(lent) {
  const { $, CONFIG, REGS, snap, facePic, hearts5, nextGive, coasterName, drinkIcon, an, chapLive } = lent;
  function paint() {
    const have = lent.S.coasters, all = coastersFor(CONFIG, have, lent.S.flags), met = Object.keys(REGS.list).filter(id => lent.S.regs[id]).length;
    for (const b of $('bookTabs').children) { b.classList.toggle('on', b.dataset.bk === lent.page); b.setAttribute('aria-selected', b.dataset.bk === lent.page); }
    $('bookEb').textContent = (lent.S.layout.name || 'Your pub'); $('bookTitle').textContent = lent.page === 'regs' ? 'Your regulars' : 'Your coasters';
    $('bookList').classList.toggle('regs', lent.page === 'regs');
    if (lent.page === 'regs') {
      const stools = lent.ctx.map.stools.length;
      $('bookSub').textContent = met ? 'Serve them well and hearts grow. They never go down.' : 'Serve them in time, pour it perfect, see them right. Hearts grow.';
      $('bookList').innerHTML = Object.keys(REGS.list).map(id => {
        const r = REGS.list[id], pts = lent.S.regs[id] || 0, h = heartsOf(CONFIG, pts), us = usualOf(lent.ctx, id), want = r.usual[0], full = h >= REGS.hearts.length, got = h >= REGS.keepAt;
        const left = toNextHeart(CONFIG, pts), prev = h ? REGS.hearts[h - 1] : 0, span = full ? 1 : REGS.hearts[h] - prev;
        return '<div class="reg' + (pts ? '' : ' nw') + '"><span class="cPic">' + facePic(id) + '</span><div class="rm"><div class="rt"><b>' + r.name + '</b>' + hearts5(h) + '</div><p>' + r.about + '</p>' +
          '<div class="rf"><span>' + (us ? drinkIcon(us) + CONFIG.drinks[us].name : 'Has what is on') + '</span><span>' + (r.stool < stools ? 'Stool ' + (r.stool + 1) : 'No stool ' + (r.stool + 1) + ' yet') + '</span></div>' +
          (us !== want ? '<small class="wish">Would love ' + an(CONFIG.drinks[want].name) + '.</small>' : '') +
          '<div class="rd" role="img" aria-label="Comes on ' + r.days.map(d => CONFIG.week.days[d]).join(', ') + '">' + CONFIG.week.days.map((d, i) => '<i class="' + (r.days.includes(i) ? 'on' : '') + '">' + d[0] + '</i>').join('') + '</div>' +
          (full ? '<small class="nxh">' + 'All hearts. Tips ' + Math.round(REGS.tipStep * 100 * (h - 1)) + '% more.</small>' : '<u class="rb"><s style="width:' + Math.round((pts - prev) / span * 100) + '%"></s></u><small class="nxh">Next heart: ' + nextGive(h) + '.</small>') + '</div>' +
          '<span class="kp' + (got ? ' on' : '') + '" role="img" aria-label="' + (got ? r.keep.name : 'A keepsake, not yet') + '">' + keepArt(r.keep.id) + '</span></div>';
      }).join('');
      snap.fill($('bookList'));
    } else {
      $('bookSub').textContent = have.length + ' of ' + all.length + '. They hang on the board behind the bar.';
      const GR = [['beer', 'Beer'], ['shot', 'Shots'], ['mixed', 'Mixed drinks'], ['wine', 'Wine'], ['rocks', 'Top shelf'], ['cocktail', 'Cocktails'], ['regular', 'Regulars'], ['night', 'Big nights']];
      $('bookList').innerHTML = '<div id="coSay" aria-live="polite">Tap one to see how you get it.</div>' + GR.map(([k, n]) => { const L = all.filter(c => coasterKind(CONFIG, c) === k); return '<h4>' + n + '<small>' + L.filter(c => have.includes(c.id)).length + ' of ' + L.length + '</small></h4><div class="coGrid">' + L.map(c => '<button class="co' + (have.includes(c.id) ? ' on' : '') + '" data-co="' + c.id + '" aria-label="' + coasterName(c) + (have.includes(c.id) ? '' : ', not yet') + '">' + coasterArt(CONFIG, c) + '</button>').join('') + '</div>'; }).join('');
    }
  }
  /* how a coaster is won, and what still stands in its way */
  function how(c) {
    const got = lent.S.coasters.includes(c.id), nm = coasterName(c);
    if (c.kind === 'regular') return got ? nm + ' is a friend of the pub.' : 'Get ' + nm + ' to ' + REGS.friendAt + ' hearts.';
    const info = unlockInfo(CONFIG, lent.S.no, lent.S.built, lent.S.hires, lent.S.layout, lent.S.chapter, chapLive(), lent.S.flags), miss = (u) => { const m = needsOf(CONFIG, u, info).filter(n => !n.ok).map(n => n.label); return m.length ? ' Needs ' + m.map(t => t.charAt(0).toLowerCase() + t.slice(1)).join(', ') + '.' : ''; };
    if (c.kind === 'night') return got ? nm + '. You ran it.' : 'Run ' + nm + '. It comes on a ' + CONFIG.week.days[CONFIG.events[c.of].day] + '.' + miss(CONFIG.events[c.of].unlock);
    if (got) return nm + '. Poured perfect.';
    const D = CONFIG.drinks[c.of], need = Object.keys(CONFIG.menu.lines).filter(l => CONFIG.menu.lines[l] === D.line).every(l => !lineOpen(CONFIG, lent.S.built, l)) ? CONFIG.menu.needs[Object.keys(CONFIG.menu.lines).find(l => CONFIG.menu.lines[l] === D.line)] : null;
    return nm + '. ' + (D.recipe ? 'Make' : 'Pour') + ' one perfect.' + (need ? ' Needs the ' + CONFIG.economy.upgrades[need].name.toLowerCase() + '.' : miss(D.unlock) || (onMenu(CONFIG, lent.S.built, lent.S.layout).includes(c.of) ? ' It is on tonight.' : ' Put it on the menu after close.'));
  }
  return { paint, how };
}
