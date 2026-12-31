from PIL import Image
import numpy as np
from scipy import ndimage as nd
im=Image.open('/root/.claude/uploads/a4002e64-a5af-5106-bf04-5850211e6853/ccc0382c-image.png');print(im.size,im.mode);a=np.array(im.convert('RGBA'));al=a[...,3]
print('alpha',[(t,round(float((al>=t).mean()),3)) for t in (1,60,128,200,250,255)])
N='side front light closed open full'.split();W=512;H=512
hard=al>=235
lab,n=nd.label(hard);sz=nd.sum(hard,lab,range(1,n+1));obs=nd.find_objects(lab)
print('big parts',[(int(s),o[1].start,o[0].start,o[1].stop,o[0].stop) for s,o in zip(sz,obs) if s>800])
o=Image.new('RGBA',(1536,1024),(20,110,90,255));b=a.copy()
for i in range(n):
    pass
keep=np.isin(lab,[i+1 for i in range(n) if sz[i]>5000]);b[~keep]=0
o.alpha_composite(Image.fromarray(b));o.convert('RGB').save('cer.png')
exec(open('cut3.py').read().split("D=3;T=")[0])   # rings R and tint
im=Image.open('/root/.claude/uploads/a4002e64-a5af-5106-bf04-5850211e6853/ccc0382c-image.png').convert('RGBA');a=np.array(im)
P={}
lab,n=nd.label(a[...,3]>=235);sz=nd.sum(lab>0,lab,range(1,n+1));obs=nd.find_objects(lab)
box={}
for i in range(n):
    if sz[i]>90000:
        y,x=obs[i];k=int(((y.start+y.stop)/2)//512)*3+int(((x.start+x.stop)/2)//512);b=a.copy();b[lab!=i+1]=0;box[k]=(b,x.start,y.start,x.stop,y.stop)
for k,nm in [(0,'side'),(1,'front'),(3,'closed'),(4,'open'),(5,'full')]:
    b,x0,y0,x1,y1=box[k]
    if k>3: x0,y0,x1,y1=588+512*(k-4),536,950+512*(k-4),977
    P[nm]=Image.fromarray(b).crop((x0,y0,x1,y1));P[nm].save(f'icons/c_{nm}.png');print(nm,P[nm].size)
q=np.array(im.crop((1026,0,1536,500)));print('light edge alpha',q[0,:,3].max(),q[:,0,3].max(),q[-1,:,3].max(),q[:,-1,3].max())
yy,xx=np.mgrid[0:500,0:510];r=np.hypot(xx-252,yy-247);q[...,3]=(q[...,3]*np.clip((248-r)/70,0,1)).astype('uint8');P['light']=Image.fromarray(q);P['light'].save('icons/c_light.png')
d=np.abs(np.array(P['open']).astype(int)-np.array(P['full']).astype(int)).sum(2);print('box differs outside ring',(d[:150]>60).mean(),(d[340:]>60).mean())
o=Image.new('RGBA',(1500,820),(20,24,40,255))
for i,nm in enumerate(N):
    c=P['open'].copy();g=tint(R[nm],'#1d428a');g=g.resize((235,round(235*g.height/g.width)),Image.LANCZOS);c.alpha_composite(g,(64,325-g.height+20))
    o.alpha_composite(c.resize((240,292),Image.LANCZOS),(5+i*248,10))
for i,(nm,t) in enumerate([('front','#b3122e'),('side','#0f7f86')]):
    o.alpha_composite(P['light'].resize((490,480)),(i*500-0,325));g=tint(P[nm],t).resize((230,230),Image.LANCZOS);o.alpha_composite(g,(i*500+130,450))
o.alpha_composite(P['closed'].resize((300,246)),(1100,470))
o.convert('RGB').save('cer2.png')
