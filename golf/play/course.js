/* THE HOLES of the playable round. Three designed holes, each with one idea, drawn in real yards: a golfer is two yards tall,
   a pine is ten of him, a green is thirty-five yards across. (Play 18's own holes, hvGeom in golf/index.html, were drawn to be
   looked at from above and have no hills, tiers or trees. How they become playable is the next question, not this file's.)
   One function says what is underfoot (mat) and one how high it is (h). The picture and the ball both read those two, so a
   ball never lies in sand that looks like grass. Yards: x across, y from the tee toward the green, z up.
   Publishes RTT_PLAY_COURSE. */
(function(){
  const clamp=(v,a,b)=>v<a?a:v>b?b:v, sm=(a,b,x)=>{ const t=clamp((x-a)/(b-a),0,1); return t*t*(3-2*t); }, D2=Math.PI/180;
  const h1=(a,b)=>{ const n=Math.sin(a*127.1+b*311.7)*43758.5453; return n-Math.floor(n); };
  const vn=(x,y)=>{ const xi=Math.floor(x), yi=Math.floor(y), u=x-xi, v=y-yi, a=u*u*(3-2*u), b=v*v*(3-2*v), p=h1(xi,yi), q=h1(xi+1,yi), r=h1(xi,yi+1), s=h1(xi+1,yi+1); return p+(q-p)*a+(r-p)*b+(p-q-r+s)*a*b; };
  // the land and the woods: how much it rolls, how steep the banks beside a hole are, how tall the pines
  const LAND={ ROLL:2.4, RIPPLE:.5, BANK:.075, BANK_FROM:34, GREEN_UP:1.1, SAND_DEEP:1.25, WATER_DROP:.75, BANK_UP:.62 };
  const WOODS={ CELL:9.4, FROM:12, FULL:26, TO:240, P:.72, SIZE:[13,23] };

  /* THE ROUND. A made up course and made up hole names.
     line    the middle of the hole, [across, up]. wide: how wide the mown grass is there, a side.
     green   ovals run together, [x, y, across, up, turn]. tier: [x, y, turn, rise]: a step across the green, up on its far side.
     lean    which way the green rises (degrees, 90 is up the hole) and how much. sand, water: ovals run together, a list each.
     woods   extra stands of trees, [x, y, how far round]. idea and lines are for people: the plan of the hole and the ? guide. */
  const HOLES=[
    { name:'The Elbow', par:4, yds:418, tip:'Bends left round the pines. Cut the corner or play it safe right.', idea:'A dogleg left. Cut the corner and it is a wedge in. Bail out right and it is a mid iron over the big bunker.',
      line:[[0,0],[0,60],[5,150],[7,215],[-4,268],[-30,322],[-56,368],[-70,404]], wide:[[30,15],[90,18],[150,20],[225,22],[270,22],[320,18],[365,15],[404,13]], fairFrom:40, fairTo:384,
      green:[[-72,404,15,12.5,-24],[-62,412,12,11,0]], tier:[-69,409,64,.31], lean:[96,.017], pin:[-60,415.5], tee:[4.6,4.4],
      sand:[[[-27,236,7.5,6,20],[-32,246,6.5,5.5,0],[-25,252,4.6,4.4,0]],[[37,262,6,9,-14],[40,273,5,5.5,0]],[[-52,391,6.5,5,-20],[-44,397,6,5.2,10]],[[-93,407,5,7,10]]],
      water:[], woods:[[-44,205,15],[-50,232,15],[-62,262,19],[-74,296,20],[-92,330,18]], wind:{head:.30,cross:.62,mph:9}, back:'club', bk:[-84,482],
      lines:[{n:'Draw round the corner',to:[-21,283],shape:-1,c:'#F1D04A'},{n:'Safe side',to:[13,252],shape:0,c:'#8fe6ff'}] },
    { name:'Lantern Pond', par:3, yds:168, tip:'All carry. The pin is by the water. Start it right and draw it in.', idea:'A carry over water to a green that falls toward it. The pin sits left, near the rocks. The middle right is always fine.',
      line:[[0,0],[0,80],[3,168]], wide:[[0,13],[100,17],[168,17]], fairFrom:139, fairTo:152,
      green:[[-2,166,17,11.5,16],[11,171,12,11.5,0]], tier:[6,168,-6,.24], lean:[28,.020], pin:[-10.5,165], tee:[5.4,4.4],
      sand:[[[22,154,7,5.4,-24],[30,160,6,5.6,10]],[[2,189,9,4.4,6],[-9,187,6,4.2,-8]]],
      water:[[[-13,130,31,15,8],[-32,152,15,17,0],[14,126,17,11,4],[-6,98,25,19,-8],[-19,72,16,14,16]]], woods:[[-52,176,14],[44,186,15],[52,150,12]], wind:{head:-.20,cross:.55,mph:8}, back:'stand', bk:[37,184],
      lines:[{n:'At the pin, with a draw',to:[-9,163],shape:-1,c:'#F1D04A'},{n:'The fat of the green',to:[8,165],shape:0,c:'#8fe6ff'}] },
    { name:'Two Ways Home', par:5, yds:532, tip:'Go for it over the lake. Or lay up right for a wedge.', idea:'A par 5 with a choice. Two big ones over the lake reach it. The fairway to the right leaves a full wedge, or a low runner up the open front.',
      line:[[0,0],[0,70],[-9,180],[-13,262],[2,345],[30,410],[41,452],[30,500],[12,532]], wide:[[30,15],[100,19],[180,23],[262,25],[340,21],[410,20],[455,19],[500,13],[532,13]], fairFrom:40, fairTo:514,
      green:[[12,532,13.5,15,-12],[4,540,12.5,11,0]], tier:[9,536,84,.29], lean:[80,.016], pin:[5.5,543.6], tee:[5,4.4],
      sand:[[[-40,214,8,5.6,24],[-45,224,6.4,6,0]],[[25,246,5.4,8,-10],[28,256,5,5,0]],[[69,432,5,9,8],[66,444,5,5.6,0]],[[31,540,5.4,8,-16],[29,551,5,5,0]],[[-14,552,7,4.2,20]]],
      water:[[[-14,474,19,27,-10],[-3,503,15,16,10],[-29,440,15,21,14],[-19,518,13,14,0]]], woods:[[-58,392,17],[88,466,16],[-52,548,14],[52,566,15]], wind:{head:-.50,cross:-.35,mph:10}, back:'club', bk:[20,612],
      lines:[{n:'Over the lake in two',to:[4,534],from:[-13,286],shape:0,c:'#F1D04A'},{n:'Lay up right',to:[40,440],from:[-13,286],shape:1,c:'#8fe6ff'}] } ];
  const ROUND={ course:'Lantern Hollow', holes:HOLES };

  // a smooth line through points, by y
  const along=(L,i)=>y=>{ if(y<=L[0][0]) return L[0][1]; const n=L.length; if(y>=L[n-1][0]) return L[n-1][1]; let k=0; while(k<n-2&&y>L[k+1][0]) k++; const p0=L[Math.max(0,k-1)], p1=L[k], p2=L[k+1], p3=L[Math.min(n-1,k+2)], w=p2[0]-p1[0], u=(y-p1[0])/w, m1=p2[0]===p0[0]?0:(p2[1]-p0[1])/(p2[0]-p0[0])*w, m2=p3[0]===p1[0]?0:(p3[1]-p1[1])/(p3[0]-p1[0])*w, a=u*u, b=a*u; return (2*b-3*a+1)*p1[1]+(b-2*a+u)*m1+(-2*b+3*a)*p2[1]+(b-a)*m2; };
  // ovals run together: about how many yards inside, negative outside. w is a little wander in the edge.
  const ovals=(L,k,w)=>{ const Q=L.map(o=>({x:o[0],y:o[1],a:o[2],b:o[3],c:Math.cos((o[4]||0)*D2),s:Math.sin((o[4]||0)*D2)})); let bx=1e9,by=1e9,BX=-1e9,BY=-1e9; Q.forEach(q=>{ const r=Math.max(q.a,q.b); bx=Math.min(bx,q.x-r); BX=Math.max(BX,q.x+r); by=Math.min(by,q.y-r); BY=Math.max(BY,q.y+r); });
    const f=(x,y)=>{ if(x<bx-16||x>BX+16||y<by-16||y>BY+16) return -16; let s=-1e3; for(const q of Q){ const dx=x-q.x, dy=y-q.y, u=dx*q.c+dy*q.s, v=-dx*q.s+dy*q.c, e=Math.hypot(u/q.a,v/q.b), g=Math.hypot(u/(q.a*q.a),v/(q.b*q.b)), d=e<1e-4?Math.min(q.a,q.b):(1-e)*e/g; const dd=Math.min(d,Math.min(q.a,q.b)), t=Math.max(k-Math.abs(s-dd),0)/k; s=Math.max(s,dd)+t*t*k/4; } return s+(w?(vn(x*.21+3,y*.21+9)-.5)*w:0); };
    f.box=[bx,by,BX,BY]; return f; };

  function build(idx){ const N=HOLES[idx], par=N.par, sx=3.7+idx*17.3, sy=8.1+idx*9.7, G0=N.green[0], pin=N.pin.slice();
    const cx=along(N.line.map(p=>[p[1],p[0]])), fww=along(N.wide), L=N.line[N.line.length-1][1], gcx=N.line[N.line.length-1][0];
    const sG=ovals(N.green,5,.5), gb=sG.box, R=[(gb[2]-gb[0])/2,(gb[3]-gb[1])/2], gc=[(gb[0]+gb[2])/2,(gb[1]+gb[3])/2];
    const sandF=N.sand.map(o=>ovals(o,3.4,.7)), waterF=N.water.map(o=>ovals(o,7,2.2));
    const sB=(x,y)=>{ let s=-16; for(const f of sandF){ const v=f(x,y); if(v>s) s=v; } return Math.min(s,-1.3-sG(x,y)); };
    const sW=(x,y)=>{ let s=-16; for(const f of waterF){ const v=f(x,y); if(v>s) s=v; } return Math.min(s,-3.4-sG(x,y)); };
    // the mown grass, and a mown walk from the tee out to it
    const F0=N.fairFrom, F1=N.fairTo; const sF=(x,y)=>{ const c=cx(y), sl=(cx(y+3)-cx(y-3))/6, w=fww(y)*(1+.07*Math.sin(y*.055+sx)), d=(w-Math.abs(x-c))/Math.sqrt(1+sl*sl), e=Math.min(y-F0,F1-y), r=11, a=Math.max(r-d,0), b=Math.max(r-e,0); const v=a&&b?r-Math.hypot(a,b):Math.min(d,e); const pth=y>3&&y<F0+4?Math.min(-.6,-3.6+(1.9-Math.abs(x-cx(y)-1.6*Math.sin(y*.09)))*1.6):-99; return Math.min(Math.max(v,pth),-sW(x,y)-3.2); };
    const T=N.tee, sT=(x,y)=>Math.min(T[0]-Math.abs(x),T[1]-Math.abs(y-.6)), FR=2.2, CUT=3.6;
    const side=(x,y)=>{ const yy=clamp(y,0,L), w=par===3?15:fww(yy); return Math.abs(x-cx(yy))-w+(y>L?(y-L)*.42:0)+(y<0?-y*.3:0); };
    const deep=(x,y)=>{ const e=Math.hypot((x-gc[0])/(R[0]+15),(y-gc[1])/(R[1]+15)); if(e<1) return 0; let v=sm(WOODS.FROM,WOODS.FROM+4,side(x,y)); for(const w of N.woods) if(Math.hypot(x-w[0],y-w[1])<w[2]) v=1; return v; };
    const mat=(x,y)=>{ const a=sG(x,y); if(a>=0) return 'green'; if(sW(x,y)>0) return 'water'; if(sB(x,y)>0) return 'sand'; if(a>-FR) return 'fringe'; if(sT(x,y)>0) return 'tee'; const f=sF(x,y); if(f>0) return 'fw'; if(f>-CUT||a>-FR-CUT) return 'cut'; return deep(x,y)>.55?'trees':'rough'; };
    /* the land: rolling, calm down the middle, rising in banks beside the hole and in a bowl behind the green */
    const base=(x,y)=>{ const s=side(x,y), calm=1-.66*sm(14,-8,s); return LAND.ROLL*2*(vn(x/80+sx,y/96+sy)-.5)*(.5+.5*calm)+LAND.RIPPLE*(vn(x/23+sy,y/25+sx)-.5)*2*calm+Math.min(13,Math.max(0,s-LAND.BANK_FROM)*LAND.BANK)+sm(L+22,L+90,y)*7; };
    const teeZ=base(0,0)+[3.0,5.2,3.4][idx], gz=base(gc[0],gc[1])+LAND.GREEN_UP, la=N.lean[0]*D2, lx=Math.cos(la)*N.lean[1], ly=Math.sin(la)*N.lean[1], ti=N.tier, tc=Math.cos(ti[2]*D2), ts=Math.sin(ti[2]*D2);
    // a green rises away from the shot, with one step across it and a slow wave. The step is six yards long: a putt up it needs a
    // proper hit, a putt down it runs away, and a ball never stops half way by luck.
    const greenH=(x,y)=>{ const u=x-gc[0], v=y-gc[1], st=(x-ti[0])*tc+(y-ti[1])*ts; return gz+u*lx+v*ly+ti[3]*(sm(-3.3,3.3,st)-.5)+.05*(Math.sin(u*.30+sx)+Math.sin(v*.27+sy)); };
    let wl=1e9; if(N.water.length){ for(const o of N.water[0]) for(let i=0;i<8;i++) wl=Math.min(wl,base(o[0]+Math.cos(i*.785)*o[2],o[1]+Math.sin(i*.785)*o[3])); wl=Math.min(wl,gz-LAND.GREEN_UP+.2)-LAND.WATER_DROP; }
    const hx=(x,y)=>{ let z=base(x,y); const a=sG(x,y), b=sB(x,y), t=sT(x,y); if(t>-20) z+=(teeZ-z)*sm(-20,-.8,t); if(a>-13) z+=(greenH(x,y)-z)*sm(-13,-1.6,a);
      const off=1-sm(-3,-.3,a); if(b>-3.4){ z+=.42*sm(-3.4,-.25,b)*(1-sm(-.25,.7,b))*off; if(b>-.25) z-=LAND.SAND_DEEP*sm(-.25,3.4,b); }
      const w=sW(x,y); if(w>-10&&off>0){ z+=(wl+LAND.BANK_UP+.25*vn(x*.4,y*.4)-z)*sm(-10,-2,w)*off; if(w>-1.5) z=wl-.25+(z-wl+.25)*(1-sm(-1.5,.35,w)); } return z; };
    // every height is worked out once, on a half yard net, and read back smoothly between. The ball asks thousands of times a drag.
    const HS=.5, HX=-128, HY=-56, HW=512, HH=Math.ceil((L+124-HY)/HS)+2, HN=new Float32Array(HW*HH).fill(NaN);
    const hn=(i,j)=>{ const k=j*HW+i; let v=HN[k]; if(v!==v) v=HN[k]=hx(HX+i*HS,HY+j*HS); return v; };
    const h=(x,y)=>{ const a=(x-HX)/HS, b=(y-HY)/HS, i=Math.floor(a), j=Math.floor(b); if(i<0||j<0||i>=HW-1||j>=HH-1) return hx(x,y); const u=a-i, v=b-j, p=hn(i,j), q=hn(i+1,j), r=hn(i,j+1), s=hn(i+1,j+1); return p+(q-p)*u+(r-p)*v+(p-q-r+s)*u*v; };
    const grad=(x,y)=>{ const e=HS; return [(h(x+e,y)-h(x-e,y))/(2*e),(h(x,y+e)-h(x,y-e))/(2*e)]; };
    /* the woods: a jittered net of big pines, thick a little way off the hole, taller further back so the wall of them steps up,
       kept clear of the first stretch off the tee. A wood in the design is solid. */
    const trees=[], hash=new Map(), key=(a,b)=>a*4096+b, near0=[];
    for(let j=Math.floor(-50/WOODS.CELL);j*WOODS.CELL<L+185;j++) for(let i=Math.floor(-WOODS.TO/WOODS.CELL);i*WOODS.CELL<WOODS.TO;i++){
      const x=(i+.16+.68*h1(i+sx,j+3))*WOODS.CELL, y=(j+.16+.68*h1(i+7,j+sy))*WOODS.CELL, r=h1(i*3+1+sx,j*5+2); let s=side(x,y), wd=0; for(const w of N.woods) if(Math.hypot(x-w[0],y-w[1])<w[2]) wd=1;
      const e=Math.hypot((x-gc[0])/(R[0]+17),(y-gc[1])/(R[1]+20)); if(e<1&&!wd) continue; if(!wd&&s<WOODS.FROM+1) continue;
      if(y<72&&Math.abs(x)<14+Math.max(0,y)*.14+(y<0?6:0)) continue; if(sF(x,y)>-7||sW(x,y)>-4||sB(x,y)>-4) continue;
      let p=wd?.92:WOODS.P*sm(WOODS.FROM-3,WOODS.FULL,s)+.10; if(s>74) p*=s>130?.34:.62; if(r>p) continue;
      const kr=h1(i+5,j+77), kind=kr<.80?[0,1,2][Math.floor(h1(i+2,j+8)*3)]:3, hh=(WOODS.SIZE[0]+(WOODS.SIZE[1]-WOODS.SIZE[0])*Math.pow(h1(i+31,j+17),1.2))*(s<22&&!wd?.80:1)*(1+.18*sm(30,90,s))*(kind===3?.72:1);
      trees.push({x,y,z:0,h:hh,r:hh*(kind===3?.08:.235),k:kind}); }
    const props=[], clear=(x,y,r)=>{ for(let i=trees.length-1;i>=0;i--) if(Math.hypot(trees[i].x-x,(trees[i].y-y)*.8)<r) trees.splice(i,1); }, put=(id,x,y,ht,cl)=>{ if(cl) clear(x,y,cl); props.push({id,x,y,h:ht}); };
    // lit trees where the eye should go: framing the tee, and either side behind the green
    [[-17,24,13],[20,40,14],[gc[0]-R[0]-15,gc[1]+R[1]+7,14],[gc[0]+R[0]+15,gc[1]+R[1]+9,15],[gc[0]+(idx?-9:9),gc[1]+R[1]+27,17]].forEach(p=>{ if(sW(p[0],p[1])>-3||sB(p[0],p[1])>-2) return; clear(p[0],p[1],6.5); trees.push({x:p[0],y:p[1],z:0,h:p[2],r:p[2]*.26,k:4}); });
    // what stands behind the green, on its bank, with the trees opened up between
    { const [X,Y]=N.bk; if(N.back==='club'){ for(let i=trees.length-1;i>=0;i--){ const t=trees[i]; if(t.k!==4&&t.y>gc[1]+R[1]+12&&t.y<Y+4&&Math.abs(t.x-X-(gc[0]-X)*(Y-t.y)/(Y-gc[1]))<25) trees.splice(i,1); } put('club',X,Y,30,34); } else put('stand',X,Y,11,15); }
    put('cart',idx?-11:10.5,8,2.4,5); put('snowman',idx===1?-9.5:-12,idx===1?11:12,2.9,5); put('lamp',12.5,17,6,0); put('lamp',gc[0]-R[0]-9,gc[1]-3,6,3); put('lamp',gc[0]+R[0]+9,gc[1]+R[1]+3,6,3);
    for(let i=props.length-1;i>=0;i--) if(sW(props[i].x,props[i].y)>-1.5||sB(props[i].x,props[i].y)>-1) props.splice(i,1);
    for(const t of trees){ t.z=h(t.x,t.y)-.15; const a=Math.floor(t.x/8), b=Math.floor(t.y/8), k=key(a+500,b+500); (hash.get(k)||hash.set(k,[]).get(k)).push(t); } for(const p of props) p.z=h(p.x,p.y)-.1;
    const near=(x,y)=>{ const a=Math.floor(x/8)+500, b=Math.floor(y/8)+500; near0.length=0; for(let i=-1;i<2;i++) for(let j=-1;j<2;j++){ const q=hash.get(key(a+i,b+j)); if(q) for(const t of q) near0.push(t); } return near0; };
    // the nearest open spot to stand and swing: clear of a trunk and its low boughs
    const open=(x,y)=>{ for(let q=0;q<14;q+=.75) for(let a=0;a<16;a++){ const X=x+Math.sin(a*.3927)*q, Y=y-Math.cos(a*.3927)*q; if(sW(X,Y)>-1.6) continue; if(near(X,Y).every(t=>Math.hypot(X-t.x,Y-t.y)>t.r*.85+1.2)) return [X,Y]; } return [x,y]; };
    return { idx, N, name:N.name, n:idx+1, par, yds:N.yds, L, gcx, gc, R, pin, cx, fww, sG, sF, sB, sW, sT, tee:T, mat, h, grad, side, trees, props, near, open, wind:N.wind, wl:wl<1e8?wl:null, X0:-128, X1:128, Y0:-56, Y1:Math.ceil((L+124)/8)*8, vn, h1, FR, CUT, wbox:N.water.length?waterF[0].box:null };
  }
  window.RTT_PLAY_COURSE={ build, hole:build, ROUND, LAND, WOODS };
})();
