# shared: build skin material from detail maps + studio scene + poses
import bpy, numpy as np, math, json
from mathutils import Vector, Euler, Quaternion, Matrix

def np_image(name, arr, R, srgb=False):
    if arr.ndim == 2: arr = np.repeat(arr[..., None], 3, 2)
    rgba = np.concatenate([arr, np.ones(arr.shape[:2] + (1,), np.float32)], 2)
    img = bpy.data.images.new(name, R, R, float_buffer=True, alpha=False)
    img.colorspace_settings.name = 'Non-Color' if not srgb else 'Linear Rec.709'
    img.pixels.foreach_set(rgba.ravel())
    img.update()
    return img

def skin_material(R, detail_npz, use_baked_normal=None):
    D = np.load(detail_npz)
    m = bpy.data.materials.new('Skin'); m.use_nodes = True; nt = m.node_tree; N = nt.nodes; L = nt.links
    bs = N['Principled BSDF']
    uv = N.new('ShaderNodeUVMap'); uv.uv_map = 'Bake'
    def tex(name, arr, srgb=False):
        t = N.new('ShaderNodeTexImage'); t.image = np_image(name, arr, R, srgb); t.interpolation = 'Cubic'
        L.new(uv.outputs[0], t.inputs[0]); return t
    col = tex('hand_albedo', D['col'], True)
    rough = tex('hand_rough', D['rough'])
    hgt = tex('hand_height', D['H'])
    nail = tex('hand_nail', D['nail'])
    L.new(col.outputs[0], bs.inputs['Base Color'])
    L.new(rough.outputs[0], bs.inputs['Roughness'])
    bump = N.new('ShaderNodeBump'); bump.inputs['Distance'].default_value = 0.001; bump.inputs['Strength'].default_value = 1.0
    L.new(hgt.outputs[0], bump.inputs['Height']); L.new(bump.outputs[0], bs.inputs['Normal'])
    bs.subsurface_method = 'RANDOM_WALK_SKIN'
    bs.inputs['Subsurface Weight'].default_value = 1.0
    bs.inputs['Subsurface Radius'].default_value = (1.0, 0.36, 0.20)
    bs.inputs['Subsurface Scale'].default_value = 0.0028
    bs.inputs['Subsurface IOR'].default_value = 1.4
    bs.inputs['IOR'].default_value = 1.4
    bs.inputs['Specular IOR Level'].default_value = 0.5
    # nails: less SSS
    inv = N.new('ShaderNodeMath'); inv.operation = 'MULTIPLY_ADD'; inv.inputs[1].default_value = -0.75; inv.inputs[2].default_value = 1.0
    sep = N.new('ShaderNodeSeparateColor'); L.new(nail.outputs[0], sep.inputs[0]); L.new(sep.outputs[0], inv.inputs[0])
    L.new(inv.outputs[0], bs.inputs['Subsurface Weight'])
    bs.inputs['Sheen Weight'].default_value = 0.08; bs.inputs['Sheen Roughness'].default_value = 0.4
    return m

def studio(sc, bg=(0.62, 0.60, 0.58), floor_z=None):
    sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'
    sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Base Contrast' if False else 'None'
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True
    w.node_tree.nodes['Background'].inputs[0].default_value = (*bg, 1); w.node_tree.nodes['Background'].inputs[1].default_value = 0.3
    def area(name, loc, size, energy, color=(1, 1, 1)):
        l = bpy.data.lights.new(name, 'AREA'); l.size = size; l.energy = energy; l.color = color; l.shape = 'DISK'
        o = bpy.data.objects.new(name, l); sc.collection.objects.link(o); o.location = loc
        o.rotation_euler = (-Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); return o
    area('Key', (-0.55, -0.45, 0.75), 0.9, 28, (1.0, 0.96, 0.92))
    area('Fill', (0.7, -0.5, -0.15), 1.2, 9, (0.92, 0.95, 1.0))
    area('Rim', (0.25, 0.75, 0.45), 0.5, 22, (1.0, 0.98, 0.95))
    if floor_z is not None:
        bpy.ops.mesh.primitive_plane_add(size=4, location=(0, 0, floor_z))
        f = bpy.context.object; fm = bpy.data.materials.new('floor'); fm.use_nodes = True
        fm.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (*bg, 1)
        fm.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = 0.8
        f.data.materials.append(fm)

def camera(sc, target, direction, dist, lens=85, fstop=None):
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam
    d = Vector(direction).normalized(); cam.location = Vector(target) + d * dist
    cam.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler(); cam.data.lens = lens
    cam.data.clip_start = 0.01
    if fstop:
        cam.data.dof.use_dof = True; cam.data.dof.focus_distance = dist; cam.data.dof.aperture_fstop = fstop
    return cam

# ---------------- poses (Euler XYZ degrees per bone; X = curl toward palm) ----------------
def pose_set(arm, pose, side='R'):
    for pb in arm.pose.bones:
        pb.rotation_mode = 'XYZ'; pb.rotation_euler = (0, 0, 0)
    for k, v in pose.items():
        n = k + '.' + side
        if n in arm.pose.bones:
            e = [math.radians(a) for a in v]
            if side == 'L': e = [e[0], -e[1], -e[2]]
            arm.pose.bones[n].rotation_euler = e

def nail_material():
    m = bpy.data.materials.new('Nail'); m.use_nodes = True; nt = m.node_tree; N = nt.nodes; L = nt.links
    bs = N['Principled BSDF']
    uvn = N.new('ShaderNodeUVMap'); uvn.uv_map = 'UVMap'; sx = N.new('ShaderNodeSeparateXYZ'); L.new(uvn.outputs[0], sx.inputs[0])
    at = N.new('ShaderNodeMath'); at.operation = 'MULTIPLY'; at.inputs[1].default_value = 1.2; L.new(sx.outputs[0], at.inputs[0])
    ramp = N.new('ShaderNodeValToRGB'); cr = ramp.color_ramp
    cr.elements[0].position = 0.0; cr.elements[0].color = (0.66, 0.42, 0.36, 1)     # lunula
    cr.elements[1].position = 0.16; cr.elements[1].color = (0.52, 0.21, 0.17, 1)    # pink bed
    e = cr.elements.new(0.97); e.color = (0.56, 0.26, 0.21, 1)
    e = cr.elements.new(1.03); e.color = (0.82, 0.76, 0.68, 1)                       # free edge
    L.new(at.outputs[0], ramp.inputs[0]); L.new(ramp.outputs[0], bs.inputs['Base Color'])
    bs.inputs['Roughness'].default_value = 0.28
    bs.inputs['Coat Weight'].default_value = 0.0; bs.inputs['Coat Roughness'].default_value = 0.18
    bs.subsurface_method = 'RANDOM_WALK'
    bs.inputs['Subsurface Weight'].default_value = 0.0
    bs.inputs['Subsurface Radius'].default_value = (1.0, 0.5, 0.35); bs.inputs['Subsurface Scale'].default_value = 0.0008
    # faint longitudinal ridges
    w = N.new('ShaderNodeTexWave'); w.wave_type = 'BANDS'; w.bands_direction = 'Y'; w.inputs['Scale'].default_value = 60; w.inputs['Distortion'].default_value = 3
    uv = N.new('ShaderNodeUVMap'); uv.uv_map = 'UVMap'; L.new(uv.outputs[0], w.inputs[0])
    b = N.new('ShaderNodeBump'); b.inputs['Strength'].default_value = 0.08; L.new(w.outputs['Fac'], b.inputs['Height']); L.new(b.outputs[0], bs.inputs['Normal'])
    return m
