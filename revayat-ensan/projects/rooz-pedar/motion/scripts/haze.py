from cut import *
import json
OFF.update(json.load(open('lay/off.json')))
I=cv2.imread('src/world.jpg');S=I.shape
m=polymask(S,[(430,300),(455,230),(520,165),(600,133),(700,110),(840,102),(980,110),(1080,132),(1170,172),(1230,222),(1262,275),(1300,340),(1280,430),(1000,440),(640,440),(480,420),(400,360)])
save('wor_map',I,cv2.GaussianBlur(m,(0,0),13))
I=cv2.imread('src/five.jpg')
m=polymask(S,[(470,400),(520,372),(600,392),(700,400),(841,405),(980,400),(1090,392),(1170,372),(1220,395),(1250,470),(1100,520),(841,530),(600,520),(440,470)])
save('five_haze',I,cv2.GaussianBlur(m,(0,0),13))
I=cv2.imread('src/father.jpg')
m=polymask(S,[(560,330),(700,280),(850,262),(1000,280),(1110,330),(1120,420),(850,440),(560,420)])
J=inpaint(I,cv2.resize(cv2.imread('lay/fat_fig.png',-1)[...,3],None,fx=.5,fy=.5) if False else polymask(S,[(0,0),(1,0),(1,1)],False)) if False else I
json.dump(OFF,open('lay/off.json','w'))
