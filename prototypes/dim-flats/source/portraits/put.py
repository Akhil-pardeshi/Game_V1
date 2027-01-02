# puts still pictures of the new figures into copies of the game's sheets, for a test picture only
import json,re,numpy as np; from PIL import Image; from scipy import ndimage as nd
from faces import edge
T='/tmp/tp/'; B=json.loads(re.search(r'BATTLE_META=(\{.*?\});',open(T+'sheets.js').read()).group(1))
def fig(n,y):
    im=Image.open(f'/tmp/small/fig-{n}@{y}.png'); S=im.width; J=json.load(open(f'/tmp/port-{n}@{y}.json')); cx,D,cz=J['cam'][0],-J['cam'][1],J['cam'][2]; f=170/36*S/D; up=dict(ram=.95,beam=.95,burst=1.2).get(n,0); return im,S/2-cx*f,S/2+cz*f+up*f,f
def sheet(src,n,w,h,x,y,rows,mul,pre=''):
    old=Image.open(T+'art/'+src+'.webp').convert('RGBA'); nf,nr=old.width//w,old.height//h; o=old.crop((0,rows.index(60 if 60 in rows else 45)*h,w,(rows.index(60 if 60 in rows else 45)+1)*h)).getbbox()
    im,_,_,f=fig(n,60 if 60 in rows else 45); b=im.getbbox(); k=mul if mul>9 else mul*((o[2]-o[0])*(o[3]-o[1]))**.5/((b[2]-b[0])*(b[3]-b[1]))**.5*f if n else 0; out=Image.new('RGBA',old.size); print(src,(w,h),nf,nr,'scale',round(k,1))
    for r,yaw in enumerate(rows[:nr]):
        im,fx,fy,f=fig(n,yaw); z=k/f; m=im.resize((round(im.width*z),)*2,Image.LANCZOS); m=edge(m,3,False); p=7; fr=Image.new('RGBA',(w,h)); fr.alpha_composite(m.crop((max(0,-(round(x-fx*z)-p)),max(0,-(round(y-fy*z)-p)),m.width,m.height)),(max(0,round(x-fx*z)-p),max(0,round(y-fy*z)-p)))
        for c in range(nf): out.paste(fr,(c*w,r*h))
    out.save(T+'art/'+src+'.webp',quality=92)
R=[180,120,60,0,-60,-120]
for k,src,mul in(('c-ferret','ferret-idle',.94*72),('c-gorilla','gorilla-idle',.74*72),('c-eagle','eagle',.9*72),('ram','ram',1.25),('beam','beam',1.12),('burst','burst',1.35)): m=B[src]; sheet('b-'+src,k,m['w'],m['h'],m['x'],m['y'],R,mul)
M=dict(re.findall(r'"([\w-]+)":(\{"w":[^}]*\})',open(T+'data.js').read())); M={k:json.loads(v) for k,v in M.items()}
Y8=[45,90,120,180,-135,-120,-60,0]
m=M['ferret']; sheet('ferret','c-ferret',m['w'],m['h'],m['x'],m['y'],Y8,1.)
m=M['otter-idle']; sheet('otter-idle','elder',m['w'],m['h'],m['x'],m['y'],[45,45,-135,-135,-135,0,0,0],1.0)
for k in('ram','beam','burst'): m=M[k]; sheet(k,k,m['w'],m['h'],m['x'],m['y'],[60,60,120,180,-120,-120,-60,0],1.2)
