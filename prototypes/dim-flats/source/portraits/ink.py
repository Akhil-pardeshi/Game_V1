# Paints the passes of rig.py like an inked manga portrait: lines of changing width, brushed shadows, hatching, rust and scratches.
import OpenEXR,numpy as np,json,sys
from scipy import ndimage as nd
from PIL import Image
rng=np.random.default_rng(7); G=nd.gaussian_filter
def load(n):
    f=OpenEXR.File(f'/tmp/port-{n}.exr',separate_channels=False); d={p.name().split('.')[-1]:p.channels for p in f.parts}; one=lambda k:[c.pixels for c in d[k].values()]
    J=json.load(open(f'/tmp/port-{n}.json')); return dict(A=one('Combined')[0][...,3],P=np.stack(one('Position'),-1),N=np.stack(one('Normal'),-1),I=np.round(one('Object Index')[0]).astype(int),L=one('Diffuse Direct')[0].mean(-1),O=one('Ambient Occlusion')[0].mean(-1),J=J)
step=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def noise3(p,f,seed=0,oct=3): # smooth noise from a position in space, so that it sticks to the part
    r=np.random.default_rng(seed); g=r.random((32,32,32)).astype(np.float32); o=0;a=1;t=0
    for k in range(oct): q=(p*f*2**k+r.random(3)*32)%32; o=o+a*nd.map_coordinates(g,[q[...,i].ravel() for i in range(3)],order=1,mode='grid-wrap').reshape(p.shape[:-1]); t+=a; a*=.5
    return o/t
def flow(shape,vx,vy,n,seed=1,soft=.8): # brush hairs: noise smeared along a direction
    w=G(np.random.default_rng(seed).standard_normal(shape),soft).astype(np.float32); H,W=shape; Y,X=np.mgrid[:H,:W].astype(np.float32); o=w.copy()
    for s in(1,-1):
        y,x=Y.copy(),X.copy()
        for i in range(n):
            iy,ix=np.clip(y,0,H-1).astype(int),np.clip(x,0,W-1).astype(int); y+=s*vy[iy,ix]*1.5; x+=s*vx[iy,ix]*1.5; o+=nd.map_coordinates(w,[y,x],order=1,mode='nearest')
    o/=o.std(); return o
c=lambda h:np.array([int(h[i:i+2],16)/255 for i in(0,2,4)],np.float32)
# kind: colour in the light, main colour, shadow, deep shadow, shine (0 to 1), rust (0 to 1)
K=dict(olive=('c6bf82','989459','5f5f44','33323a',.25,.55),olive2=('aea668','7f7a47','50503a','2d2c34',.2,.5),rust=('cf7f4a','a95a33','6f3a2c','3c2329',.2,.25),steel=('b5b6ae','84898a','565b64','2d2f3b',.55,.3),dark=('6a6468','474449','2e2c34','1b1920',.45,.05),brass=('ecc86d','bf9140','7d5831','412c2a',.7,.1),bolt=('e6cf97','a98a52','66502f','33262a',.6,.0),
 blue=('7ba1ac','4f7a8a','34525f','232f3d',.3,.5),bone=('f3e6c4','d8c296','9c8364','5b4a46',.25,0),spike2=('f0cf78','c99a45','86602f','45302b',.45,.0),eye=('ffb347','f0661c','a5301a','4a1620',0,0),spike=('d99a63','b06a3c','713f2e','3a2329',.4,.1),shell=('b9bcae','8f948b','5f645f','343640',.3,.5),cable=('8f4a38','6a332c','452427','2a1a20',.35,0),cable2=('5f6a4b','45503a','2f382f','1f2526',.35,0),hazard=('e9bd4e','c6952f','85602a','453129',.15,.3),yellow=('eac25a','c6962f','86602b','453129',.3,.3),
 glow_o=('ffd27a','ff8a2a','d9531c','8a2a1a',.6,0),glow_r=('ff9a7a','e03a26','a02320','5a1620',.6,0),glow_b=('d9f6ff','5cc6fa','1f86cf','143f7a',.6,0),lens=('ffb347','f0661c','a5301a','4a1620',0,0),x=('ff00ff',)*4+(0,0)); INK=c('17110f')
