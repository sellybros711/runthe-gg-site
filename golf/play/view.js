/* THE PICTURE of the playable round: one hole in WebGL, small enough for a phone. Same stuff and same light as Putt Putt Tour:
   everything that stands is a voxel model from the kit (kit.js), lit by the same sun, shade by face, with its corners darkened; the
   sky, the haze and the water are its camera's own sums (golf/putt/cam3d.js). The ground is one mesh, and what is on it is cut in
   cells of one voxel: twice as big each time they would be smaller than a pixel, so nothing shimmers from the air.
   Models further off are the same models with half the detail, and half again. HOW FAR IS COUNTED FROM THE BALL (s.ref), never from the
   eye: turn, tilt or zoom the camera and not one model changes. Only a new place changes it, and then one level melts into the next
   over a wide band while the ball flies. At rest every model is wholly one level or the other. Everything is built, and on the card, before a hole is shown (work, send). The golfer is his own frames on a card.
   Publishes RTT_PLAY_VIEW. Nothing here knows the score or the rules. */
(function(){
  const SD=12, FOOT=2.02/2.5, GRAIN=FOOT/6;   // SD: the furthest a distance is kept, in yards. FOOT: a foot of the kit, in yards. GRAIN: one voxel
  const hx=c=>{ const n=parseInt(c.slice(1),16); return [(n>>16)/255,(n>>8&255)/255,(n&255)/255]; };
  /* THE LOOK of a season, in Putt Putt's colours (its ice age and its clubhouse). A season with no row is summer. */
  const SUN=[.52,-.5,.69];   // behind his right shoulder, so what he plays toward is lit. The kit's own sun, turned with the buildings.
  const LOOK={
    winter:{ snow:1, sky:[.38,.64,.92], haze:'#dbe8f4', hill:'#c2d3e4', rough:['#e9f0f6','#f4f8fb','#d5e1ec'], tuft:'#b9c9cf', fw:['#67bb5a','#58aa4e'], cut:'#93c99a', green:['#4cc163','#3fb056'], fringe:'#3c9348', tee:['#66ba59','#58aa4e'], sand:['#f2dfa8','#e0c88c'], lip:'#6b4a2e', bank:'#8a6a4a', deep:'#1f6fb4', shallow:'#5fc3e4', ice:'#ffffff',
      leaves:['#1e4a34','#2c6044','#173a2a'], trees:['pine','pine','pine','pine'], rock:['#8f98a6','#747d8b','#aab3bf','#f4f9ff'], flakes:90, flake:'#ffffff', puff:['#ffffff','#dfe9ff'], turf:['#67bb5a','#4f9a46','#7ccb6c'], soil:['#5f4128','#835f3a','#46301c'] },
    summer:{ snow:0, sky:[.38,.64,.92], haze:'#cfe0c4', hill:'#7fae6e', rough:['#4f9a40','#5aa84a','#438a37'], tuft:'#2f7230', fw:['#74c65a','#64b64c'], cut:'#5cab48', green:['#4cc163','#3fb056'], fringe:'#3f9a48', tee:['#72c458','#64b64c'], sand:['#f2dfa8','#e0c88c'], lip:'#6b4a2e', bank:'#8a6a4a', deep:'#1f7fae', shallow:'#5fcbd4', ice:'#ffffff',
      leaves:['#2f7d3e','#3b8f4a','#25693a'], trees:['broad','pine','broad','pine'], rock:['#9a917e','#857c6a','#aaa18e'], flakes:22, flake:'#fff3c4', puff:['#d8f0c0','#8fc870'], turf:['#74c65a','#4f9a40','#8ad070'], soil:['#5f4128','#835f3a','#46301c'] } };

  const FOG=`uniform vec3 HZ;uniform vec2 FD;uniform vec2 RS;
vec3 haze(vec3 c,float d){float f=max(0.,d-FD.x)/FD.y;f*=f;return mix(c,HZ,f/(.55+f));}
vec3 vig(vec3 c){vec2 q=gl_FragCoord.xy/RS-vec2(.5,.48);q*=vec2(.92,.8);float v=clamp((dot(q,q)-.15)*2.2,0.,1.);return mix(c,vec3(.03,.04,.09),v*.22);}
`;
  const VS_GROUND=`attribute vec3 p;attribute vec3 n;uniform mat4 M;uniform vec3 E;varying vec3 w;varying vec3 N;varying float d;void main(){w=p;N=n;d=distance(p,E);gl_Position=M*vec4(p,1.);}`;
  const FS_GROUND=`#extension GL_OES_standard_derivatives : enable
precision highp float;varying vec3 w;varying vec3 N;varying float d;
uniform sampler2D S;uniform sampler2D A;uniform vec4 B;uniform vec3 E;uniform vec3 L;uniform float T;uniform float SNOW;uniform float TOP;uniform vec3 SKY;
uniform vec3 R0;uniform vec3 R1;uniform vec3 R2;uniform vec3 TU;uniform vec3 F0;uniform vec3 F1;uniform vec3 CU;uniform vec3 G0;uniform vec3 G1;uniform vec3 FRC;uniform vec3 T0;uniform vec3 T1;uniform vec3 S0;uniform vec3 S1;uniform vec3 LIP;uniform vec3 BK;uniform vec3 W0;uniform vec3 W1;uniform vec3 ICE;
uniform vec2 PIN;uniform vec3 BALL;uniform float BR;uniform vec4 ZC;uniform vec4 ZA;uniform vec3 ZCOL;uniform float ZON;uniform vec4 RIP;uniform vec4 GRID;uniform vec4 SCA[6];uniform vec4 SCB[6];uniform vec3 SO0;uniform vec3 SO1;uniform float GA;uniform vec2 GO;uniform vec4 TEE;
${FOG}
float h(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){vec2 q=w.xy;vec2 fx=vec2(length(vec2(dFdx(q.x),dFdy(q.x))),length(vec2(dFdx(q.y),dFdy(q.y))));float px=max(fx.x,fx.y);
 // one cell is one voxel, or two, or four: whatever the eye can still hold still
 const float GR=${GRAIN.toFixed(5)};vec2 lv=max(vec2(0.),ceil(log2(fx*1.25/GR)));vec2 cs=GR*exp2(lv);vec2 ci=floor(q/cs);vec2 c0=(ci+.5)*cs;vec2 lf=max(vec2(0.),log2(fx*1.25/GR));float lm=max(lf.x,lf.y);float nr=1.-smoothstep(.5,4.5,lm);vec2 lw=smoothstep(.45,1.,1.-(lv-lf));vec2 cn=floor(q/(cs*2.));float lk=max(lw.x,lw.y);
 vec2 uv=(c0-B.xy)/B.zw;vec4 s=(texture2D(S,clamp(uv,0.001,.999))-.5)*${(SD*2).toFixed(1)};vec4 a=texture2D(A,clamp(uv,0.001,.999));float inb=step(0.,uv.x)*step(uv.x,1.)*step(0.,uv.y)*step(uv.y,1.);if(inb<.5){s=vec4(-12.);a=vec4(1.);}
 float r1=mix(h(ci+lv*17.),h(cn+(lv+1.)*17.),lk),r2=mix(h(floor(ci*vec2(1.,.34))+lv*5.+9.),h(floor(cn*vec2(1.,.34))+(lv+1.)*5.+9.),lk);float n1=vn(c0*.055),n2=vn(c0*.31+7.),ed=(vn(c0*1.7)-.5)*.55;vec3 nn=normalize(N);
 float gn=(floor(r1*4.)/3.-.5);   // four tones to a cell
 // off the hole
 vec3 c=mix(R0,R1,step(.52,n1+(r1-.5)*.12));c=mix(c,R2,step(.66,n2+(r1-.5)*.16)*mix(.75,.4,TOP));c*=1.+gn*mix(.10,.045,SNOW)*nr;
 float by=smoothstep(-15.,-3.,max(s.r,s.g));if(SNOW>.5){c=mix(c,mix(TU,CU,.55),step(.80-.16*by,vn(c0*vec2(2.6,1.9))*.72+r2*.28)*by*.62);}else{c=mix(c,TU,step(.72,r2)*.34*nr);}
 // the first cut, with a step in height at its edge: a lit rim, then its shade
 float cv=max(s.r,s.g+1.7)+ed;float cu=step(-3.35,cv);c=mix(c,CU*(1.+gn*.11*nr),cu);float rim=(1.-cu)*step(-3.35-max(.27,cs.x),cv);c=mix(c,mix(c*1.03,c*.80,step(.0,ed)),rim*mix(.6,.9,SNOW));
 // the fairway, mown in bands. Far off the bands melt together before they can flicker.
 float bw=q.y+q.x*.18;bw=c0.y+c0.x*.18;float st=mod(floor(bw/7.5),2.);st=mix(st,.5,smoothstep(1.6,4.2,fx.y));float fw=step(0.,s.r+ed*.45);vec3 f=mix(F0,F1,st)*(1.+gn*.09*nr+(r2-.5)*.06*nr+(n2-.5)*.06);c=mix(c,c*.86,(1.-fw)*step(-.16-cs.x*.5,s.r+ed*.45));c=mix(c,f,fw);
 vec2 tq=abs(c0-TEE.xy)-TEE.zw;float td=max(tq.x,tq.y);if(TEE.z>0.){float tm=step(td,0.);c=mix(c,c*.78,step(td,.28)*(1.-tm));c=mix(c,mix(T0,T1,mod(floor(c0.x/1.35),2.))*(1.+gn*.08*nr),tm);}
 // collar, fringe and green, each a step down in height, the green in squares
 float fr=step(-1.75,s.g+ed*.3);c=mix(c,FRC*(1.+gn*.10*nr),fr);float gr=step(0.,s.g);c=mix(c,c*.80,fr*(1.-gr)*step(-.20-cs.x*.4,s.g));vec2 ck=floor(vec2(c0.x+c0.y,c0.y-c0.x)/2.7);float cx=mix(mod(ck.x+ck.y,2.),.5,smoothstep(1.2,2.6,px));vec3 g=mix(G0,G1,cx)*(1.+gn*.045*nr);c=mix(c,g,gr);
 // sand: raked in lines, four cells apart, its turf standing over it with the soil showing
 float sa=step(0.,s.b);float rk=mod(floor((s.b*7.4+vn(c0*.5)*2.6)/1.),4.);vec3 sd=mix(S0,S1,step(rk,.5)*.62*nr+step(.5,vn(c0*.9))*.20)*(1.+gn*.07*nr);c=mix(c,c*1.07,step(-.62,s.b)*(1.-sa));c=mix(c,LIP*(1.+gn*.22),step(-.20-cs.x*.3,s.b)*(1.-sa));sd*=mix(vec3(.66,.66,.76),vec3(1.),smoothstep(.12,1.0,s.b));c=mix(c,sd,sa);
 // the light: a warm sun, blue shade, exactly the kit's
 c*=.93+.14*n2;float sh=a.r;vec3 sky=vec3(.68,.72,.80),sun=vec3(1.,.90,.70)*.72;float dl=max(0.,dot(nn,L));vec3 lit=(sky*mix(.80,1.,a.g)+sun*dl*sh)*mix(vec3(.86),vec3(.80,.81,.84),SNOW*(1.-max(cu,fr)));c*=lit;
 // water: a bank of earth, stones, a pale edge, then deeper in steps, the sky lying on it and the light catching a cell here and there
 float bk=step(-.95,s.a+ed*.7)*(1.-step(0.,s.a));c=mix(c,mix(BK,LIP,step(.55,r1))*(.86+.3*r2)*lit,bk);c=mix(c,c*.72,bk*step(-.22,s.a));
 if(s.a>0.){vec3 v=normalize(E-w);float dp=s.a+(n2-.5)*2.2;vec3 wc=dp<.55?mix(W1,ICE,.55):dp<1.9?W1:dp<4.4?mix(W1,W0,.45):dp<7.6?mix(W1,W0,.78):W0;float fz=.10+.55*pow(1.-clamp(v.z,0.,1.),3.);wc=mix(wc,SKY,fz*(1.-TOP*.7));vec2 wq=floor(c0/(GR*3.))*(GR*3.);float rr=sin(wq.x*2.1+wq.y*3.7+T*1.1)+sin(wq.x*-3.3+wq.y*2.3-T*1.4)+sin(wq.y*5.1+T*.8);wc*=1.+rr*.022;wc+=step(2.5,rr)*vec3(.24,.26,.28)*(1.-smoothstep(60.,170.,d));
  float fo=step(s.a+(vn(c0*1.9+T*.22)-.5)*.7,.34);wc=mix(wc,ICE,fo*.7);if(RIP.w>0.){float rd=distance(c0,RIP.xy);for(int k=0;k<3;k++){float rad=(RIP.z-float(k)*.32)*3.4;if(rad>0.)wc+=vec3(.7)*step(abs(rd-rad),.22)*exp(-rad*.32)*RIP.w;}}c=wc*mix(vec3(.80,.84,.92),vec3(1.),sh);}
 // the green's read: a faint net of lines a yard and a half apart, bent by the ground it lies on
 if(GRID.w>0.&&s.g>.05){float ca=cos(GA),sa2=sin(GA);vec2 rl=q-GO;vec2 cq=vec2(rl.x*ca-rl.y*sa2,rl.x*sa2+rl.y*ca)/1.5+.5;vec2 fq=fract(cq);float pw=max(px*.5,.008);float dx=min(fq.y,1.-fq.y),dy=min(fq.x,1.-fq.x);float ln=max(smoothstep(pw*1.6,pw*.6,dx),smoothstep(pw*1.6,pw*.6,dy));
  float fade=1.-smoothstep(GRID.z*.72,GRID.z,distance(q,GRID.xy));fade*=GRID.w*smoothstep(.05,1.2,s.g);c=mix(c,vec3(.86,.97,1.),ln*.17*fade);}
 // where a club has been: soil, a torn edge, longer than it is wide
 for(int i=0;i<6;i++){vec4 a1=SCA[i];if(a1.w<=0.)continue;vec4 b1=SCB[i];vec2 e=q-a1.xy;float u=e.x*b1.y-e.y*b1.x,v=e.x*b1.x+e.y*b1.y;if(abs(v)>a1.w*1.6||abs(u)>a1.w*1.6)continue;vec2 cl=floor(vec2(u,v)/.034);float j=h(cl)*.30-.15;float rr=length(vec2(u/a1.z,v/a1.w))+j;float in1=step(rr,1.);vec3 so=mix(SO0,SO1,step(.45,h(cl+3.)))*(.72+.36*clamp(u/a1.z*.5+.6,0.,1.));if(b1.z>.5){c*=1.-.24*step(rr,1.1);}else{c=mix(c,so*lit,in1);c=mix(c,c*.72,step(rr,1.22)*(1.-in1));}}
 // the cup
 float pd=distance(q,PIN);c=mix(c,vec3(.97),smoothstep(.105+px,.105,pd)*step(.0,s.g)*(1.-smoothstep(.0,.5,px)));c=mix(c,vec3(.02,.05,.05),smoothstep(.088+px*.5,.088,pd)*step(0.,s.g));
 // the ball's shadow, down the light
 if(BR>0.){vec2 bs=BALL.xy+vec2(-L.x,-L.y)/L.z*BALL.z*.5;float bd2=length((q-bs)*vec2(1.,.9));float br=BR*(1.+BALL.z*.05);c*=1.-.55*smoothstep(br*1.5,br*.4,bd2)/(1.+BALL.z*.06);}
 // where a good swing lands
 if(ZON>0.){vec2 e=q-ZC.xy;float sn=sin(ZC.z),cs2=cos(ZC.z);float u=e.x*cs2-e.y*sn,v=e.x*sn+e.y*cs2;float r=length(vec2(u/(u>0.?ZA.y:ZA.x),v/(v>0.?ZA.w:ZA.z)));if(ZC.w>0.){float an=atan(v,u);r*=1.+ZC.w*(sin(an*7.+1.3)*.5+sin(an*13.+4.)*.32+sin(an*23.)*.18);}float fwd=max(fwidth(r),.0005);
  float inn=1.-smoothstep(1.-fwd,1.,r);c=mix(c,ZCOL,inn*(.20+.10*(1.-r))*ZON);float ring=1.-smoothstep(1.1,2.3,abs(r-1.)/fwd);float core=(1.-smoothstep(.7,1.5,abs(r-.45)/fwd))*.55;c=mix(c,ZCOL*1.08,max(ring,core)*ZON);}
 gl_FragColor=vec4(vig(TOP>.5?c:haze(c,d)),1.);}`;
  const VS_SKY=`attribute vec2 c;varying vec2 u;void main(){u=c;gl_Position=vec4(c,.9999,1.);}`;
  const FS_SKY=`precision highp float;varying vec2 u;uniform vec3 X;uniform vec3 Y;uniform vec3 Z;uniform vec2 F;uniform vec2 SH;uniform vec3 SKY;uniform vec3 HL;uniform sampler2D I;uniform float T;
${FOG}
float h(float p){return fract(sin(p*91.7)*437.5);}
void main(){vec3 r=normalize(X*(u.x-SH.x)*F.x+Y*(u.y-SH.y)*F.y+Z);float e=r.z;if(e<0.){gl_FragColor=vec4(vig(HZ),1.);return;}vec3 c=mix(HZ,SKY,smoothstep(0.,.22,e));float az=atan(r.y,r.x)/6.28318+.5;vec4 t=texture2D(I,vec2(az+T*.0004,e));c=mix(c,vec3(1.),t.r);
 // far hills, stepped like everything else, a line of woods along the near ones
 float a1=floor(az*420.)/420.,a2=floor(az*900.)/900.;float g1=texture2D(I,vec2(a1,.5)).g*.105,g2=texture2D(I,vec2(a2*1.7+.3,.5)).g*.062+h(floor(az*900.))*.0045;g1=floor(g1*260.)/260.;g2=floor(g2*420.)/420.;if(e<g1)c=mix(HZ,HL,e>g1-.006?.20:.34);if(e<g2)c=mix(HZ,HL*.82,e>g2-.005?.44:.58);gl_FragColor=vec4(vig(c),1.);}`;
  /* THE KIT'S MODELS. The sums are Putt Putt's own (cam3d.js VS_M and KIT_FS). iA: where it stands and how big, iB: which way it is
     turned, how tall, and its half width. What stands between the camera and him is seen through. */
  const VS_KIT=`attribute vec3 p;attribute vec4 c;attribute vec4 iA;attribute vec4 iB;attribute float iC;varying float fd;uniform mat4 M;uniform vec3 SU;uniform vec3 E;uniform vec3 Z;uniform float NR;uniform float TOP;varying vec3 vC;varying vec3 vL;varying vec3 vP;varying vec3 vN;varying float vD;varying float th;void main(){fd=iC;vec3 w=vec3(p.x*iB.x-p.y*iB.y,p.x*iB.y+p.y*iB.x,p.z*iB.z)*iA.w+iA.xyz;gl_Position=M*vec4(w,1.);vD=distance(w,E);vP=p;float q=floor(c.a*255.+.5),f=mod(q,8.),s=mod(floor(q/8.),2.),l=floor(q/16.)/15.;vec3 n=f<.5?vec3(1.,0.,0.):f<1.5?vec3(-1.,0.,0.):f<2.5?vec3(0.,1.,0.):f<3.5?vec3(0.,-1.,0.):f<4.5?vec3(0.,0.,1.):vec3(0.,0.,-1.);vN=n;vec3 r=vec3(n.x*iB.x-n.y*iB.y,n.x*iB.y+n.y*iB.x,n.z);float d=max(0.,dot(r,SU))*s;
 vec3 sky=mix(vec3(.58,.58,.60),vec3(.68,.72,.80),r.z*.5+.5)+vec3(.05,.045,.03)*r.x;vL=sky*l+vec3(1.,.90,.70)*.72*d*(.55+.45*l);vC=c.rgb;
 vec2 zh=normalize(Z.xy+vec2(1e-5));vec2 pe=iA.xy-E.xy;float al=dot(pe,zh),la=abs(pe.x*zh.y-pe.y*zh.x);th=TOP>.5||iB.w<=0.?0.:(1.-smoothstep(NR-3.,NR+1.,al))*(1.-smoothstep(iB.w*.9,iB.w+2.2,la));th=max(th,iB.w<=0.?0.:1.-smoothstep(1.2,3.2,vD));}`;
  const FS_KIT=`#extension GL_OES_standard_derivatives : enable
precision highp float;varying vec3 vC;varying vec3 vL;varying vec3 vP;varying vec3 vN;varying float vD;varying float th;varying float fd;uniform float UU;uniform float SC;uniform float TOP;
${FOG}
void main(){if(fd<.995||fd>1.5){float dn=fract(52.9829*fract(dot(floor(gl_FragCoord.xy),vec2(.00584,.06711))));if(fd<1.5?dn>=fd:dn<fd-2.)discard;}
 if(th>.02){vec2 pc=floor(gl_FragCoord.xy);if(fract(52.9829*fract(dot(pc,vec2(.06711,.00584))))<th*1.05)discard;}
 vec3 nn=floor(vN+.5);vec3 g=floor(vP/UU-nn*.5+.001);vec3 h=fract(g*.1031);h+=dot(h,h.zyx+31.32);float n=fract((h.x+h.y)*h.z),nr=1.-smoothstep(20.,90.,vD/SC);vec3 c=vC*(1.+(n-.5)*.11*nr);vec3 q=vP/UU,w=fwidth(q);vec3 e=abs(fract(q+.5)-.5)/max(w,vec3(1e-4));e+=abs(nn)*99.;float m=min(e.x,min(e.y,e.z));c*=1.-(1.-smoothstep(.0,1.3,m))*.13*(1.-smoothstep(9.,30.,vD/SC));c*=vL;gl_FragColor=vec4(vig(TOP>.5?c:haze(c,vD)),1.);}`;
  const VS_PT=`attribute vec4 p;attribute vec4 c;uniform mat4 M;uniform float H;varying vec4 k;void main(){gl_Position=M*vec4(p.xyz,1.);gl_PointSize=clamp(p.w*H/gl_Position.w,1.,H*.016+3.);k=c;}`;
  const FS_PT=`precision highp float;varying vec4 k;uniform float SOFT;void main(){vec2 q=gl_PointCoord*2.-1.;if(SOFT>.5&&dot(q,q)>1.)discard;gl_FragColor=k;}`;
  const VS_SNOW=`attribute vec4 s;uniform mat4 M;uniform vec3 E;uniform vec3 Z;uniform float T;uniform float H;uniform vec2 WD;varying float a;void main(){vec3 B=vec3(34.,34.,17.);vec3 v=s.xyz*B+vec3(WD.x*T+sin(T*.8+s.w*40.)*.6,WD.y*T,-T*(1.1+s.w*1.1));vec3 o=E+Z*15.;vec3 w=mod(v-o+B*.5,B)-B*.5+o;gl_Position=M*vec4(w,1.);float d=gl_Position.w;gl_PointSize=clamp((.030+.035*s.w)*H/d,1.,7.);a=smoothstep(1.5,5.,d)*(1.-smoothstep(16.,24.,d))*(.45+.5*s.w);}`;
  const FS_SNOW=`precision highp float;varying float a;uniform vec3 C;void main(){gl_FragColor=vec4(C,a);}`;
  const VS_RAW=`attribute vec4 p;attribute vec4 c;varying vec4 k;void main(){k=c;gl_Position=p;}`, FS_RAW=`precision highp float;varying vec4 k;void main(){gl_FragColor=k;}`;
  const VS_FIG=`attribute vec4 p;attribute vec2 t;varying vec2 u;void main(){u=t;gl_Position=p;}`, FS_FIG=`precision highp float;varying vec2 u;uniform sampler2D I;uniform vec3 LT;uniform float A;uniform vec4 GLW;void main(){vec4 c=texture2D(I,u);if(GLW.a>0.){if(c.a<.6)discard;gl_FragColor=GLW;return;}if(c.a<.04)discard;if(c.a<.6){gl_FragColor=vec4(.04,.07,.20,c.a*1.5*A);return;}gl_FragColor=vec4(c.rgb/c.a*LT,A);}`;
  const VS_BALL=`uniform vec4 p;uniform float s;attribute vec2 c;varying vec2 u;uniform vec2 r;void main(){u=c;gl_Position=vec4(p.xy+c*s*r*p.w,p.z-.0004*p.w,p.w);}`, FS_BALL=`precision highp float;varying vec2 u;uniform vec3 C;uniform float SP;void main(){float r=dot(u,u);if(r>1.)discard;vec3 n=vec3(u,sqrt(1.-r));float l=clamp(dot(n,normalize(vec3(-.45,.65,.6))),0.,1.);vec3 c=C*mix(vec3(.55,.62,.82),vec3(1.06),l);float a=SP;vec2 q=vec2(u.x,u.y*cos(a)-n.z*sin(a));float dm=step(.55,fract(q.x*2.6+.5))*step(.55,fract(q.y*2.6+.5));c-=dm*.08;c=mix(c,vec3(.10,.14,.28),smoothstep(.80,1.,r)*.55);gl_FragColor=vec4(c,1.);}`;

  const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]], dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2], cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]], norm=a=>{ const l=Math.hypot(a[0],a[1],a[2])||1; return [a[0]/l,a[1]/l,a[2]/l]; };

  // the sky, painted once: clouds in r, the far hills' line in g. Round the compass by height (cam3d.js skyPic)
  function skyPic(){ const W=512, Hh=128, D=new Uint8Array(W*Hh*4), hq=(x,y,z)=>{ let h=Math.imul(x|0,374761393)^Math.imul(y|0,668265263)^Math.imul(z|0,2147393437); h=Math.imul(h^(h>>>13),1274126177); return ((h^(h>>>16))>>>0)/4294967296; }, L=(x,y,w)=>{ const i=Math.floor(x), j=Math.floor(y); let f=x-i, g=y-j; const m=a=>((a%w)+w)%w; f=f*f*(3-2*f); g=g*g*(3-2*g); return (hq(m(i),j,5)*(1-f)+hq(m(i+1),j,5)*f)*(1-g)+(hq(m(i),j+1,5)*(1-f)+hq(m(i+1),j+1,5)*f)*g; }, ss=(a,b,v)=>{ v=Math.max(0,Math.min(1,(v-a)/(b-a))); return v*v*(3-2*v); };
    for(let x=0;x<W;x++){ const hl=.3+.4*L(x/W*24,1,24)+.12*L(x/W*120,2,120); for(let y=0;y<Hh;y++){ const e=(y+.5)/Hh, k=L(x/W*22,e*9,22)*.62+L(x/W*60,e*24,60)*.26+L(x/W*130,e*54,130)*.12, o=(y*W+x)*4; D[o]=255*(ss(.56,.6,k)*.5+ss(.63,.67,k)*.35)*ss(.05,.14,e)*(1-ss(.45,.75,e)); D[o+1]=255*hl; D[o+3]=255; } } return {W,H:Hh,D}; }

  function make(cv,season){
    const gl=cv.getContext('webgl',{antialias:false,alpha:false,powerPreference:'high-performance',preserveDrawingBuffer:false}); if(!gl) return null;
    if(!gl.getExtension('OES_standard_derivatives')||!gl.getExtension('OES_element_index_uint')) return null; const IX=gl.getExtension('ANGLE_instanced_arrays');
    const K=LOOK[season]||LOOK.summer, KIT=window.RTT_PLAY_KIT;
    const prog=(v,f)=>{ const p=gl.createProgram(); [[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]].forEach(q=>{ const s=gl.createShader(q[0]); gl.shaderSource(s,q[1]); gl.compileShader(s); if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)&&!gl.isContextLost()) throw new Error('shader '+gl.getShaderInfoLog(s)); gl.attachShader(p,s); }); gl.linkProgram(p); if(!gl.getProgramParameter(p,gl.LINK_STATUS)&&!gl.isContextLost()) throw new Error("link "+gl.getProgramInfoLog(p));
      const U={}, A={}; for(let i=0;i<gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i++){ const n=gl.getActiveUniform(p,i).name.replace('[0]',''); U[n]=gl.getUniformLocation(p,n); } for(let i=0;i<gl.getProgramParameter(p,gl.ACTIVE_ATTRIBUTES);i++){ const n=gl.getActiveAttrib(p,i).name; A[n]=gl.getAttribLocation(p,n); } return {p,U,A}; };
    const pG=prog(VS_GROUND,FS_GROUND), pS=prog(VS_SKY,FS_SKY), pK=prog(VS_KIT,FS_KIT), pP=prog(VS_PT,FS_PT), pN=prog(VS_SNOW,FS_SNOW), pR=prog(VS_RAW,FS_RAW), pF=prog(VS_FIG,FS_FIG), pB=prog(VS_BALL,FS_BALL);
    const buf=(d,t)=>{ const b=gl.createBuffer(); gl.bindBuffer(t||gl.ARRAY_BUFFER,b); gl.bufferData(t||gl.ARRAY_BUFFER,d,gl.STATIC_DRAW); return b; };
    const tex=(near)=>{ const t=gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D,t); for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,near?gl.NEAREST:gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,near?gl.NEAREST:gl.LINEAR); return t; };
    const quad=buf(new Float32Array([-1,-1,1,-1,-1,1,1,1])), dyn=gl.createBuffer(), dynF=gl.createBuffer();
    const bind=(b,A,L,stride)=>{ gl.bindBuffer(gl.ARRAY_BUFFER,b); for(const [n,size,off] of L){ const l=A[n]; if(l==null||l<0) continue; gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l,size,gl.FLOAT,false,stride*4,off*4); } };
    const unbind=A=>{ for(const n in A) gl.disableVertexAttribArray(A[n]); };
    const skyT=(()=>{ const q=skyPic(), t=tex(); gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,q.W,q.H,0,gl.RGBA,gl.UNSIGNED_BYTE,q.D); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT); return t; })();
    let H=null, W=2, Hh=2, scale=1; const clampv=(v,a,b)=>v<a?a:v>b?b:v;

    /* THE MODELS. Asked for by name, built a little at a time (work()), kept for the whole round, sent to the card when first drawn. */
    const MODELS=new Map(), QUEUE=[], qi=(()=>{ const n=20000, I=new Uint32Array(n*6); for(let i=0;i<n;i++) I.set([i*4,i*4+1,i*4+2,i*4,i*4+2,i*4+3],i*6); return buf(I,gl.ELEMENT_ARRAY_BUFFER); })(), inst=gl.createBuffer(), DW=20000;
    const snowy=(f,from)=>()=>K.snow?KIT.snowed(f(),from):f(), X0={W:20,D:12,i:0};
    const BUILD={ club:snowy(()=>KIT.M.cluClub({},X0).make(),6), stand:snowy(()=>KIT.M.cluStand({},{W:17,D:8,i:0}).make(),30), hut:snowy(()=>KIT.M.cluHut({},{W:9,D:8,i:0}).make(),20), flags:()=>KIT.M.cluFlags({},{}).make(), mill:snowy(()=>KIT.M.cluWindmill({},{}).make(),40), cart:snowy(()=>({grid:KIT.M.cluCart({},{}).make(),need:2}),18), snowman:()=>KIT.OWN.snowman(), lamp:snowy(()=>KIT.lamp(4.4,'#2a3a34','#ffe08a'),12), bench:snowy(()=>KIT.bench('#a8743f','#3a4048'),5), washer:()=>KIT.OWN.washer(), barrel:snowy(()=>KIT.barrel(1.5,.75,'#8a5c34','#3a4048','#2a2018'),6), red:()=>KIT.OWN.peg('#e0372f') };
    for(let i=0;i<4;i++){ BUILD['pine'+i]=()=>KIT.pine(3+i*4,[12.4,9.4,14.6,11][i],[2.9,2.4,3.3,2.7][i],K.leaves,!!K.snow); BUILD['broad'+i]=()=>KIT.broad(3+i*5,[9.5,8.2,11,9][i],[3.5,3.0,3.9,3.3][i],K.leaves); BUILD['rock'+i]=()=>KIT.rock(1+i*3,[1.1,.75,.5,.9][i],K.rock); BUILD['tuft'+i]=()=>KIT.OWN.tuft(i,K.snow); BUILD['sod'+i]=()=>KIT.OWN.sod(i,K.snow); } for(let i=0;i<3;i++){ BUILD['lit'+i]=()=>KIT.lit(2+i*5,[8.6,9.8,11][i],[2.3,2.6,2.8][i],K.leaves,!!K.snow); BUILD['drift'+i]=()=>KIT.OWN.drift(i); BUILD['flower'+i]=()=>KIT.OWN.flower(i); BUILD['bush'+i]=snowy(()=>KIT.bush(2+i*4,[1.1,.8,1.4][i],K.leaves,K.snow?null:['#f08ab8','#ffffff']),2); BUILD['sign'+i]=snowy(()=>KIT.OWN.sign(i+1),20); } for(let i=0;i<6;i++) BUILD['flag'+i]=()=>KIT.OWN.flag(i,'#e0372f');
    const want=n=>{ if(!MODELS.has(n)){ MODELS.set(n,null); QUEUE.push([n,KIT.making('tour|'+(K.snow?'w':'s')+n,BUILD[n])]); } return n; };
    // builds what is asked for, up to ms of it. True once there is nothing left.
    function work(ms){ const t0=performance.now(); while(QUEUE.length){ const m=QUEUE[0][1](); if(m){ MODELS.set(QUEUE[0][0],m); QUEUE.shift(); } if(performance.now()-t0>ms) break; } return !QUEUE.length; }
    /* how much is left to build, 0 to 1, and everything built sent to the card. After both, drawing makes nothing new. */
    const left=()=>{ let n=0; MODELS.forEach(m=>{ if(m) n++; }); return MODELS.size?n/MODELS.size:1; }, send=()=>MODELS.forEach(m=>{ if(m) m.lod.forEach(l=>{ if(l.sol.n) sent(l); }); });
    const sent=l=>{ if(!l.gl||l.gl.g!==gl) stat.sent++,l.gl={g:gl,b:buf(l.sol.buf)}; return l.gl.b; };
    /* put down a list of [x, y, z, scale, cos, sin, tall, width, melt] by model and detail */
    function put(groups,s){ const {p,U,A}=pK; let n=0; groups.forEach(g=>n+=g.length); if(!n) return; const D=new Float32Array(n); let o=0; const at=[]; groups.forEach((g,l)=>{ at.push([l,o,g.length/9]); D.set(g,o); o+=g.length; });
      gl.useProgram(p); fogOn(U,s); gl.uniformMatrix4fv(U.M,false,cam.M); gl.uniform3fv(U.SU,SUN); gl.uniform3fv(U.E,cam.e); gl.uniform3fv(U.Z,cam.z); gl.uniform1f(U.NR,s.near==null?12:s.near); gl.uniform1f(U.TOP,s.top||0); gl.bindBuffer(gl.ARRAY_BUFFER,inst); gl.bufferData(gl.ARRAY_BUFFER,D,gl.DYNAMIC_DRAW); gl.enable(gl.CULL_FACE); gl.cullFace(CULL); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,qi); gl.enableVertexAttribArray(A.p); gl.enableVertexAttribArray(A.c); if(IX){ gl.enableVertexAttribArray(A.iA); gl.enableVertexAttribArray(A.iB); gl.enableVertexAttribArray(A.iC); IX.vertexAttribDivisorANGLE(A.iC,1); IX.vertexAttribDivisorANGLE(A.iA,1); IX.vertexAttribDivisorANGLE(A.iB,1); }
      for(const [l,off,cnt] of at){ if(!l.sol.n) continue; gl.bindBuffer(gl.ARRAY_BUFFER,sent(l)); gl.vertexAttribPointer(A.p,3,gl.FLOAT,false,16,0); gl.vertexAttribPointer(A.c,4,gl.UNSIGNED_BYTE,true,16,12); gl.uniform1f(U.UU,l.u); gl.uniform1f(U.SC,l.sc||1); stat.quads+=l.sol.n*cnt; const N=Math.min(l.sol.n,DW)*6;
        if(IX){ gl.bindBuffer(gl.ARRAY_BUFFER,inst); gl.vertexAttribPointer(A.iA,4,gl.FLOAT,false,36,off*4); gl.vertexAttribPointer(A.iB,4,gl.FLOAT,false,36,off*4+16); gl.vertexAttribPointer(A.iC,1,gl.FLOAT,false,36,off*4+32); IX.drawElementsInstancedANGLE(gl.TRIANGLES,N,gl.UNSIGNED_INT,0,cnt); } else for(let i=0;i<cnt;i++){ const k=off+i*9; gl.vertexAttrib1f(A.iC,D[k+8]); gl.vertexAttrib4f(A.iA,D[k],D[k+1],D[k+2],D[k+3]); gl.vertexAttrib4f(A.iB,D[k+4],D[k+5],D[k+6],D[k+7]); gl.drawElements(gl.TRIANGLES,N,gl.UNSIGNED_INT,0); } }
      if(IX){ IX.vertexAttribDivisorANGLE(A.iA,0); IX.vertexAttribDivisorANGLE(A.iB,0); IX.vertexAttribDivisorANGLE(A.iC,0); } unbind(A); gl.disable(gl.CULL_FACE); }
    const CULL=gl.BACK, stat={quads:0,sent:0,log:null}; let fineness=1;   // under 1 a slow machine sees the simpler models sooner. Set behind the loading card, and never while he plays
    /* WHICH DETAIL, by how far a thing stands from the ball (yards at full size): whole to the first, half to the next, and so on. BAND is
       how much of that distance the melt takes. Nothing here may read the camera: that is what made the woods change as it turned. */
    const FAR={tree:[50,130,300],big:[95,210,420],thing:[34,80,170]}, BAND=.16;
    // kind: a row of FAR. small: grass and the like, which grows in from nothing at the edge of SEEN and is kept off the ball and the lens
    const SEEN=46; let melting=0;
    function sort(list,groups,kind,ref,small,keep){ const e=cam.e, z=cam.z, x=cam.x, y=cam.y, t=cam.t, as=cam.w/cam.h, sx=Math.abs(cam.sx||0)+1, sy=Math.abs(cam.sy||0)+1, lx=Math.sqrt(1+t*t*as*as), ly=Math.sqrt(1+t*t), big=(innerWidth>=900?1.25:1)*fineness;
      for(const a of list){ const m=MODELS.get(a[0]); if(!m) continue; let S=a[4]; const rd=Math.hypot(a[1]-ref[0],a[2]-ref[1]);
        if(keep&&a[9]&&(a[1]-keep[0])**2+(a[2]-keep[1])**2<(a[9]>1?5:9)) continue;
        if(small){ if(rd>SEEN) continue; const ex=a[1]-e[0], ey=a[2]-e[1], ez=a[3]-e[2], ed=Math.sqrt(ex*ex+ey*ey+ez*ez), g=Math.min(1,(SEEN-rd)/9)*Math.max(0,Math.min(1,(ed-1.8)/1.6)); if(g<.06) continue; S*=g; }
        const r=Math.hypot(m.r,m.h*.5)*S, dx=a[1]-e[0], dy=a[2]-e[1], dz=a[3]+m.h*S*.5-e[2], cz=dx*z[0]+dy*z[1]+dz*z[2]; if(cz<-r) continue; const cx=dx*x[0]+dy*x[1], cy=dx*y[0]+dy*y[1]+dz*y[2]; if(Math.abs(cx)-cz*t*as*sx>r*lx*sx||Math.abs(cy)-cz*t*sy>r*ly*sy) continue;
        const F=FAR[kind||(m.lod[0].sol.n>5000?'big':'thing')], k=big*(kind==='tree'?1:a[4]/FOOT); let l=0; while(l<3&&rd>=F[l]*k*(1+BAND)) l++; let u=1; if(l<3&&rd>F[l]*k*(1-BAND)) { u=1-(rd-F[l]*k*(1-BAND))/(F[l]*k*2*BAND); u=u+((u>=.5?1:0)-u)*(1-melting); } if(u<.005&&l<3&&m.lod[l+1].sol.n){ l++; u=1; } while(l>0&&!m.lod[l].sol.n) l--;
        const go=(lv,mel)=>{ const L=m.lod[lv]; if(!L.sol.n) return; if(!L.u) L.u=KIT.U*(1<<lv); L.sc=S/FOOT; let g=groups.get(L); if(!g) groups.set(L,g=[]); g.push(a[1],a[2],a[3],S,a[5],a[6],a[8]||1,a[7]||0,mel); };
        const melt=u<.995&&l<3&&m.lod[l+1].sol.n; if(!melt) go(l,1); else { go(l,Math.max(.01,u)); go(l+1,2+Math.max(.01,u)); } if(stat.log) stat.log[a[1].toFixed(2)+','+a[2].toFixed(2)]=l+(melt?'m'+u.toFixed(3):'')+(small?'s'+S.toFixed(3):''); } return groups; }
    function fogOn(U,s){ const hi=s.steep||0; gl.uniform3fv(U.HZ,hx(K.haze)); gl.uniform2f(U.FD,150+hi*4000,430+hi*9000); gl.uniform2f(U.RS,W,Hh); }
    // a thing put down: [model, x, y, z, scale, cos, sin, half width (0: never seen through), stretch]
    const thing=(n,x,y,z,s,yaw,w,t)=>[want(n),x,y,z,s,Math.cos(yaw||0),Math.sin(yaw||0),w||0,t||1];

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
      const LS=2, lc=document.createElement('canvas'); lc.width=bw*LS; lc.height=bh*LS; const g=lc.getContext('2d'); g.fillStyle='#fff'; g.fillRect(0,0,lc.width,lc.height); const lx=-SUN[0]/SUN[2], ly=-SUN[1]/SUN[2], ll=Math.hypot(lx,ly), an=Math.atan2(ly,lx);
      const sh=document.createElement('canvas'); sh.width=64; sh.height=32; { const s=sh.getContext('2d'); for(let i=0;i<7;i++){ const r=s.createRadialGradient(6+i*8,16,0,6+i*8,16,15-i*1.75); r.addColorStop(0,'rgba(0,255,255,.42)'); r.addColorStop(.6,'rgba(0,255,255,.26)'); r.addColorStop(1,'rgba(0,255,255,0)'); s.fillStyle=r; s.fillRect(0,0,64,32); } }
      const foot=document.createElement('canvas'); foot.width=foot.height=32; { const s=foot.getContext('2d'), r=s.createRadialGradient(16,16,0,16,16,16); r.addColorStop(0,'rgba(255,0,255,.62)'); r.addColorStop(1,'rgba(255,0,255,0)'); s.fillStyle=r; s.fillRect(0,0,32,32); }
      const shade=(x,y,h,w)=>{ const X2=(x-C.X0)*LS, Y2=(y-C.Y0)*LS; if(X2<-80||X2>lc.width+80) return; g.save(); g.globalCompositeOperation='multiply'; g.translate(X2,Y2); g.drawImage(foot,-w*LS*.75,-w*LS*.75,w*LS*1.5,w*LS*1.5); g.rotate(an); g.drawImage(sh,-w*LS*.18,-w*LS*.5,h*ll*.62*LS,w*LS); g.restore(); };
      for(const t of C.trees) shade(t.x,t.y,t.h*(t.k===3?.6:1),t.r*(t.k===3?3:2.3)); for(const p of C.props) shade(p.x,p.y,p.h*(p.id==='club'?.8:1),p.h*(p.id==='club'?1.4:p.id==='stand'?1.7:p.id==='lamp'?.25:1));
      const tA=tex(); gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,lc);
      /* what stands on it. Trees in the kit's own kinds at twice its grain; rocks where the water meets the bank; a lip of sods round the
         sand; the tee's furniture; the buildings, turned so the sun they were lit by is the sun out here. */
      const TREES=[], THINGS=[], h1=C.h1, two=FOOT*2; C.trees.forEach((t,i)=>{ const r=h1(i*3+1,t.k+5), kind=t.k===4?'lit'+(i%3):t.k===3&&!K.snow?'broad'+(i%4):K.trees[t.k&3]+Math.floor(r*4), hh=t.k===4?[8.8,10,11.3][i%3]:kind[0]==='p'?[12.7,9.7,14.9,11.3][+kind.slice(4)]:[9.8,8.5,11.3,9.3][+kind.slice(5)], s=clampv(t.h/hh,two*.72,two*1.30); TREES.push(thing(kind,t.x,t.y,t.z-.1,s,Math.floor(r*24)*.2618,t.r*.55,t.h/hh/s)); });
      const pz=(x,y)=>C.h(x,y), P1=(n,x,y,s,yaw,w)=>THINGS.push(thing(n,x,y,pz(x,y)-.02,s,yaw,w)); for(const p of C.props){ const back=Math.PI+(p.x>C.gc[0]?-.12:.12); if(p.id==='club'){ P1('club',p.x,p.y+4,two,back,0); P1('flags',p.x+(p.x<C.gc[0]?26:-26),p.y-8,two*.8,Math.PI,0); P1('bench',p.x-11,p.y-14,FOOT,Math.PI,0); P1('bush0',p.x-15,p.y-11,two*.8,0,0); P1('bush2',p.x+15,p.y-11,two*.8,1,0); } else if(p.id==='stand'){ P1('stand',p.x,p.y,two*.86,Math.PI+Math.atan2(C.gc[0]-p.x,-(C.gc[1]-p.y))*-1*.6,0); P1('hut',p.x+17,p.y+14,two*.9,Math.PI,0); } else if(p.id==='cart') P1('cart',p.x,p.y,FOOT*1.15,p.x<0?.5:2.7,0); else if(p.id==='snowman'){ if(K.snow) P1('snowman',p.x,p.y,FOOT*1.1,p.x<0?Math.PI+.5:Math.PI-.5,0); else P1('bush1',p.x,p.y,two*.7,0,0); } else if(p.id==='lamp') P1('lamp',p.x,p.y,FOOT*1.35,0,0); }
      { const tx=C.tee[0]+1.6; P1('sign'+(C.idx||0),-tx-1.1,4.2,FOOT,Math.PI-.35,0); P1('washer',tx,-1.2,FOOT,Math.PI,0); P1('bench',tx+2.2,-2.2,FOOT,Math.PI/2+.4,0); P1('barrel',tx+1.6,1.4,FOOT*.9,0,0); for(const sd of [-1,1]) P1('red',sd*3.3,1.1,FOOT*.72,0,0); }
      if(C.wbox){ const b=C.wbox; for(let x=b[0]-3;x<b[2]+3;x+=1.35) for(let y=b[1]-3;y<b[3]+3;y+=1.35){ const r=h1(x*3.1,y*1.7), X=x+(r-.5)*1.2, Y=y+(h1(y,x)-.5)*1.2, v=C.sW(X,Y); if(v<-1.5||v>.9||r<.46) continue; P1('rock'+Math.floor(r*40%4),X,Y,FOOT*(.75+h1(x,y+4)*.9),r*40,0); } }
      for(const o of C.N.sand){ const b=[1e9,1e9,-1e9,-1e9]; o.forEach(q=>{ const r=Math.max(q[2],q[3])+2; b[0]=Math.min(b[0],q[0]-r); b[1]=Math.min(b[1],q[1]-r); b[2]=Math.max(b[2],q[0]+r); b[3]=Math.max(b[3],q[1]+r); }); const got=new Set(); for(let x=b[0];x<b[2];x+=.3) for(let y=b[1];y<b[3];y+=.3){ const v=C.sB(x,y); if(v>-.10||v<-.42) continue; const k=Math.floor(x/.76)+'|'+Math.floor(y/.76); if(got.has(k)) continue; got.add(k); const gx=C.sB(x+.3,y)-C.sB(x-.3,y), gy=C.sB(x,y+.3)-C.sB(x,y-.3); P1('sod'+Math.floor(h1(x,y)*4),x,y,FOOT*(.66+h1(y,x)*.2),Math.atan2(-gx,gy),0); THINGS[THINGS.length-1][9]=2; } }
      for(let i=0;i<6;i++) want('flag'+i); for(let i=0;i<4;i++) want('tuft'+i); for(let i=0;i<3;i++) want(K.snow?'drift'+i:'flower'+i);
      H={C,vb:buf(V),ib:buf(I,gl.ELEMENT_ARRAY_BUFFER),n:I.length,tS,tA,TREES,THINGS,B:[C.X0,C.Y0,bw,bh],small:scatter(C),ms:performance.now()-t0}; return H.ms; }
    function free(){ if(!H) return; gl.deleteBuffer(H.vb); gl.deleteBuffer(H.ib); [H.tS,H.tA].forEach(t=>gl.deleteTexture(t)); H=null; }
    /* what grows on the rough: tufts, drifts and flowers, all put down once for the hole and kept in squares, so only the near ones are
       gone through. The same ones, in the same places, whichever way he looks. */
    const SQ=16; function scatter(C){ const M=new Map(), st=1.5; for(let i=Math.floor(-96/st);i*st<96;i++) for(let j=Math.floor(-44/st);j*st<C.L+92;j++){ const r=C.h1(i*1.7+3,j*2.3); if(r>.52) continue; const x=(i+C.h1(i,j*3+1))*st, y=(j+C.h1(i*5+2,j))*st, a=C.sF(x,y); if(a>-4.4||C.side(x,y)>46) continue; const g=C.sG(x,y); if(g>-7||C.sB(x,y)>-.8||C.sW(x,y)>-1.4||C.sT(x,y)>-1.2) continue;
        const q=C.h1(i+9,j+4), k=K.snow?(q<.30?'drift'+(q*30|0)%3:'tuft'+(q*40|0)%4):(q>.88?'flower'+(q*70|0)%3:'tuft'+(q*40|0)%4), T=thing(k,x,y,C.h(x,y)-.02,FOOT*(k[0]==='d'?.6+r*.7:.62+r*.8),r*20,0); T[9]=1; const o=Math.floor(x/SQ)+'|'+Math.floor(y/SQ); (M.get(o)||M.set(o,[]).get(o)).push(T); } return M; }
    const grass=ref=>{ const o=[], n=Math.ceil(SEEN/SQ), a=Math.floor(ref[0]/SQ), b=Math.floor(ref[1]/SQ); for(let i=-n;i<=n;i++) for(let j=-n;j<=n;j++){ const q=H.small.get((a+i)+'|'+(b+j)); if(q) for(const t of q) o.push(t); } return o; };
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

    /* one frame. s: {t, top, zone, grid, ball, rip, flag, tracer, pts, cells, scars, fig} */
    function draw(s){ if(!H||gl.isContextLost()) return false; const C=H.C, m=cam.M, top=s.top||0; stat.quads=0; gl.viewport(0,0,W,Hh); gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.depthFunc(gl.LEQUAL); { const r=hx(K.haze); gl.clearColor(r[0],r[1],r[2],1); } gl.clear(gl.DEPTH_BUFFER_BIT|gl.COLOR_BUFFER_BIT);
      // what stands, nearest detail first
      { melting=s.melt||0; const G=new Map(), ref=s.ref||[cam.e[0],cam.e[1]]; sort(H.TREES,G,'tree',ref); sort(H.THINGS,G,'',ref,0,s.keep); if(top<.5){ sort(grass(ref),G,'thing',ref,1,s.keep);
          // the flag moves in the wind. Far off it grows, so there is always something to aim at.
          const a=s.flag==null?1:s.flag; if(a>.04){ const x=C.pin[0], y=C.pin[1], z=C.h(x,y), d=Math.hypot(cam.e[0]-x,cam.e[1]-y,cam.e[2]-z), g=Math.max(1,d/62)*(s.flagS||1), sg=C.wind&&C.wind.cross<0?-1:1, X=cam.x, S=FOOT*g; sort([['flag'+Math.floor(s.t*7)%6,x,y,z-.05+(1-a)*2.2,S,X[0]*sg,X[1]*sg,0,1]],G,'big',[x,y]); } }
        put(G,s); }
      // ground
      { const {p,U,A}=pG; gl.useProgram(p); bind(H.vb,A,[['p',3,0],['n',3,3]],6); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,H.ib); gl.uniformMatrix4fv(U.M,false,m); gl.uniform3fv(U.E,cam.e); [['S',H.tS],['A',H.tA]].forEach(([n,t],i)=>{ gl.activeTexture(gl.TEXTURE0+i); gl.bindTexture(gl.TEXTURE_2D,t); gl.uniform1i(U[n],i); }); gl.activeTexture(gl.TEXTURE0);
        fogOn(U,s); gl.uniform4fv(U.B,H.B); vec(U.L,norm(SUN)); vec(U.SKY,K.sky); gl.uniform1f(U.T,s.t%1000); gl.uniform1f(U.SNOW,K.snow); gl.uniform1f(U.TOP,top);
        vec(U.R0,K.rough[0]); vec(U.R1,K.rough[1]); vec(U.R2,K.rough[2]); vec(U.TU,K.tuft); vec(U.F0,K.fw[0]); vec(U.F1,K.fw[1]); vec(U.CU,K.cut); vec(U.G0,K.green[0]); vec(U.G1,K.green[1]); vec(U.FRC,K.fringe); vec(U.T0,K.tee[0]); vec(U.T1,K.tee[1]); vec(U.S0,K.sand[0]); vec(U.S1,K.sand[1]); vec(U.LIP,K.lip); vec(U.BK,K.bank); vec(U.W0,K.deep); vec(U.W1,K.shallow); vec(U.ICE,K.ice);
        gl.uniform2fv(U.PIN,C.pin); gl.uniform4f(U.TEE,0,.6,C.tee[0],C.tee[1]); const b=s.ball; gl.uniform3f(U.BALL,b?b.x:0,b?b.y:0,b?Math.max(0,b.z-C.h(b.x,b.y)):0); gl.uniform1f(U.BR,b&&!b.hide?Math.max(.05,b.r||.05):0);
        const z=s.zone; gl.uniform1f(U.ZON,z?z.a:0); if(z){ gl.uniform4f(U.ZC,z.x,z.y,z.dir,z.rag||0); gl.uniform4f(U.ZA,z.aL,z.aR,z.bS,z.bL); vec(U.ZCOL,z.col); }
        { const A6=new Float32Array(24), B6=new Float32Array(24); (s.scars||[]).slice(-6).forEach((q,i)=>{ A6.set([q.x,q.y,q.wide,q.len],i*4); B6.set([Math.sin(q.dir),Math.cos(q.dir),q.sand||0,0],i*4); }); gl.uniform4fv(U.SCA,A6); gl.uniform4fv(U.SCB,B6); vec(U.SO0,K.soil[0]); vec(U.SO1,K.soil[1]); }
        const r=s.rip; gl.uniform4f(U.RIP,r?r.x:0,r?r.y:0,r?r.t:0,r?r.a:0); const g=s.grid; gl.uniform4f(U.GRID,g?g.x:0,g?g.y:0,g?g.r:1,g?g.a:0); gl.uniform1f(U.GA,g?g.dir:0); gl.uniform2f(U.GO,g?g.ox:0,g?g.oy:0); gl.drawElements(gl.TRIANGLES,H.n,gl.UNSIGNED_INT,0); unbind(A); }
      // sky, behind it all
      if(top<.5){ const {p,U,A}=pS; gl.useProgram(p); bind(quad,A,[['c',2,0]],2); fogOn(U,s); gl.uniform3fv(U.X,cam.x); gl.uniform3fv(U.Y,cam.y); gl.uniform3fv(U.Z,cam.z); gl.uniform2f(U.F,cam.t*cam.w/cam.h,cam.t); gl.bindTexture(gl.TEXTURE_2D,skyT); gl.uniform1i(U.I,0); vec(U.SKY,K.sky); vec(U.HL,K.hill); gl.uniform1f(U.T,s.t%5000); gl.uniform2f(U.SH,cam.sx||0,cam.sy||0); gl.drawArrays(gl.TRIANGLE_STRIP,0,4); unbind(A); }
      gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
      const raw=[], tri=(q,c)=>raw.push(q[0],q[1],q[2],q[3],c[0],c[1],c[2],c[3]), four=(a,b,c,d,col)=>{ tri(a,col); tri(b,col); tri(c,col); tri(b,col); tri(d,col); tri(c,col); };
      const flushRaw=()=>{ if(!raw.length) return; const {p,A}=pR; gl.useProgram(p); gl.bindBuffer(gl.ARRAY_BUFFER,dyn); gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(raw),gl.DYNAMIC_DRAW); bind(dyn,A,[['p',4,0],['c',4,4]],8); gl.drawArrays(gl.TRIANGLES,0,raw.length/8); unbind(A); raw.length=0; };
      if(s.arc&&s.arc.pts.length>1){ const q=s.arc.pts, n=q.length; for(let i=1;i<n;i++){ const a0=q[i-1], b0=q[i], ua=(i-1)/(n-1), ub=i/(n-1), c=s.arc.col, w0=.02+.13*ua, w1=.02+.13*ub, P=(p,w)=>clip(p[0]+(p[0]-s.arc.c[0])*w,p[1]+(p[1]-s.arc.c[1])*w,p[2]+(p[2]-s.arc.c[2])*w); four(P(a0,-w0),P(a0,w0*.2),P(b0,-w1),P(b0,w1*.2),[c[0],c[1],c[2],s.arc.a*ub*ub*.8]); } }
      // turf in the air and lying about: flat cells, lit already
      if(s.cells&&top<.5) for(const q of s.cells){ const c=q[4], l=[1.04,1.0,.93], A=clip(...q[0]), B=clip(...q[1]), D2=clip(...q[2]), E2=clip(...q[3]); if(A[3]<.3||B[3]<.3||D2[3]<.3||E2[3]<.3) continue; for(const v of [A,B,D2,E2]) v[2]-=.0016*v[3]; four(A,B,D2,E2,[c[0]*l[0],c[1]*l[1],c[2]*l[2],q[5]||1]); }
      flushRaw();
      // the golfer
      const fg=s.fig; if(fg&&fg.f&&fg.f.img){ const f=fg.f; if(figImg!==f.img){ gl.bindTexture(gl.TEXTURE_2D,figT); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true); gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,f.img); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false); figImg=f.img; }
        const k=fg.h/(fg.size||f.fig), of=fg.off||[0,0], a=[f.foot[0]+of[0],f.foot[1]+of[1]], r=norm([cam.x[0],cam.x[1],0]), z0=fg.z, P2=(u,v)=>{ const ox=(u*f.W-a[0])*k, oz=(a[1]-v*f.H)*k; const q=clip(fg.x+r[0]*ox,fg.y+r[1]*ox,z0+oz*1.02); return q; };
        const v=[]; [[0,1],[1,1],[0,0],[1,0]].forEach(c=>{ const q=P2(c[0],c[1]); v.push(q[0],q[1],q[2]-.002*q[3],q[3],c[0],c[1]); }); const {p,U,A}=pF; gl.useProgram(p); gl.bindBuffer(gl.ARRAY_BUFFER,dynF); gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(v),gl.DYNAMIC_DRAW); bind(dynF,A,[['p',4,0],['t',2,4]],6); gl.bindTexture(gl.TEXTURE_2D,figT); gl.uniform1i(U.I,0); vec(U.LT,[1,1,1]); gl.uniform1f(U.A,fg.a==null?1:fg.a); gl.depthMask(false);
        // the aura he wears: his own shape in its colour, a little bigger, breathing (hvsw-glow on the other screens)
        if(fg.glow){ const c=hx(fg.glow), al=.16+.10*Math.sin(s.t*2.6); for(let i=0;i<8;i++){ const an=i*.785, o=i%2?3.4:2.2, w=v.slice(); for(let j=0;j<4;j++){ w[j*6]+=Math.cos(an)*o*2/cam.w*w[j*6+3]; w[j*6+1]+=Math.sin(an)*o*2/cam.h*w[j*6+3]; w[j*6+2]+=.004*w[j*6+3]; } gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(w),gl.DYNAMIC_DRAW); gl.uniform4f(U.GLW,c[0],c[1],c[2],al); gl.drawArrays(gl.TRIANGLE_STRIP,0,4); } gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(v),gl.DYNAMIC_DRAW); }
        gl.uniform4f(U.GLW,0,0,0,0); gl.drawArrays(gl.TRIANGLE_STRIP,0,4); gl.depthMask(true); unbind(A); }
      // the tracer: a ribbon a set number of points wide, with a glow under it
      const T=s.tracer; if(T&&T.pts.length>1){ const q=T.pts.map(p=>clip(p[0],p[1],p[2])), n=q.length, L=[[7,T.glow,.16],[3.8,T.glow,.34],[2.2,T.col,1],[1,[1,1,1],.95]]; gl.depthMask(false);
        for(const [w,c,al] of L){ let pa=null, pb=null; for(let i=0;i<n;i++){ const a=q[i]; if(a[3]<.4){ pa=null; continue; } const b=q[Math.min(n-1,i+1)], b0=q[Math.max(0,i-1)]; if(b[3]<.4||b0[3]<.4){ pa=null; continue; } let dx=(b[0]/b[3]-b0[0]/b0[3])*cam.w, dy=(b[1]/b[3]-b0[1]/b0[3])*cam.h; const l=Math.hypot(dx,dy)||1; dx/=l; dy/=l; const u=i/(n-1), ww=w*(.55+.45*u), ox=-dy*ww/cam.w*a[3], oy=dx*ww/cam.h*a[3], A=[a[0]+ox,a[1]+oy,a[2]-.001*a[3],a[3]], B=[a[0]-ox,a[1]-oy,a[2]-.001*a[3],a[3]], fa=al*T.a*Math.min(1,.10+u*1.5); if(pa) four(pb,B,pa,A,[c[0],c[1],c[2],fa]); pa=A; pb=B; } }
        flushRaw(); gl.depthMask(true); }
      // the ball
      const b=s.ball; if(b&&!b.hide){ const q=clip(b.x,b.y,b.z), ppy=cam.h/(2*cam.t*q[3]); if(q[3]>.3){ const r=Math.max(b.min||2.1,b.r*ppy), {p,U,A}=pB; gl.useProgram(p); bind(quad,A,[['c',2,0]],2); gl.uniform4f(U.p,q[0],q[1],q[2],q[3]); gl.uniform1f(U.s,r); gl.uniform2f(U.r,2/cam.w*(b.sq?b.sq[0]:1),2/cam.h*(b.sq?b.sq[1]:1)); vec(U.C,b.col||[1,1,1]); gl.uniform1f(U.SP,b.spin||0); gl.drawArrays(gl.TRIANGLE_STRIP,0,4); unbind(A); } }
      const HP=Hh/(2*cam.t)*2;
      for(const [L,sf] of [[s.pts||[],0]]) if(L.length){ const {p,U,A}=pP; gl.useProgram(p); gl.bindBuffer(gl.ARRAY_BUFFER,dyn); gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(L),gl.DYNAMIC_DRAW); bind(dyn,A,[['p',4,0],['c',4,4]],8); gl.uniformMatrix4fv(U.M,false,m); gl.uniform1f(U.H,HP*.5); gl.uniform1f(U.SOFT,sf); gl.drawArrays(gl.POINTS,0,L.length/8); unbind(A); }
      if(top<.5&&s.snow!==0){ const {p,U,A}=pN; gl.useProgram(p); bind(flakes.b,A,[['s',4,0]],4); gl.uniformMatrix4fv(U.M,false,m); gl.uniform3fv(U.E,cam.e); gl.uniform3fv(U.Z,cam.z); gl.uniform1f(U.T,s.t%1000); gl.uniform1f(U.H,HP); gl.uniform2f(U.WD,C.wind?C.wind.cross*C.wind.mph*.12:0,C.wind?-C.wind.head*C.wind.mph*.12:0); vec(U.C,K.flake); gl.depthMask(false); gl.drawArrays(gl.POINTS,0,Math.round(flakes.n*(s.snow==null?1:s.snow))); gl.depthMask(true); unbind(A); }
      gl.disable(gl.BLEND); return true; }
    function dispose(){ free(); const e=gl.getExtension('WEBGL_lose_context'); if(e) e.loseContext(); }
    return { load, draw, size, aim, at, under, cam, dispose, K, work, left, send, stat, finish:()=>gl.finish(), detail:v=>{ fineness=v; }, ready:()=>!QUEUE.length, lost:()=>gl.isContextLost(), px:()=>[W,Hh], hole:()=>H&&H.C };
  }
  window.RTT_PLAY_VIEW={ make, LOOK, FOOT };
})();
