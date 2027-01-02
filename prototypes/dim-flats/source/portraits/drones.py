import sys; from rig import *
# The front of every drone is -Y, up is Z. Units: the body is about 1 in radius.
def antenna(x,y,z,lean,h=.9,tip='glow_o',r=.045):
    a=cyl(.13,.12,(x,y,z),'steel',bevel=.03); b=cyl(r,h,(x,y,z+h/2),'steel',bevel=0,r2=r*.8); c=ring(r*1.5,.025,(x,y,z+h*.55),'brass',line=.6); d=ball(.125,(x,y,z+h+.06),tip); e=cyl(.085,.07,(x,y,z+h-.06),'dark',bevel=.02,line=.7); group([a,b,c,d,e],rot=lean,pivot=(x,y,z)); return [a,b,c,d,e]
def eye(R,loc,rot=(0,0,0),lens='lens',body='steel',deep=.3,bolts=8):
    L=[]; L+=[cyl(R*1.28,deep,(0,0,0),body,bevel=.05)]; L+=[ring(R*1.16,R*.13,(0,0,deep/2),'brass')]; L+=[cyl(R*1.06,.06,(0,0,deep/2+.03),'dark',bevel=.0)]; L+=[ring(R*.9,R*.09,(0,0,deep/2+.05),'dark',line=.7)]; L+=[ball(R*.86,(0,0,deep/2-R*.12),lens,scale=(1,1,.42))]
    L+=[cyl(R*.075,.05,(math.cos(a)*R*1.16,math.sin(a)*R*1.16,deep/2+R*.12),'bolt',bevel=.01,v=6,line=.6) for a in [(i+.5)*2*math.pi/bolts for i in range(bolts)]]
    group(L,rot=(90,0,0)); group(L,rot=rot,loc=loc); return L
def beam(g=1): # g: which side the lid hangs down on
    hull=ball(1,(0,0,0),'rust',scale=(1,1,.86)); cap=ball(1.07,(0,.02,.06),'olive',scale=(1,1,.88)); t=box((4,4,2),(0,0,-.86),'x'); cut(cap,'DIFFERENCE',t)
    ring(1.055,.065,(0,.02,.14),'olive2',line=.9)
    for a in(0,1): # seams of the cap
        r=ring(1.0,.018,(0,.02,.08),'dark',rot=(90,0,[0,90][a]),line=.3); r.scale=(1.072,.942,1)
    eye(.5,(0,-.92,-.1),bolts=10,deep=.42)
    lid=ball(.74,(0,-.98,-.06),'olive',scale=(1,1,1)); t=ball(.66,(0,-.98,-.06),'x'); cut(lid,'DIFFERENCE',t); t=box((3,3,2),(0,-.98,-.06-.74),'x',rot=(14,12*g,0)); cut(lid,'DIFFERENCE',t); t=box((3,1,3),(0,-.98-.98,0),'x',rot=(-8,0,0)); cut(lid,'DIFFERENCE',t)
    b=box((1.08,.3,.13),(0,-1.28,.46),'olive2',rot=(-24,13*g,0),bevel=.04)
    for s in(-1,1):
        L=[box((.34,.5,.34),(s*1.02,.05,-.05),'steel',bevel=.07),box((.62,.86,.17),(s*1.42,.05,.02),'olive',rot=(0,s*16,0),bevel=.06),box((.5,.66,.05),(s*1.44,.05,.13),'olive2',rot=(0,s*16,0),bevel=.03,line=.7),cyl(.12,.3,(s*1.42,.3,-.18),'dark',bevel=.03)]
        L+=rivets([(s*1.3,-.24,.19),(s*1.62,-.24,.1),(s*1.3,.34,.19),(s*1.62,.34,.1)],.035)
    antenna(-.3,.15,.9,(6,-12,0),.95); 
    cyl(.55,.3,(0,0,-.86),'dark',bevel=.06,r2=.7); cyl(.42,.16,(0,0,-1.06),'glow_o',bevel=.04)
    rivets([(math.cos(a)*1.06,.02+math.sin(a)*1.06,.14) for a in [math.radians(x) for x in range(200,345,16)] if abs(math.cos(a))>.5],.05)
    tube([(-.55,-.72,-.42),(-.78,-1.02,-.72),(-.3,-1.2,-.86),(-.06,-1.0,-.68)],.06,'cable'); tube([(.7,-.62,-.4),(.88,-.9,-.72),(.45,-1.15,-.84),(.14,-1.02,-.68)],.05,'cable2')
    box((.34,.05,.2),(-.72,-.66,-.28),'hazard',rot=(6,0,-47),bevel=.02)
    return dict(yaw=33,pitch=9,roll=-4)

