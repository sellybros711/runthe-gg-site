/* THE SOUND. Every sound is made on the spot with WebAudio: no files. The
 * AudioContext is made on the first user gesture (unlock(), called from a
 * pointerdown), never on boot, so no browser blocks it and nothing plays
 * before the player has touched the page. Muted is remembered (localStorage,
 * wrapped, as everything on this page is); sound is on by default.
 *
 * There is one sound a page (createSound() hands back the same one), so the
 * page flow (client.js) and the run's own ear (run-view.js, which hears the
 * frames go by) share one context and one mute.
 *
 *   tick    a dribble
 *   squeak  a sneaker on the floor (a cut, a close out)
 *   pass    the ball thrown
 *   grab    the ball caught
 *   swish   a make through the net
 *   rim     a miss off the iron
 *   buzzer  the horn
 *   crowd   the roar on a win
 *   groan   the room letting out its breath on a loss
 *   star    a bright ding as a ladder star lands (n 1 to 3, higher each time)
 *   fanfare three rising notes for three stars
 *   bed(v)  the crowd under the play, 0 to 1: asked for every frame of a run,
 *           it swells as the clock runs down and lets go by itself when the
 *           frames stop coming
 *
 * onCue: one listener (the run view) is told the name of every sound as it
 * is asked for, muted or not, so a picture can land on the horn. */
const KEY = 'last_shot_mute';
const lsGet = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };

let ONE = null;
export function createSound() { return ONE || (ONE = make()); }

