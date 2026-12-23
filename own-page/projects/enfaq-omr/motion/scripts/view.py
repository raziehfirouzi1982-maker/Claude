import OpenEXR,numpy as np,sys
from PIL import Image
def load(p):
    with OpenEXR.File(p) as f:
        C=Z=None
        for q in f.parts:
            for k,v in q.channels.items():
                if k.endswith('Combined'): C=v.pixels.astype(np.float32)[...,:3]
                elif 'Depth' in k: Z=v.pixels.astype(np.float32)
        return C,(Z if Z is None or Z.ndim==2 else Z[...,0])
def tm(x):
    x=np.maximum(x,0)*1.0; a=(x*(2.51*x+.03))/(x*(2.43*x+.59)+.14); return (np.clip(a,0,1)**(1/2.2)*255).astype(np.uint8)
if __name__=='__main__':
    ims=[]
    for p in sys.argv[2:]:
        C,Z=load(p); ims.append(Image.fromarray(tm(C)).resize((540,960)))
    s=Image.new('RGB',(550*len(ims),960)); [s.paste(m,(550*i,0)) for i,m in enumerate(ims)]; s.save(sys.argv[1])
