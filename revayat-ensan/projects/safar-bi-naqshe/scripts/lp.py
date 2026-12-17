import numpy as np, json, torch, subprocess, sys
from huggingface_hub import snapshot_download
from transformers import Wav2Vec2ForCTC
P=snapshot_download('m3hrdadfi/wav2vec2-large-xlsr-persian-v3')
print(P)
a=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',sys.argv[1],'-ac','1','-ar','16000','-f','s16le','-'],capture_output=True).stdout,np.int16).astype(np.float32)/32768
m=Wav2Vec2ForCTC.from_pretrained(P).eval(); torch.set_num_threads(4)
out=[]; CH=16000*20; OV=16000*2
# chunked to save memory: 20s chunks with 2s overlap
lps=[]
pos=0
with torch.inference_mode():
    x=torch.from_numpy((a-a.mean())/(a.std()+1e-7))[None]
    lp=torch.log_softmax(m(x).logits[0],-1).numpy()
np.save('/root/work/ctc_lp.npy',lp); print(lp.shape, len(a)/16000/lp.shape[0]); open('/root/work/model_path.txt','w').write(P)
