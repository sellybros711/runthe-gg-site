/* Run The Course: sound (the owner's pre-launch plan, 2026-12-01: "Sound and music"). Every sound is made here
 * with the Web Audio API, so there is nothing to download. It loads after the course is playable (main.js) and
 * starts on the player's first touch, as browsers ask.
 *
 *   sound.fx(type)        a short sound for a game moment: cash, build, walkoff, chime, cheer, thwack
 *   sound.mower(on)       the mower's hum while you ride it
 *   sound.ambient(hour)   birds by day, crickets after dark (call every frame; it paces itself)
 *   sound.music(on)       a light loop, quiet under everything
 *   sound.set(key, on)    'sound' or 'music', remembered on this device
 *
 * Presentation only: nothing here reaches the sim or the server. */

const KEY = 'rtc_sound_v1';
let ac = null, out = null, musicBus = null, on = { sound: true, music: true }, mowerNode = null, nextChirp = 0, musicT = 0, musicStep = 0;
try { Object.assign(on, JSON.parse(localStorage.getItem(KEY)) || {}); } catch (e) { /* a browser that will not remember keeps the defaults */ }

function start() {
  if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
  const A = window.AudioContext || window.webkitAudioContext;
  if (!A) return;
  ac = new A(); out = ac.createGain(); out.gain.value = on.sound ? 0.6 : 0; out.connect(ac.destination);
  musicBus = ac.createGain(); musicBus.gain.value = on.music ? 0.12 : 0; musicBus.connect(ac.destination);
}
for (const ev of ['pointerdown', 'keydown']) addEventListener(ev, start, { passive: true });

/* a tone: a shape, a pitch that can glide, a quick attack and a decay */
function tone(type, f0, f1, t, dur, vol, bus) {
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, t); if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(bus || out); o.start(t); o.stop(t + dur + 0.02);
}
/* a burst of noise through a filter: claps, a club on a ball, dust */
function noise(t, dur, vol, freq, q) {
  const n = Math.max(1, Math.floor(ac.sampleRate * dur)), buf = ac.createBuffer(1, n, ac.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = buf; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q || 1; g.gain.value = vol;
  s.connect(f); f.connect(g); g.connect(out); s.start(t);
}

export function fx(type) {
  if (!ac || !on.sound) return;
  const t = ac.currentTime;
  if (type === 'cash') { tone('triangle', 1320, 0, t, 0.12, 0.25); tone('triangle', 1760, 0, t + 0.07, 0.18, 0.22); }
  else if (type === 'build') { noise(t, 0.18, 0.5, 300, 0.8); tone('sine', 140, 70, t, 0.2, 0.4); }
  else if (type === 'walkoff') { tone('sine', 392, 330, t, 0.25, 0.2); tone('sine', 330, 262, t + 0.2, 0.35, 0.2); }
  else if (type === 'chime') { for (const [k, f] of [[0, 784], [1, 988], [2, 1175]]) tone('sine', f, 0, t + k * 0.09, 0.4, 0.18); }
  else if (type === 'cheer') { for (let k = 0; k < 14; k++) noise(t + k * 0.06 + Math.random() * 0.04, 0.05, 0.35, 1800 + Math.random() * 1200, 2); }
  else if (type === 'thwack') { noise(t, 0.05, 0.6, 2400, 1.5); tone('square', 900, 300, t, 0.05, 0.08); }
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