def paint(n,out=1024,seed=3,hatch=(.86,.5),swap={},light='r',ls=1.):
    d=load(n); A,P,N,I,L,O,J=[d[k] for k in 'APNILOJ']; S=A.shape[0]; u=S/1024*ls; on=A>.5; I=np.where(on,I,0); parts=J['parts']; [p.update(kind=swap.get(p['kind'],p['kind'])) for p in parts]; N=N/np.maximum(np.linalg.norm(N,axis=-1,keepdims=True),1e-6); cam=np.array(J['cam']); V=cam-P; dist=np.linalg.norm(V,axis=-1); V/=np.maximum(dist[...,None],1e-6); face=(N*V).sum(-1)
    L=np.clip(nd.median_filter(L,3),0,1.2); O=np.clip(G(O,1.5*u),0,1); nx,nz=N[...,0],-N[...,2]
    Q=np.zeros_like(P) # position inside each part
    for i,p in enumerate(parts): m=I==i+1; M=np.array(p['inv']); Q[m]=P[m]@M[:3,:3].T+M[:3,3]
    # brush direction: around the form, falling back to a slant on flat parts
    b=G(nx,6*u),G(nz,6*u); vx,vy=-b[1],b[0]; l=np.hypot(vx,vy); k=step(.15,.5,l); vx,vy=vx/np.maximum(l,1e-6)*k+.5*(1-k),vy/np.maximum(l,1e-6)*k-.86*(1-k); l=np.maximum(np.hypot(vx,vy),1e-6); vx/=l;vy/=l
    hair=flow(A.shape,vx,vy,int(26*u),seed,.9*u); wide=flow(A.shape,vx,vy,int(34*u),seed+1,2.6*u); big=noise3(P,1.7,seed+2)-.5
    tone=L*.82*(.55+.45*O)+.26*O*(.55+.45*np.clip(N[...,2]*.5+.5,0,1)); T=tone+wide*.045+hair*.02+big*.16
    C=np.zeros((*A.shape,3),np.float32); shine=np.zeros(A.shape,np.float32); rusty=np.zeros(A.shape,np.float32); glow=np.zeros(A.shape,bool)
    for kind in {p['kind'] for p in parts}:
        m=np.isin(I,[i+1 for i,p in enumerate(parts) if p['kind']==kind]); a,bb,s,dk=[c(x) for x in K[kind][:4]]; t=T[m][:,None]
        C[m]=dk+(s-dk)*step(.1,.17,t)+(bb-s)*step(.30,.37,t)+(a-bb)*step(.66,.74,t); shine[m]=K[kind][4]; rusty[m]=K[kind][5]; glow|=m&(kind.startswith('glow') or kind in('lens','eye'))
    lines=[]
    # worn paint: patches with a thin inked edge
    off=np.array([i*3.71%7 for i in range(len(parts)+1)])[I][...,None]; w=noise3(Q+off,2.3,seed+5,4)+.10*(noise3(Q+off,9,seed+6,2)-.5)+.03*hair/3; thr=.735-.13*rusty; worn=on&(w>thr)&(rusty>.05)&~glow; t=T[...,None]
    R=c('3d2226')+(c('6d3626')-c('3d2226'))*step(.14,.24,t)+(c('a8562d')-c('6d3626'))*step(.3,.44,t)+(c('cf7c43')-c('a8562d'))*step(.66,.85,t); C=np.where(worn[...,None],R*(1+.05*hair[...,None]),C); wl=(w>thr)!=(nd.maximum_filter(w>thr,3))
    for i,p in enumerate(parts): # black and yellow stripes
        if p['kind'] in('hazard',): m=I==i+1; q=Q[m]; ang=np.arctan2(q[:,1],q[:,0])*p.get('n',0)/(2*np.pi)+q[:,2]*p.get('tilt',3) if p.get('n') else (q[:,0]+q[:,2]*.6)*7; z=(ang%1)<.5; x=C[m]; x[z]=(c('2b272d')*(.7+.6*np.clip(T[m][z],0,1)[:,None])); C[m]=x
        if p['kind'] in('lens','eye'): m=I==i+1; q=Q[m]; q=q[:,[0,1]] if p['flat']==2 else q[:,[0,2]]; C[m]=lens(q,p['R'],light)
        if p['kind'].startswith('glow'): m=I==i+1; a,bb,s,dk=[c(x) for x in K[p['kind']][:4]]; f=face[m][:,None]+wide[m][:,None]*.03; C[m]=s+(bb-s)*step(.25,.5,f)+(a-bb)*step(.72,.9,f)
    C*=(1+.045*hair+.05*wide/2)[...,None]; C=np.clip(C+np.where(glow,0,big*.10)[...,None]*c('ffd9b0'),0,1)
    # ---- ink
    Z=np.where(on,dist,9e9); dx=lambda a,s:np.abs(a-np.roll(a,1,s)); sil=(on!=np.roll(on,1,0))|(on!=np.roll(on,1,1))
    part=((I!=np.roll(I,1,0))|(I!=np.roll(I,1,1)))&on&np.roll(on,1,0)&np.roll(on,1,1)&~sil; pl=lambda s:np.minimum(np.abs((N*(P-np.roll(P,1,s))).sum(-1)),np.abs((np.roll(N,1,s)*(P-np.roll(P,1,s))).sum(-1))); jump=on&((pl(0)>.045)|(pl(1)>.045))&~sil
    Ns=np.stack([G(N[...,i],.8*u) for i in range(3)],-1); cr=np.maximum(1-(Ns*np.roll(Ns,2,0)).sum(-1)/1,1-(Ns*np.roll(Ns,2,1)).sum(-1)); crease=on&(cr>.16)&~sil&~part
    weight=np.array([1]+[p['line'] for p in parts])[I]; weight=np.minimum(weight,np.minimum(np.roll(weight,1,0),np.roll(weight,1,1))) ; weight[~on]=1
    wob=noise3(P*[1,1,1],3.1,seed+9,2)-.5; wob=np.where(on,wob,0); dark=1-step(.2,.75,G(np.where(on,L,0),5*u)/np.maximum(G(on.astype(float),5*u),.05))
    ink=np.zeros(A.shape)
    def draw(e,r): # every edge pixel gets its own width
        nonlocal ink
        if not e.any(): return
        D,ix=nd.distance_transform_edt(~e,return_indices=True); r=nd.maximum_filter(np.where(e,r,0),3)[ix[0],ix[1]] if False else r[ix[0],ix[1]]; ink=np.maximum(ink,np.clip(r-D+.5,0,1))
    sm=lambda r:G(r,2.5*u); wob2=G(rng.standard_normal(A.shape),14*u); wob2/=wob2.std()
    draw(sil,sm(np.full(A.shape,2.7*u)+1.3*u*dark+.8*u*wob2)); draw(jump&~part,sm((2.1+1.2*dark)*u*weight+.6*u*wob2)); draw(part,sm((1.5+1.4*dark)*u*weight+.55*u*wob2)); draw(crease,sm(np.clip(.95+.9*dark+.55*wob2,0,3)*u*weight)); draw(wl&on&~glow&(rusty>.05),sm(np.clip(.35+.55*wob2,0,1.3)*u))
    # hatching: the darker, the fatter. Slanted to the part, second layer across it in the deepest shadow
    Y,X=np.mgrid[:S,:S].astype(np.float32); sl=np.array([0]+[((i*37)%5-2)*.09 for i in range(len(parts))])[I]
    def hatchs(angle,gap,lim,fat):
        an=angle+sl; v=(X*np.sin(an)+Y*np.cos(an)+(wob2*1.6+big*26)*u); q=v/(gap*u); j=np.floor(q).astype(int); rr=np.random.default_rng(5).random(4096); rag=rr[j%4096]; al=(X*np.cos(an)-Y*np.sin(an))/(90*u)+rag*7; br=rr[(j*7+np.floor(al).astype(int)*131)%4096]; ends=np.minimum(al%1,1-al%1)*6
        wd=np.clip((lim*(.75+.5*rag)-tone)/lim*1.5,0,1)*fat*np.clip(ends,0,1)*(br>.25); return np.clip((wd*gap*.5-np.abs(q%1-.5)*gap)*u+.5,0,1)*on*~glow*(wd>.04)
    size=np.bincount(I.ravel(),minlength=len(parts)+1)[I]/S**2; hm=step(.002,.006,size); h1=hatchs(.95,6.4,.33,.55)*hm; h2=hatchs(2.35,6.4,.17,.5)*hm; ink=np.maximum(ink,np.maximum(h1*.92,h2*.92)*np.where(np.isin(I,[i+1 for i,p in enumerate(parts) if p['kind'] in('dark',)]),.5,1)); ink=np.maximum(ink,step(.14,.05,tone+wide*.012)*on*~glow*.9)
    # light: worn bright edges on the lit side, and shine
    ed=crease|part; D=nd.distance_transform_edt(~ed); hl=np.clip((1.9*u-np.abs(D-4.4*u))+.3,0,1)*step(.1,.9,wob2+wide*.35)*step(.5,.75,L)*on*~glow*~worn; C=C+(np.clip(C*1.25+.22,0,1)-C)*hl[...,None]*.85
    hv=V+np.array([-.45,-.55,.75]); hv/=np.linalg.norm(hv,axis=-1,keepdims=True); sp=(N*hv).sum(-1); sp=step(.965,.99,sp+hair*.004+wide*.004)*shine*(L>.35)*~worn*on; C=C+(c('fff6dc')-C)*(sp*.9)[...,None]
    lamp=np.isin(I,[i+1 for i,p in enumerate(parts) if p['kind'] in('lens','eye')]); em=np.minimum(G(lamp.astype(float),9*u)*.55+G(lamp.astype(float),30*u)*.75,1)*~lamp*on; lc=c(LIGHT[light][1])*.5+c(LIGHT[light][2])*.5; C=C*(1-ink[...,None])+INK*ink[...,None]; C=1-(1-C)*(1-em[...,None]*lc*.8); A2=np.clip(np.maximum(G(on.astype(float),.6*u),ink),0,1); im=np.dstack([C*A2[...,None],A2]); im=Image.fromarray((np.clip(im,0,1)*255).astype(np.uint8),'RGBA') ; B=np.array(im).astype(float); al=np.maximum(B[...,3:]/255,1e-3); B[...,:3]=np.clip(B[...,:3]/al,0,255); return Image.fromarray(B.astype(np.uint8)).resize((out,out),Image.LANCZOS)
