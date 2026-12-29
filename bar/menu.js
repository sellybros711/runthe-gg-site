/* Run The Pub: THE MENU ITSELF, as it hangs in the pub (the owner, 2026-12-25: "a legit interactive stylized menu where you can adjust the things you
 * sell plus their prices"). A dive, a sports bar and a party spot chalk theirs up. A pub, a lounge, a wine bar and a cocktail bar print a card and keep it
 * in leather. Its own file because nobody reads it in the first seconds: it comes with the Staff page. `lent` is the night (never kept) and the page's helpers.
 *
 * It sends commands and draws what they did, no more. Every rule about a price is in sim.js, every number in config.js. */
import { menuOf, lineOpen, needsOf, unlockInfo, vibeProfile, markRange, markAll, famOf, platesOf, biteOf, nameOk, cleanName, command, cashNow, played } from './sim.js?v=129';

/* ---------------------------------------------------------------- the chalk hand: every letter is a few strokes, so it can be written again before your eyes.
   Ten units is a capital. [width, path] */
const LETTERS = `A7 M0 10L3.2 0L6.7 10M1.2 6.7L5.6 6.3|B6 M.4 0V10M.2.2C5.4-.8 6 4 .8 4.8C7.6 4.2 7.2 10 0 9.9|C6.2 M6 1.7C3.6-1.4 0 1.4.2 5.2C.4 10 4 11 6.2 8.2|D6.4 M.5 0V10M0 .2C8-.6 8.4 9.8 0 9.9
E5.4 M5.2.1L.5.2V10L5.4 9.7M.5 5L4.4 4.7|F5 M5.2 0L.5.2V10M.5 5L4.2 4.7|G6.6 M6 1.6C3.4-1.4 0 1.4.2 5.2C.4 10.2 5.4 11 6.2 8V5.6L3.6 5.8|H6.4 M.5 0V10M6 0V10M.4 5.2L6 4.8|I1.2 M.6 0V10
J4.6 M4.4 0V7.4C4.2 10.9.6 10.6 0 8|K6 M.4 0V10M5.6 0L.6 5.6L6 10|L5 M.5 0V9.9L5.1 9.7|M8 M0 10L1 0L4 6.6L7 0L8 10|N6.4 M.4 10V0L6 10V0|O6.8 M3.6 0C-1.1.2-1 10 3.4 10C8 10 7.8 0 3.2.1|P5.8 M.4 10V0C7.2-.8 7.2 6 .6 5.6
Q7 M3.6 0C-1.1.2-1 10 3.4 10C8 10 7.8 0 3.2.1M4.4 7.2L7.2 10.8|R6 M.4 10V0C7-.8 7.2 5.6.6 5.4M2.6 5.5L6 10|S5.8 M5.4 1.4C3.6-.9.2 0 .4 2.6C.6 5.4 5.8 4.6 5.7 7.5C5.6 10.6 1.4 10.8 0 8.4|T6.4 M0 .3L6.4 0M3.2.2V10
U6.4 M.4 0V6.6C.4 11.2 6 11.2 6 6.6V0|V6.4 M0 0L3.2 10L6.4 0|W8.8 M0 0L2.2 10L4.4 3L6.8 10L8.8 0|X6 M0 0L6 10M6 0L0 10|Y6.2 M0 0L3.1 5M6.2 0L2.6 10|Z6 M.2.2L5.8 0L0 9.9L6 9.7
a5.6 M5 4.8C2.6 2.8.2 5 .3 7.3C.4 10.6 4 10.6 5 7.6M5 4.2V8.6C5 9.6 5.3 10 5.9 9.8|b5.5 M.5 0V10M.5 6.6C2 3.2 5.6 3.8 5.5 7C5.4 10.4 1.6 10.8.5 8.4|c4.8 M4.8 5.2C3 3.2.2 4.6.3 7.2C.4 10.2 3.4 10.8 5 8.9|d5.3 M5 0V10M5 6.4C3.8 3.4.2 4 .3 7.2C.4 10.6 4.2 10.6 5 8
e5 M.4 7.2L5 6.7C4.8 3.2.4 3.4.3 7C.3 10.4 3.6 10.8 5 9|f3.8 M4.4.8C2.6-.6 1.6.6 1.6 2.6V10M0 4.4L3.8 4.2|g5.3 M5 4.6C2.6 2.8.2 4.8.3 7C.4 10 4.2 10 5 7.2M5 4.2V10.6C5 13.4 1.6 13.6.4 12|h5.3 M.5 0V10M.5 6.6C1.8 3.6 5 3.6 5 6.4V10|i1.1 M.6 4.2V10M.6 1.5V1.9
j2.3 M2 4.2V11C2 13 .6 13.2-.4 12.6M2 1.5V1.9|k4.7 M.5 0V10M4.4 4.2L.6 7.4L4.8 10|l1.1 M.6 0V10|m7.8 M.5 10V4.2M.5 6.2C1.6 3.6 4 3.6 4 6.2V10M4 6.2C5.1 3.6 7.5 3.6 7.5 6.2V10|n5.3 M.5 10V4.2M.5 6.4C1.8 3.6 5 3.6 5 6.4V10|o5.6 M3 4C-.6 3.9-.6 10 2.8 10C6.2 10 6.2 4 2.6 4.1
p5.5 M.5 4.2V13M.5 6.4C1.8 3.4 5.6 3.8 5.5 7C5.4 10.4 1.6 10.8.5 8.2|q5.3 M5 4.6C2.6 2.8.2 4.8.3 7C.4 10 4.2 10 5 7.2M5 4.2V13|r3.6 M.5 4.2V10M.5 6.6C1 4.6 2.4 3.8 3.8 4.4|s4.5 M4.2 5C2.8 3.6.6 3.9.6 5.5C.6 7.3 4.5 6.7 4.5 8.5C4.4 10.4 1.4 10.5.2 9|t4 M1.8 1.6V8.4C1.8 10 3 10.3 4.2 9.6M0 4.3L3.8 4.1
u5.3 M.5 4.2V7.6C.5 10.8 4.6 10.6 5 7.6V4.2M5 7V10|v5 M0 4.2L2.5 10L5 4.2|w7.4 M0 4.2L1.8 10L3.7 5.4L5.6 10L7.4 4.2|x4.6 M0 4.2L4.6 10M4.6 4.2L0 10|y5 M.2 4.2L2.7 9.4M5 4.2L1.6 13|z4.8 M.2 4.4L4.6 4.2L0 10L4.8 9.8
05.8 M3.2 0C-.9.2-.8 10 2.9 10C6.8 10 6.6 0 2.8.1|12.8 M.2 2.2L2.2 0V10|25.8 M.2 2.4C.8-1 5.8-.6 5.2 3.2C4.8 5.4 1.6 7.6 0 9.9L5.8 9.7|35.7 M.3 1.2C2-.8 5.4-.2 5.2 2.4C5 4.4 3 4.8 2 4.8C4 4.7 5.8 5.6 5.7 7.4C5.6 10.4 1.6 10.9 0 8.6|46 M4.2 10V0L0 6.8L6 6.6|55.7 M5.4.2L1 0L.6 4.5C3 3.4 5.9 4.4 5.7 7C5.5 10.4 1.6 10.8 0 8.8
65.7 M5 .2C1.6 1 .1 4.6.3 7.2C.6 10.8 5.6 10.8 5.7 7.3C5.7 4.2 1.4 4.2.4 6.8|75.6 M0 .3L5.6 0L2 10|85.8 M5.2 1.8C4-.9.6-.4.7 2.2C.8 4.8 5.7 4.6 5.6 7.6C5.4 10.8.2 10.8.3 7.6C.5 4.8 5.2 4.8 5.2 1.8|95.7 M5.4 3.2C5.4-.9.2-.9.3 3C.4 6.2 5 6.2 5.4 3.2C5.6 6 4.8 8.8 2.6 10
$5.8 M5.4 2.2C3.8.2.4.6.6 2.9C.8 5.4 5.6 4.8 5.5 7.3C5.4 9.8 1.6 9.9.2 8M3-.9V11|.1 M.4 9.6V10|,1.2 M.9 9.5L.2 11.4|'1 M.6 0L.4 2.2|?5 M.2 2.2C.8-.8 5.4-.6 5 2.8C4.7 4.8 2.6 4.8 2.5 7.2M2.5 9.6V10|!1 M.6 0L.5 7M.5 9.6V10|:1 M.5 5V5.4M.5 9.2V9.6|-3.6 M0 5.6L3.6 5.4|+5.6 M2.8 2.8V8.4M0 5.7L5.6 5.5|(2.4 M2.4-.6C-.4 2.4-.4 8 2.4 11|)2.4 M0-.6C2.8 2.4 2.8 8 0 11|%7 M1.4.4C-.6.4-.6 4 1.4 4C3.4 4 3.4.4 1.4.4M6.4 0L.6 10M5.6 6C3.6 6 3.6 9.6 5.6 9.6C7.6 9.6 7.6 6 5.6 6|&6.6 M6.4 10L1.2 2.8C.4.8 1.8-.4 3.2.4C5 1.8.2 4.6.2 7.2C.2 11 5.4 10.6 6.4 5.8|\u00b71.4 M.6 5.6V6|/4 M4-.4L0 10.4|\u00e95 M.4 7.2L5 6.7C4.8 3.2.4 3.4.3 7C.3 10.4 3.6 10.8 5 9M2 2.4L3.6.4|\u00c95.4 M5.2.1L.5.2V10L5.4 9.7M.5 5L4.4 4.7M2.4-1.6L4-3.4`;
const HAND = {}; for (const r of LETTERS.split(/[|\n]/)) { const m = /^(.)([\d.]+) (M.*)$/.exec(r); if (m) HAND[m[1]] = [+m[2], m[3]]; }
const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
/* a little luck that is the same every time it is asked */
const luck = (n) => { const x = Math.sin(n * 91.7 + 13.1) * 43758.5; return x - Math.floor(x); };
/* words in chalk: one drawing a word, so a line can break. The words are there for a screen reader as well */
function hand(text, cls = '') {
  let k = text.length;
  const word = (w) => {
    let x = 0, out = '';
    for (const c of w) { const g = HAND[c] || HAND['.']; k++; const dy = (luck(k * 3 + c.charCodeAt(0)) - 0.5) * 0.7, r = (luck(k + 7) - 0.5) * 5; out += '<path pathLength="1" transform="translate(' + x.toFixed(1) + ' ' + dy.toFixed(1) + ') rotate(' + r.toFixed(1) + ')" d="' + g[1] + '"/>'; x += g[0] + 1.75; }
    const W = Math.max(1, x - 1.75);
    return '<svg viewBox="-.8 -2 ' + (W + 1.6).toFixed(1) + ' 15.4" style="width:' + ((W + 1.6) * 0.072).toFixed(2) + 'em" aria-hidden="true"><g class="ck">' + out + '</g><g class="gap">' + out.replace(/ pathLength="1"/g, '') + '</g></svg>';
  };
  return '<span class="hd ' + cls + '"><span class="vh">' + esc(text) + '</span>' + text.split(' ').map(word).join(' ') + '</span>';
}

