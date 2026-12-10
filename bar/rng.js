/* Run The Pub: the seeded generator and the only maths the sim may use.
 *
 * DETERMINISM IS THE RULE. The same seed, config and command log give the
 * same night in Node and in every browser, so a later phase can have the
 * server replay a filed night. JavaScript engines may disagree in the last
 * bit of Math.sin, Math.log, Math.pow and friends, so the sim uses only
 * + - * / and Math.sqrt. test/sim.test.mjs reads the sim's source and fails
 * on a forbidden call. The generator's whole state is one integer, kept in
 * the night's state. */
export function rngNext(S) {
  let t = (S.rng = (S.rng + 0x6D2B79F5) | 0);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
export const rngRange = (S, lo, hi) => lo + (hi - lo) * rngNext(S);
export const rngInt = (S, lo, hi) => lo + Math.floor(rngNext(S) * (hi - lo + 1));
export function mixSeed(a, b) {
  let h = (a | 0) ^ Math.imul((b | 0) + 0x9E3779B9, 0x85EBCA6B);
  h = Math.imul(h ^ (h >>> 16), 0x45D9F3B);
  h = Math.imul(h ^ (h >>> 16), 0x45D9F3B);
  return (h ^ (h >>> 16)) | 0;
}
export const dist = (ax, ay, bx, by) => Math.sqrt((ax - bx) * (ax - bx) + (ay - by) * (ay - by));
export const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
/* FNV-1a over a string, as 8 hex digits: the checksum of a night's result. */
export function checksum(str) {
  let h = 0x811C9DC5 | 0;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return ('0000000' + (h >>> 0).toString(16)).slice(-8);
}
