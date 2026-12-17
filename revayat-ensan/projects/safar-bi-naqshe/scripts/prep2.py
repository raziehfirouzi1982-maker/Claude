import json
story=json.load(open('/root/work/data/story.json')); words=json.load(open('/root/work/data/words.json'))
focus={1:0.72,2:0.75,3:1.0,4:0.5,5:0.35,6:0.4,7:0.45,8:0.15,9:0.3}
NP=len(story)
raw_first=[min(w['s'] for w in words if w['p']==i) for i in range(NP)]
raw_last=[max(w['e'] for w in words if w['p']==i) for i in range(NP)]
COVER_S,COVER_D=1.75,1.4
D=1.3          # page turn duration
SETTLE=0.5     # pause after page fully open before voice
HOLD=0.85      # pause after last word before turning
off=[];turns=[dict(kind='cover',s=COVER_S,d=COVER_D)]
off.append(COVER_S+COVER_D+0.55-raw_first[0])
for i in range(1,NP):
    lastv=raw_last[i-1]+off[i-1]
    T=lastv+HOLD
    turns.append(dict(kind='page',s=round(T,3),d=D))
    off.append(T+D+SETTLE-raw_first[i])
# audio segments (raw in/out, video at)
segs=[]
for i in range(NP):
    a=raw_first[i]-0.18 if i>0 else 0.0
    a=max(a,(raw_last[i-1]+raw_first[i])/2 if i>0 else 0)
    b=raw_last[i]+0.35 if i<NP-1 else min(raw_last[i]+1.6,90.0)
    if i<NP-1: b=min(b,(raw_last[i]+raw_first[i+1])/2)
    segs.append(dict(a=round(a,3),b=round(b,3),at=round(a+off[i],3)))
pages=[]
for pi,p in enumerate(story):
    A=off[pi]; groups=[]
    for gi,g in enumerate(p['groups']):
        lines=[]
        for li,l in enumerate(g):
            ws=[w for w in words if w['p']==pi and w['g']==gi and w['l']==li]
            out=[];k=0
            for row,seg in enumerate(l['s'].split('\n')):
                for t in seg.split():
                    w=ws[k]; out.append(dict(t=t,s=round(w['s']+A,3),e=round(w['e']+A,3),row=row)); k+=1
            lines.append(dict(kind=l['t'],who=l.get('who'),words=out,s=out[0]['s'],e=out[-1]['e']))
        groups.append(dict(lines=lines,s=lines[0]['s'],e=lines[-1]['e']))
    pages.append(dict(img=p['img'],focus=focus[p['img']],groups=groups,s=groups[0]['s'],e=groups[-1]['e']))
for p in pages:
    for gi,g in enumerate(p['groups']):
        if gi+1<len(p['groups']):
            nxt=p['groups'][gi+1]['s']
            g['out']=round(max(g['e']+0.1, nxt-0.62),3)
            p['groups'][gi+1]['inAt']=round(g['out']+0.38,3)
closeS=round(pages[-1]['e']+1.6,3)
turns.append(dict(kind='close',s=closeS,d=1.5))
END=round(closeS+1.5+3.4,3)
data=dict(end=END,pages=pages,turns=turns,segs=segs)
json.dump(data,open('/root/motion/src/data.json','w'),ensure_ascii=False,indent=1)
for t in turns: print(t)
for i,s in enumerate(segs): print(i,s, 'firstword',pages[i]['s'], 'turnEnd', turns[i]['s']+turns[i]['d'])
print('END',END,'frames',round(END*30))
