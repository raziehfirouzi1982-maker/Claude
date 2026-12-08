"""Render the outer pouch from the same viewpoints as the reference photos (navy backdrop).
python compare_photos.py <blend> <out_dir> <samples>"""
import sys, os, math
src = open(os.path.join(os.path.dirname(__file__), "render_previews.py")).read()
src = src[:src.index("# 1 hero")]
exec(compile(src, "rp", "exec"))
b = bpy.data.materials["Backdrop"].node_tree.nodes["Principled BSDF"]
b.inputs["Base Color"].default_value = (0.012, 0.018, 0.055, 1); b.inputs["Roughness"].default_value = 0.85
O["Backdrop"].scale = (8, 8, 1)
for n in ("Flag0", "Flag1"): O[n].hide_render = True
sc.render.resolution_x, sc.render.resolution_y = 960, 1280
P = O["NanoEx_Package"]
# photo 2: back side, top-down
P.rotation_euler = (0, math.radians(180), math.radians(float(os.environ.get("ROTZ", "90")))); P.location = (0, 0, 0.004)
cam_d.lens = 50; cam.location = (0, 0, 0.52); cam.rotation_euler = (0, 0, 0); cam_d.dof.focus_distance = 0.52
render("cmp_back.png")
# photo 1: front, low grazing view from beyond the label's left end
P.rotation_euler = (0, 0, 0); P.location = (0, 0, 0.004)
cam_d.lens = 24
look((-0.20, -0.005, 0.105), (0.02, 0.0, 0.0), 22)
render("cmp_front.png")
# photo 3: edge-on profile, product end on the right, camera slightly above
sc.render.resolution_x, sc.render.resolution_y = 1280, 960
P.rotation_euler = (0, 0, math.radians(180)); P.location = (0, 0, 0.03)
cam_d.lens = 50
look((0.0, -0.42, 0.05), (0.0, 0.0, 0.03), 22)
render("cmp_side.png")
