/* check-today-card.mjs: the Today's puzzle card on the football games' result screens.
 *
 *   node scripts/check-today-card.mjs            the checks
 *   node scripts/check-today-card.mjs --shots D  also write pictures to directory D
 *
 * arcade/todaycard.js draws one card into a slot a host page places (spec: vault
 * games/arcade/features/2026-11-19-arcade-todays-puzzle-card.md). This holds, for each host:
 * the slot is the last thing in the result screen's .next-panel, so no button moves; the card is
 * one link in the same tab with the right from=; its tap target is 44px or more; nothing opens by
 * itself (no dialog, no new element outside the slot); and a slot with a bad game or from stays
 * empty. Offline: the harness serves the repo and blocks every other host.
 */
import fs from 'fs';
import path from 'path';

import { serve, launch } from './lib/arcade-harness.mjs';

const shotsAt = process.argv.indexOf('--shots');
const SHOTS = shotsAt > 0 ? process.argv[shotsAt + 1] : null;
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });

let fails = 0;
const ok = (c, what, d) => { if (c) console.log('  ok   ' + what); else { fails++; console.log('  FAIL ' + what + (d ? '\n       ' + d : '')); } };

const HOSTS = [
  { page: '/football/', game: 'career', name: 'Career Path', from: 'football-result' },
  { page: '/cfb/', game: 'almamater', name: 'Alma Mater', from: 'cfb-result' }
];

const { srv, base } = await serve();
const browser = await launch();

for (const h of HOSTS) {
  console.log('\n' + h.page);
  for (const vp of [{ width: 390, height: 844 }, { width: 1440, height: 900 }]) {
    const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: SHOTS ? 2 : 1 });
    await ctx.route(u => !u.href.startsWith(base), r => r.abort());
    const p = await ctx.newPage();
    await p.goto(base + h.page, { waitUntil: 'load' });
    await p.waitForTimeout(800);
    // Open the result screen directly: this checks the card, not a whole draft.
    const r = await p.evaluate(() => {
      const before = document.querySelectorAll('dialog[open], [role=dialog]:not([hidden])').length;
      document.querySelectorAll('.screen.on').forEach(s => s.classList.remove('on'));
      const over = document.getElementById('s-over'); if (!over) return { err: 'no #s-over' };
      over.classList.remove('gaunt'); over.classList.add('on');
      const panel = over.querySelector('.next-panel');
      const slot = panel && panel.querySelector('[data-arcade-today]');
      const a = slot && slot.querySelector('a.rtg-today');
      const go = a && a.querySelector('.rtg-today-go');
      const kids = panel ? [...panel.children].filter(e => e.tagName !== 'SCRIPT') : [];
      const btns = panel ? [...panel.querySelectorAll('button')] : [];
      const ar = a && a.getBoundingClientRect();
      return {
        slotLast: !!slot && kids[kids.length - 1] === slot,
        belowButtons: !!ar && btns.every(b => { const r = b.getBoundingClientRect(); return !r.height || r.bottom <= ar.top + 1; }),
        href: a ? a.getAttribute('href') : null, target: a ? a.getAttribute('target') : null,
        text: a ? a.textContent.replace(/\s+/g, ' ').trim() : null,
        goH: go ? Math.round(go.getBoundingClientRect().height) : 0,
        dialogs: document.querySelectorAll('dialog[open], [role=dialog]:not([hidden])').length - before,
        cards: document.querySelectorAll('.rtg-today').length
      };
    });
    const tag = h.page + '@' + vp.width;
    ok(!r.err, tag + ': the result screen opens', r.err);
    ok(r.slotLast, tag + ': the card is the last thing in the result panel');
    ok(r.belowButtons, tag + ': it sits below every button on the screen');
    ok(r.href === '/arcade/' + h.game + '/?from=' + h.from && !r.target, tag + ': one link, same tab, ' + r.href);
    ok(r.text && r.text.includes(h.name) && /Free, no account\./.test(r.text) && !/\d/.test(r.text), tag + ': names ' + h.name + ', no number in it', r.text);
    ok(r.goH >= 44, tag + ': Play is 44px or more (' + r.goH + ')');
    ok(r.dialogs === 0 && r.cards === 1, tag + ': nothing opens by itself, one card');
    if (SHOTS) {
      const el = await p.$('#s-over .next-panel');
      if (el) await el.screenshot({ path: path.join(SHOTS, h.page.replace(/\//g, '') + '-' + vp.width + '.png') });
    }
    await ctx.close();
  }
}

// A bad slot stays empty, and the copy is what the spec says.
{
  const ctx = await browser.newContext();
  const p = await ctx.newPage();
  await p.goto(base + '/arcade/', { waitUntil: 'domcontentloaded' }).catch(() => {});
  await p.setContent('<div id="a" data-arcade-today data-game="match" data-from="x"></div>' +
    '<div id="b" data-arcade-today data-game="career" data-from="Bad From!"></div>' +
    '<div id="c" data-arcade-today data-game="almamater" data-from="cfb-result"></div>');
  await p.addScriptTag({ url: base + '/arcade/todaycard.js?v=1' });
  const r = await p.evaluate(() => ({ a: document.querySelector('#a').innerHTML, b: document.querySelector('#b').innerHTML, c: !!document.querySelector('#c a'), games: Object.keys(RTGTodayCard.games) }));
  ok(r.a === '' && r.b === '', 'a card game or a bad from leaves the slot empty');
  ok(r.c && r.games.join() === 'career,almamater', 'only the free games with no account needed: ' + r.games.join(', '));
  await ctx.close();
}

await browser.close(); srv.close();
console.log(fails ? '\n' + fails + ' failed' : '\ntoday card ok');
process.exit(fails ? 1 : 0);
