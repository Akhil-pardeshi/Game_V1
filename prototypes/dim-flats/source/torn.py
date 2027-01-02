# Two torn maps, drawn from the finished green map: paper colours, ink lines, a dashed way in, an X, and ragged tears.
from PIL import Image,ImageDraw,ImageFilter
import numpy as np
from scipy import ndimage as nd
from layout import *
def jag(n,seed,amp): r=np.random.default_rng(seed); return nd.gaussian_filter1d(r.normal(0,1,n),9)*amp*2+nd.gaussian_filter1d(r.normal(0,1,n),2)*amp*.5
m=Image.open('map_4_1.png'); k=m.size[0]/(6*216/U) # pixels per tile
for id_,(x0,y0,w),n,way in(('den1',(17.4,4.1,10.8),2,[(20.3,5.1),(21.9,5.5),(22.7,6.6),(22.75,7.7)]),('den2',(3.6,16.9,9.6),3,[(11.2,17.4),(9.6,18.2),(8.9,19.3),(8.85,20.3)])):
    W,H=780,520; h=w*H/W; c=m.crop([int(v*k) for v in(x0,y0+TOP,x0+w,y0+h+TOP)]).resize((W,H),Image.LANCZOS)
    a=np.asarray(c.convert('L').filter(ImageFilter.MedianFilter(5))).astype(float)/255; col=np.asarray(c).astype(float)
    lv=np.digitize(a,(.2,.42,.68)); pal=np.array([(92,58,36),(178,134,84),(219,180,122),(240,212,158)],float); o=pal[lv]
    rg=(col[...,2]>col[...,0]+25); o[rg]=(150,160,140); red=(col[...,0]>170)&(col[...,1]<110); o[red]=(190,84,50) # the plane's stripe and the bricks keep a little colour
    yy,xx=np.mgrid[:H,:W]; r=np.random.default_rng(3); blot=nd.gaussian_filter(r.random((H,W)),30); blot=(blot-blot.min())/np.ptp(blot); o*=(.86+.2*blot)[...,None]
    for q in(W/3,2*W/3): o[:,int(q)-1:int(q)+1]*=.86
    o[H//2-1:H//2+1]*=.86; im=Image.fromarray(np.clip(o,0,255).astype(np.uint8)); d=ImageDraw.Draw(im); P=[((x-x0)/w*W,(y-y0)/h*H) for x,y in way]
    pts=np.concatenate([np.linspace(P[i],P[i+1],60,endpoint=False) for i in range(len(P)-1)]); s=np.r_[0,np.cumsum(np.hypot(*np.diff(pts,axis=0).T))]
    X,Y=P[-1]; ends=s[-1]-34
    for wd,cl in((15,(255,240,205)),(8,(196,38,22))):
        for t in np.arange(0,ends,30): i,j=np.searchsorted(s,(t,min(t+17,ends))); d.line([tuple(p) for p in pts[i:j+1]],fill=cl,width=wd)
        for e in(-1,1): d.line((X-22,Y-22*e,X+22,Y+22*e),fill=cl,width=wd+4)
    edge=np.minimum.reduce([xx-9-jag(H,11,5)[:,None],W-10-xx-jag(H,12,5)[:,None],yy-9-jag(W,13,5)[None],H-10-yy-jag(W,14,5)[None]])
    full=np.asarray(im).astype(float); cuts=[W*i/n+jag(H,20+i+n,13)+(np.arange(H)/H-.5)*(60 if i%2 else -50) for i in range(1,n)]
    for i in range(n):
        dd=edge.copy()
        if i: dd=np.minimum(dd,xx-cuts[i-1][:,None])
        if i<n-1: dd=np.minimum(dd,cuts[i][:,None]-xx)
        p=full.copy(); rim=dd<7; p[rim]=(250,234,200); p[dd<2.6]=(26,15,14); A_=np.clip(dd+.5,0,1)*255
        Image.fromarray(np.dstack([p,A_]).clip(0,255).astype(np.uint8)).save(f'page/art/torn-{id_}-{i}.webp',quality=84,method=5)
