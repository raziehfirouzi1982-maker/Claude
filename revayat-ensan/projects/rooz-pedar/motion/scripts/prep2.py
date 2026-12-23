from cut import *
import json
OFF.update(json.load(open('lay/off.json')))
I=cv2.imread('src/family.jpg');S=I.shape
k=polymask(S,[(1149,399),(1205,386),(1263,399),(1260,463),(1205,472),(1151,462)],False)
save('fam_kaaba',I,cv2.GaussianBlur(k,(0,0),.8))
t=cv2.imread('lay/fam_land.png',-1);x0,y0,x1,y1=OFF['fam_land'];J=cv2.resize(t[...,:3],(x1-x0,y1-y0),interpolation=cv2.INTER_AREA);F=I.copy();F[y0:y1,x0:x1]=J
P=inpaint(F,polymask(S,[(1142,378),(1270,378),(1270,476),(1142,476)],False),12,2)
m=cv2.resize(t[...,3],(x1-x0,y1-y0),interpolation=cv2.INTER_AREA);M=np.zeros(S[:2],np.uint8);M[y0:y1,x0:x1]=m
save('fam_land0',P,M);json.dump(OFF,open('lay/off.json','w'))
