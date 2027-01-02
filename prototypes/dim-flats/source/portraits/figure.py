import sys,math; from rig import *; from clay import *; import rig
M=Matrix
def head_at(parts,loc,rot,s=1.): # everything of a head is made around 0,0,0 and then put on the neck
    X=M.Translation(loc)@Euler([math.radians(a) for a in rot]).to_matrix().to_4x4()@M.Diagonal((s,s,s,1)); bpy.context.view_layer.update()
    for o in parts: o.matrix_world=X@o.matrix_world
class Since: # the parts made in a with block
    def __enter__(s): s.n=len(PARTS); return s
    def __exit__(s,*a): s.o=[p['o'] for p in PARTS[s.n:]]
def eye(h,c,d,r,out=.35,kind='eye_amber',flat=.75,look=(0,-1,0),m=True): # eyes sit on the surface of head h
    for g in(1,-1) if m else(1,):
        p,n=onto(h,c if not m else(c[0]*g,c[1],c[2]),(d[0]*g,d[1],d[2])); q=Vector(n).to_track_quat('Z','Y').to_matrix().to_4x4(); bpy.context.view_layer.update()
        o=ball(r,(0,0,0),kind,scale=(1,1,flat),line=1.); l=Vector(look)*.35+Vector(n)*.75; l.z+=.05; loc=q.to_3x3().inverted()@l.normalized(); o.matrix_world=M.Translation(Vector(p)-Vector(n)*r*flat*(1-out)*1.)@q; PARTS[-1]['look']=list(loc)
        yield o,Vector(p),Vector(n)
def goggles(h,z,r,gap,tilt,strapc,strapn,lift=.03,w=.075,d=1): # brass goggles pushed up on the forehead
    strap(h,strapc,strapn,w,.022,'leather',line=.8)
    for g in(1,-1):
        p,n=onto(h,(0,0,0),(g*gap,-d,z)); a=(Vector(n)*.6+Vector((g*.22,-.75,tilt))).normalized(); q=a.to_track_quat('Z','Y').to_matrix().to_4x4(); X=M.Translation(Vector(p)+a*lift)@q
        with Since() as s: cyl(r*1.18,r*.9,(0,0,-r*.35),'leather',bevel=.01); ring(r,r*.24,(0,0,r*.2),'brass'); ball(r*.92,(0,0,r*.2),'glass',scale=(1,1,.3),line=.6)
        bpy.context.view_layer.update()
        for o in s.o: o.matrix_world=X@o.matrix_world
def paws(x,y,s=1.,kind='claw',n=4,z=.05): # claws at the tip of a paw
    for i in range(n): a=(i-(n-1)/2)*.05*s; cyl(.018*s,.08*s,(x+a,y+abs(a)*.5,z*s),kind,rot=(68,0,0),r2=.004,bevel=0,v=12,line=.4)
def scarf(c,R,r,kind,tilt=-12,bib=.3,drop=.34,tails=None,ry=1.,seed=0): # a neckerchief with folds
    s=Clay(.05); N=14
    for i in range(N):
        a0,a1=[2*math.pi*j/N for j in(i,i+1)]; f=lambda a:(R*math.sin(a),-R*ry*math.cos(a),.06*R*math.sin(2*a+seed)); w=lambda a:r*(1+.28*max(0,math.cos(a))); s.c(f(a0),f(a1),w(a0),w(a1),.03)
    if bib: s.e((0,-R*ry-.01,-drop*.42),(bib,r*.66,drop*.60),rot=(-8,0,0),k=.07); s.c((0,-R*ry-.02,-drop*.5),(0,-R*ry+.02,-drop*1.15),r*.55,.025,.08)
    s.bump=lambda P:.011*np.sin(34*(P[...,2]+.42*np.abs(P[...,0])-.10*np.cos(3*np.arctan2(P[...,0],-P[...,1]))))
    o=[s.mesh(kind,.011)]
    for t in tails or[]: k=Clay(.03).chain(t,[.05]+[.085]*(len(t)-2)+[.035]); k.bump=lambda P:.008*np.sin(40*P[...,0]+20*P[...,2]); o.append(k.mesh(kind,.011))
    head_at(o,c,(tilt,0,0)); return o
