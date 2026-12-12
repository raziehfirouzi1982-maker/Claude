import sys, wave, json, numpy as np, sherpa_onnx, difflib, re
D='/root/work/sherpa-onnx-whisper-small/'
import glob
enc=sorted(glob.glob(D+'*encoder*int8*.onnx'))[0]; dec=sorted(glob.glob(D+'*decoder*int8*.onnx'))[0]; tok=glob.glob(D+'*tokens.txt')[0]
rec=sherpa_onnx.OfflineRecognizer.from_whisper(encoder=enc,decoder=dec,tokens=tok,language='fa',task='transcribe',num_threads=4)
w=wave.open('/root/work/n.wav'); x=np.frombuffer(w.readframes(w.getnframes()),dtype=np.int16).astype(np.float32)/32768
sr=16000; WIN=3.0; HOP=0.5
hyps=[]
t=0.0
while t < len(x)/sr-0.5:
    seg=x[int(t*sr):int((t+WIN)*sr)]
    s=rec.create_stream(); s.accept_waveform(sr,seg); rec.decode_stream(s)
    txt=s.result.text.strip()
    hyps.append((t,txt)); print(f'{t:5.1f} {txt}',flush=True)
    t+=HOP
json.dump(hyps,open('/root/work/hyps.json','w'),ensure_ascii=False)
