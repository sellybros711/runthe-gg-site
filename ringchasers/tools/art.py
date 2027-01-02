#!/usr/bin/env python3
"""THE PICTURE SHEETS: the owner's cut out art, made small and packed.
     python3 tools/art.py <the art-in folder>
   art-in is not on the site. It is on the branch claude/run-the-course-agent-1e4ywr, in ringchasers/art-in.
   Out come assets/icons.webp (skills, the main icons, team identities), assets/front.webp (the arena's pieces and the front office: only fetched by a page that shows one), assets/things.webp (what the moments are acted out with). assets/cups.webp (the nine trophies), assets/rings.webp (six rings),
   assets/views.webp (the main ring turned and straight on) and assets/box.webp (the ring box shut and open, and a burst of light), and art-map.js, which says where in a sheet each one sits. The preload in index.html gets its name too.
   Magenta is the club's color: art.js puts it in. Every picture keeps a few colors only, without grain, so a sheet is small and a small size is clean. Nothing is stretched up.
   Six little things have no art of the owner's (a cross, a plus, an arrow, a bolt, a ball and the ink cross on a sheet's own key). They are made here to match: one dark edge, one light, one shade"""
import sys, os, json, hashlib, re, io
from PIL import Image, ImageDraw
import numpy as np
from scipy import ndimage as nd
SRC, OUT = sys.argv[1], os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
INK = (20, 22, 31)
def load(p): return Image.open(os.path.join(SRC, p + '.png')).convert('RGBA')
def small(q, z):
    s = min(1, z / max(q.size)); return q.convert('RGBa').resize((max(1, round(q.width * s)), max(1, round(q.height * s))), Image.LANCZOS).convert('RGBA')
def flat(q, n):
    """n colors, and six steps of see through"""
    a = np.array(q); m = a[..., 3] > 25; px = a[m][:, :3]; im = Image.fromarray(px.reshape(1, -1, 3)).quantize(n, method=Image.Quantize.MEDIANCUT, kmeans=3)
    o = np.zeros_like(a); o[m, :3] = np.array(im.convert('RGB')).reshape(-1, 3); o[..., 3] = np.where(m, np.round(a[..., 3] / 51) * 51, 0); return Image.fromarray(o)
def pack(L, W, gap=2):
    """shelves, tallest first"""
    x = y = h = 0; at = {}
    for k, q in sorted(L.items(), key=lambda e: (-e[1].height, e[0])):
        if x + q.width > W: x = 0; y += h + gap; h = 0
        at[k] = [x, y, q.width, q.height]; x += q.width + gap; h = max(h, q.height)
    o = Image.new('RGBA', (W, y + h))
    for k, q in L.items(): o.paste(q, tuple(at[k][:2]))
    return o, at
# ---------- the six of ours, on a grid of 26 like the owner's
def mine(shape, face, light, shade, z=132, ink=False):
    N, C = 26, 10; im = Image.new('L', (N, N)); d = ImageDraw.Draw(im); shape(d); m = np.array(im) > 0; o = np.zeros((N, N, 4), 'uint8')
    if ink: o[m] = INK + (255,)
    else:
        o[nd.binary_dilation(m, np.ones((3, 3)))] = INK + (255,); o[m] = face + (255,)
        o[m & ~nd.shift(m, (-1, -1), order=0, cval=False) | m & ~nd.shift(m, (-2, 0), order=0, cval=False)] = shade + (255,)
        o[m & ~nd.shift(m, (1, 0), order=0, cval=False) & nd.shift(m, (0, 2), order=0, cval=False) & nd.shift(m, (0, -4), order=0, cval=False)] = light + (255,)
    q = Image.fromarray(o); q = q.crop(q.getbbox()); return small(q.resize((q.width * C, q.height * C), 0), z)
def cross(d, a=4, b=21):
    for k in range(-2, 3): d.line([a + max(0, k), a + max(0, -k), b + min(0, k), b + min(0, -k)], fill=255); d.line([b - max(0, k), a + max(0, -k), a - min(0, k), b + min(0, -k)], fill=255)
    d.rectangle([a + 1, a + 1, a + 2, a + 2], fill=255)
def plus(d): d.rectangle([10, 3, 15, 22], fill=255); d.rectangle([3, 10, 22, 15], fill=255)
def arrow(d):
    d.rectangle([3, 10, 13, 15], fill=255)
    for i in range(10): d.rectangle([13 + i, 3 + i, 13 + i, 22 - i], fill=255)
def bolt(d): d.polygon([(14, 2), (5, 14), (11, 14), (9, 23), (20, 10), (14, 10), (18, 2)], fill=255)
E_ = {}
E_['x'] = mine(cross, (229, 57, 53), (255, 150, 135), (168, 30, 34)); E_['shut'] = mine(cross, INK, INK, INK, ink=True); E_['plus'] = mine(plus, (92, 184, 46), (170, 232, 110), (52, 128, 30)); E_['next'] = mine(arrow, (255, 246, 228), (255, 255, 255), (214, 196, 160)); E_['bolt'] = mine(bolt, (255, 200, 58), (255, 236, 160), (214, 138, 20))
def ball():
    q = load('sheet4/m_film'); a = np.array(q); w, h = q.size; yy, xx = np.mgrid[0:h, 0:w]
    rgb = a[..., :3].astype(int); body = (rgb[..., 0] > 200) & (rgb[..., 1] < 170); lab, n = nd.label(nd.binary_closing(body, np.ones((11, 11)))); s = nd.sum(body, lab, range(1, n + 1)); y, x = nd.find_objects(lab)[int(np.argmax(s))]
    cx, cy, r = (x.start + x.stop - 1) / 2, (y.start + y.stop - 1) / 2, max(x.stop - x.start, y.stop - y.start) / 2 + 6; a[..., 3] = np.clip((r + .5 - np.hypot(xx - cx, yy - cy)) * 255, 0, 255); edge = np.hypot(xx - cx, yy - cy) > r - 6; a[edge, :3] = INK; q = Image.fromarray(a); return q.crop(q.getbbox())
