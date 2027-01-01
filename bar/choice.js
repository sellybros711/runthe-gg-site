/* Run The Pub: BARTENDER'S CHOICE ON THE FLOOR. A named guest waves, says "Something smoky. Not too sweet. You pick." and leaves it to you.
 * What they said stands over their head until you pick, a tap on them opens a few drinks from your book beside them, and what they make of it is a moment.
 * The rules are `lab.js` and `sim.js`. This sends `choice` and draws what came of it. It never says how well a drink fits: its flavor and its parts are the clue.
 *
 * `play.js` asks for this file with the shop's pages. Until it is here a guest like that is any other guest. `lent` is the night and the page's helpers. */
import { command, asksNow, glassFor } from './sim.js?v=151';
import { late } from './late.js?v=20';
const R = await late('./lab.js?v=37');

const FACE = (d) => '<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="28" fill="#ffd27a" stroke="#4a2410" stroke-width="3"/><path d="M10 40a24 24 0 0 0 44 0 28 28 0 0 1-44 0z" fill="#f0a030" opacity=".55"/>' + d + '</svg>';
/* what they make of it: wide of it, near, and that is the one */
const FACES = [
  /* polite: one brow up, eyes to the side, a smile held in place with effort, and a drop of sweat */
  FACE('<circle cx="21" cy="29" r="5.500" fill="#fff"/><circle cx="43" cy="29" r="5.500" fill="#fff"/><circle cx="24" cy="30" r="2.800" fill="#2a1408"/><circle cx="46" cy="30" r="2.800" fill="#2a1408"/><path d="M14 19q7-6 13-2M38 21h11" fill="none" stroke="#4a2410" stroke-width="3" stroke-linecap="round"/><rect x="20" y="41" width="24" height="7" rx="3.500" fill="#fff" stroke="#4a2410" stroke-width="2.600"/><path d="M26 41v7M32 41v7M38 41v7" stroke="#4a2410" stroke-width="1.400"/><path d="M53 11c5 7 5 11 0 11s-5-4 0-11z" fill="#8fd6ff" stroke="#2f7fb0" stroke-width="1.500"/>'),
  FACE('<circle cx="22" cy="28" r="3.400" fill="#2a1408"/><circle cx="42" cy="28" r="3.400" fill="#2a1408"/><path d="M16 19h10M38 19h10" stroke="#4a2410" stroke-width="3" stroke-linecap="round"/><path d="M20 40q12 9 24 0" fill="none" stroke="#4a2410" stroke-width="3.400" stroke-linecap="round"/>'),
  FACE('<path d="M14 29q7-10 14 0M36 29q7-10 14 0" fill="none" stroke="#4a2410" stroke-width="3.600" stroke-linecap="round"/><path d="M16 37h32c0 11-7 17-16 17s-16-6-16-17z" fill="#7a1f1a" stroke="#4a2410" stroke-width="2.600" stroke-linejoin="round"/><path d="M23 49c4-5 14-5 18 0-4 5-14 5-18 0z" fill="#ff7a6b"/><circle cx="12" cy="37" r="4.500" fill="#ff8a5a" opacity=".8"/><circle cx="52" cy="37" r="4.500" fill="#ff8a5a" opacity=".8"/>'),
];
const ASK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 8.500a4 4 0 1 1 5.800 3.600c-1.300.7-1.800 1.400-1.800 2.900" fill="none" stroke="#ffd98f" stroke-width="3" stroke-linecap="round"/><circle cx="12" cy="19.500" r="1.900" fill="#ffd98f"/></svg>';
const HEART = (on) => '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.500S3.500 15 3.500 9A4.500 4.500 0 0 1 12 7a4.500 4.500 0 0 1 8.500 2c0 6-8.500 11.500-8.500 11.500z" fill="' + (on ? '#ff6f9f' : 'none') + '" stroke="' + (on ? '#7a1f45' : 'currentColor') + '" stroke-width="1.800"/></svg>';

