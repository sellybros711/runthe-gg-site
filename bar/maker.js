/* Run The Pub: THE MAKER. The close look a drink is put together in, one pick at a time, and the free test mix that is tasted in the same place. A view of `labpage.js`,
 * which asks for this file the first time "Your drinks" is looked at and lends it all it needs (`lent`). The glass is the pour's own, filled in its real proportions.
 *
 * What can be picked is `openOf` and nothing else. What is nearly open comes from `nextOf`. Neither is worked out here. */
import { late } from './late.js?v=11';
import { command, cashNow, crewStats, glassFor, rackSize, menuOf, lineOpen } from './sim.js?v=142';

const SV = (d) => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>';
/* HOW IT'S MADE: a name, what the hands do, a picture. Never what it goes with: that is learned */
export const TECH = {
  build: ['Build', 'Pour it straight in the glass.', SV('<path d="M7 9h10l-1.200 12H8.200zM12 2v4M12 6l-1.500-1.500M12 6l1.500-1.500M7.500 14h9"/>')],
  shake: ['Shake', 'Hard and loud, with ice.', SV('<path d="M8.500 9h7l-1 12h-5zM9 9l1-4h4l1 4M10.500 5V3h3v2M4 9v5M2 10.500v2M20 9v5M22 10.500v2"/>')],
  stir: ['Stir', 'Slow and quiet, over ice.', SV('<path d="M6 8h12l-1.200 13H7.200zM17 2l-5 12M8.500 14c2 2 5 2 7 0"/>')],
  muddle: ['Muddle', 'Mash the garnish in the glass.', SV('<path d="M6 9h12l-1.200 12H7.200zM12 2v12M9.500 14h5v3h-5z"/>')],
  flame: ['Flame', 'Light the peel. Stand back.', SV('<path d="M12 13c3 0 4.500-1.900 4.500-4.300C16.500 5.500 13.500 5 13 2c-2 1-3 3-2.600 4.700C9.500 6.500 9 6 9 5.300 7.800 6.500 7.500 7.600 7.500 9 7.500 11.500 9.300 13 12 13zM5 17c3 4 11 4 14 0"/>')],
};
/* what a test mix is called, and what whoever tasted it says. `me` is for a pub with nobody on yet */
export const TASTED = {
  great: ['Great together!', ['They had a sip. Then they had yours.', 'Nobody talked for a second. That\'s good.']], good: ['Good together.', ['The glass came back empty.', 'A nod. From this lot, that\'s a lot.']],
  fine: ['It\'s fine.', ['Nobody\'s writing home about it.', 'It\'s wet. It\'s cold. It\'s fine.']], odd: ['Those two clash.', ['Somebody made a face. It hasn\'t gone back yet.', 'It went in the plant. Sorry, plant.']],
  hunch: ['Odd. But wait.', ['It\'s all wrong. So why did they finish it?', 'It shouldn\'t work. They want another.']],
};
const CSS = String.raw`
#mk{position:fixed;inset:0;z-index:11;pointer-events:none;opacity:0;visibility:hidden;color:#fff3df;font-family:Figtree,system-ui,sans-serif}
#mk.on{opacity:1;visibility:visible;transition:opacity .2s}#mk *{box-sizing:border-box}#mk p{margin:0}
#mk button{font-family:inherit;color:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation}
#mkP{position:absolute;left:0;right:0;bottom:0;height:min(58%,540px);pointer-events:auto;display:flex;flex-direction:column;gap:8px;padding:10px 12px calc(var(--sb,0px) + 12px);background:linear-gradient(180deg,rgba(46,30,22,.95),rgba(24,15,11,.98));border-top:1px solid rgba(255,220,170,.2);border-radius:22px 22px 0 0;box-shadow:0 -10px 30px rgba(0,0,0,.45)}
#mkT{position:absolute;left:0;right:0;top:0;padding:calc(var(--st,0px) + 12px) 66px 16px;background:linear-gradient(180deg,rgba(20,10,8,.85),rgba(20,10,8,.55) 70%,transparent);text-align:center;text-shadow:0 2px 8px #000}#mkT b{display:block;font:900 22px/1.15 Fraunces,Georgia,serif}#mkT span{display:block;font-weight:700;font-size:15px;color:#ffe2b0;margin-top:3px;text-wrap:balance}
#mkX{position:absolute;right:12px;top:calc(var(--st,0px) + 10px);width:46px;height:46px;border-radius:50%;border:0;background:rgba(36,22,16,.92);box-shadow:inset 0 0 0 1.5px #e3b468;pointer-events:auto;font-size:22px;font-weight:900}
#mkS{display:flex;gap:5px;flex:none}#mkS button{position:relative;flex:1 1 auto;min-height:44px;min-width:46px;border:0;border-radius:12px;background:rgba(255,243,223,.09);font-weight:800;font-size:13px;padding:5px 2px;color:#f3dfc0;white-space:nowrap;transition:background .15s}#mkS button.on{background:rgba(255,200,110,.24);box-shadow:inset 0 0 0 1.5px #e0b060;color:#ffe2b0}#mkS button.done::after{content:" ✓";color:#8ee6a8}
#mkS button.nw::before{content:"";position:absolute;right:4px;top:4px;width:9px;height:9px;border-radius:50%;background:#ffb43d}
#mkB{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;display:grid;grid-template-columns:repeat(12,minmax(0,1fr));gap:7px;align-content:start;padding:2px}#mkB [data-k]{grid-column:span 3}#mkB .c3{grid-column:span 4}#mkB .c2{grid-column:span 6}
#mkB.turn>*{animation:mkTurn .2s ease-out}@keyframes mkTurn{from{opacity:0;transform:translateX(14px)}}
#mkB p{grid-column:1/-1;margin:2px 2px 0;font-weight:700;font-size:15px;line-height:1.35;color:#f3dfc0}#mkB>h5{grid-column:1/-1;margin:4px 2px 0;font:900 15px Figtree,system-ui,sans-serif;color:#ffd98f}
#mkB.more{-webkit-mask-image:linear-gradient(#000 calc(100% - 44px),rgba(0,0,0,.12));mask-image:linear-gradient(#000 calc(100% - 44px),rgba(0,0,0,.12))}
#mkB button{min-height:var(--rh,70px);min-width:0;border:0;border-radius:13px;background:rgba(255,243,223,.08);box-shadow:inset 0 0 0 1.5px rgba(255,243,223,.14);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;padding:5px 3px;font-weight:800;font-size:13px;line-height:1.1;position:relative;transition:background .12s,transform .12s}
#mkB button:active,#mkS button:active,#mkF .go:active{transform:scale(.97)}
#mkB button svg{width:30px;height:30px;flex:none}#mkB button.on{background:rgba(255,190,90,.25);box-shadow:inset 0 0 0 2px #ffb43d}#mkB button[aria-disabled]{opacity:.45}#mkB button kbd{display:none}
#mkB .mark{position:absolute;right:5px;top:3px;font-style:normal;font-weight:900;font-size:15px}.mark.u{color:#8ee6a8}.mark.d{color:#ff9d8a}
#mkB .new{display:block;font:900 13px/14px Figtree,system-ui,sans-serif;color:#2a1408;background:#ffc45e;border-radius:6px;padding:0 6px;margin-top:1px}
.pp{display:flex;gap:3px;height:14px;align-items:center;margin-top:1px}.pp i{width:5px;height:5px;border-radius:50%;background:rgba(255,243,223,.24)}.pp i.f{background:#ffc45e}
#mkB .warn{color:#ffcf7a}
/* the line over the tiles, with what a level is one tap away */
#mkB .hd{grid-column:1/-1;display:flex;align-items:center;gap:8px;min-height:44px}#mkB .hd p{flex:1}#mkB .hd button{flex:none;flex-direction:row;min-height:44px;padding:0 13px;border-radius:999px;font-size:14px}
/* nearly open: a lock and the way to it */
#mkB .lk{grid-column:span 6;flex-direction:row;justify-content:flex-start;gap:9px;min-height:54px;padding:6px 9px;text-align:left;background:rgba(0,0,0,.24);box-shadow:inset 0 0 0 1.5px rgba(255,243,223,.1);border-radius:13px}
#mkB .lk svg{opacity:.5;filter:grayscale(.7)}#mkB .lk>span,#mkB .wd>span{flex:1;min-width:0}#mkB .lk small,#mkB .wd small{display:block;margin-top:2px;font-weight:600;font-size:13px;line-height:1.2;color:#e6d0ac}#mkB .lk .l{width:16px;height:16px;opacity:.75;filter:none}
/* a tile with words on it */
#mkB .wd{grid-column:span 6;flex-direction:row;justify-content:flex-start;gap:9px;min-height:66px;padding:7px 10px;text-align:left;font-size:15px}#mkB .wd .new{position:absolute;right:6px;top:6px}#mkB .wd .mark{top:5px;right:8px}
/* levels, one to a line */
#mkB .lv{grid-column:1/-1;display:grid;grid-template-columns:30px 1fr auto;gap:2px 10px;align-items:center;min-height:48px;border-bottom:1px solid rgba(255,243,223,.13);font-weight:800;font-size:15px}#mkB .lv svg{width:30px;height:30px;grid-row:1/3}#mkB .lv em{font-style:normal;font-weight:700;font-size:14px;color:#e6d0ac}#mkB .lv u{grid-column:2/4;height:8px;border-radius:4px;background:rgba(255,243,223,.16);overflow:hidden}#mkB .lv s{display:block;height:100%;border-radius:4px;background:#ffc45e}
#mkF{flex:none;display:flex;align-items:center;gap:10px;min-height:52px}#mkF span{flex:1;min-width:0;font-weight:700;font-size:14px;line-height:1.25}#mkF span b{color:#ffd98f}#mkF .go{border:0;padding:0 22px;min-width:150px;transition:transform .12s}
#mk .go{background:linear-gradient(180deg,#ffd27a,#f0a030);color:#2a1408;border:0;text-align:center;font-weight:900;font-size:17px;min-height:52px;border-radius:999px;box-shadow:0 3px 0 #a5661a,0 6px 14px rgba(0,0,0,.35)}#mk .go[aria-disabled]{background:#6a5644;color:#e8d8c0;box-shadow:none;cursor:default}
/* a phone held upright has the height: a short list gets big tiles */
@media (orientation:portrait) and (max-width:699px){#mkB .c2,#mkB .c3,#mkB .c4{min-height:88px;font-size:15px}#mkB .c2 svg,#mkB .c3 svg,#mkB .c4 svg{width:40px;height:40px}#mkB .c4{font-size:14px}}
/* THE TASTE */
#mk.sip #mkS,#mk.sip #mkF{visibility:hidden}#mk.told #mkS{visibility:hidden}#mk.sip #mkB,#mk.told #mkB{align-content:center}
#mkB .say{grid-column:1/-1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;min-height:var(--say,250px);text-align:center;text-wrap:balance}#mkB .say b{font:900 34px/1.08 Fraunces,Georgia,serif;color:#ffe2b0}#mkB .say p{font-size:17px}
#mkB .say.in b{animation:mkPop .42s cubic-bezier(.2,1.5,.4,1)}#mkB .say.in p,#mkB .say.in .prs{animation:mkUp .35s .18s ease-out both}@keyframes mkPop{from{opacity:0;transform:scale(.6)}}@keyframes mkUp{from{opacity:0;transform:translateY(10px)}}
.say .dots{display:flex;gap:9px;height:16px;align-items:center}.say .dots i{width:11px;height:11px;border-radius:50%;background:#ffc45e;animation:mkDot .9s infinite ease-in-out}.say .dots i:nth-child(2){animation-delay:.15s}.say .dots i:nth-child(3){animation-delay:.3s}@keyframes mkDot{0%,70%,100%{opacity:.25;transform:scale(.7)}35%{opacity:1;transform:none}}
.say .prs{display:flex;flex-wrap:wrap;gap:8px;justify-content:center}.say .prs span{display:flex;align-items:center;gap:6px;min-height:40px;padding:4px 12px 4px 8px;border-radius:999px;background:rgba(255,243,223,.1);font-weight:800;font-size:15px}.say .prs svg{width:26px;height:26px}.say .prs .mark{position:static!important}
body.making #top,body.making #decoTabs,body.making #endNight,body.making #goal,body.making #askQ,body.making #chips,body.making #deco,body.making #dogSay{visibility:hidden!important;pointer-events:none!important}
@media (orientation:landscape){
  #mkP{left:auto;top:0;height:auto;width:min(56vw,620px);border-radius:22px 0 0 22px;border-top:0;padding:10px calc(12px + env(safe-area-inset-right,0px)) calc(var(--sb,0px) + 10px) 12px}
  #mkT{right:min(56vw,620px);padding:12px 14px 14px 66px}#mkX{right:auto;left:calc(10px + env(safe-area-inset-left,0px))}
}
@media (orientation:landscape) and (max-height:520px){#mkP{gap:6px}#mkB button{min-height:var(--rh,62px)}#mkB .wd{min-height:58px}#mkF,#mkF .go{min-height:46px}#mkT b{font-size:18px}#mkT span{font-size:13px}#mkB .say{--say:200px;gap:7px}#mkB .say b{font-size:28px}}
@media (min-width:1100px) and (min-height:700px){#mkP{width:min(46vw,680px);padding:26px;gap:16px;justify-content:center}#mkB{flex:none;height:min(60vh,560px);gap:11px;--say:400px}#mkB button{min-height:96px;font-size:16px}#mkB button svg{width:42px;height:42px}#mkB button kbd{display:block;position:absolute;left:7px;top:5px;font:800 15px Figtree,system-ui;color:#e9c98f;border:0;background:none}
  #mkB .hd button{min-height:46px;font-size:16px}#mkB .lk,#mkB .wd{min-height:78px;padding:10px 14px 10px 14px}#mkB .wd{padding-left:28px}#mkB .lk small,#mkB .wd small{font-size:15px}#mkB .wd{font-size:18px}#mkB .new{font-size:15px;line-height:18px}.pp{height:18px}#mkB .mark{top:auto;bottom:5px;right:8px;font-size:18px}.pp i{width:7px;height:7px}#mkB .lv{font-size:17px}#mkB .lv em{font-size:16px}#mkB .say b{font-size:46px}#mkB .say p,.say .prs span{font-size:19px!important}
  #mkS button{font-size:16px;min-height:52px}#mkT{right:min(46vw,680px);padding:44px 90px 24px}#mkT b{font-size:32px}#mkT span{font-size:18px}#mkF span{font-size:17px}#mkB p,#mkB>h5{font-size:17px}#mkX{left:24px;top:24px}#mkB button:hover{background:rgba(255,243,223,.14)}#mkB button.on:hover{background:rgba(255,190,90,.3)}}
/* THE PLAIN CARD: a classic found, until the drawn one is here */
#fnd{position:fixed;inset:0;z-index:14;display:grid;place-items:center;padding:20px;background:rgba(12,6,4,.72);color:#fff3df;font-family:Figtree,system-ui,sans-serif;animation:mkFade .2s}@keyframes mkFade{from{opacity:0}}
#fnd>div{width:min(340px,100%);max-height:100%;overflow:auto;padding:22px 20px 20px;border-radius:22px;text-align:center;background:linear-gradient(180deg,#5a3826,#2c1a11);box-shadow:inset 0 0 0 2px #e0b060,0 14px 40px rgba(0,0,0,.6);animation:mkPop .42s cubic-bezier(.2,1.3,.4,1)}
#fnd .art svg{width:104px;height:104px}#fnd small{display:block;font-weight:800;font-size:15px;color:#ffc45e}#fnd b{display:block;margin:4px 0 8px;font:900 28px/1.1 Fraunces,Georgia,serif;text-wrap:balance}#fnd p{margin:0 0 12px;font-weight:600;font-size:16px;line-height:1.4;text-wrap:balance}#fnd .got{margin:0 0 16px;padding:11px;border-radius:12px;background:rgba(0,0,0,.28);font-weight:800;font-size:16px}
#fnd .go{width:100%;border:0;min-height:52px;border-radius:999px;font:900 17px Figtree,system-ui,sans-serif;color:#2a1408;background:linear-gradient(180deg,#ffd27a,#f0a030);box-shadow:0 3px 0 #a5661a;cursor:pointer}
@media (max-height:520px){#fnd>div{width:min(520px,100%);padding:14px 20px}#fnd .art{float:left;margin-right:16px}#fnd p{margin-bottom:8px}#fnd .got{margin-bottom:10px}}
@media (prefers-reduced-motion:reduce){#mk,#mk *,#fnd,#fnd *{transition:none!important;animation:none!important}}
`;

