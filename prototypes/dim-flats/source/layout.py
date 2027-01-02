# The Dim Flats walk map: a smooth Z from the left to the right. Places are in tiles of the approved sketch, as seen on the screen.
import numpy as np, json
from scipy.spatial import cKDTree
from scipy import ndimage as nd
U=36.; NW,NH=36,29; TOP=2.6            # units per tile, tiles across and down, extra tiles above the sketch for tall ruins
SE,CE=.5,np.sqrt(.75)
def bez(segs,n=400):
    P=[]
    for a,b,c,d in segs: t=np.linspace(0,1,n,endpoint=False)[:,None]; P.append((1-t)**3*a+3*t*(1-t)**2*b+3*t*t*(1-t)*c+t**3*d)
    P=np.concatenate(P+[np.array([segs[-1][3]])]); s=np.r_[0,np.cumsum(np.hypot(*np.diff(P,axis=0).T))]; k=np.linspace(0,s[-1],int(s[-1]*20)); return np.c_[np.interp(k,s,P[:,0]),np.interp(k,s,P[:,1])],s[-1]
A=lambda *v:np.array(v,float).reshape(-1,2)
def path(p0,first,*rest): # like the C and S commands of an SVG path
    S=[];c=A(*first);S.append((A(*p0)[0],c[0],c[1],c[2]))
    for r in rest: r=A(*r);a=S[-1];b=2*a[3]-a[2]; S.append((a[3],b,r[0],r[1]) if len(r)==2 else (a[3],r[0],r[1],r[2]))
    return S
PATH,LEN=bez(path((3.2,5.2),(8.5,3,13.5,7.2,20,5.2),(31.8,3,32.2,7.4),(32.6,11.5,25,12,18,14.6),(11,17.2,3.4,17.6,3.8,21.8),(4.2,26,13,22.8,18,24),(27.5,26,32.4,23.8)))
RIVER,_=bez(path((-1,10.8),(6,10.6,12,11.6,18,14.6),(29,18,37,18)))
CLEAR=dict(lost=(11.6,8.9,.2),camp=(32.4,13.2,.385),patrol=(15,18.8,.61),tower=(21.4,20.2,.862),last=(29.4,20.9,.945))
HALF=2.1; CR=1.75; RW=1.15
def on(f): return PATH[int(round(f*(len(PATH)-1)))]
BRANCH={k:np.linspace(on(f),(x,y),60) for k,(x,y,f) in CLEAR.items()}
# ---- fields on a fine raster
Q=.1; gx=np.arange(0,NW+Q/2,Q); gy=np.arange(-TOP,NH+Q/2,Q); GX,GY=np.meshgrid(gx,gy); G2=np.c_[GX.ravel(),GY.ravel()]
def dist(pts): d,i=cKDTree(pts).query(G2); return d.reshape(GX.shape),i.reshape(GX.shape)
DL,IL=dist(PATH); ARC=IL/(len(PATH)-1); DR,_=dist(RIVER)
DC=np.full(GX.shape,99.); CA=np.zeros(GX.shape)
for k,(x,y,f) in CLEAR.items():
    d=np.minimum(np.hypot(GX-x,GY-y)-CR,dist(BRANCH[k])[0]-1.); s=d<DC; DC=np.where(s,d,DC); CA=np.where(s,f,CA)
