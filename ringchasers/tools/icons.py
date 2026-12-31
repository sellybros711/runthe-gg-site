"""THE TAB AND HOME SCREEN ICONS, and the share picture made small.
python3 tools/icons.py icons <app icon svg>   the owner's ring (an svg of one unit pixels) into favicon-16/32/48, and the owner's own app icon picture beside it into apple-touch-icon, icon-192, icon-512, icon-maskable-512
python3 tools/icons.py share <png>            what tools/share.mjs drew, with the sign under it (play now at, and the link), in 256 colors, into assets/share.png
The tab icons are see through and cut close, and the smallest is the ring's face alone: a whole ring sixteen pixels wide is a smudge.
A phone fills whatever is see through with black or white, so its icons stand on our own blue ground."""
import os, re, sys
from PIL import Image
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); A = os.path.join(D, 'assets')
def art(p):
    t = open(p).read(); im = Image.new('RGBA', (185, 185)); px = im.load()
    for col, d in re.findall(r'<path fill="#(\w{6})" d="([^"]+)"', t):
        c = tuple(int(col[i:i + 2], 16) for i in (0, 2, 4)) + (255,)
        for x, y, w, h in re.findall(r'M(\d+) (\d+)h(\d+)v(\d+)h-\d+z', d):
            for j in range(int(y), int(y) + int(h)):
                for i in range(int(x), int(x) + int(w)): px[i, j] = c
    return im.crop(im.getbbox())
def fit(im, w):   # the mean of what each new pixel covers, or whole pixels when it grows, so it stays crisp both ways
    k = w / max(im.size); s = (round(im.width * k), round(im.height * k))
    if k <= 1: return im.resize(s, Image.BOX)
    n = int(-(-k // 1)); return im.resize((im.width * n, im.height * n), 0).resize(s, Image.BOX)
def ground(n):    # the owner's own app icon: one deep blue (#051E5E), with the faintest light behind the ring
    im = Image.new('RGB', (n, n)); px = im.load(); a, glow = (5, 30, 94), (40, 84, 190)
    for y in range(n):
        for x in range(n):
            r = (((x + .5) / n - .5) ** 2 + ((y + .5) / n - .5) ** 2) ** .5; l = max(0, 1 - r / .5) ** 2 * .3
            px[x, y] = tuple(round(a[i] * (1 - l) + glow[i] * l) for i in range(3))
    return im
def save(im, name): im.save(os.path.join(A, name), optimize=True); print(name, im.size, os.path.getsize(os.path.join(A, name)))
def small(im): return im.quantize(256, method=2, dither=0) if im.mode == 'RGB' else im
def board(im):   # the share picture is a small billboard: the name is in the sky already, and under the town a sign says where to play
    from PIL import ImageDraw, ImageFont
    W, H = im.size; h = 96; d = ImageDraw.Draw(im); F = os.path.join(D, 'fonts', 'graduate.ttf'); navy, gold, cream, ink = (20, 34, 132), (255, 200, 58), (255, 246, 226), (11, 18, 70)
    d.rectangle([0, H - h, W, H], fill=navy); d.rectangle([0, H - h, W, H - h + 5], fill=gold); d.rectangle([0, H - h + 6, W, H - h + 8], fill=ink)
    a, b = 'PLAY NOW AT ', 'RUNTHE.GG/RINGCHASERS'; f = ImageFont.truetype(F, 52); wa, wb = d.textlength(a, font=f), d.textlength(b, font=f); x = (W - wa - wb) / 2; y = H - h + 22
    for t, w, c in ((a, 0, cream), (b, wa, gold)): d.text((x + w + 3, y + 3), t, font=f, fill=ink); d.text((x + w, y), t, font=f, fill=c)
    return im
if sys.argv[1] == 'share': save(small(board(Image.open(sys.argv[2]).convert('RGB'))), 'share.png'); sys.exit()
def edged(im, w=2):   # a dark line round the whole ring, as on the owner's icon, so the gold stands off the blue
    from PIL import ImageFilter
    o = Image.new('RGBA', (im.width + w * 2, im.height + w * 2)); o.paste(im, (w, w), im); a = o.split()[3].filter(ImageFilter.MaxFilter(w * 2 + 1)); line = Image.new('RGBA', o.size, (6, 10, 28, 255)); line.putalpha(a); line.paste(o, (0, 0), o); return line
ring = art(sys.argv[2]); face = ring.crop(FACE) if (FACE := (36, 0, ring.width, 143)) else None
def seat(im, n, k, back=None):
    q = fit(im, round(n * k)); o = back or Image.new('RGBA', (n, n)); o.paste(q, ((n - q.width) // 2, (n - q.height) // 2), q); return o
save(seat(face, 16, 1), 'favicon-16.png')
for n in (32, 48): save(seat(ring, n, 1), f'favicon-{n}.png')
# the home screen icons are the owner's own picture (art-in/brand/app-icon-owner.png, beside the svg): the ring on deep blue, square, the phone rounds it
own = Image.open(os.path.join(os.path.dirname(sys.argv[2]), 'app-icon-owner.png')).convert('RGB'); BLUE = own.getpixel((2, 2))
for n, name in ((180, 'apple-touch-icon.png'), (192, 'icon-192.png'), (512, 'icon-512.png')): save(small(own.resize((n, n), Image.LANCZOS)), name)
m = Image.new('RGB', (512, 512), BLUE); q = own.resize((420, 420), Image.LANCZOS); m.paste(q, (46, 46)); save(small(m), 'icon-maskable-512.png')   # a phone may cut this one to a circle four fifths wide
