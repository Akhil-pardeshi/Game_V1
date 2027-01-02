from px import *
IDL=[None] # breathing phase when standing
def br(k=1): return 0 if IDL[0] is None else np.sin(2*np.pi*IDL[0])*k
ramp('fur','3a2119 5e3524 8c5433 b9794a dda56c'); ramp('furdk','20130f 34201a 4b2f25 684636 8a6450'); ramp('cream','6f5140 a27e5f d0ad80 f0d9ac fff4d3')
ramp('red','4a0f16 7c1a1c b52a22 dd4a2c f68350'); ramp('olive','23281a 3b4526 59663a 7f8c50 a9b272'); ramp('brass','4a2c12 7c4c1c b57c2a e3b049 ffe48c')
ramp('lens','0f3a4a 176478 2ba0a6 74dcc8 e6fff0'); ramp('leather','2b170f 4b2818 744023 9c5e33 c78a51'); ramp('nose','1a0f0e 2c1a18 40292a 6a4a4a a88')if 0 else ramp('nose','1a0f0e 2c1a18 40292a 6a4a4a aa8888')
ramp('pink','6a3130 944b45 c07362 e09c84 f7c4a8'); ramp('dark','14100f 231b19 352a27 4c3e39 6b5b52'); ramp('steel','23282c 3d464a 616c6c 8f9a92 cdd2bd')
def legs(m,mat,pts,r,t,lift=2.6,stride=3.2,foot=None,h=None):
    # pts: (x,y,z,phase); a step swings the foot forward and up
    for x,y,z,ph in pts:
        a=2*np.pi*((t or 0)+ph); dx=np.cos(a)*stride if t is not None else 0; dz=max(0,np.sin(a))*lift if t is not None else 0
        m.add(mat,cap((x,y,z),(x+dx*.5+.4,y,z*.45+dz*.6),r*1.25,r),cap((x+dx*.5+.4,y,z*.45+dz*.6),(x+dx,y,r*.8+dz),r,r*.9),ell((x+dx+r*.7,y,r*.6+dz),(r*1.35,r*1.05,r*.75)),k=1)
def ferret(t=None):
    m=Model(); b=br(.7) if t is None else np.sin(4*np.pi*t)*.8
    m.add('fur',cap((-10,0,9.5+b),(-2,0,12-b*.3),5.4,5),cap((-2,0,12),(6,0,11),5,5),cap((6,0,11),(11,0,16),4.8,4.4),k=3)
    H=V(14,0,20+b*.5)
    m.add('cream',ell(H,(6.6,6.2,5.8)),ell(H+V(5,0,-1.6),(4.4,3.2,2.8)),k=2.5)
    for s in(-1,1): m.add('fur',ell(H+V(-1.5,s*5,5),(1.5,2.4,2.6)),ell(H+V(-.6,s*5,5),(1.1,1.3,1.5)))
    m.add('nose',ell(H+V(9.3,0,-1),(1.2,1.4,1.1)))
    sw=br(1.3) if t is None else np.sin(2*np.pi*t)*2.5
    m.add('furdk',cap((-13,0,10),(-19,sw*.5,11),3,3),cap((-19,sw*.5,11),(-26,sw,15),3,1.2),k=2)
    legs(m,'furdk',[(8,3.4,8,0),(8,-3.4,8,.5),(-9,3.6,8,.5),(-9,-3.6,8,0)],2.1,t)
    # scarf, goggles, satchel
    m.add('red',band(ell((9.6,0,14.4),(6.9,6.9,6.9)),(9.8,0,14.6),(.55,0,.8),1.9),k=0)
    w=br(1.3) if t is None else np.sin(2*np.pi*t+1)*1.6
    m.add('red',cap((5,3.2,16.5),(-1,5+w*.4,18.5+w),1.7,1.6),cap((-1,5+w*.4,18.5+w),(-7,6+w,17+w*1.6),1.6,2.1),k=1); m.add('red',cap((5,2.4,16),(-3,2.5-w*.5,19.8-w),1.5,1.9),k=1)
    m.add('leather',band(ell(H,(7.1,6.8,6.4)),H+V(1.6,0,3),(-.55,0,.83),1.1),k=0)
    for s in(-1,1): m.add('brass',cyl(H+V(3.8,s*2.7,5.1),2.6,1.3,0,-38)); m.add('lens',cyl(H+V(4.6,s*2.7,6.1),1.8,1.3,0,-38))
    m.add('olive',box((-4.5,0,17.6+b*.4),(4.2,4.6,2.7),1.3)); m.add('leather',band(ell((-4.5,0,12.5+b*.3),(5.4,6.3,7.4)),(-4.5,0,12),(1,0,0),.9),k=0); m.add('leather',box((-4.5,0,19.6+b*.4),(4.5,3.2,1.2),.6)); m.add('brass',box((-.2,0,18.4+b*.4),(.6,1.1,1.1),.3))
    def paint(P,M,N):
        q=P-H; c=M=='cream'
        M[c&(q[:,0]<1.4+.25*np.abs(q[:,1]))&(q[:,2]>-3.5)]='fur'
        M[c&(np.abs(q[:,2]-.4-(.12*np.abs(q[:,1])))<2.1)&(q[:,0]>0)&(np.abs(q[:,1])>1.0)]='furdk'
        M[(M=='fur')&(P[:,2]<8.2)&(P[:,0]<9)]='furdk'
        return M
    m.paint=paint
    for s in(-1,1): m.stamps.append(dict(at=H+V(5.3,s*3.3,1.1),n=(.62,s*.75,.1),px=eye()))
    m.size=(66,52,30,40)
    return m
