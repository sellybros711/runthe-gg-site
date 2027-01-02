"""cuts the site's own pixel people and props down to what this game uses: python3 tools/assets.py"""
from PIL import Image
import json,os
R='/home/user/runthe-gg-site/course/art/'; O=os.path.dirname(__file__)+'/../assets/'
S='short_none long_none ponytail_none topknot_none afro_none buzz_none short_cap buzz_cap long_cap afro_cap short_flatcap ponytail_visor long_bucket short_bucket'.split()
def save(im,p):
    # exact colours: the pixels are codes, so no colour may move
    cols=im.getcolors(1<<20); assert len(cols)<=256,(p,len(cols))
    pal=[c for _,c in cols if c[3]>127]; ix={c:i+1 for i,c in enumerate(pal)}
    q=Image.new('P',im.size); q.putpalette([0,0,0]+[v for c in pal for v in c[:3]]); q.putdata([ix.get(c,0) for c in im.getdata()]); q.save(p,transparency=0,optimize=True)
for s in S:
    im=Image.open(R+'people/'+s+'.png').convert('RGBA'); save(im.crop((16*56,0,40*56,576)),O+s+'.png')
    save(Image.open(R+'people/'+s+'_p.png').convert('RGBA'),O+s+'_p.png')
w=json.load(open(R+'world/world.json'))['sheets']
want=[('props',k) for k in 'postlamp bench bin hedge planter blossom shrub-3 shrub-5 shrub-8 car-0 car-1 car-2 car-3 car-4 car-5 car-6 car-7'.split()]+[('land',k) for k in 'tree-b5 tree-b2 tree-b0 tree-p3 tree-p2'.split()]
x=y=h=0; out=Image.new('RGBA',(620,460)); idx={}
for s,k in sorted(want,key=lambda q:-w[q[0]]['models'][q[1]]['h']):
    m=w[s]['models'][k]
    if x+m['w']>620: x=0;y+=h+1;h=0
    out.paste(Image.open(R+'world/'+s+'.png').convert('RGBA').crop((m['x'],m['y'],m['x']+m['w'],m['y']+m['h'])),(x,y)); idx[k]=[x,y,m['w'],m['h'],round(m['ax'],1),round(m['ay'],1)]; x+=m['w']+1; h=max(h,m['h'])
out=out.crop((0,0,620,y+h)); out.save(O+'props.png',optimize=True)
open(O+'props.js','w').write('window.PROPS='+json.dumps(idx)+';window.SHEETS='+json.dumps(S)+';\n'); print(out.size)
