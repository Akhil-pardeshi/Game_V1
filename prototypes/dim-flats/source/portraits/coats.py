# The colours of fur, skin and cloth: which colour lies where on a part, and which way the hair runs. q is the place on the part.
import numpy as np
ab=np.abs
T=dict( # light, main, shadow, deep shadow
 fbrown=('a9805a','84603f','553a2b','2f2023'),fdark=('6b4f3d','4c3529','33231f','1e1517'),fcream=('fbeed0','ecd6a9','b99a72','6b5142'),fmask=('5f483b','43312b','2c1f1f','1a1215'),fpink=('e8ad94','cf8a75','96594f','552f33'),
 agold=('dcbd8c','c09a68','876545','49332d'),askin=('eabf9f','d39f82','9c6a57','573838'),aplate=('d9bd8b','b8935f','7b5b3e','43302a'),agroove=('8a6a48','6c4f36','4a3429','2c1f1d'),
 sblack=('6a6873','45434f','2b2933','17161d'),swhite=('fffdf4','efe9dc','b3abaa','676270'),
 gblack=('70727d','4c4e59','2f303a','1a1a21'),gsilver=('a9adb5','83878f','555963','2c2d36'),gskin=('a39a9c','7f777b','524c53','2a262d'),
 ewhite=('fffef8','f3efe4','b7b0b4','6c6678'),ebrown=('8a6346','65462f','422c23','251819'),edark=('5f4535','452f25','2c1e1c','191114'),beak=('ffd95e','f0ae2c','b87220','63391f'),
 obrown=('b08860','8b6543','5b3f2f','322325'),ocream=('f7e6c6','e5cba0','b0906b','654c40'),
 red=('f0553c','d1362a','8f1f22','4c1319'),teal=('3ca59b','23817c','155457','0d2f36'),purple=('8d5cc0','6a3da0','432569','241541'),green=('a3b25c','7d8f43','505f32','2c3622'),hood=('5d8a86','41696a','2a464b','18292f'),
 leather=('b87848','8f5631','5c3424','321d1c'),canvas=('8fa05a','6d7e42','465230','272d20'),roll=('7fa253','5d7f3d','3b5530','202f22'),cloth=('e0cfa4','c4ae80','8b7556','4f4038'),cap=('d0694c','ae4b39','732c2a','3f1a1e'),apron=('bd8352','9a6540','66402c','35211d'),
 brass=('f4d680','c9993f','85602f','452f29'),steel=('c6c8c2','8f969b','5d636e','31333f'),gold=('ffe27a','e6b93a','a2762a','573a22'),black=('57525a','39343c','231f27','131117'),nose=('8d6461','5d3c3e','3a2428','1f1418'),claw=('efe2c8','c7b594','85735f','4b3d39'),teal_glass=('c9fff2','5cc9c0','2b8a8c','174a54'),horn=('f3e6c4','d8c296','9c8364','5b4a46'))
def pick(n,*rules): # later rules win
    o=np.zeros(n,int)
    for m,i in rules: o[m]=i
    return o
def el(q,c,r,sym=True): # inside an egg, on both sides
    x=(ab(q[:,0]) if sym else q[:,0])-c[0]; return (x/r[0])**2+((q[:,1]-c[1])/r[1])**2+((q[:,2]-c[2])/r[2])**2<1
def ferret_head(q):
    x,y,z=ab(q[:,0]),q[:,1],q[:,2]; cheek=(z<.02-.25*(y+.1))&(y<.16)|(y<-.36)|(z<-.16); brow=el(q,(.13,-.30,.20),(.10,.12,.055)); mask=el(q,(.16,-.28,.055),(.155,.17,.105))|((x<.06)&(y>-.41)&(y<-.2)&(z>-.0)&(z<.13)); tip=(x<.075)&(y<-.36)&(z>-.06)
    return pick(len(q),(cheek,1),(mask,2),(brow&~(x<.05),1),(tip,0))
def ferret_body(q):
    x,y,z=ab(q[:,0]),q[:,1],q[:,2]; return pick(len(q),((z<.5)&(x<.22)&(y<.55),1),((z<.34)&((y<-.2)|(y>.35)),2),(y>1.22,2),((y<-.5)&(z>.42)&(x<.17),1))
def arm_skin(q): return pick(len(q),(q[:,2]<.18,1))
def arm_shell(q):
    y,z=q[:,1],q[:,2]; f=((y+.12*(z-.7))*7.5+50)%1; x=q[:,0]; return pick(len(q),((ab(f-.5)<.085)&(y>-.42),1))
def arm_head(q): x,y,z=ab(q[:,0]),q[:,1],q[:,2]; return pick(len(q),((z>.10+.15*(y+.2))&(x<.2),1))
def skunk_body(q):
    x,y,z=ab(q[:,0]),q[:,1],q[:,2]; return pick(len(q),((z>.80)&(x>.05)&(x<.22)&(y>-.5),1),((y<-.45)&(z>.38)&(x<.17)&(z<1.0),1))
