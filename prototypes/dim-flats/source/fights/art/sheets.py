import os,sys,json
os.environ['OMP_NUM_THREADS']='1'
import cast
from hd import *
from multiprocessing import Pool
D6=[90,30,-30,-90,-150,150] # rows in the order of the game's directions: up, then clockwise
def job(a):
    n,yaw,t,idle,sc,K,halo=a;cast.IDL[0]=t if idle else None;m=getattr(cast,n)(None if idle else t);W,H,x,y=m.size;return render_hd(m,int(W*sc)+8,int(H*sc)+8,yaw=yaw,foot=(int(x*sc)+4,int(y*sc)+4),scale=sc,K=K,halo=halo)
K=4
L={'ferret-idle':('ferret',D6,4,1,.94,K,.8),'ferret-walk':('ferret',D6,8,0,.94,K,.8),'gorilla-idle':('gorilla',D6,4,1,.74,K,.8),'gorilla-walk':('gorilla',D6,8,0,.74,K,.8),'eagle':('eagle',D6,8,0,.9,K,.8),
 'ram':('ram',D6,4,0,.95,K,.8),'beam':('beam',D6,4,0,.95,K,.8),'burst':('burst',D6,4,0,.95,K,.8),'stove':('stove',[-60],1,0,.66,K,.8),'rubble':('rubble',[0,120],1,0,1.,K,.6)}
def rubble(t=0):
    cast.boulder();m=Model();r=np.random.default_rng(4)
    for x,y,s in((-7,3,.8),(6,5,.75),(0,-6,.85),(-1,2,1.05),(11,-4,.5),(-12,-6,.45)):
        z=5*s+(6 if s>1 else 0);f=ell((x,y,z),(10*s,9*s,9*s))
        for _ in range(8): n=r.normal(size=3);n/=np.sqrt(n@n);f=cut(f,V(x,y,z)+n*6.6*s,-n)
        m.add('stone',f,k=0)
    m.size=(48,42,24,28);return m
cast.rubble=rubble
import ruins; cast.signal=lambda t=0: ruins.signal(0)
L.update({'armadillo-idle':('armadillo',D6,4,1,.94,K,.8),'armadillo-walk':('armadillo',D6,8,0,.94,K,.8),'skunk-idle':('skunk',D6,4,1,.94,K,.8),'skunk-walk':('skunk',D6,8,0,.94,K,.8),'otter-idle':('otter',D6,4,1,1.,K,.8),'otter-walk':('otter',D6,8,0,1.,K,.8),'beacon':('beacon',D6,6,0,.82,K,.8),'signal':('signal',[-50],1,0,.8,K,.8)})
if __name__=='__main__':
    os.makedirs('out',exist_ok=True)
    with Pool(4) as p:
        for name in sys.argv[1:]:
            n,yaws,fr,idle,sc,K,halo=L[name];ims=p.map(job,[(n,y,i/fr,idle,sc,K,halo) for y in yaws for i in range(fr)],2);h,w=ims[0].shape[:2];S=np.zeros((h*len(yaws),w*fr,4),np.uint8)
            for k,im in enumerate(ims): S[k//fr*h:(k//fr+1)*h,k%fr*w:(k%fr+1)*w]=im
            Image.fromarray(S).save(f'out/{name}.webp',quality=88,method=4,alpha_quality=95);sz=getattr(cast,n)(0 if n=='eagle' else None).size;json.dump(dict(w=w,h=h,n=fr,rows=len(yaws),x=(int(sz[2]*sc)+4)*K,y=(int(sz[3]*sc)+4)*K,k=K),open(f'out/{name}.json','w'))
