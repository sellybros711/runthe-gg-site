/* Run The Course: sound (the owner's pre-launch plan, 2026-12-01: "Sound and music"). Every sound is made here
 * with the Web Audio API, so there is nothing to download. It loads after the course is playable (main.js) and
 * starts on the player's first touch, as browsers ask.
 *
 *   sound.fx(type, k)     a short sound for a game moment (FX below lists them all). k is how far along or how big: the
 *                         third coin rings higher than the first. The same sound twice in a moment plays once (GAP).
 *   sound.mower(on)       the mower's hum while you ride it
 *   sound.ambient(hour)   birds by day, crickets after dark (call every frame; it paces itself)
 *   sound.music(on)       a light loop, quiet under everything
 *   sound.set(key, on)    'sound' or 'music', remembered on this device
 *
 * Presentation only: nothing here reaches the sim or the server. */

const KEY = 'rtc_sound_v1';
let ac = null, out = null, musicBus = null, hiss = null, on = { sound: true, music: true }, mowerNode = null, nextChirp = 0, musicT = 0, musicStep = 0;
try { Object.assign(on, JSON.parse(localStorage.getItem(KEY)) || {}); } catch (e) { /* a browser that will not remember keeps the defaults */ }

function start() {
  if (ac) { if (ac.state !== 'running') { const p = ac.resume(); if (p) p.catch(() => {}); } return; }   // 'suspended', or 'interrupted': an iPhone's own word after a call
  const A = window.AudioContext || window.webkitAudioContext;
  if (!A) return;
  ac = new A(); out = ac.createGain(); out.gain.value = on.sound ? 0.6 : 0;
  /* everything goes through one soft limiter, so a busy moment is full and never harsh */
  const lim = ac.createDynamicsCompressor(); lim.threshold.value = -16; lim.knee.value = 18; lim.ratio.value = 6; lim.attack.value = 0.004; lim.release.value = 0.16; out.connect(lim); lim.connect(ac.destination);
  /* one second of noise, made once: every clap, thud and swish is a slice of it */
  hiss = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); { const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  musicBus = ac.createGain(); musicBus.gain.value = on.music ? 0.12 : 0; musicBus.connect(ac.destination);
}
/* an iPhone lets sound start as a finger lifts, not as it lands: both are asked */
for (const ev of ['pointerdown', 'touchend', 'click', 'keydown']) addEventListener(ev, start, { passive: true, capture: true });
document.addEventListener('visibilitychange', () => { if (!ac) return; if (document.hidden) { const p = ac.suspend(); if (p) p.catch(() => {}); } else start(); });   // the mower's hum would go on without the page

/* a tone: a shape, a pitch that can glide, a quick attack and a decay */
function tone(type, f0, f1, t, dur, vol, bus) {
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, t); if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(bus || out); o.start(t); o.stop(t + dur + 0.02);
}
/* a burst of noise through a filter: claps, a club on a ball, dust. The filter can sweep (f1), for a swish. */
function noise(t, dur, vol, freq, q, f1) {
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = hiss; f.type = 'bandpass'; f.frequency.setValueAtTime(freq, t); if (f1) f.frequency.exponentialRampToValueAtTime(f1, t + dur); f.Q.value = q || 1;
  g.gain.setValueAtTime(vol, t); g.gain.linearRampToValueAtTime(0, t + dur);
  s.connect(f); f.connect(g); g.connect(out); s.start(t, Math.random() * 0.4, dur + 0.02);
}
/* a struck bell: the note and a quiet octave over it. The game's notes are all from one scale (C major pentatonic, the music's
   own G family sits in it), so sounds that land together agree. */
const C5 = 523.25, PENTA = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24], note = n => C5 * Math.pow(2, PENTA[Math.max(0, Math.min(10, n | 0))] / 12);
function bell(f, t, dur, vol) { tone('sine', f, 0, t, dur, vol); tone('triangle', f * 2, 0, t, dur * 0.45, vol * 0.28); }

