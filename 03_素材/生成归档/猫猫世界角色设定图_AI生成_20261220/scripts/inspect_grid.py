from PIL import Image
import numpy as np

from pathlib import Path
p = Path(__file__).resolve().parents[1] / "成图" / "05_聪聪_表情_v7.png"
im = Image.open(p).convert("RGB")
a = np.asarray(im).astype(int)
print(im.size)
for y0, y1 in [(0, 530), (550, 1080)]:
    seg = a[y0:y1]
    s = seg.std(axis=(0, 2))
    low = s < 6
    runs = []
    st = None
    for i, v in enumerate(low):
        if v and st is None:
            st = i
        if not v and st is not None:
            runs.append((st, i - 1))
            st = None
    if st is not None:
        runs.append((st, len(low) - 1))
    print(y0, y1, "lowstd runs", [(s, e) for s, e in runs if e - s >= 1][:30])
s = a.std(axis=(1, 2))
low = s < 6
runs = []
st = None
for i, v in enumerate(low):
    if v and st is None:
        st = i
    if not v and st is not None:
        runs.append((st, i - 1))
        st = None
if st is not None:
    runs.append((st, len(low) - 1))
print("row lowstd runs", [(s, e) for s, e in runs if e - s >= 1][:20])
