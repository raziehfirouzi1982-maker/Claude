#!/bin/bash
# foreground slice of the final render: chunk.sh N  (next N missing C plates, compositing alongside)
cd "$(dirname "$0")"
T=$(python3 -c "
import os
print(*[repr(i/30) for i in range(629,1202) if not os.path.exists(f'../pl_final/C_{i:05d}.exr')][:$1])")
python3 final_comp.py >> ../final_comp.log 2>&1 & CP=$!
[ -n "$T" ] && python3 sceneC.py ../pl_final .6 8 $T >> ../final_plates.log 2>&1
P=$(ls ../pl_final/C_* | wc -l); for k in $(seq 60); do F=$(ls ../fr_final/f_* | wc -l); [ $((F-P)) -ge 1215 ] && break; sleep 2; done
kill $CP 2>/dev/null; rm -f ../fr_final/tmp*.png
echo plates $P/573 frames $F/1788; date -u +%T
