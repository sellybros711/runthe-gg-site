/* Run The Pub: THE WARDROBE SHOP, everything you can wear behind the bar. One rack at a time: a tab each for hair, hats, beards, glasses, tops, coats and the
 * rest, and a picture of you in every piece. Asked for a little after the home is up (`main.js`), because nobody dresses in the first seconds.
 *
 * It shows in two places, the Look panel on the home and the Look page of the shop, and a `box` is one of them. The command is the sim's own `wear`: it
 * takes the price the first time and puts the piece on, and it is free for good after that.
 *
 * NOTHING HERE FILLS IN LATE. A rack is put up only once all of its pictures are made and read (`show`). Until then the one before it stays. When you
 * put something on only the words change, so no picture is drawn twice. `lent` is what main.js lends: the night, the numbers and the picture studio. */
import { ownsWear, cashNow } from './sim.js?v=110';

const CSS = `
.wBox{display:flex;flex-direction:column;gap:12px;flex:none;min-width:0}
.wBox .hTile i.pc,.wBox .wTile i.pc{height:auto;aspect-ratio:1/.92;overflow:hidden;background:radial-gradient(circle at 50% 30%,#7a5236,#3a2318 78%)}
.wBox i.pc img{width:100%;height:100%;object-fit:cover;display:block}
.wBox .hTile{display:flex;flex-direction:column;justify-content:flex-start;align-items:stretch}.wBox .hTile i{flex:none}.wBox .hTile b{white-space:normal;min-height:2.4em}
.wBox .hTile em{align-self:flex-start;margin-top:auto;padding:5px 0;max-width:100%}.wBox .hTile em.own{padding:5px 11px;border-radius:9px;color:var(--ink);box-shadow:inset 0 0 0 1.5px rgba(255,220,170,.4)}
.hTile em.gift{color:#ffb3cf}.hTile em.buy{color:#2a1608;background:linear-gradient(180deg,var(--amber2),var(--amber));border-radius:9px;padding:5px 9px!important}
.hTile.cant em.buy{background:rgba(255,236,205,.14);color:var(--f80,#fff3df)}.wBox .hTile i,.wBox .item.card2 .pic{position:relative}
.wTag{position:absolute;left:5px;top:5px;padding:2px 7px;border-radius:7px;background:rgba(30,17,10,.8);color:#ffb3cf;font:900 12px/1.3 Figtree,system-ui,sans-serif;text-decoration:none}.wTag.feat{color:#ffd58a}
.wSegs{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;margin:0 -2px;padding:2px}.wSegs::-webkit-scrollbar{display:none}
.wSegs button{flex:none;min-height:44px;padding:0 15px;border:0;border-radius:13px;background:rgba(255,230,190,.08);color:var(--ink2);font:850 15px Figtree,system-ui,sans-serif}
.wSegs button.on{background:linear-gradient(180deg,var(--amber2),var(--amber));color:#2a1608}
.wNote{margin:0;font:700 14px/1.35 Figtree,system-ui,sans-serif;color:var(--ink2)}
.wWhy{position:sticky;top:0;z-index:2;height:0;margin:0 0 -12px;pointer-events:none;opacity:0;transition:opacity .15s}.wWhy.on{opacity:1}
.wWhy span{display:block;padding:11px 14px;border-radius:13px;background:#ffe9c4;color:#2a1608;font:800 15px/1.35 Figtree,system-ui,sans-serif;box-shadow:0 6px 18px rgba(0,0,0,.45)}
.wBox .wGrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(104px,1fr));gap:10px}
#decoList .wBox.shop .item.card2 .pic{height:96px}.wBox.shop .item.card2 i.pic img{object-fit:cover}
.wBox.shop .wPill{margin-top:auto}.wBox.shop .item.own em.price{background:rgba(255,236,205,.16);color:var(--ink);box-shadow:inset 0 0 0 1.5px rgba(255,220,170,.4)}
#home .wBox .hSeg button{height:44px}
.wBox.shop .item.card2 em.price.done{padding:0 9px 0 7px;gap:2px;font-size:13px}
@media (max-height:520px){#deco:has(.wBox) #decoVibe{display:none}.youCard{padding:6px}.youCard .youPic{width:54px;height:54px}}
@media (min-width:1100px){.wBox.shop .item.card2 em.price.done{font-size:var(--t1,15px)}.wTag{font-size:var(--t1,15px)}.wNote{font-size:var(--t1,15px)}.wSegs button{font-size:16px}.wBox .wGrid{grid-template-columns:repeat(auto-fill,minmax(132px,1fr))}}
`;
/* the racks, in order: what it is called, the part of you it changes, which of that part's pieces hang on it, and how close the picture is */
const RACKS = {
  hair: ['Hair', 'hair', (w) => !w.hat, 'head'], hats: ['Hats', 'hair', (w) => !!w.hat, 'head'], face: ['Beards', 'face', null, 'head'], glasses: ['Glasses', 'glasses', null, 'head'],
  tops: ['Tops', 'shirt', (w) => !w.coat, 'top'], coats: ['Coats', 'shirt', (w) => !!w.coat, 'top'], bottom: ['Legs', 'bottom', null, true], shoes: ['Shoes', 'shoes', null, true], apron: ['Aprons', 'apron', null, 'top'],
  hairColor: ['Hair color', 'hairColor'], skin: ['Skin', 'skin'], eyes: ['Eyes', 'eyes'], body: ['Build', 'body', null, true],
};
export const RACK = RACKS;

