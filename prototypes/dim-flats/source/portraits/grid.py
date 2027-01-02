import sys; from PIL import Image
c=int(sys.argv[1]); w=int(sys.argv[2]); L=sys.argv[3:]; W=Image.new('RGB',(c*w,-(-len(L)//c)*w),(128,152,118))
for i,n in enumerate(L):
    try: m=Image.open(f'/tmp/fig-{n}.png').resize((w,w),Image.LANCZOS); W.paste(m,(i%c*w,i//c*w),m)
    except Exception as e: print(n,e)
W.save('/tmp/a.png')
