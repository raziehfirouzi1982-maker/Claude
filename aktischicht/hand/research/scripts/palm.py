import json,sys,numpy as np
from scipy.spatial.transform import Rotation as Rot
R=json.load(open('rig.json'))
D=json.load(open(sys.argv[1])); key=sys.argv[3] if len(sys.argv)>3 else 'x'
for S in sys.argv[2]:
    x=np.array(D[S][key]); M=np.array(R[S]['lowerarm02.'+S]['M'])[:3,:3]
    bz=[]
    for xi in x:
        Rarm=Rot.from_rotvec(xi[:3]).as_matrix()@M.T; bz.append((Rarm@[0,0,1])[2])
    bz=np.array(bz); print(S,'back-of-hand z (+ = palm down) per second:', ' '.join(f'{v:+.1f}' for v in bz[::30]))
