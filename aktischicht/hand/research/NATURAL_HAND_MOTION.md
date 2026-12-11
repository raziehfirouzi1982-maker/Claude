# Natural human finger/hand motion — research + retarget recipe (aktischicht hand rig)

**خلاصه:** علت «آویزان» دیده شدن انگشت‌ها: (۱) مچ نسبت به ساعد هیچ قیدی نداشت (ساعد جدا و حدسی ساخته می‌شد، پس دست می‌توانست از مچ «بیفتد»)، (۲) ابهام عمق در فیت دوبعدی (کف دست رو به بالا/پایین و خم شدن انگشت به سمت دوربین/دور از آن در تصویر یکی است)، (۳) قیدهای مستقل هر مفصل به‌جای هماهنگی طبیعی انگشتان. فیت جدید (`fit3.py`) ساعد را ریشه می‌گیرد، مچ را با محدوده‌ی آناتومیک، انگشتان را با کوپلینگ DIP/PIP و هم‌حرکتی، تماس پینچ، و صاف‌سازی زمانی حل می‌کند.

## 1. Learned 3D hand estimators — what is reachable from this container
| model | weights host | status here |
|---|---|---|
| HaMeR (ViT-H, MANO) | utexas.edu tarball / Google Drive (safetensors mirror `Schmetzler/hamer_ckpt` README) | **blocked** (host not allowed); also needs MANO_RIGHT.pkl (registration at mano.is.tue.mpg.de) |
| WiLoR / wilor-mini | huggingface.co | **blocked** (huggingface.co not allowed) |
| MobRecon / HandOccNet / InterWild / minimal-hand | Google Drive | **blocked** |
| MediaPipe HandLandmarker (2D + metric 3D "world" landmarks) | storage.googleapis.com | **works** (used) |
No GitHub repo was found that hosts HaMeR/WiLoR weights in-repo or in releases (checked forks: Dimios45/WiLoR, chen-si-cs/AnyHand, ntvthuyen/hamer, RUreadyo/hamer).
**To unlock WiLoR (best CPU option, ~0.5–1 s/frame):** allow `huggingface.co` in the environment's network settings, or upload `wilor_final.ckpt` + `detector.pt` + `MANO_RIGHT.pkl` to the project. Its 21 camera-space joints then go straight into `fit3.py` in place of MediaPipe `world` (same 21-point order).

## 2. Anatomical numbers used (degrees; + = flexion)
| joint | full ROM (normative) | functional ADL | limit in fit3 |
|---|---|---|---|
| finger MCP flex | 80–87 (idx→little), hyperext ~20–45 passive | 61 (Hume 1990) / 19–71 (Bain 2015) | −20 … 90 |
| finger PIP | 104–107 | 60 / 23–86 | 0 … 105 |
| finger DIP | 66–70 | 39 / 10–64 | −10 … 75 |
| MCP abduction | ±20 (index/little larger) | — | idx −20…15, mid ±12, ring ±15, little −20…25 |
| thumb CMC flex/abd | ~50 | — | ±30–40 per axis |
| thumb MCP | 56–77 | 21 | −10 … 60 |
| thumb IP | 80 | 18 | −15 … 80 |
| wrist flex / ext | 80 / 70 | 40 / 40 (Ryu 1991); 5 flex–30 ext (Palmer 1985) | ext 55 … flex 60, prior = 15° extension |
| wrist radial / ulnar | 20 / 30 | 10 / 30 | ±25 |

## 3. Coupling and synergies (soft constraints in fit3)
- **DIP ≈ k·PIP**: free motion k = idx 0.52–0.77, mid 0.75, ring 0.52–0.75, little 0.57–0.80; in manipulation idx 0.44, mid 0.81 (−14° offset), ring 0.58, little 0.87 (PeerJ 2022 PMC9541616; Mentzel; Kim 2006; Rijpkema & Girard 1991 used 2/3). fit3: k = 0.60/0.75/0.60/0.80, weight 14 (lets DIP straighten in a pad pinch at a cost).
- **MCP→PIP synergy** (weak): PIP ≈ 1.1·MCP + 10°.
- **Finger enslaving** (Häger-Ross & Schieber 2000): ring and little move together most, then middle–ring. Residuals on MCP/PIP differences ring–little (9/7) and middle–ring (5/4).
- **Fan spread**: neighbouring abductions change together.
- **Postural synergies** (Santello et al. 1998): first 2 PCs explain >80 % of static grasp posture variance → a low-dimensional prior; fit3 uses a functional-grasp mean pose with the natural **cascade** (flexion increasing index→little: MCP 20/25/30/35, PIP 30/35/40/45, DIP 15/20/20/25) instead of "every joint 0.15 rad".
- **Thumb**: IP ≈ 0.5·MCP.