# --- the animals
def ears(c,r,rot,kind,d=.055): # an ear with a hollow in front
    for g in(1,-1): Clay(.03).e((g*c[0],c[1],c[2]),r,rot=(rot[0],g*rot[1],g*rot[2])).e((g*c[0]*1.02,c[1]-d,c[2]),(r[0]*.70,r[1]*.9,r[2]*.72),rot=(rot[0],g*rot[1],g*rot[2]),k=.02,sub=True).mesh(kind,.01)
def quad(b,w=1.,leg=1.,x=.18,fy=-.5,by=.70): # four legs in a calm step
    for g,d in((1,-.10),(-1,.07)):
        b.chain([(g*x,fy+.02,.50),(g*(x+.02),fy+d*.5,.28),(g*(x+.02),fy+d,.10)],[.15*w,.11*w,.09*w],.07); b.e((g*(x+.02),fy+d-.065,.068),(.11*w,.15*w,.08),k=.04)
        b.e((g*(x+.01),by-d*.3,.44),(.17*w,.25*w,.27),k=.08); b.chain([(g*(x+.04),by+.10-d,.32),(g*(x+.04),by+.18-d,.20),(g*(x+.04),by+.10-d,.08)],[.12*w,.09*w,.08*w],.05); b.e((g*(x+.04),by+.02-d,.064),(.105*w,.17*w,.075),k=.04)
        paws(g*(x+.02),fy+d-.20*w,w); paws(g*(x+.04),by+.02-d-.16*w,w)
def ferret():
    b=Clay(.1); b.chain([(0,-.52,.64),(0,.08,.74),(0,.72,.62)],[.29,.255,.31]); b.c((0,-.55,.72),(0,-.86,1.2),.25,.21); quad(b)
    b.chain([(0,.92,.66),(0,1.22,.60),(0,1.55,.70),(0,1.84,.94)],[.13,.165,.16,.03],.08); b.mesh('ferret_body')
    with Since() as H:
        h=Clay(.07).e((0,.06,.01),(.335,.37,.30)).e((.17,-.07,-.10),(.20,.23,.18),m=True).e((0,-.31,-.085),(.155,.20,.12),k=.09).e((0,-.27,-.16),(.12,.17,.085),k=.05).e((.085,-.42,-.10),(.08,.09,.07),k=.03,m=True); h.mesh('ferret_head',.011)
        ears((.27,.13,.27),(.145,.07,.16),(0,22,-4),'ear_f'); ball(.072,(0,-.505,-.035),'nose',scale=(1,.72,.72)); list(eye(h,(.15,0,.03),(.10,-1,.03),.10)); goggles(h,1.25,.11,.52,.55,(0,0,.17),(0,.42,1))
    head_at(H.o,(0,-1.02,1.50),(-9,0,0),1.2)
    scarf((0,-.80,1.05),.31,.115,'red',tilt=26,bib=.25,drop=.44,tails=[[(0.05,.27,.02),(.16,.42,.02),(.24,.62,-.10)],[(0,.29,.0),(.02,.48,-.05),(-.06,.68,-.14)]])
    strap(b,(0,.02,.72),(0,1,.18),.085,.022,'leather'); box((.36,.34,.2),(0,.14,1.04),'leather',rot=(-4,0,0),bevel=.05); box((.39,.24,.06),(0,.08,1.15),'canvas',rot=(-4,0,0),bevel=.025); box((.07,.05,.07),(0,-.05,1.08),'brass',bevel=.015,line=.6)
