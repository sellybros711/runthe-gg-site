from PIL import Image, ImageDraw
import numpy as np
from scipy import ndimage as nd
U='/root/.claude/uploads/a4002e64-a5af-5106-bf04-5850211e6853/'
im=Image.open(U+'7698cd60-image.png').convert('RGBA');a=np.array(im);m=a[...,3]>60;lab,n=nd.label(m);print(im.size,(a[...,3]==0).mean())
N='shoot inside plays run def glass legs clutch'.split();W=im.width/4;H=im.height/2
own={}
for i,(y,x) in enumerate(nd.find_objects(lab)):
    if (lab==i+1)[y,x].sum()<500: continue
    k=int(((y.start+y.stop)/2)//H)*4+int(((x.start+x.stop)/2)//W);own.setdefault(k,[]).append(i+1)
for k,nm in enumerate(N):
    b=a.copy();b[~np.isin(lab,own[k])]=0;q=Image.fromarray(b);q=q.crop(q.getchannel('A').getbbox());q.save(f'icons/s_{nm}.png');print(nm,q.size,len(own[k]))
t=Image.open(U+'681d3e80-image.png').convert('RGBA');b=np.array(t);l,n=nd.label(b[...,3]>60);s=nd.sum(l>0,l,range(1,n+1));b[l!=np.argmax(s)+1]=0;t=Image.fromarray(b);t=t.crop(t.getchannel('A').getbbox());t.save('icons/title.png');print(t.size)
D=3
def put(o,nm,x,y,z):
    q=Image.open(f'icons/{nm}.png');s=z*D/max(q.size);q=q.resize((max(1,round(q.width*s)),max(1,round(q.height*s))),Image.LANCZOS);o.alpha_composite(q,(int(x*D+(z*D-q.width)/2),int(y*D+(z*D-q.height)/2)))
o=Image.new('RGBA',(390*D,330*D),(24,40,70,255));d=ImageDraw.Draw(o)
for r,(bg,z) in enumerate([('#14161f',18),('#14161f',26),('#fdf0d5',26),('#ffc83a',26),('#182846',40)]):
    y=8+r*44;d.rounded_rectangle([8*D,y*D,382*D,(y+40)*D],8*D,fill=bg)
    for i,nm in enumerate(N): put(o,'s_'+nm,18+i*46,y+(40-min(z,38))/2,min(z,38))
for i,nm in enumerate(['title','fmvp','mvp','dpoy','six','mip','roy','coy']): put(o,nm,12+i*46,240,44 if i else 44)
put(o,'title',150,232+0,0.1) if 0 else None
o.convert('RGB').save('sk.png')
