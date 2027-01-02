# The same solid models drawn sharp: clean cel shading, smooth ink lines, no pixel grid.
# One unit = one CSS-like unit of the scene (260 x 560). K = picture pixels per unit, SS = samples per pixel for smooth edges.
import numpy as np, px
from px import *
from scipy import ndimage as nd
SS=2; LINE=(26,15,14); CREAM=(255,243,214)
ramp('eyew','c9b48a e8d6ac fff6df fffdf2 ffffff'); ramp('iris','7a3d0c b46412 f0a21c ffc93f ffe48c'); ramp('ink','120b0b 120b0b 120b0b 120b0b 120b0b')
def disc(r): r=max(r,.5);n=int(np.ceil(r));y,x=np.mgrid[-n:n+1,-n:n+1];return x*x+y*y<=r*r+.2
def grow_mask(a,r): return nd.distance_transform_edt(~a)<=r if a.any() else a
def eyes(m,size=1.):
    """real eyes in place of the hand-set pixels"""
    for s in m.stamps:
        at=V(*s['at']);n=V(*s['n']);n/=np.sqrt(n@n);side=np.cross(V(0,0,1),n);side/=np.sqrt(side@side)+1e-9;e=s.get('r',1.55)*size
        m.add('ink',ell(at-n*.55,(e*1.42,)*3)); m.add('iris',ell(at+n*.12,(e*1.14,)*3)); m.add('ink',ell(at+n*.98,(e*.58,)*3)); m.add('eyew',ell(at+n*1.25+V(0,0,.62*e)+side*.25*np.sign(at[1])*-1,(e*.3,)*3))
    m.stamps=[]; return m
def render_hd(m,W,H,yaw=0,elev=30,scale=1.,foot=None,K=4,light=(-.45,.55,.72),edge=2.4,back=60,out=.95,inner=.5,seam=.3,halo=0,raw=False,eye_size=1.):
    if m.stamps: eyes(m,eye_size)
    F=K*SS; fx,fy=foot or (W/2,H-8); w,h=int(round(W*F)),int(round(H*F)); e=np.radians(elev); Rm=rot(yaw)
    right=V(1,0,0); up=V(0,np.sin(e),np.cos(e)); fwd=V(0,np.cos(e),-np.sin(e)); D=fwd@Rm
    def org(X,Y): return (X[:,None]*right+Y[:,None]*up-fwd*back)@Rm
    # coarse pass: one ray per block tells where the fine rays may start
    B=F; bw,bh=-(-w//B),-(-h//B); X,Y=np.meshgrid((np.arange(bw)+.5)*B/F-fx,(np.arange(bh)+.5)*B/F-fy); O=org(X.ravel()/scale,-Y.ravel()/scale); t=np.zeros(bw*bh); live=np.arange(len(t)); ok=np.zeros(len(t),bool); rad=1.5/scale
    for _ in range(60):
        d=m.dist(O[live]+t[live,None]*D); k=d<rad; ok[live[k]]=True; live=live[~k]; t[live]+=(d[~k]-rad*.5)*.85; live=live[t[live]<back*2.2]
        if not len(live): break
    t0=np.where(ok,t,1e6).reshape(bh,bw); 
    T=np.repeat(np.repeat(t0,B,0),B,1)[:h,:w].ravel(); idx=np.flatnonzero(T<1e5); X,Y=np.meshgrid((np.arange(w)+.5)/F-fx,(np.arange(h)+.5)/F-fy); O=org(X.ravel()[idx]/scale,-Y.ravel()[idx]/scale); t=np.maximum(T[idx]-rad,0); live=np.arange(len(idx)); hit=np.zeros(len(idx),bool)
    for _ in range(60):
        d=m.dist(O[live]+t[live,None]*D); t[live]+=d*.9; k=d<.02; hit[live[k]]=True; live=live[~k&(t[live]<back*2.2)]
        if not len(live): break
    Q=(O+t[:,None]*D)[hit]; ids=idx[hit]; _,who=m.dist(Q,True); eps=.12
    N=np.stack([m.dist(Q+eps*np.eye(3)[a])-m.dist(Q-eps*np.eye(3)[a]) for a in range(3)],1); N/=np.sqrt((N**2).sum(1))[:,None]+1e-9
    Nw=N@Rm.T; L=V(*light);L[1]*=-1;L/=np.sqrt(L@L); lam=Nw@L; ao=np.clip(m.dist(Q+N*3)/3,0,1); v=.5+.42*lam+.16*(ao-.8)+.06*Nw[:,2]
    mats=np.array([p[0] for p in m.parts],object)[who]
    if m.paint is not None: mats=m.paint(Q,mats.copy(),N)
    fz=np.isin(mats,px.FUR); 
    # fur: short pointed strokes along the shade borders
    a=np.abs(((Q[:,0]*.55+Q[:,1]*.75+np.sin(Q[:,2]*.5)*.6)%1)*2-1); g=(a-.5)*(.6+.4*np.sin(Q[:,2]*.8+Q[:,0]*.4)); v=v+fz*m.fur*1.1*g
    v=np.where(np.isin(mats,px.HARD),.5+(v-.5)*1.2,v); names=sorted(set(mats)); col=np.zeros((len(Q),3)); mid=np.zeros(len(Q),int)
    for i,n in enumerate(names):
        s=mats==n; r=np.array(RAMP[n],float); q=[.24,.47,.76,.95] if len(r)==5 else np.linspace(.3,.85,len(r)-1); col[s]=r[np.digitize(v[s],q)]; mid[s]=i+1
    img=np.zeros((h*w,3)); img[ids]=col; img=img.reshape(h,w,3); on=np.zeros(h*w,bool); on[ids]=True; on=on.reshape(h,w); z=np.full(h*w,1e6); z[ids]=t[hit]; z=z.reshape(h,w); M=np.zeros(h*w,int); M[ids]=mid; M=M.reshape(h,w)
    ln=np.zeros((h,w),bool)
    if inner: 
        zz=nd.minimum_filter(z,footprint=disc(inner*F*.9)); ln|=on&(z-zz>edge/scale)
    if seam: # thin line around gear, so it stands out from the body
        gear=np.isin(M,[i+1 for i,n in enumerate(names) if n not in px.FUR and n not in('ink','iris','eyew','skin','gface','shell','shelld','snow','pine','leaf','ott')]); f=disc(seam*F*.7); hi=nd.maximum_filter(M,footprint=f); lo=nd.minimum_filter(np.where(on,M,999),footprint=f); ln|=on&(hi!=lo)&nd.maximum_filter(gear,footprint=f)&~np.isin(M,[i+1 for i,n in enumerate(names) if n in('lens','iris','eyew','glow','cyan')])
    img[ln]=img[ln]*.12+np.array(LINE)*.88
    big=on
    if out: d=nd.distance_transform_edt(~on); big=d<=out*F; img[big&~on]=LINE
    if halo: b2=d<=(out+halo)*F; img[b2&~big]=CREAM; big=b2
    if raw:
        near=nd.distance_transform_edt(~on,return_indices=True)[1] if on.any() else None; z=np.where(big,z[near[0],near[1]],1e6); return img.astype(np.uint8),big,(z-back)*scale
    return down(img,big)
def down(img,a):
    h,w=a.shape; c=(img*a[...,None]).reshape(h//SS,SS,w//SS,SS,3).sum((1,3)); n=a.reshape(h//SS,SS,w//SS,SS).sum((1,3)); o=np.zeros((h//SS,w//SS,4),np.uint8); k=n>0; o[k,:3]=np.round(c[k]/n[k][:,None]); o[...,3]=n*255//(SS*SS); return o
