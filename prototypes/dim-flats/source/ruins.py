# What people left behind: solid models for the walk map, in the same units as the animals (a ferret is about 40 long).
# snow = 0 (green, overgrown) to 1 (frozen).
import sys; sys.path.insert(0,'/home/user/sw/hd')
from cast import *
import inspect,hd as _hd
exec(inspect.getsource(_hd.render_hd).replace('range(60)','range(170)').replace('d*.9;','d*.8;'),_hd.__dict__); render_hd=_hd.render_hd # more, shorter steps: broken walls have many small edges
def steps(P,top,s,w): # a broken top edge in steps; never jumps over the next step
    f=(s/w)%1; e=np.minimum(f,1-f)*w*.8+.3; h=P[:,2]-top; return np.where(h>0,np.minimum(h*.7,e),h*.7)
pine(); bush(); dish(); panel(); boulder()
for n,c in dict(brick='3a1a16 6b2c22 96432f b9634a dc9070',plaster='4d4238 80715f b0a084 d6c8a4 f2e8c8',conc='3b3937 5f5d59 8a877f b2aea2 d8d5c8',concd='262424 3f3d3b 5e5b56 7d7a72 a19d92',wood='2c1a12 4d2f1e 74492d 9c6b43 c79665',
    cteal='12302f 1e5450 2f7f76 58ab9b 9dd8c4',cgold='4a2e0c 80541a b98228 deab45 f8d98a',cred='43120f 7a211a ab3626 d25a3c f09a72',cwhite='55544f 85837b b6b3a7 dcd9cc f8f6ea',cblue='14253f 23436b 376a9b 6397c0 a8cde0',
    glass='0e1a22 1b3340 2c5160 4d8190 a4d3d6',tire='0f0d0e 1c191a 2c2829 413b3b 5d5555',green='0f3326 1a5a40 2a8259 55ad7d a2dcb0',ice='4d86a8 7fb7cf b0dbe6 dcf3f5 ffffff').items():
    ramp(n,c)
    if n not in HARD: HARD.append(n)
def wob(P,s=0,a=.5,b=.4,c=.6): return np.sin(P[:,0]*a+s)*np.sin(P[:,1]*b+s*2+1)+.7*np.sin(P[:,2]*c+P[:,0]*.21+s*3)
def cover(snow,keep=(),ivy=.0,seed=0):
    """snow or moss on everything that looks up, ivy climbing from the ground"""
    def f(P,M,N):
        k=~np.isin(M,('glow','snow')+tuple(keep)); up=N[:,2]+.16*wob(P,seed,.35,.3,.4)
        if snow: M[k&(up>.82)]='snow'
        else:
            M[k&(up>.8)&(wob(P,seed+4,.055,.05,.05)+.25*wob(P,seed,.3,.27,.2)>.42)]='leaf'
            if ivy: M[k&(wob(P,seed+7,.16,.18,.07)*16+8>P[:,2]-ivy*30)&(wob(P,seed+9,.3,.33,.25)>.1)]='leaf'
        return M
    return f
def done(m,size,*paints):
    def p(P,M,N):
        for f in paints: M=f(P,M,N)
        return M
    m.paint=p; m.size=size; m.fur=.12; return m
def rusty(mat,s,lim=.75): return lambda P,M,N:(M.__setitem__((M==mat)&(wob(P,s,.16,.2,.22)-P[:,2]*.012>lim-.35),'rust'),M)[1]
def wheel(m,x,y,z=8,r=8.5,flat=0): m.add('tire',cyl((x,y,z-flat),r,3.4,0,0,90,e=1.2),k=0); m.add('steel',cyl((x,y+np.sign(y)*1.6,z-flat),r*.5,2.6,0,0,90),k=0)
def car(snow=0,seed=1):
    c=['cteal','cgold','cred','cwhite','cblue'][seed%5]; m=Model(); t=[-3,4,2,-5][seed%4]
    m.add(c,box((0,0,16),(45,18.5,7.5),4,0,0,t),box((26,0,19),(18,17,6),4,0,0,t),k=2); m.add('glass',box((-6,0,28),(23,15.5,7.5),4),k=0); m.add(c,box((-6,0,35.6),(18.5,15,1.7),1.4),k=0)
    for s in(-1,1):
        m.add(c,cap((15,s*14,23),(9,s*13.4,35),1.5),cap((-5,s*15.6,23),(-5,s*14.6,35),1.5),cap((-28,s*14.6,23),(-22,s*13.6,35),1.6),k=0)
        for x in(-27,28): 
            if (seed+x+s)%5!=0: wheel(m,x,s*17,8,8.8,2 if (seed+s)%2 else 0)
        m.add('brass' if s>0 else 'dark',ell((44.6,s*12.5,18),(1.6,3.2,2.6)),k=0)
    m.add('steel',box((45.5,0,11.5),(1.8,17.5,1.8),1),box((-45.5,0,11.5),(1.8,17.5,1.8),1),k=0); m.add('dark',box((45,0,17.5),(1.2,8,2.4),.5),k=0)
    def p(P,M,N): M[(M==c)&(np.abs(np.abs(P[:,0]+6)-13)<.5)&(P[:,2]<24)&(np.abs(P[:,1])>15)]='dark'; return M
    return done(m,(118,92,59,62),rusty(c,seed),p,cover(snow,('tire',),.0,seed))