E_['ball'] = ball()
# ---------- the icons. How large the largest one shown is, three pixels to the point
def jersey(q):
    """the sliver of blue in the armhole is the inside of the shirt: a dark shade of the club"""
    a = np.array(q).astype(int); m = (a[..., 2] > a[..., 0] * 1.25) & (a[..., 2] - a[..., 1] > 45); a[m, :3] = np.stack([a[m][:, 2] * .72, a[m][:, 2] * .02, a[m][:, 2] * .6], 1); return Image.fromarray(a.clip(0, 255).astype('uint8'))
I = {}
for k in 'shoot inside plays run def glass legs clutch'.split(): I[k] = flat(small(load('sheet3/s_' + k), 132), 14)
for k, z in dict(club=110, roster=186, gym=110, league=78, office=186, coin=90, film=174, fan=100, lock=100, check=114, star=110, talk=114, eye=114, swap=110, plan=110, flame=100).items():
    q = load('sheet4/m_' + k); I[k] = flat(small(jersey(q) if k == 'roster' else q, z), 14)
for k in 'brk half pnr post three man zone press reb clu deep gun tower'.split(): I['w_' + k] = flat(small(load('sheet7/w_' + k), 156), 16)
for k, q in E_.items(): I[k] = flat(small(q, 100), 12)
def grid(p, names, N=3, size={}, z=132, n_=18):
    """a whole sheet of the owner's, N across, straight from the source: every piece of it belongs to the place its middle is in"""
    a = np.array(load(p)); lab, n = nd.label(a[..., 3] > 60); near = nd.distance_transform_edt(lab == 0, return_distances=False, return_indices=True); H, W = lab.shape; own = np.full(n + 1, -1); own[1:] = [int((y.start + y.stop) / 2 // (H / N)) * N + int((x.start + x.stop) / 2 // (W / N)) for y, x in nd.find_objects(lab)]; cell = own[lab][tuple(near)]; o = {}
    for k, nm in enumerate(names):
        b = a.copy(); b[cell != k] = 0; b[b[..., 3] < 25] = 0; q = Image.fromarray(b); o[nm] = flat(small(q.crop(q.getchannel('A').getbbox()), size.get(nm, z)), n_)
    return o
# shown tiny, all over the game: moods, the dev team, drills that go together, promises, the tiers of the staff, a number that is honored, the focus player
I.update(grid('sheet10/small-source', 'f_happy f_fine f_low f_mad cloud heart focus hall shake sign torn t1 t2 t3 honor links'.split(), 4, dict(hall=162), 100, 14))
F = {**grid('sheet9/arena-source', 'a_deck a_board a_front a_floor a_sound a_food a_section a_out a_ticket'.split()), **grid('sheet9/office-source', 'scout hurt rest minutes deal cap lottery swap board'.split())}
# what a result is acted out with (moments-rooms.js). The sheets that are not there yet are left out, and the game draws those things itself
T = {}
for p, N, names in [('moments', 3, 'sack sack_open stamp no yes paper pen calendar bandage'), ('rooms', 3, 'lamp trades files mics table ice crutches shelf bag')]:
    if os.path.exists(os.path.join(SRC, f'sheet10/{p}-source.png')): T.update(grid(f'sheet10/{p}-source', names.split(), N, dict(calendar=300, table=300, paper=210, trades=300, bandage=110, pen=132), 200))
C = {k: flat(small(load('sheet1/' + k), 330 if k == 'title' else 264), 44) for k in 'title fmvp mvp dpoy six mip roy coy eoy'.split()}
R = {k: flat(small(load('sheet2/r_' + k), 270), 40) for k in 'main cup ball crown net dynasty'.split()}
V = {k: flat(small(load('sheet2b/c_' + k), 330), 48) for k in ('side', 'front')}
# the box is one picture in its open and shut state, so both keep their size against each other
B = {k: load('sheet2b/c_' + k) for k in ('closed', 'open', 'light')}; B['light'] = B['light'].crop(B['light'].getbbox())
MAP, SIZE = {}, {}
for name, L, W, lossy in [('icons', I, 1024, 0), ('front', F, 820, 0), ('things', T, 900, 0), ('cups', C, 1080, 0), ('rings', R, 820, 0), ('views', V, 700, 0), ('box', B, 1100, 1)]:
    o, at = pack(L, W); b = io.BytesIO(); o.save(b, 'WEBP', **(dict(quality=86, method=6, alpha_quality=95) if lossy else dict(lossless=True, quality=100, method=6))); d = b.getvalue()
    open(os.path.join(OUT, 'assets', name + '.webp'), 'wb').write(d); MAP[name] = dict(src=f'assets/{name}.webp?h=' + hashlib.sha256(d).hexdigest()[:8], w=o.width, h=o.height, at=at); print(f'{name:6} {o.width}x{o.height} {len(d) / 1000:.1f} KB')
open(os.path.join(OUT, 'art-map.js'), 'w').write("/* made by tools/art.py: where each picture sits in its sheet. x, y, wide, high. Do not edit by hand */\nwindow.ART_MAP = " + json.dumps(MAP, separators=(',', ':')) + ";\n")
p = os.path.join(OUT, 'index.html'); t = open(p).read(); n = re.sub(r'href="assets/icons\.webp[^"]*"', f'href="{MAP["icons"]["src"]}"', t)
if n != t: open(p, 'w').write(n)
