/* The Fantasy Challenge page for this week, as a guest sees it. */
export const page = '/football/fantasy/';
export async function setup(page, t) { await t.hold(6000); }
export async function snaps(page, t, snap) {
  await snap('open');
  await page.evaluate(() => window.scrollBy({ top: 800, behavior: 'instant' }));
  await t.hold(1000);
  await snap('below');
}