def ram():
    # a heavy head like a bull's: wide forehead, narrower jaw, a bumper for a muzzle
    hull=box((1.9,1.9,1.5),(0,.1,0),'olive',bevel=.2,seg=5); t=box((4,3,2),(0,-1.6,1.55),'x',rot=(33,0,0)); cut(hull,'DIFFERENCE',t)
    for s in(-1,1): t=box((1,4,3),(s*1.38,-.6,-.4),'x',rot=(0,s*-9,s*-13)); cut(hull,'DIFFERENCE',t)
    top=box((1.2,.95,.16),(0,.52,.78),'olive2',bevel=.06); ridge=box((.3,1.15,.14),(0,-.5,.6),'rust',rot=(33,0,0),bevel=.045); rivets([(0,-.5+.36*i,.68+.235*i) for i in(-1,0,1)],.05)
    brow=[box((.9,.36,.2),(s*.44,-.93,.37),'olive2',rot=(-18,s*-19,s*-8),bevel=.06) for s in(-1,1)]
    for s in(-1,1):
        L=[cyl(.225,.24,(0,0,0),'dark',rot=(90,0,0),bevel=.04),ring(.205,.045,(0,-.13,0),'brass',rot=(90,0,0),line=.8),ball(.17,(0,-.1,0),'eye',scale=(1,.6,1))]; group(L,loc=(s*.42,-.88,.1),rot=(0,0,s*-6))
        # horn: a steel socket and a curved, ringed horn
        cyl(.3,.34,(s*.98,-.1,.42),'steel',rot=(0,s*78,0),bevel=.05); ring(.29,.05,(s*1.12,-.1,.45),'brass',rot=(0,s*78,0))
        P=[(s*1.0,-.1,.43),(s*1.5,-.12,.42),(s*1.98,-.2,.56),(s*2.12,-.42,1.1),(s*1.78,-.62,1.62)]; tube(P,[.25,.25,.23,.15,.012],'bone',res=30,rings=1)
        L=[box((.1,.62,.5),(s*.985,.45,-.12),'steel',bevel=.03)]+rivets([(s*1.04,.24,.06),(s*1.04,.66,.06),(s*1.04,.24,-.3),(s*1.04,.66,-.3)],.04)
        cyl(.26,.42,(s*.62,.55,-.86),'dark',bevel=.05); cyl(.2,.1,(s*.62,.55,-1.09),'glow_o',bevel=.02)
    jaw=box((1.3,.5,.78),(0,-.98,-.42),'rust',bevel=.09)
    for z,w in((-.18,1.62),(-.43,1.7),(-.68,1.56)): b=box((w,.3,.2),(0,-1.28,z),'steel',bevel=.055)
    for s in(-1,1): box((.17,.16,.74),(s*.52,-1.46,-.43),'dark',bevel=.04); rivets([(s*.52,-1.55,-.18),(s*.52,-1.55,-.43),(s*.52,-1.55,-.68)],.045)
    ring(.2,.04,(0,-1.5,-.78),'brass',rot=(70,0,0))
    antenna(-.28,.75,.86,(-10,-8,0),.75,'glow_r')
    box((.02,.5,.2),(-.965,.55,.34),'hazard',bevel=.0); tube([(-.9,.9,-.3),(-1.16,.7,-.66),(-1.0,.1,-.86),(-.7,-.5,-.78)],.055,'cable')
    return dict(yaw=36,pitch=8,roll=-3)
def burst():
    hull=ball(1,(0,0,0),'shell'); low=ball(1.03,(0,0,0),'steel'); t=box((4,4,2),(0,0,.68),'x'); cut(low,'DIFFERENCE',t)
    b=cyl(1.07,.3,(0,0,-.16),'hazard',bevel=.03,n=22,v=128); b.parent=None
    for z in(.01,-.33): ring(1.035 if z>-.1 else 1.0,.045,(0,0,z),'dark',line=.8)
    dirs=[(0,0,1),(0,0,-1)]+[(math.cos(math.radians(a))*math.cos(math.radians(e)),math.sin(math.radians(a))*math.cos(math.radians(e)),math.sin(math.radians(e))) for e,aa in((40,(-150,-30,45,135)),(-38,(-90,-150,-30,45,135)),(-9,(180,0,90))) for a in aa]
    for d in dirs:
        q=Vector(d).to_track_quat('Z','Y'); e=[math.degrees(x) for x in q.to_euler()]; v=Vector(d); R=1.07 if abs(d[2]+.156)<.01 else 1.
        for o in(cyl(.27,.13,(0,0,R+.02),'dark',bevel=.03),ring(.24,.035,(0,0,R+.09),'brass',line=.7),cyl(.2,.68,(0,0,R+.42),'spike',bevel=0,r2=.012),cyl(.115,.05,(0,0,R+.47),'steel',bevel=.01,line=.5)): M=q.to_matrix().to_4x4(); bpy.context.view_layer.update(); o.matrix_world=M@o.matrix_world
    # the face: three lenses behind an armoured visor
    for x,z,r in((-.34,.3,.24),(.34,.3,.24),(0,.68,.12)):
        v=Vector((x,-math.sqrt(max(0,1-x*x-z*z)),z)); L=[cyl(r*1.3,.2,(0,0,0),'dark',bevel=.03),ring(r*1.2,r*.17,(0,0,.1),'brass',line=.8),ball(r,(0,0,.06),'eye',scale=(1,1,.55))]; q=(v*.45+Vector((0,-.55,.12))).to_track_quat('Z','Y').to_matrix().to_4x4(); bpy.context.view_layer.update()
        for o in L: o.matrix_world=Matrix.Translation(v*1.0)@q@o.matrix_world
    for s in(-1,1): box((.74,.42,.14),(s*.36,-1.02,.54),'olive',rot=(-26,s*-20,s*-14),bevel=.045)
    for a in range(-160,0,40): rivets([(math.cos(math.radians(a))*1.075,math.sin(math.radians(a))*1.075,.055)],.04)
    for a in(20,-75): r=ring(1.0,.014,(0,0,0),'dark',rot=(90,0,a),line=.3)
    return dict(yaw=30,pitch=10,roll=-7)
