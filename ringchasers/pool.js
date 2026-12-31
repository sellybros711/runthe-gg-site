/* RING CHASERS: THE CLUBS THAT ARE READY. Twenty four to take over, and which three are on the first page. Each is a record as the club maker makes it (club-maker.js), so a club from here is yours to change like one you made.
   POOL.ALL        all of them, made
   POOL.now()      the three that are up. POOL.next() deals three others
   A pack of cards: nobody comes back before everybody was up, no two of the three are the same color, and the three that were up last time are never among the next. The pack is kept on this phone (rtr_deal), so another visit goes on where the last one ended.
   With ?seed= in the address the first three come from the seed, and nothing is kept: the same address is the same page.
   The Herons, the Foxes and the Owls are in sim.js (CLUBS). Old saves and the tools have them. They are not dealt */
(function (root) {
const M = root.MAKER || require('./club-maker.js');
/* city, name, main color, second, emblem, extra, arena. No real place, no real club, and nothing cute */
const ALL = [
  ['Harrow Junction', 'Ghost Freight', 'black', 'gold', 'train', 'speed', 'The Roundhouse'],
  ['Gull Harbor', 'Undertow', 'teal', 'silver', 'shark', 'none', 'Tidewall Arena'],
  ['Sparrow Falls', 'High Voltage', 'navy', 'gold', 'bolt', 'none', 'The Powerhouse'],
  ['Raven Sound', 'Longships', 'navy', 'silver', 'viking', 'none', 'Stormhall'],
  ['Saltbox Cove', 'Smugglers', 'black', 'red', 'pirate', 'xbolts', 'The Customs House'],
  ['Marble Heights', 'Juggernauts', 'maroon', 'silver', 'robot', 'none', 'Quarry Dome'],
  ['Tinder Flats', 'Afterburners', 'orange', 'navy', 'rocket', 'speed', 'Hangar Nine'],
  ['Quill Mesa', 'Zero Gravity', 'indigo', 'sky', 'astro', 'stars', 'The Observatory'],
  ['Ember Springs', 'Firewalkers', 'red', 'gold', 'ghost', 'none', 'The Furnace'],
  ['Cinder Bluff', 'Backdraft', 'rust', 'white', 'flame', 'none', 'Engine House Hall'],
  ['Marrow Hills', 'Kingmakers', 'plum', 'gold', 'crown', 'laurels', 'Coronation Hall'],
  ['Pewter Mills', 'Ironclads', 'silver', 'red', 'knight', 'none', 'The Foundry'],
  ['Umber Hill', 'Nightfall', 'purple', 'black', 'panther', 'none', 'Blackout Arena'],
  ['Kettle Mills', 'Night Shift', 'brown', 'orange', 'miner', 'none', 'Shaft Number Six'],
  ['Cedar Notch', 'Crosscuts', 'green', 'white', 'lumber', 'none', 'The Sawmill'],
  ['Sorrel Springs', 'Outriders', 'rust', 'sky', 'horse', 'none', 'Longrider Hall'],
  ['Cypress Landing', 'Swamplords', 'green', 'gold', 'gator', 'none', 'The Backwater'],
  ['Tallow Bay', 'Bruisers', 'royal', 'orange', 'bear', 'none', 'Dockside Garden'],
  ['Bramble Hollow', 'Wild Hunt', 'forest', 'gold', 'stag', 'laurels', 'Moonrise Hall'],
  ['Fathom Bay', 'Leviathans', 'teal', 'rose', 'octopus', 'none', 'The Deep'],
  ['Lantern Point', 'Stormwatch', 'sky', 'gold', 'light', 'none', 'Breakwater Arena'],
  ['Slate Lake', 'Black Ice', 'black', 'sky', 'snow', 'none', 'The Cold House'],
  ['Anvil Crossing', 'Steeldrivers', 'silver', 'orange', 'hammer', 'none', 'Railyard Garden'],
  ['Winter Hollow', 'Frostfangs', 'royal', 'silver', 'wolf', 'none', 'Longnight Arena']
].map(([city, name, m, s, em, ex, arena]) => M.make({ city, name, m, s, em, ex, tx: 'none', arena }));
const KEY = 'rtr_deal', is = cl => !!cl && ALL.findIndex(c => c.city === cl.city && c.name === cl.name) >= 0, keep = root.KEEP, sown = () => { const q = root.location && new URLSearchParams(root.location.search).get('seed'); if (q == null) return null; let a = 7; for (const c of q) a = Math.imul(a ^ c.charCodeAt(0), 16777619) >>> 0; return () => { a = Math.imul(a ^ a >>> 15, 2246822519) + 0x6D2B79F5 >>> 0; return ((a ^ a >>> 13) >>> 0) / 4294967296; }; };
const mix = (l, r) => { l = l.slice(); for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };
/* three off the pack. pack: who was not up yet, last: who was up last */
function deal(o, r) {
  let pack = (Array.isArray(o.pack) ? o.pack : []).filter((k, i, l) => ALL[k] && l.indexOf(k) === i); const last = (Array.isArray(o.last) ? o.last : []).filter(k => ALL[k]), up = [];
  for (let t = 0; up.length < 3; t++) { let i = pack.findIndex(k => !up.includes(k) && !last.includes(k) && (t > 8 || !up.some(q => ALL[q].m === ALL[k].m))); if (i < 0) { pack = pack.concat(mix(ALL.map((_, k) => k).filter(k => !pack.includes(k) && !last.includes(k) && !up.includes(k)), r)); i = pack.findIndex(k => !up.includes(k) && !last.includes(k) && (t > 2 || !up.some(q => ALL[q].m === ALL[k].m))); } if (i >= 0) up.push(pack.splice(i, 1)[0]); }
  return { pack, last: up };
}
let on = null, r = Math.random, fixed = false;
const next = () => { on = deal(on || (fixed ? {} : keep && keep.get(KEY) || {}), r); if (keep && !fixed) keep.set(KEY, on); return now(); }, now = () => { if (!on) { const s = sown(); if (s) { r = s; fixed = true; } return next(); } return on.last.map(k => ALL[k]); };
const POOL = root.POOL = { ALL, is, deal, now, next }; if (typeof module !== 'undefined') module.exports = POOL;
})(typeof window !== 'undefined' ? window : globalThis);
