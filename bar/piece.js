/* Run The Pub: one piece's own page in the shop, and what stands where along the back wall. Its own file because nobody furnishes in the first
 * seconds: `main.js` asks for it with the Staff page. `lent` is the night (never kept, it changes) and the page's own rows and pictures. */
import { finishOf, liveMap, NAME_MAX } from './sim.js?v=136';
import { canSpot } from './map.js?v=67';

export function createPieces(lent) {
  const { CONFIG, money, cash, row, itemCard, itemPic, placed, doesOf, tagLine, NOPE } = lent;
  /* what stands in each spot along the back wall */
  function spots() {
    const map = liveMap(lent.S), rows = map.spots.filter(s => s.id !== 'door').map(s => { const o = lent.S.layout.items.find(q => q.spot === s.id), d = o && CONFIG.items[o.id]; return row(s.name, d ? d.name + ', ' + d.styles[finishOf(d, o)].toLowerCase() + '.' : 'Empty. Pick a big piece for it.', d ? 'Change' : 'Empty', d ? 'data-own="' + o.uid + '"' : 'data-spot="' + s.id + '"', !d, d ? '<span class="pic">' + itemPic(o.id, finishOf(d, o)) + '</span>' : ''); });
    const more = !lent.S.layout.wide ? CONFIG.expand.wide : !lent.S.layout.wide2 ? CONFIG.expand.wide2 : null;
    return ['<h4>Your spots</h4>', '<div class="spots">' + rows.join('') + '</div>'].concat(more ? ['<p class="note">' + more.name + ' for more room along the wall.</p>'] : []);
  }
  /* ONE PIECE'S PAGE: its picture, every finish as a picture, and what can be done with it. Free to change once it is yours. */
  function page(sel) {
    const { id, uid } = sel, d = CONFIG.items[id], L = lent.S.layout, it = uid ? L.items.find(o => o.uid === uid) : null;
    if (uid && !it) return null;
    const away = !it && L.away.find(o => o.id === id && (!d.given || o.fin === sel.fin)), fin = it ? finishOf(d, it) : (d.pet && away ? null : sel.fin) || finishOf(d, away), out = [], fixed = d.given || d.pet && (it || away), short = !it && !away && cash() < d.cost;
    out.push('<button class="item backrow" data-act="back"><span><b>‹ All pieces</b></span></button>');
    const own = it || away, called = d.pet && own && own.called ? own.called.replace(/&/g, '&amp;') : '';
    out.push('<div class="pieceTop">' + itemPic(id, fin, 'big') + '<span><b>' + (called || d.name) + '</b><small>' + doesOf(id) + tagLine(d.tags) + '</small><em>' + (it ? 'Yours' : away ? 'Yours. In the back room.' : money(d.cost)) + '</em></span></div>');
    const act = (a, t, sub, price, off) => out.push(row(t, sub, price, 'data-act="' + a + '"', !!off));
    if (!it) act('place', away ? 'Bring it back' : d.pet ? 'Adopt it' : 'Buy it', short ? money(d.cost - cash()) + ' short.' : 'Next: pick where it goes.', away ? 'Free' : money(d.cost), short);
    out.push('<h4>' + (d.given ? 'Who it is' : d.pet ? (fixed ? (called ? called + ' is a' : 'Your dog') : 'Pick your dog') : id === 'pinball' ? 'Which machine' : 'Finish') + '</h4>');
    /* what it answers to: asked when it moves in, and changed here any time */
    if (d.pet && it) out.splice(2, 0, '<div class="rename"><label for="petName">' + (called ? 'Its name' : 'What\'ll you call it?') + '</label><div><input id="petName" maxlength="' + NAME_MAX + '" autocomplete="off" placeholder="A good name" value="' + (it.called || '').replace(/&/g, '&amp;') + '"><button id="petBtn">Save</button></div>' + NOPE + '</div>');
    if (!fixed) out.push('<p class="note">' + (d.pet ? 'Choose carefully. This one\'s here for good.' : it || away ? 'Change it for free any time you\'re closed.' : 'Pick any. Changing it later is free.') + '</p>');
    out.push('<div class="grid3 fins">' + Object.keys(d.styles).filter(f => !fixed || f === fin).map(f => itemCard(d.styles[f], '', f === fin ? (it || away ? 'On' : 'Picked') : it || away ? 'Free' : 'Pick', 'data-fin="' + f + '"', false, itemPic(id, f)).replace('class="item', 'class="' + (f === fin ? 'on ' : '') + 'item')).join('') + '</div>');
    if (it) {
      if (!(d.spot && liveMap(lent.S).spots.filter(s => !canSpot(liveMap(lent.S), CONFIG, id, s.id)).length < 2)) act('move', 'Move it', d.spot ? 'Swap places with another, or take an empty spot.' : 'Somewhere else in the pub.', 'Move');
      if (d.spot || d.pet || d.given) act('stow', d.pet ? 'Send it to the back room' : 'Put it away', d.pet ? 'It\'ll nap by the boiler. Bring it back any time.' : 'It\'s still yours. Bring it back for free.', 'Free');
      if (!d.pet && !d.given) act('sell', 'Sell it', 'You get back half of what it cost.', money(Math.floor(d.cost * CONFIG.sellBack)));
      if (!d.max && !d.given) act('another', 'Another one', 'One more, in any finish.', money(d.cost), cash() < d.cost);
    } else {
      const have = placed(id); if (have.length && !d.given) out.push('<h4>In the pub</h4>', '<div class="spots">' + have.map(o => row(d.styles[finishOf(d, o)], 'Change it, move it or sell it.', 'Open', 'data-own="' + o.uid + '"', false, '<span class="pic">' + itemPic(id, finishOf(d, o)) + '</span>')).join('') + '</div>');
    }
    return out;
  }
  return { page, spots };
}
