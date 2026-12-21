#!/usr/bin/env node
/* The arcade floor (the hub, arcade/index.html): what each kind of player sees.
 *
 *   node scripts/check-arcade-floor.mjs
 *
 * The owner's rules for the floor (2026-12-10):
 *   - the four free games are full cabinets, with their art, for everyone;
 *   - without the Arcade Card the other eight are small tiles in the back room, and all
 *     eight are there for a guest too (a guest has a free credit on each);
 *   - a game whose free credit is spent is grey, with no colour, and says Used;
 *   - a member sees twelve full cabinets, art on every one.
 * It also holds the HUD to the counter the top bar keeps.
 */
import { serve, launch, page, FREE, GAMES, reporter } from './lib/arcade-harness.mjs';

const R = reporter();
const { srv, base } = await serve();
const browser = await launch();

const read = () => {
  const vis = [...document.querySelectorAll('#puzzles .tiles > .tile')].filter(e => getComputedStyle(e).display !== 'none');
  const one = (e) => {
    const cs = getComputedStyle(e), cap = e.querySelector('.cap'), art = cap && cap.querySelector('svg, img, canvas');
    return {
      href: e.getAttribute('href') || '', mini: e.classList.contains('mini'), locked: e.classList.contains('locked'),
      border: cs.borderTopColor, art: !!(art && art.getBoundingClientRect().width > 8 && getComputedStyle(art).display !== 'none'),
      tag: ((e.querySelector('.status') || {}).textContent || '').trim(),
      play: ((e.querySelector('.play') || {}).textContent || '').trim(),
    };
  };
  return {
    tiles: vis.map(one),
    credits: document.getElementById('flCredits').textContent,
    bar: (document.getElementById('rtbTokens') || {}).textContent || '',
    theme: document.documentElement.getAttribute('data-theme'),
    sign: !!document.querySelector('.fl-sign .fl-name'),
    wide: document.documentElement.scrollWidth > innerWidth + 1,
  };
};
const grey = (rgb) => { const m = rgb.match(/\d+/g).map(Number); return Math.max(m[0], m[1], m[2]) - Math.min(m[0], m[1], m[2]) < 24; };
const isFree = (t) => FREE.some(g => t.href.indexOf('/' + g + '/') >= 0);

for (const vp of [{ width: 390, height: 844 }, { width: 1440, height: 900 }]) {
  const at = '@' + vp.width;
  const open = async (tier, used) => {
    const { ctx, p } = await page(browser, base, { tier, vp, mobile: vp.width < 700 });
    if (used) await ctx.addInitScript(u => localStorage.setItem('rtg:trial:v1', JSON.stringify({ used: u })), used);
    await p.goto(base + '/arcade/', { waitUntil: 'load' });
    await p.waitForTimeout(1500);
    const s = await p.evaluate(read);
    await ctx.close();
    return s;
  };

  R.section('A guest' + at);
  let s = await open('guest');
  R.ok(s.sign && s.theme === 'dark', 'the sign is up and the floor is dark');
  R.ok(s.tiles.length === GAMES.length, 'all twelve games are on the floor', String(s.tiles.length));
  R.ok(s.tiles.filter(t => !t.mini).length === FREE.length && s.tiles.filter(t => !t.mini).every(t => isFree(t) && t.art),
    'the four free games are full cabinets with their art');
  R.ok(s.tiles.filter(t => t.mini).length === GAMES.length - FREE.length && s.tiles.filter(t => t.mini).every(t => !t.locked && !grey(t.border)),
    'the other eight are back room tiles, lit', JSON.stringify(s.tiles.filter(t => t.mini).map(t => [t.locked, t.border])));
  R.ok(s.tiles.filter(t => !t.mini).every(t => /^PRESS START/.test(t.play)), 'a cabinet says PRESS START');
  R.ok(!s.wide, 'nothing runs off the side');

  R.section('Signed in, three credits spent' + at);
  s = await open('free', { rankit: 1, highlow: 1, oddone: 1 });
  const spent = s.tiles.filter(t => t.locked);
  R.ok(spent.length === 3 && spent.every(t => t.mini && grey(t.border) && /^used$/i.test(t.tag)),
    'a spent credit is a grey tile that says Used', JSON.stringify(spent));
  R.ok(s.tiles.filter(t => t.mini && !t.locked).length === 5, 'the five with a credit left stay lit');
  const n = (s.bar.match(/\d+/) || [''])[0];
  R.ok(n && s.credits.replace(/\D/g, '') === n, 'the HUD counts the credits the top bar counts', s.credits + ' / ' + s.bar);

  R.section('A member' + at);
  s = await open('card');
  R.ok(s.tiles.length === GAMES.length && s.tiles.every(t => !t.mini && !t.locked && t.art),
    'twelve full cabinets, art on every one', JSON.stringify(s.tiles.filter(t => t.mini || t.locked || !t.art)));
  R.ok(/free play/i.test(s.credits), 'the HUD says free play', s.credits);
  R.ok(!s.wide, 'nothing runs off the side');
}

await browser.close(); srv.close();
if (R.fails()) { console.log('\n' + R.fails() + ' failed'); process.exit(1); }
console.log('\nthe arcade floor holds');
