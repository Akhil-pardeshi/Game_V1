# Soft shapes for animals: blobs that melt into each other, turned into a mesh. Front is -Y, up is Z.
import numpy as np, bpy, math
from skimage.measure import marching_cubes
from rig import reg, PARTS
V=lambda *a:np.array(a,np.float32)
def rotm(rx,ry,rz):
    a,b,g=[math.radians(t) for t in(rx,ry,rz)]; X=np.array([[1,0,0],[0,math.cos(a),-math.sin(a)],[0,math.sin(a),math.cos(a)]]); Y=np.array([[math.cos(b),0,math.sin(b)],[0,1,0],[-math.sin(b),0,math.cos(b)]]); Z=np.array([[math.cos(g),-math.sin(g),0],[math.sin(g),math.cos(g),0],[0,0,1]]); return (Z@Y@X).astype(np.float32)
class Clay:
    def __init__(s,k=.08): s.p=[]; s.k=k; s.bump=None
    def e(s,c,r,rot=(0,0,0),k=None,m=False,sub=False): # egg
        for g in((1,-1) if m else(1,)): s.p.append(('e',V(c[0]*g,c[1],c[2]),V(*(r if hasattr(r,'__len__') else(r,)*3)),rotm(rot[0],rot[1]*g,rot[2]*g),s.k if k is None else k,sub))
        return s
    def c(s,a,b,ra,rb=None,k=None,m=False): # limb
        for g in((1,-1) if m else(1,)): s.p.append(('c',V(a[0]*g,*a[1:]),V(b[0]*g,*b[1:]),(ra,ra if rb is None else rb),s.k if k is None else k,False))
        return s
    def chain(s,pts,rs,k=None,m=False):
        for i in range(len(pts)-1): s.c(pts[i],pts[i+1],rs[i],rs[i+1],k,m)
        return s
    def d(s,P):
        o=None
        for q in s.p:
            if q[0]=='e':
                _,c,r,R,k,sub=q; x=(P-c)@R; a=np.linalg.norm(x/r,axis=-1); b=np.linalg.norm(x/(r*r),axis=-1); v=np.where(b<1e-6,-r.min(),a*(a-1)/np.maximum(b,1e-6))
            else:
                _,a,b,(ra,rb),k,sub=q; ab=b-a; t=np.clip(((P-a)@ab)/max(float(ab@ab),1e-9),0,1); v=np.linalg.norm(P-a-t[...,None]*ab,axis=-1)-(ra+(rb-ra)*t)
            if o is None: o=v
            elif sub: h=np.clip(.5-.5*(o+v)/k,0,1); o=o*(1-h)-v*h+k*h*(1-h)
            else: h=np.clip(.5+.5*(o-v)/max(k,1e-4),0,1); o=o*(1-h)+v*h-k*h*(1-h)
        return o+(s.bump(P) if s.bump else 0)
    def box(s):
        lo=[];hi=[]
        for q in s.p:
            if q[0]=='e': r=q[2].max(); lo.append(q[1]-r); hi.append(q[1]+r)
            else: r=max(q[3]); lo.append(np.minimum(q[1],q[2])-r); hi.append(np.maximum(q[1],q[2])+r)
        return np.min(lo,0)-.06,np.max(hi,0)+.06
    def mesh(s,kind,h=.014,line=1.,**kw):
        lo,hi=s.box(); n=np.ceil((hi-lo)/h).astype(int)+1; G=np.stack(np.meshgrid(*[lo[i]+h*np.arange(n[i]) for i in range(3)],indexing='ij'),-1).astype(np.float32); D=np.concatenate([s.d(g) for g in np.array_split(G,max(1,n[0]//40))])
        v,f,_,_=marching_cubes(D,0.,spacing=(h,)*3); return raw(v+lo,f[:,::-1],kind,line=line,**kw)
def raw(v,f,kind,**kw):
    me=bpy.data.meshes.new('m'); me.from_pydata([tuple(map(float,x)) for x in v],[],[tuple(map(int,x)) for x in f]); me.update(); o=bpy.data.objects.new('m',me); bpy.context.collection.objects.link(o); return reg(o,kind,**kw)
def strap(s,c,n,w,t,kind,line=.8,smooth=3,N=140,reach=1.4,arc=None,**kw): # a belt that lies on the shape s: cut through point c, at a right angle to n
    c=V(*c); n=V(*n); n/=np.linalg.norm(n); u=np.cross(n,V(0,0,1)); u=V(1,0,0) if np.linalg.norm(u)<.2 else u/np.linalg.norm(u); v=np.cross(n,u); th=np.linspace(*(arc or(0,2*np.pi)),N,endpoint=arc is not None); dirs=np.cos(th)[:,None]*u+np.sin(th)[:,None]*v
    off=np.array([-.5,-.5,-.38,0,.38,.5,.5])*w; up=np.array([-.03,t*.5,t,t,t,t*.5,-.03]); rr=np.linspace(0.01,reach,260); R=np.empty((N,len(off)))
    for j,o in enumerate(off):
        P=c+n*o+dirs[:,None]*rr[None,:,None]; D=s.d(P.astype(np.float32)); R[:,j]=rr[np.argmax(D>0,1)]
    from scipy.ndimage import gaussian_filter1d as g1
    R=g1(R,smooth,axis=0,mode='wrap' if arc is None else 'nearest'); R=np.maximum(R,R.mean(1,keepdims=True)-.01)+up
    P=c+n*off[None,:,None]+dirs[:,None]*R[...,None]; K=len(off); f=[]
    for i in range(N if arc is None else N-1):
        for j in range(K-1): a,b=i*K+j,((i+1)%N)*K+j; f.append((a,a+1,b+1,b))
    return raw(P.reshape(-1,3),f,kind,line=line,**kw)
def onto(s,c,d,far=2.): # the point on shape s seen from c along d, and the way out of the surface there
    c=V(*c); d=V(*d); d/=np.linalg.norm(d); r=np.linspace(0.01,far,600); P=(c+d*r[:,None]).astype(np.float32); p=P[np.argmax(s.d(P)>0)]; e=.01; g=V(*[float(s.d((p+e*V(*a))[None])[0]-s.d((p-e*V(*a))[None])[0]) for a in np.eye(3)]); return p,g/np.linalg.norm(g)