def van(snow=0,seed=2):
    m=Model(); c='cwhite' if seed%2 else 'cblue'
    m.add(c,box((-12,0,31),(42,20,21),4),box((36,0,22),(14,19,12),4),k=2)
    for s in(-1,1):
        for x in(-34,32): wheel(m,x,s*18.5,9,9.5,1.5)
    m.add('steel',box((50,0,12),(1.8,18,2),1),k=0)
    def p(P,M,N):
        k=M==c; M[k&(np.abs(P[:,1])>16)&(np.abs(P[:,2]-39)<6)&(np.abs(P[:,0]-16)<9)]='glass'; M[k&(P[:,0]>27)&(P[:,2]>36)&(N[:,0]>.4)&(np.abs(P[:,1])<15)]='glass'
        M[k&(np.abs(P[:,2]-24)<2.4)]='cred'; M[k&(np.abs(P[:,1])>16)&(np.abs(P[:,0]+14)<.6)]='dark'; return M
    return done(m,(128,108,62,68),p,rusty(c,seed,.7),cover(snow,('tire',),.1,seed))
def bus(snow=0,seed=3):
    m=Model(); c='cgold'; m.add(c,box((0,0,34),(88,23,25),5,0,0,5))
    for s in(-1,1):
        for x in(-54,56): wheel(m,x,s*20,10,11,2)
    m.add('steel',box((89,0,13),(2,21,2.4),1),k=0); m.add('dark',box((-30,0,60.5),(12,9,2),1),k=0)
    def p(P,M,N):
        k=M==c; side=np.abs(P[:,1])>18; q=(P[:,0]+80)%23; M[k&side&(np.abs(P[:,2]-43)<8)&(q>3.5)&(np.abs(P[:,0])<80)]='glass'; M[k&side&(np.abs(P[:,2]-43)<8)&(q>3.5)&(np.abs(P[:,0])<80)&(np.sin(np.floor((P[:,0]+80)/23)*7.7+seed)>.1)]='dark'
        M[k&(np.abs(N[:,0])>.6)&(P[:,2]>33)&(P[:,2]<53)&(np.abs(P[:,1])<18)]='glass'; M[k&(np.abs(P[:,2]-27)<1.6)]='dark'; return M
    return done(m,(210,178,105,112),p,rusty(c,seed,.62),cover(snow,('tire',),.25,seed))
def shell(w,d,h,t,seed,win=(26,14,18),floor=44,cut_=.55):
    """four walls with window holes and a broken top"""
    O_=box((0,0,h/2),(w,d,h/2),.3); I=box((0,0,h/2+4),(w-t,d-t,h/2+20),.3); pw,ww,wh=win; r=np.random.default_rng(seed).random(6)*6
    def top(P):
        k=(np.floor((P[:,0]+P[:,1]*.7)/13)+.5)*13; return h*(1-cut_*np.clip(.5+.55*np.sin(k*.035+r[0])*np.cos(k*.021+r[1])+.13*np.sin(k*.18+r[2])+.1*np.sign(P[:,1]),0,1))
    def f(P):
        hol=lambda q,n:np.maximum(np.maximum(np.abs((q+pw/2)%pw-pw/2)-ww/2,np.abs(P[:,2]%floor-floor*.56)-wh/2),n)
        door=np.maximum(np.maximum(np.abs(P[:,0]-pw)-8,P[:,2]-32),P[:,1]+d-t-2)
        hole=np.minimum(np.minimum(hol(P[:,0],d-t-1-np.abs(P[:,1])),hol(P[:,1],w-t-1-np.abs(P[:,0]))),door)
        return np.maximum(np.maximum(np.maximum(O_(P),-I(P)),-hole),steps(P,top(P),P[:,0]+P[:,1]*.7,13))
    return f