def beacon():
    hull=cyl(1.02,1.0,(0,0,-.2),'blue',bevel=.16,seg=5,v=128); cap=ball(1.16,(0,0,.22),'olive',scale=(1,1,.62)); t=box((4,4,2),(0,0,-.74),'x'); cut(cap,'DIFFERENCE',t)
    ring(1.13,.085,(0,0,.28),'brass'); ring(1.03,.05,(0,0,-.3),'dark',line=.8)
    b=cyl(1.06,.24,(0,0,-.56),'hazard',bevel=.03,n=20,v=128); ring(.98,.05,(0,0,-.72),'dark',line=.8)
    for a in(0,90): r=ring(1.0,.018,(0,0,.22),'dark',rot=(90,0,a),line=.3); r.scale=(1.163,.722,1)
    eye(.5,(0,-1.02,-.12),bolts=12,deep=.5,body='steel')
    hood=cyl(.78,.62,(0,-1.16,-.1),'olive',rot=(90,0,0),bevel=.03); t=cyl(.67,1.2,(0,-1.2,-.1),'x',rot=(90,0,0)); cut(hood,'DIFFERENCE',t); t=box((3,3,2),(0,-1.2,-.92),'x',rot=(0,0,0)); cut(hood,'DIFFERENCE',t); t=box((3,1,2),(0,-1.9,.2),'x',rot=(-24,0,0)); cut(hood,'DIFFERENCE',t)
    for i,y in enumerate((-.78,-.45,-.1,.25,.58)): h=.34+.12*math.sin((i+.6)/5*3.1); z=.22+1.16*.62*math.sqrt(max(0,1-(y/1.16)**2)); cyl(.135,h*1.5,(0,y,z+h*.62),'spike2',rot=((y)*-32,0,0),bevel=0,r2=.01); ring(.13,.03,(0,y,z+.03),'dark',rot=((y)*-45,0,0),line=.7)
    for s in(-1,1):
        box((.3,.5,.4),(s*1.12,.05,-.16),'steel',bevel=.06); box((.62,.92,.86),(s*1.52,.02,-.2),'blue',bevel=.09); box((.78,1.12,.24),(s*1.52,.02,.32),'olive',bevel=.07); box((.5,.05,.3),(s*1.52,-.46,-.42),'hazard',bevel=.015)
        L=[cyl(.19,.16,(0,0,0),'dark',rot=(90,0,0),bevel=.03),ring(.175,.04,(0,-.08,0),'brass',rot=(90,0,0),line=.7),ball(.15,(0,-.07,0),'glow_b',scale=(1,.55,1))]; group(L,loc=(s*1.52,-.47,-.03))
        rivets([(s*1.52+x,-.55,.32) for x in(-.3,.3)]+[(s*1.84,y,-.5) for y in(-.3,.33)]+[(s*1.84,y,0) for y in(-.3,.33)],.04)
        cyl(.24,.24,(s*1.52,.05,-.74),'dark',bevel=.05); cyl(.19,.1,(s*1.52,.05,-.9),'glow_o',bevel=.02)
    antenna(-.5,.3,.84,(8,-16,0),1.0); antenna(.55,.3,.76,(-4,24,0),.85)
    cyl(.66,.26,(0,0,-.82),'dark',bevel=.06,r2=.8); cyl(.5,.14,(0,0,-1.0),'glow_o',bevel=.04)
    tube([(-.95,-.5,-.1),(-1.2,-.78,-.3),(-.95,-1.06,-.62),(-.62,-1.05,-.5)],.055,'cable'); rivets([(math.cos(math.radians(a))*1.22,math.sin(math.radians(a))*1.22,.28) for a in range(-165,0,22) if abs(a+90)>24],.045)
    return dict(yaw=33,pitch=10,roll=-3)
if __name__=='__main__':
    for n in sys.argv[2:]: reset(); k=globals()[n](); shoot(n,size=int(sys.argv[1]),**k)
