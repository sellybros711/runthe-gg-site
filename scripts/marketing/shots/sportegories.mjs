/* Sportegories: today's letter and its eight categories, as the game shows them. */
export const page = '/arcade/';
export async function setup(page, t) { await t.hold(4000); }
export async function snaps(page, t, snap) {
  await t.tap(page.locator('#cardSpg a, a#cardSpg, a[href*="sportegories"]').first());
  await t.hold(3500);
  await snap('intro');
  // The wheel spins by itself and lands on today's letter. Wait for it to stop.
  await t.until(() => !/Round and round|SPINNING/i.test(document.body.innerText), 25000).catch(() => {});
  await t.hold(2500);
  await snap('letter');
  const go = page.locator('button:visible').filter({ hasText: /start|play|ready|begin|go/i }).first();
  if (await go.count()) { await t.tap(go, { after: 1500 }); await t.hold(2500); await snap('board'); }
}