def rubble_(m,mats,pts,seed):
    r=np.random.default_rng(seed)
    for x,y,s in pts: m.add(mats[int(r.integers(len(mats)))],box((x,y,s*.5),(s*(1+r.random()*.6),s*(.7+r.random()*.5),s*(.45+r.random()*.3)),.8,r.random()*180,r.random()*30-15,r.random()*30-15),k=0)
def house(snow=0,seed=4,w=58,d=40,h=88,mat=None):
    mat=mat or {9:'brick',21:'brick',14:'conc',30:'conc'}.get(seed,'plaster')
    m=Model(); m.add(mat,shell(w,d,h,5,seed),k=0); m.add('wood',cut(box((0,0,44),(w-5,d-5,2),.5),(0,0,0),(-1,.5 if seed%2 else -.5,0)),k=0)
    m.add('conc',box((0,0,1.5),(w+4,d+4,2.4),1),k=0); r=np.random.default_rng(seed); m.add('wood',cap((-w*.6,-d*.2,40),(w*.3,-d*.5,72),2.4),cap((-w*.5,d*.3,46),(w*.35,d*.1,80),2.4),k=0)
    rubble_(m,('brick',mat,'conc'),[(w*.5+r.random()*14,-d-6-r.random()*12,6),(w*.15,-d-10,5),(-w*.6,-d-8,7),(w+10,-d*.3,6),(w*.8,-d-14,4)],seed)
    def p(P,M,N):
        k=M==mat; b=wob(P,seed,.07,.09,.09); s=k&((b>.55)|(mat=='brick')); M[s]='brick'; row=np.floor(P[:,2]/4.6); q=np.where(np.abs(N[:,1])>.5,P[:,0],P[:,1]); M[s&((P[:,2]%4.6<.7)|((q+row%2*4.5)%9<.7))]='dark'
        wz=np.abs(P[:,2]%44-24.6); M[k&(wz>9)&(wz<11.2)&(np.abs((q+13)%26-13)<8.6)&(b<=.55)]='conc'; return M
    R=int((w+d)*1.0+24); return done(m,(2*R,int(h*.88+R*1.15+16),R,int(h*.88+R*.55+8)),p,cover(snow,(),.9,seed))
def tower(snow=0,seed=5,w=62,d=44,n=4):
    n={8:5,17:3,23:3}.get(seed,4)
    m=Model(); F=40; r=np.random.default_rng(seed); bite=ell((w*.9,-d*.7,F*n*1.02),(w*1.15,d*1.3,F*1.9)); B=lambda f:(lambda P:np.maximum(f(P),-bite(P)))
    for i in range(1,n+1): m.add('conc',B(box((0,0,i*F),(w,d,2.6),.5)),k=0)
    for x in(-w+5,-w/3,w/3,w-5):
        for y in(-d+5,d-5): m.add('concd',B(box((x,y,F*n/2),(3.6,3.6,F*n/2+(6 if y>0 else 0)),.5)),k=0)
    m.add('brick',B(box((-w/3*2,d-4,F*n/2),(w/3,1.8,F*n/2),.5)),B(box((w/3,d-4,F*.5),(w/1.5,1.8,F*.5),.5)),B(box((-w+3,0,F*1.5),(1.8,d-6,F*.5),.5)),k=0); m.add('plaster',B(box((-w/3*2,-d+4,F*1.5),(w/3-2,1.6,F*.32),.5)),B(box((0,-d+4,F*2.32),(w/3-3,1.6,F*.2),.5)),k=0)
    m.add('conc',box((0,0,1.5),(w+5,d+5,2.4),1),k=0); m.add('conc',box((w*.55,-d-8,14),(24,16,2.4),.6,20,-24,8),k=0)
    for i in range(5): x=w*(.1+.16*i); m.add('rust',cap((x-8,-d*.1+i*4,F*n-14),(x+4+r.random()*8,-d*.2,F*n+4+r.random()*8),.8),k=0) if i<2 else None
    rubble_(m,('conc','brick','concd'),[(w*.95,-d-10,8),(w*.3,-d-18,6),(w+16,-d*.5,8),(-w*.4,-d-9,5),(w*1.1,-d*1.2,5),(w*.7,-d-28,5)],seed)
    H=F*n; R=int((w+d)*.98+26); return done(m,(2*R,int(H*.88+R*1.15+20),R,int(H*.88+R*.55+14)),cover(snow,(),.8,seed))
