import sys, glob
from PIL import Image, ImageDraw
fs=sorted(glob.glob('/root/prev/t*.jpg')) if len(sys.argv)<3 else sys.argv[2:]
w=270;h=480;n=len(fs);cols=min(n,8)
c=Image.new('RGB',(cols*w,((n+cols-1)//cols)*(h+20)),'black')
for i,f in enumerate(fs):
    im=Image.open(f).resize((w,h)); x=(i%cols)*w;y=(i//cols)*(h+20)
    c.paste(im,(x,y+20)); ImageDraw.Draw(c).text((x+4,y+3),f.split('/')[-1],fill='white')
c.save(sys.argv[1])
