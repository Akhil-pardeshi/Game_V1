# Every step of the animals' movements for the game's sheets. python3 frames.py <animal>:<step>[:yaw,yaw] ...   step: s (standing) or 0..7
# Writes /tmp/fr/<animal>_<step>_<yaw>.png, all with the same camera: F pixels per unit, feet at (S/2, .74*S).
import sys,os,time; import bpy; from figure import *; import rig,fur
OUT='/tmp/fr/'; os.makedirs(OUT,exist_ok=True); BATTLE=[180,120,60,0,-60,-120]; WALK=[45,90,135,180,-135,-90,-45,0]; ALLY=[180,135,120,90,60,45,0,-45,-60,-90,-120,-135]
SET=dict(ferret=(94,420,1.24),armadillo=(94,420,1.14),skunk=(94,440,1.14),gorilla=(74,440,1.30),eagle=(90,460,1.12),elder=(110,440,1.12),pup=(110,440,1.12),miller=(110,440,1.12),scout=(110,440,1.12))
if __name__=='__main__':
    for a in sys.argv[1:]:
        n,st,*y=a.split(':'); F,S,gain=SET[n]; cl=n in('ferret','armadillo','skunk','gorilla','eagle'); Y=[int(v) for v in y[0].split(',')] if y else ALLY; Y=[v for v in Y if not os.path.exists(f'{OUT}{n}_{st}_{v}.png')]
        if not Y: continue
        t0=time.time(); reset(); classic(n,0. if (st=='s' and n=='eagle') else None if st=='s' else int(st)/8) if cl else SHAPES[n](); bpy.context.view_layer.update(); M0=[o.matrix_world.copy() for o in bpy.data.objects]; ob=list(bpy.data.objects); tm=time.time()-t0
        for yaw in Y:
            for o in [o for o in bpy.data.objects if o.type in('CAMERA','LIGHT')]: bpy.data.objects.remove(o)
            for o,m in zip(ob,M0): o.matrix_world=m.copy()
            k=f'{n}_{st}_{yaw}'; D=170/36*S/F; shoot(k,yaw=yaw,pitch=30 if cl else 27,roll=0,size=S,lens=170,samples=10,sun=(-.5,-.75,1.05),cam_=(0,D,.24*S/F)); im=fur.figure(k,S,ls=2.7,u=.4375,gain=gain,tuft=.6); os.remove(f'/tmp/port-{k}.exr'); os.remove(f'/tmp/port-{k}.json'); im.save(OUT+k+'.png')
        print(a,len(Y),'mesh',round(tm,1),'all',round(time.time()-t0,1),flush=True)