function make() {
  let ctx = null, out = null, noise = null, muted = lsGet(KEY) === '1';
  let bed = null, bedOff = 0, onCue = null;

  function unlock() {
    if (muted) return;
    try {
      if (!ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        ctx = new AC();
        out = ctx.createGain(); out.gain.value = 0.55; out.connect(ctx.destination);
        noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
        const d = noise.getChannelData(0);
        let s = 7;
        for (let i = 0; i < d.length; i++) { s = (s * 16807) % 2147483647; d[i] = s / 1073741823.5 - 1; }
      }
      if (ctx.state === 'suspended') ctx.resume();
    } catch (e) { ctx = null; }
  }
  const live = () => !muted && ctx && ctx.state === 'running';
  const cue = name => { if (onCue) { try { onCue(name); } catch (e) {} } };

  /* an envelope on a gain: up in a, down to nothing by d */
  function env(t0, peak, a, d) {
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(peak, t0 + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + a + d);
    g.connect(out);
    return g;
  }
  function osc(type, f0, f1, t0, dur, gain) {
    const o = ctx.createOscillator(); o.type = type;
    o.frequency.setValueAtTime(f0, t0);
    if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
    o.connect(gain); o.start(t0); o.stop(t0 + dur + 0.05);
    return o;
  }
  function hiss(type, f, q, t0, dur, gain, f1) {
    const n = ctx.createBufferSource(); n.buffer = noise; n.loop = true;
    const b = ctx.createBiquadFilter(); b.type = type; b.frequency.setValueAtTime(f, t0); b.Q.value = q;
    if (f1) b.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
    n.connect(b); b.connect(gain); n.start(t0, Math.random() * 1.5); n.stop(t0 + dur + 0.05);
  }

  /* THE CROWD UNDER THE PLAY: two bands of noise that never stop while a run
     is on, a low murmur and a brighter hiss of voices, on one gain. */
  function bedOn() {
    if (bed) return bed;
    const g = ctx.createGain(); g.gain.value = 0.0001; g.connect(out);
    const mk = (type, f, q, gain) => {
      const n = ctx.createBufferSource(); n.buffer = noise; n.loop = true;
      const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q;
      const v = ctx.createGain(); v.gain.value = gain;
      n.connect(b); b.connect(v); v.connect(g); n.start(0, Math.random());
      return { n, b, v };
    };
    bed = { g, low: mk('bandpass', 420, 0.5, 0.9), high: mk('bandpass', 1500, 0.8, 0.22), v: 0 };
    return bed;
  }
  function bedStop() {
    if (!bed) return;
    const b = bed; bed = null;
    try { b.g.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.25); } catch (e) {}
    setTimeout(() => { try { b.low.n.stop(); b.high.n.stop(); b.g.disconnect(); } catch (e) {} }, 1500);
  }

  const play = {
    tick() {
      cue('tick');
      if (!live()) return;
      const t = ctx.currentTime;
      osc('sine', 150, 55, t, 0.09, env(t, 0.5, 0.004, 0.09));
      hiss('lowpass', 900, 0.7, t, 0.04, env(t, 0.12, 0.002, 0.04));
    },
    squeak() {
      cue('squeak');
      if (!live()) return;
      const t = ctx.currentTime, f = 1700 + Math.random() * 900, d = 0.05 + Math.random() * 0.06;
      osc('triangle', f, f * (1.12 + Math.random() * 0.2), t, d, env(t, 0.045, 0.008, d));
      osc('sine', f * 2.01, f * 2.3, t, d * 0.8, env(t, 0.014, 0.008, d * 0.8));
    },
    pass() {
      cue('pass');
      if (!live()) return;
      const t = ctx.currentTime;
      hiss('bandpass', 900, 0.8, t, 0.14, env(t, 0.1, 0.02, 0.12), 2400);
    },
    grab() {
      cue('grab');
      if (!live()) return;
      const t = ctx.currentTime;
      hiss('lowpass', 1600, 0.8, t, 0.05, env(t, 0.3, 0.002, 0.05));
      osc('sine', 210, 90, t, 0.07, env(t, 0.28, 0.003, 0.07));
    },
    swish() {
      cue('swish');
      if (!live()) return;
      const t = ctx.currentTime;
      // the cords: a bright rush falling away, and the snap of the net coming back
      hiss('bandpass', 6200, 0.9, t, 0.34, env(t, 0.5, 0.02, 0.32), 2200);
      hiss('highpass', 3200, 0.5, t + 0.02, 0.2, env(t + 0.02, 0.16, 0.01, 0.18));
      hiss('bandpass', 1500, 1.4, t + 0.2, 0.12, env(t + 0.2, 0.14, 0.01, 0.11), 800);
    },
    rim() {
      cue('rim');
      if (!live()) return;
      const t = ctx.currentTime;
      const g = env(t, 0.24, 0.003, 0.5);
      osc('triangle', 540, 520, t, 0.5, g); osc('square', 812, 790, t, 0.3, env(t, 0.06, 0.003, 0.3));
      osc('sine', 1340, 1310, t, 0.35, env(t, 0.05, 0.003, 0.35));
      hiss('lowpass', 500, 1, t, 0.08, env(t, 0.34, 0.002, 0.08));
      // the second touch of the iron
      osc('triangle', 560, 540, t + 0.16, 0.3, env(t + 0.16, 0.1, 0.003, 0.3));
    },
    buzzer() {
      cue('buzzer');
      if (!live()) return;
      const t = ctx.currentTime, g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.15, t + 0.02);
      g.gain.setValueAtTime(0.15, t + 0.78); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.95);
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1700; lp.connect(out); g.connect(lp);
      osc('sawtooth', 196, 196, t, 0.95, g); osc('sawtooth', 207, 207, t, 0.95, g); osc('square', 98, 98, t, 0.95, g); osc('sawtooth', 392.6, 392.6, t, 0.95, g);
    },
    crowd() {
      cue('crowd');
      if (!live()) return;
      const t = ctx.currentTime, g = ctx.createGain();
      // the roar: it hits, holds and rolls off, with the voices opening up over it
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.62, t + 0.28);
      g.gain.setValueAtTime(0.62, t + 1.3); g.gain.exponentialRampToValueAtTime(0.0001, t + 3.6); g.connect(out);
      hiss('bandpass', 520, 0.5, t, 3.6, g, 1250);
      hiss('bandpass', 1900, 0.9, t + 0.05, 3.2, env(t + 0.05, 0.2, 0.3, 2.8), 2900);
      hiss('highpass', 4200, 0.4, t + 0.1, 2.6, env(t + 0.1, 0.05, 0.4, 2.2));
      // hands: a scatter of claps under it
      for (let i = 0; i < 26; i++) { const at = t + 0.25 + i * 0.1 + Math.random() * 0.06; hiss('bandpass', 1100 + Math.random() * 900, 2.2, at, 0.03, env(at, 0.06 * (1 - i / 32), 0.002, 0.03)); }
    },
    groan() {
      cue('groan');
      if (!live()) return;
      const t = ctx.currentTime;
      hiss('lowpass', 560, 1.4, t, 1.3, env(t, 0.34, 0.16, 1.1), 190);
      hiss('bandpass', 900, 1.0, t, 0.9, env(t, 0.1, 0.1, 0.8), 380);
      osc('sine', 190, 120, t, 1.0, env(t, 0.05, 0.2, 0.8));
    },
    star(n) {
      cue('star');
      if (!live()) return;
      const t = ctx.currentTime, f = [880, 1109, 1319][Math.max(0, Math.min(2, (n || 1) - 1))];
      osc('triangle', f, f, t, 0.35, env(t, 0.22, 0.005, 0.33));
      osc('sine', f * 2, f * 2, t, 0.2, env(t, 0.06, 0.005, 0.18));
    },
    fanfare() {
      cue('fanfare');
      if (!live()) return;
      const t = ctx.currentTime;
      [523, 659, 784, 1047].forEach((f, i) => osc('square', f, f, t + i * 0.11, i === 3 ? 0.5 : 0.12, env(t + i * 0.11, 0.07, 0.005, i === 3 ? 0.48 : 0.11)));
    },
    /* the crowd under the play: v 0 to 1. Ask every frame; it lets go by itself. */
    bed(v) {
      clearTimeout(bedOff);
      if (!live() || !(v > 0)) { bedStop(); return; }
      const b = bedOn(), t = ctx.currentTime;
      b.v = v;
      b.g.gain.setTargetAtTime(0.02 + v * v * 0.2, t, 0.18);
      b.low.b.frequency.setTargetAtTime(380 + v * 260, t, 0.3);
      b.high.v.gain.setTargetAtTime(0.14 + v * 0.5, t, 0.25);
      bedOff = setTimeout(bedStop, 700);
    }
  };

  /* (getters defined in place: Object.assign would read them once and freeze them) */
  return Object.defineProperties(play, {
    unlock: { value: unlock },
    muted: { get: () => muted },
    state: { get: () => (ctx ? ctx.state : 'none') },
    bedLevel: { get: () => (bed ? bed.v : 0) },
    onCue: { get: () => onCue, set(fn) { onCue = typeof fn === 'function' ? fn : null; } },
    setMuted: { value(m) {
      muted = !!m; lsSet(KEY, muted ? '1' : '0');
      if (muted) bedStop();
      try { if (ctx) { if (muted) ctx.suspend(); else ctx.resume(); } } catch (e) {}
      if (!muted) unlock();
    } }
  });
}
