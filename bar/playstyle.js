/* Run The Pub: the night's half of the styles: the HUD, the chips over the room, the cards, the pour and the shop. The home does not need them, so
 * they are not in the page: `play.js` puts them in, after the page's own, as it arrives. They are a script and not a .css file so that they carry
 * a ?v= like everything else here (`scripts/check-cachebust.mjs` knows scripts). Read after index.html's, so at the same strength these win. */
export const PLAY_CSS = String.raw`
.glass{background:var(--glass);-webkit-backdrop-filter:blur(12px) saturate(1.2);backdrop-filter:blur(12px) saturate(1.2);box-shadow:var(--edge),var(--lift)}

/* the top bar: night and clock, tonight's take toward the goal, stars, the menu */
/* THE TOP BAR is pub fittings, not app pills (the owner, 2026-12-07: "much more on theme with the game and look a lot
   less generic"). A brass rail runs across the top and walnut plaques hang from it: the pub clock with real hands, the
   night's take as a pint that fills to the goal, the stars on a brass medal, and a round brass menu button. */
#top{position:fixed;top:0;left:0;right:0;z-index:6;padding:calc(var(--st) + 15px) 10px 0;display:flex;gap:6px;align-items:flex-start;pointer-events:none;font-family:Figtree,system-ui,sans-serif}
#top::before{content:"";position:absolute;left:0;right:0;top:calc(var(--st) + 4px);height:4px;background:linear-gradient(180deg,#f8dea2,#c8923f 55%,#74501f);box-shadow:0 2px 5px rgba(0,0,0,.55)}
.wood{background:repeating-linear-gradient(93deg,rgba(0,0,0,0) 0 6px,rgba(0,0,0,.08) 6px 7px,rgba(0,0,0,0) 7px 15px,rgba(255,220,170,.04) 15px 16px),linear-gradient(180deg,#66422b,#3a2217);
  box-shadow:inset 0 0 0 1.5px #e3b468,inset 0 0 0 3px rgba(26,14,8,.7),inset 0 6px 7px rgba(255,220,170,.09),0 5px 12px rgba(0,0,0,.5)}
.plq{position:relative;border-radius:9px;padding:5px 9px 6px;min-height:46px;display:flex;align-items:center;gap:6px;min-width:0}
.plq::before,.plq::after{content:"";position:absolute;top:-9px;width:2px;height:10px;border-radius:1px;background:linear-gradient(90deg,#f4d594,#9c6c2a)}
.plq::before{left:13px}.plq::after{right:13px}
.plq>span{display:flex;flex-direction:column;min-width:0}
.plq small{font:800 9.5px Figtree,system-ui,sans-serif;color:#e9c98f;text-transform:uppercase;letter-spacing:.05em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.plq b{font:900 19px/1.08 Fraunces,Georgia,serif;color:#fff3df;font-variant-numeric:tabular-nums lining-nums;display:flex;align-items:center;gap:4px;white-space:nowrap;text-shadow:0 1px 0 #24130a}
#nightLabel u{display:none}
#clock i{font:900 .55em Figtree,system-ui,sans-serif;font-style:normal;letter-spacing:.04em;color:#e9c98f;align-self:flex-end;margin:0 0 .22em -1px}
@media (max-width:440px){.plq b{font-size:18px}.plq{padding:5px 8px 6px;gap:5px}#top{gap:5px;padding-left:8px;padding-right:8px}}
/* a big sum on a small screen: the plaques give up a picture at a time, never a word (fitTop in play.js) */
#starPlq{flex:none}#top[data-fit~="1"] #dial,#top[data-fit~="2"] .star,#top[data-fit~="3"] #goalBar{display:none}#top[data-fit~="4"] .plq{padding-left:6px;padding-right:6px}#top[data-fit~="4"] .plq b{font-size:16px}
.crow{display:flex;flex-wrap:wrap;gap:6px}
#dial{flex:none;position:relative;font-size:30px;width:1em;height:1em;border-radius:50%;background:radial-gradient(circle at 50% 38%,#fffaf0,#ead9b4);box-shadow:0 0 0 2px #e3b468,0 0 0 3.5px #6f4c1e,inset 0 1px 3px rgba(0,0,0,.4)}
#dial::before{content:"";position:absolute;left:50%;top:.07em;width:.06em;height:.1em;margin-left:-.03em;background:#7a5a36;box-shadow:0 .76em #7a5a36,-.38em .38em #7a5a36,.38em .38em #7a5a36}
#dial::after{content:"";position:absolute;left:50%;top:50%;width:.14em;height:.14em;margin:-.07em;border-radius:50%;background:#b8822f}
#dial i{position:absolute;left:50%;bottom:50%;width:.07em;margin-left:-.035em;border-radius:.04em;background:#2a170c;transform-origin:50% 100%;transform:rotate(var(--a,0deg))}
#dial .hh{height:.26em}#dial .mh{height:.4em;width:.05em;margin-left:-.025em}
#takePill{flex:1}
#take{display:inline-block;transition:transform .2s}
#take.bump{transform:scale(1.14);color:var(--ok)}
#goalOf{color:#ffd98f}
#goalBar{flex:none;display:block;width:22px;height:33px;padding:0 2px 2.5px;background:#f6e9cc;clip-path:polygon(0 0,100% 0,85% 100%,15% 100%)}
#goalBar .gin{display:block;position:relative;width:100%;height:100%;background:#22130b;clip-path:polygon(0 0,100% 0,84% 100%,16% 100%);overflow:hidden}
#goalFill{position:absolute;left:0;right:0;bottom:0;height:0;background:linear-gradient(180deg,#ffd978,#f2a431 55%,#d9831c);transition:height .5s cubic-bezier(.3,.8,.3,1)}
#goalFill::before{content:"";position:absolute;left:0;right:0;top:0;height:5px;background:#fff8e8;border-radius:0 0 4px 4px}
#takePill:has(.met){box-shadow:inset 0 0 0 1.5px #8ee6a8,inset 0 0 0 3px rgba(26,14,8,.7),0 0 12px rgba(95,211,138,.45),0 5px 12px rgba(0,0,0,.5)}
#takePill:has(.met) #goalOf{color:var(--ok)}
.star{flex:none;width:21px;height:21px;border-radius:50%;display:flex;align-items:center;justify-content:center;font:900 13px/1 system-ui,sans-serif;color:#4a2c0c;background:radial-gradient(circle at 50% 30%,#ffe9b0,#e0a63f 60%,#a8742e);box-shadow:inset 0 1px 0 rgba(255,255,255,.6),0 1px 2px rgba(0,0,0,.5);text-shadow:none}
#menuBtn{pointer-events:auto;flex:none;border:0;width:46px;height:46px;border-radius:50%;display:flex;align-items:center;justify-content:center;padding:0;color:#fff3df;
  background:radial-gradient(circle at 50% 30%,#7a4f35,#3d2418 72%);box-shadow:0 0 0 2px #e3b468,0 0 0 3.5px #6f4c1e,inset 0 2px 0 rgba(255,255,255,.18),0 5px 12px rgba(0,0,0,.5)}
#menuBtn svg{width:22px;height:22px}
@media (min-width:700px){#takePill{flex:0 1 auto;padding-right:14px}#starPlq{margin-left:auto}}
@media (min-width:1100px) and (min-height:640px){
  #top{padding:calc(var(--st) + 17px) 16px 0;gap:10px}
  .plq{min-height:56px;padding:7px 14px 8px;gap:9px;border-radius:11px}.plq small{font-size:11px}.plq b{font-size:24px}
  #dial{font-size:38px}#goalBar{width:27px;height:40px}.star{width:26px;height:26px;font-size:16px}#menuBtn{width:56px;height:56px}#menuBtn svg{width:26px;height:26px}
}

/* the overlays that ride on the 3D room: station tiles, patrons' bubbles, floats */
#over{position:fixed;inset:0;z-index:4;pointer-events:none}
#dip{position:fixed;inset:0;z-index:4;pointer-events:none;background:radial-gradient(ellipse at 50% 45%,#2a160c,#120906 75%);opacity:0;transition:opacity .3s ease-out}#dip.on{opacity:1;transition:opacity .19s ease-in}
@media (max-width:699px){#dumpBtn{width:44px;height:44px}
  /* the words, when they come on a quiet night, stand over the tray and your crew and not behind them */
  body.quiet:not(.trayaway) #goal{bottom:calc(var(--sb) + 90px)}body.quiet.crewed #goal{bottom:calc(var(--sb) + 130px)}body.quiet:not(.trayaway) .edgechip.l{bottom:calc(var(--sb) + 182px)}}
#rail{display:none}   /* the old bar of buttons has its own file (rail.js), and is only here when the menu's switch asks for it */
#nightLabel.hh{color:var(--amber2)}
.pat{position:absolute;left:0;top:0;display:flex;align-items:center;gap:4px;will-change:transform}
.pat.urgent{z-index:2}
.pat.up{flex-direction:column}
/* A BUBBLE is smaller than its tap (the owner, 2026-12-08: "make the scale of everything smaller ... and also space it
   out more so it doesn't feel overwhelming"). The button is still 44 px for a thumb. What is drawn is the chip inside
   it, 34 px, so two guests side by side no longer cover each other. */
.bub{pointer-events:auto;min-height:44px;min-width:44px;border:0;background:none;box-shadow:none;-webkit-backdrop-filter:none;backdrop-filter:none;padding:8px 14px 8px 11px;display:flex;align-items:center;gap:4px;font:850 12px system-ui,sans-serif;position:relative;white-space:nowrap;isolation:isolate}
.bub::before{content:"";position:absolute;inset:5px;border-radius:12px;background:conic-gradient(var(--ring,var(--ok)) calc(var(--p,1) * 360deg),rgba(255,255,255,.12) 0);box-shadow:var(--lift);z-index:-2}
.bub::after{content:"";position:absolute;inset:7.5px;border-radius:9.5px;background:var(--glass2);z-index:-1}
.bub svg{width:20px;height:20px;flex:none}
.bub i{display:block;font-style:normal;font-size:10px;color:var(--ink2);font-weight:800;margin-top:-1px}
.bub span{display:flex;flex-direction:column;line-height:1.1}
.bub.mess.paid{--ring:var(--amber);color:#ffe08a}
.bub svg.mood{position:absolute;left:-4px;top:-4px;width:23px;height:23px;filter:drop-shadow(0 1px 2px rgba(0,0,0,.55))}.bub svg.mood.m3{animation:fume .5s ease-in-out infinite}@keyframes fume{50%{translate:0 -1.5px}}@media (prefers-reduced-motion:reduce){.bub svg.mood.m3{animation:none}}
#lineChip{display:flex;align-items:center;gap:5px}#lineChip svg.mood{width:15px;height:15px;flex:none}
.bub.ride{--ring:#7ab8ff;animation:beat 1.2s ease-in-out infinite}
.bub.wave svg:not(.mood){transform-origin:50% 90%;animation:wave 1.1s ease-in-out infinite}@keyframes wave{0%,100%{transform:rotate(-12deg)}50%{transform:rotate(14deg)}}@media (prefers-reduced-motion:reduce){.bub.wave svg:not(.mood){animation:none}}
/* the Clear chip is placed by its transform every frame, so the transform never animates (it used to fly in from the corner) */
.bub.mess{--ring:rgba(255,230,190,.35);padding:8px 13px 8px 11px;font-size:11px;position:absolute;left:0;top:0;transition:filter .09s}.bub.mess svg{width:17px;height:17px}.bub.mess.theirs{opacity:.55}
.bub.hot{animation:beat 1.2s ease-in-out infinite}
@keyframes beat{50%{transform:scale(1.08)}}.bub.mess.hot{animation:none}.bub.mess.hot::before,.bub.mess.hot::after,.bub.mess.hot>*{animation:beat 1.2s ease-in-out infinite}
.bub.solo{padding:8px;justify-content:center}
.pat.quiet .tag{display:none}
/* a piece's level, after hours: a brass star and a number, in the tier's colour */
.bub.lv.hot{animation:none}.bub.lv.hot::before,.bub.lv.hot::after,.bub.lv.hot>*{animation:beat 1.2s ease-in-out infinite}
.bub.lv{position:absolute;left:0;top:0;padding:8px 10px;gap:2px;justify-content:center;color:var(--ring);font:900 13px Figtree,system-ui,sans-serif;transition:filter .09s}
.bub.lv svg{width:15px;height:15px}.bub.lv b{color:#fff3df}
.bub.lv.hot::before{box-shadow:0 0 0 2px #fff3df,var(--lift)}
.lvRow{display:flex;align-items:center;gap:10px;margin:4px 0 10px}
.lvRow span{flex:1;display:flex;flex-direction:column;gap:1px;padding:10px 12px;border-radius:14px;background:rgba(0,0,0,.22);min-width:0}
.lvRow span.nx{background:rgba(255,200,110,.13);box-shadow:inset 0 0 0 1.5px rgba(255,200,110,.45)}
.lvRow small{font:800 10px Figtree,system-ui,sans-serif;letter-spacing:.09em;text-transform:uppercase;color:var(--ink2)}
.lvRow b{font:900 17px Figtree,system-ui,sans-serif}.lvRow i{font-style:normal;font-size:12px;color:var(--ink2)}.lvRow em{font-style:normal;font:800 12px Figtree,system-ui,sans-serif;color:var(--ok)}
.lvRow u{flex:none;width:0;height:0;border:7px solid transparent;border-left-color:var(--amber);text-decoration:none}
.bub.tbl{position:absolute;left:0;top:0;padding:8px 11px;gap:6px;justify-content:center;transition:filter .09s}
.bub.tbl .dk{flex-direction:row;align-items:center;gap:1px;font:900 12px Figtree,system-ui,sans-serif}.bub.tbl .dk b{font-weight:900}
.bub.tbl.hot{animation:none}.bub.tbl.hot::before,.bub.tbl.hot::after,.bub.tbl.hot>*{animation:beat 1.2s ease-in-out infinite}
.tag{pointer-events:auto;border:0;border-radius:999px;padding:2px 8px 2px 6px;font:850 10px system-ui,sans-serif;display:flex;align-items:center;gap:4px;min-height:22px;background:var(--glass2);box-shadow:var(--lift);white-space:nowrap}
.pat.mini .tag{display:none}
/* who is asking, for one of the cast: their own small picture on the corner */
.bub i.prop{position:absolute;right:-9px;top:-11px;width:25px;height:25px;border-radius:50%;background:#2a1a12;box-shadow:0 0 0 1.5px #ffcf6b,0 2px 5px rgba(0,0,0,.5);display:grid;place-items:center}.bub i.prop svg{width:19px;height:19px;animation:none!important}
.pat.mini .bub{padding:8px;min-width:44px;justify-content:center}
.pat.mini .bub span{display:none}
.edgechip{position:fixed;top:auto;bottom:calc(var(--sb) + 132px);z-index:6;border:0;min-height:44px;padding:0 14px;border-radius:16px;font:850 14px system-ui,sans-serif;color:var(--ink)}
.edgechip.l{left:8px}
.edgechip.r{right:8px}body.crewed .edgechip.r{bottom:calc(var(--sb) + 172px)}
.edgechip.hot{animation:wayGlow 1.4s ease-in-out infinite}
body.pov .edgechip,body.after .edgechip{display:none!important}
.tag::before{content:"";width:9px;height:9px;border-radius:50%;background:var(--c,#8a7d70);flex:none}
.tag em{font-style:normal;text-transform:uppercase;letter-spacing:.04em;font-size:10px;color:var(--c)}
.float{position:absolute;left:0;top:0;pointer-events:none;font:850 14px/1.2 system-ui,sans-serif;color:#fff;white-space:nowrap;padding:4px 10px;border-radius:999px;background:rgba(24,14,10,.86);border:1px solid rgba(255,230,190,.14);box-shadow:0 4px 14px rgba(0,0,0,.4);animation:rise 1.6s cubic-bezier(.2,.8,.3,1) forwards}
.float.say{font-size:13px;font-weight:800;background:#fff3df;color:#2a1a12;border-color:transparent;border-radius:12px;padding:5px 9px;width:max-content;max-width:calc(100vw - 12px);box-sizing:border-box;white-space:normal;z-index:13;box-shadow:none;filter:drop-shadow(0 3px 5px rgba(0,0,0,.45));animation:said 2.4s linear forwards}.float.say{will-change:transform}@media (max-width:699px),(max-height:520px){.float.say{max-width:min(182px,calc(50vw - 11px));text-wrap:balance}}.float.say i{position:absolute;z-index:-1;left:-1px;top:-1px;width:20px;height:100px;background:inherit;clip-path:polygon(0 0,100% 0,50% 100%);transform-origin:50% 0;transform:scale(0)}@keyframes hush{to{opacity:0}}@keyframes said{0%,100%{opacity:0}5%,90%{opacity:1}}   /* over every chip, name and coin in the room, and it goes where its guest goes (stepSays in play.js). It only ever fades. The tail is under its words and has its colour, so the two are one shape with one shadow */
.float.cash{color:#7cf0a8;font-size:16px}
.float.good{color:var(--amber2)}
.float.bad{color:var(--bad)}
@keyframes rise{0%{opacity:0;transform:translate(-50%,-30%) scale(.8)}12%{opacity:1;transform:translate(-50%,-80%) scale(1.06)}75%{opacity:1}100%{opacity:0;transform:translate(-50%,-190%)}}

/* the goal line: what to do next */
#goal{position:fixed;left:0;right:0;bottom:calc(var(--sb) + 12px);z-index:6;padding:0 12px;display:flex;justify-content:center;pointer-events:none}
#goalText{background:linear-gradient(180deg,rgba(255,191,92,.97),rgba(232,145,40,.97));color:#2a1608;font-weight:850;font-size:15.5px;border-radius:20px;padding:11px 16px;box-shadow:inset 0 1px 0 rgba(255,255,255,.4),var(--lift);max-width:520px;text-align:center;transition:transform .25s cubic-bezier(.2,.9,.3,1.3)}
#goalText.pop{transform:translateY(-4px) scale(1.04)}
/* WHILE YOU PLAY it is a quiet line and not a bar of amber (the owner, 2026-12-24: "We need less static visuals like the text and buttons at the bottom").
   The room says what to do by lighting it. The words are up for the first nights of a pub. After that they come when you are stuck, or ask with the ? */
body:not(.stations) #goalText,body.shop #goalText{background:rgba(30,18,11,.84);color:#ffe9c4;font-size:14px;font-weight:800;padding:8px 14px;border-radius:15px;box-shadow:inset 0 0 0 1px rgba(255,210,140,.22),0 4px 12px rgba(0,0,0,.35);max-width:min(480px,calc(100vw - 132px));transition:opacity .25s,transform .25s cubic-bezier(.2,.9,.3,1.3)}
body.quiet:not(.tell) #goalText{opacity:0;visibility:hidden;transform:translateY(8px);transition:opacity .25s,transform .25s,visibility 0s .25s}
#askQ{position:fixed;right:6px;bottom:calc(var(--sb) + 4px);z-index:6;width:48px;height:48px;border:0;padding:0;background:none;display:none}
#askQ i{display:block;width:32px;height:32px;margin:8px;border-radius:50%;background:rgba(30,18,11,.8);box-shadow:inset 0 0 0 1.5px rgba(255,210,140,.5);color:#ffe2ad;font:900 17px/32px Figtree,system-ui,sans-serif;font-style:normal;text-align:center}
#askQ:active i{transform:scale(.94)}
body.quiet:not(.pov):not(.fighting):not(.home):not(.movie) #askQ{display:block}
/* THE NAMES OVER THE ROOM (touch.js says what glows). The button is a thumb wide, what is drawn is the small sign inside it. It is placed by its own
   transform, so nothing here moves that: the sign inside lights up instead. */
.wl{pointer-events:auto;position:absolute;left:0;top:0;min-width:44px;height:44px;padding:0 3px 3px;border:0;background:none;display:flex;align-items:flex-end;justify-content:center;white-space:nowrap}
.wl>span{display:flex;align-items:center;gap:5px;height:23px;padding:0 9px;border-radius:7px;background:rgba(38,22,13,.93);color:#ffe9c4;font:850 12px/1 Figtree,system-ui,sans-serif;box-shadow:0 0 0 1.5px rgba(255,200,110,.6),0 3px 8px rgba(0,0,0,.45)}
.wl.k2>span{background:linear-gradient(180deg,#ffdc92,#f3ab44);color:#2a1608;box-shadow:0 0 0 1.5px #fff1cc,0 0 12px rgba(255,180,70,.55),0 3px 8px rgba(0,0,0,.4)}
.wl b{font-weight:900;min-width:17px;height:17px;padding:0 4px;margin-right:-4px;box-sizing:border-box;border-radius:9px;background:#ffcf7a;color:#2a1608;line-height:17px;text-align:center}.wl.up b{background:#5fd38a;color:#10301c}.wl.k2 b{background:#5a2f12;color:#ffe9c4}
.wl svg{width:18px;height:18px;margin:0 -1px 0 -5px;flex:none}
.wl kbd{font:850 11px/15px Figtree,system-ui,sans-serif;min-width:15px;padding:0 3px;box-sizing:border-box;text-align:center;border-radius:4px;box-shadow:inset 0 0 0 1.5px currentColor;opacity:.75}
.wl.k0{pointer-events:none}.wl.k0>span{height:20px;padding:0 7px;background:rgba(22,13,9,.8);box-shadow:none}.wl.k0 b{background:none;color:inherit;padding:0;margin:0}
.wl:active>span{transform:scale(.95)}
.wl .gl{display:flex;align-items:center;gap:1px;font-style:normal}.wl .gl.low{color:#ff9d88}.wl .gl.held{color:#ffcf7a}.wl .gl svg{margin:0}.wl.k2 .gl{color:inherit}.wl.k2 .gl svg{filter:brightness(.45)}.wl .gl+b{margin-left:3px}.wl .gl b{background:none!important;color:inherit!important;padding:0;margin:0;min-width:0}
/* the next thing to do is off the screen: a light at the edge, pointing at it */
.wayto{position:fixed;z-index:6;width:54px;height:54px;margin:-27px 0 0 -27px;border:0;padding:0;border-radius:50%;background:radial-gradient(circle at 50% 30%,#6b4527,#2c1a10);box-shadow:0 0 0 2.5px #ffd98f,0 0 16px rgba(255,185,80,.7);display:none;place-items:center;animation:wayGlow 1.4s ease-in-out infinite}
.wayto.on{display:grid}.wayto svg{width:30px;height:30px}
.wayto::before{content:"";position:absolute;left:50%;top:50%;width:11px;height:11px;margin:-5.5px;border:solid #ffe9b8;border-width:4px 4px 0 0;border-radius:2px;transform:rotate(calc(var(--a) + 45deg)) translate(24px,-24px);filter:drop-shadow(0 0 4px rgba(255,170,60,.9))}
@keyframes wayGlow{0%,100%{box-shadow:0 0 0 2.5px #ffd98f,0 0 8px rgba(255,185,80,.45)}50%{box-shadow:0 0 0 3.5px #ffeabf,0 0 24px 5px rgba(255,185,80,.75)}}
@media (prefers-reduced-motion:reduce){.wayto,.edgechip.hot{animation:none;box-shadow:0 0 0 3px #ffe2a4,0 0 16px rgba(255,185,80,.7)}}
body.pov .wayto,body.after .wayto,body.home .wayto,body.movie .wayto,body.fighting .wayto{display:none}
#goalText:empty{display:none}

/* the pour, up close: the drink's name over the glass, one big button under the thumb */
#pour{position:fixed;left:0;right:0;bottom:calc(var(--sb) + 70px);z-index:7;display:flex;flex-direction:column;align-items:center;gap:10px;pointer-events:none;opacity:0;visibility:hidden}
/* it fades and never slides: the drink's name in it is placed by the screen, and a parent that moves would carry it down to the bottom until it stopped */
#pour.on{opacity:1;visibility:visible;transition:opacity .22s}
#pourHead{position:fixed;left:50%;top:calc(var(--st) + 118px);transform:translateX(-50%);width:min(86vw,520px);text-align:center;pointer-events:none}
#pourName{display:block;font:900 22px system-ui,sans-serif;color:#fff3df;text-shadow:0 2px 6px rgba(0,0,0,.6)}
#pourWait{font-weight:800;color:var(--ink2);font-size:13px}
#pourHint{font-weight:800;font-size:14px;color:#fff3df;text-shadow:0 1px 4px #000;background:rgba(20,12,9,.55);padding:6px 12px;border-radius:12px}
#pourHint i{font-style:normal;color:var(--ok)}
/* THE RECIPE CARD under the hint: each ingredient, its parts, the one you are on lit */
#recipeCard{position:fixed;left:50%;transform:translateX(-50%);top:calc(var(--st) + 200px);display:flex;flex-wrap:wrap;justify-content:center;gap:6px;width:min(92vw,520px);pointer-events:none}
#recipeCard span{display:inline-flex;align-items:center;gap:5px;font:800 13px system-ui,sans-serif;color:#fff3df;background:rgba(20,12,9,.6);border:1px solid rgba(255,243,223,.18);border-radius:999px;padding:4px 10px;opacity:.7}
#recipeCard span i{width:10px;height:10px;border-radius:50%;box-shadow:0 0 0 1px rgba(255,255,255,.4)}
#recipeCard span b{color:var(--warn)}
#recipeCard span.now{opacity:1;border-color:var(--ok);box-shadow:0 0 0 2px rgba(95,211,138,.35)}
#recipeCard span.done{opacity:.45;text-decoration:line-through}
#hold.off{opacity:.45;filter:grayscale(1)}
#hold{pointer-events:auto;border:0;width:112px;height:112px;border-radius:50%;background:radial-gradient(circle at 50% 35%,var(--amber2),var(--amberD));color:#2a1608;font:900 17px system-ui,sans-serif;box-shadow:inset 0 2px 0 rgba(255,255,255,.4),0 10px 24px rgba(0,0,0,.5),0 0 0 6px rgba(255,191,92,.18);touch-action:none}
#hold.down{transform:scale(.93);filter:brightness(1.12)}
body.pov #top .plq:not(:first-child){opacity:.75}
body.pov #goal{display:none}
/* upright, the pour's title sits where the chalk chips are: they step aside while you pour */
@media (orientation:portrait){body.pov #chips{display:none}}
.float.big{font-size:24px;font-weight:900;padding:10px 20px;border-radius:18px;text-align:center;animation-duration:1.6s}
.float.big small{display:block;font-size:14px;font-weight:800;text-align:center;color:var(--amber2);margin-top:2px}

/* the tray: always in view during service, a spot for every drink it holds */
/* THE TRAY is a bar tray seen from above (the owner, 2026-12-07: "I don't like how the tray is currently visualized"):
   black rubber, a brass rim, a handle cut in each end, a ring where each drink goes and the drink standing on it.
   Over it, THE RACK: one small glass and a number for every kind of clean glass tonight's menu takes, and the empties
   in hand ("a little icon and then a number next to it for each one"). */
#tray{position:fixed;left:12px;bottom:calc(var(--sb) + 16px);z-index:6;display:none;flex-direction:column;align-items:flex-start;gap:12px;max-width:calc(100vw - 24px);font-family:Figtree,system-ui,sans-serif;pointer-events:none;--ts:38px}
#tray[data-n="5"],#tray[data-n="6"]{--ts:33px}
#tray.on{display:flex}
body:not(.quiet):not(.stations) #tray{bottom:calc(var(--sb) + 62px)}
body:not(.stations) #rack{display:none}   /* how many glasses are left is on the washer in the room */
/* put away until there is a round to fill: the bar tray slides down out of sight and the rack settles where it was. A glass left in hand keeps Pour out in reach */
#tray{transition:transform .34s cubic-bezier(.2,.9,.3,1.08)}#trayItems{transition:opacity .22s,transform .34s cubic-bezier(.2,.9,.3,1.08)}#meBtn{transition:translate .34s cubic-bezier(.2,.9,.3,1.08),transform .09s ease-out,filter .09s}
#tray.away{transform:translateY(calc(var(--ts,38px) + 24px))}#tray.away #trayItems{opacity:0;transform:translateX(-26px) scale(.9);pointer-events:none}#tray.away #trayRow{pointer-events:none}
#tray.away #dumpBtn{visibility:hidden}#tray.away.held #dumpBtn{visibility:visible;pointer-events:auto;translate:0 calc(-1 * var(--ts,38px) - 34px)}
body.trayaway #pourTray{display:none}
body.stations.trayaway #meBtn{translate:0 calc(var(--ts2,62px))}
/* HAVE ONE: a tap on the till asks, and this is the asking. It stands over the till (left and top, set as it is drawn) */
body:not(.stations) #meBtn{left:0;top:0;bottom:auto!important;transition:none;visibility:hidden}body:not(.stations) #meBtn.ask{visibility:visible}
@media (prefers-reduced-motion:reduce){#tray,#trayItems,#meBtn{transition:none}}
#tray.pop #trayItems{animation:trayPop .35s cubic-bezier(.2,.9,.3,1.4)}
@keyframes trayPop{40%{transform:scale(1.08)}}
#rack{display:flex;align-items:flex-end;gap:2px;padding:4px 7px 2px;border-radius:9px 9px 3px 3px;background:linear-gradient(180deg,rgba(26,16,11,.78),rgba(40,25,17,.92));border-bottom:3px solid #d2a04e;box-shadow:0 2px 0 #6f4c1e,0 6px 12px rgba(0,0,0,.45)}
#rack:empty{display:none}
#rack .gl{display:flex;align-items:flex-end;gap:1px;padding:0 4px 0 1px}
#rack .gl svg{width:22px;height:22px;display:block}
#rack .gl b{font:900 14px/1.25 Figtree,system-ui,sans-serif;color:#fff3df;font-variant-numeric:tabular-nums}
#rack .gl.low b{color:#ff8f7a}
#rack .gl.low svg{filter:drop-shadow(0 0 3px rgba(255,90,60,.9))}
#rack .gl.out{opacity:.9}#rack .gl.out svg{opacity:.4}
#rack .gl.held{margin-left:3px;padding-left:6px;border-left:1.5px dashed rgba(233,201,143,.45)}
#rack .gl.held b{color:var(--amber2)}
#trayRow{display:flex;align-items:center;gap:9px;pointer-events:auto}
#trayItems{position:relative;display:flex;align-items:center;gap:5px;padding:6px 21px;border-radius:27px;
  background:radial-gradient(rgba(255,255,255,.055) 1px,transparent 1.5px) 0 0/6px 6px,linear-gradient(180deg,#2b2523,#161110);
  box-shadow:inset 0 0 0 2px #0e0908,inset 0 7px 10px rgba(0,0,0,.5),0 0 0 3px #d2a04e,0 0 0 4.5px #6f4c1e,0 8px 16px rgba(0,0,0,.55);transition:box-shadow .2s}
#trayItems::before,#trayItems::after{content:"";position:absolute;top:50%;width:5px;height:20px;margin-top:-10px;border-radius:3px;background:#0b0706;box-shadow:0 0 0 1.5px rgba(210,160,78,.7)}
#trayItems::before{left:8px}#trayItems::after{right:8px}
#tray.full #trayItems{box-shadow:inset 0 0 0 2px #0e0908,inset 0 7px 10px rgba(0,0,0,.5),0 0 0 3px #ffd98f,0 0 0 4.5px #6f4c1e,0 0 14px rgba(255,191,92,.6),0 8px 16px rgba(0,0,0,.55)}
#trayItems .tcount{position:absolute;left:22px;top:-11px;padding:1px 7px 2px;border-radius:6px;font:900 9.5px/1.3 Figtree,system-ui,sans-serif;letter-spacing:.07em;text-transform:uppercase;color:#3a2108;white-space:nowrap;
  background:linear-gradient(180deg,#f8dea2,#d2a04e);box-shadow:0 1px 3px rgba(0,0,0,.5)}
#trayItems .tslot{flex:none;width:var(--ts);height:var(--ts);border-radius:50%;display:flex;align-items:center;justify-content:center;box-shadow:inset 0 0 0 1.5px rgba(255,243,223,.2),inset 0 0 0 5px rgba(255,243,223,.035)}
#trayItems .tslot.on{box-shadow:none;background:radial-gradient(ellipse at 50% 82%,rgba(0,0,0,.75),transparent 58%);animation:setDown .28s cubic-bezier(.2,.9,.3,1.3)}
@keyframes setDown{0%{transform:translateY(-9px) scale(1.15);opacity:0}}
#trayItems .tslot svg{width:88%;height:88%;filter:drop-shadow(0 2px 2px rgba(0,0,0,.6))}
#dumpBtn{flex:none;border:0;width:46px;height:46px;border-radius:50%;padding:0;font:850 10.5px/1.1 Figtree,system-ui,sans-serif;color:#fff3df;background:radial-gradient(circle at 50% 30%,#5a3a28,#2c1a12 75%);box-shadow:0 0 0 1.5px rgba(227,180,104,.75),0 5px 12px rgba(0,0,0,.5)}
@media (min-width:1100px) and (min-height:640px){
  #tray{--ts:48px;gap:14px}#tray[data-n="5"],#tray[data-n="6"]{--ts:44px}
  #trayItems{padding:8px 26px;border-radius:34px;gap:7px}#trayItems::before{left:10px}#trayItems::after{right:10px}
  #rack .gl svg{width:28px;height:28px}#rack .gl b{font-size:17px}#rack{padding:5px 10px 3px}
  #dumpBtn{width:54px;height:54px;font-size:12px}
  body #meBtn{bottom:calc(var(--sb) + 206px)}
  #chips{top:calc(var(--st) + 86px);left:16px}
}
@media (prefers-reduced-motion:reduce){#trayItems .tslot.on{animation:none}}
#pourTray{font-weight:850;color:var(--amber2);font-size:13px;display:block;margin-top:2px}

/* TROUBLE: the choice card and the fight */
.bub.trouble{--ring:var(--bad);animation:beat .8s ease-in-out infinite}
.bub .bang{width:24px;height:24px;border-radius:50%;background:var(--bad);color:#fff;display:flex;align-items:center;justify-content:center;font:900 16px system-ui,sans-serif}
#troubleCard .btns{flex-direction:row;flex-wrap:wrap}
#troubleCard .btns .btn{flex:1;min-width:30%}
#fight{position:fixed;left:50%;bottom:calc(var(--sb) + 80px);z-index:9;width:min(380px,calc(100% - 24px));transform:translate(-50%,140%);visibility:hidden;transition:transform .2s,visibility .2s;border-radius:24px;padding:14px;text-align:center}
#fight.on{transform:translate(-50%,0);visibility:visible}
#fight h3{margin:0 0 8px;font-size:18px;font-weight:900}
#fightBar{position:relative;height:30px;border-radius:15px;background:rgba(255,255,255,.08);overflow:hidden;margin-bottom:6px}
#fightZone{position:absolute;top:0;bottom:0;background:rgba(95,211,138,.45)}
#fightMark{position:absolute;top:-2px;bottom:-2px;width:6px;margin-left:-3px;background:#fff;border-radius:3px;box-shadow:0 0 10px #fff}
#fightPips{font-weight:800;color:var(--ink2);font-size:13px;margin-bottom:10px}
#fightSwing{min-height:72px;font-size:22px}
#fightEnd{display:flex;gap:8px}
#fightEnd .btn{flex:1}
#meBtn{position:fixed;left:12px;bottom:calc(var(--sb) + 178px);z-index:6;border:0;min-height:44px;border-radius:9px;padding:6px 12px;font:850 13px Figtree,system-ui,sans-serif;color:#fff3df;display:flex;flex-direction:column;align-items:flex-start}
#meBtn small{font-weight:800;color:#e9c98f;font-size:11px}

body.fighting #goal,body.fighting #tray,body.fighting #meBtn{display:none!important}

/* DECORATE: a sheet of tabs and rows; while placing it shrinks to a bar */
/* THE WAY INTO THE SHOP (the owner, 2026-12-25: "the 5 tabs should be at the bottom of the screen always but menu should be locked until after
   hours", then "After hours only"): a walnut board under a brass rail, like the top bar's. --dock is how much of the screen's bottom it takes, and
   the sheet, Open tomorrow, the goal line and the cards stand on it. On a sideways phone it is a column on the right, --side wide */
body.shop{--dock:68px;--side:0px}
body.shop.short:not(.home){--sb:0px}
#decoTabs{position:fixed;left:0;right:0;bottom:0;z-index:9;display:none;gap:3px;height:calc(var(--sb) + 68px);padding:9px max(6px,50% - 310px) calc(var(--sb) + 5px);box-shadow:0 -6px 16px rgba(0,0,0,.4)}
body.shop #decoTabs,#decoTabs.off{display:flex}#decoTabs.rise{animation:dock .28s cubic-bezier(.2,.9,.3,1)}#decoTabs.off{animation:dock .26s ease-in reverse forwards;pointer-events:none}@keyframes dock{from{translate:var(--dockX,0) var(--dockY,110%)}}
@media (prefers-reduced-motion:reduce){#decoTabs.rise,#decoTabs.off{animation:none}#decoTabs.off{display:none}}
#decoTabs::before{content:"";position:absolute;left:0;right:0;top:0;height:4px;background:linear-gradient(180deg,#f8dea2,#c8923f 55%,#74501f)}
#decoTabs::after{content:"";position:absolute;left:0;right:0;top:100%;height:90px;background:#3a2217}
#decoTabs button{flex:1 1 0;min-width:0;min-height:44px;position:relative;border:0;border-radius:11px;padding:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;background:none;color:#ffe2ad;font:850 12px Figtree,system-ui,sans-serif}
#decoTabs button+button::before{content:"";position:absolute;left:-2px;top:8px;bottom:8px;width:1.5px;background:rgba(20,10,5,.4)}
#decoTabs svg{width:24px;height:24px}
#decoTabs button.on{background:linear-gradient(180deg,var(--amber2),var(--amber));color:#2a1608;box-shadow:0 0 0 1.5px #6f4c1e,inset 0 1px 0 rgba(255,255,255,.5)}
#decoTabs b{position:absolute;left:50%;top:0;margin-left:7px;min-width:20px;padding:0 5px;border-radius:10px;background:#5fd38a;color:#10301c;font:900 12.5px/20px Figtree,system-ui,sans-serif;box-shadow:0 0 0 2px #2a1a11}
#decoTabs b:empty{display:none}
body.decorating #endNight,body.decorating #padCard{display:none!important}
#deco{position:fixed;left:0;right:0;bottom:calc(var(--sb) + var(--dock,0px));z-index:9;display:flex;flex-direction:column;border-radius:24px 24px 0 0;transform:translateY(calc(100% + 110px));transition:transform .3s cubic-bezier(.2,.9,.3,1.05),visibility .3s;visibility:hidden}
#deco.on{transform:none;visibility:visible}
#deco.min{transform:translateY(calc(100% + 110px))}
#decoTop,#decoVibe{flex:none}
#decoVibe .vibe{margin:0 2px 8px}
#decoVibe p{margin:0 0 6px;font-weight:750;font-size:13px;color:var(--ink2)}
#decoVibe p b{color:var(--amber2)}
.vbar{display:flex;height:10px;border-radius:5px;overflow:hidden;margin-bottom:4px}
.vbar i{display:block;height:100%}
.vkey{display:flex;flex-wrap:wrap;gap:2px 10px;font:800 11px system-ui,sans-serif;color:var(--ink2)}
.vkey span::before{content:'';display:inline-block;width:8px;height:8px;border-radius:2px;margin-right:4px;background:var(--c)}
.needs{display:flex;flex-wrap:wrap;gap:2px 10px;margin-top:3px}
.needs i{font-style:normal;font-size:11.5px;font-weight:800}
.needs i.ok{color:var(--ok)}
.needs i.no{color:#ff8a8a}
#decoTop{display:flex;align-items:center;gap:8px;margin-bottom:8px}
#decoTop h3{margin:0;font-size:19px;font-weight:900;flex:1}
#decoCash{font-weight:850;color:var(--amber2);font-size:14px;white-space:nowrap}
#decoClose{border:0;min-width:44px;min-height:44px;border-radius:14px;background:rgba(255,230,190,.1);font:850 14px system-ui,sans-serif}
#decoList{overflow-y:auto;display:flex;flex-direction:column;gap:6px;padding:2px 0 6px;-webkit-overflow-scrolling:touch;touch-action:pan-y}
#decoList h4{flex:none;margin:8px 2px 0;font-size:11px;text-transform:uppercase;letter-spacing:.08em;color:var(--ink2)}
#decoList h5{flex:none;margin:6px 2px 0;font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:.06em;color:var(--ink3,#8a7a6a)}
.item{flex:none;border:0;min-height:52px;border-radius:16px;background:rgba(255,230,190,.07);display:flex;align-items:center;gap:10px;padding:6px 12px;text-align:left}
.item>span{flex:1;min-width:0;display:flex;flex-direction:column}
.item b{font-size:15px}
.item small{color:var(--ink2);font-weight:700;font-size:12px}
.item em{font-style:normal;font-weight:900;color:var(--amber2);white-space:nowrap}
.item.locked{opacity:.5}
.cand{display:flex;align-items:center;gap:10px;flex:none;border-radius:16px;padding:8px 12px;text-align:left}
div.cand.on{background:rgba(95,211,138,.1);box-shadow:inset 0 0 0 1px rgba(95,211,138,.35)}
.cand>span{display:flex;flex-direction:column;gap:3px;flex:1;min-width:0}
.cand em{text-align:right;line-height:1.15}
.cand .stats{display:flex;flex:none;flex-direction:column;gap:2px;margin-top:2px}
.cand .st{display:grid;flex:none;grid-template-columns:52px 1fr 18px;align-items:center;gap:6px;font-size:11px;font-weight:800;width:100%}
.st i{font-style:normal;color:var(--ink2)}
.st u{height:6px;border-radius:3px;background:rgba(255,230,190,.12);overflow:hidden;text-decoration:none}
.st u s{display:block;height:100%;border-radius:3px;background:linear-gradient(90deg,var(--amber),var(--amber2))}
.st b{font-size:12px;text-align:right}
.cand .traits{display:flex;flex:none;flex-direction:row;flex-wrap:wrap;gap:4px}
.traits i{font-style:normal;font-size:11px;font-weight:800;padding:1px 7px;border-radius:8px}
.traits i.good{background:rgba(95,211,138,.16);color:#7fe3a4}
.traits i.bad{background:rgba(255,90,90,.14);color:#ff9a8a}
.item .sw{width:34px;height:34px;border-radius:10px;flex:none;box-shadow:inset 0 0 0 1px rgba(255,255,255,.2)}
.hintp{color:var(--ink2);font-weight:700;font-size:13px;margin:6px 2px}
.rename{display:flex;flex-direction:column;gap:6px;margin-top:6px}
.rename label{font-size:11px;text-transform:uppercase;letter-spacing:.08em;color:var(--ink2);font-weight:800}
.rename div{display:flex;gap:6px}
.rename .nope{margin:0;font-size:14px;font-weight:800;color:var(--amber2)}.rename .nope[hidden]{display:none}
.rename input{flex:1;min-width:0;min-height:44px;border-radius:14px;border:1px solid var(--line);background:rgba(0,0,0,.3);color:var(--ink);font:800 16px system-ui,sans-serif;padding:0 12px;user-select:text;-webkit-user-select:text;touch-action:auto}
.rename button{border:0;min-height:44px;min-width:64px;border-radius:14px;background:linear-gradient(180deg,var(--amber2),var(--amber));color:#2a1608;font:850 15px system-ui,sans-serif}
#placeBar{position:fixed;left:8px;right:8px;bottom:calc(var(--sb) + var(--dock,0px) + 8px);z-index:9;border-radius:22px;padding:10px 12px;display:none;flex-direction:column;gap:8px}
#placeBar.on{display:flex}
#placeBar p{margin:0;font-weight:750;color:var(--ink2);font-size:13px}
#placeBar p b{color:var(--ink);font-size:15px;margin-right:6px}
#placeBtns{display:flex;gap:6px}
#placeBtns button{border:0;min-height:48px;border-radius:14px;padding:0 12px;font:850 14px system-ui,sans-serif;background:rgba(255,230,190,.1)}
#placeBtns #placeOk{flex:1;background:linear-gradient(180deg,var(--amber2),var(--amber));color:#2a1608}
#placeBtns #placeOk[disabled]{opacity:.45}
#slots{position:fixed;inset:0;z-index:8;pointer-events:none}
.slot{position:absolute;left:0;top:0;margin:-24px 0 0 -24px;pointer-events:auto;width:48px;height:48px;border-radius:50%;border:3px dashed var(--amber2);background:rgba(255,191,92,.28);color:#fff3df;font:900 26px/1 system-ui,sans-serif;display:flex;align-items:center;justify-content:center;padding:0;box-shadow:0 2px 10px rgba(0,0,0,.45);animation:beat 1.2s ease-in-out infinite}
.slot span{margin-top:-2px}
@media (prefers-reduced-motion:reduce){.slot{animation:none}}
body.decorating #chips,body.decorating #askQ,body.carded #askQ{display:none!important}
body.decorating #goal{bottom:auto;top:calc(var(--st) + 66px)}
.feat{margin:0 0 10px;padding:10px 12px;border-radius:16px;background:linear-gradient(180deg,rgba(255,207,122,.22),rgba(255,179,71,.12));box-shadow:inset 0 0 0 1px rgba(255,207,122,.35)}
.feat b{display:block;color:var(--amber2)}
.feat span{font-weight:700;font-size:13px}

/* ================================================================ AFTER HOURS, AS AN APP
   (the owner, 2026-12-03: "so it feels like a real app that you would play in the App Store"). A bottom sheet with a
   grab handle, a title per tab, icon tabs, cards with pictures, price pills. On a wide screen it is a panel on the right. */
#deco{height:calc(78% - var(--sb) - var(--dock,0px));padding:6px 14px 8px;background:linear-gradient(180deg,rgba(46,30,22,.94),rgba(24,15,11,.97));border-top:1px solid rgba(255,220,170,.16)}
#deco .grab{width:42px;height:5px;border-radius:3px;background:rgba(255,230,190,.28);margin:2px auto 8px;flex:none}
#decoTop .dt{flex:1;min-width:0;display:flex;flex-direction:column}
#decoTop .dt small{font:900 10.5px system-ui,sans-serif;letter-spacing:.14em;text-transform:uppercase;color:var(--amber2);opacity:.8}
#decoTop h3{font-size:24px;letter-spacing:-.01em}
.cashChip{display:inline-flex;align-items:center;gap:6px;padding:7px 12px 7px 9px;border-radius:999px;background:rgba(95,211,138,.14);box-shadow:inset 0 0 0 1px rgba(95,211,138,.35);color:#9af0b8!important;font-size:15px!important}
.cashChip::before{content:'$';display:inline-flex;align-items:center;justify-content:center;width:18px;height:18px;border-radius:50%;background:linear-gradient(180deg,#8ee6a8,#3fb46c);color:#0f3a20;font:900 11px system-ui,sans-serif}
#decoTop #decoClose{background:linear-gradient(180deg,var(--amber2),var(--amber));color:#2a1608;padding:0 16px;box-shadow:inset 0 1px 0 rgba(255,255,255,.4)}
#decoSub{flex:none;display:flex;gap:6px;margin:0 0 8px;overflow-x:auto;scrollbar-width:none}
#decoSub:empty{display:none}
#decoSub button{flex:none;border:0;min-height:44px;padding:0 16px;border-radius:99px;background:rgba(255,230,190,.08);color:var(--ink2);font:850 13.5px system-ui,sans-serif;white-space:nowrap}
@media (max-width:430px),(max-height:430px){#decoSub button{padding:0 11px;font-size:12.5px}#decoSub{gap:5px}}
#decoSub button.on{background:rgba(255,190,100,.22);color:var(--amber2);box-shadow:inset 0 0 0 1.5px var(--amber)}
#decoList .item .pips{display:flex;gap:3px;margin-top:6px}
#decoList .item .pips s{width:13px;height:6px;border-radius:3px;background:rgba(255,230,190,.16)}
#decoList .item .pips s.f{background:var(--amber2)}
#padCard .btns.two{display:flex;flex-direction:row;gap:10px}
#padCard .btns.two #padBack{flex:0 0 auto;width:auto;padding:0 18px}
#padCard .btns.two #buyBtn{flex:1}
.spotTag{position:absolute;left:0;top:0;z-index:3;padding:9px 13px;border-radius:13px;background:linear-gradient(180deg,var(--amber2),var(--amber));color:#2a1608;font:900 14px Figtree,system-ui,sans-serif;white-space:nowrap;pointer-events:none;box-shadow:0 4px 0 rgba(42,22,8,.7)}
.spotTag::after{content:"";position:absolute;left:50%;bottom:-8px;margin-left:-8px;border:8px solid transparent;border-top-color:var(--amber);border-bottom:0}
body.after #goalText.go{pointer-events:auto;cursor:pointer;min-height:44px;display:flex;align-items:center;gap:8px}
body.after #goalText.go::after{content:"";flex:none;width:8px;height:8px;border-right:2.5px solid;border-top:2.5px solid;transform:rotate(45deg)}
body.after #goalText small{display:block;font-size:13px;font-weight:800;color:var(--amber2);margin-top:1px}
.item.hit{outline:2.5px solid var(--amber2);outline-offset:-2px}
body.carded #goal{display:none}
/* with a card up the thing to press is on the card */
body.carded #endNight{min-height:46px;font-size:16px;background:#4a2d1d;color:#ffe2ad;box-shadow:inset 0 0 0 1.5px #a87b3c,0 5px 12px rgba(0,0,0,.45)}
#decoVibe{flex:none;order:5;padding-top:6px;border-top:1px solid rgba(255,220,170,.1)}
#decoVibe:empty{display:none}
#decoVibe .vibe{margin:0}
#decoList{flex:1;min-height:120px;gap:8px}
#decoList.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(148px,1fr));grid-auto-rows:max-content;align-content:start}
#decoList.grid>.item,#decoList .grid3>.item{flex:none;height:auto}
.item.card2 em.price{margin-top:auto}
#decoList .grid3{display:grid;grid-template-columns:repeat(auto-fill,minmax(104px,1fr));gap:8px}
#decoList .grid3 .item.card2 .pic{height:64px}
#decoList.grid h4,#decoList.grid h5,#decoList.grid .hintp,#decoList.grid .note,#decoList.grid .vibe{grid-column:1/-1}
#decoList .spots{display:flex;flex-direction:column;gap:6px;grid-column:1/-1}
#decoList .spots .pic{width:56px;height:56px;flex:none}
#decoList .spots .pic img{width:100%;height:100%;object-fit:contain}
#decoList .pieceTop{display:flex;align-items:center;gap:12px;padding:4px 4px 0;flex:none}
#decoList .pieceTop img{width:132px;height:132px;object-fit:contain;flex:none;border-radius:18px;background:radial-gradient(circle at 50% 40%,rgba(255,200,130,.2),rgba(0,0,0,.18))}
#decoList .pieceTop span{flex:1;min-width:0}
#decoList .pieceTop b,#decoList h4,.item b,#placeName{overflow-wrap:anywhere}
#decoList .pieceTop b{display:block;font-size:20px;font-weight:900}
#decoList .pieceTop small{display:block;margin:4px 0 8px;color:var(--ink2);font-weight:700;font-size:13px;line-height:1.35}
#decoList .pieceTop em{font:900 14px system-ui,sans-serif;color:var(--amber2)}
#decoList .fins .item.on{box-shadow:inset 0 0 0 2px var(--amber2)}
#decoList .backrow{min-height:44px;flex:none}
.slot.swap{border-style:solid;background:rgba(90,60,30,.7)}
#decoList .note{margin:2px 2px 4px;color:var(--ink2);font-weight:700;font-size:13px}
#decoList h4{margin:12px 2px 2px;font:900 12px system-ui,sans-serif;letter-spacing:.12em;color:var(--amber2)}
.item{min-height:60px;border-radius:18px;background:linear-gradient(180deg,rgba(255,230,190,.09),rgba(255,230,190,.05));box-shadow:inset 0 1px 0 rgba(255,240,210,.08),inset 0 0 0 1px rgba(255,220,170,.07);padding:8px 10px 8px 10px;gap:12px}
.item b{font-size:15.5px;font-weight:850}
.item small{line-height:1.3}
.item.locked{opacity:1}
.item.locked:not(.done) b,.item.locked:not(.done) small,.item.locked:not(.done) .ic,.item.locked:not(.done) .sw,.item.locked:not(.done) .pic{opacity:.5}
.item .sw{width:44px;height:44px;border-radius:12px}
.item .ic{width:44px;height:44px;flex:none;border-radius:12px;display:flex;align-items:center;justify-content:center;background:radial-gradient(circle at 50% 35%,rgba(255,220,170,.2),rgba(0,0,0,.25));box-shadow:inset 0 0 0 1px rgba(255,220,170,.12)}
.item .ic svg{width:32px;height:32px}
.item.locked:not(.done) .pc,.item.locked:not(.done) .pic{opacity:.8}
.item .ic.pc{width:56px;height:56px;overflow:hidden;background:radial-gradient(circle at 50% 38%,rgba(255,214,160,.46),rgba(0,0,0,.22) 78%)}
.item .ic.pc img{width:100%;height:100%;object-fit:contain}
.item em.price,#padPrice{display:inline-flex;align-items:center;gap:4px;flex:none;min-height:34px;padding:0 13px;border-radius:999px;font:900 13.5px system-ui,sans-serif;white-space:nowrap}
.item em.price svg,#padPrice svg{width:15px;height:15px}
#padPrice{font-style:normal}
.price.buy{background:linear-gradient(180deg,var(--amber2),var(--amber));color:#2a1608;box-shadow:inset 0 1px 0 rgba(255,255,255,.45),0 3px 8px rgba(0,0,0,.3)}
.price.done{background:rgba(95,211,138,.16);color:#8ee6a8;box-shadow:inset 0 0 0 1px rgba(95,211,138,.35)}
.price.cant{background:rgba(255,230,190,.08);color:var(--ink2)}
.price.lock{background:rgba(0,0,0,.3);color:rgba(255,243,223,.55)}
.item.card2{flex-direction:column;align-items:stretch;text-align:left;padding:8px;gap:6px;min-height:0}
.item.card2 .pic{flex:none;display:flex;align-items:center;justify-content:center;height:96px;border-radius:14px;background:radial-gradient(ellipse at 50% 40%,rgba(255,200,140,.22),rgba(0,0,0,.35) 75%);overflow:hidden}
.item.card2 .pic img{width:100%;height:100%;object-fit:contain}
.item.card2 .pic svg{width:44px;height:44px}
.item.card2 .pic img.cover{object-fit:cover}
.item.card2 .emo{font-size:40px;line-height:1}
.item.card2 em.price{align-self:flex-start}
.item.card2 small{display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
.youCard{display:flex;align-items:center;gap:14px;padding:10px;margin:4px 0 2px;border-radius:20px;background:linear-gradient(135deg,rgba(255,190,110,.16),rgba(255,230,190,.04));box-shadow:inset 0 0 0 1px rgba(255,220,170,.12)}
.youCard .youPic{width:96px;height:96px;flex:none;border-radius:16px;background:radial-gradient(ellipse at 50% 35%,rgba(255,200,140,.3),rgba(0,0,0,.35) 75%)}
.youCard span{display:flex;flex-direction:column;gap:2px}
.youCard b{font:900 22px system-ui,sans-serif}
.youCard small{color:var(--ink2);font-weight:700}
.youCard small:first-child{color:var(--amber2);font:900 11px system-ui,sans-serif;letter-spacing:.12em;text-transform:uppercase}
.snapImg{opacity:0;transition:opacity .25s}
.snapImg.on{opacity:1}
.ads .item.card2 .pic{height:72px}
.ads .item.card2 small{display:block;-webkit-line-clamp:unset}
.ads{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px}
.adMeta{display:block;margin-top:3px;color:var(--amber2);font-weight:800}
.stars{display:block;letter-spacing:1px;font-size:13px;color:rgba(255,230,190,.25)}
.stars i{font-style:normal}.stars i.f{color:var(--amber)}.stars i.h{color:var(--amber2);opacity:.6}
.meter{display:flex;gap:3px;margin-top:4px}
.meter i,.meter u{width:14px;height:6px;border-radius:3px;background:var(--ok)}
.meter u{background:rgba(255,230,190,.14)}
/* a hire on staff, or an open job: a card with their portrait */
.staff{display:flex;gap:12px;align-items:center;padding:10px;border-radius:20px;background:linear-gradient(135deg,rgba(255,207,122,.14),rgba(255,230,190,.04));box-shadow:inset 0 0 0 1px rgba(255,220,170,.14);flex:none;margin-top:6px}
.staff.open{background:rgba(255,230,190,.05);box-shadow:inset 0 0 0 1px rgba(255,220,170,.1)}
.staff .sPic{width:76px;height:86px;flex:none;border-radius:16px;overflow:hidden;background:radial-gradient(ellipse at 50% 30%,#6a3f2a,#1f120c 80%);display:flex;align-items:center;justify-content:center}
.staff .sPic img{width:100%;height:100%;object-fit:cover;object-position:50% 20%}
.staff .sPic.empty{color:rgba(255,230,190,.3)}
.staff .sPic.empty svg{width:40px;height:40px}
.staff .sMain{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}
.staff .sMain b{font-size:18px;font-weight:900}
.staff .role{font:900 10.5px system-ui,sans-serif;letter-spacing:.12em;text-transform:uppercase;color:var(--amber2)}
.staff .wage{font-size:12.5px;font-weight:800;color:#9af0b8}
.staff .stats{display:flex;flex-direction:column;gap:2px;margin-top:3px}
.staff .st{display:grid;grid-template-columns:46px 1fr 18px;align-items:center;gap:6px;font-size:11px;font-weight:800}
.staff.shut{opacity:.6}
.acts{display:grid;grid-template-columns:1fr 1fr;gap:6px}
.gigPic{flex:none!important;width:52px;height:52px;border-radius:12px;overflow:hidden;background:radial-gradient(circle at 50% 30%,rgba(255,214,150,.3),rgba(30,17,10,.4))}
.gigPic img{display:block;width:100%;height:100%;object-fit:contain}
/* the nights the house act plays: seven to tick, a finger wide each */
.gigs{display:grid;grid-template-columns:repeat(7,minmax(44px,1fr));gap:2px}
.gig{border:0;min-height:46px;padding:0;border-radius:12px;background:rgba(255,230,190,.07);color:var(--ink2);font:800 15px system-ui,sans-serif;box-shadow:inset 0 0 0 1px rgba(255,230,190,.14)}
.gig.on{background:linear-gradient(180deg,var(--amber2),var(--amber));color:#2a1608;box-shadow:none}
.acts .item{min-height:52px;padding:6px 8px;gap:6px}
.acts .item small{display:none}
.acts .item b{font-size:13.5px}
.item.see{background:linear-gradient(135deg,rgba(95,211,138,.2),rgba(95,211,138,.06));box-shadow:inset 0 0 0 1px rgba(95,211,138,.4)}
/* THE HIRE SCREEN: one applicant at a time (the owner liked Game Dev Story's), in our own look */
#hire{position:fixed;inset:0;z-index:12;display:flex;flex-direction:column;padding:calc(var(--st) + 10px) 12px calc(var(--sb) + 14px);background:radial-gradient(ellipse at 50% 0%,rgba(120,60,30,.55),transparent 60%),rgba(14,9,7,.92);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);opacity:0;visibility:hidden;transition:opacity .25s,visibility .25s}
#hire.on{opacity:1;visibility:visible}
#hireBar{display:flex;align-items:center;gap:10px;margin-bottom:10px}
#hireBack{border:0;min-height:44px;padding:0 14px;border-radius:14px;background:rgba(255,230,190,.1);font:850 15px system-ui,sans-serif}
#hireBar .ht{display:flex;flex-direction:column;min-width:0}
#hireBar h3{margin:0;font-size:22px;font-weight:900}
#hireBar small{color:var(--ink2);font-weight:750;font-size:12.5px}
#hireStage{flex:1;display:flex;align-items:center;gap:6px;min-height:0}
#hireStage .pg{flex:none;width:40px;height:64px;border:0;border-radius:14px;background:rgba(255,230,190,.1);font:900 30px/1 system-ui,sans-serif;color:var(--amber2)}
#hireStage .pg[disabled]{opacity:.25}
#hireCard{flex:1;min-width:0;max-width:440px;margin:0 auto;max-height:100%;overflow-y:auto;border-radius:26px;padding:14px;background:linear-gradient(180deg,#3a2519,#1e130d);box-shadow:inset 0 1px 0 rgba(255,230,190,.2),inset 0 0 0 1px rgba(255,207,122,.22),0 20px 50px rgba(0,0,0,.6);touch-action:pan-y}
.apTop{display:flex;align-items:flex-start;gap:10px;padding-bottom:10px;border-bottom:1px solid rgba(255,220,170,.12)}
.apName{flex:1;min-width:0;display:flex;flex-direction:column}
.apName b{font-size:26px;font-weight:950;letter-spacing:-.01em}
.apName small{font:850 11.5px system-ui,sans-serif;letter-spacing:.08em;text-transform:uppercase;color:var(--amber2)}
.apWage{display:flex;flex-direction:column;align-items:flex-end;line-height:1.05}
.apWage small{font-size:10.5px;font-weight:800;color:var(--ink2);text-transform:uppercase;letter-spacing:.06em}
.apWage b{font-size:22px;color:#9af0b8}
.apBody{display:flex;gap:12px;margin:12px 0 10px}
.apPic{position:relative;flex:none;width:42%;max-width:170px;aspect-ratio:4/5;border-radius:20px;overflow:hidden;background:radial-gradient(ellipse at 50% 25%,#8a5434,#2a170e 75%);box-shadow:inset 0 0 0 1px rgba(255,207,122,.25)}
.apPic img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 15%}
.apLvl{position:absolute;left:8px;bottom:8px;min-width:40px;padding:3px 8px;border-radius:10px;background:linear-gradient(180deg,var(--amber2),var(--amber));color:#2a1608;font:950 16px system-ui,sans-serif;text-align:center;box-shadow:0 3px 8px rgba(0,0,0,.4)}
.apStats{flex:1;min-width:0;display:flex;flex-direction:column;justify-content:center;gap:10px}
.apSt{display:grid;grid-template-columns:30px 1fr auto;grid-template-rows:auto auto;column-gap:8px;row-gap:4px;align-items:center}
.apSt i{grid-row:1/3;width:30px;height:30px;border-radius:10px;display:flex;align-items:center;justify-content:center;background:rgba(255,230,190,.1)}
.apSt i svg{width:18px;height:18px}
.apSt.speed i{color:#ffd24a}.apSt.skill i{color:#5fe0ff}.apSt.charm i{color:#ff7ab0}
.apSt span{display:flex;flex-direction:column;line-height:1.1}
.apSt small{font-size:13px;font-weight:900}
.apSt em{font-style:normal;font-size:11px;font-weight:750;color:var(--ink2)}
.apSt b{font-size:24px;font-weight:950;font-variant-numeric:tabular-nums}
.apSt u{grid-column:2/4;height:7px;border-radius:4px;background:rgba(255,230,190,.12);overflow:hidden;text-decoration:none}
.apSt u s{display:block;height:100%;border-radius:4px;background:linear-gradient(90deg,var(--amber),var(--amber2))}
.apPow{display:flex;align-items:center;gap:10px;margin-bottom:8px}
.apPow small{font:900 11px system-ui,sans-serif;letter-spacing:.1em;text-transform:uppercase;color:var(--ink2)}
.apPow u{flex:1;height:10px;border-radius:5px;background:repeating-linear-gradient(90deg,rgba(255,230,190,.12) 0 calc(10% - 2px),transparent calc(10% - 2px) 10%);overflow:hidden;text-decoration:none}
.apPow u{position:relative;background:rgba(255,230,190,.12)}
.apPow u::after{content:'';position:absolute;inset:0;background:repeating-linear-gradient(90deg,transparent 0 calc(10% - 2px),rgba(20,12,9,.9) calc(10% - 2px) 10%)}
.apPow u s{display:block;height:100%;background:linear-gradient(90deg,#3fb46c,#8ee6a8)}
.apSay{margin:4px 0 8px;font-size:16px;font-weight:800;color:var(--amber2);text-align:center;font-style:italic}
#hireCard .traits{display:flex;flex-wrap:wrap;justify-content:center;gap:5px;margin-bottom:10px}
.apDeal{display:flex;align-items:center;gap:12px;padding-top:10px;border-top:1px solid rgba(255,220,170,.12)}
.apDeal span{display:flex;flex-direction:column;line-height:1.1}
.apDeal small{font-size:10.5px;font-weight:800;color:var(--ink2);text-transform:uppercase;letter-spacing:.06em}
.apDeal b{font-size:22px;font-weight:950}
.apDeal .btn{flex:1;min-height:54px}
/* a tall phone: the portrait goes big on top, like a card you flip through, and the stats sit under it */
@media (max-width:600px) and (min-height:700px){
  .apBody{flex-direction:column}
  .apPic{width:100%;max-width:none;aspect-ratio:auto;height:min(34vh,300px)}
  .apPic img{object-fit:contain;object-position:50% 50%}
  .apLvl{font-size:20px;padding:4px 10px}
}
#hireDots{display:flex;justify-content:center;gap:6px;padding-top:10px}
#hireDots i{width:8px;height:8px;border-radius:4px;background:rgba(255,230,190,.25);transition:width .2s}
#hireDots i.on{width:22px;background:var(--amber)}
@media (min-width:900px){
  body.shop{--dock:88px}
  #decoTabs{bottom:12px;width:640px;margin:0 auto;height:76px;padding:8px;border-radius:16px;gap:5px;box-shadow:inset 0 0 0 1.5px #e3b468,inset 0 0 0 3px rgba(26,14,8,.7),0 5px 14px rgba(0,0,0,.5)}
  #decoTabs::before,#decoTabs::after{display:none}
  #placeBar{max-width:640px;margin:0 auto}
  #deco{left:auto;right:12px;bottom:calc(var(--dock,0px) + 10px);top:calc(var(--st) + 74px);width:460px;height:auto;border-radius:26px;transform:translateX(110%)}
  #deco.on{transform:none}
  #deco.min{transform:translateX(110%)}
  #deco .grab{display:none}
}

/* the cards: the night's results, a pad, the menu, how it works */
.card{position:fixed;left:50%;bottom:calc(var(--sb) + 14px);z-index:9;width:min(420px,calc(100% - 20px));transform:translate(-50%,130%);visibility:hidden;transition:transform .36s cubic-bezier(.2,.9,.3,1.06),visibility .36s;border-radius:26px;padding:18px 18px 16px;max-height:calc(100% - var(--st) - 40px);overflow:auto}
.card.on{transform:translate(-50%,0);visibility:visible}
.card h2{margin:0 0 4px;font-size:22px;font-weight:900}
.card p{margin:0 0 12px;color:var(--ink2);font-weight:700}
.rows{display:grid;grid-template-columns:1fr auto;gap:7px 12px;margin:10px 0 14px;font-size:15px}
.rows span{color:var(--ink2);font-weight:700}
.rows b{text-align:right;font-variant-numeric:tabular-nums}
.btn{border:0;min-height:52px;border-radius:18px;padding:0 20px;font:850 16px system-ui,sans-serif;background:linear-gradient(180deg,var(--amber2),var(--amber));color:#2a1608;box-shadow:inset 0 1px 0 rgba(255,255,255,.4),0 6px 16px rgba(0,0,0,.35);width:100%}
.btn.ghost{background:rgba(255,230,190,.1);color:var(--ink);box-shadow:var(--edge)}
.btn[disabled]{opacity:.45}
.btns{display:flex;flex-direction:column;gap:8px}
/* Open tomorrow stands on the tabs, and over an upgrade's card (--cardUp, set by play.js): a card you cannot pay for never covers it. Only that
   rise is eased: with bottom eased, a phone turned or a window resized had the button sliding across the tabs, for as long as a slow machine takes to draw it */
#endNight{position:fixed;left:0;right:0;margin:0 auto;width:calc(100% - 24px);max-width:420px;bottom:calc(var(--sb) + var(--dock,0px) + 12px);translate:0 calc(var(--cardUp,0px) * -1);z-index:6;display:none;min-height:56px;font-size:18px;transition:translate .25s}
body.after #endNight{display:block}
body.after:not(.decorating) #goal{bottom:calc(var(--sb) + var(--dock) + 78px)}
body.early:not(.decorating) #goal{bottom:calc(var(--sb) + var(--dock) + 12px)}body.early #askQ{bottom:calc(var(--sb) + var(--dock) + 6px)}
body.shop #padCard{bottom:calc(var(--sb) + var(--dock) + 10px)}
/* under the plaques, the pub's CHALKBOARDS: tonight's event, happy hour, and the cheers */
#chips{position:fixed;left:10px;top:calc(var(--st) + 70px);z-index:6;display:flex;flex-direction:column;align-items:flex-start;gap:6px;max-width:calc(100% - 90px);font-family:Figtree,system-ui,sans-serif}
.chalk{background:radial-gradient(ellipse at 30% 20%,rgba(255,255,255,.07),transparent 60%),linear-gradient(180deg,#2e3d37,#1e2925);box-shadow:inset 0 0 0 3px #7c5232,inset 0 0 0 4px rgba(0,0,0,.45),0 4px 10px rgba(0,0,0,.45);border-radius:7px;color:#f6f1e4}
#eventChip,#hhChip,#lineChip,#wxChip{padding:6px 10px;font:900 10.5px Figtree,system-ui,sans-serif;text-transform:uppercase;letter-spacing:.06em}
#wxChip{color:#bcd2f2}
#hhChip{color:#ffe08a}
/* a guest you tapped, on your way or next in line: the tap was heard */
.bub.queued{outline:2px dashed rgba(255,217,120,.9);outline-offset:2px}
/* THE SMALL MOMENTS (juice.js): coins to the till, a glass to its guest, sparkles, the day turning. Each is placed
   with left and top, so its animation owns transform. */
.coin,.slideG,.spark{position:fixed;z-index:12;pointer-events:none;transform:translate(-50%,-50%)}
.coin{width:13px;height:13px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff3c4,#f6c544 45%,#c98a1c);box-shadow:0 0 0 1.5px #8a5a10,0 2px 4px rgba(0,0,0,.45)}
.slideG{width:26px;height:26px;filter:drop-shadow(0 3px 3px rgba(0,0,0,.5))}.slideG svg{width:100%;height:100%;display:block}
.spark{width:18px;height:18px;background:#ffe9a8;clip-path:polygon(50% 0,62% 38%,100% 50%,62% 62%,50% 100%,38% 62%,0 50%,38% 38%);filter:drop-shadow(0 0 4px rgba(255,210,120,.9))}
.float.tip{color:#ffd978}
#veil{position:fixed;inset:0;z-index:7;pointer-events:none;opacity:0;background:radial-gradient(ellipse at 50% 45%,#2a160c,#120906 75%)}
#takePill.made{animation:made 1.2s ease-out}
@keyframes made{0%{box-shadow:0 0 0 0 rgba(255,217,120,.9)}30%{box-shadow:0 0 0 7px rgba(255,217,120,.55),0 0 26px 6px rgba(255,200,100,.5)}100%{box-shadow:0 0 0 14px rgba(255,217,120,0)}}
/* the shop's rows come in one after another when a tab opens */
#decoList.fresh>*{animation:rowIn .3s cubic-bezier(.2,.8,.3,1) backwards}
#decoList.fresh>*:nth-child(2){animation-delay:.035s}#decoList.fresh>*:nth-child(3){animation-delay:.07s}#decoList.fresh>*:nth-child(4){animation-delay:.105s}#decoList.fresh>*:nth-child(5){animation-delay:.14s}#decoList.fresh>*:nth-child(6){animation-delay:.175s}#decoList.fresh>*:nth-child(n+7){animation-delay:.21s}
@keyframes rowIn{from{opacity:0;translate:0 10px}}
@media (prefers-reduced-motion:reduce){#takePill.made,#decoList.fresh>*{animation:none}.card{transition:none}}
#banner{position:fixed;left:50%;top:32%;z-index:8;width:max-content;max-width:calc(100% - 32px);text-align:center;font:900 24px/1.25 system-ui,sans-serif;color:var(--amber2);padding:14px 22px;border-radius:20px;background:rgba(24,14,10,.9);border:1px solid rgba(255,200,120,.35);box-shadow:0 10px 40px rgba(0,0,0,.5),0 0 40px rgba(255,160,60,.18);pointer-events:none;opacity:0;transform:translate(-50%,0) scale(.85);transition:opacity .25s,transform .35s cubic-bezier(.2,.9,.3,1.4)}
#banner.on{opacity:1;transform:translate(-50%,0) scale(1)}

.hrow b{display:block;font:850 15.5px system-ui,sans-serif;color:var(--ink);margin-bottom:2px}
#how .mlist{margin-top:6px}
#scrim{position:fixed;inset:0;z-index:9;background:rgba(0,0,0,.35);display:none}
/* THE OPENING: letterbox bars, a caption, a title card between the past and now */
#movie{position:fixed;inset:0;z-index:30;display:none}
#movie.on{display:block}
body.movie>*:not(#view):not(#movie){visibility:hidden}
#movie .lb{position:absolute;left:0;right:0;background:#000}
#movie .lb.top{top:0;height:calc(var(--st) + 9vh)}
#movie .lb.bot{bottom:0;min-height:calc(var(--sb) + 22vh);padding:18px 22px calc(var(--sb) + 22px);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;text-align:center}
#mvWho{color:var(--amber);font:900 13px system-ui,sans-serif;letter-spacing:.2em;text-transform:uppercase}
#mvWho:empty{display:none}
#mvText{margin:0;max-width:560px;color:var(--ink);font:700 clamp(18px,4.6vw,26px)/1.3 system-ui,sans-serif;transition:opacity .35s}
#mvAsk:empty{display:none}
#mvAsk .btn{min-width:150px}
#mvCard{position:absolute;inset:0;background:#000;display:flex;align-items:center;justify-content:center;color:var(--ink);font:900 clamp(26px,7vw,44px) system-ui,sans-serif;opacity:0;pointer-events:none;transition:opacity .5s}
#mvCard.on{opacity:1;transition:none}
#mvSkip{position:absolute;top:calc(var(--st) + 12px);right:14px;border:0;border-radius:999px;padding:8px 16px;color:var(--ink);font:800 14px system-ui,sans-serif;z-index:2}
#scrim.on{display:block}
#cutMenu{position:fixed;z-index:9;display:none;border-radius:16px;padding:6px;gap:6px;flex-direction:column}
#cutMenu.on{display:flex}#cutMenu.who{padding:12px;gap:10px}#cutWho{margin:0;max-width:220px;font:750 15px/1.35 Figtree,system-ui,sans-serif;color:#fff3df}
#cutMenu button{min-height:44px;border:0;border-radius:12px;background:rgba(255,230,190,.1);font:850 14px system-ui,sans-serif;padding:0 16px}

#asks{border:0;min-height:44px;padding:6px 12px;display:flex;flex-wrap:wrap;align-items:center;gap:4px 7px;font:900 10.5px Figtree,system-ui,sans-serif;text-align:left}
#asks .ah{text-transform:uppercase;letter-spacing:.06em;color:#ffe08a}
#asks .pips{display:flex;gap:4px}
#asks .pips i{width:11px;height:11px;border-radius:50%;border:2px solid #f6f1e4;opacity:.75}
#asks .pips i.ok{background:#ffcf7a;border-color:#ffcf7a;opacity:1}
#asks .al{flex-basis:100%;display:flex;flex-direction:column;gap:3px;padding:2px 0 2px}
#asks .al em{font-style:normal;font-weight:800;color:rgba(246,241,228,.75)}
#asks .al em.ok{color:var(--ok)}
#story .who{display:flex;flex-direction:column;margin-bottom:6px}
#story .who b{font-size:20px;font-weight:900}
#story .who span{font:800 12px system-ui,sans-serif;color:var(--amber2);text-transform:uppercase;letter-spacing:.06em}
#storyText{font-size:17px;color:var(--ink)!important}
#storyBtns{display:flex;flex-direction:column;gap:8px}
#storyBtns .btn{display:flex;flex-direction:column;align-items:flex-start;text-align:left;gap:4px;padding:10px 14px;height:auto;min-height:52px}
#storyBtns small{display:flex;flex-wrap:wrap;gap:4px}
#storyBtns small i{font:800 11px system-ui,sans-serif;font-style:normal;border-radius:999px;padding:2px 8px;background:rgba(255,230,190,.14)}
/* on the amber button a chip is dark glass, so its green, amber and red words can be read */
#storyBtns .btn:not(.ghost) small i{background:rgba(38,20,10,.86);color:var(--ink)}
#storyBtns small i.up,#storyBtns .btn:not(.ghost) small i.up{color:var(--ok)}
#storyBtns small i.down,#storyBtns .btn:not(.ghost) small i.down{color:var(--hot)}
#storyBtns small i.gamble,#storyBtns .btn:not(.ghost) small i.gamble{color:var(--amber2)}
body.morning #endNight,body.morning #decoTabs,body.morning #padCard{display:none!important}
#resCheers h4{margin:4px 0;font:900 13px system-ui,sans-serif;text-transform:uppercase;letter-spacing:.06em;color:var(--amber2)}
#resCheers small{display:block;margin:4px 0 10px;color:var(--ink2);font-weight:700}
.nextch{padding:0 4px 6px}
/* TONIGHT'S PRICES: a group a row, three buttons each */
#sayBubble{position:fixed;left:0;top:0;z-index:8;max-width:min(300px,calc(100% - 32px));padding:10px 14px 12px;border-radius:18px;background:#fff6e6;color:#2a1608;box-shadow:0 6px 24px rgba(0,0,0,.45);opacity:0;visibility:hidden;transition:opacity .2s,visibility .2s;pointer-events:none}
#sayBubble.on{opacity:1;visibility:visible}
#sayBubble span{display:block;font:800 17px/1.3 system-ui,sans-serif}
#sayBubble::after{content:'';position:absolute;left:50%;bottom:-9px;margin-left:-9px;border:9px solid transparent;border-bottom:0;border-top-color:#fff6e6}
.weekline{flex:none;padding:4px 6px 8px;font:800 13px/1.35 system-ui,sans-serif;color:var(--ink2)}
/* press feedback: everything you tap gives a little */
.btn,.item,.bub,.tag,#decoTabs button,#asks,#menuBtn,#meBtn,#dumpBtn{transition:transform .09s ease-out,filter .09s}
.btn:active,.item:active:not(.locked),.bub:active,.tag:active,#decoTabs button:active,#asks:active,#menuBtn:active,#meBtn:active,#dumpBtn:active{transform:scale(.95);filter:brightness(1.12)}
.acct{font:750 13px/1.4 system-ui,sans-serif;color:var(--ink2);margin:-4px 0 12px}
/* THE CARDS AS APP SHEETS: the after hours look (a grab handle, a small amber line over a big title, tiles, pills) */
.card.sheet{background:linear-gradient(180deg,rgba(46,30,22,.95),rgba(24,15,11,.97));border:1px solid rgba(255,220,170,.16);padding:8px 16px 14px;box-shadow:0 -10px 40px rgba(0,0,0,.45)}
.card.sheet .grab{display:block;width:42px;height:5px;border-radius:3px;background:rgba(255,230,190,.28);margin:0 auto 10px}
.card .eb{display:block;font:900 10.5px system-ui,sans-serif;letter-spacing:.14em;text-transform:uppercase;color:var(--amber2);opacity:.85}
.card h2{letter-spacing:-.01em}
.card .sh{margin:14px 2px 2px;font:900 11.5px system-ui,sans-serif;letter-spacing:.12em;text-transform:uppercase;color:var(--amber2)}
.card .btns.stick{position:sticky;bottom:-14px;margin:12px -16px -14px;padding:10px 16px 14px;background:linear-gradient(180deg,rgba(24,15,11,0),rgba(24,15,11,.97) 30%)}
.cPic{flex:none;width:64px;height:64px;border-radius:20px;overflow:hidden;background:radial-gradient(circle at 50% 35%,rgba(255,207,122,.35),rgba(255,179,71,.08) 70%);box-shadow:inset 0 0 0 1px rgba(255,220,170,.18)}
.cPic img{width:100%;height:100%;object-fit:cover;opacity:0;transition:opacity .25s}.cPic img.on{opacity:1}
/* the night's card */
#resTitle{font-size:28px;margin-top:2px}
#results.won #resTitle{color:var(--amber2)}
#resLine{margin-bottom:10px}
.hero{display:flex;align-items:center;gap:14px;padding:14px;border-radius:20px;background:linear-gradient(180deg,rgba(255,207,122,.16),rgba(255,179,71,.05));box-shadow:inset 0 0 0 1px rgba(255,220,170,.16)}
.hero .big{flex:1;min-width:0}
.hero .big small{display:block;font:850 11px system-ui,sans-serif;letter-spacing:.1em;text-transform:uppercase;color:var(--ink2)}
.hero .big b{display:block;font:950 38px/1.05 system-ui,sans-serif;font-variant-numeric:tabular-nums;color:var(--ink)}
.hero .bar{height:8px;border-radius:4px;background:rgba(255,230,190,.12);margin:8px 0 4px;overflow:hidden}
.hero .bar s{display:block;height:100%;border-radius:4px;background:linear-gradient(90deg,var(--amber),var(--amber2));transition:width .8s cubic-bezier(.3,.8,.3,1)}
.hero .bar.miss s{background:linear-gradient(90deg,#c0583a,#e08a5a)}
.hero .big em{font:800 12px system-ui,sans-serif;font-style:normal;color:var(--ink2)}
.hero .rate{flex:none;text-align:center}
.hero .rate b{display:block;font:950 28px/1 system-ui,sans-serif;color:var(--amber2)}
.hero .rate .stars{display:block;font-size:13px;margin-top:4px;letter-spacing:1px}
.hero .rate small{display:block;font:850 10.5px system-ui,sans-serif;letter-spacing:.1em;text-transform:uppercase;color:var(--ink2);margin-top:3px}
#resTiles,#restTiles{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:10px 0 4px}
#resTiles div,#restTiles div{border-radius:16px;padding:10px 8px;text-align:center;background:rgba(255,230,190,.07);box-shadow:inset 0 0 0 1px rgba(255,220,170,.1)}
#resTiles b,#restTiles b{display:block;font:950 22px/1.1 system-ui,sans-serif;font-variant-numeric:tabular-nums}
#resTiles small,#restTiles small{display:block;font:800 11px/1.2 system-ui,sans-serif;color:var(--ink2);margin-top:3px}
/* THE PAUSE CARD and the count back in (play.js, "rest"). The take is the HUD's pint, the next line is the chapter card's.
   The count is a beer mat over the room: the mat is placed by its parent, so the number inside is free to animate. */
#restTitle{font-size:28px;margin:2px 0 10px}
.pintG{flex:none;display:block;width:42px;height:62px;padding:0 3px 4px;background:#f6e9cc;clip-path:polygon(0 0,100% 0,85% 100%,15% 100%)}
.pintG>i{display:block;position:relative;width:100%;height:100%;background:#22130b;clip-path:polygon(0 0,100% 0,84% 100%,16% 100%);overflow:hidden}
.pintG s{position:absolute;left:0;right:0;bottom:0;background:linear-gradient(180deg,#ffd978,#f2a431 55%,#d9831c)}
.pintG s::before{content:"";position:absolute;left:0;right:0;top:0;height:8px;max-height:100%;background:#fff8e8;border-radius:0 0 6px 6px}
#restHero .big em{font-size:14px}
#restHero .togo{flex:none;text-align:right;font:900 15px system-ui,sans-serif;color:var(--amber2)}
#restHero .togo b{display:block;font:950 22px/1.05 system-ui,sans-serif;font-variant-numeric:tabular-nums}
#restHero .togo small{font:800 12px system-ui,sans-serif;color:var(--ink2)}
#restHero .togo.met{color:var(--ok)}
#restTiles b{display:flex;align-items:center;justify-content:center;gap:5px;min-height:26px;white-space:nowrap}
#restTiles b i{font:900 12px system-ui,sans-serif;font-style:normal;color:var(--ink2);margin-left:-2px}
#restTiles svg.mood{width:24px;height:24px}
#restTiles .tk{display:flex;flex-wrap:wrap;justify-content:center;max-width:62px}#restTiles .tk svg{width:20px;height:20px}
#restNext{margin:12px 0 0;padding:10px 14px;border-radius:16px;background:rgba(255,230,190,.07);box-shadow:inset 0 0 0 1px rgba(255,220,170,.1)}
#restNext small{display:block;font:900 10.5px system-ui,sans-serif;letter-spacing:.12em;text-transform:uppercase;color:var(--amber2)}
#restNext b{display:block;margin-top:2px;font:850 15.5px/1.3 system-ui,sans-serif}
#restGo{min-height:56px;font-size:18px}
body.resting #troubleCard,body.resting #fight,body.resting #goal{visibility:hidden!important}
.mrow[hidden],#countIn[hidden]{display:none}.mrow[hidden]+.mrow{border-top:0}
#countIn{position:fixed;inset:0;z-index:20;display:flex;flex-direction:column;align-items:center;justify-content:flex-start;gap:12px;width:100%;padding:46vh 0 0;border:0;background:none;color:var(--ink);outline:none}
#countIn .mat{width:132px;height:132px;border-radius:50%;display:grid;place-items:center;background:radial-gradient(circle,#fff6e0 0 56%,#c4622d 56.5% 60%,#fff6e0 60.5% 64%,#f0dcb4 64.5%);box-shadow:0 0 0 3px #c79a5a,0 12px 26px rgba(0,0,0,.55),inset 0 -4px 8px rgba(120,70,20,.25)}
#countN{display:block;font:900 72px/1 Fraunces,Georgia,serif;font-variant-numeric:lining-nums;color:#3a2217}
#countIn small{font:850 13px Figtree,system-ui,sans-serif;padding:7px 14px;border-radius:99px;background:rgba(24,14,10,.8)}
/* the guests the pub had no seat for (the night's card), and the chapter card: what the next chapter asks for, ticked off */
#resLost{white-space:pre-line;margin:8px 0 0;padding:9px 12px;border-radius:14px;background:rgba(255,138,61,.12);box-shadow:inset 0 0 0 1px rgba(255,138,61,.3);color:var(--ink);font-weight:800;font-size:13.5px}
#resChap{display:flex;align-items:center;justify-content:space-between;gap:8px;width:100%;min-height:44px;margin-top:8px;padding:8px 12px;border:0;border-radius:12px;background:rgba(255,230,190,.08);color:var(--amber2);font:800 13px system-ui,sans-serif;text-align:left}
#chapCard{z-index:10}

#chapList{display:grid;gap:6px;margin:10px 0 12px}
#chapList div{display:flex;align-items:center;gap:10px;padding:10px 12px;border-radius:14px;background:rgba(255,230,190,.06);font-weight:800;font-size:14px}
#chapList div i{flex:none;width:22px;height:22px;border-radius:50%;display:grid;place-items:center;font-style:normal;font-size:13px;background:rgba(255,138,138,.16);color:#ff8a8a}
#chapList div.ok{color:var(--ink2)}#chapList div.ok i{background:rgba(95,211,138,.18);color:var(--ok)}
#chapNext{margin:0 0 12px;padding:12px 14px;border-radius:16px;background:linear-gradient(180deg,#ffc869,#f09a2e);color:#2a1608}
#chapNext small{display:block;font:900 10px system-ui,sans-serif;letter-spacing:.18em;text-transform:uppercase}
#chapNext b{display:block;font:900 16px/1.25 system-ui,sans-serif;margin-top:2px}

#resCheers{margin-top:10px;padding:12px;border-radius:16px;background:rgba(255,230,190,.06)}
#resCheers .needs{gap:6px}
#resCheers .needs i{border-radius:999px;padding:3px 9px;background:rgba(255,230,190,.08)}
#resFeats .feat{display:flex;gap:10px;align-items:center;margin:10px 0 0}
#resFeats .feat .fi{flex:none;width:40px;height:40px;border-radius:12px;display:flex;align-items:center;justify-content:center;font-size:22px;background:linear-gradient(180deg,var(--amber2),var(--amber));color:#2a1608;box-shadow:0 3px 10px rgba(255,160,60,.35)}
#results .rows{margin:6px 2px 4px}
#resMore{margin:8px 0 0;border-radius:14px;background:rgba(255,230,190,.06)}
#resMore summary{cursor:pointer;list-style:none;padding:12px 14px;font:850 14px system-ui,sans-serif;color:var(--ink)}
#resMore summary::-webkit-details-marker{display:none}
#resMore summary::after{content:'›';float:right;color:var(--amber2);transition:transform .2s}
#resMore[open] summary::after{transform:rotate(90deg)}
#resMore .rows{margin:0;padding:0 14px 12px}
/* the morning */
#story .who{flex-direction:row;align-items:center;gap:12px;margin-bottom:10px}
#story .who > span:last-child{display:flex;flex-direction:column;min-width:0;font:inherit;text-transform:none;letter-spacing:0;color:var(--ink)}
#story .who #storyRole{font:800 12px system-ui,sans-serif;color:var(--ink2);text-transform:none;letter-spacing:0}
#story .who .eb{font-size:10.5px}
#storyText{position:relative;padding:12px 14px;border-radius:18px;background:rgba(255,243,223,.1);box-shadow:inset 0 0 0 1px rgba(255,220,170,.14)}
#storyText::before{content:'';position:absolute;left:24px;top:-7px;width:14px;height:14px;transform:rotate(45deg);background:rgba(58,42,34,1);box-shadow:-1px -1px 0 rgba(255,220,170,.14)}
#storyBtns .btn{position:relative;padding-right:36px}
#storyBtns .btn::after{content:'›';position:absolute;right:14px;top:50%;transform:translateY(-50%);font:900 24px system-ui,sans-serif;opacity:.6}
/* the pad */
.padTop{display:flex;align-items:center;gap:12px;margin-bottom:8px}
.padTop > span{flex:1;min-width:0}
.padTop h2{margin:0}
.padIc{flex:none;width:64px;height:64px;border-radius:16px;overflow:hidden;background:radial-gradient(circle at 50% 38%,rgba(255,214,160,.4),rgba(0,0,0,.25) 78%);box-shadow:inset 0 0 0 1px rgba(255,220,170,.18)}
.padIc img{display:block;width:100%;height:100%;object-fit:contain}
#padPrice{flex:none}
#padMore{margin:-4px 0 12px;display:flex;flex-direction:column;gap:6px}
#padMore .tags{display:flex;flex-wrap:wrap;gap:6px}
#padMore .tags i{font:850 12px system-ui,sans-serif;font-style:normal;border-radius:999px;padding:4px 10px;background:rgba(255,230,190,.1);color:var(--amber2)}
/* the menu, as a settings screen */
.menuHead{display:flex;align-items:center;gap:12px;margin:0 0 10px}
.menuHead > span{display:flex;flex-direction:column;min-width:0}
.menuHead b{font-size:22px;font-weight:900;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.menuHead small:last-child{font:800 13px system-ui,sans-serif;color:var(--ink2)}
.mlist{margin:12px 0 0;border-radius:18px;overflow:hidden;background:rgba(255,230,190,.07);box-shadow:inset 0 0 0 1px rgba(255,220,170,.1)}
.mrow{display:flex;align-items:center;gap:12px;width:100%;min-height:54px;padding:0 14px;border:0;background:none;color:var(--ink);font:800 16px system-ui,sans-serif;text-align:left}
.mrow + .mrow{border-top:1px solid rgba(255,220,170,.1)}
.mrow > span{flex:1}
.mrow:active{background:rgba(255,230,190,.08)}
.mi{flex:none;width:32px;height:32px;border-radius:10px;display:flex;align-items:center;justify-content:center;background:rgba(255,191,92,.16);color:var(--amber2)}
.mi svg{width:19px;height:19px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.mrow .chev{font:900 22px system-ui,sans-serif;color:var(--ink2)}
.mrow small{font:800 13px system-ui,sans-serif;color:var(--ink2)}
.mrow.danger{color:#ff9a8a}.mrow.danger .mi{background:rgba(255,110,90,.14);color:#ff9a8a}
.tog{flex:none;width:46px;height:28px;border-radius:14px;background:rgba(255,230,190,.18);position:relative;transition:background .2s}
.tog s{position:absolute;left:3px;top:3px;width:22px;height:22px;border-radius:50%;background:#fff3df;box-shadow:0 2px 5px rgba(0,0,0,.35);transition:transform .2s}
.mrow[aria-pressed="true"] .tog{background:linear-gradient(180deg,var(--amber2),var(--amber))}
.mrow[aria-pressed="true"] .tog s{transform:translateX(18px)}
#menu .btns:not(.stick){margin-top:2px}
#chooseBtns{display:flex;flex-direction:column;gap:8px}
#chooseBtns .btn{display:flex;flex-direction:column;align-items:flex-start;text-align:left;gap:2px;height:auto;min-height:56px;padding:10px 14px}
#chooseBtns small{font:750 13px system-ui,sans-serif;opacity:.85}

.gGrid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;flex:none}
.gDay{position:relative;display:flex;flex-direction:column;align-items:center;gap:1px;padding:8px 4px 8px;border-radius:16px;background:rgba(255,236,205,.09);box-shadow:inset 0 0 0 1px var(--f10)}
.gDay small{font:800 11.5px Figtree,sans-serif;color:var(--f80)}
.gDay b{font:900 17px Figtree,sans-serif;font-variant-numeric:tabular-nums}

.gDay.done{background:rgba(30,17,10,.3)}.gDay.done b{color:var(--teal);font-size:13.5px;line-height:21px}
.gDay.now,.gBig.now{background:rgba(255,236,205,.18);box-shadow:inset 0 0 0 2.5px #f2c46e}
.gBig{display:flex;align-items:center;gap:12px;padding:8px 14px 8px 8px;border-radius:18px;background:rgba(255,236,205,.09);box-shadow:inset 0 0 0 1px var(--f10);flex:none}
.gBig .pic{width:92px;height:92px;flex:none;border-radius:14px;overflow:hidden;display:flex;align-items:center;justify-content:center;background:radial-gradient(circle at 50% 30%,rgba(255,214,150,.34),rgba(30,17,10,.4));box-shadow:inset 0 0 0 1px var(--f10)}
.gBig .pic img,.gWon .pic img{width:100%;height:100%;object-fit:contain;opacity:0;transition:opacity .2s}.gBig .pic img.on,.gWon .pic img.on{opacity:1}
.gBig .t{min-width:0;flex:1}
.gBig small{display:block;font:800 11.5px Figtree,sans-serif;color:var(--f80)}
.gBig b{display:block;font:900 17px/1.2 Fraunces,Georgia,serif;margin:1px 0 3px}
.gBig p,.gLine{margin:0;font:700 13px/1.35 Figtree,sans-serif;color:var(--f80)}
.gLine{text-align:center;flex:none}
.gLine.held{color:var(--foam);padding:9px 12px;border-radius:13px;background:rgba(30,17,10,.35)}
.gLine.note{color:#ffd9a0;padding:9px 10px;margin-bottom:8px;border-radius:13px;background:#33200f}
.gFoot{position:sticky;bottom:-2px;flex:none;padding:6px 0 2px;margin-top:auto;background:linear-gradient(180deg,rgba(69,43,30,0),#472d20 24%)}

.gGo>span{display:flex;flex-direction:column;justify-content:center;align-items:center;min-height:54px;border-radius:17px;padding:4px 12px;background:linear-gradient(180deg,#3e9a68,#24704a 60%,#1b5a3b);box-shadow:inset 0 2px 0 rgba(255,255,255,.3),inset 0 -5px 0 rgba(0,0,0,.2)}
.gGo b{font:900 21px/1.1 Fraunces,Georgia,serif;text-shadow:0 2px 0 rgba(0,0,0,.25)}
.gGo small{font:800 12px Figtree,sans-serif;color:rgba(255,244,226,.88);max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.gGo:active{transform:translateY(2px)}.gGo[disabled]{opacity:.7}
.gSaid{text-align:center;padding:7px 8px;min-height:54px;display:flex;flex-direction:column;justify-content:center}
.gSaid b{font:900 21px/1.15 Fraunces,Georgia,serif}.gSaid small{font:700 13px Figtree,sans-serif;color:var(--f80);margin-top:2px}
.gWon{display:flex;flex-direction:column;align-items:center;text-align:center;gap:4px}
.gWon .pic{width:min(210px,52vw);aspect-ratio:1;border-radius:24px;overflow:hidden;background:radial-gradient(circle at 50% 34%,rgba(255,220,160,.55),rgba(30,17,10,.28) 72%);box-shadow:inset 0 0 0 1px var(--f10)}
.gWon b{font:900 25px/1.15 Fraunces,Georgia,serif;margin-top:4px}
.gWon p{margin:0;font:700 14px/1.35 Figtree,sans-serif;color:var(--f80)}
.gTags{display:flex;flex-wrap:wrap;justify-content:center;gap:7px;margin-top:5px}
.gTags i{font:850 13px Figtree,sans-serif;font-style:normal;padding:7px 12px;border-radius:11px;background:rgba(30,17,10,.42);box-shadow:inset 0 0 0 1px rgba(232,186,110,.4)}
.credit{margin:6px 2px 0;color:var(--f55);font:600 12px Figtree,sans-serif}
/* short phones: everything moves up together */

/* a very short phone: three buttons down the right are clear of the name only without their words (still read aloud) */

/* a computer: the pub fills the screen; the home sits in a column on the left */

/* on a computer the gift goes over the left column, clear of the pub's name on the shopfront */

/* A PHONE TURNED SIDEWAYS (the owner, 2026-12-07: "if you play on a phone rotated sideways it should also have a
   horizontal layout"). The room is fitted into what the HUD leaves (render.js, "resize"). The HUD shrinks to the edges:
   a slim top bar, the stations in a column of small tiles on the right, the tray and the goal along the bottom. */
@media (orientation:landscape) and (max-height:520px){
  #top{padding:calc(var(--st) + 12px) max(8px,env(safe-area-inset-right)) 0 max(8px,env(safe-area-inset-left));gap:6px}
  #top::before{top:calc(var(--st) + 3px);height:3px}
  .plq{min-height:36px;padding:3px 9px 4px}
  .plq small{font-size:9px}
  .plq b{font-size:15px}
  #dial{font-size:24px}#goalBar{width:17px;height:25px}.star{width:18px;height:18px;font-size:11px}
  #menuBtn{width:44px;height:44px;margin:-3px 0}
  #chips{top:calc(var(--st) + 56px)}#eventChip,#hhChip,#lineChip,#wxChip{padding:5px 10px;font-size:11px}
  body #tray,body:not(.quiet):not(.stations) #tray{left:max(10px,env(safe-area-inset-left));bottom:calc(var(--sb) + 10px);max-width:42vw;gap:11px;--ts:30px}
  body.pov #tray,body.after #tray{bottom:calc(var(--sb) + 10px)}
  #trayItems{padding:4px 19px}#dumpBtn{width:40px;height:40px;font-size:9.5px}
  #rack .gl svg{width:18px;height:18px}#rack .gl b{font-size:12px}#rack{padding:3px 6px 1px}
  body.stations #meBtn{left:max(8px,env(safe-area-inset-left));bottom:calc(var(--sb) + 96px);min-height:38px;padding:4px 10px}
  body.shop{--dock:0px;--side:calc(68px + env(safe-area-inset-right,0px))}
  #decoTabs{--dockX:110%;--dockY:0;left:auto;top:calc(var(--st) + 58px);bottom:0;width:var(--side);height:auto;margin:0;flex-direction:column;border-radius:12px 0 0;padding:6px calc(4px + env(safe-area-inset-right,0px)) max(6px,var(--sb)) 8px;gap:3px;box-shadow:-5px 0 14px rgba(0,0,0,.4)}
  #decoTabs button+button::before{display:none}#decoTabs b{margin-left:4px}
  #decoTabs::before{display:block;top:0;bottom:0;right:auto;width:4px;height:auto;border-radius:12px 0 0;background:linear-gradient(90deg,#f8dea2,#c8923f 55%,#74501f)}
  #endNight{left:auto;right:calc(var(--side,0px) + 10px);width:176px;min-height:48px;font-size:16px;bottom:calc(var(--sb) + 8px)}
  body.after #goal{left:max(10px,env(safe-area-inset-left));right:calc(var(--side) + 196px)}body.early #goal{left:max(10px,env(safe-area-inset-left));right:calc(var(--side) + 10px)}body.early #askQ{right:calc(var(--side) + 6px)}body.shop:not(.decorating) #goal{bottom:calc(var(--sb) + 8px)}
  body.decorating #goal{right:calc(var(--side) + var(--sheet) + 14px)}#placeBar{right:calc(var(--side,0px) + 8px)}
  body:not(.shop):not(.stations) #goal{left:0;right:0}body.quiet:not(.trayaway):not(.shop) #goal{left:44vw;right:60px}
  #goal{left:44vw;right:120px;bottom:calc(var(--sb) + 8px);padding:0}
  #goalText{font-size:13px;padding:8px 12px;border-radius:14px}
  /* an upgrade's card sits on the right, clear of the spot the camera is showing */
  body.shop #padCard{left:auto;right:calc(var(--side) + 6px);bottom:6px;width:min(40vw,400px);transform:translateX(135%)}
  body.shop #padCard.on{transform:none}
  /* the pause card docks there too, so the room and the guests are seen beside it */
  #restCard{left:auto;right:max(6px,env(safe-area-inset-right));bottom:6px;width:min(46vw,400px);max-height:calc(100% - 12px);transform:translateX(115%);padding-top:12px}
  #restCard.on{transform:none}
  #restCard .grab{display:none}
  #restTitle{font-size:22px;margin:0 0 6px}
  #restHero{padding:8px 14px}#restHero .big b{font-size:26px}#restHero .big em{display:inline}.pintG{width:32px;height:48px}
  #restTiles{margin:8px 0 0}#restTiles div{padding:6px 6px}#restTiles b{font-size:19px}
  #restNext{margin-top:8px;padding:7px 12px}#restNext b{font-size:14px}
  #restCard .btns.stick{margin-top:4px}#restGo{min-height:48px}
  /* the gap in the top bar: the bar and its guests stay in view */
  #countIn{padding:calc(var(--st) + 6px) 0 0;gap:6px}#countIn .mat{width:92px;height:92px}#countN{font-size:50px}#countIn small{padding:4px 11px;font-size:12px}
  body.carded #endNight{display:none}
  /* Decorate is a panel on the right, as on a computer, so the room stays in view beside it */
  /* it reaches the top of the screen, so after hours the stars hang beside the cash, and it leaves the three of them room */
  body.shop{--sheet:max(260px,min(46vw,420px,100vw - var(--side) - max(8px,env(safe-area-inset-left,0px)) - 312px))}
  #takePill{flex:0 1 auto}#starPlq{margin-left:0}#menuBtn{margin-left:auto;margin-right:-3px}
  #deco{left:auto;right:calc(var(--side,0px) + 6px);bottom:6px;top:calc(var(--st) + 6px);width:var(--sheet,min(46vw,420px));height:auto;border-radius:20px;transform:translateX(135%)}
  #deco.on{transform:none}
  #deco.min{transform:translateX(135%)}
  #deco .grab{display:none}

  .gGrid{grid-template-columns:repeat(6,minmax(0,1fr));gap:5px}
  .gDay{padding:5px 1px;border-radius:12px}.gDay b{font-size:14px}.gDay.done b{font-size:11px;line-height:17px}.gDay small{font-size:10px}
  .gBig{padding:5px 10px 5px 5px;gap:10px}.gBig .pic{width:62px;height:62px}.gBig b{font-size:15px}.gBig p,.gLine{font-size:12px}
  .gLine.held+.gLine{display:none}

  .gGo>span{min-height:44px}.gGo b,.gSaid b{font-size:18px}.gSaid{min-height:44px;padding:3px 8px}
  .gWon{display:grid;grid-template-columns:auto 1fr;column-gap:14px;align-items:center;text-align:left}.gWon .pic{width:124px;grid-row:1/5}.gWon b{font-size:20px;margin:0}.gTags{justify-content:flex-start}

}
@media (orientation:landscape) and (max-width:700px){#decoCash{display:none}}   /* the cash is on its plaque beside the sheet */
@media (orientation:landscape) and (max-width:600px){body.shop #clockPlq{display:none}}
/* THE POUR PANEL (the owner, 2026-12-07): pick the drink, pick each ingredient, hold, serve. On a tall screen the
   picks sit over the button and the recipe under the title. On a wide one it is a panel down the right. */
#pourTray{display:flex;justify-content:center;gap:5px;margin-top:6px}
#pourTray .tslot{width:30px;height:34px;border-radius:9px;display:flex;align-items:center;justify-content:center;background:rgba(20,12,9,.5);box-shadow:inset 0 0 0 1.5px rgba(255,243,223,.28)}
#pourTray .tslot.on{background:rgba(20,12,9,.8);box-shadow:inset 0 0 0 1.5px var(--amber2)}
#pourTray .tslot svg{width:22px;height:22px}
#picks,#well{display:flex;flex-wrap:wrap;justify-content:center;gap:6px;width:min(96vw,520px);pointer-events:none}
.pick,.ing{position:relative;pointer-events:auto;border:0;border-radius:14px;color:var(--ink);font:800 12px system-ui,sans-serif;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;padding:6px 4px;min-width:0;transition:transform .09s ease-out,box-shadow .12s}
.pick{flex:1 1 0;max-width:150px;height:74px}
.pick svg{width:38px;height:38px;flex:none}
.ing{flex:0 0 calc(25% - 5px);height:60px;font-size:11px}
.ing svg{width:30px;height:30px;flex:none}
.pick span,.ing span{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;line-height:1.1}
.pick.on,.ing.on{box-shadow:0 0 0 3px var(--amber),var(--lift);background:rgba(70,40,18,.92)}
.pick.off{opacity:.4}
.pick:active,.ing:active{transform:scale(.95)}
.pick .badge{position:absolute;right:-4px;top:-6px;font:900 12px system-ui,sans-serif;font-style:normal;background:var(--ok);color:#10301c;border-radius:999px;min-width:20px;padding:2px 6px}
#well.nudge{animation:wellNudge .35s}
@keyframes wellNudge{30%{transform:translateX(-6px)}70%{transform:translateX(6px)}}
#recipeCard .rcT{flex:0 0 100%;text-align:center;font:900 13px system-ui,sans-serif;letter-spacing:.08em;text-transform:uppercase;color:var(--amber2);text-shadow:0 1px 4px #000}
#recipeCard span{position:relative;overflow:hidden}
#recipeCard span svg{width:18px;height:18px;flex:none}
#recipeCard span u{position:absolute;left:0;bottom:0;height:3px;background:var(--ok);text-decoration:none}
#recipeCard span.done{opacity:1;text-decoration:none;border-color:var(--ok)}
#recipeCard span.now{box-shadow:none;border-color:var(--warn)}
#recipeCard span.bad{opacity:1;border-color:var(--bad);color:#ffd0d0}
#pourRow{display:flex;align-items:center;justify-content:center;gap:14px;width:min(96vw,520px);pointer-events:none}
#pourRow #stepBack,#mixBtn{flex:1 1 0;max-width:150px;min-height:48px;pointer-events:auto;border:0;border-radius:999px;padding:9px 12px;color:var(--ink);font:800 14px system-ui,sans-serif}
#mixBtn.off{opacity:.4;pointer-events:none}
#mixBtn.hot{background:var(--ok);color:#10301c;box-shadow:0 0 0 3px rgba(95,211,138,.35),var(--lift)}
body.mixing #hold{width:92px;height:92px}
body.pov #pour{bottom:calc(var(--sb) + 14px)}
body.mixing .pick{height:50px;flex-direction:row;gap:6px}
body.mixing .pick svg{width:30px;height:30px}
body.mixing .ing{flex:0 0 calc(20% - 5px);height:62px;font-size:10.5px;padding:5px 2px}
body.mixing .ing span{white-space:normal;text-align:center;line-height:1.05}
@media (prefers-reduced-motion:reduce){#well.nudge{animation:none}}
@media (min-aspect-ratio:1/1){
  #pour,body.pov #pour{left:auto;right:max(12px,env(safe-area-inset-right));top:calc(var(--st) + 66px);bottom:calc(var(--sb) + 56px);width:min(44vw,480px);justify-content:center;gap:10px;padding:14px;border-radius:24px;background:rgba(20,12,9,.72);box-shadow:inset 0 0 0 1px rgba(255,230,190,.1);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);pointer-events:auto}
  #pourHead,#recipeCard{position:static;transform:none;width:100%}
  #picks,#well,#pourRow{width:100%}
}
@media (min-width:1100px) and (min-height:700px){
  #pour,body.pov #pour{width:min(40vw,560px);gap:16px;padding:22px}
  #pourName{font-size:28px}#pourWait{font-size:15px}
  #pourTray .tslot{width:40px;height:44px}#pourTray .tslot svg{width:30px;height:30px}
  .pick{height:112px;max-width:none;font-size:16px;gap:6px}.pick svg{width:58px;height:58px}
  body.mixing .pick{height:72px;font-size:16px}body.mixing .pick svg{width:44px;height:44px}
  .ing,body.mixing .ing{height:92px;font-size:13.5px}.ing svg{width:44px;height:44px}
  #recipeCard span{font-size:16px;padding:6px 14px}#recipeCard span svg{width:24px;height:24px}#recipeCard .rcT{font-size:15px}
  #pourHint{font-size:17px;padding:8px 16px}
  #hold,body.mixing #hold{width:140px;height:140px;font-size:21px}
  #pourRow #stepBack,#mixBtn{min-height:60px;font-size:17px;max-width:190px}
}
@media (orientation:landscape) and (max-height:520px){
  #pour,body.pov #pour{top:calc(var(--st) + 46px);bottom:calc(var(--sb) + 8px);gap:5px;padding:8px 10px;border-radius:18px;width:min(48vw,420px)}
  #pourName{font-size:15px}#pourWait{display:none}
  #pourTray{margin-top:2px}#pourTray .tslot{width:24px;height:26px}#pourTray .tslot svg{width:18px;height:18px}
  .pick{height:48px;flex-direction:row;gap:5px;font-size:11px}.pick svg{width:28px;height:28px}
  .ing,body.mixing .ing{flex:0 0 calc(25% - 5px);height:38px;flex-direction:row;gap:3px;font-size:10px;padding:3px}.ing svg{width:22px;height:22px}
  body.mixing .pick{height:40px}
  #recipeCard{gap:4px}#recipeCard span{font-size:11px;padding:2px 7px}#recipeCard .rcT{display:none}
  #pourHint{font-size:11.500px;padding:3px 9px}
  #hold,body.mixing #hold{width:64px;height:64px;font-size:13px}
  #pourRow #stepBack,#mixBtn{min-height:40px;font-size:12.500px;padding:6px 8px}
}

/* THE REGULARS: a heart is the same shape everywhere */
.hrt{width:14px;height:14px;fill:rgba(255,230,190,.16);stroke:none;flex:none}.hrt.on{fill:#ff6f9f}
.hearts{display:inline-flex;gap:1px;flex:none}
.tag .hn{display:inline-flex;align-items:center;gap:1px;text-decoration:none;color:#ffb3cb;margin-left:3px}.tag .hn .hrt{width:11px;height:11px}
/* the usual, from a regular who knows you: a pink ribbon across the foot of the chip, inside the chip's own width */
.pat .bub.usual{min-width:52px}.pat .bub.usual>svg:not(.mood){margin-top:-6px}
.bub .ub{position:absolute;left:50%;bottom:3px;transform:translateX(-50%);display:flex;align-items:center;gap:1px;padding:1px 4px 1px 2px;border-radius:7px;background:#c8407a;color:#fff;font:850 9px/11px Figtree,system-ui,sans-serif;font-style:normal;white-space:nowrap}
.bub .ub .hrt{width:9px;height:9px;fill:#fff}
.float.heart{background:none;border:0;box-shadow:none;padding:0}.float.heart .hrt{width:24px;height:24px;filter:drop-shadow(0 2px 3px rgba(0,0,0,.6))}.float.heart.up .hrt{width:38px;height:38px}
/* something won: a small card under the top bar. It takes no tap. */
#won{position:fixed;left:16px;right:16px;margin:0 auto;width:fit-content;top:calc(var(--st) + 128px);z-index:8;pointer-events:none;display:flex;align-items:center;gap:11px;padding:8px 18px 8px 9px;border-radius:18px;opacity:0;transform:translateY(-16px) scale(.94);transition:transform .26s cubic-bezier(.2,.9,.3,1.3),opacity .2s;font-family:Figtree,system-ui,sans-serif;
  background:repeating-linear-gradient(93deg,rgba(0,0,0,0) 0 6px,rgba(0,0,0,.08) 6px 7px,rgba(0,0,0,0) 7px 15px),linear-gradient(180deg,#66422b,#3a2217);box-shadow:inset 0 0 0 1.5px #e3b468,inset 0 0 0 3px rgba(26,14,8,.7),0 8px 22px rgba(0,0,0,.5)}
#won.on{opacity:1;transform:none}
#lockBtn small{display:block;margin-top:1px;font:800 12px/1.2 system-ui,sans-serif;opacity:.78}
#won i{flex:none;width:46px;height:46px;display:flex}#won i svg{width:100%;height:100%}
#won span{display:flex;flex-direction:column;min-width:0}#won b{font:900 17px/1.15 Fraunces,Georgia,serif;color:#fff3df}#won small{font-weight:800;font-size:13px;color:#ffdca0}

/* on the night card */
#resMet h4,#bookList h4{margin:14px 2px 6px;font:900 13px system-ui,sans-serif;text-transform:uppercase;letter-spacing:.06em;color:var(--amber2)}
.metRow{display:flex;align-items:center;gap:10px;padding:6px 10px 6px 6px;border-radius:16px;background:rgba(255,230,190,.06)}.metRow + .metRow{margin-top:6px}
.metRow.up{background:linear-gradient(90deg,rgba(255,111,159,.24),rgba(255,111,159,.06));box-shadow:inset 0 0 0 1px rgba(255,140,175,.35)}
.metRow .cPic{width:44px;height:44px}.metRow>span:nth-child(2){flex:1;min-width:0;display:flex;flex-direction:column}.metRow b{font-weight:900;font-size:15px}.metRow small{font-weight:700;font-size:12.5px;color:var(--ink2)}
.wonRow{display:flex;flex-wrap:wrap;gap:8px 6px}.wonRow span{width:62px;display:flex;flex-direction:column;align-items:center;gap:3px;text-align:center}.wonRow svg{width:52px;height:52px;filter:drop-shadow(0 3px 5px rgba(0,0,0,.45))}.wonRow small{font:800 11px/1.15 system-ui,sans-serif;color:var(--ink2)}
#resTom{margin-top:10px;padding:12px;border-radius:18px;background:linear-gradient(180deg,rgba(96,110,190,.26),rgba(60,50,110,.14));box-shadow:inset 0 0 0 1px rgba(170,180,255,.2)}
.tomTop{display:flex;align-items:center;gap:10px}.tomTop i{flex:none;width:40px;height:40px;border-radius:12px;background:rgba(20,18,50,.5);display:flex;align-items:center;justify-content:center}.tomTop i svg{width:26px;height:26px;fill:none}
.tomTop small{display:block;font:900 11px system-ui,sans-serif;letter-spacing:.12em;text-transform:uppercase;color:#c9d0ff}.tomTop b{font:900 22px/1.1 Fraunces,Georgia,serif}
.tomTags{display:flex;flex-wrap:wrap;gap:6px;margin-top:9px}.tomTags i{font:800 12px system-ui,sans-serif;font-style:normal;border-radius:999px;padding:4px 10px;background:rgba(255,243,223,.1)}
.tomBig{display:flex;align-items:center;gap:10px;margin-top:9px;padding:8px 10px;border-radius:14px;background:linear-gradient(90deg,rgba(255,196,80,.28),rgba(255,196,80,.08));box-shadow:inset 0 0 0 1px rgba(255,207,122,.4)}.tomBig svg{flex:none;width:46px;height:46px}.tomBig span{display:flex;flex-direction:column}.tomBig b{font-weight:900;font-size:16px}.tomBig small{font-weight:700;font-size:12.5px;color:var(--ink2)}
.tomBig.short{background:rgba(255,243,223,.06);box-shadow:inset 0 0 0 1px rgba(255,220,170,.14)}.tomBig.short svg{filter:grayscale(1);opacity:.55}
.tomBook{margin-top:9px;font-weight:750;font-size:13.5px;color:var(--ink)}
.tomDue{display:grid;grid-template-columns:repeat(auto-fit,minmax(72px,1fr));gap:6px;margin-top:10px}
.due{display:flex;flex-direction:column;align-items:center;text-align:center;gap:2px;padding:8px 2px;border-radius:14px;background:rgba(20,14,30,.28)}.due .cPic{width:54px;height:54px}.due b{font-weight:900;font-size:14px}.due small{font:750 11px/1.2 system-ui,sans-serif;color:var(--ink2)}.due .hrt{width:12px;height:12px}
.due.near{box-shadow:inset 0 0 0 1px rgba(255,140,175,.45)}.due.near small{color:#ffb3cb}
.lnk{display:flex;align-items:center;justify-content:space-between;width:100%;min-height:44px;margin-top:8px;padding:8px 12px;border:0;border-radius:12px;background:rgba(255,230,190,.08);color:var(--amber2);font:800 13px system-ui,sans-serif}
/* the book */
#bookTabs{display:flex;gap:6px;margin:8px 0 10px}#bookTabs button{flex:1;min-height:44px;border:0;border-radius:13px;background:rgba(255,230,190,.08);color:var(--ink2);font:850 15px system-ui,sans-serif}#bookTabs button.on{background:linear-gradient(180deg,var(--amber2),var(--amber));color:#2a1608}
.reg{display:flex;gap:11px;align-items:flex-start;padding:10px;border-radius:18px;background:rgba(255,230,190,.07);box-shadow:inset 0 0 0 1px rgba(255,220,170,.09)}.reg + .reg{margin-top:8px}
.reg .cPic{width:64px;height:64px}.reg.nw .cPic img{filter:grayscale(.7) brightness(.72)}
.rm{flex:1;min-width:0}.rt{display:flex;align-items:center;justify-content:space-between;gap:8px}.rt b{font-weight:900;font-size:17px}
.card .rm p{margin:1px 0 6px;font-weight:700;font-size:13px;color:var(--ink2)}
.rf{display:flex;flex-wrap:wrap;gap:5px}.rf span{display:flex;align-items:center;gap:4px;font:800 12px system-ui,sans-serif;border-radius:999px;padding:3px 9px;background:rgba(255,230,190,.1)}.rf svg{width:17px;height:17px}
.reg small{display:block;font:750 12px system-ui,sans-serif;color:var(--ink2);margin-top:5px}.reg small.wish{color:#ffb3cb}
.rd{display:flex;gap:4px;margin-top:7px}.rd i{width:21px;height:21px;border-radius:50%;display:flex;align-items:center;justify-content:center;font:850 11px system-ui,sans-serif;font-style:normal;color:rgba(255,243,223,.4);background:rgba(255,230,190,.05)}.rd i.on{background:#c98a1c;color:#fff}
.rb{display:block;height:6px;border-radius:3px;margin-top:8px;background:rgba(255,230,190,.12);overflow:hidden}.rb s{display:block;height:100%;border-radius:3px;background:#ff6f9f}
.kp{flex:none;width:44px;height:44px;border-radius:12px;padding:6px;background:rgba(0,0,0,.25)}.kp svg{width:100%;height:100%;filter:brightness(0) invert(.75);opacity:.22}.kp.on{background:linear-gradient(180deg,#6b4226,#4a2c1a);box-shadow:inset 0 0 0 1px #d8b24a}.kp.on svg{filter:none;opacity:1}
#bookList h4{display:flex;justify-content:space-between}#bookList h4 small{color:var(--ink2);letter-spacing:0;text-transform:none;font:800 12px system-ui,sans-serif}
#coSay{position:sticky;top:-8px;z-index:1;margin:0 -2px;padding:11px 13px;border-radius:14px;background:#4a3022;box-shadow:inset 0 0 0 1px rgba(255,220,170,.2),0 6px 12px rgba(0,0,0,.3);font-weight:800;font-size:14px;min-height:44px}
.coGrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(58px,1fr));gap:8px}
.co{border:0;background:none;padding:2px;border-radius:50%;min-height:44px;aspect-ratio:1;transition:transform .12s}.co svg{display:block;width:100%;height:100%;filter:drop-shadow(0 3px 4px rgba(0,0,0,.45))}.co:not(.on) svg{filter:grayscale(1) brightness(.55);opacity:.5}.co.sel{box-shadow:0 0 0 2.5px var(--amber2)}.co:active{transform:scale(.93)}
@media (orientation:landscape) and (max-height:520px){#won{top:calc(var(--st) + 58px)}#book{width:min(780px,calc(100% - 20px))}#bookList.regs{display:grid;grid-template-columns:1fr 1fr;gap:8px}#bookList.regs .reg{margin:0}}
@media (min-width:900px) and (min-height:521px){#won{top:calc(var(--st) + 92px)}#book{width:min(820px,calc(100% - 20px))}#bookList.regs{display:grid;grid-template-columns:1fr 1fr;gap:10px}#bookList.regs .reg{margin:0}}
@media (prefers-reduced-motion:reduce){#won{transition:none}}
/* A COMPUTER'S TEXT SIZES (the owner, 2026-12-23: "on desktop the words shouldn't be tiny at the bottom", and of which
   words: "All of them"). On a wide screen nothing a player reads is under 15 px, and what sits along the bottom while you
   play is 16 to 20. Four sizes, each growing a little with the window: --t1 a small label, --t2 a line of help, --t3 what
   you play by, --t4 the goal line. It stays last in this sheet, so it wins over the sizes above it, and phones, upright
   or turned, never match it. A new label under 15 px above needs a line here. The browser check reads the sizes. */
@media (min-width:900px) and (min-height:521px){

  /* the top bar and the chalkboards */
  .plq{min-height:62px}
  .plq small{font-size:var(--t1);letter-spacing:.03em}
  #clock i{font-size:max(15px,.6em)}
  .star{font-size:16px}
  #chips{top:calc(var(--st) + 92px)}
  #eventChip,#hhChip,#lineChip,#wxChip,#asks{font-size:var(--t1);letter-spacing:.04em}
  #lineChip svg.mood{width:19px;height:19px}
  #asks .pips i{width:13px;height:13px}
  #won small{font-size:var(--t1)}
  /* over the room */
  .bub,.bub.mess,.bub.lv,.bub.tbl .dk{font-size:var(--t1)}
  .bub i{font-size:15px}
  .bub.mess svg{width:20px;height:20px}
  .bub .bang{font-size:16px}
  .pat .bub.usual{min-width:86px;min-height:62px}.pat .bub.usual>svg:not(.mood){margin-top:-16px}
  .bub .ub{bottom:7px;padding:1px 7px 1px 4px;gap:3px;font-size:15px;line-height:17px}.bub .ub .hrt{width:12px;height:12px}
  .tag,.tag em{font-size:var(--t1)}
  .tag{min-height:26px;padding:3px 10px 3px 8px}
  .tag .hn .hrt{width:13px;height:13px}
  .edgechip,.float.say,.float.big small{font-size:var(--t2)}
  .float{font-size:var(--t3)}.float.cash{font-size:18px}.float.big{font-size:26px}
  .spotTag,#cutMenu button{font-size:var(--t2)}
  /* along the bottom: the glasses, the tray, one for you, the goal line, the shop and the way to tomorrow */
  #goalText{font-size:var(--t4);max-width:min(640px,46vw);padding:12px 20px}
  #tray{gap:22px}
  #rack .gl svg{width:30px;height:30px}#rack .gl b{font-size:calc(var(--t3) + 2px)}
  #trayItems .tcount{top:-15px;padding:2px 9px 3px;font-size:var(--t2);letter-spacing:.04em}
  #dumpBtn{width:62px;height:62px;font-size:15px}
  #meBtn{font-size:var(--t3);padding:8px 14px}#meBtn small{font-size:var(--t2)}
  body #meBtn{bottom:calc(var(--sb) + 222px)}
  #endNight{font-size:var(--t4)}#decoTabs button,#decoTabs b{font-size:var(--t1)}body.after #goalText small{font-size:var(--t1)}
  body:not(.stations) #goalText,body.shop #goalText{font-size:var(--t2);padding:10px 18px;max-width:560px}#askQ{right:14px;bottom:14px}
  .wl>span{font-size:var(--t1);height:28px;padding:0 11px;border-radius:9px}.wl b{height:21px;line-height:21px;min-width:21px;border-radius:11px}.wl kbd{font-size:15px;line-height:19px;min-width:19px}.wl.k0>span{height:25px}.wl svg{width:20px;height:20px}
  #placeBar p,#placeBtns button{font-size:var(--t2)}
  /* the pour */
  #pourWait,#pourTray,#recipeCard .rcT{font-size:var(--t1)}
  #pourHint,#recipeCard span,#pourRow #stepBack,#mixBtn{font-size:var(--t3)}
  .pick,body.mixing .pick{font-size:var(--t2)}.pick .badge{font-size:15px}
  .ing,body.mixing .ing{font-size:var(--t1)}
  /* trouble */
  #troubleCard .btn{padding:0 12px;white-space:nowrap}
  #fightPips{font-size:var(--t2)}
  /* the shop: a wider panel for the bigger words */
  #deco{top:calc(var(--st) + 92px);width:clamp(520px,37vw,660px)}
  body.decorating #goal{top:calc(var(--st) + 94px);right:calc(clamp(520px,37vw,660px) + 12px)}
  #decoTop .dt small{font-size:var(--t1);letter-spacing:.08em}
  .cashChip{font-size:var(--t3)!important}.cashChip::before{width:22px;height:22px;font-size:15px}
  #decoClose{font-size:var(--t2)}
  #decoSub button{font-size:var(--t2)}
  #decoList h4,#decoList h5{font-size:var(--t1);letter-spacing:.08em}
  #decoList .note,.hintp,.weekline,.item small,.staff .sMain>small:not(.role),.staff .wage,#decoList .pieceTop small,#decoList .pieceTop em,.youCard small,.feat span{font-size:var(--t1)}
  .item b,.acts .item b{font-size:var(--t3)}.staff .sMain b{font-size:max(18px,var(--t3))}
  .item em.price,#padPrice{font-size:var(--t2)}
  .rename .nope{font-size:var(--t1)}
  .staff .role,.youCard small:first-child,.rename label{font-size:var(--t1);letter-spacing:.06em}
  .staff .st,.cand .st{grid-template-columns:62px 1fr 26px;font-size:var(--t1)}.st b{font-size:var(--t1)}
  .traits i,.needs i,.stars{font-size:var(--t1)}
  #decoList.grid,.ads{grid-template-columns:repeat(auto-fill,minmax(236px,1fr))}#decoList .grid3{grid-template-columns:repeat(auto-fill,minmax(136px,1fr))}
  .item.card2 small{-webkit-line-clamp:4}
  #decoVibe p{font-size:var(--t2)}
  .vbar{height:12px;border-radius:6px;margin-bottom:7px}
  .vkey{gap:3px 13px;font-size:var(--t2)}.vkey span{white-space:nowrap}.vkey span::before{width:11px;height:11px;border-radius:3px;margin-right:5px}
  /* the hire screen */
  #hireCard{max-width:clamp(520px,31vw,600px)}
  #hireBack,.apSay{font-size:var(--t3)}
  #hireBar small,.apSt em{font-size:var(--t1)}
  .apSt small{font-size:var(--t2)}
  .apName small,.apWage small,.apDeal small,.apPow small{font-size:var(--t1);letter-spacing:.04em}
  /* the cards: the night, the morning, an upgrade, the menu, the chapter, the book, the guide */
  .card{width:min(clamp(500px,31vw,600px),calc(100% - 20px))}
  .card p,.rows,.btn,.mrow{font-size:var(--t3)}
  .card .eb,.card .sh,#resCheers h4,#resMet h4,#bookList h4,.tomTop small{font-size:var(--t1);letter-spacing:.07em}
  .hero .big small,.hero .rate small,#restNext small,#chapNext small{font-size:var(--t1);letter-spacing:.06em}
  .hero .big em,#restHero .big em,.hero .rate .stars,#restHero .togo small,#restTiles b i{font-size:var(--t1)}
  #resTiles small,#restTiles small{font-size:var(--t1)}
  #restTiles .tk{max-width:none}
  #resLost,#resChap,#resMore summary,.lnk,.tomBook,#restNext b,#chapNext b,#chapList div{font-size:var(--t2)}
  #lockBtn{padding-top:8px;padding-bottom:8px}#lockBtn small{font-size:var(--t2)}
  #resCheers small,.metRow small,.tomBig small,.due small,.tomTags i,.wonRow small,#chooseBtns small{font-size:var(--t1)}
  .metRow b,.due b{font-size:var(--t2)}
  .feat b,.tomBig b,.lvRow b,#bookTabs button,.reg .rt b,#placeName,.rename input,.rename button{font-size:var(--t3)}
  .wonRow{gap:10px}.wonRow span{width:102px}.wonRow svg{width:58px;height:58px}
  .tomDue{grid-template-columns:repeat(auto-fit,minmax(92px,1fr))}
  #chapList div i{width:26px;height:26px;font-size:15px}
  #story .who .eb,#story .who #storyRole,#storyBtns small i,#padMore .tags i,.lvRow small,.lvRow i,.lvRow em{font-size:var(--t1)}
  #storyText{font-size:var(--t4)}
  .menuHead small:last-child,.mrow small,.acct,.card .acct{font-size:var(--t2)}
  .hrow b{font-size:var(--t3)}
  #countIn small{font-size:var(--t3)}
  #book{width:min(clamp(820px,65vw,1120px),calc(100% - 20px))}
  .card .rm p,.rf span,.reg small,#bookList h4 small{font-size:var(--t1)}
  .rd i{width:25px;height:25px;font-size:15px}
  #coSay{font-size:var(--t2)}
  /* the opening and the loading screen */
  #mvWho,#mvSkip{font-size:var(--t2)}

  .gBig p,.gLine,.gWon p,.gTags i{font-size:var(--t2)}
  .gDay small,.gDay.done b,.gBig small,.gGo small,.gSaid small,.credit{font-size:var(--t1)}

  .gBig b{font-size:max(17px,var(--t3))}

}
/* a night to start over puts one more line under the button: the round buttons make room for it */

/* the pour's panel starts under the top bar where there is height for it, and closes up where there is not */
@media (min-width:1100px) and (min-height:800px){#pour,body.pov #pour{top:calc(var(--st) + 90px)}}
@media (min-width:1100px) and (min-height:700px) and (max-height:799px){#pour,body.pov #pour{gap:11px;padding:14px 22px}}
`;
