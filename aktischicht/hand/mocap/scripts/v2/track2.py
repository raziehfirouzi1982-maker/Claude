import sys, json, numpy as np, cv2, mediapipe as mp
from mediapipe.tasks import python as mpt
from mediapipe.tasks.python import vision
src, out = sys.argv[1], sys.argv[2]
opts = vision.HandLandmarkerOptions(base_options=mpt.BaseOptions(model_asset_path='/home/claude/work/track/hl.task'),
    running_mode=vision.RunningMode.IMAGE, num_hands=2, min_hand_detection_confidence=0.15, min_hand_presence_confidence=0.15)
lm = vision.HandLandmarker.create_from_options(opts)
cap = cv2.VideoCapture(src); fps = cap.get(cv2.CAP_PROP_FPS); W = int(cap.get(3)); H = int(cap.get(4))
CROPS = [(0, 0, 1, 1, 1.0), (0, 0, .62, 1, 1.6), (.38, 0, 1, 1, 1.6), (0, .35, 1, 1, 1.6), (.3, .3, 1, 1, 1.6), (.15, 0, .85, .75, 1.6)]
frames = []; i = 0
while True:
    ok, fr = cap.read()
    if not ok: break
    rgb = cv2.cvtColor(fr, cv2.COLOR_BGR2RGB); cands = []
    for (x0, y0, x1, y1, sc) in CROPS:
        c = rgb[int(y0*H):int(y1*H), int(x0*W):int(x1*W)]
        cw, ch = c.shape[1], c.shape[0]
        if sc != 1: c = cv2.resize(c, (int(cw*sc), int(ch*sc)), interpolation=cv2.INTER_CUBIC)
        r = lm.detect(mp.Image(image_format=mp.ImageFormat.SRGB, data=np.ascontiguousarray(c)))
        for k in range(len(r.hand_landmarks)):
            img = [[(p.x*cw + x0*W)/W, (p.y*ch + y0*H)/H, p.z*cw/W] for p in r.hand_landmarks[k]]
            cands.append({'label': r.handedness[k][0].category_name, 'score': r.handedness[k][0].score, 'img': img,
                          'world': [[p.x, p.y, p.z] for p in r.hand_world_landmarks[k]]})
    # cluster duplicates
    groups = []
    for c in cands:
        P = np.array(c['img'])[:, :2]
        for g in groups:
            if np.mean(np.linalg.norm(np.array(g[0]['img'])[:, :2] - P, axis=1)) < 0.05: g.append(c); break
        else: groups.append([c])
    hs = []
    for g in groups:
        img = np.median([x['img'] for x in g], 0); wl = np.median([x['world'] for x in g], 0)
        lab = max(set(x['label'] for x in g), key=lambda l: sum(x['score'] for x in g if x['label'] == l))
        hs.append({'label': lab, 'n': len(g), 'img': img.tolist(), 'world': wl.tolist()})
    frames.append(hs); i += 1
    if i % 100 == 0: print(i, flush=True)
json.dump({'fps': fps, 'w': W, 'h': H, 'frames': frames}, open(out, 'w'))
n = [len(f) for f in frames]; print('frames', len(frames), 'hands hist', np.bincount(n))
