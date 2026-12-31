from PIL import Image
import numpy as np
from scipy import ndimage as nd
import json
im=Image.open('/root/.claude/uploads/a4002e64-a5af-5106-bf04-5850211e6853/6ccc4095-image.png').convert('RGBA');a=np.array(im)
lab,n=nd.label(a[...,3]>60);sz=nd.sum(a[...,3]>60,lab,range(1,n+1))
N='title fmvp mvp dpoy six mip roy coy eoy'.split();obs=nd.find_objects(lab);big=[i for i in range(n) if sz[i]>9000]
def key(i):
    y,x=obs[i];return (int((y.start+y.stop)/2//418),x.start)
for nm,i in zip(N,sorted(big,key=key)):
    b=a.copy();b[lab!=i+1]=0;b[...,3]=np.where(b[...,3]<40,0,b[...,3]);y,x=obs[i];Image.fromarray(b[y,x]).save(f'icons/{nm}.png');print(nm,x.stop-x.start,y.stop-y.start)