const FX = {
  tap(t) { tone('sine', 620, 430, t, 0.05, 0.13); },                                                   // a button
  down(t) { tone('sine', 480, 340, t, 0.035, 0.06); },                                                 // a finger landing on one: softer still
  tick(t, k) { tone('triangle', note(k) * 0.5, 0, t, 0.06, 0.1); },                                     // a work ring filling, a step at a time
  coin(t, k) { const f = note(4 + (k % 7)); tone('triangle', f, 0, t, 0.09, 0.15); tone('sine', f * 1.5, 0, t + 0.045, 0.16, 0.12); },   // one coin into the purse
  cash(t) { tone('triangle', 1320, 0, t, 0.12, 0.2); tone('triangle', 1760, 0, t + 0.07, 0.18, 0.18); },   // money, for a player with no flying coins
  spend(t) { tone('triangle', note(5), 0, t, 0.08, 0.14); tone('triangle', note(3), 0, t + 0.07, 0.1, 0.14); tone('triangle', note(1), 0, t + 0.14, 0.14, 0.14); },
  hello(t) { bell(note(2), t, 0.22, 0.14); bell(note(4), t + 0.09, 0.32, 0.14); },                       // a group checked in
  sent(t) { bell(note(3), t, 0.16, 0.13); bell(note(5), t + 0.08, 0.16, 0.13); bell(note(7), t + 0.16, 0.36, 0.13); },   // a group sent off
  thwack(t, k) { const v = k === undefined ? 1 : k; noise(t, 0.05, 0.6 * v, 2400, 1.5); tone('sine', 900, 260, t, 0.06, 0.1 * v); },   // a club on a ball
  plop(t) { tone('sine', 300, 620, t, 0.07, 0.12); tone('sine', 520, 880, t + 0.07, 0.07, 0.09); },     // a putt in the cup
  birdie(t) { for (let k = 0; k < 3; k++) bell(note(5 + k), t + k * 0.07, 0.24, 0.1); clap(t + 0.12, 7, 0.16); },
  ace(t) { for (let k = 0; k < 6; k++) bell(note(3 + k), t + k * 0.07, 0.4, 0.13); clap(t + 0.2, 26, 0.3); },
  clean(t) { noise(t, 0.22, 0.12, 1800, 1.2, 5200); bell(note(4), t + 0.08, 0.2, 0.13); bell(note(6), t + 0.17, 0.4, 0.13); },   // a green cut
  snip(t) { noise(t, 0.08, 0.2, 3000, 1.4, 1500); },
  pop(t) { tone('sine', 420, 760, t, 0.06, 0.1); },                                                    // a word over a head
  star(t, k) { bell(note(3 + k), t, 0.35, 0.15); },
  poor(t) { tone('sine', 370, 311, t, 0.22, 0.12); },                                                  // a poor review
  walkoff(t) { tone('sine', 392, 330, t, 0.25, 0.18); tone('sine', 330, 262, t + 0.2, 0.35, 0.18); },
  hammer(t, k) { noise(t, 0.05, 0.4, 900 + k * 120, 2.5); tone('triangle', 260 + k * 30, 170, t, 0.07, 0.24); },
  build(t) { noise(t, 0.18, 0.4, 300, 0.8); tone('sine', 140, 70, t, 0.2, 0.34); },
  land(t) { noise(t, 0.26, 0.5, 240, 0.7); tone('sine', 130, 52, t, 0.28, 0.5); for (let k = 0; k < 4; k++) bell(note(3 + k * 2), t + 0.1 + k * 0.075, 0.42, 0.13); },   // a new building on its foot
  chime(t) { bell(784, t, 0.4, 0.15); bell(988, t + 0.09, 0.4, 0.15); bell(1175, t + 0.18, 0.5, 0.15); },
  goal(t) { for (const [k, n] of [[0, 0], [1, 2], [2, 3], [3, 5]]) bell(note(n), t + k * 0.1, 0.5, 0.17); bell(note(3), t + 0.3, 0.8, 0.12); bell(note(7), t + 0.3, 0.9, 0.12); clap(t + 0.3, 12, 0.2); },
  dawn(t) { tone('sine', 2500, 3300, t, 0.09, 0.05); tone('sine', 3000, 2400, t + 0.12, 0.09, 0.05); bell(note(0), t + 0.15, 0.6, 0.1); bell(note(3), t + 0.32, 0.6, 0.1); bell(note(5), t + 0.49, 0.9, 0.1); },   // a new morning
  win(t) { for (const [k, n] of [[0, 3], [0.13, 3], [0.26, 3], [0.39, 5], [0.62, 4], [0.76, 5]]) bell(note(n), t + k, 0.4, 0.16); tone('triangle', C5 / 2, 0, t + 0.76, 0.9, 0.16); clap(t + 0.5, 22, 0.26); },   // the day won
  lose(t) { bell(note(3), t, 0.4, 0.12); bell(note(2), t + 0.2, 0.4, 0.12); bell(note(0), t + 0.4, 0.8, 0.12); },   // the day is over, short of its goal: soft, not a telling off
  stamp(t) { noise(t, 0.07, 0.35, 420, 1); tone('sine', 190, 90, t, 0.1, 0.3); },
  record(t) { bell(note(5), t, 0.2, 0.14); bell(note(7), t + 0.08, 0.2, 0.14); bell(note(8), t + 0.16, 0.6, 0.15); },
  cheer(t) { clap(t, 14, 0.35); }
};
function clap(t, n, vol) { for (let k = 0; k < n; k++) noise(t + k * 0.055 + Math.random() * 0.04, 0.045, vol * (1 - k / n * 0.6), 1500 + Math.random() * 1300, 2); }
/* the least time between two of the same sound, in seconds: a crowd of events is one sound, not a rattle */
const GAP = { coin: 0.035, tap: 0.03, down: 0.03, tick: 0.05, thwack: 0.12, hammer: 0.08, snip: 0.2, pop: 0.25, plop: 0.3, land: 0.35, walkoff: 0.6, poor: 0.6, birdie: 1.2, star: 0.05 }, lastFx = {};
export function fx(type, k) {
  if (!ac || !on.sound || !FX[type]) return;
  const t = ac.currentTime; if (t - (lastFx[type] === undefined ? -9 : lastFx[type]) < (GAP[type] || 0.15)) return;
  lastFx[type] = t; FX[type](t, k);
}

