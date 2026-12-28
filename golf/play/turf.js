/* THE DIVOT. A strip of turf cut by the club, as a real strip: a chain of points joined at a set length, stiff enough to hold a
   curve, thrown by the club and left to turn over, land, bounce and lie. Grass on one side, soil on the other, drawn in the
   game's own pixels. How it was struck decides what comes out of the ground:
     pure   a long thin strip, wide at the heel and running out to a point: the beaver tail
     good   a shorter one
     fat    a thick clod with a lot of loose earth, taken before the ball
     thin   next to nothing
   Publishes RTT_PLAY_TURF. No drawing here: cells() answers small coloured quads for view.js. */
(function(){
  const CUT={ pure:{n:14,len:1.42,wide:.270,thick:.034,v:[4.2,3.55],lift:2.2,crumbs:16,scar:[.02,.86,.125]}, good:{n:9,len:.80,wide:.230,thick:.034,v:[4.0,3.2],lift:1.8,crumbs:14,scar:[.0,.56,.11]},
    toe:{n:7,len:.52,wide:.170,thick:.030,v:[4.0,3.2],lift:1.6,crumbs:10,scar:[.0,.42,.08]}, fat:{n:6,len:.66,wide:.420,thick:.095,v:[3.1,3.5],lift:1.1,crumbs:46,scar:[-.42,.44,.20]}, thin:{n:3,len:.18,wide:.10,thick:.01,v:[4.8,2.2],lift:.8,crumbs:4,scar:[.02,.10,.035]} };
  const h1=(a,b)=>{ const n=Math.sin(a*127.1+b*311.7)*43758.5453; return n-Math.floor(n); };
  /* k: how much of a swing (0 to 1). small: a wedge takes a deeper, shorter one than a long iron */
  function make(C,x,y,dir,how,k,small,rnd){ const q=CUT[how]||CUT.good, f=[Math.sin(dir),Math.cos(dir)], s=[f[1],-f[0]], n=q.n, len=q.len*(.55+.45*k)*(small?.86:1), seg=len/(n-1), z=C.h(x,y), pt=[], at0=how==='fat'?-.16:.03, tw=(rnd()-.5)*.5, sd=(rnd()-.5)*.7;
    for(let i=0;i<n;i++){ const u=i/(n-1), d=at0+u*len, px=x+f[0]*d, py=y+f[1]*d; // the heel of it is thrown hardest, so it goes end over end and shows its soil to the man who hit it
      const go=(q.v[0]*(1.04-.16*u))*(.55+.45*k), up=(q.v[1]*(.80+.10*u)+q.lift*Math.pow(1-u,1.3)*.95)*(.6+.4*k); pt.push({x:px,y:py,z:z+.02+(1-u)*.06,vx:f[0]*go+s[0]*sd,vy:f[1]*go+s[1]*sd,vz:up,w:how==='fat'?q.wide*(.72+.4*Math.sin(u*3.14)):q.wide*(u<.12?.7+u*2.5:Math.pow(1-u,.62)*1.12+.10)}); }
    return {pt,seg,n,f,s,how,thick:q.thick,t:0,rest:0,tw,roll:0,seed:rnd()*99,z0:z}; }
  const G=-10.7;
  function step(D,C,dt){ if(D.rest>1||!(dt>0)) return; D.t+=dt; const P=D.pt, sub=4, h=dt/sub; for(let q=0;q<sub;q++){
      for(const p of P){ p.vz+=G*h; const dr=1-1.1*h; p.vx*=dr; p.vy*=dr; p.vz*=1-.5*h; p.ox=p.x; p.oy=p.y; p.oz=p.z; p.x+=p.vx*h; p.y+=p.vy*h; p.z+=p.vz*h; }
      for(let it=0;it<5;it++){ for(let i=1;i<P.length;i++) join(P[i-1],P[i],D.seg,1); for(let i=2;i<P.length;i++) join(P[i-2],P[i],D.seg*1.90,.30); }   // its length, and its stiffness
      for(const p of P){ const g=C.h(p.x,p.y)+.012; p.vx=(p.x-p.ox)/h; p.vy=(p.y-p.oy)/h; p.vz=(p.z-p.oz)/h; if(p.z<g){ p.z=g; if(p.vz<0) p.vz*=-.22; const fr=Math.max(0,1-9*h*3); p.vx*=fr; p.vy*=fr; if(!D.hit){ D.hit=1; } } } }
    let e=0; for(const p of P) e=Math.max(e,Math.hypot(p.vx,p.vy,p.vz)); D.roll+=dt*(D.hit?0:2.6*D.tw); if(D.t>.6&&e<.35) D.rest+=dt*4; else D.rest=Math.max(0,D.rest-dt); if(D.t>4) D.rest=2; }
  function join(a,b,L,k){ const dx=b.x-a.x, dy=b.y-a.y, dz=b.z-a.z, d=Math.hypot(dx,dy,dz)||1e-6, m=(d-L)/d*.5*k; a.x+=dx*m; a.y+=dy*m; a.z+=dz*m; b.x-=dx*m; b.y-=dy*m; b.z-=dz*m; }
  /* the strip as cells: [4 corners, colour], in a grid along and across it, a darker edge of soil round it. K: {grass:[..], soil:[..]} as rgb. eye: where it is seen from */
  function cells(D,K,eye,out){ const P=D.pt, X=5; for(let i=1;i<P.length;i++){ const a=P[i-1], b=P[i]; let tx=b.x-a.x, ty=b.y-a.y, tz=b.z-a.z; const L=Math.hypot(tx,ty,tz)||1; tx/=L; ty/=L; tz/=L; const c=Math.cos(D.roll), n=Math.sin(D.roll); let sx=D.s[0]*c, sy=D.s[1]*c, sz=n; const dt=sx*tx+sy*ty+sz*tz; sx-=tx*dt; sy-=ty*dt; sz-=tz*dt; const m=Math.hypot(sx,sy,sz)||1; sx/=m; sy/=m; sz/=m;
      const nx=sy*tz-sz*ty, ny=sz*tx-sx*tz, nz=sx*ty-sy*tx, up=(eye[0]-a.x)*nx+(eye[1]-a.y)*ny+(eye[2]-a.z)*nz>0, lit=.74+.34*Math.abs(nz)+(up?0:-.06);   // the grass side is the one its own up faces
      for(let q=0;q<X;q++){ const u0=q/X*2-1, u1=(q+1)/X*2-1, e=(w,p,o)=>[p.x+sx*w*p.w*.5+nx*o,p.y+sy*w*p.w*.5+ny*o,p.z+sz*w*p.w*.5+nz*o], r=h1(i*7+q+D.seed,q*3+1), pal=up?K.grass:K.soil, col=pal[Math.min(pal.length-1,Math.floor(r*pal.length))], ed=(q===0||q===X-1)?.62:up&&(q+i)%2?1.12:1; out.push([e(u0,a,0),e(u1,a,0),e(u0,b,0),e(u1,b,0),col.map(v=>v*lit*ed)]);
        if(D.thick>.02){ const t=-D.thick, cs=K.soil[Math.floor(r*K.soil.length)]; if(q===0||q===X-1){ const w=q?1:-1; out.push([e(w,a,0),e(w,b,0),e(w,a,t),e(w,b,t),cs.map(v=>v*.82)]); } out.push([e(u0,a,t),e(u1,a,t),e(u0,b,t),e(u1,b,t),cs.map(v=>v*.7)]); } } } }
  // its shadow, on the ground under it
  function shade(D,C,out){ const P=D.pt; for(let i=1;i<P.length;i++){ const a=P[i-1], b=P[i], g=C.h((a.x+b.x)/2,(a.y+b.y)/2)+.012, up=Math.max(0,(a.z+b.z)/2-g), k=.36/(1+up*.9), o=up*.62, s=D.s, e=(p,w)=>[p.x-o*.75+s[0]*w*p.w*.5,p.y+o*.72+s[1]*w*p.w*.5,g]; out.push([e(a,-1),e(a,1),e(b,-1),e(b,1),[.03,.10,.05],k]); } }
  // the mark it leaves: where it starts and ends along the shot, and half how wide
  const scar=(x,y,dir,how,k,small)=>{ const q=(CUT[how]||CUT.good).scar, l=.6+.4*k; return {x:x+Math.sin(dir)*(q[0]+q[1])*.5*l,y:y+Math.cos(dir)*(q[0]+q[1])*.5*l,dir,len:(q[1]-q[0])*.5*l,wide:q[2]*(small?1.08:1)}; };
  window.RTT_PLAY_TURF={ make, step, cells, shade, scar, CUT };
})();
