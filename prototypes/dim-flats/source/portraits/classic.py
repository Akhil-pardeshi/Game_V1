# The five playable animals with the body shapes of the older figures (cast.py), in the colours of the portraits.
# Old space: +x front, z up, about 18 units = 1 of ours.
import sys; sys.path.insert(0,'/home/user/sw/fights/art')
import numpy as np, cast, px
from px import V,cap,ell,band,box,cyl,cut,grow,torus
U=18.; old=lambda q:np.stack([-q[:,1],q[:,0],q[:,2]],-1)*U; new=lambda P:np.stack([P[:,1],-P[:,0],P[:,2]],-1)/U
ab=np.abs; BODY={'fur','furdk','cream','gor','gface','sil','black','white','feather','skin','shell','shelld','pink'}
def egg(q,c,r): return ((ab(q[:,1])-c[1])/r[1])**2+((q[:,0]-c[0])/r[0])**2+((q[:,2]-c[2])/r[2])**2<1
def drop(m,f): m.parts=[p for i,p in enumerate(m.parts) if not f(i,p)]
def hollow(P,N,c,r): # the front of an ear
    return egg(P,c,r)&(N[:,0]>.25)
def ferret(t=None):
    m=cast.ferret(t); b=cast.br(.7) if t is None else np.sin(4*np.pi*t)*.8; H=V(14,0,20+b*.5); m.H=H
    def paint(P,M,N):
        q=P-H; hd=(M=='cream')|((q[:,0]>-7)&(q[:,2]>3)&(M=='fur')); c=M=='cream'; a=ab(q[:,1])
        M[c]='fur'; M[c&((q[:,2]<.3-.35*(q[:,0]-2)*(q[:,0]<2))&(q[:,0]>-3.2))]='cream'; M[c&(q[:,0]>6.2)]='cream'
        M[c&egg(q,(4.6,3.4,1.5),(3.6,3.3,2.3))]='furdk'; M[c&(a<1.1)&(q[:,0]>5)&(q[:,2]>-.6)&(q[:,0]<8.4)]='fur'; M[c&egg(q,(4.4,2.9,4.1),(2.2,2.1,.9))]='cream'
        M[(M=='fur')&hollow(q,N,(-.6,5,5.2),(3,1.75,1.95))]='pink'; M[(M=='fur')&(P[:,2]<8.2)&(P[:,0]<9)]='furdk'; M[(M=='fur')&(P[:,0]>9)&(P[:,2]<12.5)&(ab(P[:,1])<3.3)]='cream'; return M
    m.paint=paint; m.eye=(H+V(5.0,3.2,1.0),(.70,.66,.10),1.62); return m
def armadillo(t=None):
    m=cast.armadillo(t); b=cast.br(.7) if t is None else np.sin(4*np.pi*t)*.6; H=V(14.5,0,13+b*.5); p0=m.paint; m.H=H
    def paint(P,M,N):
        M=p0(P,M,N); q=P-H; M[(M=='skin')&hollow(q,N,(-2.6,3.6,6.4),(2.5,1.25,2.9))]='pink'; M[(M=='skin')&(P[:,2]<2.6)]='shell'; return M
    m.paint=paint; m.eye=(H+V(3.5,3.25,.15),(.52,.84,.10),1.38); return m
def skunk(t=None):
    m=cast.skunk(t); b=cast.br(.7) if t is None else np.sin(4*np.pi*t)*.7; H=V(13,0,17.5+b*.5); p0=m.paint; m.H=H
    def paint(P,M,N):
        q=P-H; M=p0(P,M,N); M[(M=='black')&hollow(q,N,(-.4,4.6,5.1),(3,1.5,1.55))]='pink'; M[(M=='black')&(P[:,0]>8)&(P[:,2]<11.5)&(ab(P[:,1])<1.3)]='white'; M[((M=='black')|(M=='white'))&(P[:,0]<-8)&(P[:,2]>34.5)]='white'; return M
    m.paint=paint; m.eye=(H+V(4.5,3.4,.5),(.68,.68,.10),1.5); return m
