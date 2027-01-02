# drones seen from the game's camera: dfig.py size name@yaw   (name beacon-friend: blue lights)
import sys,os; s=int(sys.argv[1]); n,y=sys.argv[2].split('@'); b=n.split('-')[0]
import drones,rig; rig.reset(); getattr(drones,b)(); rig.shoot(n+'@'+y,yaw=float(y),pitch=27,roll=0,size=s,lens=170,fit=1.12,samples=10,sun=(-.5,-.75,1.05))
from ink import paint
f=b!=n; im=paint(n+'@'+y,s,ls=float(os.environ.get('LS','1.6')),light='b' if f else 'r',swap=dict(glow_o='glow_b',rust='blue') if f else dict(glow_b='glow_r',glow_o='glow_r')); im.save(f'/tmp/fig-{n}@{y}.png')
