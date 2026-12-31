/* Run The Pub: AFTER HOURS. One session on a drink in the works, watched up close at the bar while the shop is open: after close, or in the morning (the owner: "make it suspenseful and
 * enjoyable watch"). Two or three of the crew at work, the rest looking on. Ideas pop off whoever had them and fly into four glasses. Every glass has a line on it, the best you have made so far.
 *
 * It loads late, from making.js. Drawing only: the rules worked all of it out before the curtain (`S.lw`, `craft` in lab.js), and it comes to the same watched, sped up or skipped.
 *   ses.play(o, then)    `o`: { lw, way, best, crew?, ink?, ask?, advise? }. `then` runs once, at the end: after the last session that is the moment to name it
 *     lw                 { id, n, of, last, aim, pours, beats: [{ who, stat, v, run?, hush?, sip? }], ask?, asked?, from, to }
 *     best               { taste, looks, kick, twist }, or null with nothing to beat yet
 *     ask(k)             the words of question `k`: [head, line, [[answer, label, what it does], ...]]
 *     advise(k, answer)  sends it, and gives back `lw` (or a promise of it). The rules answer a moment later, in the same `lw`: they are waited for
 *     at                 how many of its beats were watched already. It goes on from there, at the question when one is open
 *
 * THE HUSH. Before a burst (`run`) and before nothing at all (`hush`) the same thing happens to the frame: the same words, the same light, the same sound, for as long as `pace` says, which never
 * looks at which of the two it is. Nothing in `hold` may ask. The answer comes on the beat, in `won` and `lost`. */
import { late } from './late.js?v=9';
const { STATS, clamp, ease, back, mix, swell, split, createTally, fit, placesFor, pace, diceOf, nearTo, SESSION } = await late('./tally.js?v=1');

const PI = Math.PI, TAU = PI * 2, wave = (t, hz) => Math.sin(t * hz * TAU), FAST = 2.6, HEAD = 1.38;
/* what they say, never a word on how it will score */
const IDEAS = { taste: ['There it is.', 'Rounder.', 'A drop more.', 'Oh, yes.', 'Less of that.', 'Try it now.'], looks: ['Hold it up.', 'Look at that color.', 'Bigger ice.', 'Prettier.', 'Oh, it glows.', 'Turn it around.'],
  kick: ['Stronger.', 'More bite.', 'I felt that.', 'Hello!', 'Wakes you up.', 'My ears are warm.'], twist: ['Hear me out.', 'What if...', 'Trust me.', 'Who put that in?', 'Weird. Good weird.', 'My aunt does this.'] };
const WAIT = ['Wait.', 'Hang on.', 'Hold on.', 'Nobody move.', 'Shh.', 'Hmm.'];
const LOST = ['Nope. Gone.', 'Lost it.', 'I was just hungry.', 'It was a sneeze.', 'No. That\'s soup.', 'Forgot it. Sorry.', 'Never mind.', 'That was a dream I had.'];
const SAYS = { taste: ['Mmm.', 'Oh, that\'s nice.'], looks: ['So pretty.', 'Look at that!'], kick: ['Whoa.', 'That one bites.'], twist: ['Huh. I like it.', 'Didn\'t see that coming.'] };
const DONE = ['Good. Lights out.', 'Same again soon.', 'That\'ll do.', 'I\'m sleeping on it.', 'We\'re onto something.'];
/* only for a page that brings no words of its own */
const PLAIN_ASK = (k) => k === 1 ? ['First taste', 'You try a spoonful. What does it need?', [['push', 'Push the kick', 'More Kick, a little less Taste.'], ['smooth', 'Smooth it out', 'More Taste, less Kick.'], ['leave', 'Leave it', 'It\'s good as it is.']]] : ['Last touch', 'How does it end?', [['dress', 'Dress it up', 'Much more Looks.'], ['odd', 'Try something odd', 'Much more Twist, a little less Taste.'], ['simple', 'Keep it simple', 'A little more Taste.']]];

