import numpy as np,json,glob
import sys;sys.path.insert(0,'v2')
from lines import T
d=glob.glob('omni/*/')[0];V={}
for i,l in enumerate(open(d+'tokens.txt',encoding='utf8')):
    t=l.rstrip('\n').rsplit(' ',1)[0];V.setdefault(t,i)
EQ={'ک':'کك','ی':'یيى','ه':'هةحۀ','ح':'حه','ق':'قغ','غ':'غق','ز':'زظذض','ظ':'ظز','س':'سصث','ص':'صس','ع':'عا','ت':'تط','ط':'طت','ؤ':'ؤو','أ':'أا','آ':'آا','ا':'اآ'}
SP=V.get(' ',V.get('▁'));print('space',SP)
seg=[(0,28.28),(28.28,48.5),(48.5,75.9),(75.9,101.63)];OUT=[]
for (b,e),L in zip(seg,T.split('\n')):
    lp=np.load(f'lp_{b}.npy');dt=(e-b)/lp.shape[0]
    W=[];states=[]  # هر حالت: مجموعهٔ شناسه‌ها، شمارهٔ کلمه
    for gi,g in enumerate(L.split('|')):
        for w in g.split():
            hot=w.startswith('*');w=w.lstrip('*');k=len(W);dsp,_,sp_=w.partition('~');w=sp_ or dsp;W.append((gi,dsp.replace('_','\u00a0'),hot))
            if states:states.append(([SP],-1))
            for ch in w.replace('‌','').replace('ٔ','').replace('؟','').replace('.',''):
                states.append(([V[c] for c in EQ.get(ch,ch) if c in V],k))
    N=len(states);S=2*N+1;TT=lp.shape[0];E=np.empty((TT,S));E[:,0::2]=lp[:,[0]]
    for i,(ids,k) in enumerate(states):E[:,2*i+1]=lp[:,ids].max(1)
    # فاصله اختیاری
    dp=np.full((TT,S),-1e18);bp=np.zeros((TT,S),int);dp[0,0]=E[0,0];dp[0,1]=E[0,1]
    opt=[k==-1 for _,k in states]
    for t in range(1,TT):
        for s_ in range(S):
            c=[(dp[t-1,s_],s_)]
            if s_>0:c.append((dp[t-1,s_-1],s_-1))
            if s_>1 and s_%2==1 and set(states[s_//2][0])!=set(states[s_//2-1][0]):c.append((dp[t-1,s_-2],s_-2))
            if s_>3 and s_%2==1 and opt[s_//2-1]:c+= [(dp[t-1,s_-3],s_-3),(dp[t-1,s_-4],s_-4)] if s_>=4 else []
            m=max(c);dp[t,s_]=m[0]+E[t,s_];bp[t,s_]=m[1]
    s_=S-1 if dp[-1,S-1]>dp[-1,S-2] else S-2;print('score/frame',dp[-1,s_]/TT);P=[]
    for t in range(TT-1,-1,-1):P.append(s_);s_=bp[t,s_]
    P=P[::-1];sp={}
    for t,s_ in enumerate(P):
        if s_%2 and states[s_//2][1]>=0:k=states[s_//2][1];sp.setdefault(k,[t,t])[1]=t
    gs={}
    for k,(gi,w,hot) in enumerate(W):
        a,z=sp[k];gs.setdefault(gi,[]).append((w,round(b+a*dt,2),round(b+(z+1)*dt,2),hot))
    OUT+=list(gs.values())
json.dump(OUT,open('words.json','w'),ensure_ascii=False)
for g in OUT:print(g[0][1],g[-1][2],' '.join(f'{w}@{a}' for w,a,z,h in g))