def gorilla(t=None):
    ramp('gor','17161c 2a2a33 41434e 5f6470 868c94'); ramp('gface','33262a 5a4644 86706a b39a8e d9c2b0'); ramp('sil','3a3d47 5a606b 7f8791 a9b1b5 d6dbd6')
    m=Model(); b=br(.7) if t is None else np.sin(4*np.pi*t)*1
    m.add('gor',ell((-9,0,17+b),(11,10.5,11)),cap((-6,0,20+b),(6,0,28+b),11.5,12.5),k=5)
    H=V(17,0,38+b)
    m.add('gor',ell(H,(7.6,7.4,8.4)),ell(H+V(-2.5,0,6),(5,4,5)),k=3)
    m.add('gface',ell(H+V(5.2,0,-1),(4.2,5.6,5)),ell(H+V(7.6,0,-4),(3.9,4.6,3.6)),ell(H+V(6.4,0,2.9),(3,5.4,1.8)),k=1.5)
    for s in(-1,1): m.add('gface',ell(H+V(-.5,s*7.4,.5),(1.4,1.3,2.1)))
    for s,ph in((1,0),(-1,.5)):
        a=0 if t is None else 2*np.pi*(t+ph); dx=0 if t is None else np.cos(a)*5; dz=0 if t is None else max(0,np.sin(a))*3.5
        S=(6,s*12,30+b); E=(8+dx*.5,s*16.5,16+dz*.6); F=(12+dx,s*13.5,4.2+dz)
        m.add('gor',cap(S,E,7,5.6),cap(E,F,5.4,5),k=2.5); m.add('gface',ell((F[0]+1.6,F[1],2.9+dz),(4.6,4.4,3)))
        m.add('leather',band(cap(E,F,6.4,5.9),(np.array(E)+np.array(F))/2+V(0,0,-1),np.array(F)-np.array(E),2),k=0)
        a2=0 if t is None else a+np.pi; dx2=0 if t is None else np.cos(a2)*4; dz2=0 if t is None else max(0,np.sin(a2))*2.5
        m.add('gor',cap((-11,s*7,13),(-8+dx2*.5,s*10,8+dz2),6.5,5.2),cap((-8+dx2*.5,s*10,8+dz2),(-9+dx2,s*9.5,4+dz2),5,4.2),k=2); m.add('gface',ell((-6+dx2,s*9.6,2.4+dz2),(5.4,3.6,2.5)))
    # shoulder plate, bandolier, headband
    m.add('olive',cut(ell((5.5,12.5,33+b),(9.2,8.8,8.6)),(5.5,12.5,32.6+b),(.05,.25,1))); m.add('brass',ell((9.5,17.5,38+b),1.3),ell((2,17.5,38.4+b),1.3),k=0)
    m.add('leather',band(grow(cap((-7,0,19.5+b),(6,0,28+b),11.8,12.8),.9),(1,0,25),(.55,.62,.45),1.9),k=0)
    for i in range(6):
        u=-1.0+i*.42; y=np.sin(u)*11.5; m.add('brass',cap((9.5+np.cos(u)*6.2-abs(y)*.1,-y,24-y*.75+b),(11+np.cos(u)*6.2-abs(y)*.1,-y,27-y*.75+b),1.25,.9))
    m.add('red',band(ell(H+V(0,0,1),(8.4,8.2,9)),H+V(0,0,5),(.25,0,1),1.5),k=0); w=br(1.3) if t is None else np.sin(2*np.pi*t)*1.5
    m.add('red',cap(H+V(-7.6,1.5,4),H+V(-14,3,1.5+w),1.5,1.9),cap(H+V(-7.6,.5,4),H+V(-12.5,-1.5,-1-w),1.4,1.8),k=0)
    def paint(P,M,N):
        M[(M=='gor')&(P[:,0]<-1-.25*(P[:,2]-20))&(P[:,2]>13)&(np.abs(P[:,1])<11)]='sil'
        return M
    m.paint=paint
    for s in(-1,1): m.stamps.append(dict(at=H+V(9.1,s*2.8,.9),n=(.85,s*.5,.05),px=lambda s2:[(0,0,'140c0a'),(-1 if s2>=0 else 1,0,'ffd38a')]))
    m.size=(84,78,40,64)
    return m

