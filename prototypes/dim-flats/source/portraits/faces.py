# Makes the game's pictures: face-<who>.webp (bust with a cream edge) and head-<who>.webp (square thumbnail).
from PIL import Image
import numpy as np
from scipy import ndimage as nd
O='/mnt/project-files/portraits/originals/'; A='/home/user/sw/map/page/art/'
H=dict(ferret=(537,365,600),armadillo=(600,397,640),skunk=(622,468,530),eagle=(570,387,590),gorilla=(577,392,590),elder=(530,410,580),pup=(523,393,590),miller=(526,363,610),scout=(528,425,570))
def edge(im,w,animal): # cream line around the picture; whiskers stay bare
    p=w+4; im=Image.fromarray(np.pad(np.array(im),((p,0 if animal else p),(p,p),(0,0)))); a=np.array(im).astype(float)/255; al=a[...,3]; solid=nd.binary_opening(np.pad(al>.5,20),iterations=4)[20:-20,20:-20] if animal else al>.5
    d=nd.distance_transform_edt(~solid); e=np.clip(w-d+.5,0,1); oa=al+e*(1-al); c=(a[...,:3]*al[...,None]+np.array([0xf6,0xe7,0xc4])/255*(e*(1-al))[...,None])/np.maximum(oa,1e-4)[...,None]; return Image.fromarray((np.dstack([c,oa]).clip(0,1)*255).astype(np.uint8))
if __name__=='__main__':
  for k,(x,y,s) in H.items():
      m=Image.open(f'an/{k}.png'); z=720/max(m.size); edge(m.resize((round(m.width*z),round(m.height*z)),Image.LANCZOS),5,True).save(A+f'face-{k}.webp',quality=86,method=6)
      o=Image.open(O+k+'.png'); b=o.crop((x-s//2,y-s//2,x+s//2,y+s//2)).resize((192,192),Image.LANCZOS); b.save(A+f'head-{k}.webp',quality=88,method=6)
  for k in('ram','beam','burst','beacon','beacon-friend'):
      m=Image.open(k+'.png'); m.save(f'/mnt/project-files/portraits/drone-{k}-lights.png'); m=m.crop(m.getbbox()); z=(720 if k[:6]=='beacon' else 480)/max(m.size); edge(m.resize((round(m.width*z),round(m.height*z)),Image.LANCZOS),5 if k[:6]=='beacon' else 4,False).save(A+f'face-{k}.webp',quality=86,method=6)
  for k in('beacon','beacon-friend'): Image.open(k+'.png').crop((300,230,1000,930)).resize((192,192),Image.LANCZOS).save(A+f'head-{k}.webp',quality=88,method=6)
  W=Image.new('RGB',(1500,760),(93,123,134))
  for i,k in enumerate([*H,'beacon','beacon-friend']): m=Image.open(A+f'head-{k}.webp'); W.paste(m,(i%8*188,i//8*200),m); m=m.resize((46,46)); W.paste(m,(500+i*60,300),m)
  for i,k in enumerate(('ferret','scout','gorilla')): m=Image.open(A+f'face-{k}.webp').convert('RGBA').resize((380,int(380*Image.open(A+f'face-{k}.webp').height/Image.open(A+f'face-{k}.webp').width))); W.paste(m,(i*400,390),m)
  W.save('/tmp/b.png')
