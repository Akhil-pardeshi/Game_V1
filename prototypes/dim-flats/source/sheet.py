import sys
from PIL import Image
out,w,n,cols=sys.argv[1],sys.argv[2],int(sys.argv[3]),int(sys.argv[4]); ims=[Image.open(f).convert('RGB') for f in sys.argv[5:]]; h=int(ims[0].height*n/ims[0].width); rows=-(-len(ims)//cols)
W=Image.new('RGB',(cols*(n+6),rows*(h+6)))
for i,m in enumerate(ims): W.paste(m.resize((n,h),Image.LANCZOS),((i%cols)*(n+6),(i//cols)*(h+6)))
W.save(out)
