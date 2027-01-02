# Joins the drawn steps (/tmp/fr) into the game's sheets and writes their sizes into sheets.js and data.js. python3 sheets.py [sheet ...]
import json,re,sys,os,numpy as np; from PIL import Image; from scipy import ndimage as nd; from multiprocessing import Pool
from frames import BATTLE,WALK,SET
P='/home/user/sw/map/page/'; OLD='/tmp/page-before/art/'; F='/tmp/fr/'
rd=lambda f,p=P:open(p+f).read(); load_=lambda p:(json.loads(re.search(r'BATTLE_META=(\{.*\});',rd('sheets.js',p)).group(1)),json.loads(re.search(r'const MAP=(\{.*\});',rd('data.js',p),re.S).group(1))); BM,DM=load_('/tmp/page-before/'); WM=DM['meta']; NB,ND=load_(P); NW=ND['meta'] # sizes before and now
HERO=('ferret','armadillo','skunk','gorilla','eagle'); BS=dict(ferret=.94,armadillo=.94,skunk=.94,gorilla=.74,eagle=.9); DR=dict(ram=1.25,beam=1.12,burst=1.35,beacon=1.)
def old(f,m): im=Image.open(OLD+f+'.webp').convert('RGBA'); return [im.crop((0,r*m['h'],m['w'],(r+1)*m['h'])).getbbox() for r in range(m['rows'])]
def raw(n,st,y): return Image.open(f'{F}{n}_{st}_{y}.png').convert('RGBA')
area=lambda b:((b[2]-b[0])*(b[3]-b[1]))**.5
def fit(n,rows,obb,mul): # scale by the size of the older figure, and the same height above the ground
    bb=[raw(n,'s',y).getbbox() for y in rows]; z=mul*np.mean([area(b) for b in obb])/np.mean([area(b) for b in bb]); return z,bb
def rim(a,w):
    f=a.astype(float)/255; al=f[...,3]; d=nd.distance_transform_edt(~(al>.5)); e=np.clip(w-d+.5,0,1); oa=al+e*(1-al); c=(f[...,:3]*al[...,None]+np.array([0xf6,0xe7,0xc4])/255*(e*(1-al))[...,None])/np.maximum(oa,1e-4)[...,None]; return (np.dstack([c,oa]).clip(0,1)*255).astype(np.uint8)
PAD=60
def frame(a): # one step on a canvas that is PAD larger on every side than the old frame
    n,st,y,z,foot,(w,h,x,yy),w_,sq,rot,up=a; im=raw(n,st,y); W,H=round(im.width*z),round(im.height*z*sq); m=im.resize((W,H),Image.LANCZOS); fx,fy=foot[0]*W/im.width,foot[1]*H/im.height
    if rot: m=m.rotate(rot,Image.BICUBIC,center=(fx,fy))
    c=Image.new('RGBA',(w+2*PAD,h+2*PAD)); ox,oy=round(x+PAD-fx),round(yy+PAD-fy-up); c.alpha_composite(m.crop((max(0,-ox),max(0,-oy),W,H)),(max(0,ox),max(0,oy))); return rim(np.array(c),w_)
