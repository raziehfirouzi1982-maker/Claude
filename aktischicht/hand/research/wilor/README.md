# WiLoR + fit3 (2026-12-11)
- WiLoR (github.com/rolpotamias/WiLoR, weights from HF space rolpotamias/WiLoR) run on CPU, **backbone only, MANO-free** (no MANO_RIGHT.pkl): per-detection MANO rotations + weak-persp camera (`scripts/run_wilor.py`, ~1.4 s/frame on 4 CPUs; needs pyrender stub, TORCH_FORCE_NO_WEIGHTS_ONLY_LOAD=1 for detector.pt, pip dill).
- 3D joints = numpy FK of WiLoR rotations on a surrogate rest skeleton = the project rig's right hand rotated into MANO's frame (`wfk.py`; R0 solved from 2D agreement with MediaPipe, `wcal.json`).
- `augment.py`: MediaPipe `world` landmarks replaced by WiLoR joints (bone directions for fit3); WiLoR-only hands (hidden under foil) added as candidates with 2D offset interpolated from matched frames. Then unchanged `fit3.py` (02: FIXSCALE=0.945; 03: auto).
- Result: 02 R valid 563/629 (was 350), L 622/629, median 2D err L 7.3 / R 8.1 px. 03 L 500/500 6.8 px, R 463/500 (was 437) 10.2 px.
- `mocap_wilor.glb` (clips REF02/REF03, same names as mocap/mocap.glb), `overlay_wilor.mp4` (50% overlay + side view).
- Limits: refinement head skipped (needs MANO mesh) so per-frame pose is WiLoR's coarse estimate; right hand in 02 ~10-12 s and 03 ~12 s still partly offset/missing; 03 L/R scale 1.14 vs 1.01.
- License: WiLoR is CC-BY-NC-ND (non-commercial).
