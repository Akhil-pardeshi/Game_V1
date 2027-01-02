import os; os.environ['OMP_NUM_THREADS']='1'
from sprites import *; import sprites
from build import GATE,line
if __name__=='__main__':
    a,b,c,d=GATE['rock']; v=np.array([c-a,-(d-b)/SE]); L=np.hypot(*v); yaw=float(np.degrees(np.arctan2(v[1],v[0]))); yaw=yaw+180 if yaw<-90 else yaw-180 if yaw>90 else yaw; print('length',L*U,'yaw',yaw)
    with Pool(4) as p: R=p.map(one,[('fallen',dict(snow=0,seed=s,l=l),yaw+dy,1.,4,0.,None) for s,l,dy in((0,50,-7),(1,54,3),(2,46,10))],1)
    h=max(i.shape[0]-0 for i,f in R); 
    X=max(f[0]*4 for i,f in R); Y=max(f[1]*4 for i,f in R); W=max(X+i.shape[1]-f[0]*4 for i,f in R); H=max(Y+i.shape[0]-f[1]*4 for i,f in R); S=np.zeros((H*3,W,4),np.uint8)
    for k,(i,f) in enumerate(R): y=k*H+Y-f[1]*4; x=X-f[0]*4; S[y:y+i.shape[0],x:x+i.shape[1]]=i
    Image.fromarray(S).save('page/art/wall.webp',quality=88,method=5,alpha_quality=95); m=json.load(open('meta.json')); m['wall']=dict(w=W,h=H,n=1,rows=3,x=X,y=Y,k=4); json.dump(m,open('meta.json','w'))
