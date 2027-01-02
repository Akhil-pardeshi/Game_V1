# Battle board in the sharp style: calm ground, clear tile lines, raised rock in another color than the ground, dark holes.
from land_hd import *
import board as b
from board import B,W,H,R,EL,SE,CE,AP,O,cx,cy,isw,ist,near,cells,spot
import sys
import os; _o=float(os.environ.get('OFF','0')); _f,_v,_w=fbm,vn,worley
def fbm(x,y,s=0): return _f(x+_o,y+_o*.7,s)   # every board gets its own ground pattern
def vn(x,y,s=0): return _v(x+_o,y+_o*.7,s)
def worley(x,y,*a): return _w(x+_o,y+_o*.7,*a)
K=int(sys.argv[1]) if len(sys.argv)>1 and __name__=='__main__' else 4; F=K*SS
def height(x,y):
    q=(fbm(x/7,y/7,5)-.5)*3.4;q2=(fbm(x/7+7,y/7,6)-.5)*3.4;w,d,d2=near(x,y);wr,dr,_=near(x+q,y+q2)
    z=(fbm(x/30,y/30,2)-.5)*1.;top=21+np.floor(vn(cx[wr]*3.3,cy[wr]*2.7,43)*2.99)*3.2
    z=np.where(isw[wr]&(dr<AP+.01)&((dr<AP-1.6)|isw[w]),top,z)
    a=np.arctan2(y-cy[w],x-cx[w]);rr=np.hypot(x-cx[w],y-cy[w]);wo=np.sin(a*3+1)*.5+np.sin(a*7)*.35;z=np.where(ist[w]&(rr<11.4+wo),-26,np.where(ist[w]&(rr<14.6+wo),2.6,z))
    return np.where(dr>AP+3.2+(fbm(x/9,y/9,47)-.5)*4,-95,z)
G=C('6b4326 a8743f cd9a5a deb074 ecc78e');DU=C('8c5a31 b98148 d6a463');GR=C('4b5a26 74852f 98a63f bcc45c');ST=C('6d5442 a88a68 cdb08a e3cca2');TOP=C('575a66 8d8f96 b9b8b4 dcd8cb f5efdf');WALL=C('201a22 3a2f38 57464c 7a6462 9c8276');CLIFF=C('2b1a18 4a2e26 6e4632 94633f bb8851');SN=C('7f97b8 b4cadb e4eef2 ffffff')
def tuft(x,y,cs,s): # little fans of grass blades: 0 nothing, 1 dark, 2 light
    i=np.floor(x/cs);j=np.floor(y/cs);px_=(i+.3+.4*h2(i,j,s))*cs;py=(j+.2+.3*h2(i,j,s+1))*cs;u=x-px_;v=y-py;o=np.zeros(x.shape,int)
    for a,l in((-.55,3.0),(-.1,4.2),(.4,3.3)):
        t=v/l;q=(t>0)&(t<1)&(np.abs(u-a*v)<.62*(1-t));o[q]=2 if a>-.2 else 1
    return o*(h2(i,j,s+2)>.35)