/* ---------------------------------------------------------------- what they are made of, painted once each in code */
const made = {};
function tile(key, n, jpg, paint) {
  if (made[key]) return made[key];
  const c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'); let i = 1; const r = () => luck(i++ * 1.37 + n);
  /* anything drawn near an edge is drawn again past the other one, so no seam shows */
  paint(g, n, r, (f) => { for (const x of [-n, 0, n]) for (const y of [-n, 0, n]) { g.save(); g.translate(x, y); f(g); g.restore(); } });
  return (made[key] = 'url(' + c.toDataURL(jpg ? 'image/jpeg' : 'image/png', 0.8) + ')');
}
const slate = (base) => tile('slate' + base, 384, true, (g, n, r, round) => {
  g.fillStyle = base; g.fillRect(0, 0, n, n);
  /* where a cloth went over it: wide soft arcs of old chalk */
  g.lineCap = 'round';
  for (let k = 0; k < 26; k++) { const x = r() * n, y = r() * n, w = 26 + r() * 54, a = 0.012 + r() * 0.026, q = r() * 6.3, l = 60 + r() * 130, bow = (r() - 0.5) * 90; round((g) => { for (let j = 0; j < 5; j++) { g.strokeStyle = 'rgba(232,238,228,' + a / 2 + ')'; g.lineWidth = w * (1 - j * 0.17); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(q) * l / 2 - bow * Math.sin(q), y + Math.sin(q) * l / 2 + bow * Math.cos(q), x + Math.cos(q) * l, y + Math.sin(q) * l); g.stroke(); } }); }
  /* words that never quite came off, and specks */
  for (let k = 0; k < 5; k++) { const x = r() * n, y = r() * n, p = []; for (let j = 0; j < 9; j++) p.push([x + j * (7 + r() * 9), y + (r() - 0.5) * 24, x + j * 11 + r() * 12, y + (r() - 0.5) * 30]); round((g) => { for (const w of [11, 6]) { g.strokeStyle = 'rgba(235,240,230,.022)'; g.lineWidth = w; g.beginPath(); g.moveTo(x, y); for (const q of p) g.quadraticCurveTo(...q); g.stroke(); } }); }
  for (let k = 0; k < 900; k++) { g.fillStyle = r() < 0.7 ? 'rgba(240,244,236,' + r() * 0.13 + ')' : 'rgba(0,0,0,.16)'; g.fillRect(r() * n, r() * n, 1 + r(), 1 + r()); }
});
/* the board showing through the chalk: laid over the writing */
const grit = (c) => tile('grit' + c, 160, false, (g, n, r) => { for (let k = 0; k < 2600; k++) { g.fillStyle = 'rgba(' + c + ',' + (0.1 + r() * 0.5) + ')'; const s = r() < 0.9 ? 1 : 2; g.fillRect(Math.floor(r() * n), Math.floor(r() * n), s, s); } });
const paper = (base) => tile('paper' + base, 256, true, (g, n, r, round) => {
  g.fillStyle = base; g.fillRect(0, 0, n, n);
  for (let k = 0; k < 34; k++) { const x = r() * n, y = r() * n, s = 20 + r() * 60, c = r() < 0.5 ? '255,252,240' : '150,112,60'; round((g) => { const q = g.createRadialGradient(x, y, 0, x, y, s); q.addColorStop(0, 'rgba(' + c + ',.07)'); q.addColorStop(1, 'rgba(' + c + ',0)'); g.fillStyle = q; g.fillRect(x - s, y - s, s * 2, s * 2); }); }
  /* fibres in the pulp */
  for (let k = 0; k < 230; k++) { const x = r() * n, y = r() * n, q = r() * 6.3, l = 3 + r() * 9; round((g) => { g.strokeStyle = r() < 0.5 ? 'rgba(120,84,40,.13)' : 'rgba(255,255,250,.3)'; g.lineWidth = 0.7; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(q) * l, y + Math.sin(q) * l, x + Math.cos(q + 0.7) * l * 1.6, y + Math.sin(q + 0.7) * l * 1.6); g.stroke(); }); }
  for (let k = 0; k < 1500; k++) { g.fillStyle = r() < 0.5 ? 'rgba(110,76,34,.07)' : 'rgba(255,255,255,.1)'; g.fillRect(r() * n, r() * n, 1, 1); }
});
const leather = (base) => tile('hide' + base, 192, true, (g, n, r, round) => {
  g.fillStyle = base; g.fillRect(0, 0, n, n);
  for (let k = 0; k < 1500; k++) { const x = r() * n, y = r() * n, w = 2 + r() * 3.6, h = 1.6 + r() * 2.6, q = r() * 3; round((g) => { g.beginPath(); g.ellipse(x + 0.8, y + 1, w, h, q, 0, 7); g.fillStyle = 'rgba(0,0,0,.16)'; g.fill(); g.beginPath(); g.ellipse(x, y, w, h, q, 0, 7); g.fillStyle = 'rgba(255,226,190,.035)'; g.fill(); }); }
});
const plank = (base) => tile('plank' + base, 256, true, (g, n, r) => { g.fillStyle = base; g.fillRect(0, 0, n, n); for (let y = 0; y < n; y++) { const a = Math.sin(y * 0.21) * 0.5 + r() * 0.9; g.fillStyle = a > 0.45 ? 'rgba(255,214,150,' + (a - 0.45) * 0.16 + ')' : 'rgba(20,8,2,' + (0.45 - a) * 0.2 + ')'; g.fillRect(0, y, n, 1); } });

/* THE LOOKS, by what the pub reads as. `of` is what it is made of, the rest are its colours */
const LOOKS = {
  dive:     { of: 'chalk', base: '#25302b', a: '#ffd76a', b: '#ff9d8a', wood: '#5a3720', line: 'so the menu\'s on a chalkboard' },
  sports:   { of: 'chalk', base: '#1f3a2c', a: '#ffe27a', b: '#8fd0ff', wood: '#6a4526', line: 'so the menu looks like a scoreboard' },
  party:    { of: 'chalk', base: '#26222f', a: '#ff9ed2', b: '#7fe8ee', wood: '#2c2430', line: 'so the menu\'s in loud chalk' },
  pub:      { of: 'card', base: '#f3e6c8', ink: '#33200f', a: '#7d2118', hide: '#5b2018', line: 'so the menu\'s a printed card' },
  lounge:   { of: 'card', base: '#efe6d6', ink: '#1f2233', a: '#8a6a24', hide: '#1d2a44', line: 'so the menu\'s a printed card in blue leather' },
  wine:     { of: 'card', base: '#f4ead8', ink: '#34131d', a: '#7a1f36', hide: '#4a1224', line: 'so the menu\'s a wine list in leather' },
  cocktail: { of: 'card', base: '#ece3cf', ink: '#17201d', a: '#8d6a1c', hide: '#16241f', line: 'so the menu\'s a cocktail list in black leather' },
};

