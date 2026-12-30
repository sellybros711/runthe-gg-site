import {CONFIG as C} from '/home/user/runthe-gg-site/bar/config.js'; import * as L from '/home/user/runthe-gg-site/bar/lab.js';
const sub=(a,n)=>n?a.flatMap((x,i)=>sub(a.slice(i+1),n-1).map(r=>[x,...r])):[[]];
const W=Object.keys(L.WAYS),S=Object.keys(L.SPIRITS),P=Object.keys(L.PARTNERS);
const go=(S,P,max,tag)=>{const c={great:0,good:0,fine:0,odd:0};let n=0;for(const b of S)for(const t of W)for(let k=1;k<=max;k++)for(const ids of sub(P,k)){c[L.matchOf(b,t,ids).word]++;n++;}console.log(tag,n,JSON.stringify(c));};
console.log(S.length,'spirits',P.length,'mixins',W.length,'flavors',L.GLASSES.length,'glasses',Object.keys(L.GARNISH).length,'garnish');
go(S,P,3,'all open');go(S,P,1,'one mix-in');go(['whiskey','vodka'],['cola','soda','lemon','lime'],1,'starter 1');go(['whiskey','vodka'],['cola','soda','lemon','lime'],2,'starter 2');
for(const b of S){const g=[];for(const t of W)for(const ids of sub(P,1))if(L.matchOf(b,t,ids).word==='great')g.push(t+'+'+ids);console.log(b,g.length,g.slice(0,6).join(' '));}
console.log('classics',Object.entries(C.drinks).filter(([k,d])=>d.recipe&&!d.own).map(([k,d])=>d.name+':'+d.recipe.map(r=>r.join(' ')).join('/')).join(' | '));
console.log('ingredients',Object.keys(C.ingredients).join(' '));
