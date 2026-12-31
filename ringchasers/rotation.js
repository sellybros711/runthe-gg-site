/* RING CHASERS: WHO CAN PLAY WHERE, WHO IS IN THE TEN, AND HOW MUCH. No page in here: it runs in node too. sim.js asks it for every lineup, yours and theirs, and game.js for who is on the floor.
   A MAN PLAYS ONLY WHERE HE IS LISTED (m.p first, then m.also, out of DRAFT.places). His main position costs nothing, the second and the third a little (DROP). Anywhere else is an EMERGENCY: only when nobody healthy is left who can play there, and it costs a lot (LOST).
   TEN MEN: five starters by position (S.five), two backup guards, two backup forwards and a backup big (S.sub: what you chose. Anything left open is filled by itself, so nobody is ever missing). The rest of the roster does not play.
   MINUTES (m.mn): -1 light, 0 normal, 1 full, and nothing at all is auto: normal, and light when he is worn out. Light minutes cost the team a little, because somebody on the bench plays them, and give him his energy back. */
(function (root) {
const POS = ['PG', 'SG', 'SF', 'PF', 'C'], DROP = [0, 2, 4], LOST = [0, 8, 12, 16, 18];
const rank = (m, k) => { if (m.p === POS[k]) return 0; const j = (m.also || []).indexOf(POS[k]); return j < 0 ? -1 : j + 1; }, legal = (m, k) => rank(m, k) >= 0;
/* how far a spot is from the nearest one he is listed at. 0: he is listed there */
const far = (m, k) => { let d = Math.abs(POS.indexOf(m.p) - k); for (const p of m.also || []) d = Math.min(d, Math.abs(POS.indexOf(p) - k)); return d; };
const off = (m, k) => { const r = rank(m, k); return r < 0 ? LOST[far(m, k)] : DROP[Math.min(2, r)]; };
/* THE BENCH. A backup big is a center first. A power forward can be one, for a little more */
const GROUPS = [{ k: 'G', n: 'Guard', at: [0, 1] }, { k: 'F', n: 'Forward', at: [2, 3] }, { k: 'B', n: 'Big', at: [4, 3], more: [0, 2] }], BENCH = [0, 0, 1, 1, 2], ROOM = [2, 2, 1], TEN = 10;
const fits = (m, g) => GROUPS[g].at.some(k => legal(m, k)), offIn = (m, g) => { const G = GROUPS[g], ok = fits(m, g); let v = 99; G.at.forEach((k, j) => { if (!ok || legal(m, k)) v = Math.min(v, off(m, k) + (G.more ? G.more[j] : 0)); }); return v; };

/* MINUTES. SHARE: how much of a normal night he plays. EASE: what tired legs still cost a man who only plays light minutes */
const WORN = 50, TIRED = 62, SHARE = { '-1': .78, 0: 1, 1: 1.14 }, EASE = .4, NAMES = { '-1': 'Light', 0: 'Normal', 1: 'Full' }, level = m => m.mn == null ? m.en < WORN ? -1 : 0 : m.mn;
/* A CLUB'S STRENGTH. f: the five, b: the five behind them, each [rating, minutes]. The best of the five count most (WT). What a man on light minutes leaves goes to the bench. The same sum for you and for them */
const WT = [1.4, 1.15, 1, .8, .65], BW = [.3, .25, .2, .17, .13], NOBODY = 60, sumB = 1.05, ALL = 6.05, down = (a, b) => b[0] - a[0];
function blend(f, b) { f = f.slice().sort(down); b = b.slice().sort(down); let t = 0, spare = sumB, w = 0, u = 0; for (let k = 0; k < 5; k++) { const q = f[k] || [NOBODY, 0], s = SHARE[q[1]]; t += WT[k] * s * q[0]; spare += WT[k] * (1 - s); } for (let k = 0; k < 5; k++) { const q = b[k] || [NOBODY, 0], s = BW[k] * SHARE[q[1]]; w += s; u += s * q[0]; } return (t + spare * u / w) / ALL; }

/* THE BEST FIVE OFF THE BENCH, out of these men, by what each is worth to each group. val(m, g): his number there. room: how many places are open. Hands back [guards, forwards, bigs]. Exact: every way to share the places is looked at.
   A place nobody listed can take is an emergency, and goes to the best who is left */
function share(men, val, room) {
  const [G, F, B] = room, W = G + 1, H = F + 1, n = W * H * (B + 1); let best = new Array(n).fill(-1), way = new Array(n).fill(null); best[0] = 0;
  for (const m of men) { const v = [0, 1, 2].map(g => fits(m, g) ? val(m, g) : 0); if (!v[0] && !v[1] && !v[2]) continue; for (let i = n - 1; i >= 0; i--) { const g = i % W, f = (i / W | 0) % H, b = i / (W * H) | 0; let top = best[i], w = null; if (g && v[0] && best[i - 1] >= 0 && best[i - 1] + v[0] > top) { top = best[i - 1] + v[0]; w = [m, 0, way[i - 1]]; } if (f && v[1] && best[i - W] >= 0 && best[i - W] + v[1] > top) { top = best[i - W] + v[1]; w = [m, 1, way[i - W]]; } if (b && v[2] && best[i - W * H] >= 0 && best[i - W * H] + v[2] > top) { top = best[i - W * H] + v[2]; w = [m, 2, way[i - W * H]]; } if (w) { best[i] = top; way[i] = w; } } }
  let at = 0; for (let i = 1; i < n; i++) if (best[i] > best[at]) at = i; const out = [[], [], []], used = new Set(); for (let w = way[at]; w; w = w[2]) { out[w[1]].push(w[0]); used.add(w[0]); }
  const left = men.filter(m => !used.has(m)); room.forEach((r, g) => { while (out[g].length < r && left.length) { let k = 0; for (let i = 1; i < left.length; i++) if (val(left[i], g) > val(left[k], g)) k = i; out[g].push(left.splice(k, 1)[0]); } out[g].sort((a, b) => val(b, g) - val(a, g)); }); return out;
}
/* the best five by position out of these men, by val(m, k), for a club that is not yours and for a hand that only wants to know what a roster is worth. Nobody stands where he is not listed unless nobody else is left for it */
function seats(men, val) {
  const N = 32; let best = new Array(N).fill(-1e9), way = new Array(N).fill(null); best[0] = 0;
  for (const m of men) for (let i = N - 1; i > 0; i--) for (let k = 0; k < 5; k++) { const j = i & ~(1 << k); if (j === i || best[j] < -1e8) continue; const v = best[j] + val(m, k) - (legal(m, k) ? 0 : 1000); if (v > best[i]) { best[i] = v; way[i] = [m, k, way[j]]; } }
  const out = [null, null, null, null, null]; for (let w = way[N - 1]; w; w = w[2]) out[w[1]] = w[0]; return out;
}
/* ten men by their ratings alone: { five, sub } */
const ten = (men, o) => { o = o || (m => m.o); const five = seats(men, (m, k) => o(m) - off(m, k)), rest = men.filter(m => !five.includes(m)); return { five, sub: share(rest, (m, g) => o(m) - offIn(m, g), ROOM).flat() }; };

/* ENERGY. What a stretch takes out of a man, or gives him, before the drills. toll: what it takes out of a starter on normal minutes. care: what a trainer gives everybody. Legs come back a little by themselves (BACK of what is gone) */
const ON = { '-1': 22, 0: -4, 1: -20 }, OFF = { '-1': 34, 0: 26, 1: 18 }, OUT = 36, BACK = .35;
const drain = (en, place, lv, toll, care) => (place === 'five' ? ON[lv] - toll : place === 'sub' ? OFF[lv] - toll : OUT - toll) + BACK * (100 - en) + care;
/* the chance to get hurt goes with the minutes too */
const RISK = { '-1': .6, 0: 1, 1: 1.35 }, RISK_SUB = .4;
/* THE CHEAP WAYS BACK. night: he sits out the easiest game of the stretch. light: he skips the drills, and learns nothing. rub: the trainer works on him, for money, one man a stretch for each of his levels */
const EASY = { night: 14, light: 8, rub: 16, cost: 25 };

/* WHO SITS WHEN, for the floor. A half has four parts of six minutes. Starters begin and end it, and rest in between: normal minutes twice, light four times, full once. Windows 1, 2, 5 and 6 (game.js counts them) */
const RESTS = [[1, 5], [2, 6], [2, 6], [1, 5], [2, 5]], WINDOWS = [1, 2, 5, 6], sits = (k, lv, h) => lv < 0 ? WINDOWS.includes(h) : lv > 0 ? RESTS[k][0] === h : RESTS[k].includes(h);

root.ROTA = { POS, DROP, LOST, rank, legal, far, off, GROUPS, BENCH, ROOM, TEN, fits, offIn, WORN, TIRED, SHARE, EASE, NAMES, level, blend, NOBODY, share, seats, ten, drain, RISK, RISK_SUB, EASY, WINDOWS, sits };
})(typeof window !== 'undefined' ? window : globalThis);
