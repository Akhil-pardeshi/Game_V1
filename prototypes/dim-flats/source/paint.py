# Paints the map in square pieces, frozen (0) and green (1). python3 paint.py K [col row] ; K = picture pixels per unit.
import os; os.environ['OMP_NUM_THREADS']='1'; os.environ['OPENBLAS_NUM_THREADS']='1'
import sys,time,functools
from layout import *
import ruins
from ruins import *
from land_hd import rock_hd,tone,smooth
from land import fbm,vn,worley,h2,C
from hd import disc,LINE,SS
from ruins import render_hd
from multiprocessing import Pool
K=int(sys.argv[1]) if len(sys.argv)>1 and sys.argv[0].endswith('paint.py') else 1; F=K*SS; PW,PH=216,189; COLS,ROWS=6,6
RES=.5; WX=np.arange(-20,NW*U+20,RES); WY=np.arange(-(NH+2)*U/SE-140,TOP*U/SE+10,RES); LL=V(-.5,-.35,.62); LL/=np.sqrt(LL@LL); ZMAX,ZMIN=68.,2.
GR=C('4b5a26 6f8a30 95a63e b9c65c'); FL=C('34451f 4c6428 677f33 86984a'); PA=C('8a5a30 b98148 d9a560 efc684'); RD=C('4a4544 6d6866 8d8781 a8a197 c4bcab'); SN=C('6f8bb0 a9c0d6 dfebf0 ffffff'); CL=C('2b1a18 4a2e26 70472f 9a6842 c39258 e2b87a'); WA=C('1f5a72 2f7f97 4fa3b8 9fdbe2'); IC=C('6fa6c4 a4cfe0 d3ecf2 ffffff'); YE=C('c9992f e9c65a')
def tuft(x,y,cs,s): # little fans of grass blades: 0 nothing, 1 dark, 2 light
    i=np.floor(x/cs);j=np.floor(y/cs);px_=(i+.3+.4*h2(i,j,s))*cs;py=(j+.2+.3*h2(i,j,s+1))*cs;u=x-px_;v=y-py;o=np.zeros(x.shape,int)
    for a,l in((-.55,3.0),(-.1,4.2),(.4,3.3)):
        t=v/l;q=(t>0)&(t<1)&(np.abs(u-a*v)<.62*(1-t));o[q]=2 if a>-.2 else 1
    return o*(h2(i,j,s+2)>.35)
_t=cKDTree(PATH); D_=np.gradient(PATH,axis=0); D_/=np.hypot(*D_.T)[:,None]; OFF=(GX.ravel()-PATH[IL.ravel(),0])*-D_[IL.ravel(),1]+(GY.ravel()-PATH[IL.ravel(),1])*D_[IL.ravel(),0]; OFF=OFF.reshape(GX.shape)
def fld(A_,sx,sy,o=1): return nd.map_coordinates(A_,[(sy+TOP)/Q,sx/Q],order=o,mode='nearest')
def zfield(sx,sy): # a little wobble, so cliffs look natural
    a=(fbm(sx*1.3,sy*1.9,5)-.5)*.5; return fld(BZ,sx+a*.6,sy+a*.5)
def height_rows(j): # highest level that fits: the ground hides the foot of a cliff behind it
    X,Y=np.meshgrid(WX,WY[j[0]:j[1]]); out=np.full(X.shape,-1.); left=np.ones(X.shape,bool)
    for z in np.arange(66,4,-1.5):
        a,b=X[left],Y[left]; sy=-(b*SE+z*CE)/U; q=zfield(a/U,sy); ok=q>=z-1.; idx=np.flatnonzero(left); out.flat[idx[ok]]=q[ok]; left.flat[idx[ok]]=False
        if not left.any(): break
    out=np.where(out<0,8.,out); return (out+(fbm(X/34,Y/34,2)-.5)*1.2*(out>10)).astype(np.float32)