def armadillo(t=None):
    ramp('shell','3b2416 65402a 96663f c69660 ebc995'); ramp('shelld','1f130e 3d261a 65402a 8a5c3a b98a58'); ramp('skin','5a362b 86574a b58272 dbab95 f6d3bb')
    m=Model(); b=br(.7) if t is None else np.sin(4*np.pi*t)*.6
    B=(-3,0,12+b); m.add('shell',cut(ell(B,(14,10.2,11)),(0,0,7.5+b),(0,0,1))); m.add('shelld',cut(ell(B,(13.2,9.4,9.4)),(0,0,4.5+b),(0,0,1)))
    H=V(14.5,0,13+b*.5)
    m.add('skin',ell(H,(5,4.4,4.6)),cap(H+V(2,0,-.6),H+V(9.5,0,-3),3.4,1.7),k=2); m.add('nose',ell(H+V(11,0,-3.1),(1.1,1.3,1.1)))
    m.add('shell',cut(ell(H+V(-.4,0,1.2),(5.6,5,4.7)),H+V(0,0,1.8),(.35,0,1)))
    for s in(-1,1): m.add('skin',ell(H+V(-3,s*3.4,6.3),(1.2,1.7,3.6),0,-14,s*-16)); 
    m.add('shelld',cap((-16,0,9),(-22,0,5),2.6,1.8),cap((-22,0,5),(-27,0,4),1.8,.8),k=1)
    legs(m,'skin',[(7,5,6,0),(7,-5,6,.5),(-9,5.4,6,.5),(-9,-5.4,6,0)],2.4,t,2,2.6)
    # bedroll, straps, chin strap of a helmet
    m.add('olive',cyl((-5,0,24.5+b),3.6,7.6,90,90)); 
    for s in(-1,1): m.add('leather',cyl((-5,s*4.4,24.5+b),4,.8,90,90))
    m.add('leather',band(grow(ell(B,(14,10.2,11)),.6),(-5,0,0),(1,0,0),1),k=0); m.add('brass',cyl((-5,-10.4,12+b),1.7,.7,90,90))
    m.add('steel',box((-13.5,0,21+b),(1.3,4.2,1.3),.5),cap((-13.5,0,21),(-13.5,0,29),.9),k=0) if 0 else None
    T=ell((-13,6,20+b),(2.6,2.6,3)); m.add('red',band(ell((8.6,0,14+b),(5.8,6.8,6.4)),(9.4,0,13.5),(1,0,.35),1.6),k=0)
    def paint(P,M,N):
        a=np.arctan2(P[:,0]-B[0],P[:,2]-2); sh=M=='shell'; body=sh&(P[:,0]<10.5)
        mid=np.abs(a)<.62; M[body&mid&(((a+.62)*5.65)%1>.66)]='shelld'
        e=body&~mid; g=(((P[:,0]*.5+P[:,2]*.5)%2.6<.55)&((P[:,1]*.5)%1<.6)); M[e&g]='shelld'
        return M
    m.paint=paint
    for s in(-1,1): m.stamps.append(dict(at=H+V(3.4,s*3.5,.3),n=(.4,s*.9,.1),px=eye()))
    m.size=(68,52,32,40); return m
