import cv2,numpy as np,sys,os
a,b=int(sys.argv[1]),int(sys.argv[2]); O='/root/work/fr_final'; p=None;d=[];ix=[]
for i in range(a,b):
    f=f'{O}/f_{i:05d}.png'
    if not os.path.exists(f): p=None; continue
    m=cv2.resize(cv2.imread(f),(135,240),interpolation=cv2.INTER_AREA).astype(np.float32)
    if p is not None: d.append(abs(m-p).mean()); ix.append(i)
    p=m
d=np.array(d); 
for j in range(1,len(d)-1):
    r=d[j]/(max(d[j-1],d[j+1])+.3)
    if r>1.6 and d[j]>1.5: print(ix[j],round(ix[j]/30,2),'spike',round(float(d[j]),1),'nb',round(float(d[j-1]),1),round(float(d[j+1]),1))
print('n',len(d),'mean',d.mean().round(2),'max',d.max().round(1),ix[int(d.argmax())])
