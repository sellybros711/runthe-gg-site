/* A page whose time is ours: every frame is exactly 1/60 of a second (or __ms), so any scene can be stepped, measured and filmed, the same way
   every run. Used by jitter.mjs, film.mjs and poses.mjs. */
import { createRequire } from 'module'; const { chromium } = createRequire(import.meta.url)('playwright');
const INIT = () => {
  let now = 0, id = 1, seed = 7; const raf = new Map(), tm = new Map(), real = performance.now.bind(performance); window.__real = real;
  performance.now = () => now; Date.now = () => 1.7e12 + now; Math.random = () => { seed = seed * 16807 % 2147483647; return seed / 2147483647; };
  window.requestAnimationFrame = f => (raf.set(++id, f), id); window.cancelAnimationFrame = i => raf.delete(i);
  window.setTimeout = (f, ms, ...a) => (tm.set(++id, { f, at: now + (ms || 0), a }), id); window.clearTimeout = i => tm.delete(i); window.setInterval = (f, ms) => (tm.set(++id, { f, at: now + ms, ev: Math.max(1, ms), a: [] }), id); window.clearInterval = i => tm.delete(i);
  window.__cost = []; window.__seed = n => { seed = n; }; window.__away = ms => { now += ms; };
  window.__tick = async (n, each) => { for (let k = 0; k < n; k++) { now += window.__ms || 1000 / 60; for (const [i, t] of [...tm].sort((a, b) => a[1].at - b[1].at)) if (t.at <= now && tm.has(i)) { if (t.ev) t.at += t.ev; else tm.delete(i); t.f(...t.a); } const l = [...raf]; raf.clear(); const t0 = real(); for (const [, f] of l) f(now); __cost.push(real() - t0); await null; await null; await null; if (each) each(); } for (const a of document.getAnimations()) { a.pause(); const e = a.effect.getComputedTiming().endTime; a.currentTime = Math.min(e === Infinity ? 1e9 : e, (a.currentTime || 0) + n * 1000 / 60); if (a.currentTime >= e) a.finish(); } return now; };
};
export async function open(url, o = {}) {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: o.w || 390, height: o.h || 844 }, deviceScaleFactor: o.dpr || 2, reducedMotion: o.calm ? 'reduce' : 'no-preference' }), errs = []; p.on('pageerror', e => errs.push(String(e.stack).slice(0, 500))); p.on('console', m => /error|warning/.test(m.type()) && errs.push(m.text()));
  await p.addInitScript(INIT); await p.goto(url + '?seed=' + (o.seed || 1984)); for (let i = 0; i < 400 && !await p.evaluate(() => !!(window.UI && window.PPL && PPL.props)); i++) await p.waitForTimeout(25); await p.evaluate(() => __tick(3)); return { b, p, errs };
}
/* straight to a scene, with the same club, the same practice and the same night every time */
export const SCENE = {
  base: `(()=>{UI.S=SIM.autoDraft(SIM.newRun('m1',0,1984));UI.S.phase='plan';UI.setYear&&0;const S=UI.S;window.__S=S;document.documentElement.style.setProperty('--club',S.club.c);for(const i in BOOK.D)S.lib[i]=1})()`,
  practice: `(()=>{const S=UI.S;S.five=SIM.bestFive(S);S.gym=2;FLOW.practice(['cone','lanes','feed','box','sprint'])})()`,
  /* one drill, on a day of its own */
  drill: id => `(()=>{const S=UI.S;S.five=SIM.bestFive(S);S.stretch=0;FLOW.practice(['${id}'])})()`,
  toNight: `(()=>{const S=UI.S;S.five=SIM.bestFive(S);const P=UI.P=SIM.practice(S,['shell','five0','spot']);UI.N=SIM.nights(S,P);S.phase='big'})()`,
  night: `FLOW.bigNight()`,
  /* a night of our own choosing: the plays in this order, whatever the dice say */
  script: list => `(()=>{const real=SIM.bigNight;SIM.bigNight=(S,P,N)=>{const B=real(S,P,N),nx=B.next,L=${JSON.stringify(list)};B.s=[96,96];B.next=(a,w,o)=>{const k=B.n,x=nx(a,w,o),q=L[k];if(q){const[kind,how,def,sys]=q;x.kind=kind;x.how=how;x.def=def||'man';x.sys=sys||x.sys;x.made=how==='made';const d=x.n;x.n=x.made?kind==='three'?3:2:0;B.s[x.us?0:1]+=x.n-d;x.s=B.s.slice();B.ot=false;if(!x.by&&how==='blocked')x.by=x.us?B.theirs[4]:B.mine[4]}return x};return B}})()`
};