def armadillo():
    b=Clay(.09); b.chain([(0,-.5,.60),(0,.6,.58)],[.33,.36]); b.c((0,-.55,.68),(0,-.84,1.0),.25,.19); quad(b,1.12,x=.22,fy=-.46,by=.60); b.mesh('arm_skin')
    s=Clay(.06).e((0,.18,.74),(.53,.86,.50)).e((0,.62,.70),(.50,.48,.47)); s.e((0,.2,.12),(.9,1.5,.36),k=.03,sub=True); s.bump=lambda P:-.016*np.clip(1-np.abs(((P[...,1]+.12*(P[...,2]-.7))*7.5+50)%1-.5)*7,0,1)*(P[...,1]>-.42); s.mesh('arm_shell',.0125)
    Clay(.05).e((.40,-.50,.66),(.16,.24,.27),rot=(0,-14,0),m=True).mesh('arm_plate')
    t=Clay(.05).chain([(0,1.0,.58),(0,1.3,.40),(0,1.62,.28),(0,1.95,.30)],[.17,.12,.075,.02]); t.bump=lambda P:-.012*np.clip(1-np.abs((P[...,1]*11)%1-.5)*5,0,1); t.mesh('arm_shell')
    with Since() as H:
        h=Clay(.08).e((0,.06,.03),(.25,.31,.25)).e((.10,-.06,-.07),(.16,.22,.15),m=True).c((0,-.12,-.02),(0,-.60,-.17),.17,.085).e((0,-.20,.13),(.17,.13,.08)); h.mesh('arm_head',.011); ears((.17,.16,.42),(.115,.055,.26),(-8,16,-2),'ear_a',.045)
        ball(.07,(0,-.685,-.165),'arm_nose',scale=(1,.6,.75)); list(eye(h,(.12,0,.04),(.16,-1,.02),.085,out=.42))
    head_at(H.o,(0,-.96,1.38),(-6,0,0),1.24)
    scarf((0,-.76,.98),.30,.11,'red',tilt=26,bib=.25,drop=.46,tails=[[(0.05,.25,.02),(.2,.36,.03),(.34,.46,-.06)]])
    r=cyl(.20,.92,(0,.02,1.38),'roll',rot=(0,90,0),bevel=.03)
    for g in(1,-1): ring(.135,.018,(g*.462,.02,1.38),'roll_dark',rot=(0,90,0),line=.4); ring(.07,.018,(g*.462,.02,1.38),'roll_dark',rot=(0,90,0),line=.4); cyl(.208,.07,(g*.27,.02,1.38),'leather',rot=(0,90,0),bevel=.01,line=.8); 
    for g in(1,-1): strap(s,(g*.27,.02,.8),(1,0,0),.07,.02,'leather',arc=(0,2*math.pi))
def skunk():
    b=Clay(.1); b.chain([(0,-.50,.64),(0,.1,.72),(0,.64,.66)],[.31,.30,.34]); b.c((0,-.55,.72),(0,-.82,1.08),.26,.21); quad(b,1.04); b.mesh('skunk_body')
    t=Clay(.09).chain([(0,.86,.72),(0,1.16,.86),(0,1.32,1.25),(0,1.22,1.72),(0,.98,2.02),(0,.72,2.02)],[.12,.22,.29,.32,.28,.12]); t.mesh('skunk_tail')
    with Since() as H:
        h=Clay(.07).e((0,.06,.01),(.32,.36,.29)).e((.15,-.08,-.10),(.19,.23,.17),m=True).e((0,-.33,-.09),(.14,.22,.115),k=.09).e((.07,-.46,-.11),(.075,.09,.07),k=.03,m=True); h.mesh('skunk_head',.011)
        ears((.25,.12,.26),(.12,.06,.135),(0,22,-4),'ear_s'); ball(.07,(0,-.56,-.045),'nose',scale=(1,.72,.72)); list(eye(h,(.145,0,.03),(.10,-1,.02),.092,out=.4))
    head_at(H.o,(0,-1.0,1.47),(-9,0,0),1.2)
    scarf((0,-.79,1.03),.31,.115,'teal',tilt=26,bib=.25,drop=.44,tails=[[(0.05,.27,.02),(.18,.40,.03),(.30,.52,-.06)]])
    strap(b,(0,.08,.72),(0,1,.1),.085,.022,'leather')
    for g in(1,-1):
        with Since() as s: cyl(.125,.46,(0,0,0),'gold',bevel=.0,v=64); ball(.125,(0,0,.23),'gold',scale=(1,1,.8)); ball(.125,(0,0,-.23),'gold',scale=(1,1,.5)); cyl(.045,.09,(0,0,.36),'brass',bevel=.01); cyl(.065,.035,(0,0,.42),'steel',bevel=.01); cyl(.135,.06,(0,0,-.08),'black',bevel=.01,line=.7); cyl(.135,.05,(0,0,.16),'black',bevel=.01,line=.7)
        head_at(s.o,(g*.145,.14,1.12),(76,0,0),1.05)
