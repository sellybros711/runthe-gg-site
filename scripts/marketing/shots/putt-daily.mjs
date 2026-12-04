/* Putt Putt Tour's Daily Hole. The link opens straight into it. */
export const page = '/golf/?putt=daily';
export async function setup(page, t) { await t.hold(9000); }
export async function snaps(page, t, snap) { await snap('hole'); }
