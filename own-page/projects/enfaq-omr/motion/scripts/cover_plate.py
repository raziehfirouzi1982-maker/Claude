import sys
from sceneB import *
S=build(int(sys.argv[2]),float(sys.argv[3])); 
def cv():
    p=np.array((-.60,-9.5,1.75)); return (p,look(p,(0,0,1.17)),math.radians(40))
if __name__=='__main__':
    cam=cv(); setcam(cam,2.8,float(np.linalg.norm(cam[0]-np.array([0,-.2,1.])))); c=S['c']; c.matrix_world=Matrix.Translation((0,0,1.0))@Matrix([list(r) for r in B.rot((0,0,1),-.20)@B.rot((1,0,0),math.pi/2)]).to_4x4()
    S['glow'].data.energy=0; r=light('POINT',(1.5,-.6,1.0),190,(1,.10,.06),.35); r2=light('POINT',(1.1,.9,1.4),160,(1,.10,.06),.35)
    if sys.argv[4]=='bg':
        c.hide_render=True
        for o in c.children: o.hide_render=True
    render(sys.argv[1])
