#!/bin/bash
# resumable: renders only missing plates. usage: final_plates.sh
cd "$(dirname "$0")"; mkdir -p ../pl_final
r(){ T=$(python3 -c "
import os
print(*[repr(i/30) for i in range($2,$3) if not os.path.exists(f'../pl_final/$1_{i:05d}.exr')])"); [ -n "$T" ] && python3 scene$1.py ../pl_final .6 $4 $T >> ../final_plates.log 2>&1; }
r A 0 362 10; r B 361 503 10; r E 1606 1788 10; r D 1366 1607 12; r C 629 1202 8; echo ALLDONE >> ../final_plates.log
