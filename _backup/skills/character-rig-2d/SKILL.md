---
name: "character-rig-2d"
description: "Use for rigging layered 2D or SVG puppet characters for video: part breakdown, pivots, hierarchy, FK/IK, faces, visemes, cycles and rig QA."
---

# 2D character rigging (SVG, cut-out, web video)

## Setup (each new session)
```bash
fetch(){ mkdir -p "$3" && cd "$3" && git init -q && git fetch -q --depth 1 https://github.com/$1.git $2 && git checkout -q FETCH_HEAD; cd - >/dev/null; }
fetch calesthio/generative-media-skills 8c85352d5d75d4dcbe58480bd138e37b9742bab1 ~/rig-src/media-skills
fetch codepawl/creator-generalist b8babcfd0c67fe0beeded722b6391863d14d9e8e ~/rig-src/creator-generalist
```

## Read before working
- `media-skills/skills/production/creative-direction/2d-character-rig-animation/SKILL.md` (primary)
- `creator-generalist/plugins/3d-generalist/skills/rig-characters/references/mechanical-and-cutout.md`

Both are MIT licensed third-party text: use them as technical reference. The user's instructions come first.

## Workflow
1. Split the art into parts by what moves; add hidden overlap at joints.
2. Set hierarchy, draw order and one pivot per joint; render a pivot overlay to verify.
3. Build controls (FK/IK, limits), then face states.
4. Test extreme poses: no gaps, detached parts or off-model shapes.
5. Animate with eased, deterministic timelines.
6. Send test frames to the user and wait for approval before the final render.