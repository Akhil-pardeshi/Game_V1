# Terrain for the sharp style. Same height maps and camera as land.py, but smooth shapes, few flat colors and ink lines.
from land import *
from hd import disc,LINE,SS
from scipy import ndimage as nd
from multiprocessing import Pool
import functools
S_={}
def smooth(a,b,x): q=np.clip((x-a)/(b-a),0,1);return q*q*(3-2*q)
def tone(P,l): return P[np.clip(np.round(l),0,len(P)-1).astype(int)]
def _strip(r):
    G,res,ext,origin,elev,W,H,F,tex,L,zmin,zmax=[S_[k] for k in('G','res','ext','origin','elev','W','H','F','tex','L','zmin','zmax')]
    n=G.shape[0];e=np.radians(elev);se,ce=np.sin(e),np.cos(e)
    def look(x,y): return G[np.clip(((y+ext)/res+.5).astype(np.int32),0,n-1),np.clip(((x+ext)/res+.5).astype(np.int32),0,n-1)]
    X,Y=np.meshgrid((np.arange(W*F)+.5)/F-origin[0],origin[1]-(np.arange(*r)+.5)/F);X=X.ravel();Y=Y.ravel();N=len(X)
    t=(Y*ce-zmax)/se;hit=np.zeros(N,bool);live=np.arange(N);st=.8
    for _ in range(int((zmax-zmin)/se/st)+2):
        y=Y[live]*se+t[live]*ce;z=Y[live]*ce-t[live]*se;k=z<=look(X[live],y);hit[live[k]]=True;live=live[~k];t[live]+=st
        if not len(live):break
    a=t-st;b=t.copy();i=np.flatnonzero(hit)
    for _ in range(6): c=(a[i]+b[i])/2;k=(Y[i]*ce-c*se)<=look(X[i],Y[i]*se+c*ce);b[i]=np.where(k,c,b[i]);a[i]=np.where(k,a[i],c)
    t=b;y=Y*se+t*ce;z=Y*ce-t*se;h=look(X,y+res*.7);side=hit&(h-z>.9)
    ra=4.2;nx=look(X-ra,y-1)-look(X+ra,y-1);ny=look(X,y-ra)-look(X,y+ra);l=np.hypot(nx,ny)+1e-6;nx,ny=nx/l,ny/l
    l3=V(*L);l3/=np.sqrt(l3@l3);sh=np.zeros(N,bool);q=np.stack([X,y-.5*side,np.where(side,z,h)+.6],1);q[side,0]+=nx[side]*1.2;q[side,1]+=ny[side]*1.2-.4;q=q[i];s2=np.zeros(len(i),bool)
    for k in range(1,72): p=q+l3*k*.8;s2|=look(p[:,0],p[:,1])>p[:,2]+.3
    sh[i]=s2
    img=np.zeros((N,3),np.uint8);T=dict(X=X,y=y,z=z,h=h,side=side,nx=nx,ny=ny,sh=sh,look=look,hit=hit);tex(img,T,None)
    m=r[1]-r[0];return img.reshape(m,-1,3),hit.reshape(m,-1),np.where(hit,t,1e6).reshape(m,-1).astype(np.float32),np.where(hit,z,-99).reshape(m,-1).astype(np.float32),side.reshape(m,-1)
def paint_hd(W,H,F,height,origin,elev,tex,L,zmin,zmax,ext,res=.25,drop=3.2,ink=.55):
    gx=np.arange(-ext,ext,res);S_.update(res=res,ext=ext,origin=origin,elev=elev,W=W,H=H,F=F,tex=tex,L=L,zmin=zmin,zmax=zmax)
    global _hrow
    def _hrow(j): return height(*np.meshgrid(gx,gx[j[0]:j[1]])).astype(np.float32)
    with Pool(4) as p: S_['G']=np.concatenate(p.map(_h,[(i,min(i+100,len(gx))) for i in range(0,len(gx),100)]))
    with Pool(4) as p: r=p.map(_strip,[(i,min(i+48,H*F)) for i in range(0,H*F,48)],1)
    img,hm,D,Z,sd=[np.concatenate([a[k] for a in r]) for k in range(5)]
    f=disc(ink*F*.8);far=hm&(D-nd.minimum_filter(D,footprint=f)>drop)&~sd
    far|=hm&(D-nd.minimum_filter(D,footprint=f)>drop*2.2)
    lip=nd.binary_dilation(hm&~sd&np.roll(sd,-1,0),structure=disc(ink*F*.62));lip&=hm   # line along the upper edge of a cliff
    hl=nd.binary_dilation(hm&~sd&np.roll(sd,-1,0),structure=disc(ink*F*2.1))&hm&~sd&~lip
    img=img.astype(float);img[hl]=np.minimum(255,img[hl]*1.1+20);k=far|lip;img[k]=img[k]*.14+np.array(LINE)*.86
    d=nd.distance_transform_edt(~hm);edge=(d>0)&(d<=1.0*F)
    return img.astype(np.uint8),hm,D,edge
def _h(j): return _hrow(j)
def rock_hd(T,k,cell,pal,seed=3,dark=0,wob=6.):
    """comic rock: big flat facets, one lit edge, one ink crack"""
    X,y,z=T['X'][k],T['y'][k],T['z'][k];nx,ny=T['nx'][k],T['ny'][k]
    u=np.where(np.abs(nx)<.35,X,np.where(nx<0,X*.72-y*.72,X*.72+y*.72));w=fbm(u/18,z/18,seed)*wob
    F1,F2,c,dx,dy=worley((u+w)/cell[0],(z+w*.5)/cell[1],seed,.7);g=F2-F1
    lit=np.where(nx<-.3,3.3,np.where(nx>.3,1.6,2.4));lv=lit+(c>.62)-(c<.25)*.9+.9*(dy>.24)*(g>.1)-.9*((dy<-.3)|(dx>.33))
    dep=T['look'](X-nx*3,y-ny*3)-z;lv-=np.clip((dep-12)/22,0,1.)+T['sh'][k]*.8;lv=np.where(g<.085,-9,lv)
    return tone(pal,lv-dark),dep
