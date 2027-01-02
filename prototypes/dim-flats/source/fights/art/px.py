# Small solid models drawn as pixel art: march rays at 3x size, shade in 5 steps per material, take the commonest color per pixel, add ink outlines.
import numpy as np
from PIL import Image
SS=3; INK=(28,17,14)
def hx(s): return [tuple(int(c[i:i+2],16) for i in(0,2,4)) for c in s.split()]
# dark to light
RAMP={}
def ramp(n,s): RAMP[n]=hx(s)
def V(*a): return np.array(a,float)
FUR=['fur','furdk','cream','gor','black','white','feather','sil']; HARD=['brass','steel','olive','lens','rust','khaki','glow','dark']
# each primitive: function(points)->distance
def ell(c,r,yaw=0,pitch=0,roll=0):
    c=V(*c);r=V(*(r if hasattr(r,'__len__') else (r,r,r)));R=rot(yaw,pitch,roll)
    def f(p):
        q=(p-c)@R; k0=np.sqrt(((q/r)**2).sum(1)); k1=np.sqrt(((q/r**2)**2).sum(1))+1e-9
        return k0*(k0-1)/k1
    return f
def rot(yaw=0,pitch=0,roll=0):
    y,p,r=np.radians([yaw,pitch,roll]);cy,sy,cp,sp,cr,sr=np.cos(y),np.sin(y),np.cos(p),np.sin(p),np.cos(r),np.sin(r)
    return np.array([[cy,-sy,0],[sy,cy,0],[0,0,1]])@np.array([[cp,0,-sp],[0,1,0],[sp,0,cp]])@np.array([[1,0,0],[0,cr,-sr],[0,sr,cr]])
def cap(a,b,ra,rb=None):
    a=V(*a);b=V(*b);rb=ra if rb is None else rb;d=b-a;L=d@d+1e-9
    def f(p):
        t=np.clip(((p-a)@d)/L,0,1); return np.sqrt(((p-a-t[:,None]*d)**2).sum(1))-(ra+(rb-ra)*t)
    return f
def box(c,h,e=1,yaw=0,pitch=0,roll=0):
    c=V(*c);h=V(*h)-e;R=rot(yaw,pitch,roll)
    def f(p):
        q=np.abs((p-c)@R)-h; return np.sqrt((np.maximum(q,0)**2).sum(1))+np.minimum(q.max(1),0)-e
    return f
def cyl(c,r,h,yaw=0,pitch=0,roll=0,e=.4):  # axis along local z
    c=V(*c);R=rot(yaw,pitch,roll)
    def f(p):
        q=(p-c)@R; a=np.hypot(q[:,0],q[:,1])-r+e; b=np.abs(q[:,2])-h+e
        return np.minimum(np.maximum(a,b),0)+np.hypot(np.maximum(a,0),np.maximum(b,0))-e
    return f
def torus(c,R0,r,yaw=0,pitch=0,roll=0):
    c=V(*c);R=rot(yaw,pitch,roll)
    def f(p):
        q=(p-c)@R; return np.hypot(np.hypot(q[:,0],q[:,1])-R0,q[:,2])-r
    return f
def cut(f,c,n):  # keep the side the normal points to
    c=V(*c);n=V(*n);n=n/np.sqrt(n@n)
    return lambda p: np.maximum(f(p),-((p-c)@n))
def band(f,c,n,w):
    c=V(*c);n=V(*n);n=n/np.sqrt(n@n)
    return lambda p: np.maximum(f(p),np.abs((p-c)@n)-w)
def grow(f,k): return lambda p: f(p)-k
def smin(a,b,k):
    h=np.clip(.5+.5*(b-a)/k,0,1); return b*(1-h)+a*h-k*h*(1-h)
class Model:
    def __init__(s): s.parts=[]; s.stamps=[]; s.paint=None; s.fur=.1
    def add(s,mat,*fs,k=2.5): s.parts.append((mat,fs,k)); return s
    def dist(s,p,want=False):
        best=np.full(len(p),1e9); who=np.zeros(len(p),int)
        for i,(m,fs,k) in enumerate(s.parts):
            d=fs[0](p)
            for f in fs[1:]: d=smin(d,f(p),k) if k else np.minimum(d,f(p))
            n=d<best; best=np.where(n,d,best); who[n]=i
        return (best,who) if want else best
