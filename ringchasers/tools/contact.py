"""python3 tools/contact.py out cols name:label ... (from shots/)"""
import sys
from PIL import Image, ImageDraw, ImageFont
o,c,L=sys.argv[1],int(sys.argv[2]),[a.split(':', 1) for a in sys.argv[3:]]
W,H,g,t=390,844,24,40; r=(len(L)+c-1)//c
im=Image.new('RGB',(g+c*(W+g),g+r*(H+g+t)),'#1a1636'); d=ImageDraw.Draw(im); f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',21)
for i,(n,s) in enumerate(L):
    x=g+i%c*(W+g); y=g+i//c*(H+g+t); d.text((x,y+4),s,font=f,fill='#ffc24a'); im.paste(Image.open((n if '/' in n else 'shots/'+n)+'.png').convert('RGB').resize((W,H),Image.LANCZOS),(x,y+t))
im.save(o); print(im.size)
