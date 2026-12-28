/* THE SOUND of the playable round. Real recordings of real clubs on real balls (golf/play/sounds, all public domain, see
   CREDITS.md there), cut to the hit and layered by family and by how it was struck, so a pure one is heard before a word is
   read. Nothing here makes a sound until the player has touched the page, and all of it asks the game's own sound switch.
   A strike is booked ahead on the audio clock for the frame the club arrives, not fired when the frame is drawn.
   Publishes RTT_PLAY_SOUND. */
(function(){
  const V=2, BASE=(window.RTT_PLAY_BASE||'play/')+'sounds/', NAMES=['driver','driver2','tin','dink','wood','iron','iron2','iron3','wedge','wedge2','chip','sand','putt','cup','dirt','land','land2','splash','whoosh','snow'];
  const buf={}, raw={}; let ac=null, out=null, asked=false, woke=false; const log=[];
  // the file bytes are fetched with the round; they are only decoded once there is a context, which waits for a touch
  function fetchAll(){ if(asked) return; asked=true; NAMES.forEach(n=>fetch(BASE+n+'.mp3?v='+V).then(r=>r.ok?r.arrayBuffer():null).then(b=>{ raw[n]=b; if(ac) decode(ac,n); }).catch(()=>{})); }
  // where the hit starts in a decoded file: an mp3 may carry a little silence in front, and how much depends on the browser
  const start=b=>{ const d=b.getChannelData(0); let m=0; for(let i=0;i<d.length;i++){ const v=Math.abs(d[i]); if(v>m) m=v; } for(let i=0;i<d.length;i++) if(Math.abs(d[i])>m*.10) return Math.max(0,i/b.sampleRate-.001); return 0; };
  function decode(ctx,n){ if(!raw[n]||buf[n]) return; const b=raw[n].slice(0); try{ const p=ctx.decodeAudioData(b,q=>{ buf[n]={b:q,s:n==='whoosh'?0:start(q)}; },()=>{}); if(p&&p.catch) p.catch(()=>{}); }catch(e){} }
  function chain(ctx){ const g=ctx.createGain(), c=ctx.createDynamicsCompressor(); g.gain.value=.9; c.threshold.value=-9; c.knee.value=6; c.ratio.value=5; c.attack.value=.0015; c.release.value=.12; g.connect(c); c.connect(ctx.destination); return g; }
  // the first touch wakes it
  function wake(){ try{ if(!sfxOn()) return; const c=_sfxCtx(); if(!c) return; if(c!==ac){ ac=c; out=chain(c); } if(c.state!=='running'&&c.resume){ const q=c.resume(); if(q&&q.catch) q.catch(()=>{}); } NAMES.forEach(n=>decode(c,n)); if(!woke){ woke=true; const s=c.createBufferSource(); s.buffer=c.createBuffer(1,1,22050); s.connect(c.destination); s.start(0); } }catch(e){} }

  /* one layer. at: seconds on the clock. o: gain, rate, lp, hp, dur */
  function layer(X,name,at,o){ const q=buf[name]; if(!q) return; const {ctx,out}=X, s=ctx.createBufferSource(), g=ctx.createGain(); s.buffer=q.b; s.playbackRate.value=(o.rate||1)*(o.live?1:1+(X.rnd()-.5)*.04); let n=s;
    for(const [k,t] of [['hp','highpass'],['lp','lowpass']]) if(o[k]){ const f=ctx.createBiquadFilter(); f.type=t; f.frequency.value=o[k]; f.Q.value=.6; n.connect(f); n=f; } g.gain.value=o.g==null?1:o.g; n.connect(g); g.connect(out); s.start(Math.max(ctx.currentTime,at),q.s); }
  // a body under a hit: a short falling tone, felt more than heard
  function body(X,at,f0,f1,d,v){ const {ctx,out}=X, o=ctx.createOscillator(), g=ctx.createGain(), t=Math.max(ctx.currentTime,at); o.frequency.setValueAtTime(f0,t); o.frequency.exponentialRampToValueAtTime(f1,t+d); g.gain.setValueAtTime(.0001,t); g.gain.linearRampToValueAtTime(v,t+.003); g.gain.exponentialRampToValueAtTime(.0004,t+d); o.connect(g); g.connect(out); o.start(t); o.stop(t+d+.02); }
  function noise(X){ const c=X.ctx; if(c.__n) return c.__n; const b=c.createBuffer(1,c.sampleRate*1.2,c.sampleRate), d=b.getChannelData(0); for(let i=0;i<d.length;i++) d[i]=Math.random()*2-1; return c.__n=b; }
  function air(X,at,f0,f1,d,v,q){ const {ctx,out}=X, s=ctx.createBufferSource(), f=ctx.createBiquadFilter(), g=ctx.createGain(), t=Math.max(ctx.currentTime,at); s.buffer=noise(X); f.type='bandpass'; f.Q.value=q||1.1; f.frequency.setValueAtTime(f0,t); f.frequency.exponentialRampToValueAtTime(f1,t+d); g.gain.setValueAtTime(.0001,t); g.gain.linearRampToValueAtTime(v,t+d*.12); g.gain.exponentialRampToValueAtTime(.0004,t+d); s.connect(f); f.connect(g); g.connect(out); s.start(t); s.stop(t+d+.02); }
  function ping(X,at,fs,d,v){ fs.forEach((f,i)=>{ const {ctx,out}=X, o=ctx.createOscillator(), g=ctx.createGain(), t=Math.max(ctx.currentTime,at); o.type='triangle'; o.frequency.value=f; g.gain.setValueAtTime(.0001,t); g.gain.linearRampToValueAtTime(v/(1+i*.6),t+.002); g.gain.exponentialRampToValueAtTime(.0003,t+d/(1+i*.4)); o.connect(g); g.connect(out); o.start(t); o.stop(t+d+.02); }); }

  /* THE STRIKE. family: driver wood iron wedge chip sand putt. how: pure good thin fat toe. pw 0 to 1: how much of a swing it was.
     pure    the whole sound: the crack, the click of the ball squeezed, a body under it, then the turf
     good    the same hit with less of everything
     thin    the blade on the ball's middle: high, hard, stinging, and no ground in it
     fat     the ground first, then a dull ball
     toe     hollow and off to one side */
  const HIT={
    driver:{ pure:[['driver',0,{g:1}],['tin',0,{g:.62,rate:.94}],['driver2',.002,{g:.45}]], good:[['driver2',0,{g:.85}],['tin',0,{g:.26,rate:.9}]], thin:[['dink',0,{g:.95,rate:1.1,hp:700}]], fat:[['land2',-.03,{g:.7,rate:.8}],['driver2',0,{g:.5,lp:1700}]], toe:[['dink',0,{g:.75,rate:.78,lp:3800}],['wood',0,{g:.25,rate:.75,lp:1600}]] },
    wood:{ pure:[['wood',0,{g:.95}],['driver2',0,{g:.45,rate:.95}],['tin',0,{g:.28,rate:.86}],['dirt',.014,{g:.22,hp:190,lp:1800}]], good:[['wood',0,{g:.8}],['driver2',0,{g:.25}]], thin:[['wood',0,{g:.8,rate:1.2,hp:900}],['dink',0,{g:.35,rate:1.15}]], fat:[['dirt',-.034,{g:.9,rate:.85}],['land2',-.034,{g:.7}],['wood',0,{g:.45,lp:1500}]], toe:[['wood',0,{g:.6,rate:.78,lp:3000}],['dink',0,{g:.28,rate:.75}]] },
    iron:{ pure:[['iron',0,{g:.92}],['iron2',0,{g:.62}],['iron3',.001,{g:.50}],['dirt',.016,{g:.36,hp:190,lp:2600}]], good:[['iron2',0,{g:.72}],['iron3',0,{g:.46}],['iron',0,{g:.22}],['dirt',.016,{g:.26,hp:190,lp:2200}]], thin:[['iron',0,{g:.95,rate:1.16,hp:1100}],['iron2',0,{g:.6,rate:1.28,hp:800}]], fat:[['dirt',-.038,{g:1,rate:.8}],['land2',-.038,{g:.9,rate:.85}],['iron3',0,{g:.45,lp:1300,rate:.92}]], toe:[['iron2',0,{g:.75,rate:.78,lp:3600}],['iron3',0,{g:.3,rate:.85,lp:1500}]] },
    wedge:{ pure:[['wedge',0,{g:.85}],['wedge2',0,{g:.55}],['iron',0,{g:.38}],['iron2',0,{g:.30}],['dirt',.013,{g:.50,hp:190,lp:3000}]], good:[['wedge',0,{g:.8}],['wedge2',0,{g:.45}],['dirt',.012,{g:.34,hp:190,lp:2400}]], thin:[['iron',0,{g:.7,rate:1.2,hp:1200}],['wedge',0,{g:.45,rate:1.25,hp:900}]], fat:[['dirt',-.044,{g:1.05,rate:.76}],['land2',-.044,{g:.95,rate:.8}],['wedge2',0,{g:.4,lp:900}]], toe:[['wedge',0,{g:.6,rate:.8,lp:3000}],['iron2',0,{g:.4,rate:.75,lp:3000}]] },
    chip:{ pure:[['chip',0,{g:.8}],['iron2',0,{g:.22}]], good:[['chip',0,{g:.68}]], thin:[['iron2',0,{g:.55,rate:1.25,hp:900}]], fat:[['dirt',-.036,{g:.6,rate:.9}],['chip',0,{g:.32,lp:1200}]], toe:[['chip',0,{g:.5,rate:.82,lp:2600}]] },
    sand:{ pure:[['sand',0,{g:1}],['snow',.01,{g:.30,rate:.7}]], good:[['sand',0,{g:.85}],['snow',.01,{g:.35,rate:.65}]], thin:[['iron',0,{g:.75,rate:1.1,hp:900}],['sand',.004,{g:.35}]], fat:[['sand',-.03,{g:.9,rate:.78,lp:3600}],['land2',-.03,{g:.8,rate:.75}]], toe:[['sand',0,{g:.75,rate:.9,lp:4500}]] },
    putt:{ pure:[['putt',0,{g:.62}]], good:[['putt',0,{g:.52,lp:5200}]], thin:[['putt',0,{g:.45,rate:1.2,hp:900}]], fat:[['putt',0,{g:.42,rate:.8,lp:1800}]], toe:[['putt',0,{g:.42,rate:.84,lp:2600}]] } };
  const BODY={driver:[190,62,.13,.40],wood:[180,66,.12,.32],iron:[165,72,.10,.26],wedge:[150,64,.11,.24],chip:[170,90,.06,.14],sand:[110,52,.14,.34],putt:[560,360,.045,.16]};
  const KIND={
    strike(X,t,a){ const pw=a.pw==null?1:a.pw, F=HIT[a.fam]||HIT.iron, L=F[a.how]||F.good, lv=.45+.55*pw; L.forEach(q=>layer(X,q[0],t+q[1],Object.assign({},q[2],{g:q[2].g*lv,lp:a.rough?Math.min(q[2].lp||9e3,3800):q[2].lp})));
      const b=BODY[a.fam], k=a.how==='pure'?1:a.how==='good'?.6:a.how==='fat'?.8:.15; if(b) body(X,t,b[0],b[1],b[2],b[3]*k*lv); if(a.rough) layer(X,'snow',t+.004,{g:.45*lv,rate:.85}); if(a.how==='pure'&&a.fam!=='putt'&&a.fam!=='sand') ping(X,t+.002,a.fam==='driver'?[3120,4660]:[2380,3910],.16,.035*lv);
      if(a.fam!=='putt') air(X,t+.03,a.how==='thin'?3400:2300,480,.35+.45*pw,(a.how==='pure'?.13:.085)*pw,1.4); },   // and the ball leaving, fizzing as it goes
    // the club coming down is under the strike and gone before it: the hit has the moment to itself
    swish(X,t,a){ layer(X,'whoosh',t-.265,{g:.15*(a.pw||1),rate:1.08,live:1}); air(X,t-.13,700,2300,.11,.03*(a.pw||1),1); },
    land(X,t,a){ const k=a.k||1; if(a.on==='water'){ layer(X,'splash',t,{g:.95}); body(X,t,120,48,.16,.4); return; } if(a.on==='sand'){ layer(X,'sand',t,{g:.5*k,lp:4200,rate:.92}); return; } if(a.on==='trees'){ layer(X,'snow',t,{g:.5*k,rate:.8}); return; }
      if(a.on==='rough'){ layer(X,'snow',t,{g:.55*k,rate:.75}); layer(X,'land2',t,{g:.35*k,lp:900}); return; } if(a.on==='green'||a.on==='fringe'){ layer(X,'land2',t,{g:.62*k,rate:1.05}); body(X,t,150,75,.07,.35*k); return; } layer(X,'land',t,{g:.6*k,lp:2600}); body(X,t,130,66,.08,.3*k); },
    tree(X,t){ layer(X,'snow',t,{g:.8,rate:.7}); layer(X,'wood',t,{g:.35,rate:.55,lp:1400}); layer(X,'snow',t+.10,{g:.4,rate:.9}); },
    cup(X,t){ layer(X,'cup',t,{g:1}); },
    pin(X,t){ ping(X,t,[1480,2210,3350],.20,.13); ping(X,t+.045,[1480,2210],.12,.06); },
    lip(X,t){ ping(X,t,[2100],.05,.06); layer(X,'putt',t,{g:.16,rate:1.5}); },
    tick(X,t){ ping(X,t,[1650],.03,.045); }, mark(X,t){ ping(X,t,[980,1960],.07,.07); }, turf(X,t,a){ layer(X,'dirt',t,{g:.17*(a.k||1),lp:1100,rate:1.1}); }, tee(X,t){ ping(X,t,[1240,1980],.06,.05); } };
  const X0=()=>({ctx:ac,out,rnd:Math.random});
  // play a thing, `inS` seconds from now. Early things (a fat one finds the ground first) need the hit booked ahead.
  function play(kind,a,inS){ a=a||{}; const at=performance.now()/1000+(inS||0); log.push({at,kind,a}); if(log.length>400) log.shift(); try{ if(!sfxOn()||!ac) return; if(ac.state==='suspended') ac.resume(); const lag=Math.min(.03,(ac.outputLatency||ac.baseLatency||0)); KIND[kind](X0(),ac.currentTime+Math.max(0,(inS||0)-lag),a); }catch(e){} }
  /* the ball on the green: a soft hiss that follows its speed, silent when it stops */
  let rl=null; function roll(v){ try{ if(!ac||!sfxOn()){ return; } if(!rl){ if(!(v>0)) return; const s=ac.createBufferSource(), f=ac.createBiquadFilter(), g=ac.createGain(); s.buffer=noise(X0()); s.loop=true; f.type='bandpass'; f.frequency.value=420; f.Q.value=.7; g.gain.value=0; s.connect(f); f.connect(g); g.connect(out); s.start(); rl={s,f,g}; } rl.g.gain.setTargetAtTime(Math.min(.055,v*.016),ac.currentTime,.05); rl.f.frequency.setTargetAtTime(300+v*90,ac.currentTime,.08); }catch(e){} }
  function hush(){ if(rl){ try{ rl.s.stop(); }catch(e){} rl=null; } }
  /* the same sounds into a file, for a film of the round made off the clock */
  async function render(events,t0,dur){ const c=new OfflineAudioContext(1,Math.ceil(dur*44100),44100), o=chain(c); for(const n of NAMES) if(!buf[n]&&raw[n]) await new Promise(r=>{ c.decodeAudioData(raw[n].slice(0),q=>{ buf[n]={b:q,s:n==='whoosh'?0:start(q)}; r(); },r); }); let sd=7; const X={ctx:c,out:o,rnd:()=>(sd=(sd*16807)%2147483647)/2147483647}; for(const e of events) if(e.at>=t0-.5&&e.at<t0+dur) KIND[e.kind](X,Math.max(0,e.at-t0),e.a); return c.startRendering(); }
  window.RTT_PLAY_SOUND={ fetchAll, wake, play, roll, hush, render, log, ready:()=>NAMES.filter(n=>buf[n]).length, NAMES, HIT };
})();
