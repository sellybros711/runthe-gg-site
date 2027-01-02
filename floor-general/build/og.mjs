/* The link preview, og.png: a real play held at the decision, with the name over it.
 *   node floor-general/build/og.mjs     then bump og.png's ?v= in index.html */
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url), HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.join(HERE, '..', '..');
const pw = (() => { try { return require('playwright'); } catch (e) { return createRequire('/opt/node22/lib/node_modules/')('playwright'); } })();
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const b = await pw.chromium.launch(), p = await b.newPage({ viewport: { width: 1200, height: 630 } });
await p.route('**/*', (r) => { const u = new URL(r.request().url()); let f = path.join(ROOT, u.pathname); if (f.endsWith('/')) f += 'index.html'; if (u.hostname !== 'local.test' || !fs.existsSync(f)) return r.abort(); return r.fulfill({ contentType: TYPES[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) }); });
await p.goto('http://local.test/floor-general/'); await p.waitForSelector('[data-go]');
await p.evaluate(() => {
  const app = document.getElementById('app'); app.innerHTML = '<div id="c" style="position:absolute;left:300px;top:-150px;width:960px;height:860px"></div>'
    + '<div style="position:absolute;inset:0;z-index:50;background:linear-gradient(90deg,#05070d 30%,rgba(5,7,13,.72) 48%,rgba(5,7,13,0) 70%)"></div>'
    + '<div style="position:absolute;z-index:51;left:64px;top:150px;font:400 66px/1.3 var(--pixel);color:#fff;text-shadow:5px 5px 0 #05070d">FLOOR<br>GENERAL</div>'
    + '<div style="position:absolute;z-index:51;left:66px;top:346px;font:700 34px/1.35 var(--body);color:#cdd6f4">Five plays a day.<br>What\'s your basketball IQ?</div>'
    + '<div style="position:absolute;z-index:51;left:66px;top:474px;font:400 18px/1 var(--pixel);color:#05070d;background:#ffd166;padding:16px 18px;box-shadow:inset 0 -5px 0 0 #c99a2e">runthe.gg</div>';
  const s = document.createElement('style'); s.textContent = '.ps-hud,.ps-pad,.ps-call,.ps-fbk,.ps-tag,.ps:before{display:none!important}'; document.head.appendChild(s);
  window.L = FG_COURT.play(document.getElementById('c'), FG.specFor(FG.byId('pnr_hedge'), 20811, { flip: 1, think: 999 }), FG_COURT.kits(20811), '', () => {});
});
await p.waitForFunction(() => window.L.st.phase === 'read' && window.L.st.readT > 2, null, { timeout: 60000 });
await p.screenshot({ path: path.join(HERE, '..', 'og.png') });
await b.close();
