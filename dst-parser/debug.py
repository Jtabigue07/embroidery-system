import pyembroidery
import sys
from collections import Counter

file_path = sys.argv[1] # path ng DST file
pattern = pyembroidery.read_dst(file_path)

print("Total threadlist:", len(pattern.threadlist) if pattern.threadlist else 0)
print("Total stitches:", len(pattern.stitches))

blocks = []
current = []
for s in pattern.stitches:
    x, y, cmd = s
    if cmd & 8: # STOP
        if current:
            blocks.append(current)
            current = []
    else:
        current.append(s)
if current:
    blocks.append(current)

print(f"Total blocks: {len(blocks)}")
for i, b in enumerate(blocks):
    # count cmd masked to 255
    counts = Counter([s[2] & 255 for s in b])
    print(f"Block {i+1}: length={len(b)}, counts={dict(counts)}")