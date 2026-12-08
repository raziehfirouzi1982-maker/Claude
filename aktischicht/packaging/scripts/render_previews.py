"""Studio preview renders of the NanoEx packaging model. python render_previews.py <blend> <out_dir> [samples]"""
import sys, math, os
import bpy
from mathutils import Vector

BLEND, OUT = sys.argv[-3], sys.argv[-2]
SAMPLES = int(sys.argv[-1])
PCT = int(os.environ.get("PCT", "100"))
MM = 0.001
bpy.ops.wm.open_mainfile(filepath=BLEND)
sc = bpy.context.scene
O = bpy.data.objects

sc.render.engine = 'CYCLES'
sc.cycles.device = 'CPU'
sc.cycles.samples = SAMPLES
sc.cycles.use_denoising = True
sc.cycles.max_bounces = 16
sc.cycles.transmission_bounces = 16
sc.cycles.glossy_bounces = 8
sc.cycles.transparent_max_bounces = 16
sc.render.resolution_x, sc.render.resolution_y = 1600, 1000
sc.render.film_transparent = False
sc.render.resolution_percentage = PCT
sc.view_settings.view_transform = 'AgX'
sc.view_settings.look = 'AgX - High Contrast'
sc.view_settings.exposure = float(os.environ.get("EXPO", "-1.9"))

# world: soft grey
w = bpy.data.worlds.new("Studio"); sc.world = w
try:
    w.use_nodes = True
except Exception:
    pass
bg = w.node_tree.nodes["Background"]; bg.inputs[0].default_value = (0.55, 0.56, 0.58, 1); bg.inputs[1].default_value = 0.12

# seamless backdrop
bpy.ops.mesh.primitive_plane_add(size=3, location=(0, 0, -0.004))
floor = bpy.context.active_object; floor.name = "Backdrop"
m = bpy.data.materials.new("Backdrop")
try:
    m.use_nodes = True
except Exception:
    pass
b = m.node_tree.nodes["Principled BSDF"]; b.inputs["Base Color"].default_value = (0.78, 0.79, 0.80, 1); b.inputs["Roughness"].default_value = 0.6
floor.data.materials.append(m)

def area(name, loc, size, energy, col=(1, 1, 1)):
    l = bpy.data.lights.new(name, 'AREA'); l.size = size; l.energy = energy; l.color = col
    o = bpy.data.objects.new(name, l); sc.collection.objects.link(o); o.location = loc
    d = Vector((0, 0, 0.02)) - Vector(loc); o.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
    return o

area("Key", (0.35, -0.35, 0.55), 0.6, 16)
area("Fill", (-0.5, -0.1, 0.35), 0.8, 5, (0.95, 0.97, 1.0))
area("Rim", (-0.1, 0.6, 0.3), 0.5, 10)
area("Accent", (0.6, 0.3, 0.12), 0.15, 4, (1.0, 0.35, 0.38))  # subtle brand-red kick on edges

# black flags (hidden from camera) give metallic/glossy parts readable reflections
flag_m = bpy.data.materials.new("Flag")
try:
    flag_m.use_nodes = True
except Exception:
    pass
fb = flag_m.node_tree.nodes["Principled BSDF"]; fb.inputs["Base Color"].default_value = (0.07, 0.07, 0.075, 1); fb.inputs["Roughness"].default_value = 1.0
for i, (loc, rot) in enumerate((((-0.05, 0.35, 0.30), (math.radians(-55), 0, 0)), ((-0.42, -0.05, 0.22), (0, math.radians(-62), 0)))):
    bpy.ops.mesh.primitive_plane_add(size=1, location=loc, rotation=rot)
    fl = bpy.context.active_object; fl.name = "Flag%d" % i
    fl.scale = (0.9, 0.18, 1) if i == 0 else (0.16, 0.9, 1)
    fl.data.materials.append(flag_m); fl.visible_camera = False

