from PIL import Image, ImageDraw
import numpy as np
from scipy import ndimage as nd
src=open('cut3.py').read();exec(src[src.index('def tint'):src.index('D=3;T=')])
im=Image.open('/root/.claude/uploads/a4002e64-a5af-5106-bf04-5850211e6853/0f813b5a-image.png').convert('RGBA');a=np.array(im);print(im.size,(a[...,3]==0).mean())
lab,n=nd.label(a[...,3]>60);sz=nd.sum(lab>0,lab,range(1,n+1))
N='club roster gym league office coin film fan lock check star talk eye swap plan flame'.split();W=im.width/4;H=im.height/4;own={}
for i,(y,x) in enumerate(nd.find_objects(lab)):
    if sz[i]>400: own.setdefault(int(((y.start+y.stop)/2)//H)*4+int(((x.start+x.stop)/2)//W),[]).append(i+1)
I={}
for k,nm in enumerate(N):
    b=a.copy();b[~np.isin(lab,own[k])]=0;q=Image.fromarray(b);q=q.crop(q.getchannel('A').getbbox());q.save(f'icons/m_{nm}.png');I[nm]=q
print({k:(I[k].size,len(own[j])) for j,k in enumerate(N)})
D=3;o=Image.new('RGBA',(390*D,300*D),(24,40,70,255));d=ImageDraw.Draw(o)
def put(q,x,y,z):
    s=z*D/max(q.size);q=q.resize((max(1,round(q.width*s)),max(1,round(q.height*s))),Image.LANCZOS);o.alpha_composite(q,(int(x*D+(z*D-q.width)/2),int(y*D+(z*D-q.height)/2)))
y=6
for z,bg,t in [(16,'#14161f','#0f7f86'),(24,'#14161f','#0f7f86'),(24,'#fdf0d5','#b3122e'),(24,'#ffc83a','#1d428a')]:
    for h in (0,8):
        d.rectangle([0,y*D,390*D,(y+z+8)*D],fill=bg)
        for i,nm in enumerate(N[h:h+8]): put(tint(I[nm],t),12+i*47,y+4,z)
        y+=z+8
    y+=4
o.crop((0,0,390*D,y*D)).convert('RGB').save('mi.png')
