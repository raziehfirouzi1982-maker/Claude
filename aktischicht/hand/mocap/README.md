# Hand mocap from reference videos 02 / 03
- `mocap.glb`: same rig/names as `hand_rigged.glb` (long forearm), clips **REF02** (21 s) and **REF03** (16.7 s), 30 fps, solved from every frame with MediaPipe HandLandmarker + retarget to the 22-bone rig.
- Frame: camera top-down (glTF −Y), table at y = −0.48 m.
- `hand_mocap_compare.mp4`: reference (left) vs 3D (right).
- Pipeline: scripts/track.py → prep.py (identity, gaps, depth, keys.json overrides) → retarget.py (Blender) → rend.js (three.js render).
