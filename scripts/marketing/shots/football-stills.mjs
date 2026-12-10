/* The Perfect Season: the football shot, played to the end, with a still of the roster and of the record. */
import { setup, play } from './football.mjs';
export const page = '/football/';
export { setup };
export async function snaps(page, t, snap) {
  try { await play(page, t); } catch (e) { await snap('stuck'); throw e; }
  await snap('record');
}