cam_d = bpy.data.cameras.new("Cam"); cam_d.lens = 70; cam_d.clip_start = 0.002; cam_d.dof.use_dof = True; cam_d.dof.aperture_fstop = 8
cam = bpy.data.objects.new("Cam", cam_d); sc.collection.objects.link(cam); sc.camera = cam

def look(loc, target, fstop=8.0):
    cam.location = loc
    d = Vector(target) - Vector(loc)
    cam.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
    cam_d.dof.focus_distance = d.length; cam_d.dof.aperture_fstop = fstop

def key(obj, name, v):
    O[obj].data.shape_keys.key_blocks[name].value = v

def hide(names, h=True):
    for n in names:
        O[n].hide_render = h

def render(name):
    sc.render.filepath = os.path.join(OUT, name)
    bpy.ops.render.render(write_still=True)
    print("rendered", name)

ALL = ["OuterPouch_Front", "OuterPouch_Back", "FoilPouch_Top", "FoilPouch_Bottom", "CastingMold", "NanoEx_Matrix"]

# 1 hero: sealed outer pouch, front label
O["NanoEx_Package"].rotation_euler = (0, 0, math.radians(-8))
look((0.12, -0.50, 0.42), (0.0, 0.0, 0.0), 11)
render("01_pouch_front.png")

# 2 back label (flip package)
O["NanoEx_Package"].rotation_euler = (0, math.radians(180), math.radians(8))
O["NanoEx_Package"].location.z = 0.0
look((-0.06, -0.40, 0.38), (0.0, 0.0, 0.0), 11)
render("02_pouch_back.png")
O["NanoEx_Package"].rotation_euler = (0, 0, 0)

# 3 exploded view: outer pouch opened, foil peeled, mold and matrix lifted
key("OuterPouch_Front", "Open_Flap", 1.0); key("OuterPouch_Back", "Open_Flap", 1.0)
O["OuterPouch"].location = (-0.13, 0.07, 0.0)
O["FoilPouch"].location = (-0.035, 0.02, 0.03)
key("FoilPouch_Top", "Peel_30", 1.0)
O["Product"].location = (0.07, -0.04, 0.065)
O["NanoEx_Matrix"].location.z += 0.035
key("NanoEx_Matrix", "Lift_Corner", 0.9)
cam_d.lens = 78
look((0.36, -0.72, 0.55), (-0.02, 0.01, 0.04), 18)
render("03_exploded.png")

# 4 close-up: matrix lifted from the transparent casting mold (step 5)
hide(["OuterPouch_Front", "OuterPouch_Back", "FoilPouch_Top", "FoilPouch_Bottom"])
O["Product"].location = (0, 0, 0.003)
O["NanoEx_Matrix"].location.z -= 0.03
key("NanoEx_Matrix", "Lift_Corner", 0.0); key("NanoEx_Matrix", "Lift_Edge", 1.0)
cam_d.lens = 70
look((0.16, -0.24, 0.17), (0.0, 0.0, 0.006), 9)
render("04_mold_matrix.png")

# 5 macro: matrix border inside the mold (raised lip, gap to the wall)
key("NanoEx_Matrix", "Lift_Edge", 0.0)
cam_d.lens = 85
look((0.115, -0.01, 0.055), (0.044, 0.044, 0.003), 22)
render("05_matrix_edge_macro.png")

# 6 foil pouch alone (sealed), front 3/4
hide(["CastingMold", "NanoEx_Matrix"])
hide(["FoilPouch_Top", "FoilPouch_Bottom"], False)
key("FoilPouch_Top", "Peel_60", 0.0); key("FoilPouch_Top", "Peel_30", 0.0)
key("FoilPouch_Top", "Inflated", 1.0); key("FoilPouch_Bottom", "Inflated", 1.0)
O["Product"].location = (0, 0, 0.004); O["FoilPouch"].location.x = 0; O["Product"].location.x = 0
O["FoilPouch"].location = (0, 0, 0.004)
cam_d.lens = 70
look((0.10, -0.40, 0.30), (0.0, 0.0, 0.0), 11)
render("06_foil_pouch.png")
