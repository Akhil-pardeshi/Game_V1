#!/bin/sh
# Paints everything and saves it as webp into ../land. Usage: sh save.sh [scratch folder]
set -e; cd "$(dirname "$0")"; W=${1:-/tmp/dim}; mkdir -p "$W" ../land
node sheets.js "$W"; node land-render.js "$W"; node land-render.js "$W" ground
python3 -I - "$W" <<'PY'
import sys,glob,os
from PIL import Image
w=sys.argv[1]
for f in glob.glob(w+'/*.png'):
    n=os.path.basename(f)[:-4]
    Image.open(f).save('../land/'+n+'.webp',quality=80 if n.startswith('ground') else 86,method=6)
PY