export function mower(running) {
  if (!ac) return;
  if (running && !mowerNode && on.sound) {
    const o = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain();
    o.type = 'sawtooth'; o.frequency.value = 62; f.type = 'lowpass'; f.frequency.value = 420; g.gain.value = 0.08;
    o.connect(f); f.connect(g); g.connect(out); o.start(); mowerNode = { o, g };
  } else if ((!running || !on.sound) && mowerNode) {
    mowerNode.g.gain.setTargetAtTime(0, ac.currentTime, 0.08); mowerNode.o.stop(ac.currentTime + 0.4); mowerNode = null;
  }
}

/* birds by day, crickets after dark, a few seconds apart */
export function ambient(hour) {
  if (!ac || !on.sound || ac.currentTime < nextChirp) return;
  const t = ac.currentTime, day = hour >= 6 && hour < 19;
  if (day) { const f = 2600 + Math.random() * 1600; tone('sine', f, f * 1.3, t, 0.08, 0.05); tone('sine', f * 1.1, f * 0.9, t + 0.1, 0.08, 0.04); nextChirp = t + 2.5 + Math.random() * 5; }
  else { for (let k = 0; k < 3; k++) tone('square', 4200, 0, t + k * 0.05, 0.02, 0.015); nextChirp = t + 0.8 + Math.random() * 1.5; }
}

/* a gentle loop: a walking bass and a pentatonic melody, scheduled a little ahead */
const SCALE = [0, 2, 4, 7, 9, 12, 14, 16], BASS = [0, 0, 5, 5, 7, 7, 5, 5], BEAT = 0.42;
export function music(tick) {
  if (!ac || !on.music) return;
  const t = ac.currentTime;
  if (musicT < t) musicT = t + 0.05;
  while (musicT < t + 0.6) {
    const s = musicStep++, root = 196;
    if (s % 2 === 0) tone('triangle', root / 2 * Math.pow(2, BASS[(s >> 1) % 8] / 12), 0, musicT, BEAT * 1.8, 0.5, musicBus);
    if ((s * 7) % 5 !== 0) tone('sine', root * Math.pow(2, SCALE[(s * 5 + (s >> 3)) % 8] / 12), 0, musicT, BEAT * 0.9, 0.35, musicBus);
    musicT += BEAT;
  }
}

export function set(key, val) {
  on[key] = !!val;
  try { localStorage.setItem(KEY, JSON.stringify(on)); } catch (e) { /* kept for this visit only */ }
  if (!ac) return;
  if (key === 'sound') { out.gain.setTargetAtTime(val ? 0.6 : 0, ac.currentTime, 0.05); if (!val) mower(false); }
  if (key === 'music') musicBus.gain.setTargetAtTime(val ? 0.12 : 0, ac.currentTime, 0.05);
}
export const state = () => Object.assign({}, on);