def look(x,y): return G[np.clip(((y-WY[0])/RES+.5).astype(np.int32),0,G.shape[0]-1),np.clip(((x-WX[0])/RES+.5).astype(np.int32),0,G.shape[1]-1)]
def march(x0,y0,w,h): # screen rectangle in units, top left corner
    X,Y=np.meshgrid(x0+(np.arange(w)+.5)/F,-(y0+(np.arange(h)+.5)/F)); X=X.ravel();Y=Y.ravel();N=len(X); t=(Y*CE-ZMAX)/SE; hit=np.zeros(N,bool); live=np.arange(N); st=.8
    for _ in range(int((ZMAX-ZMIN)/SE/st)+4):
        y=Y[live]*SE+t[live]*CE;z=Y[live]*CE-t[live]*SE;k=z<=look(X[live],y);hit[live[k]]=True;live=live[~k];t[live]+=st
        if not len(live):break
    a=t-st;b=t.copy()
    for _ in range(6): c=(a+b)/2;k=(Y*CE-c*SE)<=look(X,Y*SE+c*CE);b=np.where(k,c,b);a=np.where(k,a,c)
    t=b;y=Y*SE+t*CE;z=Y*CE-t*SE;hh=look(X,y+RES*.7);side=(hh-z>.9)
    c_=[look(X+a_,y+b_) for a_,b_ in((6,0),(-6,0),(0,7),(0,-7),(4,5),(-4,5))]+[hh]; side&=(np.max(c_,0)-np.min(c_,0)>7.)
    ra=4.2;nx=look(X-ra,y-1)-look(X+ra,y-1);ny=look(X,y-ra)-look(X,y+ra);l=np.hypot(nx,ny)+1e-6;nx,ny=nx/l,ny/l
    q=np.stack([X,y-.5*side,np.where(side,z,hh)+.6],1);q[side,0]+=nx[side]*1.2;q[side,1]+=ny[side]*1.2-.4;sh=np.zeros(N,bool)
    for k in range(1,60): p=q+LL*k;sh|=look(p[:,0],p[:,1])>p[:,2]+.3
    return dict(X=X,y=y,z=z,h=hh,side=side,nx=nx,ny=ny,sh=sh,look=look,hit=np.ones(N,bool),t=t,Y=Y)
