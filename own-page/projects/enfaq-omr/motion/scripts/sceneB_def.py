from film import *
from sceneA_def import rot
FOV=math.radians(40)
CAM=[(11.9,(1.5,-9.2,2.4, 0,0,1.75)),(13.4,(.5,-7.6,1.7, 0,0,1.55)),(15.0,(-.15,-6.0,1.25, 0,0,1.35)),(15.36,(-.2,-5.8,1.2, 0,0,1.32)),(16.8,(-.2,-7.2,1.5, 0,0,1.45))]
def camera(t):
    v=spline(t,CAM); p=v[:3]+shake(t,15.36,.12); return (p,look(p,v[3:]),FOV)
def coin(t):
    # spins fast, slows to face the camera exactly on «داری؟», then trembles (anticipation) and bursts
    u=float(outCubic(lin(t,11.8,14.5))); a=-(1-u)*11.5+.05*math.sin(t*2)
    tr=float(inCubic(lin(t,14.7,15.36))); a+=.10*tr*math.sin(t*70)
    M=rot((0,0,1),a)@rot((1,0,0),math.pi/2); s=1-.06*tr
    return M,s