def pumps(snow=0,seed=6):
    m=Model(); m.add('cwhite',box((0,0,62),(62,34,5.5),1,0,3,-7)); m.add('cred',band(grow(box((0,0,62),(62,34,5.5),1,0,3,-7),.7),(0,0,62),(0,0,1),1.7),k=0)
    for x,y in((-40,0),(40,0)): m.add('conc',box((x,y,30),(4,4,30),1),k=0)
    m.add('conc',box((0,0,2),(56,11,2.6),1),k=0)
    for x in(-18,14): m.add('cred',box((x,0,16),(7,5,13),1.4),k=0); m.add('cwhite',box((x,-5,22),(4.6,.9,4),.4),k=0); m.add('dark',cap((x+7,-3,20),(x+12,-5,8),1),cap((x+12,-5,8),(x+9,-8,3),1),k=0)
    rubble_(m,('conc','cwhite'),[(56,-26,6),(-50,-30,5)],seed)
    return done(m,(176,148,88,96),rusty('cwhite',seed,.9),cover(snow,(),.3,seed))
def planef(snow=0,seed=7): # the front of a passenger plane: nose, one wing, torn open behind
    m=Model(); jag=lambda P:-(P[:,0]+74+5*np.sin(P[:,1]*.45)+4*np.sin(P[:,2]*.6+1)); A=cap((-90,0,24),(58,0,24),23); I=cap((-120,0,24),(40,0,24),20.5)
    m.add('cwhite',lambda P:np.maximum(np.maximum(np.minimum(A(P),ell((66,0,22),(29,21.5,20.5))(P)),-I(P)),jag(P)*.7),k=0); m.add('wood',box((-20,0,13),(56,17,1.5),.5),k=0)
    m.add('cwhite',box((-14,-62,17),(17,48,2.6),2.2,14),k=0); m.add('steel',box((-22,-104,18),(12,14,2.2),1.6,22,0,-24),k=0); m.add('steel',cap((14,-52,10),(-14,-52,10),9,8),k=0); m.add('dark',cyl((21,-52,10),7.4,3,0,90),k=0); m.add('cred',cyl((18,-52,10),9.6,2.4,0,90),k=0); m.add('dark',ell((23,-52,10),(3,2.6,2.6)),k=0)
    m.add('cwhite',box((-30,34,14),(15,16,2.4),2,-10,0,14),k=0)
    def p(P,M,N):
        k=(M=='cwhite')&(np.abs(P[:,1])<25); M[k&(np.abs(P[:,2]-21)<2.6)]='cred'; M[k&(np.abs(P[:,2]-30)<3)&((P[:,0]+4)%12<6)&(P[:,0]<48)&(np.abs(P[:,1])>14)]='dark'
        M[k&(P[:,0]>68)&(P[:,2]>27)&(P[:,2]<36)&((np.abs(P[:,1])%9)>.9)]='glass'; M[k&(np.abs(P[:,0]-54)<8)&(np.abs(np.abs(P[:,0]-54)-7.4)<.6)&(np.abs(P[:,1])>12)&(P[:,2]>15)]='dark'
        M[(M=='wood')]='concd'; return M
    return done(m,(260,220,130,122),p,rusty('cwhite',seed,1.0),cover(snow,(),.0,seed))