def skunk(t=None):
    ramp('black','0f0d12 1c1a22 2f2d39 4a4a59 72758a'); ramp('white','77727c a9a3a4 d6cfc6 f3ecdd fffaf0'); ramp('teal','0d3436 15565a 22867f 4dbb9f a4ecc4')
    m=Model(); b=br(.7) if t is None else np.sin(4*np.pi*t)*.7; w=br(1.3) if t is None else np.sin(2*np.pi*t)*1.5
    m.add('black',cap((-8,0,10.5+b),(5,0,10.5),6.6,5.6),cap((5,0,10.5),(9.5,0,14),5.2,4.8),k=3)
    H=V(13,0,17.5+b*.5); m.add('black',ell(H,(6.3,6,5.6)),cap(H+V(2,0,-1),H+V(7.2,0,-2.3),3.8,2),k=2); m.add('nose',ell(H+V(9,0,-2),(1.2,1.4,1.1)))
    for s in(-1,1): m.add('black',ell(H+V(-1,s*4.6,5),(1.6,2.1,2.1)))
    # big plume
    m.add('black',cap((-12,0,12),(-19,w*.4,19),3.4,5),cap((-19,w*.4,19),(-20,w,31),5.6,7),cap((-20,w,31),(-14,w*1.4,38),6.4,3.4),k=3)
    legs(m,'black',[(7,3.6,7,0),(7,-3.6,7,.5),(-8,4.4,7,.5),(-8,-4.4,7,0)],2.3,t,2.4,2.8)
    # gas mask hanging at the neck, two scent tanks
    m.add('teal',band(ell((8.8,0,13.6),(6.6,6.8,6.6)),(9.3,0,13.6),(.6,0,.8),1.8),k=0); m.add('teal',cap((5,3.5,15),(-1,5.5+w*.3,16.5+w*.6),1.5,2),k=0)
    for s in(-1,1): m.add('brass',cap((-7,s*3.1,19.5+b),(1.5,s*3.1,18.9+b),2.6,2.6)); m.add('steel',cyl((3.9,s*3.1,18.8+b),1.4,1.1,0,90)); m.add('dark',cyl((-3,s*3.1,19.2+b),2.95,.8,0,90))
    m.add('leather',band(grow(cap((-8,0,10.5+b),(5,0,10.5),6.6,5.6),.5),(-3,0,0),(1,0,0),1),k=0)
    def paint(P,M,N):
        k=M=='black'; q=P-H
        M[k&(P[:,0]>5)&(q[:,2]>0.6)&(np.abs(q[:,1])<1.5+.12*np.maximum(-q[:,0],0))]='white'
        M[k&(P[:,0]<=7)&(P[:,0]>-13)&(P[:,2]>12.5)&(np.abs(P[:,1])<5.6)&(np.abs(P[:,1])>1.6)]='white'
        T=k&(P[:,0]<-11)&(P[:,2]>14); M[T&((np.abs(P[:,1]-w*.8)<2.6)|(P[:,2]>36.5+.4*P[:,1]))]='white'
        return M
    m.paint=paint
    for s in(-1,1): m.stamps.append(dict(at=H+V(4.6,s*3.7,.6),n=(.55,s*.8,.1),px=lambda q:[(0,0,'0a0809'),(0,-1,'ffe9a8'),(-1 if q>=0 else 1,0,'ffe9a8')]))
    m.size=(66,60,33,48); return m
