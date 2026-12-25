/* Run The Pub: what the gift panel shows, the seven parcels and what was in one. Its own file because it is only drawn once somebody opens the
 * panel. `main.js` asks for it then, and it alone opens a gift. `lent` is what main.js lends: the night and the pub (never kept, they change),
 * the gift just opened, and the page's own words and pictures. */
import { giftOf, giftPiece, cashNow } from './sim.js?v=103';
import { late } from './late.js?v=1';
/* a late file too, so it is asked for as this one was (late.js) */
const { buzz, coins, sparkle, countTo, isCalm } = await late('./juice.js?v=1');

export function createGifts(lent) {
const { $, CONFIG, snap, money, esc, me: me_, wearOpts, sound } = lent;
const PARCEL = [['#b8543f', '#f6d99a'], ['#4d7d5c', '#f3e6c8'], ['#c08a35', '#8a2f2a'], ['#5b6fa0', '#f6d99a'], ['#8d5a86', '#f3e6c8'], ['#3f8a86', '#f7c46a'], ['#a83238', '#ffe3a0']];
const parcelArt = (i, open) => { const [c, r] = PARCEL[(i - 1) % PARCEL.length]; return '<svg class="pcl" viewBox="0 0 48 48" aria-hidden="true">' + (open
  ? '<path d="M9 23h30v18a3 3 0 0 1-3 3H12a3 3 0 0 1-3-3z" fill="' + c + '" opacity=".55"/><path d="M9 23l-5-7 14 2 6 5zM39 23l5-7-14 2-6 5z" fill="' + c + '" opacity=".75"/><path d="M17 33l5 5 9-11" fill="none" stroke="#8ff0dd" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round"/>'
  : '<rect x="8" y="21" width="32" height="23" rx="3" fill="' + c + '"/><path d="M8 36h32v5a3 3 0 0 1-3 3H11a3 3 0 0 1-3-3z" fill="#000" opacity=".16"/><rect x="21" y="21" width="6" height="23" fill="' + r + '"/><rect x="5" y="14" width="38" height="9" rx="2.5" fill="' + c + '"/><rect x="5" y="14" width="38" height="3" rx="1.5" fill="#fff" opacity=".2"/><rect x="21" y="14" width="6" height="9" fill="' + r + '"/><path d="M24 14C21 5 11 4 11 9.500c0 4 7 4.5 13 4.500zM24 14c3-9 13-10 13-4.5 0 4-7 4.5-13 4.500z" fill="none" stroke="' + r + '" stroke-width="3.2" stroke-linejoin="round"/>') + '</svg>'; };
/* you in a piece: head and shoulders for a top or a hat, head to toe for the rest. A top is shown without the apron over it. */
function pieceShot(key) {
  const [part, id] = giftPiece(CONFIG, key), me = { ...((lent.S.layout && lent.S.layout.me) || {}), [part]: id };
  if (part === 'shirt') me.apron = 'none';
  return '<img alt="" data-snap="' + snap.personKey(me_, wearOpts(CONFIG, me), part !== 'shirt' && part !== 'hair') + '">';
}
const pieceName = (key) => { const [part, id] = giftPiece(CONFIG, key); return CONFIG.wardrobe[part][id].name; };
function paint(signed, gf) {
  const G = CONFIG.gift, n = gf ? gf.n : 0, ready = !signed || (gf && gf.ready), items = gf ? gf.items : [], el = $('hGift'), pub = esc(lent.S.layout.name || 'your pub');
  if (lent.won && lent.won.item) {
    const [part] = giftPiece(CONFIG, lent.won.item), under = part === 'shirt' && lent.S.layout.me.apron !== 'none';
    el.innerHTML = '<div class="gWon"><span class="pic">' + pieceShot(lent.won.item) + '</span><b>' + pieceName(lent.won.item) + '</b><p>' + (under ? 'You have it on now, under the apron.' : 'You have it on now.') + ' It is yours in every pub. Change it in Look.</p>' +
      '<div class="gTags"><i>' + money(lent.won.cash) + ' for ' + pub + '</i><i>A happy hour on the house</i></div></div>' +
      '<div class="gFoot"><button class="brass gGo" data-gift="done"><span><b>Take a look</b></span></button></div>';
    snap.fill(el); return;
  }
  /* where the round is: the day to open now, or the last one opened */
  const at = ready ? n % G.days + 1 : (n - 1) % G.days + 1, opened = ready ? at - 1 : at, base = n - opened;
  const days = [];
  for (let d = 1; d < G.days; d++) {
    const done = d <= opened, now = ready && d === at, g = giftOf(CONFIG, lent.bar.chap.n, base + d, items);
    days.push('<div class="gDay' + (done ? ' done' : now ? ' now' : '') + '" data-day="' + d + '"><small>' + (now && signed ? 'Today' : 'Day ' + d) + '</small>' + parcelArt(d, done) + '<b>' + (done ? 'Opened' : money(g.cash)) + '</b></div>');
  }
  const big = giftOf(CONFIG, lent.bar.chap.n, base + G.days, items), bigDone = opened === G.days, bigNow = ready && at === G.days;
  const bigHtml = '<div class="gBig' + (bigDone ? ' done' : bigNow ? ' now' : '') + '" data-day="' + G.days + '"><span class="pic">' + (!bigDone && big.item ? pieceShot(big.item) : parcelArt(G.days, bigDone)) + '</span><span class="t"><small>' + (bigNow && signed ? 'Today' : 'Day ' + G.days) + '</small>' +
    (bigDone ? '<b>Opened</b><p>A fresh round starts with the next one.</p>' : '<b>' + (big.item ? pieceName(big.item) : 'Double cash') + '</b><p>' + money(big.cash) + ' and a happy hour on the house.' + (big.item ? '' : ' You have every piece there is.') + '</p>') + '</span></div>';
  const today = ready ? giftOf(CONFIG, lent.bar.chap.n, base + at, items) : null, held = lent.S.gift.happy;
  const foot = !signed ? '<button class="brass gGo" data-signin="1"><span><b>Sign in</b><small>Gifts come with an account</small></span></button>'
    : ready ? '<button class="brass gGo" data-gift="open"' + (lent.wait ? ' disabled' : '') + '><span><b>' + (lent.wait ? 'Opening' : 'Open it') + '</b><small>' + money(today.cash) + ' for ' + pub + '</small></span></button>'
    : '<div class="gSaid"><b>' + (lent.won ? money(lent.won.cash) + ' for ' + pub : 'All opened for today') + '</b><small>The next one is ready tomorrow.</small></div>';
  el.innerHTML = '<div class="gGrid">' + days.join('') + '</div>' + bigHtml +
    (held ? '<p class="gLine held">You have ' + held + (held === 1 ? ' happy hour' : ' happy hours') + ' on the house. Use ' + (held === 1 ? 'it' : 'one') + ' after close: Upgrade your bar, then Menu.</p>' : '') +
    '<p class="gLine">' + (!signed ? 'They are kept with your account. Sign in and the first one is ready.' : 'Skip a day and you lose nothing. They wait for you. A new day starts at midnight, ' + G.zoneName + '.') + '</p>' +
    '<div class="gFoot">' + (lent.note ? '<p class="gLine note" role="status">' + lent.note + '</p>' : '') + foot + '</div>';
  snap.fill(el);
}
/* today's is open: a ring, the coins to the till, and the piece if there is one. `was` is what the till held before */
function moment(day, was, item) {
  const from = $('hGift').querySelector(item ? '.pic' : '[data-day="' + day + '"]'), purse = $('hRes').firstChild, r = from.getBoundingClientRect(), at = { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  sound.ding(); buzz(item ? [14, 60, 20] : 14); sparkle(document.body, at.x, at.y, item ? 16 : 10, item ? 110 : 54);
  if (!isCalm()) from.animate([{ transform: 'scale(.86)' }, { transform: 'scale(1.07)', offset: 0.5 }, { transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.2,.8,.3,1)' });
  if (item) sound.goal();
  /* the cash counts up from what it was as the coins land. It is already in: this is only the telling. */
  const num = purse.lastChild, now = Math.round(cashNow(lent.S)), say = (v) => money(was + v).replace('$', '');
  if (!isCalm()) num.textContent = say(0);
  coins(document.body, at, purse, item ? 9 : 6, () => { sound.cash(); countTo(num, now - was, say, 520); });
}
return { paint, moment, art: parcelArt, nameOf: pieceName };
}
