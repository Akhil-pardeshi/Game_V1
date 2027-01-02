from PIL import Image
import sys
s=768; W=Image.new('RGB',(s*2,s*2),(255,255,255))
for i,n in enumerate(['beam','ram','burst','beacon']): m=Image.open(n+'.png').resize((s,s)); W.paste(m,(i%2*s,i//2*s),m)
W.save('/tmp/a.png')