def render(m,W,H,yaw=0,elev=30,scale=1.,foot=None,light=(-.45,.55,.72),grain=0,seed=0,edge=2.6,flip=False,out=True,back=60,depth=False):
    """yaw 0 looks at the viewer's right. foot = pixel (x,y) of the model's origin"""
    fx,fy=foot or (W/2,H-8); w,h=W*SS,H*SS
    X,Y=np.meshgrid((np.arange(w)+.5)/SS-fx,(np.arange(h)+.5)/SS-fy); X=X.ravel()/scale;Y=-Y.ravel()/scale
    e=np.radians(elev); Rm=rot(yaw)
    right=V(1,0,0); up=V(0,np.sin(e),np.cos(e)); fwd=V(0,np.cos(e),-np.sin(e)) # camera looks along +y and down
    O=X[:,None]*right+Y[:,None]*up-fwd*back; O=O@Rm; D=fwd@Rm
    t=np.zeros(len(X)); live=np.arange(len(X)); hit=np.zeros(len(X),bool)
    for _ in range(70):
        d=m.dist(O[live]+t[live,None]*D); t[live]+=d*.9
        h1=d<.03; hit[live[h1]]=True; live=live[~h1&(t[live]<back*2.2)]
        if not len(live): break
    P=O+t[:,None]*D; col=np.zeros((w*h,3),np.uint8); idx=np.flatnonzero(hit); Q=P[idx]
    _,who=m.dist(Q,True); eps=.25; N=np.stack([m.dist(Q+V(*(eps*(np.arange(3)==a))))-m.dist(Q-V(*(eps*(np.arange(3)==a)))) for a in range(3)],1)
    N/=np.sqrt((N**2).sum(1))[:,None]+1e-9
    Nw=N@Rm.T; L=V(*light);L[1]*=-1; L/=np.sqrt(L@L) # world: x right, y away, z up
    lam=Nw@L; ao=np.clip(m.dist(Q+N*3)/3,0,1)
    v=.5+.42*lam+.16*(ao-.8)+.06*Nw[:,2]
    mats=np.array([p[0] for p in m.parts],object)[who]
    if m.paint is not None: mats=m.paint(Q,mats.copy(),N)
    fz=np.isin(mats,FUR); g=np.sin(Q[:,0]*.9+np.sin(Q[:,2]*1.3+Q[:,1])*1.8)*np.sin(Q[:,1]*1.5+Q[:,2]*1.1+np.sin(Q[:,0]*.7)*2)
    v=v+fz*m.fur*g
    hd=np.isin(mats,HARD); v=np.where(hd,.5+(v-.5)*1.25,v) # metal and cloth get harder light
    names=sorted(set(mats)); 
    for n in names:
        s=mats==n; r=np.array(RAMP[n],np.uint8); lv=np.digitize(v[s],[.27,.48,.72,.91] if len(r)==5 else np.linspace(.3,.85,len(r)-1)) ; col[idx[s]]=r[np.clip(lv,0,len(r)-1)]
    # downsample: commonest color of each 3x3 cell
    code=(col[:,0].astype(int)<<16|col[:,1].astype(int)<<8|col[:,2].astype(int))+1; code[~hit]=0
    C=code.reshape(H,SS,W,SS).transpose(0,2,1,3).reshape(H*W,SS*SS); T=np.where(hit,t,1e9).reshape(H,SS,W,SS).transpose(0,2,1,3).reshape(H*W,-1)
    S=np.sort(C,1); cnt=(C[:,:,None]==C[:,None,:]).sum(2)+(C>0)*.1; b=C[np.arange(H*W),cnt.argmax(1)]; full=(C>0).sum(1)>=5
    nz=np.where(C>0,cnt,0); b=np.where(full,C[np.arange(H*W),nz.argmax(1)],0).reshape(H,W); z=np.where(full,np.median(np.where(C>0,T,np.nan) if False else np.where(C>0,T,1e6),1),1e6).reshape(H,W)
    img=np.zeros((H,W,4),np.uint8); b1=b-1; on=b>0
    img[on]=np.stack([(b1>>16)&255,(b1>>8)&255,b1&255,np.full_like(b1,255)],-1)[on]
    # inner lines where the depth jumps: the farther pixel gets ink-tinted
    if edge:
        far=np.zeros((H,W),bool)
        for dy,dx in((0,1),(0,-1),(1,0),(-1,0)):
            zz=np.roll(z,(dy,dx),(0,1)); oo=np.roll(on,(dy,dx),(0,1)); far|=on&oo&(z-zz>edge/scale)
        img[far,:3]=(img[far,:3]*.28+np.array(INK)*.72*1.1).astype(np.uint8)
    # eyes and other hand-set pixels
    for s in m.stamps:
        q=Rm@V(*s['at']); x=fx+scale*(q@right); y=fy-scale*(q@up); dq=(q+fwd*back)@fwd
        nn=Rm@V(*s.get('n',(1,0,0)));
        if nn@fwd>s.get('lim',-.12): continue
        xi,yi=int(np.floor(x)),int(np.floor(y))
        if 0<=xi<W and 0<=yi<H and z[yi,xi]<dq-s.get('slack',3): continue
        for dx,dy,c in s['px'](nn@right):
            if 0<=yi+dy<H and 0<=xi+dx<W: img[yi+dy,xi+dx]=(*hx(c)[0],255)
    if out:
        a=img[:,:,3]>0; n=np.zeros_like(a)
        for dy,dx in((0,1),(0,-1),(1,0),(-1,0)): 
            r=np.roll(a,(dy,dx),(0,1)); n|=r
        img[n&~a]=(*INK,255)
        if depth:
            zz=np.minimum.reduce([np.roll(z,d,(0,1)) for d in((0,1),(0,-1),(1,0),(-1,0))]); z=np.where(n&~a,zz,z)
    return (img,(z-back)*scale) if depth else img
def eye(iris='1a1210',white='fff6df',big=True):
    def f(s):
        d=1 if s>=0 else -1
        return [(0,0,'140c0a'),(0,1,'140c0a'),(d*-1,0,white),(0,-1,'140c0a')] if big else [(0,0,'140c0a'),(0,1,'140c0a')]
    return f
def big(img,k): return Image.fromarray(img).resize((img.shape[1]*k,img.shape[0]*k),0)
def sheet(ims,k=5,bg=(196,160,104)):
    w=sum(i.shape[1] for i in ims)*k;h=max(i.shape[0] for i in ims)*k;o=Image.new('RGB',(w,h),bg);x=0
    for i in ims: b=big(i,k);o.paste(b,(x,h-b.height),b);x+=b.width
    return o
