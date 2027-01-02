# Terrain: a height map seen from the same camera as the sprites, textured pixel by pixel.
from cast import *
def h2(i,j,s=0): 
    x=(i.astype(np.int64)*374761393+j.astype(np.int64)*668265263+s*1274126177)&0x7fffffff; x=((x^(x>>13))*1274126177)&0x7fffffff; return ((x^(x>>16))&0xffff)/65535.
def vn(x,y,s=0):
    i=np.floor(x);j=np.floor(y);u=x-i;v=y-j;u=u*u*(3-2*u);v=v*v*(3-2*v)
    return (h2(i,j,s)*(1-u)+h2(i+1,j,s)*u)*(1-v)+(h2(i,j+1,s)*(1-u)+h2(i+1,j+1,s)*u)*v
def fbm(x,y,s=0): return vn(x,y,s)*.55+vn(x*2.1,y*2.1,s+1)*.3+vn(x*4.3,y*4.3,s+2)*.15
def worley(x,y,s=0,j=.8):
    i0=np.floor(x);j0=np.floor(y);F1=np.full(x.shape,9.);F2=F1.copy();idc=np.zeros(x.shape);dx=np.zeros(x.shape);dy=np.zeros(x.shape)
    for a in(-1,0,1):
        for b in(-1,0,1):
            i=i0+a;k=j0+b;cx=i+.5+(h2(i,k,s)-.5)*j;cy=k+.5+(h2(i,k,s+7)-.5)*j;d=np.hypot(x-cx,y-cy)
            n=d<F1;F2=np.where(n,F1,np.minimum(F2,d));dx=np.where(n,x-cx,dx);dy=np.where(n,y-cy,dy);idc=np.where(n,h2(i,k,s+13),idc);F1=np.where(n,d,F1)
    return F1,F2,idc,dx,dy
def C(s): return np.array(hx(s),np.uint8)
def paint_land(W,H,height,mat,origin,elev,tex,L=(-.5,-.35,.62),zmin=-60,zmax=40,ext=420,res=.5,lines=True):
    """height(x,y)->z, mat(x,y)->int per ground point; x right, y away. origin = pixel of world (0,0,0)"""
    e=np.radians(elev);se,ce=np.sin(e),np.cos(e)
    gx=np.arange(-ext,ext,res);G=height(*np.meshgrid(gx,gx)).astype(np.float32);n=len(gx)
    look=lambda x,y:G[np.clip(((y+ext)/res).astype(int),0,n-1),np.clip(((x+ext)/res).astype(int),0,n-1)]
    X,Y=np.meshgrid(np.arange(W)+.5-origin[0],origin[1]-np.arange(H)-.5);X=X.ravel();Y=Y.ravel()
    # point = X*right + Y*up + t*fwd, up=(0,se,ce) fwd=(0,ce,-se)
    t=(Y*ce-zmax)/se; hit=np.zeros(W*H,bool);live=np.arange(W*H);st=.45
    for _ in range(int((zmax-zmin)/se/st)+2):
        y=Y[live]*se+t[live]*ce;z=Y[live]*ce-t[live]*se;h=look(X[live],y);k=z<=h;hit[live[k]]=True;live=live[~k];t[live]+=st
        if not len(live):break
    y=Y*se+t*ce;z=Y*ce-t*se;h=look(X,y);side=hit&(h-z>1.1)
    # wall direction from the height map a little around the hit
    r=2.2;nx=look(X-r,y-1)-look(X+r,y-1);ny=look(X,y-r)-look(X,y+r);l=np.hypot(nx,ny)+1e-6;nx,ny=nx/l,ny/l
    # shadow: walk towards the light
    l3=V(*L);l3/=np.sqrt(l3@l3);sh=np.zeros(W*H,bool);q=np.stack([X,y-.5*side,np.where(side,z,h)+.8],1)
    q[side,0]+=nx[side]*1.2;q[side,1]+=ny[side]*1.2-.4
    for i in range(1,60): p=q+l3*i*1.2;sh|=look(p[:,0],p[:,1])>p[:,2]+.4
    img=np.zeros((W*H,3),np.uint8);T=dict(X=X,y=y,z=z,h=h,side=side,nx=nx,ny=ny,sh=sh,look=look,hit=hit)
    tex(img,T,mat); img=img.reshape(H,W,3);hm=hit.reshape(H,W);D=np.where(hit,t,1e6).reshape(H,W)
    if lines: # ink where ground falls away behind an edge, light along the lip of a cliff
        zz=np.where(hit,z,-99).reshape(H,W);sd=side.reshape(H,W);d2=D
        far=(np.roll(D,-1,0)-D<-3.2)&hm&np.roll(hm,-1,0); far[-1]=False
        img[far]=(img[far]*.45+np.array(INK)*.55).astype(np.uint8)
        lip=sd&~np.roll(sd,1,0)&hm; lip[0]=False; up=np.roll(lip,-1,0); img[up]=np.minimum(255,img[up]*1.12+16).astype(np.uint8)
        img[lip]=(img[lip]*.5).astype(np.uint8)
        a=hm;edge=np.zeros_like(a)
        for d in((0,1),(0,-1),(1,0),(-1,0)): edge|=np.roll(a,d,(0,1))
        edge&=~a;edge[0]=edge[-1]=False;edge[:,0]=edge[:,-1]=False
    else: edge=np.zeros_like(hm)
    return img,hm,D,edge
ROCK=C('2b1a18 4a2e26 6e4632 94633f bb8851 dcb271 f4d797')
def rockface(T,k,cell=(11,8),dark=0,pal=ROCK,seed=3):
    """colors for wall pixels k"""
    X,y,z=T['X'][k],T['y'][k],T['z'][k];nx,ny=T['nx'][k],T['ny'][k]
    u=np.where(np.abs(nx)<.35,X,np.where(nx<0,X*.72-y*.72,X*.72+y*.72)); w=fbm(u/16,z/16,seed)*7
    F1,F2,c,dx,dy=worley((u+w)/cell[0],(z+w*.6)/cell[1],seed,.75)
    lit=np.where(nx<-.3,.62,np.where(nx>.3,.2,.42)); lv=1.0+lit*5+(c-.5)*1.5+np.clip(dy*2.4-dx*1.3,-.9,.9)
    depth=T['look'](X-nx*3,y-ny*3)-z; lv-=np.clip((depth-10)/22,0,1.4)
    lv-=T['sh'][k]*.8; crack=(F2-F1<.13); lv=np.where(crack,lv-1.9,lv); lv=np.where((~crack)&(F2-F1<.24)&(dy>.12),lv+.8,lv)
    return pal[np.clip(np.round(lv-dark),0,len(pal)-1).astype(int)]
