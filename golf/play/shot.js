/* THE SHOT MODEL for the playable round. Yards, seconds and radians. No drawing, no screen, no saves.

   Two kinds of number live here, and they are kept apart on purpose:
   ENGINE   read from, or copied line for line from, golf/index.html. A change there is a change here.
   TUNING   invented for the playable round (dispersion, spin, lies, putting, the three taps). Every one is a named constant in
            T, so a round of feedback is an edit to this block and nothing else.
   A pair [a, b] is the value for a weak golfer (rating 62 or so, q near 0.1) and for one near the engine's knee (98, q 1).

   Publishes RTT_SHOT. */
(function(root){
  const clamp=(v,a,b)=>v<a?a:v>b?b:v, mix=(a,t)=>a[0]+(a[1]-a[0])*clamp(t,0,1.15);

  /* ---------------------------------------------------------------- ENGINE */
  // dSkQ in index.html: how good a rating is, 0 to 1. The career golfer may pass 99, and dSkQ stops at .97, so past its
  // stop a rating keeps helping at 45% of the rate: the study's reading of the engine's own knee at 92.
  const KNEE=92, PAST=0.45;
  const q=v=>Math.max(0.03,((v<=KNEE?v:KNEE+(v-KNEE)*PAST)-58)/40);
  // dNeutralDrive in index.html: a drive is 258 + 68 for the rating, before its luck
  const DRIVE_BASE=258, DRIVE_SPAN=68;
  // dClub in index.html: which club a yardage is. The middle of each step is that club's number for a tour average golfer.
  // [name, short, total, run out, backspin on offer, topspin on offer, the least of full it is hit]
  const CLUBS=[
    ['Driver','DR',295,22,0,1,.72],['3-wood','3W',262,16,.12,.95,.66],['Hybrid','HY',237,12,.25,.9,.6],['4-iron','4i',217,10,.32,.9,.58],
    ['5-iron','5i',201,8.5,.42,.88,.55],['6-iron','6i',186,7.5,.5,.86,.52],['7-iron','7i',171,6.5,.6,.84,.5],['8-iron','8i',156,5.5,.7,.82,.48],
    ['9-iron','9i',141,4.5,.8,.8,.45],['Pitching wedge','PW',126,3.5,.9,.78,.4],['Gap wedge','GW',107,3,1,.75,.3],['Sand wedge','SW',82,2.5,1,.7,.08],
    ['Lob wedge','LW',62,2,1,.65,.05]].map(c=>({name:c[0],short:c[1],total:c[2],run:c[3],back:c[4],top:c[5],min:c[6]}));
  const PUTTER=13;
  // wDriveMult and wPlayYds in index.html: what a head wind takes off a wood and off an iron, a mile an hour
  const WIND_WOOD=0.0032, WIND_IRON=0.0042;
  // the putter's aim reach, in feet, by its reach in PUTTERS (0 to 3): the same four as Putt Putt's
  const PUTT_REACH=[5,7,9,11];

  /* ---------------------------------------------------------------- TUNING: invented for the playable round */
  const T={
    // the swing bar: how much of it is gold, and the white middle of the gold that counts as pure
    GOLD_FULL:[.200,.275], GOLD_PUTT:[.225,.295], PURE:.42,
    /* THE THREE TAPS. A light leaves the ball, goes up to the top and comes back to the ball, at one steady speed each way.
       UP and DOWN: seconds from the ball to the full mark and back, [driver, lob wedge], every club between them in step: a long
         club is quicker. LIE_FAST: the same from a poor lie, as a share. UP_PUTT and DOWN_PUTT are the putter's: slow, on
         purpose, [a tap in, a long one of FAR_PUTT yards], and slowest of all from close. What is asked of a putt is judgement, not quick hands.
       SNAP: how near the full mark counts as full, a share of the way up.
       GOLD_MS, PURE_MS: how early or late the third tap may be and still be good, and be pure, in milliseconds a side, by rating.
         CLUB_MS makes both kinder for a wedge than a driver, LIE_MS tighter from a poor lie. The putter has its own pair, and a
         putt inside NEAR_PUTT yards is up to NEAR_KIND times kinder, so a short one is a fair one.
       OVER: how far past the full mark the light can go. Past it the zone widens by OVER_WIDE, both windows shrink by OVER_MS, and
         the OVER_CARRY it adds is only there for a pure strike: anything less loses it again, and OVER_LOSS more.
       A miss: HANDS and MISS_WIDE push or pull it, FACE_CURVE curves it. Past MISHIT windows out an early one is fat and a late one
         thin. TOE, FAT and THIN are the distance kept, [at the edge, at the worst], so a small miss is small and a big one is big.
       LAG: seconds between a finger or a key going down and the screen it was answering, taken off every tap by what made it. It is
         a constant, so the same tap scores the same at any frame rate.
       LATE: how long he waits at the ball for a tap that never comes, and REACH how far short of it the club hangs while he does. */
    SWING:{ UP:[.86,1.0], DOWN:[.60,.72], LIE_FAST:{rough:.94,sand:.95,trees:.92}, UP_PUTT:[2.5,2.1], DOWN_PUTT:[1.7,1.45], FAR_PUTT:13, SNAP:.036, SNAP_PUTT:.018, LEAST:.28,
      GOLD_MS:[23,57], PURE_MS:[4.6,14.8], CLUB_MS:[.88,1.12], LIE_MS:{rough:.80,sand:.84,trees:.74}, GOLD_MS_PUTT:[46,88], PURE_MS_PUTT:[12,28], NEAR_PUTT:4, NEAR_KIND:1.5,
      OVER:.13, OVER_PUTT:.5, OVER_WIDE:8, OVER_CARRY:.35, OVER_MS:6, OVER_LOSS:.6,
      HANDS:.58, MISS_WIDE:.42, MISS_SHORT:0, FACE_CURVE:.018, MISHIT:1.40, TOE:[.97,.93], FAT:[.86,.46], THIN:[.92,.76], THIN_ROLL:{apex:.40,run:2.1,plus:5},
      LAG:{touch:.028,pen:.028,mouse:.016,key:.016}, LATE:.16, REACH:.026 },
    // the zone: half width in degrees (or a share of the distance) and half length as a share of the distance
    DRV_WIDE:[6.2,4.2], DRV_LONG:[.160,.112], IRON_WIDE:[5.4,3.5], IRON_LONG:[.088,.055],
    CHIP_WIDE:[.120,.066], CHIP_LONG:[.215,.120], SAND_WIDE:[.150,.085], SAND_LONG:[.270,.150], SHORT_GAME:45,
    PUTT_WIDE:[2.10,1.55], PUTT_LONG:[.130,.095],
    // a lie: distance kept, how much wider and longer the zone is, how much of the long tail is short
    LIE:{ rough:{keep:[.90,.96],size:[1.45,1.25],skew:[1.40,1.20]}, sand:{keep:[.84,.93],size:[1.60,1.35],skew:[1.55,1.25]}, trees:{keep:[.60,.80],size:[2.00,1.50],skew:[1.60,1.30]} },
    // draw and fade: the bend as a share of the distance, and what it costs the zone
    BEND:[.045,.100], BEND_COST:[.45,.10], BEND_SKEW:[.55,.12],
    // spin: how much of what the club offers he gets, how much it varies, how much each lie leaves
    SPIN_GET:[.42,1.0], SPIN_VARY:[.45,.14], SPIN_LIE:{tee:1,fw:1,cut:.85,fringe:.9,rough:.22,sand:.35,trees:.1},
    BACK_YDS:[3,6.2], TOP_YDS:[3.5,.045],
    // high and low: height, wind felt, carry kept, run out
    HEIGHT:{ low:{apex:.5,wind:.5,carry:.95,run:1.5}, mid:{apex:1,wind:1,carry:1,run:1}, high:{apex:1.35,wind:1.35,carry:.97,run:.6} },
    WIND_LONG:.016, WIND_WIDE:.013,
    // what the wind really does to it, on top of the shot he planned: yards across, a mile an hour, for every 18 yards of carry. FEEL: a shot
    // this long or longer feels all of the wind and the lie, a shorter one its share, and never less than FEEL_MIN
    WIND_PUSH:.050, FEEL:100, FEEL_MIN:.15,
    // where in the zone it lands: the hands' share (the third tap) and the golfer's own share (luck)
    HANDS:.50, OWN_WIDE:.36, OWN_LONG:.44, MISS_WIDE:.12, MISS_SHORT:.20,
    // the ground: rolling friction against the green's, and how much of a slope the ball feels
    FRICTION:1.067, GRIP:{green:1,fringe:1.15,fw:1.1,cut:1.5,tee:1.2,rough:3.4,trees:4}, SLOPE:{green:7.4,fringe:2.5,other:1.5}, BOUNCE:{green:.32,fringe:.32,fw:.36,cut:.28,tee:.34,rough:.16,trees:.14},
    // the cup, in yards: how close, and the fastest it may be going (yards a second) dead centre
    CUP:.066, CUP_SPEED:2.2, PUTT_PAST:.42,
    // a low straight shot this short goes under the branches, so there is always a way out
    UNDER:75
  };

  /* THREE LEVELS, to feel side by side (?playtest=1&timing=easy or hard). The middle is SWING above. Easy is round two's, number for
     number. Hard is the middle with every window TIGHT times as wide. */
  const MIDDLE=T.SWING, TIMING={ easy:Object.assign({},MIDDLE,{ UP:[.98,.98], UP_WOOD:.92, DOWN:[.68,.68], LIE_FAST:{}, SNAP:.045, SNAP_PUTT:.022, GOLD_MS:[60,88], PURE_MS:[60*.42,88*.42], CLUB_MS:[1,1], WOOD_MS:.93, GOLD_MS_PUTT:[92,130], PURE_MS_PUTT:[92*.42,130*.42], NEAR_KIND:1, OVER_WIDE:6, OVER_MS:2.2, OVER_LOSS:null, HANDS:.50, MISS_WIDE:.12, MISS_SHORT:.20, FACE_CURVE:.016, TOE:[.95,.95], FAT:[.84,.55], THIN:[.93,.93], LAG:{} }), middle:MIDDLE, hard:Object.assign({},MIDDLE,{TIGHT:.85}) };
  const timing=k=>{ T.SWING=TIMING[k]||MIDDLE; return TIMING[k]?k:'middle'; };
  /* ---------------------------------------------------------------- THE GOLFER */
  function golfer(sk){ const Q={}; for(const k in sk) Q[k]=q(sk[k]);
    const drive=DRIVE_BASE+Q.dist*DRIVE_SPAN, sc=drive/(DRIVE_BASE+q(80)*DRIVE_SPAN), G={sk,Q,drive};
    G.recover=.42*Q.sht+.5*Q.scr+.08*Q.bnk; G.sand=.78*Q.bnk+.22*Q.sht; G.chip=.82*Q.sht+.18*Q.scr;
    G.total=c=>CLUBS[c].total*(1+(sc-1)*(c<3?1:.5)); G.carry=c=>G.total(c)-CLUBS[c].run; return G; }
  const headOf=(w,dir)=>w?w.head*Math.cos(dir)-w.cross*Math.sin(dir):0, crossOf=(w,dir)=>w?w.cross*Math.cos(dir)+w.head*Math.sin(dir):0;
  // how far a club carries from here: {max, min}
  // how high: -1 low, 0 as it comes, 1 high, or anything between
  const hNum=h=>h==='low'?-1:h==='high'?1:h==='mid'||h==null?0:clamp(h,-1,1), heightOf=h=>{ h=hNum(h); const A=T.HEIGHT.mid, B=h<0?T.HEIGHT.low:T.HEIGHT.high, k=Math.abs(h), o={}; for(const q in A) o[q]=A[q]+(B[q]-A[q])*k; return o; };
  function reach(G,st,c,hgt,wind,dir){ const H=heightOf(hgt), L=T.LIE[st.lie], rq=st.lie==='sand'?G.sand:G.recover;
    const m=H.carry*(L?mix(L.keep,rq):1)*(1-headOf(wind,dir||0)*(wind?wind.mph:0)*(c<3?WIND_WOOD:WIND_IRON)*H.wind), max=G.carry(c)*m; return {max,min:max*CLUBS[c].min}; }

  /* A PLAN: everything there is to show before the swing. sel is {club, shape -1 all draw to 1 all fade, hgt -1 low to 1 high,
     spin -1 all back to 1 all top}, each anywhere between. rag: how ragged the zone's edge is (a big shape in unsure hands).
     Out: the zone's four half sizes (aL, aR across, bS, bL along), the bend, the roll after landing, the height, the gold. */
  function plan(G,st,sel,tx,ty,wind){ const dx=tx-st.x, dy=ty-st.y, d=Math.hypot(dx,dy)||.01, dir=Math.atan2(dx,dy), c=sel.club, P={d,dir,tx,ty,sel,x:st.x,y:st.y};
    if(st.lie==='green'){ const p=G.Q.put; P.putt=1; P.stat='Putting'; P.q=p; P.gold=mix(T.GOLD_PUTT,p);
      P.aL=P.aR=Math.max(.04,d*Math.tan(mix(T.PUTT_WIDE,p)/57.3)); P.bS=P.bL=Math.max(.10,d*mix(T.PUTT_LONG,p)); P.bend=0; P.roll=0; return P; }
    const H=heightOf(sel.hgt), hk=Math.abs(hNum(sel.hgt)), sk=Math.abs(sel.shape||0), pk=Math.abs(sel.spin||0), L=T.LIE[st.lie], short=d<T.SHORT_GAME&&c>8, bad=st.lie==='rough'||st.lie==='trees'; let Q,w,l;
    if(short&&st.lie==='sand'){ Q=G.sand; P.stat='Bunker'; w=d*mix(T.SAND_WIDE,Q); l=d*mix(T.SAND_LONG,Q); }
    else if(short){ Q=bad?G.recover:G.chip; P.stat=bad?'Scrambling':'Short Game'; w=d*mix(T.CHIP_WIDE,Q); l=d*mix(T.CHIP_LONG,Q); }
    else if(c<3){ Q=G.Q.acc; P.stat='Accuracy'; w=d*Math.tan(mix(T.DRV_WIDE,Q)/57.3); l=d*mix(T.DRV_LONG,Q); }
    else { Q=G.Q.app; P.stat='Approach'; w=d*Math.tan(mix(T.IRON_WIDE,Q)/57.3); l=d*mix(T.IRON_LONG,Q); }
    P.q=Q; P.short=short; P.gold=mix(T.GOLD_FULL,Q); w=Math.max(w,.5); l=Math.max(l,.8); let skew=1; const rq=st.lie==='sand'?G.sand:G.recover;
    if(L&&!(short&&st.lie==='sand')){ const m=mix(L.size,rq); w*=m; l*=m; skew=mix(L.skew,rq); } else if(short&&st.lie==='sand') skew=mix(L.skew,rq);
    const hd=headOf(wind,dir), cr=crossOf(wind,dir), mph=wind?wind.mph:0, un=1-clamp(Q,0,1);
    l*=1+(hd>0?T.WIND_LONG:-.005)*hd*mph*H.wind; const hold=sel.shape*cr<0?1-.6*sk:1; w*=1+T.WIND_WIDE*Math.abs(cr)*mph*H.wind*hold;
    w*=1+.10*un*hk; l*=1+.18*un*hk;
    const ls=T.SPIN_LIE[st.lie]==null?1:T.SPIN_LIE[st.lie]; P.have=CLUBS[c].back*ls; P.haveTop=CLUBS[c].top*Math.max(.5,ls);
    P.spin=(sel.spin<0?P.have:sel.spin>0?P.haveTop:0)*pk*mix(T.SPIN_GET,Q); if(short) P.spin*=.55+.45*clamp(d/45,0,1);
    l*=1+(.04+.16*un)*pk; P.spinVary=mix(T.SPIN_VARY,Q);
    const pw=clamp(d/Math.max(1,G.carry(c)),0,1), base=CLUBS[c].run*(short?.9+d*.045:(.45+.55*pw))*H.run*(st.lie==='rough'?1.35:st.lie==='sand'?1.15:1); P.rollN=base;
    P.roll=sel.spin<0?base-P.spin*(T.BACK_YDS[0]+T.BACK_YDS[1]*Math.min(1,d/90)):sel.spin>0?base+P.spin*(T.TOP_YDS[0]+d*T.TOP_YDS[1]):base;
    P.bend=(sel.shape||0)*-1*d*mix(T.BEND,Q)*(short?.35:1)*(ls<.5?.5:1);   // a draw starts out to the right
    P.aL=P.aR=w; P.rag=sk*mix([.34,.05],Q); if(sel.shape){ const g=1+mix(T.BEND_COST,Q)*.6*sk, o=1+mix(T.BEND_SKEW,Q)*sk; P.aL*=g*(sel.shape<0?o:1); P.aR*=g*(sel.shape>0?o:1); }
    P.bS=l*skew; P.bL=l/Math.sqrt(skew); { // WHAT THE DAY DOES TO IT: k, the share of the carry that is left, and push, yards across. Neither is ever shown. He reads the wind and
      // the lie off the screen and allows for them, or does not.
      const feel=clamp(d/T.FEEL,T.FEEL_MIN,1), keep=L?1-(1-mix(L.keep,rq))*feel:1; P.k=clamp(keep*(1-hd*mph*(c<3?WIND_WOOD:WIND_IRON)*H.wind*feel),.3,1.3); P.drift=cr*mph*T.WIND_PUSH*d/18*H.wind*feel; }
    P.apex=(short?1.5+d*.27:(c<3?20+d*.045:24+d*.055)*clamp(d/90,.55,1))*H.apex; P.t=short?1.35+d/34:2.5+d/88; return P; }

  /* THE SHOT AS HE MEANS IT, for the screen: the same plan from a good lie on a still day. The zone, the flight and the carry number are drawn from
     this one and the ball is hit with the other. A bunker shot by the green is a kind of shot, so it keeps its sand. */
  const meant=(G,st,sel,tx,ty)=>{ const d=Math.hypot(tx-st.x,ty-st.y), L=T.LIE[st.lie]&&!(st.lie==='sand'&&d<T.SHORT_GAME&&sel.club>8); return plan(G,L?Object.assign({},st,{lie:'fw'}):st,sel,tx,ty,null); };

  function gauss(r){ let u=0,v=0; while(!u) u=r(); while(!v) v=r(); return Math.sqrt(-2*Math.log(u))*Math.cos(6.283185*v); }
  /* THE SWING. u is how early or late the third tap was. The same plan, tap and rng always give the same shot, which is
     what a server replay would need. */
  function hit(P,u,rng,gold,how){ const g=gold||P.gold, S=T.SWING, r=u/g, a=Math.abs(r), ex=Math.max(0,a-1), hd=how?S.HANDS:T.HANDS, mw=how?S.MISS_WIDE:T.MISS_WIDE;
    const px=clamp(hd*r+T.OWN_WIDE*gauss(rng)+Math.sign(r)*ex*mw,-3.2,3.2), py=clamp(T.OWN_LONG*gauss(rng)-ex*(how?S.MISS_SHORT:T.MISS_SHORT),-2,1.6);
    const X=px*(px>0?P.aR:P.aL), Y=py*(py>0?P.bL:P.bS), s=Math.sin(P.dir), c=Math.cos(P.dir);
    const sp=clamp(1+gauss(rng)*(P.spinVary||0),.1,1.7)*(ex>0?Math.max(.25,1-ex*.6):1), rv=gauss(rng);
    const roll=P.putt?0:P.sel.spin?P.rollN+(P.roll-P.rollN)*sp:P.rollN*(1+.18*rv);
    let lx=P.tx+c*X+s*Y, ly=P.ty-s*X+c*Y, rl=roll, ak=1, bend=P.bend*(1+(P.sel&&P.sel.shape?px*Math.sign(P.sel.shape)*.22:0));
    if(how&&!P.putt){ // the face: off line is also bent off line. Then what a poor strike does to the ball, by how poor.
      bend-=clamp(r,-2.4,2.4)*P.d*S.FACE_CURVE; const cut=k=>{ lx=P.x+(lx-P.x)*k; ly=P.y+(ly-P.y)*k; }, pair=(q,k)=>q[0]+(q[1]-q[0])*clamp(k,0,1), bad=(a-S.MISHIT)/1.55;
      if(how==='fat'){ cut(pair(S.FAT,bad)); rl=Math.max(.4,Math.abs(rl)*.4); ak=.85; } else if(how==='thin'){ cut(pair(S.THIN,bad)); rl=Math.abs(rl)*S.THIN_ROLL.run+S.THIN_ROLL.plus*clamp(P.d/80,.2,1); ak=S.THIN_ROLL.apex; } else if(how==='toe') cut(pair(S.TOE,ex/Math.max(.1,S.MISHIT-1)));
      if(P.over&&S.OVER_LOSS!=null&&how!=='pure') cut((1-P.over*S.OVER_LOSS*(how==='good'?.6:1))/(1+P.over*S.OVER_CARRY)); }   // he swung out of his shoes and did not catch it
    if(!P.putt&&P.k!=null){ const vx=(lx-P.x)*P.k, vy=(ly-P.y)*P.k, m=P.drift*Math.hypot(vx,vy)/Math.max(1,P.d); lx=P.x+vx+c*m; ly=P.y+vy-s*m; }   // the wind and the lie have their say
    return { r, how:how||null, pure:how?how==='pure':a<=T.PURE, good:a<=1, px, py, lx, ly, roll:rl, bend, apexK:ak }; }
  // how long the light takes, up and down, with this club from this lie
  // putt: how many yards of one, or nothing
  const near=d=>clamp(1-(d-1)/(T.SWING.FAR_PUTT-1),0,1), pace=(club,lie,putt)=>{ const S=T.SWING, k=clamp(club/12,0,1), f=S.LIE_FAST[lie]||1; return putt?{up:S.UP_PUTT[1]+(S.UP_PUTT[0]-S.UP_PUTT[1])*near(putt),down:S.DOWN_PUTT[1]+(S.DOWN_PUTT[0]-S.DOWN_PUTT[1])*near(putt)}:{up:(S.UP_WOOD&&club<3?S.UP_WOOD:S.UP[0]+(S.UP[1]-S.UP[0])*k)*f,down:(S.DOWN[0]+(S.DOWN[1]-S.DOWN[0])*k)*f}; };
  // the two windows of the third tap for this shot, in milliseconds a side: {gold, pure}
  const windows=(P,st,club,over)=>{ const S=T.SWING, k=clamp(club/12,0,1), m=(S.TIGHT||1)/(1+(over||0)*S.OVER_MS)*(P.putt?1+(S.NEAR_KIND-1)*clamp(1-(P.d-1)/(S.NEAR_PUTT-1),0,1):(S.CLUB_MS[0]+(S.CLUB_MS[1]-S.CLUB_MS[0])*k)*(club<3&&S.WOOD_MS||1)*(S.LIE_MS[st.lie]||1)); return {gold:mix(P.putt?S.GOLD_MS_PUTT:S.GOLD_MS,P.q)*m,pure:mix(P.putt?S.PURE_MS_PUTT:S.PURE_MS,P.q)*m}; };
  /* THE THIRD TAP, judged. ms: how early (-) or late (+). gold and pure: the edges of the two windows. tee: on a peg, so there is no
     ground to find first. */
  const strike=(ms,gold,pure,tee)=>{ const r=ms/gold, a=Math.abs(r); return { r, how:Math.abs(ms)<=pure?'pure':a<=1?'good':a<=T.SWING.MISHIT||tee&&r<0?'toe':r<0?'fat':'thin' }; };
  /* THE FLIGHT as n+1 points, evenly spaced in time: quick off the face, slowing, and dropping steeper than it climbed. */
  function flight(P,L,z0,z1,n){ const o=[], dx=L.lx-P.x, dy=L.ly-P.y, d=Math.hypot(dx,dy)||1, rx=dy/d, ry=-dx/d, off=(L.bend||0)-(P.drift||0)*.25,
       K=P.short?.35:.85, e=1-Math.exp(-K);
    for(let i=0;i<=n;i++){ const u=i/n, t=(1-Math.exp(-K*u))/e, k=t*(1-t)*4*(1.12-.24*t), h=4*u*(1-u); o.push([P.x+dx*t+rx*off*k,P.y+dy*t+ry*off*k,z0+(z1-z0)*t+P.apex*(L.apexK||1)*h]); } return o; }

  /* ON THE GROUND: bounces, then a roll that feels the slope. C is the course (golf/play/course.js: mat, h, grad, pin).
     yds is the run it would have on flat ground of this kind, negative to spin back. One rule for a putt, a run out and a
     ball coming back, so what the aim shows is what happens. Steps are DT apart, as the flight's are. */
  const DT=1/60;
  function run(C,x,y,dir,yds,o){ o=o||{}; const tr=[], pin=C.pin, back=yds<0; let cx=Math.sin(dir), cy=Math.cos(dir), inn=false, lip=0, left=Math.abs(yds), nb=0; const hits=[];
    if(!o.putt){ // bounces: each keeps a share of the last one's height, and eats part of the run
      let m=C.mat(x,y), hop=back?1.5:clamp(left*.34,.5,7), hz=clamp((o.apex||20)*.045,.18,1.5)*(m==='green'||m==='fringe'?1:.9)*((T.BOUNCE[m]||.2)/.32); if(m==='sand'||m==='water') return {tr,x,y,lie:m,hits:[[0,m]]};
      hits.push([0,m]);
      for(let b=0;b<(back?2:3)&&hz>.05;b++){ const n=Math.max(5,Math.round(Math.sqrt(hz*2/3.6)*2*60*.62)), z0=C.h(x,y), nx=x+cx*hop, ny=y+cy*hop, m2=C.mat(nx,ny), z1=C.h(nx,ny);
        for(let i=1;i<=n;i++){ const u=i/n; tr.push([x+cx*hop*u,y+cy*hop*u,z0+(z1-z0)*u+hz*4*u*(1-u)]); }
        x=nx; y=ny; hits.push([tr.length,m2]); nb++; if(!back) left-=hop; else left+=hop*(b?.35:1); if(m2==='sand'||m2==='water') return {tr,x,y,lie:m2,hits};
        if(back&&m2!=='green'&&m2!=='fringe'){ left=.4; break; } if(m2==='rough'||m2==='trees'){ left*=.45; hz*=.3; } hop*=back?.3:.45; hz*=.3; }
      left=Math.max(.3,left); }
    if(back&&nb){ cx=-cx; cy=-cy; for(let i=0;i<7;i++) tr.push([x,y,C.h(x,y)]); }   // it checks, then comes back
    const v=Math.sqrt(2*T.FRICTION*left); let vx=cx*v, vy=cy*v;
    for(let i=0;i<1500;i++){ const s=Math.hypot(vx,vy), m=C.mat(x,y); if(m==='sand'||m==='water'||s<.05) break;
      const f=T.FRICTION*(T.GRIP[m]||1.5), g=T.SLOPE[m]||T.SLOPE.other, G=C.grad(x,y); vx-=(vx/s*f+G[0]*g)*DT; vy-=(vy/s*f+G[1]*g)*DT; const ox=x, oy=y; x+=vx*DT; y+=vy*DT;
      // the cup: the nearest this step came to it, and the slower it is going the more of the cup it can use
      const ex=x-ox, ey=y-oy, L=ex*ex+ey*ey||1e-9, u=clamp(((pin[0]-ox)*ex+(pin[1]-oy)*ey)/L,0,1), dd=Math.hypot(ox+ex*u-pin[0],oy+ey*u-pin[1]);
      if(dd<T.CUP&&m==='green'){ const lim=T.CUP_SPEED*Math.sqrt(1-(dd/T.CUP)**2*.8); if(s<lim){ inn=true; x=pin[0]; y=pin[1]; tr.push([x,y,C.h(x,y)]); break; }
        if(!lip){ lip=1; const side=Math.sign((pin[0]-ox)*ey-(pin[1]-oy)*ex)||1, a=side*.5*(dd/T.CUP), c0=Math.cos(a), s0=Math.sin(a), nx=vx*c0-vy*s0, ny=vx*s0+vy*c0; vx=nx*.72; vy=ny*.72; } }   // it catches the edge and spins out
      tr.push([x,y,C.h(x,y)]); }
    return {tr,x,y,lie:inn?'hole':C.mat(x,y),lip,hits}; }
  // where on a flight it meets a tree, or 0
  function treeHit(C,pts){ const s=pts[0]; for(let i=1;i<pts.length;i++){ const p=pts[i]; if((p[0]-s[0])**2+(p[1]-s[1])**2<16) continue;
      for(const t of C.near(p[0],p[1])){ const dx=p[0]-t.x, dy=p[1]-t.y, z=p[2]-t.z; if(z>t.h*.98||z<t.h*.06) continue; const r=t.r*(1-z/t.h*.8); if(dx*dx+dy*dy<r*r) return i; } } return 0; }

  root.RTT_SHOT={ T, CLUBS, PUTTER, PUTT_REACH, DT, q, mix, clamp, gauss, golfer, reach, plan, meant, hNum, pace, windows, strike, timing, hit, flight, run, treeHit, headOf, crossOf };
})(typeof window!=='undefined'?window:globalThis);