const CSS = String.raw`
/* WHAT THEY SAID, over their head: a card of its own, not a chip, so it is plain that this one is not a normal order. It is in the bubble, so it is placed, kept apart and tapped as one */
.bub.wish{padding:0;min-height:0;border-radius:15px;white-space:normal;text-align:left;color:#2a1608;display:flex;align-items:center;gap:8px;width:max-content;max-width:216px;padding:6px 11px 6px 6px;translate:0 -4px;animation:wishIn .3s cubic-bezier(.2,.9,.3,1.25)}
@keyframes wishIn{from{opacity:0;scale:.8}}
.bub.wish::before{inset:0;border-radius:15px;background:linear-gradient(180deg,#fff6df,#f6dfae);box-shadow:0 0 0 2.5px #8a3fb0,0 0 0 4px rgba(255,240,205,.85),0 6px 16px rgba(0,0,0,.5);z-index:-1}
.bub.wish::after{inset:auto;left:var(--tail,50%);bottom:-11px;width:16px;height:13px;margin-left:-8px;border-radius:0;background:#8a3fb0;clip-path:polygon(0 0,100% 0,50% 100%);z-index:-1}
.bub.wish.hot{animation:wishIn .3s cubic-bezier(.2,.9,.3,1.25)}.bub.wish.hot::before{animation:wishGlow 1.3s ease-in-out infinite}@keyframes wishGlow{50%{box-shadow:0 0 0 2.5px #8a3fb0,0 0 0 6px rgba(255,207,107,.95),0 0 22px rgba(255,190,80,.9)}}
.chFace{flex:none;width:42px;height:46px;border-radius:11px;overflow:hidden;background:radial-gradient(ellipse at 50% 30%,#7a4a86,#2c1636 85%);display:block}.chFace img{width:100%;height:100%;object-fit:cover;object-position:50% 18%;opacity:0;transition:opacity .2s}.chFace img.on{opacity:1}
.bub.wish p{margin:0;min-width:0}.bub.wish b{display:block;font:900 14px/1.1 Fraunces,Georgia,serif;color:#6a2590;white-space:nowrap}.bub.wish q{display:block;quotes:none;margin-top:2px;font:800 13.500px/1.2 Figtree,system-ui,sans-serif;text-wrap:balance}
.bub.wish{transition:opacity .15s}.bub.under{opacity:0;pointer-events:none}
/* before you have been over, and after you picked: a chip like the others, with a mark of its own */
.bub.caller::before{background:#b06adb}.bub.caller .prop{box-shadow:0 0 0 2px #b06adb,0 2px 5px rgba(0,0,0,.5)}
.bub.picked{gap:6px;padding:8px 12px 8px 11px;color:#fff3df}.bub.picked::before{background:#b06adb}.bub.picked b{font:850 13px/1.1 Figtree,system-ui,sans-serif;max-width:128px;overflow:hidden;text-overflow:ellipsis}.bub.picked>svg:first-child{width:24px;height:24px}
.pat.chose{flex-direction:row;gap:0}.pat .chSwap{pointer-events:auto;min-width:44px;min-height:44px;border:0;padding:0;margin-left:-6px;background:none;color:#2a1608;font:850 13px/1 Figtree,system-ui,sans-serif;cursor:pointer}.pat .chSwap i{display:block;font-style:normal;padding:9px 10px;border-radius:12px;background:#ffd27a;box-shadow:0 3px 9px rgba(0,0,0,.4)}.pat .chSwap:active i{transform:scale(.95)}.pat:not(.chose) .chSwap{display:none}
.pat.theirs .bub.picked{opacity:.92;filter:none}
/* THE PICKER: a few cards beside them. The room is not dimmed and does not stop */
#chPick{position:fixed;left:0;top:0;z-index:9;width:min(376px,calc(100vw - 16px));box-sizing:border-box;padding:9px;border-radius:20px;color:#fff3df;font-family:Figtree,system-ui,sans-serif;background:repeating-linear-gradient(93deg,rgba(0,0,0,0) 0 6px,rgba(0,0,0,.08) 6px 7px,rgba(0,0,0,0) 7px 15px),linear-gradient(180deg,#5d3a26,#341e14);box-shadow:inset 0 0 0 1.5px #c98ae8,0 12px 30px rgba(0,0,0,.55);opacity:0;visibility:hidden;scale:.92;transition:opacity .16s,scale .2s cubic-bezier(.2,.9,.3,1.15),visibility 0s .2s}
#chPick.on{opacity:1;visibility:visible;scale:1;transition:opacity .16s,scale .2s cubic-bezier(.2,.9,.3,1.15),visibility 0s,transform .25s ease-out}#chPick.new{transition:none}
#chPick header{display:flex;align-items:center;gap:9px;padding:0 0 8px 2px}#chPick header p{flex:1;min-width:0;margin:0}#chPick header b{display:block;font:900 16px/1.1 Fraunces,Georgia,serif;color:#ecc6ff}#chPick header q{display:block;quotes:none;margin-top:2px;font-weight:800;font-size:15px;line-height:1.2}
#chPick .x{flex:none;width:44px;height:44px;margin:-4px -3px -4px 0;border:0;border-radius:50%;background:rgba(20,10,6,.45);color:inherit;font:900 18px/1 Figtree,system-ui,sans-serif;cursor:pointer}
#chPick .l{display:grid;grid-template-columns:1fr 1fr;gap:7px;overflow-y:auto;overscroll-behavior:contain;padding:1px;border-radius:13px;scrollbar-width:none}#chPick .l.more{-webkit-mask-image:linear-gradient(#000 calc(100% - 26px),rgba(0,0,0,.1));mask-image:linear-gradient(#000 calc(100% - 26px),rgba(0,0,0,.1))}
#chPick .c{display:flex;align-items:center;gap:8px;min-height:74px;min-width:0;padding:6px 7px;border:0;border-radius:13px;text-align:left;color:#2a1608;font:inherit;cursor:pointer;background:linear-gradient(180deg,#fff6df,#f2ddb0);box-shadow:0 2px 0 rgba(0,0,0,.35);transition:transform .09s ease-out,filter .09s}
#chPick .c:active{transform:scale(.96);filter:brightness(1.06)}#chPick .c i{flex:none;width:36px;height:44px;border-radius:10px;display:grid;place-items:center;background:radial-gradient(circle at 40% 30%,#6a4630,#2b190e)}#chPick .c i svg{width:30px;height:30px}
#chPick .c span{flex:1;min-width:0;display:block}#chPick .c b{display:block;font:900 14.500px/1.08 Fraunces,Georgia,serif;overflow-wrap:anywhere}#chPick .c em{display:block;font-style:normal;font-weight:850;font-size:13px;line-height:1.15;margin-top:2px;color:#7a2ea6}#chPick .c small{display:block;font-weight:700;font-size:12.500px;line-height:1.16;color:#4a3220}
#chPick .c.on{box-shadow:0 0 0 3px #b06adb,0 2px 0 rgba(0,0,0,.35)}#chPick .c[aria-disabled]{background:#a8947a;cursor:default}#chPick .c[aria-disabled] i{opacity:.55}#chPick .c[aria-disabled] small{color:#2a1608;font-weight:850}#chPick .c .dry{color:#a02c14}
#chPick .no{margin:0;padding:12px 8px 14px;font-weight:800;font-size:16px;line-height:1.3;text-align:center}
/* THE ANSWER: a face as big as the moment */
.chAns{position:absolute;left:0;top:0;pointer-events:none;z-index:12;display:flex;flex-direction:column;align-items:center;gap:3px}.chAns>svg{width:58px;height:58px;filter:drop-shadow(0 3px 6px rgba(0,0,0,.5));animation:ansPop .45s cubic-bezier(.2,.9,.3,1.5)}
.chAns b{padding:4px 11px;border-radius:999px;background:rgba(24,14,10,.92);box-shadow:inset 0 0 0 1.5px rgba(255,230,190,.3);color:#fff3df;font:900 15px/1.15 Figtree,system-ui,sans-serif;white-space:nowrap}
.chAns.f2>svg{width:76px;height:76px;animation:ansPop .45s cubic-bezier(.2,.9,.3,1.5),ansGlad .5s ease-in-out .45s 3}.chAns.f2 b{font-size:18px;color:#2a1608;background:linear-gradient(180deg,#ffe49a,#f5ae3a);box-shadow:0 0 18px rgba(255,190,70,.75)}
.chAns.f1>svg{animation:ansPop .4s cubic-bezier(.2,.9,.3,1.4),ansNod .42s ease-in-out .4s 2}.chAns.f0>svg{animation:ansPop .4s cubic-bezier(.2,.9,.3,1.4),ansHmm 1.5s ease-in-out .5s}
.chAns.bye{opacity:0;transition:opacity .3s}@keyframes ansPop{from{scale:0;opacity:0}}@keyframes ansGlad{50%{translate:0 -7px;rotate:7deg}}@keyframes ansNod{50%{translate:0 7px}}@keyframes ansHmm{25%,65%{rotate:-9deg}45%{rotate:6deg}}
/* a regular made: the card up top, bigger than the others */
#won.mate{padding:12px 22px 12px 12px;gap:14px;box-shadow:inset 0 0 0 2px #ff9dc4,inset 0 0 0 4px rgba(26,14,8,.7),0 0 34px rgba(255,120,180,.5),0 8px 22px rgba(0,0,0,.5)}#won.mate i{width:66px;height:72px;border-radius:14px;overflow:hidden;background:radial-gradient(ellipse at 50% 30%,#7a4a86,#2c1636 85%)}#won.mate i img{width:100%;height:100%;object-fit:cover;object-position:50% 18%}#won.mate b{font-size:20px;text-wrap:balance}#won.mate small{font-size:15px;margin-top:3px;line-height:1.25}
/* on the night card */
#resFeats .chRow{margin-top:10px}#resFeats .chRow + .chRow{margin-top:6px}#resFeats h4.chH{margin:14px 2px 0;font:900 13px system-ui,sans-serif;text-transform:uppercase;letter-spacing:.06em;color:var(--amber2)}#resFeats .chRow>span:nth-child(2){flex:1}.chHits{flex:none;display:flex;flex-direction:column;align-items:flex-end;gap:2px;font:900 15px Figtree,system-ui,sans-serif;color:#9af0b8}.chHits u{display:flex;text-decoration:none;color:rgba(255,230,190,.5)}.chHits svg{width:16px;height:16px}
@media (orientation:landscape){#chPick{width:min(548px,calc(100vw - 16px))}#chPick .l{grid-template-columns:repeat(3,1fr)}}
@media (orientation:landscape) and (max-height:520px){#chPick{padding:7px}#chPick header{padding-bottom:5px}#chPick .c{min-height:66px}#chPick .chFace{width:34px;height:38px}.chAns>svg{width:48px;height:48px}.chAns.f2>svg{width:58px;height:58px}#won.mate i{width:48px;height:54px}#won.mate b{font-size:17px}#won.mate small{font-size:13px}}
@media (min-width:900px) and (min-height:521px){.bub.wish{max-width:264px;gap:10px;padding:8px 14px 8px 8px}.bub.wish b{font-size:17px}.bub.wish q{font-size:16px}.chFace{width:50px;height:54px}.bub.picked b,.pat .chSwap{font-size:15px}.bub.picked b{max-width:180px}
  #chPick{width:660px;padding:13px}#chPick header b{font-size:20px}#chPick header q{font-size:17px}#chPick .l{gap:9px}#chPick .c{min-height:92px;padding:9px}#chPick .c i{width:46px;height:56px}#chPick .c i svg{width:38px;height:38px}#chPick .c b{font-size:17px}#chPick .c em,#chPick .c small{font-size:15px}#chPick .c:not([aria-disabled]):hover{filter:brightness(1.05)}
  .chAns b{font-size:17px}.chAns.f2 b{font-size:21px}#won.mate small{font-size:16px}#won.mate b{font-size:23px}#resFeats h4.chH{font-size:15px}}
@media (prefers-reduced-motion:reduce){.bub.wish,.bub.wish.hot,.bub.wish.hot::before,.chAns>svg,.chAns.f0>svg,.chAns.f1>svg,.chAns.f2>svg{animation:none}#chPick,#chPick.on{transition:opacity .16s;scale:1}#chPick .c{transition:none}}
`;

