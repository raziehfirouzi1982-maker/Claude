import numpy as np, json, torch, subprocess, unicodedata
from transformers import Wav2Vec2ForCTC
P='/root/.cache/huggingface/hub/models--m3hrdadfi--wav2vec2-large-xlsr-persian-v3/snapshots/f3ceecb54fc81bb796f1565429bcf5599cd0e24d'
voc=json.load(open(P+'/vocab.json')); print(sorted(voc.keys()))
a=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i','/root/work/audio_full.wav','-ac','1','-ar','16000','-f','s16le','-'],capture_output=True).stdout,np.int16).astype(np.float32)/32768
a=(a-a.mean())/(a.std()+1e-7)
m=Wav2Vec2ForCTC.from_pretrained(P).eval(); torch.set_num_threads(4)
with torch.inference_mode():
    lp=torch.log_softmax(m(torch.from_numpy(a)[None]).logits[0],-1).numpy()
np.save('/root/work/ctc_lp.npy',lp); print(lp.shape, len(a)/16000/lp.shape[0])
