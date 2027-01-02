# joins pieces/4_<g>_<c>_<r>.png into map_4_<g>.png
from PIL import Image
for g in(0,1):
    a=Image.open(f'pieces/4_{g}_0_0.png'); w,h=a.size; m=Image.new(a.mode,(w*6,h*6))
    for c in range(6):
        for r in range(6): m.paste(Image.open(f'pieces/4_{g}_{c}_{r}.png'),(c*w,r*h))
    m.save(f'map_4_{g}.png',compress_level=1); print(g,m.size)
