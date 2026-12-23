import sys; from PIL import Image
o=sys.argv[1]; w=int(sys.argv[2]); n=int(sys.argv[3]); f=sys.argv[4:]; h=w*16//9; r=(len(f)+n-1)//n
s=Image.new('RGB',(n*(w+8),r*(h+8)),(60,60,60))
for i,p in enumerate(f): s.paste(Image.open(p).convert('RGB').resize((w,h),Image.LANCZOS),((i%n)*(w+8),(i//n)*(h+8)))
s.save(o,quality=92)