def tex(img,T,_):
    X,y,z=T['X'],T['y'],T['z'];k=T['hit']&~T['side'];x,yy=X[k],y[k];sh=T['sh'][k];w,d,d2=near(x,yy);hi=z[k]>8;pit=z[k]<-5;rim=(z[k]>1.6)&~hi&ist[w]
    n=fbm(x/21,yy/21,4);tn=h2((cx[w]*7).astype(int),(cy[w]*5).astype(int),71);l=2.+(n>.6)-(n<.36)*1.
    cr=np.abs((fbm(x/26,yy/26,9)*5)%1-.5);l=np.where((cr<.018)&(vn(x/9,yy/9,8)>.56),1,l);out=G[np.clip(l-(sh*1.),0,4).astype(int)]
    F1,F2,cid,dx,dy=worley(x/11,yy/10,31,.6);g=F2-F1;s=tn>.8;q=np.where(g<.08,0,2+(cid>.66)-(cid<.2));o=ST[np.clip(q-sh,0,3).astype(int)];out[s]=o[s]   # old paving
    gm=fbm(x/17,yy/17,81);s=(gm>.655)&(tn<=.8);q=np.where(gm<.668,0,1+(n>.5));o=GR[np.clip(q-sh,0,3).astype(int)];out[s]=o[s]
    tf=tuft(x,yy,9.,120);s=(tf>0)&(gm>.6)&(tn<=.8);out[s]=GR[np.where(tf[s]==2,3,0)]
    gap=d2-d;s=(d2<1e8)&~hi&~pit&~rim;ln=s&(gap<1.25);out[ln]=C('7a4d2b')[0];_,d_,d2_=near(x,yy+1.35);s=s&~ln&(d2_-d_<1.25);out[s]=C('f3d6a4')[0]*(~sh[s])[:,None]+out[s]*sh[s][:,None]
    F1,F2,cid,dx,dy=worley(x/19+.3*fbm(x/9,yy/9,90),yy/17,91,.75);g=F2-F1;q=np.where(g<.045,0,2.+(cid>.55)-(cid<.2)+((g<.15)&(dy>.1)));o=TOP[np.clip(q-sh,0,4).astype(int)];out[hi]=o[hi]
    f=fbm(x/19,yy/15,95);s=hi&(f>.56);out[s]=SN[np.clip(np.where(f[s]<.578,0,3-(n[s]<.42))-sh[s]*1.,0,3).astype(int)]
    ab=np.arctan2(yy-cy[w],x-cx[w]);q=np.where((ab*9/np.pi/2+.2)%1<.09,0,2+(np.floor(ab*9/np.pi/2+.2)%2));o=ST[np.clip(q-sh,0,3).astype(int)];out[rim]=o[rim]
    out[pit]=C('120b0d')[0];img[k]=out;k=T['side'];wl=z[k]>-.5;hole=(z[k]<=0)&ist[near(X[k],y[k])[0]]
    a,dep=rock_hd(T,k,(12,11),WALL);b2,_=rock_hd(T,k,(15,13),CLIFF);o=np.where(wl[:,None],a,b2);o[hole]=(b2[hole]*.4).astype(np.uint8);o=np.where((wl&(dep<1.7))[:,None],TOP[4],o);img[k]=o
def backdrop():
    yy,xx=np.mgrid[0:H*F,0:W*F]/F;M=C('6f6152 7b6c5b 867665');n=fbm(xx/60,yy/34,3);im=M[np.clip(n*4.6-.9,0,2).astype(int)]
    c=(np.abs((fbm(xx/60,yy/34,9)*6)%1-.5)<.012)&(vn(xx/22,yy/14,77)>.62);im[c]=C('55493f')[0];F1,F2,cid,dx,dy=worley(xx/58,yy/38,5,.9);s=(cid>.8);im[s&(F1<.27)]=C('55493f')[0];im[s&(np.hypot(dx+.03,dy+.05)<.22)]=C('97856f')[0];im[s&(np.hypot(dx+.06,dy+.09)<.15)]=C('ab987f')[0];return im
if __name__=='__main__':
    import time;t=time.time()
    im=backdrop();land,hm,D,edge=paint_hd(W,H,F,height,O,EL,tex,(-.55,.25,.75),-90,40,210,res=.2);im[hm]=land[hm];im[edge]=LINE
    a=im.reshape(H*K,SS,W*K,SS,3).mean((1,3)).round().astype(np.uint8);Image.fromarray(a).save(f'board_{K}.png');np.save('board_D.npy',D[F//2::F,F//2::F]);
    # the raised rock again on its own, drawn over tile colors that lie behind it
    yy,xx=np.mgrid[0:H*F,0:W*F];X=(xx+.5)/F-O[0];Y=O[1]-(yy+.5)/F;z=Y*CE-D*SE;y=Y*SE+D*CE;m=hm&(z>.9)&~ist[near(X,y)[0]]&(y>-1e4);m=nd.binary_dilation(m,structure=disc(.55*F*.8));m&=hm|edge
    al=m.reshape(H*K,SS,W*K,SS).mean((1,3));Image.fromarray(np.dstack([a,(al*255).astype(np.uint8)])).save('rock.png');print(time.time()-t)
