# the pictures for the person: new figures next to today's
from PIL import Image,ImageDraw,ImageFont
import json,re
A='/mnt/project-files/portraits/'; P='/home/user/sw/map/page/'; B=json.loads(re.search(r'BATTLE_META=(\{.*?\});',open(P+'sheets.js').read()).group(1)); F=lambda s:ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',s); BG,INK=(214,201,172),(40,28,24)
def put(W,m,x,y,w,h): m=m.crop(m.getbbox()); z=min(w/m.width,h/m.height); m=m.resize((round(m.width*z),round(m.height*z)),Image.LANCZOS); W.paste(m,(round(x+(w-m.width)/2),round(y+h-m.height)),m)
def today(k): s=k if k=='eagle' else k+'-idle'; m=B[s]; return Image.open(P+f'art/b-{s}.webp').convert('RGBA').crop((0,2*m['h'],m['w'],3*m['h']))
fig=lambda n,y=45:Image.open(f'/tmp/big/fig-{n}@{y}.png')
H=['ferret','armadillo','skunk','eagle','gorilla']; h=470; W=Image.new('RGB',(2400,110+h*5),BG); d=ImageDraw.Draw(W)
for x,t in((230,'Your portrait'),(650,'Today'),(1180,'New'),(1740,'New, front'),(2160,'New, back')): d.text((x,58),t,INK,F(40),'mm')
d.rectangle((860,0,866,W.height),fill=INK)
for i,k in enumerate(H):
    y=110+i*h; d.rectangle((0,y-3,2400,y),fill=INK); put(W,Image.open(f'an/{k}.png'),30,y+30,400,h-60); put(W,today(k),470,y+90,360,h-180); put(W,fig(k),900,y+20,560,h-40); put(W,fig(k,0),1510,y+35,440,h-70); put(W,fig(k,-135),1985,y+45,390,h-90)
W.save(A+'new-figures-heroes.png'); a=W
W=Image.new('RGB',(2400,1420),BG); d=ImageDraw.Draw(W)
for i,(k,t) in enumerate((('elder','Old Otter'),('pup','Otter pup'),('miller','Miller'),('scout','Camp keeper'))): put(W,fig(k),i*600+(90 if k=='pup' else 40),40+(150 if k=='pup' else 0),420 if k=='pup' else 520,460 if k=='pup' else 610); d.text((i*600+300,700),t,INK,F(36),'mm')
d.rectangle((0,745,2400,749),fill=INK)
for i,(k,t) in enumerate((('ram','Ram'),('beam','Beam'),('burst','Burst'),('beacon','Boss drone'),('beacon-friend','Boss drone, friendly'))): put(W,fig(k),i*480+20,790,440,500); d.text((i*480+240,1350),t,INK,F(34),'mm')
W.save(A+'new-figures-others.png')
W=Image.new('RGB',(2380,1731),INK); d=ImageDraw.Draw(W)
for i,n in enumerate(('old','new')): w=Image.open(f'/tmp/w-{n}.png').convert('RGB').crop((150,660,1170,1260)).resize((1180,694),Image.LANCZOS); W.paste(w,(i*1200,80)); b=Image.open(f'/tmp/b-{n}.png').convert('RGB'); b=b.crop((0,580,1170,1525)).resize((1180,953),Image.LANCZOS); W.paste(b,(i*1200,778)); d.text((i*1200+590,40),('Today','With the new figures (test picture)')[i],BG,F(40),'mm')
W.save(A+'new-figures-in-place.png')
