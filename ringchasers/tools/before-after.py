"""six v1 screens beside their v2 versions: python3 tools/before-after.py"""
from PIL import Image, ImageDraw, ImageFont
A='../proto-club/shots/'; P=[('01-plan','01-home-morning','Where you live'),('02-practice-hot','20-practice-hot','Practice'),('05-big-night','40-big-night-score','The big night'),('04-scorelines','31-ticker-done','The other nights'),('06-verdict','51-payday','The verdict'),('14-draft','62-draft-stage','The draft')]
W,H,g,t=390,844,16,70; o=Image.new('RGB',(3*(2*W+g+44)+44,2*(H+t+30)+20),'#1a1636'); d=ImageDraw.Draw(o); F=lambda s:ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',s)
for i,(a,b,s) in enumerate(P):
    x=44+i%3*(2*W+g+44); y=20+i//3*(H+t+30); d.text((x,y),s,font=F(26),fill='#ffc24a')
    for k,(p,l) in enumerate([(A+a,'version 1'),('shots/'+b,'version 2')]): X=x+k*(W+g); d.text((X,y+38),l,font=F(19),fill='#d8d2f4'); o.paste(Image.open(p+'.png').convert('RGB').resize((W,H),Image.LANCZOS),(X,y+t))
o.save('shots/before-after.png'); print(o.size)
