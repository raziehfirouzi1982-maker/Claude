# Model optimisation tools (only needed to ADD or REGENERATE models)

Node ≥ 18 with `npm i @gltf-transform/core @gltf-transform/functions @gltf-transform/extensions draco3dgltf meshoptimizer sharp`.

| Script | What it does |
|---|---|
| `lib.mjs` | shared helpers: read (Draco-aware), `optimize()` = dedup → weld → meshopt simplify → WebP textures → quantise → prune |
| `classify.mjs` | name-based layer classifier for the Z-Anatomy body (bone / muscle / soft / cartilage) |
| `bodyparts.mjs <body.glb> <outDir> [part]` | splits the full body into `head, spine, ribcage, pelvis, arm, hand, leg, foot` (+ `body_full`) by world position |
| `organs.mjs <srcDir> <outDir>` | simplifies the five organ GLBs (heart, lung, liver, kidney, stomach) |
| `tumor.mjs <in.glb> <out.glb>` | simplifies the dividing-tumor model (`divide_within_-_medical.glb` in Human-Organ3D) |

After adding a `.glb` to `assets/models/`, add an entry to `assets/catalog.json`
(`key, fa, en, kind, file, aliases, layers, skin_route`). Keep every model below ~1.5 MB so the generated HTML stays light.
