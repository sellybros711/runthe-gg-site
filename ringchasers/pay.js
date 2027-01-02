/* RING CHASERS: WHAT A DOLLAR IS, AND WHAT A MAN IS PAID. No page, no club, no save: a year, a rating and the seasons a man has played go in, dollars come out.
   Every amount in the game is in thousands of real dollars of its own season. The year is the one a season starts in, so 1984 is 1984-85.

   THE CAP is the real one (CAPS). Source: the table of caps in "NBA salary cap", en.wikipedia.org, read 2026-12-31. The bar for 2006-07 is used, where its label has a slip.
     before 1984   there was no cap. It runs back at BACK a year, the pace of the whole table, first year to last
     after 2025    it runs on at ON a year, the pace of its last twenty years. The jump years of the first decades are over
   PAY is a share of that cap, never a number of its own. So a man is as dear in 1974 as in 2060, measured in what else the money could buy.
   EVERYTHING ELSE that costs or brings money is written in units of a cap of BASE and goes through scale(year). So a gym is the same bite out of the same club in every year */
(function (root) {
const CAPS = [3600, 4233, 4945, 6164, 7232, 9802, 11871, 12500, 14000, 15175, 15964, 23000, 24363, 26900, 30000, 34000, 35500, 42500, 40271, 43840, 43870, 49500, 53135, 55630, 58680, 57700, 58044, 58044, 58044, 58679, 63065, 70000, 94143, 99093, 101869, 109140, 109140, 112414, 123655, 136021, 140588, 154647];
const FIRST = 1984, LAST = FIRST + CAPS.length - 1, BACK = Math.pow(CAPS[CAPS.length - 1] / CAPS[0], 1 / (CAPS.length - 1)), ON = Math.pow(CAPS[CAPS.length - 1] / CAPS[CAPS.length - 21], 1 / 20), BASE = 2150;
/* three figures that count, so an amount reads like one somebody would shake hands on */
const neat = v => { const a = Math.abs(v); if (a < 1) return 0; const s = Math.pow(10, Math.max(0, Math.floor(Math.log10(a)) - 2)); return Math.round(v / s) * s; };
const capOf = y => y < FIRST ? neat(CAPS[0] * Math.pow(BACK, y - FIRST)) : y > LAST ? neat(CAPS[CAPS.length - 1] * Math.pow(ON, y - LAST)) : CAPS[y - FIRST], scale = y => capOf(y) / BASE;

/* THE SHARES. least: the smallest deal there is, by seasons played. most: the largest, by seasons played. In between a man is paid for how good he is: AT of the cap at 70, and e times that for every UP points */
const AT = .045, UP = 10, least = y => y < 3 ? .01 : y < 10 ? .015 : .02, most = y => y < 7 ? .25 : y < 10 ? .3 : .35;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), worth = o => AT * Math.exp((o - 70) / UP), share = (o, y, k) => clamp(worth(o) * (k || 1), least(y), most(y));
/* A ROOKIE is paid by where he was picked and by nothing else, for ROOKIE_YRS years */
const ROOKIE_YRS = 4, rookie = k => .017 + .073 * Math.exp(-(k - 1) / 8);
/* A LONG DEAL goes up by RISE of its first year, every year. pay is always what he makes this season, up what is added each summer */
const RISE = .05, rise = pay => neat(pay * RISE), total = (pay, yrs, up) => { up = up == null ? yrs > 1 ? rise(pay) : 0 : up; return pay * yrs + up * yrs * (yrs - 1) / 2; };
const pay = (year, o, y, k) => neat(capOf(year) * share(o, y, k)), low = (year, y) => neat(capOf(year) * least(y)), top = (year, y) => neat(capOf(year) * most(y)), rookiePay = (year, k) => neat(capOf(year) * rookie(k));

/* in words: $45K, $3.6M, $140.6M, $1.2B. One way to write money, for every page */
const usd = v => { const a = Math.abs(v), f = (x, d) => String(+x.toFixed(d)); return (v < 0 ? '-' : '') + '$' + (a >= 999950 ? f(a / 1e6, 2) + 'B' : a >= 99950 ? f(a / 1e3, 1) + 'M' : a >= 9995 ? f(a / 1e3, 1) + 'M' : a >= 999.5 ? f(a / 1e3, 2) + 'M' : Math.round(a) + 'K'); };

/* A SAVE FROM BEFORE, once. Then a cap was LINE, dearer by .045 a season, and a new club was held under a part of it. Deals go by their share of the cap the club had, so nobody is over it who was not. A save does not say which of the two old caps it was made under, so it goes by the higher one: the lower only leaves more room. The bank goes by the UNIT everything else was priced in.
   Deals keep their length and do not go up. was: { pay, cash }, what to multiply by */
const OLD = { LINE: 2600, UNIT: 2150, DEAR: .045, HOLD: [.68, .85, .95] }, was = (year, n) => { const d = 1 + OLD.DEAR * (n - 1), held = Math.round(OLD.LINE * d * (OLD.HOLD[n - 1] || 1) / 10) * 10; return { pay: capOf(year) / held, cash: scale(year) / d }; };
root.PAY = { CAPS, FIRST, LAST, BACK, ON, BASE, capOf, scale, neat, AT, UP, least, most, worth, share, rookie, ROOKIE_YRS, RISE, rise, total, pay, low, top, rookiePay, usd, OLD, was };
})(typeof window !== 'undefined' ? window : globalThis);
