# Licences & attribution — narinteb-medical-3d

The `.glb` files in `models/` are **modified (derived) versions** of third-party models: they were split into
anatomical parts, simplified, re-quantised and texture-compressed to be light enough for a Claude Skill.

## 1. Body / skeleton / muscle models — CC BY-SA 4.0
Files: `body_full.glb`, `head.glb`, `spine.glb`, `ribcage.glb`, `pelvis.glb`, `arm.glb`, `hand.glb`, `leg.glb`, `foot.glb`

* Source file: `body.glb` from <https://github.com/hpfrei/body-anatomy-3d-viewer> (Copyright © 2026 hpfrei, CC BY-SA 4.0).
* Underlying anatomical data: **Z-Anatomy** — <https://www.z-anatomy.com/> (CC BY-SA 4.0), as stated by that repository.
* Changes made: mesh split by anatomical region and layer (bone / muscle / soft tissue / cartilage), mesh simplification,
  Draco → plain glTF re-encoding with `KHR_mesh_quantization`.
* **ShareAlike:** these derived files must stay under **CC BY-SA 4.0** and keep this attribution when redistributed.
  Licence text: <https://creativecommons.org/licenses/by-sa/4.0/>

## 2. Organ models — ⚠️ per-model licence NOT stated by the source repository
Files: `heart.glb`, `lung.glb`, `liver.glb`, `kidney.glb`, `stomach.glb`, `tumor.glb`

* Source: <https://github.com/yihalem123/Human-Organ3D> (the repository README says "MIT"; the repo itself is only a viewer).
* The GLB files are Sketchfab exports (node names such as `Sketchfab_model`), so **each model originally carries its own
  Sketchfab licence** (frequently CC BY or CC BY-NC) that the repository does not list.
* **Before publishing a commercial / advertising video, check the original Sketchfab page of every organ model you use**
  and add the author credit that its licence requires. Changes made: mesh simplification, WebP texture compression, quantisation.

## 3. Libraries & fonts embedded in the generated HTML
| Component | Licence |
|---|---|
| three.js r160 (`assets/vendor/three-bundle.min.js`, includes GLTFLoader, DecalGeometry, RoomEnvironment, BufferGeometryUtils) | MIT — © three.js authors |
| Vazirmatn (subset in `assets/fonts/`) | SIL OFL 1.1 — see `assets/fonts/Vazirmatn-OFL.txt` |

## 4. Brand assets
`assets/brand/narinteb-logo.png` is the Narin Teb / Nano Narin Teb logo taken from this repository (`nareen-tib/logo/`); it stays the property of its owner.

## 5. Ideas / patterns
The Three.js animation patterns (self-contained HTML + `build.py` template pipeline, procedural props, deterministic timelines) were inspired by
<https://github.com/artemnovitckii/claude-animation-skills> (MIT). No code was copied verbatim.
