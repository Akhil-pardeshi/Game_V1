#!/bin/bash
# paints the 13 boards one after the other, each uses all four cores
A=/home/user/sw/fights; n=0
for f in ${@:-ram stove pup mast net mill box boss lost camp patrol tower last den1 den2}; do n=$((n+1)); cd $A/boards/$f && OFF=$((n*137)) PYTHONPATH=$A/art python3 $A/art/board_hd.py 4 && python3 -c "
from PIL import Image
Image.open('board_4.png').convert('RGB').save('board.webp',quality=88,method=5);Image.open('rock.png').save('rock.webp',quality=86,method=5)" && echo done $f; done