def planet(snow=0,seed=8): # the tail
    m=Model(); jag=lambda P:(P[:,0]-46-5*np.sin(P[:,1]*.5+2)-4*np.sin(P[:,2]*.5)); A=cap((60,0,24),(-62,0,33),23,7); I=cap((70,0,24),(-50,0,32),20.5,4)
    m.add('cwhite',lambda P:np.maximum(np.maximum(A(P),-I(P)),jag(P)*.7),k=0); fin=box((-52,0,66),(17,2,34),1.6,0,-26); m.add('cred',lambda P:np.maximum(fin(P),(30-P[:,2])*.8),k=0)
    for s in(-1,1): m.add('cwhite',box((-58,s*24,36),(10,22,1.8),1.4,s*-18),k=0)
    def p(P,M,N):
        k=(M=='cwhite')&(np.abs(P[:,1])<25); M[k&(np.abs(P[:,2]-22)<2.6)&(P[:,0]>-30)]='cred'; M[k&(np.abs(P[:,2]-31)<2.8)&((P[:,0]+4)%12<6)&(P[:,0]>-8)&(P[:,0]<40)]='dark'; M[(M=='cred')&(P[:,2]>40)&(np.abs(P[:,2]-72)<6)]='cwhite'; return M
    return done(m,(200,190,104,132),p,rusty('cwhite',seed,1.0),cover(snow,(),.0,seed))
def engine(snow=0,seed=9):
    m=Model(); m.add('steel',cap((-16,0,12),(10,0,13),10,12.5)); m.add('cred',cyl((14,0,13),14,3.4,0,90),k=0); m.add('dark',cyl((16.4,0,13),11.6,2,0,90),k=0)
    for i in range(8): a=i*np.pi/4; m.add('steel',cap((17.6,0,13),(18.2,np.cos(a)*10.5,13+np.sin(a)*10.5),1.3),k=0)
    m.add('brass',ell((19,0,13),(3.4,3,3)),k=0); return done(m,(70,62,36,38),rusty('steel',seed),cover(snow,(),0,seed))
def turbine(snow=0,seed=10): # old wind turbine, the miller's mark
    m=Model(); m.add('cwhite',cap((0,0,0),(0,0,150),6.5,4),k=0); m.add('conc',cyl((0,0,2),13,3),k=0); m.add('cwhite',box((3,0,153),(12,5.5,5.5),3),k=0); m.add('cred',ell((17,0,153),(5,4.6,4.6)),k=0)
    for a,l in((78,58),(200,60),(318,26)): a=np.radians(a); m.add('cwhite',cap((19,np.cos(a)*4,153+np.sin(a)*4),(20,np.cos(a)*l,153+np.sin(a)*l),3.4,1.3),k=0)
    m.add('cwhite',cap((30,-34,3),(-6,-58,4),3.4,1.4),k=0); return done(m,(170,230,80,196),rusty('cwhite',seed,1.),cover(snow,(),.0,seed))
def pole(snow=0,seed=11):
    a=[12,-9,5][seed%3]; m=Model(); T=V(np.sin(np.radians(a))*92,0,92); m.add('wood',cap((0,0,0),T,3.2,2.4),k=0); q=V(0,1,0); c=T*.9; m.add('wood',cap(c-q*19,c+q*19,1.9),k=0)
    for y in(-16,-7,7,16): m.add('cteal',cyl(c+V(0,y,3.6),1.9,2.4),k=0)
    m.add('dark',cap(c+V(0,-16,5),c+V(-10,-22,-30),.7),cap(c+V(-10,-22,-30),c+V(-8,-24,-62),.7),k=0); return done(m,(90,110,45,98),cover(snow,(),0,seed))
def lamp(snow=0,seed=12):
    m=Model(); s=1 if seed%2 else -1; m.add('steel',cap((0,0,0),(4*s,0,58),2.3,1.8),cap((4*s,0,58),(18*s,0,74),1.8,1.6),cap((18*s,0,74),(34*s,0,66),1.6),k=1); m.add('dark',box((38*s,0,63),(7,3.4,2),1,0,14*s),k=0); m.add('conc',cyl((0,0,2),5,2.6),k=0)
    return done(m,(106,86,53,78),rusty('steel',seed,.9),cover(snow,(),0,seed))
def sign(snow=0,seed=13):
    m=Model(); 
    for y in(-22,22): m.add('steel',cap((0,y,0),(-8,y,58),2),k=0)
    m.add('green',box((-4,0,48),(1.6,34,15),1,0,8),k=0)
    def p(P,M,N):
        k=(M=='green')&(P[:,0]>-6); y,z=P[:,1],P[:,2]-48; M[k&((np.abs(y)>31.4)|(np.abs(z)>12.6))]='cwhite'; M[k&(np.abs(y+16)<1.8)&(np.abs(z)<8)]='cwhite'; M[k&(np.abs(np.abs(y+16)-(8-z))<1.8)&(z>2)&(z<9)]='cwhite'
        M[k&(y>-4)&(y<24)&((np.abs(z-5)<1.7)|((np.abs(z+3)<1.7)&(y<14)))]='cwhite'; return M
    return done(m,(96,90,48,74),p,rusty('green',seed,.95),cover(snow,(),0,seed))