def gorilla():
    b=Clay(.14); b.chain([(0,.62,.72),(0,.10,1.02),(0,-.34,1.30)],[.40,.46,.47]); b.e((.30,-.38,1.34),(.34,.34,.32),m=True); b.e((0,.20,1.12),(.46,.42,.36)); b.e((.19,-.66,1.16),(.25,.16,.21),k=.07,m=True)
    for g,d in((1,-.10),(-1,.10)):
        b.chain([(g*.56,-.40,1.28),(g*.76,-.50+d*.4,.80),(g*.64,-.74+d,.20)],[.27,.215,.165],.09); b.e((g*.70,-.60+d*.6,.56),(.205,.215,.30),k=.09)
        b.chain([(g*.28,.66,.62),(g*.46,.42-d,.44),(g*.42,.62-d,.16)],[.30,.21,.145],.1)
    tor=Clay(.14); tor.p=list(b.p[:7]); b.mesh('gor_body',.017)
    for g,d in((1,-.10),(-1,.10)):
        f=Clay(.03).e((g*.63,-.78+d,.11),(.155,.15,.11)); [f.e((g*.63+(i-1.5)*.075,-.90+d,.075),(.045,.085,.07),k=.012) for i in range(4)]; f.mesh('gskin_',.012); Clay(.03).e((g*.42,.50-d,.07),(.14,.25,.075)).e((g*.30,.40-d,.07),(.05,.11,.055)).mesh('gskin_',.012)
        strap(b,(g*.655,-.70+d*.85,.34),(g*.1,.25,1),.14,.02,'leather',reach=.5)
    with Since() as H:
        h=Clay(.08).e((0,.08,.08),(.28,.33,.28)).e((0,.16,.25),(.16,.24,.17)).e((.14,-.02,-.10),(.19,.24,.19),m=True).e((0,-.29,-.17),(.205,.18,.165)).e((0,-.235,.10),(.24,.085,.05),k=.04).e((0,-.37,-.05),(.095,.09,.07),k=.03); h.mesh('gor_head',.011)
        for g in(1,-1): Clay(.02).e((g*.30,.06,.02),(.05,.075,.10)).mesh('gskin_',.011); ball(.030,(g*.046,-.455,-.062),'black',scale=(1.1,.6,.8),line=.3)
        list(eye(h,(.115,0,.03),(.06,-1,.0),.066,out=.62,kind='eye_brown')); strap(h,(0,0,.235),(0,.20,1),.10,.022,'red',line=1.)
        m=Clay(.01).chain([(-.14,-.405,-.225),(-.08,-.452,-.212),(0,-.468,-.208),(.08,-.452,-.212),(.14,-.405,-.225)],[.011]*5); m.mesh('black',.008,line=.3)
        for k in([(0.02,.36,.15),(.16,.50,.18),(.34,.56,.08)],[(0,.36,.14),(.10,.54,.06),(.22,.64,-.10)]): Clay(.02).chain(k,[.04,.065,.03]).mesh('red',.011)
        ball(.06,(.01,.385,.15),'red')
    head_at(H.o,(0,-.74,1.74),(-13,0,0),1.34)
    strap(tor,(0,-.10,1.2),(.55,1,-.15),.11,.03,'leather',reach=1.1); strap(tor,(0,-.14,1.2),(-.55,1,-.15),.11,.03,'leather',reach=1.1); p,n=onto(b,(0,-.3,1.2),(.02,-1,-.3)); ring(.075,.018,tuple(p+n*.03),'brass',rot=(66,0,0))
    with Since() as s:
        Clay(.06).e((0,.52,1.50),(.33,.22,.30)).e((0,.66,1.42),(.24,.18,.20)).mesh('canvas'); box((.56,.34,.1),(0,.50,1.76),'canvas',rot=(-18,0,0),bevel=.05); cyl(.10,.66,(0,.46,1.90),'roll',rot=(0,90,0),bevel=.03)
        for g in(1,-1): box((.055,.05,.36),(g*.14,.845,1.50),'leather',rot=(-12,0,0),bevel=.01,line=.7); box((.07,.04,.07),(g*.14,.875,1.42),'brass',bevel=.012,line=.6); cyl(.107,.05,(g*.2,.46,1.90),'leather',rot=(0,90,0),bevel=.01,line=.7)
    head_at(s.o,(0,-.02,-.10),(0,0,0),1.)