def eagle(t=0):
    ramp('feather','24150f 41271a 653f27 8f6038 bd8b55'); ramp('beak','7a3d0c b46412 e79a1e ffc93f ffeea0'); ramp('white','77727c a9a3a4 d6cfc6 f3ecdd fffaf0')
    t=t or 0; m=Model(); f=np.sin(2*np.pi*t); b=-f*1.6; Z=26+b
    m.add('feather',cap((-7,0,Z-1),(5,0,Z+2),5.6,6),k=2); H=V(12,0,Z+8)
    m.add('white',ell(H,(5.8,5.4,5.4)),cap((6,0,Z+3),H,5.6,5),k=2); m.add('beak',cap(H+V(4.6,0,.2),H+V(8.4,0,-.4),2.5,1.8),cap(H+V(8.4,0,-.4),H+V(9.5,0,-3),1.6,.6),k=.8)
    m.add('white',ell((-14,0,Z-2),(6.5,5,1.3),0,-8))
    for s in(-1,1):
        a=f*.62+.18; e=a+f*.35-.1; S=V(2,s*5,Z+3.5); E=S+V(1.5,s*10*np.cos(a),10*np.sin(a)); T=E+V(-4,s*13*np.cos(e),13*np.sin(e))
        roll=np.degrees(a)*s; r2=np.degrees(e)*s
        m.add('feather',ell((S+E)/2+V(-3,0,0),(7.6,7.2,1.7),0,0,roll),ell((E+T)/2+V(-3,0,0),(7.4,8.2,1.4),s*12,0,r2),k=1.5)
        for i in range(4):
            q=T+V(-1.5-i*3,-s*i*1.2*np.cos(e),-i*1.2*np.sin(e)); d=V(-3-i*.8,s*5.5*np.cos(e),5.5*np.sin(e)); m.add('feather',cap(q-d*.6,q+d*.7,1.5,.8),k=0)
        m.add('beak',cap((-3,s*2.6,Z-5),(-5,s*2.8,Z-9),1.1,.9),cap((-5,s*2.8,Z-9),(-2,s*2.8,Z-10.4),.9,.5),k=.3)
    m.add('leather',band(ell(H,(6.4,6,6)),H+V(0,0,1.7),(-.25,0,1),1),k=0)
    for s in(-1,1): m.add('brass',cyl(H+V(3.4,s*3.2,2.2),2.4,1.2,s*38,-66)); m.add('lens',cyl(H+V(4.1,s*3.7,2.4),1.6,1.2,s*38,-66))
    m.add('teal2',band(ell((7.4,0,Z+4.5),(6.8,6.6,6.6)),(7.8,0,Z+4.6),(.6,0,.8),1.8),k=0); m.add('teal2',cap((3,2.5,Z+7),(-4,4,Z+8.5-f),1.5,1.9),cap((-4,4,Z+8.5-f),(-9,4.5,Z+7+f),1.8,1.4),k=1)
    m.add('leather',box((-1,0,Z-5),(3.4,3.2,2),.8))
    def paint(P,M,N):
        k=M=='feather'; far=np.abs(P[:,1])>19; M[k&far]='furdk'; M[k&(~far)&(np.abs(P[:,1])>6)&(np.abs((np.abs(P[:,1])+P[:,0]*.3)%4.2-2.1)<.45)&(P[:,0]<-2)]='furdk'
        return M
    m.paint=paint; m.size=(72,66,36,54); return m
ramp('teal2','2a1c3d 47306a 6f4fa3 a07fd6 d8c4ff'); ramp('khaki','2a2417 4b4129 75693f a3965c d6ca8e'); ramp('rust','32140d 5e2715 93421f c66a30 f0a35a'); ramp('glow','8a1408 d8300f ff6a1f ffb347 fff0b0'); ramp('cyan','0b4a63 1287a0 30c6d2 97f3e6 f2ffff')
def ram(t=0):
    m=Model(); h=np.sin(2*np.pi*(t or 0))*1.1; Z=15+h
    m.add('khaki',box((-1,0,Z),(9,8.6,8),2.6)); m.add('khaki',box((-1,0,Z+7.4),(7,6.6,2.6),1.6)); m.add('rust',box((8.4,0,Z-1.5),(2.4,7.6,5),1.2)); m.add('steel',box((10.8,0,Z-3),(1.2,8.6,1.5),.5),box((10.8,0,Z+1.4),(1.2,8.6,1.5),.5),k=0)
    for s in(-1,1):
        m.add('cream',cap((1,s*9,Z+6),(4,s*13.5,Z+8.5),2.7,2.2),cap((4,s*13.5,Z+8.5),(11,s*12.8,Z+10),2.1,1.4),cap((11,s*12.8,Z+10),(14.5,s*10.5,Z+12),1.3,.5),k=.6)
        m.add('glow',ell((9.6,s*3.4,Z+4.9),(1.5,1.9,1.2))); m.add('dark',cyl((-6,s*7,Z-7),2.6,3)); m.add('glow',ell((-6,s*7,Z-10.6),(1.8,1.8,1.4+abs(h)*.6)))
        m.add('dark',cyl((-10,s*4,Z+1),2,2,0,90))
    m.add('steel',cap((-5,3,Z+9),(-7,3,Z+19),.8,.6)); m.add('red',ell((-7,3,Z+19.6),1.4))
    def paint(P,M,N):
        k=M=='khaki'; q=(P[:,0]+P[:,2])%6; M[k&(P[:,0]<-6)&(np.abs(P[:,2]-Z)<2.4)]='dark'; M[k&(P[:,0]<-6)&(np.abs(P[:,2]-Z)<2.4)&(q<3)]='brass'
        M[k&(np.sin(P[:,0]*.8+P[:,1]*.5)*np.sin(P[:,2]*.9+P[:,1]*.3)>.78)]='rust'; return M
    m.paint=paint; m.size=(56,58,28,46); return m
