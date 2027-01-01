/* Run The Pub: THE RECIPE BOOK (the owner, 2026-12-29: "After you make a drink, it should go into your recipe book. And you should be able to pull from your recipe
 * book to put drinks onto the menu"). Every drink the pub finished, for good, a page each, then the classics there are to find, what every ingredient has learned, and at the back what is known to mix well. It is a view of the Originals
 * page (`labpage.js`), which asks for this file the first time it is looked at and lends it all it needs (`lent`).
 *
 * It keeps nothing of its own: the book is `lab.d`, and `lab.book` is the pairs that were tried. It sends the menu's own command and draws what that did. */
import { command, cashNow, menuOf, lineOpen, needsOf, unlockInfo, played } from './sim.js?v=142';

const CSS = String.raw`
/* a leather cover, its pages, and a row of tabs cut into the edge */
.og .rbk{position:relative;margin:0 -10px;padding:12px 12px 16px;border-radius:12px 16px 16px 12px;color:#33200f;background:linear-gradient(90deg,rgba(0,0,0,.42) 0,rgba(255,220,180,.13) 7px,rgba(0,0,0,.26) 13px,transparent 22px),radial-gradient(ellipse at 30% 0,rgba(255,214,170,.2),transparent 60%),#6e261b;box-shadow:0 0 0 1px #3a120b,0 8px 20px rgba(0,0,0,.5)}
.og .rbk::before,.og .rbk::after{content:"";position:absolute;right:0;width:30px;height:30px;background:linear-gradient(135deg,#f6d98c,#c08a32 55%,#7e5518);pointer-events:none}
.og .rbk::before{top:0;clip-path:polygon(0 0,100% 0,100% 100%);border-top-right-radius:15px}.og .rbk::after{bottom:0;clip-path:polygon(100% 0,100% 100%,0 100%);border-bottom-right-radius:15px}
.og .rbk button{color:inherit;border:0;box-shadow:none;background:none;min-height:44px;font-family:Figtree,system-ui,sans-serif}
.rbT{display:flex;align-items:center;gap:10px;padding:0 26px 10px 12px;color:#fbe6bd}.rbT b{flex:1;min-width:0;font:900 23px/1.1 Fraunces,Georgia,serif;text-shadow:0 1px 0 #2a0c06}
.og .rbk .rbT button{flex:none;padding:0 14px;border-radius:9px;background:rgba(0,0,0,.28);box-shadow:inset 0 0 0 1.5px rgba(243,212,138,.55);font-weight:800;font-size:15px;color:#fbe6bd}
.rbS{display:flex;gap:4px;padding-left:12px;position:relative}.og .rbk .rbS button{flex:0 1 auto;padding:4px 11px;border-radius:10px 10px 0 0;background:#d9c08e;font-weight:800;font-size:15px;text-align:center}.og .rbk .rbS button.on{background:#f8efd8}
.rbP{position:relative;margin-left:12px;padding:14px 13px 18px;min-height:230px;border-radius:0 5px 5px 0;background:linear-gradient(90deg,rgba(90,50,16,.3),transparent 13px),radial-gradient(ellipse at 80% 90%,rgba(170,120,50,.16),transparent 55%),#f8efd8;box-shadow:2px 0 0 #e6d6b0,3px 0 0 #b99c66,5px 0 0 #eadbb6,6px 0 0 #a98a54,0 2px 5px rgba(0,0,0,.4);display:flex;flex-direction:column;gap:12px}
.rbP.turn{animation:rbTurn .24s ease-out}@keyframes rbTurn{from{opacity:.25;transform:translateX(12px)}}
.rbP p{line-height:1.4}#deco .og .rbk h5{margin:4px 0 0;padding-bottom:4px;border-bottom:1.5px solid #c9584a;font:900 19px/1.15 Fraunces,Georgia,serif;letter-spacing:0;text-transform:none;color:#8c2414}
/* finding one: a tab a spirit, and three ways to order them */
.rbF{display:grid;grid-template-columns:repeat(4,1fr);gap:6px}.og .rbk .rbF button{padding:4px 2px;min-width:0;line-height:1.1;border-radius:8px;background:rgba(120,76,24,.13);font-weight:800;font-size:15px;text-align:center}.og .rbk .rbF button.on{background:#8c2414;color:#fff3da}.rbF u{text-decoration:none;display:block;opacity:.75;font-weight:700;font-size:14px}
.rbF.by{display:flex;gap:2px 16px;margin-top:-4px}.og .rbk .rbF.by button{padding:4px 2px;border-radius:0;background:none;color:#6a4a2a}.og .rbk .rbF.by button.on{background:none;color:#8c2414;box-shadow:inset 0 -3px 0 -1px #8c2414}
/* a card a drink */
.rbG{display:grid;grid-template-columns:repeat(auto-fill,minmax(134px,1fr));gap:12px 10px}
.og .rbk .rcd{position:relative;display:flex;flex-direction:column;align-items:center;gap:2px;min-height:158px;min-width:0;padding:12px 7px 10px;border-radius:4px;text-align:center;background:linear-gradient(180deg,transparent 0 79px,rgba(201,88,74,.55) 79px 80px,transparent 80px),#fffaf0;box-shadow:0 0 0 1px rgba(120,80,30,.28),0 2px 5px rgba(80,40,0,.3)}
.rbPic{flex:none;display:grid;place-items:center;border-radius:50%;background:radial-gradient(circle at 40% 30%,#6a4630,#2b190e);box-shadow:0 0 0 2px #c9a05a,0 2px 4px rgba(60,30,0,.4)}.rbPic svg{display:block}
.rcd .rbPic{width:58px;height:58px}.rcd .rbPic svg{width:42px;height:42px}.rcd b{margin-top:15px;font:900 16px/1.12 Fraunces,Georgia,serif;overflow-wrap:anywhere}
.og .rbk .rcd small{font-size:14px;font-weight:600;opacity:1;color:#6a4a2a;margin:0}.rcd em{margin-top:auto;font:800 14px/1.2 Figtree,system-ui,sans-serif;color:#8c2414}
.rcd .m{position:absolute;left:6px;top:6px;width:27px;height:27px}.rcd .m svg{width:27px;height:27px;display:block}
.rbOn{position:absolute;right:7px;top:-4px;width:24px;height:42px;background:linear-gradient(90deg,#b32a20,#d8402f 45%,#a8241a);clip-path:polygon(0 0,100% 0,100% 100%,50% 80%,0 100%);display:grid;place-items:center;padding-bottom:6px;color:#fff3da}.rbOn svg{width:16px;height:16px}
/* one drink's own page */
.rbN{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:-6px -4px 0}.og .rbk .rbN button{padding:4px 10px;font-weight:800;font-size:15px;color:#8c2414;border-radius:8px;min-width:44px}.rbN span{font-weight:700;font-size:15px;color:#6a4a2a}.rbN i{font-style:normal;display:flex;align-items:center}.rbN [aria-disabled]{opacity:.3}
.rbH{display:flex;align-items:center;gap:14px;position:relative}.rbH .rbPic{width:92px;height:92px}.rbH .rbPic svg{width:66px;height:66px}.rbH>span{flex:1;min-width:0}.rbH b{display:block;font:900 25px/1.08 Fraunces,Georgia,serif;overflow-wrap:anywhere}.rbH small{display:block;margin-top:3px;font-weight:700;font-size:15px;color:#6a4a2a}
.rbW{list-style:none;margin:0;padding:0;display:flex;flex-wrap:wrap;gap:6px 14px}.rbW li{display:flex;align-items:center;gap:6px;font-weight:800}.rbW svg{width:26px;height:26px;flex:none}
.og .rbk .rbA{display:flex;flex-direction:column;gap:9px;padding:12px;border-radius:6px;background:rgba(140,36,20,.08);box-shadow:inset 0 0 0 1.5px rgba(140,36,20,.3)}
.og .rbk .rbA button{background:#fffaf0;box-shadow:inset 0 0 0 1.5px rgba(120,76,24,.5);min-height:48px;border-radius:9px;padding:9px 13px;font-size:16px;font-weight:800;display:flex;align-items:center;gap:11px;text-align:left}.og .rbk .rbA button.go{display:block;text-align:center;border-radius:999px;background:linear-gradient(180deg,#ffd27a,#f0a030);color:#2a1408;font-weight:900;font-size:17px;min-height:52px;box-shadow:0 3px 0 #a5661a,0 5px 11px rgba(90,40,0,.35)}
.og .rbk .rbA button.mid{display:block;text-align:center}.rbA button>span{flex:1;min-width:0}.og .rbk .rbA small{font-size:14px;color:#6a4a2a;opacity:1}.rbA .rbPic{width:44px;height:44px}.rbA .rbPic svg{width:32px;height:32px}.rbA b{font:900 18px/1.15 Fraunces,Georgia,serif}
.rbR{list-style:none;margin:0;padding:0}.rbR li{display:flex;align-items:center;gap:10px;min-height:46px;border-bottom:1px solid rgba(80,120,170,.32);font-weight:700;font-size:16px}.rbR .rbPic{width:36px;height:36px}.rbR .rbPic svg{width:27px;height:27px}
.rbC{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;text-align:center}.rbC svg{width:44px;height:44px}.rbC b{display:block;font:900 27px/1 Fraunces,Georgia,serif;color:#8c2414}.rbC span{display:block;font-weight:700;font-size:14px;margin-top:3px}
.rbSt{align-self:center;padding:5px 16px;rotate:-2deg;border:3px double #8c2414;border-radius:6px;font:900 20px/1.1 Fraunces,Georgia,serif;color:#8c2414}
.rbK{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;text-align:center}.rbK div{padding:9px 4px;border-radius:5px;background:#fffaf0;box-shadow:0 0 0 1px rgba(120,80,30,.28)}.rbK b{display:block;font:900 24px/1 Fraunces,Georgia,serif}.rbK span{display:block;margin-top:4px;font-weight:700;font-size:14px;line-height:1.15;color:#6a4a2a}
#deco .og .rbk .want li.ok::before{color:#2c7a3c}
/* no content-visibility on the cards: measured with 150 drinks, it made every frame of a scroll twice as long */
/* the fifteen classics: a picture and a story, or a blank card with a clue */
.rbL{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:12px}.rbL>div{position:relative;display:grid;grid-template-columns:62px 1fr;gap:4px 12px;align-content:start;padding:12px;border-radius:5px;background:#fffaf0;box-shadow:0 0 0 1px rgba(120,80,30,.28),0 2px 5px rgba(80,40,0,.3)}.rbL .rbPic{width:60px;height:60px;grid-row:1/3}.rbL .rbPic svg{width:44px;height:44px}
.rbL b{font:900 20px/1.15 Fraunces,Georgia,serif}.rbL p{font-size:15px}.rbL small{grid-column:1/-1;font-weight:700;font-size:15px;color:#6a4a2a}.rbL .blank{background:transparent;box-shadow:inset 0 0 0 1.5px rgba(120,80,30,.4);border-radius:5px}.rbL .blank .rbPic{background:none;box-shadow:inset 0 0 0 2px rgba(120,80,30,.35);color:#a98a5c;font:900 30px Fraunces,Georgia,serif}.rbL .can{box-shadow:inset 0 0 0 2px #e0962a;background:#fff3d4}
.rbL .blank p{align-self:center;grid-row:1/3;grid-column:2;font:italic 400 17px/1.35 Georgia,serif}.og .rbk .rbL .can em{grid-column:1/-1;font:800 15px Figtree,system-ui,sans-serif;color:#8a4a08}
.og .rbk .rbL button,.og .rbk .rbO button{grid-column:1/-1;min-height:46px;margin-top:4px;padding:6px 12px;border-radius:9px;background:rgba(140,36,20,.08);box-shadow:inset 0 0 0 1.5px rgba(140,36,20,.4);font-weight:800;font-size:15px;text-align:center;color:#8c2414}.og .rbk .rbL button small{font-size:14px}
/* what each has learned */
.rbV{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:0 20px}.rbV .lv{display:grid;grid-template-columns:36px 1fr auto;gap:3px 10px;align-items:center;min-height:54px;border-bottom:1px solid rgba(80,120,170,.32);font-weight:800;font-size:16px}.rbV svg{width:36px;height:36px;padding:5px;border-radius:50%;background:#46281a;color:#ffe9c0;grid-row:1/3}.rbV em{font-style:normal;font-weight:700;font-size:14px;color:#6a4a2a}.rbV u{grid-column:2/4;height:8px;border-radius:4px;background:rgba(120,76,24,.18);overflow:hidden}.rbV s{display:block;height:100%;border-radius:4px;background:#d98a1e}.rbV small{grid-column:2/4;font-size:14px;color:#6a4a2a}
.og .rbk .rbO{display:grid;gap:8px}
/* what mixes well */
.rbM{overflow-x:auto;margin:0 -4px}.rbM table{border-collapse:collapse;font-size:15px;width:100%}.rbM th{font-weight:800;text-align:left;padding:3px 6px 3px 2px;white-space:nowrap}.rbM thead th{writing-mode:vertical-rl;rotate:180deg;padding:4px 2px;text-align:left}.rbM td{text-align:center;width:30px;height:28px;border:1px solid rgba(80,50,20,.22);font-weight:900}.rbM td.u{color:#23803f}.rbM td.d{color:#c0341e}.rbM td.q{opacity:.35}
@media (orientation:landscape) and (max-height:520px){.og .rbk{padding-top:7px}.rbT{padding-bottom:6px}.rbT b{font-size:20px}.rbk.one .rbS{display:none}
  .rbk:not(.one)::before{display:none}.rbk:not(.one) .rbT{position:absolute;right:6px;top:5px;z-index:1;padding:0}.rbk:not(.one) .rbT b{display:none}.og .rbk:not(.one) .rbT button{width:44px;padding:0;font-size:0;text-align:center}.rbk:not(.one) .rbT button::after{content:"✕";font-size:19px}.og .rbk:not(.one) .rbS button{padding:4px 7px}.rbP{padding-top:11px;gap:10px}.rbH .rbPic{width:66px;height:66px}.rbH .rbPic svg{width:48px;height:48px}.rbH b{font-size:21px}}
@media (min-width:1100px) and (min-height:700px){.rbG{grid-template-columns:repeat(auto-fill,minmax(150px,1fr))}.rcd b{font-size:17px}.og .rbk .rcd small,.rcd em,.og .rbk .rbA small,.rbC span,.rbK span,.rbF u,.rbV em,.rbV small,.og .rbk .rbL button small{font-size:15px}.rbP{padding:20px 22px 24px}.rbT b{font-size:28px}.rbH b{font-size:31px}.rbM table{font-size:16px}.og .rbk button{cursor:pointer}.og .rbk .rcd:hover{translate:0 -2px}}
/* on a phone held upright the sheet is taller while the book is open: up to the plaques, so four cards show at once */
@media (orientation:portrait) and (max-width:699px){#deco.mn{transition:transform .3s cubic-bezier(.2,.9,.3,1.05),height .3s cubic-bezier(.3,.8,.3,1),visibility .3s}#deco.mn.tall{height:calc(100% - var(--sb) - var(--dock,0px) - var(--st) - 66px)}
  .og .rbk{padding-top:7px}.rbT{padding-bottom:1px}.rbP{padding-top:8px;gap:6px}.rbF{gap:4px 6px}.rbG{gap:10px}.og .rbk .rcd{min-height:140px;padding:10px 7px 8px;background-position:0 -2px,0 0}.rcd b{margin-top:11px}}
@media (prefers-reduced-motion:reduce){#deco.mn.tall,#deco.mn{transition:none}.rbP.turn{animation:none}.og .rbk .rcd:hover{translate:none}}
`;

