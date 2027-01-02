# Everything on the map that moves or changes, and the outlines of the ruins an animal can walk behind.
import os; os.environ['OMP_NUM_THREADS']='1'
import json,base64
from layout import *
from ruins import *
import cast,ruins
from hd import render_hd,LINE
from multiprocessing import Pool
OUT='page/art'; os.makedirs(OUT,exist_ok=True); META={}
def one(a):
    n,kw,yaw,sc,K,halo,idle=a; cast.IDL[0]=idle; m=getattr(ruins,n)(**kw); W,H,x,y=m.size; f=(int(x*sc)+4,int(y*sc)+4)
    return render_hd(m,int(W*sc)+8,int(H*sc)+8,yaw=yaw,foot=f,scale=sc,K=K,halo=halo,back=260 if n=='bridge' else 90,eye_size=.72 if K==2 else 1.),f
def sheet(p,name,rows,K=3): # rows: lists of jobs
    R=p.map(one,[j for r in rows for j in r],1); h,w=R[0][0].shape[:2]; n=len(rows[0]); S=np.zeros((h*len(rows),w*n,4),np.uint8)
    for i,(im,f) in enumerate(R): S[i//n*h:(i//n+1)*h,i%n*w:(i%n+1)*w]=im
    Image.fromarray(S).save(f'{OUT}/{name}.webp',quality=88,method=5,alpha_quality=95); META[name]=dict(w=w,h=h,n=n,rows=len(rows),x=R[0][1][0]*K,y=R[0][1][1]*K,k=K)
if __name__=='__main__':
    k=int(len(PATH)*.503); d=PATH[k+30]-PATH[k-30]; by=np.degrees(np.arctan2(-d[1]/SE,d[0])); print('bridge yaw',by)
    with Pool(4) as p:
        sheet(p,'otter-idle',[[('otter',dict(t=None),y,1.,3,.7,i/4) for i in range(4)] for y in(-45,0,45,90,135,180,-135,-90)])
        for n,kw,y,sc in(('stove',dict(t=0),-55,1.),('signal',dict(),-50,1.12),('post0',dict(snow=1),-45,1.),('post1',dict(snow=0),-45,1.),('rock',dict(seed=2,snow=.7),30,3.),('bridge',dict(snow=0,seed=0),by,1.),('rail',dict(snow=0,seed=1),by,1.),('stub',dict(snow=1,seed=0,l=22),by,1.)):
            f={'post0':'post','post1':'post','rock':'boulder','rail':'bridge','stub':'bridge'}.get(n,n); sheet(p,n,[[(f,kw,y,sc,4,0.,None)]],4)
        # faces for the dialog, seen from close by
        for n,sc,yaw,crop in(('otter',9.5,-38,(0,0,1,.62)),('armadillo',8.4,-38,(0,0,1,1)),('skunk',8.2,-38,(0,0,1,1)),('beacon',4.3,-36,(0,0,1,.9))):
            im,_=p.map(one,[(n,dict(t=None) if n!='beacon' else dict(t=0),yaw,sc,2,1.6,None)])[0]; im=Image.fromarray(im); im=im.crop(im.getbbox()); im.save(f'face_{n}.png'); print(n,im.size)
    json.dump(META,open('meta.json','w'))