OPEN=np.minimum(DL-HALF,DC)             # below 0 is open ground
ARC2=np.where(DL-HALF<=DC,ARC,CA)
def lane_z(t): s=lambda a,b:(lambda q:q*q*(3-2*q))(np.clip((t-a)/(b-a),0,1)); return 44-22*s(.3,.42)-22*s(.62,.72)
WATER=(DR<RW)
band=OPEN<.35; Z=np.where(band,lane_z(ARC2),np.nan)
for j in range(1,Z.shape[0]): s=np.isnan(Z[j]); Z[j,s]=Z[j-1,s] # between two lanes: as high as the lane above
Z=np.where(np.isnan(Z),64,Z)
half=np.where(band.any(0))[0]; Z[:,:half[0]]=Z[:,half[0]:half[0]+1]; Z[:,half[-1]+1:]=Z[:,half[-1]:half[-1]+1]
side_=(GX<2.6)|(GX>33.2); Zb=nd.gaussian_filter(np.where(np.isnan(Z),64,Z),(22,14)); w_=np.clip(np.maximum(2.6-GX,GX-33.2)/1.2,0,1); Z=Z*(1-w_)+Zb*w_
Z=nd.gaussian_filter(np.where(band,lane_z(ARC2),Z),.6); BZ=np.where(WATER,8.,Z)
# ---- scenery: kind, x, y, yaw, scale, seed
PUT=[('pumps',3.7,3.75,-8,.95,6),('house',8.6,2.75,-28,1.,4),('car',6.9,6.75,14,1.,1),('bus',13.4,3.6,-9,1.,3),('tower',17.3,2.6,-30,.95,5),('car',14.6,7.35,-160,1.,2),('house',22.9,2.5,-35,1.05,9),('sign',24.6,6.45,-70,1.,1),('crate',26.,2.45,-16,1.,1),('car',30.4,2.15,-35,1.,0),
 ('van',33.7,5.4,-112,1.,3),('car',34.1,8.9,-75,1.,3),('tower',34.2,3.2,-60,.9,8),
 ('planef',25.6,9.15,-14,1.,7),('planet',20.2,9.75,-4,1.,8),('engine',23.1,11.25,-40,1.,1),
 ('house',7.2,9.0,-32,.9,12),('wall',15.7,9.2,-20,1.,3),('crate',33.9,11.9,-40,.9,2),('barrel',30.8,13.6,0,1.,2),('barrier',22.9,12.0,-158,1.,1),('barrier',13.2,17.9,-160,1.,2),
 ('house',8.6,14.35,-30,1.,14),('wall',4.6,14.4,-25,1.,6),('car',12.6,14.6,24,1.,6),('pole',2.2,17.6,0,1.,1),('van',2.55,20.2,-80,1.,4),('tires',9.3,18.5,0,1.,1),
 ('turbine',6.1,21.95,-60,1.,1),('house',11.5,21.75,-25,.95,21),('tower',17.4,20.7,-32,.92,17),('tower',23.8,19.5,-28,.8,23),('car',15.4,22.65,-10,1.,9),('bus',9.5,25.95,-168,1.,5),('car',20.2,26.0,170,1.,7),('wall',25.3,21.9,-14,1.1,9),('house',27.,20.4,-30,.85,30),
 ('dish',33.9,21.9,-120,1.,1),('van',30.6,26.5,-15,1.,5),('car',26.2,26.9,-175,1.,8),('crate',34.7,25.5,-100,.9,3),
 ('heap',11.2,2.9,0,1.,1),('heap',19.9,3.4,0,1.,2),('heap',27.7,6.4,0,1.,3),('heap',14.4,25.6,0,1.,4),('heap',23.6,22.35,0,.9,5),('heap',31.,11.9,0,.9,6),('heap',6.,18.9,0,.9,7),
 ('barrel',5.75,3.7,0,1.,1),('barrel',16.4,17.9,0,1.,4),('tires',9.9,6.9,0,1.,2),('tires',24.6,22.6,0,1.,3),('barrel',30.8,20.2,0,1.,5),
 ('lamp',11.4,3.75,0,1.,1),('lamp',21.4,3.4,0,1.,2),('lamp',19.6,12.1,0,1.,1),('lamp',14.,22.1,0,1.,2),('lamp',29.8,22.3,0,1.,1),('pole',6.6,2.6,0,1.,2),('pole',28.9,1.7,0,1.,0),('pole',16.1,12.2,0,1.,1),('pole',31.8,20.7,0,1.,2),('sign',10.6,13.95,-110,1.,2)]