export function createChoice(lent) {
  const { $, CONFIG, renderer, snap, sound, over, drinkIcon, esc, moodFace, money, sparkle, buzz, toast } = lent, C = CONFIG.originals.choice, WHO = C.who;
  const css = document.createElement('style'); css.textContent = CSS; document.head.appendChild(css);
  const el = document.createElement('div'); el.id = 'chPick'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Pick a drink for them'); el.inert = true; document.body.appendChild(el);
  const S = () => lent.S, cfg = () => lent.ctx.cfg, patron = (id) => S().patrons.find(p => p.id === id), cap = (t) => t.charAt(0).toUpperCase() + t.slice(1);
  const key = (who) => snap.personKey(lent.lookOf(who), {}), face = (who) => '<span class="chFace"><img alt="" data-snap="' + key(who) + '"></span>', first = (n) => n.split(' ')[0];
  const nameOf = (d) => { const D = cfg().drinks[d], o = S().lab && S().lab.d.find(q => q.id === d); return o ? o.nm : D ? D.name : 'Something'; };
  const mine = (p) => p.kind && p.ch && !p.ch.reg && !p.ch.done, asking = (p) => asksNow(p) && p.state === 'want' && !p.round;
  /* whoever of the crew has it already */
  const taker = (p) => { const V = S().staff.find(V => V.claimed.includes(p.id)); return V ? V.name || 'Your ' + CONFIG.hires[V.role].name.toLowerCase() : ''; };
  const poured = (p) => { const P = S().player; return P.parts.length > 0 || !!p.ch.d && P.tray.some(c => c.d === p.want); };
  const open_ = (p) => asking(p) && p.taken && !taker(p) && !poured(p);   // it can still be picked, or changed
  /* in your hand already, and nobody else is waiting on one: that is what a tap on them means */
  const inHand = (p) => S().player.tray.some(c => c.d === p.want) && !S().patrons.some(q => q !== p && q.state === 'want' && q.taken && q.want === p.want);

  /* ---------------------------------------------------------------- over their head. `paint` is the bubble's insides, asked for when `keyOf` changes */
  const stageOf = (p) => !p.ch ? '' : p.ch.reg ? 'mate' : !asking(p) ? '' : !p.taken ? 'wave' : taker(p) ? 'crew:' + taker(p) : p.ch.d ? 'got' + p.ch.d + (open_(p) ? '' : '!') : 'ask';
  const said = (p) => R.wishOf(p.ch);
  function paint(p, o, mood) {
    const k = stageOf(p), b = o.bub; o.wish = false; o.el.classList.remove('chose'); if (!k || p.state !== 'want') return;
    if (k === 'mate') { if (!b.querySelector('.prop')) b.insertAdjacentHTML('beforeend', '<i class="prop">' + HEART(true) + '</i>'); b.setAttribute('aria-label', p.name + ', a regular. ' + (b.getAttribute('aria-label') || '')); return; }
    if (k === 'wave') { b.classList.add('caller'); b.insertAdjacentHTML('beforeend', '<i class="prop">' + ASK + '</i>'); b.setAttribute('aria-label', p.name + ' wants to ask you something'); snap.warm([key(p.ch.who)]); return; }
    o.wish = true;
    if (k === 'ask') { b.className = 'bub wish'; b.innerHTML = face(p.ch.who) + '<p><b>' + esc(p.name) + '</b><q>' + esc(said(p)) + '</q></p>' + (mood ? moodFace(mood) : ''); b.setAttribute('aria-label', p.name + ': ' + said(p) + ' Pick a drink'); snap.fill(b); return; }
    b.className = 'bub glass picked'; const by = taker(p);
    b.innerHTML = drinkIcon(p.want) + '<b>' + esc(by ? by + '\'s got it' : nameOf(p.want)) + '</b>' + moodFace(mood);
    b.setAttribute('aria-label', by ? by + ' is making ' + p.name + ' a ' + nameOf(p.want) : nameOf(p.want) + ' for ' + p.name);
    if (by || !open_(p)) return; o.el.classList.add('chose');
    if (!o.swap) { o.swap = document.createElement('button'); o.swap.className = 'chSwap'; o.swap.innerHTML = '<i>Change</i>'; o.swap.addEventListener('click', (e) => { e.stopPropagation(); if (!again(p.id)) open(p.id); }); b.after(o.swap); }
    o.swap.setAttribute('aria-label', 'Change the drink for ' + p.name);
  }
  /* the card stays on the screen near an edge, and its tail stays on them */
  function hold(o, pt) {
    const w = o.el.offsetWidth / 2, x = Math.max(w + 6, Math.min(innerWidth - w - 6, pt.x)), h = o.el.offsetHeight, top = lent.top() + 4, y = Math.max(top + h, pt.y);
    o.bub.style.setProperty('--tail', Math.round(Math.max(18, Math.min(w * 2 - 18, w + pt.x - x))) + 'px'); if (x !== pt.x || y !== pt.y) o.el.style.transform = 'translate(' + Math.round(x) + 'px,' + Math.round(y) + 'px) translate(-50%,-100%)'; pt.x = x; pt.y = y;
  }

  /* ---------------------------------------------------------------- the picker */
  let was = 0, wasAt = 0, on = 0, at = 0, sent = null, over_ = 0, spot = 0, busy = 0;
  const drinks = (p) => S().lab.d.filter(d => cfg().drinks[d.id]).map(d => ({ d, no: R.pickNot(S(), cfg(), d.id) })).sort((a, b) => !!a.no - !!b.no || +b.d.id.slice(1) - +a.d.id.slice(1));   // the newest first. Never by how it fits
  const parts = (d) => cap(d.i.map(([id]) => CONFIG.ingredients[id].name.toLowerCase()).join(', '));
  function open(id) {
    const p = patron(id); if (!p || !open_(p)) return; on = id; at = performance.now(); sent = null; over_ = 0; spot = 0; busy = 0;
    el.innerHTML = '<header>' + face(p.ch.who) + '<p><b>' + esc(p.name) + '</b><q>' + esc(said(p)) + '</q></p><button class="x" aria-label="Close">✕</button></header><div class="l">' + drinks(p).map(({ d, no }) => {
      const D = cfg().drinks[d.id], g = glassFor(cfg(), D), dry = !no && g && S().clean && S().clean[g] <= 0;
      return '<button class="c' + (p.ch.d === d.id ? ' on' : '') + '" data-d="' + d.id + '"' + (no ? ' aria-disabled="true"' : '') + '><i>' + drinkIcon(d.id) + '</i><span><b>' + esc(d.nm) + '</b><em>' + cap(d.t) + '</em><small>' + (no ? no === 'station' ? 'Needs the cocktail station.' : 'You can\'t make this one tonight.' : parts(d)) + '</small>' + (dry ? '<small class="dry">No clean glass right now.</small>' : '') + '</span></button>'; }).join('') + '</div>';
    snap.fill(el); el.classList.add('new'); size(); el.classList.add('on'); el.inert = false; put(true); void el.offsetWidth; el.classList.remove('new'); sound.tick();
    el.querySelector('.l').addEventListener('scroll', fades, { passive: true });
  }
  /* what they said is on the picker too: when it would lie half over their own card, the card steps back */
  let hid = null; const under = (p) => { const b = p && lent.bubOf(p.id), r = b && b.getBoundingClientRect(), w = el.offsetWidth, h = el.offsetHeight, over_ = !!r && r.right > put.x && r.left < put.x + w && r.bottom > put.y && r.top < put.y + h; if (hid && (hid !== b || !over_)) { hid.classList.remove('under'); hid = null; } if (over_ && !hid) { hid = b; b.classList.add('under'); } };
  function close() { if (!on) return; under(null); was = on; wasAt = performance.now(); on = 0; el.classList.remove('on'); el.inert = true; }
  /* the same tap that put it away does not bring it back */
  const again = (id) => was === id && performance.now() - wasAt < 450;
  const fades = () => { const l = el.querySelector('.l'); if (l) l.classList.toggle('more', l.scrollTop + l.clientHeight < l.scrollHeight - 4); };
  /* six at a glance, and the top of the next row when there is one */
  function size() {
    const l = el.querySelector('.l'), c = [...l.children], p = patron(on); l.style.maxHeight = l.style.gridTemplateColumns = el.style.width = ''; if (!c.length) return;
    /* on a screen on its side it goes beside them, so it is no wider than the room there: two across when that is what fits */
    if (p && innerWidth > innerHeight) { spotOf(p); const most = el.offsetWidth, w = Math.max(360, Math.min(most, Math.max(f.x, innerWidth - f.x) - 56)); if (w < most) { el.style.width = Math.floor(w) + 'px'; if (w < most * 0.84) l.style.gridTemplateColumns = '1fr 1fr'; } } const last = c[Math.min(6, c.length) - 1], room = innerHeight - lent.top() - 24 - (el.offsetHeight - l.offsetHeight);
    const h = c.length > 6 ? last.offsetTop + last.offsetHeight - c[0].offsetTop + 24 : l.scrollHeight; if (c.length > 6 || h > room) l.style.maxHeight = Math.min(h, room) + 'px'; fades();
  }
  /* beside them, on whichever side it fits, never over their face. It goes along if the view does */
  const f = {}, q = {};
  const spotOf = (p) => { renderer.where('p' + p.id, p.x, p.y, q); renderer.project(q.x, q.y, 1.2, f); };
  function put(first_) {
    const p = patron(on); if (!p) return; spotOf(p); const w = el.offsetWidth, h = el.offsetHeight, W = innerWidth, H = innerHeight, T = lent.top() + 6, B = H - lent.bottom(), cl = (v, a, b) => Math.max(a, Math.min(Math.max(a, b), v));
    const at_ = [[f.x - w / 2, f.y + 40], [f.x - w / 2, f.y - 60 - h], [f.x + 46, f.y - h / 2], [f.x - 46 - w, f.y - h / 2]].map(([x, y], i) => { const X = cl(x, 8, W - w - 8), Y = cl(y, T, B - h), on_ = f.x > X - 14 && f.x < X + w + 14 && f.y > Y - 26 && f.y < Y + h + 26; return { X, Y, c: (on_ ? 500 : 0) + Math.abs(X - x) * 0.4 + Math.abs(Y - y) + (i === spot ? 0 : 12) }; });
    let k = 0; at_.forEach((a, i) => { if (a.c < at_[k].c) k = i; }); const to = 'translate(' + Math.round(at_[k].X) + 'px,' + Math.round(at_[k].Y) + 'px)';
    if (first_ || spot !== k || !put.x || Math.hypot(put.x - at_[k].X, put.y - at_[k].Y) > 14) { spot = k; put.x = at_[k].X; put.y = at_[k].Y; el.style.transform = to; el.style.transformOrigin = Math.round(cl(f.x - at_[k].X, 0, w)) + 'px ' + Math.round(cl(f.y - at_[k].Y, 0, h)) + 'px'; }
  }
  const tell = (t) => { over_ = performance.now(); sent = null; el.querySelector('.l').outerHTML = '<p class="no" role="status">' + esc(t) + '</p>'; };
  el.addEventListener('pointerdown', (e) => e.stopPropagation());
  el.addEventListener('click', (e) => {
    e.stopPropagation(); const b = e.target.closest('button'); if (!b || !on) return; if (b.classList.contains('x')) { close(); return; }
    /* the second half of a quick double tap on them is not a pick */
    if (performance.now() - at < 260 || sent || over_) return; const p = patron(on); if (!p) return;
    if (b.getAttribute('aria-disabled')) { b.animate([{ translate: 0 }, { translate: '-4px' }, { translate: '4px' }, { translate: 0 }], 180); return; }
    if (p.ch.d === b.dataset.d) { go(p); close(); return; }
    command(S(), 'choice', p.id, b.dataset.d); go(p); sent = { d: b.dataset.d, at: performance.now() }; for (const c of el.querySelectorAll('.c')) c.classList.toggle('on', c === b); sound.ding(); buzz(8);
  });
  const go = (p) => command(S(), 'then', 'p', p.id, null);
  addEventListener('keydown', (e) => {
    if (!on) return; if (e.key === 'Escape') { e.stopImmediatePropagation(); close(); return; }
    const n = /^(?:Digit|Numpad)([1-9])$/.exec(e.code), b = n && el.querySelectorAll('.c')[n[1] - 1]; if (b) { e.stopImmediatePropagation(); e.preventDefault(); b.click(); }
  }, true);
  /* a tap anywhere else puts it away, and does what it does */
  addEventListener('pointerdown', (e) => { if (on && !el.contains(e.target)) close(); }, true);
  addEventListener('resize', () => { if (on) { size(); put(true); } });

  /* ---------------------------------------------------------------- what they made of it */
  const pops = [];
  function answer(f) {
    const p = patron(f.id), k = f.fit, tip = Math.round(f.tip); if (p) {
      const e = document.createElement('div'); e.className = 'chAns f' + k; e.innerHTML = FACES[k] + '<b>' + (k === 2 ? 'Big tip! +' + money(tip) : k ? 'Close!' + (tip ? ' +' + money(tip) : '') : 'No tip') + '</b>'; over.appendChild(e); pops.push({ e, id: f.id, x: f.x, y: f.y, t: performance.now(), at: performance.now(), w: e.offsetWidth, h: e.offsetHeight, k, lit: false, f });
    } else if (f.reg) mate(f);
    if (k === 2) { sound.cheer(); sound.coin(); buzz([10, 40, 10, 40, 18]); } else if (k) sound.ding(); else { sound.oops(); buzz(20); }
  }
  function mate(f) { sound.ding(); toast('<img alt="" src="' + (snap.get(key(f.who)) || '') + '">', WHO[f.who] + ' is a regular now!', 'You got it right ' + C.hits + ' times. ' + first(WHO[f.who]) + ' tips ' + Math.round((C.regular - 1) * 100) + '% more from here on.', 'mate', 4.2); }
  const a = {};
  /* every frame, after the room's chips are placed */
  function frame(clear) {
    const now = performance.now();
    for (let i = pops.length; i--;) {
      const o = pops[i], p = patron(o.id); if (!clear) o.t += now - o.at; o.at = now;   /* behind a pour it waits, so it is never missed */
      const age = now - o.t; if (age > 3000 && !o.bye) { o.bye = true; o.e.classList.add('bye'); if (o.f.reg) mate(o.f); }   /* the face first, then the card where it was */
      if (age > 3300) { o.e.remove(); pops.splice(i, 1); continue; }
      if (p) { renderer.where('p' + p.id, p.x, p.y, q); o.x = q.x; o.y = q.y; } renderer.project(o.x, o.y, 1.95, a); o.e.style.visibility = clear ? '' : 'hidden';
      const x = Math.max(o.w / 2 + 6, Math.min(innerWidth - o.w / 2 - 6, a.x)), y = Math.max(lent.top() + o.h + 6, a.y); o.e.style.transform = 'translate(' + Math.round(x) + 'px,' + Math.round(y) + 'px) translate(-50%,-100%)';
      if (!o.lit) { o.lit = true; if (o.k === 2) { sparkle(over, x, y - o.h * 0.6, 16, 90); setTimeout(() => sparkle(over, x, y - o.h * 0.6, 10, 60), 420); } }
    }
    if (!on) return; const p = patron(on);
    if (over_) { if (now - over_ > 1900 || !clear) close(); return; }
    if (!clear || !p || !asking(p)) { close(); return; }
    if (sent) { if (p.ch.d === sent.d && now - sent.at > 170) close(); else if (now - sent.at > 900) { sent = null; if (taker(p)) tell(taker(p) + ' got there first. ' + nameOf(p.want) + ' is on its way.'); } return; }
    if (taker(p)) { tell(taker(p) + ' got there first. ' + nameOf(p.want) + ' is on its way.'); return; }
    if (now - busy > 200) { busy = now; put(false); }
    under(p);
  }

  /* ---------------------------------------------------------------- the night card: who left it to you, what they got, and how near they are to being a regular */
  const TOLD = ['Not even close. Very nice about it.', 'Close enough.', 'That was the one.'];
  function told(r) {
    const l = r.lab && r.lab.choice; if (!l || !l.length) return '';
    return '<h4 class="chH">Bartender\'s choice</h4>' + l.map(c => '<div class="metRow chRow' + (c.reg ? ' up' : '') + '">' + face(c.who) + '<span><b>' + WHO[c.who] + (c.reg ? ' is a regular now!' : '') + '</b><small>' + esc(nameOf(c.d)) + '. ' + TOLD[c.k] + (c.reg || c.k < 2 ? '' : ' ' + (C.hits - c.hits) + ' more like that and ' + first(WHO[c.who]) + '\'s a regular.') + '</small></span><span class="chHits" aria-label="' + c.hits + ' of ' + C.hits + ' right">' + (c.tip ? '+' + money(c.tip) : '') + '<u>' + Array.from({ length: C.hits }, (_, i) => HEART(i < c.hits)).join('') + '</u></span></div>').join('');
  }
  return {
    keyOf: stageOf, paint, hold, answer, frame, told, close, isOpen: () => on, asks: (p) => asking(p) && p.taken && !p.ch.d,
    /* a tap on somebody: true when it was about picking */
    tap(p) { if (!open_(p) || p.ch.d || inHand(p)) return false; if (!again(p.id)) open(p.id); return true; },
    /* what they asked for is over their head already, so it is not said twice */
    mute: (f) => { const p = f.id && patron(f.id); return !!p && mine(p) && p.taken && p.ch.t && f.text === said(p); }, hushTip: (id) => pops.some(o => o.id === id),
  };
}
