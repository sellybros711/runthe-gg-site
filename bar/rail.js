/* Run The Pub: THE STATION BUTTONS, for anyone who would rather have them (the menu's "Station buttons" switch, off unless you turn it on).
 *
 * The room itself is what you tap now (touch.js). This is the bar of buttons that came before it, as it was: one a station, the glasses over the tray,
 * Have one in its corner and the goal line always up. Nothing loads this file until the switch is on, and it is on the page before the pub is then. */
const CSS = `
#rail{position:fixed;right:8px;top:calc(var(--st) + 74px);z-index:5;display:flex;flex-direction:column;gap:5px;max-height:calc(100% - var(--st) - 170px);flex-wrap:wrap;align-content:flex-start}
body.pov #rail,body.after #rail,body.home #rail,body.decorating #rail,body.carded #rail{display:none}
.tile:active{transform:scale(.95);filter:brightness(1.12)}
.tile{position:relative;pointer-events:auto;border:0;width:52px;height:50px;border-radius:14px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;padding:0;
  font:800 9.5px system-ui,sans-serif;letter-spacing:.02em;transition:opacity .2s,box-shadow .2s;will-change:transform}
.tile svg{width:22px;height:22px}
.tile .badge{position:absolute;right:-6px;top:-6px;font-style:normal;font:900 10px system-ui,sans-serif;background:var(--glass2);border-radius:999px;padding:2px 5px;display:none}
.tile .badge:not(:empty){display:block}
.tile .badge.up{background:var(--ok);color:#10301c}
.tile small.sub,.tile .fn{display:none}
/* THE CONTROLS (the owner, 2026-12-03: "I don't think it's clear to the users that the buttons on the right side
   of the screen are the actual like controls"). A phone gets a labeled dock along the bottom, above the goal
   line, in reach of a thumb. The tile the goal line points at pulses. */
#railHead{display:none;pointer-events:none;font:900 10.5px system-ui,sans-serif;letter-spacing:.12em;text-transform:uppercase;color:var(--amber2)}
@media (max-width:699px){
  #rail{left:8px;right:8px;top:auto;bottom:calc(var(--sb) + 64px);max-height:none;flex-direction:row;flex-wrap:nowrap;gap:6px;overflow-x:auto;scrollbar-width:none;
    padding:22px 8px 8px;border-radius:20px;background:rgba(20,12,9,.72);box-shadow:inset 0 0 0 1px rgba(255,230,190,.1);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px)}
  #rail::-webkit-scrollbar{display:none}
  body.early #rail{bottom:calc(var(--sb) + var(--dock) + 64px)}
  #railHead{display:block;position:absolute;left:14px;top:6px}
  .tile{flex:1 0 54px;max-width:78px;height:50px;font-size:10.5px;gap:1px}
  .tile svg{width:22px;height:22px}
}
.tile.hot{animation:tileCall 1.1s ease-in-out infinite}
@keyframes tileCall{0%,100%{box-shadow:0 0 0 3px var(--amber),var(--lift)}50%{box-shadow:0 0 0 6px rgba(255,191,92,.45),var(--lift)}}
@media (prefers-reduced-motion:reduce){.tile.hot{animation:none}}
/* THE RAIL BY SCREEN. A phone keeps the compact column above. A wider window grows the tiles with it; a wide
   desktop turns the rail into a side panel of rows: a big icon, the station's name and its price. */
@media (min-width:700px){
  #rail{right:clamp(10px,1.2vw,22px);gap:clamp(6px,.6vw,10px);top:calc(var(--st) + 82px)}
  .tile{width:clamp(60px,6.2vw,84px);height:clamp(58px,5.8vw,80px);border-radius:clamp(14px,1.4vw,20px);font-size:clamp(10.5px,1vw,13px);gap:3px}
  .tile svg{width:clamp(24px,2.4vw,32px);height:clamp(24px,2.4vw,32px)}
  #railHead{display:block;text-align:center;font-size:9.5px;letter-spacing:.08em}
}
@media (min-width:1100px){
  #rail{flex-wrap:nowrap;max-height:calc(100% - var(--st) - 190px);overflow-y:auto;overscroll-behavior:contain;padding:10px;border-radius:24px;background:rgba(20,12,9,.55);box-shadow:inset 0 0 0 1px rgba(255,230,190,.08);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);scrollbar-width:thin}
  .tile{width:clamp(200px,14.5vw,260px);height:clamp(56px,4.4vw,72px);flex:none;flex-direction:row;justify-content:flex-start;gap:clamp(10px,.9vw,14px);padding:0 clamp(12px,1vw,16px);font-size:clamp(14px,1.05vw,17px);letter-spacing:0;text-align:left}
  .tile svg{width:clamp(30px,2.4vw,38px);height:clamp(30px,2.4vw,38px);flex:none}
  .tile .nm{display:none}
  .tile .fn{display:block;flex:1;min-width:0;line-height:1.15;overflow:hidden;max-height:2.4em}
  .tile small.sub{display:block;font:800 clamp(12px,.9vw,14px) system-ui,sans-serif;color:var(--amber2);flex:none}
  .tile .badge{right:-4px;top:-4px}
  #railHead{display:block;padding:2px 6px 4px}
}
.tile.hot{box-shadow:0 0 0 3px var(--amber),var(--lift)}
.tile.off{opacity:.35}
@media (max-width:699px){
  body.stations #tray{bottom:calc(var(--sb) + 154px);--ts:33px}
  body.stations #meBtn{bottom:calc(var(--sb) + 242px)}
  body.stations .edgechip{bottom:calc(var(--sb) + 300px)}body.stations .edgechip.r{right:8px;bottom:calc(var(--sb) + 158px)}body.stations.crewed .edgechip.r{bottom:calc(var(--sb) + 266px)}
  body.stations #crew{bottom:calc(var(--sb) + 156px)}
}
@media (orientation:landscape) and (max-height:520px){
  #rail{left:auto;right:max(6px,env(safe-area-inset-right));top:calc(var(--st) + 50px);bottom:auto;max-height:calc(100% - var(--st) - 58px);flex-direction:column;flex-wrap:wrap-reverse;align-content:flex-start;gap:4px;
    overflow:visible;padding:0;border-radius:0;background:none;box-shadow:none;backdrop-filter:none;-webkit-backdrop-filter:none}
  body.early #rail{right:calc(var(--side) + 6px)}
  #railHead{display:none}
  .tile{flex:none;width:50px;max-width:none;height:42px;border-radius:12px;flex-direction:column;justify-content:center;gap:1px;padding:0;font-size:9px;text-align:center}
  .tile svg{width:20px;height:20px}
  .tile .fn,.tile small.sub{display:none}
  .tile .nm{display:block}
}
.tile small.sub{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}
@media (min-width:900px) and (min-height:521px){
  #rail{top:calc(var(--st) + 94px)}
  #railHead{font-size:var(--t1);letter-spacing:.05em}
  .tile{font-size:15px}
  .tile .badge{font-size:15px;padding:2px 8px}
}
@media (min-width:1100px) and (min-height:521px){
  .tile{width:clamp(226px,16.4vw,310px);font-size:var(--t3)}
  /* what a station pours goes to a second line if it has to: every drink is read whole */
  .tile{height:auto;min-height:clamp(56px,4.4vw,72px);padding-top:5px;padding-bottom:5px}.tile .fn{max-height:none}
  .tile small.sub{font-size:var(--t1);white-space:normal;overflow:visible}
}
body:not(.stations) #rail{display:none}
/* what the switch brings back with it */
body.stations #rack{display:flex}body.stations #rack:empty{display:none}
body.stations #bell{display:grid}
`;
export function createRail(lent) {
  const { $, CONFIG, GROUPS, ICON, stationArt, drinkIcon, groupLines, stationOpen, act, now } = lent;
  { const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st); }
  const rail = $('rail'), tiles = {}, RAIL = ['ice', 'wash', 'pass', 'taps', 'cocktails', 'shots', 'rail', 'sink', 'shelf', 'fridge', 'phone', 'sign'];
  for (const id of RAIL) {
    const b = document.createElement('button');
    b.className = 'tile glass';
    b.addEventListener('click', (e) => { e.stopPropagation(); act(id); });
    rail.appendChild(b); tiles[id] = b;
  }
  /* a tile says what its station pours tonight: the menu can change between nights */
  function label(map) {
    for (const id in tiles) {
      const b = tiles[id], G = GROUPS[id], s = map.stations[id];
      const drinks = G ? groupLines(lent.ctx, id).map(l => CONFIG.drinks[map.stations[l].drink]) : [];
      const label = G ? G.name : s.label, key = id + drinks.map(D => D.name).join();
      if (b.dataset.key === key) continue;
      b.dataset.key = key;
      b.setAttribute('aria-label', label);
      const icon = G ? stationArt(id) : id === 'ice' ? ICON.ice() : id === 'wash' ? ICON.washer() : id === 'phone' ? ICON.phone() : id === 'sign' ? ICON.sign() : id === 'pass' ? ICON.kitchen() : drinkIcon(s.drink);
      /* a phone shows the station's name; the side panel on a wide screen also says what it pours */
      const short = id === 'wash' ? 'Washer' : label;
      const sub = G ? '<small class="sub">' + drinks.map(D => (D.short || D.name).replace(/ /g, '\u00a0')).join(' · ') + '</small>' : '';
      b.innerHTML = icon + '<span class="nm">' + short + '</span><span class="fn">' + label + sub + '</span><i class="badge"></i>';
    }
  }
  /* each frame: which are up, which one is the next step, and the same counts the room shows (`now`, touch.js) */
  function draw(g, pov, phase) {
    const service = phase === 'service' || phase === 'last' || phase === 'closing', W = now();
    for (const id in tiles) {
      const t = tiles[id], G = GROUPS[id], show = !pov && (G ? groupLines(lent.ctx, id).length > 0 : stationOpen(lent.ctx, id)) && (phase === 'open' ? (id === 'ice' || id === 'sign') : service && id !== 'ice' && id !== 'sign');
      t.style.display = show ? '' : 'none'; if (!show) continue;
      t.classList.toggle('hot', g.k === 'st' && (g.id === id || (!!G && G.lines.includes(g.id))));
      const w = W[id], bd = t.querySelector('.badge'), n = w ? w.n : ''; if (bd.textContent !== n) bd.textContent = n; bd.classList.toggle('up', !!w && (!!G || !!w.up));
    }
  }
  return { label, draw, button: (id) => tiles[id] };
}