def tex(T,green):
    X,y,z=T['X'],T['y'],T['z']; img=np.zeros((len(X),3),np.uint8); k=~T['side']; x,yy=X[k],y[k]; sh=T['sh'][k].astype(float); sx,sy=x/U,-T['Y'][k]/U
    # shade on the ground beside every thing
    for p in T['near']:
        kd,px_,py_,yw,sc=p[:5]
        if kd in('pine','bush','boulder'): r_=dict(pine=16,bush=12,boulder=12)[kd]*sc; dx=x-px_*U-3; dy=yy-p[-1][1]; s=(dx/r_)**2+((dy)/r_)**2<1
        else: s=footw(kd,p[-1],yw,sc,x-7,yy,4)<0
        sh=np.maximum(sh,s*1.)
    dl=fld(DL,sx,sy); op=fld(OPEN,sx,sy); of=fld(OFF,sx,sy); ar=fld(ARC,sx,sy,0)*LEN; wa=fld(DR,sx,sy)
    n=fbm(x/24,yy/24,4); n2=fbm(x/60,yy/60,14); l=2.+(n>.62)-(n<.38); cr=np.abs((fbm(x/30,yy/30,9)*5)%1-.5); c=(cr<.02)&(vn(x/9,yy/9,8)>.6)
    edge=op+(fbm(x/15,yy/20,21)-.5)*.9
    out=FL[np.clip(1+(n>.45)+(n>.66)-sh,0,3).astype(int)]                    # floor of the woods
    s=edge<.25; q=np.where(n>.62,3,np.where(n<.4,1,2)); o=GR[np.clip(q-sh,0,3).astype(int)]; out[s]=o[s]
    s=edge<-.32; s&=~((n2>.66)&(edge>-1.)); q=np.where(c|(edge>-.36),0,l); o=PA[np.clip(q-sh,0,3).astype(int)]; out[s]=o[s]; dirt=s
    # the old road, broken into slabs
    brk=(fbm(x/20,yy/26,41)-.5)*.75; hole=fbm(x/46,yy/60,43); road=(np.abs(of)+brk<.98)&(dl<1.6)&(hole<.60)&(op<-.4)
    F1,F2,cid,ddx,ddy=worley(x/21+brk*.5,yy/30,47,.75); g=F2-F1; lost=(cid>.86)|((np.abs(of)+brk>.8)&(cid>.55)); road&=~lost
    q=np.where(g<.045,0,2+(cid>.55)-(cid<.2)+((g<.1)&(ddy>.1))); o=RD[np.clip(q-sh,0,4).astype(int)]; out[road]=o[road]
    s=road&(np.abs(of)<.075)&((ar%1.7)<1.)&(fbm(x/6,yy/8,51)<.62)&(g>=.045); out[s]=YE[np.where(sh[s]>0,0,1)]
    s=road&(np.abs(np.abs(of)-.86)<.035)&(fbm(x/7,yy/9,53)<.55)&(g>=.045); out[s]=RD[4]
    s=(~road)&(np.abs(of)+brk<1.08)&(dl<1.7)&(hole<.63)&(op<-.4); o=PA[np.clip(1-sh,0,3).astype(int)]; out[s]=o[s]*.86
    # scars where the plane came down
    for a,b,w in(((14.2,8.3),(26.,10.),.42),): 
        d=np.array(b)-a; u=((sx-a[0])*d[0]+(sy-a[1])*d[1])/(d@d); v=np.abs((sx-a[0])*d[1]-(sy-a[1])*d[0])/np.hypot(*d); s=(u>0)&(u<1)&(v+brk*.5<w*np.minimum(1,u*3))&(op>-.2)&(wa>RW+.4); q=np.where(v+brk*.5>w*.8,0,1+(n>.5)); o=PA[np.clip(q-sh,0,3).astype(int)]; out[s]=o[s]
    tf=tuft(x,yy,11.,120); s=(tf>0)&~dirt&~road&(op<.8); out[s]=GR[np.where(tf[s]==2,3,0)]
    tf=tuft(x,yy,19.,125); s=(tf>0)&(dirt|road)&(n2>.42); out[s]=GR[np.where(tf[s]==2,2,0)]
    if not green: # snow deep in the woods, in patches on the way
        f=np.interp(edge,[-2.2,-1.,-.3,.35],[-.28,-.06,.06,.36])+(fbm(x/30,yy/36,61)-.5)*1.15+(n-.5)*.25-.10*road; s=f>0; q=np.where(f<.03,0,np.where(n<.42,1,np.where(n<.55,2,3))); o=SN[np.clip(q-sh,0,3).astype(int)]; out[s]=o[s]
    w=(wa<RW+.5)&(z[k]<12.5) # water, and ice in the frozen version
    if w.any():
        a,b=x[w],yy[w]; r_=fbm(a/34,b/12,71); q=1+(r_>.42)+0*r_; q=np.where(np.abs(((r_*6)%1)-.5)<.035,3,q); o=WA[np.clip(q-sh[w],0,3).astype(int)]
        F1,F2,cid,ddx,ddy=worley(a/26,b/34,73,.9); g=F2-F1; ice=(cid<(.25 if green else .84))&(g>.12)&~((cid>.12)&green); u=IC[np.clip(np.where(g<.17,0,2+(cid*9%1>.5)-(fbm(a/14,b/14,75)<.42))-sh[w],0,3).astype(int)]; o[ice]=u[ice]; out[w]=o
    img[k]=out; k=T['side']
    if k.any():
        a,dep=rock_hd(T,k,(17,12),CL); xs,ys=X[k],y[k]; u=np.where(np.abs(T['nx'][k])<.35,xs,xs*.72+np.sign(T['nx'][k])*ys*.72)
        hang=2.4+4.4*vn(u/4.6,u*0,17); fr=(vn(u/26,u*0,18)<(.0 if green else .74)); s=(dep<hang)&fr; a[s]=SN[np.where(dep[s]<hang[s]-1.,3,0)]
        s=(dep<hang*.85)&~fr; a[s]=GR[np.where(dep[s]<hang[s]*.85-1.,2,0)]
        vine=green&(vn(u/7,u*0,19)>.72)&(dep<8+16*vn(u/5,u*0,20)); a[vine]=GR[np.where(vn(u[vine]/2.2,dep[vine]/2.5,22)>.5,1,0)]; img[k]=a
    return img