def gorilla(t=None):
    m=cast.gorilla(t); b=cast.br(.7) if t is None else np.sin(4*np.pi*t); H=V(17,0,38+b); p0=m.paint; m.H=H
    drop(m,lambda i,p:p[0] in('olive','brass')); i=[i for i,p in enumerate(m.parts) if p[0]=='leather' and len(p[1])==1]; T=grow(cap((-7,0,19.5+b),(6,0,28+b),11.8,12.8),.9)
    m.add('leather',band(T,(1,0,25),(.55,-.62,.45),1.9),k=0) # the second belt
    m.add('olive',box((-11.5,0,32.5+b),(4.6,6.6,6.2),2.2,0,-28),k=1.5); m.add('olive',box((-14.6,0,29.2+b),(2.4,5,3.4),1.4,0,-28),k=1); m.add('roll',cyl((-7.6,0,40.2+b),2.5,7.6,90,90)); 
    for s in(-1,1): m.add('leather',cyl((-7.6,s*4,40.2+b),2.8,.7,90,90)); 
    for s in(-1,1): m.add('dark',ell(H+V(11.1,s*1.15,-2.7),(.5,.65,.5)))
    m.add('dark',cap(H+V(10.6,-2.4,-5.6),H+V(11.3,0,-5.4),.28),cap(H+V(11.3,0,-5.4),H+V(10.6,2.4,-5.6),.28),k=0); m.add('gface',ell(H+V(7.9,0,2.5),(2.0,4.6,1.1)))
    def paint(P,M,N):
        M=p0(P,M,N); q=P-H; M[(M=='gor')&(P[:,0]>11)&(q[:,2]<-9.5)&(ab(P[:,1])<8)&(P[:,2]>19)&(N[:,0]>.1)]='gface'; return M
    m.paint=paint; m.eye=(H+V(8.1,2.25,.75),(.94,.30,.04),1.2); return m
def eagle(t=0):
    m=cast.eagle(t); f=np.sin(2*np.pi*(t or 0)); H=V(12,0,26-f*1.6+8); m.H=H; drop(m,lambda i,p:p[0] in('leather','brass','lens'))
    m.add('leather',band(ell(H+V(-.3,0,0),(6.9,6.5,6.3)),H+V(1.4,0,2.9),(-.55,0,.83),1),k=0)
    for s in(-1,1): m.add('brass',cyl(H+V(3.3,s*2.35,4.5),2.3,1.2,0,-38)); m.add('lens',cyl(H+V(4.0,s*2.35,5.4),1.6,1.2,0,-38)); m.add('white',cap(H+V(5.2,s*1.6,1.5),H+V(2.6,s*4.3,2.5),.75,.9))
    def paint(P,M,N): 
        k=M=='feather'; y=ab(P[:,1]); far=y>19; M[k&far]='furdk'; M[k&~far&(y>6)&(P[:,0]<-4.5)]='furdk'; return M
    m.paint=paint; m.stamps=[]; m.eye=(H+V(4.1,3.0,.35),(.74,.66,.02),1.45); return m
MODEL=dict(ferret=ferret,armadillo=armadillo,skunk=skunk,gorilla=gorilla,eagle=eagle); NOW=[None]; CACHE={}
def get(n,t=None):
    k=(n,t)
    if k not in CACHE: CACHE.clear(); cast.IDL[0]=None; CACHE[k]=MODEL[n](t)
    return CACHE[k]
MATS=['fur','furdk','cream','pink','gor','gface','sil','black','white','feather','skin','shell','shelld']
COLS=['fbrown','fdark','fcream','fpink','gblack','gskin','gsilver','sblack','swhite','ebrown','askin','aplate','agroove']
def one(fs,k):
    def f(p):
        d=fs[0](p)
        for g in fs[1:]: d=px.smin(d,g(p),k) if k else np.minimum(d,g(p))
        return d
    return f
def where(n):
    def f(q):
        m=get(n,NOW[0]); P=old(q); B=[p for p in m.parts if p[0] in BODY]; D=np.stack([one(p[1],p[2])(P) for p in B]); who=D.argmin(0); d=lambda X:np.min(np.stack([one(p[1],p[2])(X) for p in B]),0)
        N=np.stack([d(P+.25*np.eye(3)[a])-d(P-.25*np.eye(3)[a]) for a in range(3)],1); N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-9
        M=np.array([p[0] for p in B],object)[who]; M=m.paint(P,M.copy(),N) if m.paint else M; o=np.zeros(len(q),int)
        for i,x in enumerate(MATS): o[M==x]=i
        return o
    return f