/* ================================================================ WHOEVER IS NOT AT IT: ways to stand and look on. `k` how far into it, `t` the seconds, `E.side` which way the middle of the room is */
const turn = (R, k, x, y = 0, z = 0) => { R.neck.rotation.x += x * 0.6 * k; R.head.rotation.x += x * 0.5 * k; R.head.rotation.y += y * k; R.head.rotation.z += z * k; };
const WATCH = {
  lean(R, k, t, E) { R.spine.rotation.x += 0.07 * k; R.reach(R.L, R.chest, -13, 3.5, 16, k); R.reach(R.Rt, R.chest, 13, 3.5, 16, k); turn(R, k, 0.05 + wave(t, 0.21) * 0.02, E.side * (0.2 + wave(t, 0.13) * 0.12), 0.03); return { eyes: 0, mouth: 1, lift: 0.4 }; },
  chin(R, k, t, E) { R.reach(R.Rt, R.chest, 4.5, 22, 15.5, k); R.reach(R.L, R.chest, 5, 8, 14, k); turn(R, k, -0.03, E.side * 0.18, 0.1 + wave(t, 0.17) * 0.05); return { eyes: 0, mouth: 0, lift: 0.7, holdR: 0 }; },
  cross(R, k, t, E) { R.reach(R.L, R.chest, 7, 11, 13.5, k); R.reach(R.Rt, R.chest, -7, 13.5, 14.5, k); turn(R, k, 0.03 + Math.max(0, wave(t, 0.5)) * 0.09 * (t % 5 > 3 ? 1 : 0), E.side * 0.16); return { eyes: 0, mouth: t % 5 > 3 ? 1 : 0, lift: 0.3 }; },
  peer(R, k, t, E) { const s = wave(t, 0.23); R.spine.rotation.x += 0.15 * k; R.spine.rotation.z += s * 0.07 * k; R.reach(R.L, R.chest, -13, 5, 14, k); R.reach(R.Rt, R.chest, 13, 5, 14, k); turn(R, k, 0.06, E.side * 0.24, s * 0.13); return { eyes: 0, mouth: s > 0.4 ? 2 : 0, lift: 1 }; },
  drum(R, k, t, E) { const u = t % 3.4 < 2.1 ? 1 : 0; R.reach(R.L, R.chest, -13, 4 + Math.abs(wave(t, 2.4)) * 2 * u, 16, k); R.reach(R.Rt, R.chest, 13, 4 + Math.abs(wave(t + 0.2, 2.4)) * 2 * u, 16, k); turn(R, k, wave(t, 2.4) * 0.03 * u, E.side * 0.12, wave(t, 1.2) * 0.05 * u); return { eyes: u ? 3 : 0, mouth: 1, lift: 0.8 }; },
  hips(R, k, t, E) { R.reach(R.L, R.hips, -13.5, 6, 3, k); R.reach(R.Rt, R.hips, 13.5, 6, 3, k); R.spine.rotation.y += E.side * 0.1 * k; turn(R, k, -0.02, E.side * 0.14, wave(t, 0.19) * 0.06); return { eyes: 0, mouth: 1, lift: 0.5 }; },
};
/* ================================================================ WHAT HAPPENS TO THEM. `L` is how much of it there is, `E.low`: somebody's face is behind them, so no hand goes over the shoulder */
const REACT = {
  idea(R, L, t, E) { const h = t < 0.34 ? Math.sin(t / 0.34 * PI) * 0.05 : 0; R.root.position.y += h * L; R.reach(R.L, R.chest, -19, E.low ? 21 : 30 + wave(t, 1.6), 10, L); turn(R, L, -0.1, 0, -0.07); return { eyes: t > 0.4 ? 3 : 0, mouth: t < 0.4 ? 2 : 1, lift: 1, holdL: 0 }; },
  /* the held breath: one finger goes up by itself, the eyes go to the ceiling, and that is all that moves */
  hold(R, L, t) { const u = ease(t / 0.7); R.spine.rotation.x += -0.05 * L; R.reach(R.L, R.chest, -17, mix(8, 20, u) + wave(t, 5) * 0.12, 12, L); R.reach(R.Rt, R.chest, 9, 6, 13, L); turn(R, L, -0.2 * u, 0.05 * wave(t, 0.4), 0.09 * u); return { eyes: 0, mouth: t > 0.5 ? 0 : 2, lift: 1, holdL: 0 }; },
  cheer(R, L, t, E) { const b = Math.abs(wave(t, 1.7)); R.root.position.y += b * 0.05 * L; R.reach(R.L, R.chest, -18, E.low ? 18 + b * 4 : 36 + b * 4, 8, L); R.reach(R.Rt, R.chest, 18, E.low ? 18 + b * 4 : 36 + b * 4, 8, L); turn(R, L, -0.1, E.side * 0.12, wave(t, 1.7) * 0.06); return { eyes: 3, mouth: 2, lift: 1, holdL: 2, holdR: 2 }; },
  clap(R, L, t, E) { const c = Math.abs(wave(t, 2)) * 7; R.reach(R.L, R.chest, -2 - c, 13, 17, L); R.reach(R.Rt, R.chest, 2 + c, 13, 17, L); turn(R, L, -0.03, E.side * 0.24, 0.05); return { eyes: 3, mouth: 1, lift: 1, holdL: 0, holdR: 0 }; },
  laugh(R, L, t, E) { const s = wave(t, 4.2) * Math.exp(-t * 0.5); R.chest.rotation.x += s * 0.045 * L; R.root.position.y += Math.abs(s) * 0.012 * L; R.reach(R.L, R.chest, -2, 5, 15, L); R.reach(R.Rt, R.chest, 14, 5, 13, L); turn(R, L, -0.14 + s * 0.05, E.side * 0.14, 0.1); return { eyes: 3, mouth: 2, lift: 1 }; },
  shrug(R, L, t) { const u = ease(t / 0.2) * ease((1.1 - t) / 0.3); R.reach(R.L, R.chest, -20, 13 + u * 4, 11, L * Math.max(0.3, u)); R.reach(R.Rt, R.chest, 20, 13 + u * 4, 11, L * Math.max(0.3, u)); turn(R, L, 0.02, 0, 0.18 * u); return t < 1 ? { eyes: 0, mouth: 0, lift: 0.9, holdL: 2, holdR: 2 } : { eyes: 3, mouth: 2, lift: 1 }; },
  yawn(R, L, t) { const u = swell(t, 2.2, 0.7, 0.5); R.spine.rotation.x += -0.08 * u * L; R.reach(R.Rt, R.chest, 3, mix(12, 24, u), 17, L); turn(R, L, -0.18 * u, 0, 0.06); return u > 0.35 ? { eyes: 3, mouth: 2, lift: 1, holdR: 2 } : { eyes: 0, mouth: 0, lift: 0 }; },
  whisper(R, L, t, E) { R.spine.rotation.y += E.near * 0.18 * L; R.reach(E.near > 0 ? R.Rt : R.L, R.chest, E.near * 9, 21, 15, L); turn(R, L, 0, E.near * 0.42, E.near * -0.1); return { eyes: t % 1 > 0.7 ? 3 : 0, mouth: t % 0.4 > 0.2 ? 2 : 1, lift: 0.8 }; },
  nod(R, L, t, E) { turn(R, L, 0.03 + Math.max(0, wave(t, 1.6)) * 0.16, E.side * 0.12); return { eyes: 3, mouth: 1, lift: 0.8 }; },
  sip(R, L, t) { const up = ease(t / 0.24) * ease((0.82 - t) / 0.2); R.reach(R.Rt, R.chest, 7, 15, 14, L); if (up > 0) { turn(R, L, -0.16 * up); R.reach(R.Rt, R.head, 1, 2.4, 16.5, up * L); } return up > 0.5 ? { eyes: 3, mouth: 0, lift: 0.5, holdR: 1 } : { eyes: t > 0.7 ? 3 : 0, mouth: 1, lift: 0.8, holdR: 1 }; },
};
/* how a sip goes down at the tasting. `q` is the seconds since the glass came off the lips, `m` how far into it */
const GULP = {
  yum(R, q, m) { const b = Math.sin(q * 7) * Math.exp(-q * 1.1); R.head.rotation.z += 0.12 * b; R.hips.position.y += Math.abs(b) * 0.02; R.reach(R.L, R.chest, -11, 20 + b * 1.5, 13, m); return { eyes: 3, mouth: 1, lift: 1, holdR: 1, holdL: 0 }; },
  wow(R, q, m) { R.root.position.y += q < 0.3 ? Math.sin(q / 0.3 * PI) * 0.08 : 0; R.neck.rotation.x -= 0.1 * m; R.reach(R.L, R.chest, -20, 20, 10, m); return { eyes: 0, mouth: 2, lift: 1, holdR: 1, holdL: 2 }; },
  kick(R, q, m) { const b = Math.exp(-q * 3) * m; R.head.rotation.y += Math.sin(q * 38) * 0.22 * b; R.chest.rotation.z += Math.sin(q * 38) * 0.05 * b; return q < 0.62 ? { eyes: 3, mouth: 3, lift: 0.2, holdR: 1 } : { eyes: 0, mouth: 2, lift: 1, holdR: 1 }; },
  huh(R, q, m) { R.head.rotation.z += 0.22 * m; R.head.rotation.x -= 0.05 * m; R.reach(R.L, R.chest, -5, 22, 15.5, m); return { eyes: 0, mouth: q > 0.5 ? 1 : 0, lift: 1, holdR: 1, holdL: 0 }; },
};
const JOBS = { shake: [[0.06, 0.16, 0.26, 0.36, 0.46, 0.56], 7, 'shake'], stir: [[0.02, 0.2, 0.38, 0.54], 7, 'stir'], muddle: [[0.01, 0.31], 7, 'muddle'], flame: [[0.5], 2.6, 'flame'], build: [[0.12], 4.6, 'pour'] };

