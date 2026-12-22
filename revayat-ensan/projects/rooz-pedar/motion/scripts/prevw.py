import sys
from trans import *
from multiprocessing import Pool
J=[('a','star',1.1,None),('b','star',6.5,None),('c','tr',.62,('arch','star','five')),('d','five',6,None),('e','family',5.5,None),('f','crack',3.9,None),('g','crack',7.2,None),('m','crack',5.0,None),('h','tawaf',6.5,None),('i','father',6.5,None),('j','world',6.5,None),('k','tr',.66,('arch','father','world')),('l','end',4.6,None)]
def r(j):
    n,a,t,x=j;Sf=surf(W,H);c=Sf.getCanvas()
    if a=='tr':compose(c,x[0],t,lambda c:S[x[1]](c,9,13.),lambda c:S[x[2]](c,2.6,13.))
    else:S[a](c,t,13.)
    if a=='end':text(c,layout([('روز',1.6),('پدر',1.9),('مبارک',2.3)],430,size=104,hot=(1,)),t,99)
    im=post(Sf.toarray(colorType=skia.kBGRA_8888_ColorType),t);cv2.imwrite(f'prev/P_{n}.jpg',im,[1,93]);return im
if __name__=='__main__':
    with Pool(4) as p:I=p.map(r,J,1)
    w,h=540,960;g=14;I=I[:7]+I[8:]
    o=np.full((3*h+4*g,4*w+5*g,3),(40,30,6),np.uint8)
    for i,im in enumerate(I[:12]):
        y,x=g+(i//4)*(h+g),g+(i%4)*(w+g);o[y:y+h,x:x+w]=cv2.resize(im,(w,h),interpolation=cv2.INTER_AREA)
    cv2.imwrite('prev/sheetP.jpg',o,[1,92])