def beam(t=0):
    m=Model(); h=np.sin(2*np.pi*(t or 0)+1)*1.1; Z=17+h
    m.add('rust',ell((-1,0,Z),(9,9.4,9))); m.add('khaki',band(grow(ell((-1,0,Z),(9,9.4,9)),1),(-1,0,Z),(0,0,1),1.8),k=0); m.add('khaki',cut(grow(ell((-1,0,Z),(9,9.4,9)),.9),(-3,0,Z+4.5),(-.25,0,1)))
    m.add('steel',cyl((7,0,Z),6,3.2,0,90)); m.add('dark',cyl((10.6,0,Z),4.8,1.4,0,90)); m.add('glow',ell((11.4,0,Z),(1.9,3.6,3.6)))
    for s in(-1,1): m.add('steel',box((-2,s*11,Z),(4.4,1.6,3),.7)); m.add('khaki',box((-3,s*14,Z+1),(5.4,1.8,1),.5,0,-10))
    m.add('dark',cyl((-2,0,Z-9),3,2)); m.add('glow',ell((-2,0,Z-11.6),(2.2,2.2,1.4)))
    m.add('steel',cap((-3,-2,Z+9),(-5,-3,Z+18),.8,.6)); m.add('glow',ell((-5,-3,Z+18.6),1.2))
    m.size=(54,58,27,46); return m
def burst(t=0):
    m=Model(); h=np.sin(2*np.pi*(t or 0)+2)*1.1; Z=16+h; r=8.6
    m.add('steel',ell((0,0,Z),r)); m.add('brass',band(ell((0,0,Z),r+.9),(0,0,Z),(0,0,1),2),k=0)
    G=(1+5**.5)/2
    for x,y in((0,1),(0,-1),(1,0),(-1,0),(.7,.7),(.7,-.7),(-.7,.7),(-.7,-.7)):
        for z in((0,) if x*y==0 else (.8,-.8)):
            d=V(x,y,z);d/=np.sqrt(d@d); m.add('rust',cap(V(0,0,Z)+d*(r-.5),V(0,0,Z)+d*(r+5),2.4,.7))
    m.add('rust',cap((0,0,Z+r),(0,0,Z+r+5),2.4,.7))
    m.add('dark',ell((6.8,0,Z+3.4),(2.6,5.4,2.8))); 
    for s in(-1,1): m.add('glow',ell((8.8,s*2.4,Z+3.8),(1.1,1.6,1.2)))
    def paint(P,M,N): M[(M=='brass')&((np.arctan2(P[:,1],P[:,0])*8/np.pi)%2<1)]='dark'; return M
    m.paint=paint; m.size=(50,56,25,44); return m
def beacon(t=0):
    ramp('blue','14222e 20394a 33586b 548393 8fbcbe')
    m=Model(); h=np.sin(2*np.pi*(t or 0))*1.4; Z=30+h
    m.add('blue',ell((-3,0,Z),(17,18,15.5)),box((-1,0,Z-2),(14,15,11),5),k=3); m.add('khaki',cut(ell((-3,0,Z+.5),(18.3,19.2,17)),(-3,0,Z+6.5),(-.12,0,1)))
    m.add('steel',cyl((12,0,Z-2),11.5,4,0,90)); m.add('dark',cyl((15.8,0,Z-2),9.4,1.4,0,90)); m.add('glow',ell((15.4,0,Z-2),(4.2,6.6,6.6))); m.add('khaki',cut(cyl((14.4,0,Z-2),12.6,4,0,90),(14,0,Z+4.6),(0,0,1)))
    for i in range(8): a=i*np.pi/4+.2; m.add('brass',ell((16.2,np.cos(a)*10.5,Z-2+np.sin(a)*10.5),1.1))
    for s in(-1,1):
        m.add('steel',cap((0,s*15,Z-1),(0,s*21,Z-1),3.4)); m.add('blue',box((0,s*24,Z-2),(8,4,9),2.4)); m.add('khaki',box((0,s*24.6,Z+6),(8.6,4.6,2.6),1.2)); m.add('cyan',cyl((8,s*24,Z-2),2.8,1,0,90)); m.add('dark',cyl((-1,s*24,Z-12),2.8,2.4)); m.add('glow',ell((-1,s*24,Z-15),(2.2,2.2,1.6)))
        m.add('steel',cap((-10,s*9,Z+14),(-14,s*11,Z+27),1.1,.8)); m.add('glow',ell((-14,s*11,Z+28),1.8))
    m.add('dark',cyl((-3,0,Z-16),8,3)); m.add('glow',ell((-3,0,Z-20),(6,6,2.4)))
    for i in range(5): y=(i-2)*5.6; q=2-abs(i-2); m.add('brass',cap((8-abs(i-2)*1.2,y,Z+13.4+q*.8),(9.5-abs(i-2)*1.2,y*1.1,Z+20+q*2.6),2.5,.6))
    m.add('brass',band(ell((-3,0,Z+.5),(19.2,20,18)),(-3,0,Z+7.5),(-.12,0,1),1.2),k=0)
    def paint(P,M,N):
        k=M=='blue'; M[k&(np.sin(P[:,0]*.5+P[:,1]*.35)*np.sin(P[:,2]*.6+P[:,1]*.2)>.86)]='rust'
        k=(M=='blue')&(np.abs(P[:,1])<16); M[k&(np.abs(P[:,2]-Z+9)<2)]='dark'; M[k&(np.abs(P[:,2]-Z+9)<2)&(((P[:,0]+P[:,1]+P[:,2])%7)<3.5)]='brass'; return M
    m.paint=paint; m.size=(92,98,46,76); return m

