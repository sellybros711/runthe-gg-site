import { serve, launch, page } from './lib/arcade-harness.mjs';
const { srv, base } = await serve(); const browser = await launch();
for (const tier of ['free','card']) {
const { ctx, p } = await page(browser, base, { tier, mobile: false, vp: { width: 1280, height: 900 } });
await ctx.addInitScript(() => { window.__log = []; const t0 = performance.now();
  const snap = (why) => { const t = document.querySelector('#puzzles .tiles'); if (!t) return; window.__log.push([Math.round(performance.now()-t0), why, Math.round(t.getBoundingClientRect().height), document.body.classList.contains('rtg-sticky-on'), [...t.children].filter(e=>e.style.marginTop).length, (document.querySelector('.fl-gap.on')?'gap':'')]); };
  new MutationObserver(() => snap('mut')).observe(document, { subtree: true, attributes: true, childList: true, attributeFilter: ['class','style','hidden'] });
  addEventListener('rtg-sticky', () => snap('rtg-sticky'));
});
await p.goto(base + '/arcade/', { waitUntil: 'load' }); await new Promise(r => setTimeout(r, 2500));
const log = await p.evaluate(() => window.__log);
let last = ''; console.log('==', tier); for (const l of log) { const k = l.slice(2).join(','); if (k !== last || l[1]==='rtg-sticky') console.log(' ', l.join(' ')); last = k; }
await ctx.close(); }
await browser.close(); srv.close();