const CSS = String.raw`
#deco.mn{--mt:15px;transition:transform .3s cubic-bezier(.2,.9,.3,1.05),visibility .3s}
#deco.mn #decoList{padding:0;gap:0;margin:0 -4px;overscroll-behavior:contain}
#deco.mn #decoSub{margin:0 0 6px}
#deco.mck{background:linear-gradient(180deg,rgba(255,220,160,.14),transparent 30%,rgba(0,0,0,.35)),var(--mWood);border-top-color:rgba(255,220,170,.35)}
#deco.mcd{background:radial-gradient(ellipse at 50% 0,rgba(255,220,180,.16),transparent 60%),linear-gradient(180deg,transparent 70%,rgba(0,0,0,.35)),var(--mHide);border-top-color:rgba(255,220,170,.35)}
/* stitched all the way round, as a folder is */
#deco.mcd::before{content:"";position:absolute;inset:5px;border:1.5px dashed rgba(236,200,140,.42);border-radius:20px 20px 6px 6px;pointer-events:none}
#deco.mn #decoSub button{background:rgba(0,0,0,.28);color:#f3dfc0}
#deco.mn #decoSub button.on{background:rgba(255,216,150,.2);color:#ffdf9e;box-shadow:inset 0 0 0 1.5px #e0b060}
.vh{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap;font-size:16px}
.mnu{position:relative;flex:none;min-height:100%;user-select:none;-webkit-user-select:none}
.mnu *{box-sizing:border-box}.mnu.mcd{font-weight:400}
.mnu button{border:0;background:none;padding:0;margin:0;color:inherit;font:inherit;text-align:inherit}
.hd{position:relative;display:inline;line-height:1.08}
.hd svg{height:1.109em;display:inline-block;vertical-align:-.23em;overflow:visible;fill:none;stroke:currentColor;stroke-width:1.45;stroke-linecap:round;stroke-linejoin:round}
.hd .gap{stroke:var(--mBase);stroke-linecap:butt;stroke-width:.42;stroke-dasharray:.7 1.1 .25 2.1 1.3 2.9 .4 1.6;opacity:.55;transform:translate(.32px,.36px)}
.hd.fat svg{stroke-width:1.9}.hd.thin svg{stroke-width:1.2}.hd.thin .gap{display:none}

/* THE CHALKBOARD: slate in a wooden frame */
.mnu.mck{color:#f1f0e6;background:radial-gradient(ellipse at 24% 12%,rgba(255,255,255,.07),transparent 46%),radial-gradient(ellipse at 80% 70%,rgba(255,255,255,.05),transparent 50%),var(--mPage);border-radius:5px;padding:12px 14px 18px;box-shadow:inset 0 0 0 1px rgba(0,0,0,.6),inset 0 3px 14px rgba(0,0,0,.6),inset 0 0 40px rgba(0,0,0,.28)}
.mnu.mck::after{content:"";position:absolute;inset:0;background:var(--mGrit);opacity:.5;pointer-events:none;border-radius:5px}
/* THE CARD: heavy paper with a double rule, in its folder */
.mnu.mcd{color:var(--mInk);background:linear-gradient(90deg,rgba(80,50,20,.16),transparent 5%,transparent 95%,rgba(80,50,20,.14)),var(--mPage);border-radius:3px;padding:20px 18px 24px;margin:2px 4px 6px;font-family:Georgia,"Noto Serif","Times New Roman",serif;box-shadow:0 1px 0 rgba(255,255,255,.5) inset,0 2px 3px rgba(0,0,0,.5),0 8px 22px rgba(0,0,0,.45)}
.mnu.mcd::before{content:"";position:absolute;inset:8px;border:3px double var(--mA);opacity:.62;pointer-events:none}

/* the head: the pub's own name */
.mHead{text-align:center;position:relative;padding:2px 0 8px}
.mck .mHead .hd.nm{font-size:30px;color:#fbfaf0}
.mck .mHead .un{display:block;width:min(240px,70%);height:11px;margin:1px auto 0;overflow:visible;fill:none;stroke:var(--mA);stroke-width:2.6;stroke-linecap:round}
.mcd .mHead{padding:4px 12px 8px}
.mcd .mHead .orn{display:block;width:128px;height:30px;margin:0 auto 2px;fill:none;stroke:var(--mA);stroke-width:1.4;stroke-linecap:round;stroke-linejoin:round}
.mcd .mHead b{display:block;font:900 27px/1.08 Fraunces,Georgia,serif;letter-spacing:.005em;overflow-wrap:anywhere}
.mcd .mHead small{display:block;margin-top:4px;font:italic 400 15px/1.2 Georgia,"Noto Serif",serif;color:var(--mA)}
.mWhy{margin:2px 0 8px;text-align:center;line-height:1.35;font-size:var(--mt)}
.mck .mWhy{color:var(--mA)}.mcd .mWhy{font-style:italic;color:var(--mA)}

/* what is pinned to it: tomorrow's special and the happy hour, side by side where both have room for their words, else one under the other */
.mPins{display:flex;flex-wrap:wrap;gap:10px;margin:4px 0 6px;align-items:stretch}
.mPins>*,.mPins>button{flex:1 1 145px;position:relative;min-height:98px;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center!important;gap:3px;padding:14px;min-width:0}.mPins>.mSpec{flex-basis:170px;padding:14px 10px}.mcd .mPins>.mSpec{flex-basis:160px}
.mPins>.wide{flex-basis:100%;min-height:56px}
.mPins .big{font-size:22px}.mPins .mHappy .big{font-size:20px}.mPins .sm{font-size:var(--mt);line-height:1.15;text-wrap:balance}
.mck .mPins svg.ring{position:absolute;inset:0;width:100%;height:100%;overflow:visible;fill:none;stroke-linecap:round;stroke-linejoin:round;pointer-events:none}
.mck .mSpec{color:var(--mA)}.mck .mSpec .ring{stroke:var(--mA);stroke-width:2.4}.mck .mSpec.none{color:rgba(241,240,230,.72)}.mck .mSpec.none .ring{stroke:rgba(241,240,230,.4);stroke-dasharray:5 6}
.mck .mHappy{color:rgba(241,240,230,.72)}.mck .mHappy .ring{stroke:rgba(241,240,230,.4);stroke-width:2.2}
.mck .mHappy.on{color:var(--mB)}.mck .mHappy.on .ring{stroke:var(--mB);stroke-width:2.8}
.mcd .mSpec{background:linear-gradient(180deg,rgba(255,255,255,.5),rgba(255,255,255,.12));border:1.5px solid var(--mA);outline:1px solid var(--mA);outline-offset:-5px;color:var(--mInk);margin:4px 0}
.mcd .mSpec .sm{color:var(--mA)}.mcd .mSpec .sm:first-of-type{font-weight:700;font-size:calc(var(--mt) + 1px)}.mcd .mSpec .big{font:900 19px/1.1 Fraunces,Georgia,serif}
.mcd .mSpec.none{border-style:dashed;outline:0;background:none}
.mcd .mSpec .foil{position:absolute;top:-15px;right:-10px;width:32px;height:32px}
/* a slip of paper under a brass clip */
.mcd .mHappy{background:linear-gradient(180deg,#fff6bf,#f6e494);color:#4a3a10;rotate:1.8deg;box-shadow:0 2px 5px rgba(60,30,0,.4);margin:4px 0;padding-top:17px;transition:filter .2s}
.mcd .mHappy::before{content:"";position:absolute;top:-8px;left:50%;width:40px;height:16px;margin-left:-20px;border-radius:3px 3px 6px 6px;background:linear-gradient(180deg,#f8dea2,#c8923f 55%,#8a5f22);box-shadow:0 2px 3px rgba(0,0,0,.4)}
.mcd .mHappy .big{font:900 19px/1.05 Fraunces,Georgia,serif}
.mcd .mHappy:not(.on){background:linear-gradient(180deg,#eee6d2,#dfd4ba);color:#6a5a40}
.mcd .mHappy.on .st{color:#a02c12}
.mHappy .st{font-weight:700}

/* a section, in the order a real one has them */
.mSec{position:relative;margin-top:16px}
.mSec>header{display:flex;align-items:center;gap:8px;min-height:44px}
.mck .mSec>header .ttl{font-size:25px;color:var(--mA);flex:1}
.mcd .mSec>header .ttl{flex:1;font:900 22px/1.1 Fraunces,Georgia,serif;color:var(--mA)}
.mcd .mSec>header{border-bottom:1px solid var(--mA)}
.mAll{flex:none;min-height:44px;padding:0 4px 0 10px!important;font-size:var(--mt)!important;opacity:.85}
.mcd .mAll{font-style:italic!important;text-decoration:underline;text-decoration-thickness:1px;text-underline-offset:4px}
.mSet{display:flex;gap:6px;margin:6px 0 4px}
.mSet button{flex:1;min-height:44px;text-align:center;font-size:16px;position:relative}
.mck .mSet button{border:1.6px solid rgba(241,240,230,.42);border-radius:13px 9px 14px 8px}
.mck .mSet button.on{border-color:var(--mA);color:var(--mA);background:rgba(255,255,255,.07)}
.mcd .mSet button{border:1px solid rgba(70,40,10,.4);border-radius:2px;background:rgba(255,255,255,.22)}
.mcd .mSet button.on{background:var(--mA);color:#fff8e8;border-color:var(--mA)}

/* a line: the name, the dots, the price. Under it in small, where it pours */
.mL{display:flex!important;width:100%;min-height:50px;align-items:center;flex-wrap:wrap;padding:7px 0 6px!important;column-gap:7px;position:relative}
.mL .n{min-width:0;max-width:72%;font-size:20px;display:flex;align-items:center;gap:6px}
.mL .dots{flex:1;min-width:14px;height:.55em;align-self:center}
.mck .mL .dots{background:radial-gradient(circle,rgba(241,240,230,.6) 1.15px,transparent 1.5px) 0 60%/8px 4px repeat-x}
.mcd .mL .dots{background:radial-gradient(circle,var(--mInk) .9px,transparent 1.2px) 0 60%/6px 4px repeat-x;opacity:.6}
.mL .p{position:relative;font-size:22px;min-width:1.7em;text-align:right}
.mL .w{flex-basis:100%;display:block;font-size:var(--mt);line-height:1.15;opacity:.78;margin-top:1px}
.mcd .mL .n{font:700 18px/1.15 Georgia,"Noto Serif",serif}.mcd .mL .p{font:700 19px/1.1 Georgia,"Noto Serif",serif;font-variant-numeric:lining-nums}
.mcd .mL .w{font-style:italic}
.mL .mMed{flex:none;width:26px;height:26px}.mL .mMed svg{display:block;width:26px;height:26px}
.mL .mstar{flex:none;width:22px;height:22px;overflow:visible}
.mck .mstar{fill:none;stroke:var(--mA);stroke-width:2.2;stroke-linejoin:round;stroke-linecap:round}
.mIt+.mIt:not(.mop){border-top:0}
.mIt.mst .n{color:var(--mA)}
.mIt.mft>.mL{opacity:.62}.mIt.mlk>.mL{opacity:.5}
.mck .mIt.mft>.mL{opacity:.78}.mck .mIt.mlk>.mL{opacity:.64}
.mcd .mIt.mft>.mL,.mcd .mIt.mlk>.mL{opacity:.75}
.mIt.mft .p,.mIt.mlk .p{font-size:17px}
/* a new price goes on a sticker, as it does on a card that is already printed */
.mcd .p.mk{white-space:nowrap}.mcd .p.mk s{margin-right:8px;font:400 15px Georgia,"Noto Serif",serif;opacity:.7;text-decoration-thickness:1.5px;text-decoration-color:var(--mA)}
.mcd .p.mk i{display:inline-block;font:900 17px/1 Fraunces,Georgia,serif;font-style:normal;padding:5px 8px 5px;border-radius:50%/46%;background:radial-gradient(ellipse at 38% 26%,#fffef4,#f7e9a8 75%,#e6cf78);color:#8c1d10;box-shadow:0 1px 3px rgba(70,30,0,.5),0 0 0 1px rgba(160,120,40,.35);rotate:-5deg}

/* one item, open, on the menu itself */
.mD{position:relative;padding:12px 12px 13px;margin:2px -4px 12px}
.mck .mD{border:2px solid rgba(241,240,230,.5);border-radius:18px 11px 20px 9px/12px 17px 10px 20px;background:rgba(0,0,0,.17)}
.mcd .mD{background:linear-gradient(180deg,rgba(255,255,255,.62),rgba(255,255,255,.3));box-shadow:0 0 0 1px var(--mA),0 2px 7px rgba(80,40,0,.28)}
.mStep{display:grid;grid-template-columns:62px 1fr 62px;align-items:center;gap:6px}
.mStep button{height:56px;display:grid;place-items:center;position:relative}
.mStep button svg{width:28px;height:28px;fill:none;stroke:currentColor;stroke-width:3.4;stroke-linecap:round}
.mck .mStep button{border:2.2px solid #f1f0e6;border-radius:48% 52% 50% 50%/52% 48% 53% 47%}
.mcd .mStep button{border-radius:3px;background:var(--mA);color:#fff6e2;box-shadow:inset 0 0 0 2px rgba(255,240,210,.35),0 2px 3px rgba(60,20,0,.35)}
.mStep button[aria-disabled]{opacity:.32}
.mStep button:active:not([aria-disabled]){scale:.93}
.mStep .now{text-align:center;position:relative;display:block}
.mck .mStep .now{font-size:50px;line-height:1}
.mcd .mStep .now{font:900 46px/1.05 Fraunces,Georgia,serif}
.mStep .now .ghost,.mL .p .ghost{position:absolute;inset:0;pointer-events:none}
.mFrom{text-align:center;font-size:var(--mt);margin:4px 0 0;opacity:.86}
.mSay{margin:12px 0 0;display:flex;gap:10px;align-items:center;text-align:left}
.mSay .pic{flex:none;width:50px;height:50px}.mSay .pic svg{width:100%;height:100%;display:block}
.mSay .q{flex:1;min-width:0;display:block}
.mSay .t{display:block;font-size:18px;line-height:1.22}
.mck .mSay .t{color:var(--mB)}
.mcd .pic{border-radius:50%;background:radial-gradient(circle at 40% 30%,#5a3a24,#2b190e);padding:8px;box-shadow:0 0 0 2px var(--mA)}
.mcd .mSay .t{font:italic 700 17px/1.25 Georgia,"Noto Serif",serif;color:var(--mA)}
.mSay .d{display:block;font-size:var(--mt);line-height:1.3;margin-top:3px}
.mFact{list-style:none;margin:11px 0 0;padding:9px 0 0;display:grid;grid-template-columns:1fr 1fr;gap:7px 12px;font-size:var(--mt);line-height:1.25}
.mck .mFact{border-top:2px dotted rgba(241,240,230,.4)}.mcd .mFact{border-top:1px solid rgba(90,50,10,.35)}
.mFact li{min-width:0}.mFact li.all{grid-column:1/-1}
.mFact b{display:block;font-size:19px}.mcd .mFact b{font:700 18px/1.2 Georgia,"Noto Serif",serif}
.mBtns{display:flex;gap:7px;margin-top:12px}.mBtns button{padding:6px 6px!important}
.mBtns button,.mPick button,.mName button{flex:1 1 auto;min-height:46px;padding:6px 12px!important;text-align:center!important;font-size:16px!important;line-height:1.2;display:flex;align-items:center;justify-content:center;gap:7px}
.mck .mBtns button,.mck .mPick button,.mck .mName button{border:1.8px solid rgba(241,240,230,.62);border-radius:14px 9px 15px 10px/10px 15px 9px 14px}
.mck .mBtns button.on{border-color:var(--mA);color:var(--mA)}
.mcd .mBtns button,.mcd .mPick button,.mcd .mName button{font:700 15.5px/1.2 Georgia,"Noto Serif",serif!important;border:1px solid var(--mA);border-radius:3px;background:rgba(255,255,255,.45)}
.mcd .mBtns button.on{background:var(--mA);color:#fff8e8}
.mBtns svg{width:20px;height:20px;overflow:visible}.mcd .mBtns svg{fill:currentColor}
.mPick{margin-top:12px;display:flex;flex-direction:column;gap:7px}
.mPick>p,.mName>p{margin:0;font-size:var(--mt);line-height:1.3}
.mPick button{justify-content:space-between!important;text-align:left!important;width:100%}
.mPick button[aria-disabled]{opacity:.5}
.mPick button span:last-child{flex:none}
.mName{margin-top:12px;display:flex;flex-direction:column;gap:7px}
.mName div{display:flex;gap:8px}
.mName input{flex:1;min-width:0;min-height:46px;border:0;border-radius:3px;padding:0 10px;font:700 18px Georgia,"Noto Serif",serif;user-select:text;-webkit-user-select:text;touch-action:auto}
.mck .mName input{background:rgba(0,0,0,.35);color:#f6f5ea;box-shadow:inset 0 -2px 0 var(--mA);font-family:Figtree,system-ui,sans-serif}
.mcd .mName input{background:#fffdf4;color:var(--mInk);box-shadow:inset 0 0 0 1px var(--mA)}
.mName button{flex:none!important}
.mName .no{font-weight:700}.mck .mName .no{color:var(--mB)}.mcd .mName .no{color:#a02c12}
.mNeeds{display:block;font-size:var(--mt);line-height:1.5}
.mNeeds span{display:block}
.mMore{display:block;width:100%;min-height:44px;font-size:var(--mt)!important;opacity:.9}
.mcd .mMore{font-style:italic!important;text-align:center!important}
.mck .mMore{text-align:center!important}
.mSoon{display:block!important;width:100%;min-height:50px;padding:4px 0!important;font-size:var(--mt)!important}
.mSoon .ex{display:block;line-height:1.35}
.mSec.soon{opacity:.66}
.mFoot{margin-top:20px;text-align:center;font-size:var(--mt);line-height:1.4}
.mck .mFoot{padding-top:12px;border-top:2px dotted rgba(241,240,230,.35)}
.mcd .mFoot{padding:12px 10px 0;border-top:1px solid var(--mA);font-style:italic}
.mBar{display:flex;height:7px;margin:7px auto 0;max-width:250px;overflow:hidden;border-radius:4px;opacity:.85}.mBar i{display:block;height:100%}

/* CHALK IS WIPED AND WRITTEN AGAIN. The printed card gets a sticker. Neither holds anything up */
@keyframes mWrite{from{stroke-dashoffset:1}to{stroke-dashoffset:0}}
@keyframes mWipe{0%{opacity:.75;filter:blur(0);transform:none}100%{opacity:0;filter:blur(7px);transform:translateX(16px) scaleX(1.3)}}
@keyframes mSmear{0%{opacity:0;scale:.3 1}40%{opacity:.5}100%{opacity:0;scale:1.25 1}}
@keyframes mStick{0%{scale:1.7;opacity:0;rotate:9deg}60%{scale:.94;opacity:1}100%{scale:1}}
@keyframes mPeel{to{opacity:0;transform:translateY(-14px) rotate(16deg)}}
@keyframes mPop{0%{scale:.4;opacity:0}65%{scale:1.14}100%{scale:1;opacity:1}}
.mck .chg .hd .ck path{stroke-dasharray:1;animation:mWrite .26s .07s ease-out backwards}
.mck .chg .hd .gap{animation:mFade .3s .2s backwards}
@keyframes mFade{from{opacity:0}}
.mck .chg .ghost .hd .ck path,.mck .chg .ghost .hd .gap{animation:none;stroke-dasharray:none}
.mck .ghost{animation:mWipe .42s ease-out forwards;text-align:inherit}
.mck .chg::before{content:"";position:absolute;inset:-4px -8px;border-radius:50%;background:radial-gradient(ellipse,rgba(240,244,232,.5),transparent 68%);opacity:0;animation:mSmear .5s ease-out;pointer-events:none}
.mcd .chg i,.mcd .now.chg{animation:mStick .28s cubic-bezier(.2,.9,.3,1.2)}
.mcd .now .ghost{animation:mPeel .28s ease-in forwards}
.mnu .pop{animation:mPop .36s cubic-bezier(.2,.9,.3,1.2) backwards}
.mD.in{animation:mOpen .2s ease-out}
@keyframes mOpen{from{opacity:0;transform:translateY(-7px)}}
.mnu.new{animation:mNew .4s ease-out}
@keyframes mNew{from{opacity:0;transform:translateY(10px)}}
@media (prefers-reduced-motion:reduce){.mnu,.mnu *,.mnu *::before{animation:none!important}.mnu .ghost{display:none}.mStep button:active{scale:1!important}}

/* THIS WEEK, on the same board or as a sheet slipped in the same folder */
#decoList.wk{gap:8px!important;padding:14px!important;border-radius:5px}
#deco.mck #decoList.wk{background:radial-gradient(ellipse at 24% 12%,rgba(255,255,255,.07),transparent 46%),var(--mPage);background-attachment:local;box-shadow:inset 0 0 0 1px rgba(0,0,0,.6),inset 0 3px 14px rgba(0,0,0,.6);color:#f1f0e6}
#deco.mck #decoList.wk h4{color:var(--mA);font-size:21px;letter-spacing:0;text-transform:none}
#deco.mck .wk .item{background:rgba(0,0,0,.16);border:0;border-radius:15px 10px 16px 11px;box-shadow:inset 0 0 0 1.6px rgba(241,240,230,.34)}
#deco.mck .wk .item b{color:#f6f5ea}#deco.mck .wk .item b .hd{font-size:18px}
#deco.mck .wk .item small,#deco.mck .wk .weekline,#deco.mck .wk .hintp,#deco.mck .wk .nextch{color:rgba(241,240,230,.86)}
#deco.mck .wk .weekline,#deco.mck .wk .nextch{background:none;border:0;box-shadow:none}
#deco.mcd #decoList.wk{background:var(--mPage);background-attachment:local;color:var(--mInk);margin:2px 0 6px;border-radius:3px;box-shadow:0 2px 3px rgba(0,0,0,.5),0 8px 22px rgba(0,0,0,.45)}
#deco.mcd #decoList.wk h4{font:900 20px/1.1 Fraunces,Georgia,serif;letter-spacing:0;text-transform:none;color:var(--mA);border-bottom:1px solid var(--mA);padding-bottom:6px}
#deco.mcd .wk .item{background:rgba(255,255,255,.4);border:0;border-radius:3px;box-shadow:inset 0 0 0 1px rgba(90,50,10,.35)}
#deco.mcd .wk .item b{color:var(--mInk);font-family:Georgia,"Noto Serif",serif}
#deco.mcd .wk .item small,#deco.mcd .wk .weekline,#deco.mcd .wk .hintp,#deco.mcd .wk .nextch{color:var(--mInk)}
#deco.mcd .wk .weekline,#deco.mcd .wk .nextch{background:none;border:0;box-shadow:none}
#deco.mn .wk .needs i{background:none;color:inherit}#deco.mcd .wk .needs i.no{color:#8c2414}#deco.mck .wk .needs i.no{color:var(--mB)}
#deco.mn .wk .item.locked{opacity:1}#deco.mn .wk .item.locked b,#deco.mn .wk .item.locked small{opacity:.8}
@media (max-width:360px){.mL .n{font-size:18px}}
@media (min-width:900px) and (min-height:521px){
  #deco.mn{--mt:16px}#deco.mcd::before{border-radius:20px}
  .mnu.mck{padding:18px 24px 24px}.mnu.mcd{padding:26px 32px 30px}
  .mck .mHead .hd.nm{font-size:38px}.mcd .mHead b{font-size:34px}
  .mL .n{font-size:23px}.mL .p{font-size:25px}.mcd .mL .n{font-size:20px}.mcd .mL .p{font-size:21px}
  .mck .mSec>header .ttl{font-size:30px}.mcd .mSec>header .ttl{font-size:25px}
  .mPins .big{font-size:26px}.mcd .mPins .big{font-size:22px}
  .mSay .t{font-size:20px}.mcd .mSay .t{font-size:19px}
  .mL,.mnu button{cursor:pointer}.mL:hover .n{text-decoration:none;color:var(--mA)}
}`;

