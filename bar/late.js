/* Run The Pub (WHY.md) */
/* A dropped file is mostly a blip, so the first go again is almost at once. (WHY.md) */
const got = new Map(), WAITS = [250, 1500, 1500, 1500];
const again = (file, n) => import(n ? file + '&try=' + n : file).catch((e) => { console.warn('late: ' + file + ' did not load. ' + (e && e.message)); return new Promise((ok) => setTimeout(ok, WAITS[n] || 5000)).then(() => again(file, n + 1)); });
export function late(file) { if (!got.has(file)) got.set(file, again(file, 0)); return got.get(file); }
