/* Run The Tour's First Tee in its winter look (Season 3, Dec 4 to Feb 1). Pass --date 2026-12-05T18:00:00Z. */
export const page = '/golf/';
export async function setup(page, t) { await t.hold(6000); }
export async function snaps(page, t, snap) {
  await snap('home');
  await page.evaluate(() => window.scrollBy({ top: 700, behavior: 'instant' }));
  await t.hold(800);
  await snap('home2');
}
