#!/usr/bin/env python3
"""THE LOGO KIT: the owner's nine sheets of emblems, frames and extras, cut apart and made small.
     python3 tools/logos.py <the folder with the sheets> [a folder for a contact sheet]
   The sheets are not on the site. They are on the branch claude/run-the-course-agent-1e4ywr, in ringchasers/art-in/logos.
   Out come assets/logos/<piece>.webp, one small sheet a piece, so a club loads only its own, and logo-map.js, which says how large each one is and what is where in it.

   In the art magenta is the club's main color and cyan its second. Every pixel comes out as one of a few flat colors (CODE), with a hard edge and nothing half see through:
   logos.js reads them as numbers and paints the club's own shades, and what makes an edge soft is that it is painted down to the size it is shown at.
   What goes: the pink and blue glow outside the dark outline, grain, and the in between shades on an edge, which would come out as a line of the wrong color.
   Kept and dropped (KIT): the whole bee, not the head alone. Both balls (from the front, and turned), both pairs of bolts (an X and a V). Of the rest the first sheet's: its hoop, wings and laurels are cleaner"""
import sys, os, json, hashlib, io
from PIL import Image
import numpy as np
from scipy import ndimage as nd
SRC, OUT = sys.argv[1], os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
KIT = {
    'e': {'animals1': 'heron fox owl wolf bear stag rabbit frog turtle', 'animals2': 'bee crab shark ram gator snake panther octopus horse', 'objects': 'hammer anchor gear lantern bell snow star crown gem',
          'places': 'pine bolt flame peak wave rocket train light boat', 'characters': 'knight pirate astro viking wizard lumber miner robot ghost'},
    'f': {'frames': 'round shield point hex diamond arch burst hoops banner'},
    'x': {'extras': 'ball wings ribbon laurels stars balls hoop vbolts speed', 'extras-alt': 'spin - - - - - - xbolts -'}}
# what a pixel can be. The numbers are far apart, so a phone that is a little off with colors still reads them right. logos.js has the same list
CODE = ['ink', 'white', 'pale', 'gray', 'mainL', 'main', 'mainD', 'twoL', 'two', 'twoD', 'band']
SHOWN = [(16, 16, 24), (255, 255, 255), (224, 224, 224), (176, 176, 176), (255, 112, 255), (255, 0, 255), (168, 0, 168), (144, 255, 255), (0, 255, 255), (0, 176, 176), (255, 160, 0)]
N = len(CODE)
def outside(m):
    """what is see through and touches the edge of the picture"""
    lab, _ = nd.label(~m); e = set(np.unique(np.r_[lab[0], lab[-1], lab[:, 0], lab[:, -1]])) - {0}; return np.isin(lab, list(e))
def read(a):
    r, g, b, al = [a[..., i].astype(int) for i in range(4)]; hi, lo = np.maximum(np.maximum(r, g), b), np.minimum(np.minimum(r, g), b); L = np.full(r.shape, -1); m = al >= 150
    pink, blue = np.minimum(r, b) - g, np.minimum(g, b) - r; gray = (hi - lo) < 44
    L[m & (hi < 74)] = 0
    v = m & gray & (hi >= 150); L[v] = np.where(hi[v] > 238, 1, np.where(hi[v] > 196, 2, 3))
    v = m & ~gray & (pink > 70) & (pink >= blue); L[v] = np.where(g[v] > 52, 4, np.where(np.minimum(r, b)[v] > 208, 5, np.where(np.minimum(r, b)[v] > 128, 6, -1)))
    v = m & ~gray & (blue > 70) & (blue > pink); L[v] = np.where(r[v] > 66, 7, np.where(np.minimum(g, b)[v] > 212, 8, np.where(np.minimum(g, b)[v] > 118, 9, -1)))
    # THE GLOW: from the outside in, anything that is not the dark outline goes
    solid = m.copy(); ink = m & (hi < 48)
    for _ in range(14):
        rim = solid & ~ink & nd.binary_dilation(outside(solid), np.ones((3, 3)))
        if not rim.any(): break
        solid[rim] = False
    lab, n = nd.label(solid, np.ones((3, 3))); s = nd.sum(solid, lab, range(1, n + 1)); solid = np.isin(lab, [i + 1 for i in range(n) if s[i] > 260])
    solid = nd.median_filter(solid.astype('uint8'), 5) > 0; solid = nd.binary_opening(solid, np.ones((4, 4)))
    # a shade is one only where there is a patch of it. The line of in between on an edge takes the nearest that is
    sure = np.zeros(L.shape, bool)
    for k in range(N): q = L == k; sure |= nd.binary_opening(q, np.ones((3, 3)) if k else np.ones((2, 2)))
    sure &= solid; i = nd.distance_transform_edt(~sure, return_distances=False, return_indices=True); L = L[i[0], i[1]]
    for _ in range(2): L = np.stack([nd.uniform_filter((L == k).astype(float), 5) + (L == k) * .08 for k in range(N)]).argmax(0)
    # the rim of every piece is ink, all the way round
    e = solid & ~nd.binary_erosion(solid, np.ones((3, 3)), iterations=2, border_value=0) & outside_near(solid); L[e] = 0
    return np.where(solid, L, -1)
