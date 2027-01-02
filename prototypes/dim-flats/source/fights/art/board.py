from land import *
import json
B=json.load(open('board.json'));W,H=260,560;R=22.2;EL=56;e=np.radians(EL);SE,CE=np.sin(e),np.cos(e);PV=3**.5*R
cen={(r,c):((c-3)*1.5*R,-((r+c/2)-3.5)*PV) for r,c in B['cells']};O=(130,268)
cells=list(cen);cx=np.array([cen[k][0] for k in cells]);cy=np.array([cen[k][1] for k in cells])
isw=np.array([list(k) in B['walls'] for k in cells]);ist=np.array([list(k) in B['tunnels'] for k in cells])
def hexd(dx,dy): return np.maximum(np.abs(dy),np.abs(dx)*.8660254+np.abs(dy)*.5)  # apothem distance, flat top
AP=PV/2
def near(x,y):
    sh=x.shape;x=x.ravel();y=y.ravel();b=np.full(x.shape,1e9);w=np.zeros(x.shape,int);b2=b.copy()
    for i in range(len(cells)):
        d=hexd(x-cx[i],y-cy[i]);n=d<b;b2=np.where(n,b,np.minimum(b2,d));w[n]=i;b=np.where(n,d,b)
    return w.reshape(sh),b.reshape(sh),b2.reshape(sh)
def height(x,y):
    q=(fbm(x/9,y/9,5)-.5)*5;q2=(fbm(x/9+7,y/9,6)-.5)*5
    w,d,d2=near(x,y);wr,dr,_=near(x+q,y+q2)
    z=(fbm(x/14,y/14,2)-.5)*1.6
    ledge=(vn(x/11,y/11,41)>.52)*5.
    top=20+(vn(cx[wr]*3.3,cy[wr]*2.7,43)>.5)*5+ledge
    inner=dr<AP-1.2
    z=np.where(isw[wr]&(dr<AP+.01)&(inner|(d2>0)),np.where((dr<AP-2.4)|isw[w]&True,top,z),z)
    p=ist[w]&(np.hypot(x-cx[w],y-cy[w])<11.5+(fbm(x/4,y/4,44)-.5)*3);rim=ist[w]&~p&(np.hypot(x-cx[w],y-cy[w])<15+(fbm(x/3,y/3,45)-.5)*4);z=np.where(p,-26,np.where(rim,3+(vn(x/3,y/3,46)>.5)*1.6,z))
    out=dr>AP+4.5+(fbm(x/11,y/11,47)-.5)*5
    return np.where(out,-95,z)
