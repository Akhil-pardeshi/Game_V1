# The drones from the game's camera for the sheets. python3 dframes.py ram|beam|burst|beacon   ->  /tmp/fr/<name>_s_<yaw>.png (beacon-friend: blue lights)
import sys,os; import bpy,drones,rig; from frames import ALLY,OUT; from ink import paint
for n,Y in [(n,Y) for n in sys.argv[1:] for Y in (([y for y in ALLY if y>=0],[y for y in ALLY if y<0]) if n=='beam' else (ALLY,))]: # Beam lifts its lid on the side we look from, so that the lamp shows
    rig.reset(); getattr(drones,n)(*([-1] if Y[0]<0 else [])); bpy.context.view_layer.update(); ob=list(bpy.data.objects); M0=[o.matrix_world.copy() for o in ob]; S=560; F=110
    for y in Y:
        for o in [o for o in bpy.data.objects if o.type in('CAMERA','LIGHT')]: bpy.data.objects.remove(o)
        for o,m in zip(ob,M0): o.matrix_world=m.copy()
        k=f'{n}_s_{y}'; rig.shoot(k,yaw=y,pitch=27,roll=0,size=S,lens=170,samples=10,sun=(-.5,-.75,1.05),cam_=(0,170/36*S/F,0))
        paint(k,S,ls=2.7*448/S,light='r',swap=dict(glow_b='glow_r',glow_o='glow_r')).save(OUT+k+'.png')
        if n=='beacon': paint(k,S,ls=2.7*448/S,light='b',swap=dict(glow_o='glow_b',rust='blue')).save(OUT+f'beacon-friend_s_{y}.png')
        os.remove(f'/tmp/port-{k}.exr'); os.remove(f'/tmp/port-{k}.json')
    print(n,flush=True)
