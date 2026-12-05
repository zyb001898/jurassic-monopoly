# Slice an N x N card sheet (3x3 or 2x2) (cream gutters) into 288px webp cards.
# Usage: python3 tools/slice-card-sheet.py sheet.png jurassic/cards name1,name2,...
import sys, numpy as np
from PIL import Image
src, outdir, names = sys.argv[1], sys.argv[2], sys.argv[3].split(',')
im = Image.open(src).convert('RGB'); a = np.asarray(im).astype(float)
def bands(axis):
    m = a.mean(axis=(axis, 2)); v = a.std(axis=(axis, 2))
    gut = (m > 225) & (v < 22)
    # find content runs
    runs=[]; start=None
    for i,g in enumerate(gut):
        if not g and start is None: start=i
        if g and start is not None:
            if i-start>60: runs.append((start,i))
            start=None
    if start is not None and len(gut)-start>60: runs.append((start,len(gut)))
    return runs
rows, cols = bands(1), bands(0)
print('rows', rows, 'cols', cols)
n = len(cols)
assert n in (2, 3) and 1 <= len(rows) <= n, 'grid not found'
k=0
size = min(x1-x0 for x0,x1 in cols) - 24
# Rows are evenly spaced like columns; derive row centres from column spacing when a run is clipped.
pitch = (cols[-1][0]+cols[-1][1]-cols[0][0]-cols[0][1])/(2*(n-1))
top = (rows[0][0]+rows[0][1])/2
for r in range(n):
    cy = top + r*pitch
    for (x0,x1) in cols:
        if k>=len(names): break
        cx = (x0+x1)/2
        c = im.crop((round(cx-size/2),round(cy-size/2),round(cx+size/2),round(cy+size/2))).resize((288,288), Image.LANCZOS)
        c.save(f'{outdir}/{names[k]}.webp', 'WEBP', quality=80, method=6); k+=1
