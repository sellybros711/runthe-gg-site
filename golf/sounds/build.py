"""Cuts the golf sounds (golf/sounds/*.mp3) from the recordings named in CREDITS.md.
   python3 -I golf/sounds/build.py <folder> [name ...]    the folder holds each recording as <freesound id>/a.mp3
   Each file is one moment: the hit at the very front, its tail, faded. Mono, 44.1 kHz. A layer is a second real recording
   laid under the first. Nothing here makes a sound: it only cuts, filters, mixes and sets the level.
   Needs ffmpeg, numpy and scipy."""
import sys, os, subprocess
import numpy as np
from scipy import signal

SRC, OUT, SR, PK = sys.argv[1], os.path.dirname(os.path.abspath(__file__)), 44100, .93
# name: (length, fade, loudest 25 ms, [(recording, the moment of the hit, gain, low cut, high cut)])
CUTS = {
    # the putter on the ball: three takes a band. The two harder bands carry a heavier club strike under the click.
    'putt-soft-1': (.16, .08, .100, [(408260, 2.2025, 1, 160, 5200)]),
    'putt-soft-2': (.16, .08, .100, [(408260, 13.8064, 1, 160, 5200)]),
    'putt-soft-3': (.16, .08, .100, [(408260, 11.6195, 1, 160, 5200)]),
    'putt-med-1': (.17, .08, .130, [(408260, 3.8492, 1, 130, 0)]),
    'putt-med-2': (.17, .08, .130, [(408260, 9.7870, 1, 130, 0)]),
    'putt-med-3': (.17, .08, .130, [(408260, 7.1230, 1, 130, 0)]),
    'putt-firm-1': (.19, .09, .165, [(408260, 6.1103, 1, 110, 0), (402994, 5.9734, .40, 90, 2600)]),
    'putt-firm-2': (.19, .09, .165, [(408260, 1.1932, 1, 110, 0), (402994, 7.4624, .22, 90, 2600)]),
    'putt-firm-3': (.19, .09, .165, [(622414, 1.7663, 1, 110, 0), (402994, 5.9734, .40, 90, 2600)]),
    'putt-full-1': (.24, .11, .205, [(408260, 1.1932, 1, 80, 0), (402994, 9.2152, .42, 80, 0)]),
    'putt-full-2': (.24, .11, .205, [(622414, 1.7663, 1, 80, 0), (402994, 7.4624, .50, 80, 0)]),
    'putt-full-3': (.24, .11, .205, [(408260, 6.1103, 1, 80, 0), (402994, 9.2152, .46, 80, 0)]),
    # a golf ball dropped on a hard floor, one bounce of it: the ball on a rail
    'wall-1': (.17, .09, .17, [(867625, 18.1070, 1, 110, 0)]),
    'wall-2': (.17, .09, .17, [(867625, 21.1180, 1, 110, 0)]),
    'wall-3': (.11, .05, .17, [(867625, 9.7760, 1, 110, 0)]),
    # one light touch of the ball on the cup's side, out of a ball falling in a real cup
    'lip-1': (.075, .03, .12, [(593482, 1.1495, 1, 200, 0)]),
    'lip-2': (.055, .02, .12, [(593482, 6.0590, 1, 200, 0)]),
    # the ball in the cup, four drops, softest first
    'cup-1': (.46, .15, .13, [(593482, 6.0065, 1, 70, 0)]),
    'cup-2': (.50, .15, .14, [(593482, 4.3385, 1, 70, 0)]),
    'cup-3': (.55, .16, .16, [(593482, 1.0445, 1, 70, 0)]),
    'cup-4': (.62, .16, .16, [(593482, 9.7725, 1, 70, 0)]),
    'splash-1': (.85, .40, .16, [(264483, 6.8170, 1, 120, 0)]),
    'splash-2': (.80, .40, .16, [(264483, 9.1450, 1, 120, 0)]),
    'sand-1': (.24, .14, .13, [(651292, .0700, 1, 150, 0)]),
    'sand-2': (.18, .10, .13, [(349459, .4740, 1, 150, 0)]),
}

def load(rid):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', os.path.join(SRC, str(rid), 'a.mp3'), '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).astype(float)

def loud(x):   # the loudest 25 ms
    n = int(.025 * SR); p = np.convolve(x ** 2, np.ones(n) / n)
    return float(np.sqrt(p.max()))

def cut(length, fade, level, layers):
    n = int(length * SR); mix = np.zeros(n)
    for rid, at, gain, lo, hi in layers:
        x = load(rid); a = max(0, int((at - .25) * SR)); x = x[a:int((at + length + .1) * SR)]
        x = signal.sosfiltfilt(signal.butter(3, lo, 'hp', fs=SR, output='sos'), x)
        if hi: x = signal.sosfiltfilt(signal.butter(2, hi, 'lp', fs=SR, output='sos'), x)
        # the hit itself: the first sample near the moment that stands well up out of what is before it
        c = int(at * SR) - a; w = x[max(0, c - 350):c + 700]; k = max(0, c - 350) + int(np.argmax(np.abs(w) > .25 * np.abs(w).max()))
        s = x[max(0, k - 30):][:n]; s = np.pad(s, (0, n - len(s))); mix += gain * s / np.abs(s[:int(.06 * SR)]).max()
    f = int(fade * SR); mix[:20] *= np.linspace(0, 1, 20); mix[-f:] *= np.cos(np.linspace(0, np.pi / 2, f)) ** 2
    for _ in range(6):   # to the level, with the very top of the click rounded off, never chopped
        mix *= min(level / loud(mix), 2.0 * PK / np.abs(mix).max()); mix = np.where(np.abs(mix) > .7, np.sign(mix) * (.7 + (PK - .7) * np.tanh((np.abs(mix) - .7) / (PK - .7))), mix)
    return mix

if __name__ == '__main__':
    tot = 0
    for name, c in CUTS.items():
        p = os.path.join(OUT, name + '.mp3')
        if len(sys.argv) < 3 or name in sys.argv[2:]:
            x = cut(*c); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-map_metadata', '-1', '-c:a', 'libmp3lame', '-b:a', '80k', p], input=x.astype(np.float32).tobytes(), check=True)
            print(name, 'peak %.2f' % np.abs(x).max(), 'loud %.3f' % loud(x), 'first %.1f ms' % (np.argmax(np.abs(x) > .1 * np.abs(x).max()) / SR * 1000), os.path.getsize(p))
        tot += os.path.getsize(p)
    print('total', tot)