def pine(t=0,snow=.0,seed=1):
    ramp('pine','12241f 1f3b2c 35583a 5b7d44 92a85a'); ramp('snow','6c86a8 9db4cb c8d8e2 eaf3f3 ffffff'); ramp('bark','23140f 40251a 633c27 8a5a3a b48357')
    m=Model(); r=np.random.default_rng(seed); m.add('bark',cap((0,0,0),(0,0,16),3.2,2.4))
    for i in range(5):
        z=12+i*10; R=17-i*3.1
        for j in range(9): a=j*2*np.pi/9+i*.5+r.random()*.3; q=R*(.85+r.random()*.25); m.add('pine',cap((0,0,z+8),(np.cos(a)*q,np.sin(a)*q,z-3.5-r.random()*2),4.6-i*.4,1.1),k=0)
    m.add('pine',cap((0,0,54),(0,0,65),3,.7))
    def paint(P,M,N):
        if snow: M[(M=='pine')&(N[:,2]>1.02-snow*.75+.12*np.sin(P[:,0]*1.3+P[:,2])*np.sin(P[:,1]*1.1))]='snow'
        return M
    m.paint=paint; m.size=(58,86,29,72); return m
def bush(t=0,snow=0,seed=1):
    pine(); m=Model(); r=np.random.default_rng(seed)
    ramp('leaf','1c3320 2f5230 527a3a 86a646 c3d068')
    for i in range(9): a=i*2.4; q=2+r.random()*7; m.add('leaf',ell((np.cos(a)*q*1.2,np.sin(a)*q,5+r.random()*5),4.6+r.random()*1.6),k=0)
    m.fur=.16; FUR.append('leaf') if 'leaf' not in FUR else 0
    m.paint=lambda P,M,N:(M.__setitem__(N[:,2]>1.02-snow*.75,'snow') if snow else None,M)[1]
    m.size=(38,34,19,24); return m
def boulder(t=0,seed=1,snow=0,s=1.):
    pine(); ramp('stone','3a2a26 5f473c 8d6d55 bf9a74 ead0a0'); m=Model(); r=np.random.default_rng(seed)
    f=ell((0,0,5*s),(11*s,10*s,10*s)); ns=[(r.normal(size=3)) for _ in range(9)]
    for n in ns:
        n[2]=abs(n[2]); n/=np.sqrt(n@n); f=cut(f,V(0,0,5*s)+n*7.4*s,-n)
    m.add('stone',f); HARD.append('stone') if 'stone' not in HARD else 0
    m.paint=lambda P,M,N:(M.__setitem__(N[:,2]>1.02-snow*.75,'snow') if snow else None,M)[1]
    m.size=(int(34*s)+4,int(30*s)+4,int(17*s)+2,int(20*s)+2); return m
def stove(t=0):
    m=Model(); m.add('rust',box((0,0,20),(11,12,15),2)); m.add('khaki',box((0,0,36),(12.5,13.5,2.4),1)); m.add('khaki',box((0,0,5),(12.5,13.5,2),1)); m.add('steel',cyl((11.4,0,21),9,1.6,0,90)); m.add('dark',cyl((12.6,0,21),7.2,1.2,0,90)); m.add('glow',ell((11.5,0,20),(3,5.8,5.4)))
    for y in(-4,0,4): m.add('steel',box((14.4,y,21),(.6,.7,7),.3))
    m.add('steel',cyl((-4,5,48),3.6,11)); m.add('rust',cyl((-4,5,60),5,1.6)); 
    for s in(-1,1):
        m.add('brass',cyl((11.6,s*9.6,31),1.3,1,0,90)); 
        for x in(-1,1): m.add('dark',cap((x*8.5,s*9.5,4),(x*9.5,s*10.5,0),1.9,1.6))
    m.add('steel',cap((0,-12,14),(0,-17,14),2,2),cap((0,-17,14),(0,-17,0),2,2),k=0); m.add('brass',cyl((0,-13.4,28),3.4,1,90,90))
    m.paint=lambda P,M,N:(M.__setitem__((M=='rust')&(np.sin(P[:,0]*.6+P[:,1]*.4)*np.sin(P[:,2]*.7+P[:,1]*.3)>.72),'khaki'),M)[1]
    m.size=(52,84,26,70); return m
