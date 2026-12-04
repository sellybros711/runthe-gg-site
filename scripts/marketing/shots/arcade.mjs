/* The Arcade hub: today's four free games, the day number. */
export const page = '/arcade/';
export async function setup(page, t) { await t.hold(4000); }
export async function snaps(page, t, snap) { await snap('hub'); }