def feather(a,b,w,kind,up=(0,0,1),t=.022,line=.7):
    a,b=Vector(a),Vector(b); y=(b-a); L=y.length; y.normalize(); x=y.cross(Vector(up)).normalized(); z=x.cross(y); o=ball(1,(0,0,0),kind,scale=(w,L/2,t),line=line); R=Matrix((x,y,z)).transposed().to_4x4(); bpy.context.view_layer.update(); o.matrix_world=M.Translation((a+b)/2)@R; return o
def eagle(flap=.34):
  with Since() as ALL:
    b=Clay(.1).chain([(0,-.42,.98),(0,.05,.95),(0,.52,.92)],[.27,.31,.20]); b.c((0,-.45,1.02),(0,-.70,1.22),.24,.19); b.mesh('eagle_body')
    for g in(1,-1):
        W=lambda x,y,z=0:(g*x,y,1.06+z+flap*x*x*.55)
        arm=Clay(.07).chain([W(.16,-.25),W(.58,-.40),W(1.02,-.46),W(1.30,-.40)],[.15,.12,.085,.05]); arm.mesh('eagle_body')
        for i in range(7): f=i/6; A=math.radians(6+84*f); L=.90-.12*abs(f-.35); r=W(1.24-.26*f,-.38+.02*f,-.012*i); e=(r[0]+g*math.cos(A)*L,r[1]+math.sin(A)*L,r[2]+flap*.35*math.cos(A)); feather(r,e,.10,'f_dark')
        for i in range(7): f=i/6; r=W(.96-.72*f,-.36+.06*f,-.02-.004*i); feather(r,(r[0]-g*.02*i+g*.06,r[1]+.74-.04*i,r[2]-.05),.105,'f_dark')
        for i in range(8): f=i/7; r=W(1.18-.92*f,-.42+.06*f,.03); feather(r,(r[0]+g*(.10-.08*f),r[1]+.36,r[2]-.01),.088,'f_brown')
        for i in range(7): f=i/6; r=W(1.10-.84*f,-.46+.06*f,.065); feather(r,(r[0]+g*.05,r[1]+.22,r[2]+.01),.085,'f_light')
        Clay(.04).chain([(g*.13,.30,.72),(g*.14,.42,.60),(g*.14,.40,.50)],[.10,.05,.035]).mesh('beak_'); [cyl(.026,.16,(g*.14+(i-1)*.055,.30,.48),'black',rot=(60,0,(i-1)*-14),r2=.004,bevel=0,v=12,line=.5) for i in range(3)]
    for i in(-2,2,-1,1,0): a=i*.23; feather((i*.05,.50,.94-.008*abs(i)),(math.sin(a)*.62,.50+math.cos(a)*.66,.90-.02*abs(i)),.095,'f_white')
    with Since() as H:
        h=Clay(.07).e((0,.05,.02),(.27,.32,.27)).e((0,-.12,-.02),(.21,.22,.19)).e((.10,-.20,.115),(.11,.15,.045),rot=(0,20,0),k=.06,m=True).c((0,.04,-.1),(0,.16,-.24),.21,.2); h.mesh('eagle_head',.011)
        k=Clay(.035).e((0,-.32,-.01),(.095,.15,.10)).chain([(0,-.34,.005),(0,-.50,-.005),(0,-.585,-.09),(0,-.59,-.215)],[.088,.072,.048,.008]).e((0,-.36,-.10),(.07,.17,.035)); k.mesh('beak_',.01); ball(.02,(.055,-.47,.05),'black',scale=(.6,1,.6),line=.3); ball(.02,(-.055,-.47,.05),'black',scale=(.6,1,.6),line=.3)
        list(eye(h,(.13,0,.0),(.36,-1,.0),.098,out=.56)); goggles(h,1.6,.105,.60,.6,(0,.02,.17),(0,.42,1))
    head_at(H.o,(0,-.84,1.56),(-4,0,0),1.34)
    scarf((0,-.66,1.20),.33,.12,'purple',tilt=22,bib=.22,drop=.40,tails=[[(0.03,.25,.03),(.14,.42,.10),(.22,.66,.08)],[(0,.25,.03),(-.03,.46,.08),(-.10,.72,.02)]])
  head_at(ALL.o,(0,0,.25),(9,0,0),1.)