def dish(t=0,snow=0):
    pine(); m=Model(); ramp('plate','4b4a45 77756a a8a58f d6d2b4 fbf6da'); HARD.append('plate') if 'plate' not in HARD else 0
    c=V(0,0,64);n=V(.72,0,.69); S=ell(c+n*30,(44,44,44)); I=ell(c+n*32,(43.4,43.4,43.4))
    m.add('plate',lambda p: np.maximum(np.maximum(S(p),-I(p)),(p-c)@n-4)); m.add('steel',cap((0,0,48),(-2,0,18),4,5)); m.add('khaki',cyl((-2,0,9),14,9)); m.add('rust',cyl((-2,0,18.4),11,1.6))
    for a in(0,2.1,4.2):
        u=V(-.69,0,.72);v=V(0,1,0);q=c+n*3+(u*np.cos(a)+v*np.sin(a))*30; m.add('steel',cap(q,c+n*33,1,.8))
    m.add('red',ell(c+n*34,3))
    def paint(P,M,N):
        q=P-c;u=q@V(-.69,0,.72);v=q[:,1];r=np.hypot(u,v);k=M=='plate'; M[k&((np.abs(r-15)<.7)|(np.abs(r-26)<.7)|((np.abs(np.sin(np.arctan2(v,u)*4))*r<.9)))]='steel'
        M[k&(np.sin(u*.23+1)*np.sin(v*.3+u*.1)>.72)]='rust'; return M
    m.paint=paint; m.size=(110,130,52,112); return m
def panel(t=0):
    m=Model(); m.add('steel',box((0,0,17),(17,12,1.2),.5,0,24)); ramp('cell','0d1c33 16335a 25588a 4b93b8 a5dbe2'); m.add('cell',box((0,0,17.6),(16,11,1.1),.4,0,24)); m.add('steel',cap((0,0,0),(0,0,16),2.2,1.8)); m.add('khaki',cyl((0,0,1),5,1.4))
    R=rot(0,24)
    def paint(P,M,N):
        q=(P-V(0,0,17.6))@R;k=M=='cell';M[k&((np.abs((q[:,0]+16)%8)<.8)|(np.abs((q[:,1]+11)%7.3)<.8))]='steel';M[k&(np.sin(q[:,0]*.5)*np.sin(q[:,1]*.4+1)>.8)]='leaf' if 'leaf' in RAMP else 'steel';return M
    m.paint=paint; m.size=(56,46,28,34); return m
def otter(t=None):
    ramp('ott','35201a 5b392a 845741 b4835f dcb48a'); FUR.append('ott') if 'ott' not in FUR else 0
    m=Model(); w=br(1.3) if t is None else np.sin(2*np.pi*t); m.add('ott',cap((-1,0,6),(0,0,17),6.6,5.2),ell((1,0,23),(5.8,6.2,5.6)),k=2); m.add('cream',ell((5.2,0,21.4),(3,4,2.6)),ell((3.4,0,11),(3.6,4.6,6)),k=.5); m.add('nose',ell((8,0,22.8),(1.1,1.5,1.1)))
    m.add('ott',cap((-5,0,3),(-14,3,2),2.8,1.6)); 
    for s in(-1,1): m.add('ott',ell((-1,s*5,27),(1.3,1.7,1.7)),cap((1,s*5,15),(5,s*6,11+(w*3 if s>0 else 0)),2.2,1.8),ell((3,s*3.6,1.6),(3.4,2.2,1.6)),k=0); m.stamps.append(dict(at=(6,s*3.4,24.2),n=(.7,s*.7,.1),px=eye()))
    m.add('olive',band(ell((0,0,17.4),(6.8,7,6)),(0,0,17.4),(.1,0,1),2),k=0); m.add('olive',cap((3,-4,16),(6,-4.6,9),1.7,2),k=0)
    m.size=(46,46,22,36); return m
