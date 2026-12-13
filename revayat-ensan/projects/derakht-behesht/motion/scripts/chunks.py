import json
W=json.load(open('/root/repo/revayat-ensan/projects/derakht-behesht/transcript/words.json'))
def words(line,a,b):
    out=[]
    for x in W[line-1]['words'][a:b]:
        y=dict(x); y['w']=y['w'].replace('«','').replace('»',''); out.append(y)
    return out
CHUNKS=[
 dict(id='c1', w=words(1,0,5), t0=0.90, start=(650,655), head=185, style='god'),
 dict(id='c2', w=words(2,0,6), t0=3.88, start=(650,560), head=180, style='god'),
 dict(id='c3', w=words(3,0,4), t0=5.98, start=(650,592), head=182, style='verse'),
 dict(id='c4', w=words(4,0,5), t0=8.66, start=(640,610), head=178, style='god'),
 dict(id='c5', w=words(5,0,4), t0=12.28, start=(340,515), head=198, style='iblis'),
 dict(id='c6', w=words(5,4,10), t0=14.98, start=(650,705), head=198, style='iblis'),
 dict(id='c7', w=words(6,0,4), t0=16.92, start=(650,655), head=185, style='iverse'),
 dict(id='c8', w=words(6,4,8), t0=19.26, start=(650,420), head=175, style='iverse'),
 dict(id='c9', w=words(7,0,3), t0=21.58, start=(650,470), head=185, style='iblis'),
 dict(id='c10',w=words(7,3,6), t0=23.98, start=(650,650), head=190, style='iblis'),
 dict(id='c11',w=words(7,6,10),t0=26.30, start=(650,600), head=185, style='iblis'),
 dict(id='c12',w=words(8,0,4), t0=30.48, start=(650,500), head=190, style='end'),
 dict(id='c13',w=words(8,4,8), t0=31.86, start=(650,770), head=215, style='end'),
]
