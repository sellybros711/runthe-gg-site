/* THE SOUND of the playable round. Real recordings of real clubs on real balls (golf/play/sounds, and the putts,
   the cup and the lip from golf/sounds, all public domain, see CREDITS.md in each), cut to the hit and layered by family and by
   how it was struck, so a pure one is heard before a word is read. Only the ticks of the swing meter are made here. Nothing here makes a sound until the player has touched the page, and all of it asks the game's own sound switch.
   A strike is booked ahead on the audio clock for the frame the club arrives, not fired when the frame is drawn.
   Publishes RTT_PLAY_SOUND. */
(function(){
  const V=3, HOME=window.RTT_PLAY_BASE||'play/', BASE=HOME+'sounds/', NEAR=HOME+'../sounds/', NAMES=['crack','tin','heavy','heavy2','wood','iron','press','nip','knock','dink','ring','thump','sand','pole','dirt','land','land2','splash','whoosh','snow'];
  // golf/sounds: the putter's own takes, soft to firm, and a real cup
  const PUTT=[['putt-soft-1','putt-soft-2','putt-soft-3'],['putt-med-1','putt-med-2','putt-med-3'],['putt-firm-1','putt-firm-2','putt-firm-3']], CUP=[['cup-1','cup-2'],['cup-2','cup-3'],['cup-3','cup-4']], LIP=['lip-1','lip-2'], SHARED=[...new Set([PUTT,CUP,LIP].flat(3))], ALL=NAMES.concat(SHARED);
  const buf={}, raw={}; let ac=null, out=null, asked=false, woke=false; const log=[];
  // the file bytes are fetched with the round; they are only decoded once there is a context, which waits for a touch
  function fetchAll(){ if(asked) return; asked=true; ALL.forEach(n=>fetch(NAMES.includes(n)?BASE+n+'.mp3?v='+V:NEAR+n+'.mp3?v=1').then(r=>r.ok?r.arrayBuffer():null).then(b=>{ raw[n]=b; if(ac) decode(ac,n); }).catch(()=>{})); }
  // where the hit starts in a decoded file: an mp3 may carry a little silence in front, and how much depends on the browser
  const start=b=>{ const d=b.getChannelData(0); let m=0; for(let i=0;i<d.length;i++){ const v=Math.abs(d[i]); if(v>m) m=v; } for(let i=0;i<d.length;i++) if(Math.abs(d[i])>m*.10) return Math.max(0,i/b.sampleRate-.001); return 0; };
  function decode(ctx,n){ if(!raw[n]||buf[n]) return; const b=raw[n].slice(0); try{ const p=ctx.decodeAudioData(b,q=>{ buf[n]={b:q,s:n==='whoosh'?0:start(q)}; },()=>{}); if(p&&p.catch) p.catch(()=>{}); }catch(e){} }
  // layers add up: a soft ceiling rounds the top off. Not a compressor, which holds everything back 6 ms to look ahead.
  function chain(ctx){ const g=ctx.createGain(), w=ctx.createWaveShaper(), N=2049, c=new Float32Array(N), K=.55; for(let i=0;i<N;i++){ const x=(i/(N-1)*2-1)*3, a=Math.abs(x); c[i]=Math.sign(x)*(a<K?a:K+(.97-K)*Math.tanh((a-K)/(.97-K))); } g.gain.value=.9/3; w.curve=c; g.connect(w); w.connect(ctx.destination); return g; }
  // never the same take twice running
  const was={}; function pick(X,L){ const l=L.filter(n=>n!==was[L[0]]); return was[L[0]]=l[Math.min(l.length-1,X.rnd()*l.length|0)]; }
  // the first touch wakes it
  function wake(){ try{ if(!sfxOn()) return; const c=_sfxCtx(); if(!c) return; if(c!==ac){ ac=c; out=chain(c); } if(c.state!=='running'&&c.resume){ const q=c.resume(); if(q&&q.catch) q.catch(()=>{}); } ALL.forEach(n=>decode(c,n)); if(!woke){ woke=true; const s=c.createBufferSource(); s.buffer=c.createBuffer(1,1,22050); s.connect(c.destination); s.start(0); } }catch(e){} }

  /* one layer. at: seconds on the clock. o: gain, rate, lp, hp, dur */
  function layer(X,name,at,o){ const q=buf[name]; if(!q) return; const {ctx,out}=X, s=ctx.createBufferSource(), g=ctx.createGain(); s.buffer=q.b; s.playbackRate.value=(o.rate||1)*(o.live?1:1+(X.rnd()-.5)*.06); let n=s;
    for(const [k,t] of [['hp','highpass'],['lp','lowpass']]) if(o[k]){ const f=ctx.createBiquadFilter(); f.type=t; f.frequency.value=o[k]; f.Q.value=.6; n.connect(f); n=f; } g.gain.value=o.g==null?1:o.g; n.connect(g); g.connect(out); s.start(Math.max(ctx.currentTime,at),q.s); }
  // the ticks of the swing meter, and nothing else
  function ping(X,at,fs,d,v){ fs.forEach((f,i)=>{ const {ctx,out}=X, o=ctx.createOscillator(), g=ctx.createGain(), t=Math.max(ctx.currentTime,at); o.type='triangle'; o.frequency.value=f; g.gain.setValueAtTime(.0001,t); g.gain.linearRampToValueAtTime(v/(1+i*.6),t+.002); g.gain.exponentialRampToValueAtTime(.0003,t+d/(1+i*.4)); o.connect(g); g.connect(out); o.start(t); o.stop(t+d+.02); }); }

  /* THE STRIKE. family: driver wood iron wedge chip sand putt. how: pure good thin fat toe. pw 0 to 1: how much of a swing it was.
     pure    the whole sound: the crack, the click of the ball squeezed, a body under it, then the turf
     good    the same hit with less of everything
     thin    the blade on the ball's middle: high, hard, stinging, and no ground in it
     fat     the ground first, then a dull ball
     toe     hollow and off to one side */
  const HIT={
    driver:{ pure:[['tin',0,{g:1}],['crack',0,{g:.62}],['heavy',0,{g:.42}],['thump',0,{g:.85}],['ring',.001,{g:.20}]], good:[['tin',0,{g:.62,rate:.95}],['crack',0,{g:.30,lp:6500}],['thump',0,{g:.42}]], thin:[['tin',0,{g:.55,rate:1.22,hp:1500}],['dink',0,{g:.75,rate:1.12,hp:1200}]], fat:[['dirt',-.03,{g:.40,rate:.8,lp:1500}],['land2',-.03,{g:.35,rate:.8}],['tin',0,{g:.4,rate:.85,lp:1700}],['thump',0,{g:.4}]], toe:[['dink',0,{g:.55,rate:.74,lp:3400}],['knock',0,{g:.6,rate:.7,lp:2200}]] },
    wood:{ pure:[['wood',0,{g:.95}],['heavy2',0,{g:.45}],['tin',0,{g:.35,rate:.88}],['thump',0,{g:.65}],['ring',.001,{g:.12,rate:.9}],['dirt',.014,{g:.16,hp:190,lp:1800}]], good:[['wood',0,{g:.66}],['heavy2',0,{g:.22}],['thump',0,{g:.28}]], thin:[['wood',0,{g:.6,rate:1.22,hp:1300}],['dink',0,{g:.55,rate:1.1,hp:1200}]], fat:[['dirt',-.034,{g:.45,rate:.85,lp:1700}],['land2',-.034,{g:.38}],['wood',0,{g:.35,lp:1300}]], toe:[['wood',0,{g:.5,rate:.76,lp:2800}],['knock',0,{g:.45,rate:.75,lp:2400}]] },
    iron:{ pure:[['iron',0,{g:.85}],['press',0,{g:.72}],['thump',0,{g:.60}],['ring',.001,{g:.13,rate:.86}],['dirt',.016,{g:.30,hp:190,lp:2600}]], good:[['press',0,{g:.60}],['iron',0,{g:.34}],['thump',0,{g:.25}],['dirt',.016,{g:.22,hp:190,lp:2200}]], thin:[['iron',0,{g:.8,rate:1.2,hp:1600}],['dink',0,{g:.5,rate:1.2,hp:1500}]], fat:[['dirt',-.038,{g:.50,rate:.8,lp:1700}],['land2',-.038,{g:.45,rate:.85}],['press',0,{g:.32,lp:1100,rate:.9}]], toe:[['press',0,{g:.5,rate:.78,lp:3000}],['knock',0,{g:.45,rate:.8,lp:2400}]] },
    wedge:{ pure:[['nip',0,{g:.85}],['iron',0,{g:.55}],['press',0,{g:.45}],['thump',0,{g:.45}],['ring',.001,{g:.10,rate:.8}],['dirt',.013,{g:.44,hp:190,lp:3000}]], good:[['nip',0,{g:.7}],['press',0,{g:.32}],['dirt',.012,{g:.30,hp:190,lp:2400}]], thin:[['iron',0,{g:.7,rate:1.25,hp:1700}],['dink',0,{g:.42,rate:1.25,hp:1500}]], fat:[['dirt',-.044,{g:.53,rate:.76,lp:1600}],['land2',-.044,{g:.47,rate:.8}],['nip',0,{g:.26,lp:900}]], toe:[['nip',0,{g:.5,rate:.78,lp:2600}],['knock',0,{g:.4,rate:.78,lp:2400}]] },
    chip:{ pure:[['nip',0,{g:.55,lp:9000}],['knock',0,{g:.55}],['iron',0,{g:.16}]], good:[['knock',0,{g:.62}],['nip',0,{g:.22,lp:5000}]], thin:[['iron',0,{g:.45,rate:1.25,hp:1500}]], fat:[['dirt',-.036,{g:.30,rate:.9,lp:1600}],['knock',0,{g:.28,lp:1100}]], toe:[['knock',0,{g:.45,rate:.8,lp:2200}]] },
    sand:{ pure:[['sand',0,{g:.95}],['thump',0,{g:.55}]], good:[['sand',0,{g:.72}],['thump',0,{g:.28}]], thin:[['iron',0,{g:.75,rate:1.1,hp:1100}],['sand',.004,{g:.22}]], fat:[['sand',-.03,{g:.8,rate:.75,lp:2600}],['land2',-.03,{g:.42,rate:.75}]], toe:[['sand',0,{g:.6,rate:.88,lp:4000}]] },
    // PUTT is one of the putter's takes, by how long the putt is
    putt:{ pure:[['PUTT',0,{g:1}]], good:[['PUTT',0,{g:.8,lp:4200}]], thin:[['PUTT',0,{g:.95,rate:1.28,hp:2400}]], fat:[['PUTT',0,{g:.75,rate:.84,lp:900}]], toe:[['PUTT',0,{g:.62,rate:.86,lp:2600}]] } };
  const KIND={
    strike(X,t,a){ const pw=a.pw==null?1:a.pw, F=HIT[a.fam]||HIT.iron, L=F[a.how]||F.good, lv=.45+.55*pw; L.forEach(q=>layer(X,q[0]==='PUTT'?pick(X,PUTT[pw<.4?0:pw<.75?1:2]):q[0],t+q[1],Object.assign({},q[2],{g:q[2].g*lv*(.95+X.rnd()*.1),lp:a.rough?Math.min(q[2].lp||9e3,3800):q[2].lp})));
      if(a.rough) layer(X,'snow',t+.004,{g:.45*lv,rate:.85}); if(a.fam!=='putt'&&a.fam!=='chip') layer(X,'whoosh',t+.03,{g:.05+.05*pw,rate:1.5}); },   // and the club going through
    // the club coming down is under the strike and gone before it: the hit has the moment to itself
    swish(X,t,a){ layer(X,'whoosh',t-.265,{g:.15*(a.pw||1),rate:1.08,live:1}); },
    land(X,t,a){ const k=a.k||1; if(a.on==='water'){ layer(X,'splash',t,{g:.95}); layer(X,'thump',t,{g:.5,rate:.6}); return; } if(a.on==='sand'){ layer(X,'sand',t,{g:.5*k,lp:4200,rate:.92}); return; } if(a.on==='trees'){ layer(X,'snow',t,{g:.5*k,rate:.8}); return; }
      if(a.on==='rough'){ layer(X,'snow',t,{g:.55*k,rate:.75}); layer(X,'land2',t,{g:.35*k,lp:900}); return; } if(a.on==='green'||a.on==='fringe'){ layer(X,'land2',t,{g:.75*k,rate:1.05}); return; } layer(X,'land',t,{g:.75*k,lp:2600}); },
    tree(X,t){ layer(X,'snow',t,{g:.8,rate:.7}); layer(X,'wood',t,{g:.35,rate:.55,lp:1400}); layer(X,'snow',t+.10,{g:.4,rate:.9}); },
    // dying in, it falls and lands. In quick, it hits the far side at once and rattles. v: feet a second
    cup(X,t,a){ const k=Math.min(1,(a.v||0)/3.2), i=k<.36?0:k<.72?1:2; layer(X,pick(X,CUP[i]),t+.09*(1-k),{g:.95+.45*k,lp:4500+12000*k}); },
    pin(X,t){ layer(X,'pole',t,{g:.8}); layer(X,'pole',t+.055,{g:.3,rate:1.03}); },
    lip(X,t){ layer(X,pick(X,LIP),t,{g:.75,rate:1.06}); },
    tick(X,t){ ping(X,t,[1650],.03,.045); }, mark(X,t){ ping(X,t,[980,1960],.07,.07); }, turf(X,t,a){ layer(X,'dirt',t,{g:.17*(a.k||1),lp:1100,rate:1.1}); }, tee(X,t){ ping(X,t,[1240,1980],.06,.05); } };
  const X0=()=>({ctx:ac,out,rnd:Math.random});
  // play a thing, `inS` seconds from now. Early things (a fat one finds the ground first) need the hit booked ahead.
  function play(kind,a,inS){ a=a||{}; const at=performance.now()/1000+(inS||0); log.push({at,kind,a}); if(log.length>400) log.shift(); try{ if(!sfxOn()||!ac||document.hidden) return; if(ac.state==='suspended') ac.resume(); const lag=Math.min(.03,(ac.outputLatency||ac.baseLatency||0)); KIND[kind](X0(),ac.currentTime+Math.max(0,(inS||0)-lag),a); }catch(e){} }
  /* the same sounds into a file, for a film of the round made off the clock */
  async function render(events,t0,dur){ const c=new OfflineAudioContext(1,Math.ceil(dur*44100),44100), o=chain(c); for(const n of ALL) if(!buf[n]&&raw[n]) await new Promise(r=>{ c.decodeAudioData(raw[n].slice(0),q=>{ buf[n]={b:q,s:n==='whoosh'?0:start(q)}; r(); },r); }); let sd=7; const X={ctx:c,out:o,rnd:()=>(sd=(sd*16807)%2147483647)/2147483647}; for(const e of events) if(e.at>=t0-.5&&e.at<t0+dur) KIND[e.kind](X,Math.max(0,e.at-t0),e.a); return c.startRendering(); }
  window.RTT_PLAY_SOUND={ fetchAll, wake, play, render, log, ready:()=>ALL.filter(n=>buf[n]).length, NAMES, SHARED, HIT };
})();