def jobs():
    J={}
    def add(name,meta,out,rows,cells,n,z,foot): J[name]=(meta,out,rows,cells,n,z,foot)
    br=[(1+.014*np.sin(2*np.pi*i/4),0,0) for i in range(4)]
    for n in HERO:
        S=SET[n][1]; foot=(S/2,.74*S); z=BS[n]*72/SET[n][0]; w8=[(str(i),1,0,0) for i in range(8)]
        if n=='eagle': add('b-eagle',BM['eagle'],'b-eagle',BATTLE,w8,n,z,foot)
        else: add(f'b-{n}-idle',BM[n+'-idle'],f'b-{n}-idle',BATTLE,[('s',*b) for b in br],n,z,foot); add(f'b-{n}-walk',BM[n+'-walk'],f'b-{n}-walk',BATTLE,w8,n,z,foot)
        add(n,WM[n],n,WALK,w8,n,54/SET[n][0],foot)
    for n,mul in DR.items():
        for pre,M,Y,K in(('b-',BM,BATTLE,4),('',WM,WALK,3)):
            m=M[n]; obb=old(pre+n,m); z,bb=fit(n,Y,obb,mul if pre else (1.2 if n!='beacon' else 1.)); S=560; low=np.mean([b[3] for b in obb])-m['y']; fy=np.mean([b[3] for b in bb])-low/z # the picture's point that stands on the old foot point
            cells=[('s',1,0,1.1*K*np.sin(2*np.pi*i/m['n'])) for i in range(m['n'])]
            for q in(n,'beacon-friend') if n=='beacon' and not pre else (n,): add(pre+q,m if q==n else dict(m,new=1),pre+q,Y,cells,q,z,(S/2,fy))
    S=440; foot=(S/2,.74*S); m=WM['otter-idle']; obb=old('otter-idle',m); z,_=fit('elder',WALK,[obb[i] for i in range(8)],1.)
    for n in('elder','pup','miller','scout'): add(n,dict(m,new=1),n,WALK,[('s',*b) for b in br],n,z,foot)
    m=BM['otter-idle']; z,_=fit('pup',BATTLE,old('b-otter-idle',m),1.)
    add('b-otter-idle',m,'b-otter-idle',BATTLE,[('s',*b) for b in br],'pup',z,foot); add('b-otter-walk',BM['otter-walk'],'b-otter-walk',BATTLE,[('s',1,5*np.sin(2*np.pi*i/8),9*abs(np.sin(2*np.pi*i/8))) for i in range(8)],'pup',z,foot)
    return J
if __name__=='__main__':
    J=jobs(); want=sys.argv[1:] or list(J)
    with Pool(4) as p:
        for k in want:
            m,out,rows,cells,n,z,foot=J[k]; m=dict(m); m.pop('new',0); box=(m['w'],m['h'],m['x'],m['y']); K=m['k']
            fr=p.map(frame,[(n,c[0],y,z,foot,box,4 if K==4 else 3,c[1],c[2],c[3]) for y in rows for c in cells],4); A=np.stack([f[...,3].max(0)>20 for f in fr]).any(0),np.stack([f[...,3].max(1)>20 for f in fr]).any(0); X=np.where(A[0])[0]; Y=np.where(A[1])[0]
            l,r,t,b=[max(0,int(v)) for v in(PAD-X[0]+2,X[-1]+3-PAD-m['w'],PAD-Y[0]+2,Y[-1]+3-PAD-m['h'])]; full=min(X[0],Y[0])==0 or X[-1]==fr[0].shape[1]-1
            w,h=m['w']+l+r,m['h']+t+b; S=np.zeros((h*len(rows),w*len(cells),4),np.uint8)
            for i,f in enumerate(fr): c=f[PAD-t:PAD-t+h,PAD-l:PAD-l+w]; S[i//len(cells)*h:(i//len(cells)+1)*h,i%len(cells)*w:(i%len(cells)+1)*w]=c
            Image.fromarray(S).save(P+'art/'+out+'.webp',quality=86,method=4,alpha_quality=92); m.update(w=w,h=h,x=m['x']+l,y=m['y']+t,n=len(cells),rows=len(rows)); (NB if out[:2]=='b-' else NW)[out[2:] if out[:2]=='b-' else out]=m
            print(f"{out:16s} scale {z:.3f} {w}x{h} grew l{l} r{r} t{t} b{b} {os.path.getsize(P+'art/'+out+'.webp')//1024} KB{'  CUT' if full else ''}",flush=True)
    if all(k in NW for k in('elder','pup','miller','scout')): NW.pop('otter-idle',0)
    open(P+'sheets.js','w').write('const BATTLE_META='+json.dumps(NB,separators=(',',':'))+';\n'); open(P+'data.js','w').write('const MAP='+json.dumps(ND,separators=(',',':'))+';\n')