G=C('55341f 83522d ad7a42 cf9f5b e4bd78 f4d898');ST=C('4a3930 755b48 9c7f5e c2a378 dfc493 f3e0b4');TOP=C('4b4441 6d6259 938573 b8a98d d8c9a6 f1e6c4');GR=C('34401f 4c5c28 6b7a32 8f9a42 b4b85a d8d47c');SN=C('566a92 7f97b8 a9c0d4 cfdfe8 eaf3f4 ffffff')
def tex(img,T,mat):
    X,y,z=T['X'],T['y'],T['z'];k=T['hit']&~T['side'];x,yy=X[k],y[k];sh=T['sh'][k]*1.;w,d,d2=near(x,yy);hi=z[k]>8;pit=z[k]<-5
    n=fbm(x/13,yy/13,4);l=3.1+(n>.64)-(n<.36);tone=vn(cx[w]*1.7,cy[w]*2.3,71);
    c=np.abs((fbm(x/22,yy/22,9)*7)%1-.5);l-=(c<.05)&(vn(x/5,yy/5,8)>.5)
    out=G[np.clip(np.round(l-1.4*sh),0,5).astype(int)]
    # some tiles are old paving, some have dry grass
    F1,F2,cid,dx,dy=worley(x/10.5,yy/9,31,.7);ee=F2-F1;s=(tone+.25*(fbm(x/8,yy/8,72)-.5)>.74);q=3+(cid>.6)-(cid<.25);q=np.where(ee<.09,1,np.where((ee<.18)&(dy>0),q+1,q));o2=ST[np.clip(np.round(q-1.4*sh),0,5).astype(int)];out[s]=o2[s]
    g=fbm(x/15,yy/15,81);s=(g>.64)&~hi;q=2.6+(vn(x/2.2,yy/1.6,14)>.75)-(vn(x/1.9,yy/3,15)>.8)*1.;o2=GR[np.clip(np.round(q-1.4*sh),0,5).astype(int)];out[s]=o2[s]
    # tile border: a groove with a light lower lip
    gap=d2-d;s=(gap<1.15)&~hi&~pit&(d2<1e8);out[s]=(out[s]*.58).astype(np.uint8);w2,d_,d2_=near(x,yy+1.5);s=(d2_-d_<1.1)&~s&~hi&~pit;out[s]=np.minimum(255,out[s]*1.08+8).astype(np.uint8)
    # tops of the raised rock
    F1,F2,cid,dx,dy=worley(x/17+fbm(x/9,yy/9,90),yy/14,91,.8);ee=F2-F1;q=3.4+(cid>.6)-(cid<.25)-(vn(x/3,yy/3,92)>.86);q=np.where(ee<.055,1.6,np.where((ee<.13)&(dy>0),q+1,q));o2=TOP[np.clip(np.round(q-1.3*sh),0,5).astype(int)];out[hi]=o2[hi]
    s=hi&(fbm(x/19,yy/15,95)>.6);out[s]=SN[np.clip(np.round(3.6+(n[s]>.5)-1.5*sh[s]),0,5).astype(int)]
    out[pit]=C('120b0d')[0]
    img[k]=out;k=T['side']
    img[k]=rockface(T,k,cell=(9.5,9),dark=.35);kk=np.flatnonzero(k);s=(z[k]<-1)&ist[near(X[k],y[k])[0]];img[kk[s]]=(img[kk[s]]*.42).astype(np.uint8)
def backdrop():
    im=np.zeros((H,W,3),np.uint8);yy,xx=np.mgrid[0:H,0:W];M=C('8f7a5c a58c66 b59b70 c3a97b');n=fbm(xx/38,yy/20,3);im[:]=M[np.clip((n*5.2-.8),0,3).astype(int)]
    c=np.abs((fbm(xx/50,yy/26,9)*9)%1-.5)<.035;im[c]=C('8a7252')[0]
    F1,F2,cid,dx,dy=worley(xx/46,yy/30,5,.9);s=(cid>.8)&(F1<.28+.1*vn(xx/6.,yy/6.,6));im[s]=C('7d6a50')[0];s2=(cid>.8)&(np.hypot(dx+.05,dy+.1)<.23);im[s2]=C('d0b98a')[0]
    return (im*np.array([.80,.80,.86])).astype(np.uint8)
def hexmask(k,shrink=0):
    yy,xx=np.mgrid[0:H,0:W];x=xx+.5-O[0];y=(O[1]-yy-.5)/SE;return hexd(x-cen[k][0],y-cen[k][1])<AP-shrink
def spot(k,z=0): x,y=cen[k];return O[0]+x,O[1]-(y*SE+z*CE)
if __name__=='__main__':
    im=backdrop();land,hm,D,edge=paint_land(W,H,height,None,O,EL,tex,L=(-.55,.25,.75),ext=210,zmin=-90,zmax=40);im[hm]=land[hm];im[edge]=INK
    np.save('board_D.npy',np.where(hm,D,1e6));Image.fromarray(im).save('board_bg.png');Image.fromarray(im).resize((W*3,H*3),0).save('b0.png')
    Dw=np.where(hm,D,1e6)
    json.dump({f'{r},{c}':[round(float(v),1) for v in spot((r,c))] for r,c in cells},open('spots.json','w'))