def footw(k,w,yaw,sc,x,y,m=0.):
    a,b=FOOT[k]; dx=x-w[0]; dy=y-w[1]; c,s=np.cos(np.radians(yaw)),np.sin(np.radians(yaw)); u=dx*c+dy*s; v=-dx*s+dy*c
    def rr(u,v,a,b): r=min(a,b)*.7; return np.hypot(np.maximum(np.abs(u)-a+r,0),np.maximum(np.abs(v)-b+r,0))-r-m
    q=rr(u,v,a*sc,b*sc)
    if k=='planef': q=np.minimum(q,rr(u+14,v+60,20,52))
    return q
def world(sx,sy): z=float(zfield(np.array([sx]),np.array([sy]))[0]); return sx*U,-(sy*U+z*CE)/SE,z
def model(k,seed,snow,sc=1.):
    if k in('pine','bush'): return getattr(ruins,k)(0,seed=seed,snow=.9*snow)
    if k=='boulder': return ruins.boulder(0,seed=seed,snow=.7*snow)
    if k=='dish': return ruins.dish(0)
    return getattr(ruins,k)(snow=snow,seed=seed)
def rend(a):
    k,yaw,sc,seed,snow=a; f=f'cache/{K}_{k}_{yaw}_{sc}_{seed}_{snow}.npz'
    if os.path.exists(f): return
    m=model(k,seed,snow); w,h,x,y=m.size; w,h,x,y=[int(np.ceil(v*sc))+5 for v in(w,h,x,y)]; big=k in('planef','planet','bus','house','tower','turbine','dish','pumps','van','crate')
    g,on,d=render_hd(m,w,h,yaw=yaw,foot=(x,y),scale=sc,K=K,raw=True,inner=.4,out=.9,back=280 if big else 120); np.savez(f,g=g,on=on,d=d.astype(np.float32),foot=(x,y))
@functools.lru_cache(36)
def get(k,yaw,sc,seed,snow): q=np.load(f'cache/{K}_{k}_{yaw}_{sc}_{seed}_{snow}.npz'); return q['g'],q['on'],q['d'],q['foot']
def big(m,n): # drops specks, keeps what runs over the edge of the piece
    l,c=nd.label(m,np.ones((3,3))); z=np.bincount(l.ravel()); k=z>=n; k[np.unique(np.concatenate([l[0],l[-1],l[:,0],l[:,-1]]))]=True; k[0]=False; return k[l]
