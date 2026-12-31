"""Cuts the strike sounds (golf/play/sounds/*.mp3) from the recordings named in CREDITS.md.
   python3 -I golf/play/sounds/build.py <folder> [name ...]    the folder holds each recording as <freesound id>/a.mp3
   The cutting itself is golf/sounds/build.py's. The putts, the cup and the lip are that folder's own files."""
import sys, os, subprocess, importlib.util
import numpy as np
from scipy import signal

HERE = os.path.dirname(os.path.abspath(__file__))
sp = importlib.util.spec_from_file_location('cutter', os.path.join(HERE, '../../sounds/build.py')); K = importlib.util.module_from_spec(sp); sp.loader.exec_module(K); SR = K.SR
# name: (length, fade, loudest 25 ms, [(recording, the moment of the hit, gain, low cut, high cut)])
CUTS = {
    'crack':  (.34, .20, .30, [(881085, 1.2730, 1, 80, 0)]),     # a full hit, the whole of it
    'heavy':  (.30, .16, .30, [(402994, .9450, 1, 60, 0)]),      # club on ball with the ground in it
    'heavy2': (.30, .16, .30, [(402994, 3.7480, 1, 60, 0)]),
    'wood':   (.24, .13, .28, [(620196, 1.1240, 1, 70, 0)]),
    'iron':   (.08, .04, .26, [(707022, .4110, 1, 80, 0)]),      # the click of a ball squeezed
    'press':  (.24, .13, .28, [(402994, 9.2150, 1, 60, 0)]),
    'nip':    (.18, .10, .22, [(21877, 1.0180, 1, 70, 0)]),      # a short iron off a green
    'knock':  (.16, .09, .18, [(622414, .5400, 1, 80, 0)]),      # a small hit
    'dink':   (.20, .11, .24, [(816986, .2030, 1, 200, 0)]),     # high on the ball, thin and ringing
    'ring':   (.26, .16, .20, [(813403, 7.0940, 1, 2200, 0)]),   # what is left ringing in the face after a pure one
    'thump':  (.22, .12, .30, [(402994, 7.4610, 1, 45, 700)]),   # the weight under a hit
    'sand':   (.50, .26, .24, [(320485, .3110, 1, 90, 0)]),      # a shovel driven into sand
    'pole':   (.30, .16, .16, [(667282, .0220, 1, 200, 0)]),
}
# cut by hand: a sound with no hit at its front, or one that swells.  recording, start, length, low cut
PLAIN = {'tin': (593483, .690, .42, 300), 'dirt': (353907, 6.962, .62, 60), 'land': (711443, .047, .36, 60), 'land2': (570976, .047, .36, 55),
         'splash': (583348, .785, 1.6, 80), 'whoosh': (540142, .02, .55, 200), 'snow': (378059, .082, .5, 120)}

def plain(name, rid, at, ln, cut):
    x = signal.sosfiltfilt(signal.butter(3, cut, 'hp', fs=SR, output='sos'), K.load(rid)); x = x[int(at * SR):int((at + ln) * SR)]; n = len(x)
    f = min(n // 2, int((.18 if name == 'whoosh' else .10) * SR)); x[-f:] *= np.cos(np.linspace(0, np.pi / 2, f)) ** 2; x[:44] *= np.linspace(0, 1, 44); return x * .93 / np.abs(x).max()

for name in list(CUTS) + list(PLAIN):
    if len(sys.argv) > 2 and name not in sys.argv[2:]: continue
    x = K.cut(*CUTS[name]) if name in CUTS else plain(name, *PLAIN[name]); p = os.path.join(HERE, name + '.mp3')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-map_metadata', '-1', '-c:a', 'libmp3lame', '-b:a', '80k', p], input=x.astype(np.float32).tobytes(), check=True)
    print(name, 'peak %.2f loud %.3f' % (np.abs(x).max(), K.loud(x)), os.path.getsize(p))
