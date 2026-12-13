import numpy as np, json, re
P='/root/.cache/huggingface/hub/models--m3hrdadfi--wav2vec2-large-xlsr-persian-v3/snapshots/f3ceecb54fc81bb796f1565429bcf5599cd0e24d'
voc=json.load(open(P+'/vocab.json')); inv={v:k for k,v in voc.items()}
lp=np.load('/root/work/ctc_lp.npy'); B=voc['<pad>']; DT=0.02001248699271592
g=lp.argmax(1); s=[]; prev=-1
for x in g:
    if x!=prev and x!=B: s.append(inv[x])
    prev=x
print('greedy:',''.join(s).replace('|',' '))
L=json.load(open('/root/repo/revayat-ensan/projects/derakht-behesht/transcript/words.json'))
MAP={'ي':'ی','ك':'ک','ة':'ه','ى':'ی','أ':'ا','إ':'ا','ٱ':'ا','ؤ':'و'}
def norm(w):
    w=''.join(MAP.get(c,c) for c in w)
    w=re.sub('[ً-ٰٟ«»\\.:؛؟،!]','',w).replace('‌','')
    return [c for c in w if c in voc]
words=[(li,wi,x['w'],norm(x['w'])) for li,l in enumerate(L) for wi,x in enumerate(l['words'])]
tok=[]; wid=[]
for k,(li,wi,w,cs) in enumerate(words):
    if k: tok.append(voc['|']); wid.append(-1)
    for c in cs: tok.append(voc[c]); wid.append(k)
T,N=lp.shape[0],len(tok)
# CTC viterbi with blanks: states 2N+1
S=2*N+1; lab=np.full(S,B); lab[1::2]=tok
NEG=-1e18; dp=np.full((T,S),NEG); bp=np.zeros((T,S),np.int16)
dp[0,0]=lp[0,B]; dp[0,1]=lp[0,lab[1]]
allow2=np.zeros(S,bool); 
for s_ in range(2,S):
    allow2[s_]= lab[s_]!=B and lab[s_]!=lab[s_-2]
for t in range(1,T):
    a0=dp[t-1]; a1=np.concatenate([[NEG],dp[t-1,:-1]]); a2=np.concatenate([[NEG,NEG],dp[t-1,:-2]]); a2=np.where(allow2,a2,NEG)
    st=np.stack([a0,a1,a2]); k=st.argmax(0); dp[t]=st.max(0)+lp[t,lab]; bp[t]=k
s_=S-1 if dp[-1,S-1]>dp[-1,S-2] else S-2
path=[0]*T
for t in range(T-1,-1,-1):
    path[t]=s_; s_-=bp[t,s_]
# word spans
span={}
for t,s_ in enumerate(path):
    if s_%2==1:
        k=wid[(s_-1)//2]
        if k>=0: span.setdefault(k,[t,t]); span[k][1]=t
out=[]
for k,(li,wi,w,cs) in enumerate(words):
    a,b=span[k]; out.append((li,wi,w,round(a*DT,2),round((b+1)*DT,2)))
json.dump(out,open('/root/work/fa_words.json','w'),ensure_ascii=False)
for (li,wi,w,a,b) in out:
    o=L[li]['words'][wi]; print(li+1,w,'FA',a,b,' whisper',o['start'],o['end'],' d=%+.2f'%(a-o['start']))
