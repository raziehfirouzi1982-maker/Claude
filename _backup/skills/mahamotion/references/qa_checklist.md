# QA checklist (run before the final render, and again on the final MP4)

Make stills with `python3 /root/scripts/stills.py <global_times>` and a sheet with `mont.py`. Global time = narration time + OFF (3.2 s).
Check at: every block's last word + 0.6 s, the middle of every transition, every `near` label time, the first 1 s of each scene, the logo match-cut, and the final 2 s before the logo clip.
For the final file: `ffmpeg -i final.mp4 -vf "select='not(mod(n\,30))',scale=120:213,tile=18x5" -frames:v 1 sheet.jpg` and read it.

## Text
- [ ] Every on-screen word matches the corrected narration script, including ، ؛ . and «و». No missing or extra words.
- [ ] Each word appears on its narration word time (±0.1 s). No letter-by-letter animation.
- [ ] Text sits in empty paper. `place_text.py` occupancy ≤ 0.05 for normal blocks; anything higher → move the camera (FRAME/archetype) or drop the layer under it.
- [ ] No ring, ripple, copy, blot or other decoration overlaps any letter.
- [ ] Body text stays inside y 300–1420 px and x 35–1045 (lower-right column x > 945 clear below y 1100). Nothing cut by the frame edge, also while the camera moves.
- [ ] No green text. Crimson / gold / charcoal only. Font size ≥ 0.62× of the style size.
- [ ] Every block stays on screen at least 1.2 s after its last word, or until the transition starts.

## Image
- [ ] Every scene shows its elements complete (wide framing); no element cut by the frame except the ribbon running off-frame.
- [ ] No straight cut edges: element borders are feathered (edge_mask), stroke heads are rounded.
- [ ] No empty "holes" where a removed layer was; no orphan fragments.
- [ ] No shaking, bobbing, flickering or twinkle loops. Only reveal motion, slow parallax, rack focus.
- [ ] Transitions: smooth (cos ease), no jump on first/last frame, no visible plane edges, no splash blots.
- [ ] Archetype variety: ≥ 4 archetypes, never 3 identical in a row.
- [ ] Intro, mid logo and end are unchanged from V4. The logo clip at the end is clean: no text, no SFX, no voice over it.

## Sound
- [ ] The voice is always intelligible; SFX and music duck under it (check 3 random spoken passages).
- [ ] Music starts with a hook on frame 0 and resolves before the logo clip. The logo clip audio is untouched.
- [ ] No clipping (peak < -0.3 dBFS after the limiter).

## File
- [ ] 1080×1920, 30 fps, H.264 yuv420p, 4–6 Mbps, AAC 192k, duration = OFF + narration + logo clip.
- [ ] A color grade is applied.
