from PIL import Image, ImageDraw
import numpy as np
from scipy import ndimage as nd
im=Image.open('/root/.claude/uploads/a4002e64-a5af-5106-bf04-5850211e6853/611d3f26-image.png').convert('RGBA');a=np.array(im);print(im.size,(a[...,3]==0).mean())
lab,n=nd.label(a[...,3]>60);sz=nd.sum(lab>0,lab,range(1,n+1))
N='brk half pnr post three man zone press reb clu deep gun tower'.split();W=im.width/5;H=im.height/3;own={}
for i,(y,x) in enumerate(nd.find_objects(lab)):
    if sz[i]>400: own.setdefault(int(((y.start+y.stop)/2)//H)*5+int(((x.start+x.stop)/2)//W),[]).append(i+1)
print({N[k]:len(v) for k,v in sorted(own.items())});I=[]
for k,nm in enumerate(N):
    b=a.copy();b[~np.isin(lab,own[k])]=0;q=Image.fromarray(b);q=q.crop(q.getchannel('A').getbbox());q.save(f'icons/w_{nm}.png');I.append(q)
D=3;o=Image.new('RGBA',(390*D,150*D),(24,40,70,255));d=ImageDraw.Draw(o);y=0
for z,bg in [(18,'#14161f'),(26,'#14161f'),(26,'#fdf0d5'),(26,'#ffc83a')]:
    d.rectangle([0,y*D,390*D,(y+z+10)*D],fill=bg)
    for i,q in enumerate(I):
        s=z*D/max(q.size);r=q.resize((round(q.width*s),round(q.height*s)),Image.LANCZOS);o.alpha_composite(r,(int((4+i*29.6)*D+(26*D-r.width)/2),int((y+5)*D+(z*D-r.height)/2)))
    y+=z+10
o.crop((0,0,390*D,y*D)).convert('RGB').save('id.png')