const CSS = `
.mwSkip{position:absolute;right:calc(10px + env(safe-area-inset-right,0px));top:calc(10px + var(--st,0px));min-width:64px;min-height:44px;padding:0 16px;border:0;border-radius:22px;background:rgba(24,11,5,.62);box-shadow:inset 0 0 0 1.5px rgba(255,220,160,.35);color:#fff3df;font:800 15px Figtree,system-ui,sans-serif;pointer-events:auto;cursor:pointer}
.mwFast{position:absolute;left:calc(14px + env(safe-area-inset-left,0px));top:calc(10px + var(--st,0px));line-height:44px;color:#fff3df;font:800 14px/44px Figtree,system-ui,sans-serif;text-shadow:0 1px 3px #000}
.mwHush{position:absolute;left:-2600px;top:-2600px;width:5200px;height:5200px;opacity:0;background:radial-gradient(circle,rgba(8,3,1,0) 150px,rgba(8,3,1,.74) 480px)}#mwScene.ses .mwTitle{text-align:center}body.mwQ .mwDot{opacity:0}
.mwRack.ses{--w:58px;--h:70px;gap:12px;padding:12px 18px 9px}.mwRack.ses .mwCell{min-width:64px}.mwRack.ses span{font-size:21px;line-height:24px}
.mwAsk{position:absolute;left:50%;bottom:calc(14px + var(--sb,0px));width:min(362px,calc(100% - 20px));box-sizing:border-box;border-radius:18px;padding:12px 14px 14px;color:#fff3df;text-align:center;pointer-events:auto;font-family:Figtree,system-ui,sans-serif}
.mwAsk b{display:block;font:900 22px/1.15 Fraunces,Georgia,serif}.mwAsk p{margin:2px 0 9px;font-weight:650;font-size:15px;line-height:1.35;color:#f1dcbd}.mwAsk div{display:flex;flex-direction:column;gap:7px}
.mwAsk button{min-height:50px;border:0;border-radius:13px;padding:6px 10px;background:linear-gradient(180deg,#fff3da,#f0d6a4);box-shadow:inset 0 1px 0 #fff,0 3px 0 #9a6a30;color:#33190c;font:850 16px/1.2 Figtree,system-ui,sans-serif;cursor:pointer}.mwAsk button.on{background:linear-gradient(180deg,#ffd27a,#f0a53a)}.mwAsk small{display:block;font:650 13px/1.25 Figtree,system-ui,sans-serif;color:#6a4322}
@media (orientation:landscape) and (max-height:520px){.mwRack.ses{--w:40px;--h:44px;padding:7px 14px 5px;gap:10px;bottom:calc(6px + var(--sb,0px))}.mwRack.ses .mwCell{flex-direction:row;gap:6px;min-width:84px}.mwRack.ses span{font-size:18px}
 .mwAsk{width:min(700px,calc(100% - 20px));padding:7px 12px 10px;bottom:calc(6px + var(--sb,0px))}.mwAsk b{display:inline;font-size:18px}.mwAsk p{display:inline;margin:0 0 0 8px;font-size:14px}.mwAsk div{flex-direction:row;margin-top:6px}.mwAsk button{flex:1}}
@media (min-width:900px) and (min-height:521px){.mwRack.ses{--w:76px;--h:92px;gap:18px;padding:16px 26px 12px}.mwRack.ses .mwCell{min-width:92px}.mwRack.ses span{font-size:27px;line-height:30px}.mwSkip{font-size:17px;right:22px;top:20px;min-width:84px}.mwFast{font-size:17px;left:26px;top:20px}
 .mwAsk{width:760px;padding:16px 22px 20px}.mwAsk b{font-size:30px}.mwAsk p{font-size:17px}.mwAsk div{flex-direction:row}.mwAsk button{flex:1;min-height:70px;font-size:18px}.mwAsk small{font-size:15px}}`;

