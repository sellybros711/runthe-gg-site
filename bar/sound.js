/* Run The Pub: the sound, made in the browser. No audio files.
 *
 * Web Audio only, started on the first tap (browsers block sound before a
 * gesture). Everything is synthesized: the pour is filtered noise, a serve
 * is two glass pings, the register rings, the last call bell, the kitchen's
 * bell, a crowd murmur that rises with the room, and a little bar band from
 * the jukebox once it is bought. Mute lives in the menu and is remembered on
 * the device.
 *
 * This file imports nothing from the game; main.js tells it what happened. */
const KEY = 'rtbar.mute';

export function createSound() {
  let ac = null, master = null, noise = null, muted = false;
  try { muted = localStorage.getItem(KEY) === '1'; } catch (e) {}
  let pourG = null, crowdG = null, rainG = null, music = null;

  function start() {
    if (ac) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try { ac = new AC(); } catch (e) { ac = null; return; }
    master = ac.createGain(); master.gain.value = muted ? 0 : 0.8; master.connect(ac.destination);
    /* two seconds of white noise, looped by every noisy sound */
    noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
    const d = noise.getChannelData(0); let s = 1;
    for (let i = 0; i < d.length; i++) { s = (s * 16807) % 2147483647; d[i] = (s / 2147483647) * 2 - 1; }
    /* the pour: a hiss through a band, opened while you hold */
    const ps = loopNoise(), pf = ac.createBiquadFilter(); pf.type = 'bandpass'; pf.frequency.value = 1400; pf.Q.value = 0.8;
    pourG = ac.createGain(); pourG.gain.value = 0; ps.connect(pf).connect(pourG).connect(master);
    /* the crowd: low murmur, its level set each frame by how full the room is */
    const cs = loopNoise(), cf = ac.createBiquadFilter(); cf.type = 'lowpass'; cf.frequency.value = 520;
    const cm = ac.createBiquadFilter(); cm.type = 'peaking'; cm.frequency.value = 300; cm.gain.value = 8;
    crowdG = ac.createGain(); crowdG.gain.value = 0; cs.connect(cf).connect(cm).connect(crowdG).connect(master);
    /* rain on the roof and the street: a soft wash with the top taken off, heard from inside */
    const rs = loopNoise(), rh = ac.createBiquadFilter(); rh.type = 'highpass'; rh.frequency.value = 500;
    const rl = ac.createBiquadFilter(); rl.type = 'lowpass'; rl.frequency.value = 3200;
    rainG = ac.createGain(); rainG.gain.value = 0; rs.connect(rh).connect(rl).connect(rainG).connect(master);
  }
  function loopNoise() { const n = ac.createBufferSource(); n.buffer = noise; n.loop = true; n.start(); return n; }
  addEventListener('pointerdown', start, { once: false, passive: true });
  addEventListener('keydown', start, { passive: true });

  function tone(freq, t0, dur, type, vol, dest) {
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type || 'sine'; o.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g).connect(dest || master); o.start(t0); o.stop(t0 + dur + 0.05);
  }
  function burst(t0, dur, freq, vol, type) {
    const n = ac.createBufferSource(); n.buffer = noise;
    const f = ac.createBiquadFilter(); f.type = type || 'highpass'; f.frequency.value = freq;
    const g = ac.createGain(); g.gain.setValueAtTime(vol, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    n.connect(f).connect(g).connect(master); n.start(t0, Math.random() * 1.5); n.stop(t0 + dur + 0.05);
  }
  const ok = () => ac && !muted && ac.state === 'running';
  const fx = {
    /* a perfect pour: two soft bells, a note higher for each one in a row (a pentatonic run, so any length sounds right) */
    perfect(streak) { if (!ok()) return; const t = ac.currentTime, steps = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24], f = 784 * Math.pow(2, steps[Math.min(steps.length - 1, Math.max(0, (streak || 1) - 1))] / 12); tone(f, t, 0.45, 'sine', 0.13); tone(f * 1.5, t + 0.07, 0.5, 'sine', 0.08); },
    /* the goal is met: a warm three note rise */
    goal() { if (!ok()) return; const t = ac.currentTime; [523, 659, 784, 1047].forEach((f, i) => { tone(f, t + i * 0.09, 0.7, 'triangle', 0.13); tone(f * 2, t + i * 0.09, 0.4, 'sine', 0.04); }); },
    /* a coin lands in the till, a line lands on the night card */
    coin() { if (!ok()) return; const t = ac.currentTime; tone(1976, t, 0.12, 'triangle', 0.07); tone(2637, t + 0.04, 0.2, 'triangle', 0.06); },
    tick() { if (!ok()) return; const t = ac.currentTime; tone(1320, t, 0.09, 'sine', 0.06); },
    /* the count back in: a soft knock on the bar top, a little higher for each number */
    knock(i) { if (!ok()) return; const t = ac.currentTime; tone(392 * Math.pow(2, (i || 0) * 2 / 12), t, 0.16, 'triangle', 0.12); burst(t, 0.03, 900, 0.09, 'bandpass'); },
    /* the new piano: somebody runs a hand up it and lands on a chord */
    piano() { if (!ok()) return; const t = ac.currentTime; [262, 330, 392, 523, 659, 784].forEach((f, i) => { for (const [m, v] of [[1, 0.1], [2, 0.035], [3, 0.012]]) tone(f * m, t + i * 0.085, 1.5 / m, 'triangle', v); }); for (const f of [131, 262, 330, 392, 523]) tone(f, t + 0.62, 2.2, 'triangle', 0.06); },
    /* a scratch behind the ears: a tail on the floor */
    tail() { if (!ok()) return; const t = ac.currentTime; for (let i = 0; i < 4; i++) { burst(t + i * 0.13, 0.07, 160, 0.3, 'lowpass'); tone(96, t + i * 0.13, 0.09, 'sine', 0.13); } },
    clink() { if (!ok()) return; const t = ac.currentTime; tone(2350, t, 0.25, 'sine', 0.12); tone(3120, t + 0.04, 0.3, 'sine', 0.08); },
    cash() { if (!ok()) return; const t = ac.currentTime; burst(t, 0.07, 3000, 0.25); tone(1568, t + 0.05, 0.5, 'triangle', 0.14); tone(2093, t + 0.12, 0.6, 'triangle', 0.12); },
    bell() { if (!ok()) return; const t = ac.currentTime; for (let i = 0; i < 3; i++) { tone(880, t + i * 0.32, 1.1, 'sine', 0.2); tone(2213, t + i * 0.32, 0.6, 'sine', 0.06); } },
    ding() { if (!ok()) return; const t = ac.currentTime; tone(1760, t, 0.7, 'sine', 0.14); tone(4400, t, 0.25, 'sine', 0.04); },
    whoosh() { if (!ok()) return; const t = ac.currentTime; burst(t, 0.5, 400, 0.18, 'bandpass'); tone(196, t, 0.4, 'triangle', 0.1); tone(294, t + 0.12, 0.5, 'triangle', 0.1); },
    punch() { if (!ok()) return; const t = ac.currentTime; burst(t, 0.12, 200, 0.35, 'lowpass'); tone(90, t, 0.18, 'sine', 0.3); },
    oops() { if (!ok()) return; const t = ac.currentTime; tone(330, t, 0.18, 'square', 0.05); tone(247, t + 0.12, 0.25, 'square', 0.05); },
    cheer() { if (!ok()) return; const t = ac.currentTime; burst(t, 1.2, 700, 0.12, 'bandpass'); },
  };

  /* THE JUKEBOX: a slow bar-band loop in A, a chord a bar, bass on the beat, a brushed hat */
  const CHORDS = [[220, 277.2, 329.6], [293.7, 370, 440], [329.6, 415.3, 493.9], [293.7, 370, 440]];
  function musicTick() {
    if (!music || !ok()) return;
    const beat = 60 / 92, bar = beat * 4;
    while (music.next < ac.currentTime + 0.4) {
      const t = music.next, c = CHORDS[music.bar % CHORDS.length];
      for (const f of c) tone(f, t, bar * 0.95, 'triangle', 0.025, music.out);
      for (let i = 0; i < 4; i++) { tone(c[0] / 2, t + i * beat, beat * 0.8, 'sine', 0.07, music.out); burst(t + i * beat + beat / 2, 0.05, 6000, 0.035); }
      music.next += bar; music.bar++;
    }
  }
  setInterval(musicTick, 200);

  return {
    ...fx,
    /* the bench, for whoever plays tonight (acts.js): the clock, somewhere to play to, and the two ways to make a sound */
    band(fn) { if (ok()) fn(ac, master, tone, burst); },
    /* each frame: holding a pour, how full the room is (0 to 1), whether the jukebox plays, the weather ('rain' is heard,
       'snow' hushes the room a little) */
    frame(pouring, crowd, jukebox, weather) {
      if (!ac) return;
      /* 'interrupted' is an iPhone after a call */
      if ((ac.state === 'suspended' || ac.state === 'interrupted') && !muted && !document.hidden) ac.resume().catch(() => {});
      const t = ac.currentTime;
      pourG.gain.setTargetAtTime(pouring && !muted ? 0.16 : 0, t, 0.04);
      crowdG.gain.setTargetAtTime(muted ? 0 : (0.012 + crowd * 0.07) * (weather === 'snow' ? 0.8 : 1), t, 0.6);
      if (rainG) rainG.gain.setTargetAtTime(!muted && weather === 'rain' ? 0.035 : 0, t, 1.2);
      if (jukebox && !music) { const out = ac.createGain(); out.gain.value = 0.9; const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1800; out.connect(lp).connect(master); music = { next: ac.currentTime + 0.1, bar: 0, out }; }
      if (!jukebox && music) { music.out.gain.setTargetAtTime(0, t, 0.3); music = null; }
    },
    /* the page is out of sight: the room goes quiet, and `frame` wakes it when the page is back */
    sleep() { if (ac && ac.state === 'running') ac.suspend().catch(() => {}); },
    get muted() { return muted; },
    setMuted(m) { muted = !!m; try { localStorage.setItem(KEY, muted ? '1' : '0'); } catch (e) {} if (master) master.gain.setTargetAtTime(muted ? 0 : 0.8, ac.currentTime, 0.05); },
  };
}