LIGHT=dict(r=('ffe3d2','ff6a4d','e8201c','a30f18','4a0a14'),b=('effcff','8fe6ff','2aa8f2','1565b4','0c2a5a'))
def lens(q,R,light): # a lamp: bright glass with ribs, no pupil
    x,y=q[:,0]/R,q[:,1]/R; r=np.hypot(x,y)[:,None]; h=np.hypot(x*.9,(y+.06)*1.1)[:,None]; a,b,d,e,f=[c(k) for k in LIGHT[light]]
    o=a+(b-a)*step(.12,.40,h)+(d-b)*step(.36,.66,h)+(e-d)*step(.74,.90,r)+(f-e)*step(.9,1.,r)
    rib=np.abs(((y*3.6+.5)%1)-.5)[:,None]; k=step(.085,.045,rib)*step(.94,.86,r)*(.25+.6*step(.15,.6,h)); o=o+(e-o)*k; k=step(.035,.02,np.abs(r-.80)); o=o+(f-o)*k*.8
    g=step(1.06,.94,np.hypot((x+.42)/.19,(y-.46)/.12))[:,None]; return o+(c('fffaf2')-o)*g*.95
if __name__=='__main__':
    for n in sys.argv[2:]:
        if n=='beacon-friend': paint('beacon',int(sys.argv[1]),light='b',swap=dict(glow_o='glow_b',rust='blue')).save(n+'.png')
        else: paint(n,int(sys.argv[1]),swap=dict(glow_b='glow_r',glow_o='glow_r')).save(n+'.png')