def piece(cr):
    c,r=cr; M=16; x0,y0=c*PW-M/F,r*PH-TOP*U-M/F; w,h=PW*F+2*M,PH*F+2*M; T=march(x0,y0,w,h); near=[]
    for p in PLACED:
        k,sx,sy,yw,sc,sd,wd=p
        rr=30 if k in('pine','bush','boulder') else 110 if k!='planef' else 170
        if x0-rr<sx*U<x0+PW+rr+8 and y0-rr<sy*U<y0+PH+rr+8: near.append(p)
    T['near']=near; D0=T['t'].reshape(h,w).astype(np.float32); sd=big(nd.gaussian_filter(T['side'].reshape(h,w).astype(np.float32),F*.4)>.5,int(F*F*30)); T['side']=sd.ravel(); f=disc(.5*F*.8); mn=nd.minimum_filter(D0,footprint=f); far=(D0-mn>3.6)&~sd; far|=D0-mn>8
    far&=(nd.maximum_filter(sd,size=5)|(D0-mn>6)); lip=nd.binary_dilation(~sd&np.roll(sd,-1,0),structure=disc(.5*F*.62)); hl=nd.binary_dilation(~sd&np.roll(sd,-1,0),structure=disc(.5*F*2.1))&~sd&~lip; hl&=T['z'].reshape(h,w)>12
    ink=big(far|lip,int(F*F*14)); order=sorted(PLACED,key=lambda p:p[2])
    for green in(0,1):
        img=tex(T,green).reshape(h,w,3).astype(float); img[hl]=np.minimum(255,img[hl]*1.1+18); img[ink]=img[ink]*.14+np.array(LINE)*.86; D=D0.copy()
        for k,sx,sy,yw,sc,seed,wd in order:
            sf=lambda v:int(round(v*F)); g,on,d,(fx,fy)=get(k,yw,sc,seed,1-green) ; ix,iy=sf(sx*U-x0)-fx*F,sf(sy*U-y0)-fy*F; hh,ww=on.shape
            a,b,c1,d1=max(iy,0),min(iy+hh,h),max(ix,0),min(ix+ww,w)
            if a>=b or c1>=d1: continue
            s=np.s_[a-iy:b-iy,c1-ix:d1-ix]; t=np.s_[a:b,c1:d1]; dd=d[s]+(wd[1]*CE-wd[2]*SE); q=on[s]&(dd<D[t]+(3. if k in('pine','bush','boulder') else 26.)); img[t][q]=g[s][q] # painted from back to front
        o=img[M:-M,M:-M].reshape(PH*K,SS,PW*K,SS,3).mean((1,3)).round().astype(np.uint8); Image.fromarray(o).save(f'pieces/{K}_{green}_{c}_{r}.png')
    return cr
PLACED=[(*p,world(p[1],p[2])) for p in THINGS]
if __name__=='__main__':
    t=time.time(); os.makedirs('cache',exist_ok=True); os.makedirs('pieces',exist_ok=True)
    with Pool(4) as p: G=np.concatenate(p.map(height_rows,[(i,min(i+60,len(WY))) for i in range(0,len(WY),60)],1))
    print('ground',G.shape,round(time.time()-t)); jobs=sorted({(p[0],p[3],p[4],p[5],s) for p in THINGS for s in(0,1)},key=lambda j:-(j[0] not in('pine','bush','boulder')))
    with Pool(4) as p: p.map(rend,jobs,2)
    print('things',len(jobs),round(time.time()-t)); todo=[(int(sys.argv[2]),int(sys.argv[3]))] if len(sys.argv)>3 and '-only' not in sys.argv else [(c,r) for r in range(ROWS) for c in range(COLS)]
    if '-skip' in sys.argv: todo=[(c,r) for r in range(ROWS) for c in range(COLS) if not os.path.exists(f'pieces/{K}_1_{c}_{r}.png')]
    if '-only' in sys.argv: todo=[tuple(map(int,q.split(','))) for q in sys.argv[sys.argv.index('-only')+1:]]
    with Pool(4) as p:
        for q in p.imap_unordered(piece,todo): pass
    print('painted',round(time.time()-t))
    if len(todo)==36:
        for g in(0,1):
            im=Image.new('RGB',(COLS*PW*K,ROWS*PH*K))
            for r in range(ROWS):
                for c in range(COLS): im.paste(Image.open(f'pieces/{K}_{g}_{c}_{r}.png'),(c*PW*K,r*PH*K))
            im.save(f'map_{K}_{g}.png')
