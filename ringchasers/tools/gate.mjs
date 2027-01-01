/* A PAGE THAT CAN BE HELD STILL, for the checks that look at a run while it plays on by itself. Put it in before the page loads: page.addInitScript(GATE).
     __stop = 1    nothing of the page runs on: every timer and frame that comes due waits. What is read then is one moment, however slow the machine is
     __go()        and on from there
     __leave(n)    he puts the app away, or looks at another tab: no frames, the page is told, and the timers run on. That is what a phone does for a while, and what a tab in the back does for good. n: they run n times as fast, so ten minutes away take three seconds
     __back()      he looks at it again
   kill, as text: nothing is saved any more, as when a phone ends the app */
export const GATE = `(() => { const T = window.setTimeout.bind(window), I = window.setInterval.bind(window), R = window.requestAnimationFrame.bind(window), due = [], fr = []; window.__stop = 0; window.__away = 0; let fast = 1;
  window.setTimeout = (f, ms, ...a) => T(() => { if (window.__stop) due.push(() => f(...a)); else f(...a); }, (ms || 0) / fast); window.setInterval = (f, ms, ...a) => I(() => { if (!window.__stop) f(...a); }, ms);
  const frame = f => R(t => { if (window.__stop || window.__away) fr.push(f); else f(t); }); window.requestAnimationFrame = frame; const on = () => { if (!window.__stop && !window.__away) fr.splice(0).forEach(frame); };
  window.__go = () => { window.__stop = 0; due.splice(0).forEach(f => T(f, 0)); on(); }; const tell = v => { window.__away = v; for (const [k, a, z] of [['visibilityState', 'hidden', 'visible'], ['hidden', true, false]]) Object.defineProperty(document, k, { configurable: true, get: () => window.__away ? a : z }); document.dispatchEvent(new Event('visibilitychange')); };
  window.__leave = n => { fast = n || 1; tell(1); }; window.__back = () => { fast = 1; tell(0); on(); }; })()`;
export const KILL = `(() => { Storage.prototype.setItem = () => {}; Storage.prototype.removeItem = () => {}; })()`;