export function createSession(api) {
  const { css, div, stage, noise } = api; document.head.appendChild(document.createElement('style')).textContent = CSS;

  function play(o, then) {
    let lw = o.lw; const room = api.room, calm = api.calm, seed = lw.id + ':' + lw.n, dice = (...a) => diceOf(seed, ...a), pick = (L, ...a) => L[Math.floor(dice(...a) * L.length) % L.length], best = o.best || null, bestOf = (i) => (best && best[STATS[i]]) | 0, num = (v) => STATS.map((k, i) => (v[k] != null ? v[k] : v[i]) | 0);
    const from = num(lw.from), at0 = o.at | 0, x = from.slice(); if (at0) { x[Math.max(0, STATS.indexOf(lw.aim))] += lw.pours | 0; for (const b of lw.beats.slice(0, at0)) x[Math.max(0, STATS.indexOf(b.stat))] += b.v; }
    const x0 = x.slice(), tally = createTally(x0), tall = innerWidth < innerHeight, flat = !tall && innerHeight < 521, ink = o.ink || api.renderer.ink(0xd8862e);

    /* ------------------------------------------------ WHO STANDS WHERE: dealt again for every session. You are always at the counter */
    const everyone = o.crew || api.crew(), has = (c) => lw.beats.some(b => b.who === c.who), all = everyone.length > 7 ? [everyone[0], ...everyone.slice(1).sort((a, b) => has(b) - has(a)).slice(0, 6)] : everyone, n = all.length, spots = placesFor(n, tall), front = spots.filter(s => !s[3]).length, rest = all.slice(1).map((c, i) => [dice('deal', c.who || i), c]).sort((a, b) => a[0] - b[0]).map(q => q[1]), mine = Math.floor(dice('you') * Math.min(front, 3));
    const P = []; for (let i = 0; i < n; i++) { const c = i === mine ? all[0] : rest.shift(), [px, py, lift, row] = spots[i]; P.push({ c, i, key: 's' + i, who: c.who || (i === mine ? 'me' : 'x' + i), x: px, y: py, lift, row, kind: 'lean', want: 'lean', k: 0, t: dice('t', i) * 6, re: null, kit: -1, look: 0, E: { side: 0, near: 1, low: !row && spots[n - 1][3] > 0 } }); }
    { const L = P.slice().sort((a, b) => a.y - b.y), mid = 6.6; for (const p of P) { p.E.side = clamp((mid - p.y) * 0.9, -1, 1) || 0; const b = L.filter(q => q !== p && q.row === p.row).sort((a, b) => Math.abs(a.y - p.y) - Math.abs(b.y - p.y))[0]; p.E.near = b && b.y > p.y ? 1 : -1; } }
    const by = (who) => P.find(p => p.who === (who === 'you' ? 'me' : who)) || P[Math.floor(dice('who', who) * n)], me = P[mine];
    /* two or three at work, whoever has a hand on the counter first. Which of them is on the drink itself goes round */
    const hands = P.filter(p => !p.row).sort((a, b) => Math.abs(a.y - 6.6) - Math.abs(b.y - 6.6)).slice(0, n > 3 ? 3 : 2).concat(tall && n > 2 ? P.filter(p => p.row === 1).slice(0, 1) : []), way = o.way || 'build', side = ['polish', 'note', way === 'build' ? 'stir' : 'build'].map(k => [dice('job', k), k]).sort((a, b) => a[0] - b[0]).map(q => q[1]); hands.forEach((p, i) => { p.kit = i; });
    let round = -1, yawned = dice('yawn') > 0.45;
    const direct = (r) => {
      if (r === round) return; round = r; /* whoever is at it in the back row has a dry glass or the pad: a bottle or a shaker would be over the head in front */ const back2 = hands.find(p => p.row), quiet = back2 && side.find(k => k === 'polish' || k === 'note'), jobs = [way, ...side.filter(k => k !== quiet)], F = hands.filter(p => !p.row), turnOf = Math.floor(dice('first') * F.length) + Math.floor(r / 2);
      if (back2) back2.want = quiet; F.forEach((p, i) => { p.want = jobs[(i + turnOf) % F.length]; }); for (const p of P) if (!hands.includes(p)) { const L = Object.keys(WATCH).filter(k => k !== p.want); p.want = pick(L, 'watch', p.i, r); }
      const idle = P.filter(p => !hands.includes(p) && !p.re); if (r && idle.length && !hush && dice('aside', r) < 0.5) { const p = idle[Math.floor(dice('aside who', r) * idle.length)]; if (!yawned) { yawned = true; react(p, 'yawn', 2.2); } else if (n > 2) react(p, 'whisper', 2); }
    };
    const react = (p, kind, len, wait = 0) => { p.re = { kind, len, t: -wait }; };

    /* ------------------------------------------------ THE FRAME: every head there is, the counter in front of them, over the four glasses. The same for the work and the tasting */
    let rack = null, foot = 0, view = null, low = null, lowK = 0; const dim = [], hid = [], eye = api.stage3.camera, near0 = eye.near, lens = (n) => { eye.near = n; eye.updateProjectionMatrix(); }; let unfold = null;
    const place = (bottom) => { const W = innerWidth, H = innerHeight; return fit({ a: -0.22, tilt: tall ? 0.4 : flat ? 0.24 : 0.28, fov: 30, W, H, min: 3.4, rect: [tall ? 18 : 24, tall ? 100 : flat ? (n > 4 ? 58 : 46) : 96, W - (tall ? 18 : 24), bottom], pts: P.flatMap(p => [[p.x, p.y, p.lift + HEAD, 0.43], ...(p.row ? [] : [[2.2, p.y, 1.08, 0]])]) }); };
    const spot = { x: 1, y: 6.6, h: 1.5 }; let hush = null, hushK = 0, tense = 0;
    const cam = (t) => {
      const A = view, B = low || view, k = ease(lowK), at = A.at.map((v, i) => mix(v, B.at[i], k)), look = A.look.map((v, i) => mix(v, B.look[i], k)); if (calm()) return { at, look, fov: 30 };
      const q = ease(hushK), m = (1 + 0.07 * (1 - ease(t / 3.5))) * (1 - (flat ? 0.12 : 0.26) * q) * (1 - 0.03 * tense), sh = [spot.x - look[0], spot.y - look[1], spot.h - look[2]].map(v => v * 0.5 * q), sway = Math.sin(t * 0.32) * 0.03 * (1 - q);
      return { at: at.map((v, i) => look[i] + (v - look[i]) * m + sh[i] + (i === 1 ? sway : 0)), look: look.map((v, i) => v + sh[i]), fov: 30 };
    };
    const pt = {}, screen = (sx, sy, h) => { api.renderer.project(sx, sy, h, pt); return [pt.x, pt.y]; };
    /* where a point of theirs starts: out of their hands at the counter, or over the head of somebody behind */
    const hop = (p) => { if (!p.row) { const h = screen(2.05, p.y + 0.05, 1.04); return [h[0], h[1], 1]; } const f = api.faceOf(p.key); return f ? [f[0], Math.max(24, f[1] - f[2] - 14), 0] : [innerWidth / 2, innerHeight / 3, 0]; };

    /* ------------------------------------------------ WHAT IS SAID. The front ones speak on the counter under them, whoever stands behind over everybody's heads. Nothing sits on a face */
    const tags = [];
    const says = (p, text, stat, len = 1.35, up = !!p.row) => { for (const g of tags) if (g.p === p) g.end = Math.min(g.end, g.t + 0.1); const e = div('mwTag' + (up ? '' : ' dn'), stage, (stat ? api.STAT[stat][2] : '') + '<b></b>'); if (stat) e.style.setProperty('--c', api.STAT[stat][1]); else e.style.paddingLeft = '12px'; e.lastChild.textContent = text; e.style.display = 'flex'; tags.push({ p, up, e, t: 0, end: len, w: e.offsetWidth, h: e.offsetHeight }); };
    const hushed = () => { for (const g of tags) g.end = Math.min(g.end, g.t + 0.12); };
    const stepTags = (dt) => {
      const F = P.map(p => api.faceOf(p.key)), over = Math.min(...F.filter(Boolean).map(f => f[1] - f[2])), under = Math.max(...P.map((p, i) => (F[i] && !p.row ? F[i][1] + F[i][2] : 0)));
      for (const g of tags) { g.t += dt; const f = F[g.p.i]; g.x = clamp((f ? f[0] : innerWidth / 2) - g.w / 2, 8, innerWidth - g.w - 8); g.tip = clamp((f ? f[0] : 0) - g.x, 16, g.w - 16); }
      tags.forEach((g, i) => {
        for (let j = i + 1; j < tags.length; j++) { const u = tags[j]; if (u.up === g.up && g.x < u.x + u.w + 6 && u.x < g.x + g.w + 6) g.end = Math.min(g.end, g.t + 0.1); }
        const k = calm() ? 1 : back(Math.min(1, g.t / 0.22), 1.6), y = g.up ? Math.max(6, over - g.h - 12) : Math.max(under + 9, Math.min(screen(2.3, g.p.y, 1.08)[1] + 6, foot - g.h - 9)); if (g.t <= dt && api.crowded(g.x, y, g.x + g.w, y + g.h)) g.t = 0; g.e.style.setProperty('--tip', g.tip.toFixed(1) + 'px'); css(g.e, 'opacity', g.t ? String(ease((g.end - g.t) / 0.16).toFixed(3)) : '0'); css(g.e, 'transform', 'translate(' + g.x.toFixed(1) + 'px,' + y.toFixed(1) + 'px) scale(' + Math.max(0.01, k).toFixed(3) + ')');
      });
      for (let i = tags.length; i--;) if (tags[i].t >= tags[i].end) { tags[i].e.remove(); tags.splice(i, 1); }
    };
    let title = null, titleT = 0, titleN = 0; const head = (text, len) => { title.textContent = text; titleT = 0; titleN = len; };

    /* ------------------------------------------------ IT COMES IN. `todo` is what is due, by the session's own clock `c` */
    let c = 0, todo = [], st = 'work', fast = false, sipAt = 0; const pull = () => (fast && st !== 'ask' && st !== 'told' ? FAST : 1); const due = (t, f) => { let i = todo.length; while (i && todo[i - 1][0] > t) i--; todo.splice(i, 0, [t, f]); };
    const give = (p, i, v, many = Math.min(3, v)) => { x[i] += v; tally.set(x); const at = hop(p); split(v, many).forEach((q, k, L) => api.launch({ i, v: q, tally, x0: at[0], y0: at[1], hop: at[2] ? 14 : at[1] < 90 ? 6 : 34, lean: (k - (L.length - 1) / 2) * (at[2] ? 46 : 60), wait: k * 0.1, len: 1.05, mute: k > 0 })); };
    const passed = STATS.map((_, i) => !bestOf(i) || x0[i] >= bestOf(i)), rang = [0, 0, 0, 0], flags = [9, 9, 9, 9];
    const statOf = (b) => Math.max(0, STATS.indexOf(b.stat));
    const idea = (b, i, room_) => { const p = by(b.who), s = statOf(b); if (!b.sip) react(p, 'idea', 0.95); give(p, s, b.v); if (b.sip) says(p, pick(SAYS[b.stat], 'sip', i), b.stat, 1.5); else if (room_ > 0.72 && dice('talk', i) < 0.62) due(c + 0.4, () => { if (!hush) says(p, pick(IDEAS[b.stat], 'say', i), b.stat); }); for (const q of P) if (q !== p && !q.re && !hands.includes(q) && dice('see', i, q.i) < 0.3) react(q, 'nod', 0.9, 0.25); };
    /* NOTHING IN HERE MAY LOOK AT WHICH IT IS */
    const hold = (who, i, len) => { const p = by(who); hush = { p, t: 0, len }; hushed(); STATS.forEach((_, i) => { if (flags[i] < 8) { flags[i] = 9; rack.flag(i, ''); } }); react(p, 'hold', 60); for (const q of P) if (q !== p) q.re = null; noise.breath(len / pull()); says(p, pick(WAIT, 'wait', i), null, len, !!p.row || !tall && front === n);   // from this near the counter is gone from a wide screen: over their heads instead
    };
    const won = (b) => { const p = by(b.who), s = statOf(b); hush = null; hushed(); react(p, 'eureka', 1.7); x[s] += b.v; tally.set(x); api.inspire(p.key, s, b.v, b.run, tally, () => hop(p), () => hushK > 0.02); P.forEach((q, j) => { if (q !== p) react(q, dice('joy', c, j) < 0.55 ? 'cheer' : 'clap', 1.15 + dice('joy2', j) * 0.5, 0.12 + dice('joy3', j) * 0.25); }); };
    const lost = (b, i) => { const p = by(b.who); hush = null; hushed(); react(p, 'shrug', 1.9); noise.lost(i); says(p, pick(LOST, 'lost', i), null, 1.7); due(c + (p.row ? 1.5 : 0.55), () => give(p, statOf(b), b.v)); P.forEach((q, j) => { if (q !== p && dice('laugh', i, j) < 0.8) react(q, 'laugh', 1.2 + dice('l2', j) * 0.4, 0.45 + dice('l3', j) * 0.3); }); };
    const sipIt = (b) => { const p = by(b.who); react(p, 'sip', 1.5); noise.sip(1); };
    function run(a, part, lead) {
      const B = lw.beats.slice(a), T = pace(B, { seed, at: a, part, lead }), t0 = c;
      B.forEach((b, k) => { const { t, pay } = T.at[k], next = (T.at[k + 1] || { t: T.end }).t; if (b.run || b.hush) { due(t0 + t, () => hold(b.who, a + k, pay - t)); due(t0 + pay, () => (b.run ? won(b, a + k) : lost(b, a + k))); } else { if (b.sip) due(t0 + t, () => sipIt(b)); due(t0 + pay, () => idea(b, a + k, next - pay)); } });
      due(t0 + T.end + (lw.ask ? 0.5 : 0), () => land(lw.ask ? ask : close));
    }

    /* ------------------------------------------------ THE QUESTION waits for you, however long */
    let card = null, askT = 0, told = null;
    /* what is still in the air lands first: nothing falls on the card */
    const land = (f) => { if (api.points()) due(c + 0.1, () => land(f)); else f(); };
    function ask() {
      const k = lw.ask, [h, line, opts] = (o.ask || PLAIN_ASK)(k); st = 'ask'; todo = []; hushed(); askT = 0; css(skip, 'display', 'none'); css(quick, 'display', 'none'); noise.hop();
      document.body.classList.add('mwQ'); card = div('mwAsk wood', stage, '<b></b><p></p><div>' + opts.map(q => '<button data-a="' + q[0] + '">' + q[1] + '<small>' + q[2] + '</small></button>').join('') + '</div>'); card.setAttribute('role', 'dialog'); card.setAttribute('aria-label', h + '. ' + line); card.querySelector('b').textContent = h; card.querySelector('p').textContent = line; low = place(card.offsetTop - (flat ? 8 : 16));
      for (const p of P) p.want = p.row || !hands.includes(p) ? pick(['chin', 'peer', 'lean', 'cross'], 'ask', p.i) : p.want; react(me, 'sip', 1.6);
      card.addEventListener('click', (e) => {
        e.stopPropagation(); const b = e.target.closest('button'); if (!b || st !== 'ask') return; st = 'told'; b.classList.add('on'); const q = opts.find(q => q[0] === b.dataset.a), T = told = { t: 0, was: lw.beats.length, say: q[1] + '.', w: null };
        Promise.resolve().then(() => o.advise && o.advise(k, q[0])).catch(() => null).then(w => { T.w = w && w.beats ? w : { ...lw, ask: 0 }; });
      });
      const first = card.querySelector('button'); if (first) first.focus({ preventScroll: true });
    }
    /* the answer is in, and the rules have worked out the rest of it. Never heard back: it is as if nothing was said */
    function onward() {
      const T = told; told = null; lw = T.w && !T.w.ask ? T.w : { ...lw, ask: 0 }; card.remove(); card = null; document.body.classList.remove('mwQ'); st = 'work'; css(skip, 'display', 'block'); css(quick, 'display', 'block'); noise.point(1, 1); says(me, T.say, null, 1.5);
      for (const p of P) if (p !== me) react(p, 'nod', 1, 0.15 + dice('n', p.i) * 0.3); run(Math.min(T.was, lw.beats.length), 0.5, 1.1);
    }

    /* ------------------------------------------------ THE END of it, or the tasting when it was the last */
    const got = () => { const to = num(lw.to); for (let i = 0; i < 4; i++) x[i] = Math.max(x[i], to[i]); tally.set(x); };
    const sums = (on) => STATS.forEach((_, i) => due(c + 0.15 + i * 0.12, () => { const v = x[i] - from[i]; flags[i] = 9; rack.flag(i, on && v > 0 ? '+' + v : '', !!bestOf(i) && x[i] > bestOf(i)); if (on && v > 0) noise.point(i, 0); }));
    const over = () => { st = 'gone'; if (api.scene) api.scene.over = true; };
    function close(quickly) {
      hush = null; got(); todo = []; if (lw.last && !quickly) { taste(); return; } st = 'close'; const left = (lw.of | 0) - (lw.n | 0); sums(true); hushed();
      if (!quickly) { head(left > 0 ? 'Good work, everyone.' : 'That\'s the one.', 3); says(pick(P.filter(p => !p.row), 'bye'), left === 2 ? 'Two more to go.' : left > 1 ? left + ' more to go.' : left === 1 ? 'One more to go.' : pick(DONE, 'bye'), null, 2.6); P.forEach((p, j) => react(p, pick(['clap', 'cheer', 'nod', 'yawn'], 'end', j), 1.7, 0.1 + dice('e', j) * 0.4)); } due(c + (quickly ? 1.5 : SESSION.close), over);
    }
    /* A SIP EACH, in turns, front and back. Each says what they got the most of */
    let turns = [], each = 0; const top = () => STATS.map((_, i) => i).sort((a, b) => x[b] - x[a] || a - b);
    function taste() {
      st = 'taste'; sipAt = c + 0.5; each = Math.min(0.8, 3.1 / n); hushed(); sums(true); due(c + 1.9, () => STATS.forEach((_, i) => rack.flag(i, ''))); head('A sip each.', 1.7); const A = P.filter(p => !p.row), B = P.filter(p => p.row), W = top(); turns = []; while (A.length || B.length) { if (A.length) turns.push(A.splice(Math.floor(dice('sa', A.length) * A.length), 1)[0]); if (B.length) turns.push(B.splice(Math.floor(dice('sb', B.length) * B.length), 1)[0]); }
      turns.forEach((p, k) => { p.re = null; p.want = 'glass'; p.sip = 0.55 + k * each; p.stat = W[k % 4]; p.gulp = ['yum', 'wow', 'kick', 'huh'][p.stat]; due(sipAt + p.sip + 0.1, () => noise.sip(k)); due(sipAt + p.sip + 0.7, () => { rack.hit(p.stat, 3); noise.point(p.stat, 0); says(p, SAYS[STATS[p.stat]][(k >> 2) + (dice('w') > 0.5 ? 1 : 0) & 1], STATS[p.stat], k >= n - 2 ? 9 : 1.5); }); });
      due(sipAt + 0.55 + (n - 1) * each + 2.1, over);
    }

    /* ------------------------------------------------ EACH OF THEM, each frame: the job, a lean toward whatever is going on, and what just happened to them */
    let frame = 0; const heard = { t: 0 };
    const pose = (p) => (R) => {
      let f, L = 0; const re = p.re, q = p.k;
      if (re && re.t >= 0) L = swell(re.t, re.len, 0.13, 0.28);
      if (p.kind === 'glass') f = sipping(p, R); else if (WATCH[p.kind]) f = WATCH[p.kind](R, ease(q) * (1 - L), calm() ? 1 : p.t, p.E) || {}; else f = room.kits[p.kit].work(p.kind, R, ease(q) * (1 - L), calm() ? 1 : p.t, frame);
      /* the nearer the line, and the quieter the room, the further in they lean */
      if (!re || re.kind !== 'hold') { const h = ease(hushK), l = Math.max(tense * 0.7, h) * (p.kind === 'glass' ? 0 : 1); if (l > 0.01) { R.spine.rotation.x += 0.1 * l; const to = hush ? clamp((p.y - hush.p.y) * -1.2, -0.55, 0.55) : p.E.side * 0.12; R.head.rotation.y += to * l; if (h > 0.4) f = { ...f, eyes: 0, mouth: p.i % 3 ? 0 : 2, lift: 1 }; } }
      if (L > 0.01 && re) { const g = re.kind === 'eureka' ? room.eureka(R, calm() ? 0.6 * L : L, calm() ? 0.9 : re.t, p.E.low) : REACT[re.kind](R, L, calm() && re.kind !== 'sip' ? 0.6 : re.t, p.E); if (L > 0.4) f = g; }
      api.seen(p.key, R); return f;
    };
    const sipping = (p, R) => { const u = c - sipAt - p.sip, up = ease(u / 0.24) * ease((0.74 - u) / 0.2), m = clamp((u - 0.68) / 0.2), k = ease(p.k); R.reach(R.Rt, R.chest, 7, 13, 14, k); R.reach(R.L, R.chest, -13, 5, 11, 0.7 * k); if (up > 0) { R.spine.rotation.x += -0.05 * up; R.head.rotation.x += -0.16 * up; R.reach(R.Rt, R.head, 1, 2.4, 16.5, up); } return m > 0 ? GULP[p.gulp](R, u - 0.68, m) : { eyes: up > 0.55 ? 3 : 0, mouth: up > 0.4 ? 0 : 1, lift: 0.4, holdR: 1 }; };

    let dark, skip, quick;
    const hurry = () => { fast = !fast; if (hush) { noise.quiet(); noise.breath(Math.max(0.4, hush.len - hush.t) / pull()); } quick.textContent = fast ? 'Fast. Tap to slow down.' : 'Tap to speed up'; };
    const jump = () => { noise.quiet(); if (st === 'taste' || st === 'close' || st === 'gone') { over(); return; } if (st !== 'work') return; todo = []; hush = null; hushed(); api.ground(); tally.ground(); got(); if (lw.ask) ask(); else close(true); };

    api.play({ len: 0, own: true, who: () => P.map(p => p.key), rate: pull,
      tap() { if (st === 'close') over(); else if (st === 'work' || st === 'taste') hurry(); return true; },
      start() {
        rack = api.createRack('big ses'); rack.snap(x0); dark = div('mwHush', stage); title = div('mwTitle', stage); title.style.top = tall ? '58px' : flat ? '13px' : '30px'; skip = document.createElement('button'); skip.className = 'mwSkip'; skip.textContent = 'Skip'; skip.setAttribute('aria-label', 'Skip to the end'); skip.addEventListener('click', (e) => { e.stopPropagation(); jump(); }); stage.appendChild(skip); quick = div('mwFast', stage, 'Tap to speed up');
        rack.step(1, true, x0, true); foot = rack.el.offsetTop; view = place(foot - (flat ? 6 : tall ? 46 : 30)); room.ink(ink.getHex ? ink.getHex() : ink);
        /* the pink wall everything shiny reflects (look.js `studio`) lies right across the counter from this near: the counter shines less while this is up. And the lamps hang in front of them */
        const met = new Set(); api.stage3.world.traverse(q => { if (q.userData.piece === 'lamps' && q.visible) { q.visible = false; hid.push(q); } for (const m of [].concat(q.material || [])) if (m.isMeshPhysicalMaterial && !m.transparent && m.metalness < 0.5 && !met.has(m)) { met.add(m); dim.push([m, m.envMapIntensity]); m.envMapIntensity *= 0.1; } });
        lens(0.2);   // a shaker held up close to it is not cut open
        unfold = room.fold([2.0, 2.3, 7.12, 7.42, 1.17]);   // the soda gun stands right where a chin is
        direct(0); if (at0) { head(lw.ask ? 'Where were we?' : 'Session ' + lw.n + ' of ' + lw.of, 1.6); if (lw.ask) due(1.3, ask); else run(at0, 0.5, 1.1); return; }
        head(lw.last ? 'Last session.' : lw.of ? 'Session ' + lw.n + ' of ' + lw.of : 'After hours', 1.6); let lead = SESSION.open;
        if (lw.pours) { const s = Math.max(0, STATS.indexOf(lw.aim)); due(1.7, () => { head(lw.pours === 1 ? 'Your perfect pour goes in.' : 'Your ' + lw.pours + ' perfect pours go in.', 1.9); react(me, 'cheer', 1.3); give(me, s, lw.pours, Math.min(5, lw.pours)); }); lead += SESSION.pours; }
        run(0, lw.ask ? 0.5 : 1, lead); if (!lw.beats.length && lw.last) { todo = []; taste(); }
      },
      step(dt, t) {
        if (!view) return null; frame = dt; c += dt; if (told && ((told.t += dt) > 4 || told.w && !told.w.ask)) onward(); while (todo.length && todo[0][0] <= c) todo.shift()[1](); if (!rack) return null;
        const vals = tally.all(); if (hush) hush.t += dt; hushK = clamp(hushK + (hush ? dt / 0.7 : -dt / 0.45)); css(dark, 'opacity', ease(hushK).toFixed(3)); { const f = hush && api.faceOf(hush.p.key); if (f) css(dark, 'transform', 'translate(' + f[0].toFixed(1) + 'px,' + f[1].toFixed(1) + 'px) scale(' + (f[2] / 100).toFixed(3) + ')'); } if (hush) { spot.x = hush.p.x; spot.y = hush.p.y; spot.h = hush.p.lift + HEAD; }
        lowK = clamp(lowK + (card ? dt / 0.5 : -dt / 0.5)); if (card) { askT += dt; const k = calm() ? 1 : back(Math.min(1, askT / 0.4), 1.2); css(card, 'transform', 'translate(-50%,' + ((1 - k) * 130).toFixed(1) + '%)'); }
        /* THE LINE TO BEAT */
        let near = 0; STATS.forEach((_, i) => { const b = bestOf(i), k = passed[i] ? 0 : nearTo(vals[i], b); near = Math.max(near, k); rack.line(i, b, passed[i] && b ? -1 : k); const step = Math.floor(k * 4); if (step > rang[i] && st === 'work') { rang[i] = step; noise.near(k); } flags[i] += dt; if (flags[i] > 1.9 && flags[i] < 8) { flags[i] = 9; rack.flag(i, ''); }
          if (!passed[i] && vals[i] >= b) { passed[i] = true; if (st === 'work') { noise.best(); rack.flag(i, 'Best yet!', true); flags[i] = 0; rack.hit(i, 8); const m = rack.mouth(i); if (!calm()) for (let j = 0; j < 14; j++) api.dot(m[0], m[1], (j - 6.5) * 26, -150 - (j * 71 % 110), j % 2 ? '#ffd35a' : api.STAT[STATS[i]][1], 0.7, 1.2); if (!hush) P.forEach((p, j) => { if (!p.re && dice('best', i, j) < 0.6) react(p, dice('b2', i, j) < 0.5 ? 'cheer' : 'clap', 1.1, dice('b3', j) * 0.2); }); } } });
        tense += ((st === 'work' ? near : 0) - tense) * Math.min(1, dt * 3);
        if (st === 'work') direct(Math.floor(c / 3.6)); rack.step(dt, st !== 'ask' && st !== 'told', vals, calm()); titleT += dt; css(title, 'opacity', String(swell(titleT, titleN, 0.2, 0.3).toFixed(3)));
        for (const p of P) { p.t += dt * (hush ? 1 - ease(hushK) * 0.97 : 1); if (p.want !== p.kind) { p.k = Math.max(0, p.k - dt / 0.2); if (!p.k) { p.kind = p.want; p.t = JOBS[p.kind] ? 0 : dice('t', p.i, c) * 4; } } else p.k = Math.min(1, p.k + dt / 0.34); if (p.re) { p.re.t += dt; if (p.re.t >= p.re.len) p.re = null; } }
        const lead = P.find(p => p.kind === way && p.k > 0.9 && p.kit >= 0); if (lead && !hush && st === 'work') { const [marks, len, name] = JOBS[way], u = (lead.t % len) / len; for (const a of marks) if (a <= u && a > u - dt / len) noise[name](); }
        css(quick, 'opacity', String(ease((5 - c) / 0.4).toFixed(2))); stepTags(dt); room.stack(P.filter(p => p.lift > 0.1).map(p => [p.x, p.y, p.lift])); const cs = cam(t);
        return { cam: cs, lit: true, cut: true, cast: P.map(p => { const to = Math.atan2(cs.at[0] - p.x, -(cs.at[1] - p.y)), sip = p.re && p.re.kind === 'sip' && p.re.t > 0, g = p.kind === 'glass' || sip; return { key: p.key, x: p.x, y: p.y, yaw: mix(PI / 2, to, 0.8), mode: 'stand', look: p.c.look, lift: p.lift, wear: { ...p.c.wear, act: pose(p), ...(g ? { carry: [ink], fill: p.kind === 'glass' && c - sipAt > p.sip + 0.45 ? 0.55 : 0.95, big: 1.25 } : {}) } }; }) };
      },
      stop() { document.body.classList.remove('mwQ'); lens(near0); api.ground(); room.stack([]); rack = null; for (const [m, k] of dim) m.envMapIntensity = k; for (const q of hid) q.visible = true; if (unfold) unfold(); },
    }, then);
  }
  return { play };
}