/* how far it bothers them, and what they say. The first row it reaches */
const SAYS = [
  [0.62, '{p}? I could buy the pub.', 'Hardly anyone orders it. Bad tips. You\'ll lose stars.'],
  [0.27, '{p} is steep.', 'Fewer people order it. Smaller tips. Your stars drop a bit.'],
  [0.09, '{p}. A bit much, but go on.', 'A few skip it. Tips drop a little.'],
  [-0.09, '{p} is about right.', 'Nobody minds.'],
  [-0.27, '{p}? That\'s a fair price.', 'More people order it. Better tips. You make less on each.'],
  [-9, '{p}! Same again, please.', 'Everyone wants it. Happy guests. You barely make a thing.'],
];
const SECTIONS = [['beer', 'Beer', 'tap'], ['shot', 'Shots', 'shot'], ['mixed', 'Mixed', 'rail'], ['wine', 'Wine', 'wine'], ['cocktail', 'Cocktails', 'shaker'], ['rocks', 'Top shelf', 'rocks'], ['food', 'Food', null]];
const LINE = { tap0: 'Tap 1', tap1: 'Tap 2', tap2: 'Tap 3', shot: 'The shot well', mix0: 'Rail 1', mix1: 'Rail 2', wine0: 'Wine 1', wine1: 'Wine 2', rocks0: 'Shelf 1', rocks1: 'Shelf 2', ck0: 'Cocktail 1', ck1: 'Cocktail 2' };
const STAR = 'M12 1.8l3 6.7 7.2.7-5.500 4.800 1.700 7.200L12 17.400 5.600 21.200l1.700-7.200L1.800 9.200 9 8.500z';