def outside_near(s): return nd.binary_dilation(outside(s), np.ones((3, 3)), iterations=3)
def cells(name):
    """three by three. A piece may lean over the middle of a gap, so each goes to the cell its own middle is in"""
    L = read(np.array(Image.open(os.path.join(SRC, name + '.png')).convert('RGBA'))); lab, n = nd.label(L >= 0, np.ones((3, 3))); z = L.shape[0] / 3; out = [np.full(L.shape, -1) for _ in range(9)]
    for i, (y, x) in enumerate(nd.center_of_mass(L >= 0, lab, range(1, n + 1))): c = int(y // z) * 3 + int(x // z); q = lab == i + 1; out[c][q] = L[q]
    return out
def crop(L): y, x = np.where(L >= 0); return L[y.min():y.max() + 1, x.min():x.max() + 1]
os.makedirs(os.path.join(OUT, 'assets', 'logos'), exist_ok=True); [os.remove(os.path.join(OUT, 'assets', 'logos', f)) for f in os.listdir(os.path.join(OUT, 'assets', 'logos'))]
MAP, total, shown = {}, 0, {}
for kind, sheets in KIT.items():
    for sheet, names in sheets.items():
        for name, L in zip(names.split(), cells(sheet)):
            if name == '-': continue
            L = crop(L); at = {}
            if kind == 'f':
                # what an emblem stands on: the largest patch of magenta. On the badge with a ribbon the small one under it is where words go
                M = (L == 5) | (L == 4) | (L == 6); L[M] = 5; L[(L >= 7) & (L <= 9)] = 8; lab, n = nd.label(L == 5); s = nd.sum(L == 5, lab, range(1, n + 1))
                if name == 'hoops':
                    # the seams of the ball are ink, and nobody would see them on a dark fill: they are a shade of the rim
                    h, w = L.shape; yy, xx = np.mgrid[0:h, 0:w]; L[(L == 0) & (np.hypot(xx - w / 2 + .5, yy - h / 2 + .5) < 116)] = 9
                if name == 'banner':
                    q = nd.center_of_mass(L == 5, lab, range(1, n + 1)); low = max((i for i in range(n) if s[i] > 1500), key=lambda i: q[i][0]); L[lab == low + 1] = 10; y, x = np.where(L == 10); at['band'] = [int(x.min()), int(y.min()), int(x.max() + 1), int(y.max() + 1)]
                y, x = np.where(L == 5); at['in'] = [int(x.min()), int(y.min()), int(x.max() + 1), int(y.max() + 1)]
            if name == 'ribbon':
                M = np.isin(L, [4, 5, 6]); lab, n = nd.label(M); s = nd.sum(M, lab, range(1, n + 1)); q = lab == int(np.argmax(s)) + 1; L[q] = 10; y, x = np.where(q); at['band'] = [int(x.min()), int(y.min()), int(x.max() + 1), int(y.max() + 1)]
            if at.get('band'):
                # how far the middle of the band hangs or rises, a column at a time, so words can follow it
                q = L == 10; x0, _, x1, _ = at['band']; rows = []
                for x in np.linspace(x0 + 3, x1 - 4, 17).astype(int): y = np.where(q[:, x])[0]; rows.append([int(y.min()), int(y.max() + 1)])
                at['rows'] = rows
            o = np.zeros(L.shape + (4,), 'uint8'); v = L >= 0; o[v, :3] = np.array(SHOWN)[L[v]]; o[v, 3] = 255; shown[kind + '_' + name] = Image.fromarray(o)
            p = np.zeros(L.shape + (3,), 'uint8'); p[...] = ((L + 1) * 20)[..., None]; im = Image.fromarray(p); b = io.BytesIO(); im.save(b, 'WEBP', lossless=True, quality=100, method=6); d = b.getvalue(); total += len(d)
            # how much of it is the main color, how much the second and how much is white, for tools/logos.mjs
            if kind == 'e': n = (L >= 0).sum(); at['is'] = [round(float(q.sum() / n), 2) for q in ((L >= 4) & (L <= 6), (L >= 7) & (L <= 9), (L >= 1) & (L <= 3))]
            f = f'assets/logos/{kind}_{name}.webp'; open(os.path.join(OUT, f), 'wb').write(d); MAP[kind + '_' + name] = dict(h=hashlib.sha256(d).hexdigest()[:8], w=L.shape[1], t=L.shape[0], **at)
open(os.path.join(OUT, 'logo-map.js'), 'w').write("/* made by tools/logos.py: the pieces of the logo kit. h: what the file is asked for with, w and t: how wide and tall, in: where an emblem stands in a frame, band and rows: where words go, is: how much of an emblem is the main color, the second and white. Do not edit by hand */\n(typeof window !== 'undefined' ? window : globalThis).LOGO_MAP = " + json.dumps(MAP, separators=(',', ':')) + ";\n")
print(len(MAP), 'pieces', f'{total / 1000:.0f} KB', 'largest', max(os.path.getsize(os.path.join(OUT, 'assets/logos', f)) for f in os.listdir(os.path.join(OUT, 'assets/logos'))))
if len(sys.argv) > 2:
    c = Image.new('RGB', (9 * 210, 8 * 210), (120, 140, 120))
    for i, (k, q) in enumerate(shown.items()): q = q.copy(); q.thumbnail((200, 200), Image.LANCZOS); c.paste(q, (i % 9 * 210 + 5, i // 9 * 210 + 5), q)
    c.save(os.path.join(sys.argv[2], 'cut.png'))
    q = Image.new('RGB', (1500, 1000), (190, 200, 180))
    for i, k in enumerate(['e_wolf', 'e_train', 'e_viking', 'f_banner', 'x_ribbon', 'e_bee']): z = shown[k].resize((shown[k].width * 3 // 2, shown[k].height * 3 // 2), 0); q.paste(z, (i % 3 * 500, i // 3 * 500), z)
    q.save(os.path.join(sys.argv[2], 'cut-close.png'))
