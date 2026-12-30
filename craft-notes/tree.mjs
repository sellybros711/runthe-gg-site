import {CONFIG as C} from '/home/user/runthe-gg-site/bar/config.js'; import * as L from '/home/user/runthe-gg-site/bar/lab.js';
const sub=(a,n)=>n?a.flatMap((x,i)=>sub(a.slice(i+1),n-1).map(r=>[x,...r])):[[]];
const K={};for(const k in C.drinks){const d=C.drinks[k];if(d.recipe&&!d.own)K[d.name]=d.recipe.map(r=>r[0]);}
const start=['whiskey','vodka','cola','soda','lemon','lime','syrup'];
const opens={'Vodka Soda':['gin','tonic'],'Whiskey Sour':['bourbon','bitters'],'Whiskey Ginger':['gingerbeer'],'Moscow Mule':['rum'],'Rum and Cola':['triplesec'],'Daiquiri':['tequila'],'Gin and Tonic':['dryverm'],'Martini':['sweetverm'],'Old Fashioned':['rye'],'Manhattan':['campari'],'Negroni':['aperol','bubbly'],'Margarita':['cranberry'],'Cosmopolitan':['coffee','espresso'],'Mojito':[],'Espresso Martini':[]};
const all=[...Object.keys(L.SPIRITS),...Object.keys(L.PARTNERS)];
// ginger ale comes from whiskey level 2
let have=new Set([...start,'gingerale']),found=[],step=0;for(;;){const f=Object.keys(opens).filter(k=>!found.includes(k)&&K[k].every(i=>have.has(i)));if(!f.length)break;console.log('wave',++step,f.join(', '),'->',f.flatMap(k=>opens[k]).join(' '));f.forEach(k=>{found.push(k);opens[k].forEach(i=>have.add(i));});}
console.log('found',found.length,'of',Object.keys(opens).length,'never opened:',all.filter(i=>!have.has(i)).join(' ')||'none');
// how often a mix by hand is good, by what is open and which flavors
const odds=(have,ways)=>{const S=have.filter(i=>L.SPIRITS[i]),P=have.filter(i=>L.PARTNERS[i]),c={great:0,good:0,fine:0,odd:0};let n=0;for(const b of S)for(const t of ways)for(const k of [1,2])for(const ids of sub(P,k)){c[L.matchOf(b,t,ids).word]++;n++;}return n+' '+Object.entries(c).map(([k,v])=>k+' '+v+' ('+Math.round(v/n*100)+'%)').join(', ');};
for(const w of [['bright','sweet','spiced'],['bright','garden','spiced'],['bright','sweet','spiced','smoky'],Object.keys(L.WAYS)])console.log(w.join('/'),':',odds(start,w));
// middling scores: crew size, stat, nights, perfect pour help
const rnd=()=>({cups:[0,0,0,0],mood:[0,0,0,0]});
const score=(hands,st,nights,pf,word,first)=>{const pick={great:['whiskey','spiced',['lemon','syrup']],good:null}[word]||null;const ids=[];const S=Object.keys(L.SPIRITS);let D=null;for(const b of S)for(const t of Object.keys(L.WAYS))for(const i of sub(Object.keys(L.PARTNERS),2))if(!D&&L.matchOf(b,t,i).word===word&&!L.classicOf(C,[b,...i]))D={b,t,i};
 const p={k:'c',b:D.b,t:D.t,i:D.i,g:L.isLong(D.i)?'tall':'rocks',r:Object.keys(L.GARNISH).find(r=>L.GARNISH[r].includes(D.t)),a:'taste',d:[null,null],n:0,x:[0,0,0,0]};
 const m=L.timesOf({d:[]},C,p),n=L.ideasFor(C,hands),pr=[.4,.2,.2,.2];const x=m.map((q,i)=>nights*(n*pr[i]*(2+.8*((5+hands*st)/(1+hands)))*q+9/4)+(i===0?pf*nights:0));
 const d={id:'h1',...p,i:[[D.b,3],...D.i.map(q=>[q,L.PARTNERS[q][2]])],x};const lab={d:first?[d]:[{id:'h0',k:'c',b:'rum',t:'sweet',i:[['rum',3]],c:[5,5,5,5]},d]};return L.judge(C,lab,d,rnd(),0).c.reduce((a,b)=>a+b);};
console.log('score of 40: crew, crew stat, nights | odd fine good great');
for(const [h,s,n,pf] of [[0,5,2,0],[0,5,2,10],[0,5,3,0],[1,5,2,10],[2,6,3,10],[4,7,3,10],[5,9,3,10]])console.log('crew',h,'stat',s,'nights',n,'perfect help',pf,'|',['odd','fine','good','great'].map(w=>score(h,s,n,pf,w,false)).join(' '));