def barrel(snow=0,seed=14):
    m=Model(); r=np.random.default_rng(seed)
    for i,(x,y) in enumerate(((0,0),(15,5),(5,-15))[:1+seed%3]):
        c=('rust','cblue','cgold')[(i+seed)%3]
        if i==2: m.add(c,cyl((x+4,y,7),7,10,30,90),k=0)
        else: m.add(c,cyl((x,y,11),7,11),k=0); m.add('dark',cyl((x,y,11),7.4,.8),cyl((x,y,4),7.4,.8),cyl((x,y,18),7.4,.8),k=0)
    return done(m,(64,52,28,36),cover(snow,(),0,seed))
def tires(snow=0,seed=15):
    m=Model()
    for i,(x,y,z) in enumerate(((0,0,3.6),(1,1,10),(0,-1,16.4),(17,-6,3.6))): m.add('tire',torus((x,y,z),7.4,3.6),k=0)
    return done(m,(60,46,24,32),cover(snow,(),0,seed))
def barrier(snow=0,seed=16):
    m=Model()
    for i,(x,yw) in enumerate(((-24,0),(24,14))): m.add('conc',box((x,0,5),(21,7,5),1.4,yw),box((x,0,13),(21,3.6,8),1.2,yw),k=1)
    m.paint=None
    def p(P,M,N): M[(M=='conc')&(P[:,2]>12)&(P[:,2]<18)&((P[:,0]+P[:,2])%14<7)]='cred'; return M
    return done(m,(120,64,60,42),p,rusty('cred',seed,.9),cover(snow,(),.2,seed))
def heap(snow=0,seed=17):
    m=Model(); r=np.random.default_rng(seed); rubble_(m,('conc','brick','concd','plaster'),[((r.random()-.5)*44,(r.random()-.5)*26,5+r.random()*6) for _ in range(11)],seed); m.add('concd',ell((0,0,0),(26,16,9)),k=0)
    for i in range(3): x=(r.random()-.5)*30; m.add('rust',cap((x,0,6),(x+r.random()*14-7,2,24+r.random()*8),.9),k=0)
    return done(m,(92,64,46,40),cover(snow,(),0,seed))
def crate(snow=0,seed=18): # shipping container
    c=('cred','cblue','cteal','cgold')[seed%4]; m=Model(); m.add(c,box((0,0,21),(48,19,20),1),k=0); m.add('dark',box((48.2,0,21),(1,16.5,17),.4),k=0); m.add(c,box((58,-24,21),(12,1,17.5),.6,-20),k=0)
    def p(P,M,N): k=(M==c); M[k&(np.abs(P[:,1])>17)&(P[:,0]%6<1.3)&(np.abs(P[:,2]-21)<16)]='dark'; return M
    return done(m,(156,122,72,76),p,rusty(c,seed,.7),cover(snow,(),.2,seed))
def wall(snow=0,seed=19,w=40):
    m=Model(); r=np.random.default_rng(seed).random(3)*6; B=box((0,0,30),(w,4,30),.5)
    def f(P):
        a=(np.floor(P[:,0]/9)+.5)*9; top=20+30*np.clip(.5+.5*np.sin(a*.06+r[0])+.2*np.sin(a*.3+r[1]),0,1.1); hole=np.maximum(np.abs(P[:,0]-w*.25)-8,np.abs(P[:,2]-24)-9); return np.maximum(np.maximum(B(P),-hole),steps(P,top,P[:,0],9))
    m.add('brick',f,k=0); rubble_(m,('brick','conc'),[(w*.5,-12,5),(-w*.3,-14,6),(w,-8,5)],seed)
    def p(P,M,N): k=M=='brick'; row=np.floor(P[:,2]/4.6); M[k&(np.abs(P[:,1])<5)&((P[:,2]%4.6<.7)|((P[:,0]+row%2*4.5)%9<.7))]='dark'; return M
    R=w+26; return done(m,(2*R,int(52+R*1.1),R,int(48+R*.5)),p,cover(snow,(),.6,seed))
