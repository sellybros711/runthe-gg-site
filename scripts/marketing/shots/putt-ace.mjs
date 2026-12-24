/* Putt Putt Tour, hole 1 of the Tour, as a guest: the hole, a pull back, the putt, the ball drops.
   The putt is the hole's own recorded route (golf/putt/routes.json, main:1), so the ball goes where the
   solver proved it holes. The finger shows the pull back a player makes; the route sets the exact aim and
   power at the moment of release, the way a steady hand would. */
import fs from 'node:fs';
export const page = '/golf/';
export const seconds = 30;
const ROUTE = JSON.parse(fs.readFileSync(new URL('../../../golf/putt/routes.json', import.meta.url), 'utf8'))['main:1'];

/* Off camera: the First Tee's Play button, the trail's welcome (skipped), Play hole 1. */
export async function setup(page, t) {
  await t.hold(6000);
  await t.tap(page.locator('button:visible, [role=button]:visible, a:visible').filter({ hasText: /Hole 1/ }).first());
  await t.hold(2500);
  for (let i = 0; i < 6; i++) {
    const skip = page.getByText('Skip', { exact: true });
    if (await skip.count() && await skip.first().isVisible()) { await skip.first().click(); await t.hold(600); } else break;
  }
  await t.tap(page.locator('button:visible').filter({ hasText: /PLAY HOLE 1\b/i }).first());
  await t.until(() => { const S = window.RTT_PUTT && window.RTT_PUTT._state(); return S && S.play && S.play.state === 'aim'; }, 30000);
  await t.hold(2500);
}

export async function play(page, t) {
  await t.hold(1500);
  for (const [ang, ft] of ROUTE) {
    await t.until(() => window.RTT_PUTT._state().play.state === 'aim', 20000);
    const vw = page.viewportSize(), x = vw.width / 2, y = vw.height * 0.62;
    await page.mouse.move(x, y); await page.mouse.down();
    for (let i = 1; i <= 16; i++) { await page.mouse.move(x, y + i * 7); await t.hold(40); }
    await t.hold(350);
    await page.evaluate(([a, f]) => {
      const P = window.RTT_PUTT._state().play;
      if (P.C.kind === 'real') P.target = [P.ball[0] + Math.cos(a) * 8, P.ball[1] + Math.sin(a) * 8];
      window.RTT_PUTT._putt(a, f);
    }, [ang, ft]);
    await page.mouse.up();
    await t.until(() => window.RTT_PUTT._state().play.state !== 'roll', 20000);
  }
  await t.hold(3500);
}
export async function snaps(page, t, snap) {
  try { await play(page, t); await snap('end'); } catch (e) {
    await snap('stuck');
    console.log('stuck:', await page.evaluate(() => { const S = window.RTT_PUTT && window.RTT_PUTT._state(); return JSON.stringify({ screen: S && S.screen, state: S && S.play && S.play.state }); }));
  }
}