def skunk_tail(q): x,y,z=ab(q[:,0]),q[:,1],q[:,2]; return pick(len(q),((x<.15+.03*np.sin(z*9))&((y<1.22)|(z>1.9)),1),((z>2.1)&(x<.2),1),((x<.11)&(y>1.3),1))
def skunk_head(q): x,y,z=ab(q[:,0]),q[:,1],q[:,2]; return pick(len(q),((x<.055+.10*np.clip(y+.38,0,.5))&(y>-.40)&(z>0),1))
def gor_body(q): x,y,z=ab(q[:,0]),q[:,1],q[:,2]; return pick(len(q),((y>-.12)&(z>.80)&(x<.46),1),((y<-.56)&(x<.40)&(z>.98)&(z<1.36),2))
def gor_head(q):
    x,y,z=ab(q[:,0]),q[:,1],q[:,2]; return pick(len(q),((y<-.15)&(z<.15)&(x<.215)&(x<.30+.3*z),1))
def eagle_body(q): return pick(len(q))
def otter_body(q): x,y,z=ab(q[:,0]),q[:,1],q[:,2]; return pick(len(q),((y<-.16)&(x<.20)&(z>.16)&(z<1.2),1))
def otter_head(q):
    x,y,z=ab(q[:,0]),q[:,1],q[:,2]; return pick(len(q),((z<-.02-.20*(y+.1))&(y<.12),1),((y<-.33)&(z<.03),1))
back=lambda q:np.stack([q[:,0]*.3,np.where(q[:,2]<.35,.15,1.),np.where(q[:,2]<.35,-1,-.45)],-1)
hd=lambda q:np.stack([q[:,0]*.9,np.ones(len(q)),-.55+.2*q[:,2]],-1)
down=lambda q:np.stack([q[:,0]*.5,.25+0*q[:,0],-1+0*q[:,0]],-1)
along=lambda q:np.stack([q[:,0]*2.,1+0*q[:,0],0*q[:,0]],-1)
def tail(q): # up and over
    y,z=q[:,1],q[:,2]; d=np.stack([q[:,0]*1.2,np.where(z<1.,.8,np.where(z<1.7,.1,-1.)),np.where(z<1.7,1.,.1)],-1); return d
COAT=dict( # kind: colours, where, hair length, way of the hair
 ferret_head=(('fbrown','fcream','fmask'),ferret_head,1.,hd),ferret_body=(('fbrown','fcream','fdark'),ferret_body,1.,back),
 arm_skin=(('askin','agold'),arm_skin,.12,back),arm_head=(('askin','agold'),arm_head,.15,hd),arm_shell=(('aplate','agroove'),arm_shell,.05,lambda q:np.stack([q[:,0]*3,.0*q[:,0],-.3+0*q[:,0]],-1)),arm_plate=(('agold',),eagle_body,.1,back),
 skunk_body=(('sblack','swhite'),skunk_body,1.1,back),skunk_head=(('sblack','swhite'),skunk_head,1.,hd),skunk_tail=(('sblack','swhite'),skunk_tail,2.3,tail),
 gor_body=(('gblack','gsilver','gskin'),gor_body,1.15,down),gor_head=(('gblack','gskin'),gor_head,.8,lambda q:np.stack([q[:,0]*.9,1+0*q[:,0],-.3+1.2*q[:,2]],-1)),
 eagle_body=(('ebrown',),eagle_body,1.2,lambda q:np.stack([0*q[:,0],1+0*q[:,0],-.1+0*q[:,0]],-1)),eagle_head=(('ewhite',),eagle_body,1.9,hd),f_dark=(('edark',),eagle_body,.25,along),f_brown=(('ebrown',),eagle_body,.3,along),f_light=(('elight',),eagle_body,.3,along),f_white=(('ewhite',),eagle_body,.3,along),
 otter_body=(('obrown','ocream'),otter_body,.9,down),otter_head=(('obrown','ocream'),otter_head,.9,hd))
T.update(gskin_=T['gskin'],beak_=T['beak'],elight=('a87c56','80593c','54382a','2d1e1c'),arm_nose=('d99c8c','b5746a','7c4946','472a2c'),roll_dark=('4b6a38','3b5530','2a3d26','1a2719'),flame=('fff6c0','ffc94a','e88a24','8a4a1a'))

import classic as _K
def _way(q): x,y,z=q[:,0],q[:,1],q[:,2]; lo=z<.42; return np.stack([x*.5,np.where(lo,.2,1.),np.where(lo,-1,-.4)],-1)
def _way_g(q): return np.stack([q[:,0]*.5,.35+0*q[:,0],-1+0*q[:,0]],-1)
def _way_s(q): y,z=q[:,1],q[:,2]; w=_way(q); tl=(y>.66)&(z>.55); w[tl]=np.stack([q[tl,0]*.8,np.where(z[tl]<1.1,.5,.0),1+0*y[tl]],-1); return w
for _n,_l,_w in(('ferret',.55,_way),('armadillo',.06,_way),('skunk',.75,_way_s),('gorilla',.6,_way_g),('eagle',.55,lambda q:np.stack([q[:,0]*.6,1+0*q[:,0],-.2+0*q[:,0]],-1))): COAT['classic_'+_n]=(tuple(_K.COLS),_K.where(_n),_l,_w)
T['lens2']=('c9fff2','5cc9c0','2b8a8c','174a54')
