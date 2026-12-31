from PIL import Image, ImageDraw
import numpy as np, colorsys
from scipy import ndimage as nd
im=Image.open('/root/.claude/uploads/a4002e64-a5af-5106-bf04-5850211e6853/f433c707-image.png').convert('RGBA');a=np.array(im);lab,n=nd.label(a[...,3]>60);print(im.size,(a[...,3]==0).mean())
N='main cup ball crown net dynasty'.split();sz=nd.sum(lab>0,lab,range(1,n+1));W=im.width/3;H=im.height/2;own={}
for i,(y,x) in enumerate(nd.find_objects(lab)):
    if sz[i]>400: own.setdefault(int(((y.start+y.stop)/2)//H)*3+int(((x.start+x.stop)/2)//W),[]).append(i+1)
R={}
for k,nm in enumerate(N):
    b=a.copy();b[~np.isin(lab,own[k])]=0;q=Image.fromarray(b);q=q.crop(q.getchannel('A').getbbox());q.save(f'icons/r_{nm}.png');R[nm]=q;print(nm,q.size,len(own[k]))
def tint(q,hexc):
    p=np.array(q).astype(float);r,g,b=p[...,0],p[...,1],p[...,2]
    m=np.clip((np.minimum(r,b)-g)/np.maximum(np.maximum(r,b),1),0,1)   # how magenta
    m=np.where((np.minimum(r,b)-g)>25,np.clip(m*1.25,0,1),0)
    v=np.maximum(r,b)/255; w=np.clip(g/np.maximum(np.maximum(r,b),1),0,1)
    c=np.array([int(hexc[i:i+2],16) for i in (1,3,5)],float)
    t=c*np.minimum(v[...,None]*1.08,1); out=p.copy()
    for i in range(3): out[...,i]=p[...,i]*(1-m)+t[...,i]*m
    return Image.fromarray(out.clip(0,255).astype('uint8'))
D=3;T=['#b3122e','#1d428a','#0f7f86','#111111','#fdb927','#f4f1e8']
o=Image.new('RGBA',(390*D,470*D),(24,40,70,255))
def put(q,x,y,z):
    s=z*D/max(q.size);q=q.resize((round(q.width*s),round(q.height*s)),Image.LANCZOS);o.alpha_composite(q,(int(x*D),int(y*D)))
for j,t in enumerate(T):
    for i,nm in enumerate(N): put(tint(R[nm],t),8+i*63,8+j*62,58)
for i,nm in enumerate(N): put(tint(R[nm],'#b3122e'),14+i*63,390,36); put(tint(R[nm],'#1d428a'),20+i*63,436,22)
o.convert('RGB').save('rings.png')
