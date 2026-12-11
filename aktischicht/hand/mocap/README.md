# Hand mocap from reference videos 02 / 03
- `mocap.glb`: same rig/names as `hand_rigged.glb` (long forearm), clips **REF02** (21 s) and **REF03** (16.7 s), 30 fps, solved from every frame with MediaPipe HandLandmarker + retarget to the 22-bone rig.
- Frame: camera top-down (glTF −Y), table at y = −0.48 m.
- `hand_mocap_compare.mp4`: reference (left) vs 3D (right).
- Pipeline: scripts/track.py → prep.py (identity, gaps, depth, keys.json overrides) → retarget.py (Blender) → rend.js (three.js render).

## v2 (exact 2D fit)
- Re-tracked with zoomed crops (scripts/v2/track2.py), left/right identity by arm entry side.
- The rig's forward kinematics is fitted per frame to the 2D landmarks (scripts/v2/fit.py, refit.py: joint limits, temporal prior, depth lock for partly hidden hands), so the projected hand matches the video. Forearm aims at the arm's entry point in the frame (elbow.json).
- `hand_mocap_compare_v2.mp4`: reference | 3D | overlay. Render table at y = −0.56 m.

## v3 (natural): forearm-rooted fit with wrist ROM, DIP/PIP coupling, grasp prior (research/scripts/fit3.py, retarget3.py). mocap.glb = v3. Compare: hand_mocap_compare_v3.mp4.

## v4 (WiLoR): WiLoR 3D joints (CPU, no MANO) replace MediaPipe world landmarks in fit3 (research/wilor/). mocap.glb = v4. Compare: hand_mocap_compare_v4.mp4. WiLoR weights are CC-BY-NC-ND (non-commercial).
