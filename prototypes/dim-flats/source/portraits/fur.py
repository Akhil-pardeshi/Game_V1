# Paints a figure in the style of the portraits: tufts of fur, brush strokes, ink lines. python3 fur.py <out size> <name@yaw>...
import numpy as np,sys,os; LS=float(os.environ.get('LS','1.6')); GAIN=1.12 if LS>2 else 1.
import numpy as np; from ink import *; from coats import T,COAT
def rgb(n): return np.array([c(h) for h in T[n]])
GLOSS=dict(brass=.8,steel=.5,gold=.8,nose=.7,black=.3,claw=.3,beak=.45,leather=.15,lens2=.9,teal_glass=0)
def figure(n,out=1024,ls=LS,seed=3,swap={},u=None,gain=GAIN,tuft=1.):
    d=load(n); A,P,N,I,L,O,J=[d[k] for k in 'APNILOJ']; S=A.shape[0]; u=u or S/1024; on=A>.5; I=np.where(on,I,0); parts=J['parts']; n_=len(parts); N=N/np.maximum(np.linalg.norm(N,axis=-1,keepdims=True),1e-6); cam=np.array(J['cam']); X=cam-P; dist=np.where(on,np.linalg.norm(X,axis=-1),9e9); X/=np.maximum(np.linalg.norm(X,axis=-1)[...,None],1e-6); face=(N*X).sum(-1)
    L=np.clip(nd.median_filter(L,3),0,1.2); O=np.clip(G(O,1.5*u),0,1); Q=np.zeros_like(P); F=np.zeros((*A.shape,2),np.float32); hairy=np.zeros(A.shape,np.float32); C4=np.zeros((*A.shape,4,3),np.float32); R_=np.zeros(A.shape,int); gl=np.zeros(A.shape,np.float32); spec=[]
    for i,p in enumerate(parts):
        p['kind']=swap.get(p['kind'],p['kind']); m=I==i+1
        if not m.any(): continue
        M=np.array(p['inv']); q=P[m]@M[:3,:3].T+M[:3,3]; Q[m]=q; k=p['kind']
        if k in COAT:
            import classic; classic.NOW[0]=p.get('t')
            cols,where,ln,way=COAT[k]; w=where(q); R_[m]=w+1; C4[m]=np.stack([rgb(x) for x in cols])[w]; hairy[m]=ln; v=way(q); v=v@np.linalg.inv(M[:3,:3]).T; v/=np.maximum(np.linalg.norm(v,axis=-1,keepdims=True),1e-6); v=v-(v*N[m]).sum(-1,keepdims=True)*N[m]; F[m]=np.stack([v[:,0],-v[:,2]],-1)
        elif k in T: C4[m]=rgb(k); gl[m]=GLOSS.get(k,0)
        else: C4[m]=rgb('black'); spec.append(i)
    jmp=np.zeros(A.shape,bool)
    for s_ in(0,1): jmp|=(np.abs(dist-np.roll(dist,1,s_))>.07)&(I==np.roll(I,1,s_))&on
    jmp&=~nd.binary_dilation(~on,iterations=int(3*u)); nx,nz=N[...,0],-N[...,2]; bx,by=G(nx,6*u),G(nz,6*u); cv=np.stack([-by,bx],-1); cv=cv+np.array([.15,-.25]); hr=hairy>0; F=np.where(hr[...,None],F,cv)
    if hr.any(): # the way of the hair, smoothed and carried past the edge of the body
        w=G(hr.astype(float),5*u); S2=np.stack([G(np.where(hr,F[...,j],0),5*u) for j in(0,1)],-1)/np.maximum(w,1e-3)[...,None]; ix=nd.distance_transform_edt(~hr,return_distances=False,return_indices=True); E=S2[ix[0],ix[1]]; near=~hr; F=np.where((hr|~on)[...,None],E,F); Fh=E; Hl=hairy[ix[0],ix[1]]
    l=np.maximum(np.linalg.norm(F,axis=-1,keepdims=True),1e-6); F=F/l
    hair=flow(A.shape,F[...,0],F[...,1],int(22*u*ls**.5),seed,.9*u*ls**.5); wide=flow(A.shape,F[...,0],F[...,1],int(30*u*ls**.5),seed+1,2.4*u*ls**.7)
    if hr.any(): # tufts: every spot of fur may reach a little further along the hair, over what lies behind it
        fl=np.maximum(np.linalg.norm(Fh,axis=-1,keepdims=True),1e-6); Fu=Fh/fl; st=flow(A.shape,Fu[...,0],Fu[...,1],int(17*u*ls),seed+2,1.7*u*ls); tooth=np.clip(st*.6+.15,0,1.5)*10*u*ls*tuft*Hl*np.clip(fl[...,0]*1.6,.35,1)
        Y,Xx=np.mgrid[:S,:S]; keep=np.isin(I,[i+1 for i,p in enumerate(parts) if p['kind'][:3] in('eye','nos','bea','gla','arm_nose','bla')]); best=keep.copy(); sy,sx=Y.copy(),Xx.copy()
        for f in(1.,.66,.33): yy=np.clip(Y-Fu[...,1]*tooth*f,0,S-1).astype(int); xx=np.clip(Xx-Fu[...,0]*tooth*f,0,S-1).astype(int); ok=hr[yy,xx]&~best&((~on)|(hr&(dist[yy,xx]<dist+.25))|(dist[yy,xx]<dist-.004)); sy=np.where(ok,yy,sy); sx=np.where(ok,xx,sx); best|=ok
        I,R_,L,O,dist,hairy,gl,face=[a[sy,sx] for a in(I,R_,L,O,dist,hairy,gl,face)]; jmp=jmp[sy,sx]; N,C4,Q,P=N[sy,sx],C4[sy,sx],Q[sy,sx],P[sy,sx]; on=I>0; lb,nl=nd.label(on); sz=np.bincount(lb.ravel()); on=on&(sz[lb]>(14*u)**2); I=np.where(on,I,0); hr=(hairy>0)&on
    big=noise3(P,1.9,seed+2)-.5; tone=L*.80*(.6+.4*O)+.28*O*(.5+.5*np.clip(N[...,2]*.5+.5,0,1)); tone=tone*gain; T_=tone+wide*np.where(hr,.06,.035)+hair*np.where(hr,.03,.014)+big*.12; t=T_[...,None]
    a,b,s,dk=[C4[...,j,:] for j in range(4)]; C=dk+(s-dk)*step(.09,.16,t)+(b-s)*step(.28,.36,t)+(a-b)*step(.66,.76,t)
    for i in spec:
        p=parts[i]; m=I==i+1; k=p['kind']; q=Q[m]; C[m]=dict(eye_amber=eyeball,eye_brown=eyeball,eye_round=eyeball,eye_c=eyeball,eye_cg=eyeball,glass=glass,flame=ear).get(k,ear)(q,p,N[m],T_[m],k)
    C*=(1+.045*hair+.03*wide)[...,None]
    # ink
    sil=(on!=np.roll(on,1,0))|(on!=np.roll(on,1,1)); same=on&np.roll(on,1,0)&np.roll(on,1,1); part=((I!=np.roll(I,1,0))|(I!=np.roll(I,1,1)))&same; reg=((R_!=np.roll(R_,1,0))|(R_!=np.roll(R_,1,1)))&same&~part&hr
    jump=jmp&same&~part; Ns=np.stack([G(N[...,i],.8*u) for i in range(3)],-1); cr=np.maximum(1-(Ns*np.roll(Ns,2,0)).sum(-1),1-(Ns*np.roll(Ns,2,1)).sum(-1)); crease=same&~hr&(cr>.16)&~part
    weight=np.array([1]+[p['line'] for p in parts])[I]; weight=np.minimum(weight,np.minimum(np.roll(weight,1,0),np.roll(weight,1,1))); weight[~on]=1; dark=1-step(.2,.75,G(np.where(on,L,0),5*u)/np.maximum(G(on.astype(float),5*u),.05)); w2=G(np.random.default_rng(seed).standard_normal(A.shape),14*u); w2/=w2.std(); ink=np.zeros(A.shape)
    def draw(e,r):
        nonlocal ink
        if not e.any(): return
        D,ix=nd.distance_transform_edt(~e,return_indices=True); r=r[ix[0],ix[1]]; ink=np.maximum(ink,np.clip(r-D+.5,0,1))
    sm=lambda r:G(r,2.5*u); lw=u*ls; draw(sil,sm(np.full(A.shape,2.3*lw)+1.0*lw*dark+.5*lw*w2)); draw(part,sm((1.25+1.0*dark)*lw*weight+.35*lw*w2)); draw(jump,sm((1.2+1.*dark)*lw+.4*lw*w2)); draw(crease,sm(np.clip(.6+.7*dark+.4*w2,0,3)*lw*weight)); 
    if hr.any(): # strokes of hair: dark ones in the shade, bright ones in the light
        so=on&hr; z=step(1.15,1.6,st*.8+hair*.55)*step(.62,.30,tone)*so; C=C+(dk*.75-C)*(z*.6)[...,None]; z=step(1.35,1.9,-st*.7+hair*.6)*step(.45,.62,tone)*so; C=C+(np.clip(a*1.10+.03,0,1)-C)*(z*.8)[...,None]
    Yy,Xx=np.mgrid[:S,:S].astype(np.float32); gap=6.4*ls**.6; qn=(Xx*.81+Yy*.58+w2*1.6*u+big*26*u)/(gap*u); wd=np.clip((.30-tone)/.30*1.5,0,1)*.5; ht=np.clip((wd*gap*.5-np.abs(qn%1-.5)*gap)*u+.5,0,1)*(wd>.05)*on*~hr*~np.isin(I,[i+1 for i in spec]); ink=np.maximum(ink,ht*.85); ink=np.maximum(ink,step(.12,.04,tone+wide*.012)*on*.85*~np.isin(I,[i+1 for i in spec]))
    hv=X+np.array([-.45,-.55,.75]); hv/=np.linalg.norm(hv,axis=-1,keepdims=True); sp=step(.95,.985,(N*hv).sum(-1)+hair*.004+wide*.004)*gl*(L>.3)*on; C=C+(c('fff8e2')-C)*(sp*.95)[...,None]
    C=np.clip(C,0,1)*(1-ink[...,None])+INK*ink[...,None]; A2=np.clip(np.maximum(G(on.astype(float),.6*u),ink),0,1); Cx=np.where((A2>0)[...,None],C,INK); ix=nd.distance_transform_edt(~(on|(ink>.3)),return_distances=False,return_indices=True); Cx=Cx[ix[0],ix[1]]; im=Image.fromarray((np.dstack([Cx,A2]).clip(0,1)*255).astype(np.uint8)); im=im.resize((out,out),Image.LANCZOS); return im
