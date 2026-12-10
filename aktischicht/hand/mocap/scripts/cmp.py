from PIL import Image,ImageDraw;import sys
v,rd,ts,out=sys.argv[1],sys.argv[2],[float(x) for x in sys.argv[3].split(',')],sys.argv[4]
sheet=Image.new('RGB',(848*2,239*((len(ts)+1)//2)))
for k,t in enumerate(ts):
    ref=Image.open(f'/home/claude/work/ref/{v}/f_{int(t*2)+1:03d}.jpg').convert('RGB').resize((424,239))
    me=Image.open(f'{rd}/f_{int(t*30):04d}.png').convert('RGB').resize((424,239))
    x=(k%2)*848;y=(k//2)*239;sheet.paste(ref,(x,y));sheet.paste(me,(x+424,y));ImageDraw.Draw(sheet).text((x+4,y+4),f'{t}s',fill=(255,0,0))
sheet.save(out,quality=85)
