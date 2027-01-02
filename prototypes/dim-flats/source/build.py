# Joins the painted map, the places and the outlines into the page. python3 build.py [K]
import os,sys,json,base64,glob
os.environ['OMP_NUM_THREADS']='1'
from layout import *
from PIL import Image
from multiprocessing import Pool
K=int(sys.argv[1]) if len(sys.argv)>1 else 4; PW,PH,COLS,ROWS=216,189,6,6
def nrm(f): i=int(f*(len(PATH)-1)); d=PATH[min(i+20,len(PATH)-1)]-PATH[max(i-20,0)]; d/=np.hypot(*d); return PATH[i],np.array([-d[1],d[0]]),d
def line(f,l=2.6): c,n,_=nrm(f); return [round(float(v),2) for v in(*(c-n*l),*(c+n*l))]
T2=lambda p:[round(float(v),2) for v in p]
SPOT=dict(start=(4.7,5.7),heater=(2.75,5.35),elder=(3.75,6.35),ram=on(.086),stove=(17.6,4.6),stoveS=(18.7,4.35),pup=on(.285),mast=(22.4,14.3),net=(11.6,17.3),rock=on(.655),mill=(8.5,23.05),millS=(7.35,22.75),box=(18.6,23.15),boss=(31.6,23.7),lost=(11.4,9.2),camp=(32.9,13.7),campS=(33.6,12.9),patrol=(15.1,18.9),tower=(21.6,20.),last=(29.4,20.7))
SPOT={k:T2(v) for k,v in SPOT.items()}
PINES={k:[T2(m+d*a+np.array([0,b])) for a,b in((-.58,.02),(0,.06),(.58,-.02))] for k,(m,d) in GAP.items()}
g_=lambda id,*l:[[k,round(SPOT[id][0]+dx,2),round(SPOT[id][1]+dy,2)] for k,dx,dy in l]
GUARD=dict(ram=[],stove=g_('stove',('beam',-1.6,.9),('ram',2.1,1.5)),pup=g_('pup',('beam',-.9,-.9),('ram',.7,1.)),mast=g_('mast',('burst',-1.2,.1),('ram',1.3,-.5)),net=g_('net',('beam',1.4,-.6),('burst',-1.3,.4)),mill=g_('mill',('ram',1.4,.5),('burst',-.2,1.2)),box=g_('box',('ram',-1.3,.6),('burst',1.2,.8)),lost=g_('lost',('beam',1.1,-.6)),camp=g_('camp',('burst',-1.2,.3)),patrol=g_('patrol',('beam',-1.1,-.5),('burst',.8,.6)),tower=g_('tower',('beam',-1.1,.4)),last=g_('last',('beam',.95,-.2),('burst',-.9,.5)))
WARM=dict(home=(3.6,5.4,3.4),ram=(10.5,5,4.2),stove=(18.3,5,5.2),pup=(28.6,4.2,5.4),mast=(23.4,12.6,6),net=(12,16.4,5.4),rock=(4.8,19.4,4),mill=(7.2,23.4,5),box=(18,23.6,5),boss=(31.6,23.4,6),lost=(11.4,8.9,3.2),camp=(32.6,13.2,3.8),patrol=(15,18.6,3.2),tower=(21.6,20,3.4),last=(29.4,20.6,3.2))
GF=.884; GATE=dict(ram=line(.086),pup=line(.285),rock=line(.655),gate=line(GF),**{k:T2((*(m-d*.95),*(m+d*.95))) for k,(m,d) in GAP.items()}); c,n,_=nrm(GF); POSTS=[T2(c-n*1.95),T2(c+n*1.95)]; POSTS.sort(key=lambda p:p[1])
c,n,_=nrm(.655); SLABS=[T2(c+n*k) for k in(-1.5,0,1.5)]; PUSH=[round(float(v),3) for v in(PATH[int(.655*len(PATH))]*0+_)]
i=int(len(PATH)*.503); cross=np.where(cKDTree(RIVER).query(PATH)[0]<RW)[0]; mid=PATH[(cross[0]+cross[-1])//2]; a,b=PATH[cross[0]-14],PATH[cross[-1]+14]; BR=dict(at=T2(mid),way=T2((*a,*b)),ends=[T2(PATH[cross[0]-2]),T2(PATH[cross[-1]+2])]); print('bridge',BR)
WORDS=dict(car='A car. Rust holds it together now. The seats make good nests.',van='A delivery van. Whatever it carried was needed a very long time ago.',bus='A bus full of leaves. It stopped here one day, and nobody came back for it.',house='Somebody lived here. The roof is gone, but you can still see where the stairs were.',tower='People stacked their homes on top of each other. Only the floors are left.',planef='It flew once, higher than any eagle. It has been lying here for longer than the trees.',planet='The tail of a flying machine. The rest came down a little farther on.',engine='One of its engines. It tore loose before the rest hit the ground.',turbine='A wind turbine. One blade is on the ground, and the others still turn a little in a storm.',crate='A steel container. The door hangs open, and it is empty.',pumps='The people fed their cars here. The roof still keeps the snow off.',sign='A road sign. The words are gone, but the arrow still points straight on.',dish='A big dish. It listens to the sky, although nobody has answered for ages.',wall='A piece of wall with a window in it. There is nothing behind it anymore.')
def bits():
    w=WALK.ravel(); p=np.packbits(w.astype(np.uint8)); return base64.b64encode(p.tobytes()).decode()
def main():
    os.makedirs('page/art',exist_ok=True); META=json.load(open('meta.json'))
    for n in('ferret','armadillo','skunk','eagle','gorilla','ram','beam','burst','beacon'):
        META[n]=json.load(open(f'/home/user/sw/hd/out/{n}.json')); os.system(f'cp /home/user/sw/hd/out/{n}.webp page/art/')
    os.system('cp /home/user/sw/sv/game/art/face-*.webp /home/user/sw/sv/game/art/*.woff2 page/art/')
    # outlines of everything an animal can stand behind
    keys={};occ=[];look=[]
    for kd,x,y,yaw,sc,seed in THINGS:
        q=np.load(f'cache/{K}_{kd}_{yaw}_{sc}_{seed}_0.npz'); on_=q['on']; F=K*2; fx,fy=q['foot']; h,w=on_.shape[0]/F/U,on_.shape[1]/F/U; x0,y0=x-fx/U,y-fy/U
        if kd in WORDS: ys,xs=np.where(on_[::16,::16]); look.append([round(x0+xs.min()*16/F/U,2),round(y0+ys.min()*16/F/U,2),round(x0+xs.max()*16/F/U,2),round(y0+ys.max()*16/F/U,2),WORDS[kd]])
        j0,j1=[int(np.clip((v+TOP)/Q,0,WALK.shape[0]-1)) for v in(y0,y+.0)]; i0,i1=[int(np.clip(v/Q,0,WALK.shape[1]-1)) for v in(x0,x0+w)]
        if not WALK[j0:j1+1,i0:i1+1].any(): continue
        k=(kd,yaw,sc,seed); keys.setdefault(k,len(keys)); occ.append([keys[k],round(x0,3),round(y0,3),round(y-.02,2)])
    ims=[]
    for k in keys:
        on_=np.load(f'cache/{K}_{k[0]}_{k[1]}_{k[2]}_{k[3]}_0.npz')['on']; F=K*2; s=F//2 # two pixels per unit
        h,w=on_.shape[0]//s*s,on_.shape[1]//s*s; a=on_[:h,:w].reshape(h//s,s,w//s,s).mean((1,3)); ims.append((a*255).astype(np.uint8))
    order=sorted(range(len(ims)),key=lambda i:-ims[i].shape[0]); X=Y=R=0; W_=1024; cut=[None]*len(ims); pos={}
    for i in order:
        h,w=ims[i].shape
        if X+w>W_: X=0;Y+=R+1;R=0
        pos[i]=(X,Y); cut[i]=[X,Y,w,h,2]; X+=w+1; R=max(R,h)
    A_=np.zeros((Y+R,W_),np.uint8)
    for i,(a,b) in pos.items(): h,w=ims[i].shape; A_[b:b+h,a:a+w]=ims[i]
    Image.merge('RGBA',[Image.fromarray(np.zeros_like(A_))]*3+[Image.fromarray(A_)]).save('page/art/cut.webp',quality=60,method=4); print('outlines',len(ims),len(occ),A_.shape)
    json_=dict(W=NW,H=NH,TOP=TOP,U=U,PW=PW,PH=PH,COLS=COLS,ROWS=ROWS,K=K,cw=GX.shape[1],ch=GX.shape[0],walk=bits(),spot=SPOT,guard=GUARD,warm=WARM,gates=GATE,posts=POSTS,bridge=BR,slabs=SLABS,pines=PINES,push=PUSH,line=[T2(p) for p in PATH[::10]],meta=META,occ=occ,cut=cut,look=look)
    open('page/data.js','w').write('const MAP='+json.dumps(json_,separators=(',',':'))+';\n')
def battle(): # the boards and the battle characters
    import shutil; A='/home/user/sw/'; M={}
    for n in('ferret-idle','ferret-walk','gorilla-idle','gorilla-walk','eagle','ram','beam','burst','rubble','stove'): M[n]=(A+'sv/game/art/',A+'sv/art/out/')
    for n in('armadillo-idle','armadillo-walk','skunk-idle','skunk-walk','otter-idle','otter-walk','beacon','signal'): M[n]=(A+'fights/art/out/',)*2
    R={}
    for n,(p,q) in M.items(): shutil.copy(p+n+'.webp','page/art/b-'+n+'.webp'); R[n]=json.load(open(q+n+'.json'))
    open('page/sheets.js','w').write('const BATTLE_META='+json.dumps(R,separators=(',',':'))+';\n')
    for f in glob.glob(A+'fights/boards/*/board.webp'):
        n=f.split('/')[-2]
        if n.startswith('den'): continue # kept for a later land
        shutil.copy(f,f'page/art/board-{n}.webp'); shutil.copy(f.replace('board.webp','rock.webp'),f'page/art/rock-{n}.webp')
def web(a): g,c,r=a; Image.open(f'pieces/{K}_{g}_{c}_{r}.png').save(f'page/art/g{g}-{c}-{r}.webp',quality=86,method=5)
if __name__=='__main__':
    main(); battle()
    if '-map' in sys.argv:
        with Pool(4) as p: p.map(web,[(g,c,r) for g in(0,1) for c in range(COLS) for r in range(ROWS)],1)
        for g in(0,1): m=Image.open(f'map_{K}_{g}.png'); m.resize((COLS*PW,ROWS*PH),Image.LANCZOS).save('page/art/small'+'1'*g+'.webp',quality=82)
        print(sum(os.path.getsize(f) for f in glob.glob('page/art/*'))/1e6,'MB')
