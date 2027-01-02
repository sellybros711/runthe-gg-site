/* A page whose time is ours: every frame is exactly 1/60 of a second (or __ms), so any scene can be stepped, measured and filmed, the same way
   every run. Used by jitter.mjs, film.mjs and poses.mjs. */
import { createRequire } from 'module'; const { chromium } = createRequire(import.meta.url)('playwright');
const INIT = () => {
  window.Worker = undefined;   /* the painters (rig-worker.js) keep their own time. Here every picture is made on the page, so a run is the same run every time */
  let now = 0, id = 1, seed = 7; const raf = new Map(), tm = new Map(), real = performance.now.bind(performance); window.__real = real;
  performance.now = () => now; Date.now = () => 1.7e12 + now; Math.random = () => { seed = seed * 16807 % 2147483647; return seed / 2147483647; };
  window.requestAnimationFrame = f => (raf.set(++id, f), id); window.cancelAnimationFrame = i => raf.delete(i);
  window.setTimeout = (f, ms, ...a) => (tm.set(++id, { f, at: now + (ms || 0), a }), id); window.clearTimeout = i => tm.delete(i); window.setInterval = (f, ms) => (tm.set(++id, { f, at: now + ms, ev: Math.max(1, ms), a: [] }), id); window.clearInterval = i => tm.delete(i);
  window.__cost = []; window.__seed = n => { seed = n; }; window.__away = ms => { now += ms; };
  window.__tick = async (n, each) => { for (let k = 0; k < n; k++) { now += window.__ms || 1000 / 60; for (const [i, t] of [...tm].sort((a, b) => a[1].at - b[1].at)) if (t.at <= now && tm.has(i)) { if (t.ev) t.at += t.ev; else tm.delete(i); t.f(...t.a); } const l = [...raf]; raf.clear(); const t0 = real(); for (const [, f] of l) f(now); __cost.push(real() - t0); await null; await null; await null; if (each) each(); } for (const a of document.getAnimations()) { a.pause(); const e = a.effect.getComputedTiming().endTime; a.currentTime = Math.min(e === Infinity ? 1e9 : e, (a.currentTime || 0) + n * 1000 / 60); if (a.currentTime >= e) a.finish(); } return now; };
};
export async function open(url, o = {}) {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: o.w || 390, height: o.h || 844 }, deviceScaleFactor: o.dpr || 2, reducedMotion: o.calm ? 'reduce' : 'no-preference' }), errs = []; p.on('pageerror', e => errs.push(String(e.stack).slice(0, 500))); p.on('console', m => /error|warning/.test(m.type()) && errs.push(m.text()));
  await p.addInitScript(INIT); await p.goto(url + '?seed=' + (o.seed || 1984) + (o.talk ? '' : '&voices=off&moments=off')); for (let i = 0; i < 400 && !await p.evaluate(() => !!(window.UI && window.PPL && PPL.props && UI.page)); i++) await p.waitForTimeout(25); await p.evaluate(() => __tick(3)); return { b, p, errs };
}
/* straight to a scene, with the same club, the same practice and the same night every time */
export const SCENE = {
  base: `(()=>{UI.S=SIM.autoDraft(SIM.newRun('m1',0,1984));UI.S.phase='plan';UI.setYear&&0;const S=UI.S;window.__S=S;document.documentElement.style.setProperty('--club',S.club.c);for(const i in BOOK.D)S.lib[i]=1})()`,
  practice: `(()=>{const S=UI.S;S.five=SIM.bestFive(S);S.gym=2;FLOW.practice(['cone','lanes','feed','box','sprint'])})()`,
  /* three drills and two rests */
  rests: `(()=>{const S=UI.S;S.five=SIM.bestFive(S);S.gym=2;S.stretch=1;FLOW.practice(['cone','spot','five0'])})()`,
  /* one drill, on a day of its own */
  drill: id => `(()=>{const S=UI.S;S.five=SIM.bestFive(S);S.stretch=0;FLOW.practice(['${id}'])})()`,
  toNight: `(()=>{const S=UI.S;S.five=SIM.bestFive(S);const P=UI.P=SIM.practice(S,['shell','five0','spot']);UI.N=SIM.nights(S,P);S.phase='big'})()`,
  night: `FLOW.bigNight()`,
  /* a night of our own choosing. Nothing is made up: for each thing asked for, dice are thrown until the game itself does it (GAME.trip on a copy), and then it is played with those dice.
     A want is a beat with only the fields that matter: { set, shot, how, ankle, cov, role, def, fl: 'and1', off: 1 (a rebound of their own), ft: 1 }. t: seconds left, up: how far the side with the ball is ahead. def: what they guard in. keep: leave the clock, the score and the fouls as they stand, so a whole night can be cast this way.
     After the list it goes on by itself. window.__got says what was found */
  script: list => `(()=>{const L=${JSON.stringify(list)},wrap=n=>{const real=SIM[n];SIM[n]=(...a)=>{const B=real(...a),nx=B.next,G=B.G,ask=B.ask,ans=B.answer;window.__B=B;window.__got=[];let k=0;B.ask=()=>k<L.length?null:ask();B.next=o=>{const w=L[k];if(!w||o)return nx(o);k++;const side=G.s;if(w.keep){}else if(w.t==null)G.t=200;else G.t=w.t;if(!w.keep){G.out=0;if(!w.orb)G.orb=0}if(!w.keep)for(const T of G.T){T.tf2=0;T.tf=w.ft?5:Math.min(T.tf,2);T.P.forEach(p=>{p.pf=Math.min(p.pf,4)})}if(w.up!=null){const d=w.up-(G.T[side].pts-G.T[1-side].pts);if(d>0)G.T[side].pts+=d;else G.T[1-side].pts-=d;B.live[0]=G.T[0].pts;B.live[1]=G.T[1].pts;B.s[0]=G.T[0].pts;B.s[1]=G.T[1].pts;for(const i of [0,1])document.querySelector('.page:last-child #s'+i).textContent=G.T[i].pts}else if(!w.keep){const a=G.T[0].pts,b=G.T[1].pts;if(Math.abs(a-b)>12){G.T[0].pts=G.T[1].pts=Math.max(a,b);B.live[0]=B.live[1]=G.T[0].pts}}const keepDef=G.T[1-side].def;if(w.def)G.T[1-side].def=w.def;if(w.orb){G.orb=1}const ok=b=>['set','shot','how','ankle','cov','role'].every(f=>w[f]==null||b[f]===w[f])&&(!w.fl||b.fl&&b.fl.kind===w.fl)&&(!w.off||b.ro)&&(!w.ft||b.ft)&&(w.fl||w.ft||!b.fl||w.how==='charge')&&(w.off||!b.ro||w.orb);let hit=null;for(let i=0;i<60000&&!hit;i++){const C=GAME.copy(G);C.r=SIM.rng('s'+k+'.'+i);if(ok(GAME.trip(C)))hit='s'+k+'.'+i}if(hit){const r=G.r;G.r=SIM.rng(hit);const b=nx();G.r=r;G.T[1-side].def=keepDef;__got.push([w,b]);return b}console.log('LOG no such trip',JSON.stringify(w));G.T[1-side].def=keepDef;return nx()};return B}};wrap('bigNight');wrap('courtNight')})()`
};