def eyeball(q,p,N,t,k):
    d=np.array(p['look']); s=np.ones(3); s[p['flat']]=1/.75; v=q*s/p['R']; v/=np.maximum(np.linalg.norm(v,axis=-1,keepdims=True),1e-6); a=np.degrees(np.arccos(np.clip(v@d,-1,1)))[:,None]; i=('f2b23c','c9781c','4a2413') if k not in('eye_brown','eye_cg') else('c98a3a','8a5220','3a1c10')
    o=c('140c0c')+0*a; o=o+(c(i[2])-o)*step(70,64,a); o=o+(c(i[1])-o)*step(62,56,a); up=(v@np.array([0,0,1.]))[:,None] if 1 else 0; o=o+(c(i[0])-o)*step(58,50,a)*step(.35,-.25,N[:,2:3]); o=o+(c('0e0808')-o)*step(*((38,34) if 'inn' in p else(36,32)),a)
    for dr,w in(((-.50,-.72,.52),.955),((.30,-.90,-.10),.994)): dr=np.array(dr)/np.linalg.norm(dr); g=step(w-.012,w+.006,(N@dr)[:,None]); o=o+(c('ffffff')-o)*g*(1 if w<.97 else .55)
    if 'inn' in p:
        up=np.array(p['inv'])[:3,:3]@np.array([0,-.25,.97]); up/=np.linalg.norm(up); z=step(.36,.44,(v@up+.30*(v@np.array(p['inn'])))[:,None]); return o+(c('170e0d')-o)*z
    sl=dict(eye_amber=.50,eye_brown=.42,eye_round=.72)[k]; z=step(sl-.03,sl+.03,N[:,2:3]+.0*a); o=o+(c('170e0d')-o)*z
    return o
