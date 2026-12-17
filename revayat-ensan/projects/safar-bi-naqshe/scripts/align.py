import numpy as np, json, re
P=open('/root/work/model_path.txt').read().strip()
voc=json.load(open(P+'/vocab.json')); inv={v:k for k,v in voc.items()}
lp=np.load('/root/work/ctc_lp.npy'); B=voc['<pad>']; DT=90.048/lp.shape[0]
g=lp.argmax(1); s=[]; prev=-1
for x in g:
    if x!=prev and x!=B: s.append(inv[x])
    prev=x
print('greedy:',''.join(s).replace('|',' '))
story=json.load(open('/root/work/data/story.json'))
MAP={'ي':'ی','ك':'ک','ة':'ه','ى':'ی','أ':'ا','إ':'ا','ٱ':'ا','ؤ':'و','آ':'آ'}
def norm(w):
    w=''.join(MAP.get(c,c) for c in w)
    w=re.sub('[\u064b-\u065f\u0670«»\\.:؛؟،!]','',w).replace('\u200c','')
    out=[c for c in w if c in voc]
    miss=[c for c in w if c not in voc]
    if miss: print('MISSING',w,miss)
    return out
words=[]
for pi,p in enumerate(story):
  for gi,gr in enumerate(p['groups']):
    for li,ln in enumerate(gr):
      for wi,w in enumerate(ln['s'].replace('\n',' ').split()):
        words.append(dict(p=pi,g=gi,l=li,w=wi,text=w,cs=norm(w)))
tok=[]; wid=[]
for k,x in enumerate(words):
    if k: tok.append(voc['|']); wid.append(-1)
    for c in x['cs']: tok.append(voc[c]); wid.append(k)
T,N=lp.shape[0],len(tok)
S=2*N+1; lab=np.full(S,B); lab[1::2]=tok
NEG=-1e18; dp=np.full((T,S),NEG); bp=np.zeros((T,S),np.int8)
dp[0,0]=lp[0,B]; dp[0,1]=lp[0,lab[1]]
allow2=np.zeros(S,bool)
for s_ in range(2,S): allow2[s_]= lab[s_]!=B and lab[s_]!=lab[s_-2]
for t in range(1,T):
    a0=dp[t-1]; a1=np.concatenate([[NEG],dp[t-1,:-1]]); a2=np.concatenate([[NEG,NEG],dp[t-1,:-2]]); a2=np.where(allow2,a2,NEG)
    st=np.stack([a0,a1,a2]); k=st.argmax(0); dp[t]=st.max(0)+lp[t,lab]; bp[t]=k
s_=S-1 if dp[-1,S-1]>dp[-1,S-2] else S-2
path=[0]*T
for t in range(T-1,-1,-1):
    path[t]=s_; s_-=int(bp[t,s_])
span={}
for t,s_ in enumerate(path):
    if s_%2==1:
        k=wid[(s_-1)//2]
        if k>=0: span.setdefault(k,[t,t]); span[k][1]=t
for k,x in enumerate(words):
    a,b=span[k]; x['s']=round(a*DT,3); x['e']=round((b+1)*DT,3); del x['cs']
    # confidence: mean frame prob of chosen labels
json.dump(words,open('/root/work/data/words.json','w'),ensure_ascii=False,indent=0)
for x in words: print(x['p'],x['g'],x['l'],x['text'],x['s'],x['e'])
