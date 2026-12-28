/* THE PICTURE of the playable round: one hole in WebGL, small enough for a phone. The ground is one mesh whose edges
   (fairway, green, sand, water) come from distances, so they are clean at any zoom; the trees and buildings are the golf
   home's own art (props-<season>.webp) stood up as cards; the golfer is his own frames (golfer.js) on a card.
   It is drawn at about one pixel a point and scaled up hard, which is the game's look and also what makes it cheap. When
   frames run long it draws fewer pixels, then fewer flakes, and never drops a feature the player aims by.
   Publishes RTT_PLAY_VIEW. Nothing here knows the score or the rules. */
(function(){
  const PROPS_V=1, SD=12;   // SD: the furthest a distance is kept, in yards
  const hx=c=>{ const n=parseInt(c.slice(1),16); return [(n>>16)/255,(n>>8&255)/255,(n&255)/255]; };
  /* THE LOOK of a season. Winter is the home's: moonlight on snow, the fairways kept clear. A season with no row is summer. */
  const LOOK={
    winter:{ snow:1, sky:['#080d2a','#101c4c','#26387a','#545aa2','#968ac8','#d6c8ec'], halo:'#b4cdff', ridge:['#a8b4dc','#8492c6'], stars:1, moon:1, fog:'#b2b4e2', cloud:['#b0b8e2','#7682bc'],
      rough:['#c3d0f2','#aebde8','#dbe5fb'], tuft:'#6f9488', fw:['#86c98e','#6fb47b'], cut:'#92bda4', green:['#74cf70','#62bf64'], fringe:'#58a566', tee:['#8cc79c','#79b68c'], sand:['#ead8ae','#d2bb8c'], lip:'#8a7f9e', rock:['#5f5a78','#9a93ad'], deep:'#1b4c92', shallow:'#4aa0cc', ice:'#dcefff', glint:'#f2f8ff',
      light:[1.04,1.06,1.16], shade:[.44,.50,.80], dir:[-.52,.60,.62], flakes:150, flake:'#ffffff', puff:['#ffffff','#dfe9ff'], turf:['#e8f0ff','#6aa57c','#4d8a63'] },
    summer:{ snow:0, sky:['#0f3d63','#23698c','#4b9aa8','#a8c7a0','#f0c987','#ffdca0'], halo:'#ffe7a8', ridge:['#4f8a72','#2f6b55'], stars:0, moon:0, fog:'#d8d7a8', cloud:['#fff0cf','#d9c9a8'],
      rough:['#4a8f3f','#3f8237','#5a9f48'], tuft:'#2f6d2c', fw:['#7cc552','#69b346'], cut:'#5fa444', green:['#a4e07a','#93d36b'], fringe:'#7cbf56', tee:['#86cc5c','#74bb4e'], sand:['#f3e6bd','#dfcd9a'], lip:'#4f7a36', rock:['#7d6248','#b3977a'], deep:'#1b7f9c', shallow:'#58cdbf', ice:'#e6fbf4', glint:'#ffffff',
      light:[1.10,1.04,.92], shade:[.62,.70,.78], dir:[-.52,.60,.62], flakes:26, flake:'#fff3c4', puff:['#fff8e0','#e6d9a8'], turf:['#7cc552','#4f8f36','#8a6a3c'] } };

  const VS_GROUND=`attribute vec3 p;attribute vec3 n;uniform mat4 M;uniform vec3 E;varying vec3 w;varying vec3 N;varying float d;void main(){w=p;N=n;d=distance(p,E);gl_Position=M*vec4(p,1.);}`;
  const FS_GROUND=`#extension GL_OES_standard_derivatives : enable
precision highp float;varying vec3 w;varying vec3 N;varying float d;
uniform sampler2D S;uniform sampler2D A;uniform sampler2D G;uniform vec4 B;uniform vec4 GB;uniform vec3 E;uniform vec3 L;uniform vec3 LC;uniform vec3 SC;uniform vec3 FOG;uniform vec2 FD;uniform float T;uniform float SNOW;uniform float TOP;
uniform vec3 R0;uniform vec3 R1;uniform vec3 R2;uniform vec3 TU;uniform vec3 F0;uniform vec3 F1;uniform vec3 CU;uniform vec3 G0;uniform vec3 G1;uniform vec3 FRC;uniform vec3 T0;uniform vec3 T1;uniform vec3 S0;uniform vec3 S1;uniform vec3 LIP;uniform vec3 W0;uniform vec3 W1;uniform vec3 ICE;uniform vec3 GL;uniform vec3 RK0;uniform vec3 RK1;
uniform vec2 PIN;uniform vec3 BALL;uniform float BR;uniform vec4 ZC;uniform vec4 ZA;uniform vec3 ZCOL;uniform float ZON;uniform vec4 RIP;uniform vec4 GRID;uniform float GA;uniform vec2 GO;uniform vec4 TEE;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){vec2 q=w.xy;vec2 uv=(q-B.xy)/B.zw;vec4 s=(texture2D(S,clamp(uv,0.001,.999))-.5)*${(SD*2).toFixed(1)};vec4 a=texture2D(A,clamp(uv,0.001,.999));
 float inb=step(0.,uv.x)*step(uv.x,1.)*step(0.,uv.y)*step(uv.y,1.);if(inb<.5){s=vec4(-12.);a=vec4(1.);}
 float px=max(length(vec2(dFdx(q.x),dFdy(q.x))),length(vec2(dFdx(q.y),dFdy(q.y))));float near=1.-smoothstep(.12,.6,px);
 float n1=vn(q*.055),n2=vn(q*.31+7.),n3=h(floor(q*3.2)),edge=(vn(q*1.7)-.5)*.5*near;
 vec3 nn=normalize(N);float spec=0.;
 // off the hole: snow lying in drifts, grass showing through it nearer the fairway
 vec3 c=mix(R0,R1,smoothstep(.35,.75,n1));c=mix(c,R2,smoothstep(.62,.86,n2)*mix(.55,.22,TOP));
 float by=smoothstep(-15.,-3.,max(s.r,s.g));float bl=vn(q*vec2(11.,5.)+3.)*.65+vn(q*vec2(2.1,1.6))*.5;float tf=mix(.20*by,smoothstep(.70-.13*by,.78-.13*by,bl)*(.30+.70*by),near);c=mix(c,TU,tf*(.60-.2*(1.-SNOW)));c*=1.+(n3-.5)*.07*near;
 // first cut, fairway, tee
 float cu=smoothstep(-3.6,-3.1,max(s.r,s.g+1.7)+edge);float st=mod(floor((q.y+q.x*.18)/7.5),2.);
 c=mix(c,CU*(1.+(n3-.5)*.10*near),cu);
 vec3 f=mix(F0,F1,st);f*=1.+(n2-.5)*.08+(n3-.5)*.06*near;float fw=smoothstep(-.12,.12,s.r+edge*.5);c=mix(c,f,fw);
 vec2 tq=abs(q-TEE.xy)-TEE.zw;float td=max(tq.x,tq.y);if(TEE.z>0.){float tm=smoothstep(.12,-.12,td);c=mix(c,mix(T0,T1,mod(floor(q.x/1.1),2.))*(1.+(n3-.5)*.05*near),tm);}
 // fringe and green, mown in squares
 float fr=smoothstep(-1.85,-1.6,s.g+edge*.3);c=mix(c,FRC*(1.+(n3-.5)*.08*near),fr);
 float gr=smoothstep(-.08,.08,s.g);vec2 ck=floor(vec2(q.x+q.y,q.y-q.x)/2.6);vec3 g=mix(G0,G1,mod(ck.x+ck.y,2.));g*=1.+(n3-.5)*.035*near;c=mix(c,g,gr);
 // sand: raked, with a dark lip where the turf stands over it
 float sa=smoothstep(-.06,.10,s.b);float rk=sin((s.b*7.+vn(q*.7)*3.))*near;vec3 sd=mix(S1,S0,smoothstep(.0,2.6,s.b));sd*=1.+rk*.035+(n3-.5)*.05*near;float lf=clamp(.62-nn.y*2.4,0.,1.);c=mix(c,c*1.10,smoothstep(-.75,-.4,s.b)*(1.-smoothstep(-.4,-.2,s.b)));c=mix(c,LIP*.82,smoothstep(-.24,-.10,s.b)*(1.-sa));sd=mix(sd*mix(vec3(.62,.60,.72),vec3(.86,.84,.90),lf),sd,smoothstep(.10,1.25,s.b));c=mix(c,sd,sa);
 vec3 V=normalize(E-w);float shade=a.r;
 vec3 lit=SC+(LC-SC)*clamp(dot(nn,L)*1.35-.02,0.,1.)*mix(.35,1.,shade);float ao=mix(.80,1.,a.g);c*=lit*ao;
 // water: a bank of rocks with snow on their heads, a stony bed you can see near the edge, then deep and dark, the moon lying
 // on it, and a ring where a ball went in
 float rb=smoothstep(-2.7,-2.2,s.a+(n2-.5)*.9)*(1.-smoothstep(.25,.55,s.a+(vn(q*2.3)-.5)*.5));if(rb>.001){vec2 rq=q*1.05+vec2(vn(q*.8),vn(q*.8+9.))*.7;vec2 ri=floor(rq),rf=fract(rq);float d1=9.,d2=9.;float id=0.;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 g2=vec2(float(i),float(j));vec2 o=vec2(h(ri+g2),h(ri+g2+31.7))*.8+.1;float dd=length(g2+o-rf);if(dd<d1){d2=d1;d1=dd;id=h(ri+g2+5.);}else if(dd<d2)d2=dd;}
  float cr=smoothstep(.02,.16,d2-d1);vec3 rk2=mix(RK0,RK1,id)*(.72+.42*(1.-d1))*mix(.42,1.,cr);float sn2=SNOW*smoothstep(.45,.75,(1.-d1)+(id-.5)*.35-.25*smoothstep(-1.2,.2,s.a));rk2=mix(rk2,R2,sn2*.92);c=mix(c,rk2*lit*mix(.72,1.05,smoothstep(.4,-1.6,s.a)),rb);}
 float wa=smoothstep(-.02,.14,s.a);if(wa>.001){float r1=vn(q*vec2(.55,1.3)+vec2(T*.16,T*.10)),r2=vn(q*vec2(1.3,2.7)-vec2(T*.22,-T*.07));float rr=(r1+r2-1.);vec3 wn=normalize(vec3(rr*.20,(r1-r2)*.22,1.));
  vec2 bq=q+vec2(r1-.5,r2-.5)*.35;float peb=vn(bq*3.1)*.6+vn(bq*7.3)*.4;vec3 bed=mix(RK0,RK1,peb)*vec3(.62,.92,1.02);float dp=smoothstep(.0,6.5,s.a+(n2-.5)*1.6);
  vec3 wc=mix(mix(bed,W1,.42),W1,smoothstep(.0,.55,dp));wc=mix(wc,W0,smoothstep(.45,1.,dp));float fz=pow(1.-max(dot(wn,V),0.),3.);wc=mix(wc,FOG*.82,fz*.55*(1.-TOP));vec3 H=normalize(L+V);spec=pow(max(dot(wn,H),0.),90.)*1.1+step(.80,r1*.6+r2*.55)*.16*near;
  float ri2=0.;if(RIP.w>0.){float rd=distance(q,RIP.xy);float t=RIP.z;for(int k=0;k<3;k++){float rad=(t-float(k)*.32)*3.4;if(rad>0.)ri2+=smoothstep(.34,.0,abs(rd-rad))*exp(-rad*.32)*RIP.w;}}
  wc+=GL*(spec+ri2*.75);float foam=smoothstep(.55,.05,s.a+(vn(q*1.9+T*.25)-.5)*.5);wc=mix(wc,ICE*LC*.9,foam*.7);c=mix(c,wc,wa);}
 // the green's read: a net of lines a yard apart, beads running downhill, quicker and redder where it is steeper
 if(GRID.w>0.&&s.g>.05){float ca=cos(GA),sa2=sin(GA);vec2 rl=q-GO;vec2 cq=vec2(rl.x*ca-rl.y*sa2,rl.x*sa2+rl.y*ca)+.5;vec2 fq=fract(cq),cc=floor(cq)-.5;float pw=max(px*.75,.012);
  #define SL(v) (texture2D(G,(GO+vec2((v).x*ca+(v).y*sa2,-(v).x*sa2+(v).y*ca)-GB.xy)/GB.zw).rg-.5)*.25
  vec2 g1=SL(cc+vec2(.5,fq.y<.5?0.:1.)),g2=SL(cc+vec2(fq.x<.5?0.:1.,.5));float ex=g1.x*ca-g1.y*sa2,ey=g2.x*sa2+g2.y*ca;float dx=min(fq.y,1.-fq.y),dy=min(fq.x,1.-fq.x);
  float ln=max(smoothstep(pw*1.6,pw*.6,dx),smoothstep(pw*1.6,pw*.6,dy));float ss=clamp(length((texture2D(G,(q-GB.xy)/GB.zw).rg-.5)*.25)/.045,0.,1.);
  vec3 hot=mix(mix(vec3(.72,.95,1.),vec3(1.,.93,.42),smoothstep(.15,.5,ss)),vec3(1.,.46,.36),smoothstep(.55,1.,ss));
  float b1=fract(-T*ex*26.),b2=fract(-T*ey*26.);float bw=max(.085,px*1.3);float bd=max(smoothstep(bw,bw*.45,length(vec2(min(abs(fq.x-b1),1.-abs(fq.x-b1)),dx))),smoothstep(bw,bw*.45,length(vec2(min(abs(fq.y-b2),1.-abs(fq.y-b2)),dy))));
  float fade=1.-smoothstep(GRID.z*.72,GRID.z,distance(q,GRID.xy));fade*=GRID.w*smoothstep(.05,1.2,s.g);c=mix(c,hot,ln*.30*fade);c=mix(c,mix(hot,vec3(1.),.35),bd*.92*fade);}
 // the cup
 float pd=distance(q,PIN);c=mix(c,vec3(.97),smoothstep(.105+px,.105,pd)*step(.0,s.g)*(1.-smoothstep(.0,.5,px)));c=mix(c,vec3(.02,.05,.05),smoothstep(.088+px*.5,.088,pd)*step(0.,s.g));
 // the ball's shadow, down the light
 if(BR>0.){vec2 bs=BALL.xy+vec2(-L.x,-L.y)/L.z*BALL.z*.5;float bd2=length((q-bs)*vec2(1.,.9));float br=BR*(1.+BALL.z*.05);c*=1.-.55*smoothstep(br*1.5,br*.4,bd2)/(1.+BALL.z*.06);}
 // where a good swing lands
 if(ZON>0.){vec2 e=q-ZC.xy;float sn=sin(ZC.z),cs2=cos(ZC.z);float u=e.x*cs2-e.y*sn,v=e.x*sn+e.y*cs2;float r=length(vec2(u/(u>0.?ZA.y:ZA.x),v/(v>0.?ZA.w:ZA.z)));float fwd=max(fwidth(r),.0005);
  float inn=1.-smoothstep(1.-fwd,1.,r);c=mix(c,ZCOL,inn*(.20+.10*(1.-r))*ZON);float ring=1.-smoothstep(1.1,2.3,abs(r-1.)/fwd);float core=(1.-smoothstep(.7,1.5,abs(r-.45)/fwd))*.55;c=mix(c,ZCOL*1.08,max(ring,core)*ZON);}
 float fg=smoothstep(FD.x,FD.y,d)*(1.-TOP);c=mix(c,FOG*mix(.86,1.,smoothstep(300.,900.,d)),fg*.9);
 gl_FragColor=vec4(c,1.);}`;
  const VS_SKY=`attribute vec2 c;varying vec2 u;void main(){u=c;gl_Position=vec4(c,.9999,1.);}`;
  const FS_SKY=`precision highp float;varying vec2 u;uniform vec3 X;uniform vec3 Y;uniform vec3 Z;uniform vec2 F;uniform vec3 C[6];uniform vec3 HA;uniform vec3 RA;uniform vec3 RB;uniform vec3 CA;uniform vec3 CB;uniform float ST;uniform float MO;uniform float T;uniform vec3 FOG;uniform vec2 SH;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){vec3 r=normalize(X*(u.x-SH.x)*F.x+Y*(u.y-SH.y)*F.y+Z);float el=asin(clamp(r.z,-1.,1.))*57.3,az=atan(r.x,r.y)*57.3;float t=clamp(1.-el/46.,0.,1.);
 // banded and dithered like the home's sky
 vec2 pc=floor(gl_FragCoord.xy);float dt=(mod(pc.x+pc.y*2.,4.)/4.-.4)*.016;t=clamp(t+dt,0.,1.);vec3 c;if(t<.3)c=mix(C[0],C[1],t/.3);else if(t<.56)c=mix(C[1],C[2],(t-.3)/.26);else if(t<.76)c=mix(C[2],C[3],(t-.56)/.2);else if(t<.9)c=mix(C[3],C[4],(t-.76)/.14);else c=mix(C[4],C[5],(t-.9)/.1);
 vec2 sg=vec2(az,el)*2.2;vec2 si=floor(sg);float sr=h(si);vec2 sp=vec2(h(si+3.1),h(si+7.7))*.7+.15;float sd=length((fract(sg)-sp)*vec2(cos(el/57.3),1.));float tw=.75+.25*sin(T*1.7+sr*90.);c+=ST*step(.90,sr)*smoothstep(.075+.05*step(.985,sr),.03,sd)*tw*clamp((el-6.)/18.,0.,1.)*vec3(.92,.96,1.);
 vec2 md=vec2(mod(az+5.4+180.,360.)-180.,el-7.4)*1.75;float m=length(md*vec2(cos(el/57.3),1.));c+=HA*(MO*.34*exp(-m*.26)+(1.-MO)*.55*exp(-length(vec2(az+38.,el-6.)*.045)));
 float wz=smoothstep(140.,180.,abs(az))*.5,a2=az-360.*sign(az);float cl=mix(vn(vec2(az*.075+T*.004,el*.62))*.7+vn(vec2(az*.27+T*.009,el*1.5))*.3,vn(vec2(a2*.075+T*.004,el*.62))*.7+vn(vec2(a2*.27+T*.009,el*1.5))*.3,wz);float cm=smoothstep(.60,.66,cl)*smoothstep(3.,7.,el)*(1.-smoothstep(18.,30.,el));c=mix(c,mix(CB,CA,smoothstep(.62,.80,cl)),cm*.55);
 if(MO>.5&&m<3.1){float lm=dot(normalize(vec3(md.x,md.y,1.6)),normalize(vec3(-.6,.6,.8)));float cr=step(.0,.62-length(md-vec2(-.9,.9)))+step(0.,.8-length(md-vec2(1.,-.5)))+step(0.,.45-length(md-vec2(-.6,-1.3)))+step(0.,.4-length(md-vec2(1.2,1.3)));vec3 mc=mix(vec3(.72,.80,.93),vec3(1.),smoothstep(.45,.85,lm));mc-=min(cr,1.)*.13;c=mix(c,mc,smoothstep(3.1,2.95,m));}
 vec2 rg=vec2(cos(az/57.3),sin(az/57.3));float r1=(vn(rg*2.9+9.)*.7+vn(rg*9.7+20.)*.3)*7.2+.6,r2=(vn(rg*4.+40.)*.7+vn(rg*17.+60.)*.3)*4.2+.1;
 if(el<r1)c=mix(mix(RA,C[5],.28),mix(RB,FOG,.55),smoothstep(r1,r1-3.4,el));if(el<r1&&el>r1-.35)c=mix(c,vec3(1.),.30);if(el<r2)c=mix(RB,FOG,.35);if(el<r2&&el>r2-.3)c=mix(c,RA,.7);
 gl_FragColor=vec4(c,1.);}`;
  const VS_CARD=`attribute vec3 p;attribute vec2 c;attribute vec4 z;attribute vec4 a;attribute vec4 b;uniform mat4 M;uniform vec3 X;uniform vec3 Y;uniform vec3 E;uniform float K;uniform vec3 Z;uniform float NR;varying vec2 u;varying float d;varying vec3 t;varying float v;varying float th;void main(){vec4 q=K>.5?b:a;vec2 o=K>.5?vec2((c.x-.5)*z.z,(c.y-.5)*z.w):vec2((c.x-z.y)*z.x,0.);float H=z.x*q.w/q.z*.5;
 vec3 r=normalize(vec3(X.xy,0.));vec3 w=K>.5?p+X*o.x+Y*o.y+vec3(0.,0.,z.w*.6):p+r*o.x+vec3(0.,0.,c.y*H);u=vec2(q.x+c.x*q.z,q.y+(1.-c.y)*q.w);v=c.y;d=distance(w,E);t=p;vec2 zh=normalize(Z.xy+vec2(1e-5));vec2 pe=p.xy-E.xy;float al=dot(pe,zh),la=abs(pe.x*zh.y-pe.y*zh.x);th=K>.5?0.:(1.-smoothstep(NR-3.,NR+1.,al))*(1.-smoothstep(z.x*.42,z.x*.5+2.2,la));gl_Position=M*vec4(w,1.);}`;
  const FS_CARD=`precision highp float;varying vec2 u;varying float d;varying vec3 t;varying float v;varying float th;uniform sampler2D I;uniform vec3 FOG;uniform vec2 FD;uniform float K;uniform vec3 LT;void main(){vec4 c=texture2D(I,u);if(c.a<.45)discard;if(th>.02){vec2 pc=floor(gl_FragCoord.xy);if(fract(52.9829*fract(dot(pc,vec2(.06711,.00584))))<th*1.05)discard;}float r=fract(sin(dot(t.xy,vec2(12.9,78.2)))*437.5);vec3 k=c.rgb/max(c.a,.6)*(1.+.12*(r-.5));k*=mix(.80,1.05,K>.5?1.:smoothstep(0.,.55,v))*LT;float f=smoothstep(FD.x,FD.y,d)*(1.-K);k=mix(k,FOG,f*.80);gl_FragColor=vec4(k,1.);}`;
  const VS_PT=`attribute vec4 p;attribute vec4 c;uniform mat4 M;uniform float H;varying vec4 k;void main(){gl_Position=M*vec4(p.xyz,1.);gl_PointSize=clamp(p.w*H/gl_Position.w,1.,H*.016+3.);k=c;}`;
  const FS_PT=`precision highp float;varying vec4 k;uniform float SOFT;void main(){vec2 q=gl_PointCoord*2.-1.;if(SOFT>.5&&dot(q,q)>1.)discard;gl_FragColor=k;}`;
  const VS_SNOW=`attribute vec4 s;uniform mat4 M;uniform vec3 E;uniform vec3 Z;uniform float T;uniform float H;uniform vec2 WD;varying float a;void main(){vec3 B=vec3(34.,34.,17.);vec3 v=s.xyz*B+vec3(WD.x*T+sin(T*.8+s.w*40.)*.6,WD.y*T,-T*(1.1+s.w*1.1));vec3 o=E+Z*15.;vec3 w=mod(v-o+B*.5,B)-B*.5+o;gl_Position=M*vec4(w,1.);float d=gl_Position.w;gl_PointSize=clamp((.030+.035*s.w)*H/d,1.,7.);a=smoothstep(1.5,5.,d)*(1.-smoothstep(16.,24.,d))*(.45+.5*s.w);}`;
  const FS_SNOW=`precision highp float;varying float a;uniform vec3 C;void main(){gl_FragColor=vec4(C,a);}`;
  const VS_RAW=`attribute vec4 p;attribute vec4 c;varying vec4 k;void main(){k=c;gl_Position=p;}`, FS_RAW=`precision highp float;varying vec4 k;void main(){gl_FragColor=k;}`;
  const VS_FIG=`attribute vec4 p;attribute vec2 t;varying vec2 u;void main(){u=t;gl_Position=p;}`, FS_FIG=`precision highp float;varying vec2 u;uniform sampler2D I;uniform vec3 LT;uniform float A;uniform vec4 GLW;void main(){vec4 c=texture2D(I,u);if(GLW.a>0.){if(c.a<.6)discard;gl_FragColor=GLW;return;}if(c.a<.04)discard;if(c.a<.6){gl_FragColor=vec4(.04,.07,.20,c.a*1.5*A);return;}gl_FragColor=vec4(c.rgb/c.a*LT,A);}`;
  const VS_BALL=`uniform vec4 p;uniform float s;attribute vec2 c;varying vec2 u;uniform vec2 r;void main(){u=c;gl_Position=vec4(p.xy+c*s*r*p.w,p.z-.0004*p.w,p.w);}`, FS_BALL=`precision highp float;varying vec2 u;uniform vec3 C;uniform float SP;void main(){float r=dot(u,u);if(r>1.)discard;vec3 n=vec3(u,sqrt(1.-r));float l=clamp(dot(n,normalize(vec3(-.45,.65,.6))),0.,1.);vec3 c=C*mix(vec3(.55,.62,.82),vec3(1.06),l);float a=SP;vec2 q=vec2(u.x,u.y*cos(a)-n.z*sin(a));float dm=step(.55,fract(q.x*2.6+.5))*step(.55,fract(q.y*2.6+.5));c-=dm*.08;c=mix(c,vec3(.10,.14,.28),smoothstep(.80,1.,r)*.55);gl_FragColor=vec4(c,1.);}`;

  const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]], dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2], cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]], norm=a=>{ const l=Math.hypot(a[0],a[1],a[2])||1; return [a[0]/l,a[1]/l,a[2]/l]; };

  function make(cv,season){
    const gl=cv.getContext('webgl',{antialias:false,alpha:false,powerPreference:'high-performance',preserveDrawingBuffer:false}); if(!gl) return null;
    if(!gl.getExtension('OES_standard_derivatives')||!gl.getExtension('OES_element_index_uint')) return null;
    const K=LOOK[season]||LOOK.summer, P=PROPS[LOOK[season]?season:'summer'];
    const prog=(v,f)=>{ const p=gl.createProgram(); [[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]].forEach(q=>{ const s=gl.createShader(q[0]); gl.shaderSource(s,q[1]); gl.compileShader(s); if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)&&!gl.isContextLost()) throw new Error('shader '+gl.getShaderInfoLog(s)); gl.attachShader(p,s); }); gl.linkProgram(p); if(!gl.getProgramParameter(p,gl.LINK_STATUS)&&!gl.isContextLost()) throw new Error("link "+gl.getProgramInfoLog(p));
      const U={}, A={}; for(let i=0;i<gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i++){ const n=gl.getActiveUniform(p,i).name.replace('[0]',''); U[n]=gl.getUniformLocation(p,n); } for(let i=0;i<gl.getProgramParameter(p,gl.ACTIVE_ATTRIBUTES);i++){ const n=gl.getActiveAttrib(p,i).name; A[n]=gl.getAttribLocation(p,n); } return {p,U,A}; };
    const pG=prog(VS_GROUND,FS_GROUND), pS=prog(VS_SKY,FS_SKY), pC=prog(VS_CARD,FS_CARD), pP=prog(VS_PT,FS_PT), pN=prog(VS_SNOW,FS_SNOW), pR=prog(VS_RAW,FS_RAW), pF=prog(VS_FIG,FS_FIG), pB=prog(VS_BALL,FS_BALL);
    const buf=(d,t)=>{ const b=gl.createBuffer(); gl.bindBuffer(t||gl.ARRAY_BUFFER,b); gl.bufferData(t||gl.ARRAY_BUFFER,d,gl.STATIC_DRAW); return b; };
    const tex=(near)=>{ const t=gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D,t); for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,near?gl.NEAREST:gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,near?gl.NEAREST:gl.LINEAR); return t; };
    const quad=buf(new Float32Array([-1,-1,1,-1,-1,1,1,1])), dyn=gl.createBuffer(), dynF=gl.createBuffer();
    const bind=(b,A,L,stride)=>{ gl.bindBuffer(gl.ARRAY_BUFFER,b); for(const [n,size,off] of L){ const l=A[n]; if(l==null||l<0) continue; gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l,size,gl.FLOAT,false,stride*4,off*4); } };
    const unbind=A=>{ for(const n in A) gl.disableVertexAttribArray(A[n]); };
    // the props picture, a mip chain so a far wood does not crawl
    let atlas=null, atlasOk=false; const im=new Image(); im.onload=()=>{ const c=document.createElement('canvas'); c.width=P.W; c.height=P.H; const x=c.getContext('2d'); x.drawImage(im,0,0); atlas=gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D,atlas); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true); gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,c); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);
      gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST); atlasOk=true; };
    im.src=(window.RTT_PLAY_BASE||'play/')+'props-'+(LOOK[season]?season:'summer')+'.webp?v='+PROPS_V;
    let H=null, W=2, Hh=2, scale=1;

    /* a hole's buffers. Built once, on the way to its tee. */
    function load(C){ if(H) free(); const t0=performance.now();
      const xs=[], ys=[]; for(const v of [-900,-560,-360,-260,-200,-165,-145]) xs.push(v); for(let v=-130;v<=130;v+=2.5) xs.push(v); for(const v of [145,165,200,260,360,560,900]) xs.push(v);
      for(const v of [-420,-240,-140,-90]) ys.push(v); for(let v=-60;v<=C.L+110;v+=2.5) ys.push(v); for(const v of [128,146,170,210,270,360,520,800]) ys.push(C.L+v);
      const fine=(A,a,b,st)=>{ const o=A.filter(v=>v<a||v>b); for(let v=a;v<=b;v+=st) o.push(v); return o.sort((p,q)=>p-q); };
      let X=fine(xs,Math.floor(Math.min(C.gc[0]-C.R[0]-13,C.wbox?C.wbox[0]-4:1e9)),Math.ceil(Math.max(C.gc[0]+C.R[0]+13,C.wbox?C.wbox[2]+4:-1e9)),1), Y=fine(ys,Math.floor(Math.min(C.gc[1]-C.R[1]-15,C.wbox?C.wbox[1]-4:1e9)),Math.ceil(C.gc[1]+C.R[1]+15),1); Y=fine(Y,-8,9,1); { const a=Math.min(...C.N.sand.flat().map(q=>q[0]-Math.max(q[2],q[3])-4)), b=Math.max(...C.N.sand.flat().map(q=>q[0]+Math.max(q[2],q[3])+4)), o=X.filter(v=>v<a||v>b); for(let v=a;v<=b;v+=1.2) o.push(v); X=[...new Set(o.concat(X.filter((v,i)=>i&&v-X[i-1]<1.1)))].sort((p,q)=>p-q).filter((v,i,L)=>!i||v-L[i-1]>.3); } for(const o of C.N.sand) for(const q of o) if(q[1]<Y.find(v=>v>C.gc[1]-C.R[1]-15)) Y=fine(Y,Math.floor(q[1]-q[3]-4),Math.ceil(q[1]+q[3]+4),1);
      const nx=X.length, ny=Y.length, V=new Float32Array(nx*ny*6), Zs=new Float32Array(nx*ny);
      for(let j=0;j<ny;j++) for(let i=0;i<nx;i++) Zs[j*nx+i]=C.h(clampv(X[i],-420,420),clampv(Y[j],-260,C.L+300));
      for(let j=0;j<ny;j++) for(let i=0;i<nx;i++){ const k=j*nx+i, a=Math.max(0,i-1), b=Math.min(nx-1,i+1), c=Math.max(0,j-1), d=Math.min(ny-1,j+1), gx=(Zs[j*nx+b]-Zs[j*nx+a])/(X[b]-X[a]), gy=(Zs[d*nx+i]-Zs[c*nx+i])/(Y[d]-Y[c]), l=Math.hypot(gx,gy,1); V.set([X[i],Y[j],Zs[k],-gx/l,-gy/l,1/l],k*6); }
      const I=new Uint32Array((nx-1)*(ny-1)*6); let q=0; for(let j=0;j<ny-1;j++) for(let i=0;i<nx-1;i++){ const k=j*nx+i; I[q++]=k; I[q++]=k+1; I[q++]=k+nx; I[q++]=k+1; I[q++]=k+nx+1; I[q++]=k+nx; }
      // distances, a yard a texel
      const bw=C.X1-C.X0, bh=C.Y1-C.Y0, D=new Uint8Array(bw*bh*4), en=v=>Math.max(0,Math.min(255,Math.round((v/(SD*2)+.5)*255)));
      for(let j=0;j<bh;j++) for(let i=0;i<bw;i++){ const x=C.X0+i+.5, y=C.Y0+j+.5, o=(j*bw+i)*4; D[o]=en(C.sF(x,y)); D[o+1]=en(C.sG(x,y)); D[o+2]=en(C.sB(x,y)); D[o+3]=en(C.sW(x,y)); }
      const tS=tex(); gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,bw,bh,0,gl.RGBA,gl.UNSIGNED_BYTE,D);
      // the light on the ground: each tree's shadow lying down the moonlight, and the dark at its foot
      const LS=2, lc=document.createElement('canvas'); lc.width=bw*LS; lc.height=bh*LS; const g=lc.getContext('2d'); g.fillStyle='#fff'; g.fillRect(0,0,lc.width,lc.height); const lx=-K.dir[0]/K.dir[2], ly=-K.dir[1]/K.dir[2], ll=Math.hypot(lx,ly), an=Math.atan2(ly,lx);
      const sh=document.createElement('canvas'); sh.width=64; sh.height=32; { const s=sh.getContext('2d'); for(let i=0;i<7;i++){ const r=s.createRadialGradient(6+i*8,16,0,6+i*8,16,15-i*1.75); r.addColorStop(0,'rgba(0,255,255,.42)'); r.addColorStop(.6,'rgba(0,255,255,.26)'); r.addColorStop(1,'rgba(0,255,255,0)'); s.fillStyle=r; s.fillRect(0,0,64,32); } }
      const foot=document.createElement('canvas'); foot.width=foot.height=32; { const s=foot.getContext('2d'), r=s.createRadialGradient(16,16,0,16,16,16); r.addColorStop(0,'rgba(255,0,255,.62)'); r.addColorStop(1,'rgba(255,0,255,0)'); s.fillStyle=r; s.fillRect(0,0,32,32); }
      const shade=(x,y,h,w)=>{ const X2=(x-C.X0)*LS, Y2=(y-C.Y0)*LS; if(X2<-80||X2>lc.width+80) return; g.save(); g.globalCompositeOperation='multiply'; g.translate(X2,Y2); g.drawImage(foot,-w*LS*.75,-w*LS*.75,w*LS*1.5,w*LS*1.5); g.rotate(an); g.drawImage(sh,-w*LS*.18,-w*LS*.5,h*ll*.62*LS,w*LS); g.restore(); };
      for(const t of C.trees) shade(t.x,t.y,t.h*(t.k===3?.6:1),t.r*(t.k===3?3:2.3)); for(const p of C.props) shade(p.x,p.y,p.h*(p.id==='club'?.8:1),p.h*(p.id==='club'?1.4:p.id==='stand'?1.7:p.id==='lamp'?.25:1));
      const tA=tex(); gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,lc);
      // the green's slope, a quarter yard a texel, exactly what the ball feels
      const GN=256, gs=64, gx0=C.gc[0]-gs/2, gy0=C.gc[1]-gs/2, GD=new Uint8Array(GN*GN*4); for(let j=0;j<GN;j++) for(let i=0;i<GN;i++){ const x=gx0+(i+.5)*gs/GN, y=gy0+(j+.5)*gs/GN, o=(j*GN+i)*4; let r=[0,0]; if(C.sG(x,y)>-1.5) r=C.grad(x,y); GD[o]=Math.max(0,Math.min(255,Math.round((r[0]/.25+.5)*255))); GD[o+1]=Math.max(0,Math.min(255,Math.round((r[1]/.25+.5)*255))); GD[o+3]=255; }
      const tG=tex(); gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,GN,GN,0,gl.RGBA,gl.UNSIGNED_BYTE,GD);
      // the cards: trees and what stands by the green. z is [wide, foot's place across, top wide, top long]
      const L=[...C.trees.map(t=>({x:t.x,y:t.y,z:t.z,h:t.h,s:'t'+t.k,o:'o'+t.k})),...C.props.filter(p=>P.at[p.id]).map(p=>({x:p.x,y:p.y,z:p.z,h:p.h,s:p.id,o:null}))], CV=new Float32Array(L.length*4*17), CI=new Uint16Array(L.length*6);
      L.sort((a,b)=>a.y-b.y); L.forEach((t,i)=>{ const a=P.at[t.s]||P.at.t1, b=t.o&&(P.at[t.o]||P.at.o1)||a, wide=t.h*a[2]/a[3], aw=[a[0]/P.W,a[1]/P.H,a[2]/P.W,a[3]/P.H], bw2=[b[0]/P.W,b[1]/P.H,b[2]/P.W,b[3]/P.H], tw=t.o?wide*b[2]/a[2]:wide*.8, tl=tw*b[3]/b[2]*(t.o?1:.5);
        [[0,0],[1,0],[0,1],[1,1]].forEach((c,k)=>CV.set([t.x,t.y,t.z-(a[3]-a[5]>0?(a[3]-a[5])/a[3]*t.h:0),c[0],c[1],wide,a[4]/a[2],tw,tl,...aw,...bw2],(i*4+k)*17)); CI.set([i*4,i*4+1,i*4+2,i*4+1,i*4+3,i*4+2],i*6); });
      H={C,vb:buf(V),ib:buf(I,gl.ELEMENT_ARRAY_BUFFER),n:I.length,tS,tA,tG,cb:buf(CV),ci:buf(CI,gl.ELEMENT_ARRAY_BUFFER),cn:CI.length,GB:[gx0,gy0,gs,gs],B:[C.X0,C.Y0,bw,bh],ms:performance.now()-t0}; return H.ms; }
    const clampv=(v,a,b)=>v<a?a:v>b?b:v;
    function free(){ if(!H) return; gl.deleteBuffer(H.vb); gl.deleteBuffer(H.ib); gl.deleteBuffer(H.cb); gl.deleteBuffer(H.ci); [H.tS,H.tA,H.tG].forEach(t=>gl.deleteTexture(t)); H=null; }
    const flakes=(()=>{ const n=K.flakes, a=new Float32Array(n*4); for(let i=0;i<n*4;i++) a[i]=Math.abs(Math.sin(i*91.7+3)*4375.5)%1; return {b:buf(a),n}; })();

    /* THE CAMERA. e where it is, l what it looks at, f its lens in degrees up and down, up only off vertical in the top view */
    const cam={e:[0,-10,6],l:[0,20,0],f:46,up:[0,0,1],M:new Float32Array(16)};
    function size(w,h,s){ scale=s; W=Math.max(2,Math.round(w*s)); Hh=Math.max(2,Math.round(h*s)); if(cv.width!==W||cv.height!==Hh){ cv.width=W; cv.height=Hh; } cam.w=w; cam.h=h; }
    function aim(c){ Object.assign(cam,c); const z=norm(sub(cam.l,cam.e)), x=norm(cross(z,cam.up||[0,0,1])), y=cross(x,z), t=Math.tan(cam.f*Math.PI/360), as=cam.w/cam.h, n=.35, f=2600, A=1/(t*as), B=1/t, c1=(f+n)/(n-f), c2=2*f*n/(n-f), e=cam.e, m=cam.M;
      cam.x=x; cam.y=y; cam.z=z; cam.t=t; const tx=-dot(x,e), ty=-dot(y,e), tz=dot(z,e);
      m[0]=x[0]*A; m[4]=x[1]*A; m[8]=x[2]*A; m[12]=tx*A; m[1]=y[0]*B; m[5]=y[1]*B; m[9]=y[2]*B; m[13]=ty*B; m[2]=-z[0]*c1; m[6]=-z[1]*c1; m[10]=-z[2]*c1; m[14]=tz*c1+c2; m[3]=z[0]; m[7]=z[1]; m[11]=z[2]; m[15]=-tz; const sx=cam.sx||0, sy=cam.sy||0; for(const i of [0,4,8,12]){ m[i]+=sx*m[i+3]; m[i+1]+=sy*m[i+3]; } }
    const clip=(x,y,z)=>{ const m=cam.M; return [m[0]*x+m[4]*y+m[8]*z+m[12],m[1]*x+m[5]*y+m[9]*z+m[13],m[2]*x+m[6]*y+m[10]*z+m[14],m[3]*x+m[7]*y+m[11]*z+m[15]]; };
    // a place in the world on the screen, in points: [x, y, depth, points a yard]
    const at=(x,y,z)=>{ const q=clip(x,y,z); if(q[3]<.3) return null; return [(q[0]/q[3]*.5+.5)*cam.w,(.5-q[1]/q[3]*.5)*cam.h,q[3],cam.h/(2*cam.t*q[3])]; };
    // the place on level ground z under a point of the screen
    const under=(X,Y,z)=>{ const a=(X/cam.w*2-1-(cam.sx||0))*cam.t*cam.w/cam.h, b=(1-Y/cam.h*2-(cam.sy||0))*cam.t, d=[0,1,2].map(i=>cam.z[i]+cam.x[i]*a+cam.y[i]*b), k=(cam.e[2]-z)/-d[2]; if(!(k>0)||k>3000) return null; return [cam.e[0]+d[0]*k,cam.e[1]+d[1]*k]; };

    const figT=gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D,figT); for(const [k,v] of [[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.NEAREST]]) gl.texParameteri(gl.TEXTURE_2D,k,v); let figImg=null;
    const vec=(u,c)=>gl.uniform3fv(u,typeof c==='string'?hx(c):c);

    /* one frame. s: {t, top, zone, grid, ball, rip, flag, tracer, parts, fig} */
    function draw(s){ if(!H||!atlasOk||gl.isContextLost()) return false; const C=H.C, m=cam.M, top=s.top||0; gl.viewport(0,0,W,Hh); gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.depthFunc(gl.LEQUAL); { const r=hx(K.rough[0]); gl.clearColor(r[0]*.93,r[1]*.95,r[2]*1.04,1); } gl.clear(gl.DEPTH_BUFFER_BIT|gl.COLOR_BUFFER_BIT);
      const hi=s.steep||0, FD=[150+hi*4000,820+hi*9000];   // looking down there is no far off, so no haze: the way up to the map stays clear
      // ground
      { const {p,U,A}=pG; gl.useProgram(p); bind(H.vb,A,[['p',3,0],['n',3,3]],6); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,H.ib); gl.uniformMatrix4fv(U.M,false,m); gl.uniform3fv(U.E,cam.e); [['S',H.tS],['A',H.tA],['G',H.tG]].forEach(([n,t],i)=>{ gl.activeTexture(gl.TEXTURE0+i); gl.bindTexture(gl.TEXTURE_2D,t); gl.uniform1i(U[n],i); }); gl.activeTexture(gl.TEXTURE0);
        gl.uniform4fv(U.B,H.B); gl.uniform4fv(U.GB,H.GB); vec(U.L,norm(K.dir)); vec(U.LC,K.light); vec(U.SC,K.shade); vec(U.FOG,K.fog); gl.uniform2fv(U.FD,FD); gl.uniform1f(U.T,s.t%1000); gl.uniform1f(U.SNOW,K.snow); gl.uniform1f(U.TOP,top);
        vec(U.R0,K.rough[0]); vec(U.R1,K.rough[1]); vec(U.R2,K.rough[2]); vec(U.TU,K.tuft); vec(U.F0,K.fw[0]); vec(U.F1,K.fw[1]); vec(U.CU,K.cut); vec(U.G0,K.green[0]); vec(U.G1,K.green[1]); vec(U.FRC,K.fringe); vec(U.T0,K.tee[0]); vec(U.T1,K.tee[1]); vec(U.S0,K.sand[0]); vec(U.S1,K.sand[1]); vec(U.LIP,K.lip); vec(U.W0,K.deep); vec(U.W1,K.shallow); vec(U.ICE,K.ice); vec(U.GL,K.glint); vec(U.RK0,K.rock[0]); vec(U.RK1,K.rock[1]);
        gl.uniform2fv(U.PIN,C.pin); gl.uniform4f(U.TEE,0,.6,C.tee[0],C.tee[1]); const b=s.ball; gl.uniform3f(U.BALL,b?b.x:0,b?b.y:0,b?Math.max(0,b.z-C.h(b.x,b.y)):0); gl.uniform1f(U.BR,b&&!b.hide?Math.max(.05,b.r||.05):0);
        const z=s.zone; gl.uniform1f(U.ZON,z?z.a:0); if(z){ gl.uniform4f(U.ZC,z.x,z.y,z.dir,0); gl.uniform4f(U.ZA,z.aL,z.aR,z.bS,z.bL); vec(U.ZCOL,z.col); }
        const r=s.rip; gl.uniform4f(U.RIP,r?r.x:0,r?r.y:0,r?r.t:0,r?r.a:0); const g=s.grid; gl.uniform4f(U.GRID,g?g.x:0,g?g.y:0,g?g.r:1,g?g.a:0); gl.uniform1f(U.GA,g?g.dir:0); gl.uniform2f(U.GO,g?g.ox:0,g?g.oy:0); gl.drawElements(gl.TRIANGLES,H.n,gl.UNSIGNED_INT,0); unbind(A); }
      // cards
      { const {p,U,A}=pC; gl.useProgram(p); bind(H.cb,A,[['p',3,0],['c',2,3],['z',4,5],['a',4,9],['b',4,13]],17); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,H.ci); gl.uniformMatrix4fv(U.M,false,m); gl.uniform3fv(U.X,cam.x); gl.uniform3fv(U.Y,cam.y); gl.uniform3fv(U.E,cam.e); gl.uniform1f(U.K,top>.5?1:0); gl.uniform3fv(U.Z,cam.z); gl.uniform1f(U.NR,s.near==null?12:s.near); vec(U.FOG,K.fog); gl.uniform2f(U.FD,FD[0]*.7,FD[1]*.8); vec(U.LT,[1,1,1.02]); gl.bindTexture(gl.TEXTURE_2D,atlas); gl.uniform1i(U.I,0); gl.drawElements(gl.TRIANGLES,H.cn,gl.UNSIGNED_SHORT,0); unbind(A); }
      // sky, behind it all
      if(top<.5){ const {p,U,A}=pS; gl.useProgram(p); bind(quad,A,[['c',2,0]],2); gl.uniform3fv(U.X,cam.x); gl.uniform3fv(U.Y,cam.y); gl.uniform3fv(U.Z,cam.z); gl.uniform2f(U.F,cam.t*cam.w/cam.h,cam.t); gl.uniform3fv(U.C,[].concat(...K.sky.map(hx))); vec(U.HA,K.halo); vec(U.RA,K.ridge[0]); vec(U.RB,K.ridge[1]); vec(U.CA,K.cloud[0]); vec(U.CB,K.cloud[1]); gl.uniform1f(U.ST,K.stars); gl.uniform1f(U.MO,K.moon); gl.uniform1f(U.T,s.t%1000); vec(U.FOG,K.fog); gl.uniform2f(U.SH,cam.sx||0,cam.sy||0); gl.drawArrays(gl.TRIANGLE_STRIP,0,4); unbind(A); }
      gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
      const raw=[], tri=(q,c)=>raw.push(q[0],q[1],q[2],q[3],c[0],c[1],c[2],c[3]), four=(a,b,c,d,col)=>{ tri(a,col); tri(b,col); tri(c,col); tri(b,col); tri(d,col); tri(c,col); };
      // the flag: a pole and a cloth that moves in the wind. Far off it grows, so there is always something to aim at.
      if(s.flag!==0&&top<.5){ const x=C.pin[0], y=C.pin[1], z=C.h(x,y), d=Math.hypot(cam.e[0]-x,cam.e[1]-y,cam.e[2]-z), g=Math.max(1,d/62), ph=2.35*g, r=cam.x, a=s.flag==null?1:s.flag, pw=Math.max(.022*g,d*.0011*cam.t*2.2), up=(s.lift||0), P3=(o,h)=>clip(x+r[0]*o,y+r[1]*o,z+h+up);
        four(P3(-pw,0),P3(pw,0),P3(-pw,ph),P3(pw,ph),[.96,.97,1,a]); const n=7, fw=.92*g, fh=.60*g; let pa=null, pb=null; const sgn=C.wind&&C.wind.cross<0?-1:1; for(let i=0;i<=n;i++){ const u=i/n, wv=Math.sin(u*5.5-s.t*5.2)*.07*g*u, A=P3(sgn*(pw+fw*u),ph-.03*g+wv), B=P3(sgn*(pw+fw*u),ph-fh+wv+fh*.18*u); if(pa){ const lt=.86+.22*Math.cos(u*5.5-s.t*5.2); four(pb,B,pa,A,[.90*lt,.20*lt,.21*lt,a]); } pa=A; pb=B; } }
      const mk=[]; // tee markers
      if(top<.5) for(const sd of [-1,1]){ const x=sd*3.4, y=1.1, z=C.h(x,y)+.16; mk.push(x,y,z,.34,.88,.20,.20,1); }
      const flushRaw=()=>{ if(!raw.length) return; const {p,A}=pR; gl.useProgram(p); gl.bindBuffer(gl.ARRAY_BUFFER,dyn); gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(raw),gl.DYNAMIC_DRAW); bind(dyn,A,[['p',4,0],['c',4,4]],8); gl.drawArrays(gl.TRIANGLES,0,raw.length/8); unbind(A); raw.length=0; };
      if(s.arc&&s.arc.pts.length>1){ const q=s.arc.pts, n=q.length; for(let i=1;i<n;i++){ const a0=q[i-1], b0=q[i], ua=(i-1)/(n-1), ub=i/(n-1), c=s.arc.col, w0=.02+.13*ua, w1=.02+.13*ub, P=(p,w)=>clip(p[0]+(p[0]-s.arc.c[0])*w,p[1]+(p[1]-s.arc.c[1])*w,p[2]+(p[2]-s.arc.c[2])*w); four(P(a0,-w0),P(a0,w0*.2),P(b0,-w1),P(b0,w1*.2),[c[0],c[1],c[2],s.arc.a*ub*ub*.8]); } }
      flushRaw();
      // the golfer
      const fg=s.fig; if(fg&&fg.f&&fg.f.img){ const f=fg.f; if(figImg!==f.img){ gl.bindTexture(gl.TEXTURE_2D,figT); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true); gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,f.img); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false); figImg=f.img; }
        const k=fg.h/(fg.size||f.fig), of=fg.off||[0,0], a=[f.foot[0]+of[0],f.foot[1]+of[1]], r=norm([cam.x[0],cam.x[1],0]), z0=fg.z, P2=(u,v)=>{ const ox=(u*f.W-a[0])*k, oz=(a[1]-v*f.H)*k; const q=clip(fg.x+r[0]*ox,fg.y+r[1]*ox,z0+oz*1.02); return q; };
        const v=[]; [[0,1],[1,1],[0,0],[1,0]].forEach(c=>{ const q=P2(c[0],c[1]); v.push(q[0],q[1],q[2]-.002*q[3],q[3],c[0],c[1]); }); const {p,U,A}=pF; gl.useProgram(p); gl.bindBuffer(gl.ARRAY_BUFFER,dynF); gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(v),gl.DYNAMIC_DRAW); bind(dynF,A,[['p',4,0],['t',2,4]],6); gl.bindTexture(gl.TEXTURE_2D,figT); gl.uniform1i(U.I,0); vec(U.LT,K.snow?[.96,.97,1.05]:[1.04,1.01,.95]); gl.uniform1f(U.A,fg.a==null?1:fg.a); gl.depthMask(false);
        // the aura he wears: his own shape in its colour, a little bigger, breathing (hvsw-glow on the other screens)
        if(fg.glow){ const c=hx(fg.glow), al=.16+.10*Math.sin(s.t*2.6); for(let i=0;i<8;i++){ const an=i*.785, o=i%2?3.4:2.2, w=v.slice(); for(let j=0;j<4;j++){ w[j*6]+=Math.cos(an)*o*2/cam.w*w[j*6+3]; w[j*6+1]+=Math.sin(an)*o*2/cam.h*w[j*6+3]; w[j*6+2]+=.004*w[j*6+3]; } gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(w),gl.DYNAMIC_DRAW); gl.uniform4f(U.GLW,c[0],c[1],c[2],al); gl.drawArrays(gl.TRIANGLE_STRIP,0,4); } gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(v),gl.DYNAMIC_DRAW); }
        gl.uniform4f(U.GLW,0,0,0,0); gl.drawArrays(gl.TRIANGLE_STRIP,0,4); gl.depthMask(true); unbind(A); }
      // the tracer: a ribbon a set number of points wide, with a glow under it
      const T=s.tracer; if(T&&T.pts.length>1){ const q=T.pts.map(p=>clip(p[0],p[1],p[2])), n=q.length, L=[[7,T.glow,.16],[3.8,T.glow,.34],[2.2,T.col,1],[1,[1,1,1],.95]]; gl.depthMask(false);
        for(const [w,c,al] of L){ let pa=null, pb=null; for(let i=0;i<n;i++){ const a=q[i]; if(a[3]<.4){ pa=null; continue; } const b=q[Math.min(n-1,i+1)], b0=q[Math.max(0,i-1)]; if(b[3]<.4||b0[3]<.4){ pa=null; continue; } let dx=(b[0]/b[3]-b0[0]/b0[3])*cam.w, dy=(b[1]/b[3]-b0[1]/b0[3])*cam.h; const l=Math.hypot(dx,dy)||1; dx/=l; dy/=l; const u=i/(n-1), ww=w*(.55+.45*u), ox=-dy*ww/cam.w*a[3], oy=dx*ww/cam.h*a[3], A=[a[0]+ox,a[1]+oy,a[2]-.001*a[3],a[3]], B=[a[0]-ox,a[1]-oy,a[2]-.001*a[3],a[3]], fa=al*T.a*Math.min(1,.10+u*1.5); if(pa) four(pb,B,pa,A,[c[0],c[1],c[2],fa]); pa=A; pb=B; } }
        flushRaw(); gl.depthMask(true); }
      // the ball
      const b=s.ball; if(b&&!b.hide){ const q=clip(b.x,b.y,b.z), ppy=cam.h/(2*cam.t*q[3]); if(q[3]>.3){ const r=Math.max(b.min||2.1,b.r*ppy), {p,U,A}=pB; gl.useProgram(p); bind(quad,A,[['c',2,0]],2); gl.uniform4f(U.p,q[0],q[1],q[2],q[3]); gl.uniform1f(U.s,r); gl.uniform2f(U.r,2/cam.w,2/cam.h); vec(U.C,b.col||[1,1,1]); gl.uniform1f(U.SP,b.spin||0); gl.drawArrays(gl.TRIANGLE_STRIP,0,4); unbind(A); } }
      const HP=Hh/(2*cam.t)*2;
      for(const [L,sf] of [[mk,1],[s.pts||[],0]]) if(L.length){ const {p,U,A}=pP; gl.useProgram(p); gl.bindBuffer(gl.ARRAY_BUFFER,dyn); gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(L),gl.DYNAMIC_DRAW); bind(dyn,A,[['p',4,0],['c',4,4]],8); gl.uniformMatrix4fv(U.M,false,m); gl.uniform1f(U.H,HP*.5); gl.uniform1f(U.SOFT,sf); gl.drawArrays(gl.POINTS,0,L.length/8); unbind(A); }
      if(top<.5&&s.snow!==0){ const {p,U,A}=pN; gl.useProgram(p); bind(flakes.b,A,[['s',4,0]],4); gl.uniformMatrix4fv(U.M,false,m); gl.uniform3fv(U.E,cam.e); gl.uniform3fv(U.Z,cam.z); gl.uniform1f(U.T,s.t%1000); gl.uniform1f(U.H,HP); gl.uniform2f(U.WD,C.wind?C.wind.cross*C.wind.mph*.12:0,C.wind?-C.wind.head*C.wind.mph*.12:0); vec(U.C,K.flake); gl.depthMask(false); gl.drawArrays(gl.POINTS,0,Math.round(flakes.n*(s.snow==null?1:s.snow))); gl.depthMask(true); unbind(A); }
      gl.disable(gl.BLEND); return true; }
    function dispose(){ free(); const e=gl.getExtension('WEBGL_lose_context'); if(e) e.loseContext(); }
    return { load, draw, size, aim, at, under, cam, dispose, K, ready:()=>atlasOk, lost:()=>gl.isContextLost(), px:()=>[W,Hh], hole:()=>H&&H.C };
  }
  let PROPS=/*PROPS*/{"winter":{"W":2048,"H":1024,"at":{"club":[1,1,529,349,262.5,370.6,0.062],"t4":[532,1,209,293,104.6,278.4,0.036],"t2":[743,1,168,280,83.6,275.4,0.036],"t0":[913,1,174,257,86.6,252.4,0.036],"o4":[1089,1,209,256,104.6,105.3,0.036],"t3":[1300,1,198,232,102.6,223.4,0.036],"t1":[1500,1,168,226,83.6,221.4,0.036],"o0":[1670,1,174,172,86.6,92.3,0.036],"o1":[1846,1,168,167,83.6,89.3,0.036],"o2":[1,352,168,166,83.6,90.3,0.036],"stand":[171,352,249,147,124,130.9,0.05],"o3":[422,352,198,125,102.6,106.3,0.036],"lamp":[622,352,68,118,33.3,115.6,0.06],"snowman":[692,352,76,109,26.3,104.3,0.03],"cart":[770,352,83,78,44.5,72.3,0.026]}},"summer":{"W":2048,"H":1024,"at":{"club":[1,1,526,349,262.5,370.6,0.062],"t2":[529,1,231,272,115.6,261.4,0.036],"t0":[762,1,174,257,86.6,252.4,0.036],"t1":[938,1,185,252,79.6,241.4,0.036],"t3":[1125,1,222,231,95.6,220.4,0.036],"o2":[1349,1,231,190,115.6,132.3,0.036],"o3":[1582,1,222,181,95.6,114.3,0.036],"o1":[1806,1,185,176,79.6,119.3,0.036],"o0":[1,352,174,172,86.6,92.3,0.036],"stand":[177,352,249,147,124,130.9,0.05],"lamp":[428,352,68,118,33.3,115.6,0.06],"cart":[498,352,83,78,44.5,72.3,0.026]}}};
  window.RTT_PLAY_VIEW={ make, LOOK };
})();
