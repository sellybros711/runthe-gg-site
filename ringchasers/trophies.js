/* RING CHASERS: THE TROPHIES AND THE RINGS. The owner's own art, cut to size by art.js. No league's trophy or ring is copied, no name or mark is on one, and the men on them are nobody.
   TROPHY.trophy(k, h)    a picture h pixels high and .8 of that wide, standing on its floor. k: title, fmvp, mvp, dpoy, six, mip, roy, coy or eoy
   TROPHY.real(k, h)      the same for a page: h in the page's own points, for the screen it is on. Hand it to UI.pic with a width of .8 h
   TROPHY.ring(d, z, cl)  a ring z points wide and high for a page. d: main, cup, ball, crown, net or dynasty. cl: the club whose color is in it
   TROPHY.rings(S, y)     every ring this run has won: [{ y, d, cl }], oldest first. y: a title of this very season, which may not be in the book yet
   FOR A RING NIGHT, all of them for a page, z points wide. They fill themselves in when their sheet has come, and nights() asks for it ahead of time:
   TROPHY.box('closed' or 'open', z, d, cl)   the ring box. Open with a d, that ring is in it, without one it is empty. Both are the same width, so one takes the other's place
   TROPHY.view('front' or 'side', z, cl)      the main ring on its own, straight on or turned
   TROPHY.light(z)                            the burst of light behind it */
(function () {
const A = ART, kept = {}, cv = (w, h) => PPL.cv(Math.max(1, Math.round(w)), Math.max(1, Math.round(h))), at = (sheet, n) => ART_MAP[sheet].at[n];
const keep = (key, make) => kept[key] || (kept[key] = make());
function trophy(k, h) { h = Math.max(20, Math.round(h)); return keep(k + h, () => A.later('cups', cv(h * .8, h), c => A.put(c.getContext('2d'), 'cups', k, 0, 0, c.width, c.height, { floor: 1 }))); }
const real = (k, h) => trophy(k, h * A.dpr());
/* cut ahead, one at a time while nothing else is going on, so that a show never waits for one. l: [which, how high] */
const soon = l => { const q = l.filter(([k, h]) => !kept[k + Math.max(20, Math.round(h))]), idle = window.requestIdleCallback || (f => setTimeout(f, 60)), one = () => { const n = q.shift(); if (n) { trophy(...n); idle(one); } }; A.when('cups', () => idle(one)); };

/* WHAT COLOR IS IN IT. The club's own, unless it would be lost in the metal: gold and brown on a gold ring, white and gray on a silver one. Then its second color, and then its dark one */
const SILVER = { ball: 1, net: 1 }, lost = (h, silver) => { const [r, g, b] = PPL.rgb(h), hi = Math.max(r, g, b), lo = Math.min(r, g, b), s = hi ? (hi - lo) / hi : 0; if (silver) return hi > 125 && s < .2; const hue = hi === lo ? 0 : hi === r ? 60 * ((g - b) / (hi - lo)) : hi === g ? 120 + 60 * ((b - r) / (hi - lo)) : 240 + 60 * ((r - g) / (hi - lo)); return s > .35 && hi > 95 && hue > 24 && hue < 62; };
const stone = (cl, d) => [cl.c, cl.t, cl.d].find(c => c && !lost(c, SILVER[d])) || '#1d2b4a';
const ring = (d, z, cl) => { const px = Math.round(z * A.dpr()), c = stone(cl, d); return keep(['ring', d, px, c].join(), () => A.later('rings', cv(px, px), q => A.put(q.getContext('2d'), 'rings', d, 0, 0, px, px, { club: c }))); };
/* WHICH RING FOR WHICH TITLE. The first is the main one, the third title in three years running is the dynasty (the owner's word: a three peat), and the others take turns */
const TURN = ['cup', 'crown', 'ball', 'net', 'main'], rings = (S, now) => { let n = 0; const Y = [...new Set([...S.years.filter(y => y.title).map(y => y.y), ...(now == null ? [] : [now])])].sort((a, b) => a - b); return Y.map((y, i) => ({ y, d: !i ? 'main' : Y[i - 1] === y - 1 && Y[i - 2] === y - 2 ? 'dynasty' : TURN[n++ % TURN.length], cl: S.was ? MAKER.then(S, y) : S.club })); };

/* THE BOX. Its two states share one width. A ring stands in the slot of the open one, at the place found when the owner's full box was laid over the empty one */
const SLOT = [64 / 362, 345 / 441, 235 / 362], nights = () => ['box', 'views'].map(A.load), of = (n, z) => { const q = at('box', n), w = z * A.dpr(); return cv(w, w * q[3] / q[2]); };
const box = (state, z, d, cl) => keep(['box', state, z * A.dpr(), d, d && stone(cl, d)].join(), () => A.later(d ? ['box', 'rings'] : 'box', of(state, z), c => { const g = c.getContext('2d'); A.put(g, 'box', state, 0, 0, c.width, c.height); if (!d) return; const w = c.width * SLOT[2], r = at('rings', d), h = w * r[3] / r[2]; A.put(g, 'rings', d, c.width * SLOT[0], c.height * SLOT[1] - h, w, h, { club: stone(cl, d), over: 1 }); }));
const view = (n, z, cl) => keep([n, z * A.dpr(), stone(cl, 'main')].join(), () => { const q = at('views', n), w = z * A.dpr(); return A.later('views', cv(w, w * q[3] / q[2]), c => A.put(c.getContext('2d'), 'views', n, 0, 0, c.width, c.height, { club: stone(cl, 'main') })); });
const light = z => keep('light' + z * A.dpr(), () => A.later('box', of('light', z), c => A.put(c.getContext('2d'), 'box', 'light', 0, 0, c.width, c.height)));
window.TROPHY = { trophy, real, soon, ring, rings, stone, nights, box, view, light };
})();
