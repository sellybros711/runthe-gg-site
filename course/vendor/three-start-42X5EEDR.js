/* three.js 0.180.0, cut to what Run The Course uses (course/build/three.mjs). Copyright 2010-2025 Three.js Authors, MIT (LICENSE.txt) */
import{$ as _a,$a as _i,$c as Jf,A as $r,Aa as Tn,Ac as mt,B as Qr,Ba as Yt,Bc as Wf,C as jr,Ca as tr,Cb as Sa,Cc as rt,D as eo,Da as nr,Db as Ea,Dc as oo,E as ia,Ea as ir,Eb as Ma,Ec as fr,F as ra,Fa as rr,Fb as Zt,G as oa,Ga as ht,Gb as io,Gc as ao,H as aa,Ha as qt,Hb as Jt,Hc as Xf,I as sa,Ia as Kt,Ib as or,Ic as wn,J as ca,Ja as oi,Jb as Xe,Jc as Yf,K as Zn,Ka as An,Kb as Ta,L as Jn,La as ai,Lb as Aa,M as $n,Ma as Rn,Mb as Ra,Mc as so,N as Sn,Na as Cn,Nb as ar,Nc as St,O as Qn,Oa as bn,Ob as Ca,Oc as qf,P as jn,Pa as yn,Pb as ba,Pc as Bi,Q as ei,Qa as Pn,Qb as ya,Qc as Et,R as ti,Ra as Ln,Rb as Pa,Rc as ur,S as la,Sa as si,Sb as Bf,Sc as Ha,T as fa,Ta as ci,Tb as Gf,Tc as bt,U as ua,Ua as li,Ub as ro,V as wt,Va as fi,Vb as Ni,W as da,Wa as ui,Wb as La,X as pa,Xa as di,Xb as wa,Xc as Kf,Y as ha,Ya as pi,Yb as Ua,Yc as Zf,Z as to,Za as hi,Zb as Fi,Zc as Va,_ as ma,_a as mi,_c as za,a as Of,aa as ga,ab as gi,ac as Hf,b as jo,bb as vi,bc as Vf,bd as $f,c as Hr,cb as xi,cc as K,cd as gt,d as ea,da as Bt,db as Si,dc as Nt,e as Zi,ea as Vt,eb as Ei,ec as sr,f as Vr,fa as ni,fb as Mi,fc as en,g as Ot,ga as ii,gb as Ti,gc as Da,h as kt,ha as jt,hb as Ai,hc as Be,i as st,ia as no,ib as Ri,ic as $t,j as At,ja as cn,jb as Ci,jc as Ia,k as Lt,ka as va,kb as bi,kc as Na,l as an,la as pt,lb as yi,lc as Fa,m as Ji,ma as xa,mb as Pi,mc as Oi,n as zr,na as ri,nb as Li,nc as Oa,o as $i,oa as Rt,ob as wi,oc as $e,p as kr,pa as Qi,pb as Ui,pc as Ve,q as sn,qa as Wt,qb as Di,qc as cr,r as ta,ra as xt,rb as Ii,rc as zf,s as na,sa as ji,sc as se,t as Wr,ta as er,tc as ln,u as Xr,ua as Xt,uc as Ba,v as Yr,va as En,vc as Ga,w as qr,wa as Ut,wc as we,x as Kr,xa as Ct,xc as kf,y as Zr,ya as Gt,yc as Ye,z as Jr,za as Mn,zc as lr}from"./three-core-MRC3I3BI.js";var co=class extends cr{constructor(e,n){super(e,n),this.isAmbientLight=!0,this.type="AmbientLight"}};var Qt=class t extends Ye{constructor(e=1,n=1,i=1,r=1,o=1,a=1){super(),this.type="BoxGeometry",this.parameters={width:e,height:n,depth:i,widthSegments:r,heightSegments:o,depthSegments:a};let s=this;r=Math.floor(r),o=Math.floor(o),a=Math.floor(a);let d=[],p=[],T=[],v=[],E=0,g=0;A("z","y","x",-1,-1,i,n,e,a,o,0),A("z","y","x",1,-1,i,n,-e,a,o,1),A("x","z","y",1,1,e,i,n,r,a,2),A("x","z","y",1,-1,e,i,-n,r,a,3),A("x","y","z",1,-1,e,n,i,r,o,4),A("x","y","z",-1,-1,e,n,-i,r,o,5),this.setIndex(d),this.setAttribute("position",new we(p,3)),this.setAttribute("normal",new we(T,3)),this.setAttribute("uv",new we(v,2));function A(b,l,c,x,S,_,L,R,D,I,m){let h=_/D,P=L/I,F=_/2,V=L/2,k=R/2,q=D+1,W=I+1,ne=0,H=0,le=new K;for(let de=0;de<W;de++){let Re=de*P-V;for(let Oe=0;Oe<q;Oe++){let Ze=Oe*h-F;le[b]=Ze*x,le[l]=Re*S,le[c]=k,p.push(le.x,le.y,le.z),le[b]=0,le[l]=0,le[c]=R>0?1:-1,T.push(le.x,le.y,le.z),v.push(Oe/D),v.push(1-de/I),ne+=1}}for(let de=0;de<I;de++)for(let Re=0;Re<D;Re++){let Oe=E+Re+q*de,Ze=E+Re+q*(de+1),je=E+(Re+1)+q*(de+1),ke=E+(Re+1)+q*de;d.push(Oe,Ze,ke),d.push(Ze,je,ke),H+=6}s.addGroup(g,H,m),g+=H,E+=ne}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new t(e.width,e.height,e.depth,e.widthSegments,e.heightSegments,e.depthSegments)}};var lo=class extends mt{constructor(e,n,i,r,o,a,s,d,p){super(e,n,i,r,o,a,s,d,p),this.isCanvasTexture=!0,this.needsUpdate=!0}};var fo=class t extends Ye{constructor(e=1,n=1,i=4,r=8,o=1){super(),this.type="CapsuleGeometry",this.parameters={radius:e,height:n,capSegments:i,radialSegments:r,heightSegments:o},n=Math.max(0,n),i=Math.max(1,Math.floor(i)),r=Math.max(3,Math.floor(r)),o=Math.max(1,Math.floor(o));let a=[],s=[],d=[],p=[],T=n/2,v=Math.PI/2*e,E=n,g=2*v+E,A=i*2+o,b=r+1,l=new K,c=new K;for(let x=0;x<=A;x++){let S=0,_=0,L=0,R=0;if(x<=i){let m=x/i,h=m*Math.PI/2;_=-T-e*Math.cos(h),L=e*Math.sin(h),R=-e*Math.cos(h),S=m*v}else if(x<=i+o){let m=(x-i)/o;_=-T+m*n,L=e,R=0,S=v+m*E}else{let m=(x-i-o)/i,h=m*Math.PI/2;_=T+e*Math.sin(h),L=e*Math.cos(h),R=e*Math.sin(h),S=v+E+m*v}let D=Math.max(0,Math.min(1,S/g)),I=0;x===0?I=.5/r:x===A&&(I=-.5/r);for(let m=0;m<=r;m++){let h=m/r,P=h*Math.PI*2,F=Math.sin(P),V=Math.cos(P);c.x=-L*V,c.y=_,c.z=L*F,s.push(c.x,c.y,c.z),l.set(-L*V,R,L*F),l.normalize(),d.push(l.x,l.y,l.z),p.push(h+I,D)}if(x>0){let m=(x-1)*b;for(let h=0;h<r;h++){let P=m+h,F=m+h+1,V=x*b+h,k=x*b+h+1;a.push(P,F,V),a.push(F,k,V)}}}this.setIndex(a),this.setAttribute("position",new we(s,3)),this.setAttribute("normal",new we(d,3)),this.setAttribute("uv",new we(p,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new t(e.radius,e.height,e.capSegments,e.radialSegments,e.heightSegments)}};var uo=class t extends Ye{constructor(e=1,n=32,i=0,r=Math.PI*2){super(),this.type="CircleGeometry",this.parameters={radius:e,segments:n,thetaStart:i,thetaLength:r},n=Math.max(3,n);let o=[],a=[],s=[],d=[],p=new K,T=new se;a.push(0,0,0),s.push(0,0,1),d.push(.5,.5);for(let v=0,E=3;v<=n;v++,E+=3){let g=i+v/n*r;p.x=e*Math.cos(g),p.y=e*Math.sin(g),a.push(p.x,p.y,p.z),s.push(0,0,1),T.x=(a[E]/e+1)/2,T.y=(a[E+1]/e+1)/2,d.push(T.x,T.y)}for(let v=1;v<=n;v++)o.push(v,v+1,0);this.setIndex(o),this.setAttribute("position",new we(a,3)),this.setAttribute("normal",new we(s,3)),this.setAttribute("uv",new we(d,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new t(e.radius,e.segments,e.thetaStart,e.thetaLength)}};var Gi=class t extends Ye{constructor(e=1,n=1,i=1,r=32,o=1,a=!1,s=0,d=Math.PI*2){super(),this.type="CylinderGeometry",this.parameters={radiusTop:e,radiusBottom:n,height:i,radialSegments:r,heightSegments:o,openEnded:a,thetaStart:s,thetaLength:d};let p=this;r=Math.floor(r),o=Math.floor(o);let T=[],v=[],E=[],g=[],A=0,b=[],l=i/2,c=0;x(),a===!1&&(e>0&&S(!0),n>0&&S(!1)),this.setIndex(T),this.setAttribute("position",new we(v,3)),this.setAttribute("normal",new we(E,3)),this.setAttribute("uv",new we(g,2));function x(){let _=new K,L=new K,R=0,D=(n-e)/i;for(let I=0;I<=o;I++){let m=[],h=I/o,P=h*(n-e)+e;for(let F=0;F<=r;F++){let V=F/r,k=V*d+s,q=Math.sin(k),W=Math.cos(k);L.x=P*q,L.y=-h*i+l,L.z=P*W,v.push(L.x,L.y,L.z),_.set(q,D,W).normalize(),E.push(_.x,_.y,_.z),g.push(V,1-h),m.push(A++)}b.push(m)}for(let I=0;I<r;I++)for(let m=0;m<o;m++){let h=b[m][I],P=b[m+1][I],F=b[m+1][I+1],V=b[m][I+1];(e>0||m!==0)&&(T.push(h,P,V),R+=3),(n>0||m!==o-1)&&(T.push(P,F,V),R+=3)}p.addGroup(c,R,0),c+=R}function S(_){let L=A,R=new se,D=new K,I=0,m=_===!0?e:n,h=_===!0?1:-1;for(let F=1;F<=r;F++)v.push(0,l*h,0),E.push(0,h,0),g.push(.5,.5),A++;let P=A;for(let F=0;F<=r;F++){let k=F/r*d+s,q=Math.cos(k),W=Math.sin(k);D.x=m*W,D.y=l*h,D.z=m*q,v.push(D.x,D.y,D.z),E.push(0,h,0),R.x=q*.5+.5,R.y=W*.5*h+.5,g.push(R.x,R.y),A++}for(let F=0;F<r;F++){let V=L+F,k=P+F;_===!0?T.push(k,k+1,V):T.push(k+1,k,V),I+=3}p.addGroup(c,I,_===!0?1:2),c+=I}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new t(e.radiusTop,e.radiusBottom,e.height,e.radialSegments,e.heightSegments,e.openEnded,e.thetaStart,e.thetaLength)}};var po=class t extends Gi{constructor(e=1,n=1,i=32,r=1,o=!1,a=0,s=Math.PI*2){super(0,e,n,i,r,o,a,s),this.type="ConeGeometry",this.parameters={radius:e,height:n,radialSegments:i,heightSegments:r,openEnded:o,thetaStart:a,thetaLength:s}}static fromJSON(e){return new t(e.radius,e.height,e.radialSegments,e.heightSegments,e.openEnded,e.thetaStart,e.thetaLength)}};var fn=class extends mt{constructor(e,n,i=Ut,r,o,a,s=pt,d=pt,p,T=qt,v=1){if(T!==qt&&T!==Kt)throw new Error("DepthTexture format must be either THREE.DepthFormat or THREE.DepthStencilFormat");let E={width:e,height:n,depth:v};super(E,r,o,a,s,d,T,i,p),this.isDepthTexture=!0,this.flipY=!1,this.generateMipmaps=!1,this.compareFunction=null}copy(e){return super.copy(e),this.source=new lr(Object.assign({},e.image)),this.compareFunction=e.compareFunction,this}toJSON(e){let n=super.toJSON(e);return this.compareFunction!==null&&(n.compareFunction=this.compareFunction),n}};var ho=class extends cr{constructor(e,n,i){super(e,i),this.isHemisphereLight=!0,this.type="HemisphereLight",this.position.copy($t.DEFAULT_UP),this.updateMatrix(),this.groundColor=new Ve(n)}copy(e,n){return super.copy(e,n),this.groundColor.copy(e.groundColor),this}};var dr=class t extends Ye{constructor(e=[],n=[],i=1,r=0){super(),this.type="PolyhedronGeometry",this.parameters={vertices:e,indices:n,radius:i,detail:r};let o=[],a=[];s(r),p(i),T(),this.setAttribute("position",new we(o,3)),this.setAttribute("normal",new we(o.slice(),3)),this.setAttribute("uv",new we(a,2)),r===0?this.computeVertexNormals():this.normalizeNormals();function s(x){let S=new K,_=new K,L=new K;for(let R=0;R<n.length;R+=3)g(n[R+0],S),g(n[R+1],_),g(n[R+2],L),d(S,_,L,x)}function d(x,S,_,L){let R=L+1,D=[];for(let I=0;I<=R;I++){D[I]=[];let m=x.clone().lerp(_,I/R),h=S.clone().lerp(_,I/R),P=R-I;for(let F=0;F<=P;F++)F===0&&I===R?D[I][F]=m:D[I][F]=m.clone().lerp(h,F/P)}for(let I=0;I<R;I++)for(let m=0;m<2*(R-I)-1;m++){let h=Math.floor(m/2);m%2===0?(E(D[I][h+1]),E(D[I+1][h]),E(D[I][h])):(E(D[I][h+1]),E(D[I+1][h+1]),E(D[I+1][h]))}}function p(x){let S=new K;for(let _=0;_<o.length;_+=3)S.x=o[_+0],S.y=o[_+1],S.z=o[_+2],S.normalize().multiplyScalar(x),o[_+0]=S.x,o[_+1]=S.y,o[_+2]=S.z}function T(){let x=new K;for(let S=0;S<o.length;S+=3){x.x=o[S+0],x.y=o[S+1],x.z=o[S+2];let _=l(x)/2/Math.PI+.5,L=c(x)/Math.PI+.5;a.push(_,1-L)}A(),v()}function v(){for(let x=0;x<a.length;x+=6){let S=a[x+0],_=a[x+2],L=a[x+4],R=Math.max(S,_,L),D=Math.min(S,_,L);R>.9&&D<.1&&(S<.2&&(a[x+0]+=1),_<.2&&(a[x+2]+=1),L<.2&&(a[x+4]+=1))}}function E(x){o.push(x.x,x.y,x.z)}function g(x,S){let _=x*3;S.x=e[_+0],S.y=e[_+1],S.z=e[_+2]}function A(){let x=new K,S=new K,_=new K,L=new K,R=new se,D=new se,I=new se;for(let m=0,h=0;m<o.length;m+=9,h+=6){x.set(o[m+0],o[m+1],o[m+2]),S.set(o[m+3],o[m+4],o[m+5]),_.set(o[m+6],o[m+7],o[m+8]),R.set(a[h+0],a[h+1]),D.set(a[h+2],a[h+3]),I.set(a[h+4],a[h+5]),L.copy(x).add(S).add(_).divideScalar(3);let P=l(L);b(R,h+0,x,P),b(D,h+2,S,P),b(I,h+4,_,P)}}function b(x,S,_,L){L<0&&x.x===1&&(a[S]=x.x-1),_.x===0&&_.z===0&&(a[S]=L/2/Math.PI+.5)}function l(x){return Math.atan2(x.z,-x.x)}function c(x){return Math.atan2(-x.y,Math.sqrt(x.x*x.x+x.z*x.z))}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new t(e.vertices,e.indices,e.radius,e.details)}};var mo=class t extends dr{constructor(e=1,n=0){let i=(1+Math.sqrt(5))/2,r=[-1,i,0,1,i,0,-1,-i,0,1,-i,0,0,-1,i,0,1,i,0,-1,-i,0,1,-i,i,0,-1,i,0,1,-i,0,-1,-i,0,1],o=[0,11,5,0,5,1,0,1,7,0,7,10,0,10,11,1,5,9,5,11,4,11,10,2,10,7,6,7,1,8,3,9,4,3,4,2,3,2,6,3,6,8,3,8,9,4,9,5,2,4,11,6,2,10,8,6,7,9,8,1];super(r,o,e,n),this.type="IcosahedronGeometry",this.parameters={radius:e,detail:n}}static fromJSON(e){return new t(e.radius,e.detail)}};var _o=class extends Ye{constructor(){super(),this.isInstancedBufferGeometry=!0,this.type="InstancedBufferGeometry",this.instanceCount=1/0}copy(e){return super.copy(e),this.instanceCount=e.instanceCount,this}toJSON(){let e=super.toJSON();return e.instanceCount=this.instanceCount,e.isInstancedBufferGeometry=!0,e}};var pr=new K,ka=new K,go=class extends $t{constructor(){super(),this.isLOD=!0,this._currentLevel=0,this.type="LOD",Object.defineProperties(this,{levels:{enumerable:!0,value:[]}}),this.autoUpdate=!0}copy(e){super.copy(e,!1);let n=e.levels;for(let i=0,r=n.length;i<r;i++){let o=n[i];this.addLevel(o.object.clone(),o.distance,o.hysteresis)}return this.autoUpdate=e.autoUpdate,this}addLevel(e,n=0,i=0){n=Math.abs(n);let r=this.levels,o;for(o=0;o<r.length&&!(n<r[o].distance);o++);return r.splice(o,0,{distance:n,hysteresis:i,object:e}),this.add(e),this}removeLevel(e){let n=this.levels;for(let i=0;i<n.length;i++)if(n[i].distance===e){let r=n.splice(i,1);return this.remove(r[0].object),!0}return!1}getCurrentLevel(){return this._currentLevel}getObjectForDistance(e){let n=this.levels;if(n.length>0){let i,r;for(i=1,r=n.length;i<r;i++){let o=n[i].distance;if(n[i].object.visible&&(o-=o*n[i].hysteresis),e<o)break}return n[i-1].object}return null}raycast(e,n){if(this.levels.length>0){pr.setFromMatrixPosition(this.matrixWorld);let r=e.ray.origin.distanceTo(pr);this.getObjectForDistance(r).raycast(e,n)}}update(e){let n=this.levels;if(n.length>1){pr.setFromMatrixPosition(e.matrixWorld),ka.setFromMatrixPosition(this.matrixWorld);let i=pr.distanceTo(ka)/e.zoom;n[0].object.visible=!0;let r,o;for(r=1,o=n.length;r<o;r++){let a=n[r].distance;if(n[r].object.visible&&(a-=a*n[r].hysteresis),i>=a)n[r-1].object.visible=!1,n[r].object.visible=!0;else break}for(this._currentLevel=r-1;r<o;r++)n[r].object.visible=!1}}toJSON(e){let n=super.toJSON(e);this.autoUpdate===!1&&(n.object.autoUpdate=!1),n.object.levels=[];let i=this.levels;for(let r=0,o=i.length;r<o;r++){let a=i[r];n.object.levels.push({object:a.object.uuid,distance:a.distance,hysteresis:a.hysteresis})}return n}};var vo=class t extends Ye{constructor(e=[new se(0,-.5),new se(.5,0),new se(0,.5)],n=12,i=0,r=Math.PI*2){super(),this.type="LatheGeometry",this.parameters={points:e,segments:n,phiStart:i,phiLength:r},n=Math.floor(n),r=Fi(r,0,Math.PI*2);let o=[],a=[],s=[],d=[],p=[],T=1/n,v=new K,E=new se,g=new K,A=new K,b=new K,l=0,c=0;for(let x=0;x<=e.length-1;x++)switch(x){case 0:l=e[x+1].x-e[x].x,c=e[x+1].y-e[x].y,g.x=c*1,g.y=-l,g.z=c*0,b.copy(g),g.normalize(),d.push(g.x,g.y,g.z);break;case e.length-1:d.push(b.x,b.y,b.z);break;default:l=e[x+1].x-e[x].x,c=e[x+1].y-e[x].y,g.x=c*1,g.y=-l,g.z=c*0,A.copy(g),g.x+=b.x,g.y+=b.y,g.z+=b.z,g.normalize(),d.push(g.x,g.y,g.z),b.copy(A)}for(let x=0;x<=n;x++){let S=i+x*T*r,_=Math.sin(S),L=Math.cos(S);for(let R=0;R<=e.length-1;R++){v.x=e[R].x*_,v.y=e[R].y,v.z=e[R].x*L,a.push(v.x,v.y,v.z),E.x=x/n,E.y=R/(e.length-1),s.push(E.x,E.y);let D=d[3*R+0]*_,I=d[3*R+1],m=d[3*R+0]*L;p.push(D,I,m)}}for(let x=0;x<n;x++)for(let S=0;S<e.length-1;S++){let _=S+x*e.length,L=_,R=_+e.length,D=_+e.length+1,I=_+1;o.push(L,R,I),o.push(D,I,R)}this.setIndex(o),this.setAttribute("position",new we(a,3)),this.setAttribute("uv",new we(s,2)),this.setAttribute("normal",new we(p,3))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new t(e.points,e.segments,e.phiStart,e.phiLength)}};var ct=class{constructor(){this.type="Curve",this.arcLengthDivisions=200,this.needsUpdate=!1,this.cacheArcLengths=null}getPoint(){console.warn("THREE.Curve: .getPoint() not implemented.")}getPointAt(e,n){let i=this.getUtoTmapping(e);return this.getPoint(i,n)}getPoints(e=5){let n=[];for(let i=0;i<=e;i++)n.push(this.getPoint(i/e));return n}getSpacedPoints(e=5){let n=[];for(let i=0;i<=e;i++)n.push(this.getPointAt(i/e));return n}getLength(){let e=this.getLengths();return e[e.length-1]}getLengths(e=this.arcLengthDivisions){if(this.cacheArcLengths&&this.cacheArcLengths.length===e+1&&!this.needsUpdate)return this.cacheArcLengths;this.needsUpdate=!1;let n=[],i,r=this.getPoint(0),o=0;n.push(0);for(let a=1;a<=e;a++)i=this.getPoint(a/e),o+=i.distanceTo(r),n.push(o),r=i;return this.cacheArcLengths=n,n}updateArcLengths(){this.needsUpdate=!0,this.getLengths()}getUtoTmapping(e,n=null){let i=this.getLengths(),r=0,o=i.length,a;n?a=n:a=e*i[o-1];let s=0,d=o-1,p;for(;s<=d;)if(r=Math.floor(s+(d-s)/2),p=i[r]-a,p<0)s=r+1;else if(p>0)d=r-1;else{d=r;break}if(r=d,i[r]===a)return r/(o-1);let T=i[r],E=i[r+1]-T,g=(a-T)/E;return(r+g)/(o-1)}getTangent(e,n){let r=e-1e-4,o=e+1e-4;r<0&&(r=0),o>1&&(o=1);let a=this.getPoint(r),s=this.getPoint(o),d=n||(a.isVector2?new se:new K);return d.copy(s).sub(a).normalize(),d}getTangentAt(e,n){let i=this.getUtoTmapping(e);return this.getTangent(i,n)}computeFrenetFrames(e,n=!1){let i=new K,r=[],o=[],a=[],s=new K,d=new Nt;for(let g=0;g<=e;g++){let A=g/e;r[g]=this.getTangentAt(A,new K)}o[0]=new K,a[0]=new K;let p=Number.MAX_VALUE,T=Math.abs(r[0].x),v=Math.abs(r[0].y),E=Math.abs(r[0].z);T<=p&&(p=T,i.set(1,0,0)),v<=p&&(p=v,i.set(0,1,0)),E<=p&&i.set(0,0,1),s.crossVectors(r[0],i).normalize(),o[0].crossVectors(r[0],s),a[0].crossVectors(r[0],o[0]);for(let g=1;g<=e;g++){if(o[g]=o[g-1].clone(),a[g]=a[g-1].clone(),s.crossVectors(r[g-1],r[g]),s.length()>Number.EPSILON){s.normalize();let A=Math.acos(Fi(r[g-1].dot(r[g]),-1,1));o[g].applyMatrix4(d.makeRotationAxis(s,A))}a[g].crossVectors(r[g],o[g])}if(n===!0){let g=Math.acos(Fi(o[0].dot(o[e]),-1,1));g/=e,r[0].dot(s.crossVectors(o[0],o[e]))>0&&(g=-g);for(let A=1;A<=e;A++)o[A].applyMatrix4(d.makeRotationAxis(r[A],g*A)),a[A].crossVectors(r[A],o[A])}return{tangents:r,normals:o,binormals:a}}clone(){return new this.constructor().copy(this)}copy(e){return this.arcLengthDivisions=e.arcLengthDivisions,this}toJSON(){let e={metadata:{version:4.7,type:"Curve",generator:"Curve.toJSON"}};return e.arcLengthDivisions=this.arcLengthDivisions,e.type=this.type,e}fromJSON(e){return this.arcLengthDivisions=e.arcLengthDivisions,this}};var Sr={};Of(Sr,{ArcCurve:()=>hr,CatmullRomCurve3:()=>_r,CubicBezierCurve:()=>Un,CubicBezierCurve3:()=>gr,EllipseCurve:()=>tn,LineCurve:()=>Dn,LineCurve3:()=>vr,QuadraticBezierCurve:()=>In,QuadraticBezierCurve3:()=>xr,SplineCurve:()=>Nn});var tn=class extends ct{constructor(e=0,n=0,i=1,r=1,o=0,a=Math.PI*2,s=!1,d=0){super(),this.isEllipseCurve=!0,this.type="EllipseCurve",this.aX=e,this.aY=n,this.xRadius=i,this.yRadius=r,this.aStartAngle=o,this.aEndAngle=a,this.aClockwise=s,this.aRotation=d}getPoint(e,n=new se){let i=n,r=Math.PI*2,o=this.aEndAngle-this.aStartAngle,a=Math.abs(o)<Number.EPSILON;for(;o<0;)o+=r;for(;o>r;)o-=r;o<Number.EPSILON&&(a?o=0:o=r),this.aClockwise===!0&&!a&&(o===r?o=-r:o=o-r);let s=this.aStartAngle+e*o,d=this.aX+this.xRadius*Math.cos(s),p=this.aY+this.yRadius*Math.sin(s);if(this.aRotation!==0){let T=Math.cos(this.aRotation),v=Math.sin(this.aRotation),E=d-this.aX,g=p-this.aY;d=E*T-g*v+this.aX,p=E*v+g*T+this.aY}return i.set(d,p)}copy(e){return super.copy(e),this.aX=e.aX,this.aY=e.aY,this.xRadius=e.xRadius,this.yRadius=e.yRadius,this.aStartAngle=e.aStartAngle,this.aEndAngle=e.aEndAngle,this.aClockwise=e.aClockwise,this.aRotation=e.aRotation,this}toJSON(){let e=super.toJSON();return e.aX=this.aX,e.aY=this.aY,e.xRadius=this.xRadius,e.yRadius=this.yRadius,e.aStartAngle=this.aStartAngle,e.aEndAngle=this.aEndAngle,e.aClockwise=this.aClockwise,e.aRotation=this.aRotation,e}fromJSON(e){return super.fromJSON(e),this.aX=e.aX,this.aY=e.aY,this.xRadius=e.xRadius,this.yRadius=e.yRadius,this.aStartAngle=e.aStartAngle,this.aEndAngle=e.aEndAngle,this.aClockwise=e.aClockwise,this.aRotation=e.aRotation,this}};var hr=class extends tn{constructor(e,n,i,r,o,a){super(e,n,i,i,r,o,a),this.isArcCurve=!0,this.type="ArcCurve"}};function Mo(){let t=0,e=0,n=0,i=0;function r(o,a,s,d){t=o,e=s,n=-3*o+3*a-2*s-d,i=2*o-2*a+s+d}return{initCatmullRom:function(o,a,s,d,p){r(a,s,p*(s-o),p*(d-a))},initNonuniformCatmullRom:function(o,a,s,d,p,T,v){let E=(a-o)/p-(s-o)/(p+T)+(s-a)/T,g=(s-a)/T-(d-a)/(T+v)+(d-s)/v;E*=T,g*=T,r(a,s,E,g)},calc:function(o){let a=o*o,s=a*o;return t+e*o+n*a+i*s}}}var mr=new K,xo=new Mo,So=new Mo,Eo=new Mo,_r=class extends ct{constructor(e=[],n=!1,i="centripetal",r=.5){super(),this.isCatmullRomCurve3=!0,this.type="CatmullRomCurve3",this.points=e,this.closed=n,this.curveType=i,this.tension=r}getPoint(e,n=new K){let i=n,r=this.points,o=r.length,a=(o-(this.closed?0:1))*e,s=Math.floor(a),d=a-s;this.closed?s+=s>0?0:(Math.floor(Math.abs(s)/o)+1)*o:d===0&&s===o-1&&(s=o-2,d=1);let p,T;this.closed||s>0?p=r[(s-1)%o]:(mr.subVectors(r[0],r[1]).add(r[0]),p=mr);let v=r[s%o],E=r[(s+1)%o];if(this.closed||s+2<o?T=r[(s+2)%o]:(mr.subVectors(r[o-1],r[o-2]).add(r[o-1]),T=mr),this.curveType==="centripetal"||this.curveType==="chordal"){let g=this.curveType==="chordal"?.5:.25,A=Math.pow(p.distanceToSquared(v),g),b=Math.pow(v.distanceToSquared(E),g),l=Math.pow(E.distanceToSquared(T),g);b<1e-4&&(b=1),A<1e-4&&(A=b),l<1e-4&&(l=b),xo.initNonuniformCatmullRom(p.x,v.x,E.x,T.x,A,b,l),So.initNonuniformCatmullRom(p.y,v.y,E.y,T.y,A,b,l),Eo.initNonuniformCatmullRom(p.z,v.z,E.z,T.z,A,b,l)}else this.curveType==="catmullrom"&&(xo.initCatmullRom(p.x,v.x,E.x,T.x,this.tension),So.initCatmullRom(p.y,v.y,E.y,T.y,this.tension),Eo.initCatmullRom(p.z,v.z,E.z,T.z,this.tension));return i.set(xo.calc(d),So.calc(d),Eo.calc(d)),i}copy(e){super.copy(e),this.points=[];for(let n=0,i=e.points.length;n<i;n++){let r=e.points[n];this.points.push(r.clone())}return this.closed=e.closed,this.curveType=e.curveType,this.tension=e.tension,this}toJSON(){let e=super.toJSON();e.points=[];for(let n=0,i=this.points.length;n<i;n++){let r=this.points[n];e.points.push(r.toArray())}return e.closed=this.closed,e.curveType=this.curveType,e.tension=this.tension,e}fromJSON(e){super.fromJSON(e),this.points=[];for(let n=0,i=e.points.length;n<i;n++){let r=e.points[n];this.points.push(new K().fromArray(r))}return this.closed=e.closed,this.curveType=e.curveType,this.tension=e.tension,this}};function To(t,e,n,i,r){let o=(i-e)*.5,a=(r-n)*.5,s=t*t,d=t*s;return(2*n-2*i+o+a)*d+(-3*n+3*i-2*o-a)*s+o*t+n}function Qf(t,e){let n=1-t;return n*n*e}function jf(t,e){return 2*(1-t)*t*e}function eu(t,e){return t*t*e}function un(t,e,n,i){return Qf(t,e)+jf(t,n)+eu(t,i)}function tu(t,e){let n=1-t;return n*n*n*e}function nu(t,e){let n=1-t;return 3*n*n*t*e}function iu(t,e){return 3*(1-t)*t*t*e}function ru(t,e){return t*t*t*e}function dn(t,e,n,i,r){return tu(t,e)+nu(t,n)+iu(t,i)+ru(t,r)}var Un=class extends ct{constructor(e=new se,n=new se,i=new se,r=new se){super(),this.isCubicBezierCurve=!0,this.type="CubicBezierCurve",this.v0=e,this.v1=n,this.v2=i,this.v3=r}getPoint(e,n=new se){let i=n,r=this.v0,o=this.v1,a=this.v2,s=this.v3;return i.set(dn(e,r.x,o.x,a.x,s.x),dn(e,r.y,o.y,a.y,s.y)),i}copy(e){return super.copy(e),this.v0.copy(e.v0),this.v1.copy(e.v1),this.v2.copy(e.v2),this.v3.copy(e.v3),this}toJSON(){let e=super.toJSON();return e.v0=this.v0.toArray(),e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e.v3=this.v3.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v0.fromArray(e.v0),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this.v3.fromArray(e.v3),this}};var gr=class extends ct{constructor(e=new K,n=new K,i=new K,r=new K){super(),this.isCubicBezierCurve3=!0,this.type="CubicBezierCurve3",this.v0=e,this.v1=n,this.v2=i,this.v3=r}getPoint(e,n=new K){let i=n,r=this.v0,o=this.v1,a=this.v2,s=this.v3;return i.set(dn(e,r.x,o.x,a.x,s.x),dn(e,r.y,o.y,a.y,s.y),dn(e,r.z,o.z,a.z,s.z)),i}copy(e){return super.copy(e),this.v0.copy(e.v0),this.v1.copy(e.v1),this.v2.copy(e.v2),this.v3.copy(e.v3),this}toJSON(){let e=super.toJSON();return e.v0=this.v0.toArray(),e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e.v3=this.v3.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v0.fromArray(e.v0),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this.v3.fromArray(e.v3),this}};var Dn=class extends ct{constructor(e=new se,n=new se){super(),this.isLineCurve=!0,this.type="LineCurve",this.v1=e,this.v2=n}getPoint(e,n=new se){let i=n;return e===1?i.copy(this.v2):(i.copy(this.v2).sub(this.v1),i.multiplyScalar(e).add(this.v1)),i}getPointAt(e,n){return this.getPoint(e,n)}getTangent(e,n=new se){return n.subVectors(this.v2,this.v1).normalize()}getTangentAt(e,n){return this.getTangent(e,n)}copy(e){return super.copy(e),this.v1.copy(e.v1),this.v2.copy(e.v2),this}toJSON(){let e=super.toJSON();return e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this}};var vr=class extends ct{constructor(e=new K,n=new K){super(),this.isLineCurve3=!0,this.type="LineCurve3",this.v1=e,this.v2=n}getPoint(e,n=new K){let i=n;return e===1?i.copy(this.v2):(i.copy(this.v2).sub(this.v1),i.multiplyScalar(e).add(this.v1)),i}getPointAt(e,n){return this.getPoint(e,n)}getTangent(e,n=new K){return n.subVectors(this.v2,this.v1).normalize()}getTangentAt(e,n){return this.getTangent(e,n)}copy(e){return super.copy(e),this.v1.copy(e.v1),this.v2.copy(e.v2),this}toJSON(){let e=super.toJSON();return e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this}};var In=class extends ct{constructor(e=new se,n=new se,i=new se){super(),this.isQuadraticBezierCurve=!0,this.type="QuadraticBezierCurve",this.v0=e,this.v1=n,this.v2=i}getPoint(e,n=new se){let i=n,r=this.v0,o=this.v1,a=this.v2;return i.set(un(e,r.x,o.x,a.x),un(e,r.y,o.y,a.y)),i}copy(e){return super.copy(e),this.v0.copy(e.v0),this.v1.copy(e.v1),this.v2.copy(e.v2),this}toJSON(){let e=super.toJSON();return e.v0=this.v0.toArray(),e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v0.fromArray(e.v0),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this}};var xr=class extends ct{constructor(e=new K,n=new K,i=new K){super(),this.isQuadraticBezierCurve3=!0,this.type="QuadraticBezierCurve3",this.v0=e,this.v1=n,this.v2=i}getPoint(e,n=new K){let i=n,r=this.v0,o=this.v1,a=this.v2;return i.set(un(e,r.x,o.x,a.x),un(e,r.y,o.y,a.y),un(e,r.z,o.z,a.z)),i}copy(e){return super.copy(e),this.v0.copy(e.v0),this.v1.copy(e.v1),this.v2.copy(e.v2),this}toJSON(){let e=super.toJSON();return e.v0=this.v0.toArray(),e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v0.fromArray(e.v0),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this}};var Nn=class extends ct{constructor(e=[]){super(),this.isSplineCurve=!0,this.type="SplineCurve",this.points=e}getPoint(e,n=new se){let i=n,r=this.points,o=(r.length-1)*e,a=Math.floor(o),s=o-a,d=r[a===0?a:a-1],p=r[a],T=r[a>r.length-2?r.length-1:a+1],v=r[a>r.length-3?r.length-1:a+2];return i.set(To(s,d.x,p.x,T.x,v.x),To(s,d.y,p.y,T.y,v.y)),i}copy(e){super.copy(e),this.points=[];for(let n=0,i=e.points.length;n<i;n++){let r=e.points[n];this.points.push(r.clone())}return this}toJSON(){let e=super.toJSON();e.points=[];for(let n=0,i=this.points.length;n<i;n++){let r=this.points[n];e.points.push(r.toArray())}return e}fromJSON(e){super.fromJSON(e),this.points=[];for(let n=0,i=e.points.length;n<i;n++){let r=e.points[n];this.points.push(new se().fromArray(r))}return this}};var Er=class extends ct{constructor(){super(),this.type="CurvePath",this.curves=[],this.autoClose=!1}add(e){this.curves.push(e)}closePath(){let e=this.curves[0].getPoint(0),n=this.curves[this.curves.length-1].getPoint(1);if(!e.equals(n)){let i=e.isVector2===!0?"LineCurve":"LineCurve3";this.curves.push(new Sr[i](n,e))}return this}getPoint(e,n){let i=e*this.getLength(),r=this.getCurveLengths(),o=0;for(;o<r.length;){if(r[o]>=i){let a=r[o]-i,s=this.curves[o],d=s.getLength(),p=d===0?0:1-a/d;return s.getPointAt(p,n)}o++}return null}getLength(){let e=this.getCurveLengths();return e[e.length-1]}updateArcLengths(){this.needsUpdate=!0,this.cacheLengths=null,this.getCurveLengths()}getCurveLengths(){if(this.cacheLengths&&this.cacheLengths.length===this.curves.length)return this.cacheLengths;let e=[],n=0;for(let i=0,r=this.curves.length;i<r;i++)n+=this.curves[i].getLength(),e.push(n);return this.cacheLengths=e,e}getSpacedPoints(e=40){let n=[];for(let i=0;i<=e;i++)n.push(this.getPoint(i/e));return this.autoClose&&n.push(n[0]),n}getPoints(e=12){let n=[],i;for(let r=0,o=this.curves;r<o.length;r++){let a=o[r],s=a.isEllipseCurve?e*2:a.isLineCurve||a.isLineCurve3?1:a.isSplineCurve?e*a.points.length:e,d=a.getPoints(s);for(let p=0;p<d.length;p++){let T=d[p];i&&i.equals(T)||(n.push(T),i=T)}}return this.autoClose&&n.length>1&&!n[n.length-1].equals(n[0])&&n.push(n[0]),n}copy(e){super.copy(e),this.curves=[];for(let n=0,i=e.curves.length;n<i;n++){let r=e.curves[n];this.curves.push(r.clone())}return this.autoClose=e.autoClose,this}toJSON(){let e=super.toJSON();e.autoClose=this.autoClose,e.curves=[];for(let n=0,i=this.curves.length;n<i;n++){let r=this.curves[n];e.curves.push(r.toJSON())}return e}fromJSON(e){super.fromJSON(e),this.autoClose=e.autoClose,this.curves=[];for(let n=0,i=e.curves.length;n<i;n++){let r=e.curves[n];this.curves.push(new Sr[r.type]().fromJSON(r))}return this}};var Fn=class extends Er{constructor(e){super(),this.type="Path",this.currentPoint=new se,e&&this.setFromPoints(e)}setFromPoints(e){this.moveTo(e[0].x,e[0].y);for(let n=1,i=e.length;n<i;n++)this.lineTo(e[n].x,e[n].y);return this}moveTo(e,n){return this.currentPoint.set(e,n),this}lineTo(e,n){let i=new Dn(this.currentPoint.clone(),new se(e,n));return this.curves.push(i),this.currentPoint.set(e,n),this}quadraticCurveTo(e,n,i,r){let o=new In(this.currentPoint.clone(),new se(e,n),new se(i,r));return this.curves.push(o),this.currentPoint.set(i,r),this}bezierCurveTo(e,n,i,r,o,a){let s=new Un(this.currentPoint.clone(),new se(e,n),new se(i,r),new se(o,a));return this.curves.push(s),this.currentPoint.set(o,a),this}splineThru(e){let n=[this.currentPoint.clone()].concat(e),i=new Nn(n);return this.curves.push(i),this.currentPoint.copy(e[e.length-1]),this}arc(e,n,i,r,o,a){let s=this.currentPoint.x,d=this.currentPoint.y;return this.absarc(e+s,n+d,i,r,o,a),this}absarc(e,n,i,r,o,a){return this.absellipse(e,n,i,i,r,o,a),this}ellipse(e,n,i,r,o,a,s,d){let p=this.currentPoint.x,T=this.currentPoint.y;return this.absellipse(e+p,n+T,i,r,o,a,s,d),this}absellipse(e,n,i,r,o,a,s,d){let p=new tn(e,n,i,r,o,a,s,d);if(this.curves.length>0){let v=p.getPoint(0);v.equals(this.currentPoint)||this.lineTo(v.x,v.y)}this.curves.push(p);let T=p.getPoint(1);return this.currentPoint.copy(T),this}copy(e){return super.copy(e),this.currentPoint.copy(e.currentPoint),this}toJSON(){let e=super.toJSON();return e.currentPoint=this.currentPoint.toArray(),e}fromJSON(e){return super.fromJSON(e),this.currentPoint.fromArray(e.currentPoint),this}};var pn=class t extends Ye{constructor(e=1,n=1,i=1,r=1){super(),this.type="PlaneGeometry",this.parameters={width:e,height:n,widthSegments:i,heightSegments:r};let o=e/2,a=n/2,s=Math.floor(i),d=Math.floor(r),p=s+1,T=d+1,v=e/s,E=n/d,g=[],A=[],b=[],l=[];for(let c=0;c<T;c++){let x=c*E-a;for(let S=0;S<p;S++){let _=S*v-o;A.push(_,-x,0),b.push(0,0,1),l.push(S/s),l.push(1-c/d)}}for(let c=0;c<d;c++)for(let x=0;x<s;x++){let S=x+p*c,_=x+p*(c+1),L=x+1+p*(c+1),R=x+1+p*c;g.push(S,_,R),g.push(_,L,R)}this.setIndex(g),this.setAttribute("position",new we(A,3)),this.setAttribute("normal",new we(b,3)),this.setAttribute("uv",new we(l,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new t(e.width,e.height,e.widthSegments,e.heightSegments)}};var Ao=class t extends Ye{constructor(e=.5,n=1,i=32,r=1,o=0,a=Math.PI*2){super(),this.type="RingGeometry",this.parameters={innerRadius:e,outerRadius:n,thetaSegments:i,phiSegments:r,thetaStart:o,thetaLength:a},i=Math.max(3,i),r=Math.max(1,r);let s=[],d=[],p=[],T=[],v=e,E=(n-e)/r,g=new K,A=new se;for(let b=0;b<=r;b++){for(let l=0;l<=i;l++){let c=o+l/i*a;g.x=v*Math.cos(c),g.y=v*Math.sin(c),d.push(g.x,g.y,g.z),p.push(0,0,1),A.x=(g.x/n+1)/2,A.y=(g.y/n+1)/2,T.push(A.x,A.y)}v+=E}for(let b=0;b<r;b++){let l=b*(i+1);for(let c=0;c<i;c++){let x=c+l,S=x,_=x+i+1,L=x+i+2,R=x+1;s.push(S,_,R),s.push(_,L,R)}}this.setIndex(s),this.setAttribute("position",new we(d,3)),this.setAttribute("normal",new we(p,3)),this.setAttribute("uv",new we(T,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new t(e.innerRadius,e.outerRadius,e.thetaSegments,e.phiSegments,e.thetaStart,e.thetaLength)}};var Ro=class extends $t{constructor(){super(),this.isScene=!0,this.type="Scene",this.background=null,this.environment=null,this.fog=null,this.backgroundBlurriness=0,this.backgroundIntensity=1,this.backgroundRotation=new en,this.environmentIntensity=1,this.environmentRotation=new en,this.overrideMaterial=null,typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}copy(e,n){return super.copy(e,n),e.background!==null&&(this.background=e.background.clone()),e.environment!==null&&(this.environment=e.environment.clone()),e.fog!==null&&(this.fog=e.fog.clone()),this.backgroundBlurriness=e.backgroundBlurriness,this.backgroundIntensity=e.backgroundIntensity,this.backgroundRotation.copy(e.backgroundRotation),this.environmentIntensity=e.environmentIntensity,this.environmentRotation.copy(e.environmentRotation),e.overrideMaterial!==null&&(this.overrideMaterial=e.overrideMaterial.clone()),this.matrixAutoUpdate=e.matrixAutoUpdate,this}toJSON(e){let n=super.toJSON(e);return this.fog!==null&&(n.object.fog=this.fog.toJSON()),this.backgroundBlurriness>0&&(n.object.backgroundBlurriness=this.backgroundBlurriness),this.backgroundIntensity!==1&&(n.object.backgroundIntensity=this.backgroundIntensity),n.object.backgroundRotation=this.backgroundRotation.toArray(),this.environmentIntensity!==1&&(n.object.environmentIntensity=this.environmentIntensity),n.object.environmentRotation=this.environmentRotation.toArray(),n}};var Hi=class extends Fn{constructor(e){super(e),this.uuid=Ua(),this.type="Shape",this.holes=[]}getPointsHoles(e){let n=[];for(let i=0,r=this.holes.length;i<r;i++)n[i]=this.holes[i].getPoints(e);return n}extractPoints(e){return{shape:this.getPoints(e),holes:this.getPointsHoles(e)}}copy(e){super.copy(e),this.holes=[];for(let n=0,i=e.holes.length;n<i;n++){let r=e.holes[n];this.holes.push(r.clone())}return this}toJSON(){let e=super.toJSON();e.uuid=this.uuid,e.holes=[];for(let n=0,i=this.holes.length;n<i;n++){let r=this.holes[n];e.holes.push(r.toJSON())}return e}fromJSON(e){super.fromJSON(e),this.uuid=e.uuid,this.holes=[];for(let n=0,i=e.holes.length;n<i;n++){let r=e.holes[n];this.holes.push(new Fn().fromJSON(r))}return this}};function yo(t,e,n=2){let i=e&&e.length,r=i?e[0]*n:t.length,o=Xa(t,0,r,n,!0),a=[];if(!o||o.next===o.prev)return a;let s,d,p;if(i&&(o=lu(t,e,o,n)),t.length>80*n){s=1/0,d=1/0;let T=-1/0,v=-1/0;for(let E=n;E<r;E+=n){let g=t[E],A=t[E+1];g<s&&(s=g),A<d&&(d=A),g>T&&(T=g),A>v&&(v=A)}p=Math.max(T-s,v-d),p=p!==0?32767/p:0}return zi(o,a,n,s,d,p,0),a}function Xa(t,e,n,i,r){let o;if(r===Su(t,e,n,i)>0)for(let a=e;a<n;a+=i)o=Wa(a/i|0,t[a],t[a+1],o);else for(let a=n-i;a>=e;a-=i)o=Wa(a/i|0,t[a],t[a+1],o);return o&&On(o,o.next)&&(Wi(o),o=o.next),o}function hn(t,e){if(!t)return t;e||(e=t);let n=t,i;do if(i=!1,!n.steiner&&(On(n,n.next)||ot(n.prev,n,n.next)===0)){if(Wi(n),n=e=n.prev,n===n.next)break;i=!0}else n=n.next;while(i||n!==e);return e}function zi(t,e,n,i,r,o,a){if(!t)return;!a&&o&&hu(t,i,r,o);let s=t;for(;t.prev!==t.next;){let d=t.prev,p=t.next;if(o?au(t,i,r,o):ou(t)){e.push(d.i,t.i,p.i),Wi(t),t=p.next,s=p.next;continue}if(t=p,t===s){a?a===1?(t=su(hn(t),e),zi(t,e,n,i,r,o,2)):a===2&&cu(t,e,n,i,r,o):zi(hn(t),e,n,i,r,o,1);break}}}function ou(t){let e=t.prev,n=t,i=t.next;if(ot(e,n,i)>=0)return!1;let r=e.x,o=n.x,a=i.x,s=e.y,d=n.y,p=i.y,T=Math.min(r,o,a),v=Math.min(s,d,p),E=Math.max(r,o,a),g=Math.max(s,d,p),A=i.next;for(;A!==e;){if(A.x>=T&&A.x<=E&&A.y>=v&&A.y<=g&&Vi(r,s,o,d,a,p,A.x,A.y)&&ot(A.prev,A,A.next)>=0)return!1;A=A.next}return!0}function au(t,e,n,i){let r=t.prev,o=t,a=t.next;if(ot(r,o,a)>=0)return!1;let s=r.x,d=o.x,p=a.x,T=r.y,v=o.y,E=a.y,g=Math.min(s,d,p),A=Math.min(T,v,E),b=Math.max(s,d,p),l=Math.max(T,v,E),c=Co(g,A,e,n,i),x=Co(b,l,e,n,i),S=t.prevZ,_=t.nextZ;for(;S&&S.z>=c&&_&&_.z<=x;){if(S.x>=g&&S.x<=b&&S.y>=A&&S.y<=l&&S!==r&&S!==a&&Vi(s,T,d,v,p,E,S.x,S.y)&&ot(S.prev,S,S.next)>=0||(S=S.prevZ,_.x>=g&&_.x<=b&&_.y>=A&&_.y<=l&&_!==r&&_!==a&&Vi(s,T,d,v,p,E,_.x,_.y)&&ot(_.prev,_,_.next)>=0))return!1;_=_.nextZ}for(;S&&S.z>=c;){if(S.x>=g&&S.x<=b&&S.y>=A&&S.y<=l&&S!==r&&S!==a&&Vi(s,T,d,v,p,E,S.x,S.y)&&ot(S.prev,S,S.next)>=0)return!1;S=S.prevZ}for(;_&&_.z<=x;){if(_.x>=g&&_.x<=b&&_.y>=A&&_.y<=l&&_!==r&&_!==a&&Vi(s,T,d,v,p,E,_.x,_.y)&&ot(_.prev,_,_.next)>=0)return!1;_=_.nextZ}return!0}function su(t,e){let n=t;do{let i=n.prev,r=n.next.next;!On(i,r)&&qa(i,n,n.next,r)&&ki(i,r)&&ki(r,i)&&(e.push(i.i,n.i,r.i),Wi(n),Wi(n.next),n=t=r),n=n.next}while(n!==t);return hn(n)}function cu(t,e,n,i,r,o){let a=t;do{let s=a.next.next;for(;s!==a.prev;){if(a.i!==s.i&&gu(a,s)){let d=Ka(a,s);a=hn(a,a.next),d=hn(d,d.next),zi(a,e,n,i,r,o,0),zi(d,e,n,i,r,o,0);return}s=s.next}a=a.next}while(a!==t)}function lu(t,e,n,i){let r=[];for(let o=0,a=e.length;o<a;o++){let s=e[o]*i,d=o<a-1?e[o+1]*i:t.length,p=Xa(t,s,d,i,!1);p===p.next&&(p.steiner=!0),r.push(_u(p))}r.sort(fu);for(let o=0;o<r.length;o++)n=uu(r[o],n);return n}function fu(t,e){let n=t.x-e.x;if(n===0&&(n=t.y-e.y,n===0)){let i=(t.next.y-t.y)/(t.next.x-t.x),r=(e.next.y-e.y)/(e.next.x-e.x);n=i-r}return n}function uu(t,e){let n=du(t,e);if(!n)return e;let i=Ka(n,t);return hn(i,i.next),hn(n,n.next)}function du(t,e){let n=e,i=t.x,r=t.y,o=-1/0,a;if(On(t,n))return n;do{if(On(t,n.next))return n.next;if(r<=n.y&&r>=n.next.y&&n.next.y!==n.y){let v=n.x+(r-n.y)*(n.next.x-n.x)/(n.next.y-n.y);if(v<=i&&v>o&&(o=v,a=n.x<n.next.x?n:n.next,v===i))return a}n=n.next}while(n!==e);if(!a)return null;let s=a,d=a.x,p=a.y,T=1/0;n=a;do{if(i>=n.x&&n.x>=d&&i!==n.x&&Ya(r<p?i:o,r,d,p,r<p?o:i,r,n.x,n.y)){let v=Math.abs(r-n.y)/(i-n.x);ki(n,t)&&(v<T||v===T&&(n.x>a.x||n.x===a.x&&pu(a,n)))&&(a=n,T=v)}n=n.next}while(n!==s);return a}function pu(t,e){return ot(t.prev,t,e.prev)<0&&ot(e.next,t,t.next)<0}function hu(t,e,n,i){let r=t;do r.z===0&&(r.z=Co(r.x,r.y,e,n,i)),r.prevZ=r.prev,r.nextZ=r.next,r=r.next;while(r!==t);r.prevZ.nextZ=null,r.prevZ=null,mu(r)}function mu(t){let e,n=1;do{let i=t,r;t=null;let o=null;for(e=0;i;){e++;let a=i,s=0;for(let p=0;p<n&&(s++,a=a.nextZ,!!a);p++);let d=n;for(;s>0||d>0&&a;)s!==0&&(d===0||!a||i.z<=a.z)?(r=i,i=i.nextZ,s--):(r=a,a=a.nextZ,d--),o?o.nextZ=r:t=r,r.prevZ=o,o=r;i=a}o.nextZ=null,n*=2}while(e>1);return t}function Co(t,e,n,i,r){return t=(t-n)*r|0,e=(e-i)*r|0,t=(t|t<<8)&16711935,t=(t|t<<4)&252645135,t=(t|t<<2)&858993459,t=(t|t<<1)&1431655765,e=(e|e<<8)&16711935,e=(e|e<<4)&252645135,e=(e|e<<2)&858993459,e=(e|e<<1)&1431655765,t|e<<1}function _u(t){let e=t,n=t;do(e.x<n.x||e.x===n.x&&e.y<n.y)&&(n=e),e=e.next;while(e!==t);return n}function Ya(t,e,n,i,r,o,a,s){return(r-a)*(e-s)>=(t-a)*(o-s)&&(t-a)*(i-s)>=(n-a)*(e-s)&&(n-a)*(o-s)>=(r-a)*(i-s)}function Vi(t,e,n,i,r,o,a,s){return!(t===a&&e===s)&&Ya(t,e,n,i,r,o,a,s)}function gu(t,e){return t.next.i!==e.i&&t.prev.i!==e.i&&!vu(t,e)&&(ki(t,e)&&ki(e,t)&&xu(t,e)&&(ot(t.prev,t,e.prev)||ot(t,e.prev,e))||On(t,e)&&ot(t.prev,t,t.next)>0&&ot(e.prev,e,e.next)>0)}function ot(t,e,n){return(e.y-t.y)*(n.x-e.x)-(e.x-t.x)*(n.y-e.y)}function On(t,e){return t.x===e.x&&t.y===e.y}function qa(t,e,n,i){let r=Tr(ot(t,e,n)),o=Tr(ot(t,e,i)),a=Tr(ot(n,i,t)),s=Tr(ot(n,i,e));return!!(r!==o&&a!==s||r===0&&Mr(t,n,e)||o===0&&Mr(t,i,e)||a===0&&Mr(n,t,i)||s===0&&Mr(n,e,i))}function Mr(t,e,n){return e.x<=Math.max(t.x,n.x)&&e.x>=Math.min(t.x,n.x)&&e.y<=Math.max(t.y,n.y)&&e.y>=Math.min(t.y,n.y)}function Tr(t){return t>0?1:t<0?-1:0}function vu(t,e){let n=t;do{if(n.i!==t.i&&n.next.i!==t.i&&n.i!==e.i&&n.next.i!==e.i&&qa(n,n.next,t,e))return!0;n=n.next}while(n!==t);return!1}function ki(t,e){return ot(t.prev,t,t.next)<0?ot(t,e,t.next)>=0&&ot(t,t.prev,e)>=0:ot(t,e,t.prev)<0||ot(t,t.next,e)<0}function xu(t,e){let n=t,i=!1,r=(t.x+e.x)/2,o=(t.y+e.y)/2;do n.y>o!=n.next.y>o&&n.next.y!==n.y&&r<(n.next.x-n.x)*(o-n.y)/(n.next.y-n.y)+n.x&&(i=!i),n=n.next;while(n!==t);return i}function Ka(t,e){let n=bo(t.i,t.x,t.y),i=bo(e.i,e.x,e.y),r=t.next,o=e.prev;return t.next=e,e.prev=t,n.next=r,r.prev=n,i.next=n,n.prev=i,o.next=i,i.prev=o,i}function Wa(t,e,n,i){let r=bo(t,e,n);return i?(r.next=i.next,r.prev=i,i.next.prev=r,i.next=r):(r.prev=r,r.next=r),r}function Wi(t){t.next.prev=t.prev,t.prev.next=t.next,t.prevZ&&(t.prevZ.nextZ=t.nextZ),t.nextZ&&(t.nextZ.prevZ=t.prevZ)}function bo(t,e,n){return{i:t,x:e,y:n,prev:null,next:null,z:0,prevZ:null,nextZ:null,steiner:!1}}function Su(t,e,n,i){let r=0;for(let o=e,a=n-i;o<n;o+=i)r+=(t[a]-t[o])*(t[o+1]+t[a+1]),a=o;return r}var Ar=class{static triangulate(e,n,i=2){return yo(e,n,i)}};var Bn=class t{static area(e){let n=e.length,i=0;for(let r=n-1,o=0;o<n;r=o++)i+=e[r].x*e[o].y-e[o].x*e[r].y;return i*.5}static isClockWise(e){return t.area(e)<0}static triangulateShape(e,n){let i=[],r=[],o=[];Za(e),Ja(i,e);let a=e.length;n.forEach(Za);for(let d=0;d<n.length;d++)r.push(a),a+=n[d].length,Ja(i,n[d]);let s=Ar.triangulate(i,r);for(let d=0;d<s.length;d+=3)o.push(s.slice(d,d+3));return o}};function Za(t){let e=t.length;e>2&&t[e-1].equals(t[0])&&t.pop()}function Ja(t,e){for(let n=0;n<e.length;n++)t.push(e[n].x),t.push(e[n].y)}var Po=class t extends Ye{constructor(e=new Hi([new se(0,.5),new se(-.5,-.5),new se(.5,-.5)]),n=12){super(),this.type="ShapeGeometry",this.parameters={shapes:e,curveSegments:n};let i=[],r=[],o=[],a=[],s=0,d=0;if(Array.isArray(e)===!1)p(e);else for(let T=0;T<e.length;T++)p(e[T]),this.addGroup(s,d,T),s+=d,d=0;this.setIndex(i),this.setAttribute("position",new we(r,3)),this.setAttribute("normal",new we(o,3)),this.setAttribute("uv",new we(a,2));function p(T){let v=r.length/3,E=T.extractPoints(n),g=E.shape,A=E.holes;Bn.isClockWise(g)===!1&&(g=g.reverse());for(let l=0,c=A.length;l<c;l++){let x=A[l];Bn.isClockWise(x)===!0&&(A[l]=x.reverse())}let b=Bn.triangulateShape(g,A);for(let l=0,c=A.length;l<c;l++){let x=A[l];g=g.concat(x)}for(let l=0,c=g.length;l<c;l++){let x=g[l];r.push(x.x,x.y,0),o.push(0,0,1),a.push(x.x,x.y)}for(let l=0,c=b.length;l<c;l++){let x=b[l],S=x[0]+v,_=x[1]+v,L=x[2]+v;i.push(S,_,L),d+=3}}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}toJSON(){let e=super.toJSON(),n=this.parameters.shapes;return Eu(n,e)}static fromJSON(e,n){let i=[];for(let r=0,o=e.shapes.length;r<o;r++){let a=n[e.shapes[r]];i.push(a)}return new t(i,e.curveSegments)}};function Eu(t,e){if(e.shapes=[],Array.isArray(t))for(let n=0,i=t.length;n<i;n++){let r=t[n];e.shapes.push(r.uuid)}else e.shapes.push(t.uuid);return e}var Lo=class t extends Ye{constructor(e=1,n=32,i=16,r=0,o=Math.PI*2,a=0,s=Math.PI){super(),this.type="SphereGeometry",this.parameters={radius:e,widthSegments:n,heightSegments:i,phiStart:r,phiLength:o,thetaStart:a,thetaLength:s},n=Math.max(3,Math.floor(n)),i=Math.max(2,Math.floor(i));let d=Math.min(a+s,Math.PI),p=0,T=[],v=new K,E=new K,g=[],A=[],b=[],l=[];for(let c=0;c<=i;c++){let x=[],S=c/i,_=0;c===0&&a===0?_=.5/n:c===i&&d===Math.PI&&(_=-.5/n);for(let L=0;L<=n;L++){let R=L/n;v.x=-e*Math.cos(r+R*o)*Math.sin(a+S*s),v.y=e*Math.cos(a+S*s),v.z=e*Math.sin(r+R*o)*Math.sin(a+S*s),A.push(v.x,v.y,v.z),E.copy(v).normalize(),b.push(E.x,E.y,E.z),l.push(R+_,1-S),x.push(p++)}T.push(x)}for(let c=0;c<i;c++)for(let x=0;x<n;x++){let S=T[c][x+1],_=T[c][x],L=T[c+1][x],R=T[c+1][x+1];(c!==0||a>0)&&g.push(S,_,R),(c!==i-1||d<Math.PI)&&g.push(_,L,R)}this.setIndex(g),this.setAttribute("position",new we(A,3)),this.setAttribute("normal",new we(b,3)),this.setAttribute("uv",new we(l,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new t(e.radius,e.widthSegments,e.heightSegments,e.phiStart,e.phiLength,e.thetaStart,e.thetaLength)}};var wo=class t extends Ye{constructor(e=1,n=.4,i=12,r=48,o=Math.PI*2){super(),this.type="TorusGeometry",this.parameters={radius:e,tube:n,radialSegments:i,tubularSegments:r,arc:o},i=Math.floor(i),r=Math.floor(r);let a=[],s=[],d=[],p=[],T=new K,v=new K,E=new K;for(let g=0;g<=i;g++)for(let A=0;A<=r;A++){let b=A/r*o,l=g/i*Math.PI*2;v.x=(e+n*Math.cos(l))*Math.cos(b),v.y=(e+n*Math.cos(l))*Math.sin(b),v.z=n*Math.sin(l),s.push(v.x,v.y,v.z),T.x=e*Math.cos(b),T.y=e*Math.sin(b),E.subVectors(v,T).normalize(),d.push(E.x,E.y,E.z),p.push(A/r),p.push(g/i)}for(let g=1;g<=i;g++)for(let A=1;A<=r;A++){let b=(r+1)*g+A-1,l=(r+1)*(g-1)+A-1,c=(r+1)*(g-1)+A,x=(r+1)*g+A;a.push(b,l,x),a.push(l,c,x)}this.setIndex(a),this.setAttribute("position",new we(s,3)),this.setAttribute("normal",new we(d,3)),this.setAttribute("uv",new we(p,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new t(e.radius,e.tube,e.radialSegments,e.tubularSegments,e.arc)}};var Rr=class extends sr{constructor(e=1,n=1,i={}){super(),i=Object.assign({generateMipmaps:!1,internalFormat:null,minFilter:Rt,depthBuffer:!0,stencilBuffer:!1,resolveDepthBuffer:!0,resolveStencilBuffer:!0,depthTexture:null,samples:0,count:1,depth:1,multiview:!1},i),this.isRenderTarget=!0,this.width=e,this.height=n,this.depth=i.depth,this.scissor=new rt(0,0,e,n),this.scissorTest=!1,this.viewport=new rt(0,0,e,n);let r={width:e,height:n,depth:i.depth},o=new mt(r);this.textures=[];let a=i.count;for(let s=0;s<a;s++)this.textures[s]=o.clone(),this.textures[s].isRenderTargetTexture=!0,this.textures[s].renderTarget=this;this._setTextureOptions(i),this.depthBuffer=i.depthBuffer,this.stencilBuffer=i.stencilBuffer,this.resolveDepthBuffer=i.resolveDepthBuffer,this.resolveStencilBuffer=i.resolveStencilBuffer,this._depthTexture=null,this.depthTexture=i.depthTexture,this.samples=i.samples,this.multiview=i.multiview}_setTextureOptions(e={}){let n={minFilter:Rt,generateMipmaps:!1,flipY:!1,internalFormat:null};e.mapping!==void 0&&(n.mapping=e.mapping),e.wrapS!==void 0&&(n.wrapS=e.wrapS),e.wrapT!==void 0&&(n.wrapT=e.wrapT),e.wrapR!==void 0&&(n.wrapR=e.wrapR),e.magFilter!==void 0&&(n.magFilter=e.magFilter),e.minFilter!==void 0&&(n.minFilter=e.minFilter),e.format!==void 0&&(n.format=e.format),e.type!==void 0&&(n.type=e.type),e.anisotropy!==void 0&&(n.anisotropy=e.anisotropy),e.colorSpace!==void 0&&(n.colorSpace=e.colorSpace),e.flipY!==void 0&&(n.flipY=e.flipY),e.generateMipmaps!==void 0&&(n.generateMipmaps=e.generateMipmaps),e.internalFormat!==void 0&&(n.internalFormat=e.internalFormat);for(let i=0;i<this.textures.length;i++)this.textures[i].setValues(n)}get texture(){return this.textures[0]}set texture(e){this.textures[0]=e}set depthTexture(e){this._depthTexture!==null&&(this._depthTexture.renderTarget=null),e!==null&&(e.renderTarget=this),this._depthTexture=e}get depthTexture(){return this._depthTexture}setSize(e,n,i=1){if(this.width!==e||this.height!==n||this.depth!==i){this.width=e,this.height=n,this.depth=i;for(let r=0,o=this.textures.length;r<o;r++)this.textures[r].image.width=e,this.textures[r].image.height=n,this.textures[r].image.depth=i,this.textures[r].isArrayTexture=this.textures[r].image.depth>1;this.dispose()}this.viewport.set(0,0,e,n),this.scissor.set(0,0,e,n)}clone(){return new this.constructor().copy(this)}copy(e){this.width=e.width,this.height=e.height,this.depth=e.depth,this.scissor.copy(e.scissor),this.scissorTest=e.scissorTest,this.viewport.copy(e.viewport),this.textures.length=0;for(let n=0,i=e.textures.length;n<i;n++){this.textures[n]=e.textures[n].clone(),this.textures[n].isRenderTargetTexture=!0,this.textures[n].renderTarget=this;let r=Object.assign({},e.textures[n].image);this.textures[n].source=new lr(r)}return this.depthBuffer=e.depthBuffer,this.stencilBuffer=e.stencilBuffer,this.resolveDepthBuffer=e.resolveDepthBuffer,this.resolveStencilBuffer=e.resolveStencilBuffer,e.depthTexture!==null&&(this.depthTexture=e.depthTexture.clone()),this.samples=e.samples,this}dispose(){this.dispatchEvent({type:"dispose"})}};var Mt=class extends Rr{constructor(e=1,n=1,i={}){super(e,n,i),this.isWebGLRenderTarget=!0}};function Cr(){let t=null,e=!1,n=null,i=null;function r(o,a){n(o,a),i=t.requestAnimationFrame(r)}return{start:function(){e!==!0&&n!==null&&(i=t.requestAnimationFrame(r),e=!0)},stop:function(){t.cancelAnimationFrame(i),e=!1},setAnimationLoop:function(o){n=o},setContext:function(o){t=o}}}function $a(t){let e=new WeakMap;function n(s,d){let p=s.array,T=s.usage,v=p.byteLength,E=t.createBuffer();t.bindBuffer(d,E),t.bufferData(d,p,T),s.onUploadCallback();let g;if(p instanceof Float32Array)g=t.FLOAT;else if(typeof Float16Array<"u"&&p instanceof Float16Array)g=t.HALF_FLOAT;else if(p instanceof Uint16Array)s.isFloat16BufferAttribute?g=t.HALF_FLOAT:g=t.UNSIGNED_SHORT;else if(p instanceof Int16Array)g=t.SHORT;else if(p instanceof Uint32Array)g=t.UNSIGNED_INT;else if(p instanceof Int32Array)g=t.INT;else if(p instanceof Int8Array)g=t.BYTE;else if(p instanceof Uint8Array)g=t.UNSIGNED_BYTE;else if(p instanceof Uint8ClampedArray)g=t.UNSIGNED_BYTE;else throw new Error("THREE.WebGLAttributes: Unsupported buffer data format: "+p);return{buffer:E,type:g,bytesPerElement:p.BYTES_PER_ELEMENT,version:s.version,size:v}}function i(s,d,p){let T=d.array,v=d.updateRanges;if(t.bindBuffer(p,s),v.length===0)t.bufferSubData(p,0,T);else{v.sort((g,A)=>g.start-A.start);let E=0;for(let g=1;g<v.length;g++){let A=v[E],b=v[g];b.start<=A.start+A.count+1?A.count=Math.max(A.count,b.start+b.count-A.start):(++E,v[E]=b)}v.length=E+1;for(let g=0,A=v.length;g<A;g++){let b=v[g];t.bufferSubData(p,b.start*T.BYTES_PER_ELEMENT,T,b.start,b.count)}d.clearUpdateRanges()}d.onUploadCallback()}function r(s){return s.isInterleavedBufferAttribute&&(s=s.data),e.get(s)}function o(s){s.isInterleavedBufferAttribute&&(s=s.data);let d=e.get(s);d&&(t.deleteBuffer(d.buffer),e.delete(s))}function a(s,d){if(s.isInterleavedBufferAttribute&&(s=s.data),s.isGLBufferAttribute){let T=e.get(s);(!T||T.version<s.version)&&e.set(s,{buffer:s.buffer,type:s.type,bytesPerElement:s.elementSize,version:s.version});return}let p=e.get(s);if(p===void 0)e.set(s,n(s,d));else if(p.version<s.version){if(p.size!==s.array.byteLength)throw new Error("THREE.WebGLAttributes: The size of the buffer attribute's array buffer does not match the original size. Resizing buffer attributes is not supported.");i(p.buffer,s,d),p.version=s.version}}return{get:r,remove:o,update:a}}var Qa=`#ifdef USE_ALPHAHASH
if ( diffuseColor.a < getAlphaHashThreshold( vPosition ) ) discard;
#endif`;var ja=`#ifdef USE_ALPHAHASH
const float ALPHA_HASH_SCALE = 0.05;
float hash2D( vec2 value ) {
return fract( 1.0e4 * sin( 17.0 * value.x + 0.1 * value.y ) * ( 0.1 + abs( sin( 13.0 * value.y + value.x ) ) ) );
}
float hash3D( vec3 value ) {
return hash2D( vec2( hash2D( value.xy ), value.z ) );
}
float getAlphaHashThreshold( vec3 position ) {
float maxDeriv = max(
length( dFdx( position.xyz ) ),
length( dFdy( position.xyz ) )
);
float pixScale = 1.0 / ( ALPHA_HASH_SCALE * maxDeriv );
vec2 pixScales = vec2(
exp2( floor( log2( pixScale ) ) ),
exp2( ceil( log2( pixScale ) ) )
);
vec2 alpha = vec2(
hash3D( floor( pixScales.x * position.xyz ) ),
hash3D( floor( pixScales.y * position.xyz ) )
);
float lerpFactor = fract( log2( pixScale ) );
float x = ( 1.0 - lerpFactor ) * alpha.x + lerpFactor * alpha.y;
float a = min( lerpFactor, 1.0 - lerpFactor );
vec3 cases = vec3(
x * x / ( 2.0 * a * ( 1.0 - a ) ),
( x - 0.5 * a ) / ( 1.0 - a ),
1.0 - ( ( 1.0 - x ) * ( 1.0 - x ) / ( 2.0 * a * ( 1.0 - a ) ) )
);
float threshold = ( x < ( 1.0 - a ) )
? ( ( x < a ) ? cases.x : cases.y )
: cases.z;
return clamp( threshold , 1.0e-6, 1.0 );
}
#endif`;var es=`#ifdef USE_ALPHAMAP
diffuseColor.a *= texture2D( alphaMap, vAlphaMapUv ).g;
#endif`;var ts=`#ifdef USE_ALPHAMAP
uniform sampler2D alphaMap;
#endif`;var ns=`#ifdef USE_ALPHATEST
#ifdef ALPHA_TO_COVERAGE
diffuseColor.a = smoothstep( alphaTest, alphaTest + fwidth( diffuseColor.a ), diffuseColor.a );
if ( diffuseColor.a == 0.0 ) discard;
#else
if ( diffuseColor.a < alphaTest ) discard;
#endif
#endif`;var is=`#ifdef USE_ALPHATEST
uniform float alphaTest;
#endif`;var rs=`#ifdef USE_AOMAP
float ambientOcclusion = ( texture2D( aoMap, vAoMapUv ).r - 1.0 ) * aoMapIntensity + 1.0;
reflectedLight.indirectDiffuse *= ambientOcclusion;
#if defined( USE_CLEARCOAT ) 
clearcoatSpecularIndirect *= ambientOcclusion;
#endif
#if defined( USE_SHEEN ) 
sheenSpecularIndirect *= ambientOcclusion;
#endif
#if defined( USE_ENVMAP ) && defined( STANDARD )
float dotNV = saturate( dot( geometryNormal, geometryViewDir ) );
reflectedLight.indirectSpecular *= computeSpecularOcclusion( dotNV, ambientOcclusion, material.roughness );
#endif
#endif`;var os=`#ifdef USE_AOMAP
uniform sampler2D aoMap;
uniform float aoMapIntensity;
#endif`;var as=`#ifdef USE_BATCHING
#if ! defined( GL_ANGLE_multi_draw )
#define gl_DrawID _gl_DrawID
uniform int _gl_DrawID;
#endif
uniform highp sampler2D batchingTexture;
uniform highp usampler2D batchingIdTexture;
mat4 getBatchingMatrix( const in float i ) {
int size = textureSize( batchingTexture, 0 ).x;
int j = int( i ) * 4;
int x = j % size;
int y = j / size;
vec4 v1 = texelFetch( batchingTexture, ivec2( x, y ), 0 );
vec4 v2 = texelFetch( batchingTexture, ivec2( x + 1, y ), 0 );
vec4 v3 = texelFetch( batchingTexture, ivec2( x + 2, y ), 0 );
vec4 v4 = texelFetch( batchingTexture, ivec2( x + 3, y ), 0 );
return mat4( v1, v2, v3, v4 );
}
float getIndirectIndex( const in int i ) {
int size = textureSize( batchingIdTexture, 0 ).x;
int x = i % size;
int y = i / size;
return float( texelFetch( batchingIdTexture, ivec2( x, y ), 0 ).r );
}
#endif
#ifdef USE_BATCHING_COLOR
uniform sampler2D batchingColorTexture;
vec3 getBatchingColor( const in float i ) {
int size = textureSize( batchingColorTexture, 0 ).x;
int j = int( i );
int x = j % size;
int y = j / size;
return texelFetch( batchingColorTexture, ivec2( x, y ), 0 ).rgb;
}
#endif`;var ss=`#ifdef USE_BATCHING
mat4 batchingMatrix = getBatchingMatrix( getIndirectIndex( gl_DrawID ) );
#endif`;var cs=`vec3 transformed = vec3( position );
#ifdef USE_ALPHAHASH
vPosition = vec3( position );
#endif`;var ls=`vec3 objectNormal = vec3( normal );
#ifdef USE_TANGENT
vec3 objectTangent = vec3( tangent.xyz );
#endif`;var fs=`float G_BlinnPhong_Implicit( ) {
return 0.25;
}
float D_BlinnPhong( const in float shininess, const in float dotNH ) {
return RECIPROCAL_PI * ( shininess * 0.5 + 1.0 ) * pow( dotNH, shininess );
}
vec3 BRDF_BlinnPhong( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in vec3 specularColor, const in float shininess ) {
vec3 halfDir = normalize( lightDir + viewDir );
float dotNH = saturate( dot( normal, halfDir ) );
float dotVH = saturate( dot( viewDir, halfDir ) );
vec3 F = F_Schlick( specularColor, 1.0, dotVH );
float G = G_BlinnPhong_Implicit( );
float D = D_BlinnPhong( shininess, dotNH );
return F * ( G * D );
} // validated`;var us=`#ifdef USE_IRIDESCENCE
const mat3 XYZ_TO_REC709 = mat3(
3.2404542, -0.9692660,  0.0556434,
-1.5371385,  1.8760108, -0.2040259,
-0.4985314,  0.0415560,  1.0572252
);
vec3 Fresnel0ToIor( vec3 fresnel0 ) {
vec3 sqrtF0 = sqrt( fresnel0 );
return ( vec3( 1.0 ) + sqrtF0 ) / ( vec3( 1.0 ) - sqrtF0 );
}
vec3 IorToFresnel0( vec3 transmittedIor, float incidentIor ) {
return pow2( ( transmittedIor - vec3( incidentIor ) ) / ( transmittedIor + vec3( incidentIor ) ) );
}
float IorToFresnel0( float transmittedIor, float incidentIor ) {
return pow2( ( transmittedIor - incidentIor ) / ( transmittedIor + incidentIor ));
}
vec3 evalSensitivity( float OPD, vec3 shift ) {
float phase = 2.0 * PI * OPD * 1.0e-9;
vec3 val = vec3( 5.4856e-13, 4.4201e-13, 5.2481e-13 );
vec3 pos = vec3( 1.6810e+06, 1.7953e+06, 2.2084e+06 );
vec3 var = vec3( 4.3278e+09, 9.3046e+09, 6.6121e+09 );
vec3 xyz = val * sqrt( 2.0 * PI * var ) * cos( pos * phase + shift ) * exp( - pow2( phase ) * var );
xyz.x += 9.7470e-14 * sqrt( 2.0 * PI * 4.5282e+09 ) * cos( 2.2399e+06 * phase + shift[ 0 ] ) * exp( - 4.5282e+09 * pow2( phase ) );
xyz /= 1.0685e-7;
vec3 rgb = XYZ_TO_REC709 * xyz;
return rgb;
}
vec3 evalIridescence( float outsideIOR, float eta2, float cosTheta1, float thinFilmThickness, vec3 baseF0 ) {
vec3 I;
float iridescenceIOR = mix( outsideIOR, eta2, smoothstep( 0.0, 0.03, thinFilmThickness ) );
float sinTheta2Sq = pow2( outsideIOR / iridescenceIOR ) * ( 1.0 - pow2( cosTheta1 ) );
float cosTheta2Sq = 1.0 - sinTheta2Sq;
if ( cosTheta2Sq < 0.0 ) {
return vec3( 1.0 );
}
float cosTheta2 = sqrt( cosTheta2Sq );
float R0 = IorToFresnel0( iridescenceIOR, outsideIOR );
float R12 = F_Schlick( R0, 1.0, cosTheta1 );
float T121 = 1.0 - R12;
float phi12 = 0.0;
if ( iridescenceIOR < outsideIOR ) phi12 = PI;
float phi21 = PI - phi12;
vec3 baseIOR = Fresnel0ToIor( clamp( baseF0, 0.0, 0.9999 ) );
vec3 R1 = IorToFresnel0( baseIOR, iridescenceIOR );
vec3 R23 = F_Schlick( R1, 1.0, cosTheta2 );
vec3 phi23 = vec3( 0.0 );
if ( baseIOR[ 0 ] < iridescenceIOR ) phi23[ 0 ] = PI;
if ( baseIOR[ 1 ] < iridescenceIOR ) phi23[ 1 ] = PI;
if ( baseIOR[ 2 ] < iridescenceIOR ) phi23[ 2 ] = PI;
float OPD = 2.0 * iridescenceIOR * thinFilmThickness * cosTheta2;
vec3 phi = vec3( phi21 ) + phi23;
vec3 R123 = clamp( R12 * R23, 1e-5, 0.9999 );
vec3 r123 = sqrt( R123 );
vec3 Rs = pow2( T121 ) * R23 / ( vec3( 1.0 ) - R123 );
vec3 C0 = R12 + Rs;
I = C0;
vec3 Cm = Rs - T121;
for ( int m = 1; m <= 2; ++ m ) {
Cm *= r123;
vec3 Sm = 2.0 * evalSensitivity( float( m ) * OPD, float( m ) * phi );
I += Cm * Sm;
}
return max( I, vec3( 0.0 ) );
}
#endif`;var ds=`#ifdef USE_BUMPMAP
uniform sampler2D bumpMap;
uniform float bumpScale;
vec2 dHdxy_fwd() {
vec2 dSTdx = dFdx( vBumpMapUv );
vec2 dSTdy = dFdy( vBumpMapUv );
float Hll = bumpScale * texture2D( bumpMap, vBumpMapUv ).x;
float dBx = bumpScale * texture2D( bumpMap, vBumpMapUv + dSTdx ).x - Hll;
float dBy = bumpScale * texture2D( bumpMap, vBumpMapUv + dSTdy ).x - Hll;
return vec2( dBx, dBy );
}
vec3 perturbNormalArb( vec3 surf_pos, vec3 surf_norm, vec2 dHdxy, float faceDirection ) {
vec3 vSigmaX = normalize( dFdx( surf_pos.xyz ) );
vec3 vSigmaY = normalize( dFdy( surf_pos.xyz ) );
vec3 vN = surf_norm;
vec3 R1 = cross( vSigmaY, vN );
vec3 R2 = cross( vN, vSigmaX );
float fDet = dot( vSigmaX, R1 ) * faceDirection;
vec3 vGrad = sign( fDet ) * ( dHdxy.x * R1 + dHdxy.y * R2 );
return normalize( abs( fDet ) * surf_norm - vGrad );
}
#endif`;var ps=`#if NUM_CLIPPING_PLANES > 0
vec4 plane;
#ifdef ALPHA_TO_COVERAGE
float distanceToPlane, distanceGradient;
float clipOpacity = 1.0;
#pragma unroll_loop_start
for ( int i = 0; i < UNION_CLIPPING_PLANES; i ++ ) {
plane = clippingPlanes[ i ];
distanceToPlane = - dot( vClipPosition, plane.xyz ) + plane.w;
distanceGradient = fwidth( distanceToPlane ) / 2.0;
clipOpacity *= smoothstep( - distanceGradient, distanceGradient, distanceToPlane );
if ( clipOpacity == 0.0 ) discard;
}
#pragma unroll_loop_end
#if UNION_CLIPPING_PLANES < NUM_CLIPPING_PLANES
float unionClipOpacity = 1.0;
#pragma unroll_loop_start
for ( int i = UNION_CLIPPING_PLANES; i < NUM_CLIPPING_PLANES; i ++ ) {
plane = clippingPlanes[ i ];
distanceToPlane = - dot( vClipPosition, plane.xyz ) + plane.w;
distanceGradient = fwidth( distanceToPlane ) / 2.0;
unionClipOpacity *= 1.0 - smoothstep( - distanceGradient, distanceGradient, distanceToPlane );
}
#pragma unroll_loop_end
clipOpacity *= 1.0 - unionClipOpacity;
#endif
diffuseColor.a *= clipOpacity;
if ( diffuseColor.a == 0.0 ) discard;
#else
#pragma unroll_loop_start
for ( int i = 0; i < UNION_CLIPPING_PLANES; i ++ ) {
plane = clippingPlanes[ i ];
if ( dot( vClipPosition, plane.xyz ) > plane.w ) discard;
}
#pragma unroll_loop_end
#if UNION_CLIPPING_PLANES < NUM_CLIPPING_PLANES
bool clipped = true;
#pragma unroll_loop_start
for ( int i = UNION_CLIPPING_PLANES; i < NUM_CLIPPING_PLANES; i ++ ) {
plane = clippingPlanes[ i ];
clipped = ( dot( vClipPosition, plane.xyz ) > plane.w ) && clipped;
}
#pragma unroll_loop_end
if ( clipped ) discard;
#endif
#endif
#endif`;var hs=`#if NUM_CLIPPING_PLANES > 0
varying vec3 vClipPosition;
uniform vec4 clippingPlanes[ NUM_CLIPPING_PLANES ];
#endif`;var ms=`#if NUM_CLIPPING_PLANES > 0
varying vec3 vClipPosition;
#endif`;var _s=`#if NUM_CLIPPING_PLANES > 0
vClipPosition = - mvPosition.xyz;
#endif`;var gs=`#if defined( USE_COLOR_ALPHA )
diffuseColor *= vColor;
#elif defined( USE_COLOR )
diffuseColor.rgb *= vColor;
#endif`;var vs=`#if defined( USE_COLOR_ALPHA )
varying vec4 vColor;
#elif defined( USE_COLOR )
varying vec3 vColor;
#endif`;var xs=`#if defined( USE_COLOR_ALPHA )
varying vec4 vColor;
#elif defined( USE_COLOR ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
varying vec3 vColor;
#endif`;var Ss=`#if defined( USE_COLOR_ALPHA )
vColor = vec4( 1.0 );
#elif defined( USE_COLOR ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
vColor = vec3( 1.0 );
#endif
#ifdef USE_COLOR
vColor *= color;
#endif
#ifdef USE_INSTANCING_COLOR
vColor.xyz *= instanceColor.xyz;
#endif
#ifdef USE_BATCHING_COLOR
vec3 batchingColor = getBatchingColor( getIndirectIndex( gl_DrawID ) );
vColor.xyz *= batchingColor.xyz;
#endif`;var Es=`#define PI 3.141592653589793
#define PI2 6.283185307179586
#define PI_HALF 1.5707963267948966
#define RECIPROCAL_PI 0.3183098861837907
#define RECIPROCAL_PI2 0.15915494309189535
#define EPSILON 1e-6
#ifndef saturate
#define saturate( a ) clamp( a, 0.0, 1.0 )
#endif
#define whiteComplement( a ) ( 1.0 - saturate( a ) )
float pow2( const in float x ) { return x*x; }
vec3 pow2( const in vec3 x ) { return x*x; }
float pow3( const in float x ) { return x*x*x; }
float pow4( const in float x ) { float x2 = x*x; return x2*x2; }
float max3( const in vec3 v ) { return max( max( v.x, v.y ), v.z ); }
float average( const in vec3 v ) { return dot( v, vec3( 0.3333333 ) ); }
highp float rand( const in vec2 uv ) {
const highp float a = 12.9898, b = 78.233, c = 43758.5453;
highp float dt = dot( uv.xy, vec2( a,b ) ), sn = mod( dt, PI );
return fract( sin( sn ) * c );
}
#ifdef HIGH_PRECISION
float precisionSafeLength( vec3 v ) { return length( v ); }
#else
float precisionSafeLength( vec3 v ) {
float maxComponent = max3( abs( v ) );
return length( v / maxComponent ) * maxComponent;
}
#endif
struct IncidentLight {
vec3 color;
vec3 direction;
bool visible;
};
struct ReflectedLight {
vec3 directDiffuse;
vec3 directSpecular;
vec3 indirectDiffuse;
vec3 indirectSpecular;
};
#ifdef USE_ALPHAHASH
varying vec3 vPosition;
#endif
vec3 transformDirection( in vec3 dir, in mat4 matrix ) {
return normalize( ( matrix * vec4( dir, 0.0 ) ).xyz );
}
vec3 inverseTransformDirection( in vec3 dir, in mat4 matrix ) {
return normalize( ( vec4( dir, 0.0 ) * matrix ).xyz );
}
mat3 transposeMat3( const in mat3 m ) {
mat3 tmp;
tmp[ 0 ] = vec3( m[ 0 ].x, m[ 1 ].x, m[ 2 ].x );
tmp[ 1 ] = vec3( m[ 0 ].y, m[ 1 ].y, m[ 2 ].y );
tmp[ 2 ] = vec3( m[ 0 ].z, m[ 1 ].z, m[ 2 ].z );
return tmp;
}
bool isPerspectiveMatrix( mat4 m ) {
return m[ 2 ][ 3 ] == - 1.0;
}
vec2 equirectUv( in vec3 dir ) {
float u = atan( dir.z, dir.x ) * RECIPROCAL_PI2 + 0.5;
float v = asin( clamp( dir.y, - 1.0, 1.0 ) ) * RECIPROCAL_PI + 0.5;
return vec2( u, v );
}
vec3 BRDF_Lambert( const in vec3 diffuseColor ) {
return RECIPROCAL_PI * diffuseColor;
}
vec3 F_Schlick( const in vec3 f0, const in float f90, const in float dotVH ) {
float fresnel = exp2( ( - 5.55473 * dotVH - 6.98316 ) * dotVH );
return f0 * ( 1.0 - fresnel ) + ( f90 * fresnel );
}
float F_Schlick( const in float f0, const in float f90, const in float dotVH ) {
float fresnel = exp2( ( - 5.55473 * dotVH - 6.98316 ) * dotVH );
return f0 * ( 1.0 - fresnel ) + ( f90 * fresnel );
} // validated`;var Ms=`#ifdef ENVMAP_TYPE_CUBE_UV
#define cubeUV_minMipLevel 4.0
#define cubeUV_minTileSize 16.0
float getFace( vec3 direction ) {
vec3 absDirection = abs( direction );
float face = - 1.0;
if ( absDirection.x > absDirection.z ) {
if ( absDirection.x > absDirection.y )
face = direction.x > 0.0 ? 0.0 : 3.0;
else
face = direction.y > 0.0 ? 1.0 : 4.0;
} else {
if ( absDirection.z > absDirection.y )
face = direction.z > 0.0 ? 2.0 : 5.0;
else
face = direction.y > 0.0 ? 1.0 : 4.0;
}
return face;
}
vec2 getUV( vec3 direction, float face ) {
vec2 uv;
if ( face == 0.0 ) {
uv = vec2( direction.z, direction.y ) / abs( direction.x );
} else if ( face == 1.0 ) {
uv = vec2( - direction.x, - direction.z ) / abs( direction.y );
} else if ( face == 2.0 ) {
uv = vec2( - direction.x, direction.y ) / abs( direction.z );
} else if ( face == 3.0 ) {
uv = vec2( - direction.z, direction.y ) / abs( direction.x );
} else if ( face == 4.0 ) {
uv = vec2( - direction.x, direction.z ) / abs( direction.y );
} else {
uv = vec2( direction.x, direction.y ) / abs( direction.z );
}
return 0.5 * ( uv + 1.0 );
}
vec3 bilinearCubeUV( sampler2D envMap, vec3 direction, float mipInt ) {
float face = getFace( direction );
float filterInt = max( cubeUV_minMipLevel - mipInt, 0.0 );
mipInt = max( mipInt, cubeUV_minMipLevel );
float faceSize = exp2( mipInt );
highp vec2 uv = getUV( direction, face ) * ( faceSize - 2.0 ) + 1.0;
if ( face > 2.0 ) {
uv.y += faceSize;
face -= 3.0;
}
uv.x += face * faceSize;
uv.x += filterInt * 3.0 * cubeUV_minTileSize;
uv.y += 4.0 * ( exp2( CUBEUV_MAX_MIP ) - faceSize );
uv.x *= CUBEUV_TEXEL_WIDTH;
uv.y *= CUBEUV_TEXEL_HEIGHT;
#ifdef texture2DGradEXT
return texture2DGradEXT( envMap, uv, vec2( 0.0 ), vec2( 0.0 ) ).rgb;
#else
return texture2D( envMap, uv ).rgb;
#endif
}
#define cubeUV_r0 1.0
#define cubeUV_m0 - 2.0
#define cubeUV_r1 0.8
#define cubeUV_m1 - 1.0
#define cubeUV_r4 0.4
#define cubeUV_m4 2.0
#define cubeUV_r5 0.305
#define cubeUV_m5 3.0
#define cubeUV_r6 0.21
#define cubeUV_m6 4.0
float roughnessToMip( float roughness ) {
float mip = 0.0;
if ( roughness >= cubeUV_r1 ) {
mip = ( cubeUV_r0 - roughness ) * ( cubeUV_m1 - cubeUV_m0 ) / ( cubeUV_r0 - cubeUV_r1 ) + cubeUV_m0;
} else if ( roughness >= cubeUV_r4 ) {
mip = ( cubeUV_r1 - roughness ) * ( cubeUV_m4 - cubeUV_m1 ) / ( cubeUV_r1 - cubeUV_r4 ) + cubeUV_m1;
} else if ( roughness >= cubeUV_r5 ) {
mip = ( cubeUV_r4 - roughness ) * ( cubeUV_m5 - cubeUV_m4 ) / ( cubeUV_r4 - cubeUV_r5 ) + cubeUV_m4;
} else if ( roughness >= cubeUV_r6 ) {
mip = ( cubeUV_r5 - roughness ) * ( cubeUV_m6 - cubeUV_m5 ) / ( cubeUV_r5 - cubeUV_r6 ) + cubeUV_m5;
} else {
mip = - 2.0 * log2( 1.16 * roughness );
}
return mip;
}
vec4 textureCubeUV( sampler2D envMap, vec3 sampleDir, float roughness ) {
float mip = clamp( roughnessToMip( roughness ), cubeUV_m0, CUBEUV_MAX_MIP );
float mipF = fract( mip );
float mipInt = floor( mip );
vec3 color0 = bilinearCubeUV( envMap, sampleDir, mipInt );
if ( mipF == 0.0 ) {
return vec4( color0, 1.0 );
} else {
vec3 color1 = bilinearCubeUV( envMap, sampleDir, mipInt + 1.0 );
return vec4( mix( color0, color1, mipF ), 1.0 );
}
}
#endif`;var Ts=`vec3 transformedNormal = objectNormal;
#ifdef USE_TANGENT
vec3 transformedTangent = objectTangent;
#endif
#ifdef USE_BATCHING
mat3 bm = mat3( batchingMatrix );
transformedNormal /= vec3( dot( bm[ 0 ], bm[ 0 ] ), dot( bm[ 1 ], bm[ 1 ] ), dot( bm[ 2 ], bm[ 2 ] ) );
transformedNormal = bm * transformedNormal;
#ifdef USE_TANGENT
transformedTangent = bm * transformedTangent;
#endif
#endif
#ifdef USE_INSTANCING
mat3 im = mat3( instanceMatrix );
transformedNormal /= vec3( dot( im[ 0 ], im[ 0 ] ), dot( im[ 1 ], im[ 1 ] ), dot( im[ 2 ], im[ 2 ] ) );
transformedNormal = im * transformedNormal;
#ifdef USE_TANGENT
transformedTangent = im * transformedTangent;
#endif
#endif
transformedNormal = normalMatrix * transformedNormal;
#ifdef FLIP_SIDED
transformedNormal = - transformedNormal;
#endif
#ifdef USE_TANGENT
transformedTangent = ( modelViewMatrix * vec4( transformedTangent, 0.0 ) ).xyz;
#ifdef FLIP_SIDED
transformedTangent = - transformedTangent;
#endif
#endif`;var As=`#ifdef USE_DISPLACEMENTMAP
uniform sampler2D displacementMap;
uniform float displacementScale;
uniform float displacementBias;
#endif`;var Rs=`#ifdef USE_DISPLACEMENTMAP
transformed += normalize( objectNormal ) * ( texture2D( displacementMap, vDisplacementMapUv ).x * displacementScale + displacementBias );
#endif`;var Cs=`#ifdef USE_EMISSIVEMAP
vec4 emissiveColor = texture2D( emissiveMap, vEmissiveMapUv );
#ifdef DECODE_VIDEO_TEXTURE_EMISSIVE
emissiveColor = sRGBTransferEOTF( emissiveColor );
#endif
totalEmissiveRadiance *= emissiveColor.rgb;
#endif`;var bs=`#ifdef USE_EMISSIVEMAP
uniform sampler2D emissiveMap;
#endif`;var ys="gl_FragColor = linearToOutputTexel( gl_FragColor );";var Ps=`vec4 LinearTransferOETF( in vec4 value ) {
return value;
}
vec4 sRGBTransferEOTF( in vec4 value ) {
return vec4( mix( pow( value.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), value.rgb * 0.0773993808, vec3( lessThanEqual( value.rgb, vec3( 0.04045 ) ) ) ), value.a );
}
vec4 sRGBTransferOETF( in vec4 value ) {
return vec4( mix( pow( value.rgb, vec3( 0.41666 ) ) * 1.055 - vec3( 0.055 ), value.rgb * 12.92, vec3( lessThanEqual( value.rgb, vec3( 0.0031308 ) ) ) ), value.a );
}`;var Ls=`#ifdef USE_ENVMAP
#ifdef ENV_WORLDPOS
vec3 cameraToFrag;
if ( isOrthographic ) {
cameraToFrag = normalize( vec3( - viewMatrix[ 0 ][ 2 ], - viewMatrix[ 1 ][ 2 ], - viewMatrix[ 2 ][ 2 ] ) );
} else {
cameraToFrag = normalize( vWorldPosition - cameraPosition );
}
vec3 worldNormal = inverseTransformDirection( normal, viewMatrix );
#ifdef ENVMAP_MODE_REFLECTION
vec3 reflectVec = reflect( cameraToFrag, worldNormal );
#else
vec3 reflectVec = refract( cameraToFrag, worldNormal, refractionRatio );
#endif
#else
vec3 reflectVec = vReflect;
#endif
#ifdef ENVMAP_TYPE_CUBE
vec4 envColor = textureCube( envMap, envMapRotation * vec3( flipEnvMap * reflectVec.x, reflectVec.yz ) );
#else
vec4 envColor = vec4( 0.0 );
#endif
#ifdef ENVMAP_BLENDING_MULTIPLY
outgoingLight = mix( outgoingLight, outgoingLight * envColor.xyz, specularStrength * reflectivity );
#elif defined( ENVMAP_BLENDING_MIX )
outgoingLight = mix( outgoingLight, envColor.xyz, specularStrength * reflectivity );
#elif defined( ENVMAP_BLENDING_ADD )
outgoingLight += envColor.xyz * specularStrength * reflectivity;
#endif
#endif`;var ws=`#ifdef USE_ENVMAP
uniform float envMapIntensity;
uniform float flipEnvMap;
uniform mat3 envMapRotation;
#ifdef ENVMAP_TYPE_CUBE
uniform samplerCube envMap;
#else
uniform sampler2D envMap;
#endif
#endif`;var Us=`#ifdef USE_ENVMAP
uniform float reflectivity;
#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
#define ENV_WORLDPOS
#endif
#ifdef ENV_WORLDPOS
varying vec3 vWorldPosition;
uniform float refractionRatio;
#else
varying vec3 vReflect;
#endif
#endif`;var Ds=`#ifdef USE_ENVMAP
#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
#define ENV_WORLDPOS
#endif
#ifdef ENV_WORLDPOS
varying vec3 vWorldPosition;
#else
varying vec3 vReflect;
uniform float refractionRatio;
#endif
#endif`;var Is=`#ifdef USE_ENVMAP
#ifdef ENV_WORLDPOS
vWorldPosition = worldPosition.xyz;
#else
vec3 cameraToVertex;
if ( isOrthographic ) {
cameraToVertex = normalize( vec3( - viewMatrix[ 0 ][ 2 ], - viewMatrix[ 1 ][ 2 ], - viewMatrix[ 2 ][ 2 ] ) );
} else {
cameraToVertex = normalize( worldPosition.xyz - cameraPosition );
}
vec3 worldNormal = inverseTransformDirection( transformedNormal, viewMatrix );
#ifdef ENVMAP_MODE_REFLECTION
vReflect = reflect( cameraToVertex, worldNormal );
#else
vReflect = refract( cameraToVertex, worldNormal, refractionRatio );
#endif
#endif
#endif`;var Ns=`#ifdef USE_FOG
vFogDepth = - mvPosition.z;
#endif`;var Fs=`#ifdef USE_FOG
varying float vFogDepth;
#endif`;var Os=`#ifdef USE_FOG
#ifdef FOG_EXP2
float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
#else
float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
#endif
gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
#endif`;var Bs=`#ifdef USE_FOG
uniform vec3 fogColor;
varying float vFogDepth;
#ifdef FOG_EXP2
uniform float fogDensity;
#else
uniform float fogNear;
uniform float fogFar;
#endif
#endif`;var Gs=`#ifdef USE_GRADIENTMAP
uniform sampler2D gradientMap;
#endif
vec3 getGradientIrradiance( vec3 normal, vec3 lightDirection ) {
float dotNL = dot( normal, lightDirection );
vec2 coord = vec2( dotNL * 0.5 + 0.5, 0.0 );
#ifdef USE_GRADIENTMAP
return vec3( texture2D( gradientMap, coord ).r );
#else
vec2 fw = fwidth( coord ) * 0.5;
return mix( vec3( 0.7 ), vec3( 1.0 ), smoothstep( 0.7 - fw.x, 0.7 + fw.x, coord.x ) );
#endif
}`;var Hs=`#ifdef USE_LIGHTMAP
uniform sampler2D lightMap;
uniform float lightMapIntensity;
#endif`;var Vs=`LambertMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularStrength = specularStrength;`;var zs=`varying vec3 vViewPosition;
struct LambertMaterial {
vec3 diffuseColor;
float specularStrength;
};
void RE_Direct_Lambert( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
vec3 irradiance = dotNL * directLight.color;
reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Lambert( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_Lambert
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Lambert`;var ks=`uniform bool receiveShadow;
uniform vec3 ambientLightColor;
#if defined( USE_LIGHT_PROBES )
uniform vec3 lightProbe[ 9 ];
#endif
vec3 shGetIrradianceAt( in vec3 normal, in vec3 shCoefficients[ 9 ] ) {
float x = normal.x, y = normal.y, z = normal.z;
vec3 result = shCoefficients[ 0 ] * 0.886227;
result += shCoefficients[ 1 ] * 2.0 * 0.511664 * y;
result += shCoefficients[ 2 ] * 2.0 * 0.511664 * z;
result += shCoefficients[ 3 ] * 2.0 * 0.511664 * x;
result += shCoefficients[ 4 ] * 2.0 * 0.429043 * x * y;
result += shCoefficients[ 5 ] * 2.0 * 0.429043 * y * z;
result += shCoefficients[ 6 ] * ( 0.743125 * z * z - 0.247708 );
result += shCoefficients[ 7 ] * 2.0 * 0.429043 * x * z;
result += shCoefficients[ 8 ] * 0.429043 * ( x * x - y * y );
return result;
}
vec3 getLightProbeIrradiance( const in vec3 lightProbe[ 9 ], const in vec3 normal ) {
vec3 worldNormal = inverseTransformDirection( normal, viewMatrix );
vec3 irradiance = shGetIrradianceAt( worldNormal, lightProbe );
return irradiance;
}
vec3 getAmbientLightIrradiance( const in vec3 ambientLightColor ) {
vec3 irradiance = ambientLightColor;
return irradiance;
}
float getDistanceAttenuation( const in float lightDistance, const in float cutoffDistance, const in float decayExponent ) {
float distanceFalloff = 1.0 / max( pow( lightDistance, decayExponent ), 0.01 );
if ( cutoffDistance > 0.0 ) {
distanceFalloff *= pow2( saturate( 1.0 - pow4( lightDistance / cutoffDistance ) ) );
}
return distanceFalloff;
}
float getSpotAttenuation( const in float coneCosine, const in float penumbraCosine, const in float angleCosine ) {
return smoothstep( coneCosine, penumbraCosine, angleCosine );
}
#if NUM_DIR_LIGHTS > 0
struct DirectionalLight {
vec3 direction;
vec3 color;
};
uniform DirectionalLight directionalLights[ NUM_DIR_LIGHTS ];
void getDirectionalLightInfo( const in DirectionalLight directionalLight, out IncidentLight light ) {
light.color = directionalLight.color;
light.direction = directionalLight.direction;
light.visible = true;
}
#endif
#if NUM_POINT_LIGHTS > 0
struct PointLight {
vec3 position;
vec3 color;
float distance;
float decay;
};
uniform PointLight pointLights[ NUM_POINT_LIGHTS ];
void getPointLightInfo( const in PointLight pointLight, const in vec3 geometryPosition, out IncidentLight light ) {
vec3 lVector = pointLight.position - geometryPosition;
light.direction = normalize( lVector );
float lightDistance = length( lVector );
light.color = pointLight.color;
light.color *= getDistanceAttenuation( lightDistance, pointLight.distance, pointLight.decay );
light.visible = ( light.color != vec3( 0.0 ) );
}
#endif
#if NUM_SPOT_LIGHTS > 0
struct SpotLight {
vec3 position;
vec3 direction;
vec3 color;
float distance;
float decay;
float coneCos;
float penumbraCos;
};
uniform SpotLight spotLights[ NUM_SPOT_LIGHTS ];
void getSpotLightInfo( const in SpotLight spotLight, const in vec3 geometryPosition, out IncidentLight light ) {
vec3 lVector = spotLight.position - geometryPosition;
light.direction = normalize( lVector );
float angleCos = dot( light.direction, spotLight.direction );
float spotAttenuation = getSpotAttenuation( spotLight.coneCos, spotLight.penumbraCos, angleCos );
if ( spotAttenuation > 0.0 ) {
float lightDistance = length( lVector );
light.color = spotLight.color * spotAttenuation;
light.color *= getDistanceAttenuation( lightDistance, spotLight.distance, spotLight.decay );
light.visible = ( light.color != vec3( 0.0 ) );
} else {
light.color = vec3( 0.0 );
light.visible = false;
}
}
#endif
#if NUM_RECT_AREA_LIGHTS > 0
struct RectAreaLight {
vec3 color;
vec3 position;
vec3 halfWidth;
vec3 halfHeight;
};
uniform sampler2D ltc_1;
uniform sampler2D ltc_2;
uniform RectAreaLight rectAreaLights[ NUM_RECT_AREA_LIGHTS ];
#endif
#if NUM_HEMI_LIGHTS > 0
struct HemisphereLight {
vec3 direction;
vec3 skyColor;
vec3 groundColor;
};
uniform HemisphereLight hemisphereLights[ NUM_HEMI_LIGHTS ];
vec3 getHemisphereLightIrradiance( const in HemisphereLight hemiLight, const in vec3 normal ) {
float dotNL = dot( normal, hemiLight.direction );
float hemiDiffuseWeight = 0.5 * dotNL + 0.5;
vec3 irradiance = mix( hemiLight.groundColor, hemiLight.skyColor, hemiDiffuseWeight );
return irradiance;
}
#endif`;var Ws=`#ifdef USE_ENVMAP
vec3 getIBLIrradiance( const in vec3 normal ) {
#ifdef ENVMAP_TYPE_CUBE_UV
vec3 worldNormal = inverseTransformDirection( normal, viewMatrix );
vec4 envMapColor = textureCubeUV( envMap, envMapRotation * worldNormal, 1.0 );
return PI * envMapColor.rgb * envMapIntensity;
#else
return vec3( 0.0 );
#endif
}
vec3 getIBLRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness ) {
#ifdef ENVMAP_TYPE_CUBE_UV
vec3 reflectVec = reflect( - viewDir, normal );
reflectVec = normalize( mix( reflectVec, normal, roughness * roughness) );
reflectVec = inverseTransformDirection( reflectVec, viewMatrix );
vec4 envMapColor = textureCubeUV( envMap, envMapRotation * reflectVec, roughness );
return envMapColor.rgb * envMapIntensity;
#else
return vec3( 0.0 );
#endif
}
#ifdef USE_ANISOTROPY
vec3 getIBLAnisotropyRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness, const in vec3 bitangent, const in float anisotropy ) {
#ifdef ENVMAP_TYPE_CUBE_UV
vec3 bentNormal = cross( bitangent, viewDir );
bentNormal = normalize( cross( bentNormal, bitangent ) );
bentNormal = normalize( mix( bentNormal, normal, pow2( pow2( 1.0 - anisotropy * ( 1.0 - roughness ) ) ) ) );
return getIBLRadiance( viewDir, bentNormal, roughness );
#else
return vec3( 0.0 );
#endif
}
#endif
#endif`;var Xs=`ToonMaterial material;
material.diffuseColor = diffuseColor.rgb;`;var Ys=`varying vec3 vViewPosition;
struct ToonMaterial {
vec3 diffuseColor;
};
void RE_Direct_Toon( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
vec3 irradiance = getGradientIrradiance( geometryNormal, directLight.direction ) * directLight.color;
reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Toon( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_Toon
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Toon`;var qs=`BlinnPhongMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularColor = specular;
material.specularShininess = shininess;
material.specularStrength = specularStrength;`;var Ks=`varying vec3 vViewPosition;
struct BlinnPhongMaterial {
vec3 diffuseColor;
vec3 specularColor;
float specularShininess;
float specularStrength;
};
void RE_Direct_BlinnPhong( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in BlinnPhongMaterial material, inout ReflectedLight reflectedLight ) {
float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
vec3 irradiance = dotNL * directLight.color;
reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
reflectedLight.directSpecular += irradiance * BRDF_BlinnPhong( directLight.direction, geometryViewDir, geometryNormal, material.specularColor, material.specularShininess ) * material.specularStrength;
}
void RE_IndirectDiffuse_BlinnPhong( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in BlinnPhongMaterial material, inout ReflectedLight reflectedLight ) {
reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_BlinnPhong
#define RE_IndirectDiffuse		RE_IndirectDiffuse_BlinnPhong`;var Zs=`PhysicalMaterial material;
material.diffuseColor = diffuseColor.rgb * ( 1.0 - metalnessFactor );
vec3 dxy = max( abs( dFdx( nonPerturbedNormal ) ), abs( dFdy( nonPerturbedNormal ) ) );
float geometryRoughness = max( max( dxy.x, dxy.y ), dxy.z );
material.roughness = max( roughnessFactor, 0.0525 );
material.roughness += geometryRoughness;
material.roughness = min( material.roughness, 1.0 );
#ifdef IOR
material.ior = ior;
#ifdef USE_SPECULAR
float specularIntensityFactor = specularIntensity;
vec3 specularColorFactor = specularColor;
#ifdef USE_SPECULAR_COLORMAP
specularColorFactor *= texture2D( specularColorMap, vSpecularColorMapUv ).rgb;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
specularIntensityFactor *= texture2D( specularIntensityMap, vSpecularIntensityMapUv ).a;
#endif
material.specularF90 = mix( specularIntensityFactor, 1.0, metalnessFactor );
#else
float specularIntensityFactor = 1.0;
vec3 specularColorFactor = vec3( 1.0 );
material.specularF90 = 1.0;
#endif
material.specularColor = mix( min( pow2( ( material.ior - 1.0 ) / ( material.ior + 1.0 ) ) * specularColorFactor, vec3( 1.0 ) ) * specularIntensityFactor, diffuseColor.rgb, metalnessFactor );
#else
material.specularColor = mix( vec3( 0.04 ), diffuseColor.rgb, metalnessFactor );
material.specularF90 = 1.0;
#endif
#ifdef USE_CLEARCOAT
material.clearcoat = clearcoat;
material.clearcoatRoughness = clearcoatRoughness;
material.clearcoatF0 = vec3( 0.04 );
material.clearcoatF90 = 1.0;
#ifdef USE_CLEARCOATMAP
material.clearcoat *= texture2D( clearcoatMap, vClearcoatMapUv ).x;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
material.clearcoatRoughness *= texture2D( clearcoatRoughnessMap, vClearcoatRoughnessMapUv ).y;
#endif
material.clearcoat = saturate( material.clearcoat );
material.clearcoatRoughness = max( material.clearcoatRoughness, 0.0525 );
material.clearcoatRoughness += geometryRoughness;
material.clearcoatRoughness = min( material.clearcoatRoughness, 1.0 );
#endif
#ifdef USE_DISPERSION
material.dispersion = dispersion;
#endif
#ifdef USE_IRIDESCENCE
material.iridescence = iridescence;
material.iridescenceIOR = iridescenceIOR;
#ifdef USE_IRIDESCENCEMAP
material.iridescence *= texture2D( iridescenceMap, vIridescenceMapUv ).r;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
material.iridescenceThickness = (iridescenceThicknessMaximum - iridescenceThicknessMinimum) * texture2D( iridescenceThicknessMap, vIridescenceThicknessMapUv ).g + iridescenceThicknessMinimum;
#else
material.iridescenceThickness = iridescenceThicknessMaximum;
#endif
#endif
#ifdef USE_SHEEN
material.sheenColor = sheenColor;
#ifdef USE_SHEEN_COLORMAP
material.sheenColor *= texture2D( sheenColorMap, vSheenColorMapUv ).rgb;
#endif
material.sheenRoughness = clamp( sheenRoughness, 0.07, 1.0 );
#ifdef USE_SHEEN_ROUGHNESSMAP
material.sheenRoughness *= texture2D( sheenRoughnessMap, vSheenRoughnessMapUv ).a;
#endif
#endif
#ifdef USE_ANISOTROPY
#ifdef USE_ANISOTROPYMAP
mat2 anisotropyMat = mat2( anisotropyVector.x, anisotropyVector.y, - anisotropyVector.y, anisotropyVector.x );
vec3 anisotropyPolar = texture2D( anisotropyMap, vAnisotropyMapUv ).rgb;
vec2 anisotropyV = anisotropyMat * normalize( 2.0 * anisotropyPolar.rg - vec2( 1.0 ) ) * anisotropyPolar.b;
#else
vec2 anisotropyV = anisotropyVector;
#endif
material.anisotropy = length( anisotropyV );
if( material.anisotropy == 0.0 ) {
anisotropyV = vec2( 1.0, 0.0 );
} else {
anisotropyV /= material.anisotropy;
material.anisotropy = saturate( material.anisotropy );
}
material.alphaT = mix( pow2( material.roughness ), 1.0, pow2( material.anisotropy ) );
material.anisotropyT = tbn[ 0 ] * anisotropyV.x + tbn[ 1 ] * anisotropyV.y;
material.anisotropyB = tbn[ 1 ] * anisotropyV.x - tbn[ 0 ] * anisotropyV.y;
#endif`;var Js=`struct PhysicalMaterial {
vec3 diffuseColor;
float roughness;
vec3 specularColor;
float specularF90;
float dispersion;
#ifdef USE_CLEARCOAT
float clearcoat;
float clearcoatRoughness;
vec3 clearcoatF0;
float clearcoatF90;
#endif
#ifdef USE_IRIDESCENCE
float iridescence;
float iridescenceIOR;
float iridescenceThickness;
vec3 iridescenceFresnel;
vec3 iridescenceF0;
#endif
#ifdef USE_SHEEN
vec3 sheenColor;
float sheenRoughness;
#endif
#ifdef IOR
float ior;
#endif
#ifdef USE_TRANSMISSION
float transmission;
float transmissionAlpha;
float thickness;
float attenuationDistance;
vec3 attenuationColor;
#endif
#ifdef USE_ANISOTROPY
float anisotropy;
float alphaT;
vec3 anisotropyT;
vec3 anisotropyB;
#endif
};
vec3 clearcoatSpecularDirect = vec3( 0.0 );
vec3 clearcoatSpecularIndirect = vec3( 0.0 );
vec3 sheenSpecularDirect = vec3( 0.0 );
vec3 sheenSpecularIndirect = vec3(0.0 );
vec3 Schlick_to_F0( const in vec3 f, const in float f90, const in float dotVH ) {
float x = clamp( 1.0 - dotVH, 0.0, 1.0 );
float x2 = x * x;
float x5 = clamp( x * x2 * x2, 0.0, 0.9999 );
return ( f - vec3( f90 ) * x5 ) / ( 1.0 - x5 );
}
float V_GGX_SmithCorrelated( const in float alpha, const in float dotNL, const in float dotNV ) {
float a2 = pow2( alpha );
float gv = dotNL * sqrt( a2 + ( 1.0 - a2 ) * pow2( dotNV ) );
float gl = dotNV * sqrt( a2 + ( 1.0 - a2 ) * pow2( dotNL ) );
return 0.5 / max( gv + gl, EPSILON );
}
float D_GGX( const in float alpha, const in float dotNH ) {
float a2 = pow2( alpha );
float denom = pow2( dotNH ) * ( a2 - 1.0 ) + 1.0;
return RECIPROCAL_PI * a2 / pow2( denom );
}
#ifdef USE_ANISOTROPY
float V_GGX_SmithCorrelated_Anisotropic( const in float alphaT, const in float alphaB, const in float dotTV, const in float dotBV, const in float dotTL, const in float dotBL, const in float dotNV, const in float dotNL ) {
float gv = dotNL * length( vec3( alphaT * dotTV, alphaB * dotBV, dotNV ) );
float gl = dotNV * length( vec3( alphaT * dotTL, alphaB * dotBL, dotNL ) );
float v = 0.5 / ( gv + gl );
return saturate(v);
}
float D_GGX_Anisotropic( const in float alphaT, const in float alphaB, const in float dotNH, const in float dotTH, const in float dotBH ) {
float a2 = alphaT * alphaB;
highp vec3 v = vec3( alphaB * dotTH, alphaT * dotBH, a2 * dotNH );
highp float v2 = dot( v, v );
float w2 = a2 / v2;
return RECIPROCAL_PI * a2 * pow2 ( w2 );
}
#endif
#ifdef USE_CLEARCOAT
vec3 BRDF_GGX_Clearcoat( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material) {
vec3 f0 = material.clearcoatF0;
float f90 = material.clearcoatF90;
float roughness = material.clearcoatRoughness;
float alpha = pow2( roughness );
vec3 halfDir = normalize( lightDir + viewDir );
float dotNL = saturate( dot( normal, lightDir ) );
float dotNV = saturate( dot( normal, viewDir ) );
float dotNH = saturate( dot( normal, halfDir ) );
float dotVH = saturate( dot( viewDir, halfDir ) );
vec3 F = F_Schlick( f0, f90, dotVH );
float V = V_GGX_SmithCorrelated( alpha, dotNL, dotNV );
float D = D_GGX( alpha, dotNH );
return F * ( V * D );
}
#endif
vec3 BRDF_GGX( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material ) {
vec3 f0 = material.specularColor;
float f90 = material.specularF90;
float roughness = material.roughness;
float alpha = pow2( roughness );
vec3 halfDir = normalize( lightDir + viewDir );
float dotNL = saturate( dot( normal, lightDir ) );
float dotNV = saturate( dot( normal, viewDir ) );
float dotNH = saturate( dot( normal, halfDir ) );
float dotVH = saturate( dot( viewDir, halfDir ) );
vec3 F = F_Schlick( f0, f90, dotVH );
#ifdef USE_IRIDESCENCE
F = mix( F, material.iridescenceFresnel, material.iridescence );
#endif
#ifdef USE_ANISOTROPY
float dotTL = dot( material.anisotropyT, lightDir );
float dotTV = dot( material.anisotropyT, viewDir );
float dotTH = dot( material.anisotropyT, halfDir );
float dotBL = dot( material.anisotropyB, lightDir );
float dotBV = dot( material.anisotropyB, viewDir );
float dotBH = dot( material.anisotropyB, halfDir );
float V = V_GGX_SmithCorrelated_Anisotropic( material.alphaT, alpha, dotTV, dotBV, dotTL, dotBL, dotNV, dotNL );
float D = D_GGX_Anisotropic( material.alphaT, alpha, dotNH, dotTH, dotBH );
#else
float V = V_GGX_SmithCorrelated( alpha, dotNL, dotNV );
float D = D_GGX( alpha, dotNH );
#endif
return F * ( V * D );
}
vec2 LTC_Uv( const in vec3 N, const in vec3 V, const in float roughness ) {
const float LUT_SIZE = 64.0;
const float LUT_SCALE = ( LUT_SIZE - 1.0 ) / LUT_SIZE;
const float LUT_BIAS = 0.5 / LUT_SIZE;
float dotNV = saturate( dot( N, V ) );
vec2 uv = vec2( roughness, sqrt( 1.0 - dotNV ) );
uv = uv * LUT_SCALE + LUT_BIAS;
return uv;
}
float LTC_ClippedSphereFormFactor( const in vec3 f ) {
float l = length( f );
return max( ( l * l + f.z ) / ( l + 1.0 ), 0.0 );
}
vec3 LTC_EdgeVectorFormFactor( const in vec3 v1, const in vec3 v2 ) {
float x = dot( v1, v2 );
float y = abs( x );
float a = 0.8543985 + ( 0.4965155 + 0.0145206 * y ) * y;
float b = 3.4175940 + ( 4.1616724 + y ) * y;
float v = a / b;
float theta_sintheta = ( x > 0.0 ) ? v : 0.5 * inversesqrt( max( 1.0 - x * x, 1e-7 ) ) - v;
return cross( v1, v2 ) * theta_sintheta;
}
vec3 LTC_Evaluate( const in vec3 N, const in vec3 V, const in vec3 P, const in mat3 mInv, const in vec3 rectCoords[ 4 ] ) {
vec3 v1 = rectCoords[ 1 ] - rectCoords[ 0 ];
vec3 v2 = rectCoords[ 3 ] - rectCoords[ 0 ];
vec3 lightNormal = cross( v1, v2 );
if( dot( lightNormal, P - rectCoords[ 0 ] ) < 0.0 ) return vec3( 0.0 );
vec3 T1, T2;
T1 = normalize( V - N * dot( V, N ) );
T2 = - cross( N, T1 );
mat3 mat = mInv * transposeMat3( mat3( T1, T2, N ) );
vec3 coords[ 4 ];
coords[ 0 ] = mat * ( rectCoords[ 0 ] - P );
coords[ 1 ] = mat * ( rectCoords[ 1 ] - P );
coords[ 2 ] = mat * ( rectCoords[ 2 ] - P );
coords[ 3 ] = mat * ( rectCoords[ 3 ] - P );
coords[ 0 ] = normalize( coords[ 0 ] );
coords[ 1 ] = normalize( coords[ 1 ] );
coords[ 2 ] = normalize( coords[ 2 ] );
coords[ 3 ] = normalize( coords[ 3 ] );
vec3 vectorFormFactor = vec3( 0.0 );
vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 0 ], coords[ 1 ] );
vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 1 ], coords[ 2 ] );
vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 2 ], coords[ 3 ] );
vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 3 ], coords[ 0 ] );
float result = LTC_ClippedSphereFormFactor( vectorFormFactor );
return vec3( result );
}
#if defined( USE_SHEEN )
float D_Charlie( float roughness, float dotNH ) {
float alpha = pow2( roughness );
float invAlpha = 1.0 / alpha;
float cos2h = dotNH * dotNH;
float sin2h = max( 1.0 - cos2h, 0.0078125 );
return ( 2.0 + invAlpha ) * pow( sin2h, invAlpha * 0.5 ) / ( 2.0 * PI );
}
float V_Neubelt( float dotNV, float dotNL ) {
return saturate( 1.0 / ( 4.0 * ( dotNL + dotNV - dotNL * dotNV ) ) );
}
vec3 BRDF_Sheen( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, vec3 sheenColor, const in float sheenRoughness ) {
vec3 halfDir = normalize( lightDir + viewDir );
float dotNL = saturate( dot( normal, lightDir ) );
float dotNV = saturate( dot( normal, viewDir ) );
float dotNH = saturate( dot( normal, halfDir ) );
float D = D_Charlie( sheenRoughness, dotNH );
float V = V_Neubelt( dotNV, dotNL );
return sheenColor * ( D * V );
}
#endif
float IBLSheenBRDF( const in vec3 normal, const in vec3 viewDir, const in float roughness ) {
float dotNV = saturate( dot( normal, viewDir ) );
float r2 = roughness * roughness;
float a = roughness < 0.25 ? -339.2 * r2 + 161.4 * roughness - 25.9 : -8.48 * r2 + 14.3 * roughness - 9.95;
float b = roughness < 0.25 ? 44.0 * r2 - 23.7 * roughness + 3.26 : 1.97 * r2 - 3.27 * roughness + 0.72;
float DG = exp( a * dotNV + b ) + ( roughness < 0.25 ? 0.0 : 0.1 * ( roughness - 0.25 ) );
return saturate( DG * RECIPROCAL_PI );
}
vec2 DFGApprox( const in vec3 normal, const in vec3 viewDir, const in float roughness ) {
float dotNV = saturate( dot( normal, viewDir ) );
const vec4 c0 = vec4( - 1, - 0.0275, - 0.572, 0.022 );
const vec4 c1 = vec4( 1, 0.0425, 1.04, - 0.04 );
vec4 r = roughness * c0 + c1;
float a004 = min( r.x * r.x, exp2( - 9.28 * dotNV ) ) * r.x + r.y;
vec2 fab = vec2( - 1.04, 1.04 ) * a004 + r.zw;
return fab;
}
vec3 EnvironmentBRDF( const in vec3 normal, const in vec3 viewDir, const in vec3 specularColor, const in float specularF90, const in float roughness ) {
vec2 fab = DFGApprox( normal, viewDir, roughness );
return specularColor * fab.x + specularF90 * fab.y;
}
#ifdef USE_IRIDESCENCE
void computeMultiscatteringIridescence( const in vec3 normal, const in vec3 viewDir, const in vec3 specularColor, const in float specularF90, const in float iridescence, const in vec3 iridescenceF0, const in float roughness, inout vec3 singleScatter, inout vec3 multiScatter ) {
#else
void computeMultiscattering( const in vec3 normal, const in vec3 viewDir, const in vec3 specularColor, const in float specularF90, const in float roughness, inout vec3 singleScatter, inout vec3 multiScatter ) {
#endif
vec2 fab = DFGApprox( normal, viewDir, roughness );
#ifdef USE_IRIDESCENCE
vec3 Fr = mix( specularColor, iridescenceF0, iridescence );
#else
vec3 Fr = specularColor;
#endif
vec3 FssEss = Fr * fab.x + specularF90 * fab.y;
float Ess = fab.x + fab.y;
float Ems = 1.0 - Ess;
vec3 Favg = Fr + ( 1.0 - Fr ) * 0.047619;
vec3 Fms = FssEss * Favg / ( 1.0 - Ems * Favg );
singleScatter += FssEss;
multiScatter += Fms * Ems;
}
#if NUM_RECT_AREA_LIGHTS > 0
void RE_Direct_RectArea_Physical( const in RectAreaLight rectAreaLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
vec3 normal = geometryNormal;
vec3 viewDir = geometryViewDir;
vec3 position = geometryPosition;
vec3 lightPos = rectAreaLight.position;
vec3 halfWidth = rectAreaLight.halfWidth;
vec3 halfHeight = rectAreaLight.halfHeight;
vec3 lightColor = rectAreaLight.color;
float roughness = material.roughness;
vec3 rectCoords[ 4 ];
rectCoords[ 0 ] = lightPos + halfWidth - halfHeight;
rectCoords[ 1 ] = lightPos - halfWidth - halfHeight;
rectCoords[ 2 ] = lightPos - halfWidth + halfHeight;
rectCoords[ 3 ] = lightPos + halfWidth + halfHeight;
vec2 uv = LTC_Uv( normal, viewDir, roughness );
vec4 t1 = texture2D( ltc_1, uv );
vec4 t2 = texture2D( ltc_2, uv );
mat3 mInv = mat3(
vec3( t1.x, 0, t1.y ),
vec3(    0, 1,    0 ),
vec3( t1.z, 0, t1.w )
);
vec3 fresnel = ( material.specularColor * t2.x + ( vec3( 1.0 ) - material.specularColor ) * t2.y );
reflectedLight.directSpecular += lightColor * fresnel * LTC_Evaluate( normal, viewDir, position, mInv, rectCoords );
reflectedLight.directDiffuse += lightColor * material.diffuseColor * LTC_Evaluate( normal, viewDir, position, mat3( 1.0 ), rectCoords );
}
#endif
void RE_Direct_Physical( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
vec3 irradiance = dotNL * directLight.color;
#ifdef USE_CLEARCOAT
float dotNLcc = saturate( dot( geometryClearcoatNormal, directLight.direction ) );
vec3 ccIrradiance = dotNLcc * directLight.color;
clearcoatSpecularDirect += ccIrradiance * BRDF_GGX_Clearcoat( directLight.direction, geometryViewDir, geometryClearcoatNormal, material );
#endif
#ifdef USE_SHEEN
sheenSpecularDirect += irradiance * BRDF_Sheen( directLight.direction, geometryViewDir, geometryNormal, material.sheenColor, material.sheenRoughness );
#endif
reflectedLight.directSpecular += irradiance * BRDF_GGX( directLight.direction, geometryViewDir, geometryNormal, material );
reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Physical( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectSpecular_Physical( const in vec3 radiance, const in vec3 irradiance, const in vec3 clearcoatRadiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight) {
#ifdef USE_CLEARCOAT
clearcoatSpecularIndirect += clearcoatRadiance * EnvironmentBRDF( geometryClearcoatNormal, geometryViewDir, material.clearcoatF0, material.clearcoatF90, material.clearcoatRoughness );
#endif
#ifdef USE_SHEEN
sheenSpecularIndirect += irradiance * material.sheenColor * IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
#endif
vec3 singleScattering = vec3( 0.0 );
vec3 multiScattering = vec3( 0.0 );
vec3 cosineWeightedIrradiance = irradiance * RECIPROCAL_PI;
#ifdef USE_IRIDESCENCE
computeMultiscatteringIridescence( geometryNormal, geometryViewDir, material.specularColor, material.specularF90, material.iridescence, material.iridescenceFresnel, material.roughness, singleScattering, multiScattering );
#else
computeMultiscattering( geometryNormal, geometryViewDir, material.specularColor, material.specularF90, material.roughness, singleScattering, multiScattering );
#endif
vec3 totalScattering = singleScattering + multiScattering;
vec3 diffuse = material.diffuseColor * ( 1.0 - max( max( totalScattering.r, totalScattering.g ), totalScattering.b ) );
reflectedLight.indirectSpecular += radiance * singleScattering;
reflectedLight.indirectSpecular += multiScattering * cosineWeightedIrradiance;
reflectedLight.indirectDiffuse += diffuse * cosineWeightedIrradiance;
}
#define RE_Direct				RE_Direct_Physical
#define RE_Direct_RectArea		RE_Direct_RectArea_Physical
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Physical
#define RE_IndirectSpecular		RE_IndirectSpecular_Physical
float computeSpecularOcclusion( const in float dotNV, const in float ambientOcclusion, const in float roughness ) {
return saturate( pow( dotNV + ambientOcclusion, exp2( - 16.0 * roughness - 1.0 ) ) - 1.0 + ambientOcclusion );
}`;var $s=`
vec3 geometryPosition = - vViewPosition;
vec3 geometryNormal = normal;
vec3 geometryViewDir = ( isOrthographic ) ? vec3( 0, 0, 1 ) : normalize( vViewPosition );
vec3 geometryClearcoatNormal = vec3( 0.0 );
#ifdef USE_CLEARCOAT
geometryClearcoatNormal = clearcoatNormal;
#endif
#ifdef USE_IRIDESCENCE
float dotNVi = saturate( dot( normal, geometryViewDir ) );
if ( material.iridescenceThickness == 0.0 ) {
material.iridescence = 0.0;
} else {
material.iridescence = saturate( material.iridescence );
}
if ( material.iridescence > 0.0 ) {
material.iridescenceFresnel = evalIridescence( 1.0, material.iridescenceIOR, dotNVi, material.iridescenceThickness, material.specularColor );
material.iridescenceF0 = Schlick_to_F0( material.iridescenceFresnel, 1.0, dotNVi );
}
#endif
IncidentLight directLight;
#if ( NUM_POINT_LIGHTS > 0 ) && defined( RE_Direct )
PointLight pointLight;
#if defined( USE_SHADOWMAP ) && NUM_POINT_LIGHT_SHADOWS > 0
PointLightShadow pointLightShadow;
#endif
#pragma unroll_loop_start
for ( int i = 0; i < NUM_POINT_LIGHTS; i ++ ) {
pointLight = pointLights[ i ];
getPointLightInfo( pointLight, geometryPosition, directLight );
#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_POINT_LIGHT_SHADOWS )
pointLightShadow = pointLightShadows[ i ];
directLight.color *= ( directLight.visible && receiveShadow ) ? getPointShadow( pointShadowMap[ i ], pointLightShadow.shadowMapSize, pointLightShadow.shadowIntensity, pointLightShadow.shadowBias, pointLightShadow.shadowRadius, vPointShadowCoord[ i ], pointLightShadow.shadowCameraNear, pointLightShadow.shadowCameraFar ) : 1.0;
#endif
RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
}
#pragma unroll_loop_end
#endif
#if ( NUM_SPOT_LIGHTS > 0 ) && defined( RE_Direct )
SpotLight spotLight;
vec4 spotColor;
vec3 spotLightCoord;
bool inSpotLightMap;
#if defined( USE_SHADOWMAP ) && NUM_SPOT_LIGHT_SHADOWS > 0
SpotLightShadow spotLightShadow;
#endif
#pragma unroll_loop_start
for ( int i = 0; i < NUM_SPOT_LIGHTS; i ++ ) {
spotLight = spotLights[ i ];
getSpotLightInfo( spotLight, geometryPosition, directLight );
#if ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
#define SPOT_LIGHT_MAP_INDEX UNROLLED_LOOP_INDEX
#elif ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
#define SPOT_LIGHT_MAP_INDEX NUM_SPOT_LIGHT_MAPS
#else
#define SPOT_LIGHT_MAP_INDEX ( UNROLLED_LOOP_INDEX - NUM_SPOT_LIGHT_SHADOWS + NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
#endif
#if ( SPOT_LIGHT_MAP_INDEX < NUM_SPOT_LIGHT_MAPS )
spotLightCoord = vSpotLightCoord[ i ].xyz / vSpotLightCoord[ i ].w;
inSpotLightMap = all( lessThan( abs( spotLightCoord * 2. - 1. ), vec3( 1.0 ) ) );
spotColor = texture2D( spotLightMap[ SPOT_LIGHT_MAP_INDEX ], spotLightCoord.xy );
directLight.color = inSpotLightMap ? directLight.color * spotColor.rgb : directLight.color;
#endif
#undef SPOT_LIGHT_MAP_INDEX
#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
spotLightShadow = spotLightShadows[ i ];
directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( spotShadowMap[ i ], spotLightShadow.shadowMapSize, spotLightShadow.shadowIntensity, spotLightShadow.shadowBias, spotLightShadow.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;
#endif
RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
}
#pragma unroll_loop_end
#endif
#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )
DirectionalLight directionalLight;
#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
DirectionalLightShadow directionalLightShadow;
#endif
#pragma unroll_loop_start
for ( int i = 0; i < NUM_DIR_LIGHTS; i ++ ) {
directionalLight = directionalLights[ i ];
getDirectionalLightInfo( directionalLight, directLight );
#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_DIR_LIGHT_SHADOWS )
directionalLightShadow = directionalLightShadows[ i ];
directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
#endif
RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
}
#pragma unroll_loop_end
#endif
#if ( NUM_RECT_AREA_LIGHTS > 0 ) && defined( RE_Direct_RectArea )
RectAreaLight rectAreaLight;
#pragma unroll_loop_start
for ( int i = 0; i < NUM_RECT_AREA_LIGHTS; i ++ ) {
rectAreaLight = rectAreaLights[ i ];
RE_Direct_RectArea( rectAreaLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
}
#pragma unroll_loop_end
#endif
#if defined( RE_IndirectDiffuse )
vec3 iblIrradiance = vec3( 0.0 );
vec3 irradiance = getAmbientLightIrradiance( ambientLightColor );
#if defined( USE_LIGHT_PROBES )
irradiance += getLightProbeIrradiance( lightProbe, geometryNormal );
#endif
#if ( NUM_HEMI_LIGHTS > 0 )
#pragma unroll_loop_start
for ( int i = 0; i < NUM_HEMI_LIGHTS; i ++ ) {
irradiance += getHemisphereLightIrradiance( hemisphereLights[ i ], geometryNormal );
}
#pragma unroll_loop_end
#endif
#endif
#if defined( RE_IndirectSpecular )
vec3 radiance = vec3( 0.0 );
vec3 clearcoatRadiance = vec3( 0.0 );
#endif`;var Qs=`#if defined( RE_IndirectDiffuse )
#ifdef USE_LIGHTMAP
vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );
vec3 lightMapIrradiance = lightMapTexel.rgb * lightMapIntensity;
irradiance += lightMapIrradiance;
#endif
#if defined( USE_ENVMAP ) && defined( STANDARD ) && defined( ENVMAP_TYPE_CUBE_UV )
iblIrradiance += getIBLIrradiance( geometryNormal );
#endif
#endif
#if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
#ifdef USE_ANISOTROPY
radiance += getIBLAnisotropyRadiance( geometryViewDir, geometryNormal, material.roughness, material.anisotropyB, material.anisotropy );
#else
radiance += getIBLRadiance( geometryViewDir, geometryNormal, material.roughness );
#endif
#ifdef USE_CLEARCOAT
clearcoatRadiance += getIBLRadiance( geometryViewDir, geometryClearcoatNormal, material.clearcoatRoughness );
#endif
#endif`;var js=`#if defined( RE_IndirectDiffuse )
RE_IndirectDiffuse( irradiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif
#if defined( RE_IndirectSpecular )
RE_IndirectSpecular( radiance, iblIrradiance, clearcoatRadiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif`;var ec=`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
gl_FragDepth = vIsPerspective == 0.0 ? gl_FragCoord.z : log2( vFragDepth ) * logDepthBufFC * 0.5;
#endif`;var tc=`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
uniform float logDepthBufFC;
varying float vFragDepth;
varying float vIsPerspective;
#endif`;var nc=`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
varying float vFragDepth;
varying float vIsPerspective;
#endif`;var ic=`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
vFragDepth = 1.0 + gl_Position.w;
vIsPerspective = float( isPerspectiveMatrix( projectionMatrix ) );
#endif`;var rc=`#ifdef USE_MAP
vec4 sampledDiffuseColor = texture2D( map, vMapUv );
#ifdef DECODE_VIDEO_TEXTURE
sampledDiffuseColor = sRGBTransferEOTF( sampledDiffuseColor );
#endif
diffuseColor *= sampledDiffuseColor;
#endif`;var oc=`#ifdef USE_MAP
uniform sampler2D map;
#endif`;var ac=`#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
#if defined( USE_POINTS_UV )
vec2 uv = vUv;
#else
vec2 uv = ( uvTransform * vec3( gl_PointCoord.x, 1.0 - gl_PointCoord.y, 1 ) ).xy;
#endif
#endif
#ifdef USE_MAP
diffuseColor *= texture2D( map, uv );
#endif
#ifdef USE_ALPHAMAP
diffuseColor.a *= texture2D( alphaMap, uv ).g;
#endif`;var sc=`#if defined( USE_POINTS_UV )
varying vec2 vUv;
#else
#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
uniform mat3 uvTransform;
#endif
#endif
#ifdef USE_MAP
uniform sampler2D map;
#endif
#ifdef USE_ALPHAMAP
uniform sampler2D alphaMap;
#endif`;var cc=`float metalnessFactor = metalness;
#ifdef USE_METALNESSMAP
vec4 texelMetalness = texture2D( metalnessMap, vMetalnessMapUv );
metalnessFactor *= texelMetalness.b;
#endif`;var lc=`#ifdef USE_METALNESSMAP
uniform sampler2D metalnessMap;
#endif`;var fc=`#ifdef USE_INSTANCING_MORPH
float morphTargetInfluences[ MORPHTARGETS_COUNT ];
float morphTargetBaseInfluence = texelFetch( morphTexture, ivec2( 0, gl_InstanceID ), 0 ).r;
for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
morphTargetInfluences[i] =  texelFetch( morphTexture, ivec2( i + 1, gl_InstanceID ), 0 ).r;
}
#endif`;var uc=`#if defined( USE_MORPHCOLORS )
vColor *= morphTargetBaseInfluence;
for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
#if defined( USE_COLOR_ALPHA )
if ( morphTargetInfluences[ i ] != 0.0 ) vColor += getMorph( gl_VertexID, i, 2 ) * morphTargetInfluences[ i ];
#elif defined( USE_COLOR )
if ( morphTargetInfluences[ i ] != 0.0 ) vColor += getMorph( gl_VertexID, i, 2 ).rgb * morphTargetInfluences[ i ];
#endif
}
#endif`;var dc=`#ifdef USE_MORPHNORMALS
objectNormal *= morphTargetBaseInfluence;
for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
if ( morphTargetInfluences[ i ] != 0.0 ) objectNormal += getMorph( gl_VertexID, i, 1 ).xyz * morphTargetInfluences[ i ];
}
#endif`;var pc=`#ifdef USE_MORPHTARGETS
#ifndef USE_INSTANCING_MORPH
uniform float morphTargetBaseInfluence;
uniform float morphTargetInfluences[ MORPHTARGETS_COUNT ];
#endif
uniform sampler2DArray morphTargetsTexture;
uniform ivec2 morphTargetsTextureSize;
vec4 getMorph( const in int vertexIndex, const in int morphTargetIndex, const in int offset ) {
int texelIndex = vertexIndex * MORPHTARGETS_TEXTURE_STRIDE + offset;
int y = texelIndex / morphTargetsTextureSize.x;
int x = texelIndex - y * morphTargetsTextureSize.x;
ivec3 morphUV = ivec3( x, y, morphTargetIndex );
return texelFetch( morphTargetsTexture, morphUV, 0 );
}
#endif`;var hc=`#ifdef USE_MORPHTARGETS
transformed *= morphTargetBaseInfluence;
for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
if ( morphTargetInfluences[ i ] != 0.0 ) transformed += getMorph( gl_VertexID, i, 0 ).xyz * morphTargetInfluences[ i ];
}
#endif`;var mc=`float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;
#ifdef FLAT_SHADED
vec3 fdx = dFdx( vViewPosition );
vec3 fdy = dFdy( vViewPosition );
vec3 normal = normalize( cross( fdx, fdy ) );
#else
vec3 normal = normalize( vNormal );
#ifdef DOUBLE_SIDED
normal *= faceDirection;
#endif
#endif
#if defined( USE_NORMALMAP_TANGENTSPACE ) || defined( USE_CLEARCOAT_NORMALMAP ) || defined( USE_ANISOTROPY )
#ifdef USE_TANGENT
mat3 tbn = mat3( normalize( vTangent ), normalize( vBitangent ), normal );
#else
mat3 tbn = getTangentFrame( - vViewPosition, normal,
#if defined( USE_NORMALMAP )
vNormalMapUv
#elif defined( USE_CLEARCOAT_NORMALMAP )
vClearcoatNormalMapUv
#else
vUv
#endif
);
#endif
#if defined( DOUBLE_SIDED ) && ! defined( FLAT_SHADED )
tbn[0] *= faceDirection;
tbn[1] *= faceDirection;
#endif
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
#ifdef USE_TANGENT
mat3 tbn2 = mat3( normalize( vTangent ), normalize( vBitangent ), normal );
#else
mat3 tbn2 = getTangentFrame( - vViewPosition, normal, vClearcoatNormalMapUv );
#endif
#if defined( DOUBLE_SIDED ) && ! defined( FLAT_SHADED )
tbn2[0] *= faceDirection;
tbn2[1] *= faceDirection;
#endif
#endif
vec3 nonPerturbedNormal = normal;`;var _c=`#ifdef USE_NORMALMAP_OBJECTSPACE
normal = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
#ifdef FLIP_SIDED
normal = - normal;
#endif
#ifdef DOUBLE_SIDED
normal = normal * faceDirection;
#endif
normal = normalize( normalMatrix * normal );
#elif defined( USE_NORMALMAP_TANGENTSPACE )
vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
mapN.xy *= normalScale;
normal = normalize( tbn * mapN );
#elif defined( USE_BUMPMAP )
normal = perturbNormalArb( - vViewPosition, normal, dHdxy_fwd(), faceDirection );
#endif`;var gc=`#ifndef FLAT_SHADED
varying vec3 vNormal;
#ifdef USE_TANGENT
varying vec3 vTangent;
varying vec3 vBitangent;
#endif
#endif`;var vc=`#ifndef FLAT_SHADED
varying vec3 vNormal;
#ifdef USE_TANGENT
varying vec3 vTangent;
varying vec3 vBitangent;
#endif
#endif`;var xc=`#ifndef FLAT_SHADED
vNormal = normalize( transformedNormal );
#ifdef USE_TANGENT
vTangent = normalize( transformedTangent );
vBitangent = normalize( cross( vNormal, vTangent ) * tangent.w );
#endif
#endif`;var Sc=`#ifdef USE_NORMALMAP
uniform sampler2D normalMap;
uniform vec2 normalScale;
#endif
#ifdef USE_NORMALMAP_OBJECTSPACE
uniform mat3 normalMatrix;
#endif
#if ! defined ( USE_TANGENT ) && ( defined ( USE_NORMALMAP_TANGENTSPACE ) || defined ( USE_CLEARCOAT_NORMALMAP ) || defined( USE_ANISOTROPY ) )
mat3 getTangentFrame( vec3 eye_pos, vec3 surf_norm, vec2 uv ) {
vec3 q0 = dFdx( eye_pos.xyz );
vec3 q1 = dFdy( eye_pos.xyz );
vec2 st0 = dFdx( uv.st );
vec2 st1 = dFdy( uv.st );
vec3 N = surf_norm;
vec3 q1perp = cross( q1, N );
vec3 q0perp = cross( N, q0 );
vec3 T = q1perp * st0.x + q0perp * st1.x;
vec3 B = q1perp * st0.y + q0perp * st1.y;
float det = max( dot( T, T ), dot( B, B ) );
float scale = ( det == 0.0 ) ? 0.0 : inversesqrt( det );
return mat3( T * scale, B * scale, N );
}
#endif`;var Ec=`#ifdef USE_CLEARCOAT
vec3 clearcoatNormal = nonPerturbedNormal;
#endif`;var Mc=`#ifdef USE_CLEARCOAT_NORMALMAP
vec3 clearcoatMapN = texture2D( clearcoatNormalMap, vClearcoatNormalMapUv ).xyz * 2.0 - 1.0;
clearcoatMapN.xy *= clearcoatNormalScale;
clearcoatNormal = normalize( tbn2 * clearcoatMapN );
#endif`;var Tc=`#ifdef USE_CLEARCOATMAP
uniform sampler2D clearcoatMap;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
uniform sampler2D clearcoatNormalMap;
uniform vec2 clearcoatNormalScale;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
uniform sampler2D clearcoatRoughnessMap;
#endif`;var Ac=`#ifdef USE_IRIDESCENCEMAP
uniform sampler2D iridescenceMap;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
uniform sampler2D iridescenceThicknessMap;
#endif`;var Rc=`#ifdef OPAQUE
diffuseColor.a = 1.0;
#endif
#ifdef USE_TRANSMISSION
diffuseColor.a *= material.transmissionAlpha;
#endif
gl_FragColor = vec4( outgoingLight, diffuseColor.a );`;var Cc=`vec3 packNormalToRGB( const in vec3 normal ) {
return normalize( normal ) * 0.5 + 0.5;
}
vec3 unpackRGBToNormal( const in vec3 rgb ) {
return 2.0 * rgb.xyz - 1.0;
}
const float PackUpscale = 256. / 255.;
const float UnpackDownscale = 255. / 256.;
const float ShiftRight8 = 1. / 256.;
const float Inv255 = 1. / 255.;
const vec4 PackFactors = vec4( 1.0, 256.0, 256.0 * 256.0, 256.0 * 256.0 * 256.0 );
const vec2 UnpackFactors2 = vec2( UnpackDownscale, 1.0 / PackFactors.g );
const vec3 UnpackFactors3 = vec3( UnpackDownscale / PackFactors.rg, 1.0 / PackFactors.b );
const vec4 UnpackFactors4 = vec4( UnpackDownscale / PackFactors.rgb, 1.0 / PackFactors.a );
vec4 packDepthToRGBA( const in float v ) {
if( v <= 0.0 )
return vec4( 0., 0., 0., 0. );
if( v >= 1.0 )
return vec4( 1., 1., 1., 1. );
float vuf;
float af = modf( v * PackFactors.a, vuf );
float bf = modf( vuf * ShiftRight8, vuf );
float gf = modf( vuf * ShiftRight8, vuf );
return vec4( vuf * Inv255, gf * PackUpscale, bf * PackUpscale, af );
}
vec3 packDepthToRGB( const in float v ) {
if( v <= 0.0 )
return vec3( 0., 0., 0. );
if( v >= 1.0 )
return vec3( 1., 1., 1. );
float vuf;
float bf = modf( v * PackFactors.b, vuf );
float gf = modf( vuf * ShiftRight8, vuf );
return vec3( vuf * Inv255, gf * PackUpscale, bf );
}
vec2 packDepthToRG( const in float v ) {
if( v <= 0.0 )
return vec2( 0., 0. );
if( v >= 1.0 )
return vec2( 1., 1. );
float vuf;
float gf = modf( v * 256., vuf );
return vec2( vuf * Inv255, gf );
}
float unpackRGBAToDepth( const in vec4 v ) {
return dot( v, UnpackFactors4 );
}
float unpackRGBToDepth( const in vec3 v ) {
return dot( v, UnpackFactors3 );
}
float unpackRGToDepth( const in vec2 v ) {
return v.r * UnpackFactors2.r + v.g * UnpackFactors2.g;
}
vec4 pack2HalfToRGBA( const in vec2 v ) {
vec4 r = vec4( v.x, fract( v.x * 255.0 ), v.y, fract( v.y * 255.0 ) );
return vec4( r.x - r.y / 255.0, r.y, r.z - r.w / 255.0, r.w );
}
vec2 unpackRGBATo2Half( const in vec4 v ) {
return vec2( v.x + ( v.y / 255.0 ), v.z + ( v.w / 255.0 ) );
}
float viewZToOrthographicDepth( const in float viewZ, const in float near, const in float far ) {
return ( viewZ + near ) / ( near - far );
}
float orthographicDepthToViewZ( const in float depth, const in float near, const in float far ) {
return depth * ( near - far ) - near;
}
float viewZToPerspectiveDepth( const in float viewZ, const in float near, const in float far ) {
return ( ( near + viewZ ) * far ) / ( ( far - near ) * viewZ );
}
float perspectiveDepthToViewZ( const in float depth, const in float near, const in float far ) {
return ( near * far ) / ( ( far - near ) * depth - far );
}`;var bc=`#ifdef PREMULTIPLIED_ALPHA
gl_FragColor.rgb *= gl_FragColor.a;
#endif`;var yc=`vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_BATCHING
mvPosition = batchingMatrix * mvPosition;
#endif
#ifdef USE_INSTANCING
mvPosition = instanceMatrix * mvPosition;
#endif
mvPosition = modelViewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;`;var Pc=`#ifdef DITHERING
gl_FragColor.rgb = dithering( gl_FragColor.rgb );
#endif`;var Lc=`#ifdef DITHERING
vec3 dithering( vec3 color ) {
float grid_position = rand( gl_FragCoord.xy );
vec3 dither_shift_RGB = vec3( 0.25 / 255.0, -0.25 / 255.0, 0.25 / 255.0 );
dither_shift_RGB = mix( 2.0 * dither_shift_RGB, -2.0 * dither_shift_RGB, grid_position );
return color + dither_shift_RGB;
}
#endif`;var wc=`float roughnessFactor = roughness;
#ifdef USE_ROUGHNESSMAP
vec4 texelRoughness = texture2D( roughnessMap, vRoughnessMapUv );
roughnessFactor *= texelRoughness.g;
#endif`;var Uc=`#ifdef USE_ROUGHNESSMAP
uniform sampler2D roughnessMap;
#endif`;var Dc=`#if NUM_SPOT_LIGHT_COORDS > 0
varying vec4 vSpotLightCoord[ NUM_SPOT_LIGHT_COORDS ];
#endif
#if NUM_SPOT_LIGHT_MAPS > 0
uniform sampler2D spotLightMap[ NUM_SPOT_LIGHT_MAPS ];
#endif
#ifdef USE_SHADOWMAP
#if NUM_DIR_LIGHT_SHADOWS > 0
uniform sampler2D directionalShadowMap[ NUM_DIR_LIGHT_SHADOWS ];
varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];
struct DirectionalLightShadow {
float shadowIntensity;
float shadowBias;
float shadowNormalBias;
float shadowRadius;
vec2 shadowMapSize;
};
uniform DirectionalLightShadow directionalLightShadows[ NUM_DIR_LIGHT_SHADOWS ];
#endif
#if NUM_SPOT_LIGHT_SHADOWS > 0
uniform sampler2D spotShadowMap[ NUM_SPOT_LIGHT_SHADOWS ];
struct SpotLightShadow {
float shadowIntensity;
float shadowBias;
float shadowNormalBias;
float shadowRadius;
vec2 shadowMapSize;
};
uniform SpotLightShadow spotLightShadows[ NUM_SPOT_LIGHT_SHADOWS ];
#endif
#if NUM_POINT_LIGHT_SHADOWS > 0
uniform sampler2D pointShadowMap[ NUM_POINT_LIGHT_SHADOWS ];
varying vec4 vPointShadowCoord[ NUM_POINT_LIGHT_SHADOWS ];
struct PointLightShadow {
float shadowIntensity;
float shadowBias;
float shadowNormalBias;
float shadowRadius;
vec2 shadowMapSize;
float shadowCameraNear;
float shadowCameraFar;
};
uniform PointLightShadow pointLightShadows[ NUM_POINT_LIGHT_SHADOWS ];
#endif
float texture2DCompare( sampler2D depths, vec2 uv, float compare ) {
float depth = unpackRGBAToDepth( texture2D( depths, uv ) );
#ifdef USE_REVERSED_DEPTH_BUFFER
return step( depth, compare );
#else
return step( compare, depth );
#endif
}
vec2 texture2DDistribution( sampler2D shadow, vec2 uv ) {
return unpackRGBATo2Half( texture2D( shadow, uv ) );
}
float VSMShadow( sampler2D shadow, vec2 uv, float compare ) {
float occlusion = 1.0;
vec2 distribution = texture2DDistribution( shadow, uv );
#ifdef USE_REVERSED_DEPTH_BUFFER
float hard_shadow = step( distribution.x, compare );
#else
float hard_shadow = step( compare, distribution.x );
#endif
if ( hard_shadow != 1.0 ) {
float distance = compare - distribution.x;
float variance = max( 0.00000, distribution.y * distribution.y );
float softness_probability = variance / (variance + distance * distance );
softness_probability = clamp( ( softness_probability - 0.3 ) / ( 0.95 - 0.3 ), 0.0, 1.0 );
occlusion = clamp( max( hard_shadow, softness_probability ), 0.0, 1.0 );
}
return occlusion;
}
float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
float shadow = 1.0;
shadowCoord.xyz /= shadowCoord.w;
shadowCoord.z += shadowBias;
bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
if ( frustumTest ) {
#if defined( SHADOWMAP_TYPE_PCF )
vec2 texelSize = vec2( 1.0 ) / shadowMapSize;
float dx0 = - texelSize.x * shadowRadius;
float dy0 = - texelSize.y * shadowRadius;
float dx1 = + texelSize.x * shadowRadius;
float dy1 = + texelSize.y * shadowRadius;
float dx2 = dx0 / 2.0;
float dy2 = dy0 / 2.0;
float dx3 = dx1 / 2.0;
float dy3 = dy1 / 2.0;
shadow = (
texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx0, dy0 ), shadowCoord.z ) +
texture2DCompare( shadowMap, shadowCoord.xy + vec2( 0.0, dy0 ), shadowCoord.z ) +
texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx1, dy0 ), shadowCoord.z ) +
texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx2, dy2 ), shadowCoord.z ) +
texture2DCompare( shadowMap, shadowCoord.xy + vec2( 0.0, dy2 ), shadowCoord.z ) +
texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx3, dy2 ), shadowCoord.z ) +
texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx0, 0.0 ), shadowCoord.z ) +
texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx2, 0.0 ), shadowCoord.z ) +
texture2DCompare( shadowMap, shadowCoord.xy, shadowCoord.z ) +
texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx3, 0.0 ), shadowCoord.z ) +
texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx1, 0.0 ), shadowCoord.z ) +
texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx2, dy3 ), shadowCoord.z ) +
texture2DCompare( shadowMap, shadowCoord.xy + vec2( 0.0, dy3 ), shadowCoord.z ) +
texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx3, dy3 ), shadowCoord.z ) +
texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx0, dy1 ), shadowCoord.z ) +
texture2DCompare( shadowMap, shadowCoord.xy + vec2( 0.0, dy1 ), shadowCoord.z ) +
texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx1, dy1 ), shadowCoord.z )
) * ( 1.0 / 17.0 );
#elif defined( SHADOWMAP_TYPE_PCF_SOFT )
vec2 texelSize = vec2( 1.0 ) / shadowMapSize;
float dx = texelSize.x;
float dy = texelSize.y;
vec2 uv = shadowCoord.xy;
vec2 f = fract( uv * shadowMapSize + 0.5 );
uv -= f * texelSize;
shadow = (
texture2DCompare( shadowMap, uv, shadowCoord.z ) +
texture2DCompare( shadowMap, uv + vec2( dx, 0.0 ), shadowCoord.z ) +
texture2DCompare( shadowMap, uv + vec2( 0.0, dy ), shadowCoord.z ) +
texture2DCompare( shadowMap, uv + texelSize, shadowCoord.z ) +
mix( texture2DCompare( shadowMap, uv + vec2( -dx, 0.0 ), shadowCoord.z ),
texture2DCompare( shadowMap, uv + vec2( 2.0 * dx, 0.0 ), shadowCoord.z ),
f.x ) +
mix( texture2DCompare( shadowMap, uv + vec2( -dx, dy ), shadowCoord.z ),
texture2DCompare( shadowMap, uv + vec2( 2.0 * dx, dy ), shadowCoord.z ),
f.x ) +
mix( texture2DCompare( shadowMap, uv + vec2( 0.0, -dy ), shadowCoord.z ),
texture2DCompare( shadowMap, uv + vec2( 0.0, 2.0 * dy ), shadowCoord.z ),
f.y ) +
mix( texture2DCompare( shadowMap, uv + vec2( dx, -dy ), shadowCoord.z ),
texture2DCompare( shadowMap, uv + vec2( dx, 2.0 * dy ), shadowCoord.z ),
f.y ) +
mix( mix( texture2DCompare( shadowMap, uv + vec2( -dx, -dy ), shadowCoord.z ),
texture2DCompare( shadowMap, uv + vec2( 2.0 * dx, -dy ), shadowCoord.z ),
f.x ),
mix( texture2DCompare( shadowMap, uv + vec2( -dx, 2.0 * dy ), shadowCoord.z ),
texture2DCompare( shadowMap, uv + vec2( 2.0 * dx, 2.0 * dy ), shadowCoord.z ),
f.x ),
f.y )
) * ( 1.0 / 9.0 );
#elif defined( SHADOWMAP_TYPE_VSM )
shadow = VSMShadow( shadowMap, shadowCoord.xy, shadowCoord.z );
#else
shadow = texture2DCompare( shadowMap, shadowCoord.xy, shadowCoord.z );
#endif
}
return mix( 1.0, shadow, shadowIntensity );
}
vec2 cubeToUV( vec3 v, float texelSizeY ) {
vec3 absV = abs( v );
float scaleToCube = 1.0 / max( absV.x, max( absV.y, absV.z ) );
absV *= scaleToCube;
v *= scaleToCube * ( 1.0 - 2.0 * texelSizeY );
vec2 planar = v.xy;
float almostATexel = 1.5 * texelSizeY;
float almostOne = 1.0 - almostATexel;
if ( absV.z >= almostOne ) {
if ( v.z > 0.0 )
planar.x = 4.0 - v.x;
} else if ( absV.x >= almostOne ) {
float signX = sign( v.x );
planar.x = v.z * signX + 2.0 * signX;
} else if ( absV.y >= almostOne ) {
float signY = sign( v.y );
planar.x = v.x + 2.0 * signY + 2.0;
planar.y = v.z * signY - 2.0;
}
return vec2( 0.125, 0.25 ) * planar + vec2( 0.375, 0.75 );
}
float getPointShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord, float shadowCameraNear, float shadowCameraFar ) {
float shadow = 1.0;
vec3 lightToPosition = shadowCoord.xyz;
float lightToPositionLength = length( lightToPosition );
if ( lightToPositionLength - shadowCameraFar <= 0.0 && lightToPositionLength - shadowCameraNear >= 0.0 ) {
float dp = ( lightToPositionLength - shadowCameraNear ) / ( shadowCameraFar - shadowCameraNear );
dp += shadowBias;
vec3 bd3D = normalize( lightToPosition );
vec2 texelSize = vec2( 1.0 ) / ( shadowMapSize * vec2( 4.0, 2.0 ) );
#if defined( SHADOWMAP_TYPE_PCF ) || defined( SHADOWMAP_TYPE_PCF_SOFT ) || defined( SHADOWMAP_TYPE_VSM )
vec2 offset = vec2( - 1, 1 ) * shadowRadius * texelSize.y;
shadow = (
texture2DCompare( shadowMap, cubeToUV( bd3D + offset.xyy, texelSize.y ), dp ) +
texture2DCompare( shadowMap, cubeToUV( bd3D + offset.yyy, texelSize.y ), dp ) +
texture2DCompare( shadowMap, cubeToUV( bd3D + offset.xyx, texelSize.y ), dp ) +
texture2DCompare( shadowMap, cubeToUV( bd3D + offset.yyx, texelSize.y ), dp ) +
texture2DCompare( shadowMap, cubeToUV( bd3D, texelSize.y ), dp ) +
texture2DCompare( shadowMap, cubeToUV( bd3D + offset.xxy, texelSize.y ), dp ) +
texture2DCompare( shadowMap, cubeToUV( bd3D + offset.yxy, texelSize.y ), dp ) +
texture2DCompare( shadowMap, cubeToUV( bd3D + offset.xxx, texelSize.y ), dp ) +
texture2DCompare( shadowMap, cubeToUV( bd3D + offset.yxx, texelSize.y ), dp )
) * ( 1.0 / 9.0 );
#else
shadow = texture2DCompare( shadowMap, cubeToUV( bd3D, texelSize.y ), dp );
#endif
}
return mix( 1.0, shadow, shadowIntensity );
}
#endif`;var Ic=`#if NUM_SPOT_LIGHT_COORDS > 0
uniform mat4 spotLightMatrix[ NUM_SPOT_LIGHT_COORDS ];
varying vec4 vSpotLightCoord[ NUM_SPOT_LIGHT_COORDS ];
#endif
#ifdef USE_SHADOWMAP
#if NUM_DIR_LIGHT_SHADOWS > 0
uniform mat4 directionalShadowMatrix[ NUM_DIR_LIGHT_SHADOWS ];
varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];
struct DirectionalLightShadow {
float shadowIntensity;
float shadowBias;
float shadowNormalBias;
float shadowRadius;
vec2 shadowMapSize;
};
uniform DirectionalLightShadow directionalLightShadows[ NUM_DIR_LIGHT_SHADOWS ];
#endif
#if NUM_SPOT_LIGHT_SHADOWS > 0
struct SpotLightShadow {
float shadowIntensity;
float shadowBias;
float shadowNormalBias;
float shadowRadius;
vec2 shadowMapSize;
};
uniform SpotLightShadow spotLightShadows[ NUM_SPOT_LIGHT_SHADOWS ];
#endif
#if NUM_POINT_LIGHT_SHADOWS > 0
uniform mat4 pointShadowMatrix[ NUM_POINT_LIGHT_SHADOWS ];
varying vec4 vPointShadowCoord[ NUM_POINT_LIGHT_SHADOWS ];
struct PointLightShadow {
float shadowIntensity;
float shadowBias;
float shadowNormalBias;
float shadowRadius;
vec2 shadowMapSize;
float shadowCameraNear;
float shadowCameraFar;
};
uniform PointLightShadow pointLightShadows[ NUM_POINT_LIGHT_SHADOWS ];
#endif
#endif`;var Nc=`#if ( defined( USE_SHADOWMAP ) && ( NUM_DIR_LIGHT_SHADOWS > 0 || NUM_POINT_LIGHT_SHADOWS > 0 ) ) || ( NUM_SPOT_LIGHT_COORDS > 0 )
vec3 shadowWorldNormal = inverseTransformDirection( transformedNormal, viewMatrix );
vec4 shadowWorldPosition;
#endif
#if defined( USE_SHADOWMAP )
#if NUM_DIR_LIGHT_SHADOWS > 0
#pragma unroll_loop_start
for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {
shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * directionalLightShadows[ i ].shadowNormalBias, 0 );
vDirectionalShadowCoord[ i ] = directionalShadowMatrix[ i ] * shadowWorldPosition;
}
#pragma unroll_loop_end
#endif
#if NUM_POINT_LIGHT_SHADOWS > 0
#pragma unroll_loop_start
for ( int i = 0; i < NUM_POINT_LIGHT_SHADOWS; i ++ ) {
shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * pointLightShadows[ i ].shadowNormalBias, 0 );
vPointShadowCoord[ i ] = pointShadowMatrix[ i ] * shadowWorldPosition;
}
#pragma unroll_loop_end
#endif
#endif
#if NUM_SPOT_LIGHT_COORDS > 0
#pragma unroll_loop_start
for ( int i = 0; i < NUM_SPOT_LIGHT_COORDS; i ++ ) {
shadowWorldPosition = worldPosition;
#if ( defined( USE_SHADOWMAP ) && UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
shadowWorldPosition.xyz += shadowWorldNormal * spotLightShadows[ i ].shadowNormalBias;
#endif
vSpotLightCoord[ i ] = spotLightMatrix[ i ] * shadowWorldPosition;
}
#pragma unroll_loop_end
#endif`;var Fc=`float getShadowMask() {
float shadow = 1.0;
#ifdef USE_SHADOWMAP
#if NUM_DIR_LIGHT_SHADOWS > 0
DirectionalLightShadow directionalLight;
#pragma unroll_loop_start
for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {
directionalLight = directionalLightShadows[ i ];
shadow *= receiveShadow ? getShadow( directionalShadowMap[ i ], directionalLight.shadowMapSize, directionalLight.shadowIntensity, directionalLight.shadowBias, directionalLight.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
}
#pragma unroll_loop_end
#endif
#if NUM_SPOT_LIGHT_SHADOWS > 0
SpotLightShadow spotLight;
#pragma unroll_loop_start
for ( int i = 0; i < NUM_SPOT_LIGHT_SHADOWS; i ++ ) {
spotLight = spotLightShadows[ i ];
shadow *= receiveShadow ? getShadow( spotShadowMap[ i ], spotLight.shadowMapSize, spotLight.shadowIntensity, spotLight.shadowBias, spotLight.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;
}
#pragma unroll_loop_end
#endif
#if NUM_POINT_LIGHT_SHADOWS > 0
PointLightShadow pointLight;
#pragma unroll_loop_start
for ( int i = 0; i < NUM_POINT_LIGHT_SHADOWS; i ++ ) {
pointLight = pointLightShadows[ i ];
shadow *= receiveShadow ? getPointShadow( pointShadowMap[ i ], pointLight.shadowMapSize, pointLight.shadowIntensity, pointLight.shadowBias, pointLight.shadowRadius, vPointShadowCoord[ i ], pointLight.shadowCameraNear, pointLight.shadowCameraFar ) : 1.0;
}
#pragma unroll_loop_end
#endif
#endif
return shadow;
}`;var Oc=`#ifdef USE_SKINNING
mat4 boneMatX = getBoneMatrix( skinIndex.x );
mat4 boneMatY = getBoneMatrix( skinIndex.y );
mat4 boneMatZ = getBoneMatrix( skinIndex.z );
mat4 boneMatW = getBoneMatrix( skinIndex.w );
#endif`;var Bc=`#ifdef USE_SKINNING
uniform mat4 bindMatrix;
uniform mat4 bindMatrixInverse;
uniform highp sampler2D boneTexture;
mat4 getBoneMatrix( const in float i ) {
int size = textureSize( boneTexture, 0 ).x;
int j = int( i ) * 4;
int x = j % size;
int y = j / size;
vec4 v1 = texelFetch( boneTexture, ivec2( x, y ), 0 );
vec4 v2 = texelFetch( boneTexture, ivec2( x + 1, y ), 0 );
vec4 v3 = texelFetch( boneTexture, ivec2( x + 2, y ), 0 );
vec4 v4 = texelFetch( boneTexture, ivec2( x + 3, y ), 0 );
return mat4( v1, v2, v3, v4 );
}
#endif`;var Gc=`#ifdef USE_SKINNING
vec4 skinVertex = bindMatrix * vec4( transformed, 1.0 );
vec4 skinned = vec4( 0.0 );
skinned += boneMatX * skinVertex * skinWeight.x;
skinned += boneMatY * skinVertex * skinWeight.y;
skinned += boneMatZ * skinVertex * skinWeight.z;
skinned += boneMatW * skinVertex * skinWeight.w;
transformed = ( bindMatrixInverse * skinned ).xyz;
#endif`;var Hc=`#ifdef USE_SKINNING
mat4 skinMatrix = mat4( 0.0 );
skinMatrix += skinWeight.x * boneMatX;
skinMatrix += skinWeight.y * boneMatY;
skinMatrix += skinWeight.z * boneMatZ;
skinMatrix += skinWeight.w * boneMatW;
skinMatrix = bindMatrixInverse * skinMatrix * bindMatrix;
objectNormal = vec4( skinMatrix * vec4( objectNormal, 0.0 ) ).xyz;
#ifdef USE_TANGENT
objectTangent = vec4( skinMatrix * vec4( objectTangent, 0.0 ) ).xyz;
#endif
#endif`;var Vc=`float specularStrength;
#ifdef USE_SPECULARMAP
vec4 texelSpecular = texture2D( specularMap, vSpecularMapUv );
specularStrength = texelSpecular.r;
#else
specularStrength = 1.0;
#endif`;var zc=`#ifdef USE_SPECULARMAP
uniform sampler2D specularMap;
#endif`;var kc=`#if defined( TONE_MAPPING )
gl_FragColor.rgb = toneMapping( gl_FragColor.rgb );
#endif`;var Wc=`#ifndef saturate
#define saturate( a ) clamp( a, 0.0, 1.0 )
#endif
uniform float toneMappingExposure;
vec3 LinearToneMapping( vec3 color ) {
return saturate( toneMappingExposure * color );
}
vec3 ReinhardToneMapping( vec3 color ) {
color *= toneMappingExposure;
return saturate( color / ( vec3( 1.0 ) + color ) );
}
vec3 CineonToneMapping( vec3 color ) {
color *= toneMappingExposure;
color = max( vec3( 0.0 ), color - 0.004 );
return pow( ( color * ( 6.2 * color + 0.5 ) ) / ( color * ( 6.2 * color + 1.7 ) + 0.06 ), vec3( 2.2 ) );
}
vec3 RRTAndODTFit( vec3 v ) {
vec3 a = v * ( v + 0.0245786 ) - 0.000090537;
vec3 b = v * ( 0.983729 * v + 0.4329510 ) + 0.238081;
return a / b;
}
vec3 ACESFilmicToneMapping( vec3 color ) {
const mat3 ACESInputMat = mat3(
vec3( 0.59719, 0.07600, 0.02840 ),
vec3( 0.35458, 0.90834, 0.13383 ),
vec3( 0.04823, 0.01566, 0.83777 )
);
const mat3 ACESOutputMat = mat3(
vec3(  1.60475, -0.10208, -0.00327 ),
vec3( -0.53108,  1.10813, -0.07276 ),
vec3( -0.07367, -0.00605,  1.07602 )
);
color *= toneMappingExposure / 0.6;
color = ACESInputMat * color;
color = RRTAndODTFit( color );
color = ACESOutputMat * color;
return saturate( color );
}
const mat3 LINEAR_REC2020_TO_LINEAR_SRGB = mat3(
vec3( 1.6605, - 0.1246, - 0.0182 ),
vec3( - 0.5876, 1.1329, - 0.1006 ),
vec3( - 0.0728, - 0.0083, 1.1187 )
);
const mat3 LINEAR_SRGB_TO_LINEAR_REC2020 = mat3(
vec3( 0.6274, 0.0691, 0.0164 ),
vec3( 0.3293, 0.9195, 0.0880 ),
vec3( 0.0433, 0.0113, 0.8956 )
);
vec3 agxDefaultContrastApprox( vec3 x ) {
vec3 x2 = x * x;
vec3 x4 = x2 * x2;
return + 15.5 * x4 * x2
- 40.14 * x4 * x
+ 31.96 * x4
- 6.868 * x2 * x
+ 0.4298 * x2
+ 0.1191 * x
- 0.00232;
}
vec3 AgXToneMapping( vec3 color ) {
const mat3 AgXInsetMatrix = mat3(
vec3( 0.856627153315983, 0.137318972929847, 0.11189821299995 ),
vec3( 0.0951212405381588, 0.761241990602591, 0.0767994186031903 ),
vec3( 0.0482516061458583, 0.101439036467562, 0.811302368396859 )
);
const mat3 AgXOutsetMatrix = mat3(
vec3( 1.1271005818144368, - 0.1413297634984383, - 0.14132976349843826 ),
vec3( - 0.11060664309660323, 1.157823702216272, - 0.11060664309660294 ),
vec3( - 0.016493938717834573, - 0.016493938717834257, 1.2519364065950405 )
);
const float AgxMinEv = - 12.47393;
const float AgxMaxEv = 4.026069;
color *= toneMappingExposure;
color = LINEAR_SRGB_TO_LINEAR_REC2020 * color;
color = AgXInsetMatrix * color;
color = max( color, 1e-10 );
color = log2( color );
color = ( color - AgxMinEv ) / ( AgxMaxEv - AgxMinEv );
color = clamp( color, 0.0, 1.0 );
color = agxDefaultContrastApprox( color );
color = AgXOutsetMatrix * color;
color = pow( max( vec3( 0.0 ), color ), vec3( 2.2 ) );
color = LINEAR_REC2020_TO_LINEAR_SRGB * color;
color = clamp( color, 0.0, 1.0 );
return color;
}
vec3 NeutralToneMapping( vec3 color ) {
const float StartCompression = 0.8 - 0.04;
const float Desaturation = 0.15;
color *= toneMappingExposure;
float x = min( color.r, min( color.g, color.b ) );
float offset = x < 0.08 ? x - 6.25 * x * x : 0.04;
color -= offset;
float peak = max( color.r, max( color.g, color.b ) );
if ( peak < StartCompression ) return color;
float d = 1. - StartCompression;
float newPeak = 1. - d * d / ( peak + d - StartCompression );
color *= newPeak / peak;
float g = 1. - 1. / ( Desaturation * ( peak - newPeak ) + 1. );
return mix( color, vec3( newPeak ), g );
}
vec3 CustomToneMapping( vec3 color ) { return color; }`;var Xc=`#ifdef USE_TRANSMISSION
material.transmission = transmission;
material.transmissionAlpha = 1.0;
material.thickness = thickness;
material.attenuationDistance = attenuationDistance;
material.attenuationColor = attenuationColor;
#ifdef USE_TRANSMISSIONMAP
material.transmission *= texture2D( transmissionMap, vTransmissionMapUv ).r;
#endif
#ifdef USE_THICKNESSMAP
material.thickness *= texture2D( thicknessMap, vThicknessMapUv ).g;
#endif
vec3 pos = vWorldPosition;
vec3 v = normalize( cameraPosition - pos );
vec3 n = inverseTransformDirection( normal, viewMatrix );
vec4 transmitted = getIBLVolumeRefraction(
n, v, material.roughness, material.diffuseColor, material.specularColor, material.specularF90,
pos, modelMatrix, viewMatrix, projectionMatrix, material.dispersion, material.ior, material.thickness,
material.attenuationColor, material.attenuationDistance );
material.transmissionAlpha = mix( material.transmissionAlpha, transmitted.a, material.transmission );
totalDiffuse = mix( totalDiffuse, transmitted.rgb, material.transmission );
#endif`;var Yc=`#ifdef USE_TRANSMISSION
uniform float transmission;
uniform float thickness;
uniform float attenuationDistance;
uniform vec3 attenuationColor;
#ifdef USE_TRANSMISSIONMAP
uniform sampler2D transmissionMap;
#endif
#ifdef USE_THICKNESSMAP
uniform sampler2D thicknessMap;
#endif
uniform vec2 transmissionSamplerSize;
uniform sampler2D transmissionSamplerMap;
uniform mat4 modelMatrix;
uniform mat4 projectionMatrix;
varying vec3 vWorldPosition;
float w0( float a ) {
return ( 1.0 / 6.0 ) * ( a * ( a * ( - a + 3.0 ) - 3.0 ) + 1.0 );
}
float w1( float a ) {
return ( 1.0 / 6.0 ) * ( a *  a * ( 3.0 * a - 6.0 ) + 4.0 );
}
float w2( float a ){
return ( 1.0 / 6.0 ) * ( a * ( a * ( - 3.0 * a + 3.0 ) + 3.0 ) + 1.0 );
}
float w3( float a ) {
return ( 1.0 / 6.0 ) * ( a * a * a );
}
float g0( float a ) {
return w0( a ) + w1( a );
}
float g1( float a ) {
return w2( a ) + w3( a );
}
float h0( float a ) {
return - 1.0 + w1( a ) / ( w0( a ) + w1( a ) );
}
float h1( float a ) {
return 1.0 + w3( a ) / ( w2( a ) + w3( a ) );
}
vec4 bicubic( sampler2D tex, vec2 uv, vec4 texelSize, float lod ) {
uv = uv * texelSize.zw + 0.5;
vec2 iuv = floor( uv );
vec2 fuv = fract( uv );
float g0x = g0( fuv.x );
float g1x = g1( fuv.x );
float h0x = h0( fuv.x );
float h1x = h1( fuv.x );
float h0y = h0( fuv.y );
float h1y = h1( fuv.y );
vec2 p0 = ( vec2( iuv.x + h0x, iuv.y + h0y ) - 0.5 ) * texelSize.xy;
vec2 p1 = ( vec2( iuv.x + h1x, iuv.y + h0y ) - 0.5 ) * texelSize.xy;
vec2 p2 = ( vec2( iuv.x + h0x, iuv.y + h1y ) - 0.5 ) * texelSize.xy;
vec2 p3 = ( vec2( iuv.x + h1x, iuv.y + h1y ) - 0.5 ) * texelSize.xy;
return g0( fuv.y ) * ( g0x * textureLod( tex, p0, lod ) + g1x * textureLod( tex, p1, lod ) ) +
g1( fuv.y ) * ( g0x * textureLod( tex, p2, lod ) + g1x * textureLod( tex, p3, lod ) );
}
vec4 textureBicubic( sampler2D sampler, vec2 uv, float lod ) {
vec2 fLodSize = vec2( textureSize( sampler, int( lod ) ) );
vec2 cLodSize = vec2( textureSize( sampler, int( lod + 1.0 ) ) );
vec2 fLodSizeInv = 1.0 / fLodSize;
vec2 cLodSizeInv = 1.0 / cLodSize;
vec4 fSample = bicubic( sampler, uv, vec4( fLodSizeInv, fLodSize ), floor( lod ) );
vec4 cSample = bicubic( sampler, uv, vec4( cLodSizeInv, cLodSize ), ceil( lod ) );
return mix( fSample, cSample, fract( lod ) );
}
vec3 getVolumeTransmissionRay( const in vec3 n, const in vec3 v, const in float thickness, const in float ior, const in mat4 modelMatrix ) {
vec3 refractionVector = refract( - v, normalize( n ), 1.0 / ior );
vec3 modelScale;
modelScale.x = length( vec3( modelMatrix[ 0 ].xyz ) );
modelScale.y = length( vec3( modelMatrix[ 1 ].xyz ) );
modelScale.z = length( vec3( modelMatrix[ 2 ].xyz ) );
return normalize( refractionVector ) * thickness * modelScale;
}
float applyIorToRoughness( const in float roughness, const in float ior ) {
return roughness * clamp( ior * 2.0 - 2.0, 0.0, 1.0 );
}
vec4 getTransmissionSample( const in vec2 fragCoord, const in float roughness, const in float ior ) {
float lod = log2( transmissionSamplerSize.x ) * applyIorToRoughness( roughness, ior );
return textureBicubic( transmissionSamplerMap, fragCoord.xy, lod );
}
vec3 volumeAttenuation( const in float transmissionDistance, const in vec3 attenuationColor, const in float attenuationDistance ) {
if ( isinf( attenuationDistance ) ) {
return vec3( 1.0 );
} else {
vec3 attenuationCoefficient = -log( attenuationColor ) / attenuationDistance;
vec3 transmittance = exp( - attenuationCoefficient * transmissionDistance );
return transmittance;
}
}
vec4 getIBLVolumeRefraction( const in vec3 n, const in vec3 v, const in float roughness, const in vec3 diffuseColor,
const in vec3 specularColor, const in float specularF90, const in vec3 position, const in mat4 modelMatrix,
const in mat4 viewMatrix, const in mat4 projMatrix, const in float dispersion, const in float ior, const in float thickness,
const in vec3 attenuationColor, const in float attenuationDistance ) {
vec4 transmittedLight;
vec3 transmittance;
#ifdef USE_DISPERSION
float halfSpread = ( ior - 1.0 ) * 0.025 * dispersion;
vec3 iors = vec3( ior - halfSpread, ior, ior + halfSpread );
for ( int i = 0; i < 3; i ++ ) {
vec3 transmissionRay = getVolumeTransmissionRay( n, v, thickness, iors[ i ], modelMatrix );
vec3 refractedRayExit = position + transmissionRay;
vec4 ndcPos = projMatrix * viewMatrix * vec4( refractedRayExit, 1.0 );
vec2 refractionCoords = ndcPos.xy / ndcPos.w;
refractionCoords += 1.0;
refractionCoords /= 2.0;
vec4 transmissionSample = getTransmissionSample( refractionCoords, roughness, iors[ i ] );
transmittedLight[ i ] = transmissionSample[ i ];
transmittedLight.a += transmissionSample.a;
transmittance[ i ] = diffuseColor[ i ] * volumeAttenuation( length( transmissionRay ), attenuationColor, attenuationDistance )[ i ];
}
transmittedLight.a /= 3.0;
#else
vec3 transmissionRay = getVolumeTransmissionRay( n, v, thickness, ior, modelMatrix );
vec3 refractedRayExit = position + transmissionRay;
vec4 ndcPos = projMatrix * viewMatrix * vec4( refractedRayExit, 1.0 );
vec2 refractionCoords = ndcPos.xy / ndcPos.w;
refractionCoords += 1.0;
refractionCoords /= 2.0;
transmittedLight = getTransmissionSample( refractionCoords, roughness, ior );
transmittance = diffuseColor * volumeAttenuation( length( transmissionRay ), attenuationColor, attenuationDistance );
#endif
vec3 attenuatedColor = transmittance * transmittedLight.rgb;
vec3 F = EnvironmentBRDF( n, v, specularColor, specularF90, roughness );
float transmittanceFactor = ( transmittance.r + transmittance.g + transmittance.b ) / 3.0;
return vec4( ( 1.0 - F ) * attenuatedColor, 1.0 - ( 1.0 - transmittedLight.a ) * transmittanceFactor );
}
#endif`;var qc=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
varying vec2 vUv;
#endif
#ifdef USE_MAP
varying vec2 vMapUv;
#endif
#ifdef USE_ALPHAMAP
varying vec2 vAlphaMapUv;
#endif
#ifdef USE_LIGHTMAP
varying vec2 vLightMapUv;
#endif
#ifdef USE_AOMAP
varying vec2 vAoMapUv;
#endif
#ifdef USE_BUMPMAP
varying vec2 vBumpMapUv;
#endif
#ifdef USE_NORMALMAP
varying vec2 vNormalMapUv;
#endif
#ifdef USE_EMISSIVEMAP
varying vec2 vEmissiveMapUv;
#endif
#ifdef USE_METALNESSMAP
varying vec2 vMetalnessMapUv;
#endif
#ifdef USE_ROUGHNESSMAP
varying vec2 vRoughnessMapUv;
#endif
#ifdef USE_ANISOTROPYMAP
varying vec2 vAnisotropyMapUv;
#endif
#ifdef USE_CLEARCOATMAP
varying vec2 vClearcoatMapUv;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
varying vec2 vClearcoatNormalMapUv;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
varying vec2 vClearcoatRoughnessMapUv;
#endif
#ifdef USE_IRIDESCENCEMAP
varying vec2 vIridescenceMapUv;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
varying vec2 vIridescenceThicknessMapUv;
#endif
#ifdef USE_SHEEN_COLORMAP
varying vec2 vSheenColorMapUv;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
varying vec2 vSheenRoughnessMapUv;
#endif
#ifdef USE_SPECULARMAP
varying vec2 vSpecularMapUv;
#endif
#ifdef USE_SPECULAR_COLORMAP
varying vec2 vSpecularColorMapUv;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
varying vec2 vSpecularIntensityMapUv;
#endif
#ifdef USE_TRANSMISSIONMAP
uniform mat3 transmissionMapTransform;
varying vec2 vTransmissionMapUv;
#endif
#ifdef USE_THICKNESSMAP
uniform mat3 thicknessMapTransform;
varying vec2 vThicknessMapUv;
#endif`;var Kc=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
varying vec2 vUv;
#endif
#ifdef USE_MAP
uniform mat3 mapTransform;
varying vec2 vMapUv;
#endif
#ifdef USE_ALPHAMAP
uniform mat3 alphaMapTransform;
varying vec2 vAlphaMapUv;
#endif
#ifdef USE_LIGHTMAP
uniform mat3 lightMapTransform;
varying vec2 vLightMapUv;
#endif
#ifdef USE_AOMAP
uniform mat3 aoMapTransform;
varying vec2 vAoMapUv;
#endif
#ifdef USE_BUMPMAP
uniform mat3 bumpMapTransform;
varying vec2 vBumpMapUv;
#endif
#ifdef USE_NORMALMAP
uniform mat3 normalMapTransform;
varying vec2 vNormalMapUv;
#endif
#ifdef USE_DISPLACEMENTMAP
uniform mat3 displacementMapTransform;
varying vec2 vDisplacementMapUv;
#endif
#ifdef USE_EMISSIVEMAP
uniform mat3 emissiveMapTransform;
varying vec2 vEmissiveMapUv;
#endif
#ifdef USE_METALNESSMAP
uniform mat3 metalnessMapTransform;
varying vec2 vMetalnessMapUv;
#endif
#ifdef USE_ROUGHNESSMAP
uniform mat3 roughnessMapTransform;
varying vec2 vRoughnessMapUv;
#endif
#ifdef USE_ANISOTROPYMAP
uniform mat3 anisotropyMapTransform;
varying vec2 vAnisotropyMapUv;
#endif
#ifdef USE_CLEARCOATMAP
uniform mat3 clearcoatMapTransform;
varying vec2 vClearcoatMapUv;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
uniform mat3 clearcoatNormalMapTransform;
varying vec2 vClearcoatNormalMapUv;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
uniform mat3 clearcoatRoughnessMapTransform;
varying vec2 vClearcoatRoughnessMapUv;
#endif
#ifdef USE_SHEEN_COLORMAP
uniform mat3 sheenColorMapTransform;
varying vec2 vSheenColorMapUv;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
uniform mat3 sheenRoughnessMapTransform;
varying vec2 vSheenRoughnessMapUv;
#endif
#ifdef USE_IRIDESCENCEMAP
uniform mat3 iridescenceMapTransform;
varying vec2 vIridescenceMapUv;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
uniform mat3 iridescenceThicknessMapTransform;
varying vec2 vIridescenceThicknessMapUv;
#endif
#ifdef USE_SPECULARMAP
uniform mat3 specularMapTransform;
varying vec2 vSpecularMapUv;
#endif
#ifdef USE_SPECULAR_COLORMAP
uniform mat3 specularColorMapTransform;
varying vec2 vSpecularColorMapUv;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
uniform mat3 specularIntensityMapTransform;
varying vec2 vSpecularIntensityMapUv;
#endif
#ifdef USE_TRANSMISSIONMAP
uniform mat3 transmissionMapTransform;
varying vec2 vTransmissionMapUv;
#endif
#ifdef USE_THICKNESSMAP
uniform mat3 thicknessMapTransform;
varying vec2 vThicknessMapUv;
#endif`;var Zc=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
vUv = vec3( uv, 1 ).xy;
#endif
#ifdef USE_MAP
vMapUv = ( mapTransform * vec3( MAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ALPHAMAP
vAlphaMapUv = ( alphaMapTransform * vec3( ALPHAMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_LIGHTMAP
vLightMapUv = ( lightMapTransform * vec3( LIGHTMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_AOMAP
vAoMapUv = ( aoMapTransform * vec3( AOMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_BUMPMAP
vBumpMapUv = ( bumpMapTransform * vec3( BUMPMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_NORMALMAP
vNormalMapUv = ( normalMapTransform * vec3( NORMALMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_DISPLACEMENTMAP
vDisplacementMapUv = ( displacementMapTransform * vec3( DISPLACEMENTMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_EMISSIVEMAP
vEmissiveMapUv = ( emissiveMapTransform * vec3( EMISSIVEMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_METALNESSMAP
vMetalnessMapUv = ( metalnessMapTransform * vec3( METALNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ROUGHNESSMAP
vRoughnessMapUv = ( roughnessMapTransform * vec3( ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ANISOTROPYMAP
vAnisotropyMapUv = ( anisotropyMapTransform * vec3( ANISOTROPYMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOATMAP
vClearcoatMapUv = ( clearcoatMapTransform * vec3( CLEARCOATMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
vClearcoatNormalMapUv = ( clearcoatNormalMapTransform * vec3( CLEARCOAT_NORMALMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
vClearcoatRoughnessMapUv = ( clearcoatRoughnessMapTransform * vec3( CLEARCOAT_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_IRIDESCENCEMAP
vIridescenceMapUv = ( iridescenceMapTransform * vec3( IRIDESCENCEMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
vIridescenceThicknessMapUv = ( iridescenceThicknessMapTransform * vec3( IRIDESCENCE_THICKNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SHEEN_COLORMAP
vSheenColorMapUv = ( sheenColorMapTransform * vec3( SHEEN_COLORMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
vSheenRoughnessMapUv = ( sheenRoughnessMapTransform * vec3( SHEEN_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULARMAP
vSpecularMapUv = ( specularMapTransform * vec3( SPECULARMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULAR_COLORMAP
vSpecularColorMapUv = ( specularColorMapTransform * vec3( SPECULAR_COLORMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
vSpecularIntensityMapUv = ( specularIntensityMapTransform * vec3( SPECULAR_INTENSITYMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_TRANSMISSIONMAP
vTransmissionMapUv = ( transmissionMapTransform * vec3( TRANSMISSIONMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_THICKNESSMAP
vThicknessMapUv = ( thicknessMapTransform * vec3( THICKNESSMAP_UV, 1 ) ).xy;
#endif`;var Jc=`#if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0
vec4 worldPosition = vec4( transformed, 1.0 );
#ifdef USE_BATCHING
worldPosition = batchingMatrix * worldPosition;
#endif
#ifdef USE_INSTANCING
worldPosition = instanceMatrix * worldPosition;
#endif
worldPosition = modelMatrix * worldPosition;
#endif`;var $c=`varying vec2 vUv;
uniform mat3 uvTransform;
void main() {
vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
gl_Position = vec4( position.xy, 1.0, 1.0 );
}`,Qc=`uniform sampler2D t2D;
uniform float backgroundIntensity;
varying vec2 vUv;
void main() {
vec4 texColor = texture2D( t2D, vUv );
#ifdef DECODE_VIDEO_TEXTURE
texColor = vec4( mix( pow( texColor.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), texColor.rgb * 0.0773993808, vec3( lessThanEqual( texColor.rgb, vec3( 0.04045 ) ) ) ), texColor.w );
#endif
texColor.rgb *= backgroundIntensity;
gl_FragColor = texColor;
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;var jc=`varying vec3 vWorldDirection;
#include <common>
void main() {
vWorldDirection = transformDirection( position, modelMatrix );
#include <begin_vertex>
#include <project_vertex>
gl_Position.z = gl_Position.w;
}`,el=`#ifdef ENVMAP_TYPE_CUBE
uniform samplerCube envMap;
#elif defined( ENVMAP_TYPE_CUBE_UV )
uniform sampler2D envMap;
#endif
uniform float flipEnvMap;
uniform float backgroundBlurriness;
uniform float backgroundIntensity;
uniform mat3 backgroundRotation;
varying vec3 vWorldDirection;
#include <cube_uv_reflection_fragment>
void main() {
#ifdef ENVMAP_TYPE_CUBE
vec4 texColor = textureCube( envMap, backgroundRotation * vec3( flipEnvMap * vWorldDirection.x, vWorldDirection.yz ) );
#elif defined( ENVMAP_TYPE_CUBE_UV )
vec4 texColor = textureCubeUV( envMap, backgroundRotation * vWorldDirection, backgroundBlurriness );
#else
vec4 texColor = vec4( 0.0, 0.0, 0.0, 1.0 );
#endif
texColor.rgb *= backgroundIntensity;
gl_FragColor = texColor;
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;var tl=`varying vec3 vWorldDirection;
#include <common>
void main() {
vWorldDirection = transformDirection( position, modelMatrix );
#include <begin_vertex>
#include <project_vertex>
gl_Position.z = gl_Position.w;
}`,nl=`uniform samplerCube tCube;
uniform float tFlip;
uniform float opacity;
varying vec3 vWorldDirection;
void main() {
vec4 texColor = textureCube( tCube, vec3( tFlip * vWorldDirection.x, vWorldDirection.yz ) );
gl_FragColor = texColor;
gl_FragColor.a *= opacity;
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;var il=`#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
varying vec2 vHighPrecisionZW;
void main() {
#include <uv_vertex>
#include <batching_vertex>
#include <skinbase_vertex>
#include <morphinstance_vertex>
#ifdef USE_DISPLACEMENTMAP
#include <beginnormal_vertex>
#include <morphnormal_vertex>
#include <skinnormal_vertex>
#endif
#include <begin_vertex>
#include <morphtarget_vertex>
#include <skinning_vertex>
#include <displacementmap_vertex>
#include <project_vertex>
#include <logdepthbuf_vertex>
#include <clipping_planes_vertex>
vHighPrecisionZW = gl_Position.zw;
}`,rl=`#if DEPTH_PACKING == 3200
uniform float opacity;
#endif
#include <common>
#include <packing>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
varying vec2 vHighPrecisionZW;
void main() {
vec4 diffuseColor = vec4( 1.0 );
#include <clipping_planes_fragment>
#if DEPTH_PACKING == 3200
diffuseColor.a = opacity;
#endif
#include <map_fragment>
#include <alphamap_fragment>
#include <alphatest_fragment>
#include <alphahash_fragment>
#include <logdepthbuf_fragment>
#ifdef USE_REVERSED_DEPTH_BUFFER
float fragCoordZ = vHighPrecisionZW[ 0 ] / vHighPrecisionZW[ 1 ];
#else
float fragCoordZ = 0.5 * vHighPrecisionZW[ 0 ] / vHighPrecisionZW[ 1 ] + 0.5;
#endif
#if DEPTH_PACKING == 3200
gl_FragColor = vec4( vec3( 1.0 - fragCoordZ ), opacity );
#elif DEPTH_PACKING == 3201
gl_FragColor = packDepthToRGBA( fragCoordZ );
#elif DEPTH_PACKING == 3202
gl_FragColor = vec4( packDepthToRGB( fragCoordZ ), 1.0 );
#elif DEPTH_PACKING == 3203
gl_FragColor = vec4( packDepthToRG( fragCoordZ ), 0.0, 1.0 );
#endif
}`;var ol=`#define DISTANCE
varying vec3 vWorldPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
#include <uv_vertex>
#include <batching_vertex>
#include <skinbase_vertex>
#include <morphinstance_vertex>
#ifdef USE_DISPLACEMENTMAP
#include <beginnormal_vertex>
#include <morphnormal_vertex>
#include <skinnormal_vertex>
#endif
#include <begin_vertex>
#include <morphtarget_vertex>
#include <skinning_vertex>
#include <displacementmap_vertex>
#include <project_vertex>
#include <worldpos_vertex>
#include <clipping_planes_vertex>
vWorldPosition = worldPosition.xyz;
}`,al=`#define DISTANCE
uniform vec3 referencePosition;
uniform float nearDistance;
uniform float farDistance;
varying vec3 vWorldPosition;
#include <common>
#include <packing>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <clipping_planes_pars_fragment>
void main () {
vec4 diffuseColor = vec4( 1.0 );
#include <clipping_planes_fragment>
#include <map_fragment>
#include <alphamap_fragment>
#include <alphatest_fragment>
#include <alphahash_fragment>
float dist = length( vWorldPosition - referencePosition );
dist = ( dist - nearDistance ) / ( farDistance - nearDistance );
dist = saturate( dist );
gl_FragColor = packDepthToRGBA( dist );
}`;var sl=`varying vec3 vWorldDirection;
#include <common>
void main() {
vWorldDirection = transformDirection( position, modelMatrix );
#include <begin_vertex>
#include <project_vertex>
}`,cl=`uniform sampler2D tEquirect;
varying vec3 vWorldDirection;
#include <common>
void main() {
vec3 direction = normalize( vWorldDirection );
vec2 sampleUV = equirectUv( direction );
gl_FragColor = texture2D( tEquirect, sampleUV );
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;var ll=`uniform float scale;
attribute float lineDistance;
varying float vLineDistance;
#include <common>
#include <uv_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
vLineDistance = scale * lineDistance;
#include <uv_vertex>
#include <color_vertex>
#include <morphinstance_vertex>
#include <morphcolor_vertex>
#include <begin_vertex>
#include <morphtarget_vertex>
#include <project_vertex>
#include <logdepthbuf_vertex>
#include <clipping_planes_vertex>
#include <fog_vertex>
}`,fl=`uniform vec3 diffuse;
uniform float opacity;
uniform float dashSize;
uniform float totalSize;
varying float vLineDistance;
#include <common>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
vec4 diffuseColor = vec4( diffuse, opacity );
#include <clipping_planes_fragment>
if ( mod( vLineDistance, totalSize ) > dashSize ) {
discard;
}
vec3 outgoingLight = vec3( 0.0 );
#include <logdepthbuf_fragment>
#include <map_fragment>
#include <color_fragment>
outgoingLight = diffuseColor.rgb;
#include <opaque_fragment>
#include <tonemapping_fragment>
#include <colorspace_fragment>
#include <fog_fragment>
#include <premultiplied_alpha_fragment>
}`;var ul=`#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
#include <uv_vertex>
#include <color_vertex>
#include <morphinstance_vertex>
#include <morphcolor_vertex>
#include <batching_vertex>
#if defined ( USE_ENVMAP ) || defined ( USE_SKINNING )
#include <beginnormal_vertex>
#include <morphnormal_vertex>
#include <skinbase_vertex>
#include <skinnormal_vertex>
#include <defaultnormal_vertex>
#endif
#include <begin_vertex>
#include <morphtarget_vertex>
#include <skinning_vertex>
#include <project_vertex>
#include <logdepthbuf_vertex>
#include <clipping_planes_vertex>
#include <worldpos_vertex>
#include <envmap_vertex>
#include <fog_vertex>
}`,dl=`uniform vec3 diffuse;
uniform float opacity;
#ifndef FLAT_SHADED
varying vec3 vNormal;
#endif
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <fog_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
vec4 diffuseColor = vec4( diffuse, opacity );
#include <clipping_planes_fragment>
#include <logdepthbuf_fragment>
#include <map_fragment>
#include <color_fragment>
#include <alphamap_fragment>
#include <alphatest_fragment>
#include <alphahash_fragment>
#include <specularmap_fragment>
ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
#ifdef USE_LIGHTMAP
vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );
reflectedLight.indirectDiffuse += lightMapTexel.rgb * lightMapIntensity * RECIPROCAL_PI;
#else
reflectedLight.indirectDiffuse += vec3( 1.0 );
#endif
#include <aomap_fragment>
reflectedLight.indirectDiffuse *= diffuseColor.rgb;
vec3 outgoingLight = reflectedLight.indirectDiffuse;
#include <envmap_fragment>
#include <opaque_fragment>
#include <tonemapping_fragment>
#include <colorspace_fragment>
#include <fog_fragment>
#include <premultiplied_alpha_fragment>
#include <dithering_fragment>
}`;var pl=`#define LAMBERT
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
#include <uv_vertex>
#include <color_vertex>
#include <morphinstance_vertex>
#include <morphcolor_vertex>
#include <batching_vertex>
#include <beginnormal_vertex>
#include <morphnormal_vertex>
#include <skinbase_vertex>
#include <skinnormal_vertex>
#include <defaultnormal_vertex>
#include <normal_vertex>
#include <begin_vertex>
#include <morphtarget_vertex>
#include <skinning_vertex>
#include <displacementmap_vertex>
#include <project_vertex>
#include <logdepthbuf_vertex>
#include <clipping_planes_vertex>
vViewPosition = - mvPosition.xyz;
#include <worldpos_vertex>
#include <envmap_vertex>
#include <shadowmap_vertex>
#include <fog_vertex>
}`,hl=`#define LAMBERT
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float opacity;
#include <common>
#include <packing>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_lambert_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
vec4 diffuseColor = vec4( diffuse, opacity );
#include <clipping_planes_fragment>
ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
vec3 totalEmissiveRadiance = emissive;
#include <logdepthbuf_fragment>
#include <map_fragment>
#include <color_fragment>
#include <alphamap_fragment>
#include <alphatest_fragment>
#include <alphahash_fragment>
#include <specularmap_fragment>
#include <normal_fragment_begin>
#include <normal_fragment_maps>
#include <emissivemap_fragment>
#include <lights_lambert_fragment>
#include <lights_fragment_begin>
#include <lights_fragment_maps>
#include <lights_fragment_end>
#include <aomap_fragment>
vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
#include <envmap_fragment>
#include <opaque_fragment>
#include <tonemapping_fragment>
#include <colorspace_fragment>
#include <fog_fragment>
#include <premultiplied_alpha_fragment>
#include <dithering_fragment>
}`;var ml=`#define MATCAP
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <color_pars_vertex>
#include <displacementmap_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
#include <uv_vertex>
#include <color_vertex>
#include <morphinstance_vertex>
#include <morphcolor_vertex>
#include <batching_vertex>
#include <beginnormal_vertex>
#include <morphnormal_vertex>
#include <skinbase_vertex>
#include <skinnormal_vertex>
#include <defaultnormal_vertex>
#include <normal_vertex>
#include <begin_vertex>
#include <morphtarget_vertex>
#include <skinning_vertex>
#include <displacementmap_vertex>
#include <project_vertex>
#include <logdepthbuf_vertex>
#include <clipping_planes_vertex>
#include <fog_vertex>
vViewPosition = - mvPosition.xyz;
}`,_l=`#define MATCAP
uniform vec3 diffuse;
uniform float opacity;
uniform sampler2D matcap;
varying vec3 vViewPosition;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <normal_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
vec4 diffuseColor = vec4( diffuse, opacity );
#include <clipping_planes_fragment>
#include <logdepthbuf_fragment>
#include <map_fragment>
#include <color_fragment>
#include <alphamap_fragment>
#include <alphatest_fragment>
#include <alphahash_fragment>
#include <normal_fragment_begin>
#include <normal_fragment_maps>
vec3 viewDir = normalize( vViewPosition );
vec3 x = normalize( vec3( viewDir.z, 0.0, - viewDir.x ) );
vec3 y = cross( viewDir, x );
vec2 uv = vec2( dot( x, normal ), dot( y, normal ) ) * 0.495 + 0.5;
#ifdef USE_MATCAP
vec4 matcapColor = texture2D( matcap, uv );
#else
vec4 matcapColor = vec4( vec3( mix( 0.2, 0.8, uv.y ) ), 1.0 );
#endif
vec3 outgoingLight = diffuseColor.rgb * matcapColor.rgb;
#include <opaque_fragment>
#include <tonemapping_fragment>
#include <colorspace_fragment>
#include <fog_fragment>
#include <premultiplied_alpha_fragment>
#include <dithering_fragment>
}`;var gl=`#define NORMAL
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
varying vec3 vViewPosition;
#endif
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
#include <uv_vertex>
#include <batching_vertex>
#include <beginnormal_vertex>
#include <morphinstance_vertex>
#include <morphnormal_vertex>
#include <skinbase_vertex>
#include <skinnormal_vertex>
#include <defaultnormal_vertex>
#include <normal_vertex>
#include <begin_vertex>
#include <morphtarget_vertex>
#include <skinning_vertex>
#include <displacementmap_vertex>
#include <project_vertex>
#include <logdepthbuf_vertex>
#include <clipping_planes_vertex>
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
vViewPosition = - mvPosition.xyz;
#endif
}`,vl=`#define NORMAL
uniform float opacity;
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
varying vec3 vViewPosition;
#endif
#include <packing>
#include <uv_pars_fragment>
#include <normal_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
vec4 diffuseColor = vec4( 0.0, 0.0, 0.0, opacity );
#include <clipping_planes_fragment>
#include <logdepthbuf_fragment>
#include <normal_fragment_begin>
#include <normal_fragment_maps>
gl_FragColor = vec4( packNormalToRGB( normal ), diffuseColor.a );
#ifdef OPAQUE
gl_FragColor.a = 1.0;
#endif
}`;var xl=`#define PHONG
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
#include <uv_vertex>
#include <color_vertex>
#include <morphcolor_vertex>
#include <batching_vertex>
#include <beginnormal_vertex>
#include <morphinstance_vertex>
#include <morphnormal_vertex>
#include <skinbase_vertex>
#include <skinnormal_vertex>
#include <defaultnormal_vertex>
#include <normal_vertex>
#include <begin_vertex>
#include <morphtarget_vertex>
#include <skinning_vertex>
#include <displacementmap_vertex>
#include <project_vertex>
#include <logdepthbuf_vertex>
#include <clipping_planes_vertex>
vViewPosition = - mvPosition.xyz;
#include <worldpos_vertex>
#include <envmap_vertex>
#include <shadowmap_vertex>
#include <fog_vertex>
}`,Sl=`#define PHONG
uniform vec3 diffuse;
uniform vec3 emissive;
uniform vec3 specular;
uniform float shininess;
uniform float opacity;
#include <common>
#include <packing>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_phong_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
vec4 diffuseColor = vec4( diffuse, opacity );
#include <clipping_planes_fragment>
ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
vec3 totalEmissiveRadiance = emissive;
#include <logdepthbuf_fragment>
#include <map_fragment>
#include <color_fragment>
#include <alphamap_fragment>
#include <alphatest_fragment>
#include <alphahash_fragment>
#include <specularmap_fragment>
#include <normal_fragment_begin>
#include <normal_fragment_maps>
#include <emissivemap_fragment>
#include <lights_phong_fragment>
#include <lights_fragment_begin>
#include <lights_fragment_maps>
#include <lights_fragment_end>
#include <aomap_fragment>
vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + reflectedLight.directSpecular + reflectedLight.indirectSpecular + totalEmissiveRadiance;
#include <envmap_fragment>
#include <opaque_fragment>
#include <tonemapping_fragment>
#include <colorspace_fragment>
#include <fog_fragment>
#include <premultiplied_alpha_fragment>
#include <dithering_fragment>
}`;var El=`#define STANDARD
varying vec3 vViewPosition;
#ifdef USE_TRANSMISSION
varying vec3 vWorldPosition;
#endif
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
#include <uv_vertex>
#include <color_vertex>
#include <morphinstance_vertex>
#include <morphcolor_vertex>
#include <batching_vertex>
#include <beginnormal_vertex>
#include <morphnormal_vertex>
#include <skinbase_vertex>
#include <skinnormal_vertex>
#include <defaultnormal_vertex>
#include <normal_vertex>
#include <begin_vertex>
#include <morphtarget_vertex>
#include <skinning_vertex>
#include <displacementmap_vertex>
#include <project_vertex>
#include <logdepthbuf_vertex>
#include <clipping_planes_vertex>
vViewPosition = - mvPosition.xyz;
#include <worldpos_vertex>
#include <shadowmap_vertex>
#include <fog_vertex>
#ifdef USE_TRANSMISSION
vWorldPosition = worldPosition.xyz;
#endif
}`,Ml=`#define STANDARD
#ifdef PHYSICAL
#define IOR
#define USE_SPECULAR
#endif
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float roughness;
uniform float metalness;
uniform float opacity;
#ifdef IOR
uniform float ior;
#endif
#ifdef USE_SPECULAR
uniform float specularIntensity;
uniform vec3 specularColor;
#ifdef USE_SPECULAR_COLORMAP
uniform sampler2D specularColorMap;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
uniform sampler2D specularIntensityMap;
#endif
#endif
#ifdef USE_CLEARCOAT
uniform float clearcoat;
uniform float clearcoatRoughness;
#endif
#ifdef USE_DISPERSION
uniform float dispersion;
#endif
#ifdef USE_IRIDESCENCE
uniform float iridescence;
uniform float iridescenceIOR;
uniform float iridescenceThicknessMinimum;
uniform float iridescenceThicknessMaximum;
#endif
#ifdef USE_SHEEN
uniform vec3 sheenColor;
uniform float sheenRoughness;
#ifdef USE_SHEEN_COLORMAP
uniform sampler2D sheenColorMap;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
uniform sampler2D sheenRoughnessMap;
#endif
#endif
#ifdef USE_ANISOTROPY
uniform vec2 anisotropyVector;
#ifdef USE_ANISOTROPYMAP
uniform sampler2D anisotropyMap;
#endif
#endif
varying vec3 vViewPosition;
#include <common>
#include <packing>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <iridescence_fragment>
#include <cube_uv_reflection_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_physical_pars_fragment>
#include <transmission_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <clearcoat_pars_fragment>
#include <iridescence_pars_fragment>
#include <roughnessmap_pars_fragment>
#include <metalnessmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
vec4 diffuseColor = vec4( diffuse, opacity );
#include <clipping_planes_fragment>
ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
vec3 totalEmissiveRadiance = emissive;
#include <logdepthbuf_fragment>
#include <map_fragment>
#include <color_fragment>
#include <alphamap_fragment>
#include <alphatest_fragment>
#include <alphahash_fragment>
#include <roughnessmap_fragment>
#include <metalnessmap_fragment>
#include <normal_fragment_begin>
#include <normal_fragment_maps>
#include <clearcoat_normal_fragment_begin>
#include <clearcoat_normal_fragment_maps>
#include <emissivemap_fragment>
#include <lights_physical_fragment>
#include <lights_fragment_begin>
#include <lights_fragment_maps>
#include <lights_fragment_end>
#include <aomap_fragment>
vec3 totalDiffuse = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;
vec3 totalSpecular = reflectedLight.directSpecular + reflectedLight.indirectSpecular;
#include <transmission_fragment>
vec3 outgoingLight = totalDiffuse + totalSpecular + totalEmissiveRadiance;
#ifdef USE_SHEEN
float sheenEnergyComp = 1.0 - 0.157 * max3( material.sheenColor );
outgoingLight = outgoingLight * sheenEnergyComp + sheenSpecularDirect + sheenSpecularIndirect;
#endif
#ifdef USE_CLEARCOAT
float dotNVcc = saturate( dot( geometryClearcoatNormal, geometryViewDir ) );
vec3 Fcc = F_Schlick( material.clearcoatF0, material.clearcoatF90, dotNVcc );
outgoingLight = outgoingLight * ( 1.0 - material.clearcoat * Fcc ) + ( clearcoatSpecularDirect + clearcoatSpecularIndirect ) * material.clearcoat;
#endif
#include <opaque_fragment>
#include <tonemapping_fragment>
#include <colorspace_fragment>
#include <fog_fragment>
#include <premultiplied_alpha_fragment>
#include <dithering_fragment>
}`;var Tl=`#define TOON
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
#include <uv_vertex>
#include <color_vertex>
#include <morphinstance_vertex>
#include <morphcolor_vertex>
#include <batching_vertex>
#include <beginnormal_vertex>
#include <morphnormal_vertex>
#include <skinbase_vertex>
#include <skinnormal_vertex>
#include <defaultnormal_vertex>
#include <normal_vertex>
#include <begin_vertex>
#include <morphtarget_vertex>
#include <skinning_vertex>
#include <displacementmap_vertex>
#include <project_vertex>
#include <logdepthbuf_vertex>
#include <clipping_planes_vertex>
vViewPosition = - mvPosition.xyz;
#include <worldpos_vertex>
#include <shadowmap_vertex>
#include <fog_vertex>
}`,Al=`#define TOON
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float opacity;
#include <common>
#include <packing>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <gradientmap_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_toon_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
vec4 diffuseColor = vec4( diffuse, opacity );
#include <clipping_planes_fragment>
ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
vec3 totalEmissiveRadiance = emissive;
#include <logdepthbuf_fragment>
#include <map_fragment>
#include <color_fragment>
#include <alphamap_fragment>
#include <alphatest_fragment>
#include <alphahash_fragment>
#include <normal_fragment_begin>
#include <normal_fragment_maps>
#include <emissivemap_fragment>
#include <lights_toon_fragment>
#include <lights_fragment_begin>
#include <lights_fragment_maps>
#include <lights_fragment_end>
#include <aomap_fragment>
vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
#include <opaque_fragment>
#include <tonemapping_fragment>
#include <colorspace_fragment>
#include <fog_fragment>
#include <premultiplied_alpha_fragment>
#include <dithering_fragment>
}`;var Rl=`uniform float size;
uniform float scale;
#include <common>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
#ifdef USE_POINTS_UV
varying vec2 vUv;
uniform mat3 uvTransform;
#endif
void main() {
#ifdef USE_POINTS_UV
vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
#endif
#include <color_vertex>
#include <morphinstance_vertex>
#include <morphcolor_vertex>
#include <begin_vertex>
#include <morphtarget_vertex>
#include <project_vertex>
gl_PointSize = size;
#ifdef USE_SIZEATTENUATION
bool isPerspective = isPerspectiveMatrix( projectionMatrix );
if ( isPerspective ) gl_PointSize *= ( scale / - mvPosition.z );
#endif
#include <logdepthbuf_vertex>
#include <clipping_planes_vertex>
#include <worldpos_vertex>
#include <fog_vertex>
}`,Cl=`uniform vec3 diffuse;
uniform float opacity;
#include <common>
#include <color_pars_fragment>
#include <map_particle_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
vec4 diffuseColor = vec4( diffuse, opacity );
#include <clipping_planes_fragment>
vec3 outgoingLight = vec3( 0.0 );
#include <logdepthbuf_fragment>
#include <map_particle_fragment>
#include <color_fragment>
#include <alphatest_fragment>
#include <alphahash_fragment>
outgoingLight = diffuseColor.rgb;
#include <opaque_fragment>
#include <tonemapping_fragment>
#include <colorspace_fragment>
#include <fog_fragment>
#include <premultiplied_alpha_fragment>
}`;var bl=`#include <common>
#include <batching_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <shadowmap_pars_vertex>
void main() {
#include <batching_vertex>
#include <beginnormal_vertex>
#include <morphinstance_vertex>
#include <morphnormal_vertex>
#include <skinbase_vertex>
#include <skinnormal_vertex>
#include <defaultnormal_vertex>
#include <begin_vertex>
#include <morphtarget_vertex>
#include <skinning_vertex>
#include <project_vertex>
#include <logdepthbuf_vertex>
#include <worldpos_vertex>
#include <shadowmap_vertex>
#include <fog_vertex>
}`,yl=`uniform vec3 color;
uniform float opacity;
#include <common>
#include <packing>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <logdepthbuf_pars_fragment>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
void main() {
#include <logdepthbuf_fragment>
gl_FragColor = vec4( color, opacity * ( 1.0 - getShadowMask() ) );
#include <tonemapping_fragment>
#include <colorspace_fragment>
#include <fog_fragment>
}`;var Pl=`uniform float rotation;
uniform vec2 center;
#include <common>
#include <uv_pars_vertex>
#include <fog_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
#include <uv_vertex>
vec4 mvPosition = modelViewMatrix[ 3 ];
vec2 scale = vec2( length( modelMatrix[ 0 ].xyz ), length( modelMatrix[ 1 ].xyz ) );
#ifndef USE_SIZEATTENUATION
bool isPerspective = isPerspectiveMatrix( projectionMatrix );
if ( isPerspective ) scale *= - mvPosition.z;
#endif
vec2 alignedPosition = ( position.xy - ( center - vec2( 0.5 ) ) ) * scale;
vec2 rotatedPosition;
rotatedPosition.x = cos( rotation ) * alignedPosition.x - sin( rotation ) * alignedPosition.y;
rotatedPosition.y = sin( rotation ) * alignedPosition.x + cos( rotation ) * alignedPosition.y;
mvPosition.xy += rotatedPosition;
gl_Position = projectionMatrix * mvPosition;
#include <logdepthbuf_vertex>
#include <clipping_planes_vertex>
#include <fog_vertex>
}`,Ll=`uniform vec3 diffuse;
uniform float opacity;
#include <common>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
vec4 diffuseColor = vec4( diffuse, opacity );
#include <clipping_planes_fragment>
vec3 outgoingLight = vec3( 0.0 );
#include <logdepthbuf_fragment>
#include <map_fragment>
#include <alphamap_fragment>
#include <alphatest_fragment>
#include <alphahash_fragment>
outgoingLight = diffuseColor.rgb;
#include <opaque_fragment>
#include <tonemapping_fragment>
#include <colorspace_fragment>
#include <fog_fragment>
}`;var Ie={alphahash_fragment:Qa,alphahash_pars_fragment:ja,alphamap_fragment:es,alphamap_pars_fragment:ts,alphatest_fragment:ns,alphatest_pars_fragment:is,aomap_fragment:rs,aomap_pars_fragment:os,batching_pars_vertex:as,batching_vertex:ss,begin_vertex:cs,beginnormal_vertex:ls,bsdfs:fs,iridescence_fragment:us,bumpmap_pars_fragment:ds,clipping_planes_fragment:ps,clipping_planes_pars_fragment:hs,clipping_planes_pars_vertex:ms,clipping_planes_vertex:_s,color_fragment:gs,color_pars_fragment:vs,color_pars_vertex:xs,color_vertex:Ss,common:Es,cube_uv_reflection_fragment:Ms,defaultnormal_vertex:Ts,displacementmap_pars_vertex:As,displacementmap_vertex:Rs,emissivemap_fragment:Cs,emissivemap_pars_fragment:bs,colorspace_fragment:ys,colorspace_pars_fragment:Ps,envmap_fragment:Ls,envmap_common_pars_fragment:ws,envmap_pars_fragment:Us,envmap_pars_vertex:Ds,envmap_physical_pars_fragment:Ws,envmap_vertex:Is,fog_vertex:Ns,fog_pars_vertex:Fs,fog_fragment:Os,fog_pars_fragment:Bs,gradientmap_pars_fragment:Gs,lightmap_pars_fragment:Hs,lights_lambert_fragment:Vs,lights_lambert_pars_fragment:zs,lights_pars_begin:ks,lights_toon_fragment:Xs,lights_toon_pars_fragment:Ys,lights_phong_fragment:qs,lights_phong_pars_fragment:Ks,lights_physical_fragment:Zs,lights_physical_pars_fragment:Js,lights_fragment_begin:$s,lights_fragment_maps:Qs,lights_fragment_end:js,logdepthbuf_fragment:ec,logdepthbuf_pars_fragment:tc,logdepthbuf_pars_vertex:nc,logdepthbuf_vertex:ic,map_fragment:rc,map_pars_fragment:oc,map_particle_fragment:ac,map_particle_pars_fragment:sc,metalnessmap_fragment:cc,metalnessmap_pars_fragment:lc,morphinstance_vertex:fc,morphcolor_vertex:uc,morphnormal_vertex:dc,morphtarget_pars_vertex:pc,morphtarget_vertex:hc,normal_fragment_begin:mc,normal_fragment_maps:_c,normal_pars_fragment:gc,normal_pars_vertex:vc,normal_vertex:xc,normalmap_pars_fragment:Sc,clearcoat_normal_fragment_begin:Ec,clearcoat_normal_fragment_maps:Mc,clearcoat_pars_fragment:Tc,iridescence_pars_fragment:Ac,opaque_fragment:Rc,packing:Cc,premultiplied_alpha_fragment:bc,project_vertex:yc,dithering_fragment:Pc,dithering_pars_fragment:Lc,roughnessmap_fragment:wc,roughnessmap_pars_fragment:Uc,shadowmap_pars_fragment:Dc,shadowmap_pars_vertex:Ic,shadowmap_vertex:Nc,shadowmask_pars_fragment:Fc,skinbase_vertex:Oc,skinning_pars_vertex:Bc,skinning_vertex:Gc,skinnormal_vertex:Hc,specularmap_fragment:Vc,specularmap_pars_fragment:zc,tonemapping_fragment:kc,tonemapping_pars_fragment:Wc,transmission_fragment:Xc,transmission_pars_fragment:Yc,uv_pars_fragment:qc,uv_pars_vertex:Kc,uv_vertex:Zc,worldpos_vertex:Jc,background_vert:$c,background_frag:Qc,backgroundCube_vert:jc,backgroundCube_frag:el,cube_vert:tl,cube_frag:nl,depth_vert:il,depth_frag:rl,distanceRGBA_vert:ol,distanceRGBA_frag:al,equirect_vert:sl,equirect_frag:cl,linedashed_vert:ll,linedashed_frag:fl,meshbasic_vert:ul,meshbasic_frag:dl,meshlambert_vert:pl,meshlambert_frag:hl,meshmatcap_vert:ml,meshmatcap_frag:_l,meshnormal_vert:gl,meshnormal_frag:vl,meshphong_vert:xl,meshphong_frag:Sl,meshphysical_vert:El,meshphysical_frag:Ml,meshtoon_vert:Tl,meshtoon_frag:Al,points_vert:Rl,points_frag:Cl,shadow_vert:bl,shadow_frag:yl,sprite_vert:Pl,sprite_frag:Ll};var re={common:{diffuse:{value:new Ve(16777215)},opacity:{value:1},map:{value:null},mapTransform:{value:new Be},alphaMap:{value:null},alphaMapTransform:{value:new Be},alphaTest:{value:0}},specularmap:{specularMap:{value:null},specularMapTransform:{value:new Be}},envmap:{envMap:{value:null},envMapRotation:{value:new Be},flipEnvMap:{value:-1},reflectivity:{value:1},ior:{value:1.5},refractionRatio:{value:.98}},aomap:{aoMap:{value:null},aoMapIntensity:{value:1},aoMapTransform:{value:new Be}},lightmap:{lightMap:{value:null},lightMapIntensity:{value:1},lightMapTransform:{value:new Be}},bumpmap:{bumpMap:{value:null},bumpMapTransform:{value:new Be},bumpScale:{value:1}},normalmap:{normalMap:{value:null},normalMapTransform:{value:new Be},normalScale:{value:new se(1,1)}},displacementmap:{displacementMap:{value:null},displacementMapTransform:{value:new Be},displacementScale:{value:1},displacementBias:{value:0}},emissivemap:{emissiveMap:{value:null},emissiveMapTransform:{value:new Be}},metalnessmap:{metalnessMap:{value:null},metalnessMapTransform:{value:new Be}},roughnessmap:{roughnessMap:{value:null},roughnessMapTransform:{value:new Be}},gradientmap:{gradientMap:{value:null}},fog:{fogDensity:{value:25e-5},fogNear:{value:1},fogFar:{value:2e3},fogColor:{value:new Ve(16777215)}},lights:{ambientLightColor:{value:[]},lightProbe:{value:[]},directionalLights:{value:[],properties:{direction:{},color:{}}},directionalLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},directionalShadowMap:{value:[]},directionalShadowMatrix:{value:[]},spotLights:{value:[],properties:{color:{},position:{},direction:{},distance:{},coneCos:{},penumbraCos:{},decay:{}}},spotLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},spotLightMap:{value:[]},spotShadowMap:{value:[]},spotLightMatrix:{value:[]},pointLights:{value:[],properties:{color:{},position:{},decay:{},distance:{}}},pointLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{},shadowCameraNear:{},shadowCameraFar:{}}},pointShadowMap:{value:[]},pointShadowMatrix:{value:[]},hemisphereLights:{value:[],properties:{direction:{},skyColor:{},groundColor:{}}},rectAreaLights:{value:[],properties:{color:{},position:{},width:{},height:{}}},ltc_1:{value:null},ltc_2:{value:null}},points:{diffuse:{value:new Ve(16777215)},opacity:{value:1},size:{value:1},scale:{value:1},map:{value:null},alphaMap:{value:null},alphaMapTransform:{value:new Be},alphaTest:{value:0},uvTransform:{value:new Be}},sprite:{diffuse:{value:new Ve(16777215)},opacity:{value:1},center:{value:new se(.5,.5)},rotation:{value:0},map:{value:null},mapTransform:{value:new Be},alphaMap:{value:null},alphaMapTransform:{value:new Be},alphaTest:{value:0}}};var Ft={basic:{uniforms:Et([re.common,re.specularmap,re.envmap,re.aomap,re.lightmap,re.fog]),vertexShader:Ie.meshbasic_vert,fragmentShader:Ie.meshbasic_frag},lambert:{uniforms:Et([re.common,re.specularmap,re.envmap,re.aomap,re.lightmap,re.emissivemap,re.bumpmap,re.normalmap,re.displacementmap,re.fog,re.lights,{emissive:{value:new Ve(0)}}]),vertexShader:Ie.meshlambert_vert,fragmentShader:Ie.meshlambert_frag},phong:{uniforms:Et([re.common,re.specularmap,re.envmap,re.aomap,re.lightmap,re.emissivemap,re.bumpmap,re.normalmap,re.displacementmap,re.fog,re.lights,{emissive:{value:new Ve(0)},specular:{value:new Ve(1118481)},shininess:{value:30}}]),vertexShader:Ie.meshphong_vert,fragmentShader:Ie.meshphong_frag},standard:{uniforms:Et([re.common,re.envmap,re.aomap,re.lightmap,re.emissivemap,re.bumpmap,re.normalmap,re.displacementmap,re.roughnessmap,re.metalnessmap,re.fog,re.lights,{emissive:{value:new Ve(0)},roughness:{value:1},metalness:{value:0},envMapIntensity:{value:1}}]),vertexShader:Ie.meshphysical_vert,fragmentShader:Ie.meshphysical_frag},toon:{uniforms:Et([re.common,re.aomap,re.lightmap,re.emissivemap,re.bumpmap,re.normalmap,re.displacementmap,re.gradientmap,re.fog,re.lights,{emissive:{value:new Ve(0)}}]),vertexShader:Ie.meshtoon_vert,fragmentShader:Ie.meshtoon_frag},matcap:{uniforms:Et([re.common,re.bumpmap,re.normalmap,re.displacementmap,re.fog,{matcap:{value:null}}]),vertexShader:Ie.meshmatcap_vert,fragmentShader:Ie.meshmatcap_frag},points:{uniforms:Et([re.points,re.fog]),vertexShader:Ie.points_vert,fragmentShader:Ie.points_frag},dashed:{uniforms:Et([re.common,re.fog,{scale:{value:1},dashSize:{value:1},totalSize:{value:2}}]),vertexShader:Ie.linedashed_vert,fragmentShader:Ie.linedashed_frag},depth:{uniforms:Et([re.common,re.displacementmap]),vertexShader:Ie.depth_vert,fragmentShader:Ie.depth_frag},normal:{uniforms:Et([re.common,re.bumpmap,re.normalmap,re.displacementmap,{opacity:{value:1}}]),vertexShader:Ie.meshnormal_vert,fragmentShader:Ie.meshnormal_frag},sprite:{uniforms:Et([re.sprite,re.fog]),vertexShader:Ie.sprite_vert,fragmentShader:Ie.sprite_frag},background:{uniforms:{uvTransform:{value:new Be},t2D:{value:null},backgroundIntensity:{value:1}},vertexShader:Ie.background_vert,fragmentShader:Ie.background_frag},backgroundCube:{uniforms:{envMap:{value:null},flipEnvMap:{value:-1},backgroundBlurriness:{value:0},backgroundIntensity:{value:1},backgroundRotation:{value:new Be}},vertexShader:Ie.backgroundCube_vert,fragmentShader:Ie.backgroundCube_frag},cube:{uniforms:{tCube:{value:null},tFlip:{value:-1},opacity:{value:1}},vertexShader:Ie.cube_vert,fragmentShader:Ie.cube_frag},equirect:{uniforms:{tEquirect:{value:null}},vertexShader:Ie.equirect_vert,fragmentShader:Ie.equirect_frag},distanceRGBA:{uniforms:Et([re.common,re.displacementmap,{referencePosition:{value:new K},nearDistance:{value:1},farDistance:{value:1e3}}]),vertexShader:Ie.distanceRGBA_vert,fragmentShader:Ie.distanceRGBA_frag},shadow:{uniforms:Et([re.lights,re.fog,{color:{value:new Ve(0)},opacity:{value:1}}]),vertexShader:Ie.shadow_vert,fragmentShader:Ie.shadow_frag}};Ft.physical={uniforms:Et([Ft.standard.uniforms,{clearcoat:{value:0},clearcoatMap:{value:null},clearcoatMapTransform:{value:new Be},clearcoatNormalMap:{value:null},clearcoatNormalMapTransform:{value:new Be},clearcoatNormalScale:{value:new se(1,1)},clearcoatRoughness:{value:0},clearcoatRoughnessMap:{value:null},clearcoatRoughnessMapTransform:{value:new Be},dispersion:{value:0},iridescence:{value:0},iridescenceMap:{value:null},iridescenceMapTransform:{value:new Be},iridescenceIOR:{value:1.3},iridescenceThicknessMinimum:{value:100},iridescenceThicknessMaximum:{value:400},iridescenceThicknessMap:{value:null},iridescenceThicknessMapTransform:{value:new Be},sheen:{value:0},sheenColor:{value:new Ve(0)},sheenColorMap:{value:null},sheenColorMapTransform:{value:new Be},sheenRoughness:{value:1},sheenRoughnessMap:{value:null},sheenRoughnessMapTransform:{value:new Be},transmission:{value:0},transmissionMap:{value:null},transmissionMapTransform:{value:new Be},transmissionSamplerSize:{value:new se},transmissionSamplerMap:{value:null},thickness:{value:0},thicknessMap:{value:null},thicknessMapTransform:{value:new Be},attenuationDistance:{value:0},attenuationColor:{value:new Ve(0)},specularColor:{value:new Ve(1,1,1)},specularColorMap:{value:null},specularColorMapTransform:{value:new Be},specularIntensity:{value:1},specularIntensityMap:{value:null},specularIntensityMapTransform:{value:new Be},anisotropyVector:{value:new se},anisotropyMap:{value:null},anisotropyMapTransform:{value:new Be}}]),vertexShader:Ie.meshphysical_vert,fragmentShader:Ie.meshphysical_frag};var br={r:0,b:0,g:0},mn=new en,Gu=new Nt;function wl(t,e,n,i,r,o,a){let s=new Ve(0),d=o===!0?0:1,p,T,v=null,E=0,g=null;function A(S){let _=S.isScene===!0?S.background:null;return _&&_.isTexture&&(_=(S.backgroundBlurriness>0?n:e).get(_)),_}function b(S){let _=!1,L=A(S);L===null?c(s,d):L&&L.isColor&&(c(L,1),_=!0);let R=t.xr.getEnvironmentBlendMode();R==="additive"?i.buffers.color.setClear(0,0,0,1,a):R==="alpha-blend"&&i.buffers.color.setClear(0,0,0,0,a),(t.autoClear||_)&&(i.buffers.depth.setTest(!0),i.buffers.depth.setMask(!0),i.buffers.color.setMask(!0),t.clear(t.autoClearColor,t.autoClearDepth,t.autoClearStencil))}function l(S,_){let L=A(_);L&&(L.isCubeTexture||L.mapping===jt)?(T===void 0&&(T=new St(new Qt(1,1,1),new bt({name:"BackgroundCubeMaterial",uniforms:Bi(Ft.backgroundCube.uniforms),vertexShader:Ft.backgroundCube.vertexShader,fragmentShader:Ft.backgroundCube.fragmentShader,side:st,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),T.geometry.deleteAttribute("normal"),T.geometry.deleteAttribute("uv"),T.onBeforeRender=function(R,D,I){this.matrixWorld.copyPosition(I.matrixWorld)},Object.defineProperty(T.material,"envMap",{get:function(){return this.uniforms.envMap.value}}),r.update(T)),mn.copy(_.backgroundRotation),mn.x*=-1,mn.y*=-1,mn.z*=-1,L.isCubeTexture&&L.isRenderTargetTexture===!1&&(mn.y*=-1,mn.z*=-1),T.material.uniforms.envMap.value=L,T.material.uniforms.flipEnvMap.value=L.isCubeTexture&&L.isRenderTargetTexture===!1?-1:1,T.material.uniforms.backgroundBlurriness.value=_.backgroundBlurriness,T.material.uniforms.backgroundIntensity.value=_.backgroundIntensity,T.material.uniforms.backgroundRotation.value.setFromMatrix4(Gu.makeRotationFromEuler(mn)),T.material.toneMapped=$e.getTransfer(L.colorSpace)!==Xe,(v!==L||E!==L.version||g!==t.toneMapping)&&(T.material.needsUpdate=!0,v=L,E=L.version,g=t.toneMapping),T.layers.enableAll(),S.unshift(T,T.geometry,T.material,0,0,null)):L&&L.isTexture&&(p===void 0&&(p=new St(new pn(2,2),new bt({name:"BackgroundMaterial",uniforms:Bi(Ft.background.uniforms),vertexShader:Ft.background.vertexShader,fragmentShader:Ft.background.fragmentShader,side:kt,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),p.geometry.deleteAttribute("normal"),Object.defineProperty(p.material,"map",{get:function(){return this.uniforms.t2D.value}}),r.update(p)),p.material.uniforms.t2D.value=L,p.material.uniforms.backgroundIntensity.value=_.backgroundIntensity,p.material.toneMapped=$e.getTransfer(L.colorSpace)!==Xe,L.matrixAutoUpdate===!0&&L.updateMatrix(),p.material.uniforms.uvTransform.value.copy(L.matrix),(v!==L||E!==L.version||g!==t.toneMapping)&&(p.material.needsUpdate=!0,v=L,E=L.version,g=t.toneMapping),p.layers.enableAll(),S.unshift(p,p.geometry,p.material,0,0,null))}function c(S,_){S.getRGB(br,ur(t)),i.buffers.color.setClear(br.r,br.g,br.b,_,a)}function x(){T!==void 0&&(T.geometry.dispose(),T.material.dispose(),T=void 0),p!==void 0&&(p.geometry.dispose(),p.material.dispose(),p=void 0)}return{getClearColor:function(){return s},setClearColor:function(S,_=1){s.set(S),d=_,c(s,d)},getClearAlpha:function(){return d},setClearAlpha:function(S){d=S,c(s,d)},render:b,addToRenderList:l,dispose:x}}function Ul(t,e){let n=t.getParameter(t.MAX_VERTEX_ATTRIBS),i={},r=E(null),o=r,a=!1;function s(h,P,F,V,k){let q=!1,W=v(V,F,P);o!==W&&(o=W,p(o.object)),q=g(h,V,F,k),q&&A(h,V,F,k),k!==null&&e.update(k,t.ELEMENT_ARRAY_BUFFER),(q||a)&&(a=!1,_(h,P,F,V),k!==null&&t.bindBuffer(t.ELEMENT_ARRAY_BUFFER,e.get(k).buffer))}function d(){return t.createVertexArray()}function p(h){return t.bindVertexArray(h)}function T(h){return t.deleteVertexArray(h)}function v(h,P,F){let V=F.wireframe===!0,k=i[h.id];k===void 0&&(k={},i[h.id]=k);let q=k[P.id];q===void 0&&(q={},k[P.id]=q);let W=q[V];return W===void 0&&(W=E(d()),q[V]=W),W}function E(h){let P=[],F=[],V=[];for(let k=0;k<n;k++)P[k]=0,F[k]=0,V[k]=0;return{geometry:null,program:null,wireframe:!1,newAttributes:P,enabledAttributes:F,attributeDivisors:V,object:h,attributes:{},index:null}}function g(h,P,F,V){let k=o.attributes,q=P.attributes,W=0,ne=F.getAttributes();for(let H in ne)if(ne[H].location>=0){let de=k[H],Re=q[H];if(Re===void 0&&(H==="instanceMatrix"&&h.instanceMatrix&&(Re=h.instanceMatrix),H==="instanceColor"&&h.instanceColor&&(Re=h.instanceColor)),de===void 0||de.attribute!==Re||Re&&de.data!==Re.data)return!0;W++}return o.attributesNum!==W||o.index!==V}function A(h,P,F,V){let k={},q=P.attributes,W=0,ne=F.getAttributes();for(let H in ne)if(ne[H].location>=0){let de=q[H];de===void 0&&(H==="instanceMatrix"&&h.instanceMatrix&&(de=h.instanceMatrix),H==="instanceColor"&&h.instanceColor&&(de=h.instanceColor));let Re={};Re.attribute=de,de&&de.data&&(Re.data=de.data),k[H]=Re,W++}o.attributes=k,o.attributesNum=W,o.index=V}function b(){let h=o.newAttributes;for(let P=0,F=h.length;P<F;P++)h[P]=0}function l(h){c(h,0)}function c(h,P){let F=o.newAttributes,V=o.enabledAttributes,k=o.attributeDivisors;F[h]=1,V[h]===0&&(t.enableVertexAttribArray(h),V[h]=1),k[h]!==P&&(t.vertexAttribDivisor(h,P),k[h]=P)}function x(){let h=o.newAttributes,P=o.enabledAttributes;for(let F=0,V=P.length;F<V;F++)P[F]!==h[F]&&(t.disableVertexAttribArray(F),P[F]=0)}function S(h,P,F,V,k,q,W){W===!0?t.vertexAttribIPointer(h,P,F,k,q):t.vertexAttribPointer(h,P,F,V,k,q)}function _(h,P,F,V){b();let k=V.attributes,q=F.getAttributes(),W=P.defaultAttributeValues;for(let ne in q){let H=q[ne];if(H.location>=0){let le=k[ne];if(le===void 0&&(ne==="instanceMatrix"&&h.instanceMatrix&&(le=h.instanceMatrix),ne==="instanceColor"&&h.instanceColor&&(le=h.instanceColor)),le!==void 0){let de=le.normalized,Re=le.itemSize,Oe=e.get(le);if(Oe===void 0)continue;let Ze=Oe.buffer,je=Oe.type,ke=Oe.bytesPerElement,X=je===t.INT||je===t.UNSIGNED_INT||le.gpuType===En;if(le.isInterleavedBufferAttribute){let J=le.data,pe=J.stride,Le=le.offset;if(J.isInstancedInterleavedBuffer){for(let Me=0;Me<H.locationSize;Me++)c(H.location+Me,J.meshPerAttribute);h.isInstancedMesh!==!0&&V._maxInstanceCount===void 0&&(V._maxInstanceCount=J.meshPerAttribute*J.count)}else for(let Me=0;Me<H.locationSize;Me++)l(H.location+Me);t.bindBuffer(t.ARRAY_BUFFER,Ze);for(let Me=0;Me<H.locationSize;Me++)S(H.location+Me,Re/H.locationSize,je,de,pe*ke,(Le+Re/H.locationSize*Me)*ke,X)}else{if(le.isInstancedBufferAttribute){for(let J=0;J<H.locationSize;J++)c(H.location+J,le.meshPerAttribute);h.isInstancedMesh!==!0&&V._maxInstanceCount===void 0&&(V._maxInstanceCount=le.meshPerAttribute*le.count)}else for(let J=0;J<H.locationSize;J++)l(H.location+J);t.bindBuffer(t.ARRAY_BUFFER,Ze);for(let J=0;J<H.locationSize;J++)S(H.location+J,Re/H.locationSize,je,de,Re*ke,Re/H.locationSize*J*ke,X)}}else if(W!==void 0){let de=W[ne];if(de!==void 0)switch(de.length){case 2:t.vertexAttrib2fv(H.location,de);break;case 3:t.vertexAttrib3fv(H.location,de);break;case 4:t.vertexAttrib4fv(H.location,de);break;default:t.vertexAttrib1fv(H.location,de)}}}}x()}function L(){I();for(let h in i){let P=i[h];for(let F in P){let V=P[F];for(let k in V)T(V[k].object),delete V[k];delete P[F]}delete i[h]}}function R(h){if(i[h.id]===void 0)return;let P=i[h.id];for(let F in P){let V=P[F];for(let k in V)T(V[k].object),delete V[k];delete P[F]}delete i[h.id]}function D(h){for(let P in i){let F=i[P];if(F[h.id]===void 0)continue;let V=F[h.id];for(let k in V)T(V[k].object),delete V[k];delete F[h.id]}}function I(){m(),a=!0,o!==r&&(o=r,p(o.object))}function m(){r.geometry=null,r.program=null,r.wireframe=!1}return{setup:s,reset:I,resetDefaultState:m,dispose:L,releaseStatesOfGeometry:R,releaseStatesOfProgram:D,initAttributes:b,enableAttribute:l,disableUnusedAttributes:x}}function Dl(t,e,n){let i;function r(p){i=p}function o(p,T){t.drawArrays(i,p,T),n.update(T,i,1)}function a(p,T,v){v!==0&&(t.drawArraysInstanced(i,p,T,v),n.update(T,i,v))}function s(p,T,v){if(v===0)return;e.get("WEBGL_multi_draw").multiDrawArraysWEBGL(i,p,0,T,0,v);let g=0;for(let A=0;A<v;A++)g+=T[A];n.update(g,i,1)}function d(p,T,v,E){if(v===0)return;let g=e.get("WEBGL_multi_draw");if(g===null)for(let A=0;A<p.length;A++)a(p[A],T[A],E[A]);else{g.multiDrawArraysInstancedWEBGL(i,p,0,T,0,E,0,v);let A=0;for(let b=0;b<v;b++)A+=T[b]*E[b];n.update(A,i,1)}}this.setMode=r,this.render=o,this.renderInstances=a,this.renderMultiDraw=s,this.renderMultiDrawInstances=d}function Il(t,e,n,i){let r;function o(){if(r!==void 0)return r;if(e.has("EXT_texture_filter_anisotropic")===!0){let D=e.get("EXT_texture_filter_anisotropic");r=t.getParameter(D.MAX_TEXTURE_MAX_ANISOTROPY_EXT)}else r=0;return r}function a(D){return!(D!==ht&&i.convert(D)!==t.getParameter(t.IMPLEMENTATION_COLOR_READ_FORMAT))}function s(D){let I=D===Gt&&(e.has("EXT_color_buffer_half_float")||e.has("EXT_color_buffer_float"));return!(D!==xt&&i.convert(D)!==t.getParameter(t.IMPLEMENTATION_COLOR_READ_TYPE)&&D!==Ct&&!I)}function d(D){if(D==="highp"){if(t.getShaderPrecisionFormat(t.VERTEX_SHADER,t.HIGH_FLOAT).precision>0&&t.getShaderPrecisionFormat(t.FRAGMENT_SHADER,t.HIGH_FLOAT).precision>0)return"highp";D="mediump"}return D==="mediump"&&t.getShaderPrecisionFormat(t.VERTEX_SHADER,t.MEDIUM_FLOAT).precision>0&&t.getShaderPrecisionFormat(t.FRAGMENT_SHADER,t.MEDIUM_FLOAT).precision>0?"mediump":"lowp"}let p=n.precision!==void 0?n.precision:"highp",T=d(p);T!==p&&(console.warn("THREE.WebGLRenderer:",p,"not supported, using",T,"instead."),p=T);let v=n.logarithmicDepthBuffer===!0,E=n.reversedDepthBuffer===!0&&e.has("EXT_clip_control"),g=t.getParameter(t.MAX_TEXTURE_IMAGE_UNITS),A=t.getParameter(t.MAX_VERTEX_TEXTURE_IMAGE_UNITS),b=t.getParameter(t.MAX_TEXTURE_SIZE),l=t.getParameter(t.MAX_CUBE_MAP_TEXTURE_SIZE),c=t.getParameter(t.MAX_VERTEX_ATTRIBS),x=t.getParameter(t.MAX_VERTEX_UNIFORM_VECTORS),S=t.getParameter(t.MAX_VARYING_VECTORS),_=t.getParameter(t.MAX_FRAGMENT_UNIFORM_VECTORS),L=A>0,R=t.getParameter(t.MAX_SAMPLES);return{isWebGL2:!0,getMaxAnisotropy:o,getMaxPrecision:d,textureFormatReadable:a,textureTypeReadable:s,precision:p,logarithmicDepthBuffer:v,reversedDepthBuffer:E,maxTextures:g,maxVertexTextures:A,maxTextureSize:b,maxCubemapSize:l,maxAttributes:c,maxVertexUniforms:x,maxVaryings:S,maxFragmentUniforms:_,vertexTextures:L,maxSamples:R}}function Nl(t){let e=this,n=null,i=0,r=!1,o=!1,a=new oo,s=new Be,d={value:null,needsUpdate:!1};this.uniform=d,this.numPlanes=0,this.numIntersection=0,this.init=function(v,E){let g=v.length!==0||E||i!==0||r;return r=E,i=v.length,g},this.beginShadows=function(){o=!0,T(null)},this.endShadows=function(){o=!1},this.setGlobalState=function(v,E){n=T(v,E,0)},this.setState=function(v,E,g){let A=v.clippingPlanes,b=v.clipIntersection,l=v.clipShadows,c=t.get(v);if(!r||A===null||A.length===0||o&&!l)o?T(null):p();else{let x=o?0:i,S=x*4,_=c.clippingState||null;d.value=_,_=T(A,E,S,g);for(let L=0;L!==S;++L)_[L]=n[L];c.clippingState=_,this.numIntersection=b?this.numPlanes:0,this.numPlanes+=x}};function p(){d.value!==n&&(d.value=n,d.needsUpdate=i>0),e.numPlanes=i,e.numIntersection=0}function T(v,E,g,A){let b=v!==null?v.length:0,l=null;if(b!==0){if(l=d.value,A!==!0||l===null){let c=g+b*4,x=E.matrixWorldInverse;s.getNormalMatrix(x),(l===null||l.length<c)&&(l=new Float32Array(c));for(let S=0,_=g;S!==b;++S,_+=4)a.copy(v[S]).applyMatrix4(x,s),a.normal.toArray(l,_),l[_+3]=a.constant}d.value=l,d.needsUpdate=!0}return e.numPlanes=b,e.numIntersection=0,l}}var Gn=-90,Hn=1,yr=class extends $t{constructor(e,n,i){super(),this.type="CubeCamera",this.renderTarget=i,this.coordinateSystem=null,this.activeMipmapLevel=0;let r=new gt(Gn,Hn,e,n);r.layers=this.layers,this.add(r);let o=new gt(Gn,Hn,e,n);o.layers=this.layers,this.add(o);let a=new gt(Gn,Hn,e,n);a.layers=this.layers,this.add(a);let s=new gt(Gn,Hn,e,n);s.layers=this.layers,this.add(s);let d=new gt(Gn,Hn,e,n);d.layers=this.layers,this.add(d);let p=new gt(Gn,Hn,e,n);p.layers=this.layers,this.add(p)}updateCoordinateSystem(){let e=this.coordinateSystem,n=this.children.concat(),[i,r,o,a,s,d]=n;for(let p of n)this.remove(p);if(e===Ni)i.up.set(0,1,0),i.lookAt(1,0,0),r.up.set(0,1,0),r.lookAt(-1,0,0),o.up.set(0,0,-1),o.lookAt(0,1,0),a.up.set(0,0,1),a.lookAt(0,-1,0),s.up.set(0,1,0),s.lookAt(0,0,1),d.up.set(0,1,0),d.lookAt(0,0,-1);else if(e===La)i.up.set(0,-1,0),i.lookAt(-1,0,0),r.up.set(0,-1,0),r.lookAt(1,0,0),o.up.set(0,0,1),o.lookAt(0,1,0),a.up.set(0,0,-1),a.lookAt(0,-1,0),s.up.set(0,-1,0),s.lookAt(0,0,1),d.up.set(0,-1,0),d.lookAt(0,0,-1);else throw new Error("THREE.CubeCamera.updateCoordinateSystem(): Invalid coordinate system: "+e);for(let p of n)this.add(p),p.updateMatrixWorld()}update(e,n){this.parent===null&&this.updateMatrixWorld();let{renderTarget:i,activeMipmapLevel:r}=this;this.coordinateSystem!==e.coordinateSystem&&(this.coordinateSystem=e.coordinateSystem,this.updateCoordinateSystem());let[o,a,s,d,p,T]=this.children,v=e.getRenderTarget(),E=e.getActiveCubeFace(),g=e.getActiveMipmapLevel(),A=e.xr.enabled;e.xr.enabled=!1;let b=i.texture.generateMipmaps;i.texture.generateMipmaps=!1,e.setRenderTarget(i,0,r),e.render(n,o),e.setRenderTarget(i,1,r),e.render(n,a),e.setRenderTarget(i,2,r),e.render(n,s),e.setRenderTarget(i,3,r),e.render(n,d),e.setRenderTarget(i,4,r),e.render(n,p),i.texture.generateMipmaps=b,e.setRenderTarget(i,5,r),e.render(n,T),e.setRenderTarget(v,E,g),e.xr.enabled=A,i.texture.needsPMREMUpdate=!0}};var Vn=class extends mt{constructor(e=[],n=Bt,i,r,o,a,s,d,p,T){super(e,n,i,r,o,a,s,d,p,T),this.isCubeTexture=!0,this.flipY=!1}get images(){return this.image}set images(e){this.image=e}};var Pr=class extends Mt{constructor(e=1,n={}){super(e,e,n),this.isWebGLCubeRenderTarget=!0;let i={width:e,height:e,depth:1},r=[i,i,i,i,i,i];this.texture=new Vn(r),this._setTextureOptions(n),this.texture.isRenderTargetTexture=!0}fromEquirectangularTexture(e,n){this.texture.type=n.type,this.texture.colorSpace=n.colorSpace,this.texture.generateMipmaps=n.generateMipmaps,this.texture.minFilter=n.minFilter,this.texture.magFilter=n.magFilter;let i={uniforms:{tEquirect:{value:null}},vertexShader:`

				varying vec3 vWorldDirection;

				vec3 transformDirection( in vec3 dir, in mat4 matrix ) {

					return normalize( ( matrix * vec4( dir, 0.0 ) ).xyz );

				}

				void main() {

					vWorldDirection = transformDirection( position, modelMatrix );

					#include <begin_vertex>
					#include <project_vertex>

				}
			`,fragmentShader:`

				uniform sampler2D tEquirect;

				varying vec3 vWorldDirection;

				#include <common>

				void main() {

					vec3 direction = normalize( vWorldDirection );

					vec2 sampleUV = equirectUv( direction );

					gl_FragColor = texture2D( tEquirect, sampleUV );

				}
			`},r=new Qt(5,5,5),o=new bt({name:"CubemapFromEquirect",uniforms:Bi(i.uniforms),vertexShader:i.vertexShader,fragmentShader:i.fragmentShader,side:st,blending:Lt});o.uniforms.tEquirect.value=n;let a=new St(r,o),s=n.minFilter;return n.minFilter===Wt&&(n.minFilter=Rt),new yr(1,10,this).update(e,a),n.minFilter=s,a.geometry.dispose(),a.material.dispose(),this}clear(e,n=!0,i=!0,r=!0){let o=e.getRenderTarget();for(let a=0;a<6;a++)e.setRenderTarget(this,a),e.clear(n,i,r);e.setRenderTarget(o)}};function Fl(t){let e=new WeakMap;function n(a,s){return s===ni?a.mapping=Bt:s===ii&&(a.mapping=Vt),a}function i(a){if(a&&a.isTexture){let s=a.mapping;if(s===ni||s===ii)if(e.has(a)){let d=e.get(a).texture;return n(d,a.mapping)}else{let d=a.image;if(d&&d.height>0){let p=new Pr(d.height);return p.fromEquirectangularTexture(t,a),e.set(a,p),a.addEventListener("dispose",r),n(p.texture,a.mapping)}else return null}}return a}function r(a){let s=a.target;s.removeEventListener("dispose",r);let d=e.get(s);d!==void 0&&(e.delete(s),d.dispose())}function o(){e=new WeakMap}return{get:i,dispose:o}}var kn=4,Ol=[.125,.215,.35,.446,.526,.582],gn=20,Uo=new ao,Bl=new Ve,Do=null,Io=0,No=0,Fo=!1,_n=(1+Math.sqrt(5))/2,zn=1/_n,Gl=[new K(-_n,zn,0),new K(_n,zn,0),new K(-zn,0,_n),new K(zn,0,_n),new K(0,_n,-zn),new K(0,_n,zn),new K(-1,1,-1),new K(1,1,-1),new K(-1,1,1),new K(1,1,1)],Hu=new K,Xi=class{constructor(e){this._renderer=e,this._pingPongRenderTarget=null,this._lodMax=0,this._cubeSize=0,this._lodPlanes=[],this._sizeLods=[],this._sigmas=[],this._blurMaterial=null,this._cubemapMaterial=null,this._equirectMaterial=null,this._compileMaterial(this._blurMaterial)}fromScene(e,n=0,i=.1,r=100,o={}){let{size:a=256,position:s=Hu}=o;Do=this._renderer.getRenderTarget(),Io=this._renderer.getActiveCubeFace(),No=this._renderer.getActiveMipmapLevel(),Fo=this._renderer.xr.enabled,this._renderer.xr.enabled=!1,this._setSize(a);let d=this._allocateTargets();return d.depthBuffer=!0,this._sceneToCubeUV(e,i,r,d,s),n>0&&this._blur(d,0,0,n),this._applyPMREM(d),this._cleanup(d),d}fromEquirectangular(e,n=null){return this._fromTexture(e,n)}fromCubemap(e,n=null){return this._fromTexture(e,n)}compileCubemapShader(){this._cubemapMaterial===null&&(this._cubemapMaterial=zl(),this._compileMaterial(this._cubemapMaterial))}compileEquirectangularShader(){this._equirectMaterial===null&&(this._equirectMaterial=Vl(),this._compileMaterial(this._equirectMaterial))}dispose(){this._dispose(),this._cubemapMaterial!==null&&this._cubemapMaterial.dispose(),this._equirectMaterial!==null&&this._equirectMaterial.dispose()}_setSize(e){this._lodMax=Math.floor(Math.log2(e)),this._cubeSize=Math.pow(2,this._lodMax)}_dispose(){this._blurMaterial!==null&&this._blurMaterial.dispose(),this._pingPongRenderTarget!==null&&this._pingPongRenderTarget.dispose();for(let e=0;e<this._lodPlanes.length;e++)this._lodPlanes[e].dispose()}_cleanup(e){this._renderer.setRenderTarget(Do,Io,No),this._renderer.xr.enabled=Fo,e.scissorTest=!1,Lr(e,0,0,e.width,e.height)}_fromTexture(e,n){e.mapping===Bt||e.mapping===Vt?this._setSize(e.image.length===0?16:e.image[0].width||e.image[0].image.width):this._setSize(e.image.width/4),Do=this._renderer.getRenderTarget(),Io=this._renderer.getActiveCubeFace(),No=this._renderer.getActiveMipmapLevel(),Fo=this._renderer.xr.enabled,this._renderer.xr.enabled=!1;let i=n||this._allocateTargets();return this._textureToCubeUV(e,i),this._applyPMREM(i),this._cleanup(i),i}_allocateTargets(){let e=3*Math.max(this._cubeSize,112),n=4*this._cubeSize,i={magFilter:Rt,minFilter:Rt,generateMipmaps:!1,type:Gt,format:ht,colorSpace:Jt,depthBuffer:!1},r=Hl(e,n,i);if(this._pingPongRenderTarget===null||this._pingPongRenderTarget.width!==e||this._pingPongRenderTarget.height!==n){this._pingPongRenderTarget!==null&&this._dispose(),this._pingPongRenderTarget=Hl(e,n,i);let{_lodMax:o}=this;({sizeLods:this._sizeLods,lodPlanes:this._lodPlanes,sigmas:this._sigmas}=Vu(o)),this._blurMaterial=zu(o,e,n)}return r}_compileMaterial(e){let n=new St(this._lodPlanes[0],e);this._renderer.compile(n,Uo)}_sceneToCubeUV(e,n,i,r,o){let d=new gt(90,1,n,i),p=[1,-1,1,1,1,1],T=[1,1,1,-1,-1,-1],v=this._renderer,E=v.autoClear,g=v.toneMapping;v.getClearColor(Bl),v.toneMapping=wt,v.autoClear=!1,v.state.buffers.depth.getReversed()&&(v.setRenderTarget(r),v.clearDepth(),v.setRenderTarget(null));let b=new so({name:"PMREM.Background",side:st,depthWrite:!1,depthTest:!1}),l=new St(new Qt,b),c=!1,x=e.background;x?x.isColor&&(b.color.copy(x),e.background=null,c=!0):(b.color.copy(Bl),c=!0);for(let S=0;S<6;S++){let _=S%3;_===0?(d.up.set(0,p[S],0),d.position.set(o.x,o.y,o.z),d.lookAt(o.x+T[S],o.y,o.z)):_===1?(d.up.set(0,0,p[S]),d.position.set(o.x,o.y,o.z),d.lookAt(o.x,o.y+T[S],o.z)):(d.up.set(0,p[S],0),d.position.set(o.x,o.y,o.z),d.lookAt(o.x,o.y,o.z+T[S]));let L=this._cubeSize;Lr(r,_*L,S>2?L:0,L,L),v.setRenderTarget(r),c&&v.render(l,d),v.render(e,d)}l.geometry.dispose(),l.material.dispose(),v.toneMapping=g,v.autoClear=E,e.background=x}_textureToCubeUV(e,n){let i=this._renderer,r=e.mapping===Bt||e.mapping===Vt;r?(this._cubemapMaterial===null&&(this._cubemapMaterial=zl()),this._cubemapMaterial.uniforms.flipEnvMap.value=e.isRenderTargetTexture===!1?-1:1):this._equirectMaterial===null&&(this._equirectMaterial=Vl());let o=r?this._cubemapMaterial:this._equirectMaterial,a=new St(this._lodPlanes[0],o),s=o.uniforms;s.envMap.value=e;let d=this._cubeSize;Lr(n,0,0,3*d,2*d),i.setRenderTarget(n),i.render(a,Uo)}_applyPMREM(e){let n=this._renderer,i=n.autoClear;n.autoClear=!1;let r=this._lodPlanes.length;for(let o=1;o<r;o++){let a=Math.sqrt(this._sigmas[o]*this._sigmas[o]-this._sigmas[o-1]*this._sigmas[o-1]),s=Gl[(r-o-1)%Gl.length];this._blur(e,o-1,o,a,s)}n.autoClear=i}_blur(e,n,i,r,o){let a=this._pingPongRenderTarget;this._halfBlur(e,a,n,i,r,"latitudinal",o),this._halfBlur(a,e,i,i,r,"longitudinal",o)}_halfBlur(e,n,i,r,o,a,s){let d=this._renderer,p=this._blurMaterial;a!=="latitudinal"&&a!=="longitudinal"&&console.error("blur direction must be either latitudinal or longitudinal!");let T=3,v=new St(this._lodPlanes[r],p),E=p.uniforms,g=this._sizeLods[i]-1,A=isFinite(o)?Math.PI/(2*g):2*Math.PI/(2*gn-1),b=o/A,l=isFinite(o)?1+Math.floor(T*b):gn;l>gn&&console.warn(`sigmaRadians, ${o}, is too large and will clip, as it requested ${l} samples when the maximum is set to ${gn}`);let c=[],x=0;for(let D=0;D<gn;++D){let I=D/b,m=Math.exp(-I*I/2);c.push(m),D===0?x+=m:D<l&&(x+=2*m)}for(let D=0;D<c.length;D++)c[D]=c[D]/x;E.envMap.value=e.texture,E.samples.value=l,E.weights.value=c,E.latitudinal.value=a==="latitudinal",s&&(E.poleAxis.value=s);let{_lodMax:S}=this;E.dTheta.value=A,E.mipInt.value=S-i;let _=this._sizeLods[r],L=3*_*(r>S-kn?r-S+kn:0),R=4*(this._cubeSize-_);Lr(n,L,R,3*_,2*_),d.setRenderTarget(n),d.render(v,Uo)}};function Vu(t){let e=[],n=[],i=[],r=t,o=t-kn+1+Ol.length;for(let a=0;a<o;a++){let s=Math.pow(2,r);n.push(s);let d=1/s;a>t-kn?d=Ol[a-t+kn-1]:a===0&&(d=0),i.push(d);let p=1/(s-2),T=-p,v=1+p,E=[T,T,v,T,v,v,T,T,v,v,T,v],g=6,A=6,b=3,l=2,c=1,x=new Float32Array(b*A*g),S=new Float32Array(l*A*g),_=new Float32Array(c*A*g);for(let R=0;R<g;R++){let D=R%3*2/3-1,I=R>2?0:-1,m=[D,I,0,D+2/3,I,0,D+2/3,I+1,0,D,I,0,D+2/3,I+1,0,D,I+1,0];x.set(m,b*A*R),S.set(E,l*A*R);let h=[R,R,R,R,R,R];_.set(h,c*A*R)}let L=new Ye;L.setAttribute("position",new ln(x,b)),L.setAttribute("uv",new ln(S,l)),L.setAttribute("faceIndex",new ln(_,c)),e.push(L),r>kn&&r--}return{lodPlanes:e,sizeLods:n,sigmas:i}}function Hl(t,e,n){let i=new Mt(t,e,n);return i.texture.mapping=jt,i.texture.name="PMREM.cubeUv",i.scissorTest=!0,i}function Lr(t,e,n,i,r){t.viewport.set(e,n,i,r),t.scissor.set(e,n,i,r)}function zu(t,e,n){let i=new Float32Array(gn),r=new K(0,1,0);return new bt({name:"SphericalGaussianBlur",defines:{n:gn,CUBEUV_TEXEL_WIDTH:1/e,CUBEUV_TEXEL_HEIGHT:1/n,CUBEUV_MAX_MIP:`${t}.0`},uniforms:{envMap:{value:null},samples:{value:1},weights:{value:i},latitudinal:{value:!1},dTheta:{value:0},mipInt:{value:0},poleAxis:{value:r}},vertexShader:Oo(),fragmentShader:`

			precision mediump float;
			precision mediump int;

			varying vec3 vOutputDirection;

			uniform sampler2D envMap;
			uniform int samples;
			uniform float weights[ n ];
			uniform bool latitudinal;
			uniform float dTheta;
			uniform float mipInt;
			uniform vec3 poleAxis;

			#define ENVMAP_TYPE_CUBE_UV
			#include <cube_uv_reflection_fragment>

			vec3 getSample( float theta, vec3 axis ) {

				float cosTheta = cos( theta );
				// Rodrigues' axis-angle rotation
				vec3 sampleDirection = vOutputDirection * cosTheta
					+ cross( axis, vOutputDirection ) * sin( theta )
					+ axis * dot( axis, vOutputDirection ) * ( 1.0 - cosTheta );

				return bilinearCubeUV( envMap, sampleDirection, mipInt );

			}

			void main() {

				vec3 axis = latitudinal ? poleAxis : cross( poleAxis, vOutputDirection );

				if ( all( equal( axis, vec3( 0.0 ) ) ) ) {

					axis = vec3( vOutputDirection.z, 0.0, - vOutputDirection.x );

				}

				axis = normalize( axis );

				gl_FragColor = vec4( 0.0, 0.0, 0.0, 1.0 );
				gl_FragColor.rgb += weights[ 0 ] * getSample( 0.0, axis );

				for ( int i = 1; i < n; i++ ) {

					if ( i >= samples ) {

						break;

					}

					float theta = dTheta * float( i );
					gl_FragColor.rgb += weights[ i ] * getSample( -1.0 * theta, axis );
					gl_FragColor.rgb += weights[ i ] * getSample( theta, axis );

				}

			}
		`,blending:Lt,depthTest:!1,depthWrite:!1})}function Vl(){return new bt({name:"EquirectangularToCubeUV",uniforms:{envMap:{value:null}},vertexShader:Oo(),fragmentShader:`

			precision mediump float;
			precision mediump int;

			varying vec3 vOutputDirection;

			uniform sampler2D envMap;

			#include <common>

			void main() {

				vec3 outputDirection = normalize( vOutputDirection );
				vec2 uv = equirectUv( outputDirection );

				gl_FragColor = vec4( texture2D ( envMap, uv ).rgb, 1.0 );

			}
		`,blending:Lt,depthTest:!1,depthWrite:!1})}function zl(){return new bt({name:"CubemapToCubeUV",uniforms:{envMap:{value:null},flipEnvMap:{value:-1}},vertexShader:Oo(),fragmentShader:`

			precision mediump float;
			precision mediump int;

			uniform float flipEnvMap;

			varying vec3 vOutputDirection;

			uniform samplerCube envMap;

			void main() {

				gl_FragColor = textureCube( envMap, vec3( flipEnvMap * vOutputDirection.x, vOutputDirection.yz ) );

			}
		`,blending:Lt,depthTest:!1,depthWrite:!1})}function Oo(){return`

		precision mediump float;
		precision mediump int;

		attribute float faceIndex;

		varying vec3 vOutputDirection;

		// RH coordinate system; PMREM face-indexing convention
		vec3 getDirection( vec2 uv, float face ) {

			uv = 2.0 * uv - 1.0;

			vec3 direction = vec3( uv, 1.0 );

			if ( face == 0.0 ) {

				direction = direction.zyx; // ( 1, v, u ) pos x

			} else if ( face == 1.0 ) {

				direction = direction.xzy;
				direction.xz *= -1.0; // ( -u, 1, -v ) pos y

			} else if ( face == 2.0 ) {

				direction.x *= -1.0; // ( -u, v, 1 ) pos z

			} else if ( face == 3.0 ) {

				direction = direction.zyx;
				direction.xz *= -1.0; // ( -1, v, -u ) neg x

			} else if ( face == 4.0 ) {

				direction = direction.xzy;
				direction.xy *= -1.0; // ( -u, -1, v ) neg y

			} else if ( face == 5.0 ) {

				direction.z *= -1.0; // ( u, v, -1 ) neg z

			}

			return direction;

		}

		void main() {

			vOutputDirection = getDirection( uv, faceIndex );
			gl_Position = vec4( position, 1.0 );

		}
	`}function kl(t){let e=new WeakMap,n=null;function i(s){if(s&&s.isTexture){let d=s.mapping,p=d===ni||d===ii,T=d===Bt||d===Vt;if(p||T){let v=e.get(s),E=v!==void 0?v.texture.pmremVersion:0;if(s.isRenderTargetTexture&&s.pmremVersion!==E)return n===null&&(n=new Xi(t)),v=p?n.fromEquirectangular(s,v):n.fromCubemap(s,v),v.texture.pmremVersion=s.pmremVersion,e.set(s,v),v.texture;if(v!==void 0)return v.texture;{let g=s.image;return p&&g&&g.height>0||T&&g&&r(g)?(n===null&&(n=new Xi(t)),v=p?n.fromEquirectangular(s):n.fromCubemap(s),v.texture.pmremVersion=s.pmremVersion,e.set(s,v),s.addEventListener("dispose",o),v.texture):null}}}return s}function r(s){let d=0,p=6;for(let T=0;T<p;T++)s[T]!==void 0&&d++;return d===p}function o(s){let d=s.target;d.removeEventListener("dispose",o);let p=e.get(d);p!==void 0&&(e.delete(d),p.dispose())}function a(){e=new WeakMap,n!==null&&(n.dispose(),n=null)}return{get:i,dispose:a}}function Wl(t){let e={};function n(i){if(e[i]!==void 0)return e[i];let r;switch(i){case"WEBGL_depth_texture":r=t.getExtension("WEBGL_depth_texture")||t.getExtension("MOZ_WEBGL_depth_texture")||t.getExtension("WEBKIT_WEBGL_depth_texture");break;case"EXT_texture_filter_anisotropic":r=t.getExtension("EXT_texture_filter_anisotropic")||t.getExtension("MOZ_EXT_texture_filter_anisotropic")||t.getExtension("WEBKIT_EXT_texture_filter_anisotropic");break;case"WEBGL_compressed_texture_s3tc":r=t.getExtension("WEBGL_compressed_texture_s3tc")||t.getExtension("MOZ_WEBGL_compressed_texture_s3tc")||t.getExtension("WEBKIT_WEBGL_compressed_texture_s3tc");break;case"WEBGL_compressed_texture_pvrtc":r=t.getExtension("WEBGL_compressed_texture_pvrtc")||t.getExtension("WEBKIT_WEBGL_compressed_texture_pvrtc");break;default:r=t.getExtension(i)}return e[i]=r,r}return{has:function(i){return n(i)!==null},init:function(){n("EXT_color_buffer_float"),n("WEBGL_clip_cull_distance"),n("OES_texture_float_linear"),n("EXT_color_buffer_half_float"),n("WEBGL_multisampled_render_to_texture"),n("WEBGL_render_shared_exponent")},get:function(i){let r=n(i);return r===null&&Oi("THREE.WebGLRenderer: "+i+" extension not supported."),r}}}function Xl(t,e,n,i){let r={},o=new WeakMap;function a(v){let E=v.target;E.index!==null&&e.remove(E.index);for(let A in E.attributes)e.remove(E.attributes[A]);E.removeEventListener("dispose",a),delete r[E.id];let g=o.get(E);g&&(e.remove(g),o.delete(E)),i.releaseStatesOfGeometry(E),E.isInstancedBufferGeometry===!0&&delete E._maxInstanceCount,n.memory.geometries--}function s(v,E){return r[E.id]===!0||(E.addEventListener("dispose",a),r[E.id]=!0,n.memory.geometries++),E}function d(v){let E=v.attributes;for(let g in E)e.update(E[g],t.ARRAY_BUFFER)}function p(v){let E=[],g=v.index,A=v.attributes.position,b=0;if(g!==null){let x=g.array;b=g.version;for(let S=0,_=x.length;S<_;S+=3){let L=x[S+0],R=x[S+1],D=x[S+2];E.push(L,R,R,D,D,L)}}else if(A!==void 0){let x=A.array;b=A.version;for(let S=0,_=x.length/3-1;S<_;S+=3){let L=S+0,R=S+1,D=S+2;E.push(L,R,R,D,D,L)}}else return;let l=new(Ia(E)?Ga:Ba)(E,1);l.version=b;let c=o.get(v);c&&e.remove(c),o.set(v,l)}function T(v){let E=o.get(v);if(E){let g=v.index;g!==null&&E.version<g.version&&p(v)}else p(v);return o.get(v)}return{get:s,update:d,getWireframeAttribute:T}}function Yl(t,e,n){let i;function r(E){i=E}let o,a;function s(E){o=E.type,a=E.bytesPerElement}function d(E,g){t.drawElements(i,g,o,E*a),n.update(g,i,1)}function p(E,g,A){A!==0&&(t.drawElementsInstanced(i,g,o,E*a,A),n.update(g,i,A))}function T(E,g,A){if(A===0)return;e.get("WEBGL_multi_draw").multiDrawElementsWEBGL(i,g,0,o,E,0,A);let l=0;for(let c=0;c<A;c++)l+=g[c];n.update(l,i,1)}function v(E,g,A,b){if(A===0)return;let l=e.get("WEBGL_multi_draw");if(l===null)for(let c=0;c<E.length;c++)p(E[c]/a,g[c],b[c]);else{l.multiDrawElementsInstancedWEBGL(i,g,0,o,E,0,b,0,A);let c=0;for(let x=0;x<A;x++)c+=g[x]*b[x];n.update(c,i,1)}}this.setMode=r,this.setIndex=s,this.render=d,this.renderInstances=p,this.renderMultiDraw=T,this.renderMultiDrawInstances=v}function ql(t){let e={geometries:0,textures:0},n={frame:0,calls:0,triangles:0,points:0,lines:0};function i(o,a,s){switch(n.calls++,a){case t.TRIANGLES:n.triangles+=s*(o/3);break;case t.LINES:n.lines+=s*(o/2);break;case t.LINE_STRIP:n.lines+=s*(o-1);break;case t.LINE_LOOP:n.lines+=s*o;break;case t.POINTS:n.points+=s*o;break;default:console.error("THREE.WebGLInfo: Unknown draw mode:",a);break}}function r(){n.calls=0,n.triangles=0,n.points=0,n.lines=0}return{memory:e,render:n,programs:null,autoReset:!0,reset:r,update:i}}var Wn=class extends mt{constructor(e=null,n=1,i=1,r=1){super(null),this.isDataArrayTexture=!0,this.image={data:e,width:n,height:i,depth:r},this.magFilter=pt,this.minFilter=pt,this.wrapR=cn,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1,this.layerUpdates=new Set}addLayerUpdate(e){this.layerUpdates.add(e)}clearLayerUpdates(){this.layerUpdates.clear()}};function Kl(t,e,n){let i=new WeakMap,r=new rt;function o(a,s,d){let p=a.morphTargetInfluences,T=s.morphAttributes.position||s.morphAttributes.normal||s.morphAttributes.color,v=T!==void 0?T.length:0,E=i.get(s);if(E===void 0||E.count!==v){let m=function(){D.dispose(),i.delete(s),s.removeEventListener("dispose",m)};E!==void 0&&E.texture.dispose();let g=s.morphAttributes.position!==void 0,A=s.morphAttributes.normal!==void 0,b=s.morphAttributes.color!==void 0,l=s.morphAttributes.position||[],c=s.morphAttributes.normal||[],x=s.morphAttributes.color||[],S=0;g===!0&&(S=1),A===!0&&(S=2),b===!0&&(S=3);let _=s.attributes.position.count*S,L=1;_>e.maxTextureSize&&(L=Math.ceil(_/e.maxTextureSize),_=e.maxTextureSize);let R=new Float32Array(_*L*4*v),D=new Wn(R,_,L,v);D.type=Ct,D.needsUpdate=!0;let I=S*4;for(let h=0;h<v;h++){let P=l[h],F=c[h],V=x[h],k=_*L*4*h;for(let q=0;q<P.count;q++){let W=q*I;g===!0&&(r.fromBufferAttribute(P,q),R[k+W+0]=r.x,R[k+W+1]=r.y,R[k+W+2]=r.z,R[k+W+3]=0),A===!0&&(r.fromBufferAttribute(F,q),R[k+W+4]=r.x,R[k+W+5]=r.y,R[k+W+6]=r.z,R[k+W+7]=0),b===!0&&(r.fromBufferAttribute(V,q),R[k+W+8]=r.x,R[k+W+9]=r.y,R[k+W+10]=r.z,R[k+W+11]=V.itemSize===4?r.w:1)}}E={count:v,texture:D,size:new se(_,L)},i.set(s,E),s.addEventListener("dispose",m)}if(a.isInstancedMesh===!0&&a.morphTexture!==null)d.getUniforms().setValue(t,"morphTexture",a.morphTexture,n);else{let g=0;for(let b=0;b<p.length;b++)g+=p[b];let A=s.morphTargetsRelative?1:1-g;d.getUniforms().setValue(t,"morphTargetBaseInfluence",A),d.getUniforms().setValue(t,"morphTargetInfluences",p)}d.getUniforms().setValue(t,"morphTargetsTexture",E.texture,n),d.getUniforms().setValue(t,"morphTargetsTextureSize",E.size)}return{update:o}}function Zl(t,e,n,i){let r=new WeakMap;function o(d){let p=i.render.frame,T=d.geometry,v=e.get(d,T);if(r.get(v)!==p&&(e.update(v),r.set(v,p)),d.isInstancedMesh&&(d.hasEventListener("dispose",s)===!1&&d.addEventListener("dispose",s),r.get(d)!==p&&(n.update(d.instanceMatrix,t.ARRAY_BUFFER),d.instanceColor!==null&&n.update(d.instanceColor,t.ARRAY_BUFFER),r.set(d,p))),d.isSkinnedMesh){let E=d.skeleton;r.get(E)!==p&&(E.update(),r.set(E,p))}return v}function a(){r=new WeakMap}function s(d){let p=d.target;p.removeEventListener("dispose",s),n.remove(p.instanceMatrix),p.instanceColor!==null&&n.remove(p.instanceColor)}return{update:o,dispose:a}}var wr=class extends mt{constructor(e=null,n=1,i=1,r=1){super(null),this.isData3DTexture=!0,this.image={data:e,width:n,height:i,depth:r},this.magFilter=pt,this.minFilter=pt,this.wrapR=cn,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}};var rf=new mt,Jl=new fn(1,1),of=new Wn,af=new wr,sf=new Vn,$l=[],Ql=[],jl=new Float32Array(16),ef=new Float32Array(9),tf=new Float32Array(4);function Xn(t,e,n){let i=t[0];if(i<=0||i>0)return t;let r=e*n,o=$l[r];if(o===void 0&&(o=new Float32Array(r),$l[r]=o),e!==0){i.toArray(o,0);for(let a=1,s=0;a!==e;++a)s+=n,t[a].toArray(o,s)}return o}function ft(t,e){if(t.length!==e.length)return!1;for(let n=0,i=t.length;n<i;n++)if(t[n]!==e[n])return!1;return!0}function ut(t,e){for(let n=0,i=e.length;n<i;n++)t[n]=e[n]}function Ur(t,e){let n=Ql[e];n===void 0&&(n=new Int32Array(e),Ql[e]=n);for(let i=0;i!==e;++i)n[i]=t.allocateTextureUnit();return n}function ku(t,e){let n=this.cache;n[0]!==e&&(t.uniform1f(this.addr,e),n[0]=e)}function Wu(t,e){let n=this.cache;if(e.x!==void 0)(n[0]!==e.x||n[1]!==e.y)&&(t.uniform2f(this.addr,e.x,e.y),n[0]=e.x,n[1]=e.y);else{if(ft(n,e))return;t.uniform2fv(this.addr,e),ut(n,e)}}function Xu(t,e){let n=this.cache;if(e.x!==void 0)(n[0]!==e.x||n[1]!==e.y||n[2]!==e.z)&&(t.uniform3f(this.addr,e.x,e.y,e.z),n[0]=e.x,n[1]=e.y,n[2]=e.z);else if(e.r!==void 0)(n[0]!==e.r||n[1]!==e.g||n[2]!==e.b)&&(t.uniform3f(this.addr,e.r,e.g,e.b),n[0]=e.r,n[1]=e.g,n[2]=e.b);else{if(ft(n,e))return;t.uniform3fv(this.addr,e),ut(n,e)}}function Yu(t,e){let n=this.cache;if(e.x!==void 0)(n[0]!==e.x||n[1]!==e.y||n[2]!==e.z||n[3]!==e.w)&&(t.uniform4f(this.addr,e.x,e.y,e.z,e.w),n[0]=e.x,n[1]=e.y,n[2]=e.z,n[3]=e.w);else{if(ft(n,e))return;t.uniform4fv(this.addr,e),ut(n,e)}}function qu(t,e){let n=this.cache,i=e.elements;if(i===void 0){if(ft(n,e))return;t.uniformMatrix2fv(this.addr,!1,e),ut(n,e)}else{if(ft(n,i))return;tf.set(i),t.uniformMatrix2fv(this.addr,!1,tf),ut(n,i)}}function Ku(t,e){let n=this.cache,i=e.elements;if(i===void 0){if(ft(n,e))return;t.uniformMatrix3fv(this.addr,!1,e),ut(n,e)}else{if(ft(n,i))return;ef.set(i),t.uniformMatrix3fv(this.addr,!1,ef),ut(n,i)}}function Zu(t,e){let n=this.cache,i=e.elements;if(i===void 0){if(ft(n,e))return;t.uniformMatrix4fv(this.addr,!1,e),ut(n,e)}else{if(ft(n,i))return;jl.set(i),t.uniformMatrix4fv(this.addr,!1,jl),ut(n,i)}}function Ju(t,e){let n=this.cache;n[0]!==e&&(t.uniform1i(this.addr,e),n[0]=e)}function $u(t,e){let n=this.cache;if(e.x!==void 0)(n[0]!==e.x||n[1]!==e.y)&&(t.uniform2i(this.addr,e.x,e.y),n[0]=e.x,n[1]=e.y);else{if(ft(n,e))return;t.uniform2iv(this.addr,e),ut(n,e)}}function Qu(t,e){let n=this.cache;if(e.x!==void 0)(n[0]!==e.x||n[1]!==e.y||n[2]!==e.z)&&(t.uniform3i(this.addr,e.x,e.y,e.z),n[0]=e.x,n[1]=e.y,n[2]=e.z);else{if(ft(n,e))return;t.uniform3iv(this.addr,e),ut(n,e)}}function ju(t,e){let n=this.cache;if(e.x!==void 0)(n[0]!==e.x||n[1]!==e.y||n[2]!==e.z||n[3]!==e.w)&&(t.uniform4i(this.addr,e.x,e.y,e.z,e.w),n[0]=e.x,n[1]=e.y,n[2]=e.z,n[3]=e.w);else{if(ft(n,e))return;t.uniform4iv(this.addr,e),ut(n,e)}}function ed(t,e){let n=this.cache;n[0]!==e&&(t.uniform1ui(this.addr,e),n[0]=e)}function td(t,e){let n=this.cache;if(e.x!==void 0)(n[0]!==e.x||n[1]!==e.y)&&(t.uniform2ui(this.addr,e.x,e.y),n[0]=e.x,n[1]=e.y);else{if(ft(n,e))return;t.uniform2uiv(this.addr,e),ut(n,e)}}function nd(t,e){let n=this.cache;if(e.x!==void 0)(n[0]!==e.x||n[1]!==e.y||n[2]!==e.z)&&(t.uniform3ui(this.addr,e.x,e.y,e.z),n[0]=e.x,n[1]=e.y,n[2]=e.z);else{if(ft(n,e))return;t.uniform3uiv(this.addr,e),ut(n,e)}}function id(t,e){let n=this.cache;if(e.x!==void 0)(n[0]!==e.x||n[1]!==e.y||n[2]!==e.z||n[3]!==e.w)&&(t.uniform4ui(this.addr,e.x,e.y,e.z,e.w),n[0]=e.x,n[1]=e.y,n[2]=e.z,n[3]=e.w);else{if(ft(n,e))return;t.uniform4uiv(this.addr,e),ut(n,e)}}function rd(t,e,n){let i=this.cache,r=n.allocateTextureUnit();i[0]!==r&&(t.uniform1i(this.addr,r),i[0]=r);let o;this.type===t.SAMPLER_2D_SHADOW?(Jl.compareFunction=ar,o=Jl):o=rf,n.setTexture2D(e||o,r)}function od(t,e,n){let i=this.cache,r=n.allocateTextureUnit();i[0]!==r&&(t.uniform1i(this.addr,r),i[0]=r),n.setTexture3D(e||af,r)}function ad(t,e,n){let i=this.cache,r=n.allocateTextureUnit();i[0]!==r&&(t.uniform1i(this.addr,r),i[0]=r),n.setTextureCube(e||sf,r)}function sd(t,e,n){let i=this.cache,r=n.allocateTextureUnit();i[0]!==r&&(t.uniform1i(this.addr,r),i[0]=r),n.setTexture2DArray(e||of,r)}function cd(t){switch(t){case 5126:return ku;case 35664:return Wu;case 35665:return Xu;case 35666:return Yu;case 35674:return qu;case 35675:return Ku;case 35676:return Zu;case 5124:case 35670:return Ju;case 35667:case 35671:return $u;case 35668:case 35672:return Qu;case 35669:case 35673:return ju;case 5125:return ed;case 36294:return td;case 36295:return nd;case 36296:return id;case 35678:case 36198:case 36298:case 36306:case 35682:return rd;case 35679:case 36299:case 36307:return od;case 35680:case 36300:case 36308:case 36293:return ad;case 36289:case 36303:case 36311:case 36292:return sd}}function ld(t,e){t.uniform1fv(this.addr,e)}function fd(t,e){let n=Xn(e,this.size,2);t.uniform2fv(this.addr,n)}function ud(t,e){let n=Xn(e,this.size,3);t.uniform3fv(this.addr,n)}function dd(t,e){let n=Xn(e,this.size,4);t.uniform4fv(this.addr,n)}function pd(t,e){let n=Xn(e,this.size,4);t.uniformMatrix2fv(this.addr,!1,n)}function hd(t,e){let n=Xn(e,this.size,9);t.uniformMatrix3fv(this.addr,!1,n)}function md(t,e){let n=Xn(e,this.size,16);t.uniformMatrix4fv(this.addr,!1,n)}function _d(t,e){t.uniform1iv(this.addr,e)}function gd(t,e){t.uniform2iv(this.addr,e)}function vd(t,e){t.uniform3iv(this.addr,e)}function xd(t,e){t.uniform4iv(this.addr,e)}function Sd(t,e){t.uniform1uiv(this.addr,e)}function Ed(t,e){t.uniform2uiv(this.addr,e)}function Md(t,e){t.uniform3uiv(this.addr,e)}function Td(t,e){t.uniform4uiv(this.addr,e)}function Ad(t,e,n){let i=this.cache,r=e.length,o=Ur(n,r);ft(i,o)||(t.uniform1iv(this.addr,o),ut(i,o));for(let a=0;a!==r;++a)n.setTexture2D(e[a]||rf,o[a])}function Rd(t,e,n){let i=this.cache,r=e.length,o=Ur(n,r);ft(i,o)||(t.uniform1iv(this.addr,o),ut(i,o));for(let a=0;a!==r;++a)n.setTexture3D(e[a]||af,o[a])}function Cd(t,e,n){let i=this.cache,r=e.length,o=Ur(n,r);ft(i,o)||(t.uniform1iv(this.addr,o),ut(i,o));for(let a=0;a!==r;++a)n.setTextureCube(e[a]||sf,o[a])}function bd(t,e,n){let i=this.cache,r=e.length,o=Ur(n,r);ft(i,o)||(t.uniform1iv(this.addr,o),ut(i,o));for(let a=0;a!==r;++a)n.setTexture2DArray(e[a]||of,o[a])}function yd(t){switch(t){case 5126:return ld;case 35664:return fd;case 35665:return ud;case 35666:return dd;case 35674:return pd;case 35675:return hd;case 35676:return md;case 5124:case 35670:return _d;case 35667:case 35671:return gd;case 35668:case 35672:return vd;case 35669:case 35673:return xd;case 5125:return Sd;case 36294:return Ed;case 36295:return Md;case 36296:return Td;case 35678:case 36198:case 36298:case 36306:case 35682:return Ad;case 35679:case 36299:case 36307:return Rd;case 35680:case 36300:case 36308:case 36293:return Cd;case 36289:case 36303:case 36311:case 36292:return bd}}var Go=class{constructor(e,n,i){this.id=e,this.addr=i,this.cache=[],this.type=n.type,this.setValue=cd(n.type)}},Ho=class{constructor(e,n,i){this.id=e,this.addr=i,this.cache=[],this.type=n.type,this.size=n.size,this.setValue=yd(n.type)}},Vo=class{constructor(e){this.id=e,this.seq=[],this.map={}}setValue(e,n,i){let r=this.seq;for(let o=0,a=r.length;o!==a;++o){let s=r[o];s.setValue(e,n[s.id],i)}}},Bo=/(\w+)(\])?(\[|\.)?/g;function nf(t,e){t.seq.push(e),t.map[e.id]=e}function Pd(t,e,n){let i=t.name,r=i.length;for(Bo.lastIndex=0;;){let o=Bo.exec(i),a=Bo.lastIndex,s=o[1],d=o[2]==="]",p=o[3];if(d&&(s=s|0),p===void 0||p==="["&&a+2===r){nf(n,p===void 0?new Go(s,t,e):new Ho(s,t,e));break}else{let v=n.map[s];v===void 0&&(v=new Vo(s),nf(n,v)),n=v}}}var nn=class{constructor(e,n){this.seq=[],this.map={};let i=e.getProgramParameter(n,e.ACTIVE_UNIFORMS);for(let r=0;r<i;++r){let o=e.getActiveUniform(n,r),a=e.getUniformLocation(n,o.name);Pd(o,a,this)}}setValue(e,n,i,r){let o=this.map[n];o!==void 0&&o.setValue(e,i,r)}setOptional(e,n,i){let r=n[i];r!==void 0&&this.setValue(e,i,r)}static upload(e,n,i,r){for(let o=0,a=n.length;o!==a;++o){let s=n[o],d=i[s.id];d.needsUpdate!==!1&&s.setValue(e,d.value,r)}}static seqWithValue(e,n){let i=[];for(let r=0,o=e.length;r!==o;++r){let a=e[r];a.id in n&&i.push(a)}return i}};function zo(t,e,n){let i=t.createShader(e);return t.shaderSource(i,n),t.compileShader(i),i}var Ld=37297,wd=0;function Ud(t,e){let n=t.split(`
`),i=[],r=Math.max(e-6,0),o=Math.min(e+6,n.length);for(let a=r;a<o;a++){let s=a+1;i.push(`${s===e?">":" "} ${s}: ${n[a]}`)}return i.join(`
`)}var cf=new Be;function Dd(t){$e._getMatrix(cf,$e.workingColorSpace,t);let e=`mat3( ${cf.elements.map(n=>n.toFixed(4))} )`;switch($e.getTransfer(t)){case or:return[e,"LinearTransferOETF"];case Xe:return[e,"sRGBTransferOETF"];default:return console.warn("THREE.WebGLProgram: Unsupported color space: ",t),[e,"LinearTransferOETF"]}}function lf(t,e,n){let i=t.getShaderParameter(e,t.COMPILE_STATUS),o=(t.getShaderInfoLog(e)||"").trim();if(i&&o==="")return"";let a=/ERROR: 0:(\d+)/.exec(o);if(a){let s=parseInt(a[1]);return n.toUpperCase()+`

`+o+`

`+Ud(t.getShaderSource(e),s)}else return o}function Id(t,e){let n=Dd(e);return[`vec4 ${t}( vec4 value ) {`,`	return ${n[1]}( vec4( value.rgb * ${n[0]}, value.a ) );`,"}"].join(`
`)}function Nd(t,e){let n;switch(e){case da:n="Linear";break;case pa:n="Reinhard";break;case ha:n="Cineon";break;case to:n="ACESFilmic";break;case _a:n="AgX";break;case ga:n="Neutral";break;case ma:n="Custom";break;default:console.warn("THREE.WebGLProgram: Unsupported toneMapping:",e),n="Linear"}return"vec3 "+t+"( vec3 color ) { return "+n+"ToneMapping( color ); }"}var Dr=new K;function Fd(){$e.getLuminanceCoefficients(Dr);let t=Dr.x.toFixed(4),e=Dr.y.toFixed(4),n=Dr.z.toFixed(4);return["float luminance( const in vec3 rgb ) {",`	const vec3 weights = vec3( ${t}, ${e}, ${n} );`,"	return dot( weights, rgb );","}"].join(`
`)}function Od(t){return[t.extensionClipCullDistance?"#extension GL_ANGLE_clip_cull_distance : require":"",t.extensionMultiDraw?"#extension GL_ANGLE_multi_draw : require":""].filter(Yi).join(`
`)}function Bd(t){let e=[];for(let n in t){let i=t[n];i!==!1&&e.push("#define "+n+" "+i)}return e.join(`
`)}function Gd(t,e){let n={},i=t.getProgramParameter(e,t.ACTIVE_ATTRIBUTES);for(let r=0;r<i;r++){let o=t.getActiveAttrib(e,r),a=o.name,s=1;o.type===t.FLOAT_MAT2&&(s=2),o.type===t.FLOAT_MAT3&&(s=3),o.type===t.FLOAT_MAT4&&(s=4),n[a]={type:o.type,location:t.getAttribLocation(e,a),locationSize:s}}return n}function Yi(t){return t!==""}function ff(t,e){let n=e.numSpotLightShadows+e.numSpotLightMaps-e.numSpotLightShadowsWithMaps;return t.replace(/NUM_DIR_LIGHTS/g,e.numDirLights).replace(/NUM_SPOT_LIGHTS/g,e.numSpotLights).replace(/NUM_SPOT_LIGHT_MAPS/g,e.numSpotLightMaps).replace(/NUM_SPOT_LIGHT_COORDS/g,n).replace(/NUM_RECT_AREA_LIGHTS/g,e.numRectAreaLights).replace(/NUM_POINT_LIGHTS/g,e.numPointLights).replace(/NUM_HEMI_LIGHTS/g,e.numHemiLights).replace(/NUM_DIR_LIGHT_SHADOWS/g,e.numDirLightShadows).replace(/NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS/g,e.numSpotLightShadowsWithMaps).replace(/NUM_SPOT_LIGHT_SHADOWS/g,e.numSpotLightShadows).replace(/NUM_POINT_LIGHT_SHADOWS/g,e.numPointLightShadows)}function uf(t,e){return t.replace(/NUM_CLIPPING_PLANES/g,e.numClippingPlanes).replace(/UNION_CLIPPING_PLANES/g,e.numClippingPlanes-e.numClipIntersection)}var Hd=/^[ \t]*#include +<([\w\d./]+)>/gm;function ko(t){return t.replace(Hd,zd)}var Vd=new Map;function zd(t,e){let n=Ie[e];if(n===void 0){let i=Vd.get(e);if(i!==void 0)n=Ie[i],console.warn('THREE.WebGLRenderer: Shader chunk "%s" has been deprecated. Use "%s" instead.',e,i);else throw new Error("Can not resolve #include <"+e+">")}return ko(n)}var kd=/#pragma unroll_loop_start\s+for\s*\(\s*int\s+i\s*=\s*(\d+)\s*;\s*i\s*<\s*(\d+)\s*;\s*i\s*\+\+\s*\)\s*{([\s\S]+?)}\s+#pragma unroll_loop_end/g;function df(t){return t.replace(kd,Wd)}function Wd(t,e,n,i){let r="";for(let o=parseInt(e);o<parseInt(n);o++)r+=i.replace(/\[\s*i\s*\]/g,"[ "+o+" ]").replace(/UNROLLED_LOOP_INDEX/g,o);return r}function pf(t){let e=`precision ${t.precision} float;
	precision ${t.precision} int;
	precision ${t.precision} sampler2D;
	precision ${t.precision} samplerCube;
	precision ${t.precision} sampler3D;
	precision ${t.precision} sampler2DArray;
	precision ${t.precision} sampler2DShadow;
	precision ${t.precision} samplerCubeShadow;
	precision ${t.precision} sampler2DArrayShadow;
	precision ${t.precision} isampler2D;
	precision ${t.precision} isampler3D;
	precision ${t.precision} isamplerCube;
	precision ${t.precision} isampler2DArray;
	precision ${t.precision} usampler2D;
	precision ${t.precision} usampler3D;
	precision ${t.precision} usamplerCube;
	precision ${t.precision} usampler2DArray;
	`;return t.precision==="highp"?e+=`
#define HIGH_PRECISION`:t.precision==="mediump"?e+=`
#define MEDIUM_PRECISION`:t.precision==="lowp"&&(e+=`
#define LOW_PRECISION`),e}function Xd(t){let e="SHADOWMAP_TYPE_BASIC";return t.shadowMapType===Zi?e="SHADOWMAP_TYPE_PCF":t.shadowMapType===Vr?e="SHADOWMAP_TYPE_PCF_SOFT":t.shadowMapType===Ot&&(e="SHADOWMAP_TYPE_VSM"),e}function Yd(t){let e="ENVMAP_TYPE_CUBE";if(t.envMap)switch(t.envMapMode){case Bt:case Vt:e="ENVMAP_TYPE_CUBE";break;case jt:e="ENVMAP_TYPE_CUBE_UV";break}return e}function qd(t){let e="ENVMAP_MODE_REFLECTION";if(t.envMap)switch(t.envMapMode){case Vt:e="ENVMAP_MODE_REFRACTION";break}return e}function Kd(t){let e="ENVMAP_BLENDING_NONE";if(t.envMap)switch(t.combine){case la:e="ENVMAP_BLENDING_MULTIPLY";break;case fa:e="ENVMAP_BLENDING_MIX";break;case ua:e="ENVMAP_BLENDING_ADD";break}return e}function Zd(t){let e=t.envMapCubeUVHeight;if(e===null)return null;let n=Math.log2(e)-2,i=1/e;return{texelWidth:1/(3*Math.max(Math.pow(2,n),112)),texelHeight:i,maxMip:n}}function hf(t,e,n,i){let r=t.getContext(),o=n.defines,a=n.vertexShader,s=n.fragmentShader,d=Xd(n),p=Yd(n),T=qd(n),v=Kd(n),E=Zd(n),g=Od(n),A=Bd(o),b=r.createProgram(),l,c,x=n.glslVersion?"#version "+n.glslVersion+`
`:"";n.isRawShaderMaterial?(l=["#define SHADER_TYPE "+n.shaderType,"#define SHADER_NAME "+n.shaderName,A].filter(Yi).join(`
`),l.length>0&&(l+=`
`),c=["#define SHADER_TYPE "+n.shaderType,"#define SHADER_NAME "+n.shaderName,A].filter(Yi).join(`
`),c.length>0&&(c+=`
`)):(l=[pf(n),"#define SHADER_TYPE "+n.shaderType,"#define SHADER_NAME "+n.shaderName,A,n.extensionClipCullDistance?"#define USE_CLIP_DISTANCE":"",n.batching?"#define USE_BATCHING":"",n.batchingColor?"#define USE_BATCHING_COLOR":"",n.instancing?"#define USE_INSTANCING":"",n.instancingColor?"#define USE_INSTANCING_COLOR":"",n.instancingMorph?"#define USE_INSTANCING_MORPH":"",n.useFog&&n.fog?"#define USE_FOG":"",n.useFog&&n.fogExp2?"#define FOG_EXP2":"",n.map?"#define USE_MAP":"",n.envMap?"#define USE_ENVMAP":"",n.envMap?"#define "+T:"",n.lightMap?"#define USE_LIGHTMAP":"",n.aoMap?"#define USE_AOMAP":"",n.bumpMap?"#define USE_BUMPMAP":"",n.normalMap?"#define USE_NORMALMAP":"",n.normalMapObjectSpace?"#define USE_NORMALMAP_OBJECTSPACE":"",n.normalMapTangentSpace?"#define USE_NORMALMAP_TANGENTSPACE":"",n.displacementMap?"#define USE_DISPLACEMENTMAP":"",n.emissiveMap?"#define USE_EMISSIVEMAP":"",n.anisotropy?"#define USE_ANISOTROPY":"",n.anisotropyMap?"#define USE_ANISOTROPYMAP":"",n.clearcoatMap?"#define USE_CLEARCOATMAP":"",n.clearcoatRoughnessMap?"#define USE_CLEARCOAT_ROUGHNESSMAP":"",n.clearcoatNormalMap?"#define USE_CLEARCOAT_NORMALMAP":"",n.iridescenceMap?"#define USE_IRIDESCENCEMAP":"",n.iridescenceThicknessMap?"#define USE_IRIDESCENCE_THICKNESSMAP":"",n.specularMap?"#define USE_SPECULARMAP":"",n.specularColorMap?"#define USE_SPECULAR_COLORMAP":"",n.specularIntensityMap?"#define USE_SPECULAR_INTENSITYMAP":"",n.roughnessMap?"#define USE_ROUGHNESSMAP":"",n.metalnessMap?"#define USE_METALNESSMAP":"",n.alphaMap?"#define USE_ALPHAMAP":"",n.alphaHash?"#define USE_ALPHAHASH":"",n.transmission?"#define USE_TRANSMISSION":"",n.transmissionMap?"#define USE_TRANSMISSIONMAP":"",n.thicknessMap?"#define USE_THICKNESSMAP":"",n.sheenColorMap?"#define USE_SHEEN_COLORMAP":"",n.sheenRoughnessMap?"#define USE_SHEEN_ROUGHNESSMAP":"",n.mapUv?"#define MAP_UV "+n.mapUv:"",n.alphaMapUv?"#define ALPHAMAP_UV "+n.alphaMapUv:"",n.lightMapUv?"#define LIGHTMAP_UV "+n.lightMapUv:"",n.aoMapUv?"#define AOMAP_UV "+n.aoMapUv:"",n.emissiveMapUv?"#define EMISSIVEMAP_UV "+n.emissiveMapUv:"",n.bumpMapUv?"#define BUMPMAP_UV "+n.bumpMapUv:"",n.normalMapUv?"#define NORMALMAP_UV "+n.normalMapUv:"",n.displacementMapUv?"#define DISPLACEMENTMAP_UV "+n.displacementMapUv:"",n.metalnessMapUv?"#define METALNESSMAP_UV "+n.metalnessMapUv:"",n.roughnessMapUv?"#define ROUGHNESSMAP_UV "+n.roughnessMapUv:"",n.anisotropyMapUv?"#define ANISOTROPYMAP_UV "+n.anisotropyMapUv:"",n.clearcoatMapUv?"#define CLEARCOATMAP_UV "+n.clearcoatMapUv:"",n.clearcoatNormalMapUv?"#define CLEARCOAT_NORMALMAP_UV "+n.clearcoatNormalMapUv:"",n.clearcoatRoughnessMapUv?"#define CLEARCOAT_ROUGHNESSMAP_UV "+n.clearcoatRoughnessMapUv:"",n.iridescenceMapUv?"#define IRIDESCENCEMAP_UV "+n.iridescenceMapUv:"",n.iridescenceThicknessMapUv?"#define IRIDESCENCE_THICKNESSMAP_UV "+n.iridescenceThicknessMapUv:"",n.sheenColorMapUv?"#define SHEEN_COLORMAP_UV "+n.sheenColorMapUv:"",n.sheenRoughnessMapUv?"#define SHEEN_ROUGHNESSMAP_UV "+n.sheenRoughnessMapUv:"",n.specularMapUv?"#define SPECULARMAP_UV "+n.specularMapUv:"",n.specularColorMapUv?"#define SPECULAR_COLORMAP_UV "+n.specularColorMapUv:"",n.specularIntensityMapUv?"#define SPECULAR_INTENSITYMAP_UV "+n.specularIntensityMapUv:"",n.transmissionMapUv?"#define TRANSMISSIONMAP_UV "+n.transmissionMapUv:"",n.thicknessMapUv?"#define THICKNESSMAP_UV "+n.thicknessMapUv:"",n.vertexTangents&&n.flatShading===!1?"#define USE_TANGENT":"",n.vertexColors?"#define USE_COLOR":"",n.vertexAlphas?"#define USE_COLOR_ALPHA":"",n.vertexUv1s?"#define USE_UV1":"",n.vertexUv2s?"#define USE_UV2":"",n.vertexUv3s?"#define USE_UV3":"",n.pointsUvs?"#define USE_POINTS_UV":"",n.flatShading?"#define FLAT_SHADED":"",n.skinning?"#define USE_SKINNING":"",n.morphTargets?"#define USE_MORPHTARGETS":"",n.morphNormals&&n.flatShading===!1?"#define USE_MORPHNORMALS":"",n.morphColors?"#define USE_MORPHCOLORS":"",n.morphTargetsCount>0?"#define MORPHTARGETS_TEXTURE_STRIDE "+n.morphTextureStride:"",n.morphTargetsCount>0?"#define MORPHTARGETS_COUNT "+n.morphTargetsCount:"",n.doubleSided?"#define DOUBLE_SIDED":"",n.flipSided?"#define FLIP_SIDED":"",n.shadowMapEnabled?"#define USE_SHADOWMAP":"",n.shadowMapEnabled?"#define "+d:"",n.sizeAttenuation?"#define USE_SIZEATTENUATION":"",n.numLightProbes>0?"#define USE_LIGHT_PROBES":"",n.logarithmicDepthBuffer?"#define USE_LOGARITHMIC_DEPTH_BUFFER":"",n.reversedDepthBuffer?"#define USE_REVERSED_DEPTH_BUFFER":"","uniform mat4 modelMatrix;","uniform mat4 modelViewMatrix;","uniform mat4 projectionMatrix;","uniform mat4 viewMatrix;","uniform mat3 normalMatrix;","uniform vec3 cameraPosition;","uniform bool isOrthographic;","#ifdef USE_INSTANCING","	attribute mat4 instanceMatrix;","#endif","#ifdef USE_INSTANCING_COLOR","	attribute vec3 instanceColor;","#endif","#ifdef USE_INSTANCING_MORPH","	uniform sampler2D morphTexture;","#endif","attribute vec3 position;","attribute vec3 normal;","attribute vec2 uv;","#ifdef USE_UV1","	attribute vec2 uv1;","#endif","#ifdef USE_UV2","	attribute vec2 uv2;","#endif","#ifdef USE_UV3","	attribute vec2 uv3;","#endif","#ifdef USE_TANGENT","	attribute vec4 tangent;","#endif","#if defined( USE_COLOR_ALPHA )","	attribute vec4 color;","#elif defined( USE_COLOR )","	attribute vec3 color;","#endif","#ifdef USE_SKINNING","	attribute vec4 skinIndex;","	attribute vec4 skinWeight;","#endif",`
`].filter(Yi).join(`
`),c=[pf(n),"#define SHADER_TYPE "+n.shaderType,"#define SHADER_NAME "+n.shaderName,A,n.useFog&&n.fog?"#define USE_FOG":"",n.useFog&&n.fogExp2?"#define FOG_EXP2":"",n.alphaToCoverage?"#define ALPHA_TO_COVERAGE":"",n.map?"#define USE_MAP":"",n.matcap?"#define USE_MATCAP":"",n.envMap?"#define USE_ENVMAP":"",n.envMap?"#define "+p:"",n.envMap?"#define "+T:"",n.envMap?"#define "+v:"",E?"#define CUBEUV_TEXEL_WIDTH "+E.texelWidth:"",E?"#define CUBEUV_TEXEL_HEIGHT "+E.texelHeight:"",E?"#define CUBEUV_MAX_MIP "+E.maxMip+".0":"",n.lightMap?"#define USE_LIGHTMAP":"",n.aoMap?"#define USE_AOMAP":"",n.bumpMap?"#define USE_BUMPMAP":"",n.normalMap?"#define USE_NORMALMAP":"",n.normalMapObjectSpace?"#define USE_NORMALMAP_OBJECTSPACE":"",n.normalMapTangentSpace?"#define USE_NORMALMAP_TANGENTSPACE":"",n.emissiveMap?"#define USE_EMISSIVEMAP":"",n.anisotropy?"#define USE_ANISOTROPY":"",n.anisotropyMap?"#define USE_ANISOTROPYMAP":"",n.clearcoat?"#define USE_CLEARCOAT":"",n.clearcoatMap?"#define USE_CLEARCOATMAP":"",n.clearcoatRoughnessMap?"#define USE_CLEARCOAT_ROUGHNESSMAP":"",n.clearcoatNormalMap?"#define USE_CLEARCOAT_NORMALMAP":"",n.dispersion?"#define USE_DISPERSION":"",n.iridescence?"#define USE_IRIDESCENCE":"",n.iridescenceMap?"#define USE_IRIDESCENCEMAP":"",n.iridescenceThicknessMap?"#define USE_IRIDESCENCE_THICKNESSMAP":"",n.specularMap?"#define USE_SPECULARMAP":"",n.specularColorMap?"#define USE_SPECULAR_COLORMAP":"",n.specularIntensityMap?"#define USE_SPECULAR_INTENSITYMAP":"",n.roughnessMap?"#define USE_ROUGHNESSMAP":"",n.metalnessMap?"#define USE_METALNESSMAP":"",n.alphaMap?"#define USE_ALPHAMAP":"",n.alphaTest?"#define USE_ALPHATEST":"",n.alphaHash?"#define USE_ALPHAHASH":"",n.sheen?"#define USE_SHEEN":"",n.sheenColorMap?"#define USE_SHEEN_COLORMAP":"",n.sheenRoughnessMap?"#define USE_SHEEN_ROUGHNESSMAP":"",n.transmission?"#define USE_TRANSMISSION":"",n.transmissionMap?"#define USE_TRANSMISSIONMAP":"",n.thicknessMap?"#define USE_THICKNESSMAP":"",n.vertexTangents&&n.flatShading===!1?"#define USE_TANGENT":"",n.vertexColors||n.instancingColor||n.batchingColor?"#define USE_COLOR":"",n.vertexAlphas?"#define USE_COLOR_ALPHA":"",n.vertexUv1s?"#define USE_UV1":"",n.vertexUv2s?"#define USE_UV2":"",n.vertexUv3s?"#define USE_UV3":"",n.pointsUvs?"#define USE_POINTS_UV":"",n.gradientMap?"#define USE_GRADIENTMAP":"",n.flatShading?"#define FLAT_SHADED":"",n.doubleSided?"#define DOUBLE_SIDED":"",n.flipSided?"#define FLIP_SIDED":"",n.shadowMapEnabled?"#define USE_SHADOWMAP":"",n.shadowMapEnabled?"#define "+d:"",n.premultipliedAlpha?"#define PREMULTIPLIED_ALPHA":"",n.numLightProbes>0?"#define USE_LIGHT_PROBES":"",n.decodeVideoTexture?"#define DECODE_VIDEO_TEXTURE":"",n.decodeVideoTextureEmissive?"#define DECODE_VIDEO_TEXTURE_EMISSIVE":"",n.logarithmicDepthBuffer?"#define USE_LOGARITHMIC_DEPTH_BUFFER":"",n.reversedDepthBuffer?"#define USE_REVERSED_DEPTH_BUFFER":"","uniform mat4 viewMatrix;","uniform vec3 cameraPosition;","uniform bool isOrthographic;",n.toneMapping!==wt?"#define TONE_MAPPING":"",n.toneMapping!==wt?Ie.tonemapping_pars_fragment:"",n.toneMapping!==wt?Nd("toneMapping",n.toneMapping):"",n.dithering?"#define DITHERING":"",n.opaque?"#define OPAQUE":"",Ie.colorspace_pars_fragment,Id("linearToOutputTexel",n.outputColorSpace),Fd(),n.useDepthPacking?"#define DEPTH_PACKING "+n.depthPacking:"",`
`].filter(Yi).join(`
`)),a=ko(a),a=ff(a,n),a=uf(a,n),s=ko(s),s=ff(s,n),s=uf(s,n),a=df(a),s=df(s),n.isRawShaderMaterial!==!0&&(x=`#version 300 es
`,l=[g,"#define attribute in","#define varying out","#define texture2D texture"].join(`
`)+`
`+l,c=["#define varying in",n.glslVersion===ro?"":"layout(location = 0) out highp vec4 pc_fragColor;",n.glslVersion===ro?"":"#define gl_FragColor pc_fragColor","#define gl_FragDepthEXT gl_FragDepth","#define texture2D texture","#define textureCube texture","#define texture2DProj textureProj","#define texture2DLodEXT textureLod","#define texture2DProjLodEXT textureProjLod","#define textureCubeLodEXT textureLod","#define texture2DGradEXT textureGrad","#define texture2DProjGradEXT textureProjGrad","#define textureCubeGradEXT textureGrad"].join(`
`)+`
`+c);let S=x+l+a,_=x+c+s,L=zo(r,r.VERTEX_SHADER,S),R=zo(r,r.FRAGMENT_SHADER,_);r.attachShader(b,L),r.attachShader(b,R),n.index0AttributeName!==void 0?r.bindAttribLocation(b,0,n.index0AttributeName):n.morphTargets===!0&&r.bindAttribLocation(b,0,"position"),r.linkProgram(b);function D(P){if(t.debug.checkShaderErrors){let F=r.getProgramInfoLog(b)||"",V=r.getShaderInfoLog(L)||"",k=r.getShaderInfoLog(R)||"",q=F.trim(),W=V.trim(),ne=k.trim(),H=!0,le=!0;if(r.getProgramParameter(b,r.LINK_STATUS)===!1)if(H=!1,typeof t.debug.onShaderError=="function")t.debug.onShaderError(r,b,L,R);else{let de=lf(r,L,"vertex"),Re=lf(r,R,"fragment");console.error("THREE.WebGLProgram: Shader Error "+r.getError()+" - VALIDATE_STATUS "+r.getProgramParameter(b,r.VALIDATE_STATUS)+`

Material Name: `+P.name+`
Material Type: `+P.type+`

Program Info Log: `+q+`
`+de+`
`+Re)}else q!==""?console.warn("THREE.WebGLProgram: Program Info Log:",q):(W===""||ne==="")&&(le=!1);le&&(P.diagnostics={runnable:H,programLog:q,vertexShader:{log:W,prefix:l},fragmentShader:{log:ne,prefix:c}})}r.deleteShader(L),r.deleteShader(R),I=new nn(r,b),m=Gd(r,b)}let I;this.getUniforms=function(){return I===void 0&&D(this),I};let m;this.getAttributes=function(){return m===void 0&&D(this),m};let h=n.rendererExtensionParallelShaderCompile===!1;return this.isReady=function(){return h===!1&&(h=r.getProgramParameter(b,Ld)),h},this.destroy=function(){i.releaseStatesOfProgram(this),r.deleteProgram(b),this.program=void 0},this.type=n.shaderType,this.name=n.shaderName,this.id=wd++,this.cacheKey=e,this.usedTimes=1,this.program=b,this.vertexShader=L,this.fragmentShader=R,this}var Jd=0,Ir=class{constructor(){this.shaderCache=new Map,this.materialCache=new Map}update(e){let n=e.vertexShader,i=e.fragmentShader,r=this._getShaderStage(n),o=this._getShaderStage(i),a=this._getShaderCacheForMaterial(e);return a.has(r)===!1&&(a.add(r),r.usedTimes++),a.has(o)===!1&&(a.add(o),o.usedTimes++),this}remove(e){let n=this.materialCache.get(e);for(let i of n)i.usedTimes--,i.usedTimes===0&&this.shaderCache.delete(i.code);return this.materialCache.delete(e),this}getVertexShaderID(e){return this._getShaderStage(e.vertexShader).id}getFragmentShaderID(e){return this._getShaderStage(e.fragmentShader).id}dispose(){this.shaderCache.clear(),this.materialCache.clear()}_getShaderCacheForMaterial(e){let n=this.materialCache,i=n.get(e);return i===void 0&&(i=new Set,n.set(e,i)),i}_getShaderStage(e){let n=this.shaderCache,i=n.get(e);return i===void 0&&(i=new Wo(e),n.set(e,i)),i}},Wo=class{constructor(e){this.id=Jd++,this.code=e,this.usedTimes=0}};function mf(t,e,n,i,r,o,a){let s=new Da,d=new Ir,p=new Set,T=[],v=r.logarithmicDepthBuffer,E=r.vertexTextures,g=r.precision,A={MeshDepthMaterial:"depth",MeshDistanceMaterial:"distanceRGBA",MeshNormalMaterial:"normal",MeshBasicMaterial:"basic",MeshLambertMaterial:"lambert",MeshPhongMaterial:"phong",MeshToonMaterial:"toon",MeshStandardMaterial:"physical",MeshPhysicalMaterial:"physical",MeshMatcapMaterial:"matcap",LineBasicMaterial:"basic",LineDashedMaterial:"dashed",PointsMaterial:"points",ShadowMaterial:"shadow",SpriteMaterial:"sprite"};function b(m){return p.add(m),m===0?"uv":`uv${m}`}function l(m,h,P,F,V){let k=F.fog,q=V.geometry,W=m.isMeshStandardMaterial?F.environment:null,ne=(m.isMeshStandardMaterial?n:e).get(m.envMap||W),H=ne&&ne.mapping===jt?ne.image.height:null,le=A[m.type];m.precision!==null&&(g=r.getMaxPrecision(m.precision),g!==m.precision&&console.warn("THREE.WebGLProgram.getParameters:",m.precision,"not supported, using",g,"instead."));let de=q.morphAttributes.position||q.morphAttributes.normal||q.morphAttributes.color,Re=de!==void 0?de.length:0,Oe=0;q.morphAttributes.position!==void 0&&(Oe=1),q.morphAttributes.normal!==void 0&&(Oe=2),q.morphAttributes.color!==void 0&&(Oe=3);let Ze,je,ke,X;if(le){let We=Ft[le];Ze=We.vertexShader,je=We.fragmentShader}else Ze=m.vertexShader,je=m.fragmentShader,d.update(m),ke=d.getVertexShaderID(m),X=d.getFragmentShaderID(m);let J=t.getRenderTarget(),pe=t.state.buffers.depth.getReversed(),Le=V.isInstancedMesh===!0,Me=V.isBatchedMesh===!0,He=!!m.map,_t=!!m.matcap,C=!!ne,et=!!m.aoMap,De=!!m.lightMap,ye=!!m.bumpMap,_e=!!m.normalMap,tt=!!m.displacementMap,ge=!!m.emissiveMap,Fe=!!m.metalnessMap,dt=!!m.roughnessMap,lt=m.anisotropy>0,M=m.clearcoat>0,f=m.dispersion>0,N=m.iridescence>0,z=m.sheen>0,Z=m.transmission>0,G=lt&&!!m.anisotropyMap,Ee=M&&!!m.clearcoatMap,te=M&&!!m.clearcoatNormalMap,ve=M&&!!m.clearcoatRoughnessMap,xe=N&&!!m.iridescenceMap,j=N&&!!m.iridescenceThicknessMap,ce=z&&!!m.sheenColorMap,be=z&&!!m.sheenRoughnessMap,Se=!!m.specularMap,oe=!!m.specularColorMap,Ne=!!m.specularIntensityMap,y=Z&&!!m.transmissionMap,ee=Z&&!!m.thicknessMap,ie=!!m.gradientMap,ue=!!m.alphaMap,$=m.alphaTest>0,Y=!!m.alphaHash,me=!!m.extensions,Ue=wt;m.toneMapped&&(J===null||J.isXRRenderTarget===!0)&&(Ue=t.toneMapping);let Je={shaderID:le,shaderType:m.type,shaderName:m.name,vertexShader:Ze,fragmentShader:je,defines:m.defines,customVertexShaderID:ke,customFragmentShaderID:X,isRawShaderMaterial:m.isRawShaderMaterial===!0,glslVersion:m.glslVersion,precision:g,batching:Me,batchingColor:Me&&V._colorsTexture!==null,instancing:Le,instancingColor:Le&&V.instanceColor!==null,instancingMorph:Le&&V.morphTexture!==null,supportsVertexTextures:E,outputColorSpace:J===null?t.outputColorSpace:J.isXRRenderTarget===!0?J.texture.colorSpace:Jt,alphaToCoverage:!!m.alphaToCoverage,map:He,matcap:_t,envMap:C,envMapMode:C&&ne.mapping,envMapCubeUVHeight:H,aoMap:et,lightMap:De,bumpMap:ye,normalMap:_e,displacementMap:E&&tt,emissiveMap:ge,normalMapObjectSpace:_e&&m.normalMapType===Ma,normalMapTangentSpace:_e&&m.normalMapType===Ea,metalnessMap:Fe,roughnessMap:dt,anisotropy:lt,anisotropyMap:G,clearcoat:M,clearcoatMap:Ee,clearcoatNormalMap:te,clearcoatRoughnessMap:ve,dispersion:f,iridescence:N,iridescenceMap:xe,iridescenceThicknessMap:j,sheen:z,sheenColorMap:ce,sheenRoughnessMap:be,specularMap:Se,specularColorMap:oe,specularIntensityMap:Ne,transmission:Z,transmissionMap:y,thicknessMap:ee,gradientMap:ie,opaque:m.transparent===!1&&m.blending===an&&m.alphaToCoverage===!1,alphaMap:ue,alphaTest:$,alphaHash:Y,combine:m.combine,mapUv:He&&b(m.map.channel),aoMapUv:et&&b(m.aoMap.channel),lightMapUv:De&&b(m.lightMap.channel),bumpMapUv:ye&&b(m.bumpMap.channel),normalMapUv:_e&&b(m.normalMap.channel),displacementMapUv:tt&&b(m.displacementMap.channel),emissiveMapUv:ge&&b(m.emissiveMap.channel),metalnessMapUv:Fe&&b(m.metalnessMap.channel),roughnessMapUv:dt&&b(m.roughnessMap.channel),anisotropyMapUv:G&&b(m.anisotropyMap.channel),clearcoatMapUv:Ee&&b(m.clearcoatMap.channel),clearcoatNormalMapUv:te&&b(m.clearcoatNormalMap.channel),clearcoatRoughnessMapUv:ve&&b(m.clearcoatRoughnessMap.channel),iridescenceMapUv:xe&&b(m.iridescenceMap.channel),iridescenceThicknessMapUv:j&&b(m.iridescenceThicknessMap.channel),sheenColorMapUv:ce&&b(m.sheenColorMap.channel),sheenRoughnessMapUv:be&&b(m.sheenRoughnessMap.channel),specularMapUv:Se&&b(m.specularMap.channel),specularColorMapUv:oe&&b(m.specularColorMap.channel),specularIntensityMapUv:Ne&&b(m.specularIntensityMap.channel),transmissionMapUv:y&&b(m.transmissionMap.channel),thicknessMapUv:ee&&b(m.thicknessMap.channel),alphaMapUv:ue&&b(m.alphaMap.channel),vertexTangents:!!q.attributes.tangent&&(_e||lt),vertexColors:m.vertexColors,vertexAlphas:m.vertexColors===!0&&!!q.attributes.color&&q.attributes.color.itemSize===4,pointsUvs:V.isPoints===!0&&!!q.attributes.uv&&(He||ue),fog:!!k,useFog:m.fog===!0,fogExp2:!!k&&k.isFogExp2,flatShading:m.flatShading===!0&&m.wireframe===!1,sizeAttenuation:m.sizeAttenuation===!0,logarithmicDepthBuffer:v,reversedDepthBuffer:pe,skinning:V.isSkinnedMesh===!0,morphTargets:q.morphAttributes.position!==void 0,morphNormals:q.morphAttributes.normal!==void 0,morphColors:q.morphAttributes.color!==void 0,morphTargetsCount:Re,morphTextureStride:Oe,numDirLights:h.directional.length,numPointLights:h.point.length,numSpotLights:h.spot.length,numSpotLightMaps:h.spotLightMap.length,numRectAreaLights:h.rectArea.length,numHemiLights:h.hemi.length,numDirLightShadows:h.directionalShadowMap.length,numPointLightShadows:h.pointShadowMap.length,numSpotLightShadows:h.spotShadowMap.length,numSpotLightShadowsWithMaps:h.numSpotLightShadowsWithMaps,numLightProbes:h.numLightProbes,numClippingPlanes:a.numPlanes,numClipIntersection:a.numIntersection,dithering:m.dithering,shadowMapEnabled:t.shadowMap.enabled&&P.length>0,shadowMapType:t.shadowMap.type,toneMapping:Ue,decodeVideoTexture:He&&m.map.isVideoTexture===!0&&$e.getTransfer(m.map.colorSpace)===Xe,decodeVideoTextureEmissive:ge&&m.emissiveMap.isVideoTexture===!0&&$e.getTransfer(m.emissiveMap.colorSpace)===Xe,premultipliedAlpha:m.premultipliedAlpha,doubleSided:m.side===At,flipSided:m.side===st,useDepthPacking:m.depthPacking>=0,depthPacking:m.depthPacking||0,index0AttributeName:m.index0AttributeName,extensionClipCullDistance:me&&m.extensions.clipCullDistance===!0&&i.has("WEBGL_clip_cull_distance"),extensionMultiDraw:(me&&m.extensions.multiDraw===!0||Me)&&i.has("WEBGL_multi_draw"),rendererExtensionParallelShaderCompile:i.has("KHR_parallel_shader_compile"),customProgramCacheKey:m.customProgramCacheKey()};return Je.vertexUv1s=p.has(1),Je.vertexUv2s=p.has(2),Je.vertexUv3s=p.has(3),p.clear(),Je}function c(m){let h=[];if(m.shaderID?h.push(m.shaderID):(h.push(m.customVertexShaderID),h.push(m.customFragmentShaderID)),m.defines!==void 0)for(let P in m.defines)h.push(P),h.push(m.defines[P]);return m.isRawShaderMaterial===!1&&(x(h,m),S(h,m),h.push(t.outputColorSpace)),h.push(m.customProgramCacheKey),h.join()}function x(m,h){m.push(h.precision),m.push(h.outputColorSpace),m.push(h.envMapMode),m.push(h.envMapCubeUVHeight),m.push(h.mapUv),m.push(h.alphaMapUv),m.push(h.lightMapUv),m.push(h.aoMapUv),m.push(h.bumpMapUv),m.push(h.normalMapUv),m.push(h.displacementMapUv),m.push(h.emissiveMapUv),m.push(h.metalnessMapUv),m.push(h.roughnessMapUv),m.push(h.anisotropyMapUv),m.push(h.clearcoatMapUv),m.push(h.clearcoatNormalMapUv),m.push(h.clearcoatRoughnessMapUv),m.push(h.iridescenceMapUv),m.push(h.iridescenceThicknessMapUv),m.push(h.sheenColorMapUv),m.push(h.sheenRoughnessMapUv),m.push(h.specularMapUv),m.push(h.specularColorMapUv),m.push(h.specularIntensityMapUv),m.push(h.transmissionMapUv),m.push(h.thicknessMapUv),m.push(h.combine),m.push(h.fogExp2),m.push(h.sizeAttenuation),m.push(h.morphTargetsCount),m.push(h.morphAttributeCount),m.push(h.numDirLights),m.push(h.numPointLights),m.push(h.numSpotLights),m.push(h.numSpotLightMaps),m.push(h.numHemiLights),m.push(h.numRectAreaLights),m.push(h.numDirLightShadows),m.push(h.numPointLightShadows),m.push(h.numSpotLightShadows),m.push(h.numSpotLightShadowsWithMaps),m.push(h.numLightProbes),m.push(h.shadowMapType),m.push(h.toneMapping),m.push(h.numClippingPlanes),m.push(h.numClipIntersection),m.push(h.depthPacking)}function S(m,h){s.disableAll(),h.supportsVertexTextures&&s.enable(0),h.instancing&&s.enable(1),h.instancingColor&&s.enable(2),h.instancingMorph&&s.enable(3),h.matcap&&s.enable(4),h.envMap&&s.enable(5),h.normalMapObjectSpace&&s.enable(6),h.normalMapTangentSpace&&s.enable(7),h.clearcoat&&s.enable(8),h.iridescence&&s.enable(9),h.alphaTest&&s.enable(10),h.vertexColors&&s.enable(11),h.vertexAlphas&&s.enable(12),h.vertexUv1s&&s.enable(13),h.vertexUv2s&&s.enable(14),h.vertexUv3s&&s.enable(15),h.vertexTangents&&s.enable(16),h.anisotropy&&s.enable(17),h.alphaHash&&s.enable(18),h.batching&&s.enable(19),h.dispersion&&s.enable(20),h.batchingColor&&s.enable(21),h.gradientMap&&s.enable(22),m.push(s.mask),s.disableAll(),h.fog&&s.enable(0),h.useFog&&s.enable(1),h.flatShading&&s.enable(2),h.logarithmicDepthBuffer&&s.enable(3),h.reversedDepthBuffer&&s.enable(4),h.skinning&&s.enable(5),h.morphTargets&&s.enable(6),h.morphNormals&&s.enable(7),h.morphColors&&s.enable(8),h.premultipliedAlpha&&s.enable(9),h.shadowMapEnabled&&s.enable(10),h.doubleSided&&s.enable(11),h.flipSided&&s.enable(12),h.useDepthPacking&&s.enable(13),h.dithering&&s.enable(14),h.transmission&&s.enable(15),h.sheen&&s.enable(16),h.opaque&&s.enable(17),h.pointsUvs&&s.enable(18),h.decodeVideoTexture&&s.enable(19),h.decodeVideoTextureEmissive&&s.enable(20),h.alphaToCoverage&&s.enable(21),m.push(s.mask)}function _(m){let h=A[m.type],P;if(h){let F=Ft[h];P=Ha.clone(F.uniforms)}else P=m.uniforms;return P}function L(m,h){let P;for(let F=0,V=T.length;F<V;F++){let k=T[F];if(k.cacheKey===h){P=k,++P.usedTimes;break}}return P===void 0&&(P=new hf(t,h,m,o),T.push(P)),P}function R(m){if(--m.usedTimes===0){let h=T.indexOf(m);T[h]=T[T.length-1],T.pop(),m.destroy()}}function D(m){d.remove(m)}function I(){d.dispose()}return{getParameters:l,getProgramCacheKey:c,getUniforms:_,acquireProgram:L,releaseProgram:R,releaseShaderCache:D,programs:T,dispose:I}}function _f(){let t=new WeakMap;function e(a){return t.has(a)}function n(a){let s=t.get(a);return s===void 0&&(s={},t.set(a,s)),s}function i(a){t.delete(a)}function r(a,s,d){t.get(a)[s]=d}function o(){t=new WeakMap}return{has:e,get:n,remove:i,update:r,dispose:o}}function $d(t,e){return t.groupOrder!==e.groupOrder?t.groupOrder-e.groupOrder:t.renderOrder!==e.renderOrder?t.renderOrder-e.renderOrder:t.material.id!==e.material.id?t.material.id-e.material.id:t.z!==e.z?t.z-e.z:t.id-e.id}function gf(t,e){return t.groupOrder!==e.groupOrder?t.groupOrder-e.groupOrder:t.renderOrder!==e.renderOrder?t.renderOrder-e.renderOrder:t.z!==e.z?e.z-t.z:t.id-e.id}function vf(){let t=[],e=0,n=[],i=[],r=[];function o(){e=0,n.length=0,i.length=0,r.length=0}function a(v,E,g,A,b,l){let c=t[e];return c===void 0?(c={id:v.id,object:v,geometry:E,material:g,groupOrder:A,renderOrder:v.renderOrder,z:b,group:l},t[e]=c):(c.id=v.id,c.object=v,c.geometry=E,c.material=g,c.groupOrder=A,c.renderOrder=v.renderOrder,c.z=b,c.group=l),e++,c}function s(v,E,g,A,b,l){let c=a(v,E,g,A,b,l);g.transmission>0?i.push(c):g.transparent===!0?r.push(c):n.push(c)}function d(v,E,g,A,b,l){let c=a(v,E,g,A,b,l);g.transmission>0?i.unshift(c):g.transparent===!0?r.unshift(c):n.unshift(c)}function p(v,E){n.length>1&&n.sort(v||$d),i.length>1&&i.sort(E||gf),r.length>1&&r.sort(E||gf)}function T(){for(let v=e,E=t.length;v<E;v++){let g=t[v];if(g.id===null)break;g.id=null,g.object=null,g.geometry=null,g.material=null,g.group=null}}return{opaque:n,transmissive:i,transparent:r,init:o,push:s,unshift:d,finish:T,sort:p}}function xf(){let t=new WeakMap;function e(i,r){let o=t.get(i),a;return o===void 0?(a=new vf,t.set(i,[a])):r>=o.length?(a=new vf,o.push(a)):a=o[r],a}function n(){t=new WeakMap}return{get:e,dispose:n}}function Qd(){let t={};return{get:function(e){if(t[e.id]!==void 0)return t[e.id];let n;switch(e.type){case"DirectionalLight":n={direction:new K,color:new Ve};break;case"SpotLight":n={position:new K,direction:new K,color:new Ve,distance:0,coneCos:0,penumbraCos:0,decay:0};break;case"PointLight":n={position:new K,color:new Ve,distance:0,decay:0};break;case"HemisphereLight":n={direction:new K,skyColor:new Ve,groundColor:new Ve};break;case"RectAreaLight":n={color:new Ve,position:new K,halfWidth:new K,halfHeight:new K};break}return t[e.id]=n,n}}}function jd(){let t={};return{get:function(e){if(t[e.id]!==void 0)return t[e.id];let n;switch(e.type){case"DirectionalLight":n={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new se};break;case"SpotLight":n={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new se};break;case"PointLight":n={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new se,shadowCameraNear:1,shadowCameraFar:1e3};break}return t[e.id]=n,n}}}var ep=0;function tp(t,e){return(e.castShadow?2:0)-(t.castShadow?2:0)+(e.map?1:0)-(t.map?1:0)}function Sf(t){let e=new Qd,n=jd(),i={version:0,hash:{directionalLength:-1,pointLength:-1,spotLength:-1,rectAreaLength:-1,hemiLength:-1,numDirectionalShadows:-1,numPointShadows:-1,numSpotShadows:-1,numSpotMaps:-1,numLightProbes:-1},ambient:[0,0,0],probe:[],directional:[],directionalShadow:[],directionalShadowMap:[],directionalShadowMatrix:[],spot:[],spotLightMap:[],spotShadow:[],spotShadowMap:[],spotLightMatrix:[],rectArea:[],rectAreaLTC1:null,rectAreaLTC2:null,point:[],pointShadow:[],pointShadowMap:[],pointShadowMatrix:[],hemi:[],numSpotLightShadowsWithMaps:0,numLightProbes:0};for(let p=0;p<9;p++)i.probe.push(new K);let r=new K,o=new Nt,a=new Nt;function s(p){let T=0,v=0,E=0;for(let m=0;m<9;m++)i.probe[m].set(0,0,0);let g=0,A=0,b=0,l=0,c=0,x=0,S=0,_=0,L=0,R=0,D=0;p.sort(tp);for(let m=0,h=p.length;m<h;m++){let P=p[m],F=P.color,V=P.intensity,k=P.distance,q=P.shadow&&P.shadow.map?P.shadow.map.texture:null;if(P.isAmbientLight)T+=F.r*V,v+=F.g*V,E+=F.b*V;else if(P.isLightProbe){for(let W=0;W<9;W++)i.probe[W].addScaledVector(P.sh.coefficients[W],V);D++}else if(P.isDirectionalLight){let W=e.get(P);if(W.color.copy(P.color).multiplyScalar(P.intensity),P.castShadow){let ne=P.shadow,H=n.get(P);H.shadowIntensity=ne.intensity,H.shadowBias=ne.bias,H.shadowNormalBias=ne.normalBias,H.shadowRadius=ne.radius,H.shadowMapSize=ne.mapSize,i.directionalShadow[g]=H,i.directionalShadowMap[g]=q,i.directionalShadowMatrix[g]=P.shadow.matrix,x++}i.directional[g]=W,g++}else if(P.isSpotLight){let W=e.get(P);W.position.setFromMatrixPosition(P.matrixWorld),W.color.copy(F).multiplyScalar(V),W.distance=k,W.coneCos=Math.cos(P.angle),W.penumbraCos=Math.cos(P.angle*(1-P.penumbra)),W.decay=P.decay,i.spot[b]=W;let ne=P.shadow;if(P.map&&(i.spotLightMap[L]=P.map,L++,ne.updateMatrices(P),P.castShadow&&R++),i.spotLightMatrix[b]=ne.matrix,P.castShadow){let H=n.get(P);H.shadowIntensity=ne.intensity,H.shadowBias=ne.bias,H.shadowNormalBias=ne.normalBias,H.shadowRadius=ne.radius,H.shadowMapSize=ne.mapSize,i.spotShadow[b]=H,i.spotShadowMap[b]=q,_++}b++}else if(P.isRectAreaLight){let W=e.get(P);W.color.copy(F).multiplyScalar(V),W.halfWidth.set(P.width*.5,0,0),W.halfHeight.set(0,P.height*.5,0),i.rectArea[l]=W,l++}else if(P.isPointLight){let W=e.get(P);if(W.color.copy(P.color).multiplyScalar(P.intensity),W.distance=P.distance,W.decay=P.decay,P.castShadow){let ne=P.shadow,H=n.get(P);H.shadowIntensity=ne.intensity,H.shadowBias=ne.bias,H.shadowNormalBias=ne.normalBias,H.shadowRadius=ne.radius,H.shadowMapSize=ne.mapSize,H.shadowCameraNear=ne.camera.near,H.shadowCameraFar=ne.camera.far,i.pointShadow[A]=H,i.pointShadowMap[A]=q,i.pointShadowMatrix[A]=P.shadow.matrix,S++}i.point[A]=W,A++}else if(P.isHemisphereLight){let W=e.get(P);W.skyColor.copy(P.color).multiplyScalar(V),W.groundColor.copy(P.groundColor).multiplyScalar(V),i.hemi[c]=W,c++}}l>0&&(t.has("OES_texture_float_linear")===!0?(i.rectAreaLTC1=re.LTC_FLOAT_1,i.rectAreaLTC2=re.LTC_FLOAT_2):(i.rectAreaLTC1=re.LTC_HALF_1,i.rectAreaLTC2=re.LTC_HALF_2)),i.ambient[0]=T,i.ambient[1]=v,i.ambient[2]=E;let I=i.hash;(I.directionalLength!==g||I.pointLength!==A||I.spotLength!==b||I.rectAreaLength!==l||I.hemiLength!==c||I.numDirectionalShadows!==x||I.numPointShadows!==S||I.numSpotShadows!==_||I.numSpotMaps!==L||I.numLightProbes!==D)&&(i.directional.length=g,i.spot.length=b,i.rectArea.length=l,i.point.length=A,i.hemi.length=c,i.directionalShadow.length=x,i.directionalShadowMap.length=x,i.pointShadow.length=S,i.pointShadowMap.length=S,i.spotShadow.length=_,i.spotShadowMap.length=_,i.directionalShadowMatrix.length=x,i.pointShadowMatrix.length=S,i.spotLightMatrix.length=_+L-R,i.spotLightMap.length=L,i.numSpotLightShadowsWithMaps=R,i.numLightProbes=D,I.directionalLength=g,I.pointLength=A,I.spotLength=b,I.rectAreaLength=l,I.hemiLength=c,I.numDirectionalShadows=x,I.numPointShadows=S,I.numSpotShadows=_,I.numSpotMaps=L,I.numLightProbes=D,i.version=ep++)}function d(p,T){let v=0,E=0,g=0,A=0,b=0,l=T.matrixWorldInverse;for(let c=0,x=p.length;c<x;c++){let S=p[c];if(S.isDirectionalLight){let _=i.directional[v];_.direction.setFromMatrixPosition(S.matrixWorld),r.setFromMatrixPosition(S.target.matrixWorld),_.direction.sub(r),_.direction.transformDirection(l),v++}else if(S.isSpotLight){let _=i.spot[g];_.position.setFromMatrixPosition(S.matrixWorld),_.position.applyMatrix4(l),_.direction.setFromMatrixPosition(S.matrixWorld),r.setFromMatrixPosition(S.target.matrixWorld),_.direction.sub(r),_.direction.transformDirection(l),g++}else if(S.isRectAreaLight){let _=i.rectArea[A];_.position.setFromMatrixPosition(S.matrixWorld),_.position.applyMatrix4(l),a.identity(),o.copy(S.matrixWorld),o.premultiply(l),a.extractRotation(o),_.halfWidth.set(S.width*.5,0,0),_.halfHeight.set(0,S.height*.5,0),_.halfWidth.applyMatrix4(a),_.halfHeight.applyMatrix4(a),A++}else if(S.isPointLight){let _=i.point[E];_.position.setFromMatrixPosition(S.matrixWorld),_.position.applyMatrix4(l),E++}else if(S.isHemisphereLight){let _=i.hemi[b];_.direction.setFromMatrixPosition(S.matrixWorld),_.direction.transformDirection(l),b++}}}return{setup:s,setupView:d,state:i}}function Ef(t){let e=new Sf(t),n=[],i=[];function r(T){p.camera=T,n.length=0,i.length=0}function o(T){n.push(T)}function a(T){i.push(T)}function s(){e.setup(n)}function d(T){e.setupView(n,T)}let p={lightsArray:n,shadowsArray:i,camera:null,lights:e,transmissionRenderTarget:{}};return{init:r,state:p,setupLights:s,setupLightsView:d,pushLight:o,pushShadow:a}}function Mf(t){let e=new WeakMap;function n(r,o=0){let a=e.get(r),s;return a===void 0?(s=new Ef(t),e.set(r,[s])):o>=a.length?(s=new Ef(t),a.push(s)):s=a[o],s}function i(){e=new WeakMap}return{get:n,dispose:i}}var Tf=`void main() {
gl_Position = vec4( position, 1.0 );
}`,Af=`uniform sampler2D shadow_pass;
uniform vec2 resolution;
uniform float radius;
#include <packing>
void main() {
const float samples = float( VSM_SAMPLES );
float mean = 0.0;
float squared_mean = 0.0;
float uvStride = samples <= 1.0 ? 0.0 : 2.0 / ( samples - 1.0 );
float uvStart = samples <= 1.0 ? 0.0 : - 1.0;
for ( float i = 0.0; i < samples; i ++ ) {
float uvOffset = uvStart + i * uvStride;
#ifdef HORIZONTAL_PASS
vec2 distribution = unpackRGBATo2Half( texture2D( shadow_pass, ( gl_FragCoord.xy + vec2( uvOffset, 0.0 ) * radius ) / resolution ) );
mean += distribution.x;
squared_mean += distribution.y * distribution.y + distribution.x * distribution.x;
#else
float depth = unpackRGBAToDepth( texture2D( shadow_pass, ( gl_FragCoord.xy + vec2( 0.0, uvOffset ) * radius ) / resolution ) );
mean += depth;
squared_mean += depth * depth;
#endif
}
mean = mean / samples;
squared_mean = squared_mean / samples;
float std_dev = sqrt( squared_mean - mean * mean );
gl_FragColor = pack2HalfToRGBA( vec2( mean, std_dev ) );
}`;function Rf(t,e,n){let i=new fr,r=new se,o=new se,a=new rt,s=new Va({depthPacking:Sa}),d=new za,p={},T=n.maxTextureSize,v={[kt]:st,[st]:kt,[At]:At},E=new bt({defines:{VSM_SAMPLES:8},uniforms:{shadow_pass:{value:null},resolution:{value:new se},radius:{value:4}},vertexShader:Tf,fragmentShader:Af}),g=E.clone();g.defines.HORIZONTAL_PASS=1;let A=new Ye;A.setAttribute("position",new ln(new Float32Array([-1,-1,.5,3,-1,.5,-1,3,.5]),3));let b=new St(A,E),l=this;this.enabled=!1,this.autoUpdate=!0,this.needsUpdate=!1,this.type=Zi;let c=this.type;this.render=function(R,D,I){if(l.enabled===!1||l.autoUpdate===!1&&l.needsUpdate===!1||R.length===0)return;let m=t.getRenderTarget(),h=t.getActiveCubeFace(),P=t.getActiveMipmapLevel(),F=t.state;F.setBlending(Lt),F.buffers.depth.getReversed()===!0?F.buffers.color.setClear(0,0,0,0):F.buffers.color.setClear(1,1,1,1),F.buffers.depth.setTest(!0),F.setScissorTest(!1);let V=c!==Ot&&this.type===Ot,k=c===Ot&&this.type!==Ot;for(let q=0,W=R.length;q<W;q++){let ne=R[q],H=ne.shadow;if(H===void 0){console.warn("THREE.WebGLShadowMap:",ne,"has no shadow.");continue}if(H.autoUpdate===!1&&H.needsUpdate===!1)continue;r.copy(H.mapSize);let le=H.getFrameExtents();if(r.multiply(le),o.copy(H.mapSize),(r.x>T||r.y>T)&&(r.x>T&&(o.x=Math.floor(T/le.x),r.x=o.x*le.x,H.mapSize.x=o.x),r.y>T&&(o.y=Math.floor(T/le.y),r.y=o.y*le.y,H.mapSize.y=o.y)),H.map===null||V===!0||k===!0){let Re=this.type!==Ot?{minFilter:pt,magFilter:pt}:{};H.map!==null&&H.map.dispose(),H.map=new Mt(r.x,r.y,Re),H.map.texture.name=ne.name+".shadowMap",H.camera.updateProjectionMatrix()}t.setRenderTarget(H.map),t.clear();let de=H.getViewportCount();for(let Re=0;Re<de;Re++){let Oe=H.getViewport(Re);a.set(o.x*Oe.x,o.y*Oe.y,o.x*Oe.z,o.y*Oe.w),F.viewport(a),H.updateMatrices(ne,Re),i=H.getFrustum(),_(D,I,H.camera,ne,this.type)}H.isPointLightShadow!==!0&&this.type===Ot&&x(H,I),H.needsUpdate=!1}c=this.type,l.needsUpdate=!1,t.setRenderTarget(m,h,P)};function x(R,D){let I=e.update(b);E.defines.VSM_SAMPLES!==R.blurSamples&&(E.defines.VSM_SAMPLES=R.blurSamples,g.defines.VSM_SAMPLES=R.blurSamples,E.needsUpdate=!0,g.needsUpdate=!0),R.mapPass===null&&(R.mapPass=new Mt(r.x,r.y)),E.uniforms.shadow_pass.value=R.map.texture,E.uniforms.resolution.value=R.mapSize,E.uniforms.radius.value=R.radius,t.setRenderTarget(R.mapPass),t.clear(),t.renderBufferDirect(D,null,I,E,b,null),g.uniforms.shadow_pass.value=R.mapPass.texture,g.uniforms.resolution.value=R.mapSize,g.uniforms.radius.value=R.radius,t.setRenderTarget(R.map),t.clear(),t.renderBufferDirect(D,null,I,g,b,null)}function S(R,D,I,m){let h=null,P=I.isPointLight===!0?R.customDistanceMaterial:R.customDepthMaterial;if(P!==void 0)h=P;else if(h=I.isPointLight===!0?d:s,t.localClippingEnabled&&D.clipShadows===!0&&Array.isArray(D.clippingPlanes)&&D.clippingPlanes.length!==0||D.displacementMap&&D.displacementScale!==0||D.alphaMap&&D.alphaTest>0||D.map&&D.alphaTest>0||D.alphaToCoverage===!0){let F=h.uuid,V=D.uuid,k=p[F];k===void 0&&(k={},p[F]=k);let q=k[V];q===void 0&&(q=h.clone(),k[V]=q,D.addEventListener("dispose",L)),h=q}if(h.visible=D.visible,h.wireframe=D.wireframe,m===Ot?h.side=D.shadowSide!==null?D.shadowSide:D.side:h.side=D.shadowSide!==null?D.shadowSide:v[D.side],h.alphaMap=D.alphaMap,h.alphaTest=D.alphaToCoverage===!0?.5:D.alphaTest,h.map=D.map,h.clipShadows=D.clipShadows,h.clippingPlanes=D.clippingPlanes,h.clipIntersection=D.clipIntersection,h.displacementMap=D.displacementMap,h.displacementScale=D.displacementScale,h.displacementBias=D.displacementBias,h.wireframeLinewidth=D.wireframeLinewidth,h.linewidth=D.linewidth,I.isPointLight===!0&&h.isMeshDistanceMaterial===!0){let F=t.properties.get(h);F.light=I}return h}function _(R,D,I,m,h){if(R.visible===!1)return;if(R.layers.test(D.layers)&&(R.isMesh||R.isLine||R.isPoints)&&(R.castShadow||R.receiveShadow&&h===Ot)&&(!R.frustumCulled||i.intersectsObject(R))){R.modelViewMatrix.multiplyMatrices(I.matrixWorldInverse,R.matrixWorld);let V=e.update(R),k=R.material;if(Array.isArray(k)){let q=V.groups;for(let W=0,ne=q.length;W<ne;W++){let H=q[W],le=k[H.materialIndex];if(le&&le.visible){let de=S(R,le,m,h);R.onBeforeShadow(t,R,D,I,V,de,H),t.renderBufferDirect(I,null,V,de,R,H),R.onAfterShadow(t,R,D,I,V,de,H)}}}else if(k.visible){let q=S(R,k,m,h);R.onBeforeShadow(t,R,D,I,V,q,null),t.renderBufferDirect(I,null,V,q,R,null),R.onAfterShadow(t,R,D,I,V,q,null)}}let F=R.children;for(let V=0,k=F.length;V<k;V++)_(F[V],D,I,m,h)}function L(R){R.target.removeEventListener("dispose",L);for(let I in p){let m=p[I],h=R.target.uuid;h in m&&(m[h].dispose(),delete m[h])}}}var ip={[Zn]:Jn,[$n]:ei,[Qn]:ti,[Sn]:jn,[Jn]:Zn,[ei]:$n,[ti]:Qn,[jn]:Sn};function Cf(t,e){function n(){let y=!1,ee=new rt,ie=null,ue=new rt(0,0,0,0);return{setMask:function($){ie!==$&&!y&&(t.colorMask($,$,$,$),ie=$)},setLocked:function($){y=$},setClear:function($,Y,me,Ue,Je){Je===!0&&($*=Ue,Y*=Ue,me*=Ue),ee.set($,Y,me,Ue),ue.equals(ee)===!1&&(t.clearColor($,Y,me,Ue),ue.copy(ee))},reset:function(){y=!1,ie=null,ue.set(-1,0,0,0)}}}function i(){let y=!1,ee=!1,ie=null,ue=null,$=null;return{setReversed:function(Y){if(ee!==Y){let me=e.get("EXT_clip_control");Y?me.clipControlEXT(me.LOWER_LEFT_EXT,me.ZERO_TO_ONE_EXT):me.clipControlEXT(me.LOWER_LEFT_EXT,me.NEGATIVE_ONE_TO_ONE_EXT),ee=Y;let Ue=$;$=null,this.setClear(Ue)}},getReversed:function(){return ee},setTest:function(Y){Y?J(t.DEPTH_TEST):pe(t.DEPTH_TEST)},setMask:function(Y){ie!==Y&&!y&&(t.depthMask(Y),ie=Y)},setFunc:function(Y){if(ee&&(Y=ip[Y]),ue!==Y){switch(Y){case Zn:t.depthFunc(t.NEVER);break;case Jn:t.depthFunc(t.ALWAYS);break;case $n:t.depthFunc(t.LESS);break;case Sn:t.depthFunc(t.LEQUAL);break;case Qn:t.depthFunc(t.EQUAL);break;case jn:t.depthFunc(t.GEQUAL);break;case ei:t.depthFunc(t.GREATER);break;case ti:t.depthFunc(t.NOTEQUAL);break;default:t.depthFunc(t.LEQUAL)}ue=Y}},setLocked:function(Y){y=Y},setClear:function(Y){$!==Y&&(ee&&(Y=1-Y),t.clearDepth(Y),$=Y)},reset:function(){y=!1,ie=null,ue=null,$=null,ee=!1}}}function r(){let y=!1,ee=null,ie=null,ue=null,$=null,Y=null,me=null,Ue=null,Je=null;return{setTest:function(We){y||(We?J(t.STENCIL_TEST):pe(t.STENCIL_TEST))},setMask:function(We){ee!==We&&!y&&(t.stencilMask(We),ee=We)},setFunc:function(We,zt,Ht){(ie!==We||ue!==zt||$!==Ht)&&(t.stencilFunc(We,zt,Ht),ie=We,ue=zt,$=Ht)},setOp:function(We,zt,Ht){(Y!==We||me!==zt||Ue!==Ht)&&(t.stencilOp(We,zt,Ht),Y=We,me=zt,Ue=Ht)},setLocked:function(We){y=We},setClear:function(We){Je!==We&&(t.clearStencil(We),Je=We)},reset:function(){y=!1,ee=null,ie=null,ue=null,$=null,Y=null,me=null,Ue=null,Je=null}}}let o=new n,a=new i,s=new r,d=new WeakMap,p=new WeakMap,T={},v={},E=new WeakMap,g=[],A=null,b=!1,l=null,c=null,x=null,S=null,_=null,L=null,R=null,D=new Ve(0,0,0),I=0,m=!1,h=null,P=null,F=null,V=null,k=null,q=t.getParameter(t.MAX_COMBINED_TEXTURE_IMAGE_UNITS),W=!1,ne=0,H=t.getParameter(t.VERSION);H.indexOf("WebGL")!==-1?(ne=parseFloat(/^WebGL (\d)/.exec(H)[1]),W=ne>=1):H.indexOf("OpenGL ES")!==-1&&(ne=parseFloat(/^OpenGL ES (\d)/.exec(H)[1]),W=ne>=2);let le=null,de={},Re=t.getParameter(t.SCISSOR_BOX),Oe=t.getParameter(t.VIEWPORT),Ze=new rt().fromArray(Re),je=new rt().fromArray(Oe);function ke(y,ee,ie,ue){let $=new Uint8Array(4),Y=t.createTexture();t.bindTexture(y,Y),t.texParameteri(y,t.TEXTURE_MIN_FILTER,t.NEAREST),t.texParameteri(y,t.TEXTURE_MAG_FILTER,t.NEAREST);for(let me=0;me<ie;me++)y===t.TEXTURE_3D||y===t.TEXTURE_2D_ARRAY?t.texImage3D(ee,0,t.RGBA,1,1,ue,0,t.RGBA,t.UNSIGNED_BYTE,$):t.texImage2D(ee+me,0,t.RGBA,1,1,0,t.RGBA,t.UNSIGNED_BYTE,$);return Y}let X={};X[t.TEXTURE_2D]=ke(t.TEXTURE_2D,t.TEXTURE_2D,1),X[t.TEXTURE_CUBE_MAP]=ke(t.TEXTURE_CUBE_MAP,t.TEXTURE_CUBE_MAP_POSITIVE_X,6),X[t.TEXTURE_2D_ARRAY]=ke(t.TEXTURE_2D_ARRAY,t.TEXTURE_2D_ARRAY,1,1),X[t.TEXTURE_3D]=ke(t.TEXTURE_3D,t.TEXTURE_3D,1,1),o.setClear(0,0,0,1),a.setClear(1),s.setClear(0),J(t.DEPTH_TEST),a.setFunc(Sn),ye(!1),_e(Hr),J(t.CULL_FACE),et(Lt);function J(y){T[y]!==!0&&(t.enable(y),T[y]=!0)}function pe(y){T[y]!==!1&&(t.disable(y),T[y]=!1)}function Le(y,ee){return v[y]!==ee?(t.bindFramebuffer(y,ee),v[y]=ee,y===t.DRAW_FRAMEBUFFER&&(v[t.FRAMEBUFFER]=ee),y===t.FRAMEBUFFER&&(v[t.DRAW_FRAMEBUFFER]=ee),!0):!1}function Me(y,ee){let ie=g,ue=!1;if(y){ie=E.get(ee),ie===void 0&&(ie=[],E.set(ee,ie));let $=y.textures;if(ie.length!==$.length||ie[0]!==t.COLOR_ATTACHMENT0){for(let Y=0,me=$.length;Y<me;Y++)ie[Y]=t.COLOR_ATTACHMENT0+Y;ie.length=$.length,ue=!0}}else ie[0]!==t.BACK&&(ie[0]=t.BACK,ue=!0);ue&&t.drawBuffers(ie)}function He(y){return A!==y?(t.useProgram(y),A=y,!0):!1}let _t={[sn]:t.FUNC_ADD,[ta]:t.FUNC_SUBTRACT,[na]:t.FUNC_REVERSE_SUBTRACT};_t[Wr]=t.MIN,_t[Xr]=t.MAX;let C={[Yr]:t.ZERO,[qr]:t.ONE,[Kr]:t.SRC_COLOR,[Jr]:t.SRC_ALPHA,[ra]:t.SRC_ALPHA_SATURATE,[eo]:t.DST_COLOR,[Qr]:t.DST_ALPHA,[Zr]:t.ONE_MINUS_SRC_COLOR,[$r]:t.ONE_MINUS_SRC_ALPHA,[ia]:t.ONE_MINUS_DST_COLOR,[jr]:t.ONE_MINUS_DST_ALPHA,[oa]:t.CONSTANT_COLOR,[aa]:t.ONE_MINUS_CONSTANT_COLOR,[sa]:t.CONSTANT_ALPHA,[ca]:t.ONE_MINUS_CONSTANT_ALPHA};function et(y,ee,ie,ue,$,Y,me,Ue,Je,We){if(y===Lt){b===!0&&(pe(t.BLEND),b=!1);return}if(b===!1&&(J(t.BLEND),b=!0),y!==kr){if(y!==l||We!==m){if((c!==sn||_!==sn)&&(t.blendEquation(t.FUNC_ADD),c=sn,_=sn),We)switch(y){case an:t.blendFuncSeparate(t.ONE,t.ONE_MINUS_SRC_ALPHA,t.ONE,t.ONE_MINUS_SRC_ALPHA);break;case Ji:t.blendFunc(t.ONE,t.ONE);break;case zr:t.blendFuncSeparate(t.ZERO,t.ONE_MINUS_SRC_COLOR,t.ZERO,t.ONE);break;case $i:t.blendFuncSeparate(t.DST_COLOR,t.ONE_MINUS_SRC_ALPHA,t.ZERO,t.ONE);break;default:console.error("THREE.WebGLState: Invalid blending: ",y);break}else switch(y){case an:t.blendFuncSeparate(t.SRC_ALPHA,t.ONE_MINUS_SRC_ALPHA,t.ONE,t.ONE_MINUS_SRC_ALPHA);break;case Ji:t.blendFuncSeparate(t.SRC_ALPHA,t.ONE,t.ONE,t.ONE);break;case zr:console.error("THREE.WebGLState: SubtractiveBlending requires material.premultipliedAlpha = true");break;case $i:console.error("THREE.WebGLState: MultiplyBlending requires material.premultipliedAlpha = true");break;default:console.error("THREE.WebGLState: Invalid blending: ",y);break}x=null,S=null,L=null,R=null,D.set(0,0,0),I=0,l=y,m=We}return}$=$||ee,Y=Y||ie,me=me||ue,(ee!==c||$!==_)&&(t.blendEquationSeparate(_t[ee],_t[$]),c=ee,_=$),(ie!==x||ue!==S||Y!==L||me!==R)&&(t.blendFuncSeparate(C[ie],C[ue],C[Y],C[me]),x=ie,S=ue,L=Y,R=me),(Ue.equals(D)===!1||Je!==I)&&(t.blendColor(Ue.r,Ue.g,Ue.b,Je),D.copy(Ue),I=Je),l=y,m=!1}function De(y,ee){y.side===At?pe(t.CULL_FACE):J(t.CULL_FACE);let ie=y.side===st;ee&&(ie=!ie),ye(ie),y.blending===an&&y.transparent===!1?et(Lt):et(y.blending,y.blendEquation,y.blendSrc,y.blendDst,y.blendEquationAlpha,y.blendSrcAlpha,y.blendDstAlpha,y.blendColor,y.blendAlpha,y.premultipliedAlpha),a.setFunc(y.depthFunc),a.setTest(y.depthTest),a.setMask(y.depthWrite),o.setMask(y.colorWrite);let ue=y.stencilWrite;s.setTest(ue),ue&&(s.setMask(y.stencilWriteMask),s.setFunc(y.stencilFunc,y.stencilRef,y.stencilFuncMask),s.setOp(y.stencilFail,y.stencilZFail,y.stencilZPass)),ge(y.polygonOffset,y.polygonOffsetFactor,y.polygonOffsetUnits),y.alphaToCoverage===!0?J(t.SAMPLE_ALPHA_TO_COVERAGE):pe(t.SAMPLE_ALPHA_TO_COVERAGE)}function ye(y){h!==y&&(y?t.frontFace(t.CW):t.frontFace(t.CCW),h=y)}function _e(y){y!==jo?(J(t.CULL_FACE),y!==P&&(y===Hr?t.cullFace(t.BACK):y===ea?t.cullFace(t.FRONT):t.cullFace(t.FRONT_AND_BACK))):pe(t.CULL_FACE),P=y}function tt(y){y!==F&&(W&&t.lineWidth(y),F=y)}function ge(y,ee,ie){y?(J(t.POLYGON_OFFSET_FILL),(V!==ee||k!==ie)&&(t.polygonOffset(ee,ie),V=ee,k=ie)):pe(t.POLYGON_OFFSET_FILL)}function Fe(y){y?J(t.SCISSOR_TEST):pe(t.SCISSOR_TEST)}function dt(y){y===void 0&&(y=t.TEXTURE0+q-1),le!==y&&(t.activeTexture(y),le=y)}function lt(y,ee,ie){ie===void 0&&(le===null?ie=t.TEXTURE0+q-1:ie=le);let ue=de[ie];ue===void 0&&(ue={type:void 0,texture:void 0},de[ie]=ue),(ue.type!==y||ue.texture!==ee)&&(le!==ie&&(t.activeTexture(ie),le=ie),t.bindTexture(y,ee||X[y]),ue.type=y,ue.texture=ee)}function M(){let y=de[le];y!==void 0&&y.type!==void 0&&(t.bindTexture(y.type,null),y.type=void 0,y.texture=void 0)}function f(){try{t.compressedTexImage2D(...arguments)}catch(y){console.error("THREE.WebGLState:",y)}}function N(){try{t.compressedTexImage3D(...arguments)}catch(y){console.error("THREE.WebGLState:",y)}}function z(){try{t.texSubImage2D(...arguments)}catch(y){console.error("THREE.WebGLState:",y)}}function Z(){try{t.texSubImage3D(...arguments)}catch(y){console.error("THREE.WebGLState:",y)}}function G(){try{t.compressedTexSubImage2D(...arguments)}catch(y){console.error("THREE.WebGLState:",y)}}function Ee(){try{t.compressedTexSubImage3D(...arguments)}catch(y){console.error("THREE.WebGLState:",y)}}function te(){try{t.texStorage2D(...arguments)}catch(y){console.error("THREE.WebGLState:",y)}}function ve(){try{t.texStorage3D(...arguments)}catch(y){console.error("THREE.WebGLState:",y)}}function xe(){try{t.texImage2D(...arguments)}catch(y){console.error("THREE.WebGLState:",y)}}function j(){try{t.texImage3D(...arguments)}catch(y){console.error("THREE.WebGLState:",y)}}function ce(y){Ze.equals(y)===!1&&(t.scissor(y.x,y.y,y.z,y.w),Ze.copy(y))}function be(y){je.equals(y)===!1&&(t.viewport(y.x,y.y,y.z,y.w),je.copy(y))}function Se(y,ee){let ie=p.get(ee);ie===void 0&&(ie=new WeakMap,p.set(ee,ie));let ue=ie.get(y);ue===void 0&&(ue=t.getUniformBlockIndex(ee,y.name),ie.set(y,ue))}function oe(y,ee){let ue=p.get(ee).get(y);d.get(ee)!==ue&&(t.uniformBlockBinding(ee,ue,y.__bindingPointIndex),d.set(ee,ue))}function Ne(){t.disable(t.BLEND),t.disable(t.CULL_FACE),t.disable(t.DEPTH_TEST),t.disable(t.POLYGON_OFFSET_FILL),t.disable(t.SCISSOR_TEST),t.disable(t.STENCIL_TEST),t.disable(t.SAMPLE_ALPHA_TO_COVERAGE),t.blendEquation(t.FUNC_ADD),t.blendFunc(t.ONE,t.ZERO),t.blendFuncSeparate(t.ONE,t.ZERO,t.ONE,t.ZERO),t.blendColor(0,0,0,0),t.colorMask(!0,!0,!0,!0),t.clearColor(0,0,0,0),t.depthMask(!0),t.depthFunc(t.LESS),a.setReversed(!1),t.clearDepth(1),t.stencilMask(4294967295),t.stencilFunc(t.ALWAYS,0,4294967295),t.stencilOp(t.KEEP,t.KEEP,t.KEEP),t.clearStencil(0),t.cullFace(t.BACK),t.frontFace(t.CCW),t.polygonOffset(0,0),t.activeTexture(t.TEXTURE0),t.bindFramebuffer(t.FRAMEBUFFER,null),t.bindFramebuffer(t.DRAW_FRAMEBUFFER,null),t.bindFramebuffer(t.READ_FRAMEBUFFER,null),t.useProgram(null),t.lineWidth(1),t.scissor(0,0,t.canvas.width,t.canvas.height),t.viewport(0,0,t.canvas.width,t.canvas.height),T={},le=null,de={},v={},E=new WeakMap,g=[],A=null,b=!1,l=null,c=null,x=null,S=null,_=null,L=null,R=null,D=new Ve(0,0,0),I=0,m=!1,h=null,P=null,F=null,V=null,k=null,Ze.set(0,0,t.canvas.width,t.canvas.height),je.set(0,0,t.canvas.width,t.canvas.height),o.reset(),a.reset(),s.reset()}return{buffers:{color:o,depth:a,stencil:s},enable:J,disable:pe,bindFramebuffer:Le,drawBuffers:Me,useProgram:He,setBlending:et,setMaterial:De,setFlipSided:ye,setCullFace:_e,setLineWidth:tt,setPolygonOffset:ge,setScissorTest:Fe,activeTexture:dt,bindTexture:lt,unbindTexture:M,compressedTexImage2D:f,compressedTexImage3D:N,texImage2D:xe,texImage3D:j,updateUBOMapping:Se,uniformBlockBinding:oe,texStorage2D:te,texStorage3D:ve,texSubImage2D:z,texSubImage3D:Z,compressedTexSubImage2D:G,compressedTexSubImage3D:Ee,scissor:ce,viewport:be,reset:Ne}}function Xo(t,e,n,i){let r=rp(i);switch(n){case ir:return t*e;case oi:return t*e/r.components*r.byteLength;case An:return t*e/r.components*r.byteLength;case ai:return t*e*2/r.components*r.byteLength;case Rn:return t*e*2/r.components*r.byteLength;case rr:return t*e*3/r.components*r.byteLength;case ht:return t*e*4/r.components*r.byteLength;case Cn:return t*e*4/r.components*r.byteLength;case bn:case yn:return Math.floor((t+3)/4)*Math.floor((e+3)/4)*8;case Pn:case Ln:return Math.floor((t+3)/4)*Math.floor((e+3)/4)*16;case ci:case fi:return Math.max(t,16)*Math.max(e,8)/4;case si:case li:return Math.max(t,8)*Math.max(e,8)/2;case ui:case di:return Math.floor((t+3)/4)*Math.floor((e+3)/4)*8;case pi:return Math.floor((t+3)/4)*Math.floor((e+3)/4)*16;case hi:return Math.floor((t+3)/4)*Math.floor((e+3)/4)*16;case mi:return Math.floor((t+4)/5)*Math.floor((e+3)/4)*16;case _i:return Math.floor((t+4)/5)*Math.floor((e+4)/5)*16;case gi:return Math.floor((t+5)/6)*Math.floor((e+4)/5)*16;case vi:return Math.floor((t+5)/6)*Math.floor((e+5)/6)*16;case xi:return Math.floor((t+7)/8)*Math.floor((e+4)/5)*16;case Si:return Math.floor((t+7)/8)*Math.floor((e+5)/6)*16;case Ei:return Math.floor((t+7)/8)*Math.floor((e+7)/8)*16;case Mi:return Math.floor((t+9)/10)*Math.floor((e+4)/5)*16;case Ti:return Math.floor((t+9)/10)*Math.floor((e+5)/6)*16;case Ai:return Math.floor((t+9)/10)*Math.floor((e+7)/8)*16;case Ri:return Math.floor((t+9)/10)*Math.floor((e+9)/10)*16;case Ci:return Math.floor((t+11)/12)*Math.floor((e+9)/10)*16;case bi:return Math.floor((t+11)/12)*Math.floor((e+11)/12)*16;case yi:case Pi:case Li:return Math.ceil(t/4)*Math.ceil(e/4)*16;case wi:case Ui:return Math.ceil(t/4)*Math.ceil(e/4)*8;case Di:case Ii:return Math.ceil(t/4)*Math.ceil(e/4)*16}throw new Error(`Unable to determine texture byte length for ${n} format.`)}function rp(t){switch(t){case xt:case ji:return{byteLength:1,components:1};case Xt:case er:case Gt:return{byteLength:2,components:1};case Mn:case Tn:return{byteLength:2,components:4};case Ut:case En:case Ct:return{byteLength:4,components:1};case tr:case nr:return{byteLength:4,components:3}}throw new Error(`Unknown texture type ${t}.`)}function bf(t,e,n,i,r,o,a){let s=e.has("WEBGL_multisampled_render_to_texture")?e.get("WEBGL_multisampled_render_to_texture"):null,d=typeof navigator>"u"?!1:/OculusBrowser/g.test(navigator.userAgent),p=new se,T=new WeakMap,v,E=new WeakMap,g=!1;try{g=typeof OffscreenCanvas<"u"&&new OffscreenCanvas(1,1).getContext("2d")!==null}catch{}function A(M,f){return g?new OffscreenCanvas(M,f):Na("canvas")}function b(M,f,N){let z=1,Z=lt(M);if((Z.width>N||Z.height>N)&&(z=N/Math.max(Z.width,Z.height)),z<1)if(typeof HTMLImageElement<"u"&&M instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&M instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&M instanceof ImageBitmap||typeof VideoFrame<"u"&&M instanceof VideoFrame){let G=Math.floor(z*Z.width),Ee=Math.floor(z*Z.height);v===void 0&&(v=A(G,Ee));let te=f?A(G,Ee):v;return te.width=G,te.height=Ee,te.getContext("2d").drawImage(M,0,0,G,Ee),console.warn("THREE.WebGLRenderer: Texture has been resized from ("+Z.width+"x"+Z.height+") to ("+G+"x"+Ee+")."),te}else return"data"in M&&console.warn("THREE.WebGLRenderer: Image in DataTexture is too big ("+Z.width+"x"+Z.height+")."),M;return M}function l(M){return M.generateMipmaps}function c(M){t.generateMipmap(M)}function x(M){return M.isWebGLCubeRenderTarget?t.TEXTURE_CUBE_MAP:M.isWebGL3DRenderTarget?t.TEXTURE_3D:M.isWebGLArrayRenderTarget||M.isCompressedArrayTexture?t.TEXTURE_2D_ARRAY:t.TEXTURE_2D}function S(M,f,N,z,Z=!1){if(M!==null){if(t[M]!==void 0)return t[M];console.warn("THREE.WebGLRenderer: Attempt to use non-existing WebGL internal format '"+M+"'")}let G=f;if(f===t.RED&&(N===t.FLOAT&&(G=t.R32F),N===t.HALF_FLOAT&&(G=t.R16F),N===t.UNSIGNED_BYTE&&(G=t.R8)),f===t.RED_INTEGER&&(N===t.UNSIGNED_BYTE&&(G=t.R8UI),N===t.UNSIGNED_SHORT&&(G=t.R16UI),N===t.UNSIGNED_INT&&(G=t.R32UI),N===t.BYTE&&(G=t.R8I),N===t.SHORT&&(G=t.R16I),N===t.INT&&(G=t.R32I)),f===t.RG&&(N===t.FLOAT&&(G=t.RG32F),N===t.HALF_FLOAT&&(G=t.RG16F),N===t.UNSIGNED_BYTE&&(G=t.RG8)),f===t.RG_INTEGER&&(N===t.UNSIGNED_BYTE&&(G=t.RG8UI),N===t.UNSIGNED_SHORT&&(G=t.RG16UI),N===t.UNSIGNED_INT&&(G=t.RG32UI),N===t.BYTE&&(G=t.RG8I),N===t.SHORT&&(G=t.RG16I),N===t.INT&&(G=t.RG32I)),f===t.RGB_INTEGER&&(N===t.UNSIGNED_BYTE&&(G=t.RGB8UI),N===t.UNSIGNED_SHORT&&(G=t.RGB16UI),N===t.UNSIGNED_INT&&(G=t.RGB32UI),N===t.BYTE&&(G=t.RGB8I),N===t.SHORT&&(G=t.RGB16I),N===t.INT&&(G=t.RGB32I)),f===t.RGBA_INTEGER&&(N===t.UNSIGNED_BYTE&&(G=t.RGBA8UI),N===t.UNSIGNED_SHORT&&(G=t.RGBA16UI),N===t.UNSIGNED_INT&&(G=t.RGBA32UI),N===t.BYTE&&(G=t.RGBA8I),N===t.SHORT&&(G=t.RGBA16I),N===t.INT&&(G=t.RGBA32I)),f===t.RGB&&(N===t.UNSIGNED_INT_5_9_9_9_REV&&(G=t.RGB9_E5),N===t.UNSIGNED_INT_10F_11F_11F_REV&&(G=t.R11F_G11F_B10F)),f===t.RGBA){let Ee=Z?or:$e.getTransfer(z);N===t.FLOAT&&(G=t.RGBA32F),N===t.HALF_FLOAT&&(G=t.RGBA16F),N===t.UNSIGNED_BYTE&&(G=Ee===Xe?t.SRGB8_ALPHA8:t.RGBA8),N===t.UNSIGNED_SHORT_4_4_4_4&&(G=t.RGBA4),N===t.UNSIGNED_SHORT_5_5_5_1&&(G=t.RGB5_A1)}return(G===t.R16F||G===t.R32F||G===t.RG16F||G===t.RG32F||G===t.RGBA16F||G===t.RGBA32F)&&e.get("EXT_color_buffer_float"),G}function _(M,f){let N;return M?f===null||f===Ut||f===Yt?N=t.DEPTH24_STENCIL8:f===Ct?N=t.DEPTH32F_STENCIL8:f===Xt&&(N=t.DEPTH24_STENCIL8,console.warn("DepthTexture: 16 bit depth attachment is not supported with stencil. Using 24-bit attachment.")):f===null||f===Ut||f===Yt?N=t.DEPTH_COMPONENT24:f===Ct?N=t.DEPTH_COMPONENT32F:f===Xt&&(N=t.DEPTH_COMPONENT16),N}function L(M,f){return l(M)===!0||M.isFramebufferTexture&&M.minFilter!==pt&&M.minFilter!==Rt?Math.log2(Math.max(f.width,f.height))+1:M.mipmaps!==void 0&&M.mipmaps.length>0?M.mipmaps.length:M.isCompressedTexture&&Array.isArray(M.image)?f.mipmaps.length:1}function R(M){let f=M.target;f.removeEventListener("dispose",R),I(f),f.isVideoTexture&&T.delete(f)}function D(M){let f=M.target;f.removeEventListener("dispose",D),h(f)}function I(M){let f=i.get(M);if(f.__webglInit===void 0)return;let N=M.source,z=E.get(N);if(z){let Z=z[f.__cacheKey];Z.usedTimes--,Z.usedTimes===0&&m(M),Object.keys(z).length===0&&E.delete(N)}i.remove(M)}function m(M){let f=i.get(M);t.deleteTexture(f.__webglTexture);let N=M.source,z=E.get(N);delete z[f.__cacheKey],a.memory.textures--}function h(M){let f=i.get(M);if(M.depthTexture&&(M.depthTexture.dispose(),i.remove(M.depthTexture)),M.isWebGLCubeRenderTarget)for(let z=0;z<6;z++){if(Array.isArray(f.__webglFramebuffer[z]))for(let Z=0;Z<f.__webglFramebuffer[z].length;Z++)t.deleteFramebuffer(f.__webglFramebuffer[z][Z]);else t.deleteFramebuffer(f.__webglFramebuffer[z]);f.__webglDepthbuffer&&t.deleteRenderbuffer(f.__webglDepthbuffer[z])}else{if(Array.isArray(f.__webglFramebuffer))for(let z=0;z<f.__webglFramebuffer.length;z++)t.deleteFramebuffer(f.__webglFramebuffer[z]);else t.deleteFramebuffer(f.__webglFramebuffer);if(f.__webglDepthbuffer&&t.deleteRenderbuffer(f.__webglDepthbuffer),f.__webglMultisampledFramebuffer&&t.deleteFramebuffer(f.__webglMultisampledFramebuffer),f.__webglColorRenderbuffer)for(let z=0;z<f.__webglColorRenderbuffer.length;z++)f.__webglColorRenderbuffer[z]&&t.deleteRenderbuffer(f.__webglColorRenderbuffer[z]);f.__webglDepthRenderbuffer&&t.deleteRenderbuffer(f.__webglDepthRenderbuffer)}let N=M.textures;for(let z=0,Z=N.length;z<Z;z++){let G=i.get(N[z]);G.__webglTexture&&(t.deleteTexture(G.__webglTexture),a.memory.textures--),i.remove(N[z])}i.remove(M)}let P=0;function F(){P=0}function V(){let M=P;return M>=r.maxTextures&&console.warn("THREE.WebGLTextures: Trying to use "+M+" texture units while this GPU supports only "+r.maxTextures),P+=1,M}function k(M){let f=[];return f.push(M.wrapS),f.push(M.wrapT),f.push(M.wrapR||0),f.push(M.magFilter),f.push(M.minFilter),f.push(M.anisotropy),f.push(M.internalFormat),f.push(M.format),f.push(M.type),f.push(M.generateMipmaps),f.push(M.premultiplyAlpha),f.push(M.flipY),f.push(M.unpackAlignment),f.push(M.colorSpace),f.join()}function q(M,f){let N=i.get(M);if(M.isVideoTexture&&Fe(M),M.isRenderTargetTexture===!1&&M.isExternalTexture!==!0&&M.version>0&&N.__version!==M.version){let z=M.image;if(z===null)console.warn("THREE.WebGLRenderer: Texture marked for update but no image data found.");else if(z.complete===!1)console.warn("THREE.WebGLRenderer: Texture marked for update but image is incomplete");else{X(N,M,f);return}}else M.isExternalTexture&&(N.__webglTexture=M.sourceTexture?M.sourceTexture:null);n.bindTexture(t.TEXTURE_2D,N.__webglTexture,t.TEXTURE0+f)}function W(M,f){let N=i.get(M);if(M.isRenderTargetTexture===!1&&M.version>0&&N.__version!==M.version){X(N,M,f);return}n.bindTexture(t.TEXTURE_2D_ARRAY,N.__webglTexture,t.TEXTURE0+f)}function ne(M,f){let N=i.get(M);if(M.isRenderTargetTexture===!1&&M.version>0&&N.__version!==M.version){X(N,M,f);return}n.bindTexture(t.TEXTURE_3D,N.__webglTexture,t.TEXTURE0+f)}function H(M,f){let N=i.get(M);if(M.version>0&&N.__version!==M.version){J(N,M,f);return}n.bindTexture(t.TEXTURE_CUBE_MAP,N.__webglTexture,t.TEXTURE0+f)}let le={[no]:t.REPEAT,[cn]:t.CLAMP_TO_EDGE,[va]:t.MIRRORED_REPEAT},de={[pt]:t.NEAREST,[xa]:t.NEAREST_MIPMAP_NEAREST,[ri]:t.NEAREST_MIPMAP_LINEAR,[Rt]:t.LINEAR,[Qi]:t.LINEAR_MIPMAP_NEAREST,[Wt]:t.LINEAR_MIPMAP_LINEAR},Re={[Ta]:t.NEVER,[Pa]:t.ALWAYS,[Aa]:t.LESS,[ar]:t.LEQUAL,[Ra]:t.EQUAL,[ya]:t.GEQUAL,[Ca]:t.GREATER,[ba]:t.NOTEQUAL};function Oe(M,f){if(f.type===Ct&&e.has("OES_texture_float_linear")===!1&&(f.magFilter===Rt||f.magFilter===Qi||f.magFilter===ri||f.magFilter===Wt||f.minFilter===Rt||f.minFilter===Qi||f.minFilter===ri||f.minFilter===Wt)&&console.warn("THREE.WebGLRenderer: Unable to use linear filtering with floating point textures. OES_texture_float_linear not supported on this device."),t.texParameteri(M,t.TEXTURE_WRAP_S,le[f.wrapS]),t.texParameteri(M,t.TEXTURE_WRAP_T,le[f.wrapT]),(M===t.TEXTURE_3D||M===t.TEXTURE_2D_ARRAY)&&t.texParameteri(M,t.TEXTURE_WRAP_R,le[f.wrapR]),t.texParameteri(M,t.TEXTURE_MAG_FILTER,de[f.magFilter]),t.texParameteri(M,t.TEXTURE_MIN_FILTER,de[f.minFilter]),f.compareFunction&&(t.texParameteri(M,t.TEXTURE_COMPARE_MODE,t.COMPARE_REF_TO_TEXTURE),t.texParameteri(M,t.TEXTURE_COMPARE_FUNC,Re[f.compareFunction])),e.has("EXT_texture_filter_anisotropic")===!0){if(f.magFilter===pt||f.minFilter!==ri&&f.minFilter!==Wt||f.type===Ct&&e.has("OES_texture_float_linear")===!1)return;if(f.anisotropy>1||i.get(f).__currentAnisotropy){let N=e.get("EXT_texture_filter_anisotropic");t.texParameterf(M,N.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(f.anisotropy,r.getMaxAnisotropy())),i.get(f).__currentAnisotropy=f.anisotropy}}}function Ze(M,f){let N=!1;M.__webglInit===void 0&&(M.__webglInit=!0,f.addEventListener("dispose",R));let z=f.source,Z=E.get(z);Z===void 0&&(Z={},E.set(z,Z));let G=k(f);if(G!==M.__cacheKey){Z[G]===void 0&&(Z[G]={texture:t.createTexture(),usedTimes:0},a.memory.textures++,N=!0),Z[G].usedTimes++;let Ee=Z[M.__cacheKey];Ee!==void 0&&(Z[M.__cacheKey].usedTimes--,Ee.usedTimes===0&&m(f)),M.__cacheKey=G,M.__webglTexture=Z[G].texture}return N}function je(M,f,N){return Math.floor(Math.floor(M/N)/f)}function ke(M,f,N,z){let G=M.updateRanges;if(G.length===0)n.texSubImage2D(t.TEXTURE_2D,0,0,0,f.width,f.height,N,z,f.data);else{G.sort((j,ce)=>j.start-ce.start);let Ee=0;for(let j=1;j<G.length;j++){let ce=G[Ee],be=G[j],Se=ce.start+ce.count,oe=je(be.start,f.width,4),Ne=je(ce.start,f.width,4);be.start<=Se+1&&oe===Ne&&je(be.start+be.count-1,f.width,4)===oe?ce.count=Math.max(ce.count,be.start+be.count-ce.start):(++Ee,G[Ee]=be)}G.length=Ee+1;let te=t.getParameter(t.UNPACK_ROW_LENGTH),ve=t.getParameter(t.UNPACK_SKIP_PIXELS),xe=t.getParameter(t.UNPACK_SKIP_ROWS);t.pixelStorei(t.UNPACK_ROW_LENGTH,f.width);for(let j=0,ce=G.length;j<ce;j++){let be=G[j],Se=Math.floor(be.start/4),oe=Math.ceil(be.count/4),Ne=Se%f.width,y=Math.floor(Se/f.width),ee=oe,ie=1;t.pixelStorei(t.UNPACK_SKIP_PIXELS,Ne),t.pixelStorei(t.UNPACK_SKIP_ROWS,y),n.texSubImage2D(t.TEXTURE_2D,0,Ne,y,ee,ie,N,z,f.data)}M.clearUpdateRanges(),t.pixelStorei(t.UNPACK_ROW_LENGTH,te),t.pixelStorei(t.UNPACK_SKIP_PIXELS,ve),t.pixelStorei(t.UNPACK_SKIP_ROWS,xe)}}function X(M,f,N){let z=t.TEXTURE_2D;(f.isDataArrayTexture||f.isCompressedArrayTexture)&&(z=t.TEXTURE_2D_ARRAY),f.isData3DTexture&&(z=t.TEXTURE_3D);let Z=Ze(M,f),G=f.source;n.bindTexture(z,M.__webglTexture,t.TEXTURE0+N);let Ee=i.get(G);if(G.version!==Ee.__version||Z===!0){n.activeTexture(t.TEXTURE0+N);let te=$e.getPrimaries($e.workingColorSpace),ve=f.colorSpace===Zt?null:$e.getPrimaries(f.colorSpace),xe=f.colorSpace===Zt||te===ve?t.NONE:t.BROWSER_DEFAULT_WEBGL;t.pixelStorei(t.UNPACK_FLIP_Y_WEBGL,f.flipY),t.pixelStorei(t.UNPACK_PREMULTIPLY_ALPHA_WEBGL,f.premultiplyAlpha),t.pixelStorei(t.UNPACK_ALIGNMENT,f.unpackAlignment),t.pixelStorei(t.UNPACK_COLORSPACE_CONVERSION_WEBGL,xe);let j=b(f.image,!1,r.maxTextureSize);j=dt(f,j);let ce=o.convert(f.format,f.colorSpace),be=o.convert(f.type),Se=S(f.internalFormat,ce,be,f.colorSpace,f.isVideoTexture);Oe(z,f);let oe,Ne=f.mipmaps,y=f.isVideoTexture!==!0,ee=Ee.__version===void 0||Z===!0,ie=G.dataReady,ue=L(f,j);if(f.isDepthTexture)Se=_(f.format===Kt,f.type),ee&&(y?n.texStorage2D(t.TEXTURE_2D,1,Se,j.width,j.height):n.texImage2D(t.TEXTURE_2D,0,Se,j.width,j.height,0,ce,be,null));else if(f.isDataTexture)if(Ne.length>0){y&&ee&&n.texStorage2D(t.TEXTURE_2D,ue,Se,Ne[0].width,Ne[0].height);for(let $=0,Y=Ne.length;$<Y;$++)oe=Ne[$],y?ie&&n.texSubImage2D(t.TEXTURE_2D,$,0,0,oe.width,oe.height,ce,be,oe.data):n.texImage2D(t.TEXTURE_2D,$,Se,oe.width,oe.height,0,ce,be,oe.data);f.generateMipmaps=!1}else y?(ee&&n.texStorage2D(t.TEXTURE_2D,ue,Se,j.width,j.height),ie&&ke(f,j,ce,be)):n.texImage2D(t.TEXTURE_2D,0,Se,j.width,j.height,0,ce,be,j.data);else if(f.isCompressedTexture)if(f.isCompressedArrayTexture){y&&ee&&n.texStorage3D(t.TEXTURE_2D_ARRAY,ue,Se,Ne[0].width,Ne[0].height,j.depth);for(let $=0,Y=Ne.length;$<Y;$++)if(oe=Ne[$],f.format!==ht)if(ce!==null)if(y){if(ie)if(f.layerUpdates.size>0){let me=Xo(oe.width,oe.height,f.format,f.type);for(let Ue of f.layerUpdates){let Je=oe.data.subarray(Ue*me/oe.data.BYTES_PER_ELEMENT,(Ue+1)*me/oe.data.BYTES_PER_ELEMENT);n.compressedTexSubImage3D(t.TEXTURE_2D_ARRAY,$,0,0,Ue,oe.width,oe.height,1,ce,Je)}f.clearLayerUpdates()}else n.compressedTexSubImage3D(t.TEXTURE_2D_ARRAY,$,0,0,0,oe.width,oe.height,j.depth,ce,oe.data)}else n.compressedTexImage3D(t.TEXTURE_2D_ARRAY,$,Se,oe.width,oe.height,j.depth,0,oe.data,0,0);else console.warn("THREE.WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()");else y?ie&&n.texSubImage3D(t.TEXTURE_2D_ARRAY,$,0,0,0,oe.width,oe.height,j.depth,ce,be,oe.data):n.texImage3D(t.TEXTURE_2D_ARRAY,$,Se,oe.width,oe.height,j.depth,0,ce,be,oe.data)}else{y&&ee&&n.texStorage2D(t.TEXTURE_2D,ue,Se,Ne[0].width,Ne[0].height);for(let $=0,Y=Ne.length;$<Y;$++)oe=Ne[$],f.format!==ht?ce!==null?y?ie&&n.compressedTexSubImage2D(t.TEXTURE_2D,$,0,0,oe.width,oe.height,ce,oe.data):n.compressedTexImage2D(t.TEXTURE_2D,$,Se,oe.width,oe.height,0,oe.data):console.warn("THREE.WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()"):y?ie&&n.texSubImage2D(t.TEXTURE_2D,$,0,0,oe.width,oe.height,ce,be,oe.data):n.texImage2D(t.TEXTURE_2D,$,Se,oe.width,oe.height,0,ce,be,oe.data)}else if(f.isDataArrayTexture)if(y){if(ee&&n.texStorage3D(t.TEXTURE_2D_ARRAY,ue,Se,j.width,j.height,j.depth),ie)if(f.layerUpdates.size>0){let $=Xo(j.width,j.height,f.format,f.type);for(let Y of f.layerUpdates){let me=j.data.subarray(Y*$/j.data.BYTES_PER_ELEMENT,(Y+1)*$/j.data.BYTES_PER_ELEMENT);n.texSubImage3D(t.TEXTURE_2D_ARRAY,0,0,0,Y,j.width,j.height,1,ce,be,me)}f.clearLayerUpdates()}else n.texSubImage3D(t.TEXTURE_2D_ARRAY,0,0,0,0,j.width,j.height,j.depth,ce,be,j.data)}else n.texImage3D(t.TEXTURE_2D_ARRAY,0,Se,j.width,j.height,j.depth,0,ce,be,j.data);else if(f.isData3DTexture)y?(ee&&n.texStorage3D(t.TEXTURE_3D,ue,Se,j.width,j.height,j.depth),ie&&n.texSubImage3D(t.TEXTURE_3D,0,0,0,0,j.width,j.height,j.depth,ce,be,j.data)):n.texImage3D(t.TEXTURE_3D,0,Se,j.width,j.height,j.depth,0,ce,be,j.data);else if(f.isFramebufferTexture){if(ee)if(y)n.texStorage2D(t.TEXTURE_2D,ue,Se,j.width,j.height);else{let $=j.width,Y=j.height;for(let me=0;me<ue;me++)n.texImage2D(t.TEXTURE_2D,me,Se,$,Y,0,ce,be,null),$>>=1,Y>>=1}}else if(Ne.length>0){if(y&&ee){let $=lt(Ne[0]);n.texStorage2D(t.TEXTURE_2D,ue,Se,$.width,$.height)}for(let $=0,Y=Ne.length;$<Y;$++)oe=Ne[$],y?ie&&n.texSubImage2D(t.TEXTURE_2D,$,0,0,ce,be,oe):n.texImage2D(t.TEXTURE_2D,$,Se,ce,be,oe);f.generateMipmaps=!1}else if(y){if(ee){let $=lt(j);n.texStorage2D(t.TEXTURE_2D,ue,Se,$.width,$.height)}ie&&n.texSubImage2D(t.TEXTURE_2D,0,0,0,ce,be,j)}else n.texImage2D(t.TEXTURE_2D,0,Se,ce,be,j);l(f)&&c(z),Ee.__version=G.version,f.onUpdate&&f.onUpdate(f)}M.__version=f.version}function J(M,f,N){if(f.image.length!==6)return;let z=Ze(M,f),Z=f.source;n.bindTexture(t.TEXTURE_CUBE_MAP,M.__webglTexture,t.TEXTURE0+N);let G=i.get(Z);if(Z.version!==G.__version||z===!0){n.activeTexture(t.TEXTURE0+N);let Ee=$e.getPrimaries($e.workingColorSpace),te=f.colorSpace===Zt?null:$e.getPrimaries(f.colorSpace),ve=f.colorSpace===Zt||Ee===te?t.NONE:t.BROWSER_DEFAULT_WEBGL;t.pixelStorei(t.UNPACK_FLIP_Y_WEBGL,f.flipY),t.pixelStorei(t.UNPACK_PREMULTIPLY_ALPHA_WEBGL,f.premultiplyAlpha),t.pixelStorei(t.UNPACK_ALIGNMENT,f.unpackAlignment),t.pixelStorei(t.UNPACK_COLORSPACE_CONVERSION_WEBGL,ve);let xe=f.isCompressedTexture||f.image[0].isCompressedTexture,j=f.image[0]&&f.image[0].isDataTexture,ce=[];for(let Y=0;Y<6;Y++)!xe&&!j?ce[Y]=b(f.image[Y],!0,r.maxCubemapSize):ce[Y]=j?f.image[Y].image:f.image[Y],ce[Y]=dt(f,ce[Y]);let be=ce[0],Se=o.convert(f.format,f.colorSpace),oe=o.convert(f.type),Ne=S(f.internalFormat,Se,oe,f.colorSpace),y=f.isVideoTexture!==!0,ee=G.__version===void 0||z===!0,ie=Z.dataReady,ue=L(f,be);Oe(t.TEXTURE_CUBE_MAP,f);let $;if(xe){y&&ee&&n.texStorage2D(t.TEXTURE_CUBE_MAP,ue,Ne,be.width,be.height);for(let Y=0;Y<6;Y++){$=ce[Y].mipmaps;for(let me=0;me<$.length;me++){let Ue=$[me];f.format!==ht?Se!==null?y?ie&&n.compressedTexSubImage2D(t.TEXTURE_CUBE_MAP_POSITIVE_X+Y,me,0,0,Ue.width,Ue.height,Se,Ue.data):n.compressedTexImage2D(t.TEXTURE_CUBE_MAP_POSITIVE_X+Y,me,Ne,Ue.width,Ue.height,0,Ue.data):console.warn("THREE.WebGLRenderer: Attempt to load unsupported compressed texture format in .setTextureCube()"):y?ie&&n.texSubImage2D(t.TEXTURE_CUBE_MAP_POSITIVE_X+Y,me,0,0,Ue.width,Ue.height,Se,oe,Ue.data):n.texImage2D(t.TEXTURE_CUBE_MAP_POSITIVE_X+Y,me,Ne,Ue.width,Ue.height,0,Se,oe,Ue.data)}}}else{if($=f.mipmaps,y&&ee){$.length>0&&ue++;let Y=lt(ce[0]);n.texStorage2D(t.TEXTURE_CUBE_MAP,ue,Ne,Y.width,Y.height)}for(let Y=0;Y<6;Y++)if(j){y?ie&&n.texSubImage2D(t.TEXTURE_CUBE_MAP_POSITIVE_X+Y,0,0,0,ce[Y].width,ce[Y].height,Se,oe,ce[Y].data):n.texImage2D(t.TEXTURE_CUBE_MAP_POSITIVE_X+Y,0,Ne,ce[Y].width,ce[Y].height,0,Se,oe,ce[Y].data);for(let me=0;me<$.length;me++){let Je=$[me].image[Y].image;y?ie&&n.texSubImage2D(t.TEXTURE_CUBE_MAP_POSITIVE_X+Y,me+1,0,0,Je.width,Je.height,Se,oe,Je.data):n.texImage2D(t.TEXTURE_CUBE_MAP_POSITIVE_X+Y,me+1,Ne,Je.width,Je.height,0,Se,oe,Je.data)}}else{y?ie&&n.texSubImage2D(t.TEXTURE_CUBE_MAP_POSITIVE_X+Y,0,0,0,Se,oe,ce[Y]):n.texImage2D(t.TEXTURE_CUBE_MAP_POSITIVE_X+Y,0,Ne,Se,oe,ce[Y]);for(let me=0;me<$.length;me++){let Ue=$[me];y?ie&&n.texSubImage2D(t.TEXTURE_CUBE_MAP_POSITIVE_X+Y,me+1,0,0,Se,oe,Ue.image[Y]):n.texImage2D(t.TEXTURE_CUBE_MAP_POSITIVE_X+Y,me+1,Ne,Se,oe,Ue.image[Y])}}}l(f)&&c(t.TEXTURE_CUBE_MAP),G.__version=Z.version,f.onUpdate&&f.onUpdate(f)}M.__version=f.version}function pe(M,f,N,z,Z,G){let Ee=o.convert(N.format,N.colorSpace),te=o.convert(N.type),ve=S(N.internalFormat,Ee,te,N.colorSpace),xe=i.get(f),j=i.get(N);if(j.__renderTarget=f,!xe.__hasExternalTextures){let ce=Math.max(1,f.width>>G),be=Math.max(1,f.height>>G);Z===t.TEXTURE_3D||Z===t.TEXTURE_2D_ARRAY?n.texImage3D(Z,G,ve,ce,be,f.depth,0,Ee,te,null):n.texImage2D(Z,G,ve,ce,be,0,Ee,te,null)}n.bindFramebuffer(t.FRAMEBUFFER,M),ge(f)?s.framebufferTexture2DMultisampleEXT(t.FRAMEBUFFER,z,Z,j.__webglTexture,0,tt(f)):(Z===t.TEXTURE_2D||Z>=t.TEXTURE_CUBE_MAP_POSITIVE_X&&Z<=t.TEXTURE_CUBE_MAP_NEGATIVE_Z)&&t.framebufferTexture2D(t.FRAMEBUFFER,z,Z,j.__webglTexture,G),n.bindFramebuffer(t.FRAMEBUFFER,null)}function Le(M,f,N){if(t.bindRenderbuffer(t.RENDERBUFFER,M),f.depthBuffer){let z=f.depthTexture,Z=z&&z.isDepthTexture?z.type:null,G=_(f.stencilBuffer,Z),Ee=f.stencilBuffer?t.DEPTH_STENCIL_ATTACHMENT:t.DEPTH_ATTACHMENT,te=tt(f);ge(f)?s.renderbufferStorageMultisampleEXT(t.RENDERBUFFER,te,G,f.width,f.height):N?t.renderbufferStorageMultisample(t.RENDERBUFFER,te,G,f.width,f.height):t.renderbufferStorage(t.RENDERBUFFER,G,f.width,f.height),t.framebufferRenderbuffer(t.FRAMEBUFFER,Ee,t.RENDERBUFFER,M)}else{let z=f.textures;for(let Z=0;Z<z.length;Z++){let G=z[Z],Ee=o.convert(G.format,G.colorSpace),te=o.convert(G.type),ve=S(G.internalFormat,Ee,te,G.colorSpace),xe=tt(f);N&&ge(f)===!1?t.renderbufferStorageMultisample(t.RENDERBUFFER,xe,ve,f.width,f.height):ge(f)?s.renderbufferStorageMultisampleEXT(t.RENDERBUFFER,xe,ve,f.width,f.height):t.renderbufferStorage(t.RENDERBUFFER,ve,f.width,f.height)}}t.bindRenderbuffer(t.RENDERBUFFER,null)}function Me(M,f){if(f&&f.isWebGLCubeRenderTarget)throw new Error("Depth Texture with cube render targets is not supported");if(n.bindFramebuffer(t.FRAMEBUFFER,M),!(f.depthTexture&&f.depthTexture.isDepthTexture))throw new Error("renderTarget.depthTexture must be an instance of THREE.DepthTexture");let z=i.get(f.depthTexture);z.__renderTarget=f,(!z.__webglTexture||f.depthTexture.image.width!==f.width||f.depthTexture.image.height!==f.height)&&(f.depthTexture.image.width=f.width,f.depthTexture.image.height=f.height,f.depthTexture.needsUpdate=!0),q(f.depthTexture,0);let Z=z.__webglTexture,G=tt(f);if(f.depthTexture.format===qt)ge(f)?s.framebufferTexture2DMultisampleEXT(t.FRAMEBUFFER,t.DEPTH_ATTACHMENT,t.TEXTURE_2D,Z,0,G):t.framebufferTexture2D(t.FRAMEBUFFER,t.DEPTH_ATTACHMENT,t.TEXTURE_2D,Z,0);else if(f.depthTexture.format===Kt)ge(f)?s.framebufferTexture2DMultisampleEXT(t.FRAMEBUFFER,t.DEPTH_STENCIL_ATTACHMENT,t.TEXTURE_2D,Z,0,G):t.framebufferTexture2D(t.FRAMEBUFFER,t.DEPTH_STENCIL_ATTACHMENT,t.TEXTURE_2D,Z,0);else throw new Error("Unknown depthTexture format")}function He(M){let f=i.get(M),N=M.isWebGLCubeRenderTarget===!0;if(f.__boundDepthTexture!==M.depthTexture){let z=M.depthTexture;if(f.__depthDisposeCallback&&f.__depthDisposeCallback(),z){let Z=()=>{delete f.__boundDepthTexture,delete f.__depthDisposeCallback,z.removeEventListener("dispose",Z)};z.addEventListener("dispose",Z),f.__depthDisposeCallback=Z}f.__boundDepthTexture=z}if(M.depthTexture&&!f.__autoAllocateDepthBuffer){if(N)throw new Error("target.depthTexture not supported in Cube render targets");let z=M.texture.mipmaps;z&&z.length>0?Me(f.__webglFramebuffer[0],M):Me(f.__webglFramebuffer,M)}else if(N){f.__webglDepthbuffer=[];for(let z=0;z<6;z++)if(n.bindFramebuffer(t.FRAMEBUFFER,f.__webglFramebuffer[z]),f.__webglDepthbuffer[z]===void 0)f.__webglDepthbuffer[z]=t.createRenderbuffer(),Le(f.__webglDepthbuffer[z],M,!1);else{let Z=M.stencilBuffer?t.DEPTH_STENCIL_ATTACHMENT:t.DEPTH_ATTACHMENT,G=f.__webglDepthbuffer[z];t.bindRenderbuffer(t.RENDERBUFFER,G),t.framebufferRenderbuffer(t.FRAMEBUFFER,Z,t.RENDERBUFFER,G)}}else{let z=M.texture.mipmaps;if(z&&z.length>0?n.bindFramebuffer(t.FRAMEBUFFER,f.__webglFramebuffer[0]):n.bindFramebuffer(t.FRAMEBUFFER,f.__webglFramebuffer),f.__webglDepthbuffer===void 0)f.__webglDepthbuffer=t.createRenderbuffer(),Le(f.__webglDepthbuffer,M,!1);else{let Z=M.stencilBuffer?t.DEPTH_STENCIL_ATTACHMENT:t.DEPTH_ATTACHMENT,G=f.__webglDepthbuffer;t.bindRenderbuffer(t.RENDERBUFFER,G),t.framebufferRenderbuffer(t.FRAMEBUFFER,Z,t.RENDERBUFFER,G)}}n.bindFramebuffer(t.FRAMEBUFFER,null)}function _t(M,f,N){let z=i.get(M);f!==void 0&&pe(z.__webglFramebuffer,M,M.texture,t.COLOR_ATTACHMENT0,t.TEXTURE_2D,0),N!==void 0&&He(M)}function C(M){let f=M.texture,N=i.get(M),z=i.get(f);M.addEventListener("dispose",D);let Z=M.textures,G=M.isWebGLCubeRenderTarget===!0,Ee=Z.length>1;if(Ee||(z.__webglTexture===void 0&&(z.__webglTexture=t.createTexture()),z.__version=f.version,a.memory.textures++),G){N.__webglFramebuffer=[];for(let te=0;te<6;te++)if(f.mipmaps&&f.mipmaps.length>0){N.__webglFramebuffer[te]=[];for(let ve=0;ve<f.mipmaps.length;ve++)N.__webglFramebuffer[te][ve]=t.createFramebuffer()}else N.__webglFramebuffer[te]=t.createFramebuffer()}else{if(f.mipmaps&&f.mipmaps.length>0){N.__webglFramebuffer=[];for(let te=0;te<f.mipmaps.length;te++)N.__webglFramebuffer[te]=t.createFramebuffer()}else N.__webglFramebuffer=t.createFramebuffer();if(Ee)for(let te=0,ve=Z.length;te<ve;te++){let xe=i.get(Z[te]);xe.__webglTexture===void 0&&(xe.__webglTexture=t.createTexture(),a.memory.textures++)}if(M.samples>0&&ge(M)===!1){N.__webglMultisampledFramebuffer=t.createFramebuffer(),N.__webglColorRenderbuffer=[],n.bindFramebuffer(t.FRAMEBUFFER,N.__webglMultisampledFramebuffer);for(let te=0;te<Z.length;te++){let ve=Z[te];N.__webglColorRenderbuffer[te]=t.createRenderbuffer(),t.bindRenderbuffer(t.RENDERBUFFER,N.__webglColorRenderbuffer[te]);let xe=o.convert(ve.format,ve.colorSpace),j=o.convert(ve.type),ce=S(ve.internalFormat,xe,j,ve.colorSpace,M.isXRRenderTarget===!0),be=tt(M);t.renderbufferStorageMultisample(t.RENDERBUFFER,be,ce,M.width,M.height),t.framebufferRenderbuffer(t.FRAMEBUFFER,t.COLOR_ATTACHMENT0+te,t.RENDERBUFFER,N.__webglColorRenderbuffer[te])}t.bindRenderbuffer(t.RENDERBUFFER,null),M.depthBuffer&&(N.__webglDepthRenderbuffer=t.createRenderbuffer(),Le(N.__webglDepthRenderbuffer,M,!0)),n.bindFramebuffer(t.FRAMEBUFFER,null)}}if(G){n.bindTexture(t.TEXTURE_CUBE_MAP,z.__webglTexture),Oe(t.TEXTURE_CUBE_MAP,f);for(let te=0;te<6;te++)if(f.mipmaps&&f.mipmaps.length>0)for(let ve=0;ve<f.mipmaps.length;ve++)pe(N.__webglFramebuffer[te][ve],M,f,t.COLOR_ATTACHMENT0,t.TEXTURE_CUBE_MAP_POSITIVE_X+te,ve);else pe(N.__webglFramebuffer[te],M,f,t.COLOR_ATTACHMENT0,t.TEXTURE_CUBE_MAP_POSITIVE_X+te,0);l(f)&&c(t.TEXTURE_CUBE_MAP),n.unbindTexture()}else if(Ee){for(let te=0,ve=Z.length;te<ve;te++){let xe=Z[te],j=i.get(xe),ce=t.TEXTURE_2D;(M.isWebGL3DRenderTarget||M.isWebGLArrayRenderTarget)&&(ce=M.isWebGL3DRenderTarget?t.TEXTURE_3D:t.TEXTURE_2D_ARRAY),n.bindTexture(ce,j.__webglTexture),Oe(ce,xe),pe(N.__webglFramebuffer,M,xe,t.COLOR_ATTACHMENT0+te,ce,0),l(xe)&&c(ce)}n.unbindTexture()}else{let te=t.TEXTURE_2D;if((M.isWebGL3DRenderTarget||M.isWebGLArrayRenderTarget)&&(te=M.isWebGL3DRenderTarget?t.TEXTURE_3D:t.TEXTURE_2D_ARRAY),n.bindTexture(te,z.__webglTexture),Oe(te,f),f.mipmaps&&f.mipmaps.length>0)for(let ve=0;ve<f.mipmaps.length;ve++)pe(N.__webglFramebuffer[ve],M,f,t.COLOR_ATTACHMENT0,te,ve);else pe(N.__webglFramebuffer,M,f,t.COLOR_ATTACHMENT0,te,0);l(f)&&c(te),n.unbindTexture()}M.depthBuffer&&He(M)}function et(M){let f=M.textures;for(let N=0,z=f.length;N<z;N++){let Z=f[N];if(l(Z)){let G=x(M),Ee=i.get(Z).__webglTexture;n.bindTexture(G,Ee),c(G),n.unbindTexture()}}}let De=[],ye=[];function _e(M){if(M.samples>0){if(ge(M)===!1){let f=M.textures,N=M.width,z=M.height,Z=t.COLOR_BUFFER_BIT,G=M.stencilBuffer?t.DEPTH_STENCIL_ATTACHMENT:t.DEPTH_ATTACHMENT,Ee=i.get(M),te=f.length>1;if(te)for(let xe=0;xe<f.length;xe++)n.bindFramebuffer(t.FRAMEBUFFER,Ee.__webglMultisampledFramebuffer),t.framebufferRenderbuffer(t.FRAMEBUFFER,t.COLOR_ATTACHMENT0+xe,t.RENDERBUFFER,null),n.bindFramebuffer(t.FRAMEBUFFER,Ee.__webglFramebuffer),t.framebufferTexture2D(t.DRAW_FRAMEBUFFER,t.COLOR_ATTACHMENT0+xe,t.TEXTURE_2D,null,0);n.bindFramebuffer(t.READ_FRAMEBUFFER,Ee.__webglMultisampledFramebuffer);let ve=M.texture.mipmaps;ve&&ve.length>0?n.bindFramebuffer(t.DRAW_FRAMEBUFFER,Ee.__webglFramebuffer[0]):n.bindFramebuffer(t.DRAW_FRAMEBUFFER,Ee.__webglFramebuffer);for(let xe=0;xe<f.length;xe++){if(M.resolveDepthBuffer&&(M.depthBuffer&&(Z|=t.DEPTH_BUFFER_BIT),M.stencilBuffer&&M.resolveStencilBuffer&&(Z|=t.STENCIL_BUFFER_BIT)),te){t.framebufferRenderbuffer(t.READ_FRAMEBUFFER,t.COLOR_ATTACHMENT0,t.RENDERBUFFER,Ee.__webglColorRenderbuffer[xe]);let j=i.get(f[xe]).__webglTexture;t.framebufferTexture2D(t.DRAW_FRAMEBUFFER,t.COLOR_ATTACHMENT0,t.TEXTURE_2D,j,0)}t.blitFramebuffer(0,0,N,z,0,0,N,z,Z,t.NEAREST),d===!0&&(De.length=0,ye.length=0,De.push(t.COLOR_ATTACHMENT0+xe),M.depthBuffer&&M.resolveDepthBuffer===!1&&(De.push(G),ye.push(G),t.invalidateFramebuffer(t.DRAW_FRAMEBUFFER,ye)),t.invalidateFramebuffer(t.READ_FRAMEBUFFER,De))}if(n.bindFramebuffer(t.READ_FRAMEBUFFER,null),n.bindFramebuffer(t.DRAW_FRAMEBUFFER,null),te)for(let xe=0;xe<f.length;xe++){n.bindFramebuffer(t.FRAMEBUFFER,Ee.__webglMultisampledFramebuffer),t.framebufferRenderbuffer(t.FRAMEBUFFER,t.COLOR_ATTACHMENT0+xe,t.RENDERBUFFER,Ee.__webglColorRenderbuffer[xe]);let j=i.get(f[xe]).__webglTexture;n.bindFramebuffer(t.FRAMEBUFFER,Ee.__webglFramebuffer),t.framebufferTexture2D(t.DRAW_FRAMEBUFFER,t.COLOR_ATTACHMENT0+xe,t.TEXTURE_2D,j,0)}n.bindFramebuffer(t.DRAW_FRAMEBUFFER,Ee.__webglMultisampledFramebuffer)}else if(M.depthBuffer&&M.resolveDepthBuffer===!1&&d){let f=M.stencilBuffer?t.DEPTH_STENCIL_ATTACHMENT:t.DEPTH_ATTACHMENT;t.invalidateFramebuffer(t.DRAW_FRAMEBUFFER,[f])}}}function tt(M){return Math.min(r.maxSamples,M.samples)}function ge(M){let f=i.get(M);return M.samples>0&&e.has("WEBGL_multisampled_render_to_texture")===!0&&f.__useRenderToTexture!==!1}function Fe(M){let f=a.render.frame;T.get(M)!==f&&(T.set(M,f),M.update())}function dt(M,f){let N=M.colorSpace,z=M.format,Z=M.type;return M.isCompressedTexture===!0||M.isVideoTexture===!0||N!==Jt&&N!==Zt&&($e.getTransfer(N)===Xe?(z!==ht||Z!==xt)&&console.warn("THREE.WebGLTextures: sRGB encoded textures have to use RGBAFormat and UnsignedByteType."):console.error("THREE.WebGLTextures: Unsupported texture color space:",N)),f}function lt(M){return typeof HTMLImageElement<"u"&&M instanceof HTMLImageElement?(p.width=M.naturalWidth||M.width,p.height=M.naturalHeight||M.height):typeof VideoFrame<"u"&&M instanceof VideoFrame?(p.width=M.displayWidth,p.height=M.displayHeight):(p.width=M.width,p.height=M.height),p}this.allocateTextureUnit=V,this.resetTextureUnits=F,this.setTexture2D=q,this.setTexture2DArray=W,this.setTexture3D=ne,this.setTextureCube=H,this.rebindTextures=_t,this.setupRenderTarget=C,this.updateRenderTargetMipmap=et,this.updateMultisampleRenderTarget=_e,this.setupDepthRenderbuffer=He,this.setupFrameBufferTexture=pe,this.useMultisampledRTT=ge}function yf(t,e){function n(i,r=Zt){let o,a=$e.getTransfer(r);if(i===xt)return t.UNSIGNED_BYTE;if(i===Mn)return t.UNSIGNED_SHORT_4_4_4_4;if(i===Tn)return t.UNSIGNED_SHORT_5_5_5_1;if(i===tr)return t.UNSIGNED_INT_5_9_9_9_REV;if(i===nr)return t.UNSIGNED_INT_10F_11F_11F_REV;if(i===ji)return t.BYTE;if(i===er)return t.SHORT;if(i===Xt)return t.UNSIGNED_SHORT;if(i===En)return t.INT;if(i===Ut)return t.UNSIGNED_INT;if(i===Ct)return t.FLOAT;if(i===Gt)return t.HALF_FLOAT;if(i===ir)return t.ALPHA;if(i===rr)return t.RGB;if(i===ht)return t.RGBA;if(i===qt)return t.DEPTH_COMPONENT;if(i===Kt)return t.DEPTH_STENCIL;if(i===oi)return t.RED;if(i===An)return t.RED_INTEGER;if(i===ai)return t.RG;if(i===Rn)return t.RG_INTEGER;if(i===Cn)return t.RGBA_INTEGER;if(i===bn||i===yn||i===Pn||i===Ln)if(a===Xe)if(o=e.get("WEBGL_compressed_texture_s3tc_srgb"),o!==null){if(i===bn)return o.COMPRESSED_SRGB_S3TC_DXT1_EXT;if(i===yn)return o.COMPRESSED_SRGB_ALPHA_S3TC_DXT1_EXT;if(i===Pn)return o.COMPRESSED_SRGB_ALPHA_S3TC_DXT3_EXT;if(i===Ln)return o.COMPRESSED_SRGB_ALPHA_S3TC_DXT5_EXT}else return null;else if(o=e.get("WEBGL_compressed_texture_s3tc"),o!==null){if(i===bn)return o.COMPRESSED_RGB_S3TC_DXT1_EXT;if(i===yn)return o.COMPRESSED_RGBA_S3TC_DXT1_EXT;if(i===Pn)return o.COMPRESSED_RGBA_S3TC_DXT3_EXT;if(i===Ln)return o.COMPRESSED_RGBA_S3TC_DXT5_EXT}else return null;if(i===si||i===ci||i===li||i===fi)if(o=e.get("WEBGL_compressed_texture_pvrtc"),o!==null){if(i===si)return o.COMPRESSED_RGB_PVRTC_4BPPV1_IMG;if(i===ci)return o.COMPRESSED_RGB_PVRTC_2BPPV1_IMG;if(i===li)return o.COMPRESSED_RGBA_PVRTC_4BPPV1_IMG;if(i===fi)return o.COMPRESSED_RGBA_PVRTC_2BPPV1_IMG}else return null;if(i===ui||i===di||i===pi)if(o=e.get("WEBGL_compressed_texture_etc"),o!==null){if(i===ui||i===di)return a===Xe?o.COMPRESSED_SRGB8_ETC2:o.COMPRESSED_RGB8_ETC2;if(i===pi)return a===Xe?o.COMPRESSED_SRGB8_ALPHA8_ETC2_EAC:o.COMPRESSED_RGBA8_ETC2_EAC}else return null;if(i===hi||i===mi||i===_i||i===gi||i===vi||i===xi||i===Si||i===Ei||i===Mi||i===Ti||i===Ai||i===Ri||i===Ci||i===bi)if(o=e.get("WEBGL_compressed_texture_astc"),o!==null){if(i===hi)return a===Xe?o.COMPRESSED_SRGB8_ALPHA8_ASTC_4x4_KHR:o.COMPRESSED_RGBA_ASTC_4x4_KHR;if(i===mi)return a===Xe?o.COMPRESSED_SRGB8_ALPHA8_ASTC_5x4_KHR:o.COMPRESSED_RGBA_ASTC_5x4_KHR;if(i===_i)return a===Xe?o.COMPRESSED_SRGB8_ALPHA8_ASTC_5x5_KHR:o.COMPRESSED_RGBA_ASTC_5x5_KHR;if(i===gi)return a===Xe?o.COMPRESSED_SRGB8_ALPHA8_ASTC_6x5_KHR:o.COMPRESSED_RGBA_ASTC_6x5_KHR;if(i===vi)return a===Xe?o.COMPRESSED_SRGB8_ALPHA8_ASTC_6x6_KHR:o.COMPRESSED_RGBA_ASTC_6x6_KHR;if(i===xi)return a===Xe?o.COMPRESSED_SRGB8_ALPHA8_ASTC_8x5_KHR:o.COMPRESSED_RGBA_ASTC_8x5_KHR;if(i===Si)return a===Xe?o.COMPRESSED_SRGB8_ALPHA8_ASTC_8x6_KHR:o.COMPRESSED_RGBA_ASTC_8x6_KHR;if(i===Ei)return a===Xe?o.COMPRESSED_SRGB8_ALPHA8_ASTC_8x8_KHR:o.COMPRESSED_RGBA_ASTC_8x8_KHR;if(i===Mi)return a===Xe?o.COMPRESSED_SRGB8_ALPHA8_ASTC_10x5_KHR:o.COMPRESSED_RGBA_ASTC_10x5_KHR;if(i===Ti)return a===Xe?o.COMPRESSED_SRGB8_ALPHA8_ASTC_10x6_KHR:o.COMPRESSED_RGBA_ASTC_10x6_KHR;if(i===Ai)return a===Xe?o.COMPRESSED_SRGB8_ALPHA8_ASTC_10x8_KHR:o.COMPRESSED_RGBA_ASTC_10x8_KHR;if(i===Ri)return a===Xe?o.COMPRESSED_SRGB8_ALPHA8_ASTC_10x10_KHR:o.COMPRESSED_RGBA_ASTC_10x10_KHR;if(i===Ci)return a===Xe?o.COMPRESSED_SRGB8_ALPHA8_ASTC_12x10_KHR:o.COMPRESSED_RGBA_ASTC_12x10_KHR;if(i===bi)return a===Xe?o.COMPRESSED_SRGB8_ALPHA8_ASTC_12x12_KHR:o.COMPRESSED_RGBA_ASTC_12x12_KHR}else return null;if(i===yi||i===Pi||i===Li)if(o=e.get("EXT_texture_compression_bptc"),o!==null){if(i===yi)return a===Xe?o.COMPRESSED_SRGB_ALPHA_BPTC_UNORM_EXT:o.COMPRESSED_RGBA_BPTC_UNORM_EXT;if(i===Pi)return o.COMPRESSED_RGB_BPTC_SIGNED_FLOAT_EXT;if(i===Li)return o.COMPRESSED_RGB_BPTC_UNSIGNED_FLOAT_EXT}else return null;if(i===wi||i===Ui||i===Di||i===Ii)if(o=e.get("EXT_texture_compression_rgtc"),o!==null){if(i===wi)return o.COMPRESSED_RED_RGTC1_EXT;if(i===Ui)return o.COMPRESSED_SIGNED_RED_RGTC1_EXT;if(i===Di)return o.COMPRESSED_RED_GREEN_RGTC2_EXT;if(i===Ii)return o.COMPRESSED_SIGNED_RED_GREEN_RGTC2_EXT}else return null;return i===Yt?t.UNSIGNED_INT_24_8:t[i]!==void 0?t[i]:null}return{convert:n}}var Nr=class extends gt{constructor(e=[]){super(),this.isArrayCamera=!0,this.isMultiViewCamera=!1,this.cameras=e}};var op={type:"move"},Yn=class{constructor(){this._targetRay=null,this._grip=null,this._hand=null}getHandSpace(){return this._hand===null&&(this._hand=new wn,this._hand.matrixAutoUpdate=!1,this._hand.visible=!1,this._hand.joints={},this._hand.inputState={pinching:!1}),this._hand}getTargetRaySpace(){return this._targetRay===null&&(this._targetRay=new wn,this._targetRay.matrixAutoUpdate=!1,this._targetRay.visible=!1,this._targetRay.hasLinearVelocity=!1,this._targetRay.linearVelocity=new K,this._targetRay.hasAngularVelocity=!1,this._targetRay.angularVelocity=new K),this._targetRay}getGripSpace(){return this._grip===null&&(this._grip=new wn,this._grip.matrixAutoUpdate=!1,this._grip.visible=!1,this._grip.hasLinearVelocity=!1,this._grip.linearVelocity=new K,this._grip.hasAngularVelocity=!1,this._grip.angularVelocity=new K),this._grip}dispatchEvent(e){return this._targetRay!==null&&this._targetRay.dispatchEvent(e),this._grip!==null&&this._grip.dispatchEvent(e),this._hand!==null&&this._hand.dispatchEvent(e),this}connect(e){if(e&&e.hand){let n=this._hand;if(n)for(let i of e.hand.values())this._getHandJoint(n,i)}return this.dispatchEvent({type:"connected",data:e}),this}disconnect(e){return this.dispatchEvent({type:"disconnected",data:e}),this._targetRay!==null&&(this._targetRay.visible=!1),this._grip!==null&&(this._grip.visible=!1),this._hand!==null&&(this._hand.visible=!1),this}update(e,n,i){let r=null,o=null,a=null,s=this._targetRay,d=this._grip,p=this._hand;if(e&&n.session.visibilityState!=="visible-blurred"){if(p&&e.hand){a=!0;for(let b of e.hand.values()){let l=n.getJointPose(b,i),c=this._getHandJoint(p,b);l!==null&&(c.matrix.fromArray(l.transform.matrix),c.matrix.decompose(c.position,c.rotation,c.scale),c.matrixWorldNeedsUpdate=!0,c.jointRadius=l.radius),c.visible=l!==null}let T=p.joints["index-finger-tip"],v=p.joints["thumb-tip"],E=T.position.distanceTo(v.position),g=.02,A=.005;p.inputState.pinching&&E>g+A?(p.inputState.pinching=!1,this.dispatchEvent({type:"pinchend",handedness:e.handedness,target:this})):!p.inputState.pinching&&E<=g-A&&(p.inputState.pinching=!0,this.dispatchEvent({type:"pinchstart",handedness:e.handedness,target:this}))}else d!==null&&e.gripSpace&&(o=n.getPose(e.gripSpace,i),o!==null&&(d.matrix.fromArray(o.transform.matrix),d.matrix.decompose(d.position,d.rotation,d.scale),d.matrixWorldNeedsUpdate=!0,o.linearVelocity?(d.hasLinearVelocity=!0,d.linearVelocity.copy(o.linearVelocity)):d.hasLinearVelocity=!1,o.angularVelocity?(d.hasAngularVelocity=!0,d.angularVelocity.copy(o.angularVelocity)):d.hasAngularVelocity=!1));s!==null&&(r=n.getPose(e.targetRaySpace,i),r===null&&o!==null&&(r=o),r!==null&&(s.matrix.fromArray(r.transform.matrix),s.matrix.decompose(s.position,s.rotation,s.scale),s.matrixWorldNeedsUpdate=!0,r.linearVelocity?(s.hasLinearVelocity=!0,s.linearVelocity.copy(r.linearVelocity)):s.hasLinearVelocity=!1,r.angularVelocity?(s.hasAngularVelocity=!0,s.angularVelocity.copy(r.angularVelocity)):s.hasAngularVelocity=!1,this.dispatchEvent(op)))}return s!==null&&(s.visible=r!==null),d!==null&&(d.visible=o!==null),p!==null&&(p.visible=a!==null),this}_getHandJoint(e,n){if(e.joints[n.jointName]===void 0){let i=new wn;i.matrixAutoUpdate=!1,i.visible=!1,e.joints[n.jointName]=i,e.add(i)}return e.joints[n.jointName]}};var qn=class extends mt{constructor(e=null){super(),this.sourceTexture=e,this.isExternalTexture=!0}copy(e){return super.copy(e),this.sourceTexture=e.sourceTexture,this}};var ap=`
void main() {

	gl_Position = vec4( position, 1.0 );

}`,sp=`
uniform sampler2DArray depthColor;
uniform float depthWidth;
uniform float depthHeight;

void main() {

	vec2 coord = vec2( gl_FragCoord.x / depthWidth, gl_FragCoord.y / depthHeight );

	if ( coord.x >= 1.0 ) {

		gl_FragDepth = texture( depthColor, vec3( coord.x - 1.0, coord.y, 1 ) ).r;

	} else {

		gl_FragDepth = texture( depthColor, vec3( coord.x, coord.y, 0 ) ).r;

	}

}`,Fr=class{constructor(){this.texture=null,this.mesh=null,this.depthNear=0,this.depthFar=0}init(e,n){if(this.texture===null){let i=new qn(e.texture);(e.depthNear!==n.depthNear||e.depthFar!==n.depthFar)&&(this.depthNear=e.depthNear,this.depthFar=e.depthFar),this.texture=i}}getMesh(e){if(this.texture!==null&&this.mesh===null){let n=e.cameras[0].viewport,i=new bt({vertexShader:ap,fragmentShader:sp,uniforms:{depthColor:{value:this.texture},depthWidth:{value:n.z},depthHeight:{value:n.w}}});this.mesh=new St(new pn(20,20),i)}return this.mesh}reset(){this.texture=null,this.mesh=null}getDepthTexture(){return this.texture}};var Or=class extends sr{constructor(e,n){super();let i=this,r=null,o=1,a=null,s="local-floor",d=1,p=null,T=null,v=null,E=null,g=null,A=null,b=typeof XRWebGLBinding<"u",l=new Fr,c={},x=n.getContextAttributes(),S=null,_=null,L=[],R=[],D=new se,I=null,m=new gt;m.viewport=new rt;let h=new gt;h.viewport=new rt;let P=[m,h],F=new Nr,V=null,k=null;this.cameraAutoUpdate=!0,this.enabled=!1,this.isPresenting=!1,this.getController=function(X){let J=L[X];return J===void 0&&(J=new Yn,L[X]=J),J.getTargetRaySpace()},this.getControllerGrip=function(X){let J=L[X];return J===void 0&&(J=new Yn,L[X]=J),J.getGripSpace()},this.getHand=function(X){let J=L[X];return J===void 0&&(J=new Yn,L[X]=J),J.getHandSpace()};function q(X){let J=R.indexOf(X.inputSource);if(J===-1)return;let pe=L[J];pe!==void 0&&(pe.update(X.inputSource,X.frame,p||a),pe.dispatchEvent({type:X.type,data:X.inputSource}))}function W(){r.removeEventListener("select",q),r.removeEventListener("selectstart",q),r.removeEventListener("selectend",q),r.removeEventListener("squeeze",q),r.removeEventListener("squeezestart",q),r.removeEventListener("squeezeend",q),r.removeEventListener("end",W),r.removeEventListener("inputsourceschange",ne);for(let X=0;X<L.length;X++){let J=R[X];J!==null&&(R[X]=null,L[X].disconnect(J))}V=null,k=null,l.reset();for(let X in c)delete c[X];e.setRenderTarget(S),g=null,E=null,v=null,r=null,_=null,ke.stop(),i.isPresenting=!1,e.setPixelRatio(I),e.setSize(D.width,D.height,!1),i.dispatchEvent({type:"sessionend"})}this.setFramebufferScaleFactor=function(X){o=X,i.isPresenting===!0&&console.warn("THREE.WebXRManager: Cannot change framebuffer scale while presenting.")},this.setReferenceSpaceType=function(X){s=X,i.isPresenting===!0&&console.warn("THREE.WebXRManager: Cannot change reference space type while presenting.")},this.getReferenceSpace=function(){return p||a},this.setReferenceSpace=function(X){p=X},this.getBaseLayer=function(){return E!==null?E:g},this.getBinding=function(){return v===null&&b&&(v=new XRWebGLBinding(r,n)),v},this.getFrame=function(){return A},this.getSession=function(){return r},this.setSession=async function(X){if(r=X,r!==null){if(S=e.getRenderTarget(),r.addEventListener("select",q),r.addEventListener("selectstart",q),r.addEventListener("selectend",q),r.addEventListener("squeeze",q),r.addEventListener("squeezestart",q),r.addEventListener("squeezeend",q),r.addEventListener("end",W),r.addEventListener("inputsourceschange",ne),x.xrCompatible!==!0&&await n.makeXRCompatible(),I=e.getPixelRatio(),e.getSize(D),b&&"createProjectionLayer"in XRWebGLBinding.prototype){let pe=null,Le=null,Me=null;x.depth&&(Me=x.stencil?n.DEPTH24_STENCIL8:n.DEPTH_COMPONENT24,pe=x.stencil?Kt:qt,Le=x.stencil?Yt:Ut);let He={colorFormat:n.RGBA8,depthFormat:Me,scaleFactor:o};v=this.getBinding(),E=v.createProjectionLayer(He),r.updateRenderState({layers:[E]}),e.setPixelRatio(1),e.setSize(E.textureWidth,E.textureHeight,!1),_=new Mt(E.textureWidth,E.textureHeight,{format:ht,type:xt,depthTexture:new fn(E.textureWidth,E.textureHeight,Le,void 0,void 0,void 0,void 0,void 0,void 0,pe),stencilBuffer:x.stencil,colorSpace:e.outputColorSpace,samples:x.antialias?4:0,resolveDepthBuffer:E.ignoreDepthValues===!1,resolveStencilBuffer:E.ignoreDepthValues===!1})}else{let pe={antialias:x.antialias,alpha:!0,depth:x.depth,stencil:x.stencil,framebufferScaleFactor:o};g=new XRWebGLLayer(r,n,pe),r.updateRenderState({baseLayer:g}),e.setPixelRatio(1),e.setSize(g.framebufferWidth,g.framebufferHeight,!1),_=new Mt(g.framebufferWidth,g.framebufferHeight,{format:ht,type:xt,colorSpace:e.outputColorSpace,stencilBuffer:x.stencil,resolveDepthBuffer:g.ignoreDepthValues===!1,resolveStencilBuffer:g.ignoreDepthValues===!1})}_.isXRRenderTarget=!0,this.setFoveation(d),p=null,a=await r.requestReferenceSpace(s),ke.setContext(r),ke.start(),i.isPresenting=!0,i.dispatchEvent({type:"sessionstart"})}},this.getEnvironmentBlendMode=function(){if(r!==null)return r.environmentBlendMode},this.getDepthTexture=function(){return l.getDepthTexture()};function ne(X){for(let J=0;J<X.removed.length;J++){let pe=X.removed[J],Le=R.indexOf(pe);Le>=0&&(R[Le]=null,L[Le].disconnect(pe))}for(let J=0;J<X.added.length;J++){let pe=X.added[J],Le=R.indexOf(pe);if(Le===-1){for(let He=0;He<L.length;He++)if(He>=R.length){R.push(pe),Le=He;break}else if(R[He]===null){R[He]=pe,Le=He;break}if(Le===-1)break}let Me=L[Le];Me&&Me.connect(pe)}}let H=new K,le=new K;function de(X,J,pe){H.setFromMatrixPosition(J.matrixWorld),le.setFromMatrixPosition(pe.matrixWorld);let Le=H.distanceTo(le),Me=J.projectionMatrix.elements,He=pe.projectionMatrix.elements,_t=Me[14]/(Me[10]-1),C=Me[14]/(Me[10]+1),et=(Me[9]+1)/Me[5],De=(Me[9]-1)/Me[5],ye=(Me[8]-1)/Me[0],_e=(He[8]+1)/He[0],tt=_t*ye,ge=_t*_e,Fe=Le/(-ye+_e),dt=Fe*-ye;if(J.matrixWorld.decompose(X.position,X.quaternion,X.scale),X.translateX(dt),X.translateZ(Fe),X.matrixWorld.compose(X.position,X.quaternion,X.scale),X.matrixWorldInverse.copy(X.matrixWorld).invert(),Me[10]===-1)X.projectionMatrix.copy(J.projectionMatrix),X.projectionMatrixInverse.copy(J.projectionMatrixInverse);else{let lt=_t+Fe,M=C+Fe,f=tt-dt,N=ge+(Le-dt),z=et*C/M*lt,Z=De*C/M*lt;X.projectionMatrix.makePerspective(f,N,z,Z,lt,M),X.projectionMatrixInverse.copy(X.projectionMatrix).invert()}}function Re(X,J){J===null?X.matrixWorld.copy(X.matrix):X.matrixWorld.multiplyMatrices(J.matrixWorld,X.matrix),X.matrixWorldInverse.copy(X.matrixWorld).invert()}this.updateCamera=function(X){if(r===null)return;let J=X.near,pe=X.far;l.texture!==null&&(l.depthNear>0&&(J=l.depthNear),l.depthFar>0&&(pe=l.depthFar)),F.near=h.near=m.near=J,F.far=h.far=m.far=pe,(V!==F.near||k!==F.far)&&(r.updateRenderState({depthNear:F.near,depthFar:F.far}),V=F.near,k=F.far),F.layers.mask=X.layers.mask|6,m.layers.mask=F.layers.mask&3,h.layers.mask=F.layers.mask&5;let Le=X.parent,Me=F.cameras;Re(F,Le);for(let He=0;He<Me.length;He++)Re(Me[He],Le);Me.length===2?de(F,m,h):F.projectionMatrix.copy(m.projectionMatrix),Oe(X,F,Le)};function Oe(X,J,pe){pe===null?X.matrix.copy(J.matrixWorld):(X.matrix.copy(pe.matrixWorld),X.matrix.invert(),X.matrix.multiply(J.matrixWorld)),X.matrix.decompose(X.position,X.quaternion,X.scale),X.updateMatrixWorld(!0),X.projectionMatrix.copy(J.projectionMatrix),X.projectionMatrixInverse.copy(J.projectionMatrixInverse),X.isPerspectiveCamera&&(X.fov=wa*2*Math.atan(1/X.projectionMatrix.elements[5]),X.zoom=1)}this.getCamera=function(){return F},this.getFoveation=function(){if(!(E===null&&g===null))return d},this.setFoveation=function(X){d=X,E!==null&&(E.fixedFoveation=X),g!==null&&g.fixedFoveation!==void 0&&(g.fixedFoveation=X)},this.hasDepthSensing=function(){return l.texture!==null},this.getDepthSensingMesh=function(){return l.getMesh(F)},this.getCameraTexture=function(X){return c[X]};let Ze=null;function je(X,J){if(T=J.getViewerPose(p||a),A=J,T!==null){let pe=T.views;g!==null&&(e.setRenderTargetFramebuffer(_,g.framebuffer),e.setRenderTarget(_));let Le=!1;pe.length!==F.cameras.length&&(F.cameras.length=0,Le=!0);for(let C=0;C<pe.length;C++){let et=pe[C],De=null;if(g!==null)De=g.getViewport(et);else{let _e=v.getViewSubImage(E,et);De=_e.viewport,C===0&&(e.setRenderTargetTextures(_,_e.colorTexture,_e.depthStencilTexture),e.setRenderTarget(_))}let ye=P[C];ye===void 0&&(ye=new gt,ye.layers.enable(C),ye.viewport=new rt,P[C]=ye),ye.matrix.fromArray(et.transform.matrix),ye.matrix.decompose(ye.position,ye.quaternion,ye.scale),ye.projectionMatrix.fromArray(et.projectionMatrix),ye.projectionMatrixInverse.copy(ye.projectionMatrix).invert(),ye.viewport.set(De.x,De.y,De.width,De.height),C===0&&(F.matrix.copy(ye.matrix),F.matrix.decompose(F.position,F.quaternion,F.scale)),Le===!0&&F.cameras.push(ye)}let Me=r.enabledFeatures;if(Me&&Me.includes("depth-sensing")&&r.depthUsage=="gpu-optimized"&&b){v=i.getBinding();let C=v.getDepthInformation(pe[0]);C&&C.isValid&&C.texture&&l.init(C,r.renderState)}if(Me&&Me.includes("camera-access")&&b){e.state.unbindTexture(),v=i.getBinding();for(let C=0;C<pe.length;C++){let et=pe[C].camera;if(et){let De=c[et];De||(De=new qn,c[et]=De);let ye=v.getCameraImage(et);De.sourceTexture=ye}}}}for(let pe=0;pe<L.length;pe++){let Le=R[pe],Me=L[pe];Le!==null&&Me!==void 0&&Me.update(Le,J,p||a)}Ze&&Ze(X,J),J.detectedPlanes&&i.dispatchEvent({type:"planesdetected",data:J}),A=null}let ke=new Cr;ke.setAnimationLoop(je),this.setAnimationLoop=function(X){Ze=X},this.dispose=function(){}}};var vn=new en,cp=new Nt;function Pf(t,e){function n(l,c){l.matrixAutoUpdate===!0&&l.updateMatrix(),c.value.copy(l.matrix)}function i(l,c){c.color.getRGB(l.fogColor.value,ur(t)),c.isFog?(l.fogNear.value=c.near,l.fogFar.value=c.far):c.isFogExp2&&(l.fogDensity.value=c.density)}function r(l,c,x,S,_){c.isMeshBasicMaterial||c.isMeshLambertMaterial?o(l,c):c.isMeshToonMaterial?(o(l,c),v(l,c)):c.isMeshPhongMaterial?(o(l,c),T(l,c)):c.isMeshStandardMaterial?(o(l,c),E(l,c),c.isMeshPhysicalMaterial&&g(l,c,_)):c.isMeshMatcapMaterial?(o(l,c),A(l,c)):c.isMeshDepthMaterial?o(l,c):c.isMeshDistanceMaterial?(o(l,c),b(l,c)):c.isMeshNormalMaterial?o(l,c):c.isLineBasicMaterial?(a(l,c),c.isLineDashedMaterial&&s(l,c)):c.isPointsMaterial?d(l,c,x,S):c.isSpriteMaterial?p(l,c):c.isShadowMaterial?(l.color.value.copy(c.color),l.opacity.value=c.opacity):c.isShaderMaterial&&(c.uniformsNeedUpdate=!1)}function o(l,c){l.opacity.value=c.opacity,c.color&&l.diffuse.value.copy(c.color),c.emissive&&l.emissive.value.copy(c.emissive).multiplyScalar(c.emissiveIntensity),c.map&&(l.map.value=c.map,n(c.map,l.mapTransform)),c.alphaMap&&(l.alphaMap.value=c.alphaMap,n(c.alphaMap,l.alphaMapTransform)),c.bumpMap&&(l.bumpMap.value=c.bumpMap,n(c.bumpMap,l.bumpMapTransform),l.bumpScale.value=c.bumpScale,c.side===st&&(l.bumpScale.value*=-1)),c.normalMap&&(l.normalMap.value=c.normalMap,n(c.normalMap,l.normalMapTransform),l.normalScale.value.copy(c.normalScale),c.side===st&&l.normalScale.value.negate()),c.displacementMap&&(l.displacementMap.value=c.displacementMap,n(c.displacementMap,l.displacementMapTransform),l.displacementScale.value=c.displacementScale,l.displacementBias.value=c.displacementBias),c.emissiveMap&&(l.emissiveMap.value=c.emissiveMap,n(c.emissiveMap,l.emissiveMapTransform)),c.specularMap&&(l.specularMap.value=c.specularMap,n(c.specularMap,l.specularMapTransform)),c.alphaTest>0&&(l.alphaTest.value=c.alphaTest);let x=e.get(c),S=x.envMap,_=x.envMapRotation;S&&(l.envMap.value=S,vn.copy(_),vn.x*=-1,vn.y*=-1,vn.z*=-1,S.isCubeTexture&&S.isRenderTargetTexture===!1&&(vn.y*=-1,vn.z*=-1),l.envMapRotation.value.setFromMatrix4(cp.makeRotationFromEuler(vn)),l.flipEnvMap.value=S.isCubeTexture&&S.isRenderTargetTexture===!1?-1:1,l.reflectivity.value=c.reflectivity,l.ior.value=c.ior,l.refractionRatio.value=c.refractionRatio),c.lightMap&&(l.lightMap.value=c.lightMap,l.lightMapIntensity.value=c.lightMapIntensity,n(c.lightMap,l.lightMapTransform)),c.aoMap&&(l.aoMap.value=c.aoMap,l.aoMapIntensity.value=c.aoMapIntensity,n(c.aoMap,l.aoMapTransform))}function a(l,c){l.diffuse.value.copy(c.color),l.opacity.value=c.opacity,c.map&&(l.map.value=c.map,n(c.map,l.mapTransform))}function s(l,c){l.dashSize.value=c.dashSize,l.totalSize.value=c.dashSize+c.gapSize,l.scale.value=c.scale}function d(l,c,x,S){l.diffuse.value.copy(c.color),l.opacity.value=c.opacity,l.size.value=c.size*x,l.scale.value=S*.5,c.map&&(l.map.value=c.map,n(c.map,l.uvTransform)),c.alphaMap&&(l.alphaMap.value=c.alphaMap,n(c.alphaMap,l.alphaMapTransform)),c.alphaTest>0&&(l.alphaTest.value=c.alphaTest)}function p(l,c){l.diffuse.value.copy(c.color),l.opacity.value=c.opacity,l.rotation.value=c.rotation,c.map&&(l.map.value=c.map,n(c.map,l.mapTransform)),c.alphaMap&&(l.alphaMap.value=c.alphaMap,n(c.alphaMap,l.alphaMapTransform)),c.alphaTest>0&&(l.alphaTest.value=c.alphaTest)}function T(l,c){l.specular.value.copy(c.specular),l.shininess.value=Math.max(c.shininess,1e-4)}function v(l,c){c.gradientMap&&(l.gradientMap.value=c.gradientMap)}function E(l,c){l.metalness.value=c.metalness,c.metalnessMap&&(l.metalnessMap.value=c.metalnessMap,n(c.metalnessMap,l.metalnessMapTransform)),l.roughness.value=c.roughness,c.roughnessMap&&(l.roughnessMap.value=c.roughnessMap,n(c.roughnessMap,l.roughnessMapTransform)),c.envMap&&(l.envMapIntensity.value=c.envMapIntensity)}function g(l,c,x){l.ior.value=c.ior,c.sheen>0&&(l.sheenColor.value.copy(c.sheenColor).multiplyScalar(c.sheen),l.sheenRoughness.value=c.sheenRoughness,c.sheenColorMap&&(l.sheenColorMap.value=c.sheenColorMap,n(c.sheenColorMap,l.sheenColorMapTransform)),c.sheenRoughnessMap&&(l.sheenRoughnessMap.value=c.sheenRoughnessMap,n(c.sheenRoughnessMap,l.sheenRoughnessMapTransform))),c.clearcoat>0&&(l.clearcoat.value=c.clearcoat,l.clearcoatRoughness.value=c.clearcoatRoughness,c.clearcoatMap&&(l.clearcoatMap.value=c.clearcoatMap,n(c.clearcoatMap,l.clearcoatMapTransform)),c.clearcoatRoughnessMap&&(l.clearcoatRoughnessMap.value=c.clearcoatRoughnessMap,n(c.clearcoatRoughnessMap,l.clearcoatRoughnessMapTransform)),c.clearcoatNormalMap&&(l.clearcoatNormalMap.value=c.clearcoatNormalMap,n(c.clearcoatNormalMap,l.clearcoatNormalMapTransform),l.clearcoatNormalScale.value.copy(c.clearcoatNormalScale),c.side===st&&l.clearcoatNormalScale.value.negate())),c.dispersion>0&&(l.dispersion.value=c.dispersion),c.iridescence>0&&(l.iridescence.value=c.iridescence,l.iridescenceIOR.value=c.iridescenceIOR,l.iridescenceThicknessMinimum.value=c.iridescenceThicknessRange[0],l.iridescenceThicknessMaximum.value=c.iridescenceThicknessRange[1],c.iridescenceMap&&(l.iridescenceMap.value=c.iridescenceMap,n(c.iridescenceMap,l.iridescenceMapTransform)),c.iridescenceThicknessMap&&(l.iridescenceThicknessMap.value=c.iridescenceThicknessMap,n(c.iridescenceThicknessMap,l.iridescenceThicknessMapTransform))),c.transmission>0&&(l.transmission.value=c.transmission,l.transmissionSamplerMap.value=x.texture,l.transmissionSamplerSize.value.set(x.width,x.height),c.transmissionMap&&(l.transmissionMap.value=c.transmissionMap,n(c.transmissionMap,l.transmissionMapTransform)),l.thickness.value=c.thickness,c.thicknessMap&&(l.thicknessMap.value=c.thicknessMap,n(c.thicknessMap,l.thicknessMapTransform)),l.attenuationDistance.value=c.attenuationDistance,l.attenuationColor.value.copy(c.attenuationColor)),c.anisotropy>0&&(l.anisotropyVector.value.set(c.anisotropy*Math.cos(c.anisotropyRotation),c.anisotropy*Math.sin(c.anisotropyRotation)),c.anisotropyMap&&(l.anisotropyMap.value=c.anisotropyMap,n(c.anisotropyMap,l.anisotropyMapTransform))),l.specularIntensity.value=c.specularIntensity,l.specularColor.value.copy(c.specularColor),c.specularColorMap&&(l.specularColorMap.value=c.specularColorMap,n(c.specularColorMap,l.specularColorMapTransform)),c.specularIntensityMap&&(l.specularIntensityMap.value=c.specularIntensityMap,n(c.specularIntensityMap,l.specularIntensityMapTransform))}function A(l,c){c.matcap&&(l.matcap.value=c.matcap)}function b(l,c){let x=e.get(c).light;l.referencePosition.value.setFromMatrixPosition(x.matrixWorld),l.nearDistance.value=x.shadow.camera.near,l.farDistance.value=x.shadow.camera.far}return{refreshFogUniforms:i,refreshMaterialUniforms:r}}function Lf(t,e,n,i){let r={},o={},a=[],s=t.getParameter(t.MAX_UNIFORM_BUFFER_BINDINGS);function d(x,S){let _=S.program;i.uniformBlockBinding(x,_)}function p(x,S){let _=r[x.id];_===void 0&&(A(x),_=T(x),r[x.id]=_,x.addEventListener("dispose",l));let L=S.program;i.updateUBOMapping(x,L);let R=e.render.frame;o[x.id]!==R&&(E(x),o[x.id]=R)}function T(x){let S=v();x.__bindingPointIndex=S;let _=t.createBuffer(),L=x.__size,R=x.usage;return t.bindBuffer(t.UNIFORM_BUFFER,_),t.bufferData(t.UNIFORM_BUFFER,L,R),t.bindBuffer(t.UNIFORM_BUFFER,null),t.bindBufferBase(t.UNIFORM_BUFFER,S,_),_}function v(){for(let x=0;x<s;x++)if(a.indexOf(x)===-1)return a.push(x),x;return console.error("THREE.WebGLRenderer: Maximum number of simultaneously usable uniforms groups reached."),0}function E(x){let S=r[x.id],_=x.uniforms,L=x.__cache;t.bindBuffer(t.UNIFORM_BUFFER,S);for(let R=0,D=_.length;R<D;R++){let I=Array.isArray(_[R])?_[R]:[_[R]];for(let m=0,h=I.length;m<h;m++){let P=I[m];if(g(P,R,m,L)===!0){let F=P.__offset,V=Array.isArray(P.value)?P.value:[P.value],k=0;for(let q=0;q<V.length;q++){let W=V[q],ne=b(W);typeof W=="number"||typeof W=="boolean"?(P.__data[0]=W,t.bufferSubData(t.UNIFORM_BUFFER,F+k,P.__data)):W.isMatrix3?(P.__data[0]=W.elements[0],P.__data[1]=W.elements[1],P.__data[2]=W.elements[2],P.__data[3]=0,P.__data[4]=W.elements[3],P.__data[5]=W.elements[4],P.__data[6]=W.elements[5],P.__data[7]=0,P.__data[8]=W.elements[6],P.__data[9]=W.elements[7],P.__data[10]=W.elements[8],P.__data[11]=0):(W.toArray(P.__data,k),k+=ne.storage/Float32Array.BYTES_PER_ELEMENT)}t.bufferSubData(t.UNIFORM_BUFFER,F,P.__data)}}}t.bindBuffer(t.UNIFORM_BUFFER,null)}function g(x,S,_,L){let R=x.value,D=S+"_"+_;if(L[D]===void 0)return typeof R=="number"||typeof R=="boolean"?L[D]=R:L[D]=R.clone(),!0;{let I=L[D];if(typeof R=="number"||typeof R=="boolean"){if(I!==R)return L[D]=R,!0}else if(I.equals(R)===!1)return I.copy(R),!0}return!1}function A(x){let S=x.uniforms,_=0,L=16;for(let D=0,I=S.length;D<I;D++){let m=Array.isArray(S[D])?S[D]:[S[D]];for(let h=0,P=m.length;h<P;h++){let F=m[h],V=Array.isArray(F.value)?F.value:[F.value];for(let k=0,q=V.length;k<q;k++){let W=V[k],ne=b(W),H=_%L,le=H%ne.boundary,de=H+le;_+=le,de!==0&&L-de<ne.storage&&(_+=L-de),F.__data=new Float32Array(ne.storage/Float32Array.BYTES_PER_ELEMENT),F.__offset=_,_+=ne.storage}}}let R=_%L;return R>0&&(_+=L-R),x.__size=_,x.__cache={},this}function b(x){let S={boundary:0,storage:0};return typeof x=="number"||typeof x=="boolean"?(S.boundary=4,S.storage=4):x.isVector2?(S.boundary=8,S.storage=8):x.isVector3||x.isColor?(S.boundary=16,S.storage=12):x.isVector4?(S.boundary=16,S.storage=16):x.isMatrix3?(S.boundary=48,S.storage=48):x.isMatrix4?(S.boundary=64,S.storage=64):x.isTexture?console.warn("THREE.WebGLRenderer: Texture samplers can not be part of an uniforms group."):console.warn("THREE.WebGLRenderer: Unsupported uniform value type.",x),S}function l(x){let S=x.target;S.removeEventListener("dispose",l);let _=a.indexOf(S.__bindingPointIndex);a.splice(_,1),t.deleteBuffer(r[S.id]),delete r[S.id],delete o[S.id]}function c(){for(let x in r)t.deleteBuffer(r[x]);a=[],r={},o={}}return{bind:d,update:p,dispose:c}}var Yo=class{constructor(e={}){let{canvas:n=Fa(),context:i=null,depth:r=!0,stencil:o=!1,alpha:a=!1,antialias:s=!1,premultipliedAlpha:d=!0,preserveDrawingBuffer:p=!1,powerPreference:T="default",failIfMajorPerformanceCaveat:v=!1,reversedDepthBuffer:E=!1}=e;this.isWebGLRenderer=!0;let g;if(i!==null){if(typeof WebGLRenderingContext<"u"&&i instanceof WebGLRenderingContext)throw new Error("THREE.WebGLRenderer: WebGL 1 is not supported since r163.");g=i.getContextAttributes().alpha}else g=a;let A=new Uint32Array(4),b=new Int32Array(4),l=null,c=null,x=[],S=[];this.domElement=n,this.debug={checkShaderErrors:!0,onShaderError:null},this.autoClear=!0,this.autoClearColor=!0,this.autoClearDepth=!0,this.autoClearStencil=!0,this.sortObjects=!0,this.clippingPlanes=[],this.localClippingEnabled=!1,this.toneMapping=wt,this.toneMappingExposure=1,this.transmissionResolutionScale=1;let _=this,L=!1;this._outputColorSpace=io;let R=0,D=0,I=null,m=-1,h=null,P=new rt,F=new rt,V=null,k=new Ve(0),q=0,W=n.width,ne=n.height,H=1,le=null,de=null,Re=new rt(0,0,W,ne),Oe=new rt(0,0,W,ne),Ze=!1,je=new fr,ke=!1,X=!1,J=new Nt,pe=new K,Le=new rt,Me={background:null,fog:null,environment:null,overrideMaterial:null,isScene:!0},He=!1;function _t(){return I===null?H:1}let C=i;function et(u,w){return n.getContext(u,w)}try{let u={alpha:!0,depth:r,stencil:o,antialias:s,premultipliedAlpha:d,preserveDrawingBuffer:p,powerPreference:T,failIfMajorPerformanceCaveat:v};if("setAttribute"in n&&n.setAttribute("data-engine",`three.js r${"180"}`),n.addEventListener("webglcontextlost",ie,!1),n.addEventListener("webglcontextrestored",ue,!1),n.addEventListener("webglcontextcreationerror",$,!1),C===null){let w="webgl2";if(C=et(w,u),C===null)throw et(w)?new Error("Error creating WebGL context with your selected attributes."):new Error("Error creating WebGL context.")}}catch(u){throw console.error("THREE.WebGLRenderer: "+u.message),u}let De,ye,_e,tt,ge,Fe,dt,lt,M,f,N,z,Z,G,Ee,te,ve,xe,j,ce,be,Se,oe,Ne;function y(){De=new Wl(C),De.init(),Se=new yf(C,De),ye=new Il(C,De,e,Se),_e=new Cf(C,De),ye.reversedDepthBuffer&&E&&_e.buffers.depth.setReversed(!0),tt=new ql(C),ge=new _f,Fe=new bf(C,De,_e,ge,ye,Se,tt),dt=new Fl(_),lt=new kl(_),M=new $a(C),oe=new Ul(C,M),f=new Xl(C,M,tt,oe),N=new Zl(C,f,M,tt),j=new Kl(C,ye,Fe),te=new Nl(ge),z=new mf(_,dt,lt,De,ye,oe,te),Z=new Pf(_,ge),G=new xf,Ee=new Mf(De),xe=new wl(_,dt,lt,_e,N,g,d),ve=new Rf(_,N,ye),Ne=new Lf(C,tt,ye,_e),ce=new Dl(C,De,tt),be=new Yl(C,De,tt),tt.programs=z.programs,_.capabilities=ye,_.extensions=De,_.properties=ge,_.renderLists=G,_.shadowMap=ve,_.state=_e,_.info=tt}y();let ee=new Or(_,C);this.xr=ee,this.getContext=function(){return C},this.getContextAttributes=function(){return C.getContextAttributes()},this.forceContextLoss=function(){let u=De.get("WEBGL_lose_context");u&&u.loseContext()},this.forceContextRestore=function(){let u=De.get("WEBGL_lose_context");u&&u.restoreContext()},this.getPixelRatio=function(){return H},this.setPixelRatio=function(u){u!==void 0&&(H=u,this.setSize(W,ne,!1))},this.getSize=function(u){return u.set(W,ne)},this.setSize=function(u,w,O=!0){if(ee.isPresenting){console.warn("THREE.WebGLRenderer: Can't change size while VR device is presenting.");return}W=u,ne=w,n.width=Math.floor(u*H),n.height=Math.floor(w*H),O===!0&&(n.style.width=u+"px",n.style.height=w+"px"),this.setViewport(0,0,u,w)},this.getDrawingBufferSize=function(u){return u.set(W*H,ne*H).floor()},this.setDrawingBufferSize=function(u,w,O){W=u,ne=w,H=O,n.width=Math.floor(u*O),n.height=Math.floor(w*O),this.setViewport(0,0,u,w)},this.getCurrentViewport=function(u){return u.copy(P)},this.getViewport=function(u){return u.copy(Re)},this.setViewport=function(u,w,O,B){u.isVector4?Re.set(u.x,u.y,u.z,u.w):Re.set(u,w,O,B),_e.viewport(P.copy(Re).multiplyScalar(H).round())},this.getScissor=function(u){return u.copy(Oe)},this.setScissor=function(u,w,O,B){u.isVector4?Oe.set(u.x,u.y,u.z,u.w):Oe.set(u,w,O,B),_e.scissor(F.copy(Oe).multiplyScalar(H).round())},this.getScissorTest=function(){return Ze},this.setScissorTest=function(u){_e.setScissorTest(Ze=u)},this.setOpaqueSort=function(u){le=u},this.setTransparentSort=function(u){de=u},this.getClearColor=function(u){return u.copy(xe.getClearColor())},this.setClearColor=function(){xe.setClearColor(...arguments)},this.getClearAlpha=function(){return xe.getClearAlpha()},this.setClearAlpha=function(){xe.setClearAlpha(...arguments)},this.clear=function(u=!0,w=!0,O=!0){let B=0;if(u){let U=!1;if(I!==null){let Q=I.texture.format;U=Q===Cn||Q===Rn||Q===An}if(U){let Q=I.texture.type,ae=Q===xt||Q===Ut||Q===Xt||Q===Yt||Q===Mn||Q===Tn,he=xe.getClearColor(),fe=xe.getClearAlpha(),Ce=he.r,Pe=he.g,Te=he.b;ae?(A[0]=Ce,A[1]=Pe,A[2]=Te,A[3]=fe,C.clearBufferuiv(C.COLOR,0,A)):(b[0]=Ce,b[1]=Pe,b[2]=Te,b[3]=fe,C.clearBufferiv(C.COLOR,0,b))}else B|=C.COLOR_BUFFER_BIT}w&&(B|=C.DEPTH_BUFFER_BIT),O&&(B|=C.STENCIL_BUFFER_BIT,this.state.buffers.stencil.setMask(4294967295)),C.clear(B)},this.clearColor=function(){this.clear(!0,!1,!1)},this.clearDepth=function(){this.clear(!1,!0,!1)},this.clearStencil=function(){this.clear(!1,!1,!0)},this.dispose=function(){n.removeEventListener("webglcontextlost",ie,!1),n.removeEventListener("webglcontextrestored",ue,!1),n.removeEventListener("webglcontextcreationerror",$,!1),xe.dispose(),G.dispose(),Ee.dispose(),ge.dispose(),dt.dispose(),lt.dispose(),N.dispose(),oe.dispose(),Ne.dispose(),z.dispose(),ee.dispose(),ee.removeEventListener("sessionstart",Ht),ee.removeEventListener("sessionend",qo),rn.stop()};function ie(u){u.preventDefault(),console.log("THREE.WebGLRenderer: Context Lost."),L=!0}function ue(){console.log("THREE.WebGLRenderer: Context Restored."),L=!1;let u=tt.autoReset,w=ve.enabled,O=ve.autoUpdate,B=ve.needsUpdate,U=ve.type;y(),tt.autoReset=u,ve.enabled=w,ve.autoUpdate=O,ve.needsUpdate=B,ve.type=U}function $(u){console.error("THREE.WebGLRenderer: A WebGL context could not be created. Reason: ",u.statusMessage)}function Y(u){let w=u.target;w.removeEventListener("dispose",Y),me(w)}function me(u){Ue(u),ge.remove(u)}function Ue(u){let w=ge.get(u).programs;w!==void 0&&(w.forEach(function(O){z.releaseProgram(O)}),u.isShaderMaterial&&z.releaseShaderCache(u))}this.renderBufferDirect=function(u,w,O,B,U,Q){w===null&&(w=Me);let ae=U.isMesh&&U.matrixWorld.determinant()<0,he=wf(u,w,O,B,U);_e.setMaterial(B,ae);let fe=O.index,Ce=1;if(B.wireframe===!0){if(fe=f.getWireframeAttribute(O),fe===void 0)return;Ce=2}let Pe=O.drawRange,Te=O.attributes.position,Ge=Pe.start*Ce,qe=(Pe.start+Pe.count)*Ce;Q!==null&&(Ge=Math.max(Ge,Q.start*Ce),qe=Math.min(qe,(Q.start+Q.count)*Ce)),fe!==null?(Ge=Math.max(Ge,0),qe=Math.min(qe,fe.count)):Te!=null&&(Ge=Math.max(Ge,0),qe=Math.min(qe,Te.count));let at=qe-Ge;if(at<0||at===1/0)return;oe.setup(U,B,he,O,fe);let Qe,Ke=ce;if(fe!==null&&(Qe=M.get(fe),Ke=be,Ke.setIndex(Qe)),U.isMesh)B.wireframe===!0?(_e.setLineWidth(B.wireframeLinewidth*_t()),Ke.setMode(C.LINES)):Ke.setMode(C.TRIANGLES);else if(U.isLine){let Ae=B.linewidth;Ae===void 0&&(Ae=1),_e.setLineWidth(Ae*_t()),U.isLineSegments?Ke.setMode(C.LINES):U.isLineLoop?Ke.setMode(C.LINE_LOOP):Ke.setMode(C.LINE_STRIP)}else U.isPoints?Ke.setMode(C.POINTS):U.isSprite&&Ke.setMode(C.TRIANGLES);if(U.isBatchedMesh)if(U._multiDrawInstances!==null)Oi("THREE.WebGLRenderer: renderMultiDrawInstances has been deprecated and will be removed in r184. Append to renderMultiDraw arguments and use indirection."),Ke.renderMultiDrawInstances(U._multiDrawStarts,U._multiDrawCounts,U._multiDrawCount,U._multiDrawInstances);else if(De.get("WEBGL_multi_draw"))Ke.renderMultiDraw(U._multiDrawStarts,U._multiDrawCounts,U._multiDrawCount);else{let Ae=U._multiDrawStarts,nt=U._multiDrawCounts,ze=U._multiDrawCount,yt=fe?M.get(fe).bytesPerElement:1,xn=ge.get(B).currentProgram.getUniforms();for(let Pt=0;Pt<ze;Pt++)xn.setValue(C,"_gl_DrawID",Pt),Ke.render(Ae[Pt]/yt,nt[Pt])}else if(U.isInstancedMesh)Ke.renderInstances(Ge,at,U.count);else if(O.isInstancedBufferGeometry){let Ae=O._maxInstanceCount!==void 0?O._maxInstanceCount:1/0,nt=Math.min(O.instanceCount,Ae);Ke.renderInstances(Ge,at,nt)}else Ke.render(Ge,at)};function Je(u,w,O){u.transparent===!0&&u.side===At&&u.forceSinglePass===!1?(u.side=st,u.needsUpdate=!0,Ki(u,w,O),u.side=kt,u.needsUpdate=!0,Ki(u,w,O),u.side=At):Ki(u,w,O)}this.compile=function(u,w,O=null){O===null&&(O=u),c=Ee.get(O),c.init(w),S.push(c),O.traverseVisible(function(U){U.isLight&&U.layers.test(w.layers)&&(c.pushLight(U),U.castShadow&&c.pushShadow(U))}),u!==O&&u.traverseVisible(function(U){U.isLight&&U.layers.test(w.layers)&&(c.pushLight(U),U.castShadow&&c.pushShadow(U))}),c.setupLights();let B=new Set;return u.traverse(function(U){if(!(U.isMesh||U.isPoints||U.isLine||U.isSprite))return;let Q=U.material;if(Q)if(Array.isArray(Q))for(let ae=0;ae<Q.length;ae++){let he=Q[ae];Je(he,O,U),B.add(he)}else Je(Q,O,U),B.add(Q)}),c=S.pop(),B},this.compileAsync=function(u,w,O=null){let B=this.compile(u,w,O);return new Promise(U=>{function Q(){if(B.forEach(function(ae){ge.get(ae).currentProgram.isReady()&&B.delete(ae)}),B.size===0){U(u);return}setTimeout(Q,10)}De.get("KHR_parallel_shader_compile")!==null?Q():setTimeout(Q,10)})};let We=null;function zt(u){We&&We(u)}function Ht(){rn.stop()}function qo(){rn.start()}let rn=new Cr;rn.setAnimationLoop(zt),typeof self<"u"&&rn.setContext(self),this.setAnimationLoop=function(u){We=u,ee.setAnimationLoop(u),u===null?rn.stop():rn.start()},ee.addEventListener("sessionstart",Ht),ee.addEventListener("sessionend",qo),this.render=function(u,w){if(w!==void 0&&w.isCamera!==!0){console.error("THREE.WebGLRenderer.render: camera is not an instance of THREE.Camera.");return}if(L===!0)return;if(u.matrixWorldAutoUpdate===!0&&u.updateMatrixWorld(),w.parent===null&&w.matrixWorldAutoUpdate===!0&&w.updateMatrixWorld(),ee.enabled===!0&&ee.isPresenting===!0&&(ee.cameraAutoUpdate===!0&&ee.updateCamera(w),w=ee.getCamera()),u.isScene===!0&&u.onBeforeRender(_,u,w,I),c=Ee.get(u,S.length),c.init(w),S.push(c),J.multiplyMatrices(w.projectionMatrix,w.matrixWorldInverse),je.setFromProjectionMatrix(J,Ni,w.reversedDepth),X=this.localClippingEnabled,ke=te.init(this.clippingPlanes,X),l=G.get(u,x.length),l.init(),x.push(l),ee.enabled===!0&&ee.isPresenting===!0){let Q=_.xr.getDepthSensingMesh();Q!==null&&Br(Q,w,-1/0,_.sortObjects)}Br(u,w,0,_.sortObjects),l.finish(),_.sortObjects===!0&&l.sort(le,de),He=ee.enabled===!1||ee.isPresenting===!1||ee.hasDepthSensing()===!1,He&&xe.addToRenderList(l,u),this.info.render.frame++,ke===!0&&te.beginShadows();let O=c.state.shadowsArray;ve.render(O,u,w),ke===!0&&te.endShadows(),this.info.autoReset===!0&&this.info.reset();let B=l.opaque,U=l.transmissive;if(c.setupLights(),w.isArrayCamera){let Q=w.cameras;if(U.length>0)for(let ae=0,he=Q.length;ae<he;ae++){let fe=Q[ae];Zo(B,U,u,fe)}He&&xe.render(u);for(let ae=0,he=Q.length;ae<he;ae++){let fe=Q[ae];Ko(l,u,fe,fe.viewport)}}else U.length>0&&Zo(B,U,u,w),He&&xe.render(u),Ko(l,u,w);I!==null&&D===0&&(Fe.updateMultisampleRenderTarget(I),Fe.updateRenderTargetMipmap(I)),u.isScene===!0&&u.onAfterRender(_,u,w),oe.resetDefaultState(),m=-1,h=null,S.pop(),S.length>0?(c=S[S.length-1],ke===!0&&te.setGlobalState(_.clippingPlanes,c.state.camera)):c=null,x.pop(),x.length>0?l=x[x.length-1]:l=null};function Br(u,w,O,B){if(u.visible===!1)return;if(u.layers.test(w.layers)){if(u.isGroup)O=u.renderOrder;else if(u.isLOD)u.autoUpdate===!0&&u.update(w);else if(u.isLight)c.pushLight(u),u.castShadow&&c.pushShadow(u);else if(u.isSprite){if(!u.frustumCulled||je.intersectsSprite(u)){B&&Le.setFromMatrixPosition(u.matrixWorld).applyMatrix4(J);let ae=N.update(u),he=u.material;he.visible&&l.push(u,ae,he,O,Le.z,null)}}else if((u.isMesh||u.isLine||u.isPoints)&&(!u.frustumCulled||je.intersectsObject(u))){let ae=N.update(u),he=u.material;if(B&&(u.boundingSphere!==void 0?(u.boundingSphere===null&&u.computeBoundingSphere(),Le.copy(u.boundingSphere.center)):(ae.boundingSphere===null&&ae.computeBoundingSphere(),Le.copy(ae.boundingSphere.center)),Le.applyMatrix4(u.matrixWorld).applyMatrix4(J)),Array.isArray(he)){let fe=ae.groups;for(let Ce=0,Pe=fe.length;Ce<Pe;Ce++){let Te=fe[Ce],Ge=he[Te.materialIndex];Ge&&Ge.visible&&l.push(u,ae,Ge,O,Le.z,Te)}}else he.visible&&l.push(u,ae,he,O,Le.z,null)}}let Q=u.children;for(let ae=0,he=Q.length;ae<he;ae++)Br(Q[ae],w,O,B)}function Ko(u,w,O,B){let U=u.opaque,Q=u.transmissive,ae=u.transparent;c.setupLightsView(O),ke===!0&&te.setGlobalState(_.clippingPlanes,O),B&&_e.viewport(P.copy(B)),U.length>0&&qi(U,w,O),Q.length>0&&qi(Q,w,O),ae.length>0&&qi(ae,w,O),_e.buffers.depth.setTest(!0),_e.buffers.depth.setMask(!0),_e.buffers.color.setMask(!0),_e.setPolygonOffset(!1)}function Zo(u,w,O,B){if((O.isScene===!0?O.overrideMaterial:null)!==null)return;c.state.transmissionRenderTarget[B.id]===void 0&&(c.state.transmissionRenderTarget[B.id]=new Mt(1,1,{generateMipmaps:!0,type:De.has("EXT_color_buffer_half_float")||De.has("EXT_color_buffer_float")?Gt:xt,minFilter:Wt,samples:4,stencilBuffer:o,resolveDepthBuffer:!1,resolveStencilBuffer:!1,colorSpace:$e.workingColorSpace}));let Q=c.state.transmissionRenderTarget[B.id],ae=B.viewport||P;Q.setSize(ae.z*_.transmissionResolutionScale,ae.w*_.transmissionResolutionScale);let he=_.getRenderTarget(),fe=_.getActiveCubeFace(),Ce=_.getActiveMipmapLevel();_.setRenderTarget(Q),_.getClearColor(k),q=_.getClearAlpha(),q<1&&_.setClearColor(16777215,.5),_.clear(),He&&xe.render(O);let Pe=_.toneMapping;_.toneMapping=wt;let Te=B.viewport;if(B.viewport!==void 0&&(B.viewport=void 0),c.setupLightsView(B),ke===!0&&te.setGlobalState(_.clippingPlanes,B),qi(u,O,B),Fe.updateMultisampleRenderTarget(Q),Fe.updateRenderTargetMipmap(Q),De.has("WEBGL_multisampled_render_to_texture")===!1){let Ge=!1;for(let qe=0,at=w.length;qe<at;qe++){let Qe=w[qe],Ke=Qe.object,Ae=Qe.geometry,nt=Qe.material,ze=Qe.group;if(nt.side===At&&Ke.layers.test(B.layers)){let yt=nt.side;nt.side=st,nt.needsUpdate=!0,Jo(Ke,O,B,Ae,nt,ze),nt.side=yt,nt.needsUpdate=!0,Ge=!0}}Ge===!0&&(Fe.updateMultisampleRenderTarget(Q),Fe.updateRenderTargetMipmap(Q))}_.setRenderTarget(he,fe,Ce),_.setClearColor(k,q),Te!==void 0&&(B.viewport=Te),_.toneMapping=Pe}function qi(u,w,O){let B=w.isScene===!0?w.overrideMaterial:null;for(let U=0,Q=u.length;U<Q;U++){let ae=u[U],he=ae.object,fe=ae.geometry,Ce=ae.group,Pe=ae.material;Pe.allowOverride===!0&&B!==null&&(Pe=B),he.layers.test(O.layers)&&Jo(he,w,O,fe,Pe,Ce)}}function Jo(u,w,O,B,U,Q){u.onBeforeRender(_,w,O,B,U,Q),u.modelViewMatrix.multiplyMatrices(O.matrixWorldInverse,u.matrixWorld),u.normalMatrix.getNormalMatrix(u.modelViewMatrix),U.onBeforeRender(_,w,O,B,u,Q),U.transparent===!0&&U.side===At&&U.forceSinglePass===!1?(U.side=st,U.needsUpdate=!0,_.renderBufferDirect(O,w,B,U,u,Q),U.side=kt,U.needsUpdate=!0,_.renderBufferDirect(O,w,B,U,u,Q),U.side=At):_.renderBufferDirect(O,w,B,U,u,Q),u.onAfterRender(_,w,O,B,U,Q)}function Ki(u,w,O){w.isScene!==!0&&(w=Me);let B=ge.get(u),U=c.state.lights,Q=c.state.shadowsArray,ae=U.state.version,he=z.getParameters(u,U.state,Q,w,O),fe=z.getProgramCacheKey(he),Ce=B.programs;B.environment=u.isMeshStandardMaterial?w.environment:null,B.fog=w.fog,B.envMap=(u.isMeshStandardMaterial?lt:dt).get(u.envMap||B.environment),B.envMapRotation=B.environment!==null&&u.envMap===null?w.environmentRotation:u.envMapRotation,Ce===void 0&&(u.addEventListener("dispose",Y),Ce=new Map,B.programs=Ce);let Pe=Ce.get(fe);if(Pe!==void 0){if(B.currentProgram===Pe&&B.lightsStateVersion===ae)return Qo(u,he),Pe}else he.uniforms=z.getUniforms(u),u.onBeforeCompile(he,_),Pe=z.acquireProgram(he,fe),Ce.set(fe,Pe),B.uniforms=he.uniforms;let Te=B.uniforms;return(!u.isShaderMaterial&&!u.isRawShaderMaterial||u.clipping===!0)&&(Te.clippingPlanes=te.uniform),Qo(u,he),B.needsLights=Df(u),B.lightsStateVersion=ae,B.needsLights&&(Te.ambientLightColor.value=U.state.ambient,Te.lightProbe.value=U.state.probe,Te.directionalLights.value=U.state.directional,Te.directionalLightShadows.value=U.state.directionalShadow,Te.spotLights.value=U.state.spot,Te.spotLightShadows.value=U.state.spotShadow,Te.rectAreaLights.value=U.state.rectArea,Te.ltc_1.value=U.state.rectAreaLTC1,Te.ltc_2.value=U.state.rectAreaLTC2,Te.pointLights.value=U.state.point,Te.pointLightShadows.value=U.state.pointShadow,Te.hemisphereLights.value=U.state.hemi,Te.directionalShadowMap.value=U.state.directionalShadowMap,Te.directionalShadowMatrix.value=U.state.directionalShadowMatrix,Te.spotShadowMap.value=U.state.spotShadowMap,Te.spotLightMatrix.value=U.state.spotLightMatrix,Te.spotLightMap.value=U.state.spotLightMap,Te.pointShadowMap.value=U.state.pointShadowMap,Te.pointShadowMatrix.value=U.state.pointShadowMatrix),B.currentProgram=Pe,B.uniformsList=null,Pe}function $o(u){if(u.uniformsList===null){let w=u.currentProgram.getUniforms();u.uniformsList=nn.seqWithValue(w.seq,u.uniforms)}return u.uniformsList}function Qo(u,w){let O=ge.get(u);O.outputColorSpace=w.outputColorSpace,O.batching=w.batching,O.batchingColor=w.batchingColor,O.instancing=w.instancing,O.instancingColor=w.instancingColor,O.instancingMorph=w.instancingMorph,O.skinning=w.skinning,O.morphTargets=w.morphTargets,O.morphNormals=w.morphNormals,O.morphColors=w.morphColors,O.morphTargetsCount=w.morphTargetsCount,O.numClippingPlanes=w.numClippingPlanes,O.numIntersection=w.numClipIntersection,O.vertexAlphas=w.vertexAlphas,O.vertexTangents=w.vertexTangents,O.toneMapping=w.toneMapping}function wf(u,w,O,B,U){w.isScene!==!0&&(w=Me),Fe.resetTextureUnits();let Q=w.fog,ae=B.isMeshStandardMaterial?w.environment:null,he=I===null?_.outputColorSpace:I.isXRRenderTarget===!0?I.texture.colorSpace:Jt,fe=(B.isMeshStandardMaterial?lt:dt).get(B.envMap||ae),Ce=B.vertexColors===!0&&!!O.attributes.color&&O.attributes.color.itemSize===4,Pe=!!O.attributes.tangent&&(!!B.normalMap||B.anisotropy>0),Te=!!O.morphAttributes.position,Ge=!!O.morphAttributes.normal,qe=!!O.morphAttributes.color,at=wt;B.toneMapped&&(I===null||I.isXRRenderTarget===!0)&&(at=_.toneMapping);let Qe=O.morphAttributes.position||O.morphAttributes.normal||O.morphAttributes.color,Ke=Qe!==void 0?Qe.length:0,Ae=ge.get(B),nt=c.state.lights;if(ke===!0&&(X===!0||u!==h)){let vt=u===h&&B.id===m;te.setState(B,u,vt)}let ze=!1;B.version===Ae.__version?(Ae.needsLights&&Ae.lightsStateVersion!==nt.state.version||Ae.outputColorSpace!==he||U.isBatchedMesh&&Ae.batching===!1||!U.isBatchedMesh&&Ae.batching===!0||U.isBatchedMesh&&Ae.batchingColor===!0&&U.colorTexture===null||U.isBatchedMesh&&Ae.batchingColor===!1&&U.colorTexture!==null||U.isInstancedMesh&&Ae.instancing===!1||!U.isInstancedMesh&&Ae.instancing===!0||U.isSkinnedMesh&&Ae.skinning===!1||!U.isSkinnedMesh&&Ae.skinning===!0||U.isInstancedMesh&&Ae.instancingColor===!0&&U.instanceColor===null||U.isInstancedMesh&&Ae.instancingColor===!1&&U.instanceColor!==null||U.isInstancedMesh&&Ae.instancingMorph===!0&&U.morphTexture===null||U.isInstancedMesh&&Ae.instancingMorph===!1&&U.morphTexture!==null||Ae.envMap!==fe||B.fog===!0&&Ae.fog!==Q||Ae.numClippingPlanes!==void 0&&(Ae.numClippingPlanes!==te.numPlanes||Ae.numIntersection!==te.numIntersection)||Ae.vertexAlphas!==Ce||Ae.vertexTangents!==Pe||Ae.morphTargets!==Te||Ae.morphNormals!==Ge||Ae.morphColors!==qe||Ae.toneMapping!==at||Ae.morphTargetsCount!==Ke)&&(ze=!0):(ze=!0,Ae.__version=B.version);let yt=Ae.currentProgram;ze===!0&&(yt=Ki(B,w,U));let xn=!1,Pt=!1,Kn=!1,it=yt.getUniforms(),Dt=Ae.uniforms;if(_e.useProgram(yt.program)&&(xn=!0,Pt=!0,Kn=!0),B.id!==m&&(m=B.id,Pt=!0),xn||h!==u){_e.buffers.depth.getReversed()&&u.reversedDepth!==!0&&(u._reversedDepth=!0,u.updateProjectionMatrix()),it.setValue(C,"projectionMatrix",u.projectionMatrix),it.setValue(C,"viewMatrix",u.matrixWorldInverse);let Tt=it.map.cameraPosition;Tt!==void 0&&Tt.setValue(C,pe.setFromMatrixPosition(u.matrixWorld)),ye.logarithmicDepthBuffer&&it.setValue(C,"logDepthBufFC",2/(Math.log(u.far+1)/Math.LN2)),(B.isMeshPhongMaterial||B.isMeshToonMaterial||B.isMeshLambertMaterial||B.isMeshBasicMaterial||B.isMeshStandardMaterial||B.isShaderMaterial)&&it.setValue(C,"isOrthographic",u.isOrthographicCamera===!0),h!==u&&(h=u,Pt=!0,Kn=!0)}if(U.isSkinnedMesh){it.setOptional(C,U,"bindMatrix"),it.setOptional(C,U,"bindMatrixInverse");let vt=U.skeleton;vt&&(vt.boneTexture===null&&vt.computeBoneTexture(),it.setValue(C,"boneTexture",vt.boneTexture,Fe))}U.isBatchedMesh&&(it.setOptional(C,U,"batchingTexture"),it.setValue(C,"batchingTexture",U._matricesTexture,Fe),it.setOptional(C,U,"batchingIdTexture"),it.setValue(C,"batchingIdTexture",U._indirectTexture,Fe),it.setOptional(C,U,"batchingColorTexture"),U._colorsTexture!==null&&it.setValue(C,"batchingColorTexture",U._colorsTexture,Fe));let It=O.morphAttributes;if((It.position!==void 0||It.normal!==void 0||It.color!==void 0)&&j.update(U,O,yt),(Pt||Ae.receiveShadow!==U.receiveShadow)&&(Ae.receiveShadow=U.receiveShadow,it.setValue(C,"receiveShadow",U.receiveShadow)),B.isMeshGouraudMaterial&&B.envMap!==null&&(Dt.envMap.value=fe,Dt.flipEnvMap.value=fe.isCubeTexture&&fe.isRenderTargetTexture===!1?-1:1),B.isMeshStandardMaterial&&B.envMap===null&&w.environment!==null&&(Dt.envMapIntensity.value=w.environmentIntensity),Pt&&(it.setValue(C,"toneMappingExposure",_.toneMappingExposure),Ae.needsLights&&Uf(Dt,Kn),Q&&B.fog===!0&&Z.refreshFogUniforms(Dt,Q),Z.refreshMaterialUniforms(Dt,B,H,ne,c.state.transmissionRenderTarget[u.id]),nn.upload(C,$o(Ae),Dt,Fe)),B.isShaderMaterial&&B.uniformsNeedUpdate===!0&&(nn.upload(C,$o(Ae),Dt,Fe),B.uniformsNeedUpdate=!1),B.isSpriteMaterial&&it.setValue(C,"center",U.center),it.setValue(C,"modelViewMatrix",U.modelViewMatrix),it.setValue(C,"normalMatrix",U.normalMatrix),it.setValue(C,"modelMatrix",U.matrixWorld),B.isShaderMaterial||B.isRawShaderMaterial){let vt=B.uniformsGroups;for(let Tt=0,Gr=vt.length;Tt<Gr;Tt++){let on=vt[Tt];Ne.update(on,yt),Ne.bind(on,yt)}}return yt}function Uf(u,w){u.ambientLightColor.needsUpdate=w,u.lightProbe.needsUpdate=w,u.directionalLights.needsUpdate=w,u.directionalLightShadows.needsUpdate=w,u.pointLights.needsUpdate=w,u.pointLightShadows.needsUpdate=w,u.spotLights.needsUpdate=w,u.spotLightShadows.needsUpdate=w,u.rectAreaLights.needsUpdate=w,u.hemisphereLights.needsUpdate=w}function Df(u){return u.isMeshLambertMaterial||u.isMeshToonMaterial||u.isMeshPhongMaterial||u.isMeshStandardMaterial||u.isShadowMaterial||u.isShaderMaterial&&u.lights===!0}this.getActiveCubeFace=function(){return R},this.getActiveMipmapLevel=function(){return D},this.getRenderTarget=function(){return I},this.setRenderTargetTextures=function(u,w,O){let B=ge.get(u);B.__autoAllocateDepthBuffer=u.resolveDepthBuffer===!1,B.__autoAllocateDepthBuffer===!1&&(B.__useRenderToTexture=!1),ge.get(u.texture).__webglTexture=w,ge.get(u.depthTexture).__webglTexture=B.__autoAllocateDepthBuffer?void 0:O,B.__hasExternalTextures=!0},this.setRenderTargetFramebuffer=function(u,w){let O=ge.get(u);O.__webglFramebuffer=w,O.__useDefaultFramebuffer=w===void 0};let If=C.createFramebuffer();this.setRenderTarget=function(u,w=0,O=0){I=u,R=w,D=O;let B=!0,U=null,Q=!1,ae=!1;if(u){let fe=ge.get(u);if(fe.__useDefaultFramebuffer!==void 0)_e.bindFramebuffer(C.FRAMEBUFFER,null),B=!1;else if(fe.__webglFramebuffer===void 0)Fe.setupRenderTarget(u);else if(fe.__hasExternalTextures)Fe.rebindTextures(u,ge.get(u.texture).__webglTexture,ge.get(u.depthTexture).__webglTexture);else if(u.depthBuffer){let Te=u.depthTexture;if(fe.__boundDepthTexture!==Te){if(Te!==null&&ge.has(Te)&&(u.width!==Te.image.width||u.height!==Te.image.height))throw new Error("WebGLRenderTarget: Attached DepthTexture is initialized to the incorrect size.");Fe.setupDepthRenderbuffer(u)}}let Ce=u.texture;(Ce.isData3DTexture||Ce.isDataArrayTexture||Ce.isCompressedArrayTexture)&&(ae=!0);let Pe=ge.get(u).__webglFramebuffer;u.isWebGLCubeRenderTarget?(Array.isArray(Pe[w])?U=Pe[w][O]:U=Pe[w],Q=!0):u.samples>0&&Fe.useMultisampledRTT(u)===!1?U=ge.get(u).__webglMultisampledFramebuffer:Array.isArray(Pe)?U=Pe[O]:U=Pe,P.copy(u.viewport),F.copy(u.scissor),V=u.scissorTest}else P.copy(Re).multiplyScalar(H).floor(),F.copy(Oe).multiplyScalar(H).floor(),V=Ze;if(O!==0&&(U=If),_e.bindFramebuffer(C.FRAMEBUFFER,U)&&B&&_e.drawBuffers(u,U),_e.viewport(P),_e.scissor(F),_e.setScissorTest(V),Q){let fe=ge.get(u.texture);C.framebufferTexture2D(C.FRAMEBUFFER,C.COLOR_ATTACHMENT0,C.TEXTURE_CUBE_MAP_POSITIVE_X+w,fe.__webglTexture,O)}else if(ae){let fe=w;for(let Ce=0;Ce<u.textures.length;Ce++){let Pe=ge.get(u.textures[Ce]);C.framebufferTextureLayer(C.FRAMEBUFFER,C.COLOR_ATTACHMENT0+Ce,Pe.__webglTexture,O,fe)}}else if(u!==null&&O!==0){let fe=ge.get(u.texture);C.framebufferTexture2D(C.FRAMEBUFFER,C.COLOR_ATTACHMENT0,C.TEXTURE_2D,fe.__webglTexture,O)}m=-1},this.readRenderTargetPixels=function(u,w,O,B,U,Q,ae,he=0){if(!(u&&u.isWebGLRenderTarget)){console.error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");return}let fe=ge.get(u).__webglFramebuffer;if(u.isWebGLCubeRenderTarget&&ae!==void 0&&(fe=fe[ae]),fe){_e.bindFramebuffer(C.FRAMEBUFFER,fe);try{let Ce=u.textures[he],Pe=Ce.format,Te=Ce.type;if(!ye.textureFormatReadable(Pe)){console.error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not in RGBA or implementation defined format.");return}if(!ye.textureTypeReadable(Te)){console.error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not in UnsignedByteType or implementation defined type.");return}w>=0&&w<=u.width-B&&O>=0&&O<=u.height-U&&(u.textures.length>1&&C.readBuffer(C.COLOR_ATTACHMENT0+he),C.readPixels(w,O,B,U,Se.convert(Pe),Se.convert(Te),Q))}finally{let Ce=I!==null?ge.get(I).__webglFramebuffer:null;_e.bindFramebuffer(C.FRAMEBUFFER,Ce)}}},this.readRenderTargetPixelsAsync=async function(u,w,O,B,U,Q,ae,he=0){if(!(u&&u.isWebGLRenderTarget))throw new Error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");let fe=ge.get(u).__webglFramebuffer;if(u.isWebGLCubeRenderTarget&&ae!==void 0&&(fe=fe[ae]),fe)if(w>=0&&w<=u.width-B&&O>=0&&O<=u.height-U){_e.bindFramebuffer(C.FRAMEBUFFER,fe);let Ce=u.textures[he],Pe=Ce.format,Te=Ce.type;if(!ye.textureFormatReadable(Pe))throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in RGBA or implementation defined format.");if(!ye.textureTypeReadable(Te))throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in UnsignedByteType or implementation defined type.");let Ge=C.createBuffer();C.bindBuffer(C.PIXEL_PACK_BUFFER,Ge),C.bufferData(C.PIXEL_PACK_BUFFER,Q.byteLength,C.STREAM_READ),u.textures.length>1&&C.readBuffer(C.COLOR_ATTACHMENT0+he),C.readPixels(w,O,B,U,Se.convert(Pe),Se.convert(Te),0);let qe=I!==null?ge.get(I).__webglFramebuffer:null;_e.bindFramebuffer(C.FRAMEBUFFER,qe);let at=C.fenceSync(C.SYNC_GPU_COMMANDS_COMPLETE,0);return C.flush(),await Oa(C,at,4),C.bindBuffer(C.PIXEL_PACK_BUFFER,Ge),C.getBufferSubData(C.PIXEL_PACK_BUFFER,0,Q),C.deleteBuffer(Ge),C.deleteSync(at),Q}else throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: requested read bounds are out of range.")},this.copyFramebufferToTexture=function(u,w=null,O=0){let B=Math.pow(2,-O),U=Math.floor(u.image.width*B),Q=Math.floor(u.image.height*B),ae=w!==null?w.x:0,he=w!==null?w.y:0;Fe.setTexture2D(u,0),C.copyTexSubImage2D(C.TEXTURE_2D,O,0,0,ae,he,U,Q),_e.unbindTexture()};let Nf=C.createFramebuffer(),Ff=C.createFramebuffer();this.copyTextureToTexture=function(u,w,O=null,B=null,U=0,Q=null){Q===null&&(U!==0?(Oi("WebGLRenderer: copyTextureToTexture function signature has changed to support src and dst mipmap levels."),Q=U,U=0):Q=0);let ae,he,fe,Ce,Pe,Te,Ge,qe,at,Qe=u.isCompressedTexture?u.mipmaps[Q]:u.image;if(O!==null)ae=O.max.x-O.min.x,he=O.max.y-O.min.y,fe=O.isBox3?O.max.z-O.min.z:1,Ce=O.min.x,Pe=O.min.y,Te=O.isBox3?O.min.z:0;else{let It=Math.pow(2,-U);ae=Math.floor(Qe.width*It),he=Math.floor(Qe.height*It),u.isDataArrayTexture?fe=Qe.depth:u.isData3DTexture?fe=Math.floor(Qe.depth*It):fe=1,Ce=0,Pe=0,Te=0}B!==null?(Ge=B.x,qe=B.y,at=B.z):(Ge=0,qe=0,at=0);let Ke=Se.convert(w.format),Ae=Se.convert(w.type),nt;w.isData3DTexture?(Fe.setTexture3D(w,0),nt=C.TEXTURE_3D):w.isDataArrayTexture||w.isCompressedArrayTexture?(Fe.setTexture2DArray(w,0),nt=C.TEXTURE_2D_ARRAY):(Fe.setTexture2D(w,0),nt=C.TEXTURE_2D),C.pixelStorei(C.UNPACK_FLIP_Y_WEBGL,w.flipY),C.pixelStorei(C.UNPACK_PREMULTIPLY_ALPHA_WEBGL,w.premultiplyAlpha),C.pixelStorei(C.UNPACK_ALIGNMENT,w.unpackAlignment);let ze=C.getParameter(C.UNPACK_ROW_LENGTH),yt=C.getParameter(C.UNPACK_IMAGE_HEIGHT),xn=C.getParameter(C.UNPACK_SKIP_PIXELS),Pt=C.getParameter(C.UNPACK_SKIP_ROWS),Kn=C.getParameter(C.UNPACK_SKIP_IMAGES);C.pixelStorei(C.UNPACK_ROW_LENGTH,Qe.width),C.pixelStorei(C.UNPACK_IMAGE_HEIGHT,Qe.height),C.pixelStorei(C.UNPACK_SKIP_PIXELS,Ce),C.pixelStorei(C.UNPACK_SKIP_ROWS,Pe),C.pixelStorei(C.UNPACK_SKIP_IMAGES,Te);let it=u.isDataArrayTexture||u.isData3DTexture,Dt=w.isDataArrayTexture||w.isData3DTexture;if(u.isDepthTexture){let It=ge.get(u),vt=ge.get(w),Tt=ge.get(It.__renderTarget),Gr=ge.get(vt.__renderTarget);_e.bindFramebuffer(C.READ_FRAMEBUFFER,Tt.__webglFramebuffer),_e.bindFramebuffer(C.DRAW_FRAMEBUFFER,Gr.__webglFramebuffer);for(let on=0;on<fe;on++)it&&(C.framebufferTextureLayer(C.READ_FRAMEBUFFER,C.COLOR_ATTACHMENT0,ge.get(u).__webglTexture,U,Te+on),C.framebufferTextureLayer(C.DRAW_FRAMEBUFFER,C.COLOR_ATTACHMENT0,ge.get(w).__webglTexture,Q,at+on)),C.blitFramebuffer(Ce,Pe,ae,he,Ge,qe,ae,he,C.DEPTH_BUFFER_BIT,C.NEAREST);_e.bindFramebuffer(C.READ_FRAMEBUFFER,null),_e.bindFramebuffer(C.DRAW_FRAMEBUFFER,null)}else if(U!==0||u.isRenderTargetTexture||ge.has(u)){let It=ge.get(u),vt=ge.get(w);_e.bindFramebuffer(C.READ_FRAMEBUFFER,Nf),_e.bindFramebuffer(C.DRAW_FRAMEBUFFER,Ff);for(let Tt=0;Tt<fe;Tt++)it?C.framebufferTextureLayer(C.READ_FRAMEBUFFER,C.COLOR_ATTACHMENT0,It.__webglTexture,U,Te+Tt):C.framebufferTexture2D(C.READ_FRAMEBUFFER,C.COLOR_ATTACHMENT0,C.TEXTURE_2D,It.__webglTexture,U),Dt?C.framebufferTextureLayer(C.DRAW_FRAMEBUFFER,C.COLOR_ATTACHMENT0,vt.__webglTexture,Q,at+Tt):C.framebufferTexture2D(C.DRAW_FRAMEBUFFER,C.COLOR_ATTACHMENT0,C.TEXTURE_2D,vt.__webglTexture,Q),U!==0?C.blitFramebuffer(Ce,Pe,ae,he,Ge,qe,ae,he,C.COLOR_BUFFER_BIT,C.NEAREST):Dt?C.copyTexSubImage3D(nt,Q,Ge,qe,at+Tt,Ce,Pe,ae,he):C.copyTexSubImage2D(nt,Q,Ge,qe,Ce,Pe,ae,he);_e.bindFramebuffer(C.READ_FRAMEBUFFER,null),_e.bindFramebuffer(C.DRAW_FRAMEBUFFER,null)}else Dt?u.isDataTexture||u.isData3DTexture?C.texSubImage3D(nt,Q,Ge,qe,at,ae,he,fe,Ke,Ae,Qe.data):w.isCompressedArrayTexture?C.compressedTexSubImage3D(nt,Q,Ge,qe,at,ae,he,fe,Ke,Qe.data):C.texSubImage3D(nt,Q,Ge,qe,at,ae,he,fe,Ke,Ae,Qe):u.isDataTexture?C.texSubImage2D(C.TEXTURE_2D,Q,Ge,qe,ae,he,Ke,Ae,Qe.data):u.isCompressedTexture?C.compressedTexSubImage2D(C.TEXTURE_2D,Q,Ge,qe,Qe.width,Qe.height,Ke,Qe.data):C.texSubImage2D(C.TEXTURE_2D,Q,Ge,qe,ae,he,Ke,Ae,Qe);C.pixelStorei(C.UNPACK_ROW_LENGTH,ze),C.pixelStorei(C.UNPACK_IMAGE_HEIGHT,yt),C.pixelStorei(C.UNPACK_SKIP_PIXELS,xn),C.pixelStorei(C.UNPACK_SKIP_ROWS,Pt),C.pixelStorei(C.UNPACK_SKIP_IMAGES,Kn),Q===0&&w.generateMipmaps&&C.generateMipmap(nt),_e.unbindTexture()},this.initRenderTarget=function(u){ge.get(u).__webglFramebuffer===void 0&&Fe.setupRenderTarget(u)},this.initTexture=function(u){u.isCubeTexture?Fe.setTextureCube(u,0):u.isData3DTexture?Fe.setTexture3D(u,0):u.isDataArrayTexture||u.isCompressedArrayTexture?Fe.setTexture2DArray(u,0):Fe.setTexture2D(u,0),_e.unbindTexture()},this.resetState=function(){R=0,D=0,I=null,_e.reset(),oe.reset()},typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}get coordinateSystem(){return Ni}get outputColorSpace(){return this._outputColorSpace}set outputColorSpace(e){this._outputColorSpace=e;let n=this.getContext();n.drawingBufferColorSpace=$e._getDrawingBufferColorSpace(e),n.unpackColorSpace=$e._getUnpackColorSpace()}};export{to as ACESFilmicToneMapping,sn as AddEquation,Ji as AdditiveBlending,Jn as AlwaysDepth,co as AmbientLight,st as BackSide,zf as Box3,Qt as BoxGeometry,ln as BufferAttribute,Ye as BufferGeometry,lo as CanvasTexture,fo as CapsuleGeometry,uo as CircleGeometry,cn as ClampToEdgeWrapping,Ve as Color,po as ConeGeometry,kr as CustomBlending,Gi as CylinderGeometry,Wf as DataTexture,fn as DepthTexture,Xf as DirectionalLight,At as DoubleSide,Qr as DstAlphaFactor,eo as DstColorFactor,Gf as DynamicDrawUsage,Qn as EqualDepth,en as Euler,we as Float32BufferAttribute,Ct as FloatType,kt as FrontSide,ei as GreaterDepth,jn as GreaterEqualDepth,wn as Group,Gt as HalfFloatType,ho as HemisphereLight,mo as IcosahedronGeometry,Yf as InstancedBufferAttribute,_o as InstancedBufferGeometry,qf as InstancedMesh,go as LOD,vo as LatheGeometry,$n as LessDepth,Sn as LessEqualDepth,Jf as LineBasicMaterial,$f as LineSegments,Rt as LinearFilter,Jt as LinearSRGBColorSpace,Hf as MathUtils,Be as Matrix3,Nt as Matrix4,Xr as MaxEquation,St as Mesh,so as MeshBasicMaterial,Zf as MeshLambertMaterial,Kf as MeshPhongMaterial,Wr as MinEquation,$i as MultiplyBlending,pt as NearestFilter,Zn as NeverDepth,Lt as NoBlending,Zt as NoColorSpace,wt as NoToneMapping,an as NormalBlending,ti as NotEqualDepth,$t as Object3D,qr as OneFactor,jr as OneMinusDstAlphaFactor,$r as OneMinusSrcAlphaFactor,Zr as OneMinusSrcColorFactor,ao as OrthographicCamera,Vr as PCFSoftShadowMap,Fn as Path,gt as PerspectiveCamera,oo as Plane,pn as PlaneGeometry,Vf as Quaternion,ht as RGBAFormat,ai as RGFormat,oi as RedFormat,no as RepeatWrapping,Ao as RingGeometry,io as SRGBColorSpace,Ro as Scene,bt as ShaderMaterial,Hi as Shape,Po as ShapeGeometry,kf as Sphere,Lo as SphereGeometry,Jr as SrcAlphaFactor,Kr as SrcColorFactor,Bf as StaticDrawUsage,mt as Texture,wo as TorusGeometry,xt as UnsignedByteType,se as Vector2,K as Vector3,rt as Vector4,Mt as WebGLRenderTarget,Yo as WebGLRenderer,Yr as ZeroFactor};