def glass(q,p,N,t,k):
    x,y=q[:,0]/p['R'],q[:,1]/p['R']; a,b,s,d=rgb('teal_glass'); r=np.hypot(x,y)[:,None]; z=(y+x*.3)[:,None]; o=s+(b-s)*step(-.5,.2,z); o=o+(d-o)*step(.72,.95,r); w=(x*.8-y*.6)[:,None]; k=step(.02,.06,w+.28)*step(.02,.06,-w+.02)+step(.02,.05,w-.12)*step(.02,.05,-w+.26); return o+(a-o)*k*step(.92,.84,r)*.9
def ear(q,p,N,t,k):
    M=np.linalg.inv(np.array(p['inv'])[:3,:3]); n=N@M; n/=np.maximum(np.linalg.norm(n,axis=-1,keepdims=True),1e-6); back=dict(ear_f='fbrown',ear_a='askin',ear_s='sblack',ear_o='obrown').get(k,'fbrown'); t=t[:,None]; f=lambda o:o[3]+(o[2]-o[3])*step(.09,.16,t)+(o[1]-o[2])*step(.28,.36,t)+(o[0]-o[1])*step(.66,.76,t)
    return f(rgb(back))+(f(rgb('fpink' if k!='ear_s' else 'sear'))-f(rgb(back)))*p_in(q,p,n)[:,None]
def p_in(q,p,n): # the hollow of the ear: its front, a little in from the edge
    x=q-(q.min(0)+q.max(0))/2; h=(q.max(0)-q.min(0))/2+1e-6; r=np.hypot(x[:,0]/h[0],x[:,2]/h[2]); return step(.1,.3,-n[:,1])*step(.84,.74,r)
T['sear']=('8d6a6a','6b4a4e','43292f','25161b')
if __name__=='__main__':
    for n in sys.argv[2:]: figure(n,int(sys.argv[1])).save(f'/tmp/fig-{n}.png')
