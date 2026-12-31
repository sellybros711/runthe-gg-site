/* Run The Pub: a script the page asks for once it is up. `late('./x.js?v=N')` gives the module, however many tries it takes.
 *
 * A BROWSER REMEMBERS A MODULE THAT FAILED TO LOAD. Asked for again by the same address, many never go back to the network: the first answer
 * stands for as long as the page is open. So each new try goes by a new address (`&try=1`), which is the same file to the server. A module's own
 * `import` lines cannot do that, so a late file gets another late file through here as well (`await late(...)` at its top), never with
 * `import ... from`. What the page already has (sim.js, room.js) is imported as usual. `bar/test/start.test.mjs` holds both.
 *
 * It is asked for once: everyone who wants the same file gets the same module. */
/* A dropped file is mostly a blip, so the first go again is almost at once. After that it gives the network time (ms) */
const got = new Map(), WAITS = [250, 1500, 1500, 1500];
const again = (file, n) => import(n ? file + '&try=' + n : file).catch((e) => { console.warn('late: ' + file + ' did not load. ' + (e && e.message)); return new Promise((ok) => setTimeout(ok, WAITS[n] || 5000)).then(() => again(file, n + 1)); });
export function late(file) { if (!got.has(file)) got.set(file, again(file, 0)); return got.get(file); }
