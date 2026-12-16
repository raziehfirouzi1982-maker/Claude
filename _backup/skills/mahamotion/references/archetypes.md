# Layout archetypes (body scenes)

All archetypes share the same family: olive watercolor ink + gold eslimi on cream paper, wide calm framing, layer-by-layer paint-on reveal, text in the empty area of the art. They differ only in **composition and camera travel**, so the rhythm doesn't repeat the central S-curve every scene.

Defined in `compose.py → ARCHETYPES`; assign per scene in `SCENE_ARCH = {scene_name: archetype}`.

| key | when to use | composition | camera | text placement |
|---|---|---|---|---|
| `s_flow` | default; a path/journey idea | central S ribbon, eslimi grows from it | wide, gentle push (zf 0.2, pf 0.36) | empty side or top band beside the S |
| `h_flow` | speaking/hearing, transmission, "from A to B" | ink stream runs across the frame (speaker → listener, left → right) | slow sideways travel (pf 0.7, r 0.18) | top band, centered |
| `sym_frame` | titles, names, a program, a "seal": toranj, ornate frame, medallion | symmetric eslimi frame centered | almost still, centered (zf 0.12) | above the frame |
| `split` | contrast or two ideas (past/present, problem/answer) | upper cluster + lower cluster joined by one ribbon | travels from upper half to lower half (pf 0.85, r 0.22) | one block per half, each beside its cluster |
| `closeup` | lists of qualities or several named objects | dense column of small icons | close (zf 0.9) visiting each icon in narration order | each word is a separate `near=(u,v)` label beside its icon |
| `open_top` | a closing statement or long sentence | art pushed low-right (frame offset 100, 280, scale 0.86) | wide, gentle | large empty top-left sky |

## Rules
- Never use the same archetype for 3 scenes in a row; across an episode use at least 4 different ones.
- The ribbon's stroke start must match the camera's travel direction (`start='bottom'` when the camera rises).
- Transitions alternate between `dolly` (forward push through the scene) and `glide` (continuous travel across one long paper: `d='up'|'down'|'left'|'right'` follows the ink direction). No more than 2 dolly transitions in a row. No ink-splash/blot transitions, no plane-flip, no visible plane edges.
- A scene lasts at least 4 s on screen. If narration is too dense, merge scenes or drop a scene rather than rushing ("ruthless" cutting is fine).
- An element whose layer is broken/partial is repaired from the composite or removed; leftovers from removed layers (edges/spikes in other layers) must also be removed or the element restored.
