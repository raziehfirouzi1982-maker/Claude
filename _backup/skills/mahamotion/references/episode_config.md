# Episode config: what to edit for a new part

The engine in `scripts/` is the Part 1 (V4) reference implementation. Everything below the "engine" line is locked. For a new episode you only edit the **episode sections** listed here. Times are in **narration time** (0 = first word); global video time = narration + `OFF` (3.2 s).

## compose.py
| section | what it holds | Part 1 example |
|---|---|---|
| `OFF`, `V10T`, `TOTAL` | intro offset (keep 3.2), narration time where the end logo clip starts (≈ last word end + 0.6 s), total length (`V10T + logo_frames/30`) | `V10T = 68.2`, `TOTAL = V10T + 412/30` |
| `cam<scene>(t)` | raw camera keys per scene: `dict(u, v, s=S0*z, rx, ry, rz, oy)`. `u, v` = element-space focus (0–1), `z` = push. Write keys at the narration times of the words you want to look at; `calm()` smooths and limits them by archetype | `camhaq` visits scales → cuffs → cypress → phoenix |
| `PLATES` | one dict per scene: `name, t0, t1, kind='lay', cam=cam<scene>`. Overlap each neighbour by the transition window. Keep `v00` (intro), `logo` (mid logo), `v10` (end clip) | see file |
| `TRANS` | `dict(a, b, t0, dur, kind='3d'|'glide', d=dir)`; last one is `kind='fadev'` into `v10` | `dur` 1.4–1.8 |
| `current_plate()` | the mid-logo match-cut: `if <logo_time> <= t and cur == '<toranj scene>': cur = 'logo'` | `45.98`, `'06'` |
| `logo_layer(intro=…, reveal_txt=…)` and the `logo` plate `t0/t1` | when the logo builds and when "مدرسه هویت‌ساز ایرانی" types on | `45.98`, `(46.86, 49.6)` |
| `render()` | `if t >= V10T + 1.0:` → clean logo clip (keep the threshold tied to V10T) | `69.2` |
| `BLOCKS` | the on-screen text: `dict(y, out, lines=[L((word, t, style), …), …], name=optional effect, near=(u,v) optional)`. `y` is a placeholder, `place_text.py` sets it. `out` = time the block leaves (≈ next block start or transition start). Word = narration word **with its punctuation**. Styles are in `ST` | see file |
| `SCENE_ARCH`, `FRAME` | archetype per scene + optional extra framing offsets | `'07': 'open_top'` |

## scenes.py
`SC['<scene>'] = dict(anchor=(u,v), text_at=index, layers=[S(layer_name, kind, t0, dur, k=depth, start=…, ref=…, anim=…)])`
- `layer_name` = `<scene_key>__<png file name>` produced by `prep_scene.py`.
- kinds: `stroke` (main ribbon; `start='top'|'bottom'|'left'|'right'|(u,v)`, `ease='io'` for slow even draw), `grow` (eslimi/splashes/vines; `ref=` the ribbon layer; `start=` the ribbon's start), `ink` (illustrations), `pop` (small objects), `l2r`/`r2l`/`t2b`/`b2t` (wipes: calligraphy, sound waves).
- `t0` = the narration time of the word that names the element (sync rule). Background ribbon first (scene start), eslimi 0.4–0.8 s later, then objects on their words.
- `k` = depth: 0.85–0.9 far (mountains), 1.0 ribbon, 1.03–1.06 eslimi, 1.08–1.2 foreground objects.
- `anim`: only `fly(t0, dur, dx, dy)` entrances. No `bob`, `swing`, `twinkle` or other loops (no-shake rule).
- `text_at` = layer index the text layer is drawn before (text between layers); 99 = on top.
- Set `LY.REFSTART['<ribbon layer>'] = '<start>'` for every stroke used as a `ref`.

## audio.py (episode sections)
- `DUR = OFF + V10T + logo_frames/30`.
- Music sections A–G (`phrase()`, `pad_chord`, `daf`…) are laid on narration times: retime the section borders to the new scene borders; keep the intro hook (−3.2…0) unchanged.
- `TR = [(t0, dur, dir), …]` = one entry per body transition (whoosh + shimmer, already ducked).
- Word accents, `stop`/`strike`/`stamps`/`kw3` hits: retime or delete per the new BLOCKS.
- The end fade (`T(V10T+0.2) … T(V10T+1.6)`) and the logo clip audio insert at `T(V10T)`: derive them from V10T.
- Input files: `/root/in/narr.mp3` (narration), `/root/in/logo_motion.mp4` (end clip with its own audio).

## Fixed engine (do not edit per episode)
`lib.py` (palette, paper, fonts, easing), `layered.py` (2.5D layers, reveal fields, DOF, dolly), `reveal.py`, `place_text.py` (empty-space text placement), `stick_text`, `draw_text`, `grade()`, `trans3d/glide`, `ink_bloom`, `calm()`, `ARCHETYPES`, `ST` styles.
