"""Cuts the strike sounds (golf/play/sounds/*.mp3) from the recordings named in CREDITS.md.
   python3 golf/play/sounds/build.py <folder holding the downloaded recordings as <freesound id>.mp3>
   Each is one moment: a few milliseconds of air, the hit, its tail, faded. Mono, small. Needs ffmpeg and numpy, scipy."""
import sys, os, subprocess, numpy as np
from scipy import signal
SRC, OUT, SR = sys.argv[1], os.path.dirname(os.path.abspath(__file__)), 44100
#  name          recording  start   length  low cut
CUTS = [('driver',   618278, .130, .28, 70), ('driver2',  618280, .081, .44, 70), ('tin',      593483, .690, .42, 300), ('dink',     618277, .104, .36, 120),
        ('wood',     618248, .010, .30, 70), ('iron',     618275, .107, .32, 80), ('iron2',    618273, .000, .22, 80), ('iron3',    618274, .1635, .30, 70),
        ('wedge',    618272, .1025, .42, 60), ('wedge2',   618271, .091, .25, 50), ('chip',     618276, .0905, .40, 70), ('sand',     618225, .150, .80, 70),
        ('putt',     119451, .586, .26, 90), ('cup',      593482, 1.042, 1.05, 60), ('dirt',     353907, 6.962, .62, 60), ('land',     711443, .047, .36, 60),
        ('land2',    570976, .047, .36, 55), ('splash',   583348, .785, 1.6, 80), ('whoosh',   540142, .02, .55, 200), ('snow',     378059, .082, .5, 120)]
for name, rid, at, ln, cut in CUTS:
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', os.path.join(SRC, f'{rid}.mp3'), '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True).stdout
    x = np.frombuffer(raw, np.float32).copy(); x = signal.sosfiltfilt(signal.butter(3, cut, 'hp', fs=SR, output='sos'), x)
    x = x[int(at * SR):int((at + ln) * SR)]; n = len(x); f = min(n // 2, int(.10 * SR)) if name not in ('whoosh',) else int(.18 * SR)
    x[-f:] *= np.cos(np.linspace(0, np.pi / 2, f)) ** 2; x[:44] *= np.linspace(0, 1, 44); x *= .93 / np.abs(x).max()
    p = subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '80k', os.path.join(OUT, name + '.mp3')], input=x.astype(np.float32).tobytes())
    print(name, rid, round(ln, 2), os.path.getsize(os.path.join(OUT, name + '.mp3')))
