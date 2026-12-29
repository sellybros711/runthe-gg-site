/* TEST LOOKS ONLY. The real ones come from looks.js, which another hand is making: function look(playerId, season).
   This file is not in index.html. The tools load it to try the rig, and no sample here is meant to be any real man. */
window.LOOKS_STUB = [
  { num: 1, h: 63, w: 136, tone: 3, hair: 'fade', hairColor: 'black', beard: 'none', gear: [] }, { num: 91, h: 91, w: 225, tone: 4, hair: 'buzz', hairColor: 'black', beard: 'none', gear: ['kneepads'] },
  { num: 0, h: 75, w: 200, tone: 2, hair: 'braids', hairColor: 'black', beard: 'goatee', gear: ['headband', 'sleeve'] }, { num: 13, h: 77, w: 220, tone: 2, hair: 'mohawk', hairColor: 'black', beard: 'big', gear: [] },
  { num: 34, h: 85, w: 325, tone: 3, hair: 'bald', hairColor: null, beard: 'stubble', gear: ['sweatbands'] }, { num: 8, h: 81, w: 235, tone: 0, hair: 'short', hairColor: 'blond', beard: 'none', gear: ['highsocks'] },
  { num: 44, h: 78, w: 210, tone: 4, hair: 'bigafro', hairColor: 'black', beard: 'mustache', gear: ['headband', 'highsocks', 'sweatbands'] }, { num: 50, h: 84, w: 250, tone: 1, hair: 'long', hairColor: 'brown', beard: 'full', gear: ['headband'] },
  { num: 26, h: 80, w: 220, tone: 1, hair: 'receding', hairColor: 'red', beard: 'mustache', gear: ['glasses'] }, { num: 33, h: 86, w: 245, tone: 3, hair: 'receding', hairColor: 'black', beard: 'none', gear: ['goggles'] },
  { num: 5, h: 79, w: 215, tone: 3, hair: 'locs', hairColor: 'black', beard: 'full', gear: ['kneepads'] }, { num: 12, h: 76, w: 190, tone: 4, hair: 'flat', hairColor: 'black', beard: 'none', gear: ['mask'] },
  { num: null, h: null, w: null, tone: null, hair: null, hairColor: null, beard: null, gear: [] }
];
/* hand a test look to every man, by his id: for looking at the rig on a floor, never for a real page */
if (window.PPL) PPL.sample = m => { let h = 0; for (const c of String(m.i)) h = h * 31 + c.charCodeAt(0) | 0; return LOOKS_STUB[Math.abs(h) % 12]; };