## 4. Grasp / contact for thin products (foil pouch, mold, lid)
- Pinch detected when thumb-tip ↔ index (or middle) tip are within 22 % of palm length in 2D → 3D tip distance pulled to 9 mm (foil/lid thickness + pad), weight 600/m.
- For thin plates: pad-to-pad pinch has DIP near 0 (soft coupling allows it); a "tray" hold (03, left hand under the mold, palm up, thumb over the edge) keeps fingers 10–30° flexed, never hyperextended.
- Further step (not yet done): attach the product mesh and add a penetration/contact term (finger pads on the plate surface).

## 5. Temporal behaviour
- Voluntary finger motion is < ~5–8 Hz; mocap jitter is above that. Pipeline: Hampel outlier rejection (7-frame, 3 MAD) → Gaussian σ = 1.2 frames for fingers (~5 Hz @30 fps), 2 for wrist, 3 for the forearm (slow segment).
- Two passes: pass 1 tracks forward with a previous-frame prior; pass 2 re-solves every frame anchored to the smoothed pass-1 sequence plus a smoothed depth track (removes "sinking" hands when partly occluded).
- Both hands share one hand-size scale (same person) — v2 had 0.82 vs 0.94, which pushed the right hand away from the camera.

## 6. Root cause of the "hanging" look in v2 and the fix
1. v2 fit the **wrist as a free root** and built the forearm afterwards toward the image edge → any wrist angle was allowed. fit3 makes the **forearm (lowerarm02) the root**; wrist = 2 DOF with the limits above and a functional-extension prior; the forearm must point within ~50° of the arm's entry side and slope down to the elbow.
2. Depth flips (palm up vs down, curl toward/away from camera) are resolved with MediaPipe world-landmark **bone directions** (scale-free) + the priors above.
3. Robust (pseudo-Huber) 2D loss so a few wrong landmarks under foil don't bend fingers.

## 7. Files
- `scripts/fit3.py` — the fitter (inputs: MediaPipe tracks `t??.json` video mode + `c??.json` multi-crop from `mocap/scripts/track.py`/`v2/track2.py`, `rig.json`, `elbow.json`). Output layout is in the JSON (`layout`).
- `scripts/retarget3.py` — Blender (`pip install bpy`): `python3 retarget3.py -- mocap REF02=fit3_02.json REF03=fit3_03.json` (needs hand_longarm.blend from mocap/scripts/longarm.py; path inside). Render check: `scripts/rall.sh` + `rend.js`/`index.html` (`VIEW=side` env for the 3D side view), `mkvid.py` builds overlay|side video.
- `fit3_02.json`, `fit3_03.json`, `mocap3.glb`, `overlay_fit3.mp4` (50 % overlay on the video) and `check_02.jpg`, `check_03.jpg` (overlay + side view stills). Retarget output was `mocap.glb`, saved here as `mocap3.glb` (clips REF02/REF03, same object/bone names as mocap/mocap.glb).

## Sources
- DIP/PIP kinematic linkage during manipulation: https://pmc.ncbi.nlm.nih.gov/articles/PMC9541616
- Finger ROM table (pooled): https://pmc.ncbi.nlm.nih.gov/articles/PMC4372184/table/tbl3 ; Hume 1990 / Bain 2015 functional ROM: https://digital.library.adelaide.edu.au/items/6980b88b-ecd1-4d54-9fb9-4330b359e4ad
- Wrist functional ROM (Ryu 1991): https://mayoclinic.elsevierpure.com/en/publications/functional-ranges-of-motion-of-the-wrist-joint/
- Postural synergies: Santello 2002 https://www.ece.uvic.ca/~bctill/papers/mocap/Santello_2002.pdf
- Neff & Seidel, hand animation from coupling: https://www.cs.ucdavis.edu/~neff/papers/amdo_06_NeffSeidel.pdf
- WiLoR https://github.com/rolpotamias/WiLoR ; HaMeR config mirror https://github.com/Schmetzler/hamer_ckpt

## 8. Validation result (2026-12-11)
- Median 2D reprojection error: 02 L 6.9 px, 02 R 9.5 px, 03 L 6.3 px, 03 R 9.7 px (848×478). Valid frames: 02 L 577/629, 02 R 350/629, 03 L 500/500, 03 R 437/500.
- Fixed: wrist no longer drops (ROM + forearm root), 02 9–14 s left palm-up hand now curls fingers around the product edge toward the camera, 03 left hand is palm-up under the mold with thumb over the edge, both hands same size/depth band.
- Still weak: right hand in 02 7–15 s (behind the foil, no reliable landmarks → interpolated; can cross the left forearm) and 03 R 10–14 s (fingertips only, depth pinned). Some grips read slightly over-curled in the side view. These need a learned 3D estimator (WiLoR) or a keyed pose for the hidden span.