FOOT=dict(car=(47,20),van=(54,22),bus=(92,26),house=(60,44),tower=(66,50),pumps=(58,12),planef=(88,24),planet=(80,18),engine=(26,14),turbine=(13,13),pole=(4,4),lamp=(5,5),sign=(8,26),barrel=(15,15),tires=(17,12),barrier=(47,8),heap=(28,18),crate=(50,21),wall=(42,7),pine=(6,6),bush=(12,10),boulder=(12,11),dish=(16,16),panel=(8,8),stove=(13,14))
def foot(k,x,y,yaw,sc,px,py,m=0.):
    a,b=FOOT[k]; dx=(px-x)*U; dy=-(py-y)*U/SE; c,s=np.cos(np.radians(yaw)),np.sin(np.radians(yaw)); u=dx*c+dy*s; v=-dx*s+dy*c; q=np.maximum(np.abs(u)-a*sc-m,np.abs(v)-b*sc-m)
    if k=='planef': # the wing lies on the ground too
        q=np.minimum(q,np.maximum(np.abs(u+14)-22-m,np.abs(v+60)-54-m))
    return q
SOLID=np.full(GX.shape,1e9)
for p in PUT: SOLID=np.minimum(SOLID,foot(*p[:5],GX,GY))
# ---- woods: tall trees only where they do not stand in front of the way
r=np.random.default_rng(11); sample=lambda F,x,y:F[np.clip(np.round((np.asarray(y)+TOP)/Q).astype(int),0,F.shape[0]-1),np.clip(np.round(np.asarray(x)/Q).astype(int),0,F.shape[1]-1)]
WOODS=[];pts=[]
for _ in range(26000):
    x,y=r.random()*(NW+.6)-.3,r.random()*(NH+TOP+1.6)-TOP
    o=sample(OPEN,x,y); w=sample(DR,x,y)
    if o<.3 or w<RW+.25+.1 or sample(SOLID,x,y)<9: continue
    if any(abs(x-a)<3.4 and -.4<y-b<2.3 for a,b in((25.6,9.15),(20.2,9.75))) : continue
    up=min(sample(OPEN,x,y-q) for q in(.5,1.,1.5,2.))
    zz=[sample(BZ,x+dx,y+dy) for dx in(-.4,0,.4) for dy in(-.3,.3)]
    if max(zz)-min(zz)>(6 if 2.6<x<33.2 else 13): continue
    k='pine' if up>.15 and r.random()<.86 else 'bush' if r.random()<.78 else 'boulder'
    gap={'pine':1.02,'bush':.8,'boulder':1.1}[k]
    if any((x-a)**2+((y-b)*1.45)**2<((gap+g)/2)**2 for a,b,g in pts): continue
    pts.append((x,y,gap)); sc=(.85,1.,1.12)[int(r.integers(3))] if k=='pine' else 1.; WOODS.append((k,round(x,2),round(y,2),int(r.integers(3))*40,sc,int(r.integers(1,5))))
# small stones and bushes on the edge of the way
for i in range(400):
    x,y=r.random()*NW,r.random()*NH; o=sample(OPEN,x,y)
    if not(-.45<o<.05) or sample(DR,x,y)<RW+.6 or sample(SOLID,x,y)<10 or any((x-a)**2+((y-b)*1.4)**2<1.3 for a,b,g in pts): continue
    pts.append((x,y,1)); WOODS.append((('bush','boulder')[int(r.integers(2))],round(x,2),round(y,2),int(r.integers(3))*40,.72,int(r.integers(1,5))))
THINGS=PUT+WOODS
WALK=(OPEN<-.38)&~WATER&(SOLID>7)
for p in WOODS:
    if p[4]==.72: WALK&=foot(*p[:5],GX,GY)>5
