# WiLoR backbone (MANO-free): per-frame detections -> MANO rotmats + weak-persp cam, saved for numpy FK later
import sys, os, json, time, numpy as np, torch, cv2
sys.path.insert(0, '/home/user/wilor_src'); os.chdir('/home/user/wilor_src')
import wilor.models.wilor as WM
class Stub(torch.nn.Module):
    def __init__(s, *a, **k): super().__init__(); s.faces = np.zeros((1, 3), int)
WM.MANO = Stub
from wilor.models import load_wilor
from wilor.datasets.vitdet_dataset import ViTDetDataset
from ultralytics import YOLO
torch.set_num_threads(int(os.environ.get('NT', '4')))
model, cfg = load_wilor('/home/user/wdl/wilor_final.ckpt', './pretrained_models/model_config.yaml'); model.eval()
det = YOLO('/home/user/wdl/detector.pt')
vid, out = sys.argv[1], sys.argv[2]
cap = cv2.VideoCapture(vid); W = int(cap.get(3)); H = int(cap.get(4)); FL = cfg.EXTRA.FOCAL_LENGTH / cfg.MODEL.IMAGE_SIZE * max(W, H)
res = []; i = 0; t0 = time.time()
while True:
    ok, img = cap.read()
    if not ok: break
    d = det(img, conf=0.25, verbose=False)[0]; fr = []
    if len(d):
        boxes = d.boxes.data.cpu().numpy(); B = boxes[:, :4]; R = d.boxes.cls.cpu().numpy()
        ds = ViTDetDataset(cfg, img, B, R, rescale_factor=2.0)
        batch = torch.utils.data.default_collate([ds[k] for k in range(len(ds))])
        with torch.no_grad():
            p, cam, _, _ = model.backbone(batch['img'][:, :, :, 32:-32])
        cam = cam.clone(); mul = 2 * batch['right'] - 1; cam[:, 1] = mul * cam[:, 1]
        bs = batch['box_size'] * cam[:, 0] + 1e-9; c = batch['box_center']
        t = torch.stack([2 * (c[:, 0] - W / 2) / bs + cam[:, 1], 2 * (c[:, 1] - H / 2) / bs + cam[:, 2], 2 * FL / bs], -1)
        for k in range(len(B)):
            fr.append({'right': int(R[k]), 'conf': float(boxes[k, 4]), 'box': B[k].tolist(),
                       'go': p['global_orient'][k].reshape(3, 3).tolist(), 'hp': p['hand_pose'][k].reshape(15, 3, 3).tolist(),
                       'betas': p['betas'][k].tolist(), 'cam_t': t[k].tolist()})
    res.append(fr); i += 1
    if i % 20 == 0: print(i, round((time.time() - t0) / i, 2), 's/frame', flush=True)
json.dump({'W': W, 'H': H, 'focal': FL, 'frames': res}, open(out, 'w'))
print('done', out)