const LOCK = '<svg class="l" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><rect x="5" y="11" width="14" height="9.500" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';
const HARD = { 2: 'Easy to pour', 3: 'Takes care to pour', 4: 'Tricky to pour' }, WORD = { great: 'Great', good: 'Good', fine: 'Fine', odd: 'Odd' };

export function createMaker(lent) {
  const { $, R, CONFIG, L, money, nm, low, an, ingArt, renderer, sound, tint, STAT, WAY, WAY_ART, GLASS, TRIM, trimArt, recipeLine, lines, nameOf } = lent, O = CONFIG.originals, S = () => lent.S;
  const css = document.createElement('style'); css.textContent = CSS; document.head.appendChild(css);
  const mk = document.createElement('div'); mk.id = 'mk'; mk.setAttribute('role', 'dialog'); mk.setAttribute('aria-label', 'Create your own drink');
  mk.innerHTML = '<div id="mkT"><b></b><span></span></div><button id="mkX" aria-label="Close">✕</button><div id="mkP"><div id="mkS" role="group" aria-label="Steps"></div><div id="mkB"></div><div id="mkF"><span aria-live="polite"></span><button class="go"></button></div></div>';
  document.body.appendChild(mk);
  let making = false, up = false, going = 0, D = null, step = 'spirit', fill = 0, info = false, hint = '', taste = null, hop = 0;
  const nine = () => S().rules > 8, P = () => R.pointsOf(CONFIG, L());

  /* ---------------------------------------------------------------- the draft. `k` is what it is for: a new drink, a No. 2 of `of`, or a test mix */
  const blank = (k) => ({ k, b: null, ids: [], t: null, h: null, g: 'tall', gl: false, r: null, a: null, of: null });
  const NAMES = { spirit: 'Spirit', with: 'Mix-ins', way: 'Flavor', how: 'How', glass: 'Glass', aim: 'Aim' };
  const steps = () => (D.k === 'mix' ? ['spirit', 'with'] : (D.k === 'of' ? [] : ['spirit']).concat('with', D.k === 'of' ? [] : 'way', nine() ? 'how' : [], 'glass', 'aim'));
  const open_ = () => (nine() ? R.openOf(CONFIG, S()) : { spirits: Object.keys(R.SPIRITS), mixins: Object.keys(R.PARTNERS), flavors: Object.keys(R.WAYS), garnish: Object.keys(R.GARNISH), glasses: S().built.cocktails ? R.GLASSES : ['tall'], techniques: [] });
  const most = () => (D.k === 'mix' || S().built.cocktails ? 3 : 2);
  const glassed = () => D.gl || !nine() && !S().built.cocktails, first = () => (D.k === 'of' ? L().d.find(o => o.id === D.of) : null);
  const doneStep = { spirit: () => !!D.b, with: () => D.ids.length > 0 && !sameAs(), way: () => !!D.t, how: () => !!D.h, glass: () => !!D.r && glassed(), aim: () => !!D.a };
  const sameAs = () => { const d = first(); return !!d && d.i.length - 1 === D.ids.length && d.i.slice(1).every(p => D.ids.includes(p[0])); };
  const left = () => steps().find(k => !doneStep[k]());
  const why = () => (D.k === 'mix' ? R.mixNot(S(), CONFIG, D.b, D.ids) : R.whyNot(S(), CONFIG, D.b, D.t, D.ids, glassed() ? D.g : '', D.r, D.a, D.h || undefined, D.of || undefined));
  const parts = () => D && D.b ? R.recipeOf({ b: D.b, i: D.ids, d: [] }) : null;
  const SAY = { spirit: 'Pick a spirit.', partner: 'Pick a mix-in.', way: 'Pick a flavor.', glass: 'Pick a glass.', garnish: 'Pick a garnish.', aim: 'Pick what to aim for.', long: 'No cocktail station yet. Add a juice or a soft drink.', many: 'That\'s too many.', busy: 'Your crew has its hands full.', early: 'You can make one from night ' + O.from + '.', tech: 'Pick how it\'s made.', follow: 'Change a mix-in. Any one will do.', done: 'You\'ve had this one\'s test mix.', shut: 'Not while you\'re open.' };

  /* ---------------------------------------------------------------- NEW: what opened since it was last looked at. Kept in this browser, a pub at a time, and never in the save. A pub looked at for the first time has nothing new in it */
  const KEY = () => 'rtbar.seen.' + lent.pub(), flat = () => { const o = open_(); return Object.keys(o).flatMap(k => o[k].map(i => k + ':' + i)); };
  let seen = null, seenOf = null, fresh = new Set();
  function look() { const k = KEY(); if (seenOf === k) return; seenOf = k; seen = null; try { const v = JSON.parse(localStorage.getItem(k)); if (Array.isArray(v)) seen = new Set(v); } catch (e) {} if (!seen) { seen = new Set(flat()); keep(); } }
  function keep() { try { localStorage.setItem(seenOf, JSON.stringify([...seen])); } catch (e) {} }
  const KINDS = { spirit: ['spirits'], with: ['mixins'], way: ['flavors'], how: ['techniques'], glass: ['glasses', 'garnish'], aim: [] };
  const newIn = (k) => { const o = open_(); return KINDS[k].some(q => o[q].some(i => !seen.has(q + ':' + i))); };
  /* what this step shows has been seen from now on. It keeps its mark until the maker is shut */
  function sight(k) { if (!nine()) return; const o = open_(); let n = 0; for (const q of KINDS[k]) for (const i of o[q]) if (!seen.has(q + ':' + i)) { seen.add(q + ':' + i); fresh.add(q + ':' + i); n++; } if (n) keep(); }

  /* ---------------------------------------------------------------- in and out */
  function open(o = {}) {
    if (making) return; const k = o.mix ? 'mix' : o.of ? 'of' : 'new';
    if (!D || D.k !== k || k === 'mix' || D.of !== (o.of || null)) D = blank(k);
    if (o.of && !D.of) { const d = L().d.find(q => q.id === o.of), can = open_(); D.of = d.id; D.b = d.b; D.t = d.t; D.ids = d.i.slice(1).map(p => p[0]).filter(i => can.mixins.includes(i)).slice(0, most()); if (can.glasses.includes(d.g)) { D.g = d.g; D.gl = true; } D.r = can.garnish.includes(d.r) ? d.r : null; D.a = d.a; D.h = can.techniques.includes(d.h) ? d.h : null; }
    look(); fresh = new Set(); taste = null; info = false; hint = ''; step = D.k === 'of' ? 'with' : 'spirit'; making = true; going = 0; mk.classList.remove('sip', 'told'); mk.setAttribute('aria-label', k === 'mix' ? 'Test mix' : 'Create your own drink'); draw(true); lent.closeShop();
  }
  function shut(done) { clearTimeout(hop); if (taste) clearTimeout(taste.due); making = false; going = 1; if (done || D.k === 'mix') D = null; setTimeout(() => lent.openShop(), lent.calm() ? 60 : 420); }
  const to = (k) => { clearTimeout(hop); if (step === k && !info) return; step = k; info = false; hint = ''; draw(true); };
  /* A PICK MOVES YOU ON, once: the first time a step is filled in. Come back to change your mind and it stays put */
  const onward = () => { const k = left(); if (k && k !== step) { clearTimeout(hop); hop = setTimeout(() => { if (making && !info) to(k); }, lent.calm() ? 60 : 230); } };

  /* ---------------------------------------------------------------- what a step shows */
  const says = (a, b) => { if (!R.knows(L(), a, b)) return ''; const v = R.lineSays(a, b); return tick(v > 1 ? 2 : v); };
  const tick = (v) => '<i class="mark ' + (v > 0 ? 'u' : v < 0 ? 'd' : '') + '" role="img" aria-label="' + (v > 0 ? 'goes well' : v < 0 ? 'clashes' : 'neither') + '">' + (v > 1 ? '✓✓' : v > 0 ? '✓' : v < 0 ? '✕' : '-') + '</i>';
  const pips = (n) => '<span class="pp" role="img" aria-label="Level ' + n + '">' + O.levels.at.map((_, i) => '<i class="' + (i < n ? 'f' : '') + '"></i>').join('') + '</span>';
  const artOf = (x) => ({ spirits: () => ingArt(CONFIG, x.id), mixins: () => ingArt(CONFIG, x.id), flavors: () => WAY_ART[x.id], glasses: () => GLASS[x.id][1], garnish: () => trimArt(x.id), techniques: () => TECH[x.id][2] })[x.kind]();
  const word = (id) => (WAY[id] ? 'the ' + WAY[id] + ' flavor' : nm(id)).toLowerCase();
  /* how to get it, in a few words, and in a sentence once it is tapped */
  const howTo = (x) => (x.how === 'level' ? 'Get ' + word(x.of) + ' to level ' + x.level : x.how === 'classic' ? 'Find a classic' : 'Buy the ' + CONFIG.economy.upgrades[x.of].name.toLowerCase());
  const tell = (x) => { const n = x.need - x.have; return x.how === 'level' ? (WAY[x.of] ? 'The ' + WAY[x.of].toLowerCase() + ' flavor' : nm(x.of)) + ' needs ' + n + ' more point' + (n === 1 ? '' : 's') + '. Every drink you finish with it helps.' : x.how === 'classic' ? 'Try a test mix. Clue: ' + (lent.clue(x.of) || 'it has parts you own.') : 'The ' + CONFIG.economy.upgrades[x.of].name.toLowerCase() + ' brings it. It\'s in Build.'; };
  const near = (...kinds) => (nine() ? R.nextOf(CONFIG, S(), 9).filter(x => kinds.includes(x.kind)).slice(0, 2) : []);
  const nearly = (...kinds) => { const l = near(...kinds); return l.length ? '<h5>Nearly open</h5>' + l.map(x => '<button class="lk" data-lk="' + x.kind + ':' + x.id + '">' + artOf(x) + '<span>' + nameOf(x) + '<small>' + howTo(x) + '</small></span>' + LOCK + '</button>').join('') : ''; };
  /* WHICH WAY OF MAKING IT SUITS THESE, only as far as a drink of your own that was judged has shown it */
  function learned(h) {
    const how = (ids) => R.howOf(ids.map(i => [i])); if (!D.ids.length) return 0;
    for (const d of L().d) { if (d.h !== h || !R.totalOf(d)) continue; const ids = d.i.slice(1).map(p => p[0]), v = R.techOf(h, ids, d.r); if (h === 'muddle' || h === 'flame') { if (v > 0) return D.r === d.r ? 1 : 0; if (how(ids) === how(D.ids) && D.r === d.r) return v; } else if (how(ids) === how(D.ids)) return v; }
    return 0;
  }
  function crewSays() {
    if (!D.b || !D.t || !D.ids.length) return '';
    const w = R.matchOf(D.b, D.t, D.ids).word, s = S(), on = Object.keys(s.hires).filter(k => s.hires[k]), skill = Math.max(0, ...on.map(k => crewStats(CONFIG, s.crew, k).skill || 0));
    return skill >= 7 ? 'The crew says: <b>' + WORD[w] + '</b>. ' : w === 'odd' ? (on.length ? 'The crew shakes its head. <b>Odd.</b> ' : 'Your gut says no. <b>Odd.</b> ') : on.length ? 'The crew nods along. ' : 'It could work. ';
  }
  /* a classic that has not been found is never given away by tapping parts */
  const classic = () => { const c = D.b && D.ids.length && R.classicOf(CONFIG, [D.b, ...D.ids]); return c && (!nine() || !R.classicsOf(CONFIG).includes(c) || (L().cl || []).includes(c)) ? c : null; };
  function levels() {
    const pt = P(), G = O.levels.give, k = KINDS[step][0];
    return '<p>Finish a drink and its parts get a point each. Score ' + G[1][0] + ' and it\'s ' + G[1][1] + '. Score ' + G[2][0] + ' and it\'s ' + G[2][1] + '. A higher level makes every drink with it a little better.</p>' + open_()[k].map(id => levelRow({ kind: k, id }, pt)).join('');
  }
  function levelRow(x, pt) { const have = pt[x.id] || 0, v = R.levelAt(CONFIG, have), at = O.levels.at, top = v === at.length, a = at[v - 1], z = at[v]; return '<div class="lv">' + artOf(x) + '<span>' + nameOf(x) + '</span><em>Level ' + v + (top ? ' · Top' : ' · ' + (z - have) + (z - have === 1 ? ' point' : ' points') + ' to go') + '</em><u><s style="width:' + (top ? 100 : Math.round(100 * (have - a) / (z - a))) + '%"></s></u></div>'; }
  let n = 0;
  /* three or four to a row, and two when there are only two: a short list has no gap at the end of it. `few` is a list short enough for big tiles */
  const cols = (l) => (l.length < 3 ? 'c2' : l.length === 3 || l.length === 5 || l.length === 6 ? 'c3' : l.length < 9 ? 'c4' : '');
  const pick = (attr, art, t, on, off, more = '', cls = '') => '<button data-k ' + attr + ' class="' + cls + (on ? ' on' : '') + '" aria-pressed="' + !!on + '"' + (off ? ' aria-disabled="true"' : '') + '>' + (++n < 10 ? '<kbd>' + n + '</kbd>' : '') + art + '<span>' + t + '</span>' + more + '</button>';
  function body() {
    const o = open_(), pt = nine() ? P() : null, lv = (id) => (pt && D.k !== 'mix' ? pips(R.levelAt(CONFIG, pt[id])) : ''), nw = (k, i, or = '') => (fresh.has(k + ':' + i) ? '<i class="new">New</i>' : or), c = S().built.cocktails; n = 0;
    if (info) return levels();
    const head = (t) => '<div class="hd"><p>' + t + '</p>' + (pt && D.k !== 'mix' ? '<button data-info>Levels</button>' : '') + '</div>';
    if (step === 'spirit') { const cl = D.k === 'mix' && R.mixable(CONFIG, S()).map(lent.clue).filter(Boolean)[0]; return (D.k === 'mix' ? '<p>' + (cl ? 'A clue: ' + cl : 'See what goes with what.') + '</p>' : head('What\'s it made with?')) + o.spirits.map(i => pick('data-b="' + i + '"', ingArt(CONFIG, i), nm(i), D.b === i, false, nw('spirits', i, lv(i)), cols(o.spirits))).join('') + (D.k === 'mix' ? '' : nearly('spirits')); }
    if (step === 'with') { const m = most(), t = m > 2 ? 'Pick one to three.' : 'Pick one or two.'; return (D.k === 'mix' ? '<p>' + t + '</p>' : head(D.k === 'of' ? 'Change at least one.' : t)) + o.mixins.map(i => pick('data-i="' + i + '"', ingArt(CONFIG, i), nm(i), D.ids.includes(i), !D.ids.includes(i) && D.ids.length >= m, nw('mixins', i, lv(i)) + (D.b ? says(D.b, i) : ''), cols(o.mixins))).join('') + (D.k === 'mix' ? '' : nearly('mixins')); }
    if (step === 'way') return head('What should it taste like?') + o.flavors.map(i => pick('data-t="' + i + '"', WAY_ART[i], WAY[i], D.t === i, false, nw('flavors', i, lv(i)) + (D.b ? says(D.b, i) : ''), cols(o.flavors))).join('') + (D.t ? '<p>Loved by ' + R.WAYS[D.t][0].map(x => lent.KIND_WORD[x]).join(' and ') + '.</p>' : '') + nearly('flavors');
    if (step === 'how') return '<p>How\'s it made?</p>' + o.techniques.map(i => { const v = learned(i); return pick('data-h="' + i + '"', TECH[i][2], TECH[i][0] + '<small>' + (v > 0 ? 'Right for these. You\'ve learned that.' : v < 0 ? 'Wrong for these. You\'ve learned that.' : TECH[i][1]) + '</small>', D.h === i, false, (v ? tick(v) : '') + nw('techniques', i), 'wd'); }).join('') + nearly('techniques');
    if (step === 'glass') {
      const M = menuOf(CONFIG, S().layout), rack = glassFor(CONFIG, { kind: 'cocktail', glass: D.g }), sh = glassed() ? lines.filter(l => CONFIG.menu.lines[l] === (c ? 'shaker' : 'rail') && lineOpen(CONFIG, S().built, l)).map(l => CONFIG.drinks[M[l]]).filter(d => d && !d.own && glassFor(CONFIG, d) === rack) : [];
      return (o.glasses.length > 1 ? '<h5>The glass</h5>' + o.glasses.map(g => pick('data-g="' + g + '"', GLASS[g][1], GLASS[g][0], D.gl && D.g === g, false, nw('glasses', g), cols(o.glasses))).join('') : '<p>Rail drinks come in a tall glass.</p>') + '<h5>The garnish</h5>' + o.garnish.map(g => pick('data-r="' + g + '"', trimArt(g), TRIM[g][0], D.r === g, false, nw('garnish', g), cols(o.garnish))).join('')
        + (sh.length ? '<p class="warn">Shares ' + rackSize(CONFIG, S().built, rack, S().glassBuy) + ' glasses with the ' + sh.map(d => d.name).join(' and the ') + '.</p>' : '') + nearly('glasses', 'garnish');
    }
    return '<p>What matters most? Your crew will push it.</p>' + R.STATS.map(a => pick('data-a="' + a + '" style="--c:' + STAT[a][1] + '"', '<span style="color:' + STAT[a][1] + '">' + STAT[a][2] + '</span>', STAT[a][0], D.a === a, false, '', 'c4')).join('') + '<p>Hettie wants comfort. Barnaby wants his money\'s worth. Odette wants beauty. Iggy wants a surprise.</p>';
  }
  function title() {
    const r = parts(), k = D.ids.length + 1, d = first();
    if (D.k === 'mix') return ['Test mix', r ? lent.mixOf(D.b, D.ids) : 'One free try. Pick a spirit.'];
    return [d ? 'No. 2 of ' + lent.esc(d.nm) : D.b ? (D.t ? WAY[D.t] + ' ' + low(D.b) : nm(D.b)) : 'Create your own drink', d && sameAs() ? 'Same ' + low(D.b) + '. Same ' + WAY[D.t].toLowerCase() + ' flavor. Change what goes with it.' : r ? recipeLine(r).replace(/ (?=[\d.]+(,|$))/g, '\u00a0') + (k > 1 ? ' · ' + HARD[k].replace(/ /g, '\u00a0') : '') : 'Pick a spirit to start.'];
  }
  const spell = (k) => (k === 2 ? 'Two' : k === 3 ? 'Three' : k) + ' sessions of work.';
  function draw(turn) {
    if (taste) { drawTaste(); return; }
    const b = $('mkB'), was = b.dataset.s, act = document.activeElement, mine = act && mk.contains(act) ? [...act.attributes].find(a => /^data-(b|i|t|h|g|r|a|step)$/.test(a.name)) : null; if (making) sight(step);
    const [h, s] = title(); $('mkT').querySelector('b').innerHTML = h; $('mkT').querySelector('span').textContent = s;
    $('mkS').innerHTML = steps().map(k => '<button data-step="' + k + '" class="' + (k === step ? 'on ' : '') + (doneStep[k]() ? 'done ' : '') + (k !== step && nine() && newIn(k) ? 'nw' : '') + '" aria-pressed="' + (k === step) + '">' + NAMES[k] + '</button>').join('');
    const top = b.scrollTop, same = was === step + info; b.innerHTML = body(); b.dataset.s = step + info; fitRows(); b.scrollTop = same && !turn ? top : 0; fades();
    if (turn) { b.classList.remove('turn'); void b.offsetWidth; b.classList.add('turn'); }
    if (mine) { const e = mk.querySelector('[' + mine.name + '="' + mine.value + '"]'); if (e) e.focus({ preventScroll: true }); }
    foot();
  }
  function foot() {
    const w = why(), go = $('mkF').querySelector('button'), say = $('mkF').querySelector('span'), here = doneStep[step](), all = !left(), last = D.k === 'mix' ? step === 'with' : all && (!w || w === 'cash'), cost = D.k === 'mix' ? 0 : R.costFor(S(), CONFIG), cl = classic(); let off = false, t = 'Next', act = 'next';
    if (info) { t = 'Got it'; act = 'back'; } else if (last) { act = D.k === 'mix' ? 'taste' : 'start'; t = D.k === 'mix' ? 'Taste it' : cost ? 'Make it · ' + money(cost) : 'Make it. It\'s free!'; off = !!w; } else off = !here && step !== 'glass' || step === 'glass' && !here;
    const price = cost ? money(cost) + ' in all. ' : 'Your first one\'s free. ';
    say.innerHTML = info ? '' : hint || (D.k === 'mix' ? (w && step === 'with' && D.ids.length ? SAY[w] || '' : step === 'with' && !D.ids.length ? SAY.partner : 'It\'s free. One a night.')
      : crewSays() + (cl && (last || step === 'with') ? 'That\'s just ' + an(CONFIG.drinks[cl].name) + '. ' : '') + (last ? (w === 'cash' ? 'You\'re ' + money(cost - cashNow(S())) + ' short.' : spell(R.nightsOf(CONFIG, { i: D.ids }))) : !here ? (step === 'spirit' ? price : '') + (step === 'with' && D.ids.length ? (D.ids.length === most() ? 'Take one out. Put another in.' : SAY.follow) : step === 'glass' && D.gl ? SAY.garnish : SAY[{ spirit: 'spirit', with: 'partner', way: 'way', how: 'tech', glass: 'glass', aim: 'aim' }[step]]) : step === 'with' ? spell(R.nightsOf(CONFIG, { i: D.ids })) : ''));
    go.textContent = t; go.dataset.do = act; if (off) go.setAttribute('aria-disabled', 'true'); else go.removeAttribute('aria-disabled');
  }
  /* THERE IS MORE BELOW: a list that is longer than its place fades out at the bottom, until it is at its end. The mix-ins are always cut half way down a row, so it is plain that they go on */
  const fades = () => { const b = $('mkB'); b.classList.toggle('more', b.scrollTop + b.clientHeight < b.scrollHeight - 4); };
  function fitRows() {
    const b = $('mkB'), one = b.querySelector('[data-k]'); b.style.removeProperty('--rh'); if (step !== 'with' || info || !one || b.scrollHeight <= b.clientHeight + 4) return;
    const all = b.querySelectorAll('[data-k]'), room = b.clientHeight - (one.offsetTop - b.offsetTop), h = one.offsetHeight + 7, k = Math.max(1, Math.floor(room / h - 0.35)); if (Math.ceil(all.length / 4) <= k) return; b.style.setProperty('--rh', Math.max(44, room / (k + 0.5) - 7).toFixed(1) + 'px');
  }
  $('mkB').addEventListener('scroll', fades, { passive: true }); addEventListener('resize', () => { if (making && !taste) { fitRows(); fades(); } });

  /* ---------------------------------------------------------------- THE TASTE: a sip, a held breath, the word */
  const HELD = ['Down it goes.', 'Hang on.', 'Well?'];
  function sip() {
    const s = S(), b = D.b, ids = D.ids.slice(); if (R.mixNot(s, CONFIG, b, ids)) { draw(); return; }
    const was = s.mixed, who = Object.keys(s.hires).filter(k => s.hires[k] && s.crew[k]), one = who.length ? s.crew[who[(s.no + ids.length) % who.length]].name : ''; command(lent.S, 'testmix', b, ids.join('+')); sound.clink();
    taste = { t: 0, was, one, b, ids, m: null }; mk.classList.add('sip'); drawTaste(); const beat = lent.calm() ? 260 : 620;
    const tock = () => { if (!taste || taste.m) return; taste.t++; const m = S().mixed; if (taste.t > 2 && m && m !== taste.was) { word_(m); return; } if (taste.t < 3) { sound.tick(); drawTaste(); } taste.due = setTimeout(tock, taste.t > 2 ? 80 : beat); }; taste.due = setTimeout(tock, beat);
  }
  function word_(m) {
    taste.m = m; mk.classList.remove('sip'); mk.classList.add('told'); drawTaste(); const good = /great|good|classic/.test(m.word); sound[m.word === 'classic' ? 'goal' : good ? 'cheer' : m.word === 'fine' ? 'clink' : m.word === 'hunch' ? 'ding' : 'oops']();
    if (m.word === 'classic') lent.found(m, () => { if (making) shut(true); });
  }
  const pairs = (m) => '<div class="prs">' + m.i.map(i => '<span>' + ingArt(CONFIG, i) + nm(i) + tick(R.lineSays(m.b, i)) + '</span>').join('') + '</div>';
  function drawTaste() {
    const m = taste.m, b = $('mkB'), go = $('mkF').querySelector('button'), say = $('mkF').querySelector('span'), c = m && m.d && CONFIG.drinks[m.d].name; $('mkT').querySelector('b').textContent = 'Test mix'; $('mkT').querySelector('span').textContent = lent.mixOf(taste.b, taste.ids);
    b.style.removeProperty('--rh'); b.classList.remove('turn', 'more');
    if (!m) { b.innerHTML = '<div class="say" role="status"><b>' + (taste.t ? HELD[Math.min(taste.t, HELD.length - 1)] : taste.one ? taste.one + ' takes a sip.' : 'You take a sip.') + '</b><div class="dots"><i></i><i></i><i></i></div></div>'; return; }
    const w = TASTED[m.word], free = lent.free();
    b.innerHTML = '<div class="say in" role="status"><b>' + (m.word === 'classic' ? 'You found the ' + c + '!' : w[0]) + '</b><p>' + (m.word === 'classic' ? 'It goes in your recipe book.' : c ? 'That\'s ' + an(c) + '. ' + ((L().cl || []).includes(m.d) ? 'You know that one.' : 'It\'s been on menus for years.') : w[1][(S().no + m.i.length) % 2]) + '</p>' + pairs(m) + '</div>';
    const use = m.word !== 'classic' && !c && free; say.innerHTML = m.word === 'classic' ? '' : 'It\'s in your notebook. The next free one\'s ' + lent.morning() + '.'; go.textContent = use ? 'Make a drink with it' : 'Done'; go.dataset.do = use ? 'use' : 'done'; go.removeAttribute('aria-disabled'); if (!lent.calm() || use) go.focus({ preventScroll: true });
  }

  /* ---------------------------------------------------------------- taps */
  mk.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b || b.getAttribute('aria-disabled') || !making) return; const q = b.dataset;
    if (b.id === 'mkX') { shut(false); return; }
    if (q.step) { to(q.step); return; }
    if ('info' in q || q.do === 'back') { info = !info; hint = ''; clearTimeout(hop); sound.tick(); draw(true); return; }
    if (q.lk) { const [k, i] = q.lk.split(':'), x = R.nextOf(CONFIG, S(), 9).find(o => o.kind === k && o.id === i); hint = x ? tell(x) : ''; sound.knock(1); foot(); return; }
    if (q.do === 'next') { const all = steps(), k = left(); to(k || all[Math.min(all.length - 1, all.indexOf(step) + 1)]); return; }
    if (q.do === 'taste') { sip(); return; }
    if (q.do === 'done') { shut(true); return; }
    if (q.do === 'use') { const m = taste.m; taste = null; mk.classList.remove('told'); D = blank('new'); D.b = m.b; D.ids = m.i.slice(0, most()); mk.setAttribute('aria-label', 'Create your own drink'); step = ''; to('way'); return; }
    if (q.do === 'start') { if (why()) return; const id = D.k === 'of' ? ':' + D.of : ''; command(lent.S, 'create', 'c', D.b, D.t, D.ids.join('+'), D.g + ':' + D.r + ':' + D.a + (nine() ? ':' + D.h + id : '')); sound.cheer(); shut(true); lent.made(); return; }
    const had = doneStep[step](); hint = '';
    if (q.b) D.b = q.b; else if (q.i) D.ids = D.ids.includes(q.i) ? D.ids.filter(x => x !== q.i) : D.ids.concat(q.i); else if (q.t) D.t = q.t; else if (q.h) D.h = q.h; else if (q.g) { D.g = q.g; D.gl = true; } else if (q.r) D.r = q.r; else if (q.a) D.a = q.a; else return;
    clearTimeout(hop); sound.tick(); draw(); if (step === 'with' ? q.i && D.ids.length === most() && D.k !== 'mix' && doneStep.with() : !had && doneStep[step]()) onward();
  });
  addEventListener('keydown', (e) => { if (!making || !up || document.getElementById('fnd')) return; if (e.key === 'Escape') { shut(false); return; } if (/^[1-9]$/.test(e.key) && !taste && !info) { const b = $('mkB').querySelectorAll('[data-k]')[+e.key - 1]; if (b) b.click(); } });

  /* asked every frame, before the room is drawn: the draft in the glass */
  function ui(dt, out) {
    const shown = renderer.povShown(); if (going && !shown) going = 0;
    const on = making && shown; if (on !== up) { up = on; mk.classList.toggle('on', on); document.body.classList.toggle('making', on); if (on) { frame(); fitRows(); fades(); } } else if (on) frame();
    if (making || going) {
      const T = D && D.k === 'mix', r = parts() || [['vodka', 3]], sum = r.reduce((n, q) => n + q[1], 0), full = CONFIG.recipe.line * CONFIG.pour.full, want = D && D.b ? full * Math.min(1, 0.4 + 0.2 * D.ids.length + (D.ids.length ? 0.2 : 0)) * (taste ? 1 - 0.16 * Math.min(3, taste.t + 1) : 1) : 0;
      fill = lent.calm() ? want : fill + (want - fill) * Math.min(1, dt * 5); const g = !D ? 'rocks' : T ? (D.ids.length && !R.isLong(D.ids) ? 'rocks' : 'tall') : D.g;
      CONFIG.drinks.h0 = { name: 'h0' + g, recipe: r, how: R.howOf(r), glass: g, kind: 'cocktail', color: tint(r), own: 1, line: 'none', price: 0 };
      out.mix = { d: 'h0', key: g, parts: r.map(([i, n]) => [i, fill * n / sum]), fill, trim: D && !T && D.r, going: !making };
    } else if (CONFIG.drinks.h0) { delete CONFIG.drinks.h0; fill = 0; }
  }
  function frame() { const r = $('mkP').getBoundingClientRect(), W = innerWidth, H = innerHeight, t = $('mkT').getBoundingClientRect(); if (r.left > W * 0.2) renderer.povFrame([0, Math.min(0.3, t.bottom / H), r.left / W, 0.97, 1]); else renderer.povFrame([0, t.bottom / H, 1, r.top / H, 1]); }

  /* ---------------------------------------------------------------- the plain card, until the drawn one is here */
  function card({ art, small, head, line, got }, then) {
    const was = document.activeElement, e = document.createElement('div'); e.id = 'fnd'; e.setAttribute('role', 'dialog'); e.setAttribute('aria-label', head); e.innerHTML = '<div><div class="art">' + art + '</div><small>' + small + '</small><b>' + head + '</b><p>' + line + '</p>' + (got ? '<div class="got">' + got + '</div>' : '') + '<button class="go">Nice!</button></div>';
    document.body.appendChild(e); const go = e.querySelector('button'); go.focus({ preventScroll: true }); go.addEventListener('click', () => { e.remove(); if (was && was.isConnected) was.focus({ preventScroll: true }); then(); });
  }
  return { open, ui, card, artOf, levelRow, howTo, making: () => making || !!going, up: () => up, tasting: () => !!taste, draft: () => D, news: () => { look(); return nine() && ['spirit', 'with', 'way', 'how', 'glass'].some(newIn); },
    close() { clearTimeout(hop); if (taste) clearTimeout(taste.due); taste = null; if (making || going) { making = false; going = 0; up = false; mk.classList.remove('on', 'sip', 'told'); document.body.classList.remove('making'); } const f = document.getElementById('fnd'); if (f) f.remove(); D = null; } };
}