def fallen(snow=0,seed=0,l=52): # a stretch of brick wall that fell over, lying on its own rubble
    m=Model(); r=np.random.default_rng(seed+40); a=np.radians(17+seed*4); q=r.random(4)*6; D=33
    def loc(P): y=P[:,1]; z=P[:,2]-9; return np.stack([P[:,0],y*np.cos(a)+z*np.sin(a),-y*np.sin(a)+z*np.cos(a)],1)
    B=box((0,0,0),(l,D,3.4),.5)
    def f(P):
        L=loc(P); k=(np.floor(L[:,0]/9)+.5)*9; j=(np.floor(L[:,1]/9)+.5)*9
        far=L[:,1]-(D-3-9*np.clip(np.sin(k*.07+q[0])+.5*np.sin(k*.21+q[1]),0,1.6)); e1=np.abs(L[:,0])-(l-2-7*np.clip(np.sin(j*.13+q[2])+.4*np.sin(j*.3+q[3]),0,1.3))
        hole=np.maximum(np.abs(L[:,0]-l*.2*(1 if seed%2 else -1))-9,np.abs(L[:,1]-2)-10)
        return np.maximum(np.maximum(np.maximum(B(L),-hole),far*.7),e1*.7)
    m.add('brick',f,k=0)
    rubble_(m,('brick','conc'),[(-l*.7,-D-6,6),(-l*.1,-D-9,5),(l*.45,-D-5,7),(l*.85,-D*.2,5),(-l*.9,D*.4,6),(l*.2,D+2,7),(-l*.4,D*.9,6)],seed+3)
    def p(P,M,N): k=M=='brick'; L=loc(P); row=np.floor(L[:,1]/4.6); M[k&(np.abs(L[:,2])<5)&((L[:,1]%4.6<.7)|((L[:,0]+row%2*4.5)%9<.7))]='dark'; return M
    R=int((l+D)*.98+16); return done(m,(2*R,int(R*1.1+34),R,int(R*.55+26)),p,cover(snow,(),.35,seed))
def signal(t=0,snow=0,seed=0): # purple signal box, the thing to break
    ramp('viol','1d1030 3a1f63 6538a3 9c6bdd d9bcff'); HARD.append('viol') if 'viol' not in HARD else 0
    m=Model(); m.add('viol',box((0,0,22),(14,14,18),2.4),k=0); m.add('steel',box((0,0,41),(15.5,15.5,2.2),1),box((0,0,4),(15.5,15.5,2.4),1),k=0); m.add('cyan',box((14.4,0,28),(.8,8,5),.4),k=0); m.add('steel',cap((-6,5,42),(-6,5,66),1.4,1),cap((6,-5,42),(6,-5,56),1.4,1),k=0); m.add('glow',ell((-6,5,67),2.6),ell((6,-5,57),2.2),k=0)
    for z in(12,16,20): m.add('dark',box((14.4,0,z),(.7,8,.9),.3),k=0)
    m.add('dark',cap((-10,-14,8),(-16,-26,2),1.6),cap((-16,-26,2),(-6,-34,1.4),1.6),k=0); return done(m,(70,96,35,70))
def bridge(snow=0,seed=0,l=88): # runs along x, over the river. seed 1: only the rail in front
    m=Model()
    for s in((-1,1) if not seed else (seed,)):
        m.add('wood',box((0,s*25,2),(l,2.6,3),.8),k=0); m.add('steel',cap((-l,s*25,20),(l,s*25,20),1.5),k=0)
        for x in np.linspace(-l+3,l-3,7 if l>50 else 2): m.add('wood',box((x,s*25,10),(2.2,2.2,12),.8),k=0)
    n=int(l/4.4)*(not seed)
    for i in range(n): x=-l+(i+.5)*2*l/n; m.add('wood',box((x,0,2.2+np.sin(i*7)*.4),(l/n*.88,25,1.6),.5),k=0)
    R=l+28; return done(m,(2*R,int(R*1.2+46),R,int(R*.6+30)),cover(snow,(),0,seed) if snow else (lambda P,M,N:M))
def post(snow=0,seed=0):
    m=Model(); m.add('concd',box((0,0,26),(8,8,26),1.5),k=0); m.add('conc',box((0,0,54),(10,10,3),1),k=0); m.add('glow',ell((0,0,61),4.2),k=0); return done(m,(44,84,22,68),cover(snow,('glow',),.3,seed))
ALL='car van bus house tower pumps planef planet engine turbine pole lamp sign barrel tires barrier heap crate wall signal bridge post'.split()
