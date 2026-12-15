import sys, json, numpy as np, cv2, mediapipe as mp
from mediapipe.tasks import python as mpt
from mediapipe.tasks.python import vision
src, out = sys.argv[1], sys.argv[2]
opts = vision.HandLandmarkerOptions(base_options=mpt.BaseOptions(model_asset_path='/home/claude/work/track/hl.task'),
    running_mode=vision.RunningMode.VIDEO, num_hands=2, min_hand_detection_confidence=0.3, min_hand_presence_confidence=0.3, min_tracking_confidence=0.3)
lm = vision.HandLandmarker.create_from_options(opts)
cap = cv2.VideoCapture(src); fps = cap.get(cv2.CAP_PROP_FPS); W = int(cap.get(3)); H = int(cap.get(4))
frames = []; i = 0
while True:
    ok, fr = cap.read()
    if not ok: break
    img = mp.Image(image_format=mp.ImageFormat.SRGB, data=cv2.cvtColor(fr, cv2.COLOR_BGR2RGB))
    r = lm.detect_for_video(img, int(i * 1000 / fps))
    hs = []
    for k in range(len(r.hand_landmarks)):
        hs.append({'label': r.handedness[k][0].category_name, 'score': r.handedness[k][0].score,
                   'img': [[p.x, p.y, p.z] for p in r.hand_landmarks[k]],
                   'world': [[p.x, p.y, p.z] for p in r.hand_world_landmarks[k]]})
    frames.append(hs); i += 1
json.dump({'fps': fps, 'w': W, 'h': H, 'frames': frames}, open(out, 'w'))
n = [len(f) for f in frames]; print(src[-12:], 'frames', len(frames), 'fps', round(fps, 2), '0/1/2 hands', n.count(0), n.count(1), n.count(2))