export function createRecipes(lent) {
  const { CONFIG, R, money, nm, low, esc, STAT, WAY, WAY_ART, GLASS, TRIM, CRITICS, RUNGS, LINE, L } = lent, S = () => lent.S;
  const css = document.createElement('style'); css.textContent = CSS; document.head.appendChild(css);
  const GL = { rocks: 'a rocks glass', tall: 'a tall glass', mug: 'a copper mug', martini: 'a martini glass', coupe: 'a coupe', wine: 'a wine glass' };
  const TR = { lime: 'a lime wheel', lemon: 'a lemon twist', orange: 'an orange peel', cherry: 'a cherry', mint: 'a mint sprig', salt: 'a salt rim', cinnamon: 'a cinnamon stick', coffee: 'coffee beans' };
  const BY = { new: ['Newest', (d) => +d.id.slice(1)], best: ['Best score', (d) => R.totalOf(d)], sold: ['Most sold', (d) => d.sold | 0] };
  let page = 'drinks', cur = null, spirit = null, by = 'new', picking = false, turn = false, y = 0;

  /* ---------------------------------------------------------------- what is in it */
  const known = () => L().d.filter(d => CONFIG.drinks[d.id]);   // one from a newer page is kept, and not shown
  const list = () => { const f = BY[by][1]; return known().filter(d => !spirit || d.b === spirit).sort((a, b) => f(b) - f(a) || b.id.slice(1) - a.id.slice(1)); };
  const lineOfIt = (d) => lent.houses().find(l => S().layout.house[l] === d.id) || null;
  const pic = (d) => '<i class="rbPic">' + lent.drinkArt(CONFIG, d.id) + '</i>', what = (d) => WAY[d.t] + ' ' + low(d.b);
  const TICK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12.500l5.500 6L20 6"/></svg>';

  /* ---------------------------------------------------------------- the menu. A line is never empty, so when one of yours comes off a classic goes back on */
  const kindOf = (d) => CONFIG.drinks[d.id].line, linesOf = (d) => lent.lines.filter(l => CONFIG.menu.lines[l] === kindOf(d) && lineOpen(CONFIG, S().built, l));
  function under(line) {
    const s = S(), M = menuOf(CONFIG, s.layout), start = CONFIG.menu.start, same = lent.lines.filter(l => CONFIG.menu.lines[l] === CONFIG.menu.lines[line]), out = same.filter(l => l !== line && lineOpen(CONFIG, s.built, l)).map(l => M[l]);
    const info = unlockInfo(CONFIG, played(s), s.built, s.hires, s.layout, s.chapter, s.chap, s.flags), free = (d) => { const D = CONFIG.drinks[d]; return !!D && !D.own && (!D.intro || (s.layout.stocked || []).includes(d)) && needsOf(CONFIG, D.unlock, info).every(n => n.ok); };
    return [(s.layout.menu || {})[line], start[line], ...same.map(l => start[l])].find(d => d && !out.includes(d) && free(d));
  }
  /* full: which of yours can come off for it, and the line it would then go on */
  function swaps(d) {
    const mine = lent.houses(), H = S().layout.house, my = linesOf(d), clear = my.filter(l => !mine.includes(l)).pop();
    return mine.map(l => ({ l, o: L().d.find(q => q.id === H[l]), to: my.includes(l) ? l : clear })).filter(q => q.to);
  }
  const name = (d) => CONFIG.drinks[d].name;
  function deal(d) {
    const line = lineOfIt(d);
    if (line) { const u = under(line); return '<b>On the menu now</b><p>' + LINE[line] + ' · ' + money(CONFIG.drinks[d.id].price + (S().layout.board.marks[d.id] || 0)) + '</p>' + (u ? '<button class="mid" data-off="' + line + '">Take it off the menu<small>' + name(u) + ' goes back on ' + LINE[line] + '. This one stays in your book.</small></button>' : ''); }
    if (!picking) return '<button class="go" data-put>Put it on the menu</button>';
    const M = menuOf(CONFIG, S().layout), back = '<button class="mid" data-nope>Never mind</button>';
    if (lent.houses().length < lent.cap()) return '<b>Pick its spot</b>' + linesOf(d).map(l => '<button data-to="' + l + '"><span>' + LINE[l] + '<small>Replaces ' + esc(name(M[l])) + '.' + (CONFIG.drinks[M[l]].own ? ' It stays in your book.' : '') + '</small></span></button>').join('') + back;
    const w = swaps(d);
    return '<b>Which one comes off?</b><p>' + lent.capSays() + (w.length ? ' What comes off stays in your book.' : ' Take one off first.') + '</p>' + w.map(q => '<button data-swap="' + q.l + ':' + q.to + '">' + pic(q.o) + '<span>' + esc(q.o.nm) + '<small>' + LINE[q.l] + (R.totalOf(q.o) ? ' · ' + R.totalOf(q.o) + ' of 40' : '') + (q.to === q.l ? '' : '<br>The new one goes on ' + LINE[q.to] + ' for ' + name(M[q.to]) + '.') + '</small></span></button>').join('') + back;
  }

  /* ---------------------------------------------------------------- the pages */
  function cards() {
    const all = known(); if (!all.length) return '<p><b>No drinks yet.</b></p><p>Make one and give it a name. It goes in here for good, and you can put it on the menu any time.</p>' + (lent.room() ? '<div class="rbA"><button class="go" data-make>Create a drink</button></div>' : '');
    if (spirit && !all.some(d => d.b === spirit)) spirit = null;
    const n = {}; for (const d of all) n[d.b] = (n[d.b] || 0) + 1; const sp = Object.keys(R.SPIRITS).filter(b => n[b]), many = all.length > 6;
    return (many && sp.length > 1 ? '<div class="rbF" role="group" aria-label="Spirit"><button data-sp="" class="' + (spirit ? '' : 'on') + '" aria-pressed="' + !spirit + '">All <u>' + all.length + '</u></button>' + sp.map(b => '<button data-sp="' + b + '" class="' + (spirit === b ? 'on' : '') + '" aria-pressed="' + (spirit === b) + '">' + nm(b) + ' <u>' + n[b] + '</u></button>').join('') + '</div>' : '')
      + (many ? '<div class="rbF by" role="group" aria-label="Order">' + Object.keys(BY).map(k => '<button data-by="' + k + '" class="' + (by === k ? 'on' : '') + '" aria-pressed="' + (by === k) + '">' + BY[k][0] + '</button>').join('') + '</div>' : '')
      + '<div class="rbG">' + list().map(d => { const k = R.rungOf(d), T = R.totalOf(d), on = !!lineOfIt(d); return '<button class="rcd" data-rb="' + d.id + '" aria-label="' + esc(d.nm) + ', ' + what(d) + (T ? ', ' + T + ' of 40' : '') + (k ? ', ' + RUNGS[k].name : '') + (on ? ', on the menu' : '') + '">' + (k ? '<i class="m">' + RUNGS[k].art + '</i>' : '') + (on ? '<i class="rbOn">' + TICK + '</i>' : '') + pic(d) + '<b>' + esc(d.nm) + '</b><small>' + what(d) + '</small><em>' + (T ? T + ' of 40' : 'No score yet') + '</em></button>'; }).join('') + '</div>'
      + (all.some(lineOfIt) ? '<p>A red ribbon means it\'s on the menu.</p>' : '');
  }
  /* WHAT THE CREW'S ADVICE DID TO THE PARTS, worked out from the drink as it was kept: `z` is a push or a smooth, `cut` is what keeping it simple left out. One that does not say is not guessed at */
  function advice(d) {
    const out = [], base = R.recipeOf({ b: d.b, i: d.i.slice(1).map(p => p[0]), d: [] }), more = d.i.find(([id, n], i) => i && n > base.find(p => p[0] === id)[1]);
    if (d.z === 1 && d.i[0][1] > base[0][1]) out.push('Your crew pushed the ' + low(d.b) + ' up.'); if (d.z === -1 && more) out.push('Your crew smoothed it out with more ' + low(more[0]) + '.');
    if (R.PARTNERS[d.cut]) out.push('Your crew kept it simple and left out the ' + low(d.cut) + '.'); return out.length ? '<p class="rbAd">' + out.join(' ') + '</p>' : '';
  }
  /* A NO. 2, and the way between the two */
  function follow(d) {
    const one = d.o && L().d.find(o => o.id === d.o), two = L().d.find(o => o.o === d.id), inW = lent.both.some(q => L()[q] && L()[q].o === d.id), go = (o, t) => '<button data-rb="' + o.id + '">' + t + ': ' + esc(o.nm) + '</button>';
    if (one) return '<div class="rbO">' + go(one, 'See the first one') + '</div>'; if (two) return '<div class="rbO">' + go(two, 'See its No. 2') + '</div>'; if (inW) return '<p>Its No. 2 is being made.</p>';
    if (!(S().rules > 8) || !R.canFollow(CONFIG, L(), d)) return ''; const cost = R.costFor(S(), CONFIG), short = cost - cashNow(S()), no = !lent.room() ? 'Your crew has its hands full.' : short > 0 ? 'You\'re ' + money(short) + ' short.' : '';
    return '<div class="rbO"><button data-follow="' + d.id + '"' + (no ? ' aria-disabled="true"' : '') + '>Make a No. 2 · ' + money(cost) + '<small>' + (no || 'Same spirit. Same flavor. Change what goes with it.') + '</small></button></div>';
  }
  const HOW = { build: 'Built in the glass.', shake: 'Shaken with ice.', stir: 'Stirred over ice.', muddle: 'Muddled.', flame: 'Finished with a flame.' };
  const parts = (n) => (n === 0.5 ? 'Half a part' : n + (n === 1 ? ' part ' : ' parts ')).trim();
  function one(d) {
    const all = list(), i = all.indexOf(d), T = R.totalOf(d), k = R.rungOf(d), on = !!lineOfIt(d), go = (o, t, a) => '<button aria-label="' + a + '"' + (o ? ' data-rb="' + o.id + '"' : ' aria-disabled="true"') + '>' + t + '</button>';
    return '<div class="rbN"><button data-all>All drinks</button>' + (all.length > 1 && i >= 0 ? '<i>' + go(all[i - 1], '&#9664;', 'The page before') + '<span>' + (i + 1) + ' of ' + all.length + '</span>' + go(all[i + 1], '&#9654;', 'The next page') + '</i>' : '') + '</div>'
      + '<div class="rbH" data-entry="' + d.id + '">' + pic(d) + '<span><b>' + esc(d.nm) + '</b><small>' + what(d) + '</small></span></div>'
      + (k ? '<ul class="rbW" aria-label="Awards">' + RUNGS.slice(1, k + 1).map(g => '<li>' + g.art + g.name + '</li>').join('') + '</ul>' : '')
      + '<div class="rbA">' + deal(d) + '</div>' + follow(d)
      + '<h5>The recipe</h5><ul class="rbR">' + d.i.map(([id, n]) => '<li><i class="rbPic">' + lent.ingArt(CONFIG, id) + '</i><span>' + parts(n) + ' ' + low(id) + '</span></li>').join('') + '</ul><p>Goes in ' + GL[d.l === 'rail' ? 'tall' : d.g] + (TR[d.r] ? ' with ' + TR[d.r] : '') + '.' + (HOW[d.h] ? ' ' + HOW[d.h] : '') + '</p>' + advice(d)
      + '<h5>The critics</h5>' + (T ? '<div class="rbC">' + d.c.map((n, j) => { const C = CRITICS[R.CRITICS[j][0]]; return '<div><svg viewBox="0 0 48 48" aria-hidden="true">' + C.art + '</svg><b>' + n + '</b><span>' + C.name.split(' ')[0] + '</span></div>'; }).join('') + '</div><span class="rbSt">' + T + ' of 40</span>' + (d.at ? '<p>They tried it on night ' + d.at + '.</p>' : '<p>You made this one at your other pub. It came along, scores and all.</p>') : '<p>' + (on ? 'They try it ' + lent.next() + '.' : 'They try it the first night it\'s on the menu.') + '</p>')
      + '<h5>So far</h5><div class="rbK">' + [[d.sold | 0, 'sold'], [d.pf | 0, 'perfect pours by you'], [d.on | 0, (d.on | 0) === 1 ? 'night on the menu' : 'nights on the menu']].map(([n, t]) => '<div><b>' + n + '</b><span>' + t + '</span></div>').join('') + '</div>'
      + '<h5>Awards</h5>' + lent.stands(d);
  }
  /* WHAT MIXES WELL, from the pairs that were tried. A tick is a lift, a cross is a clash, a pencil dash is neither. A dot is a line you have not tried */
  function mixes() {
    const l = L(), W = Object.keys(R.WAYS), sp = Object.keys(R.SPIRITS), pt = Object.keys(R.PARTNERS); let n = 0, all = 0;
    const cell = (a, b) => { all++; if (!R.knows(l, a, b)) return '<td class="q">·</td>'; n++; const v = R.lineSays(a, b); return '<td class="' + (v > 0 ? 'u' : v < 0 ? 'd' : '') + '" aria-label="' + (v > 0 ? 'goes well' : v < 0 ? 'clashes' : 'neither') + '">' + (v > 1 ? '✓✓' : v > 0 ? '✓' : v < 0 ? '✕' : '-') + '</td>'; };
    const table = (head, rows, cols, nmC) => '<h5>' + head + '</h5><div class="rbM"><table><thead><tr><td style="border:0"></td>' + cols.map(c => '<th scope="col">' + nmC(c) + '</th>').join('') + '</tr></thead><tbody>' + rows.map(r => '<tr><th scope="row">' + nm(r) + '</th>' + cols.map(c => cols === sp ? cell(c, r) : cell(r, c)).join('') + '</tr>').join('') + '</tbody></table></div>';
    const t = table('Spirits and flavors', sp, W, (w) => WAY[w]) + table('Mix-ins and flavors', pt, W, (w) => WAY[w]) + table('Mix-ins and spirits', pt, sp, nm);
    return '<p><b>What mixes well.</b> ' + (n ? n + ' of ' + all + ' found. ' : 'Nothing here yet. ') + 'Every drink you finish fills in more.</p><p>✓ good together. ✓✓ great together. ✕ they clash. A dash means neither.</p>' + t;
  }
  /* THE CLASSICS there are to find. Found: what it is, a true thing about it, what it opened, and a place on the menu for nothing. Not found: a clue, and whether you own what it takes */
  let put = null; const names = (l) => l.map(x => { const [kind, id] = x.split(':'); return lent.nameOf({ kind, id }).toLowerCase(); }), list_ = (w) => (w.length < 2 ? w.join('') : w.slice(0, -1).join(', ') + ' and ' + w[w.length - 1]);
  const spots = (c) => lent.lines.filter(l => CONFIG.menu.lines[l] === CONFIG.drinks[c].line && lineOpen(CONFIG, S().built, l));
  function serve(c) {
    const l = spots(c), M = menuOf(CONFIG, S().layout), on = l.find(q => M[q] === c); if (on) return '<small>On the menu now. ' + LINE[on] + '.</small>'; if (!l.length) return '<small>You need the ' + CONFIG.economy.upgrades[CONFIG.menu.needs[Object.keys(CONFIG.menu.lines).find(q => CONFIG.menu.lines[q] === CONFIG.drinks[c].line)] || 'mixers'].name.toLowerCase() + ' to sell it.</small>';
    return put !== c ? '<button data-cput="' + c + '">Put it on the menu. It\'s free!</button>' : l.map(q => '<button data-cto="' + q + '">' + LINE[q] + '<small>Replaces ' + esc(name(M[q])) + '.' + (CONFIG.drinks[M[q]].own ? ' It stays in your book.' : '') + '</small></button>').join('') + '<button data-cput="">Never mind</button>';
  }
  function classics() {
    const all = R.classicsOf(CONFIG), cl = (L().cl || []).filter(c => all.includes(c)), can = R.mixable(CONFIG, S()), U = CONFIG.originals.unlock.classics, rest = all.filter(c => !cl.includes(c)).sort((a, b) => can.includes(b) - can.includes(a));
    return '<p><b>' + cl.length + ' of ' + all.length + ' found.</b> ' + (cl.length === all.length ? 'That\'s every one. Take a bow.' : 'Find them with a test mix. Each one opens something new.') + '</p><div class="rbL">'
      + rest.map(c => { const ok = can.includes(c); return '<div class="blank' + (ok ? ' can' : '') + '" data-clue><i class="rbPic">?</i><p>' + lent.lore(c).clue + '</p>' + (ok ? '<em>You have everything it takes.' + (lent.canMix() ? '' : ' Your next test mix is ' + lent.morning() + '.') + '</em>' + (lent.canMix() ? '<button data-mix>Go and find it</button>' : '') : '') + '</div>'; }).join('')
      + cl.map(c => '<div data-cl="' + c + '"><i class="rbPic">' + lent.drinkArt(CONFIG, c) + '</i><b>' + name(c) + '</b><p>' + lent.lore(c).lore + '</p><small>It opened: ' + list_(names(U[c])) + '.</small>' + serve(c) + '</div>').join('') + '</div>';
  }
  /* WHAT EACH ONE HAS LEARNED, and what is coming */
  function levels() {
    const o = R.openOf(CONFIG, S()), pt = R.pointsOf(CONFIG, L()), G = CONFIG.originals.levels.give, soon = R.nextOf(CONFIG, S(), 5), K = lent.MK, best = (l) => l.slice().sort((a, b) => (pt[b] || 0) - (pt[a] || 0));
    return '<p>Finish a drink and everything in it gets a point. Score ' + G[1][0] + ' and it\'s ' + G[1][1] + '. Score ' + G[2][0] + ' and it\'s ' + G[2][1] + '. A higher level makes every drink with it a little better.</p>'
      + (soon.length ? '<h5>Coming up</h5><div class="rbV">' + soon.map(x => '<div class="lv">' + K.artOf(x) + '<span>' + lent.nameOf(x) + '</span><em></em><small>' + K.howTo(x) + '.</small></div>').join('') + '</div>' : '')
      + [['spirits', 'Spirits'], ['mixins', 'Mix-ins'], ['flavors', 'Flavors']].map(([kind, t]) => '<h5>' + t + '</h5><div class="rbV">' + best(o[kind]).map(id => K.levelRow({ kind, id }, pt)).join('') + '</div>').join('');
  }
  const PAGES = () => [['drinks', 'Recipes'], ...(S().rules > 8 && lent.MK ? [['classics', 'Classics'], ['levels', 'Levels']] : []), ['mixes', 'Mixes']];
  function html() {
    const d = page === 'drinks' && cur ? known().find(o => o.id === cur) : null; if (!d) cur = null; const t = turn; turn = false;
    return '<div class="rbk' + (d ? ' one' : '') + '"><div class="rbT"><b>Recipe book</b><button data-view="home">Close</button></div><div class="rbS" role="group" aria-label="Pages">' + PAGES().map(([k, n]) => '<button data-rbp="' + k + '" class="' + (page === k ? 'on' : '') + '" aria-pressed="' + (page === k) + '">' + n + '</button>').join('') + '</div><div class="rbP' + (t ? ' turn' : '') + '">' + (page === 'mixes' ? mixes() : page === 'classics' && lent.MK ? classics() : page === 'levels' && lent.MK ? levels() : d ? one(d) : cards()) + '</div></div>';
  }

  /* ---------------------------------------------------------------- taps. True when it was the book's own */
  const box = () => lent.el.parentElement, scroll = (to) => { const b = box(); if (b) b.scrollTop = to; };
  let due = 0; const after = () => { picking = false; lent.sound.tick(); clearTimeout(due); due = setTimeout(() => lent.render(), 160); };
  function tap(q) {
    const d = cur && known().find(o => o.id === cur);
    if (q.rbp) { if (page !== q.rbp || cur) { page = q.rbp; cur = null; put = null; turn = true; lent.render(); scroll(0); } return true; }
    if (q.rb) { if (!cur && box()) y = box().scrollTop; cur = q.rb; picking = false; turn = true; lent.sound.tick(); lent.render(); scroll(0); return true; }
    if ('all' in q) { cur = null; picking = false; turn = true; lent.render(); scroll(y); return true; }
    if ('sp' in q) { spirit = q.sp || null; lent.render(); return true; }
    if (q.by) { by = q.by; lent.render(); return true; }
    if ('cput' in q) { put = q.cput || null; lent.sound.tick(); lent.render(); return true; }
    if (q.cto) { command(lent.S, 'menu', q.cto, put); put = null; after(); return true; }
    if (!d) return false;
    if ('put' in q || 'nope' in q) { picking = 'put' in q; lent.render(); return true; }
    if (q.to) { command(lent.S, 'menu', q.to, d.id); after(); return true; }
    if (q.off) { command(lent.S, 'menu', q.off, under(q.off)); after(); return true; }
    if (q.swap) { const [from, to] = q.swap.split(':'); if (from !== to) command(lent.S, 'menu', from, under(from)); command(lent.S, 'menu', to, d.id); after(); return true; }
    return false;
  }
  return { html, tap, open(id) { page = 'drinks'; cur = id || null; picking = false; turn = true; y = 0; } };
}