def otter(who='elder'):
    pup=who=='pup'; b=Clay(.1).chain([(0,.06,.34),(0,.02,.72),(0,-.05,1.06)],[.36,.31,.23]); b.e((0,-.10,.42),(.30,.30,.34)); 
    for g in(1,-1): b.chain([(g*.25,-.05,.96),(g*.37,-.20,.72),(g*.20,-.38,.66)],[.115,.095,.075],.05); b.e((g*.17,-.41,.67),(.08,.085,.065),k=.03); b.e((g*.21,-.24,.07),(.13,.23,.075),k=.05)
    b.chain([(0,.34,.22),(0,.72,.13),(0,1.12,.11),(0,1.42,.14)],[.20,.145,.09,.03]); b.mesh('otter_body')
    with Since() as H:
        h=Clay(.08).e((0,.06,-.005),(.335,.36,.245)).e((.17,-.10,-.10),(.20,.23,.16),m=True).e((0,-.28,-.08),(.18,.18,.12),k=.09).e((.09,-.37,-.11),(.10,.10,.08),k=.03,m=True); h.mesh('otter_head',.011)
        ears((.315,.10,.115),(.095,.05,.10),(0,30,-4),'ear_o'); ball(.085,(0,-.465,-.01),'nose',scale=(1,.6,.68)); list(eye(h,(.15,0,.05),(.11,-1,.02),.115 if pup else .098,out=.42,kind='eye_round'))
        if who=='miller':
            k=Clay(.05).e((0,.10,.11),(.365,.385,.29)).e((0,.05,-.20),(.7,.9,.30),rot=(-14,0,0),k=.03,sub=True); k.mesh('cap',.011); strap(k,(0,.08,.16),(0,.24,1),.13,.03,'cap')
    head_at(H.o,(0,-.12,1.40),(-9,0,0),1.34 if pup else 1.22)
    if who in('elder','pup'): scarf((0,-.06,1.10),.29,.125,'green',tilt=6,bib=0,tails=[[(.12,-.28,-.04),(.16,-.36,-.26),(.15,-.34,-.52)]] if who=='elder' else [[(.05,.25,.02),(.18,.42,0),(.26,.60,-.12)]])
    if who=='scout':
        k=Clay(.08).chain([(0,.05,.52),(0,.0,.95),(0,-.04,1.12)],[.43,.345,.28]); k.e((0,-.52,.55),(.15,.40,.62),k=.05,sub=True); k.e((0,.0,.02),(.8,.8,.24),k=.03,sub=True); k.bump=lambda P:.014*np.sin(9*np.arctan2(P[...,0],-P[...,1]))*np.clip(1.1-P[...,2],0,1); k.mesh('hood'); scarf((0,-.03,1.12),.30,.12,'hood',tilt=4,bib=0,tails=[[(0,.26,.04),(0,.42,-.03),(0,.46,-.22)]]); box((.20,.05,.07),(0,-.36,.98),'leather',bevel=.02,rot=(-14,0,0)); box((.07,.06,.085),(.05,-.37,.98),'brass',bevel=.015,rot=(-14,0,0),line=.7)
        with Since() as s: cyl(.105,.03,(0,0,-.13),'brass',bevel=.008); cyl(.08,.22,(0,0,0),'flame',bevel=.0,line=.6); cyl(.115,.07,(0,0,.14),'brass',r2=.05,bevel=.008); ring(.06,.012,(0,0,.22),'brass',rot=(90,0,0),line=.5); [cyl(.010,.25,(.095*math.cos(a),.095*math.sin(a),0),'brass',bevel=0,line=.4) for a in(.8,2.4,3.9,5.5)]
        head_at(s.o,(.20,-.50,.50),(0,0,0),1.15)
    if who=='miller':
        sh=Clay(.08).chain([(0,.05,.66),(0,.0,.95),(0,-.04,1.08)],[.35,.30,.235]).chain([(.25,-.05,.98),(.36,-.17,.78)],[.14,.125],m=False).chain([(-.25,-.05,.98),(-.36,-.17,.78)],[.14,.125]); sh.mesh('cloth'); ap=Clay(.05).chain([(0,.03,.36),(0,-.02,.86)],[.385,.33]).e((0,-.11,.42),(.345,.345,.36)); ap.e((0,.42,.6),(.9,.48,.9),k=.03,sub=True); ap.mesh('apron')
        for g in(1,-1): strap(sh,(g*.17,-.02,.9),(1,0,g*-.12),.075,.022,'leather',arc=(0,2*math.pi)); p,n=onto(sh,(g*.17,-.0,.86),(0,-1,.1)); box((.085,.04,.085),tuple(p+n*.03),'brass',bevel=.015,line=.7)
