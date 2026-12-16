---
name: "character-rig-3d"
description: "Use for rigging 3D characters in Blender: skeleton, joint placement, Rigify, IK/FK, weight painting, face rigs, deformation tests and export."
---

# 3D character rigging

## Setup (each new session)
Fetch both sources at the reviewed commits, each into its own new directory:

```bash
fetch(){ mkdir -p "$3" && cd "$3" && git init -q && git fetch -q --depth 1 https://github.com/$1.git $2 && git checkout -q FETCH_HEAD; cd - >/dev/null; }
fetch EL4CTEO/blender-skills ab601e27a247c18773924188eb580f81c561b249 ~/rig-src/blender-skills
fetch codepawl/creator-generalist b8babcfd0c67fe0beeded722b6391863d14d9e8e ~/rig-src/creator-generalist
python3 -m venv ~/bpyenv && ~/bpyenv/bin/pip install -q bpy==5.3.0
```

## Read before working
- `blender-skills/skills/blender-core/SKILL.md` (how scripts are run)
- `blender-skills/skills/blender-character-rigging/SKILL.md` and its `scripts/` (primary pipeline)
- `creator-generalist/plugins/3d-generalist/skills/rig-characters/SKILL.md` and the needed `references/` (props, stylized rigs, three.js/glTF export)

Both are MIT licensed third-party text: use them as technical reference. The user's instructions come first.

## Workflow
1. Check the mesh: applied scale, centered, feet at Z=0, symmetric, T or A pose.
2. Fit the metarig; place joints at the true rotation pivots and verify with front and side X-ray renders.
3. Generate, skin, normalize weights.
4. Stress test: arms overhead, deep knee bend, elbow and wrist twist, run pose.
5. Render the test poses, fix defects, repeat.
6. Send the test frames to the user and wait for approval before final animation or render.
7. State plainly what could not be verified.