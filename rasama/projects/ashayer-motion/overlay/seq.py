"""ترکیب دنباله و ساخت ویدیو: seq.py <پوشهٔ رندر> <پوشهٔ خروجی> <فریم اول> <فریم آخر> <گام> <عرض خروجی>  (چهار فرایند؛ MB=0 بدون تاری حرکت)"""
import sys,os,cv2
from multiprocessing import Pool
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
d,o=sys.argv[1:3]; f0,f1,st,w=map(int,sys.argv[3:7]); argv=sys.argv; sys.argv=['x']
def one(f):
    global comp
    import comp; cv2.setNumThreads(1); fn=f'{o}/{f:04d}.jpg'; r=f'{d}/{f:04d}.png'
    if os.path.exists(fn) or (f>=63 and not os.path.exists(r)): return 0
    if f>=63 and os.environ.get('MB','1')=='1': from mblur import mblur; r=mblur(d,f)
    im=comp.compose(f/30+1e-6,r); im=im if w==1080 else cv2.resize(im,(w,w*16//9),interpolation=cv2.INTER_AREA); cv2.imwrite(fn[:-4]+'.t.jpg',im,[cv2.IMWRITE_JPEG_QUALITY,97]); os.replace(fn[:-4]+'.t.jpg',fn); return 1
if __name__=='__main__':
    os.makedirs(o,exist_ok=True)
    with Pool(int(os.environ.get('N','4'))) as p: print('done',sum(p.imap_unordered(one,range(f0,f1+1,st),4)))