WALK|=(GX>11.4)&(GX<13.1)&(GY>6.6)&(GY<8.2)&(SOLID>7)&~WATER; WALK|=(GX>15.2)&(GX<16.5)&(GY>7.2)&(GY<8.25)&(SOLID>7)&~WATER # grass on both sides of the red car leads to the first side fight
WALK|=(GX>31.5)&(GX<32.9)&(GY>10.9)&(GY<12.4)&(SOLID>5)&~WATER; WALK|=(GX>10.6)&(GX<14.3)&(GY>18)&(GY<19.15)&(SOLID>5)&~WATER # wider ways to the camp and the patrol
# ---- two hidden clearings. Young pines close the way in until the torn map is whole. Added after everything else, so the rest of the map stays as it was.
DEN_OFF=dict(den1=dict(c=(22.7,7.95),r=(1.55,1.2),row=((20.9,7.1),(24.5,6.35))),den2=dict(c=(8.8,20.45),r=(1.65,1.02),row=((7.0,20.3),(10.5,19.25))))
DEN={} # the two clearings are out of the game again (1 January). DEN=DEN_OFF brings them back
OLD_OPEN,OLD_THINGS=OPEN.copy(),list(THINGS); GAP={}
for k,v in DEN.items():
    (cx,cy),(rx,ry)=v['c'],v['r']; A0,B0=np.array(v['row'][0]),np.array(v['row'][1]); mid=(A0+B0)/2; d_=(B0-A0)/np.hypot(*(B0-A0)); n_=np.array([d_[1],-d_[0]]); n_=n_ if n_[1]<0 else -n_
    e=(np.hypot((GX-cx)/rx,(GY-cy)/ry)-1)*min(rx,ry); lane=np.linspace((cx,cy),mid+n_*1.1,40); e=np.minimum(e,dist(lane)[0]-.95); OPEN=np.minimum(OPEN,np.where(e<OPEN,e,OPEN)); GAP[k]=(mid,d_)
    def keep(p):
        t=np.clip((np.array(p[1:3])-A0)@d_,0,np.hypot(*(B0-A0))); q=A0+d_*t
        return p[0] not in('pine','bush','boulder') or (sample(e,p[1],p[2])>(.75 if p[0]=='pine' else .3) and np.hypot(p[1]-q[0],p[2]-q[1])>.55)
    THINGS=[p for p in THINGS if keep(p)]; L_=np.hypot(*(B0-A0))
    for i,t in enumerate(np.arange(0,L_+.01,.56)):
        if abs(t-L_/2)<.95: continue
        x,y=A0+d_*t; THINGS.append(('bush' if i%3 else 'boulder',round(float(x),2),round(float(y),2),(i%3)*40,.72,1+i%4))
SOLID=np.full(GX.shape,1e9)
for p in THINGS:
    if p[0] not in('pine','bush','boulder'): SOLID=np.minimum(SOLID,foot(*p[:5],GX,GY))
NEW=(OPEN<-.38)&(OLD_OPEN>=-.38)&~WATER&(SOLID>7)
for p in THINGS:
    if p not in OLD_THINGS: near_=foot(*p[:5],GX,GY); NEW&=near_>6; WALK&=near_>6
WALK|=NEW
if __name__=='__main__':
    from PIL import Image,ImageDraw
    im=np.zeros(GX.shape+(3,),np.uint8); im[...]=(50,80,50); im[OPEN<0]=(185,138,78); im[WATER]=(80,160,185); im[SOLID<0]=(120,60,50); im[WALK]=np.minimum(255,im[WALK]*1.2); im=(im*(.55+BZ/64*.45)[...,None]).astype(np.uint8)
    im=Image.fromarray(im).resize((im.shape[1]*4,im.shape[0]*4)); d=ImageDraw.Draw(im)
    for k,x,y,*_ in THINGS: d.text((x*40-8,(y+TOP)*40-6),k[:5] if k not in('pine','bush','boulder') else '.'if k!='pine' else '^',fill='white')
    im.save('layout.png'); print(LEN,len(WOODS),WALK.mean())