SHAPES=dict(ferret=ferret,armadillo=armadillo,skunk=skunk,gorilla=gorilla,eagle=eagle,elder=lambda:otter('elder'),pup=lambda:otter('pup'),miller=lambda:otter('miller'),scout=lambda:otter('scout'))
def classic(n,t=None): # an animal with the body of the older figure
    import classic as K; from skimage.measure import marching_cubes as mc
    m=K.get(n,t); W=(-40,40),(-42,42),(-2,62)
    def mesh(f,kind,h,line=1.,**kw):
        g=[np.arange(a,b,1.6) for a,b in W]; G=np.stack(np.meshgrid(*g,indexing='ij'),-1); D=f(G.reshape(-1,3)).reshape(G.shape[:3]); w=np.argwhere(D<1.5)
        if not len(w): return
        lo=[g[i][w[:,i].min()]-1.8 for i in range(3)]; hi=[g[i][w[:,i].max()]+1.8 for i in range(3)]; g=[np.arange(a,b,h) for a,b in zip(lo,hi)]; G=np.stack(np.meshgrid(*g,indexing='ij'),-1); D=np.concatenate([f(x.reshape(-1,3)).reshape(x.shape[:3]) for x in np.array_split(G,max(1,len(g[0])//24))]); v,F,_,_=mc(D,0.,spacing=(h,)*3); return raw(K.new(v+np.array(lo)),F[:,::-1],kind,line=line,t=t,**kw)
    B=[K.one(p[1],p[2]) for p in m.parts if p[0] in K.BODY]
    def body(P):
        d=B[0](P)
        for f in B[1:]: d=K.px.smin(d,f(P),.9)
        return d
    mesh(body,'classic_'+n,.30)
    name=dict(olive='canvas',lens='lens2',teal2='purple',steel='steel',dark='black',beak='beak',nose='nose')
    for mat,fs,k in m.parts:
        if mat not in K.BODY: mesh(K.one(fs,k),name.get(mat,mat),.24,.8)
    at,nn,r=m.eye
    for s in(1,-1):
        d=np.array([nn[0],nn[1]*s,nn[2]]); d/=np.linalg.norm(d); a=np.array([at[0],at[1]*s,at[2]]); rr=np.linspace(-4,6,400); c=a[None]-d*4; X=a+d*rr[:,None]; f=K.one([body],0)(X); a=X[np.argmax(f>0)] # on the skin
        p=K.new(a[None])[0]; w=K.new(d[None]*K.U)[0]; q=Vector(w).to_track_quat('Z','Y').to_matrix().to_4x4(); bpy.context.view_layer.update(); R=r/K.U; o=ball(R,(0,0,0),'eye_cg' if n=='gorilla' else 'eye_c',scale=(1,1,.7)); l=(Vector(w)*.62+Vector((0,-.50,.24))).normalized(); o.matrix_world=M.Translation(Vector(p)-Vector(w)*R*.22)@q; PARTS[-1].update(look=list(q.to_3x3().inverted()@l),inn=list(q.to_3x3().inverted()@Vector((-s,0,0))))
for _n in('ferret','armadillo','skunk','gorilla','eagle'): SHAPES['c-'+_n]=(lambda n:lambda:classic(n,0. if n=='eagle' else None))(_n)
if __name__=='__main__':
    size=int(sys.argv[1])
    for a in sys.argv[2:]:
        n,yaw=a.split('@'); reset(); SHAPES[n](); shoot(f'{n}@{yaw}',yaw=float(yaw),pitch=30 if n[:2]=='c-' else 27,roll=0,size=size,lens=170,fit=1.12,samples=10,sun=(-.5,-.75,1.05))