export function createMenu(lent) {
  const { CONFIG, money, money2, drinkIcon, KIND_WORD, VIBE_COL, DRAWS, an, chapLive } = lent, D = CONFIG.drinks, FULL = lent.real;
  const el = document.createElement('div'), css = document.createElement('style'); css.textContent = CSS; document.head.appendChild(css);
  let look = null, type = null, chalk = true, why = '', openId = null, sub = null, allOf = null, more = {}, wants = {}, fresh = false, chg = null, bad = false, popped = null;
  const T = (t, cls) => (chalk ? hand(t, cls) : '<span class="' + (cls || '') + '">' + esc(t) + '</span>');
  const ring = (box) => chalk ? '<svg class="ring" viewBox="0 0 100 100" preserveAspectRatio="none">' + box.replace(/<path/g, '<path vector-effect="non-scaling-stroke"') + '</svg>' : '';
  const BOARD = () => lent.S.layout.board, mark = (d) => (d in wants ? wants[d] : BOARD().marks[d] || 0), price = (d) => D[d].price + mark(d);
  const on = () => { const m = menuOf(CONFIG, lent.S.layout), out = {}; for (const id in LINE) if (lineOpen(CONFIG, lent.S.built, id)) out[m[id]] = id; return out; };
  const info = () => unlockInfo(CONFIG, played(lent.S), lent.S.built, lent.S.hires, lent.S.layout, lent.S.chapter, chapLive(), lent.S.flags);
  const ours = (d) => !!(D[d] && D[d].own);
  const isFresh = (d) => !!D[d].intro && !(lent.S.layout.stocked || []).includes(d);
  /* it is dressed for what the pub reads as when it is opened, and stays so while you read it. A new look says why, once */
  function dress(ahead) {
    const top = vibeProfile(CONFIG, lent.S.built, lent.S.layout).top, K = 'rtb-menu' + lent.slot(); let was = null; if (!ahead) try { was = localStorage.getItem(K); localStorage.setItem(K, top); } catch (e) {}
    why = was && LOOKS[was] && was !== top ? 'Your pub feels like ' + an(CONFIG.vibes.names[top].toLowerCase()) + ' now, ' + LOOKS[top].line + '.' : '';
    look = LOOKS[top] || LOOKS.pub; type = top; chalk = look.of === 'chalk'; openId = sub = allOf = null; more = {}; wants = {}; fresh = true;
    const P = lent.sheet.style; P.setProperty('--mBase', look.base); P.setProperty('--mA', look.a); P.setProperty('--mB', look.b || look.a); P.setProperty('--mInk', look.ink || '#f1f0e6');
    P.setProperty('--mPage', chalk ? slate(look.base) : paper(look.base));
    if (chalk) { P.setProperty('--mWood', plank(look.wood)); P.setProperty('--mGrit', grit(look.base.slice(1).match(/../g).map(h => parseInt(h, 16)).join())); } else P.setProperty('--mHide', leather(look.hide));
  }
  function wear(yes) { const c = lent.sheet.classList; c.toggle('mn', yes); c.toggle('mck', yes && chalk); c.toggle('mcd', yes && !chalk); }

  /* WHAT THEY MAKE OF IT. Who would order it here, most of all, and what they say */
  function readers(d) {
    const pr = vibeProfile(CONFIG, lent.S.built, lent.S.layout).share, V = CONFIG.vibes, F = famOf(CONFIG, d), out = [];
    for (const k in CONFIG.patrons.kinds) {
      if (k === 'bach') continue; const K = CONFIG.patrons.kinds[k], w = V.walkIn[k], c = V.crowd[k]; let here = 1;
      if (w) here = pr[w.tag] * w.n / 4; else if (c) { here = c.base; for (const t in pr) here += pr[t] * (c[t] || 0); }
      out.push([k, Math.max(0, here) * (F === 'food' ? K.food : K.orders[F] || 0) * ((D[d].likes || {})[k] || 1)]);
    }
    return out.sort((a, b) => b[1] - a[1]);
  }
  const said = (b) => SAYS.find(r => b >= r[0]) || SAYS[SAYS.length - 1];
  const cap = (t) => t[0].toUpperCase() + t.slice(1);
  function sayOf(d) {
    const who = readers(d), k = who[0][0], x = mark(d), b = biteOf(CONFIG, k, d, x), s = said(b), p = money(price(d));
    /* somebody else who would come for it, if they take it another way */
    const other = who.slice(1).find(w => w[1] > who[0][1] * 0.2 && said(biteOf(CONFIG, w[0], d, x)) !== s), o = other && said(biteOf(CONFIG, other[0], d, x));
    const also = o ? cap(KIND_WORD[other[0]]) + (/^the /.test(KIND_WORD[other[0]]) ? (x > 0 === (SAYS.indexOf(o) > SAYS.indexOf(s)) ? ' minds less.' : ' minds more.') : (x > 0 === (SAYS.indexOf(o) > SAYS.indexOf(s)) ? ' mind less.' : ' mind more.')) : '';
    return '<div class="mSay"><i class="pic">' + drinkIcon(d) + '</i><span class="q"><span class="t">' + T(s[1].replace('{p}', p)) + '</span><span class="d">' + T(cap(KIND_WORD[k]) + ': ' + s[2][0].toLowerCase() + s[2].slice(1) + (also ? ' ' + also : ''), 'thin') + '</span></span></div>';
  }

  /* ---------------------------------------------------------------- the lines */
  const priceTag = (d) => { const x = mark(d), p = money(price(d)); return chalk ? T(p, 'fat') : x ? '<s>' + D[d].price + '</s><i>' + p + '</i>' : p; };
  const starArt = (cls = '') => chalk ? '<svg class="mstar ' + cls + '" viewBox="0 0 24 24" aria-hidden="true"><path d="' + STAR + '"/></svg>' : '<svg class="mstar ' + cls + '" viewBox="0 0 24 24" aria-hidden="true"><path fill="#d9a93a" stroke="#8a5f16" stroke-width="1" stroke-linejoin="round" d="' + STAR + '"/><path fill="#fff0b8" opacity=".75" d="M12 4l1.900 5L12 12 10.100 9z"/></svg>';
  function lineOf(d, st, where) {
    const own = BOARD().own, mine = own && own.d === d, star = BOARD().star === d, op = openId === d;
    const T0 = ours(d) && lent.ours() ? lent.ours().total(d) : 0, G = T0 ? lent.ours().fame(d) : null, small = [where, mine ? 'our ' + FULL(d) : '', T0 ? T0 + ' of 40' : '', G ? G.name : ''].filter(Boolean).join(' · ');
    const right = st === 'on' ? priceTag(d) : st === 'lock' ? T('Coming later') : T(money(price(d)));
    return '<div class="mIt ' + (st === 'on' ? '' : st === 'lock' ? 'mlk' : 'mft') + (op ? ' mop' : '') + (star ? ' mst' : '') + '" data-d="' + d + '"><button class="mL" data-open="' + d + '" aria-expanded="' + op + '"><span class="n">' + (star ? starArt(popped === 'star' ? 'pop' : '') : '') + '<span>' + T(D[d].name) + '</span>' + (G ? '<i class="mMed">' + G.art + '</i>' : '') + '</span><span class="dots"></span><span class="p' + (st === 'on' && mark(d) ? ' mk' : '') + '">' + right + '</span>' + (small ? '<span class="w">' + T(small, 'thin') + '</span>' : '') + '</button>' + (op ? detail(d, st, where) : '') + '</div>';
  }
  const fact = (big, small) => '<li><b>' + T(big) + '</b>' + T(small, 'thin') + '</li>';
  function detail(d, st) {
    const N = needsOf(CONFIG, D[d].unlock, info()), likes = Object.keys(D[d].likes || {}).filter(k => D[d].likes[k] > 1).sort((a, b) => D[d].likes[b] - D[d].likes[a]).map(k => KIND_WORD[k]);
    const tags = D[d].tags ? Object.keys(D[d].tags).map(t => lent.VIBE_WORD[t] + ' +' + D[d].tags[t]).join(', ') : '';
    const facts = (p) => '<ul class="mFact">' + (D[d].cost ? fact(money2(D[d].cost), 'to make') + fact(money2(p - D[d].cost), 'profit, before tips') : '')
      + (likes.length ? '<li class="all">' + T('Who likes it: ' + likes.slice(0, 3).join(', ') + '.', 'thin') + '</li>' : '') + (tags ? '<li class="all">' + T('Gives your pub: ' + tags + '.', 'thin') + '</li>' : '') + '</ul>';
    const wrap = (h) => '<div class="mD' + (popped === 'open' ? ' in' : '') + '">' + h + '</div>';
    if (st === 'lock') return wrap('<span class="mNeeds">' + T('You need:', 'thin') + N.map(n => '<span>' + T((n.ok ? '+ ' : '- ') + n.label + (n.ok ? ', done' : ''), 'thin') + '</span>').join('') + '</span>' + facts(D[d].price));
    const kind = D[d].line, sold_ = ours(d) && lent.ours() ? lent.ours().houses() : [], held = sold_.length && sold_.length >= lent.ours().cap() ? sold_ : null, lines = Object.keys(LINE).filter(l => CONFIG.menu.lines[l] === kind && lineOpen(CONFIG, lent.S.built, l) && (!held || held.includes(l))), M = menuOf(CONFIG, lent.S.layout);
    /* OFF THE MENU: which line it goes on, and what comes off for it */
    if (st === 'off') {
      const cost = isFresh(d) ? D[d].intro : 0, short = cost > cashNow(lent.S);
      return wrap('<div class="mPick" style="margin:0"><p>' + T(held ? lent.ours().capSays() + (lines.length ? ' Swap one out?' : ' Take one off first.') : 'What should it replace?', 'thin') + '</p>' + lines.map(l => '<button data-put="' + l + ':' + d + '"' + (short ? ' aria-disabled="true"' : '') + '><span>' + T(LINE[l] + ': ' + D[M[l]].name) + '</span><span>' + T(cost ? money(cost) : 'Free') + '</span></button>').join('') + (cost ? '<p>' + T(short ? 'Your first stock costs ' + money(cost) + '. You\'re ' + money(cost - cashNow(lent.S)) + ' short.' : 'Your first stock costs ' + money(cost) + '. After that it\'s free to swap.', 'thin') + '</p>' : '') + '</div>' + facts(price(d)));
    }
    const [lo, hi] = markRange(CONFIG, d), x = mark(d), p = price(d), B = BOARD(), star = B.star === d, mine = B.own && B.own.d === d;
    const others = lines.length ? Object.keys(D).filter(o => D[o].line === kind && !ours(o) && !(o in on()) && needsOf(CONFIG, D[o].unlock, info()).every(n => n.ok)) : [];
    let h = '<div class="mStep"><button data-by="-1" aria-label="A dollar less"' + (x <= lo ? ' aria-disabled="true"' : '') + '><svg viewBox="0 0 24 24"><path d="M4.500 12.300L19.500 11.800"/></svg></button><span class="now" aria-live="polite">' + T(money(p), 'fat') + '</span><button data-by="1" aria-label="A dollar more"' + (x >= hi ? ' aria-disabled="true"' : '') + '><svg viewBox="0 0 24 24"><path d="M4.500 12.200L19.500 11.900M12.200 4.500L11.800 19.500"/></svg></button></div>'
      + '<p class="mFrom">' + T((x ? 'Listed at ' + money(D[d].price) + '. ' : 'The listed price. ') + 'You can charge ' + money(D[d].price + lo) + ' to ' + money(D[d].price + hi) + '.', 'thin') + '</p>' + sayOf(d) + facts(p)
      + '<div class="mBtns"><button data-star class="' + (star ? 'on' : '') + '" aria-pressed="' + star + '">' + starArt() + T(star ? 'Special' : 'Star it') + '</button>' + (ours(d) ? '' : '<button data-sub="name" class="' + (sub === 'name' ? 'on' : '') + '">' + T(mine ? 'Its name' : 'Name it') + '</button>') + (kind ? '<button data-sub="off" class="' + (sub === 'off' ? 'on' : '') + '">' + T('Take it off') + '</button>' : '') + '</div>';
    if (sub === 'name') h += '<div class="mName"><p>' + T(mine ? 'This is your ' + FULL(d) + '. Clear the name to undo it.' : B.own ? 'You get one house drink. The name will move here from the ' + FULL(B.own.d) + '.' : 'You get one house drink. What\'ll you call it?', 'thin') + '</p><div><input id="houseName" aria-label="The name of your house drink" autocomplete="off" maxlength="' + CONFIG.prices.nameMax + '" value="' + esc(mine ? B.own.n : '') + '"><button data-name>' + T('Save') + '</button></div>' + '<p class="no" role="alert"' + (bad ? '' : ' hidden') + '>' + T('That name won\'t do here. Try another.', 'thin') + '</p></div>';
    if (sub === 'off') h += '<div class="mPick"><p>' + T(others.length ? LINE[on()[d]] + ' can\'t be empty. What goes on instead?' : 'You don\'t have anything else to pour here yet.', 'thin') + '</p>' + others.map(o => { const c = isFresh(o) ? D[o].intro : 0; return '<button data-put="' + on()[d] + ':' + o + '"' + (c > cashNow(lent.S) ? ' aria-disabled="true"' : '') + '><span>' + T(D[o].name) + '</span><span>' + T(c ? money(c) : 'Free') + '</span></button>'; }).join('') + '</div>';
    return wrap(h);
  }
  /* the level every price in a section stands at, or null when they differ */
  function levelNow(f) { for (const lv in CONFIG.prices.levels) { const m = {}; markAll(CONFIG, m, (d) => famOf(CONFIG, d) === f, lv); if (Object.keys(D).every(d => famOf(CONFIG, d) !== f || (m[d] || 0) === mark(d))) return lv; } return null; }
  function section([f, name, line], few) {
    const O = on(), I = info(), L = lent.S, ids = Object.keys(D).filter(d => famOf(CONFIG, d) === f && !ours(d));
    const lines = Object.keys(CONFIG.menu.lines).filter(l => CONFIG.menu.lines[l] === line), openLines = lines.filter(l => lineOpen(CONFIG, L.built, l));
    if (f === 'food' ? !L.built.kitchen : !openLines.length) {
      /* a section the pub does not have yet: what it needs, once that is not far off */
      const u = f === 'food' ? 'kitchen' : CONFIG.menu.needs[lines[0]], U = CONFIG.economy.upgrades[u]; if ((U.chapter || 1) > L.chapter + 1) return '';
      const ex = f === 'food' ? platesOf({ kitchen: 1 }) : lines.map(l => CONFIG.menu.start[l]);
      return '<section class="mSec soon" data-sec="' + f + '"><header><span class="ttl">' + T(name) + '</span></header><button class="mSoon" data-build="' + u + '"><span class="ex">' + T(ex.map(d => D[d].name).join(', ') + '.') + '</span><span class="ex">' + T('Needs the ' + U.name.toLowerCase() + ((U.chapter || 1) > L.chapter ? ', in Chapter ' + U.chapter : '') + '.', 'thin') + '</span></button></section>';
    }
    const served = f === 'food' ? platesOf(L.built) : ids.filter(d => d in O).sort((a, b) => lines.indexOf(O[a]) - lines.indexOf(O[b]));
    const rest = f === 'food' ? ids.filter(d => !served.includes(d)) : ids.filter(d => !(d in O)), ready = [], locked = [];
    for (const d of rest) (f === 'food' || needsOf(CONFIG, D[d].unlock, I).some(n => !n.ok) ? locked : ready).push(d);
    /* a drink only a story choice opens says nothing before then */
    const shown = ready.concat(locked.filter(d => !(D[d].unlock && D[d].unlock.flag))), n = more[f] ? shown.length : openId && shown.includes(openId) ? shown.length : few ? 2 : 0;
    const needs = (d) => f === 'food' ? 'Needs the ' + CONFIG.economy.upgrades.boards.name.toLowerCase() : (needsOf(CONFIG, D[d].unlock, I).find(q => !q.ok) || { label: '' }).label.replace(/ \(.*/, '').replace(/^/, 'Needs ').replace('Needs The ', 'Needs the ');
    const lv = levelNow(f);
    return '<section class="mSec" data-sec="' + f + '"><header><span class="ttl">' + T(name, 'fat') + '</span><button class="mAll" data-all="' + f + '" aria-expanded="' + (allOf === f) + '">' + T('All prices', 'thin') + '</button></header>'
      + (allOf === f ? '<div class="mSet">' + Object.keys(CONFIG.prices.levels).map(k => '<button data-level="' + f + ':' + k + '" class="' + (lv === k ? 'on' : '') + '" aria-pressed="' + (lv === k) + '">' + T(CONFIG.prices.levels[k].name) + '</button>').join('') + '</div>' : '')
      + served.map(d => lineOf(d, 'on', f === 'food' ? '' : LINE[O[d]])).join('')
      + shown.slice(0, n).map(d => { const lk = locked.includes(d); return lineOf(d, lk ? 'lock' : 'off', lk ? needs(d) : isFresh(d) ? 'In the cellar, ' + money(D[d].intro) + ' to stock' : 'In the cellar'); }).join('')
      + (shown.length > n || more[f] ? '<button class="mMore" data-more="' + f + '">' + T(more[f] ? 'Show less' : ready.length ? (shown.length - n) + ' more to choose from' : (shown.length - n) + ' more to unlock', 'thin') + '</button>' : '') + '</section>';
  }
  /* OURS: what the pub made up itself, and one line to start another. They are named where they are made, so nothing here offers to */
  function mine() {
    const L = lent.ours(), O = on(); if (!L) return ''; const ids = Object.keys(D).filter(d => ours(d) && d !== 'h0').sort((a, b) => (b in O) - (a in O) || b.slice(1) - a.slice(1)), U = CONFIG.economy.upgrades.mixers; if (!L.can() && (U.chapter || 1) > lent.S.chapter + 1) return '';
    const n = more.ours || openId && ids.includes(openId) && !(openId in O) ? ids.length : Math.max(1, ids.filter(d => d in O).length);
    return '<section class="mSec" data-sec="ours"><header><span class="ttl">' + T('Originals', 'fat') + '</span></header>' + ids.slice(0, n).map(d => lineOf(d, d in O ? 'on' : 'off', d in O ? LINE[O[d]] : 'In the cellar')).join('') + (ids.length > n || more.ours ? '<button class="mMore" data-more="ours">' + T(more.ours ? 'Show less' : (ids.length - n) + ' more originals', 'thin') + '</button>' : '')
      + '<button class="mSoon" data-ours><span class="ex">' + T(L.line() || 'Create your own drink') + '</span>' + (L.can() ? L.waits() ? '<span class="ex">' + T('It needs you!', 'thin') + '</span>' : '' : '<span class="ex">' + T('Needs the ' + U.name.toLowerCase() + '.', 'thin') + '</span>') + '</button></section>';
  }
  const clock = (m) => { const t = CONFIG.night.openMin + m, h = Math.floor(t / 60) % 24; return [(h + 11) % 12 + 1, h >= 12 ? ' PM' : ' AM']; };
  function pins() {
    const B = BOARD(), O = on(), star = B.star && (B.star in O || platesOf(lent.S.built).includes(B.star)) ? B.star : null, H = CONFIG.happy, P = lent.S.promo, a = clock(H.from), b = clock(H.to), hours = a[0] + ' to ' + b[0] + b[1], left = lent.S.gift.happy;
    let h = '<button class="mSpec ' + (star ? '' : 'none') + '" data-open="' + (star || '') + '">' + ring('<path d="M3 6C30 2 70 3 98 5C99 35 98 70 97 95C65 98 32 97 2 96C1 60 2 30 3 4"/>') + (star && !chalk ? '<svg class="foil' + (popped === 'star' ? ' pop' : '') + '" viewBox="0 0 24 24"><circle cx="12" cy="12" r="11" fill="#d9a93a" stroke="#8a5f16"/><path fill="#fff3c4" d="' + STAR + '" transform="translate(4 3.800) scale(.67)"/></svg>' : '') + '<span class="sm">' + T(lent.S.phase === 'open' ? 'Tonight\'s special' : 'Tomorrow\'s special') + '</span>'
      + (star ? '<span class="big' + (popped === 'star' ? ' pop' : '') + '">' + T(D[star].name + ' ' + money(price(star)), 'fat') + '</span><span class="sm">' + T('More people will order it', 'thin') + '</span>' : '<span class="sm">' + T('Tap a drink, then star it.', 'thin') + '</span>') + '</button>'
      + '<button class="mHappy ' + (P.happy ? 'on' : '') + '" data-happy="' + (P.happy ? 0 : 1) + '" aria-pressed="' + !!P.happy + '">' + ring('<path d="M50 -3L58 7L69 -1L73 9L88 5L88 18L100 21L93 34L103 41L94 50L103 59L92 65L99 78L88 82L88 96L74 92L69 102L58 94L50 104L42 93L31 101L26 91L11 97L11 83L-0 79L8 65L-3 59L5 50L-3 41L8 35L1 22L12 18L10 3L26 9L31 -2L42 6Z"/>') + '<span class="big">' + T('Happy hour', P.happy ? 'fat' : '') + '</span><span class="sm">' + T(hours, 'thin') + '</span><span class="sm st">' + T(P.happy ? 'On' : 'Off') + '</span></button>';
    if (P.happy) h += '<span class="wide" style="min-height:0;padding:2px 6px 0"><span class="sm">' + T('Cheaper drinks from ' + hours + '. More guests walk in.', 'thin') + '</span></span>';
    if (P.treat || left) h += '<button class="mHappy wide ' + (P.treat ? 'on' : '') + '" data-treat="' + (P.treat ? 0 : 1) + '">' + ring('<path d="M1 8C30 3 70 5 99 7C100 40 99 70 98 93C65 97 32 96 2 95C1 60 2 30 1 6"/>') + '<span class="big">' + T('Happy hour on the house') + '</span><span class="sm">' + T(P.treat ? 'On for ' + (lent.S.phase === 'open' ? 'tonight' : 'tomorrow') + ', at full price. Tap to save it for later.' : 'You have ' + left + '. Full price, one night. Tap to use one.', 'thin') + '</span></button>';
    return '<div class="mPins">' + h + '</div>';
  }
  const ORN = { pub: 'M8 15H44M84 15H120M52 8H71V24A3 3 0 0 1 68 27H55A3 3 0 0 1 52 24ZM71 12H75A3 3 0 0 1 78 15V19A3 3 0 0 1 75 22H71M52 13H71M57 17V23M61.500 17V23M66 17V23', lounge: 'M6 15H40M88 15H122M46 15C52 6 58 6 64 15C70 24 76 24 82 15M46 15C52 24 58 24 64 15C70 6 76 6 82 15', wine: 'M6 15H42M86 15H122M64 3V8M64 6C68 1 74 2 75 6C71 9 67 8 64 6M57 11A3.500 3.500 0 1 0 57.100 11M64 11A3.500 3.500 0 1 0 64.100 11M71 11A3.500 3.500 0 1 0 71.100 11M60.500 17A3.500 3.500 0 1 0 60.600 17M67.500 17A3.500 3.500 0 1 0 67.600 17M64 23A3.200 3.200 0 1 0 64.100 23', cocktail: 'M4 15H42M10 11H42M10 19H42M86 15H124M86 11H118M86 19H118M50 5H78L64 18ZM64 18V26M57 27H71M55 9H73' };
  function render() {
    const O = on(), few = Object.keys(O).length < 7, v = vibeProfile(CONFIG, lent.S.built, lent.S.layout), nm = CONFIG.vibes.names[v.top].toLowerCase(), pub = lent.S.layout.name || 'The pub';
    if (openId && !(openId in O) && sub) sub = null;
    el.className = 'mnu ' + (chalk ? 'mck' : 'mcd') + (fresh ? ' new' : ''); fresh = false;
    const keep = el.querySelector('#houseName'), typed = keep && sub === 'name' ? keep.value : null;
    el.innerHTML = '<div class="mHead">' + (chalk ? T(pub, 'nm fat') + '<svg class="un" viewBox="0 0 240 11" preserveAspectRatio="none" aria-hidden="true"><path d="M4 5C60 1 150 2 236 4C170 5 110 7 62 10"/></svg>' : '<svg class="orn" viewBox="0 0 128 30" aria-hidden="true"><path d="' + (ORN[type] || ORN.pub) + '"/></svg><b>' + esc(pub) + '</b><small>' + ({ wine: 'Wine and good company', cocktail: 'Shaken and stirred', lounge: 'Take your time' }[type] || (lent.S.built.kitchen ? 'Drinks and good food' : 'Cold drinks')) + '</small>') + '</div>'
      + (why ? '<p class="mWhy">' + T(why, 'thin') + '</p>' : '') + pins() + SECTIONS.map(s => section(s, few)).join('') + mine()
      + '<div class="mFoot">' + T('Your pub feels like ' + an(nm) + '. It brings in ' + DRAWS[v.top] + '.', 'thin') + '<span class="mBar" aria-hidden="true">' + Object.keys(v.share).map(t => '<i style="width:' + (v.share[t] * 100).toFixed(1) + '%;background:' + VIBE_COL[t] + '"></i>').join('') + '</span></div>';
    popped = null;
    const f = el.querySelector('#houseName'); if (f && typed != null) f.value = typed;
    /* the number that changed: the old one goes, the new one is written or stuck on */
    if (chg) { const row = el.querySelector('.mIt[data-d="' + chg.d + '"]'); if (row) for (const [q, was] of [['.mL .p', chg.a], ['.mStep .now', chg.b]]) { const t = row.querySelector(q); if (!t) continue; t.classList.add('chg'); if (q !== '.mL .p' || chalk) { const g = document.createElement('span'); g.className = 'ghost'; g.setAttribute('aria-hidden', 'true'); g.innerHTML = was; t.appendChild(g); setTimeout(() => g.remove(), 440); } } chg = null; }
  }
  /* A COMMAND IS TAKEN ON THE NEXT TICK. The menu shows what was asked at once and reads what the night has a moment later */
  let due = 0;
  function send(...c) { command(lent.S, ...c); clearTimeout(due); due = setTimeout(() => { wants = {}; if (!document.activeElement || document.activeElement.id !== 'houseName') lent.render(); }, 520); }
  function nudge(d, by) {
    const [lo, hi] = markRange(CONFIG, d), x = mark(d) + by; if (x < lo || x > hi) return;
    chg = { d, a: priceTag(d), b: T(money(price(d)), 'fat') }; wants[d] = x; send('mark', d, x); lent.tick(); render();
  }
  function saveName() {
    const f = el.querySelector('#houseName'), n = f.value; if (!nameOk(n)) { bad = true; render(); el.querySelector('#houseName').focus(); return; }
    bad = false; f.blur(); command(lent.S, 'dub', openId, n); sub = null; popped = 'name'; setTimeout(() => lent.named(), 160); setTimeout(() => lent.render(), 200);
  }
  el.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b || b.getAttribute('aria-disabled')) return; const q = b.dataset;
    if (q.open != null) { if (!q.open) return; const d = q.open, was = openId === d && !b.classList.contains('mSpec'); openId = was ? null : d; sub = null; bad = false; popped = was ? null : 'open'; render(); if (!was) show(d); return; }
    if (q.by) { nudge(openId, +q.by); return; }
    if ('star' in q) { const B = BOARD(), to = B.star === openId ? null : openId; command(lent.S, 'star', to); popped = 'star'; lent.tick(); setTimeout(() => lent.render(), 150); return; }
    if (q.sub) { sub = sub === q.sub ? null : q.sub; bad = false; render(); const f = el.querySelector('#houseName'); if (f) f.focus({ preventScroll: true }); show(openId, true); return; }
    if ('name' in q) { saveName(); return; }
    if (q.put) { const [l, d] = q.put.split(':'); command(lent.S, 'menu', l, d); openId = d; sub = null; popped = 'open'; setTimeout(() => { lent.render(); show(d); }, 150); return; }
    if (q.all) { allOf = allOf === q.all ? null : q.all; render(); return; }
    if (q.level) { const [f, k] = q.level.split(':'); command(lent.S, 'marks', f, k); lent.tick(); setTimeout(() => { lent.render(); for (const p of el.querySelectorAll('[data-sec="' + f + '"] .mIt:not(.mft):not(.mlk) .p')) p.classList.add('chg'); }, 150); return; }
    if (q.more) { more[q.more] = !more[q.more]; if (!more[q.more]) openId = null; render(); return; }
    if ('ours' in q) { lent.goOurs(); return; }
    if (q.build) { lent.build(q.build); return; }
    if (q.happy != null) { send('promo', 'happy', +q.happy); lent.tick(); setTimeout(() => lent.render(), 150); return; }
    if (q.treat != null) { command(lent.S, 'promo', 'treat', +q.treat); setTimeout(() => lent.render(), 150); }
  });
  el.addEventListener('keydown', (e) => { if (e.target.id === 'houseName') { e.stopPropagation(); if (e.key === 'Enter') saveName(); } });
  el.addEventListener('pointerdown', (e) => { if (e.target.id === 'houseName') e.stopPropagation(); });
  el.addEventListener('input', () => { if (bad) { bad = false; const p = el.querySelector('.no'); if (p) p.hidden = true; } });
  /* what was opened is on the screen, all of it that fits */
  function show(d, foot) {
    const row = el.querySelector('.mIt[data-d="' + d + '"]'), box = el.parentElement; if (!row || !box) return; const r = row.getBoundingClientRect(), l = box.getBoundingClientRect();
    let by = 0; if (foot || r.bottom > l.bottom) by = Math.max(0, Math.min(foot ? 1e4 : r.top - l.top - 8, r.bottom - l.bottom + 10)); if (r.top < l.top) by = r.top - l.top - 8; if (by) box.scrollBy({ top: by, behavior: lent.calm() ? 'auto' : 'smooth' });
  }
  /* the week's page is the same board, or a sheet in the same folder: its headings are lettered as the rest is */
  function letter(list) { if (chalk) for (const h of list.querySelectorAll('h4,.item b')) h.innerHTML = hand(h.textContent, 'fat'); }
  return { el, render, dress, wear, letter, look: () => ({ type, of: look && look.of }), open: (d) => { openId = d; sub = null; } };
}