export function createWardrobe(lent) {
  const { CONFIG, snap, money, esc, me: LOOK, wearOpts } = lent, WR = CONFIG.wardrobe, WORN = 'Wearing it';
  { const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st); }
  const mine = () => (lent.S.layout && lent.S.layout.me) || {};
  const canWear = () => (lent.S.phase === 'open' && !lent.S.iced) || lent.S.phase === 'after';
  /* the picture of you in a piece. A top is shown without the apron over it, and a coat with your own trousers. */
  const keyOf = (rack, id) => { const [, part, , crop] = RACKS[rack]; return crop ? snap.personKey(LOOK, wearOpts(CONFIG, { ...mine(), ...(part === 'shirt' ? { apron: 'none' } : {}), [part]: id }), crop) : null; };
  /* what hangs on a rack: yours to buy or wear first, then what only a feat or a gift brings. A gift's piece is here once it is yours, and where gifts are given it is
     here before that too, marked as one and never sold. */
  function list(rack) {
    const [, part, of] = RACKS[rack], S = lent.S, out = [];
    for (const id in WR[part]) {
      const w = WR[part][id]; if (of && !of(w)) continue;
      const owned = ownsWear(S, CONFIG, part, id); if (w.gift && !owned && !lent.gifts()) continue;
      out.push({ id, w, part, owned, key: keyOf(rack, id), last: !owned && (w.gift || w.unlock) ? 1 : 0 });
    }
    return out.sort((a, b) => a.last - b.last);
  }
  /* what its button says, and whether it can be tapped */
  function state(o) {
    const { w, owned, part, id } = o, on = mine()[part] === id, cash = cashNow(lent.S);
    if (on) return { say: WORN, cls: 'on', off: true, sub: '' };
    if (owned) return { say: 'Wear', cls: canWear() ? 'own' : 'own cant', off: !canWear(), sub: w.gift ? 'From the gifts' : w.unlock ? 'You earned it' : w.cost ? 'Yours' : '' };
    if (w.unlock) return { say: 'Locked', cls: 'lk', off: true, sub: CONFIG.feats[w.unlock].text };
    if (w.gift) return { say: 'Weekly gift', cls: 'lk', off: true, sub: 'Comes with a gift' };
    return { say: 'Buy ' + money(w.cost), cls: cash < w.cost || !canWear() ? 'buy cant' : 'buy', off: cash < w.cost || !canWear(), sub: cash < w.cost ? money(Math.ceil(w.cost - cash)) + ' short' : '' };
  }
  const note = (rack) => {
    const me = mine(), part = RACKS[rack][1], h = WR.hair[me.hair];
    return !canWear() ? (lent.S.phase === 'closed' ? 'Lock up first. Then change your look.' : 'Change your look before the night opens, or after close.') : rack === 'hats' && h && h.hat ? 'Pick a haircut to take your hat off.' : part === 'shirt' && me.apron !== 'none' ? 'Your apron goes on over it.' : '';
  };
  /* why a card does nothing when it is tapped: never silence */
  const why = (rack, o) => { const s = state(o); return s.cls === 'on' ? '' : !canWear() ? note(rack) : s.sub && s.sub.replace(/\.?$/, '.'); };
  const drawn = (img) => (img.decode ? img.decode().catch(() => {}) : Promise.resolve());
  const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
  /* the pictures of a rack, made before anyone sees it. It waits for as long as they keep coming, however slow the phone. A studio that cannot draw one in
     eight seconds is not going to, and never holds the rack back for good. */
  async function ready(rack) {
    const keys = list(rack).map(o => o.key).filter(Boolean); let left = -1, done = false; const all = snap.ready(keys).then(() => { done = true; });
    while (!done) { await Promise.race([all, wait(8000)]); const n = keys.filter(k => snap.get(k) == null).length; if (n === left) return; left = n; }
  }
  /* a rack nobody has asked for yet: one picture at a time with a rest between, and only for as long as `still` says so. Never while a night is being played. */
  async function warm(rack, still) { for (const o of list(rack)) { if (!still()) return; if (o.key && !snap.get(o.key)) await snap.ready([o.key], true); } }

  /* ONE PLACE IT SHOWS. `kind` is 'home' or 'shop', `row` draws a card the shop's own way, `turned` is told of a new rack */
  function box(kind, { pill, turned } = {}) {
    const el = document.createElement('div'); el.className = 'wBox ' + kind;
    const segs = document.createElement('div'), say = document.createElement('p'), grid = document.createElement('div'), foot = document.createElement('div');
    segs.className = kind === 'home' ? 'hSeg' : 'wSegs'; say.className = kind === 'home' ? 'hNote' : 'wNote'; grid.className = kind === 'home' ? 'hGrid' : 'grid3'; foot.className = 'hCash';
    segs.innerHTML = Object.keys(RACKS).map(k => '<button data-rack="' + k + '">' + RACKS[k][0] + '</button>').join('');
    el.append(segs, say, grid);
    if (kind === 'home') {
      /* the shop's cards have the reason on them. Here a tap on one that is not to be had says it, over the top of the rack so nothing moves */
      const told = document.createElement('div'), line = document.createElement('span'); let gone = 0; told.className = 'wWhy'; told.setAttribute('role', 'status'); told.append(line); segs.after(told); el.append(foot);
      el.addEventListener('click', (e) => { const b = e.target.closest('[data-wear]'), o = b && b.getAttribute('aria-disabled') && list(up).find(q => q.part + ':' + q.id === b.dataset.wear), s = o ? why(up, o) : ''; clearTimeout(gone); told.classList.toggle('on', !!s); if (s) { line.textContent = s; gone = setTimeout(() => told.classList.remove('on'), 2600); } });
    }
    let up = null, want = null, sig = '', turn = 0;
    /* the words on a card, and nothing else of it */
    function dress(b, o) {
      const s = state(o);
      if (kind === 'home') {
        b.className = 'hTile ' + s.cls; const em = b.querySelector('em'); em.className = s.cls.split(' ')[0] === 'lk' && o.w.gift ? 'gift' : s.cls.split(' ')[0]; em.textContent = o.w.unlock && !o.owned && !s.say.includes('Wear') ? CONFIG.feats[o.w.unlock].name || s.say : s.say;
      } else {
        const st = s.cls === 'on' ? 'done' : s.cls === 'lk' ? 'lock' : s.cls === 'buy cant' ? 'cant' : 'buy';
        b.className = 'item card2 ' + st + (s.cls === 'own' ? ' own' : '') + (s.off ? ' locked' : ''); b.querySelector('small').textContent = s.sub; b.querySelector('.wPill').innerHTML = pill(s.say, st);
      }
      if (s.off) b.setAttribute('aria-disabled', 'true'); else b.removeAttribute('aria-disabled');
      if (s.cls === 'lk') b.title = s.sub; else b.removeAttribute('title');
    }
    function card(o) {
      const b = document.createElement('button'), src = o.key && snap.get(o.key), chip = '<i class="sw" style="background:' + o.w.color + '"></i>'; b.dataset.wear = o.part + ':' + o.id;
      const tag = o.w.gift ? '<u class="wTag">Gift</u>' : o.w.unlock ? '<u class="wTag feat">Feat</u>' : '';   // how it is come by, on the picture, whether it is yours yet or not
      const pic = o.key ? '<img alt=""' + (kind === 'shop' ? ' class="snapImg on"' : '') + ' data-snap="' + esc(o.key) + '"' + (src ? ' src="' + src + '"' : '') + '>' : '';
      b.innerHTML = kind === 'home' ? '<i' + (o.key ? ' class="pc">' + pic + tag : ' style="background:' + o.w.color + '">' + tag) + '</i><b>' + esc(o.w.name) + '</b><em></em>' : '<i class="pic">' + (pic || chip) + tag + '</i><span><b>' + esc(o.w.name) + '</b><small></small></span><span class="wPill"></span>';
      return b;
    }
    const sigOf = (L) => L.map(o => o.id + '|' + o.key).join();
    const words = (L) => { const by = new Map([...grid.children].map(b => [b.dataset.wear, b])); for (const o of L) { const b = by.get(o.part + ':' + o.id); if (b) dress(b, o); } const n = note(up); say.textContent = n; say.hidden = !n; foot.innerHTML = '<span>To spend</span><b>' + money(Math.round(cashNow(lent.S))) + '</b>'; };
    const mark = (rack) => { for (const b of segs.children) { const on = b.dataset.rack === rack; b.classList.toggle('on', on); if (on) b.setAttribute('aria-pressed', 'true'); else b.removeAttribute('aria-pressed'); if (on && segs.clientWidth) segs.scrollLeft = b.offsetLeft - segs.offsetLeft - (segs.clientWidth - b.offsetWidth) / 2; } };
    /* put a rack up: every picture made, then read, and the whole rack changes at once */
    async function show(rack) {
      const my = ++turn; want = rack; mark(rack);
      await ready(rack); if (my !== turn) return false;
      const L = list(rack), cards = L.map(card); await Promise.race([Promise.all(cards.flatMap(b => [...b.querySelectorAll('img')]).map(drawn)), wait(4000)]); if (my !== turn) return false;
      const moved = up !== rack; up = el.dataset.up = rack; sig = sigOf(L); grid.replaceChildren(...cards); words(L);
      if (moved) { const s = kind === 'home' ? el.parentElement : null; if (s) s.scrollTop = 0; if (turned) turned(rack); }
      /* the other racks' pictures, while you look at this one */
      const seen = () => my === turn && !!el.offsetParent && !document.hidden; wait(600).then(async () => { for (const k in RACKS) if (k !== rack && seen()) await warm(k, seen); });
      return true;
    }
    segs.addEventListener('click', (e) => { const b = e.target.closest('[data-rack]'); if (!b) return; e.stopPropagation(); if (b.dataset.rack !== want) show(b.dataset.rack); });
    return { el, show, get up() { return up; },
      /* something was put on, bought, given or paid for: the words, or the rack again if what hangs on it or how you look is not the same */
      refresh() { if (!up) return; const L = list(up); mark(want); if (sigOf(L) === sig) words(L); else show(want); } };
  }
  return { box, warm };
}
